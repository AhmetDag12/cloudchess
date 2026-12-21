import { useMemo, useState } from 'react';
import type { RepertoireEntry, StoredGameRecord } from '../../storage/idb';
import { repertoireCoverage } from '../../utils/repertoireCoverage';
import { notation } from '../../utils/openingStudy';
import { percent } from '../../i18n/language.ts';

interface Props {
  games: StoredGameRecord[];
  entries: RepertoireEntry[];
  side: 'w' | 'b' | 'both';
  en: boolean;
  onInspect: (line: string, color: 'w' | 'b') => void;
}

export function RepertoireCoverage({games, entries, side, en, onInspect}: Props) {
  const report = useMemo(() => repertoireCoverage(games, entries, side), [games, entries, side]);
  const [view, setView] = useState<'gaps' | 'deviations'>('gaps');
  const [limit, setLimit] = useState(5);
  if (!report.total) return null;
  const covered = report.matched + report.different;
  const rows = report[view];
  return <details className="rounded-xl bg-zemin border border-cizgi p-3 text-xs">
    <summary className="cursor-pointer font-semibold">
      {en ? 'Repertoire coverage' : 'Repertuvar kapsamı'} · {percent(Math.round(100 * covered / report.total))}
    </summary>
    <div className="mt-3 space-y-3">
      <p className="text-metin-soluk">{en
        ? `In ${report.eligible} standard games you had a saved move for ${covered} of ${report.total} decisions. You played a saved move ${report.matched} times.`
        : `Standart başlangıçlı ${report.eligible} maçta ${report.total} kararın ${covered} tanesi için kayıtlı hamlen vardı. ${report.matched} kez kayıtlı bir hamle oynadın.`}</p>
      <div className="grid grid-cols-2 gap-2">
        {(['gaps','deviations'] as const).map(id => <button type="button" key={id}
          aria-pressed={view === id} onClick={() => { setView(id); setLimit(5); }}
          className="min-h-11 rounded-lg bg-yuzey border border-cizgi aria-pressed:border-ana aria-pressed:text-ana font-semibold">
          {id === 'gaps' ? (en ? 'No saved reply' : 'Yanıt kaydı yok') : (en ? 'Played differently' : 'Farklı oynadım')}
          {' · '}{id === 'gaps' ? report.missing : report.different}
        </button>)}
      </div>
      <p className="text-metin-soluk">{en
        ? 'Each position counts once per game. Open a position to compare your options.'
        : 'Aynı konum her maçta bir kez sayılır. Seçeneklerini karşılaştırmak için konumu aç.'}</p>
      {!rows.length && <p>{en ? 'No positions in this group.' : 'Bu grupta konum yok.'}</p>}
      {rows.slice(0,limit).map(row => <button type="button" key={row.position}
        onClick={() => onInspect(row.line.join(' '),row.color)}
        className="w-full text-left p-2.5 rounded-lg bg-yuzey border border-cizgi hover:border-ana space-y-1">
        <span className="flex justify-between gap-2 font-semibold text-ana">
          <span>{row.color === 'w' ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah')}
            {' · '}{row.games} {en ? (row.games === 1 ? 'game' : 'games') : 'maç'}</span>
          <span>{en ? 'Open position' : 'Konumu aç'} →</span>
        </span>
        <span className="block font-mono">{notation(row.line) || (en ? 'Starting position' : 'Başlangıç konumu')}</span>
        <span className="block">{en ? 'Played' : 'Oynadığın'} · {[...row.played].sort((a,b) => b[1]-a[1]).map(([san,n]) => san+' ×'+n).join(', ')}</span>
        {row.saved.length > 0 && <span className="block text-metin-soluk">{en ? 'Saved' : 'Kayıtlı'} · {row.saved.join(', ')}</span>}
      </button>)}
      {limit < rows.length && <button type="button" className="w-full min-h-10 text-ana font-semibold"
        onClick={() => setLimit(limit + 5)}>{en ? 'Show more positions' : 'Daha fazla konum göster'}</button>}
    </div>
  </details>;
}
