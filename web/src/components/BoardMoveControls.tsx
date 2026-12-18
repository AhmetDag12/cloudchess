import { percent } from '../i18n/language.ts';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type { AnalyzedMove } from '../engine/analyzer';
import { useI18n } from '../i18n';
import { MoveBadge } from './MoveBadge';

interface BoardMoveControlsProps {
  moves: string[];
  activePly: number;
  startTurn?: 'w' | 'b';
  analyzedMove?: AnalyzedMove;
  onSelectPly: (ply: number) => void;
}

export function BoardMoveControls({
  moves,
  activePly,
  startTurn = 'w',
  analyzedMove,
  onSelectPly,
}: BoardMoveControlsProps) {
  const { t, lang } = useI18n();
  const maxPly = moves.length;

  let moveLabel = t('analysis.startPos');
  if (activePly > 0 && moves[activePly - 1]) {
    const san = moves[activePly - 1];
    if (startTurn === 'b') {
      const moveNum = Math.floor(activePly / 2) + 1;
      const isBlackMove = activePly % 2 === 1;
      moveLabel = `${moveNum}${isBlackMove ? '...' : '.'} ${san}`;
    } else {
      const moveNum = Math.ceil(activePly / 2);
      const isWhiteMove = activePly % 2 === 1;
      moveLabel = `${moveNum}${isWhiteMove ? '.' : '...'} ${san}`;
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
          disabled={activePly <= 0}
          onClick={() => onSelectPly(0)}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.first')}
          title={t('moves.first')}
        >
          <ChevronFirst className="w-4 h-4" />
        </button>
        <button
          id="btn-analysis-prev"
          type="button"
          disabled={activePly <= 0}
          onClick={() => onSelectPly(Math.max(0, activePly - 1))}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.prev')}
          title={t('moves.prev')}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0 px-0.5 text-xs">
          {analyzedMove && <MoveBadge classification={analyzedMove.classification} size="xs" />}
          <span className="font-mono font-bold text-metin text-center break-words min-w-0">{moveLabel}</span>
          <span className="font-mono text-[10px] text-metin-soluk tabular shrink-0">
            {activePly}/{maxPly}
          </span>
        </div>

        <button
          id="btn-analysis-next"
          type="button"
          disabled={activePly >= maxPly}
          onClick={() => onSelectPly(Math.min(maxPly, activePly + 1))}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.next')}
          title={t('moves.next')}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          id="btn-analysis-last"
          type="button"
          disabled={activePly >= maxPly}
          onClick={() => onSelectPly(maxPly)}
          className="h-9 min-w-[38px] sm:min-w-[42px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 active:scale-95 disabled:opacity-35 transition-all flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.last')}
          title={t('moves.last')}
        >
          <ChevronLast className="w-4 h-4" />
        </button>
      </div>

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
