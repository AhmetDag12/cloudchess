export type Color = 'w' | 'b';
export type Role = Color | 'spectator';
export type DelayType = 'fischer' | 'bronstein' | 'simple';
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export interface TimeControl {
  initialMs: number;
  incrementMs: number;
  delayType: DelayType;
}

export interface ChatMessage {
  id: string;
  sender: string;
  role: Role;
  text: string;
  ts: number;
}

export interface RoomStatePayload {
  roomCode: string;
  fen: string;
  pgn: string;
  turn: Color;
  ply: number;
  status: 'waiting' | 'playing' | 'finished';
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  termination?: 'checkmate' | 'timeout' | 'resign' | 'draw' | 'abandonment' | 'aborted';
  timeControl: TimeControl;
  clocks: { w: number; b: number };
  clockRunning: boolean;
  delayRemainingMs: number;
  lastMove?: { from: string; to: string };
  players: {
    w?: { name: string; connected: boolean };
    b?: { name: string; connected: boolean };
  };
  spectatorCount: number;
  drawOfferedBy?: Color;
  rematchOfferedBy?: Color;
  chat: ChatMessage[];
}

export type ClientMessage =
  | { type: 'move'; from: string; to: string; promotion?: PromotionPiece }
  | { type: 'resign' }
  | { type: 'offer_draw' }
  | { type: 'accept_draw' }
  | { type: 'decline_draw' }
  | { type: 'rematch' }
  | { type: 'chat'; text: string }
  | { type: 'ping' };

export type ServerMessage =
  | { type: 'welcome'; role: Role; token: string; state: RoomStatePayload }
  | { type: 'state'; state: RoomStatePayload }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'error'; message: string }
  | { type: 'pong'; serverTime: number };
