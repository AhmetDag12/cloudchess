import { LessonLauncher } from './lessons/LessonLauncher';
import { uiText } from '../i18n/language.ts';
import { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import type { AnalyzedMove } from '../engine/analyzer';
import { trainableMoves, type ReviewSide } from '../utils/training';

export function Coach({moves, side, jump}: {
  moves: AnalyzedMove[]; side?: ReviewSide; jump: (ply: number) => void;
}) {
  const critical = useMemo(() => trainableMoves(moves, side)
    .sort((a,b) => b.winDrop - a.winDrop).slice(0,3), [moves, side]);
  if (!critical.length) return null;
  const key = critical.map(m => [m.ply,m.fenBefore,m.bestMoveUci].join('/')).join('|');
  return <Session key={key} critical={critical} jump={jump}/>;
}

type Attempt = { answer: string; show: boolean; retry: boolean };

function Session({critical, jump}: {critical: AnalyzedMove[]; jump: (ply:number)=>void}) {
  const [round, setRound] = useState(critical);
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<Record<number,Attempt>>({});
  const move = round[index];
  const remaining = round.filter(m => !attempts[m.ply]?.show);
  const missed = round.filter(m => attempts[m.ply]?.retry);
  const correct = round.filter(m => attempts[m.ply]?.show && !attempts[m.ply]?.retry).length;
  function select(i:number) {
    setIndex(i);
    jump(round[i].ply - 1);
  }
  function restart(items:AnalyzedMove[]) {
    setRound(items);
    setIndex(0);
    setAttempts({});
    jump(items[0].ply - 1);
  }
  return <section className="kart p-3 text-sm space-y-3">
    <div className="flex justify-between items-center gap-2 flex-wrap">
      <h2 className="baslik-bolum">{uiText("Stockfish koçu", "Stockfish coach")}</h2>
      <div className="flex gap-2">{round.map((m,i) =>
        <button type="button" className="rounded-lg px-3 min-h-10 bg-yuzey-2 aria-pressed:text-ana"
          key={m.ply} aria-pressed={m === move}
          onClick={() => select(i)}>{uiText("Konum", "Position")} {i+1} {attempts[m.ply]?.show ? attempts[m.ply].retry ? "↻" : "✓" : ""}</button>)}</div>
    </div>
    <LessonLauncher game={critical} />
    <Exercise move={move} jump={jump} attempt={attempts[move.ply]}
      update={next => setAttempts(previous => ({...previous,[move.ply]:next}))}/>
    <div className="flex items-center gap-3 flex-wrap border-t border-cizgi pt-2">
      <span role="status" className="text-xs text-metin-soluk">{uiText("İlk denemede doğru", "Correct on first try")} {correct}/{round.length}</span>
      {remaining.length === 0 ? <>
        {missed.length > 0 && <button type="button" className="btn-tok btn-tok-ana"
          onClick={() => restart(missed)}>{uiText("Zorlandıklarımı tekrarla (", "Retry missed positions (")}{missed.length})</button>}
        <button type="button" className="text-ana min-h-11" onClick={() => restart(critical)}>{uiText("Tümünü yeniden çöz", "Try all again")}</button>
      </> : attempts[move.ply]?.show && <button type="button" className="btn-tok btn-ikincil"
        onClick={() => select(round.indexOf(remaining[0]))}>{uiText("Sonraki soru", "Next question")}</button>}
    </div>
  </section>;
}

function Exercise({move:m, jump, attempt, update}: {
  move: AnalyzedMove; jump: (ply:number)=>void; attempt?: Attempt; update: (attempt: Attempt)=>void;
}) {
  const {answer = '', show = false, retry = false} = attempt ?? {};
  const choices = useMemo(() => {
    const board = new Chess(m.fenBefore);
    const verbose = board.moves({ verbose: true });
    // Prefer engine's 2nd best move, then captures/checks/piece moves over arbitrary alphabetical moves.
    const ranked = verbose
      .map((mv) => {
        let score = 0;
        if (mv.captured) score += 3;
        if (mv.san.includes('+')) score += 2;
        if (mv.piece !== 'p' && mv.piece !== 'k') score += 1;
        return { san: mv.san, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.san);
    const pool = [m.bestMoveSan, m.san, m.best2San, ...ranked].filter(Boolean) as string[];
    return [...new Set(pool)].slice(0, 3).sort();
  }, [m.fenBefore, m.bestMoveSan, m.best2San, m.san]);
  return <>
    <p>{uiText("Hamle", "Move")} {Math.ceil(m.ply/2)} · {m.color === 'w' ? uiText("beyaz", "White") : uiText("siyah", "Black")} {uiText("oynuyor. En güçlü devam yolu hangisi?", "to move. What is the strongest continuation?")}</p>
    <div className="flex gap-2 flex-wrap">
      <button type="button" className="text-ana underline px-1 min-h-11" onClick={() => jump(m.ply - 1)}>{uiText("Konumu göster", "Show position")}</button>
      {choices.map(san => <button type="button" key={san} disabled={show} aria-pressed={answer === san}
        className="px-3 min-h-11 bg-zemin rounded-lg font-mono aria-pressed:ring-2 ring-ana"
        onClick={() => { update({answer:san, show:san === m.bestMoveSan, retry:retry || san !== m.bestMoveSan}); jump(m.ply-1); }}>{san}</button>)}
    </div>
    <div aria-live="polite">
      {answer && <p>{answer === m.bestMoveSan ? uiText("Doğru! Motorun ilk tercihini buldun.", "Correct! You found the engine’s first choice.") : uiText("Bu hamle motorun ilk tercihi değil. Rakibin en güçlü yanıtını düşün ve yeniden dene.", "This differs from the engine’s first choice. Consider the strongest reply and try again.")}</p>}
      {show && <div className="space-y-2 mt-2">
        <p>{uiText("Maçta oynanan", "Played in the game")} {m.san} · {uiText("Motorun önerisi", "Engine suggestion")} <b>{m.bestMoveSan}</b>.</p>
        {m.explanation?.textTr && <p>{uiText(m.explanation.textTr, m.explanation.textEn)}</p>}
        {m.pvSan.length > 1 && <p>{uiText("Örnek devam", "Sample line")} <code>{m.pvSan.slice(0,6).join(' ')}</code></p>}
        <button type="button" className="text-ana min-h-10" onClick={() => jump(m.ply)}>{uiText("Oynanan hamleye git", "Go to played move")}</button>
      </div>}
    </div>
    {!show && <button type="button" className="text-ana min-h-10" onClick={() => update({answer:"", show:true, retry:true})}>{uiText("Çözümü açıkla", "Explain solution")}</button>}
  </>;
}
