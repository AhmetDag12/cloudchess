import { uiText, isEnglish } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  BookOpen,
  CheckCircle2,
  Flame,
  Heart,
  Infinity as InfinityIcon,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  loadStormStats,
  recordStormRun,
  type PuzzleStormStats,
} from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import { fetchStormPuzzle, type PuzzleItem } from '../utils/lichessApi';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { PromotionModal } from './PromotionModal';

interface PuzzleStormViewProps {
  onAnalyzePosition: (fen: string) => void;
  onAddMissedToQueue?: (items: PuzzleItem[]) => number;
  onOpenReview?: () => void;
}

type StormPreset = 'classic3' | 'endurance5' | 'streak';

const PRESETS: Record<
  StormPreset,
  {
    seconds: number | null;
    lives: number;
    labelTr: string;
    labelEn: string;
    descTr: string;
    descEn: string;
  }
> = {
  classic3: {
    seconds: 180,
    lives: 3,
    labelTr: '3 dk Fırtına',
    labelEn: '3m Storm',
    descTr: 'Klasik 3 dakika · 3 can · Seri bonusu (+3/+5/+7 sn)',
    descEn: 'Classic 3 minutes · 3 lives · Combo time bonus (+3/+5/+7s)',
  },
  endurance5: {
    seconds: 300,
    lives: 3,
    labelTr: '5 dk Dayanıklılık',
    labelEn: '5m Endurance',
    descTr: '5 dakikalık uzun tempo · 3 can · Seri bonusu (+3/+5/+7 sn)',
    descEn: '5-minute extended pace · 3 lives · Combo time bonus (+3/+5/+7s)',
  },
  streak: {
    seconds: null,
    lives: 3,
    labelTr: 'Süresiz Seri',
    labelEn: 'Untimed Streak',
    descTr: 'Zaman baskısı yok · 3 can (alıştırma)',
    descEn: 'No clock pressure · 3 lives (practice)',
  },
};

type StormPhase = 'idle' | 'playing' | 'finished';

interface StormHistoryItem {
  puzzle: PuzzleItem;
  solved: boolean;
  fen: string;
}

function formatClockSeconds(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function PuzzleStormView({
  onAnalyzePosition,
  onAddMissedToQueue,
  onOpenReview,
}: PuzzleStormViewProps) {
  const [preset, setPreset] = useState<StormPreset>('classic3');
  const [phase, setPhase] = useState<StormPhase>('idle');
  const [stats, setStats] = useState<PuzzleStormStats>(() => loadStormStats());
  const [isNewRecord, setIsNewRecord] = useState(false);

  const [timeLeft, setTimeLeft] = useState(180);
  const [bonusBadge, setBonusBadge] = useState<number | null>(null);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [history, setHistory] = useState<StormHistoryItem[]>([]);
  const [replayItem, setReplayItem] = useState<{
    puzzle: PuzzleItem;
    fen: string;
    stepIdx: number;
    solved: boolean;
    wrong: boolean;
  } | null>(null);

  const [puzzle, setPuzzle] = useState<PuzzleItem | null>(null);
  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [stepIdx, setStepIdx] = useState(0);
  const [flashTone, setFlashTone] = useState<'none' | 'ok' | 'bad'>('none');
  const [loadingPuzzle, setLoadingPuzzle] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [queuedCount, setQueuedCount] = useState<number | null>(null);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const nextPuzzlePromiseRef = useRef<Promise<PuzzleItem | null> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const deadline = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const bonusTimerRef = useRef<number | null>(null);
  const transitioningRef = useRef(false);
  const recordedRef = useRef(false);
  const scoreRef = useRef(0);
  const maxStreakRef = useRef(0);
  const presetRef = useRef<StormPreset>(preset);

  const setTransitioning = useCallback((val: boolean) => {
    transitioningRef.current = val;
    setIsTransitioning(val);
  }, []);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    maxStreakRef.current = maxStreak;
  }, [maxStreak]);

  useEffect(() => {
    presetRef.current = preset;
  }, [preset]);

  const clearAsyncHandles = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (stepTimerRef.current !== null) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (flashTimerRef.current !== null) {
      clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    if (bonusTimerRef.current !== null) {
      clearTimeout(bonusTimerRef.current);
      bonusTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAsyncHandles();
    };
  }, [clearAsyncHandles]);

  const finishRun = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (stepTimerRef.current !== null) {
      clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    abortRef.current?.abort();
    nextPuzzlePromiseRef.current = null;
    setTransitioning(true);
    setPendingPromo(null);
    setConfirmEnd(false);
    setBonusBadge(null);

    if (!recordedRef.current) {
      recordedRef.current = true;
      if (presetRef.current === 'classic3') {
        const outcome = recordStormRun(scoreRef.current, maxStreakRef.current);
        setStats(outcome.stats);
        setIsNewRecord(outcome.isNewRecord && scoreRef.current > 0);
      } else {
        setIsNewRecord(false);
      }
    }
    setPhase('finished');
  }, [setTransitioning]);

  const triggerFlash = useCallback((tone: 'ok' | 'bad') => {
    if (flashTimerRef.current !== null) clearTimeout(flashTimerRef.current);
    setFlashTone(tone);
    flashTimerRef.current = window.setTimeout(() => setFlashTone('none'), 280);
  }, []);

  const prefetchNext = useCallback((expectedScore: number, signal?: AbortSignal) => {
    nextPuzzlePromiseRef.current = fetchStormPuzzle(expectedScore, seenIdsRef.current, signal)
      .then((item) => {
        if (item) seenIdsRef.current.add(item.id);
        return item;
      })
      .catch(() => null);
  }, []);

  const loadNextPuzzle = useCallback(
    async (targetScore: number) => {
      setTransitioning(true);
      setPendingPromo(null);
      setLoadingPuzzle(true);
      setLoadError(null);

      try {
        const signal = abortRef.current?.signal;
        let item: PuzzleItem | null = null;
        if (nextPuzzlePromiseRef.current) {
          item = await nextPuzzlePromiseRef.current;
          nextPuzzlePromiseRef.current = null;
        }
        if (!item && !signal?.aborted) {
          item = await fetchStormPuzzle(targetScore, seenIdsRef.current, signal);
          if (item) seenIdsRef.current.add(item.id);
        }
        if (signal?.aborted) return;

        if (!item) {
          setLoadError(uiText("Bulmaca yüklenemedi. Tekrar deneyin.", "Could not load puzzle. Try again."));
          setLoadingPuzzle(false);
          setTransitioning(false);
          return;
        }

        setPuzzle(item);
        setFen(item.fen);
        setLastMove(
          item.lastMove.length >= 4
            ? [item.lastMove.slice(0, 2) as Key, item.lastMove.slice(2, 4) as Key]
            : undefined
        );
        setStepIdx(0);
        setLoadingPuzzle(false);
        setTransitioning(false);
        soundEngine.play('move');

        prefetchNext(targetScore + 1, signal);
      } catch {
        if (!abortRef.current?.signal.aborted) {
          setLoadError(uiText("Bulmaca yüklenirken hata oluştu.", "Error loading puzzle."));
          setLoadingPuzzle(false);
          setTransitioning(false);
        }
      }
    },
    [prefetchNext, setTransitioning]
  );

  const startRun = useCallback(() => {
    const cfg = PRESETS[presetRef.current];
    clearAsyncHandles();
    seenIdsRef.current = new Set();
    nextPuzzlePromiseRef.current = null;
    recordedRef.current = false;
    scoreRef.current = 0;
    maxStreakRef.current = 0;
    setTransitioning(true);

    const controller = new AbortController();
    abortRef.current = controller;

    setIsNewRecord(false);
    setTimeLeft(cfg.seconds ?? 0);
    setBonusBadge(null);
    setReplayItem(null);
    setLives(cfg.lives);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setHistory([]);
    setPuzzle(null);
    setFlashTone('none');
    setPendingPromo(null);
    setLoadError(null);
    setConfirmEnd(false);
    setQueuedCount(null);
    setPhase('playing');

    if (cfg.seconds !== null) {
      // Use deadline.current dynamically so combo bonuses extend the clock cleanly.
      deadline.current = performance.now() + cfg.seconds * 1000;
      const tick = () => {
        if (deadline.current === null) return;
        const remaining = deadline.current - performance.now();
        setTimeLeft(Math.max(0, Math.ceil(remaining / 1000)));
        if (remaining <= 0) finishRun();
        else timerRef.current = window.setTimeout(tick, (remaining % 1000) || 1000);
      };
      timerRef.current = window.setTimeout(tick, 1000);
    } else {
      deadline.current = null;
    }

    loadNextPuzzle(0);
  }, [clearAsyncHandles, finishRun, loadNextPuzzle, setTransitioning]);

  useEffect(() => {
    if (phase === 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'BUTTON' ||
          target.tagName === 'A' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        startRun();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, startRun]);

  const playerColor: Color = useMemo(() => {
    if (!puzzle) return 'w';
    return puzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  }, [puzzle]);

  const commitMove = useCallback(
    (from: string, to: string, promotion?: PromotionPiece) => {
      if (phase !== 'playing' || !puzzle || transitioningRef.current || loadingPuzzle) return;
      if (deadline.current !== null && performance.now() >= deadline.current) return finishRun();
      const expected = puzzle.solution[stepIdx];
      if (!expected) return;

      const chess = new Chess(fen);
      let played;
      try {
        played = chess.move({ from, to, ...(promotion ? { promotion } : {}) });
      } catch {
        setResetSig((n) => n + 1);
        return;
      }

      const playedUci = `${from}${to}${promotion || ''}`;
      const isAlternateMate = chess.isCheckmate();
      const isExact =
        playedUci === expected ||
        (expected.length === 4 && playedUci.slice(0, 4) === expected);

      if (isExact || isAlternateMate) {
        const nextFen = chess.fen();
        setFen(nextFen);
        setLastMove([from as Key, to as Key]);

        const nextStep = stepIdx + 1;
        if (isAlternateMate || nextStep >= puzzle.solution.length) {
          setTransitioning(true);
          soundEngine.play('solved');
          triggerFlash('ok');

          const nextScore = score + 1;
          const nextStreak = streak + 1;
          const nextMaxStreak = Math.max(maxStreak, nextStreak);
          scoreRef.current = nextScore;
          maxStreakRef.current = nextMaxStreak;

          // Combo time bonuses on timed modes: +3s @ 5, +5s @ 10, +7s @ 20
          const bonusSec =
            deadline.current !== null
              ? nextStreak === 5
                ? 3
                : nextStreak === 10
                  ? 5
                  : nextStreak === 20
                    ? 7
                    : 0
              : 0;
          if (bonusSec > 0 && deadline.current !== null) {
            deadline.current += bonusSec * 1000;
            setTimeLeft(Math.max(0, Math.ceil((deadline.current - performance.now()) / 1000)));
            setBonusBadge(bonusSec);
            if (bonusTimerRef.current !== null) clearTimeout(bonusTimerRef.current);
            bonusTimerRef.current = window.setTimeout(() => setBonusBadge(null), 1500);
          }

          setScore(nextScore);
          setStreak(nextStreak);
          setMaxStreak(nextMaxStreak);
          setHistory((prev) => [...prev, { puzzle, solved: true, fen: puzzle.fen }]);

          stepTimerRef.current = window.setTimeout(() => {
            if (!abortRef.current?.signal.aborted) {
              loadNextPuzzle(nextScore);
            }
          }, 190);
          return;
        }

        soundEngine.play('correct');
        setTransitioning(true);
        const replyUci = puzzle.solution[nextStep];
        stepTimerRef.current = window.setTimeout(() => {
          if (abortRef.current?.signal.aborted) return;
          try {
            const c2 = new Chess(nextFen);
            const rFrom = replyUci.slice(0, 2);
            const rTo = replyUci.slice(2, 4);
            const rPromo = replyUci[4] as PromotionPiece | undefined;
            const rm = c2.move({
              from: rFrom,
              to: rTo,
              ...(rPromo ? { promotion: rPromo } : {}),
            });
            setFen(c2.fen());
            setLastMove([rFrom as Key, rTo as Key]);
            soundEngine.playForMove(rm, c2.isCheck());
            setStepIdx(nextStep + 1);
            setTransitioning(false);
          } catch {
            loadNextPuzzle(scoreRef.current);
          }
        }, 180);
      } else {
        setTransitioning(true);
        soundEngine.play('wrong');
        triggerFlash('bad');

        const nextLives = lives - 1;
        setLives(nextLives);
        setStreak(0);
        setHistory((prev) => [...prev, { puzzle, solved: false, fen: puzzle.fen }]);
        setResetSig((n) => n + 1);

        if (nextLives <= 0) {
          stepTimerRef.current = window.setTimeout(() => {
            finishRun();
          }, 260);
        } else {
          stepTimerRef.current = window.setTimeout(() => {
            if (!abortRef.current?.signal.aborted) {
              loadNextPuzzle(scoreRef.current);
            }
          }, 260);
        }
      }
    },
    [phase, puzzle, loadingPuzzle, stepIdx, fen, score, streak, maxStreak, lives, triggerFlash, loadNextPuzzle, finishRun, setTransitioning]
  );

  const handleBoardMove = useCallback(
    (from: string, to: string) => {
      if (isLegalPromotion(fen, from, to)) {
        setPendingPromo({ from, to });
        return;
      }
      commitMove(from, to);
    },
    [fen, commitMove]
  );

  const activeCfg = PRESETS[preset];

  if (phase === 'idle') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="storm-start kart p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <img src="/art/modes/mode_storm.webp" alt="" width="155" height="100" />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-safran/15 border border-safran/35 text-safran text-[11px] font-bold">
                <Zap className="w-3.5 h-3.5" /> {isEnglish() ? activeCfg.labelEn : activeCfg.labelTr}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-metin pt-1">
                {uiText("Bulmaca Fırtınası", "Puzzle Storm")}
              </h2>
              <p className="text-xs sm:text-sm text-metin-soluk">
                {isEnglish() ? activeCfg.descEn : activeCfg.descTr}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={uiText('Fırtına modu', 'Storm preset')}>
            {(['classic3', 'endurance5', 'streak'] as const).map((id) => {
              const cfg = PRESETS[id];
              const active = preset === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreset(id)}
                  className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-safran/15 border-safran text-safran'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                >
                  {isEnglish() ? cfg.labelEn : cfg.labelTr}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-safran" /> {uiText("Rekor (3 dk)", "High score (3m)")}
              </div>
              <div className="font-mono text-xl font-extrabold text-ana mt-1 tabular">
                {stats.bestScore}
              </div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk flex items-center justify-center gap-1">
                <Flame className="w-3.5 h-3.5 text-ana" /> {uiText("En İyi Seri", "Best streak")}
              </div>
              <div className="font-mono text-xl font-extrabold text-metin mt-1 tabular">
                {stats.bestStreak}
              </div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk">{uiText("Toplam Koşu", "Total runs")}</div>
              <div className="font-mono text-xl font-extrabold text-metin mt-1 tabular">
                {stats.runs}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={startRun}
            className="w-full btn-tok btn-tok-ana flex items-center justify-center gap-2 text-sm py-3"
          >
            <Play className="w-4 h-4 fill-current" /> {uiText("Fırtınayı Başlat", "Start Storm")}
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'finished') {
    const solvedCount = history.filter((h) => h.solved).length;
    const missedItems = history.filter((h) => !h.solved);
    const failedCount = missedItems.length;
    return (
      <div className="max-w-2xl mx-auto">
        <div className="kart p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-metin flex items-center gap-2">
                <Zap className="w-5 h-5 text-safran" /> {uiText("Fırtına Tamamlandı", "Storm complete")}
              </h2>
              <p className="text-xs text-metin-soluk mt-0.5">
                {isEnglish() ? activeCfg.labelEn : activeCfg.labelTr} ·{' '}
                {lives <= 0
                  ? uiText("3 canın tükendi.", "You used all three lives.")
                  : activeCfg.seconds === null
                    ? uiText("Koşu sonlandırıldı.", "Run ended.")
                    : uiText("Süre doldu.", "Time’s up.")}
              </p>
            </div>
            {isNewRecord && (
              <span className="px-2.5 py-1 rounded-full bg-safran text-safran-ustu text-xs font-extrabold">
                {uiText("Yeni Rekor!", "New record!")}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk">{uiText("Skor", "Score")}</div>
              <div className="font-mono text-2xl font-extrabold text-ana tabular">{score}</div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk">{uiText("Rekor (3 dk)", "Record (3m)")}</div>
              <div className="font-mono text-2xl font-extrabold text-safran tabular">
                {stats.bestScore}
              </div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk">{uiText("En İyi Seri", "Best streak")}</div>
              <div className="font-mono text-2xl font-extrabold text-metin tabular">
                {maxStreak}
              </div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3 text-center">
              <div className="text-[11px] text-metin-soluk">{uiText("Doğru / Hata", "Correct / Wrong")}</div>
              <div className="font-mono text-lg font-extrabold text-metin tabular mt-1">
                <span className="text-ana">{solvedCount}</span> /{' '}
                <span className="text-tehlike">{failedCount}</span>
              </div>
            </div>
          </div>

          {failedCount > 0 && onAddMissedToQueue && (
            <div className="rounded-xl bg-zemin border border-cizgi p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              {queuedCount !== null ? (
                <>
                  <span className="text-ana font-semibold">
                    {isEnglish()
                      ? `${queuedCount > 0 ? `${queuedCount} missed puzzle(s)` : 'Missed puzzles'} saved to your Review Queue.`
                      : `${queuedCount > 0 ? `${queuedCount} hatalı bulmaca` : 'Hatalı bulmacalar'} tekrar listene eklendi.`}
                  </span>
                  {onOpenReview && (
                    <button
                      type="button"
                      onClick={onOpenReview}
                      className="px-3 py-1.5 rounded-lg bg-ana text-ana-ustu font-semibold"
                    >
                      {uiText('Tekrar listesine git', 'Open review list')}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <span className="text-metin-soluk">
                    {isEnglish()
                      ? `Save the ${failedCount} missed puzzle(s) to drill later in Tactics.`
                      : `Kaçırdığın ${failedCount} bulmacayı daha sonra Taktik sekmesinde tekrar çöz.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const added = onAddMissedToQueue(missedItems.map((m) => m.puzzle));
                      setQueuedCount(added);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-yuzey border border-ana/50 text-ana hover:bg-ana/10 font-semibold"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {uiText('Tekrar listesine ekle', 'Add missed to Review Queue')}
                  </button>
                </>
              )}
            </div>
          )}

          {history.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-metin-soluk">
                {uiText("Bulmaca Geçmişi (Hatalıları burada tekrar dene, diğerlerini analiz et)", "Puzzle history (retry missed inline, tap solved to analyze)")}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                {history.map((item, idx) => (
                  <button
                    key={`${item.puzzle.id}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (!item.solved) {
                        setReplayItem({
                          puzzle: item.puzzle,
                          fen: item.puzzle.fen,
                          stepIdx: 0,
                          solved: false,
                          wrong: false,
                        });
                      } else {
                        onAnalyzePosition(item.fen);
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold transition-colors ${
                      item.solved
                        ? 'bg-ana/15 border-ana/40 text-ana hover:bg-ana/25'
                        : 'bg-tehlike/15 border-tehlike/40 text-tehlike hover:bg-tehlike/25'
                    }`}
                    title={(isEnglish() ? `#${idx + 1} • Rating ${item.puzzle.rating}` : `#${idx + 1} • ELO ${item.puzzle.rating}`)}
                  >
                    {item.solved ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{item.puzzle.rating}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {replayItem && (
            <div className="rounded-xl bg-zemin border border-cizgi p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <strong className="text-metin">
                  {uiText('Kaçırılan bulmacayı dene', 'Retry missed puzzle')} · ELO {replayItem.puzzle.rating}
                </strong>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAnalyzePosition(replayItem.puzzle.fen)}
                    className="text-ana font-semibold hover:underline"
                  >
                    {uiText('Analizde aç', 'Analyze')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplayItem(null)}
                    className="text-metin-soluk hover:text-metin"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[240px_1fr] gap-3 items-center">
                <div className="w-full max-w-[240px] aspect-square mx-auto">
                  <Board
                    fill
                    fen={replayItem.fen}
                    orientation={replayItem.puzzle.fen.split(' ')[1] === 'b' ? 'black' : 'white'}
                    movableColor={
                      replayItem.solved
                        ? undefined
                        : replayItem.puzzle.fen.split(' ')[1] === 'b'
                          ? 'black'
                          : 'white'
                    }
                    onMove={(from, to) => {
                      if (replayItem.solved) return;
                      const expected = replayItem.puzzle.solution[replayItem.stepIdx];
                      if (!expected) return;
                      try {
                        const c = new Chess(replayItem.fen);
                        const promo = expected[4] as PromotionPiece | undefined;
                        c.move({ from, to, ...(promo ? { promotion: promo } : {}) });
                        const uci = `${from}${to}${promo ?? ''}`;
                        if (uci === expected || uci.slice(0, 4) === expected.slice(0, 4) || c.isCheckmate()) {
                          const nextIdx = replayItem.stepIdx + 1;
                          if (c.isCheckmate() || nextIdx >= replayItem.puzzle.solution.length) {
                            soundEngine.play('solved');
                            setReplayItem({ ...replayItem, fen: c.fen(), stepIdx: nextIdx, solved: true, wrong: false });
                          } else {
                            const repUci = replayItem.puzzle.solution[nextIdx];
                            c.move({
                              from: repUci.slice(0, 2),
                              to: repUci.slice(2, 4),
                              ...(repUci[4] ? { promotion: repUci[4] as PromotionPiece } : {}),
                            });
                            soundEngine.play('correct');
                            setReplayItem({ ...replayItem, fen: c.fen(), stepIdx: nextIdx + 1, wrong: false });
                          }
                        } else {
                          soundEngine.play('wrong');
                          setReplayItem({ ...replayItem, wrong: true });
                        }
                      } catch {
                        // ignore
                      }
                    }}
                  />
                </div>
                <div className="space-y-2 text-xs">
                  {replayItem.solved ? (
                    <p className="text-ana font-bold">{uiText('Çözüldü! Harika.', 'Solved! Nicely done.')}</p>
                  ) : replayItem.wrong ? (
                    <p className="text-tehlike font-medium">{uiText('Tekrar dene veya çözümü gör.', 'Try again or reveal solution.')}</p>
                  ) : (
                    <p className="text-metin-soluk">
                      {replayItem.puzzle.fen.split(' ')[1] === 'b'
                        ? uiText('Siyah oynar — doğru hamleyi bul.', 'Black to move — find the best move.')
                        : uiText('Beyaz oynar — doğru hamleyi bul.', 'White to move — find the best move.')}
                    </p>
                  )}
                  <div className="font-mono text-[11px] text-metin-soluk">
                    {replayItem.solved
                      ? `${uiText('Çözüm', 'Solution')}: ${replayItem.puzzle.solution.join(' ')}`
                      : null}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPhase('idle')}
              className="px-4 py-3 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin"
            >
              {uiText('Mod değiştir', 'Change mode')}
            </button>
            <button
              type="button"
              onClick={startRun}
              className="flex-1 btn-tok btn-tok-ana flex items-center justify-center gap-2 text-sm py-3"
            >
              <RotateCcw className="w-4 h-4" /> {uiText("Tekrar Oyna", "Play again")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
      <BoardStage
        compact
        statusBar={
          <div
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl bg-yuzey border text-xs transition-colors ${
              flashTone === 'ok'
                ? 'border-ana bg-ana/10'
                : flashTone === 'bad'
                  ? 'border-tehlike bg-tehlike/10'
                  : 'border-cizgi'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`w-3.5 h-3.5 rounded-sm border ${
                  playerColor === 'w'
                    ? 'bg-[#f1efe9] border-cizgi'
                    : 'bg-[#262421] border-metin-soluk'
                }`}
              />
              <span role="status" aria-live="polite" className="font-semibold text-metin">
                {loadingPuzzle
                  ? uiText("Sonraki bulmaca hazırlanıyor...", "Preparing next puzzle…")
                  : playerColor === 'w'
                    ? uiText("Beyaz oynar", "White to move")
                    : uiText("Siyah oynar", "Black to move")}
              </span>
            </div>
            {puzzle && (
              <span className="font-mono text-[11px] font-bold text-ana tabular">
                ELO {puzzle.rating}
              </span>
            )}
          </div>
        }
        board={
          <Board
            fill
            fen={fen}
            orientation={playerColor === 'w' ? 'white' : 'black'}
            movableColor={
              !loadingPuzzle && !isTransitioning
                ? playerColor === 'w'
                  ? 'white'
                  : 'black'
                : undefined
            }
            lastMove={lastMove}
            resetSignal={resetSig}
            onMove={handleBoardMove}
          />
        }
        overlay={
          pendingPromo ? (
            <PromotionModal
              color={playerColor}
              onSelect={(piece) => {
                const p = pendingPromo;
                setPendingPromo(null);
                commitMove(p.from, p.to, piece);
              }}
              onCancel={() => {
                setPendingPromo(null);
                setResetSig((n) => n + 1);
              }}
            />
          ) : undefined
        }
      />

      <div className="space-y-3">
        <div className="kart p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            {activeCfg.seconds !== null ? (
              <div className="flex items-center gap-2">
                <div
                  className={`inline-flex items-center gap-1.5 font-mono text-2xl font-extrabold tabular ${
                    timeLeft <= 20 ? 'text-tehlike' : 'text-metin'
                  }`}
                >
                  <Timer className="w-5 h-5 text-safran" />
                  {formatClockSeconds(timeLeft)}
                </div>
                {bonusBadge !== null && (
                  <span className="px-2 py-0.5 rounded-full bg-ana/20 border border-ana/50 text-ana font-mono text-xs font-extrabold">
                    +{bonusBadge}s
                  </span>
                )}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-safran">
                <InfinityIcon className="w-5 h-5" />
                {uiText('Süresiz Seri', 'Untimed Streak')}
              </div>
            )}

            <div className="flex items-center gap-1" aria-label={(isEnglish() ? `Lives left ${lives}` : `Kalan can: ${lives}`)}>
              {Array.from({ length: activeCfg.lives }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-5 h-5 ${
                    idx < lives ? 'text-tehlike fill-current' : 'text-metin-soluk/30'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-zemin border border-cizgi p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Skor", "Score")}</div>
              <div className="font-mono text-lg font-extrabold text-ana tabular">{score}</div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Seri", "Streak")}</div>
              <div className="font-mono text-lg font-extrabold text-safran tabular flex items-center justify-center gap-1">
                <Flame className="w-4 h-4" />
                {streak}
              </div>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Rekor", "Record")}</div>
              <div className="font-mono text-lg font-extrabold text-metin tabular">
                {preset === 'classic3' ? Math.max(stats.bestScore, score) : stats.bestScore}
              </div>
            </div>
          </div>

          {!loadingPuzzle && !isTransitioning && !pendingPromo && puzzle && (
            <KeyboardMoveInput
              key={`${puzzle.id}-${fen}`}
              fen={fen}
              onPlayMove={(from, to, promo) => commitMove(from, to, promo)}
            />
          )}

          {loadError && (
            <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => loadNextPuzzle(score)}
                className="px-2 py-1 rounded-lg bg-tehlike text-tehlike-ustu font-semibold"
              >
                {uiText("Tekrar", "Retry")}
              </button>
            </div>
          )}

          {history.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-metin-soluk">{uiText("Son Bulmacalar", "Recent puzzles")}</div>
              <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                {history.slice(-18).map((item, idx) => (
                  <span
                    key={`${item.puzzle.id}-${idx}`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
                      item.solved
                        ? 'bg-ana/15 text-ana'
                        : 'bg-tehlike/15 text-tehlike'
                    }`}
                  >
                    {item.solved ? '✓' : '✗'} {item.puzzle.rating}
                  </span>
                ))}
              </div>
            </div>
          )}

          {confirmEnd ? (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-tehlike/10 border border-tehlike/40 text-xs">
              <span className="flex-1 text-metin font-medium">
                {uiText('Aktif koşuyu bitir?', 'End active run?')}
              </span>
              <button
                type="button"
                onClick={finishRun}
                className="px-2.5 py-1 rounded-lg bg-tehlike text-tehlike-ustu font-bold"
              >
                {uiText('Bitir', 'End')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmEnd(false)}
                className="px-2.5 py-1 rounded-lg bg-yuzey border border-cizgi text-metin-soluk font-semibold"
              >
                {uiText('Devam', 'Keep going')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => (score > 0 || history.length > 0 ? setConfirmEnd(true) : finishRun())}
              className="w-full py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-tehlike/50 text-xs font-semibold text-metin-soluk hover:text-tehlike transition-colors"
            >
              {uiText("Koşuyu Bitir", "End run")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

