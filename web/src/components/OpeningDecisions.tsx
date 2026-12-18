import { useState } from 'react';
import { traps } from '../data/openingTraps';
import { useI18n } from '../i18n';
import { notation } from '../utils/openingStudy';

export function OpeningDecisions({ select }: {select:(line:string)=>void}) {
  const en = useI18n().lang==='en';
  const [i,setI] = useState(0);
  const [branch,setBranch] = useState(0);
  const row = traps[i];
  return <details className="kart text-xs p-3">
    <summary className="font-bold text-sm cursor-pointer text-safran">{en?'Opening traps and defenses':'Açılış tuzakları ve savunmalar'} · {traps.length}</summary>
    <select className="mt-3 p-2 w-full min-h-10 font-bold rounded-lg bg-zemin" value={i} aria-label={en?'Choose a trap':'Tuzak seç'}
      onChange={e=>{setI(Number(e.target.value));setBranch(0);}}>
      {traps.map((item,j)=><option key={item[1]} value={j}>{item[en?1:0]}</option>)}
    </select>
    <p className="my-2 font-mono leading-relaxed">{notation(row[2].split(' '))}</p>
    <p className="leading-relaxed text-metin-soluk">{row[en?6:5]}</p>
    <div className="grid grid-cols-3 gap-1 mt-3">
      {(en?['Position','Trap','Defense']:['Konum','Tuzak','Savunma']).map((label,j)=>
        <button key={j} type="button" className="min-h-10 font-bold rounded-lg bg-zemin aria-pressed:text-ana"
          aria-pressed={branch===j} onClick={()=>{setBranch(j);select(row[2]+(j?' '+row[2+j]:''));}}>{label}</button>)}
    </div>
    {!!branch && <p className="mt-2 font-mono text-ana">{row[2+branch]}</p>}
  </details>;
}
