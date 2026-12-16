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
  source: 'lichess-live' | 'lichess-db';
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

export interface PuzzleBucketMeta {
  id: string;
  min: number;
  max: number;
  count: number;
  themeCounts: Record<string, number>;
}

export interface PuzzleDbIndex {
  source: string;
  generatedAt: string;
  totalCount: number;
  themes: string[];
  buckets: PuzzleBucketMeta[];
}

type RawPuzzleTuple = [string, number, string, string, number[], number];

export const PUZZLE_THEME_LABELS: Record<string, string> = {
  mix: 'Karışık Taktikler',
  mate: 'Mat Ağı',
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
  { id: 'mate', label: 'Mat Ağı' },
  { id: 'mateIn1', label: '1 Hamlede Mat' },
  { id: 'mateIn2', label: '2 Hamlede Mat' },
  { id: 'mateIn3', label: '3 Hamlede Mat' },
  { id: 'fork', label: 'Çatal' },
  { id: 'pin', label: 'Açmaz' },
  { id: 'skewer', label: 'Şiş' },
  { id: 'hangingPiece', label: 'Boşta Taş' },
  { id: 'trappedPiece', label: 'Sıkışmış Taş' },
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

let indexPromise: Promise<PuzzleDbIndex | null> | null = null;
const bucketCache = new Map<string, RawPuzzleTuple[]>();
let dailyCache: { dateKey: string; item: PuzzleItem } | null = null;

export async function loadPuzzleIndex(): Promise<PuzzleDbIndex | null> {
  if (!indexPromise) {
    indexPromise = fetch('/puzzles/index.json')
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as PuzzleDbIndex;
      })
      .catch(() => null);
  }
  return indexPromise;
}

async function loadPuzzleBucket(bucketId: string): Promise<RawPuzzleTuple[]> {
  const cached = bucketCache.get(bucketId);
  if (cached) return cached;
  try {
    const res = await fetch(`/puzzles/${bucketId}.json`);
    if (!res.ok) return [];
    const data = (await res.json()) as RawPuzzleTuple[];
    bucketCache.set(bucketId, data);
    return data;
  } catch {
    return [];
  }
}

function decodeTuple(
  tuple: RawPuzzleTuple,
  allThemes: string[],
  isDaily = false
): PuzzleItem | null {
  try {
    const [id, rating, prevFen, movesStr, themeIdxArr, plays] = tuple;
    const moves = movesStr.split(/\s+/).filter(Boolean);
    if (moves.length < 2) return null;
    const setupUci = moves[0];
    const solution = moves.slice(1);

    const c = new Chess(prevFen);
    c.move({
      from: setupUci.slice(0, 2),
      to: setupUci.slice(2, 4),
      ...(setupUci[4] ? { promotion: setupUci[4] } : {}),
    });

    return {
      id,
      rating,
      plays,
      themes: themeIdxArr.map((idx) => allThemes[idx]).filter(Boolean),
      prevFen,
      fen: c.fen(),
      lastMove: setupUci,
      solution,
      isDaily,
      source: 'lichess-db',
    };
  } catch {
    return null;
  }
}

export async function fetchDailyPuzzle(signal?: AbortSignal, allowLocalFallback = true): Promise<PuzzleItem | null> {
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
    // Çevrimdışıysa yerel 12.000+ Lichess veritabanından günün indeksine göre seç
  }

  if (signal?.aborted || !allowLocalFallback) return null;
  const index = await loadPuzzleIndex();
  if (!index || index.buckets.length === 0) return null;
  const targetBucket = index.buckets.find((b) => b.id === 'b2') || index.buckets[0];
  const rows = await loadPuzzleBucket(targetBucket.id);
  if (rows.length === 0) return null;
  const daySeed = Math.floor(Date.now() / 86_400_000) % rows.length;
  return decodeTuple(rows[daySeed], index.themes, true);
}

export async function fetchNextPuzzle(
  theme: string,
  difficulty: PuzzleDifficulty,
  excludeIds: Set<string>,
  playerRating = 1500,
  signal?: AbortSignal
): Promise<PuzzleItem | null> {
  const index = await loadPuzzleIndex();

  if (index && index.buckets.length > 0) {
    const targetRating = Math.max(
      700,
      Math.min(
        2600,
        difficulty === 'easier'
          ? playerRating - 250
          : difficulty === 'harder'
            ? playerRating + 250
            : playerRating
      )
    );

    const themeIdx = theme && theme !== 'mix' ? index.themes.indexOf(theme) : -1;

    const sortedBuckets = [...index.buckets].sort((a, b) => {
      const aHas = theme === 'mix' || (a.themeCounts[theme] ?? 0) > 0 ? 0 : 1;
      const bHas = theme === 'mix' || (b.themeCounts[theme] ?? 0) > 0 ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      const midA = (a.min + a.max) / 2;
      const midB = (b.min + b.max) / 2;
      return Math.abs(midA - targetRating) - Math.abs(midB - targetRating);
    });

    for (const bucket of sortedBuckets) {
      if (signal?.aborted) return null;
      const rows = await loadPuzzleBucket(bucket.id);
      if (rows.length === 0) continue;

      let pool =
        themeIdx >= 0 ? rows.filter((r) => r[4].includes(themeIdx)) : rows;
      if (pool.length === 0) continue;

      const fresh = pool.filter((r) => !excludeIds.has(r[0]));
      if (fresh.length > 0) pool = fresh;

      const tight = pool.filter((r) => Math.abs(r[1] - targetRating) <= 200);
      const pickPool = tight.length >= 10 ? tight : pool;
      const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
      if (chosen) {
        const decoded = decodeTuple(chosen, index.themes, false);
        if (decoded) return decoded;
      }
    }
  }

  // Yerel indeks yüklenemezse Lichess canlı API yedeği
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
      if (parsed) return parsed;
    }
  } catch {
    // ignore
  }

  return null;
}

/** Bulmaca Fırtınası için artan zorluk eğrisiyle yerel havuzdan anında bulmaca seçer */
export async function fetchStormPuzzle(
  solvedCount: number,
  excludeIds: Set<string>,
  signal?: AbortSignal
): Promise<PuzzleItem | null> {
  let targetRating: number;
  if (solvedCount <= 3) {
    targetRating = 650 + solvedCount * 80;
  } else if (solvedCount <= 11) {
    targetRating = 950 + (solvedCount - 4) * 75;
  } else if (solvedCount <= 24) {
    targetRating = 1550 + (solvedCount - 12) * 55;
  } else {
    targetRating = Math.min(2650, 2250 + (solvedCount - 25) * 35);
  }

  const index = await loadPuzzleIndex();
  if (index && index.buckets.length > 0) {
    const sortedBuckets = [...index.buckets].sort((a, b) => {
      const midA = (a.min + a.max) / 2;
      const midB = (b.min + b.max) / 2;
      return Math.abs(midA - targetRating) - Math.abs(midB - targetRating);
    });

    for (const bucket of sortedBuckets) {
      if (signal?.aborted) return null;
      const rows = await loadPuzzleBucket(bucket.id);
      if (rows.length === 0) continue;

      const fresh = rows.filter((r) => !excludeIds.has(r[0]));
      const basePool = fresh.length > 0 ? fresh : rows;
      const tight = basePool.filter((r) => Math.abs(r[1] - targetRating) <= 180);
      const pool = tight.length >= 10 ? tight : basePool;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      if (chosen) {
        const decoded = decodeTuple(chosen, index.themes, false);
        if (decoded) return decoded;
      }
    }
  }

  return fetchNextPuzzle('mix', solvedCount < 5 ? 'easier' : 'normal', excludeIds, targetRating, signal);
}

