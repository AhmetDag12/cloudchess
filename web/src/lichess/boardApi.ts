import { LICHESS_HOST } from './auth.ts';

export class LichessApiError extends Error {
  readonly status: number;

  readonly retryAfterMs: number;

  constructor(message: string, status: number, retryAfter?: string | null) {
    super(message);
    this.name = 'LichessApiError';
    this.status = status;
    const seconds = Number(retryAfter);
    const wait = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter || '') - Date.now();
    this.retryAfterMs = Math.min(86400000, Math.max(status === 429 ? 60000 : 0, wait || 0));
  }
}

export interface LichessPlayerInfo {
  id?: string;
  name?: string;
  title?: string;
  rating?: number;
  provisional?: boolean;
  aiLevel?: number;
}

export interface LichessNowPlaying {
  fullId: string;
  gameId: string;
  fen: string;
  color: 'white' | 'black';
  lastMove?: string;
  variant: { key: string; name: string };
  speed: string;
  perf: string;
  rated: boolean;
  opponent: {
    id?: string;
    username: string;
    rating?: number;
    ai?: number;
  };
  isMyTurn: boolean;
  secondsLeft?: number;
}

export interface LichessChallengeInfo {
  id: string;
  url: string;
  status: string;
  challenger: {
    id: string;
    name: string;
    rating?: number;
    title?: string;
    provisional?: boolean;
  };
  destUser?: {
    id: string;
    name: string;
    rating?: number;
    title?: string;
  };
  variant: { key: string; name: string };
  rated: boolean;
  speed: string;
  timeControl: {
    type: string;
    limit?: number;
    increment?: number;
    daysPerTurn?: number;
  };
  color: 'white' | 'black' | 'random';
  finalColor?: 'white' | 'black';
}

export type LichessEvent =
  | { type: 'gameStart'; game: { id: string; gameId?: string; fullId?: string } }
  | { type: 'gameFinish'; game: { id: string; gameId?: string; fullId?: string } }
  | { type: 'challenge'; challenge: LichessChallengeInfo }
  | { type: 'challengeCanceled'; challenge: LichessChallengeInfo }
  | { type: 'challengeDeclined'; challenge: LichessChallengeInfo };

export interface LichessGameState {
  type: 'gameState';
  moves: string;
  wtime: number;
  btime: number;
  winc: number;
  binc: number;
  status: string;
  winner?: 'white' | 'black';
  wdraw?: boolean;
  bdraw?: boolean;
  wtakeback?: boolean;
  btakeback?: boolean;
}

export interface LichessGameFull {
  type: 'gameFull';
  id: string;
  variant: { key: string; name: string };
  clock?: { initial: number; increment: number };
  daysPerTurn?: number;
  speed: string;
  rated: boolean;
  createdAt: number;
  white: LichessPlayerInfo;
  black: LichessPlayerInfo;
  initialFen: string;
  state: LichessGameState;
}

export interface LichessChatLine {
  type: 'chatLine';
  username: string;
  text: string;
  room: 'player' | 'spectator';
}

export interface LichessOpponentGone {
  type: 'opponentGone';
  gone: boolean;
  claimWinInSeconds?: number;
}

export type LichessGameStreamEvent =
  | LichessGameFull
  | LichessGameState
  | LichessChatLine
  | LichessOpponentGone;

export interface LichessRecentGame {
  id: string;
  rated: boolean;
  variant: string;
  speed: string;
  createdAt: number;
  lastMoveAt?: number;
  status: string;
  winner?: 'white' | 'black';
  players: {
    white: { user?: { name: string; id: string; title?: string }; rating?: number; aiLevel?: number };
    black: { user?: { name: string; id: string; title?: string }; rating?: number; aiLevel?: number };
  };
  opening?: { eco?: string; name?: string };
  moves?: string;
  pgn?: string;
  initialFen?: string;
}

async function parseLichessError(res: Response): Promise<string> {
  const text = await res.text().catch(() => '');
  if (!text) return `Lichess API error (${res.status})`;
  try {
    const json = JSON.parse(text) as { error?: string; message?: string };
    if (json.error) return json.error;
    if (json.message) return json.message;
  } catch {
    // text isn't JSON
  }
  return text.slice(0, 180);
}

const privateRequest = {
  redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
} as const;

async function lichessJson<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');

  const res = await fetch(`${LICHESS_HOST}${path}`, {
    ...init, ...privateRequest, headers,
    signal: init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    throw new LichessApiError(await parseLichessError(res), res.status, res.headers.get('Retry-After'));
  }
  if (res.status === 204) return {} as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export async function streamNdjson<T>(
  url: string,
  accessToken: string,
  onEvent: (event: T) => void,
  signal: AbortSignal,
  onOpen?: () => void
): Promise<void> {
  const target = new URL(url);
  if (target.origin !== LICHESS_HOST || !target.pathname.startsWith('/api/')) {
    throw new Error('Invalid Lichess API destination');
  }
  const controller = new AbortController();
  const combined = AbortSignal.any([signal, controller.signal]);
  const resetIdle = () => setTimeout(() => controller.abort(), 45000);
  let timer = resetIdle();
  try {
    const res = await fetch(target, {
      ...privateRequest, signal: combined,
      headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/x-ndjson' },
    });
    if (!res.ok) {
      throw new LichessApiError(await parseLichessError(res), res.status, res.headers.get('Retry-After'));
    }
    if (!res.body) throw new Error('Empty Lichess stream');
    combined.throwIfAborted();
    onOpen?.();
    await readNdjson(res.body, onEvent, combined, () => {
      clearTimeout(timer);
      timer = resetIdle();
    });
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

export async function readNdjson<T>(
  body: ReadableStream<Uint8Array>, onEvent: (event: T) => void, signal: AbortSignal, onData?: () => void
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const maxLine = 512 * 1024;
  function flush(raw: string) {
    if (raw.length > maxLine) throw new Error('Lichess stream record too large');
    if (!raw.trim()) return;
    let parsed: T;
    try { parsed = JSON.parse(raw); } catch { return; }
    if (parsed && typeof parsed === 'object') onEvent(parsed);
  }
  try {
    for (;;) {
      signal.throwIfAborted();
      const { value, done } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      onData?.();
      buffer += decoder.decode(value, { stream: true });
      let start = 0;
      for (let nl = buffer.indexOf('\n'); nl !== -1; nl = buffer.indexOf('\n', start)) {
        signal.throwIfAborted();
        flush(buffer.slice(start, nl));
        start = nl + 1;
      }
      buffer = buffer.slice(start);
      if (buffer.length > maxLine) throw new Error('Lichess stream record too large');
    }
    flush(buffer + decoder.decode());
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function fetchNowPlaying(
  accessToken: string,
  signal?: AbortSignal
): Promise<LichessNowPlaying[]> {
  const data = await lichessJson<{ nowPlaying?: LichessNowPlaying[] }>(
    '/api/account/playing?nb=20',
    accessToken,
    { signal }
  );
  return Array.isArray(data.nowPlaying) ? data.nowPlaying : [];
}

export function streamLichessEvents(
  accessToken: string,
  onEvent: (event: LichessEvent) => void,
  signal: AbortSignal,
  onOpen?: () => void
): Promise<void> {
  return streamNdjson<LichessEvent>(
    `${LICHESS_HOST}/api/stream/event`,
    accessToken,
    onEvent,
    signal, onOpen
  );
}

export function streamLichessGame(
  accessToken: string,
  gameId: string,
  onEvent: (event: LichessGameStreamEvent) => void,
  signal: AbortSignal,
  onOpen?: () => void
): Promise<void> {
  return streamNdjson<LichessGameStreamEvent>(
    `${LICHESS_HOST}/api/board/game/stream/${encodeURIComponent(gameId)}`,
    accessToken,
    onEvent,
    signal, onOpen
  );
}

export interface LichessSeekParams {
  time?: number; // minutes (>= 10 for Board API random pool)
  increment?: number; // seconds
  days?: 1 | 2 | 3 | 5 | 7 | 10 | 14;
  rated: boolean;
  variant: 'standard' | 'chess960';
  color: 'random' | 'white' | 'black';
}

export async function createLichessSeek(
  accessToken: string,
  params: LichessSeekParams,
  signal: AbortSignal
): Promise<void> {
  const form = new URLSearchParams();
  form.set('rated', String(params.rated));
  form.set('variant', params.variant);
  form.set('color', params.color);
  if (params.days) {
    form.set('days', String(params.days));
  } else {
    form.set('time', String(params.time ?? 10));
    form.set('increment', String(params.increment ?? 0));
  }

  const res = await fetch(`${LICHESS_HOST}/api/board/seek`, {
    ...privateRequest,
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
    signal,
  });

  if (!res.ok) {
    throw new LichessApiError(await parseLichessError(res), res.status, res.headers.get('Retry-After'));
  }

  // Real-time seek keeps the HTTP stream open until matched or canceled.
  if (!res.body) return;
  const reader = res.body.getReader();
  try {
    while (true) {
      const { done } = await reader.read();
      if (done) break;
    }
  } finally {
    reader.releaseLock();
  }
}

export interface LichessChallengeUserParams {
  clockLimitSec?: number;
  clockIncrementSec?: number;
  days?: number;
  rated: boolean;
  variant: 'standard' | 'chess960';
  color: 'random' | 'white' | 'black';
}

export async function challengeLichessUser(
  accessToken: string,
  username: string,
  params: LichessChallengeUserParams
): Promise<LichessChallengeInfo> {
  const form = new URLSearchParams();
  form.set('rated', String(params.rated));
  form.set('variant', params.variant);
  form.set('color', params.color);
  if (params.days) {
    form.set('days', String(params.days));
  } else {
    form.set('clock.limit', String(params.clockLimitSec ?? 300));
    form.set('clock.increment', String(params.clockIncrementSec ?? 3));
  }

  return lichessJson<LichessChallengeInfo>(
    `/api/challenge/${encodeURIComponent(username.trim())}`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    }
  );
}

export interface LichessChallengeAiParams {
  level: number;
  clockLimitSec?: number;
  clockIncrementSec?: number;
  days?: number;
  variant: 'standard' | 'chess960';
  color: 'random' | 'white' | 'black';
}

export async function challengeLichessAi(
  accessToken: string,
  params: LichessChallengeAiParams
): Promise<{ id: string }> {
  const form = new URLSearchParams();
  form.set('level', String(params.level));
  form.set('variant', params.variant);
  form.set('color', params.color);
  if (params.days) {
    form.set('days', String(params.days));
  } else if (typeof params.clockLimitSec === 'number') {
    form.set('clock.limit', String(params.clockLimitSec));
    form.set('clock.increment', String(params.clockIncrementSec ?? 0));
  }

  return lichessJson<{ id: string }>('/api/challenge/ai', accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
}

export function acceptLichessChallenge(accessToken: string, challengeId: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/challenge/${encodeURIComponent(challengeId)}/accept`,
    accessToken,
    { method: 'POST' }
  );
}

export function declineLichessChallenge(accessToken: string, challengeId: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/challenge/${encodeURIComponent(challengeId)}/decline`,
    accessToken,
    { method: 'POST' }
  );
}

export function cancelLichessChallenge(accessToken: string, challengeId: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/challenge/${encodeURIComponent(challengeId)}/cancel`,
    accessToken,
    { method: 'POST' }
  );
}

export function sendLichessMove(accessToken: string, gameId: string, uci: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/move/${encodeURIComponent(uci)}`,
    accessToken,
    { method: 'POST' }
  );
}

export function abortLichessGame(accessToken: string, gameId: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/abort`,
    accessToken,
    { method: 'POST' }
  );
}

export function resignLichessGame(accessToken: string, gameId: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/resign`,
    accessToken,
    { method: 'POST' }
  );
}

export function respondLichessDraw(accessToken: string, gameId: string, accept: boolean) {
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/draw/${accept ? 'yes' : 'no'}`,
    accessToken,
    { method: 'POST' }
  );
}

export function respondLichessTakeback(accessToken: string, gameId: string, accept: boolean) {
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/takeback/${accept ? 'yes' : 'no'}`,
    accessToken,
    { method: 'POST' }
  );
}

export function claimLichessVictory(accessToken: string, gameId: string) {
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/claim-victory`,
    accessToken,
    { method: 'POST' }
  );
}

export function sendLichessChat(accessToken: string, gameId: string, text: string) {
  const form = new URLSearchParams();
  form.set('room', 'player');
  form.set('text', text.trim());
  return lichessJson<{ ok?: boolean }>(
    `/api/board/game/${encodeURIComponent(gameId)}/chat`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    }
  );
}

export async function fetchRecentLichessGames(
  accessToken: string,
  username: string,
  max = 10,
  signal?: AbortSignal
): Promise<LichessRecentGame[]> {
  const games: LichessRecentGame[] = [];
  const timeout = AbortSignal.timeout(20000);
  await streamNdjson<LichessRecentGame>(
    `${LICHESS_HOST}/api/games/user/${encodeURIComponent(username)}?max=${max}&pgnInJson=true&opening=true&clocks=false&evals=false`,
    accessToken,
    g => { if (g.id && games.length < max) games.push(g); },
    signal ? AbortSignal.any([signal, timeout]) : timeout
  );
  return games;
}
