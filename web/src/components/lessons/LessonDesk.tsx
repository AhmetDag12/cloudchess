import { StudyDiagram } from '../StudyDiagram';
import { syncProgress } from './lessonProgress';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Clock3, ArrowLeft, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  getAllMistakeCards,
  getAllStoredGames,
  putMistakeCard,
  type MistakeCardRecord,
} from '../../storage/idb';
import { library, gameLesson, type Kind, type Lesson } from '../../utils/guidedLessons';
import { loadMemory, recordLesson, type Memory } from '../../utils/lessonMemory';
import { isMistakeCardDue, scheduleMistakeCard, type Grade } from '../../utils/mistakeFsrs';
import { LessonPlayer } from './LessonPlayer';
import type { Launch } from './LessonLauncher';
import './lessonDesk.css';

export default function LessonDesk({ initial, game, close }: Launch & { close: () => void }) {
  const en = useI18n().lang === 'en';
  const dialog = useRef<HTMLDialogElement>(null);
  const catalog = useMemo(() => library(en), [en]);
  const current = useMemo(
    () => (game ?? []).map((m) => gameLesson(m, en)).filter((v): v is Lesson => !!v),
    [game, en],
  );
  const [history, setHistory] = useState<Lesson[]>([]);
  const [cards, setCards] = useState<Memory>(loadMemory);
  const [ready, setReady] = useState(false);
  const [now, tick] = useState(Date.now);
  const [filter, change] = useState<Kind | 'all' | 'due' | 'new'>('all');
  const [query, search] = useState('');
  const [queue, run] = useState<string[]>(() => (initial ? [initial] : current.map((l) => l.id)));
  const [review, testing] = useState(false);
  const [limit, more] = useState(18);
  const titles: Record<Kind, string> = en
    ? {
        game: 'My games',
        endgame: 'Endgames',
        opening: 'Openings',
        position: 'Strategy',
        atlas: 'Pawns',
        tactics: 'Tactics',
      }
    : {
        game: 'Maçlarım',
        endgame: 'Oyunsonu',
        opening: 'Açılış',
        position: 'Strateji',
        atlas: 'Piyonlar',
        tactics: 'Taktik',
      };
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => {
      clearInterval(timer);
      document.body.style.overflow = previous;
      d.close();
    };
  }, []);
  useEffect(() => {
    let live = true;
    Promise.all([getAllMistakeCards(), getAllStoredGames(500)])
      .then(async ([records, games]) => {
        if (!live) return;
        const saved = Object.fromEntries(records.map((c) => [c.id, c]));
        setCards((prev) => ({ ...prev, ...saved }));
        const seen = new Set(current.map((l) => l.id));
        const list: Lesson[] = [];
        let until = performance.now() + 12;
        for (const g of games)
          for (const m of g.analysisSummary?.mistakes ?? []) {
            if (m.color !== g.userColor || !m.bestMoveUci) continue;
            if (performance.now() > until) {
              await new Promise((resolve) => setTimeout(resolve, 0));
              if (!live) return;
              until = performance.now() + 12;
            }
            const l = gameLesson(m, en);
            if (!l || seen.has(l.id) || saved[l.id]?.suspended) continue;
            seen.add(l.id);
            list.push(l);
          }
        setHistory(list);
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [current, en]);
  const all = useMemo(() => [...current, ...history, ...catalog], [catalog, history, current]);
  const active = all.find((x) => x.id === queue[0]);
  const due = all
    .filter((l) => isMistakeCardDue(cards[l.id], now))
    .sort((a, b) => +cards[a.id].memory.due - +cards[b.id].memory.due);
  const rows = (filter === 'due' ? due : all).filter(
    (l) =>
      (filter === 'all' || filter === 'due' || (filter === 'new' ? !cards[l.id] : l.kind === filter)) &&
      l.title
        .toLocaleLowerCase(en ? 'en' : 'tr')
        .includes(query.trim().toLocaleLowerCase(en ? 'en' : 'tr')),
  );
  function start(ids: string[], test: boolean) {
    run(ids);
    testing(test);
    tick(Date.now());
    dialog.current?.scrollTo(0, 0);
  }
  function save(l: Lesson, grade: Grade): MistakeCardRecord | null {
    let card;
    if (l.kind === 'game') {
      card = scheduleMistakeCard(cards[l.id], l.id, grade);
      if (!card.suspended) void putMistakeCard(card);
    } else {
      card = recordLesson(l.id, grade);
      syncProgress(l.id, grade);
    }
    if (card) setCards((prev) => ({ ...prev, [l.id]: card }));
    tick(Date.now());
    return card;
  }
  return (
    <dialog
      ref={dialog}
      aria-label={en ? 'Guided lessons' : 'Adım adım dersler'}
      className="lesson-desk"
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="flex items-center justify-between sticky top-0 z-40 bg-yuzey border-b border-cizgi p-3 gap-2">
        {active ? (
          <button className="btn btn-ikincil gap-1" onClick={() => start([], false)}>
            <ArrowLeft size={16} />
            {en ? 'Library' : 'Kitaplık'}
          </button>
        ) : (
          <h2 className="baslik-bolum flex items-center gap-2">
            <BookOpen size={20} />
            {en ? 'Guided lessons' : 'Adım adım dersler'}
          </h2>
        )}
        {active && <span className="ust-etiket">{titles[active.kind]}</span>}
        <button
          className="btn btn-ikincil"
          aria-label={en ? 'Close lessons' : 'Dersleri kapat'}
          onClick={close}
        >
          <X size={18} />
        </button>
      </header>
      <div className="p-3 sm:p-5">
        {active ? (
          <LessonPlayer
            key={active.id}
            lesson={active}
            test={review}
            save={save}
            ready={ready || active.kind !== 'game'}
            next={() => start(queue.slice(1), review)}
            remaining={queue.length - 1}
          />
        ) : (
          <div className="space-y-4">
            <section className="kart flex gap-3 items-center p-4 flex-wrap">
              <Clock3 className="shrink-0" size={24} />
              <div className="flex-1 min-w-44">
                <h3 className="baslik-alt">
                  {en ? 'Ready to review' : 'Tekrar zamanı gelenler'} · {due.length}
                </h3>
                <p className="aciklama">
                  {en
                    ? 'FSRS brings difficult decisions back sooner. Hints and retries adjust your next review.'
                    : 'FSRS zorlandığın kararları daha erken getirir. İpucu ve yeniden denemeler tekrar zamanını belirler.'}
                </p>
              </div>
              <button
                className="btn btn-ana"
                onClick={() => {
                  const fresh = catalog.filter((l) => !cards[l.id]);
                  start(
                    (due.length ? due : fresh.length ? fresh : catalog).slice(0, 5).map((l) => l.id),
                    !!due.length,
                  );
                }}
              >
                {due.length
                  ? en
                    ? 'Review now'
                    : 'Şimdi tekrarla'
                  : en
                    ? 'Study five lessons'
                    : 'Beş ders çalış'}
              </button>
            </section>
            <div className="flex flex-wrap gap-2 items-center">
              <input
                aria-label={en ? 'Find guided lesson' : 'Adımlı ders ara'}
                placeholder={en ? 'Search by topic…' : 'Konu ara…'}
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  more(18);
                }}
                className="border border-cizgi bg-yuzey rounded-xl p-3 min-w-0 flex-1"
              />
              <select
                className="bg-yuzey border border-cizgi rounded-xl p-3 max-w-full"
                value={filter}
                aria-label={en ? 'Lesson topic' : 'Ders konusu'}
                onChange={(e) => {
                  change(e.target.value as typeof filter);
                  more(18);
                }}
              >
                <option value="all">{en ? 'All lessons' : 'Tüm dersler'}</option>
                <option value="new">{en ? 'New' : 'Yeni'}</option>
                <option value="due">{en ? 'Due' : 'Tekrar zamanı'}</option>
                {Object.entries(titles).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {rows.slice(0, limit).map((l, i) => {
                const c = cards[l.id];
                return (
                  <button
                    key={l.id}
                    className="kart hover:border-ana p-3 text-left flex items-center gap-3"
                    onClick={() =>
                      start(
                        rows.slice(i, i + 5).map((x) => x.id),
                        filter === 'due',
                      )
                    }
                  >
                    <StudyDiagram
                      fen={l.kind === 'opening' ? undefined : l.fen}
                      moves={l.preview}
                      flip={l.fen.includes(' b ')}
                    />
                    <span className="flex flex-col gap-1 min-w-0">
                      <span className="ust-etiket">
                        {titles[l.kind]} · {Math.ceil(l.lines[0].moves.length / 2)}{' '}
                        {en ? (l.lines[0].moves.length <= 2 ? 'move' : 'moves') : 'hamle'}
                      </span>
                      <strong className="line-clamp-3">{l.title}</strong>
                      <span className="text-xs text-metin-soluk mt-auto">
                        {c?.suspended
                          ? en
                            ? 'Paused'
                            : 'Duraklatıldı'
                          : !c
                            ? en
                              ? 'New lesson'
                              : 'Yeni ders'
                            : isMistakeCardDue(c, now)
                              ? en
                                ? 'Ready to review'
                                : 'Tekrara hazır'
                              : c.memory.due.toLocaleString(en ? 'en' : 'tr', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {!rows.length && <p>{en ? 'No matching lessons.' : 'Eşleşen ders bulunamadı.'}</p>}
            {rows.length > limit && (
              <button className="btn btn-ikincil" onClick={() => more(limit + 18)}>
                {en ? 'Show more' : 'Daha fazla göster'} · {limit}/{rows.length}
              </button>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
