import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lightbulb, Repeat, RotateCcw } from 'lucide-react';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { PromotionModal } from './PromotionModal';
import { useI18n } from '../i18n';
import { percent } from '../i18n/language';
import { isLegalPromotion } from '../utils/chessHelpers';
import { soundEngine } from '../audio/sounds';
import { beginWorkout, playerTurn, workoutStep, type WorkoutLine, type WorkoutSide } from '../utils/openingWorkout';

export function LineWorkout({ line, side, title, tip, close, finish }: {
  tip?:string; line:WorkoutLine; side:WorkoutSide; title:string; close:()=>void;
  finish:(side:WorkoutSide, score:number)=>void;
}) {
  const en = useI18n().lang === 'en';
  const [state,set] = useState(() => beginWorkout(side));
  const [promo,setPromo] = useState<{from:string;to:string}>();
  const saved = useRef(false);
  const step = line[state.ply];
  const previous = line[state.ply-1];
  const active = !!step && playerTurn(state);
  const total = state.retry?.length ?? Math.floor((line.length + Number(state.side === 'w'))/2);
  const completed = !step ? total : state.retry ? state.retry.indexOf(state.ply)
    : Math.floor((state.ply + Number(state.side === 'w'))/2);
  const score = Math.round(100*(total-state.assisted.length)/total);
  const orientation = state.side === 'w' ? 'white' : 'black';
  useEffect(() => {
    if (!step || active) return;
    const timer = window.setTimeout(() => {
      set(current => workoutStep(current,line,'auto'));
    },550);
    return () => window.clearTimeout(timer);
  },[state,step,active,line]);
  useEffect(() => {
    if (!step && !state.retry && !saved.current) {
      saved.current = true;
      finish(state.side,score);
    }
  },[step,state,finish,score]);
  function start(color: WorkoutSide, retry?:number[]) {
    window.scrollTo(0,0);
    setPromo(undefined);
    saved.current = false;
    set(beginWorkout(color,retry));
  }
  function play(uci:string) {
    if (!active) return;
    soundEngine.play(step.uci === uci ? 'solved' : 'wrong');
    set(current => workoutStep(current,line,{uci}));
  }
  return <div className="opening-studio min-h-screen bg-zemin text-metin">
    <header className="workout-top">
      <button className="studio-icon" aria-label={en ? 'Back to explorer' : 'Kâşife dön'} onClick={close}><ArrowLeft size={18}/></button>
      <div className="min-w-0"><p className="text-xs text-ana font-semibold">{en?'Line practice':'Varyant çalışması'}</p>
        <h1 className="font-bold truncate">{title}</h1></div>
      <span className="ml-auto font-mono text-sm">{completed}/{total}</span>
    </header>
    <main className="studio-layout">
      <BoardStage compact board={<Board fill orientation={orientation} fen={step?.fenBefore ?? previous.fenAfter}
        lastMove={previous ? [previous.from,previous.to] : undefined}
        movableColor={active && !promo ? orientation : undefined} premoveEnabled={false}
        resetSignal={state.mistakes} arrows={active && state.hint ? [{orig:step.from,dest:step.to,brush:'green'}] : []}
        onMove={(from,to) => {
          if (!active) return;
          if (isLegalPromotion(step.fenBefore,from,to)) setPromo({from,to});
          else play(from+to);
        }}/>}
        overlay={promo && <PromotionModal color={state.side} onCancel={() => setPromo(undefined)}
          onSelect={piece => {play(promo.from+promo.to+piece); setPromo(undefined);}}/>}/>
      <section className="kart p-4 sm:p-5 space-y-4">
        <div className="flex justify-between gap-2 items-center text-sm">
          <strong>{state.side==='w' ? (en?'As White':'Beyazla') : (en?'As Black':'Siyahla')}</strong>
          <span className="text-metin-soluk">{state.retry ? (en?'Retry':'Pekiştirme') : (en?'Full line':'Tam varyant')}</span>
        </div>
        <div className="workout-track" role="progressbar" aria-label={en?'Moves completed':'Tamamlanan hamleler'}
          aria-valuenow={completed} aria-valuemax={total}>
          {Array.from({length:total},(_,i) => <i key={i} data-state={i>=completed ? '' :
            state.assisted.includes(state.retry?.[i] ?? i*2+Number(state.side==='b')) ? 'help' : 'done'}/>)}
        </div>
        <div aria-live="polite">
          <h2 className="font-extrabold text-xl">{!step ? (en?'Line complete':'Varyant tamamlandı') :
            active ? (en?'Your move':'Sıra sende') : (en?'Opponent’s move':'Rakibin hamlesi')}</h2>
          {!step ? <p className="mt-2"><b className="text-ana text-2xl">{percent(score)}</b> {en?'without help on the first try':'ilk denemede yardımsız'}</p>
            : <p className="text-sm mt-1 text-metin-soluk">{state.hint ? (en?'Play ':'Oyna · ')+step.san :
              state.wrong ? (en?'That move is outside this line. Try again.':'Bu hamle seçtiğin varyantta yok. Tekrar dene.') :
              active ? (en?'Find the next move in the line.':'Varyantın sıradaki hamlesini bul.') : (en?'Playing the reply…':'Yanıt oynanıyor…')}</p>}
        </div>
        {!step && tip && <p className="rounded-xl bg-ana/10 border border-ana/20 p-3 text-sm leading-relaxed">{tip}</p>}
        {step ? <button disabled={!active || state.hint} className="studio-action disabled:opacity-50" onClick={() => set(workoutStep(state,line,'hint'))}>
          <Lightbulb size={17}/>{en?'Hint':'İpucu'}</button> :
          state.assisted.length > 0 && <button className="studio-action primary" onClick={() => start(state.side,state.assisted)}>
            <Repeat size={16}/>{en?'Retry difficult moves':'Zorlandıklarımı tekrarla'} ({state.assisted.length})</button>}
        <div className="flex flex-wrap gap-1 font-mono text-xs max-h-24 overflow-auto">
          {line.slice(0,state.ply).map((s,i) => <span key={i} className={state.assisted.includes(i)?'text-safran':'text-metin-soluk'}>
            {i%2===0 ? (i/2+1)+'. ' : ''}{s.san}</span>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="studio-action" onClick={() => start(state.side)}><RotateCcw size={15}/>{en?'Restart':'Baştan oyna'}</button>
          <button className="studio-action" disabled={line.length<2} onClick={() => start(state.side==='w'?'b':'w')}>
            {en?'Switch sides':'Renk değiştir'}</button>
        </div>
        {!step && <button className="studio-action" onClick={close}><CheckCircle2 size={16}/>{en?'Return to explorer':'Kâşife dön'}</button>}
        <p className="text-xs text-metin-soluk">{en?'Practice leaves your FSRS schedule unchanged.':'Bu çalışma FSRS tekrar tarihlerini değiştirmez.'}</p>
      </section>
    </main>
  </div>;
}
