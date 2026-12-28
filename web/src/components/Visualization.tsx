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
  return (
    <main className="max-w-lg w-full mx-auto space-y-3 p-3 text-center">
      <div className="flex flex-wrap gap-2 justify-center items-center">
        {!running ? (
          <>
            <select
              className="p-2 bg-yuzey"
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
                className="p-2 bg-yuzey"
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
              className="btn btn-ana"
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
            {duration > 0 && <b>{left} s</b>}
            <button className="btn btn-ikincil" onClick={() => run(false)}>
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
      <p aria-live="polite">{feedback}</p>
      {running && (
        <>
          {mode === 1 ? (
            <div className="kart p-6 space-y-6">
              <h2 className="baslik-bolum">{squareName(start)}</h2>
              <div className="flex gap-3 justify-center">
                {colors.map((c, i) => (
                  <button
                    className="btn btn-ikincil"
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
                  <p>{en ? 'Memorize this position.' : 'Konumu aklında tut.'}</p>
                  <Board fen={drill.fen} orientation="white" viewOnly blindfold="off" />
                </>
              ) : (
                <p className="kart p-6 text-lg font-mono">{drill.moves.join(' · ')}</p>
              )}
              <button className="btn btn-ana" onClick={() => step(stage + 1)}>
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
                <p>
                  {squareName(at)} → {squareName(end)} · {distance[at]}{' '}
                  {en ? 'knight moves' : 'at hamlesi'}
                </p>
              ) : (
                <p>
                  {en
                    ? `Where did the piece from ${drill.origin} land?`
                    : `${drill.origin} karesindeki taş nereye gitti?`}
                </p>
              )}
              <div className="grid grid-cols-8 overflow-hidden rounded-xl">
                {squares.map((n) => (
                  <button
                    key={n}
                    className="aspect-square text-sm font-bold"
                    style={{
                      background: isLight(n) ? 'var(--tahta-acik)' : 'var(--tahta-koyu)',
                      color: 'var(--ana-ustu)',
                      boxShadow:
                        mode === 2 &&
                        (n === end || (hint && knightStep(n, at) && distance[n] === distance[at] - 1))
                          ? 'inset 0 0 0 4px var(--ana-ustu)'
                          : undefined,
                    }}
                    onClick={() => press(n)}
                  >
                    {mode === 2 && n === at ? '♞' : squareName(n)}
                  </button>
                ))}
              </div>
              {mode === 2 && (
                <button className="btn btn-ikincil" onClick={() => show(true)}>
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
