import { Chess } from 'chess.js';
import type { StoredGameRecord } from '../storage/idb.ts';
import { classifyPawnStructure, type PawnStructureInfo } from './chessbaseAnalysis.ts';
import { normFen } from './pgnParser.ts';

export type DbEndgameFilter = 'all' | 'rook' | 'pawn' | 'minor' | 'queen' | 'opp_bishops';
export type DbThemeFilter = 'all' | 'opposite_castling' | 'passed_pawn' | 'queen_sacrifice' | 'miniature';
export type DbPawnStructureFilter = 'all' | PawnStructureInfo['id'];

export interface GameDatabaseQuery {
  positionFen?: string;
  pawnStructure?: DbPawnStructureFilter;
  endgame?: DbEndgameFilter;
  theme?: DbThemeFilter;
}

export interface GameDbFeatures {
  normFens: Set<string>;
  structures: Set<PawnStructureInfo['id']>;
  endgames: Set<Exclude<DbEndgameFilter, 'all'>>;
  themes: Set<Exclude<DbThemeFilter, 'all'>>;
}

const featureCache = new Map<string, GameDbFeatures>();

function detectEndgameCategories(fen: string): Exclude<DbEndgameFilter, 'all'>[] {
  const board = fen.split(' ')[0] || '';
  let wQ = 0, bQ = 0, wR = 0, bR = 0, wB = 0, bB = 0, wN = 0, bN = 0, wP = 0, bP = 0;
  const wBishopColors = new Set<number>();
  const bBishopColors = new Set<number>();

  const rows = board.split('/');
  for (let r = 0; r < rows.length; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += Number(ch);
        continue;
      }
      const sqColor = (r + f) % 2;
      if (ch === 'Q') wQ++;
      else if (ch === 'q') bQ++;
      else if (ch === 'R') wR++;
      else if (ch === 'r') bR++;
      else if (ch === 'B') { wB++; wBishopColors.add(sqColor); }
      else if (ch === 'b') { bB++; bBishopColors.add(sqColor); }
      else if (ch === 'N') wN++;
      else if (ch === 'n') bN++;
      else if (ch === 'P') wP++;
      else if (ch === 'p') bP++;
      f++;
    }
  }

  const nonPawnPieces = wQ + bQ + wR + bR + wB + bB + wN + bN;
  const out: Exclude<DbEndgameFilter, 'all'>[] = [];
  if (nonPawnPieces === 0 && (wP > 0 || bP > 0)) {
    out.push('pawn');
    return out;
  }
  if (wQ + bQ === 0 && wB + bB + wN + bN === 0 && wR + bR >= 1 && wR + bR <= 4) {
    out.push('rook');
  }
  if (wQ + bQ === 0 && wR + bR === 0 && wB + bB + wN + bN >= 1 && wB + bB + wN + bN <= 4) {
    out.push('minor');
  }
  if (wR + bR + wB + bB + wN + bN === 0 && wQ + bQ >= 1 && wQ + bQ <= 2) {
    out.push('queen');
  }
  if (
    wQ + bQ === 0 &&
    wR + bR === 0 &&
    wN + bN === 0 &&
    wB === 1 &&
    bB === 1 &&
    wBishopColors.size === 1 &&
    bBishopColors.size === 1 &&
    [...wBishopColors][0] !== [...bBishopColors][0]
  ) {
    out.push('opp_bishops');
  }
  return out;
}

function hasPassedPawn(fen: string): boolean {
  const board = fen.split(' ')[0] || '';
  const rows = board.split('/');
  if (rows.length !== 8) return false;
  const wPawns: Array<{ f: number; r: number }> = [];
  const bPawns: Array<{ f: number; r: number }> = [];

  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += Number(ch);
      } else {
        if (ch === 'P') wPawns.push({ f, r });
        else if (ch === 'p') bPawns.push({ f, r });
        f++;
      }
    }
  }

  for (const wp of wPawns) {
    if (wp.r <= 3 && !bPawns.some((bp) => Math.abs(bp.f - wp.f) <= 1 && bp.r < wp.r)) {
      return true;
    }
  }
  for (const bp of bPawns) {
    if (bp.r >= 4 && !wPawns.some((wp) => Math.abs(wp.f - bp.f) <= 1 && wp.r > bp.r)) {
      return true;
    }
  }
  return false;
}

function countQueens(fen: string): { w: number; b: number } {
  const board = fen.split(' ')[0] || '';
  let w = 0;
  let b = 0;
  for (const ch of board) {
    if (ch === 'Q') w++;
    else if (ch === 'q') b++;
  }
  return { w, b };
}

export function extractGameDbFeatures(game: StoredGameRecord): GameDbFeatures {
  const cacheKey = `${game.id}|${game.pgn.length}|${game.initialFen ?? ''}`;
  const hit = featureCache.get(cacheKey);
  if (hit) return hit;

  const normFens = new Set<string>();
  const structures = new Set<PawnStructureInfo['id']>();
  const endgames = new Set<Exclude<DbEndgameFilter, 'all'>>();
  const themes = new Set<Exclude<DbThemeFilter, 'all'>>();

  const chess = game.initialFen ? new Chess(game.initialFen) : new Chess();
  normFens.add(normFen(chess.fen()));
  if (game.initialFen) {
    for (const eg of detectEndgameCategories(chess.fen())) endgames.add(eg);
  }

  try {
    if (game.pgn.trim()) {
      const pgnText =
        game.initialFen && !/\[FEN\s+"/i.test(game.pgn)
          ? `[SetUp "1"]\n[FEN "${game.initialFen}"]\n\n${game.pgn}`
          : game.pgn;
      chess.loadPgn(pgnText);
    }
  } catch {
    const empty = { normFens, structures, endgames, themes };
    featureCache.set(cacheKey, empty);
    return empty;
  }

  const verbose = chess.history({ verbose: true });
  if (verbose.length > 0 && verbose.length <= 40 && (game.result === '1-0' || game.result === '0-1')) {
    themes.add('miniature');
  }

  let wCastled: 'k' | 'q' | null = null;
  let bCastled: 'k' | 'q' | null = null;
  let queenImbalanceStreak = 0;

  for (let i = 0; i < verbose.length; i++) {
    const mv = verbose[i];
    const ply = i + 1;
    normFens.add(normFen(mv.after));

    if (mv.san === 'O-O') {
      if (mv.color === 'w') wCastled = 'k';
      else bCastled = 'k';
    } else if (mv.san === 'O-O-O') {
      if (mv.color === 'w') wCastled = 'q';
      else bCastled = 'q';
    }

    // Sample pawn structures in opening/middlegame (plies 10..44, every 4 plies)
    if (ply >= 10 && ply <= 44 && ply % 4 === 0) {
      const s = classifyPawnStructure(mv.after);
      if (s) structures.add(s.id);
    }

    // Check queen sacrifice / imbalance persisting >= 4 plies
    const q = countQueens(mv.after);
    if ((q.w === 0 && q.b === 1) || (q.w === 1 && q.b === 0)) {
      queenImbalanceStreak++;
      if (queenImbalanceStreak >= 4 && ply <= 60) {
        themes.add('queen_sacrifice');
      }
    } else {
      queenImbalanceStreak = 0;
    }

    // Check endgame & passed pawn starting from move 15+ or on the final position
    if ((ply >= 30 && ply % 6 === 0) || i === verbose.length - 1) {
      for (const eg of detectEndgameCategories(mv.after)) {
        endgames.add(eg);
      }
      if (!themes.has('passed_pawn') && hasPassedPawn(mv.after)) {
        themes.add('passed_pawn');
      }
    }
  }

  if (wCastled && bCastled && wCastled !== bCastled) {
    themes.add('opposite_castling');
  }

  const features: GameDbFeatures = { normFens, structures, endgames, themes };
  if (featureCache.size >= 400) {
    const firstKey = featureCache.keys().next().value;
    if (firstKey) featureCache.delete(firstKey);
  }
  featureCache.set(cacheKey, features);
  return features;
}

export function hasActiveDbQuery(q: GameDatabaseQuery): boolean {
  return Boolean(
    (q.positionFen && q.positionFen.trim().length > 0) ||
      (q.pawnStructure && q.pawnStructure !== 'all') ||
      (q.endgame && q.endgame !== 'all') ||
      (q.theme && q.theme !== 'all')
  );
}

/**
 * Searches a local game library by exact board position (4-field FEN),
 * pawn structure, endgame type, or strategic theme.
 */
export function searchGameDatabase(
  games: StoredGameRecord[],
  query: GameDatabaseQuery
): StoredGameRecord[] {
  if (!hasActiveDbQuery(query)) return games;
  const targetNorm = query.positionFen?.trim() ? normFen(query.positionFen.trim()) : null;

  return games.filter((g) => {
    const f = extractGameDbFeatures(g);
    if (targetNorm && !f.normFens.has(targetNorm)) return false;
    if (query.pawnStructure && query.pawnStructure !== 'all' && !f.structures.has(query.pawnStructure)) {
      return false;
    }
    if (query.endgame && query.endgame !== 'all' && !f.endgames.has(query.endgame)) {
      return false;
    }
    if (query.theme && query.theme !== 'all' && !f.themes.has(query.theme)) {
      return false;
    }
    return true;
  });
}
