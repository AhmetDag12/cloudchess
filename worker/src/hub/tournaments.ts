import {
  normalizeTimeControl,
  type CloudGameRecord,
  type HubServerMessage,
  type TournamentStatus,
  type SiteConfig,
  type TimeControl,
  type TournamentDetail,
  type TournamentFormat,
  type TournamentPairing,
  type TournamentPlayer,
  type TournamentSummary,
} from '../../../shared/protocol';
import {
  generateCode,
  getChessRoomStub,
  sanitizeText,
  timingSafeEqualStr,
  type Env,
} from '../env';
import { computeBuchholz, generateSwissRound } from '../swiss';
import { computeArenaPoints, computeTeamStandings, countPgnPlies } from '../tournamentScoring';
import {
  MAX_TOURNAMENT_PAIRINGS,
  MAX_TOURNAMENTS,
  TOURNAMENT_PAIR_COOLDOWN_MS,
  sha256Hex,
  type OnlineEntry,
  type QueueEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type StoredClub,
  type StoredTournament,
  type StoredUser,
} from './types';

export { computeArenaPoints, computeTeamStandings, countPgnPlies };

export interface TournamentsHost {
  storage: DurableObjectStorage;
  waitUntil(promise: Promise<unknown>): void;
  env: Env;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  getOnlineMap(): Map<string, OnlineEntry>;
  getPrunedQueue(exclude?: WebSocket): Promise<{ queue: QueueEntry[]; counts: Record<string, number> }>;
  getPublicSiteConfig(): Promise<SiteConfig>;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  broadcastAll(msg: HubServerMessage, exclude?: WebSocket): void;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  notifyUserPush(
    userId: string,
    payload: { title: string; body: string; url?: string; tag?: string }
  ): Promise<void>;
  recordAdminAudit(
    actorHandle: string,
    action: string,
    target?: string,
    detail?: string
  ): Promise<void>;
  scheduleHubAlarm(explicitQueueLen?: number): Promise<void>;
}

export async function getTournamentsList(host: TournamentsHost): Promise<StoredTournament[]> {
  return (await host.storage.get<StoredTournament[]>('tournaments')) ?? [];
}

async function getStoredClubs(host: TournamentsHost): Promise<StoredClub[]> {
  return (await host.storage.get<StoredClub[]>('clubs')) ?? [];
}

export async function saveTournamentsList(host: TournamentsHost, list: StoredTournament[]): Promise<void> {
  if (list.length > MAX_TOURNAMENTS) {
    const active = list.filter((t) => t.status === 'running' || t.status === 'upcoming');
    const done = list
      .filter((t) => t.status === 'finished' || t.status === 'cancelled')
      .sort((a, b) => b.endsAt - a.endsAt);
    const keepDone = Math.max(0, MAX_TOURNAMENTS - active.length);
    list = [...active, ...done.slice(0, keepDone)];
  }
  list.sort((a, b) => {
    const order = (s: TournamentStatus) =>
      s === 'running' ? 0 : s === 'upcoming' ? 1 : s === 'finished' ? 2 : 3;
    const diff = order(a.status) - order(b.status);
    if (diff !== 0) return diff;
    if (a.status === 'upcoming') return a.startsAt - b.startsAt;
    return b.createdAt - a.createdAt;
  });
  await host.storage.put('tournaments', list);
}

export function toTournamentSummary(host: TournamentsHost, t: StoredTournament): TournamentSummary {
  const activeCount = Object.values(t.players).filter((p) => !p.withdrawn).length;
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    createdByUserId: t.createdByUserId,
    createdByHandle: t.createdByHandle,
    timeControl: t.timeControl,
    timeKey: t.timeKey,
    rated: t.rated,
    status: t.status,
    format: t.format ?? 'arena',
    totalRounds: t.totalRounds,
    currentRound: t.currentRound,
    roundStartedAt: t.roundStartedAt,
    clubId: t.clubId,
    allowBerserk: t.allowBerserk ?? (t.format !== 'swiss' && !t.timeControl.daysPerMove),
    teamClubIds: t.teamClubIds,
    teamLeadersCount: t.teamLeadersCount,
    startsAt: t.startsAt,
    endsAt: t.endsAt,
    durationMinutes: t.durationMinutes,
    maxPlayers: t.maxPlayers,
    playerCount: activeCount,
    isPrivate: Boolean(t.passwordHash),
    winnerHandle: t.winnerHandle,
    createdAt: t.createdAt,
  };
}

export function sortTournamentPlayers(host: TournamentsHost,
  playersMap: Record<string, TournamentPlayer>,
  format?: TournamentFormat
): TournamentPlayer[] {
  return Object.values(playersMap).sort(
    (a, b) =>
      Number(Boolean(a.withdrawn)) - Number(Boolean(b.withdrawn)) ||
      b.score - a.score ||
      (format === 'swiss' ? (b.buchholz ?? 0) - (a.buchholz ?? 0) : 0) ||
      b.wins - a.wins ||
      b.rating - a.rating ||
      a.joinedAt - b.joinedAt
  );
}

export function toTournamentDetail(
  host: TournamentsHost,
  t: StoredTournament,
  viewerUserId?: string,
  clubs?: StoredClub[]
): TournamentDetail {
  const players = sortTournamentPlayers(host, t.players, t.format);
  const activeGames = t.pairings.filter((p) => p.status === 'playing');
  const recentGames = t.pairings
    .filter((p) => p.status === 'finished')
    .slice(-25)
    .reverse();
  const me = viewerUserId ? t.players[viewerUserId] : undefined;

  let teamStandings: TournamentDetail['teamStandings'];
  if (t.format === 'team_battle' && Array.isArray(t.teamClubIds) && t.teamClubIds.length > 0) {
    const clubMeta = new Map<string, { name: string; tag: string }>();
    for (const cid of t.teamClubIds) {
      const c = clubs?.find((x) => x.id === cid);
      const sample = players.find((p) => p.clubId === cid);
      clubMeta.set(cid, {
        name: c?.name || sample?.clubName || cid,
        tag: c?.tag || sample?.clubTag || cid.slice(0, 4).toUpperCase(),
      });
    }
    teamStandings = computeTeamStandings(
      players.filter((p) => !p.withdrawn),
      clubMeta,
      t.teamLeadersCount ?? 4
    );
  }

  return {
    ...toTournamentSummary(host, t),
    players,
    activeGames,
    recentGames,
    ...(teamStandings ? { teamStandings } : {}),
    isJoined: Boolean(me && !me.withdrawn),
    myActiveRoomCode: me?.activeRoomCode,
  };
}

export async function tickTournaments(host: TournamentsHost): Promise<StoredTournament[]> {
  const tournaments = await getTournamentsList(host);
  if (tournaments.length === 0) return tournaments;

  const now = Date.now();
  const online = host.getOnlineMap();
  let changed = false;

  for (const t of tournaments) {
    if (t.status === 'upcoming' && now >= t.startsAt) {
      t.status = 'running';
      t.endsAt = t.startsAt + t.durationMinutes * 60_000;
      changed = true;
    }

    if (t.status === 'running' && t.format !== 'swiss' && now >= t.endsAt) {
      t.status = 'finished';
      const sorted = sortTournamentPlayers(host, t.players, t.format).filter((p) => !p.withdrawn);
      if (sorted.length > 0 && sorted[0].games > 0) {
        t.winnerHandle = sorted[0].handle;
      }
      for (const p of Object.values(t.players)) {
        p.activeRoomCode = undefined;
      }
      changed = true;
      continue;
    }

    if (t.status !== 'running') continue;

    const staleMs = t.timeControl.initialMs * 2 + 10 * 60_000;
    for (const pairing of t.pairings) {
      if (pairing.status === 'playing' && now - pairing.startedAt > staleMs) {
        pairing.status = 'finished';
        pairing.result = '*';
        pairing.finishedAt = now;
        const wp = t.players[pairing.whiteUserId];
        const bp = t.players[pairing.blackUserId];
        if (wp && wp.activeRoomCode === pairing.roomCode) wp.activeRoomCode = undefined;
        if (bp && bp.activeRoomCode === pairing.roomCode) bp.activeRoomCode = undefined;
        changed = true;
      }
    }

    if (t.format === 'swiss') {
      const stillPlaying = t.pairings.some((p) => p.status === 'playing');
      if (stillPlaying) continue;

      const curRound = t.currentRound ?? 0;
      const maxRounds = t.totalRounds ?? 5;
      if (curRound >= maxRounds || now >= t.endsAt) {
        t.status = 'finished';
        const sorted = sortTournamentPlayers(host, t.players, 'swiss').filter((p) => !p.withdrawn);
        if (sorted.length > 0 && sorted[0].games > 0) {
          t.winnerHandle = sorted[0].handle;
        }
        for (const p of Object.values(t.players)) p.activeRoomCode = undefined;
        changed = true;
        continue;
      }

      const activePlayers = Object.values(t.players).filter((p) => !p.withdrawn);
      if (activePlayers.length < 2) continue;

      const nextRound = curRound + 1;
      const { pairs, byePlayer } = generateSwissRound({
        players: activePlayers,
        existingPairings: t.pairings,
        round: nextRound,
      });

      t.currentRound = nextRound;
      t.roundStartedAt = now;
      if (byePlayer) {
        const bp = t.players[byePlayer.userId];
        if (bp) {
          bp.score += 1;
          bp.byes = (bp.byes ?? 0) + 1;
          bp.games += 1;
        }
      }

      for (const pair of pairs) {
        let roomCode = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateCode(6);
          const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(candidate));
          const res = await stub.initRoom({
            roomCode: candidate,
            timeControl: t.timeControl,
            colorPref: 'w',
            isPublic: false,
            hostName: pair.white.username,
            hostHandle: pair.white.handle,
            hostTitle: pair.white.title,
            hostRating: pair.white.rating,
            tournamentId: t.id,
            rated: t.rated,
            expectedPlayers: { w: pair.white.userId, b: pair.black.userId },
          });
          if (res.ok) {
            roomCode = candidate;
            break;
          }
        }
        if (!roomCode) continue;

        pair.white.activeRoomCode = roomCode;
        pair.black.activeRoomCode = roomCode;
        t.pairings = [
          ...t.pairings.slice(-(MAX_TOURNAMENT_PAIRINGS - 1)),
          {
            id: crypto.randomUUID(),
            roomCode,
            whiteUserId: pair.white.userId,
            whiteHandle: pair.white.handle,
            blackUserId: pair.black.userId,
            blackHandle: pair.black.handle,
            status: 'playing',
            startedAt: now,
            round: nextRound,
          },
        ];

        host.broadcastToUsers(
          [pair.white.userId, pair.black.userId],
          {
            type: 'tournament_match',
            tournamentId: t.id,
            tournamentName: `${t.name} (Tur ${nextRound})`,
            roomCode,
            timeControl: t.timeControl,
          },
          online
        );
        host.waitUntil(
          host.notifyUserPush(pair.white.userId, {
            title: `Swiss Tur ${nextRound}`,
            body: `${t.name} — Beyaz taşlarla oynuyorsun`,
            url: `/?room=${roomCode}`,
            tag: `tourn-${roomCode}`,
          }).catch(() => {})
        );
        host.waitUntil(
          host.notifyUserPush(pair.black.userId, {
            title: `Swiss Tur ${nextRound}`,
            body: `${t.name} — Siyah taşlarla oynuyorsun`,
            url: `/?room=${roomCode}`,
            tag: `tourn-${roomCode}`,
          }).catch(() => {})
        );
      }
      changed = true;
      continue;
    }

    const eligible = Object.values(t.players).filter(
      (p) =>
        !p.withdrawn &&
        !p.activeRoomCode &&
        online.has(p.userId) &&
        (!p.lastGameFinishedAt || now - p.lastGameFinishedAt >= TOURNAMENT_PAIR_COOLDOWN_MS)
    );
    if (eligible.length < 2) continue;

    eligible.sort((a, b) => b.score - a.score || b.rating - a.rating || a.joinedAt - b.joinedAt);
    const paired = new Set<string>();

    for (let i = 0; i < eligible.length; i++) {
      const p1 = eligible[i];
      if (paired.has(p1.userId)) continue;

      let pickIdx = -1;
      let fallbackIdx = -1;
      const isTeamBattle = t.format === 'team_battle';
      for (let j = i + 1; j < eligible.length; j++) {
        const cand = eligible[j];
        if (paired.has(cand.userId)) continue;
        const diffClub = !isTeamBattle || !p1.clubId || !cand.clubId || p1.clubId !== cand.clubId;
        const notRematch = p1.lastOpponentId !== cand.userId;
        if (diffClub && notRematch) {
          pickIdx = j;
          break;
        }
        if (diffClub && fallbackIdx < 0) fallbackIdx = j;
        if (pickIdx < 0 && notRematch) pickIdx = j;
        if (fallbackIdx < 0) fallbackIdx = j;
      }
      if (pickIdx < 0) pickIdx = fallbackIdx;
      if (pickIdx < 0) continue;

      const p2 = eligible[pickIdx];
      if (eligible.length >= 3 && p1.lastOpponentId === p2.userId && p2.lastOpponentId === p1.userId) {
        continue;
      }

      const swap = crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 1;
      const whiteP = swap ? p2 : p1;
      const blackP = swap ? p1 : p2;
      const allowBerserk = t.allowBerserk ?? !t.timeControl.daysPerMove;

      let roomCode = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateCode(6);
        const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(candidate));
        const res = await stub.initRoom({
          roomCode: candidate,
          timeControl: t.timeControl,
          colorPref: 'w',
          isPublic: false,
          hostName: whiteP.username,
          hostHandle: whiteP.handle,
          hostTitle: whiteP.title,
          hostRating: whiteP.rating,
          tournamentId: t.id,
          allowBerserk,
          rated: t.rated,
          expectedPlayers: { w: whiteP.userId, b: blackP.userId },
        });
        if (res.ok) {
          roomCode = candidate;
          break;
        }
      }

      if (!roomCode) continue;

      paired.add(whiteP.userId);
      paired.add(blackP.userId);
      whiteP.activeRoomCode = roomCode;
      blackP.activeRoomCode = roomCode;

      t.pairings = [
        ...t.pairings.slice(-(MAX_TOURNAMENT_PAIRINGS - 1)),
        {
          id: crypto.randomUUID(),
          roomCode,
          whiteUserId: whiteP.userId,
          whiteHandle: whiteP.handle,
          blackUserId: blackP.userId,
          blackHandle: blackP.handle,
          status: 'playing',
          startedAt: now,
        },
      ];

      host.broadcastToUsers(
        [whiteP.userId, blackP.userId],
        {
          type: 'tournament_match',
          tournamentId: t.id,
          tournamentName: t.name,
          roomCode,
          timeControl: t.timeControl,
        },
        online
      );
      host.waitUntil(
        host.notifyUserPush(whiteP.userId, {
          title: 'Turnuva Maçı Başladı',
          body: `${t.name} — Beyaz taşlarla oynuyorsun`,
          url: `/?room=${roomCode}`,
          tag: `tourn-${roomCode}`,
        }).catch(() => {})
      );
      host.waitUntil(
        host.notifyUserPush(blackP.userId, {
          title: 'Turnuva Maçı Başladı',
          body: `${t.name} — Siyah taşlarla oynuyorsun`,
          url: `/?room=${roomCode}`,
          tag: `tourn-${roomCode}`,
        }).catch(() => {})
      );
      changed = true;
    }
  }

  if (changed) {
    await saveTournamentsList(host, tournaments);
    host.broadcastAll({
      type: 'tournaments_updated',
      tournaments: tournaments.map((t) => toTournamentSummary(host, t)),
    });
  }

  return tournaments;
}

export async function applyTournamentGameResult(host: TournamentsHost,
  tournamentId: string,
  record: CloudGameRecord
): Promise<void> {
  const tournaments = await getTournamentsList(host);
  const t = tournaments.find((x) => x.id === tournamentId);
  if (!t) return;

  const now = Date.now();
  const pairing = t.pairings.find(
    (p) => p.roomCode === record.roomCode && p.status === 'playing'
  );
  if (pairing) {
    pairing.status = 'finished';
    pairing.result = record.result;
    pairing.finishedAt = now;
  }

  const wp = record.white.userId ? t.players[record.white.userId] : undefined;
  const bp = record.black.userId ? t.players[record.black.userId] : undefined;

  if (wp) {
    if (wp.activeRoomCode === record.roomCode) wp.activeRoomCode = undefined;
    wp.lastGameFinishedAt = now;
    if (bp) wp.lastOpponentId = bp.userId;
    const u = await host.getUser(wp.userId);
    if (u) wp.rating = u.rating.rating;
  }
  if (bp) {
    if (bp.activeRoomCode === record.roomCode) bp.activeRoomCode = undefined;
    bp.lastGameFinishedAt = now;
    if (wp) bp.lastOpponentId = wp.userId;
    const u = await host.getUser(bp.userId);
    if (u) bp.rating = u.rating.rating;
  }

  const isSwiss = t.format === 'swiss';
  const plyCount = countPgnPlies(record.pgn);
  if (record.result !== '*') {
    if (wp) {
      wp.games += 1;
      if (isSwiss) {
        if (record.result === '1-0') {
          wp.score += 1;
          wp.streak += 1;
          wp.wins += 1;
        } else if (record.result === '1/2-1/2') {
          wp.score += 0.5;
          wp.streak = 0;
          wp.draws += 1;
        } else {
          wp.streak = 0;
          wp.losses += 1;
        }
      } else {
        const res = computeArenaPoints({
          result: record.result,
          side: 'w',
          streak: wp.streak,
          berserk: Boolean(record.berserk?.w),
          plyCount,
          termination: record.termination,
        });
        wp.score += res.points;
        wp.streak = res.nextStreak;
        if (res.berserkBonus) wp.berserks = (wp.berserks ?? 0) + 1;
        if (record.result === '1-0') wp.wins += 1;
        else if (record.result === '1/2-1/2') wp.draws += 1;
        else wp.losses += 1;
      }
    }
    if (bp) {
      bp.games += 1;
      if (isSwiss) {
        if (record.result === '0-1') {
          bp.score += 1;
          bp.streak += 1;
          bp.wins += 1;
        } else if (record.result === '1/2-1/2') {
          bp.score += 0.5;
          bp.streak = 0;
          bp.draws += 1;
        } else {
          bp.streak = 0;
          bp.losses += 1;
        }
      } else {
        const res = computeArenaPoints({
          result: record.result,
          side: 'b',
          streak: bp.streak,
          berserk: Boolean(record.berserk?.b),
          plyCount,
          termination: record.termination,
        });
        bp.score += res.points;
        bp.streak = res.nextStreak;
        if (res.berserkBonus) bp.berserks = (bp.berserks ?? 0) + 1;
        if (record.result === '0-1') bp.wins += 1;
        else if (record.result === '1/2-1/2') bp.draws += 1;
        else bp.losses += 1;
      }
    }
  }

  if (isSwiss) {
    const bh = computeBuchholz(t.players, t.pairings);
    for (const [uid, val] of Object.entries(bh)) {
      if (t.players[uid]) t.players[uid].buchholz = val;
    }
  }

  await saveTournamentsList(host, tournaments);
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: tournaments.map((item) => toTournamentSummary(host, item)),
  });
  await host.scheduleHubAlarm();
}

export async function onTournamentGameAborted(host: TournamentsHost, tournamentId: string, roomCode: string): Promise<void> {
  const tournaments = await getTournamentsList(host);
  const t = tournaments.find((x) => x.id === tournamentId);
  if (!t) return;

  const now = Date.now();
  const pairing = t.pairings.find(
    (p) => p.roomCode === roomCode && p.status === 'playing'
  );
  if (pairing) {
    pairing.status = 'finished';
    pairing.result = '*';
    pairing.finishedAt = now;
    const wp = t.players[pairing.whiteUserId];
    const bp = t.players[pairing.blackUserId];
    if (wp) {
      if (wp.activeRoomCode === roomCode) wp.activeRoomCode = undefined;
      wp.lastGameFinishedAt = now;
    }
    if (bp) {
      if (bp.activeRoomCode === roomCode) bp.activeRoomCode = undefined;
      bp.lastGameFinishedAt = now;
    }
  } else {
    for (const p of Object.values(t.players)) {
      if (p.activeRoomCode === roomCode) {
        p.activeRoomCode = undefined;
        p.lastGameFinishedAt = now;
      }
    }
  }

  await saveTournamentsList(host, tournaments);
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: tournaments.map((item) => toTournamentSummary(host, item)),
  });
  await host.scheduleHubAlarm();
}

export async function listTournaments(host: TournamentsHost): Promise<{
  ok: true;
  status: number;
  tournaments: TournamentSummary[];
}> {
  const tournaments = await tickTournaments(host);
  return {
    ok: true,
    status: 200,
    tournaments: tournaments.map((t) => toTournamentSummary(host, t)),
  };
}

export async function getTournament(host: TournamentsHost,
  id: string,
  authToken?: string
): Promise<{
  ok: boolean;
  status: number;
  tournament?: TournamentDetail;
  error?: string;
}> {
  let viewerUserId: string | undefined;
  if (authToken) {
    const verified = await host.requireUser(authToken);
    if (verified.ok) viewerUserId = verified.user.userId;
  }

  const tournaments = await tickTournaments(host);
  const found = tournaments.find((t) => t.id === id);
  if (!found) {
    return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
  }
  const clubs = found.format === 'team_battle' ? await getStoredClubs(host) : undefined;
  return {
    ok: true,
    status: 200,
    tournament: toTournamentDetail(host, found, viewerUserId, clubs),
  };
}

export async function createTournament(host: TournamentsHost,
  authToken: string,
  opts: {
    name: string;
    description?: string;
    timeControl?: Partial<TimeControl>;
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
  }
): Promise<{
  ok: boolean;
  status: number;
  tournament?: TournamentDetail;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const siteCfg = await host.getPublicSiteConfig();
  if (
    caller.role !== 'admin' &&
    (siteCfg.maintenance.enabled || siteCfg.maintenance.disableRoomCreation)
  ) {
    return {
      ok: false,
      status: 503,
      error: siteCfg.maintenance.message || 'Turnuva oluşturma geçici olarak kapalı.',
    };
  }

  if (caller.role !== 'admin') {
    const allowed = await host.checkRateLimit(`tourn_create:${caller.userId}`, 3, 60 * 60_000);
    if (!allowed) {
      return {
        ok: false,
        status: 429,
        error: 'Saatlik turnuva oluşturma sınırına ulaştınız.',
      };
    }
  }

  const cleanName = sanitizeText(opts.name || '', 60);
  if (cleanName.length < 3) {
    return { ok: false, status: 400, error: 'Turnuva adı en az 3 karakter olmalıdır.' };
  }

  const format: TournamentFormat =
    opts.format === 'swiss' ? 'swiss' : opts.format === 'team_battle' ? 'team_battle' : 'arena';
  const totalRounds =
    format === 'swiss'
      ? Math.max(3, Math.min(7, Math.round(Number(opts.totalRounds ?? 5) || 5)))
      : undefined;
  const description = sanitizeText(opts.description || '', 200) || undefined;
  const { timeControl, timeKey } = normalizeTimeControl(opts.timeControl);
  const durationMinutes =
    format === 'swiss'
      ? 240
      : Math.max(10, Math.min(180, Math.round(Number(opts.durationMinutes ?? 30) || 30)));
  const startDelayMinutes = Math.max(
    0,
    Math.min(1440, Math.round(Number(opts.startDelayMinutes ?? 2) || 0))
  );
  const maxPlayers = Math.max(
    4,
    Math.min(128, Math.round(Number(opts.maxPlayers ?? 32) || 32))
  );
  const allowBerserk =
    format === 'swiss' || Boolean(timeControl.daysPerMove)
      ? false
      : opts.allowBerserk !== false;

  let clubs: StoredClub[] | undefined;
  let teamClubIds: string[] | undefined;
  let teamLeadersCount: number | undefined;
  let creatorClub: StoredClub | undefined;

  if (format === 'team_battle') {
    clubs = await getStoredClubs(host);
    const requested = Array.isArray(opts.teamClubIds)
      ? Array.from(new Set(opts.teamClubIds.map((c) => sanitizeText(String(c || ''), 24)).filter(Boolean)))
      : [];
    const validClubs = requested
      .map((cid) => clubs!.find((c) => c.id === cid))
      .filter((c): c is StoredClub => Boolean(c))
      .slice(0, 10);
    if (validClubs.length < 2) {
      return { ok: false, status: 400, error: 'Takım savaşı için en az 2 geçerli kulüp seçmelisiniz.' };
    }
    creatorClub = validClubs.find((c) => c.members.some((m) => m.userId === caller.userId));
    if (!creatorClub && caller.role !== 'admin') {
      return { ok: false, status: 403, error: 'Seçilen kulüplerden en az birine üye olmalısınız.' };
    }
    teamClubIds = validClubs.map((c) => c.id);
    teamLeadersCount = Math.max(1, Math.min(10, Math.round(Number(opts.teamLeadersCount ?? 4) || 4)));
  }

  const now = Date.now();
  const startsAt = now + startDelayMinutes * 60_000;
  const endsAt = startsAt + durationMinutes * 60_000;
  const passwordClean = (opts.password || '').trim();
  const passwordHash = passwordClean ? await sha256Hex(passwordClean) : undefined;
  const clubId = opts.clubId ? sanitizeText(opts.clubId, 24) : undefined;

  const initialPlayers: Record<string, TournamentPlayer> = {};
  if (format !== 'team_battle' || creatorClub) {
    initialPlayers[caller.userId] = {
      userId: caller.userId,
      username: caller.username,
      handle: caller.handle,
      title: caller.title,
      rating: caller.rating.rating,
      score: 0,
      streak: 0,
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      joinedAt: now,
      buchholz: 0,
      byes: 0,
      berserks: 0,
      ...(creatorClub
        ? { clubId: creatorClub.id, clubTag: creatorClub.tag, clubName: creatorClub.name }
        : {}),
    };
  }

  const tournament: StoredTournament = {
    id: generateCode(8),
    name: cleanName,
    description,
    createdByUserId: caller.userId,
    createdByHandle: caller.handle,
    timeControl,
    timeKey,
    rated: opts.rated !== false,
    status: startDelayMinutes === 0 ? 'running' : 'upcoming',
    format,
    totalRounds,
    currentRound: format === 'swiss' ? 0 : undefined,
    clubId,
    allowBerserk,
    teamClubIds,
    teamLeadersCount,
    startsAt,
    endsAt,
    durationMinutes,
    maxPlayers,
    passwordHash,
    createdAt: now,
    players: initialPlayers,
    pairings: [],
  };

  const list = await getTournamentsList(host);
  list.unshift(tournament);
  await saveTournamentsList(host, list);
  const ticked = await tickTournaments(host);
  await host.scheduleHubAlarm();

  const latest = ticked.find((x) => x.id === tournament.id) ?? tournament;
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: ticked.map((x) => toTournamentSummary(host, x)),
  });

  return {
    ok: true,
    status: 200,
    tournament: toTournamentDetail(host, latest, caller.userId, clubs),
  };
}

export async function joinTournament(host: TournamentsHost,
  authToken: string,
  id: string,
  password?: string,
  clubId?: string
): Promise<{
  ok: boolean;
  status: number;
  tournament?: TournamentDetail;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const tournaments = await tickTournaments(host);
  const t = tournaments.find((x) => x.id === id);
  if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
  if (t.status === 'finished' || t.status === 'cancelled') {
    return { ok: false, status: 400, error: 'Bu turnuvaya katılım kapanmıştır.' };
  }

  const clubs = t.format === 'team_battle' ? await getStoredClubs(host) : undefined;
  const existing = t.players[caller.userId];
  if (existing && !existing.withdrawn) {
    return {
      ok: true,
      status: 200,
      tournament: toTournamentDetail(host, t, caller.userId, clubs),
    };
  }

  if (t.passwordHash) {
    const provided = (password || '').trim();
    const providedHash = provided ? await sha256Hex(provided) : '';
    if (!timingSafeEqualStr(providedHash, t.passwordHash)) {
      return { ok: false, status: 403, error: 'Turnuva parolası hatalı.' };
    }
  }

  let joinedClub: StoredClub | undefined;
  if (t.format === 'team_battle') {
    const allowedClubIds = new Set(t.teamClubIds ?? []);
    const reqClubId = clubId ? sanitizeText(clubId, 24) : '';
    const candidateClubs = (clubs ?? []).filter(
      (c) => allowedClubIds.has(c.id) && c.members.some((m) => m.userId === caller.userId)
    );
    if (reqClubId) {
      joinedClub = candidateClubs.find((c) => c.id === reqClubId);
      if (!joinedClub) {
        return { ok: false, status: 403, error: 'Seçilen kulüp adına katılma yetkiniz yok.' };
      }
    } else {
      joinedClub = candidateClubs[0];
    }
    if (!joinedClub) {
      return { ok: false, status: 403, error: 'Bu takım savaşına katılmak için yarışan kulüplerden birine üye olmalısınız.' };
    }
  }

  const activeCount = Object.values(t.players).filter((p) => !p.withdrawn).length;
  if (!existing && activeCount >= t.maxPlayers) {
    return { ok: false, status: 400, error: 'Turnuva kontenjanı dolmuştur.' };
  }

  if (existing) {
    existing.withdrawn = false;
    existing.rating = caller.rating.rating;
    existing.username = caller.username;
    existing.handle = caller.handle;
    existing.title = caller.title;
    if (joinedClub) {
      existing.clubId = joinedClub.id;
      existing.clubTag = joinedClub.tag;
      existing.clubName = joinedClub.name;
    }
  } else {
    t.players[caller.userId] = {
      userId: caller.userId,
      username: caller.username,
      handle: caller.handle,
      title: caller.title,
      rating: caller.rating.rating,
      score: 0,
      streak: 0,
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      joinedAt: Date.now(),
      berserks: 0,
      ...(joinedClub
        ? { clubId: joinedClub.id, clubTag: joinedClub.tag, clubName: joinedClub.name }
        : {}),
    };
  }

  await saveTournamentsList(host, tournaments);
  const ticked = await tickTournaments(host);
  await host.scheduleHubAlarm();
  const latest = ticked.find((x) => x.id === t.id) ?? t;
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: ticked.map((x) => toTournamentSummary(host, x)),
  });

  return {
    ok: true,
    status: 200,
    tournament: toTournamentDetail(host, latest, caller.userId, clubs),
  };
}

export async function leaveTournament(host: TournamentsHost,
  authToken: string,
  id: string
): Promise<{
  ok: boolean;
  status: number;
  tournament?: TournamentDetail;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const tournaments = await getTournamentsList(host);
  const t = tournaments.find((x) => x.id === id);
  if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };

  const p = t.players[caller.userId];
  if (p) {
    if (p.games > 0 || t.status === 'running') {
      p.withdrawn = true;
    } else {
      delete t.players[caller.userId];
    }
    await saveTournamentsList(host, tournaments);
    host.broadcastAll({
      type: 'tournaments_updated',
      tournaments: tournaments.map((x) => toTournamentSummary(host, x)),
    });
  }

  return {
    ok: true,
    status: 200,
    tournament: toTournamentDetail(host, t, caller.userId),
  };
}

export async function startTournamentNow(host: TournamentsHost,
  authToken: string,
  id: string
): Promise<{
  ok: boolean;
  status: number;
  tournament?: TournamentDetail;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const tournaments = await getTournamentsList(host);
  const t = tournaments.find((x) => x.id === id);
  if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
  if (caller.role !== 'admin' && t.createdByUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Bu turnuvayı başlatma yetkiniz yok.' };
  }
  if (t.status !== 'upcoming') {
    return { ok: false, status: 400, error: 'Turnuva yalnızca başlangıç öncesinde hemen başlatılabilir.' };
  }

  const now = Date.now();
  t.status = 'running';
  t.startsAt = now;
  t.endsAt = now + t.durationMinutes * 60_000;
  await saveTournamentsList(host, tournaments);
  const ticked = await tickTournaments(host);
  await host.scheduleHubAlarm();
  const latest = ticked.find((x) => x.id === t.id) ?? t;
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: ticked.map((x) => toTournamentSummary(host, x)),
  });

  return {
    ok: true,
    status: 200,
    tournament: toTournamentDetail(host, latest, caller.userId),
  };
}

export async function cancelTournament(host: TournamentsHost,
  authToken: string,
  id: string
): Promise<{
  ok: boolean;
  status: number;
  tournament?: TournamentDetail;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const tournaments = await getTournamentsList(host);
  const t = tournaments.find((x) => x.id === id);
  if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };
  if (caller.role !== 'admin' && t.createdByUserId !== caller.userId) {
    return { ok: false, status: 403, error: 'Bu turnuvayı sonlandırma yetkiniz yok.' };
  }

  const hasGames = t.pairings.length > 0;
  const now = Date.now();
  const activeRoomCodes: string[] = [];
  for (const pairing of t.pairings) {
    if (pairing.status === 'playing') {
      pairing.status = 'finished';
      pairing.result = '*';
      pairing.finishedAt = now;
      if (pairing.roomCode) activeRoomCodes.push(pairing.roomCode);
    }
  }
  t.status = hasGames ? 'finished' : 'cancelled';
  t.endsAt = now;
  if (hasGames) {
    const top = sortTournamentPlayers(host, t.players, t.format).find((p) => !p.withdrawn && p.games > 0);
    if (top) t.winnerHandle = top.handle;
  }
  for (const p of Object.values(t.players)) {
    p.activeRoomCode = undefined;
  }

  await saveTournamentsList(host, tournaments);
  if (activeRoomCodes.length > 0) {
    host.waitUntil(
      Promise.allSettled(
        activeRoomCodes.map((code) =>
          getChessRoomStub(host.env, code)
            .forceAbortRoom(`Turnuva (${t.name}) iptal edildi.`)
            .catch(() => {})
        )
      )
    );
  }
  if (caller.role === 'admin') {
    await host.recordAdminAudit(caller.handle, 'tournament_cancel', t.name, t.id);
  }
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: tournaments.map((x) => toTournamentSummary(host, x)),
  });
  await host.scheduleHubAlarm();

  return {
    ok: true,
    status: 200,
    tournament: toTournamentDetail(host, t, caller.userId),
  };
}

export async function deleteTournament(host: TournamentsHost,
  authToken: string,
  id: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const tournaments = await getTournamentsList(host);
  const t = tournaments.find((x) => x.id === id);
  if (!t) return { ok: false, status: 404, error: 'Turnuva bulunamadı.' };

  const canDelete =
    caller.role === 'admin' || (t.createdByUserId === caller.userId && t.status === 'upcoming');
  if (!canDelete) {
    return { ok: false, status: 403, error: 'Bu turnuvayı silme yetkiniz yok.' };
  }

  const next = tournaments.filter((x) => x.id !== id);
  await saveTournamentsList(host, next);
  if (caller.role === 'admin') {
    await host.recordAdminAudit(caller.handle, 'tournament_delete', t.name, t.id);
  }
  host.broadcastAll({
    type: 'tournaments_updated',
    tournaments: next.map((x) => toTournamentSummary(host, x)),
  });
  await host.scheduleHubAlarm();

  return { ok: true, status: 200 };
}

// --- Yazışmalı Satranç Takibi ---

