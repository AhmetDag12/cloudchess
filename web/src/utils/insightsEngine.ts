import type { PieceLetter, StoredGameRecord } from '../storage/idb.ts';

export interface AccuracyTrendPoint {
  gameId: string;
  date: string;
  accuracy: number;
  movingAvg5?: number;
  opening: string;
  result: string;
  source: string;
}

export interface TacticalBlindSpot {
  motif: string;
  puzzleTheme: string;
  count: number;
  avgWinDrop: number;
  sampleGameId?: string;
  samplePly?: number;
  sampleWhiteName?: string;
  sampleBlackName?: string;
  samplePgn?: string;
  sampleFen?: string;
  sampleOpening?: string;
}

export interface OpeningInsightStat {
  name: string;
  eco: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  avgAccuracy: number | null;
  avgOpeningExitCp: number | null;
  sampleGameId?: string;
  gameIds: string[];
}

export interface TimePressureInsight {
  hasData: boolean;
  lowClockMoves: number;
  lowClockMistakes: number;
  lowClockRate: number;
  normalMoves: number;
  normalMistakes: number;
  normalRate: number;
  multiplier: number | null;
}

export interface AdvantageConversionInsight {
  opportunities: number;
  converted: number;
  rate: number | null;
  lowSample?: boolean;
  sampleGameIds?: string[];
}

export interface ResourcefulnessInsight {
  opportunities: number;
  saved: number;
  rate: number | null;
  lowSample?: boolean;
  sampleGameIds?: string[];
}

export interface PieceAccuracyItem {
  piece: PieceLetter;
  moves: number;
  errors: number;
  accuracy: number | null;
}

export interface TimeBehaviorInsight {
  hasData: boolean;
  fastMistakes: number;
  lowClockMistakes: number;
  phaseTimePct: [number, number, number] | null;
}

export interface TerminationBucket {
  wins: number;
  losses: number;
  draws: number;
  total: number;
}

export interface TerminationSplitInsight {
  hasData: boolean;
  checkmate: TerminationBucket;
  resign: TerminationBucket;
  timeout: TerminationBucket;
  draw: TerminationBucket;
  other: TerminationBucket;
}

export interface RatingBandRow {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  scoreRate: number | null;
  avgAccuracy: number | null;
}

export interface OpponentBandInsight {
  hasData: boolean;
  lower: RatingBandRow;
  equal: RatingBandRow;
  higher: RatingBandRow;
}

export interface TiltInsight {
  hasData: boolean;
  normalGames: number;
  normalScoreRate: number | null;
  afterLossGames: number;
  afterLossScoreRate: number | null;
  afterStreakGames: number;
  afterStreakScoreRate: number | null;
  lowSample?: boolean;
  sampleGameIds?: string[];
}

export interface BestMomentHighlight {
  gameId: string;
  date: string;
  ply: number;
  classification: 'Brilliant' | 'Great';
  san: string;
  motif?: string;
  textTr?: string;
  textEn?: string;
  pgn: string;
  initialFen?: string;
  whiteName?: string;
  blackName?: string;
  opening?: string;
}

export type InsightDateRange = 'all' | '7d' | '30d' | '90d';
export type InsightSpeedFilter = 'all' | 'bullet' | 'blitz' | 'rapid' | 'classical';

export interface InsightFilterState {
  dateRange: InsightDateRange;
  source: 'all' | StoredGameRecord['source'];
  color: 'all' | 'w' | 'b';
  speed: InsightSpeedFilter;
}

export interface PersonalInsightsReport {
  totalGames: number;
  analyzedGames: number;
  deepAnalyzedGames: number;
  evalSummaryGames: number;
  unanalyzedGames: number;
  avgAccuracy: number | null;
  accuracyTrend: AccuracyTrendPoint[];
  phaseSamples: Record<'opening'|'middlegame'|'endgame',number>;
  phaseAverages: {
    opening: number | null;
    middlegame: number | null;
    endgame: number | null;
  };
  weakestPhase: 'opening' | 'middlegame' | 'endgame' | null;
  topMistakeMotifs: TacticalBlindSpot[];
  timePressure: TimePressureInsight;
  advantageConversion: AdvantageConversionInsight;
  resourcefulness: ResourcefulnessInsight;
  pieceAccuracy: PieceAccuracyItem[];
  weakestPiece: PieceLetter | null;
  timeBehavior: TimeBehaviorInsight;
  terminationSplit: TerminationSplitInsight;
  opponentBands: OpponentBandInsight;
  tilt: TiltInsight;
  openingsWhite: OpeningInsightStat[];
  openingsBlack: OpeningInsightStat[];
  classTotals: Record<import('../engine/analyzer.ts').MoveClass, number>;
  totalClassifiedMoves: number;
  brilliantCount: number;
  greatCount: number;
  bestMoments: BestMomentHighlight[];
}

export interface WeeklyPlanDay {
  dayIndex: number;
  dateIso: string;
  theme: string;
  targetCount: number;
  completedCount: number;
}

export interface WeeklyPuzzlePlan {
  personalized?: boolean;
  createdAtIso: string;
  days: WeeklyPlanDay[];
}

const WEEKLY_PLAN_KEY = 'cloudchess_weekly_plan_v1';
function weeklyPlanKey(owner?: string): string {
  const clean = (owner || '').trim();
  return clean && clean !== 'guest' ? `${WEEKLY_PLAN_KEY}.${clean}` : WEEKLY_PLAN_KEY;
}
const FALLBACK_THEMES = [
  'fork',
  'pin',
  'hangingPiece',
  'backRankMate',
  'endgame',
  'mate',
  'skewer',
];

export function resolveUserColor(
  g: Partial<StoredGameRecord>,
  normalizedNames: Set<string>
): 'w' | 'b' | null {
  if (g.userColor === null) return null;
  if (g.userColor === 'w' || g.userColor === 'b') return g.userColor;
  const wLower = (g.whiteName || '').trim().toLowerCase();
  const bLower = (g.blackName || '').trim().toLowerCase();
  if (g.userUsername) {
    const u = g.userUsername.trim().toLowerCase();
    if (u && bLower === u && wLower !== u) return 'b';
    if (u && wLower === u && bLower !== u) return 'w';
  }
  if (normalizedNames.size > 0) {
    const wMatch = normalizedNames.has(wLower);
    const bMatch = normalizedNames.has(bLower);
    if (bMatch && !wMatch) return 'b';
    if (wMatch && !bMatch) return 'w';
  }
  if (g.source === 'bot' || g.roomCode === 'MAIA' || g.id?.startsWith('BOT_')) {
    if (wLower.startsWith('maia') && !bLower.startsWith('maia')) return 'b';
    if (bLower.startsWith('maia') && !wLower.startsWith('maia')) return 'w';
  }
  return null;
}

function outcomeForColor(result: string, color: 'w' | 'b'): 'win' | 'draw' | 'loss' | null {
  if (result === '1-0') return color === 'w' ? 'win' : 'loss';
  if (result === '0-1') return color === 'b' ? 'win' : 'loss';
  if (result === '1/2-1/2') return 'draw';
  return null;
}

function splitOpeningLabel(g: StoredGameRecord): { eco: string; name: string } {
  const sumEco = g.analysisSummary?.openingEco;
  const sumName = g.analysisSummary?.openingName;
  if (sumName) {
    return { eco: sumEco || g.eco || '', name: sumName };
  }
  const raw = (g.opening || '').trim();
  if (!raw) return { eco: g.eco || '', name: '' };
  const m = raw.match(/^([A-E]\d\d)\s+(?:•\s*)?(.+)$/);
  if (m) {
    return { eco: g.eco || m[1], name: m[2].trim() };
  }
  return { eco: g.eco || '', name: raw };
}

export function inferGameSpeed(g: StoredGameRecord): InsightSpeedFilter | null {
  const m = g.pgn?.match(/\[TimeControl\s+"([^"]+)"\]/i);
  const raw = m?.[1]?.trim();
  if (!raw || raw === '-' || raw === '?') return null;
  const parts = raw.split('+');
  const base = Number(parts[0]);
  const inc = Number(parts[1] || 0);
  if (!Number.isFinite(base) || base <= 0) return null;
  const est = base + inc * 40;
  if (est < 180) return 'bullet';
  if (est < 480) return 'blitz';
  if (est < 1500) return 'rapid';
  return 'classical';
}

export function filterInsightGames(
  games: StoredGameRecord[],
  filter: InsightFilterState,
  userNames: string[] = [],
  now = Date.now()
): StoredGameRecord[] {
  const normalizedNames = new Set(userNames.map((n) => n.trim().toLowerCase()).filter(Boolean));
  const cutoffMs =
    filter.dateRange === '7d'
      ? now - 7 * 86400_000
      : filter.dateRange === '30d'
        ? now - 30 * 86400_000
        : filter.dateRange === '90d'
          ? now - 90 * 86400_000
          : -Infinity;

  return games.filter((g) => {
    if (cutoffMs > -Infinity) {
      const ts = Date.parse(g.date);
      if (!Number.isFinite(ts) || ts < cutoffMs) return false;
    }
    if (filter.source !== 'all' && g.source !== filter.source) return false;
    if (filter.color !== 'all') {
      const color = resolveUserColor(g, normalizedNames);
      if (color !== filter.color) return false;
    }
    if (filter.speed !== 'all') {
      if (inferGameSpeed(g) !== filter.speed) return false;
    }
    return true;
  });
}

export function computePersonalInsights(
  games: StoredGameRecord[],
  userNames: string[] = []
): PersonalInsightsReport {
  const normalizedNames = new Set(
    userNames.map((n) => n.trim().toLowerCase()).filter(Boolean)
  );

  // Tarihe gore eskiden yeniye sirala (trend grafigi icin tutarli zaman sirasi)
  const chronological = [...games].sort((a, b) => {
    const ta = Date.parse(a.date) || 0;
    const tb = Date.parse(b.date) || 0;
    return ta - tb;
  });

  let totalGames = 0;
  let analyzedGames = 0;
  let deepAnalyzedGames = 0;
  let evalSummaryGames = 0;
  let accSum = 0;
  let accCount = 0;
  const trend: AccuracyTrendPoint[] = [];

  const phaseAcc = {
    opening: { sum: 0, count: 0 },
    middlegame: { sum: 0, count: 0 },
    endgame: { sum: 0, count: 0 },
  };

  let lowClockMoves = 0;
  let lowClockMistakes = 0;
  let normalMoves = 0;
  let normalMistakes = 0;

  const motifMap = new Map<
    string,
    {
      motif: string;
      puzzleTheme: string;
      count: number;
      winDropSum: number;
      worstDrop: number;
      sampleGameId?: string;
      samplePly?: number;
      sampleWhiteName?: string;
      sampleBlackName?: string;
      samplePgn?: string;
      sampleFen?: string;
      sampleOpening?: string;
    }
  >();

  type OpeningAccBucket = {
    name: string;
    eco: string;
    games: number;
    wins: number;
    draws: number;
    losses: number;
    accSum: number;
    accCount: number;
    exitCpSum: number;
    exitCpCount: number;
    sampleGameId?: string;
    gameIds: string[];
  };
  const openingsWhiteMap = new Map<string, OpeningAccBucket>();
  const openingsBlackMap = new Map<string, OpeningAccBucket>();

  let advOpp = 0;
  let advConverted = 0;
  const advGameIds: string[] = [];
  let resOpp = 0;
  let resSaved = 0;
  const resGameIds: string[] = [];
  let fastMistakesTotal = 0;
  const phaseTimeMsTotal: [number, number, number] = [0, 0, 0];

  const PIECE_ORDER: PieceLetter[] = ['p', 'n', 'b', 'r', 'q', 'k'];
  const pieceTotals: Record<PieceLetter, { moves: number; errors: number; accSum: number }> = {
    p: { moves: 0, errors: 0, accSum: 0 },
    n: { moves: 0, errors: 0, accSum: 0 },
    b: { moves: 0, errors: 0, accSum: 0 },
    r: { moves: 0, errors: 0, accSum: 0 },
    q: { moves: 0, errors: 0, accSum: 0 },
    k: { moves: 0, errors: 0, accSum: 0 },
  };

  const makeTermBucket = (): TerminationBucket => ({ wins: 0, losses: 0, draws: 0, total: 0 });
  const termSplit = {
    checkmate: makeTermBucket(),
    resign: makeTermBucket(),
    timeout: makeTermBucket(),
    draw: makeTermBucket(),
    other: makeTermBucket(),
  };
  let termCount = 0;

  type BandAcc = { games: number; wins: number; draws: number; losses: number; accSum: number; accCount: number };
  const makeBand = (): BandAcc => ({ games: 0, wins: 0, draws: 0, losses: 0, accSum: 0, accCount: 0 });
  const bandAccs = { lower: makeBand(), equal: makeBand(), higher: makeBand() };

  let consecutiveLosses = 0;
  let prevOutcomeTs: number | null = null;
  const TILT_SESSION_GAP_MS = 30 * 60_000;
  const tiltGameIds: string[] = [];
  const tiltAcc = {
    normal: { games: 0, score: 0 },
    afterLoss: { games: 0, score: 0 },
    afterStreak: { games: 0, score: 0 },
  };

  const classTotals: Record<import('../engine/analyzer.ts').MoveClass, number> = {
    Brilliant: 0,
    Great: 0,
    Best: 0,
    Book: 0,
    Good: 0,
    Miss: 0,
    Inaccuracy: 0,
    Mistake: 0,
    Blunder: 0,
  };
  const bestMomentsRaw: BestMomentHighlight[] = [];

  for (const g of chronological) {
    const color = resolveUserColor(g, normalizedNames);
    if (!color) continue;
    totalGames++;
    const summary = g.analysisSummary;
    const playerAcc =
      color === 'w'
        ? (summary?.whiteAccuracy ?? g.whiteAccuracy)
        : (summary?.blackAccuracy ?? g.blackAccuracy);
    const outcome = outcomeForColor(g.result, color);

    // Session-aware tilt tracking: reset loss streak if more than 30 min elapsed between games
    if (outcome !== null) {
      const ts = Date.parse(g.date);
      if (
        prevOutcomeTs !== null &&
        Number.isFinite(ts) &&
        ts - prevOutcomeTs > TILT_SESSION_GAP_MS
      ) {
        consecutiveLosses = 0;
      }
      const pts = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
      if (consecutiveLosses === 0) {
        tiltAcc.normal.games++;
        tiltAcc.normal.score += pts;
      } else {
        tiltAcc.afterLoss.games++;
        tiltAcc.afterLoss.score += pts;
        tiltGameIds.push(g.id);
        if (consecutiveLosses >= 2) {
          tiltAcc.afterStreak.games++;
          tiltAcc.afterStreak.score += pts;
        }
      }
      consecutiveLosses = outcome === 'loss' ? consecutiveLosses + 1 : 0;
      if (Number.isFinite(ts)) prevOutcomeTs = ts;
    }

    // Termination split
    if (g.termination && outcome !== null) {
      const tLow = g.termination.toLowerCase();
      const bucket =
        tLow === 'checkmate' || tLow === 'mate'
          ? termSplit.checkmate
          : tLow === 'resign' || tLow === 'resigned'
            ? termSplit.resign
            : tLow === 'timeout' || tLow === 'outoftime' || tLow === 'time'
              ? termSplit.timeout
              : tLow === 'draw' || tLow === 'stalemate' || outcome === 'draw'
                ? termSplit.draw
                : termSplit.other;
      bucket.total++;
      if (outcome === 'win') bucket.wins++;
      else if (outcome === 'loss') bucket.losses++;
      else bucket.draws++;
      termCount++;
    }

    // Opponent rating band
    const userElo = color === 'w' ? g.whiteElo : g.blackElo;
    const oppElo = color === 'w' ? g.blackElo : g.whiteElo;
    if (typeof userElo === 'number' && typeof oppElo === 'number' && outcome !== null) {
      const diff = oppElo - userElo;
      const b = diff < -75 ? bandAccs.lower : diff > 75 ? bandAccs.higher : bandAccs.equal;
      b.games++;
      if (outcome === 'win') b.wins++;
      else if (outcome === 'draw') b.draws++;
      else b.losses++;
      if (typeof playerAcc === 'number' && Number.isFinite(playerAcc)) {
        b.accSum += playerAcc;
        b.accCount++;
      }
    }

    const hasDeep = Boolean(summary && (summary.depth ?? 1) > 0);
    const hasEvalOnly = Boolean(summary && summary.depth === 0);
    const hasAnalysis = hasDeep || hasEvalOnly || typeof playerAcc === 'number';
    if (hasDeep) deepAnalyzedGames++;
    if (hasEvalOnly) evalSummaryGames++;
    if (hasAnalysis) analyzedGames++;

    if (typeof playerAcc === 'number' && Number.isFinite(playerAcc)) {
      accSum += playerAcc;
      accCount++;
      trend.push({
        gameId: g.id,
        date: g.date,
        accuracy: Number(playerAcc.toFixed(1)),
        opening: g.opening || summary?.openingName || '',
        result: g.result,
        source: g.source,
      });
    }

    if (summary) {
      // Advantage conversion (+300cp) & Resourcefulness (-300cp)
      if (summary.evalExtrema && outcome !== null) {
        const userPeak = color === 'w' ? summary.evalExtrema.maxW : -summary.evalExtrema.minW;
        const userTrough = color === 'w' ? summary.evalExtrema.minW : -summary.evalExtrema.maxW;
        if (userPeak >= 300) {
          advOpp++;
          if (outcome === 'win') advConverted++;
          else advGameIds.push(g.id);
        }
        if (userTrough <= -300) {
          resOpp++;
          if (outcome === 'win' || outcome === 'draw') resSaved++;
          resGameIds.push(g.id);
        }
      }

      // Piece-level accuracy
      const sidePieces = summary.pieceStats?.[color];
      if (sidePieces) {
        for (const p of PIECE_ORDER) {
          const b = sidePieces[p];
          if (!b) continue;
          pieceTotals[p].moves += b.moves || 0;
          pieceTotals[p].errors += b.errors || 0;
          pieceTotals[p].accSum += b.accSum || 0;
        }
      }

      // Time behavior (impulsive mistakes & phase time distribution)
      if (summary.timeBehavior) {
        fastMistakesTotal += summary.timeBehavior.fastMistakes?.[color] || 0;
        const pt = summary.timeBehavior.phaseTimeMs?.[color];
        if (pt) {
          phaseTimeMsTotal[0] += pt[0] || 0;
          phaseTimeMsTotal[1] += pt[1] || 0;
          phaseTimeMsTotal[2] += pt[2] || 0;
        }
      }

      const counts = summary.classCounts?.[color];
      if (counts) {
        for (const cls of Object.keys(classTotals) as Array<keyof typeof classTotals>) {
          const val = counts[cls];
          if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
            classTotals[cls] += val;
          }
        }
      }

      if (Array.isArray(summary.highlights)) {
        for (const h of summary.highlights) {
          if (h.color !== color) continue;
          bestMomentsRaw.push({
            gameId: g.id,
            date: g.date,
            ply: h.ply,
            classification: h.classification,
            san: h.san,
            ...(h.motif ? { motif: h.motif } : {}),
            ...(h.textTr ? { textTr: h.textTr } : {}),
            ...(h.textEn ? { textEn: h.textEn } : {}),
            pgn: g.pgn,
            initialFen: g.initialFen,
            whiteName: g.whiteName,
            blackName: g.blackName,
            opening: g.opening || summary.openingName,
          });
        }
      }

      for (const phase of ['opening', 'middlegame', 'endgame'] as const) {
        const val = summary.phaseAccuracy?.[phase]?.[color];
        if (typeof val === 'number' && Number.isFinite(val)) {
          phaseAcc[phase].sum += val;
          phaseAcc[phase].count++;
        }
      }

      if (summary.timePressureStats) {
        lowClockMoves += summary.timePressureStats.lowClockMoves[color] || 0;
        lowClockMistakes += summary.timePressureStats.lowClockMistakes[color] || 0;
        normalMoves += summary.timePressureStats.normalMoves[color] || 0;
        normalMistakes += summary.timePressureStats.normalMistakes[color] || 0;
      }

      for (const m of summary.mistakes) {
        if (m.color !== color) continue;
        const motif = m.motif || 'positional';
        const puzzleTheme = m.puzzleTheme || 'short';
        const cur = motifMap.get(motif) ?? {
          motif,
          puzzleTheme,
          count: 0,
          winDropSum: 0,
          worstDrop: -1,
        };
        cur.count++;
        cur.winDropSum += m.winDrop;
        if (m.winDrop > cur.worstDrop) {
          cur.worstDrop = m.winDrop;
          cur.sampleGameId = g.id;
          cur.samplePly = m.ply;
          cur.sampleWhiteName = g.whiteName;
          cur.sampleBlackName = g.blackName;
          cur.samplePgn = g.pgn;
          cur.sampleFen = g.initialFen;
          cur.sampleOpening = g.opening || summary.openingName;
        }
        motifMap.set(motif, cur);
      }
    }

    const op = splitOpeningLabel(g);
    if (op.name) {
      const targetMap = color === 'w' ? openingsWhiteMap : openingsBlackMap;
      const normName = op.name.trim().toLowerCase().replace(/\s+/g, ' ');
      const key = `${op.eco.trim().toUpperCase()}|${normName}`;
      const bucket = targetMap.get(key) ?? {
        name: op.name.trim(),
        eco: op.eco.trim().toUpperCase(),
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        accSum: 0,
        accCount: 0,
        exitCpSum: 0,
        exitCpCount: 0,
        sampleGameId: g.id,
        gameIds: [],
      };
      bucket.games++;
      bucket.sampleGameId = g.id;
      bucket.gameIds.push(g.id);
      if (outcome === 'win') bucket.wins++;
      else if (outcome === 'draw') bucket.draws++;
      else if (outcome === 'loss') bucket.losses++;
      if (typeof playerAcc === 'number' && Number.isFinite(playerAcc)) {
        bucket.accSum += playerAcc;
        bucket.accCount++;
      }
      if (typeof summary?.evalExtrema?.openingExitCp === 'number') {
        bucket.exitCpSum += color === 'w' ? summary.evalExtrema.openingExitCp : -summary.evalExtrema.openingExitCp;
        bucket.exitCpCount++;
      }
      targetMap.set(key, bucket);
    }
  }

  // Attach 5-game moving average across full accuracyTrend
  const accuracyTrend: AccuracyTrendPoint[] = trend.map((pt, idx) => {
    const start = Math.max(0, idx - 4);
    const slice = trend.slice(start, idx + 1);
    const avg5 = slice.reduce((s, x) => s + x.accuracy, 0) / slice.length;
    return { ...pt, movingAvg5: Number(avg5.toFixed(1)) };
  });

  const phaseAverages = {
    opening: phaseAcc.opening.count
      ? Number((phaseAcc.opening.sum / phaseAcc.opening.count).toFixed(1))
      : null,
    middlegame: phaseAcc.middlegame.count
      ? Number((phaseAcc.middlegame.sum / phaseAcc.middlegame.count).toFixed(1))
      : null,
    endgame: phaseAcc.endgame.count
      ? Number((phaseAcc.endgame.sum / phaseAcc.endgame.count).toFixed(1))
      : null,
  };

  let weakestPhase: 'opening' | 'middlegame' | 'endgame' | null = null;
  let weakestScore = Infinity;
  for (const phase of ['opening', 'middlegame', 'endgame'] as const) {
    const avg = phaseAverages[phase];
    if (avg !== null && avg < weakestScore) {
      weakestScore = avg;
      weakestPhase = phase;
    }
  }

  const topMistakeMotifs: TacticalBlindSpot[] = Array.from(motifMap.values())
    .sort((a, b) => b.count - a.count || b.winDropSum - a.winDropSum)
    .map((m) => ({
      motif: m.motif,
      puzzleTheme: m.puzzleTheme,
      count: m.count,
      avgWinDrop: Number((m.winDropSum / Math.max(1, m.count)).toFixed(1)),
      sampleGameId: m.sampleGameId,
      samplePly: m.samplePly,
      sampleWhiteName: m.sampleWhiteName,
      sampleBlackName: m.sampleBlackName,
      samplePgn: m.samplePgn,
      sampleFen: m.sampleFen,
      sampleOpening: m.sampleOpening,
    }));

  const hasClockData = lowClockMoves + normalMoves > 0;
  const lowClockRate = lowClockMoves > 0 ? lowClockMistakes / lowClockMoves : 0;
  const normalRate = normalMoves > 0 ? normalMistakes / normalMoves : 0;
  // Do not compare a single observation or divide by a zero baseline.
  const multiplier =
    lowClockMoves >= 2 && normalMoves >= 2 && normalRate > 0
      ? Number((lowClockRate / normalRate).toFixed(1))
      : null;

  const finalizeOpenings = (m: Map<string, OpeningAccBucket>): OpeningInsightStat[] =>
    Array.from(m.values())
      .map((o) => ({
        name: o.name,
        eco: o.eco,
        games: o.games,
        wins: o.wins,
        draws: o.draws,
        losses: o.losses,
        winRate: Math.round(((o.wins + o.draws * 0.5) / Math.max(1, o.games)) * 100),
        avgAccuracy: o.accCount > 0 ? Number((o.accSum / o.accCount).toFixed(1)) : null,
        avgOpeningExitCp: o.exitCpCount > 0 ? Math.round(o.exitCpSum / o.exitCpCount) : null,
        sampleGameId: o.sampleGameId,
        gameIds: [...o.gameIds].reverse(),
      }))
      .sort((a, b) => b.games - a.games || b.winRate - a.winRate);

  const pieceAccuracy: PieceAccuracyItem[] = PIECE_ORDER.map((piece) => {
    const b = pieceTotals[piece];
    return {
      piece,
      moves: b.moves,
      errors: b.errors,
      accuracy: b.moves > 0 ? Number((b.accSum / b.moves).toFixed(1)) : null,
    };
  });
  let weakestPiece: PieceLetter | null = null;
  let weakestPieceAcc = Infinity;
  for (const item of pieceAccuracy) {
    if (item.moves >= 5 && item.accuracy !== null && item.accuracy < weakestPieceAcc) {
      weakestPieceAcc = item.accuracy;
      weakestPiece = item.piece;
    }
  }

  const totalPhaseMs = phaseTimeMsTotal[0] + phaseTimeMsTotal[1] + phaseTimeMsTotal[2];
  const phaseTimePct: [number, number, number] | null =
    totalPhaseMs > 0
      ? [
          Math.round((phaseTimeMsTotal[0] / totalPhaseMs) * 100),
          Math.round((phaseTimeMsTotal[1] / totalPhaseMs) * 100),
          Math.max(
            0,
            100 -
              Math.round((phaseTimeMsTotal[0] / totalPhaseMs) * 100) -
              Math.round((phaseTimeMsTotal[1] / totalPhaseMs) * 100)
          ),
        ]
      : null;

  const finalizeBand = (b: BandAcc): RatingBandRow => ({
    games: b.games,
    wins: b.wins,
    draws: b.draws,
    losses: b.losses,
    scoreRate: b.games > 0 ? Math.round(((b.wins + b.draws * 0.5) / b.games) * 100) : null,
    avgAccuracy: b.accCount > 0 ? Number((b.accSum / b.accCount).toFixed(1)) : null,
  });

  const totalClassifiedMoves = Object.values(classTotals).reduce((s, n) => s + n, 0);
  const bestMoments = [...bestMomentsRaw]
    .sort((a, b) => {
      if (a.classification !== b.classification) {
        return a.classification === 'Brilliant' ? -1 : 1;
      }
      return (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
    })
    .slice(0, 8);

  return {
    totalGames,
    analyzedGames,
    deepAnalyzedGames,
    evalSummaryGames,
    unanalyzedGames: Math.max(0, totalGames - deepAnalyzedGames),
    avgAccuracy: accCount > 0 ? Number((accSum / accCount).toFixed(1)) : null,
    accuracyTrend,
    phaseSamples: {opening:phaseAcc.opening.count, middlegame:phaseAcc.middlegame.count, endgame:phaseAcc.endgame.count},
    phaseAverages,
    weakestPhase,
    topMistakeMotifs,
    timePressure: {
      hasData: hasClockData,
      lowClockMoves,
      lowClockMistakes,
      lowClockRate: Number((lowClockRate * 100).toFixed(1)),
      normalMoves,
      normalMistakes,
      normalRate: Number((normalRate * 100).toFixed(1)),
      multiplier,
    },
    advantageConversion: {
      opportunities: advOpp,
      converted: advConverted,
      rate: advOpp > 0 ? Math.round((advConverted / advOpp) * 100) : null,
      lowSample: advOpp > 0 && advOpp < 5,
      sampleGameIds: [...advGameIds].reverse().slice(0, 8),
    },
    resourcefulness: {
      opportunities: resOpp,
      saved: resSaved,
      rate: resOpp > 0 ? Math.round((resSaved / resOpp) * 100) : null,
      lowSample: resOpp > 0 && resOpp < 5,
      sampleGameIds: [...resGameIds].reverse().slice(0, 8),
    },
    pieceAccuracy,
    weakestPiece,
    timeBehavior: {
      hasData: fastMistakesTotal > 0 || lowClockMistakes > 0 || phaseTimePct !== null,
      fastMistakes: fastMistakesTotal,
      lowClockMistakes,
      phaseTimePct,
    },
    terminationSplit: {
      hasData: termCount > 0,
      ...termSplit,
    },
    opponentBands: {
      hasData: bandAccs.lower.games + bandAccs.equal.games + bandAccs.higher.games > 0,
      lower: finalizeBand(bandAccs.lower),
      equal: finalizeBand(bandAccs.equal),
      higher: finalizeBand(bandAccs.higher),
    },
    tilt: {
      hasData: tiltAcc.normal.games > 0 && tiltAcc.afterLoss.games > 0,
      normalGames: tiltAcc.normal.games,
      normalScoreRate:
        tiltAcc.normal.games > 0
          ? Math.round((tiltAcc.normal.score / tiltAcc.normal.games) * 100)
          : null,
      afterLossGames: tiltAcc.afterLoss.games,
      afterLossScoreRate:
        tiltAcc.afterLoss.games > 0
          ? Math.round((tiltAcc.afterLoss.score / tiltAcc.afterLoss.games) * 100)
          : null,
      afterStreakGames: tiltAcc.afterStreak.games,
      afterStreakScoreRate:
        tiltAcc.afterStreak.games > 0
          ? Math.round((tiltAcc.afterStreak.score / tiltAcc.afterStreak.games) * 100)
          : null,
      lowSample: tiltAcc.afterLoss.games > 0 && tiltAcc.afterLoss.games < 5,
      sampleGameIds: [...tiltGameIds].reverse().slice(0, 8),
    },
    openingsWhite: finalizeOpenings(openingsWhiteMap),
    openingsBlack: finalizeOpenings(openingsBlackMap),
    classTotals,
    totalClassifiedMoves,
    brilliantCount: classTotals.Brilliant,
    greatCount: classTotals.Great,
    bestMoments,
  };
}

function todayLocalIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
}

export function buildWeeklyPuzzlePlan(
  insights: PersonalInsightsReport,
  startDateIso = todayLocalIso()
): WeeklyPuzzlePlan {
  const targeted: string[] = [];
  for (const spot of insights.topMistakeMotifs) {
    if (spot.puzzleTheme && !targeted.includes(spot.puzzleTheme)) {
      targeted.push(spot.puzzleTheme);
    }
    if (targeted.length >= 3) break;
  }
  if (insights.weakestPhase === 'endgame' && !targeted.includes('endgame')) {
    targeted.push('endgame');
  }
  const personalized = targeted.length > 0;
  for (const fb of FALLBACK_THEMES) {
    if (targeted.length >= 3) break;
    if (!targeted.includes(fb)) targeted.push(fb);
  }

  const days: WeeklyPlanDay[] = [];
  for (let i = 0; i < 7; i++) {
    const theme =
      i === 6 && insights.weakestPhase === 'endgame'
        ? 'endgame'
        : targeted[i % targeted.length];
    days.push({
      dayIndex: i,
      dateIso: addDaysIso(startDateIso, i),
      theme,
      targetCount: 5,
      completedCount: 0,
    });
  }

  return {
    personalized,
    createdAtIso: startDateIso,
    days,
  };
}

function saveWeeklyPlan(plan: WeeklyPuzzlePlan, owner?: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(weeklyPlanKey(owner), JSON.stringify(plan));
  } catch {
    // ignore
  }
}

export function loadOrCreateWeeklyPlan(insights: PersonalInsightsReport, owner?: string): WeeklyPuzzlePlan {
  try {
    if (typeof localStorage !== 'undefined') {
      const scopedKey = weeklyPlanKey(owner);
      let raw = localStorage.getItem(scopedKey);
      if (!raw && scopedKey !== WEEKLY_PLAN_KEY) {
        raw = localStorage.getItem(WEEKLY_PLAN_KEY);
        if (raw) {
          localStorage.setItem(scopedKey, raw);
        }
      }
      if (raw) {
        const parsed = JSON.parse(raw) as WeeklyPuzzlePlan;
        if (parsed && Array.isArray(parsed.days) && parsed.days.length === 7) {
          const today = todayLocalIso();
          if (parsed.days.some((day) => day.dateIso === today)) {
            // Upgrade an initial or legacy plan only once. Keep past and started days.
            if (!parsed.personalized) {
              const next = buildWeeklyPuzzlePlan(insights, parsed.createdAtIso);
              if (next.personalized) {
                next.days = next.days.map((day, i) => {
                  const old = parsed.days[i];
                  return old.dateIso < today || old.completedCount > 0 ? old : day;
                });
                saveWeeklyPlan(next, owner);
                return next;
              }
            }
            return parsed;
          }
        }
      }
    }
  } catch {
    // ignore
  }
  const fresh = buildWeeklyPuzzlePlan(insights);
  saveWeeklyPlan(fresh, owner);
  return fresh;
}

export function regenerateWeeklyPlan(insights: PersonalInsightsReport, owner?: string): WeeklyPuzzlePlan {
  const fresh = buildWeeklyPuzzlePlan(insights);
  saveWeeklyPlan(fresh, owner);
  return fresh;
}

export function recordWeeklyPlanPuzzleSolved(
  puzzleThemes: string[],
  dateIso = todayLocalIso(),
  owner?: string
): WeeklyPuzzlePlan | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const scopedKey = weeklyPlanKey(owner);
    const raw = localStorage.getItem(scopedKey) ?? (scopedKey !== WEEKLY_PLAN_KEY ? localStorage.getItem(WEEKLY_PLAN_KEY) : null);
    if (!raw) return null;
    const plan = JSON.parse(raw) as WeeklyPuzzlePlan;
    if (!plan || !Array.isArray(plan.days) || plan.days.length === 0) return null;

    const day = plan.days.find((d) => d.dateIso === dateIso);
    if (day && day.completedCount < day.targetCount && puzzleThemes.includes(day.theme)) {
      day.completedCount += 1;
      saveWeeklyPlan(plan, owner);
    }
    return plan;
  } catch {
    return null;
  }
}
