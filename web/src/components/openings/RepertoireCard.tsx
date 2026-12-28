import { Chess } from 'chess.js';
import { PrintCard } from '../PrintCard';
import { useI18n } from '../../i18n';
import { type OpeningCourse, replayCourseChapter } from '../../data/openingCourses';
function Diagram({ fen, flip }: { fen: string; flip: boolean }) {
  const board = new Chess(fen).board().flat();
  return (
    <div className="diagram">
      {(flip ? board.reverse() : board).map((p, i) => (
        <span key={i} style={{ background: (i + Math.floor(i / 8)) % 2 ? '#a8a67c' : '#fffbed' }}>
          {p && <img alt={p.type} src={'/pieces/merida/' + p.color + p.type.toUpperCase() + '.svg'} />}
        </span>
      ))}
    </div>
  );
}
function Contents({ c }: { c: OpeningCourse }) {
  const en = useI18n().lang === 'en';
  return (
    <>
      <h2>{en ? c.titleEn : c.titleTr}</h2>
      <b>
        {c.eco} · {c.side === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'} ·{' '}
        {
          (en
            ? { core: 'Core', sharp: 'Sharp', master: 'Master' }
            : { core: 'Temel', sharp: 'Keskin', master: 'Usta' })[c.difficulty]
        }
      </b>
      <h3>{en ? 'Golden rules' : 'Altın kurallar'}</h3>
      {c.goldenRules.slice(0, 4).map((r, i) => (
        <p key={i}>
          <b>{en ? r.titleEn : r.titleTr}</b> · {en ? r.textEn : r.textTr}
        </p>
      ))}
      <div className="positions">
        {c.chapters.slice(0, 6).map((ch) => {
          const line = replayCourseChapter(ch).slice(0, ch.tabiyaPly ?? ch.steps.length);
          return (
            <figure key={ch.id}>
              <Diagram fen={line[line.length - 1].fenAfter} flip={c.side === 'b'} />
              <figcaption>
                <b>{en ? ch.titleEn : ch.titleTr}</b>
                <p>{line.map((m, i) => (i % 2 ? '' : 1 + i / 2 + '.') + m.san).join(' ')}</p>
                {en ? ch.summaryEn : ch.summaryTr}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <h3>{en ? 'Watch out' : 'Dikkat'}</h3>
      <p>{en ? c.watchOutEn : c.watchOutTr}</p>
    </>
  );
}
export function RepertoireCard({ course }: { course: OpeningCourse }) {
  const en = useI18n().lang === 'en';
  return (
    <PrintCard label={en ? 'Print repertoire' : 'Repertuvarı yazdır'}>
      <Contents c={course} />
    </PrintCard>
  );
}
