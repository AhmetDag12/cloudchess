import { useEffect, useRef } from 'react';
import { ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../i18n';
import { scrollChipIntoHorizontalContainer } from '../utils/scrollContainer';

interface InlineMoveStripProps {
  moves: string[];
  activePly: number;
  startTurn?: 'w' | 'b';
  onSelectPly: (ply: number) => void;
}

export function InlineMoveStrip({
  moves,
  activePly,
  startTurn = 'w',
  onSelectPly,
}: InlineMoveStripProps) {
  const { t } = useI18n();
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    if (activePly === 0) {
      strip.scrollLeft = 0;
    } else if (activePly >= moves.length) {
      strip.scrollLeft = strip.scrollWidth;
    } else {
      const target = strip.querySelector<HTMLElement>(`[data-ply="${activePly}"]`);
      scrollChipIntoHorizontalContainer(strip, target);
    }
  }, [moves.length, activePly]);

  const tokens: Array<{ key: string; label: string; ply?: number }> = [];
  if (startTurn === 'b' && moves.length > 0) {
    tokens.push({ key: 'num-1b', label: '1...' });
    tokens.push({ key: 'm-1', label: moves[0], ply: 1 });
    for (let i = 1; i < moves.length; i++) {
      const ply = i + 1;
      if (i % 2 === 1) {
        tokens.push({ key: `num-${ply}`, label: `${Math.floor((i + 1) / 2) + 1}.` });
      }
      tokens.push({ key: `m-${ply}`, label: moves[i], ply });
    }
  } else {
    for (let i = 0; i < moves.length; i++) {
      const ply = i + 1;
      if (i % 2 === 0) {
        tokens.push({ key: `num-${ply}`, label: `${i / 2 + 1}.` });
      }
      tokens.push({ key: `m-${ply}`, label: moves[i], ply });
    }
  }

  const isViewingPast = activePly < moves.length;

  return (
    <div className="lg:hidden w-full h-9 rounded-xl bg-yuzey border border-cizgi flex items-center overflow-hidden">
      <div
        ref={stripRef}
        className="flex-1 min-w-0 h-full overflow-x-auto no-scrollbar flex items-center gap-1 px-2 text-xs font-mono"
      >
        {tokens.length === 0 ? (
          <span className="text-[11px] font-sans text-metin-soluk truncate">{t('moves.empty')}</span>
        ) : (
          tokens.map((tok) =>
            tok.ply ? (
              <button
                key={tok.key}
                type="button"
                data-ply={tok.ply}
                onClick={() => onSelectPly(tok.ply!)}
                className={`px-1.5 py-0.5 rounded-md shrink-0 transition-colors touch-manipulation ${
                  activePly === tok.ply
                    ? 'bg-safran/30 text-metin font-bold'
                    : 'text-metin hover:bg-yuzey-2'
                }`}
              >
                {tok.label}
              </button>
            ) : (
              <span key={tok.key} className="text-metin-soluk text-[11px] shrink-0 select-none pl-0.5">
                {tok.label}
              </span>
            )
          )
        )}
      </div>

      <div className="shrink-0 h-full flex items-center gap-1 px-1.5 border-l border-cizgi bg-zemin/40">
        <button
          type="button"
          disabled={activePly <= 0}
          onClick={() => onSelectPly(Math.max(0, activePly - 1))}
          className="w-7 h-7 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.prev')}
          title={t('moves.prev')}
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={activePly >= moves.length}
          onClick={() => onSelectPly(Math.min(moves.length, activePly + 1))}
          className="w-7 h-7 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 flex items-center justify-center text-metin touch-manipulation"
          aria-label={t('moves.next')}
          title={t('moves.next')}
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        {isViewingPast && (
          <button
            type="button"
            onClick={() => onSelectPly(moves.length)}
            className="h-7 px-1.5 rounded-lg bg-safran text-safran-ustu text-[10px] font-bold inline-flex items-center gap-0.5 shrink-0 touch-manipulation"
            aria-label={t('moves.live')}
            title={t('moves.live')}
          >
            <ChevronLast className="w-3 h-3" />
            <span>{t('moves.live')}</span>
          </button>
        )}
      </div>
    </div>
  );
}
