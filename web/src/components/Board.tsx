import { memo, useEffect, useMemo, useRef } from 'react';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Key, MoveMetadata } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { Chess } from 'chess.js';
import { ANIMATION_MS, useSettings, type BlindfoldMode, type BoardTheme } from '../storage/settings';

import '@lichess-org/chessground/assets/chessground.base.css';
import '@lichess-org/chessground/assets/chessground.brown.css';
import '@lichess-org/chessground/assets/chessground.cburnett.css';

interface BoardProps {
  fen: string;
  orientation: 'white' | 'black';
  /** Verilmezse kullanıcının ayarlarındaki tema kullanılır */
  theme?: BoardTheme;
  /** Körleme modu (verilmezse ayarlardan alınır) */
  blindfold?: BlindfoldMode;
  /** 'opponent' körleme modunda oyuncunun kendi taşlarını açık tutmak için rengi */
  playerColor?: 'white' | 'black';
  /** Geçici göz atma aktifken taşları göster */
  peeking?: boolean;
  movableColor?: 'white' | 'black' | 'both' | undefined;
  premoveEnabled?: boolean;
  lastMove?: [Key, Key];
  arrows?: DrawShape[];
  userShapes?: DrawShape[];
  resetSignal?: number;
  /** Salt görüntüleme (TV, mini tahta) — sürükleme/çizim kapalı */
  viewOnly?: boolean;
  /** Koordinatları zorla gizle/göster (verilmezse ayar kullanılır) */
  coordinates?: boolean;
  /** BoardStage içinde kapsayıcıyı tam doldurur */
  fill?: boolean;
  className?: string;
  /** Analiz/Defter modunda hamle denerken kayıtlı okların silinmesini önler */
  eraseOnMovablePieceClick?: boolean;
  onMove?: (from: string, to: string, isPremove: boolean) => void;
  onPremoveSet?: () => void;
  onPremoveUnset?: () => void;
  onShapesChange?: (shapes: DrawShape[]) => void;
  onSelectSquare?: (key: Key | undefined) => void;
}

/** Tek bir chess.js örneğiyle sıra, şah durumu ve yasal hedefleri birlikte hesaplar. */
function analyzeFen(fen: string, needsMoves: boolean): {
  turnColor: 'white' | 'black';
  inCheck: boolean;
  dests: Map<Key, Key[]>;
} {
  const dests = new Map<Key, Key[]>();
  try {
    const chess = new Chess(fen);
    for (const m of needsMoves ? chess.moves({ verbose: true }) : []) {
      const list = dests.get(m.from as Key);
      if (list) list.push(m.to as Key);
      else dests.set(m.from as Key, [m.to as Key]);
    }
    return { turnColor: chess.turn() === 'w' ? 'white' : 'black', inCheck: chess.isCheck(), dests };
  } catch {
    const turn = fen.split(' ')[1] === 'b' ? 'black' : 'white';
    return { turnColor: turn, inCheck: false, dests };
  }
}

function shapesKey(shapes?: DrawShape[]): string {
  if (!shapes || shapes.length === 0) return '';
  return shapes
    .map((s) => `${s.brush || 'green'}:${s.orig}${s.dest ? '>' + s.dest : ''}`)
    .sort()
    .join('|');
}

function BoardImpl({
  fen,
  orientation,
  theme,
  blindfold,
  playerColor,
  peeking = false,
  movableColor,
  premoveEnabled = false,
  lastMove,
  arrows,
  userShapes,
  resetSignal = 0,
  viewOnly = false,
  coordinates,
  fill = false,
  className = '',
  eraseOnMovablePieceClick,
  onMove,
  onPremoveSet,
  onPremoveUnset,
  onShapesChange,
  onSelectSquare,
}: BoardProps) {
  const settings = useSettings();
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const applyingShapesRef = useRef(false);

  const onMoveRef = useRef(onMove);
  const onPremoveSetRef = useRef(onPremoveSet);
  const onPremoveUnsetRef = useRef(onPremoveUnset);
  const onShapesChangeRef = useRef(onShapesChange);
  const onSelectSquareRef = useRef(onSelectSquare);
  onMoveRef.current = onMove;
  onPremoveSetRef.current = onPremoveSet;
  onPremoveUnsetRef.current = onPremoveUnset;
  onShapesChangeRef.current = onShapesChange;
  onSelectSquareRef.current = onSelectSquare;

  const shouldEraseOnClick = eraseOnMovablePieceClick ?? !onShapesChange;
  const showCoords = coordinates ?? settings.showCoordinates;
  const animMs = ANIMATION_MS[settings.animation];
  const userShapesKey = useMemo(() => shapesKey(userShapes), [userShapes]);

  useEffect(() => {
    if (!containerRef.current) return;
    apiRef.current = Chessground(containerRef.current, {
      fen,
      orientation,
      viewOnly,
      coordinates: showCoords,
      animation: { enabled: animMs > 0, duration: animMs },
      highlight: { lastMove: true, check: true },
      events: {
        select: (key: Key) => {
          onSelectSquareRef.current?.(key);
        },
      },
      drawable: {
        enabled: !viewOnly,
        visible: true,
        eraseOnMovablePieceClick: shouldEraseOnClick,
        autoShapes: arrows ?? [],
        ...(userShapes !== undefined ? { shapes: userShapes } : {}),
        onChange: (shapes: DrawShape[]) => {
          if (applyingShapesRef.current) return;
          onShapesChangeRef.current?.(shapes);
        },
      },
      movable: {
        free: false,
        showDests: settings.showLegalMoves,
        events: {
          after: (orig: Key, dest: Key, meta: MoveMetadata) => {
            onSelectSquareRef.current?.(undefined);
            onMoveRef.current?.(orig, dest, Boolean(meta?.premove));
          },
        },
      },
      premovable: {
        enabled: true,
        showDests: settings.showLegalMoves,
        castle: true,
        events: {
          set: () => onPremoveSetRef.current?.(),
          unset: () => onPremoveUnsetRef.current?.(),
        },
      },
    });
    return () => apiRef.current?.destroy();
    // Koordinat değişimi DOM'u yeniden kurmayı gerektirir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCoords, viewOnly, shouldEraseOnClick]);

  // Görünüm tercihleri değişince (animasyon / hedef noktaları) yeniden kurmadan uygula
  useEffect(() => {
    apiRef.current?.set({
      animation: { enabled: animMs > 0, duration: animMs },
      movable: { showDests: settings.showLegalMoves },
      premovable: { showDests: settings.showLegalMoves },
    });
  }, [animMs, settings.showLegalMoves]);

  const activeColor = fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const needsMoves = !viewOnly && (movableColor === 'both' || movableColor === activeColor);
  const position = useMemo(() => analyzeFen(fen, needsMoves), [fen, needsMoves]);
  const lastMoveKey = lastMove ? `${lastMove[0]}-${lastMove[1]}` : '';

  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;

    const { turnColor, inCheck, dests } = position;

    api.set({
      fen,
      orientation,
      turnColor,
      check: inCheck,
      lastMove,
      movable: {
        color: viewOnly ? undefined : movableColor,
        dests: new Map(dests),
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, fen, orientation, movableColor, premoveEnabled, lastMoveKey, resetSignal, showCoords, viewOnly]);

  useEffect(() => {
    apiRef.current?.set({ drawable: { autoShapes: arrows ?? [] } });
  }, [arrows]);

  useEffect(() => {
    if (userShapes === undefined) return;
    const api = apiRef.current;
    if (!api) return;
    applyingShapesRef.current = true;
    try {
      api.setShapes(userShapes);
    } finally {
      applyingShapesRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userShapesKey, showCoords, viewOnly, userShapes !== undefined]);

  const activeTheme = theme ?? settings.boardTheme;
  const themeClass = activeTheme === 'brown' ? '' : `board-theme-${activeTheme}`;
  const pieceClass = settings.pieceSet === 'cburnett' ? '' : `pieces-${settings.pieceSet}`;
  const effectiveBlindfold = viewOnly || peeking ? 'off' : (blindfold ?? 'off');
  const mySide = playerColor ?? orientation;
  const blindfoldClass =
    effectiveBlindfold === 'full'
      ? 'blindfold-full'
      : effectiveBlindfold === 'silhouettes'
        ? 'blindfold-silhouettes'
        : effectiveBlindfold === 'opponent'
          ? mySide === 'white'
            ? 'blindfold-hide-black'
            : 'blindfold-hide-white'
          : '';

  return (
    <div
      className={`board-shell ${themeClass} ${pieceClass} ${blindfoldClass} aspect-square w-full touch-none select-none rounded-[10px] overflow-hidden ${
        fill ? 'h-full' : className || 'max-w-[min(100%,520px,74vh)]'
      }`}
    >
      {/* The room status banner can move the board without a resize or scroll.
          Refresh Chessground's hit testing before its mouse/touch handlers run. */}
      <div ref={containerRef} className="w-full h-full"
        onPointerDownCapture={() => apiRef.current?.state.dom.bounds.clear()} />
    </div>
  );
}

export const Board = memo(BoardImpl);
