import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import type { AnalyzedMove, GameAnalysis } from '../engine/analyzer';
import { useI18n } from '../i18n';
import { getAllMistakeCards, putMistakeCard, type MistakeCardRecord } from '../storage/idb';
import type { BoardTheme } from '../storage/settings';
import { themeLabelTr } from '../utils/lichessApi';
import { gradeMistakeAttempt, mistakeCardKey, scheduleMistakeCard } from '../utils/mistakeFsrs';
import { trainableMoves, trainingLabel, type ReviewSide } from '../utils/training';
import {
  buildSingleStepLine,
  MistakeDrillCard,
  type MistakeDrillCardData,
  type MistakeDrillResult,
} from './MistakeDrillCard';

interface MistakeTrainerProps {
  analysis: GameAnalysis;
  userColor?: ReviewSide;
  theme: BoardTheme;
  onClose: () => void;
  onPlayFromFen?: (fen: string) => void;
}

function toDrillCard(move: AnalyzedMove, prevMove: AnalyzedMove | undefined): MistakeDrillCardData {
  let best2CpDiff: number | undefined;
  if (move.best2Uci && move.best2Eval) {
    const b1 =
      move.evalBefore.mate !== undefined
        ? move.evalBefore.mate > 0
          ? 1000
          : -1000
        : (move.evalBefore.cp ?? 0);
    const b2 =
      move.best2Eval.mate !== undefined
        ? move.best2Eval.mate > 0
          ? 1000
          : -1000
        : move.best2Eval.cp;
    const sign = move.color === 'w' ? 1 : -1;
    best2CpDiff = Math.max(0, Math.round((b1 - b2) * sign));
  }
  return {
    id: `${move.ply}-${move.bestMoveUci}`,
    color: move.color,
    fenBefore: move.fenBefore,
    playedSan: move.san,
    ply: move.ply,
    classification: move.classification,
    motif: move.explanation?.motif,
    puzzleTheme: move.explanation?.puzzleTheme,
    textTr: move.explanation?.textTr,
    textEn: move.explanation?.textEn,
    prevMoveUci: prevMove?.uci,
    bestMoveUci: move.bestMoveUci,
    bestMoveSan: move.bestMoveSan,
    best2Uci: move.best2Uci,
    best2CpDiff,
    refutationPvUci: move.afterPvUci,
    refutationSan: move.explanation?.refutationSan,
    pvSan: move.pvSan,
    line: buildSingleStepLine(move.fenBefore, move.bestMoveUci),
  };
}

export function MistakeTrainer({
  analysis,
  theme,
  onClose,
  userColor,
  onPlayFromFen,
}: MistakeTrainerProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const puzzles = useMemo(
    () => trainableMoves(analysis.moves, userColor),
    [analysis.moves, userColor]
  );

  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Array<'first' | 'assisted' | 'skipped'>>([]);
  const fsrsMapRef = useRef<Map<string, MistakeCardRecord>>(new Map());

  useEffect(() => {
    void getAllMistakeCards().then((rows) => {
      const m = new Map<string, MistakeCardRecord>();
      for (const r of rows) m.set(r.id, r);
      fsrsMapRef.current = m;
    });
  }, []);

  const current: AnalyzedMove | undefined = puzzles[index];
  const prevMove = current && current.ply >= 2 ? analysis.moves[current.ply - 2] : undefined;
  const drillCard = useMemo(
    () => (current ? toDrillCard(current, prevMove) : null),
    [current, prevMove]
  );

  if (puzzles.length === 0) {
    return (
      <div className="bg-yuzey border border-cizgi rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm text-metin-soluk">
          {en ? 'No major mistakes to practice in this game.' : 'Bu maçta çözülecek büyük hata bulunamadı!'}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
        >
          {en ? 'Back to analysis' : 'Analize Dön'}
        </button>
      </div>
    );
  }

  const recordFsrs = (move: AnalyzedMove, clean: boolean, hintLevel: number, elapsedMs: number) => {
    const id = mistakeCardKey({ fenBefore: move.fenBefore, bestMoveUci: move.bestMoveUci });
    const grade = gradeMistakeAttempt(clean, hintLevel, elapsedMs);
    const next = scheduleMistakeCard(fsrsMapRef.current.get(id), id, grade, Date.now());
    fsrsMapRef.current.set(id, next);
    void putMistakeCard(next);
  };

  const handleNext = (res: MistakeDrillResult) => {
    if (!current) return;
    const clean = res.solved && !res.assisted;
    if (res.solved || res.assisted) {
      recordFsrs(current, clean, res.hintLevel, res.elapsedMs);
    }
    const outcome: 'first' | 'assisted' | 'skipped' = !res.solved
      ? 'skipped'
      : res.assisted
        ? 'assisted'
        : 'first';
    setResults((prev) => [...prev, outcome]);
    setIndex((i) => i + 1);
  };

  const firstCount = results.filter((r) => r === 'first').length;
  const assistedCount = results.filter((r) => r === 'assisted').length;
  const skippedCount = results.filter((r) => r === 'skipped').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 bg-yuzey border border-cizgi rounded-xl px-3.5 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={en ? 'Back to analysis' : 'Analize dön'}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="text-xs font-bold text-ana flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {trainingLabel(userColor, lang)} ({Math.min(index + 1, puzzles.length)} / {puzzles.length})
              </span>
            </div>
            <div className="text-[11px] text-metin-soluk">
              {en ? 'Fix your mistakes and sync progress with FSRS Coach' : 'Hatalarını düzelt; ilerleme FSRS Koç ile senkronlanır'}
            </div>
          </div>
        </div>
        <span className="text-xs font-mono text-ana font-semibold shrink-0">
          {firstCount} {en ? 'unassisted' : 'yardımsız'}
        </span>
      </div>

      {!current || !drillCard ? (
        <div className="bg-yuzey border border-cizgi rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-base text-metin" role="status">
            {en ? 'Game mistake drill complete' : 'Maç hata antrenmanı tamamlandı'} · {puzzles.length}
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-zemin border border-cizgi p-3">
              <strong className="block text-xl font-mono text-ana">{firstCount}</strong>
              <span className="text-metin-soluk">{en ? 'First try' : 'İlk deneme'}</span>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3">
              <strong className="block text-xl font-mono text-safran">{assistedCount}</strong>
              <span className="text-metin-soluk">{en ? 'With help' : 'Yardımlı'}</span>
            </div>
            <div className="rounded-xl bg-zemin border border-cizgi p-3">
              <strong className="block text-xl font-mono text-metin-soluk">{skippedCount}</strong>
              <span className="text-metin-soluk">{en ? 'Skipped' : 'Geçilen'}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setIndex(0);
                setResults([]);
              }}
              className="flex-1 min-h-10 px-4 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> {en ? 'Restart drill' : 'Baştan çalış'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-10 px-4 rounded-xl bg-ana text-ana-ustu text-xs font-bold hover:opacity-95"
            >
              {en ? 'Back to analysis' : 'Analize Dön'}
            </button>
          </div>
        </div>
      ) : (
        <MistakeDrillCard
          key={drillCard.id}
          card={drillCard}
          index={index}
          total={puzzles.length}
          theme={theme}
          motifLabel={current.explanation?.puzzleTheme ? themeLabelTr(current.explanation.puzzleTheme) : undefined}
          nextLabel={
            index + 1 < puzzles.length
              ? en
                ? 'Next mistake →'
                : 'Sonraki hata →'
              : en
                ? 'See summary →'
                : 'Özeti gör →'
          }
          onNext={handleNext}
          onPlayFromFen={onPlayFromFen}
        />
      )}
    </div>
  );
}
