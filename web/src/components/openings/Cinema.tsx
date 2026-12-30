import { useState, useEffect, useMemo, useRef } from 'react';
import { Chess } from 'chess.js';
import { strategyLab } from '../../data/strategyLab';
import { LessonLauncher } from '../lessons/LessonLauncher';
import { Board } from '../Board';
import { useI18n } from '../../i18n';
import { readStudy, saveStudy } from '../../utils/studyLocal';
import type { OpeningCourse } from '../../data/openingCourses';
type Game = {
  white: string;
  black: string;
  site: string;
  date: string;
  event: string;
  source: string;
  eco: string;
  result: string;
  moves: string;
  questions: { before: number; tr: string; en: string }[];
};
const sources = import.meta.glob<Game[]>('../../data/models/*.json', { import: 'default' });
const key = 'cloudchess_cinema_v1';
export function Cinema({ course, close }: { course: OpeningCourse; close: () => void }) {
  const en = useI18n().lang === 'en';
  const [games, set] = useState<Game[]>();
  const [id, select] = useState(0);
  useEffect(() => {
    let alive = true;
    sources['../../data/models/' + course.id + '.json']()
      .then((data) => {
        if (alive) set(data);
      })
      .catch(() => {
        if (alive) set([]);
      });
    return () => {
      alive = false;
    };
  }, [course.id]);
  return (
    <main className="max-w-6xl mx-auto p-3 space-y-3">
      <button className="btn btn-ikincil" onClick={close}>
        ← {en ? course.titleEn : course.titleTr}
      </button>
      <h2 className="baslik-bolum">{en ? 'Model game cinema' : 'Model maçlar sineması'}</h2>
      {!games ? (
        <p>{en ? 'Loading…' : 'Yükleniyor…'}</p>
      ) : !games.length ? (
        <p>{en ? 'Reconnect to load these games.' : 'Maçları yüklemek için yeniden bağlan.'}</p>
      ) : (
        <>
          <div className="choice-bar">
            {games.map((g, i) => (
              <button key={i} aria-pressed={id === i} onClick={() => select(i)}>
                {g.white.split(',')[0]} – {g.black.split(',')[0]} · {g.date.slice(0, 4)}
              </button>
            ))}
          </div>
          <Player key={id} game={games[id]} />
        </>
      )}
    </main>
  );
}
function Player({ game: g }: { game: Game }) {
  const en = useI18n().lang === 'en';
  const line = useMemo(() => {
    const board = new Chess();
    return g.moves.split(' ').map((s) => board.move(s, { strict: true }));
  }, [g]);
  const id = g.white + g.black + g.date;
  const [index, go] = useState(() => {
    const n = readStudy<Record<string, number>>(key, {})[id];
    return Number.isInteger(n) && n >= 0 && n <= line.length ? n : 0;
  });
  const [playing, play] = useState(false),
    [speed, delay] = useState(3000),
    [guess, answer] = useState(''),
    [hint, show] = useState(false),
    [reset, bump] = useState(0);
  const move = line[index],
    question = g.questions.find((q) => q.before === index),
    waiting = !!question && !guess;
  const plan = question && strategyLab.find((l) => l.fen === move.before);
  const stage = useRef<HTMLDivElement>(null);
  const prompt = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!question || !window.matchMedia('(max-width: 1023px) and (orientation: portrait)').matches) return;
    if (waiting) stage.current?.scrollIntoView({ block: 'start' });
    else prompt.current?.scrollIntoView({ block: 'nearest' });
  }, [question, waiting]);
  function seek(n: number) {
    go(n);
    answer('');
    show(false);
    saveStudy(key, { ...readStudy(key, {}), [id]: n });
  }
  useEffect(() => {
    if (!playing) return;
    if (!move || waiting) {
      play(false);
      return;
    }
    const t = setTimeout(() => seek(index + 1), speed);
    return () => clearTimeout(t);
  }, [index, playing, speed, waiting]);
  return (
    <div ref={stage} className="studio-layout scroll-mt-20">
      <div className="studio-board space-y-3">
        <Board
          fen={move?.before ?? line[line.length - 1].after}
          orientation={g.result === '1-0' ? 'white' : 'black'}
          blindfold="off"
          resetSignal={reset}
          viewOnly={!waiting}
          movableColor={waiting ? (move.color === 'w' ? 'white' : 'black') : undefined}
          arrows={
            question && (hint || guess) ? [{ orig: move.from, dest: move.to, brush: 'green' }] : []
          }
          onMove={(from, to) => {
            bump((n) => n + 1);
            if (waiting) answer(new Chess(move.before).move({ from, to, promotion: 'q' }).san);
          }}
        />
        <div className="studio-controls flex gap-2 flex-wrap items-center">
          <button
            className="btn btn-ikincil"
            onClick={() => {
              play(false);
              seek(0);
            }}
          >
            {en ? 'Restart' : 'Başa dön'}
          </button>
          <button
            className="btn btn-ikincil"
            aria-label={en ? 'Previous move' : 'Önceki hamle'}
            disabled={!index}
            onClick={() => {
              play(false);
              seek(index - 1);
            }}
          >
            ←
          </button>
          <button className="btn btn-ana" disabled={!move || waiting} onClick={() => play(!playing)}>
            {playing ? (en ? 'Pause' : 'Duraklat') : en ? 'Play' : 'Oynat'}
          </button>
          <button
            className="btn btn-ikincil"
            aria-label={en ? 'Next move' : 'Sonraki hamle'}
            disabled={!move || waiting}
            onClick={() => {
              play(false);
              seek(index + 1);
            }}
          >
            →
          </button>
          <select
            className="bg-yuzey p-2"
            aria-label={en ? 'Interval' : 'Aralık'}
            value={speed}
            onChange={(e) => delay(Number(e.target.value))}
          >
            {[1500, 3000, 5000].map((ms) => (
              <option key={ms} value={ms}>
                {ms / 1000} s
              </option>
            ))}
          </select>
        </div>
      </div>
      <section className="kart flex flex-col items-start gap-3 p-4">
        <h3 className="baslik-alt">
          {g.white} – {g.black}
        </h3>
        <p className="aciklama">
          {g.event} · {g.site} · {g.date.slice(0, 4)} · {g.eco} · {g.result}
        </p>
        <a href={g.source} className="underline text-sm">
          PGN Mentor · ZIP
        </a>
        <p className="font-mono text-sm">
          {line
            .slice(0, index)
            .map((m, i) => (i % 2 ? '' : i / 2 + 1 + '. ') + m.san)
            .slice(-10)
            .join(' ')}
        </p>
        {question ? (
          <div ref={prompt} className="w-full max-lg:order-first scroll-mb-5 bg-yuzey-2 p-3 rounded-xl space-y-2" aria-live="polite">
            <p className="ust-etiket">
              {g.questions.indexOf(question) + 1}/5 ·{' '}
              {move.color === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'}
            </p>
            {waiting && <b>{en ? 'What did the master play here?' : 'Usta burada ne oynadı?'}</b>}
            {waiting ? (
              <div className="flex gap-2 flex-wrap">
                <button className="btn btn-ikincil" onClick={() => show(!hint)}>
                  {hint ? (en ? 'Hide hint' : 'İpucunu gizle') : (en ? 'Hint' : 'İpucu')}
                </button>
                <button className="btn btn-ikincil" onClick={() => answer('–')}>
                  {en ? 'Show answer' : 'Yanıtı göster'}
                </button>
              </div>
            ) : (
              <>
                <p>
                  {guess === move.san
                    ? en
                      ? 'Same move! · '
                      : 'Aynı hamle! · '
                    : guess === '–'
                      ? ''
                      : (en ? 'Your move ' : 'Senin hamlen ') + guess + ' · '}
                  {en ? 'Game' : 'Maç'} <b>{move.san}</b>
                </p>
                <p className="text-sm">{en ? question.en : question.tr}</p>
                {guess !== '–' && guess !== move.san && <p className="aciklama">
                  {en ? 'This compares the game move only. Other moves can also work.' : 'Yalnızca maçtaki hamleyle karşılaştırıyoruz. Başka hamleler de işe yarayabilir.'}
                </p>}
                <div className="flex flex-wrap gap-2">
                  <button className="btn btn-ana" onClick={() => seek(index + 1)}>
                    {en ? 'Continue' : 'Devam'}
                  </button>
                  {plan && <LessonLauncher initial={'study:' + plan.id} group="position" />}
                </div>
              </>
            )}
          </div>
        ) : move ? (
          <button
            className="btn btn-ikincil"
            onClick={() => {
              play(false);
              seek(g.questions.find((q) => q.before > index)?.before ?? line.length);
            }}
          >
            {en ? 'Next question or end' : 'Sonraki soru veya son'}
          </button>
        ) : (
          <>
            <h3 className="baslik-alt">{en ? 'Revisit the five decisions' : 'Beş kararı yeniden incele'}</h3>
            {g.questions.map((q, i) => {
              return (
                <button
                  className="block text-left text-sm hover:underline"
                  key={i}
                  onClick={() => seek(q.before)}
                >
                  <b>{line[q.before].san}</b> · {en ? q.en : q.tr}
                </button>
              );
            })}
          </>
        )}
      </section>
    </div>
  );
}
