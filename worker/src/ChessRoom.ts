import { DurableObject } from 'cloudflare:workers';
import { Chess } from 'chess.js';
import type {
  AdminLiveRoomItem,
  SimulBoardLive,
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
  distinguishGuestName,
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
  isSimulHost,
  isCorrespondenceRoom as isCorrespondenceRoomHelper,
} from './room/clocks.ts';
import { isValidSquare, normalizePromotion, sanitizeChatText } from './room/validation';

import { handleRoomWebSocketMessage, type ChessRoomHost } from './room/wsHandlers';

export class ChessRoom extends DurableObject<Env> {
  private room: StoredRoom | null = null;
  private chess = new Chess();
  private chatRateMap = new WeakMap<WebSocket, number[]>();
  private wsMsgRateMap = new WeakMap<WebSocket, number[]>();
  private wsActionRateMap = new WeakMap<WebSocket, Map<string, number[]>>();

  private getWsHost(): ChessRoomHost {
    const self = this;
    return {
      ctx: self.ctx,
      env: self.env,
      get chess() {
        return self.chess;
      },
      wsMsgRateMap: self.wsMsgRateMap,
      chatRateMap: self.chatRateMap,
      load: () => self.load(),
      save: () => self.save(),
      resetChess: (initialFen?: string) => {
        self.chess = self.createFreshChess(initialFen);
        return self.chess;
      },
      recordWsAction: (ws, action, max, windowMs) => self.recordWsAction(ws, action, max, windowMs),
      isCorrespondenceRoom: (room) => self.isCorrespondenceRoom(room),
      pushCorrespondenceSync: (remove, notifyTurnUser) => self.pushCorrespondenceSync(remove, notifyTurnUser),
      getLiveRemaining: (now) => self.getLiveRemaining(now),
      executeAdminRoomAction: (opts) => self.executeAdminRoomAction(opts),
      finishGame: (result, termination) => self.finishGame(result, termination),
      syncPublicListing: (exclude) => self.syncPublicListing(exclude),
      scheduleNextAlarm: () => self.scheduleNextAlarm(),
      isPlayerConnected: (color, exclude) => self.isPlayerConnected(color, exclude),
      getSpectatorCount: (exclude) => self.getSpectatorCount(exclude),
      buildStatePayload: (exclude, viewerRole, viewerUserRole) =>
        self.buildStatePayload(exclude, viewerRole, viewerUserRole),
      broadcast: (msg, exclude, predicate) => self.broadcast(msg, exclude, predicate),
      broadcastState: (exclude) => self.broadcastState(exclude),
    };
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
    simulId?: string;
    allowBerserk?: boolean;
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
      : distinguishGuestName(sanitizeGuestName(opts.hostName || 'Misafir'), hostColor);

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
      simulId: opts.simulId,
      allowBerserk: opts.allowBerserk,
      ratedOverride: opts.clockOdds || opts.simulId || cleanFen || opts.rated === false ? false : undefined,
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

  async getSimulBoardLive(simulId: string): Promise<SimulBoardLive | null> {
    const room = await this.load();
    if (!room || room.simulId !== simulId) return null;
    const turn = this.chess.turn();
    const live = this.getLiveRemaining(Date.now());
    const clocks = { ...room.clocks };
    if (live.clockRunning) clocks[turn] = live.remainingMs;
    return { status: room.status, turn, clocks, clockRunning: live.clockRunning };
  }

  async forceAbortRoom(reason?: string): Promise<{ ok: boolean }> {
    const room = await this.load();
    if (!room || room.status === 'finished') return { ok: false };
    await this.finishGame('*', 'aborted', true);
    const cleanReason = reason ? sanitizeText(reason, 160) : '';
    const notice: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'CloudChess',
      role: 'spectator',
      text: cleanReason || 'Maç etkinlik iptali nedeniyle sonlandırıldı.',
      ts: Date.now(),
    };
    room.chat = [...room.chat.slice(-49), notice];
    await this.save();
    await this.scheduleNextAlarm();
    this.broadcastState();
    return { ok: true };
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
      const live = this.getLiveRemaining(now);
      const turn = this.chess.turn() as Color;

      if (live.clockRunning && side === turn) {
        const nextMs = Math.max(5_000, Math.min(7_200_000, live.remainingMs + deltaMs));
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
    return handleRoomWebSocketMessage(this.getWsHost(), ws, raw);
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
        if (room.status === 'playing' && !this.isCorrespondenceRoom(room) && !isSimulHost(room, meta.role)) {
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

    const live = this.getLiveRemaining(now);

    if (!corr && !live.clockRunning && now >= room.turnStartedAt + FIRST_MOVE_ABORT_MS) {
      await this.finishGame('*', 'aborted');
      await this.save();
      await this.scheduleNextAlarm();
      this.broadcastState();
      return;
    }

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
    termination: TerminationReason,
    skipHubNotify = false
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
            simulId: room.simulId,
            berserk: room.berserk,
          },
          {
            moveDurationsMs: room.moveDurationsMs,
            unrated: room.ratedOverride === false || Boolean(room.clockOdds) || Boolean(room.simulId),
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
    } else if (!skipHubNotify && room.tournamentId) {
      try {
        await getHubStub(this.env).onTournamentGameAborted(room.tournamentId, room.roomCode);
      } catch {
        // ignore
      }
    } else if (!skipHubNotify && room.simulId) {
      try {
        await getHubStub(this.env).onSimulGameAborted(room.simulId, room.roomCode);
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
        clockOdds: room.clockOdds,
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
      if (ply < 2 && !isSimulHost(room, this.chess.turn() as Color)) {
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

  private buildStatePayload(
    exclude?: WebSocket,
    viewerRole?: Role,
    viewerUserRole?: UserRole
  ): RoomStatePayload {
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
          !room.simulId &&
          Boolean(room.tokens.w?.userId && room.tokens.b?.userId && room.tokens.w.userId !== room.tokens.b.userId);

    const hideSpectatorChat =
      room.status === 'playing' &&
      viewerRole !== undefined &&
      viewerRole !== 'spectator' &&
      viewerUserRole !== 'admin';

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
      clockOdds: room.clockOdds,
      allowBerserk: room.allowBerserk,
      berserk: room.berserk,
      tournamentId: room.tournamentId,
      simulId: room.simulId,
      chat: hideSpectatorChat
        ? room.chat.filter((c) => c.channel !== 'spectators')
        : room.chat,
    };
  }

  private broadcast(
    msg: ServerMessage,
    exclude?: WebSocket,
    predicate?: (meta: SessionMeta) => boolean
  ) {
    const str = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      try {
        const meta = ws.deserializeAttachment() as SessionMeta;
        if (!meta?.authenticated) continue;
        if (predicate && !predicate(meta)) continue;
        ws.send(str);
      } catch {
        // Kapanan sokete gönderimde tüm yayının durmasını engelle
      }
    }
  }

  private broadcastState(exclude?: WebSocket) {
    const fullState = this.buildStatePayload(exclude);
    const hasIsolatedChat =
      fullState.status === 'playing' &&
      fullState.chat.some((c) => c.channel === 'spectators');
    if (!hasIsolatedChat) {
      this.broadcast({ type: 'state', state: fullState }, exclude);
      return;
    }
    const fullStr = JSON.stringify({ type: 'state', state: fullState } satisfies ServerMessage);
    const playerState: RoomStatePayload = {
      ...fullState,
      chat: fullState.chat.filter((c) => c.channel !== 'spectators'),
    };
    const playerStr = JSON.stringify({ type: 'state', state: playerState } satisfies ServerMessage);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      try {
        const meta = ws.deserializeAttachment() as SessionMeta;
        if (!meta?.authenticated) continue;
        const canSeeSpectator = meta.role === 'spectator' || meta.userRole === 'admin';
        ws.send(canSeeSpectator ? fullStr : playerStr);
      } catch {
        // ignore closed sockets
      }
    }
  }
}
