import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { StoredGameRecord } from '../storage/idb';
import { retryPositions } from '../utils/retryPositions';
import { Board } from './Board';
import { useI18n } from '../i18n';

export function RetryPositions({ games, motif, train }: {
  games: Map<string,StoredGameRecord>; motif:(key:string)=>string; train:(theme:string)=>void;
}) {
  const en = useI18n().lang === 'en';
  const [phase,setPhase] = useState('');
  const [active,setActive] = useState(false);
  const cards = useMemo(() => active ? retryPositions([...games.values()],phase) : [],[games,phase,active]);
  const [index,setIndex] = useState(0);
  const card = cards[index];
  const [answer,setAnswer] = useState('');
  const [promotion,setPromotion] = useState('');
  const [reset,setReset] = useState(0);
  const [hint,setHint] = useState(false);
  function go(n:number) {
    setIndex(n);
    setHint(false);
    setAnswer('');
    setPromotion('');
    setReset(r=>r+1);
  }
  function attempt(uci:string) {
    const board = new Chess(card.fenBefore);
    if (uci.length === 4 && board.get(uci.slice(0,2) as Square)?.type === 'p' && /[18]$/.test(uci)) {
      setPromotion(uci);
    } else {
      setAnswer(board.move(uci).san);
      setPromotion('');
    }
    setReset(r=>r+1);
  }
  const success = card && answer === card.bestMoveSan;
  const btn = 'min-h-10 px-3 rounded-lg bg-yuzey-2 font-semibold';
  return <section className="kart p-3.5 space-y-3 text-sm">
    <button className="w-full text-left flex justify-between gap-2 font-bold text-ana" aria-expanded={active}
      onClick={()=>{go(0);setActive(!active);}}>
      {en?'Replay your mistakes':'Hatalarını yeniden oyna'}<span>{active?'−':'+'}</span>
    </button>
    {active && <>
      <p className="text-xs text-metin-soluk">{en?'Repeated positions and common patterns come first. Find the move saved by Stockfish.':'Önce tekrarlayan konumlar ve sık yaptığın hatalar gelir. Stockfish’in kaydedilen hamlesini bul.'}</p>
      <div className="flex flex-wrap gap-1">{['','opening','middlegame','endgame'].map((id,i)=>
        <button key={id} className={btn+' aria-pressed:text-ana text-xs'} aria-pressed={phase===id} onClick={()=>{setPhase(id);go(0);}}>
          {(en?['All','Opening','Middlegame','Endgame']:['Tümü','Açılış','Oyun ortası','Oyun sonu'])[i]}</button>)}</div>
      {!card ? <p>{en?'No saved mistakes for this filter. Analyze a game and choose your side.':'Bu filtrede kayıtlı hata yok. Bir maçı analiz edip rengini seç.'}</p> :
      <div className="grid sm:grid-cols-2 gap-4 items-start">
        <div className="max-w-sm w-full mx-auto aspect-square">
          <Board fill fen={card.fenBefore} orientation={card.color==='w'?'white':'black'} resetSignal={reset}
            movableColor={success||promotion?undefined:card.color==='w'?'white':'black'}
            onMove={(from,to)=>attempt(from+to)}
            arrows={hint||success?[{orig:card.bestMoveUci.slice(0,2) as Key,dest:card.bestMoveUci.slice(2,4) as Key,brush:'green'}]:[]}/>
        </div>
        <div className="space-y-3">
          <strong>{index+1} / {cards.length} · {card.color==='w'?(en?'White to move':'Beyaz oynar'):(en?'Black to move':'Siyah oynar')}</strong>
          <p>{motif(card.motif || 'positional')} · {card.count} {en?'games':'maç'}</p>
          {promotion && <div className="flex gap-1">{['q','r','b','n'].map((p,i)=><button className={btn} key={p} onClick={()=>attempt(promotion+p)}>{(en?'QRBN':'VKFA')[i]}</button>)}</div>}
          <div role="status">{success ? (en?'Correct!':'Doğru!') : answer ? answer+(en?' · Try the engine’s choice.':' · Motorun önerisini bulmayı dene.') : null}</div>
          {(success||hint) && <p>{en?'Played':'Oynadığın'} {card.playedSan} · Stockfish {card.bestMoveSan}</p>}
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={()=>setHint(!hint)}>{en?'Hint':'İpucu'}</button>
            <button className={btn+' text-ana'} onClick={()=>go((index+1)%cards.length)}>{index+1===cards.length?(en?'Restart':'Baştan'):(en?'Next':'Sıradaki')} →</button>
            {card.puzzleTheme && <button className={btn} onClick={()=>train(card.puzzleTheme!)}>{en?'Similar puzzles':'Benzer bulmacalar'}</button>}
          </div>
        </div>
      </div>}
    </>}
  </section>;
}
