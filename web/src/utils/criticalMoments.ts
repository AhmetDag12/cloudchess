import type { MoveClass } from '../engine/analyzer.ts';

export type CriticalFilter = 'all' | 'brilliant' | 'mistakes';

export function isCriticalClass(cls: MoveClass, filter: CriticalFilter = 'all'): boolean {
  if (filter === 'brilliant') {
    return cls === 'Brilliant' || cls === 'Great';
  }
  if (filter === 'mistakes') {
    return cls === 'Miss' || cls === 'Blunder' || cls === 'Mistake';
  }
  return cls === 'Brilliant' || cls === 'Great' || cls === 'Miss' || cls === 'Blunder';
}

export function getCriticalPlies(
  moves: ReadonlyArray<{ ply: number; classification: MoveClass }>,
  filter: CriticalFilter = 'all'
): number[] {
  const plies: number[] = [];
  for (const m of moves) {
    if (isCriticalClass(m.classification, filter)) plies.push(m.ply);
  }
  return plies;
}

export function findNextCriticalPly(
  moves: ReadonlyArray<{ ply: number; classification: MoveClass }>,
  currentPly: number,
  direction: 'prev' | 'next',
  filter: CriticalFilter = 'all'
): number | null {
  const plies = getCriticalPlies(moves, filter);
  if (plies.length === 0) return null;
  if (direction === 'next') {
    const next = plies.find((p) => p > currentPly);
    return next ?? plies[0];
  }
  for (let i = plies.length - 1; i >= 0; i--) {
    if (plies[i] < currentPly) return plies[i];
  }
  return plies[plies.length - 1];
}

export function summarizeCriticalCounts(
  moves: ReadonlyArray<{ classification: MoveClass }>
): { all: number; brilliant: number; mistakes: number } {
  let all = 0;
  let brilliant = 0;
  let mistakes = 0;
  for (const m of moves) {
    if (isCriticalClass(m.classification, 'all')) all++;
    if (isCriticalClass(m.classification, 'brilliant')) brilliant++;
    if (isCriticalClass(m.classification, 'mistakes')) mistakes++;
  }
  return { all, brilliant, mistakes };
}
