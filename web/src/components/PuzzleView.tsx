import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  Flame,
  Lightbulb,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Settings,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import {
  loadPuzzleStats,
  recordPuzzleOutcome,
  todayIsoDate,
  type PuzzleStats,
} from '../storage/training';
import { isLegalPromotion } from '../utils/chessHelpers';
import {
  fetchDailyPuzzle,
  fetchNextPuzzle,
  PUZZLE_FILTER_THEMES,
  themeLabelTr,
  type PuzzleDifficulty,
  type PuzzleItem,
} from '../utils/lichessApi';
import { Board } from './Board';
import { PromotionModal } from './PromotionModal';

interface PuzzleViewProps {
  initialMode?: 'daily' | 'training';
  onBack: () => void;
  onOpenSettings: () => void;
  onAnalyzePosition: (fen: string) => void;
}

type SolveStatus = 'loading' | 'intro' | 'playing' | 'wrong' | 'solved' | 'revealed';

export function PuzzleView({
  initialMode = 'daily',
  onBack,
  onOpenSettings,
  onAnalyzePosition,
}: PuzzleViewProps) {
  const [mode, setMode] = useState<'daily' | 'training'>(initialMode);
  const [theme, setTheme] = useState<string>('mix');
  const [difficulty, setDifficulty] = useState<PuzzleDifficulty>('normal');
  const [stats, setStats] = useState<PuzzleStats>(() => loadPuzzleStats());

  const [puzzle, setPuzzle] = useState<PuzzleItem | null>(null);
  const [status, setStatus] = useState<SolveStatus>('loading');
  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [stepIdx, setStepIdx] = useState(0); // solution dizisindeki aktif indeks
  const [hadMistake, setHadMistake] = useState(false);
  const [scored, setScored] = useState(false);
  const [ratingDelta, setRatingDelta] = useState<number | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const startPuzzle = useCallback((item: PuzzleItem) => {
    clearTimers();
    seenIdsRef.current.add(item.id);
    setPuzzle(item);
    setStepIdx(0);
    setHadMistake(false);
    setScored(false);
    setRatingDelta(null);
    setHintLevel(0);
    setPendingPromo(null);
    setLoadErr(null);

    // Önce rakibin önceki konumunu göster, ardından rakibin son hamlesini canlandır
    setFen(item.prevFen);
    setLastMove(undefined);
    setStatus('intro');

    schedule(() => {
      setFen(item.fen);
      if (item.lastMove.length >= 4) {
        setLastMove([item.lastMove.slice(0, 2) as Key, item.lastMove.slice(2, 4) as Key]);
      }
      soundEngine.play('move');
      setStatus('playing');
    }, 420);
  }, []);

  const loadCurrent = useCallback(
    async (targetMode: 'daily' | 'training', targetTheme: string, targetDiff: PuzzleDifficulty) => {
      abortRef.current?.abort();
      clearTimers();
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus('loading');
      setLoadErr(null);
      try {
        const item =
          targetMode === 'daily'
            ? await fetchDailyPuzzle(controller.signal)
            : await fetchNextPuzzle(targetTheme, targetDiff, seenIdsRef.current, controller.signal);

        if (controller.signal.aborted) return;
        if (!item) {
          setLoadErr('Bulmaca yüklenemedi. İnternet bağlantınızı kontrol edin.');
          return;
        }
        startPuzzle(item);
      } catch {
        if (!controller.signal.aborted) {
          setLoadErr('Bulmaca yüklenirken hata oluştu.');
        }
      }
    },
    [startPuzzle]
  );

  useEffect(() => {
    loadCurrent(mode, theme, difficulty);
    return () => {
      abortRef.current?.abort();
      clearTimers();
    };
  }, [mode, theme, difficulty, loadCurrent]);

  // Çözücünün rengi (fen içindeki sıra)
  const playerColor: Color = useMemo(() => {
    if (!puzzle) return 'w';
    return puzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  }, [puzzle]);

  const finishOutcome = useCallback(
    (success: boolean) => {
      if (!puzzle || scored) return;
      setScored(true);
      const { stats: nextStats, delta } = recordPuzzleOutcome(
        puzzle.id,
        puzzle.rating,
        success,
        Boolean(puzzle.isDaily)
      );
      setStats(nextStats);
      setRatingDelta(delta);
    },
    [puzzle, scored]
  );

  const commitMove = useCallback(
    (from: string, to: string, promotion?: PromotionPiece) => {
      if (!puzzle || (status !== 'playing' && status !== 'wrong')) return;
      const expected = puzzle.solution[stepIdx];
      if (!expected) return;

      const chess = new Chess(fen);
      let played;
      try {
        played = chess.move({ from, to, ...(promotion ? { promotion } : {}) });
      } catch {
        setResetSig((n) => n + 1);
        return;
      }

      const playedUci = `${from}${to}${promotion || ''}`;
      const isAlternateMate = chess.isCheckmate();
      const isExact =
        playedUci === expected ||
        (expected.length === 4 && playedUci.slice(0, 4) === expected);

      if (isExact || isAlternateMate) {
        const nextFen = chess.fen();
        setFen(nextFen);
        setLastMove([from as Key, to as Key]);
        setHintLevel(0);

        const nextStep = stepIdx + 1;
        if (isAlternateMate || nextStep >= puzzle.solution.length) {
          soundEngine.play('solved');
          setStepIdx(puzzle.solution.length);
          setStatus('solved');
          finishOutcome(!hadMistake);
          return;
        }

        // Doğru ara hamle -> rakibin yanıtını otomatik oyna
        soundEngine.play('correct');
        setStatus('intro');
        const replyUci = puzzle.solution[nextStep];
        schedule(() => {
          try {
            const c2 = new Chess(nextFen);
            const rFrom = replyUci.slice(0, 2);
            const rTo = replyUci.slice(2, 4);
            const rPromo = replyUci[4] as PromotionPiece | undefined;
            const rm = c2.move({ from: rFrom, to: rTo, ...(rPromo ? { promotion: rPromo } : {}) });
            setFen(c2.fen());
            setLastMove([rFrom as Key, rTo as Key]);
            soundEngine.playForMove(rm, c2.isCheck());
            setStepIdx(nextStep + 1);
            setStatus('playing');
          } catch {
            setStatus('solved');
          }
        }, 380);
      } else {
        // Yanlış hamle
        soundEngine.play('wrong');
        setHadMistake(true);
        setStatus('wrong');
        setResetSig((n) => n + 1);
        if (!scored) {
          finishOutcome(false);
        }
      }
    },
    [puzzle, status, stepIdx, fen, hadMistake, scored, finishOutcome]
  );

  const handleBoardMove = useCallback(
    (from: string, to: string) => {
      if (isLegalPromotion(fen, from, to)) {
        setPendingPromo({ from, to });
        return;
      }
      commitMove(from, to);
    },
    [fen, commitMove]
  );

  const handleRevealSolution = () => {
    if (!puzzle || status === 'loading' || status === 'solved' || status === 'revealed') return;
    clearTimers();
    if (!scored) finishOutcome(false);
    setStatus('revealed');
    setHintLevel(0);

    let cursorFen = fen;
    let delay = 150;
    for (let i = stepIdx; i < puzzle.solution.length; i++) {
      const uci = puzzle.solution[i];
      const idx = i;
      schedule(() => {
        try {
          const c = new Chess(cursorFen);
          const from = uci.slice(0, 2);
          const to = uci.slice(2, 4);
          const promo = uci[4] as PromotionPiece | undefined;
          const m = c.move({ from, to, ...(promo ? { promotion: promo } : {}) });
          cursorFen = c.fen();
          setFen(cursorFen);
          setLastMove([from as Key, to as Key]);
          setStepIdx(idx + 1);
          soundEngine.playForMove(m, c.isCheck());
        } catch {
          // ignore
        }
      }, delay);
      delay += 580;
    }
  };

  const handleNext = useCallback(() => {
    if (mode === 'daily') {
      setMode('training');
    } else {
      loadCurrent('training', theme, difficulty);
    }
  }, [mode, theme, difficulty, loadCurrent]);

  const dailyDoneToday = stats.dailySolvedDate === todayIsoDate();
  const isInteractive = status === 'playing' || status === 'wrong';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'h' || e.key === 'H') && isInteractive) {
        setHintLevel((h) => (h < 2 ? ((h + 1) as 1 | 2) : 2));
      } else if ((e.key === 'Enter' || e.key === ' ') && (status === 'solved' || status === 'revealed')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isInteractive, status, handleNext]);

  const hintArrows = useMemo<DrawShape[]>(() => {
    if (!puzzle || hintLevel === 0) return [];
    const expected = puzzle.solution[stepIdx];
    if (!expected || expected.length < 4) return [];
    const orig = expected.slice(0, 2) as Key;
    const dest = expected.slice(2, 4) as Key;
    if (hintLevel === 1) {
      return [{ orig, brush: 'green' }];
    }
    return [{ orig, dest, brush: 'green' }];
  }, [puzzle, stepIdx, hintLevel]);

  return (
    <div className="min-h-screen bg-[#0b0e11] text-slate-100 flex flex-col">
      {/* Üst çubuk */}
      <header className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 bg-[#12171e]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            aria-label="Lobiye dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Puzzle className="w-4 h-4 text-[#e5a93c] shrink-0" />
          <span className="text-sm font-bold truncate">Lichess Taktik Bulmacaları</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0b0e11] border border-slate-800 text-xs">
            <span className="inline-flex items-center gap-1 font-mono font-bold text-[#e5a93c]">
              <Trophy className="w-3.5 h-3.5" /> {stats.rating}
            </span>
            <span className="text-slate-700">|</span>
            <span className="inline-flex items-center gap-1 font-mono text-emerald-400">
              <Flame className="w-3.5 h-3.5" /> {stats.streak}
            </span>
          </div>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Ayarlar"
          >
            <Settings className="w-4 h-4 text-slate-300" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-4 grid grid-cols-1 lg:grid-cols-[minmax(0,540px)_1fr] gap-4 items-start">
        {/* Sol kolon: Tahta */}
        <div className="flex flex-col items-center gap-2.5">
          {/* Sıra & durum şeridi */}
          <div className="w-full max-w-[520px] flex items-center justify-between px-3 py-2 rounded-xl bg-[#12171e] border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-3.5 h-3.5 rounded-sm border ${
                  playerColor === 'w'
                    ? 'bg-slate-100 border-slate-400'
                    : 'bg-slate-950 border-slate-500'
                }`}
              />
              <span className="font-semibold text-slate-100">
                {status === 'loading'
                  ? 'Bulmaca yükleniyor...'
                  : status === 'solved'
                    ? 'Harika! Bulmacayı çözdün'
                    : status === 'revealed'
                      ? 'Çözüm gösterildi'
                      : playerColor === 'w'
                        ? 'Beyaz oynar — En iyi hamleyi bul'
                        : 'Siyah oynar — En iyi hamleyi bul'}
              </span>
            </div>
            {puzzle && (
              <span className="font-mono text-[11px] text-[#e5a93c] font-bold">
                ELO {puzzle.rating}
              </span>
            )}
          </div>

          <div className="relative w-full max-w-[520px]">
            <Board
              fen={fen}
              orientation={playerColor === 'w' ? 'white' : 'black'}
              movableColor={isInteractive ? (playerColor === 'w' ? 'white' : 'black') : undefined}
              lastMove={lastMove}
              arrows={hintArrows}
              resetSignal={resetSig}
              onMove={handleBoardMove}
            />
            {pendingPromo && (
              <PromotionModal
                color={playerColor}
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
            )}
          </div>
        </div>

        {/* Sağ kolon: Mod, istatistikler, kontroller */}
        <div className="space-y-3">
          {/* Mod seçici */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#12171e] border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setMode('daily')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors ${
                mode === 'daily'
                  ? 'bg-[#e5a93c] text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              Günün Bulmacası
              {dailyDoneToday && <CheckCircle2 className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setMode('training')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors ${
                mode === 'training'
                  ? 'bg-[#e5a93c] text-slate-950'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <Flame className="w-3.5 h-3.5" /> Taktik Antrenmanı
            </button>
          </div>

          {/* İstatistik kartı */}
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#12171e] border border-slate-800 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-slate-400">Bulmaca Puanı</div>
              <div className="font-mono text-base font-bold text-[#e5a93c] mt-0.5 flex items-center justify-center gap-1">
                {stats.rating}
                {ratingDelta !== null && (
                  <span
                    className={`text-[11px] ${
                      ratingDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {ratingDelta >= 0 ? `+${ratingDelta}` : ratingDelta}
                  </span>
                )}
              </div>
            </div>
            <div className="bg-[#12171e] border border-slate-800 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-slate-400">Seri / Rekor</div>
              <div className="font-mono text-base font-bold text-emerald-400 mt-0.5">
                {stats.streak}{' '}
                <span className="text-xs text-slate-500 font-normal">/ {stats.bestStreak}</span>
              </div>
            </div>
            <div className="bg-[#12171e] border border-slate-800 rounded-xl p-2.5 text-center">
              <div className="text-[10px] text-slate-400">Çözülen</div>
              <div className="font-mono text-base font-bold text-slate-100 mt-0.5">
                {stats.solved}
              </div>
            </div>
          </div>

          {/* Durum geri bildirim kartı */}
          {loadErr ? (
            <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200 flex items-center justify-between gap-2">
              <span>{loadErr}</span>
              <button
                onClick={() => loadCurrent(mode, theme, difficulty)}
                className="px-2.5 py-1 rounded-lg bg-rose-700 text-white font-semibold shrink-0"
              >
                Tekrar Dene
              </button>
            </div>
          ) : status === 'solved' ? (
            <div className="p-3.5 rounded-xl bg-[#2ea06b]/15 border border-[#2ea06b]/45 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  {hadMistake ? 'Tamamlandı!' : 'Kusursuz Çözüm!'}
                </div>
                {ratingDelta !== null && (
                  <span
                    className={`font-mono text-xs font-bold ${
                      ratingDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {ratingDelta >= 0 ? `+${ratingDelta}` : ratingDelta} ELO
                  </span>
                )}
              </div>
              <button
                onClick={handleNext}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] text-white text-xs font-semibold"
              >
                {mode === 'daily' ? 'Taktik Antrenmanına Geç' : 'Sonraki Bulmaca'}{' '}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : status === 'wrong' ? (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-rose-200 font-medium">
                <XCircle className="w-4 h-4 text-rose-400" />
                Doğru hamle bu değil — tekrar dene veya ipucu al.
              </span>
            </div>
          ) : status === 'revealed' ? (
            <div className="p-3.5 rounded-xl bg-[#12171e] border border-slate-800 space-y-2.5">
              <div className="text-xs text-slate-300">Çözüm tahtada oynatıldı.</div>
              <button
                onClick={handleNext}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-slate-950 text-xs font-semibold"
              >
                Sonraki Bulmaca <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          {/* Aksiyon butonları */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
            <button
              disabled={!isInteractive}
              onClick={() => setHintLevel((h) => (h < 2 ? ((h + 1) as 1 | 2) : 2))}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] disabled:opacity-40 font-medium"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#e5a93c]" />
              {hintLevel === 0 ? 'İpucu' : hintLevel === 1 ? 'Hedefi Göster' : 'İpucu Açık'}
            </button>
            <button
              disabled={!isInteractive}
              onClick={handleRevealSolution}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] disabled:opacity-40 font-medium"
            >
              <Eye className="w-3.5 h-3.5 text-slate-300" /> Çözüm
            </button>
            <button
              disabled={!puzzle || status === 'loading'}
              onClick={() => puzzle && startPuzzle(puzzle)}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] disabled:opacity-40 font-medium"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-300" /> Sıfırla
            </button>
            <button
              disabled={!puzzle}
              onClick={() => puzzle && onAnalyzePosition(fen)}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] disabled:opacity-40 font-medium"
            >
              <Compass className="w-3.5 h-3.5 text-[#2ea06b]" /> Analiz Et
            </button>
          </div>

          {/* Taktik Filtreleri (Antrenman modunda) */}
          {mode === 'training' && (
            <div className="bg-[#12171e] border border-slate-800 rounded-xl p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">Tema & Zorluk</span>
                <button
                  onClick={() => loadCurrent('training', theme, difficulty)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#e5a93c] hover:underline"
                >
                  <RefreshCw className="w-3 h-3" /> Yeni Bulmaca
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'easier', label: 'Kolay' },
                    { id: 'normal', label: 'Orta' },
                    { id: 'harder', label: 'Zor' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id)}
                    className={`py-1.5 rounded-lg border font-medium transition-colors ${
                      difficulty === d.id
                        ? 'bg-[#e5a93c]/15 border-[#e5a93c] text-[#e5a93c]'
                        : 'bg-[#0b0e11] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PUZZLE_FILTER_THEMES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      theme === t.id
                        ? 'bg-[#1b222c] border-[#2ea06b] text-emerald-300'
                        : 'bg-[#0b0e11] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bulmaca detayları & temaları */}
          {puzzle && (
            <div className="bg-[#12171e] border border-slate-800 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span>
                  Lichess #{puzzle.id}
                  {puzzle.plays ? ` • ${puzzle.plays.toLocaleString('tr-TR')} deneme` : ''}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#0b0e11] border border-slate-800 text-slate-400">
                  {puzzle.source === 'lichess-live' ? 'Canlı API' : 'Çevrimdışı Paket'}
                </span>
              </div>

              {/* Temaları yalnızca çözüldükten sonra göster (ipucu vermesin) */}
              {(status === 'solved' || status === 'revealed') && puzzle.themes.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {puzzle.themes.slice(0, 6).map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-md bg-[#0b0e11] border border-slate-800 text-[11px] text-slate-300"
                    >
                      {themeLabelTr(t)}
                    </span>
                  ))}
                </div>
              )}

              {puzzle.gameId && (status === 'solved' || status === 'revealed') && (
                <a
                  href={`https://lichess.org/training/${puzzle.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#e5a93c] hover:underline pt-1"
                >
                  Lichess&apos;te incele <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
