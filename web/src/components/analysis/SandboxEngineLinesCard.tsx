import { Cloud, Cpu, Layers, Pause, Play, TrendingUp, Zap } from 'lucide-react';
import type { PromotionPiece } from '../../../../shared/protocol';
import type { EngineEval } from '../../engine/stockfish';
import { computeBuddySharpness } from '../../utils/chessbaseAnalysis';
import { formatEvalScore, uciLineToSan } from '../../utils/cloudEval';

interface SandboxEngineLinesCardProps {
  en: boolean;
  currentFen: string;
  liveEval?: EngineEval;
  multiPvCount: 1 | 3 | 5;
  cloudEnabled: boolean;
  enginePaused?: boolean;
  targetDepth?: number;
  onToggleMultiPv: () => void;
  onForceLocal: () => void;
  onToggleCloud: () => void;
  onTogglePause?: () => void;
  onGoDeeper?: () => void;
  onPlayMove: (from: string, to: string, promo?: PromotionPiece) => void;
  onPlayLine?: (ucis: string[]) => void;
  onPreviewUcis?: (ucis: string[] | null) => void;
}

export function SandboxEngineLinesCard({
  en,
  currentFen,
  liveEval,
  multiPvCount,
  cloudEnabled,
  enginePaused = false,
  targetDepth,
  onToggleMultiPv,
  onForceLocal,
  onToggleCloud,
  onTogglePause,
  onGoDeeper,
  onPlayMove,
  onPlayLine,
  onPreviewUcis,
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
  const turn: 'w' | 'b' = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';
  const buddy = computeBuddySharpness(liveEval?.lines, turn);
  const dotClasses = ['bg-ana', 'bg-bilgi', 'bg-safran', 'bg-metin-soluk', 'bg-tehlike'];

  return (
    <div
      className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2"
      onMouseLeave={() => onPreviewUcis?.(null)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-metin">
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
                  {targetDepth && targetDepth > liveEval.depth ? `/${targetDepth}` : ''}
                </>
              )}
            </span>
          )}
          {buddy && (
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${
                buddy.kind === 'only_move'
                  ? 'bg-tehlike/15 border-tehlike/45 text-tehlike'
                  : buddy.kind === 'sharp'
                    ? 'bg-safran/15 border-safran/45 text-safran'
                    : buddy.kind === 'clear'
                      ? 'bg-ana/15 border-ana/40 text-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk'
              }`}
              title={`${en ? buddy.descEn : buddy.descTr} (Δ ${(buddy.gapCp / 100).toFixed(1)})`}
            >
              <Zap className="w-2.5 h-2.5" />
              {en ? buddy.labelEn : buddy.labelTr}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 text-[10px]">
          {onTogglePause && (
            <button
              type="button"
              onClick={onTogglePause}
              aria-pressed={enginePaused}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border font-semibold transition-colors ${
                enginePaused
                  ? 'bg-safran/15 border-safran/50 text-safran'
                  : 'bg-zemin border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin'
              }`}
              title={enginePaused ? (en ? 'Resume engine (Space)' : 'Motoru devam ettir (Boşluk)') : en ? 'Pause engine (Space)' : 'Motoru duraklat (Boşluk)'}
            >
              {enginePaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            </button>
          )}
          {onGoDeeper && !enginePaused && (targetDepth ?? 16) < 22 && (
            <button
              type="button"
              onClick={onGoDeeper}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-zemin border border-cizgi hover:border-ana/50 text-ana font-semibold transition-colors"
              title={en ? 'Analyze 4 plies deeper (max D22)' : '4 derinlik daha tara (maks D22)'}
            >
              <TrendingUp className="w-3 h-3" />
              <span>+4D</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMultiPv}
            className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi hover:border-ana/50 text-metin font-semibold transition-colors"
            title={en ? 'Change number of candidate moves' : 'Aday hamle sayısını değiştir'}
          >
            {multiPvCount} {en ? (multiPvCount === 1 ? 'line' : 'lines') : 'Hat'}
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
              <div
                key={`${line.multipv}-${firstUci || idx}`}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg bg-zemin/70 border border-cizgi/70 text-left text-[11px]"
              >
                <button
                  type="button"
                  disabled={!firstUci || firstUci.length < 4}
                  onMouseEnter={() => firstUci && onPreviewUcis?.([firstUci])}
                  onFocus={() => firstUci && onPreviewUcis?.([firstUci])}
                  onBlur={() => onPreviewUcis?.(null)}
                  onClick={() => {
                    onPreviewUcis?.(null);
                    if (!firstUci || firstUci.length < 4) return;
                    onPlayMove(
                      firstUci.slice(0, 2),
                      firstUci.slice(2, 4),
                      firstUci.length > 4 ? (firstUci[4] as PromotionPiece) : undefined
                    );
                  }}
                  className="inline-flex items-center gap-1.5 shrink-0 hover:opacity-85 disabled:opacity-50"
                  title={en ? 'Play top move' : 'İlk hamleyi oyna'}
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dotClasses[idx] ?? 'bg-safran'}`} />
                  <span
                    className={`font-mono font-bold tabular w-12 text-left ${
                      isPositive ? 'text-ana' : 'text-safran'
                    }`}
                  >
                    {scoreText}
                  </span>
                </button>
                <div className="font-mono text-metin min-w-0 flex flex-wrap gap-x-1 gap-y-0.5 flex-1">
                  {sanMoves.length > 0 ? (
                    sanMoves.map((san, moveIdx) => (
                      <button
                        key={`${moveIdx}-${san}`}
                        type="button"
                        onMouseEnter={() => onPreviewUcis?.(line.pvUci.slice(0, moveIdx + 1))}
                        onFocus={() => onPreviewUcis?.(line.pvUci.slice(0, moveIdx + 1))}
                        onBlur={() => onPreviewUcis?.(null)}
                        onClick={() => {
                          onPreviewUcis?.(null);
                          const prefix = line.pvUci.slice(0, moveIdx + 1);
                          if (onPlayLine && prefix.length > 1) {
                            onPlayLine(prefix);
                          } else if (prefix[0] && prefix[0].length >= 4) {
                            const u = prefix[0];
                            onPlayMove(
                              u.slice(0, 2),
                              u.slice(2, 4),
                              u.length > 4 ? (u[4] as PromotionPiece) : undefined
                            );
                          }
                        }}
                        className="px-1 rounded hover:bg-ana/15 hover:text-ana transition-colors"
                        title={
                          moveIdx === 0
                            ? (en ? 'Play this move (hover to preview)' : 'Bu hamleyi oyna (üzerine gelerek önizle)')
                            : (en ? 'Play line up to here as variation' : 'Bu hamleye kadar varyasyon olarak oyna')
                        }
                      >
                        {san}
                      </button>
                    ))
                  ) : (
                    <span>{firstUci}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
