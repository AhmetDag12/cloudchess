import { MoveNote } from './MoveNote';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getMaiaPolicy } from '../engine/maia';
import { maiaPosition, policyRows } from '../engine/maiaPolicy';
import { useI18n } from '../i18n';
import { Board } from './Board';

type Rows = ReturnType<typeof policyRows>;
type Position = ReturnType<typeof maiaPosition>;
type Props = {
  fen:string; history:string[]; white:number; black:number;
  candidates:Rows; engine?:string; flipped:boolean;
  onExploreLine?: (ucis: string[]) => void;
};
const button = 'min-h-10 px-3 rounded-lg bg-yuzey-2 font-semibold';
const limit = 8;

export function MaiaReplies({fen,history,white,black,candidates,engine,flipped,onExploreLine}:Props) {
  const en = useI18n().lang==='en';
  const [line,setLine] = useState<string[]>([]);
  const [cache,setCache] = useState<Map<string, Rows | null>>(()=>new Map());
  const positions = useMemo(()=>{
    const paths = line.length ? [line] : candidates.map(r=>[r.uci]);
    return paths.map(path=>maiaPosition(fen,history,path,white,black));
  },[fen,history,candidates,line,white,black]);

  // One worker request at a time. The parent remounts on position or rating change.
  useEffect(()=>{
    const pos=positions.find(p=>!p.end && p.line.length<limit && !cache.has(keyOf(p)));
    if (!pos) return;
    const controller = new AbortController();
    const {signal}=controller;
    const save = (rows:Rows|null)=>{
      if (signal.aborted) return;
      setCache(prev=>{
        const next=new Map(prev);
        if (next.size>=32) next.delete(next.keys().next().value!);
        next.set(keyOf(pos),rows);
        return next;
      });
    };
    getMaiaPolicy(pos.fen,pos.history,pos.self,signal,pos.opponent)
      .then(policy=>save(policy ? policyRows(pos.fen,policy,undefined,3) : null))
      .catch(()=>save(null));
    return ()=>controller.abort();
  },[positions,cache]);

  const current=positions[0];
  const last=current.line[current.line.length-1];
  return <div data-maia-replies="" className="space-y-2 rounded-xl bg-zemin p-2">
    <p className="leading-relaxed text-metin-soluk">{en
      ? 'Each percentage estimates a move choice in that position. Pick a reply to explore up to eight half-moves without changing the game.'
      : 'Yüzdeler o konumda hamlenin seçilme olasılığıdır. Bir yanıt seçerek maçı değiştirmeden sekiz yarım hamleye kadar ilerle.'}</p>
    {line.length>0 && <>
      <div className="mx-auto w-full max-w-64 aspect-square">
        <Board fill viewOnly fen={current.fen} orientation={flipped?'black':'white'} lastMove={[last.from,last.to]}/>
      </div>
      <MoveNote before={last.before} san={last.san} after={last.after}/>
      <div className="flex flex-wrap items-center gap-1">
        {current.line.map((move,i)=><button type="button" key={i} onClick={()=>setLine(line.slice(0,i+1))}
          className={button+(i===line.length-1?' text-ana':'')}>
          {move.before.split(' ')[5]}{move.color==='w'?'.':'…'} {move.san}
        </button>)}
      </div>
      <div className="flex flex-wrap gap-1">
        <button type="button" className={button} onClick={()=>setLine(line.slice(0,-1))}>← {en?'Undo':'Geri al'}</button>
        <button type="button" className={button} onClick={()=>setLine([])}>{en?'Back to comparison':'Karşılaştırmaya dön'}</button>
        {onExploreLine && (
          <button type="button" className="min-h-10 px-3 rounded-lg bg-ana text-ana-ustu font-bold"
            onClick={()=>onExploreLine(line)}>
            {en?'Open on main board':'Ana tahtada incele'}
          </button>
        )}
      </div>
    </>}
    <div className={line.length ? '' : 'grid grid-cols-2 gap-2'}>
      {positions.map((pos,i)=>{
        const key=keyOf(pos);
        const rows=cache.get(key);
        const moves=pos.line.map(m=>m.lan);
        const side=pos.fen.split(' ')[1]==='w' ? (en?'White':'Beyaz') : (en?'Black':'Siyah');
        return <div className="rounded-lg bg-yuzey p-2 min-w-0 space-y-1" key={key}>
          {!line.length && <button type="button" className="min-h-10 text-ana font-bold w-full" onClick={()=>setLine(moves)}>
            {pos.line[0].san} <ArrowUpRight aria-hidden="true" className="inline w-4 h-4"/>
            <span className="block text-[10px] font-medium text-metin-soluk">
              {[i===0 && 'Maia', candidates[i].uci===engine && 'Stockfish',candidates[i].played && (en?'Played':'Oynanan')]
                .filter(Boolean).join(' · ') || (en?'Alternative':'Alternatif')}
            </span>
          </button>}
          <p className="text-metin-soluk text-center">{side} · {pos.self}</p>
          {pos.end ? <p>{pos.end==='mate' ? (en?'Checkmate':'Mat') : (en?'Draw':'Beraberlik')}</p>
            : moves.length>=limit ? <p>{en?'End of preview':'Önizleme sonu'}</p>
            : rows===null ? <button type="button" className={button} onClick={()=>{
              setCache(prev=>{const next=new Map(prev);next.delete(key);return next;});
            }}>{en?'Retry':'Tekrar dene'}</button>
            : !rows ? <p role="status">{en?'Predicting…':'Hesaplanıyor…'}</p>
            : rows.map(row=><button type="button" data-reply={row.uci} key={row.uci}
              className="flex flex-wrap justify-between items-center gap-1 min-h-11 rounded-lg px-1 bg-zemin hover:bg-yuzey-2 w-full"
              onClick={()=>setLine([...moves,row.uci])}>
              <strong>{row.san}</strong>
              <span className="text-ana tabular-nums">{row.probability<.001 ? (en?'<0.1%':'<%0,1') :
                row.probability.toLocaleString(en?'en-US':'tr-TR',{style:'percent',maximumFractionDigits:1})}</span>
            </button>)}
        </div>;
      })}
    </div>
  </div>;
}

function keyOf(pos:Position) {
  return pos.line.map(m=>m.lan).join(' ');
}
