import type {
  ColorPreference,
  OpenRoomListing,
  PlayerTitle,
  ReportCategory,
  ReportStatus,
} from '../../shared/protocol';
import { ChessRoom } from './ChessRoom';
import { LobbyHub } from './LobbyHub';
import {
  generateCode,
  getHubStub,
  getRateLimitStub,
  normalizeAccountCode,
  sanitizeGuestName,
  type Env,
} from './env';

export { ChessRoom, LobbyHub };

const MAX_JSON_BYTES = 128 * 1024;
const OPEN_ROOMS_CACHE_TTL_MS = 2_000;
let cachedOpenRooms: { ts: number; rooms: OpenRoomListing[] } | null = null;

function isOriginAllowed(origin: string, env: Env): boolean {
  if (!origin) return false;
  if (env.ALLOWED_ORIGINS) {
    const allowed = env.ALLOWED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowed.includes('*')) return true;
    return allowed.includes(origin);
  }
  try {
    const u = new URL(origin);
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    if (u.protocol === 'https:' && (u.hostname.endsWith('.workers.dev') || u.hostname.endsWith('.pages.dev'))) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const defaultOrigin =
    (env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .find((s) => s && s !== '*') || 'https://cloudchess-web.dagahmett1221.workers.dev';
  const allowOrigin = isOriginAllowed(origin, env) ? origin : defaultOrigin;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Room-Token',
    'Access-Control-Expose-Headers': 'Retry-After',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    Vary: 'Origin',
  };
}

function jsonResponse(
  request: Request,
  env: Env,
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(data, {
    status,
    headers: { ...buildCorsHeaders(request, env), ...extraHeaders },
  });
}

function rateLimitResponse(
  request: Request,
  env: Env,
  error: string,
  retryAfterSec: number
): Response {
  return jsonResponse(
    request,
    env,
    { ok: false, error, retryAfterSec },
    429,
    { 'Retry-After': String(Math.max(1, retryAfterSec)) }
  );
}

type JsonParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 400 | 413; error: string };

async function readJson<T>(request: Request): Promise<JsonParseResult<T>> {
  const cl = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(cl) && cl > MAX_JSON_BYTES) {
    return { ok: false, status: 413, error: 'İstek gövdesi çok büyük.' };
  }
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) {
      return { ok: false, status: 413, error: 'İstek gövdesi çok büyük.' };
    }
    if (!text.trim()) {
      return { ok: false, status: 400, error: 'Geçersiz JSON gövdesi.' };
    }
    return { ok: true, data: JSON.parse(text) as T };
  } catch {
    return { ok: false, status: 400, error: 'Geçersiz JSON gövdesi.' };
  }
}

function extractAuthToken(request: Request, bodyToken?: string): string {
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return bodyToken || '';
}

function getClientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'local'
  );
}

async function sha256Prefix(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf).slice(0, 12))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const cors = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: cors });
    }

    const url = new URL(request.url);
    const ip = getClientIp(request);

    if (
      url.searchParams.has('authToken') ||
      url.searchParams.has('ticket') ||
      url.searchParams.has('token')
    ) {
      return jsonResponse(
        request,
        env,
        { ok: false, error: 'Güvenlik nedeniyle URL parametresinde anahtar taşınamaz.' },
        401
      );
    }

    try {
      if (request.method === 'GET' && url.pathname === '/') {
        return new Response('CloudChess Worker OK', { status: 200, headers: cors });
      }

      // --- Hesap, Çoklu Oturum Yönetimi & WS Bileti ---

      if (request.method === 'POST' && url.pathname === '/api/auth/register') {
        const ua = request.headers.get('User-Agent') || '';
        if (/(bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|discordbot|preview)/i.test(ua)) {
          return jsonResponse(
            request,
            env,
            { ok: false, error: 'Otomatik istemciler kayıt oluşturamaz.' },
            403
          );
        }

        const [rl1m, rl15m, rlGlobal] = await Promise.all([
          getRateLimitStub(env, `ip:reg1m:${ip}`).checkPersistentRateLimit(
            `ip:reg1m:${ip}`,
            12,
            60_000
          ),
          getRateLimitStub(env, `ip:reg15m:${ip}`).checkPersistentRateLimit(
            `ip:reg15m:${ip}`,
            40,
            15 * 60_000
          ),
          getRateLimitStub(env, 'global:reg1m').checkPersistentRateLimit(
            'global:reg1m',
            120,
            60_000
          ),
        ]);
        const blocked = [rl1m, rl15m, rlGlobal].find((r) => !r.allowed);
        if (blocked) {
          return rateLimitResponse(
            request,
            env,
            'Çok fazla kayıt denemesi. Lütfen biraz bekleyin.',
            blocked.retryAfterSec
          );
        }
        const parsed = await readJson<{ username?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const result = await getHubStub(env).registerUser(parsed.data.username || 'Oyuncu');
        return jsonResponse(request, env, result, 200);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/login') {
        const ipRl = await getRateLimitStub(env, `ip:login:${ip}`).checkPersistentRateLimit(
          `ip:login:${ip}`,
          10,
          15 * 60_000
        );
        if (!ipRl.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Çok fazla giriş denemesi. 15 dakika sonra tekrar deneyin.',
            ipRl.retryAfterSec
          );
        }

        const parsed = await readJson<{ accountCode?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        if (!parsed.data.accountCode) {
          return jsonResponse(request, env, { ok: false, error: 'Hesap kodu zorunludur.' }, 400);
        }

        const normalized = normalizeAccountCode(parsed.data.accountCode) || parsed.data.accountCode;
        const codeHash = await sha256Prefix(normalized);
        const codeRl = await getRateLimitStub(env, `code:login:${codeHash}`).checkPersistentRateLimit(
          `code:login:${codeHash}`,
          15,
          15 * 60_000
        );
        if (!codeRl.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Bu hesap kodu için çok fazla deneme yapıldı. Lütfen bekleyin.',
            codeRl.retryAfterSec
          );
        }

        const result = await getHubStub(env).loginWithCode(parsed.data.accountCode);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'GET' && url.pathname === '/api/auth/me') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).getMe(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/refresh') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).refreshSession(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/logout') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).logoutSession(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/logout-all') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        let keepCurrent = false;
        const parsed = await readJson<{ keepCurrent?: boolean }>(request);
        if (parsed.ok) {
          keepCurrent = Boolean(parsed.data.keepCurrent);
        } else if (parsed.status === 413) {
          return jsonResponse(request, env, { ok: false, error: parsed.error }, 413);
        }
        const result = await getHubStub(env).logoutAllSessions(authToken, keepCurrent);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/ws-ticket') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).issueWsTicket(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/profile') {
        const parsed = await readJson<{ username?: string; authToken?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const authToken = extractAuthToken(request, parsed.data.authToken);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).updateUsername(authToken, parsed.data.username || '');
        return jsonResponse(request, env, result, result.status);
      }

      // --- Arkadaşlar, Engelleme & Maç Geçmişi ---

      if (request.method === 'GET' && url.pathname === '/api/friends') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).getFriendsData(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/friends/request') {
        const parsed = await readJson<{ target?: string; authToken?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const authToken = extractAuthToken(request, parsed.data.authToken);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).sendFriendRequest(authToken, parsed.data.target || '');
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/friends/respond') {
        const parsed = await readJson<{ fromUserId?: string; accept?: boolean; authToken?: string }>(
          request
        );
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        if (!parsed.data.fromUserId) {
          return jsonResponse(request, env, { ok: false, error: 'Kullanıcı kimliği eksik.' }, 400);
        }
        const authToken = extractAuthToken(request, parsed.data.authToken);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).respondFriendRequest(
          authToken,
          parsed.data.fromUserId,
          Boolean(parsed.data.accept)
        );
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/friends/remove') {
        const parsed = await readJson<{ friendUserId?: string; authToken?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        if (!parsed.data.friendUserId) {
          return jsonResponse(request, env, { ok: false, error: 'Arkadaş kimliği eksik.' }, 400);
        }
        const authToken = extractAuthToken(request, parsed.data.authToken);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const result = await getHubStub(env).removeFriend(authToken, parsed.data.friendUserId);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/users/block') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const parsed = await readJson<{ targetUserId?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        if (!parsed.data.targetUserId) {
          return jsonResponse(request, env, { ok: false, error: 'Hedef kullanıcı eksik.' }, 400);
        }
        const result = await getHubStub(env).blockUser(authToken, parsed.data.targetUserId);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/users/unblock') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const parsed = await readJson<{ targetUserId?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        if (!parsed.data.targetUserId) {
          return jsonResponse(request, env, { ok: false, error: 'Hedef kullanıcı eksik.' }, 400);
        }
        const result = await getHubStub(env).unblockUser(authToken, parsed.data.targetUserId);
        return jsonResponse(request, env, result, result.status);
      }

      const userGamesMatch = url.pathname.match(/^\/api\/users\/([^/]+)\/games$/);
      if (request.method === 'GET' && userGamesMatch) {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme gerekli.' }, 401);
        }
        const userId = decodeURIComponent(userGamesMatch[1]);
        const result = await getHubStub(env).getUserProfileAndGames(authToken, userId);
        return jsonResponse(request, env, result, result.status);
      }

      const gameAccMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/accuracy$/);
      if (request.method === 'POST' && gameAccMatch) {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme gerekli.' }, 401);
        }
        const gameId = decodeURIComponent(gameAccMatch[1]);
        const parsed = await readJson<{
          whiteAccuracy?: number;
          blackAccuracy?: number;
          opening?: string;
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        if (!Number.isFinite(parsed.data.whiteAccuracy) || !Number.isFinite(parsed.data.blackAccuracy)) {
          return jsonResponse(request, env, { ok: false, error: 'Geçersiz doğruluk verisi.' }, 400);
        }
        const result = await getHubStub(env).updateGameAccuracy(
          authToken,
          gameId,
          Number(parsed.data.whiteAccuracy),
          Number(parsed.data.blackAccuracy),
          typeof parsed.data.opening === 'string' ? parsed.data.opening : undefined
        );
        return jsonResponse(request, env, result, result.status);
      }

      // --- Şikayetler & Admin Moderasyon ---

      if (request.method === 'POST' && url.pathname === '/api/reports') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const parsed = await readJson<{
          targetUserId?: string;
          targetHandle?: string;
          category?: ReportCategory;
          reason?: string;
          roomCode?: string;
          gameId?: string;
          pgn?: string;
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const result = await getHubStub(env).createReport(authToken, {
          targetUserId: parsed.data.targetUserId,
          targetHandle: parsed.data.targetHandle,
          category: parsed.data.category || 'other',
          reason: parsed.data.reason || '',
          roomCode: parsed.data.roomCode,
          gameId: parsed.data.gameId,
          pgn: parsed.data.pgn,
        });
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

      if (request.method === 'GET' && url.pathname === '/api/admin/users') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const q = url.searchParams.get('q') || '';
        const result = await getHubStub(env).adminSearchUsers(authToken, q);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/admin/moderate') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme eksik.' }, 401);
        }
        const parsed = await readJson<{
          targetUserId?: string;
          action?: 'mute' | 'unmute' | 'ban' | 'unban' | 'set_title';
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
        const result = await getHubStub(env).adminGetLiveRooms(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      // --- Odalar ---

      if (request.method === 'GET' && url.pathname === '/api/rooms/open') {
        const now = Date.now();
        if (cachedOpenRooms && now - cachedOpenRooms.ts < OPEN_ROOMS_CACHE_TTL_MS) {
          return jsonResponse(request, env, { ok: true, rooms: cachedOpenRooms.rooms }, 200);
        }
        const rooms = await getHubStub(env).getOpenRooms();
        cachedOpenRooms = { ts: now, rooms };
        return jsonResponse(request, env, { ok: true, rooms }, 200);
      }

      if (request.method === 'POST' && url.pathname === '/api/rooms') {
        const hub = getHubStub(env);

        const [ipRl5, ipRl60] = await Promise.all([
          getRateLimitStub(env, `ip:room5:${ip}`).checkPersistentRateLimit(
            `ip:room5:${ip}`,
            6,
            5 * 60_000
          ),
          getRateLimitStub(env, `ip:room60:${ip}`).checkPersistentRateLimit(
            `ip:room60:${ip}`,
            20,
            60 * 60_000
          ),
        ]);
        if (!ipRl5.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Çok hızlı oda oluşturuyorsunuz. Lütfen biraz bekleyin.',
            ipRl5.retryAfterSec
          );
        }
        if (!ipRl60.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Saatlik oda oluşturma sınırına ulaştınız.',
            ipRl60.retryAfterSec
          );
        }

        const parsed = await readJson<{
          initialMs?: number;
          incrementMs?: number;
          colorPref?: ColorPreference;
          initialFen?: string;
          isPublic?: boolean;
          hostName?: string;
          authToken?: string;
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { error: parsed.error }, parsed.status);

        const body = parsed.data;
        const rawInitial = Number(body.initialMs ?? 300_000);
        const rawIncrement = Number(body.incrementMs ?? 3_000);
        if (!Number.isFinite(rawInitial) || !Number.isFinite(rawIncrement)) {
          return jsonResponse(request, env, { error: 'Geçersiz süre değerleri.' }, 400);
        }

        const initialMs = Math.max(30_000, Math.min(7_200_000, Math.round(rawInitial)));
        const incrementMs = Math.max(0, Math.min(120_000, Math.round(rawIncrement)));
        const colorPref: ColorPreference =
          body.colorPref === 'w' || body.colorPref === 'b' ? body.colorPref : 'random';

        let hostName = sanitizeGuestName(body.hostName || 'Misafir');
        let hostHandle: string | undefined;
        let hostTitle: PlayerTitle | undefined;
        let hostRating: number | undefined;
        let ownerKey = `ip:${ip}`;

        const authToken = extractAuthToken(request, body.authToken);
        if (authToken) {
          const me = await hub.getMe(authToken);
          if (me.banned) {
            return jsonResponse(
              request,
              env,
              { error: me.error || 'Hesabınız askıya alındı.' },
              403
            );
          }
          if (me.ok && me.profile) {
            hostName = me.profile.username;
            hostHandle = me.profile.handle;
            hostTitle = me.profile.title;
            hostRating = me.profile.rating.rating;
            ownerKey = `u:${me.profile.userId}`;

            const userRl = await getRateLimitStub(
              env,
              `u:room5:${me.profile.userId}`
            ).checkPersistentRateLimit(`u:room5:${me.profile.userId}`, 5, 5 * 60_000);
            if (!userRl.allowed) {
              return rateLimitResponse(
                request,
                env,
                'Çok hızlı oda oluşturuyorsunuz. Lütfen biraz bekleyin.',
                userRl.retryAfterSec
              );
            }
          }
        }

        for (let attempt = 0; attempt < 5; attempt++) {
          const roomCode = generateCode(6);
          const reserved = await hub.reserveRoomCreation(ownerKey, roomCode);
          if (!reserved.ok) {
            return rateLimitResponse(
              request,
              env,
              reserved.error || 'Çok fazla bekleyen odanız var.',
              reserved.retryAfterSec ?? 60
            );
          }

          const id = env.CHESS_ROOM.idFromName(roomCode);
          const stub = env.CHESS_ROOM.get(id);

          const created = await stub.initRoom({
            roomCode,
            timeControl: { initialMs, incrementMs },
            colorPref,
            initialFen: body.initialFen,
            isPublic: Boolean(body.isPublic),
            hostName,
            hostHandle,
            hostTitle,
            hostRating,
          });

          if (created.ok) {
            if (body.isPublic) cachedOpenRooms = null;
            return jsonResponse(request, env, { roomCode }, 200);
          }

          await hub.releaseRoomCreation(roomCode).catch(() => {});
          if (created.error && created.error !== 'Oda kodu çakıştı.') {
            return jsonResponse(request, env, { error: created.error }, 400);
          }
        }

        return jsonResponse(request, env, { error: 'Oda kodu üretilemedi, tekrar deneyin.' }, 503);
      }

      const checkMatch = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{5,6})\/check$/i);
      if ((request.method === 'GET' || request.method === 'POST') && checkMatch) {
        const roomCode = checkMatch[1].toUpperCase();
        const id = env.CHESS_ROOM.idFromName(roomCode);
        const stub = env.CHESS_ROOM.get(id);
        const roomToken = request.headers.get('X-Room-Token') || '';
        const result = await stub.checkAccess({
          token: roomToken,
          spectate: url.searchParams.get('spectate') === '1',
        });
        return jsonResponse(request, env, result, result.status);
      }

      // --- WebSocket Bağlantıları ---

      const wsOrigin = request.headers.get('Origin') || '';
      if (
        request.headers.get('Upgrade') === 'websocket' &&
        wsOrigin &&
        !isOriginAllowed(wsOrigin, env)
      ) {
        return new Response('Forbidden origin', { status: 403 });
      }

      if (url.pathname === '/ws/hub' && request.headers.get('Upgrade') === 'websocket') {
        return getHubStub(env).fetch(request);
      }

      const wsMatch = url.pathname.match(/^\/ws\/([A-Z0-9]{5,6})$/i);
      if (wsMatch && request.headers.get('Upgrade') === 'websocket') {
        const roomCode = wsMatch[1].toUpperCase();
        const id = env.CHESS_ROOM.idFromName(roomCode);
        const stub = env.CHESS_ROOM.get(id);
        return stub.fetch(request);
      }

      return new Response('Not Found', { status: 404, headers: cors });
    } catch (err) {
      console.error('[CloudChess Worker Error]', {
        method: request.method,
        path: url.pathname,
        err,
      });
      return jsonResponse(
        request,
        env,
        { ok: false, error: 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.' },
        500
      );
    }
  },
};
