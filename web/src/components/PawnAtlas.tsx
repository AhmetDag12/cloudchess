import { useGuidedProgress } from './lessons/lessonProgress';
import { completedPractice } from '../utils/lessonMemory';
import { LessonLauncher } from './lessons/LessonLauncher';
import { useState } from 'react';
import type { Square } from 'chess.js';
import { Board } from './Board';
import { useI18n } from '../i18n';
import atlas from '../data/atlas.json';
import { classifyPawnStructure } from '../utils/chessbaseAnalysis';
import { readStudy, saveStudy } from '../utils/studyLocal';
const key = 'cloudchess_atlas_v1';
const labels = atlas.map((a) => classifyPawnStructure(a.tasks[0].fen)!);
export function PawnAtlas({ initial, open }: { initial?: string; open?: (id: string) => void }) {
  const en = useI18n().lang === 'en';
  const [i, select] = useState(
    Math.max(
      0,
      atlas.findIndex((x) => x.id === initial),
    ),
  );
  const [j, task] = useState(-1),
    [hint, show] = useState(false),
    [result, set] = useState(''),
    [reset, bump] = useState(0);
  const [done, mark] = useState(() => readStudy<Record<string, boolean>>(key, {}));
  useGuidedProgress(() => mark(readStudy<Record<string, boolean>>(key, {})));
  const a = atlas[i],
    info = labels[i],
    t = a.tasks[Math.max(j, 0)],
    color = t.fen.includes(' w ') ? 'white' : 'black';
  function start(n: number) {
    task(n);
    set('');
    show(false);
    bump((r) => r + 1);
  }
  return (
    <main className="max-w-6xl mx-auto p-3 space-y-3">
      <h2 className="baslik-bolum">{en ? 'Pawn structure atlas' : 'Piyon yapıları atlası'}</h2>
      <select
        className="w-full bg-yuzey p-3 rounded-xl border border-cizgi"
        aria-label={en ? 'Structure' : 'Yapı'}
        value={i}
        onChange={(e) => {
          select(+e.target.value);
          start(-1);
        }}
      >
        {labels.map((l, n) => (
          <option key={l.id} value={n}>
            {en ? l.labelEn : l.labelTr}
          </option>
        ))}
      </select>
      <div className="studio-layout">
        <div className="studio-board">
          <Board
            fen={t.fen}
            orientation="white"
            blindfold="off"
            resetSignal={reset}
            viewOnly={j < 0 || result === 'ok'}
            movableColor={j < 0 || result === 'ok' ? undefined : color}
            arrows={(j < 0 ? a.tasks : hint || result === 'ok' ? [t] : []).map(({ move, fen }) => ({
              orig: move.slice(0, 2) as Square,
              dest: move.slice(2) as Square,
              brush: fen.includes(' w ') ? 'green' : 'blue',
            }))}
            onMove={(from, to) => {
              bump((r) => r + 1);
              if (from + to === t.move) {
                completedPractice('atlas:' + a.id + '_' + j, hint || !!result);
                set('ok');
                const updated = { ...done, [a.id + j]: true };
                mark(updated);
                saveStudy(key, updated);
              } else set('retry');
            }}
          />
        </div>
        <div className="kart p-4 space-y-4">
          <h3 className="baslik-alt">{en ? info.labelEn : info.labelTr}</h3>
          <LessonLauncher initial={'atlas:' + a.id + '_' + Math.max(j, 0)} />
          <div className="choice-bar">
            {[-1, 0, 1, 2].map((n) => (
              <button key={n} aria-pressed={j === n} onClick={() => start(n)}>
                {n < 0
                  ? en
                    ? 'Plan'
                    : 'Plan'
                  : (en ? 'Task ' : 'Görev ') + (n + 1) + (done[a.id + n] ? ' ✓' : '')}
              </button>
            ))}
          </div>
          {j < 0 ? (
            <>
              <p>{en ? info.planEn : info.planTr}</p>
              {a.tasks.map((v) => (
                <p key={v.move}>
                  <b>
                    {v.fen.includes(' w ') ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'} ·{' '}
                    {v.move.slice(0, 2)} → {v.move.slice(2)}
                  </b>{' '}
                  {en ? v.en : v.tr}
                </p>
              ))}
              <p className="ust-etiket">{en ? 'Two pitfalls' : 'İki tuzak'}</p>
              <p>{en ? a.errorsEn : a.errors}</p>
              {open && (
                <button className="btn btn-ikincil" onClick={() => open(a.course)}>
                  {en ? 'Related course' : 'İlgili kurs'}
                </button>
              )}
            </>
          ) : (
            <>
              <p className="ust-etiket">
                {color === 'white'
                  ? en
                    ? 'White to play'
                    : 'Beyaz oynar'
                  : en
                    ? 'Black to play'
                    : 'Siyah oynar'}
              </p>
              <p>{en ? t.en : t.tr}</p>
              <p aria-live="polite">
                {result === 'ok'
                  ? en
                    ? 'Correct'
                    : 'Doğru'
                  : result
                    ? en
                      ? 'Try another move'
                      : 'Başka bir hamle dene'
                    : ''}
              </p>
              {result === 'ok' ? (
                <button className="btn btn-ana" onClick={() => start(j === 2 ? -1 : j + 1)}>
                  {en ? 'Continue' : 'Devam'}
                </button>
              ) : (
                <button className="btn btn-ikincil" onClick={() => show(true)}>
                  {en ? 'Hint' : 'İpucu'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
