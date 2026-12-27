import { Chess } from 'chess.js';
import type { GameAnalysis, MoveClass } from '../engine/analyzer';
import type { EngineEval } from '../engine/stockfish';
import type { OpeningInfo } from '../hooks/useOpening';
import type {
  EvalExtremaSummary,
  PersistedAnalysisSummary,
  PersistedHighlightRecord,
  PersistedMistakeRecord,
  PieceLetter,
  SidePieceStats,
  TimeBehaviorSummary,
  TimePressureStats,
} from '../storage/idb.ts';
import { extractPgnClockSeconds } from './pgnClocks.ts';
import { computeMoveTimeStats } from './timeStats.ts';

function countNonKingPieces(fen: string): number {
  const board = fen.split(' ')[0];
  let count = 0;
  for (const ch of board) {
    if (/[pnbrqPNBRQ]/.test(ch)) count++;
  }
  return count;
}

export function isEndgamePosition(fen: string): boolean {
  const board = fen.split(' ')[0];
  const pieces = countNonKingPieces(fen);
  if (pieces <= 10) return true;
  const hasQueens = board.includes('Q') || board.includes('q');
  return !hasQueens && pieces <= 12;
}

function movePhase(ply: number, fenBefore: string): 'opening' | 'middlegame' | 'endgame' {
  const pieces = countNonKingPieces(fenBefore);
  if (ply <= 20 && pieces > 16) return 'opening';
  if (isEndgamePosition(fenBefore)) return 'endgame';
  return 'middlegame';
}

function phaseIndex(phase: 'opening' | 'middlegame' | 'endgame'): 0 | 1 | 2 {
  if (phase === 'opening') return 0;
  if (phase === 'middlegame') return 1;
  return 2;
}

function pieceAtSquareInFen(fen: string, sq: string): PieceLetter | undefined {
  if (!sq || sq.length < 2) return undefined;
  const file = sq.charCodeAt(0) - 97; // 'a' -> 0
  const rank = 8 - Number(sq[1]); // '8' -> 0
  if (file < 0 || file > 7 || !Number.isInteger(rank) || rank < 0 || rank > 7) return undefined;
  const rows = fen.split(' ')[0]?.split('/');
  if (!rows || rows.length !== 8) return undefined;
  const row = rows[rank];
  let col = 0;
  for (const ch of row) {
    const num = Number(ch);
    if (Number.isInteger(num) && num >= 1 && num <= 8) {
      col += num;
    } else {
      if (col === file) {
        const lower = ch.toLowerCase();
        if (lower === 'p' || lower === 'n' || lower === 'b' || lower === 'r' || lower === 'q' || lower === 'k') {
          return lower;
        }
        return undefined;
      }
      col += 1;
    }
    if (col > file) break;
  }
  return undefined;
}

function emptySidePieceStats(): SidePieceStats {
  return {
    p: { moves: 0, errors: 0, accSum: 0 },
    n: { moves: 0, errors: 0, accSum: 0 },
    b: { moves: 0, errors: 0, accSum: 0 },
    r: { moves: 0, errors: 0, accSum: 0 },
    q: { moves: 0, errors: 0, accSum: 0 },
    k: { moves: 0, errors: 0, accSum: 0 },
  };
}

function evalToWhiteCp(ev: EngineEval | undefined): number | null {
  if (!ev) return null;
  if (ev.mated === 'b') return 1000;
  if (ev.mated === 'w') return -1000;
  if (typeof ev.mate === 'number') return ev.mate > 0 ? 1000 : -1000;
  if (typeof ev.cp === 'number' && Number.isFinite(ev.cp)) {
    return Math.max(-1000, Math.min(1000, ev.cp));
  }
  return null;
}

function cpToWhiteWinPct(cp: number): number {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

function accuracyFromWinDrop(winDrop: number): number {
  const d = Math.max(0, winDrop);
  const acc = 103.1668 * Math.exp(-0.04354 * d) - 3.1669;
  return Math.max(0, Math.min(100, acc));
}

function computeLowClockThresholdSec(pgn: string): number {
  const m = pgn.match(/\[TimeControl\s+"([^"]+)"\]/i);
  const raw = m?.[1]?.trim();
  if (!raw || raw === '-' || raw === '?') return 30;
  const base = Number(raw.split('+')[0]);
  if (!Number.isFinite(base) || base <= 0) return 30;
  return Math.max(10, Math.min(30, Math.round(base * 0.1)));
}

export function buildPersistedAnalysisSummary(
  analysis: GameAnalysis,
  pgn: string,
  depth: number,
  opening?: OpeningInfo | null
): PersistedAnalysisSummary {
  const clockSecs = extractPgnClockSeconds(pgn);
  const lowClockThreshold = computeLowClockThresholdSec(pgn);
  const timeSummary = computeMoveTimeStats(pgn, analysis.moves);
  const spentByPly = new Map<number, number>();
  if (timeSummary) {
    for (const e of timeSummary.entries) spentByPly.set(e.ply, e.spentSec);
  }

  const mistakes: PersistedMistakeRecord[] = [];
  const rawHighlights: PersistedHighlightRecord[] = [];

  const timePressureStats: TimePressureStats = {
    lowClockMoves: { w: 0, b: 0 },
    lowClockMistakes: { w: 0, b: 0 },
    normalMoves: { w: 0, b: 0 },
    normalMistakes: { w: 0, b: 0 },
  };
  const timeBehavior: TimeBehaviorSummary = {
    fastMistakes: { w: 0, b: 0 },
    phaseTimeMs: { w: [0, 0, 0], b: [0, 0, 0] },
  };
  if (timeSummary) {
    for (const fm of timeSummary.fastMistakes) {
      timeBehavior.fastMistakes[fm.color] += 1;
    }
  }
  let hasClockData = false;

  const pieceStats = {
    w: emptySidePieceStats(),
    b: emptySidePieceStats(),
  };

  let maxW = -Infinity;
  let minW = Infinity;
  let openingExitCp: number | undefined;

  const initCp = evalToWhiteCp(analysis.initialEval);
  if (initCp !== null) {
    maxW = Math.max(maxW, initCp);
    minW = Math.min(minW, initCp);
  }

  let detectedOpeningLabel = '';
  for (let i = 0; i < analysis.moves.length; i++) {
    const m = analysis.moves[i];
    if (m.openingName) detectedOpeningLabel = m.openingName;

    const phase = movePhase(m.ply, m.fenBefore);
    const isError =
      m.classification === 'Inaccuracy' ||
      m.classification === 'Mistake' ||
      m.classification === 'Blunder' ||
      m.classification === 'Miss';

    const piece = pieceAtSquareInFen(m.fenBefore, m.uci.slice(0, 2));
    if (piece) {
      const bucket = pieceStats[m.color][piece];
      bucket.moves += 1;
      if (isError) bucket.errors += 1;
      bucket.accSum +=
        typeof m.accuracy === 'number' && Number.isFinite(m.accuracy)
          ? m.accuracy
          : accuracyFromWinDrop(m.winDrop);
    }

    const cpAfter = evalToWhiteCp(m.evalAfter);
    if (cpAfter !== null) {
      maxW = Math.max(maxW, cpAfter);
      minW = Math.min(minW, cpAfter);
      if (m.ply >= 16 && m.ply <= 24) {
        openingExitCp = cpAfter;
      }
    }

    const clk = clockSecs[i];
    const spentSec = spentByPly.get(m.ply);
    if (spentSec !== undefined && spentSec > 0) {
      timeBehavior.phaseTimeMs[m.color][phaseIndex(phase)] += Math.round(spentSec * 1000);
    }
    if (clk !== undefined) {
      hasClockData = true;
      if (clk < lowClockThreshold) {
        timePressureStats.lowClockMoves[m.color] += 1;
        if (isError) timePressureStats.lowClockMistakes[m.color] += 1;
      } else {
        timePressureStats.normalMoves[m.color] += 1;
        if (isError) timePressureStats.normalMistakes[m.color] += 1;
      }
    }

    if (m.classification === 'Brilliant' || m.classification === 'Great') {
      const exp = m.explanation;
      rawHighlights.push({
        ply: m.ply,
        color: m.color,
        classification: m.classification,
        san: m.san,
        ...(exp?.motif ? { motif: exp.motif } : {}),
        fenBefore: m.fenBefore,
        ...(exp?.textTr ? { textTr: exp.textTr } : {}),
        ...(exp?.textEn ? { textEn: exp.textEn } : {}),
      });
    }

    if (isError) {
      const exp = m.explanation;
      const prevMoveUci = i > 0 ? analysis.moves[i - 1]?.uci : undefined;
      let best2CpDiff: number | undefined;
      if (m.best2Uci && m.best2Eval) {
        const best1Cp = evalToWhiteCp(m.evalBefore);
        const b2Cp = m.best2Eval.mate !== undefined
          ? (m.best2Eval.mate > 0 ? 1000 : -1000)
          : m.best2Eval.cp;
        if (best1Cp !== null && typeof b2Cp === 'number') {
          const sign = m.color === 'w' ? 1 : -1;
          best2CpDiff = Math.max(0, Math.round((best1Cp - b2Cp) * sign));
        }
      }
      mistakes.push({
        ply: m.ply,
        color: m.color,
        phase,
        classification: m.classification,
        ...(exp?.motif ? { motif: exp.motif } : {}),
        ...(exp?.puzzleTheme ? { puzzleTheme: exp.puzzleTheme } : {}),
        ...(exp?.textTr ? { textTr: exp.textTr } : {}),
        ...(exp?.textEn ? { textEn: exp.textEn } : {}),
        ...(exp?.refutationSan ? { refutationSan: exp.refutationSan } : {}),
        winDrop: m.winDrop,
        cpLoss: m.cpLoss,
        ...(clk !== undefined ? { clockSec: clk } : {}),
        ...(spentSec !== undefined ? { spentSec } : {}),
        ...(piece ? { piece } : {}),
        fenBefore: m.fenBefore,
        ...(prevMoveUci ? { prevMoveUci } : {}),
        playedSan: m.san,
        bestMoveUci: m.bestMoveUci,
        bestMoveSan: m.bestMoveSan,
        ...(m.best2Uci ? { best2Uci: m.best2Uci } : {}),
        ...(m.best2San ? { best2San: m.best2San } : {}),
        ...(best2CpDiff !== undefined ? { best2CpDiff } : {}),
        ...(m.afterPvUci && m.afterPvUci.length > 0 ? { refutationPvUci: m.afterPvUci.slice(0, 6) } : {}),
        pvSan: m.pvSan?.slice(0, 5),
        source: 'stockfish',
      });
    }
  }

  rawHighlights.sort((a, b) => {
    if (a.classification !== b.classification) {
      return a.classification === 'Brilliant' ? -1 : 1;
    }
    return a.ply - b.ply;
  });
  const highlights = rawHighlights.slice(0, 6);

  let openingEco = opening?.eco;
  let openingName = opening?.name;
  if (!openingName && detectedOpeningLabel) {
    const m = detectedOpeningLabel.match(/^([A-E]\d\d)\s+(.+)$/);
    if (m) {
      openingEco = m[1];
      openingName = m[2].trim();
    } else {
      openingName = detectedOpeningLabel;
    }
  }

  const evalExtrema: EvalExtremaSummary | undefined =
    Number.isFinite(maxW) && Number.isFinite(minW)
      ? {
          maxW: Math.round(maxW),
          minW: Math.round(minW),
          ...(openingExitCp !== undefined ? { openingExitCp: Math.round(openingExitCp) } : {}),
        }
      : undefined;

  return {
    analyzedAt: new Date().toISOString(),
    depth,
    whiteAccuracy: analysis.whiteAccuracy,
    blackAccuracy: analysis.blackAccuracy,
    whiteAcpl: analysis.whiteAcpl,
    blackAcpl: analysis.blackAcpl,
    phaseAccuracy: analysis.phaseAccuracy,
    classCounts: analysis.classCounts,
    ...(openingEco ? { openingEco } : {}),
    ...(openingName ? { openingName } : {}),
    mistakes,
    ...(highlights.length > 0 ? { highlights } : {}),
    ...(hasClockData ? { timePressureStats, timeBehavior } : {}),
    ...(evalExtrema ? { evalExtrema } : {}),
    pieceStats,
  };
}

/** Parses `[%eval ...]` annotations from a PGN movetext in ply order (mainline only). */
export function extractPgnEvals(pgn: string): Array<number | null> {
  if (!pgn || !pgn.includes('[%eval')) return [];
  // Strip headers and nested RAV variations so only mainline comments remain.
  const withoutHeaders = pgn.replace(/^\[[^\]]*\]\s*$/gm, ' ');
  let stripped = '';
  let depth = 0;
  let inBrace = false;
  for (let i = 0; i < withoutHeaders.length; i++) {
    const ch = withoutHeaders[i];
    if (ch === '{') {
      inBrace = true;
      if (depth === 0) stripped += ch;
      continue;
    }
    if (ch === '}') {
      inBrace = false;
      if (depth === 0) stripped += ch;
      continue;
    }
    if (!inBrace) {
      if (ch === '(') {
        depth++;
        continue;
      }
      if (ch === ')') {
        depth = Math.max(0, depth - 1);
        continue;
      }
    }
    if (depth === 0) stripped += ch;
  }

  const tokenRe = /(\{[^}]*\}|\b(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?)\b)/g;
  const evals: Array<number | null> = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(stripped)) !== null) {
    const tok = match[1];
    if (tok.startsWith('{')) {
      if (evals.length === 0) continue;
      const em = tok.match(/\[%eval\s+(#?[+-]?\d+(?:\.\d+)?)\]/);
      if (em) {
        const raw = em[1];
        if (raw.startsWith('#')) {
          const n = Number(raw.slice(1));
          evals[evals.length - 1] = n < 0 || raw.startsWith('#-') ? -1000 : 1000;
        } else {
          const pawns = Number(raw);
          if (Number.isFinite(pawns)) {
            evals[evals.length - 1] = Math.max(-1000, Math.min(1000, Math.round(pawns * 100)));
          }
        }
      }
    } else {
      evals.push(null);
    }
  }
  return evals;
}

/**
 * Builds a zero-CPU `PersistedAnalysisSummary` directly from PGN `[%eval ...]` tags
 * (such as Lichess server analysis exported with `&evals=true`).
 */
export function buildAnalysisSummaryFromPgnEvals(
  pgn: string,
  initialFen?: string,
  opening?: OpeningInfo | null
): PersistedAnalysisSummary | null {
  const evalCps = extractPgnEvals(pgn);
  const validCount = evalCps.filter((v): v is number => v !== null).length;
  if (validCount < 4) return null;

  const chess = initialFen ? new Chess(initialFen) : new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    return null;
  }
  const verbose = chess.history({ verbose: true });
  if (verbose.length < 4) return null;

  const clockSecs = extractPgnClockSeconds(pgn);
  const lowClockThreshold = computeLowClockThresholdSec(pgn);
  const emptyCounts = (): Record<MoveClass, number> => ({
    Brilliant: 0,
    Great: 0,
    Best: 0,
    Book: 0,
    Good: 0,
    Miss: 0,
    Inaccuracy: 0,
    Mistake: 0,
    Blunder: 0,
  });
  const classCounts = { w: emptyCounts(), b: emptyCounts() };
  const pieceStats = { w: emptySidePieceStats(), b: emptySidePieceStats() };
  const phaseBuckets = {
    opening: { w: [] as number[], b: [] as number[] },
    middlegame: { w: [] as number[], b: [] as number[] },
    endgame: { w: [] as number[], b: [] as number[] },
  };
  const accs = { w: [] as number[], b: [] as number[] };
  const cpls = { w: [] as number[], b: [] as number[] };
  const evalMistakes: PersistedMistakeRecord[] = [];
  const timePressureStats: TimePressureStats = {
    lowClockMoves: { w: 0, b: 0 },
    lowClockMistakes: { w: 0, b: 0 },
    normalMoves: { w: 0, b: 0 },
    normalMistakes: { w: 0, b: 0 },
  };
  let hasClockData = false;
  let maxW = 20;
  let minW = 20;
  let openingExitCp: number | undefined;
  let prevCp = 20;

  for (let i = 0; i < verbose.length; i++) {
    const move = verbose[i];
    const cpAfter = evalCps[i];
    if (cpAfter === null || cpAfter === undefined) continue;

    const color: 'w' | 'b' = move.color;
    const winBeforeW = cpToWhiteWinPct(prevCp);
    const winAfterW = cpToWhiteWinPct(cpAfter);
    const winDrop = Math.max(0, color === 'w' ? winBeforeW - winAfterW : winAfterW - winBeforeW);
    const cpLoss = Math.max(0, color === 'w' ? prevCp - cpAfter : cpAfter - prevCp);
    const acc = accuracyFromWinDrop(winDrop);

    let cls: MoveClass = 'Best';
    if (winDrop >= 20 || cpLoss >= 300) cls = 'Blunder';
    else if (winDrop >= 10 || cpLoss >= 150) cls = 'Mistake';
    else if (winDrop >= 5 || cpLoss >= 75) cls = 'Inaccuracy';
    else if (winDrop >= 2) cls = 'Good';

    const ply = i + 1;
    const phase = movePhase(ply, move.before);
    classCounts[color][cls] += 1;
    accs[color].push(acc);
    cpls[color].push(Math.min(500, cpLoss));
    phaseBuckets[phase][color].push(acc);

    const pLetter = move.piece as PieceLetter;
    if (pieceStats[color][pLetter]) {
      pieceStats[color][pLetter].moves += 1;
      pieceStats[color][pLetter].accSum += acc;
      if (cls === 'Inaccuracy' || cls === 'Mistake' || cls === 'Blunder') {
        pieceStats[color][pLetter].errors += 1;
      }
    }

    maxW = Math.max(maxW, cpAfter);
    minW = Math.min(minW, cpAfter);
    if (ply >= 16 && ply <= 24) openingExitCp = cpAfter;

    const clk = clockSecs[i];
    if (clk !== undefined) {
      hasClockData = true;
      const isErr = cls === 'Inaccuracy' || cls === 'Mistake' || cls === 'Blunder';
      if (clk < lowClockThreshold) {
        timePressureStats.lowClockMoves[color] += 1;
        if (isErr) timePressureStats.lowClockMistakes[color] += 1;
      } else {
        timePressureStats.normalMoves[color] += 1;
        if (isErr) timePressureStats.normalMistakes[color] += 1;
      }
    }

    if (cls === 'Blunder' || (cls === 'Mistake' && (winDrop >= 12 || cpLoss >= 180))) {
      const prevMove = i > 0 ? verbose[i - 1] : undefined;
      evalMistakes.push({
        ply,
        color,
        phase,
        classification: cls,
        winDrop: Math.round(winDrop * 10) / 10,
        cpLoss: Math.round(cpLoss),
        ...(clk !== undefined ? { clockSec: clk } : {}),
        ...(pLetter ? { piece: pLetter } : {}),
        fenBefore: move.before,
        ...(prevMove?.lan ? { prevMoveUci: prevMove.lan } : {}),
        playedSan: move.san,
        bestMoveUci: '',
        bestMoveSan: '',
        source: 'eval_only',
      });
    }

    prevCp = cpAfter;
  }

  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10 : 0;
  const optAvg = (arr: number[]) => (arr.length > 0 ? avg(arr) : undefined);

  return {
    analyzedAt: new Date().toISOString(),
    depth: 0, // Indicates imported server [%eval] summary
    whiteAccuracy: avg(accs.w),
    blackAccuracy: avg(accs.b),
    whiteAcpl: Math.round(avg(cpls.w)),
    blackAcpl: Math.round(avg(cpls.b)),
    phaseAccuracy: {
      opening: { w: optAvg(phaseBuckets.opening.w), b: optAvg(phaseBuckets.opening.b) },
      middlegame: { w: optAvg(phaseBuckets.middlegame.w), b: optAvg(phaseBuckets.middlegame.b) },
      endgame: { w: optAvg(phaseBuckets.endgame.w), b: optAvg(phaseBuckets.endgame.b) },
    },
    classCounts,
    ...(opening?.eco ? { openingEco: opening.eco } : {}),
    ...(opening?.name ? { openingName: opening.name } : {}),
    mistakes: evalMistakes,
    ...(hasClockData ? { timePressureStats } : {}),
    evalExtrema: {
      maxW: Math.round(maxW),
      minW: Math.round(minW),
      ...(openingExitCp !== undefined ? { openingExitCp: Math.round(openingExitCp) } : {}),
    },
    pieceStats,
  };
}
