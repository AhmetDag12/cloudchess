import type { RefObject } from 'react';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Flag,
  Handshake,
  MessageSquare,
  Send,
  Undo2,
  X,
  Zap,
} from 'lucide-react';
import type { PromotionPiece } from '../../../../shared/protocol';
import { LICHESS_HOST } from '../../lichess/auth';
import type { LichessChatLine } from '../../lichess/boardApi';
import { useI18n } from '../../i18n';
import { uiText } from '../../i18n/language.ts';
import { KeyboardMoveInput } from '../KeyboardMoveInput';
import { StudioMenuIcon } from '../MenuIcons';
import { MoveList } from '../MoveList';

export type LichessClaimStatus =
  | null
  | { state: 'pending' }
  | { state: 'applied'; ratingBefore: number; ratingAfter: number; ratingDelta: number }
  | { state: 'skipped'; reason: string }
  | { state: 'error'; message: string };

interface LichessActiveGameSidebarProps {
  gameId: string;
  isOver: boolean;
  statusHeadline: string;
  claimStatus: LichessClaimStatus;
  unsupportedVariant: boolean;
  onAnalyzeFinished: () => void;
  onBackToLobby: () => void;
  onNewSeek?: () => void;
  goneRemainingSec: number | null;
  onClaimVictory: () => void;
  oppDrawOffered: boolean;
  onRespondDraw: (accept: boolean) => void;
  oppTakebackOffered: boolean;
  myTakebackOffered?: boolean;
  onRespondTakeback: (accept: boolean) => void;
  sanMoves: string[];
  activePly: number;
  pgn: string;
  startTurn: 'w' | 'b';
  totalPlies: number;
  onSelectPly: (ply: number) => void;
  isViewingLive: boolean;
  currentFen: string;
  isMyTurnLive: boolean;
  hasPendingOptimistic: boolean;
  moveInputRef: RefObject<HTMLInputElement>;
  onKeyboardMove: (from: string, to: string, promo?: PromotionPiece) => void;
  canAbort: boolean;
  onAbort: () => void;
  myDrawOffered: boolean;
  resignConfirm: boolean;
  onResignClick: () => void;
  canTakeback: boolean;
  chatListRef: RefObject<HTMLDivElement>;
  chatLines: LichessChatLine[];
  chatInput: string;
  onChatInputChange: (v: string) => void;
  onSendChat: (e: React.FormEvent) => void;
  sendingChat: boolean;
}

export function LichessActiveGameSidebar({
  gameId,
  isOver,
  statusHeadline,
  claimStatus,
  unsupportedVariant,
  onAnalyzeFinished,
  onBackToLobby,
  onNewSeek,
  goneRemainingSec,
  onClaimVictory,
  oppDrawOffered,
  onRespondDraw,
  oppTakebackOffered,
  myTakebackOffered = false,
  onRespondTakeback,
  sanMoves,
  activePly,
  pgn,
  startTurn,
  totalPlies,
  onSelectPly,
  isViewingLive,
  currentFen,
  isMyTurnLive,
  hasPendingOptimistic,
  moveInputRef,
  onKeyboardMove,
  canAbort,
  onAbort,
  myDrawOffered,
  resignConfirm,
  onResignClick,
  canTakeback,
  chatListRef,
  chatLines,
  chatInput,
  onChatInputChange,
  onSendChat,
  sendingChat,
}: LichessActiveGameSidebarProps) {
  const { t } = useI18n();

  return (
    <aside className="space-y-3 min-w-0">
      {/* Result banner & post-game analysis CTA */}
      {isOver && (
        <div className="kart p-3.5 space-y-2.5 border-ana/50">
          <div className="text-sm font-extrabold text-metin">{statusHeadline}</div>
          {claimStatus && (
            <div
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                claimStatus.state === 'applied'
                  ? claimStatus.ratingDelta >= 0
                    ? 'bg-ana/10 border-ana/35 text-ana'
                    : 'bg-tehlike/10 border-tehlike/35 text-tehlike'
                  : claimStatus.state === 'error'
                    ? 'bg-tehlike/10 border-tehlike/35 text-tehlike'
                    : 'bg-zemin border-cizgi text-metin-soluk'
              }`}
            >
              {claimStatus.state === 'pending' && (
                <span className="font-medium animate-pulse">{t('lichess.eloUpdating')}</span>
              )}
              {claimStatus.state === 'applied' && (
                <>
                  <span className="font-semibold text-metin">{t('lichess.eloUpdated')}</span>
                  <span className="font-mono font-bold tabular">
                    {claimStatus.ratingBefore} → {claimStatus.ratingAfter} (
                    {claimStatus.ratingDelta >= 0
                      ? `+${claimStatus.ratingDelta}`
                      : claimStatus.ratingDelta}
                    )
                  </span>
                </>
              )}
              {claimStatus.state === 'skipped' && (
                <span className="leading-snug">{claimStatus.reason}</span>
              )}
              {claimStatus.state === 'error' && (
                <span className="leading-snug">{claimStatus.message}</span>
              )}
            </div>
          )}
          <div className="grid grid-cols-1 gap-2">
            {!unsupportedVariant && (
              <button
                type="button"
                onClick={onAnalyzeFinished}
                className="btn-tok btn-tok-ana w-full inline-flex items-center justify-center gap-1.5 text-xs"
              >
                <StudioMenuIcon name="analysis" active className="w-4 h-4 shrink-0" />
                {t('lichess.analyzeStockfish')}
              </button>
            )}
            {onNewSeek && (
              <button
                type="button"
                onClick={onNewSeek}
                className="btn-tok w-full bg-safran hover:opacity-95 text-safran-ustu inline-flex items-center justify-center gap-1.5 text-xs font-bold"
              >
                <Zap className="w-3.5 h-3.5" />
                {uiText('Yeni Rakip Ara', 'New Seek')}
              </button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={`${LICHESS_HOST}/${gameId}`}
                target="_blank"
                rel="noreferrer"
                className="btn-tok btn-ikincil inline-flex items-center justify-center gap-1 text-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {t('lichess.openOnLichess')}
              </a>
              <button
                type="button"
                onClick={onBackToLobby}
                className="btn-tok btn-ikincil inline-flex items-center justify-center gap-1 text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('lichess.backToLichessLobby')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Opponent gone notification & Claim Victory */}
      {!isOver && goneRemainingSec !== null && (
        <div className="kart p-3 border-safran/60 bg-safran/10 space-y-2">
          <div className="text-xs font-semibold text-safran">
            {t('lichess.opponentGone')} {goneRemainingSec > 0 ? `(${goneRemainingSec}s)` : ''}
          </div>
          <button
            type="button"
            disabled={goneRemainingSec > 0}
            onClick={onClaimVictory}
            className="btn-tok btn-tok-ana w-full text-xs disabled:opacity-50"
          >
            {t('lichess.claimVictory')}
          </button>
        </div>
      )}

      {/* Incoming Draw or Takeback offers */}
      {!isOver && oppDrawOffered && (
        <div className="kart p-3 border-safran/60 bg-safran/10 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-safran">{t('lichess.drawAccept')}?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRespondDraw(true)}
              className="px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRespondDraw(false)}
              className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-xs font-bold"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {!isOver && oppTakebackOffered && (
        <div className="kart p-3 border-safran/60 bg-safran/10 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-safran">{t('lichess.takebackAccept')}?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRespondTakeback(true)}
              className="px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-xs font-bold"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRespondTakeback(false)}
              className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-xs font-bold"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <MoveList
        moves={sanMoves}
        activePly={activePly}
        pgn={pgn}
        startTurn={startTurn}
        allowPgnExport={isOver}
        onSelectPly={(ply) => onSelectPly(ply >= totalPlies ? -1 : ply)}
      />

      {!isOver && isViewingLive && (
        <KeyboardMoveInput
          fen={currentFen}
          disabled={unsupportedVariant || !isMyTurnLive || hasPendingOptimistic}
          inputRef={moveInputRef}
          onPlayMove={onKeyboardMove}
        />
      )}

      {/* Game action controls */}
      {!isOver && (
        <div className="grid grid-cols-2 gap-2">
          {canAbort ? (
            <button
              type="button"
              onClick={onAbort}
              className="btn-tok btn-ikincil col-span-2 inline-flex items-center justify-center gap-1.5 text-xs"
            >
              <X className="w-3.5 h-3.5" />
              {t('lichess.abort')}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onRespondDraw(!myDrawOffered)}
                className={`btn-tok inline-flex items-center justify-center gap-1.5 text-xs ${
                  myDrawOffered
                    ? 'bg-safran/25 border border-safran/60 text-metin font-semibold'
                    : 'btn-ikincil'
                }`}
              >
                <Handshake className="w-3.5 h-3.5" />
                {myDrawOffered ? t('lichess.drawCancel') : t('lichess.drawOffer')}
              </button>
              <button
                type="button"
                onClick={onResignClick}
                className={`btn-tok ${
                  resignConfirm ? 'btn-tehlike' : 'btn-ikincil'
                } inline-flex items-center justify-center gap-1.5 text-xs`}
              >
                <Flag className="w-3.5 h-3.5" />
                {resignConfirm ? t('lichess.resignConfirm') : t('lichess.resign')}
              </button>
              {canTakeback && (
                <button
                  type="button"
                  onClick={() => onRespondTakeback(!myTakebackOffered)}
                  className={`btn-tok col-span-2 inline-flex items-center justify-center gap-1.5 text-xs ${
                    myTakebackOffered
                      ? 'bg-safran/25 border border-safran/60 text-metin font-semibold'
                      : 'btn-ikincil'
                  }`}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  {myTakebackOffered
                    ? `${t('lichess.takeback')} (${t('lobby.cancel')})`
                    : t('lichess.takeback')}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Player chat */}
      <div className="kart overflow-hidden flex flex-col">
        <div className="px-3 py-2 border-b border-cizgi flex items-center gap-1.5 text-xs font-semibold text-metin">
          <MessageSquare className="w-3.5 h-3.5 text-ana" />
          {t('lichess.chatTitle')}
        </div>
        <div ref={chatListRef} className="h-32 overflow-y-auto px-3 py-2 space-y-1.5 text-xs">
          {chatLines.length === 0 ? (
            <p className="text-metin-soluk text-[11px]">{t('lichess.chatEmpty')}</p>
          ) : (
            chatLines.map((c, idx) => (
              <div key={idx} className="leading-snug break-words">
                <span className="font-bold text-ana">{c.username}: </span>
                <span className="text-metin">{c.text}</span>
              </div>
            ))
          )}
        </div>
        <form onSubmit={onSendChat} className="p-2 border-t border-cizgi flex gap-1.5">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => onChatInputChange(e.target.value)}
            placeholder={t('lichess.chatPlaceholder')}
            maxLength={140}
            className="flex-1 h-8 px-2.5 rounded-lg bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
          />
          <button
            type="submit"
            disabled={sendingChat || !chatInput.trim()}
            className="h-8 px-2.5 rounded-lg bg-ana text-ana-ustu text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
            aria-label={t('lichess.chatSend')}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}
