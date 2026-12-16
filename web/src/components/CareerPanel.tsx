import { useEffect, useState } from 'react';
import { currentCareer, league, leagues, missions, type Career } from '../../../shared/career';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { useI18n } from '../i18n';

type Leader = { handle: string; points: number };

export function CareerPanel({ career }: { career?: Career }) {
  const { lang } = useI18n();
  const l = lang === 'en' ? 'en' : 'tr';
  const en = l === 'en';
  const [now, setNow] = useState(Date.now);
  const [open, setOpen] = useState(false);
  const [leaders, setLeaders] = useState<Leader[] | null>();
  const c = currentCareer(career, now);
  const next = leagues.find(t => t.min > c.points);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLeaders(undefined);
    fetch(getWorkerApiUrl() + '/api/season', {signal: controller.signal})
      .then(r => r.json()).then(data => {
        if (!controller.signal.aborted) setLeaders(data.season === c.season ? data.entries : null);
      }).catch(() => { if (!controller.signal.aborted) setLeaders(null); });
    return () => controller.abort();
  }, [open, c.season, c.points]);
  return <details className="kart p-4 text-sm" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary className="cursor-pointer font-semibold">
      {en ? 'Daily missions' : 'Günlük görevler'} · {en ? 'Level' : 'Seviye'} {1 + Math.floor(c.xp / 100)}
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
    {leaders === null ? (en ? 'Could not load standings.' : 'Sıralama yüklenemedi.') :
      !leaders ? '…' : !leaders.length ? (en ? 'No games yet.' : 'Henüz maç yok.') :
      <ol>{leaders.map((row,i) => <li key={row.handle} className="flex justify-between py-1">
        <span>{i+1}. {row.handle}</span><span>{league(row.points)[l]} · {row.points}</span>
      </li>)}</ol>}
  </details>;
}
