import { BarChart3, RotateCcw, Swords, Trophy } from 'lucide-react';
import type { Role, RoomStatePayload } from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';
import type { GameAnalysis } from '../../engine/analyzer';
import type { OpeningInfo } from '../../hooks/useOpening';
import type { ReviewContext } from '../AnalysisSandboxView';

interface RoomFinishedCardProps {
  state: RoomStatePayload;
  role: Role;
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

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-bold text-ana">
          {uiText('Oyun Bitti (', 'Game over (')}
          {state.result})
        </span>
        <span className="text-xs px-2 py-0.5 rounded-lg bg-yuzey-2 text-metin-soluk">
          {terminationLabel}
        </span>
      </div>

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
            onClick={onRematch}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-safran hover:opacity-95 text-xs font-semibold text-safran-ustu"
          >
            <RotateCcw className="w-4 h-4" />
            {state.rematchOfferedBy && state.rematchOfferedBy !== role
              ? uiText('Rematch Kabul Et', 'Accept rematch')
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
