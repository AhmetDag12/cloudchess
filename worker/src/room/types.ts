import type {
  ChatMessage,
  Color,
  ColorPreference,
  PlayerTitle,
  PromotionPiece,
  Role,
  RoomStatePayload,
  TerminationReason,
  TimeControl,
  UserRole,
} from '../../../shared/protocol';

export interface SessionMeta {
  authenticated: boolean;
  connectedAt: number;
  token: string;
  role: Role;
  name: string;
  userId?: string;
  handle?: string;
  title?: PlayerTitle;
  userRole?: UserRole;
}

export interface PlayerTokenRecord {
  token: string;
  name: string;
  userId?: string;
  handle?: string;
  title?: PlayerTitle;
  rating?: number;
  rd?: number;
  role?: UserRole;
}

export interface StoredRoom {
  roomCode: string;
  gameId: string;
  timeControl: TimeControl;
  colorPref: ColorPreference;
  hostColor: Color;
  isPublic: boolean;
  hostName: string;
  hostHandle?: string;
  hostTitle?: PlayerTitle;
  hostRating?: number;
  initialFen?: string;
  chess960Index?: number;
  createdAt: number;
  finishedAt?: number;
  pgn: string;
  status: 'waiting' | 'playing' | 'finished';
  result?: RoomStatePayload['result'];
  termination?: TerminationReason;
  ratingDeltas?: { w?: number; b?: number };
  clocks: { w: number; b: number };
  turnStartedAt: number;
  turnStartClockMs: number;
  playerLagMs: { w: number; b: number };
  lagQuotaMs: { w: number; b: number };
  turnAckedPly: number;
  moveDurationsMs?: { w: number[]; b: number[] };
  lastMove?: { from: string; to: string };
  tokens: { w?: PlayerTokenRecord; b?: PlayerTokenRecord };
  disconnectedAt: { w?: number; b?: number };
  drawOfferedBy?: Color;
  drawDeclinedAtPly?: number;
  takebackOfferedBy?: Color;
  rematchOfferedBy?: Color;
  tournamentId?: string;
  simulId?: string;
  allowBerserk?: boolean;
  berserk?: { w?: boolean; b?: boolean };
  ratedOverride?: boolean;
  clockOdds?: { w: number; b: number };
  expectedPlayers?: { w: string; b: string };
  chat: ChatMessage[];
}

export const GRACE_PERIOD_MS = 30_000;
export const FIRST_MOVE_ABORT_MS = 30_000;
export const MAX_LAG_COMP_MS = 250;
export const ALARM_LAG_BUFFER_MS = 600;
export const EMPTY_ROOM_TTL_MS = 5 * 60 * 1000;
export const WAITING_TTL_MS = 30 * 60 * 1000;
export const CORRESPONDENCE_WAITING_TTL_MS = 7 * 86_400_000;
export const FINISHED_TTL_MS = 24 * 60 * 60 * 1000;
export const WS_AUTH_TIMEOUT_MS = 5_000;
export const VALID_PROMOTIONS = new Set<PromotionPiece>(['q', 'r', 'b', 'n']);
