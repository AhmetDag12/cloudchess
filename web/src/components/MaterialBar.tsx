import { useMemo } from 'react';
import { Chess } from 'chess.js';
import type { Color } from '../../../shared/protocol';

interface MaterialBarProps {
  fen: string;
  pgn: string;
  side: Color;
}

const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const ORDER = ['q', 'r', 'b', 'n', 'p'] as const;

const GLYPHS: Record<Color, Record<string, string>> = {
  w: { q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
  b: { q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
};

export function MaterialBar({ fen, pgn, side }: MaterialBarProps) {
  const { captured, advantage } = useMemo(() => {
    const live = new Chess(fen);
    let wScore = 0;
    let bScore = 0;
    for (const row of live.board()) {
      for (const sq of row) {
        if (!sq) continue;
        if (sq.color === 'w') wScore += PIECE_VALUE[sq.type];
        else bScore += PIECE_VALUE[sq.type];
      }
    }
    const diff = side === 'w' ? wScore - bScore : bScore - wScore;

    const list: string[] = [];
    if (pgn) {
      const replay = new Chess();
      try {
        replay.loadPgn(pgn);
        for (const m of replay.history({ verbose: true })) {
          if (m.color === side && m.captured) list.push(m.captured);
        }
      } catch {
        // PGN bos ise sessiz gec
      }
    }

    list.sort(
      (a, b) =>
        ORDER.indexOf(a as (typeof ORDER)[number]) - ORDER.indexOf(b as (typeof ORDER)[number])
    );

    return { captured: list, advantage: diff > 0 ? diff : 0 };
  }, [fen, pgn, side]);

  return (
    <div className="w-full max-w-[520px] min-h-[22px] px-2 flex items-center gap-1.5 text-sm leading-none select-none">
      <div className="flex flex-wrap items-center -space-x-0.5 text-zinc-300">
        {captured.map((piece, idx) => (
          <span key={`${piece}-${idx}`} className="text-base opacity-90">
            {GLYPHS[side][piece]}
          </span>
        ))}
      </div>
      {advantage > 0 && (
        <span className="text-xs font-mono font-semibold text-emerald-400">+{advantage}</span>
      )}
    </div>
  );
}
