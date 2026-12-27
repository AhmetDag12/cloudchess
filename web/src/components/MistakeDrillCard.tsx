import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { CheckCircle2, Eye, HelpCircle, Play, RotateCcw } from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import type { MoveClass } from '../engine/analyzer';
import { useI18n } from '../i18n';
import type { BoardTheme } from '../storage/settings';
import { isLegalPromotion } from '../utils/chessHelpers';
import { evaluateRetryAttempt } from '../utils/retrySession';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { MoveBadge } from './MoveBadge';
import { MoveNote } from './MoveNote';
import { PromotionModal } from './PromotionModal';

export interface MistakeDrillStep {
  before: string;
  after: string;
  san: string;
  lan: string;
  from: string;
  to: string;
}

export interface MistakeDrillCardData {
  id: string;
  color: 'w' | 'b';
  fenBefore: string;
  playedSan: string;
  ply: number;
  classification?: MoveClass;
  motif?: string;
  puzzleTheme?: string;
  textTr?: string;
  textEn?: string;
  prevMoveUci?: string;
  bestMoveUci: string;
  bestMoveSan: string;
  best2Uci?: string;
  best2CpDiff?: number;
  refutationPvUci?: string[];
  refutationSan?: string;
  pvSan?: string[];
  line: MistakeDrillStep[];
  headerTitle?: string;
  headerMeta?: string;
}

export interface MistakeDrillResult {
  solved: boolean;
  assisted: boolean;
  hintLevel: number;
  elapsedMs: number;
}

interface MistakeDrillCardProps {
  card: MistakeDrillCardData;
  index: number;
  total: number;
  theme?: BoardTheme;
  motifLabel?: string;
  nextLabel?: string;
  skipLabel?: string;
  showMoveNote?: boolean;
  onAttemptWrongOrHelp?: () => void;
  onSolved?: (info: { assisted: boolean; hintLevel: number; elapsedMs: number }) => void;
  onNext: (result: MistakeDrillResult) => void;
  onSuspend?: () => void;
  onAnalyze?: (fen: string) => void;
  onPlayFromFen?: (fen: string) => void;
  onTrainTheme?: (theme: string) => void;
}

const BTN =
  'min-h-10 px-3 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-40 text-metin text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5';
const PRIMARY =
  'min-h-10 px-4 rounded-xl bg-ana text-ana-ustu text-xs font-bold hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-1.5';

export function buildSingleStepLine(fenBefore: string, bestMoveUci: string): MistakeDrillStep[] {
  if (!bestMoveUci || bestMoveUci.length < 4) return [];
  try {
    const board = new Chess(fenBefore);
    const m = board.move({
      from: bestMoveUci.slice(0, 2),
      to: bestMoveUci.slice(2, 4),
      ...(bestMoveUci[4] ? { promotion: bestMoveUci[4] as PromotionPiece } : {}),
    });
    return [{ before: m.before, after: m.after, san: m.san, lan: m.lan, from: m.from, to: m.to }];
  } catch {
    return [];
  }
}

export function MistakeDrillCard({
  card,
  index,
  total,
  theme,
  motifLabel,
  nextLabel,
  skipLabel,
  showMoveNote = true,
  onAttemptWrongOrHelp,
  onSolved,
  onNext,
  onSuspend,
  onAnalyze,
  onPlayFromFen,
  onTrainTheme,
}: MistakeDrillCardProps) {
  const { lang } = useI18n();
  const en = lang === 'en';

  const line = useMemo(
    () => (card.line.length > 0 ? card.line : buildSingleStepLine(card.fenBefore, card.bestMoveUci)),
    [card.line, card.fenBefore, card.bestMoveUci]
  );

  const [step, setStep] = useState(0);
  const [solved, setSolved] = useState(false);
  const [assisted, setAssisted] = useState(false);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [showSolution, setShowSolution] = useState(false);
  const [wrongSan, setWrongSan] = useState('');
  const [goodAltSan, setGoodAltSan] = useState('');
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [replying, setReplying] = useState<{ fen: string; from: Key; to: Key; san: string } | null>(null);
  const [solvedAlt, setSolvedAlt] = useState<{ fen: string; from: Key; to: Key; san: string } | null>(null);
  const [refutationView, setRefutationView] = useState<{ fen: string; lastMove?: [Key, Key]; label: string } | null>(
    null
  );
  const [resetSig, setResetSig] = useState(0);

  const startMsRef = useRef<number>(Date.now());
  const replyTimerRef = useRef<number | null>(null);
  const refTimersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    if (replyTimerRef.current !== null) {
      window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    for (const id of refTimersRef.current) window.clearTimeout(id);
    refTimersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const ply = step * 2;
  const target = line[ply] ?? line[0];
  const orientation = card.color === 'w' ? 'white' : 'black';

  const leadInLastMove: [Key, Key] | undefined =
    ply === 0 && card.prevMoveUci && card.prevMoveUci.length >= 4
      ? [card.prevMoveUci.slice(0, 2) as Key, card.prevMoveUci.slice(2, 4) as Key]
      : undefined;

  const stepLast = solved && solvedAlt ? solvedAlt : replying ? replying : line[solved ? ply : ply - 1];
  const boardLastMove: [Key, Key] | undefined = refutationView
    ? refutationView.lastMove
    : stepLast
      ? [stepLast.from as Key, stepLast.to as Key]
      : leadInLastMove;

  const fen = refutationView
    ? refutationView.fen
    : solved && solvedAlt
      ? solvedAlt.fen
      : replying
        ? replying.fen
        : solved && target
          ? target.after
          : target?.before ?? card.fenBefore;

  const hintShapes: DrawShape[] = useMemo(() => {
    if (!target || refutationView || replying) return [];
    if (solved) {
      const from = solvedAlt?.from ?? (target.from as Key);
      const to = solvedAlt?.to ?? (target.to as Key);
      return [{ orig: from, dest: to, brush: 'green' }];
    }
    if (showSolution || hintLevel >= 3) {
      return [{ orig: target.from as Key, dest: target.to as Key, brush: 'green' }];
    }
    if (hintLevel === 2) {
      return [{ orig: target.from as Key, brush: 'yellow' }];
    }
    return [];
  }, [target, refutationView, replying, solved, solvedAlt, showSolution, hintLevel]);

  const triggerHint = useCallback(() => {
    if (solved || replying || refutationView) return;
    setHintLevel((h) => Math.min(3, h + 1) as 0 | 1 | 2 | 3);
    setAssisted(true);
    onAttemptWrongOrHelp?.();
  }, [solved, replying, refutationView, onAttemptWrongOrHelp]);

  const handleAdvance = useCallback(() => {
    clearTimers();
    onNext({
      solved,
      assisted: assisted || hintLevel > 0 || showSolution,
      hintLevel,
      elapsedMs: Date.now() - startMsRef.current,
    });
  }, [clearTimers, onNext, solved, assisted, hintLevel, showSolution]);

  // Keyboard shortcuts: H = next hint, Enter/Space = advance when solved
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || pendingPromo) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === 'INPUT' ||
          el.tagName === 'TEXTAREA' ||
          el.tagName === 'SELECT' ||
          el.isContentEditable)
      ) {
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && !solved && !replying && !refutationView) {
        e.preventDefault();
        triggerHint();
      } else if ((e.key === 'Enter' || e.key === ' ') && solved) {
        if (el && (el.tagName === 'BUTTON' || el.tagName === 'A')) return;
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingPromo, solved, replying, refutationView, triggerHint, handleAdvance]);

  const commitMove = useCallback(
    (from: string, to: string, promo?: PromotionPiece) => {
      if (!target || solved || replying || refutationView) return;
      const uci = `${from}${to}${promo ?? ''}`;
      const res = evaluateRetryAttempt(
        fen,
        uci,
        target.lan,
        Boolean(line[ply + 2]),
        ply === 0 ? { best2Uci: card.best2Uci, best2CpDiff: card.best2CpDiff } : undefined
      );

      if (res.outcome === 'invalid') {
        setResetSig((n) => n + 1);
        return;
      }
      if (res.outcome === 'good_alt') {
        setGoodAltSan(res.san);
        setWrongSan('');
        setResetSig((n) => n + 1);
        return;
      }
      if (res.outcome === 'wrong') {
        soundEngine.play('wrong');
        setGoodAltSan('');
        setWrongSan(res.san);
        setAssisted(true);
        onAttemptWrongOrHelp?.();
        setResetSig((n) => n + 1);
        return;
      }

      setWrongSan('');
      setGoodAltSan('');
      setHintLevel(0);

      if (res.outcome === 'solved') {
        soundEngine.play('solved');
        if (res.alternateMate) {
          setSolvedAlt({ fen: res.fenAfter, from: res.from as Key, to: res.to as Key, san: res.san });
        }
        setSolved(true);
        const wasAssisted = assisted || hintLevel > 0 || showSolution;
        onSolved?.({
          assisted: wasAssisted,
          hintLevel,
          elapsedMs: Date.now() - startMsRef.current,
        });
        setResetSig((n) => n + 1);
        return;
      }

      // Multi-ply continuation: play user move, then animate opponent reply
      try {
        const userBoard = new Chess(fen);
        const playedMove = userBoard.move({ from, to, ...(promo ? { promotion: promo } : {}) });
        soundEngine.playForMove(playedMove, userBoard.isCheck());
      } catch {
        soundEngine.play('move');
      }
      setReplying({ fen: res.fenAfter, from: res.from as Key, to: res.to as Key, san: res.san });
      clearTimers();
      const oppReply = line[ply + 1];
      replyTimerRef.current = window.setTimeout(() => {
        replyTimerRef.current = null;
        if (oppReply) {
          try {
            const replyBoard = new Chess(oppReply.before);
            const oppMove = replyBoard.move(oppReply.lan);
            soundEngine.playForMove(oppMove, replyBoard.isCheck());
          } catch {
            // ignore
          }
        }
        setReplying(null);
        setStep((s) => s + 1);
        setResetSig((n) => n + 1);
      }, 400);
    },
    [
      target,
      solved,
      replying,
      refutationView,
      fen,
      line,
      ply,
      card.best2Uci,
      card.best2CpDiff,
      assisted,
      hintLevel,
      showSolution,
      onAttemptWrongOrHelp,
      onSolved,
      clearTimers,
    ]
  );

  const handleBoardMove = (from: string, to: string) => {
    if (solved || replying || refutationView) return;
    if (isLegalPromotion(fen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    commitMove(from, to);
  };

  const playRefutation = () => {
    clearTimers();
    try {
      const board = new Chess(card.fenBefore);
      const blunder = board.move(card.playedSan);
      if (!blunder) return;
      const steps: Array<{
        fen: string;
        lastMove: [Key, Key];
        label: string;
        move: ReturnType<Chess['move']>;
        check: boolean;
      }> = [
        {
          fen: board.fen(),
          lastMove: [blunder.from as Key, blunder.to as Key],
          label: `${en ? 'Played:' : 'Oynanan:'} ${blunder.san}`,
          move: blunder,
          check: board.isCheck(),
        },
      ];
      for (const uci of (card.refutationPvUci ?? []).slice(0, 4)) {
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
      steps.forEach((s, idx) => {
        const tId = window.setTimeout(() => {
          soundEngine.playForMove(s.move, s.check);
          setRefutationView({ fen: s.fen, lastMove: s.lastMove, label: s.label });
        }, idx * 720);
        refTimersRef.current.push(tId);
      });
    } catch {
      // ignore invalid refutation
    }
  };

  if (!target) return null;

  const explanationText = en ? card.textEn || card.textTr : card.textTr || card.textEn;
  const hasRefutation = Boolean(
    card.playedSan && ((card.refutationPvUci && card.refutationPvUci.length > 0) || card.refutationSan)
  );
  const moveNum = Math.max(1, Math.ceil((card.ply || 1) / 2));

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-xs">
        <strong className="font-mono text-metin">
          {index + 1} / {total}
        </strong>
        <progress
          className="flex-1 min-w-0 h-2 accent-ana"
          aria-label={en ? 'Round progress' : 'Tur ilerlemesi'}
          max={Math.max(1, total)}
          value={index + Number(solved)}
        />
        <span className="font-semibold text-metin-soluk shrink-0">
          {solved
            ? en
              ? 'Solved'
              : 'Çözüldü'
            : replying
              ? en
                ? 'Opponent replying…'
                : 'Rakip yanıtlıyor…'
              : card.color === 'w'
                ? en
                  ? 'White to move'
                  : 'Beyaz oynar'
                : en
                  ? 'Black to move'
                  : 'Siyah oynar'}
        </span>
      </div>

      {line.length > 1 && (
        <div className="flex items-center flex-wrap gap-2 text-xs" role="status">
          <strong className="text-ana">
            {en ? 'Move' : 'Hamlen'} {step + 1} / {Math.ceil(line.length / 2)}
          </strong>
          {line.slice(0, ply + Number(solved || Boolean(replying))).map((m, i) => (
            <span key={i} className={i % 2 ? 'text-metin-soluk font-mono' : 'font-bold font-mono'}>
              {m.san}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        <BoardStage
          compact
          board={
            <div className="relative w-full h-full">
              <Board
                fill
                fen={fen}
                orientation={orientation}
                theme={theme}
                lastMove={boardLastMove}
                movableColor={solved || pendingPromo || replying || refutationView ? undefined : orientation}
                arrows={hintShapes}
                resetSignal={resetSig}
                onMove={handleBoardMove}
              />
              {refutationView && (
                <div className="absolute top-2 left-2 right-2 z-20 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-yuzey/95 border border-tehlike/50 text-xs shadow-md">
                  <span className="font-mono font-semibold text-tehlike truncate">{refutationView.label}</span>
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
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
                color={card.color}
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

        <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-3 text-xs min-w-0">
          <div className="space-y-1">
            <div className="text-sm font-bold text-metin flex flex-wrap items-center gap-1.5">
              <span>{card.headerTitle || motifLabel || (en ? 'Find the best move' : 'En iyi hamleyi bul')}</span>
              {card.classification && <MoveBadge classification={card.classification} size="xs" />}
            </div>
            <div className="text-[11px] text-metin-soluk flex flex-wrap items-center gap-1.5">
              <span>{en ? 'Played:' : 'Oynanan:'}</span>
              <span className="font-mono font-semibold text-tehlike">
                {moveNum}
                {card.color === 'w' ? '.' : '...'} {card.playedSan}
              </span>
              {card.headerMeta && <span>· {card.headerMeta}</span>}
            </div>
          </div>

          {hintLevel >= 1 && !solved && !showSolution && (
            <div className="p-2.5 rounded-xl bg-safran/10 border border-safran/35 text-metin space-y-1">
              <div className="font-semibold text-safran">
                {hintLevel === 1
                  ? en
                    ? `Hint 1/3 · Focus: ${motifLabel || 'Look for a forcing move'}`
                    : `İpucu 1/3 · Odak: ${motifLabel || 'Zorlayıcı bir hamle ara'}`
                  : hintLevel === 2
                    ? en
                      ? `Hint 2/3 · Move the piece on ${target.from}`
                      : `İpucu 2/3 · ${target.from} karesindeki taşı oyna`
                    : en
                      ? `Hint 3/3 · Best move: ${target.san}`
                      : `İpucu 3/3 · En iyi hamle: ${target.san}`}
              </div>
              {hintLevel >= 3 && explanationText && (
                <p className="text-[11px] text-metin-soluk leading-relaxed">{explanationText}</p>
              )}
            </div>
          )}

          {goodAltSan && !solved && (
            <div role="status" className="p-2.5 rounded-xl bg-ana/10 border border-ana/35 text-ana font-semibold">
              {en
                ? `${goodAltSan} is a solid alternative, but there is an even sharper move — try again!`
                : `${goodAltSan} sağlam bir alternatif, ama daha keskin bir yol var — tekrar dene!`}
            </div>
          )}

          {wrongSan && !solved && (
            <div role="status" className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-tehlike">
              <strong className="font-mono">{wrongSan}</strong> ·{' '}
              {en ? 'Try the engine’s choice or press H for a hint.' : 'Motorun önerisini bulmayı dene veya H ile ipucu al.'}
            </div>
          )}

          {solved && (
            <div role="status" className="p-3 rounded-xl bg-ana/15 border border-ana/40 text-ana space-y-1.5">
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {solvedAlt
                    ? en
                      ? `Alternate checkmate! (${solvedAlt.san})`
                      : `Alternatif mat! (${solvedAlt.san})`
                    : `${en ? 'Correct move' : 'Doğru hamle'} · ${target.san}`}
                </span>
                <span className="text-[10px] font-normal text-metin-soluk">
                  {assisted ? (en ? 'Assisted' : 'Yardımlı') : en ? 'First try' : 'İlk deneme'}
                </span>
              </div>
              {explanationText && <p className="text-[11px] text-metin leading-relaxed">{explanationText}</p>}
              {card.pvSan && card.pvSan.length > 0 && (
                <div className="font-mono text-[11px] text-metin-soluk">
                  {en ? 'Continuation' : 'Devam yolu'} · {card.pvSan.join(' ')}
                </div>
              )}
            </div>
          )}

          {solved && showMoveNote && (
            <MoveNote before={target.before} san={solvedAlt?.san ?? target.san} after={fen} />
          )}

          {showSolution && !solved && (
            <div className="p-2.5 rounded-xl bg-safran/15 border border-safran/45 text-metin space-y-1">
              <div>
                {en ? 'Solution' : 'Çözüm'} · <strong className="font-mono text-ana">{target.san}</strong>
              </div>
              {explanationText && <p className="text-[11px] text-metin-soluk leading-relaxed">{explanationText}</p>}
              {card.pvSan && card.pvSan.length > 1 && (
                <div className="font-mono text-[11px] text-metin-soluk">{card.pvSan.join(' ')}</div>
              )}
            </div>
          )}

          {!solved && !pendingPromo && !replying && !refutationView && (
            <KeyboardMoveInput
              key={`${card.id}-${ply}`}
              fen={fen}
              onPlayMove={(from, to, promo) => commitMove(from, to, promo)}
            />
          )}

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            <button
              type="button"
              onClick={triggerHint}
              disabled={solved || Boolean(replying) || refutationView !== null}
              className={BTN}
            >
              <HelpCircle className="w-3.5 h-3.5 text-ana" />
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
              onClick={() => {
                setShowSolution(true);
                setAssisted(true);
                onAttemptWrongOrHelp?.();
              }}
              disabled={solved || Boolean(replying)}
              className={BTN}
            >
              <Eye className="w-3.5 h-3.5 text-safran" /> {en ? 'Solution' : 'Çözüm'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {hasRefutation && (solved || hintLevel >= 2 || showSolution || Boolean(wrongSan)) && (
              <button
                type="button"
                onClick={playRefutation}
                className={`${BTN} text-tehlike flex-1`}
              >
                <Play className="w-3.5 h-3.5" /> {en ? 'Why did my move lose?' : 'Hamlem neden kaybetti?'}
              </button>
            )}
            {onAnalyze && (solved || hintLevel >= 2 || showSolution) && (
              <button type="button" onClick={() => onAnalyze(target.before)} className={`${BTN} flex-1`}>
                {en ? 'Analyze' : 'İncele'}
              </button>
            )}
            {onPlayFromFen && (
              <button type="button" onClick={() => onPlayFromFen(target.before)} className={`${BTN} flex-1`}>
                {en ? 'Play vs Maia' : 'Maia ile oyna'}
              </button>
            )}
            {onTrainTheme && card.puzzleTheme && (
              <button type="button" onClick={() => onTrainTheme(card.puzzleTheme!)} className={BTN}>
                {en ? 'Similar puzzles' : 'Benzer bulmacalar'}
              </button>
            )}
            {onSuspend && (
              <button
                type="button"
                onClick={onSuspend}
                className={`${BTN} text-metin-soluk`}
                title={en ? 'Archive this card so it stops appearing' : 'Bu kartı arşivle ve tekrar sorma'}
              >
                {en ? 'Archive' : 'Arşivle'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            {wrongSan && !solved && (
              <button
                type="button"
                onClick={() => {
                  setWrongSan('');
                  setResetSig((n) => n + 1);
                }}
                className={`${BTN} flex-1`}
              >
                <RotateCcw className="w-3.5 h-3.5" /> {en ? 'Retry' : 'Tekrar dene'}
              </button>
            )}
            <button type="button" onClick={handleAdvance} className={`${solved ? PRIMARY : BTN} flex-1`}>
              {solved
                ? nextLabel || (index + 1 < total ? (en ? 'Next →' : 'Sonraki →') : en ? 'Finish' : 'Bitir')
                : skipLabel || (en ? 'Skip →' : 'Geç →')}
            </button>
          </div>
          <div className="text-[10px] text-metin-soluk font-mono text-right">
            {en ? 'Shortcuts: H hint · Enter next' : 'Kısayol: H ipucu · Enter sonraki'}
          </div>
        </div>
      </div>
    </div>
  );
}
