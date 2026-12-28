import { PrintCard } from './PrintCard';
import { useI18n } from '../i18n';
import type { PersonalInsightsReport } from '../utils/insightsEngine';
import type { Deviation } from '../utils/courseDeviation';
import type { StoredGameRecord } from '../storage/idb';
export function CoachCard({
  report: r,
  games,
  period,
  departures,
  motif,
}: {
  report: PersonalInsightsReport;
  games: Map<string, StoredGameRecord>;
  period: string;
  departures: Deviation[];
  motif: (s: string) => string;
}) {
  const en = useI18n().lang === 'en';
  const personal = [...games.values()].filter((g) => g.userColor);
  const wins = personal.filter((g) => g.result === (g.userColor === 'w' ? '1-0' : '0-1')).length;
  const losses = personal.filter((g) => g.result === (g.userColor === 'w' ? '0-1' : '1-0')).length;
  const draws = personal.filter((g) => g.result === '1/2-1/2').length;
  const openings = [...r.openingsWhite, ...r.openingsBlack].sort(
    (a, b) => (b.wins + b.draws / 2) / b.games - (a.wins + a.draws / 2) / a.games,
  );
  const weak = openings.at(-1),
    mine = departures.filter((d) => d.mine),
    d = mine[0],
    mistakes = r.topMistakeMotifs.slice(0, 3);
  return (
    <PrintCard label={en ? 'Print coach card' : 'Koç karnesini yazdır'}>
      <h2>
        {en ? 'Personal insights' : 'Kişisel içgörüler'} ·{' '}
        {period === 'all'
          ? en
            ? 'All time'
            : 'Tüm zamanlar'
          : parseInt(period) + (en ? ' days' : ' gün')}
      </h2>
      <p>
        {en ? 'Games' : 'Maç'} {r.totalGames} ·{' '}
        {en ? 'Wins / draws / losses' : 'Galibiyet / beraberlik / mağlubiyet'} {wins} / {draws} /{' '}
        {losses}
      </p>
      <p>
        {en ? 'Analyzed' : 'Analiz edilen'} {r.analyzedGames} · {en ? 'Accuracy' : 'Doğruluk'}{' '}
        {r.avgAccuracy == null ? '—' : r.avgAccuracy + '%'}
      </p>
      <h3>{en ? 'Opening results' : 'Açılış sonuçları'}</h3>
      {[openings[0], openings.length > 1 ? weak : null].map((o, i) => (
        <p key={i}>
          {i ? (en ? 'Lowest' : 'En düşük') : en ? 'Highest' : 'En yüksek'} ·{' '}
          {o ? o.name + ' (' + o.wins + ' / ' + o.draws + ' / ' + o.losses + ')' : '—'}
        </p>
      ))}
      <h3>{en ? 'Frequent mistakes' : 'Sık hatalar'}</h3>
      <p>{mistakes.map((m) => motif(m.motif) + ' × ' + m.count).join(' · ') || '—'}</p>
      <h3>{en ? 'First departures' : 'İlk sapmalar'}</h3>
      <p>
        {departures.length} · {en ? 'Your moves' : 'Senin hamlelerin'} {mine.length}
      </p>
      <h3>{en ? 'Three next steps' : 'Sonraki üç adım'}</h3>
      <p>
        1.{' '}
        {d
          ? (en ? 'Compare' : 'Karşılaştır') +
            ' · ' +
            (en ? d.titleEn : d.titleTr) +
            ' · ' +
            d.number +
            '. ' +
            d.played +
            ' / ' +
            d.expected
          : en
            ? 'Review the first decision after the opening.'
            : 'Açılış sonrası ilk kararı incele.'}
      </p>
      <p>
        2.{' '}
        {mistakes.length
          ? (en ? 'Practice' : 'Çalış') + ' · ' + motif(mistakes[0].motif)
          : en
            ? 'Analyze another game to identify recurring mistakes.'
            : 'Tekrarlanan hataları bulmak için bir maç daha analiz et.'}
      </p>
      <p>
        3.{' '}
        {weak
          ? (en ? 'Replay a game in ' : 'Bir maçı yeniden oyna · ') + weak.name
          : en
            ? 'Record your side in imported games.'
            : 'İçe aktardığın maçlarda tarafını belirt.'}
      </p>
    </PrintCard>
  );
}
