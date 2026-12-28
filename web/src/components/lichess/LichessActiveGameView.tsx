import { PageHeader } from '../ui/PageHeader';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { ArrowLeft, ArrowUpDown, ExternalLink, Focus, Settings, ShieldCheck } from 'lucide-react';
import type { Color, Key } from '@lichess-org/chessground/types';
import type { PromotionPiece } from '../../../../shared/protocol';
import { useI18n } from '../../i18n';
import type { LichessSession } from '../../lichess/auth';
import {
  abortLichessGame,
  claimLichessVictory,
  resignLichessGame,
  respondLichessDraw,
  respondLichessTakeback,
  type LichessChatLine,
  type LichessGameFull,
  type LichessGameState,
} from '../../lichess/boardApi';
import { formatLichessStatus, type replayLichessMoves } from '../../lichess/replay';
import type { UserSettings } from '../../storage/settings';
import { StudioMenuIcon } from '../MenuIcons';
import { LichessActiveGameBoard } from './LichessActiveGameBoard';
import { LichessActiveGameSidebar, type LichessClaimStatus } from './LichessActiveGameSidebar';
import { toKnownTitle } from './presets';

export interface LichessActiveGameViewProps {
  activeGameId: string;
  lichessHost: string;
  session: LichessSession;
  gameFull: LichessGameFull | null;
  gameState: LichessGameState | null;
  serverInvalidInitialFen: boolean;
  replay: ReturnType<typeof replayLichessMoves>;
  myColor: 'w' | 'b';
  flipped: boolean;
  onToggleFlip: () => void;
  settings: UserSettings;
  errorMsg: string | null;
  onClearError: () => void;
  gameStreamConnected: boolean;
  isOver: boolean;
  isViewingLive: boolean;
  activePly: number;
  totalPlies: number;
  onSelectPly: (ply: number | null) => void;
  goneRemainingSec: number | null;
  clockSyncKey: number;
  resetSig: number;
  onResetSig: () => void;
  pendingPromo: { from: string; to: string } | null;
  onClearPendingPromo: () => void;
  onSubmitUciMove: (from: string, to: string, promo?: PromotionPiece) => void;
  onBoardMove: (from: string, to: string, isPremove: boolean) => void;
  onKeyboardMove: (from: string, to: string, promo?: PromotionPiece) => void;
  moveInputRef: RefObject<HTMLInputElement>;
  hasPendingOptimistic: boolean;
  isMyTurnLive: boolean;
  claimStatus: LichessClaimStatus;
  finishedPgn: string;
  resignConfirm: boolean;
  onResignConfirmChange: (val: boolean) => void;
  chatListRef: RefObject<HTMLDivElement>;
  chatLines: LichessChatLine[];
  chatInput: string;
  onChatInputChange: (val: string) => void;
  onSendChat: (e: React.FormEvent) => void;
  sendingChat: boolean;
  onRunGameAction: (fn: () => Promise<unknown>) => void;
  onAnalyzeFinished: () => void;
  onBackToLobby: () => void;
  onNewSeek?: () => void;
  onOpenSettings: () => void;
}

export function LichessActiveGameView({
  activeGameId,
  lichessHost,
  session,
  gameFull,
  gameState,
  serverInvalidInitialFen,
  replay,
  myColor,
  flipped,
  onToggleFlip,
  settings,
  errorMsg,
  onClearError,
  gameStreamConnected,
  isOver,
  isViewingLive,
  activePly,
  totalPlies,
  onSelectPly,
  goneRemainingSec,
  clockSyncKey,
  resetSig,
  onResetSig,
  pendingPromo,
  onClearPendingPromo,
  onSubmitUciMove,
  onBoardMove,
  onKeyboardMove,
  moveInputRef,
  hasPendingOptimistic,
  isMyTurnLive,
  claimStatus,
  finishedPgn,
  resignConfirm,
  onResignConfirmChange,
  chatListRef,
  chatLines,
  chatInput,
  onChatInputChange,
  onSendChat,
  sendingChat,
  onRunGameAction,
  onAnalyzeFinished,
  onBackToLobby,
  onNewSeek,
  onOpenSettings,
}: LichessActiveGameViewProps) {
  const { t, lang } = useI18n();
  const [zen, setZen] = useState(Boolean(settings.zenMode));
  const resignTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resignTimerRef.current !== null) {
        window.clearTimeout(resignTimerRef.current);
        resignTimerRef.current = null;
      }
    };
  }, []);

  if (!gameFull || !gameState) {
    return (
      <div className="min-h-full bg-zemin text-metin flex flex-col">
        <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToLobby}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              aria-label={t('lichess.backToLichessLobby')}
              title={t('lichess.backToLichessLobby')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
              <PageHeader className="truncate" title={<>Lichess • {activeGameId}</>} />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <a
              href={`${lichessHost}/${activeGameId}`}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              aria-label={t('lichess.openOnLichess')}
              title={t('lichess.openOnLichess')}
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              aria-label={t('nav.settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="kart p-6 max-w-sm w-full text-center space-y-3">
            <StudioMenuIcon name="lichess" className="w-8 h-8 text-safran mx-auto animate-pulse" />
            <div className="text-sm font-bold">{t('lichess.connectingGame')}</div>
            {errorMsg && (
              <div
                role="alert"
                className="text-xs text-tehlike bg-tehlike/10 border border-tehlike/30 rounded-lg px-3 py-2"
              >
                {errorMsg}
              </div>
            )}
            <button
              type="button"
              onClick={onBackToLobby}
              className="btn-tok btn-ikincil w-full text-xs inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('lichess.backToLichessLobby')}
            </button>
          </div>
        </main>
      </div>
    );
  }

  const baseOrientation = myColor === 'b' ? 'black' : 'white';
  const orientation: Color = flipped
    ? baseOrientation === 'white'
      ? 'black'
      : 'white'
    : baseOrientation;
  const topColor: 'w' | 'b' = orientation === 'white' ? 'b' : 'w';
  const bottomColor: 'w' | 'b' = orientation === 'white' ? 'w' : 'b';

  const displayFen = isViewingLive
    ? replay.currentFen
    : replay.fens[activePly] || replay.currentFen;
  const displayLastMove = (
    isViewingLive ? replay.lastMoves[totalPlies] : replay.lastMoves[activePly]
  ) as [Key, Key] | undefined;

  const getPlayerProps = (side: 'w' | 'b') => {
    const info = side === 'w' ? gameFull.white : gameFull.black;
    const name =
      info?.name ||
      (info?.aiLevel ? `Stockfish Lv.${info.aiLevel}` : side === 'w' ? 'White' : 'Black');
    const rating = info?.rating;
    const title = toKnownTitle(info?.title);
    const baseMs = side === 'w' ? gameState.wtime : gameState.btime;
    return { name, rating, title, baseMs };
  };

  const topP = getPlayerProps(topColor);
  const botP = getPlayerProps(bottomColor);
  const hasClock = Boolean(gameFull.clock);
  const clockRunning = Boolean(hasClock && !isOver && totalPlies >= 2);
  const unsupportedVariant = gameFull.variant.key !== 'standard' || serverInvalidInitialFen;

  const oppDrawOffered = Boolean(myColor === 'w' ? gameState.bdraw : gameState.wdraw);
  const myDrawOffered = Boolean(myColor === 'w' ? gameState.wdraw : gameState.bdraw);
  const oppTakebackOffered = Boolean(myColor === 'w' ? gameState.btakeback : gameState.wtakeback);
  const myTakebackOffered = Boolean(myColor === 'w' ? gameState.wtakeback : gameState.btakeback);
  const canTakeback = Boolean(!gameFull.rated && totalPlies > 0 && !isOver);
  const canAbort = Boolean(!isOver && totalPlies < 2);
  const statusInfo = formatLichessStatus(gameState.status, gameState.winner, lang);

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToLobby}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('lichess.backToLichessLobby')}
            title={t('lichess.backToLichessLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
            <PageHeader className="truncate" title={<>Lichess • {`${gameFull.speed.toUpperCase()} (${gameFull.variant.name})`}</>} />
            {!isOver && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ana/10 border border-ana/30 text-[10px] font-semibold text-ana shrink-0">
                <ShieldCheck className="w-3 h-3" />
                {t('lichess.fairPlayBadge')}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZen((z) => !z)}
            aria-pressed={zen}
            aria-label={t('bot.zenMode')}
            title={t('bot.zenMode')}
            className={`p-1.5 rounded-lg border transition-colors ${
              zen
                ? 'bg-safran border-safran text-safran-ustu'
                : 'bg-yuzey-2 border-cizgi hover:border-ana/50 text-metin'
            }`}
          >
            <Focus className="w-4 h-4" />
          </button>
          <a
            href={`${lichessHost}/${gameFull.id}`}
            target="_blank"
            rel="noreferrer"
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('lichess.openOnLichess')}
            title={t('lichess.openOnLichess')}
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={onToggleFlip}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={t('bot.flipBoard')}
            aria-label={t('bot.flipBoard')}
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('nav.settings')}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main
        className={`flex-1 w-full mx-auto p-2.5 sm:p-3 grid grid-cols-1 gap-3.5 items-start ${
          zen && !isOver ? 'max-w-[640px]' : 'max-w-5xl lg:grid-cols-[auto_1fr]'
        }`}
      >
        <LichessActiveGameBoard
          gameId={gameFull.id}
          lichessHost={lichessHost}
          errorMsg={errorMsg}
          onClearError={onClearError}
          unsupportedVariant={unsupportedVariant}
          unsupportedVariantText={t('lichess.unsupportedVariant')}
          openOnLichessText={t('lichess.openOnLichess')}
          gameStreamConnected={gameStreamConnected}
          reconnectingGameText={t('lichess.reconnectingGame')}
          isOver={isOver}
          isViewingLive={isViewingLive}
          activePly={activePly}
          totalPlies={totalPlies}
          backToLiveText={t('bot.backToLive')}
          onBackToLive={() => onSelectPly(null)}
          statusHeadline={statusInfo.headline}
          waitingFirstMoveText={t('lichess.waitingFirstMove')}
          yourTurnText={t('lichess.yourTurn')}
          opponentTurnText={t('lichess.opponentTurn')}
          turn={replay.turn}
          myColor={myColor}
          topColor={topColor}
          bottomColor={bottomColor}
          topP={topP}
          botP={botP}
          goneRemainingSec={goneRemainingSec}
          hasClock={hasClock}
          clockRunning={clockRunning}
          clockSyncKey={clockSyncKey}
          displayFen={displayFen}
          orientation={orientation}
          boardTheme={settings.boardTheme}
          displayLastMove={displayLastMove}
          resetSig={resetSig}
          sanMoves={replay.sanMoves}
          startTurn={replay.startTurn}
          onSelectPly={(ply) => onSelectPly(ply >= totalPlies ? null : ply)}
          onBoardMove={onBoardMove}
          pendingPromo={pendingPromo}
          onConfirmPromo={(piece) => {
            if (!pendingPromo) return;
            const p = pendingPromo;
            onClearPendingPromo();
            onSubmitUciMove(p.from, p.to, piece);
          }}
          onCancelPromo={() => {
            onClearPendingPromo();
            onResetSig();
          }}
          zen={zen && !isOver}
        />

        {(!zen || isOver) && (
          <LichessActiveGameSidebar
            gameId={gameFull.id}
            isOver={isOver}
            statusHeadline={statusInfo.headline}
            claimStatus={claimStatus}
            unsupportedVariant={unsupportedVariant}
            onAnalyzeFinished={onAnalyzeFinished}
            onBackToLobby={onBackToLobby}
            onNewSeek={onNewSeek}
            goneRemainingSec={goneRemainingSec}
            onClaimVictory={() =>
              onRunGameAction(() => claimLichessVictory(session.accessToken, gameFull.id))
            }
            oppDrawOffered={oppDrawOffered}
            onRespondDraw={(accept) =>
              onRunGameAction(() => respondLichessDraw(session.accessToken, gameFull.id, accept))
            }
            oppTakebackOffered={oppTakebackOffered}
            myTakebackOffered={myTakebackOffered}
            onRespondTakeback={(accept) =>
              onRunGameAction(() => respondLichessTakeback(session.accessToken, gameFull.id, accept))
            }
            sanMoves={replay.sanMoves}
            activePly={activePly}
            pgn={finishedPgn}
            startTurn={replay.startTurn}
            totalPlies={totalPlies}
            onSelectPly={(ply) => onSelectPly(ply < 0 || ply >= totalPlies ? null : ply)}
            isViewingLive={isViewingLive}
            currentFen={replay.currentFen}
            isMyTurnLive={isMyTurnLive}
            hasPendingOptimistic={hasPendingOptimistic}
            moveInputRef={moveInputRef}
            onKeyboardMove={onKeyboardMove}
            canAbort={canAbort}
            onAbort={() => onRunGameAction(() => abortLichessGame(session.accessToken, gameFull.id))}
            myDrawOffered={myDrawOffered}
            resignConfirm={resignConfirm}
            onResignClick={() => {
              if (settings.confirmResign && !resignConfirm) {
                onResignConfirmChange(true);
                if (resignTimerRef.current !== null) window.clearTimeout(resignTimerRef.current);
                resignTimerRef.current = window.setTimeout(() => {
                  resignTimerRef.current = null;
                  onResignConfirmChange(false);
                }, 3500);
              } else {
                if (resignTimerRef.current !== null) {
                  window.clearTimeout(resignTimerRef.current);
                  resignTimerRef.current = null;
                }
                onRunGameAction(() => resignLichessGame(session.accessToken, gameFull.id));
                onResignConfirmChange(false);
              }
            }}
            canTakeback={canTakeback}
            chatListRef={chatListRef}
            chatLines={chatLines}
            chatInput={chatInput}
            onChatInputChange={onChatInputChange}
            onSendChat={onSendChat}
            sendingChat={sendingChat}
          />
        )}
      </main>
    </div>
  );
}

