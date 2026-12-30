import { OPENING_COURSES } from '../../data/openingCourses';
import { practicePositions, restoreDecisions, studyLibrary } from '../../utils/studyLibrary';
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
import { mixReplies, loadMemory, recordLesson, type Memory } from '../../utils/lessonMemory';
import { isMistakeCardDue, scheduleMistakeCard, type Grade } from '../../utils/mistakeFsrs';
import { LessonPlayer } from './LessonPlayer';
import type { Launch } from './LessonLauncher';
import './lessonDesk.css';

export default function LessonDesk({ initial, game, group, close }: Launch & { close: () => void }) {
  const en = useI18n().lang === 'en';
  const dialog = useRef<HTMLDialogElement>(null);
  const catalog = useMemo(() => {
    const base = library(en);
    return [...base.slice(0, 12), ...studyLibrary(en), ...base.slice(12)];
  }, [en]);
  const courses = useMemo(
    () => new Map(OPENING_COURSES.map((c) => [c.id, (en ? c.titleEn : c.titleTr).split(':')[0]])),
    [en],
  );
  const current = useMemo(
    () => (game ?? []).map((m) => gameLesson(m, en)).filter((v): v is Lesson => !!v),
    [game, en],
  );
  const [history, setHistory] = useState<Lesson[]>([]);
  const [cards, setCards] = useState<Memory>(loadMemory);
  const [ready, setReady] = useState(false);
  const [now, tick] = useState(Date.now);
  const [filter, change] = useState(group ?? 'all');
  const [until, setUntil] = useState(0);
  const finished = until > 0 && now >= until;
  useEffect(() => {
    if (!until || finished) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [until, finished]);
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
  const topic =
    filter === 'methods' ? 'endgame' : filter === 'position' ? 'strategy' : courses.has(filter) ? filter : '';
  const drills = useMemo(() => practicePositions(catalog, topic, en), [catalog, topic, en]);
  const replies = useMemo(() => practicePositions(catalog, topic, en, true), [catalog, topic, en]);
  const [practice, setPractice] = useState<'full' | 'single' | 'replies'>('full');
  const focused = practice !== 'full';
  const mixed = practice === 'replies';
  const [session, setSession] = useState<Lesson[]>([]);
  const [entry, setEntry] = useState<Lesson['origin']>();
  const all = useMemo(
    () => [...current, ...history, ...restoreDecisions(catalog, Object.keys(cards), en), ...catalog],
    [catalog, history, current, cards, en],
  );
  const active =
    session.find((x) => x.id === queue[0]) ??
    all.find((x) => x.id === queue[0]) ??
    (mixed ? replies : drills).find((x) => x.id === queue[0]);
  const activeReplies = useMemo(() => {
    if (!active?.id.startsWith('study:') || !active.group) return [];
    return practicePositions([active], active.group, en, true);
  }, [active, en]);
  const locale = en ? 'en' : 'tr';
  const matches = (mixed ? replies : focused ? drills : all).filter(
    (l) =>
      (filter === 'all' ||
        filter === 'due' ||
        l.kind === filter ||
        l.group === filter ||
        (filter === 'new' && !cards[l.id]) ||
        (filter === 'spots' && l.sourceId && cards[l.id]?.attempts > cards[l.id]?.cleanSolves) ||
        (filter === 'methods' && l.group === 'endgame')) &&
      [l.title, courses.get(l.group ?? ''), l.setup, ...l.lines.map((x) => x.label)]
        .join(' ')
        .toLocaleLowerCase(locale)
        .includes(query.trim().toLocaleLowerCase(locale)),
  );
  const due = matches
    .filter((l) => isMistakeCardDue(cards[l.id], now))
    .sort((a, b) => +cards[a.id].memory.due - +cards[b.id].memory.due);
  const rows = filter === 'due' ? due : matches;
  function start(ids: string[], test: boolean, deadline = 0) {
    run(ids);
    setEntry(undefined);
    if (!ids.length) setSession([]);
    testing(test);
    setUntil(deadline);
    tick(Date.now());
    dialog.current?.scrollTo(0, 0);
  }
  function mix(list: Lesson[], deadline = 0) {
    setSession(list);
    start(
      mixReplies(
        list.map((l) => l.id),
        cards,
        Date.now(),
      ),
      true,
      deadline,
    );
  }
  function shortSession() {
    if (mixed) return mix(rows, Date.now() + 300000);
    const list = [...due, ...rows.filter((l) => !cards[l.id])];
    start(
      (list.length ? list : rows.filter((l) => !cards[l.id]?.suspended)).map((l) => l.id),
      !!due.length || focused || !!list[0]?.sourceId,
      Date.now() + 300000,
    );
  }
  function selectTopic(value: string) {
    setPractice('full');
    change(value);
    more(18);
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
        {active && (
          <span className="ust-etiket text-center">
            {until
              ? finished
                ? en
                  ? 'Finish this lesson'
                  : 'Bu dersi tamamla'
                : (en ? 'Minutes left · ' : 'Kalan dakika · ') + Math.ceil((until - now) / 60000)
              : titles[active.kind]}
          </span>
        )}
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
            entry={entry}
            animateReply={mixed || !!session.length}
            replyCount={activeReplies.length}
            practiceReplies={() => mix(activeReplies, until)}
            parent={active.sourceId ? catalog.find((l) => l.id === active.sourceId) : undefined}
            openSource={
              active.sourceId
                ? (branch) => {
                    start([active.sourceId!], false);
                    setEntry(
                      branch !== undefined && active.origin ? { ...active.origin, branch } : active.origin,
                    );
                    setSession([]);
                  }
                : undefined
            }
            save={save}
            ready={ready || active.kind !== 'game'}
            next={() => {
              const next = queue.slice(1);
              if (until && Date.now() >= until) start([], false);
              else
                start(
                  next,
                  isMistakeCardDue(cards[next[0]], Date.now()) ||
                    focused ||
                    next[0]?.startsWith('spot:') === true,
                  next.length ? until : 0,
                );
            }}
            remaining={finished ? 0 : queue.length - 1}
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
                    ? 'Start with due decisions in this selection, then try new material. Finish the current lesson at your own pace.'
                    : 'Önce seçtiğin konuda zamanı gelenleri, sonra yeni dersleri çalış. Süre dolunca son dersi kendi hızında bitir.'}
                </p>
              </div>
              {due.length > 0 && (
                <button
                  className="btn btn-ikincil"
                  onClick={() =>
                    start(
                      due.map((l) => l.id),
                      true,
                    )
                  }
                >
                  {en ? 'Review now' : 'Şimdi tekrarla'}
                </button>
              )}
              <button
                className="btn btn-ana"
                disabled={!rows.some((l) => !cards[l.id]?.suspended)}
                onClick={shortSession}
              >
                {en ? 'Study for 5 minutes' : '5 dakika çalış'}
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
                className="border border-cizgi bg-yuzey rounded-xl p-3 min-w-0 flex-1 max-sm:basis-full"
              />
              <select
                className="bg-yuzey border border-cizgi rounded-xl p-3 max-w-full max-sm:w-full"
                value={filter}
                aria-label={en ? 'Lesson topic' : 'Ders konusu'}
                onChange={(e) => {
                  selectTopic(e.target.value);
                  more(18);
                }}
              >
                <option value="all">{en ? 'All lessons' : 'Tüm dersler'}</option>
                <option value="new">{en ? 'New' : 'Yeni'}</option>
                <option value="due">{en ? 'Due' : 'Tekrar zamanı'}</option>
                <option value="spots">{en ? 'Missed decisions' : 'Takıldığım hamleler'}</option>
                <option value="methods">{en ? 'Endgame techniques' : 'Oyunsonu teknikleri'}</option>
                {Object.entries(titles).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
                <optgroup label={titles.opening}>
                  {Array.from(courses, ([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="choice-bar lesson-topics">
              {[
                ['course_ruy_lopez', en ? 'Ruy Lopez' : 'İspanyol'],
                ['position', titles.position],
                ['methods', en ? 'Endgame techniques' : 'Oyunsonu teknikleri'],
                ['spots', en ? 'Missed decisions' : 'Takıldığım hamleler'],
              ].map(([id, name]) => (
                <button
                  key={id}
                  aria-pressed={filter === id}
                  onClick={() => {
                    search('');
                    selectTopic(filter === id ? 'all' : id);
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            {drills.length > 0 && (
              <div className="space-y-2">
                <div className="choice-bar">
                  <button
                    aria-pressed={!focused}
                    onClick={() => {
                      setPractice('full');
                      more(18);
                    }}
                  >
                    {en ? 'Full lessons' : 'Tam dersler'}
                  </button>
                  <button
                    aria-pressed={practice === 'single'}
                    onClick={() => {
                      setPractice('single');
                      more(18);
                    }}
                  >
                    {en ? 'Single decisions' : 'Tek hamle çalış'} · {drills.length}
                  </button>
                  {replies.length > 0 && (
                    <button
                      aria-pressed={mixed}
                      onClick={() => {
                        setPractice('replies');
                        more(18);
                      }}
                    >
                      {en ? 'Opponent replies' : 'Rakip yanıtları'} · {replies.length}
                    </button>
                  )}
                </div>
                {mixed ? (
                  <div className="kart p-3 flex items-center gap-3 flex-wrap">
                    <p className="text-sm text-metin-soluk flex-1 min-w-44">
                      {en
                        ? 'Watch the reply, then find your move. The same position can lead to different plans. Due replies come first.'
                        : 'Rakibin hamlesini izle, sonra devamı bul. Aynı konumda farklı yanıtlara karşı planın değişebilir. Önce zamanı gelenleri çalışırsın.'}
                    </p>
                    <button className="btn btn-ana" disabled={!rows.length} onClick={() => mix(rows)}>
                      {en ? 'Mix replies' : 'Yanıtları karıştır'}
                    </button>
                  </div>
                ) : (
                  focused && (
                    <p className="text-sm text-metin-soluk">
                      {en
                        ? 'You will see the exact position without arrows. Try a move, then open the lesson to compare the replies.'
                        : 'Karar konumu oksuz açılır. Hamleni dene, ardından rakibin yanıtlarını karşılaştırmak için tam dersi aç.'}
                    </p>
                  )
                )}
              </div>
            )}
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {rows.slice(0, limit).map((l) => {
                const c = cards[l.id];
                return (
                  <button
                    key={l.id}
                    className="kart hover:border-ana p-3 text-left flex items-center gap-3"
                    onClick={() => start([l.id], !!l.sourceId || isMistakeCardDue(c, now))}
                  >
                    <StudyDiagram
                      fen={l.preview ? undefined : l.fen}
                      moves={l.preview}
                      flip={l.fen.includes(' b ')}
                    />
                    <span className="flex flex-col gap-1 min-w-0">
                      <span className="ust-etiket">
                        {courses.get(l.group ?? '') ?? titles[l.kind]} ·{' '}
                        {Math.ceil(l.lines[0].moves.length / 2)}{' '}
                        {en ? (l.lines[0].moves.length <= 2 ? 'move' : 'moves') : 'hamle'}
                      </span>
                      <strong className="line-clamp-3">{l.title}</strong>
                      {l.origin?.last && (
                        <span className="font-bold text-[var(--ink-green)]">
                          {en ? 'After ' + l.origin.last.san : l.origin.last.san + ' sonrası'} ·{' '}
                          {l.origin.last.from} → {l.origin.last.to}
                        </span>
                      )}
                      {l.sourceId && l.setup && !l.origin?.last && (
                        <span className="font-mono text-xs">{l.setup.split(' ').slice(-3).join(' ')}</span>
                      )}
                      {l.lines.length > 1 && !l.sourceId && (
                        <span className="text-xs font-bold text-[var(--ink-green)]">
                          {l.lines.length} {en ? 'lines to compare' : 'varyantı karşılaştır'}
                        </span>
                      )}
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
            {!rows.length && (
              <p>
                {filter === 'spots' && !query
                  ? en
                    ? 'When you miss a continuation, you can replay that exact position here.'
                    : 'Bir devam hamlesinde takıldığında aynı konumu burada yeniden oynayabilirsin.'
                  : en
                    ? 'No matching lessons.'
                    : 'Eşleşen ders bulunamadı.'}
              </p>
            )}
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
