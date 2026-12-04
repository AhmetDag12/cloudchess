import type { ColorPreference } from '../../shared/protocol';
import { ChessRoom } from './ChessRoom';
import { LobbyHub } from './LobbyHub';
import { generateCode, getHubStub, type Env } from './env';

export { ChessRoom, LobbyHub };

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: CORS });
}

async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function extractAuthToken(request: Request, url: URL, bodyToken?: string): string {
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return bodyToken || url.searchParams.get('authToken') || '';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS });
    }

    const url = new URL(request.url);

    try {
      if (request.method === 'GET' && url.pathname === '/') {
        return new Response('CloudChess Worker OK', { status: 200, headers: CORS });
      }

      // --- Hesap (Şifresiz Kod Tabanlı) ---

      if (request.method === 'POST' && url.pathname === '/api/auth/register') {
        const body = await readJson<{ username?: string }>(request);
        if (!body) return jsonResponse({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
        const result = await getHubStub(env).registerUser(body.username || 'Oyuncu');
        return jsonResponse(result, 200);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/login') {
        const body = await readJson<{ accountCode?: string }>(request);
        if (!body?.accountCode) {
          return jsonResponse({ ok: false, error: 'Hesap kodu zorunludur.' }, 400);
        }
        const result = await getHubStub(env).loginWithCode(body.accountCode);
        return jsonResponse(result, result.status);
      }

      if (request.method === 'GET' && url.pathname === '/api/auth/me') {
        const authToken = extractAuthToken(request, url);
        if (!authToken) return jsonResponse({ ok: false, error: 'Yetkilendirme eksik.' }, 401);
        const result = await getHubStub(env).getMe(authToken);
        return jsonResponse(result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/auth/profile') {
        const body = await readJson<{ username?: string; authToken?: string }>(request);
        if (!body) return jsonResponse({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
        const authToken = extractAuthToken(request, url, body.authToken);
        if (!authToken) return jsonResponse({ ok: false, error: 'Yetkilendirme eksik.' }, 401);
        const result = await getHubStub(env).updateUsername(authToken, body.username || '');
        return jsonResponse(result, result.status);
      }

      // --- Arkadaşlar & Maç Geçmişi ---

      if (request.method === 'GET' && url.pathname === '/api/friends') {
        const authToken = extractAuthToken(request, url);
        if (!authToken) return jsonResponse({ ok: false, error: 'Yetkilendirme eksik.' }, 401);
        const result = await getHubStub(env).getFriendsData(authToken);
        return jsonResponse(result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/friends/request') {
        const body = await readJson<{ target?: string; authToken?: string }>(request);
        if (!body) return jsonResponse({ ok: false, error: 'Geçersiz JSON gövdesi.' }, 400);
        const authToken = extractAuthToken(request, url, body.authToken);
        if (!authToken) return jsonResponse({ ok: false, error: 'Yetkilendirme eksik.' }, 401);
        const result = await getHubStub(env).sendFriendRequest(authToken, body.target || '');
        return jsonResponse(result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/friends/respond') {
        const body = await readJson<{ fromUserId?: string; accept?: boolean; authToken?: string }>(
          request
        );
        if (!body?.fromUserId) {
          return jsonResponse({ ok: false, error: 'Kullanıcı kimliği eksik.' }, 400);
        }
        const authToken = extractAuthToken(request, url, body.authToken);
        if (!authToken) return jsonResponse({ ok: false, error: 'Yetkilendirme eksik.' }, 401);
        const result = await getHubStub(env).respondFriendRequest(
          authToken,
          body.fromUserId,
          Boolean(body.accept)
        );
        return jsonResponse(result, result.status);
      }

      if (request.method === 'POST' && url.pathname === '/api/friends/remove') {
        const body = await readJson<{ friendUserId?: string; authToken?: string }>(request);
        if (!body?.friendUserId) {
          return jsonResponse({ ok: false, error: 'Arkadaş kimliği eksik.' }, 400);
        }
        const authToken = extractAuthToken(request, url, body.authToken);
        if (!authToken) return jsonResponse({ ok: false, error: 'Yetkilendirme eksik.' }, 401);
        const result = await getHubStub(env).removeFriend(authToken, body.friendUserId);
        return jsonResponse(result, result.status);
      }

      const userGamesMatch = url.pathname.match(/^\/api\/users\/([^/]+)\/games$/);
      if (request.method === 'GET' && userGamesMatch) {
        const userId = decodeURIComponent(userGamesMatch[1]);
        const result = await getHubStub(env).getUserProfileAndGames(userId);
        return jsonResponse(result, result.status);
      }

      const gameAccMatch = url.pathname.match(/^\/api\/games\/([^/]+)\/accuracy$/);
      if (request.method === 'POST' && gameAccMatch) {
        const gameId = decodeURIComponent(gameAccMatch[1]);
        const body = await readJson<{
          whiteAccuracy?: number;
          blackAccuracy?: number;
          opening?: string;
        }>(request);
        if (
          !body ||
          !Number.isFinite(body.whiteAccuracy) ||
          !Number.isFinite(body.blackAccuracy)
        ) {
          return jsonResponse({ ok: false, error: 'Geçersiz doğruluk verisi.' }, 400);
        }
        const updated = await getHubStub(env).updateGameAccuracy(
          gameId,
          Number(body.whiteAccuracy),
          Number(body.blackAccuracy),
          typeof body.opening === 'string' ? body.opening : undefined
        );
        return jsonResponse({ ok: updated }, updated ? 200 : 404);
      }

      // --- Odalar ---

      if (request.method === 'GET' && url.pathname === '/api/rooms/open') {
        const rooms = await getHubStub(env).getOpenRooms();
        return jsonResponse({ ok: true, rooms }, 200);
      }

      if (request.method === 'POST' && url.pathname === '/api/rooms') {
        const body = await readJson<{
          initialMs?: number;
          incrementMs?: number;
          colorPref?: ColorPreference;
          initialFen?: string;
          isPublic?: boolean;
          hostName?: string;
          authToken?: string;
        }>(request);

        if (!body) {
          return jsonResponse({ error: 'Geçersiz JSON isteği.' }, 400);
        }

        const rawInitial = Number(body.initialMs ?? 300_000);
        const rawIncrement = Number(body.incrementMs ?? 3_000);
        if (!Number.isFinite(rawInitial) || !Number.isFinite(rawIncrement)) {
          return jsonResponse({ error: 'Geçersiz süre değerleri.' }, 400);
        }

        const initialMs = Math.max(30_000, Math.min(7_200_000, Math.round(rawInitial)));
        const incrementMs = Math.max(0, Math.min(120_000, Math.round(rawIncrement)));
        const colorPref: ColorPreference =
          body.colorPref === 'w' || body.colorPref === 'b' ? body.colorPref : 'random';

        let hostName = (body.hostName || 'Oyuncu').trim().slice(0, 20) || 'Oyuncu';
        let hostHandle: string | undefined;
        const authToken = extractAuthToken(request, url, body.authToken);
        if (authToken) {
          const me = await getHubStub(env).getMe(authToken);
          if (me.ok && me.profile) {
            hostName = me.profile.username;
            hostHandle = me.profile.handle;
          }
        }

        for (let attempt = 0; attempt < 5; attempt++) {
          const roomCode = generateCode(6);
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
          });

          if (created.ok) {
            return jsonResponse({ roomCode }, 200);
          }

          if (created.error && created.error !== 'Oda kodu çakıştı.') {
            return jsonResponse({ error: created.error }, 400);
          }
        }

        return jsonResponse({ error: 'Oda kodu üretilemedi, tekrar deneyin.' }, 503);
      }

      const checkMatch = url.pathname.match(/^\/api\/rooms\/([A-Z0-9]{5,6})\/check$/i);
      if (request.method === 'GET' && checkMatch) {
        const roomCode = checkMatch[1].toUpperCase();
        const id = env.CHESS_ROOM.idFromName(roomCode);
        const stub = env.CHESS_ROOM.get(id);
        const result = await stub.checkAccess({
          token: url.searchParams.get('token') || '',
          spectate: url.searchParams.get('spectate') === '1',
        });
        return jsonResponse(result, result.status);
      }

      // --- WebSocket Bağlantıları ---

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

      return new Response('Not Found', { status: 404, headers: CORS });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sunucu hatası';
      return jsonResponse({ ok: false, error: msg }, 500);
    }
  },
};
