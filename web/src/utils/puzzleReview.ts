import { scheduleMistakeCard, Rating, type Card } from './mistakeFsrs.ts';
import { Chess } from 'chess.js';
import type { PuzzleItem } from './lichessApi.ts';

export type ReviewPuzzleItem = PuzzleItem & {
  missedAt?: number;
  missCount?: number;
  fsrs?: Omit<Card, 'due' | 'last_review'> & { due: number; last_review: number };
};

const limit = 50;
const move = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const fields = [
  'id',
  'rating',
  'themes',
  'prevFen',
  'fen',
  'lastMove',
  'solution',
  'source',
  'missedAt',
  'missCount',
  'fsrs',
];

function validSchedule(m: NonNullable<ReviewPuzzleItem['fsrs']>) {
  const fields = [
    'due',
    'last_review',
    'stability',
    'difficulty',
    'elapsed_days',
    'scheduled_days',
    'reps',
    'lapses',
    'learning_steps',
    'state',
  ];
  return (
    !!m &&
    typeof m === 'object' &&
    Object.keys(m).length === fields.length &&
    fields.every((k) => Object.hasOwn(m, k) && Number.isFinite(m[k as keyof typeof m])) &&
    m.due >= m.last_review &&
    m.last_review >= 0 &&
    m.due <= 8640000000000000 &&
    m.difficulty >= 1 &&
    m.difficulty <= 10 &&
    m.stability > 0 &&
    m.stability <= 1e6 &&
    [m.elapsed_days, m.scheduled_days, m.reps, m.lapses, m.learning_steps, m.state].every(
      (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e7,
    ) &&
    m.state <= 3 &&
    m.learning_steps <= 10
  );
}
function playable(item: ReviewPuzzleItem) {
  if (
    !item ||
    (item.fsrs !== undefined && !validSchedule(item.fsrs)) ||
    Object.keys(item).some((key) => !fields.includes(key)) ||
    typeof item.id !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(item.id) ||
    !Number.isFinite(item.rating) ||
    !['lichess-db', 'lichess-live'].includes(item.source) ||
    !Array.isArray(item.themes) ||
    item.themes.length > 64 ||
    !item.themes.every((t) => typeof t === 'string' && t.length <= 64) ||
    typeof item.prevFen !== 'string' ||
    item.prevFen.length > 128 ||
    typeof item.lastMove !== 'string' ||
    !move.test(item.lastMove) ||
    !Array.isArray(item.solution) ||
    item.solution.length > 51 ||
    item.solution.length % 2 !== 1 ||
    !item.solution.every((m) => typeof m === 'string' && move.test(m)) ||
    (item.missedAt !== undefined && (!Number.isFinite(item.missedAt) || item.missedAt < 0)) ||
    (item.missCount !== undefined &&
      (!Number.isInteger(item.missCount) || item.missCount < 1 || item.missCount > 999))
  ) {
    return false;
  }
  try {
    const board = new Chess(item.prevFen);
    if (board.move(item.lastMove).lan !== item.lastMove || board.fen() !== item.fen) return false;
    return item.solution.every((m) => board.move(m).lan === m);
  } catch {
    return false;
  }
}

export function validPuzzleQueue(data: unknown): data is ReviewPuzzleItem[] {
  return (
    Array.isArray(data) &&
    data.length <= limit &&
    data.every(playable) &&
    new Set(data.map((item) => item.id)).size === data.length
  );
}

export function readPuzzleQueue(raw: string | null): ReviewPuzzleItem[] {
  try {
    const data = JSON.parse(raw || '[]');
    if (validPuzzleQueue(data)) return data;
  } catch {
    /* Ignore malformed browser data. */
  }
  return [];
}

export function mergePuzzleQueues(current: ReviewPuzzleItem[], incoming: ReviewPuzzleItem[]) {
  const ids = new Set(current.map((item) => item.id));
  return [...current, ...incoming.filter((item) => !ids.has(item.id))].slice(0, limit);
}

export function updatePuzzleQueue(
  queue: ReviewPuzzleItem[],
  item: PuzzleItem,
  clean: boolean,
): ReviewPuzzleItem[] {
  const prev = queue.find((p) => p.id === item.id);
  const rest = queue.filter((p) => p.id !== item.id);
  if (clean) return rest.length === queue.length ? queue : rest;
  // Store only replay data, never the full game or its daily status.
  const { id, rating, themes, prevFen, fen, lastMove, solution, source } = item;
  const entry: ReviewPuzzleItem = {
    id,
    rating,
    themes,
    prevFen,
    fen,
    lastMove,
    solution,
    source,
    missedAt: Date.now(),
    missCount: Math.min(999, (prev?.missCount ?? 0) + 1),
  };
  return playable(entry) ? [...rest, entry].slice(-limit) : queue;
}

// Unseen clean solves need no card. Keep the original per-owner, local
// replay queue, including legacy entries which are due on first load.
export function schedulePuzzle(
  queue: ReviewPuzzleItem[],
  item: PuzzleItem,
  clean: boolean,
  now = Date.now(),
) {
  const prior = queue.find((q) => q.id === item.id);
  if (clean && !prior) return queue;
  const updated = clean ? queue : updatePuzzleQueue(queue, item, false);
  if (!clean && updated === queue) return queue;
  const old = prior?.fsrs;
  const previous = old
    ? {
        id: item.id,
        attempts: old.reps,
        cleanSolves: Math.max(0, old.reps - (prior?.missCount ?? 0)),
        lastReviewedAt: old.last_review,
        memory: { ...old, due: new Date(old.due), last_review: new Date(old.last_review) },
      }
    : undefined;
  const { memory } = scheduleMistakeCard(previous, item.id, clean ? Rating.Good : Rating.Again, now);
  const fsrs = { ...memory, due: +memory.due, last_review: memory.last_review?.getTime() ?? now };
  return updated.map((q) => (q.id === item.id ? { ...q, fsrs } : q));
}

export function duePuzzles(queue: ReviewPuzzleItem[], now = Date.now()) {
  return queue
    .filter((q) => (q.fsrs?.due ?? 0) <= now)
    .sort((a, b) => (a.fsrs?.due ?? 0) - (b.fsrs?.due ?? 0));
}
