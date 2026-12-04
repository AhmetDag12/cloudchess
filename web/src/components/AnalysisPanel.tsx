import { useState } from 'react';
import {
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
} from 'lucide-react';
import type { AnalyzedMove, GameAnalysis, MoveClass } from '../engine/analyzer';
import { copyToClipboard } from '../utils/chessHelpers';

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
  Book: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  Good: 'bg-slate-700/60 text-slate-300 border-slate-600',
  Miss: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  Inaccuracy: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Mistake: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  Blunder: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

const BADGE_SYMBOL: Record<MoveClass, string> = {
  Brilliant: '!!',
  Great: '!',
  Best: '★',
  Book: '📖',
  Good: '',
  Miss: '⊘',
  Inaccuracy: '?!',
  Mistake: '?',
  Blunder: '??',
};

const CLASS_TR: Record<MoveClass, string> = {
  Brilliant: 'Parlak Hamle',
  Great: 'Harika Hamle',
  Best: 'En İyi Hamle',
  Book: 'Kitap / Teori',
  Good: 'İyi Hamle',
  Miss: 'Kaçan Fırsat',
  Inaccuracy: 'Kusurlu Hamle',
  Mistake: 'Hata',
  Blunder: 'Büyük Hata',
};

export function AnalysisPanel({ analysis, selectedPly, pgn, onSelectPly }: AnalysisPanelProps) {
  const [copied, setCopied] = useState(false);
  const maxPly = analysis.moves.length;
  const selectedMove = selectedPly > 0 ? analysis.moves[selectedPly - 1] : undefined;
  const blackStartsFirst = analysis.moves[0]?.color === 'b';

  const handleCopy = async () => {
    if (!pgn) return;
    if (await copyToClipboard(pgn)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const downloadPgn = () => {
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudchess-${Date.now()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pairs: Array<{ moveNum: number; w?: AnalyzedMove; b?: AnalyzedMove }> = [];
  if (blackStartsFirst && analysis.moves.length > 0) {
    pairs.push({ moveNum: 1, w: undefined, b: analysis.moves[0] });
    for (let i = 1; i < analysis.moves.length; i += 2) {
      pairs.push({
        moveNum: Math.floor((i + 1) / 2) + 1,
        w: analysis.moves[i],
        b: analysis.moves[i + 1],
      });
    }
  } else {
    for (let i = 0; i < analysis.moves.length; i += 2) {
      pairs.push({
        moveNum: i / 2 + 1,
        w: analysis.moves[i],
        b: analysis.moves[i + 1],
      });
    }
  }

  const moveNumberOf = (m: AnalyzedMove) =>
    blackStartsFirst ? Math.floor(m.ply / 2) + 1 : Math.ceil(m.ply / 2);

  return (
    <div className="bg-[#12171e] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
      {/* Seçili hamle motor koçu & PV devam yolu */}
      {selectedMove && (
        <div className="px-3 py-2.5 border-b border-slate-800 bg-[#0b0e11]/80 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-slate-100">
                {moveNumberOf(selectedMove)}
                {selectedMove.color === 'w' ? '.' : '...'} {selectedMove.san}
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${
                  BADGE_STYLE[selectedMove.classification]
                }`}
              >
                {CLASS_TR[selectedMove.classification]}
              </span>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              %{Math.round(selectedMove.accuracy)} doğruluk
            </span>
          </div>

          {selectedMove.bestMoveSan && selectedMove.bestMoveUci !== selectedMove.uci && (
            <div className="text-[11px] text-emerald-300">
              Önerilen en iyi hamle:{' '}
              <span className="font-mono font-bold">{selectedMove.bestMoveSan}</span>
            </div>
          )}

          {selectedMove.pvSan.length > 0 && (
            <div className="text-[11px] text-slate-400 font-mono truncate">
              Devam yolu: <span className="text-slate-300">{selectedMove.pvSan.join(' ')}</span>
            </div>
          )}
        </div>
      )}

      {/* Gezinme kontrolleri */}
      <div className="flex items-center justify-between px-2.5 py-2 border-b border-slate-800">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectPly(0)}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200"
            aria-label="İlk konum"
          >
            <ChevronFirst className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectPly(Math.max(0, selectedPly - 1))}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200"
            aria-label="Önceki hamle"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectPly(Math.min(maxPly, selectedPly + 1))}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200"
            aria-label="Sonraki hamle"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectPly(maxPly)}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200"
            aria-label="Son konum"
          >
            <ChevronLast className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#2ea06b]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}{' '}
            PGN
          </button>
          <button
            onClick={downloadPgn}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200"
          >
            <Download className="w-3.5 h-3.5" /> İndir
          </button>
        </div>
      </div>

      {/* Hamle tablosu */}
      <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/60 text-xs">
        {pairs.map((pair) => (
          <div key={pair.moveNum} className="grid grid-cols-[36px_1fr_1fr] items-center">
            <span className="text-center text-slate-500 font-mono py-1.5">{pair.moveNum}.</span>
            {[pair.w, pair.b].map((m, idx) =>
              m ? (
                <button
                  key={m.ply}
                  onClick={() => onSelectPly(m.ply)}
                  className={`flex items-center justify-between px-2.5 py-1.5 text-left transition-colors ${
                    selectedPly === m.ply
                      ? 'bg-[#e5a93c]/20 text-white'
                      : 'hover:bg-slate-800/70 text-slate-200'
                  }`}
                >
                  <span className="font-medium font-mono">{m.san}</span>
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
                <span key={idx} className="px-2.5 py-1.5 text-slate-600 font-mono select-none">
                  {idx === 0 ? '...' : ''}
                </span>
              )
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
