import type {
  ClubWallPost,
  Color,
  FriendRequestItem,
  PlayerTitle,
  RatingHistoryPoint,
  SimulBoard,
  SimulStatus,
  SiteConfig,
  TimeControl,
  TournamentPairing,
  TournamentPlayer,
  TournamentStatus,
  TournamentFormat,
  UserProfile,
  UserRating,
  UserRole,
  UserStats,
} from '../../../shared/protocol';
import type { HubSessionRow } from '../hubIndex';

export type PlayerProgress = Pick<StoredUser, 'userId' | 'rating' | 'ratingHistory' | 'stats'>;

export interface StoredUser {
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

export interface StoredTournament {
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
  allowBerserk?: boolean;
  teamClubIds?: string[];
  teamLeadersCount?: number;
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

export interface StoredSimul {
  id: string;
  name: string;
  description?: string;
  hostUserId: string;
  hostHandle: string;
  hostTitle?: PlayerTitle;
  hostRating: number;
  hostColor: Color;
  hostExtraMinutes: number;
  timeControl: TimeControl;
  timeKey: string;
  clubId?: string;
  status: SimulStatus;
  maxBoards: number;
  hostScore: number;
  challengerScore: number;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  boards: SimulBoard[];
}

export interface StoredClub {
  id: string;
  name: string;
  tag: string;
  description?: string;
  pinnedNotice?: string;
  cachedAvgRating?: number;
  ownerUserId: string;
  ownerHandle: string;
  isPrivate: boolean;
  inviteCode: string;
  createdAt: number;
  members: Array<{ userId: string; role: 'owner' | 'member'; joinedAt: number }>;
  wallPosts?: ClubWallPost[];
}

export interface StoredCorrespondenceItem {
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

export type SessionRecord = HubSessionRow;

export interface HubSessionMeta {
  authenticated: boolean;
  connectedAt: number;
  userId: string;
  sessionId?: string;
  activeRoomCode?: string;
  locationHint?: DurableObjectLocationHint;
}

export interface QueueEntry {
  userId: string;
  rating: number;
  rd: number;
  timeKey: string;
  timeControl: TimeControl;
  joinedAt: number;
  locationHint?: DurableObjectLocationHint;
}

export interface OnlineEntry {
  sockets: WebSocket[];
  activeRoomCode?: string;
}

export interface RequireUserOptions {
  requireRole?: 'admin' | 'mod';
  allowBanned?: boolean;
}

export type RequireUserResult =
  | {
      ok: true;
      user: StoredUser;
      session: SessionRecord | null;
      tokenHash: string | null;
      legacy: boolean;
    }
  | { ok: false; status: number; banned?: boolean; error: string };

export const MAX_GAMES_PER_USER = 50;
export const MAX_REPORTS = 300;
export const MAX_AUDIT_ENTRIES = 500;
export const MAX_RATING_HISTORY = 60;
export const MAX_TOURNAMENTS = 40;
export const MAX_TOURNAMENT_PAIRINGS = 100;
export const TOURNAMENT_PAIR_COOLDOWN_MS = 3_000;
export const ROOM_LISTING_TTL_MS = 2 * 60 * 60 * 1000;
export const ROOM_CREATOR_TTL_MS = 30 * 60 * 1000;
export const MAX_WAITING_ROOMS_PER_OWNER = 3;
export const INVITE_TTL_MS = 10 * 60 * 1000;
export const WS_TICKET_TTL_MS = 30_000;
export const QUEUE_ALARM_INTERVAL_MS = 5_000;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_ROTATE_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_SESSIONS_PER_USER = 10;
export const MAX_USER_CACHE = 1000;
export const WS_AUTH_TIMEOUT_MS = 5_000;

export function defaultSiteConfig(): SiteConfig {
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

export function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64url = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `cc_s_${b64url}`;
}

export function newRecoveryCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),
    byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  const arr = new Uint8Array(buf);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function toProfile(u: StoredUser): UserProfile {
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
    ...(u.lichessId
      ? {
          lichessId: u.lichessId,
          lichessUsername: u.lichessUsername,
          lichessLinkedAt: u.lichessLinkedAt,
        }
      : {}),
  };
}

export function getQueueWindow(waitMs: number): number {
  if (waitMs < 10_000) return 150;
  if (waitMs < 25_000) return 300;
  if (waitMs < 45_000) return 500;
  return Infinity;
}
