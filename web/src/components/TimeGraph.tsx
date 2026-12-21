import { useMemo, useState } from 'react';
import { Clock } from 'lucide-react';
import type { AnalyzedMove, MoveClass } from '../engine/analyzer';
import { isEnglish, uiText } from '../i18n/language.ts';
import { computeMoveTimeStats } from '../utils/timeStats';

interface TimeGraphProps {
  pgn: string;
  moves: AnalyzedMove[];
  selectedPly: number;
  onSelectPly: (ply: number) => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, sec);
  if (s >= 60) {
    const m = Math.floor(s / 60);
    const rem = Math.round(s % 60);
    return `${m}:${String(rem).padStart(2, '0')}`;
  }
  return s % 1 === 0 ? `${s}s` : `${s.toFixed(1)}s`;
}

function barColor(cls: MoveClass, color: 'w' | 'b'): string {
  if (cls === 'Blunder' || cls === 'Miss') return 'var(--tehlike)';
  if (cls === 'Mistake') return 'var(--safran)';
  if (cls === 'Brilliant' || cls === 'Great') return 'var(--ana)';
  return color === 'w' ? '#cbd5e1' : '#64748b';
}

export function TimeGraph({ pgn, moves, selectedPly, onSelectPly }: TimeGraphProps) {
  const en = isEnglish();
  const [hoverPly, setHoverPly] = useState<number | null>(null);
  const stats = useMemo(() => computeMoveTimeStats(pgn, moves), [pgn, moves]);

  if (!stats || stats.entries.length === 0) return null;

  const W = 400;
  const H = 84;
  const midY = H / 2;
  const halfH = midY - 6;
  const totalPlies = moves.length;
  const maxScale = Math.max(5, stats.maxSpent);
  const barW = Math.max(2, Math.min(8, W / Math.max(1, totalPlies) - 0.8));

  const xOf = (ply: number) => (totalPlies <= 1 ? W / 2 : ((ply - 0.5) / totalPlies) * W);
  const entryByPly = new Map(stats.entries.map((e) => [e.ply, e]));
  const focusEntry = entryByPly.get(hoverPly ?? selectedPly);

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2 text-[11px]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-metin inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-ana shrink-0" />
          {uiText('Süre Yönetimi', 'Time management')}
        </span>
        <span className="font-mono text-metin-soluk truncate">
          {focusEntry
            ? `${Math.ceil(focusEntry.ply / 2)}${focusEntry.color === 'w' ? '.' : '...'} ${focusEntry.san} · ${formatDuration(focusEntry.spentSec)}`
            : en
              ? `Avg W ${formatDuration(stats.avgSpent.w)} / B ${formatDuration(stats.avgSpent.b)}`
              : `Ort. B ${formatDuration(stats.avgSpent.w)} / S ${formatDuration(stats.avgSpent.b)}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="slider"
        tabIndex={0}
        aria-label={uiText('Süre grafiği hamle seçici', 'Move time graph scrubber')}
        aria-valuemin={0}
        aria-valuemax={totalPlies}
        aria-valuenow={Math.min(totalPlies, Math.max(0, selectedPly))}
        className="w-full h-20 rounded-lg overflow-hidden bg-[#1a2029] cursor-pointer select-none border border-cizgi focus:outline-none focus:ring-2 focus:ring-ana/60"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onSelectPly(Math.max(0, selectedPly - 1));
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onSelectPly(Math.min(totalPlies, selectedPly + 1));
          } else if (e.key === 'Home') {
            e.preventDefault();
            onSelectPly(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            onSelectPly(totalPlies);
          }
        }}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          onSelectPly(Math.max(1, Math.min(totalPlies, Math.ceil(ratio * totalPlies))));
        }}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          setHoverPly(Math.max(1, Math.min(totalPlies, Math.ceil(ratio * totalPlies))));
        }}
        onMouseLeave={() => setHoverPly(null)}
      >
        <line x1={0} y1={midY} x2={W} y2={midY} stroke="#475569" strokeWidth="1" />
        {stats.entries.map((entry) => {
          const height = Math.max(2, (entry.spentSec / maxScale) * halfH);
          const x = xOf(entry.ply) - barW / 2;
          const y = entry.color === 'w' ? midY - height : midY;
          return (
            <rect
              key={entry.ply}
              x={x}
              y={y}
              width={barW}
              height={height}
              rx={1}
              fill={barColor(entry.classification, entry.color)}
              opacity={entry.ply === selectedPly ? 1 : 0.85}
            />
          );
        })}
        {selectedPly > 0 && (
          <line
            x1={xOf(Math.min(totalPlies, selectedPly))}
            y1={0}
            x2={xOf(Math.min(totalPlies, selectedPly))}
            y2={H}
            stroke="#2ea06b"
            strokeWidth="1.5"
          />
        )}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <span className="font-mono text-metin-soluk">
          {en
            ? `Avg W ${formatDuration(stats.avgSpent.w)} · B ${formatDuration(stats.avgSpent.b)}`
            : `Ort. B ${formatDuration(stats.avgSpent.w)} · S ${formatDuration(stats.avgSpent.b)}`}
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {stats.longestMoves.slice(0, 2).map((m) => (
            <button
              key={`long-${m.ply}`}
              type="button"
              onClick={() => onSelectPly(m.ply)}
              className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi hover:border-ana/60 font-mono text-metin"
              title={en ? 'Longest think' : 'En uzun düşünülen hamle'}
            >
              ⏱ {Math.ceil(m.ply / 2)}
              {m.color === 'w' ? '.' : '...'} {m.san} {formatDuration(m.spentSec)}
            </button>
          ))}
          {stats.fastMistakes.slice(0, 2).map((m) => (
            <button
              key={`fast-${m.ply}`}
              type="button"
              onClick={() => onSelectPly(m.ply)}
              className="px-1.5 py-0.5 rounded bg-tehlike/15 border border-tehlike/40 hover:bg-tehlike/25 font-mono text-tehlike font-semibold"
              title={en ? 'Fast mistake (<=5s with >=30s left)' : 'Hızlı hata (≥30s varken ≤5s)'}
            >
              ⚡ {Math.ceil(m.ply / 2)}
              {m.color === 'w' ? '.' : '...'} {m.san}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
