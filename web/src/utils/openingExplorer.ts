import type { BookFilters } from './practicalBook.ts';
import { cloudAnalysisEnabled } from './cloudEval.ts';
import { Chess } from 'chess.js';
import { loadOpeningsDict, normFen, type OpeningInfo } from '../hooks/useOpening.ts';
import { EXPLORER_PAT_KEY, loadLichessSession } from '../lichess/auth.ts';
import type { StoredGameRecord } from '../storage/idb.ts';

export type ExplorerSourceKind = 'masters' | 'lichess' | 'sample' | 'offline_eco' | 'my_games';

export interface ExplorerMoveItem {
  uci: string;
  san: string;
  white: number;
  draws: number;
  black: number;
  total: number;
  lineCount?: number;
  averageRating?: number;
  openingName?: string;
  source: ExplorerSourceKind;
}

export interface ExplorerResult {
  moves: ExplorerMoveItem[];
  source: ExplorerSourceKind;
  opening?: OpeningInfo | null;
  authRequired?: boolean;
  error?: string;
}

const ROOT_NORM_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export function getSavedExplorerToken(): string {
  try {
    if (typeof sessionStorage === 'undefined') return '';
    return sessionStorage.getItem(EXPLORER_PAT_KEY) || '';
  } catch {
    return '';
  }
}

export function saveExplorerToken(token: string): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    const clean = token.trim();
    if (clean) sessionStorage.setItem(EXPLORER_PAT_KEY, clean);
    else sessionStorage.removeItem(EXPLORER_PAT_KEY);
  } catch {
    // ignore
  }
}

export function resolveExplorerBearer(): string {
  return getSavedExplorerToken() || loadLichessSession()?.accessToken || '';
}

export function hasExplorerAuth(): boolean {
  return Boolean(resolveExplorerBearer());
}

const ecoCache = new Map<string, ExplorerResult>();

function copyEco(result: ExplorerResult): ExplorerResult {
  return {
    ...result,
    moves: result.moves.map(move => ({ ...move })),
    opening: result.opening ? { ...result.opening } : null,
  };
}

export async function queryOfflineEcoMoves(fen: string): Promise<ExplorerResult> {
  const cached = ecoCache.get(fen);
  if (cached) return copyEco(cached);
  const dict = await loadOpeningsDict();
  const currentOpening = dict[normFen(fen)] ?? null;
  const chess = new Chess();
  try {
    chess.load(fen);
  } catch {
    return { moves: [], source: 'offline_eco', opening: currentOpening };
  }

  const legal = chess.moves({ verbose: true });
  const moves: ExplorerMoveItem[] = [];

  for (const m of legal) {
    const info = dict[normFen(m.after)];
    if (info) {
      moves.push({
        uci: `${m.from}${m.to}${m.promotion ?? ''}`,
        san: m.san,
        white: 0,
        draws: 0,
        black: 0,
        total: 0,
        openingName: `${info.eco} ${info.name}`,
        source: 'offline_eco',
      });
    }
  }

  if (moves.length === 0 && normFen(fen) === ROOT_NORM_FEN) {
    const popularRoot: Array<{ san: string; label: string }> = [
      { san: 'e4', label: "B00 King's Pawn Opening" },
      { san: 'd4', label: "A40 Queen's Pawn Opening" },
      { san: 'Nf3', label: 'A06 Zukertort Opening' },
      { san: 'c4', label: 'A10 English Opening' },
    ];
    for (const r of popularRoot) {
      const hit = legal.find((m) => m.san === r.san);
      if (hit) {
        moves.push({
          uci: `${hit.from}${hit.to}${hit.promotion ?? ''}`,
          san: hit.san,
          white: 0,
          draws: 0,
          black: 0,
          total: 0,
          openingName: r.label,
          source: 'offline_eco',
        });
      }
    }
  }

  const result: ExplorerResult = {
    moves: moves.sort((a,b) => {
      const priority = ['e4','d4','Nf3','c4','e5','c5','Nf6','d5'];
      return (priority.indexOf(a.san) + 1 || 99) - (priority.indexOf(b.san) + 1 || 99);
    }),
    source: 'offline_eco',
    opening: currentOpening,
  };
  if (ecoCache.size >= 128) ecoCache.delete(ecoCache.keys().next().value!);
  ecoCache.set(fen, result);
  return copyEco(result);
}

const remoteCache = new Map<string, { expires: number; result: ExplorerResult }>();
let cooldown = 0;

export function explorerUrl(fen: string, db: 'masters'|'lichess', filters?: BookFilters) {
  const params = new URLSearchParams({ fen, topGames:'0', moves:'20' });
  if (db === 'lichess' && filters) {
    if (filters.rating) params.set('ratings', String(filters.rating));
    if (filters.speed) params.set('speeds', filters.speed);
  }
  return 'https://explorer.lichess.ovh/' + db + '?' + params;
}

export async function queryLichessExplorer(
  fen: string,
  db: 'masters' | 'lichess',
  signal?: AbortSignal,
  filters?: BookFilters
): Promise<ExplorerResult> {
  if (!cloudAnalysisEnabled()) return queryOfflineEcoMoves(fen);
  const bearer = resolveExplorerBearer();
  if (!bearer) {
    return {
      moves: [],
      source: db,
      authRequired: true,
    };
  }
  const url = explorerUrl(normFen(fen) + ' 0 1', db, filters);
  const hit = remoteCache.get(url);
  if (hit && hit.expires > Date.now()) return copyEco(hit.result);
  if (cooldown > Date.now()) return { source: db, moves: [], error: 'HTTP 429' };

  try {
    const res = await fetch(url, {
      redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${bearer}`,
      },
    });
    if (res.status === 401 || res.status === 403) {
      return {
        moves: [],
        source: db,
        authRequired: true,
      };
    }
    if (!res.ok) {
      if (res.status === 429) cooldown = Date.now() + 60000;
      return {
        moves: [],
        source: db,
        error: `HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as {
      opening?: OpeningInfo | null;
      moves?: Array<{
        uci: string;
        san: string;
        white: number;
        draws: number;
        black: number;
        averageRating?: number;
        opening?: OpeningInfo;
      }>;
    };
    const legal = new Map(new Chess(fen).moves({ verbose: true }).map(m => [m.san, m.lan]));
    const moves: ExplorerMoveItem[] = (data.moves ?? []).filter(m =>
      legal.has(m.san) && [m.white, m.draws, m.black].every(n => Number.isSafeInteger(n) && n >= 0)
      && m.white + m.draws + m.black > 0
    ).map((m) => ({
      uci: legal.get(m.san)!,
      san: m.san,
      white: m.white,
      draws: m.draws,
      black: m.black,
      total: m.white + m.draws + m.black,
      averageRating: m.averageRating,
      openingName: m.opening ? `${m.opening.eco} ${m.opening.name}` : undefined,
      source: db,
    }));
    const result = { moves, source: db, opening: data.opening ?? null };
    if (remoteCache.size >= 180) remoteCache.delete(remoteCache.keys().next().value!);
    remoteCache.set(url, { expires: Date.now() + 900000, result });
    return copyEco(result);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { moves: [], source: db };
    }
    return { moves: [], source: db, error: 'network_error' };
  }
}

interface OpeningPly {
  fen: string;
  normFen: string;
  uci: string;
  san: string;
  color: 'w' | 'b';
}

const myGamesPathCache = new Map<string, OpeningPly[]>();

export function extractOpeningPlies(g: StoredGameRecord): OpeningPly[] {
  if (!g.pgn) return [];
  const key = (g.initialFen || '') + '|' + g.pgn;
  const cached = myGamesPathCache.get(key);
  if (cached) return cached;

  const list: OpeningPly[] = [];
  try {
    const chess = new Chess();
    chess.loadPgn(g.pgn);
    const history = chess.history({ verbose: true }).slice(0, 24);
    // Only replay if the saved setup overrides the PGN starting position.
    const replay = g.initialFen && g.initialFen !== history[0]?.before
      ? new Chess(g.initialFen) : null;
    for (const h of history) {
      list.push({
        fen: replay?.fen() ?? h.before,
        normFen: normFen(replay?.fen() ?? h.before),
        uci: h.lan,
        san: h.san,
        color: h.color,
      });
      replay?.move(h);
    }
  } catch {
    list.length = 0;
  }
  if (myGamesPathCache.size >= 256) myGamesPathCache.delete(myGamesPathCache.keys().next().value!);
  myGamesPathCache.set(key, list);
  return list;
}

type ColorFilter = 'w' | 'b' | 'both';
type MoveCounts = Pick<ExplorerMoveItem, 'uci' | 'san' | 'white' | 'draws' | 'black'>;
type GameSnapshot = Pick<StoredGameRecord, 'pgn' | 'initialFen' | 'userColor' | 'result'>;

// One index per live collection. Snapshot only fields affecting the counts so
// edits are visible even when a caller mutates records in place.
const indexes = new WeakMap<StoredGameRecord[], {
  filter: ColorFilter;
  snapshot: GameSnapshot[];
  positions: Map<string, Map<string, MoveCounts>>;
}>();

function gamePositions(games: StoredGameRecord[], colorFilter: ColorFilter) {
  const cached = indexes.get(games);
  if (cached?.filter === colorFilter && cached.snapshot.length === Math.min(games.length, 200)
    && cached.snapshot.every((old, i) => {
      const game = games[i];
      return old.pgn === game.pgn && old.initialFen === game.initialFen
        && old.userColor === game.userColor && old.result === game.result;
    })) return cached.positions;

  const positions = new Map<string, Map<string, MoveCounts>>();
  const snapshot: GameSnapshot[] = [];
  for (const g of games.slice(0, 200)) {
    const { pgn, initialFen, userColor, result } = g;
    snapshot.push({ pgn, initialFen, userColor, result });
    if (!['1-0','0-1','1/2-1/2'].includes(result)) continue;
    if (colorFilter !== 'both' && g.userColor !== colorFilter) continue;
    const seen = new Set<string>();
    const plies = extractOpeningPlies(g);
    for (const step of plies) {
      // Count the first visit to a position once per game, including the opponent's replies.
      if (seen.has(step.normFen)) continue;
      seen.add(step.normFen);
      let agg = positions.get(step.normFen);
      if (!agg) {
        agg = new Map();
        positions.set(step.normFen, agg);
      }
      const cur = agg.get(step.uci) ?? {
        uci: step.uci,
        san: step.san,
        white: 0,
        draws: 0,
        black: 0,
      };
      if (g.result === '1-0') cur.white += 1;
      else if (g.result === '0-1') cur.black += 1;
      else cur.draws += 1;
      agg.set(step.uci, cur);
    }
  }

  indexes.set(games, { filter: colorFilter, snapshot, positions });
  return positions;
}

export function queryMyGamesExplorer(
  fen: string,
  games: StoredGameRecord[],
  colorFilter: ColorFilter = 'both'
): ExplorerResult {
  const agg = gamePositions(games, colorFilter).get(normFen(fen));
  if (!agg) return { moves: [], source: 'my_games' };
  const moves: ExplorerMoveItem[] = Array.from(agg.values())
    .map((m) => ({
      ...m,
      total: m.white + m.draws + m.black,
      source: 'my_games' as const,
    }))
    .sort((a, b) => b.total - a.total);

  return { moves, source: 'my_games' };
}
