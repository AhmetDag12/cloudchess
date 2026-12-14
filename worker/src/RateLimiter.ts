import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';

interface RateLimitRow {
  [key: string]: SqlStorageValue;
  stamps: string;
}

export class RateLimiter extends DurableObject<Env> {
  private pruneCounter = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS rate_limits (
        rl_key TEXT PRIMARY KEY,
        stamps TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_rl_expires ON rate_limits (expires_at);
    `);
  }

  async checkPersistentRateLimit(
    key: string,
    max: number,
    windowMs: number
  ): Promise<{ allowed: boolean; retryAfterSec: number }> {
    const now = Date.now();
    const rows = this.ctx.storage.sql
      .exec<RateLimitRow>('SELECT stamps FROM rate_limits WHERE rl_key = ?', key)
      .toArray();

    let stored: number[] = [];
    if (rows.length > 0) {
      try {
        const parsed = JSON.parse(rows[0].stamps);
        if (Array.isArray(parsed)) stored = parsed.filter((n) => typeof n === 'number');
      } catch {
        stored = [];
      }
    }

    const recent = stored.filter((t) => now - t < windowMs);
    const expiresAt = now + Math.max(windowMs, 60 * 60_000);

    if (recent.length >= max) {
      this.ctx.storage.sql.exec(
        'INSERT OR REPLACE INTO rate_limits (rl_key, stamps, expires_at) VALUES (?, ?, ?)',
        key,
        JSON.stringify(recent),
        expiresAt
      );
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO rate_limits (rl_key, stamps, expires_at) VALUES (?, ?, ?)',
      key,
      JSON.stringify(recent),
      expiresAt
    );

    this.pruneCounter += 1;
    if (this.pruneCounter % 50 === 0) {
      this.ctx.storage.sql.exec('DELETE FROM rate_limits WHERE expires_at <= ?', now);
    }

    return { allowed: true, retryAfterSec: 0 };
  }

  async pruneExpired(now = Date.now()): Promise<number> {
    const cursor = this.ctx.storage.sql.exec(
      'DELETE FROM rate_limits WHERE expires_at <= ?',
      now
    );
    return cursor.rowsWritten;
  }
}
