import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { AnalyzedMove } from '../../engine/analyzer';
import { useI18n } from '../../i18n';
import { extractUnifiedKeyMoments } from '../../utils/chessbaseAnalysis';
import { MoveBadge } from '../MoveBadge';

interface GuidedReviewBarProps {
  moves: AnalyzedMove[];
  selectedPly: number;
  onSelectPly: (ply: number) => void;
  onPlayLineFromPly?: (plyBefore: number, ucis: string[]) => void;
  onRetryOnBoard?: (move?: AnalyzedMove) => void;
}

export function GuidedReviewBar({
  moves,
  selectedPly,
  onSelectPly,
  onPlayLineFromPly,
  onRetryOnBoard,
}: GuidedReviewBarProps) {
  const { lang } = useI18n();
  const en = lang === 'en';

  const critical = useMemo(() => extractUnifiedKeyMoments(moves), [moves]);

  if (critical.length === 0) return null;

  const currentIdx = critical.findIndex((m) => m.ply === selectedPly);
  const activeCritical = currentIdx >= 0 ? critical[currentIdx] : undefined;

  const goStep = (dir: -1 | 1) => {
    if (currentIdx === -1) {
      const target =
        dir === 1
          ? critical.find((m) => m.ply > selectedPly) ?? critical[0]
          : [...critical].reverse().find((m) => m.ply < selectedPly) ?? critical[critical.length - 1];
      onSelectPly(target.ply);
      return;
    }
    const nextIdx = (currentIdx + dir + critical.length) % critical.length;
    onSelectPly(critical[nextIdx].ply);
  };

  const hasPv = Boolean(
    activeCritical &&
      activeCritical.pvUci &&
      activeCritical.pvUci.length > 0 &&
      onPlayLineFromPly
  );

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-safran shrink-0" />
          <span className="text-[11px] font-semibold text-metin truncate">
            {en ? 'Key moments tour' : 'Kritik anlar turu'}
          </span>
          <span className="text-[10px] font-mono text-metin-soluk shrink-0">
            {currentIdx >= 0 ? `${currentIdx + 1}/${critical.length}` : `0/${critical.length}`}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => goStep(-1)}
            className="w-7 h-7 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 text-metin flex items-center justify-center transition-colors"
            aria-label={en ? 'Previous key moment' : 'Önceki kritik an'}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goStep(1)}
            className="w-7 h-7 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 text-metin flex items-center justify-center transition-colors"
            aria-label={en ? 'Next key moment' : 'Sonraki kritik an'}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {activeCritical ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-cizgi/60 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <MoveBadge classification={activeCritical.classification} size="xs" />
            <span className="font-mono font-bold text-metin">
              {Math.ceil(activeCritical.ply / 2)}
              {activeCritical.color === 'w' ? '.' : '...'} {activeCritical.san}
            </span>
            {activeCritical.bestMoveSan &&
              activeCritical.bestMoveSan !== activeCritical.san &&
              activeCritical.classification !== 'Brilliant' &&
              activeCritical.classification !== 'Great' && (
                <span className="text-metin-soluk truncate">
                  → <strong className="font-mono text-ana">{activeCritical.bestMoveSan}</strong>
                </span>
              )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasPv && (
              <button
                type="button"
                onClick={() =>
                  onPlayLineFromPly?.(
                    Math.max(0, activeCritical.ply - 1),
                    activeCritical.pvUci!.slice(0, 4)
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-ana/15 border border-ana/40 text-ana text-[10px] font-semibold hover:bg-ana/25 transition-colors"
              >
                <Play className="w-2.5 h-2.5" />
                {en ? 'Play line' : 'Devamını oynat'}
              </button>
            )}
            {onRetryOnBoard &&
              activeCritical.classification !== 'Brilliant' &&
              activeCritical.classification !== 'Great' && (
                <button
                  type="button"
                  onClick={() => onRetryOnBoard(activeCritical)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-safran/15 border border-safran/40 text-safran text-[10px] font-semibold hover:bg-safran/25 transition-colors"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  {en ? 'Retry on board' : 'Tahtada dene'}
                </button>
              )}
          </div>
        </div>
      ) : (
        <p className="text-[10px] text-metin-soluk">
          {en
            ? 'Step through blunders, misses, mistakes, and brilliant moves.'
            : 'Büyük hatalar, kaçan fırsatlar ve parlak hamleler arasında adım adım gezin.'}
        </p>
      )}
    </div>
  );
}
