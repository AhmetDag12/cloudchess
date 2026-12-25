import type { AnalyzedMove, MoveClass } from '../engine/analyzer';
import { extractPgnClockSeconds } from './pgnClocks.ts';

export interface MoveTimeEntry {
  ply: number;
  color: 'w' | 'b';
  san: string;
  clockSec: number;
  spentSec: number;
  classification: MoveClass;
}

export interface MoveTimeSummary {
  entries: MoveTimeEntry[];
  maxSpent: number;
  avgSpent: { w: number; b: number };
  longestMoves: MoveTimeEntry[];
  fastMistakes: MoveTimeEntry[];
}

const MISTAKE_SEVERITY: Partial<Record<MoveClass, number>> = {
  Blunder: 3,
  Miss: 2,
  Mistake: 1,
};

function parsePgnIncrementSec(pgn: string): number {
  const m = pgn.match(/\[TimeControl\s+"([^"]+)"\]/);
  if (!m) return 0;
  const parts = m[1].split('+');
  if (parts.length < 2) return 0;
  const inc = Number(parts[1]);
  return Number.isFinite(inc) && inc > 0 && inc <= 600 ? inc : 0;
}

/**
 * Computes per-move thinking time, averages, longest thinks, and fast mistakes
 * (errors made in <= 5s with >= 30s remaining) from PGN `[%clk ...]` annotations.
 */
export function computeMoveTimeStats(
  pgn: string,
  moves: AnalyzedMove[]
): MoveTimeSummary | null {
  if (!pgn || moves.length === 0) return null;
  const clocks = extractPgnClockSeconds(pgn);
  const numericCount = clocks.filter((v): v is number => typeof v === 'number').length;
  if (numericCount < 2) return null;

  const incSec = parsePgnIncrementSec(pgn);
  const prevClock: { w?: number; b?: number } = {};
  const entries: MoveTimeEntry[] = [];
  const fastMistakes: MoveTimeEntry[] = [];
  const sumSpent = { w: 0, b: 0 };
  const cntSpent = { w: 0, b: 0 };
  let maxSpent = 0;

  for (const m of moves) {
    const idx = m.ply - 1;
    const clk = clocks[idx];
    if (typeof clk !== 'number') continue;

    const prior = prevClock[m.color];
    const spentSec = prior !== undefined ? Math.max(0, prior + incSec - clk) : 0;
    prevClock[m.color] = clk;

    const entry: MoveTimeEntry = {
      ply: m.ply,
      color: m.color,
      san: m.san,
      clockSec: clk,
      spentSec,
      classification: m.classification,
    };
    entries.push(entry);

    if (prior !== undefined) {
      sumSpent[m.color] += spentSec;
      cntSpent[m.color] += 1;
      if (spentSec > maxSpent) maxSpent = spentSec;
    }

    if (
      prior !== undefined &&
      prior >= 30 &&
      spentSec <= 5 &&
      MISTAKE_SEVERITY[m.classification]
    ) {
      fastMistakes.push(entry);
    }
  }

  if (entries.length < 2) return null;

  const longestMoves = [...entries]
    .filter((e) => e.spentSec > 0)
    .sort((a, b) => b.spentSec - a.spentSec || a.ply - b.ply)
    .slice(0, 3);

  fastMistakes.sort(
    (a, b) =>
      (MISTAKE_SEVERITY[b.classification] ?? 0) - (MISTAKE_SEVERITY[a.classification] ?? 0) ||
      a.ply - b.ply
  );

  const avg = (color: 'w' | 'b') =>
    cntSpent[color] > 0 ? Math.round((sumSpent[color] / cntSpent[color]) * 10) / 10 : 0;

  return {
    entries,
    maxSpent,
    avgSpent: { w: avg('w'), b: avg('b') },
    longestMoves,
    fastMistakes: fastMistakes.slice(0, 4),
  };
}
