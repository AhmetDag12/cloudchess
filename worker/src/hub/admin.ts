import {
  normalizeTimeControl,
  PLAYER_TITLES,
  type AdminAuditEntry,
  type CloudGameRecord,
  type Color,
  type TimeControl,
  type UserStats,
  type AdminDashboardStats,
  type AdminLiveRoomItem,
  type AdminUserDetail,
  type FairPlayFlag,
  type FairPlayStatus,
  type HubServerMessage,
  type ModerationReport,
  type OpenRoomListing,
  type PlayerTitle,
  type ReportStatus,
  type SiteBannerTone,
  type SiteConfig,
  type UserProfile,
  type UserRole,
} from '../../../shared/protocol';
import {
  generateCode,
  getChessRoomStub,
  isAdminAccountCode,
  normalizeAccountCode,
  sanitizeRegisteredUsername,
  sanitizeText,
  timingSafeEqualStr,
  type Env,
} from '../env';
import { loginMethodFromStored } from './auth.ts';
import { DEFAULT_RATING, normalizeRating } from '../glicko2';
import type { HubSqlIndex } from '../hubIndex';
import {
  MAX_AUDIT_ENTRIES,
  MAX_RATING_HISTORY,
  defaultSiteConfig,
  toProfile,
  type HubSessionMeta,
  type OnlineEntry,
  type QueueEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type StoredUser,
} from './types';

export interface AdminHost {
  storage: DurableObjectStorage;
  env: Env;
  hubIndex: HubSqlIndex;
  getWebSockets(): WebSocket[];
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  saveUser(user: StoredUser): Promise<void>;
  addUsernameIndex(username: string, userId: string): Promise<void>;
  removeUsernameIndex(username: string, userId: string): Promise<void>;
  generateUniqueTag(username: string): Promise<string>;
  generateUniqueAccountCode(): Promise<string>;
  getOnlineMap(): Map<string, OnlineEntry>;
  getOpenRoomsMap(): Promise<Record<string, OpenRoomListing>>;
  getPrunedOpenRooms(): Promise<OpenRoomListing[]>;
  getPrunedQueue(exclude?: WebSocket): Promise<{ queue: QueueEntry[]; counts: Record<string, number> }>;
  getPublicSiteConfig(): Promise<SiteConfig>;
  removeRoomListing(roomCode: string): Promise<void>;
  broadcastAll(msg: HubServerMessage, exclude?: WebSocket): void;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  sendWs(ws: WebSocket, msg: HubServerMessage): void;
  pushFriendsUpdate(userIds: string[], onlineMap?: Map<string, OnlineEntry>): Promise<void>;
  deleteUserFromCache(userId: string): void;
  clearOpenRoomsCache(): void;
  setOpenRoomsCache(map: Record<string, OpenRoomListing>): void;
  setSiteConfigCache(cfg: SiteConfig): void;
  getAdminStatsCache(): { ts: number; stats: AdminDashboardStats } | null;
  setAdminStatsCache(entry: { ts: number; stats: AdminDashboardStats } | null): void;
}

export async function recordAdminAudit(host: AdminHost,
  adminHandle: string,
  action: string,
  target?: string,
  detail?: string
): Promise<void> {
  const entry: AdminAuditEntry = {
    id: crypto.randomUUID(),
    ts: Date.now(),
    adminHandle,
    action: sanitizeText(action, 60) || 'action',
    ...(target ? { target: sanitizeText(target, 80) } : {}),
    ...(detail ? { detail: sanitizeText(detail, 240) } : {}),
  };
  const list = (await host.storage.get<AdminAuditEntry[]>('admin_audit')) ?? [];
  await host.storage.put('admin_audit', [entry, ...list].slice(0, MAX_AUDIT_ENTRIES));
}

export async function adminGetAuditLog(host: AdminHost,
  authToken: string,
  limit = 100
): Promise<{ ok: boolean; status: number; entries?: AdminAuditEntry[]; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;
  const clamped = Math.max(10, Math.min(MAX_AUDIT_ENTRIES,
  MAX_RATING_HISTORY, Math.round(limit || 100)));
  const list = (await host.storage.get<AdminAuditEntry[]>('admin_audit')) ?? [];
  return { ok: true, status: 200, entries: list.slice(0, clamped) };
}

export async function adminGetSiteConfig(host: AdminHost,
  authToken: string
): Promise<{ ok: boolean; status: number; config?: SiteConfig; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;
  const config = await host.getPublicSiteConfig();
  return { ok: true, status: 200, config };
}

export async function adminUpdateSiteConfig(host: AdminHost,
  authToken: string,
  patch: Partial<{
    googleClientId: string;
    siteName: string;
    heroTitle: string;
    heroSubtitle: string;
    banner: Partial<SiteConfig['banner']>;
    maintenance: Partial<SiteConfig['maintenance']>;
    defaultTimeControl: Partial<TimeControl>;
    maxOpenRoomsPerUser: number;
  }>
): Promise<{ ok: boolean; status: number; config?: SiteConfig; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const current = await host.getPublicSiteConfig();
  const validTones = new Set<SiteBannerTone>(['info', 'warning', 'success', 'danger']);

  const nextTone =
    patch.banner?.tone && validTones.has(patch.banner.tone)
      ? patch.banner.tone
      : current.banner.tone;

  const googleClientId = patch.googleClientId ?? current.googleClientId ?? '';
  if (typeof googleClientId !== 'string' || (googleClientId !== '' &&
      !/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(googleClientId))) {
    return { ok: false, status: 400, error: 'Google web istemci kimliği geçersiz.' };
  }
  const next: SiteConfig = {
    googleClientId,
    siteName:
      patch.siteName !== undefined
        ? sanitizeText(patch.siteName, 40) || 'CloudChess'
        : current.siteName,
    heroTitle:
      patch.heroTitle !== undefined
        ? sanitizeText(patch.heroTitle, 60) || 'CloudChess'
        : current.heroTitle,
    heroSubtitle:
      patch.heroSubtitle !== undefined
        ? sanitizeText(patch.heroSubtitle, 160)
        : current.heroSubtitle,
    banner: {
      enabled:
        patch.banner?.enabled !== undefined ? Boolean(patch.banner.enabled) : current.banner.enabled,
      text:
        patch.banner?.text !== undefined ? sanitizeText(patch.banner.text, 240) : current.banner.text,
      tone: nextTone,
    },
    maintenance: {
      enabled:
        patch.maintenance?.enabled !== undefined
          ? Boolean(patch.maintenance.enabled)
          : current.maintenance.enabled,
      message:
        patch.maintenance?.message !== undefined
          ? sanitizeText(patch.maintenance.message, 200) || current.maintenance.message
          : current.maintenance.message,
      disableRegistration:
        patch.maintenance?.disableRegistration !== undefined
          ? Boolean(patch.maintenance.disableRegistration)
          : current.maintenance.disableRegistration,
      disableRoomCreation:
        patch.maintenance?.disableRoomCreation !== undefined
          ? Boolean(patch.maintenance.disableRoomCreation)
          : current.maintenance.disableRoomCreation,
      disableMatchmaking:
        patch.maintenance?.disableMatchmaking !== undefined
          ? Boolean(patch.maintenance.disableMatchmaking)
          : current.maintenance.disableMatchmaking,
      disableGuestPlay:
        patch.maintenance?.disableGuestPlay !== undefined
          ? Boolean(patch.maintenance.disableGuestPlay)
          : current.maintenance.disableGuestPlay,
      disableChat:
        patch.maintenance?.disableChat !== undefined
          ? Boolean(patch.maintenance.disableChat)
          : current.maintenance.disableChat,
    },
    defaultTimeControl: patch.defaultTimeControl
      ? normalizeTimeControl(patch.defaultTimeControl).timeControl
      : current.defaultTimeControl,
    maxOpenRoomsPerUser:
      patch.maxOpenRoomsPerUser !== undefined
        ? Math.max(1, Math.min(10, Math.round(Number(patch.maxOpenRoomsPerUser) || 3)))
        : current.maxOpenRoomsPerUser,
    updatedAt: Date.now(),
    updatedBy: auth.user.handle,
  };

  host.setSiteConfigCache(next);
  await host.storage.put('site_config', next);
  host.broadcastAll({ type: 'site_config', config: next });
  await recordAdminAudit(host, 
    auth.user.handle,
    'site_config_update',
    next.siteName,
    `bakım=${next.maintenance.enabled ? 'açık' : 'kapalı'}, duyuru=${next.banner.enabled ? 'açık' : 'kapalı'}`
  );

  return { ok: true, status: 200, config: next };
}

export async function adminGetStats(host: AdminHost,
  authToken: string
): Promise<{ ok: boolean; status: number; stats?: AdminDashboardStats; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  // Tüm kullanıcıları taramak pahalı: yoğun admin paneli yenilemelerine 10 sn önbellek
  const cachedStats = host.getAdminStatsCache();
  if (cachedStats && Date.now() - cachedStats.ts < 10_000) {
    return { ok: true, status: 200, stats: cachedStats.stats };
  }

  const now = Date.now();
  const online = host.getOnlineMap();
  const userStats = host.hubIndex.getUserStats(now);

  const openRooms = await host.getPrunedOpenRooms();
  const activeCodes = new Set<string>(openRooms.map((r) => r.roomCode));
  for (const entry of online.values()) {
    if (entry.activeRoomCode) activeCodes.add(entry.activeRoomCode);
  }

  const { queue } = await host.getPrunedQueue();
  const reports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const siteCfg = await host.getPublicSiteConfig();

  const stats: AdminDashboardStats = {
      totalUsers: userStats.totalUsers,
      onlineUsers: online.size,
      activeRoomsCount: activeCodes.size,
      openRoomsCount: openRooms.length,
      queueCount: queue.length,
      openReportsCount,
      totalReportsCount: reports.length,
      bannedUsersCount: userStats.bannedUsersCount,
      mutedUsersCount: userStats.mutedUsersCount,
      modUsersCount: userStats.modUsersCount,
      totalGamesRecorded: Math.floor(userStats.totalGamesRecorded / 2),
      activeSessionsEstimate: userStats.activeSessionsEstimate,
      maintenanceActive:
        siteCfg.maintenance.enabled ||
        siteCfg.maintenance.disableRegistration ||
        siteCfg.maintenance.disableRoomCreation ||
        siteCfg.maintenance.disableMatchmaking ||
        siteCfg.maintenance.disableGuestPlay ||
        siteCfg.maintenance.disableChat,
  };
  host.setAdminStatsCache({ ts: Date.now(), stats });
  return { ok: true, status: 200, stats };
}

// --- Şikayet Yönetimi ---

export async function adminListReports(host: AdminHost,
  authToken: string,
  statusFilter?: ReportStatus | 'all'
): Promise<{ ok: boolean; status: number; reports?: ModerationReport[]; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const reports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  const filtered =
    statusFilter && statusFilter !== 'all'
      ? reports.filter((r) => r.status === statusFilter)
      : reports;
  return { ok: true, status: 200, reports: filtered };
}

export async function adminUpdateReport(host: AdminHost,
  authToken: string,
  reportId: string,
  nextStatus: ReportStatus,
  resolutionNote?: string
): Promise<{ ok: boolean; status: number; report?: ModerationReport; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;
  if (!['open', 'resolved', 'dismissed'].includes(nextStatus)) {
    return { ok: false, status: 400, error: 'Geçersiz inceleme durumu.' };
  }
  const caller = auth.user;

  const reports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  const idx = reports.findIndex((r) => r.id === reportId);
  if (idx < 0) return { ok: false, status: 404, error: 'Şikayet bulunamadı.' };

  const updated: ModerationReport = {
    ...reports[idx],
    status: nextStatus,
    resolvedAt: nextStatus === 'open' ? undefined : Date.now(),
    resolvedBy: nextStatus === 'open' ? undefined : caller.handle,
    resolutionNote: resolutionNote ? sanitizeText(resolutionNote, 300) : reports[idx].resolutionNote,
  };
  reports[idx] = updated;
  await host.storage.put('reports', reports);
  await recordAdminAudit(host, caller.handle, `report_${nextStatus}`, updated.targetHandle, updated.id);

  return { ok: true, status: 200, report: updated };
}

export async function adminDeleteReport(host: AdminHost,
  authToken: string,
  reportId: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const reports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  const target = reports.find((r) => r.id === reportId);
  if (!target) return { ok: false, status: 404, error: 'Şikayet bulunamadı.' };
  await host.storage.put(
    'reports',
    reports.filter((r) => r.id !== reportId)
  );
  await recordAdminAudit(host, auth.user.handle, 'report_delete', target.targetHandle, reportId);
  return { ok: true, status: 200 };
}

export async function adminBulkUpdateReports(host: AdminHost,
  authToken: string,
  nextStatus: ReportStatus,
  onlyOpen = true
): Promise<{ ok: boolean; status: number; updatedCount?: number; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;
  if (!['open', 'resolved', 'dismissed'].includes(nextStatus)) {
    return { ok: false, status: 400, error: 'Geçersiz inceleme durumu.' };
  }

  const reports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  let updatedCount = 0;
  const now = Date.now();
  const next = reports.map((r) => {
    if (onlyOpen && r.status !== 'open') return r;
    if (r.status === nextStatus) return r;
    updatedCount++;
    return {
      ...r,
      status: nextStatus,
      resolvedAt: nextStatus === 'open' ? undefined : now,
      resolvedBy: nextStatus === 'open' ? undefined : auth.user.handle,
    };
  });
  await host.storage.put('reports', next);
  await recordAdminAudit(host, 
    auth.user.handle,
    'report_bulk_update',
    nextStatus,
    `${updatedCount} şikayet`
  );
  return { ok: true, status: 200, updatedCount };
}

// --- Kullanıcı Yönetimi ---

export async function adminSearchUsers(host: AdminHost,
  authToken: string,
  queryRaw: string,
  filter = 'all',
  page = 1
): Promise<{
  ok: boolean;
  status: number;
  total?: number;
  pages?: number;
  page?: number;
  users?: Array<UserProfile & { online: boolean; activeRoomCode?: string }>;
  error?: string;
}> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const q = queryRaw.trim().toLowerCase();
  const online = host.getOnlineMap();
  const { ids, ...pagination } = host.hubIndex.searchUserIds(q, filter, page);
  const loaded = await Promise.all(ids.map(uid => host.getUser(uid)));
  const list: Array<UserProfile & { online: boolean; activeRoomCode?: string }> = [];
  for (const user of loaded) {
    if (!user) continue;
    const live = online.get(user.userId);
    list.push({
      ...toProfile(user),
      online: Boolean(live && live.sockets.length > 0),
      activeRoomCode: live?.activeRoomCode,
    });
  }

  return { ok: true, status: 200, users: list, ...pagination };
}

export async function adminGetUserDetail(host: AdminHost,
  authToken: string,
  targetUserId: string
): Promise<{ ok: boolean; status: number; detail?: AdminUserDetail; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const target = await host.getUser(targetUserId);
  if (!target) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

  const online = host.getOnlineMap();
  const live = online.get(target.userId);
  const now = Date.now();
  const validSessions = host.hubIndex.countValidSessionsByUser(target.userId, now);
  const recentGames =
    (await host.storage.get<CloudGameRecord[]>(`games:${target.userId}`)) ?? [];
  const allReports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  const targetHandleLower = target.handle.toLowerCase();
  const reportsAgainst = allReports.filter(
    (r) =>
      r.targetUserId === target.userId || r.targetHandle.toLowerCase() === targetHandleLower
  );

  return {
    ok: true,
    status: 200,
    detail: {
      profile: toProfile(target),
      online: Boolean(live && live.sockets.length > 0),
      activeRoomCode: live?.activeRoomCode,
      friendsCount: target.friendIds.length,
      blockedCount: target.blockedUserIds.length,
      activeSessions: validSessions,
      loginMethod: loginMethodFromStored(await host.storage.get<string>('method:' + target.userId)),
      recentGames: recentGames.slice(0, 20),
      reportsAgainst: reportsAgainst.slice(0, 25),
    },
  };
}

export async function adminCreateUser(host: AdminHost,
  authToken: string,
  opts: {
    username: string;
    title?: PlayerTitle | null;
    rating?: number;
    role?: 'user' | 'mod';
  }
): Promise<{
  ok: boolean;
  status: number;
  profile?: UserProfile;
  accountCode?: string;
  error?: string;
}> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const allowedTitles = new Set<PlayerTitle>(PLAYER_TITLES);
  const title = opts.title && allowedTitles.has(opts.title) ? opts.title : undefined;
  const role: UserRole = opts.role === 'mod' ? 'mod' : 'user';
  const cleanName = sanitizeRegisteredUsername(opts.username || 'Oyuncu', {
    allowReserved: true,
  });
  const accountCode = await host.generateUniqueAccountCode();
  const tag = await host.generateUniqueTag(cleanName);
  const handle = `${cleanName}#${tag}`;
  const userId = crypto.randomUUID();
  const now = Date.now();

  const baseRating = Number.isFinite(Number(opts.rating))
    ? Math.max(100, Math.min(3500, Math.round(Number(opts.rating))))
    : DEFAULT_RATING.rating;

  const user: StoredUser = {
    userId,
    username: cleanName,
    tag,
    handle,
    accountCode,
    sessionHashes: [],
    blockedUserIds: [],
    title,
    role,
    rating: { ...DEFAULT_RATING, rating: baseRating },
    ratingHistory: [{ ts: now, rating: baseRating, delta: 0 }],
    createdAt: now,
    stats: { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 },
    friendIds: [],
    incomingRequests: [],
    outgoingRequestUserIds: [],
  };

  await host.saveUser(user);
  await host.storage.put(`idx:code:${accountCode}`, userId);
  await host.storage.put(`idx:handle:${handle.toLowerCase()}`, userId);
  await host.addUsernameIndex(cleanName, userId);

  await recordAdminAudit(host, 
    auth.user.handle,
    'user_create',
    handle,
    `rol=${role}, elo=${baseRating}${title ? `, unvan=${title}` : ''}`
  );

  return {
    ok: true,
    status: 200,
    profile: toProfile(user),
    accountCode,
  };
}

export async function adminEditUser(host: AdminHost,
  authToken: string,
  targetUserId: string,
  patch: {
    username?: string;
    title?: PlayerTitle | null;
    role?: 'user' | 'mod';
    rating?: number;
    rd?: number;
    volatility?: number;
    resetRating?: boolean;
    stats?: Partial<UserStats>;
    resetStats?: boolean;
    clearGames?: boolean;
  }
): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const target = await host.getUser(targetUserId);
  if (!target) return { ok: false, status: 404, error: 'Kullanıcı bulunamadı.' };

  const targetIsAdmin =
    target.role === 'admin' || isAdminAccountCode(target.accountCode, host.env);

  if (patch.title != null && !PLAYER_TITLES.includes(patch.title)) {
    return { ok: false, status: 400, error: 'Geçersiz unvan.' };
  }
  if (patch.role !== undefined) {
    if ((patch.role as string) === 'admin') {
      return {
        ok: false,
        status: 400,
        error: 'Yönetici yetkisi yalnızca ADMIN_ACCOUNT_CODES gizli anahtarıyla atanır.',
      };
    }
    if (targetIsAdmin) {
      return { ok: false, status: 400, error: 'Admin hesabının rolü değiştirilemez.' };
    }
    if (patch.role !== 'mod' && patch.role !== 'user') {
      return { ok: false, status: 400, error: 'Geçersiz rol.' };
    }
    target.role = patch.role;
  }

  const changes: string[] = [];
  if (patch.role) changes.push('rol=' + patch.role);
  const oldRating = target.rating.rating;

  if (patch.username !== undefined) {
    const nextName = sanitizeRegisteredUsername(patch.username, { allowReserved: true });
    if (nextName !== target.username) {
      const oldName = target.username;
      const oldHandleKey = `idx:handle:${target.handle.toLowerCase()}`;
      const candidateKey = `idx:handle:${nextName.toLowerCase()}#${target.tag}`;
      const candidateOwner = await host.storage.get<string>(candidateKey);
      const nextTag =
        !candidateOwner || candidateOwner === target.userId
          ? target.tag
          : await host.generateUniqueTag(nextName);
      await host.storage.delete(oldHandleKey);
      await host.removeUsernameIndex(oldName, target.userId);
      target.username = nextName;
      target.tag = nextTag;
      target.handle = `${nextName}#${nextTag}`;
      await host.storage.put(`idx:handle:${target.handle.toLowerCase()}`, target.userId);
      await host.addUsernameIndex(nextName, target.userId);
      changes.push(`ad->${target.handle}`);
    }
  }

  if (patch.title !== undefined) {
    const allowedTitles = new Set<PlayerTitle>(PLAYER_TITLES);
    target.title = patch.title && allowedTitles.has(patch.title) ? patch.title : undefined;
    changes.push(`unvan=${target.title || 'yok'}`);
  }

  if (patch.resetRating) {
    target.rating = { ...DEFAULT_RATING };
    changes.push('elo_sifirlandi');
  } else {
    if (patch.rating !== undefined && Number.isFinite(Number(patch.rating))) {
      target.rating.rating = Math.max(100, Math.min(3500, Math.round(Number(patch.rating))));
      changes.push(`elo=${target.rating.rating}`);
    }
    if (patch.rd !== undefined && Number.isFinite(Number(patch.rd))) {
      target.rating.rd = Math.max(30, Math.min(350, Math.round(Number(patch.rd))));
      changes.push(`rd=${target.rating.rd}`);
    }
    if (patch.volatility !== undefined && Number.isFinite(Number(patch.volatility))) {
      target.rating.volatility = Math.max(0.01, Math.min(0.2, Number(patch.volatility)));
    }
  }

  if (patch.resetStats) {
    target.stats = { wins: 0, losses: 0, draws: 0, gamesPlayed: 0 };
    changes.push('istatistik_sifirlandi');
  } else if (patch.stats) {
    const clampInt = (v: unknown, fallback: number) =>
      v !== undefined && Number.isFinite(Number(v))
        ? Math.max(0, Math.min(1_000_000, Math.round(Number(v))))
        : fallback;
    const wins = clampInt(patch.stats.wins, target.stats.wins);
    const draws = clampInt(patch.stats.draws, target.stats.draws);
    const losses = clampInt(patch.stats.losses, target.stats.losses);
    const sumGames = wins + draws + losses;
    const gamesPlayed =
      patch.stats.gamesPlayed !== undefined
        ? Math.max(sumGames, clampInt(patch.stats.gamesPlayed, target.stats.gamesPlayed))
        : sumGames;
    target.stats = { wins, draws, losses, gamesPlayed };
    changes.push(`istatistik=${wins}/${draws}/${losses}`);
  }

  if (oldRating !== target.rating.rating) {
    target.ratingHistory = [...(target.ratingHistory || []), {
      ts: Date.now(), rating: target.rating.rating, delta: target.rating.rating - oldRating,
    }].slice(-MAX_RATING_HISTORY);
  }

  if (patch.clearGames) {
    await host.storage.delete(`games:${target.userId}`);
    changes.push('mac_gecmisi_temizlendi');
  }

  await host.saveUser(target);
  const prof = toProfile(target);
  const online = host.getOnlineMap();
  host.broadcastToUsers([target.userId], { type: 'profile_updated', profile: prof }, online);
  await host.pushFriendsUpdate([target.userId, ...target.friendIds], online);
  await recordAdminAudit(host, 
    auth.user.handle,
    'user_edit',
    target.handle,
    changes.join(', ') || 'güncelleme'
  );

  return { ok: true, status: 200, profile: prof };
}

export async function purgeDeletedUser(host: AdminHost, target: StoredUser): Promise<void> {
  const online = host.getOnlineMap();
  const entry = online.get(target.userId);
  if (entry) {
    for (const ws of entry.sockets) {
      host.sendWs(ws, {
        type: 'kicked',
        reason: 'Hesabınız yönetici tarafından silindi.',
        revoked: true,
      });
      try {
        ws.close(4001, 'Account deleted');
      } catch {
        // ignore
      }
    }
    if (entry.activeRoomCode) {
      try {
        const roomStub = host.env.CHESS_ROOM.get(
          host.env.CHESS_ROOM.idFromName(entry.activeRoomCode)
        );
        await roomStub.kickUser(target.userId, 'Hesabınız yönetici tarafından silindi.');
      } catch {
        // ignore
      }
    }
  }

  const rawQueue = (await host.storage.get<QueueEntry[]>('match_queue')) ?? [];
  const nextQueue = rawQueue.filter((q) => q.userId !== target.userId);
  if (nextQueue.length !== rawQueue.length) {
    await host.storage.put('match_queue', nextQueue);
  }

  host.hubIndex.deleteSessionsByUser(target.userId);
  for (const h of target.sessionHashes) {
    host.hubIndex.deleteSession(h);
  }
  if (target.authToken) {
    await host.storage.delete(`idx:token:${target.authToken}`);
  }
  if (target.lichessId) {
    await host.storage.delete(`idx:lichess:${target.lichessId}`);
  }
  const lichessSessList =
    (await host.storage.get<string[]>(`lichess_sess_list:${target.userId}`)) ?? [];
  for (const gid of lichessSessList) {
    await host.storage.delete(`lichess_sess:${target.userId}:${gid}`);
    await host.storage.delete(`lichess_claimed:${target.userId}:${gid}`);
  }
  await host.storage.delete(`lichess_sess_list:${target.userId}`);
  const identity = await host.storage.get<string>('method:' + target.userId);
  if (identity) await host.storage.delete(['identity:' + identity, 'method:' + target.userId]);
  await host.storage.delete(`idx:code:${target.accountCode}`);
  await host.storage.delete(`idx:handle:${target.handle.toLowerCase()}`);
  await host.removeUsernameIndex(target.username, target.userId);
  await host.storage.delete(`games:${target.userId}`);
  await host.storage.delete(`u:${target.userId}`);
  host.hubIndex.deleteUser(target.userId);
  // Older hubs still have the retired season table.
  if (host.storage.sql.exec("SELECT 1 FROM sqlite_master WHERE type='table' AND name='season_scores'").toArray().length) {
    host.storage.sql.exec('DELETE FROM season_scores WHERE user_id = ?', target.userId);
  }
  host.setAdminStatsCache(null);
  host.deleteUserFromCache(target.userId);

  const relatedIds = new Set([
    ...target.friendIds,
    ...target.outgoingRequestUserIds,
    ...target.incomingRequests.map((r) => r.fromUserId),
  ]);
  for (const fid of relatedIds) {
    const friend = await host.getUser(fid);
    if (!friend) continue;
    const before =
      friend.friendIds.length +
      friend.outgoingRequestUserIds.length +
      friend.incomingRequests.length;
    friend.friendIds = friend.friendIds.filter((id) => id !== target.userId);
    friend.outgoingRequestUserIds = friend.outgoingRequestUserIds.filter(
      (id) => id !== target.userId
    );
    friend.incomingRequests = friend.incomingRequests.filter(
      (r) => r.fromUserId !== target.userId
    );
    const after =
      friend.friendIds.length +
      friend.outgoingRequestUserIds.length +
      friend.incomingRequests.length;
    if (after !== before) {
      await host.saveUser(friend);
      await host.pushFriendsUpdate([friend.userId], online);
    }
  }
}

export async function adminModerateUser(host: AdminHost,
  authToken: string,
  opts: {
    targetUserId: string;
    action:
      | 'mute'
      | 'unmute'
      | 'ban'
      | 'unban'
      | 'set_title'
      | 'revoke_sessions'
      | 'delete_account';
    durationMinutes?: number;
    reason?: string;
    title?: PlayerTitle | null;
  }
): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  if (!['mute','unmute','ban','unban','set_title','revoke_sessions','delete_account'].includes(opts.action) ||
      (opts.title != null && !PLAYER_TITLES.includes(opts.title)) ||
      (opts.durationMinutes !== undefined && (!Number.isFinite(opts.durationMinutes) || opts.durationMinutes < 0)) ||
      (opts.reason !== undefined && typeof opts.reason !== 'string')) {
    return { ok: false, status: 400, error: 'Geçersiz moderasyon işlemi.' };
  }
  const target = await host.getUser(opts.targetUserId);
  if (!target) return { ok: false, status: 404, error: 'Hedef kullanıcı bulunamadı.' };

  const targetIsAdmin =
    target.role === 'admin' || isAdminAccountCode(target.accountCode, host.env);

  if (
    (opts.action === 'ban' ||
      opts.action === 'mute' ||
      opts.action === 'revoke_sessions' ||
      opts.action === 'delete_account') &&
    targetIsAdmin
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Admin hesabı susturulamaz, yasaklanamaz veya silinemez.',
    };
  }

  const now = Date.now();
  const online = host.getOnlineMap();

  if (opts.action === 'delete_account') {
    const targetHandle = target.handle;
    await purgeDeletedUser(host, target);
    await recordAdminAudit(host, 
      auth.user.handle,
      'user_delete',
      targetHandle,
      opts.reason ? sanitizeText(opts.reason, 120) : 'Hesap silindi'
    );
    return { ok: true, status: 200 };
  }

  if (opts.action === 'revoke_sessions') {
    host.hubIndex.deleteSessionsByUser(target.userId);
    for (const h of target.sessionHashes) {
      host.hubIndex.deleteSession(h);
    }
    if (target.authToken) {
      await host.storage.delete(`idx:token:${target.authToken}`);
      target.authToken = undefined;
    }
    target.sessionHashes = [];
    const entry = online.get(target.userId);
    if (entry) {
      for (const ws of entry.sockets) {
        host.sendWs(ws, {
          type: 'kicked',
          reason: 'Oturumlarınız yönetici tarafından sonlandırıldı.',
          revoked: true,
        });
        try {
          ws.close(4001, 'Admin revoked sessions');
        } catch {
          // ignore
        }
      }
    }
    await host.saveUser(target);
    await recordAdminAudit(host, auth.user.handle, 'user_revoke_sessions', target.handle);
    return { ok: true, status: 200, profile: toProfile(target) };
  }

  if (opts.action === 'mute') {
    const mins = Math.max(5, Math.min(43_200, Math.round(opts.durationMinutes || 30)));
    target.mutedUntil = now + mins * 60_000;
  } else if (opts.action === 'unmute') {
    target.mutedUntil = undefined;
  } else if (opts.action === 'ban') {
    target.banned = true;
    target.banReason = sanitizeText(opts.reason || 'Kural ihlali', 200) || 'Kural ihlali';
    if (opts.durationMinutes && opts.durationMinutes > 0) {
      const mins = Math.max(5, Math.min(525_600, Math.round(opts.durationMinutes)));
      target.bannedUntil = now + mins * 60_000;
    } else {
      target.bannedUntil = undefined;
    }

    const rawQueue = (await host.storage.get<QueueEntry[]>('match_queue')) ?? [];
    const nextQueue = rawQueue.filter((q) => q.userId !== target.userId);
    if (nextQueue.length !== rawQueue.length) {
      await host.storage.put('match_queue', nextQueue);
    }

    const entry = online.get(target.userId);
    if (entry) {
      for (const ws of entry.sockets) {
        host.sendWs(ws, {
          type: 'kicked',
          reason: target.banReason || 'Hesabınız yönetici tarafından askıya alındı.',
        });
        try {
          ws.close(4003, 'Banned');
        } catch {
          // ignore
        }
      }
      if (entry.activeRoomCode) {
        try {
          const roomStub = host.env.CHESS_ROOM.get(
            host.env.CHESS_ROOM.idFromName(entry.activeRoomCode)
          );
          await roomStub.kickUser(target.userId, target.banReason || 'Hesabınız askıya alındı.');
        } catch {
          // ignore
        }
      }
    }
  } else if (opts.action === 'unban') {
    target.banned = false;
    target.bannedUntil = undefined;
    target.banReason = undefined;
  } else if (opts.action === 'set_title') {
    const allowedTitles = new Set<PlayerTitle>(PLAYER_TITLES);
    target.title = opts.title && allowedTitles.has(opts.title) ? opts.title : undefined;
  }

  await host.saveUser(target);
  const prof = toProfile(target);
  host.broadcastToUsers([target.userId], { type: 'profile_updated', profile: prof }, online);
  await host.pushFriendsUpdate([target.userId, ...target.friendIds], online);
  const until = opts.action === 'mute' ? target.mutedUntil : target.bannedUntil;
  const duration = until ? Math.round((until - now) / 60000) + ' dk' : 'Süresiz';
  await recordAdminAudit(host, 
    auth.user.handle,
    `user_${opts.action}`,
    target.handle,
    opts.action === 'mute' || opts.action === 'ban'
      ? (duration + ' ' + sanitizeText(opts.reason || '', 120)).trim()
      : opts.title ?? undefined
  );

  return { ok: true, status: 200, profile: prof };
}

// --- Oda, Kuyruk & Genel Duyuru Kontrolü ---

export async function adminGetLiveRooms(host: AdminHost, authToken: string, lookup = ''): Promise<{
  ok: boolean;
  status: number;
  rooms?: AdminLiveRoomItem[];
  error?: string;
}> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const code = lookup.trim().toUpperCase();
  if (code) {
    if (!/^[A-Z0-9]{4,12}$/.test(code)) return { ok: false, status: 400, error: 'Oda kodu geçersiz.' };
    const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(code));
    const room = await stub.getRoomSummary();
    return { ok: true, status: 200, rooms: room ? [room] : [] };
  }
  const codes = new Set<string>();
  const open = await host.getPrunedOpenRooms();
  for (const r of open) codes.add(r.roomCode);

  const online = host.getOnlineMap();
  for (const entry of online.values()) {
    if (entry.activeRoomCode) codes.add(entry.activeRoomCode);
  }

  const rooms: AdminLiveRoomItem[] = [];

  for (const code of Array.from(codes).slice(0, 60)) {
    try {
      const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(code));
      const sum = await stub.getRoomSummary();
      if (sum) rooms.push(sum);
    } catch {
      // ignore
    }
  }

  return { ok: true, status: 200, rooms };
}

export async function adminRoomAction(host: AdminHost,
  authToken: string,
  roomCodeRaw: string,
  opts: {
    action:
      | 'abort'
      | 'force_result'
      | 'system_message'
      | 'clear_chat'
      | 'adjust_clock'
      | 'kick_player'
      | 'delete_listing';
    result?: '1-0' | '0-1' | '1/2-1/2' | '*';
    reason?: string;
    message?: string;
    side?: Color;
    deltaSeconds?: number;
  }
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const roomCode = roomCodeRaw.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(roomCode)) {
    return { ok: false, status: 400, error: 'Geçersiz oda kodu.' };
  }

  if ((opts.action === 'force_result' && !['1-0','0-1','1/2-1/2','*'].includes(opts.result || '')) ||
      (['kick_player', 'adjust_clock'].includes(opts.action) && opts.side !== 'w' && opts.side !== 'b')) {
    return { ok: false, status: 400, error: 'Sonuç veya taraf geçersiz.' };
  }
  if (opts.action === 'delete_listing') {
    await host.removeRoomListing(roomCode);
    await recordAdminAudit(host, auth.user.handle, 'room_delete_listing', roomCode);
    return { ok: true, status: 200 };
  }

  const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(roomCode));
  const res = await stub.adminControlRoom({
    adminHandle: auth.user.handle,
    adminTitle: auth.user.title,
    action: opts.action,
    result: opts.result,
    reason: opts.reason,
    message: opts.message,
    side: opts.side,
    deltaSeconds: opts.deltaSeconds,
  });

  if (!res.ok) {
    return { ok: false, status: 400, error: res.error || 'Oda işlemi uygulanamadı.' };
  }

  if (opts.action === 'abort' || opts.action === 'force_result') {
    await host.removeRoomListing(roomCode);
  }

  await recordAdminAudit(host, 
    auth.user.handle,
    `room_${opts.action}`,
    roomCode,
    opts.message || opts.result || opts.reason || [opts.side, opts.deltaSeconds].filter(Boolean).join(' ')
  );

  return { ok: true, status: 200 };
}

export async function adminClearQueue(host: AdminHost,
  authToken: string
): Promise<{ ok: boolean; status: number; clearedCount?: number; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const raw = (await host.storage.get<QueueEntry[]>('match_queue')) ?? [];
  await host.storage.put('match_queue', []);
  const online = host.getOnlineMap();
  if (raw.length > 0) {
    host.broadcastToUsers(
      raw.map((q) => q.userId),
      { type: 'queue_status', activeKey: null, searchRange: null },
      online
    );
  }
  host.broadcastAll({ type: 'queue_counts', counts: {} });
  await recordAdminAudit(host, 
    auth.user.handle,
    'queue_clear',
    undefined,
    `${raw.length} bekleyen çıkarıldı`
  );

  return { ok: true, status: 200, clearedCount: raw.length };
}

export async function adminPurgeOpenRooms(host: AdminHost,
  authToken: string
): Promise<{ ok: boolean; status: number; purgedCount?: number; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const map = await host.getOpenRoomsMap();
  let purgedCount = 0;
  const kept: Record<string, OpenRoomListing> = {};
  for (const [code, item] of Object.entries(map)) {
    if (item.status === 'waiting') purgedCount++;
    else kept[code] = item;
  }
  host.setOpenRoomsCache(kept);
  await host.storage.put('open_rooms', kept);
  host.broadcastAll({ type: 'open_rooms', rooms: await host.getPrunedOpenRooms() });
  await recordAdminAudit(host, 
    auth.user.handle,
    'open_rooms_purge',
    undefined,
    `${purgedCount} bekleyen oda listeden temizlendi`
  );

  return { ok: true, status: 200, purgedCount };
}

export async function adminBroadcastNotice(host: AdminHost,
  authToken: string,
  textRaw: string,
  tone: SiteBannerTone = 'info'
): Promise<{ ok: boolean; status: number; deliveredCount?: number; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const text = sanitizeText(textRaw || '', 240);
  if (!text) return { ok: false, status: 400, error: 'Duyuru metni boş olamaz.' };

  const validTones = new Set<SiteBannerTone>(['info', 'warning', 'success', 'danger']);
  const safeTone: SiteBannerTone = validTones.has(tone) ? tone : 'info';
  const payload = JSON.stringify({
    type: 'admin_notice',
    id: crypto.randomUUID(),
    text,
    tone: safeTone,
    from: auth.user.handle,
    ts: Date.now(),
  } satisfies HubServerMessage);

  let deliveredCount = 0;
  for (const ws of host.getWebSockets()) {
    try {
      const meta = ws.deserializeAttachment() as HubSessionMeta;
      if (!meta?.authenticated || !meta.userId) continue;
      ws.send(payload);
      deliveredCount++;
    } catch {
      // ignore
    }
  }

  await recordAdminAudit(host, 
    auth.user.handle,
    'admin_broadcast',
    safeTone,
    `${text.slice(0, 120)} (${deliveredCount} bağlantı)`
  );

  return { ok: true, status: 200, deliveredCount };
}

// --- Top 50 Lider Tablosu ---


export async function adminListFairPlayFlags(host: AdminHost,
  authToken: string,
  statusFilter?: FairPlayStatus | 'all'
): Promise<{ ok: boolean; status: number; flags?: FairPlayFlag[]; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;

  const flags = (await host.storage.get<FairPlayFlag[]>('fair_play_flags')) ?? [];
  const filtered =
    statusFilter && statusFilter !== 'all'
      ? flags.filter((f) => f.status === statusFilter)
      : flags;
  return { ok: true, status: 200, flags: filtered };
}

export async function adminUpdateFairPlayFlag(host: AdminHost,
  authToken: string,
  flagId: string,
  status: FairPlayStatus
): Promise<{ ok: boolean; status: number; flag?: FairPlayFlag; error?: string }> {
  const auth = await host.requireUser(authToken, { requireRole: 'admin' });
  if (!auth.ok) return auth;
  if (!['pending', 'reviewed', 'cleared'].includes(status)) {
    return { ok: false, status: 400, error: 'Geçersiz inceleme durumu.' };
  }

  const flags = (await host.storage.get<FairPlayFlag[]>('fair_play_flags')) ?? [];
  const idx = flags.findIndex((f) => f.id === flagId);
  if (idx < 0) return { ok: false, status: 404, error: 'Kayıt bulunamadı.' };

  flags[idx] = {
    ...flags[idx],
    status,
    reviewedBy: auth.user.handle,
    reviewedAt: Date.now(),
  };
  await host.storage.put('fair_play_flags', flags);
  await recordAdminAudit(host, auth.user.handle, 'fair_play_' + status, flags[idx].targetHandle, flagId);
  return { ok: true, status: 200, flag: flags[idx] };
}

// --- WebSocket Hub ---

