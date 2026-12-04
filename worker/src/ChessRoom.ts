import { DurableObject } from 'cloudflare:workers';
import { Chess } from 'chess.js';
import type {
  ChatMessage,
  ClientMessage,
  Color,
  PromotionPiece,
  Role,
  RoomStatePayload,
  ServerMessage,
  TimeControl,
} from '../../shared/protocol';

interface SessionMeta {
  token: string;
  role: Role;
  name: string;
}

interface StoredRoom {
  roomCode: string;
  passwordHash?: string;
  timeControl: TimeControl;
  pgn: string;
  status: 'waiting' | 'playing' | 'finished';
  result?: RoomStatePayload['result'];
  termination?: RoomStatePayload['termination'];
  clocks: { w: number; b: number };
  turnStartedAt: number;
  turnStartClockMs: number;
  lastMove?: { from: string; to: string };
  tokens: { w?: { token: string; name: string }; b?: { token: string; name: string } };
  disconnectedAt: { w?: number; b?: number };
  drawOfferedBy?: Color;
  rematchOfferedBy?: Color;
  chat: ChatMessage[];
}

const GRACE_PERIOD_MS = 30_000;
const FIRST_MOVE_ABORT_MS = 30_000;
const VALID_PROMOTIONS = new Set<PromotionPiece>(['q', 'r', 'b', 'n']);

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function setPgnResult(chess: Chess, result: string) {
  const c = chess as unknown as {
    setHeader?: (k: string, v: string) => void;
    header?: (k: string, v: string) => void;
  };
  if (typeof c.setHeader === 'function') c.setHeader('Result', result);
  else if (typeof c.header === 'function') c.header('Result', result);
}

export class ChessRoom extends DurableObject {
  private room: StoredRoom | null = null;
  private chess = new Chess();

  private async load(): Promise<StoredRoom | null> {
    if (!this.room) {
      const saved = await this.ctx.storage.get<StoredRoom>('room');
      if (saved) {
        this.room = saved;
        this.chess = new Chess();
        if (saved.pgn) this.chess.loadPgn(saved.pgn);
      }
    }
    return this.room;
  }

  private async save(): Promise<void> {
    if (this.room) await this.ctx.storage.put('room', this.room);
  }

  async initRoom(opts: {
    roomCode: string;
    password?: string;
    timeControl: TimeControl;
  }): Promise<boolean> {
    const existing = await this.load();
    if (existing) return false;

    const now = Date.now();
    this.chess = new Chess();
    this.room = {
      roomCode: opts.roomCode,
      passwordHash: opts.password ? await sha256(opts.password) : undefined,
      timeControl: opts.timeControl,
      pgn: '',
      status: 'waiting',
      clocks: { w: opts.timeControl.initialMs, b: opts.timeControl.initialMs },
      turnStartedAt: now,
      turnStartClockMs: opts.timeControl.initialMs,
      tokens: {},
      disconnectedAt: {},
      chat: [],
    };
    await this.save();
    return true;
  }

  private computeLiveClock(now: number): {
    remainingMs: number;
    delayRemainingMs: number;
    totalTurnElapsed: number;
    clockRunning: boolean;
  } {
    const room = this.room!;
    const ply = this.chess.history().length;
    const clockRunning = room.status === 'playing' && ply >= 2;

    if (!clockRunning) {
      const turn = this.chess.turn() as Color;
      return {
        remainingMs: room.clocks[turn],
        delayRemainingMs: room.timeControl.delayType === 'simple' ? room.timeControl.incrementMs : 0,
        totalTurnElapsed: 0,
        clockRunning: false,
      };
    }

    const totalTurnElapsed = Math.max(0, now - room.turnStartedAt);
    const { delayType, incrementMs } = room.timeControl;

    if (delayType === 'simple') {
      const delayRemainingMs = Math.max(0, incrementMs - totalTurnElapsed);
      const billable = Math.max(0, totalTurnElapsed - incrementMs);
      return {
        remainingMs: Math.max(0, room.turnStartClockMs - billable),
        delayRemainingMs,
        totalTurnElapsed,
        clockRunning: true,
      };
    }

    return {
      remainingMs: Math.max(0, room.turnStartClockMs - totalTurnElapsed),
      delayRemainingMs: 0,
      totalTurnElapsed,
      clockRunning: true,
    };
  }

  async fetch(request: Request): Promise<Response> {
    const room = await this.load();
    if (!room) return new Response('Oda bulunamadi', { status: 404 });

    const url = new URL(request.url);
    const password = url.searchParams.get('password') || '';
    const tokenParam = url.searchParams.get('token') || '';
    const name = (url.searchParams.get('name') || 'Oyuncu').slice(0, 20);
    const wantSpectate = url.searchParams.get('spectate') === '1';

    if (room.passwordHash && !wantSpectate) {
      const validToken =
        tokenParam &&
        (room.tokens.w?.token === tokenParam || room.tokens.b?.token === tokenParam);
      if (!validToken && (await sha256(password)) !== room.passwordHash) {
        return new Response('Hatali oda sifresi', { status: 403 });
      }
    }

    let role: Role = 'spectator';
    const token = tokenParam || crypto.randomUUID();

    if (!wantSpectate) {
      if (tokenParam && room.tokens.w?.token === tokenParam) {
        role = 'w';
        delete room.disconnectedAt.w;
      } else if (tokenParam && room.tokens.b?.token === tokenParam) {
        role = 'b';
        delete room.disconnectedAt.b;
      } else if (!room.tokens.w) {
        role = 'w';
        room.tokens.w = { token, name };
      } else if (!room.tokens.b) {
        role = 'b';
        room.tokens.b = { token, name };
        room.status = 'playing';
        room.turnStartedAt = Date.now();
        room.turnStartClockMs = room.clocks.w;
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ token, role, name } satisfies SessionMeta);

    await this.save();
    await this.scheduleNextAlarm();

    server.send(
      JSON.stringify({
        type: 'welcome',
        role,
        token,
        state: this.buildStatePayload(),
      } satisfies ServerMessage)
    );
    this.broadcastState(server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const room = await this.load();
    if (!room || typeof raw !== 'string') return;

    const meta = ws.deserializeAttachment() as SessionMeta;
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', serverTime: Date.now() } satisfies ServerMessage));
      return;
    }

    if (msg.type === 'chat') {
      const text = msg.text.trim().slice(0, 240);
      if (!text) return;
      const chatMsg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: meta.name,
        role: meta.role,
        text,
        ts: Date.now(),
      };
      room.chat = [...room.chat.slice(-49), chatMsg];
      await this.save();
      this.broadcast({ type: 'chat', message: chatMsg });
      return;
    }

    if (meta.role === 'spectator') return;

    if (msg.type === 'move' && room.status === 'playing') {
      const now = Date.now();
      const turn = this.chess.turn() as Color;
      if (meta.role !== turn) return;

      const live = this.computeLiveClock(now);

      if (live.clockRunning && live.remainingMs <= 0) {
        room.clocks[turn] = 0;
        this.finishGame(turn === 'w' ? '0-1' : '1-0', 'timeout');
        await this.save();
        this.broadcastState();
        return;
      }

      const promo =
        msg.promotion && VALID_PROMOTIONS.has(msg.promotion) ? msg.promotion : undefined;

      try {
        const move = this.chess.move({
          from: msg.from,
          to: msg.to,
          ...(promo ? { promotion: promo } : {}),
        });

        if (live.clockRunning) {
          const { delayType, incrementMs } = room.timeControl;
          if (delayType === 'fischer') {
            room.clocks[turn] = live.remainingMs + incrementMs;
          } else if (delayType === 'bronstein') {
            const refund = Math.min(live.totalTurnElapsed, incrementMs);
            room.clocks[turn] = Math.min(room.turnStartClockMs, live.remainingMs + refund);
          } else {
            room.clocks[turn] = live.remainingMs;
          }
        }

        const nextTurn = this.chess.turn() as Color;
        room.turnStartedAt = now;
        room.turnStartClockMs = room.clocks[nextTurn];
        room.lastMove = { from: move.from, to: move.to };
        room.drawOfferedBy = undefined;
        room.pgn = this.chess.pgn();

        if (this.chess.isGameOver()) {
          if (this.chess.isCheckmate()) {
            this.finishGame(turn === 'w' ? '1-0' : '0-1', 'checkmate');
          } else {
            this.finishGame('1/2-1/2', 'draw');
          }
        }

        await this.save();
        await this.scheduleNextAlarm();
        this.broadcastState();
      } catch {
        ws.send(
          JSON.stringify({ type: 'error', message: 'Gecersiz hamle' } satisfies ServerMessage)
        );
      }
      return;
    }

    if (msg.type === 'resign' && room.status === 'playing') {
      if (this.chess.history().length < 2) {
        this.finishGame('*', 'aborted');
      } else {
        this.finishGame(meta.role === 'w' ? '0-1' : '1-0', 'resign');
      }
      await this.save();
      this.broadcastState();
      return;
    }

    if (msg.type === 'offer_draw' && room.status === 'playing') {
      room.drawOfferedBy = meta.role;
      await this.save();
      this.broadcastState();
      return;
    }

    if (msg.type === 'decline_draw' && room.status === 'playing') {
      if (room.drawOfferedBy && room.drawOfferedBy !== meta.role) {
        room.drawOfferedBy = undefined;
        await this.save();
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'accept_draw' && room.status === 'playing') {
      if (room.drawOfferedBy && room.drawOfferedBy !== meta.role) {
        this.finishGame('1/2-1/2', 'draw');
        await this.save();
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'rematch' && room.status === 'finished') {
      if (room.rematchOfferedBy && room.rematchOfferedBy !== meta.role) {
        const prevW = room.tokens.w;
        const prevB = room.tokens.b;
        room.tokens = { w: prevB, b: prevW };

        for (const sock of this.ctx.getWebSockets()) {
          const m = sock.deserializeAttachment() as SessionMeta;
          if (m.role === 'w') m.role = 'b';
          else if (m.role === 'b') m.role = 'w';
          sock.serializeAttachment(m);
        }

        const now = Date.now();
        this.chess = new Chess();
        room.pgn = '';
        room.status = 'playing';
        room.result = undefined;
        room.termination = undefined;
        room.lastMove = undefined;
        room.drawOfferedBy = undefined;
        room.rematchOfferedBy = undefined;
        room.disconnectedAt = {};
        room.clocks = { w: room.timeControl.initialMs, b: room.timeControl.initialMs };
        room.turnStartedAt = now;
        room.turnStartClockMs = room.timeControl.initialMs;

        await this.save();
        await this.scheduleNextAlarm();

        for (const sock of this.ctx.getWebSockets()) {
          const m = sock.deserializeAttachment() as SessionMeta;
          sock.send(
            JSON.stringify({
              type: 'welcome',
              role: m.role,
              token: m.token,
              state: this.buildStatePayload(),
            } satisfies ServerMessage)
          );
        }
      } else {
        room.rematchOfferedBy = meta.role;
        await this.save();
        this.broadcastState();
      }
    }
  }

  async webSocketClose(ws: WebSocket) {
    const room = await this.load();
    if (!room) return;
    const meta = ws.deserializeAttachment() as SessionMeta;

    if ((meta.role === 'w' || meta.role === 'b') && room.status === 'playing') {
      if (!this.isPlayerConnected(meta.role, ws)) {
        room.disconnectedAt[meta.role] = Date.now();
        await this.save();
        await this.scheduleNextAlarm();
      }
    }
    this.broadcastState();
  }

  async alarm() {
    const room = await this.load();
    if (!room || room.status !== 'playing') return;

    const now = Date.now();
    const ply = this.chess.history().length;

    if (ply < 2 && now >= room.turnStartedAt + FIRST_MOVE_ABORT_MS) {
      this.finishGame('*', 'aborted');
      await this.save();
      this.broadcastState();
      return;
    }

    const live = this.computeLiveClock(now);
    const turn = this.chess.turn() as Color;
    if (live.clockRunning && live.remainingMs <= 0) {
      room.clocks[turn] = 0;
      this.finishGame(turn === 'w' ? '0-1' : '1-0', 'timeout');
    }

    if (room.status === 'playing') {
      for (const color of ['w', 'b'] as const) {
        const disc = room.disconnectedAt[color];
        if (disc && now - disc >= GRACE_PERIOD_MS) {
          this.finishGame(color === 'w' ? '0-1' : '1-0', 'abandonment');
          break;
        }
      }
    }

    await this.save();
    await this.scheduleNextAlarm();
    this.broadcastState();
  }

  private finishGame(
    result: NonNullable<RoomStatePayload['result']>,
    termination: NonNullable<RoomStatePayload['termination']>
  ) {
    if (!this.room) return;
    this.room.status = 'finished';
    this.room.result = result;
    this.room.termination = termination;
    this.room.drawOfferedBy = undefined;
    setPgnResult(this.chess, result);
    this.room.pgn = this.chess.pgn();
  }

  private async scheduleNextAlarm() {
    const room = this.room;
    if (!room || room.status !== 'playing') return;

    const ply = this.chess.history().length;
    const candidates: number[] = [];

    if (ply < 2) {
      candidates.push(room.turnStartedAt + FIRST_MOVE_ABORT_MS + 100);
    } else {
      const delayOffset =
        room.timeControl.delayType === 'simple' ? room.timeControl.incrementMs : 0;
      candidates.push(room.turnStartedAt + delayOffset + room.turnStartClockMs + 100);
    }

    if (room.disconnectedAt.w) candidates.push(room.disconnectedAt.w + GRACE_PERIOD_MS);
    if (room.disconnectedAt.b) candidates.push(room.disconnectedAt.b + GRACE_PERIOD_MS);

    await this.ctx.storage.setAlarm(Math.min(...candidates));
  }

  private isPlayerConnected(color: Color, exclude?: WebSocket): boolean {
    return this.ctx.getWebSockets().some((s) => {
      if (s === exclude) return false;
      return (s.deserializeAttachment() as SessionMeta).role === color;
    });
  }

  private buildStatePayload(): RoomStatePayload {
    const room = this.room!;
    const now = Date.now();
    const live = this.computeLiveClock(now);
    const turn = this.chess.turn() as Color;
    const clocks = { ...room.clocks };
    if (live.clockRunning) clocks[turn] = live.remainingMs;

    const spectators = this.ctx
      .getWebSockets()
      .filter((s) => (s.deserializeAttachment() as SessionMeta).role === 'spectator').length;

    return {
      roomCode: room.roomCode,
      fen: this.chess.fen(),
      pgn: room.pgn,
      turn,
      ply: this.chess.history().length,
      status: room.status,
      result: room.result,
      termination: room.termination,
      timeControl: room.timeControl,
      clocks,
      clockRunning: live.clockRunning,
      delayRemainingMs: live.delayRemainingMs,
      lastMove: room.lastMove,
      players: {
        w: room.tokens.w
          ? { name: room.tokens.w.name, connected: this.isPlayerConnected('w') }
          : undefined,
        b: room.tokens.b
          ? { name: room.tokens.b.name, connected: this.isPlayerConnected('b') }
          : undefined,
      },
      spectatorCount: spectators,
      drawOfferedBy: room.drawOfferedBy,
      rematchOfferedBy: room.rematchOfferedBy,
      chat: room.chat,
    };
  }

  private broadcast(msg: ServerMessage, exclude?: WebSocket) {
    const str = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws !== exclude) ws.send(str);
    }
  }

  private broadcastState(exclude?: WebSocket) {
    this.broadcast({ type: 'state', state: this.buildStatePayload() }, exclude);
  }
}
