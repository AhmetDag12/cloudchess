import { useMemo, useState } from 'react';
import { replies, decisions } from '../data/coachReplies';
import { traps } from '../data/openingTraps';
import { coachLine } from '../utils/coachLine';
import { moveNote } from '../utils/moveNote';
import { Board } from './Board';

type Choice={san:string;branch?:string};
const button='min-h-10 px-2 rounded-lg bg-yuzey border border-cizgi aria-pressed:border-ana aria-pressed:text-ana disabled:opacity-40';

export function CoachContinuation({fen,en,black}:{fen:string;en:boolean;black:boolean}) {
  const key=fen.split(' ',4).join(' ');
  const sample=replies[key];
  const trap=traps[decisions[key]];
  const [choice,setChoice]=useState<Choice>();
  const [step,setStep]=useState(0);
  const line=useMemo(()=>choice?coachLine(fen,choice.san,choice.branch):[],[fen,choice]);
  const m=line[step];
  const why=useMemo(()=>m && moveNote(m.before,m.san,m.after,en),[m,en]);
  if (!trap && !sample) return null;
  const number=(n:number)=>n.toLocaleString(en?'en-US':'tr-TR');
  function select(san:string,branch?:string) {
    setStep(0);
    setChoice(choice?.san===san && choice?.branch===branch?undefined:{san,branch});
  }
  return <div className="space-y-2 text-xs leading-relaxed" data-coach-replies="">
    {trap && <div className="space-y-1.5">
      <strong className="text-safran">{trap[en?1:0]}</strong>
      <p>{trap[en?6:5]}</p>
      <div className="flex flex-wrap gap-1.5">
        {[trap[3],trap[4]].map((branch,i)=>{
          const san=branch.split(' ')[0];
          return <button type="button" key={branch} className={button} aria-pressed={choice?.branch===branch}
            onClick={()=>select(san,branch)}>{i===0?(en?'Trap':'Tuzak'):(en?'Alternative':'Alternatif')} · {san}</button>;
        })}
      </div>
    </div>}
    {sample && <div className="space-y-1">
      <p className="text-metin-soluk">{en?'Frequent replies':'Sık yanıtlar'} · {number(sample[0])} {en?'games':'maç'}</p>
      <div className="flex gap-1.5 flex-wrap">
        {sample.slice(1).map(item=>{
          const [san,count]=item as [string,number];
          return <button type="button" className={button} key={san} aria-pressed={choice?.san===san && !choice.branch}
            onClick={()=>select(san)}><strong>{san}</strong> · {(count/sample[0]).toLocaleString(en?'en-US':'tr-TR',{style:'percent',maximumFractionDigits:1})}</button>;
        })}
      </div>
      <p className="text-metin-soluk text-[11px]">{en?'Lichess sample · Jan & Sep 2025 · All levels and speeds':'Lichess örneklemi · Ocak ve Eylül 2025 · Tüm seviyeler ve tempolar'}</p>
    </div>}
    {m && <div className="space-y-2 rounded-xl bg-zemin p-2" data-coach-preview="">
      <div className="flex gap-2 items-center justify-between">
        <strong>{choice?.branch?(en?'Example line':'Örnek varyant'):(en?'Most frequent follow-ups at each step':'Her adımda en sık oynanan devam')}</strong>
        <button type="button" className={button} onClick={()=>setChoice(undefined)}>{en?'Close':'Kapat'}</button>
      </div>
      <div className="aspect-square w-full max-w-64 mx-auto">
        <Board fill viewOnly fen={m.after} orientation={black?'black':'white'} lastMove={[m.from,m.to]}/>
      </div>
      <div className="flex flex-wrap gap-1">
        {line.map((move,i)=><button key={i} type="button" className={button} aria-pressed={i===step}
          onClick={()=>setStep(i)}>{move.before.split(' ')[5]}{move.color==='w'?'.':'…'} {move.san}</button>)}
      </div>
      {why && <p role="status">{why}</p>}
      <div className="flex items-center justify-between gap-1">
        <button type="button" className={button} disabled={!step} onClick={()=>setStep(step-1)}>← {en?'Back':'Geri'}</button>
        <span>{step+1} / {line.length}</span>
        <button type="button" className={button} disabled={step+1===line.length} onClick={()=>setStep(step+1)}>{en?'Next':'İleri'} →</button>
      </div>
    </div>}
  </div>;
}
