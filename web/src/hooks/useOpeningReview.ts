import { useEffect, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import { Rating } from 'ts-fsrs';
import { savePositionReview, type RepertoireEntry } from '../storage/idb';
import { StockfishClient } from '../engine/stockfish';
import {
  advanceQueue,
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
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<{
    entries: RepertoireEntry[];
    played?: RepertoireEntry;
    grade: ReturnType<typeof attemptGrade>;
  }>();
  const [status, setStatus] = useState<'checking' | 'ready' | 'saving' | 'saved' | 'error'>('ready');
  const [reset, setReset] = useState(0);
  const [alternative, setAlternative] = useState(false);
  const [recap, setRecap] = useState<OpeningReviewRecap | null>(null);
  const sessionStats = useRef<OpeningReviewRecap>({ total: 0, clean: 0, again: 0 });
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
  const ready = !!card && !intro && status === 'ready';

  useEffect(() => {
    if (intro) {
      const timer = window.setTimeout(() => setFrame(f => f + 1), 380);
      return () => window.clearTimeout(timer);
    }
    startTime.current = performance.now();
  }, [intro, queue, frame]);

  function start(cards: RepertoireEntry[][], preserveStats = false, nextMode?: OpeningReviewMode) {
    cancel.current?.abort();
    if (nextMode) setMode(nextMode);
    if (!preserveStats) {
      sessionStats.current = { total: 0, clean: 0, again: 0 };
      setRecap(null);
    }
    setQueue(cards);
    setResult(undefined);
    setFrame(0);
    setStatus('ready');
    setHint(false);
    setAlternative(false);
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
    let uci;
    try {
      uci = new Chess(card.fenBefore).move({ from, to, promotion }).lan;
    } catch {
      return;
    }
    const played = group.find(e => e.uci === uci);
    const elapsed = performance.now() - startTime.current;
    setAlternative(false);
    if (!played) {
      setStatus('checking');
      const controller = new AbortController();
      cancel.current = controller;
      const deadline = new AbortController();
      const stop = () => deadline.abort();
      controller.signal.addEventListener('abort',stop,{once:true});
      const timer = window.setTimeout(stop,5000);
      const signal = deadline.signal;
      engine.current ??= new StockfishClient();
      try {
        const ev = await engine.current.evaluateFenMultiPv(card.fenBefore, { depth: 10, multiPv: 3, signal });
        if (controller.signal.aborted) return;
        if (ev.depth >= 10 && strongAlternative(ev.lines ?? [], uci)) {
          setAlternative(true);
          setStatus('ready');
          startTime.current = performance.now();
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
        // Keep practice available without an engine.
      } finally {
        window.clearTimeout(timer);
        controller.signal.removeEventListener('abort',stop);
      }
    }
    const grade = attemptGrade(!!played, hint, elapsed);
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
    } else if (result.played && !hint) {
      sessionStats.current.clean += 1;
    }
    const nextQueue = advanceQueue(queue, result.grade === Rating.Again ? result.entries : undefined);
    if (nextQueue.length === 0) {
      setRecap({ ...sessionStats.current });
    }
    start(nextQueue, true);
  }

  return { mode, alternative, card, group, intro, ready, hint, result, status, reset, recap, play, start, next,
    overrideGrade, clearRecap: () => setRecap(null),
    count: queue.length, showHint: () => setHint(true),
    retrySave: () => result && save(result.entries) };
}
