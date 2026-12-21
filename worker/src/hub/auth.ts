import type {
  BlockedUserSummary,
  FriendRequestItem,
  FriendSummary,
  HubServerMessage,
  PlayerTitle,
  UserProfile,
  UserRole,
} from '../../../shared/protocol.ts';
import type { Credentials } from '../account.ts';
import {
  isAdminAccountCode,
  normalizeAccountCode,
  sanitizeRegisteredUsername,
  type Env,
} from '../env.ts';
import { DEFAULT_RATING } from '../glicko2.ts';
import type { HubSqlIndex } from '../hubIndex.ts';
import {
  SESSION_ROTATE_AGE_MS,
  WS_TICKET_TTL_MS,
  newRecoveryCode,
  sha256Hex,
  toProfile,
  type HubSessionMeta,
  type RequireUserOptions,
  type RequireUserResult,
  type SessionRecord,
  type StoredUser,
} from './types.ts';

export interface AuthHost {
  storage: DurableObjectStorage;
  env: Env;
  hubIndex: HubSqlIndex;
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
  getWebSockets(): WebSocket[];
  sendWs(ws: WebSocket, msg: HubServerMessage): void;
  getUser(userId: string): Promise<StoredUser | null>;
  saveUser(user: StoredUser): Promise<void>;
  addUsernameIndex(username: string, userId: string): Promise<void>;
  removeUsernameIndex(username: string, userId: string): Promise<void>;
  generateUniqueTag(username: string): Promise<string>;
  generateUniqueAccountCode(): Promise<string>;
  createSession(user: StoredUser): Promise<{ token: string; session: SessionRecord }>;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  isUserBanned(user: StoredUser): boolean;
  isUserMuted(user: StoredUser): boolean;
  buildFriendsSummary(user: StoredUser): Promise<FriendSummary[]>;
  buildBlockedSummary(user: StoredUser): Promise<BlockedUserSummary[]>;
  pushFriendsUpdate(userIds: string[]): Promise<void>;
}

export async function createUserRecord(
  host: AuthHost,
  opts: {
    username: string;
    accountCode: string;
    role: UserRole;
    title?: PlayerTitle;
  }
): Promise<StoredUser> {
  const username = sanitizeRegisteredUsername(opts.username, {
    allowReserved: opts.role === 'admin',
  });
  const tag = await host.generateUniqueTag(username);
  const handle = `${username}#${tag}`;
  const userId = crypto.randomUUID();
  const now = Date.now();

  const user: StoredUser = {
    userId,
    username,
    tag,
    handle,
    accountCode: opts.accountCode,
    sessionHashes: [],
    blockedUserIds: [],
    title: opts.title,
    role: opts.role,
    rating: { ...DEFAULT_RATING },
    ratingHistory: [{ ts: now, rating: DEFAULT_RATING.rating, delta: 0 }],
    createdAt: now,
    stats: { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
    friendIds: [],
    incomingRequests: [],
    outgoingRequestUserIds: [],
  };

  await host.saveUser(user);
  await host.storage.put(`idx:code:${opts.accountCode}`, userId);
  await host.storage.put(`idx:handle:${handle.toLowerCase()}`, userId);
  await host.addUsernameIndex(username, userId);

  return user;
}

export async function recoverPassword(
  host: AuthHost,
  key: string,
  salt: string,
  digest: string,
  code?: string,
  token?: string
) {
  return host.blockConcurrencyWhile(async () => {
    const storage = host.storage;
    const index = 'identity:' + key;
    const entry = await storage.get<Credentials & { userId: string; recoveryHash?: string }>(index);
    const invalid = { ok: false, error: 'Bilgiler eşleşmedi veya kod artık geçerli değil.' };
    if (entry?.method !== 'password') return invalid;
    const user = await host.getUser(entry.userId);
    if (!user || host.isUserBanned(user) || user.role === 'admin') return invalid;
    const same = (a: string, b: string) =>
      a.length === b.length &&
      crypto.subtle.timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));
    if (!code) {
      if (!token || !same(entry.digest, digest)) return invalid;
      const auth = await host.requireUser(token);
      if (!auth.ok || auth.user.userId !== entry.userId) return invalid;
      const secret = newRecoveryCode();
      await storage.put(index, { ...entry, recoveryHash: await sha256Hex(secret) });
      return { ok: true, code: secret };
    }
    if (!entry.recoveryHash || !same(entry.recoveryHash, await sha256Hex(code))) return invalid;
    host.hubIndex.deleteSessionsByUser(user.userId);
    user.sessionHashes = [];
    if (user.authToken) {
      await storage.delete('idx:token:' + user.authToken);
      user.authToken = undefined;
    }
    await host.saveUser(user);
    await storage.put(index, { method: 'password', userId: user.userId, key, salt, digest });
    for (const ws of host.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() as HubSessionMeta | null;
        if (meta?.authenticated && meta.userId === user.userId) {
          host.sendWs(ws, { type: 'kicked', reason: 'Şifre değiştirildi.', revoked: true });
          ws.close(4001, 'Password reset');
        }
      } catch {
        // A disconnected socket must not interrupt revocation on other devices.
      }
    }
    return { ok: true };
  });
}

export async function passwordSalt(host: AuthHost, key: string) {
  const entry = await host.storage.get<Credentials>('identity:' + key);
  return entry?.method === 'password' ? entry.salt : undefined;
}

export async function authenticateAccount(
  host: AuthHost,
  credentials: Credentials,
  username: string,
  register: boolean,
  linkToken?: string,
  supportsRecovery = false
) {
  return host.blockConcurrencyWhile(() =>
    resolveAccount(host, credentials, username, register, linkToken, supportsRecovery)
  );
}

async function resolveAccount(
  host: AuthHost,
  credentials: Credentials,
  username: string,
  register: boolean,
  linkToken?: string,
  supportsRecovery = false
) {
  const storage = host.storage;
  const index = 'identity:' + credentials.key;
  const invalid = {
    ok: false,
    status: 401,
    error: 'Giriş bilgileri eşleşmedi. Hesabın yoksa önce kayıt ol.',
  };
  const conflict = { ok: false, status: 409, error: 'Bu giriş yöntemi zaten kullanımda.' };
  const existing = await storage.get<Credentials & { userId: string; recoveryHash?: string }>(index);
  let user: StoredUser | null;
  if (linkToken || register) {
    if (existing) return conflict;
    if (linkToken) {
      const auth = await host.requireUser(linkToken);
      if (!auth.ok) return auth;
      user = auth.user;
      if (await storage.get('method:' + user.userId)) return conflict;
    } else {
      user = await createUserRecord(host, {
        username,
        accountCode: await host.generateUniqueAccountCode(),
        role: 'user',
      });
    }
    // Keep the internal code for role checks, but retire code login upon migration.
    await storage.put({
      [index]: { ...credentials, userId: user.userId },
      ['method:' + user.userId]: credentials.key,
    });
  } else {
    if (!existing || existing.method !== credentials.method) return invalid;
    if (
      existing.method === 'password' &&
      (credentials.method !== 'password' ||
        !crypto.subtle.timingSafeEqual(
          new TextEncoder().encode(existing.digest),
          new TextEncoder().encode(credentials.digest)
        ))
    ) {
      return invalid;
    }
    user = await host.getUser(existing.userId);
    if (
      !user ||
      host.isUserBanned(user) ||
      (user.role === 'admin' && !isAdminAccountCode(user.accountCode, host.env))
    ) {
      return invalid;
    }
  }
  // Provision once after authentication, including the first login after a reset.
  // An ordinary login must never rotate an existing code.
  let recoveryCode: string | undefined;
  if (supportsRecovery && credentials.method === 'password' && user.role !== 'admin' && !existing?.recoveryHash) {
    recoveryCode = newRecoveryCode();
    await storage.put(index, {
      ...credentials,
      userId: user.userId,
      recoveryHash: await sha256Hex(recoveryCode),
    });
  }
  const { token } = await host.createSession(user);
  return {
    ok: true,
    status: 200,
    authToken: token,
    profile: toProfile(user),
    activeSessions: user.sessionHashes.length,
    loginMethod: credentials.method,
    recoveryCode,
  };
}

export async function loginWithCode(
  host: AuthHost,
  codeRaw: string
): Promise<{
  ok: boolean;
  status: number;
  authToken?: string;
  profile?: UserProfile;
  activeSessions?: number;
  error?: string;
}> {
  const normalized = normalizeAccountCode(codeRaw);
  if (!normalized) {
    return { ok: false, status: 400, error: 'Geçerli bir hesap kodu girin.' };
  }

  const isAdminCode = isAdminAccountCode(normalized, host.env);
  let userId = await host.storage.get<string>(`idx:code:${normalized}`);

  if (userId) {
    const existingByCode = await host.getUser(userId);
    if (existingByCode && existingByCode.role === 'admin' && !isAdminCode) {
      await host.storage.delete(`idx:code:${normalized}`);
      host.hubIndex.deleteSessionsByUser(existingByCode.userId);
      for (const h of existingByCode.sessionHashes) {
        host.hubIndex.deleteSession(h);
      }
      if (existingByCode.authToken) {
        await host.storage.delete(`idx:token:${existingByCode.authToken}`);
        existingByCode.authToken = undefined;
      }
      existingByCode.sessionHashes = [];
      await host.saveUser(existingByCode);
      for (const ws of host.getWebSockets()) {
        try {
          const meta = ws.deserializeAttachment() as HubSessionMeta;
          if (meta?.authenticated && meta.userId === existingByCode.userId) {
            host.sendWs(ws, {
              type: 'kicked',
              reason: 'Yönetici anahtarı yenilendi.',
              revoked: true,
            });
            ws.close(4001, 'Admin code rotated');
          }
        } catch {
          // ignore
        }
      }
      return { ok: false, status: 401, error: 'Bu yönetici kodu geçersiz kılındı.' };
    }
  }

  if (!userId && isAdminCode) {
    let rotatedAdmin: StoredUser | null = null;
    for (const adminId of host.hubIndex.findAdminUserIds()) {
      const raw = await host.getUser(adminId);
      if (raw && raw.role === 'admin' && !isAdminAccountCode(raw.accountCode, host.env)) {
        rotatedAdmin = raw;
        break;
      }
    }
    if (rotatedAdmin) {
      await host.storage.delete(`idx:code:${rotatedAdmin.accountCode}`);
      host.hubIndex.deleteSessionsByUser(rotatedAdmin.userId);
      for (const h of rotatedAdmin.sessionHashes) {
        host.hubIndex.deleteSession(h);
      }
      if (rotatedAdmin.authToken) {
        await host.storage.delete(`idx:token:${rotatedAdmin.authToken}`);
        rotatedAdmin.authToken = undefined;
      }
      for (const ws of host.getWebSockets()) {
        try {
          const meta = ws.deserializeAttachment() as HubSessionMeta;
          if (meta?.authenticated && meta.userId === rotatedAdmin.userId) {
            host.sendWs(ws, {
              type: 'kicked',
              reason: 'Yönetici anahtarı yenilendi.',
              revoked: true,
            });
            ws.close(4001, 'Admin code rotated');
          }
        } catch {
          // ignore
        }
      }
      rotatedAdmin.accountCode = normalized;
      rotatedAdmin.role = 'admin';
      rotatedAdmin.banned = false;
      rotatedAdmin.bannedUntil = undefined;
      rotatedAdmin.banReason = undefined;
      rotatedAdmin.mutedUntil = undefined;
      rotatedAdmin.sessionHashes = [];
      await host.storage.put(`idx:code:${normalized}`, rotatedAdmin.userId);
      await host.saveUser(rotatedAdmin);
      const { token } = await host.createSession(rotatedAdmin);
      return {
        ok: true,
        status: 200,
        authToken: token,
        profile: toProfile(rotatedAdmin),
        activeSessions: rotatedAdmin.sessionHashes.length,
      };
    }

    const adminUser = await createUserRecord(host, {
      username: 'Ahmet',
      accountCode: normalized,
      role: 'admin',
      title: 'GM',
    });
    const { token } = await host.createSession(adminUser);
    return {
      ok: true,
      status: 200,
      authToken: token,
      profile: toProfile(adminUser),
      activeSessions: adminUser.sessionHashes.length,
    };
  }

  if (!userId) {
    return { ok: false, status: 404, error: 'Bu koda ait hesap bulunamadı.' };
  }

  const user = await host.getUser(userId);
  if (!user) {
    return { ok: false, status: 404, error: 'Hesap kaydı bulunamadı.' };
  }

  if (await host.storage.get('method:' + user.userId)) {
    return { ok: false, status: 401, error: 'Bu hesabın eski kodu artık geçersiz.' };
  }

  if (host.isUserBanned(user)) {
    return {
      ok: false,
      status: 403,
      error: user.banReason
        ? `Hesabınız askıya alındı: ${user.banReason}`
        : 'Hesabınız askıya alındı.',
    };
  }

  const { token } = await host.createSession(user);
  return {
    ok: true,
    status: 200,
    authToken: token,
    profile: toProfile(user),
    activeSessions: user.sessionHashes.length,
  };
}

export async function getMe(
  host: AuthHost,
  authToken: string
): Promise<{
  ok: boolean;
  status: number;
  banned?: boolean;
  rotatedToken?: string;
  activeSessions?: number;
  loginMethod?: string;
  profile?: UserProfile;
  friends?: FriendSummary[];
  incomingRequests?: FriendRequestItem[];
  blockedUsers?: BlockedUserSummary[];
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user, session, tokenHash, legacy } = auth;

  let rotatedToken: string | undefined;
  const now = Date.now();
  if (legacy || (session && now - session.createdAt > SESSION_ROTATE_AGE_MS)) {
    if (tokenHash) {
      host.hubIndex.deleteSession(tokenHash);
      user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
    }
    if (legacy && user.authToken) {
      await host.storage.delete(`idx:token:${user.authToken}`);
      user.authToken = undefined;
    }
    const next = await host.createSession(user);
    rotatedToken = next.token;
  }

  const [friends, blockedUsers] = await Promise.all([
    host.buildFriendsSummary(user),
    host.buildBlockedSummary(user),
  ]);

  return {
    ok: true,
    status: 200,
    rotatedToken,
    activeSessions: Math.max(1, user.sessionHashes.length),
    loginMethod: (await host.storage.get<string>('method:' + user.userId))?.split(':')[0] || 'legacy',
    profile: toProfile(user),
    friends,
    incomingRequests: user.incomingRequests,
    blockedUsers,
  };
}

export async function refreshSession(
  host: AuthHost,
  authToken: string
): Promise<{
  ok: boolean;
  status: number;
  authToken?: string;
  activeSessions?: number;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user, session, tokenHash, legacy } = auth;

  const oldSessionId = session?.sessionId;
  if (tokenHash) {
    host.hubIndex.deleteSession(tokenHash);
    user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
  }
  if (legacy && user.authToken) {
    await host.storage.delete(`idx:token:${user.authToken}`);
    user.authToken = undefined;
  }

  const next = await host.createSession(user);
  if (oldSessionId) {
    for (const ws of host.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() as HubSessionMeta;
        if (meta?.authenticated && meta.userId === user.userId && meta.sessionId === oldSessionId) {
          meta.sessionId = next.session.sessionId;
          ws.serializeAttachment(meta);
        }
      } catch {
        // ignore
      }
    }
  }

  return {
    ok: true,
    status: 200,
    authToken: next.token,
    activeSessions: Math.max(1, user.sessionHashes.length),
  };
}

export async function logoutSession(
  host: AuthHost,
  authToken: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken, { allowBanned: true });
  if (!auth.ok) return auth;
  const { user, session, tokenHash, legacy } = auth;

  if (tokenHash) {
    host.hubIndex.deleteSession(tokenHash);
    user.sessionHashes = user.sessionHashes.filter((h) => h !== tokenHash);
  }
  if (legacy) {
    await host.storage.delete(`idx:token:${authToken}`);
    user.authToken = undefined;
  }
  await host.saveUser(user);

  if (session?.sessionId) {
    for (const ws of host.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() as HubSessionMeta;
        if (meta?.authenticated && meta.userId === user.userId && meta.sessionId === session.sessionId) {
          host.sendWs(ws, { type: 'kicked', reason: 'Oturumdan çıkış yapıldı.', revoked: true });
          ws.close(4001, 'Logged out');
        }
      } catch {
        // ignore
      }
    }
  }

  return { ok: true, status: 200 };
}

export async function logoutAllSessions(
  host: AuthHost,
  authToken: string,
  keepCurrent = false
): Promise<{
  ok: boolean;
  status: number;
  authToken?: string;
  activeSessions?: number;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user, session, tokenHash } = auth;

  host.hubIndex.deleteSessionsByUser(user.userId);
  for (const h of user.sessionHashes) {
    host.hubIndex.deleteSession(h);
  }
  if (tokenHash) host.hubIndex.deleteSession(tokenHash);
  if (user.authToken) {
    await host.storage.delete(`idx:token:${user.authToken}`);
    user.authToken = undefined;
  }
  await host.storage.delete(`idx:token:${authToken}`);

  const oldSessionId = session?.sessionId;
  user.sessionHashes = [];

  if (keepCurrent) {
    const next = await host.createSession(user);
    for (const ws of host.getWebSockets()) {
      try {
        const meta = ws.deserializeAttachment() as HubSessionMeta;
        if (!meta?.authenticated || meta.userId !== user.userId) continue;
        if (oldSessionId && meta.sessionId === oldSessionId) {
          meta.sessionId = next.session.sessionId;
          ws.serializeAttachment(meta);
        } else {
          host.sendWs(ws, {
            type: 'kicked',
            reason: 'Oturumunuz başka bir cihazdan kapatıldı.',
            revoked: true,
          });
          ws.close(4001, 'Session revoked');
        }
      } catch {
        // ignore
      }
    }
    return {
      ok: true,
      status: 200,
      authToken: next.token,
      activeSessions: 1,
    };
  }

  await host.saveUser(user);
  for (const ws of host.getWebSockets()) {
    try {
      const meta = ws.deserializeAttachment() as HubSessionMeta;
      if (meta?.authenticated && meta.userId === user.userId) {
        host.sendWs(ws, {
          type: 'kicked',
          reason: 'Tüm cihazlardan çıkış yapıldı.',
          revoked: true,
        });
        ws.close(4001, 'All sessions revoked');
      }
    } catch {
      // ignore
    }
  }

  return { ok: true, status: 200, activeSessions: 0 };
}

export async function issueWsTicket(
  host: AuthHost,
  authToken: string
): Promise<{
  ok: boolean;
  status: number;
  ticket?: string;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user, session } = auth;

  const ticket = crypto.randomUUID();
  host.hubIndex.putWsTicket(ticket, user.userId, session?.sessionId, Date.now() + WS_TICKET_TTL_MS);
  return { ok: true, status: 200, ticket };
}

export async function consumeWsTicket(
  host: AuthHost,
  ticket: string
): Promise<{
  ok: boolean;
  status: number;
  userId?: string;
  sessionId?: string;
  profile?: UserProfile;
  mutedUntil?: number;
  error?: string;
}> {
  if (!ticket) return { ok: false, status: 401, error: 'Bağlantı bileti eksik.' };
  const record = host.hubIndex.consumeWsTicket(ticket);

  if (!record || record.expiresAt < Date.now()) {
    return { ok: false, status: 401, error: 'Bağlantı bileti geçersiz veya süresi doldu.' };
  }

  const user = await host.getUser(record.userId);
  if (!user) return { ok: false, status: 401, error: 'Kullanıcı bulunamadı.' };
  if (user.role === 'admin' && !isAdminAccountCode(user.accountCode, host.env)) {
    return { ok: false, status: 401, error: 'Yönetici oturumu geçersiz.' };
  }
  if (host.isUserBanned(user)) {
    return {
      ok: false,
      status: 403,
      error: user.banReason
        ? `Hesabınız askıya alındı: ${user.banReason}`
        : 'Hesabınız askıya alındı.',
    };
  }

  return {
    ok: true,
    status: 200,
    userId: user.userId,
    sessionId: record.sessionId,
    profile: toProfile(user),
    mutedUntil: host.isUserMuted(user) ? user.mutedUntil : undefined,
  };
}

export async function getModerationState(
  host: AuthHost,
  userId: string
): Promise<{
  exists: boolean;
  role: UserRole;
  title?: PlayerTitle;
  banned: boolean;
  banReason?: string;
  muted: boolean;
  mutedUntil?: number;
}> {
  const user = await host.getUser(userId);
  if (!user) {
    return { exists: false, role: 'user', banned: false, muted: false };
  }
  const effectiveRole: UserRole =
    user.role === 'admin' && !isAdminAccountCode(user.accountCode, host.env) ? 'user' : user.role;
  return {
    exists: true,
    role: effectiveRole,
    title: user.title,
    banned: host.isUserBanned(user),
    banReason: user.banReason,
    muted: host.isUserMuted(user),
    mutedUntil: user.mutedUntil,
  };
}

export async function updateUsername(
  host: AuthHost,
  authToken: string,
  usernameRaw: string
): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user } = auth;

  const username = sanitizeRegisteredUsername(usernameRaw, {
    allowReserved: user.role === 'admin',
  });
  if (username === user.username) {
    return { ok: true, status: 200, profile: toProfile(user) };
  }

  const oldUsername = user.username;
  const oldHandleKey = `idx:handle:${user.handle.toLowerCase()}`;
  const candidateKey = `idx:handle:${username.toLowerCase()}#${user.tag}`;
  const candidateOwner = await host.storage.get<string>(candidateKey);
  const nextTag =
    !candidateOwner || candidateOwner === user.userId
      ? user.tag
      : await host.generateUniqueTag(username);

  await host.storage.delete(oldHandleKey);
  await host.removeUsernameIndex(oldUsername, user.userId);

  user.username = username;
  user.tag = nextTag;
  user.handle = `${username}#${nextTag}`;
  await host.saveUser(user);
  await host.storage.put(`idx:handle:${user.handle.toLowerCase()}`, user.userId);
  await host.addUsernameIndex(username, user.userId);

  await host.pushFriendsUpdate([user.userId, ...user.friendIds]);
  return { ok: true, status: 200, profile: toProfile(user) };
}
