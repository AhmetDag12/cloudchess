import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { MistakeCardRecord, PersistedMistakeRecord } from '../storage/idb.ts';

export { Rating, State };
export type { Card, Grade };

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true });
const LEGACY_INTERVALS = [1, 3, 7, 14, 30];

export function mistakeCardKey(card: Pick<PersistedMistakeRecord, 'fenBefore' | 'bestMoveUci'>): string {
  return `${card.fenBefore.split(' ', 4).join(' ')}:${card.bestMoveUci}`;
}

export function gradeMistakeAttempt(clean: boolean, hintLevel = 0, elapsedMs?: number): Grade {
  if (!clean) return Rating.Again;
  if (hintLevel > 0 || (typeof elapsedMs === 'number' && elapsedMs > 18000)) return Rating.Hard;
  if (typeof elapsedMs === 'number' && elapsedMs < 4000) return Rating.Easy;
  return Rating.Good;
}

export function scheduleMistakeCard(
  existing: MistakeCardRecord | undefined,
  id: string,
  grade: Grade,
  now = Date.now()
): MistakeCardRecord {
  const isClean = grade !== Rating.Again;
  const attempts = (existing?.attempts ?? 0) + 1;
  const cleanSolves = (existing?.cleanSolves ?? 0) + (isClean ? 1 : 0);

  // Early practice before due date keeps existing FSRS stability without inflating intervals.
  if (existing && isClean && existing.memory.due.getTime() > now) {
    return {
      ...existing,
      lastReviewedAt: now,
      attempts,
      cleanSolves,
    };
  }

  const baseCard: Card = existing?.memory
    ? {
        ...existing.memory,
        due: existing.memory.due instanceof Date ? existing.memory.due : new Date(existing.memory.due),
        last_review:
          existing.memory.last_review === undefined
            ? undefined
            : existing.memory.last_review instanceof Date
              ? existing.memory.last_review
              : new Date(existing.memory.last_review),
      }
    : createEmptyCard<Card>(new Date(now));

  const { card: memory } = scheduler.next(baseCard, new Date(now), grade);

  return {
    id,
    memory,
    ...(existing?.suspended ? { suspended: true } : {}),
    lastReviewedAt: now,
    attempts,
    cleanSolves,
  };
}

export function toggleSuspendMistakeCard(
  existing: MistakeCardRecord | undefined,
  id: string,
  suspended: boolean,
  now = Date.now()
): MistakeCardRecord {
  const base: MistakeCardRecord = existing ?? {
    id,
    memory: createEmptyCard<Card>(new Date(now)),
    lastReviewedAt: now,
    attempts: 0,
    cleanSolves: 0,
  };
  return {
    ...base,
    suspended,
  };
}

export function isMistakeCardDue(card: MistakeCardRecord | undefined, now = Date.now()): boolean {
  if (!card || card.suspended) return false;
  const dueMs = card.memory.due instanceof Date ? card.memory.due.getTime() : Date.parse(String(card.memory.due));
  return Number.isFinite(dueMs) && dueMs <= now;
}

export function mistakeCardDueMs(card: MistakeCardRecord | undefined): number | undefined {
  if (!card || card.suspended) return undefined;
  const dueMs = card.memory.due instanceof Date ? card.memory.due.getTime() : Date.parse(String(card.memory.due));
  return Number.isFinite(dueMs) ? dueMs : undefined;
}

export function migrateLegacyMistakeSchedule(
  schedule: Record<string, { level: number; due: number }>,
  now = Date.now()
): MistakeCardRecord[] {
  const out: MistakeCardRecord[] = [];
  for (const [id, entry] of Object.entries(schedule)) {
    if (!entry || !Number.isFinite(entry.due)) continue;
    const level = Math.max(0, Math.min(LEGACY_INTERVALS.length, Math.trunc(entry.level || 0)));
    const intervalDays = level > 0 ? LEGACY_INTERVALS[level - 1] : 0;
    const dueDate = new Date(entry.due);
    const base = createEmptyCard<Card>(dueDate);
    const memory: Card =
      level > 0
        ? {
            ...base,
            due: dueDate,
            state: State.Review,
            stability: intervalDays,
            difficulty: 5,
            scheduled_days: intervalDays,
            reps: level,
            lapses: 0,
            last_review: new Date(Math.min(now, entry.due - intervalDays * 86400_000)),
          }
        : {
            ...base,
            due: dueDate,
            state: State.Relearning,
            reps: 1,
            lapses: 1,
            last_review: new Date(Math.min(now, entry.due - 600_000)),
          };
    out.push({
      id,
      memory,
      lastReviewedAt: memory.last_review?.getTime() ?? now,
      attempts: Math.max(1, level),
      cleanSolves: level,
    });
  }
  return out;
}
