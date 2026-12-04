import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
} from 'lucide-react';
import type { AnalyzedMove, GameAnalysis, MoveClass } from '../engine/analyzer';

interface AnalysisPanelProps {
  analysis: GameAnalysis;
  selectedPly: number;
  pgn: string;
  onSelectPly: (ply: number) => void;
}

const BADGE_STYLE: Record<MoveClass, string> = {
  Brilliant: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  Great: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  Best: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  Good: 'bg-zinc-700/60 text-zinc-300 border-zinc-600',
  Inaccuracy: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Mistake: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  Blunder: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

const BADGE_SYMBOL: Record<MoveClass, string> = {
  Brilliant: '!!',
  Great: '!',
  Best: '★',
  Good: '',
  Inaccuracy: '?!',
  Mistake: '?',
  Blunder: '??',
};

export function AnalysisPanel({ analysis, selectedPly, pgn, onSelectPly }: AnalysisPanelProps) {
  const maxPly = analysis.moves.length;

  const downloadPgn = () => {
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-${Date.now()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pairs: Array<{ moveNum: number; w?: AnalyzedMove; b?: AnalyzedMove }> = [];
  for (let i = 0; i < analysis.moves.length; i += 2) {
    pairs.push({
      moveNum: i / 2 + 1,
      w: analysis.moves[i],
      b: analysis.moves[i + 1],
    });
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectPly(0)}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            aria-label="Ilk konum"
          >
            <ChevronFirst className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectPly(Math.max(0, selectedPly - 1))}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            aria-label="Onceki hamle"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectPly(Math.min(maxPly, selectedPly + 1))}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            aria-label="Sonraki hamle"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectPly(maxPly)}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
            aria-label="Son konum"
          >
            <ChevronLast className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => navigator.clipboard.writeText(pgn)}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
          >
            <Copy className="w-3.5 h-3.5" /> PGN
          </button>
          <button
            onClick={downloadPgn}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
          >
            <Download className="w-3.5 h-3.5" /> Indir
          </button>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto divide-y divide-zinc-800/60 text-xs">
        {pairs.map((pair) => (
          <div key={pair.moveNum} className="grid grid-cols-[36px_1fr_1fr] items-center">
            <span className="text-center text-zinc-500 font-mono py-1.5">{pair.moveNum}.</span>
            {[pair.w, pair.b].map((m, idx) =>
              m ? (
                <button
                  key={m.ply}
                  onClick={() => onSelectPly(m.ply)}
                  className={`flex items-center justify-between px-2.5 py-1.5 text-left transition-colors ${
                    selectedPly === m.ply
                      ? 'bg-amber-500/20 text-white'
                      : 'hover:bg-zinc-800/70 text-zinc-200'
                  }`}
                >
                  <span className="font-medium">{m.san}</span>
                  {BADGE_SYMBOL[m.classification] && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                        BADGE_STYLE[m.classification]
                      }`}
                    >
                      {BADGE_SYMBOL[m.classification]}
                    </span>
                  )}
                </button>
              ) : (
                <span key={idx} />
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
