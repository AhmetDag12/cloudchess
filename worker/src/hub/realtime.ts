import {
  normalizeTimeControl,
  type ColorPreference,
  type FriendSummary,
  type GameInvite,
  type HubClientMessage,
  type HubServerMessage,
  type OpenRoomListing,
  type SiteConfig,
} from '../../../shared/protocol.ts';
import {
  generateCode,
  getChessRoomStub,
  isAdminAccountCode,
  sanitizeText,
  type Env,
} from '../env.ts';
import {
  INVITE_TTL_MS,
  WS_AUTH_TIMEOUT_MS,
  toProfile,
  type HubSessionMeta,
  type OnlineEntry,
  type QueueEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type StoredUser,
} from './types.ts';

export interface RealtimeHost {
  storage: DurableObjectStorage;
  env: Env;
  wsMsgRateMap: WeakMap<WebSocket, number[]>;
  paint: { mobile: { count: number; total: number }; desktop: { count: number; total: number } };
  waitUntil(promise: Promise<unknown>): void;
  sendWs(ws: WebSocket, msg: HubServerMessage): void;
  broadcastAll(msg: HubServerMessage, exclude?: WebSocket): void;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  consumeWsTicket(ticket: string): Promise<{ ok: boolean; status: number; userId?: string; sessionId?: string; error?: string }>;
  getUser(userId: string): Promise<StoredUser | null>;
  isUserBanned(user: StoredUser): boolean;
  getOnlineMap(exclude?: WebSocket): Map<string, OnlineEntry>;
  buildFriendsSummary(user: StoredUser, online?: Map<string, OnlineEntry>): Promise<FriendSummary[]>;
  buildBlockedSummary(user: StoredUser): Promise<Array<{ userId: string; handle: string }>>;
  getPrunedOpenRooms(): Promise<OpenRoomListing[]>;
  getPrunedQueue(exclude?: WebSocket): Promise<{ queue: QueueEntry[]; counts: Record<string, number> }>;
  getPublicSiteConfig(): Promise<SiteConfig>;
  pushFriendsUpdate(userIds: string[], onlineMap?: Map<string, OnlineEntry>): Promise<void>;
  recordWsAction(ws: WebSocket, action: string, max: number, windowMs: number): boolean;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  notifyUserPush(userId: string, payload: { title: string; body: string; url?: string; tag?: string }): Promise<void>;
  tryMatchQueue(): Promise<void>;
}

export async function handleHubWebSocketMessage(
  host: RealtimeHost,
  ws: WebSocket,
  raw: string | ArrayBuffer
): Promise<void> {
  if (typeof raw !== 'string') return;
  if (raw.length > 4096) return;

  const nowMs = Date.now();
  const msgStamps = (host.wsMsgRateMap.get(ws) ?? []).filter((t) => nowMs - t < 10_000);
  msgStamps.push(nowMs);
  host.wsMsgRateMap.set(ws, msgStamps);
  if (msgStamps.length > 50) {
    try {
      ws.close(4029, 'Rate limit exceeded');
    } catch {
      // ignore
    }
    return;
  }
  if (msgStamps.length > 25) {
    host.sendWs(ws, { type: 'error', message: 'Çok fazla istek gönderiyorsunuz.' });
    return;
  }

  let meta: HubSessionMeta;
  try {
    meta = ws.deserializeAttachment() as HubSessionMeta;
  } catch {
    return;
  }

  let msg: HubClientMessage;
  try {
    msg = JSON.parse(raw) as HubClientMessage;
  } catch {
    return;
  }

  if (msg.type === 'ping') {
    host.sendWs(ws, { type: 'pong' });
    return;
  }

  if (!meta?.authenticated) {
    if (nowMs - (meta?.connectedAt || 0) > WS_AUTH_TIMEOUT_MS) {
      try {
        ws.close(4001, 'Auth timeout');
      } catch {
        // ignore
      }
      return;
    }

    if (msg.type !== 'auth') {
      host.sendWs(ws, { type: 'error', message: 'Önce kimlik doğrulaması gerekli.' });
      try {
        ws.close(4001, 'Auth required');
      } catch {
        // ignore
      }
      return;
    }

    let user: StoredUser | null = null;
    let sessionId: string | undefined;

    if (msg.authToken) {
      const auth = await host.requireUser(msg.authToken);
      if (!auth.ok) {
        host.sendWs(ws, {
          type: 'kicked',
          reason: auth.error,
          ...(auth.status === 401 ? { revoked: true } : {}),
        });
        try {
          ws.close(auth.status === 403 ? 4003 : 4001, 'Unauthorized');
        } catch {
          // ignore
        }
        return;
      }
      user = auth.user;
      sessionId = auth.session?.sessionId;
    } else if (msg.ticket) {
      const verified = await host.consumeWsTicket(msg.ticket);
      if (!verified.ok || !verified.userId) {
        host.sendWs(ws, {
          type: 'kicked',
          reason: verified.error || 'Geçersiz oturum',
          ...(verified.status === 401 ? { revoked: true } : {}),
        });
        try {
          ws.close(verified.status === 403 ? 4003 : 4001, 'Unauthorized');
        } catch {
          // ignore
        }
        return;
      }
      user = await host.getUser(verified.userId);
      sessionId = verified.sessionId;
      if (!user) {
        host.sendWs(ws, { type: 'kicked', reason: 'Kullanıcı bulunamadı.', revoked: true });
        try {
          ws.close(4001, 'Unauthorized');
        } catch {
          // ignore
        }
        return;
      }
      if (host.isUserBanned(user)) {
        host.sendWs(ws, {
          type: 'kicked',
          reason: user.banReason || 'Hesabınız askıya alındı.',
        });
        try {
          ws.close(4003, 'Banned');
        } catch {
          // ignore
        }
        return;
      }
    } else {
      host.sendWs(ws, { type: 'kicked', reason: 'Oturum anahtarı eksik.', revoked: true });
      try {
        ws.close(4001, 'Unauthorized');
      } catch {
        // ignore
      }
      return;
    }

    const paint = msg.paint;
    if (paint && typeof paint.mobile === 'boolean' && Number.isInteger(paint.ms) && paint.ms > 0 && paint.ms <= 60000) {
      const bucket = paint.mobile ? host.paint.mobile : host.paint.desktop;
      bucket.count++;
      bucket.total += paint.ms;
    }
    ws.serializeAttachment({
      authenticated: true,
      connectedAt: meta?.connectedAt || nowMs,
      userId: user.userId,
      sessionId,
      ...(meta?.locationHint ? { locationHint: meta.locationHint } : {}),
    } satisfies HubSessionMeta);

    const online = host.getOnlineMap();
    const [friends, blockedUsers, openRooms, queueInfo] = await Promise.all([
      host.buildFriendsSummary(user, online),
      host.buildBlockedSummary(user),
      host.getPrunedOpenRooms(),
      host.getPrunedQueue(),
    ]);

    host.sendWs(ws, {
      type: 'hub_snapshot',
      siteConfig: await host.getPublicSiteConfig(),
      profile: toProfile(user),
      friends,
      incomingRequests: user.incomingRequests,
      blockedUsers,
      activeSessions: Math.max(1, user.sessionHashes.length),
      openRooms,
      queueCounts: queueInfo.counts,
    });

    await host.pushFriendsUpdate(user.friendIds, online);
    return;
  }

  if (msg.type === 'auth') return;

  const me = await host.getUser(meta.userId);
  if (!me) return;

  if (me.role === 'admin' && !isAdminAccountCode(me.accountCode, host.env)) {
    host.sendWs(ws, {
      type: 'kicked',
      reason: 'Yönetici kodu değiştirildi. Lütfen yeni kod ile tekrar giriş yapın.',
      revoked: true,
    });
    try {
      ws.close(4001, 'Admin code rotated');
    } catch {
      // ignore
    }
    return;
  }

  if (host.isUserBanned(me)) {
    host.sendWs(ws, {
      type: 'kicked',
      reason: me.banReason || 'Hesabınız askıya alındı.',
    });
    try {
      ws.close(4003, 'Banned');
    } catch {
      // ignore
    }
    return;
  }

  if (msg.type === 'presence_room') {
    if (!host.recordWsAction(ws, 'presence_room', 10, 30_000)) return;
    meta.activeRoomCode = msg.roomCode ? sanitizeText(msg.roomCode, 8).toUpperCase() : undefined;
    ws.serializeAttachment(meta);
    await host.pushFriendsUpdate(me.friendIds);
    return;
  }

  if (msg.type === 'send_invite') {
    if (!host.recordWsAction(ws, 'send_invite', 8, 60_000)) {
      host.sendWs(ws, { type: 'error', message: 'Çok sık davet gönderiyorsunuz. Kısa süre bekleyin.' });
      return;
    }
    const allowed = await host.checkRateLimit(`invite:${me.userId}`, 8, 60_000);
    if (!allowed) {
      host.sendWs(ws, { type: 'error', message: 'Çok sık davet gönderiyorsunuz. Kısa süre bekleyin.' });
      return;
    }

    const target = await host.getUser(msg.toUserId);
    if (!target) {
      host.sendWs(ws, { type: 'error', message: 'Davet edilecek kullanıcı bulunamadı.' });
      return;
    }

    if (me.blockedUserIds.includes(target.userId) || target.blockedUserIds.includes(me.userId)) {
      host.sendWs(ws, { type: 'error', message: 'Engelleme nedeniyle davet gönderilemiyor.' });
      return;
    }

    if (me.role !== 'admin' && !me.friendIds.includes(target.userId)) {
      host.sendWs(ws, { type: 'error', message: 'Yalnızca arkadaşlarınıza doğrudan maç daveti gönderebilirsiniz.' });
      return;
    }

    const rawInit = Number(msg.timeControl?.initialMs ?? 300_000);
    const rawInc = Number(msg.timeControl?.incrementMs ?? 3_000);
    const initialMs = Math.max(
      30_000,
      Math.min(7_200_000, Math.round(Number.isFinite(rawInit) ? rawInit : 300_000))
    );
    const incrementMs = Math.max(
      0,
      Math.min(120_000, Math.round(Number.isFinite(rawInc) ? rawInc : 3_000))
    );
    const colorPref: ColorPreference =
      msg.colorPref === 'w' || msg.colorPref === 'b' ? msg.colorPref : 'random';

    let roomCode = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateCode(6);
      const stub = getChessRoomStub(host.env, candidate, meta.locationHint);
      const res = await stub.initRoom({
        roomCode: candidate,
        timeControl: { initialMs, incrementMs },
        colorPref,
        isPublic: false,
        hostName: me.username,
        hostHandle: me.handle,
        hostTitle: me.title,
        hostRating: me.rating.rating,
      });
      if (res.ok) {
        roomCode = candidate;
        break;
      }
    }

    if (!roomCode) {
      host.sendWs(ws, { type: 'error', message: 'Davet odası oluşturulamadı.' });
      return;
    }

    const invite: GameInvite = {
      id: crypto.randomUUID(),
      fromUserId: me.userId,
      fromHandle: me.handle,
      toUserId: target.userId,
      roomCode,
      timeControl: { initialMs, incrementMs },
      createdAt: Date.now(),
    };

    const invites = (await host.storage.get<Record<string, GameInvite>>('invites')) ?? {};
    const now = Date.now();
    for (const [k, v] of Object.entries(invites)) {
      if (now - v.createdAt > INVITE_TTL_MS) delete invites[k];
    }
    invites[invite.id] = invite;
    await host.storage.put('invites', invites);

    const online = host.getOnlineMap();
    host.broadcastToUsers([target.userId], { type: 'game_invite', invite }, online);
    host.waitUntil(
      host.notifyUserPush(target.userId, {
        title: 'Maç Daveti',
        body: `${me.handle} seni satranç maçına davet etti!`,
        url: `/?room=${roomCode}`,
        tag: `invite-${invite.id}`,
      }).catch(() => {})
    );
    host.sendWs(ws, { type: 'invite_created', invite });
    return;
  }

  if (msg.type === 'decline_invite') {
    const invites = (await host.storage.get<Record<string, GameInvite>>('invites')) ?? {};
    const invite = invites[msg.inviteId];
    if (invite && invite.toUserId === me.userId) {
      delete invites[msg.inviteId];
      await host.storage.put('invites', invites);
      host.broadcastToUsers([invite.fromUserId], {
        type: 'invite_declined',
        inviteId: invite.id,
        byHandle: me.handle,
      });
    }
    return;
  }

  if (msg.type === 'queue_join') {
    if (!host.recordWsAction(ws, 'queue', 8, 30_000)) {
      host.sendWs(ws, { type: 'error', message: 'Kuyruk işlemlerini çok sık denediniz.' });
      return;
    }
    const siteCfg = await host.getPublicSiteConfig();
    if ((siteCfg.maintenance.enabled || siteCfg.maintenance.disableMatchmaking) && me.role !== 'admin') {
      host.sendWs(ws, {
        type: 'error',
        message: siteCfg.maintenance.message || 'Eşleştirme geçici olarak kapatıldı.',
      });
      return;
    }
    const { timeControl, timeKey } = normalizeTimeControl(msg.timeControl);

    const { queue } = await host.getPrunedQueue();
    const filtered = queue.filter((q) => q.userId !== me.userId);
    filtered.push({
      userId: me.userId,
      rating: me.rating.rating,
      rd: me.rating.rd,
      timeKey,
      timeControl,
      joinedAt: Date.now(),
      ...(meta.locationHint ? { locationHint: meta.locationHint } : {}),
    });
    await host.storage.put('match_queue', filtered);
    await host.tryMatchQueue();
    return;
  }

  if (msg.type === 'queue_leave') {
    if (!host.recordWsAction(ws, 'queue', 8, 30_000)) return;
    const { queue } = await host.getPrunedQueue();
    const filtered = queue.filter((q) => q.userId !== me.userId);
    await host.storage.put('match_queue', filtered);
    const counts: Record<string, number> = {};
    for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
    host.broadcastAll({ type: 'queue_counts', counts });
    host.sendWs(ws, { type: 'queue_counts', counts, activeKey: null });
    host.sendWs(ws, { type: 'queue_status', activeKey: null, searchRange: null });
  }
}

export async function handleHubDisconnect(host: RealtimeHost, ws: WebSocket): Promise<void> {
  let meta: HubSessionMeta | undefined;
  try {
    meta = ws.deserializeAttachment() as HubSessionMeta;
  } catch {
    return;
  }
  if (!meta?.authenticated || !meta.userId) return;

  const onlineAfter = host.getOnlineMap(ws);
  if (!onlineAfter.has(meta.userId)) {
    const rawQueue = (await host.storage.get<QueueEntry[]>('match_queue')) ?? [];
    const filtered = rawQueue.filter((q) => q.userId !== meta!.userId);
    if (filtered.length !== rawQueue.length) {
      await host.storage.put('match_queue', filtered);
      const counts: Record<string, number> = {};
      for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
      host.broadcastAll({ type: 'queue_counts', counts }, ws);
    }
  }

  const user = await host.getUser(meta.userId);
  if (user && user.friendIds.length > 0) {
    await host.pushFriendsUpdate(user.friendIds, onlineAfter);
  }
}
