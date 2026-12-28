import { useI18n } from '../i18n';
import type { CourseLink, Deviation } from '../utils/courseDeviation';
export function CourseDeparture({ item: d, open }: { item: Deviation; open?: CourseLink }) {
  const en = useI18n().lang === 'en';
  const color = d.mover === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah';
  return (
    <div className="rounded-xl bg-yuzey-2 p-3 space-y-1 text-sm">
      <strong>{en ? d.titleEn : d.titleTr}</strong>
      <p>
        {en
          ? `${color} left the course on move ${d.number}.`
          : `${color} ${d.number}. hamlede kurstan ayrıldı.`}{' '}
        <b>{d.played}</b> · {en ? 'Course' : 'Kurs'} <b>{d.expected}</b>
      </p>
      <p className="text-xs text-metin-soluk">
        {en ? 'A different move can also be good.' : 'Farklı bir hamle de iyi olabilir.'}
      </p>
      {open && (
        <button className="btn btn-ikincil" onClick={() => open(d.id, d.target)}>
          {d.mine
            ? en
              ? 'Practice your decision'
              : 'Bu kararını çalış'
            : en
              ? 'View position'
              : 'Konumu gör'}
        </button>
      )}
    </div>
  );
}
