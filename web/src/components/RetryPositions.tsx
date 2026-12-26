import { coachFocus, coachSample, readSchedule, reviewKey } from '../utils/mistakeCoach';
import {
  gradeMistakeAttempt,
  migrateLegacyMistakeSchedule,
  mistakeCardDueMs,
  mistakeCardKey,
  scheduleMistakeCard,
  toggleSuspendMistakeCard,
} from '../utils/mistakeFsrs';
import { MoveNote } from './MoveNote';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { soundEngine } from '../audio/sounds';
import {
  getAllMistakeCards,
  putMistakeCard,
  putMistakeCards,
  type MistakeCardRecord,
  type StoredGameRecord,
} from '../storage/idb';
import { retryPositions } from '../utils/retryPositions';
import { deckId, evaluateRetryAttempt, retryRound, updateRound } from '../utils/retrySession';
import { Board } from './Board';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { useI18n } from '../i18n';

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
  motif: (key: string) => string;
  train: (theme: string) => void;
  analyze: (target: RetryAnalyzeTarget) => void;
  onPlayFromFen?: (fen: string) => void;
}

const phases = ['', 'opening', 'middlegame', 'endgame'];
const severities = ['all', 'mistake_plus', 'blunder'] as const;
const colors = ['all', 'w', 'b'] as const;
const btn = 'min-h-10 px-3 rounded-lg bg-yuzey-2 border border-cizgi font-semibold hover:border-ana/50 transition-colors';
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

export function RetryPositions({ games, owner, initialActive = false, ...actions }: Props) {
  const en = useI18n().lang === 'en';
  const storage = 'cc_retry_v1.' + owner + '.';
  const [phase, setPhase] = useState(() => {
    const saved = read(storage + 'phase') || '';
    return phases.includes(saved) ? saved : '';
  });
  const [severity, setSeverity] = useState<'all' | 'mistake_plus' | 'blunder'>('all');
  const [colorFilter, setColorFilter] = useState<'all' | 'w' | 'b'>('all');
  const [active, setActive] = useState(Boolean(initialActive));
  useEffect(() => {
    if (initialActive) setActive(true);
  }, [initialActive]);

  const scheduleKey = storage + 'schedule';
  const [cardMap, setCardMap] = useState<Map<string, MistakeCardRecord>>(() => new Map());
  const [review, setReview] = useState<ReturnType<typeof retryPositions> | null>(null);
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
        color: colorFilter,
        suspendedIds,
        dueAt: (card) => mistakeCardDueMs(cardMap.get(reviewKey(card))),
        now,
      }),
    [gameList, phase, severity, colorFilter, suspendedIds, cardMap, now]
  );

  const focused = review === focusedCards;
  const changePhase = (id: string) => {
    write(storage + 'phase', id);
    setPhase(id);
    setReview(null);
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
        color: colorFilter,
        suspendedIds,
      }),
    [gameList, severity, colorFilter, suspendedIds]
  );
  const free = useMemo(
    () =>
      !active
        ? []
        : retryPositions(gameList, phase, 12, {
            severity,
            color: colorFilter,
            suspendedIds,
          }),
    [gameList, phase, active, severity, colorFilter, suspendedIds]
  );
  const cards = review ?? free;

  return (
    <section className="kart p-3.5 space-y-3 text-sm">
      {focus && (
        <div className="space-y-2">
          <strong>
            {en ? 'Coach’s focus' : 'Koçun önerisi'} · {actions.motif(focus.motif)}
          </strong>
          <p>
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
                  setReview(focusedCards);
                }}
              >
                {en ? 'Replay my positions' : 'Kendi konumlarımı çalış'} · {focusedCards.length}
              </button>
            )}
            <button type="button" className={btn} onClick={() => actions.train(focus.theme)}>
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
        <span>
          {due.length > 0 && (en ? `Due (${due.length}) · ` : `Tekrar (${due.length}) · `)}
          {active ? '−' : '+'}
        </span>
      </button>

      {active && (
        <>
          {focused && focus ? (
            <strong>
              {actions.motif(focus.motif)} · {en ? 'Your games' : 'Senin maçların'}
            </strong>
          ) : review ? (
            <p className="text-xs text-metin-soluk">
              {en ? 'FSRS due positions — oldest overdue first' : 'FSRS tekrar zamanı gelen konumlar — en aciller önde'}
            </p>
          ) : (
            <p className="text-xs text-metin-soluk">
              {en
                ? 'Follow the best continuation up to 3 moves. Strong alternatives within 50cp are recognized without penalty.'
                : 'En iyi devamı üç hamleye kadar bul. 50cp içindeki sağlam alternatifler ceza olmadan kabul edilir.'}
            </p>
          )}

          {/* Faz, Ciddiyet ve Renk Filtreleri */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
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
                    setReview(null);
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
            <div className="flex flex-wrap gap-1">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={btn + ' aria-pressed:text-ana aria-pressed:border-ana text-xs'}
                  aria-pressed={colorFilter === c}
                  onClick={() => {
                    setColorFilter(c);
                    setReview(null);
                  }}
                >
                  {c === 'all' ? (en ? 'Both' : 'Her iki') : c === 'w' ? (en ? 'White' : 'Beyaz') : en ? 'Black' : 'Siyah'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-metin-soluk">
            <span>
              {en
                ? 'Scheduled with FSRS spaced repetition and synced in your local backup.'
                : 'FSRS aralıklı tekrar algoritmasıyla planlanır ve yerel yedeğine dahil edilir.'}
            </span>
            {suspendedIds.size > 0 && (
              <span className="font-mono text-[11px]">
                {en ? `${suspendedIds.size} archived` : `${suspendedIds.size} arşivli`}
              </span>
            )}
          </div>

          {(review || due.length > 0) && (
            <button type="button" className={primary} onClick={() => setReview(review ? null : due)}>
              {review
                ? en
                  ? 'Back to free practice'
                  : 'Serbest çalışmaya dön'
                : (en ? 'Review due positions' : 'Zamanı gelenleri çalış') + ' · ' + due.length}
            </button>
          )}

          {cards.length ? (
            <Round
              key={phase + severity + colorFilter + (focused ? 'coach' : review ? 'due' : 'free') + deckId(cards)}
              record={record}
              onSuspend={suspendCard}
              storage={review ? '' : storage + phase}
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
  const { queue, results, solved, assisted } = state;
  const index = results.length;
  const card = cards[queue[index]];
  const [answer, setAnswer] = useState('');
  const [goodAltSan, setGoodAltSan] = useState('');
  const [promotion, setPromotion] = useState('');
  const [reset, setReset] = useState(0);
  // 3-tier hints: 0 = none, 1 = concept/motif, 2 = moving square, 3 = full arrow
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [replying, setReplying] = useState<{ fen: string; from: Key; to: Key; san: string } | null>(null);
  const [solvedAlt, setSolvedAlt] = useState<{ fen: string; from: Key; to: Key; san: string } | null>(null);
  const [refutationView, setRefutationView] = useState<{ fen: string; lastMove?: [Key, Key]; label: string } | null>(
    null
  );
  const cardStartMsRef = useRef<number>(Date.now());
  const replyTimerRef = useRef<number | null>(null);
  const refutationTimersRef = useRef<number[]>([]);

  const clearTimers = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    for (const id of refutationTimersRef.current) window.clearTimeout(id);
    refutationTimersRef.current = [];
  };

  useEffect(() => {
    if (storage) write(storage, JSON.stringify(state));
  }, [storage, state]);

  useEffect(() => {
    cardStartMsRef.current = Date.now();
  }, [index]);

  useEffect(() => () => clearTimers(), []);

  function go(action: 'next' | 'repeat' | 'restart') {
    if (action === 'next' && card) {
      record(card, solved && !assisted, hintLevel, Date.now() - cardStartMsRef.current);
    }
    clearTimers();
    setReplying(null);
    setSolvedAlt(null);
    setRefutationView(null);
    setState((prev) => (action === 'restart' ? retryRound(cards) : updateRound(prev, action)));
    setHintLevel(0);
    setAnswer('');
    setGoodAltSan('');
    setPromotion('');
    setReset((r) => r + 1);
  }

  function playRefutation() {
    if (!card) return;
    clearTimers();
    try {
      const board = new Chess(card.fenBefore);
      const played = board.move(card.playedSan);
      if (!played) return;
      const steps: Array<{ fen: string; lastMove: [Key, Key]; label: string; isCheck: boolean; move: ReturnType<Chess['move']> }> = [
        {
          fen: board.fen(),
          lastMove: [played.from as Key, played.to as Key],
          label: `${en ? 'Your move:' : 'Hamlen:'} ${played.san}`,
          isCheck: board.isCheck(),
          move: played,
        },
      ];
      for (const uci of (card.refutationPvUci ?? []).slice(0, 4)) {
        if (uci.length < 4) break;
        try {
          const m = board.move({
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            ...(uci[4] ? { promotion: uci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
          });
          if (!m) break;
          steps.push({
            fen: board.fen(),
            lastMove: [m.from as Key, m.to as Key],
            label: `${en ? 'Refutation:' : 'Çürütme:'} ${m.san}`,
            isCheck: board.isCheck(),
            move: m,
          });
        } catch {
          break;
        }
      }
      steps.forEach((step, idx) => {
        const tId = window.setTimeout(() => {
          soundEngine.playForMove(step.move, step.isCheck);
          setRefutationView({ fen: step.fen, lastMove: step.lastMove, label: step.label });
        }, idx * 750);
        refutationTimersRef.current.push(tId);
      });
    } catch {
      // ignore invalid refutation
    }
  }

  if (!card) {
    const first = results.filter((r) => r === 'first').length;
    const counts = [
      first,
      results.filter((r) => r === 'assisted').length,
      results.filter((r) => r === 'skipped').length,
    ];
    return (
      <div className="rounded-xl p-3 bg-zemin space-y-3">
        <h3 className="font-bold" role="status">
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
            <button type="button" className={primary} onClick={() => go('repeat')}>
              {en ? 'Practice missed positions' : 'Zorlandıklarımı çalış'} · {queue.length - first}
            </button>
          )}
          <button type="button" className={btn} onClick={() => go('restart')}>
            {en ? 'Restart all' : 'Tümünü yeniden oyna'}
          </button>
        </div>
      </div>
    );
  }

  const ply = state.step * 2;
  const target = card.line[ply];
  const leadInLastMove: [Key, Key] | undefined =
    ply === 0 && card.prevMoveUci && card.prevMoveUci.length >= 4
      ? [card.prevMoveUci.slice(0, 2) as Key, card.prevMoveUci.slice(2, 4) as Key]
      : undefined;
  const stepLast = solved && solvedAlt ? solvedAlt : replying ? replying : card.line[solved ? ply : ply - 1];
  const boardLastMove: [Key, Key] | undefined = refutationView
    ? refutationView.lastMove
    : stepLast
      ? [stepLast.from as Key, stepLast.to as Key]
      : leadInLastMove;
  const fen = refutationView
    ? refutationView.fen
    : solved && solvedAlt
      ? solvedAlt.fen
      : replying
        ? replying.fen
        : solved
          ? target.after
          : target.before;

  function attempt(uci: string) {
    if (solved || replying || refutationView) return;
    try {
      const board = new Chess(fen);
      if (uci.length === 4 && board.get(uci.slice(0, 2) as Square)?.type === 'p' && /[18]$/.test(uci)) {
        setPromotion(uci);
        setReset((r) => r + 1);
        return;
      }
    } catch {
      setReset((r) => r + 1);
      return;
    }

    const res = evaluateRetryAttempt(
      fen,
      uci,
      target.lan,
      Boolean(card.line[ply + 2]),
      ply === 0 ? { best2Uci: card.best2Uci, best2CpDiff: card.best2CpDiff } : undefined
    );
    setPromotion('');
    if (res.outcome === 'invalid') {
      setReset((r) => r + 1);
      return;
    }
    if (res.outcome === 'good_alt') {
      setGoodAltSan(res.san);
      setAnswer('');
      setReset((r) => r + 1);
      return;
    }
    if (res.outcome === 'wrong') {
      soundEngine.play('wrong');
      setGoodAltSan('');
      setAnswer(res.san);
      setState((prev) => updateRound(prev, 'help'));
      setReset((r) => r + 1);
      return;
    }

    setAnswer('');
    setGoodAltSan('');
    setHintLevel(0);

    if (res.outcome === 'solved') {
      soundEngine.play('solved');
      if (res.alternateMate) {
        setSolvedAlt({ fen: res.fenAfter, from: res.from as Key, to: res.to as Key, san: res.san });
      }
      setState((prev) => updateRound(prev, 'solve'));
      setReset((r) => r + 1);
      return;
    }

    const userBoard = new Chess(fen);
    const playedMove = userBoard.move(uci);
    soundEngine.playForMove(playedMove, userBoard.isCheck());
    setReplying({ fen: res.fenAfter, from: res.from as Key, to: res.to as Key, san: res.san });
    clearTimers();
    const oppReply = card.line[ply + 1];
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      if (oppReply) {
        try {
          const replyBoard = new Chess(oppReply.before);
          const oppMove = replyBoard.move(oppReply.lan);
          soundEngine.playForMove(oppMove, replyBoard.isCheck());
        } catch {
          /* Ignore sound failure if replay metadata differs. */
        }
      }
      setReplying(null);
      setState((prev) => updateRound(prev, 'advance'));
      setReset((r) => r + 1);
    }, 420);
  }

  const side = card.color === 'w' ? 'white' : 'black';
  const hintShapes: DrawShape[] = [];
  if (!solved && !replying && !refutationView) {
    if (hintLevel === 2) {
      hintShapes.push({ orig: target.lan.slice(0, 2) as Key, brush: 'yellow' });
    } else if (hintLevel >= 3) {
      hintShapes.push({
        orig: target.lan.slice(0, 2) as Key,
        dest: target.lan.slice(2, 4) as Key,
        brush: 'green',
      });
    }
  }
  const explanationText = en ? card.textEn || card.textTr : card.textTr || card.textEn;
  const moveNum = Math.max(1, Math.ceil((card.ply || 1) / 2));
  const hasRefutation = Boolean(card.playedSan && ((card.refutationPvUci && card.refutationPvUci.length > 0) || card.refutationSan));

  return (
    <>
      <div className="flex items-center gap-3">
        <strong>
          {index + 1} / {queue.length}
        </strong>
        <progress
          className="flex-1 min-w-0 h-2 accent-ana"
          aria-label={en ? 'Round progress' : 'Tur ilerlemesi'}
          max={queue.length}
          value={index + Number(solved)}
        />
        <span>
          {solved
            ? en
              ? 'Solved'
              : 'Çözüldü'
            : replying
              ? en
                ? 'Opponent replying…'
                : 'Rakip yanıtlıyor…'
              : card.color === 'w'
                ? en
                  ? 'White to move'
                  : 'Beyaz oynar'
                : en
                  ? 'Black to move'
                  : 'Siyah oynar'}
        </span>
      </div>

      {card.line.length > 1 && (
        <div className="flex items-center flex-wrap gap-2 text-xs" role="status">
          <strong className="text-ana">
            {en ? 'Your move' : 'Hamlen'} {state.step + 1} / {Math.ceil(card.line.length / 2)}
          </strong>
          {card.line.slice(0, ply + Number(solved || Boolean(replying))).map((m, i) => (
            <span key={i} className={i % 2 ? 'text-metin-soluk' : 'font-bold'}>
              {m.san}
            </span>
          ))}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4 items-start">
        <div className="max-w-sm w-full mx-auto aspect-square relative">
          <Board
            fill
            fen={fen}
            lastMove={boardLastMove}
            orientation={side}
            resetSignal={reset}
            movableColor={solved || promotion || replying || refutationView ? undefined : side}
            onMove={(from, to) => attempt(from + to)}
            arrows={hintShapes}
          />
          {refutationView && (
            <div className="absolute top-2 left-2 right-2 z-20 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-yuzey/95 border border-tehlike/50 text-xs shadow-md">
              <span className="font-mono font-semibold text-tehlike truncate">{refutationView.label}</span>
              <button
                type="button"
                onClick={() => {
                  clearTimers();
                  setRefutationView(null);
                  setReset((r) => r + 1);
                }}
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin text-[11px] font-semibold shrink-0"
              >
                {en ? 'Back' : 'Konuma dön'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3 min-w-0">
          <div className="space-y-0.5">
            <p className="font-medium">
              {motif(card.motif || 'positional')} · {card.count}{' '}
              {en ? (card.count === 1 ? 'game' : 'games') : 'maç'}
            </p>
            {(card.sourceOpponent || card.ply > 0) && (
              <p className="text-xs text-metin-soluk">
                {card.sourceOpponent
                  ? en
                    ? `vs ${card.sourceOpponent}`
                    : `${card.sourceOpponent} karşısında`
                  : null}
                {card.sourceOpponent ? ' · ' : ''}
                {en ? `Move ${moveNum}` : `${moveNum}. hamle`}
                {card.sourceDate ? ` · ${card.sourceDate.slice(0, 10)}` : ''}
              </p>
            )}
          </div>

          {promotion && (
            <div className="flex flex-wrap gap-1">
              {['q', 'r', 'b', 'n'].map((p, i) => (
                <button type="button" className={btn} key={p} onClick={() => attempt(promotion + p)}>
                  {(en ? 'QRBN' : 'VKFA')[i]}
                </button>
              ))}
              <button type="button" className={btn} onClick={() => setPromotion('')}>
                {en ? 'Cancel' : 'İptal'}
              </button>
            </div>
          )}

          {goodAltSan && !solved && (
            <div role="status" className="rounded-lg bg-ana/10 border border-ana/35 px-2.5 py-2 text-xs text-ana font-semibold">
              {en
                ? `${goodAltSan} is a solid alternative, but there is an even sharper move — try again!`
                : `${goodAltSan} sağlam bir alternatif, ama daha keskin bir yol var — tekrar dene!`}
            </div>
          )}

          <div role="status" className="font-semibold text-ana">
            {solved
              ? solvedAlt
                ? en
                  ? `Alternate checkmate! (${solvedAlt.san})`
                  : `Alternatif mat! (${solvedAlt.san})`
                : en
                  ? 'Correct!'
                  : 'Doğru!'
              : replying
                ? `${replying.san} · ${en ? 'Opponent replying…' : 'Rakip yanıtlıyor…'}`
                : answer
                  ? answer + (en ? ' · Try the engine’s choice.' : ' · Motorun önerisini bulmayı dene.')
                  : null}
          </div>

          {hintLevel >= 1 && !solved && (
            <div className="rounded-lg bg-safran/10 border border-safran/35 px-2.5 py-2 text-xs text-metin space-y-1">
              <div className="font-semibold text-safran">
                {hintLevel === 1
                  ? en
                    ? `Hint 1/3 · Focus: ${motif(card.motif || 'positional')}`
                    : `İpucu 1/3 · Odak: ${motif(card.motif || 'positional')}`
                  : hintLevel === 2
                    ? en
                      ? `Hint 2/3 · Move the piece on ${target.from}`
                      : `İpucu 2/3 · ${target.from} karesindeki taşı oyna`
                    : en
                      ? `Hint 3/3 · Best move: ${target.san}`
                      : `İpucu 3/3 · En iyi hamle: ${target.san}`}
              </div>
              {hintLevel >= 3 && explanationText && <p className="text-metin-soluk leading-relaxed">{explanationText}</p>}
            </div>
          )}

          {solved && explanationText && (
            <p className="text-xs text-metin leading-relaxed bg-zemin border border-cizgi rounded-lg px-2.5 py-2">
              {explanationText}
            </p>
          )}
          {solved && <MoveNote before={target.before} san={solvedAlt?.san ?? target.san} after={fen} />}
          {solved && (
            <p className="text-xs text-metin-soluk">
              {assisted
                ? en
                  ? 'Solved with help or a retry'
                  : 'İpucu veya tekrar ile çözüldü'
                : en
                  ? 'First try'
                  : 'İlk denemede'}
            </p>
          )}
          {(solved || hintLevel >= 3) && (
            <p className="text-xs font-mono">
              {ply === 0 && (
                <>
                  {en ? 'Played' : 'Oynadığın'} <span className="text-tehlike">{card.playedSan}</span> ·{' '}
                </>
              )}
              Stockfish <strong className="text-ana">{target.san}</strong>
            </p>
          )}

          {!solved && !promotion && !replying && !refutationView && (
            <KeyboardMoveInput
              key={index + '-' + ply}
              fen={fen}
              onPlayMove={(from, to, piece) => attempt(from + to + (piece || ''))}
            />
          )}

          <div className="flex flex-wrap gap-2 text-xs">
            {!solved && !promotion && !replying && !refutationView && (
              <button
                type="button"
                className={btn}
                onClick={() => {
                  const next = (Math.min(3, hintLevel + 1) as 0 | 1 | 2 | 3);
                  setHintLevel(next);
                  setState((prev) => updateRound(prev, 'help'));
                }}
              >
                {hintLevel === 0
                  ? en
                    ? 'Hint (1/3)'
                    : 'İpucu (1/3)'
                  : hintLevel === 1
                    ? en
                      ? 'Show piece (2/3)'
                      : 'Taşı göster (2/3)'
                    : hintLevel === 2
                      ? en
                        ? 'Show move (3/3)'
                        : 'Hamleyi göster (3/3)'
                      : en
                        ? 'Full hint shown'
                        : 'İpucu açık'}
              </button>
            )}
            <button type="button" className={solved ? primary : btn} onClick={() => go('next')}>
              {!solved
                ? en
                  ? 'Skip'
                  : 'Geç'
                : index + 1 === queue.length
                  ? en
                    ? 'See results'
                    : 'Sonuçları gör'
                  : en
                    ? 'Next'
                    : 'Sıradaki'}{' '}
              →
            </button>
            {hasRefutation && (solved || hintLevel >= 2 || Boolean(answer)) && (
              <button type="button" className={btn + ' text-tehlike'} onClick={playRefutation}>
                {en ? 'Why did my move lose?' : 'Hatalı hamlem neden kaybetti?'}
              </button>
            )}
            {(solved || hintLevel >= 2) && (
              <button
                type="button"
                className={btn}
                onClick={() =>
                  analyze({
                    fen: target.before,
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
              >
                {card.sourcePgn ? (en ? 'Analyze in game' : 'Maçta incele') : en ? 'Analyze position' : 'Konumu incele'}
              </button>
            )}
            {onPlayFromFen && (
              <button type="button" className={btn} onClick={() => onPlayFromFen(target.before)}>
                {en ? 'Play from here vs Maia' : 'Buradan Maia ile oyna'}
              </button>
            )}
            {card.puzzleTheme && (
              <button type="button" className={btn} onClick={() => train(card.puzzleTheme!)}>
                {en ? 'Similar puzzles' : 'Benzer bulmacalar'}
              </button>
            )}
            <button
              type="button"
              className={btn + ' text-metin-soluk'}
              onClick={() => {
                onSuspend(card);
                go('next');
              }}
              title={en ? 'Archive this card so it stops appearing' : 'Bu kartı arşivle ve tekrar sorma'}
            >
              {en ? 'Archive' : 'Arşivle'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
