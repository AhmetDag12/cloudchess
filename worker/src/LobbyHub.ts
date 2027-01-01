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
  type Color,
  type ColorPreference,
  type FairPlayStatus,
  type FriendSummary,
  type GameInvite,
  type HubServerMessage,
  type ModerationReport,
  type OpenRoomListing,
  type PlayerTitle,
  type PushSubscriptionRecord,
  type ReportCategory,
  type ReportStatus,
  type SiteBannerTone,
  type SiteConfig,
  type TimeControl,
  type TournamentFormat,
  type TournamentSummary,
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
  sanitizeText,
  timingSafeEqualStr,
  type CfGeoHintInput,
  type Env,
} from './env';
import { DEFAULT_RATING, normalizeRating } from './glicko2';
import { HubSqlIndex } from './hubIndex';
import type { LichessExportGame } from './lichessElo';
import { isAllowedPushEndpoint, isWebPushConfigured, sendWebPush } from './webPush';
import {
  INVITE_TTL_MS,
  MAX_SESSIONS_PER_USER,
  MAX_USER_CACHE,
  MAX_WAITING_ROOMS_PER_OWNER,
  QUEUE_ALARM_INTERVAL_MS,
  ROOM_CREATOR_TTL_MS,
  ROOM_LISTING_TTL_MS,
  SESSION_TTL_MS,
  WS_AUTH_TIMEOUT_MS,
  defaultSiteConfig,
  generateSessionToken,
  getQueueWindow,
  sha256Hex,
  toProfile,
  type HubSessionMeta,
  type OnlineEntry,
  type PlayerProgress,
  type QueueEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type SessionRecord,
  type StoredTournament,
  type StoredUser,
} from './hub/types';
import * as authHub from './hub/auth';
import * as clubsHub from './hub/clubs';
import * as gamesHub from './hub/games';
import * as lichessHub from './hub/lichess';
import * as realtimeHub from './hub/realtime';
import * as simulsHub from './hub/simuls';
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
  private recentQueueMatch = new Map<string, { opponentId: string; at: number }>();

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


  private _authHost?: authHub.AuthHost;
  private _gamesHost?: gamesHub.GamesHost;
  private _realtimeHost?: realtimeHub.RealtimeHost;
  private _clubsHost?: clubsHub.ClubsHost;
  private _lichessHost?: lichessHub.LichessHost;
  private _socialHost?: socialHub.SocialHost;
  private _tournamentsHost?: tournamentsHub.TournamentsHost;
  private _simulsHost?: simulsHub.SimulsHost;
  private _adminHost?: adminHub.AdminHost;

  private authHost(): authHub.AuthHost {
    return (this._authHost ??= {
      storage: this.ctx.storage,
      env: this.env,
      hubIndex: this.hubIndex,
      blockConcurrencyWhile: (fn) => this.ctx.blockConcurrencyWhile(fn),
      getWebSockets: () => this.ctx.getWebSockets(),
      sendWs: (ws, msg) => this.sendWs(ws, msg),
      getUser: (id) => this.getUser(id),
      saveUser: (u) => this.saveUser(u),
      addUsernameIndex: (u, id) => this.addUsernameIndex(u, id),
      removeUsernameIndex: (u, id) => this.removeUsernameIndex(u, id),
      generateUniqueTag: (u) => this.generateUniqueTag(u),
      generateUniqueAccountCode: () => this.generateUniqueAccountCode(),
      createSession: (u) => this.createSession(u),
      requireUser: (t, o) => this.requireUser(t, o),
      isUserBanned: (u) => this.isUserBanned(u),
      isUserMuted: (u) => this.isUserMuted(u),
      buildFriendsSummary: (u) => this.buildFriendsSummary(u),
      buildBlockedSummary: (u) => this.buildBlockedSummary(u),
      pushFriendsUpdate: (ids) => this.pushFriendsUpdate(ids),
    });
  }

  private gamesHost(): gamesHub.GamesHost {
    return (this._gamesHost ??= {
      storage: this.ctx.storage,
      env: this.env,
      hubIndex: this.hubIndex,
      waitUntil: (p) => this.ctx.waitUntil(p),
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      saveUser: (u) => this.saveUser(u),
      getOnlineMap: () => this.getOnlineMap(),
      getOpenRoomsMap: () => this.getOpenRoomsMap(),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      pushFriendsUpdate: (ids, map) => this.pushFriendsUpdate(ids, map),
      notifyUserPush: (id, payload) => this.notifyUserPush(id, payload),
      getTournamentsList: () => this.getTournamentsList(),
      applyTournamentGameResult: (tid, rec) => this.applyTournamentGameResult(tid, rec),
      applySimulGameResult: (sid, rec) => this.applySimulGameResult(sid, rec),
    });
  }

  private realtimeHost(): realtimeHub.RealtimeHost {
    return (this._realtimeHost ??= {
      storage: this.ctx.storage,
      env: this.env,
      wsMsgRateMap: this.wsMsgRateMap,
      paint: this.paint,
      waitUntil: (p) => this.ctx.waitUntil(p),
      sendWs: (ws, msg) => this.sendWs(ws, msg),
      broadcastAll: (msg, ex) => this.broadcastAll(msg, ex),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      requireUser: (t, o) => this.requireUser(t, o),
      consumeWsTicket: (ticket) => this.consumeWsTicket(ticket),
      getUser: (id) => this.getUser(id),
      isUserBanned: (u) => this.isUserBanned(u),
      getOnlineMap: (ex) => this.getOnlineMap(ex),
      buildFriendsSummary: (u, online) => this.buildFriendsSummary(u, online),
      buildBlockedSummary: (u) => this.buildBlockedSummary(u),
      getPrunedOpenRooms: () => this.getPrunedOpenRooms(),
      getPrunedQueue: (ex) => this.getPrunedQueue(ex),
      getPublicSiteConfig: () => this.getPublicSiteConfig(),
      pushFriendsUpdate: (ids, map) => this.pushFriendsUpdate(ids, map),
      recordWsAction: (ws, action, max, windowMs) => this.recordWsAction(ws, action, max, windowMs),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      notifyUserPush: (id, payload) => this.notifyUserPush(id, payload),
      tryMatchQueue: () => this.tryMatchQueue(),
    });
  }

  private clubsHost(): clubsHub.ClubsHost {
    return (this._clubsHost ??= {
      storage: this.ctx.storage,
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      getOnlineMap: () => this.getOnlineMap(),
      getOpenRoomsMap: () => this.getOpenRoomsMap(),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      getTournamentsList: () => this.getTournamentsList(),
      toTournamentSummary: (t) => this.toTournamentSummary(t),
      getSimulsList: () => simulsHub.getSimulsList(this.simulsHost()),
      toSimulSummary: (s) => simulsHub.toSimulSummary(s),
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

  private simulsHost(): simulsHub.SimulsHost {
    return (this._simulsHost ??= {
      storage: this.ctx.storage,
      waitUntil: (p) => this.ctx.waitUntil(p),
      env: this.env,
      requireUser: (t, o) => this.requireUser(t, o),
      getUser: (id) => this.getUser(id),
      getOnlineMap: () => this.getOnlineMap(),
      checkRateLimit: (k, m, w) => this.checkRateLimit(k, m, w),
      broadcastAll: (msg, ex) => this.broadcastAll(msg, ex),
      broadcastToUsers: (ids, msg, map) => this.broadcastToUsers(ids, msg, map),
      notifyUserPush: (id, payload) => this.notifyUserPush(id, payload),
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
      await this.scheduleHubAlarm(queue);
      return;
    }

    const blockedByUser = new Map<string, Set<string>>();
    for (const q of queue) {
      const u = await this.getUser(q.userId);
      blockedByUser.set(q.userId, new Set(u?.blockedUserIds ?? []));
    }

    const now = Date.now();
    const REPEAT_WINDOW_MS = 5 * 60_000;
    const matchedIds = new Set<string>();
    const pairs: Array<[QueueEntry, QueueEntry]> = [];

    for (let i = 0; i < queue.length; i++) {
      const a = queue[i];
      if (matchedIds.has(a.userId)) continue;
      const winA = getQueueWindow(now - a.joinedAt);
      const aBlocked = blockedByUser.get(a.userId);
      const aRecent = this.recentQueueMatch.get(a.userId);
      let bestIdx = -1;
      let bestScore = Infinity;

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
        if (diff <= allowed) {
          const bRecent = this.recentQueueMatch.get(b.userId);
          const isRecentRepeat =
            (aRecent && aRecent.opponentId === b.userId && now - aRecent.at < REPEAT_WINDOW_MS) ||
            (bRecent && bRecent.opponentId === a.userId && now - bRecent.at < REPEAT_WINDOW_MS);
          const score = diff + (isRecentRepeat ? 250 : 0);
          if (score < bestScore) {
            bestScore = score;
            bestIdx = j;
          }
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
      const aIsWhite = Math.random() < 0.5;
      const whiteEntry = aIsWhite ? a : b;
      const blackEntry = aIsWhite ? b : a;
      const uWhite = await this.getUser(whiteEntry.userId);
      let roomCode = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateCode(6);
        const stub = getChessRoomStub(this.env, candidate, a.locationHint ?? b.locationHint);
        const res = await stub.initRoom({
          roomCode: candidate,
          timeControl: a.timeControl,
          colorPref: 'w',
          isPublic: false,
          hostName: uWhite?.username || 'Oyuncu',
          hostHandle: uWhite?.handle,
          hostTitle: uWhite?.title,
          hostRating: uWhite?.rating.rating,
          expectedPlayers: { w: whiteEntry.userId, b: blackEntry.userId },
        });
        if (res.ok) {
          roomCode = candidate;
          break;
        }
      }

      if (roomCode) {
        this.recentQueueMatch.set(a.userId, { opponentId: b.userId, at: now });
        this.recentQueueMatch.set(b.userId, { opponentId: a.userId, at: now });
        if (this.recentQueueMatch.size > 500) {
          for (const [uid, rec] of this.recentQueueMatch) {
            if (now - rec.at >= REPEAT_WINDOW_MS) this.recentQueueMatch.delete(uid);
          }
        }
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

    await this.scheduleHubAlarm(remaining);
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

  recoverPassword(key: string, salt: string, digest: string, code?: string, token?: string) {
    return authHub.recoverPassword(this.authHost(), key, salt, digest, code, token);
  }

  passwordSalt(key: string) {
    return authHub.passwordSalt(this.authHost(), key);
  }

  authenticateAccount(credentials: Credentials, username: string, register: boolean, linkToken?: string, supportsRecovery = false, email?: string) {
    return authHub.authenticateAccount(this.authHost(), credentials, username, register, linkToken, supportsRecovery, email);
  }

  passwordIdentityKey(identifier: string) {
    return authHub.passwordIdentityKey(this.authHost(), identifier);
  }

  attachEmail(authToken: string, email: string) {
    return authHub.attachEmail(this.authHost(), authToken, email);
  }

  resendVerification(authToken: string) {
    return authHub.resendVerification(this.authHost(), authToken);
  }

  verifyEmailToken(token: string) {
    return authHub.verifyEmailToken(this.authHost(), token);
  }

  requestPasswordReset(email: string) {
    return authHub.requestPasswordReset(this.authHost(), email);
  }

  resetPasswordWithToken(token: string, salt: string, digest: string) {
    return authHub.resetPasswordWithToken(this.authHost(), token, salt, digest);
  }

  recordDevMail(mail: { kind: 'verify' | 'reset'; to: string; token: string }) {
    return authHub.recordDevMail(this.authHost(), mail);
  }

  listDevMails() {
    return authHub.listDevMails(this.authHost());
  }

  loginWithCode(codeRaw: string) {
    return authHub.loginWithCode(this.authHost(), codeRaw);
  }

  getMe(authToken: string) {
    return authHub.getMe(this.authHost(), authToken);
  }

  refreshSession(authToken: string) {
    return authHub.refreshSession(this.authHost(), authToken);
  }

  logoutSession(authToken: string) {
    return authHub.logoutSession(this.authHost(), authToken);
  }

  logoutAllSessions(authToken: string, keepCurrent = false) {
    return authHub.logoutAllSessions(this.authHost(), authToken, keepCurrent);
  }

  issueWsTicket(authToken: string) {
    return authHub.issueWsTicket(this.authHost(), authToken);
  }

  consumeWsTicket(ticket: string) {
    return authHub.consumeWsTicket(this.authHost(), ticket);
  }

  getModerationState(userId: string) {
    return authHub.getModerationState(this.authHost(), userId);
  }

  updateUsername(authToken: string, usernameRaw: string) {
    return authHub.updateUsername(this.authHost(), authToken, usernameRaw);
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

  recordFinishedGame(
    game: CloudGameRecord,
    extra?: { moveDurationsMs?: { w: number[]; b: number[] }; unrated?: boolean }
  ) {
    return gamesHub.recordFinishedGame(this.gamesHost(), game, extra);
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

  updateGameAccuracy(
    authToken: string,
    gameId: string,
    whiteAccuracy: number,
    blackAccuracy: number,
    opening?: string
  ) {
    return gamesHub.updateGameAccuracy(this.gamesHost(), authToken, gameId, whiteAccuracy, blackAccuracy, opening);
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

  createReport(authToken: string, payload: Parameters<typeof gamesHub.createReport>[2]) {
    return gamesHub.createReport(this.gamesHost(), authToken, payload);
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

  getLeaderboard(opts?: Parameters<typeof gamesHub.getLeaderboard>[1]) {
    return gamesHub.getLeaderboard(this.gamesHost(), opts);
  }

  // --- Arena Turnuva Motoru ---


  private getTournamentsList(): Promise<StoredTournament[]> {
    return tournamentsHub.getTournamentsList(this.tournamentsHost());
  }

  private toTournamentSummary(t: StoredTournament): TournamentSummary {
    return tournamentsHub.toTournamentSummary(this.tournamentsHost(), t);
  }

  private async scheduleHubAlarm(explicitQueue?: QueueEntry[] | number): Promise<void> {
    const now = Date.now();
    const candidates: number[] = [];

    if (typeof explicitQueue === 'number') {
      if (explicitQueue >= 1) candidates.push(now + QUEUE_ALARM_INTERVAL_MS);
    } else {
      const queue = explicitQueue ?? (await this.getPrunedQueue()).queue;
      const needsQueueTick =
        queue.length >= 2 ||
        (queue.length === 1 && Number.isFinite(getQueueWindow(now - queue[0].joinedAt)));
      if (needsQueueTick) candidates.push(now + QUEUE_ALARM_INTERVAL_MS);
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
      allowBerserk?: boolean;
      teamClubIds?: string[];
      teamLeadersCount?: number;
    }
  ) {
    return tournamentsHub.createTournament(this.tournamentsHost(), authToken, opts);
  }

  joinTournament(authToken: string, tournamentId: string, password?: string, clubId?: string) {
    return tournamentsHub.joinTournament(this.tournamentsHost(), authToken, tournamentId, password, clubId);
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

  private applySimulGameResult(simulId: string, record: CloudGameRecord): Promise<void> {
    return simulsHub.applySimulGameResult(this.simulsHost(), simulId, record);
  }

  onSimulGameAborted(simulId: string, roomCode: string) {
    return simulsHub.onSimulGameAborted(this.simulsHost(), simulId, roomCode);
  }

  listSimuls() {
    return simulsHub.listSimuls(this.simulsHost());
  }

  getSimul(simulId: string, authToken?: string) {
    return simulsHub.getSimul(this.simulsHost(), simulId, authToken);
  }

  createSimul(
    authToken: string,
    opts: {
      name: string;
      description?: string;
      timeControl?: Partial<TimeControl>;
      hostExtraMinutes?: number;
      hostColor?: Color;
      maxBoards?: number;
      clubId?: string;
    }
  ) {
    return simulsHub.createSimul(this.simulsHost(), authToken, opts);
  }

  joinSimul(authToken: string, simulId: string) {
    return simulsHub.joinSimul(this.simulsHost(), authToken, simulId);
  }

  leaveSimul(authToken: string, simulId: string) {
    return simulsHub.leaveSimul(this.simulsHost(), authToken, simulId);
  }

  startSimul(authToken: string, simulId: string) {
    return simulsHub.startSimul(this.simulsHost(), authToken, simulId);
  }

  cancelSimul(authToken: string, simulId: string) {
    return simulsHub.cancelSimul(this.simulsHost(), authToken, simulId);
  }

  syncCorrespondenceGame(opts: Parameters<typeof gamesHub.syncCorrespondenceGame>[1]) {
    return gamesHub.syncCorrespondenceGame(this.gamesHost(), opts);
  }

  getMyCorrespondenceGames(authToken: string) {
    return gamesHub.getMyCorrespondenceGames(this.gamesHost(), authToken);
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

  updateClub(
    authToken: string,
    clubId: string,
    opts: { description?: string; isPrivate?: boolean; pinnedNotice?: string }
  ) {
    return clubsHub.updateClub(this.clubsHost(), authToken, clubId, opts);
  }

  rotateClubInvite(authToken: string, clubId: string) {
    return clubsHub.rotateClubInvite(this.clubsHost(), authToken, clubId);
  }

  kickClubMember(authToken: string, clubId: string, targetUserId: string) {
    return clubsHub.kickClubMember(this.clubsHost(), authToken, clubId, targetUserId);
  }

  transferClubOwner(authToken: string, clubId: string, targetUserId: string) {
    return clubsHub.transferClubOwner(this.clubsHost(), authToken, clubId, targetUserId);
  }

  deleteClub(authToken: string, clubId: string) {
    return clubsHub.deleteClub(this.clubsHost(), authToken, clubId);
  }

  postClubWallMessage(authToken: string, clubId: string, text: string) {
    return clubsHub.postClubWallMessage(this.clubsHost(), authToken, clubId, text);
  }

  deleteClubWallMessage(authToken: string, clubId: string, postId: string) {
    return clubsHub.deleteClubWallMessage(this.clubsHost(), authToken, clubId, postId);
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
    return realtimeHub.handleHubWebSocketMessage(this.realtimeHost(), ws, raw);
  }

  private async handleDisconnect(ws: WebSocket) {
    return realtimeHub.handleHubDisconnect(this.realtimeHost(), ws);
  }

  async webSocketClose(ws: WebSocket) {
    this.disconnects++;
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.handleDisconnect(ws);
  }
}
