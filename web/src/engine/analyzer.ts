import { Chess } from 'chess.js';
import { loadOpeningsDict, normFen } from '../hooks/useOpening';
import { cloudAnalysisEnabled, fetchLichessCloudEval } from '../utils/cloudEval';
import {
  classifyMove as classifyMoveCore,
  evalToEP,
  normalizeEval,
  toRawEval,
  type EvalSource,
  type MoveClass as ClassifierMoveClass,
  type MoveContext,
  type NormalizedEval,
  type RawEval,
} from './moveClassifier';
import {
  explainMistake,
  type MistakeMotif,
  type MoveExplanation,
} from './mistakeExplainer';
import { StockfishClient, type EngineEval, type PvLine } from './stockfish';
import { evaluateMoveSacrifice, materialAlongPV, materialBalance } from './sacrifice';

export { explainMistake, type MistakeMotif, type MoveExplanation };
export { evaluateMoveSacrifice, seeScore } from './sacrifice';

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

const CLASSIFIER_TO_MOVE_CLASS: Record<ClassifierMoveClass, MoveClass> = {
  Teori: 'Book',
  Parlak: 'Brilliant',
  Harika: 'Great',
  'En İyi': 'Best',
  İyi: 'Good',
  Kaçan: 'Miss',
  Hatalı: 'Inaccuracy',
  Hata: 'Mistake',
  'Büyük Hata': 'Blunder',
};

const START_NORM_FEN = normFen(new Chess().fen());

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
  best2Uci?: string;
  best2San?: string;
  best2Eval?: NormalizedEval;
  pvSan: string[];
  pvUci?: string[];
  afterPvUci?: string[];
  winDrop: number;
  cpLoss: number;
  accuracy: number;
  classification: MoveClass;
  openingName?: string;
  explanation?: MoveExplanation;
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

/** Beyaz perspektifindeki EngineEval değerlendirmesini 0..100 kazanma yüzdesine çevirir. */
export function evalToWinPercent(ev: EngineEval): number {
  if (ev.mated === 'b') return 100;
  if (ev.mated === 'w') return 0;
  if (ev.mate !== undefined) {
    if (ev.mate === 0) return 50;
    return ev.mate > 0 ? 100 : 0;
  }
  if (ev.cp !== undefined) {
    return evalToEP({ cp: ev.cp }) * 100;
  }
  return 50;
}

function normalizedEvalToCappedCp(e: NormalizedEval): number {
  if (e.mate !== undefined) {
    if (e.mate === 0) return 1000;
    return e.mate > 0 ? 1000 : -1000;
  }
  return Math.max(-1000, Math.min(1000, e.cp));
}

function fenSideToMoveSign(fen: string): 1 | -1 {
  return fen.split(' ')[1] === 'b' ? -1 : 1;
}

/**
 * StockfishClient tüm skorları Beyaz perspektifine çevirip saklar;
 * `normalizeEval('wasm', ...)` ise ham UCI (sırası gelen) perspektifi bekler.
 * Cloud eval ise Lichess formatında zaten Beyaz perspektifindedir.
 */
function evalScoreToRawEval(
  evalSource: EngineEval['source'],
  fen: string,
  cp: number | undefined,
  mate: number | undefined,
  mated?: 'w' | 'b'
): RawEval {
  const source: EvalSource = evalSource === 'cloud' ? 'lichess' : 'wasm';
  if (mated !== undefined) {
    return toRawEval(source, undefined, 0);
  }
  if (source === 'lichess') {
    return toRawEval('lichess', cp, mate);
  }
  const turnSign = fenSideToMoveSign(fen);
  const rawCp = cp !== undefined ? (cp === 0 ? 0 : cp * turnSign) : undefined;
  const rawMate = mate !== undefined ? (mate === 0 ? 0 : mate * turnSign) : undefined;
  return toRawEval('wasm', rawCp, rawMate);
}

function hasUsableScore(line: Pick<PvLine, 'cp' | 'mate'> | undefined): boolean {
  return line !== undefined && (line.cp !== undefined || line.mate !== undefined);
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

function countNonKingPieces(fen: string): number {
  const board = fen.split(' ')[0];
  let count = 0;
  for (const ch of board) {
    if (/[pnbrqPNBRQ]/.test(ch)) count++;
  }
  return count;
}

export function isEndgameFen(fen: string): boolean {
  const board = fen.split(' ')[0];
  const pieces = countNonKingPieces(fen);
  if (pieces <= 10) return true;
  const hasQueens = board.includes('Q') || board.includes('q');
  return !hasQueens && pieces <= 12;
}

function buildPlyVolatilityWeights(allMoves: AnalyzedMove[], initialWinWhite = 50): number[] {
  const n = allMoves.length;
  if (n === 0) return [];
  const windowSize = Math.max(2, Math.min(8, Math.ceil(n / 10)));
  // winSeries[0] = başlangıç (initialEval kazanma %), winSeries[i+1] = i. hamle sonrası Beyaz kazanma %
  const winSeries = [initialWinWhite, ...allMoves.map((m) => m.winAfterWhite)];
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
  explicitInitialFen?: string,
  allowCloud = cloudAnalysisEnabled(),
  sharedClient?: StockfishClient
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
  const sf = sharedClient ?? new StockfishClient();

  try {
    const replay = initialFen ? new Chess(initialFen) : new Chess();
    const fens: string[] = [replay.fen()];
    const legalCounts: number[] = [replay.moves().length];
    for (let i = 0; i < history.length; i++) {
      replay.move(history[i]);
      fens.push(replay.fen());
      legalCounts.push(replay.moves().length);
    }

    const evals: EngineEval[] = [];
    let consecutiveCloudMisses = 0;

    for (let k = 0; k <= history.length; k++) {
      if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');
      const fen = fens[k];
      const probe = new Chess(fen);
      if (probe.isCheckmate()) {
        evals.push({
          mated: probe.turn() as 'w' | 'b',
          bestMove: '',
          pvUci: [],
          depth: 0,
          source: 'local',
          lines: [],
        });
      } else if (probe.isDraw()) {
        evals.push({
          cp: 0,
          bestMove: '',
          pvUci: [],
          depth: 0,
          source: 'local',
          lines: [],
        });
      } else {
        const requestedMultiPv = k < history.length && legalCounts[k] > 1 ? 2 : 1;
        let resolved: EngineEval | null = null;

        if (allowCloud && consecutiveCloudMisses < 3) {
          const cloudEv = await fetchLichessCloudEval(fen, requestedMultiPv, signal);
          if (signal?.aborted) throw new DOMException('İptal edildi', 'AbortError');
          const primaryLine = cloudEv?.lines?.[0];
          const primaryOk =
            hasUsableScore(primaryLine) ||
            (cloudEv !== null && (cloudEv.cp !== undefined || cloudEv.mate !== undefined));
          const multiPvOk = requestedMultiPv === 1 || hasUsableScore(cloudEv?.lines?.[1]);
          if (cloudEv && primaryOk && multiPvOk) {
            resolved = cloudEv;
            consecutiveCloudMisses = 0;
          } else {
            consecutiveCloudMisses++;
          }
        }

        if (!resolved) {
          resolved = await sf.evaluateFenMultiPv(fen, {
            depth,
            multiPv: requestedMultiPv,
            signal,
          });
        }
        evals.push(resolved);
      }

      if (k >= 1) {
        onProgress?.(k, history.length);
      }
    }

    const moves: AnalyzedMove[] = [];
    const replay2 = initialFen ? new Chess(initialFen) : new Chess();
    let stillInBook = !initialFen || normFen(initialFen) === START_NORM_FEN;
    let prevDeltaEP = 0;

    for (let i = 0; i < history.length; i++) {
      const h = history[i];
      const fenBefore = replay2.fen();
      const legalMovesBefore = replay2.moves({ verbose: true });
      const wasInCheck = replay2.inCheck();
      const matBefore = materialBalance(replay2, h.color);
      const matBeforePrevMove =
        i > 0 ? materialBalance(new Chess(fens[i - 1]), h.color) : matBefore;

      replay2.move(h);
      const fenAfter = replay2.fen();
      const isCheckmate = replay2.isCheckmate();

      const before = evals[i];
      const after = evals[i + 1];

      const firstBeforeLine = before.lines?.[0];
      const best1Line = hasUsableScore(firstBeforeLine) ? firstBeforeLine : undefined;
      const best1Cp = best1Line ? best1Line.cp : before.cp;
      const best1Mate = best1Line ? best1Line.mate : before.mate;
      const best1 = normalizeEval(
        evalScoreToRawEval(before.source, fenBefore, best1Cp, best1Mate, before.mated),
        h.color,
        'before'
      );

      const best2Line = before.lines?.[1];
      const best2 =
        best2Line && hasUsableScore(best2Line)
          ? normalizeEval(
              evalScoreToRawEval(before.source, fenBefore, best2Line.cp, best2Line.mate),
              h.color,
              'before'
            )
          : undefined;

      const firstAfterLine = after.lines?.[0];
      const afterLine = hasUsableScore(firstAfterLine) ? firstAfterLine : undefined;
      const afterCp = afterLine ? afterLine.cp : after.cp;
      const afterMate = afterLine ? afterLine.mate : after.mate;
      const played = normalizeEval(
        evalScoreToRawEval(after.source, fenAfter, afterCp, afterMate, after.mated),
        h.color,
        'after'
      );

      const uci = `${h.from}${h.to}${h.promotion ?? ''}`;
      const bestMoveUci = before.bestMove || before.pvUci[0] || '';
      const bestMoveSan = bestMoveUci ? uciLineToSan(fenBefore, [bestMoveUci])[0] ?? bestMoveUci : '';
      const pvSan = uciLineToSan(fenBefore, before.pvUci);
      const isTopMove = bestMoveUci !== '' && uci === bestMoveUci;

      let isBookMove = false;
      let openingName: string | undefined;
      if (stillInBook) {
        const match = openingsDict[normFen(fenAfter)];
        if (match) {
          isBookMove = true;
          openingName = `${match.eco} ${match.name}`;
        } else {
          stillInBook = false;
        }
      }

      const prevMove = i > 0 ? history[i - 1] : undefined;
      const recaptureCount =
        prevMove && prevMove.captured && h.to === prevMove.to
          ? legalMovesBefore.filter((m) => m.to === h.to && Boolean(m.captured)).length
          : 0;
      const isTrivialRecapture = recaptureCount === 1;

      const {
        seeLossOnTarget,
        capturedFreePiece,
        wasTrapped,
        directSacrifice,
        indirectSacrifice,
        sacrificedSquare,
        isGenuineSacrifice,
      } = evaluateMoveSacrifice({
        fenBefore,
        fenAfter,
        move: h,
        afterPvUci: after.pvUci,
        legalMovesBefore,
        matBefore,
      });

      const matBest1PV = materialAlongPV(fenBefore, before.pvUci, h.color);
      const matPlayedPV = materialAlongPV(fenAfter, after.pvUci, h.color);
      const losesMaterialAlongPV = matPlayedPV <= Math.min(matBeforePrevMove, matBest1PV) - 2;

      const ctx: MoveContext = {
        ply: i + 1,
        isBookMove,
        legalMovesCount: legalMovesBefore.length,
        isCheckmate,
        wasInCheck,
        isPromotion: Boolean(h.promotion),
        isQueenPromotion: h.promotion === 'q',
        isTopMove,
        best1,
        ...(best2 !== undefined ? { best2 } : {}),
        played,
        opponentPrevLossEP: prevDeltaEP,
        isTrivialRecapture,
        capturedFreePiece,
        isGenuineSacrifice,
        losesMaterialAlongPV,
      };

      const rawClass = classifyMoveCore(ctx);
      const classification = CLASSIFIER_TO_MOVE_CLASS[rawClass];

      const ep1 = evalToEP(best1);
      const epAfter = evalToEP(played);
      const deltaEP = isTopMove ? 0 : Math.max(0, ep1 - epAfter);
      const winDrop = deltaEP * 100;
      const winBeforeWhite = evalToWinPercent(before);
      const winAfterWhite = evalToWinPercent(after);
      const cpLoss = isTopMove
        ? 0
        : Math.max(
            0,
            Math.min(1000, normalizedEvalToCappedCp(best1) - normalizedEvalToCappedCp(played))
          );
      const accuracy = classification === 'Book' ? 100 : moveAccuracy(winDrop);

      prevDeltaEP = deltaEP;

      const best2Uci = best2Line?.pvUci?.[0] || '';
      const best2San = best2Uci ? uciLineToSan(fenBefore, [best2Uci])[0] : undefined;

      const explanation = explainMistake({
        fenBefore,
        fenAfter,
        playedUci: uci,
        playedSan: h.san,
        color: h.color,
        bestMoveUci,
        bestMoveSan,
        beforePvUci: before.pvUci,
        afterPvUci: after.pvUci,
        best1,
        ...(best2 !== undefined ? { best2 } : {}),
        ...(best2San ? { best2San } : {}),
        played,
        classification,
        seeLossOnTarget,
        wasTrapped,
        losesMaterialAlongPV,
        matBefore,
        matBest1PV,
        matPlayedPV,
        directSacrifice,
        indirectSacrifice,
        ...(sacrificedSquare ? { sacrificedSquare } : {}),
        isPromotion: Boolean(h.promotion),
        isQueenPromotion: h.promotion === 'q',
      });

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
        ...(best2Uci ? { best2Uci } : {}),
        ...(best2San ? { best2San } : {}),
        ...(best2 !== undefined ? { best2Eval: best2 } : {}),
        pvSan,
        ...(before.pvUci.length > 0 ? { pvUci: before.pvUci.slice(0, 6) } : {}),
        ...(after.pvUci.length > 0 ? { afterPvUci: after.pvUci.slice(0, 6) } : {}),
        winDrop,
        cpLoss,
        accuracy,
        classification,
        openingName,
        ...(explanation ? { explanation } : {}),
      });
    }

    const whiteMoves = moves.filter((m) => m.color === 'w');
    const blackMoves = moves.filter((m) => m.color === 'b');
    const initialWinWhite = evals[0] ? evalToWinPercent(evals[0]) : 50;
    const plyWeights = buildPlyVolatilityWeights(moves, initialWinWhite);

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
      } else if (isEndgameFen(m.fenBefore)) {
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
    if (!sharedClient) sf.terminate();
  }
}
