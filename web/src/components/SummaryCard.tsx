import { Sparkles } from 'lucide-react';
import { MOVE_CLASSES, type GameAnalysis } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';
import { MOVE_CLASS_META, MoveBadge } from './MoveBadge';

interface Props {
  analysis: GameAnalysis;
  opening: OpeningInfo | null;
  result?: string;
  whiteName?: string;
  blackName?: string;
  onJumpToPly: (ply: number) => void;
  onStartMistakeTrainer?: () => void;
}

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
    <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-3 text-sm text-metin">
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-cizgi pb-2">
        <span className="font-semibold text-sm text-metin">
          Maç Raporu {result ? `(${result})` : ''}
        </span>
        {opening && (
          <span className="text-[11px] px-2 py-0.5 rounded-lg bg-ana/15 border border-ana/40 text-ana truncate max-w-full">
            {opening.eco} • {opening.name}
          </span>
        )}
      </div>

      {/* Doğruluk, ACPL ve Tahmini ELO */}
      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="bg-zemin border border-cizgi rounded-xl p-2.5 space-y-0.5">
          <div className="text-[11px] text-metin-soluk truncate">{whiteName}</div>
          <div className="text-xl font-bold font-mono text-metin">%{analysis.whiteAccuracy}</div>
          <div className="text-[10px] font-mono text-metin-soluk">
            ~{analysis.whiteEstimatedElo} ELO • ACPL {analysis.whiteAcpl}
          </div>
        </div>
        <div className="bg-zemin border border-cizgi rounded-xl p-2.5 space-y-0.5">
          <div className="text-[11px] text-metin-soluk truncate">{blackName}</div>
          <div className="text-xl font-bold font-mono text-metin">%{analysis.blackAccuracy}</div>
          <div className="text-[10px] font-mono text-metin-soluk">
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
            className="bg-zemin border border-cizgi rounded-lg py-1.5 px-1"
          >
            <div className="text-[10px] text-metin-soluk">{phase.label}</div>
            <div className="font-mono font-semibold text-metin mt-0.5">
              {phase.data.w !== undefined ? `%${Math.round(phase.data.w)}` : '—'}{' '}
              <span className="text-metin-soluk">/</span>{' '}
              {phase.data.b !== undefined ? `%${Math.round(phase.data.b)}` : '—'}
            </div>
          </div>
        ))}
      </div>

      {/* Hamle sınıfı özet tablosu */}
      <div className="bg-zemin border border-cizgi rounded-xl overflow-hidden text-[11px]">
        <div className="grid grid-cols-[1fr_44px_44px] px-2.5 py-1.5 bg-yuzey text-metin-soluk font-semibold border-b border-cizgi">
          <span>Hamle Sınıfı</span>
          <span className="text-center">Beyaz</span>
          <span className="text-center">Siyah</span>
        </div>
        <div className="divide-y divide-cizgi">
          {MOVE_CLASSES.filter(
            (cls) => analysis.classCounts.w[cls] > 0 || analysis.classCounts.b[cls] > 0
          ).map((cls) => {
            const meta = MOVE_CLASS_META[cls];
            return (
              <div key={cls} className="grid grid-cols-[1fr_44px_44px] px-2.5 py-1.5 items-center">
                <span className={`font-medium flex items-center gap-2 ${meta.textClass}`}>
                  <MoveBadge classification={cls} size="xs" />
                  <span>{meta.shortLabel}</span>
                </span>
                <span className="text-center font-mono font-semibold text-metin">
                  {analysis.classCounts.w[cls]}
                </span>
                <span className="text-center font-mono font-semibold text-metin">
                  {analysis.classCounts.b[cls]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-metin-soluk leading-relaxed">{summaryText}</p>

      {/* Kritik anlara sıçrama & Hatalarımı Çöz */}
      <div className="flex flex-wrap gap-2">
        {analysis.bestMove && (
          <button
            onClick={() => onJumpToPly(analysis.bestMove!.ply)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana text-xs font-medium hover:bg-ana/25 transition-colors"
          >
            <MoveBadge classification={analysis.bestMove.classification} size="xs" />
            <span>
              En İyi: {Math.ceil(analysis.bestMove.ply / 2)}. {analysis.bestMove.san}
            </span>
          </button>
        )}
        {analysis.biggestBlunder && (
          <button
            onClick={() => onJumpToPly(analysis.biggestBlunder!.ply)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-tehlike text-xs font-medium hover:bg-tehlike-hover/25 transition-colors"
          >
            <MoveBadge classification={analysis.biggestBlunder.classification} size="xs" />
            <span>
              Kritik Hata: {Math.ceil(analysis.biggestBlunder.ply / 2)}. {analysis.biggestBlunder.san}
            </span>
          </button>
        )}
        {onStartMistakeTrainer && trainableMistakes > 0 && (
          <button
            onClick={onStartMistakeTrainer}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-bold transition-colors mt-1"
          >
            <Sparkles className="w-3.5 h-3.5" /> Hatalarımı Çöz ({trainableMistakes} Bulmaca)
          </button>
        )}
      </div>
    </div>
  );
}
