import type {
  CloudGameRecord,
  HubServerMessage,
  LichessClaimResult,
  RatingHistoryPoint,
  UserProfile,
} from '../../../shared/protocol';
import { sanitizeText } from '../env';
import {
  computeLichessRatingUpdate,
  evaluateLichessGameEligibility,
  LICHESS_OPPONENT_DAILY_CAP,
  LICHESS_TOTAL_DAILY_CAP,
  normalizeLichessGameId,
  type LichessExportGame,
} from '../lichessElo';
import {
  MAX_GAMES_PER_USER,
  MAX_RATING_HISTORY,
  toProfile,
  type OnlineEntry,
  type RequireUserOptions,
  type RequireUserResult,
  type StoredUser,
} from './types';

export interface LichessHost {
  storage: DurableObjectStorage;
  blockConcurrencyWhile<T>(fn: () => Promise<T>): Promise<T>;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  saveUser(user: StoredUser): Promise<void>;
  getOnlineMap(): Map<string, OnlineEntry>;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  pushFriendsUpdate(userIds: string[], onlineMap?: Map<string, OnlineEntry>): Promise<void>;
}

export function utcDayKey(host: LichessHost, ts = Date.now()): string {
  return new Date(ts).toISOString().slice(0, 10);
}

export async function checkLichessAccess(host: LichessHost, token: string, gid?: string): Promise<{
  ok: boolean; status: number; error?: string; lichessId?: string; linkedAt?: number; registered?: boolean;
}> {
  const auth = await host.requireUser(token);
  if (!auth.ok) return auth;
  if (!gid) return { ok: true, status: 200 };
  const { user } = auth;
  if (!user.lichessId) return { ok: false, status: 400, error: 'Önce Lichess hesabını bağlamalısın.' };
  return { ok: true, status: 200, lichessId: user.lichessId, linkedAt: user.lichessLinkedAt,
    registered: await hasLiveRegistration(host, user, gid) };
}

export async function hasLiveRegistration(host: LichessHost, user: StoredUser, gid: string) {
  const session = await host.storage.get<{ verified?: boolean; lichessId: string; linkedAt?: number }>(
    `lichess_sess:${user.userId}:${gid}`
  );
  return session?.verified === true && session.lichessId === user.lichessId &&
    session.linkedAt === user.lichessLinkedAt;
}

export async function linkLichessAccount(host: LichessHost, authToken: string, lichess: { id: string; username: string }) {
  return host.blockConcurrencyWhile(() => linkVerifiedLichess(host, authToken, lichess));
}

export async function linkVerifiedLichess(host: LichessHost,
  authToken: string,
  lichess: { id: string; username: string }
): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user } = auth;

  const lid = (lichess.id || '').trim().toLowerCase();
  if (!/^[a-z0-9_-]{2,32}$/.test(lid)) {
    return { ok: false, status: 400, error: 'Geçersiz Lichess hesap kimliği.' };
  }
  const lusername = sanitizeText(lichess.username || '', 32) || lid;

  const existingOwnerId = await host.storage.get<string>(`idx:lichess:${lid}`);
  if (existingOwnerId && existingOwnerId !== user.userId) {
    const existingOwner = await host.getUser(existingOwnerId);
    if (existingOwner && existingOwner.lichessId === lid) {
      return {
        ok: false,
        status: 409,
        error: 'Bu Lichess hesabı başka bir CloudChess hesabına bağlı.',
      };
    }
  }

  if (user.lichessId && user.lichessId !== lid) {
    await host.storage.delete(`idx:lichess:${user.lichessId}`);
  }

  if (user.lichessId !== lid) user.lichessLinkedAt = Date.now();
  user.lichessId = lid;
  user.lichessUsername = lusername;
  await host.storage.put(`idx:lichess:${lid}`, user.userId);
  await host.saveUser(user);

  const profile = toProfile(user);
  host.broadcastToUsers([user.userId], { type: 'profile_updated', profile });
  return { ok: true, status: 200, profile };
}

export async function unlinkLichessAccount(host: LichessHost, authToken: string) {
  return host.blockConcurrencyWhile(() => removeLichessLink(host, authToken));
}

export async function removeLichessLink(host: LichessHost,
  authToken: string
): Promise<{ ok: boolean; status: number; profile?: UserProfile; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user } = auth;

  if (user.lichessId) {
    await host.storage.delete(`idx:lichess:${user.lichessId}`);
  }
  delete user.lichessId;
  delete user.lichessUsername;
  delete user.lichessLinkedAt;
  await host.saveUser(user);

  const profile = toProfile(user);
  host.broadcastToUsers([user.userId], { type: 'profile_updated', profile });
  return { ok: true, status: 200, profile };
}

export async function registerLichessSession(host: LichessHost, token: string, gid: string, lid: string, linkedAt?: number) {
  return host.blockConcurrencyWhile(() => saveLichessSession(host, token, gid, lid, linkedAt));
}

export async function saveLichessSession(host: LichessHost,
  authToken: string, rawGameId: string, lid: string, linkedAt?: number
): Promise<{ ok: boolean; status: number; gameId?: string; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user } = auth;

  if (!user.lichessId || user.lichessId !== lid || user.lichessLinkedAt !== linkedAt) {
    return { ok: false, status: 400, error: 'Önce Lichess hesabını bağlamalısın.' };
  }
  const gid = normalizeLichessGameId(rawGameId);
  if (!gid) {
    return { ok: false, status: 400, error: 'Geçersiz Lichess maç kimliği.' };
  }

  const listKey = `lichess_sess_list:${user.userId}`;
  const prevList = (await host.storage.get<string[]>(listKey)) ?? [];
  if (!prevList.includes(gid)) {
    const nextList = [...prevList, gid];
    while (nextList.length > 40) {
      const evicted = nextList.shift();
      if (evicted) {
        await host.storage.delete(`lichess_sess:${user.userId}:${evicted}`);
      }
    }
    await host.storage.put(listKey, nextList);
  }

  await host.storage.put(`lichess_sess:${user.userId}:${gid}`, {
    verified: true, linkedAt, startedAt: Date.now(),
    lichessId: user.lichessId,
  });

  return { ok: true, status: 200, gameId: gid };
}

export async function prepareLichessClaim(host: LichessHost,
  authToken: string,
  rawGameId: string
): Promise<{
  ok: boolean;
  status: number;
  alreadyClaimed?: boolean;
  result?: LichessClaimResult;
  gameId?: string;
  userId?: string;
  lichessId?: string;
  error?: string;
}> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const { user } = auth;

  if (!user.lichessId) {
    return { ok: false, status: 400, error: 'Lichess hesabı bağlı değil.' };
  }
  const gid = normalizeLichessGameId(rawGameId);
  if (!gid) {
    return { ok: false, status: 400, error: 'Geçersiz Lichess maç kimliği.' };
  }

  const claimed = await host.storage.get<LichessClaimResult>(
    `lichess_claimed:${user.userId}:${gid}`
  );
  if (claimed) {
    return {
      ok: true,
      status: 200,
      alreadyClaimed: true,
      result: { ...claimed, alreadyClaimed: true, profile: toProfile(user) },
    };
  }

  if (!(await hasLiveRegistration(host, user, gid))) {
    return {
      ok: false,
      status: 403,
      error: 'Bu maç CloudChess üzerinden oynanmadığı için CloudChess ELO’suna eklenemez.',
    };
  }

  return {
    ok: true,
    status: 200,
    alreadyClaimed: false,
    gameId: gid,
    userId: user.userId,
    lichessId: user.lichessId,
  };
}

// External requests happen before this short, serialized check-and-commit.
export async function finalizeLichessClaim(host: LichessHost, token: string, gid: string, game: LichessExportGame) {
  return host.blockConcurrencyWhile(() => applyLichessResult(host, token, gid, game));
}

export async function applyLichessResult(host: LichessHost,
  authToken: string,
  rawGameId: string,
  exportGame: LichessExportGame
): Promise<LichessClaimResult & { status: number }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return { ok: false, status: auth.status, applied: false, error: auth.error };
  const { user } = auth;

  if (!user.lichessId) {
    return { ok: false, status: 400, applied: false, error: 'Lichess hesabı bağlı değil.' };
  }
  const gid = normalizeLichessGameId(rawGameId);
  if (!gid) {
    return { ok: false, status: 400, applied: false, error: 'Geçersiz Lichess maç kimliği.' };
  }

  const claimKey = `lichess_claimed:${user.userId}:${gid}`;
  const existingClaim = await host.storage.get<LichessClaimResult>(claimKey);
  if (existingClaim) {
    return {
      ...existingClaim,
      status: 200,
      alreadyClaimed: true,
      profile: toProfile(user),
    };
  }

  if (!(await hasLiveRegistration(host, user, gid))) {
    return {
      ok: false,
      status: 403,
      applied: false,
      error: 'Bu maç CloudChess üzerinden oynanmadığı için CloudChess ELO’suna eklenemez.',
    };
  }

  const exportId = normalizeLichessGameId(exportGame?.id ?? '');
  if (!exportId || exportId !== gid) {
    return { ok: false, status: 400, applied: false, error: 'Lichess maç kimliği eşleşmiyor.' };
  }

  const check = evaluateLichessGameEligibility(exportGame, user.lichessId);
  if (!check.eligible) {
    return {
      ok: true,
      status: 200,
      applied: false,
      skippedReason: check.reason,
      profile: toProfile(user),
    };
  }

  const recordId = `lichess_${gid}`;
  const existingRecord = await host.storage.get<CloudGameRecord>(`game:${recordId}`);
  const claimant = check.myColor === 'w' ? existingRecord?.white : existingRecord?.black;
  if (claimant?.userId) {
    return { ok: false, status: 409, applied: false, error: 'Bu oyuncunun maç sonucu zaten aktarıldı.' };
  }
  const day = utcDayKey(host);
  const pairKey = `lichess_pair:${user.userId}:${check.opponentLichessId}:${day}`;
  const pairCount = (await host.storage.get<number>(pairKey)) ?? 0;
  if (pairCount >= LICHESS_OPPONENT_DAILY_CAP) {
    return {
      ok: true,
      status: 200,
      applied: false,
      skippedReason: 'opponent_daily_cap',
      profile: toProfile(user),
    };
  }

  const dayKey = `lichess_day:${user.userId}:${day}`;
  const dayCount = (await host.storage.get<number>(dayKey)) ?? 0;
  if (dayCount >= LICHESS_TOTAL_DAILY_CAP) {
    return {
      ok: true,
      status: 200,
      applied: false,
      skippedReason: 'daily_cap',
      profile: toProfile(user),
    };
  }

  const ratingBefore = user.rating.rating;
  const { next, delta } = computeLichessRatingUpdate(
    user.rating,
    check.opponentRating,
    check.opponentProvisional,
    check.score
  );
  const nowTs = Date.now();
  user.rating = next;
  user.stats.gamesPlayed += 1;
  if (check.score === 1) {
    user.stats.wins += 1;
  } else if (check.score === 0.5) {
    user.stats.draws += 1;
  } else {
    user.stats.losses += 1;
  }
  const nextHistoryPoint: RatingHistoryPoint = {
    ts: nowTs,
    rating: next.rating,
    delta,
    gameId: recordId,
    source: 'lichess',
  };
  user.ratingHistory = [...(user.ratingHistory ?? []), nextHistoryPoint].slice(
    -MAX_RATING_HISTORY
  );

  const mySidePlayer = {
    userId: user.userId,
    name: user.username,
    handle: user.handle,
    title: user.title,
    ratingBefore,
    ratingDelta: delta,
  };
  const defaultOppSidePlayer = {
    name: check.opponentName,
    title: check.opponentTitle,
    ratingBefore: check.opponentRating,
  };
  const existingOpp =
    check.myColor === 'w' ? existingRecord?.black : existingRecord?.white;
  const oppSidePlayer = existingOpp?.userId ? existingOpp : defaultOppSidePlayer;

  const record: CloudGameRecord = {
    id: recordId,
    roomCode: 'LICHESS',
    date: new Date(check.finishedAt).toISOString(),
    white: check.myColor === 'w' ? mySidePlayer : oppSidePlayer,
    black: check.myColor === 'b' ? mySidePlayer : oppSidePlayer,
    result: check.result,
    termination: check.termination,
    timeControl: check.timeControl,
    opening: check.opening,
    pgn: check.pgn,
    source: 'lichess',
    externalGameId: gid,
    externalUrl: `https://lichess.org/${gid}`,
  };

  const existingGames = (await host.storage.get<CloudGameRecord[]>(`games:${user.userId}`)) ?? [];
  const nextGames = [record, ...existingGames.filter((g) => g.id !== recordId)].slice(
    0,
    MAX_GAMES_PER_USER
  );
  const claimResult: LichessClaimResult = {
    ok: true,
    applied: true,
    ratingBefore,
    ratingAfter: next.rating,
    ratingDelta: delta,
    game: record,
  };
  // Queue writes without an intervening await so Durable Object storage commits them together.
  await Promise.all([
    host.saveUser(user),
    host.storage.put({
      [pairKey]: pairCount + 1,
      [dayKey]: dayCount + 1,
      [`game:${recordId}`]: record,
      [`games:${user.userId}`]: nextGames,
      [claimKey]: claimResult,
    }),
  ]);

  const profile = toProfile(user);
  const online = host.getOnlineMap();
  host.broadcastToUsers([user.userId], { type: 'profile_updated', profile }, online);
  await host.pushFriendsUpdate([user.userId, ...user.friendIds], online);

  return {
    ...claimResult,
    status: 200,
    profile,
  };
}
