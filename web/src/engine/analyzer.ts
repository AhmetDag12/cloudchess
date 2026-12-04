import { Chess } from 'chess.js';
import { StockfishClient, type EngineEval } from './stockfish';

export type MoveClass =
  | 'Brilliant'
  | 'Great'
  | 'Best'
  | 'Good'
  | 'Inaccuracy'
  | 'Mistake'
  | 'Blunder';

export interface AnalyzedMove {
  ply: number;
  san: string;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  color: 'w' | 'b';
  evalBefore: EngineEval;
  evalAfter: EngineEval;
  bestMoveUci: string;
  winDrop: number;
  accuracy: number;
  classification: MoveClass;
}

export interface GameAnalysis {
  moves: AnalyzedMove[];
  whiteAccuracy: number;
  blackAccuracy: number;
  biggestBlunder?: AnalyzedMove;
  bestMove?: AnalyzedMove;
}

export function evalToWinPercent(ev: EngineEval): number {
  if (ev.mate !== undefined) return ev.mate > 0 ? 100 : 0;
  const cp = Math.max(-1000, Math.min(1000, ev.cp ?? 0));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

function moveAccuracy(winDrop: number): number {
  const drop = Math.max(0, winDrop);
  const raw = 103.1668 * Math.exp(-0.04354 * drop) - 3.1669;
  return Math.max(0, Math.min(100, raw));
}

function classifyMove(
  playedUci: string,
  bestUci: string,
  winDrop: number,
  evalBefore: EngineEval,
  evalAfter: EngineEval,
  isSacrifice: boolean
): MoveClass {
  if (playedUci === bestUci) {
    if (isSacrifice && winDrop <= 1.5) return 'Brilliant';
    const swing = Math.abs(evalToWinPercent(evalAfter) - evalToWinPercent(evalBefore));
    if (swing < 2 && Math.abs(evalAfter.cp ?? 0) > 150) return 'Great';
    return 'Best';
  }
  if (winDrop <= 2.5) return 'Best';
  if (winDrop <= 6) return 'Good';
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

export async function analyzePgn(
  pgn: string,
  onProgress?: (current: number, total: number) => void,
  depth = 12
): Promise<GameAnalysis> {
  const sf = new StockfishClient();
  await sf.init();

  try {
    const source = new Chess();
    source.loadPgn(pgn);
    const history = source.history({ verbose: true });

    const replay = new Chess();
    const evals: EngineEval[] = [];

    evals.push(await sf.evaluateFen(replay.fen(), depth));
    for (let i = 0; i < history.length; i++) {
      replay.move(history[i]);
      evals.push(await sf.evaluateFen(replay.fen(), depth));
      onProgress?.(i + 1, history.length);
    }

    const moves: AnalyzedMove[] = [];
    const replay2 = new Chess();

    for (let i = 0; i < history.length; i++) {
      const h = history[i];
      const fenBefore = replay2.fen();
      const matBefore = materialBalance(replay2, h.color);
      replay2.move(h);
      const fenAfter = replay2.fen();

      const before = evals[i];
      const after = evals[i + 1];

      const winBefore = evalToWinPercent(before);
      const winAfter = evalToWinPercent(after);
      const winDrop = h.color === 'w' ? winBefore - winAfter : winAfter - winBefore;

      const uci = `${h.from}${h.to}${h.promotion ?? ''}`;

      // Feda tespiti: rakibin bir sonraki hamlesinden sonra materyal en az 2 puan dusuyorsa
      const nextAfter = history[i + 1];
      let isSacrifice = false;
      if (nextAfter) {
        const probe = new Chess(fenAfter);
        probe.move(nextAfter);
        const matAfterReply = materialBalance(probe, h.color);
        isSacrifice = matAfterReply <= matBefore - 2;
      }

      moves.push({
        ply: i + 1,
        san: h.san,
        uci,
        fenBefore,
        fenAfter,
        color: h.color,
        evalBefore: before,
        evalAfter: after,
        bestMoveUci: before.bestMove,
        winDrop: Math.max(0, winDrop),
        accuracy: moveAccuracy(winDrop),
        classification: classifyMove(uci, before.bestMove, winDrop, before, after, isSacrifice),
      });
    }

    const avg = (arr: AnalyzedMove[]) =>
      arr.length
        ? Number((arr.reduce((s, m) => s + m.accuracy, 0) / arr.length).toFixed(1))
        : 100;

    const whiteMoves = moves.filter((m) => m.color === 'w');
    const blackMoves = moves.filter((m) => m.color === 'b');

    const biggestBlunder = [...moves].sort((a, b) => b.winDrop - a.winDrop)[0];
    const bestMove =
      moves.find((m) => m.classification === 'Brilliant') ||
      moves.find((m) => m.classification === 'Great') ||
      [...moves].sort((a, b) => b.accuracy - a.accuracy)[0];

    return {
      moves,
      whiteAccuracy: avg(whiteMoves),
      blackAccuracy: avg(blackMoves),
      biggestBlunder: biggestBlunder?.winDrop > 10 ? biggestBlunder : undefined,
      bestMove,
    };
  } finally {
    sf.terminate();
  }
}
