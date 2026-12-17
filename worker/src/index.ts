import type { SystemAction } from '../../shared/system';
import { vault } from './env';
export { RecoveryVault } from './RecoveryVault';
import { googleIdentity, passwordDigest, type AccountRequest, type Credentials } from './account';
import { generateChess960Position } from '../../shared/chess960';
import {
  normalizeTimeControl,
  type Color,
  type ColorPreference,
  type FairPlayStatus,
  type OpenRoomListing,
  type PlayerTitle,
  type ReportCategory,
  type ReportStatus,
  type SiteBannerTone,
  type SiteConfig,
  type TournamentFormat,
  type UserStats,
} from '../../shared/protocol';
import { ChessRoom } from './ChessRoom';
import { LobbyHub } from './LobbyHub';
import { RateLimiter } from './RateLimiter';
import { normalizeLichessGameId, type LichessExportGame } from './lichessElo';
import {
  generateCode,
  getAllRateLimitStubs,
  getChessRoomStub,
  getHubStub,
  getRateLimitStub,
  normalizeAccountCode,
  resolveRoomLocationHint,
  sanitizeGuestName,
  verifyTurnstile,
  type CfGeoHintInput,
  type Env,
} from './env';
import { renderBoardSvg } from './shareBoard';
import { isWebPushConfigured } from './webPush';

export { ChessRoom, LobbyHub, RateLimiter };

const MAX_JSON_BYTES = 128 * 1024;
const OPEN_ROOMS_CACHE_TTL_MS = 2_000;
const SITE_CONFIG_CACHE_TTL_MS = 15_000;
const TOURNAMENTS_CACHE_TTL_MS = 3_000;
const CLUBS_CACHE_TTL_MS = 5_000;
let cachedOpenRooms: { ts: number; rooms: OpenRoomListing[] } | null = null;
let cachedSiteConfig: { ts: number; config: SiteConfig } | null = null;
let cachedTournaments: { ts: number; data: unknown } | null = null;
let cachedClubs: { ts: number; data: unknown } | null = null;

// Never forward a credential to a redirect or to a configurable third-party host.
// The local Worker integration suite uses an isolated loopback fixture.
async function lichessJson<T>(env: Env, path: string, bearer?: string) {
  const local = env.LICHESS_API_BASE;
  const origin = local && /^http:\/\/127\.0\.0\.1:\d+$/.test(local) ? local : 'https://lichess.org';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(origin + path, {
      signal: controller.signal, redirect: 'manual',
      headers: { Accept: 'application/json', 'User-Agent': 'CloudChess (https://cloudchess.online)',
        ...(bearer && { Authorization: 'Bearer ' + bearer }) },
    });
    if (!response.ok) {
      await response.body?.cancel();
      return { status: response.status };
    }
    const data = await response.json() as T;
    if (!data || typeof data !== 'object') return { status: 502 };
    return { status: 200, data };
  } catch {
    return { status: 502 };
  } finally {
    clearTimeout(timer);
  }
}

function lichessFailure(request: Request, env: Env, status: number) {
  if (status === 429) return rateLimitResponse(request, env, 'Lichess istek sınırına ulaşıldı. Bir dakika sonra tekrar dene.', 60);
  if (status === 404) return jsonResponse(request, env, { ok: false, applied: false, error: 'Lichess maçı henüz yayınlanmadı.' }, 404);
  if (status === 401 || status === 403)
    return jsonResponse(request, env, { ok: false, applied: false, error: 'Lichess oturumu doğrulanamadı. Yeniden bağlan.' }, 400);
  return jsonResponse(request, env, { ok: false, applied: false, error: 'Lichess verisi şu an alınamadı.' }, 502);
}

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
      .find((s) => s && s !== '*') || 'https://cloudchess.online';
  const allowOrigin = isOriginAllowed(origin, env) ? origin : defaultOrigin;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Room-Token, X-Turnstile-Token',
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
    headers: { ...buildCorsHeaders(request, env), 'Cache-Control': 'private, no-store', ...extraHeaders },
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

async function accountRequest(request: Request, env: Env, register: boolean) {
  const parsed = await readJson<AccountRequest>(request);
  if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
  const input = parsed.data;
  const fail = (error: string, status = 400) => jsonResponse(request, env, { ok: false, error }, status);
  const hub = getHubStub(env);
  const link = input?.link === true && !register;
  const token = link ? extractAuthToken(request) : undefined;
  if (link && !token) return fail('Önce mevcut hesabına giriş yap.', 401);
  const limit = async (id: string) => {
    const key = 'login:identity:' + await sha256Prefix(id);
    const rl = await getRateLimitStub(env, key).checkPersistentRateLimit(key, 15, 15 * 60_000);
    if (!rl.allowed) return rateLimitResponse(request, env, 'Çok fazla deneme yapıldı.', rl.retryAfterSec);
  };
  if (!register && !link && typeof input?.accountCode === 'string') {
    const blocked = await limit(normalizeAccountCode(input.accountCode) || input.accountCode);
    if (blocked) return blocked;
    const result = await hub.loginWithCode(input.accountCode);
    return jsonResponse(request, env, result, result.status);
  }

  let credentials: Credentials;
  let username: string;
  if (input?.googleCode || input?.googleCredential) {
    const clientId = env.GOOGLE_CLIENT_ID || (await hub.getPublicSiteConfig()).googleClientId;
    const google = await googleIdentity({ ...env, GOOGLE_CLIENT_ID: clientId }, request.headers.get('Origin') || '', input).catch(() => null);
    if (!google) return fail('Google doğrulaması başarısız oldu. Tekrar dene.', 401);
    credentials = { method: 'google', key: google.key };
    username = google.username;
  } else {
    if (typeof input?.loginName !== 'string' || !/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]{3,20}$/.test(input.loginName))
      return fail('Kullanıcı adı 3–20 harf, rakam veya alt çizgi içermeli.');
    if (typeof input.password !== 'string' || input.password.length < 10 || input.password.length > 128)
      return fail('Şifre 10–128 karakter olmalı.');
    username = typeof input.username === 'string' ? input.username : input.loginName;
    const key = 'password:' + input.loginName.replace(/İ/g, 'i').toLowerCase();
    const blocked = await limit(key);
    if (blocked) return blocked;
    const salt = (!register && !link && await hub.passwordSalt(key)) || crypto.randomUUID();
    credentials = { method: 'password', key, salt, digest: await passwordDigest(input.password, salt) };
  }
  const result = await hub.authenticateAccount(credentials, username, register, token || undefined, input.supportsRecovery === true);
  return jsonResponse(request, env, result, result.status);
}

// Local to this isolate. No network or durable storage writes on the request path.
const sample = {since: 0, calls: 0, errors: 0, limited: 0, elapsed: 0};

async function handleRequest(request: Request, env: Env): Promise<Response> {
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
      if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname === '/') {
        return new Response(request.method === 'HEAD' ? null : 'CloudChess Worker OK', {
          status: 200,
          headers: cors,
        });
      }

      if (request.method === 'GET' && url.pathname === '/api/site') {
        const now = Date.now();
        if (cachedSiteConfig && now - cachedSiteConfig.ts < SITE_CONFIG_CACHE_TTL_MS) {
          return jsonResponse(request, env, { ok: true, config: cachedSiteConfig.config }, 200);
        }
        const config = await getHubStub(env).getPublicSiteConfig();
        cachedSiteConfig = { ts: now, config };
        return jsonResponse(request, env, { ok: true, config }, 200);
      }

      // --- Hesap, Çoklu Oturum Yönetimi & WS Bileti ---

      if (request.method === 'GET' && url.pathname === '/api/auth/google') {
        const clientId = env.GOOGLE_CLIENT_ID || (await getHubStub(env).getPublicSiteConfig()).googleClientId || null;
        const redirect = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
        return jsonResponse(request, env, { clientId, redirect }, 200, { 'Cache-Control': 'no-store' });
      }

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

        if (!(await verifyTurnstile(env, request.headers.get('X-Turnstile-Token'), ip))) {
          return jsonResponse(
            request,
            env,
            { ok: false, error: 'Doğrulama başarısız. Sayfayı yenileyip tekrar deneyin.' },
            403
          );
        }

        const siteCfg = await getHubStub(env).getPublicSiteConfig();
        if (siteCfg.maintenance.enabled || siteCfg.maintenance.disableRegistration) {
          return jsonResponse(
            request,
            env,
            {
              ok: false,
              error: siteCfg.maintenance.message || 'Yeni hesap kaydı geçici olarak kapatıldı.',
            },
            503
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
        return await accountRequest(request, env, true);
      }

      if (request.method === 'POST' && url.pathname === '/api/frame') {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, { ok: false }, 401);
        const body = await readJson<{ id: string; buy: boolean }>(request);
        if (!body.ok || typeof body.data?.id !== 'string') return jsonResponse(request, env, { ok: false }, 400);
        const result = await getHubStub(env).equipFrame(token, body.data.id, body.data.buy === true);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'GET' && url.pathname === '/api/season') {
        return jsonResponse(request, env, await getHubStub(env).seasonLeaders(), 200);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/recovery') {
        const key = 'recovery:' + ip;
        const limit = await getRateLimitStub(env, key).checkPersistentRateLimit(key, 8, 15 * 60_000);
        if (!limit.allowed) return rateLimitResponse(request, env, 'Biraz sonra tekrar dene.', limit.retryAfterSec);
        const parsed = await readJson<{ loginName: string; password: string; code?: string }>(request);
        const input = parsed.ok && parsed.data;
        if (!input || typeof input.loginName !== 'string' || !/^[a-zA-Z0-9_çğıöşüÇĞİÖŞÜ]{3,20}$/.test(input.loginName)
            || typeof input.password !== 'string' || input.password.length < 10 || input.password.length > 128)
          return jsonResponse(request, env, { ok: false, error: 'Giriş adını ve şifre uzunluğunu kontrol et.' }, 400);
        const identity = 'password:' + input.loginName.replace(/İ/g, 'i').toLowerCase();
        const token = extractAuthToken(request);
        const code = typeof input.code === 'string' && input.code.length <= 160
          ? input.code.replace(/[\s-]/g, '').toLowerCase() : undefined;
        const resetting = !!code && /^[a-f0-9]{64}$/.test(code);
        if (!resetting && (!token || input.code !== undefined))
          return jsonResponse(request, env, { ok: false, error: 'Kurtarma bilgileri geçersiz.' }, 400);
        const hub = getHubStub(env);
        const salt = (!resetting && await hub.passwordSalt(identity)) || crypto.randomUUID();
        const digest = await passwordDigest(input.password, salt);
        const result = await hub.recoverPassword(identity, salt, digest, code, token || undefined);
        return jsonResponse(request, env, result, result.ok ? 200 : 401, { 'Cache-Control': 'no-store' });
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

        return await accountRequest(request, env, false);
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

      if (request.method === 'GET' && url.pathname === '/api/leaderboard') {
        const authToken = extractAuthToken(request) || undefined;
        const limit = Number(url.searchParams.get('limit') || 50);
        const activeOnly = url.searchParams.get('activeOnly') === '1';
        const result = await getHubStub(env).getLeaderboard({
          authToken,
          limit,
          activeOnly,
        });
        return jsonResponse(request, env, result, result.status);
      }

      const userGamesMatch = url.pathname.match(/^\/api\/users\/([^/]+)\/games$/);
      if (request.method === 'GET' && userGamesMatch) {
        const authToken = extractAuthToken(request) || null;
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

      if (url.pathname === '/api/admin/system' && ['GET','POST'].includes(request.method)) {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, {ok:false, error:'Oturum gerekli.'}, 401);
        let action: SystemAction | undefined;
        if (request.method === 'POST') {
          const parsed = await readJson<SystemAction>(request);
          if (!parsed.ok) return jsonResponse(request, env, {ok:false, error:parsed.error}, parsed.status);
          const cmd = parsed.data;
          if (cmd?.action === 'backup') action = {action:'backup'};
          else if (cmd?.action === 'restore' && typeof cmd.confirmation === 'string' && cmd.confirmation.length <= 128
            && typeof cmd.id === 'string' && /^[a-f0-9-]{36}$/.test(cmd.id)
            && typeof cmd.player === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(cmd.player)) {
            const key = 'restore:' + ip;
            const limit = await getRateLimitStub(env, key).checkPersistentRateLimit(key, 5, 15 * 60_000);
            if (!limit.allowed) return rateLimitResponse(request,env,'Daha sonra tekrar deneyin.',limit.retryAfterSec);
            action = cmd;
          } else return jsonResponse(request, env, {ok:false,error:'İşlem geçersiz.'}, 400);
        }
        const result = await getHubStub(env).adminSystem(token, {...sample}, action);
        if (result.ok && action?.action === 'restore') cachedSiteConfig = null;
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
        const result = await getHubStub(env).adminSearchUsers(authToken, q, url.searchParams.get('filter') || 'all', Number(url.searchParams.get('page')));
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
        if (result.ok) cachedOpenRooms = null;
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
        if (res.ok && (['abort', 'force_result', 'delete_listing'].includes(parsed.data.action))) {
          cachedOpenRooms = null;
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
          cachedSiteConfig = { ts: Date.now(), config: result.config };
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

      // --- Turnuvalar ---

      if (request.method === 'GET' && url.pathname === '/api/tournaments') {
        const now = Date.now();
        if (cachedTournaments && now - cachedTournaments.ts < TOURNAMENTS_CACHE_TTL_MS) {
          return jsonResponse(request, env, cachedTournaments.data, 200);
        }
        const result = await getHubStub(env).listTournaments();
        if (result.ok) {
          cachedTournaments = { ts: now, data: result };
        }
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/tournaments') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Turnuva oluşturmak için giriş yapın.' }, 401);
        }
        const parsed = await readJson<{
          name?: string;
          description?: string;
          timeControl?: { initialMs?: number; incrementMs?: number };
          durationMinutes?: number;
          startDelayMinutes?: number;
          rated?: boolean;
          maxPlayers?: number;
          password?: string;
          format?: TournamentFormat;
          totalRounds?: number;
          clubId?: string;
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const result = await getHubStub(env).createTournament(authToken, {
          name: parsed.data.name || '',
          description: parsed.data.description,
          timeControl: parsed.data.timeControl,
          durationMinutes: parsed.data.durationMinutes,
          startDelayMinutes: parsed.data.startDelayMinutes,
          rated: parsed.data.rated,
          maxPlayers: parsed.data.maxPlayers,
          password: parsed.data.password,
          format: parsed.data.format,
          totalRounds: parsed.data.totalRounds,
          clubId: parsed.data.clubId,
        });
        if (result.ok) cachedTournaments = null;
        return jsonResponse(request, env, result, result.status);
      }

      const tournSubMatch = url.pathname.match(/^\/api\/tournaments\/([^/]+)\/(join|leave|start|cancel)$/);
      if (request.method === 'POST' && tournSubMatch) {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
        }
        const id = decodeURIComponent(tournSubMatch[1]);
        const action = tournSubMatch[2];
        const hub = getHubStub(env);

        if (action === 'join') {
          let password: string | undefined;
          const cl = Number(request.headers.get('Content-Length') || 0);
          if (cl > 0) {
            const parsed = await readJson<{ password?: string }>(request);
            if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
            password = parsed.data.password;
          }
          const result = await hub.joinTournament(authToken, id, password);
          if (result.ok) cachedTournaments = null;
          return jsonResponse(request, env, result, result.status);
        }
        if (action === 'leave') {
          const result = await hub.leaveTournament(authToken, id);
          if (result.ok) cachedTournaments = null;
          return jsonResponse(request, env, result, result.status);
        }
        if (action === 'start') {
          const result = await hub.startTournamentNow(authToken, id);
          if (result.ok) cachedTournaments = null;
          return jsonResponse(request, env, result, result.status);
        }
        if (action === 'cancel') {
          const result = await hub.cancelTournament(authToken, id);
          if (result.ok) cachedTournaments = null;
          return jsonResponse(request, env, result, result.status);
        }
      }

      const tournDetailMatch = url.pathname.match(/^\/api\/tournaments\/([^/]+)$/);
      if (request.method === 'GET' && tournDetailMatch) {
        const authToken = extractAuthToken(request) || undefined;
        const id = decodeURIComponent(tournDetailMatch[1]);
        const result = await getHubStub(env).getTournament(id, authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'DELETE' && tournDetailMatch) {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
        }
        const id = decodeURIComponent(tournDetailMatch[1]);
        const result = await getHubStub(env).deleteTournament(authToken, id);
        if (result.ok) cachedTournaments = null;
        return jsonResponse(request, env, result, result.status);
      }

      // --- Odalar ---

      // --- Yazışmalı Satranç & Kulüpler ---

      if (request.method === 'GET' && url.pathname === '/api/correspondence') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
        }
        const result = await getHubStub(env).getMyCorrespondenceGames(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'GET' && url.pathname === '/api/clubs') {
        const authToken = extractAuthToken(request) || undefined;
        if (!authToken) {
          const now = Date.now();
          if (cachedClubs && now - cachedClubs.ts < CLUBS_CACHE_TTL_MS) {
            return jsonResponse(request, env, cachedClubs.data, 200);
          }
          const result = await getHubStub(env).listClubs(undefined);
          if (result.ok) cachedClubs = { ts: now, data: result };
          return jsonResponse(request, env, result, result.status);
        }
        const result = await getHubStub(env).listClubs(authToken);
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/clubs') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
        }
        const parsed = await readJson<{
          name?: string;
          tag?: string;
          description?: string;
          isPrivate?: boolean;
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const result = await getHubStub(env).createClub(authToken, {
          name: parsed.data.name || '',
          tag: parsed.data.tag || '',
          description: parsed.data.description,
          isPrivate: parsed.data.isPrivate,
        });
        if (result.ok) cachedClubs = null;
        return jsonResponse(request, env, result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/clubs/join') {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
        }
        const parsed = await readJson<{ clubId?: string; inviteCode?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const result = await getHubStub(env).joinClub(authToken, parsed.data);
        if (result.ok) cachedClubs = null;
        return jsonResponse(request, env, result, result.status);
      }

      const clubLeaveMatch = url.pathname.match(/^\/api\/clubs\/([^/]+)\/leave$/);
      if (request.method === 'POST' && clubLeaveMatch) {
        const authToken = extractAuthToken(request);
        if (!authToken) {
          return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
        }
        const result = await getHubStub(env).leaveClub(
          authToken,
          decodeURIComponent(clubLeaveMatch[1])
        );
        if (result.ok) cachedClubs = null;
        return jsonResponse(request, env, result, result.status);
      }

      const clubMatch = url.pathname.match(/^\/api\/clubs\/([^/]+)$/);
      if (clubMatch) {
        const cid = decodeURIComponent(clubMatch[1]);
        if (request.method === 'GET') {
          const authToken = extractAuthToken(request) || undefined;
          const result = await getHubStub(env).getClub(cid, authToken);
          return jsonResponse(request, env, result, result.status);
        }
        if (request.method === 'DELETE') {
          const authToken = extractAuthToken(request);
          if (!authToken) {
            return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
          }
          const result = await getHubStub(env).deleteClub(authToken, cid);
          if (result.ok) cachedClubs = null;
          return jsonResponse(request, env, result, result.status);
        }
      }

      // --- Açık Odalar & Oda Oluşturma ---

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
          whiteInitialMs?: number;
          blackInitialMs?: number;
          daysPerMove?: number;
          chess960?: boolean;
          chess960Index?: number;
          colorPref?: ColorPreference;
          initialFen?: string;
          isPublic?: boolean;
          hostName?: string;
          authToken?: string;
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { error: parsed.error }, parsed.status);

        const body = parsed.data;
        const rawDays = Number(body.daysPerMove ?? 0);
        let timeControl = { initialMs: 300_000, incrementMs: 3_000 } as {
          initialMs: number;
          incrementMs: number;
          daysPerMove?: number;
        };
        let clockOdds: { w: number; b: number } | undefined;
        if (Number.isFinite(rawDays) && rawDays > 0) {
          timeControl = normalizeTimeControl({ daysPerMove: rawDays }).timeControl;
        } else {
          const rawInitial = Number(body.initialMs ?? 300_000);
          const rawIncrement = Number(body.incrementMs ?? 3_000);
          if (!Number.isFinite(rawInitial) || !Number.isFinite(rawIncrement)) {
            return jsonResponse(request, env, { error: 'Geçersiz süre değerleri.' }, 400);
          }
          timeControl = {
            initialMs: Math.max(30_000, Math.min(7_200_000, Math.round(rawInitial))),
            incrementMs: Math.max(0, Math.min(120_000, Math.round(rawIncrement))),
          };
          if (body.whiteInitialMs !== undefined || body.blackInitialMs !== undefined) {
            const rawW = Number(body.whiteInitialMs ?? timeControl.initialMs);
            const rawB = Number(body.blackInitialMs ?? timeControl.initialMs);
            if (!Number.isFinite(rawW) || !Number.isFinite(rawB)) {
              return jsonResponse(request, env, { error: 'Geçersiz handikap süre değerleri.' }, 400);
            }
            const wMs = Math.max(30_000, Math.min(7_200_000, Math.round(rawW)));
            const bMs = Math.max(30_000, Math.min(7_200_000, Math.round(rawB)));
            if (wMs !== bMs) {
              clockOdds = { w: wMs, b: bMs };
            }
          }
        }

        let effectiveFen = body.initialFen;
        let chess960Index: number | undefined;
        if (body.chess960 && !effectiveFen?.trim()) {
          const pos = generateChess960Position(body.chess960Index);
          effectiveFen = pos.fen;
          chess960Index = pos.index;
        }

        const colorPref: ColorPreference =
          body.colorPref === 'w' || body.colorPref === 'b' ? body.colorPref : 'random';

        let hostName = sanitizeGuestName(body.hostName || 'Misafir');
        let hostHandle: string | undefined;
        let hostTitle: PlayerTitle | undefined;
        let hostRating: number | undefined;
        let ownerKey = `ip:${ip}`;
        let callerIsAdmin = false;
        let callerAuthenticated = false;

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
            callerAuthenticated = true;
            callerIsAdmin = me.profile.role === 'admin';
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

        if (!callerIsAdmin) {
          const siteCfg = await hub.getPublicSiteConfig();
          if (siteCfg.maintenance.enabled || siteCfg.maintenance.disableRoomCreation) {
            return jsonResponse(
              request,
              env,
              {
                error:
                  siteCfg.maintenance.message || 'Oda oluşturma yönetici tarafından kapatıldı.',
              },
              503
            );
          }
          if (siteCfg.maintenance.disableGuestPlay && !callerAuthenticated) {
            return jsonResponse(
              request,
              env,
              { error: 'Misafir oyun geçici olarak kapalıdır. Hesap ile giriş yapın.' },
              403
            );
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

          const roomLocationHint = resolveRoomLocationHint(
            (request as Request & { cf?: CfGeoHintInput }).cf
          );
          const stub = getChessRoomStub(env, roomCode, roomLocationHint);

          const created = await stub.initRoom({
            roomCode,
            timeControl,
            clockOdds,
            colorPref,
            initialFen: effectiveFen,
            chess960Index,
            isPublic: Boolean(body.isPublic),
            hostName,
            hostHandle,
            hostTitle,
            hostRating,
          });

          if (created.ok) {
            if (body.isPublic) cachedOpenRooms = null;
            return jsonResponse(
              request,
              env,
              {
                roomCode,
                ...(chess960Index !== undefined ? { chess960Index } : {}),
              },
              200
            );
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

      // --- Paylaşım Tahtası (FEN -> SVG) ---

      if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname === '/api/share/board.svg') {
        const fen =
          url.searchParams.get('fen') ||
          'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
        const flip = url.searchParams.get('flip') === '1';
        const lastMove = url.searchParams.get('last') || url.searchParams.get('lastMove') || undefined;
        const title = url.searchParams.get('title') || undefined;
        const subtitle = url.searchParams.get('subtitle') || undefined;
        const format = url.searchParams.get('format') === 'square' ? 'square' : 'og';
        const rendered = renderBoardSvg({ fen, flip, lastMove, title, subtitle, format });
        if (!rendered.ok) {
          if (request.method === 'HEAD') {
            return new Response(null, { status: 400, headers: cors });
          }
          return jsonResponse(request, env, { ok: false, error: rendered.error }, 400);
        }
        const byteLen = new TextEncoder().encode(rendered.svg).byteLength;
        const svgHeaders = {
          ...cors,
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=86400, immutable',
          'X-Content-Type-Options': 'nosniff',
          'Content-Length': String(byteLen),
        };
        if (request.method === 'HEAD') {
          return new Response(null, { status: 200, headers: svgHeaders });
        }
        return new Response(rendered.svg, { status: 200, headers: svgHeaders });
      }

      // --- Lichess Hesap Bağlama & CloudChess ELO Eşitlemesi ---

      if (request.method === 'POST' && url.pathname === '/api/lichess/link') {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme gerekiyor.' }, 401);

        const rl = await getRateLimitStub(env, `ip:li_link:${ip}`).checkPersistentRateLimit(
          `ip:li_link:${ip}`,
          10,
          5 * 60_000
        );
        if (!rl.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Çok fazla Lichess bağlantı denemesi. Lütfen biraz bekleyin.',
            rl.retryAfterSec
          );
        }

        const parsed = await readJson<{ lichessAccessToken?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const lichessAccessToken =
          typeof parsed.data?.lichessAccessToken === 'string'
            ? parsed.data.lichessAccessToken.trim()
            : '';
        if (!/^[\x21-\x7e]{1,512}$/.test(lichessAccessToken)) {
          return jsonResponse(request, env, { ok: false, error: 'Geçersiz Lichess erişim anahtarı.' }, 400);
        }

        const hub = getHubStub(env);
        const access = await hub.checkLichessAccess(token);
        if (!access.ok) return jsonResponse(request, env, access, access.status);
        const account = await lichessJson<{ id?: string; username?: string }>(env, '/api/account', lichessAccessToken);
        if (!account.data) return lichessFailure(request, env, account.status);
        const acct = account.data;
        const lid = typeof acct.id === 'string' ? acct.id.trim() : '';
        const lusername = typeof acct.username === 'string' ? acct.username.trim() : lid;
        if (!lid) {
          return jsonResponse(request, env, { ok: false, error: 'Lichess hesap kimliği bulunamadı.' }, 502);
        }

        const res = await hub.linkLichessAccount(token, { id: lid, username: lusername });
        return jsonResponse(request, env, res, res.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/lichess/unlink') {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme gerekiyor.' }, 401);
        const res = await getHubStub(env).unlinkLichessAccount(token);
        return jsonResponse(request, env, res, res.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/lichess/session') {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, { ok: false, error: 'Yetkilendirme gerekiyor.' }, 401);

        const rl = await getRateLimitStub(env, `ip:li_sess:${ip}`).checkPersistentRateLimit(
          `ip:li_sess:${ip}`,
          30,
          5 * 60_000
        );
        if (!rl.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Çok fazla Lichess oturum kaydı isteği.',
            rl.retryAfterSec
          );
        }

        const parsed = await readJson<{ gameId?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        const gameId = typeof parsed.data?.gameId === 'string' ? parsed.data.gameId : '';
        const gid = normalizeLichessGameId(gameId);
        if (!gid) return jsonResponse(request, env, { ok: false, error: 'Geçersiz maç kimliği.' }, 400);
        const hub = getHubStub(env);
        const access = await hub.checkLichessAccess(token, gid);
        if (!access.ok) return jsonResponse(request, env, access, access.status);
        if (access.registered) return jsonResponse(request, env, { ok: true, gameId: gid });
        const live = await lichessJson<LichessExportGame>(env,
          '/game/export/' + gid + '?moves=false&clocks=false&evals=false');
        if (!live.data) return lichessFailure(request, env, live.status);
        const game = live.data;
        const participant = [game.players?.white, game.players?.black].some(player =>
          typeof player?.user?.id === 'string' && player.user.id.toLowerCase() === access.lichessId);
        if (game.id !== gid || game.status !== 'started' || !participant)
          return jsonResponse(request, env, { ok: false, error: 'Bağlı hesap için devam eden bir maç doğrulanamadı.' }, 403);
        const res = await hub.registerLichessSession(token, gid, access.lichessId!, access.linkedAt);
        return jsonResponse(request, env, res, res.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/lichess/claim-game') {
        const token = extractAuthToken(request);
        if (!token) {
          return jsonResponse(
            request,
            env,
            { ok: false, applied: false, error: 'Yetkilendirme gerekiyor.' },
            401
          );
        }

        const rl = await getRateLimitStub(env, `ip:li_claim:${ip}`).checkPersistentRateLimit(
          `ip:li_claim:${ip}`,
          20,
          5 * 60_000
        );
        if (!rl.allowed) {
          return rateLimitResponse(
            request,
            env,
            'Çok fazla maç eşitleme isteği. Lütfen biraz bekleyin.',
            rl.retryAfterSec
          );
        }

        const parsed = await readJson<{ gameId?: string }>(request);
        if (!parsed.ok) {
          return jsonResponse(request, env, { ok: false, applied: false, error: parsed.error }, parsed.status);
        }
        const rawGameId = typeof parsed.data?.gameId === 'string' ? parsed.data.gameId : '';

        const hub = getHubStub(env);
        const prep = await hub.prepareLichessClaim(token, rawGameId);
        if (!prep.ok) {
          return jsonResponse(
            request,
            env,
            { ok: false, applied: false, error: prep.error || 'Doğrulama başarısız.' },
            prep.status || 400
          );
        }
        if (prep.alreadyClaimed && prep.result) {
          return jsonResponse(request, env, prep.result, 200);
        }
        if (!prep.gameId) {
          return jsonResponse(
            request,
            env,
            { ok: false, applied: false, error: 'Geçersiz Lichess maç kimliği.' },
            400
          );
        }

        const gid = prep.gameId;
        const exported = await lichessJson<LichessExportGame>(env,
          '/game/export/' + gid + '?pgnInJson=true&opening=true&moves=true&clocks=false&evals=false');
        if (!exported.data) return lichessFailure(request, env, exported.status);
        const fin = await hub.finalizeLichessClaim(token, gid, exported.data);
        return jsonResponse(request, env, fin, fin.status);
      }

      // --- Web Push Bildirimleri (VAPID) ---

      if (request.method === 'GET' && url.pathname === '/api/push/vapid-key') {
        const enabled = isWebPushConfigured(env);
        return jsonResponse(
          request,
          env,
          {
            ok: true,
            enabled,
            ...(enabled ? { publicKey: env.VAPID_PUBLIC_KEY!.trim() } : {}),
          },
          200,
          { 'Cache-Control': 'public, max-age=300' }
        );
      }

      if (request.method === 'POST' && url.pathname === '/api/push/subscribe') {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, { error: 'Yetkilendirme gerekiyor.' }, 401);
        const parsed = await readJson<{
          endpoint?: string;
          keys?: { p256dh?: string; auth?: string };
        }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { error: parsed.error }, parsed.status);
        const res = await getHubStub(env).savePushSubscription(token, parsed.data);
        return jsonResponse(request, env, res, res.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/push/unsubscribe') {
        const token = extractAuthToken(request);
        if (!token) return jsonResponse(request, env, { error: 'Yetkilendirme gerekiyor.' }, 401);
        const parsed = await readJson<{ endpoint?: string }>(request);
        const endpoint = parsed.ok ? parsed.data.endpoint : undefined;
        const res = await getHubStub(env).removePushSubscription(token, endpoint);
        return jsonResponse(request, env, res, res.status);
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
}

export default {
  async fetch(request: Request, env: Env) {
    const started = Date.now();
    sample.since ||= started;
    const response = await handleRequest(request, env);
    sample.calls++;
    sample.elapsed += Date.now() - started;
    if (response.status >= 500) sample.errors++;
    if (response.status === 429) sample.limited++;
    return response;
  },

  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      Promise.allSettled([
        vault(env).start(true),
        getHubStub(env).runScheduledMaintenance(),
        ...getAllRateLimitStubs(env).map((stub) => stub.pruneExpired()),
      ]).then(results => {
        if (results.some(result => result.status === 'rejected')) throw new Error('Scheduled task failed');
      })
    );
  },
};
