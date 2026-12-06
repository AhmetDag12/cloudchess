import { DurableObject } from 'cloudflare:workers';
import {
  normalizeTimeControl,
  type BlockedUserSummary,
  type CloudGameRecord,
  type ColorPreference,
  type FriendRequestItem,
  type FriendSummary,
  type GameInvite,
  type HubClientMessage,
  type HubServerMessage,
  type ModerationReport,
  type OpenRoomListing,
  type PlayerTitle,
  type ReportCategory,
  type ReportStatus,
  type TimeControl,
  type UserProfile,
  type UserRating,
  type UserRole,
  type UserStats,
} from '../../shared/protocol';
import {
  generateCode,
  isAdminAccountCode,
  normalizeAccountCode,
  sanitizeRegisteredUsername,
  sanitizeText,
  type Env,
} from './env';
import { DEFAULT_RATING, matchGlicko2, normalizeRating } from './glicko2';

interface StoredUser {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  accountCode: string;
  authToken?: string;
  sessionHashes: string[];
  blockedUserIds: string[];
  title?: PlayerTitle;
  role: UserRole;
  rating: UserRating;
  mutedUntil?: number;
  banned?: boolean;
  bannedUntil?: number;
  banReason?: string;
  createdAt: number;
  stats: UserStats;
  friendIds: string[];
  incomingRequests: FriendRequestItem[];
  outgoingRequestUserIds: string[];
}

interface SessionRecord {
  sessionId: string;
  userId: string;
  tokenHash: string;
  createdAt: number;
  lastSeenAt: number;
  expiresAt: number;
}

interface HubSessionMeta {
  authenticated: boolean;
  connectedAt: number;
  userId: string;
  sessionId?: string;
  activeRoomCode?: string;
}

interface QueueEntry {
  userId: string;
  rating: number;
  rd: number;
  timeKey: string;
  timeControl: TimeControl;
  joinedAt: number;
}

interface WsTicketRecord {
  userId: string;
  sessionId?: string;
  expiresAt: number;
}

interface RoomCreatorEntry {
  roomCode: string;
  createdAt: number;
}

const MAX_GAMES_PER_USER = 50;
const MAX_REPORTS = 300;
const ROOM_LISTING_TTL_MS = 2 * 60 * 60 * 1000;
const ROOM_CREATOR_TTL_MS = 30 * 60 * 1000;
const MAX_WAITING_ROOMS_PER_OWNER = 3;
const INVITE_TTL_MS = 10 * 60 * 1000;
const WS_TICKET_TTL_MS = 30_000;
const QUEUE_ALARM_INTERVAL_MS = 5_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const SESSION_ROTATE_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS_PER_USER = 10;
const MAX_USER_CACHE = 1000;
const WS_AUTH_TIMEOUT_MS = 5_000;

function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64url = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `cc_s_${b64url}`;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  const arr = new Uint8Array(buf);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function toProfile(u: StoredUser): UserProfile {
  return {
    userId: u.userId,
    username: u.username,
    tag: u.tag,
    handle: u.handle,
    title: u.title,
    role: u.role,
    rating: u.rating,
    mutedUntil: u.mutedUntil,
    banned: u.banned,
    bannedUntil: u.bannedUntil,
    banReason: u.banReason,
    createdAt: u.createdAt,
    stats: u.stats,
  };
}

function getQueueWindow(waitMs: number): number {
  if (waitMs < 10_000) return 150;
  if (waitMs < 25_000) return 300;
  if (waitMs < 45_000) return 500;
  return Infinity;
}

export class LobbyHub extends DurableObject<Env> {
  private rateMap = new Map<string, number[]>();
  private wsMsgRateMap = new WeakMap<WebSocket, number[]>();
  private wsActionRateMap = new WeakMap<WebSocket, Map<string, number[]>>();
  private rlPruneCounter = 0;
  private userCache = new Map<string, StoredUser>();
  private openRoomsCache: Record<string, OpenRoomListing> | null = null;

  private setUserCache(user: StoredUser): void {
    if (this.userCache.has(user.userId)) {
      this.userCache.delete(user.userId);
    } else if (this.userCache.size >= MAX_USER_CACHE) {
      const oldest = this.userCache.keys().next().value;
      if (oldest !== undefined) this.userCache.delete(oldest);
    }
    this.userCache.set(user.userId, user);
  }

  private normalizeUser(raw: StoredUser): { user: StoredUser; changed: boolean } {
    let changed = false;
    const now = Date.now();
    const user: StoredUser = {
      ...raw,
      role: raw.role ?? 'user',
      rating: normalizeRating(raw.rating),
      stats: raw.stats ?? { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
      friendIds: Array.isArray(raw.friendIds) ? raw.friendIds : [],
      incomingRequests: Array.isArray(raw.incomingRequests) ? raw.incomingRequests : [],
      outgoingRequestUserIds: Array.isArray(raw.outgoingRequestUserIds)
        ? raw.outgoingRequestUserIds
        : [],
      sessionHashes: Array.isArray(raw.sessionHashes) ? raw.sessionHashes : [],
      blockedUserIds: Array.isArray(raw.blockedUserIds) ? raw.blockedUserIds : [],
    };

    if (!raw.rating || !raw.role || !Array.isArray(raw.sessionHashes) || !Array.isArray(raw.blockedUserIds)) {
      changed = true;
    }

    if (isAdminAccountCode(user.accountCode, this.env)) {
      if (
        user.role !== 'admin' ||
        user.title !== 'GM' ||
        user.banned ||
        user.bannedUntil ||
        user.mutedUntil
      ) {
        user.role = 'admin';
        user.title = 'GM';
        user.banned = false;
        user.bannedUntil = undefined;
        user.banReason = undefined;
        user.mutedUntil = undefined;
        changed = true;
      }
    } else {
      if (user.banned && user.bannedUntil && user.bannedUntil <= now) {
        user.banned = false;
        user.bannedUntil = undefined;
        user.banReason = undefined;
        changed = true;
      }
      if (user.mutedUntil && user.mutedUntil <= now) {
        user.mutedUntil = undefined;
        changed = true;
      }
    }

    return { user, changed };
  }

  private isUserBanned(u: StoredUser): boolean {
    if (!u.banned) return false;
    if (u.bannedUntil && u.bannedUntil <= Date.now()) return false;
    return true;
  }

  private isUserMuted(u: StoredUser): boolean {
    return Boolean(u.mutedUntil && u.mutedUntil > Date.now());
  }

  private async getUser(userId: string): Promise<StoredUser | null> {
    const cached = this.userCache.get(userId);
    if (cached) {
      const { user, changed } = this.normalizeUser(cached);
      this.setUserCache(user);
      if (changed) await this.saveUser(user);
      return user;
    }
    const raw = await this.ctx.storage.get<StoredUser>(`u:${userId}`);
    if (!raw) return null;
    const { user, changed } = this.normalizeUser(raw);
    this.setUserCache(user);
    if (changed) await this.saveUser(user);
    return user;
  }

  private async saveUser(user: StoredUser): Promise<void> {
    this.setUserCache(user);
    await this.ctx.storage.put(`u:${user.userId}`, user);
  }

  private async addUsernameIndex(username: string, userId: string): Promise<void> {
    const key = `idx:uname:${username.toLowerCase()}`;
    const list = (await this.ctx.storage.get<string[]>(key)) ?? [];
    if (!list.includes(userId)) {
      list.push(userId);
      await this.ctx.storage.put(key, list);
    }
  }

  private async removeUsernameIndex(username: string, userId: string): Promise<void> {
    const key = `idx:uname:${username.toLowerCase()}`;
    const list = (await this.ctx.storage.get<string[]>(key)) ?? [];
    const next = list.filter((id) => id !== userId);
    if (next.length === 0) {
      await this.ctx.storage.delete(key);
    } else if (next.length !== list.length) {
      await this.ctx.storage.put(key, next);
    }
  }

  private async createSession(user: StoredUser): Promise<{ token: string; session: SessionRecord }> {
    const now = Date.now();
    const token = generateSessionToken();
    const tokenHash = await sha256Hex(token);
    const session: SessionRecord = {
      sessionId: crypto.randomUUID(),
      userId: user.userId,
      tokenHash,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };

    const validSessions: SessionRecord[] = [];
    for (const oldHash of user.sessionHashes) {
      const rec = await this.ctx.storage.get<SessionRecord>(`sess:${oldHash}`);
      if (rec && rec.expiresAt > now) {
        validSessions.push(rec);
      } else {
        await this.ctx.storage.delete(`sess:${oldHash}`);
      }
    }

    validSessions.push(session);
    validSessions.sort((a, b) => a.lastSeenAt - b.lastSeenAt);
    while (validSessions.length > MAX_SESSIONS_PER_USER) {
      const removed = validSessions.shift();
      if (removed) await this.ctx.storage.delete(`sess:${removed.tokenHash}`);
    }

    user.sessionHashes = validSessions.map((s) => s.tokenHash);
    await this.ctx.storage.put(`sess:${tokenHash}`, session);
    await this.saveUser(user);

    return { token, session };
  }

  private async resolveSession(authToken: string): Promise<{
    user: StoredUser;
    session: SessionRecord | null;
    tokenHash: string | null;
    legacy: boolean;
  } | null> {
    if (!authToken) return null;
    const now = Date.now();
    const tokenHash = await sha256Hex(authToken);
    const rec = await this.ctx.storage.get<SessionRecord>(`sess:${tokenHash}`);

    if (rec) {
      if (rec.expiresAt <= now) {
        await this.ctx.storage.delete(`sess:${tokenHash}`);
        const u = await this.getUser(rec.userId);
        if (u && u.sessionHashes.includes(tokenHash)) {
          u.sessionHashes = u.sessionHashes.filter((h) => h !== tokenHash);
          await this.saveUser(u);
        }
        return null;
      }
      const user = await this.getUser(rec.userId);
      if (!user) return null;
      if (user.role === 'admin' && !isAdminAccountCode(user.accountCode, this.env)) {
        await this.ctx.storage.delete(`sess:${tokenHash}`);
        user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
        await this.saveUser(user);
        return null;
      }
      if (now - rec.lastSeenAt > 5 * 60_000) {
        rec.lastSeenAt = now;
        await this.ctx.storage.put(`sess:${tokenHash}`, rec);
      }
      return { user, session: rec, tokenHash, legacy: false };
    }

    // Eski sabit tokenlar için geriye uyumluluk yedeği
    const legacyId = await this.ctx.storage.get<string>(`idx:token:${authToken}`);
    if (!legacyId) return null;
    const legacyUser = await this.getUser(legacyId);
    if (!legacyUser) return null;
    if (legacyUser.role === 'admin' && !isAdminAccountCode(legacyUser.accountCode, this.env)) {
      await this.ctx.storage.delete(`idx:token:${authToken}`);
      return null;
    }
    return { user: legacyUser, session: null, tokenHash: null, legacy: true };
  }

  private async requireUser(
    authToken: string,
    opts?: { requireRole?: 'admin' | 'mod'; allowBanned?: boolean }
  ): Promise<
    | {
        ok: true;
        user: StoredUser;
        session: SessionRecord | null;
        tokenHash: string | null;
        legacy: boolean;
      }
    | { ok: false; status: number; banned?: boolean; error: string }
  > {
    const resolved = await this.resolveSession(authToken);
    if (!resolved) {
      return { ok: false, status: 401, error: 'Oturum geçersiz.' };
    }
    const { user } = resolved;
    if (!opts?.allowBanned && this.isUserBanned(user)) {
      return {
        ok: false,
        status: 403,
        banned: true,
        error: user.banReason
          ? `Hesabınız askıya alındı: ${user.banReason}`
          : 'Hesabınız askıya alındı.',
      };
    }
    if (opts?.requireRole === 'admin' && user.role !== 'admin') {
      return { ok: false, status: 403, error: 'Yalnızca admin erişebilir.' };
    }
    if (opts?.requireRole === 'mod' && user.role !== 'admin' && user.role !== 'mod') {
      return { ok: false, status: 403, error: 'Bu işlem için moderatör yetkisi gerekir.' };
    }
    return { ok: true, ...resolved };
  }

  private async generateUniqueTag(username: string): Promise<string> {
    const base = username.toLowerCase();
    for (let i = 0; i < 40; i++) {
      const n = 1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000);
      const tag = String(n);
      const existing = await this.ctx.storage.get<string>(`idx:handle:${base}#${tag}`);
      if (!existing) return tag;
    }
    const fallback = String(10000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 89999));
    return fallback;
  }

  private async generateUniqueAccountCode(): Promise<string> {
    for (let i = 0; i < 20; i++) {
      const code = `CC-${generateCode(4)}-${generateCode(4)}`;
      const existing = await this.ctx.storage.get<string>(`idx:code:${code}`);
      if (!existing) return code;
    }
    return `CC-${generateCode(4)}-${generateCode(5)}`;
  }

  async checkPersistentRateLimit(
    key: string,
    max: number,
    windowMs: number
  ): Promise<{ allowed: boolean; retryAfterSec: number }> {
    const now = Date.now();
    const storageKey = `rl:${key}`;
    const stored = (await this.ctx.storage.get<number[]>(storageKey)) ?? [];
    const recent = stored.filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      await this.ctx.storage.put(storageKey, recent);
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    await this.ctx.storage.put(storageKey, recent);

    this.rlPruneCounter += 1;
    if (this.rlPruneCounter % 50 === 0) {
      await this.pruneEphemeralKeys(now);
    }

    return { allowed: true, retryAfterSec: 0 };
  }

  private async pruneEphemeralKeys(now: number): Promise<void> {
    const rlEntries = await this.ctx.storage.list<number[]>({ prefix: 'rl:' });
    for (const [k, stamps] of rlEntries.entries()) {
      if (!Array.isArray(stamps) || stamps.every((t) => now - t > 60 * 60_000)) {
        await this.ctx.storage.delete(k);
      }
    }
    const wstEntries = await this.ctx.storage.list<WsTicketRecord>({ prefix: 'wst:' });
    for (const [k, rec] of wstEntries.entries()) {
      if (!rec || rec.expiresAt <= now) {
        await this.ctx.storage.delete(k);
      }
    }
  }

  async checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
    const now = Date.now();
    if (this.rateMap.size > 4000) {
      for (const [k, stamps] of this.rateMap.entries()) {
        if (stamps.every((t) => now - t > 15 * 60_000)) {
          this.rateMap.delete(k);
        }
      }
    }
    const recent = (this.rateMap.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      this.rateMap.set(key, recent);
      return false;
    }
    recent.push(now);
    this.rateMap.set(key, recent);
    return true;
  }

  async reserveRoomCreation(
    ownerKey: string,
    roomCode: string
  ): Promise<{ ok: boolean; error?: string; retryAfterSec?: number }> {
    const now = Date.now();
    const map = (await this.ctx.storage.get<Record<string, RoomCreatorEntry[]>>('room_creators')) ?? {};
    const pruned: Record<string, RoomCreatorEntry[]> = {};
    for (const [k, list] of Object.entries(map)) {
      const fresh = list.filter((e) => now - e.createdAt < ROOM_CREATOR_TTL_MS);
      if (fresh.length > 0) pruned[k] = fresh;
    }

    const current = pruned[ownerKey] ?? [];
    if (current.length >= MAX_WAITING_ROOMS_PER_OWNER) {
      await this.ctx.storage.put('room_creators', pruned);
      const oldest = current[0]?.createdAt ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + ROOM_CREATOR_TTL_MS - now) / 1000));
      return {
        ok: false,
        error: 'Aynı anda en fazla 3 bekleyen oda açık tutabilirsiniz.',
        retryAfterSec,
      };
    }

    current.push({ roomCode, createdAt: now });
    pruned[ownerKey] = current;
    await this.ctx.storage.put('room_creators', pruned);
    return { ok: true };
  }

  async releaseRoomCreation(roomCode: string): Promise<void> {
    const map = (await this.ctx.storage.get<Record<string, RoomCreatorEntry[]>>('room_creators')) ?? {};
    let changed = false;
    for (const [k, list] of Object.entries(map)) {
      const next = list.filter((e) => e.roomCode !== roomCode);
      if (next.length !== list.length) {
        changed = true;
        if (next.length > 0) map[k] = next;
        else delete map[k];
      }
    }
    if (changed) {
      await this.ctx.storage.put('room_creators', map);
    }
  }

  private getOnlineMap(
    exclude?: WebSocket
  ): Map<string, { sockets: WebSocket[]; activeRoomCode?: string }> {
    const map = new Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>();
    const now = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      let meta: HubSessionMeta | undefined;
      try {
        meta = ws.deserializeAttachment() as HubSessionMeta;
      } catch {
        continue;
      }
      if (!meta?.authenticated || !meta.userId) {
        if (meta && !meta.authenticated && now - meta.connectedAt > WS_AUTH_TIMEOUT_MS) {
          try {
            ws.close(4001, 'Auth timeout');
          } catch {
            // ignore
          }
        }
        continue;
      }
      const entry = map.get(meta.userId) ?? { sockets: [], activeRoomCode: undefined };
      entry.sockets.push(ws);
      if (meta.activeRoomCode) entry.activeRoomCode = meta.activeRoomCode;
      map.set(meta.userId, entry);
    }
    return map;
  }

  private sendWs(ws: WebSocket, msg: HubServerMessage) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Kapanan soket hatalarını yoksay
    }
  }

  private broadcastToUsers(
    userIds: string[],
    msg: HubServerMessage,
    onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>
  ) {
    const map = onlineMap ?? this.getOnlineMap();
    const payload = JSON.stringify(msg);
    for (const uid of userIds) {
      const entry = map.get(uid);
      if (!entry) continue;
      for (const ws of entry.sockets) {
        try {
          ws.send(payload);
        } catch {
          // ignore closed
        }
      }
    }
  }

  private broadcastAll(msg: HubServerMessage, exclude?: WebSocket) {
    const payload = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      let meta: HubSessionMeta | undefined;
      try {
        meta = ws.deserializeAttachment() as HubSessionMeta;
      } catch {
        continue;
      }
      if (!meta?.authenticated || !meta.userId) continue;
      try {
        ws.send(payload);
      } catch {
        // ignore closed
      }
    }
  }

  private async buildBlockedSummary(user: StoredUser): Promise<BlockedUserSummary[]> {
    const out: BlockedUserSummary[] = [];
    for (const bid of user.blockedUserIds) {
      const b = await this.getUser(bid);
      if (b) out.push({ userId: b.userId, handle: b.handle });
    }
    return out;
  }

  private async getOpenRoomsMap(): Promise<Record<string, OpenRoomListing>> {
    let map = this.openRoomsCache;
    if (!map) {
      map = (await this.ctx.storage.get<Record<string, OpenRoomListing>>('open_rooms')) ?? {};
      this.openRoomsCache = map;
    }
    const now = Date.now();
    let changed = false;
    for (const [code, item] of Object.entries(map)) {
      if (now - item.createdAt > ROOM_LISTING_TTL_MS) {
        delete map[code];
        changed = true;
      }
    }
    if (changed) {
      this.openRoomsCache = map;
      await this.ctx.storage.put('open_rooms', map);
    }
    return map;
  }

  private async buildFriendsSummary(
    user: StoredUser,
    onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>,
    openRoomsMap?: Record<string, OpenRoomListing>
  ): Promise<FriendSummary[]> {
    const map = onlineMap ?? this.getOnlineMap();
    const openMap = openRoomsMap ?? (await this.getOpenRoomsMap());
    const list: FriendSummary[] = [];
    for (const fid of user.friendIds) {
      const f = await this.getUser(fid);
      if (!f) continue;
      const live = map.get(fid);
      const visibleRoom =
        live?.activeRoomCode && openMap[live.activeRoomCode] ? live.activeRoomCode : undefined;
      list.push({
        userId: f.userId,
        username: f.username,
        tag: f.tag,
        handle: f.handle,
        title: f.title,
        rating: f.rating.rating,
        rd: f.rating.rd,
        online: Boolean(live && live.sockets.length > 0),
        activeRoomCode: visibleRoom,
        stats: f.stats,
      });
    }
    list.sort(
      (a, b) => Number(b.online) - Number(a.online) || a.username.localeCompare(b.username)
    );
    return list;
  }

  private async pushFriendsUpdate(
    userIds: string[],
    onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>
  ) {
    const map = onlineMap ?? this.getOnlineMap();
    const openMap = await this.getOpenRoomsMap();
    for (const uid of new Set(userIds)) {
      const entry = map.get(uid);
      if (!entry || entry.sockets.length === 0) continue;
      const u = await this.getUser(uid);
      if (!u) continue;
      const [friends, blockedUsers] = await Promise.all([
        this.buildFriendsSummary(u, map, openMap),
        this.buildBlockedSummary(u),
      ]);
      const msg: HubServerMessage = {
        type: 'friends_updated',
        friends,
        incomingRequests: u.incomingRequests,
        blockedUsers,
      };
      for (const ws of entry.sockets) {
        this.sendWs(ws, msg);
      }
    }
  }

  private async getPrunedOpenRooms(): Promise<OpenRoomListing[]> {
    const map = await this.getOpenRoomsMap();
    return Object.values(map).sort((a, b) => {
      if (a.status !== b.status) return a.status === 'waiting' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  }

  private async getPrunedQueue(
    exclude?: WebSocket
  ): Promise<{ queue: QueueEntry[]; counts: Record<string, number> }> {
    const online = this.getOnlineMap(exclude);
    const raw = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
    const queue = raw.filter((q) => online.has(q.userId));
    if (queue.length !== raw.length) {
      await this.ctx.storage.put('match_queue', queue);
    }
    const counts: Record<string, number> = {};
    for (const q of queue) {
      counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
    }
    return { queue, counts };
  }

  private async tryMatchQueue(exclude?: WebSocket): Promise<void> {
    const { queue } = await this.getPrunedQueue(exclude);
    if (queue.length < 2) {
      const counts: Record<string, number> = {};
      for (const q of queue) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
      const online = this.getOnlineMap(exclude);
      const now = Date.now();
      for (const q of queue) {
        const w = getQueueWindow(now - q.joinedAt);
        this.broadcastToUsers(
          [q.userId],
          { type: 'queue_status', activeKey: q.timeKey, searchRange: Number.isFinite(w) ? w : null },
          online
        );
      }
      this.broadcastAll({ type: 'queue_counts', counts }, exclude);
      return;
    }

    const blockedByUser = new Map<string, Set<string>>();
    for (const q of queue) {
      const u = await this.getUser(q.userId);
      blockedByUser.set(q.userId, new Set(u?.blockedUserIds ?? []));
    }

    const now = Date.now();
    const matchedIds = new Set<string>();
    const pairs: Array<[QueueEntry, QueueEntry]> = [];

    for (let i = 0; i < queue.length; i++) {
      const a = queue[i];
      if (matchedIds.has(a.userId)) continue;
      const winA = getQueueWindow(now - a.joinedAt);
      const aBlocked = blockedByUser.get(a.userId);
      let bestIdx = -1;
      let bestDiff = Infinity;

      for (let j = i + 1; j < queue.length; j++) {
        const b = queue[j];
        if (
          matchedIds.has(b.userId) ||
          b.timeKey !== a.timeKey ||
          b.timeControl.initialMs !== a.timeControl.initialMs ||
          b.timeControl.incrementMs !== a.timeControl.incrementMs
        ) {
          continue;
        }
        const bBlocked = blockedByUser.get(b.userId);
        if (aBlocked?.has(b.userId) || bBlocked?.has(a.userId)) continue;
        const winB = getQueueWindow(now - b.joinedAt);
        const allowed = Math.max(winA, winB);
        const diff = Math.abs(a.rating - b.rating);
        if (diff <= allowed && diff < bestDiff) {
          bestDiff = diff;
          bestIdx = j;
        }
      }

      if (bestIdx >= 0) {
        const b = queue[bestIdx];
        matchedIds.add(a.userId);
        matchedIds.add(b.userId);
        pairs.push([a, b]);
      }
    }

    const remaining = queue.filter((q) => !matchedIds.has(q.userId));
    if (pairs.length > 0) {
      await this.ctx.storage.put('match_queue', remaining);
    }

    const online = this.getOnlineMap(exclude);

    for (const [a, b] of pairs) {
      const uA = await this.getUser(a.userId);
      let roomCode = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateCode(6);
        const id = this.env.CHESS_ROOM.idFromName(candidate);
        const stub = this.env.CHESS_ROOM.get(id);
        const res = await stub.initRoom({
          roomCode: candidate,
          timeControl: a.timeControl,
          colorPref: 'random',
          isPublic: false,
          hostName: uA?.username || 'Oyuncu',
          hostHandle: uA?.handle,
          hostTitle: uA?.title,
          hostRating: uA?.rating.rating,
        });
        if (res.ok) {
          roomCode = candidate;
          break;
        }
      }

      if (roomCode) {
        this.broadcastToUsers(
          [a.userId, b.userId],
          { type: 'match_found', roomCode, timeControl: a.timeControl },
          online
        );
      } else {
        this.broadcastToUsers(
          [a.userId, b.userId],
          { type: 'error', message: 'Eşleştirme odası oluşturulamadı.' },
          online
        );
      }
    }

    const counts: Record<string, number> = {};
    for (const q of remaining) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
    this.broadcastAll({ type: 'queue_counts', counts }, exclude);

    for (const q of remaining) {
      const w = getQueueWindow(now - q.joinedAt);
      this.broadcastToUsers(
        [q.userId],
        { type: 'queue_status', activeKey: q.timeKey, searchRange: Number.isFinite(w) ? w : null },
        online
      );
    }

    if (remaining.length >= 2) {
      await this.ctx.storage.setAlarm(Date.now() + QUEUE_ALARM_INTERVAL_MS);
    }
  }

  async alarm() {
    await this.tryMatchQueue();
  }

  // --- RPC API ---

  private async createUserRecord(opts: {
    username: string;
    accountCode: string;
    role: UserRole;
    title?: PlayerTitle;
  }): Promise<StoredUser> {
    const username = sanitizeRegisteredUsername(opts.username, {
      allowReserved: opts.role === 'admin',
    });
    const tag = await this.generateUniqueTag(username);
    const handle = `${username}#${tag}`;
    const userId = crypto.randomUUID();

    const user: StoredUser = {
      userId,
      username,
      tag,
      handle,
      accountCode: opts.accountCode,
      sessionHashes: [],
      blockedUserIds: [],
      title: opts.title,
      role: opts.role,
      rating: { ...DEFAULT_RATING },
      createdAt: Date.now(),
      stats: { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
      friendIds: [],
      incomingRequests: [],
      outgoingRequestUserIds: [],
    };

    this.setUserCache(user);
    await this.ctx.storage.put(`u:${userId}`, user);
    await this.ctx.storage.put(`idx:code:${opts.accountCode}`, userId);
    await this.ctx.storage.put(`idx:handle:${handle.toLowerCase()}`, userId);
    await this.addUsernameIndex(username, userId);

    return user;
  }

  async registerUser(usernameRaw: string): Promise<{
    ok: true;
    authToken: string;
    accountCode: string;
    profile: UserProfile;
    activeSessions: number;
  }> {
    const accountCode = await this.generateUniqueAccountCode();
    const user = await this.createUserRecord({
      username: usernameRaw,
      accountCode,
      role: 'user',
    });
    const { token } = await this.createSession(user);

    return {
      ok: true,
      authToken: token,
      accountCode,
      profile: toProfile(user),
      activeSessions: user.sessionHashes.length,
    };
  }

  async loginWithCode(codeRaw: string): Promise<{
    ok: boolean;
    status: number;
    authToken?: string;
    accountCode?: string;
    profile?: UserProfile;
    activeSessions?: number;
    error?: string;
  }> {
    const normalized = normalizeAccountCode(codeRaw);
    if (!normalized) {
      return { ok: false, status: 400, error: 'Geçerli bir hesap kodu girin.' };
    }

    const isAdminCode = isAdminAccountCode(normalized, this.env);
    let userId = await this.ctx.storage.get<string>(`idx:code:${normalized}`);

    if (userId) {
      const existingByCode = await this.getUser(userId);
      if (existingByCode && existingByCode.role === 'admin' && !isAdminCode) {
        await this.ctx.storage.delete(`idx:code:${normalized}`);
        for (const h of existingByCode.sessionHashes) {
          await this.ctx.storage.delete(`sess:${h}`);
        }
        if (existingByCode.authToken) {
          await this.ctx.storage.delete(`idx:token:${existingByCode.authToken}`);
          existingByCode.authToken = undefined;
        }
        existingByCode.sessionHashes = [];
        await this.saveUser(existingByCode);
        for (const ws of this.ctx.getWebSockets()) {
          try {
            const meta = ws.deserializeAttachment() as HubSessionMeta;
            if (meta?.authenticated && meta.userId === existingByCode.userId) {
              this.sendWs(ws, {
                type: 'kicked',
                reason: 'Yönetici anahtarı yenilendi.',
                revoked: true,
              });
              ws.close(4001, 'Admin code rotated');
            }
          } catch {
            // ignore
          }
        }
        return { ok: false, status: 401, error: 'Bu yönetici kodu geçersiz kılındı.' };
      }
    }

    if (!userId && isAdminCode) {
      const entries = await this.ctx.storage.list<StoredUser>({ prefix: 'u:' });
      let rotatedAdmin: StoredUser | null = null;
      for (const raw of entries.values()) {
        if (raw.role === 'admin' && !isAdminAccountCode(raw.accountCode, this.env)) {
          rotatedAdmin = this.normalizeUser(raw).user;
          break;
        }
      }
      if (rotatedAdmin) {
        await this.ctx.storage.delete(`idx:code:${rotatedAdmin.accountCode}`);
        for (const h of rotatedAdmin.sessionHashes) {
          await this.ctx.storage.delete(`sess:${h}`);
        }
        if (rotatedAdmin.authToken) {
          await this.ctx.storage.delete(`idx:token:${rotatedAdmin.authToken}`);
          rotatedAdmin.authToken = undefined;
        }
        for (const ws of this.ctx.getWebSockets()) {
          try {
            const meta = ws.deserializeAttachment() as HubSessionMeta;
            if (meta?.authenticated && meta.userId === rotatedAdmin.userId) {
              this.sendWs(ws, {
                type: 'kicked',
                reason: 'Yönetici anahtarı yenilendi.',
                revoked: true,
              });
              ws.close(4001, 'Admin code rotated');
            }
          } catch {
            // ignore
          }
        }
        rotatedAdmin.accountCode = normalized;
        rotatedAdmin.role = 'admin';
        rotatedAdmin.title = 'GM';
        rotatedAdmin.banned = false;
        rotatedAdmin.bannedUntil = undefined;
        rotatedAdmin.banReason = undefined;
        rotatedAdmin.mutedUntil = undefined;
        rotatedAdmin.sessionHashes = [];
        await this.ctx.storage.put(`idx:code:${normalized}`, rotatedAdmin.userId);
        await this.saveUser(rotatedAdmin);
        const { token } = await this.createSession(rotatedAdmin);
        return {
          ok: true,
          status: 200,
          authToken: token,
          accountCode: rotatedAdmin.accountCode,
          profile: toProfile(rotatedAdmin),
          activeSessions: rotatedAdmin.sessionHashes.length,
        };
      }

      const adminUser = await this.createUserRecord({
        username: 'Ahmet',
        accountCode: normalized,
        role: 'admin',
        title: 'GM',
      });
      const { token } = await this.createSession(adminUser);
      return {
        ok: true,
        status: 200,
        authToken: token,
        accountCode: adminUser.accountCode,
        profile: toProfile(adminUser),
        activeSessions: adminUser.sessionHashes.length,
      };
    }

    if (!userId) {
      return { ok: false, status: 404, error: 'Bu koda ait hesap bulunamadı.' };
    }

    const user = await this.getUser(userId);
    if (!user) {
      return { ok: false, status: 404, error: 'Hesap kaydı bulunamadı.' };
    }

    if (this.isUserBanned(user)) {
      return {
        ok: false,
        status: 403,
        error: user.banReason
          ? `Hesabınız askıya alındı: ${user.banReason}`
          : 'Hesabınız askıya alındı.',
      };
    }

    const { token } = await this.createSession(user);
    return {
      ok: true,
      status: 200,
      authToken: token,
      accountCode: user.accountCode,
      profile: toProfile(user),
      activeSessions: user.sessionHashes.length,
    };
  }

  async getMe(authToken: string): Promise<{
    ok: boolean;
    status: number;
    banned?: boolean;
    rotatedToken?: string;
    activeSessions?: number;
    accountCode?: string;
    profile?: UserProfile;
    friends?: FriendSummary[];
    incomingRequests?: FriendRequestItem[];
    blockedUsers?: BlockedUserSummary[];
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user, session, tokenHash, legacy } = auth;

    let rotatedToken: string | undefined;
    const now = Date.now();
    if (legacy || (session && now - session.createdAt > SESSION_ROTATE_AGE_MS)) {
      if (tokenHash) {
        await this.ctx.storage.delete(`sess:${tokenHash}`);
        user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
      }
      if (legacy && user.authToken) {
        await this.ctx.storage.delete(`idx:token:${user.authToken}`);
        user.authToken = undefined;
      }
      const next = await this.createSession(user);
      rotatedToken = next.token;
    }

    const [friends, blockedUsers] = await Promise.all([
      this.buildFriendsSummary(user),
      this.buildBlockedSummary(user),
    ]);

    return {
      ok: true,
      status: 200,
      rotatedToken,
      activeSessions: Math.max(1, user.sessionHashes.length),
      accountCode: user.accountCode,
      profile: toProfile(user),
      friends,
      incomingRequests: user.incomingRequests,
      blockedUsers,
    };
  }

  async refreshSession(authToken: string): Promise<{
    ok: boolean;
    status: number;
    authToken?: string;
    activeSessions?: number;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user, session, tokenHash, legacy } = auth;

    const oldSessionId = session?.sessionId;
    if (tokenHash) {
      await this.ctx.storage.delete(`sess:${tokenHash}`);
      user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
    }
    if (legacy && user.authToken) {
      await this.ctx.storage.delete(`idx:token:${user.authToken}`);
      user.authToken = undefined;
    }

    const next = await this.createSession(user);
    if (oldSessionId) {
      for (const ws of this.ctx.getWebSockets()) {
        try {
          const meta = ws.deserializeAttachment() as HubSessionMeta;
          if (meta?.authenticated && meta.userId === user.userId && meta.sessionId === oldSessionId) {
            meta.sessionId = next.session.sessionId;
            ws.serializeAttachment(meta);
          }
        } catch {
          // ignore
        }
      }
    }

    return {
      ok: true,
      status: 200,
      authToken: next.token,
      activeSessions: Math.max(1, user.sessionHashes.length),
    };
  }

  async logoutSession(authToken: string): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken, { allowBanned: true });
    if (!auth.ok) return auth;
    const { user, session, tokenHash, legacy } = auth;

    if (tokenHash) {
      await this.ctx.storage.delete(`sess:${tokenHash}`);
      user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
    }
    if (legacy) {
      await this.ctx.storage.delete(`idx:token:${authToken}`);
      user.authToken = undefined;
    }
    await this.saveUser(user);

    if (session?.sessionId) {
      for (const ws of this.ctx.getWebSockets()) {
        try {
          const meta = ws.deserializeAttachment() as HubSessionMeta;
          if (meta?.authenticated && meta.userId === user.userId && meta.sessionId === session.sessionId) {
            this.sendWs(ws, { type: 'kicked', reason: 'Oturumdan çıkış yapıldı.', revoked: true });
            ws.close(4001, 'Logged out');
          }
        } catch {
          // ignore
        }
      }
    }

    return { ok: true, status: 200 };
  }

  async logoutAllSessions(
    authToken: string,
    keepCurrent = false
  ): Promise<{
    ok: boolean;
    status: number;
    authToken?: string;
    activeSessions?: number;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user, session, tokenHash } = auth;

    const hashesToDelete = new Set<string>(user.sessionHashes);
    if (tokenHash) hashesToDelete.add(tokenHash);

    for (const h of hashesToDelete) {
      await this.ctx.storage.delete(`sess:${h}`);
    }
    if (user.authToken) {
      await this.ctx.storage.delete(`idx:token:${user.authToken}`);
      user.authToken = undefined;
    }
    await this.ctx.storage.delete(`idx:token:${authToken}`);

    const oldSessionId = session?.sessionId;
    user.sessionHashes = [];

    if (keepCurrent) {
      const next = await this.createSession(user);
      for (const ws of this.ctx.getWebSockets()) {
        try {
          const meta = ws.deserializeAttachment() as HubSessionMeta;
          if (!meta?.authenticated || meta.userId !== user.userId) continue;
          if (oldSessionId && meta.sessionId === oldSessionId) {
            meta.sessionId = next.session.sessionId;
            ws.serializeAttachment(meta);
          } else {
            this.sendWs(ws, {
              type: 'kicked',
              reason: 'Oturumunuz başka bir cihazdan kapatıldı.',
              revoked: true,
            });
            ws.close(4001, 'Session revoked');
          }
        } catch {
          // ignore
        }
      }
      return {
        ok: true,
        status: 200,
        authToken: next.token,
        activeSessions: 1,
      };
    }

    await this.saveUser(user);
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() as HubSessionMeta;
        if (meta?.authenticated && meta.userId === user.userId) {
          this.sendWs(ws, {
            type: 'kicked',
            reason: 'Tüm cihazlardan çıkış yapıldı.',
            revoked: true,
          });
          ws.close(4001, 'All sessions revoked');
        }
      } catch {
        // ignore
      }
    }

    return { ok: true, status: 200, activeSessions: 0 };
  }

  async issueWsTicket(authToken: string): Promise<{
    ok: boolean;
    status: number;
    ticket?: string;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user, session } = auth;

    const ticket = crypto.randomUUID();
    const record: WsTicketRecord = {
      userId: user.userId,
      sessionId: session?.sessionId,
      expiresAt: Date.now() + WS_TICKET_TTL_MS,
    };
    await this.ctx.storage.put(`wst:${ticket}`, record);
    return { ok: true, status: 200, ticket };
  }

  async consumeWsTicket(ticket: string): Promise<{
    ok: boolean;
    status: number;
    userId?: string;
    sessionId?: string;
    profile?: UserProfile;
    mutedUntil?: number;
    error?: string;
  }> {
    if (!ticket) return { ok: false, status: 401, error: 'Bağlantı bileti eksik.' };
    const key = `wst:${ticket}`;
    const record = await this.ctx.storage.get<WsTicketRecord>(key);
    await this.ctx.storage.delete(key);

    if (!record || record.expiresAt < Date.now()) {
      return { ok: false, status: 401, error: 'Bağlantı bileti geçersiz veya süresi doldu.' };
    }

    const user = await this.getUser(record.userId);
    if (!user) return { ok: false, status: 401, error: 'Kullanıcı bulunamadı.' };
    if (user.role === 'admin' && !isAdminAccountCode(user.accountCode, this.env)) {
      return { ok: false, status: 401, error: 'Yönetici oturumu geçersiz.' };
    }
    if (this.isUserBanned(user)) {
      return {
        ok: false,
        status: 403,
        error: user.banReason
          ? `Hesabınız askıya alındı: ${user.banReason}`
          : 'Hesabınız askıya alındı.',
      };
    }

    return {
      ok: true,
      status: 200,
      userId: user.userId,
      sessionId: record.sessionId,
      profile: toProfile(user),
      mutedUntil: this.isUserMuted(user) ? user.mutedUntil : undefined,
    };
  }

  async getModerationState(userId: string): Promise<{
    exists: boolean;
    role: UserRole;
    title?: PlayerTitle;
    banned: boolean;
    banReason?: string;
    muted: boolean;
    mutedUntil?: number;
  }> {
    const user = await this.getUser(userId);
    if (!user) {
      return { exists: false, role: 'user', banned: false, muted: false };
    }
    const effectiveRole: UserRole =
      user.role === 'admin' && !isAdminAccountCode(user.accountCode, this.env) ? 'user' : user.role;
    return {
      exists: true,
      role: effectiveRole,
      title: user.title,
      banned: this.isUserBanned(user),
      banReason: user.banReason,
      muted: this.isUserMuted(user),
      mutedUntil: user.mutedUntil,
    };
  }

  async updateUsername(
    authToken: string,
    usernameRaw: string
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user } = auth;

    const username = sanitizeRegisteredUsername(usernameRaw, {
      allowReserved: user.role === 'admin',
    });
    if (username === user.username) {
      return { ok: true, status: 200, profile: toProfile(user) };
    }

    const oldUsername = user.username;
    const oldHandleKey = `idx:handle:${user.handle.toLowerCase()}`;
    const candidateKey = `idx:handle:${username.toLowerCase()}#${user.tag}`;
    const candidateOwner = await this.ctx.storage.get<string>(candidateKey);
    const nextTag =
      !candidateOwner || candidateOwner === user.userId
        ? user.tag
        : await this.generateUniqueTag(username);

    await this.ctx.storage.delete(oldHandleKey);
    await this.removeUsernameIndex(oldUsername, user.userId);

    user.username = username;
    user.tag = nextTag;
    user.handle = `${username}#${nextTag}`;
    await this.saveUser(user);
    await this.ctx.storage.put(`idx:handle:${user.handle.toLowerCase()}`, user.userId);
    await this.addUsernameIndex(username, user.userId);

    await this.pushFriendsUpdate([user.userId, ...user.friendIds]);
    return { ok: true, status: 200, profile: toProfile(user) };
  }

  async getFriendsData(authToken: string): Promise<{
    ok: boolean;
    status: number;
    friends?: FriendSummary[];
    incomingRequests?: FriendRequestItem[];
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user } = auth;
    const friends = await this.buildFriendsSummary(user);
    return {
      ok: true,
      status: 200,
      friends,
      incomingRequests: user.incomingRequests,
    };
  }

  async sendFriendRequest(
    authToken: string,
    targetQueryRaw: string
  ): Promise<{ ok: boolean; status: number; message?: string; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const me = auth.user;

    const allowed = await this.checkRateLimit(`friendreq:${me.userId}`, 15, 60_000);
    if (!allowed) {
      return { ok: false, status: 429, error: 'Çok hızlı arkadaşlık isteği gönderiyorsunuz.' };
    }

    const query = sanitizeText(targetQueryRaw, 30);
    if (!query) return { ok: false, status: 400, error: 'Kullanıcı adı veya etiket girin.' };

    let target: StoredUser | null = null;
    const directId = await this.ctx.storage.get<string>(`idx:handle:${query.toLowerCase()}`);
    if (directId) {
      target = await this.getUser(directId);
    } else if (!query.includes('#')) {
      const lower = query.toLowerCase();
      let ids = (await this.ctx.storage.get<string[]>(`idx:uname:${lower}`)) ?? [];

      // Eski hesaplar için tek seferlik indeks doldurma yedeği
      if (ids.length === 0) {
        const entries = await this.ctx.storage.list<StoredUser>({ prefix: 'u:' });
        const foundIds: string[] = [];
        for (const u of entries.values()) {
          if (u.username.toLowerCase() === lower) {
            foundIds.push(u.userId);
          }
        }
        if (foundIds.length > 0) {
          await this.ctx.storage.put(`idx:uname:${lower}`, foundIds);
          ids = foundIds;
        }
      }

      if (ids.length === 1) {
        target = await this.getUser(ids[0]);
      } else if (ids.length > 1) {
        return {
          ok: false,
          status: 409,
          error: `Birden fazla "${query}" kullanıcısı var. Lütfen #etiket ile yazın (örn: ${query}#1234).`,
        };
      }
    }

    if (!target) {
      return {
        ok: false,
        status: 404,
        error: 'Kullanıcı bulunamadı. Örnek format: Ahmet#4821',
      };
    }

    if (target.userId === me.userId) {
      return { ok: false, status: 400, error: 'Kendinizi arkadaş olarak ekleyemezsiniz.' };
    }

    if (me.friendIds.includes(target.userId)) {
      return { ok: false, status: 400, error: `${target.handle} zaten arkadaşınız.` };
    }

    if (me.blockedUserIds.includes(target.userId) || target.blockedUserIds.includes(me.userId)) {
      return {
        ok: false,
        status: 403,
        error: 'Engelleme nedeniyle bu kullanıcıya arkadaşlık isteği gönderilemiyor.',
      };
    }

    const mutualIdx = me.incomingRequests.findIndex((r) => r.fromUserId === target!.userId);
    if (mutualIdx >= 0) {
      me.incomingRequests.splice(mutualIdx, 1);
      if (!me.friendIds.includes(target.userId)) me.friendIds.push(target.userId);
      if (!target.friendIds.includes(me.userId)) target.friendIds.push(me.userId);
      target.outgoingRequestUserIds = target.outgoingRequestUserIds.filter((id) => id !== me.userId);
      await this.saveUser(me);
      await this.saveUser(target);
      await this.pushFriendsUpdate([me.userId, target.userId]);
      return { ok: true, status: 200, message: `${target.handle} ile arkadaş oldunuz!` };
    }

    if (target.incomingRequests.some((r) => r.fromUserId === me.userId)) {
      return { ok: true, status: 200, message: `${target.handle} kullanıcısına istek zaten gönderildi.` };
    }

    target.incomingRequests.push({
      fromUserId: me.userId,
      fromUsername: me.username,
      fromHandle: me.handle,
      createdAt: Date.now(),
    });
    if (!me.outgoingRequestUserIds.includes(target.userId)) {
      me.outgoingRequestUserIds.push(target.userId);
    }

    await this.saveUser(target);
    await this.saveUser(me);
    await this.pushFriendsUpdate([target.userId]);

    return { ok: true, status: 200, message: `${target.handle} kullanıcısına arkadaşlık isteği gönderildi.` };
  }

  async respondFriendRequest(
    authToken: string,
    fromUserId: string,
    accept: boolean
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const me = auth.user;

    me.incomingRequests = me.incomingRequests.filter((r) => r.fromUserId !== fromUserId);
    const sender = await this.getUser(fromUserId);
    if (sender) {
      sender.outgoingRequestUserIds = sender.outgoingRequestUserIds.filter((id) => id !== me.userId);
      if (
        accept &&
        !me.blockedUserIds.includes(sender.userId) &&
        !sender.blockedUserIds.includes(me.userId)
      ) {
        if (!me.friendIds.includes(sender.userId)) me.friendIds.push(sender.userId);
        if (!sender.friendIds.includes(me.userId)) sender.friendIds.push(me.userId);
      }
      await this.saveUser(sender);
    }
    await this.saveUser(me);
    await this.pushFriendsUpdate(sender ? [me.userId, sender.userId] : [me.userId]);
    return { ok: true, status: 200 };
  }

  async removeFriend(
    authToken: string,
    friendUserId: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const me = auth.user;

    me.friendIds = me.friendIds.filter((id) => id !== friendUserId);
    await this.saveUser(me);

    const other = await this.getUser(friendUserId);
    if (other) {
      other.friendIds = other.friendIds.filter((id) => id !== me.userId);
      await this.saveUser(other);
    }

    await this.pushFriendsUpdate(other ? [me.userId, other.userId] : [me.userId]);
    return { ok: true, status: 200 };
  }

  async blockUser(
    authToken: string,
    targetUserId: string
  ): Promise<{
    ok: boolean;
    status: number;
    blockedUsers?: BlockedUserSummary[];
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const me = auth.user;
    if (targetUserId === me.userId) {
      return { ok: false, status: 400, error: 'Kendinizi engelleyemezsiniz.' };
    }

    const target = await this.getUser(targetUserId);
    if (!target) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
    if (target.role === 'admin' || isAdminAccountCode(target.accountCode, this.env)) {
      return { ok: false, status: 403, error: 'Yöneticiler engellenemez.' };
    }

    if (!me.blockedUserIds.includes(target.userId)) {
      me.blockedUserIds = [target.userId, ...me.blockedUserIds].slice(0, 200);
    }

    me.friendIds = me.friendIds.filter((id) => id !== target.userId);
    me.incomingRequests = me.incomingRequests.filter((r) => r.fromUserId !== target.userId);
    me.outgoingRequestUserIds = me.outgoingRequestUserIds.filter((id) => id !== target.userId);

    target.friendIds = target.friendIds.filter((id) => id !== me.userId);
    target.incomingRequests = target.incomingRequests.filter((r) => r.fromUserId !== me.userId);
    target.outgoingRequestUserIds = target.outgoingRequestUserIds.filter((id) => id !== me.userId);

    await this.saveUser(me);
    await this.saveUser(target);
    await this.pushFriendsUpdate([me.userId, target.userId]);

    return {
      ok: true,
      status: 200,
      blockedUsers: await this.buildBlockedSummary(me),
    };
  }

  async unblockUser(
    authToken: string,
    targetUserId: string
  ): Promise<{
    ok: boolean;
    status: number;
    blockedUsers?: BlockedUserSummary[];
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const me = auth.user;

    me.blockedUserIds = me.blockedUserIds.filter((id) => id !== targetUserId);
    await this.saveUser(me);
    await this.pushFriendsUpdate([me.userId]);

    return {
      ok: true,
      status: 200,
      blockedUsers: await this.buildBlockedSummary(me),
    };
  }

  async getUserProfileAndGames(
    authToken: string,
    targetUserId: string
  ): Promise<{
    ok: boolean;
    status: number;
    profile?: UserProfile;
    games?: CloudGameRecord[];
    online?: boolean;
    activeRoomCode?: string;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const user = await this.getUser(targetUserId);
    if (!user) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

    const isSelf = caller.userId === user.userId;
    const isFriend = caller.friendIds.includes(user.userId);
    const isAdmin = caller.role === 'admin';

    if (!isAdmin && user.blockedUserIds.includes(caller.userId)) {
      return { ok: false, status: 403, error: 'Bu kullanıcının profiline erişemezsiniz.' };
    }
    if (!isSelf && !isFriend && !isAdmin) {
      return {
        ok: false,
        status: 403,
        error: 'Bu oyuncunun maç geçmişi yalnızca arkadaşlarına açıktır.',
      };
    }

    const rawGames = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${targetUserId}`)) ?? [];
    const games =
      isSelf || isAdmin ? rawGames : rawGames.map((g) => ({ ...g, roomCode: '' }));

    const online = this.getOnlineMap().get(targetUserId);
    const openMap = await this.getOpenRoomsMap();
    const liveRoom = online?.activeRoomCode;
    const visibleRoomCode =
      liveRoom && (isSelf || isAdmin || Boolean(openMap[liveRoom])) ? liveRoom : undefined;

    return {
      ok: true,
      status: 200,
      profile: toProfile(user),
      games,
      online: Boolean(online && online.sockets.length > 0),
      activeRoomCode: visibleRoomCode,
    };
  }

  async recordFinishedGame(game: CloudGameRecord): Promise<{
    whiteDelta?: number;
    blackDelta?: number;
    whiteRating?: number;
    blackRating?: number;
  }> {
    const existingRecord = await this.ctx.storage.get<CloudGameRecord>(`game:${game.id}`);
    if (existingRecord) {
      return {
        whiteDelta: existingRecord.white.ratingDelta,
        blackDelta: existingRecord.black.ratingDelta,
      };
    }

    const record: CloudGameRecord = {
      ...game,
      white: { ...game.white },
      black: { ...game.black },
    };

    const participants = new Map<string, 'w' | 'b'>();
    if (record.white.userId) participants.set(record.white.userId, 'w');
    if (record.black.userId && record.black.userId !== record.white.userId) {
      participants.set(record.black.userId, 'b');
    }

    let whiteDelta: number | undefined;
    let blackDelta: number | undefined;
    let whiteRating: number | undefined;
    let blackRating: number | undefined;

    const wUser = record.white.userId ? await this.getUser(record.white.userId) : null;
    const bUser = record.black.userId ? await this.getUser(record.black.userId) : null;

    if (wUser) record.white.title = wUser.title;
    if (bUser) record.black.title = bUser.title;

    // Glicko-2 tek puanlı sistem: başlangıç standart satranç ve iki farklı kayıtlı oyuncu arasında sonuç varsa uygula
    if (
      record.result !== '*' &&
      !record.initialFen &&
      wUser &&
      bUser &&
      wUser.userId !== bUser.userId
    ) {
      const wBefore = wUser.rating.rating;
      const bBefore = bUser.rating.rating;
      const ratedRes = matchGlicko2(wUser.rating, bUser.rating, record.result);
      wUser.rating = ratedRes.whiteNext;
      bUser.rating = ratedRes.blackNext;
      whiteDelta = ratedRes.whiteDelta;
      blackDelta = ratedRes.blackDelta;
      whiteRating = wUser.rating.rating;
      blackRating = bUser.rating.rating;

      record.white.ratingBefore = wBefore;
      record.white.ratingDelta = whiteDelta;
      record.black.ratingBefore = bBefore;
      record.black.ratingDelta = blackDelta;
    }

    await this.ctx.storage.put(`game:${record.id}`, record);

    const online = this.getOnlineMap();
    const updatedFriendTargets: string[] = [];

    for (const [uid, side] of participants.entries()) {
      const user = uid === wUser?.userId ? wUser : uid === bUser?.userId ? bUser : await this.getUser(uid);
      if (!user) continue;

      if (record.result !== '*') {
        user.stats.gamesPlayed += 1;
        if (record.result === '1/2-1/2') {
          user.stats.draws += 1;
        } else if (
          (record.result === '1-0' && side === 'w') ||
          (record.result === '0-1' && side === 'b')
        ) {
          user.stats.wins += 1;
        } else {
          user.stats.losses += 1;
        }
        await this.saveUser(user);
      }

      const existingGames = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${uid}`)) ?? [];
      const next = [record, ...existingGames.filter((g) => g.id !== record.id)].slice(
        0,
        MAX_GAMES_PER_USER
      );
      await this.ctx.storage.put(`games:${uid}`, next);

      this.broadcastToUsers([uid], { type: 'profile_updated', profile: toProfile(user) }, online);
      updatedFriendTargets.push(uid, ...user.friendIds);
    }

    if (updatedFriendTargets.length > 0) {
      await this.pushFriendsUpdate(updatedFriendTargets, online);
    }

    return { whiteDelta, blackDelta, whiteRating, blackRating };
  }

  async updateGameAccuracy(
    authToken: string,
    gameId: string,
    whiteAccuracy: number,
    blackAccuracy: number,
    opening?: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const game = await this.ctx.storage.get<CloudGameRecord>(`game:${gameId}`);
    if (!game) return { ok: false, status: 404, error: 'Maç bulunamadı.' };

    const isParticipant =
      game.white.userId === caller.userId || game.black.userId === caller.userId;
    if (caller.role !== 'admin' && !isParticipant) {
      return { ok: false, status: 403, error: 'Bu maçın analiz bilgisini güncelleme yetkiniz yok.' };
    }

    const wAcc = Number(Math.max(0, Math.min(100, whiteAccuracy)).toFixed(1));
    const bAcc = Number(Math.max(0, Math.min(100, blackAccuracy)).toFixed(1));
    const cleanOpening = opening ? sanitizeText(opening, 120) : game.opening;
    game.whiteAccuracy = wAcc;
    game.blackAccuracy = bAcc;
    if (cleanOpening) game.opening = cleanOpening;
    await this.ctx.storage.put(`game:${gameId}`, game);

    const uids = new Set<string>();
    if (game.white.userId) uids.add(game.white.userId);
    if (game.black.userId) uids.add(game.black.userId);

    for (const uid of uids) {
      const list = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${uid}`)) ?? [];
      const next = list.map((g) =>
        g.id === gameId
          ? {
              ...g,
              whiteAccuracy: wAcc,
              blackAccuracy: bAcc,
              ...(cleanOpening ? { opening: cleanOpening } : {}),
            }
          : g
      );
      await this.ctx.storage.put(`games:${uid}`, next);
    }
    return { ok: true, status: 200 };
  }

  async upsertRoomListing(listing: OpenRoomListing): Promise<void> {
    const map = await this.getOpenRoomsMap();

    if (listing.status === 'waiting') {
      const hostKey = listing.hostHandle || listing.hostName;
      const sameHostWaiting = Object.values(map)
        .filter((r) => r.status === 'waiting' && (r.hostHandle || r.hostName) === hostKey && r.roomCode !== listing.roomCode)
        .sort((a, b) => a.createdAt - b.createdAt);
      while (sameHostWaiting.length >= 3) {
        const oldest = sameHostWaiting.shift();
        if (oldest) delete map[oldest.roomCode];
      }
    }

    map[listing.roomCode] = listing;
    this.openRoomsCache = map;
    await this.ctx.storage.put('open_rooms', map);
    const rooms = await this.getPrunedOpenRooms();
    this.broadcastAll({ type: 'open_rooms', rooms });
  }

  async removeRoomListing(roomCode: string): Promise<void> {
    const map = await this.getOpenRoomsMap();
    if (map[roomCode]) {
      delete map[roomCode];
      this.openRoomsCache = map;
      await this.ctx.storage.put('open_rooms', map);
      const rooms = await this.getPrunedOpenRooms();
      this.broadcastAll({ type: 'open_rooms', rooms });
    }
  }

  async getOpenRooms(): Promise<OpenRoomListing[]> {
    return this.getPrunedOpenRooms();
  }

  // --- Şikayetler & Admin Moderasyon RPC ---

  async createReport(
    authToken: string,
    payload: {
      targetUserId?: string;
      targetHandle?: string;
      category: ReportCategory;
      reason: string;
      roomCode?: string;
      gameId?: string;
      pgn?: string;
    }
  ): Promise<{ ok: boolean; status: number; report?: ModerationReport; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const reporter = auth.user;

    const allowed = await this.checkRateLimit(`report:${reporter.userId}`, 10, 15 * 60_000);
    if (!allowed) {
      return { ok: false, status: 429, error: 'Çok fazla şikayet gönderdiniz, lütfen bekleyin.' };
    }

    const validCategories = new Set<ReportCategory>(['cheating', 'abuse', 'stalling', 'other']);
    const category: ReportCategory = validCategories.has(payload.category)
      ? payload.category
      : 'other';
    const reason = sanitizeText(payload.reason || '', 500);
    if (reason.length < 4) {
      return { ok: false, status: 400, error: 'Lütfen şikayet nedenini kısaca açıklayın.' };
    }

    let targetUserId = payload.targetUserId;
    let targetHandle = sanitizeText(payload.targetHandle || '', 30) || 'Bilinmeyen Oyuncu';

    if (targetUserId) {
      const target = await this.getUser(targetUserId);
      if (target) targetHandle = target.handle;
    } else if (payload.targetHandle) {
      const foundId = await this.ctx.storage.get<string>(
        `idx:handle:${payload.targetHandle.trim().toLowerCase()}`
      );
      if (foundId) {
        targetUserId = foundId;
        const t = await this.getUser(foundId);
        if (t) targetHandle = t.handle;
      }
    }

    let pgn = payload.pgn ? payload.pgn.slice(0, 12_000) : undefined;
    let chatSnippet;
    const roomCode = payload.roomCode ? payload.roomCode.trim().toUpperCase().slice(0, 8) : undefined;

    if (roomCode) {
      try {
        const stub = this.env.CHESS_ROOM.get(this.env.CHESS_ROOM.idFromName(roomCode));
        const snap = await stub.getModerationSnapshot();
        if (snap) {
          if (!pgn && snap.pgn) pgn = snap.pgn;
          chatSnippet = snap.chat.slice(-20);
        }
      } catch {
        // Oda kapanmış olabilir
      }
    }

    const report: ModerationReport = {
      id: crypto.randomUUID(),
      reporterUserId: reporter.userId,
      reporterHandle: reporter.handle,
      targetUserId,
      targetHandle,
      category,
      reason,
      roomCode,
      gameId: payload.gameId,
      pgn,
      chatSnippet,
      status: 'open',
      createdAt: Date.now(),
    };

    const reports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    const next = [report, ...reports].slice(0, MAX_REPORTS);
    await this.ctx.storage.put('reports', next);

    return { ok: true, status: 200, report };
  }

  async adminListReports(
    authToken: string,
    statusFilter?: ReportStatus | 'all'
  ): Promise<{ ok: boolean; status: number; reports?: ModerationReport[]; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const reports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    const filtered =
      statusFilter && statusFilter !== 'all'
        ? reports.filter((r) => r.status === statusFilter)
        : reports;
    return { ok: true, status: 200, reports: filtered };
  }

  async adminUpdateReport(
    authToken: string,
    reportId: string,
    nextStatus: ReportStatus,
    resolutionNote?: string
  ): Promise<{ ok: boolean; status: number; report?: ModerationReport; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;
    const caller = auth.user;

    const reports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    const idx = reports.findIndex((r) => r.id === reportId);
    if (idx < 0) return { ok: false, status: 404, error: 'Şikayet bulunamadı.' };

    const updated: ModerationReport = {
      ...reports[idx],
      status: nextStatus,
      resolvedAt: nextStatus === 'open' ? undefined : Date.now(),
      resolvedBy: nextStatus === 'open' ? undefined : caller.handle,
      resolutionNote: resolutionNote ? sanitizeText(resolutionNote, 300) : reports[idx].resolutionNote,
    };
    reports[idx] = updated;
    await this.ctx.storage.put('reports', reports);

    return { ok: true, status: 200, report: updated };
  }

  async adminSearchUsers(
    authToken: string,
    queryRaw: string
  ): Promise<{
    ok: boolean;
    status: number;
    users?: Array<UserProfile & { online: boolean; activeRoomCode?: string }>;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const q = queryRaw.trim().toLowerCase();
    const online = this.getOnlineMap();
    const entries = await this.ctx.storage.list<StoredUser>({ prefix: 'u:' });
    const list: Array<UserProfile & { online: boolean; activeRoomCode?: string }> = [];

    for (const raw of entries.values()) {
      const { user } = this.normalizeUser(raw);
      if (
        q &&
        !user.handle.toLowerCase().includes(q) &&
        !user.username.toLowerCase().includes(q) &&
        !user.userId.toLowerCase().includes(q)
      ) {
        continue;
      }
      const live = online.get(user.userId);
      list.push({
        ...toProfile(user),
        online: Boolean(live && live.sockets.length > 0),
        activeRoomCode: live?.activeRoomCode,
      });
    }

    list.sort(
      (a, b) =>
        Number(b.online) - Number(a.online) ||
        b.rating.rating - a.rating.rating ||
        b.createdAt - a.createdAt
    );

    return { ok: true, status: 200, users: list.slice(0, 35) };
  }

  async adminModerateUser(
    authToken: string,
    opts: {
      targetUserId: string;
      action: 'mute' | 'unmute' | 'ban' | 'unban' | 'set_title';
      durationMinutes?: number;
      reason?: string;
      title?: PlayerTitle | null;
    }
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const target = await this.getUser(opts.targetUserId);
    if (!target) return { ok: false, status: 404, error: 'Hedef kullanıcı bulunamadı.' };

    if (
      (opts.action === 'ban' || opts.action === 'mute') &&
      (target.role === 'admin' || isAdminAccountCode(target.accountCode, this.env))
    ) {
      return { ok: false, status: 400, error: 'Admin hesabı susturulamaz veya yasaklanamaz.' };
    }

    const now = Date.now();
    const online = this.getOnlineMap();

    if (opts.action === 'mute') {
      const mins = Math.max(5, Math.min(43_200, Math.round(opts.durationMinutes || 30)));
      target.mutedUntil = now + mins * 60_000;
    } else if (opts.action === 'unmute') {
      target.mutedUntil = undefined;
    } else if (opts.action === 'ban') {
      target.banned = true;
      target.banReason = sanitizeText(opts.reason || 'Kural ihlali', 200) || 'Kural ihlali';
      if (opts.durationMinutes && opts.durationMinutes > 0) {
        const mins = Math.max(5, Math.min(525_600, Math.round(opts.durationMinutes)));
        target.bannedUntil = now + mins * 60_000;
      } else {
        target.bannedUntil = undefined;
      }

      // Eşleştirme kuyruğundan çıkar
      const rawQueue = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
      const nextQueue = rawQueue.filter((q) => q.userId !== target.userId);
      if (nextQueue.length !== rawQueue.length) {
        await this.ctx.storage.put('match_queue', nextQueue);
      }

      // Aktif Hub WebSocketlerini kapat
      const entry = online.get(target.userId);
      if (entry) {
        for (const ws of entry.sockets) {
          this.sendWs(ws, {
            type: 'kicked',
            reason: target.banReason || 'Hesabınız yönetici tarafından askıya alındı.',
          });
          try {
            ws.close(4003, 'Banned');
          } catch {
            // ignore
          }
        }
        if (entry.activeRoomCode) {
          try {
            const roomStub = this.env.CHESS_ROOM.get(
              this.env.CHESS_ROOM.idFromName(entry.activeRoomCode)
            );
            await roomStub.kickUser(target.userId, target.banReason || 'Hesabınız askıya alındı.');
          } catch {
            // ignore
          }
        }
      }
    } else if (opts.action === 'unban') {
      target.banned = false;
      target.bannedUntil = undefined;
      target.banReason = undefined;
    } else if (opts.action === 'set_title') {
      const allowedTitles = new Set<PlayerTitle>(['GM', 'IM', 'FM', 'NM', 'CM', 'WGM']);
      target.title = opts.title && allowedTitles.has(opts.title) ? opts.title : undefined;
    }

    await this.saveUser(target);
    const prof = toProfile(target);
    this.broadcastToUsers([target.userId], { type: 'profile_updated', profile: prof }, online);
    await this.pushFriendsUpdate([target.userId, ...target.friendIds], online);

    return { ok: true, status: 200, profile: prof };
  }

  async adminGetLiveRooms(authToken: string): Promise<{
    ok: boolean;
    status: number;
    rooms?: Array<{
      roomCode: string;
      status: 'waiting' | 'playing' | 'finished';
      isPublic: boolean;
      whiteName?: string;
      blackName?: string;
      spectatorCount: number;
      ply: number;
    }>;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const codes = new Set<string>();
    const open = await this.getPrunedOpenRooms();
    for (const r of open) codes.add(r.roomCode);

    const online = this.getOnlineMap();
    for (const entry of online.values()) {
      if (entry.activeRoomCode) codes.add(entry.activeRoomCode);
    }

    const rooms: Array<{
      roomCode: string;
      status: 'waiting' | 'playing' | 'finished';
      isPublic: boolean;
      whiteName?: string;
      blackName?: string;
      spectatorCount: number;
      ply: number;
    }> = [];

    for (const code of Array.from(codes).slice(0, 40)) {
      try {
        const stub = this.env.CHESS_ROOM.get(this.env.CHESS_ROOM.idFromName(code));
        const sum = await stub.getRoomSummary();
        if (sum) rooms.push(sum);
      } catch {
        // ignore
      }
    }

    return { ok: true, status: 200, rooms };
  }

  // --- WebSocket Hub ---

  private recordWsAction(ws: WebSocket, action: string, max: number, windowMs: number): boolean {
    const now = Date.now();
    let byAction = this.wsActionRateMap.get(ws);
    if (!byAction) {
      byAction = new Map<string, number[]>();
      this.wsActionRateMap.set(ws, byAction);
    }
    const recent = (byAction.get(action) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      byAction.set(action, recent);
      return false;
    }
    recent.push(now);
    byAction.set(action, recent);
    return true;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (
      url.searchParams.has('token') ||
      url.searchParams.has('ticket') ||
      url.searchParams.has('authToken')
    ) {
      return new Response('URL parametresinde kimlik veya bilet taşınamaz.', { status: 401 });
    }

    const now = Date.now();
    for (const sock of this.ctx.getWebSockets()) {
      try {
        const m = sock.deserializeAttachment() as HubSessionMeta;
        if (m && !m.authenticated && now - m.connectedAt > WS_AUTH_TIMEOUT_MS) {
          sock.close(4001, 'Auth timeout');
        }
      } catch {
        // ignore
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      authenticated: false,
      connectedAt: now,
      userId: '',
    } satisfies HubSessionMeta);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string') return;
    if (raw.length > 4096) return;

    const nowMs = Date.now();
    const msgStamps = (this.wsMsgRateMap.get(ws) ?? []).filter((t) => nowMs - t < 10_000);
    msgStamps.push(nowMs);
    this.wsMsgRateMap.set(ws, msgStamps);
    if (msgStamps.length > 50) {
      try {
        ws.close(4029, 'Rate limit exceeded');
      } catch {
        // ignore
      }
      return;
    }
    if (msgStamps.length > 25) {
      this.sendWs(ws, { type: 'error', message: 'Çok fazla istek gönderiyorsunuz.' });
      return;
    }

    let meta: HubSessionMeta;
    try {
      meta = ws.deserializeAttachment() as HubSessionMeta;
    } catch {
      return;
    }

    let msg: HubClientMessage;
    try {
      msg = JSON.parse(raw) as HubClientMessage;
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      this.sendWs(ws, { type: 'pong' });
      return;
    }

    if (!meta?.authenticated) {
      if (nowMs - (meta?.connectedAt || 0) > WS_AUTH_TIMEOUT_MS) {
        try {
          ws.close(4001, 'Auth timeout');
        } catch {
          // ignore
        }
        return;
      }

      if (msg.type !== 'auth') {
        this.sendWs(ws, { type: 'error', message: 'Önce kimlik doğrulaması gerekli.' });
        try {
          ws.close(4001, 'Auth required');
        } catch {
          // ignore
        }
        return;
      }

      let user: StoredUser | null = null;
      let sessionId: string | undefined;

      if (msg.authToken) {
        const auth = await this.requireUser(msg.authToken);
        if (!auth.ok) {
          this.sendWs(ws, {
            type: 'kicked',
            reason: auth.error,
            ...(auth.status === 401 ? { revoked: true } : {}),
          });
          try {
            ws.close(auth.status === 403 ? 4003 : 4001, 'Unauthorized');
          } catch {
            // ignore
          }
          return;
        }
        user = auth.user;
        sessionId = auth.session?.sessionId;
      } else if (msg.ticket) {
        const verified = await this.consumeWsTicket(msg.ticket);
        if (!verified.ok || !verified.userId) {
          this.sendWs(ws, {
            type: 'kicked',
            reason: verified.error || 'Geçersiz oturum',
            ...(verified.status === 401 ? { revoked: true } : {}),
          });
          try {
            ws.close(verified.status === 403 ? 4003 : 4001, 'Unauthorized');
          } catch {
            // ignore
          }
          return;
        }
        user = await this.getUser(verified.userId);
        sessionId = verified.sessionId;
        if (!user) {
          this.sendWs(ws, { type: 'kicked', reason: 'Kullanıcı bulunamadı.', revoked: true });
          try {
            ws.close(4001, 'Unauthorized');
          } catch {
            // ignore
          }
          return;
        }
        if (this.isUserBanned(user)) {
          this.sendWs(ws, {
            type: 'kicked',
            reason: user.banReason || 'Hesabınız askıya alındı.',
          });
          try {
            ws.close(4003, 'Banned');
          } catch {
            // ignore
          }
          return;
        }
      } else {
        this.sendWs(ws, { type: 'kicked', reason: 'Oturum anahtarı eksik.', revoked: true });
        try {
          ws.close(4001, 'Unauthorized');
        } catch {
          // ignore
        }
        return;
      }

      ws.serializeAttachment({
        authenticated: true,
        connectedAt: meta?.connectedAt || nowMs,
        userId: user.userId,
        sessionId,
      } satisfies HubSessionMeta);

      const online = this.getOnlineMap();
      const [friends, blockedUsers, openRooms, queueInfo] = await Promise.all([
        this.buildFriendsSummary(user, online),
        this.buildBlockedSummary(user),
        this.getPrunedOpenRooms(),
        this.getPrunedQueue(),
      ]);

      this.sendWs(ws, {
        type: 'hub_snapshot',
        profile: toProfile(user),
        friends,
        incomingRequests: user.incomingRequests,
        blockedUsers,
        activeSessions: Math.max(1, user.sessionHashes.length),
        openRooms,
        queueCounts: queueInfo.counts,
      });

      await this.pushFriendsUpdate(user.friendIds, online);
      return;
    }

    if (msg.type === 'auth') return;

    const me = await this.getUser(meta.userId);
    if (!me) return;

    if (me.role === 'admin' && !isAdminAccountCode(me.accountCode, this.env)) {
      this.sendWs(ws, {
        type: 'kicked',
        reason: 'Yönetici kodu değiştirildi. Lütfen yeni kod ile tekrar giriş yapın.',
        revoked: true,
      });
      try {
        ws.close(4001, 'Admin code rotated');
      } catch {
        // ignore
      }
      return;
    }

    if (this.isUserBanned(me)) {
      this.sendWs(ws, {
        type: 'kicked',
        reason: me.banReason || 'Hesabınız askıya alındı.',
      });
      try {
        ws.close(4003, 'Banned');
      } catch {
        // ignore
      }
      return;
    }

    if (msg.type === 'presence_room') {
      if (!this.recordWsAction(ws, 'presence_room', 10, 30_000)) return;
      meta.activeRoomCode = msg.roomCode ? sanitizeText(msg.roomCode, 8).toUpperCase() : undefined;
      ws.serializeAttachment(meta);
      await this.pushFriendsUpdate(me.friendIds);
      return;
    }

    if (msg.type === 'send_invite') {
      if (!this.recordWsAction(ws, 'send_invite', 8, 60_000)) {
        this.sendWs(ws, { type: 'error', message: 'Çok sık davet gönderiyorsunuz. Kısa süre bekleyin.' });
        return;
      }
      const allowed = await this.checkRateLimit(`invite:${me.userId}`, 8, 60_000);
      if (!allowed) {
        this.sendWs(ws, { type: 'error', message: 'Çok sık davet gönderiyorsunuz. Kısa süre bekleyin.' });
        return;
      }

      const target = await this.getUser(msg.toUserId);
      if (!target) {
        this.sendWs(ws, { type: 'error', message: 'Davet edilecek kullanıcı bulunamadı.' });
        return;
      }

      if (me.blockedUserIds.includes(target.userId) || target.blockedUserIds.includes(me.userId)) {
        this.sendWs(ws, { type: 'error', message: 'Engelleme nedeniyle davet gönderilemiyor.' });
        return;
      }

      if (me.role !== 'admin' && !me.friendIds.includes(target.userId)) {
        this.sendWs(ws, { type: 'error', message: 'Yalnızca arkadaşlarınıza doğrudan maç daveti gönderebilirsiniz.' });
        return;
      }

      const rawInit = Number(msg.timeControl?.initialMs ?? 300_000);
      const rawInc = Number(msg.timeControl?.incrementMs ?? 3_000);
      const initialMs = Math.max(
        30_000,
        Math.min(7_200_000, Math.round(Number.isFinite(rawInit) ? rawInit : 300_000))
      );
      const incrementMs = Math.max(
        0,
        Math.min(120_000, Math.round(Number.isFinite(rawInc) ? rawInc : 3_000))
      );
      const colorPref: ColorPreference =
        msg.colorPref === 'w' || msg.colorPref === 'b' ? msg.colorPref : 'random';

      let roomCode = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateCode(6);
        const id = this.env.CHESS_ROOM.idFromName(candidate);
        const stub = this.env.CHESS_ROOM.get(id);
        const res = await stub.initRoom({
          roomCode: candidate,
          timeControl: { initialMs, incrementMs },
          colorPref,
          isPublic: false,
          hostName: me.username,
          hostHandle: me.handle,
          hostTitle: me.title,
          hostRating: me.rating.rating,
        });
        if (res.ok) {
          roomCode = candidate;
          break;
        }
      }

      if (!roomCode) {
        this.sendWs(ws, { type: 'error', message: 'Davet odası oluşturulamadı.' });
        return;
      }

      const invite: GameInvite = {
        id: crypto.randomUUID(),
        fromUserId: me.userId,
        fromHandle: me.handle,
        toUserId: target.userId,
        roomCode,
        timeControl: { initialMs, incrementMs },
        createdAt: Date.now(),
      };

      const invites = (await this.ctx.storage.get<Record<string, GameInvite>>('invites')) ?? {};
      const now = Date.now();
      for (const [k, v] of Object.entries(invites)) {
        if (now - v.createdAt > INVITE_TTL_MS) delete invites[k];
      }
      invites[invite.id] = invite;
      await this.ctx.storage.put('invites', invites);

      const online = this.getOnlineMap();
      this.broadcastToUsers([target.userId], { type: 'game_invite', invite }, online);
      this.sendWs(ws, { type: 'invite_created', invite });
      return;
    }

    if (msg.type === 'decline_invite') {
      const invites = (await this.ctx.storage.get<Record<string, GameInvite>>('invites')) ?? {};
      const invite = invites[msg.inviteId];
      if (invite && invite.toUserId === me.userId) {
        delete invites[msg.inviteId];
        await this.ctx.storage.put('invites', invites);
        this.broadcastToUsers([invite.fromUserId], {
          type: 'invite_declined',
          inviteId: invite.id,
          byHandle: me.handle,
        });
      }
      return;
    }

    if (msg.type === 'queue_join') {
      if (!this.recordWsAction(ws, 'queue', 8, 30_000)) {
        this.sendWs(ws, { type: 'error', message: 'Kuyruk işlemlerini çok sık denediniz.' });
        return;
      }
      const { timeControl, timeKey } = normalizeTimeControl(msg.timeControl);

      const { queue } = await this.getPrunedQueue();
      const filtered = queue.filter((q) => q.userId !== me.userId);
      filtered.push({
        userId: me.userId,
        rating: me.rating.rating,
        rd: me.rating.rd,
        timeKey,
        timeControl,
        joinedAt: Date.now(),
      });
      await this.ctx.storage.put('match_queue', filtered);
      await this.tryMatchQueue();
      return;
    }

    if (msg.type === 'queue_leave') {
      if (!this.recordWsAction(ws, 'queue', 8, 30_000)) return;
      const { queue } = await this.getPrunedQueue();
      const filtered = queue.filter((q) => q.userId !== me.userId);
      await this.ctx.storage.put('match_queue', filtered);
      const counts: Record<string, number> = {};
      for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
      this.broadcastAll({ type: 'queue_counts', counts });
      this.sendWs(ws, { type: 'queue_counts', counts, activeKey: null });
      this.sendWs(ws, { type: 'queue_status', activeKey: null, searchRange: null });
    }
  }

  private async handleDisconnect(ws: WebSocket) {
    let meta: HubSessionMeta | undefined;
    try {
      meta = ws.deserializeAttachment() as HubSessionMeta;
    } catch {
      return;
    }
    if (!meta?.authenticated || !meta.userId) return;

    const onlineAfter = this.getOnlineMap(ws);
    if (!onlineAfter.has(meta.userId)) {
      const rawQueue = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
      const filtered = rawQueue.filter((q) => q.userId !== meta!.userId);
      if (filtered.length !== rawQueue.length) {
        await this.ctx.storage.put('match_queue', filtered);
        const counts: Record<string, number> = {};
        for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
        this.broadcastAll({ type: 'queue_counts', counts }, ws);
      }
    }

    const user = await this.getUser(meta.userId);
    if (user && user.friendIds.length > 0) {
      await this.pushFriendsUpdate(user.friendIds, onlineAfter);
    }
  }

  async webSocketClose(ws: WebSocket) {
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.handleDisconnect(ws);
  }
}
