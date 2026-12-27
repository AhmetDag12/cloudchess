import { useEffect, useMemo, useRef, useState } from 'react';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Lightbulb,
  Play,
  Repeat,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { PromotionModal } from './PromotionModal';
import { useI18n } from '../i18n';
import { percent } from '../i18n/language';
import { isLegalPromotion } from '../utils/chessHelpers';
import { moveNote } from '../utils/moveNote';
import { getOpeningTeachingArrows } from '../utils/openingArrows';
import { soundEngine } from '../audio/sounds';
import type { BoardTheme } from '../storage/settings';
import {
  beginWorkout,
  playerTurn,
  workoutStep,
  type WorkoutLine,
  type WorkoutSide,
} from '../utils/openingWorkout';

export function LineWorkout({
  line,
  side,
  title,
  tip,
  theme,
  close,
  finish,
  onSaveToRepertoire,
}: {
  tip?: string;
  line: WorkoutLine;
  side: WorkoutSide;
  title: string;
  theme?: BoardTheme;
  close: () => void;
  finish: (side: WorkoutSide, score: number) => void;
  onSaveToRepertoire?: (side: WorkoutSide) => Promise<number>;
}) {
  const en = useI18n().lang === 'en';
  const [mode, setMode] = useState<'quiz' | 'learn'>('quiz');
  const [learnPly, setLearnPly] = useState(0);
  const [state, set] = useState(() => beginWorkout(side));
  const [promo, setPromo] = useState<{ from: string; to: string }>();
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [savingRep, setSavingRep] = useState(false);
  const [showTeachingArrows, setShowTeachingArrows] = useState(true);
  const saved = useRef(false);

  const step = line[state.ply];
  const previous = line[state.ply - 1];
  const active = mode === 'quiz' && !!step && playerTurn(state);
  const total = state.retry?.length ?? Math.floor((line.length + Number(state.side === 'w')) / 2);
  const completed = !step
    ? total
    : state.retry
      ? state.retry.indexOf(state.ply)
      : Math.floor((state.ply + Number(state.side === 'w')) / 2);
  const score = Math.round((100 * (total - state.assisted.length)) / Math.max(1, total));
  const orientation = state.side === 'w' ? 'white' : 'black';

  // Guided walkthrough step (learn mode)
  const learnStep = line[Math.min(learnPly, Math.max(0, line.length - 1))];
  const learnNote = useMemo(() => {
    if (mode !== 'learn' || !learnStep) return null;
    return moveNote(learnStep.fenBefore, learnStep.san, learnStep.fenAfter, en);
  }, [mode, learnStep, en]);

  const learnTeaching = useMemo(() => {
    if (mode !== 'learn' || !learnStep || !showTeachingArrows) return null;
    return getOpeningTeachingArrows(learnStep.fenBefore, learnStep.san, learnStep.fenAfter);
  }, [mode, learnStep, showTeachingArrows]);

  // Quiz mode: show concise move note for the last played move
  const quizNote = useMemo(() => {
    if (mode !== 'quiz' || !previous) return null;
    return moveNote(previous.fenBefore, previous.san, previous.fenAfter, en);
  }, [mode, previous, en]);

  useEffect(() => {
    if (mode !== 'quiz' || !step || active) return;
    const timer = window.setTimeout(() => {
      set((current) => workoutStep(current, line, 'auto'));
    }, 550);
    return () => window.clearTimeout(timer);
  }, [mode, state, step, active, line]);

  useEffect(() => {
    if (mode === 'quiz' && !step && !state.retry && !saved.current) {
      saved.current = true;
      finish(state.side, score);
    }
  }, [mode, step, state, finish, score]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || target.closest('input,select,textarea,[role=dialog]'))) return;
      if (document.querySelector('[aria-modal=true]')) return;
      if (mode === 'learn') {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setLearnPly((p) => Math.max(0, p - 1));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          setLearnPly((p) => Math.min(Math.max(0, line.length - 1), p + 1));
        }
      } else if (mode === 'quiz') {
        const lower = e.key.toLowerCase();
        if (lower === 'h' && active) {
          e.preventDefault();
          set((current) => workoutStep(current, line, 'hint'));
        } else if (lower === 'r') {
          e.preventDefault();
          start(state.side);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, active, line, state.side]);

  function start(color: WorkoutSide, retry?: number[]) {
    window.scrollTo(0, 0);
    setPromo(undefined);
    setSavedCount(null);
    saved.current = false;
    setMode('quiz');
    set(beginWorkout(color, retry));
  }

  function play(uci: string) {
    if (!active || !step) return;
    soundEngine.play(step.uci === uci ? 'solved' : 'wrong');
    set((current) => workoutStep(current, line, { uci }));
  }

  const boardFen =
    mode === 'learn'
      ? learnStep
        ? learnStep.fenAfter
        : line[0]?.fenBefore ?? ''
      : step?.fenBefore ?? previous.fenAfter;

  const boardLastMove: [typeof line[0]['from'], typeof line[0]['to']] | undefined =
    mode === 'learn'
      ? learnStep
        ? [learnStep.from, learnStep.to]
        : undefined
      : previous
        ? [previous.from, previous.to]
        : undefined;

  const boardArrows: DrawShape[] = useMemo(() => {
    if (mode === 'learn') {
      if (!learnStep) return [];
      if (showTeachingArrows && learnTeaching && learnTeaching.shapes.length > 0) {
        return learnTeaching.shapes.map((s) => ({
          orig: s.orig as Key,
          ...(s.dest ? { dest: s.dest as Key } : {}),
          brush: s.brush,
        }));
      }
      return [{ orig: learnStep.from as Key, dest: learnStep.to as Key, brush: 'green' as const }];
    }
    if (active && state.hint && step) {
      return [{ orig: step.from as Key, dest: step.to as Key, brush: 'green' as const }];
    }
    return [];
  }, [mode, learnStep, showTeachingArrows, learnTeaching, active, state.hint, step]);

  return (
    <div className="opening-studio min-h-screen bg-zemin text-metin">
      <header className="workout-top">
        <button
          type="button"
          className="studio-icon"
          aria-label={en ? 'Back to explorer' : 'Kâşife dön'}
          onClick={close}
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0">
          <p className="text-xs text-ana font-semibold">
            {mode === 'learn'
              ? en
                ? 'Guided lesson'
                : 'Rehberli ders'
              : en
                ? 'Line practice'
                : 'Varyant çalışması'}
          </p>
          <h1 className="font-bold truncate">{title}</h1>
        </div>
        <span className="ml-auto font-mono text-sm">
          {mode === 'learn' ? `${learnPly + 1}/${line.length}` : `${completed}/${total}`}
        </span>
      </header>

      <main className="studio-layout">
        <BoardStage
          compact
          board={
            <Board
              fill
              theme={theme}
              orientation={orientation}
              fen={boardFen}
              lastMove={boardLastMove}
              movableColor={active && !promo ? orientation : undefined}
              premoveEnabled={false}
              resetSignal={state.mistakes}
              arrows={boardArrows}
              onMove={(from, to) => {
                if (!active || !step) return;
                if (isLegalPromotion(step.fenBefore, from, to)) setPromo({ from, to });
                else play(from + to);
              }}
            />
          }
          overlay={
            promo && (
              <PromotionModal
                color={state.side}
                onCancel={() => setPromo(undefined)}
                onSelect={(piece) => {
                  play(promo.from + promo.to + piece);
                  setPromo(undefined);
                }}
              />
            )
          }
        />

        <section className="kart p-4 sm:p-5 space-y-4">
          {/* Mode switch: Quiz vs Guided Walkthrough */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zemin border border-cizgi text-xs font-semibold">
            <button
              type="button"
              aria-pressed={mode === 'quiz'}
              onClick={() => setMode('quiz')}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'quiz' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <Play size={13} />
              {en ? 'Practice quiz' : 'Tahtada dene'}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'learn'}
              onClick={() => {
                setLearnPly(Math.max(0, Math.min(state.ply, line.length - 1)));
                setMode('learn');
              }}
              className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors ${
                mode === 'learn' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <BookOpen size={13} />
              {en ? 'Guided learn' : 'Rehberli öğren'}
            </button>
          </div>

          {mode === 'learn' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <strong className="font-mono text-base text-ana">
                  {Math.floor(learnPly / 2) + 1}
                  {learnPly % 2 === 0 ? '.' : '...'} {learnStep?.san}
                </strong>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={showTeachingArrows}
                    onClick={() => setShowTeachingArrows((v) => !v)}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      showTeachingArrows
                        ? 'bg-ana/15 border-ana/40 text-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    <Compass size={12} />
                    {en ? 'Arrows' : 'Oklar'}
                  </button>
                  <span className="text-metin-soluk font-mono">
                    {learnPly + 1} / {line.length}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-zemin border border-cizgi p-3 text-sm leading-relaxed text-metin space-y-1.5">
                <p>
                  {learnNote
                    ? learnNote
                    : en
                      ? 'Examine how this move prepares development and central control.'
                      : 'Bu hamlenin gelişim ve merkez kontrolüne katkısını incele.'}
                </p>
                {showTeachingArrows && (en ? learnTeaching?.captionEn : learnTeaching?.captionTr) && (
                  <p className="text-xs text-ana font-medium pt-1 border-t border-cizgi/70">
                    {en ? learnTeaching?.captionEn : learnTeaching?.captionTr}
                  </p>
                )}
              </div>

              {tip && (
                <p className="rounded-xl bg-ana/10 border border-ana/20 p-3 text-xs leading-relaxed text-metin-soluk">
                  {tip}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={learnPly <= 0}
                  onClick={() => setLearnPly((p) => Math.max(0, p - 1))}
                  className="studio-action disabled:opacity-40"
                >
                  <ChevronLeft size={15} />
                  {en ? 'Previous' : 'Önceki'}
                </button>
                <button
                  type="button"
                  disabled={learnPly >= line.length - 1}
                  onClick={() => setLearnPly((p) => Math.min(line.length - 1, p + 1))}
                  className="studio-action disabled:opacity-40"
                >
                  {en ? 'Next' : 'Sonraki'}
                  <ChevronRight size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => start(state.side)}
                className="studio-action primary w-full"
              >
                <Play size={15} fill="currentColor" />
                {en ? 'Start practice quiz' : 'Şimdi tahtada dene'}
              </button>
            </div>
          ) : (
            <>
              <div className="flex justify-between gap-2 items-center text-sm">
                <strong>
                  {state.side === 'w' ? (en ? 'As White' : 'Beyazla') : en ? 'As Black' : 'Siyahla'}
                </strong>
                <span className="text-metin-soluk">
                  {state.retry ? (en ? 'Retry' : 'Pekiştirme') : en ? 'Full line' : 'Tam varyant'}
                </span>
              </div>
              <div
                className="workout-track"
                role="progressbar"
                aria-label={en ? 'Moves completed' : 'Tamamlanan hamleler'}
                aria-valuenow={completed}
                aria-valuemax={total}
              >
                {Array.from({ length: total }, (_, i) => (
                  <i
                    key={i}
                    data-state={
                      i >= completed
                        ? ''
                        : state.assisted.includes(
                              state.retry?.[i] ?? i * 2 + Number(state.side === 'b')
                            )
                          ? 'help'
                          : 'done'
                    }
                  />
                ))}
              </div>
              <div aria-live="polite">
                <h2 className="font-extrabold text-xl">
                  {!step
                    ? en
                      ? 'Line complete'
                      : 'Varyant tamamlandı'
                    : active
                      ? en
                        ? 'Your move'
                        : 'Sıra sende'
                      : en
                        ? 'Opponent’s move'
                        : 'Rakibin hamlesi'}
                </h2>
                {!step ? (
                  <p className="mt-2">
                    <b className="text-ana text-2xl">{percent(score)}</b>{' '}
                    {en ? 'without help on the first try' : 'ilk denemede yardımsız'}
                  </p>
                ) : (
                  <p className="text-sm mt-1 text-metin-soluk">
                    {state.hint
                      ? (en ? 'Play ' : 'Oyna · ') + step.san
                      : state.wrong
                        ? en
                          ? 'That move is outside this line. Try again.'
                          : 'Bu hamle seçtiğin varyantta yok. Tekrar dene.'
                        : active
                          ? en
                            ? 'Find the next move in the line.'
                            : 'Varyantın sıradaki hamlesini bul.'
                          : en
                            ? 'Playing the reply…'
                            : 'Yanıt oynanıyor…'}
                  </p>
                )}
              </div>

              {quizNote && previous && (
                <div className="rounded-xl bg-zemin border border-cizgi p-2.5 text-xs leading-relaxed">
                  <span className="font-mono font-bold text-ana mr-1.5">{previous.san}:</span>
                  <span className="text-metin-soluk">{quizNote}</span>
                </div>
              )}

              {!step && tip && (
                <p className="rounded-xl bg-ana/10 border border-ana/20 p-3 text-sm leading-relaxed">
                  {tip}
                </p>
              )}

              {step ? (
                <button
                  type="button"
                  disabled={!active || state.hint}
                  className="studio-action disabled:opacity-50"
                  onClick={() => set(workoutStep(state, line, 'hint'))}
                >
                  <Lightbulb size={17} />
                  {en ? 'Hint' : 'İpucu'}
                </button>
              ) : (
                <div className="space-y-2">
                  {state.assisted.length > 0 && (
                    <button
                      type="button"
                      className="studio-action primary w-full"
                      onClick={() => start(state.side, state.assisted)}
                    >
                      <Repeat size={16} />
                      {en ? 'Retry difficult moves' : 'Zorlandıklarımı tekrarla'} (
                      {state.assisted.length})
                    </button>
                  )}
                  {onSaveToRepertoire && (
                    <button
                      type="button"
                      disabled={savingRep || savedCount !== null}
                      onClick={async () => {
                        setSavingRep(true);
                        try {
                          const added = await onSaveToRepertoire(state.side);
                          setSavedCount(added);
                        } finally {
                          setSavingRep(false);
                        }
                      }}
                      className="studio-action w-full disabled:opacity-60"
                    >
                      <Save size={15} className="text-ana" />
                      {savedCount === null
                        ? en
                          ? 'Save line to FSRS repertoire'
                          : 'Varyantı FSRS repertuvarına kaydet'
                        : savedCount > 0
                          ? en
                            ? `Saved ${savedCount} new card(s)`
                            : `${savedCount} yeni kart kaydedildi`
                          : en
                            ? 'Already in your repertoire'
                            : 'Repertuvarında zaten kayıtlı'}
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-1 font-mono text-xs max-h-24 overflow-auto">
                {line.slice(0, state.ply).map((s, i) => (
                  <span
                    key={i}
                    className={state.assisted.includes(i) ? 'text-safran' : 'text-metin-soluk'}
                  >
                    {i % 2 === 0 ? i / 2 + 1 + '. ' : ''}
                    {s.san}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="studio-action"
                  onClick={() => start(state.side)}
                >
                  <RotateCcw size={15} />
                  {en ? 'Restart' : 'Baştan oyna'}
                </button>
                <button
                  type="button"
                  className="studio-action"
                  disabled={line.length < 2}
                  onClick={() => start(state.side === 'w' ? 'b' : 'w')}
                >
                  {en ? 'Switch sides' : 'Renk değiştir'}
                </button>
              </div>
              {!step && (
                <button type="button" className="studio-action" onClick={close}>
                  <CheckCircle2 size={16} />
                  {en ? 'Return to explorer' : 'Kâşife dön'}
                </button>
              )}
              <p className="text-xs text-metin-soluk">
                {en
                  ? 'Practice leaves your FSRS schedule unchanged.'
                  : 'Bu çalışma FSRS tekrar tarihlerini değiştirmez.'}
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
