import { useMemo, useState } from 'react';
import type { RepertoireEntry, StoredGameRecord } from '../../storage/idb';
import type { PracticePosition } from '../../utils/gamePractice';
import { coverageEntry, coveragePractice, repertoireCoverage, type Decision } from '../../utils/repertoireCoverage';
import { notation } from '../../utils/openingStudy';
import { percent } from '../../i18n/language.ts';

interface Props {
  games: StoredGameRecord[];
  entries: RepertoireEntry[];
  side: 'w' | 'b' | 'both';
  en: boolean;
  onStart: (positions: PracticePosition[]) => void;
  onSave: (entry: RepertoireEntry) => Promise<void>;
  onInspect: (line: string, color: 'w' | 'b') => void;
}

export function RepertoireCoverage({games, entries, side, en, onInspect, onStart, onSave}: Props) {
  const report = useMemo(() => repertoireCoverage(games, entries, side), [games, entries, side]);
  const [view, setView] = useState<'gaps' | 'deviations'>('gaps');
  const [limit, setLimit] = useState(5);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  async function save(row: Decision, san: string) {
    setSaving(true);
    setNotice('');
    try {
      await onSave(coverageEntry(row, san));
      setNotice(en ? `${san} added to your repertoire.` : `${san} repertuvarına eklendi.`);
    } catch {
      setNotice(en ? 'Could not save the move. Try again.' : 'Hamle kaydedilemedi. Tekrar dene.');
    } finally {
      setSaving(false);
    }
  }
  if (!report.total) return null;
  const covered = report.matched + report.different;
  const rows = report[view];
  const session = coveragePractice(rows);
  return <details className="coverage-report rounded-xl bg-zemin border border-cizgi p-3 text-xs">
    <summary className="cursor-pointer font-semibold">
      <span>{en ? 'Repertoire coverage' : 'Repertuvar kapsamı'} · {percent(Math.round(100 * covered / report.total))}</span>
      <span aria-hidden="true" className="decision-bar">
        <span style={{ flexGrow: report.matched }}/>
        <span style={{ flexGrow: report.different }}/>
        <span style={{ flexGrow: report.missing }}/>
      </span>
      <span className="decision-key">
        <span>{en ? 'Matched' : 'Eşleşen'} <b>{report.matched}</b></span>
        <span>{en ? 'Different' : 'Farklı'} <b>{report.different}</b></span>
        <span>{en ? 'Missing' : 'Eksik'} <b>{report.missing}</b></span>
      </span>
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
      {session.length > 0 && <div className="space-y-2">
        <p className="text-metin-soluk">{en
          ? 'Any saved reply counts. Your answers update the review schedule.'
          : 'Kayıtlı yanıtlardan herhangi biri kabul edilir. Yanıtların tekrar takvimini günceller.'}</p>
        {session.length > 1 && <button type="button" disabled={saving}
          className="min-h-11 w-full rounded-lg bg-ana text-ana-ustu font-bold"
          onClick={() => onStart(session)}>
          {en ? 'Practice frequent positions' : 'Sık karşılaştıklarımı çalış'} · {session.length}
        </button>}
      </div>}
      <p role="status" className="text-ana">{notice}</p>
      {!rows.length && <p>{en ? 'No positions in this group.' : 'Bu grupta konum yok.'}</p>}
      {rows.slice(0,limit).map(row => <div key={row.position} className="bg-yuzey border border-cizgi rounded-lg">
        <button type="button"
        onClick={() => onInspect(row.line.join(' '),row.color)}
        className="w-full text-left p-2.5 rounded-lg hover:bg-yuzey-2 space-y-1">
        <span className="flex justify-between gap-2 font-semibold text-ana">
          <span>{row.color === 'w' ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah')}
            {' · '}{row.games} {en ? (row.games === 1 ? 'game' : 'games') : 'maç'}</span>
          <span>{en ? 'Open position' : 'Konumu aç'} →</span>
        </span>
        <span className="block font-mono">{notation(row.line) || (en ? 'Starting position' : 'Başlangıç konumu')}</span>
        <span className="block">{en ? 'Played' : 'Oynadığın'} · {[...row.played].sort((a,b) => b[1]-a[1]).map(([san,n]) => san+' ×'+n).join(', ')}</span>
        {row.saved.length > 0 && <span className="block text-metin-soluk">{en ? 'Saved' : 'Kayıtlı'} · {row.saved.join(', ')}</span>}
        </button>
        <div className="flex flex-wrap gap-2 px-2 pb-2">
          {row.targets.length > 0 && <button type="button" disabled={saving}
            className="min-h-11 px-3 rounded-lg font-semibold bg-ana text-ana-ustu"
            onClick={() => onStart(coveragePractice([row]))}>
            {en ? 'Practice this position' : 'Bu konumu çalış'}
          </button>}
          <details className="flex-1 min-w-36">
            <summary className="min-h-11 py-3 px-2 cursor-pointer font-semibold text-ana">
              {en ? 'Add a played move' : 'Oynadığım hamleyi ekle'}
            </summary>
            <p className="mb-2 text-metin-soluk">{en
              ? 'These are your past moves. Choose one to save as a repertoire reply.'
              : 'Bunlar maçta oynadığın hamleler. Repertuvarına kaydetmek istediğin yanıtı seç.'}</p>
            <div className="flex flex-wrap gap-2">
              {[...row.played.keys()].map(san => <button key={san} type="button" disabled={saving}
                className="min-h-11 px-3 rounded-lg bg-yuzey-2 font-semibold text-ana disabled:opacity-50"
                onClick={() => save(row,san)}>
                {en ? `Save ${san}` : `${san} kaydet`}
              </button>)}
            </div>
          </details>
        </div>
      </div>)}
      {limit < rows.length && <button type="button" className="w-full min-h-10 text-ana font-semibold"
        onClick={() => setLimit(limit + 5)}>{en ? 'Show more positions' : 'Daha fazla konum göster'}</button>}
    </div>
  </details>;
}
