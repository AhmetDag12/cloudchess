import { DurableObject } from 'cloudflare:workers';
import { Chess } from 'chess.js';
import type {
  ChatMessage,
  ClientMessage,
  Color,
  ColorPreference,
  PromotionPiece,
  Role,
  RoomStatePayload,
  ServerMessage,
  TerminationReason,
  TimeControl,
} from '../../shared/protocol';
import { getHubStub, type Env } from './env';

interface SessionMeta {
  token: string;
  role: Role;
  name: string;
  userId?: string;
  handle?: string;
}

interface PlayerTokenRecord {
  token: string;
  name: string;
  userId?: string;
  handle?: string;
}

interface StoredRoom {
  roomCode: string;
  gameId: string;
  timeControl: TimeControl;
  colorPref: ColorPreference;
  hostColor: Color;
  isPublic: boolean;
  hostName: string;
  hostHandle?: string;
  initialFen?: string;
  createdAt: number;
  finishedAt?: number;
  pgn: string;
  status: 'waiting' | 'playing' | 'finished';
  result?: RoomStatePayload['result'];
  termination?: TerminationReason;
  clocks: { w: number; b: number };
  turnStartedAt: number;
  turnStartClockMs: number;
  playerLagMs: { w: number; b: number };
  turnAckedPly: number;
  lastMove?: { from: string; to: string };
  tokens: { w?: PlayerTokenRecord; b?: PlayerTokenRecord };
  disconnectedAt: { w?: number; b?: number };
  drawOfferedBy?: Color;
  drawDeclinedAtPly?: number;
  takebackOfferedBy?: Color;
  rematchOfferedBy?: Color;
  chat: ChatMessage[];
}

const GRACE_PERIOD_MS = 30_000;
const FIRST_MOVE_ABORT_MS = 30_000;
const MAX_LAG_COMP_MS = 750;
const ALARM_LAG_BUFFER_MS = 600;
const WAITING_TTL_MS = 2 * 60 * 60 * 1000;
const FINISHED_TTL_MS = 24 * 60 * 60 * 1000;
const VALID_PROMOTIONS = new Set<PromotionPiece>(['q', 'r', 'b', 'n']);

function setPgnHeader(chess: Chess, key: string, value: string) {
  const c = chess as unknown as {
    setHeader?: (k: string, v: string) => void;
    header?: (k: string, v: string) => void;
  };
  if (typeof c.setHeader === 'function') c.setHeader(key, value);
  else if (typeof c.header === 'function') c.header(key, value);
}

function applyPgnHeaders(chess: Chess, room: StoredRoom, resultOverride?: string) {
  const d = new Date(room.createdAt || Date.now());
  const dateStr = `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
  const tcStr = `${Math.round(room.timeControl.initialMs / 1000)}+${Math.round(room.timeControl.incrementMs / 1000)}`;

  setPgnHeader(chess, 'Event', 'CloudChess Match');
  setPgnHeader(chess, 'Site', 'CloudChess');
  setPgnHeader(chess, 'Date', dateStr);
  setPgnHeader(chess, 'White', room.tokens.w?.handle || room.tokens.w?.name || 'Beyaz');
  setPgnHeader(chess, 'Black', room.tokens.b?.handle || room.tokens.b?.name || 'Siyah');
  setPgnHeader(chess, 'TimeControl', tcStr);
  setPgnHeader(chess, 'Result', resultOverride ?? room.result ?? '*');
  if (room.initialFen) {
    setPgnHeader(chess, 'SetUp', '1');
    setPgnHeader(chess, 'FEN', room.initialFen);
  }
}

function hasMatingMaterial(chess: Chess, color: Color): boolean {
  let ownMinors = 0;
  let ownRooksOrQueensOrPawns = 0;
  let oppNonKing = 0;

  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      if (sq.color === color) {
        if (sq.type === 'p' || sq.type === 'r' || sq.type === 'q') {
          ownRooksOrQueensOrPawns++;
        } else {
          ownMinors++;
        }
      } else {
        oppNonKing++;
      }
    }
  }

  if (ownRooksOrQueensOrPawns > 0) return true;
  if (ownMinors >= 2) return true;
  if (ownMinors === 1 && oppNonKing > 0) return true;
  return false;
}

export class ChessRoom extends DurableObject<Env> {
  private room: StoredRoom | null = null;
  private chess = new Chess();

  private createFreshChess(initialFen?: string): Chess {
    return initialFen ? new Chess(initialFen) : new Chess();
  }

  private async load(): Promise<StoredRoom | null> {
    if (!this.room) {
      const saved = await this.ctx.storage.get<StoredRoom>('room');
      if (saved) {
        this.room = {
          ...saved,
          gameId: saved.gameId ?? crypto.randomUUID(),
          colorPref: saved.colorPref ?? 'w',
          hostColor: saved.hostColor ?? 'w',
          isPublic: saved.isPublic ?? false,
          hostName: saved.hostName ?? 'Oyuncu',
          createdAt: saved.createdAt ?? Date.now(),
          playerLagMs: saved.playerLagMs ?? { w: 150, b: 150 },
          turnAckedPly: saved.turnAckedPly ?? -1,
        };
        this.chess = this.createFreshChess(this.room.initialFen);
        if (saved.pgn) {
          try {
            this.chess.loadPgn(saved.pgn);
          } catch {
            this.chess = this.createFreshChess(this.room.initialFen);
          }
        }
      }
    }
    return this.room;
  }

  private async save(): Promise<void> {
    if (this.room) await this.ctx.storage.put('room', this.room);
  }

  async initRoom(opts: {
    roomCode: string;
    timeControl: TimeControl;
    colorPref?: ColorPreference;
    initialFen?: string;
    isPublic?: boolean;
    hostName?: string;
    hostHandle?: string;
  }): Promise<{ ok: boolean; error?: string }> {
    const existing = await this.load();
    if (existing) return { ok: false, error: 'Oda kodu çakıştı.' };

    const cleanFen = opts.initialFen?.trim() || undefined;
    let startChess: Chess;
    try {
      startChess = cleanFen ? new Chess(cleanFen) : new Chess();
    } catch {
      return { ok: false, error: 'Geçersiz FEN pozisyonu.' };
    }

    if (startChess.isGameOver()) {
      return { ok: false, error: 'Bu FEN pozisyonunda oyun zaten sona ermiş.' };
    }

    const colorPref: ColorPreference =
      opts.colorPref === 'w' || opts.colorPref === 'b' ? opts.colorPref : 'random';
    const hostColor: Color =
      colorPref === 'w' || colorPref === 'b'
        ? colorPref
        : crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 0
          ? 'w'
          : 'b';

    const now = Date.now();
    this.chess = startChess;
    const firstTurn = this.chess.turn() as Color;

    this.room = {
      roomCode: opts.roomCode,
      gameId: crypto.randomUUID(),
      timeControl: opts.timeControl,
      colorPref,
      hostColor,
      isPublic: Boolean(opts.isPublic),
      hostName: (opts.hostName || 'Oyuncu').slice(0, 20),
      hostHandle: opts.hostHandle,
      initialFen: cleanFen,
      createdAt: now,
      pgn: '',
      status: 'waiting',
      clocks: { w: opts.timeControl.initialMs, b: opts.timeControl.initialMs },
      turnStartedAt: now,
      turnStartClockMs: opts.timeControl.initialMs,
      playerLagMs: { w: 150, b: 150 },
      turnAckedPly: -1,
      tokens: {},
      disconnectedAt: {},
      chat: [],
    };
    this.room.turnStartClockMs = this.room.clocks[firstTurn];

    applyPgnHeaders(this.chess, this.room, '*');
    this.room.pgn = this.chess.pgn();

    await this.save();
    await this.scheduleNextAlarm();
    await this.syncPublicListing();
    return { ok: true };
  }

  async checkAccess(opts: {
    token: string;
    spectate: boolean;
  }): Promise<{
    ok: boolean;
    status: number;
    roomStatus?: 'waiting' | 'playing' | 'finished';
    isFull?: boolean;
    canRejoin?: boolean;
    error?: string;
  }> {
    const room = await this.load();
    if (!room) {
      return { ok: false, status: 404, error: 'Oda bulunamadı veya süresi doldu.' };
    }
    const canRejoin = Boolean(
      opts.token && (room.tokens.w?.token === opts.token || room.tokens.b?.token === opts.token)
    );
    const isFull = Boolean(room.tokens.w && room.tokens.b);
    return {
      ok: true,
      status: 200,
      roomStatus: room.status,
      isFull,
      canRejoin,
    };
  }

  private getLiveRemaining(now: number): {
    remainingMs: number;
    serverElapsed: number;
    clockRunning: boolean;
  } {
    const room = this.room!;
    const ply = this.chess.history().length;
    const clockRunning = room.status === 'playing' && ply >= 2;

    if (!clockRunning) {
      const turn = this.chess.turn() as Color;
      return { remainingMs: room.clocks[turn], serverElapsed: 0, clockRunning: false };
    }

    const serverElapsed = Math.max(0, now - room.turnStartedAt);
    return {
      remainingMs: Math.max(0, room.turnStartClockMs - serverElapsed),
      serverElapsed,
      clockRunning: true,
    };
  }

  async fetch(request: Request): Promise<Response> {
    const room = await this.load();
    if (!room) return new Response('Oda bulunamadı', { status: 404 });

    const url = new URL(request.url);
    const tokenParam = url.searchParams.get('token') || '';
    const authToken = url.searchParams.get('authToken') || '';
    const wantSpectate = url.searchParams.get('spectate') === '1';

    let name = (url.searchParams.get('name') || 'Oyuncu').trim().slice(0, 20) || 'Oyuncu';
    let userId: string | undefined;
    let handle: string | undefined;

    if (authToken) {
      try {
        const me = await getHubStub(this.env).getMe(authToken);
        if (me.ok && me.profile) {
          userId = me.profile.userId;
          handle = me.profile.handle;
          name = me.profile.username;
        }
      } catch {
        // Hub erişilemezse query parametresindeki isimle devam et
      }
    }

    let role: Role = 'spectator';
    let token = tokenParam || crypto.randomUUID();

    if (!wantSpectate) {
      if (
        (tokenParam && room.tokens.w?.token === tokenParam) ||
        (userId && room.tokens.w?.userId === userId)
      ) {
        role = 'w';
        token = room.tokens.w.token;
        room.tokens.w = {
          token,
          name,
          userId: userId ?? room.tokens.w.userId,
          handle: handle ?? room.tokens.w.handle,
        };
        delete room.disconnectedAt.w;
      } else if (
        (tokenParam && room.tokens.b?.token === tokenParam) ||
        (userId && room.tokens.b?.userId === userId)
      ) {
        role = 'b';
        token = room.tokens.b.token;
        room.tokens.b = {
          token,
          name,
          userId: userId ?? room.tokens.b.userId,
          handle: handle ?? room.tokens.b.handle,
        };
        delete room.disconnectedAt.b;
      } else if (!room.tokens.w && !room.tokens.b) {
        role = room.hostColor;
        room.tokens[role] = { token, name, userId, handle };
        room.hostName = name;
        if (handle) room.hostHandle = handle;
      } else if (!room.tokens.w || !room.tokens.b) {
        role = !room.tokens.w ? 'w' : 'b';
        room.tokens[role] = { token, name, userId, handle };
        if (room.status === 'waiting') {
          room.status = 'playing';
          room.turnStartedAt = Date.now();
          const firstTurn = this.chess.turn() as Color;
          room.turnStartClockMs = room.clocks[firstTurn];
          room.turnAckedPly = -1;
        }
      }

      if (role === 'w' || role === 'b') {
        applyPgnHeaders(this.chess, room);
        room.pgn = this.chess.pgn();
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ token, role, name, userId, handle } satisfies SessionMeta);

    await this.save();
    await this.scheduleNextAlarm();
    await this.syncPublicListing();

    try {
      server.send(
        JSON.stringify({
          type: 'welcome',
          role,
          token,
          state: this.buildStatePayload(),
        } satisfies ServerMessage)
      );
    } catch {
      // Soket hemen kapandıysa yoksay
    }
    this.broadcastState(server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const room = await this.load();
    if (!room || typeof raw !== 'string') return;

    const meta = ws.deserializeAttachment() as SessionMeta;
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw) as ClientMessage;
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      try {
        ws.send(
          JSON.stringify({
            type: 'pong',
            clientTs: msg.clientTs,
            serverTime: Date.now(),
          } satisfies ServerMessage)
        );
      } catch {
        // ignore
      }
      return;
    }

    if (msg.type === 'turn_ack' && (meta.role === 'w' || meta.role === 'b')) {
      const currentPly = this.chess.history().length;
      if (
        room.status === 'playing' &&
        meta.role === this.chess.turn() &&
        msg.ply === currentPly &&
        room.turnAckedPly !== currentPly
      ) {
        const measured = Date.now() - room.turnStartedAt;
        // Yeniden bağlanma sonrası düşünme süresini RTT sanmamak için 1500ms sınırı uygula
        if (measured >= 0 && measured <= 1500) {
          room.playerLagMs[meta.role] = Math.round(room.playerLagMs[meta.role] * 0.65 + measured * 0.35);
        }
        room.turnAckedPly = currentPly;
        await this.save();
      }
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

      const live = this.getLiveRemaining(now);

      let effectiveElapsed = live.serverElapsed;
      if (live.clockRunning) {
        const lagBudget = Math.min(MAX_LAG_COMP_MS, Math.max(120, room.playerLagMs[turn] + 150));
        let claimedLag = Math.min(room.playerLagMs[turn], lagBudget);
        if (typeof msg.thinkMs === 'number' && Number.isFinite(msg.thinkMs) && msg.thinkMs >= 0) {
          const clientThink = Math.min(live.serverElapsed, msg.thinkMs);
          claimedLag = Math.max(0, live.serverElapsed - clientThink);
        }
        const refund = Math.min(claimedLag, lagBudget, live.serverElapsed);
        effectiveElapsed = Math.max(0, live.serverElapsed - refund);
      }

      const remainingAfterLag = Math.max(0, room.turnStartClockMs - effectiveElapsed);

      if (live.clockRunning && remainingAfterLag <= 0) {
        room.clocks[turn] = 0;
        const winnerColor: Color = turn === 'w' ? 'b' : 'w';
        if (hasMatingMaterial(this.chess, winnerColor)) {
          await this.finishGame(winnerColor === 'w' ? '1-0' : '0-1', 'timeout');
        } else {
          await this.finishGame('1/2-1/2', 'insufficient');
        }
        await this.save();
        await this.scheduleNextAlarm();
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
          room.clocks[turn] = remainingAfterLag + room.timeControl.incrementMs;
        }

        const nextTurn = this.chess.turn() as Color;
        room.turnStartedAt = now;
        room.turnStartClockMs = room.clocks[nextTurn];
        room.turnAckedPly = -1;
        room.lastMove = { from: move.from, to: move.to };
        room.drawOfferedBy = undefined;
        room.takebackOfferedBy = undefined;
        applyPgnHeaders(this.chess, room);
        room.pgn = this.chess.pgn();

        if (this.chess.isGameOver()) {
          if (this.chess.isCheckmate()) {
            await this.finishGame(turn === 'w' ? '1-0' : '0-1', 'checkmate');
          } else if (this.chess.isStalemate()) {
            await this.finishGame('1/2-1/2', 'stalemate');
          } else if (this.chess.isThreefoldRepetition()) {
            await this.finishGame('1/2-1/2', 'repetition');
          } else if (this.chess.isInsufficientMaterial()) {
            await this.finishGame('1/2-1/2', 'insufficient');
          } else {
            await this.finishGame('1/2-1/2', 'fifty_move');
          }
        }

        await this.save();
        await this.scheduleNextAlarm();
        this.broadcastState();
      } catch {
        try {
          ws.send(
            JSON.stringify({ type: 'error', message: 'Geçersiz hamle' } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
      }
      return;
    }

    if (msg.type === 'resign' && room.status === 'playing') {
      if (this.chess.history().length < 2) {
        await this.finishGame('*', 'aborted');
      } else {
        await this.finishGame(meta.role === 'w' ? '0-1' : '1-0', 'resign');
      }
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return;
    }

    if (msg.type === 'offer_draw' && room.status === 'playing') {
      const currentPly = this.chess.history().length;
      if (room.drawOfferedBy === meta.role) {
        room.drawOfferedBy = undefined;
      } else if (room.drawDeclinedAtPly !== undefined && currentPly < room.drawDeclinedAtPly + 2) {
        try {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Beraberlik teklifini bir sonraki hamleden sonra tekrar deneyin.',
            } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
        return;
      } else {
        room.drawOfferedBy = meta.role;
      }
      await this.save();
      this.broadcastState();
      return;
    }

    if (msg.type === 'decline_draw' && room.status === 'playing') {
      if (room.drawOfferedBy && room.drawOfferedBy !== meta.role) {
        room.drawOfferedBy = undefined;
        room.drawDeclinedAtPly = this.chess.history().length;
        await this.save();
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'accept_draw' && room.status === 'playing') {
      if (room.drawOfferedBy && room.drawOfferedBy !== meta.role) {
        await this.finishGame('1/2-1/2', 'draw_agreement');
        await this.save();
        await this.scheduleNextAlarm();
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'offer_takeback' && room.status === 'playing') {
      const currentPly = this.chess.history().length;
      if (currentPly === 0) return;
      if (room.takebackOfferedBy === meta.role) {
        room.takebackOfferedBy = undefined;
      } else {
        room.takebackOfferedBy = meta.role;
      }
      await this.save();
      this.broadcastState();
      return;
    }

    if (msg.type === 'decline_takeback' && room.status === 'playing') {
      if (room.takebackOfferedBy && room.takebackOfferedBy !== meta.role) {
        room.takebackOfferedBy = undefined;
        await this.save();
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'accept_takeback' && room.status === 'playing') {
      if (room.takebackOfferedBy && room.takebackOfferedBy !== meta.role) {
        const now = Date.now();
        const live = this.getLiveRemaining(now);
        const requester = room.takebackOfferedBy;
        const currentTurn = this.chess.turn() as Color;
        if (live.clockRunning) {
          room.clocks[currentTurn] = live.remainingMs;
        }

        const currentPly = this.chess.history().length;
        const undoCount = requester !== currentTurn ? 1 : currentPly >= 2 ? 2 : 1;

        for (let i = 0; i < undoCount; i++) {
          this.chess.undo();
        }

        const hist = this.chess.history({ verbose: true });
        const last = hist.at(-1);
        room.lastMove = last ? { from: last.from, to: last.to } : undefined;
        room.takebackOfferedBy = undefined;
        room.drawOfferedBy = undefined;

        const nextTurn = this.chess.turn() as Color;
        room.turnStartedAt = now;
        room.turnStartClockMs = room.clocks[nextTurn];
        room.turnAckedPly = -1;
        applyPgnHeaders(this.chess, room);
        room.pgn = this.chess.pgn();

        await this.save();
        await this.scheduleNextAlarm();
        this.broadcastState();
      }
      return;
    }

    if (msg.type === 'give_time' && room.status === 'playing') {
      const rawSec = Number(msg.seconds ?? 15);
      const safeSec = Number.isFinite(rawSec) ? rawSec : 15;
      const addMs = Math.max(5_000, Math.min(60_000, Math.round(safeSec * 1000)));
      const targetColor: Color = meta.role === 'w' ? 'b' : 'w';
      const now = Date.now();
      const live = this.getLiveRemaining(now);

      if (this.chess.turn() === targetColor && live.clockRunning) {
        const nextRem = Math.min(7_200_000, live.remainingMs + addMs);
        room.clocks[targetColor] = nextRem;
        room.turnStartClockMs = nextRem + live.serverElapsed;
      } else {
        room.clocks[targetColor] = Math.min(7_200_000, room.clocks[targetColor] + addMs);
      }
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return;
    }

    if (msg.type === 'rematch' && room.status === 'finished') {
      const oppColor: Color = meta.role === 'w' ? 'b' : 'w';
      if (room.rematchOfferedBy && room.rematchOfferedBy !== meta.role) {
        if (!this.isPlayerConnected(oppColor)) {
          room.rematchOfferedBy = undefined;
          await this.save();
          this.broadcastState();
          try {
            ws.send(
              JSON.stringify({
                type: 'error',
                message: 'Rakip şu anda odada bağlı değil.',
              } satisfies ServerMessage)
            );
          } catch {
            // ignore
          }
          return;
        }

        const prevW = room.tokens.w;
        const prevB = room.tokens.b;
        room.tokens = { w: prevB, b: prevW };
        room.hostColor = room.hostColor === 'w' ? 'b' : 'w';

        for (const sock of this.ctx.getWebSockets()) {
          const m = sock.deserializeAttachment() as SessionMeta;
          if (m.role === 'w') m.role = 'b';
          else if (m.role === 'b') m.role = 'w';
          sock.serializeAttachment(m);
        }

        const now = Date.now();
        this.chess = this.createFreshChess(room.initialFen);
        const firstTurn = this.chess.turn() as Color;
        room.gameId = crypto.randomUUID();
        room.finishedAt = undefined;
        room.status = 'playing';
        room.result = undefined;
        room.termination = undefined;
        room.lastMove = undefined;
        room.drawOfferedBy = undefined;
        room.drawDeclinedAtPly = undefined;
        room.takebackOfferedBy = undefined;
        room.rematchOfferedBy = undefined;
        room.disconnectedAt = {};
        room.clocks = { w: room.timeControl.initialMs, b: room.timeControl.initialMs };
        room.turnStartedAt = now;
        room.turnStartClockMs = room.clocks[firstTurn];
        room.turnAckedPly = -1;
        applyPgnHeaders(this.chess, room, '*');
        room.pgn = this.chess.pgn();

        await this.save();
        await this.scheduleNextAlarm();
        await this.syncPublicListing();

        for (const sock of this.ctx.getWebSockets()) {
          const m = sock.deserializeAttachment() as SessionMeta;
          try {
            sock.send(
              JSON.stringify({
                type: 'welcome',
                role: m.role,
                token: m.token,
                state: this.buildStatePayload(),
              } satisfies ServerMessage)
            );
          } catch {
            // ignore
          }
        }
      } else {
        room.rematchOfferedBy = room.rematchOfferedBy === meta.role ? undefined : meta.role;
        await this.save();
        this.broadcastState();
      }
    }
  }

  private async handleSocketGone(ws: WebSocket) {
    const room = await this.load();
    if (!room) return;
    let meta: SessionMeta;
    try {
      meta = ws.deserializeAttachment() as SessionMeta;
    } catch {
      return;
    }

    if (meta.role === 'w' || meta.role === 'b') {
      if (!this.isPlayerConnected(meta.role, ws)) {
        if (room.status === 'playing') {
          room.disconnectedAt[meta.role] = Date.now();
          await this.save();
          await this.scheduleNextAlarm();
        } else if (room.status === 'finished' && room.rematchOfferedBy === meta.role) {
          room.rematchOfferedBy = undefined;
          await this.save();
        }
      }
    }
    this.broadcastState(ws);
    await this.syncPublicListing(ws);
  }

  async webSocketClose(ws: WebSocket) {
    await this.handleSocketGone(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.handleSocketGone(ws);
  }

  async alarm() {
    const room = await this.load();
    if (!room) return;

    const now = Date.now();

    // TTL temizliği (bekleyen boş veya bitmiş eski odalar)
    if (room.status === 'waiting' && now - room.createdAt >= WAITING_TTL_MS) {
      if (room.isPublic) {
        try {
          await getHubStub(this.env).removeRoomListing(room.roomCode);
        } catch {
          // ignore
        }
      }
      await this.ctx.storage.deleteAll();
      this.room = null;
      return;
    }

    if (room.status === 'finished') {
      if (room.finishedAt && now - room.finishedAt >= FINISHED_TTL_MS) {
        await this.ctx.storage.deleteAll();
        this.room = null;
      }
      return;
    }

    if (room.status !== 'playing') return;

    const ply = this.chess.history().length;

    if (ply < 2 && now >= room.turnStartedAt + FIRST_MOVE_ABORT_MS) {
      await this.finishGame('*', 'aborted');
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return;
    }

    const live = this.getLiveRemaining(now);
    const turn = this.chess.turn() as Color;
    if (live.clockRunning && now >= room.turnStartedAt + room.turnStartClockMs + ALARM_LAG_BUFFER_MS) {
      room.clocks[turn] = 0;
      const winnerColor: Color = turn === 'w' ? 'b' : 'w';
      if (hasMatingMaterial(this.chess, winnerColor)) {
        await this.finishGame(winnerColor === 'w' ? '1-0' : '0-1', 'timeout');
      } else {
        await this.finishGame('1/2-1/2', 'insufficient');
      }
    }

    if (room.status === 'playing') {
      for (const color of ['w', 'b'] as const) {
        const disc = room.disconnectedAt[color];
        if (disc && now - disc >= GRACE_PERIOD_MS) {
          await this.finishGame(color === 'w' ? '0-1' : '1-0', 'abandonment');
          break;
        }
      }
    }

    await this.save();
    await this.scheduleNextAlarm();
    this.broadcastState();
  }

  private async finishGame(
    result: NonNullable<RoomStatePayload['result']>,
    termination: TerminationReason
  ) {
    const room = this.room;
    if (!room || room.status === 'finished') return;

    const now = Date.now();
    if (room.status === 'playing' && termination !== 'timeout') {
      const live = this.getLiveRemaining(now);
      if (live.clockRunning) {
        const turn = this.chess.turn() as Color;
        room.clocks[turn] = live.remainingMs;
      }
    }

    room.status = 'finished';
    room.result = result;
    room.termination = termination;
    room.finishedAt = now;
    room.drawOfferedBy = undefined;
    room.takebackOfferedBy = undefined;
    applyPgnHeaders(this.chess, room, result);
    room.pgn = this.chess.pgn();

    if (room.isPublic) {
      try {
        await getHubStub(this.env).removeRoomListing(room.roomCode);
      } catch {
        // ignore
      }
    }

    if (termination !== 'aborted') {
      try {
        await getHubStub(this.env).recordFinishedGame({
          id: room.gameId,
          roomCode: room.roomCode,
          date: new Date().toISOString(),
          white: {
            userId: room.tokens.w?.userId,
            name: room.tokens.w?.name || 'Beyaz',
            handle: room.tokens.w?.handle,
          },
          black: {
            userId: room.tokens.b?.userId,
            name: room.tokens.b?.name || 'Siyah',
            handle: room.tokens.b?.handle,
          },
          result,
          termination,
          timeControl: room.timeControl,
          opening: '',
          pgn: room.pgn,
          initialFen: room.initialFen,
        });
      } catch {
        // Hub kaydı başarısız olursa oyun bitişini etkileme
      }
    }
  }

  private async syncPublicListing(exclude?: WebSocket) {
    const room = this.room;
    if (!room || !room.isPublic) return;

    try {
      const hub = getHubStub(this.env);
      if (room.status === 'finished') {
        await hub.removeRoomListing(room.roomCode);
        return;
      }

      const playerCount = Number(Boolean(room.tokens.w)) + Number(Boolean(room.tokens.b));
      const spectators = this.getSpectatorCount(exclude);
      await hub.upsertRoomListing({
        roomCode: room.roomCode,
        hostName: room.hostName,
        hostHandle: room.hostHandle,
        timeControl: room.timeControl,
        colorPref: room.colorPref,
        status: room.status,
        customFen: Boolean(room.initialFen),
        playerCount,
        spectatorCount: spectators,
        createdAt: room.createdAt,
        whiteName: room.tokens.w?.handle || room.tokens.w?.name,
        blackName: room.tokens.b?.handle || room.tokens.b?.name,
      });
    } catch {
      // ignore
    }
  }

  private async scheduleNextAlarm() {
    const room = this.room;
    if (!room) return;

    if (room.status === 'waiting') {
      await this.ctx.storage.setAlarm(room.createdAt + WAITING_TTL_MS);
      return;
    }

    if (room.status === 'finished') {
      const base = room.finishedAt ?? Date.now();
      await this.ctx.storage.setAlarm(base + FINISHED_TTL_MS);
      return;
    }

    const ply = this.chess.history().length;
    const candidates: number[] = [];

    if (ply < 2) {
      candidates.push(room.turnStartedAt + FIRST_MOVE_ABORT_MS + 100);
    } else {
      candidates.push(room.turnStartedAt + room.turnStartClockMs + ALARM_LAG_BUFFER_MS);
    }

    if (room.disconnectedAt.w) candidates.push(room.disconnectedAt.w + GRACE_PERIOD_MS);
    if (room.disconnectedAt.b) candidates.push(room.disconnectedAt.b + GRACE_PERIOD_MS);

    await this.ctx.storage.setAlarm(Math.min(...candidates));
  }

  private isPlayerConnected(color: Color, exclude?: WebSocket): boolean {
    return this.ctx.getWebSockets().some((s) => {
      if (s === exclude) return false;
      try {
        return (s.deserializeAttachment() as SessionMeta).role === color;
      } catch {
        return false;
      }
    });
  }

  private getSpectatorCount(exclude?: WebSocket): number {
    return this.ctx.getWebSockets().filter((s) => {
      if (s === exclude) return false;
      try {
        return (s.deserializeAttachment() as SessionMeta).role === 'spectator';
      } catch {
        return false;
      }
    }).length;
  }

  private buildStatePayload(exclude?: WebSocket): RoomStatePayload {
    const room = this.room!;
    const now = Date.now();
    const live = this.getLiveRemaining(now);
    const turn = this.chess.turn() as Color;
    const clocks = { ...room.clocks };
    if (live.clockRunning) clocks[turn] = live.remainingMs;

    return {
      roomCode: room.roomCode,
      gameId: room.gameId,
      fen: this.chess.fen(),
      pgn: room.pgn,
      initialFen: room.initialFen,
      isPublic: room.isPublic,
      turn,
      ply: this.chess.history().length,
      status: room.status,
      result: room.result,
      termination: room.termination,
      timeControl: room.timeControl,
      clocks,
      clockRunning: live.clockRunning,
      serverNow: now,
      turnStartedAt: room.turnStartedAt,
      disconnectedAt: room.disconnectedAt,
      lastMove: room.lastMove,
      players: {
        w: room.tokens.w
          ? {
              name: room.tokens.w.name,
              handle: room.tokens.w.handle,
              userId: room.tokens.w.userId,
              connected: this.isPlayerConnected('w', exclude),
            }
          : undefined,
        b: room.tokens.b
          ? {
              name: room.tokens.b.name,
              handle: room.tokens.b.handle,
              userId: room.tokens.b.userId,
              connected: this.isPlayerConnected('b', exclude),
            }
          : undefined,
      },
      spectatorCount: this.getSpectatorCount(exclude),
      drawOfferedBy: room.drawOfferedBy,
      takebackOfferedBy: room.takebackOfferedBy,
      rematchOfferedBy: room.rematchOfferedBy,
      chat: room.chat,
    };
  }

  private broadcast(msg: ServerMessage, exclude?: WebSocket) {
    const str = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      try {
        ws.send(str);
      } catch {
        // Kapanan sokete gönderimde tüm yayının durmasını engelle
      }
    }
  }

  private broadcastState(exclude?: WebSocket) {
    this.broadcast({ type: 'state', state: this.buildStatePayload(exclude) }, exclude);
  }
}
