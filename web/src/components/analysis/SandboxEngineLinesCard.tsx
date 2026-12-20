import { Cloud, Cpu, Layers } from 'lucide-react';
import type { PromotionPiece } from '../../../../shared/protocol';
import type { EngineEval } from '../../engine/stockfish';
import { formatEvalScore, uciLineToSan } from '../../utils/cloudEval';

interface SandboxEngineLinesCardProps {
  en: boolean;
  currentFen: string;
  liveEval?: EngineEval;
  multiPvCount: 1 | 3;
  cloudEnabled: boolean;
  onToggleMultiPv: () => void;
  onForceLocal: () => void;
  onToggleCloud: () => void;
  onPlayMove: (from: string, to: string, promo?: PromotionPiece) => void;
}

export function SandboxEngineLinesCard({
  en,
  currentFen,
  liveEval,
  multiPvCount,
  cloudEnabled,
  onToggleMultiPv,
  onForceLocal,
  onToggleCloud,
  onPlayMove,
}: SandboxEngineLinesCardProps) {
  const candidateLines =
    liveEval?.lines && liveEval.lines.length > 0
      ? liveEval.lines.slice(0, multiPvCount)
      : liveEval?.pvUci && liveEval.pvUci.length > 0
        ? [
            {
              multipv: 1,
              cp: liveEval.cp,
              mate: liveEval.mate,
              pvUci: liveEval.pvUci,
            },
          ]
        : [];
  const dotClasses = ['bg-ana', 'bg-bilgi', 'bg-safran'];

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-metin">
          <Layers className="w-3.5 h-3.5 text-ana" />
          <span>{en ? 'Candidate moves' : 'Aday Hamleler'}</span>
          {liveEval && (
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                liveEval.source === 'cloud'
                  ? 'bg-[var(--bilgi-yuzey)] border-[var(--bilgi-cizgi)] text-bilgi'
                  : 'bg-zemin border-cizgi text-metin-soluk'
              }`}
            >
              {liveEval.source === 'cloud' ? (
                <>
                  <Cloud className="w-3 h-3" /> {en ? 'Cloud D' : 'Bulut D'}
                  {liveEval.depth}
                </>
              ) : (
                <>
                  <Cpu className="w-3 h-3" /> Stockfish D{liveEval.depth}
                </>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 text-[10px]">
          <button
            type="button"
            onClick={onToggleMultiPv}
            className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi hover:border-ana/50 text-metin font-semibold transition-colors"
            title={en ? 'Change number of candidate moves' : 'Aday hamle sayısını değiştir'}
          >
            {multiPvCount === 3 ? (en ? '3 lines' : '3 Hat') : en ? '1 line' : '1 Hat'}
          </button>
          {liveEval?.source === 'cloud' && (
            <button
              type="button"
              onClick={onForceLocal}
              className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi hover:border-safran/60 text-metin-soluk hover:text-metin font-semibold transition-colors"
              title={
                en
                  ? 'Recalculate with local Stockfish'
                  : 'Bu konumu yerel Stockfish ile yeniden hesapla'
              }
            >
              {en ? 'Local engine' : 'Yerel Motor'}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCloud}
            className={`px-2 py-0.5 rounded-md border font-semibold transition-colors ${
              cloudEnabled
                ? 'bg-[var(--bilgi-yuzey)] border-[var(--bilgi-cizgi)] text-bilgi'
                : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
            }`}
            aria-pressed={cloudEnabled}
            title={
              en
                ? 'Use online services for position, game and batch analysis'
                : 'Konum, maç ve toplu analizde çevrimiçi servisleri kullan'
            }
          >
            {cloudEnabled ? (en ? 'Cloud on' : 'Bulut Açık') : en ? 'Local only' : 'Sadece Yerel'}
          </button>
        </div>
      </div>

      {candidateLines.length === 0 ? (
        <div className="text-[11px] text-metin-soluk py-1">
          {liveEval?.mated
            ? en
              ? 'Checkmate. No legal moves.'
              : 'Mat konumu — başka yasal hamle yok.'
            : liveEval
              ? en
                ? 'Position evaluated.'
                : 'Konum değerlendirildi.'
              : en
                ? 'Calculating candidate moves...'
                : 'Aday hamleler hesaplanıyor...'}
        </div>
      ) : (
        <div className="space-y-1">
          {candidateLines.map((line, idx) => {
            const firstUci = line.pvUci[0];
            const sanMoves = uciLineToSan(currentFen, line.pvUci, 7);
            const scoreText = formatEvalScore({
              cp: line.cp,
              mate: line.mate,
              mated: liveEval?.mated,
            });
            const isPositive =
              (line.mate !== undefined && line.mate > 0) ||
              (line.cp !== undefined && line.cp >= 0);
            return (
              <button
                key={`${line.multipv}-${firstUci || idx}`}
                type="button"
                disabled={!firstUci || firstUci.length < 4}
                onClick={() => {
                  if (!firstUci || firstUci.length < 4) return;
                  onPlayMove(
                    firstUci.slice(0, 2),
                    firstUci.slice(2, 4),
                    firstUci.length > 4 ? (firstUci[4] as PromotionPiece) : undefined
                  );
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg bg-zemin/70 hover:bg-yuzey-2 border border-cizgi/70 hover:border-ana/50 text-left text-[11px] transition-colors disabled:opacity-50"
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${dotClasses[idx] ?? 'bg-safran'}`} />
                <span
                  className={`font-mono font-bold tabular w-12 shrink-0 ${
                    isPositive ? 'text-ana' : 'text-safran'
                  }`}
                >
                  {scoreText}
                </span>
                <span className="font-mono text-metin min-w-0 break-words flex-1">
                  {sanMoves.join(' ') || firstUci}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
