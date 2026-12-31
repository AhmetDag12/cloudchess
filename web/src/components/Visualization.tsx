import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { Board } from './Board';
import blind from '../data/blind.json';
import { readStudy, saveStudy } from '../utils/studyLocal';
import { isLight, squares, squareName, knightDistances, knightStep } from '../utils/visualization';
function random(n: number) {
  return Math.floor(Math.random() * n);
}
function pair() {
  const a = random(64);
  return [a, (a + 1 + random(63)) % 64];
}
export function Visualization({ mode }: { mode: number }) {
  const en = useI18n().lang === 'en';
  const [duration, time] = useState(60),
    [level, choose] = useState(0),
    [running, run] = useState(false),
    [left, tick] = useState(0);
  const [[start, end], set] = useState(pair),
    [at, jump] = useState(start),
    [index, go] = useState(random(15)),
    [stage, step] = useState(0);
  const [since, stamp] = useState(0),
    [feedback, say] = useState(''),
    [hint, show] = useState(false);
  const key = 'cloudchess_visual_v1',
    id = mode + '-' + (mode === 3 ? level : 0) + '-' + duration;
  const [all, store] = useState(() =>
    readStudy<Record<string, { count: number; right: number; ms: number }>>(key, {}),
  );
  const stats = all[id] ?? { count: 0, right: 0, ms: 0 };
  const drill = blind[level][index],
    distance = knightDistances(end);
  useEffect(() => {
    if (!running || !duration) return;
    const until = performance.now() + duration * 1000;
    const t = setInterval(() => {
      const s = Math.ceil((until - performance.now()) / 1000);
      tick(s);
      if (s <= 0) run(false);
    }, 200);
    return () => clearInterval(t);
  }, [duration, running]);
  function next() {
    const p = pair();
    set(p);
    jump(p[0]);
    go((i) => (i + 1) % 15);
    step(0);
    show(false);
    stamp(performance.now());
  }
  function answer(ok: boolean, solution: string) {
    const updated = {
      ...all,
      [id]: {
        count: stats.count + 1,
        right: stats.right + Number(ok),
        ms: stats.ms + performance.now() - since,
      },
    };
    store(updated);
    saveStudy(key, updated);
    say((ok ? (en ? 'Correct' : 'Doğru') : en ? 'Solution' : 'Çözüm') + ' · ' + solution);
    next();
  }
  function press(n: number) {
    if (mode === 3) {
      answer(squareName(n) === drill.answer, drill.origin + ' → ' + drill.answer);
      return;
    }
    if (!knightStep(at, n) || distance[n] !== distance[at] - 1) {
      const best = squares.filter((v) => knightStep(at, v) && distance[v] === distance[at] - 1);
      answer(false, squareName(at) + ' → ' + best.map(squareName).join(' / '));
    } else if (n === end) answer(true, squareName(end));
    else {
      jump(n);
      say('');
      show(false);
    }
  }
  const colors = en ? ['Dark', 'Light'] : ['Koyu', 'Açık'];
  const idleCopy = mode === 1
    ? (en ? 'A square name appears. Choose its color without looking at the board.' : 'Bir kare adı belirir. Tahtaya bakmadan rengini seç.')
    : mode === 2
      ? (en ? 'Move the knight from the start square to the target in as few jumps as possible.' : 'Atı başlangıç karesinden hedefe en az sıçrayışla götür.')
      : (en ? 'Study the position, hide the board, then name where the piece landed.' : 'Konumu incele, tahtayı gizle, sonra taşın nereye gittiğini söyle.');
  return (
    <main className="vision-drill max-w-lg w-full mx-auto space-y-3 p-3 text-center">
      <div className="vision-drill-bar flex flex-wrap gap-2 justify-center items-center">
        {!running ? (
          <>
            <select
              className="min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi text-metin"
              value={duration}
              aria-label={en ? 'Time' : 'Süre'}
              onChange={(e) => time(+e.target.value)}
            >
              <option value={30}>30 s</option>
              <option value={60}>60 s</option>
              <option value={0}>{en ? 'Untimed' : 'Süresiz'}</option>
            </select>
            {mode === 3 && (
              <select
                aria-label={en ? 'Level' : 'Seviye'}
                className="min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi text-metin"
                value={level}
                onChange={(e) => choose(+e.target.value)}
              >
                {(en ? ['Easy', 'Medium', 'Advanced'] : ['Kolay', 'Orta', 'İleri']).map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            )}
            <button
              className="btn btn-ana min-h-11 px-5"
              onClick={() => {
                say('');
                next();
                tick(duration);
                run(true);
              }}
            >
              {en ? 'Start' : 'Başla'}
            </button>
          </>
        ) : (
          <>
            {duration > 0 && (
              <b className={`font-mono tabular ${left <= 5 ? 'text-tehlike' : 'text-ana'}`}>{left} s</b>
            )}
            <button className="btn btn-ikincil min-h-11" onClick={() => run(false)}>
              {en ? 'Finish' : 'Bitir'}
            </button>
          </>
        )}
      </div>
      <p className="text-sm text-metin-soluk">
        {en ? 'Local accuracy' : 'Yerel doğruluk'} · {stats.right}/{stats.count}{' '}
        {stats.count > 0 &&
          ' · ' +
            Math.round((stats.right / stats.count) * 100) +
            '% · Ø ' +
            (stats.ms / stats.count / 1000).toFixed(1) +
            ' s'}
      </p>
      <p aria-live="polite" className="min-h-6 text-sm font-semibold text-metin">{feedback}</p>
      {!running && (
        <div className="kart p-5 space-y-3 text-left">
          <p className="ust-etiket">{mode === 1 ? (en ? 'Square color' : 'Kare rengi') : mode === 2 ? (en ? 'Knight path' : 'At yolu') : (en ? 'Blind calculation' : 'Kör hesap')}</p>
          <p className="text-sm text-metin-soluk leading-relaxed">{idleCopy}</p>
        </div>
      )}
      {running && (
        <>
          {mode === 1 ? (
            <div className="kart p-6 space-y-5">
              <p className="ust-etiket">{en ? 'Square color' : 'Kare rengi'}</p>
              <h2 className="font-mono text-5xl font-extrabold tracking-tight text-ana">{squareName(start)}</h2>
              <div className="grid grid-cols-2 gap-3">
                {colors.map((c, i) => (
                  <button
                    className={`min-h-12 rounded-xl border font-semibold ${
                      i === 0
                        ? 'bg-tahta-koyu border-cizgi-guclu'
                        : 'bg-tahta-acik border-cizgi'
                    }`}
                    style={{ color: i === 0 ? 'var(--tahta-acik)' : 'var(--ana-ustu)' }}
                    key={c}
                    onClick={() =>
                      answer(
                        Boolean(i) === isLight(start),
                        squareName(start) + ' · ' + colors[Number(isLight(start))],
                      )
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : mode === 3 && stage < 2 ? (
            <>
              {stage === 0 ? (
                <>
                  <p className="text-sm text-metin-soluk">{en ? 'Memorize this position.' : 'Konumu aklında tut.'}</p>
                  <div className="vision-board mx-auto">
                    <Board fen={drill.fen} orientation="white" viewOnly blindfold="off" />
                  </div>
                </>
              ) : (
                <p className="kart p-6 text-lg font-mono">{drill.moves.join(' · ')}</p>
              )}
              <button className="btn btn-ana min-h-11 w-full" onClick={() => step(stage + 1)}>
                {stage === 0
                  ? en
                    ? 'Hide board and visualize'
                    : 'Tahtayı gizle ve canlandır'
                  : en
                    ? 'Hide moves and answer'
                    : 'Hamleleri gizle ve yanıtla'}
              </button>
            </>
          ) : (
            <>
              {mode === 2 ? (
                <p className="font-mono text-sm font-semibold text-metin">
                  {squareName(at)} → {squareName(end)} · {distance[at]}{' '}
                  {en ? 'knight moves' : 'at hamlesi'}
                </p>
              ) : (
                <p className="text-sm text-metin">
                  {en
                    ? `Where did the piece from ${drill.origin} land?`
                    : `${drill.origin} karesindeki taş nereye gitti?`}
                </p>
              )}
              <div className="vision-board board-shell grid grid-cols-8 overflow-hidden rounded-[10px] mx-auto">
                {squares.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={squareName(n)}
                    className="aspect-square text-[10px] sm:text-xs font-bold"
                    style={{
                      background: isLight(n) ? 'var(--tahta-acik)' : 'var(--tahta-koyu)',
                      color: isLight(n) ? 'var(--ana-ustu)' : 'var(--tahta-acik)',
                      boxShadow:
                        mode === 2 &&
                        (n === end || (hint && knightStep(n, at) && distance[n] === distance[at] - 1))
                          ? 'inset 0 0 0 3px var(--safran)'
                          : undefined,
                    }}
                    onClick={() => press(n)}
                  >
                    {mode === 2 && n === at ? '♞' : squareName(n)}
                  </button>
                ))}
              </div>
              {mode === 2 && (
                <button className="btn btn-ikincil min-h-11" onClick={() => show(true)}>
                  {en ? 'Show shortest steps' : 'En kısa adımları göster'}
                </button>
              )}
            </>
          )}
        </>
      )}
    </main>
  );
}
