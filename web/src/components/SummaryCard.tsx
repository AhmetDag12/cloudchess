import type { GameAnalysis } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';

interface Props {
  analysis: GameAnalysis;
  opening: OpeningInfo | null;
  result?: string;
  onJumpToPly: (ply: number) => void;
}

export function SummaryCard({ analysis, opening, result, onJumpToPly }: Props) {
  const summaryText = (() => {
    const diff = analysis.whiteAccuracy - analysis.blackAccuracy;
    if (Math.abs(diff) < 4) return 'Iki tarafin da oldukca dengeli oynadigi yakin bir mucadele oldu.';
    return diff > 0
      ? 'Beyaz oyun boyunca daha yuksek dogrulukla inisiyatifi elinde tuttu.'
      : 'Siyah kritik anlarda daha isabetli tercihler yaparak ustunluk kurdu.';
  })();

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3 text-sm text-zinc-200">
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-zinc-800 pb-2">
        <span className="font-semibold text-base">Mac Ozeti ({result})</span>
        {opening && (
          <span className="text-xs px-2 py-1 rounded bg-emerald-900/50 text-emerald-300">
            {opening.eco} • {opening.name}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 text-center">
        <div className="bg-zinc-800/70 rounded-lg p-2.5">
          <div className="text-xs text-zinc-400">Beyaz Accuracy</div>
          <div className="text-xl font-bold text-white">%{analysis.whiteAccuracy}</div>
        </div>
        <div className="bg-zinc-800/70 rounded-lg p-2.5">
          <div className="text-xs text-zinc-400">Siyah Accuracy</div>
          <div className="text-xl font-bold text-white">%{analysis.blackAccuracy}</div>
        </div>
      </div>

      <p className="text-zinc-300 leading-relaxed">{summaryText}</p>

      <div className="flex flex-wrap gap-2 pt-1">
        {analysis.bestMove && (
          <button
            onClick={() => onJumpToPly(analysis.bestMove!.ply)}
            className="px-3 py-1.5 rounded bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-xs"
          >
            En Iyi Hamle: {Math.ceil(analysis.bestMove.ply / 2)}. {analysis.bestMove.san} (
            {analysis.bestMove.classification})
          </button>
        )}
        {analysis.biggestBlunder && (
          <button
            onClick={() => onJumpToPly(analysis.biggestBlunder!.ply)}
            className="px-3 py-1.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs"
          >
            En Buyuk Blunder: {Math.ceil(analysis.biggestBlunder.ply / 2)}.{' '}
            {analysis.biggestBlunder.san}
          </button>
        )}
      </div>
    </div>
  );
}
