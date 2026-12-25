import { coachFocus, coachSample, readSchedule, reviewKey, scheduleReview } from '../utils/mistakeCoach';
import { MoveNote } from './MoveNote';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import { soundEngine } from '../audio/sounds';
import type { StoredGameRecord } from '../storage/idb';
import { retryPositions } from '../utils/retryPositions';
import { deckId, evaluateRetryAttempt, retryRound, updateRound } from '../utils/retrySession';
import { Board } from './Board';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { useI18n } from '../i18n';

export interface RetryAnalyzeTarget {
  fen: string;
  color: 'w' | 'b';
  gameId?: string;
  pgn?: string;
  initialFen?: string;
  whiteName?: string;
  blackName?: string;
  result?: string;
  initialPly?: number;
}

interface Props {
  games: Map<string,StoredGameRecord>;
  owner: string;
  initialActive?: boolean;
  motif:(key:string)=>string;
  train:(theme:string)=>void;
  analyze:(target: RetryAnalyzeTarget)=>void;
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

export function RetryPositions({games,owner,initialActive = false,...actions}: Props) {
  const en = useI18n().lang === 'en';
  const storage = 'cc_retry_v1.' + owner + '.';
  const [phase,setPhase] = useState(()=>{
    const saved = read(storage+'phase') || '';
    return phases.includes(saved) ? saved : '';
  });
  const [active,setActive] = useState(Boolean(initialActive));
  useEffect(() => {
    if (initialActive) setActive(true);
  }, [initialActive]);
  const scheduleKey = storage + 'schedule';
  const [schedule, setSchedule] = useState(() => readSchedule(read(scheduleKey)));
  const [review, setReview] = useState<ReturnType<typeof retryPositions> | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const focus = useMemo(() => coachFocus([...games.values()]), [games]);
  const focusedCards = useMemo(() => focus
    ? retryPositions(coachSample([...games.values()]).slice(0,10), '', 12, {motif:focus.motif})
    : [], [games, focus]);
  const due = useMemo(() => retryPositions([...games.values()], phase, 12, {
    dueAt: card => schedule[reviewKey(card)]?.due, now
  }), [games, phase, schedule, now]);
  const focused = review === focusedCards;
  const changePhase = (id:string) => {
    write(storage+'phase',id);
    setPhase(id);
    setReview(null);
  };
  function record(card: ReturnType<typeof retryPositions>[number], clean: boolean) {
    const next = scheduleReview(schedule, card, clean);
    write(scheduleKey, JSON.stringify(next));
    setSchedule(next);
    setNow(Date.now());
  }
  const allCardsUnbounded = useMemo(() => retryPositions([...games.values()], '', 200), [games]);
  const allCards = useMemo(() => allCardsUnbounded.slice(0, 12), [allCardsUnbounded]);
  const free = useMemo(
    () => (!active ? [] : phase ? retryPositions([...games.values()], phase) : allCards),
    [games, phase, active, allCards]
  );
  const cards = review ?? free;
  return <section className="kart p-3.5 space-y-3 text-sm">
    {focus && <div className="space-y-2">
      <strong>{en ? 'Coach’s focus' : 'Koçun önerisi'} · {actions.motif(focus.motif)}</strong>
      <p>{en ? `This mistake appeared in ${focus.recent} of your last ${focus.total} analyzed games.`
        : `Analiz edilen son ${focus.total} maçının ${focus.recent} tanesinde bu hatayı yaptın.`}
        {focus.compare && (en ? ` Previous 10 games: ${focus.prior}.` : ` Önceki 10 maçta bu sayı ${focus.prior} idi.`)}</p>
      {focus.compare && <p className="text-xs font-semibold text-ana">
        {focus.recent === focus.prior ? (en ? 'No change' : 'Değişmedi') : en
          ? `Affected games: ${Math.abs(focus.recent-focus.prior)} ${focus.recent > focus.prior ? 'more' : 'fewer'}`
          : `Hatanın görüldüğü maç sayısı ${Math.abs(focus.recent-focus.prior)} ${focus.recent > focus.prior ? 'arttı' : 'azaldı'}`}
      </p>}
      <div className="flex flex-wrap gap-2">
      {focusedCards.length > 0 && <button type="button" className={primary} onClick={() => {
        changePhase('');
        setActive(true);
        setReview(focusedCards);
      }}>{en ? 'Replay my positions' : 'Kendi konumlarımı çalış'} · {focusedCards.length}</button>}
      <button type="button" className={btn} onClick={() => actions.train(focus.theme)}>{en ? 'Practice this theme' : 'Bu temayı çalış'}</button>
      </div>
    </div>}
    <button type="button" className="w-full text-left flex justify-between gap-2 font-bold text-ana min-h-10 items-center" aria-expanded={active}
      onClick={()=>setActive(!active)}>
      <span className="flex items-center gap-2 min-w-0">
        <span>{en?'Replay your mistakes':'Hatalarını yeniden oyna'}</span>
        {allCardsUnbounded.length > 0 && (
          <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-ana/15 text-ana">
            {allCardsUnbounded.length > 12
              ? `12 / ${allCardsUnbounded.length}`
              : allCardsUnbounded.length}{' '}
            {en ? (allCardsUnbounded.length === 1 ? 'position' : 'positions') : 'konum'}
          </span>
        )}
      </span>
      <span>{due.length > 0 && (en ? 'Review due · ' : 'Tekrar zamanı · ')}{active?'−':'+'}</span>
    </button>
    {active && <>
      {focused && focus ? <strong>{actions.motif(focus.motif)} · {en ? 'Your games' : 'Senin maçların'}</strong>
        : review ? <p>{en ? 'Oldest due positions first' : 'Önce en uzun süredir bekleyen konumlar'}</p>
        : <p className="text-xs text-metin-soluk">{en?'Follow the Stockfish line for up to three moves. Repeated mistakes come first.':'Stockfish’in kaydettiği yolu üç hamleye kadar oyna. Önce tekrarlanan hatalar gelir.'}</p>}
      <div className="flex flex-wrap gap-1">{phases.map((id,i)=>
        <button key={id} type="button" className={btn+' aria-pressed:text-ana aria-pressed:ring-1 aria-pressed:ring-ana text-xs'} aria-pressed={phase===id}
          onClick={()=>changePhase(id)}>
          {(en?['All','Opening','Middlegame','Endgame']:['Tümü','Açılış','Oyun ortası','Oyun sonu'])[i]}</button>)}</div>
      <p className="text-xs text-metin-soluk">{en
        ? 'Review after 1, 3, 7, 14 and 30 days. Missed or assisted positions return in 10 minutes.'
        : 'İpucusuz çözdüğün konumlar 1, 3, 7, 14 ve 30 gün sonra, zorlandıkların 10 dakika sonra tekrar gelir.'}</p>
      {(review || due.length > 0) && <button type="button" className={primary} onClick={() => setReview(review ? null : due)}>
        {review ? (en ? 'Back to free practice' : 'Serbest çalışmaya dön') :
          (en ? 'Review due positions' : 'Zamanı gelenleri çalış') + ' · ' + due.length}
      </button>}
      {cards.length ? <Round key={phase+(focused ? 'coach' : review ? 'due' : 'free')+deckId(cards)} record={record} storage={review ? '' : storage+phase} cards={cards} {...actions}/> :
        <p>{en?'No saved mistakes for this filter. Analyze a game and choose your side.':'Bu filtrede kayıtlı hata yok. Bir maçı analiz edip rengini seç.'}</p>}
    </>}
  </section>;
}

function Round({cards,storage,record,motif,train,analyze}: Pick<Props,'motif'|'train'|'analyze'> & {
  record:(card:ReturnType<typeof retryPositions>[number], clean:boolean)=>void;
  cards:ReturnType<typeof retryPositions>; storage:string;
}) {
  const en = useI18n().lang === 'en';
  const [state,setState] = useState(()=>retryRound(cards,storage ? read(storage) : null));
  const {queue,results,solved,assisted} = state;
  const index = results.length;
  const card = cards[queue[index]];
  const [answer,setAnswer] = useState('');
  const [promotion,setPromotion] = useState('');
  const [reset,setReset] = useState(0);
  const [hint,setHint] = useState(false);
  const [replying,setReplying] = useState<{ fen:string; from:Key; to:Key; san:string } | null>(null);
  const [solvedAlt,setSolvedAlt] = useState<{ fen:string; from:Key; to:Key; san:string } | null>(null);
  const replyTimerRef = useRef<number | null>(null);

  const clearReplyTimer = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
  };

  useEffect(()=>{if (storage) write(storage,JSON.stringify(state));},[storage,state]);
  useEffect(()=>()=>clearReplyTimer(),[]);

  function go(action:'next'|'repeat'|'restart') {
    if (action === 'next' && card) record(card, solved && !assisted);
    clearReplyTimer();
    setReplying(null);
    setSolvedAlt(null);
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
        {first<queue.length && <button type="button" className={primary} onClick={()=>go('repeat')}>{en?'Practice missed positions':'Zorlandıklarımı çalış'} · {queue.length-first}</button>}
        <button type="button" className={btn} onClick={()=>go('restart')}>{en?'Restart all':'Tümünü yeniden oyna'}</button>
      </div>
    </div>;
  }

  const ply = state.step*2;
  const target = card.line[ply];
  const last = solved && solvedAlt ? solvedAlt : replying ? replying : card.line[solved ? ply : ply-1];
  const fen = solved && solvedAlt ? solvedAlt.fen : replying ? replying.fen : solved ? target.after : target.before;

  function attempt(uci:string) {
    if (solved || replying) return;
    try {
      const board = new Chess(fen);
      if (uci.length === 4 && board.get(uci.slice(0,2) as Square)?.type === 'p' && /[18]$/.test(uci)) {
        setPromotion(uci);
        setReset(r=>r+1);
        return;
      }
    } catch {
      setReset(r=>r+1);
      return;
    }

    const res = evaluateRetryAttempt(fen, uci, target.lan, Boolean(card.line[ply+2]));
    setPromotion('');
    if (res.outcome === 'invalid') {
      setReset(r=>r+1);
      return;
    }
    if (res.outcome === 'wrong') {
      soundEngine.play('wrong');
      setAnswer(res.san);
      setState(prev=>updateRound(prev,'help'));
      setReset(r=>r+1);
      return;
    }

    setAnswer('');
    setHint(false);

    if (res.outcome === 'solved') {
      soundEngine.play('solved');
      if (res.alternateMate) {
        setSolvedAlt({ fen:res.fenAfter, from:res.from as Key, to:res.to as Key, san:res.san });
      }
      setState(prev=>updateRound(prev,'solve'));
      setReset(r=>r+1);
      return;
    }

    // res.outcome === 'advance': show the player's move first, then play opponent's reply after 420ms.
    const userBoard = new Chess(fen);
    const playedMove = userBoard.move(uci);
    soundEngine.playForMove(playedMove, userBoard.isCheck());
    setReplying({ fen:res.fenAfter, from:res.from as Key, to:res.to as Key, san:res.san });
    clearReplyTimer();
    const oppReply = card.line[ply+1];
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      if (oppReply) {
        try {
          const replyBoard = new Chess(oppReply.before);
          const oppMove = replyBoard.move(oppReply.lan);
          soundEngine.playForMove(oppMove, replyBoard.isCheck());
        } catch { /* Ignore sound failure if replay metadata differs. */ }
      }
      setReplying(null);
      setState(prev=>updateRound(prev,'advance'));
      setReset(r=>r+1);
    }, 420);
  }

  const side = card.color==='w'?'white':'black';
  const arrow = {orig:target.lan.slice(0,2) as Key,dest:target.lan.slice(2,4) as Key,brush:'green'};
  const explanationText = en ? (card.textEn || card.textTr) : (card.textTr || card.textEn);
  const moveNum = Math.max(1, Math.ceil((card.ply || 1) / 2));
  return <>
    <div className="flex items-center gap-3">
      <strong>{index+1} / {queue.length}</strong>
      <progress className="flex-1 min-w-0 h-2 accent-ana" aria-label={en?'Round progress':'Tur ilerlemesi'} max={queue.length} value={index+Number(solved)}/>
      <span>{solved ? (en?'Solved':'Çözüldü') : replying ? (en?'Opponent replying…':'Rakip yanıtlıyor…') : card.color==='w'?(en?'White to move':'Beyaz oynar'):(en?'Black to move':'Siyah oynar')}</span>
    </div>
    {card.line.length>1 && <div className="flex items-center flex-wrap gap-2 text-xs" role="status">
      <strong className="text-ana">{en?'Your move':'Hamlen'} {state.step+1} / {Math.ceil(card.line.length/2)}</strong>
      {card.line.slice(0,ply+Number(solved || Boolean(replying))).map((m,i)=><span key={i} className={i%2?'text-metin-soluk':'font-bold'}>{m.san}</span>)}
    </div>}
    <div className="grid sm:grid-cols-2 gap-4 items-start">
      <div className="max-w-sm w-full mx-auto aspect-square">
        <Board fill fen={fen} lastMove={last?[last.from,last.to]:undefined} orientation={side} resetSignal={reset}
          movableColor={solved||promotion||replying?undefined:side}
          onMove={(from,to)=>attempt(from+to)} arrows={hint && !solved && !replying?[arrow]:[]}/>
      </div>
      <div className="space-y-3 min-w-0">
        <div className="space-y-0.5">
          <p>{motif(card.motif || 'positional')} · {card.count} {en?(card.count===1?'game':'games'):'maç'}</p>
          {(card.sourceOpponent || card.ply > 0) && (
            <p className="text-xs text-metin-soluk">
              {card.sourceOpponent ? (en ? `vs ${card.sourceOpponent}` : `${card.sourceOpponent} karşısında`) : null}
              {card.sourceOpponent ? ' · ' : ''}
              {en ? `Move ${moveNum}` : `${moveNum}. hamle`}
              {card.sourceDate ? ` · ${card.sourceDate.slice(0, 10)}` : ''}
            </p>
          )}
        </div>
        {promotion && <div className="flex flex-wrap gap-1">{['q','r','b','n'].map((p,i)=><button type="button" className={btn} key={p} onClick={()=>attempt(promotion+p)}>{(en?'QRBN':'VKFA')[i]}</button>)}
          <button type="button" className={btn} onClick={()=>setPromotion('')}>{en?'Cancel':'İptal'}</button></div>}
        <div role="status" className="font-semibold text-ana">
          {solved
            ? (solvedAlt
                ? (en ? `Alternate checkmate! (${solvedAlt.san})` : `Alternatif mat! (${solvedAlt.san})`)
                : (en ? 'Correct!' : 'Doğru!'))
            : replying
              ? `${replying.san} · ${en ? 'Opponent replying…' : 'Rakip yanıtlıyor…'}`
              : answer
                ? answer + (en ? ' · Try the engine’s choice.' : ' · Motorun önerisini bulmayı dene.')
                : null}
        </div>
        {(solved || hint) && explanationText && (
          <p className="text-xs text-metin leading-relaxed bg-zemin border border-cizgi rounded-lg px-2.5 py-2">
            {explanationText}
          </p>
        )}
        {solved && <MoveNote before={target.before} san={solvedAlt?.san ?? target.san} after={fen}/>}
        {solved && <p className="text-xs">{assisted?(en?'Solved with help or a retry':'İpucu veya tekrar ile çözüldü'):(en?'First try':'İlk denemede')}</p>}
        {(solved||hint) && <p>{ply===0 && <>{en?'Played':'Oynadığın'} {card.playedSan} · </>}Stockfish {target.san}</p>}
        {!solved && !promotion && !replying && <KeyboardMoveInput key={index+"-"+ply} fen={fen} onPlayMove={(from,to,piece)=>attempt(from+to+(piece||''))}/>}
        <div className="flex flex-wrap gap-2 text-xs">
          {!solved && !promotion && !replying && <button type="button" className={btn} onClick={()=>{setHint(!hint);setState(prev=>updateRound(prev,'help'));}}>
            {hint?(en?'Hide hint':'İpucunu gizle'):(en?'Hint':'İpucu')}</button>}
          <button type="button" className={solved?primary:btn} onClick={()=>go('next')}>
            {!solved?(en?'Skip':'Geç'):index+1===queue.length?(en?'See results':'Sonuçları gör'):(en?'Next':'Sıradaki')} →</button>
          {(solved||hint) && <button type="button" className={btn} onClick={()=>analyze({
            fen: target.before,
            color: card.color,
            gameId: card.sourceGameId,
            pgn: card.sourcePgn,
            initialFen: card.sourceInitialFen,
            whiteName: card.sourceWhite,
            blackName: card.sourceBlack,
            result: card.sourceResult,
            initialPly: card.ply > 0 ? Math.max(0, card.ply - 1) : undefined,
          })}>{card.sourcePgn ? (en?'Analyze in game':'Maçta incele') : (en?'Analyze position':'Konumu incele')}</button>}
          {card.puzzleTheme && <button type="button" className={btn} onClick={()=>train(card.puzzleTheme!)}>{en?'Similar puzzles':'Benzer bulmacalar'}</button>}
        </div>
      </div>
    </div>
  </>;
}
