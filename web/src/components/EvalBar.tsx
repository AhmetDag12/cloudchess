import { uiText, isEnglish } from '../i18n/language.ts';
import { evalToWinPercent } from '../engine/analyzer';
import type { EngineEval } from '../engine/stockfish';

export function EvalBar({
  evaluation,
  flipped,
}: {
  evaluation?: EngineEval;
  flipped?: boolean;
}) {
  const whitePct = evaluation ? evalToWinPercent(evaluation) : 50;

  let fillPct = Math.max(4, Math.min(96, whitePct));
  let label = '0.0';
  let tooltip = uiText("Değerlendirme: 0.0", "Evaluation 0.0");
  let whiteAdvantage = whitePct >= 50;

  if (evaluation?.mated === 'b') {
    fillPct = 100;
    label = '1-0';
    tooltip = uiText("Beyaz Mat Etti (1-0)", "White wins by checkmate (1–0)");
    whiteAdvantage = true;
  } else if (evaluation?.mated === 'w') {
    fillPct = 0;
    label = '0-1';
    tooltip = uiText("Siyah Mat Etti (0-1)", "Black wins by checkmate (0–1)");
    whiteAdvantage = false;
  } else if (evaluation?.mate !== undefined) {
    const absM = Math.abs(evaluation.mate);
    whiteAdvantage = evaluation.mate > 0;
    fillPct = whiteAdvantage ? 100 : 0;
    label = `M${absM}`;
    tooltip = whiteAdvantage ? (isEnglish() ? `White mates (M${absM})` : `Beyaz Mat (M${absM})`) : (isEnglish() ? `Black mates (M${absM})` : `Siyah Mat (M${absM})`);
  } else if (evaluation?.cp !== undefined) {
    const cp = evaluation.cp;
    if (Math.abs(cp) < 5) {
      label = '0.0';
      whiteAdvantage = true;
    } else if (Math.abs(cp) >= 1000) {
      label = `${cp > 0 ? '+' : ''}${Math.round(cp / 100)}`;
      whiteAdvantage = cp >= 0;
    } else {
      label = `${cp > 0 ? '+' : ''}${(cp / 100).toFixed(1)}`;
      whiteAdvantage = cp >= 0;
    }
    tooltip = (isEnglish() ? `Evaluation ${label}` : `Değerlendirme: ${label}`);
  }

  const labelAtTop = whiteAdvantage ? Boolean(flipped) : !flipped;

  return (
    <div
      id="eval-bar"
      role="meter"
      aria-label={uiText("Konum değerlendirmesi", "Position evaluation")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(whitePct)}
      aria-valuetext={tooltip}
      className="relative w-7 sm:w-8 self-stretch min-h-[240px] bg-[#181d24] rounded-lg overflow-hidden border border-cizgi shrink-0 shadow-inner select-none"
      title={tooltip}
    >
      <div
        className={`absolute inset-x-0 bg-[#eef2f6] transition-[height] duration-300 ease-out ${
          flipped ? 'top-0' : 'bottom-0'
        }`}
        style={{ height: `${fillPct}%` }}
      />
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-safran/55 pointer-events-none" />
      <span
        className={`absolute left-0 right-0 z-10 tabular-nums leading-none text-[9px] sm:text-[10px] font-mono font-bold text-center pointer-events-none ${
          labelAtTop ? 'top-1.5' : 'bottom-1.5'
        } ${whiteAdvantage ? 'text-[#0f172a]' : 'text-[#f1f5f9]'}`}
      >
        {label}
      </span>
    </div>
  );
}
