import type { EndgameCategory, EndgameLesson } from '../data/endgameLessons.ts';

export type EndgameFormatFilter = 'all' | 'long' | 'short';
export type EndgameGoalFilter = 'all' | 'win' | 'draw';
export type EndgameSideFilter = 'all' | 'w' | 'b';

export interface EndgameFilterState {
  category: 'all' | EndgameCategory;
  format: EndgameFormatFilter;
  goal: EndgameGoalFilter;
  side: EndgameSideFilter;
  unfinished: boolean;
  query: string;
}

export interface EndgameCategorySummary {
  category: EndgameCategory;
  done: number;
  total: number;
  longDone: number;
  longTotal: number;
  shortDone: number;
  shortTotal: number;
}

export interface EndgameProgressSummary {
  done: number;
  total: number;
  longDone: number;
  longTotal: number;
  shortDone: number;
  shortTotal: number;
  byCategory: EndgameCategorySummary[];
}

export const ENDGAME_CATEGORY_ORDER: readonly EndgameCategory[] = [
  'basic_mates',
  'pawn_endgames',
  'rook_endgames',
  'practical',
];

export function filterEndgameLessons(
  lessons: readonly EndgameLesson[],
  completedIds: readonly string[],
  filter: EndgameFilterState,
  lang: 'tr' | 'en'
): EndgameLesson[] {
  const doneSet = new Set(completedIds);
  const needle = filter.query.trim().toLocaleLowerCase(lang);
  return lessons.filter((item) => {
    if (filter.category !== 'all' && item.category !== filter.category) return false;
    if (filter.format === 'long' && item.line) return false;
    if (filter.format === 'short' && !item.line) return false;
    if (filter.goal !== 'all' && item.goal !== filter.goal) return false;
    if (filter.side !== 'all' && item.playerColor !== filter.side) return false;
    if (filter.unfinished && doneSet.has(item.id)) return false;
    if (needle) {
      const title = (lang === 'en' ? item.titleEn : item.titleTr).toLocaleLowerCase(lang);
      if (!title.includes(needle)) return false;
    }
    return true;
  });
}

export function summarizeEndgameProgress(
  lessons: readonly EndgameLesson[],
  completedIds: readonly string[]
): EndgameProgressSummary {
  const doneSet = new Set(completedIds);
  const map = new Map<EndgameCategory, EndgameCategorySummary>();
  for (const cat of ENDGAME_CATEGORY_ORDER) {
    map.set(cat, {
      category: cat,
      done: 0,
      total: 0,
      longDone: 0,
      longTotal: 0,
      shortDone: 0,
      shortTotal: 0,
    });
  }
  let done = 0;
  let longDone = 0;
  let longTotal = 0;
  let shortDone = 0;
  let shortTotal = 0;
  for (const item of lessons) {
    const isDone = doneSet.has(item.id);
    const isShort = Boolean(item.line);
    const bucket = map.get(item.category);
    if (isDone) done++;
    if (isShort) {
      shortTotal++;
      if (isDone) shortDone++;
    } else {
      longTotal++;
      if (isDone) longDone++;
    }
    if (bucket) {
      bucket.total++;
      if (isDone) bucket.done++;
      if (isShort) {
        bucket.shortTotal++;
        if (isDone) bucket.shortDone++;
      } else {
        bucket.longTotal++;
        if (isDone) bucket.longDone++;
      }
    }
  }
  return {
    done,
    total: lessons.length,
    longDone,
    longTotal,
    shortDone,
    shortTotal,
    byCategory: ENDGAME_CATEGORY_ORDER.map((cat) => map.get(cat)!),
  };
}

export function pickRecommendedEndgameLesson(
  lessons: readonly EndgameLesson[],
  completedIds: readonly string[],
  currentId?: string
): EndgameLesson | null {
  if (!lessons.length) return null;
  const doneSet = new Set(completedIds);
  const summary = summarizeEndgameProgress(lessons, completedIds);
  const orderedCategories = [...summary.byCategory]
    .filter((c) => c.done < c.total)
    .sort((a, b) => {
      const ra = a.total ? a.done / a.total : 1;
      const rb = b.total ? b.done / b.total : 1;
      if (ra !== rb) return ra - rb;
      return ENDGAME_CATEGORY_ORDER.indexOf(a.category) - ENDGAME_CATEGORY_ORDER.indexOf(b.category);
    });

  // Prefer an unfinished long lesson from the least-completed category, avoiding currentId when possible
  for (const cat of orderedCategories) {
    const candidate = lessons.find(
      (l) => l.category === cat.category && !l.line && !doneSet.has(l.id) && l.id !== currentId
    );
    if (candidate) return candidate;
  }
  // Next, any unfinished short technique sequence from the least-completed category
  for (const cat of orderedCategories) {
    const candidate = lessons.find(
      (l) => l.category === cat.category && !doneSet.has(l.id) && l.id !== currentId
    );
    if (candidate) return candidate;
  }
  // If only currentId itself is unfinished, return it; otherwise cycle to next lesson
  const anyUnfinished = lessons.find((l) => !doneSet.has(l.id));
  if (anyUnfinished) return anyUnfinished;
  const idx = lessons.findIndex((l) => l.id === currentId);
  return lessons[(idx + 1) % lessons.length] ?? lessons[0];
}

export function pickRandomUnfinishedLesson(
  lessons: readonly EndgameLesson[],
  completedIds: readonly string[],
  currentId?: string,
  rng: () => number = Math.random
): EndgameLesson | null {
  const doneSet = new Set(completedIds);
  const remaining = lessons.filter((l) => !doneSet.has(l.id));
  if (!remaining.length) return null;
  const withoutCurrent = remaining.filter((l) => l.id !== currentId);
  const pool = withoutCurrent.length ? withoutCurrent : remaining;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length);
  return pool[idx] ?? pool[0];
}
