import { uiText, isEnglish } from '../i18n/language.ts';
import { useMemo, useState } from 'react';
import type { AnalyzedMove, MoveClass } from '../engine/analyzer';
import { MoveBadge } from './MoveBadge';

interface EvalGraphProps {
  moves: AnalyzedMove[];
  selectedPly: number;
  initialWinWhite?: number;
  onSelectPly: (ply: number) => void;
}

function formatEvalShort(m: AnalyzedMove): string {
  const ev = m.evalAfter;
  if (ev.mated === 'b') return '1-0';
  if (ev.mated === 'w') return '0-1';
  if (ev.mate !== undefined) return `M${Math.abs(ev.mate)}`;
  const cp = ev.cp ?? 0;
  return `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)}`;
}

const MARKER_META: Partial<Record<MoveClass, { color: string; r: number; symbol: string }>> = {
  Brilliant: { color: '#22d3ee', r: 3.6, symbol: '!!' },
  Great: { color: '#38bdf8', r: 3.2, symbol: '!' },
  Mistake: { color: '#eab308', r: 2.8, symbol: '?' },
  Miss: { color: '#f97316', r: 3.2, symbol: 'Miss' },
  Blunder: { color: '#f43f5e', r: 3.6, symbol: '??' },
};

const LEGEND_ORDER: MoveClass[] = ['Brilliant', 'Great', 'Mistake', 'Miss', 'Blunder'];

export function EvalGraph({ moves, selectedPly, initialWinWhite, onSelectPly }: EvalGraphProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const en = isEnglish();

  const legendCounts = useMemo(() => {
    const counts: Partial<Record<MoveClass, number>> = {};
    for (const m of moves) {
      if (MARKER_META[m.classification]) {
        counts[m.classification] = (counts[m.classification] ?? 0) + 1;
      }
    }
    return counts;
  }, [moves]);

  if (moves.length === 0) return null;

  const W = 400;
  const H = 96;
  const startWin =
    typeof initialWinWhite === 'number' && Number.isFinite(initialWinWhite)
      ? initialWinWhite
      : (moves[0]?.winBeforeWhite ?? 50);
  const points = [startWin, ...moves.map((m) => m.winAfterWhite)];
  const total = points.length - 1;

  const xOf = (ply: number) => (total <= 0 ? 0 : (ply / total) * W);
  const yOf = (winPct: number) => H - (Math.max(0, Math.min(100, winPct)) / 100) * H;

  const linePath = points
    .map((pct, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(pct).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`;
  const activePly = Math.min(total, Math.max(0, selectedPly));
  const activeX = xOf(activePly);
  const focusMove =
    hoverIdx !== null && hoverIdx > 0
      ? moves[hoverIdx - 1]
      : activePly > 0
        ? moves[activePly - 1]
        : undefined;
  const showFocusBadge =
    focusMove &&
    focusMove.classification !== 'Book' &&
    focusMove.classification !== 'Good' &&
    focusMove.classification !== 'Best';

  const activeLegend = LEGEND_ORDER.filter((cls) => (legendCounts[cls] ?? 0) > 0);

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-metin shrink-0">
          {uiText("Değerlendirme Grafiği", "Evaluation graph")}
        </span>
        <span className="font-mono text-metin-soluk inline-flex items-center gap-1.5 min-w-0 truncate">
          {focusMove ? (
            <>
              {showFocusBadge && <MoveBadge classification={focusMove.classification} size="xs" />}
              <span className="truncate">
                {Math.ceil(focusMove.ply / 2)}
                {focusMove.color === 'w' ? '.' : '...'} {focusMove.san} ({formatEvalShort(focusMove)})
              </span>
              {focusMove.winDrop >= 5 && (
                <span className="text-tehlike font-semibold shrink-0">
                  −{Math.round(focusMove.winDrop)}%
                </span>
              )}
            </>
          ) : (
            uiText("Başlangıç", "Start")
          )}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="slider"
        tabIndex={0}
        aria-label={uiText("Değerlendirme grafiği hamle seçici", "Evaluation graph move scrubber")}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={activePly}
        className="w-full h-24 rounded-lg overflow-hidden bg-yuzey-2 cursor-pointer select-none border border-cizgi focus:outline-none focus:ring-2 focus:ring-ana/60"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onSelectPly(Math.max(0, activePly - 1));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onSelectPly(Math.min(total, activePly + 1));
          } else if (e.key === 'Home') {
            e.preventDefault();
            onSelectPly(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            onSelectPly(total);
          }
        }}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          onSelectPly(Math.round(ratio * total));
        }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          setHoverIdx(Math.round(ratio * total));
        }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Beyaz avantaj alanı */}
        <path d={areaPath} fill="#e2e8f0" fillOpacity="0.88" />
        {/* Eşitlik çizgisi */}
        <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="#64748b" strokeDasharray="3 3" strokeWidth="1" />
        {/* Değerlendirme eğrisi */}
        <path d={linePath} fill="none" stroke="#e5a93c" strokeWidth="1.8" />

        {/* Kritik hamle işaretleri */}
        {moves.map((m) => {
          const meta = MARKER_META[m.classification];
          if (!meta) return null;
          const isFocused = m.ply === focusMove?.ply;
          const cx = xOf(m.ply);
          const cy = yOf(m.winAfterWhite);
          return (
            <g key={m.ply}>
              {isFocused && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={meta.r + 2.6}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="1.2"
                  strokeOpacity="0.8"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isFocused ? meta.r + 1.1 : meta.r}
                fill={meta.color}
                stroke="#0b0e11"
                strokeWidth="1"
              />
            </g>
          );
        })}

        {/* Seçili hamle dikey çizgisi */}
        <line x1={activeX} y1={0} x2={activeX} y2={H} stroke="#2ea06b" strokeWidth="2" />
      </svg>

      {activeLegend.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-metin-soluk pt-0.5">
          {activeLegend.map((cls) => {
            const meta = MARKER_META[cls]!;
            const label =
              cls === 'Miss'
                ? en
                  ? 'Miss'
                  : 'Kaçan'
                : meta.symbol;
            return (
              <span key={cls} className="inline-flex items-center gap-1 font-mono">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
                <span>
                  {label} {legendCounts[cls]}
                </span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
