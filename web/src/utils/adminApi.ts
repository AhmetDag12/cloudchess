import type {
  AdminAuditEntry,
  AdminDashboardStats,
  AdminLiveRoomItem,
  AdminUserDetail,
  Color,
  FairPlayFlag,
  FairPlayStatus,
  ModerationReport,
  PlayerTitle,
  ReportStatus,
  SiteBannerTone,
  SiteConfig,
  UserProfile,
  UserStats,
} from '../../../shared/protocol';
import type { SystemAction, SystemResponse } from '../../../shared/system';
import { uiText } from '../i18n/language.ts';
import { localizeResult } from '../i18n/serverMessages.ts';

async function adminFetchJson<T>(
  apiUrl: string,
  authToken: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${authToken}`,
      ...(init?.headers ?? {}),
    },
  });
  return (await res.json().then(localizeResult)) as T;
}

export async function apiAdminSystem(
  apiUrl: string,
  authToken: string,
  cmd?: SystemAction
): Promise<SystemResponse> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    return await adminFetchJson<SystemResponse>(apiUrl, authToken, '/api/admin/system', {
      method: cmd ? 'POST' : 'GET',
      body: cmd ? JSON.stringify(cmd) : undefined,
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      error: uiText(
        'Sunucuya ulaşılamadı. Yenileyerek işlem durumunu kontrol edin.',
        'Could not reach the server. Refresh to check the result.'
      ),
    };
  }
}

export async function apiAdminGetStats(apiUrl: string, authToken: string) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; stats?: AdminDashboardStats; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/stats'
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminListReports(
  apiUrl: string,
  authToken: string,
  status: ReportStatus | 'all' = 'open'
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; reports?: ModerationReport[]; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/reports?status=${status}`
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminUpdateReport(
  apiUrl: string,
  authToken: string,
  reportId: string,
  status: ReportStatus,
  resolutionNote?: string
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; report?: ModerationReport; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/reports/${encodeURIComponent(reportId)}`,
      { method: 'POST', body: JSON.stringify({ status, resolutionNote }) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminDeleteReport(apiUrl: string, authToken: string, reportId: string) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/reports/${encodeURIComponent(reportId)}`,
      { method: 'DELETE' }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminBulkUpdateReports(
  apiUrl: string,
  authToken: string,
  status: ReportStatus,
  onlyOpen = true
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; updatedCount?: number; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/reports/bulk',
      { method: 'POST', body: JSON.stringify({ status, onlyOpen }) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminSearchUsers(
  apiUrl: string,
  authToken: string,
  query: string,
  filter: string,
  page: number
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{
      ok: boolean;
      total?: number;
      pages?: number;
      page?: number;
      users?: Array<UserProfile & { online: boolean; activeRoomCode?: string }>;
      error?: string;
    }>(
      apiUrl,
      authToken,
      `/api/admin/users?q=${encodeURIComponent(query)}&filter=${encodeURIComponent(filter)}&page=${page}`
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminGetUserDetail(
  apiUrl: string,
  authToken: string,
  targetUserId: string
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; detail?: AdminUserDetail; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/users/${encodeURIComponent(targetUserId)}`
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminCreateUser(
  apiUrl: string,
  authToken: string,
  opts: { username: string; title?: PlayerTitle | null; rating?: number; role?: 'user' | 'mod' }
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{
      ok: boolean;
      profile?: UserProfile;
      accountCode?: string;
      error?: string;
    }>(apiUrl, authToken, '/api/admin/users', { method: 'POST', body: JSON.stringify(opts) });
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminEditUser(
  apiUrl: string,
  authToken: string,
  targetUserId: string,
  patch: {
    username?: string;
    title?: PlayerTitle | null;
    role?: 'user' | 'mod';
    rating?: number;
    rd?: number;
    resetRating?: boolean;
    stats?: Partial<UserStats>;
    resetStats?: boolean;
    clearGames?: boolean;
  }
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; profile?: UserProfile; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/users/${encodeURIComponent(targetUserId)}`,
      { method: 'PATCH', body: JSON.stringify(patch) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminModerateUser(
  apiUrl: string,
  authToken: string,
  opts: {
    targetUserId: string;
    action: 'mute' | 'unmute' | 'ban' | 'unban' | 'set_title' | 'revoke_sessions' | 'delete_account';
    durationMinutes?: number;
    reason?: string;
    title?: PlayerTitle | null;
  }
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; profile?: UserProfile; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/moderate',
      { method: 'POST', body: JSON.stringify(opts) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminGetLiveRooms(apiUrl: string, authToken: string, code: string) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; rooms?: AdminLiveRoomItem[]; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/rooms?code=${encodeURIComponent(code)}`
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminRoomAction(
  apiUrl: string,
  authToken: string,
  roomCode: string,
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
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/rooms/${encodeURIComponent(roomCode)}/action`,
      { method: 'POST', body: JSON.stringify(opts) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminClearQueue(apiUrl: string, authToken: string) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; clearedCount?: number; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/queue/clear',
      { method: 'POST' }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminPurgeOpenRooms(apiUrl: string, authToken: string) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; purgedCount?: number; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/rooms/purge-open',
      { method: 'POST' }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminReadSiteConfig(apiUrl: string, authToken: string) {
  try {
    const res = await fetch(`${apiUrl}/api/admin/site`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json().then(localizeResult)) as { config?: SiteConfig };
    return res.ok && data.config ? data.config : null;
  } catch {
    return null;
  }
}

export async function apiAdminUpdateSiteConfig(
  apiUrl: string,
  authToken: string,
  patch: Partial<SiteConfig>
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; config?: SiteConfig; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/site',
      { method: 'PUT', body: JSON.stringify(patch) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminBroadcastNotice(
  apiUrl: string,
  authToken: string,
  text: string,
  tone: SiteBannerTone = 'info'
) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; deliveredCount?: number; error?: string }>(
      apiUrl,
      authToken,
      '/api/admin/broadcast',
      { method: 'POST', body: JSON.stringify({ text, tone }) }
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminGetAuditLog(apiUrl: string, authToken: string, limit = 100) {
  if (!authToken) return { ok: false, error: uiText('Yetkisiz.', 'Unauthorized.') };
  try {
    return await adminFetchJson<{ ok: boolean; entries?: AdminAuditEntry[]; error?: string }>(
      apiUrl,
      authToken,
      `/api/admin/audit?limit=${limit}`
    );
  } catch {
    return { ok: false, error: uiText('Sunucu hatası.', 'Server error.') };
  }
}

export async function apiAdminFetchFairPlayFlags(
  apiUrl: string,
  authToken: string,
  status: FairPlayStatus | 'all' = 'all'
): Promise<{ ok: boolean; flags?: FairPlayFlag[]; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(
      `${apiUrl}/api/admin/fair-play?status=${encodeURIComponent(status)}`,
      { headers: { Authorization: `Bearer ${authToken}` } }
    );
    const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
      ok?: boolean;
      flags?: FairPlayFlag[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Fair Play kayıtları alınamadı.', 'Could not load fair play records.') };
    }
    return { ok: true, flags: data.flags ?? [] };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}

export async function apiAdminUpdateFairPlayFlag(
  apiUrl: string,
  authToken: string,
  flagId: string,
  status: FairPlayStatus
): Promise<{ ok: boolean; flag?: FairPlayFlag; error?: string }> {
  if (!authToken) return { ok: false, error: uiText('Oturum gerekli.', 'Sign in first.') };
  try {
    const res = await fetch(`${apiUrl}/api/admin/fair-play/${encodeURIComponent(flagId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ status }),
    });
    const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
      ok?: boolean;
      flag?: FairPlayFlag;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || uiText('Güncellenemedi.', 'Could not update.') };
    }
    return { ok: true, flag: data.flag };
  } catch {
    return { ok: false, error: uiText('Sunucuya ulaşılamadı.', 'Could not reach the server.') };
  }
}
