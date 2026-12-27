export interface PuzzleStats {
  rating: number;
  streak: number;
  bestStreak: number;
  solved: number;
  attempted: number;
  dailySolvedDate: string | null;
  dailyStreak: number;
  bestDailyStreak: number;
  dailySolvedDates: string[];
  solvedIds: string[];
  ratingHistory?: number[];
  themeStats?: Record<string, { solved: number; attempted: number }>;
}

export interface CoordinateBest {
  white: number;
  black: number;
  random: number;
}

const PUZZLE_KEY = 'cloudchess_puzzle_stats_v1';
const COORD_KEY = 'cloudchess_coord_best_v1';

const DEFAULT_PUZZLE: PuzzleStats = {
  rating: 1500,
  streak: 0,
  bestStreak: 0,
  solved: 0,
  attempted: 0,
  dailySolvedDate: null,
  dailyStreak: 0,
  bestDailyStreak: 0,
  dailySolvedDates: [],
  solvedIds: [],
  ratingHistory: [],
  themeStats: {},
};

const DEFAULT_COORD: CoordinateBest = {
  white: 0,
  black: 0,
  random: 0,
};

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** ISO tarih dizesini (YYYY-MM-DD) belirtilen gün sayısı kadar kaydırır. */
export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

/** Günün bulmacası çözüldüğünde bir sonraki günlük seri değerini hesaplar. */
export function computeNextDailyStreak(
  prevDate: string | null,
  today: string,
  prevStreak: number
): number {
  if (prevDate === today) return Math.max(1, prevStreak);
  if (prevDate && prevDate === shiftIsoDate(today, -1)) {
    return Math.max(0, prevStreak) + 1;
  }
  return 1;
}

/** Bugün veya dün çözüldüyse aktif günlük seriyi döner; aksi halde seri kopmuş kabul edilir (0). */
export function getEffectiveDailyStreak(
  stats: Pick<PuzzleStats, 'dailySolvedDate' | 'dailyStreak'>,
  today = todayIsoDate()
): number {
  if (!stats.dailySolvedDate || stats.dailyStreak <= 0) return 0;
  if (
    stats.dailySolvedDate === today ||
    stats.dailySolvedDate === shiftIsoDate(today, -1)
  ) {
    return stats.dailyStreak;
  }
  return 0;
}

export function loadPuzzleStats(): PuzzleStats {
  try {
    const raw = localStorage.getItem(PUZZLE_KEY);
    if (!raw) return DEFAULT_PUZZLE;
    return { ...DEFAULT_PUZZLE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PUZZLE;
  }
}

export function savePuzzleStats(next: PuzzleStats) {
  try {
    localStorage.setItem(PUZZLE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function applyDailySuccess(cur: PuzzleStats, today: string): {
  dailySolvedDate: string;
  dailyStreak: number;
  bestDailyStreak: number;
  dailySolvedDates: string[];
} {
  const nextDailyStreak = computeNextDailyStreak(cur.dailySolvedDate, today, cur.dailyStreak);
  const nextDates = cur.dailySolvedDates.includes(today)
    ? cur.dailySolvedDates
    : [...cur.dailySolvedDates.slice(-29), today];
  return {
    dailySolvedDate: today,
    dailyStreak: nextDailyStreak,
    bestDailyStreak: Math.max(cur.bestDailyStreak, nextDailyStreak),
    dailySolvedDates: nextDates,
  };
}

/** Elo benzeri bulmaca puan güncellemesi (daha önce çözülen bulmacada mükerrer puan vermez) */
export function recordPuzzleOutcome(
  puzzleId: string,
  puzzleRating: number,
  success: boolean,
  isDaily: boolean,
  themes?: string[]
): { stats: PuzzleStats; delta: number } {
  const cur = loadPuzzleStats();
  const today = todayIsoDate();

  if (cur.solvedIds.includes(puzzleId)) {
    const stats: PuzzleStats =
      isDaily && success && cur.dailySolvedDate !== today
        ? { ...cur, ...applyDailySuccess(cur, today) }
        : cur;
    if (stats !== cur) savePuzzleStats(stats);
    return { stats, delta: 0 };
  }

  const expected = 1 / (1 + Math.pow(10, (puzzleRating - cur.rating) / 400));
  const k = cur.attempted < 20 ? 36 : 24;
  const rawDelta = Math.round(k * ((success ? 1 : 0) - expected));
  const delta = success ? Math.max(4, rawDelta) : Math.min(-4, rawDelta);

  const nextRating = Math.max(600, Math.min(3000, cur.rating + delta));
  const nextStreak = success ? cur.streak + 1 : 0;
  const nextIds =
    success && !cur.solvedIds.includes(puzzleId)
      ? [...cur.solvedIds.slice(-300), puzzleId]
      : cur.solvedIds;

  const dailyPatch =
    isDaily && success
      ? applyDailySuccess(cur, today)
      : {
          dailySolvedDate: cur.dailySolvedDate,
          dailyStreak: cur.dailyStreak,
          bestDailyStreak: cur.bestDailyStreak,
          dailySolvedDates: cur.dailySolvedDates,
        };

  const prevHistory = Array.isArray(cur.ratingHistory) ? cur.ratingHistory : [];
  const nextHistory = [...prevHistory, nextRating].slice(-40);

  const nextThemeStats: Record<string, { solved: number; attempted: number }> = {
    ...(cur.themeStats ?? {}),
  };
  if (Array.isArray(themes)) {
    for (const th of themes.slice(0, 4)) {
      if (!th) continue;
      const prev = nextThemeStats[th] ?? { solved: 0, attempted: 0 };
      nextThemeStats[th] = {
        solved: prev.solved + (success ? 1 : 0),
        attempted: prev.attempted + 1,
      };
    }
  }

  const stats: PuzzleStats = {
    rating: nextRating,
    streak: nextStreak,
    bestStreak: Math.max(cur.bestStreak, nextStreak),
    solved: cur.solved + (success ? 1 : 0),
    attempted: cur.attempted + 1,
    ...dailyPatch,
    solvedIds: nextIds,
    ratingHistory: nextHistory,
    themeStats: nextThemeStats,
  };
  savePuzzleStats(stats);
  return { stats, delta };
}

export function loadCoordBest(): CoordinateBest {
  try {
    const raw = localStorage.getItem(COORD_KEY);
    if (!raw) return DEFAULT_COORD;
    return { ...DEFAULT_COORD, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_COORD;
  }
}

export function recordCoordScore(
  mode: keyof CoordinateBest,
  score: number
): { best: CoordinateBest; isNewRecord: boolean } {
  const cur = loadCoordBest();
  const isNewRecord = score > cur[mode];
  const best: CoordinateBest = isNewRecord ? { ...cur, [mode]: score } : cur;
  if (isNewRecord) {
    try {
      localStorage.setItem(COORD_KEY, JSON.stringify(best));
    } catch {
      // ignore
    }
  }
  return { best, isNewRecord };
}

export interface PuzzleStormStats {
  bestScore: number;
  bestStreak: number;
  runs: number;
}

const STORM_KEY = 'cloudchess_puzzle_storm_v1';

const DEFAULT_STORM: PuzzleStormStats = {
  bestScore: 0,
  bestStreak: 0,
  runs: 0,
};

export function loadStormStats(): PuzzleStormStats {
  try {
    const raw = localStorage.getItem(STORM_KEY);
    if (!raw) return DEFAULT_STORM;
    return { ...DEFAULT_STORM, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STORM;
  }
}

export function recordStormRun(
  score: number,
  maxStreak: number
): { stats: PuzzleStormStats; isNewRecord: boolean } {
  const cur = loadStormStats();
  const isNewRecord = score > cur.bestScore;
  const next: PuzzleStormStats = {
    bestScore: Math.max(cur.bestScore, score),
    bestStreak: Math.max(cur.bestStreak, maxStreak),
    runs: cur.runs + 1,
  };
  try {
    localStorage.setItem(STORM_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return { stats: next, isNewRecord };
}

export type LessonMasteryTier = 'clean' | 'assisted';

export interface EndgameProgress {
  completedIds: string[];
  attempts: Record<string, number>;
  mastery?: Record<string, LessonMasteryTier>;
}

const ENDGAME_KEY = 'cloudchess_endgame_progress_v1';

export function loadEndgameProgress(): EndgameProgress {
  try {
    if (typeof localStorage === 'undefined') return { completedIds: [], attempts: {}, mastery: {} };
    const raw = localStorage.getItem(ENDGAME_KEY);
    if (!raw) return { completedIds: [], attempts: {}, mastery: {} };
    const parsed = JSON.parse(raw) as Partial<EndgameProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      attempts: parsed.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
    };
  } catch {
    return { completedIds: [], attempts: {}, mastery: {} };
  }
}

export function markEndgameLessonCompleted(
  lessonId: string,
  tier: LessonMasteryTier = 'clean'
): EndgameProgress {
  const cur = loadEndgameProgress();
  const completedIds = cur.completedIds.includes(lessonId)
    ? cur.completedIds
    : [...cur.completedIds, lessonId];
  const prevTier = cur.mastery?.[lessonId];
  const nextTier: LessonMasteryTier = prevTier === 'clean' || tier === 'clean' ? 'clean' : 'assisted';
  const next: EndgameProgress = {
    completedIds,
    attempts: {
      ...cur.attempts,
      [lessonId]: (cur.attempts[lessonId] || 0) + 1,
    },
    mastery: {
      ...(cur.mastery ?? {}),
      [lessonId]: nextTier,
    },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ENDGAME_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export interface PositionalProgress {
  completedIds: string[];
  mastery?: Record<string, LessonMasteryTier>;
}

const POSITIONAL_KEY = 'cloudchess_positional_progress_v1';

export function loadPositionalProgress(): PositionalProgress {
  try {
    if (typeof localStorage === 'undefined') return { completedIds: [], mastery: {} };
    const raw = localStorage.getItem(POSITIONAL_KEY);
    if (!raw) return { completedIds: [], mastery: {} };
    const parsed = JSON.parse(raw) as Partial<PositionalProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
    };
  } catch {
    return { completedIds: [], mastery: {} };
  }
}

export function markPositionalStudyCompleted(
  studyId: string,
  tier: LessonMasteryTier = 'clean'
): PositionalProgress {
  const cur = loadPositionalProgress();
  const completedIds = cur.completedIds.includes(studyId)
    ? cur.completedIds
    : [...cur.completedIds, studyId];
  const prevTier = cur.mastery?.[studyId];
  const nextTier: LessonMasteryTier = prevTier === 'clean' || tier === 'clean' ? 'clean' : 'assisted';
  const next: PositionalProgress = {
    completedIds,
    mastery: {
      ...(cur.mastery ?? {}),
      [studyId]: nextTier,
    },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(POSITIONAL_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export interface TacticsLessonsProgress {
  completedIds: string[];
  mastery?: Record<string, LessonMasteryTier>;
}

const TACTICS_LESSONS_KEY = 'cloudchess_tactics_lessons_v1';

export function loadTacticsProgress(): TacticsLessonsProgress {
  try {
    if (typeof localStorage === 'undefined') return { completedIds: [], mastery: {} };
    const raw = localStorage.getItem(TACTICS_LESSONS_KEY);
    if (!raw) return { completedIds: [], mastery: {} };
    const parsed = JSON.parse(raw) as Partial<TacticsLessonsProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
    };
  } catch {
    return { completedIds: [], mastery: {} };
  }
}

export function markTacticsLessonCompleted(
  lessonId: string,
  tier: LessonMasteryTier = 'clean'
): TacticsLessonsProgress {
  const cur = loadTacticsProgress();
  const completedIds = cur.completedIds.includes(lessonId)
    ? cur.completedIds
    : [...cur.completedIds, lessonId];
  const prevTier = cur.mastery?.[lessonId];
  const nextTier: LessonMasteryTier = prevTier === 'clean' || tier === 'clean' ? 'clean' : 'assisted';
  const next: TacticsLessonsProgress = {
    completedIds,
    mastery: {
      ...(cur.mastery ?? {}),
      [lessonId]: nextTier,
    },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TACTICS_LESSONS_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

export interface OpeningCourseProgress {
  completedChapterIds: string[];
  mastery?: Record<string, LessonMasteryTier>;
}

const COURSE_PROGRESS_KEY = 'cloudchess_course_progress_v1';

export function loadCourseProgress(): OpeningCourseProgress {
  try {
    if (typeof localStorage === 'undefined') return { completedChapterIds: [], mastery: {} };
    const raw = localStorage.getItem(COURSE_PROGRESS_KEY);
    if (!raw) return { completedChapterIds: [], mastery: {} };
    const parsed = JSON.parse(raw) as Partial<OpeningCourseProgress>;
    return {
      completedChapterIds: Array.isArray(parsed.completedChapterIds) ? parsed.completedChapterIds : [],
      mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
    };
  } catch {
    return { completedChapterIds: [], mastery: {} };
  }
}

export function markCourseChapterCompleted(
  chapterId: string,
  tier: LessonMasteryTier = 'clean'
): OpeningCourseProgress {
  const cur = loadCourseProgress();
  const completedChapterIds = cur.completedChapterIds.includes(chapterId)
    ? cur.completedChapterIds
    : [...cur.completedChapterIds, chapterId];
  const prevTier = cur.mastery?.[chapterId];
  const nextTier: LessonMasteryTier = prevTier === 'clean' || tier === 'clean' ? 'clean' : 'assisted';
  const next: OpeningCourseProgress = {
    completedChapterIds,
    mastery: {
      ...(cur.mastery ?? {}),
      [chapterId]: nextTier,
    },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(COURSE_PROGRESS_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
  return next;
}

