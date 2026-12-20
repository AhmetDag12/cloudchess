import type {
  BlockedUserSummary,
  CloudGameRecord,
  FriendRequestItem,
  FriendSummary,
  HubServerMessage,
  OpenRoomListing,
  PublicUserProfile,
  RatingHistoryPoint,
} from '../../../shared/protocol';
import { isAdminAccountCode, sanitizeRegisteredUsername, sanitizeText, type Env } from '../env';
import type { HubSqlIndex } from '../hubIndex';
import {
  toProfile,
  type OnlineEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type StoredUser,
} from './types';

export interface SocialHost {
  storage: DurableObjectStorage;
  env: Env;
  hubIndex: HubSqlIndex;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  saveUser(user: StoredUser): Promise<void>;
  isUserBanned(user: StoredUser): boolean;
  getOnlineMap(): Map<string, OnlineEntry>;
  getOpenRoomsMap(): Promise<Record<string, OpenRoomListing>>;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  sendWs(ws: WebSocket, msg: HubServerMessage): void;
}

export async function buildBlockedSummary(host: SocialHost, user: StoredUser): Promise<BlockedUserSummary[]> {
  const out: BlockedUserSummary[] = [];
  for (const bid of user.blockedUserIds) {
    const b = await host.getUser(bid);
    if (b) out.push({ userId: b.userId, handle: b.handle });
  }
  return out;
}

export async function buildFriendsSummary(host: SocialHost,
  user: StoredUser,
  onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>,
  openRoomsMap?: Record<string, OpenRoomListing>
): Promise<FriendSummary[]> {
  const map = onlineMap ?? host.getOnlineMap();
  const openMap = openRoomsMap ?? (await host.getOpenRoomsMap());
  const list: FriendSummary[] = [];
  for (const fid of user.friendIds) {
    const f = await host.getUser(fid);
    if (!f) continue;
    const live = map.get(fid);
    const visibleRoom =
      live?.activeRoomCode && openMap[live.activeRoomCode] ? live.activeRoomCode : undefined;
    list.push({
      userId: f.userId,
      username: f.username,
      tag: f.tag,
      handle: f.handle,
      title: f.title,
      rating: f.rating.rating,
      rd: f.rating.rd,
      online: Boolean(live && live.sockets.length > 0),
      activeRoomCode: visibleRoom,
      stats: f.stats,
    });
  }
  list.sort(
    (a, b) => Number(b.online) - Number(a.online) || a.username.localeCompare(b.username)
  );
  return list;
}

export async function pushFriendsUpdate(host: SocialHost,
  userIds: string[],
  onlineMap?: Map<string, { sockets: WebSocket[]; activeRoomCode?: string }>
) {
  const map = onlineMap ?? host.getOnlineMap();
  const openMap = await host.getOpenRoomsMap();
  for (const uid of new Set(userIds)) {
    const entry = map.get(uid);
    if (!entry || entry.sockets.length === 0) continue;
    const u = await host.getUser(uid);
    if (!u) continue;
    const [friends, blockedUsers] = await Promise.all([
      buildFriendsSummary(host, u, map, openMap),
      buildBlockedSummary(host, u),
    ]);
    const msg: HubServerMessage = {
      type: 'friends_updated',
      friends,
      incomingRequests: u.incomingRequests,
      blockedUsers,
    };
    for (const ws of entry.sockets) {
      host.sendWs(ws, msg);
    }
  }
}


export async function getFriendsData(host: SocialHost, authToken: string): Promise<{
  ok: boolean;
  status: number;
  friends?: FriendSummary[];
  incomingRequests?: FriendRequestItem[];
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user } = auth;
  const friends = await buildFriendsSummary(host, user);
  return {
    ok: true,
    status: 200,
    friends,
    incomingRequests: user.incomingRequests,
  };
}

export async function sendFriendRequest(host: SocialHost,
  authToken: string,
  targetQueryRaw: string
): Promise<{ ok: boolean; status: number; message?: string; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const me = auth.user;

  const allowed = await host.checkRateLimit(`friendreq:${me.userId}`, 15, 60_000);
  if (!allowed) {
    return { ok: false, status: 429, error: 'Çok hızlı arkadaşlık isteği gönderiyorsunuz.' };
  }

  const query = sanitizeText(targetQueryRaw, 30);
  if (!query) return { ok: false, status: 400, error: 'Kullanıcı adı veya etiket girin.' };

  let target: StoredUser | null = null;
  const directId = await host.storage.get<string>(`idx:handle:${query.toLowerCase()}`);
  if (directId) {
    target = await host.getUser(directId);
  } else if (!query.includes('#')) {
    const lower = query.toLowerCase();
    let ids = host.hubIndex.findUserIdsByUsernameLower(lower, 2);
    if (ids.length === 0) {
      ids = (await host.storage.get<string[]>(`idx:uname:${lower}`)) ?? [];
    }

    if (ids.length === 1) {
      target = await host.getUser(ids[0]);
    } else if (ids.length > 1) {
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

  if (me.blockedUserIds.includes(target.userId) || target.blockedUserIds.includes(me.userId)) {
    return {
      ok: false,
      status: 403,
      error: 'Engelleme nedeniyle bu kullanıcıya arkadaşlık isteği gönderilemiyor.',
    };
  }

  const mutualIdx = me.incomingRequests.findIndex((r) => r.fromUserId === target!.userId);
  if (mutualIdx >= 0) {
    me.incomingRequests.splice(mutualIdx, 1);
    if (!me.friendIds.includes(target.userId)) me.friendIds.push(target.userId);
    if (!target.friendIds.includes(me.userId)) target.friendIds.push(me.userId);
    target.outgoingRequestUserIds = target.outgoingRequestUserIds.filter((id) => id !== me.userId);
    await host.saveUser(me);
    await host.saveUser(target);
    await pushFriendsUpdate(host, [me.userId, target.userId]);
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

  await host.saveUser(target);
  await host.saveUser(me);
  await pushFriendsUpdate(host, [target.userId]);

  return { ok: true, status: 200, message: `${target.handle} kullanıcısına arkadaşlık isteği gönderildi.` };
}

export async function respondFriendRequest(host: SocialHost,
  authToken: string,
  fromUserId: string,
  accept: boolean
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const me = auth.user;

  me.incomingRequests = me.incomingRequests.filter((r) => r.fromUserId !== fromUserId);
  const sender = await host.getUser(fromUserId);
  if (sender) {
    sender.outgoingRequestUserIds = sender.outgoingRequestUserIds.filter((id) => id !== me.userId);
    if (
      accept &&
      !me.blockedUserIds.includes(sender.userId) &&
      !sender.blockedUserIds.includes(me.userId)
    ) {
      if (!me.friendIds.includes(sender.userId)) me.friendIds.push(sender.userId);
      if (!sender.friendIds.includes(me.userId)) sender.friendIds.push(me.userId);
    }
    await host.saveUser(sender);
  }
  await host.saveUser(me);
  await pushFriendsUpdate(host, sender ? [me.userId, sender.userId] : [me.userId]);
  return { ok: true, status: 200 };
}

export async function removeFriend(host: SocialHost,
  authToken: string,
  friendUserId: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const me = auth.user;

  me.friendIds = me.friendIds.filter((id) => id !== friendUserId);
  await host.saveUser(me);

  const other = await host.getUser(friendUserId);
  if (other) {
    other.friendIds = other.friendIds.filter((id) => id !== me.userId);
    await host.saveUser(other);
  }

  await pushFriendsUpdate(host, other ? [me.userId, other.userId] : [me.userId]);
  return { ok: true, status: 200 };
}

export async function blockUser(host: SocialHost,
  authToken: string,
  targetUserId: string
): Promise<{
  ok: boolean;
  status: number;
  blockedUsers?: BlockedUserSummary[];
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const me = auth.user;
  if (targetUserId === me.userId) {
    return { ok: false, status: 400, error: 'Kendinizi engelleyemezsiniz.' };
  }

  const target = await host.getUser(targetUserId);
  if (!target) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
  if (target.role === 'admin' || isAdminAccountCode(target.accountCode, host.env)) {
    return { ok: false, status: 403, error: 'Yöneticiler engellenemez.' };
  }

  if (!me.blockedUserIds.includes(target.userId)) {
    me.blockedUserIds = [target.userId, ...me.blockedUserIds].slice(0, 200);
  }

  me.friendIds = me.friendIds.filter((id) => id !== target.userId);
  me.incomingRequests = me.incomingRequests.filter((r) => r.fromUserId !== target.userId);
  me.outgoingRequestUserIds = me.outgoingRequestUserIds.filter((id) => id !== target.userId);

  target.friendIds = target.friendIds.filter((id) => id !== me.userId);
  target.incomingRequests = target.incomingRequests.filter((r) => r.fromUserId !== me.userId);
  target.outgoingRequestUserIds = target.outgoingRequestUserIds.filter((id) => id !== me.userId);

  await host.saveUser(me);
  await host.saveUser(target);
  await pushFriendsUpdate(host, [me.userId, target.userId]);

  return {
    ok: true,
    status: 200,
    blockedUsers: await buildBlockedSummary(host, me),
  };
}

export async function unblockUser(host: SocialHost,
  authToken: string,
  targetUserId: string
): Promise<{
  ok: boolean;
  status: number;
  blockedUsers?: BlockedUserSummary[];
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const me = auth.user;

  me.blockedUserIds = me.blockedUserIds.filter((id) => id !== targetUserId);
  await host.saveUser(me);
  await pushFriendsUpdate(host, [me.userId]);

  return {
    ok: true,
    status: 200,
    blockedUsers: await buildBlockedSummary(host, me),
  };
}

export async function getUserProfileAndGames(host: SocialHost,
  authToken: string | null,
  targetIdOrHandle: string
): Promise<{
  ok: boolean;
  status: number;
  profile?: PublicUserProfile;
  games?: CloudGameRecord[];
  ratingHistory?: RatingHistoryPoint[];
  online?: boolean;
  activeRoomCode?: string;
  error?: string;
}> {
  let caller: StoredUser | null = null;
  if (authToken) {
    const auth = await host.requireUser(authToken);
    if (!auth.ok) return auth;
    caller = auth.user;
  }

  const rawTarget = targetIdOrHandle.trim();
  if (!rawTarget) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

  let resolvedUserId = rawTarget;
  if (rawTarget.includes('#')) {
    const lower = rawTarget.toLowerCase();
    const found =
      host.hubIndex.findUserIdByHandleLower(lower) ??
      (await host.storage.get<string>(`idx:handle:${lower}`));
    if (!found) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
    resolvedUserId = found;
  }

  const user = await host.getUser(resolvedUserId);
  if (!user) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

  const isSelf = caller?.userId === user.userId;
  const isAdmin = caller?.role === 'admin';

  if (host.isUserBanned(user) && !isAdmin) {
    return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };
  }
  if (caller && !isAdmin && user.blockedUserIds.includes(caller.userId)) {
    return { ok: false, status: 403, error: 'Bu kullanıcının profiline erişemezsiniz.' };
  }

  const rawGames = (await host.storage.get<CloudGameRecord[]>(`games:${user.userId}`)) ?? [];
  const games =
    isSelf || isAdmin
      ? rawGames
      : rawGames.map((g) => {
          if (caller) return { ...g, roomCode: '' };
          const { userId: _w, ...whiteRest } = g.white;
          const { userId: _b, ...blackRest } = g.black;
          return { ...g, roomCode: '', white: whiteRest, black: blackRest };
        });

  const online = host.getOnlineMap().get(user.userId);
  const openMap = await host.getOpenRoomsMap();
  const liveRoom = online?.activeRoomCode;
  const visibleRoomCode =
    liveRoom && (isSelf || isAdmin || Boolean(openMap[liveRoom])) ? liveRoom : undefined;

  const fullProfile = toProfile(user);
  const publicProfile: PublicUserProfile = caller
    ? fullProfile
    : (() => {
        const { userId: _omitted, ...rest } = fullProfile;
        return rest;
      })();

  return {
    ok: true,
    status: 200,
    profile: publicProfile,
    games,
    ratingHistory: user.ratingHistory ?? [],
    online: Boolean(online && online.sockets.length > 0),
    activeRoomCode: visibleRoomCode,
  };
}

