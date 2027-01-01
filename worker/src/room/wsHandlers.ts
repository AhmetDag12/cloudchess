import type { Chess } from 'chess.js';
import type {
  ChatMessage,
  ClientMessage,
  Color,
  PlayerTitle,
  Role,
  RoomStatePayload,
  ServerMessage,
  TerminationReason,
  UserRole,
} from '../../../shared/protocol.ts';
import {
  getHubStub,
  distinguishGuestName,
  sanitizeGuestName,
  sanitizeRegisteredUsername,
  type Env,
} from '../env.ts';
import {
  MAX_LAG_COMP_MS,
  WS_AUTH_TIMEOUT_MS,
  type SessionMeta,
  type StoredRoom,
} from './types.ts';
import { applyPgnHeaders, hasMatingMaterial } from './pgn.ts';
import { computeLagCompensation } from './clocks.ts';
import { isValidSquare, normalizePromotion, sanitizeChatText } from './validation.ts';

export interface ChessRoomHost {
  ctx: DurableObjectState;
  env: Env;
  chess: Chess;
  wsMsgRateMap: WeakMap<WebSocket, number[]>;
  chatRateMap: WeakMap<WebSocket, number[]>;
  load(): Promise<StoredRoom | null>;
  save(): Promise<void>;
  resetChess(initialFen?: string): Chess;
  recordWsAction(ws: WebSocket, action: string, max: number, windowMs: number): boolean;
  isCorrespondenceRoom(room: StoredRoom): boolean;
  pushCorrespondenceSync(remove?: boolean, notifyTurnUser?: boolean): Promise<void>;
  getLiveRemaining(now: number): {
    remainingMs: number;
    serverElapsed: number;
    clockRunning: boolean;
  };
  executeAdminRoomAction(opts: {
    adminHandle: string;
    adminTitle?: PlayerTitle;
    action: 'clear_chat' | 'system_message' | 'adjust_clock' | 'kick_player' | 'abort' | 'force_result';
    message?: string;
    side?: Color;
    deltaSeconds?: number;
    result?: '1-0' | '0-1' | '1/2-1/2' | '*';
    reason?: string;
  }): Promise<{ ok: boolean; error?: string }>;
  finishGame(result: NonNullable<RoomStatePayload['result']>, termination: TerminationReason): Promise<void>;
  syncPublicListing(exclude?: WebSocket): Promise<void>;
  scheduleNextAlarm(): Promise<void>;
  isPlayerConnected(color: Color, exclude?: WebSocket): boolean;
  getSpectatorCount(exclude?: WebSocket): number;
  buildStatePayload(
    exclude?: WebSocket,
    viewerRole?: Role,
    viewerUserRole?: UserRole
  ): RoomStatePayload;
  broadcast(
    msg: ServerMessage,
    exclude?: WebSocket,
    predicate?: (meta: SessionMeta) => boolean
  ): void;
  broadcastState(exclude?: WebSocket): void;
}

function isRatedRoom(room: StoredRoom): boolean {
  if (room.ratedOverride !== undefined) return room.ratedOverride;
  return (
    !room.initialFen &&
    !room.clockOdds &&
    !room.simulId &&
    Boolean(
      room.tokens.w?.userId &&
        room.tokens.b?.userId &&
        room.tokens.w.userId !== room.tokens.b.userId
    )
  );
}

function getStartingClocks(room: StoredRoom): { w: number; b: number } {
  return room.clockOdds
    ? { w: room.clockOdds.w, b: room.clockOdds.b }
    : { w: room.timeControl.initialMs, b: room.timeControl.initialMs };
}

function sendError(ws: WebSocket, message: string): void {
  try {
    ws.send(JSON.stringify({ type: 'error', message } satisfies ServerMessage));
  } catch {
    // ignore
  }
}

export async function handleRoomWebSocketMessage(
  host: ChessRoomHost,
  ws: WebSocket,
  raw: string | ArrayBuffer
): Promise<void> {
  const room = await host.load();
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
  const stamps = (host.wsMsgRateMap.get(ws) ?? []).filter((t) => msgNow - t < 10_000);
  stamps.push(msgNow);
  host.wsMsgRateMap.set(ws, stamps);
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
      sendError(ws, 'Çok fazla WebSocket mesajı gönderiyorsunuz.');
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
      sendError(ws, 'Önce oda kimlik doğrulaması gerekli.');
      try {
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
        const verified = await getHubStub(host.env).consumeWsTicket(ticketArg);
        if (!verified.ok || !verified.profile) {
          sendError(ws, verified.error || 'Oturum doğrulanamadı.');
          try {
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
        sendError(ws, 'Kimlik doğrulama servisine geçici olarak ulaşılamıyor.');
        try {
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
              room.clocks = getStartingClocks(room);
              const firstTurn = host.chess.turn() as Color;
              room.turnStartedAt = msgNow;
              room.turnStartClockMs = room.clocks[firstTurn];
              room.turnAckedPly = -1;
              applyPgnHeaders(host.chess, room, '*');
              room.pgn = host.chess.pgn();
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
            const otherName = room.tokens[openColor === 'w' ? 'b' : 'w']?.name;
            const seatName = verifiedUser
              ? displayName
              : distinguishGuestName(displayName, openColor, otherName);
            room.tokens[openColor] = {
              token: assignedToken,
              name: seatName,
              userId: verifiedUser?.userId,
              handle: verifiedUser?.handle,
              title: verifiedUser?.title,
              rating: verifiedUser?.rating,
              rd: verifiedUser?.rd,
              role: verifiedUser?.role,
            };

            if (room.tokens.w && room.tokens.b) {
              room.status = 'playing';
              room.clocks = getStartingClocks(room);
              const firstTurn = host.chess.turn() as Color;
              room.turnStartedAt = msgNow;
              room.turnStartClockMs = room.clocks[firstTurn];
              room.turnAckedPly = -1;
              applyPgnHeaders(host.chess, room, '*');
              room.pgn = host.chess.pgn();
            }
            stateChanged = true;
          }
        }
      }
    }

    if (assignedRole === 'spectator' && host.getSpectatorCount() >= 100) {
      sendError(ws, 'İzleyici kapasitesi dolu.');
      try {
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
      name:
        (assignedRole === 'w' || assignedRole === 'b') && room.tokens[assignedRole]?.name
          ? room.tokens[assignedRole]!.name
          : displayName,
      userId: verifiedUser?.userId,
      handle: verifiedUser?.handle,
      title: verifiedUser?.title,
      userRole: verifiedUser?.role,
    } satisfies SessionMeta);

    if (stateChanged) {
      await host.save();
      await host.scheduleNextAlarm();
      if (room.status === 'playing' && host.isCorrespondenceRoom(room)) {
        host.ctx.waitUntil(host.pushCorrespondenceSync(false, false));
      }
    }

    try {
      ws.send(
        JSON.stringify({
          type: 'welcome',
          role: assignedRole,
          token: assignedToken,
          state: host.buildStatePayload(undefined, assignedRole, verifiedUser?.role),
        } satisfies ServerMessage)
      );
    } catch {
      // ignore
    }

    host.broadcastState(ws);
    await host.syncPublicListing();
    return;
  }

  if (msg.type === 'auth') return;

  if (msg.type === 'turn_ack' && (meta.role === 'w' || meta.role === 'b')) {
    const currentPly = host.chess.history().length;
    if (
      room.status === 'playing' &&
      meta.role === host.chess.turn() &&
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
      await host.save();
    }
    return;
  }

  if (msg.type === 'chat') {
    const now = Date.now();
    const recent = (host.chatRateMap.get(ws) ?? []).filter((t) => now - t < 10_000);
    if (recent.length >= 5) {
      sendError(ws, 'Çok hızlı mesaj gönderiyorsunuz. Kısa süre bekleyin.');
      return;
    }
    recent.push(now);
    host.chatRateMap.set(ws, recent);

    if (meta.userId) {
      try {
        const mod = await getHubStub(host.env).getModerationState(meta.userId);
        if (mod.banned) {
          sendError(ws, mod.banReason || 'Hesabınız askıya alındı.');
          try {
            ws.close(4003, 'Banned');
          } catch {
            // ignore
          }
          return;
        }
        if (mod.muted) {
          sendError(ws, 'Sohbetten susturulduğunuz için mesaj gönderemezsiniz.');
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
        const siteCfg = await getHubStub(host.env).getPublicSiteConfig();
        if (siteCfg.maintenance?.disableChat) {
          sendError(ws, 'Oda sohbeti yönetici tarafından geçici olarak kapatıldı.');
          return;
        }
      } catch {
        // Hub erişilemezse devam et
      }
    }

    const text = sanitizeChatText(msg.text, 240);
    if (!text) return;
    const isGuest = !meta.userId;
    const isolateSpectator =
      room.status === 'playing' && meta.role === 'spectator' && meta.userRole !== 'admin';
    const chatMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: meta.handle || (isGuest ? `${meta.name} (Misafir)` : meta.name),
      role: meta.role,
      userId: meta.userId,
      isGuest,
      title: meta.title,
      channel: isolateSpectator ? 'spectators' : 'players',
      text,
      ts: now,
    };
    room.chat = [...room.chat.slice(-49), chatMsg];
    await host.save();
    if (isolateSpectator) {
      host.broadcast(
        { type: 'chat', message: chatMsg },
        undefined,
        (targetMeta) => targetMeta.role === 'spectator' || targetMeta.userRole === 'admin'
      );
    } else {
      host.broadcast({ type: 'chat', message: chatMsg });
    }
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
      const mod = await getHubStub(host.env).getModerationState(meta.userId);
      isAdmin = mod.role === 'admin' && !mod.banned;
      adminTitle = mod.title;
    } catch {
      isAdmin = false;
    }
    if (!isAdmin) {
      sendError(ws, 'Bu işlem için yönetici yetkisi gerekir.');
      return;
    }

    const adminHandle = meta.handle || meta.name;

    if (msg.type === 'admin_delete_chat') {
      const nextChat = room.chat.filter((c) => c.id !== msg.messageId);
      if (nextChat.length !== room.chat.length) {
        room.chat = nextChat;
        await host.save();
        host.broadcastState();
      }
      return;
    }

    if (msg.type === 'admin_clear_chat') {
      await host.executeAdminRoomAction({ adminHandle, adminTitle, action: 'clear_chat' });
      return;
    }
    if (msg.type === 'admin_system_message') {
      await host.executeAdminRoomAction({ adminHandle, adminTitle, action: 'system_message', message: msg.text });
      return;
    }
    if (msg.type === 'admin_adjust_clock') {
      await host.executeAdminRoomAction({
        adminHandle,
        adminTitle,
        action: 'adjust_clock',
        side: msg.side,
        deltaSeconds: msg.deltaSeconds,
      });
      return;
    }
    if (msg.type === 'admin_kick_player') {
      await host.executeAdminRoomAction({
        adminHandle,
        adminTitle,
        action: 'kick_player',
        side: msg.side,
        reason: msg.reason,
      });
      return;
    }
    if (msg.type === 'admin_abort_room') {
      await host.executeAdminRoomAction({ adminHandle, adminTitle, action: 'abort', reason: msg.reason });
      return;
    }
    if (msg.type === 'admin_force_result') {
      await host.executeAdminRoomAction({
        adminHandle,
        adminTitle,
        action: 'force_result',
        result: msg.result,
        reason: msg.reason,
      });
      return;
    }
    return;
  }

  if (meta.role === 'spectator') return;

  if (msg.type === 'berserk' && room.status === 'playing') {
    const color = meta.role;
    const ply = host.chess.history().length;
    if (!room.allowBerserk) {
      sendError(ws, 'Bu odada Berserk kullanılamaz.');
      return;
    }
    if (room.berserk?.[color]) return;
    if ((color === 'w' && ply > 0) || (color === 'b' && ply > 1)) {
      sendError(ws, 'Berserk yalnızca ilk hamleden önce yapılabilir.');
      return;
    }
    const halved = Math.max(15_000, Math.floor(room.clocks[color] / 2));
    room.clocks[color] = halved;
    if (host.chess.turn() === color) {
      room.turnStartClockMs = halved;
    }
    room.berserk = { ...room.berserk, [color]: true };
    const sysMsg: ChatMessage = {
      id: crypto.randomUUID(),
      sender: 'Sistem',
      role: 'spectator',
      text: `⚡ ${meta.handle || meta.name} Berserk yaptı! (Yarı süre, artış yok)`,
      ts: Date.now(),
    };
    room.chat = [...room.chat.slice(-49), sysMsg];
    await host.save();
    await host.scheduleNextAlarm();
    host.broadcast({ type: 'chat', message: sysMsg });
    host.broadcastState();
    return;
  }

  if (msg.type === 'move' && room.status === 'playing') {
    const now = Date.now();
    const turn = host.chess.turn() as Color;
    if (meta.role !== turn) return;

    const currentPly = host.chess.history().length;
    const live = host.getLiveRemaining(now);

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
      if (hasMatingMaterial(host.chess, winnerColor)) {
        await host.finishGame(winnerColor === 'w' ? '1-0' : '0-1', 'timeout');
      } else {
        await host.finishGame('1/2-1/2', 'insufficient');
      }
      await host.save();
      await host.scheduleNextAlarm();
      host.broadcastState();
      return;
    }

    if (!isValidSquare(msg.from) || !isValidSquare(msg.to)) {
      sendError(ws, 'Geçersiz hamle');
      return;
    }
    const promo = normalizePromotion(msg.promotion);

    try {
      const move = host.chess.move({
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

      const corr = host.isCorrespondenceRoom(room);
      const nextTurn = host.chess.turn() as Color;

      if (corr) {
        const perMoveMs = (room.timeControl.daysPerMove || 1) * 86_400_000;
        room.clocks[turn] = perMoveMs;
        room.clocks[nextTurn] = perMoveMs;
      } else if (live.clockRunning) {
        const inc = room.berserk?.[turn] ? 0 : room.timeControl.incrementMs;
        room.clocks[turn] = remainingAfterLag + inc;
        if (!room.lagQuotaMs) room.lagQuotaMs = { w: 300, b: 300 };
        room.lagQuotaMs[turn] = nextQuota;
      }

      if (!corr) {
        const safeSec = Math.max(0, Math.floor(room.clocks[turn] / 1000));
        const ch = Math.floor(safeSec / 3600);
        const cm = Math.floor((safeSec % 3600) / 60);
        const cs = safeSec % 60;
        try {
          host.chess.setComment(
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
      applyPgnHeaders(host.chess, room);
      room.pgn = host.chess.pgn();

      if (host.chess.isGameOver()) {
        if (host.chess.isCheckmate()) {
          await host.finishGame(turn === 'w' ? '1-0' : '0-1', 'checkmate');
        } else if (host.chess.isStalemate()) {
          await host.finishGame('1/2-1/2', 'stalemate');
        } else if (host.chess.isThreefoldRepetition()) {
          await host.finishGame('1/2-1/2', 'repetition');
        } else if (host.chess.isInsufficientMaterial()) {
          await host.finishGame('1/2-1/2', 'insufficient');
        } else {
          await host.finishGame('1/2-1/2', 'fifty_move');
        }
      } else if (corr) {
        host.ctx.waitUntil(host.pushCorrespondenceSync(false, true));
      }

      await host.save();
      await host.scheduleNextAlarm();
      host.broadcastState();
    } catch {
      sendError(ws, 'Geçersiz hamle');
    }
    return;
  }

  if (msg.type === 'resign' && room.status === 'playing') {
    if (host.chess.history().length < 2) {
      await host.finishGame('*', 'aborted');
    } else {
      await host.finishGame(meta.role === 'w' ? '0-1' : '1-0', 'resign');
    }
    await host.save();
    await host.scheduleNextAlarm();
    host.broadcastState();
    return;
  }

  if (msg.type === 'offer_draw' && room.status === 'playing') {
    if (!host.recordWsAction(ws, 'offer_draw', 4, 10_000)) return;
    const currentPly = host.chess.history().length;
    if (room.drawOfferedBy === meta.role) {
      room.drawOfferedBy = undefined;
    } else if (room.drawDeclinedAtPly !== undefined && currentPly < room.drawDeclinedAtPly + 2) {
      sendError(ws, 'Beraberlik teklifini bir sonraki hamleden sonra tekrar deneyin.');
      return;
    } else {
      room.drawOfferedBy = meta.role;
    }
    await host.save();
    host.broadcastState();
    return;
  }

  if (msg.type === 'decline_draw' && room.status === 'playing') {
    if (room.drawOfferedBy && room.drawOfferedBy !== meta.role) {
      room.drawOfferedBy = undefined;
      room.drawDeclinedAtPly = host.chess.history().length;
      await host.save();
      host.broadcastState();
    }
    return;
  }

  if (msg.type === 'accept_draw' && room.status === 'playing') {
    if (room.drawOfferedBy && room.drawOfferedBy !== meta.role) {
      await host.finishGame('1/2-1/2', 'draw_agreement');
      await host.save();
      await host.scheduleNextAlarm();
      host.broadcastState();
    }
    return;
  }

  if (msg.type === 'offer_takeback' && room.status === 'playing') {
    if (!host.recordWsAction(ws, 'offer_takeback', 4, 10_000)) return;
    if (room.tournamentId || room.simulId) {
      sendError(ws, 'Turnuva ve simül maçlarında hamle geri alma kapalıdır.');
      return;
    }
    if (isRatedRoom(room)) {
      sendError(ws, 'Puanlı oyunlarda hamle geri alma kapalıdır. Yalnızca puansız oyunlarda kullanılabilir.');
      return;
    }
    if (host.chess.history().length === 0) return;
    room.takebackOfferedBy = room.takebackOfferedBy === meta.role ? undefined : meta.role;
    await host.save();
    host.broadcastState();
    return;
  }

  if (msg.type === 'decline_takeback' && room.status === 'playing') {
    if (room.takebackOfferedBy && room.takebackOfferedBy !== meta.role) {
      room.takebackOfferedBy = undefined;
      await host.save();
      host.broadcastState();
    }
    return;
  }

  if (msg.type === 'accept_takeback' && room.status === 'playing') {
    if (room.tournamentId || room.simulId) {
      sendError(ws, 'Turnuva ve simül maçlarında hamle geri alma kapalıdır.');
      return;
    }
    if (isRatedRoom(room)) {
      sendError(ws, 'Puanlı oyunlarda hamle geri alma kapalıdır. Yalnızca puansız oyunlarda kullanılabilir.');
      return;
    }
    if (room.takebackOfferedBy && room.takebackOfferedBy !== meta.role) {
      const now = Date.now();
      const live = host.getLiveRemaining(now);
      const requester = room.takebackOfferedBy;
      const currentTurn = host.chess.turn() as Color;
      if (live.clockRunning) room.clocks[currentTurn] = live.remainingMs;

      const currentPly = host.chess.history().length;
      const undoCount = requester !== currentTurn ? 1 : currentPly >= 2 ? 2 : 1;
      for (let i = 0; i < undoCount; i++) host.chess.undo();

      const hist = host.chess.history({ verbose: true });
      const last = hist.at(-1);
      room.lastMove = last ? { from: last.from, to: last.to } : undefined;
      room.takebackOfferedBy = undefined;
      room.drawOfferedBy = undefined;

      const nextTurn = host.chess.turn() as Color;
      room.turnStartedAt = now;
      room.turnStartClockMs = room.clocks[nextTurn];
      room.turnAckedPly = -1;
      applyPgnHeaders(host.chess, room);
      room.pgn = host.chess.pgn();

      await host.save();
      await host.scheduleNextAlarm();
      if (host.isCorrespondenceRoom(room)) {
        host.ctx.waitUntil(host.pushCorrespondenceSync(false, true));
      }
      host.broadcastState();
    }
    return;
  }

  if (msg.type === 'give_time' && room.status === 'playing') {
    if (!host.recordWsAction(ws, 'give_time', 4, 10_000)) return;
    if (host.isCorrespondenceRoom(room)) {
      sendError(ws, 'Yazışmalı maçlarda +15 sn süre ekleme kullanılamaz.');
      return;
    }
    const rawSec = Number(msg.seconds ?? 15);
    const safeSec = Number.isFinite(rawSec) ? rawSec : 15;
    const addMs = Math.max(5_000, Math.min(60_000, Math.round(safeSec * 1000)));
    const targetColor: Color = meta.role === 'w' ? 'b' : 'w';
    const now = Date.now();
    const live = host.getLiveRemaining(now);

    if (host.chess.turn() === targetColor && live.clockRunning) {
      const nextRem = Math.min(7_200_000, live.remainingMs + addMs);
      room.clocks[targetColor] = nextRem;
      room.turnStartClockMs = nextRem + live.serverElapsed;
    } else {
      room.clocks[targetColor] = Math.min(7_200_000, room.clocks[targetColor] + addMs);
    }
    await host.save();
    await host.scheduleNextAlarm();
    host.broadcastState();
    return;
  }

  if (msg.type === 'rematch' && room.status === 'finished') {
    if (!host.recordWsAction(ws, 'rematch', 4, 10_000)) return;
    if (room.tournamentId || room.simulId) {
      sendError(ws, 'Turnuva ve simül maçlarında rövanş oynanamaz.');
      return;
    }
    const oppColor: Color = meta.role === 'w' ? 'b' : 'w';
    if (room.rematchOfferedBy && room.rematchOfferedBy !== meta.role) {
      if (!host.isPlayerConnected(oppColor)) {
        room.rematchOfferedBy = undefined;
        await host.save();
        host.broadcastState();
        sendError(ws, 'Rakip şu anda odada bağlı değil.');
        return;
      }

      const prevW = room.tokens.w;
      const prevB = room.tokens.b;
      room.tokens = { w: prevB, b: prevW };
      room.hostColor = room.hostColor === 'w' ? 'b' : 'w';
      if (room.expectedPlayers) {
        room.expectedPlayers = { w: room.expectedPlayers.b, b: room.expectedPlayers.w };
      }

      for (const sock of host.ctx.getWebSockets()) {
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
      const fresh = host.resetChess(room.initialFen);
      const firstTurn = fresh.turn() as Color;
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
      room.berserk = undefined;
      room.disconnectedAt = {};
      room.moveDurationsMs = { w: [], b: [] };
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
      applyPgnHeaders(fresh, room, '*');
      room.pgn = fresh.pgn();

      await host.save();
      await host.scheduleNextAlarm();
      await host.syncPublicListing();
      if (host.isCorrespondenceRoom(room)) {
        host.ctx.waitUntil(host.pushCorrespondenceSync(false, false));
      }

      for (const sock of host.ctx.getWebSockets()) {
        try {
          const m = sock.deserializeAttachment() as SessionMeta;
          if (!m?.authenticated) continue;
          sock.send(
            JSON.stringify({
              type: 'welcome',
              role: m.role,
              token: m.token,
              state: host.buildStatePayload(undefined, m.role, m.userRole),
            } satisfies ServerMessage)
          );
        } catch {
          // ignore
        }
      }
    } else {
      room.rematchOfferedBy = room.rematchOfferedBy === meta.role ? undefined : meta.role;
      await host.save();
      host.broadcastState();
    }
  }
}
