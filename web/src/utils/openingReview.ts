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

export function reviewQueue(entries: RepertoireEntry[], now: number) {
  const positions = new Map<string, RepertoireEntry[]>();
  for (const entry of entries) {
    const key = entry.color + '|' + entry.normFenBefore;
    const group = positions.get(key) ?? [];
    group.push(entry);
    positions.set(key, group);
  }
  return [...positions.values()].filter(group => group.some(e => e.dueAt <= now))
    .sort(([a],[b]) => (a.dueAt - b.dueAt) || Number(a.fenBefore.split(' ')[5]) - Number(b.fenBefore.split(' ')[5]));
}

export function advanceQueue(queue: RepertoireEntry[][], retry?: RepertoireEntry[]) {
  const rest = queue.slice(1);
  if (retry) rest.splice(2, 0, retry);
  return rest;
}

export function strongAlternative(lines: { cp?: number; pvUci: string[] }[], uci: string) {
  const best = lines[0]?.cp;
  const candidate = lines.find(line => line.pvUci[0] === uci)?.cp;
  // Both scores use White's perspective, including when Black is on move.
  return best !== undefined && candidate !== undefined && Math.abs(best - candidate) <= 50;
}
