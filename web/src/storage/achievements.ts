import type { PublicUserProfile } from '../../../shared/protocol';
import type { SavedGame } from './history';
import type { CoordinateBest, PuzzleStats, PuzzleStormStats } from './training';

export interface AchievementDef {
  id: string;
  icon: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  target: number;
}

export interface AchievementStatus {
  def: AchievementDef;
  unlocked: boolean;
  progress: number;
  unlockedAt?: number;
}

export interface AchievementInput {
  profile: PublicUserProfile | null;
  savedGames: SavedGame[];
  puzzleStats: PuzzleStats;
  stormStats: PuzzleStormStats;
  coordBest: CoordinateBest;
  endgameCompletedCount?: number;
}

const STORAGE_KEY = 'cloudchess_achievements_v1';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_game',
    icon: '♟️',
    titleTr: 'İlk Hamle',
    titleEn: 'First Game',
    descTr: 'İlk satranç maçını tamamla.',
    descEn: 'Complete your first chess match.',
    target: 1,
  },
  {
    id: 'first_win',
    icon: '🏆',
    titleTr: 'İlk Zafer',
    titleEn: 'First Victory',
    descTr: 'İlk galibiyetini al.',
    descEn: 'Win your first game.',
    target: 1,
  },
  {
    id: 'first_mate',
    icon: '👑',
    titleTr: 'İlk Mat',
    titleEn: 'First Checkmate',
    descTr: 'Rakibini şah mat ederek kazan.',
    descEn: 'Win a game by checkmate.',
    target: 1,
  },
  {
    id: 'games_10',
    icon: '⚔️',
    titleTr: 'Masa Müdavimi',
    titleEn: 'Board Regular',
    descTr: '10 maç tamamla.',
    descEn: 'Complete 10 games.',
    target: 10,
  },
  {
    id: 'rating_1600',
    icon: '📈',
    titleTr: 'Usta Adayı',
    titleEn: 'Rising Star',
    descTr: '1600 ELO puanına ulaş.',
    descEn: 'Reach 1600 ELO rating.',
    target: 1600,
  },
  {
    id: 'puzzle_10',
    icon: '🧩',
    titleTr: 'Taktik Avcısı',
    titleEn: 'Tactics Hunter',
    descTr: '10 taktik bulmaca çöz.',
    descEn: 'Solve 10 tactical puzzles.',
    target: 10,
  },
  {
    id: 'puzzle_streak_5',
    icon: '⚡',
    titleTr: 'Keskin Göz',
    titleEn: 'Sharp Eye',
    descTr: 'Arka arkaya 5 bulmaca çöz.',
    descEn: 'Solve 5 puzzles in a row.',
    target: 5,
  },
  {
    id: 'daily_streak_3',
    icon: '🔥',
    titleTr: 'Günlük Rutin',
    titleEn: 'Daily Habit',
    descTr: '3 gün üst üste günün bulmacasını çöz.',
    descEn: 'Solve the daily puzzle 3 days in a row.',
    target: 3,
  },
  {
    id: 'storm_15',
    icon: '🌪️',
    titleTr: 'Fırtına Ustası',
    titleEn: 'Storm Master',
    descTr: 'Bulmaca Fırtınasında 15 puana ulaş.',
    descEn: 'Score 15 in Puzzle Storm.',
    target: 15,
  },
  {
    id: 'accuracy_90',
    icon: '🎯',
    titleTr: 'Hassas Oyun',
    titleEn: 'Precision Play',
    descTr: 'Analiz edilmiş bir maçta %90+ doğruluk yakala.',
    descEn: 'Reach 90%+ accuracy in an analyzed game.',
    target: 90,
  },
  {
    id: 'endgame_5',
    icon: '🏰',
    titleTr: 'Oyunsonu Çırağı',
    titleEn: 'Endgame Apprentice',
    descTr: '5 interaktif oyunsonu dersini tamamla.',
    descEn: 'Complete 5 interactive endgame lessons.',
    target: 5,
  },
  {
    id: 'endgame_all',
    icon: '💎',
    titleTr: 'Oyunsonu Ustası',
    titleEn: 'Endgame Master',
    descTr: '16 oyunsonu dersinin tamamını çöz.',
    descEn: 'Master all 16 interactive endgame lessons.',
    target: 16,
  },
];

function computeProgress(id: string, input: AchievementInput): number {
  const totalGames = Math.max(input.profile?.stats.gamesPlayed ?? 0, input.savedGames.length);
  const wins = input.profile?.stats.wins ?? 0;
  const rating = input.profile?.rating.rating ?? 1500;
  const hasMate = input.savedGames.some(
    (g) =>
      g.termination === 'checkmate' ||
      g.pgn.includes('#')
  );
  const maxAcc = input.savedGames.reduce((m, g) => {
    const best = Math.max(g.whiteAccuracy ?? 0, g.blackAccuracy ?? 0);
    return Math.max(m, best);
  }, 0);
  const endgameCompleted = input.endgameCompletedCount ?? 0;

  switch (id) {
    case 'first_game':
      return Math.min(1, totalGames);
    case 'first_win':
      return Math.min(1, wins || (input.savedGames.some((g) => g.result === '1-0' || g.result === '0-1') ? 1 : 0));
    case 'first_mate':
      return hasMate ? 1 : 0;
    case 'games_10':
      return Math.min(10, totalGames);
    case 'rating_1600':
      return Math.min(1600, totalGames > 0 ? rating : 0);
    case 'puzzle_10':
      return Math.min(10, input.puzzleStats.solved);
    case 'puzzle_streak_5':
      return Math.min(5, input.puzzleStats.bestStreak);
    case 'daily_streak_3':
      return Math.min(3, Math.max(input.puzzleStats.bestDailyStreak ?? 0, input.puzzleStats.dailyStreak ?? 0));
    case 'storm_15':
      return Math.min(15, input.stormStats.bestScore);
    case 'accuracy_90':
      return Math.min(90, Math.round(maxAcc));
    case 'endgame_5':
      return Math.min(5, endgameCompleted);
    case 'endgame_all':
      return Math.min(16, endgameCompleted);
    default:
      return 0;
  }
}

export function evaluateAchievements(
  input: AchievementInput,
  persisted: Record<string, number> = {},
  now = Date.now()
): {
  items: AchievementStatus[];
  newlyUnlocked: AchievementDef[];
  nextPersisted: Record<string, number>;
} {
  const nextPersisted: Record<string, number> = { ...persisted };
  const newlyUnlocked: AchievementDef[] = [];

  const items: AchievementStatus[] = ACHIEVEMENTS.map((def) => {
    const progress = computeProgress(def.id, input);
    const alreadyTs = nextPersisted[def.id];
    const unlocked = Boolean(alreadyTs) || progress >= def.target;
    if (unlocked && !alreadyTs) {
      nextPersisted[def.id] = now;
      newlyUnlocked.push(def);
    }
    return {
      def,
      unlocked,
      progress: unlocked ? def.target : progress,
      unlockedAt: nextPersisted[def.id],
    };
  });

  return { items, newlyUnlocked, nextPersisted };
}

export function loadPersistedAchievements(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export function syncAchievements(input: AchievementInput): {
  items: AchievementStatus[];
  newlyUnlocked: AchievementDef[];
} {
  const prev = loadPersistedAchievements();
  const { items, newlyUnlocked, nextPersisted } = evaluateAchievements(input, prev);
  if (newlyUnlocked.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPersisted));
    } catch {
      // ignore
    }
  }
  return { items, newlyUnlocked };
}
