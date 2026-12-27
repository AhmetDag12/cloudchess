import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Rating } from 'ts-fsrs';
import { savePositionReview, type RepertoireEntry } from '../storage/idb';
import { StockfishClient } from '../engine/stockfish';
import {
  advanceQueue,
  isNewRepertoireCard,
  strongAlternative,
  attemptGrade,
  schedulePosition,
  type OpeningReviewMode,
} from '../utils/openingReview';

export interface OpeningReviewRecap {
  total: number;
  clean: number;
  again: number;
}

export function useOpeningReview(active: boolean, reload: () => Promise<void>) {
  const [queue, setQueue] = useState<RepertoireEntry[][]>([]);
  const [mode, setMode] = useState<OpeningReviewMode>('due');
  const [frame, setFrame] = useState(0);
  // 0 = none, 1 = idea/piece hint, 2 = origin square, 3 = full arrow + SAN
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [learningNew, setLearningNew] = useState(false);
  const [result, setResult] = useState<{
    entries: RepertoireEntry[];
    played?: RepertoireEntry;
    grade: ReturnType<typeof attemptGrade>;
  }>();
  const [status, setStatus] = useState<'checking' | 'ready' | 'saving' | 'saved' | 'error'>('ready');
  const [reset, setReset] = useState(0);
  const [alternativeSan, setAlternativeSan] = useState<string | null>(null);
  const [recap, setRecap] = useState<OpeningReviewRecap | null>(null);
  const sessionStats = useRef<OpeningReviewRecap>({ total: 0, clean: 0, again: 0 });
  const learnedIdsRef = useRef<Set<string>>(new Set());
  const engine = useRef<StockfishClient | null>(null);
  const cancel = useRef<AbortController | null>(null);
  useEffect(() => () => {
    cancel.current?.abort();
    engine.current?.terminate();
    engine.current = null;
  }, [active]);
  const startTime = useRef(0);
  const group = queue[0];
  const card = group?.[0];
  const intro = card?.leadIn?.[frame];
  const ready = !!card && !intro && !learningNew && status === 'ready';

  useEffect(() => {
    if (intro) {
      const timer = window.setTimeout(() => setFrame(f => f + 1), 380);
      return () => window.clearTimeout(timer);
    }
    if (!learningNew) {
      startTime.current = performance.now();
    }
  }, [intro, queue, frame, learningNew]);

  function start(
    cards: RepertoireEntry[][],
    preserveStats = false,
    nextMode?: OpeningReviewMode,
    enableLearnNew = true
  ) {
    cancel.current?.abort();
    if (nextMode) setMode(nextMode);
    if (!preserveStats) {
      sessionStats.current = { total: 0, clean: 0, again: 0 };
      learnedIdsRef.current = new Set();
      setRecap(null);
    }
    const first = cards[0]?.[0];
    const shouldLearn =
      enableLearnNew &&
      Boolean(first) &&
      isNewRepertoireCard(first) &&
      !learnedIdsRef.current.has(first.normFenBefore);
    setQueue(cards);
    setResult(undefined);
    setFrame(0);
    setStatus('ready');
    setHintLevel(0);
    setLearningNew(shouldLearn);
    setAlternativeSan(null);
    setReset(n => n + 1);
  }

  function acknowledgeLearn() {
    if (card) learnedIdsRef.current.add(card.normFenBefore);
    setLearningNew(false);
    startTime.current = performance.now();
    setReset(n => n + 1);
  }

  async function save(entries: RepertoireEntry[]) {
    if (mode === 'cram') {
      // Cram drills never mutate FSRS stability or due dates.
      setStatus('saved');
      return;
    }
    setStatus('saving');
    try {
      await savePositionReview(entries);
      await reload();
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  async function play(from: string, to: string, promotion?: string) {
    if (!ready) return;
    setReset(n => n + 1);
    let uci: string;
    let playedSan: string;
    try {
      const m = new Chess(card.fenBefore).move({ from, to, promotion });
      uci = m.lan;
      playedSan = m.san;
    } catch {
      return;
    }
    const played = group.find(e => e.uci === uci);
    const elapsed = performance.now() - startTime.current;
    setAlternativeSan(null);
    if (!played) {
      setStatus('checking');
      const controller = new AbortController();
      cancel.current = controller;
      const deadline = new AbortController();
      const stop = () => deadline.abort();
      controller.signal.addEventListener('abort', stop, { once: true });
      const timer = window.setTimeout(stop, 5000);
      const signal = deadline.signal;
      engine.current ??= new StockfishClient();
      try {
        const ev = await engine.current.evaluateFenMultiPv(card.fenBefore, { depth: 10, multiPv: 3, signal });
        if (controller.signal.aborted) return;
        if (ev.depth >= 10 && strongAlternative(ev.lines ?? [], uci)) {
          setAlternativeSan(playedSan);
          setStatus('ready');
          startTime.current = performance.now();
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
        // Keep practice available without an engine.
      } finally {
        window.clearTimeout(timer);
        controller.signal.removeEventListener('abort', stop);
      }
    }
    const grade = attemptGrade(!!played, hintLevel >= 2, elapsed);
    const entries = mode === 'cram' ? group : schedulePosition(group, grade);
    setResult({ entries, played, grade });
    void save(entries);
    return !!played;
  }

  function overrideGrade(grade: ReturnType<typeof attemptGrade>) {
    if (!group || !result || status === 'saving') return;
    if (grade === result.grade) return;
    const entries = mode === 'cram' ? group : schedulePosition(group, grade);
    setResult({ ...result, entries, grade });
    void save(entries);
  }

  function next() {
    if (status !== 'saved' || !result) return;
    sessionStats.current.total += 1;
    if (result.grade === Rating.Again) {
      sessionStats.current.again += 1;
    } else if (result.played && hintLevel === 0) {
      sessionStats.current.clean += 1;
    }
    const nextQueue = advanceQueue(queue, result.grade === Rating.Again ? result.entries : undefined);
    if (nextQueue.length === 0) {
      setRecap({ ...sessionStats.current });
    }
    start(nextQueue, true);
  }

  function showHint() {
    setHintLevel((lvl) => (lvl < 3 ? ((lvl + 1) as 0 | 1 | 2 | 3) : 3));
  }

  return {
    mode,
    alternative: Boolean(alternativeSan),
    alternativeSan,
    card,
    group,
    intro,
    ready,
    learningNew,
    acknowledgeLearn,
    hint: hintLevel >= 3,
    hintLevel,
    result,
    status,
    reset,
    recap,
    play,
    start,
    next,
    overrideGrade,
    clearRecap: () => setRecap(null),
    count: queue.length,
    showHint,
    retrySave: () => result && save(result.entries),
  };
}
