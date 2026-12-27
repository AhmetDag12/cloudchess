import { BarChart3, Clock, RotateCcw, Swords, Trophy } from 'lucide-react';
import type { Role, RoomStatePayload } from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';
import type { GameAnalysis } from '../../engine/analyzer';
import type { OpeningInfo } from '../../hooks/useOpening';
import type { ReviewContext } from '../AnalysisSandboxView';

interface RoomFinishedCardProps {
  state: RoomStatePayload;
  role: Role;
  opponentConnected?: boolean;
  terminationLabel: string;
  analyzing: { cur: number; total: number } | null;
  analysis: GameAnalysis | null;
  analysisError: string | null;
  totalPlies: number;
  opening: OpeningInfo | null;
  lang: string;
  onRunAnalysis: () => void;
  onRematch: () => void;
  onNewOpponent?: () => void;
  onOpenTournament?: (tournamentId: string) => void;
  onOpenFullAnalysis?: (ctx: ReviewContext) => void;
}

export function RoomFinishedCard({
  state,
  role,
  opponentConnected = true,
  terminationLabel,
  analyzing,
  analysis,
  analysisError,
  totalPlies,
  opening,
  lang,
  onRunAnalysis,
  onRematch,
  onNewOpponent,
  onOpenTournament,
  onOpenFullAnalysis,
}: RoomFinishedCardProps) {
  const isEventRoom = Boolean(state.tournamentId || state.simulId);
  const isCorrespondence = Boolean(state.timeControl.daysPerMove && state.timeControl.daysPerMove > 0);
  const showTournamentReturn = Boolean(state.tournamentId && onOpenTournament);
  const showRematch = role !== 'spectator' && !isEventRoom;
  const showNewOpponent = Boolean(onNewOpponent && role !== 'spectator' && !isEventRoom && !isCorrespondence);
  const hasSecondaryAction = showTournamentReturn || showRematch;

  const myDelta = role === 'w' || role === 'b' ? state.ratingDeltas?.[role] : undefined;
  const outcome: 'win' | 'loss' | 'draw' | 'neutral' = (() => {
    if (state.result === '1/2-1/2') return 'draw';
    if (role !== 'w' && role !== 'b') return 'neutral';
    if (state.result === '1-0') return role === 'w' ? 'win' : 'loss';
    if (state.result === '0-1') return role === 'b' ? 'win' : 'loss';
    return 'neutral';
  })();

  const bannerCls =
    outcome === 'win'
      ? 'bg-ana/15 border-ana/45 text-ana'
      : outcome === 'loss'
        ? 'bg-tehlike/15 border-tehlike/45 text-tehlike'
        : 'bg-yuzey-2 border-cizgi text-metin';

  const outcomeTitle =
    outcome === 'win'
      ? uiText('Kazandın!', 'You won!')
      : outcome === 'loss'
        ? uiText('Kaybettin', 'You lost')
        : outcome === 'draw'
          ? uiText('Berabere', 'Draw')
          : uiText('Oyun Bitti', 'Game over');

  const rematchDisabled = !opponentConnected && !state.rematchOfferedBy;

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-2.5">
      <div className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${bannerCls}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-extrabold text-sm">{outcomeTitle}</span>
          <span className="font-mono text-xs font-bold opacity-90">({state.result})</span>
          {myDelta !== undefined && (
            <span
              className={`px-1.5 py-0.5 rounded-md font-mono text-[11px] font-extrabold tabular ${
                myDelta > 0
                  ? 'bg-ana text-ana-ustu'
                  : myDelta < 0
                    ? 'bg-tehlike text-tehlike-ustu'
                    : 'bg-yuzey text-metin-soluk'
              }`}
            >
              {myDelta > 0 ? `+${myDelta}` : myDelta}
            </span>
          )}
        </div>
        <span className="text-[11px] px-2 py-0.5 rounded-lg bg-yuzey/80 border border-cizgi text-metin-soluk shrink-0">
          {terminationLabel}
        </span>
      </div>

      {state.tournamentId && role !== 'spectator' && (
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-safran/10 border border-safran/35 text-[11px] text-metin">
          <Clock className="w-3.5 h-3.5 text-safran shrink-0" />
          <span>
            {uiText(
              'Sonraki turnuva eşleştirmesi hazır olduğunda otomatik bildirim gelir.',
              'Waiting for the next tournament round — you can stay here or return to standings.'
            )}
          </span>
        </div>
      )}

      <div className={`grid gap-2 ${hasSecondaryAction ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          disabled={Boolean(analyzing) || totalPlies === 0}
          onClick={onRunAnalysis}
          className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-50 text-xs font-semibold text-ana-ustu"
        >
          <BarChart3 className="w-4 h-4" />
          {analyzing
            ? isEnglish()
              ? `Analysis (${analyzing.cur}/${analyzing.total})`
              : `Analiz (${analyzing.cur}/${analyzing.total})`
            : analysis
              ? uiText('Yeniden Analiz', 'Analyze again')
              : uiText('Stockfish Analiz', 'Stockfish analysis')}
        </button>

        {showTournamentReturn && state.tournamentId && onOpenTournament && (
          <button
            type="button"
            onClick={() => onOpenTournament(state.tournamentId!)}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-safran hover:opacity-95 text-xs font-semibold text-safran-ustu"
          >
            <Trophy className="w-4 h-4" />
            {uiText('Turnuvaya Dön', 'Back to tournament')}
          </button>
        )}

        {showRematch && (
          <button
            type="button"
            disabled={rematchDisabled}
            onClick={onRematch}
            title={
              rematchDisabled
                ? uiText('Rakip odadan ayrıldığı için rövanş teklif edilemez.', 'Opponent left the room.')
                : undefined
            }
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-safran hover:opacity-95 disabled:opacity-45 text-xs font-semibold text-safran-ustu"
          >
            <RotateCcw className="w-4 h-4" />
            {rematchDisabled
              ? uiText('Rakip ayrıldı', 'Opponent left')
              : state.rematchOfferedBy && state.rematchOfferedBy !== role
                ? uiText('Rövanşı Kabul Et', 'Accept rematch')
                : state.rematchOfferedBy === role
                  ? uiText('Rakip Bekleniyor...', 'Waiting for opponent…')
                  : uiText('Rövanş', 'Rematch')}
          </button>
        )}
      </div>

      {showNewOpponent && onNewOpponent && (
        <button
          type="button"
          onClick={onNewOpponent}
          className="w-full min-h-10 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
        >
          <Swords className="w-3.5 h-3.5 text-ana" />
          {lang === 'en' ? 'New opponent (same time control)' : 'Yeni Rakip (aynı tempoda)'}
        </button>
      )}

      {onOpenFullAnalysis && state.pgn && (
        <button
          type="button"
          onClick={() =>
            onOpenFullAnalysis({
              id: state.gameId,
              isCloudGame: true,
              pgn: state.pgn,
              initialFen: state.initialFen,
              result: state.result,
              userColor: role === 'w' || role === 'b' ? role : null,
              whiteName: state.players.w?.handle || state.players.w?.name,
              blackName: state.players.b?.handle || state.players.b?.name,
              openingLabel: opening ? `${opening.eco} ${opening.name}` : undefined,
              autoAnalyze: !analysis,
              initialAnalysis: analysis ?? undefined,
            })
          }
          className="w-full min-h-10 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
        >
          {lang === 'en'
            ? 'Open in Analysis Studio (Maia + Stockfish)'
            : 'Maia + Stockfish Stüdyosunda incele'}
        </button>
      )}

      {analysisError && <p className="text-xs text-tehlike">{analysisError}</p>}
    </div>
  );
}
