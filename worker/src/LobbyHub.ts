import type { SystemAction, SystemStatus, SystemResponse } from '../../shared/system';
import { vault } from './env';
import type { Credentials } from './account';
import { DurableObject } from 'cloudflare:workers';
import {
  normalizeTimeControl,
  type AdminAuditEntry,
  type AdminDashboardStats,
  type AdminLiveRoomItem,
  type AdminUserDetail,
  type BlockedUserSummary,
  type CloudGameRecord,
  type ClubDetail,
  type ClubSummary,
  type Color,
  type ColorPreference,
  type CorrespondenceGameSummary,
  type FairPlayFlag,
  type FairPlayStatus,
  type FriendRequestItem,
  type FriendSummary,
  type GameInvite,
  type HubClientMessage,
  type HubServerMessage,
  type LeaderboardEntry,
  type LichessClaimResult,
  type ModerationReport,
  type OpenRoomListing,
  type PlayerTitle,
  type PublicUserProfile,
  type PushSubscriptionRecord,
  type RatingHistoryPoint,
  type ReportCategory,
  type ReportStatus,
  type SiteBannerTone,
  type SiteConfig,
  type TimeControl,
  type TournamentDetail,
  type TournamentFormat,
  type TournamentSummary,
  type UserProfile,
  type UserRating,
  type UserRole,
  type UserStats,
} from '../../shared/protocol';
import {
  generateCode,
  getChessRoomStub,
  isAdminAccountCode,
  normalizeAccountCode,
  resolveRoomLocationHint,
  sanitizeRegisteredUsername,
  sanitizeText,
  timingSafeEqualStr,
  type CfGeoHintInput,
  type Env,
} from './env';
import { evaluateFairPlaySignals } from './fairPlay';
import { DEFAULT_RATING, matchGlicko2, normalizeRating } from './glicko2';
import { HubSqlIndex } from './hubIndex';
import type { LichessExportGame } from './lichessElo';
import { isAllowedPushEndpoint, isWebPushConfigured, sendWebPush } from './webPush';
import {
  INVITE_TTL_MS,
  MAX_GAMES_PER_USER,
  MAX_RATING_HISTORY,
  MAX_REPORTS,
  MAX_SESSIONS_PER_USER,
  MAX_USER_CACHE,
  MAX_WAITING_ROOMS_PER_OWNER,
  QUEUE_ALARM_INTERVAL_MS,
  ROOM_CREATOR_TTL_MS,
  ROOM_LISTING_TTL_MS,
  SESSION_ROTATE_AGE_MS,
  SESSION_TTL_MS,
  WS_AUTH_TIMEOUT_MS,
  WS_TICKET_TTL_MS,
  defaultSiteConfig,
  generateSessionToken,
  getQueueWindow,
  newRecoveryCode,
  sha256Hex,
  toProfile,
  type HubSessionMeta,
  type OnlineEntry,
  type PlayerProgress,
  type QueueEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type SessionRecord,
  type StoredClub,
  type StoredCorrespondenceItem,
  type StoredTournament,
  type StoredUser,
} from './hub/types';
import * as clubsHub from './hub/clubs';
import * as lichessHub from './hub/lichess';
import * as socialHub from './hub/social';
import * as tournamentsHub from './hub/tournaments';
import * as adminHub from './hub/admin';

export type { PlayerProgress };

export class LobbyHub extends DurableObject<Env> {
  private hubIndex: HubSqlIndex;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.hubIndex = new HubSqlIndex(this.ctx.storage.sql);
    this.ctx.blockConcurrencyWhile(async () => {
      await this.hubIndex.migrateLegacyKvIfNeeded(
        this.ctx.storage,
        (raw) => this.normalizeUser(raw as StoredUser).user
      );
    });
    try {
      this.ctx.setWebSocketAutoResponse(
        new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}')
      );
    } catch {
      // Fallback to webSocketMessage ping handler if runtime lacks auto-response
    }
  }

  private rateMap = new Map<string, number[]>();
  private wsMsgRateMap = new WeakMap<WebSocket, number[]>();
  private wsActionRateMap = new WeakMap<WebSocket, Map<string, number[]>>();
  private rlPruneCounter = 0;
  private userCache = new Map<string, StoredUser>();
  private openRoomsCache: Record<string, OpenRoomListing> | null = null;
  private siteConfigCache: SiteConfig | null = null;
  private adminStatsCache: { ts: number; stats: AdminDashboardStats } | null = null;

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
      ratingHistory: Array.isArray(raw.ratingHistory) ? raw.ratingHistory : [],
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
        user.banned ||
        user.bannedUntil ||
        user.mutedUntil
      ) {
        user.role = 'admin';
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
    this.hubIndex.upsertUser(user);
    this.adminStatsCache = null;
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
      const rec = this.hubIndex.getSession(oldHash);
      if (rec && rec.expiresAt > now) {
        validSessions.push(rec);
      } else {
        this.hubIndex.deleteSession(oldHash);
      }
    }

    validSessions.push(session);
    validSessions.sort((a, b) => a.lastSeenAt - b.lastSeenAt);
    while (validSessions.length > MAX_SESSIONS_PER_USER) {
      const removed = validSessions.shift();
      if (removed) this.hubIndex.deleteSession(removed.tokenHash);
    }

    user.sessionHashes = validSessions.map((s) => s.tokenHash);
    this.hubIndex.putSession(session);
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
    const rec = this.hubIndex.getSession(tokenHash);

    if (rec) {
      if (rec.expiresAt <= now) {
        this.hubIndex.deleteSession(tokenHash);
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
        this.hubIndex.deleteSession(tokenHash);
        user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
        await this.saveUser(user);
        return null;
      }
      if (now - rec.lastSeenAt > 5 * 60_000) {
        rec.lastSeenAt = now;
        this.hubIndex.touchSession(tokenHash, now);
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
    const res = this.hubIndex.checkRateLimit(`rl:${key}`, max, windowMs, now);

    this.rlPruneCounter += 1;
    if (this.rlPruneCounter % 50 === 0) {
      await this.pruneEphemeralKeys(now);
    }

    return res;
  }

  private async pruneEphemeralKeys(now: number): Promise<void> {
    this.hubIndex.pruneRateLimits(now);
    this.hubIndex.pruneExpiredWsTickets(now);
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
    this.hubIndex.pruneRoomCreators(now, ROOM_CREATOR_TTL_MS);

    const cfg = await this.getPublicSiteConfig();
    const maxRooms = Math.max(1, Math.min(10, cfg.maxOpenRoomsPerUser || MAX_WAITING_ROOMS_PER_OWNER));
    const { count, oldestCreatedAt } = this.hubIndex.countRoomCreatorsForOwner(
      ownerKey,
      now - ROOM_CREATOR_TTL_MS
    );
    if (count >= maxRooms) {
      const oldest = oldestCreatedAt ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + ROOM_CREATOR_TTL_MS - now) / 1000));
      return {
        ok: false,
        error: `Aynı anda en fazla ${maxRooms} bekleyen oda açık tutabilirsiniz.`,
        retryAfterSec,
      };
    }

    this.hubIndex.insertRoomCreator(roomCode, ownerKey, now);
    return { ok: true };
  }

  async releaseRoomCreation(roomCode: string): Promise<void> {
    this.hubIndex.deleteRoomCreator(roomCode);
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


  private _clubsHost?: clubsHub.ClubsHost;
  private _lichessHost?: lichessHub.LichessHost;
  private _socialHost?: socialHub.SocialHost;
  private _tournamentsHost?: tournamentsHub.TournamentsHost;
  private _adminHost?: adminHub.AdminHost;

  private clubsHost(): clubsHub.ClubsHost {
    return (this._clubsHost ??= {
      storage: this.ctx.storage,
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      getOnlineMap: () => this.getOnlineMap(),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      getTournamentsList: () => this.getTournamentsList(),
      toTournamentSummary: (t) => this.toTournamentSummary(t),
    });
  }

  private lichessHost(): lichessHub.LichessHost {
    return (this._lichessHost ??= {
      storage: this.ctx.storage,
      blockConcurrencyWhile: (fn) => this.ctx.blockConcurrencyWhile(fn),
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      saveUser: (u) => this.saveUser(u),
      getOnlineMap: () => this.getOnlineMap(),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      pushFriendsUpdate: (ids, map) => this.pushFriendsUpdate(ids, map),
    });
  }

  private socialHost(): socialHub.SocialHost {
    return (this._socialHost ??= {
      storage: this.ctx.storage,
      env: this.env,
      hubIndex: this.hubIndex,
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      saveUser: (u) => this.saveUser(u),
      isUserBanned: (u) => this.isUserBanned(u),
      getOnlineMap: () => this.getOnlineMap(),
      getOpenRoomsMap: () => this.getOpenRoomsMap(),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      sendWs: (ws, msg) => this.sendWs(ws, msg),
    });
  }

  private tournamentsHost(): tournamentsHub.TournamentsHost {
    return (this._tournamentsHost ??= {
      storage: this.ctx.storage,
      waitUntil: (p) => this.ctx.waitUntil(p),
      env: this.env,
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      getOnlineMap: () => this.getOnlineMap(),
      getPrunedQueue: (ex) => this.getPrunedQueue(ex),
      getPublicSiteConfig: () => this.getPublicSiteConfig(),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      broadcastAll: (msg, ex) => this.broadcastAll(msg, ex),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      notifyUserPush: (id, payload) => this.notifyUserPush(id, payload),
      recordAdminAudit: (a, act, tgt, d) => this.recordAdminAudit(a, act, tgt, d),
      scheduleHubAlarm: (len) => this.scheduleHubAlarm(len),
    });
  }

  private adminHost(): adminHub.AdminHost {
    return (this._adminHost ??= {
      storage: this.ctx.storage,
      env: this.env,
      hubIndex: this.hubIndex,
      getWebSockets: () => this.ctx.getWebSockets(),
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      saveUser: (u) => this.saveUser(u),
      addUsernameIndex: (u, id) => this.addUsernameIndex(u, id),
      removeUsernameIndex: (u, id) => this.removeUsernameIndex(u, id),
      generateUniqueTag: (u) => this.generateUniqueTag(u),
      generateUniqueAccountCode: () => this.generateUniqueAccountCode(),
      getOnlineMap: () => this.getOnlineMap(),
      getOpenRoomsMap: () => this.getOpenRoomsMap(),
      getPrunedOpenRooms: () => this.getPrunedOpenRooms(),
      getPrunedQueue: (ex) => this.getPrunedQueue(ex),
      getPublicSiteConfig: () => this.getPublicSiteConfig(),
      removeRoomListing: (code) => this.removeRoomListing(code),
      broadcastAll: (msg, ex) => this.broadcastAll(msg, ex),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      sendWs: (ws, msg) => this.sendWs(ws, msg),
      pushFriendsUpdate: (ids, map) => this.pushFriendsUpdate(ids, map),
      deleteUserFromCache: (id) => { this.userCache.delete(id); },
      clearOpenRoomsCache: () => { this.openRoomsCache = null; },
      setOpenRoomsCache: (map) => { this.openRoomsCache = map; },
      setSiteConfigCache: (cfg) => { this.siteConfigCache = cfg; },
      getAdminStatsCache: () => this.adminStatsCache,
      setAdminStatsCache: (entry) => { this.adminStatsCache = entry; },
    });
  }


  private buildBlockedSummary(user: StoredUser): Promise<BlockedUserSummary[]> {
    return socialHub.buildBlockedSummary(this.socialHost(), user);
  }

  private buildFriendsSummary(
    user: StoredUser,
    onlineMap?: Map<string, OnlineEntry>,
    openRooms?: Record<string, OpenRoomListing>
  ): Promise<FriendSummary[]> {
    return socialHub.buildFriendsSummary(this.socialHost(), user, onlineMap, openRooms);
  }

  private pushFriendsUpdate(
    userIds: string[],
    onlineMap?: Map<string, OnlineEntry>
  ): Promise<void> {
    return socialHub.pushFriendsUpdate(this.socialHost(), userIds, onlineMap);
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
        const stub = getChessRoomStub(this.env, candidate, a.locationHint ?? b.locationHint);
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

    await this.scheduleHubAlarm(remaining.length);
  }

  async alarm() {
    await this.tryMatchQueue();
    await this.tickTournaments();
    await this.scheduleHubAlarm();
  }

  /** Günlük Cloudflare Cron Trigger tarafından çağrılan bakım temizliği */
  async runScheduledMaintenance(): Promise<{
    prunedSessions: number;
    prunedTickets: number;
    prunedRooms: number;
  }> {
    const now = Date.now();
    this.hubIndex.pruneRateLimits(now);
    const prunedTickets = this.hubIndex.pruneExpiredWsTickets(now);
    const { prunedCount: prunedSessions, affectedByUser } = this.hubIndex.pruneExpiredSessions(now);
    for (const [uid, expiredHashes] of affectedByUser.entries()) {
      const u = await this.getUser(uid);
      if (!u) continue;
      const expiredSet = new Set(expiredHashes);
      const next = u.sessionHashes.filter((h) => !expiredSet.has(h));
      if (next.length !== u.sessionHashes.length) {
        u.sessionHashes = next;
        await this.saveUser(u);
      }
    }
    this.hubIndex.pruneRoomCreators(now, ROOM_CREATOR_TTL_MS);

    const beforeRooms = Object.keys(await this.getOpenRoomsMap()).length;
    const afterRooms = (await this.getPrunedOpenRooms()).length;
    const prunedRooms = Math.max(0, beforeRooms - afterRooms);

    const invites = (await this.ctx.storage.get<Record<string, GameInvite>>('invites')) ?? {};
    let invChanged = false;
    for (const [k, v] of Object.entries(invites)) {
      if (now - v.createdAt > INVITE_TTL_MS) {
        delete invites[k];
        invChanged = true;
      }
    }
    if (invChanged) await this.ctx.storage.put('invites', invites);

    await this.tickTournaments();
    return { prunedSessions, prunedTickets, prunedRooms };
  }

  // --- Web Push Abonelik & Gönderim ---

  async savePushSubscription(
    authToken: string,
    sub: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;

    const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint.trim() : '';
    const p256dh = typeof sub?.keys?.p256dh === 'string' ? sub.keys.p256dh.trim() : '';
    const authKey = typeof sub?.keys?.auth === 'string' ? sub.keys.auth.trim() : '';

    if (!isAllowedPushEndpoint(endpoint) || p256dh.length < 40 || authKey.length < 16) {
      return { ok: false, status: 400, error: 'Geçersiz bildirim aboneliği.' };
    }

    const storageKey = `push:${auth.user.userId}`;
    const list = (await this.ctx.storage.get<PushSubscriptionRecord[]>(storageKey)) ?? [];
    const next: PushSubscriptionRecord[] = [
      { endpoint, keys: { p256dh, auth: authKey }, createdAt: Date.now() },
      ...list.filter((s) => s.endpoint !== endpoint),
    ].slice(0, 5);
    await this.ctx.storage.put(storageKey, next);
    return { ok: true, status: 200 };
  }

  async removePushSubscription(
    authToken: string,
    endpointRaw?: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;

    const storageKey = `push:${auth.user.userId}`;
    if (!endpointRaw) {
      await this.ctx.storage.delete(storageKey);
      return { ok: true, status: 200 };
    }
    const list = (await this.ctx.storage.get<PushSubscriptionRecord[]>(storageKey)) ?? [];
    const next = list.filter((s) => s.endpoint !== endpointRaw.trim());
    if (next.length === 0) await this.ctx.storage.delete(storageKey);
    else await this.ctx.storage.put(storageKey, next);
    return { ok: true, status: 200 };
  }

  async notifyUserPush(
    userId: string,
    payload: { title: string; body: string; url?: string; tag?: string }
  ): Promise<void> {
    if (!isWebPushConfigured(this.env)) return;
    const storageKey = `push:${userId}`;
    const subs = (await this.ctx.storage.get<PushSubscriptionRecord[]>(storageKey)) ?? [];
    if (subs.length === 0) return;

    const alive: PushSubscriptionRecord[] = [];
    let pruned = false;
    for (const sub of subs) {
      const res = await sendWebPush(this.env, sub, payload);
      if (res.expired) pruned = true;
      else alive.push(sub);
    }
    if (pruned) {
      if (alive.length === 0) await this.ctx.storage.delete(storageKey);
      else await this.ctx.storage.put(storageKey, alive);
    }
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
    const now = Date.now();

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
      ratingHistory: [{ ts: now, rating: DEFAULT_RATING.rating, delta: 0 }],
      createdAt: now,
      stats: { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
      friendIds: [],
      incomingRequests: [],
      outgoingRequestUserIds: [],
    };

    await this.saveUser(user);
    await this.ctx.storage.put(`idx:code:${opts.accountCode}`, userId);
    await this.ctx.storage.put(`idx:handle:${handle.toLowerCase()}`, userId);
    await this.addUsernameIndex(username, userId);

    return user;
  }

  async recoverPassword(key: string, salt: string, digest: string, code?: string, token?: string) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const storage = this.ctx.storage;
      const index = 'identity:' + key;
      const entry = await storage.get<Credentials & { userId: string; recoveryHash?: string }>(index);
      const invalid = { ok: false, error: 'Bilgiler eşleşmedi veya kod artık geçerli değil.' };
      if (entry?.method !== 'password') return invalid;
      const user = await this.getUser(entry.userId);
      if (!user || this.isUserBanned(user) || user.role === 'admin') return invalid;
      const same = (a: string, b: string) => a.length === b.length &&
        crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));
      if (!code) {
        if (!token || !same(entry.digest, digest)) return invalid;
        const auth = await this.requireUser(token);
        if (!auth.ok || auth.user.userId !== entry.userId) return invalid;
        const secret = newRecoveryCode();
        await storage.put(index, { ...entry, recoveryHash: await sha256Hex(secret) });
        return { ok: true, code: secret };
      }
      if (!entry.recoveryHash || !same(entry.recoveryHash, await sha256Hex(code))) return invalid;
      this.hubIndex.deleteSessionsByUser(user.userId);
      user.sessionHashes = [];
      if (user.authToken) {
        await storage.delete('idx:token:' + user.authToken);
        user.authToken = undefined;
      }
      await this.saveUser(user);
      await storage.put(index, { method: 'password', userId: user.userId, key, salt, digest });
      for (const ws of this.ctx.getWebSockets()) {
        try {
          const meta = ws.deserializeAttachment() as HubSessionMeta | null;
          if (meta?.authenticated && meta.userId === user.userId) {
            this.sendWs(ws, { type: 'kicked', reason: 'Şifre değiştirildi.', revoked: true });
            ws.close(4001, 'Password reset');
          }
        } catch {
          // A disconnected socket must not interrupt revocation on other devices.
        }
      }
      return { ok: true };
    });
  }

  async passwordSalt(key: string) {
    const entry = await this.ctx.storage.get<Credentials>('identity:' + key);
    return entry?.method === 'password' ? entry.salt : undefined;
  }

  async authenticateAccount(credentials: Credentials, username: string, register: boolean, linkToken?: string, supportsRecovery = false) {
    return this.ctx.blockConcurrencyWhile(() => this.resolveAccount(credentials, username, register, linkToken, supportsRecovery));
  }

  private async resolveAccount(credentials: Credentials, username: string, register: boolean, linkToken?: string, supportsRecovery = false) {
    const storage = this.ctx.storage;
    const index = 'identity:' + credentials.key;
    const invalid = { ok: false, status: 401, error: 'Giriş bilgileri eşleşmedi. Hesabın yoksa önce kayıt ol.' };
    const conflict = { ok: false, status: 409, error: 'Bu giriş yöntemi zaten kullanımda.' };
    const existing = await storage.get<Credentials & { userId: string; recoveryHash?: string }>(index);
    let user: StoredUser | null;
    if (linkToken || register) {
      if (existing) return conflict;
      if (linkToken) {
        const auth = await this.requireUser(linkToken);
        if (!auth.ok) return auth;
        user = auth.user;
        if (await storage.get('method:' + user.userId)) return conflict;
      } else {
        user = await this.createUserRecord({
          username, accountCode: await this.generateUniqueAccountCode(), role: 'user',
        });
      }
      // Keep the internal code for role checks, but retire code login upon migration.
      await storage.put({
        [index]: { ...credentials, userId: user.userId },
        ['method:' + user.userId]: credentials.key,
      });
    } else {
      if (!existing || existing.method !== credentials.method) return invalid;
      if (existing.method === 'password' && (credentials.method !== 'password' ||
        !crypto.subtle.timingSafeEqual(new TextEncoder().encode(existing.digest),
                                       new TextEncoder().encode(credentials.digest)))) return invalid;
      user = await this.getUser(existing.userId);
      if (!user || this.isUserBanned(user) ||
        (user.role === 'admin' && !isAdminAccountCode(user.accountCode, this.env))) return invalid;
    }
    // Provision once after authentication, including the first login after a reset.
    // An ordinary login must never rotate an existing code.
    let recoveryCode: string | undefined;
    if (supportsRecovery && credentials.method === 'password' && user.role !== 'admin' && !existing?.recoveryHash) {
      recoveryCode = newRecoveryCode();
      await storage.put(index, {
        ...credentials, userId: user.userId, recoveryHash: await sha256Hex(recoveryCode),
      });
    }
    const { token } = await this.createSession(user);
    return { ok: true, status: 200, authToken: token, profile: toProfile(user),
      activeSessions: user.sessionHashes.length, loginMethod: credentials.method, recoveryCode };
  }

  async loginWithCode(codeRaw: string): Promise<{
    ok: boolean;
    status: number;
    authToken?: string;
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
        this.hubIndex.deleteSessionsByUser(existingByCode.userId);
        for (const h of existingByCode.sessionHashes) {
          this.hubIndex.deleteSession(h);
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
      let rotatedAdmin: StoredUser | null = null;
      for (const adminId of this.hubIndex.findAdminUserIds()) {
        const raw = await this.getUser(adminId);
        if (raw && raw.role === 'admin' && !isAdminAccountCode(raw.accountCode, this.env)) {
          rotatedAdmin = raw;
          break;
        }
      }
      if (rotatedAdmin) {
        await this.ctx.storage.delete(`idx:code:${rotatedAdmin.accountCode}`);
        this.hubIndex.deleteSessionsByUser(rotatedAdmin.userId);
        for (const h of rotatedAdmin.sessionHashes) {
          this.hubIndex.deleteSession(h);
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

    if (await this.ctx.storage.get('method:' + user.userId)) {
      return { ok: false, status: 401, error: 'Bu hesabın eski kodu artık geçersiz.' };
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
    loginMethod?: string;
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
        this.hubIndex.deleteSession(tokenHash);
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
      loginMethod: (await this.ctx.storage.get<string>('method:' + user.userId))?.split(':')[0] || 'legacy',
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
      this.hubIndex.deleteSession(tokenHash);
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
      this.hubIndex.deleteSession(tokenHash);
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

    this.hubIndex.deleteSessionsByUser(user.userId);
    for (const h of user.sessionHashes) {
      this.hubIndex.deleteSession(h);
    }
    if (tokenHash) this.hubIndex.deleteSession(tokenHash);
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
    this.hubIndex.putWsTicket(ticket, user.userId, session?.sessionId, Date.now() + WS_TICKET_TTL_MS);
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
    const record = this.hubIndex.consumeWsTicket(ticket);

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


  getFriendsData(authToken: string) {
    return socialHub.getFriendsData(this.socialHost(), authToken);
  }

  sendFriendRequest(authToken: string, targetHandleRaw: string) {
    return socialHub.sendFriendRequest(this.socialHost(), authToken, targetHandleRaw);
  }

  respondFriendRequest(authToken: string, fromUserId: string, accept: boolean) {
    return socialHub.respondFriendRequest(this.socialHost(), authToken, fromUserId, accept);
  }

  removeFriend(authToken: string, friendUserId: string) {
    return socialHub.removeFriend(this.socialHost(), authToken, friendUserId);
  }

  blockUser(authToken: string, targetUserId: string) {
    return socialHub.blockUser(this.socialHost(), authToken, targetUserId);
  }

  unblockUser(authToken: string, targetUserId: string) {
    return socialHub.unblockUser(this.socialHost(), authToken, targetUserId);
  }

  getUserProfileAndGames(authToken: string | null, targetIdOrHandle: string) {
    return socialHub.getUserProfileAndGames(this.socialHost(), authToken, targetIdOrHandle);
  }

  private async recordFairPlayCheck(opts: {
    game: CloudGameRecord;
    targetUserId: string;
    targetHandle: string;
    moveDurationsMs?: number[];
    accuracy?: number;
  }): Promise<void> {
    const plyCount = (opts.game.pgn.match(/\S+/g) ?? []).filter((tok) => !/^\d+\./.test(tok) && !['1-0', '0-1', '1/2-1/2', '*'].includes(tok)).length;
    const isCorr = Boolean(opts.game.timeControl.daysPerMove && opts.game.timeControl.daysPerMove > 0);
    const sig = evaluateFairPlaySignals({
      moveDurationsMs: opts.moveDurationsMs,
      accuracy: opts.accuracy,
      plyCount,
      isCorrespondence: isCorr,
    });
    if (sig.score < 60 || sig.reasons.length === 0) return;

    const flags = (await this.ctx.storage.get<FairPlayFlag[]>('fair_play_flags')) ?? [];
    const idx = flags.findIndex(
      (f) => f.gameId === opts.game.id && f.targetUserId === opts.targetUserId
    );
    const entry: FairPlayFlag = {
      id: idx >= 0 ? flags[idx].id : crypto.randomUUID(),
      targetUserId: opts.targetUserId,
      targetHandle: opts.targetHandle,
      gameId: opts.game.id,
      roomCode: opts.game.roomCode,
      pgn: opts.game.pgn,
      score: Math.max(idx >= 0 ? flags[idx].score : 0, sig.score),
      accuracy: opts.accuracy ?? (idx >= 0 ? flags[idx].accuracy : undefined),
      timingCv: sig.cv ?? (idx >= 0 ? flags[idx].timingCv : undefined),
      reasons: Array.from(new Set([...(idx >= 0 ? flags[idx].reasons : []), ...sig.reasons])),
      status: idx >= 0 ? flags[idx].status : 'pending',
      createdAt: idx >= 0 ? flags[idx].createdAt : Date.now(),
      ...(idx >= 0 && flags[idx].reviewedBy
        ? { reviewedBy: flags[idx].reviewedBy, reviewedAt: flags[idx].reviewedAt }
        : {}),
    };
    const next = idx >= 0 ? flags.map((f, i) => (i === idx ? entry : f)) : [entry, ...flags].slice(0, 100);
    await this.ctx.storage.put('fair_play_flags', next);
  }

  async recordFinishedGame(
    game: CloudGameRecord,
    extra?: { moveDurationsMs?: { w: number[]; b: number[] }; unrated?: boolean }
  ): Promise<{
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

    let tournamentAllowsRated = true;
    if (record.tournamentId) {
      const tournaments = await this.getTournamentsList();
      const found = tournaments.find((t) => t.id === record.tournamentId);
      if (found) tournamentAllowsRated = found.rated;
    }

    // Glicko-2 tek puanlı sistem: başlangıç standart satranç ve iki farklı kayıtlı oyuncu arasında sonuç varsa uygula
    if (
      tournamentAllowsRated &&
      !extra?.unrated &&
      record.result !== '*' &&
      !record.initialFen &&
      wUser &&
      bUser &&
      wUser.userId !== bUser.userId
    ) {
      const nowTs = Date.now();
      const wBefore = wUser.rating.rating;
      const bBefore = bUser.rating.rating;
      const ratedRes = matchGlicko2(wUser.rating, bUser.rating, record.result);
      wUser.rating = ratedRes.whiteNext;
      bUser.rating = ratedRes.blackNext;
      whiteDelta = ratedRes.whiteDelta;
      blackDelta = ratedRes.blackDelta;
      whiteRating = wUser.rating.rating;
      blackRating = bUser.rating.rating;

      wUser.ratingHistory = [
        ...(wUser.ratingHistory ?? []),
        { ts: nowTs, rating: wUser.rating.rating, delta: whiteDelta ?? 0, gameId: record.id },
      ].slice(-MAX_RATING_HISTORY);
      bUser.ratingHistory = [
        ...(bUser.ratingHistory ?? []),
        { ts: nowTs, rating: bUser.rating.rating, delta: blackDelta ?? 0, gameId: record.id },
      ].slice(-MAX_RATING_HISTORY);

      record.white.ratingBefore = wBefore;
      record.white.ratingDelta = whiteDelta;
      record.black.ratingBefore = bBefore;
      record.black.ratingDelta = blackDelta;
    }

    await this.ctx.storage.put(`game:${record.id}`, record);
    if (extra?.moveDurationsMs) {
      await this.ctx.storage.put(`fpmeta:${record.id}`, extra.moveDurationsMs);
      if (wUser) {
        await this.recordFairPlayCheck({
          game: record,
          targetUserId: wUser.userId,
          targetHandle: wUser.handle,
          moveDurationsMs: extra.moveDurationsMs.w,
        });
      }
      if (bUser) {
        await this.recordFairPlayCheck({
          game: record,
          targetUserId: bUser.userId,
          targetHandle: bUser.handle,
          moveDurationsMs: extra.moveDurationsMs.b,
        });
      }
    }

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

    if (record.tournamentId) {
      await this.applyTournamentGameResult(record.tournamentId, record);
    }

    return { whiteDelta, blackDelta, whiteRating, blackRating };
  }


  checkLichessAccess(token: string, gid?: string) {
    return lichessHub.checkLichessAccess(this.lichessHost(), token, gid);
  }

  linkLichessAccount(authToken: string, lichess: { id: string; username: string }) {
    return lichessHub.linkLichessAccount(this.lichessHost(), authToken, lichess);
  }

  unlinkLichessAccount(authToken: string) {
    return lichessHub.unlinkLichessAccount(this.lichessHost(), authToken);
  }

  registerLichessSession(token: string, gid: string, lid: string, linkedAt?: number) {
    return lichessHub.registerLichessSession(this.lichessHost(), token, gid, lid, linkedAt);
  }

  prepareLichessClaim(authToken: string, rawGameId: string) {
    return lichessHub.prepareLichessClaim(this.lichessHost(), authToken, rawGameId);
  }

  finalizeLichessClaim(token: string, gid: string, game: LichessExportGame) {
    return lichessHub.finalizeLichessClaim(this.lichessHost(), token, gid, game);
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

    const fpMeta = await this.ctx.storage.get<{ w: number[]; b: number[] }>(`fpmeta:${gameId}`);
    if (game.white.userId) {
      await this.recordFairPlayCheck({
        game,
        targetUserId: game.white.userId,
        targetHandle: game.white.handle || game.white.name,
        moveDurationsMs: fpMeta?.w,
        accuracy: wAcc,
      });
    }
    if (game.black.userId) {
      await this.recordFairPlayCheck({
        game,
        targetUserId: game.black.userId,
        targetHandle: game.black.handle || game.black.name,
        moveDurationsMs: fpMeta?.b,
        accuracy: bAcc,
      });
    }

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

  // --- Site Yapılandırması (SiteConfig) & Denetim Kaydı (Audit) ---

  async getPublicSiteConfig(): Promise<SiteConfig> {
    const def = defaultSiteConfig();
    if (this.siteConfigCache) return this.siteConfigCache;
    const raw = await this.ctx.storage.get<Partial<SiteConfig>>('site_config');
    const merged: SiteConfig = {
      ...def,
      googleClientId: this.env.DEFAULT_GOOGLE_CLIENT_ID,
      ...(raw || {}),
      banner: {
        ...def.banner,
        ...(raw?.banner || {}),
      },
      maintenance: {
        ...def.maintenance,
        ...(raw?.maintenance || {}),
      },
      defaultTimeControl: normalizeTimeControl(raw?.defaultTimeControl ?? def.defaultTimeControl).timeControl,
      maxOpenRoomsPerUser: Math.max(
        1,
        Math.min(10, Math.round(Number(raw?.maxOpenRoomsPerUser ?? def.maxOpenRoomsPerUser) || 3))
      ),
    };
    this.siteConfigCache = merged;
    return merged;
  }


  private recordAdminAudit(actorHandle: string, action: string, target?: string, detail?: string): Promise<void> {
    return adminHub.recordAdminAudit(this.adminHost(), actorHandle, action, target, detail);
  }

  adminGetAuditLog(authToken: string, limit = 100) {
    return adminHub.adminGetAuditLog(this.adminHost(), authToken, limit);
  }

  adminGetSiteConfig(authToken: string) {
    return adminHub.adminGetSiteConfig(this.adminHost(), authToken);
  }

  adminUpdateSiteConfig(
    authToken: string,
    patch: Partial<{
      googleClientId: string;
      siteName: string;
      heroTitle: string;
      heroSubtitle: string;
      banner: Partial<SiteConfig['banner']>;
      maintenance: Partial<SiteConfig['maintenance']>;
      defaultTimeControl: Partial<TimeControl>;
      maxOpenRoomsPerUser: number;
    }>
  ) {
    return adminHub.adminUpdateSiteConfig(this.adminHost(), authToken, patch);
  }

  private readonly hubSince = Date.now();
  private disconnects = 0;
  private paint = { mobile: { total: 0, count: 0 }, desktop: { total: 0, count: 0 } };

  // Internal RPC from RecoveryVault. Explicit allowlist excludes all login data.
  async progressPage(cursor?: string) {
    const rows = await this.ctx.storage.list<StoredUser>({
      prefix: 'u:', limit: 32, ...(cursor ? { startAfter: cursor } : {}),
    });
    const players = Array.from(rows.values(), ({userId, rating, stats, ratingHistory}) =>
      ({userId, rating, stats, ratingHistory}));
    return {
      players,
      next: rows.size === 32 ? Array.from(rows.keys()).at(-1) : undefined,
      config: cursor ? undefined : await this.getPublicSiteConfig(),
    };
  }

  async adminSystem(token: string, sample: SystemStatus['sample'], action?: SystemAction): Promise<SystemResponse & {status: number}> {
    const auth = await this.requireUser(token, { requireRole: 'admin' });
    if (!auth.ok) return auth;
    const store = vault(this.env);
    if (action?.action === 'backup') {
      if (!await store.start(false)) {
        return {ok:false, status:409, error:'Yedekleme sürüyor veya son manuel yedekten bu yana 15 dakika geçmedi.'};
      }
      await this.recordAdminAudit(auth.user.handle, 'backup_start');
    }
    if (action?.action === 'restore') {
      if (!timingSafeEqualStr(normalizeAccountCode(action.confirmation), auth.user.accountCode)
          || !isAdminAccountCode(auth.user.accountCode, this.env)) {
        await this.recordAdminAudit(auth.user.handle, 'restore_denied');
        return {ok:false, status:403, error:'Yönetici doğrulaması başarısız.'};
      }
      const saved = await store.read(action.id, action.player === 'site' ? '' : action.player);
      if (!saved) return {ok:false, status:404, error:'Bu yedekte kayıt bulunamadı.'};
      if (saved.config && action.player === 'site') {
        const result = await this.adminUpdateSiteConfig(token, saved.config);
        if (!result.ok) return result;
      } else if (saved.progress && action.player === saved.progress.userId) {
        const user = await this.getUser(action.player);
        if (!user) return {ok:false, status:404, error:'Oyuncu bulunamadı.'};
        if (this.getOnlineMap().get(user.userId)?.activeRoomCode) {
          return {ok:false, status:409, error:'Oyuncu bir odada. Maç bittikten sonra tekrar deneyin.'};
        }
        const {rating, stats, ratingHistory} = saved.progress;
        const restored = {...user, rating, stats, ratingHistory};
        await this.saveUser(restored);
        this.broadcastToUsers([user.userId], { type:'profile_updated', profile:toProfile(restored) });
      } else return {ok:false, status:409, error:'Yedek hedefi geçersiz.'};
      await this.recordAdminAudit(auth.user.handle, 'backup_restore', action.player, action.id);
    }
    const [result, storage] = await Promise.all([this.adminGetStats(token), store.status()]);
    if (!result.stats) return {ok:false, status:result.status, error:result.error};
    return {ok:true, status:200, system:{
      ...storage, stats:result.stats, sample, storageBytes:this.ctx.storage.sql.databaseSize,
      paint:this.paint, sockets:this.ctx.getWebSockets().length, disconnects:this.disconnects, hubSince:this.hubSince,
      turnstile:!!this.env.TURNSTILE_SECRET, push:isWebPushConfigured(this.env),
    }};
  }


  adminGetStats(authToken: string) {
    return adminHub.adminGetStats(this.adminHost(), authToken);
  }

  adminListReports(authToken: string, statusFilter?: ReportStatus | 'all') {
    return adminHub.adminListReports(this.adminHost(), authToken, statusFilter);
  }

  adminUpdateReport(authToken: string, reportId: string, status: ReportStatus, adminNote?: string) {
    return adminHub.adminUpdateReport(this.adminHost(), authToken, reportId, status, adminNote);
  }

  adminDeleteReport(authToken: string, reportId: string) {
    return adminHub.adminDeleteReport(this.adminHost(), authToken, reportId);
  }

  adminBulkUpdateReports(authToken: string, nextStatus: ReportStatus, onlyOpen = true) {
    return adminHub.adminBulkUpdateReports(this.adminHost(), authToken, nextStatus, onlyOpen);
  }

  adminSearchUsers(authToken: string, queryRaw: string, filter = 'all', page = 1) {
    return adminHub.adminSearchUsers(this.adminHost(), authToken, queryRaw, filter, page);
  }

  adminGetUserDetail(authToken: string, targetUserId: string) {
    return adminHub.adminGetUserDetail(this.adminHost(), authToken, targetUserId);
  }

  adminCreateUser(
    authToken: string,
    opts: { username: string; title?: PlayerTitle | null; rating?: number; role?: 'user' | 'mod' }
  ) {
    return adminHub.adminCreateUser(this.adminHost(), authToken, opts);
  }

  adminEditUser(
    authToken: string,
    targetUserId: string,
    patch: {
      username?: string;
      title?: PlayerTitle | null;
      role?: 'user' | 'mod';
      rating?: number;
      rd?: number;
      volatility?: number;
      resetRating?: boolean;
      stats?: Partial<UserStats>;
      resetStats?: boolean;
      clearGames?: boolean;
    }
  ) {
    return adminHub.adminEditUser(this.adminHost(), authToken, targetUserId, patch);
  }

  adminModerateUser(
    authToken: string,
    opts: {
      targetUserId: string;
      action:
        | 'mute'
        | 'unmute'
        | 'ban'
        | 'unban'
        | 'set_title'
        | 'revoke_sessions'
        | 'delete_account';
      durationMinutes?: number;
      reason?: string;
      title?: PlayerTitle | null;
    }
  ) {
    return adminHub.adminModerateUser(this.adminHost(), authToken, opts);
  }

  adminGetLiveRooms(authToken: string, lookup = '') {
    return adminHub.adminGetLiveRooms(this.adminHost(), authToken, lookup);
  }

  adminRoomAction(
    authToken: string,
    roomCodeRaw: string,
    opts: {
      action:
        | 'abort'
        | 'force_result'
        | 'system_message'
        | 'clear_chat'
        | 'adjust_clock'
        | 'kick_player'
        | 'delete_listing';
      result?: '1-0' | '0-1' | '1/2-1/2' | '*';
      reason?: string;
      message?: string;
      side?: Color;
      deltaSeconds?: number;
    }
  ) {
    return adminHub.adminRoomAction(this.adminHost(), authToken, roomCodeRaw, opts);
  }

  adminClearQueue(authToken: string) {
    return adminHub.adminClearQueue(this.adminHost(), authToken);
  }

  adminPurgeOpenRooms(authToken: string) {
    return adminHub.adminPurgeOpenRooms(this.adminHost(), authToken);
  }

  adminBroadcastNotice(authToken: string, textRaw: string, tone: SiteBannerTone = 'info') {
    return adminHub.adminBroadcastNotice(this.adminHost(), authToken, textRaw, tone);
  }

  async getLeaderboard(opts?: {
    authToken?: string;
    limit?: number;
    activeOnly?: boolean;
  }): Promise<{
    ok: boolean;
    status: number;
    entries?: LeaderboardEntry[];
    totalRanked?: number;
    myEntry?: LeaderboardEntry;
    myRank?: number;
    error?: string;
  }> {
    let callerId: string | undefined;
    if (opts?.authToken) {
      const verified = await this.requireUser(opts.authToken);
      if (verified.ok) {
        callerId = verified.user.userId;
      }
    }

    const now = Date.now();
    const online = this.getOnlineMap();
    const clampedLimit = Math.max(1, Math.min(100, Math.round(opts?.limit ?? 50)));
    const sqlRes = this.hubIndex.getLeaderboard({
      now,
      limit: clampedLimit,
      activeOnly: Boolean(opts?.activeOnly),
      callerId,
    });

    const entries = sqlRes.entries.map((item) => {
      const live = online.get(item.userId);
      return {
        ...item.entry,
        online: Boolean(live && live.sockets.length > 0),
      };
    });

    let myEntry: LeaderboardEntry | undefined;
    if (sqlRes.myEntry) {
      const live = online.get(sqlRes.myEntry.userId);
      myEntry = {
        ...sqlRes.myEntry.entry,
        online: Boolean(live && live.sockets.length > 0),
      };
    }

    return {
      ok: true,
      status: 200,
      entries,
      totalRanked: sqlRes.totalRanked,
      myEntry,
      myRank: sqlRes.myRank,
    };
  }

  // --- Arena Turnuva Motoru ---


  private getTournamentsList(): Promise<StoredTournament[]> {
    return tournamentsHub.getTournamentsList(this.tournamentsHost());
  }

  private toTournamentSummary(t: StoredTournament): TournamentSummary {
    return tournamentsHub.toTournamentSummary(this.tournamentsHost(), t);
  }

  private async scheduleHubAlarm(explicitQueueLen?: number): Promise<void> {
    const now = Date.now();
    const candidates: number[] = [];

    if (explicitQueueLen !== undefined) {
      if (explicitQueueLen >= 2) candidates.push(now + QUEUE_ALARM_INTERVAL_MS);
    } else {
      const { queue } = await this.getPrunedQueue();
      if (queue.length >= 2) candidates.push(now + QUEUE_ALARM_INTERVAL_MS);
    }

    const tournaments = await this.getTournamentsList();
    for (const t of tournaments) {
      if (t.status === 'running') {
        candidates.push(now + QUEUE_ALARM_INTERVAL_MS);
        candidates.push(Math.max(now + 1000, t.endsAt + 100));
      } else if (t.status === 'upcoming') {
        candidates.push(Math.max(now + 1000, t.startsAt + 100));
      }
    }

    if (candidates.length > 0) {
      await this.ctx.storage.setAlarm(Math.min(...candidates));
    }
  }


  private tickTournaments(): Promise<StoredTournament[]> {
    return tournamentsHub.tickTournaments(this.tournamentsHost());
  }

  private applyTournamentGameResult(tournamentId: string, record: CloudGameRecord): Promise<void> {
    return tournamentsHub.applyTournamentGameResult(this.tournamentsHost(), tournamentId, record);
  }

  onTournamentGameAborted(tournamentId: string, roomCode: string) {
    return tournamentsHub.onTournamentGameAborted(this.tournamentsHost(), tournamentId, roomCode);
  }

  listTournaments() {
    return tournamentsHub.listTournaments(this.tournamentsHost());
  }

  getTournament(tournamentId: string, authToken?: string) {
    return tournamentsHub.getTournament(this.tournamentsHost(), tournamentId, authToken);
  }

  createTournament(
    authToken: string,
    opts: {
      name: string;
      description?: string;
      timeControl?: Partial<TimeControl>;
      durationMinutes?: number;
      startDelayMinutes?: number;
      rated?: boolean;
      maxPlayers?: number;
      password?: string;
      format?: TournamentFormat;
      totalRounds?: number;
      clubId?: string;
    }
  ) {
    return tournamentsHub.createTournament(this.tournamentsHost(), authToken, opts);
  }

  joinTournament(authToken: string, tournamentId: string, password?: string) {
    return tournamentsHub.joinTournament(this.tournamentsHost(), authToken, tournamentId, password);
  }

  leaveTournament(authToken: string, tournamentId: string) {
    return tournamentsHub.leaveTournament(this.tournamentsHost(), authToken, tournamentId);
  }

  startTournamentNow(authToken: string, tournamentId: string) {
    return tournamentsHub.startTournamentNow(this.tournamentsHost(), authToken, tournamentId);
  }

  cancelTournament(authToken: string, id: string) {
    return tournamentsHub.cancelTournament(this.tournamentsHost(), authToken, id);
  }

  deleteTournament(authToken: string, tournamentId: string) {
    return tournamentsHub.deleteTournament(this.tournamentsHost(), authToken, tournamentId);
  }

  async syncCorrespondenceGame(opts: {
    roomCode: string;
    whiteUserId?: string;
    blackUserId?: string;
    whiteHandle: string;
    blackHandle: string;
    turn: Color;
    deadlineAt: number;
    daysPerMove: number;
    ply: number;
    lastMoveAt: number;
    remove?: boolean;
    notifyTurnUser?: boolean;
  }): Promise<void> {
    const uids = [opts.whiteUserId, opts.blackUserId].filter(
      (x): x is string => Boolean(x)
    );
    const item: StoredCorrespondenceItem = {
      roomCode: opts.roomCode,
      whiteUserId: opts.whiteUserId,
      blackUserId: opts.blackUserId,
      whiteHandle: opts.whiteHandle,
      blackHandle: opts.blackHandle,
      turn: opts.turn,
      deadlineAt: opts.deadlineAt,
      daysPerMove: opts.daysPerMove,
      ply: opts.ply,
      lastMoveAt: opts.lastMoveAt,
    };

    for (const uid of new Set(uids)) {
      const key = `corr:${uid}`;
      const list = (await this.ctx.storage.get<StoredCorrespondenceItem[]>(key)) ?? [];
      const next = opts.remove
        ? list.filter((g) => g.roomCode !== opts.roomCode)
        : [item, ...list.filter((g) => g.roomCode !== opts.roomCode)].slice(0, 20);
      await this.ctx.storage.put(key, next);
    }

    if (!opts.remove && opts.notifyTurnUser) {
      const targetUid = opts.turn === 'w' ? opts.whiteUserId : opts.blackUserId;
      if (targetUid) {
        this.ctx.waitUntil(
          this.notifyUserPush(targetUid, {
            title: 'Sıra Sende — Yazışmalı Maç',
            body: `${opts.whiteHandle} vs ${opts.blackHandle} (Oda ${opts.roomCode})`,
            url: `/?room=${opts.roomCode}`,
            tag: `corr-${opts.roomCode}`,
          }).catch(() => {})
        );
      }
    }
  }

  async getMyCorrespondenceGames(authToken: string): Promise<{
    ok: boolean;
    status: number;
    games?: CorrespondenceGameSummary[];
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const uid = auth.user.userId;

    const list = (await this.ctx.storage.get<StoredCorrespondenceItem[]>(`corr:${uid}`)) ?? [];
    const now = Date.now();
    const active = list.filter((g) => g.deadlineAt > now - 3600_000);
    if (active.length !== list.length) {
      await this.ctx.storage.put(`corr:${uid}`, active);
    }

    const games: CorrespondenceGameSummary[] = active.map((g) => {
      const myColor: Color = g.whiteUserId === uid ? 'w' : 'b';
      return {
        roomCode: g.roomCode,
        whiteHandle: g.whiteHandle,
        blackHandle: g.blackHandle,
        turn: g.turn,
        myColor,
        isMyTurn: g.turn === myColor,
        deadlineAt: g.deadlineAt,
        daysPerMove: g.daysPerMove,
        ply: g.ply,
        lastMoveAt: g.lastMoveAt,
      };
    });
    return { ok: true, status: 200, games };
  }

  // --- Kulüpler & Takımlar ---


  listClubs(authToken?: string) {
    return clubsHub.listClubs(this.clubsHost(), authToken);
  }

  getClub(clubId: string, authToken?: string) {
    return clubsHub.getClub(this.clubsHost(), clubId, authToken);
  }

  createClub(
    authToken: string,
    opts: { name: string; tag: string; description?: string; isPrivate?: boolean }
  ) {
    return clubsHub.createClub(this.clubsHost(), authToken, opts);
  }

  joinClub(authToken: string, opts: { clubId?: string; inviteCode?: string }) {
    return clubsHub.joinClub(this.clubsHost(), authToken, opts);
  }

  leaveClub(authToken: string, clubId: string) {
    return clubsHub.leaveClub(this.clubsHost(), authToken, clubId);
  }

  deleteClub(authToken: string, clubId: string) {
    return clubsHub.deleteClub(this.clubsHost(), authToken, clubId);
  }

  adminListFairPlayFlags(authToken: string, statusFilter?: FairPlayStatus | 'all') {
    return adminHub.adminListFairPlayFlags(this.adminHost(), authToken, statusFilter);
  }

  adminUpdateFairPlayFlag(authToken: string, flagId: string, status: FairPlayStatus) {
    return adminHub.adminUpdateFairPlayFlag(this.adminHost(), authToken, flagId, status);
  }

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

    const locationHint = resolveRoomLocationHint((request as Request & { cf?: CfGeoHintInput }).cf);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      authenticated: false,
      connectedAt: now,
      userId: '',
      ...(locationHint ? { locationHint } : {}),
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

      // Aggregate only. No individual timing or device history is persisted.
      const paint = msg.paint;
      if (paint && typeof paint.mobile === 'boolean' && Number.isInteger(paint.ms) && paint.ms > 0 && paint.ms <= 60000) {
        const bucket = paint.mobile ? this.paint.mobile : this.paint.desktop;
        bucket.count++;
        bucket.total += paint.ms;
      }
      ws.serializeAttachment({
        authenticated: true,
        connectedAt: meta?.connectedAt || nowMs,
        userId: user.userId,
        sessionId,
        ...(meta?.locationHint ? { locationHint: meta.locationHint } : {}),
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
        siteConfig: await this.getPublicSiteConfig(),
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
        const stub = getChessRoomStub(this.env, candidate, meta.locationHint);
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
      this.ctx.waitUntil(
        this.notifyUserPush(target.userId, {
          title: 'Maç Daveti',
          body: `${me.handle} seni satranç maçına davet etti!`,
          url: `/?room=${roomCode}`,
          tag: `invite-${invite.id}`,
        }).catch(() => {})
      );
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
      const siteCfg = await this.getPublicSiteConfig();
      if ((siteCfg.maintenance.enabled || siteCfg.maintenance.disableMatchmaking) && me.role !== 'admin') {
        this.sendWs(ws, {
          type: 'error',
          message: siteCfg.maintenance.message || 'Eşleştirme geçici olarak kapatıldı.',
        });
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
        ...(meta.locationHint ? { locationHint: meta.locationHint } : {}),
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
    this.disconnects++;
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.handleDisconnect(ws);
  }
}
