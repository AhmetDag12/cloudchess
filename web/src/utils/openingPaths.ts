import { Chess } from 'chess.js';
import type { StoredGameRecord } from '../storage/idb.ts';
import { normFen } from './pgnParser.ts';

export type OpeningGame = Pick<StoredGameRecord, 'pgn' | 'initialFen'>;
interface OpeningPly {
  fen: string;
  normFen: string;
  uci: string;
  san: string;
  color: 'w' | 'b';
}

export interface OpeningPath {
  moves: OpeningPly[];
  sampleLine: string;
}

// The report, coverage, drill and explorer all use the same validated replay.
export function parseOpeningPath(g: OpeningGame): OpeningPath {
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
    const sampleLine = g.initialFen || chess.getHeaders().FEN
      ? '' : list.slice(0, 8).map(move => move.san).join(' ');
    return { moves: list, sampleLine };
  } catch {
    return { moves: [], sampleLine: '' };
  }
}

const cache = new Map<string, OpeningPath>();
function keyFor(g: OpeningGame) {
  return (g.initialFen || '') + '|' + g.pgn;
}

function remember(key: string, path: OpeningPath) {
  cache.delete(key);
  if (cache.size >= 256) cache.delete(cache.keys().next().value!);
  cache.set(key, path);
}

export function openingPath(game: OpeningGame): OpeningPath {
  const key = keyFor(game);
  const cached = cache.get(key);
  if (cached) return cached;
  const path = parseOpeningPath(game);
  remember(key, path);
  return path;
}

export function extractOpeningPlies(game: OpeningGame) {
  return openingPath(game).moves;
}

// Keep the active snapshot hot even when it overlaps a previous library.
export function missingOpeningPaths(games: StoredGameRecord[]) {
  const missing = new Map<string, OpeningGame>();
  for (const game of games) {
    if (!game.pgn || !['1-0', '0-1', '1/2-1/2'].includes(game.result)) continue;
    const key = keyFor(game);
    const cached = cache.get(key);
    if (cached) remember(key, cached);
    else missing.set(key, { initialFen: game.initialFen, pgn: game.pgn });
  }
  return [...missing.values()];
}

export function rememberOpeningPaths(games: OpeningGame[], paths: OpeningPath[]) {
  games.forEach((game, i) => remember(keyFor(game), paths[i]));
}
