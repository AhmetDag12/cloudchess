import { DurableObject } from 'cloudflare:workers';
import type { Backup } from '../../shared/system';
import type { SiteConfig } from '../../shared/protocol';
import type { PlayerProgress } from './LobbyHub';
import { getHubStub, type Env } from './env';

interface Snapshot extends Backup {
  cursor?: string;
  config?: SiteConfig;
  attempts?: number;
}

// Separate SQLite database. Only completed generations are ever readable.
export class RecoveryVault extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql.exec('CREATE TABLE IF NOT EXISTS progress (generation TEXT, player TEXT, payload TEXT, PRIMARY KEY(generation, player))');
  }

  private async history() {
    return (await this.ctx.storage.get<Snapshot[]>('history')) ?? [];
  }

  async status() {
    const backups: Backup[] = (await this.history()).map(({id, started, automatic, players, completed, failed}) =>
      ({id, started, automatic, players, completed, failed}));
    return { backups, vaultBytes: this.sql.databaseSize };
  }

  async start(automatic: boolean) {
    const history = await this.history();
    const now = Date.now();
    if (history.some(b => !b.completed && !b.failed)) return false;
    if (history.some(b => b.automatic === automatic && now - b.started < (automatic ? 3600000 : 900000))) return false;
    const snapshot: Snapshot = { id: crypto.randomUUID(), started: now, automatic, players: 0 };
    await Promise.all([
      this.ctx.storage.put('history', [snapshot, ...history]),
      this.ctx.storage.setAlarm(now + 100),
    ]);
    return true;
  }

  async alarm() {
    const history = await this.history();
    const job = history[0];
    if (!job || job.completed || job.failed) return;
    try {
      const page = await getHubStub(this.env).progressPage(job.cursor);
      // A page and its cursor are committed together, including on alarm retry.
      this.ctx.storage.transactionSync(() => {
        for (const player of page.players) {
          this.sql.exec('INSERT OR REPLACE INTO progress VALUES (?, ?, ?)', job.id, player.userId, JSON.stringify(player));
        }
        job.players += page.players.length;
        job.cursor = page.next;
        job.config ??= page.config;
        job.attempts = 0;
        if (!page.next) job.completed = Date.now();
        this.ctx.storage.kv.put('history', history);
      });
    } catch {
      console.error('Backup page could not be committed');
      const original = await this.history();
      const pending = original[0];
      pending.attempts = (pending.attempts ?? 0) + 1;
      if (pending.attempts >= 4) pending.failed = true;
      await this.ctx.storage.put('history', original);
    }
    const current = await this.history();
    if (!current[0].completed && !current[0].failed) {
      await this.ctx.storage.setAlarm(Date.now() + 1000);
      return;
    }
    // Manual operations cannot evict the seven daily restore points.
    let daily = 0, manual = 0;
    const keep = current.filter(b => b.failed ? b === current[0] : b.automatic ? ++daily <= 7 : ++manual <= 2);
    for (const old of current) {
      if (!keep.includes(old) || old.failed) this.sql.exec('DELETE FROM progress WHERE generation = ?', old.id);
    }
    await this.ctx.storage.put('history', keep);
  }

  async read(id: string, player: string) {
    const snapshot = (await this.history()).find(b => b.id === id && b.completed);
    if (!snapshot) return null;
    if (!player) return { config: snapshot.config };
    const row = this.sql.exec<{payload:string}>('SELECT payload FROM progress WHERE generation = ? AND player = ?', id, player).toArray()[0];
    return row ? { progress: JSON.parse(row.payload) as PlayerProgress } : null;
  }
}
