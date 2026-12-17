import { uiText } from '../i18n/language.ts';
import { useState } from 'react';
import type { AnalyzedMove } from '../engine/analyzer';

interface EvalGraphProps {
  moves: AnalyzedMove[];
  selectedPly: number;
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

export function EvalGraph({ moves, selectedPly, onSelectPly }: EvalGraphProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (moves.length === 0) return null;

  const W = 400;
  const H = 96;
  const points = [50, ...moves.map((m) => m.winAfterWhite)];
  const total = points.length - 1;

  const xOf = (ply: number) => (total <= 0 ? 0 : (ply / total) * W);
  const yOf = (winPct: number) => H - (Math.max(0, Math.min(100, winPct)) / 100) * H;

  const linePath = points
    .map((pct, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(pct).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${W} ${H} L 0 ${H} Z`;
  const activeX = xOf(Math.min(total, Math.max(0, selectedPly)));
  const hoveredMove = hoverIdx !== null && hoverIdx > 0 ? moves[hoverIdx - 1] : undefined;

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-metin">{uiText("Değerlendirme Grafiği", "Evaluation graph")}</span>
        <span className="font-mono text-metin-soluk">
          {hoveredMove
            ? `${Math.ceil(hoveredMove.ply / 2)}${hoveredMove.color === 'w' ? '.' : '...'} ${
                hoveredMove.san
              } (${formatEvalShort(hoveredMove)})`
            : selectedPly > 0 && moves[selectedPly - 1]
              ? `${Math.ceil(selectedPly / 2)}${
                  moves[selectedPly - 1].color === 'w' ? '.' : '...'
                } ${moves[selectedPly - 1].san} (${formatEvalShort(moves[selectedPly - 1])})`
              : uiText("Başlangıç (0.0)", "Start (0.0)")}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-24 rounded-lg overflow-hidden bg-[#1a2029] cursor-pointer select-none border border-cizgi"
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
          if (
            m.classification !== 'Blunder' &&
            m.classification !== 'Miss' &&
            m.classification !== 'Brilliant'
          ) {
            return null;
          }
          const color =
            m.classification === 'Brilliant'
              ? '#22d3ee'
              : m.classification === 'Miss'
                ? '#f97316'
                : '#f43f5e';
          return (
            <circle
              key={m.ply}
              cx={xOf(m.ply)}
              cy={yOf(m.winAfterWhite)}
              r={3.2}
              fill={color}
              stroke="#0b0e11"
              strokeWidth="1"
            />
          );
        })}

        {/* Seçili hamle dikey çizgisi */}
        <line x1={activeX} y1={0} x2={activeX} y2={H} stroke="#2ea06b" strokeWidth="2" />
      </svg>
    </div>
  );
}
