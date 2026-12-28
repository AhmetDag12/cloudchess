import { useGuidedProgress } from './lessons/lessonProgress';
import { completedPractice } from '../utils/lessonMemory';
import { LessonLauncher } from './lessons/LessonLauncher';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
  Microscope,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
} from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  TACTICS_LESSONS,
  type TacticsLesson,
  type TacticsLessonCategory,
} from '../data/tacticsLessons';
import { useI18n } from '../i18n';
import type { UserSettings } from '../storage/settings';
import {
  loadTacticsProgress,
  markTacticsLessonCompleted,
} from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { PromotionModal } from './PromotionModal';

interface TacticsLessonPanelProps {
  settings: UserSettings;
  onAnalyze: (fen: string, pgn: string, color: 'w' | 'b') => void;
  onPlayFromFen?: (fen: string, color?: 'w' | 'b', title?: string) => void;
  onProgressChange?: (completedCount: number) => void;
}

const CATEGORY_LABELS: Record<'all' | TacticsLessonCategory, { tr: string; en: string }> = {
  all: { tr: 'Tümü', en: 'All' },
  checkmate_patterns: { tr: 'Mat Kalıpları', en: 'Checkmate Patterns' },
  tactical_motifs: { tr: 'Taktik Motifler', en: 'Tactical Motifs' },
  opening_principles: { tr: 'Açılış İlkeleri', en: 'Opening Principles' },
};

export function TacticsLessonPanel({
  settings,
  onAnalyze,
  onPlayFromFen,
  onProgressChange,
}: TacticsLessonPanelProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [progress, setProgress] = useState(loadTacticsProgress);
  useGuidedProgress(() => setProgress(loadTacticsProgress()));
  const [category, setCategory] = useState<'all' | TacticsLessonCategory>('all');
  const [query, setQuery] = useState('');
  const [onlyUnfinished, setOnlyUnfinished] = useState(false);
  const [lessonId, setLessonId] = useState(TACTICS_LESSONS[0].id);

  // Interactive board state
  const [ply, setPly] = useState(0);
  const [fenHistory, setFenHistory] = useState<string[]>([TACTICS_LESSONS[0].fen]);
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [status, setStatus] = useState<'playing' | 'replying' | 'solved'>('playing');
  const [wrongSan, setWrongSan] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState(0); // 0=none, 1=idea, 2=piece highlight, 3=move arrow
  const [showArrows, setShowArrows] = useState(true);
  const [usedHelp, setUsedHelp] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);

  const replyTimerRef = useRef<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const lesson: TacticsLesson = useMemo(
    () => TACTICS_LESSONS.find((l) => l.id === lessonId) ?? TACTICS_LESSONS[0],
    [lessonId]
  );

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  const selectLesson = (target: TacticsLesson) => {
    if (replyTimerRef.current) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setLessonId(target.id);
    setPly(0);
    setFenHistory([target.fen]);
    setLastMove(undefined);
    setStatus('playing');
    setWrongSan(null);
    setHintLevel(0);
    setUsedHelp(false);
    setPendingPromo(null);
    setResetSig((n) => n + 1);
    boardRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TACTICS_LESSONS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (onlyUnfinished && progress.completedIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.titleTr.toLowerCase().includes(q) ||
        item.titleEn.toLowerCase().includes(q) ||
        item.conceptTr.toLowerCase().includes(q) ||
        item.conceptEn.toLowerCase().includes(q)
      );
    });
  }, [category, onlyUnfinished, progress.completedIds, query]);

  const currentFen = fenHistory[fenHistory.length - 1] ?? lesson.fen;
  const userStepIdx = Math.floor(ply / 2);
  const totalUserSteps = Math.ceil(lesson.solutionUcis.length / 2);
  const expectedUci = lesson.solutionUcis[ply] ?? null;
  const currentAnnotation = lesson.stepAnnotations[Math.min(userStepIdx, lesson.stepAnnotations.length - 1)];

  const boardArrows: DrawShape[] = useMemo(() => {
    if (status === 'solved') {
      return lastMove ? [{ orig: lastMove[0], dest: lastMove[1], brush: 'green' }] : [];
    }
    const shapes: DrawShape[] = [];
    if (showArrows && currentAnnotation) {
      for (const s of currentAnnotation.shapes) {
        // When user hasn't asked for full solution arrow (hintLevel < 3), show conceptual arrows (blue/yellow/red)
        // AND if showArrows is on, also show green teaching arrows so learners can follow visually!
        shapes.push({
          orig: s.orig as Key,
          ...(s.dest ? { dest: s.dest as Key } : {}),
          brush: s.brush,
        });
      }
    }
    if (expectedUci) {
      if (hintLevel === 2 && !showArrows) {
        shapes.push({ orig: expectedUci.slice(0, 2) as Key, brush: 'yellow' });
      } else if (hintLevel >= 3) {
        shapes.push({
          orig: expectedUci.slice(0, 2) as Key,
          dest: expectedUci.slice(2, 4) as Key,
          brush: 'green',
        });
      }
    }
    return shapes;
  }, [status, lastMove, showArrows, currentAnnotation, expectedUci, hintLevel]);

  const executeMove = (from: string, to: string, promo?: PromotionPiece) => {
    if (status !== 'playing' || !expectedUci) return;
    const probe = new Chess(currentFen);
    let moved;
    try {
      moved = probe.move({ from, to, ...(promo ? { promotion: promo } : {}) });
    } catch {
      setResetSig((n) => n + 1);
      return;
    }

    const playedUci = `${moved.from}${moved.to}${moved.promotion ?? ''}`;
    const isExactMatch = playedUci === expectedUci;
    const isAltMate = probe.isCheckmate() && lesson.category === 'checkmate_patterns';

    if (isExactMatch || isAltMate) {
      setWrongSan(null);
      setHintLevel(0);
      const nextHistory = [...fenHistory, moved.after];
      setFenHistory(nextHistory);
      setLastMove([moved.from as Key, moved.to as Key]);

      const nextPly = ply + 1;
      if (isAltMate || nextPly >= lesson.solutionUcis.length) {
        soundEngine.play('solved');
        setPly(lesson.solutionUcis.length);
        setStatus('solved');
        const tier = usedHelp || showArrows ? 'assisted' : 'clean';
        completedPractice('tactics:' + lesson.id, usedHelp || showArrows);
        const nextProg = markTacticsLessonCompleted(lesson.id, tier);
        setProgress(nextProg);
        onProgressChange?.(
          TACTICS_LESSONS.filter((l) => nextProg.completedIds.includes(l.id)).length
        );
      } else {
        soundEngine.playForMove(moved, probe.isCheck());
        setPly(nextPly);
        setStatus('replying');
        const oppUci = lesson.solutionUcis[nextPly];
        replyTimerRef.current = window.setTimeout(() => {
          replyTimerRef.current = null;
          const afterUser = new Chess(moved.after);
          try {
            const oppMove = afterUser.move({
              from: oppUci.slice(0, 2),
              to: oppUci.slice(2, 4),
              ...(oppUci[4] ? { promotion: oppUci[4] as PromotionPiece } : {}),
            });
            soundEngine.playForMove(oppMove, afterUser.isCheck());
            setFenHistory((prev) => [...prev, oppMove.after]);
            setLastMove([oppMove.from as Key, oppMove.to as Key]);
            setPly(nextPly + 1);
            setStatus('playing');
          } catch {
            setStatus('solved');
          }
        }, 420);
      }
    } else {
      soundEngine.play('wrong');
      setWrongSan(moved.san);
      setUsedHelp(true);
      setResetSig((n) => n + 1);
    }
  };

  const handleBoardMove = (from: string, to: string) => {
    if (status !== 'playing') return;
    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    executeMove(from, to);
  };

  const nextUnfinished = useMemo(() => {
    const idx = TACTICS_LESSONS.findIndex((l) => l.id === lesson.id);
    for (let i = 1; i <= TACTICS_LESSONS.length; i++) {
      const cand = TACTICS_LESSONS[(idx + i) % TACTICS_LESSONS.length];
      if (!progress.completedIds.includes(cand.id)) return cand;
    }
    return TACTICS_LESSONS[(idx + 1) % TACTICS_LESSONS.length];
  }, [lesson.id, progress.completedIds]);

  const openInAnalysis = () => {
    const g = new Chess(lesson.fen);
    for (let i = 0; i < Math.min(ply, lesson.solutionUcis.length); i++) {
      const u = lesson.solutionUcis[i];
      try {
        g.move({ from: u.slice(0, 2), to: u.slice(2, 4), ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}) });
      } catch {
        break;
      }
    }
    onAnalyze(lesson.fen, g.pgn(), lesson.playerColor);
  };

  const completedCount = TACTICS_LESSONS.filter((l) => progress.completedIds.includes(l.id)).length;
  const orientation = lesson.playerColor === 'w' ? 'white' : 'black';

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 py-3 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
      {/* Left: Interactive Board + Visual Teaching Controls */}
      <div ref={boardRef} className="space-y-3 min-w-0">
        <div className="kart p-3 sm:p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ana">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{en ? CATEGORY_LABELS[lesson.category].en : CATEGORY_LABELS[lesson.category].tr}</span>
                <span className="text-metin-soluk">•</span>
                <span className="font-mono text-metin-soluk">
                  {'★'.repeat(lesson.difficulty)}{'☆'.repeat(3 - lesson.difficulty)}
                </span>
              </div>
              <h2 className="baslik-bolum truncate">
                {en ? lesson.titleEn : lesson.titleTr}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-pressed={showArrows}
                onClick={() => setShowArrows((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  showArrows
                    ? 'bg-ana/15 border-ana/40 text-ana'
                    : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{en ? 'Explain with arrows' : 'Oklarla anlat'}</span>
              </button>
              <span className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi font-mono text-xs text-metin-soluk">
                {Math.min(userStepIdx + (status === 'solved' ? 0 : 1), totalUserSteps)}/{totalUserSteps}
              </span>
            </div>
          </div>

          <p className="text-xs text-metin-soluk leading-relaxed">
            {en ? lesson.conceptEn : lesson.conceptTr}
          </p>
          <p className="text-xs font-semibold text-metin">
            {en ? 'Goal:' : 'Hedef:'} {en ? lesson.goalEn : lesson.goalTr}
          </p>
        </div>

        <LessonLauncher initial={'tactics:' + lesson.id} />
        <BoardStage
          compact
          board={
            <Board
              fill
              fen={currentFen}
              orientation={orientation}
              theme={settings.boardTheme}
              lastMove={lastMove}
              movableColor={status === 'playing' ? orientation : undefined}
              arrows={boardArrows}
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
                  executeMove(p.from, p.to, piece);
                }}
                onCancel={() => setPendingPromo(null)}
              />
            ) : undefined
          }
        />

        {/* Step Tip / Status Banner */}
        {status === 'solved' ? (
          <div role="status" className="kart p-3.5 border border-ana/50 bg-ana/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm text-ana inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {en ? 'Pattern mastered!' : 'Kalıp tamamlandı!'}
              </strong>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-zemin border border-cizgi text-metin-soluk">
                {usedHelp
                  ? en ? 'Assisted' : 'Yardımlı'
                  : en ? 'Clean solve' : 'Yardımsız'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-zemin/90 border border-cizgi space-y-1 text-xs">
              <strong className="inline-flex items-center gap-1.5 text-ana">
                <Sparkles className="w-3.5 h-3.5 text-safran shrink-0" />
                <span>{en ? 'Remember in real games:' : 'Akılda kalsın · Maçta nasıl tanırsın?'}</span>
              </strong>
              <p className="text-metin leading-relaxed">
                {en ? lesson.closingEn : lesson.closingTr}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => selectLesson(nextUnfinished)}
                className="px-3 py-1.5 rounded-xl bg-ana text-ana-ustu text-xs font-bold inline-flex items-center gap-1.5"
              >
                <span>{en ? 'Next lesson' : 'Sonraki ders'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => selectLesson(lesson)}
                className="px-3 py-1.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-xs font-semibold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {en ? 'Retry' : 'Tekrarla'}
              </button>
              <button
                type="button"
                onClick={openInAnalysis}
                className="px-3 py-1.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-xs font-semibold inline-flex items-center gap-1"
              >
                <Microscope className="w-3.5 h-3.5 text-ana" />
                {en ? 'Analyze' : 'Analiz et'}
              </button>
              {onPlayFromFen && (
                <button
                  type="button"
                  onClick={() => onPlayFromFen(lesson.fen, lesson.playerColor, en ? lesson.titleEn : lesson.titleTr)}
                  className="px-3 py-1.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Swords className="w-3.5 h-3.5 text-safran" />
                  {en ? 'Play vs Maia' : 'Maia ile oyna'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="kart p-3 space-y-2">
            {wrongSan && (
              <div role="status" className="p-2 rounded-lg bg-tehlike/10 border border-tehlike/40 text-xs text-tehlike font-medium">
                {en
                  ? `${wrongSan} isn’t the sharpest move here. Follow the visual arrows or ask for a hint!`
                  : `${wrongSan} buradaki en keskin hamle değil. Okları takip et veya ipucu al!`}
              </div>
            )}

            {(showArrows || hintLevel >= 1) && currentAnnotation && (
              <div className="flex items-start gap-2 text-xs text-metin bg-zemin border border-cizgi rounded-xl p-2.5">
                <Lightbulb className="w-4 h-4 text-safran shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {en ? currentAnnotation.tipEn : currentAnnotation.tipTr}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setUsedHelp(true);
                  setHintLevel((h) => Math.min(3, h + 1));
                }}
                disabled={hintLevel >= 3}
                className="px-3 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-safran text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {hintLevel === 0
                  ? en ? 'Hint (Idea)' : 'İpucu (Fikir)'
                  : hintLevel === 1
                    ? en ? 'Highlight piece' : 'Taşı göster'
                    : en ? 'Show move arrow' : 'Hamle okunu göster'}
              </button>
              <button
                type="button"
                onClick={() => selectLesson(lesson)}
                className="px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {en ? 'Reset' : 'Sıfırla'}
              </button>
              <button
                type="button"
                onClick={openInAnalysis}
                className="px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold inline-flex items-center gap-1 ml-auto"
              >
                <Microscope className="w-3.5 h-3.5 text-ana" />
                {en ? 'Analyze' : 'Analiz'}
              </button>
            </div>

            <KeyboardMoveInput
              fen={currentFen}
              disabled={status !== 'playing'}
              onPlayMove={(from, to, promo) => {
                executeMove(from, to, promo);
              }}
            />
          </div>
        )}
      </div>

      {/* Right: Lichess Practice-Style Lesson Curriculum List */}
      <aside className="kart p-3 space-y-2.5 lg:sticky lg:top-16">
        <div className="flex items-center justify-between gap-2">
          <strong className="text-xs font-extrabold text-metin">
            {en ? 'Interactive Tactics Curriculum' : 'İnteraktif Taktik & Mat Müfredatı'}
          </strong>
          <span className="font-mono text-xs font-bold text-ana">
            {completedCount}/{TACTICS_LESSONS.length}
          </span>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1">
          {(['all', 'checkmate_patterns', 'tactical_motifs', 'opening_principles'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              aria-pressed={category === cat}
              onClick={() => setCategory(cat)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                category === cat
                  ? 'bg-ana text-ana-ustu border-ana'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {en ? CATEGORY_LABELS[cat].en : CATEGORY_LABELS[cat].tr}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-metin-soluk absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={en ? 'Filter motifs…' : 'Motif veya mat ara…'}
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
            />
          </div>
          <button
            type="button"
            aria-pressed={onlyUnfinished}
            onClick={() => setOnlyUnfinished((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold shrink-0 ${
              onlyUnfinished
                ? 'bg-safran/15 border-safran/40 text-safran'
                : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
            }`}
          >
            {en ? 'Todo' : 'Kalan'}
          </button>
        </div>

        <div className="max-h-[54vh] overflow-y-auto space-y-1.5 pr-0.5">
          {filteredLessons.map((item) => {
            const isDone = progress.completedIds.includes(item.id);
            const tier = progress.mastery?.[item.id];
            const active = item.id === lesson.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'step' : undefined}
                onClick={() => selectLesson(item)}
                className={`w-full p-2.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                  active
                    ? 'bg-ana/15 border-ana text-metin'
                    : 'bg-zemin border-cizgi hover:border-ana/50 text-metin'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-bold truncate">
                    {TACTICS_LESSONS.indexOf(item) + 1}. {en ? item.titleEn : item.titleTr}
                  </div>
                  <div className="text-[10px] text-metin-soluk flex items-center gap-1.5">
                    <span>{en ? CATEGORY_LABELS[item.category].en : CATEGORY_LABELS[item.category].tr}</span>
                    <span>•</span>
                    <span className="font-mono">{'★'.repeat(item.difficulty)}</span>
                  </div>
                </div>
                {isDone && (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      tier === 'assisted' ? 'text-safran' : 'text-ana'
                    }`}
                  />
                )}
              </button>
            );
          })}
          {filteredLessons.length === 0 && (
            <p className="text-xs text-metin-soluk text-center py-6">
              {en ? 'No matching lessons.' : 'Eşleşen ders bulunamadı.'}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
