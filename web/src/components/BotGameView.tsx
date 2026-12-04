import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Bot,
  Flag,
  Focus,
  RotateCcw,
  Settings,
  Undo2,
} from 'lucide-react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import { BOT_LEVELS, StockfishClient, type BotDifficulty } from '../engine/stockfish';
import { useOpening } from '../hooks/useOpening';
import { saveGame, updateGameAccuracy } from '../storage/history';
import type { UserSettings } from '../storage/settings';
import { buildAnalysisArrows, buildReplayPositions, isLegalPromotion } from '../utils/chessHelpers';
import { AnalysisPanel } from './AnalysisPanel';
import { Board } from './Board';
import { EvalBar } from './EvalBar';
import { EvalGraph } from './EvalGraph';
import { MistakeTrainer } from './MistakeTrainer';
import { MoveList } from './MoveList';
import { PlayerBar } from './PlayerBar';
import { PromotionModal } from './PromotionModal';
import { SummaryCard } from './SummaryCard';

export interface BotConfig {
  difficulty: BotDifficulty;
  playerColor: Color;
  initialFen?: string;
}

interface BotGameViewProps {
  config: BotConfig;
  playerName: string;
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onToggleZen: () => void;
}

export function BotGameView({
  config,
  playerName,
  settings,
  onBack,
  onOpenSettings,
  onToggleZen,
}: BotGameViewProps) {
  const botMeta = BOT_LEVELS.find((b) => b.id === config.difficulty) ?? BOT_LEVELS[2];
  const botColor: Color = config.playerColor === 'w' ? 'b' : 'w';

  const chessRef = useRef<Chess>(config.initialFen ? new Chess(config.initialFen) : new Chess());
  const sfRef = useRef<StockfishClient | null>(null);
  const botAbortRef = useRef<AbortController | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const savedIdRef = useRef<string | null>(null);

  const [fen, setFen] = useState(() => chessRef.current.fen());
  const [pgn, setPgn] = useState(() => chessRef.current.pgn());
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [botThinking, setBotThinking] = useState(false);
  const [status, setStatus] = useState<'playing' | 'finished'>('playing');
  const [result, setResult] = useState<'1-0' | '0-1' | '1/2-1/2' | undefined>(undefined);
  const [endReason, setEndReason] = useState<string>('');
  const [flipped, setFlipped] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);

  const opening = useOpening(pgn);
  const replay = useMemo(
    () => buildReplayPositions(pgn, config.initialFen),
    [pgn, config.initialFen]
  );
  const totalPlies = replay.moves.length;
  const activePly = viewPly === null ? totalPlies : Math.min(viewPly, totalPlies);
  const isViewingLive = !analysis && activePly === totalPlies;

  const whiteName = config.playerColor === 'w' ? playerName : `Stockfish (${botMeta.label})`;
  const blackName = config.playerColor === 'b' ? playerName : `Stockfish (${botMeta.label})`;

  useEffect(() => {
    const client = new StockfishClient();
    sfRef.current = client;
    return () => {
      botAbortRef.current?.abort();
      analysisAbortRef.current?.abort();
      client.terminate();
    };
  }, []);

  const syncFromChess = useCallback(
    (played?: { from: string; to: string; san: string; captured?: string; promotion?: string }) => {
      const c = chessRef.current;
      const nextFen = c.fen();
      const nextPgn = c.pgn();
      setFen(nextFen);
      setPgn(nextPgn);
      setViewPly(null);
      if (played) {
        setLastMove([played.from as Key, played.to as Key]);
        soundEngine.playForMove(played, c.isCheck());
      }

      if (c.isGameOver()) {
        let res: '1-0' | '0-1' | '1/2-1/2' = '1/2-1/2';
        let reason = 'Berabere';
        if (c.isCheckmate()) {
          res = c.turn() === 'w' ? '0-1' : '1-0';
          reason = 'Şah Mat';
        } else if (c.isStalemate()) {
          reason = 'Pat';
        } else if (c.isThreefoldRepetition()) {
          reason = 'Üçlü Tekrar';
        } else if (c.isInsufficientMaterial()) {
          reason = 'Yetersiz Materyal';
        }
        c.setHeader('White', whiteName);
        c.setHeader('Black', blackName);
        c.setHeader('Result', res);
        const finalPgn = c.pgn();
        setPgn(finalPgn);
        setStatus('finished');
        setResult(res);
        setEndReason(reason);
        window.setTimeout(() => {
          if (res === '1/2-1/2') soundEngine.play('draw');
          else soundEngine.play((res === '1-0') === (config.playerColor === 'w') ? 'victory' : 'defeat');
        }, 180);

        const id = `BOT_${Date.now()}`;
        savedIdRef.current = id;
        saveGame({
          id,
          date: new Date().toISOString(),
          roomCode: 'BOT',
          whiteName,
          blackName,
          result: res,
          termination: reason,
          opening: '',
          pgn: finalPgn,
          initialFen: config.initialFen,
        });
      }
    },
    [whiteName, blackName, config.initialFen, config.playerColor]
  );

  // Bot sırası gelince otomatik hamle üret
  useEffect(() => {
    if (status !== 'playing') return;
    if (chessRef.current.turn() !== botColor) return;

    botAbortRef.current?.abort();
    const controller = new AbortController();
    botAbortRef.current = controller;
    setBotThinking(true);

    const delayId = window.setTimeout(async () => {
      try {
        const sf = sfRef.current;
        if (!sf || controller.signal.aborted) return;
        const uci = await sf.getBotMove(chessRef.current.fen(), config.difficulty, controller.signal);
        if (controller.signal.aborted || !uci || uci.length < 4) return;
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promotion = uci.length > 4 ? (uci[4] as PromotionPiece) : undefined;
        const m = chessRef.current.move({ from, to, ...(promotion ? { promotion } : {}) });
        syncFromChess(m);
      } catch {
        // aborted
      } finally {
        if (!controller.signal.aborted) setBotThinking(false);
      }
    }, 220);

    return () => {
      clearTimeout(delayId);
      controller.abort();
    };
  }, [fen, status, botColor, config.difficulty, syncFromChess]);

  const handlePlayerMove = (from: string, to: string, isPremove: boolean) => {
    if (status !== 'playing' || chessRef.current.turn() !== config.playerColor) return;

    if (isLegalPromotion(fen, from, to)) {
      if (isPremove && settings.autoQueenPremove) {
        const m = chessRef.current.move({ from, to, promotion: 'q' });
        syncFromChess(m);
      } else {
        setPendingPromo({ from, to });
      }
      return;
    }

    try {
      const m = chessRef.current.move({ from, to });
      syncFromChess(m);
    } catch {
      setResetSig((n) => n + 1);
    }
  };

  const confirmPromo = (piece: PromotionPiece) => {
    if (!pendingPromo) return;
    try {
      const m = chessRef.current.move({
        from: pendingPromo.from,
        to: pendingPromo.to,
        promotion: piece,
      });
      syncFromChess(m);
    } catch {
      setResetSig((n) => n + 1);
    }
    setPendingPromo(null);
  };

  const handleUndo = () => {
    if (status !== 'playing' || botThinking) return;
    const histLen = chessRef.current.history().length;
    if (histLen === 0) return;
    chessRef.current.undo();
    if (chessRef.current.turn() !== config.playerColor && chessRef.current.history().length > 0) {
      chessRef.current.undo();
    }
    const last = chessRef.current.history({ verbose: true }).at(-1);
    setLastMove(last ? [last.from as Key, last.to as Key] : undefined);
    setFen(chessRef.current.fen());
    setPgn(chessRef.current.pgn());
  };

  const handleResign = () => {
    if (status !== 'playing') return;
    botAbortRef.current?.abort();
    setBotThinking(false);
    const res = config.playerColor === 'w' ? '0-1' : '1-0';
    setStatus('finished');
    setResult(res);
    setEndReason('Terk');
    soundEngine.play('defeat');
  };

  const handleRestart = () => {
    botAbortRef.current?.abort();
    analysisAbortRef.current?.abort();
    chessRef.current = config.initialFen ? new Chess(config.initialFen) : new Chess();
    setFen(chessRef.current.fen());
    setPgn(chessRef.current.pgn());
    setLastMove(undefined);
    setStatus('playing');
    setResult(undefined);
    setEndReason('');
    setAnalysis(null);
    setAnalyzing(null);
    setMistakeTrainerOpen(false);
    setViewPly(null);
    setBotThinking(false);
  };

  const runAnalysis = async () => {
    if (!pgn || analyzing) return;
    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    analysisAbortRef.current = controller;
    setAnalyzing({ cur: 0, total: Math.max(1, totalPlies) });
    try {
      const res = await analyzePgn(
        pgn,
        (cur, total) => setAnalyzing({ cur, total }),
        settings.analysisDepth,
        controller.signal,
        config.initialFen
      );
      setAnalysis(res);
      setViewPly(res.moves.length);
      if (savedIdRef.current) {
        updateGameAccuracy(savedIdRef.current, res.whiteAccuracy, res.blackAccuracy);
      }
    } catch {
      // ignore
    } finally {
      setAnalyzing(null);
    }
  };

  const baseOrientation = config.playerColor === 'b' ? 'black' : 'white';
  const orientation = flipped
    ? baseOrientation === 'white'
      ? 'black'
      : 'white'
    : baseOrientation;
  const topColor: Color = orientation === 'white' ? 'b' : 'w';
  const bottomColor: Color = orientation === 'white' ? 'w' : 'b';

  const selectedAnalyzedMove =
    analysis && activePly > 0 ? analysis.moves[activePly - 1] : undefined;

  const displayFen = analysis
    ? selectedAnalyzedMove
      ? selectedAnalyzedMove.fenAfter
      : replay.fens[0]
    : isViewingLive
      ? fen
      : replay.fens[activePly] || replay.fens[0];

  const displayLastMove: [Key, Key] | undefined = analysis
    ? selectedAnalyzedMove
      ? [selectedAnalyzedMove.uci.slice(0, 2) as Key, selectedAnalyzedMove.uci.slice(2, 4) as Key]
      : undefined
    : isViewingLive
      ? lastMove
      : replay.lastMoves[activePly];

  const arrows = useMemo(() => buildAnalysisArrows(selectedAnalyzedMove), [selectedAnalyzedMove]);
  const zen = settings.zenMode;

  // Klavye: ←/→ hamle gez, ↑/↓ başa/sona, F tahtayı çevir
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
      else if (e.key === 'ArrowLeft') setViewPly(Math.max(0, activePly - 1));
      else if (e.key === 'ArrowRight') {
        const next = Math.min(totalPlies, activePly + 1);
        setViewPly(next === totalPlies && !analysis ? null : next);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setViewPly(0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setViewPly(analysis ? totalPlies : null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePly, totalPlies, analysis, mistakeTrainerOpen]);

  return (
    <div className="min-h-screen bg-[#0b0e11] text-slate-100 flex flex-col">
      <header className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 bg-[#12171e]">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            aria-label="Lobiye dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <Bot className="w-4 h-4 text-[#e5a93c]" />
            <span className="text-sm font-bold">
              Stockfish • {botMeta.label}{' '}
              <span className="font-mono text-xs text-slate-400">({botMeta.elo})</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToggleZen}
            className={`p-1.5 rounded-lg hover:bg-slate-700 ${zen ? 'bg-[#e5a93c] text-slate-950' : 'bg-[#1b222c] text-slate-300'}`}
            title="Zen Modu (Z)"
          >
            <Focus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Tahtayı Çevir (F)"
          >
            <ArrowUpDown className="w-4 h-4 text-slate-300" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700"
            title="Ayarlar"
          >
            <Settings className="w-4 h-4 text-slate-300" />
          </button>
        </div>
      </header>

      {mistakeTrainerOpen && analysis ? (
        <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4">
          <MistakeTrainer
            analysis={analysis}
            theme={settings.boardTheme}
            onClose={() => setMistakeTrainerOpen(false)}
          />
        </main>
      ) : (
        <main
          className={`flex-1 w-full mx-auto p-2.5 sm:p-4 grid grid-cols-1 gap-3.5 items-start ${
            zen && !analysis ? 'max-w-[600px] zen-layout' : 'max-w-5xl lg:grid-cols-[minmax(0,552px)_1fr]'
          }`}
        >
          <div className="flex flex-col items-center gap-2">
            <div className="w-full max-w-[520px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#12171e] border border-slate-800 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-3.5 h-3.5 text-[#2ea06b] shrink-0" />
                <span className="truncate text-slate-200">
                  {botThinking
                    ? 'Stockfish düşünüyor...'
                    : opening
                      ? `${opening.eco} — ${opening.name}`
                      : 'Bilgisayara Karşı Antrenman'}
                </span>
              </div>
              {!isViewingLive && !analysis && (
                <button
                  onClick={() => setViewPly(null)}
                  className="text-[11px] px-2 py-0.5 rounded bg-[#e5a93c] text-slate-950 font-semibold shrink-0"
                >
                  Canlıya Dön
                </button>
              )}
            </div>

            <PlayerBar
              side={topColor}
              name={topColor === 'w' ? whiteName : blackName}
              connected={true}
              baseMs={0}
              hideClock={true}
              active={status === 'playing' && chessRef.current.turn() === topColor}
              clockRunning={false}
              syncKey={totalPlies}
              fen={displayFen}
            />

            <div className="relative w-full max-w-[552px] flex items-stretch justify-center gap-2">
              {analysis && (
                <EvalBar
                  evaluation={selectedAnalyzedMove?.evalAfter}
                  flipped={orientation === 'black'}
                />
              )}
              <Board
                fen={displayFen}
                orientation={orientation}
                theme={settings.boardTheme}
                movableColor={
                  isViewingLive && status === 'playing' && !botThinking
                    ? config.playerColor === 'w'
                      ? 'white'
                      : 'black'
                    : undefined
                }
                premoveEnabled={false}
                lastMove={displayLastMove}
                arrows={arrows}
                resetSignal={resetSig}
                onMove={handlePlayerMove}
              />
              {pendingPromo && (
                <PromotionModal
                  color={config.playerColor}
                  onSelect={confirmPromo}
                  onCancel={() => {
                    setPendingPromo(null);
                    setResetSig((n) => n + 1);
                  }}
                />
              )}
            </div>

            <PlayerBar
              side={bottomColor}
              name={bottomColor === 'w' ? whiteName : blackName}
              connected={true}
              baseMs={0}
              hideClock={true}
              active={status === 'playing' && chessRef.current.turn() === bottomColor}
              clockRunning={false}
              syncKey={totalPlies}
              fen={displayFen}
            />
          </div>

          <div className="space-y-3">
            {status === 'playing' ? (
              <div className="grid grid-cols-3 gap-2">
                <button
                  disabled={botThinking || totalPlies === 0}
                  onClick={handleUndo}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] disabled:opacity-40 text-xs font-medium"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Geri Al
                </button>
                <button
                  onClick={handleRestart}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#12171e] border border-slate-800 hover:bg-[#1b222c] text-xs font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#e5a93c]" /> Yeniden
                </button>
                <button
                  onClick={handleResign}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-950/50 border border-rose-900/70 hover:bg-rose-900/60 text-xs font-medium text-rose-200"
                >
                  <Flag className="w-3.5 h-3.5" /> Terk Et
                </button>
              </div>
            ) : (
              <div className="bg-[#12171e] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-[#e5a93c]">Oyun Bitti ({result})</span>
                  <span className="text-xs px-2 py-0.5 rounded-lg bg-[#1b222c] text-slate-300">
                    {endReason}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={Boolean(analyzing) || totalPlies === 0}
                    onClick={runAnalysis}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] disabled:opacity-50 text-xs font-semibold text-white"
                  >
                    <BarChart3 className="w-4 h-4" />
                    {analyzing
                      ? `Analiz (${analyzing.cur}/${analyzing.total})`
                      : 'Stockfish Analiz'}
                  </button>
                  <button
                    onClick={handleRestart}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-xs font-semibold text-slate-950"
                  >
                    <RotateCcw className="w-4 h-4" /> Tekrar Oyna
                  </button>
                </div>
              </div>
            )}

            {analysis ? (
              <div className="space-y-3">
                <EvalGraph
                  moves={analysis.moves}
                  selectedPly={activePly}
                  onSelectPly={(ply) => setViewPly(ply)}
                />
                <SummaryCard
                  analysis={analysis}
                  opening={opening}
                  result={result}
                  whiteName={whiteName}
                  blackName={blackName}
                  onJumpToPly={(ply) => setViewPly(ply)}
                  onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                />
                <AnalysisPanel
                  analysis={analysis}
                  selectedPly={activePly}
                  pgn={pgn}
                  onSelectPly={(ply) => setViewPly(ply)}
                />
              </div>
            ) : zen ? null : (
              <MoveList
                moves={replay.moves}
                activePly={activePly}
                pgn={pgn}
                startTurn={replay.startTurn}
                onSelectPly={(ply) => setViewPly(ply === totalPlies ? null : ply)}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}
