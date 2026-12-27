import { Compass, Eye, Lightbulb, RotateCcw, SkipForward, Trophy, X } from 'lucide-react';
import type { ReplayGuessResult } from '../../utils/chessbaseAnalysis';

export type ReplayTrainingSide = 'w' | 'b' | 'both';

interface ReplayTrainingBarProps {
  en: boolean;
  side: ReplayTrainingSide;
  manualDetour: boolean;
  attempts: number;
  totalScore: number;
  exactMatches: number;
  hintPieceText: string | null;
  lastFeedback: {
    playedSan: string;
    gameSan: string;
    result: ReplayGuessResult;
  } | null;
  isComplete: boolean;
  onChangeSide: (side: ReplayTrainingSide) => void;
  onRequestHint: () => void;
  onSkipMove: () => void;
  onToggleDetour: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function ReplayTrainingBar({
  en,
  side,
  manualDetour,
  attempts,
  totalScore,
  exactMatches,
  hintPieceText,
  lastFeedback,
  isComplete,
  onChangeSide,
  onRequestHint,
  onSkipMove,
  onToggleDetour,
  onRestart,
  onExit,
}: ReplayTrainingBarProps) {
  const avgPct = attempts > 0 ? Math.round(totalScore / attempts) : 0;

  return (
    <div className="px-3 py-2 border-b border-ana/40 bg-ana/10 text-xs space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 font-bold text-ana">
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            {en ? 'Replay Training' : 'Tekrar Antrenmanı'}
          </span>
          <div className="inline-flex rounded-lg border border-cizgi bg-yuzey p-0.5 text-[10px] font-semibold">
            {(
              [
                ['w', en ? 'White' : 'Beyaz'],
                ['b', en ? 'Black' : 'Siyah'],
                ['both', en ? 'Both' : 'İkisi'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeSide(id)}
                className={`px-2 py-0.5 rounded-md transition-colors ${
                  side === id ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {attempts > 0 && (
            <span className="font-mono text-[11px] text-metin tabular">
              {en ? 'Score' : 'Skor'}: <strong className="text-ana">{avgPct}%</strong> ({exactMatches}/{attempts})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isComplete && !manualDetour && (
            <>
              <button
                type="button"
                onClick={onRequestHint}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey border border-cizgi hover:border-safran/60 text-metin text-[11px] font-medium"
              >
                <Lightbulb className="w-3 h-3 text-safran" />
                {en ? 'Hint' : 'İpucu'}
              </button>
              <button
                type="button"
                onClick={onSkipMove}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin text-[11px] font-medium"
              >
                <SkipForward className="w-3 h-3 text-ana" />
                {en ? 'Show move' : 'Hamleyi göster'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onToggleDetour}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
              manualDetour
                ? 'bg-safran text-safran-ustu border-safran font-semibold'
                : 'bg-yuzey border-cizgi hover:border-ana/50 text-metin'
            }`}
            title={
              en
                ? 'Explore variations freely, then snap back to your training move'
                : 'Yan varyantları serbestçe incele, sonra kaldığın eğitim hamlesine dön'
            }
          >
            {manualDetour ? <RotateCcw className="w-3 h-3" /> : <Compass className="w-3 h-3 text-ana" />}
            {manualDetour
              ? en
                ? 'Return to training'
                : 'Eğitime dön'
              : en
                ? 'Manual analysis'
                : 'Serbest analiz'}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin text-[11px]"
          >
            <RotateCcw className="w-3 h-3" />
            {en ? 'Restart' : 'Baştan'}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey border border-cizgi hover:border-tehlike/50 text-metin-soluk hover:text-metin text-[11px]"
            aria-label={en ? 'Exit Replay Training' : 'Tekrar Antrenmanından Çık'}
          >
            <X className="w-3 h-3" />
            {en ? 'Exit' : 'Çık'}
          </button>
        </div>
      </div>

      {manualDetour ? (
        <p className="text-[11px] text-safran font-medium flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 shrink-0" />
          {en
            ? 'Manual analysis detour active — play any variation, then click Return to training.'
            : 'Serbest analiz modu açık — istediğin varyantı dene, bitince Eğitime dön düğmesine bas.'}
        </p>
      ) : isComplete ? (
        <p className="text-[11px] text-ana font-semibold">
          {en
            ? `Game complete! Final accuracy score: ${avgPct}% (${exactMatches}/${attempts} exact matches).`
            : `Maç tamamlandı! Toplam skor: %${avgPct} (${exactMatches}/${attempts} tam isabet).`}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          {lastFeedback ? (
            <span
              className={`font-medium ${
                lastFeedback.result.grade === 'exact' || lastFeedback.result.grade === 'strong_alt'
                  ? 'text-ana'
                  : lastFeedback.result.grade === 'playable'
                    ? 'text-safran'
                    : 'text-tehlike'
              }`}
            >
              <strong>{lastFeedback.playedSan}</strong> —{' '}
              {en ? lastFeedback.result.labelEn : lastFeedback.result.labelTr}{' '}
              {lastFeedback.playedSan !== lastFeedback.gameSan && (
                <span className="text-metin">
                  ({en ? 'Game:' : 'Maçta:'} <strong className="font-mono">{lastFeedback.gameSan}</strong>)
                </span>
              )}
            </span>
          ) : (
            <span className="text-metin-soluk">
              {en
                ? 'Guess the next move on the board. Future moves are hidden.'
                : 'Sıradaki hamleyi tahtada tahmin et. İlerideki hamleler gizlidir.'}
            </span>
          )}
          {hintPieceText && (
            <span className="inline-flex items-center gap-1 text-safran font-semibold">
              <Lightbulb className="w-3 h-3" />
              {hintPieceText}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
