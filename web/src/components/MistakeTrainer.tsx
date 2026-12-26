import { trainableMoves, trainingLabel, type ReviewSide } from '../utils/training';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { ArrowLeft, CheckCircle2, Eye, HelpCircle, Play, RotateCcw, Sparkles } from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import type { AnalyzedMove, GameAnalysis } from '../engine/analyzer';
import { useI18n } from '../i18n';
import { getAllMistakeCards, putMistakeCard, type MistakeCardRecord } from '../storage/idb';
import type { BoardTheme } from '../storage/settings';
import { isLegalPromotion } from '../utils/chessHelpers';
import { themeLabelTr } from '../utils/lichessApi';
import { gradeMistakeAttempt, mistakeCardKey, scheduleMistakeCard } from '../utils/mistakeFsrs';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { MoveBadge } from './MoveBadge';
import { PromotionModal } from './PromotionModal';

interface MistakeTrainerProps {
  analysis: GameAnalysis;
  userColor?: ReviewSide;
  theme: BoardTheme;
  onClose: () => void;
  onPlayFromFen?: (fen: string) => void;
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
  const [status, setStatus] = useState<'solving' | 'wrong' | 'good_alt' | 'solved'>('solving');
  const [goodAltSan, setGoodAltSan] = useState('');
  // 3-tier hint: 0 = off, 1 = theme/motif, 2 = piece square, 3 = move arrow
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [showSolution, setShowSolution] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [solved, setSolved] = useState<{ fen: string; san: string; from: Key; to: Key; alternate: boolean } | null>(
    null
  );
  const [refutationView, setRefutationView] = useState<{ fen: string; lastMove?: [Key, Key]; label: string } | null>(
    null
  );
  const [resetSig, setResetSig] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [hadWrong, setHadWrong] = useState(false);
  const fsrsMapRef = useRef<Map<string, MistakeCardRecord>>(new Map());
  const startMsRef = useRef<number>(Date.now());
  const refTimersRef = useRef<number[]>([]);

  useEffect(() => {
    void getAllMistakeCards().then((rows) => {
      const m = new Map<string, MistakeCardRecord>();
      for (const r of rows) m.set(r.id, r);
      fsrsMapRef.current = m;
    });
    return () => {
      for (const id of refTimersRef.current) window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    startMsRef.current = Date.now();
  }, [index]);

  const current: AnalyzedMove | undefined = puzzles[index];

  if (!current) {
    return (
      <div className="bg-yuzey border border-cizgi rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm text-metin-soluk">
          {en ? 'No major mistakes to practice in this game.' : 'Bu maçta çözülecek büyük hata bulunamadı!'}
        </p>
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
        >
          {en ? 'Back to analysis' : 'Analize Dön'}
        </button>
      </div>
    );
  }

  const orientation = current.color === 'w' ? 'white' : 'black';
  const bestOrig = current.bestMoveUci.slice(0, 2) as Key;
  const bestDest = current.bestMoveUci.slice(2, 4) as Key;
  const bestPromo = current.bestMoveUci[4] as PromotionPiece | undefined;
  const prevMove = current.ply >= 2 ? analysis.moves[current.ply - 2] : undefined;
  const leadInLastMove: [Key, Key] | undefined =
    prevMove && prevMove.uci.length >= 4
      ? [prevMove.uci.slice(0, 2) as Key, prevMove.uci.slice(2, 4) as Key]
      : undefined;

  const best2CpDiff = (() => {
    if (!current.best2Uci || !current.best2Eval) return undefined;
    const b1 =
      current.evalBefore.mate !== undefined
        ? current.evalBefore.mate > 0
          ? 1000
          : -1000
        : (current.evalBefore.cp ?? 0);
    const b2 =
      current.best2Eval.mate !== undefined
        ? current.best2Eval.mate > 0
          ? 1000
          : -1000
        : current.best2Eval.cp;
    const sign = current.color === 'w' ? 1 : -1;
    return Math.max(0, Math.round((b1 - b2) * sign));
  })();

  const recordFsrs = (clean: boolean) => {
    const id = mistakeCardKey({ fenBefore: current.fenBefore, bestMoveUci: current.bestMoveUci });
    const grade = gradeMistakeAttempt(clean, hintLevel, Date.now() - startMsRef.current);
    const next = scheduleMistakeCard(fsrsMapRef.current.get(id), id, grade, Date.now());
    fsrsMapRef.current.set(id, next);
    void putMistakeCard(next);
  };

  const arrows: DrawShape[] = [];
  if (!refutationView) {
    if (showSolution || status === 'solved') {
      arrows.push({ orig: solved?.from ?? bestOrig, dest: solved?.to ?? bestDest, brush: 'green' });
    } else if (hintLevel === 2) {
      arrows.push({ orig: bestOrig, brush: 'yellow' });
    } else if (hintLevel >= 3) {
      arrows.push({ orig: bestOrig, dest: bestDest, brush: 'yellow' });
    }
  }

  const commitMove = (from: string, to: string, promo?: PromotionPiece) => {
    if (status === 'solved' || refutationView) return;
    const probe = new Chess(current.fenBefore);
    let played;
    try {
      played = probe.move({ from, to, ...(promo ? { promotion: promo } : {}) });
    } catch {
      setResetSig((n) => n + 1);
      return;
    }

    const matchesBest =
      from === bestOrig && to === bestDest && (!bestPromo || !promo || promo === bestPromo);
    const isAltMate = probe.isCheckmate();

    if (matchesBest || isAltMate) {
      soundEngine.play('solved');
      setSolved({
        fen: probe.fen(),
        san: played.san,
        from: from as Key,
        to: to as Key,
        alternate: !matchesBest,
      });
      setStatus('solved');
      const clean = !hadWrong && hintLevel === 0 && !showSolution;
      if (clean) setSolvedCount((c) => c + 1);
      recordFsrs(clean);
      return;
    }

    const playedUci = `${from}${to}${promo ?? ''}`;
    if (
      current.best2Uci &&
      (playedUci === current.best2Uci || (!promo && current.best2Uci.slice(0, 4) === playedUci)) &&
      (best2CpDiff === undefined || best2CpDiff <= 50)
    ) {
      setGoodAltSan(played.san);
      setStatus('good_alt');
      setResetSig((n) => n + 1);
      return;
    }

    soundEngine.play('wrong');
    setHadWrong(true);
    setStatus('wrong');
    setResetSig((n) => n + 1);
  };

  const handleMove = (from: string, to: string) => {
    if (status === 'solved' || refutationView) return;
    if (isLegalPromotion(current.fenBefore, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    commitMove(from, to);
  };

  const playRefutation = () => {
    for (const id of refTimersRef.current) window.clearTimeout(id);
    refTimersRef.current = [];
    try {
      const board = new Chess(current.fenBefore);
      const blunder = board.move(current.san);
      if (!blunder) return;
      const steps: Array<{ fen: string; lastMove: [Key, Key]; label: string; move: ReturnType<Chess['move']>; check: boolean }> = [
        {
          fen: board.fen(),
          lastMove: [blunder.from as Key, blunder.to as Key],
          label: `${en ? 'Played:' : 'Oynanan:'} ${blunder.san}`,
          move: blunder,
          check: board.isCheck(),
        },
      ];
      for (const uci of (current.afterPvUci ?? []).slice(0, 4)) {
        if (uci.length < 4) break;
        try {
          const m = board.move({
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            ...(uci[4] ? { promotion: uci[4] as PromotionPiece } : {}),
          });
          if (!m) break;
          steps.push({
            fen: board.fen(),
            lastMove: [m.from as Key, m.to as Key],
            label: `${en ? 'Refutation:' : 'Çürütme:'} ${m.san}`,
            move: m,
            check: board.isCheck(),
          });
        } catch {
          break;
        }
      }
      steps.forEach((step, idx) => {
        const id = window.setTimeout(() => {
          soundEngine.playForMove(step.move, step.check);
          setRefutationView({ fen: step.fen, lastMove: step.lastMove, label: step.label });
        }, idx * 750);
        refTimersRef.current.push(id);
      });
    } catch {
      // ignore
    }
  };

  const nextPuzzle = () => {
    for (const id of refTimersRef.current) window.clearTimeout(id);
    refTimersRef.current = [];
    if (status !== 'solved' && (hadWrong || showSolution)) {
      recordFsrs(false);
    }
    if (index + 1 < puzzles.length) {
      setIndex((i) => i + 1);
      setStatus('solving');
      setGoodAltSan('');
      setHadWrong(false);
      setSolved(null);
      setRefutationView(null);
      setPendingPromo(null);
      setHintLevel(0);
      setShowSolution(false);
      setResetSig((n) => n + 1);
    } else {
      onClose();
    }
  };

  const boardFen = refutationView?.fen ?? solved?.fen ?? current.fenBefore;
  const boardLastMove: [Key, Key] | undefined = refutationView
    ? refutationView.lastMove
    : solved
      ? [solved.from, solved.to]
      : leadInLastMove;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 bg-yuzey border border-cizgi rounded-xl px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs font-bold text-ana flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> {trainingLabel(userColor, lang)} ({index + 1} / {puzzles.length})
            </div>
            <div className="text-[11px] text-metin-soluk flex items-center gap-1.5 flex-wrap">
              <span>{en ? 'Played in the game' : 'Maçta oynanan:'}</span>
              <span className="font-mono text-tehlike inline-flex items-center gap-1">
                {Math.ceil(current.ply / 2)}
                {current.color === 'w' ? '.' : '...'} {current.san}
                <MoveBadge classification={current.classification} size="xs" />
              </span>
              <span>{en ? 'Find a better move!' : '— Daha iyi hamleyi bul!'}</span>
            </div>
          </div>
        </div>
        <span className="text-xs font-mono text-ana font-semibold">
          {solvedCount} {en ? 'unassisted' : 'yardımsız'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        <BoardStage
          compact
          board={
            <div className="relative w-full h-full">
              <Board
                fill
                fen={boardFen}
                orientation={orientation}
                theme={theme}
                lastMove={boardLastMove}
                movableColor={status === 'solved' || refutationView ? undefined : orientation}
                arrows={arrows}
                resetSignal={resetSig}
                onMove={handleMove}
              />
              {refutationView && (
                <div className="absolute top-2 left-2 right-2 z-20 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-yuzey/95 border border-tehlike/50 text-xs shadow-md">
                  <span className="font-mono font-semibold text-tehlike truncate">{refutationView.label}</span>
                  <button
                    type="button"
                    onClick={() => {
                      for (const id of refTimersRef.current) window.clearTimeout(id);
                      refTimersRef.current = [];
                      setRefutationView(null);
                      setResetSig((n) => n + 1);
                    }}
                    className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin text-[11px] font-semibold shrink-0"
                  >
                    {en ? 'Back' : 'Konuma dön'}
                  </button>
                </div>
              )}
            </div>
          }
          overlay={
            pendingPromo ? (
              <PromotionModal
                color={current.color}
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

        <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-3 text-xs">
          <div className="text-sm font-semibold text-metin">
            {en
              ? `${current.color === 'w' ? 'White' : 'Black'} to move. Find the best move.`
              : `${current.color === 'w' ? 'Beyaz' : 'Siyah'} oynar. En iyi hamleyi bul.`}
          </div>

          {hintLevel >= 1 && status !== 'solved' && !showSolution && (
            <div className="p-2.5 rounded-xl bg-yuzey-2 border border-safran/40 text-safran space-y-1">
              <div className="font-semibold">
                {hintLevel === 1
                  ? en
                    ? `Hint 1/3 · ${current.explanation ? themeLabelTr(current.explanation.puzzleTheme) : 'Look for a forcing move'}`
                    : `İpucu 1/3 · ${current.explanation ? themeLabelTr(current.explanation.puzzleTheme) : 'Zorlayıcı bir hamle ara'}`
                  : hintLevel === 2
                    ? en
                      ? `Hint 2/3 · Move the piece on ${bestOrig}`
                      : `İpucu 2/3 · ${bestOrig} karesindeki taşı oyna`
                    : en
                      ? `Hint 3/3 · Best move: ${current.bestMoveSan}`
                      : `İpucu 3/3 · En iyi hamle: ${current.bestMoveSan}`}
              </div>
            </div>
          )}

          {status === 'good_alt' && (
            <div role="status" className="p-2.5 rounded-xl bg-ana/10 border border-ana/35 text-ana font-semibold">
              {en
                ? `${goodAltSan} is a solid alternative, but there is an even sharper move — try again!`
                : `${goodAltSan} sağlam bir alternatif, ama daha keskin bir yol var — tekrar dene!`}
            </div>
          )}

          {status === 'wrong' && (
            <div role="status" className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-tehlike">
              {en ? 'Try a better move or ask for a hint.' : 'Bu en iyi hamle değil. Tekrar dene veya ipucu al!'}
            </div>
          )}

          {status === 'solved' && (
            <div role="status" className="p-3 rounded-xl bg-ana/15 border border-ana/40 text-ana space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4" /> {en ? 'Correct move' : 'Doğru hamle'} · {solved?.san}
              </div>
              {!solved?.alternate && current.explanation && (
                <div className="text-[11px] text-metin leading-snug">
                  {lang === 'en' ? current.explanation.textEn : current.explanation.textTr}
                </div>
              )}
              {!solved?.alternate && current.pvSan.length > 0 && (
                <div className="font-mono text-[11px] text-metin-soluk">
                  {en ? 'Continuation' : 'Devam yolu'} · {current.pvSan.join(' ')}
                </div>
              )}
            </div>
          )}

          {showSolution && status !== 'solved' && (
            <div className="p-2.5 rounded-xl bg-safran/15 border border-safran/45 text-metin space-y-1">
              <div>
                {en ? 'Solution' : 'Çözüm'} · <strong className="font-mono">{current.bestMoveSan}</strong>
              </div>
              {current.explanation && (
                <div className="text-[11px] text-metin-soluk leading-snug">
                  {lang === 'en' ? current.explanation.textEn : current.explanation.textTr}
                </div>
              )}
              {current.pvSan.length > 1 && (
                <div className="font-mono text-[11px] mt-1 text-metin-soluk">{current.pvSan.join(' ')}</div>
              )}
            </div>
          )}

          {status !== 'solved' && !pendingPromo && !refutationView && (
            <KeyboardMoveInput
              key={`${index}-${current.ply}`}
              fen={current.fenBefore}
              onPlayMove={(from, to, promo) => commitMove(from, to, promo)}
            />
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setHintLevel((h) => Math.min(3, h + 1) as 0 | 1 | 2 | 3)}
              disabled={status === 'solved'}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-40 text-metin font-medium transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-ana" />{' '}
              {hintLevel === 0
                ? en
                  ? 'Hint (1/3)'
                  : 'İpucu (1/3)'
                : hintLevel === 1
                  ? en
                    ? 'Piece (2/3)'
                    : 'Taş (2/3)'
                  : en
                    ? 'Move (3/3)'
                    : 'Hamle (3/3)'}
            </button>
            <button
              type="button"
              onClick={() => setShowSolution(true)}
              disabled={status === 'solved'}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-safran/60 disabled:opacity-40 text-metin font-medium transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-safran" /> {en ? 'Solution' : 'Çözüm'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {current.afterPvUci && current.afterPvUci.length > 0 && (
              <button
                type="button"
                onClick={playRefutation}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-tehlike/50 text-tehlike font-medium transition-colors"
              >
                <Play className="w-3.5 h-3.5" /> {en ? 'Why did my move lose?' : 'Hamlem neden kaybetti?'}
              </button>
            )}
            {onPlayFromFen && (
              <button
                type="button"
                onClick={() => onPlayFromFen(current.fenBefore)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
              >
                {en ? 'Play vs Maia' : 'Maia ile oyna'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            {status === 'wrong' && (
              <button
                type="button"
                onClick={() => {
                  setStatus('solving');
                  setResetSig((n) => n + 1);
                }}
                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-metin font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {en ? 'Retry' : 'Tekrar dene'}
              </button>
            )}
            <button
              type="button"
              onClick={nextPuzzle}
              className="flex-1 py-2.5 rounded-xl bg-ana text-ana-ustu font-bold hover:opacity-95 transition-opacity"
            >
              {index + 1 < puzzles.length
                ? en
                  ? 'Next mistake →'
                  : 'Sonraki hata →'
                : en
                  ? 'Finish training'
                  : 'Antrenmanı bitir'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
