import { Chess, type Square } from 'chess.js';

export type KingStatus = 'castled' | 'center' | 'exposed';

export interface PawnStructureSummary {
  passed: string[];
  isolated: string[];
  doubled: number;
}

export interface PositionSummary {
  turn: 'w' | 'b';
  inCheck: boolean;
  materialDiff: number;
  bishopPair: { w: boolean; b: boolean };
  pawns: {
    w: PawnStructureSummary;
    b: PawnStructureSummary;
  };
  hanging: {
    w: string[];
    b: string[];
  };
  kingStatus: {
    w: KingStatus;
    b: KingStatus;
  };
}

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

/**
 * Builds a legal null-move FEN (flipping side to move and clearing en-passant)
 * to inspect the opponent's immediate threat with an engine.
 * Returns `null` when the game is over, the side to move is in check, or the
 * flipped position would leave the non-moving king in check.
 */
export function buildNullMoveFen(fen: string): string | null {
  try {
    const chess = new Chess(fen);
    if (chess.isGameOver() || chess.inCheck()) return null;

    const parts = chess.fen().trim().split(/\s+/);
    if (parts.length < 6) return null;

    const wasBlack = parts[1] === 'b';
    parts[1] = wasBlack ? 'w' : 'b';
    parts[3] = '-';
    if (wasBlack) {
      parts[5] = String((Number(parts[5]) || 1) + 1);
    }
    const flipped = parts.join(' ');
    // Validate the resulting FEN is legal in chess.js (e.g., opponent king not in check).
    new Chess(flipped);
    return flipped;
  } catch {
    return null;
  }
}

function analyzePawnsForColor(
  ownPawns: { sq: string; fileIdx: number; rank: number }[],
  enemyPawns: { fileIdx: number; rank: number }[],
  color: 'w' | 'b'
): PawnStructureSummary {
  const fileCounts = new Array<number>(8).fill(0);
  for (const p of ownPawns) {
    fileCounts[p.fileIdx] += 1;
  }

  let doubled = 0;
  for (const count of fileCounts) {
    if (count > 1) doubled += count - 1;
  }

  const isolated: string[] = [];
  const passed: string[] = [];

  for (const p of ownPawns) {
    const leftCount = p.fileIdx > 0 ? fileCounts[p.fileIdx - 1] : 0;
    const rightCount = p.fileIdx < 7 ? fileCounts[p.fileIdx + 1] : 0;
    if (leftCount === 0 && rightCount === 0) {
      isolated.push(p.sq);
    }

    const hasBlocker = enemyPawns.some((ep) => {
      if (Math.abs(ep.fileIdx - p.fileIdx) > 1) return false;
      return color === 'w' ? ep.rank > p.rank : ep.rank < p.rank;
    });
    if (!hasBlocker) {
      passed.push(p.sq);
    }
  }

  return { passed, isolated, doubled };
}

function evaluateKingStatus(
  king: { fileIdx: number; rank: number } | null,
  ownPawns: { fileIdx: number; rank: number }[],
  color: 'w' | 'b'
): KingStatus {
  if (!king) return 'exposed';
  const homeRank = color === 'w' ? 1 : 8;
  const luftRank = color === 'w' ? 2 : 7;
  const shieldRanks = color === 'w' ? [2, 3] : [6, 7];

  const hasPawnOnFile = ownPawns.some((p) => p.fileIdx === king.fileIdx);
  const adjacentShield = ownPawns.filter(
    (p) => Math.abs(p.fileIdx - king.fileIdx) <= 1 && shieldRanks.includes(p.rank)
  ).length;

  const isKingsideShelter =
    king.fileIdx >= 5 && (king.rank === homeRank || king.rank === luftRank);
  const isQueensideShelter =
    king.fileIdx <= 2 && (king.rank === homeRank || king.rank === luftRank);
  if ((isKingsideShelter || isQueensideShelter) && adjacentShield >= 2) {
    return 'castled';
  }
  if ((king.fileIdx === 3 || king.fileIdx === 4) && king.rank === homeRank) {
    return 'center';
  }
  if (!hasPawnOnFile || adjacentShield === 0) {
    return 'exposed';
  }
  return king.fileIdx >= 3 && king.fileIdx <= 4 ? 'center' : 'exposed';
}

/**
 * Computes zero-engine positional and tactical facts for a FEN:
 * material balance, bishop pair, pawn structure, hanging pieces, and king status.
 */
export function summarizePosition(fen: string): PositionSummary {
  const chess = new Chess(fen);
  const board = chess.board();

  let materialDiff = 0;
  const bishops = { w: 0, b: 0 };
  const pawnsRaw: {
    w: { sq: string; fileIdx: number; rank: number }[];
    b: { sq: string; fileIdx: number; rank: number }[];
  } = { w: [], b: [] };
  const kings: {
    w: { fileIdx: number; rank: number } | null;
    b: { fileIdx: number; rank: number } | null;
  } = { w: null, b: null };
  const hanging: { w: string[]; b: string[] } = { w: [], b: [] };

  for (let rIdx = 0; rIdx < 8; rIdx++) {
    const rank = 8 - rIdx;
    for (let fIdx = 0; fIdx < 8; fIdx++) {
      const piece = board[rIdx][fIdx];
      if (!piece) continue;
      const sq = `${FILES[fIdx]}${rank}` as Square;
      const color = piece.color;
      const val = PIECE_VALUES[piece.type] ?? 0;
      materialDiff += color === 'w' ? val : -val;

      if (piece.type === 'b') bishops[color] += 1;
      if (piece.type === 'p') pawnsRaw[color].push({ sq, fileIdx: fIdx, rank });
      if (piece.type === 'k') kings[color] = { fileIdx: fIdx, rank };

      if (piece.type !== 'k') {
        const opp = color === 'w' ? 'b' : 'w';
        const attackedBy = chess.attackers(sq, opp);
        if (attackedBy.length > 0) {
          const defendedBy = chess.attackers(sq, color);
          let minAttackerVal = Infinity;
          for (const aSq of attackedBy) {
            const ap = chess.get(aSq);
            const av = ap ? (PIECE_VALUES[ap.type] ?? 10) : 10;
            if (av < minAttackerVal) minAttackerVal = av;
          }
          // Undefended, or attacked by a strictly cheaper piece, or outnumbered with no cheaper defender
          if (defendedBy.length === 0 || minAttackerVal < val) {
            hanging[color].push(sq);
          }
        }
      }
    }
  }

  return {
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    materialDiff,
    bishopPair: { w: bishops.w >= 2, b: bishops.b >= 2 },
    pawns: {
      w: analyzePawnsForColor(pawnsRaw.w, pawnsRaw.b, 'w'),
      b: analyzePawnsForColor(pawnsRaw.b, pawnsRaw.w, 'b'),
    },
    hanging,
    kingStatus: {
      w: evaluateKingStatus(kings.w, pawnsRaw.w, 'w'),
      b: evaluateKingStatus(kings.b, pawnsRaw.b, 'b'),
    },
  };
}
