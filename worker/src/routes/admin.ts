import type { SystemAction } from '../../../shared/system.ts';
import type {
  Color,
  FairPlayStatus,
  PlayerTitle,
  ReportStatus,
  SiteBannerTone,
  SiteConfig,
  UserStats,
} from '../../../shared/protocol.ts';
import { getHubStub, getRateLimitStub, type Env } from '../env.ts';
import { extractAuthToken, jsonResponse, rateLimitResponse, readJson } from './http.ts';

export interface AdminRouteContext {
  ip: string;
  sample: { since: number; calls: number; errors: number; limited: number; elapsed: number };
  clearOpenRoomsCache: () => void;
  setSiteConfigCache: (config: SiteConfig | null) => void;
}

export async function handleAdminRoutes(
  request: Request,
  url: URL,
  env: Env,
  ctx: AdminRouteContext
): Promise<Response | null> {
  if (!url.pathname.startsWith('/api/admin/')) return null;

  if (url.pathname === '/api/admin/system' && ['GET', 'POST'].includes(request.method)) {
    const token = extractAuthToken(request);
    if (!token) return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
    let action: SystemAction | undefined;
    if (request.method === 'POST') {
      const parsed = await readJson<SystemAction>(request);
      if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
      const cmd = parsed.data;
      if (cmd?.action === 'backup') action = { action: 'backup' };
      else if (
        cmd?.action === 'restore' &&
        typeof cmd.confirmation === 'string' &&
        cmd.confirmation.length <= 128 &&
        typeof cmd.id === 'string' &&
        /^[a-f0-9-]{36}$/.test(cmd.id) &&
        typeof cmd.player === 'string' &&
        /^[a-zA-Z0-9_-]{1,80}$/.test(cmd.player)
      ) {
        const key = 'restore:' + ctx.ip;
        const limit = await getRateLimitStub(env, key).checkPersistentRateLimit(key, 5, 15 * 60_000);
        if (!limit.allowed) {
          return rateLimitResponse(request, env, 'Daha sonra tekrar deneyin.', limit.retryAfterSec);
        }
        action = cmd;
      } else {
        return jsonResponse(request, env, { ok: false, error: 'İşlem geçersiz.' }, 400);
      }
    }
    const result = await getHubStub(env).adminSystem(token, { ...ctx.sample }, action);
    if (result.ok && action?.action === 'restore') ctx.setSiteConfigCache(null);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/stats') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const result = await getHubStub(env).adminGetStats(authToken);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/reports') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const statusParam = (url.searchParams.get('status') || 'all') as ReportStatus | 'all';
    const result = await getHubStub(env).adminListReports(authToken, statusParam);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/reports/bulk') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{ status?: ReportStatus; onlyOpen?: boolean }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    if (!parsed.data.status) {
      return jsonResponse(request, env, { ok: false, error: 'Durum zorunludur.' }, 400);
    }
    const result = await getHubStub(env).adminBulkUpdateReports(
      authToken,
      parsed.data.status,
      parsed.data.onlyOpen ?? true
    );
    return jsonResponse(request, env, result, result.status);
  }

  const adminReportMatch = url.pathname.match(/^\/api\/admin\/reports\/([^/]+)$/);
  if (request.method === 'POST' && adminReportMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{ status?: ReportStatus; resolutionNote?: string }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    if (!parsed.data.status) {
      return jsonResponse(request, env, { ok: false, error: 'Durum zorunludur.' }, 400);
    }
    const reportId = decodeURIComponent(adminReportMatch[1]);
    const result = await getHubStub(env).adminUpdateReport(
      authToken,
      reportId,
      parsed.data.status,
      parsed.data.resolutionNote
    );
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'DELETE' && adminReportMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const reportId = decodeURIComponent(adminReportMatch[1]);
    const result = await getHubStub(env).adminDeleteReport(authToken, reportId);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/users') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const q = url.searchParams.get('q') || '';
    const result = await getHubStub(env).adminSearchUsers(
      authToken,
      q,
      url.searchParams.get('filter') || 'all',
      Number(url.searchParams.get('page'))
    );
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/users') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{
      username?: string;
      title?: PlayerTitle | null;
      rating?: number;
      role?: 'user' | 'mod';
    }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const result = await getHubStub(env).adminCreateUser(authToken, {
      username: parsed.data.username || 'Oyuncu',
      title: parsed.data.title,
      rating: parsed.data.rating,
      role: parsed.data.role,
    });
    return jsonResponse(request, env, result, result.status);
  }

  const adminUserEditMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)\/edit$/);
  if (request.method === 'POST' && adminUserEditMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{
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
    }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const targetId = decodeURIComponent(adminUserEditMatch[1]);
    const result = await getHubStub(env).adminEditUser(authToken, targetId, parsed.data);
    return jsonResponse(request, env, result, result.status);
  }

  const adminUserMatch = url.pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (request.method === 'GET' && adminUserMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const targetId = decodeURIComponent(adminUserMatch[1]);
    const result = await getHubStub(env).adminGetUserDetail(authToken, targetId);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'PATCH' && adminUserMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{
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
    }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const targetId = decodeURIComponent(adminUserMatch[1]);
    const result = await getHubStub(env).adminEditUser(authToken, targetId, parsed.data);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'DELETE' && adminUserMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const targetId = decodeURIComponent(adminUserMatch[1]);
    const result = await getHubStub(env).adminModerateUser(authToken, {
      targetUserId: targetId,
      action: 'delete_account',
    });
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/moderate') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{
      targetUserId?: string;
      action?:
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
    }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    if (!parsed.data.targetUserId || !parsed.data.action) {
      return jsonResponse(request, env, { ok: false, error: 'Eksik moderasyon parametresi.' }, 400);
    }
    const result = await getHubStub(env).adminModerateUser(authToken, {
      targetUserId: parsed.data.targetUserId,
      action: parsed.data.action,
      durationMinutes: parsed.data.durationMinutes,
      reason: parsed.data.reason,
      title: parsed.data.title,
    });
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/rooms') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const result = await getHubStub(env).adminGetLiveRooms(authToken, url.searchParams.get('code') || '');
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/rooms/purge-open') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const result = await getHubStub(env).adminPurgeOpenRooms(authToken);
    if (result.ok) ctx.clearOpenRoomsCache();
    return jsonResponse(request, env, result, result.status);
  }

  const adminRoomActionMatch = url.pathname.match(/^\/api\/admin\/rooms\/([^/]+)\/action$/);
  if (request.method === 'POST' && adminRoomActionMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{
      action?:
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
    }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    if (!parsed.data.action) {
      return jsonResponse(request, env, { ok: false, error: 'Oda komutu zorunludur.' }, 400);
    }
    const code = decodeURIComponent(adminRoomActionMatch[1]);
    const res = await getHubStub(env).adminRoomAction(authToken, code, {
      action: parsed.data.action,
      result: parsed.data.result,
      reason: parsed.data.reason,
      message: parsed.data.message,
      side: parsed.data.side,
      deltaSeconds: parsed.data.deltaSeconds,
    });
    if (res.ok && ['abort', 'force_result', 'delete_listing'].includes(parsed.data.action)) {
      ctx.clearOpenRoomsCache();
    }
    return jsonResponse(request, env, res, res.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/queue/clear') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const result = await getHubStub(env).adminClearQueue(authToken);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/site') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const result = await getHubStub(env).adminGetSiteConfig(authToken);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'PUT' && url.pathname === '/api/admin/site') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<Partial<SiteConfig>>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const result = await getHubStub(env).adminUpdateSiteConfig(authToken, parsed.data);
    if (result.ok && result.config) {
      ctx.setSiteConfigCache(result.config);
    }
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/admin/broadcast') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{ text?: string; tone?: SiteBannerTone }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const result = await getHubStub(env).adminBroadcastNotice(
      authToken,
      parsed.data.text || '',
      parsed.data.tone || 'info'
    );
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/audit') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const limit = Number(url.searchParams.get('limit') || 100);
    const result = await getHubStub(env).adminGetAuditLog(authToken, limit);
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/fair-play') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const statusParam = (url.searchParams.get('status') || 'all') as FairPlayStatus | 'all';
    const result = await getHubStub(env).adminListFairPlayFlags(authToken, statusParam);
    return jsonResponse(request, env, result, result.status);
  }

  const fairPlayMatch = url.pathname.match(/^\/api\/admin\/fair-play\/([^/]+)$/);
  if (request.method === 'PATCH' && fairPlayMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
    }
    const parsed = await readJson<{ status?: FairPlayStatus }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const st = parsed.data.status;
    if (st !== 'pending' && st !== 'reviewed' && st !== 'cleared') {
      return jsonResponse(request, env, { ok: false, error: 'Geçersiz durum.' }, 400);
    }
    const result = await getHubStub(env).adminUpdateFairPlayFlag(
      authToken,
      decodeURIComponent(fairPlayMatch[1]),
      st
    );
    return jsonResponse(request, env, result, result.status);
  }

  return null;
}
