import { trainableMoves, trainingLabel, type ReviewSide } from '../utils/training';
import { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import { ArrowLeft, CheckCircle2, Eye, HelpCircle, RotateCcw, Sparkles } from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import type { AnalyzedMove, GameAnalysis } from '../engine/analyzer';
import { useI18n } from '../i18n';
import type { BoardTheme } from '../storage/settings';
import { isLegalPromotion } from '../utils/chessHelpers';
import { themeLabelTr } from '../utils/lichessApi';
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
}

export function MistakeTrainer({ analysis, theme, onClose, userColor }: MistakeTrainerProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const puzzles = useMemo(
    () => trainableMoves(analysis.moves, userColor),
    [analysis.moves, userColor]
  );

  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<'solving' | 'wrong' | 'solved'>('solving');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [solved, setSolved] = useState<{ fen: string; san: string; from: Key; to: Key; alternate: boolean } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);

  const current: AnalyzedMove | undefined = puzzles[index];

  if (!current) {
    return (
      <div className="bg-yuzey border border-cizgi rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm text-metin-soluk">{en ? 'No major mistakes to practice in this game.' : 'Bu maçta çözülecek büyük hata bulunamadı!'}</p>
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

  const arrows: DrawShape[] = [];
  if (showSolution || status === 'solved') {
    arrows.push({ orig: solved?.from ?? bestOrig, dest: solved?.to ?? bestDest, brush: 'green' });
  } else if (showHint) {
    arrows.push({ orig: bestOrig, brush: 'yellow' });
  }

  const commitMove = (from: string, to: string, promo?: PromotionPiece) => {
    if (status === 'solved') return;
    const probe = new Chess(current.fenBefore);
    try {
      probe.move({ from, to, ...(promo ? { promotion: promo } : {}) });
    } catch {
      setResetSig((n) => n + 1);
      return;
    }

    const matchesBest =
      from === bestOrig && to === bestDest && (!bestPromo || !promo || promo === bestPromo);
    const isAltMate = probe.isCheckmate();

    if (matchesBest || isAltMate) {
      soundEngine.play('solved');
      setSolved({ fen: probe.fen(), san: probe.history()[0], from: from as Key, to: to as Key, alternate: !matchesBest });
      setStatus('solved');
      if (!showHint && !showSolution) setSolvedCount((c) => c + 1);
    } else {
      soundEngine.play('wrong');
      setStatus('wrong');
      setResetSig((n) => n + 1);
    }
  };

  const handleMove = (from: string, to: string) => {
    if (status === 'solved') return;
    if (isLegalPromotion(current.fenBefore, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    commitMove(from, to);
  };

  const nextPuzzle = () => {
    if (index + 1 < puzzles.length) {
      setIndex((i) => i + 1);
      setStatus('solving');
      setSolved(null);
      setPendingPromo(null);
      setShowHint(false);
      setShowSolution(false);
      setResetSig((n) => n + 1);
    } else {
      onClose();
    }
  };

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
            <Board
              fill
              fen={solved?.fen ?? current.fenBefore}
              orientation={orientation}
              theme={theme}
              movableColor={status === 'solved' ? undefined : orientation}
              arrows={arrows}
              resetSignal={resetSig}
              onMove={handleMove}
            />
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

          {showHint && status !== 'solved' && !showSolution && current.explanation && (
            <div className="p-2.5 rounded-xl bg-yuzey-2 border border-safran/40 text-safran">
              {lang === 'en' ? 'Tactical Hint' : 'Taktik İpucu'}:{' '}
              <strong>{themeLabelTr(current.explanation.puzzleTheme)}</strong>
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
                <div className="font-mono text-[11px] mt-1 text-metin-soluk">
                  {current.pvSan.join(' ')}
                </div>
              )}
            </div>
          )}

          {status !== 'solved' && !pendingPromo && (
            <KeyboardMoveInput
              key={`${index}-${current.ply}`}
              fen={current.fenBefore}
              onPlayMove={(from, to, promo) => commitMove(from, to, promo)}
            />
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              disabled={status === 'solved'}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-40 text-metin font-medium transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-ana" /> {en ? 'Hint' : 'İpucu'}
            </button>
            <button
              type="button"
              onClick={() => setShowSolution(true)}
              disabled={status === 'solved'}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-40 text-metin font-medium transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-ana" /> {en ? 'Show solution' : 'Çözümü Göster'}
            </button>
          </div>

          <div className="flex gap-2 pt-1">
            {status === 'wrong' && (
              <button
                type="button"
                onClick={() => {
                  setStatus('solving');
                  setResetSig((n) => n + 1);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {en ? 'Try again' : 'Tekrar Dene'}
              </button>
            )}
            <button
              type="button"
              onClick={nextPuzzle}
              className="flex-1 py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold"
            >
              {index + 1 < puzzles.length ? (en ? 'Next puzzle' : 'Sonraki Bulmaca') : (en ? 'Back to analysis' : 'Analize Dön')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
