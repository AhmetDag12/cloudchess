import type { AnalyzedMove } from '../engine/analyzer';

export type ReviewSide = 'w' | 'b' | null;

export function trainableMoves(moves: AnalyzedMove[], side?: ReviewSide): AnalyzedMove[] {
  return moves.filter((m) =>
    (!side || m.color === side) &&
    (m.classification === 'Blunder' || m.classification === 'Mistake' || m.classification === 'Miss') &&
    m.bestMoveUci.length >= 4
  );
}

export function trainingLabel(side: ReviewSide | undefined, lang: string): string {
  if (lang === 'en') {
    return side === 'w' ? 'Practice White’s mistakes' : side === 'b' ? 'Practice Black’s mistakes' : 'Practice both sides';
  }
  return side === 'w' ? 'Beyazın hatalarını çalış' : side === 'b' ? 'Siyahın hatalarını çalış' : 'İki tarafın hatalarını çalış';
}
