import { useState } from 'react';
import { Chess } from 'chess.js';
import type { AnalyzedMove } from '../engine/analyzer';
import { trainableMoves, type ReviewSide } from '../utils/training';

export function Coach({moves, side, jump}: {
  moves: AnalyzedMove[]; side?: ReviewSide; jump: (ply: number) => void;
}) {
  const [index, setIndex] = useState(0);
  const critical = trainableMoves(moves, side).sort((a,b) => b.winDrop - a.winDrop).slice(0,3);
  const move = critical[index] ?? critical[0];
  if (!move) return null;
  return <section className="kart p-3 text-sm space-y-3">
    <div className="flex justify-between items-center gap-2 flex-wrap">
      <h3 className="font-bold text-ana">Stockfish koçu</h3>
      <div className="flex gap-2">{critical.map((m,i) =>
        <button type="button" className="rounded-lg px-3 min-h-10 bg-yuzey-2 aria-pressed:text-ana"
          key={m.ply} aria-pressed={m === move}
          onClick={() => { setIndex(i); jump(m.ply - 1); }}>{i+1}. konum</button>)}</div>
    </div>
    <Exercise key={move.fenBefore + move.bestMoveUci} move={move} jump={jump}/>
  </section>;
}

function Exercise({move:m, jump}: {move:AnalyzedMove; jump:(ply:number)=>void}) {
  const [answer,setAnswer] = useState('');
  const [show,setShow] = useState(false);
  const choices = [...new Set([m.bestMoveSan,m.san,...new Chess(m.fenBefore).moves()])].filter(Boolean).slice(0,3).sort();
  return <>
    <p>{Math.ceil(m.ply/2)}. hamlede {m.color === 'w' ? 'beyaz' : 'siyah'} oynuyor. En güçlü devam yolu hangisi?</p>
    <div className="flex gap-2 flex-wrap">
      <button type="button" className="text-ana underline px-1 min-h-11" onClick={() => jump(m.ply - 1)}>Konumu göster</button>
      {choices.map(san => <button type="button" key={san} aria-pressed={answer === san}
        className="px-3 min-h-11 bg-zemin rounded-lg font-mono aria-pressed:ring-2 ring-ana"
        onClick={() => { setAnswer(san); setShow(san === m.bestMoveSan); jump(m.ply-1); }}>{san}</button>)}
    </div>
    <div aria-live="polite">
      {answer && <p>{answer === m.bestMoveSan ? 'Doğru! Motorun ilk tercihini buldun.' : 'Başka bir hamle daha güçlü. Rakibin vereceği cevabı düşün.'}</p>}
      {show && <div className="space-y-2 mt-2">
        <p>Partide {m.san} oynandı. Motorun önerisi <b>{m.bestMoveSan}</b>.</p>
        {m.explanation?.textTr && <p>{m.explanation.textTr}</p>}
        {m.pvSan.length > 1 && <p>Örnek devam <code>{m.pvSan.slice(0,6).join(' ')}</code></p>}
        <button type="button" className="text-ana min-h-10" onClick={() => jump(m.ply)}>Oynanan hamleye git</button>
      </div>}
    </div>
    {!show && <button type="button" className="text-ana min-h-10" onClick={() => setShow(true)}>Çözümü açıkla</button>}
  </>;
}
