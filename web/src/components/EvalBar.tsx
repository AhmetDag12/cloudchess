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
  const label =
    evaluation?.mate !== undefined
      ? `M${Math.abs(evaluation.mate)}`
      : evaluation?.cp !== undefined
        ? (evaluation.cp / 100).toFixed(1)
        : '0.0';

  return (
    <div className="relative w-6 sm:w-7 min-h-[300px] bg-zinc-800 rounded overflow-hidden flex flex-col justify-end border border-zinc-700 shrink-0">
      <div
        className="w-full bg-zinc-100 transition-all duration-300"
        style={{ height: `${flipped ? 100 - whitePct : whitePct}%` }}
      />
      <span className="absolute top-1 left-0 right-0 text-[10px] font-bold text-center text-amber-400 drop-shadow">
        {label}
      </span>
    </div>
  );
}
