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

// Sorts newest first so callers do not need pre-sorted lists. A long game gets one vote per motif.
export function coachSample(games: StoredGameRecord[]) {
  return [...games]
    .filter(
      (g) =>
        (g.userColor === 'w' || g.userColor === 'b') &&
        Array.isArray(g.analysisSummary?.mistakes) &&
        (g.analysisSummary?.depth ?? 1) > 0
    )
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))
    .slice(0, 20);
}

export function coachFocus(games: StoredGameRecord[]) {
  const sample = coachSample(games);
  const topics = new Map<string, {recent:number; prior:number; theme:string; loss:number; peak:number}>();
  sample.forEach((game, index) => {
    const worst = new Map<string, PersistedMistakeRecord>();
    for (const m of game.analysisSummary!.mistakes) {
      if (m.color !== game.userColor || !m.motif) continue;
      const old = worst.get(m.motif);
      if (!old || m.winDrop > old.winDrop) worst.set(m.motif, m);
    }
    for (const [motif, m] of worst) {
      const topic = topics.get(motif) ?? {recent:0, prior:0, theme:'short', loss:0, peak:-1};
      if (index < 10) {
        topic.recent++;
        const drop = Number.isFinite(m.winDrop) ? Math.max(0,m.winDrop) : 0;
        topic.loss += drop;
        if (drop > topic.peak) {
          topic.peak = drop;
          topic.theme = m.puzzleTheme || m.phase || 'short';
        }
      } else topic.prior++;
      topics.set(motif, topic);
    }
  });
  const compare = sample.length === 20;
  const best = [...topics].sort(([,a],[,b]) => b.recent - a.recent ||
    (compare ? a.prior - b.prior : 0) || b.loss - a.loss)[0];
  if (!best || best[1].recent < 2) return null;
  const [motif, {recent, prior, theme}] = best;
  return {motif, recent, prior, theme, total:Math.min(sample.length,10), compare};
}
