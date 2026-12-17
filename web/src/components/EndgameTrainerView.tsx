import { lessonGuide } from '../utils/positionGuide';
import { uiText } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Settings,
  Trophy,
  Undo2,
} from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  ENDGAME_LESSONS,
  type EndgameCategory,
  type EndgameLesson,
} from '../data/endgameLessons';
import { StockfishClient } from '../engine/stockfish';
import { useI18n } from '../i18n';
import type { UserSettings } from '../storage/settings';
import { loadEndgameProgress, markEndgameLessonCompleted } from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { PromotionModal } from './PromotionModal';

interface EndgameTrainerViewProps {
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onLessonCompleted?: () => void;
}

interface TablebaseResponse {
  category?: 'win' | 'loss' | 'draw' | 'cursed-win' | 'blessed-loss' | 'unknown';
  moves?: Array<{ uci: string; san: string; category?: string }>;
}

function countBoardPieces(fen: string): number {
  return fen.split(' ')[0].replace(/[^pnbrqkPNBRQK]/g, '').length;
}

export function EndgameTrainerView({
  settings,
  onBack,
  onOpenSettings,
  onLessonCompleted,
}: EndgameTrainerViewProps) {
  const { t, lang } = useI18n();
  const [categoryFilter, setCategoryFilter] = useState<'all' | EndgameCategory>('all');
  const [lessonId, setLessonId] = useState<string>(ENDGAME_LESSONS[0].id);
  const [progress, setProgress] = useState(() => loadEndgameProgress());

  const lesson: EndgameLesson = useMemo(
    () => ENDGAME_LESSONS.find((l) => l.id === lessonId) ?? ENDGAME_LESSONS[0],
    [lessonId]
  );

  const [fenHistory, setFenHistory] = useState<string[]>([lesson.fen]);
  const currentFen = fenHistory[fenHistory.length - 1];
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [userMovesMade, setUserMovesMade] = useState(0);
  const [status, setStatus] = useState<'playing' | 'thinking' | 'completed'>('playing');
  const [blunderWarning, setBlunderWarning] = useState<'lessons.blunderWinLost' | 'lessons.blunderDrawLost' | 'offline' | null>(null);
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
  const [evalSource, setEvalSource] = useState<'syzygy' | 'stockfish'>(() =>
    countBoardPieces(lesson.fen) <= 7 ? 'syzygy' : 'stockfish'
  );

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
    setLastMove(undefined);
    setUserMovesMade(0);
    setStatus('playing');
    setBlunderWarning(null);
    setHintMoveUci(null);
    setHintLoading(false);
    setShowTextHint(false);
    setPendingPromo(null);
    setEvalSource(countBoardPieces(target.fen) <= 7 ? 'syzygy' : 'stockfish');
    setResetSig((n) => n + 1);
  }, []);

  useEffect(() => {
    resetLesson(lesson);
  }, [lesson, resetLesson]);

  const completeLesson = useCallback(
    (targetId: string) => {
      soundEngine.play('solved');
      const next = markEndgameLessonCompleted(targetId);
      setProgress(next);
      setStatus('completed');
      onLessonCompleted?.();
    },
    [onLessonCompleted]
  );

  const evaluatePosition = useCallback(
    async (
      fen: string,
      signal: AbortSignal
    ): Promise<{
      bestMove: string;
      tbCategory?: TablebaseResponse['category'];
      cpWhite?: number;
      mateWhite?: number;
    }> => {
      if (countBoardPieces(fen) <= 7) {
        try {
          const res = await fetch(
            `https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(fen)}`,
            { signal }
          );
          if (res.ok) {
            const data = (await res.json()) as TablebaseResponse;
            if (data.moves && data.moves.length > 0 && data.moves[0].uci) {
              if (!signal.aborted) setEvalSource('syzygy');
              return {
                bestMove: data.moves[0].uci,
                tbCategory: data.category,
              };
            }
          }
        } catch {
          if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        }
      }

      if (!sfRef.current) sfRef.current = new StockfishClient();
      const ev = await sfRef.current.evaluateFen(fen, 12, signal);
      if (!signal.aborted) setEvalSource('stockfish');
      return {
        bestMove: ev.bestMove,
        cpWhite: ev.cp,
        mateWhite: ev.mate,
      };
    },
    []
  );

  const isBlunderAfterUserMove = (
    targetLesson: EndgameLesson,
    evalInfo: {
      tbCategory?: TablebaseResponse['category'];
      cpWhite?: number;
      mateWhite?: number;
    }
  ): boolean => {
    if (evalInfo.tbCategory && evalInfo.tbCategory !== 'unknown') {
      // Syzygy her zaman hamle sırası kendisinde olan (yani rakip) bakış açısındandır
      if (targetLesson.goal === 'win') {
        return evalInfo.tbCategory !== 'loss';
      }
      return evalInfo.tbCategory === 'win';
    }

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
      setLastMove([from as Key, to as Key]);
      setUserMovesMade(nextUserMoves);
      setHintMoveUci(null);
      setHintLoading(false);
      setShowTextHint(false);
      setBlunderWarning(null);

      // 1. Oyun bitti mi?
      if (probe.isCheckmate()) {
        completeLesson(lesson.id);
        return;
      }
      if (probe.isDraw()) {
        if (lesson.goal === 'draw') {
          completeLesson(lesson.id);
        } else {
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

        const isBlunder = isBlunderAfterUserMove(lesson, res);
        if (isBlunder) {
          setBlunderWarning(
            lesson.goal === 'win' ? 'lessons.blunderWinLost' : 'lessons.blunderDrawLost'
          );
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
        setFenHistory([...nextHistory, oppChess.fen()]);
        setLastMove([replyUci.slice(0, 2) as Key, replyUci.slice(2, 4) as Key]);

        if (oppChess.isCheckmate()) {
          setBlunderWarning(
            lesson.goal === 'win' ? 'lessons.blunderWinLost' : 'lessons.blunderDrawLost'
          );
          setStatus('playing');
          return;
        }

        if (oppChess.isDraw()) {
          if (lesson.goal === 'draw') {
            completeLesson(lesson.id);
            return;
          }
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
    [status, blunderWarning, currentFen, fenHistory, userMovesMade, lesson, completeLesson, evaluatePosition]
  );

  const handleBoardMove = (from: string, to: string) => {
    if (status !== 'playing' || blunderWarning) return;
    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    void commitMove(from, to);
  };

  const handleUndoLastUserTurn = () => {
    if (fenHistory.length <= 1) return;
    abortRef.current?.abort();
    // Kullanicinin son hamlesine (2 yarim-hamle veya 1 yarim-hamle geri) don
    const backSteps =
      fenHistory.length >= 3 && new Chess(currentFen).turn() === lesson.playerColor ? 2 : 1;
    const sliced = fenHistory.slice(0, Math.max(1, fenHistory.length - backSteps));
    setFenHistory(sliced);
    setLastMove(undefined);
    setShowTextHint(false);
    setBlunderWarning(null);
    setHintMoveUci(null);
    setHintLoading(false);
    setStatus('playing');
    setUserMovesMade((m) => Math.max(0, m - 1));
    setResetSig((n) => n + 1);
  };

  const handleShowHint = async () => {
    setShowTextHint(true);
    if (status !== 'playing' || hintLoading) return;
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

  const filteredLessons = useMemo(
    () =>
      categoryFilter === 'all'
        ? ENDGAME_LESSONS
        : ENDGAME_LESSONS.filter((l) => l.category === categoryFilter),
    [categoryFilter]
  );

  const arrows: DrawShape[] =
    hintMoveUci && hintMoveUci.length >= 4
      ? [
          {
            orig: hintMoveUci.slice(0, 2) as Key,
            dest: hintMoveUci.slice(2, 4) as Key,
            brush: 'green',
          },
        ]
      : [];

  const completedCount = progress.completedIds.length;
  const nextLessonIdx =
    (ENDGAME_LESSONS.findIndex((l) => l.id === lesson.id) + 1) % ENDGAME_LESSONS.length;

  return (
    <div className="min-h-screen bg-zemin text-metin flex flex-col">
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
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-metin truncate flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-safran shrink-0" />
              <span>{t('lessons.title')}</span>
            </h1>
            <p className="text-[11px] text-metin-soluk truncate">{t('lessons.subtitle')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi font-mono text-xs font-bold text-ana tabular">
            {completedCount}/{ENDGAME_LESSONS.length}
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

      <main className="flex-1 w-full max-w-6xl mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        <div className="space-y-3">
          <BoardStage
            compact
            board={
              <Board
                fill
                fen={currentFen}
                orientation={lesson.playerColor === 'w' ? 'white' : 'black'}
                theme={settings.boardTheme}
                lastMove={lastMove}
                movableColor={
                  status === 'playing' && !blunderWarning ? (lesson.playerColor === 'w' ? 'white' : 'black') : undefined
                }
                arrows={arrows}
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

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              disabled={status !== 'playing' || hintLoading || !!blunderWarning}
              onClick={handleShowHint}
              className="flex-1 py-2 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Lightbulb className="w-3.5 h-3.5 text-safran" />{' '}
              {hintLoading ? '...' : t('lessons.hintBtn')}
            </button>
            <button
              type="button"
              disabled={fenHistory.length <= 1 || status === 'thinking'}
              onClick={handleUndoLastUserTurn}
              className="flex-1 py-2 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Undo2 className="w-3.5 h-3.5 text-ana" /> {t('lessons.undoBtn')}
            </button>
            <button
              type="button"
              onClick={() => resetLesson(lesson)}
              className="py-2 px-3 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-metin-soluk" /> {t('lessons.resetBtn')}
            </button>
          </div>
        </div>

        {/* Sag Kolon: Aktif Ders Koçlugu & 16 Ders Secicisi */}
        <div className="space-y-3 min-w-0">
          <div className="kart p-4 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-sm text-metin">
                {lang === 'en' ? lesson.titleEn : lesson.titleTr}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold border border-cizgi bg-yuzey-2 text-metin-soluk">
                  {evalSource === 'syzygy' ? uiText("Syzygy 7-Taş", "Syzygy 7-piece") : 'Stockfish'}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-semibold text-[11px] border ${
                    lesson.goal === 'win'
                      ? 'bg-ana/15 border-ana/45 text-ana'
                      : 'bg-safran/15 border-safran/45 text-safran'
                  }`}
                >
                  {lesson.goal === 'win' ? t('lessons.goalWin') : t('lessons.goalDraw')}
                </span>
              </div>
            </div>

            <p className="text-metin-soluk leading-relaxed">
              {lang === 'en' ? lesson.objectiveEn : lesson.objectiveTr}
            </p>

            {lesson.goal === 'draw' && status !== 'completed' && (
              <p className="text-xs font-semibold text-ana">
                {lang === 'en' ? 'Hold the position for this many turns' : 'Beraberliği koruman gereken hamle sayısı'}
                {' · '}{Math.max(0, userMovesMade - (blunderWarning || status === 'thinking' ? 1 : 0))}/{lesson.targetPliesToDraw ?? 10}
              </p>
            )}
            {status !== 'thinking' && guide && !blunderWarning && (
              <div className="border-l-2 border-ana pl-3 text-sm leading-relaxed">
                <strong className="block text-ana">{status === 'completed'
                  ? uiText('Bir kez daha', 'Try it again') : uiText('Hamleden önce', 'Before you move')}</strong>
                {guide}
              </div>
            )}
            {blunderWarning && status === 'playing' && new Chess(currentFen).isStalemate() &&
              <p className="text-sm">{guide}</p>}
            {showTextHint && userMovesMade === 0 && (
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
            {status === 'thinking' && (
              <div className="text-[11px] font-mono text-metin-soluk">{t('lessons.thinking')}</div>
            )}

            {blunderWarning && status !== 'completed' && (
              <div className="p-2.5 rounded-xl bg-safran/15 border border-safran/60 text-safran flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{blunderWarning === 'offline'
                    ? uiText('Savunma hamlesi hesaplanamadı. Geri alıp tekrar dene.', 'Could not calculate a reply. Undo and try again.')
                    : t(blunderWarning)}</span>
                </span>
                <button
                  type="button"
                  onClick={handleUndoLastUserTurn}
                  className="px-2.5 py-1 rounded-lg bg-safran text-safran-ustu font-bold"
                >
                  {t('lessons.undoBtn')}
                </button>
              </div>
            )}

            {status === 'completed' && (
              <div className="p-3 rounded-xl bg-ana/15 border border-ana/50 text-ana space-y-2">
                <div className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {lesson.goal === 'win' ? t('lessons.solvedWin') : t('lessons.solvedDraw')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLessonId(ENDGAME_LESSONS[nextLessonIdx].id)}
                  className="w-full py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <span>{t('lessons.nextLesson')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="kart p-3.5 space-y-3">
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
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    categoryFilter === cat.id
                      ? 'bg-ana text-ana-ustu border-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1 text-xs">
              {filteredLessons.map((item, idx) => {
                const isDone = progress.completedIds.includes(item.id);
                const active = item.id === lesson.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLessonId(item.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-ana/15 border-ana text-metin'
                        : 'bg-zemin border-cizgi hover:border-ana/50 text-metin'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold truncate">
                        {idx + 1}. {lang === 'en' ? item.titleEn : item.titleTr}
                      </div>
                      <div className="text-[10px] text-metin-soluk">
                        {item.goal === 'win' ? t('lessons.goalWin') : t('lessons.goalDraw')} •{' '}
                        {item.playerColor === 'w' ? t('lobby.white') : t('lobby.black')}
                      </div>
                    </div>
                    {isDone && (
                      <CheckCircle2 className="w-4 h-4 text-ana shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
