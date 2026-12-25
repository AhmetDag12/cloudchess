import { scoreFor } from '../utils/openingStudy';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, GitBranch, Play, Save } from 'lucide-react';
import { StockfishClient } from '../engine/stockfish';
import type { ExplorerMoveItem } from '../utils/openingExplorer';
import { normFen } from '../utils/pgnParser';
import type { EngineEval } from '../engine/stockfish';
import { percent } from '../i18n/language';
import { useI18n } from '../i18n';
import { exportTreePgn, replyCoverage, speeds, type BookFilters, type BranchStep } from '../utils/practicalBook';
import { buildPracticalBranches, queryPracticalSummary } from '../utils/practicalBookClient';

export function RatingFilters({ value, change, live }: {
  value: BookFilters; change: (filters: BookFilters) => void; live: boolean;
}) {
  const en = useI18n().lang === 'en';
  const style = 'p-2 bg-zemin rounded-lg border border-cizgi w-full';
  return <div className="grid grid-cols-2 gap-2 text-xs">
    <label className="space-y-1">
      <span>{live ? (en ? 'Lichess rating' : 'Lichess puanı') : (en ? 'Average rating' : 'Ortalama Elo')}</span>
      <select className={style} value={value.rating} onChange={e => change({...value,rating:Number(e.target.value)})}>
        <option value={0}>{en ? 'All ratings' : 'Tüm seviyeler'}</option>
        {[1000,1200,1400,1600,1800,2000,2200].map(r => <option key={r} value={r}>
          {live ? r : r === 1000 ? '≤ 1099' : r === 2200 ? '2100+' : (r-100)+'–'+(r+99)}
        </option>)}
      </select>
    </label>
    <label className="space-y-1">
      <span>{en ? 'Time control' : 'Tempo'}</span>
      <select className={style} aria-label={en ? 'Time control' : 'Tempo'} value={value.speed} onChange={e => change({...value,speed:e.target.value})}>
        <option value="">{en ? 'All speeds' : 'Tüm tempolar'}</option>
        {speeds.map((s,i) => <option key={s} value={s}>{(en
          ? ['Bullet','Blitz','Rapid','Classical'] : ['Bullet','Blitz','Hızlı','Klasik'])[i]}</option>)}
      </select>
    </label>
  </div>;
}

export function Coverage({ fen, moves, prepared, play }: {
  fen: string; moves: ExplorerMoveItem[]; prepared: Set<string>; play: (move: ExplorerMoveItem) => void;
}) {
  const en = useI18n().lang === 'en';
  const { covered, total, missing } = useMemo(() => replyCoverage(fen,moves,prepared), [fen,moves,prepared]);
  if (!total) return null;
  const black = fen.split(' ')[1] === 'w';
  const share = covered === total ? 100 : Math.min(99,Math.round(covered*100/total));
  return <details className="rounded-lg bg-yuzey-2 p-2.5 text-xs">
    <summary className="cursor-pointer font-semibold">
      {en ? (black ? 'Your replies as Black' : 'Your replies as White')
        : (black ? 'Siyahla yanıt hazırlığın' : 'Beyazla yanıt hazırlığın')} · {percent(share)}
    </summary>
    <div className="mt-2 space-y-2">
      <div className="h-1.5 rounded-full bg-zemin overflow-hidden"><div className="bg-ana h-full" style={{width:share+'%'}}/></div>
      <p className="text-metin-soluk">{en ? 'Share of games where your repertoire covers the next reply.'
        : 'Sıradaki hamleye karşı repertuvarında yanıt bulunan maçların oranı.'} {covered.toLocaleString(en?'en-US':'tr-TR')} / {total.toLocaleString(en?'en-US':'tr-TR')}</p>
      {!!missing.length && <div className="flex flex-wrap gap-1.5 items-center">
        <span>{en ? 'Missing replies' : 'Yanıtı eksik hamleler'}</span>
        {missing.slice(0,5).map(m => <button key={m.uci} className="bg-zemin rounded-lg px-2 py-1.5 font-mono text-safran"
          onClick={() => play(m)}>{m.san} · {m.total / total < 0.01 ? '<1%' : percent(Math.round(m.total*100/total))}</button>)}
      </div>}
    </div>
  </details>;
}

// Scores depend on position, not on the selected sample or side.
const evaluations = new Map<string,EngineEval>();

export function PracticalTree({ fen, filters, play, save, prefix, train, side, setSide, depth, setDepth }: {
  side: 'w'|'b';
  setSide: (side:'w'|'b') => void;
  depth: number;
  setDepth: (depth:number) => void;
  train: (positions: Set<string>) => void;
  prefix: string[];
  fen: string; filters: BookFilters;
  play: (path: BranchStep[]) => void;
  save: (paths: BranchStep[][], side: 'w'|'b') => Promise<number>;
}) {
  const {lang,t} = useI18n();
  const en = lang === 'en';
  const [summary,setSummary] = useState<{
    moves: ExplorerMoveItem[];
    evaluation?: EngineEval;
    choice?: ExplorerMoveItem;
  }>({ moves: [] });
  useEffect(()=>{
    const abort = new AbortController();
    void queryPracticalSummary(fen, filters, abort.signal)
      .then(res => { if (!abort.signal.aborted) setSummary(res); })
      .catch(() => {});
    return () => { abort.abort(); };
  },[fen, filters.rating, filters.speed]);
  const { moves: candidates, evaluation, choice } = summary;
  const turn = fen.split(' ')[1] as 'w'|'b';
  const [progress,setProgress] = useState<number|null>(null);
  const [result,setResult] = useState<Awaited<ReturnType<typeof buildPracticalBranches>>>();
  const [errorKind,setErrorKind] = useState<'none' | 'timeout' | 'engine'>('none');
  const [minOppShare,setMinOppShare] = useState<number>(0.05);
  const [saved,setSaved] = useState<number|null>(null);
  const [saving,setSaving] = useState(false);
  const controller = useRef<AbortController|null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const busy = progress !== null;
  function clear() {
    setResult(undefined);
    setErrorKind('none');
    setSaved(null);
  }
  async function generate() {
    clear();
    setProgress(0);
    const abort = new AbortController();
    controller.current = abort;
    const engine = new StockfishClient();
    const signal = abort.signal;
    const deadline = window.setTimeout(()=>{ setErrorKind('timeout'); abort.abort(); },60000);
    try {
      const tree = await buildPracticalBranches(fen,filters,side,depth,
        async pos => {
          const key = normFen(pos);
          const cached = evaluations.get(key);
          if (cached) return cached;
          const ev = await engine.evaluateFenMultiPv(pos,{depth:10,multiPv:3,signal});
          if (!signal.aborted && ev.depth >= 10) {
            if (evaluations.size >= 256) evaluations.delete(evaluations.keys().next().value!);
            evaluations.set(key,ev);
          }
          return ev;
        }, signal,setProgress, minOppShare);
      if (!abort.signal.aborted) setResult(tree);
    } catch {
      if (!abort.signal.aborted) setErrorKind('engine');
    } finally {
      window.clearTimeout(deadline);
      engine.terminate();
      setProgress(null);
    }
  }
  const targets = new Set(result?.paths.flat().filter(m => m.side === side).map(m => normFen(m.before)));
  const count = targets.size;
  return <section className="p-3 bg-zemin border border-cizgi rounded-xl text-xs space-y-2">
    <h3 className="flex gap-2 items-center font-bold text-sm"><GitBranch size={16} className="text-ana" />
      {en ? 'Practical variation tree' : 'Pratik varyant ağacı'}</h3>
    {choice && evaluation && <div className="rounded-lg p-3 bg-ana/10 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-ana text-base">{choice.san}</strong>
        <span>{en?'Archive depth':'Arşiv derinliği'} {evaluation.depth}</span>
      </div>
      <p>{turn==='w'?(en?'White score':'Beyazın skoru'):(en?'Black score':'Siyahın skoru')} · {percent(Math.round(100*scoreFor(choice,turn)))} · {choice.total} {en?'games':'maç'}</p>
      <p>{en?'Win = 1, draw = ½. Scores follow your rating and speed filters.':'Galibiyet 1, beraberlik ½ puan. Skor seçtiğin Elo ve tempoya göre hesaplanır.'}</p>
      <div className="flex gap-2 flex-wrap text-xs text-metin-soluk">{evaluation.lines?.map(l=>{
        const move=candidates.find(m=>m.uci===l.pvUci[0]);
        if (!move) return null;
        const label = l.mate !== undefined
          ? `M${Math.abs(l.mate)}`
          : typeof l.cp === 'number' && typeof evaluation.cp === 'number'
            ? `${Math.abs(l.cp - evaluation.cp)} cp`
            : '—';
        return <span key={move.uci}>{move.san} · {label}</span>;
      })}</div>
      <p className="text-metin-soluk">{en?'Gap to the best engine move':'En iyi motor hamlesinden fark'}</p>
    </div>}
    <div className="flex gap-2 flex-wrap items-center">
      <select className="rounded-lg p-2 bg-yuzey-2" disabled={busy || saving}
        aria-label={en ? 'Training side' : 'Çalışacağım renk'} value={side}
        onChange={e => {setSide(e.target.value as 'w'|'b'); clear();}}>
        <option value="w">{en ? 'As White' : 'Beyazla'}</option>
        <option value="b">{en ? 'As Black' : 'Siyahla'}</option>
      </select>
      <select className="rounded-lg p-2 bg-yuzey-2" disabled={busy || saving}
        aria-label={en ? 'Line depth' : 'Varyant derinliği'} value={depth}
        onChange={e => {setDepth(Number(e.target.value)); clear();}}>
        {[4,6,8,12,16].map(n => <option key={n} value={n}>{n} {en ? 'plies' : 'yarım hamle'}</option>)}
      </select>
      <select className="rounded-lg p-2 bg-yuzey-2" disabled={busy || saving}
        aria-label={en ? 'Opponent reply threshold' : 'Rakip yanıt eşiği'} value={minOppShare}
        onChange={e => {setMinOppShare(Number(e.target.value)); clear();}}>
        <option value={0.1}>{en ? '≥ 10% replies' : '≥ %10 yanıtlar'}</option>
        <option value={0.05}>{en ? '≥ 5% replies' : '≥ %5 yanıtlar'}</option>
        <option value={0.03}>{en ? '≥ 3% replies' : '≥ %3 yanıtlar'}</option>
      </select>
      <button type="button" className="flex-1 px-3 py-2 bg-ana text-ana-ustu font-bold rounded-lg" disabled={saving}
        onClick={() => busy ? controller.current?.abort() : void generate()}>
        {busy ? (en ? 'Cancel' : 'İptal') : (en ? 'Build tree' : 'Ağacı oluştur')}
      </button>
    </div>
    <p className="text-metin-soluk leading-relaxed">{en
      ? `Each move needs 15 games and opponent replies need a ${Math.round(minOppShare * 100)}% share. We use the Lichess evaluation archive or local Stockfish and select the highest scoring candidate within half a pawn of the best.`
      : `Her hamle için en az 15 maç gerekir. Rakibin en az %${Math.round(minOppShare * 100)} sıklıkla oynadığı yanıtlar alınır. Lichess değerlendirme arşivi veya yerel Stockfish kullanılır. En iyi hamleden en fazla yarım piyon geride kalanlar arasından maç skoru en yüksek olanı önerir.`}</p>
    {busy && <p role="status" className="text-ana">{en ? 'Checking positions' : 'Konumlar inceleniyor'} · {progress}</p>}
    {errorKind === 'timeout' && <p role="alert" className="text-safran">{en ? 'Tree search timed out after 60s. Try a shallower depth or higher reply threshold.' : 'Varyant ağacı 60 saniyede tamamlanamadı. Daha düşük derinlik veya daha yüksek yanıt eşiği seç.'}</p>}
    {errorKind === 'engine' && <p role="alert" className="text-tehlike">{en ? 'Stockfish unavailable. Try a shorter line or reconnect.' : 'Stockfish çalışmadı. Daha kısa bir varyant seç veya bağlantını kontrol et.'}</p>}
    {result && (count ? <>
      <div className="flex justify-between items-center flex-wrap gap-2">
        <strong>{en ? 'Lines' : 'Varyantlar'} · {result.paths.length}</strong>
        <button className="flex gap-1.5 items-center rounded-lg bg-ana/15 text-ana font-bold p-2"
          disabled={saving || (saved !== null && saved >= 0)} onClick={async () => {
            setSaving(true);
            try { setSaved(await save(result.paths,side)); }
            catch { setSaved(-1); }
            finally { setSaving(false); }
          }}>
          <Save size={14}/>{saved === null ? (en ? 'Save to repertoire' : 'Repertuvara kaydet')+' ('+count+')'
            : saved < 0 ? (en ? 'Storage unavailable' : 'Kaydedilemedi') : (en ? 'New cards' : 'Yeni kart')+' · '+saved}
        </button>
      </div>
      {saved !== null && saved >= 0 && <button className="w-full font-bold rounded-lg py-2 bg-ana text-ana-ustu"
        onClick={() => train(targets)}>{en ? 'Review due cards from this tree' : 'Bu ağacın zamanı gelen kartlarını çalış'}</button>}
      <button className="inline-flex items-center gap-1.5 py-1 text-ana" onClick={() => {
        const blob = new Blob([exportTreePgn(prefix,result.paths)], {type:'application/x-chess-pgn'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'cloudchess-'+side+'-'+(filters.rating || 'all')+'.pgn';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href),1000);
      }}><Download size={14}/>{en ? 'Download all lines as PGN' : 'Tüm varyantları PGN olarak indir'}</button>
      <p className="text-metin-soluk">{en ? 'Your moves are green. Choose a line to open it on the board.'
        : 'Senin hamlelerin yeşil. Bir varyant seçerek tahtada açabilirsin.'}</p>
      <div className="divide-y divide-cizgi max-h-64 overflow-auto">
        {result.paths.map(path => {
          const last = path[path.length-1];
          return <button key={path.map(m=>m.uci).join(' ')} onClick={() => play(path)}
            className="flex items-center text-left w-full gap-2 py-2 hover:bg-yuzey-2">
            <Play size={13} className="shrink-0 text-ana"/>
            <span className="flex-1">
              <span className="flex gap-x-1.5 flex-wrap font-mono">
                {path.map((m,i) => <span key={i} className={m.side === side ? 'font-bold text-ana' : 'text-metin'}>
                  {m.side === 'w' ? m.before.split(' ')[5]+'. ' : !i ? m.before.split(' ')[5]+'… ' : ''}{m.san}
                  {m.side !== side && <small className="text-metin-soluk"> {percent(Math.round(m.share*100))}</small>}
                </span>)}
              </span>
              <span className="text-[11px] text-metin-soluk">{last.san} · {last.games.toLocaleString(en?'en-US':'tr-TR')} {en?'games':'maç'} · {t(side === 'w' ? 'lobby.white' : 'lobby.black')} {percent(Math.round(last.score*100))}</span>
            </span>
          </button>;
        })}
      </div>
      {result.limited && <p>{en ? '48-position limit reached. Open a branch to go deeper.' : '48 konum sınırına ulaşıldı. Devam etmek için bir dal aç.'}</p>}
    </> : <p role="status">{en ? 'No supported line. Broaden the filters or step back.' : 'Yeterli veri bulunan varyant yok. Filtreleri genişlet veya geri dön.'}</p>)}
  </section>;
}
