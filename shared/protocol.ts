export type Color = 'w' | 'b';
export type ColorPreference = 'w' | 'b' | 'random';
export type Role = Color | 'spectator';
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type TerminationReason =
  | 'checkmate'
  | 'timeout'
  | 'resign'
  | 'stalemate'
  | 'repetition'
  | 'insufficient'
  | 'fifty_move'
  | 'draw_agreement'
  | 'abandonment'
  | 'aborted';

export interface TimeControl {
  initialMs: number;
  incrementMs: number;
}

export function normalizeTimeControl(raw?: Partial<TimeControl>): {
  timeControl: TimeControl;
  timeKey: string;
} {
  const rawInit = Number(raw?.initialMs ?? 300_000);
  const rawInc = Number(raw?.incrementMs ?? 3_000);
  const initSec = Math.max(
    30,
    Math.min(7_200, Math.round((Number.isFinite(rawInit) ? rawInit : 300_000) / 1000))
  );
  const incSec = Math.max(
    0,
    Math.min(120, Math.round((Number.isFinite(rawInc) ? rawInc : 3_000) / 1000))
  );
  const timeControl: TimeControl = { initialMs: initSec * 1000, incrementMs: incSec * 1000 };
  const timeKey = initSec % 60 === 0 ? `${initSec / 60}+${incSec}` : `${initSec}s+${incSec}`;
  return { timeControl, timeKey };
}

export type PlayerTitle = 'GM' | 'IM' | 'FM' | 'NM' | 'CM' | 'WGM';
export type UserRole = 'user' | 'mod' | 'admin';

export interface UserRating {
  rating: number;
  rd: number;
  volatility: number;
  ratedGames: number;
}

export type ReportCategory = 'cheating' | 'abuse' | 'stalling' | 'other';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ChatMessage {
  id: string;
  sender: string;
  role: Role;
  userId?: string;
  isGuest?: boolean;
  title?: PlayerTitle;
  text: string;
  ts: number;
}

export interface RoomPlayerInfo {
  name: string;
  handle?: string;
  userId?: string;
  isGuest?: boolean;
  title?: PlayerTitle;
  rating?: number;
  rd?: number;
  role?: UserRole;
  connected: boolean;
}

export interface RoomStatePayload {
  roomCode: string;
  gameId: string;
  fen: string;
  pgn: string;
  initialFen?: string;
  isPublic?: boolean;
  rated?: boolean;
  ratingDeltas?: { w?: number; b?: number };
  turn: Color;
  ply: number;
  status: 'waiting' | 'playing' | 'finished';
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination?: TerminationReason;
  timeControl: TimeControl;
  clocks: { w: number; b: number };
  clockRunning: boolean;
  serverNow: number;
  turnStartedAt: number;
  disconnectedAt: { w?: number; b?: number };
  lastMove?: { from: string; to: string };
  players: {
    w?: RoomPlayerInfo;
    b?: RoomPlayerInfo;
  };
  spectatorCount: number;
  drawOfferedBy?: Color;
  takebackOfferedBy?: Color;
  rematchOfferedBy?: Color;
  chat: ChatMessage[];
}

export type ClientMessage =
  | { type: 'auth'; token?: string; ticket?: string; name?: string; spectate?: boolean }
  | { type: 'move'; from: string; to: string; promotion?: PromotionPiece }
  | { type: 'turn_ack'; ply: number }
  | { type: 'resign' }
  | { type: 'offer_draw' }
  | { type: 'accept_draw' }
  | { type: 'decline_draw' }
  | { type: 'offer_takeback' }
  | { type: 'accept_takeback' }
  | { type: 'decline_takeback' }
  | { type: 'give_time'; seconds?: number }
  | { type: 'rematch' }
  | { type: 'chat'; text: string }
  | { type: 'ping'; clientTs: number }
  | { type: 'admin_delete_chat'; messageId: string }
  | { type: 'admin_abort_room'; reason?: string }
  | { type: 'admin_force_result'; result: '1-0' | '0-1' | '1/2-1/2' | '*'; reason?: string };

export type ServerMessage =
  | { type: 'welcome'; role: Role; token: string; state: RoomStatePayload }
  | { type: 'state'; state: RoomStatePayload }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'error'; message: string }
  | { type: 'pong'; clientTs: number; serverTime: number };

// --- Hesap, Arkadaşlık, Reyting, Moderasyon, Eşleştirme & Bulut Geçmiş Tipleri ---

export interface UserStats {
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
}

export interface UserProfile {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  title?: PlayerTitle;
  role: UserRole;
  rating: UserRating;
  mutedUntil?: number;
  banned?: boolean;
  bannedUntil?: number;
  banReason?: string;
  createdAt: number;
  stats: UserStats;
}

export interface FriendSummary {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  title?: PlayerTitle;
  rating: number;
  rd: number;
  online: boolean;
  activeRoomCode?: string;
  stats: UserStats;
}

export interface FriendRequestItem {
  fromUserId: string;
  fromUsername: string;
  fromHandle: string;
  createdAt: number;
}

export interface GameInvite {
  id: string;
  fromUserId: string;
  fromHandle: string;
  toUserId: string;
  roomCode: string;
  timeControl: TimeControl;
  createdAt: number;
}

export interface OpenRoomListing {
  roomCode: string;
  hostName: string;
  hostHandle?: string;
  hostTitle?: PlayerTitle;
  hostRating?: number;
  timeControl: TimeControl;
  colorPref: ColorPreference;
  status: 'waiting' | 'playing';
  customFen: boolean;
  playerCount: number;
  spectatorCount: number;
  createdAt: number;
  whiteName?: string;
  blackName?: string;
}

export interface CloudGamePlayer {
  userId?: string;
  name: string;
  handle?: string;
  title?: PlayerTitle;
  ratingBefore?: number;
  ratingDelta?: number;
}

export interface CloudGameRecord {
  id: string;
  roomCode: string;
  date: string;
  white: CloudGamePlayer;
  black: CloudGamePlayer;
  result: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination: TerminationReason;
  timeControl: TimeControl;
  opening: string;
  pgn: string;
  initialFen?: string;
  whiteAccuracy?: number;
  blackAccuracy?: number;
}

export interface ModerationReport {
  id: string;
  reporterUserId: string;
  reporterHandle: string;
  targetUserId?: string;
  targetHandle: string;
  category: ReportCategory;
  reason: string;
  roomCode?: string;
  gameId?: string;
  pgn?: string;
  chatSnippet?: ChatMessage[];
  status: ReportStatus;
  createdAt: number;
  resolvedAt?: number;
  resolvedBy?: string;
  resolutionNote?: string;
}

export interface BlockedUserSummary {
  userId: string;
  handle: string;
}

export type HubClientMessage =
  | { type: 'auth'; ticket?: string; authToken?: string }
  | { type: 'presence_room'; roomCode?: string }
  | { type: 'send_invite'; toUserId: string; timeControl: TimeControl; colorPref?: ColorPreference }
  | { type: 'decline_invite'; inviteId: string }
  | { type: 'queue_join'; timeControl: TimeControl; timeKey?: string }
  | { type: 'queue_leave' }
  | { type: 'ping' };

export type HubServerMessage =
  | {
      type: 'hub_snapshot';
      profile: UserProfile;
      friends: FriendSummary[];
      incomingRequests: FriendRequestItem[];
      blockedUsers?: BlockedUserSummary[];
      activeSessions?: number;
      openRooms: OpenRoomListing[];
      queueCounts: Record<string, number>;
    }
  | { type: 'profile_updated'; profile: UserProfile }
  | {
      type: 'friends_updated';
      friends: FriendSummary[];
      incomingRequests: FriendRequestItem[];
      blockedUsers?: BlockedUserSummary[];
    }
  | { type: 'open_rooms'; rooms: OpenRoomListing[] }
  | { type: 'queue_counts'; counts: Record<string, number>; activeKey?: string | null }
  | { type: 'queue_status'; activeKey: string | null; searchRange?: number | null }
  | { type: 'match_found'; roomCode: string; timeControl: TimeControl }
  | { type: 'game_invite'; invite: GameInvite }
  | { type: 'invite_created'; invite: GameInvite }
  | { type: 'invite_declined'; inviteId: string; byHandle: string }
  | { type: 'kicked'; reason: string; revoked?: boolean }
  | { type: 'error'; message: string }
  | { type: 'pong' };
