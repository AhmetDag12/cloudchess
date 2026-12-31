import { useGuidedProgress } from '../lessons/lessonProgress';
import { completedPractice } from '../../utils/lessonMemory';
import { LessonLauncher } from '../lessons/LessonLauncher';
import { RepertoireCard } from './RepertoireCard';
import { Cinema } from './Cinema';
import { StylePicker } from './StylePicker';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FlipHorizontal2,
  GraduationCap,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import type { PromotionPiece } from '../../../../shared/protocol';
import { Board } from '../Board';
import { BoardStage } from '../BoardStage';
import { PromotionModal } from '../PromotionModal';
import { useI18n } from '../../i18n';
import type { BoardTheme } from '../../storage/settings';
import {
  loadCourseProgress,
  markCourseChapterCompleted,
  type OpeningCourseProgress,
} from '../../storage/training';
import type { RepertoireEntry } from '../../storage/idb';
import { soundEngine } from '../../audio/sounds';
import { isLegalPromotion } from '../../utils/chessHelpers';
import {
  buildMixedCourseExam,
  courseChapterToRepertoireEntries,
  OPENING_COURSES,
  replayCourseChapter,
  type CourseArrow,
  type CourseDifficulty,
  type CourseExamCard,
  type CourseOpponentThreat,
  type OpeningCourse,
  type OpeningCourseChapter,
} from '../../data/openingCourses';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

interface OpeningCoursesPanelProps {
  tabBar: ReactNode;
  theme?: BoardTheme;
  courseTarget?: import('../../utils/courseDeviation').CourseTarget;
  initialCourseId?: string | null;
  onImportEntries: (entries: RepertoireEntry[], label: string) => Promise<void>;
  onPlayFromFen?: (fen: string) => void;
}

function toDrawShapes(arrows: CourseArrow[]): DrawShape[] {
  return arrows.map((a) => ({
    orig: a.orig as Key,
    ...(a.dest ? { dest: a.dest as Key } : {}),
    brush: a.brush,
  }));
}

const DIFFICULTY_LABELS: Record<CourseDifficulty, { tr: string; en: string; cls: string }> = {
  core: { tr: 'Temel', en: 'Core', cls: 'bg-ana/15 text-ana border-ana/35' },
  sharp: { tr: 'Keskin', en: 'Sharp', cls: 'bg-tehlike/15 text-tehlike border-tehlike/35' },
  master: { tr: 'Usta', en: 'Master', cls: 'bg-safran/15 text-safran border-safran/35' },
};

export function OpeningCoursesPanel({
  tabBar,
  theme,
  courseTarget,
  initialCourseId,
  onImportEntries,
  onPlayFromFen,
}: OpeningCoursesPanelProps) {
  const { lang } = useI18n();
  const en = lang === 'en';

  const [sideFilter, setSideFilter] = useState<'all' | 'w' | 'b'>('all');
  const [courseQuery, setCourseQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(initialCourseId ?? null);
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn');
  const [stepIdx, setStepIdx] = useState(0); // 0 = start before move 1, 1..N = after move N
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [showArrows, setShowArrows] = useState(true);
  const [activeThreat, setActiveThreat] = useState<CourseOpponentThreat | null>(null);
  const [previewPitfall, setPreviewPitfall] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importDoneLabel, setImportDoneLabel] = useState<string | null>(null);
  const [progress, setProgress] = useState<OpeningCourseProgress>(() => loadCourseProgress());
  useGuidedProgress(() => setProgress(loadCourseProgress()));

  // Quiz state
  const [quizPly, setQuizPly] = useState(0); // 0-indexed into replayed steps
  const [quizWrongSan, setQuizWrongSan] = useState<string | null>(null);
  const [quizHintShown, setQuizHintShown] = useState(false);
  const [quizUsedAssist, setQuizUsedAssist] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizResetSig, setQuizResetSig] = useState(0);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const completedSavedRef = useRef(false);

  // Mixed Course Exam state
  const [examDeck, setExamDeck] = useState<CourseExamCard[] | null>(null);
  const [examIdx, setExamIdx] = useState(0);
  const [examSolved, setExamSolved] = useState(false);
  const [examWrongSan, setExamWrongSan] = useState<string | null>(null);
  const [examHintShown, setExamHintShown] = useState(false);
  const [examCardAssisted, setExamCardAssisted] = useState(false);
  const [examCleanCount, setExamCleanCount] = useState(0);
  const [examDone, setExamDone] = useState(false);
  const [examResetSig, setExamResetSig] = useState(0);

  useEffect(() => {
    if (initialCourseId && OPENING_COURSES.some((c) => c.id === initialCourseId)) {
      setSelectedCourseId(initialCourseId);
      setSelectedChapterId(courseTarget?.chapterId ?? null);
      setStepIdx(courseTarget?.before ?? 0);
      setExamDeck(null);
      setAutoPlaying(false);
    }
  }, [initialCourseId, courseTarget]);

  const activeCourse: OpeningCourse | null = useMemo(() => {
    if (!selectedCourseId) return null;
    return OPENING_COURSES.find((c) => c.id === selectedCourseId) ?? null;
  }, [selectedCourseId]);

  const activeChapter: OpeningCourseChapter | null = useMemo(() => {
    if (!activeCourse || !selectedChapterId) return null;
    return activeCourse.chapters.find((ch) => ch.id === selectedChapterId) ?? null;
  }, [activeCourse, selectedChapterId]);

  const replayed = useMemo(
    () => (activeChapter ? replayCourseChapter(activeChapter) : []),
    [activeChapter]
  );

  // Preview board position when browsing catalog or course overview
  const overviewPreview = useMemo(() => {
    const course = activeCourse ?? OPENING_COURSES[0];
    if (!course) return { fen: START_FEN, shapes: [] as DrawShape[], lastMove: undefined as [Key, Key] | undefined };
    const ch = course.chapters[0];
    if (!ch) return { fen: START_FEN, shapes: [] as DrawShape[], lastMove: undefined };
    const steps = replayCourseChapter(ch);
    const idx = Math.min(steps.length, ch.tabiyaPly ?? steps.length) - 1;
    const s = steps[Math.max(0, idx)];
    if (!s) return { fen: START_FEN, shapes: [] as DrawShape[], lastMove: undefined };
    return {
      fen: s.fenAfter,
      shapes: toDrawShapes(s.arrows),
      lastMove: [s.from as Key, s.to as Key] as [Key, Key],
    };
  }, [activeCourse]);

  function openCourse(course: OpeningCourse) {
    setSelectedCourseId(course.id);
    setSelectedChapterId(null);
    setExamDeck(null);
    setAutoPlaying(false);
    setFlipped(false);
    setActiveThreat(null);
    setPreviewPitfall(false);
    setImportDoneLabel(null);
  }

  function openChapter(chapter: OpeningCourseChapter, startMode: 'learn' | 'quiz' = 'learn') {
    setSelectedChapterId(chapter.id);
    setExamDeck(null);
    setAutoPlaying(false);
    setMode(startMode);
    setStepIdx(1);
    setActiveThreat(null);
    setPreviewPitfall(false);
    setImportDoneLabel(null);
    resetQuiz();
  }

  function startMixedExam(course: OpeningCourse) {
    setSelectedChapterId(null);
    setAutoPlaying(false);
    setActiveThreat(null);
    setPreviewPitfall(false);
    const deck = buildMixedCourseExam(course, { maxCards: 12, shuffle: true });
    setExamDeck(deck);
    setExamIdx(0);
    setExamSolved(false);
    setExamWrongSan(null);
    setExamHintShown(false);
    setExamCardAssisted(false);
    setExamCleanCount(0);
    setExamDone(false);
    setPendingPromo(null);
    setExamResetSig((n) => n + 1);
  }

  function advanceExamCard() {
    if (!examDeck) return;
    if (examIdx + 1 >= examDeck.length) {
      setExamDone(true);
      return;
    }
    setExamIdx((i) => i + 1);
    setExamSolved(false);
    setExamWrongSan(null);
    setExamHintShown(false);
    setExamCardAssisted(false);
    setPendingPromo(null);
    setExamResetSig((n) => n + 1);
  }

  function resetQuiz() {
    setQuizPly(0);
    setQuizWrongSan(null);
    setQuizHintShown(false);
    setQuizUsedAssist(false);
    setQuizCompleted(false);
    setPendingPromo(null);
    setQuizResetSig((n) => n + 1);
    completedSavedRef.current = false;
  }

  const currentStep = stepIdx > 0 ? replayed[stepIdx - 1] ?? null : null;
  const activeExamCard = examDeck && !examDone ? examDeck[examIdx] ?? null : null;

  // Clear threat / pitfall preview whenever step changes
  useEffect(() => {
    setActiveThreat(null);
    setPreviewPitfall(false);
  }, [stepIdx, selectedChapterId, mode]);

  // Auto-play guided tour in Learn mode (2.8s per ply)
  useEffect(() => {
    if (!autoPlaying || !activeChapter || mode !== 'learn') return;
    if (stepIdx >= replayed.length) {
      setAutoPlaying(false);
      return;
    }
    const id = window.setInterval(() => {
      setStepIdx((cur) => {
        if (cur + 1 >= replayed.length) {
          setAutoPlaying(false);
          return replayed.length;
        }
        return cur + 1;
      });
    }, 2800);
    return () => window.clearInterval(id);
  }, [autoPlaying, activeChapter, mode, stepIdx, replayed.length]);

  // Keyboard navigation in Learn mode
  useEffect(() => {
    if (!activeChapter || mode !== 'learn') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || target.closest('input,select,textarea,[role=dialog]'))) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setAutoPlaying(false);
        setStepIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setAutoPlaying(false);
        setStepIdx((i) => Math.min(replayed.length, i + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeChapter, mode, replayed.length]);

  // Quiz auto-play opponent moves
  const quizStep = activeChapter && mode === 'quiz' ? replayed[quizPly] ?? null : null;
  const isUserQuizTurn = Boolean(activeCourse && quizStep && quizStep.mover === activeCourse.side);

  useEffect(() => {
    if (!activeChapter || !activeCourse || mode !== 'quiz' || quizCompleted) return;
    if (!quizStep) {
      setQuizCompleted(true);
      if (!completedSavedRef.current) {
        completedSavedRef.current = true;
        completedPractice('opening:' + activeChapter.id, quizUsedAssist);
        const nextProg = markCourseChapterCompleted(
          activeChapter.id,
          quizUsedAssist ? 'assisted' : 'clean'
        );
        setProgress(nextProg);
      }
      return;
    }
    if (quizStep.mover !== activeCourse.side) {
      const timer = window.setTimeout(() => {
        soundEngine.play('move');
        setQuizPly((p) => p + 1);
      }, 480);
      return () => window.clearTimeout(timer);
    }
  }, [activeChapter, activeCourse, mode, quizStep, quizCompleted, quizUsedAssist]);

  function playExamMove(from: string, to: string, promo?: PromotionPiece) {
    if (!activeExamCard || examSolved || examDone) return;
    if (!promo && isLegalPromotion(activeExamCard.fenBefore, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    const uci = from + to + (promo ?? '');
    if (uci === activeExamCard.uci) {
      soundEngine.play('solved');
      setExamSolved(true);
      setExamWrongSan(null);
      if (!examCardAssisted) setExamCleanCount((c) => c + 1);
    } else {
      soundEngine.play('wrong');
      let badSan = `${from}-${to}`;
      try {
        const b = new Chess(activeExamCard.fenBefore);
        const m = b.move({ from: from as Square, to: to as Square, ...(promo ? { promotion: promo } : {}) });
        if (m) badSan = m.san;
      } catch {
        // ignore
      }
      setExamWrongSan(badSan);
      setExamCardAssisted(true);
      setExamResetSig((n) => n + 1);
    }
  }

  function playQuizMove(from: string, to: string, promo?: PromotionPiece) {
    if (examDeck && !examDone) {
      playExamMove(from, to, promo);
      return;
    }
    if (!quizStep || !isUserQuizTurn) return;
    if (!promo && isLegalPromotion(quizStep.fenBefore, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    const uci = from + to + (promo ?? '');
    if (uci === quizStep.uci) {
      soundEngine.play('solved');
      setQuizWrongSan(null);
      setQuizHintShown(false);
      setQuizPly((p) => p + 1);
    } else {
      soundEngine.play('wrong');
      let badSan = `${from}-${to}`;
      try {
        const b = new Chess(quizStep.fenBefore);
        const m = b.move({ from: from as Square, to: to as Square, ...(promo ? { promotion: promo } : {}) });
        if (m) badSan = m.san;
      } catch {
        // ignore
      }
      setQuizWrongSan(badSan);
      setQuizUsedAssist(true);
      setQuizResetSig((n) => n + 1);
    }
  }

  // Compute live board state (FEN, lastMove, arrows, orientation)
  const boardView = useMemo(() => {
    const baseSide = activeCourse?.side ?? 'b';
    const orientation: 'white' | 'black' =
      (baseSide === 'w') !== flipped ? 'white' : 'black';

    if (activeCourse && examDeck) {
      if (!activeExamCard) {
        return {
          fen: overviewPreview.fen,
          lastMove: overviewPreview.lastMove,
          arrows: showArrows ? overviewPreview.shapes : [],
          orientation,
          movableColor: undefined as 'white' | 'black' | undefined,
        };
      }
      const arrows: DrawShape[] = [];
      if (examSolved && showArrows) {
        arrows.push(...toDrawShapes(activeExamCard.arrows));
      } else if (examHintShown) {
        arrows.push({
          orig: activeExamCard.from as Key,
          dest: activeExamCard.to as Key,
          brush: 'green',
        });
      }
      return {
        fen: examSolved ? activeExamCard.fenAfter : activeExamCard.fenBefore,
        lastMove: examSolved
          ? ([activeExamCard.from as Key, activeExamCard.to as Key] as [Key, Key])
          : undefined,
        arrows,
        orientation,
        movableColor: examSolved
          ? undefined
          : activeCourse.side === 'w'
            ? ('white' as const)
            : ('black' as const),
      };
    }

    if (!activeChapter || !activeCourse) {
      return {
        fen: overviewPreview.fen,
        lastMove: overviewPreview.lastMove,
        arrows: showArrows ? overviewPreview.shapes : [],
        orientation,
        movableColor: undefined as 'white' | 'black' | undefined,
      };
    }

    if (mode === 'quiz') {
      const prev = quizPly > 0 ? replayed[quizPly - 1] : null;
      const fen = quizStep ? quizStep.fenBefore : prev?.fenAfter ?? START_FEN;
      const lastMove: [Key, Key] | undefined = prev
        ? [prev.from as Key, prev.to as Key]
        : undefined;
      const arrows: DrawShape[] = [];
      if (quizHintShown && quizStep) {
        arrows.push({
          orig: quizStep.from as Key,
          dest: quizStep.to as Key,
          brush: 'green',
        });
      } else if (quizCompleted && prev && showArrows) {
        arrows.push(...toDrawShapes(prev.arrows));
      }
      return {
        fen,
        lastMove,
        arrows,
        orientation,
        movableColor: isUserQuizTurn
          ? activeCourse.side === 'w'
            ? ('white' as const)
            : ('black' as const)
          : undefined,
      };
    }

    // Learn mode
    if (!currentStep) {
      return {
        fen: START_FEN,
        lastMove: undefined,
        arrows: [],
        orientation,
        movableColor: undefined,
      };
    }

    // Threat preview (plays the opponent's threat SAN on top of currentStep.fenAfter)
    if (activeThreat) {
      try {
        const b = new Chess(currentStep.fenAfter);
        const m = b.move(activeThreat.san, { strict: true });
        return {
          fen: m.after,
          lastMove: [m.from as Key, m.to as Key] as [Key, Key],
          arrows: showArrows ? toDrawShapes(activeThreat.arrows) : [],
          orientation,
          movableColor: undefined,
        };
      } catch {
        // fallback to normal view
      }
    }

    // Pitfall preview (plays the bad SAN on top of currentStep.fenBefore)
    if (previewPitfall && currentStep.pitfall) {
      try {
        const b = new Chess(currentStep.fenBefore);
        const m = b.move(currentStep.pitfall.badSan, { strict: true });
        return {
          fen: m.after,
          lastMove: [m.from as Key, m.to as Key] as [Key, Key],
          arrows:
            showArrows && currentStep.pitfall.arrows
              ? toDrawShapes(currentStep.pitfall.arrows)
              : [],
          orientation,
          movableColor: undefined,
        };
      } catch {
        // fallback
      }
    }

    return {
      fen: currentStep.fenAfter,
      lastMove: [currentStep.from as Key, currentStep.to as Key] as [Key, Key],
      arrows: showArrows ? toDrawShapes(currentStep.arrows) : [],
      orientation,
      movableColor: undefined,
    };
  }, [
    activeCourse,
    activeChapter,
    examDeck,
    activeExamCard,
    examSolved,
    examHintShown,
    flipped,
    overviewPreview,
    showArrows,
    mode,
    quizPly,
    replayed,
    quizStep,
    quizHintShown,
    quizCompleted,
    isUserQuizTurn,
    currentStep,
    activeThreat,
    previewPitfall,
  ]);

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return OPENING_COURSES.filter((c) => {
      if (sideFilter !== 'all' && c.side !== sideFilter) return false;
      if (!q) return true;
      const haystack = `${c.eco} ${c.titleTr} ${c.titleEn} ${c.taglineTr} ${c.taglineEn} ${c.ecoFamilies.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [sideFilter, courseQuery]);

  const totalChapters = useMemo(
    () => OPENING_COURSES.reduce((sum, c) => sum + c.chapters.length, 0),
    []
  );
  const completedTotal = useMemo(
    () =>
      OPENING_COURSES.reduce(
        (sum, c) =>
          sum + c.chapters.filter((ch) => progress.completedChapterIds.includes(ch.id)).length,
        0
      ),
    [progress.completedChapterIds]
  );

  async function handleImportChapter(course: OpeningCourse, chapter: OpeningCourseChapter) {
    setImporting(true);
    setImportDoneLabel(null);
    try {
      const entries = courseChapterToRepertoireEntries(course, chapter, lang);
      await onImportEntries(entries, en ? chapter.titleEn : chapter.titleTr);
      setImportDoneLabel(
        en
          ? `${entries.length} moves added to your FSRS repertoire.`
          : `${entries.length} hamle FSRS repertuarına eklendi.`
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleImportFullCourse(course: OpeningCourse) {
    setImporting(true);
    setImportDoneLabel(null);
    try {
      const entries = course.chapters.flatMap((ch) =>
        courseChapterToRepertoireEntries(course, ch, lang)
      );
      await onImportEntries(entries, en ? course.titleEn : course.titleTr);
      setImportDoneLabel(
        en
          ? `Full course (${entries.length} cards) imported to FSRS repertoire!`
          : `Tüm kurs (${entries.length} kart) FSRS repertuarına aktarıldı!`
      );
    } finally {
      setImporting(false);
    }
  }

  const nextChapter = useMemo(() => {
    if (!activeCourse || !activeChapter) return null;
    const idx = activeCourse.chapters.findIndex((c) => c.id === activeChapter.id);
    if (idx < 0 || idx + 1 >= activeCourse.chapters.length) return null;
    return activeCourse.chapters[idx + 1];
  }, [activeCourse, activeChapter]);

  const [cinema, setCinema] = useState(false);
  if (cinema && activeCourse) return <Cinema course={activeCourse} close={() => setCinema(false)} />;

  return (
    <main className="studio-layout studio-list-first">
      {/* Left column: interactive board & controls */}
      <div className="studio-board space-y-2.5">
        <BoardStage
          compact
          board={
            <Board
              fill
              fen={boardView.fen}
              orientation={boardView.orientation}
              theme={theme}
              lastMove={boardView.lastMove}
              movableColor={boardView.movableColor}
              arrows={boardView.arrows}
              resetSignal={
                examDeck ? examResetSig : mode === 'quiz' ? quizResetSig : undefined
              }
              onMove={(from, to) => playQuizMove(from, to)}
            />
          }
          overlay={
            pendingPromo && activeCourse ? (
              <PromotionModal
                color={activeCourse.side}
                onSelect={(piece) => {
                  const p = pendingPromo;
                  setPendingPromo(null);
                  playQuizMove(p.from, p.to, piece);
                }}
                onCancel={() => setPendingPromo(null)}
              />
            ) : undefined
          }
        />

        {/* Board Controls */}
        <div className="studio-controls flex flex-wrap items-center gap-1.5 text-xs">
          {activeChapter && mode === 'learn' && (
            <>
              <button
                type="button"
                disabled={stepIdx <= 0}
                onClick={() => {
                  setAutoPlaying(false);
                  setStepIdx((i) => Math.max(0, i - 1));
                }}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {en ? 'Prev' : 'Önceki'}
              </button>
              <button
                type="button"
                disabled={stepIdx >= replayed.length}
                onClick={() => {
                  setAutoPlaying(false);
                  setStepIdx((i) => Math.min(replayed.length, i + 1));
                }}
                className="px-3 py-1.5 rounded-xl bg-ana text-ana-ustu font-semibold hover:bg-ana-hover disabled:opacity-40 inline-flex items-center gap-1"
              >
                {en ? 'Next' : 'Sonraki'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-pressed={autoPlaying}
                disabled={stepIdx >= replayed.length && !autoPlaying}
                onClick={() => {
                  if (!autoPlaying && stepIdx >= replayed.length) setStepIdx(0);
                  setAutoPlaying((v) => !v);
                }}
                className={`px-2.5 py-1.5 rounded-xl border inline-flex items-center gap-1 transition-colors disabled:opacity-40 ${
                  autoPlaying
                    ? 'bg-safran text-safran-ustu border-safran font-semibold'
                    : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoPlaying ? (en ? 'Pause' : 'Duraklat') : (en ? 'Auto-play' : 'Otomatik anlat')}</span>
              </button>
              <button
                type="button"
                disabled={stepIdx === 0 && !autoPlaying}
                onClick={() => {
                  setAutoPlaying(false);
                  setStepIdx(0);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 inline-flex items-center gap-1"
                aria-label={en ? 'Reset chapter' : 'Başa dön'}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            aria-pressed={showArrows}
            onClick={() => setShowArrows((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1 transition-colors ${
              showArrows
                ? 'bg-ana/15 border-ana/40 text-ana font-semibold'
                : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{en ? 'Arrows' : 'Oklar'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 inline-flex items-center gap-1 ml-auto"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5 text-ana" />
            <span>{en ? 'Flip' : 'Çevir'}</span>
          </button>
        </div>

        {/* Arrow Color Legend */}
        {showArrows && (
          <div className="kart px-3 py-2 text-[11px] text-metin-soluk flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-ana inline-block" />
              {en ? 'Our plan' : 'Bizim planımız'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-tehlike inline-block" />
              {en ? 'Opponent threat' : 'Rakip tehdidi'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-safran inline-block" />
              {en ? 'Key square' : 'Kritik kare'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full border border-ana bg-ana/30 inline-block" />
              {en ? 'Piece route / defense' : 'Taş rotası / savunma'}
            </span>
          </div>
        )}
      </div>

      {/* Right column: shared tabBar + Course Catalog / Overview / Player */}
      <div className="space-y-3 min-w-0">
        {tabBar}
        {!activeCourse && <StylePicker open={openCourse} />}

        {/* ================================================================ */}
        {/* VIEW 1: COURSE CATALOG                                          */}
        {/* ================================================================ */}
        {!activeCourse && (
          <div className="kart p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="baslik-bolum inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-ana" />
                  {en ? 'Opening masterclass courses' : 'Açılış ustalık kursları'}
                </h2>
                <p className="text-[11px] text-metin-soluk mt-0.5">
                  {en
                    ? 'Why each opening is played, move-by-move meaning, opponent threat arrows & active recall quizzes.'
                    : 'Her açılışın neden oynandığı, hamle hamle anlamı, oklarla rakip tehditleri ve aktif hatırlama testleri.'}
                </p>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-lg bg-ana/15 text-ana font-bold">
                {completedTotal}/{totalChapters} {en ? 'chapters' : 'bölüm'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    ['all', en ? 'All' : 'Tümü'],
                    ['w', en ? 'White' : 'Beyaz'],
                    ['b', en ? 'Black' : 'Siyah'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={sideFilter === val}
                    onClick={() => setSideFilter(val)}
                    className={`px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                      sideFilter === val
                        ? 'bg-ana text-ana-ustu border-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex-1 min-w-[160px] flex items-center gap-1.5 rounded-lg border border-cizgi bg-zemin px-2.5 focus-within:border-ana">
                <Search className="w-3.5 h-3.5 text-metin-soluk shrink-0" />
                <input
                  type="search"
                  aria-label={en ? 'Search courses' : 'Kurs ara'}
                  value={courseQuery}
                  onChange={(e) => setCourseQuery(e.target.value)}
                  placeholder={en ? 'Search course or ECO…' : 'Kurs veya ECO ara…'}
                  className="w-full min-w-0 py-1.5 bg-transparent text-xs outline-none text-metin"
                />
                {courseQuery && (
                  <button
                    type="button"
                    aria-label={en ? 'Clear search' : 'Aramayı temizle'}
                    onClick={() => setCourseQuery('')}
                    className="text-metin-soluk hover:text-metin"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {filteredCourses.length === 0 ? (
              <p className="text-xs text-metin-soluk py-4 text-center">
                {en ? 'No courses match your search.' : 'Aramana uyan kurs bulunamadı.'}
              </p>
            ) : (
            <div className="space-y-2.5">
              {filteredCourses.map((course) => {
                const doneCount = course.chapters.filter((ch) =>
                  progress.completedChapterIds.includes(ch.id)
                ).length;
                const diffMeta = DIFFICULTY_LABELS[course.difficulty];
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => openCourse(course)}
                    className="w-full text-left p-3 rounded-xl bg-zemin/80 border border-cizgi hover:border-ana/60 transition-colors space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-ana">
                            {course.eco}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk font-semibold">
                            {course.side === 'w'
                              ? en ? 'White' : 'Beyaz'
                              : en ? 'Black' : 'Siyah'}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${diffMeta.cls}`}>
                            {en ? diffMeta.en : diffMeta.tr}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran/15 text-safran font-semibold">
                            {course.chapters.length} {en ? 'chapters' : 'bölüm'}
                          </span>
                        </div>
                        <strong className="block text-sm text-metin mt-1">
                          {en ? course.titleEn : course.titleTr}
                        </strong>
                      </div>
                      <ArrowRight className="w-4 h-4 text-ana shrink-0 mt-1" />
                    </div>
                    <p className="text-xs text-metin-soluk leading-relaxed">
                      {en ? course.taglineEn : course.taglineTr}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex-1 h-1.5 rounded-full bg-yuzey-2 overflow-hidden">
                        <div
                          className="h-full bg-ana transition-all"
                          style={{
                            width: `${Math.round((doneCount / Math.max(1, course.chapters.length)) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-metin-soluk">
                        {doneCount}/{course.chapters.length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 2: COURSE OVERVIEW ("NEDEN OYNANIR?" + CHAPTERS)            */}
        {/* ================================================================ */}
        {activeCourse && !activeChapter && !examDeck && (
          <div className="kart p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedCourseId(null)}
                className="text-xs font-semibold text-metin-soluk hover:text-ana inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {en ? 'All courses' : 'Tüm kurslar'}
              </button>
              <span className="font-mono text-xs font-bold text-ana">
                {activeCourse.eco} · {activeCourse.side === 'w' ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah')}
              </span>
            </div>

            <div>
              <h2 className="baslik-bolum">
                {en ? activeCourse.titleEn : activeCourse.titleTr}
              </h2>
              <p className="text-xs text-metin-soluk mt-1 leading-relaxed">
                {en ? activeCourse.whyPlayEn : activeCourse.whyPlayTr}
              </p>
            </div>

            <LessonLauncher group={activeCourse.id} />

            {/* Strategic DNA Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-1">
                <strong className="ust-etiket">
                  {en ? 'Pawn structure' : 'Piyon yapısı'}
                </strong>
                <p className="text-metin-soluk leading-relaxed">
                  {en ? activeCourse.structureEn : activeCourse.structureTr}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-1">
                <strong className="ust-etiket">
                  {en ? 'Ideal piece homes' : 'İdeal taş kareleri'}
                </strong>
                <p className="text-metin-soluk leading-relaxed">
                  {en ? activeCourse.idealSquaresEn : activeCourse.idealSquaresTr}
                </p>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-safran/10 border border-safran/40 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-safran shrink-0 mt-0.5" />
              <div>
                <strong className="text-safran">{en ? 'Watch out:' : 'Dikkat et:'} </strong>
                <span className="text-metin">
                  {en ? activeCourse.watchOutEn : activeCourse.watchOutTr}
                </span>
              </div>
            </div>

            {/* Golden Rules ("Akılda Kalsın") */}
            <div className="space-y-1.5">
              <h3 className="baslik-alt inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-safran" />
                {en ? 'Golden rules to remember' : 'Akılda tutulacak altın kurallar'}
              </h3>
              <div className="grid grid-cols-1 gap-1.5">
                {activeCourse.goldenRules.map((rule, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-ana/5 border border-ana/25 text-xs space-y-0.5"
                  >
                    <strong className="text-ana block">
                      {idx + 1}. {en ? rule.titleEn : rule.titleTr}
                    </strong>
                    <p className="text-metin-soluk leading-relaxed">
                      {en ? rule.textEn : rule.textTr}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Chapter List */}
            <div className="space-y-1.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="baslik-alt inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-ana" />
                  {en ? 'Course chapters' : 'Kurs bölümleri'} ({activeCourse.chapters.length})
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startMixedExam(activeCourse)}
                    className="px-2.5 py-1 rounded-lg bg-safran/15 border border-safran/45 hover:bg-safran hover:text-safran-ustu text-[11px] font-bold text-safran inline-flex items-center gap-1 transition-colors"
                  >
                    <Shuffle className="w-3 h-3" />
                    {en ? 'Mixed course exam' : 'Karışık kurs sınavı'}
                  </button>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => handleImportFullCourse(activeCourse)}
                    className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana text-[11px] font-semibold text-metin inline-flex items-center gap-1"
                  >
                    <Save className="w-3 h-3 text-ana" />
                    {en ? 'Add full course to FSRS' : 'Tüm kursu FSRS’e ekle'}
                  </button>
                </div>
              </div>
              {importDoneLabel && (
                <div role="status" className="px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-[11px] text-ana font-medium">
                  ✓ {importDoneLabel}
                </div>
              )}
              <div className="space-y-1.5">
                {activeCourse.chapters.map((ch) => {
                  const done = progress.completedChapterIds.includes(ch.id);
                  const tier = progress.mastery?.[ch.id];
                  return (
                    <div
                      key={ch.id}
                      className="p-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/60 transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <strong className="text-xs text-metin block">
                            {en ? ch.titleEn : ch.titleTr}
                          </strong>
                          <p className="text-[11px] text-metin-soluk mt-0.5 leading-snug">
                            {en ? ch.summaryEn : ch.summaryTr}
                          </p>
                        </div>
                        {done && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-ana/15 text-ana text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            {tier === 'clean' ? (en ? 'Mastered' : 'Usta') : (en ? 'Done' : 'Tamam')}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openChapter(ch, 'learn')}
                          className="px-2.5 py-1.5 rounded-lg bg-ana text-ana-ustu text-[11px] font-bold inline-flex items-center gap-1 hover:bg-ana-hover"
                        >
                          <Compass className="w-3 h-3" />
                          {en ? 'Learn with arrows' : 'Oklarla öğren'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openChapter(ch, 'quiz')}
                          className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran text-[11px] font-semibold text-metin inline-flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 text-safran" />
                          {en ? 'Quiz me' : 'Kendini test et'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <RepertoireCard course={activeCourse} />
            <button className="btn btn-ana w-full" onClick={() => setCinema(true)}>
              {en ? 'Model game cinema' : 'Model maçlar sineması'}
            </button>
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 2b: INTERLEAVED MIXED COURSE EXAM                           */}
        {/* ================================================================ */}
        {activeCourse && examDeck && (
          <div className="kart p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setExamDeck(null)}
                className="text-xs font-semibold text-metin-soluk hover:text-ana inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {en ? activeCourse.titleEn : activeCourse.titleTr}
              </button>
              <span className="font-mono text-[11px] font-bold text-safran inline-flex items-center gap-1">
                <Shuffle className="w-3.5 h-3.5" />
                {examDone
                  ? `${examCleanCount}/${examDeck.length} ${en ? 'clean' : 'temiz'}`
                  : `${examIdx + 1}/${examDeck.length}`}
              </span>
            </div>

            {!examDone && activeExamCard ? (
              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-1.5">
                  <strong className="block text-metin">
                    {activeCourse.side === 'w'
                      ? en ? 'Find the key White course move:' : 'Beyazın kritik kurs hamlesini bul:'
                      : en ? 'Find the key Black course move:' : 'Siyahın kritik kurs hamlesini bul:'}
                  </strong>
                  <div className="font-mono text-[11px] text-metin-soluk flex flex-wrap items-center gap-1">
                    {activeExamCard.leadInSans.map((san, i) => (
                      <span key={`${i}-${san}`}>
                        {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ''}
                        {san}
                      </span>
                    ))}
                    <span className="px-1.5 py-0.5 rounded bg-safran/20 text-safran font-bold">?</span>
                  </div>
                </div>

                {examWrongSan && !examSolved && (
                  <div role="status" className="p-2 rounded-lg bg-tehlike/15 border border-tehlike/40 text-tehlike">
                    {en
                      ? `${examWrongSan} isn’t the key antidote here. Try again or show the hint arrow!`
                      : `${examWrongSan} buradaki ana yanıt değil. Tekrar dene veya ipucu okunu göster!`}
                  </div>
                )}

                {examHintShown && !examSolved && (
                  <div className="p-2 rounded-lg bg-safran/15 border border-safran/40 text-safran space-y-0.5">
                    <strong className="font-mono">{activeExamCard.san}</strong>
                    <p className="text-metin">{en ? activeExamCard.whyEn : activeExamCard.whyTr}</p>
                  </div>
                )}

                {examSolved ? (
                  <div className="p-3 rounded-xl bg-ana/15 border border-ana/50 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-ana font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span className="font-mono">{activeExamCard.san}</span>
                        <span>{en ? 'Correct!' : 'Doğru!'}</span>
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zemin border border-cizgi">
                        {examCardAssisted ? (en ? 'Assisted' : 'Yardımlı') : (en ? 'Clean' : 'Temiz')}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-metin-soluk">
                      {en ? activeExamCard.chapterTitleEn : activeExamCard.chapterTitleTr}
                    </p>
                    <p className="text-metin leading-relaxed">
                      {en ? activeExamCard.whyEn : activeExamCard.whyTr}
                    </p>
                    <button
                      type="button"
                      onClick={advanceExamCard}
                      className="px-3 py-1.5 rounded-lg bg-ana text-ana-ustu font-bold inline-flex items-center gap-1 hover:bg-ana-hover"
                    >
                      {examIdx + 1 >= examDeck.length
                        ? (en ? 'See exam summary' : 'Sınav özetini gör')
                        : (en ? 'Next question' : 'Sonraki soru')}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setExamHintShown(true);
                        setExamCardAssisted(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran text-safran font-semibold inline-flex items-center gap-1"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {en ? 'Show hint arrow' : 'İpucu okunu göster'}
                    </button>
                    <button
                      type="button"
                      onClick={advanceExamCard}
                      className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin font-semibold inline-flex items-center gap-1 ml-auto"
                    >
                      {en ? 'Skip' : 'Atla'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-ana/15 border border-ana/50 space-y-3 text-xs text-center">
                <CheckCircle2 className="w-7 h-7 text-ana mx-auto" />
                <div>
                  <strong className="text-sm text-metin block">
                    {en ? 'Mixed exam finished!' : 'Karışık sınav tamamlandı!'}
                  </strong>
                  <p className="text-metin-soluk mt-1">
                    {en
                      ? `You solved ${examCleanCount} of ${examDeck.length} positions cleanly across all chapters.`
                      : `Tüm bölümlerden karışık ${examDeck.length} konumun ${examCleanCount} tanesini yardımsız çözdün.`}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => startMixedExam(activeCourse)}
                    className="px-3 py-1.5 rounded-lg bg-ana text-ana-ustu font-bold inline-flex items-center gap-1"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    {en ? 'New mixed exam' : 'Yeni karışık sınav'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamDeck(null)}
                    className="px-3 py-1.5 rounded-lg bg-zemin border border-cizgi text-metin font-semibold"
                  >
                    {en ? 'Back to course' : 'Kursa dön'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* VIEW 3: INTERACTIVE CHAPTER PLAYER (LEARN + QUIZ)                */}
        {/* ================================================================ */}
        {activeCourse && activeChapter && (
          <div className="kart p-3.5 space-y-3">
            {/* Top breadcrumb + mode toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedChapterId(null)}
                className="text-xs font-semibold text-metin-soluk hover:text-ana inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {en ? activeCourse.titleEn : activeCourse.titleTr}
              </button>
              <div className="inline-flex rounded-lg bg-zemin border border-cizgi p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setMode('learn')}
                  aria-pressed={mode === 'learn'}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    mode === 'learn' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  {en ? 'Learn' : 'Öğren'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlaying(false);
                    setMode('quiz');
                    resetQuiz();
                  }}
                  aria-pressed={mode === 'quiz'}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    mode === 'quiz' ? 'bg-safran text-safran-ustu' : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  {en ? 'Quiz' : 'Test Et'}
                </button>
              </div>
            </div>

            <div>
              <h2 className="baslik-bolum">
                {en ? activeChapter.titleEn : activeChapter.titleTr}
              </h2>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                {en ? activeChapter.summaryEn : activeChapter.summaryTr}
              </p>
            </div>

            <LessonLauncher initial={'opening:' + activeChapter.id} />

            {/* LEARN MODE */}
            {mode === 'learn' && (
              <>
                {/* Clickable move strip */}
                <div className="rounded-xl bg-zemin border border-cizgi px-2.5 py-2 flex flex-wrap items-center gap-1 text-xs font-mono max-h-24 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoPlaying(false);
                      setStepIdx(0);
                    }}
                    className={`px-1.5 py-0.5 rounded ${
                      stepIdx === 0 ? 'bg-ana/20 text-ana font-bold' : 'text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {en ? 'Start' : 'Baş'}
                  </button>
                  {replayed.map((s) => (
                    <button
                      key={s.ply}
                      type="button"
                      onClick={() => {
                        setAutoPlaying(false);
                        setStepIdx(s.ply);
                      }}
                      className={`px-1.5 py-0.5 rounded transition-colors ${
                        stepIdx === s.ply
                          ? 'bg-ana text-ana-ustu font-bold'
                          : s.opponentThreats?.length
                            ? 'text-safran hover:bg-yuzey-2 font-semibold'
                            : 'text-metin hover:bg-yuzey-2'
                      }`}
                    >
                      {s.ply % 2 === 1 ? `${Math.ceil(s.ply / 2)}. ` : ''}
                      {s.san}
                      {s.opponentThreats?.length ? '!' : ''}
                    </button>
                  ))}
                </div>

                {/* Current step explanation */}
                {currentStep ? (
                  <div className="p-3 rounded-xl bg-ana/10 border border-ana/35 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-ana font-mono text-sm">
                        {Math.ceil(currentStep.ply / 2)}
                        {currentStep.ply % 2 === 1 ? '. ' : '… '}
                        {currentStep.san}
                      </strong>
                      <span className="text-[10px] font-mono text-metin-soluk">
                        {stepIdx}/{replayed.length}
                      </span>
                    </div>
                    <p className="text-metin leading-relaxed">
                      {en ? currentStep.whyEn : currentStep.whyTr}
                    </p>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-zemin border border-cizgi text-xs text-metin-soluk">
                    {en
                      ? 'Press Next (or →) to step through every move with visual arrows and opponent threats.'
                      : 'Görsel oklar ve rakip tehditleriyle hamle hamle ilerlemek için Sonraki (veya →) tuşuna bas.'}
                  </div>
                )}

                {/* Pitfall ("Why NOT badSan?") */}
                {currentStep?.pitfall && (
                  <div className="p-2.5 rounded-xl bg-tehlike/10 border border-tehlike/40 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-tehlike inline-flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        {en
                          ? `Why NOT ${currentStep.pitfall.badSan}?`
                          : `Neden ${currentStep.pitfall.badSan} değil?`}
                      </strong>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPlaying(false);
                          setActiveThreat(null);
                          setPreviewPitfall((v) => !v);
                        }}
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                          previewPitfall
                            ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                            : 'bg-zemin border-tehlike/50 text-tehlike'
                        }`}
                      >
                        {previewPitfall
                          ? en ? 'Back to good move' : 'Doğru hamleye dön'
                          : en ? 'Preview mistake' : 'Hatayı tahtada gör'}
                      </button>
                    </div>
                    <p className="text-metin leading-relaxed">
                      {en ? currentStep.pitfall.whyBadEn : currentStep.pitfall.whyBadTr}
                    </p>
                  </div>
                )}

                {/* Opponent Threats ("Rakip Ne Yapabilir?") */}
                {currentStep?.opponentThreats && currentStep.opponentThreats.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-safran/10 border border-safran/40 space-y-2 text-xs">
                    <strong className="text-safran inline-flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 shrink-0" />
                      {en ? 'What can the opponent do next? (Click to preview arrows)' : 'Rakip şimdi ne yapabilir? (Oklarla görmek için tıkla)'}
                    </strong>
                    <div className="flex flex-wrap gap-1.5">
                      {currentStep.opponentThreats.map((th) => {
                        const isSelected = activeThreat?.san === th.san;
                        return (
                          <button
                            key={th.san}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setAutoPlaying(false);
                              setPreviewPitfall(false);
                              setActiveThreat((cur) => (cur?.san === th.san ? null : th));
                            }}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                              isSelected
                                ? 'bg-safran text-safran-ustu border-safran'
                                : 'bg-zemin border-cizgi text-metin hover:border-safran'
                            }`}
                          >
                            <span className="font-mono font-bold mr-1">{th.san}</span>
                            {en ? th.labelEn : th.labelTr}
                          </button>
                        );
                      })}
                    </div>
                    {activeThreat && (
                      <div className="p-2.5 rounded-lg bg-zemin border border-cizgi space-y-1.5">
                        <p className="text-metin leading-relaxed">
                          <strong className="text-tehlike">{en ? 'Threat:' : 'Tehdit:'} </strong>
                          {en ? activeThreat.threatEn : activeThreat.threatTr}
                        </p>
                        <p className="text-metin leading-relaxed">
                          <strong className="text-ana">{en ? 'Our answer:' : 'Cevabımız:'} </strong>
                          {en ? activeThreat.replyEn : activeThreat.replyTr}
                        </p>
                        {activeThreat.jumpChapterId && (
                          <button
                            type="button"
                            onClick={() => {
                              const target = activeCourse.chapters.find(
                                (c) => c.id === activeThreat.jumpChapterId
                              );
                              if (target) openChapter(target, 'learn');
                            }}
                            className="mt-1 px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            {en ? 'Open full chapter for this reply' : 'Bu yanıtın tam bölümüne geç'}
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Chapter Takeaways ("Akılda Kalsın") */}
                <div className="p-3 rounded-xl bg-zemin border border-cizgi space-y-1.5 text-xs">
                  <strong className="text-ana inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-safran" />
                    {en ? 'Key takeaways (Remember this!)' : 'Akılda kalsın — Bölüm özeti'}
                  </strong>
                  <ul className="space-y-1 text-metin-soluk list-disc pl-4 leading-relaxed">
                    {(en ? activeChapter.takeawaysEn : activeChapter.takeawaysTr).map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {/* QUIZ MODE */}
            {mode === 'quiz' && (
              <div className="space-y-2.5 text-xs">
                {!quizCompleted ? (
                  <div className="p-3 rounded-xl bg-zemin border border-cizgi space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-metin">
                        {isUserQuizTurn
                          ? activeCourse.side === 'w'
                            ? en ? 'Your turn (White): play the course move' : 'Sıra sende (Beyaz): kurs hamlesini oyna'
                            : en ? 'Your turn (Black): play the course move' : 'Sıra sende (Siyah): kurs hamlesini oyna'
                          : en ? 'Opponent is replying…' : 'Rakip oynuyor…'}
                      </strong>
                      <span className="font-mono text-[11px] text-ana">
                        {Math.min(quizPly + 1, replayed.length)}/{replayed.length}
                      </span>
                    </div>

                    {quizPly > 0 && replayed[quizPly - 1] && (
                      <p className="text-metin-soluk leading-relaxed">
                        <strong className="font-mono text-metin mr-1">
                          {replayed[quizPly - 1].san}:
                        </strong>
                        {en ? replayed[quizPly - 1].whyEn : replayed[quizPly - 1].whyTr}
                      </p>
                    )}

                    {quizWrongSan && (
                      <div role="status" className="p-2 rounded-lg bg-tehlike/15 border border-tehlike/40 text-tehlike">
                        {en
                          ? `${quizWrongSan} is not the chapter move. Think about the plan and try again!`
                          : `${quizWrongSan} bu bölümün hamlesi değil. Planı hatırla ve tekrar dene!`}
                      </div>
                    )}

                    {quizHintShown && quizStep && (
                      <div className="p-2 rounded-lg bg-safran/15 border border-safran/40 text-safran space-y-0.5">
                        <strong className="font-mono">{quizStep.san}</strong>
                        <p className="text-metin">{en ? quizStep.whyEn : quizStep.whyTr}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={!isUserQuizTurn}
                        onClick={() => {
                          setQuizHintShown(true);
                          setQuizUsedAssist(true);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran text-safran font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        {en ? 'Show hint arrow' : 'İpucu okunu göster'}
                      </button>
                      <button
                        type="button"
                        onClick={resetQuiz}
                        className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana text-metin-soluk font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {en ? 'Restart quiz' : 'Baştan başla'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-ana/15 border border-ana/50 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-ana font-bold">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        {en ? 'Chapter completed!' : 'Bölüm tamamlandı!'}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zemin border border-cizgi">
                        {quizUsedAssist
                          ? en ? 'Assisted' : 'Yardımlı'
                          : en ? 'Clean mastery' : 'Yardımsız ustalık'}
                      </span>
                    </div>
                    <ul className="space-y-1 text-metin list-disc pl-4 leading-relaxed">
                      {(en ? activeChapter.takeawaysEn : activeChapter.takeawaysTr).map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={resetQuiz}
                        className="px-3 py-1.5 rounded-lg bg-zemin border border-cizgi text-metin font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {en ? 'Drill again' : 'Tekrar test et'}
                      </button>
                      {nextChapter && (
                        <button
                          type="button"
                          onClick={() => openChapter(nextChapter, 'learn')}
                          className="px-3 py-1.5 rounded-lg bg-ana text-ana-ustu font-bold inline-flex items-center gap-1 hover:bg-ana-hover"
                        >
                          {en ? 'Next chapter' : 'Sonraki bölüm'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Action strip: FSRS Repertoire + Bot Sparring + Next Chapter */}
            <div className="pt-1 border-t border-cizgi flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                disabled={importing}
                onClick={() => handleImportChapter(activeCourse, activeChapter)}
                className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana text-metin font-semibold inline-flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5 text-ana" />
                {en ? 'Add chapter to FSRS' : 'Bölümü FSRS’e ekle'}
              </button>
              {onPlayFromFen && replayed.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const tabiyaIdx = Math.min(
                      replayed.length,
                      activeChapter.tabiyaPly ?? replayed.length
                    ) - 1;
                    const fen = replayed[Math.max(0, tabiyaIdx)].fenAfter;
                    onPlayFromFen(fen);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran text-metin font-semibold inline-flex items-center gap-1"
                >
                  <Swords className="w-3.5 h-3.5 text-safran" />
                  {en ? 'Spar vs Bot from tabiya' : 'Tabiyadan Bot’la oyna'}
                </button>
              )}
              {nextChapter && mode === 'learn' && (
                <button
                  type="button"
                  onClick={() => openChapter(nextChapter, 'learn')}
                  className="ml-auto px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana font-bold inline-flex items-center gap-1 hover:bg-ana hover:text-ana-ustu"
                >
                  {en ? 'Next chapter' : 'Sonraki bölüm'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {importDoneLabel && (
              <div role="status" className="px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-[11px] text-ana font-medium">
                ✓ {importDoneLabel}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
