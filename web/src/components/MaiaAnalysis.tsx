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
  preview: string;
  onPreview: (uci: string) => void;
}

export function MaiaAnalysis({ fen, fens, ply, played, preview, onPreview }: Props) {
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
        if (!signal.aborted) setResult(policy ? policyRows(fen, policy, played) : 'error');
      } catch {
        if (!signal.aborted) setResult('error');
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [open, fen, fens, ply, played, retry, elo, onPreview]);

  useEffect(() => () => onPreview(''), [onPreview]);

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
          {result.map(row => (
            <button key={row.uci} type="button" aria-pressed={preview === row.uci}
              onClick={() => onPreview(preview === row.uci ? '' : row.uci)}
              className="flex w-full items-center gap-2 px-2 min-h-10 bg-zemin rounded-lg border border-transparent aria-pressed:border-ana hover:bg-yuzey-2">
              <strong className="font-mono text-left min-w-12">{row.san}</strong>
              {row.played && <span className="text-safran">{en ? 'Played' : 'Oynandı'}</span>}
              <span className="h-1.5 flex-1 bg-yuzey-2 rounded-full overflow-hidden">
                <span className="block h-full bg-ana rounded-full" style={{ width: row.probability * 100 + '%' }} />
              </span>
              <span className="font-mono text-right">{row.probability < 0.001
                ? (en ? '<0.1%' : '<%0,1')
                : row.probability.toLocaleString(en ? 'en-US' : 'tr-TR', { style: 'percent', maximumFractionDigits: 1 })}</span>
            </button>
          ))}
        </div>}
      </div>}
    </section>
  );
}
