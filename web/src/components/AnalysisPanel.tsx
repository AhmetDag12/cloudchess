import { percent } from '../i18n/language.ts';
import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
} from 'lucide-react';
import type { AnalyzedMove, GameAnalysis } from '../engine/analyzer';
import { useI18n } from '../i18n';
import { copyToClipboard } from '../utils/chessHelpers';
import { scrollChildIntoContainer } from '../utils/scrollContainer';
import { MoveBadge } from './MoveBadge';

interface AnalysisPanelProps {
  analysis: GameAnalysis;
  selectedPly: number;
  pgn: string;
  hideNavControls?: boolean;
  hideCoachHeader?: boolean;
  onSelectPly: (ply: number) => void;
}

export function AnalysisPanel({
  analysis,
  selectedPly,
  pgn,
  hideNavControls = false,
  hideCoachHeader = false,
  onSelectPly,
}: AnalysisPanelProps) {
  const { t, lang } = useI18n();
  const [copied, setCopied] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const maxPly = analysis.moves.length;
  const selectedMove = selectedPly > 0 ? analysis.moves[selectedPly - 1] : undefined;
  const blackStartsFirst = analysis.moves[0]?.color === 'b';

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    if (selectedPly <= 0) {
      container.scrollTop = 0;
      return;
    }
    const target = container.querySelector<HTMLElement>(`[data-ply="${selectedPly}"]`);
    scrollChildIntoContainer(container, target);
  }, [selectedPly]);

  const handleCopy = async () => {
    if (!pgn) return;
    if (await copyToClipboard(pgn)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const downloadPgn = () => {
    if (!pgn) return;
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
    <div className="bg-yuzey border border-cizgi rounded-xl overflow-hidden flex flex-col">
      {/* Seçili hamle motor koçu & PV devam yolu */}
      {!hideCoachHeader && selectedMove && (
        <div className="px-3 py-2.5 border-b border-cizgi bg-zemin/80 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono font-bold text-metin shrink-0">
                {moveNumberOf(selectedMove)}
                {selectedMove.color === 'w' ? '.' : '...'} {selectedMove.san}
              </span>
              <MoveBadge classification={selectedMove.classification} size="sm" showLabel />
            </div>
            <span className="font-mono text-[11px] text-metin-soluk shrink-0">
              {percent(Math.round(selectedMove.accuracy))} {t('analysis.accuracyShort').toLowerCase()}
            </span>
          </div>

          {selectedMove.bestMoveSan && selectedMove.bestMoveUci !== selectedMove.uci && (
            <div className="text-[11px] text-ana">
              {t('analysis.bestMove')}:{' '}
              <span className="font-mono font-bold">{selectedMove.bestMoveSan}</span>
            </div>
          )}

          {selectedMove.pvSan.length > 0 && (
            <div className="text-[11px] text-metin-soluk font-mono truncate">
              PV: <span className="text-metin-soluk">{selectedMove.pvSan.join(' ')}</span>
            </div>
          )}

          {selectedMove.explanation && (
            <div className="pt-1 border-t border-cizgi/60 text-[11px] text-metin leading-snug space-y-1">
              <p>{lang === 'en' ? selectedMove.explanation.textEn : selectedMove.explanation.textTr}</p>
              {selectedMove.explanation.refutationSan && (
                <span className="inline-block px-1.5 py-0.5 rounded bg-safran/15 border border-safran/40 font-mono text-[10px] text-safran">
                  {lang === 'en' ? 'Refutation' : 'Rakip yanıtı'}:{' '}
                  {selectedMove.explanation.refutationSan}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Gezinme kontrolleri & PGN */}
      <div className="flex items-center justify-between px-2.5 py-2 border-b border-cizgi">
        {hideNavControls ? (
          <span className="text-xs font-semibold text-metin">{t('analysis.moveList')}</span>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={selectedPly <= 0}
              onClick={() => onSelectPly(0)}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin touch-manipulation"
              aria-label={t('moves.first')}
            >
              <ChevronFirst className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={selectedPly <= 0}
              onClick={() => onSelectPly(Math.max(0, selectedPly - 1))}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin touch-manipulation"
              aria-label={t('moves.prev')}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={selectedPly >= maxPly}
              onClick={() => onSelectPly(Math.min(maxPly, selectedPly + 1))}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin touch-manipulation"
              aria-label={t('moves.next')}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={selectedPly >= maxPly}
              onClick={() => onSelectPly(maxPly)}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin touch-manipulation"
              aria-label={t('moves.last')}
            >
              <ChevronLast className="w-4 h-4" />
            </button>
          </div>
        )}

        {pgn && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin touch-manipulation"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-ana" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}{' '}
              PGN
            </button>
            <button
              type="button"
              onClick={downloadPgn}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin touch-manipulation"
            >
              <Download className="w-3.5 h-3.5" /> {t('moves.download')}
            </button>
          </div>
        )}
      </div>

      {/* Hamle tablosu */}
      <div ref={listRef} className="max-h-60 overflow-y-auto divide-y divide-cizgi text-xs">
        {pairs.map((pair) => (
          <div key={pair.moveNum} className="grid grid-cols-[36px_1fr_1fr] items-center">
            <span className="text-center text-metin-soluk font-mono py-1.5">{pair.moveNum}.</span>
            {[pair.w, pair.b].map((m, idx) =>
              m ? (
                <button
                  key={m.ply}
                  type="button"
                  data-ply={m.ply}
                  onClick={() => onSelectPly(m.ply)}
                  className={`flex items-center justify-between px-2.5 py-1.5 text-left transition-colors touch-manipulation ${
                    selectedPly === m.ply
                      ? 'bg-safran/25 text-metin font-semibold'
                      : 'hover:bg-yuzey-2/70 text-metin'
                  }`}
                >
                  <span className="font-medium font-mono">{m.san}</span>
                  {m.classification !== 'Good' && (
                    <MoveBadge classification={m.classification} size="xs" />
                  )}
                </button>
              ) : (
                <span key={idx} className="px-2.5 py-1.5 text-metin-soluk font-mono select-none">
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
