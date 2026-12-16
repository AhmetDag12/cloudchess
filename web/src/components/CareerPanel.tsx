import { useEffect, useState } from 'react';
import { frames, currentCareer, league, leagues, missions, type Career } from '../../../shared/career';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { useI18n } from '../i18n';

type Leader = { handle: string; points: number };

export function CareerPanel({ career, token, onUpdate }: { career?: Career; token: string; onUpdate: (career: Career) => void }) {
  const { lang } = useI18n();
  const l = lang === 'en' ? 'en' : 'tr';
  const en = l === 'en';
  const [now, setNow] = useState(Date.now);
  const [open, setOpen] = useState(false);
  const [leaders, setLeaders] = useState<Leader[] | null>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function select(id: string, buy: boolean) {
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(getWorkerApiUrl() + '/api/frame', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000), body: JSON.stringify({id, buy}),
      });
      const data = await res.json();
      if (data.ok) onUpdate(data.career);
      else setFailed(true);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  const c = currentCareer(career, now);
  const next = leagues.find(t => t.min > c.points);
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const time = Date.now();
      setNow(time);
      const day = 86_400_000;
      timer = window.setTimeout(refresh, day - time % day);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLeaders(undefined);
    fetch(getWorkerApiUrl() + '/api/season', {signal: controller.signal})
      .then(r => r.json()).then(data => {
        if (!controller.signal.aborted) setLeaders(data.season === c.season && Array.isArray(data.entries) ? data.entries : null);
      }).catch(() => { if (!controller.signal.aborted) setLeaders(null); });
    return () => controller.abort();
  }, [open, c.season, c.points]);
  return <details className="kart p-4 text-sm" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">
      {en ? 'Missions & shop' : 'Görevler ve mağaza'} · {en ? 'Level' : 'Seviye'} {1 + Math.floor(c.xp / 100)}
      <span className="text-safran ml-2">{league(c.points)[l]} · {c.points}</span>
      <div className="flex items-center gap-3 text-xs text-metin-soluk mt-2">
        <progress className="min-w-0 flex-1 accent-emerald-500 h-2" max={100} value={c.xp % 100}/>
        {c.xp} XP · {c.coins} {en ? 'coins' : 'jeton'}
      </div>
    </summary>
    <p className="text-xs text-metin-soluk my-3">{en ? 'Rated CloudChess games only. Resets at 00:00 UTC. Every 100 XP earns one level.' : 'Sadece reytingli CloudChess maçları sayılır. Görevler 00.00 UTC’de yenilenir. Her 100 XP bir seviye kazandırır.'}</p>
    {missions.map(m => <div key={m.tr} className="flex justify-between gap-2 py-2 border-t border-cizgi">
      <span>{c[m.metric] >= m.goal ? '✓' : Math.min(m.goal,c[m.metric]) + '/' + m.goal} {m[l]}</span>
      <span className="text-ana text-xs">+{m.xp} XP · +{m.xp/2} {en ? 'coins' : 'jeton'}</span>
    </div>)}
    <h3 className="font-bold mt-4">{c.season} · {en ? 'Season top 10' : 'Sezonun ilk 10 oyuncusu'}</h3>
    <p className="my-2 text-xs text-metin-soluk">{en ? 'Monthly league. Win +3, draw +1. ' : 'Aylık lig. Galibiyet +3, beraberlik +1. '}
      {next && (en ? next.min-c.points + ' points to ' + next.en : next.tr + ' ligine ' + (next.min-c.points) + ' puan kaldı.')}
    </p>
    <div className="rounded-xl bg-zemin p-3 mb-3 text-xs">
      <div className="flex justify-between items-center gap-2">
        <strong>{en ? 'Season reward' : 'Sezon sonu ödülü'}</strong>
        <span className="text-safran font-bold">{league(c.points).reward} {en ? 'coins' : 'jeton'}</span>
      </div>
      <p className="mt-1 text-metin-soluk">{!c.seasonGames && !c.points
        ? (en ? 'Play a rated game to qualify.' : 'Ödüle hak kazanmak için bir reytingli maç oyna.')
        : (en ? 'Your final league determines the reward at the start of next month.' : 'Yeni ay başladığında bitirdiğin lige göre jeton kazanırsın.')}</p>
      <details className="mt-2">
        <summary className="cursor-pointer py-2 text-ana">{en ? 'League rewards' : 'Lig ödülleri'}</summary>
        {leagues.map(t => <div className="flex justify-between py-1" key={t.min}>
          <span>{t[l]} · {t.min}+ {en ? 'points' : 'puan'}</span>
          <span>{t.reward} {en ? 'coins' : 'jeton'}</span>
        </div>)}
      </details>
      {!!c.history?.length && <details>
        <summary className="cursor-pointer py-2 text-ana">{en ? 'Previous seasons' : 'Geçmiş sezonlar'}</summary>
        {c.history.map(row => <div key={row.season} className="flex justify-between gap-2 flex-wrap py-1">
          <span>{row.season} · {league(row.points)[l]} · {row.points} {en ? 'pts' : 'puan'}</span>
          <span>+{row.reward} {en ? 'coins' : 'jeton'}</span>
        </div>)}
      </details>}
    </div>
    {leaders === null ? (en ? 'Could not load standings.' : 'Sıralama yüklenemedi.') :
      !leaders ? '…' : !leaders.length ? (en ? 'No games yet.' : 'Henüz maç yok.') :
      <ol>{leaders.map((row,i) => <li key={row.handle} className="flex justify-between py-1">
        <span>{i+1}. {row.handle}</span><span>{league(row.points)[l]} · {row.points}</span>
      </li>)}</ol>}
    <h3 className="font-bold mt-4 mb-2">{en ? 'Shop · Name frames' : 'Mağaza · İsim çerçeveleri'}</h3>
    <div className="grid gap-2 sm:grid-cols-2">
      {frames.map(f => {
        const buy = !!f.id && !c.owned.includes(f.id);
        const active = c.frame === f.id;
        return <div key={f.id} className="flex justify-between items-center gap-2 bg-zemin rounded-xl p-2">
          <span className={f.style}>{f[l]}</span>
          <button type="button" disabled={busy || active || (buy && c.coins < f.price)}
            className="min-h-11 text-xs font-semibold text-ana disabled:text-metin-soluk"
            onClick={() => select(f.id,buy)}>
            {active ? (en ? 'Equipped' : 'Takılı') : buy ?
              (en ? 'Buy · ' + f.price + ' coins' : 'Satın al · ' + f.price + ' jeton') : en ? 'Equip' : 'Tak'}
          </button>
        </div>;
      })}
    </div>
    {failed && <p role="alert">{en ? 'Could not update frame.' : 'Çerçeve güncellenemedi.'}</p>}
  </details>;
}
