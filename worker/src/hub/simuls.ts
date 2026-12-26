import {
  normalizeTimeControl,
  type CloudGameRecord,
  type Color,
  type HubServerMessage,
  type SimulDetail,
  type SimulSummary,
  type TimeControl,
} from '../../../shared/protocol';
import { generateCode, sanitizeText, type Env } from '../env';
import type {
  OnlineEntry,
  RequireUserOptions,
  RequireUserResult,
  StoredSimul,
  StoredUser,
} from './types';

export interface SimulsHost {
  storage: DurableObjectStorage;
  waitUntil(promise: Promise<unknown>): void;
  env: Env;
  requireUser(authToken: string, opts?: RequireUserOptions): Promise<RequireUserResult>;
  getUser(userId: string): Promise<StoredUser | null>;
  getOnlineMap(): Map<string, OnlineEntry>;
  checkRateLimit(key: string, max: number, windowMs: number): Promise<boolean>;
  broadcastAll(msg: HubServerMessage, exclude?: WebSocket): void;
  broadcastToUsers(userIds: string[], msg: HubServerMessage, onlineMap?: Map<string, OnlineEntry>): void;
  notifyUserPush(
    userId: string,
    payload: { title: string; body: string; url?: string; tag?: string }
  ): Promise<void>;
}

const MAX_SIMULS = 60;

export async function getSimulsList(host: SimulsHost): Promise<StoredSimul[]> {
  return (await host.storage.get<StoredSimul[]>('simuls')) ?? [];
}

async function saveSimulsList(host: SimulsHost, list: StoredSimul[]): Promise<void> {
  let trimmed = list;
  if (trimmed.length > MAX_SIMULS) {
    const active = trimmed.filter((s) => s.status === 'running' || s.status === 'upcoming');
    const done = trimmed
      .filter((s) => s.status === 'finished' || s.status === 'cancelled')
      .sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt));
    trimmed = [...active, ...done.slice(0, Math.max(0, MAX_SIMULS - active.length))];
  }
  trimmed.sort((a, b) => {
    const order = (s: StoredSimul['status']) =>
      s === 'running' ? 0 : s === 'upcoming' ? 1 : s === 'finished' ? 2 : 3;
    const diff = order(a.status) - order(b.status);
    return diff !== 0 ? diff : b.createdAt - a.createdAt;
  });
  await host.storage.put('simuls', trimmed);
}

export function toSimulSummary(s: StoredSimul): SimulSummary {
  return {
    id: s.id,
    name: s.name,
    description: s.description,
    hostUserId: s.hostUserId,
    hostHandle: s.hostHandle,
    hostTitle: s.hostTitle,
    hostRating: s.hostRating,
    hostColor: s.hostColor,
    hostExtraMinutes: s.hostExtraMinutes,
    timeControl: s.timeControl,
    timeKey: s.timeKey,
    clubId: s.clubId,
    status: s.status,
    maxBoards: s.maxBoards,
    boardCount: s.boards.length,
    activeBoardsCount: s.boards.filter((b) => b.status === 'playing').length,
    hostScore: s.hostScore,
    challengerScore: s.challengerScore,
    createdAt: s.createdAt,
    startedAt: s.startedAt,
    finishedAt: s.finishedAt,
  };
}

export function toSimulDetail(s: StoredSimul, viewerUserId?: string): SimulDetail {
  const myBoard = viewerUserId ? s.boards.find((b) => b.challengerUserId === viewerUserId) : undefined;
  return {
    ...toSimulSummary(s),
    boards: s.boards,
    isJoined: Boolean(myBoard),
    isHost: Boolean(viewerUserId && viewerUserId === s.hostUserId),
    myRoomCode: myBoard?.roomCode ?? (viewerUserId === s.hostUserId ? s.boards.find((b) => b.status === 'playing')?.roomCode : undefined),
  };
}

export async function listSimuls(host: SimulsHost): Promise<{
  ok: true;
  status: number;
  simuls: SimulSummary[];
}> {
  const simuls = await getSimulsList(host);
  return { ok: true, status: 200, simuls: simuls.map(toSimulSummary) };
}

export async function getSimul(
  host: SimulsHost,
  id: string,
  authToken?: string
): Promise<{ ok: boolean; status: number; simul?: SimulDetail; error?: string }> {
  let viewerUserId: string | undefined;
  if (authToken) {
    const verified = await host.requireUser(authToken);
    if (verified.ok) viewerUserId = verified.user.userId;
  }
  const simuls = await getSimulsList(host);
  const found = simuls.find((s) => s.id === id);
  if (!found) return { ok: false, status: 404, error: 'Simultane bulunamadı.' };
  return { ok: true, status: 200, simul: toSimulDetail(found, viewerUserId) };
}

export async function createSimul(
  host: SimulsHost,
  authToken: string,
  opts: {
    name: string;
    description?: string;
    timeControl?: Partial<TimeControl>;
    hostExtraMinutes?: number;
    hostColor?: Color;
    maxBoards?: number;
    clubId?: string;
  }
): Promise<{ ok: boolean; status: number; simul?: SimulDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  if (caller.role !== 'admin') {
    const allowed = await host.checkRateLimit(`simul_create:${caller.userId}`, 3, 60 * 60_000);
    if (!allowed) return { ok: false, status: 429, error: 'Saatlik simultane oluşturma sınırına ulaştınız.' };
  }

  const name = sanitizeText(opts.name || '', 60);
  if (name.length < 3) return { ok: false, status: 400, error: 'Simultane adı en az 3 karakter olmalı.' };

  const { timeControl, timeKey } = normalizeTimeControl({
    initialMs: opts.timeControl?.initialMs ?? 300_000,
    incrementMs: opts.timeControl?.incrementMs ?? 5_000,
  });
  const hostExtraMinutes = Math.max(0, Math.min(60, Math.round(Number(opts.hostExtraMinutes ?? 10) || 0)));
  const maxBoards = Math.max(2, Math.min(16, Math.round(Number(opts.maxBoards ?? 8) || 8)));
  const hostColor: Color = opts.hostColor === 'b' ? 'b' : 'w';

  const simul: StoredSimul = {
    id: generateCode(8),
    name,
    description: sanitizeText(opts.description || '', 200) || undefined,
    hostUserId: caller.userId,
    hostHandle: caller.handle,
    hostTitle: caller.title,
    hostRating: caller.rating.rating,
    hostColor,
    hostExtraMinutes,
    timeControl,
    timeKey,
    clubId: opts.clubId ? sanitizeText(opts.clubId, 24) : undefined,
    status: 'upcoming',
    maxBoards,
    hostScore: 0,
    challengerScore: 0,
    createdAt: Date.now(),
    boards: [],
  };

  const list = await getSimulsList(host);
  list.unshift(simul);
  await saveSimulsList(host, list);
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });

  return { ok: true, status: 200, simul: toSimulDetail(simul, caller.userId) };
}

export async function joinSimul(
  host: SimulsHost,
  authToken: string,
  id: string
): Promise<{ ok: boolean; status: number; simul?: SimulDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const list = await getSimulsList(host);
  const s = list.find((x) => x.id === id);
  if (!s) return { ok: false, status: 404, error: 'Simultane bulunamadı.' };
  if (s.status !== 'upcoming') {
    return { ok: false, status: 400, error: 'Bu simultane artık yeni katılımcı kabul etmiyor.' };
  }
  if (s.hostUserId === caller.userId) {
    return { ok: false, status: 400, error: 'Kendi simultanene rakip olarak katılamazsın.' };
  }
  if (s.boards.some((b) => b.challengerUserId === caller.userId)) {
    return { ok: true, status: 200, simul: toSimulDetail(s, caller.userId) };
  }
  if (s.boards.length >= s.maxBoards) {
    return { ok: false, status: 400, error: 'Simultane masa kontenjanı doldu.' };
  }

  s.boards.push({
    id: crypto.randomUUID(),
    challengerUserId: caller.userId,
    challengerHandle: caller.handle,
    challengerTitle: caller.title,
    challengerRating: caller.rating.rating,
    hostColor: s.hostColor,
    status: 'waiting',
  });

  await saveSimulsList(host, list);
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });
  return { ok: true, status: 200, simul: toSimulDetail(s, caller.userId) };
}

export async function leaveSimul(
  host: SimulsHost,
  authToken: string,
  id: string
): Promise<{ ok: boolean; status: number; simul?: SimulDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const list = await getSimulsList(host);
  const s = list.find((x) => x.id === id);
  if (!s) return { ok: false, status: 404, error: 'Simultane bulunamadı.' };
  if (s.status !== 'upcoming') {
    return { ok: false, status: 400, error: 'Başlamış simultaneden ayrılınamaz.' };
  }

  s.boards = s.boards.filter((b) => b.challengerUserId !== caller.userId);
  await saveSimulsList(host, list);
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });
  return { ok: true, status: 200, simul: toSimulDetail(s, caller.userId) };
}

export async function startSimul(
  host: SimulsHost,
  authToken: string,
  id: string
): Promise<{ ok: boolean; status: number; simul?: SimulDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const list = await getSimulsList(host);
  const s = list.find((x) => x.id === id);
  if (!s) return { ok: false, status: 404, error: 'Simultane bulunamadı.' };
  if (s.hostUserId !== caller.userId && caller.role !== 'admin') {
    return { ok: false, status: 403, error: 'Bu simultaneyi yalnızca ev sahibi başlatabilir.' };
  }
  if (s.status !== 'upcoming') {
    return { ok: false, status: 400, error: 'Simultane zaten başlatılmış veya sonlanmış.' };
  }
  if (s.boards.length === 0) {
    return { ok: false, status: 400, error: 'Başlatmak için en az 1 rakip katılmalı.' };
  }

  const now = Date.now();
  const online = host.getOnlineMap();
  const hostClockMs = Math.min(7_200_000, s.timeControl.initialMs + s.hostExtraMinutes * 60_000);
  const chalClockMs = s.timeControl.initialMs;
  const clockOdds =
    hostClockMs !== chalClockMs
      ? s.hostColor === 'w'
        ? { w: hostClockMs, b: chalClockMs }
        : { w: chalClockMs, b: hostClockMs }
      : undefined;

  let startedAny = false;
  for (const board of s.boards) {
    let roomCode = '';
    const whiteUserId = s.hostColor === 'w' ? s.hostUserId : board.challengerUserId;
    const blackUserId = s.hostColor === 'b' ? s.hostUserId : board.challengerUserId;
    const hostUser = await host.getUser(s.hostUserId);
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateCode(6);
      const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(candidate));
      const res = await stub.initRoom({
        roomCode: candidate,
        timeControl: s.timeControl,
        clockOdds,
        colorPref: s.hostColor,
        isPublic: true,
        hostName: hostUser?.username || s.hostHandle,
        hostHandle: s.hostHandle,
        hostTitle: s.hostTitle,
        hostRating: s.hostRating,
        simulId: s.id,
        rated: false,
        expectedPlayers: { w: whiteUserId, b: blackUserId },
      });
      if (res.ok) {
        roomCode = candidate;
        break;
      }
    }
    if (!roomCode) continue;
    startedAny = true;
    board.roomCode = roomCode;
    board.status = 'playing';
    board.startedAt = now;

    host.broadcastToUsers(
      [board.challengerUserId],
      {
        type: 'simul_started',
        simulId: s.id,
        simulName: s.name,
        roomCode,
        timeControl: s.timeControl,
      },
      online
    );
    host.waitUntil(
      host.notifyUserPush(board.challengerUserId, {
        title: 'Simultane Başladı',
        body: `${s.name} — ${s.hostHandle} ile masanız hazır`,
        url: `/?room=${roomCode}`,
        tag: `simul-${roomCode}`,
      }).catch(() => {})
    );
  }

  if (!startedAny) {
    return { ok: false, status: 500, error: 'Simultane odaları oluşturulamadı.' };
  }

  s.status = 'running';
  s.startedAt = now;
  await saveSimulsList(host, list);
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });

  return { ok: true, status: 200, simul: toSimulDetail(s, caller.userId) };
}

export async function cancelSimul(
  host: SimulsHost,
  authToken: string,
  id: string
): Promise<{ ok: boolean; status: number; simul?: SimulDetail; error?: string }> {
  const auth = await host.requireUser(authToken);
  if (!auth.ok) return auth;
  const caller = auth.user;

  const list = await getSimulsList(host);
  const s = list.find((x) => x.id === id);
  if (!s) return { ok: false, status: 404, error: 'Simultane bulunamadı.' };
  if (s.hostUserId !== caller.userId && caller.role !== 'admin') {
    return { ok: false, status: 403, error: 'Bu simultaneyi iptal etme yetkiniz yok.' };
  }

  const now = Date.now();
  const anyFinished = s.boards.some((b) => b.status === 'finished');
  const activeRoomCodes: string[] = [];
  for (const board of s.boards) {
    if (board.status === 'playing') {
      board.status = 'finished';
      board.result = '*';
      board.finishedAt = now;
      if (board.roomCode) activeRoomCodes.push(board.roomCode);
    }
  }
  s.status = anyFinished ? 'finished' : 'cancelled';
  s.finishedAt = now;
  await saveSimulsList(host, list);
  if (activeRoomCodes.length > 0) {
    host.waitUntil(
      Promise.allSettled(
        activeRoomCodes.map((code) => {
          const stub = host.env.CHESS_ROOM.get(host.env.CHESS_ROOM.idFromName(code));
          return stub.forceAbortRoom(`Simultane (${s.name}) iptal edildi.`).catch(() => {});
        })
      )
    );
  }
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });
  return { ok: true, status: 200, simul: toSimulDetail(s, caller.userId) };
}

export async function applySimulGameResult(
  host: SimulsHost,
  simulId: string,
  record: CloudGameRecord
): Promise<void> {
  const list = await getSimulsList(host);
  const s = list.find((x) => x.id === simulId);
  if (!s) return;
  const board = s.boards.find((b) => b.roomCode === record.roomCode && b.status === 'playing');
  if (!board) return;

  board.status = 'finished';
  board.result = record.result;
  board.finishedAt = Date.now();

  if (record.result === '1/2-1/2') {
    s.hostScore += 0.5;
    s.challengerScore += 0.5;
  } else if (
    (record.result === '1-0' && board.hostColor === 'w') ||
    (record.result === '0-1' && board.hostColor === 'b')
  ) {
    s.hostScore += 1;
  } else if (record.result === '1-0' || record.result === '0-1') {
    s.challengerScore += 1;
  }

  if (s.status === 'running' && s.boards.every((b) => b.status === 'finished')) {
    s.status = 'finished';
    s.finishedAt = Date.now();
  }

  await saveSimulsList(host, list);
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });
}

export async function onSimulGameAborted(
  host: SimulsHost,
  simulId: string,
  roomCode: string
): Promise<void> {
  const list = await getSimulsList(host);
  const s = list.find((x) => x.id === simulId);
  if (!s) return;
  const board = s.boards.find((b) => b.roomCode === roomCode && b.status === 'playing');
  if (!board) return;

  board.status = 'finished';
  board.result = '*';
  board.finishedAt = Date.now();

  if (s.status === 'running' && s.boards.every((b) => b.status === 'finished')) {
    s.status = 'finished';
    s.finishedAt = Date.now();
  }

  await saveSimulsList(host, list);
  host.broadcastAll({ type: 'simuls_updated', simuls: list.map(toSimulSummary) });
}
