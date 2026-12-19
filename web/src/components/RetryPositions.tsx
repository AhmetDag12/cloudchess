import { useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { StoredGameRecord } from '../storage/idb';
import { retryPositions } from '../utils/retryPositions';
import { deckId, retryRound, updateRound } from '../utils/retrySession';
import { Board } from './Board';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { useI18n } from '../i18n';

interface Props {
  games: Map<string,StoredGameRecord>;
  owner: string;
  motif:(key:string)=>string;
  train:(theme:string)=>void;
  analyze:(fen:string, color:'w'|'b')=>void;
}
const phases = ['','opening','middlegame','endgame'];
const btn = 'min-h-11 px-3 rounded-lg bg-yuzey-2 font-semibold hover:bg-cizgi';
const primary = 'min-h-11 px-4 rounded-lg bg-ana text-ana-ustu font-bold';

function read(key:string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key:string,value:string) {
  try { localStorage.setItem(key,value); } catch { /* Session still works without storage. */ }
}

export function RetryPositions({games,owner,...actions}: Props) {
  const en = useI18n().lang === 'en';
  const storage = 'cc_retry_v1.' + owner + '.';
  const [phase,setPhase] = useState(()=>{
    const saved = read(storage+'phase') || '';
    return phases.includes(saved) ? saved : '';
  });
  const [active,setActive] = useState(false);
  const cards = useMemo(()=>active ? retryPositions([...games.values()],phase) : [],[games,phase,active]);
  return <section className="kart p-3.5 space-y-3 text-sm">
    <button className="w-full text-left flex justify-between gap-2 font-bold text-ana min-h-10 items-center" aria-expanded={active}
      onClick={()=>setActive(!active)}>
      {en?'Replay your mistakes':'Hatalarını yeniden oyna'}<span>{active?'−':'+'}</span>
    </button>
    {active && <>
      <p className="text-xs text-metin-soluk">{en?'Follow the Stockfish line for up to three moves. Repeated mistakes come first.':'Stockfish’in kaydettiği yolu üç hamleye kadar oyna. Önce tekrarlanan hatalar gelir.'}</p>
      <div className="flex flex-wrap gap-1">{phases.map((id,i)=>
        <button key={id} className={btn+' aria-pressed:text-ana aria-pressed:ring-1 aria-pressed:ring-ana text-xs'} aria-pressed={phase===id}
          onClick={()=>{write(storage+'phase',id);setPhase(id);}}>
          {(en?['All','Opening','Middlegame','Endgame']:['Tümü','Açılış','Oyun ortası','Oyun sonu'])[i]}</button>)}</div>
      {cards.length ? <Round key={phase+deckId(cards)} storage={storage+phase} cards={cards} {...actions}/> :
        <p>{en?'No saved mistakes for this filter. Analyze a game and choose your side.':'Bu filtrede kayıtlı hata yok. Bir maçı analiz edip rengini seç.'}</p>}
    </>}
  </section>;
}

function Round({cards,storage,motif,train,analyze}: Pick<Props,'motif'|'train'|'analyze'> & {
  cards:ReturnType<typeof retryPositions>; storage:string;
}) {
  const en = useI18n().lang === 'en';
  const [state,setState] = useState(()=>retryRound(cards,read(storage)));
  const {queue,results,solved,assisted} = state;
  const index = results.length;
  const card = cards[queue[index]];
  const [answer,setAnswer] = useState('');
  const [promotion,setPromotion] = useState('');
  const [reset,setReset] = useState(0);
  const [hint,setHint] = useState(false);
  useEffect(()=>write(storage,JSON.stringify(state)),[storage,state]);

  function go(action:'next'|'repeat'|'restart') {
    setState(prev=>action==='restart' ? retryRound(cards) : updateRound(prev,action));
    setHint(false);
    setAnswer('');
    setPromotion('');
    setReset(r=>r+1);
  }

  if (!card) {
    const first = results.filter(r=>r==='first').length;
    const counts = [first,results.filter(r=>r==='assisted').length,results.filter(r=>r==='skipped').length];
    return <div className="rounded-xl p-3 bg-zemin space-y-3">
      <h3 className="font-bold" role="status">{en?'Round complete':'Tur tamamlandı'} · {queue.length}</h3>
      <div className="grid grid-cols-3 text-center gap-1">
        {(en?['First try','After help or retry','Skipped']:['İlk deneme','İpucu veya tekrar','Geçilen']).map((title,i)=>
          <div key={i} className="rounded-lg bg-yuzey py-2 px-1 text-xs"><strong className="block text-xl text-ana">{counts[i]}</strong>{title}</div>)}
      </div>
      <div className="flex flex-wrap gap-2">
        {first<queue.length && <button className={primary} onClick={()=>go('repeat')}>{en?'Practice missed positions':'Zorlandıklarımı çalış'} · {queue.length-first}</button>}
        <button className={btn} onClick={()=>go('restart')}>{en?'Restart all':'Tümünü yeniden oyna'}</button>
      </div>
    </div>;
  }

  const ply = state.step*2;
  const target = card.line[ply];
  const last = card.line[solved ? ply : ply-1];
  const fen = solved ? target.after : target.before;

  function attempt(uci:string) {
    if (solved) return;
    const board = new Chess(fen);
    if (uci.length === 4 && board.get(uci.slice(0,2) as Square)?.type === 'p' && /[18]$/.test(uci)) {
      setPromotion(uci);
    } else {
      const move = board.move(uci);
      const correct = move.lan===target.lan;
      setAnswer(correct ? '' : move.san);
      if (correct) setHint(false);
      setState(prev=>updateRound(prev,!correct?'help':card.line[ply+2]?'advance':'solve'));
      setPromotion('');
    }
    setReset(r=>r+1);
  }

  const side = card.color==='w'?'white':'black';
  const arrow = {orig:target.lan.slice(0,2) as Key,dest:target.lan.slice(2,4) as Key,brush:'green'};
  return <>
    <div className="flex items-center gap-3">
      <strong>{index+1} / {queue.length}</strong>
      <progress className="flex-1 min-w-0 h-2 accent-ana" aria-label={en?'Round progress':'Tur ilerlemesi'} max={queue.length} value={index+Number(solved)}/>
      <span>{solved ? (en?'Solved':'Çözüldü') : card.color==='w'?(en?'White to move':'Beyaz oynar'):(en?'Black to move':'Siyah oynar')}</span>
    </div>
    {card.line.length>1 && <div className="flex items-center flex-wrap gap-2 text-xs" role="status">
      <strong className="text-ana">{en?'Your move':'Hamlen'} {state.step+1} / {Math.ceil(card.line.length/2)}</strong>
      {card.line.slice(0,ply+Number(solved)).map((m,i)=><span key={i} className={i%2?'text-metin-soluk':'font-bold'}>{m.san}</span>)}
    </div>}
    <div className="grid sm:grid-cols-2 gap-4 items-start">
      <div className="max-w-sm w-full mx-auto aspect-square">
        <Board fill fen={fen} lastMove={last?[last.from,last.to]:undefined} orientation={side} resetSignal={reset}
          movableColor={solved||promotion?undefined:side}
          onMove={(from,to)=>attempt(from+to)} arrows={hint && !solved?[arrow]:[]}/>
      </div>
      <div className="space-y-3 min-w-0">
        <p>{motif(card.motif || 'positional')} · {card.count} {en?(card.count===1?'game':'games'):'maç'}</p>
        {promotion && <div className="flex flex-wrap gap-1">{['q','r','b','n'].map((p,i)=><button className={btn} key={p} onClick={()=>attempt(promotion+p)}>{(en?'QRBN':'VKFA')[i]}</button>)}
          <button className={btn} onClick={()=>setPromotion('')}>{en?'Cancel':'İptal'}</button></div>}
        <div role="status" className="font-semibold text-ana">{solved ? (en?'Correct!':'Doğru!') : answer ? answer+(en?' · Try the engine’s choice.':' · Motorun önerisini bulmayı dene.') : null}</div>
        {solved && <p className="text-xs">{assisted?(en?'Solved with help or a retry':'İpucu veya tekrar ile çözüldü'):(en?'First try':'İlk denemede')}</p>}
        {(solved||hint) && <p>{ply===0 && <>{en?'Played':'Oynadığın'} {card.playedSan} · </>}Stockfish {target.san}</p>}
        {!solved && !promotion && <KeyboardMoveInput key={index+"-"+ply} fen={fen} onPlayMove={(from,to,piece)=>attempt(from+to+(piece||''))}/>}
        <div className="flex flex-wrap gap-2 text-xs">
          {!solved && !promotion && <button className={btn} onClick={()=>{setHint(!hint);setState(prev=>updateRound(prev,'help'));}}>
            {hint?(en?'Hide hint':'İpucunu gizle'):(en?'Hint':'İpucu')}</button>}
          <button className={solved?primary:btn} onClick={()=>go('next')}>
            {!solved?(en?'Skip':'Geç'):index+1===queue.length?(en?'See results':'Sonuçları gör'):(en?'Next':'Sıradaki')} →</button>
          {(solved||hint) && <button className={btn} onClick={()=>analyze(target.before,card.color)}>{en?'Analyze position':'Konumu incele'}</button>}
          {card.puzzleTheme && <button className={btn} onClick={()=>train(card.puzzleTheme!)}>{en?'Similar puzzles':'Benzer bulmacalar'}</button>}
        </div>
      </div>
    </div>
  </>;
}
