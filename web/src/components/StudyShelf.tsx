import { memo, useState } from 'react';
import { Chess } from 'chess.js';
import { Bookmark, ChevronLeft, ChevronRight, History, Play } from 'lucide-react';
import { useI18n } from '../i18n';
import { percent } from '../i18n/language';
import { starterLines, type StudyLine, type WorkoutSide } from '../utils/openingWorkout';
import { replayLine, notation } from '../utils/openingStudy';

const Diagram = memo(function Diagram({moves}:{moves:string}) {
  const fen = replayLine(moves).at(-1)!.fenAfter;
  return <div className="study-diagram" aria-hidden="true">
    {new Chess(fen).board().flat().map((piece,i) => piece &&
      <img key={i} draggable={false} alt="" src={'/pieces/merida/'+piece.color+piece.type.toUpperCase()+'.svg'}
        style={{gridRow:Math.floor(i/8)+1,gridColumn:i%8+1}}/>)}
  </div>;
});

export function StudyShelf({studies, select, star}:{studies:StudyLine[]; select:(line:string)=>void; star:(moves:string)=>void}) {
  const en = useI18n().lang==='en';
  const [page,setPage] = useState(0);
  const [mine,setMine] = useState(false);
  const count = Math.max(1,Math.ceil((mine ? studies.length : starterLines.length)/4));
  const idx = Math.min(page,count-1);
  return <section className="space-y-2">
    <div className="flex items-center justify-between gap-1">
      <div className="flex gap-3 text-xs font-bold">
        <button aria-pressed={!mine} onClick={() => {setMine(false);setPage(0);}} className={mine?'text-metin-soluk':''}>{en?'Featured':'Öne çıkanlar'}</button>
        <button aria-pressed={mine} onClick={() => {setMine(true);setPage(0);}} className={'inline-flex items-center gap-1 '+(mine?'text-ana':'text-metin-soluk')}>
          <History size={14}/>{en?'My lines':'Varyantlarım'}</button>
      </div>
      <div className="flex items-center gap-1">
        <button disabled={!idx} className="shelf-arrow" aria-label={en?'Previous page':'Önceki sayfa'} onClick={() => setPage(idx-1)}><ChevronLeft size={15}/></button>
        <span className="text-[11px] text-metin-soluk">{idx+1}/{count}</span>
        <button disabled={idx+1>=count} className="shelf-arrow" aria-label={en?'Next page':'Sonraki sayfa'} onClick={() => setPage(idx+1)}><ChevronRight size={15}/></button>
      </div>
    </div>
    {!mine ? <div className="study-grid">
      {starterLines.slice(idx*4,idx*4+4).map(([eco,tr,name,sub,moves]) => {
        const row=studies.find(s=>s.moves===moves);
        return <button key={eco} className="study-tile" onClick={() => select(moves)}>
          <Diagram moves={moves}/>
          <span className="min-w-0">
            <small className="flex items-center gap-1">{eco}{row?.starred && <Bookmark size={11} fill="currentColor"/>}</small>
            <strong>{en?name:tr}</strong>
            <span>{sub}</span>
          </span>
        </button>;
      })}
    </div> : studies.length ? <div className="divide-y divide-cizgi">
      {studies.slice(idx*4,idx*4+4).map(r => <div className="flex items-center gap-2" key={r.moves}>
        <button className="flex-1 min-w-0 py-2 text-left" onClick={() => select(r.moves)}>
          <strong className="text-xs block truncate">{notation(r.moves.split(' '))}</strong>
          <span className="text-[11px] text-metin-soluk">{en?'Best':'En iyi'} · {en?'White':'Beyaz'} {r.white===undefined?'—':percent(r.white)} · {en?'Black':'Siyah'} {r.black===undefined?'—':percent(r.black)}</span>
        </button>
        <button aria-label={en?'Bookmark':'Favori'} aria-pressed={r.starred} className="studio-icon" onClick={() => star(r.moves)}>
          <Bookmark size={16} fill={r.starred?'currentColor':'none'}/></button>
      </div>)}
    </div> : <p className="text-xs text-metin-soluk p-3 rounded-lg bg-zemin">{en?'Bookmark a line or finish a practice run to see it here.':'Bir varyantı favorilere eklediğinde veya çalışmayı bitirdiğinde burada görebilirsin.'}</p>}
  </section>;
}

export function WorkoutBar({study, canBlack, star, start}:{
  study?:StudyLine; canBlack:boolean; star:()=>void; start:(side:WorkoutSide)=>void;
}) {
  const en = useI18n().lang==='en';
  const [choice,setChoice]=useState<WorkoutSide>('w');
  const side=canBlack?choice:'w';
  const best = side==='w'?study?.white:study?.black;
  return <div className="flex items-stretch gap-2">
    <select value={side} className="rounded-xl border border-cizgi bg-zemin px-2 text-xs font-semibold" onChange={e => setChoice(e.target.value as WorkoutSide)}
      aria-label={en?'Practice color':'Pratik rengi'}>
      <option value="w">{en?'As White':'Beyazla'}</option>
      <option value="b" disabled={!canBlack}>{en?'As Black':'Siyahla'}</option>
    </select>
    <button className="studio-action primary flex-1" onClick={() => start(side)}>
      <Play size={15} fill="currentColor"/>{en?'Practice line':'Varyantı çalış'}{best!==undefined && <small>{percent(best)}</small>}
    </button>
    <button className="studio-icon" aria-pressed={!!study?.starred} onClick={star}
      aria-label={en?'Bookmark':'Favori'}><Bookmark size={17} fill={study?.starred?'currentColor':'none'}/></button>
  </div>;
}
