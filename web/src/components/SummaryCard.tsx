import { Sparkles } from 'lucide-react';
import type { GameAnalysis, MoveClass } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';

interface Props {
  analysis: GameAnalysis;
  opening: OpeningInfo | null;
  result?: string;
  whiteName?: string;
  blackName?: string;
  onJumpToPly: (ply: number) => void;
  onStartMistakeTrainer?: () => void;
}

const CLASS_META: Array<{ key: MoveClass; label: string; symbol: string; color: string }> = [
  { key: 'Brilliant', label: 'Parlak', symbol: '!!', color: 'text-cyan-300' },
  { key: 'Great', label: 'Harika', symbol: '!', color: 'text-sky-300' },
  { key: 'Best', label: 'En İyi', symbol: '★', color: 'text-emerald-300' },
  { key: 'Book', label: 'Teori', symbol: '📖', color: 'text-amber-300' },
  { key: 'Good', label: 'İyi', symbol: '✓', color: 'text-slate-300' },
  { key: 'Miss', label: 'Kaçan', symbol: '⊘', color: 'text-orange-300' },
  { key: 'Inaccuracy', label: 'Hatalı', symbol: '?!', color: 'text-amber-400' },
  { key: 'Mistake', label: 'Hata', symbol: '?', color: 'text-orange-400' },
  { key: 'Blunder', label: 'Büyük Hata', symbol: '??', color: 'text-rose-400' },
];

export function SummaryCard({
  analysis,
  opening,
  result,
  whiteName = 'Beyaz',
  blackName = 'Siyah',
  onJumpToPly,
  onStartMistakeTrainer,
}: Props) {
  const summaryText = (() => {
    const diff = analysis.whiteAccuracy - analysis.blackAccuracy;
    if (Math.abs(diff) < 3.5) {
      return 'İki tarafın da yakın doğrulukla oynadığı dengeli bir mücadele oldu.';
    }
    return diff > 0
      ? `${whiteName} oyun boyunca daha tutarlı ve yüksek doğrulukla inisiyatifi elinde tuttu.`
      : `${blackName} kritik anlarda daha isabetli tercihler yaparak üstünlük kurdu.`;
  })();

  const trainableMistakes = analysis.moves.filter(
    (m) =>
      m.classification === 'Blunder' ||
      m.classification === 'Mistake' ||
      m.classification === 'Miss'
  ).length;

  return (
    <div className="bg-[#12171e] border border-slate-800 rounded-xl p-3.5 space-y-3 text-sm text-slate-200">
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-800 pb-2">
        <span className="font-semibold text-sm text-slate-100">
          Maç Raporu {result ? `(${result})` : ''}
        </span>
        {opening && (
          <span className="text-[11px] px-2 py-0.5 rounded-lg bg-[#2ea06b]/15 border border-[#2ea06b]/40 text-emerald-300 truncate max-w-full">
            {opening.eco} • {opening.name}
          </span>
        )}
      </div>

      {/* Doğruluk, ACPL ve Tahmini ELO */}
      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="bg-[#0b0e11] border border-slate-800/80 rounded-xl p-2.5 space-y-0.5">
          <div className="text-[11px] text-slate-400 truncate">{whiteName}</div>
          <div className="text-xl font-bold font-mono text-white">%{analysis.whiteAccuracy}</div>
          <div className="text-[10px] font-mono text-slate-400">
            ~{analysis.whiteEstimatedElo} ELO • ACPL {analysis.whiteAcpl}
          </div>
        </div>
        <div className="bg-[#0b0e11] border border-slate-800/80 rounded-xl p-2.5 space-y-0.5">
          <div className="text-[11px] text-slate-400 truncate">{blackName}</div>
          <div className="text-xl font-bold font-mono text-white">%{analysis.blackAccuracy}</div>
          <div className="text-[10px] font-mono text-slate-400">
            ~{analysis.blackEstimatedElo} ELO • ACPL {analysis.blackAcpl}
          </div>
        </div>
      </div>

      {/* Evre bazlı doğruluk */}
      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        {[
          { label: 'Açılış', data: analysis.phaseAccuracy.opening },
          { label: 'Oyun Ortası', data: analysis.phaseAccuracy.middlegame },
          { label: 'Oyun Sonu', data: analysis.phaseAccuracy.endgame },
        ].map((phase) => (
          <div
            key={phase.label}
            className="bg-[#0b0e11] border border-slate-800/70 rounded-lg py-1.5 px-1"
          >
            <div className="text-[10px] text-slate-500">{phase.label}</div>
            <div className="font-mono font-semibold text-slate-200 mt-0.5">
              {phase.data.w !== undefined ? `%${Math.round(phase.data.w)}` : '—'}{' '}
              <span className="text-slate-600">/</span>{' '}
              {phase.data.b !== undefined ? `%${Math.round(phase.data.b)}` : '—'}
            </div>
          </div>
        ))}
      </div>

      {/* Hamle sınıfı özet tablosu */}
      <div className="bg-[#0b0e11] border border-slate-800/70 rounded-xl overflow-hidden text-[11px]">
        <div className="grid grid-cols-[1fr_44px_44px] px-2.5 py-1.5 bg-[#151b23] text-slate-400 font-semibold border-b border-slate-800/70">
          <span>Hamle Sınıfı</span>
          <span className="text-center">Beyaz</span>
          <span className="text-center">Siyah</span>
        </div>
        <div className="divide-y divide-slate-800/40">
          {CLASS_META.filter(
            (c) => analysis.classCounts.w[c.key] > 0 || analysis.classCounts.b[c.key] > 0
          ).map((c) => (
            <div key={c.key} className="grid grid-cols-[1fr_44px_44px] px-2.5 py-1 items-center">
              <span className={`font-medium flex items-center gap-1.5 ${c.color}`}>
                <span className="font-mono w-5 text-center">{c.symbol}</span>
                <span>{c.label}</span>
              </span>
              <span className="text-center font-mono font-semibold text-slate-200">
                {analysis.classCounts.w[c.key]}
              </span>
              <span className="text-center font-mono font-semibold text-slate-200">
                {analysis.classCounts.b[c.key]}
              </span>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">{summaryText}</p>

      {/* Kritik anlara sıçrama & Hatalarımı Çöz */}
      <div className="flex flex-wrap gap-2">
        {analysis.bestMove && (
          <button
            onClick={() => onJumpToPly(analysis.bestMove!.ply)}
            className="px-2.5 py-1.5 rounded-lg bg-[#2ea06b]/15 border border-[#2ea06b]/40 text-emerald-300 text-xs font-medium hover:bg-[#2ea06b]/25 transition-colors"
          >
            En İyi: {Math.ceil(analysis.bestMove.ply / 2)}. {analysis.bestMove.san}
          </button>
        )}
        {analysis.biggestBlunder && (
          <button
            onClick={() => onJumpToPly(analysis.biggestBlunder!.ply)}
            className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-medium hover:bg-rose-500/25 transition-colors"
          >
            Kritik Hata: {Math.ceil(analysis.biggestBlunder.ply / 2)}. {analysis.biggestBlunder.san}
          </button>
        )}
        {onStartMistakeTrainer && trainableMistakes > 0 && (
          <button
            onClick={onStartMistakeTrainer}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-slate-950 text-xs font-bold transition-colors mt-1"
          >
            <Sparkles className="w-3.5 h-3.5" /> Hatalarımı Çöz ({trainableMistakes} Bulmaca)
          </button>
        )}
      </div>
    </div>
  );
}
