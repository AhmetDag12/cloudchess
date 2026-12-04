import { Chess } from 'chess.js';

export interface PuzzleItem {
  id: string;
  rating: number;
  plays?: number;
  themes: string[];
  prevFen: string;
  fen: string;
  lastMove: string; // UCI örn: h8g7
  solution: string[]; // UCI dizisi
  gameId?: string;
  pgn?: string;
  isDaily?: boolean;
  source: 'lichess-live' | 'offline-pack';
}

export interface LichessPuzzleResponse {
  game: {
    id: string;
    pgn: string;
    clock?: string;
    perf?: { name?: string };
    players?: Array<{ name: string; color: string; rating?: number }>;
  };
  puzzle: {
    id: string;
    rating: number;
    plays?: number;
    solution: string[];
    themes: string[];
    initialPly: number;
  };
}

export const PUZZLE_THEME_LABELS: Record<string, string> = {
  mix: 'Karışık Taktikler',
  mateIn1: '1 Hamlede Mat',
  mateIn2: '2 Hamlede Mat',
  mateIn3: '3 Hamlede Mat',
  fork: 'Çatal',
  pin: 'Açmaz',
  skewer: 'Şiş',
  discoveredAttack: 'Açarak Saldırı',
  sacrifice: 'Fedâ',
  backRankMate: 'Arka Sıra Matı',
  smotheredMate: 'Boğmaca Matı',
  hangingPiece: 'Boşta Taş',
  trappedPiece: 'Sıkışmış Taş',
  deflection: 'Saptırma',
  attraction: 'Cezbetme',
  endgame: 'Oyunsonu',
  rookEndgame: 'Kale Oyunsonu',
  pawnEndgame: 'Piyon Oyunsonu',
  promotion: 'Terfi',
  defensiveMove: 'Savunma Hamlesi',
  quietMove: 'Sessiz Hamle',
  opening: 'Açılış',
  middlegame: 'Oyunortası',
  crushing: 'Ezici Üstünlük',
  advantage: 'Üstünlük',
  kingsideAttack: 'Şah Kanadı Hücumu',
  queensideAttack: 'Vezir Kanadı Hücumu',
  short: 'Kısa',
  long: 'Uzun',
  veryLong: 'Çok Uzun',
  oneMove: 'Tek Hamle',
  advancedPawn: 'İlerlemiş Piyon',
  interference: 'Araya Girme',
  xRayAttack: 'X-Ray Saldırısı',
  zugzwang: 'Zugzwang',
  clearance: 'Alan Açma',
  doubleCheck: 'Çifte Şah',
  exposedKing: 'Açıkta Şah',
  capturingDefender: 'Savunucuyu Alma',
  equality: 'Eşitlik',
};

export const PUZZLE_FILTER_THEMES: Array<{ id: string; label: string }> = [
  { id: 'mix', label: 'Karışık' },
  { id: 'mateIn1', label: '1 Hamlede Mat' },
  { id: 'mateIn2', label: '2 Hamlede Mat' },
  { id: 'mateIn3', label: '3 Hamlede Mat' },
  { id: 'fork', label: 'Çatal' },
  { id: 'pin', label: 'Açmaz' },
  { id: 'skewer', label: 'Şiş' },
  { id: 'sacrifice', label: 'Fedâ' },
  { id: 'backRankMate', label: 'Arka Sıra Matı' },
  { id: 'smotheredMate', label: 'Boğmaca Matı' },
  { id: 'discoveredAttack', label: 'Açarak Saldırı' },
  { id: 'endgame', label: 'Oyunsonu' },
  { id: 'promotion', label: 'Terfi' },
];

export type PuzzleDifficulty = 'easier' | 'normal' | 'harder';

export function themeLabelTr(theme: string): string {
  return PUZZLE_THEME_LABELS[theme] || theme;
}

export function parseLichessPuzzle(
  raw: LichessPuzzleResponse,
  isDaily = false
): PuzzleItem | null {
  try {
    const replay = new Chess();
    const tokens = raw.game.pgn.trim().split(/\s+/).filter(Boolean);
    const ply = raw.puzzle.initialPly;
    for (let i = 0; i < ply; i++) {
      replay.move(tokens[i]);
    }
    const prevFen = replay.fen();
    const last = replay.move(tokens[ply]);
    if (!last) return null;
    const fen = replay.fen();

    // Çözümün ilk hamlesi geçerli mi kontrol et
    const verify = new Chess(fen);
    const first = raw.puzzle.solution[0];
    if (!first || first.length < 4) return null;
    verify.move({
      from: first.slice(0, 2),
      to: first.slice(2, 4),
      promotion: first[4] || undefined,
    });

    return {
      id: raw.puzzle.id,
      rating: raw.puzzle.rating,
      plays: raw.puzzle.plays,
      themes: raw.puzzle.themes,
      prevFen,
      fen,
      lastMove: `${last.from}${last.to}${last.promotion ?? ''}`,
      solution: raw.puzzle.solution,
      gameId: raw.game.id,
      pgn: raw.game.pgn,
      isDaily,
      source: 'lichess-live',
    };
  } catch {
    return null;
  }
}

let offlineCache: PuzzleItem[] | null = null;
let dailyCache: { dateKey: string; item: PuzzleItem } | null = null;

export async function loadOfflinePuzzles(): Promise<PuzzleItem[]> {
  if (offlineCache) return offlineCache;
  try {
    const res = await fetch('/puzzles.json');
    if (!res.ok) return [];
    const data = (await res.json()) as {
      puzzles?: Array<Omit<PuzzleItem, 'source'>>;
    };
    offlineCache = (data.puzzles ?? []).map((p) => ({ ...p, source: 'offline-pack' }));
    return offlineCache;
  } catch {
    return [];
  }
}

export async function fetchDailyPuzzle(signal?: AbortSignal): Promise<PuzzleItem | null> {
  const dateKey = new Date().toISOString().slice(0, 10);
  if (dailyCache && dailyCache.dateKey === dateKey) return dailyCache.item;

  try {
    const res = await fetch('https://lichess.org/api/puzzle/daily', {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (res.ok) {
      const raw = (await res.json()) as LichessPuzzleResponse;
      const parsed = parseLichessPuzzle(raw, true);
      if (parsed) {
        dailyCache = { dateKey, item: parsed };
        return parsed;
      }
    }
  } catch {
    // Çevrimdışıysa paketten günün indeksine göre seç
  }

  const pack = await loadOfflinePuzzles();
  if (pack.length === 0) return null;
  const daySeed = Math.floor(Date.now() / 86_400_000) % pack.length;
  return { ...pack[daySeed], isDaily: true };
}

export async function fetchNextPuzzle(
  theme: string,
  difficulty: PuzzleDifficulty,
  excludeIds: Set<string>,
  signal?: AbortSignal
): Promise<PuzzleItem | null> {
  try {
    const params = new URLSearchParams();
    if (theme && theme !== 'mix') params.set('angle', theme);
    params.set('difficulty', difficulty);
    const res = await fetch(`https://lichess.org/api/puzzle/next?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      signal,
    });
    if (res.ok) {
      const raw = (await res.json()) as LichessPuzzleResponse;
      const parsed = parseLichessPuzzle(raw, false);
      if (parsed && !excludeIds.has(parsed.id)) return parsed;
      if (parsed) return parsed;
    }
  } catch {
    // Çevrimdışı yedek
  }

  const pack = await loadOfflinePuzzles();
  if (pack.length === 0) return null;

  let pool =
    theme && theme !== 'mix' ? pack.filter((p) => p.themes.includes(theme)) : [...pack];
  if (pool.length === 0) pool = [...pack];

  // Zorluk aralığına göre daralt
  const sorted = [...pool].sort((a, b) => a.rating - b.rating);
  const third = Math.max(1, Math.floor(sorted.length / 3));
  let bucket = sorted;
  if (difficulty === 'easier') bucket = sorted.slice(0, third * 2);
  else if (difficulty === 'harder') bucket = sorted.slice(Math.max(0, sorted.length - third * 2));

  const fresh = bucket.filter((p) => !excludeIds.has(p.id));
  const pickFrom = fresh.length > 0 ? fresh : bucket;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)] ?? null;
}
