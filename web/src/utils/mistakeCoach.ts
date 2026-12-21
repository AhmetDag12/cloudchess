import type { StoredGameRecord, PersistedMistakeRecord } from '../storage/idb.ts';

type Position = Pick<PersistedMistakeRecord, 'fenBefore' | 'bestMoveUci'>;
type Schedule = Record<string, { level: number; due: number }>;
const intervals = [1, 3, 7, 14, 30];

export function reviewKey(card: Position) {
  return card.fenBefore.split(' ', 4).join(' ') + ':' + card.bestMoveUci;
}

export function validSchedule(data: unknown): data is Schedule {
  return !!data && typeof data === 'object' && !Array.isArray(data) &&
    Object.keys(data).length <= 2000 && Object.entries(data).every(([key, value]) =>
      /^[prnbqkPRNBQK1-8/]+ [wb] [KQkq-]+ (-|[a-h][36]):[a-h][1-8][a-h][1-8][qrbn]?$/.test(key) &&
      value && Number.isInteger(value.level) && value.level >= 0 && value.level <= intervals.length &&
      Number.isSafeInteger(value.due) && value.due > 0 && value.due < 8640000000000000);
}

export function readSchedule(raw: string | null): Schedule {
  try {
    const data = JSON.parse(raw || '{}');
    if (validSchedule(data)) return data;
  } catch { /* Start fresh if browser data is corrupt. */ }
  return {};
}

export function scheduleReview(schedule: Schedule, card: Position, clean: boolean, now = Date.now()): Schedule {
  const key = reviewKey(card);
  const previous = schedule[key];
  // Extra practice before the due date cannot advance the interval.
  if (clean && previous?.due > now) return schedule;
  const level = clean ? Math.min((previous?.level ?? 0) + 1, intervals.length) : 0;
  const due = now + (level ? intervals[level - 1] * 86400000 : 600000);
  const next = {...schedule};
  delete next[key];
  return Object.fromEntries([...Object.entries(next).slice(-1999), [key, {level, due}]]);
}

// Input is ordered newest first. Count each motif at most once per game.
export function coachFocus(games: StoredGameRecord[]) {
  const sample = games.filter(g => g.userColor && Array.isArray(g.analysisSummary?.mistakes)).slice(0, 20);
  const topics = new Map<string, {recent:number; prior:number; theme:string}>();
  sample.forEach((game, index) => {
    const seen = new Set<string>();
    for (const m of game.analysisSummary!.mistakes) {
      if (m.color !== game.userColor || !m.motif || seen.has(m.motif)) continue;
      seen.add(m.motif);
      const topic = topics.get(m.motif) ?? {recent:0, prior:0, theme:m.puzzleTheme || m.phase};
      topic[index < 10 ? 'recent' : 'prior']++;
      topics.set(m.motif, topic);
    }
  });
  const best = [...topics].sort((a,b) => b[1].recent - a[1].recent)[0];
  if (!best || best[1].recent < 2) return null;
  return {motif:best[0], ...best[1], total:Math.min(sample.length,10), compare:sample.length === 20};
}
