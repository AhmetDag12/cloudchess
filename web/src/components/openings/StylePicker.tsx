import { useState } from 'react';
import { OPENING_COURSES, type OpeningCourse } from '../../data/openingCourses';
import { limits, rankCourses } from '../../utils/stylePicker';
import { readStudy, saveStudy } from '../../utils/studyLocal';
import { useI18n } from '../../i18n';
const key = 'cloudchess_style_v1';
export function StylePicker({ open }: { open: (course: OpeningCourse) => void }) {
  const en = useI18n().lang === 'en';
  const [answers, set] = useState<number[]>(() => {
    const a = readStudy<number[]>(key, []);
    return Array.isArray(a) &&
      a.length <= 5 &&
      a.every((v, i) => Number.isInteger(v) && v >= 0 && v <= limits[i] + Number(i === 3))
      ? a
      : [];
  });
  function update(a: number[]) {
    set(a);
    saveStudy(key, a);
  }
  const questions = en
    ? ['Playing style', 'Preferred positions', 'Theory load', 'Rating', 'Time control']
    : ['Oyun tarzı', 'Konum tercihi', 'Teori yükü', 'ELO aralığı', 'Zaman kontrolü'];
  const options = [
    en ? ['Sharp', 'Balanced', 'Positional'] : ['Keskin', 'Dengeli', 'Konumsal'],
    en ? ['Open', 'Semi-open', 'Closed'] : ['Açık', 'Yarı açık', 'Kapalı'],
    en ? ['Light', 'Moderate', 'Intensive'] : ['Hafif', 'Orta', 'Yoğun'],
    ['<1000', '1000–1399', '1400–1799', '1800+', en ? 'Unknown' : 'Bilmiyorum'],
    ['Bullet / Blitz', en ? 'Rapid' : 'Hızlı', en ? 'Classical' : 'Klasik'],
  ];
  const i = answers.length;
  return (
    <details className="kart p-3 text-sm">
      <summary className="cursor-pointer font-bold">
        {en ? 'Which opening should I play?' : 'Hangi açılışı oynamalıyım?'}
      </summary>
      <div className="space-y-2 mt-3" aria-live="polite">
        {i < 5 ? (
          <>
            <p className="ust-etiket">
              {i + 1}/5 · {questions[i]}
            </p>
            <div className="flex gap-2 flex-wrap">
              {options[i].map((v, n) => (
                <button className="btn btn-ikincil" key={v} onClick={() => update([...answers, n])}>
                  {v}
                </button>
              ))}
            </div>
          </>
        ) : (
          (['w', 'b'] as const).map((side) => (
            <div key={side} className="space-y-1">
              <p className="ust-etiket">
                {side === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'}
              </p>
              {rankCourses(OPENING_COURSES, answers, side).map(
                ({ course, profile, reasons, score }, j) => (
                  <button
                    key={course.id}
                    className="text-left w-full rounded-xl border border-cizgi hover:border-ana bg-zemin p-2"
                    onClick={() => open(course)}
                  >
                    <b>
                      {j ? (en ? 'Alternative · ' : 'Alternatif · ') : ''}
                      {en ? course.titleEn : course.titleTr} · {score}%
                    </b>
                    <p className="aciklama">
                      {reasons.map((r) => questions[r] + ' · ' + options[r][profile[r]]).join(' / ')}
                    </p>
                  </button>
                ),
              )}
            </div>
          ))
        )}
        {i > 0 && (
          <button className="btn btn-ikincil" onClick={() => update([])}>
            {en ? 'Restart' : 'Baştan başla'}
          </button>
        )}
      </div>
    </details>
  );
}
