import type { GameAnalysis } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';
import type {
  PersistedAnalysisSummary,
  PersistedHighlightRecord,
  PersistedMistakeRecord,
  TimePressureStats,
} from '../storage/idb';
import { extractPgnClockSeconds } from './pgnClocks.ts';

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

export function buildPersistedAnalysisSummary(
  analysis: GameAnalysis,
  pgn: string,
  depth: number,
  opening?: OpeningInfo | null
): PersistedAnalysisSummary {
  const clockSecs = extractPgnClockSeconds(pgn);
  const mistakes: PersistedMistakeRecord[] = [];
  const rawHighlights: PersistedHighlightRecord[] = [];

  const timePressureStats: TimePressureStats = {
    lowClockMoves: { w: 0, b: 0 },
    lowClockMistakes: { w: 0, b: 0 },
    normalMoves: { w: 0, b: 0 },
    normalMistakes: { w: 0, b: 0 },
  };
  let hasClockData = false;

  let detectedOpeningLabel = '';
  for (let i = 0; i < analysis.moves.length; i++) {
    const m = analysis.moves[i];
    if (m.openingName) detectedOpeningLabel = m.openingName;

    const isError =
      m.classification === 'Inaccuracy' ||
      m.classification === 'Mistake' ||
      m.classification === 'Blunder' ||
      m.classification === 'Miss';
    const clk = clockSecs[i];
    if (clk !== undefined) {
      hasClockData = true;
      if (clk < 30) {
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
      mistakes.push({
        ply: m.ply,
        color: m.color,
        phase: movePhase(m.ply, m.fenBefore),
        classification: m.classification,
        ...(exp?.motif ? { motif: exp.motif } : {}),
        ...(exp?.puzzleTheme ? { puzzleTheme: exp.puzzleTheme } : {}),
        ...(exp?.textTr ? { textTr: exp.textTr } : {}),
        ...(exp?.textEn ? { textEn: exp.textEn } : {}),
        ...(exp?.refutationSan ? { refutationSan: exp.refutationSan } : {}),
        winDrop: m.winDrop,
        cpLoss: m.cpLoss,
        ...(clk !== undefined ? { clockSec: clk } : {}),
        fenBefore: m.fenBefore,
        playedSan: m.san,
        bestMoveUci: m.bestMoveUci,
        bestMoveSan: m.bestMoveSan,
        pvSan: m.pvSan?.slice(0,5),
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
    ...(hasClockData ? { timePressureStats } : {}),
  };
}
