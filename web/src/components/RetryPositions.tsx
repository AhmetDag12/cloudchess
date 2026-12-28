import { useEffect, useMemo, useState } from 'react';
import { coachFocus, coachSample, readSchedule, reviewKey } from '../utils/mistakeCoach';
import {
  gradeMistakeAttempt,
  isMistakeCardDue,
  migrateLegacyMistakeSchedule,
  mistakeCardDueMs,
  mistakeCardKey,
  scheduleMistakeCard,
  State,
  toggleSuspendMistakeCard,
} from '../utils/mistakeFsrs';
import {
  getAllMistakeCards,
  putMistakeCard,
  putMistakeCards,
  type MistakeCardRecord,
  type StoredGameRecord,
} from '../storage/idb';
import { retryPositions } from '../utils/retryPositions';
import { deckId, retryRound, updateRound } from '../utils/retrySession';
import { useI18n } from '../i18n';
import {
  MistakeDrillCard,
  type MistakeDrillCardData,
  type MistakeDrillResult,
} from './MistakeDrillCard';

export interface RetryAnalyzeTarget {
  fen: string;
  color: 'w' | 'b';
  gameId?: string;
  pgn?: string;
  initialFen?: string;
  whiteName?: string;
  blackName?: string;
  result?: string;
  initialPly?: number;
}

interface Props {
  games: Map<string, StoredGameRecord>;
  owner: string;
  initialActive?: boolean;
  initialMode?: 'free' | 'due';
  hideColorFilter?: boolean;
  motif: (key: string) => string;
  train: (theme: string) => void;
  analyze: (target: RetryAnalyzeTarget) => void;
  onPlayFromFen?: (fen: string) => void;
}

const phases = ['', 'opening', 'middlegame', 'endgame'];
const severities = ['all', 'mistake_plus', 'blunder'] as const;
const colors = ['all', 'w', 'b'] as const;
const btn = 'min-h-9 px-2.5 rounded-lg bg-yuzey-2 border border-cizgi font-semibold hover:border-ana/50 transition-colors';
const primary = 'min-h-10 px-4 rounded-lg bg-ana text-ana-ustu font-bold hover:opacity-95 transition-opacity';

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Session still works without storage. */
  }
}

export function RetryPositions({
  games,
  owner,
  initialActive = false,
  initialMode = 'free',
  hideColorFilter = false,
  ...actions
}: Props) {
  const en = useI18n().lang === 'en';
  const storage = 'cc_retry_v1.' + owner + '.';
  const [phase, setPhase] = useState(() => {
    const saved = read(storage + 'phase') || '';
    return phases.includes(saved) ? saved : '';
  });
  const [severity, setSeverity] = useState<'all' | 'mistake_plus' | 'blunder'>('all');
  const [colorFilter, setColorFilter] = useState<'all' | 'w' | 'b'>('all');
  const [active, setActive] = useState(Boolean(initialActive));
  const [reviewMode, setReviewMode] = useState<'free' | 'due' | 'coach'>(initialMode);

  useEffect(() => {
    if (initialActive) setActive(true);
  }, [initialActive]);

  useEffect(() => {
    if (initialMode === 'due') {
      setActive(true);
      setReviewMode('due');
    }
  }, [initialMode]);

  const scheduleKey = storage + 'schedule';
  const [cardMap, setCardMap] = useState<Map<string, MistakeCardRecord>>(() => new Map());
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const existing = await getAllMistakeCards();
      const map = new Map<string, MistakeCardRecord>();
      for (const c of existing) map.set(c.id, c);

      // One-time migration from legacy localStorage schedule to IDB FSRS mistake_cards
      const legacy = readSchedule(read(scheduleKey));
      const migrated = migrateLegacyMistakeSchedule(legacy).filter((c) => !map.has(c.id));
      if (migrated.length > 0) {
        await putMistakeCards(migrated);
        for (const c of migrated) map.set(c.id, c);
      }
      if (alive) setCardMap(map);
    })();
    return () => {
      alive = false;
    };
  }, [scheduleKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const suspendedIds = useMemo(() => {
    const set = new Set<string>();
    for (const [id, rec] of cardMap) {
      if (rec.suspended) set.add(id);
    }
    return set;
  }, [cardMap]);

  const effectiveColor = hideColorFilter ? 'all' : colorFilter;
  const gameList = useMemo(() => [...games.values()], [games]);
  const focus = useMemo(() => coachFocus(gameList), [gameList]);
  const focusedCards = useMemo(
    () =>
      focus
        ? retryPositions(coachSample(gameList).slice(0, 10), '', 12, {
            motif: focus.motif,
            suspendedIds,
          })
        : [],
    [gameList, focus, suspendedIds]
  );

  const due = useMemo(
    () =>
      retryPositions(gameList, phase, 12, {
        severity,
        color: effectiveColor,
        suspendedIds,
        dueAt: (card) => mistakeCardDueMs(cardMap.get(reviewKey(card))),
        now,
      }),
    [gameList, phase, severity, effectiveColor, suspendedIds, cardMap, now]
  );

  const masteryCounts = useMemo(() => {
    let dueCount = 0;
    let learningCount = 0;
    let masteredCount = 0;
    for (const rec of cardMap.values()) {
      if (rec.suspended) continue;
      if (isMistakeCardDue(rec, now)) {
        dueCount++;
      } else if (rec.memory.state === State.Review && rec.memory.stability >= 14) {
        masteredCount++;
      } else {
        learningCount++;
      }
    }
    return { dueCount, learningCount, masteredCount };
  }, [cardMap, now]);

  const changePhase = (id: string) => {
    write(storage + 'phase', id);
    setPhase(id);
    if (reviewMode === 'coach') setReviewMode('free');
  };

  function record(
    card: ReturnType<typeof retryPositions>[number],
    clean: boolean,
    hintLevel = 0,
    elapsedMs?: number
  ) {
    const id = mistakeCardKey(card);
    const grade = gradeMistakeAttempt(clean, hintLevel, elapsedMs);
    const nextRec = scheduleMistakeCard(cardMap.get(id), id, grade, Date.now());
    void putMistakeCard(nextRec);
    setCardMap((prev) => {
      const next = new Map(prev);
      next.set(id, nextRec);
      return next;
    });
    setNow(Date.now());
  }

  function suspendCard(card: ReturnType<typeof retryPositions>[number]) {
    const id = mistakeCardKey(card);
    const nextRec = toggleSuspendMistakeCard(cardMap.get(id), id, true, Date.now());
    void putMistakeCard(nextRec);
    setCardMap((prev) => {
      const next = new Map(prev);
      next.set(id, nextRec);
      return next;
    });
  }

  const allCardsUnbounded = useMemo(
    () =>
      retryPositions(gameList, '', 200, {
        severity,
        color: effectiveColor,
        suspendedIds,
      }),
    [gameList, severity, effectiveColor, suspendedIds]
  );
  const free = useMemo(
    () =>
      !active
        ? []
        : retryPositions(gameList, phase, 12, {
            severity,
            color: effectiveColor,
            suspendedIds,
          }),
    [gameList, phase, active, severity, effectiveColor, suspendedIds]
  );

  const effectiveMode: 'free' | 'due' | 'coach' =
    reviewMode === 'coach' && focusedCards.length > 0
      ? 'coach'
      : reviewMode === 'due' && due.length > 0
        ? 'due'
        : 'free';

  const cards =
    effectiveMode === 'coach' ? focusedCards : effectiveMode === 'due' ? due : free;

  const hasExtraFilters = phase !== '' || severity !== 'all' || effectiveColor !== 'all';

  return (
    <section className="kart p-3.5 space-y-3 text-sm">
      {focus && (
        <div className="space-y-2 pb-2 border-b border-cizgi/70">
          <strong>
            {en ? 'Coach’s focus' : 'Koçun önerisi'} · {actions.motif(focus.motif)}
          </strong>
          <p className="text-xs text-metin-soluk">
            {en
              ? `This mistake appeared in ${focus.recent} of your last ${focus.total} analyzed games.`
              : `Analiz edilen son ${focus.total} maçının ${focus.recent} tanesinde bu hatayı yaptın.`}
            {focus.compare &&
              (en ? ` Previous 10 games: ${focus.prior}.` : ` Önceki 10 maçta bu sayı ${focus.prior} idi.`)}
          </p>
          {focus.compare && (
            <p className="text-xs font-semibold text-ana">
              {focus.recent === focus.prior
                ? en
                  ? 'No change'
                  : 'Değişmedi'
                : en
                  ? `Affected games: ${Math.abs(focus.recent - focus.prior)} ${focus.recent > focus.prior ? 'more' : 'fewer'}`
                  : `Hatanın görüldüğü maç sayısı ${Math.abs(focus.recent - focus.prior)} ${focus.recent > focus.prior ? 'arttı' : 'azaldı'}`}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {focusedCards.length > 0 && (
              <button
                type="button"
                className={primary}
                onClick={() => {
                  changePhase('');
                  setActive(true);
                  setReviewMode('coach');
                }}
              >
                {en ? 'Replay my positions' : 'Kendi konumlarımı çalış'} · {focusedCards.length}
              </button>
            )}
            <button type="button" className={btn + ' text-xs'} onClick={() => actions.train(focus.theme)}>
              {en ? 'Practice this theme' : 'Bu temayı çalış'}
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className="w-full text-left flex justify-between gap-2 font-bold text-ana min-h-10 items-center"
        aria-expanded={active}
        onClick={() => setActive(!active)}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span>{en ? 'Replay your mistakes (FSRS Coach)' : 'Hatalarını yeniden oyna (FSRS Koç)'}</span>
          {allCardsUnbounded.length > 0 && (
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-ana/15 text-ana">
              {allCardsUnbounded.length > 12 ? `12 / ${allCardsUnbounded.length}` : allCardsUnbounded.length}{' '}
              {en ? (allCardsUnbounded.length === 1 ? 'position' : 'positions') : 'konum'}
            </span>
          )}
        </span>
        <span className="text-xs shrink-0">
          {due.length > 0 && (en ? `Due (${due.length}) · ` : `Tekrar (${due.length}) · `)}
          {active ? '−' : '+'}
        </span>
      </button>

      {active && (
        <>
          {/* FSRS Ustalık Özeti & Mod Seçici */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="px-2 py-0.5 rounded-md bg-safran/15 text-safran font-semibold">
                {en ? 'Due' : 'Vadesi gelen'}: {due.length}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-metin-soluk">
                {en ? 'Learning' : 'Öğreniliyor'}: {masteryCounts.learningCount}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-ana/15 text-ana font-semibold">
                {en ? 'Mastered' : 'Ustalaşıldı'}: {masteryCounts.masteredCount}
              </span>
              {suspendedIds.size > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-metin-soluk">
                  {en ? 'Archived' : 'Arşivli'}: {suspendedIds.size}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {due.length > 0 && (
                <button
                  type="button"
                  className={effectiveMode === 'due' ? primary + ' text-xs' : btn + ' text-xs'}
                  onClick={() => setReviewMode(effectiveMode === 'due' ? 'free' : 'due')}
                >
                  {effectiveMode === 'due'
                    ? en
                      ? 'Back to free practice'
                      : 'Serbest çalışmaya dön'
                    : (en ? 'Review due' : 'Zamanı gelenler') + ' · ' + due.length}
                </button>
              )}
              {effectiveMode === 'coach' && (
                <button type="button" className={btn + ' text-xs'} onClick={() => setReviewMode('free')}>
                  {en ? 'Exit coach focus' : 'Koç odağından çık'}
                </button>
              )}
            </div>
          </div>

          <p className="text-xs text-metin-soluk">
            {effectiveMode === 'coach' && focus
              ? `${actions.motif(focus.motif)} · ${en ? 'Your recent games' : 'Son maçların'}`
              : effectiveMode === 'due'
                ? en
                  ? 'FSRS due positions — oldest overdue first.'
                  : 'FSRS tekrar zamanı gelen konumlar — en aciller önde.'
                : en
                  ? 'Follow the best continuation up to 3 moves. Strong alternatives within 50cp are recognized without penalty.'
                  : 'En iyi devamı üç hamleye kadar bul. 50cp içindeki sağlam alternatifler ceza olmadan kabul edilir.'}
          </p>

          {/* Daraltılabilir Faz & Ciddiyet Filtreleri */}
          <details className="rounded-xl bg-zemin border border-cizgi px-3 py-2 text-xs">
            <summary className="cursor-pointer font-semibold text-metin-soluk hover:text-metin flex items-center justify-between">
              <span>
                {en ? 'Filters (phase & severity)' : 'Filtreler (evre ve ciddiyet)'}
                {hasExtraFilters && <span className="text-ana ml-1.5">· {en ? 'Active' : 'Etkin'}</span>}
              </span>
            </summary>
            <div className="flex flex-wrap items-center gap-2 pt-2.5">
              <div className="flex flex-wrap gap-1">
                {phases.map((id, i) => (
                  <button
                    key={id}
                    type="button"
                    className={btn + ' aria-pressed:text-ana aria-pressed:border-ana text-xs'}
                    aria-pressed={phase === id}
                    onClick={() => changePhase(id)}
                  >
                    {(en ? ['All', 'Opening', 'Middlegame', 'Endgame'] : ['Tümü', 'Açılış', 'Oyun ortası', 'Oyun sonu'])[i]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">
                {severities.map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    className={btn + ' aria-pressed:text-safran aria-pressed:border-safran text-xs'}
                    aria-pressed={severity === sev}
                    onClick={() => {
                      setSeverity(sev);
                      if (reviewMode === 'coach') setReviewMode('free');
                    }}
                  >
                    {sev === 'all'
                      ? en
                        ? 'All errors'
                        : 'Tüm hatalar'
                      : sev === 'mistake_plus'
                        ? en
                          ? 'Mistake+'
                          : 'Hata+'
                        : en
                          ? 'Blunders'
                          : 'Büyük Hata'}
                  </button>
                ))}
              </div>
              {!hideColorFilter && (
                <div className="flex flex-wrap gap-1">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={btn + ' aria-pressed:text-ana aria-pressed:border-ana text-xs'}
                      aria-pressed={colorFilter === c}
                      onClick={() => {
                        setColorFilter(c);
                        if (reviewMode === 'coach') setReviewMode('free');
                      }}
                    >
                      {c === 'all' ? (en ? 'Both' : 'Her iki') : c === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </details>

          {cards.length ? (
            <Round
              key={phase + severity + effectiveColor + effectiveMode + deckId(cards)}
              record={record}
              onSuspend={suspendCard}
              storage={effectiveMode === 'free' ? storage + phase : ''}
              cards={cards}
              {...actions}
            />
          ) : (
            <p className="text-xs text-metin-soluk">
              {en
                ? 'No saved mistakes for this filter. Analyze a game and choose your side.'
                : 'Bu filtrede kayıtlı hata yok. Bir maçı analiz edip rengini seç.'}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Round({
  cards,
  storage,
  record,
  onSuspend,
  motif,
  train,
  analyze,
  onPlayFromFen,
}: Pick<Props, 'motif' | 'train' | 'analyze' | 'onPlayFromFen'> & {
  record: (
    card: ReturnType<typeof retryPositions>[number],
    clean: boolean,
    hintLevel?: number,
    elapsedMs?: number
  ) => void;
  onSuspend: (card: ReturnType<typeof retryPositions>[number]) => void;
  cards: ReturnType<typeof retryPositions>;
  storage: string;
}) {
  const en = useI18n().lang === 'en';
  const [state, setState] = useState(() => retryRound(cards, storage ? read(storage) : null));
  const { queue, results } = state;
  const index = results.length;
  const card = cards[queue[index]];

  useEffect(() => {
    if (storage) write(storage, JSON.stringify(state));
  }, [storage, state]);

  if (!card) {
    const first = results.filter((r) => r === 'first').length;
    const counts = [
      first,
      results.filter((r) => r === 'assisted').length,
      results.filter((r) => r === 'skipped').length,
    ];
    return (
      <div className="rounded-xl p-3 bg-zemin space-y-3">
        <h3 className="baslik-alt" role="status">
          {en ? 'Round complete' : 'Tur tamamlandı'} · {queue.length}
        </h3>
        <div className="grid grid-cols-3 text-center gap-1">
          {(en ? ['First try', 'After help or retry', 'Skipped'] : ['İlk deneme', 'İpucu veya tekrar', 'Geçilen']).map(
            (title, i) => (
              <div key={i} className="rounded-lg bg-yuzey py-2 px-1 text-xs">
                <strong className="block text-xl text-ana">{counts[i]}</strong>
                {title}
              </div>
            )
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {first < queue.length && (
            <button
              type="button"
              className={primary}
              onClick={() => setState((prev) => updateRound(prev, 'repeat'))}
            >
              {en ? 'Practice missed positions' : 'Zorlandıklarımı çalış'} · {queue.length - first}
            </button>
          )}
          <button
            type="button"
            className={btn}
            onClick={() => setState(() => retryRound(cards))}
          >
            {en ? 'Restart all' : 'Tümünü yeniden oyna'}
          </button>
        </div>
      </div>
    );
  }

  const metaParts: string[] = [];
  if (card.sourceOpponent) {
    metaParts.push(en ? `vs ${card.sourceOpponent}` : `${card.sourceOpponent} karşısında`);
  }
  if (card.sourceDate) metaParts.push(card.sourceDate.slice(0, 10));

  const drillData: MistakeDrillCardData = {
    id: `${reviewKey(card)}-${index}`,
    color: card.color,
    fenBefore: card.fenBefore,
    playedSan: card.playedSan,
    ply: card.ply,
    classification: card.classification,
    motif: card.motif,
    puzzleTheme: card.puzzleTheme,
    textTr: card.textTr,
    textEn: card.textEn,
    prevMoveUci: card.prevMoveUci,
    bestMoveUci: card.bestMoveUci,
    bestMoveSan: card.bestMoveSan,
    best2Uci: card.best2Uci,
    best2CpDiff: card.best2CpDiff,
    refutationPvUci: card.refutationPvUci,
    refutationSan: card.refutationSan,
    pvSan: card.pvSan,
    line: card.line,
    headerTitle: `${motif(card.motif || 'positional')} · ${card.count} ${en ? (card.count === 1 ? 'game' : 'games') : 'maç'}`,
    headerMeta: metaParts.join(' · '),
  };

  const handleNext = (res: MistakeDrillResult) => {
    const clean = res.solved && !res.assisted;
    record(card, clean, res.hintLevel, res.elapsedMs);
    setState((prev) => {
      let next = prev;
      if (res.assisted && !next.assisted) next = updateRound(next, 'help');
      if (res.solved && !next.solved) next = updateRound(next, 'solve');
      return updateRound(next, 'next');
    });
  };

  return (
    <MistakeDrillCard
      key={drillData.id}
      card={drillData}
      index={index}
      total={queue.length}
      motifLabel={motif(card.motif || 'positional')}
      nextLabel={
        index + 1 === queue.length
          ? en
            ? 'See results →'
            : 'Sonuçları gör →'
          : en
            ? 'Next →'
            : 'Sıradaki →'
      }
      onNext={handleNext}
      onSuspend={() => {
        onSuspend(card);
        setState((prev) => updateRound(prev, 'next'));
      }}
      onAnalyze={(fenAt) =>
        analyze({
          fen: fenAt,
          color: card.color,
          gameId: card.sourceGameId,
          pgn: card.sourcePgn,
          initialFen: card.sourceInitialFen,
          whiteName: card.sourceWhite,
          blackName: card.sourceBlack,
          result: card.sourceResult,
          initialPly: card.ply > 0 ? Math.max(0, card.ply - 1) : undefined,
        })
      }
      onPlayFromFen={onPlayFromFen}
      onTrainTheme={train}
    />
  );
}
