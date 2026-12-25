import { percent } from '../i18n/language.ts';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import type { AnalyzedMove } from '../engine/analyzer';
import { useI18n } from '../i18n';
import { MoveBadge } from './MoveBadge';

interface BoardMoveControlsProps {
  moves: string[];
  activePly: number;
  startTurn?: 'w' | 'b';
  analyzedMove?: AnalyzedMove;
  criticalPlies?: number[];
  onSelectPly: (ply: number) => void;
  /** Optional variation-aware overrides so stepping inside a side branch stays on that branch */
  activeMoveSan?: string;
  totalPliesOverride?: number;
  isVariation?: boolean;
  canPrev?: boolean;
  canNext?: boolean;
  onFirst?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onLast?: () => void;
}

export function BoardMoveControls({
  moves,
  activePly,
  startTurn = 'w',
  analyzedMove,
  criticalPlies,
  onSelectPly,
  activeMoveSan,
  totalPliesOverride,
  isVariation = false,
  canPrev,
  canNext,
  onFirst,
  onPrev,
  onNext,
  onLast,
}: BoardMoveControlsProps) {
  const { t, lang } = useI18n();
  const maxPly = totalPliesOverride ?? moves.length;
  const prevEnabled = canPrev ?? activePly > 0;
  const nextEnabled = canNext ?? activePly < maxPly;

  const jumpCritical = (dir: 'prev' | 'next') => {
    if (!criticalPlies || criticalPlies.length === 0) return;
    if (dir === 'next') {
      const next = criticalPlies.find((p) => p > activePly);
      onSelectPly(next ?? criticalPlies[0]);
      return;
    }
    for (let i = criticalPlies.length - 1; i >= 0; i--) {
      if (criticalPlies[i] < activePly) {
        onSelectPly(criticalPlies[i]);
        return;
      }
    }
    onSelectPly(criticalPlies[criticalPlies.length - 1]);
  };

  let moveLabel = t('analysis.startPos');
  const shownSan = activeMoveSan || (activePly > 0 ? moves[activePly - 1] : '');
  if (activePly > 0 && shownSan) {
    if (startTurn === 'b') {
      const moveNum = Math.floor(activePly / 2) + 1;
      const isBlackMove = activePly % 2 === 1;
      moveLabel = `${moveNum}${isBlackMove ? '...' : '.'} ${shownSan}`;
    } else {
      const moveNum = Math.ceil(activePly / 2);
      const isWhiteMove = activePly % 2 === 1;
      moveLabel = `${moveNum}${isWhiteMove ? '.' : '...'} ${shownSan}`;
    }
  }

  const expText = analyzedMove?.explanation
    ? lang === 'en'
      ? analyzedMove.explanation.textEn
      : analyzedMove.explanation.textTr
    : undefined;

  return (
    <div className="w-full space-y-1.5">
      <div className="bg-yuzey border border-cizgi rounded-xl p-1 flex items-center gap-1">
        <button
          id="btn-analysis-first"
          type="button"
          disabled={!prevEnabled}
          onClick={() => (onFirst ? onFirst() : onSelectPly(0))}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.first')}
          title={t('moves.first')}
        >
          <ChevronFirst className="w-4 h-4" />
        </button>
        <button
          id="btn-analysis-prev"
          type="button"
          disabled={!prevEnabled}
          onClick={() => (onPrev ? onPrev() : onSelectPly(Math.max(0, activePly - 1)))}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.prev')}
          title={t('moves.prev')}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0 px-0.5 text-xs">
          {analyzedMove && <MoveBadge classification={analyzedMove.classification} size="xs" />}
          {isVariation && (
            <span className="px-1.5 py-0.5 rounded bg-safran/20 border border-safran/40 text-safran text-[10px] font-semibold shrink-0">
              {lang === 'en' ? 'Var' : 'Varyant'}
            </span>
          )}
          <span className="font-mono font-bold text-metin text-center break-words min-w-0">{moveLabel}</span>
          <span className="font-mono text-[10px] text-metin-soluk tabular shrink-0">
            {activePly}/{maxPly}
          </span>
        </div>

        <button
          id="btn-analysis-next"
          type="button"
          disabled={!nextEnabled}
          onClick={() => (onNext ? onNext() : onSelectPly(Math.min(maxPly, activePly + 1)))}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.next')}
          title={t('moves.next')}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          id="btn-analysis-last"
          type="button"
          disabled={!nextEnabled}
          onClick={() => (onLast ? onLast() : onSelectPly(maxPly))}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.last')}
          title={t('moves.last')}
        >
          <ChevronLast className="w-4 h-4" />
        </button>
      </div>

      {criticalPlies && criticalPlies.length > 0 && (
        <div className="flex items-center justify-between gap-1.5 px-1 text-[11px]">
          <button
            type="button"
            onClick={() => jumpCritical('prev')}
            className="flex-1 h-8 px-2 rounded-lg bg-yuzey border border-cizgi hover:border-safran/60 text-metin font-semibold inline-flex items-center justify-center gap-1 transition-colors"
            title={lang === 'en' ? 'Previous critical moment ([)' : 'Önceki kritik an ([)'}
            aria-label={lang === 'en' ? 'Previous critical moment' : 'Önceki kritik an'}
          >
            <ChevronLeft className="w-3.5 h-3.5 text-safran" />
            <span>{lang === 'en' ? 'Prev critical' : 'Önceki kritik'}</span>
          </button>
          <span className="inline-flex items-center gap-1 px-2 text-[10px] font-mono text-metin-soluk tabular shrink-0">
            <Sparkles className="w-3 h-3 text-ana" /> {criticalPlies.length}
          </span>
          <button
            type="button"
            onClick={() => jumpCritical('next')}
            className="flex-1 h-8 px-2 rounded-lg bg-yuzey border border-cizgi hover:border-safran/60 text-metin font-semibold inline-flex items-center justify-center gap-1 transition-colors"
            title={lang === 'en' ? 'Next critical moment (])' : 'Sonraki kritik an (])'}
            aria-label={lang === 'en' ? 'Next critical moment' : 'Sonraki kritik an'}
          >
            <span>{lang === 'en' ? 'Next critical' : 'Sonraki kritik'}</span>
            <ChevronRight className="w-3.5 h-3.5 text-safran" />
          </button>
        </div>
      )}

      {analyzedMove && (
        <div className="bg-yuzey border border-cizgi rounded-xl px-2.5 py-1.5 space-y-1 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <MoveBadge classification={analyzedMove.classification} size="sm" showLabel />
              {analyzedMove.bestMoveSan && analyzedMove.bestMoveUci !== analyzedMove.uci ? (
                <span className="text-ana truncate">
                  {t('analysis.bestMove')}:{' '}
                  <strong className="font-mono">{analyzedMove.bestMoveSan}</strong>
                </span>
              ) : analyzedMove.pvSan.length > 0 ? (
                <span className="hidden sm:inline font-mono text-metin-soluk truncate">
                  {analyzedMove.pvSan.slice(0, 5).join(' ')}
                </span>
              ) : null}
            </div>
            <span className="font-mono text-metin-soluk tabular shrink-0">
              {percent(Math.round(analyzedMove.accuracy))}
            </span>
          </div>
          {expText && (
            <div className="text-[11px] text-metin-soluk leading-snug">{expText}</div>
          )}
        </div>
      )}
    </div>
  );
}
