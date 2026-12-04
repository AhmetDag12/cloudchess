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

  let label = '0.0';
  if (evaluation?.mated === 'b') {
    label = '1-0';
  } else if (evaluation?.mated === 'w') {
    label = '0-1';
  } else if (evaluation?.mate !== undefined) {
    label = `M${Math.abs(evaluation.mate)}`;
  } else if (evaluation?.cp !== undefined) {
    label = `${evaluation.cp > 0 ? '+' : ''}${(evaluation.cp / 100).toFixed(1)}`;
  }

  const whiteAdvantage = whitePct >= 50;

  return (
    <div
      className={`relative w-6 sm:w-7 self-stretch min-h-[240px] bg-[#1c2128] rounded-lg overflow-hidden flex flex-col ${
        flipped ? 'justify-start' : 'justify-end'
      } border border-slate-700/80 shrink-0 shadow-inner`}
      title={`Değerlendirme: ${label}`}
    >
      <div
        className="w-full bg-slate-100 transition-all duration-300"
        style={{ height: `${Math.max(2, Math.min(98, whitePct))}%` }}
      />
      <span
        className={`absolute left-0 right-0 text-[9px] font-mono font-bold text-center px-0.5 ${
          whiteAdvantage
            ? flipped
              ? 'top-1.5 text-slate-900'
              : 'bottom-1.5 text-slate-900'
            : flipped
              ? 'bottom-1.5 text-slate-100'
              : 'top-1.5 text-slate-100'
        }`}
      >
        {label}
      </span>
    </div>
  );
}
