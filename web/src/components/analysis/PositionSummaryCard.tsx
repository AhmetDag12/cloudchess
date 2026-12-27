import { useMemo } from 'react';
import { AlertTriangle, Compass, ShieldAlert, Sparkles } from 'lucide-react';
import { analyzePositionConcepts } from '../../utils/chessbaseAnalysis';
import { summarizePosition, type KingStatus } from '../../utils/positionSummary';

interface PositionSummaryCardProps {
  fen: string;
  en: boolean;
  showThreat: boolean;
  threatLoading: boolean;
  threatMove: { uci: string; san: string; evalText?: string; pvSan?: string[]; pvUci?: string[] } | null;
  onToggleThreat: () => void;
  showConceptArrows?: boolean;
  onToggleConceptArrows?: () => void;
  onPlayThreatLine?: (ucis: string[]) => void;
  onPreviewThreatLine?: (ucis: string[] | null) => void;
}

function kingLabel(status: KingStatus, en: boolean): string {
  if (status === 'castled') return en ? 'Castled' : 'Roklu';
  if (status === 'center') return en ? 'Center' : 'Merkezde';
  return en ? 'Exposed' : 'Açık';
}

export function PositionSummaryCard({
  fen,
  en,
  showThreat,
  threatLoading,
  threatMove,
  onToggleThreat,
  showConceptArrows = false,
  onToggleConceptArrows,
  onPlayThreatLine,
  onPreviewThreatLine,
}: PositionSummaryCardProps) {
  const summary = useMemo(() => {
    try {
      return summarizePosition(fen);
    } catch {
      return null;
    }
  }, [fen]);

  const conceptReport = useMemo(
    () => analyzePositionConcepts(fen, showThreat ? threatMove?.san : null),
    [fen, showThreat, threatMove?.san]
  );

  if (!summary) return null;

  const hasAnyHanging = summary.hanging.w.length > 0 || summary.hanging.b.length > 0;
  const matText =
    summary.materialDiff === 0
      ? en
        ? 'Equal'
        : 'Eşit'
      : summary.materialDiff > 0
        ? en
          ? `White +${summary.materialDiff}`
          : `Beyaz +${summary.materialDiff}`
        : en
          ? `Black +${Math.abs(summary.materialDiff)}`
          : `Siyah +${Math.abs(summary.materialDiff)}`;

  return (
    <div
      className="bg-yuzey border border-cizgi rounded-xl p-2.5 space-y-2 text-xs"
      onMouseLeave={() => onPreviewThreatLine?.(null)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={showThreat}
            onClick={onToggleThreat}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
              showThreat
                ? 'bg-tehlike/15 border-tehlike/50 text-tehlike'
                : 'bg-zemin border-cizgi text-metin hover:border-safran/60'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>{en ? 'Show threat (T)' : 'Tehdit Göster (T)'}</span>
          </button>
          {onToggleConceptArrows && (
            <button
              type="button"
              aria-pressed={showConceptArrows}
              onClick={onToggleConceptArrows}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                showConceptArrows
                  ? 'bg-ana/15 border-ana/50 text-ana'
                  : 'bg-zemin border-cizgi text-metin hover:border-ana/50'
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{en ? 'Concept arrows' : 'Kavram okları'}</span>
            </button>
          )}
        </div>

        {showThreat && (
          <span aria-live="polite" className="text-[11px] font-mono text-metin-soluk">
            {summary.inCheck
              ? en
                ? 'In check'
                : 'Şah altında'
              : threatLoading
                ? en
                  ? 'Checking…'
                  : 'Taranıyor…'
                : threatMove
                  ? (
                    <span className="text-tehlike font-semibold">
                      {en ? 'Threat:' : 'Tehdit:'} {threatMove.san}
                      {threatMove.evalText ? ` (${threatMove.evalText})` : ''}
                    </span>
                  )
                  : en
                    ? 'No immediate threat'
                    : 'Acil tehdit yok'}
          </span>
        )}
      </div>
      {showThreat && threatMove?.pvSan && threatMove.pvSan.length > 1 && (
        <div className="flex flex-wrap items-center gap-1 px-2 py-1 rounded-lg bg-tehlike/10 border border-tehlike/25 text-[10px] font-mono text-tehlike">
          <span className="opacity-80">{en ? 'Threat line:' : 'Tehdit hattı:'}</span>
          {threatMove.pvSan.slice(0, 4).map((san, idx) => (
            <button
              key={`${idx}-${san}`}
              type="button"
              onMouseEnter={() => threatMove.pvUci && onPreviewThreatLine?.(threatMove.pvUci.slice(0, idx + 1))}
              onFocus={() => threatMove.pvUci && onPreviewThreatLine?.(threatMove.pvUci.slice(0, idx + 1))}
              onBlur={() => onPreviewThreatLine?.(null)}
              onClick={() => {
                onPreviewThreatLine?.(null);
                if (onPlayThreatLine && threatMove.pvUci) {
                  onPlayThreatLine(threatMove.pvUci.slice(0, idx + 1));
                }
              }}
              className="px-1 rounded hover:bg-tehlike/20 transition-colors"
              disabled={!onPlayThreatLine}
            >
              {san}
            </button>
          ))}
        </div>
      )}

      <details className="rounded-lg bg-zemin border border-cizgi px-2.5 py-1.5">
        <summary className="cursor-pointer font-semibold text-[11px] text-metin flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-ana" />
            {en ? 'Plans, threats & concepts' : 'Planlar, tehditler & kavramlar'}
            {conceptReport.structure && (
              <span className="px-1.5 py-0.5 rounded bg-ana/10 border border-ana/30 text-[10px] text-ana font-semibold">
                {en ? conceptReport.structure.labelEn : conceptReport.structure.labelTr}
              </span>
            )}
          </span>
          <span className="font-mono text-[10px] text-metin-soluk">
            {matText}
            {hasAnyHanging && (
              <span className="ml-2 text-tehlike font-semibold inline-flex items-center gap-0.5">
                <AlertTriangle className="w-3 h-3" />
                {summary.hanging.w.length + summary.hanging.b.length}
              </span>
            )}
          </span>
        </summary>

        <div className="mt-2 pt-2 border-t border-cizgi space-y-2 text-[11px]">
          {(conceptReport.plans.length > 0 || conceptReport.concepts.length > 0 || conceptReport.threats.length > 0) && (
            <div className="space-y-1.5">
              {conceptReport.threats.map((item, i) => (
                <div key={`t-${i}`} className="flex items-start gap-1.5 text-tehlike">
                  <ShieldAlert className="w-3 h-3 mt-0.5 shrink-0" />
                  <span>{en ? item.en : item.tr}</span>
                </div>
              ))}
              {conceptReport.plans.map((item, i) => (
                <div key={`p-${i}`} className="flex items-start gap-1.5 text-metin">
                  <Compass className="w-3 h-3 mt-0.5 text-ana shrink-0" />
                  <span>{en ? item.en : item.tr}</span>
                </div>
              ))}
              {conceptReport.concepts.map((item, i) => (
                <div key={`c-${i}`} className="flex items-start gap-1.5 text-metin-soluk">
                  <Sparkles className="w-3 h-3 mt-0.5 text-safran shrink-0" />
                  <span>{en ? item.en : item.tr}</span>
                </div>
              ))}
            </div>
          )}

          {hasAnyHanging && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-tehlike font-semibold">
                {en ? 'Hanging:' : 'Boştaki taşlar:'}
              </span>
              {summary.hanging.w.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-tehlike/15 border border-tehlike/40 font-mono text-[10px] text-tehlike">
                  {en ? 'W' : 'B'}: {summary.hanging.w.join(', ')}
                </span>
              )}
              {summary.hanging.b.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-tehlike/15 border border-tehlike/40 font-mono text-[10px] text-tehlike">
                  {en ? 'B' : 'S'}: {summary.hanging.b.join(', ')}
                </span>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            {(['w', 'b'] as const).map((color) => {
              const p = summary.pawns[color];
              const kStatus = summary.kingStatus[color];
              return (
                <div key={color} className="rounded-lg bg-yuzey border border-cizgi p-2 space-y-0.5">
                  <div className="font-semibold text-metin flex items-center justify-between gap-1">
                    <span>{color === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'}</span>
                    <span
                      className={`font-mono ${
                        kStatus === 'exposed'
                          ? 'text-tehlike'
                          : kStatus === 'castled'
                            ? 'text-ana'
                            : 'text-safran'
                      }`}
                    >
                      ♔ {kingLabel(kStatus, en)}
                    </span>
                  </div>
                  <div className="text-metin-soluk space-y-0.5 font-mono">
                    {summary.bishopPair[color] && (
                      <div className="text-ana">{en ? 'Bishop pair' : 'Fil çifti'}</div>
                    )}
                    {p.passed.length > 0 && (
                      <div>
                        {en ? 'Passed:' : 'Geçer:'} {p.passed.join(', ')}
                      </div>
                    )}
                    {p.isolated.length > 0 && (
                      <div>
                        {en ? 'Isolated:' : 'İzole:'} {p.isolated.join(', ')}
                      </div>
                    )}
                    {p.doubled > 0 && (
                      <div>
                        {en ? 'Doubled:' : 'Üst üste:'} {p.doubled}
                      </div>
                    )}
                    {!summary.bishopPair[color] &&
                      p.passed.length === 0 &&
                      p.isolated.length === 0 &&
                      p.doubled === 0 && (
                        <div>{en ? 'Balanced structure' : 'Dengeli yapı'}</div>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </details>
    </div>
  );
}
