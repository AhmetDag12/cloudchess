import { createEmptyCard, fsrs, Rating, State, type Grade, type Card } from 'ts-fsrs';
import type { RepertoireEntry } from '../storage/idb.ts';
export { Rating };

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true });

export function attemptGrade(correct: boolean, hint: boolean, ms: number): Grade {
  if (!correct) return Rating.Again;
  if (hint || ms > 8000) return Rating.Hard;
  return ms < 2500 ? Rating.Easy : Rating.Good;
}

export function schedulePosition(entries: RepertoireEntry[], grade: Grade, now = Date.now()) {
  // Legacy SM-2 cards have no memory model. Seed it from the last interval.
  const source = entries.find(e => e.memory) ?? entries[0];
  const legacy = source.intervalDays > 0;
  const card = source.memory ?? {
    ...createEmptyCard<Card>(new Date(source.dueAt)),
    ...(legacy ? {
      state: State.Review,
      last_review: new Date(source.dueAt - source.intervalDays * 86400000),
      stability: source.intervalDays,
      difficulty: 5,
      scheduled_days: source.intervalDays,
      reps: source.repetitions,
      lapses: source.lapses,
    } : {}),
  };
  const { card: memory } = scheduler.next(card, new Date(now), grade);
  return entries.map(entry => ({
    ...entry, memory, dueAt: memory.due.getTime(), updatedAt: now,
    repetitions: memory.reps, lapses: memory.lapses, intervalDays: memory.scheduled_days,
  }));
}

export type OpeningReviewMode = 'due' | 'branch' | 'cram';

export function reviewQueue(entries: RepertoireEntry[], now: number) {
  const positions = new Map<string, RepertoireEntry[]>();
  for (const entry of entries) {
    if (entry.suspended) continue;
    const key = entry.color + '|' + entry.normFenBefore;
    const group = positions.get(key) ?? [];
    group.push(entry);
    positions.set(key, group);
  }
  return [...positions.values()].filter(group => group.some(e => e.dueAt <= now))
    .sort(([a],[b]) => (a.dueAt - b.dueAt) || Number(a.fenBefore.split(' ')[5]) - Number(b.fenBefore.split(' ')[5]));
}

/**
 * Connected Branch (MoveTrainer) queue: walks depth-first from `rootNormFen`
 * (or move 1) through connected repertoire moves and opponent replies.
 */
export function branchReviewQueue(
  entries: RepertoireEntry[],
  color: 'w' | 'b',
  rootNormFen?: string
): RepertoireEntry[][] {
  const active = entries.filter((e) => e.color === color && !e.suspended);
  if (active.length === 0) return [];

  const byNorm = new Map<string, RepertoireEntry[]>();
  for (const e of active) {
    const list = byNorm.get(e.normFenBefore) ?? [];
    list.push(e);
    byNorm.set(e.normFenBefore, list);
  }
  for (const list of byNorm.values()) list.sort((a, b) => a.san.localeCompare(b.san));

  const out: RepertoireEntry[][] = [];
  const visitedPos = new Set<string>();

  const dfs = (norm: string, fen: string, depth: number) => {
    if (depth > 28 || visitedPos.has(norm)) return;
    const group = byNorm.get(norm);
    if (!group || group.length === 0) return;
    visitedPos.add(norm);
    out.push(group);

    for (const card of group) {
      const afterNorm = card.fenAfter.split(' ').slice(0, 4).join(' ');
      if (byNorm.has(afterNorm)) {
        dfs(afterNorm, card.fenAfter, depth + 1);
      }
      // Bridge 1-ply opponent replies
      for (const nextEntry of active) {
        if (visitedPos.has(nextEntry.normFenBefore)) continue;
        if (nextEntry.leadIn?.some((l) => l.split(' ').slice(0, 4).join(' ') === afterNorm)) {
          dfs(nextEntry.normFenBefore, nextEntry.fenBefore, depth + 2);
        }
      }
    }
    // Avoid unused parameter lint warning
    void fen;
  };

  if (rootNormFen && byNorm.has(rootNormFen)) {
    dfs(rootNormFen, byNorm.get(rootNormFen)![0].fenBefore, 0);
  } else {
    // Sort by move number ascending so connected roots run from move 1 down to leaves
    const ordered = [...byNorm.entries()].sort(
      ([, a], [, b]) =>
        (Number(a[0].fenBefore.split(' ')[5]) || 1) - (Number(b[0].fenBefore.split(' ')[5]) || 1)
    );
    for (const [norm, group] of ordered) {
      if (!visitedPos.has(norm)) dfs(norm, group[0].fenBefore, 0);
    }
  }
  return out;
}

/**
 * Cram / Hardest-first queue: drills cards even when none are due, sorted by
 * highest lapses, highest FSRS difficulty, and shortest stability.
 */
export function cramReviewQueue(
  entries: RepertoireEntry[],
  color: 'w' | 'b',
  opts?: { folder?: string; onlyHard?: boolean; limit?: number }
): RepertoireEntry[][] {
  let pool = entries.filter((e) => e.color === color && !e.suspended);
  if (opts?.folder) {
    pool = pool.filter((e) => (e.folder || '') === opts.folder);
  }
  if (opts?.onlyHard) {
    const hard = pool.filter((e) => (e.lapses || 0) > 0 || (e.memory?.difficulty ?? 5) >= 6);
    if (hard.length > 0) pool = hard;
  }
  const positions = new Map<string, RepertoireEntry[]>();
  for (const e of pool) {
    const key = `${e.color}|${e.normFenBefore}`;
    const list = positions.get(key) ?? [];
    list.push(e);
    positions.set(key, list);
  }
  const scoreGroup = (g: RepertoireEntry[]) => {
    const maxLapses = Math.max(...g.map((e) => e.lapses || 0));
    const maxDiff = Math.max(...g.map((e) => e.memory?.difficulty ?? 5));
    const minStab = Math.min(...g.map((e) => e.memory?.stability ?? 0));
    return maxLapses * 100 + maxDiff * 5 - minStab;
  };
  return [...positions.values()]
    .sort((a, b) => scoreGroup(b) - scoreGroup(a))
    .slice(0, opts?.limit ?? 30);
}

export function advanceQueue(queue: RepertoireEntry[][], retry?: RepertoireEntry[]) {
  const rest = queue.slice(1);
  if (retry) rest.splice(Math.min(2, rest.length), 0, retry);
  return rest;
}

export function strongAlternative(lines: { cp?: number; pvUci: string[] }[], uci: string) {
  const best = lines[0]?.cp;
  const candidate = lines.find(line => line.pvUci[0] === uci)?.cp;
  // Both scores use White's perspective, including when Black is on move.
  return best !== undefined && candidate !== undefined && Math.abs(best - candidate) <= 50;
}
