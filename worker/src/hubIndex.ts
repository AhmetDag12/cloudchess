import { PLAYER_TITLES } from '../../shared/protocol.ts';
import type { LeaderboardEntry, PlayerTitle, UserRating, UserRole, UserStats } from '../../shared/protocol';

export interface HubUserIndexSource {
  userId: string;
  username: string;
  handle: string;
  role: UserRole;
  title?: PlayerTitle;
  rating: UserRating;
  stats: UserStats;
  banned?: boolean;
  bannedUntil?: number;
  mutedUntil?: number;
  sessionHashes: string[];
  createdAt: number;
}

export interface HubSessionRow {
  sessionId: string;
  userId: string;
  tokenHash: string;
  createdAt: number;
  lastSeenAt: number;
  expiresAt: number;
}

export interface HubWsTicketRow {
  ticket: string;
  userId: string;
  sessionId?: string;
  expiresAt: number;
}

interface SqlMetaRow {
  [key: string]: SqlStorageValue;
  value: string;
}

interface SqlUserIdRow {
  [key: string]: SqlStorageValue;
  user_id: string;
}

interface SqlCountRow {
  [key: string]: SqlStorageValue;
  cnt: number;
}

interface SqlAdminStatsRow {
  [key: string]: SqlStorageValue;
  total_users: number;
  banned_users: number | null;
  muted_users: number | null;
  mod_users: number | null;
  total_games: number | null;
  active_sessions: number | null;
}

interface SqlLeaderboardRow {
  [key: string]: SqlStorageValue;
  user_id: string;
  username: string;
  handle: string;
  handle_lower: string;
  title: string | null;
  rating: number;
  rd: number;
  rated_games: number;
  wins: number;
  draws: number;
  losses: number;
  games_played: number;
}

interface SqlSessionDbRow {
  [key: string]: SqlStorageValue;
  token_hash: string;
  session_id: string;
  user_id: string;
  created_at: number;
  last_seen_at: number;
  expires_at: number;
}

interface SqlWsTicketDbRow {
  [key: string]: SqlStorageValue;
  ticket: string;
  user_id: string;
  session_id: string | null;
  expires_at: number;
}

interface SqlRoomCreatorCountRow {
  [key: string]: SqlStorageValue;
  cnt: number;
  oldest: number | null;
}

interface SqlRateLimitRow {
  [key: string]: SqlStorageValue;
  stamps: string;
}

function escapeLike(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

const VALID_TITLES = new Set<PlayerTitle>(PLAYER_TITLES);

function toTitle(raw: string | null): PlayerTitle | undefined {
  if (!raw) return undefined;
  return VALID_TITLES.has(raw as PlayerTitle) ? (raw as PlayerTitle) : undefined;
}

function rowToLeaderboardEntry(row: SqlLeaderboardRow, rank: number): LeaderboardEntry {
  return {
    rank,
    username: row.username,
    handle: row.handle,
    title: toTitle(row.title),
    rating: row.rating,
    rd: row.rd,
    ratedGames: row.rated_games,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    gamesPlayed: row.games_played,
    online: false,
  };
}

export class HubSqlIndex {
  private readonly sql: SqlStorage;

  constructor(sql: SqlStorage) {
    this.sql = sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS hub_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users_index (
        user_id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        username_lower TEXT NOT NULL,
        handle TEXT NOT NULL,
        handle_lower TEXT NOT NULL,
        role TEXT NOT NULL,
        title TEXT,
        rating INTEGER NOT NULL,
        rd REAL NOT NULL,
        rated_games INTEGER NOT NULL,
        wins INTEGER NOT NULL,
        draws INTEGER NOT NULL,
        losses INTEGER NOT NULL,
        games_played INTEGER NOT NULL,
        banned INTEGER NOT NULL DEFAULT 0,
        banned_until INTEGER,
        muted_until INTEGER,
        session_count INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_users_leaderboard
        ON users_index (banned, rating DESC, games_played DESC, rd ASC, handle_lower ASC, user_id ASC);
      CREATE INDEX IF NOT EXISTS idx_users_active_leaderboard
        ON users_index (banned, games_played, rating DESC, rd ASC, handle_lower ASC, user_id ASC);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users_index (role);
      CREATE INDEX IF NOT EXISTS idx_users_username_lower ON users_index (username_lower);
      CREATE INDEX IF NOT EXISTS idx_users_handle_lower ON users_index (handle_lower);

      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions (expires_at);
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

      CREATE TABLE IF NOT EXISTS ws_tickets (
        ticket TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        session_id TEXT,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_ws_tickets_expires ON ws_tickets (expires_at);

      CREATE TABLE IF NOT EXISTS room_creators (
        room_code TEXT PRIMARY KEY,
        owner_key TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_room_creators_owner ON room_creators (owner_key, created_at);
      CREATE INDEX IF NOT EXISTS idx_room_creators_created ON room_creators (created_at);

      CREATE TABLE IF NOT EXISTS rate_limits (
        rl_key TEXT PRIMARY KEY,
        stamps TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_hub_rl_expires ON rate_limits (expires_at);
    `);
  }

  async migrateLegacyKvIfNeeded<U extends HubUserIndexSource>(
    storage: DurableObjectStorage,
    normalizeUser: (raw: U) => U
  ): Promise<void> {
    const doneRows = this.sql
      .exec<SqlMetaRow>("SELECT value FROM hub_meta WHERE key = 'migrated_v1'")
      .toArray();
    if (doneRows.length > 0 && doneRows[0].value === '1') {
      return;
    }

    const now = Date.now();
    const pageLimit = 256;
    const deleteChunkSize = 128;

    // 1. Index all existing u:* documents in bounded pages (canonical u:* docs remain in KV)
    let startAfter: string | undefined;
    while (true) {
      const page = await storage.list<U>({
        prefix: 'u:',
        limit: pageLimit,
        ...(startAfter ? { startAfter } : {}),
      });
      if (page.size === 0) break;
      let lastKey: string | undefined;
      for (const [k, raw] of page.entries()) {
        lastKey = k;
        if (raw && typeof raw === 'object' && typeof raw.userId === 'string') {
          this.upsertUser(normalizeUser(raw));
        }
      }
      if (page.size < pageLimit || !lastKey) break;
      startAfter = lastKey;
    }

    // 2. Migrate active sessions sess:* into SQLite sessions and remove legacy KV copies
    startAfter = undefined;
    while (true) {
      const page = await storage.list<HubSessionRow>({
        prefix: 'sess:',
        limit: pageLimit,
        ...(startAfter ? { startAfter } : {}),
      });
      if (page.size === 0) break;
      const toDelete: string[] = [];
      let lastKey: string | undefined;
      for (const [k, rec] of page.entries()) {
        lastKey = k;
        toDelete.push(k);
        if (rec && typeof rec.tokenHash === 'string' && rec.expiresAt > now) {
          this.putSession(rec);
        }
      }
      for (let i = 0; i < toDelete.length; i += deleteChunkSize) {
        await storage.delete(toDelete.slice(i, i + deleteChunkSize));
      }
      if (page.size < pageLimit || !lastKey) break;
      startAfter = lastKey;
    }

    // 3. Migrate active WS tickets wst:* into SQLite ws_tickets and remove legacy KV copies
    startAfter = undefined;
    while (true) {
      const page = await storage.list<Omit<HubWsTicketRow, 'ticket'>>({
        prefix: 'wst:',
        limit: pageLimit,
        ...(startAfter ? { startAfter } : {}),
      });
      if (page.size === 0) break;
      const toDelete: string[] = [];
      let lastKey: string | undefined;
      for (const [k, rec] of page.entries()) {
        lastKey = k;
        toDelete.push(k);
        const ticket = k.slice('wst:'.length);
        if (ticket && rec && typeof rec.userId === 'string' && rec.expiresAt > now) {
          this.putWsTicket(ticket, rec.userId, rec.sessionId, rec.expiresAt);
        }
      }
      for (let i = 0; i < toDelete.length; i += deleteChunkSize) {
        await storage.delete(toDelete.slice(i, i + deleteChunkSize));
      }
      if (page.size < pageLimit || !lastKey) break;
      startAfter = lastKey;
    }

    // 4. Delete legacy rl:* KV keys
    startAfter = undefined;
    while (true) {
      const page = await storage.list<number[]>({
        prefix: 'rl:',
        limit: pageLimit,
        ...(startAfter ? { startAfter } : {}),
      });
      if (page.size === 0) break;
      const toDelete: string[] = [];
      let lastKey: string | undefined;
      for (const k of page.keys()) {
        lastKey = k;
        toDelete.push(k);
      }
      for (let i = 0; i < toDelete.length; i += deleteChunkSize) {
        await storage.delete(toDelete.slice(i, i + deleteChunkSize));
      }
      if (page.size < pageLimit || !lastKey) break;
      startAfter = lastKey;
    }

    // 5. Migrate room_creators KV blob into SQLite room_creators
    const creators = await storage.get<Record<string, Array<{ roomCode: string; createdAt: number }>>>(
      'room_creators'
    );
    if (creators && typeof creators === 'object') {
      for (const [ownerKey, entries] of Object.entries(creators)) {
        if (!Array.isArray(entries)) continue;
        for (const e of entries) {
          if (e && typeof e.roomCode === 'string' && typeof e.createdAt === 'number') {
            this.insertRoomCreator(e.roomCode, ownerKey, e.createdAt);
          }
        }
      }
      await storage.delete('room_creators');
    }

    this.sql.exec("INSERT OR REPLACE INTO hub_meta (key, value) VALUES ('migrated_v1', '1')");
  }

  upsertUser(u: HubUserIndexSource): void {
    this.sql.exec(
      `INSERT OR REPLACE INTO users_index (
        user_id, username, username_lower, handle, handle_lower,
        role, title, rating, rd, rated_games,
        wins, draws, losses, games_played,
        banned, banned_until, muted_until, session_count, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      u.userId,
      u.username,
      u.username.toLowerCase(),
      u.handle,
      u.handle.toLowerCase(),
      u.role,
      u.title ?? null,
      Math.round(u.rating.rating),
      u.rating.rd,
      u.rating.ratedGames,
      u.stats.wins,
      u.stats.draws,
      u.stats.losses,
      u.stats.gamesPlayed,
      u.banned ? 1 : 0,
      u.bannedUntil ?? null,
      u.mutedUntil ?? null,
      u.sessionHashes.length,
      u.createdAt
    );
  }

  deleteUser(userId: string): void {
    this.sql.exec('DELETE FROM users_index WHERE user_id = ?', userId);
  }

  findAdminUserIds(): string[] {
    return this.sql
      .exec<SqlUserIdRow>("SELECT user_id FROM users_index WHERE role = 'admin'")
      .toArray()
      .map((r) => r.user_id);
  }

  findUserIdsByUsernameLower(usernameLower: string, limit = 2): string[] {
    return this.sql
      .exec<SqlUserIdRow>(
        'SELECT user_id FROM users_index WHERE username_lower = ? LIMIT ?',
        usernameLower,
        limit
      )
      .toArray()
      .map((r) => r.user_id);
  }

  findUserIdByHandleLower(handleLower: string): string | null {
    const rows = this.sql
      .exec<SqlUserIdRow>(
        'SELECT user_id FROM users_index WHERE handle_lower = ? LIMIT 1',
        handleLower
      )
      .toArray();
    return rows[0]?.user_id ?? null;
  }

  getUserStats(now: number): {
    totalUsers: number;
    bannedUsersCount: number;
    mutedUsersCount: number;
    modUsersCount: number;
    totalGamesRecorded: number;
    activeSessionsEstimate: number;
  } {
    const rows = this.sql
      .exec<SqlAdminStatsRow>(
        `SELECT
          COUNT(*) AS total_users,
          SUM(CASE WHEN banned = 1 AND (banned_until IS NULL OR banned_until > ?) THEN 1 ELSE 0 END) AS banned_users,
          SUM(CASE WHEN muted_until IS NOT NULL AND muted_until > ? THEN 1 ELSE 0 END) AS muted_users,
          SUM(CASE WHEN role = 'mod' THEN 1 ELSE 0 END) AS mod_users,
          COALESCE(SUM(games_played), 0) AS total_games,
          COALESCE(SUM(session_count), 0) AS active_sessions
        FROM users_index`,
        now,
        now
      )
      .toArray();
    const row = rows[0];
    if (!row) {
      return {
        totalUsers: 0,
        bannedUsersCount: 0,
        mutedUsersCount: 0,
        modUsersCount: 0,
        totalGamesRecorded: 0,
        activeSessionsEstimate: 0,
      };
    }
    return {
      totalUsers: Number(row.total_users || 0),
      bannedUsersCount: Number(row.banned_users || 0),
      mutedUsersCount: Number(row.muted_users || 0),
      modUsersCount: Number(row.mod_users || 0),
      totalGamesRecorded: Number(row.total_games || 0),
      activeSessionsEstimate: Number(row.active_sessions || 0),
    };
  }

  searchUserIds(query: string, filter: string, page: number) {
    const where: string[] = [];
    const args: Array<string | number> = [];
    if (query) {
      const pattern = '%' + escapeLike(query) + '%';
      where.push(`(handle_lower LIKE ? ESCAPE '\\' OR username_lower LIKE ? ESCAPE '\\' OR lower(user_id) LIKE ? ESCAPE '\\')`);
      args.push(pattern, pattern, pattern);
    }
    if (filter === 'banned') {
      where.push('banned = 1 AND (banned_until IS NULL OR banned_until > ?)');
      args.push(Date.now());
    } else if (filter === 'muted') {
      where.push('muted_until > ?');
      args.push(Date.now());
    } else if (filter === 'titled') {
      where.push('title IS NOT NULL');
    } else if (filter === 'admin' || filter === 'mod') {
      where.push('role = ?');
      args.push(filter);
    }
    const clause = where.length ? ' WHERE ' + where.join(' AND ') : '';
    const total = this.sql.exec<SqlCountRow>('SELECT COUNT(*) AS cnt FROM users_index' + clause, ...args).one().cnt;
    const size = 30;
    const pages = Math.max(1, Math.ceil(total / size));
    const current = Math.max(1, Math.min(pages, Math.trunc(page) || 1));
    const order = filter === 'recent' ? 'created_at DESC, user_id' : 'rating DESC, created_at DESC, user_id';
    const ids = this.sql.exec<SqlUserIdRow>(
      'SELECT user_id FROM users_index' + clause + ' ORDER BY ' + order + ' LIMIT ? OFFSET ?',
      ...args, size, (current - 1) * size
    ).toArray().map(row => row.user_id);
    return { ids, total, pages, page: current };
  }

  getLeaderboard(opts: {
    now: number;
    limit: number;
    offset?: number;
    activeOnly: boolean;
    q?: string;
    onlineIds?: string[];
    callerId?: string;
  }): {
    entries: Array<{ userId: string; entry: LeaderboardEntry }>;
    totalRanked: number;
    totalFiltered: number;
    offset: number;
    hasMore: boolean;
    myEntry?: { userId: string; entry: LeaderboardEntry };
    myRank?: number;
  } {
    const { now, limit, activeOnly, callerId } = opts;
    const offset = Math.max(0, Math.trunc(opts.offset ?? 0));
    const q = (opts.q ?? '').trim().toLowerCase().slice(0, 40);
    const onlineIds = opts.onlineIds;

    const baseFilter = '(banned = 0 OR (banned_until IS NOT NULL AND banned_until <= ?))';
    const fullFilter = activeOnly ? `${baseFilter} AND games_played > 0` : baseFilter;

    const totalRankedRows = this.sql
      .exec<SqlCountRow>(`SELECT COUNT(*) AS cnt FROM users_index WHERE ${fullFilter}`, now)
      .toArray();
    const totalRanked = Number(totalRankedRows[0]?.cnt || 0);

    const whereParts: string[] = [fullFilter];
    const args: Array<string | number> = [now];
    if (q) {
      const pattern = '%' + escapeLike(q) + '%';
      whereParts.push(`(handle_lower LIKE ? ESCAPE '\\' OR username_lower LIKE ? ESCAPE '\\')`);
      args.push(pattern, pattern);
    }

    let entries: Array<{ userId: string; entry: LeaderboardEntry }> = [];
    let totalFiltered = 0;

    if (onlineIds && onlineIds.length === 0) {
      entries = [];
      totalFiltered = 0;
    } else {
      if (onlineIds && onlineIds.length > 0) {
        const capped = onlineIds.slice(0, 500);
        const placeholders = capped.map(() => '?').join(', ');
        whereParts.push(`user_id IN (${placeholders})`);
        args.push(...capped);
      }
      const whereClause = whereParts.join(' AND ');
      const filteredCountRows = this.sql
        .exec<SqlCountRow>(`SELECT COUNT(*) AS cnt FROM users_index WHERE ${whereClause}`, ...args)
        .toArray();
      totalFiltered = Number(filteredCountRows[0]?.cnt || 0);

      const topRows = this.sql
        .exec<SqlLeaderboardRow>(
          `SELECT user_id, username, handle, handle_lower, title, rating, rd, rated_games,
                  wins, draws, losses, games_played
           FROM users_index
           WHERE ${whereClause}
           ORDER BY rating DESC, games_played DESC, rd ASC, handle_lower ASC, user_id ASC
           LIMIT ? OFFSET ?`,
          ...args,
          limit,
          offset
        )
        .toArray();

      entries = topRows.map((r, i) => ({
        userId: r.user_id,
        entry: rowToLeaderboardEntry(r, offset + i + 1),
      }));
    }

    const hasMore = offset + entries.length < totalFiltered;

    let myEntry: { userId: string; entry: LeaderboardEntry } | undefined;
    let myRank: number | undefined;

    if (callerId) {
      const callerRows = this.sql
        .exec<SqlLeaderboardRow>(
          `SELECT user_id, username, handle, handle_lower, title, rating, rd, rated_games,
                  wins, draws, losses, games_played
           FROM users_index
           WHERE user_id = ? AND ${baseFilter}`,
          callerId,
          now
        )
        .toArray();

      if (callerRows.length > 0) {
        const me = callerRows[0];
        const useActiveClause = activeOnly && me.games_played > 0;
        const callerFilter = useActiveClause ? `${baseFilter} AND games_played > 0` : baseFilter;

        const aheadRows = this.sql
          .exec<SqlCountRow>(
            `SELECT COUNT(*) AS cnt FROM users_index
             WHERE ${callerFilter}
               AND (
                 rating > ?
                 OR (rating = ? AND games_played > ?)
                 OR (rating = ? AND games_played = ? AND rd < ?)
                 OR (rating = ? AND games_played = ? AND rd = ? AND handle_lower < ?)
                 OR (rating = ? AND games_played = ? AND rd = ? AND handle_lower = ? AND user_id < ?)
               )`,
            now,
            me.rating,
            me.rating,
            me.games_played,
            me.rating,
            me.games_played,
            me.rd,
            me.rating,
            me.games_played,
            me.rd,
            me.handle_lower,
            me.rating,
            me.games_played,
            me.rd,
            me.handle_lower,
            me.user_id
          )
          .toArray();

        myRank = Number(aheadRows[0]?.cnt || 0) + 1;
        myEntry = {
          userId: me.user_id,
          entry: rowToLeaderboardEntry(me, myRank),
        };
      }
    }

    return { entries, totalRanked, totalFiltered, offset, hasMore, myEntry, myRank };
  }

  putSession(rec: HubSessionRow): void {
    this.sql.exec(
      `INSERT OR REPLACE INTO sessions (
        token_hash, session_id, user_id, created_at, last_seen_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      rec.tokenHash,
      rec.sessionId,
      rec.userId,
      rec.createdAt,
      rec.lastSeenAt,
      rec.expiresAt
    );
  }

  getSession(tokenHash: string): HubSessionRow | null {
    const rows = this.sql
      .exec<SqlSessionDbRow>(
        'SELECT token_hash, session_id, user_id, created_at, last_seen_at, expires_at FROM sessions WHERE token_hash = ?',
        tokenHash
      )
      .toArray();
    if (rows.length === 0) return null;
    const r = rows[0];
    return {
      tokenHash: r.token_hash,
      sessionId: r.session_id,
      userId: r.user_id,
      createdAt: r.created_at,
      lastSeenAt: r.last_seen_at,
      expiresAt: r.expires_at,
    };
  }

  touchSession(tokenHash: string, lastSeenAt: number): void {
    this.sql.exec('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?', lastSeenAt, tokenHash);
  }

  deleteSession(tokenHash: string): void {
    this.sql.exec('DELETE FROM sessions WHERE token_hash = ?', tokenHash);
  }

  deleteSessionsByUser(userId: string): void {
    this.sql.exec('DELETE FROM sessions WHERE user_id = ?', userId);
  }

  countValidSessionsByUser(userId: string, now: number): number {
    const rows = this.sql
      .exec<SqlCountRow>(
        'SELECT COUNT(*) AS cnt FROM sessions WHERE user_id = ? AND expires_at > ?',
        userId,
        now
      )
      .toArray();
    return Number(rows[0]?.cnt || 0);
  }

  pruneExpiredSessions(
    now: number,
    pageLimit = 500
  ): { prunedCount: number; affectedByUser: Map<string, string[]> } {
    const affectedByUser = new Map<string, string[]>();
    let prunedCount = 0;

    while (true) {
      const rows = this.sql
        .exec<{ [key: string]: SqlStorageValue; token_hash: string; user_id: string }>(
          'SELECT token_hash, user_id FROM sessions WHERE expires_at <= ? LIMIT ?',
          now,
          pageLimit
        )
        .toArray();
      if (rows.length === 0) break;

      for (const r of rows) {
        const list = affectedByUser.get(r.user_id) ?? [];
        list.push(r.token_hash);
        affectedByUser.set(r.user_id, list);
        this.sql.exec('DELETE FROM sessions WHERE token_hash = ?', r.token_hash);
        prunedCount += 1;
      }

      if (rows.length < pageLimit) break;
    }

    return { prunedCount, affectedByUser };
  }

  putWsTicket(ticket: string, userId: string, sessionId: string | undefined, expiresAt: number): void {
    this.sql.exec(
      'INSERT OR REPLACE INTO ws_tickets (ticket, user_id, session_id, expires_at) VALUES (?, ?, ?, ?)',
      ticket,
      userId,
      sessionId ?? null,
      expiresAt
    );
  }

  consumeWsTicket(ticket: string): HubWsTicketRow | null {
    const rows = this.sql
      .exec<SqlWsTicketDbRow>(
        'SELECT ticket, user_id, session_id, expires_at FROM ws_tickets WHERE ticket = ?',
        ticket
      )
      .toArray();
    if (rows.length === 0) return null;
    this.sql.exec('DELETE FROM ws_tickets WHERE ticket = ?', ticket);
    const r = rows[0];
    return {
      ticket: r.ticket,
      userId: r.user_id,
      sessionId: r.session_id ?? undefined,
      expiresAt: r.expires_at,
    };
  }

  pruneExpiredWsTickets(now: number): number {
    const cursor = this.sql.exec('DELETE FROM ws_tickets WHERE expires_at <= ?', now);
    return cursor.rowsWritten;
  }

  pruneRoomCreators(now: number, ttlMs: number): void {
    this.sql.exec('DELETE FROM room_creators WHERE created_at <= ?', now - ttlMs);
  }

  countRoomCreatorsForOwner(
    ownerKey: string,
    minCreatedAt: number
  ): { count: number; oldestCreatedAt: number | null } {
    const rows = this.sql
      .exec<SqlRoomCreatorCountRow>(
        'SELECT COUNT(*) AS cnt, MIN(created_at) AS oldest FROM room_creators WHERE owner_key = ? AND created_at > ?',
        ownerKey,
        minCreatedAt
      )
      .toArray();
    const row = rows[0];
    return {
      count: Number(row?.cnt || 0),
      oldestCreatedAt: row?.oldest ?? null,
    };
  }

  insertRoomCreator(roomCode: string, ownerKey: string, createdAt: number): void {
    this.sql.exec(
      'INSERT OR REPLACE INTO room_creators (room_code, owner_key, created_at) VALUES (?, ?, ?)',
      roomCode,
      ownerKey,
      createdAt
    );
  }

  deleteRoomCreator(roomCode: string): void {
    this.sql.exec('DELETE FROM room_creators WHERE room_code = ?', roomCode);
  }

  checkRateLimit(
    key: string,
    max: number,
    windowMs: number,
    now = Date.now()
  ): { allowed: boolean; retryAfterSec: number } {
    const rows = this.sql
      .exec<SqlRateLimitRow>('SELECT stamps FROM rate_limits WHERE rl_key = ?', key)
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
      this.sql.exec(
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
    this.sql.exec(
      'INSERT OR REPLACE INTO rate_limits (rl_key, stamps, expires_at) VALUES (?, ?, ?)',
      key,
      JSON.stringify(recent),
      expiresAt
    );
    return { allowed: true, retryAfterSec: 0 };
  }

  pruneRateLimits(now = Date.now()): number {
    const cursor = this.sql.exec('DELETE FROM rate_limits WHERE expires_at <= ?', now);
    return cursor.rowsWritten;
  }
}
