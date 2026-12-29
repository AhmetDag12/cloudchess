import { bucketDistance } from './adaptivePuzzles.ts';
import { uiText } from '../i18n/language.ts';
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
  middlegameCounts?: Record<string, number>;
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
  get mix() { return uiText("Karışık Taktikler", "Mixed tactics"); },
  get mate() { return uiText("Mat Ağı", "Mating net"); },
  get mateIn1() { return uiText("1 Hamlede Mat", "Mate in one"); },
  get mateIn2() { return uiText("2 Hamlede Mat", "Mate in two"); },
  get mateIn3() { return uiText("3 Hamlede Mat", "Mate in three"); },
  get mateIn4() { return uiText("4 Hamlede Mat", "Mate in four"); },
  get mateIn5() { return uiText("5 Hamlede Mat", "Mate in five"); },
  get fork() { return uiText("Çatal", "Fork"); },
  get pin() { return uiText("Açmaz", "Pin"); },
  get skewer() { return uiText("Şiş", "Skewer"); },
  get discoveredAttack() { return uiText("Açarak Saldırı", "Discovered attack"); },
  get discoveredCheck() { return uiText("Açarak Şah", "Discovered check"); },
  get sacrifice() { return uiText("Fedâ", "Sacrifice"); },
  get backRankMate() { return uiText("Arka Sıra Matı", "Back rank mate"); },
  get smotheredMate() { return uiText("Boğmaca Matı", "Smothered mate"); },
  get hangingPiece() { return uiText("Boşta Taş", "Hanging piece"); },
  get trappedPiece() { return uiText("Sıkışmış Taş", "Trapped piece"); },
  get deflection() { return uiText("Saptırma", "Deflection"); },
  get attraction() { return uiText("Cezbetme", "Attraction"); },
  get endgame() { return uiText("Oyunsonu", "Endgame"); },
  get rookEndgame() { return uiText("Kale Oyunsonu", "Rook endgame"); },
  get pawnEndgame() { return uiText("Piyon Oyunsonu", "Pawn endgame"); },
  get bishopEndgame() { return uiText("Fil Oyunsonu", "Bishop endgame"); },
  get knightEndgame() { return uiText("At Oyunsonu", "Knight endgame"); },
  get queenEndgame() { return uiText("Vezir Oyunsonu", "Queen endgame"); },
  get queenRookEndgame() { return uiText("Vezir-Kale Oyunsonu", "Queen & rook endgame"); },
  get promotion() { return uiText("Terfi", "Promotion"); },
  get underPromotion() { return uiText("Düşük Terfi", "Underpromotion"); },
  get defensiveMove() { return uiText("Savunma Hamlesi", "Defensive move"); },
  get quietMove() { return uiText("Sessiz Hamle", "Quiet move"); },
  get opening() { return uiText("Açılış", "Opening"); },
  get middlegame() { return uiText("Oyun ortası", "Middlegame"); },
  get crushing() { return uiText("Ezici Üstünlük", "Decisive advantage"); },
  get advantage() { return uiText("Üstünlük", "Advantage"); },
  get kingsideAttack() { return uiText("Şah Kanadı Hücumu", "Kingside attack"); },
  get queensideAttack() { return uiText("Vezir Kanadı Hücumu", "Queenside attack"); },
  get short() { return uiText("Kısa", "Short"); },
  get long() { return uiText("Uzun", "Long"); },
  get veryLong() { return uiText("Çok Uzun", "Very long"); },
  get oneMove() { return uiText("Tek Hamle", "One move"); },
  get advancedPawn() { return uiText("İlerlemiş Piyon", "Advanced pawn"); },
  get interference() { return uiText("Araya Girme", "Interference"); },
  get xRayAttack() { return uiText("X-Ray Saldırısı", "X-ray attack"); },
  zugzwang: 'Zugzwang',
  get clearance() { return uiText("Alan Açma", "Clearance"); },
  get doubleCheck() { return uiText("Çifte Şah", "Double check"); },
  get exposedKing() { return uiText("Açıkta Şah", "Exposed king"); },
  get capturingDefender() { return uiText("Savunucuyu Alma", "Remove the defender"); },
  get equality() { return uiText("Eşitlik", "Equality"); },
  get intermezzo() { return uiText("Ara Hamle", "Intermezzo"); },
  get enPassant() { return uiText("Geçerken Alma", "En passant"); },
  get castling() { return uiText("Rok", "Castling"); },
  get attackingF2F7() { return uiText("f2/f7 Saldırısı", "Attacking f2/f7"); },
  get master() { return uiText("Usta Maçı", "Master game"); },
  get masterVsMaster() { return uiText("Usta vs Usta", "Master vs Master"); },
  get superGM() { return uiText("Süper GM Maçı", "Super GM game"); },
  get operaMate() { return uiText("Opera Matı", "Opera mate"); },
  get cornerMate() { return uiText("Köşe Matı", "Corner mate"); },
  get hookMate() { return uiText("Kanca Matı", "Hook mate"); },
  get swallowstailMate() { return uiText("Kırlangıç Kuyruğu Matı", "Swallow's tail mate"); },
  get arabianMate() { return uiText("Arap Matı", "Arabian mate"); },
  get epauletteMate() { return uiText("Apolet Matı", "Epaulette mate"); },
  get pillsburysMate() { return uiText("Pillsbury Matı", "Pillsbury's mate"); },
  get vukovicMate() { return uiText("Vuković Matı", "Vuković mate"); },
  get morphysMate() { return uiText("Morphy Matı", "Morphy's mate"); },
  get dovetailMate() { return uiText("Kırlangıç Matı", "Dovetail mate"); },
  get triangleMate() { return uiText("Üçgen Matı", "Triangle mate"); },
  get balestraMate() { return uiText("Balestra Matı", "Balestra mate"); },
  get killBoxMate() { return uiText("Kapan Matı", "Kill box mate"); },
  get anastasiaMate() { return uiText("Anastasia Matı", "Anastasia's mate"); },
  get blindSwineMate() { return uiText("Kör Domuz Matı", "Blind swine mate"); },
  get bodenMate() { return uiText("Boden Matı", "Boden's mate"); },
  get doubleBishopMate() { return uiText("Çifte Fil Matı", "Double bishop mate"); },
  get collinearMove() { return uiText("Aynı Hat Hamlesi", "Collinear move"); },
};

export const PUZZLE_FILTER_THEMES: Array<{ id: string; label: string }> = [
  { id: 'mix', get label() { return uiText("Karışık", "Mixed"); } },
  { id: 'mate', get label() { return uiText("Mat Ağı", "Mating net"); } },
  { id: 'mateIn1', get label() { return uiText("1 Hamlede Mat", "Mate in one"); } },
  { id: 'mateIn2', get label() { return uiText("2 Hamlede Mat", "Mate in two"); } },
  { id: 'mateIn3', get label() { return uiText("3 Hamlede Mat", "Mate in three"); } },
  { id: 'fork', get label() { return uiText("Çatal", "Fork"); } },
  { id: 'pin', get label() { return uiText("Açmaz", "Pin"); } },
  { id: 'skewer', get label() { return uiText("Şiş", "Skewer"); } },
  { id: 'hangingPiece', get label() { return uiText("Boşta Taş", "Hanging piece"); } },
  { id: 'trappedPiece', get label() { return uiText("Sıkışmış Taş", "Trapped piece"); } },
  { id: 'sacrifice', get label() { return uiText("Fedâ", "Sacrifice"); } },
  { id: 'backRankMate', get label() { return uiText("Arka Sıra Matı", "Back rank mate"); } },
  { id: 'smotheredMate', get label() { return uiText("Boğmaca Matı", "Smothered mate"); } },
  { id: 'discoveredAttack', get label() { return uiText("Açarak Saldırı", "Discovered attack"); } },
  { id: 'endgame', get label() { return uiText("Oyunsonu", "Endgame"); } },
  { id: 'promotion', get label() { return uiText("Terfi", "Promotion"); } },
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
const bucketCache = new Map<string, Promise<RawPuzzleTuple[]>>();
let dailyCache: { dateKey: string; item: PuzzleItem } | null = null;

export async function loadPuzzleIndex(): Promise<PuzzleDbIndex | null> {
  if (!indexPromise) {
    indexPromise = fetch('/puzzles/index.json')
      .then(async (res) => {
        if (!res.ok) return null;
        const index = (await res.json()) as PuzzleDbIndex;
        return Array.isArray(index?.themes) && Array.isArray(index.buckets) && index.buckets.length
          ? index : null;
      })
      .catch(() => null)
      .then(index => {
        // A temporary failure must not disable local training until a reload.
        if (!index) indexPromise = null;
        return index;
      });
  }
  return indexPromise;
}

async function loadPuzzleBucket(bucketId: string): Promise<RawPuzzleTuple[]> {
  const cached = bucketCache.get(bucketId);
  if (cached) return cached;
  // Training, Storm and the daily card may request the same bucket concurrently.
  const pending = fetch(`/puzzles/${bucketId}.json`)
    .then(async res => {
      if (!res.ok) return [];
      const rows: RawPuzzleTuple[] = await res.json();
      return Array.isArray(rows) ? rows : [];
    })
    .catch(() => [])
    .then(rows => {
      if (!rows.length) bucketCache.delete(bucketId);
      return rows;
    });
  bucketCache.set(bucketId, pending);
  return pending;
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
    // Çevrimdışıysa yerel Lichess veritabanından günün indeksine göre seç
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

export async function fetchPuzzleExample({ bucket, id }: {bucket: string, id: string}): Promise<PuzzleItem | null> {
  const index = await loadPuzzleIndex();
  if (!index?.buckets.some(b => b.id === bucket)) return null;
  const row = (await loadPuzzleBucket(bucket)).find(r => r[0] === id);
  return row ? decodeTuple(row, index.themes) : null;
}

// Compound filters are local only. Never send a synthetic angle to Lichess.
export function puzzleThemeParts(theme: string) {
  return !theme || theme === 'mix' ? [] :
    theme.startsWith('middlegame-') ? ['middlegame', theme.slice('middlegame-'.length)] : [theme];
}

export async function fetchNextPuzzle(
  theme: string,
  difficulty: PuzzleDifficulty,
  excludeIds: Set<string>,
  playerRating = 1500,
  signal?: AbortSignal,
  adaptiveRating?: number
): Promise<PuzzleItem | null> {
  const index = await loadPuzzleIndex();
  const parts = puzzleThemeParts(theme);

  if (index && index.buckets.length > 0) {
    const targetRating = adaptiveRating ?? Math.max(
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

    const codes = parts.map(part => index.themes.indexOf(part));
    const hasTheme = (bucket: PuzzleBucketMeta) => parts.length === 2 && bucket.middlegameCounts
      ? (bucket.middlegameCounts[parts[1]] ?? 0) > 0
      : parts.every(part => (bucket.themeCounts[part] ?? 0) > 0);

    const sortedBuckets = [...index.buckets].sort((a, b) => {
      const aHas = hasTheme(a) ? 0 : 1;
      const bHas = hasTheme(b) ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      if (adaptiveRating !== undefined) return bucketDistance(a, targetRating) - bucketDistance(b, targetRating);
      const midA = (a.min + a.max) / 2;
      const midB = (b.min + b.max) / 2;
      return Math.abs(midA - targetRating) - Math.abs(midB - targetRating);
    });

    let repeat: PuzzleItem | null = null;
    for (const bucket of sortedBuckets) {
      if (signal?.aborted) return null;
      const rows = await loadPuzzleBucket(bucket.id);
      if (rows.length === 0) continue;

      let pool = codes.length ? rows.filter(row => codes.every(code => row[4].includes(code))) : rows;
      if (pool.length === 0) continue;

      const fresh = pool.filter((r) => !excludeIds.has(r[0]));
      if (adaptiveRating !== undefined) {
        const nearest = (fresh.length ? fresh : pool.slice())
          .sort((a,b) => Math.abs(a[1]-targetRating) - Math.abs(b[1]-targetRating)).slice(0, 30);
        const item = decodeTuple(nearest[Math.floor(Math.random()*nearest.length)], index.themes, false);
        if (!item) continue;
        if (fresh.length) return item;
        repeat ??= item;
        continue;
      }
      if (fresh.length > 0) pool = fresh;

      const tight = pool.filter((r) => Math.abs(r[1] - targetRating) <= 200);
      const pickPool = tight.length >= 10 ? tight : pool;
      const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
      if (chosen) {
        const decoded = decodeTuple(chosen, index.themes, false);
        if (!decoded) continue;
        if (fresh.length || parts.length < 2) return decoded;
        repeat ??= decoded;
      }
    }
    if (repeat) return repeat;
  }

  if (parts.length > 1) return null;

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

