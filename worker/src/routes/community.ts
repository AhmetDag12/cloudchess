import type { SimulBoardLive, TournamentFormat } from '../../../shared/protocol.ts';
import { getChessRoomStub, getHubStub, type Env } from '../env.ts';
import { extractAuthToken, jsonResponse, readJson } from './http.ts';

const TOURNAMENTS_CACHE_TTL_MS = 3_000;
const CLUBS_CACHE_TTL_MS = 5_000;
const SIMUL_LIVE_CACHE_TTL_MS = 2_500;
let cachedTournaments: { ts: number; data: unknown } | null = null;
let cachedClubs: { ts: number; data: unknown } | null = null;
const cachedSimulLive = new Map<string, { ts: number; byRoom: Record<string, SimulBoardLive> }>();

export async function handleCommunityRoutes(
  request: Request,
  url: URL,
  env: Env
): Promise<Response | null> {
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
      return jsonResponse(
        request,
        env,
        { ok: false, error: 'Turnuva oluşturmak için giriş yapın.' },
        401
      );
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
      allowBerserk?: boolean;
      teamClubIds?: string[];
      teamLeadersCount?: number;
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
      allowBerserk: parsed.data.allowBerserk,
      teamClubIds: parsed.data.teamClubIds,
      teamLeadersCount: parsed.data.teamLeadersCount,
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
      let clubId: string | undefined;
      const cl = Number(request.headers.get('Content-Length') || 0);
      if (cl > 0) {
        const parsed = await readJson<{ password?: string; clubId?: string }>(request);
        if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
        password = parsed.data.password;
        clubId = parsed.data.clubId;
      }
      const result = await hub.joinTournament(authToken, id, password, clubId);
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

  const clubActionMatch = url.pathname.match(/^\/api\/clubs\/([^/]+)\/(leave|rotate-invite|kick|transfer)$/);
  if (request.method === 'POST' && clubActionMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
    }
    const cid = decodeURIComponent(clubActionMatch[1]);
    const action = clubActionMatch[2];
    const hub = getHubStub(env);
    if (action === 'leave') {
      const result = await hub.leaveClub(authToken, cid);
      if (result.ok) cachedClubs = null;
      return jsonResponse(request, env, result, result.status);
    }
    if (action === 'rotate-invite') {
      const result = await hub.rotateClubInvite(authToken, cid);
      if (result.ok) cachedClubs = null;
      return jsonResponse(request, env, result, result.status);
    }
    if (action === 'kick') {
      const parsed = await readJson<{ targetUserId?: string }>(request);
      if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
      const result = await hub.kickClubMember(authToken, cid, parsed.data.targetUserId || '');
      if (result.ok) cachedClubs = null;
      return jsonResponse(request, env, result, result.status);
    }
    if (action === 'transfer') {
      const parsed = await readJson<{ targetUserId?: string }>(request);
      if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
      const result = await hub.transferClubOwner(authToken, cid, parsed.data.targetUserId || '');
      if (result.ok) cachedClubs = null;
      return jsonResponse(request, env, result, result.status);
    }
  }

  const clubWallPostMatch = url.pathname.match(/^\/api\/clubs\/([^/]+)\/wall$/);
  if (request.method === 'POST' && clubWallPostMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
    }
    const cid = decodeURIComponent(clubWallPostMatch[1]);
    const parsed = await readJson<{ text?: string }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const result = await getHubStub(env).postClubWallMessage(authToken, cid, parsed.data.text || '');
    return jsonResponse(request, env, result, result.status);
  }

  const clubWallDeleteMatch = url.pathname.match(/^\/api\/clubs\/([^/]+)\/wall\/([^/]+)$/);
  if (request.method === 'DELETE' && clubWallDeleteMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
    }
    const cid = decodeURIComponent(clubWallDeleteMatch[1]);
    const postId = decodeURIComponent(clubWallDeleteMatch[2]);
    const result = await getHubStub(env).deleteClubWallMessage(authToken, cid, postId);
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
    if (request.method === 'PATCH') {
      const authToken = extractAuthToken(request);
      if (!authToken) {
        return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
      }
      const parsed = await readJson<{
        description?: string;
        isPrivate?: boolean;
        pinnedNotice?: string;
      }>(request);
      if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
      const result = await getHubStub(env).updateClub(authToken, cid, {
        description: parsed.data.description,
        isPrivate: parsed.data.isPrivate,
        pinnedNotice: parsed.data.pinnedNotice,
      });
      if (result.ok) cachedClubs = null;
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

  // --- Simultane Gösteriler (Simul) ---
  if (request.method === 'GET' && url.pathname === '/api/simuls') {
    const result = await getHubStub(env).listSimuls();
    return jsonResponse(request, env, result, result.status);
  }

  if (request.method === 'POST' && url.pathname === '/api/simuls') {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Simultane açmak için giriş yapın.' }, 401);
    }
    const parsed = await readJson<{
      name?: string;
      description?: string;
      timeControl?: { initialMs?: number; incrementMs?: number };
      hostExtraMinutes?: number;
      hostColor?: 'w' | 'b';
      maxBoards?: number;
      clubId?: string;
    }>(request);
    if (!parsed.ok) return jsonResponse(request, env, { ok: false, error: parsed.error }, parsed.status);
    const result = await getHubStub(env).createSimul(authToken, {
      name: parsed.data.name || '',
      description: parsed.data.description,
      timeControl: parsed.data.timeControl,
      hostExtraMinutes: parsed.data.hostExtraMinutes,
      hostColor: parsed.data.hostColor,
      maxBoards: parsed.data.maxBoards,
      clubId: parsed.data.clubId,
    });
    return jsonResponse(request, env, result, result.status);
  }

  const simulSubMatch = url.pathname.match(/^\/api\/simuls\/([^/]+)\/(join|leave|start|cancel)$/);
  if (request.method === 'POST' && simulSubMatch) {
    const authToken = extractAuthToken(request);
    if (!authToken) {
      return jsonResponse(request, env, { ok: false, error: 'Oturum gerekli.' }, 401);
    }
    const id = decodeURIComponent(simulSubMatch[1]);
    const action = simulSubMatch[2];
    const hub = getHubStub(env);
    if (action === 'join') {
      const result = await hub.joinSimul(authToken, id);
      return jsonResponse(request, env, result, result.status);
    }
    if (action === 'leave') {
      const result = await hub.leaveSimul(authToken, id);
      return jsonResponse(request, env, result, result.status);
    }
    if (action === 'start') {
      const result = await hub.startSimul(authToken, id);
      if (result.ok) cachedSimulLive.delete(id);
      return jsonResponse(request, env, result, result.status);
    }
    if (action === 'cancel') {
      const result = await hub.cancelSimul(authToken, id);
      if (result.ok) cachedSimulLive.delete(id);
      return jsonResponse(request, env, result, result.status);
    }
  }

  const simulDetailMatch = url.pathname.match(/^\/api\/simuls\/([^/]+)$/);
  if (request.method === 'GET' && simulDetailMatch) {
    const authToken = extractAuthToken(request) || undefined;
    const id = decodeURIComponent(simulDetailMatch[1]);
    const result = await getHubStub(env).getSimul(id, authToken);
    // Expose cached per-board live clocks & turn to host, challengers, and spectators.
    // The 2.5s per-isolate cache keeps DO fan-out bounded under polling.
    if (result.simul?.status === 'running') {
      const now = Date.now();
      const cached = cachedSimulLive.get(id);
      if (cached && now - cached.ts < SIMUL_LIVE_CACHE_TTL_MS) {
        for (const board of result.simul.boards) {
          if (board.status === 'playing' && board.roomCode && cached.byRoom[board.roomCode]) {
            board.live = cached.byRoom[board.roomCode];
          }
        }
      } else {
        const byRoom: Record<string, SimulBoardLive> = {};
        await Promise.all(
          result.simul.boards.map(async (board) => {
            if (board.status !== 'playing' || !board.roomCode) return;
            try {
              const live = await getChessRoomStub(env, board.roomCode).getSimulBoardLive(id);
              if (live) {
                board.live = live;
                byRoom[board.roomCode] = live;
              }
            } catch {
              /* One unavailable room must not block board navigation. */
            }
          })
        );
        cachedSimulLive.set(id, { ts: now, byRoom });
        if (cachedSimulLive.size > 32) {
          const oldest = cachedSimulLive.keys().next().value;
          if (oldest) cachedSimulLive.delete(oldest);
        }
      }
    }
    return jsonResponse(request, env, result, result.status);
  }

  return null;
}
