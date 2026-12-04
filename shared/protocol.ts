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

export interface ChatMessage {
  id: string;
  sender: string;
  role: Role;
  text: string;
  ts: number;
}

export interface RoomPlayerInfo {
  name: string;
  handle?: string;
  userId?: string;
  connected: boolean;
}

export interface RoomStatePayload {
  roomCode: string;
  gameId: string;
  fen: string;
  pgn: string;
  initialFen?: string;
  isPublic?: boolean;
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
  | { type: 'move'; from: string; to: string; promotion?: PromotionPiece; thinkMs?: number }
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
  | { type: 'ping'; clientTs: number };

export type ServerMessage =
  | { type: 'welcome'; role: Role; token: string; state: RoomStatePayload }
  | { type: 'state'; state: RoomStatePayload }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'error'; message: string }
  | { type: 'pong'; clientTs: number; serverTime: number };

// --- Hesap, Arkadaşlık, Eşleştirme & Bulut Geçmiş Tipleri ---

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
  createdAt: number;
  stats: UserStats;
}

export interface FriendSummary {
  userId: string;
  username: string;
  tag: string;
  handle: string;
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

export type HubClientMessage =
  | { type: 'presence_room'; roomCode?: string }
  | { type: 'send_invite'; toUserId: string; timeControl: TimeControl; colorPref?: ColorPreference }
  | { type: 'decline_invite'; inviteId: string }
  | { type: 'queue_join'; timeKey: string; timeControl: TimeControl }
  | { type: 'queue_leave' }
  | { type: 'ping' };

export type HubServerMessage =
  | {
      type: 'hub_snapshot';
      profile: UserProfile;
      friends: FriendSummary[];
      incomingRequests: FriendRequestItem[];
      openRooms: OpenRoomListing[];
      queueCounts: Record<string, number>;
    }
  | { type: 'friends_updated'; friends: FriendSummary[]; incomingRequests: FriendRequestItem[] }
  | { type: 'open_rooms'; rooms: OpenRoomListing[] }
  | { type: 'queue_counts'; counts: Record<string, number>; activeKey?: string | null }
  | { type: 'match_found'; roomCode: string; timeControl: TimeControl }
  | { type: 'game_invite'; invite: GameInvite }
  | { type: 'invite_created'; invite: GameInvite }
  | { type: 'invite_declined'; inviteId: string; byHandle: string }
  | { type: 'error'; message: string }
  | { type: 'pong' };
