import { cloudAnalysisEnabled } from './cloudEval.ts';
import { Chess } from 'chess.js';
import { loadOpeningsDict, normFen, type OpeningInfo } from '../hooks/useOpening.ts';
import { EXPLORER_PAT_KEY, loadLichessSession } from '../lichess/auth.ts';
import type { StoredGameRecord } from '../storage/idb.ts';

export type ExplorerSourceKind = 'masters' | 'lichess' | 'offline_eco' | 'my_games';

export interface ExplorerMoveItem {
  uci: string;
  san: string;
  white: number;
  draws: number;
  black: number;
  total: number;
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

export async function queryOfflineEcoMoves(fen: string): Promise<ExplorerResult> {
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
    chess.move(m);
    const info = dict[normFen(chess.fen())];
    chess.undo();
    if (info) {
      moves.push({
        uci: `${m.from}${m.to}${m.promotion ?? ''}`,
        san: m.san,
        white: 1,
        draws: 1,
        black: 1,
        total: 1,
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
          white: 42,
          draws: 30,
          black: 28,
          total: 100,
          openingName: r.label,
          source: 'offline_eco',
        });
      }
    }
  }

  return {
    moves: moves.slice(0, 12),
    source: 'offline_eco',
    opening: currentOpening,
  };
}

export async function queryLichessExplorer(
  fen: string,
  db: 'masters' | 'lichess',
  signal?: AbortSignal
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
  const url = `https://explorer.lichess.ovh/${db}?fen=${encodeURIComponent(fen)}&topGames=0&moves=10`;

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
    const moves: ExplorerMoveItem[] = (data.moves ?? []).map((m) => ({
      uci: m.uci,
      san: m.san,
      white: m.white,
      draws: m.draws,
      black: m.black,
      total: m.white + m.draws + m.black,
      averageRating: m.averageRating,
      openingName: m.opening ? `${m.opening.eco} ${m.opening.name}` : undefined,
      source: db,
    }));
    return {
      moves,
      source: db,
      opening: data.opening ?? null,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { moves: [], source: db };
    }
    return { moves: [], source: db, error: 'network_error' };
  }
}

const myGamesPathCache = new Map<
  string,
  Array<{ normFen: string; uci: string; san: string; color: 'w' | 'b'; result: string }>
>();

function extractOpeningPlies(g: StoredGameRecord) {
  const key = `${g.id}|${g.pgn.length}`;
  const cached = myGamesPathCache.get(key);
  if (cached) return cached;

  const list: Array<{
    normFen: string;
    uci: string;
    san: string;
    color: 'w' | 'b';
    result: string;
  }> = [];
  if (!g.pgn) {
    myGamesPathCache.set(key, list);
    return list;
  }

  const c = new Chess();
  try {
    c.loadPgn(g.pgn);
  } catch {
    myGamesPathCache.set(key, list);
    return list;
  }

  const startFen = g.initialFen || c.getHeaders().FEN;
  const replay = startFen ? new Chess(startFen) : new Chess();
  const hist = c.history({ verbose: true }).slice(0, 24);
  for (const h of hist) {
    const nFen = normFen(replay.fen());
    list.push({
      normFen: nFen,
      uci: `${h.from}${h.to}${h.promotion ?? ''}`,
      san: h.san,
      color: h.color,
      result: g.result,
    });
    replay.move(h);
  }

  myGamesPathCache.set(key, list);
  return list;
}

export function queryMyGamesExplorer(
  fen: string,
  games: StoredGameRecord[],
  colorFilter: 'w' | 'b' | 'both' = 'both'
): ExplorerResult {
  const targetNorm = normFen(fen);
  const agg = new Map<
    string,
    { uci: string; san: string; white: number; draws: number; black: number }
  >();

  for (const g of games.slice(0, 200)) {
    if (colorFilter !== 'both' && g.userColor && g.userColor !== colorFilter) continue;
    const plies = extractOpeningPlies(g);
    for (const step of plies) {
      if (step.normFen !== targetNorm) continue;
      if (colorFilter !== 'both' && step.color !== colorFilter) continue;
      const cur = agg.get(step.uci) ?? {
        uci: step.uci,
        san: step.san,
        white: 0,
        draws: 0,
        black: 0,
      };
      if (step.result === '1-0') cur.white += 1;
      else if (step.result === '0-1') cur.black += 1;
      else cur.draws += 1;
      agg.set(step.uci, cur);
    }
  }

  const moves: ExplorerMoveItem[] = Array.from(agg.values())
    .map((m) => ({
      ...m,
      total: m.white + m.draws + m.black,
      source: 'my_games' as const,
    }))
    .sort((a, b) => b.total - a.total);

  return { moves, source: 'my_games' };
}
