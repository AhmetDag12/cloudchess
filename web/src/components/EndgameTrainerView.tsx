import { useGuidedProgress } from './lessons/lessonProgress';
import { completedPractice } from '../utils/lessonMemory';
import { LessonLauncher } from './lessons/LessonLauncher';
import { PawnAtlas } from './PawnAtlas';
import { PageHeader } from './ui/PageHeader';
import './lessons/lessonsStudio.css';
import { StudyArt } from './StudyArt';
import { drillAnswers, drillStepCount, loadLesson, saveLesson, nextLesson, losesGoal, repeats } from '../utils/lessonSession';
import { endgameRoots } from '../data/endgameRoots';
import { cloudAnalysisEnabled } from '../utils/cloudEval';
import { lessonGuide } from '../utils/positionGuide';
import { uiText } from '../i18n/language.ts';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import { MistakeDialog } from './lessons/MistakeAnalysis';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Settings,
  GraduationCap,
  Search,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  ENDGAME_LESSONS,
  type EndgameCategory,
  type EndgameLesson,
} from '../data/endgameLessons';
import { getEndgameTakeaway } from '../data/endgameTakeaways';
import { StockfishClient } from '../engine/stockfish';
import { useI18n } from '../i18n';
import type { UserSettings } from '../storage/settings';
import {
  loadEndgameProgress,
  loadPositionalProgress,
  loadTacticsProgress,
  markEndgameLessonCompleted,
} from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { POSITIONAL_STUDIES } from '../data/positionalStudies';
import { TACTICS_LESSONS } from '../data/tacticsLessons';
import { PromotionModal } from './PromotionModal';
import { EndgameProgressStrip } from './lessons/EndgameProgressStrip';
import { PracticalRulesDrawer } from './lessons/PracticalRulesDrawer';
import {
  filterEndgameLessons,
  pickRandomUnfinishedLesson,
  pickRecommendedEndgameLesson,
  summarizeEndgameProgress,
  type EndgameFormatFilter,
  type EndgameGoalFilter,
  type EndgameSideFilter,
} from '../utils/endgameFilter';

const PositionalStudyPanel = lazy(() =>
  import('./PositionalStudyPanel').then((m) => ({ default: m.PositionalStudyPanel }))
);

const TacticsLessonPanel = lazy(() =>
  import('./TacticsLessonPanel').then((m) => ({ default: m.TacticsLessonPanel }))
);

interface EndgameTrainerViewProps {
  settings: UserSettings;
  atlasId?: string;
  openCourse?: (id: string) => void;
  initialTab?: 'endgame' | 'positional' | 'tactics' | 'atlas';
  initialPositionalId?: string;
  onBack: () => void;
  onOpenSettings: () => void;
  onAnalyze: (
    fen: string,
    pgn: string,
    color: 'w' | 'b',
    source?: { tab: 'endgame' | 'positional'; positionalId?: string }
  ) => void;
  onPlayFromFen?: (fen: string, color?: 'w' | 'b', title?: string) => void;
  onLessonCompleted?: () => void;
}

interface TablebaseResponse {
  category?: 'win' | 'loss' | 'draw' | 'cursed-win' | 'blessed-loss' | 'unknown';
  dtz?: number | null;
  dtm?: number | null;
  moves?: Array<{ uci: string; san: string; category?: string; dtz?: number | null; dtm?: number | null }>;
}

function countBoardPieces(fen: string): number {
  return fen.split(' ')[0].replace(/[^pnbrqkPNBRQK]/g, '').length;
}

export function EndgameTrainerView({
  settings,
  atlasId, openCourse,
  initialTab = 'endgame',
  initialPositionalId,
  onBack,
  onOpenSettings,
  onAnalyze,
  onPlayFromFen,
  onLessonCompleted,
}: EndgameTrainerViewProps) {
  const { t, lang } = useI18n();
  const [studyTab, setStudyTab] = useState<'endgame' | 'positional' | 'tactics' | 'atlas'>(initialTab);
  const [positionalCompleted, setPositionalCompleted] = useState(
    () => POSITIONAL_STUDIES.filter((s) => loadPositionalProgress().completedIds.includes(s.id)).length
  );
  const [tacticsCompleted, setTacticsCompleted] = useState(
    () => TACTICS_LESSONS.filter((l) => loadTacticsProgress().completedIds.includes(l.id)).length
  );
  useEffect(() => {
    if (initialTab) setStudyTab(initialTab);
  }, [initialTab]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | EndgameCategory>('all');
  const en = lang === 'en';
  const [resume] = useState(loadLesson);
  const [lessonId, setLessonId] = useState(resume.lesson.id);
  const [moves, setMoves] = useState(resume.moves);
  const [sans, setSans] = useState(resume.sans);
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState<EndgameFormatFilter>('all');
  const [goalFilter, setGoalFilter] = useState<EndgameGoalFilter>('all');
  const [sideFilter, setSideFilter] = useState<EndgameSideFilter>('all');
  const [unfinished, setUnfinished] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(() => loadEndgameProgress());
  useGuidedProgress(() => {
    setProgress(loadEndgameProgress());
    setPositionalCompleted(loadPositionalProgress().completedIds.length);
    setTacticsCompleted(loadTacticsProgress().completedIds.length);
  });

  const lesson: EndgameLesson = useMemo(
    () => ENDGAME_LESSONS.find((l) => l.id === lessonId) ?? ENDGAME_LESSONS[0],
    [lessonId]
  );
  const lessonTakeaway = useMemo(() => getEndgameTakeaway(lesson), [lesson]);
  const [rulesDrawerOpen, setRulesDrawerOpen] = useState(false);
  const [showPracticalRule, setShowPracticalRule] = useState(false);

  const [fenHistory, setFenHistory] = useState(resume.fens);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const latestPly = fenHistory.length - 1;
  const activePly = viewPly !== null ? Math.min(Math.max(0, viewPly), latestPly) : latestPly;
  const isInspecting = activePly < latestPly;
  const currentFen = fenHistory[latestPly];
  const displayFen = fenHistory[activePly];
  const lastUci = activePly > 0 ? moves[activePly - 1] : undefined;
  const lastMove: [Key, Key] | undefined = lastUci
    ? [lastUci.slice(0,2) as Key, lastUci.slice(2,4) as Key] : undefined;
  const userMovesMade = Math.ceil(moves.length / 2);
  const [status, setStatus] = useState<'playing' | 'thinking' | 'completed'>('playing');
  const [analysis, setAnalysis] = useState<{ attempted: Move; expected?: Move }>();
  const [blunderWarning, setBlunderWarning] = useState<'lessons.blunderWinLost' | 'lessons.blunderDrawLost' | 'offline' | null>(null);
  const [blunderRefutation, setBlunderRefutation] = useState<{ uci?: string; san?: string; detail?: string } | null>(null);
  const [tbDetail, setTbDetail] = useState<{
    category?: string;
    dtz?: number | null;
    dtm?: number | null;
    altMoves?: string[];
  } | null>(null);
  const guide = useMemo(() => lessonGuide(lesson, currentFen, lang, status === 'completed'),
    [lesson, currentFen, lang, status]);
  const [hintMoveUci, setHintMoveUci] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const hintSan = useMemo(() => {
    if (!hintMoveUci) return null;
    try { return new Chess(currentFen).move(hintMoveUci).san; }
    catch { return null; }
  }, [currentFen, hintMoveUci]);
  const [showTextHint, setShowTextHint] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [evalSource, setEvalSource] = useState<'syzygy' | 'stockfish' | null>(null);
  const usedAssistanceRef = useRef(false);

  const sfRef = useRef<StockfishClient | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      sfRef.current?.terminate();
      sfRef.current = null;
    };
  }, []);

  const resetLesson = useCallback((target: EndgameLesson) => {
    abortRef.current?.abort();
    setFenHistory([target.fen]);
    setViewPly(null);
    setMoves([]);
    setSans([]);
    setStatus('playing');
    setBlunderWarning(null);
    setAnalysis(undefined);
    setBlunderRefutation(null);
    setTbDetail(null);
    setHintMoveUci(null);
    setHintLoading(false);
    setShowTextHint(false);
    setPendingPromo(null);
    setEvalSource(null);
    usedAssistanceRef.current = false;
    setResetSig((n) => n + 1);
  }, []);

  const selectLesson = (target: EndgameLesson) => {
    setLessonId(target.id);
    resetLesson(target);
    boardRef.current?.scrollIntoView({ block: 'start' });
  };

  useEffect(() => {
    if (status === 'completed') saveLesson(lessonId, []);
    else if (status === 'playing' && !blunderWarning && moves.length % 2 === 0) saveLesson(lessonId, moves);
  }, [moves, lessonId, status, blunderWarning]);

  const analyze = () => {
    const game = new Chess(lesson.fen);
    for (const uci of moves) game.move(uci);
    onAnalyze(lesson.fen, game.pgn(), lesson.playerColor);
  };

  const completeLesson = useCallback(
    (targetId: string) => {
      soundEngine.play('solved');
      const tier = usedAssistanceRef.current ? 'assisted' : 'clean';
      completedPractice('endgame:' + targetId, tier === 'assisted');
      const next = markEndgameLessonCompleted(targetId, tier);
      setProgress(next);
      setStatus('completed');
      onLessonCompleted?.();
    },
    [onLessonCompleted]
  );

  const evalDepth = Math.max(10, Math.min(16, settings.analysisDepth || 12));

  const evaluatePosition = useCallback(
    async (
      fen: string,
      signal: AbortSignal
    ): Promise<{
      bestMove: string;
      tbCategory?: TablebaseResponse['category'];
      dtz?: number | null;
      dtm?: number | null;
      altMoves?: string[];
      cpWhite?: number;
      mateWhite?: number;
    }> => {
      if (cloudAnalysisEnabled() && countBoardPieces(fen) <= 7) {
        const request = new AbortController();
        const abort = () => request.abort();
        const timeout = window.setTimeout(abort, 3500);
        signal.addEventListener('abort', abort, { once: true });
        try {
          const res = await fetch(
            `https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(fen)}`,
            { signal: request.signal }
          );
          if (res.ok) {
            const data = (await res.json()) as TablebaseResponse;
            if (data.moves?.[0]?.uci && data.category &&
                ['win','loss','draw','cursed-win','blessed-loss'].includes(data.category)) {
              new Chess(fen).move(data.moves[0].uci);
              const bestCat = data.moves[0].category;
              const altMoves = data.moves
                .slice(0, 4)
                .filter((m) => m.category === bestCat)
                .map((m) => m.san);
              if (!signal.aborted) {
                setEvalSource('syzygy');
                setTbDetail({
                  category: data.category,
                  dtz: data.dtz ?? data.moves[0].dtz ?? null,
                  dtm: data.dtm ?? data.moves[0].dtm ?? null,
                  altMoves,
                });
              }
              return {
                bestMove: data.moves[0].uci,
                tbCategory: data.category,
                dtz: data.dtz ?? data.moves[0].dtz ?? null,
                dtm: data.dtm ?? data.moves[0].dtm ?? null,
                altMoves,
              };
            }
          }
        } catch {
          if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        } finally {
          window.clearTimeout(timeout);
          signal.removeEventListener('abort', abort);
        }
      }

      if (!sfRef.current) sfRef.current = new StockfishClient();
      const ev = await sfRef.current.evaluateFen(fen, evalDepth, signal);
      if (!signal.aborted) {
        setEvalSource('stockfish');
        setTbDetail(null);
      }
      return {
        bestMove: ev.bestMove,
        cpWhite: ev.cp,
        mateWhite: ev.mate,
      };
    },
    [evalDepth]
  );

  const isBlunderAfterUserMove = (
    targetLesson: EndgameLesson,
    evalInfo: {
      cpWhite?: number;
      mateWhite?: number;
    }
  ): boolean => {
    if (targetLesson.playerColor === 'w') {
      if (targetLesson.goal === 'win') {
        if (evalInfo.mateWhite !== undefined) return evalInfo.mateWhite <= 0;
        if (evalInfo.cpWhite !== undefined) return evalInfo.cpWhite < 110;
      } else {
        if (evalInfo.mateWhite !== undefined) return evalInfo.mateWhite < 0;
        if (evalInfo.cpWhite !== undefined) return evalInfo.cpWhite < -200;
      }
    } else {
      if (targetLesson.goal === 'win') {
        if (evalInfo.mateWhite !== undefined) return evalInfo.mateWhite >= 0;
        if (evalInfo.cpWhite !== undefined) return evalInfo.cpWhite > -110;
      } else {
        if (evalInfo.mateWhite !== undefined) return evalInfo.mateWhite > 0;
        if (evalInfo.cpWhite !== undefined) return evalInfo.cpWhite > 200;
      }
    }
    return false;
  };

  const commitMove = useCallback(
    async (from: string, to: string, promo?: PromotionPiece) => {
      if (status !== 'playing' || blunderWarning) return;
      const probe = new Chess(currentFen);
      let played;
      try {
        played = probe.move({ from, to, ...(promo ? { promotion: promo } : {}) });
      } catch {
        setResetSig((n) => n + 1);
        return;
      }

      soundEngine.playForMove(played, probe.isCheck());
      const afterUserFen = probe.fen();
      const nextHistory = [...fenHistory, afterUserFen];
      const nextUserMoves = userMovesMade + 1;
      setFenHistory(nextHistory);
      setViewPly(null);
      abortRef.current?.abort();
      setMoves(prev => [...prev, played.lan]);
      setSans(prev => [...prev, played.san]);
      setHintMoveUci(null);
      setHintLoading(false);
      setShowTextHint(false);
      setBlunderWarning(null);
      setBlunderRefutation(null);
      setEvalSource(null);

      if (lesson.line) {
        setEvalSource('syzygy');
        const reply = drillAnswers(lesson.id,moves)?.[played.lan];
        if (reply === undefined) {
          usedAssistanceRef.current = true;
          setBlunderWarning(lesson.goal === 'win' ? 'lessons.blunderWinLost' : 'lessons.blunderDrawLost');
          setBlunderRefutation({
            detail:
              lesson.goal === 'win'
                ? en
                  ? 'Win → Draw/Loss shift: this move leaves the winning technique.'
                  : 'Kazanç → Beraberlik/Kayıp kayması: bu hamle kazanan tekniği bozuyor.'
                : en
                  ? 'Draw → Loss shift: this move allows the opponent to break through.'
                  : 'Beraberlik → Kayıp kayması: bu hamle rakibe kazanç şansı veriyor.',
          });
          return;
        }
        if (!reply) {
          completeLesson(lesson.id);
          return;
        }
        const controller = new AbortController();
        abortRef.current = controller;
        setStatus('thinking');
        await new Promise(resolve => setTimeout(resolve, 430));
        if (controller.signal.aborted) return;
        const defense = probe.move(reply);
        soundEngine.playForMove(defense,probe.isCheck());
        setFenHistory([...nextHistory,probe.fen()]);
        setMoves([...moves,played.lan,reply]);
        setSans(prev=>[...prev,defense.san]);
        if (probe.isGameOver()) completeLesson(lesson.id);
        else setStatus('playing');
        return;
      }

      // 1. Oyun bitti mi?
      if (probe.isCheckmate()) {
        completeLesson(lesson.id);
        return;
      }
      if (probe.isDraw() || repeats(nextHistory)) {
        if (lesson.goal === 'draw') {
          completeLesson(lesson.id);
        } else {
          usedAssistanceRef.current = true;
          setBlunderWarning('lessons.blunderWinLost');
        }
        return;
      }

      // 2. Rakibin cevabini + teorik değerlendirmeyi hesapla
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setStatus('thinking');

      try {
        const res = await evaluatePosition(afterUserFen, controller.signal);
        if (controller.signal.aborted) return;

        const exact = losesGoal(lesson, userMovesMade === 0 ? played.lan : '', res.tbCategory);
        if (exact === undefined && res.mateWhite === undefined && res.cpWhite === undefined) {
          throw new Error('Missing evaluation');
        }
        const isBlunder = exact ?? isBlunderAfterUserMove(lesson, res);
        if (isBlunder) {
          usedAssistanceRef.current = true;
          setBlunderWarning(
            lesson.goal === 'win' ? 'lessons.blunderWinLost' : 'lessons.blunderDrawLost'
          );
          let refSan: string | undefined;
          if (res.bestMove && res.bestMove.length >= 4) {
            try {
              const rBoard = new Chess(afterUserFen);
              refSan = rBoard.move({
                from: res.bestMove.slice(0, 2),
                to: res.bestMove.slice(2, 4),
                ...(res.bestMove[4] ? { promotion: res.bestMove[4] as PromotionPiece } : {}),
              }).san;
            } catch {
              // ignore
            }
          }
          const shiftText =
            lesson.goal === 'win'
              ? res.tbCategory === 'draw'
                ? en ? 'Syzygy: Win → Draw' : 'Syzygy: Kazanç → Beraberlik'
                : en ? 'Win → Lost advantage' : 'Kazanç → Üstünlük kaybedildi'
              : en ? 'Draw → Losing position' : 'Beraberlik → Kayıp konum';
          setBlunderRefutation({
            uci: res.bestMove,
            san: refSan,
            detail: shiftText,
          });
        }

        // Beraberlik dersi yeterince hamle dayanildiysa ve teorik beraberlik korunuyorsa tamamla
        const drawTarget = lesson.targetPliesToDraw ?? 10;
        if (lesson.goal === 'draw' && !isBlunder && nextUserMoves >= drawTarget) {
          completeLesson(lesson.id);
          return;
        }

        // Rakip hamlesini oyna
        const replyUci = res.bestMove;
        if (!replyUci || replyUci.length < 4) throw new Error('Missing reply');
        const oppChess = new Chess(afterUserFen);
        const oppMove = oppChess.move({
          from: replyUci.slice(0, 2),
          to: replyUci.slice(2, 4),
          ...(replyUci[4] ? { promotion: replyUci[4] as PromotionPiece } : {}),
        });
        soundEngine.playForMove(oppMove, oppChess.isCheck());
        const fullHistory = [...nextHistory, oppChess.fen()];
        setFenHistory(fullHistory);
        setMoves(prev => [...prev, oppMove.lan]);
        setSans(prev => [...prev, oppMove.san]);

        if (oppChess.isCheckmate()) {
          usedAssistanceRef.current = true;
          setBlunderWarning(
            lesson.goal === 'win' ? 'lessons.blunderWinLost' : 'lessons.blunderDrawLost'
          );
          setStatus('playing');
          return;
        }

        if (oppChess.isDraw() || repeats(fullHistory)) {
          if (lesson.goal === 'draw') {
            completeLesson(lesson.id);
            return;
          }
          usedAssistanceRef.current = true;
          setBlunderWarning('lessons.blunderWinLost');
        }
        setStatus('playing');
      } catch {
        if (!controller.signal.aborted) {
          setBlunderWarning('offline');
          setStatus('playing');
        }
      }
    },
    [status, blunderWarning, currentFen, moves, fenHistory, userMovesMade, lesson, completeLesson, evaluatePosition, en]
  );

  const handleBoardMove = (from: string, to: string) => {
    if (status !== 'playing' || blunderWarning || isInspecting) return;
    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    void commitMove(from, to);
  };

  function compareLastTurn() {
    // The automatic defence may already be on the board.
    const index = moves.length - (moves.length % 2 ? 1 : 2);
    if (index < 0) return;
    const before = fenHistory[index];
    const attempted = new Chess(before).move(moves[index]);
    const best = lesson.line
      ? Object.keys(drillAnswers(lesson.id, moves.slice(0, index)) ?? {})[0]
      : endgameRoots[before]?.best;
    setAnalysis({ attempted, expected: best ? new Chess(before).move(best) : undefined });
  }

  const handleUndoLastUserTurn = () => {
    if (fenHistory.length <= 1) return;
    abortRef.current?.abort();
    // Kullanicinin son hamlesine (2 yarim-hamle veya 1 yarim-hamle geri) don
    const backSteps =
      fenHistory.length >= 3 && new Chess(currentFen).turn() === lesson.playerColor ? 2 : 1;
    const sliced = fenHistory.slice(0, Math.max(1, fenHistory.length - backSteps));
    setFenHistory(sliced);
    setViewPly(null);
    setShowTextHint(false);
    setBlunderWarning(null);
    setAnalysis(undefined);
    setBlunderRefutation(null);
    setHintMoveUci(null);
    setHintLoading(false);
    setStatus('playing');
    setMoves(prev => prev.slice(0, -backSteps));
    setSans(prev => prev.slice(0, -backSteps));
    setPendingPromo(null);
    setEvalSource(null);
    setResetSig((n) => n + 1);
  };

  const handleShowHint = async () => {
    usedAssistanceRef.current = true;
    setShowTextHint(true);
    if (status !== 'playing' || hintLoading) return;
    if (lesson.line) {
      setHintMoveUci(Object.keys(drillAnswers(lesson.id,moves) ?? {})[0] ?? null);
      setEvalSource('syzygy');
      return;
    }
    if (!moves.length && endgameRoots[currentFen]) {
      setHintMoveUci(endgameRoots[currentFen].best);
      setEvalSource('syzygy');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setHintLoading(true);
    try {
      const res = await evaluatePosition(currentFen, controller.signal);
      if (!controller.signal.aborted && res.bestMove) {
        setHintMoveUci(res.bestMove);
      }
    } catch {
      // yoksay
    } finally {
      if (abortRef.current === controller) {
        setHintLoading(false);
      }
    }
  };

  const shortcutRef = useRef({
    hint: () => {},
    undo: () => {},
    reset: () => {},
    prevPly: () => {},
    nextPly: () => {},
    canHint: false,
    canUndo: false,
    hasHistory: false,
  });
  shortcutRef.current = {
    hint: () => { void handleShowHint(); },
    undo: handleUndoLastUserTurn,
    reset: () => resetLesson(lesson),
    prevPly: () => setViewPly((p) => Math.max(0, (p ?? latestPly) - 1)),
    nextPly: () =>
      setViewPly((p) => {
        if (p === null) return null;
        const nextIdx = p + 1;
        return nextIdx >= latestPly ? null : nextIdx;
      }),
    canHint: status === 'playing' && !hintLoading && !blunderWarning && !isInspecting,
    canUndo: fenHistory.length > 1 && status !== 'thinking',
    hasHistory: fenHistory.length > 1,
  };

  useEffect(() => {
    if (studyTab !== 'endgame') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || pendingPromo) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'ArrowLeft' && shortcutRef.current.hasHistory) {
        e.preventDefault();
        shortcutRef.current.prevPly();
        return;
      }
      if (e.key === 'ArrowRight' && shortcutRef.current.hasHistory) {
        e.preventDefault();
        shortcutRef.current.nextPly();
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'h' && shortcutRef.current.canHint) {
        e.preventDefault();
        shortcutRef.current.hint();
      } else if (key === 'z' && shortcutRef.current.canUndo) {
        e.preventDefault();
        e.stopPropagation();
        shortcutRef.current.undo();
      } else if (key === 'r') {
        e.preventDefault();
        shortcutRef.current.reset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [studyTab, pendingPromo]);

  const progressSummary = useMemo(
    () => summarizeEndgameProgress(ENDGAME_LESSONS, progress.completedIds),
    [progress.completedIds]
  );
  const pool = useMemo(
    () =>
      filterEndgameLessons(
        ENDGAME_LESSONS,
        progress.completedIds,
        {
          category: categoryFilter,
          format,
          goal: goalFilter,
          side: sideFilter,
          unfinished: false,
          query: '',
        },
        lang
      ),
    [progress.completedIds, categoryFilter, format, goalFilter, sideFilter, lang]
  );
  const filteredLessons = useMemo(
    () =>
      filterEndgameLessons(
        ENDGAME_LESSONS,
        progress.completedIds,
        {
          category: categoryFilter,
          format,
          goal: goalFilter,
          side: sideFilter,
          unfinished,
          query,
        },
        lang
      ),
    [progress.completedIds, categoryFilter, format, goalFilter, sideFilter, unfinished, query, lang]
  );
  const next = nextLesson(pool.length ? pool : ENDGAME_LESSONS, lesson.id, progress.completedIds);
  const title = en ? lesson.titleEn : lesson.titleTr;
  const color = lesson.playerColor === 'w' ? t('lobby.white') : t('lobby.black');
  const completedCount = progressSummary.done;
  const drillTotalSteps = useMemo(
    () => (lesson.line ? drillStepCount(lesson.id) : 3),
    [lesson.id, lesson.line]
  );

  const handlePickRecommended = () => {
    const picked = pickRecommendedEndgameLesson(ENDGAME_LESSONS, progress.completedIds, lesson.id);
    if (picked) selectLesson(picked);
  };
  const handlePickRandomUnfinished = () => {
    const picked = pickRandomUnfinishedLesson(ENDGAME_LESSONS, progress.completedIds, lesson.id);
    if (picked) selectLesson(picked);
  };

  const arrows: DrawShape[] = useMemo(() => {
    if (blunderWarning && blunderRefutation?.uci && blunderRefutation.uci.length >= 4) {
      return [
        {
          orig: blunderRefutation.uci.slice(0, 2) as Key,
          dest: blunderRefutation.uci.slice(2, 4) as Key,
          brush: 'red',
        },
      ];
    }
    if (hintMoveUci && hintMoveUci.length >= 4) {
      return [
        {
          orig: hintMoveUci.slice(0, 2) as Key,
          dest: hintMoveUci.slice(2, 4) as Key,
          brush: 'green',
        },
      ];
    }
    if (activePly === 0 && lesson.annotations?.length) {
      return lesson.annotations.map((a) => ({
        orig: a.orig as Key,
        ...(a.dest ? { dest: a.dest as Key } : {}),
        brush: a.brush,
      }));
    }
    return [];
  }, [blunderWarning, blunderRefutation, hintMoveUci, activePly, lesson.annotations]);

  const coreLessons = useMemo(() => filteredLessons.filter((l) => !l.line), [filteredLessons]);
  const drillLessons = useMemo(() => filteredLessons.filter((l) => Boolean(l.line)), [filteredLessons]);
  const useCurriculumGroups = format === 'all' && !query.trim() && coreLessons.length > 0 && drillLessons.length > 0;

  const renderLessonRow = (item: EndgameLesson) => {
    const isDone = progress.completedIds.includes(item.id);
    const tier = progress.mastery?.[item.id];
    const active = item.id === lesson.id;
    return (
      <button
        key={item.id}
        type="button"
        aria-current={active ? 'step' : undefined}
        onClick={() => selectLesson(item)}
        className={`p-2.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
          active
            ? 'bg-ana/15 border-ana text-metin'
            : 'bg-zemin border-cizgi hover:border-ana/50 text-metin'
        }`}
      >
        <div className="min-w-0 space-y-0.5">
          <div className="font-bold">
            {ENDGAME_LESSONS.indexOf(item) + 1}. {lang === 'en' ? item.titleEn : item.titleTr}
          </div>
          <div className="text-[10px] text-metin-soluk">
            {item.goal === 'win' ? t('lessons.goalWin') : t('lessons.goalDraw')} •{' '}
            {item.playerColor === 'w' ? t('lobby.white') : t('lobby.black')}
          </div>
        </div>
        {isDone && (
          <span
            className={`shrink-0 mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold ${
              tier === 'assisted' ? 'text-safran' : 'text-ana'
            }`}
            title={
              tier === 'assisted'
                ? en ? 'Completed with help' : 'Yardımla tamamlandı'
                : en ? 'Clean mastery' : 'Yardımsız ustalık'
            }
          >
            <CheckCircle2 className="w-4 h-4" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="lessons-studio min-h-screen bg-zemin text-metin flex flex-col">
      <header className="sticky top-0 z-10 bg-yuzey/95 backdrop-blur border-b border-cizgi px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <PageHeader
            icon={<GraduationCap className="hidden sm:block w-4 h-4 text-safran shrink-0" />}
            title={<>
              <span className="hidden sm:inline truncate">{t('lessons.title')}</span>
              <span className="sm:hidden truncate">{
                studyTab === 'atlas' ? uiText('Piyon atlası', 'Pawn atlas')
                  : studyTab === 'tactics' ? uiText('Taktik', 'Tactics')
                    : studyTab === 'positional' ? uiText('Konumsal', 'Plans')
                      : uiText('Oyunsonu', 'Endgames')
              }</span>
            </>}
            description={<span className="hidden sm:block truncate">{t('lessons.subtitle')}</span>}
          />
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRulesDrawerOpen(true)}
            title={uiText('Pratik kurallar', 'Practical rules')}
            className="px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/45 hover:bg-safran/25 text-safran text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <BookMarked className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{en ? 'Practical rules' : 'Pratik kurallar'}</span>
            <span className="max-[430px]:sr-only sm:hidden">{en ? 'Rules' : 'Kurallar'}</span>
          </button>
          <span className="px-1 sm:px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi font-mono text-xs font-bold text-ana tabular">
            {studyTab === 'atlas' ? '12' : studyTab === 'positional'
              ? `${positionalCompleted}/${POSITIONAL_STUDIES.length}`
              : studyTab === 'tactics'
                ? `${tacticsCompleted}/${TACTICS_LESSONS.length}`
                : `${completedCount}/${ENDGAME_LESSONS.length}`}
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={t('nav.settings')}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 pt-3">
        <div className="choice-bar lesson-switch" role="group" aria-label={en ? 'Study mode' : 'Çalışma türü'}>
          <button
            type="button"
            aria-pressed={studyTab === 'endgame'}
            onClick={() => setStudyTab('endgame')}
            className={`min-h-10 px-2 rounded-lg transition-colors ${
              studyTab === 'endgame'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            {en ? `Endgames & technique (${ENDGAME_LESSONS.length})` : `Oyunsonu ve teknik (${ENDGAME_LESSONS.length})`}
          </button>
          <button
            type="button"
            aria-pressed={studyTab === 'tactics'}
            onClick={() => setStudyTab('tactics')}
            className={`min-h-10 px-2 rounded-lg transition-colors ${
              studyTab === 'tactics'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            {en ? `Tactics & patterns (${TACTICS_LESSONS.length})` : `Taktik & mat kalıpları (${TACTICS_LESSONS.length})`}
          </button>
          <button
            type="button"
            aria-pressed={studyTab === 'positional'}
            onClick={() => setStudyTab('positional')}
            className={`min-h-10 px-2 rounded-lg transition-colors ${
              studyTab === 'positional'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            {en ? `Positional plans (${POSITIONAL_STUDIES.length})` : `Konumsal planlar (${POSITIONAL_STUDIES.length})`}
          </button>
          <button aria-pressed={studyTab === 'atlas'} onClick={() => setStudyTab('atlas')}>{en ? 'Pawn atlas' : 'Piyon atlası'}</button>
        </div>
        <LessonLauncher />
        {studyTab === 'endgame' && (
          <div className="lesson-workshop kart flex flex-wrap items-center justify-between gap-2 p-3 mb-3">
            <div className="flex-1 min-w-44">
              <h2 className="baslik-bolum">{en ? 'Endgame workshop' : 'Oyun sonu atölyesi'}</h2>
              <p className="aciklama">{en
                ? 'Compare two plans on the same board. Try the technique, then practise the replies.'
                : 'Aynı konumda iki planı karşılaştır. Tekniği uygula, sonra rakibin yanıtlarını çalış.'}</p>
            </div>
            <LessonLauncher group="methods" />
          </div>
        )}
      </div>

      {studyTab === 'atlas' ? <PawnAtlas initial={atlasId} open={openCourse} /> : studyTab === 'tactics' ? (
        <Suspense fallback={<div className="max-w-6xl mx-auto p-6 text-center text-xs text-metin-soluk">{en ? 'Loading…' : 'Yükleniyor…'}</div>}>
          <TacticsLessonPanel
            settings={settings}
            onProgressChange={(count) => {
              setTacticsCompleted(count);
              onLessonCompleted?.();
            }}
            onAnalyze={(fen, pgn, col) => onAnalyze(fen, pgn, col)}
            onPlayFromFen={onPlayFromFen}
          />
        </Suspense>
      ) : studyTab === 'positional' ? (
        <Suspense fallback={<div className="max-w-6xl mx-auto p-6 text-center text-xs text-metin-soluk">{en ? 'Loading…' : 'Yükleniyor…'}</div>}>
          <PositionalStudyPanel
            settings={settings}
            initialStudyId={initialPositionalId}
            onProgressChange={setPositionalCompleted}
            onAnalyze={(fen, pgn, col, studyId) =>
              onAnalyze(fen, pgn, col, { tab: 'positional', positionalId: studyId })
            }
            onPlayFromFen={onPlayFromFen}
          />
        </Suspense>
      ) : (
      <main className="flex-1 w-full max-w-6xl mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        <div ref={boardRef} className="min-w-0 space-y-2 scroll-mt-20 lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="lesson-heading min-w-0">
              <div className="text-sm font-semibold text-ana">{color} · {lesson.goal === 'win' ? t('lessons.goalWin') : t('lessons.goalDraw')}</div>
              <h2 className="baslik-bolum truncate">{title}</h2>
            </div>
            <button type="button" className="lesson-jump text-xs font-bold text-ana px-2 min-h-10 rounded-xl border border-ana/40"
              onClick={() => listRef.current?.scrollIntoView({block:'start'})}>{en ? 'Lessons' : 'Dersler'} ↓</button>
          </div>
          <LessonLauncher initial={'endgame:' + lesson.id} />
          {lesson.line && (() => {
            const doneSteps = status === 'completed'
              ? drillTotalSteps
              : Math.min(drillTotalSteps, Math.max(0, userMovesMade - Number(Boolean(blunderWarning))));
            return (
              <div className="flex items-center gap-2 text-xs text-ana font-bold">
                <span>{en ? 'Your moves' : 'Hamlelerin'}</span>
                {Array.from({ length: drillTotalSteps }, (_, idx) => idx + 1).map((n) => (
                  <span key={n} className={'h-2 flex-1 rounded-full ' + (n <= doneSteps ? 'bg-ana' : 'bg-cizgi')} />
                ))}
                <span>{doneSteps} / {drillTotalSteps}</span>
              </div>
            );
          })()}
          <BoardStage
            compact
            board={
              <Board
                fill
                fen={displayFen}
                orientation={lesson.playerColor === 'w' ? 'white' : 'black'}
                theme={settings.boardTheme}
                lastMove={lastMove}
                movableColor={
                  status === 'playing' && !blunderWarning && !isInspecting
                    ? (lesson.playerColor === 'w' ? 'white' : 'black')
                    : undefined
                }
                arrows={isInspecting ? [] : arrows}
                resetSignal={resetSig}
                onMove={handleBoardMove}
              />
            }
            overlay={
              pendingPromo ? (
                <PromotionModal
                  color={lesson.playerColor}
                  onSelect={(piece) => {
                    const p = pendingPromo;
                    setPendingPromo(null);
                    void commitMove(p.from, p.to, piece);
                  }}
                  onCancel={() => {
                    setPendingPromo(null);
                    setResetSig((n) => n + 1);
                  }}
                />
              ) : undefined
            }
          />

          <div className="flex flex-wrap gap-2 text-xs [&>button]:min-h-11">
            <button
              type="button"
              disabled={status !== 'playing' || hintLoading || !!blunderWarning || isInspecting}
              onClick={handleShowHint}
              className="flex-1 py-2 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Lightbulb className="w-3.5 h-3.5 text-safran" />{' '}
              {hintLoading ? '...' : uiText('İpucu','Hint')}
            </button>
            <button
              type="button"
              disabled={fenHistory.length <= 1 || status === 'thinking'}
              onClick={handleUndoLastUserTurn}
              className="flex-1 py-2 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Undo2 className="w-3.5 h-3.5 text-ana" /> {uiText('Geri al','Undo')}
            </button>
            <button
              type="button"
              onClick={() => resetLesson(lesson)}
              className="py-2 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-metin-soluk" /> {uiText('Sıfırla','Reset')}
            </button>
          </div>
          {status === 'playing' && !blunderWarning && !isInspecting && !pendingPromo && (
            <div className="bg-yuzey border border-cizgi rounded-xl p-2.5">
              <KeyboardMoveInput
                key={`${lesson.id}-${currentFen}`}
                fen={currentFen}
                onPlayMove={(from, to, promo) => {
                  void commitMove(from, to, promo);
                }}
              />
            </div>
          )}
          <div role="status" className="text-center text-xs font-semibold text-ana">
            {isInspecting
              ? (
                <button
                  type="button"
                  onClick={() => setViewPly(null)}
                  className="underline hover:opacity-80"
                >
                  {en
                    ? `Viewing move ${activePly}/${latestPly} · Return to current position`
                    : `${activePly}/${latestPly}. hamle inceleniyor · Güncel konuma dön`}
                </button>
              )
              : status === 'thinking' ? t('lessons.thinking')
              : status === 'completed' ? t('lessons.completedBadge')
              : blunderWarning ? uiText('Hamleni geri alıp yeniden dene.', 'Undo and try again.')
              : hintSan ? uiText('Öneri', 'Hint') + ' · ' + hintSan
              : lesson.line && moves.length ? uiText('Rakibin cevabı','Opponent played')+' · '+sans[sans.length-1] : null}
          </div>
        </div>

        <div className="space-y-3 min-w-0">
          <div className="lesson-plan kart p-4 space-y-2.5 text-sm">
            <StudyArt scene="lesson"/>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-base">{en ? 'Lesson plan' : 'Ders planı'}</strong>
              <div className="flex items-center gap-1.5 flex-wrap">
                {evalSource && (
                  <span className="text-xs font-semibold text-ana">
                    {evalSource === 'syzygy' ? 'Syzygy' : (en ? 'Stockfish estimate' : 'Stockfish tahmini')}
                  </span>
                )}
                {tbDetail && (tbDetail.dtm !== null && tbDetail.dtm !== undefined
                  ? (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-ana/15 text-ana font-bold">
                      DTM {Math.abs(tbDetail.dtm)}
                    </span>
                  )
                  : tbDetail.dtz !== null && tbDetail.dtz !== undefined ? (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk">
                      DTZ {Math.abs(tbDetail.dtz)}
                    </span>
                  ) : null)}
              </div>
            </div>
            <p className="text-metin-soluk leading-relaxed">
              {lang === 'en' ? lesson.objectiveEn : lesson.objectiveTr}
            </p>
            {tbDetail?.altMoves && tbDetail.altMoves.length > 1 && showTextHint && (
              <div className="text-[11px] font-mono text-metin-soluk bg-zemin border border-cizgi rounded-lg px-2.5 py-1.5">
                Syzygy {en ? 'equal moves' : 'eşdeğer hamleler'}: {tbDetail.altMoves.join(', ')}
              </div>
            )}

            {sans.length > 0 && (
              <div className="rounded-xl bg-zemin px-2.5 py-2 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1 max-h-24 overflow-y-auto text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => setViewPly(0)}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      activePly === 0
                        ? 'bg-ana/20 text-ana font-bold'
                        : 'text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {en ? 'Start' : 'Başlangıç'}
                  </button>
                  {sans.map((san, idx) => {
                    const ply = idx + 1;
                    const at = idx + (lesson.playerColor === 'b' ? 1 : 0);
                    const prefix =
                      at % 2 === 0
                        ? `${Math.floor(at / 2) + 1}. `
                        : idx === 0
                          ? `${Math.floor(at / 2) + 1}… `
                          : '';
                    const isSelected = activePly === ply;
                    return (
                      <button
                        key={ply}
                        type="button"
                        onClick={() => setViewPly(ply === latestPly ? null : ply)}
                        className={`px-1.5 py-0.5 rounded transition-colors ${
                          isSelected
                            ? 'bg-ana/20 text-ana font-bold'
                            : 'text-metin-soluk hover:text-metin'
                        }`}
                      >
                        {prefix}{san}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {!lesson.line && lesson.goal === 'draw' && status !== 'completed' && (
              <p className="text-xs font-semibold text-ana">
                {lang === 'en' ? 'Hold the position for this many turns' : 'Beraberliği koruman gereken hamle sayısı'}
                {' · '}{Math.max(0, userMovesMade - (blunderWarning || status === 'thinking' ? 1 : 0))}/{lesson.targetPliesToDraw ?? 10}
              </p>
            )}
            {status !== 'thinking' && guide && !blunderWarning && (
              <div className="border-l-2 border-ana pl-3 text-sm leading-relaxed">
                <strong className="block text-ana">{status === 'completed'
                  ? (lesson.line ? uiText('Seriyi gözden geçir', 'Review your line') : uiText('Bir kez daha', 'Try it again')) : uiText('Hamleden önce', 'Before you move')}</strong>
                {guide}
              </div>
            )}
            {blunderWarning && status === 'playing' && new Chess(currentFen).isStalemate() &&
              <p className="text-sm">{guide}</p>}
            {showTextHint && !lesson.line && userMovesMade === 0 && (
              <div className="p-2.5 rounded-xl bg-yuzey-2 border border-safran/45 text-safran">
                {lang === 'en' ? lesson.hintEn : lesson.hintTr}
              </div>
            )}

            {showTextHint && !hintLoading && status === 'playing' && (
              <p role="status" className="text-sm text-safran">
                {hintSan
                  ? lang === 'en' ? `Consider ${hintSan}. What is the strongest reply?` : `${hintSan} hamlesini düşün. Rakibin en güçlü yanıtı ne olur?`
                  : uiText('Hamle önerisi alınamadı. Yeniden deneyebilirsin.', 'Move hint unavailable. Try again.')}
              </p>
            )}
            {blunderWarning && status !== 'completed' && (
              <div className="p-2.5 rounded-xl bg-safran/15 border border-safran/60 text-safran space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{blunderWarning === 'offline'
                      ? uiText('Savunma hamlesi hesaplanamadı. Geri alıp tekrar dene.', 'Could not calculate a reply. Undo and try again.')
                      : evalSource === 'stockfish' && userMovesMade > 1
                        ? uiText('Stockfish bu devam yolunda hedefin tehlikeye girdiğini tahmin ediyor.', 'Stockfish estimates this line puts your goal at risk.')
                        : t(blunderWarning)}</span>
                  </span>
                </div>
                {blunderRefutation && (blunderRefutation.detail || blunderRefutation.san) && (
                  <div className="text-xs text-metin bg-zemin/85 border border-cizgi rounded-lg px-2.5 py-1.5 flex flex-wrap items-center gap-2">
                    {blunderRefutation.detail && <span className="font-semibold text-tehlike">{blunderRefutation.detail}</span>}
                    {blunderRefutation.san && (
                      <span className="font-mono text-metin-soluk">
                        {en ? 'Refutation:' : 'Çürütme:'} <strong className="text-tehlike">{blunderRefutation.san}</strong>
                      </span>
                    )}
                  </div>
                )}
                {blunderWarning !== 'offline' && moves.length > 0 && status === 'playing' && (
                  <button className="btn btn-ikincil" onClick={compareLastTurn}>
                    {en ? 'Compare moves' : 'Hamleleri karşılaştır'}
                  </button>
                )}
                {analysis && <MistakeDialog {...analysis} close={() => setAnalysis(undefined)} />}
                {userMovesMade === 1 && blunderWarning !== 'offline' && (
                  <p className="text-metin text-sm leading-relaxed">{en ? lesson.hintEn : lesson.hintTr}</p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleUndoLastUserTurn();
                    if (lesson.line) {
                      setHintMoveUci(Object.keys(drillAnswers(lesson.id,moves.slice(0,-1)))[0]);
                      setEvalSource('syzygy');
                    } else if (userMovesMade === 1 && endgameRoots[lesson.fen]) {
                      setHintMoveUci(endgameRoots[lesson.fen].best);
                      setEvalSource('syzygy');
                    }
                    boardRef.current?.scrollIntoView({ block: 'start' });
                  }}
                  className="px-2.5 min-h-10 rounded-lg bg-safran text-safran-ustu font-bold text-xs"
                >
                  {lesson.line || userMovesMade === 1 ? uiText('İpucuyla tekrar dene', 'Retry with hint') : t('lessons.undoBtn')}
                </button>
              </div>
            )}

            {status !== 'completed' && (
              <div className="rounded-xl bg-zemin border border-cizgi overflow-hidden text-xs">
                <button
                  type="button"
                  aria-expanded={showPracticalRule}
                  onClick={() => setShowPracticalRule((v) => !v)}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-yuzey-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold text-ana">
                    <Sparkles className="w-3.5 h-3.5 text-safran shrink-0" />
                    <span>{en ? 'Practical rule · Remember this' : 'Pratik bilgi · Akılda kalsın'}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-metin-soluk">
                    {showPracticalRule ? (en ? 'Hide' : 'Gizle') : (en ? 'Show' : 'Göster')}
                  </span>
                </button>
                {showPracticalRule && (
                  <div className="px-3 pb-3 pt-1 space-y-1.5 border-t border-cizgi">
                    <strong className="block text-ana">
                      {en ? lessonTakeaway.mottoEn : lessonTakeaway.mottoTr}
                    </strong>
                    <p className="text-metin-soluk leading-relaxed">
                      {en ? lessonTakeaway.practicalRuleEn : lessonTakeaway.practicalRuleTr}
                    </p>
                    <p className="text-[11px] text-safran leading-relaxed">
                      <strong>{en ? 'Common mistake:' : 'En sık hata:'} </strong>
                      {en ? lessonTakeaway.commonMistakeEn : lessonTakeaway.commonMistakeTr}
                    </p>
                  </div>
                )}
              </div>
            )}

            {status === 'completed' && (
              <div className="p-3 rounded-xl bg-ana/15 border border-ana/50 text-ana space-y-2.5">
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {lesson.line ? uiText('Hedefi korudun!', 'You kept the result!') : lesson.goal === 'win' ? t('lessons.solvedWin') : t('lessons.solvedDraw')}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zemin/80 border border-cizgi">
                    {usedAssistanceRef.current
                      ? en ? 'Assisted' : 'Yardımlı'
                      : en ? 'Clean mastery' : 'Yardımsız ustalık'}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin/90 border border-cizgi text-xs space-y-1 text-metin">
                  <strong className="inline-flex items-center gap-1.5 text-ana">
                    <Sparkles className="w-3.5 h-3.5 text-safran shrink-0" />
                    <span>{en ? lessonTakeaway.mottoEn : lessonTakeaway.mottoTr}</span>
                  </strong>
                  <p className="text-metin-soluk leading-relaxed">
                    {en ? lessonTakeaway.practicalRuleEn : lessonTakeaway.practicalRuleTr}
                  </p>
                  <p className="text-[11px] text-safran leading-relaxed">
                    <strong>{en ? 'Avoid:' : 'Sık hata:'} </strong>
                    {en ? lessonTakeaway.commonMistakeEn : lessonTakeaway.commonMistakeTr}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectLesson(next)}
                  className="w-full py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <span>{t('lessons.nextLesson')} · {en ? next.titleEn : next.titleTr}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="flex-1 min-w-[180px] rounded-xl border border-cizgi bg-zemin hover:border-ana/50 text-sm min-h-11 px-3 font-bold text-ana transition-colors"
                disabled={status === 'thinking'}
                onClick={analyze}
              >
                {en ? 'Review with Stockfish & Maia' : 'Stockfish ve Maia ile incele'} →
              </button>
              {onPlayFromFen && (
                <button
                  type="button"
                  disabled={status === 'thinking'}
                  onClick={() => onPlayFromFen(displayFen, lesson.playerColor, title)}
                  className="flex-1 min-w-[160px] rounded-xl border border-safran/50 bg-safran/15 hover:bg-safran/25 text-sm min-h-11 px-3 font-bold text-safran transition-colors"
                >
                  {en ? 'Play vs Maia from here' : 'Maia ile buradan oyna'}
                </button>
              )}
            </div>
          </div>

          <EndgameProgressStrip
            summary={progressSummary}
            activeCategory={categoryFilter}
            onSelectCategory={setCategoryFilter}
            onPickRecommended={handlePickRecommended}
            onPickRandomUnfinished={handlePickRandomUnfinished}
            hasUnfinished={completedCount < ENDGAME_LESSONS.length}
          />

          <div ref={listRef} className="lesson-library kart p-3.5 space-y-3 scroll-mt-20">
            <div className="flex items-center justify-between gap-2">
              <h2 className="baslik-bolum">{en ? 'Lesson library' : 'Ders kitaplığı'}</h2>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={unfinished} onChange={e => setUnfinished(e.target.checked)} />
                {en ? 'Unfinished' : 'Tamamlanmayanlar'}
              </label>
            </div>
            <label className="flex items-center gap-2 px-3 rounded-xl bg-zemin border border-cizgi focus-within:border-ana">
              <Search size={16} className="text-metin-soluk" />
              <input className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none" type="search" value={query}
                aria-label={en ? 'Search lessons' : 'Ders ara'} placeholder={en ? 'Search lessons' : 'Ders ara'} onChange={e => setQuery(e.target.value)} />
            </label>
            <details>
              <summary>{en ? 'Filter by format, goal and color' : 'Tür, hedef ve renge göre filtrele'}
                {(format !== 'all' || goalFilter !== 'all' || sideFilter !== 'all') && <span className="text-ana"> · {en ? 'Active' : 'Etkin'}</span>}
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <select
                aria-label={en ? 'Lesson type' : 'Ders türü'}
                value={format}
                onChange={e => setFormat(e.target.value as EndgameFormatFilter)}
                className="bg-zemin rounded-lg p-2 min-h-10 border border-cizgi min-w-0"
              >
                <option value="all">{en ? 'All formats' : 'Tüm türler'}</option>
                <option value="long">
                  {en ? `Play to the goal · ${progressSummary.longTotal}` : `Hedefe kadar oyna · ${progressSummary.longTotal}`}
                </option>
                <option value="short">
                  {en ? `Technique sequences · ${progressSummary.shortTotal}` : `Teknik serileri · ${progressSummary.shortTotal}`}
                </option>
              </select>
              <select
                aria-label={en ? 'Lesson goal' : 'Ders hedefi'}
                value={goalFilter}
                onChange={e => setGoalFilter(e.target.value as EndgameGoalFilter)}
                className="bg-zemin rounded-lg p-2 min-h-10 border border-cizgi min-w-0"
              >
                <option value="all">{en ? 'All goals' : 'Tüm hedefler'}</option>
                <option value="win">{t('lessons.goalWin')}</option>
                <option value="draw">{t('lessons.goalDraw')}</option>
              </select>
              <select
                aria-label={en ? 'Side to play' : 'Oynayan taraf'}
                value={sideFilter}
                onChange={e => setSideFilter(e.target.value as EndgameSideFilter)}
                className="bg-zemin rounded-lg p-2 min-h-10 border border-cizgi min-w-0"
              >
                <option value="all">{en ? 'Both sides' : 'Her iki taraf'}</option>
                <option value="w">{t('lobby.white')}</option>
                <option value="b">{t('lobby.black')}</option>
              </select>
            </div>
            </details>
            <div className="flex items-center justify-between gap-2 text-xs text-metin-soluk">
              <span>{filteredLessons.length} {en ? 'lessons' : 'ders'}</span>
              <span className="hidden sm:inline font-mono text-[11px]">
                {en ? 'Shortcuts: H hint · Z undo · R reset' : 'Kısayol: H ipucu · Z geri al · R sıfırla'}
              </span>
            </div>
            <progress aria-label={t('lessons.title')} className="w-full h-1.5 rounded-full overflow-hidden accent-ana" value={completedCount} max={ENDGAME_LESSONS.length} />
            <div className="flex flex-wrap gap-1 text-[11px] font-semibold">
              {(
                [
                  { id: 'all', label: t('lessons.catAll') },
                  { id: 'basic_mates', label: t('lessons.catBasic') },
                  { id: 'pawn_endgames', label: t('lessons.catPawn') },
                  { id: 'rook_endgames', label: t('lessons.catRook') },
                  { id: 'practical', label: t('lessons.catPractical') },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={categoryFilter === cat.id} onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 min-h-9 rounded-lg border transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-ana text-ana-ustu border-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {!filteredLessons.length ? (
              <div className="lesson-results text-center py-3">
                <button
                  type="button"
                  className="text-ana text-sm"
                  onClick={() => {
                    setQuery('');
                    setFormat('all');
                    setGoalFilter('all');
                    setSideFilter('all');
                    setCategoryFilter('all');
                    setUnfinished(false);
                  }}
                >
                  {en ? 'No matching lessons · Clear filters' : 'Eşleşen ders yok · Filtreleri temizle'}
                </button>
              </div>
            ) : useCurriculumGroups ? (
              <div className="lesson-results space-y-2.5 max-h-[380px] overflow-y-auto pr-1 text-xs">
                <details open className="space-y-1.5">
                  <summary className="cursor-pointer font-bold text-metin-soluk hover:text-metin">
                    {en ? `Core Concepts (${coreLessons.length})` : `Temel Kavramlar (${coreLessons.length})`}
                  </summary>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {coreLessons.map(renderLessonRow)}
                  </div>
                </details>
                <details open className="space-y-1.5">
                  <summary className="cursor-pointer font-bold text-metin-soluk hover:text-metin">
                    {en ? `Technique Drills (${drillLessons.length})` : `Teknik Serileri (${drillLessons.length})`}
                  </summary>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {drillLessons.map(renderLessonRow)}
                  </div>
                </details>
              </div>
            ) : (
              <div className="lesson-results grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1 text-xs">
                {filteredLessons.map(renderLessonRow)}
              </div>
            )}
          </div>
        </div>
      </main>
      )}

      <PracticalRulesDrawer
        open={rulesDrawerOpen}
        onClose={() => setRulesDrawerOpen(false)}
        onJumpToLesson={(id) => {
          const target = ENDGAME_LESSONS.find((l) => l.id === id);
          if (!target) return;
          setStudyTab('endgame');
          setShowPracticalRule(true);
          selectLesson(target);
        }}
      />
    </div>
  );
}
