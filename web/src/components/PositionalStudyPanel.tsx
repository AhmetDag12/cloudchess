import { useGuidedProgress } from './lessons/lessonProgress';
import { completedPractice } from '../utils/lessonMemory';
import { LessonLauncher } from './lessons/LessonLauncher';
import { StudyArt } from './StudyArt';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  POSITIONAL_STUDIES,
  type PositionalDifficulty,
  type PositionalPlan,
  type PositionalStudy,
} from '../data/positionalStudies';
import {
  countPositionalByCategory,
  filterPositionalStudies,
  type PositionalCategoryFilter,
} from '../utils/positionalFilter';
import { useI18n } from '../i18n';
import type { UserSettings } from '../storage/settings';
import {
  loadPositionalProgress,
  markPositionalStudyCompleted,
} from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { PromotionModal } from './PromotionModal';

const LAST_POSITIONAL_KEY = 'cloudchess_last_positional_study_v1';

interface PositionalStudyPanelProps {
  settings: UserSettings;
  initialStudyId?: string;
  onAnalyze: (fen: string, pgn: string, color: 'w' | 'b', studyId: string) => void;
  onPlayFromFen?: (fen: string, color?: 'w' | 'b', title?: string) => void;
  onProgressChange?: (completedCount: number) => void;
}

interface PlanSequence {
  fens: string[];
  sans: string[];
  lastMoves: Array<[Key, Key] | undefined>;
  pgn: string;
}

function buildPlanSequence(fen: string, plan: PositionalPlan): PlanSequence {
  const board = new Chess(fen);
  const fens = [board.fen()];
  const sans: string[] = [];
  const lastMoves: Array<[Key, Key] | undefined> = [undefined];
  for (const uci of [plan.uci, ...plan.followUp]) {
    try {
      const m = board.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci[4] ? { promotion: uci[4] as PromotionPiece } : {}),
      });
      fens.push(m.after);
      sans.push(m.san);
      lastMoves.push([m.from as Key, m.to as Key]);
    } catch {
      break;
    }
  }
  return { fens, sans, lastMoves, pgn: board.pgn() };
}

export function PositionalStudyPanel({
  settings,
  initialStudyId,
  onAnalyze,
  onPlayFromFen,
  onProgressChange,
}: PositionalStudyPanelProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [progress, setProgress] = useState(loadPositionalProgress);
  useGuidedProgress(() => setProgress(loadPositionalProgress()));
  const [studyId, setStudyId] = useState(() => {
    if (POSITIONAL_STUDIES.some((s) => s.id === initialStudyId)) {
      return initialStudyId!;
    }
    try {
      const saved = localStorage.getItem(LAST_POSITIONAL_KEY);
      if (saved && POSITIONAL_STUDIES.some((s) => s.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return POSITIONAL_STUDIES[0].id;
  });
  const [selectedPlanIdx, setSelectedPlanIdx] = useState<number | null>(null);
  const [practicing, setPracticing] = useState(false);
  const [stepPly, setStepPly] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [wrongMove, setWrongMove] = useState<{
    san: string;
    pgn: string;
    fenAfter: string;
    sfLoading?: boolean;
    sfEvalText?: string;
    sfReplySan?: string;
  } | null>(null);
  const [usedAssistance, setUsedAssistance] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<PositionalCategoryFilter>('all');
  const [sideFilter, setSideFilter] = useState<'all' | 'w' | 'b'>('all');
  const [onlyIncomplete, setOnlyIncomplete] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(LAST_POSITIONAL_KEY, studyId);
    } catch {
      // ignore storage errors
    }
  }, [studyId]);

  const study: PositionalStudy = useMemo(
    () => POSITIONAL_STUDIES.find((s) => s.id === studyId) ?? POSITIONAL_STUDIES[0],
    [studyId]
  );

  const categoryCounts = useMemo(() => countPositionalByCategory(POSITIONAL_STUDIES), []);
  const visibleStudies = useMemo(() => {
    const base = filterPositionalStudies(POSITIONAL_STUDIES, {
      category: categoryFilter,
      onlyIncomplete,
      completedIds: progress.completedIds,
    });
    const q = query.trim().toLocaleLowerCase(en ? 'en-US' : 'tr-TR');
    return base.filter((s) => {
      if (sideFilter !== 'all' && s.playerColor !== sideFilter) return false;
      if (!q) return true;
      const hay = `${s.titleTr} ${s.titleEn} ${s.themeTr} ${s.themeEn} ${s.situationTr} ${s.situationEn}`.toLocaleLowerCase(
        en ? 'en-US' : 'tr-TR'
      );
      return hay.includes(q);
    });
  }, [categoryFilter, onlyIncomplete, progress.completedIds, sideFilter, query, en]);

  const difficultyMeta = (d: PositionalDifficulty) => {
    if (d === 'core') {
      return {
        label: en ? 'Core' : 'Temel',
        cls: 'bg-ana/10 text-ana border-ana/30',
      };
    }
    if (d === 'intermediate') {
      return {
        label: en ? 'Intermediate' : 'Orta',
        cls: 'bg-safran/15 text-safran border-safran/35',
      };
    }
    return {
      label: en ? 'Advanced' : 'İleri',
      cls: 'bg-yuzey-2 text-metin border-cizgi',
    };
  };

  const activePlan = selectedPlanIdx !== null ? study.plans[selectedPlanIdx] : null;
  const planSequence = useMemo(
    () => (activePlan ? buildPlanSequence(study.fen, activePlan) : null),
    [study.fen, activePlan]
  );

  const maxPly = planSequence ? planSequence.fens.length - 1 : 0;
  const clampedPly = Math.min(stepPly, maxPly);
  const currentFen = planSequence ? planSequence.fens[clampedPly] : study.fen;
  const currentLastMove = planSequence ? planSequence.lastMoves[clampedPly] : undefined;
  const expected = practicing ? activePlan?.followUp[clampedPly - 1] : undefined;
  const totalUserSteps = activePlan ? Math.floor(activePlan.followUp.length / 2) + 1 : 3;
  const replyTimerRef = useRef<number | null>(null);
  const [replyPending, setReplyPending] = useState(false);
  const playable = (selectedPlanIdx === null || practicing) && !replyPending;
  const orientation = study.playerColor === 'w' ? 'white' : 'black';

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!planSequence || practicing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') setStepPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setStepPly((p) => Math.min(maxPly, p + 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [planSequence, maxPly, practicing]);

  const clearReplyTimer = () => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setReplyPending(false);
  };

  const selectStudy = (target: PositionalStudy) => {
    clearReplyTimer();
    setStudyId(target.id);
    setPracticing(false);
    setSelectedPlanIdx(null);
    setStepPly(0);
    setHintLevel(0);
    setWrongMove(null);
    setUsedAssistance(false);
    setPendingPromo(null);
    setResetSig((n) => n + 1);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const revealPlan = (idx: number, markComplete = false) => {
    clearReplyTimer();
    setSelectedPlanIdx(idx);
    setPracticing(false);
    setStepPly(markComplete ? maxPly : 1);
    setWrongMove(null);
    setHintLevel(0);
    setPendingPromo(null);
    if (markComplete) {
      soundEngine.play('solved');
      completedPractice('position:' + study.id, usedAssistance);
      const next = markPositionalStudyCompleted(study.id, usedAssistance ? 'assisted' : 'clean');
      setProgress(next);
      onProgressChange?.(
        POSITIONAL_STUDIES.filter((s) => next.completedIds.includes(s.id)).length
      );
    }
  };

  const evaluateWrongAlternative = async () => {
    if (!wrongMove || wrongMove.sfLoading || wrongMove.sfEvalText) return;
    const targetFen = wrongMove.fenAfter;
    setWrongMove((prev) => (prev ? { ...prev, sfLoading: true } : prev));
    try {
      const { StockfishClient } = await import('../engine/stockfish');
      const client = new StockfishClient();
      try {
        const ev = await client.evaluateFen(targetFen, 11);
        let replySan = ev.bestMove;
        if (ev.bestMove && ev.bestMove.length >= 4) {
          try {
            const b = new Chess(targetFen);
            const m = b.move({
              from: ev.bestMove.slice(0, 2),
              to: ev.bestMove.slice(2, 4),
              ...(ev.bestMove[4] ? { promotion: ev.bestMove[4] as PromotionPiece } : {}),
            });
            replySan = m.san;
          } catch {
            // fallback UCI
          }
        }
        const evalText =
          ev.mate !== undefined
            ? `#${ev.mate}`
            : typeof ev.cp === 'number'
              ? `${ev.cp >= 0 ? '+' : ''}${(ev.cp / 100).toFixed(2)}`
              : '0.00';
        setWrongMove((prev) =>
          prev && prev.fenAfter === targetFen
            ? { ...prev, sfLoading: false, sfEvalText: evalText, sfReplySan: replySan }
            : prev
        );
      } finally {
        client.terminate();
      }
    } catch {
      setWrongMove((prev) => (prev ? { ...prev, sfLoading: false } : prev));
    }
  };

  const scheduleOpponentReply = (afterUserPly: number, afterReplyPly: number) => {
    clearReplyTimer();
    setStepPly(afterUserPly);
    setReplyPending(true);
    replyTimerRef.current = window.setTimeout(() => {
      replyTimerRef.current = null;
      setReplyPending(false);
      setStepPly(afterReplyPly);
      soundEngine.play('move');
    }, 320);
  };

  const commitMove = (from: string, to: string, promo?: PromotionPiece) => {
    if (!playable) return;
    try {
      const board = new Chess(currentFen);
      const played = board.move({ from, to, ...(promo ? { promotion: promo } : {}) });
      const matchIdx = study.plans.findIndex((p) => p.uci === played.lan);
      if (practicing && selectedPlanIdx !== null && activePlan && played.lan === expected) {
        soundEngine.playForMove(played, board.isCheck());
        setHintLevel(0);
        setWrongMove(null);
        // After user plays at clampedPly (0, 2, 4...), the opponent reply is at followUp[clampedPly]
        // and the next user prompt would be at followUp[clampedPly + 1].
        const nextUserExpected = activePlan.followUp[clampedPly + 1];
        if (!nextUserExpected || clampedPly + 2 >= maxPly) {
          revealPlan(selectedPlanIdx, true);
        } else {
          scheduleOpponentReply(clampedPly + 1, clampedPly + 2);
        }
      } else if (!practicing && matchIdx >= 0) {
        soundEngine.playForMove(played, board.isCheck());
        const chosen = study.plans[matchIdx];
        setSelectedPlanIdx(matchIdx);
        setHintLevel(0);
        setWrongMove(null);
        if (!chosen.followUp[1]) {
          revealPlan(matchIdx, true);
        } else {
          setPracticing(true);
          scheduleOpponentReply(1, 2);
        }
      } else {
        soundEngine.play('wrong');
        setUsedAssistance(true);
        setWrongMove({ san: played.san, pgn: board.pgn(), fenAfter: board.fen() });
        setResetSig((n) => n + 1);
      }
    } catch {
      setResetSig((n) => n + 1);
    }
  };

  const handleBoardMove = (from: string, to: string) => {
    if (!playable) return;
    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    commitMove(from, to);
  };

  const arrows: DrawShape[] = useMemo(() => {
    if (hintLevel && playable) {
      if (expected && hintLevel === 1) return [{ orig: expected.slice(0,2) as Key, brush: 'green' }];
      if (expected) return [{ orig: expected.slice(0,2) as Key, dest: expected.slice(2,4) as Key, brush: 'green' }];
      const brushes = ['green', 'yellow'] as const;
      return study.plans.map((p, idx) => ({
        orig: p.uci.slice(0, 2) as Key,
        dest: p.uci.slice(2, 4) as Key,
        brush: brushes[idx % brushes.length],
      }));
    }
    if (clampedPly === 0 && !practicing && study.annotations?.length) {
      return study.annotations.map((a) => ({
        orig: a.orig as Key,
        ...(a.dest ? { dest: a.dest as Key } : {}),
        brush: a.brush,
      }));
    }
    return [];
  }, [hintLevel, playable, expected, study.plans, clampedPly, practicing, study.annotations]);

  const completedCount = POSITIONAL_STUDIES.filter((s) =>
    progress.completedIds.includes(s.id)
  ).length;

  const nextStudy = useMemo(() => {
    const start = POSITIONAL_STUDIES.findIndex((s) => s.id === study.id) + 1;
    const ordered = [...POSITIONAL_STUDIES.slice(start), ...POSITIONAL_STUDIES.slice(0, start)];
    return ordered.find((s) => !progress.completedIds.includes(s.id)) ?? ordered[0];
  }, [study.id, progress.completedIds]);

  const handleAnalyze = () => {
    const pgn = planSequence ? planSequence.pgn : '';
    onAnalyze(study.fen, pgn, study.playerColor, study.id);
  };

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
      <div className="min-w-0 space-y-2 lg:sticky lg:top-20">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-safran flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>
                {en ? study.themeEn : study.themeTr} ·{' '}
                {study.playerColor === 'w'
                  ? en ? 'White to move' : 'Beyaz oynar'
                  : en ? 'Black to move' : 'Siyah oynar'}
              </span>
            </div>
            <h2 className="baslik-bolum">
              {en ? study.titleEn : study.titleTr}
            </h2>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-yuzey border border-cizgi font-mono text-xs font-bold text-ana tabular shrink-0">
            {completedCount}/{POSITIONAL_STUDIES.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <LessonLauncher initial={'position:' + study.id} />
          <LessonLauncher group="position" />
        </div>
        <BoardStage
          compact
          board={
            <Board
              fill
              fen={currentFen}
              orientation={orientation}
              theme={settings.boardTheme}
              lastMove={currentLastMove}
              movableColor={playable ? orientation : undefined}
              arrows={arrows}
              resetSignal={resetSig}
              onMove={handleBoardMove}
            />
          }
          overlay={
            pendingPromo ? (
              <PromotionModal
                color={study.playerColor}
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

        {practicing && activePlan && planSequence && (
          <p role="status" className="text-sm text-ana font-semibold">
            {en ? activePlan.labelEn : activePlan.labelTr}
            {clampedPly > 0 && planSequence.sans[clampedPly - 1] ? ` · ${planSequence.sans[clampedPly - 1]}` : ''} ·{' '}
            {replyPending
              ? (en ? 'Opponent replying…' : 'Rakip yanıtlıyor…')
              : `${en ? 'Your move ' : 'Sıra sende '}${Math.min(totalUserSteps, Math.floor(clampedPly / 2) + 1)}/${totalUserSteps}`}
          </p>
        )}
        {planSequence && !practicing ? (
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              disabled={clampedPly <= 0}
              onClick={() => setStepPly((p) => Math.max(0, p - 1))}
              className="flex-1 min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> {en ? 'Previous' : 'Önceki'}
            </button>
            <button
              type="button"
              disabled={clampedPly >= maxPly}
              onClick={() => setStepPly((p) => Math.min(maxPly, p + 1))}
              className="flex-1 min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              {en ? 'Next' : 'Sonraki'} <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedPlanIdx(null);
                setStepPly(0);
                setResetSig((n) => n + 1);
              }}
              className="min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-metin-soluk" /> {en ? 'Try again' : 'Baştan dene'}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setUsedAssistance(true);
                setHintLevel((h) => (h + 1) % (expected ? 3 : 2));
              }}
              className="flex-1 min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-safran/60 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Lightbulb className="w-3.5 h-3.5 text-safran" />
              {expected && hintLevel === 0 ? (en ? 'Hint: show the piece' : 'İpucu: taşı göster')
                : expected && hintLevel === 1 ? (en ? 'Show the move' : 'Hamleyi göster')
                : hintLevel ? en ? 'Hide candidate arrows' : 'Aday oklarını gizle'
                : en ? 'Hint: show candidate squares' : 'İpucu: aday kareleri göster'}
            </button>
            <button
              type="button"
              onClick={() => revealPlan(selectedPlanIdx ?? 0, false)}
              className="min-h-11 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              {en ? 'Compare plans' : 'Planları karşılaştır'}
            </button>
          </div>
        )}
        {playable && !pendingPromo && (
          <div className="bg-yuzey border border-cizgi rounded-xl p-2.5">
            <KeyboardMoveInput
              key={`${study.id}-${currentFen}`}
              fen={currentFen}
              onPlayMove={(from, to, promo) => commitMove(from, to, promo)}
            />
          </div>
        )}
      </div>

      <div className="space-y-3 min-w-0">
        <div className="lesson-plan kart p-4 space-y-3 text-sm">
          <StudyArt scene="openings"/>
          <div className="space-y-1.5">
            <strong className="text-base block">
              {en ? 'Position assessment' : 'Konum değerlendirmesi'}
            </strong>
            <p className="text-metin-soluk leading-relaxed">
              {en ? study.situationEn : study.situationTr}
            </p>
            <p className="text-metin font-semibold leading-relaxed">
              {en ? study.questionEn : study.questionTr}
            </p>
          </div>

          {wrongMove && practicing && (
            <div className="rounded-xl bg-safran/10 p-3 space-y-2">
              <p role="alert" className="text-safran">{wrongMove.san} · {en
                ? 'This move differs from the study line. Try another continuation.'
                : 'Bu hamle dersin örnek devamından farklı. Başka bir hamle dene.'}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  disabled={wrongMove.sfLoading}
                  onClick={() => void evaluateWrongAlternative()}
                  className="min-h-9 px-3 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin font-semibold disabled:opacity-50"
                >
                  {wrongMove.sfLoading
                    ? en ? 'Checking Stockfish…' : 'Stockfish bakıyor…'
                    : wrongMove.sfEvalText
                      ? `Stockfish: ${wrongMove.sfEvalText}${wrongMove.sfReplySan ? ` (${wrongMove.sfReplySan})` : ''}`
                      : en ? `Check ${wrongMove.san} with Stockfish` : `${wrongMove.san} için Stockfish kontrolü`}
                </button>
                <button type="button" className="min-h-9 text-ana font-semibold"
                  onClick={() => onAnalyze(currentFen, wrongMove.pgn, study.playerColor, study.id)}>
                  {en ? `Analyze ${wrongMove.san} from this position` : `${wrongMove.san} hamlesini bu konumdan analiz et`} →
                </button>
              </div>
            </div>
          )}
          {wrongMove && selectedPlanIdx === null && (
            <div className="p-3 rounded-xl bg-safran/15 border border-safran/50 text-xs space-y-2 leading-relaxed">
              <div>
                <strong className="text-safran block">
                  {wrongMove.san} · {en ? 'Outside the two main plans' : 'İki ana planın dışında'}
                </strong>
                <p className="text-metin mt-1">{en ? study.avoidNoteEn : study.avoidNoteTr}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={wrongMove.sfLoading}
                  onClick={() => void evaluateWrongAlternative()}
                  className="min-h-9 px-3 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin font-semibold disabled:opacity-50"
                >
                  {wrongMove.sfLoading
                    ? en ? 'Checking…' : 'Hesaplanıyor…'
                    : wrongMove.sfEvalText
                      ? `Stockfish: ${wrongMove.sfEvalText}${wrongMove.sfReplySan ? ` (${wrongMove.sfReplySan})` : ''}`
                      : en ? `Quick Stockfish check` : `Hızlı Stockfish kontrolü`}
                </button>
                <button
                  type="button"
                  onClick={() => onAnalyze(study.fen, wrongMove.pgn, study.playerColor, study.id)}
                  className="min-h-9 px-3 rounded-lg bg-yuzey border border-safran/50 hover:border-ana text-metin font-semibold transition-colors"
                >
                  {en ? `Test ${wrongMove.san} with Stockfish & Maia` : `${wrongMove.san} fikrini Stockfish ve Maia ile test et`} →
                </button>
              </div>
            </div>
          )}

          {selectedPlanIdx !== null && !practicing && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-ana">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {en
                    ? 'Compare both sound strategic plans'
                    : 'İki geçerli stratejik planı karşılaştır'}
                </span>
                {planSequence && (
                  <span className="font-mono text-metin-soluk">
                    {clampedPly}/{maxPly}
                  </span>
                )}
              </div>

              <div className="plan-options grid grid-cols-1 sm:grid-cols-2 gap-2">
                {study.plans.map((plan, idx) => {
                  const isActive = idx === selectedPlanIdx;
                  return (
                    <button
                      key={plan.uci}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => revealPlan(idx, false)}
                      className={`p-3 rounded-xl border text-left space-y-1.5 text-xs transition-colors ${
                        isActive
                          ? 'bg-ana/15 border-ana text-metin'
                          : 'bg-zemin border-cizgi hover:border-ana/40 text-metin'
                      }`}
                    >
                      <strong className={`block text-sm ${isActive ? 'text-ana' : 'text-metin'}`}>
                        {idx + 1}. {en ? plan.labelEn : plan.labelTr}
                      </strong>
                      <p className="text-metin-soluk leading-relaxed">
                        {en ? plan.explanationEn : plan.explanationTr}
                      </p>
                    </button>
                  );
                })}
              </div>

              {planSequence && (
                <div className="flex flex-wrap gap-1 rounded-xl bg-zemin px-3 py-2 text-xs font-mono">
                  {planSequence.sans.map((san, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setStepPly(idx + 1)}
                      className={`px-1.5 py-0.5 rounded ${
                        clampedPly === idx + 1 ? 'bg-ana/20 text-ana font-bold' : 'text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {san}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => selectStudy(nextStudy)}
                className="w-full min-h-11 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <span>
                  {en ? 'Next positional study' : 'Sonraki konumsal ders'} ·{' '}
                  {en ? nextStudy.titleEn : nextStudy.titleTr}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAnalyze}
              className="flex-1 min-w-[180px] rounded-xl border border-cizgi bg-zemin hover:border-ana/50 text-sm min-h-11 px-3 font-bold text-ana transition-colors"
            >
              {en ? 'Review with Stockfish & Maia' : 'Stockfish ve Maia ile incele'} →
            </button>
            {onPlayFromFen && (
              <button
                type="button"
                onClick={() =>
                  onPlayFromFen(currentFen, study.playerColor, en ? study.titleEn : study.titleTr)
                }
                className="flex-1 min-w-[160px] rounded-xl border border-safran/50 bg-safran/15 hover:bg-safran/25 text-sm min-h-11 px-3 font-bold text-safran transition-colors"
              >
                {en ? 'Play vs Maia from here' : 'Maia ile buradan oyna'}
              </button>
            )}
          </div>
        </div>

        <div className="lesson-library kart p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="baslik-bolum">
              {en ? 'Positional plan studies' : 'Konumsal plan dersleri'}
            </h2>
            <span className="text-xs font-mono text-metin-soluk">
              {completedCount}/{POSITIONAL_STUDIES.length}
            </span>
          </div>
          <progress
            aria-label={en ? 'Positional study progress' : 'Konumsal çalışma ilerlemesi'}
            className="w-full h-1.5 rounded-full overflow-hidden accent-ana"
            value={completedCount}
            max={POSITIONAL_STUDIES.length}
          />
          <label className="flex items-center gap-2 px-3 rounded-xl bg-zemin border border-cizgi focus-within:border-ana">
            <Search size={15} className="text-metin-soluk shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={en ? 'Search positional studies' : 'Konumsal ders ara'}
              placeholder={en ? 'Search by opening, pawn structure, or theme…' : 'Açılış, piyon yapısı veya tema ara…'}
              className="w-full min-w-0 bg-transparent py-2 text-xs outline-none text-metin placeholder:text-metin-soluk"
            />
          </label>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(
              [
                ['all', en ? 'All' : 'Tümü'],
                ['structure', en ? 'Structure' : 'Piyon Yapısı'],
                ['pieces', en ? 'Pieces' : 'Taş Etkinliği'],
                ['attack', en ? 'Attack' : 'Hücum'],
                ['endgame', en ? 'Endgame' : 'Oyunsonu'],
              ] as Array<[PositionalCategoryFilter, string]>
            ).map(([cat, label]) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                    active
                      ? 'bg-ana text-ana-ustu border-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin hover:border-ana/40'
                  }`}
                >
                  {label} ({categoryCounts[cat]})
                </button>
              );
            })}
            <div className="inline-flex rounded-lg border border-cizgi bg-zemin p-0.5" role="group" aria-label={en ? 'Side to play' : 'Oynayan taraf'}>
              {(
                [
                  ['all', en ? 'Both' : 'Her ikisi'],
                  ['w', en ? 'White' : 'Beyaz'],
                  ['b', en ? 'Black' : 'Siyah'],
                ] as const
              ).map(([side, label]) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={sideFilter === side}
                  onClick={() => setSideFilter(side)}
                  className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                    sideFilter === side
                      ? 'bg-ana text-ana-ustu'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={onlyIncomplete}
              onClick={() => setOnlyIncomplete((v) => !v)}
              className={`ml-auto px-2.5 py-1 rounded-lg border font-semibold transition-colors ${
                onlyIncomplete
                  ? 'bg-safran text-safran-ustu border-safran'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {en ? 'Incomplete only' : 'Kalanlar'}
            </button>
          </div>
          {visibleStudies.length === 0 ? (
            <div className="text-xs text-metin-soluk py-3 text-center space-y-2">
              <p>
                {en
                  ? 'No positional studies match the current filters.'
                  : 'Mevcut filtrelerle eşleşen konumsal ders bulunamadı.'}
              </p>
              {(query || categoryFilter !== 'all' || sideFilter !== 'all' || onlyIncomplete) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategoryFilter('all');
                    setSideFilter('all');
                    setOnlyIncomplete(false);
                  }}
                  className="text-ana font-semibold hover:underline"
                >
                  {en ? 'Clear filters' : 'Filtreleri temizle'}
                </button>
              )}
            </div>
          ) : (
            <div className="lesson-results grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {visibleStudies.map((item) => {
                const idx = POSITIONAL_STUDIES.indexOf(item);
                const isDone = progress.completedIds.includes(item.id);
                const tier = progress.mastery?.[item.id];
                const active = item.id === study.id;
                const diff = difficultyMeta(item.difficulty);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => selectStudy(item)}
                    className={`p-2.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-ana/15 border-ana text-metin'
                        : 'bg-zemin border-cizgi hover:border-ana/50 text-metin'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="font-bold">
                        {idx + 1}. {en ? item.titleEn : item.titleTr}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-metin-soluk">
                        <span className={`px-1.5 py-0.5 rounded border font-semibold ${diff.cls}`}>
                          {diff.label}
                        </span>
                        <span>
                          {en ? item.themeEn : item.themeTr} ·{' '}
                          {item.playerColor === 'w'
                            ? en ? 'White' : 'Beyaz'
                            : en ? 'Black' : 'Siyah'}
                        </span>
                      </div>
                    </div>
                    {isDone && (
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${tier === 'assisted' ? 'text-safran' : 'text-ana'}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
