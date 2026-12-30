import { PageHeader } from './ui/PageHeader';
import { StudyArt } from './StudyArt';
import { adaptiveTarget, readAttempts, recordAttempt } from '../utils/adaptivePuzzles';
import {
  readPuzzleQueue, updatePuzzleQueue, schedulePuzzle, schedulePuzzleBatch, duePuzzles, PUZZLE_REVIEW_LIMIT,
  type ReviewPuzzleItem,
} from '../utils/puzzleReview';
import { pathTopics } from '../data/learningPath';
import { uiText, isEnglish, percent } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  Flame,
  Lightbulb,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Settings,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  loadPuzzleStats,
  recordPuzzleOutcome,
  todayIsoDate,
  type PuzzleStats,
} from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import {
  fetchDailyPuzzle,
  fetchNextPuzzle,
  fetchPuzzleExample,
  loadPuzzleIndex,
  PUZZLE_FILTER_THEMES,
  puzzleThemeParts,
  themeLabelTr,
  type PuzzleDifficulty,
  type PuzzleItem,
} from '../utils/lichessApi';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { PromotionModal } from './PromotionModal';
import { PuzzleStormView } from './PuzzleStormView';
import { explainPuzzleSolution } from '../utils/puzzleTeaching';
import { explainMiddlegamePly, middlegameExamples, middlegamePrompts } from '../utils/middlegamePuzzles';

const middleGroup = {
  get label() { return uiText('Oyun ortası', 'Middlegame'); },
  themes: ['middlegame', ...Object.keys(middlegamePrompts).map(id => 'middlegame-' + id)],
};
const themeGroups = [
  { get label() { return uiText("Karışık", "Mixed"); }, themes: ['mix'] },
  middleGroup,
  { get label() { return uiText("Mat", "Mate"); }, themes: ['mate', 'mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'smotheredMate'] },
  { get label() { return uiText("Taktik", "Tactics"); }, themes: ['fork', 'pin', 'skewer', 'hangingPiece', 'trappedPiece', 'sacrifice', 'discoveredAttack'] },
  { get label() { return uiText('Plan ve savunma','Plans and defense'); }, themes: pathTopics.slice(5,10).map(t=>t[0]) },
  { get label() { return uiText("Oyunsonu", "Endgame"); }, themes: ['endgame', 'promotion'] },
];

type TrainingDifficulty = PuzzleDifficulty | 'auto';

interface PuzzleViewProps {
  owner: string;
  mode: 'daily' | 'training' | 'storm';
  onModeChange: (mode: 'daily' | 'training' | 'storm') => void;
  initialTheme?: string;
  planDate?: string;
  onBack: () => void;
  onOpenSettings: () => void;
  onAnalyzePosition: (fen: string) => void;
  onPuzzleSolved?: (themes: string[], planDate?: string) => void;
}

type SolveStatus = 'loading' | 'intro' | 'playing' | 'wrong' | 'solved' | 'revealed';

const PAGE_SIZE = 8;

function shortReviewDate(date: number, en: boolean) {
  return new Date(date).toLocaleString(en ? 'en' : 'tr', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function ReviewDrawer({ queue, now, onReplay, onRemove }: {
  queue: ReviewPuzzleItem[];
  now: number;
  onReplay: (card: ReviewPuzzleItem) => void;
  onRemove: (card: ReviewPuzzleItem) => void;
}) {
  const en = isEnglish();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(0);
  const rows = useMemo(() => {
    const locale = en ? 'en' : 'tr';
    const query = search.trim().toLocaleLowerCase(locale);
    return queue.filter(card => {
      if (filter === 'due' && (card.fsrs?.due ?? 0) > now) return false;
      if (filter === 'repeated' && (card.missCount ?? 1) < 2) return false;
      return !query || card.id.toLowerCase().includes(search.trim().toLowerCase()) ||
        String(card.rating).includes(query) ||
        card.themes.some(theme => String(themeLabelTr(theme)).toLocaleLowerCase(locale).includes(query));
    }).sort((a, b) => (a.fsrs?.due ?? 0) - (b.fsrs?.due ?? 0));
  }, [queue, now, en, search, filter]);
  // The last page can shrink when an item is removed or rescheduled.
  const pages = Math.ceil(rows.length / PAGE_SIZE);
  const current = Math.min(page, Math.max(0, pages - 1));
  const start = current * PAGE_SIZE;
  const placeholder = uiText('Tema, puan veya bulmaca kodu ara', 'Search by theme, rating or puzzle ID');
  return (
    <div className="space-y-2 pt-2 border-t border-cizgi text-xs">
      <input type="search" value={search} placeholder={placeholder} aria-label={placeholder}
        className="w-full min-w-0 min-h-10 px-2 rounded-lg bg-zemin border border-cizgi"
        onChange={e => { setSearch(e.target.value); setPage(0); }} />
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <select className="bg-zemin min-h-10 rounded-lg border border-cizgi px-2 max-w-full"
          aria-label={uiText('Tekrar listesini süz', 'Filter review list')}
          value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }}>
          <option value="all">{uiText('Tümü', 'All')}</option>
          <option value="due">{uiText('Zamanı gelenler', 'Due now')}</option>
          <option value="repeated">{uiText('Birden fazla hata', 'Missed more than once')}</option>
        </select>
        <span className="text-metin-soluk tabular-nums" role="status">
          {rows.length ? `${start + 1}–${Math.min(start + PAGE_SIZE, rows.length)} / ${rows.length}`
            : uiText('Eşleşen bulmaca yok.', 'No matching puzzles.')}
        </span>
      </div>
      {pages > 1 && (
        <div className="flex justify-between items-center gap-1">
          <button type="button" className="btn btn-ikincil" disabled={!current}
            onClick={() => setPage(current - 1)}>{uiText('Önceki sayfa', 'Previous page')}</button>
          <button type="button" className="btn btn-ikincil" disabled={current === pages - 1}
            onClick={() => setPage(current + 1)}>{uiText('Sonraki sayfa', 'Next page')}</button>
        </div>
      )}
      {rows.slice(start, start + PAGE_SIZE).map(card => (
        <div key={card.id} className="flex items-center gap-2 pl-2 rounded-lg bg-zemin border border-cizgi">
          <button type="button" onClick={() => onReplay(card)}
            className="flex-1 min-w-0 text-left py-2 space-y-1 hover:underline">
            <span className="flex items-center gap-2">
              <span className="font-mono font-bold shrink-0">Elo {card.rating}</span>
              <span className="truncate">{card.themes.slice(0, 2).map(themeLabelTr).join(' · ')}</span>
              {(card.missCount ?? 1) > 1 && <span className="font-bold text-[var(--ink-red)]">×{card.missCount}</span>}
            </span>
            <span className="flex gap-2 items-center text-metin-soluk">
              <span className="truncate font-mono">#{card.id}</span>
              <span className="shrink-0">{!card.fsrs || card.fsrs.due <= now
                ? uiText('Şimdi', 'Due now') : shortReviewDate(card.fsrs.due, en)}</span>
            </span>
          </button>
          <button type="button" onClick={() => onRemove(card)}
            className="text-metin-soluk hover:text-[var(--ink-red)] shrink-0 w-10 h-10"
            aria-label={uiText('Listeden kaldır', 'Remove from queue') + ' · ' + card.id}>
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

export function PuzzleView({
  owner,
  mode,
  onModeChange: setMode,
  initialTheme,
  planDate,
  onBack,
  onOpenSettings,
  onAnalyzePosition,
  onPuzzleSolved,
}: PuzzleViewProps) {
  const [theme, setTheme] = useState<string>(initialTheme || 'mix');
  const activePlanDate = mode === 'training' && theme === initialTheme ? planDate : undefined;
  const en = isEnglish();
  const topic = pathTopics.find(row => row[0] === theme);
  const [completed,setCompleted] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem('cc_learning_path') || '[]');
      return pathTopics.map(t=>t[0]).filter(id=>Array.isArray(ids) && ids.includes(id));
    } catch { return []; }
  });
  const group = themeGroups.find((item) => item.themes.includes(theme));
  const [difficulty, setDifficulty] = useState<TrainingDifficulty>('normal');
  const [stats, setStats] = useState<PuzzleStats>(() => loadPuzzleStats());
  const historyKey = 'cc_retry_v1.' + owner + '.adaptive';
  const [history, setHistory] = useState(() => {
    try { return readAttempts(localStorage.getItem(historyKey)); } catch { return []; }
  });
  const [historyError, setHistoryError] = useState(false);
  const auto = adaptiveTarget(history, theme, stats.rating);
  const [dbCount, setDbCount] = useState<number>(18000);
  const [middleCounts, setMiddleCounts] = useState<Record<string, number>>({});
  const middleTag = puzzleThemeParts(theme)[1] ?? 'middlegame';

  const example = group === middleGroup ? middlegameExamples[middleTag] : undefined;
  const trainingRef = useRef<HTMLElement>(null);
  const [puzzle, setPuzzle] = useState<PuzzleItem | null>(null);
  const [status, setStatus] = useState<SolveStatus>('loading');
  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [stepIdx, setStepIdx] = useState(0); // solution dizisindeki aktif indeks
  const [hadMistake, setHadMistake] = useState(false);
  const [scored, setScored] = useState(false);
  const [ratingDelta, setRatingDelta] = useState<number | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [wrongAttempt, setWrongAttempt] = useState<{
    san: string;
    fenAfter: string;
    refutationSan?: string;
    refutationUci?: string;
    loading?: boolean;
  } | null>(null);
  const [showQueueDrawer, setShowQueueDrawer] = useState(false);

  const queueKey = 'cc_retry_v1.' + owner + '.puzzles';
  const [queue, setQueue] = useState(() => {
    try { return readPuzzleQueue(localStorage.getItem(queueKey)); } catch { return []; }
  });
  const [reviewing, setReviewing] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [replacement, setReplacement] = useState<{ previous: ReviewPuzzleItem[]; removed: string[] }>();
  const [reviewTime, setReviewTime] = useState(Date.now);
  useEffect(() => {
    if (!queue.length) return;
    const refresh = () => setReviewTime(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, [queue]);
  const due = useMemo(() => duePuzzles(queue, reviewTime), [queue, reviewTime]);
  const saveQueue = useCallback((next: ReviewPuzzleItem[], automatic = false) => {
    if (next === queue) return;
    let notice;
    if (automatic && next.length === PUZZLE_REVIEW_LIMIT) {
      const retained = new Set(next.map(q => q.id));
      const removed = queue.filter(q => !retained.has(q.id)).map(q => q.id);
      if (removed.length) notice = { previous: queue, removed };
    }
    setReplacement(notice);
    setQueue(next);
    try {
      localStorage.setItem(queueKey, JSON.stringify(next));
      setSaveFailed(false);
    } catch { setSaveFailed(true); }
  }, [queue, queueKey]);
  const updateQueue = useCallback((item: PuzzleItem, clean: boolean) => {
    saveQueue(schedulePuzzle(queue, item, clean), true);
  }, [queue, saveQueue]);
  const addMissedToQueue = useCallback((items: PuzzleItem[]): number => {
    const next = schedulePuzzleBatch(queue, items);
    saveQueue(next, true);
    const priorIds = new Set(queue.map(q => q.id));
    return next.filter(q => !priorIds.has(q.id)).length;
  }, [queue, saveQueue]);
  const usedHint = useRef(false);
  const usedArrowHint = useRef(false);
  const [assistedSolve, setAssistedSolve] = useState(false);
  const requestHint = useCallback(() => {
    // A hint and the subsequent solution belong to a single attempt.
    // Never mutate the queue from a React state updater.
    if (puzzle && !scored && !usedHint.current) updateQueue(puzzle, false);
    usedHint.current = true;
    if (hintLevel >= 1) usedArrowHint.current = true;
    setHintLevel(hintLevel === 0 ? 1 : 2);
  }, [hintLevel, puzzle, scored, updateQueue]);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  // A result updates the next target without replacing the puzzle on the board.
  const selectionRef = useRef({stats, history, queue});
  selectionRef.current = {stats, history, queue};

  useEffect(() => {
    loadPuzzleIndex().then((idx) => {
      if (idx?.totalCount) {
        setDbCount(idx.totalCount);
        const counts: Record<string, number> = {};
        for (const bucket of idx.buckets) {
          for (const [key,count] of Object.entries(bucket.middlegameCounts ?? {})) {
            counts[key] = (counts[key] ?? 0) + count;
          }
        }
        setMiddleCounts(counts);
      }
    });
  }, []);

  const clearTimers = () => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const startPuzzle = useCallback((item: PuzzleItem) => {
    clearTimers();
    seenIdsRef.current.add(item.id);
    setPuzzle(item);
    setStepIdx(0);
    setReviewPly(null);
    setHadMistake(false);
    setScored(false);
    usedHint.current = false;
    usedArrowHint.current = false;
    setAssistedSolve(false);
    setRatingDelta(null);
    setHintLevel(0);
    setPendingPromo(null);
    setWrongAttempt(null);
    setLoadErr(null);

    // Önce rakibin önceki konumunu göster, ardından rakibin son hamlesini canlandır
    setFen(item.prevFen);
    setLastMove(undefined);
    setStatus('intro');

    schedule(() => {
      setFen(item.fen);
      if (item.lastMove.length >= 4) {
        setLastMove([item.lastMove.slice(0, 2) as Key, item.lastMove.slice(2, 4) as Key]);
      }
      soundEngine.play('move');
      setStatus('playing');
    }, 420);
  }, []);

  const replay = useCallback((item: PuzzleItem) => {
    abortRef.current?.abort();
    setReviewing(true);
    startPuzzle(item);
  }, [startPuzzle]);

  const loadCurrent = useCallback(
    async (targetMode: 'daily' | 'training', targetTheme: string, targetDiff: TrainingDifficulty, guided?: {id: string, bucket: string}) => {
      abortRef.current?.abort();
      clearTimers();
      setReviewing(false);
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus('loading');
      setLoadErr(null);
      try {
        const selection = selectionRef.current;
        const target = targetDiff === 'auto'
          ? adaptiveTarget(selection.history, targetTheme, selection.stats.rating) : null;
        const excluded = target ? new Set([
          ...seenIdsRef.current, ...selection.stats.solvedIds,
          ...selection.history.map(a => a.id), ...selection.queue.map(p => p.id)
        ]) : seenIdsRef.current;
        const item =
          guided ? await fetchPuzzleExample(guided) :
          targetMode === 'daily'
            ? await fetchDailyPuzzle(controller.signal)
            : await fetchNextPuzzle(
                targetTheme,
                targetDiff === 'auto'
                  ? (target?.offset === 125 ? 'harder' : target?.offset === -125 ? 'easier' : 'normal')
                  : targetDiff,
                excluded,
                selection.stats.rating,
                controller.signal,
                target?.target
              );

        if (controller.signal.aborted) return;
        if (!item) {
          setLoadErr(uiText("Bulmaca yüklenemedi. İnternet bağlantınızı kontrol edin.", "Could not load puzzle. Check your connection."));
          return;
        }
        startPuzzle(item);
        if (guided) trainingRef.current?.scrollIntoView({ block: 'start' });
      } catch {
        if (!controller.signal.aborted) {
          setLoadErr(uiText("Bulmaca yüklenirken hata oluştu.", "Error loading puzzle."));
        }
      }
    },
    [startPuzzle]
  );

  useEffect(() => {
    if (initialTheme) {
      setTheme(initialTheme);
    }
  }, [initialTheme]);

  useEffect(() => {
    if (mode === 'storm') {
      abortRef.current?.abort();
      clearTimers();
      return;
    }
    loadCurrent(mode, theme, difficulty);
    return () => {
      abortRef.current?.abort();
      clearTimers();
    };
  }, [mode, theme, difficulty, loadCurrent]);

  // Çözücünün rengi (fen içindeki sıra)
  const playerColor: Color = useMemo(() => {
    if (!puzzle) return 'w';
    return puzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  }, [puzzle]);

  const finishOutcome = useCallback(
    (success: boolean) => {
      if (!puzzle || scored) return;
      setScored(true);
      const arrowAssisted = success && usedArrowHint.current;
      const cleanSolve = success && !usedArrowHint.current;
      if (!usedHint.current) updateQueue(puzzle, cleanSolve);
      if (reviewing) return;
      if (mode === 'training' && difficulty === 'auto' && !puzzle.isDaily &&
          puzzleThemeParts(theme).every(part => puzzle.themes.includes(part))) {
        const next = recordAttempt(history, {theme, id:puzzle.id, clean:cleanSolve});
        setHistory(next);
        try {
          localStorage.setItem(historyKey, JSON.stringify(next));
          setHistoryError(false);
        } catch { setHistoryError(true); }
      }
      if (arrowAssisted) {
        setAssistedSolve(true);
        setRatingDelta(0);
        return;
      }
      const { stats: nextStats, delta } = recordPuzzleOutcome(
        puzzle.id,
        puzzle.rating,
        success,
        Boolean(puzzle.isDaily),
        puzzle.themes
      );
      setStats(nextStats);
      setRatingDelta(delta);
      if (cleanSolve) {
        if (mode === 'training' && topic && puzzle.themes.includes(theme) && !completed.includes(theme)) {
          const next = [...completed,theme];
          setCompleted(next);
          try { localStorage.setItem('cc_learning_path',JSON.stringify(next)); } catch { /* Private session */ }
        }
        onPuzzleSolved?.(puzzle.themes, activePlanDate);
      }
    },
    [puzzle, scored, updateQueue, reviewing, history, historyKey, difficulty, onPuzzleSolved, activePlanDate, mode, topic, completed, theme]
  );

  const checkWrongRefutation = useCallback(async () => {
    if (!wrongAttempt || wrongAttempt.loading || wrongAttempt.refutationSan) return;
    const targetFen = wrongAttempt.fenAfter;
    setWrongAttempt((prev) => (prev ? { ...prev, loading: true } : prev));
    try {
      const { StockfishClient } = await import('../engine/stockfish');
      const client = new StockfishClient();
      try {
        const ev = await client.evaluateFen(targetFen, 11);
        let refSan = ev.bestMove;
        if (ev.bestMove && ev.bestMove.length >= 4) {
          try {
            const b = new Chess(targetFen);
            const m = b.move({
              from: ev.bestMove.slice(0, 2),
              to: ev.bestMove.slice(2, 4),
              ...(ev.bestMove[4] ? { promotion: ev.bestMove[4] as PromotionPiece } : {}),
            });
            refSan = m.san;
          } catch {
            // keep UCI fallback
          }
        }
        setWrongAttempt((prev) =>
          prev && prev.fenAfter === targetFen
            ? { ...prev, loading: false, refutationSan: refSan, refutationUci: ev.bestMove }
            : prev
        );
      } finally {
        client.terminate();
      }
    } catch {
      setWrongAttempt((prev) => (prev ? { ...prev, loading: false } : prev));
    }
  }, [wrongAttempt]);

  const commitMove = useCallback(
    (from: string, to: string, promotion?: PromotionPiece) => {
      if (!puzzle || (status !== 'playing' && status !== 'wrong')) return;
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
        setHintLevel(0);
        setWrongAttempt(null);

        const nextStep = stepIdx + 1;
        if (isAlternateMate || nextStep >= puzzle.solution.length) {
          soundEngine.play('solved');
          setStepIdx(puzzle.solution.length);
          setStatus('solved');
          finishOutcome(!hadMistake);
          return;
        }

        // Doğru ara hamle -> rakibin yanıtını otomatik oyna
        soundEngine.play('correct');
        setStatus('intro');
        const replyUci = puzzle.solution[nextStep];
        schedule(() => {
          try {
            const c2 = new Chess(nextFen);
            const rFrom = replyUci.slice(0, 2);
            const rTo = replyUci.slice(2, 4);
            const rPromo = replyUci[4] as PromotionPiece | undefined;
            const rm = c2.move({ from: rFrom, to: rTo, ...(rPromo ? { promotion: rPromo } : {}) });
            setFen(c2.fen());
            setLastMove([rFrom as Key, rTo as Key]);
            soundEngine.playForMove(rm, c2.isCheck());
            setStepIdx(nextStep + 1);
            setStatus('playing');
          } catch {
            setStatus('solved');
          }
        }, 380);
      } else {
        // Yanlış hamle
        soundEngine.play('wrong');
        setHadMistake(true);
        setWrongAttempt({ san: played.san, fenAfter: chess.fen() });
        setStatus('wrong');
        setResetSig((n) => n + 1);
        if (!scored) {
          finishOutcome(false);
        }
      }
    },
    [puzzle, status, stepIdx, fen, hadMistake, scored, finishOutcome]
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

  const handleRevealSolution = () => {
    if (!puzzle || status === 'loading' || status === 'solved' || status === 'revealed') return;
    clearTimers();
    if (!scored) finishOutcome(false);
    setStatus('revealed');
    setHintLevel(0);
    setWrongAttempt(null);

    let cursorFen = fen;
    let delay = 150;
    for (let i = stepIdx; i < puzzle.solution.length; i++) {
      const uci = puzzle.solution[i];
      const idx = i;
      schedule(() => {
        try {
          const c = new Chess(cursorFen);
          const from = uci.slice(0, 2);
          const to = uci.slice(2, 4);
          const promo = uci[4] as PromotionPiece | undefined;
          const m = c.move({ from, to, ...(promo ? { promotion: promo } : {}) });
          cursorFen = c.fen();
          setFen(cursorFen);
          setLastMove([from as Key, to as Key]);
          setStepIdx(idx + 1);
          soundEngine.playForMove(m, c.isCheck());
        } catch {
          // ignore
        }
      }, delay);
      delay += 580;
    }
  };

  const nextReview = due.find(item => item.id !== puzzle?.id);
  const handleNext = useCallback(() => {
    if (reviewing && nextReview) {
      replay(nextReview);
      return;
    }
    if (mode === 'daily') {
      setMode('training');
    } else {
      loadCurrent('training', theme, difficulty);
    }
  }, [mode, theme, difficulty, loadCurrent, setMode, reviewing, nextReview, replay]);

  const nextLabel = reviewing && nextReview
    ? (nextReview.id === puzzle?.id ? uiText('Tekrar dene', 'Try again') : uiText('Sıradaki tekrar', 'Next review'))
    : mode === 'daily' ? uiText('Taktik Antrenmanına Geç', 'Practice tactics') : uiText('Sonraki Bulmaca', 'Next puzzle');
  const dailyDoneToday = stats.dailySolvedDate === todayIsoDate();
  const isInteractive = status === 'playing' || status === 'wrong';

  const moveInputRef = useRef<HTMLInputElement>(null);

  const solutionReplay = useMemo(() => {
    if (!puzzle) return null;
    const fens = [puzzle.fen];
    const sans: string[] = [];
    const lastMoves: Array<[Key, Key] | undefined> = [
      puzzle.lastMove.length >= 4
        ? [puzzle.lastMove.slice(0, 2) as Key, puzzle.lastMove.slice(2, 4) as Key]
        : undefined,
    ];
    try {
      const c = new Chess(puzzle.fen);
      for (const uci of puzzle.solution) {
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promo = uci[4] as PromotionPiece | undefined;
        const m = c.move({ from, to, ...(promo ? { promotion: promo } : {}) });
        fens.push(m.after);
        sans.push(m.san);
        lastMoves.push([from as Key, to as Key]);
      }
    } catch {
      // keep partial replay if any
    }
    return { fens, sans, lastMoves };
  }, [puzzle]);

  const teachingNote = useMemo(() => {
    if (!puzzle || (status !== 'solved' && status !== 'revealed')) return null;
    const note = explainPuzzleSolution(puzzle, en ? 'en' : 'tr', example ? middleTag : undefined);
    if (example?.id !== puzzle.id) return note;
    return { ...note, explanation: en ? example.en : example.tr };
  }, [puzzle, status, en, example, middleTag]);

  const canScrubSolution =
    (status === 'solved' || status === 'revealed') &&
    solutionReplay !== null &&
    solutionReplay.sans.length > 0;
  const maxReplayPly = solutionReplay ? solutionReplay.fens.length - 1 : 0;
  const activeReplayPly = canScrubSolution
    ? reviewPly !== null
      ? Math.min(Math.max(0, reviewPly), maxReplayPly)
      : maxReplayPly
    : null;
  const stepExplanation = useMemo(() => {
    if (!solutionReplay || !activeReplayPly || !puzzle?.themes.includes('middlegame')) return null;
    return explainMiddlegamePly(solutionReplay.fens[activeReplayPly-1], puzzle.solution[activeReplayPly-1], en);
  }, [solutionReplay, activeReplayPly, puzzle, en]);
  const boardFen =
    activeReplayPly !== null && solutionReplay ? solutionReplay.fens[activeReplayPly] : fen;
  const boardLastMove =
    activeReplayPly !== null && solutionReplay
      ? solutionReplay.lastMoves[activeReplayPly]
      : lastMove;

  useEffect(() => {
    if (mode === 'storm') return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) return;
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest('button,summary,a'))) return;
      if (canScrubSolution && e.key === 'ArrowLeft') {
        e.preventDefault();
        setReviewPly((p) => Math.max(0, (p ?? maxReplayPly) - 1));
        return;
      }
      if (canScrubSolution && e.key === 'ArrowRight') {
        e.preventDefault();
        setReviewPly((p) => {
          const nextIdx = Math.min(maxReplayPly, (p ?? maxReplayPly) + 1);
          return nextIdx >= maxReplayPly ? null : nextIdx;
        });
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && isInteractive) {
        requestHint();
      } else if ((e.key === 'k' || e.key === 'K') && isInteractive) {
        e.preventDefault();
        moveInputRef.current?.focus();
      } else if ((e.key === 'Enter' || e.key === ' ') && (status === 'solved' || status === 'revealed')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, isInteractive, status, handleNext, requestHint, canScrubSolution, maxReplayPly]);

  const hintArrows = useMemo<DrawShape[]>(() => {
    if (isInteractive) {
      const shapes: DrawShape[] = [];
      if (wrongAttempt?.refutationUci && wrongAttempt.refutationUci.length >= 4) {
        shapes.push({
          orig: wrongAttempt.refutationUci.slice(0, 2) as Key,
          dest: wrongAttempt.refutationUci.slice(2, 4) as Key,
          brush: 'red',
        });
      }
      if (puzzle && hintLevel > 0) {
        const expected = puzzle.solution[stepIdx];
        if (expected && expected.length >= 4) {
          const orig = expected.slice(0, 2) as Key;
          const dest = expected.slice(2, 4) as Key;
          shapes.push(hintLevel === 1 ? { orig, brush: 'green' } : { orig, dest, brush: 'green' });
        }
      }
      return shapes;
    }
    if (teachingNote && activeReplayPly === 0) {
      return teachingNote.arrows.map((a) => ({
        orig: a.orig as Key,
        ...(a.dest ? { dest: a.dest as Key } : {}),
        brush: a.brush,
      }));
    }
    return [];
  }, [isInteractive, puzzle, stepIdx, hintLevel, wrongAttempt, teachingNote, activeReplayPly]);

  const totalPlayerMoves = puzzle ? Math.ceil(puzzle.solution.length / 2) : 1;
  const currentPlayerMoveNum = Math.min(totalPlayerMoves, Math.floor(stepIdx / 2) + 1);

  const ratingSparkline = useMemo(() => {
    const hist = stats.ratingHistory ?? [];
    if (hist.length < 2) return null;
    const minR = Math.min(...hist) - 10;
    const maxR = Math.max(...hist) + 10;
    const span = Math.max(20, maxR - minR);
    const w = 220;
    const h = 44;
    const pts = hist
      .map((r, i) => {
        const x = 6 + (i / (hist.length - 1)) * (w - 12);
        const y = h - 6 - ((r - minR) / span) * (h - 12);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return { w, h, pts, minR: Math.min(...hist), maxR: Math.max(...hist) };
  }, [stats.ratingHistory]);

  const topThemeStats = useMemo(() => {
    const entries = Object.entries(stats.themeStats ?? {}).filter(([, v]) => v.attempted >= 2);
    return entries
      .sort((a, b) => b[1].attempted - a[1].attempted)
      .slice(0, 6)
      .map(([id, v]) => ({
        id,
        pct: Math.round((v.solved / Math.max(1, v.attempted)) * 100),
        solved: v.solved,
        attempted: v.attempted,
      }));
  }, [stats.themeStats]);

  const queueNotice = (
    <>
      {saveFailed && <p role="alert" className="text-xs text-[var(--ink-red)]">
        {uiText('Tekrar değişiklikleri bu cihaza kaydedilemedi.', 'Review changes could not be saved on this device.')}
      </p>}
      {replacement ? (
        <div role="status" className="bg-yuzey-2 rounded-lg p-2 text-sm break-words">
          <p>{uiText('Liste doldu. Yeni hatalara yer açmak için çıkarılanlar', 'List full. Removed to make room for new mistakes')}
            {' · '}{replacement.removed.map(id => '#' + id).join(', ')}</p>
          <button type="button" className="font-semibold underline min-h-10"
            onClick={() => saveQueue(replacement.previous)}>
            {uiText('Son liste değişikliğini geri al', 'Undo last list change')}
          </button>
        </div>
      ) : queue.length >= PUZZLE_REVIEW_LIMIT && (
        <p className="text-xs text-metin-soluk">
          {uiText(`Liste ${PUZZLE_REVIEW_LIMIT} bulmacayla doldu. Yeni bir hataya yer açarken önce öğrendiğin, tekrarı henüz gelmeyen bulmacalar çıkarılır.`,
            `All ${PUZZLE_REVIEW_LIMIT} slots are full. A new mistake replaces a learned puzzle whose next review is still ahead, if available.`)}
        </p>
      )}
    </>
  );

  const modeTabs = (
    <div className="choice-bar puzzle-modes max-w-xl mx-auto" role="group" aria-label={uiText('Bulmaca türü', 'Puzzle mode')}>
      {([
        ['daily', Calendar, uiText('Günlük', 'Daily')],
        ['training', Flame, uiText('Taktik', 'Tactics')],
        ['storm', Zap, uiText('Fırtına', 'Storm')],
      ] as const).map(([id, Icon, label]) => (
        <button type="button" key={id} aria-pressed={id === mode} onClick={() => setMode(id)}
          className={`min-h-11 rounded-lg flex gap-1 items-center justify-center ${id === mode
            ? 'bg-safran text-safran-ustu' : 'text-metin-soluk hover:text-metin'}`}>
          <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
          {id === 'daily' && dailyDoneToday && <CheckCircle2 className="w-3.5 h-3.5" />}
        </button>
      ))}
    </div>
  );

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      {/* Üst çubuk */}
      <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Puzzle className="w-4 h-4 text-ana shrink-0" />
          <PageHeader
            className="truncate"
            title={mode === 'storm' ? uiText("Bulmaca fırtınası", "Puzzle storm") : uiText("Taktik bulmacaları", "Tactical puzzles")}
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-zemin border border-cizgi text-xs tabular">
            <span className="inline-flex items-center gap-1 font-mono font-bold text-ana">
              <Trophy className="w-3.5 h-3.5" /> {stats.rating}
            </span>
            <span className="text-cizgi">|</span>
            <span className="inline-flex items-center gap-1 font-mono text-ana">
              <Flame className="w-3.5 h-3.5" /> {stats.streak}
            </span>
          </div>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={uiText("Ayarlar", "Settings")}
            title={uiText("Ayarlar", "Settings")}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      {mode === 'storm' ? (
        <main className="flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 space-y-3">
          {modeTabs}
          {queueNotice}
          <PuzzleStormView
            onAnalyzePosition={onAnalyzePosition}
            onAddMissedToQueue={addMissedToQueue}
            onOpenReview={() => setMode('training')}
          />
        </main>
      ) : (
        <main ref={trainingRef} className="flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        {/* Sol kolon: Tahta */}
        <BoardStage
          compact
          statusBar={
            <div className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-3.5 h-3.5 rounded-sm border shrink-0 ${
                    playerColor === 'w'
                      ? 'bg-[#f1efe9] border-cizgi'
                      : 'bg-[#262421] border-metin-soluk'
                  }`}
                />
                <span role="status" aria-live="polite" className="font-semibold text-metin truncate">
                  {status === 'loading'
                    ? uiText("Bulmaca yükleniyor...", "Loading puzzle…")
                    : status === 'solved'
                      ? uiText("Harika! Bulmacayı çözdün", "Well played! Puzzle solved")
                      : status === 'revealed'
                        ? uiText("Çözüm gösterildi", "Solution shown")
                        : playerColor === 'w'
                          ? uiText("Beyaz oynar — En iyi hamleyi bul", "White to move — find the best move")
                          : uiText("Siyah oynar — En iyi hamleyi bul", "Black to move — find the best move")}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {puzzle && isInteractive && totalPlayerMoves > 1 && (
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk tabular">
                    {en ? 'Move' : 'Hamle'} {currentPlayerMoveNum}/{totalPlayerMoves}
                  </span>
                )}
                {puzzle && (
                  <span className="font-mono text-[11px] text-ana font-bold tabular">
                    ELO {puzzle.rating}
                  </span>
                )}
              </div>
            </div>
          }
          board={
            <Board
              fill
              fen={boardFen}
              orientation={playerColor === 'w' ? 'white' : 'black'}
              movableColor={isInteractive ? (playerColor === 'w' ? 'white' : 'black') : undefined}
              lastMove={boardLastMove}
              arrows={hintArrows}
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

        {/* Sağ kolon: Mod, istatistikler, kontroller */}
        <div className="training-panel space-y-3">
          {modeTabs}

          {/* Durum geri bildirim kartı */}
          {loadErr ? (
            <div className="p-3.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2">
              <span>{loadErr}</span>
              <button
                onClick={() => loadCurrent(mode === 'daily' ? 'daily' : 'training', theme, difficulty)}
                className="px-2.5 py-1 rounded-lg bg-tehlike text-tehlike-ustu font-semibold shrink-0"
              >
                {uiText("Tekrar Dene", "Try again")}
              </button>
            </div>
          ) : status === 'solved' ? (
            <div className="p-3.5 rounded-xl bg-ana/15 border border-ana/45 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-ana font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  {assistedSolve
                    ? uiText("Yardımlı Çözüm", "Assisted solve")
                    : hadMistake || usedHint.current
                      ? uiText("Tamamlandı!", "Completed!")
                      : uiText("Kusursuz Çözüm!", "Perfect solve!")}
                </div>
                {assistedSolve ? (
                  <span className="font-mono text-[11px] text-metin-soluk">
                    {uiText("ELO değişmedi", "ELO unchanged")}
                  </span>
                ) : ratingDelta !== null && (
                  <span
                    className={`font-mono text-xs font-bold ${
                      ratingDelta >= 0 ? 'text-ana' : 'text-tehlike'
                    }`}
                  >
                    {ratingDelta >= 0 ? `+${ratingDelta}` : ratingDelta} ELO
                  </span>
                )}
              </div>
              {teachingNote && (
                <div className="rounded-lg bg-zemin/90 border border-cizgi p-2.5 text-xs space-y-1">
                  <div className="font-bold text-metin flex items-center justify-between gap-2">
                    <span>{teachingNote.title}</span>
                    {teachingNote.firstMoveSan && (
                      <button
                        type="button"
                        onClick={() => setReviewPly(0)}
                        className="font-mono text-[10px] text-ana hover:underline"
                      >
                        {teachingNote.firstMoveSan} · {en ? 'Show arrows' : 'Okları gör'}
                      </button>
                    )}
                  </div>
                  <p className="text-metin-soluk leading-relaxed">{teachingNote.explanation}</p>
                </div>
              )}
              <button
                onClick={handleNext}
                className="w-full min-h-11 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-semibold"
              >
                {nextLabel}{' '}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : status === 'wrong' ? (
            <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-tehlike font-medium">
                  <XCircle className="w-4 h-4 text-tehlike shrink-0" />
                  {wrongAttempt
                    ? en
                      ? `${wrongAttempt.san} is not best — try another move or ask for a hint.`
                      : `${wrongAttempt.san} en iyi hamle değil — başka bir hamle dene veya ipucu al.`
                    : uiText("Doğru hamle bu değil — tekrar dene veya ipucu al.", "Try a different move or ask for a hint.")}
                </span>
                {wrongAttempt && !wrongAttempt.refutationSan && (
                  <button
                    type="button"
                    disabled={wrongAttempt.loading}
                    onClick={() => void checkWrongRefutation()}
                    className="px-2 py-1 rounded-lg bg-yuzey border border-tehlike/40 text-tehlike font-semibold text-[11px] hover:bg-yuzey-2 disabled:opacity-50 shrink-0"
                  >
                    {wrongAttempt.loading
                      ? en ? 'Checking…' : 'Hesaplanıyor…'
                      : en ? `Why not ${wrongAttempt.san}?` : `Neden ${wrongAttempt.san} değil?`}
                  </button>
                )}
              </div>
              {wrongAttempt?.refutationSan && (
                <div className="text-[11px] text-metin bg-zemin/80 border border-cizgi rounded-lg px-2.5 py-1.5">
                  {en
                    ? `After ${wrongAttempt.san}, opponent refutes with `
                    : `${wrongAttempt.san} hamlesinden sonra rakip şu hamleyle çürütür: `}
                  <strong className="font-mono text-tehlike">{wrongAttempt.refutationSan}</strong>
                </div>
              )}
            </div>
          ) : status === 'revealed' ? (
            <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2.5">
              <div className="text-xs text-metin-soluk">{uiText("Çözüm tahtada oynatıldı.", "The solution was played on the board.")}</div>
              {teachingNote && (
                <div className="rounded-lg bg-zemin border border-cizgi p-2.5 text-xs space-y-1">
                  <div className="font-bold text-metin">{teachingNote.title}</div>
                  <p className="text-metin-soluk leading-relaxed">{teachingNote.explanation}</p>
                </div>
              )}
              <button
                onClick={handleNext}
                className="w-full min-h-11 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold"
              >
                {nextLabel} <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          {canScrubSolution && solutionReplay && activeReplayPly !== null && (
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-metin-soluk">
                  {uiText('Çözüm adımları', 'Solution moves')} ({activeReplayPly}/{maxReplayPly})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={activeReplayPly <= 0}
                    onClick={() => setReviewPly(Math.max(0, activeReplayPly - 1))}
                    aria-label={uiText('Önceki hamle', 'Previous move')}
                    className="p-1.5 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={activeReplayPly >= maxReplayPly}
                    onClick={() =>
                      setReviewPly(activeReplayPly + 1 >= maxReplayPly ? null : activeReplayPly + 1)
                    }
                    aria-label={uiText('Sonraki hamle', 'Next move')}
                    className="p-1.5 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1 font-mono">
                <button
                  type="button"
                  onClick={() => setReviewPly(0)}
                  className={`px-1.5 py-0.5 rounded ${
                    activeReplayPly === 0
                      ? 'bg-ana/20 text-ana font-bold'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  {uiText('Başlangıç', 'Start')}
                </button>
                {solutionReplay.sans.map((san, idx) => {
                  const ply = idx + 1;
                  return (
                    <button
                      key={ply}
                      type="button"
                      onClick={() => setReviewPly(ply === maxReplayPly ? null : ply)}
                      className={`px-1.5 py-0.5 rounded ${
                        activeReplayPly === ply
                          ? 'bg-ana/20 text-ana font-bold'
                          : 'text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {san}
                    </button>
                  );
                })}
              </div>
              {stepExplanation && <p className="text-sm text-metin-soluk leading-relaxed" aria-live="polite">{stepExplanation}</p>}
            </div>
          )}

          {/* Aksiyon butonları */}
          <div className="puzzle-actions grid grid-cols-4 gap-1.5 text-xs">
            <button
              disabled={!isInteractive}
              onClick={requestHint}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 disabled:opacity-40 font-medium"
            >
              <Lightbulb className="w-3.5 h-3.5 text-ana" />
              {hintLevel === 0 ? uiText("İpucu", "Hint") : hintLevel === 1 ? uiText("Hedefi Göster", "Show target") : uiText("İpucu Açık", "Hint active")}
            </button>
            <button
              disabled={!isInteractive}
              onClick={handleRevealSolution}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 disabled:opacity-40 font-medium"
            >
              <Eye className="w-3.5 h-3.5 text-metin-soluk" /> {uiText("Çözüm", "Solution")}
            </button>
            <button
              disabled={!puzzle || status === 'loading'}
              onClick={() => puzzle && (reviewing || scored || usedHint.current ? replay(puzzle) : startPuzzle(puzzle))}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 disabled:opacity-40 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5 text-metin-soluk" /> {uiText("Sıfırla", "Reset")}
            </button>
            <button
              disabled={!puzzle}
              onClick={() => puzzle && onAnalyzePosition(fen)}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 disabled:opacity-40 font-medium"
            >
              <Compass className="w-3.5 h-3.5 text-ana" /> {uiText("Analiz Et", "Analyze")}
            </button>
          </div>

          {isInteractive && (
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5">
              <KeyboardMoveInput
                key={`${puzzle?.id ?? 'p'}-${fen}`}
                fen={fen}
                inputRef={moveInputRef}
                onPlayMove={(from, to, promotion) => commitMove(from, to, promotion)}
              />
            </div>
          )}

          {(queue.length > 0 || reviewing || saveFailed) && (
            <section className="kart p-3 space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="baslik-bolum flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-ana" />
                  {en ? 'Due puzzles' : 'Tekrar zamanı gelenler'} · {due.length}/{queue.length}
                </h2>
                {queue.length > 0 && (
                  <button
                    type="button"
                    aria-expanded={showQueueDrawer}
                    onClick={() => setShowQueueDrawer((v) => !v)}
                    className="text-xs font-semibold text-metin-soluk hover:text-metin"
                  >
                    {showQueueDrawer ? (en ? 'Hide list' : 'Gizle') : en ? 'View list' : 'Listeyi gör'}
                  </button>
                )}
              </div>
              <p role="status" className="text-xs text-metin-soluk">
                {en ? 'FSRS brings missed and assisted puzzles back. Reviews are unrated. You can practise early from the list.' : 'FSRS yanlış çözdüğün veya ipucu aldığın bulmacaları tekrar getirir. Tekrarlar puansızdır. Listeden erken de çalışabilirsin.'}
                {!due.length && queue.length>0 && <span className="block mt-1 font-semibold">
                  {en?'Next review':'Sonraki tekrar'} · {shortReviewDate(Math.min(...queue.map(q => q.fsrs?.due ?? 0)), en)}
                </span>}
              </p>
              {queueNotice}
              <div className="flex flex-wrap gap-2">
                {reviewing ? (
                  <button className="min-h-10 font-semibold text-ana"
                    onClick={() => loadCurrent(mode, theme, difficulty)}>
                    {en ? 'Leave review' : 'Tekrardan çık'}
                  </button>
                ) : due.length > 0 && (
                  <button className="rounded-lg px-3 min-h-10 bg-ana text-ana-ustu font-semibold"
                    onClick={() => replay(due[0])}>{en ? 'Start review' : 'Tekrara başla'}</button>
                )}
              </div>
              {showQueueDrawer && queue.length > 0 && (
                <ReviewDrawer queue={queue} now={reviewTime}
                  onReplay={item => {
                    replay(item);
                    trainingRef.current?.scrollIntoView({ block: 'start' });
                  }}
                  onRemove={item => saveQueue(updatePuzzleQueue(queue, item, true))} />
              )}
            </section>
          )}
          {activePlanDate && !reviewing && (
            <div className="kart p-3 flex items-center justify-between gap-2 text-xs">
              <span>{en ? 'Weekly plan' : 'Haftalık plan'} · {activePlanDate}</span>
              <button type="button" className="font-bold text-ana" onClick={onBack}>
                {en ? 'Back to plan' : 'Plana dön'}
              </button>
            </div>
          )}
          {mode === 'training' && !reviewing && <div className="study-banner kart p-3 text-sm space-y-2">
            <details>
              <summary className="cursor-pointer flex items-center gap-3 font-bold text-metin">
                <StudyArt scene="tactics"/>
                <h2 className="baslik-bolum flex-1">{en?'Study path':'Çalışma yolu'}
                  <progress className="block mt-2 w-full h-1.5 accent-ana" value={completed.length} max={pathTopics.length}/>
                </h2>
                <span className="font-mono text-xs text-ana">{completed.length}/{pathTopics.length}</span>
              </summary>
              <p className="text-xs text-metin-soluk my-2">{en?'Solve one puzzle without a hint for each topic.':'Her konu için bir bulmacayı ipucu almadan çöz.'}</p>
              {pathTopics.map(([id,tr,label],i)=><div key={id}>
                {i%4===0 && <h3 className="baslik-alt mt-2 mb-1">{(en?['Foundations','Middlegame','Calculation and endings']:['Temeller','Oyun ortası','Hesap ve oyun sonu'])[i/4]}</h3>}
                <button type="button" aria-pressed={theme===id} className="w-full text-left px-3 min-h-10 rounded-lg aria-pressed:bg-ana/15 aria-pressed:text-ana"
                  onClick={e=>{setTheme(id);e.currentTarget.closest('details')?.removeAttribute('open');window.scrollTo(0,0);}}>
                  {completed.includes(id)?'✓':i+1} · {en?label:tr}
                </button>
              </div>)}
            </details>
            {topic && <div className="border-l-2 border-ana pl-3 leading-relaxed">
              <strong>{topic[en?2:1]}</strong><p className="text-xs text-metin-soluk mt-1">{topic[en?4:3]}</p>
            </div>}
          </div>}
          {/* Taktik Filtreleri (Antrenman modunda) */}
          {mode === 'training' && !reviewing && (
            <div className="training-controls bg-yuzey border border-cizgi rounded-xl p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-metin">{uiText("Tema & Zorluk", "Theme and difficulty")}</span>
                <button
                  onClick={() => loadCurrent('training', theme, difficulty)}
                  className="inline-flex items-center gap-1 text-[11px] text-ana hover:underline"
                >
                  <RefreshCw className="w-3 h-3" /> {uiText("Yeni Bulmaca", "New puzzle")}
                </button>
              </div>

              <div className="levels grid grid-cols-2 min-[360px]:grid-cols-4 gap-1.5" role="group" aria-label={uiText("Zorluk", "Difficulty")}>
                {(
                  [
                    { id: 'auto', label: uiText("Otomatik", "Auto") },
                    { id: 'easier', label: uiText("Kolay", "Easy") },
                    { id: 'normal', label: uiText("Orta", "Medium") },
                    { id: 'harder', label: uiText("Zor", "Hard") },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    aria-pressed={difficulty === d.id}
                    onClick={() => setDifficulty(d.id)}
                    className={`min-h-10 py-1.5 rounded-lg border font-medium transition-colors ${
                      difficulty === d.id
                        ? 'bg-safran/15 border-safran text-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {difficulty === 'auto' && <div className="rounded-lg bg-zemin p-3 space-y-1" role="status">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-ana">{en ? 'Next target' : 'Sonraki hedef'} · {auto.target}</strong>
                  <span>{en ? 'Unaided first tries' : 'İpucusuz ilk deneme'} · {auto.clean}/{auto.count}</span>
                </div>
                <p className="text-metin-soluk">{auto.count < 4
                  ? (en ? `Solve or attempt ${4-auto.count} more in this theme to adjust the level.`
                    : `Seviyeyi ayarlamak için bu temada ${4-auto.count} bulmaca daha dene.`)
                  : (en ? `Last ${auto.count} in this theme. Target adjustment ` : `Bu temadaki son ${auto.count} bulmacaya göre hedef değişimi `) +
                    (auto.offset > 0 ? '+' : '') + auto.offset}
                </p>
                {historyError && <p className="text-tehlike">{en ? 'Results could not be saved.' : 'Sonuçlar kaydedilemedi.'}</p>}
              </div>}
              <div className="flex flex-wrap gap-1 rounded-xl bg-zemin p-1" role="group" aria-label={uiText("Tema grubu", "Theme group")}>
                {themeGroups.map((item) => (
                  <button
                    key={item.label}
                    aria-pressed={group === item}
                    onClick={() => { if (item !== group) setTheme(item.themes[0]); }}
                    className={`min-h-10 px-1.5 flex-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      item === group ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:bg-yuzey-2'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {group === middleGroup && (
                <div className="space-y-2 rounded-xl bg-zemin p-3">
                  <label className="block font-bold" htmlFor="middlegame-motif">{en ? 'Middlegame technique' : 'Oyun ortası tekniği'}</label>
                  <select id="middlegame-motif" value={theme} className="w-full min-w-0 min-h-11 bg-yuzey border border-cizgi rounded-lg px-2 text-sm"
                    onChange={e => setTheme(e.target.value)}>
                    {middleGroup.themes.map(id => {
                      const tag = puzzleThemeParts(id)[1] ?? 'middlegame';
                      const count = middleCounts[tag];
                      return <option key={id} value={id}>
                        {id === 'middlegame' ? (en ? 'All techniques' : 'Tüm teknikler') : themeLabelTr(tag)}
                        {count ? ' · ' + count.toLocaleString(en ? 'en' : 'tr') : ''}
                      </option>;
                    })}
                  </select>
                  <p className="text-metin-soluk text-sm">{middlegamePrompts[middleTag]?.[en ? 1 : 0] ??
                    (en ? 'Before calculating, look for checks, captures and threats on both sides.' : 'Hesaplamaya başlamadan iki tarafın şah çekişlerini, alışlarını ve tehditlerini incele.')}</p>
                  {example && (
                    <button type="button" className="btn-ikincil w-full min-h-11 text-sm"
                      disabled={status === 'loading'}
                      onClick={() => loadCurrent('training', theme, difficulty, example)}>
                      {uiText('Açıklamalı örneği çöz', 'Try the annotated example')}
                    </button>
                  )}
                </div>
              )}
              {group && group !== middleGroup && group.themes.length > 1 && (
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={group.label}>
                  {[...PUZZLE_FILTER_THEMES,...pathTopics.slice(5,10).map(([id,tr,label])=>({id,label:en?label:tr}))].filter((item) => group.themes.includes(item.id)).map((item) => (
                    <button
                      key={item.id}
                      aria-pressed={theme === item.id}
                      onClick={() => setTheme(item.id)}
                      className={`min-h-10 px-2 rounded-lg border text-xs font-medium transition-colors ${
                        theme === item.id
                          ? 'bg-safran/10 border-safran text-safran'
                          : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
              {!group && <p className="text-xs text-safran">{themeLabelTr(theme)}</p>}
            </div>
          )}

          {/* İstatistik kartı */}
          <div className="puzzle-stats grid grid-cols-4 gap-2">
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Puan", "Rating")}</div>
              <div className="font-mono text-base font-bold text-ana mt-0.5 flex flex-wrap items-center justify-center gap-1">
                {stats.rating}
                {ratingDelta !== null && (
                  <span
                    className={`text-[11px] ${
                      ratingDelta >= 0 ? 'text-ana' : 'text-tehlike'
                    }`}
                  >
                    {ratingDelta >= 0 ? `+${ratingDelta}` : ratingDelta}
                  </span>
                )}
              </div>
            </div>
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("İsabet", "Accuracy")}</div>
              <div className="font-mono text-base font-bold text-safran mt-0.5">
                {stats.attempted ? percent(Math.round(stats.solved * 100 / stats.attempted)) : '—'}
              </div>
            </div>
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Seri / Rekor", "Streak / Record")}</div>
              <div className="font-mono text-base font-bold text-ana mt-0.5">
                {stats.streak}{' '}
                <span className="text-xs text-metin-soluk font-normal">/ {stats.bestStreak}</span>
              </div>
            </div>
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-metin-soluk">{uiText("Çözülen", "Solved")}</div>
              <div className="font-mono text-base font-bold text-metin mt-0.5">
                {stats.solved}
              </div>
            </div>
          </div>

          {(ratingSparkline || topThemeStats.length > 0) && (
            <details className="bg-yuzey border border-cizgi rounded-xl p-3 text-xs">
              <summary className="cursor-pointer font-semibold text-metin-soluk hover:text-metin">
                {en ? 'Rating trend & theme accuracy' : 'Puan grafiği ve tema isabeti'}
              </summary>
              <div className="pt-2.5 space-y-2.5">
                {ratingSparkline && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-metin-soluk">
                      <span>{en ? 'Recent puzzle rating' : 'Son bulmaca puanı'}</span>
                      <span>
                        {ratingSparkline.minR} – {ratingSparkline.maxR}
                      </span>
                    </div>
                    <svg
                      viewBox={`0 0 ${ratingSparkline.w} ${ratingSparkline.h}`}
                      className="w-full h-12 bg-zemin rounded-lg border border-cizgi"
                      role="img"
                      aria-label={en ? 'Puzzle rating trend' : 'Bulmaca puan trendi'}
                    >
                      <polyline
                        fill="none"
                        stroke="var(--ink-green)"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={ratingSparkline.pts}
                      />
                    </svg>
                  </div>
                )}
                {topThemeStats.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {topThemeStats.map((ts) => (
                      <div
                        key={ts.id}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px]"
                      >
                        <span className="truncate text-metin">{themeLabelTr(ts.id)}</span>
                        <span className="font-mono font-bold text-ana shrink-0">
                          {percent(ts.pct)} ({ts.solved}/{ts.attempted})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </details>
          )}

          {/* Bulmaca detayları & temaları */}
          {puzzle && (
            <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between text-metin-soluk">
                <span>
                  Lichess #{puzzle.id}
                  {puzzle.plays ? (isEnglish() ? ` • ${puzzle.plays.toLocaleString('en-US')} attempts` : ` • ${puzzle.plays.toLocaleString('tr-TR')} deneme`) : ''}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk">
                  {puzzle.source === 'lichess-live'
                    ? uiText("Lichess Canlı", "Lichess live")
                    : `Lichess DB (${dbCount.toLocaleString(uiText("tr-TR", "en-US"))})`}
                </span>
              </div>

              {/* Temaları yalnızca çözüldükten sonra göster (ipucu vermesin) */}
              {(status === 'solved' || status === 'revealed') && puzzle.themes.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {puzzle.themes.slice(0, 6).map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-[11px] text-metin-soluk"
                    >
                      {themeLabelTr(t)}
                    </span>
                  ))}
                </div>
              )}

              {(status === 'solved' || status === 'revealed') && (
                <a
                  href={`https://lichess.org/training/${puzzle.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-ana hover:underline pt-1"
                >
                  {uiText("Lichess'te incele", "View on Lichess")} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </main>
      )}
    </div>
  );
}
