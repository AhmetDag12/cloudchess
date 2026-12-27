import type {
  CloudGameRecord,
  Color,
  CorrespondenceGameSummary,
  FairPlayFlag,
  HubServerMessage,
  LeaderboardEntry,
  ModerationReport,
  OpenRoomListing,
  ReportCategory,
} from '../../../shared/protocol.ts';
import { sanitizeText, type Env } from '../env.ts';
import { evaluateFairPlaySignals } from '../fairPlay.ts';
import { matchGlicko2 } from '../glicko2.ts';
import type { HubSqlIndex } from '../hubIndex.ts';
import {
  MAX_GAMES_PER_USER,
  MAX_RATING_HISTORY,
  MAX_REPORTS,
  toProfile,
  type OnlineEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type StoredCorrespondenceItem,
  type StoredTournament,
  type StoredUser,
} from './types.ts';

export interface GamesHost {
  storage: DurableObjectStorage;
  env: Env;
  hubIndex: HubSqlIndex;
  waitUntil(promise: Promise<unknown>): void;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  saveUser(user: StoredUser): Promise<void>;
  getOnlineMap(): Map<string, OnlineEntry>;
  getOpenRoomsMap(): Promise<Record<string, OpenRoomListing>>;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  pushFriendsUpdate(userIds: string[], onlineMap?: Map<string, OnlineEntry>): Promise<void>;
  notifyUserPush(userId: string, payload: { title: string; body: string; url?: string; tag?: string }): Promise<void>;
  getTournamentsList(): Promise<StoredTournament[]>;
  applyTournamentGameResult(tournamentId: string, record: CloudGameRecord): Promise<void>;
  applySimulGameResult(simulId: string, record: CloudGameRecord): Promise<void>;
}

async function recordFairPlayCheck(
  host: GamesHost,
  opts: {
    game: CloudGameRecord;
    targetUserId: string;
    targetHandle: string;
    moveDurationsMs?: number[];
    accuracy?: number;
  }
): Promise<void> {
  const plyCount = (opts.game.pgn.match(/\S+/g) ?? []).filter(
    (tok) => !/^\d+\./.test(tok) && !['1-0', '0-1', '1/2-1/2', '*'].includes(tok)
  ).length;
  const isCorr = Boolean(opts.game.timeControl.daysPerMove && opts.game.timeControl.daysPerMove > 0);
  const sig = evaluateFairPlaySignals({
    moveDurationsMs: opts.moveDurationsMs,
    accuracy: opts.accuracy,
    plyCount,
    isCorrespondence: isCorr,
  });
  if (sig.score < 60 || sig.reasons.length === 0) return;

  const flags = (await host.storage.get<FairPlayFlag[]>('fair_play_flags')) ?? [];
  const idx = flags.findIndex(
    (f) => f.gameId === opts.game.id && f.targetUserId === opts.targetUserId
  );
  const entry: FairPlayFlag = {
    id: idx >= 0 ? flags[idx].id : crypto.randomUUID(),
    targetUserId: opts.targetUserId,
    targetHandle: opts.targetHandle,
    gameId: opts.game.id,
    roomCode: opts.game.roomCode,
    pgn: opts.game.pgn,
    score: Math.max(idx >= 0 ? flags[idx].score : 0, sig.score),
    accuracy: opts.accuracy ?? (idx >= 0 ? flags[idx].accuracy : undefined),
    timingCv: sig.cv ?? (idx >= 0 ? flags[idx].timingCv : undefined),
    reasons: Array.from(new Set([...(idx >= 0 ? flags[idx].reasons : []), ...sig.reasons])),
    status: idx >= 0 ? flags[idx].status : 'pending',
    createdAt: idx >= 0 ? flags[idx].createdAt : Date.now(),
    ...(idx >= 0 && flags[idx].reviewedBy
      ? { reviewedBy: flags[idx].reviewedBy, reviewedAt: flags[idx].reviewedAt }
      : {}),
  };
  const next = idx >= 0 ? flags.map((f, i) => (i === idx ? entry : f)) : [entry, ...flags].slice(0, 100);
  await host.storage.put('fair_play_flags', next);
}

export async function recordFinishedGame(
  host: GamesHost,
  game: CloudGameRecord,
  extra?: { moveDurationsMs?: { w: number[]; b: number[] }; unrated?: boolean }
): Promise<{
  whiteDelta?: number;
  blackDelta?: number;
  whiteRating?: number;
  blackRating?: number;
}> {
  const existingRecord = await host.storage.get<CloudGameRecord>(`game:${game.id}`);
  if (existingRecord) {
    return {
      whiteDelta: existingRecord.white.ratingDelta,
      blackDelta: existingRecord.black.ratingDelta,
    };
  }

  const record: CloudGameRecord = {
    ...game,
    white: { ...game.white },
    black: { ...game.black },
  };

  const participants = new Map<string, 'w' | 'b'>();
  if (record.white.userId) participants.set(record.white.userId, 'w');
  if (record.black.userId && record.black.userId !== record.white.userId) {
    participants.set(record.black.userId, 'b');
  }

  let whiteDelta: number | undefined;
  let blackDelta: number | undefined;
  let whiteRating: number | undefined;
  let blackRating: number | undefined;

  const wUser = record.white.userId ? await host.getUser(record.white.userId) : null;
  const bUser = record.black.userId ? await host.getUser(record.black.userId) : null;

  if (wUser) record.white.title = wUser.title;
  if (bUser) record.black.title = bUser.title;

  let tournamentAllowsRated = true;
  if (record.tournamentId) {
    const tournaments = await host.getTournamentsList();
    const found = tournaments.find((t) => t.id === record.tournamentId);
    if (found) tournamentAllowsRated = found.rated;
  }

  // Glicko-2 tek puanlı sistem: başlangıç standart satranç ve iki farklı kayıtlı oyuncu arasında sonuç varsa uygula
  if (
    tournamentAllowsRated &&
    !extra?.unrated &&
    record.result !== '*' &&
    !record.initialFen &&
    wUser &&
    bUser &&
    wUser.userId !== bUser.userId
  ) {
    const nowTs = Date.now();
    const wBefore = wUser.rating.rating;
    const bBefore = bUser.rating.rating;
    const ratedRes = matchGlicko2(wUser.rating, bUser.rating, record.result);
    wUser.rating = ratedRes.whiteNext;
    bUser.rating = ratedRes.blackNext;
    whiteDelta = ratedRes.whiteDelta;
    blackDelta = ratedRes.blackDelta;
    whiteRating = wUser.rating.rating;
    blackRating = bUser.rating.rating;

    wUser.ratingHistory = [
      ...(wUser.ratingHistory ?? []),
      { ts: nowTs, rating: wUser.rating.rating, delta: whiteDelta ?? 0, gameId: record.id },
    ].slice(-MAX_RATING_HISTORY);
    bUser.ratingHistory = [
      ...(bUser.ratingHistory ?? []),
      { ts: nowTs, rating: bUser.rating.rating, delta: blackDelta ?? 0, gameId: record.id },
    ].slice(-MAX_RATING_HISTORY);

    record.white.ratingBefore = wBefore;
    record.white.ratingDelta = whiteDelta;
    record.black.ratingBefore = bBefore;
    record.black.ratingDelta = blackDelta;
  }

  await host.storage.put(`game:${record.id}`, record);
  if (extra?.moveDurationsMs) {
    await host.storage.put(`fpmeta:${record.id}`, extra.moveDurationsMs);
    if (wUser) {
      await recordFairPlayCheck(host, {
        game: record,
        targetUserId: wUser.userId,
        targetHandle: wUser.handle,
        moveDurationsMs: extra.moveDurationsMs.w,
      });
    }
    if (bUser) {
      await recordFairPlayCheck(host, {
        game: record,
        targetUserId: bUser.userId,
        targetHandle: bUser.handle,
        moveDurationsMs: extra.moveDurationsMs.b,
      });
    }
  }

  const online = host.getOnlineMap();
  const updatedFriendTargets: string[] = [];

  for (const [uid, side] of participants.entries()) {
    const user = uid === wUser?.userId ? wUser : uid === bUser?.userId ? bUser : await host.getUser(uid);
    if (!user) continue;

    if (record.result !== '*') {
      user.stats.gamesPlayed += 1;
      if (record.result === '1/2-1/2') {
        user.stats.draws += 1;
      } else if (
        (record.result === '1-0' && side === 'w') ||
        (record.result === '0-1' && side === 'b')
      ) {
        user.stats.wins += 1;
      } else {
        user.stats.losses += 1;
      }
      await host.saveUser(user);
    }

    const existingGames = (await host.storage.get<CloudGameRecord[]>(`games:${uid}`)) ?? [];
    const next = [record, ...existingGames.filter((g) => g.id !== record.id)].slice(
      0,
      MAX_GAMES_PER_USER
    );
    await host.storage.put(`games:${uid}`, next);

    host.broadcastToUsers([uid], { type: 'profile_updated', profile: toProfile(user) }, online);
    updatedFriendTargets.push(uid, ...user.friendIds);
  }

  if (updatedFriendTargets.length > 0) {
    await host.pushFriendsUpdate(updatedFriendTargets, online);
  }

  if (record.tournamentId) {
    await host.applyTournamentGameResult(record.tournamentId, record);
  }
  if (record.simulId) {
    await host.applySimulGameResult(record.simulId, record);
  }

  return { whiteDelta, blackDelta, whiteRating, blackRating };
}

export async function updateGameAccuracy(
  host: GamesHost,
  authToken: string,
  gameId: string,
  whiteAccuracy: number,
  blackAccuracy: number,
  opening?: string
): Promise<{ ok: boolean; status: number; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const game = await host.storage.get<CloudGameRecord>(`game:${gameId}`);
  if (!game) return { ok: false, status: 404, error: 'Maç bulunamadı.' };

  const isParticipant =
    game.white.userId === caller.userId || game.black.userId === caller.userId;
  if (caller.role !== 'admin' && !isParticipant) {
    return { ok: false, status: 403, error: 'Bu maçın analiz bilgisini güncelleme yetkiniz yok.' };
  }

  const wAcc = Number(Math.max(0, Math.min(100, whiteAccuracy)).toFixed(1));
  const bAcc = Number(Math.max(0, Math.min(100, blackAccuracy)).toFixed(1));
  const cleanOpening = opening ? sanitizeText(opening, 120) : game.opening;
  game.whiteAccuracy = wAcc;
  game.blackAccuracy = bAcc;
  if (cleanOpening) game.opening = cleanOpening;
  await host.storage.put(`game:${gameId}`, game);

  const fpMeta = await host.storage.get<{ w: number[]; b: number[] }>(`fpmeta:${gameId}`);
  if (game.white.userId) {
    await recordFairPlayCheck(host, {
      game,
      targetUserId: game.white.userId,
      targetHandle: game.white.handle || game.white.name,
      moveDurationsMs: fpMeta?.w,
      accuracy: wAcc,
    });
  }
  if (game.black.userId) {
    await recordFairPlayCheck(host, {
      game,
      targetUserId: game.black.userId,
      targetHandle: game.black.handle || game.black.name,
      moveDurationsMs: fpMeta?.b,
      accuracy: bAcc,
    });
  }

  const uids = new Set<string>();
  if (game.white.userId) uids.add(game.white.userId);
  if (game.black.userId) uids.add(game.black.userId);

  for (const uid of uids) {
    const list = (await host.storage.get<CloudGameRecord[]>(`games:${uid}`)) ?? [];
    const next = list.map((g) =>
      g.id === gameId
        ? {
            ...g,
            whiteAccuracy: wAcc,
            blackAccuracy: bAcc,
            ...(cleanOpening ? { opening: cleanOpening } : {}),
          }
        : g
    );
    await host.storage.put(`games:${uid}`, next);
  }
  return { ok: true, status: 200 };
}

export async function createReport(
  host: GamesHost,
  authToken: string,
  payload: {
    targetUserId?: string;
    targetHandle?: string;
    category: ReportCategory;
    reason: string;
    roomCode?: string;
    gameId?: string;
    pgn?: string;
  }
): Promise<{ ok: boolean; status: number; report?: ModerationReport; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const reporter = auth.user;

  const allowed = await host.checkRateLimit(`report:${reporter.userId}`, 10, 15 * 60_000);
  if (!allowed) {
    return { ok: false, status: 429, error: 'Çok fazla şikayet gönderdiniz, lütfen bekleyin.' };
  }

  const validCategories = new Set<ReportCategory>(['cheating', 'abuse', 'stalling', 'other']);
  const category: ReportCategory = validCategories.has(payload.category)
    ? payload.category
    : 'other';
  const reason = sanitizeText(payload.reason || '', 500);
  if (reason.length < 4) {
    return { ok: false, status: 400, error: 'Lütfen şikayet nedenini kısaca açıklayın.' };
  }

  let targetUserId = payload.targetUserId;
  let targetHandle = sanitizeText(payload.targetHandle || '', 30) || 'Bilinmeyen Oyuncu';

  if (targetUserId) {
    const target = await host.getUser(targetUserId);
    if (target) targetHandle = target.handle;
  } else if (payload.targetHandle) {
    const foundId = await host.storage.get<string>(
      `idx:handle:${payload.targetHandle.trim().toLowerCase()}`
    );
    if (foundId) {
      targetUserId = foundId;
      const t = await host.getUser(foundId);
      if (t) targetHandle = t.handle;
    }
  }

  let pgn = payload.pgn ? payload.pgn.slice(0, 12_000) : undefined;
  let chatSnippet;
  const roomCode = payload.roomCode ? payload.roomCode.trim().toUpperCase().slice(0, 8) : undefined;

  if (roomCode) {
    try {
      const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(roomCode));
      const snap = await stub.getModerationSnapshot();
      if (snap) {
        if (!pgn && snap.pgn) pgn = snap.pgn;
        chatSnippet = snap.chat.slice(-20);
      }
    } catch {
      // Oda kapanmış olabilir
    }
  }

  const report: ModerationReport = {
    id: crypto.randomUUID(),
    reporterUserId: reporter.userId,
    reporterHandle: reporter.handle,
    targetUserId,
    targetHandle,
    category,
    reason,
    roomCode,
    gameId: payload.gameId,
    pgn,
    chatSnippet,
    status: 'open',
    createdAt: Date.now(),
  };

  const reports = (await host.storage.get<ModerationReport[]>('reports')) ?? [];
  const next = [report, ...reports].slice(0, MAX_REPORTS);
  await host.storage.put('reports', next);

  return { ok: true, status: 200, report };
}

export async function getLeaderboard(
  host: GamesHost,
  opts?: {
    authToken?: string;
    limit?: number;
    offset?: number;
    activeOnly?: boolean;
    q?: string;
    onlineOnly?: boolean;
  }
): Promise<{
  ok: boolean;
  status: number;
  entries?: LeaderboardEntry[];
  totalRanked?: number;
  total?: number;
  offset?: number;
  hasMore?: boolean;
  myEntry?: LeaderboardEntry;
  myRank?: number;
  error?: string;
}> {
  let callerId: string | undefined;
  if (opts?.authToken) {
    const verified = await host.requireUser(opts.authToken);
    if (verified.ok) {
      callerId = verified.user.userId;
    }
  }

  const now = Date.now();
  const online = host.getOnlineMap();
  const clampedLimit = Math.max(1, Math.min(100, Math.round(opts?.limit ?? 50)));
  const clampedOffset = Math.max(0, Math.min(10_000, Math.trunc(opts?.offset ?? 0)));
  let onlineIds: string[] | undefined;
  if (opts?.onlineOnly) {
    onlineIds = [];
    for (const [uid, entry] of online.entries()) {
      if (entry.sockets.length > 0) onlineIds.push(uid);
    }
  }
  const sqlRes = host.hubIndex.getLeaderboard({
    now,
    limit: clampedLimit,
    offset: clampedOffset,
    activeOnly: Boolean(opts?.activeOnly),
    q: opts?.q,
    onlineIds,
    callerId,
  });

  const openMap = await host.getOpenRoomsMap();
  const entries = sqlRes.entries.map((item) => {
    const live = online.get(item.userId);
    const visibleRoom =
      live?.activeRoomCode && openMap[live.activeRoomCode] ? live.activeRoomCode : undefined;
    return {
      ...item.entry,
      online: Boolean(live && live.sockets.length > 0),
      ...(visibleRoom ? { activeRoomCode: visibleRoom } : {}),
    };
  });

  let myEntry: LeaderboardEntry | undefined;
  if (sqlRes.myEntry) {
    const live = online.get(sqlRes.myEntry.userId);
    const visibleRoom =
      live?.activeRoomCode && openMap[live.activeRoomCode] ? live.activeRoomCode : undefined;
    myEntry = {
      ...sqlRes.myEntry.entry,
      online: Boolean(live && live.sockets.length > 0),
      ...(visibleRoom ? { activeRoomCode: visibleRoom } : {}),
    };
  }

  return {
    ok: true,
    status: 200,
    entries,
    totalRanked: sqlRes.totalRanked,
    total: sqlRes.totalFiltered,
    offset: sqlRes.offset,
    hasMore: sqlRes.hasMore,
    myEntry,
    myRank: sqlRes.myRank,
  };
}

export async function syncCorrespondenceGame(
  host: GamesHost,
  opts: {
    roomCode: string;
    whiteUserId?: string;
    blackUserId?: string;
    whiteHandle: string;
    blackHandle: string;
    turn: Color;
    deadlineAt: number;
    daysPerMove: number;
    ply: number;
    lastMoveAt: number;
    remove?: boolean;
    notifyTurnUser?: boolean;
  }
): Promise<void> {
  const uids = [opts.whiteUserId, opts.blackUserId].filter((x): x is string => Boolean(x));
  const item: StoredCorrespondenceItem = {
    roomCode: opts.roomCode,
    whiteUserId: opts.whiteUserId,
    blackUserId: opts.blackUserId,
    whiteHandle: opts.whiteHandle,
    blackHandle: opts.blackHandle,
    turn: opts.turn,
    deadlineAt: opts.deadlineAt,
    daysPerMove: opts.daysPerMove,
    ply: opts.ply,
    lastMoveAt: opts.lastMoveAt,
  };

  for (const uid of new Set(uids)) {
    const key = `corr:${uid}`;
    const list = (await host.storage.get<StoredCorrespondenceItem[]>(key)) ?? [];
    const next = opts.remove
      ? list.filter((g) => g.roomCode !== opts.roomCode)
      : [item, ...list.filter((g) => g.roomCode !== opts.roomCode)].slice(0, 20);
    await host.storage.put(key, next);
  }

  if (!opts.remove && opts.notifyTurnUser) {
    const targetUid = opts.turn === 'w' ? opts.whiteUserId : opts.blackUserId;
    if (targetUid) {
      host.waitUntil(
        host
          .notifyUserPush(targetUid, {
            title: 'Sıra Sende — Yazışmalı Maç',
            body: `${opts.whiteHandle} vs ${opts.blackHandle} (Oda ${opts.roomCode})`,
            url: `/?room=${opts.roomCode}`,
            tag: `corr-${opts.roomCode}`,
          })
          .catch(() => {})
      );
    }
  }
}

export async function getMyCorrespondenceGames(
  host: GamesHost,
  authToken: string
): Promise<{
  ok: boolean;
  status: number;
  games?: CorrespondenceGameSummary[];
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const uid = auth.user.userId;

  const list = (await host.storage.get<StoredCorrespondenceItem[]>(`corr:${uid}`)) ?? [];
  const now = Date.now();
  const active = list.filter((g) => g.deadlineAt > now - 3600_000);
  if (active.length !== list.length) {
    await host.storage.put(`corr:${uid}`, active);
  }

  const games: CorrespondenceGameSummary[] = active.map((g) => {
    const myColor: Color = g.whiteUserId === uid ? 'w' : 'b';
    return {
      roomCode: g.roomCode,
      whiteHandle: g.whiteHandle,
      blackHandle: g.blackHandle,
      turn: g.turn,
      myColor,
      isMyTurn: g.turn === myColor,
      deadlineAt: g.deadlineAt,
      daysPerMove: g.daysPerMove,
      ply: g.ply,
      lastMoveAt: g.lastMoveAt,
    };
  });
  return { ok: true, status: 200, games };
}
