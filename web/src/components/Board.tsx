import { useEffect, useRef } from 'react';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Key, MoveMetadata } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { Chess } from 'chess.js';

import '@lichess-org/chessground/assets/chessground.base.css';
import '@lichess-org/chessground/assets/chessground.brown.css';
import '@lichess-org/chessground/assets/chessground.cburnett.css';

interface BoardProps {
  fen: string;
  orientation: 'white' | 'black';
  movableColor?: 'white' | 'black' | 'both' | undefined;
  premoveEnabled?: boolean;
  lastMove?: [Key, Key];
  arrows?: DrawShape[];
  resetSignal?: number;
  onMove?: (from: string, to: string, isPremove: boolean) => void;
  onPremoveSet?: () => void;
}

function getDests(fen: string): Map<Key, Key[]> {
  const dests = new Map<Key, Key[]>();
  const chess = new Chess(fen);
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from as Key) ?? [];
    list.push(m.to as Key);
    dests.set(m.from as Key, list);
  }
  return dests;
}

export function Board({
  fen,
  orientation,
  movableColor,
  premoveEnabled = false,
  lastMove,
  arrows,
  resetSignal = 0,
  onMove,
  onPremoveSet,
}: BoardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);

  const onMoveRef = useRef(onMove);
  const onPremoveSetRef = useRef(onPremoveSet);
  onMoveRef.current = onMove;
  onPremoveSetRef.current = onPremoveSet;

  useEffect(() => {
    if (!containerRef.current) return;
    apiRef.current = Chessground(containerRef.current, {
      fen,
      orientation,
      animation: { enabled: true, duration: 160 },
      highlight: { lastMove: true, check: true },
      movable: {
        free: false,
        showDests: true,
        events: {
          after: (orig: Key, dest: Key, meta: MoveMetadata) => {
            onMoveRef.current?.(orig, dest, Boolean(meta?.premove));
          },
        },
      },
      premovable: {
        enabled: true,
        showDests: true,
        castle: true,
        events: {
          set: () => onPremoveSetRef.current?.(),
        },
      },
    });
    return () => apiRef.current?.destroy();
  }, []);

  const lastMoveKey = lastMove ? `${lastMove[0]}-${lastMove[1]}` : '';

  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    const chess = new Chess(fen);
    const turnColor = chess.turn() === 'w' ? 'white' : 'black';

    api.set({
      fen,
      orientation,
      turnColor,
      check: chess.isCheck(),
      lastMove,
      movable: {
        color: movableColor,
        dests: movableColor ? getDests(fen) : new Map(),
      },
      premovable: {
        enabled: premoveEnabled && Boolean(movableColor),
      },
    });

    if (!premoveEnabled) {
      api.cancelPremove();
      return;
    }

    if (movableColor && turnColor === movableColor) {
      const id = window.setTimeout(() => {
        api.playPremove();
      }, 0);
      return () => clearTimeout(id);
    }
  }, [fen, orientation, movableColor, premoveEnabled, lastMoveKey, resetSignal]);

  useEffect(() => {
    apiRef.current?.set({ drawable: { autoShapes: arrows ?? [] } });
  }, [arrows]);

  return (
    <div className="aspect-square w-full max-w-[520px] touch-none select-none rounded-lg overflow-hidden shadow-xl">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
