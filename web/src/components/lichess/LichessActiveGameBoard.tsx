import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Color, Key } from '@lichess-org/chessground/types';
import type { PlayerTitle, PromotionPiece } from '../../../../shared/protocol';
import { useSettings, type BoardTheme } from '../../storage/settings';
import { soundEngine } from '../../audio/sounds';
import { uiText } from '../../i18n/language.ts';
import { Board } from '../Board';
import { BoardStage } from '../BoardStage';
import { InlineMoveStrip } from '../InlineMoveStrip';
import { PlayerBar } from '../PlayerBar';
import { PromotionModal } from '../PromotionModal';

interface LichessPlayerSlot {
  name: string;
  title?: PlayerTitle;
  rating?: number;
  baseMs: number;
}

interface LichessActiveGameBoardProps {
  gameId: string;
  lichessHost: string;
  errorMsg: string | null;
  onClearError: () => void;
  unsupportedVariant: boolean;
  unsupportedVariantText: string;
  openOnLichessText: string;
  gameStreamConnected: boolean;
  reconnectingGameText: string;
  isOver: boolean;
  isViewingLive: boolean;
  activePly: number;
  totalPlies: number;
  backToLiveText: string;
  onBackToLive: () => void;
  statusHeadline: string;
  waitingFirstMoveText: string;
  yourTurnText: string;
  opponentTurnText: string;
  turn: 'w' | 'b';
  myColor: 'w' | 'b';
  topColor: 'w' | 'b';
  bottomColor: 'w' | 'b';
  topP: LichessPlayerSlot;
  botP: LichessPlayerSlot;
  goneRemainingSec: number | null;
  hasClock: boolean;
  clockRunning: boolean;
  clockSyncKey: number;
  displayFen: string;
  orientation: Color;
  boardTheme: BoardTheme;
  displayLastMove?: [Key, Key];
  resetSig: number;
  sanMoves: string[];
  startTurn: 'w' | 'b';
  onSelectPly: (ply: number) => void;
  onBoardMove: (from: string, to: string, isPremove: boolean) => void;
  pendingPromo: { from: string; to: string } | null;
  onConfirmPromo: (piece: PromotionPiece) => void;
  onCancelPromo: () => void;
  zen?: boolean;
}

export function LichessActiveGameBoard({
  gameId,
  lichessHost,
  errorMsg,
  onClearError,
  unsupportedVariant,
  unsupportedVariantText,
  openOnLichessText,
  gameStreamConnected,
  reconnectingGameText,
  isOver,
  isViewingLive,
  activePly,
  totalPlies,
  backToLiveText,
  onBackToLive,
  statusHeadline,
  waitingFirstMoveText,
  yourTurnText,
  opponentTurnText,
  turn,
  myColor,
  topColor,
  bottomColor,
  topP,
  botP,
  goneRemainingSec,
  hasClock,
  clockRunning,
  clockSyncKey,
  displayFen,
  orientation,
  boardTheme,
  displayLastMove,
  resetSig,
  sanMoves,
  startTurn,
  onSelectPly,
  onBoardMove,
  pendingPromo,
  onConfirmPromo,
  onCancelPromo,
  zen = false,
}: LichessActiveGameBoardProps) {
  const settings = useSettings();
  const [hasPremove, setHasPremove] = useState(false);
  const [premoveCancelSig, setPremoveCancelSig] = useState(0);

  useEffect(() => {
    setHasPremove(false);
  }, [displayFen, isOver, resetSig]);

  useEffect(() => {
    if (!hasPremove) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHasPremove(false);
        setPremoveCancelSig((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasPremove]);

  return (
    <BoardStage
      className="lg:sticky lg:top-3"
      statusBar={
        <div className="w-full space-y-1.5">
          {errorMsg ? (
            <div className="w-full px-2.5 py-1.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2">
              <span className="truncate">{errorMsg}</span>
              <button type="button" onClick={onClearError} aria-label={uiText('Kapat', 'Close')}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : unsupportedVariant ? (
            <div className="w-full px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs flex items-center justify-between gap-2">
              <span className="text-safran font-medium truncate">{unsupportedVariantText}</span>
              <a
                href={`${lichessHost}/${gameId}`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-safran hover:underline shrink-0"
              >
                {openOnLichessText}
              </a>
            </div>
          ) : !gameStreamConnected && !isOver ? (
            <div className="w-full px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs text-safran font-medium">
              {reconnectingGameText}
            </div>
          ) : !isViewingLive ? (
            <div className="w-full px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs flex items-center justify-between gap-2">
              <span className="text-safran font-medium">
                {activePly} / {totalPlies}
              </span>
              <button
                type="button"
                onClick={onBackToLive}
                className="text-xs font-bold text-safran hover:underline shrink-0"
              >
                {backToLiveText}
              </button>
            </div>
          ) : (
            <div className="w-full px-2.5 py-1.5 rounded-xl bg-yuzey border border-cizgi text-xs flex items-center justify-between gap-2">
              <span
                className={`font-medium truncate ${
                  !isOver && turn === myColor ? 'text-ana font-semibold' : 'text-metin'
                }`}
              >
                {isOver
                  ? statusHeadline
                  : totalPlies < 2
                    ? waitingFirstMoveText
                    : turn === myColor
                      ? yourTurnText
                      : opponentTurnText}
              </span>
              {hasPremove && !isOver && (
                <button
                  type="button"
                  onClick={() => {
                    setHasPremove(false);
                    setPremoveCancelSig((n) => n + 1);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-safran/20 border border-safran/50 text-safran text-[11px] font-semibold shrink-0"
                >
                  <X className="w-3 h-3" />
                  {uiText('Ön hamleyi iptal et', 'Cancel premove')}
                </button>
              )}
            </div>
          )}

          {!isOver && !zen && (
            <InlineMoveStrip
              moves={sanMoves}
              activePly={activePly}
              startTurn={startTurn}
              onSelectPly={onSelectPly}
            />
          )}
        </div>
      }
      topBar={
        <PlayerBar
          side={topColor}
          name={topP.name}
          title={topP.title}
          rating={topP.rating}
          connected={topColor === myColor ? true : goneRemainingSec === null}
          baseMs={topP.baseMs}
          hideClock={!hasClock}
          active={!isOver && turn === topColor}
          clockRunning={clockRunning}
          syncKey={clockSyncKey}
          fen={displayFen}
          zen={zen && topColor !== myColor}
          onLowTime={topColor === myColor ? () => soundEngine.play('lowTime') : undefined}
        />
      }
      board={
        <Board
          fill
          fen={displayFen}
          orientation={orientation}
          theme={boardTheme}
          movableColor={
            !gameStreamConnected || unsupportedVariant || isOver || !isViewingLive
              ? undefined
              : myColor === 'w'
                ? 'white'
                : 'black'
          }
          premoveEnabled={
            settings.premoveEnabled && gameStreamConnected && !unsupportedVariant && !isOver && isViewingLive
          }
          lastMove={displayLastMove}
          resetSignal={resetSig + premoveCancelSig}
          onMove={onBoardMove}
          onPremoveSet={() => {
            setHasPremove(true);
            soundEngine.play('premove');
          }}
          onPremoveUnset={() => {
            setHasPremove(false);
          }}
        />
      }
      overlay={
        pendingPromo ? (
          <PromotionModal
            color={myColor}
            onSelect={onConfirmPromo}
            onCancel={onCancelPromo}
          />
        ) : undefined
      }
      bottomBar={
        <PlayerBar
          side={bottomColor}
          name={botP.name}
          title={botP.title}
          rating={botP.rating}
          connected={bottomColor === myColor ? true : goneRemainingSec === null}
          baseMs={botP.baseMs}
          hideClock={!hasClock}
          active={!isOver && turn === bottomColor}
          clockRunning={clockRunning}
          syncKey={clockSyncKey}
          fen={displayFen}
          zen={zen && bottomColor !== myColor}
          onLowTime={bottomColor === myColor ? () => soundEngine.play('lowTime') : undefined}
        />
      }
    />
  );
}

