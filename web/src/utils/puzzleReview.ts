import { Chess } from 'chess.js';
import type { PuzzleItem } from './lichessApi.ts';

export type ReviewPuzzleItem = PuzzleItem & {
  missedAt?: number;
  missCount?: number;
};

const limit = 50;
const move = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const fields = ['id', 'rating', 'themes', 'prevFen', 'fen', 'lastMove', 'solution', 'source', 'missedAt', 'missCount'];

function playable(item: ReviewPuzzleItem) {
  if (
    !item ||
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
    (item.missCount !== undefined && (!Number.isInteger(item.missCount) || item.missCount < 1 || item.missCount > 999))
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

export function updatePuzzleQueue(queue: ReviewPuzzleItem[], item: PuzzleItem, clean: boolean): ReviewPuzzleItem[] {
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
    missCount: (prev?.missCount ?? 0) + 1,
  };
  return playable(entry) ? [...rest, entry].slice(-limit) : queue;
}
