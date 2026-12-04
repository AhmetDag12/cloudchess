import { DurableObject } from 'cloudflare:workers';
import type {
  CloudGameRecord,
  ColorPreference,
  FriendRequestItem,
  FriendSummary,
  GameInvite,
  HubClientMessage,
  HubServerMessage,
  OpenRoomListing,
  TimeControl,
  UserProfile,
  UserStats,
} from '../../shared/protocol';
import { generateCode, type Env } from './env';

interface StoredUser {
  userId: string;
  username: string;
  tag: string;
  handle: string;
  accountCode: string;
  authToken: string;
  createdAt: number;
  stats: UserStats;
  friendIds: string[];
  incomingRequests: FriendRequestItem[];
  outgoingRequestUserIds: string[];
}

interface HubSessionMeta {
  userId: string;
  activeRoomCode?: string;
}

interface QueueEntry {
  userId: string;
  timeKey: string;
  timeControl: TimeControl;
  joinedAt: number;
}

const MAX_GAMES_PER_USER = 50;
const ROOM_LISTING_TTL_MS = 2 * 60 * 60 * 1000;
const INVITE_TTL_MS = 10 * 60 * 1000;

function sanitizeUsername(raw: string): string {
  const cleaned = raw.replace(/[#\r\n\t]/g, '').trim().slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'Oyuncu';
}

function normalizeAccountCode(raw: string): string {
  const alnum = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (alnum.length === 10 && alnum.startsWith('CC')) {
    return `CC-${alnum.slice(2, 6)}-${alnum.slice(6, 10)}`;
  }
  return raw.trim().toUpperCase();
}

function toProfile(u: StoredUser): UserProfile {
  return {
    userId: u.userId,
    username: u.username,
    tag: u.tag,
    handle: u.handle,
    createdAt: u.createdAt,
    stats: u.stats,
  };
}

export class LobbyHub extends DurableObject<Env> {
  private async getUser(userId: string): Promise<StoredUser | null> {
    const u = await this.ctx.storage.get<StoredUser>(`u:${userId}`);
    return u ?? null;
  }

  private async saveUser(user: StoredUser): Promise<void> {
    await this.ctx.storage.put(`u:${user.userId}`, user);
  }

  private async resolveUserIdByToken(authToken: string): Promise<string | null> {
    if (!authToken) return null;
    const id = await this.ctx.storage.get<string>(`idx:token:${authToken}`);
    return id ?? null;
  }

  private async getUserByToken(authToken: string): Promise<StoredUser | null> {
    const id = await this.resolveUserIdByToken(authToken);
    if (!id) return null;
    return this.getUser(id);
  }

  private async generateUniqueTag(username: string): Promise<string> {
    const base = username.toLowerCase();
    for (let i = 0; i < 40; i++) {
      const n = 1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000);
      const tag = String(n);
      const existing = await this.ctx.storage.get<string>(`idx:handle:${base}#${tag}`);
      if (!existing) return tag;
    }
    const fallback = String(10000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 89999));
    return fallback;
  }

  private async generateUniqueAccountCode(): Promise<string> {
    for (let i = 0; i < 20; i++) {
      const code = `CC-${generateCode(4)}-${generateCode(4)}`;
      const existing = await this.ctx.storage.get<string>(`idx:code:${code}`);
      if (!existing) return code;
    }
    return `CC-${generateCode(4)}-${generateCode(5)}`;
  }

  private getOnlineMap(exclude?: WebSocket): Map<string, { sockets: WebSocket[]; activeRoomCode?: string }> {
    const map = new Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      let meta: HubSessionMeta | undefined;
      try {
        meta = ws.deserializeAttachment() as HubSessionMeta;
      } catch {
        continue;
      }
      if (!meta?.userId) continue;
      const entry = map.get(meta.userId) ?? { sockets: [], activeRoomCode: undefined };
      entry.sockets.push(ws);
      if (meta.activeRoomCode) entry.activeRoomCode = meta.activeRoomCode;
      map.set(meta.userId, entry);
    }
    return map;
  }

  private sendWs(ws: WebSocket, msg: HubServerMessage) {
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // Kapanan soket hatalarını yoksay
    }
  }

  private broadcastToUsers(
    userIds: string[],
    msg: HubServerMessage,
    onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>
  ) {
    const map = onlineMap ?? this.getOnlineMap();
    const payload = JSON.stringify(msg);
    for (const uid of userIds) {
      const entry = map.get(uid);
      if (!entry) continue;
      for (const ws of entry.sockets) {
        try {
          ws.send(payload);
        } catch {
          // ignore closed
        }
      }
    }
  }

  private broadcastAll(msg: HubServerMessage, exclude?: WebSocket) {
    const payload = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === exclude) continue;
      try {
        ws.send(payload);
      } catch {
        // ignore closed
      }
    }
  }

  private async buildFriendsSummary(
    user: StoredUser,
    onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>
  ): Promise<FriendSummary[]> {
    const map = onlineMap ?? this.getOnlineMap();
    const list: FriendSummary[] = [];
    for (const fid of user.friendIds) {
      const f = await this.getUser(fid);
      if (!f) continue;
      const live = map.get(fid);
      list.push({
        userId: f.userId,
        username: f.username,
        tag: f.tag,
        handle: f.handle,
        online: Boolean(live && live.sockets.length > 0),
        activeRoomCode: live?.activeRoomCode,
        stats: f.stats,
      });
    }
    list.sort((a, b) => Number(b.online) - Number(a.online) || a.username.localeCompare(b.username));
    return list;
  }

  private async pushFriendsUpdate(
    userIds: string[],
    onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>
  ) {
    const map = onlineMap ?? this.getOnlineMap();
    for (const uid of new Set(userIds)) {
      const entry = map.get(uid);
      if (!entry || entry.sockets.length === 0) continue;
      const u = await this.getUser(uid);
      if (!u) continue;
      const friends = await this.buildFriendsSummary(u, map);
      const msg: HubServerMessage = {
        type: 'friends_updated',
        friends,
        incomingRequests: u.incomingRequests,
      };
      for (const ws of entry.sockets) {
        this.sendWs(ws, msg);
      }
    }
  }

  private async getPrunedOpenRooms(): Promise<OpenRoomListing[]> {
    const map = (await this.ctx.storage.get<Record<string, OpenRoomListing>>('open_rooms')) ?? {};
    const now = Date.now();
    let changed = false;
    for (const [code, item] of Object.entries(map)) {
      if (now - item.createdAt > ROOM_LISTING_TTL_MS) {
        delete map[code];
        changed = true;
      }
    }
    if (changed) await this.ctx.storage.put('open_rooms', map);
    return Object.values(map).sort((a, b) => {
      if (a.status !== b.status) return a.status === 'waiting' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });
  }

  private async getPrunedQueue(exclude?: WebSocket): Promise<{ queue: QueueEntry[]; counts: Record<string, number> }> {
    const online = this.getOnlineMap(exclude);
    const raw = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
    const queue = raw.filter((q) => online.has(q.userId));
    if (queue.length !== raw.length) {
      await this.ctx.storage.put('match_queue', queue);
    }
    const counts: Record<string, number> = {};
    for (const q of queue) {
      counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
    }
    return { queue, counts };
  }

  // --- RPC API ---

  async registerUser(usernameRaw: string): Promise<{
    ok: true;
    authToken: string;
    accountCode: string;
    profile: UserProfile;
  }> {
    const username = sanitizeUsername(usernameRaw);
    const tag = await this.generateUniqueTag(username);
    const handle = `${username}#${tag}`;
    const userId = crypto.randomUUID();
    const authToken = crypto.randomUUID();
    const accountCode = await this.generateUniqueAccountCode();

    const user: StoredUser = {
      userId,
      username,
      tag,
      handle,
      accountCode,
      authToken,
      createdAt: Date.now(),
      stats: { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
      friendIds: [],
      incomingRequests: [],
      outgoingRequestUserIds: [],
    };

    await this.ctx.storage.put(`u:${userId}`, user);
    await this.ctx.storage.put(`idx:token:${authToken}`, userId);
    await this.ctx.storage.put(`idx:code:${accountCode}`, userId);
    await this.ctx.storage.put(`idx:handle:${handle.toLowerCase()}`, userId);

    return { ok: true, authToken, accountCode, profile: toProfile(user) };
  }

  async loginWithCode(codeRaw: string): Promise<{
    ok: boolean;
    status: number;
    authToken?: string;
    accountCode?: string;
    profile?: UserProfile;
    error?: string;
  }> {
    const normalized = normalizeAccountCode(codeRaw);
    if (!normalized) {
      return { ok: false, status: 400, error: 'Geçerli bir hesap kodu girin.' };
    }
    const userId = await this.ctx.storage.get<string>(`idx:code:${normalized}`);
    if (!userId) {
      return { ok: false, status: 404, error: 'Bu koda ait hesap bulunamadı.' };
    }
    const user = await this.getUser(userId);
    if (!user) {
      return { ok: false, status: 404, error: 'Hesap kaydı bulunamadı.' };
    }
    return {
      ok: true,
      status: 200,
      authToken: user.authToken,
      accountCode: user.accountCode,
      profile: toProfile(user),
    };
  }

  async getMe(authToken: string): Promise<{
    ok: boolean;
    status: number;
    accountCode?: string;
    profile?: UserProfile;
    friends?: FriendSummary[];
    incomingRequests?: FriendRequestItem[];
    error?: string;
  }> {
    const user = await this.getUserByToken(authToken);
    if (!user) return { ok: false, status: 401, error: 'Oturum geçersiz.' };
    const friends = await this.buildFriendsSummary(user);
    return {
      ok: true,
      status: 200,
      accountCode: user.accountCode,
      profile: toProfile(user),
      friends,
      incomingRequests: user.incomingRequests,
    };
  }

  async updateUsername(
    authToken: string,
    usernameRaw: string
  ): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
    const user = await this.getUserByToken(authToken);
    if (!user) return { ok: false, status: 401, error: 'Oturum geçersiz.' };

    const username = sanitizeUsername(usernameRaw);
    if (username === user.username) {
      return { ok: true, status: 200, profile: toProfile(user) };
    }

    const oldHandleKey = `idx:handle:${user.handle.toLowerCase()}`;
    const candidateKey = `idx:handle:${username.toLowerCase()}#${user.tag}`;
    const candidateOwner = await this.ctx.storage.get<string>(candidateKey);
    const nextTag = !candidateOwner || candidateOwner === user.userId
      ? user.tag
      : await this.generateUniqueTag(username);

    await this.ctx.storage.delete(oldHandleKey);
    user.username = username;
    user.tag = nextTag;
    user.handle = `${username}#${nextTag}`;
    await this.saveUser(user);
    await this.ctx.storage.put(`idx:handle:${user.handle.toLowerCase()}`, user.userId);

    await this.pushFriendsUpdate([user.userId, ...user.friendIds]);
    return { ok: true, status: 200, profile: toProfile(user) };
  }

  async getFriendsData(authToken: string): Promise<{
    ok: boolean;
    status: number;
    friends?: FriendSummary[];
    incomingRequests?: FriendRequestItem[];
    error?: string;
  }> {
    const user = await this.getUserByToken(authToken);
    if (!user) return { ok: false, status: 401, error: 'Oturum geçersiz.' };
    const friends = await this.buildFriendsSummary(user);
    return {
      ok: true,
      status: 200,
      friends,
      incomingRequests: user.incomingRequests,
    };
  }

  async sendFriendRequest(
    authToken: string,
    targetQueryRaw: string
  ): Promise<{ ok: boolean; status: number; message?: string; error?: string }> {
    const me = await this.getUserByToken(authToken);
    if (!me) return { ok: false, status: 401, error: 'Oturum geçersiz.' };

    const query = targetQueryRaw.trim();
    if (!query) return { ok: false, status: 400, error: 'Kullanıcı adı veya etiket girin.' };

    let target: StoredUser | null = null;
    const directId = await this.ctx.storage.get<string>(`idx:handle:${query.toLowerCase()}`);
    if (directId) {
      target = await this.getUser(directId);
    } else if (!query.includes('#')) {
      const entries = await this.ctx.storage.list<StoredUser>({ prefix: 'u:' });
      const matches: StoredUser[] = [];
      const lower = query.toLowerCase();
      for (const u of entries.values()) {
        if (u.username.toLowerCase() === lower) matches.push(u);
      }
      if (matches.length === 1) {
        target = matches[0];
      } else if (matches.length > 1) {
        return {
          ok: false,
          status: 409,
          error: `Birden fazla "${query}" kullanıcısı var. Lütfen #etiket ile yazın (örn: ${query}#1234).`,
        };
      }
    }

    if (!target) {
      return {
        ok: false,
        status: 404,
        error: 'Kullanıcı bulunamadı. Örnek format: Ahmet#4821',
      };
    }

    if (target.userId === me.userId) {
      return { ok: false, status: 400, error: 'Kendinizi arkadaş olarak ekleyemezsiniz.' };
    }

    if (me.friendIds.includes(target.userId)) {
      return { ok: false, status: 400, error: `${target.handle} zaten arkadaşınız.` };
    }

    // Karşı taraf zaten bize istek atmışsa otomatik kabul et
    const mutualIdx = me.incomingRequests.findIndex((r) => r.fromUserId === target!.userId);
    if (mutualIdx >= 0) {
      me.incomingRequests.splice(mutualIdx, 1);
      if (!me.friendIds.includes(target.userId)) me.friendIds.push(target.userId);
      if (!target.friendIds.includes(me.userId)) target.friendIds.push(me.userId);
      target.outgoingRequestUserIds = target.outgoingRequestUserIds.filter((id) => id !== me.userId);
      await this.saveUser(me);
      await this.saveUser(target);
      await this.pushFriendsUpdate([me.userId, target.userId]);
      return { ok: true, status: 200, message: `${target.handle} ile arkadaş oldunuz!` };
    }

    if (target.incomingRequests.some((r) => r.fromUserId === me.userId)) {
      return { ok: true, status: 200, message: `${target.handle} kullanıcısına istek zaten gönderildi.` };
    }

    target.incomingRequests.push({
      fromUserId: me.userId,
      fromUsername: me.username,
      fromHandle: me.handle,
      createdAt: Date.now(),
    });
    if (!me.outgoingRequestUserIds.includes(target.userId)) {
      me.outgoingRequestUserIds.push(target.userId);
    }

    await this.saveUser(target);
    await this.saveUser(me);
    await this.pushFriendsUpdate([target.userId]);

    return { ok: true, status: 200, message: `${target.handle} kullanıcısına arkadaşlık isteği gönderildi.` };
  }

  async respondFriendRequest(
    authToken: string,
    fromUserId: string,
    accept: boolean
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const me = await this.getUserByToken(authToken);
    if (!me) return { ok: false, status: 401, error: 'Oturum geçersiz.' };

    me.incomingRequests = me.incomingRequests.filter((r) => r.fromUserId !== fromUserId);
    const sender = await this.getUser(fromUserId);
    if (sender) {
      sender.outgoingRequestUserIds = sender.outgoingRequestUserIds.filter((id) => id !== me.userId);
      if (accept) {
        if (!me.friendIds.includes(sender.userId)) me.friendIds.push(sender.userId);
        if (!sender.friendIds.includes(me.userId)) sender.friendIds.push(me.userId);
      }
      await this.saveUser(sender);
    }
    await this.saveUser(me);
    await this.pushFriendsUpdate(sender ? [me.userId, sender.userId] : [me.userId]);
    return { ok: true, status: 200 };
  }

  async removeFriend(
    authToken: string,
    friendUserId: string
  ): Promise<{ ok: boolean; status: number; error?: string }> {
    const me = await this.getUserByToken(authToken);
    if (!me) return { ok: false, status: 401, error: 'Oturum geçersiz.' };

    me.friendIds = me.friendIds.filter((id) => id !== friendUserId);
    await this.saveUser(me);

    const other = await this.getUser(friendUserId);
    if (other) {
      other.friendIds = other.friendIds.filter((id) => id !== me.userId);
      await this.saveUser(other);
    }

    await this.pushFriendsUpdate(other ? [me.userId, other.userId] : [me.userId]);
    return { ok: true, status: 200 };
  }

  async getUserProfileAndGames(targetUserId: string): Promise<{
    ok: boolean;
    status: number;
    profile?: UserProfile;
    games?: CloudGameRecord[];
    online?: boolean;
    activeRoomCode?: string;
    error?: string;
  }> {
    const user = await this.getUser(targetUserId);
    if (!user) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
    const games = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${targetUserId}`)) ?? [];
    const online = this.getOnlineMap().get(targetUserId);
    return {
      ok: true,
      status: 200,
      profile: toProfile(user),
      games,
      online: Boolean(online && online.sockets.length > 0),
      activeRoomCode: online?.activeRoomCode,
    };
  }

  async recordFinishedGame(game: CloudGameRecord): Promise<void> {
    await this.ctx.storage.put(`game:${game.id}`, game);

    const participants = new Map<string, 'w' | 'b'>();
    if (game.white.userId) participants.set(game.white.userId, 'w');
    if (game.black.userId && game.black.userId !== game.white.userId) {
      participants.set(game.black.userId, 'b');
    }

    const updatedIds: string[] = [];
    for (const [uid, side] of participants.entries()) {
      const user = await this.getUser(uid);
      if (!user) continue;

      if (game.result !== '*') {
        user.stats.gamesPlayed += 1;
        if (game.result === '1/2-1/2') {
          user.stats.draws += 1;
        } else if ((game.result === '1-0' && side === 'w') || (game.result === '0-1' && side === 'b')) {
          user.stats.wins += 1;
        } else {
          user.stats.losses += 1;
        }
        await this.saveUser(user);
      }

      const existing = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${uid}`)) ?? [];
      const next = [game, ...existing.filter((g) => g.id !== game.id)].slice(0, MAX_GAMES_PER_USER);
      await this.ctx.storage.put(`games:${uid}`, next);
      updatedIds.push(uid, ...user.friendIds);
    }

    if (updatedIds.length > 0) {
      await this.pushFriendsUpdate(updatedIds);
    }
  }

  async updateGameAccuracy(
    gameId: string,
    whiteAccuracy: number,
    blackAccuracy: number,
    opening?: string
  ): Promise<boolean> {
    const game = await this.ctx.storage.get<CloudGameRecord>(`game:${gameId}`);
    if (!game) return false;
    const wAcc = Number(Math.max(0, Math.min(100, whiteAccuracy)).toFixed(1));
    const bAcc = Number(Math.max(0, Math.min(100, blackAccuracy)).toFixed(1));
    const cleanOpening = opening ? opening.trim().slice(0, 120) : game.opening;
    game.whiteAccuracy = wAcc;
    game.blackAccuracy = bAcc;
    if (cleanOpening) game.opening = cleanOpening;
    await this.ctx.storage.put(`game:${gameId}`, game);

    const uids = new Set<string>();
    if (game.white.userId) uids.add(game.white.userId);
    if (game.black.userId) uids.add(game.black.userId);

    for (const uid of uids) {
      const list = (await this.ctx.storage.get<CloudGameRecord[]>(`games:${uid}`)) ?? [];
      const next = list.map((g) =>
        g.id === gameId
          ? {
              ...g,
              whiteAccuracy: wAcc,
              blackAccuracy: bAcc,
              ...(cleanOpening ? { opening: cleanOpening } : {}),
            }
          : g
      );
      await this.ctx.storage.put(`games:${uid}`, next);
    }
    return true;
  }

  async upsertRoomListing(listing: OpenRoomListing): Promise<void> {
    const map = (await this.ctx.storage.get<Record<string, OpenRoomListing>>('open_rooms')) ?? {};
    map[listing.roomCode] = listing;
    await this.ctx.storage.put('open_rooms', map);
    const rooms = await this.getPrunedOpenRooms();
    this.broadcastAll({ type: 'open_rooms', rooms });
  }

  async removeRoomListing(roomCode: string): Promise<void> {
    const map = (await this.ctx.storage.get<Record<string, OpenRoomListing>>('open_rooms')) ?? {};
    if (map[roomCode]) {
      delete map[roomCode];
      await this.ctx.storage.put('open_rooms', map);
      const rooms = await this.getPrunedOpenRooms();
      this.broadcastAll({ type: 'open_rooms', rooms });
    }
  }

  async getOpenRooms(): Promise<OpenRoomListing[]> {
    return this.getPrunedOpenRooms();
  }

  // --- WebSocket Hub ---

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const authToken = url.searchParams.get('authToken') || '';
    const user = await this.getUserByToken(authToken);
    if (!user) {
      return new Response('Geçersiz oturum', { status: 401 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ userId: user.userId } satisfies HubSessionMeta);

    const online = this.getOnlineMap();
    const friends = await this.buildFriendsSummary(user, online);
    const openRooms = await this.getPrunedOpenRooms();
    const { counts } = await this.getPrunedQueue();

    this.sendWs(server, {
      type: 'hub_snapshot',
      profile: toProfile(user),
      friends,
      incomingRequests: user.incomingRequests,
      openRooms,
      queueCounts: counts,
    });

    await this.pushFriendsUpdate(user.friendIds, online);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string') return;
    let meta: HubSessionMeta;
    try {
      meta = ws.deserializeAttachment() as HubSessionMeta;
    } catch {
      return;
    }
    const me = await this.getUser(meta.userId);
    if (!me) return;

    let msg: HubClientMessage;
    try {
      msg = JSON.parse(raw) as HubClientMessage;
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      this.sendWs(ws, { type: 'pong' });
      return;
    }

    if (msg.type === 'presence_room') {
      meta.activeRoomCode = msg.roomCode || undefined;
      ws.serializeAttachment(meta);
      await this.pushFriendsUpdate(me.friendIds);
      return;
    }

    if (msg.type === 'send_invite') {
      const target = await this.getUser(msg.toUserId);
      if (!target) {
        this.sendWs(ws, { type: 'error', message: 'Davet edilecek kullanıcı bulunamadı.' });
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
        const id = this.env.CHESS_ROOM.idFromName(candidate);
        const stub = this.env.CHESS_ROOM.get(id);
        const res = await stub.initRoom({
          roomCode: candidate,
          timeControl: { initialMs, incrementMs },
          colorPref,
          isPublic: false,
          hostName: me.username,
          hostHandle: me.handle,
        });
        if (res.ok) {
          roomCode = candidate;
          break;
        }
      }

      if (!roomCode) {
        this.sendWs(ws, { type: 'error', message: 'Davet odası oluşturulamadı.' });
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

      const invites = (await this.ctx.storage.get<Record<string, GameInvite>>('invites')) ?? {};
      const now = Date.now();
      for (const [k, v] of Object.entries(invites)) {
        if (now - v.createdAt > INVITE_TTL_MS) delete invites[k];
      }
      invites[invite.id] = invite;
      await this.ctx.storage.put('invites', invites);

      const online = this.getOnlineMap();
      this.broadcastToUsers([target.userId], { type: 'game_invite', invite }, online);
      this.sendWs(ws, { type: 'invite_created', invite });
      return;
    }

    if (msg.type === 'decline_invite') {
      const invites = (await this.ctx.storage.get<Record<string, GameInvite>>('invites')) ?? {};
      const invite = invites[msg.inviteId];
      if (invite && invite.toUserId === me.userId) {
        delete invites[msg.inviteId];
        await this.ctx.storage.put('invites', invites);
        this.broadcastToUsers([invite.fromUserId], {
          type: 'invite_declined',
          inviteId: invite.id,
          byHandle: me.handle,
        });
      }
      return;
    }

    if (msg.type === 'queue_join') {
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
      const timeKey = (msg.timeKey || `${initialMs}+${incrementMs}`).slice(0, 32);

      const { queue } = await this.getPrunedQueue();
      const filtered = queue.filter((q) => q.userId !== me.userId);
      const opponentIdx = filtered.findIndex((q) => q.timeKey === timeKey);

      if (opponentIdx >= 0) {
        const opponent = filtered.splice(opponentIdx, 1)[0];
        await this.ctx.storage.put('match_queue', filtered);

        let roomCode = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateCode(6);
          const id = this.env.CHESS_ROOM.idFromName(candidate);
          const stub = this.env.CHESS_ROOM.get(id);
          const res = await stub.initRoom({
            roomCode: candidate,
            timeControl: { initialMs, incrementMs },
            colorPref: 'random',
            isPublic: false,
            hostName: me.username,
            hostHandle: me.handle,
          });
          if (res.ok) {
            roomCode = candidate;
            break;
          }
        }

        const counts: Record<string, number> = {};
        for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
        this.broadcastAll({ type: 'queue_counts', counts, activeKey: null });

        if (roomCode) {
          const online = this.getOnlineMap();
          this.broadcastToUsers(
            [me.userId, opponent.userId],
            { type: 'match_found', roomCode, timeControl: { initialMs, incrementMs } },
            online
          );
        } else {
          this.sendWs(ws, { type: 'error', message: 'Eşleştirme odası oluşturulamadı.' });
        }
        return;
      }

      filtered.push({
        userId: me.userId,
        timeKey,
        timeControl: { initialMs, incrementMs },
        joinedAt: Date.now(),
      });
      await this.ctx.storage.put('match_queue', filtered);

      const counts: Record<string, number> = {};
      for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
      this.broadcastAll({ type: 'queue_counts', counts });
      this.sendWs(ws, { type: 'queue_counts', counts, activeKey: timeKey });
      return;
    }

    if (msg.type === 'queue_leave') {
      const { queue } = await this.getPrunedQueue();
      const filtered = queue.filter((q) => q.userId !== me.userId);
      await this.ctx.storage.put('match_queue', filtered);
      const counts: Record<string, number> = {};
      for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
      this.broadcastAll({ type: 'queue_counts', counts });
      this.sendWs(ws, { type: 'queue_counts', counts, activeKey: null });
    }
  }

  private async handleDisconnect(ws: WebSocket) {
    let meta: HubSessionMeta | undefined;
    try {
      meta = ws.deserializeAttachment() as HubSessionMeta;
    } catch {
      return;
    }
    if (!meta?.userId) return;

    const onlineAfter = this.getOnlineMap(ws);
    if (!onlineAfter.has(meta.userId)) {
      const rawQueue = (await this.ctx.storage.get<QueueEntry[]>('match_queue')) ?? [];
      const filtered = rawQueue.filter((q) => q.userId !== meta!.userId);
      if (filtered.length !== rawQueue.length) {
        await this.ctx.storage.put('match_queue', filtered);
        const counts: Record<string, number> = {};
        for (const q of filtered) counts[q.timeKey] = (counts[q.timeKey] ?? 0) + 1;
        this.broadcastAll({ type: 'queue_counts', counts }, ws);
      }
    }

    const user = await this.getUser(meta.userId);
    if (user && user.friendIds.length > 0) {
      await this.pushFriendsUpdate(user.friendIds, onlineAfter);
    }
  }

  async webSocketClose(ws: WebSocket) {
    await this.handleDisconnect(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.handleDisconnect(ws);
  }
}
