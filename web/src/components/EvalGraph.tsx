import { uiText, isEnglish } from '../i18n/language.ts';
import { useMemo, useRef, useState } from 'react';
import type { AnalyzedMove, MoveClass } from '../engine/analyzer';
import { MoveBadge } from './MoveBadge';

interface EvalGraphProps {
  moves: AnalyzedMove[];
  selectedPly: number;
  initialWinWhite?: number;
  initialCp?: number;
  onSelectPly: (ply: number) => void;
}

function formatEvalShort(m: AnalyzedMove): string {
  const ev = m.evalAfter;
  if (ev.mated === 'b') return '1-0';
  if (ev.mated === 'w') return '0-1';
  if (ev.mate !== undefined) return `${ev.mate > 0 ? '+' : '-'}M${Math.abs(ev.mate)}`;
  const cp = ev.cp ?? 0;
  return `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)}`;
}

function evalToClampedCp(ev: AnalyzedMove['evalAfter']): number {
  if (ev.mated === 'b') return 800;
  if (ev.mated === 'w') return -800;
  if (ev.mate !== undefined) return ev.mate > 0 ? 750 : -750;
  return Math.max(-800, Math.min(800, ev.cp ?? 0));
}

function countNonKing(fen: string): number {
  const board = fen.split(' ')[0] || '';
  let n = 0;
  for (const ch of board) {
    if (/[pnbrqPNBRQ]/.test(ch)) n++;
  }
  return n;
}

const MARKER_META: Partial<Record<MoveClass, { color: string; r: number; symbol: string }>> = {
  Brilliant: { color: '#22d3ee', r: 3.6, symbol: '!!' },
  Great: { color: '#38bdf8', r: 3.2, symbol: '!' },
  Inaccuracy: { color: '#94a3b8', r: 2.1, symbol: '?!' },
  Mistake: { color: '#eab308', r: 2.8, symbol: '?' },
  Miss: { color: '#f97316', r: 3.2, symbol: 'Miss' },
  Blunder: { color: '#f43f5e', r: 3.6, symbol: '??' },
};

const LEGEND_ORDER: MoveClass[] = ['Brilliant', 'Great', 'Inaccuracy', 'Mistake', 'Miss', 'Blunder'];

export function EvalGraph({ moves, selectedPly, initialWinWhite, initialCp, onSelectPly }: EvalGraphProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [mode, setMode] = useState<'win' | 'cp'>('win');
  const draggingRef = useRef(false);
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

  // Estimate opening -> middlegame -> endgame boundaries for subtle vertical phase bands.
  const phaseBounds = useMemo(() => {
    let openingEnd = 0;
    let endgameStart = moves.length;
    for (const m of moves) {
      const pieces = countNonKing(m.fenBefore);
      if (m.classification === 'Book' || (m.ply <= 20 && pieces > 16)) {
        openingEnd = Math.max(openingEnd, m.ply);
      }
      const hasQueens = /[qQ]/.test((m.fenBefore.split(' ')[0] || ''));
      if (endgameStart === moves.length && (pieces <= 10 || (!hasQueens && pieces <= 12))) {
        endgameStart = m.ply;
      }
    }
    if (openingEnd > endgameStart) openingEnd = endgameStart;
    return { openingEnd, endgameStart };
  }, [moves]);

  if (moves.length === 0) return null;

  const W = 400;
  const H = 96;
  const startWin =
    typeof initialWinWhite === 'number' && Number.isFinite(initialWinWhite)
      ? initialWinWhite
      : (moves[0]?.winBeforeWhite ?? 50);
  const startCp =
    typeof initialCp === 'number' && Number.isFinite(initialCp)
      ? Math.max(-800, Math.min(800, initialCp))
      : moves[0]?.evalBefore
        ? evalToClampedCp(moves[0].evalBefore)
        : 0;

  const values =
    mode === 'win'
      ? [startWin, ...moves.map((m) => m.winAfterWhite)]
      : [startCp, ...moves.map((m) => evalToClampedCp(m.evalAfter))];

  const total = values.length - 1;
  const xOf = (ply: number) => (total <= 0 ? 0 : (ply / total) * W);
  const yOf = (val: number) => {
    if (mode === 'win') return H - (Math.max(0, Math.min(100, val)) / 100) * H;
    // Scale -800..+800 cp onto H..0
    return H - ((Math.max(-800, Math.min(800, val)) + 800) / 1600) * H;
  };

  const linePath = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)}`)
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

  const plyFromClientX = (el: SVGSVGElement, clientX: number) => {
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    return Math.round(ratio * total);
  };

  const openEndX = xOf(phaseBounds.openingEnd);
  const endStartX = xOf(phaseBounds.endgameStart);

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-metin shrink-0">
            {uiText('Değerlendirme', 'Evaluation')}
          </span>
          <div className="inline-flex rounded-md border border-cizgi bg-zemin p-0.5 text-[9px] font-semibold">
            <button
              type="button"
              onClick={() => setMode('win')}
              className={`px-1.5 py-0.5 rounded ${mode === 'win' ? 'bg-ana/15 text-ana' : 'text-metin-soluk hover:text-metin'}`}
            >
              Win%
            </button>
            <button
              type="button"
              onClick={() => setMode('cp')}
              className={`px-1.5 py-0.5 rounded ${mode === 'cp' ? 'bg-ana/15 text-ana' : 'text-metin-soluk hover:text-metin'}`}
            >
              CP
            </button>
          </div>
        </div>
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
            uiText('Başlangıç', 'Start')
          )}
        </span>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="slider"
          tabIndex={0}
          aria-label={uiText('Değerlendirme grafiği hamle seçici', 'Evaluation graph move scrubber')}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={activePly}
          className="w-full h-24 rounded-lg overflow-hidden bg-yuzey-2 cursor-pointer select-none touch-none border border-cizgi focus:outline-none focus:ring-2 focus:ring-ana/60"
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
          onPointerDown={(e) => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            const p = plyFromClientX(e.currentTarget, e.clientX);
            setHoverIdx(p);
            onSelectPly(p);
          }}
          onPointerMove={(e) => {
            const p = plyFromClientX(e.currentTarget, e.clientX);
            setHoverIdx(p);
            if (draggingRef.current) {
              onSelectPly(p);
            }
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            e.currentTarget.releasePointerCapture?.(e.pointerId);
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          onPointerLeave={() => {
            if (!draggingRef.current) setHoverIdx(null);
          }}
        >
          {/* Faz bantları */}
          {phaseBounds.openingEnd > 0 && (
            <rect x={0} y={0} width={openEndX} height={H} fill="var(--ana)" fillOpacity="0.06" />
          )}
          {phaseBounds.endgameStart < total && (
            <rect
              x={endStartX}
              y={0}
              width={W - endStartX}
              height={H}
              fill="var(--safran)"
              fillOpacity="0.07"
            />
          )}

          {/* Beyaz avantaj alanı */}
          <path d={areaPath} fill="var(--metin)" fillOpacity="0.16" />

          {/* CP yatay kılavuz çizgileri */}
          {mode === 'cp' &&
            [-300, 300].map((tick) => (
              <line
                key={tick}
                x1={0}
                y1={yOf(tick)}
                x2={W}
                y2={yOf(tick)}
                stroke="var(--cizgi)"
                strokeDasharray="2 3"
                strokeWidth="0.7"
              />
            ))}

          {/* Eşitlik çizgisi */}
          <line
            x1={0}
            y1={H / 2}
            x2={W}
            y2={H / 2}
            stroke="var(--metin-soluk)"
            strokeOpacity="0.6"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Faz ayırıcı çizgiler */}
          {phaseBounds.openingEnd > 0 && phaseBounds.openingEnd < total && (
            <line
              x1={openEndX}
              y1={0}
              x2={openEndX}
              y2={H}
              stroke="var(--cizgi)"
              strokeDasharray="2 2"
              strokeWidth="1"
            />
          )}
          {phaseBounds.endgameStart > phaseBounds.openingEnd && phaseBounds.endgameStart < total && (
            <line
              x1={endStartX}
              y1={0}
              x2={endStartX}
              y2={H}
              stroke="var(--cizgi)"
              strokeDasharray="2 2"
              strokeWidth="1"
            />
          )}

          {/* Değerlendirme eğrisi */}
          <path d={linePath} fill="none" stroke="var(--safran)" strokeWidth="1.8" />

          {/* Kritik hamle işaretleri */}
          {moves.map((m) => {
            const meta = MARKER_META[m.classification];
            if (!meta) return null;
            const isFocused = m.ply === focusMove?.ply;
            const cx = xOf(m.ply);
            const cy = yOf(mode === 'win' ? m.winAfterWhite : evalToClampedCp(m.evalAfter));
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
                    strokeOpacity="0.85"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isFocused ? meta.r + 1.1 : meta.r}
                  fill={meta.color}
                  stroke="var(--zemin)"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Hover çizgisi */}
          {hoverIdx !== null && (
            <line
              x1={xOf(hoverIdx)}
              y1={0}
              x2={xOf(hoverIdx)}
              y2={H}
              stroke="var(--metin-soluk)"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
          )}

          {/* Seçili hamle dikey çizgisi */}
          <line x1={activeX} y1={0} x2={activeX} y2={H} stroke="var(--ana)" strokeWidth="2" />
        </svg>

        {hoverIdx !== null && focusMove && (
          <div
            className="pointer-events-none absolute -top-6 px-1.5 py-0.5 rounded bg-yuzey border border-cizgi shadow text-[10px] font-mono text-metin whitespace-nowrap"
            style={{
              left: `${Math.max(8, Math.min(82, (hoverIdx / Math.max(1, total)) * 100))}%`,
              transform: 'translateX(-50%)',
            }}
          >
            {Math.ceil(focusMove.ply / 2)}
            {focusMove.color === 'w' ? '.' : '...'} {focusMove.san} · {formatEvalShort(focusMove)}
          </div>
        )}
      </div>

      {/* Faz etiketi özeti */}
      {(phaseBounds.openingEnd > 0 || phaseBounds.endgameStart < total) && (
        <div className="flex items-center justify-between text-[9px] text-metin-soluk/80 px-0.5">
          <span>{phaseBounds.openingEnd > 0 ? (en ? 'Opening' : 'Açılış') : ''}</span>
          <span>{en ? 'Middlegame' : 'Ortaoyun'}</span>
          <span>{phaseBounds.endgameStart < total ? (en ? 'Endgame' : 'Oyunsonu') : ''}</span>
        </div>
      )}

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
