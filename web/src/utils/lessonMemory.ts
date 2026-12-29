import type { MistakeCardRecord } from '../storage/idb.ts';
import { Rating, scheduleMistakeCard, type Grade } from './mistakeFsrs.ts';
import { readStudy } from './studyLocal.ts';
export const lessonKey = 'cloudchess_lesson_fsrs_v1';
export type Memory = Record<string, MistakeCardRecord>;
export function loadMemory(): Memory {
  const raw = readStudy<Memory>(lessonKey, {});
  const cards: Memory = {};
  for (const [id, c] of Object.entries(raw)) {
    if (
      !/^(example|position|endgame|tactics|opening|atlas|study|spot):[\w-]+$/.test(id) ||
      !c?.memory ||
      id !== c.id
    )
      continue;
    const m = c.memory,
      due = new Date(m.due),
      last_review = m.last_review && new Date(m.last_review);
    if (
      !Number.isFinite(due.getTime()) ||
      !last_review ||
      !Number.isFinite(last_review.getTime()) ||
      ![
        m.difficulty,
        m.stability,
        m.reps,
        m.state,
        m.lapses,
        m.scheduled_days,
        m.elapsed_days,
        c.attempts,
        c.cleanSolves,
      ].every(Number.isFinite)
    )
      continue;
    cards[id] = { ...c, memory: { ...m, due, last_review } };
  }
  return cards;
}
export function gradeLesson(missed: boolean, help: boolean): Grade {
  return missed ? Rating.Again : help ? Rating.Hard : Rating.Good;
}
export function recordLesson(id: string, grade: Grade, now = Date.now()) {
  const cards = loadMemory();
  const result = scheduleMistakeCard(cards[id], id, grade, now);
  cards[id] = result;
  try {
    localStorage.setItem(lessonKey, JSON.stringify(cards));
  } catch {
    return null;
  }
  return result;
}
export function completedPractice(id: string, assisted: boolean) {
  recordLesson(id, gradeLesson(false, assisted));
}
