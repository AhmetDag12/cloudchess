import { Chess } from 'chess.js';
import { loadOpeningsDict, normFen } from '../hooks/useOpening';
import { StockfishClient, type EngineEval } from './stockfish';

export type MoveClass =
  | 'Brilliant'
  | 'Great'
  | 'Best'
  | 'Book'
  | 'Good'
  | 'Miss'
  | 'Inaccuracy'
  | 'Mistake'
  | 'Blunder';

export const MOVE_CLASSES: MoveClass[] = [
  'Brilliant',
  'Great',
  'Best',
  'Book',
  'Good',
  'Miss',
  'Inaccuracy',
  'Mistake',
  'Blunder',
];

export interface AnalyzedMove {
  ply: number;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  color: 'w' | 'b';
  evalBefore: EngineEval;
  evalAfter: EngineEval;
  winBeforeWhite: number;
  winAfterWhite: number;
  bestMoveUci: string;
  bestMoveSan: string;
  pvSan: string[];
  winDrop: number;
  cpLoss: number;
  accuracy: number;
  classification: MoveClass;
  openingName?: string;
}

export interface PhaseAccuracy {
  opening: { w?: number; b?: number };
  middlegame: { w?: number; b?: number };
  endgame: { w?: number; b?: number };
}

export interface GameAnalysis {
  initialFen?: string;
  initialEval?: EngineEval;
  moves: AnalyzedMove[];
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteAcpl: number;
  blackAcpl: number;
  whiteEstimatedElo: number;
  blackEstimatedElo: number;
  phaseAccuracy: PhaseAccuracy;
  classCounts: {
    w: Record<MoveClass, number>;
    b: Record<MoveClass, number>;
  };
  biggestBlunder?: AnalyzedMove;
  bestMove?: AnalyzedMove;
}

export function evalToWinPercent(ev: EngineEval): number {
  if (ev.mated === 'b') return 100;
  if (ev.mated === 'w') return 0;
  if (ev.mate !== undefined) return ev.mate > 0 ? 100 : 0;
  const cp = Math.max(-1000, Math.min(1000, ev.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

function evalToCappedCp(ev: EngineEval): number {
  if (ev.mated === 'b') return 1000;
  if (ev.mated === 'w') return -1000;
  if (ev.mate !== undefined) return ev.mate > 0 ? 1000 : -1000;
  return Math.max(-1000, Math.min(1000, ev.cp ?? 0));
}

function moveAccuracy(winDrop: number): number {
  const drop = Math.max(0, winDrop);
  const raw = 103.1668 * Math.exp(-0.04354 * drop) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

function uciLineToSan(fen: string, pvUci: string[]): string[] {
  if (!pvUci.length) return [];
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of pvUci) {
    if (uci.length < 4) break;
    try {
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const promotion = uci.length > 4 ? uci[4] : undefined;
      const m = chess.move({ from, to, ...(promotion ? { promotion } : {}) });
      out.push(m.san);
    } catch {
      break;
    }
  }
  return out;
}

function classifyMove(params: {
  playedUci: string;
  bestUci: string;
  winDrop: number;
  winMoverBefore: number;
  winMoverAfter: number;
  evalBefore: EngineEval;
  evalAfter: EngineEval;
  isSacrifice: boolean;
  isBook: boolean;
}): MoveClass {
  const {
    playedUci,
    bestUci,
    winDrop,
    winMoverBefore,
    winMoverAfter,
    evalBefore,
    evalAfter,
    isSacrifice,
    isBook,
  } = params;

  if (isBook && winDrop <= 6) {
    return 'Book';
  }

  if (playedUci === bestUci || winDrop <= 0.1) {
    if (isSacrifice && winDrop <= 1.5 && winMoverAfter >= 45) return 'Brilliant';
    const swing = Math.abs(evalToWinPercent(evalAfter) - evalToWinPercent(evalBefore));
    if (swing < 2 && Math.abs(evalToCappedCp(evalAfter)) > 150 && winMoverBefore < 85) {
      return 'Great';
    }
    return 'Best';
  }

  if (winDrop <= 2.5) return 'Best';
  if (winDrop <= 6) return 'Good';
  if (winMoverBefore >= 72 && winDrop > 16 && winMoverAfter < 62) return 'Miss';
  if (winDrop <= 12) return 'Inaccuracy';
  if (winDrop <= 22) return 'Mistake';
  return 'Blunder';
}

function materialBalance(chess: Chess, color: 'w' | 'b'): number {
  const val: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let sum = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq) continue;
      sum += sq.color === color ? val[sq.type] : -val[sq.type];
    }
  }
  return sum;
}

function countNonKingPieces(fen: string): number {
  const board = fen.split(' ')[0];
  let count = 0;
  for (const ch of board) {
    if (/[pnbrqPNBRQ]/.test(ch)) count++;
  }
  return count;
}

function buildPlyVolatilityWeights(allMoves: AnalyzedMove[]): number[] {
  const n = allMoves.length;
  if (n === 0) return [];
  const windowSize = Math.max(2, Math.min(8, Math.ceil(n / 10)));
  // winSeries[0] = başlangıç (50%), winSeries[i+1] = i. hamle sonrası Beyaz kazanma %
  const winSeries = [50, ...allMoves.map((m) => m.winAfterWhite)];
  const weights: number[] = [];

  for (let i = 0; i < n; i++) {
    const half = Math.floor(windowSize / 2);
    let start = Math.max(0, i - half);
    let end = start + windowSize + 1;
    if (end > winSeries.length) {
      end = winSeries.length;
      start = Math.max(0, end - (windowSize + 1));
    }
    const slice = winSeries.slice(start, end);
    let stdDev = 1;
    if (slice.length >= 2) {
      const mean = slice.reduce((s, v) => s + v, 0) / slice.length;
      const variance = slice.reduce((s, v) => s + (v - mean) ** 2, 0) / slice.length;
      stdDev = Math.sqrt(variance);
    }
    weights.push(Math.max(0.5, Math.min(12, stdDev)));
  }
  return weights;
}

function computeLichessGameAccuracy(
  allMoves: AnalyzedMove[],
  plyWeights: number[],
  color: 'w' | 'b'
): number {
  let count = 0;
  let weightedSum = 0;
  let weightTotal = 0;
  let harmonicInvSum = 0;

  for (let i = 0; i < allMoves.length; i++) {
    const m = allMoves[i];
    if (m.color !== color) continue;
    count++;
    const w = plyWeights[i] ?? 1;
    const acc = m.accuracy;
    weightedSum += acc * w;
    weightTotal += w;
    harmonicInvSum += 1 / Math.max(1, acc);
  }

  if (count === 0) return 100;
  const volatilityWeightedMean = weightTotal > 0 ? weightedSum / weightTotal : 100;
  const harmonicMean = count / Math.max(1e-6, harmonicInvSum);
  return Number(((volatilityWeightedMean + harmonicMean) / 2).toFixed(1));
}

function simpleAvg(moves: AnalyzedMove[]): number | undefined {
  if (moves.length === 0) return undefined;
  return Number((moves.reduce((s, m) => s + m.accuracy, 0) / moves.length).toFixed(1));
}

function estimateElo(accuracy: number, acpl: number): number {
  const raw = 750 + (accuracy - 45) * 32 - Math.min(200, acpl) * 1.4;
  return Math.round(Math.max(400, Math.min(2850, raw)));
}

function emptyCounts(): Record<MoveClass, number> {
  return {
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
}

export async function analyzePgn(
  pgn: string,
  onProgress?: (current: number, total: number) => void,
  depth = 12,
  signal?: AbortSignal,
  explicitInitialFen?: string
): Promise<GameAnalysis> {
  const source = new Chess();
  if (pgn) {
    source.loadPgn(pgn);
  }
  const history = source.history({ verbose: true });
  const headerFen = source.getHeaders().FEN;
  const initialFen = explicitInitialFen || headerFen || undefined;

  if (history.length === 0) {
    return {
      initialFen,
      moves: [],
      whiteAccuracy: 100,
      blackAccuracy: 100,
      whiteAcpl: 0,
      blackAcpl: 0,
      whiteEstimatedElo: 1500,
      blackEstimatedElo: 1500,
      phaseAccuracy: { opening: {}, middlegame: {}, endgame: {} },
      classCounts: { w: emptyCounts(), b: emptyCounts() },
    };
  }

  onProgress?.(0, history.length);
  const openingsDict = await loadOpeningsDict();
  const sf = new StockfishClient();
  await sf.init(signal);

  try {
    const replay = initialFen ? new Chess(initialFen) : new Chess();
    const evals: EngineEval[] = [];

    evals.push(await sf.evaluateFen(replay.fen(), depth, signal));
    for (let i = 0; i < history.length; i++) {
      replay.move(history[i]);
      evals.push(await sf.evaluateFen(replay.fen(), depth, signal));
      onProgress?.(i + 1, history.length);
    }

    const moves: AnalyzedMove[] = [];
    const replay2 = initialFen ? new Chess(initialFen) : new Chess();
    let stillInBook = !initialFen;

    for (let i = 0; i < history.length; i++) {
      const h = history[i];
      const fenBefore = replay2.fen();
      const matBefore = materialBalance(replay2, h.color);
      replay2.move(h);
      const fenAfter = replay2.fen();

      const before = evals[i];
      const after = evals[i + 1];

      const winBeforeWhite = evalToWinPercent(before);
      const winAfterWhite = evalToWinPercent(after);
      const winMoverBefore = h.color === 'w' ? winBeforeWhite : 100 - winBeforeWhite;
      const winMoverAfter = h.color === 'w' ? winAfterWhite : 100 - winAfterWhite;
      const winDrop = Math.max(0, winMoverBefore - winMoverAfter);

      const cpBefore = evalToCappedCp(before);
      const cpAfter = evalToCappedCp(after);
      const cpLoss = Math.max(0, Math.min(1000, h.color === 'w' ? cpBefore - cpAfter : cpAfter - cpBefore));

      const uci = `${h.from}${h.to}${h.promotion ?? ''}`;
      const bestMoveUci = before.bestMove || '';
      const bestMoveSan = bestMoveUci ? uciLineToSan(fenBefore, [bestMoveUci])[0] ?? bestMoveUci : '';
      const pvSan = uciLineToSan(fenBefore, before.pvUci);

      const nextAfter = history[i + 1];
      let isSacrifice = false;
      if (nextAfter) {
        const probe = new Chess(fenAfter);
        probe.move(nextAfter);
        const matAfterReply = materialBalance(probe, h.color);
        isSacrifice = matAfterReply <= matBefore - 2;
      }

      let isBook = false;
      let openingName: string | undefined;
      if (stillInBook && i < 24) {
        const match = openingsDict[normFen(fenAfter)];
        if (match && winDrop <= 6) {
          isBook = true;
          openingName = `${match.eco} ${match.name}`;
        } else {
          stillInBook = false;
        }
      }

      const classification = classifyMove({
        playedUci: uci,
        bestUci: bestMoveUci,
        winDrop,
        winMoverBefore,
        winMoverAfter,
        evalBefore: before,
        evalAfter: after,
        isSacrifice,
        isBook,
      });

      const accuracy = classification === 'Book' ? 100 : moveAccuracy(winDrop);

      moves.push({
        ply: i + 1,
        san: h.san,
        uci,
        fenBefore,
        fenAfter,
        color: h.color,
        evalBefore: before,
        evalAfter: after,
        winBeforeWhite,
        winAfterWhite,
        bestMoveUci,
        bestMoveSan,
        pvSan,
        winDrop,
        cpLoss,
        accuracy,
        classification,
        openingName,
      });
    }

    const whiteMoves = moves.filter((m) => m.color === 'w');
    const blackMoves = moves.filter((m) => m.color === 'b');
    const plyWeights = buildPlyVolatilityWeights(moves);

    const whiteAccuracy = computeLichessGameAccuracy(moves, plyWeights, 'w');
    const blackAccuracy = computeLichessGameAccuracy(moves, plyWeights, 'b');

    const calcAcpl = (arr: AnalyzedMove[]) =>
      arr.length ? Math.round(arr.reduce((s, m) => s + m.cpLoss, 0) / arr.length) : 0;

    const whiteAcpl = calcAcpl(whiteMoves);
    const blackAcpl = calcAcpl(blackMoves);

    const classCounts = { w: emptyCounts(), b: emptyCounts() };
    const phaseBuckets = {
      opening: { w: [] as AnalyzedMove[], b: [] as AnalyzedMove[] },
      middlegame: { w: [] as AnalyzedMove[], b: [] as AnalyzedMove[] },
      endgame: { w: [] as AnalyzedMove[], b: [] as AnalyzedMove[] },
    };

    for (const m of moves) {
      classCounts[m.color][m.classification] += 1;
      const pieces = countNonKingPieces(m.fenBefore);
      if (m.ply <= 20 && pieces > 16) {
        phaseBuckets.opening[m.color].push(m);
      } else if (pieces <= 10 || m.ply > 56) {
        phaseBuckets.endgame[m.color].push(m);
      } else {
        phaseBuckets.middlegame[m.color].push(m);
      }
    }

    const mistakePool = moves.filter(
      (m) =>
        m.winDrop >= 10 &&
        (m.classification === 'Inaccuracy' ||
          m.classification === 'Mistake' ||
          m.classification === 'Blunder' ||
          m.classification === 'Miss')
    );
    const biggestBlunder = [...mistakePool].sort((a, b) => b.winDrop - a.winDrop)[0];

    const bestMove =
      moves.find((m) => m.classification === 'Brilliant') ||
      moves.find((m) => m.classification === 'Great') ||
      moves.find((m) => m.classification === 'Best') ||
      [...moves].sort((a, b) => b.accuracy - a.accuracy)[0];

    return {
      initialFen,
      initialEval: evals[0],
      moves,
      whiteAccuracy,
      blackAccuracy,
      whiteAcpl,
      blackAcpl,
      whiteEstimatedElo: estimateElo(whiteAccuracy, whiteAcpl),
      blackEstimatedElo: estimateElo(blackAccuracy, blackAcpl),
      phaseAccuracy: {
        opening: {
          w: simpleAvg(phaseBuckets.opening.w),
          b: simpleAvg(phaseBuckets.opening.b),
        },
        middlegame: {
          w: simpleAvg(phaseBuckets.middlegame.w),
          b: simpleAvg(phaseBuckets.middlegame.b),
        },
        endgame: {
          w: simpleAvg(phaseBuckets.endgame.w),
          b: simpleAvg(phaseBuckets.endgame.b),
        },
      },
      classCounts,
      biggestBlunder,
      bestMove,
    };
  } finally {
    sf.terminate();
  }
}
