import type { SystemAction, SystemStatus, SystemResponse } from '../../shared/system';
import { vault } from './env';
import { equip, finishRated, type Career } from '../../shared/career';
import { PLAYER_TITLES } from '../../shared/protocol.ts';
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
  type ClubMember,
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
  type TournamentPairing,
  type TournamentPlayer,
  type TournamentStatus,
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
import { HubSqlIndex, type HubSessionRow } from './hubIndex';
import {
  computeLichessRatingUpdate,
  evaluateLichessGameEligibility,
  LICHESS_OPPONENT_DAILY_CAP,
  LICHESS_TOTAL_DAILY_CAP,
  normalizeLichessGameId,
  type LichessExportGame,
} from './lichessElo';
import { computeBuchholz, generateSwissRound } from './swiss';
import { isAllowedPushEndpoint, isWebPushConfigured, sendWebPush } from './webPush';

export type PlayerProgress = Pick<StoredUser, 'userId' | 'rating' | 'ratingHistory' | 'career' | 'stats'>;

interface StoredUser {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  accountCode: string;
  authToken?: string;
  career?: Career;
  sessionHashes: string[];
  blockedUserIds: string[];
  title?: PlayerTitle;
  role: UserRole;
  rating: UserRating;
  ratingHistory?: RatingHistoryPoint[];
  mutedUntil?: number;
  banned?: boolean;
  bannedUntil?: number;
  banReason?: string;
  createdAt: number;
  stats: UserStats;
  friendIds: string[];
  incomingRequests: FriendRequestItem[];
  outgoingRequestUserIds: string[];
  lichessId?: string;
  lichessUsername?: string;
  lichessLinkedAt?: number;
}

interface StoredTournament {
  id: string;
  name: string;
  description?: string;
  createdByUserId: string;
  createdByHandle: string;
  timeControl: TimeControl;
  timeKey: string;
  rated: boolean;
  status: TournamentStatus;
  format?: TournamentFormat;
  totalRounds?: number;
  currentRound?: number;
  roundStartedAt?: number;
  clubId?: string;
  startsAt: number;
  endsAt: number;
  durationMinutes: number;
  maxPlayers: number;
  passwordHash?: string;
  winnerHandle?: string;
  createdAt: number;
  players: Record<string, TournamentPlayer>;
  pairings: TournamentPairing[];
}

interface StoredClub {
  id: string;
  name: string;
  tag: string;
  description?: string;
  ownerUserId: string;
  ownerHandle: string;
  isPrivate: boolean;
  inviteCode: string;
  createdAt: number;
  members: Array<{ userId: string; role: 'owner' | 'member'; joinedAt: number }>;
}

interface StoredCorrespondenceItem {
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
}

type SessionRecord = HubSessionRow;

interface HubSessionMeta {
  authenticated: boolean;
  connectedAt: number;
  userId: string;
  sessionId?: string;
  activeRoomCode?: string;
  locationHint?: DurableObjectLocationHint;
}

interface QueueEntry {
  userId: string;
  rating: number;
  rd: number;
  timeKey: string;
  timeControl: TimeControl;
  joinedAt: number;
  locationHint?: DurableObjectLocationHint;
}

const MAX_GAMES_PER_USER = 50;
const MAX_REPORTS = 300;
const MAX_AUDIT_ENTRIES = 500;
const MAX_RATING_HISTORY = 60;
const MAX_TOURNAMENTS = 40;
const MAX_TOURNAMENT_PAIRINGS = 100;
const TOURNAMENT_PAIR_COOLDOWN_MS = 3_000;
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

function defaultSiteConfig(): SiteConfig {
  return {
    siteName: 'CloudChess',
    heroTitle: 'CloudChess',
    heroSubtitle: '',
    banner: {
      enabled: false,
      text: '',
      tone: 'info',
    },
    maintenance: {
      enabled: false,
      message: 'Planlı bakım çalışması sürüyor. Lütfen biraz sonra tekrar deneyin.',
      disableRegistration: false,
      disableRoomCreation: false,
      disableMatchmaking: false,
      disableGuestPlay: false,
      disableChat: false,
    },
    defaultTimeControl: { initialMs: 300_000, incrementMs: 3_000 },
    maxOpenRoomsPerUser: MAX_WAITING_ROOMS_PER_OWNER,
    updatedAt: 0,
  };
}

function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64url = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `cc_s_${b64url}`;
}

function newRecoveryCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, '0')).join('');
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
    career: u.career,
    ...(u.lichessId
      ? {
          lichessId: u.lichessId,
          lichessUsername: u.lichessUsername,
          lichessLinkedAt: u.lichessLinkedAt,
        }
      : {}),
  };
}

function getQueueWindow(waitMs: number): number {
  if (waitMs < 10_000) return 150;
  if (waitMs < 25_000) return 300;
  if (waitMs < 45_000) return 500;
  return Infinity;
}

export class LobbyHub extends DurableObject<Env> {
  private hubIndex: HubSqlIndex;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.hubIndex = new HubSqlIndex(this.ctx.storage.sql);
    this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS season_scores (
      user_id TEXT PRIMARY KEY, season TEXT NOT NULL, points INTEGER NOT NULL)`);
    this.ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS season_top ON season_scores(season, points DESC)');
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
      let ids = this.hubIndex.findUserIdsByUsernameLower(lower, 2);
      if (ids.length === 0) {
        ids = (await this.ctx.storage.get<string[]>(`idx:uname:${lower}`)) ?? [];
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
    authToken: string | null,
    targetIdOrHandle: string
  ): Promise<{
    ok: boolean;
    status: number;
    profile?: PublicUserProfile;
    games?: CloudGameRecord[];
    ratingHistory?: RatingHistoryPoint[];
    online?: boolean;
    activeRoomCode?: string;
    error?: string;
  }> {
    let caller: StoredUser | null = null;
    if (authToken) {
      const auth = await this.requireUser(authToken);
      if (!auth.ok) return auth;
      caller = auth.user;
    }

    const rawTarget = targetIdOrHandle.trim();
    if (!rawTarget) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

    let resolvedUserId = rawTarget;
    if (rawTarget.includes('#')) {
      const lower = rawTarget.toLowerCase();
      const found =
        this.hubIndex.findUserIdByHandleLower(lower) ??
        (await this.ctx.storage.get<string>(`idx:handle:${lower}`));
      if (!found) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
      resolvedUserId = found;
    }

    const user = await this.getUser(resolvedUserId);
    if (!user) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

    const isSelf = caller?.userId === user.userId;
    const isAdmin = caller?.role === 'admin';

    if (this.isUserBanned(user) && !isAdmin) {
      return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
    }
    if (caller && !isAdmin && user.blockedUserIds.includes(caller.userId)) {
      return { ok: false, status: 403, error: 'Bu kullanıcının profiline erişemezsiniz.' };
    }

    const rawGames = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${user.userId}`)) ?? [];
    const games =
      isSelf || isAdmin
        ? rawGames
        : rawGames.map((g) => {
            if (caller) return { ...g, roomCode: '' };
            const { userId: _w, ...whiteRest } = g.white;
            const { userId: _b, ...blackRest } = g.black;
            return { ...g, roomCode: '', white: whiteRest, black: blackRest };
          });

    const online = this.getOnlineMap().get(user.userId);
    const openMap = await this.getOpenRoomsMap();
    const liveRoom = online?.activeRoomCode;
    const visibleRoomCode =
      liveRoom && (isSelf || isAdmin || Boolean(openMap[liveRoom])) ? liveRoom : undefined;

    const fullProfile = toProfile(user);
    if (!isSelf) delete fullProfile.career;
    const publicProfile: PublicUserProfile = caller
      ? fullProfile
      : (() => {
          const { userId: _omitted, ...rest } = fullProfile;
          return rest;
        })();

    return {
      ok: true,
      status: 200,
      profile: publicProfile,
      games,
      ratingHistory: user.ratingHistory ?? [],
      online: Boolean(online && online.sockets.length > 0),
      activeRoomCode: visibleRoomCode,
    };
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
      for (const player of [wUser, bUser]) {
        const won = player === wUser ? record.result === '1-0' : record.result === '0-1';
        const career = finishRated(player.career, record.result === '1/2-1/2' ? 'draw' : won ? 'win' : 'loss', nowTs);
        player.career = career;
        this.ctx.storage.sql.exec('INSERT OR REPLACE INTO season_scores VALUES (?, ?, ?)',
          player.userId, career.season, career.points);
      }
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

  private utcDayKey(ts = Date.now()): string {
    return new Date(ts).toISOString().slice(0, 10);
  }

  async checkLichessAccess(token: string, gid?: string): Promise<{
    ok: boolean; status: number; error?: string; lichessId?: string; linkedAt?: number; registered?: boolean;
  }> {
    const auth = await this.requireUser(token);
    if (!auth.ok) return auth;
    if (!gid) return { ok: true, status: 200 };
    const { user } = auth;
    if (!user.lichessId) return { ok: false, status: 400, error: 'Önce Lichess hesabını bağlamalısın.' };
    return { ok: true, status: 200, lichessId: user.lichessId, linkedAt: user.lichessLinkedAt,
      registered: await this.hasLiveRegistration(user, gid) };
  }

  private async hasLiveRegistration(user: StoredUser, gid: string) {
    const session = await this.ctx.storage.get<{ verified?: boolean; lichessId: string; linkedAt?: number }>(
      `lichess_sess:${user.userId}:${gid}`
    );
    return session?.verified === true && session.lichessId === user.lichessId &&
      session.linkedAt === user.lichessLinkedAt;
  }

  async linkLichessAccount(authToken: string, lichess: { id: string; username: string }) {
    return this.ctx.blockConcurrencyWhile(() => this.linkVerifiedLichess(authToken, lichess));
  }

  private async linkVerifiedLichess(
    authToken: string,
    lichess: { id: string; username: string }
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user } = auth;

    const lid = (lichess.id || '').trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,32}$/.test(lid)) {
      return { ok: false, status: 400, error: 'Geçersiz Lichess hesap kimliği.' };
    }
    const lusername = sanitizeText(lichess.username || '', 32) || lid;

    const existingOwnerId = await this.ctx.storage.get<string>(`idx:lichess:${lid}`);
    if (existingOwnerId && existingOwnerId !== user.userId) {
      const existingOwner = await this.getUser(existingOwnerId);
      if (existingOwner && existingOwner.lichessId === lid) {
        return {
          ok: false,
          status: 409,
          error: 'Bu Lichess hesabı başka bir CloudChess hesabına bağlı.',
        };
      }
    }

    if (user.lichessId && user.lichessId !== lid) {
      await this.ctx.storage.delete(`idx:lichess:${user.lichessId}`);
    }

    if (user.lichessId !== lid) user.lichessLinkedAt = Date.now();
    user.lichessId = lid;
    user.lichessUsername = lusername;
    await this.ctx.storage.put(`idx:lichess:${lid}`, user.userId);
    await this.saveUser(user);

    const profile = toProfile(user);
    this.broadcastToUsers([user.userId], { type: 'profile_updated', profile });
    return { ok: true, status: 200, profile };
  }

  async unlinkLichessAccount(authToken: string) {
    return this.ctx.blockConcurrencyWhile(() => this.removeLichessLink(authToken));
  }

  private async removeLichessLink(
    authToken: string
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user } = auth;

    if (user.lichessId) {
      await this.ctx.storage.delete(`idx:lichess:${user.lichessId}`);
    }
    delete user.lichessId;
    delete user.lichessUsername;
    delete user.lichessLinkedAt;
    await this.saveUser(user);

    const profile = toProfile(user);
    this.broadcastToUsers([user.userId], { type: 'profile_updated', profile });
    return { ok: true, status: 200, profile };
  }

  async registerLichessSession(token: string, gid: string, lid: string, linkedAt?: number) {
    return this.ctx.blockConcurrencyWhile(() => this.saveLichessSession(token, gid, lid, linkedAt));
  }

  private async saveLichessSession(
    authToken: string, rawGameId: string, lid: string, linkedAt?: number
  ): Promise<{ ok: boolean; status: number; gameId?: string; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user } = auth;

    if (!user.lichessId || user.lichessId !== lid || user.lichessLinkedAt !== linkedAt) {
      return { ok: false, status: 400, error: 'Önce Lichess hesabını bağlamalısın.' };
    }
    const gid = normalizeLichessGameId(rawGameId);
    if (!gid) {
      return { ok: false, status: 400, error: 'Geçersiz Lichess maç kimliği.' };
    }

    const listKey = `lichess_sess_list:${user.userId}`;
    const prevList = (await this.ctx.storage.get<string[]>(listKey)) ?? [];
    if (!prevList.includes(gid)) {
      const nextList = [...prevList, gid];
      while (nextList.length > 40) {
        const evicted = nextList.shift();
        if (evicted) {
          await this.ctx.storage.delete(`lichess_sess:${user.userId}:${evicted}`);
        }
      }
      await this.ctx.storage.put(listKey, nextList);
    }

    await this.ctx.storage.put(`lichess_sess:${user.userId}:${gid}`, {
      verified: true, linkedAt, startedAt: Date.now(),
      lichessId: user.lichessId,
    });

    return { ok: true, status: 200, gameId: gid };
  }

  async prepareLichessClaim(
    authToken: string,
    rawGameId: string
  ): Promise<{
    ok: boolean;
    status: number;
    alreadyClaimed?: boolean;
    result?: LichessClaimResult;
    gameId?: string;
    userId?: string;
    lichessId?: string;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const { user } = auth;

    if (!user.lichessId) {
      return { ok: false, status: 400, error: 'Lichess hesabı bağlı değil.' };
    }
    const gid = normalizeLichessGameId(rawGameId);
    if (!gid) {
      return { ok: false, status: 400, error: 'Geçersiz Lichess maç kimliği.' };
    }

    const claimed = await this.ctx.storage.get<LichessClaimResult>(
      `lichess_claimed:${user.userId}:${gid}`
    );
    if (claimed) {
      return {
        ok: true,
        status: 200,
        alreadyClaimed: true,
        result: { ...claimed, alreadyClaimed: true, profile: toProfile(user) },
      };
    }

    if (!(await this.hasLiveRegistration(user, gid))) {
      return {
        ok: false,
        status: 403,
        error: 'Bu maç CloudChess üzerinden oynanmadığı için CloudChess ELO’suna eklenemez.',
      };
    }

    return {
      ok: true,
      status: 200,
      alreadyClaimed: false,
      gameId: gid,
      userId: user.userId,
      lichessId: user.lichessId,
    };
  }

  // External requests happen before this short, serialized check-and-commit.
  async finalizeLichessClaim(token: string, gid: string, game: LichessExportGame) {
    return this.ctx.blockConcurrencyWhile(() => this.applyLichessResult(token, gid, game));
  }

  private async applyLichessResult(
    authToken: string,
    rawGameId: string,
    exportGame: LichessExportGame
  ): Promise<LichessClaimResult & { status: number }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return { ok: false, status: auth.status, applied: false, error: auth.error };
    const { user } = auth;

    if (!user.lichessId) {
      return { ok: false, status: 400, applied: false, error: 'Lichess hesabı bağlı değil.' };
    }
    const gid = normalizeLichessGameId(rawGameId);
    if (!gid) {
      return { ok: false, status: 400, applied: false, error: 'Geçersiz Lichess maç kimliği.' };
    }

    const claimKey = `lichess_claimed:${user.userId}:${gid}`;
    const existingClaim = await this.ctx.storage.get<LichessClaimResult>(claimKey);
    if (existingClaim) {
      return {
        ...existingClaim,
        status: 200,
        alreadyClaimed: true,
        profile: toProfile(user),
      };
    }

    if (!(await this.hasLiveRegistration(user, gid))) {
      return {
        ok: false,
        status: 403,
        applied: false,
        error: 'Bu maç CloudChess üzerinden oynanmadığı için CloudChess ELO’suna eklenemez.',
      };
    }

    const exportId = normalizeLichessGameId(exportGame?.id ?? '');
    if (!exportId || exportId !== gid) {
      return { ok: false, status: 400, applied: false, error: 'Lichess maç kimliği eşleşmiyor.' };
    }

    const check = evaluateLichessGameEligibility(exportGame, user.lichessId);
    if (!check.eligible) {
      return {
        ok: true,
        status: 200,
        applied: false,
        skippedReason: check.reason,
        profile: toProfile(user),
      };
    }

    const recordId = `lichess_${gid}`;
    const existingRecord = await this.ctx.storage.get<CloudGameRecord>(`game:${recordId}`);
    const claimant = check.myColor === 'w' ? existingRecord?.white : existingRecord?.black;
    if (claimant?.userId) {
      return { ok: false, status: 409, applied: false, error: 'Bu oyuncunun maç sonucu zaten aktarıldı.' };
    }
    const day = this.utcDayKey();
    const pairKey = `lichess_pair:${user.userId}:${check.opponentLichessId}:${day}`;
    const pairCount = (await this.ctx.storage.get<number>(pairKey)) ?? 0;
    if (pairCount >= LICHESS_OPPONENT_DAILY_CAP) {
      return {
        ok: true,
        status: 200,
        applied: false,
        skippedReason: 'opponent_daily_cap',
        profile: toProfile(user),
      };
    }

    const dayKey = `lichess_day:${user.userId}:${day}`;
    const dayCount = (await this.ctx.storage.get<number>(dayKey)) ?? 0;
    if (dayCount >= LICHESS_TOTAL_DAILY_CAP) {
      return {
        ok: true,
        status: 200,
        applied: false,
        skippedReason: 'daily_cap',
        profile: toProfile(user),
      };
    }

    const ratingBefore = user.rating.rating;
    const { next, delta } = computeLichessRatingUpdate(
      user.rating,
      check.opponentRating,
      check.opponentProvisional,
      check.score
    );
    const nowTs = Date.now();
    user.rating = next;
    user.stats.gamesPlayed += 1;
    if (check.score === 1) {
      user.stats.wins += 1;
    } else if (check.score === 0.5) {
      user.stats.draws += 1;
    } else {
      user.stats.losses += 1;
    }
    const nextHistoryPoint: RatingHistoryPoint = {
      ts: nowTs,
      rating: next.rating,
      delta,
      gameId: recordId,
      source: 'lichess',
    };
    user.ratingHistory = [...(user.ratingHistory ?? []), nextHistoryPoint].slice(
      -MAX_RATING_HISTORY
    );

    const mySidePlayer = {
      userId: user.userId,
      name: user.username,
      handle: user.handle,
      title: user.title,
      ratingBefore,
      ratingDelta: delta,
    };
    const defaultOppSidePlayer = {
      name: check.opponentName,
      title: check.opponentTitle,
      ratingBefore: check.opponentRating,
    };
    const existingOpp =
      check.myColor === 'w' ? existingRecord?.black : existingRecord?.white;
    const oppSidePlayer = existingOpp?.userId ? existingOpp : defaultOppSidePlayer;

    const record: CloudGameRecord = {
      id: recordId,
      roomCode: 'LICHESS',
      date: new Date(check.finishedAt).toISOString(),
      white: check.myColor === 'w' ? mySidePlayer : oppSidePlayer,
      black: check.myColor === 'b' ? mySidePlayer : oppSidePlayer,
      result: check.result,
      termination: check.termination,
      timeControl: check.timeControl,
      opening: check.opening,
      pgn: check.pgn,
      source: 'lichess',
      externalGameId: gid,
      externalUrl: `https://lichess.org/${gid}`,
    };

    const existingGames = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${user.userId}`)) ?? [];
    const nextGames = [record, ...existingGames.filter((g) => g.id !== recordId)].slice(
      0,
      MAX_GAMES_PER_USER
    );
    const claimResult: LichessClaimResult = {
      ok: true,
      applied: true,
      ratingBefore,
      ratingAfter: next.rating,
      ratingDelta: delta,
      game: record,
    };
    // Queue writes without an intervening await so Durable Object storage commits them together.
    await Promise.all([
      this.saveUser(user),
      this.ctx.storage.put({
        [pairKey]: pairCount + 1,
        [dayKey]: dayCount + 1,
        [`game:${recordId}`]: record,
        [`games:${user.userId}`]: nextGames,
        [claimKey]: claimResult,
      }),
    ]);

    const profile = toProfile(user);
    const online = this.getOnlineMap();
    this.broadcastToUsers([user.userId], { type: 'profile_updated', profile }, online);
    await this.pushFriendsUpdate([user.userId, ...user.friendIds], online);

    return {
      ...claimResult,
      status: 200,
      profile,
    };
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

  private async recordAdminAudit(
    adminHandle: string,
    action: string,
    target?: string,
    detail?: string
  ): Promise<void> {
    const entry: AdminAuditEntry = {
      id: crypto.randomUUID(),
      ts: Date.now(),
      adminHandle,
      action: sanitizeText(action, 60) || 'action',
      ...(target ? { target: sanitizeText(target, 80) } : {}),
      ...(detail ? { detail: sanitizeText(detail, 240) } : {}),
    };
    const list = (await this.ctx.storage.get<AdminAuditEntry[]>('admin_audit')) ?? [];
    await this.ctx.storage.put('admin_audit', [entry, ...list].slice(0, MAX_AUDIT_ENTRIES));
  }

  async adminGetAuditLog(
    authToken: string,
    limit = 100
  ): Promise<{ ok: boolean; status: number; entries?: AdminAuditEntry[]; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;
    const clamped = Math.max(10, Math.min(MAX_AUDIT_ENTRIES, Math.round(limit || 100)));
    const list = (await this.ctx.storage.get<AdminAuditEntry[]>('admin_audit')) ?? [];
    return { ok: true, status: 200, entries: list.slice(0, clamped) };
  }

  async adminGetSiteConfig(
    authToken: string
  ): Promise<{ ok: boolean; status: number; config?: SiteConfig; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;
    const config = await this.getPublicSiteConfig();
    return { ok: true, status: 200, config };
  }

  async adminUpdateSiteConfig(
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
  ): Promise<{ ok: boolean; status: number; config?: SiteConfig; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const current = await this.getPublicSiteConfig();
    const validTones = new Set<SiteBannerTone>(['info', 'warning', 'success', 'danger']);

    const nextTone =
      patch.banner?.tone && validTones.has(patch.banner.tone)
        ? patch.banner.tone
        : current.banner.tone;

    const googleClientId = patch.googleClientId ?? current.googleClientId ?? '';
    if (typeof googleClientId !== 'string' || (googleClientId !== '' &&
        !/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(googleClientId))) {
      return { ok: false, status: 400, error: 'Google web istemci kimliği geçersiz.' };
    }
    const next: SiteConfig = {
      googleClientId,
      siteName:
        patch.siteName !== undefined
          ? sanitizeText(patch.siteName, 40) || 'CloudChess'
          : current.siteName,
      heroTitle:
        patch.heroTitle !== undefined
          ? sanitizeText(patch.heroTitle, 60) || 'CloudChess'
          : current.heroTitle,
      heroSubtitle:
        patch.heroSubtitle !== undefined
          ? sanitizeText(patch.heroSubtitle, 160)
          : current.heroSubtitle,
      banner: {
        enabled:
          patch.banner?.enabled !== undefined ? Boolean(patch.banner.enabled) : current.banner.enabled,
        text:
          patch.banner?.text !== undefined ? sanitizeText(patch.banner.text, 240) : current.banner.text,
        tone: nextTone,
      },
      maintenance: {
        enabled:
          patch.maintenance?.enabled !== undefined
            ? Boolean(patch.maintenance.enabled)
            : current.maintenance.enabled,
        message:
          patch.maintenance?.message !== undefined
            ? sanitizeText(patch.maintenance.message, 200) || current.maintenance.message
            : current.maintenance.message,
        disableRegistration:
          patch.maintenance?.disableRegistration !== undefined
            ? Boolean(patch.maintenance.disableRegistration)
            : current.maintenance.disableRegistration,
        disableRoomCreation:
          patch.maintenance?.disableRoomCreation !== undefined
            ? Boolean(patch.maintenance.disableRoomCreation)
            : current.maintenance.disableRoomCreation,
        disableMatchmaking:
          patch.maintenance?.disableMatchmaking !== undefined
            ? Boolean(patch.maintenance.disableMatchmaking)
            : current.maintenance.disableMatchmaking,
        disableGuestPlay:
          patch.maintenance?.disableGuestPlay !== undefined
            ? Boolean(patch.maintenance.disableGuestPlay)
            : current.maintenance.disableGuestPlay,
        disableChat:
          patch.maintenance?.disableChat !== undefined
            ? Boolean(patch.maintenance.disableChat)
            : current.maintenance.disableChat,
      },
      defaultTimeControl: patch.defaultTimeControl
        ? normalizeTimeControl(patch.defaultTimeControl).timeControl
        : current.defaultTimeControl,
      maxOpenRoomsPerUser:
        patch.maxOpenRoomsPerUser !== undefined
          ? Math.max(1, Math.min(10, Math.round(Number(patch.maxOpenRoomsPerUser) || 3)))
          : current.maxOpenRoomsPerUser,
      updatedAt: Date.now(),
      updatedBy: auth.user.handle,
    };

    this.siteConfigCache = next;
    await this.ctx.storage.put('site_config', next);
    this.broadcastAll({ type: 'site_config', config: next });
    await this.recordAdminAudit(
      auth.user.handle,
      'site_config_update',
      next.siteName,
      `bakım=${next.maintenance.enabled ? 'açık' : 'kapalı'}, duyuru=${next.banner.enabled ? 'açık' : 'kapalı'}`
    );

    return { ok: true, status: 200, config: next };
  }

  private readonly hubSince = Date.now();
  private disconnects = 0;
  private paint = { mobile: { total: 0, count: 0 }, desktop: { total: 0, count: 0 } };

  // Internal RPC from RecoveryVault. Explicit allowlist excludes all login data.
  async progressPage(cursor?: string) {
    const rows = await this.ctx.storage.list<StoredUser>({
      prefix: 'u:', limit: 32, ...(cursor ? { startAfter: cursor } : {}),
    });
    const players = Array.from(rows.values(), ({userId, rating, stats, ratingHistory, career}) =>
      ({userId, rating, stats, ratingHistory, career}));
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
        const {rating, stats, ratingHistory, career} = saved.progress;
        const restored = {...user, rating, stats, ratingHistory, career};
        if (career) this.ctx.storage.sql.exec('INSERT OR REPLACE INTO season_scores VALUES (?, ?, ?)', user.userId, career.season, career.points);
        else this.ctx.storage.sql.exec('DELETE FROM season_scores WHERE user_id = ?', user.userId);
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

  async adminGetStats(
    authToken: string
  ): Promise<{ ok: boolean; status: number; stats?: AdminDashboardStats; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    // Tüm kullanıcıları taramak pahalı: yoğun admin paneli yenilemelerine 10 sn önbellek
    if (this.adminStatsCache && Date.now() - this.adminStatsCache.ts < 10_000) {
      return { ok: true, status: 200, stats: this.adminStatsCache.stats };
    }

    const now = Date.now();
    const online = this.getOnlineMap();
    const userStats = this.hubIndex.getUserStats(now);

    const openRooms = await this.getPrunedOpenRooms();
    const activeCodes = new Set<string>(openRooms.map((r) => r.roomCode));
    for (const entry of online.values()) {
      if (entry.activeRoomCode) activeCodes.add(entry.activeRoomCode);
    }

    const { queue } = await this.getPrunedQueue();
    const reports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    const openReportsCount = reports.filter((r) => r.status === 'open').length;
    const siteCfg = await this.getPublicSiteConfig();

    const stats: AdminDashboardStats = {
        totalUsers: userStats.totalUsers,
        onlineUsers: online.size,
        activeRoomsCount: activeCodes.size,
        openRoomsCount: openRooms.length,
        queueCount: queue.length,
        openReportsCount,
        totalReportsCount: reports.length,
        bannedUsersCount: userStats.bannedUsersCount,
        mutedUsersCount: userStats.mutedUsersCount,
        modUsersCount: userStats.modUsersCount,
        totalGamesRecorded: Math.floor(userStats.totalGamesRecorded / 2),
        activeSessionsEstimate: userStats.activeSessionsEstimate,
        maintenanceActive:
          siteCfg.maintenance.enabled ||
          siteCfg.maintenance.disableRegistration ||
          siteCfg.maintenance.disableRoomCreation ||
          siteCfg.maintenance.disableMatchmaking ||
          siteCfg.maintenance.disableGuestPlay ||
          siteCfg.maintenance.disableChat,
    };
    this.adminStatsCache = { ts: Date.now(), stats };
    return { ok: true, status: 200, stats };
  }

  // --- Şikayet Yönetimi ---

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
    if (!['open', 'resolved', 'dismissed'].includes(nextStatus)) {
      return { ok: false, status: 400, error: 'Geçersiz inceleme durumu.' };
    }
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
    await this.recordAdminAudit(caller.handle, `report_${nextStatus}`, updated.targetHandle, updated.id);

    return { ok: true, status: 200, report: updated };
  }

  async adminDeleteReport(
    authToken: string,
    reportId: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const reports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    const target = reports.find((r) => r.id === reportId);
    if (!target) return { ok: false, status: 404, error: 'Şikayet bulunamadı.' };
    await this.ctx.storage.put(
      'reports',
      reports.filter((r) => r.id !== reportId)
    );
    await this.recordAdminAudit(auth.user.handle, 'report_delete', target.targetHandle, reportId);
    return { ok: true, status: 200 };
  }

  async adminBulkUpdateReports(
    authToken: string,
    nextStatus: ReportStatus,
    onlyOpen = true
  ): Promise<{ ok: boolean; status: number; updatedCount?: number; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;
    if (!['open', 'resolved', 'dismissed'].includes(nextStatus)) {
      return { ok: false, status: 400, error: 'Geçersiz inceleme durumu.' };
    }

    const reports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    let updatedCount = 0;
    const now = Date.now();
    const next = reports.map((r) => {
      if (onlyOpen && r.status !== 'open') return r;
      if (r.status === nextStatus) return r;
      updatedCount++;
      return {
        ...r,
        status: nextStatus,
        resolvedAt: nextStatus === 'open' ? undefined : now,
        resolvedBy: nextStatus === 'open' ? undefined : auth.user.handle,
      };
    });
    await this.ctx.storage.put('reports', next);
    await this.recordAdminAudit(
      auth.user.handle,
      'report_bulk_update',
      nextStatus,
      `${updatedCount} şikayet`
    );
    return { ok: true, status: 200, updatedCount };
  }

  // --- Kullanıcı Yönetimi ---

  async adminSearchUsers(
    authToken: string,
    queryRaw: string,
    filter = 'all',
    page = 1
  ): Promise<{
    ok: boolean;
    status: number;
    total?: number;
    pages?: number;
    page?: number;
    users?: Array<UserProfile & { online: boolean; activeRoomCode?: string }>;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const q = queryRaw.trim().toLowerCase();
    const online = this.getOnlineMap();
    const { ids, ...pagination } = this.hubIndex.searchUserIds(q, filter, page);
    const loaded = await Promise.all(ids.map(uid => this.getUser(uid)));
    const list: Array<UserProfile & { online: boolean; activeRoomCode?: string }> = [];
    for (const user of loaded) {
      if (!user) continue;
      const live = online.get(user.userId);
      list.push({
        ...toProfile(user),
        online: Boolean(live && live.sockets.length > 0),
        activeRoomCode: live?.activeRoomCode,
      });
    }

    return { ok: true, status: 200, users: list, ...pagination };
  }

  async adminGetUserDetail(
    authToken: string,
    targetUserId: string
  ): Promise<{ ok: boolean; status: number; detail?: AdminUserDetail; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const target = await this.getUser(targetUserId);
    if (!target) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

    const online = this.getOnlineMap();
    const live = online.get(target.userId);
    const now = Date.now();
    const validSessions = this.hubIndex.countValidSessionsByUser(target.userId, now);
    const recentGames =
      (await this.ctx.storage.get<CloudGameRecord[]>(`games:${target.userId}`)) ?? [];
    const allReports = (await this.ctx.storage.get<ModerationReport[]>('reports')) ?? [];
    const targetHandleLower = target.handle.toLowerCase();
    const reportsAgainst = allReports.filter(
      (r) =>
        r.targetUserId === target.userId || r.targetHandle.toLowerCase() === targetHandleLower
    );

    return {
      ok: true,
      status: 200,
      detail: {
        profile: toProfile(target),
        online: Boolean(live && live.sockets.length > 0),
        activeRoomCode: live?.activeRoomCode,
        friendsCount: target.friendIds.length,
        blockedCount: target.blockedUserIds.length,
        activeSessions: validSessions,
        loginMethod: (await this.ctx.storage.get<string>('method:' + target.userId))?.split(':')[0] || 'legacy',
        recentGames: recentGames.slice(0, 20),
        reportsAgainst: reportsAgainst.slice(0, 25),
      },
    };
  }

  async adminCreateUser(
    authToken: string,
    opts: {
      username: string;
      title?: PlayerTitle | null;
      rating?: number;
      role?: 'user' | 'mod';
    }
  ): Promise<{
    ok: boolean;
    status: number;
    profile?: UserProfile;
    accountCode?: string;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const allowedTitles = new Set<PlayerTitle>(PLAYER_TITLES);
    const title = opts.title && allowedTitles.has(opts.title) ? opts.title : undefined;
    const role: UserRole = opts.role === 'mod' ? 'mod' : 'user';
    const cleanName = sanitizeRegisteredUsername(opts.username || 'Oyuncu', {
      allowReserved: true,
    });
    const accountCode = await this.generateUniqueAccountCode();
    const tag = await this.generateUniqueTag(cleanName);
    const handle = `${cleanName}#${tag}`;
    const userId = crypto.randomUUID();
    const now = Date.now();

    const baseRating = Number.isFinite(Number(opts.rating))
      ? Math.max(100, Math.min(3500, Math.round(Number(opts.rating))))
      : DEFAULT_RATING.rating;

    const user: StoredUser = {
      userId,
      username: cleanName,
      tag,
      handle,
      accountCode,
      sessionHashes: [],
      blockedUserIds: [],
      title,
      role,
      rating: { ...DEFAULT_RATING, rating: baseRating },
      ratingHistory: [{ ts: now, rating: baseRating, delta: 0 }],
      createdAt: now,
      stats: { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
      friendIds: [],
      incomingRequests: [],
      outgoingRequestUserIds: [],
    };

    await this.saveUser(user);
    await this.ctx.storage.put(`idx:code:${accountCode}`, userId);
    await this.ctx.storage.put(`idx:handle:${handle.toLowerCase()}`, userId);
    await this.addUsernameIndex(cleanName, userId);

    await this.recordAdminAudit(
      auth.user.handle,
      'user_create',
      handle,
      `rol=${role}, elo=${baseRating}${title ? `, unvan=${title}` : ''}`
    );

    return {
      ok: true,
      status: 200,
      profile: toProfile(user),
      accountCode,
    };
  }

  async adminEditUser(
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
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const target = await this.getUser(targetUserId);
    if (!target) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

    const targetIsAdmin =
      target.role === 'admin' || isAdminAccountCode(target.accountCode, this.env);

    if (patch.title != null && !PLAYER_TITLES.includes(patch.title)) {
      return { ok: false, status: 400, error: 'Geçersiz unvan.' };
    }
    if (patch.role !== undefined) {
      if ((patch.role as string) === 'admin') {
        return {
          ok: false,
          status: 400,
          error: 'Yönetici yetkisi yalnızca ADMIN_ACCOUNT_CODES gizli anahtarıyla atanır.',
        };
      }
      if (targetIsAdmin) {
        return { ok: false, status: 400, error: 'Admin hesabının rolü değiştirilemez.' };
      }
      if (patch.role !== 'mod' && patch.role !== 'user') {
        return { ok: false, status: 400, error: 'Geçersiz rol.' };
      }
      target.role = patch.role;
    }

    const changes: string[] = [];
    if (patch.role) changes.push('rol=' + patch.role);
    const oldRating = target.rating.rating;

    if (patch.username !== undefined) {
      const nextName = sanitizeRegisteredUsername(patch.username, { allowReserved: true });
      if (nextName !== target.username) {
        const oldName = target.username;
        const oldHandleKey = `idx:handle:${target.handle.toLowerCase()}`;
        const candidateKey = `idx:handle:${nextName.toLowerCase()}#${target.tag}`;
        const candidateOwner = await this.ctx.storage.get<string>(candidateKey);
        const nextTag =
          !candidateOwner || candidateOwner === target.userId
            ? target.tag
            : await this.generateUniqueTag(nextName);
        await this.ctx.storage.delete(oldHandleKey);
        await this.removeUsernameIndex(oldName, target.userId);
        target.username = nextName;
        target.tag = nextTag;
        target.handle = `${nextName}#${nextTag}`;
        await this.ctx.storage.put(`idx:handle:${target.handle.toLowerCase()}`, target.userId);
        await this.addUsernameIndex(nextName, target.userId);
        changes.push(`ad->${target.handle}`);
      }
    }

    if (patch.title !== undefined) {
      const allowedTitles = new Set<PlayerTitle>(PLAYER_TITLES);
      target.title = patch.title && allowedTitles.has(patch.title) ? patch.title : undefined;
      changes.push(`unvan=${target.title || 'yok'}`);
    }

    if (patch.resetRating) {
      target.rating = { ...DEFAULT_RATING };
      changes.push('elo_sifirlandi');
    } else {
      if (patch.rating !== undefined && Number.isFinite(Number(patch.rating))) {
        target.rating.rating = Math.max(100, Math.min(3500, Math.round(Number(patch.rating))));
        changes.push(`elo=${target.rating.rating}`);
      }
      if (patch.rd !== undefined && Number.isFinite(Number(patch.rd))) {
        target.rating.rd = Math.max(30, Math.min(350, Math.round(Number(patch.rd))));
        changes.push(`rd=${target.rating.rd}`);
      }
      if (patch.volatility !== undefined && Number.isFinite(Number(patch.volatility))) {
        target.rating.volatility = Math.max(0.01, Math.min(0.2, Number(patch.volatility)));
      }
    }

    if (patch.resetStats) {
      target.stats = { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 };
      changes.push('istatistik_sifirlandi');
    } else if (patch.stats) {
      const clampInt = (v: unknown, fallback: number) =>
        v !== undefined && Number.isFinite(Number(v))
          ? Math.max(0, Math.min(1_000_000, Math.round(Number(v))))
          : fallback;
      const wins = clampInt(patch.stats.wins, target.stats.wins);
      const draws = clampInt(patch.stats.draws, target.stats.draws);
      const losses = clampInt(patch.stats.losses, target.stats.losses);
      const sumGames = wins + draws + losses;
      const gamesPlayed =
        patch.stats.gamesPlayed !== undefined
          ? Math.max(sumGames, clampInt(patch.stats.gamesPlayed, target.stats.gamesPlayed))
          : sumGames;
      target.stats = { wins, draws, losses, gamesPlayed };
      changes.push(`istatistik=${wins}/${draws}/${losses}`);
    }

    if (oldRating !== target.rating.rating) {
      target.ratingHistory = [...(target.ratingHistory || []), {
        ts: Date.now(), rating: target.rating.rating, delta: target.rating.rating - oldRating,
      }].slice(-MAX_RATING_HISTORY);
    }

    if (patch.clearGames) {
      await this.ctx.storage.delete(`games:${target.userId}`);
      changes.push('mac_gecmisi_temizlendi');
    }

    await this.saveUser(target);
    const prof = toProfile(target);
    const online = this.getOnlineMap();
    this.broadcastToUsers([target.userId], { type: 'profile_updated', profile: prof }, online);
    await this.pushFriendsUpdate([target.userId, ...target.friendIds], online);
    await this.recordAdminAudit(
      auth.user.handle,
      'user_edit',
      target.handle,
      changes.join(', ') || 'güncelleme'
    );

    return { ok: true, status: 200, profile: prof };
  }

  private async purgeDeletedUser(target: StoredUser): Promise<void> {
    const online = this.getOnlineMap();
    const entry = online.get(target.userId);
    if (entry) {
      for (const ws of entry.sockets) {
        this.sendWs(ws, {
          type: 'kicked',
          reason: 'Hesabınız yönetici tarafından silindi.',
          revoked: true,
        });
        try {
          ws.close(4001, 'Account deleted');
        } catch {
          // ignore
        }
      }
      if (entry.activeRoomCode) {
        try {
          const roomStub = this.env.CHESS_ROOM.get(
            this.env.CHESS_ROOM.idFromName(entry.activeRoomCode)
          );
          await roomStub.kickUser(target.userId, 'Hesabınız yönetici tarafından silindi.');
        } catch {
          // ignore
        }
      }
    }

    const rawQueue = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
    const nextQueue = rawQueue.filter((q) => q.userId !== target.userId);
    if (nextQueue.length !== rawQueue.length) {
      await this.ctx.storage.put('match_queue', nextQueue);
    }

    this.hubIndex.deleteSessionsByUser(target.userId);
    for (const h of target.sessionHashes) {
      this.hubIndex.deleteSession(h);
    }
    if (target.authToken) {
      await this.ctx.storage.delete(`idx:token:${target.authToken}`);
    }
    if (target.lichessId) {
      await this.ctx.storage.delete(`idx:lichess:${target.lichessId}`);
    }
    const lichessSessList =
      (await this.ctx.storage.get<string[]>(`lichess_sess_list:${target.userId}`)) ?? [];
    for (const gid of lichessSessList) {
      await this.ctx.storage.delete(`lichess_sess:${target.userId}:${gid}`);
      await this.ctx.storage.delete(`lichess_claimed:${target.userId}:${gid}`);
    }
    await this.ctx.storage.delete(`lichess_sess_list:${target.userId}`);
    const identity = await this.ctx.storage.get<string>('method:' + target.userId);
    if (identity) await this.ctx.storage.delete(['identity:' + identity, 'method:' + target.userId]);
    await this.ctx.storage.delete(`idx:code:${target.accountCode}`);
    await this.ctx.storage.delete(`idx:handle:${target.handle.toLowerCase()}`);
    await this.removeUsernameIndex(target.username, target.userId);
    await this.ctx.storage.delete(`games:${target.userId}`);
    await this.ctx.storage.delete(`u:${target.userId}`);
    this.ctx.storage.sql.exec('DELETE FROM season_scores WHERE user_id = ?', target.userId);
    this.hubIndex.deleteUser(target.userId);
    this.adminStatsCache = null;
    this.userCache.delete(target.userId);

    const relatedIds = new Set([
      ...target.friendIds,
      ...target.outgoingRequestUserIds,
      ...target.incomingRequests.map((r) => r.fromUserId),
    ]);
    for (const fid of relatedIds) {
      const friend = await this.getUser(fid);
      if (!friend) continue;
      const before =
        friend.friendIds.length +
        friend.outgoingRequestUserIds.length +
        friend.incomingRequests.length;
      friend.friendIds = friend.friendIds.filter((id) => id !== target.userId);
      friend.outgoingRequestUserIds = friend.outgoingRequestUserIds.filter(
        (id) => id !== target.userId
      );
      friend.incomingRequests = friend.incomingRequests.filter(
        (r) => r.fromUserId !== target.userId
      );
      const after =
        friend.friendIds.length +
        friend.outgoingRequestUserIds.length +
        friend.incomingRequests.length;
      if (after !== before) {
        await this.saveUser(friend);
        await this.pushFriendsUpdate([friend.userId], online);
      }
    }
  }

  async adminModerateUser(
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
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    if (!['mute','unmute','ban','unban','set_title','revoke_sessions','delete_account'].includes(opts.action) ||
        (opts.title != null && !PLAYER_TITLES.includes(opts.title)) ||
        (opts.durationMinutes !== undefined && (!Number.isFinite(opts.durationMinutes) || opts.durationMinutes < 0)) ||
        (opts.reason !== undefined && typeof opts.reason !== 'string')) {
      return { ok: false, status: 400, error: 'Geçersiz moderasyon işlemi.' };
    }
    const target = await this.getUser(opts.targetUserId);
    if (!target) return { ok: false, status: 404, error: 'Hedef kullanıcı bulunamadı.' };

    const targetIsAdmin =
      target.role === 'admin' || isAdminAccountCode(target.accountCode, this.env);

    if (
      (opts.action === 'ban' ||
        opts.action === 'mute' ||
        opts.action === 'revoke_sessions' ||
        opts.action === 'delete_account') &&
      targetIsAdmin
    ) {
      return {
        ok: false,
        status: 400,
        error: 'Admin hesabı susturulamaz, yasaklanamaz veya silinemez.',
      };
    }

    const now = Date.now();
    const online = this.getOnlineMap();

    if (opts.action === 'delete_account') {
      const targetHandle = target.handle;
      await this.purgeDeletedUser(target);
      await this.recordAdminAudit(
        auth.user.handle,
        'user_delete',
        targetHandle,
        opts.reason ? sanitizeText(opts.reason, 120) : 'Hesap silindi'
      );
      return { ok: true, status: 200 };
    }

    if (opts.action === 'revoke_sessions') {
      this.hubIndex.deleteSessionsByUser(target.userId);
      for (const h of target.sessionHashes) {
        this.hubIndex.deleteSession(h);
      }
      if (target.authToken) {
        await this.ctx.storage.delete(`idx:token:${target.authToken}`);
        target.authToken = undefined;
      }
      target.sessionHashes = [];
      const entry = online.get(target.userId);
      if (entry) {
        for (const ws of entry.sockets) {
          this.sendWs(ws, {
            type: 'kicked',
            reason: 'Oturumlarınız yönetici tarafından sonlandırıldı.',
            revoked: true,
          });
          try {
            ws.close(4001, 'Admin revoked sessions');
          } catch {
            // ignore
          }
        }
      }
      await this.saveUser(target);
      await this.recordAdminAudit(auth.user.handle, 'user_revoke_sessions', target.handle);
      return { ok: true, status: 200, profile: toProfile(target) };
    }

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

      const rawQueue = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
      const nextQueue = rawQueue.filter((q) => q.userId !== target.userId);
      if (nextQueue.length !== rawQueue.length) {
        await this.ctx.storage.put('match_queue', nextQueue);
      }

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
      const allowedTitles = new Set<PlayerTitle>(PLAYER_TITLES);
      target.title = opts.title && allowedTitles.has(opts.title) ? opts.title : undefined;
    }

    await this.saveUser(target);
    const prof = toProfile(target);
    this.broadcastToUsers([target.userId], { type: 'profile_updated', profile: prof }, online);
    await this.pushFriendsUpdate([target.userId, ...target.friendIds], online);
    const until = opts.action === 'mute' ? target.mutedUntil : target.bannedUntil;
    const duration = until ? Math.round((until - now) / 60000) + ' dk' : 'Süresiz';
    await this.recordAdminAudit(
      auth.user.handle,
      `user_${opts.action}`,
      target.handle,
      opts.action === 'mute' || opts.action === 'ban'
        ? (duration + ' ' + sanitizeText(opts.reason || '', 120)).trim()
        : opts.title ?? undefined
    );

    return { ok: true, status: 200, profile: prof };
  }

  // --- Oda, Kuyruk & Genel Duyuru Kontrolü ---

  async adminGetLiveRooms(authToken: string, lookup = ''): Promise<{
    ok: boolean;
    status: number;
    rooms?: AdminLiveRoomItem[];
    error?: string;
  }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const code = lookup.trim().toUpperCase();
    if (code) {
      if (!/^[A-Z0-9]{4,12}$/.test(code)) return { ok: false, status: 400, error: 'Oda kodu geçersiz.' };
      const stub = this.env.CHESS_ROOM.get(this.env.CHESS_ROOM.idFromName(code));
      const room = await stub.getRoomSummary();
      return { ok: true, status: 200, rooms: room ? [room] : [] };
    }
    const codes = new Set<string>();
    const open = await this.getPrunedOpenRooms();
    for (const r of open) codes.add(r.roomCode);

    const online = this.getOnlineMap();
    for (const entry of online.values()) {
      if (entry.activeRoomCode) codes.add(entry.activeRoomCode);
    }

    const rooms: AdminLiveRoomItem[] = [];

    for (const code of Array.from(codes).slice(0, 60)) {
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

  async adminRoomAction(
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
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const roomCode = roomCodeRaw.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,12}$/.test(roomCode)) {
      return { ok: false, status: 400, error: 'Geçersiz oda kodu.' };
    }

    if ((opts.action === 'force_result' && !['1-0','0-1','1/2-1/2','*'].includes(opts.result || '')) ||
        (['kick_player', 'adjust_clock'].includes(opts.action) && opts.side !== 'w' && opts.side !== 'b')) {
      return { ok: false, status: 400, error: 'Sonuç veya taraf geçersiz.' };
    }
    if (opts.action === 'delete_listing') {
      await this.removeRoomListing(roomCode);
      await this.recordAdminAudit(auth.user.handle, 'room_delete_listing', roomCode);
      return { ok: true, status: 200 };
    }

    const stub = this.env.CHESS_ROOM.get(this.env.CHESS_ROOM.idFromName(roomCode));
    const res = await stub.adminControlRoom({
      adminHandle: auth.user.handle,
      adminTitle: auth.user.title,
      action: opts.action,
      result: opts.result,
      reason: opts.reason,
      message: opts.message,
      side: opts.side,
      deltaSeconds: opts.deltaSeconds,
    });

    if (!res.ok) {
      return { ok: false, status: 400, error: res.error || 'Oda işlemi uygulanamadı.' };
    }

    if (opts.action === 'abort' || opts.action === 'force_result') {
      await this.removeRoomListing(roomCode);
    }

    await this.recordAdminAudit(
      auth.user.handle,
      `room_${opts.action}`,
      roomCode,
      opts.message || opts.result || opts.reason || [opts.side, opts.deltaSeconds].filter(Boolean).join(' ')
    );

    return { ok: true, status: 200 };
  }

  async adminClearQueue(
    authToken: string
  ): Promise<{ ok: boolean; status: number; clearedCount?: number; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const raw = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
    await this.ctx.storage.put('match_queue', []);
    const online = this.getOnlineMap();
    if (raw.length > 0) {
      this.broadcastToUsers(
        raw.map((q) => q.userId),
        { type: 'queue_status', activeKey: null, searchRange: null },
        online
      );
    }
    this.broadcastAll({ type: 'queue_counts', counts: {} });
    await this.recordAdminAudit(
      auth.user.handle,
      'queue_clear',
      undefined,
      `${raw.length} bekleyen çıkarıldı`
    );

    return { ok: true, status: 200, clearedCount: raw.length };
  }

  async adminPurgeOpenRooms(
    authToken: string
  ): Promise<{ ok: boolean; status: number; purgedCount?: number; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const map = await this.getOpenRoomsMap();
    let purgedCount = 0;
    const kept: Record<string, OpenRoomListing> = {};
    for (const [code, item] of Object.entries(map)) {
      if (item.status === 'waiting') purgedCount++;
      else kept[code] = item;
    }
    this.openRoomsCache = kept;
    await this.ctx.storage.put('open_rooms', kept);
    this.broadcastAll({ type: 'open_rooms', rooms: await this.getPrunedOpenRooms() });
    await this.recordAdminAudit(
      auth.user.handle,
      'open_rooms_purge',
      undefined,
      `${purgedCount} bekleyen oda listeden temizlendi`
    );

    return { ok: true, status: 200, purgedCount };
  }

  async adminBroadcastNotice(
    authToken: string,
    textRaw: string,
    tone: SiteBannerTone = 'info'
  ): Promise<{ ok: boolean; status: number; deliveredCount?: number; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const text = sanitizeText(textRaw || '', 240);
    if (!text) return { ok: false, status: 400, error: 'Duyuru metni boş olamaz.' };

    const validTones = new Set<SiteBannerTone>(['info', 'warning', 'success', 'danger']);
    const safeTone: SiteBannerTone = validTones.has(tone) ? tone : 'info';
    const payload = JSON.stringify({
      type: 'admin_notice',
      id: crypto.randomUUID(),
      text,
      tone: safeTone,
      from: auth.user.handle,
      ts: Date.now(),
    } satisfies HubServerMessage);

    let deliveredCount = 0;
    for (const ws of this.ctx.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() as HubSessionMeta;
        if (!meta?.authenticated || !meta.userId) continue;
        ws.send(payload);
        deliveredCount++;
      } catch {
        // ignore
      }
    }

    await this.recordAdminAudit(
      auth.user.handle,
      'admin_broadcast',
      safeTone,
      `${text.slice(0, 120)} (${deliveredCount} bağlantı)`
    );

    return { ok: true, status: 200, deliveredCount };
  }

  // --- Top 50 Lider Tablosu ---

  async equipFrame(token: string, id: string, buy: boolean) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const auth = await this.requireUser(token);
      if (!auth.ok) return { ok: false, status: 401 };
      if (auth.user.career?.frame === id) return { ok: true, status: 200, career: auth.user.career };
      const career = equip(auth.user.career, id, buy);
      if (!career) return { ok: false, status: 400 };
      auth.user.career = career;
      await this.saveUser(auth.user);
      this.broadcastToUsers([auth.user.userId], { type: 'profile_updated', profile: toProfile(auth.user) });
      return { ok: true, status: 200, career };
    });
  }

  async seasonLeaders() {
    const season = new Date().toISOString().slice(0, 7);
    const entries = this.ctx.storage.sql.exec(`SELECT u.handle, s.points FROM season_scores s
      JOIN users_index u ON s.user_id = u.user_id
      WHERE s.season = ? AND (u.banned = 0 OR u.banned_until <= ?)
      ORDER BY s.points DESC, u.handle_lower LIMIT 10`, season, Date.now()).toArray();
    return { season, entries };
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

  private async getTournamentsList(): Promise<StoredTournament[]> {
    return (await this.ctx.storage.get<StoredTournament[]>('tournaments')) ?? [];
  }

  private async saveTournamentsList(list: StoredTournament[]): Promise<void> {
    if (list.length > MAX_TOURNAMENTS) {
      const active = list.filter((t) => t.status === 'running' || t.status === 'upcoming');
      const done = list
        .filter((t) => t.status === 'finished' || t.status === 'cancelled')
        .sort((a, b) => b.endsAt - a.endsAt);
      const keepDone = Math.max(0, MAX_TOURNAMENTS - active.length);
      list = [...active, ...done.slice(0, keepDone)];
    }
    list.sort((a, b) => {
      const order = (s: TournamentStatus) =>
        s === 'running' ? 0 : s === 'upcoming' ? 1 : s === 'finished' ? 2 : 3;
      const diff = order(a.status) - order(b.status);
      if (diff !== 0) return diff;
      if (a.status === 'upcoming') return a.startsAt - b.startsAt;
      return b.createdAt - a.createdAt;
    });
    await this.ctx.storage.put('tournaments', list);
  }

  private toTournamentSummary(t: StoredTournament): TournamentSummary {
    const activeCount = Object.values(t.players).filter((p) => !p.withdrawn).length;
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      createdByUserId: t.createdByUserId,
      createdByHandle: t.createdByHandle,
      timeControl: t.timeControl,
      timeKey: t.timeKey,
      rated: t.rated,
      status: t.status,
      format: t.format ?? 'arena',
      totalRounds: t.totalRounds,
      currentRound: t.currentRound,
      roundStartedAt: t.roundStartedAt,
      clubId: t.clubId,
      startsAt: t.startsAt,
      endsAt: t.endsAt,
      durationMinutes: t.durationMinutes,
      maxPlayers: t.maxPlayers,
      playerCount: activeCount,
      isPrivate: Boolean(t.passwordHash),
      winnerHandle: t.winnerHandle,
      createdAt: t.createdAt,
    };
  }

  private sortTournamentPlayers(
    playersMap: Record<string, TournamentPlayer>,
    format?: TournamentFormat
  ): TournamentPlayer[] {
    return Object.values(playersMap).sort(
      (a, b) =>
        Number(Boolean(a.withdrawn)) - Number(Boolean(b.withdrawn)) ||
        b.score - a.score ||
        (format === 'swiss' ? (b.buchholz ?? 0) - (a.buchholz ?? 0) : 0) ||
        b.wins - a.wins ||
        b.rating - a.rating ||
        a.joinedAt - b.joinedAt
    );
  }

  private toTournamentDetail(t: StoredTournament, viewerUserId?: string): TournamentDetail {
    const players = this.sortTournamentPlayers(t.players, t.format);
    const activeGames = t.pairings.filter((p) => p.status === 'playing');
    const recentGames = t.pairings
      .filter((p) => p.status === 'finished')
      .slice(-25)
      .reverse();
    const me = viewerUserId ? t.players[viewerUserId] : undefined;
    return {
      ...this.toTournamentSummary(t),
      players,
      activeGames,
      recentGames,
      isJoined: Boolean(me && !me.withdrawn),
      myActiveRoomCode: me?.activeRoomCode,
    };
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

  private async tickTournaments(): Promise<StoredTournament[]> {
    const tournaments = await this.getTournamentsList();
    if (tournaments.length === 0) return tournaments;

    const now = Date.now();
    const online = this.getOnlineMap();
    let changed = false;

    for (const t of tournaments) {
      if (t.status === 'upcoming' && now >= t.startsAt) {
        t.status = 'running';
        t.endsAt = t.startsAt + t.durationMinutes * 60_000;
        changed = true;
      }

      if (t.status === 'running' && t.format !== 'swiss' && now >= t.endsAt) {
        t.status = 'finished';
        const sorted = this.sortTournamentPlayers(t.players, t.format).filter((p) => !p.withdrawn);
        if (sorted.length > 0 && sorted[0].games > 0) {
          t.winnerHandle = sorted[0].handle;
        }
        for (const p of Object.values(t.players)) {
          p.activeRoomCode = undefined;
        }
        changed = true;
        continue;
      }

      if (t.status !== 'running') continue;

      const staleMs = t.timeControl.initialMs * 2 + 10 * 60_000;
      for (const pairing of t.pairings) {
        if (pairing.status === 'playing' && now - pairing.startedAt > staleMs) {
          pairing.status = 'finished';
          pairing.result = '*';
          pairing.finishedAt = now;
          const wp = t.players[pairing.whiteUserId];
          const bp = t.players[pairing.blackUserId];
          if (wp && wp.activeRoomCode === pairing.roomCode) wp.activeRoomCode = undefined;
          if (bp && bp.activeRoomCode === pairing.roomCode) bp.activeRoomCode = undefined;
          changed = true;
        }
      }

      if (t.format === 'swiss') {
        const stillPlaying = t.pairings.some((p) => p.status === 'playing');
        if (stillPlaying) continue;

        const curRound = t.currentRound ?? 0;
        const maxRounds = t.totalRounds ?? 5;
        if (curRound >= maxRounds || now >= t.endsAt) {
          t.status = 'finished';
          const sorted = this.sortTournamentPlayers(t.players, 'swiss').filter((p) => !p.withdrawn);
          if (sorted.length > 0 && sorted[0].games > 0) {
            t.winnerHandle = sorted[0].handle;
          }
          for (const p of Object.values(t.players)) p.activeRoomCode = undefined;
          changed = true;
          continue;
        }

        const activePlayers = Object.values(t.players).filter((p) => !p.withdrawn);
        if (activePlayers.length < 2) continue;

        const nextRound = curRound + 1;
        const { pairs, byePlayer } = generateSwissRound({
          players: activePlayers,
          existingPairings: t.pairings,
          round: nextRound,
        });

        t.currentRound = nextRound;
        t.roundStartedAt = now;
        if (byePlayer) {
          const bp = t.players[byePlayer.userId];
          if (bp) {
            bp.score += 1;
            bp.byes = (bp.byes ?? 0) + 1;
            bp.games += 1;
          }
        }

        for (const pair of pairs) {
          let roomCode = '';
          for (let attempt = 0; attempt < 5; attempt++) {
            const candidate = generateCode(6);
            const stub = this.env.CHESS_ROOM.get(this.env.CHESS_ROOM.idFromName(candidate));
            const res = await stub.initRoom({
              roomCode: candidate,
              timeControl: t.timeControl,
              colorPref: 'w',
              isPublic: false,
              hostName: pair.white.username,
              hostHandle: pair.white.handle,
              hostTitle: pair.white.title,
              hostRating: pair.white.rating,
              tournamentId: t.id,
              rated: t.rated,
              expectedPlayers: { w: pair.white.userId, b: pair.black.userId },
            });
            if (res.ok) {
              roomCode = candidate;
              break;
            }
          }
          if (!roomCode) continue;

          pair.white.activeRoomCode = roomCode;
          pair.black.activeRoomCode = roomCode;
          t.pairings = [
            ...t.pairings.slice(-(MAX_TOURNAMENT_PAIRINGS - 1)),
            {
              id: crypto.randomUUID(),
              roomCode,
              whiteUserId: pair.white.userId,
              whiteHandle: pair.white.handle,
              blackUserId: pair.black.userId,
              blackHandle: pair.black.handle,
              status: 'playing',
              startedAt: now,
              round: nextRound,
            },
          ];

          this.broadcastToUsers(
            [pair.white.userId, pair.black.userId],
            {
              type: 'tournament_match',
              tournamentId: t.id,
              tournamentName: `${t.name} (Tur ${nextRound})`,
              roomCode,
              timeControl: t.timeControl,
            },
            online
          );
          this.ctx.waitUntil(
            this.notifyUserPush(pair.white.userId, {
              title: `Swiss Tur ${nextRound}`,
              body: `${t.name} — Beyaz taşlarla oynuyorsun`,
              url: `/?room=${roomCode}`,
              tag: `tourn-${roomCode}`,
            }).catch(() => {})
          );
          this.ctx.waitUntil(
            this.notifyUserPush(pair.black.userId, {
              title: `Swiss Tur ${nextRound}`,
              body: `${t.name} — Siyah taşlarla oynuyorsun`,
              url: `/?room=${roomCode}`,
              tag: `tourn-${roomCode}`,
            }).catch(() => {})
          );
        }
        changed = true;
        continue;
      }

      const eligible = Object.values(t.players).filter(
        (p) =>
          !p.withdrawn &&
          !p.activeRoomCode &&
          online.has(p.userId) &&
          (!p.lastGameFinishedAt || now - p.lastGameFinishedAt >= TOURNAMENT_PAIR_COOLDOWN_MS)
      );
      if (eligible.length < 2) continue;

      eligible.sort((a, b) => b.score - a.score || b.rating - a.rating || a.joinedAt - b.joinedAt);
      const paired = new Set<string>();

      for (let i = 0; i < eligible.length; i++) {
        const p1 = eligible[i];
        if (paired.has(p1.userId)) continue;

        let pickIdx = -1;
        for (let j = i + 1; j < eligible.length; j++) {
          const cand = eligible[j];
          if (paired.has(cand.userId)) continue;
          if (p1.lastOpponentId !== cand.userId) {
            pickIdx = j;
            break;
          }
          if (pickIdx < 0) pickIdx = j;
        }
        if (pickIdx < 0) continue;

        const p2 = eligible[pickIdx];
        if (eligible.length >= 3 && p1.lastOpponentId === p2.userId && p2.lastOpponentId === p1.userId) {
          continue;
        }

        const swap = crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 1;
        const whiteP = swap ? p2 : p1;
        const blackP = swap ? p1 : p2;

        let roomCode = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateCode(6);
          const stub = this.env.CHESS_ROOM.get(this.env.CHESS_ROOM.idFromName(candidate));
          const res = await stub.initRoom({
            roomCode: candidate,
            timeControl: t.timeControl,
            colorPref: 'w',
            isPublic: false,
            hostName: whiteP.username,
            hostHandle: whiteP.handle,
            hostTitle: whiteP.title,
            hostRating: whiteP.rating,
            tournamentId: t.id,
            rated: t.rated,
            expectedPlayers: { w: whiteP.userId, b: blackP.userId },
          });
          if (res.ok) {
            roomCode = candidate;
            break;
          }
        }

        if (!roomCode) continue;

        paired.add(whiteP.userId);
        paired.add(blackP.userId);
        whiteP.activeRoomCode = roomCode;
        blackP.activeRoomCode = roomCode;

        t.pairings = [
          ...t.pairings.slice(-(MAX_TOURNAMENT_PAIRINGS - 1)),
          {
            id: crypto.randomUUID(),
            roomCode,
            whiteUserId: whiteP.userId,
            whiteHandle: whiteP.handle,
            blackUserId: blackP.userId,
            blackHandle: blackP.handle,
            status: 'playing',
            startedAt: now,
          },
        ];

        this.broadcastToUsers(
          [whiteP.userId, blackP.userId],
          {
            type: 'tournament_match',
            tournamentId: t.id,
            tournamentName: t.name,
            roomCode,
            timeControl: t.timeControl,
          },
          online
        );
        this.ctx.waitUntil(
          this.notifyUserPush(whiteP.userId, {
            title: 'Turnuva Maçı Başladı',
            body: `${t.name} — Beyaz taşlarla oynuyorsun`,
            url: `/?room=${roomCode}`,
            tag: `tourn-${roomCode}`,
          }).catch(() => {})
        );
        this.ctx.waitUntil(
          this.notifyUserPush(blackP.userId, {
            title: 'Turnuva Maçı Başladı',
            body: `${t.name} — Siyah taşlarla oynuyorsun`,
            url: `/?room=${roomCode}`,
            tag: `tourn-${roomCode}`,
          }).catch(() => {})
        );
        changed = true;
      }
    }

    if (changed) {
      await this.saveTournamentsList(tournaments);
      this.broadcastAll({
        type: 'tournaments_updated',
        tournaments: tournaments.map((t) => this.toTournamentSummary(t)),
      });
    }

    return tournaments;
  }

  private async applyTournamentGameResult(
    tournamentId: string,
    record: CloudGameRecord
  ): Promise<void> {
    const tournaments = await this.getTournamentsList();
    const t = tournaments.find((x) => x.id === tournamentId);
    if (!t) return;

    const now = Date.now();
    const pairing = t.pairings.find(
      (p) => p.roomCode === record.roomCode && p.status === 'playing'
    );
    if (pairing) {
      pairing.status = 'finished';
      pairing.result = record.result;
      pairing.finishedAt = now;
    }

    const wp = record.white.userId ? t.players[record.white.userId] : undefined;
    const bp = record.black.userId ? t.players[record.black.userId] : undefined;

    if (wp) {
      if (wp.activeRoomCode === record.roomCode) wp.activeRoomCode = undefined;
      wp.lastGameFinishedAt = now;
      if (bp) wp.lastOpponentId = bp.userId;
      const u = await this.getUser(wp.userId);
      if (u) wp.rating = u.rating.rating;
    }
    if (bp) {
      if (bp.activeRoomCode === record.roomCode) bp.activeRoomCode = undefined;
      bp.lastGameFinishedAt = now;
      if (wp) bp.lastOpponentId = wp.userId;
      const u = await this.getUser(bp.userId);
      if (u) bp.rating = u.rating.rating;
    }

    const isSwiss = t.format === 'swiss';
    if (record.result !== '*') {
      if (wp) {
        wp.games += 1;
        if (record.result === '1-0') {
          wp.score += isSwiss ? 1 : wp.streak >= 2 ? 4 : 2;
          wp.streak += 1;
          wp.wins += 1;
        } else if (record.result === '1/2-1/2') {
          wp.score += isSwiss ? 0.5 : 1;
          wp.streak = 0;
          wp.draws += 1;
        } else {
          wp.streak = 0;
          wp.losses += 1;
        }
      }
      if (bp) {
        bp.games += 1;
        if (record.result === '0-1') {
          bp.score += isSwiss ? 1 : bp.streak >= 2 ? 4 : 2;
          bp.streak += 1;
          bp.wins += 1;
        } else if (record.result === '1/2-1/2') {
          bp.score += isSwiss ? 0.5 : 1;
          bp.streak = 0;
          bp.draws += 1;
        } else {
          bp.streak = 0;
          bp.losses += 1;
        }
      }
    }

    if (isSwiss) {
      const bh = computeBuchholz(t.players, t.pairings);
      for (const [uid, val] of Object.entries(bh)) {
        if (t.players[uid]) t.players[uid].buchholz = val;
      }
    }

    await this.saveTournamentsList(tournaments);
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: tournaments.map((item) => this.toTournamentSummary(item)),
    });
    await this.scheduleHubAlarm();
  }

  async onTournamentGameAborted(tournamentId: string, roomCode: string): Promise<void> {
    const tournaments = await this.getTournamentsList();
    const t = tournaments.find((x) => x.id === tournamentId);
    if (!t) return;

    const now = Date.now();
    const pairing = t.pairings.find(
      (p) => p.roomCode === roomCode && p.status === 'playing'
    );
    if (pairing) {
      pairing.status = 'finished';
      pairing.result = '*';
      pairing.finishedAt = now;
      const wp = t.players[pairing.whiteUserId];
      const bp = t.players[pairing.blackUserId];
      if (wp) {
        if (wp.activeRoomCode === roomCode) wp.activeRoomCode = undefined;
        wp.lastGameFinishedAt = now;
      }
      if (bp) {
        if (bp.activeRoomCode === roomCode) bp.activeRoomCode = undefined;
        bp.lastGameFinishedAt = now;
      }
    } else {
      for (const p of Object.values(t.players)) {
        if (p.activeRoomCode === roomCode) {
          p.activeRoomCode = undefined;
          p.lastGameFinishedAt = now;
        }
      }
    }

    await this.saveTournamentsList(tournaments);
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: tournaments.map((item) => this.toTournamentSummary(item)),
    });
    await this.scheduleHubAlarm();
  }

  async listTournaments(): Promise<{
    ok: true;
    status: number;
    tournaments: TournamentSummary[];
  }> {
    const tournaments = await this.tickTournaments();
    return {
      ok: true,
      status: 200,
      tournaments: tournaments.map((t) => this.toTournamentSummary(t)),
    };
  }

  async getTournament(
    id: string,
    authToken?: string
  ): Promise<{
    ok: boolean;
    status: number;
    tournament?: TournamentDetail;
    error?: string;
  }> {
    let viewerUserId: string | undefined;
    if (authToken) {
      const verified = await this.requireUser(authToken);
      if (verified.ok) viewerUserId = verified.user.userId;
    }

    const tournaments = await this.tickTournaments();
    const found = tournaments.find((t) => t.id === id);
    if (!found) {
      return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
    }
    return {
      ok: true,
      status: 200,
      tournament: this.toTournamentDetail(found, viewerUserId),
    };
  }

  async createTournament(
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
  ): Promise<{
    ok: boolean;
    status: number;
    tournament?: TournamentDetail;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const siteCfg = await this.getPublicSiteConfig();
    if (
      caller.role !== 'admin' &&
      (siteCfg.maintenance.enabled || siteCfg.maintenance.disableRoomCreation)
    ) {
      return {
        ok: false,
        status: 503,
        error: siteCfg.maintenance.message || 'Turnuva oluşturma geçici olarak kapalı.',
      };
    }

    if (caller.role !== 'admin') {
      const allowed = await this.checkRateLimit(`tourn_create:${caller.userId}`, 3, 60 * 60_000);
      if (!allowed) {
        return {
          ok: false,
          status: 429,
          error: 'Saatlik turnuva oluşturma sınırına ulaştınız.',
        };
      }
    }

    const cleanName = sanitizeText(opts.name || '', 60);
    if (cleanName.length < 3) {
      return { ok: false, status: 400, error: 'Turnuva adı en az 3 karakter olmalıdır.' };
    }

    const format: TournamentFormat = opts.format === 'swiss' ? 'swiss' : 'arena';
    const totalRounds =
      format === 'swiss'
        ? Math.max(3, Math.min(7, Math.round(Number(opts.totalRounds ?? 5) || 5)))
        : undefined;
    const description = sanitizeText(opts.description || '', 200) || undefined;
    const { timeControl, timeKey } = normalizeTimeControl(opts.timeControl);
    const durationMinutes =
      format === 'swiss'
        ? 240
        : Math.max(10, Math.min(180, Math.round(Number(opts.durationMinutes ?? 30) || 30)));
    const startDelayMinutes = Math.max(
      0,
      Math.min(1440, Math.round(Number(opts.startDelayMinutes ?? 2) || 0))
    );
    const maxPlayers = Math.max(
      4,
      Math.min(128, Math.round(Number(opts.maxPlayers ?? 32) || 32))
    );
    const now = Date.now();
    const startsAt = now + startDelayMinutes * 60_000;
    const endsAt = startsAt + durationMinutes * 60_000;
    const passwordClean = (opts.password || '').trim();
    const passwordHash = passwordClean ? await sha256Hex(passwordClean) : undefined;
    const clubId = opts.clubId ? sanitizeText(opts.clubId, 24) : undefined;

    const tournament: StoredTournament = {
      id: generateCode(8),
      name: cleanName,
      description,
      createdByUserId: caller.userId,
      createdByHandle: caller.handle,
      timeControl,
      timeKey,
      rated: opts.rated !== false,
      status: startDelayMinutes === 0 ? 'running' : 'upcoming',
      format,
      totalRounds,
      currentRound: format === 'swiss' ? 0 : undefined,
      clubId,
      startsAt,
      endsAt,
      durationMinutes,
      maxPlayers,
      passwordHash,
      createdAt: now,
      players: {
        [caller.userId]: {
          userId: caller.userId,
          username: caller.username,
          handle: caller.handle,
          title: caller.title,
          rating: caller.rating.rating,
          score: 0,
          streak: 0,
          games: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          joinedAt: now,
          buchholz: 0,
          byes: 0,
        },
      },
      pairings: [],
    };

    const list = await this.getTournamentsList();
    list.unshift(tournament);
    await this.saveTournamentsList(list);
    const ticked = await this.tickTournaments();
    await this.scheduleHubAlarm();

    const latest = ticked.find((x) => x.id === tournament.id) ?? tournament;
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: ticked.map((x) => this.toTournamentSummary(x)),
    });

    return {
      ok: true,
      status: 200,
      tournament: this.toTournamentDetail(latest, caller.userId),
    };
  }

  async joinTournament(
    authToken: string,
    id: string,
    password?: string
  ): Promise<{
    ok: boolean;
    status: number;
    tournament?: TournamentDetail;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const tournaments = await this.tickTournaments();
    const t = tournaments.find((x) => x.id === id);
    if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
    if (t.status === 'finished' || t.status === 'cancelled') {
      return { ok: false, status: 400, error: 'Bu turnuvaya katılım kapanmıştır.' };
    }

    const existing = t.players[caller.userId];
    if (existing && !existing.withdrawn) {
      return {
        ok: true,
        status: 200,
        tournament: this.toTournamentDetail(t, caller.userId),
      };
    }

    if (t.passwordHash) {
      const provided = (password || '').trim();
      const providedHash = provided ? await sha256Hex(provided) : '';
      if (!timingSafeEqualStr(providedHash, t.passwordHash)) {
        return { ok: false, status: 403, error: 'Turnuva parolası hatalı.' };
      }
    }

    const activeCount = Object.values(t.players).filter((p) => !p.withdrawn).length;
    if (!existing && activeCount >= t.maxPlayers) {
      return { ok: false, status: 400, error: 'Turnuva kontenjanı dolmuştur.' };
    }

    if (existing) {
      existing.withdrawn = false;
      existing.rating = caller.rating.rating;
      existing.username = caller.username;
      existing.handle = caller.handle;
      existing.title = caller.title;
    } else {
      t.players[caller.userId] = {
        userId: caller.userId,
        username: caller.username,
        handle: caller.handle,
        title: caller.title,
        rating: caller.rating.rating,
        score: 0,
        streak: 0,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        joinedAt: Date.now(),
      };
    }

    await this.saveTournamentsList(tournaments);
    const ticked = await this.tickTournaments();
    await this.scheduleHubAlarm();
    const latest = ticked.find((x) => x.id === t.id) ?? t;
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: ticked.map((x) => this.toTournamentSummary(x)),
    });

    return {
      ok: true,
      status: 200,
      tournament: this.toTournamentDetail(latest, caller.userId),
    };
  }

  async leaveTournament(
    authToken: string,
    id: string
  ): Promise<{
    ok: boolean;
    status: number;
    tournament?: TournamentDetail;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const tournaments = await this.getTournamentsList();
    const t = tournaments.find((x) => x.id === id);
    if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };

    const p = t.players[caller.userId];
    if (p) {
      if (p.games > 0 || t.status === 'running') {
        p.withdrawn = true;
      } else {
        delete t.players[caller.userId];
      }
      await this.saveTournamentsList(tournaments);
      this.broadcastAll({
        type: 'tournaments_updated',
        tournaments: tournaments.map((x) => this.toTournamentSummary(x)),
      });
    }

    return {
      ok: true,
      status: 200,
      tournament: this.toTournamentDetail(t, caller.userId),
    };
  }

  async startTournamentNow(
    authToken: string,
    id: string
  ): Promise<{
    ok: boolean;
    status: number;
    tournament?: TournamentDetail;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const tournaments = await this.getTournamentsList();
    const t = tournaments.find((x) => x.id === id);
    if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
    if (caller.role !== 'admin' && t.createdByUserId !== caller.userId) {
      return { ok: false, status: 403, error: 'Bu turnuvayı başlatma yetkiniz yok.' };
    }
    if (t.status !== 'upcoming') {
      return { ok: false, status: 400, error: 'Turnuva yalnızca başlangıç öncesinde hemen başlatılabilir.' };
    }

    const now = Date.now();
    t.status = 'running';
    t.startsAt = now;
    t.endsAt = now + t.durationMinutes * 60_000;
    await this.saveTournamentsList(tournaments);
    const ticked = await this.tickTournaments();
    await this.scheduleHubAlarm();
    const latest = ticked.find((x) => x.id === t.id) ?? t;
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: ticked.map((x) => this.toTournamentSummary(x)),
    });

    return {
      ok: true,
      status: 200,
      tournament: this.toTournamentDetail(latest, caller.userId),
    };
  }

  async cancelTournament(
    authToken: string,
    id: string
  ): Promise<{
    ok: boolean;
    status: number;
    tournament?: TournamentDetail;
    error?: string;
  }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const tournaments = await this.getTournamentsList();
    const t = tournaments.find((x) => x.id === id);
    if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
    if (caller.role !== 'admin' && t.createdByUserId !== caller.userId) {
      return { ok: false, status: 403, error: 'Bu turnuvayı sonlandırma yetkiniz yok.' };
    }

    const hasGames = t.pairings.length > 0;
    t.status = hasGames ? 'finished' : 'cancelled';
    t.endsAt = Date.now();
    if (hasGames) {
      const top = this.sortTournamentPlayers(t.players).find((p) => !p.withdrawn && p.games > 0);
      if (top) t.winnerHandle = top.handle;
    }
    for (const p of Object.values(t.players)) {
      p.activeRoomCode = undefined;
    }

    await this.saveTournamentsList(tournaments);
    if (caller.role === 'admin') {
      await this.recordAdminAudit(caller.handle, 'tournament_cancel', t.name, t.id);
    }
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: tournaments.map((x) => this.toTournamentSummary(x)),
    });
    await this.scheduleHubAlarm();

    return {
      ok: true,
      status: 200,
      tournament: this.toTournamentDetail(t, caller.userId),
    };
  }

  async deleteTournament(
    authToken: string,
    id: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const tournaments = await this.getTournamentsList();
    const t = tournaments.find((x) => x.id === id);
    if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };

    const canDelete =
      caller.role === 'admin' || (t.createdByUserId === caller.userId && t.status === 'upcoming');
    if (!canDelete) {
      return { ok: false, status: 403, error: 'Bu turnuvayı silme yetkiniz yok.' };
    }

    const next = tournaments.filter((x) => x.id !== id);
    await this.saveTournamentsList(next);
    if (caller.role === 'admin') {
      await this.recordAdminAudit(caller.handle, 'tournament_delete', t.name, t.id);
    }
    this.broadcastAll({
      type: 'tournaments_updated',
      tournaments: next.map((x) => this.toTournamentSummary(x)),
    });
    await this.scheduleHubAlarm();

    return { ok: true, status: 200 };
  }

  // --- Yazışmalı Satranç Takibi ---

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

  private async getClubsList(): Promise<StoredClub[]> {
    return (await this.ctx.storage.get<StoredClub[]>('clubs')) ?? [];
  }

  private async buildClubSummary(c: StoredClub, viewerUserId?: string): Promise<ClubSummary> {
    let ratingSum = 0;
    let count = 0;
    for (const m of c.members) {
      const u = await this.getUser(m.userId);
      if (u) {
        ratingSum += u.rating.rating;
        count++;
      }
    }
    return {
      id: c.id,
      name: c.name,
      tag: c.tag,
      description: c.description,
      ownerUserId: c.ownerUserId,
      ownerHandle: c.ownerHandle,
      isPrivate: c.isPrivate,
      memberCount: c.members.length,
      avgRating: count > 0 ? Math.round(ratingSum / count) : 1500,
      createdAt: c.createdAt,
      isMember: viewerUserId ? c.members.some((m) => m.userId === viewerUserId) : false,
    };
  }

  async listClubs(authToken?: string): Promise<{
    ok: true;
    status: number;
    clubs: ClubSummary[];
  }> {
    let viewerUserId: string | undefined;
    if (authToken) {
      const verified = await this.requireUser(authToken);
      if (verified.ok) viewerUserId = verified.user.userId;
    }
    const all = await this.getClubsList();
    const visible = all.filter(
      (c) => !c.isPrivate || (viewerUserId && c.members.some((m) => m.userId === viewerUserId))
    );
    const clubs = await Promise.all(visible.map((c) => this.buildClubSummary(c, viewerUserId)));
    return { ok: true, status: 200, clubs };
  }

  async getClub(
    clubId: string,
    authToken?: string
  ): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
    let viewerUserId: string | undefined;
    if (authToken) {
      const verified = await this.requireUser(authToken);
      if (verified.ok) viewerUserId = verified.user.userId;
    }
    const clubs = await this.getClubsList();
    const club = clubs.find((c) => c.id === clubId);
    if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
    const isMember = Boolean(viewerUserId && club.members.some((m) => m.userId === viewerUserId));
    if (club.isPrivate && !isMember) {
      return { ok: false, status: 403, error: 'Bu özel kulübe erişim izniniz yok.' };
    }

    const online = this.getOnlineMap();
    const members: ClubMember[] = [];
    for (const m of club.members) {
      const u = await this.getUser(m.userId);
      if (!u) continue;
      members.push({
        userId: u.userId,
        username: u.username,
        handle: u.handle,
        title: u.title,
        rating: u.rating.rating,
        online: online.has(u.userId),
        role: m.role,
        joinedAt: m.joinedAt,
      });
    }
    members.sort((a, b) => b.rating - a.rating || a.joinedAt - b.joinedAt);

    const tournaments = (await this.getTournamentsList())
      .filter((t) => t.clubId === club.id)
      .map((t) => this.toTournamentSummary(t));

    const summary = await this.buildClubSummary(club, viewerUserId);
    return {
      ok: true,
      status: 200,
      club: {
        ...summary,
        inviteCode: isMember ? club.inviteCode : undefined,
        members,
        tournaments,
      },
    };
  }

  async createClub(
    authToken: string,
    opts: { name: string; tag: string; description?: string; isPrivate?: boolean }
  ): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const allowed = await this.checkRateLimit(`club_create:${caller.userId}`, 3, 60 * 60_000);
    if (!allowed) {
      return { ok: false, status: 429, error: 'Çok sık kulüp oluşturuyorsunuz.' };
    }

    const name = sanitizeText(opts.name || '', 40);
    const tag = (opts.tag || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const description = sanitizeText(opts.description || '', 160) || undefined;
    if (name.length < 3) return { ok: false, status: 400, error: 'Kulüp adı en az 3 karakter olmalı.' };
    if (tag.length < 2) return { ok: false, status: 400, error: 'Kulüp etiketi 2-6 harf/rakam olmalı.' };

    const clubs = await this.getClubsList();
    if (clubs.length >= 100) {
      return { ok: false, status: 400, error: 'Kulüp kapasitesi doldu.' };
    }
    const myCount = clubs.filter((c) => c.members.some((m) => m.userId === caller.userId)).length;
    if (myCount >= 3 && caller.role !== 'admin') {
      return { ok: false, status: 400, error: 'En fazla 3 kulübe üye olabilirsiniz.' };
    }

    const now = Date.now();
    const club: StoredClub = {
      id: generateCode(8),
      name,
      tag,
      description,
      ownerUserId: caller.userId,
      ownerHandle: caller.handle,
      isPrivate: Boolean(opts.isPrivate),
      inviteCode: generateCode(6),
      createdAt: now,
      members: [{ userId: caller.userId, role: 'owner', joinedAt: now }],
    };
    clubs.unshift(club);
    await this.ctx.storage.put('clubs', clubs);
    return this.getClub(club.id, authToken);
  }

  async joinClub(
    authToken: string,
    opts: { clubId?: string; inviteCode?: string }
  ): Promise<{ ok: boolean; status: number; club?: ClubDetail; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const clubs = await this.getClubsList();
    const code = (opts.inviteCode || '').trim().toUpperCase();
    const club = code
      ? clubs.find((c) => c.inviteCode === code)
      : clubs.find((c) => c.id === opts.clubId);

    if (!club) return { ok: false, status: 404, error: 'Kulüp veya davet kodu bulunamadı.' };
    if (club.isPrivate && !code) {
      return { ok: false, status: 403, error: 'Özel kulübe davet koduyla katılabilirsiniz.' };
    }
    if (club.members.some((m) => m.userId === caller.userId)) {
      return this.getClub(club.id, authToken);
    }
    if (club.members.length >= 50) {
      return { ok: false, status: 400, error: 'Kulüp üye sınırı (50) doldu.' };
    }
    const myCount = clubs.filter((c) => c.members.some((m) => m.userId === caller.userId)).length;
    if (myCount >= 3 && caller.role !== 'admin') {
      return { ok: false, status: 400, error: 'En fazla 3 kulübe üye olabilirsiniz.' };
    }

    club.members.push({ userId: caller.userId, role: 'member', joinedAt: Date.now() });
    await this.ctx.storage.put('clubs', clubs);
    return this.getClub(club.id, authToken);
  }

  async leaveClub(
    authToken: string,
    clubId: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const clubs = await this.getClubsList();
    const club = clubs.find((c) => c.id === clubId);
    if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };

    club.members = club.members.filter((m) => m.userId !== caller.userId);
    const next = club.members.length === 0 ? clubs.filter((c) => c.id !== clubId) : clubs;
    if (club.members.length > 0 && club.ownerUserId === caller.userId) {
      club.ownerUserId = club.members[0].userId;
      club.members[0].role = 'owner';
      const nextOwner = await this.getUser(club.members[0].userId);
      if (nextOwner) {
        club.ownerHandle = nextOwner.handle;
      }
    }
    await this.ctx.storage.put('clubs', next);
    return { ok: true, status: 200 };
  }

  async deleteClub(
    authToken: string,
    clubId: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const auth = await this.requireUser(authToken);
    if (!auth.ok) return auth;
    const caller = auth.user;

    const clubs = await this.getClubsList();
    const club = clubs.find((c) => c.id === clubId);
    if (!club) return { ok: false, status: 404, error: 'Kulüp bulunamadı.' };
    if (caller.role !== 'admin' && club.ownerUserId !== caller.userId) {
      return { ok: false, status: 403, error: 'Kulübü silme yetkiniz yok.' };
    }
    await this.ctx.storage.put(
      'clubs',
      clubs.filter((c) => c.id !== clubId)
    );
    return { ok: true, status: 200 };
  }

  // --- Fair Play İnceleme Sırası (Sadece Yönetici, Otomatik Ban Yok) ---

  async adminListFairPlayFlags(
    authToken: string,
    statusFilter?: FairPlayStatus | 'all'
  ): Promise<{ ok: boolean; status: number; flags?: FairPlayFlag[]; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;

    const flags = (await this.ctx.storage.get<FairPlayFlag[]>('fair_play_flags')) ?? [];
    const filtered =
      statusFilter && statusFilter !== 'all'
        ? flags.filter((f) => f.status === statusFilter)
        : flags;
    return { ok: true, status: 200, flags: filtered };
  }

  async adminUpdateFairPlayFlag(
    authToken: string,
    flagId: string,
    status: FairPlayStatus
  ): Promise<{ ok: boolean; status: number; flag?: FairPlayFlag; error?: string }> {
    const auth = await this.requireUser(authToken, { requireRole: 'admin' });
    if (!auth.ok) return auth;
    if (!['pending', 'reviewed', 'cleared'].includes(status)) {
      return { ok: false, status: 400, error: 'Geçersiz inceleme durumu.' };
    }

    const flags = (await this.ctx.storage.get<FairPlayFlag[]>('fair_play_flags')) ?? [];
    const idx = flags.findIndex((f) => f.id === flagId);
    if (idx < 0) return { ok: false, status: 404, error: 'Kayıt bulunamadı.' };

    flags[idx] = {
      ...flags[idx],
      status,
      reviewedBy: auth.user.handle,
      reviewedAt: Date.now(),
    };
    await this.ctx.storage.put('fair_play_flags', flags);
    await this.recordAdminAudit(auth.user.handle, 'fair_play_' + status, flags[idx].targetHandle, flagId);
    return { ok: true, status: 200, flag: flags[idx] };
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
