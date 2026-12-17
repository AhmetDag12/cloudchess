import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';

interface Positions {
  fens: string[];
  moves: string[];
  lastMoves: Array<[Key, Key] | undefined>;
  startTurn: 'w' | 'b';
}

// Only accept a single appended SAN move from a live room. Reconnects,
// takebacks and result/header changes use the complete PGN parser.
export function extendRoomReplay(previous: Positions, oldPgn: string, pgn: string, fen: string) {
  if (!oldPgn.endsWith(' *') || !pgn.startsWith(oldPgn.slice(0, -1))) return;
  const suffix = pgn.slice(oldPgn.length - 1);
  const match = /^(?:\d+\. )?(\S+) \*$/.exec(suffix);
  if (!match) return;
  try {
    const chess = new Chess(previous.fens[previous.fens.length - 1]);
    const m = chess.move(match[1], { strict: true });
    if (m.after !== fen || m.san !== match[1]) return;
    const last: [Key, Key] = [m.from, m.to];
    return {
      startTurn: previous.startTurn,
      fens: [...previous.fens, fen],
      moves: [...previous.moves, m.san],
      lastMoves: [...previous.lastMoves, last],
    };
  } catch {
    return;
  }
}
