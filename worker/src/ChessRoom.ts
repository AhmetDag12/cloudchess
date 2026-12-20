import { DurableObject } from 'cloudflare:workers';
import { Chess } from 'chess.js';
import type {
  AdminLiveRoomItem,
  ChatMessage,
  ClientMessage,
  Color,
  ColorPreference,
  PlayerTitle,
  PromotionPiece,
  Role,
  RoomStatePayload,
  ServerMessage,
  TerminationReason,
  TimeControl,
  UserRole,
} from '../../shared/protocol';
import {
  getHubStub,
  sanitizeGuestName,
  sanitizeRegisteredUsername,
  sanitizeText,
  type Env,
} from './env';
import {
  ALARM_LAG_BUFFER_MS,
  CORRESPONDENCE_WAITING_TTL_MS,
  EMPTY_ROOM_TTL_MS,
  FINISHED_TTL_MS,
  FIRST_MOVE_ABORT_MS,
  GRACE_PERIOD_MS,
  MAX_LAG_COMP_MS,
  WAITING_TTL_MS,
  WS_AUTH_TIMEOUT_MS,
  type PlayerTokenRecord,
  type SessionMeta,
  type StoredRoom,
} from './room/types';
import { applyPgnHeaders, createFreshChess, hasMatingMaterial } from './room/pgn';
import {
  computeLagCompensation,
  computeLiveRemaining,
  isCorrespondenceRoom as isCorrespondenceRoomHelper,
} from './room/clocks';
import { isValidSquare, normalizePromotion, sanitizeChatText } from './room/validation';

export class ChessRoom extends DurableObject<Env> {
  private room: StoredRoom | null = null;
  private chess = new Chess();
  private chatRateMap = new WeakMap<WebSocket, number[]>();
  private wsMsgRateMap = new WeakMap<WebSocket, number[]>();
  private wsActionRateMap = new WeakMap<WebSocket, Map<string, number[]>>();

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

  private createFreshChess(initialFen?: string): Chess {
    return createFreshChess(initialFen);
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
          playerLagMs: saved.playerLagMs ?? { w: 80, b: 80 },
          lagQuotaMs: saved.lagQuotaMs ?? { w: 300, b: 300 },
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
    clockOdds?: { w: number; b: number };
    colorPref?: ColorPreference;
    initialFen?: string;
    chess960Index?: number;
    isPublic?: boolean;
    hostName?: string;
    hostHandle?: string;
    hostTitle?: PlayerTitle;
    hostRating?: number;
    tournamentId?: string;
    rated?: boolean;
    expectedPlayers?: { w: string; b: string };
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

    const cleanHostName = opts.hostHandle
      ? sanitizeRegisteredUsername(opts.hostName || 'Oyuncu', {
          allowReserved: opts.hostTitle === 'GM',
        })
      : sanitizeGuestName(opts.hostName || 'Misafir');

    const startClocks = opts.clockOdds
      ? { w: opts.clockOdds.w, b: opts.clockOdds.b }
      : { w: opts.timeControl.initialMs, b: opts.timeControl.initialMs };

    this.room = {
      roomCode: opts.roomCode,
      gameId: crypto.randomUUID(),
      timeControl: opts.timeControl,
      colorPref,
      hostColor,
      isPublic: Boolean(opts.isPublic),
      hostName: cleanHostName,
      hostHandle: opts.hostHandle,
      hostTitle: opts.hostTitle,
      hostRating: opts.hostRating,
      initialFen: cleanFen,
      chess960Index: opts.chess960Index,
      createdAt: now,
      pgn: '',
      status: 'waiting',
      clocks: startClocks,
      turnStartedAt: now,
      turnStartClockMs: startClocks[firstTurn],
      playerLagMs: { w: 80, b: 80 },
      lagQuotaMs: { w: 300, b: 300 },
      turnAckedPly: -1,
      moveDurationsMs: { w: [], b: [] },
      tokens: {},
      disconnectedAt: {},
      tournamentId: opts.tournamentId,
      ratedOverride: opts.clockOdds ? false : opts.rated,
      clockOdds: opts.clockOdds,
      expectedPlayers: opts.expectedPlayers,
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

  private isCorrespondenceRoom(room: StoredRoom): boolean {
    return isCorrespondenceRoomHelper(room);
  }

  private async pushCorrespondenceSync(remove = false, notifyTurnUser = false): Promise<void> {
    const room = this.room;
    if (!room || !this.isCorrespondenceRoom(room)) return;
    const whiteId = room.tokens.w?.userId;
    const blackId = room.tokens.b?.userId;
    if (!whiteId && !blackId) return;
    const turn = this.chess.turn() as Color;
    const days = room.timeControl.daysPerMove || 1;
    const deadlineAt = room.turnStartedAt + days * 86_400_000;
    try {
      await getHubStub(this.env).syncCorrespondenceGame({
        roomCode: room.roomCode,
        whiteUserId: whiteId,
        blackUserId: blackId,
        whiteHandle: room.tokens.w?.handle || room.tokens.w?.name || 'Beyaz',
        blackHandle: room.tokens.b?.handle || room.tokens.b?.name || 'Siyah',
        turn,
        deadlineAt,
        daysPerMove: days,
        ply: this.chess.history().length,
        lastMoveAt: Date.now(),
        remove: remove || room.status === 'finished',
        notifyTurnUser,
      });
    } catch {
      // ignore
    }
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

  async getModerationSnapshot(): Promise<{ pgn: string; chat: ChatMessage[] } | null> {
    const room = await this.load();
    if (!room) return null;
    return { pgn: room.pgn, chat: room.chat };
  }

  async getRoomSummary(): Promise<AdminLiveRoomItem | null> {
    const room = await this.load();
    if (!room) return null;
    const rated =
      room.ratedOverride !== undefined
        ? room.ratedOverride
        : !room.initialFen &&
          !room.clockOdds &&
          Boolean(
            room.tokens.w?.userId &&
              room.tokens.b?.userId &&
              room.tokens.w.userId !== room.tokens.b.userId
          );
    return {
      roomCode: room.roomCode,
      status: room.status,
      isPublic: room.isPublic,
      rated,
      whiteName: room.tokens.w?.handle || room.tokens.w?.name,
      blackName: room.tokens.b?.handle || room.tokens.b?.name,
      whiteUserId: room.tokens.w?.userId,
      blackUserId: room.tokens.b?.userId,
      spectatorCount: this.getSpectatorCount(),
      ply: this.chess.history().length,
      timeControl: room.timeControl,
      result: room.result,
    };
  }

  private async executeAdminRoomAction(opts: {
    adminHandle: string;
    adminTitle?: PlayerTitle;
    action: 'abort' | 'force_result' | 'system_message' | 'clear_chat' | 'adjust_clock' | 'kick_player';
    result?: '1-0' | '0-1' | '1/2-1/2' | '*';
    reason?: string;
    message?: string;
    side?: Color;
    deltaSeconds?: number;
  }): Promise<{ ok: boolean; error?: string }> {
    const room = await this.load();
    if (!room) return { ok: false, error: 'Oda bulunamadı.' };

    if (opts.action === 'abort') {
      if (room.status === 'finished') return { ok: false, error: 'Maç zaten tamamlanmış.' };
      await this.finishGame('*', 'aborted');
      const reason = opts.reason ? ` (${sanitizeText(opts.reason, 120)})` : '';
      const notice: ChatMessage = {
        id: crypto.randomUUID(),
        sender: opts.adminHandle,
        role: 'spectator',
        title: opts.adminTitle,
        text: `Maç yönetici tarafından iptal edildi${reason}.`,
        ts: Date.now(),
      };
      room.chat = [...room.chat.slice(-49), notice];
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return { ok: true };
    }

    if (opts.action === 'force_result') {
      if (room.status === 'finished') return { ok: false, error: 'Maç zaten tamamlanmış.' };
      if (!opts.result || !['1-0','0-1','1/2-1/2','*'].includes(opts.result)) {
        return { ok: false, error: 'Geçerli sonuç seçin.' };
      }
      const resVal = opts.result;
      const term: TerminationReason =
        resVal === '*' ? 'aborted' : resVal === '1/2-1/2' ? 'draw_agreement' : 'resign';
      await this.finishGame(resVal, term);
      const reason = opts.reason ? ` (${sanitizeText(opts.reason, 120)})` : '';
      const notice: ChatMessage = {
        id: crypto.randomUUID(),
        sender: opts.adminHandle,
        role: 'spectator',
        title: opts.adminTitle,
        text: `Yönetici kararıyla sonuçlandırıldı: ${resVal}${reason}`,
        ts: Date.now(),
      };
      room.chat = [...room.chat.slice(-49), notice];
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return { ok: true };
    }

    if (opts.action === 'system_message') {
      const text = sanitizeText(opts.message || '', 280);
      if (!text) return { ok: false, error: 'Mesaj boş olamaz.' };
      const notice: ChatMessage = {
        id: crypto.randomUUID(),
        sender: opts.adminHandle,
        role: 'spectator',
        title: opts.adminTitle,
        text,
        ts: Date.now(),
      };
      room.chat = [...room.chat.slice(-49), notice];
      await this.save();
      this.broadcast({ type: 'chat', message: notice });
      return { ok: true };
    }

    if (opts.action === 'clear_chat') {
      room.chat = [];
      await this.save();
      this.broadcastState();
      return { ok: true };
    }

    if (opts.action === 'adjust_clock') {
      if (room.status === 'finished') return { ok: false, error: 'Bitmiş maçta süre değiştirilemez.' };
      const side: Color = opts.side === 'b' ? 'b' : 'w';
      const deltaSec = Math.max(-3600, Math.min(3600, Math.round(Number(opts.deltaSeconds || 0))));
      if (!Number.isFinite(deltaSec) || deltaSec === 0) {
        return { ok: false, error: 'Geçersiz süre farkı.' };
      }
      const deltaMs = deltaSec * 1000;
      const now = Date.now();
      const ply = this.chess.history().length;
      const clockRunning = room.status === 'playing' && ply >= 2;
      const turn = this.chess.turn() as Color;

      if (clockRunning && side === turn) {
        const live = this.getLiveRemaining(now).remainingMs;
        const nextMs = Math.max(5_000, Math.min(7_200_000, live + deltaMs));
        room.turnStartClockMs = nextMs;
        room.turnStartedAt = now;
        room.clocks[side] = nextMs;
      } else {
        room.clocks[side] = Math.max(5_000, Math.min(7_200_000, room.clocks[side] + deltaMs));
      }

      const sign = deltaSec > 0 ? `+${deltaSec}` : `${deltaSec}`;
      const notice: ChatMessage = {
        id: crypto.randomUUID(),
        sender: opts.adminHandle,
        role: 'spectator',
        title: opts.adminTitle,
        text: `${side === 'w' ? 'Beyaz' : 'Siyah'} saatine yönetici tarafından ${sign}sn uygulandı.`,
        ts: now,
      };
      room.chat = [...room.chat.slice(-49), notice];
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return { ok: true };
    }

    if (opts.action === 'kick_player') {
      const side: Color = opts.side === 'b' ? 'b' : 'w';
      const reasonText = sanitizeText(opts.reason || 'Yönetici tarafından odadan çıkarıldınız.', 160);
      let kicked = false;
      for (const sock of this.ctx.getWebSockets()) {
        try {
          const m = sock.deserializeAttachment() as SessionMeta;
          if (m?.authenticated && m.role === side) {
            kicked = true;
            try {
              sock.send(JSON.stringify({ type: 'error', message: reasonText } satisfies ServerMessage));
            } catch {
              // ignore
            }
            try {
              sock.close(4003, 'Kicked by admin');
            } catch {
              // ignore
            }
          }
        } catch {
          // ignore
        }
      }
      if (!kicked) return { ok: false, error: 'Bu tarafta bağlı oyuncu yok.' };
      room.disconnectedAt[side] = Date.now();
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return { ok: true };
    }

    return { ok: false, error: 'Desteklenmeyen oda komutu.' };
  }

  async adminControlRoom(opts: {
    adminHandle: string;
    adminTitle?: PlayerTitle;
    action: 'abort' | 'force_result' | 'system_message' | 'clear_chat' | 'adjust_clock' | 'kick_player';
    result?: '1-0' | '0-1' | '1/2-1/2' | '*';
    reason?: string;
    message?: string;
    side?: Color;
    deltaSeconds?: number;
  }): Promise<{ ok: boolean; error?: string }> {
    return this.executeAdminRoomAction(opts);
  }

  async kickUser(userId: string, reason: string): Promise<void> {
    const room = await this.load();
    if (!room) return;
    let kickedAny = false;
    for (const sock of this.ctx.getWebSockets()) {
      try {
        const meta = sock.deserializeAttachment() as SessionMeta;
        if (meta?.authenticated && meta.userId === userId) {
          kickedAny = true;
          try {
            sock.send(JSON.stringify({ type: 'error', message: reason } satisfies ServerMessage));
          } catch {
            // ignore
          }
          try {
            sock.close(4003, 'Banned');
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore
      }
    }
    if (kickedAny) {
      this.broadcastState();
    }
  }

  private getLiveRemaining(now: number): {
    remainingMs: number;
    serverElapsed: number;
    clockRunning: boolean;
  } {
    const room = this.room!;
    return computeLiveRemaining(room, this.chess.turn() as Color, this.chess.history().length, now);
  }

  async fetch(request: Request): Promise<Response> {
    const room = await this.load();
    if (!room) return new Response('Oda bulunamadı', { status: 404 });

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
        const m = sock.deserializeAttachment() as SessionMeta;
        if (m && !m.authenticated && now - m.connectedAt > WS_AUTH_TIMEOUT_MS) {
          sock.close(4001, 'Auth timeout');
        }
      } catch {
        // ignore
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      authenticated: false,
      connectedAt: now,
      token: '',
      role: 'spectator',
      name: 'Misafir',
    } satisfies SessionMeta);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    const room = await this.load();
    if (!room || typeof raw !== 'string') return;
    if (raw.length > 8192) {
      try {
        ws.close(1009, 'Message too large');
      } catch {
        // ignore
      }
      return;
    }

    const msgNow = Date.now();
    const stamps = (this.wsMsgRateMap.get(ws) ?? []).filter((t) => msgNow - t < 10_000);
    stamps.push(msgNow);
    this.wsMsgRateMap.set(ws, stamps);
    if (stamps.length > 60) {
      try {
        ws.close(4029, 'Rate limit exceeded');
      } catch {
        // ignore
      }
      return;
    }
    if (stamps.length > 30) {
      if (stamps.length === 31 || stamps.length % 10 === 0) {
        try {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Çok fazla WebSocket mesajı gönderiyorsunuz.',
            } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
      }
      return;
    }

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

    if (!meta?.authenticated) {
      if (msgNow - (meta?.connectedAt || 0) > WS_AUTH_TIMEOUT_MS) {
        try {
          ws.close(4001, 'Auth timeout');
        } catch {
          // ignore
        }
        return;
      }

      if (msg.type !== 'auth') {
        try {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Önce oda kimlik doğrulaması gerekli.',
            } satisfies ServerMessage)
          );
          ws.close(4001, 'Auth required');
        } catch {
          // ignore
        }
        return;
      }

      const tokenArg = typeof msg.token === 'string' ? msg.token.trim().slice(0, 64) : '';
      const ticketArg = typeof msg.ticket === 'string' ? msg.ticket.trim().slice(0, 128) : '';
      const spectateRequested = Boolean(msg.spectate);

      let verifiedUser: {
        userId: string;
        username: string;
        handle: string;
        title?: PlayerTitle;
        rating: number;
        rd: number;
        role: UserRole;
      } | null = null;

      if (ticketArg) {
        try {
          const verified = await getHubStub(this.env).consumeWsTicket(ticketArg);
          if (!verified.ok || !verified.profile) {
            try {
              ws.send(
                JSON.stringify({
                  type: 'error',
                  message: verified.error || 'Oturum doğrulanamadı.',
                } satisfies ServerMessage)
              );
              ws.close(verified.status === 403 ? 4003 : 4001, 'Unauthorized');
            } catch {
              // ignore
            }
            return;
          }
          verifiedUser = {
            userId: verified.profile.userId,
            username: verified.profile.username,
            handle: verified.profile.handle,
            title: verified.profile.title,
            rating: verified.profile.rating.rating,
            rd: verified.profile.rating.rd,
            role: verified.profile.role,
          };
        } catch {
          try {
            ws.send(
              JSON.stringify({
                type: 'error',
                message: 'Kimlik doğrulama servisine geçici olarak ulaşılamıyor.',
              } satisfies ServerMessage)
            );
            ws.close(1011, 'Auth service unavailable');
          } catch {
            // ignore
          }
          return;
        }
      }

      const displayName = verifiedUser
        ? sanitizeRegisteredUsername(verifiedUser.username, {
            allowReserved: verifiedUser.role === 'admin',
          })
        : sanitizeGuestName(typeof msg.name === 'string' ? msg.name : 'Misafir');

      let assignedRole: Role = 'spectator';
      let assignedToken = '';
      let stateChanged = false;

      if (!spectateRequested) {
        if (room.expectedPlayers) {
          const expectedSide: Color | null =
            verifiedUser && verifiedUser.userId === room.expectedPlayers.w
              ? 'w'
              : verifiedUser && verifiedUser.userId === room.expectedPlayers.b
                ? 'b'
                : null;

          if (expectedSide) {
            const seat = room.tokens[expectedSide];
            if (seat && seat.userId === verifiedUser!.userId) {
              assignedRole = expectedSide;
              assignedToken = seat.token;
              seat.name = displayName;
              seat.handle = verifiedUser!.handle;
              seat.title = verifiedUser!.title;
              seat.rating = verifiedUser!.rating;
              seat.rd = verifiedUser!.rd;
              seat.role = verifiedUser!.role;
              if (room.disconnectedAt[expectedSide]) {
                delete room.disconnectedAt[expectedSide];
              }
              stateChanged = true;
            } else if (!seat && room.status === 'waiting') {
              assignedToken = crypto.randomUUID();
              assignedRole = expectedSide;
              room.tokens[expectedSide] = {
                token: assignedToken,
                name: displayName,
                userId: verifiedUser!.userId,
                handle: verifiedUser!.handle,
                title: verifiedUser!.title,
                rating: verifiedUser!.rating,
                rd: verifiedUser!.rd,
                role: verifiedUser!.role,
              };
              if (room.tokens.w && room.tokens.b) {
                room.status = 'playing';
                room.clocks = { w: room.timeControl.initialMs, b: room.timeControl.initialMs };
                const firstTurn = this.chess.turn() as Color;
                room.turnStartedAt = msgNow;
                room.turnStartClockMs = room.clocks[firstTurn];
                room.turnAckedPly = -1;
                applyPgnHeaders(this.chess, room, '*');
                room.pgn = this.chess.pgn();
              }
              stateChanged = true;
            }
          }
        } else {
          if (
            tokenArg &&
            room.tokens.w?.token === tokenArg &&
            (!room.tokens.w.userId || !verifiedUser || room.tokens.w.userId === verifiedUser.userId)
          ) {
            assignedRole = 'w';
          } else if (
            tokenArg &&
            room.tokens.b?.token === tokenArg &&
            (!room.tokens.b.userId || !verifiedUser || room.tokens.b.userId === verifiedUser.userId)
          ) {
            assignedRole = 'b';
          } else if (verifiedUser && room.tokens.w?.userId === verifiedUser.userId) {
            assignedRole = 'w';
          } else if (verifiedUser && room.tokens.b?.userId === verifiedUser.userId) {
            assignedRole = 'b';
          }

          if (assignedRole === 'w' || assignedRole === 'b') {
            const seat = room.tokens[assignedRole]!;
            assignedToken = seat.token;
            if (verifiedUser && (!seat.userId || seat.userId === verifiedUser.userId)) {
              seat.userId = verifiedUser.userId;
              seat.name = displayName;
              seat.handle = verifiedUser.handle;
              seat.title = verifiedUser.title;
              seat.rating = verifiedUser.rating;
              seat.rd = verifiedUser.rd;
              seat.role = verifiedUser.role;
              stateChanged = true;
            }
            if (room.disconnectedAt[assignedRole]) {
              delete room.disconnectedAt[assignedRole];
              stateChanged = true;
            }
          } else if (room.status === 'waiting') {
            const oppColor: Color = room.hostColor === 'w' ? 'b' : 'w';
            const openColor: Color | null = !room.tokens[room.hostColor]
              ? room.hostColor
              : !room.tokens[oppColor]
                ? oppColor
                : null;

            if (openColor) {
              assignedToken = crypto.randomUUID();
              assignedRole = openColor;
              room.tokens[openColor] = {
                token: assignedToken,
                name: displayName,
                userId: verifiedUser?.userId,
                handle: verifiedUser?.handle,
                title: verifiedUser?.title,
                rating: verifiedUser?.rating,
                rd: verifiedUser?.rd,
                role: verifiedUser?.role,
              };

              if (room.tokens.w && room.tokens.b) {
                room.status = 'playing';
                room.clocks = { w: room.timeControl.initialMs, b: room.timeControl.initialMs };
                const firstTurn = this.chess.turn() as Color;
                room.turnStartedAt = msgNow;
                room.turnStartClockMs = room.clocks[firstTurn];
                room.turnAckedPly = -1;
                applyPgnHeaders(this.chess, room, '*');
                room.pgn = this.chess.pgn();
              }
              stateChanged = true;
            }
          }
        }
      }

      if (assignedRole === 'spectator' && this.getSpectatorCount() >= 100) {
        try {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'İzleyici kapasitesi dolu.',
            } satisfies ServerMessage)
          );
          ws.close(4008, 'Room full');
        } catch {
          // ignore
        }
        return;
      }

      ws.serializeAttachment({
        authenticated: true,
        connectedAt: meta?.connectedAt || msgNow,
        token: assignedToken,
        role: assignedRole,
        name: displayName,
        userId: verifiedUser?.userId,
        handle: verifiedUser?.handle,
        title: verifiedUser?.title,
        userRole: verifiedUser?.role,
      } satisfies SessionMeta);

      if (stateChanged) {
        await this.save();
        await this.scheduleNextAlarm();
        if (room.status === 'playing' && this.isCorrespondenceRoom(room)) {
          this.ctx.waitUntil(this.pushCorrespondenceSync(false, false));
        }
      }

      try {
        ws.send(
          JSON.stringify({
            type: 'welcome',
            role: assignedRole,
            token: assignedToken,
            state: this.buildStatePayload(),
          } satisfies ServerMessage)
        );
      } catch {
        // ignore
      }

      this.broadcastState(ws);
      await this.syncPublicListing();
      return;
    }

    if (msg.type === 'auth') return;

    if (msg.type === 'turn_ack' && (meta.role === 'w' || meta.role === 'b')) {
      const currentPly = this.chess.history().length;
      if (
        room.status === 'playing' &&
        meta.role === this.chess.turn() &&
        msg.ply === currentPly &&
        room.turnAckedPly !== currentPly
      ) {
        const measured = Date.now() - room.turnStartedAt;
        if (measured >= 0 && measured <= 1000) {
          const currentLag = room.playerLagMs[meta.role] ?? 80;
          const weight = measured > currentLag ? 0.25 : 0.5;
          const nextLag = Math.round(currentLag * (1 - weight) + measured * weight);
          room.playerLagMs[meta.role] = Math.max(20, Math.min(MAX_LAG_COMP_MS, nextLag));
        }
        room.turnAckedPly = currentPly;
        await this.save();
      }
      return;
    }

    if (msg.type === 'chat') {
      const now = Date.now();
      const recent = (this.chatRateMap.get(ws) ?? []).filter((t) => now - t < 10_000);
      if (recent.length >= 5) {
        try {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Çok hızlı mesaj gönderiyorsunuz. Kısa süre bekleyin.',
            } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
        return;
      }
      recent.push(now);
      this.chatRateMap.set(ws, recent);

      if (meta.userId) {
        try {
          const mod = await getHubStub(this.env).getModerationState(meta.userId);
          if (mod.banned) {
            try {
              ws.send(
                JSON.stringify({
                  type: 'error',
                  message: mod.banReason || 'Hesabınız askıya alındı.',
                } satisfies ServerMessage)
              );
              ws.close(4003, 'Banned');
            } catch {
              // ignore
            }
            return;
          }
          if (mod.muted) {
            try {
              ws.send(
                JSON.stringify({
                  type: 'error',
                  message: 'Sohbetten susturulduğunuz için mesaj gönderemezsiniz.',
                } satisfies ServerMessage)
              );
            } catch {
              // ignore
            }
            return;
          }
          meta.title = mod.title;
          meta.userRole = mod.role;
          ws.serializeAttachment(meta);
        } catch {
          // Hub erişilemezse devam et
        }
      }

      if (meta.userRole !== 'admin') {
        try {
          const siteCfg = await getHubStub(this.env).getPublicSiteConfig();
          if (siteCfg.maintenance?.disableChat) {
            try {
              ws.send(
                JSON.stringify({
                  type: 'error',
                  message: 'Oda sohbeti yönetici tarafından geçici olarak kapatıldı.',
                } satisfies ServerMessage)
              );
            } catch {
              // ignore
            }
            return;
          }
        } catch {
          // Hub erişilemezse devam et
        }
      }

      const text = sanitizeChatText(msg.text, 240);
      if (!text) return;
      const isGuest = !meta.userId;
      const chatMsg: ChatMessage = {
        id: crypto.randomUUID(),
        sender: meta.handle || (isGuest ? `${meta.name} (Misafir)` : meta.name),
        role: meta.role,
        userId: meta.userId,
        isGuest,
        title: meta.title,
        text,
        ts: now,
      };
      room.chat = [...room.chat.slice(-49), chatMsg];
      await this.save();
      this.broadcast({ type: 'chat', message: chatMsg });
      return;
    }

    // --- Admin Oyun İçi Moderasyon Aksiyonları (İzleyici dahil) ---
    if (
      msg.type === 'admin_delete_chat' ||
      msg.type === 'admin_clear_chat' ||
      msg.type === 'admin_system_message' ||
      msg.type === 'admin_adjust_clock' ||
      msg.type === 'admin_kick_player' ||
      msg.type === 'admin_abort_room' ||
      msg.type === 'admin_force_result'
    ) {
      if (!meta.userId) return;
      let isAdmin = false;
      let adminTitle: PlayerTitle | undefined;
      try {
        const mod = await getHubStub(this.env).getModerationState(meta.userId);
        isAdmin = mod.role === 'admin' && !mod.banned;
        adminTitle = mod.title;
      } catch {
        isAdmin = false;
      }
      if (!isAdmin) {
        try {
          ws.send(
            JSON.stringify({
              type: 'error',
              message: 'Bu işlem için yönetici yetkisi gerekir.',
            } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
        return;
      }

      const adminHandle = meta.handle || meta.name;

      if (msg.type === 'admin_delete_chat') {
        const nextChat = room.chat.filter((c) => c.id !== msg.messageId);
        if (nextChat.length !== room.chat.length) {
          room.chat = nextChat;
          await this.save();
          this.broadcastState();
        }
        return;
      }

      if (msg.type === 'admin_clear_chat') {
        await this.executeAdminRoomAction({ adminHandle, adminTitle, action: 'clear_chat' });
        return;
      }

      if (msg.type === 'admin_system_message') {
        await this.executeAdminRoomAction({ adminHandle, adminTitle, action: 'system_message', message: msg.text });
        return;
      }

      if (msg.type === 'admin_adjust_clock') {
        await this.executeAdminRoomAction({
          adminHandle, adminTitle,
          action: 'adjust_clock',
          side: msg.side,
          deltaSeconds: msg.deltaSeconds,
        });
        return;
      }

      if (msg.type === 'admin_kick_player') {
        await this.executeAdminRoomAction({
          adminHandle, adminTitle,
          action: 'kick_player',
          side: msg.side,
          reason: msg.reason,
        });
        return;
      }

      if (msg.type === 'admin_abort_room') {
        await this.executeAdminRoomAction({ adminHandle, adminTitle, action: 'abort', reason: msg.reason });
        return;
      }

      if (msg.type === 'admin_force_result') {
        await this.executeAdminRoomAction({
          adminHandle, adminTitle,
          action: 'force_result',
          result: msg.result,
          reason: msg.reason,
        });
        return;
      }
      return;
    }

    if (meta.role === 'spectator') return;

    if (msg.type === 'move' && room.status === 'playing') {
      const now = Date.now();
      const turn = this.chess.turn() as Color;
      if (meta.role !== turn) return;

      const currentPly = this.chess.history().length;
      const live = this.getLiveRemaining(now);

      let effectiveElapsed = live.serverElapsed;
      let nextQuota = room.lagQuotaMs?.[turn] ?? 300;
      if (live.clockRunning) {
        const comp = computeLagCompensation({
          playerLagMs: room.playerLagMs[turn],
          lagQuotaMs: room.lagQuotaMs?.[turn],
          turnAckedPly: room.turnAckedPly,
          currentPly,
          serverElapsed: live.serverElapsed,
        });
        effectiveElapsed = comp.effectiveElapsed;
        nextQuota = comp.nextQuota;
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

      if (!isValidSquare(msg.from) || !isValidSquare(msg.to)) {
        try {
          ws.send(
            JSON.stringify({ type: 'error', message: 'Geçersiz hamle' } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
        return;
      }
      const promo = normalizePromotion(msg.promotion);

      try {
        const move = this.chess.move({
          from: msg.from,
          to: msg.to,
          ...(promo ? { promotion: promo } : {}),
        });

        if (currentPly >= 2) {
          if (!room.moveDurationsMs) room.moveDurationsMs = { w: [], b: [] };
          if (room.moveDurationsMs[turn].length < 120) {
            room.moveDurationsMs[turn].push(Math.round(live.serverElapsed));
          }
        }

        const corr = this.isCorrespondenceRoom(room);
        const nextTurn = this.chess.turn() as Color;

        if (corr) {
          const perMoveMs = (room.timeControl.daysPerMove || 1) * 86_400_000;
          room.clocks[turn] = perMoveMs;
          room.clocks[nextTurn] = perMoveMs;
        } else if (live.clockRunning) {
          room.clocks[turn] = remainingAfterLag + room.timeControl.incrementMs;
          if (!room.lagQuotaMs) room.lagQuotaMs = { w: 300, b: 300 };
          room.lagQuotaMs[turn] = nextQuota;
        }

        if (!corr) {
          const safeSec = Math.max(0, Math.floor(room.clocks[turn] / 1000));
          const ch = Math.floor(safeSec / 3600);
          const cm = Math.floor((safeSec % 3600) / 60);
          const cs = safeSec % 60;
          try {
            this.chess.setComment(
              `[%clk ${ch}:${String(cm).padStart(2, '0')}:${String(cs).padStart(2, '0')}]`
            );
          } catch {
            // ignore comment error
          }
        }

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
        } else if (corr) {
          this.ctx.waitUntil(this.pushCorrespondenceSync(false, true));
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
      if (!this.recordWsAction(ws, 'offer_draw', 4, 10_000)) return;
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
      if (!this.recordWsAction(ws, 'offer_takeback', 4, 10_000)) return;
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
      if (!this.recordWsAction(ws, 'give_time', 4, 10_000)) return;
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
      if (!this.recordWsAction(ws, 'rematch', 4, 10_000)) return;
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
          try {
            const m = sock.deserializeAttachment() as SessionMeta;
            if (!m?.authenticated) continue;
            if (m.role === 'w') m.role = 'b';
            else if (m.role === 'b') m.role = 'w';
            sock.serializeAttachment(m);
          } catch {
            // ignore
          }
        }

        const now = Date.now();
        this.chess = this.createFreshChess(room.initialFen);
        const firstTurn = this.chess.turn() as Color;
        room.gameId = crypto.randomUUID();
        room.finishedAt = undefined;
        room.status = 'playing';
        room.result = undefined;
        room.termination = undefined;
        room.ratingDeltas = undefined;
        room.lastMove = undefined;
        room.drawOfferedBy = undefined;
        room.drawDeclinedAtPly = undefined;
        room.takebackOfferedBy = undefined;
        room.rematchOfferedBy = undefined;
        room.disconnectedAt = {};
        if (room.clockOdds) {
          room.clockOdds = { w: room.clockOdds.b, b: room.clockOdds.w };
          room.clocks = { w: room.clockOdds.w, b: room.clockOdds.b };
        } else {
          room.clocks = { w: room.timeControl.initialMs, b: room.timeControl.initialMs };
        }
        room.turnStartedAt = now;
        room.turnStartClockMs = room.clocks[firstTurn];
        room.lagQuotaMs = { w: 300, b: 300 };
        room.turnAckedPly = -1;
        applyPgnHeaders(this.chess, room, '*');
        room.pgn = this.chess.pgn();

        await this.save();
        await this.scheduleNextAlarm();
        await this.syncPublicListing();
        if (this.isCorrespondenceRoom(room)) {
          this.ctx.waitUntil(this.pushCorrespondenceSync(false, false));
        }

        for (const sock of this.ctx.getWebSockets()) {
          try {
            const m = sock.deserializeAttachment() as SessionMeta;
            if (!m?.authenticated) continue;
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
    if (!meta?.authenticated) return;

    if (meta.role === 'w' || meta.role === 'b') {
      if (!this.isPlayerConnected(meta.role, ws)) {
        if (room.status === 'playing' && !this.isCorrespondenceRoom(room)) {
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
    const emptyRoom = !room.tokens.w && !room.tokens.b;
    const corr = this.isCorrespondenceRoom(room);
    const waitingTtl =
      corr && !emptyRoom
        ? CORRESPONDENCE_WAITING_TTL_MS
        : emptyRoom
          ? EMPTY_ROOM_TTL_MS
          : WAITING_TTL_MS;

    if (room.status === 'waiting' && now - room.createdAt >= waitingTtl) {
      if (room.isPublic) {
        try {
          await getHubStub(this.env).removeRoomListing(room.roomCode);
        } catch {
          // ignore
        }
      }
      await getHubStub(this.env).releaseRoomCreation(room.roomCode).catch(() => {});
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

    if (!corr && ply < 2 && now >= room.turnStartedAt + FIRST_MOVE_ABORT_MS) {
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

    if (room.status === 'playing' && !corr) {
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

    this.ctx.waitUntil(getHubStub(this.env).releaseRoomCreation(room.roomCode).catch(() => {}));

    if (room.isPublic) {
      try {
        await getHubStub(this.env).removeRoomListing(room.roomCode);
      } catch {
        // ignore
      }
    }

    if (this.isCorrespondenceRoom(room)) {
      this.ctx.waitUntil(this.pushCorrespondenceSync(true, false));
    }

    if (termination !== 'aborted') {
      try {
        const ratingRes = await getHubStub(this.env).recordFinishedGame(
          {
            id: room.gameId,
            roomCode: room.roomCode,
            date: new Date().toISOString(),
            white: {
              userId: room.tokens.w?.userId,
              name: room.tokens.w?.name || 'Beyaz',
              handle: room.tokens.w?.handle,
              title: room.tokens.w?.title,
            },
            black: {
              userId: room.tokens.b?.userId,
              name: room.tokens.b?.name || 'Siyah',
              handle: room.tokens.b?.handle,
              title: room.tokens.b?.title,
            },
            result,
            termination,
            timeControl: room.timeControl,
            opening: '',
            pgn: room.pgn,
            initialFen: room.initialFen,
            chess960Index: room.chess960Index,
            tournamentId: room.tournamentId,
          },
          {
            moveDurationsMs: room.moveDurationsMs,
            unrated: room.ratedOverride === false || Boolean(room.clockOdds),
          }
        );

        if (ratingRes.whiteDelta !== undefined || ratingRes.blackDelta !== undefined) {
          room.ratingDeltas = { w: ratingRes.whiteDelta, b: ratingRes.blackDelta };
        }
        if (ratingRes.whiteRating !== undefined && room.tokens.w) {
          room.tokens.w.rating = ratingRes.whiteRating;
        }
        if (ratingRes.blackRating !== undefined && room.tokens.b) {
          room.tokens.b.rating = ratingRes.blackRating;
        }
      } catch {
        // Hub kaydı başarısız olursa oyun bitişini etkileme
      }
    } else if (room.tournamentId) {
      try {
        await getHubStub(this.env).onTournamentGameAborted(room.tournamentId, room.roomCode);
      } catch {
        // ignore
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
        hostTitle: room.hostTitle,
        hostRating: room.hostRating,
        timeControl: room.timeControl,
        colorPref: room.colorPref,
        status: room.status,
        customFen: Boolean(room.initialFen),
        chess960Index: room.chess960Index,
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
    const corr = this.isCorrespondenceRoom(room);

    if (room.status === 'waiting') {
      const emptyRoom = !room.tokens.w && !room.tokens.b;
      const ttl =
        corr && !emptyRoom
          ? CORRESPONDENCE_WAITING_TTL_MS
          : emptyRoom
            ? EMPTY_ROOM_TTL_MS
            : WAITING_TTL_MS;
      await this.ctx.storage.setAlarm(room.createdAt + ttl);
      return;
    }

    if (room.status === 'finished') {
      const base = room.finishedAt ?? Date.now();
      await this.ctx.storage.setAlarm(base + FINISHED_TTL_MS);
      return;
    }

    const ply = this.chess.history().length;
    const candidates: number[] = [];

    if (corr) {
      if (ply >= 1) {
        candidates.push(room.turnStartedAt + room.turnStartClockMs + ALARM_LAG_BUFFER_MS);
      } else {
        candidates.push(room.createdAt + CORRESPONDENCE_WAITING_TTL_MS);
      }
    } else {
      if (ply < 2) {
        candidates.push(room.turnStartedAt + FIRST_MOVE_ABORT_MS + 100);
      } else {
        candidates.push(room.turnStartedAt + room.turnStartClockMs + ALARM_LAG_BUFFER_MS);
      }
      if (room.disconnectedAt.w) candidates.push(room.disconnectedAt.w + GRACE_PERIOD_MS);
      if (room.disconnectedAt.b) candidates.push(room.disconnectedAt.b + GRACE_PERIOD_MS);
    }

    await this.ctx.storage.setAlarm(Math.min(...candidates));
  }

  private isPlayerConnected(color: Color, exclude?: WebSocket): boolean {
    return this.ctx.getWebSockets().some((s) => {
      if (s === exclude) return false;
      try {
        const meta = s.deserializeAttachment() as SessionMeta;
        return Boolean(meta?.authenticated && meta.role === color);
      } catch {
        return false;
      }
    });
  }

  private getSpectatorCount(exclude?: WebSocket): number {
    return this.ctx.getWebSockets().filter((s) => {
      if (s === exclude) return false;
      try {
        const meta = s.deserializeAttachment() as SessionMeta;
        return Boolean(meta?.authenticated && meta.role === 'spectator');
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

    const rated =
      room.ratedOverride !== undefined
        ? room.ratedOverride
        : !room.initialFen &&
          !room.clockOdds &&
          Boolean(room.tokens.w?.userId && room.tokens.b?.userId && room.tokens.w.userId !== room.tokens.b.userId);

    return {
      roomCode: room.roomCode,
      gameId: room.gameId,
      fen: this.chess.fen(),
      pgn: room.pgn,
      initialFen: room.initialFen,
      chess960Index: room.chess960Index,
      isPublic: room.isPublic,
      rated,
      ratingDeltas: room.ratingDeltas,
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
              isGuest: !room.tokens.w.userId,
              title: room.tokens.w.title,
              rating: room.tokens.w.rating,
              rd: room.tokens.w.rd,
              role: room.tokens.w.role,
              connected: this.isPlayerConnected('w', exclude),
            }
          : undefined,
        b: room.tokens.b
          ? {
              name: room.tokens.b.name,
              handle: room.tokens.b.handle,
              userId: room.tokens.b.userId,
              isGuest: !room.tokens.b.userId,
              title: room.tokens.b.title,
              rating: room.tokens.b.rating,
              rd: room.tokens.b.rd,
              role: room.tokens.b.role,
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
        const meta = ws.deserializeAttachment() as SessionMeta;
        if (!meta?.authenticated) continue;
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
