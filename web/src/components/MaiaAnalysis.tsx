import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { Users, ChevronDown } from 'lucide-react';
import { getMaiaPolicy, isMaiaLoaded } from '../engine/maia';
import { policyRows } from '../engine/maiaPolicy';
import { useI18n } from '../i18n';

type Rows = ReturnType<typeof policyRows>;

interface Props {
  fen: string;
  fens: string[];
  ply: number;
  played?: string;
  engine?: string;
  review?: import('../engine/analyzer').AnalyzedMove;
  jump: (ply: number) => void;
  preview: string;
  onPreview: (uci: string) => void;
}

export function MaiaAnalysis({ fen, fens, ply, played, preview, onPreview, engine, review, jump }: Props) {
  const en = useI18n().lang === 'en';
  const [open, setOpen] = useState(false);
  const [elo, setElo] = useState(1500);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<Rows | 'error' | 'over'>();
  useEffect(() => {
    onPreview('');
    setResult(undefined);
    if (!open) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = window.setTimeout(async () => {
      try {
        if (new Chess(fen).isGameOver()) return setResult('over');
        const history = fens.slice(Math.max(0, ply - 8), ply);
        const policy = await getMaiaPolicy(fen, history, elo, signal);
        if (!signal.aborted) setResult(policy ? policyRows(fen, policy, played, Infinity) : 'error');
      } catch {
        if (!signal.aborted) setResult('error');
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [open, fen, fens, ply, played, retry, elo, onPreview]);

  useEffect(() => () => onPreview(''), [onPreview]);

  const rows = Array.isArray(result) ? result : [];
  const best = rows.find(row => row.uci === engine);
  const actual = rows.find(row => row.played);
  const mass = best ? rows.reduce((total,row) => row.probability > best.probability ? total+row.probability : total,0) : 0;
  const selected = rows.find(row => row.uci === preview);
  return (
    <section className="kart overflow-hidden" data-maia-analysis="">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 text-sm font-bold py-3 px-3.5 text-metin">
        <Users className="w-4 h-4 text-ana" />
        {en ? 'Human analysis' : 'İnsansı analiz'}
        <span className="text-xs text-ana ml-auto">Maia-3</span>
        <ChevronDown className={open ? 'w-4 h-4 rotate-180' : 'w-4 h-4'} />
      </button>
      {open && <div className="p-3 border-t border-cizgi space-y-3 text-xs">
        <label className="flex items-center justify-between gap-2 font-semibold">
          {en ? 'Elo for both players' : 'İki oyuncunun Elo seviyesi'}
          <select value={elo} onChange={e => setElo(Number(e.target.value))}
            className="bg-zemin text-metin px-3 py-2 rounded-lg border border-cizgi">
            {[900, 1200, 1500, 1800, 2100, 2400].map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <p className="text-metin-soluk leading-relaxed">{en
          ? 'Maia estimates how often a player would choose each move. Tap a move to preview it on the board.'
          : 'Maia, oyuncunun her hamleyi seçme olasılığını tahmin eder. Tahtada görmek için hamleye dokun.'}</p>
        {fens.length > 1 && <div className="flex items-center justify-between gap-2">
          <button type="button" disabled={!ply} onClick={() => jump(ply - 1)}
            className="min-h-10 px-2 rounded-lg bg-zemin disabled:opacity-40">← {en ? 'Previous' : 'Önceki'}</button>
          <strong>{ply} / {fens.length - 1}</strong>
          <button type="button" disabled={ply >= fens.length - 1} onClick={() => jump(ply + 1)}
            className="min-h-10 px-2 rounded-lg bg-zemin disabled:opacity-40">{en ? 'Next' : 'Sonraki'} →</button>
        </div>}
        {best && <div className="grid grid-cols-2 divide-x divide-cizgi rounded-xl bg-ana/10 py-2 text-center">
          <div>Maia · {elo}<strong className="block text-base text-ana">{rows[0].san}</strong></div>
          <div>Stockfish<strong className="block text-base">{best.san}</strong></div>
        </div>}
        {best && <p className="leading-relaxed">
          {rows[0] === best
            ? (en ? 'The most likely human move is also the engine’s first choice.' : 'En olası insan hamlesi, motorun da ilk tercihi.')
            : (en ? `Stockfish’s choice ranks #${rows.indexOf(best)+1} in Maia’s predictions. Compare the replies to both moves.`
              : `Stockfish’in seçimi Maia’nın tahminlerinde ${rows.indexOf(best)+1}. sırada. İki hamleye karşı verilebilecek yanıtları karşılaştır.`)}
        </p>}
        {best && <div className="rounded-lg bg-zemin p-3 space-y-2 leading-relaxed">
          <p>{en?`Estimated chance of choosing ${best.san} at ${elo} Elo`:`${elo} Elo seviyesinde ${best.san} seçme olasılığı`} <strong>{(best.probability*100).toFixed(1)}%</strong></p>
          <p>{mass > .5
            ? en?'More than half of the probability is on moves ranked ahead of this one. Compare the threat each candidate leaves behind.':'Olasılığın yarıdan fazlası bu hamleden daha sık beklenen adaylarda. Her adayın hangi tehdide izin verdiğini karşılaştır.'
            : elo < 1500 ? en?'Check for loose pieces after your move, then look for a forcing reply.':'Hamleden sonra korumasız taşlarını kontrol et ve rakibin zorlayıcı yanıtını ara.'
            : en?'Calculate the top two choices through the opponent’s strongest reply. Compare king safety and piece activity.':'İlk iki adayı rakibin en güçlü yanıtına kadar hesapla. Şah güvenliğiyle taş etkinliğini karşılaştır.'}</p>
          {actual && review && review.fenBefore===fen && <>
            <p>{en?'Played':'Oynanan'} <strong>{actual.san}</strong> · Maia #{rows.indexOf(actual)+1} · {en?'Expected score loss':'Beklenen skor kaybı'} {Math.max(0,review.winDrop).toFixed(1)} {en?'pts':'puan'}</p>
            {review.explanation && <p>{en?review.explanation.textEn:review.explanation.textTr}</p>}
            {review.pvSan.length>0 && <p className="font-mono text-ana">Stockfish · {review.pvSan.slice(0,6).join(' ')}</p>}
          </>}
        </div>}
        <div role="status">
          {!result && (isMaiaLoaded()
            ? (en ? 'Predicting moves…' : 'Hamleler hesaplanıyor…')
            : (en ? 'Loading Maia-3… About 37 MB on first use.' : 'Maia-3 yükleniyor… İlk kullanımda yaklaşık 37 MB.'))}
          {result === 'over' && (en ? 'Game over. Go back one move.' : 'Oyun bitti. Bir hamle geri git.')}
          {result === 'error' && <>
            {en ? 'Maia prediction unavailable.' : 'Maia tahmini alınamadı.'}
            <button type="button" className="text-ana font-bold p-2" onClick={() => setRetry(n => n + 1)}>
              {en ? 'Retry' : 'Tekrar dene'}
            </button>
          </>}
        </div>
        {Array.isArray(result) && <div className="space-y-1">
          {result.filter((row, i) => i < 5 || row.played || row === best).map(row => (
            <button key={row.uci} type="button" aria-pressed={preview === row.uci}
              onClick={() => onPreview(preview === row.uci ? '' : row.uci)}
              className="flex w-full items-center gap-2 px-2 min-h-10 bg-zemin rounded-lg border border-transparent aria-pressed:border-ana hover:bg-yuzey-2">
              <strong className="font-mono text-left min-w-12">{row.san}</strong>
              {(row.played || row === best) && <span className="text-[10px]">
                {row.played && <span className="block text-safran">{en ? 'Played' : 'Oynandı'}</span>}
                {row === best && <span className="block text-ana">Stockfish</span>}
              </span>}
              <span className="h-1.5 flex-1 bg-yuzey-2 rounded-full overflow-hidden">
                <span className="block h-full bg-ana rounded-full" style={{ width: row.probability * 100 + '%' }} />
              </span>
              <span className="font-mono text-right">{row.probability < 0.001
                ? (en ? '<0.1%' : '<%0,1')
                : row.probability.toLocaleString(en ? 'en-US' : 'tr-TR', { style: 'percent', maximumFractionDigits: 1 })}</span>
            </button>
          ))}
        </div>}
        {selected && <button type="button" className="text-ana w-full min-h-10 font-semibold"
          onClick={() => document.querySelector('.board-stage')?.scrollIntoView({block:'center'})}>
          ↑ {en ? 'Show on board' : 'Tahtada göster'} · {selected.san}
        </button>}
      </div>}
    </section>
  );
}
