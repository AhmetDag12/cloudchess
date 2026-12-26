import { uiText, isEnglish, percent } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Eye,
  EyeOff,
  Flag,
  Focus,
  RotateCcw,
  Settings,
  Undo2,
} from 'lucide-react';
import type { Color, PromotionPiece, TimeControl } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import {
  ensureMaiaLoaded,
  getBotProfile,
  getMaiaBotMove,
  getMaiaLastError,
  MAIA_BOTS,
  type BotPersonalityId,
} from '../engine/maia';
import { StockfishClient } from '../engine/stockfish';
import { loadOpeningsDict, normFen, useOpening } from '../hooks/useOpening';
import { useI18n } from '../i18n';
import { saveGame, updateGameAccuracy } from '../storage/history';
import { BLINDFOLD_MODES, type BlindfoldMode, type UserSettings } from '../storage/settings';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import { buildAnalysisArrows, buildReplayPositions, isLegalPromotion } from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardMoveControls } from './BoardMoveControls';
import { BoardStage } from './BoardStage';
import { EvalBar } from './EvalBar';
import { InlineMoveStrip } from './InlineMoveStrip';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { StudioMenuIcon } from './MenuIcons';
import { MistakeTrainer } from './MistakeTrainer';
import { MoveList } from './MoveList';
import { MoveNote } from './MoveNote';
import { PlayerBar } from './PlayerBar';
import { PostGameAnalysisSection } from './PostGameAnalysisSection';
import type { ReviewContext } from './AnalysisSandboxView';
import { PromotionModal } from './PromotionModal';
import { TitleBadge } from './TitleBadge';

export interface BotConfig {
  botId: BotPersonalityId;
  playerColor: Color;
  initialFen?: string;
  blindfold?: BlindfoldMode;
  oddsLabel?: string;
  timeControl?: TimeControl;
  mode?: 'match' | 'coach';
  engineType?: 'maia' | 'stockfish';
  customElo?: number;
  stockfishLevel?: number;
  coachEvalVisible?: boolean;
  coachBlunderRetry?: boolean;
  repertoireGuided?: boolean;
  humanPacing?: boolean;
}

interface BotGameViewProps {
  config: BotConfig;
  playerName: string;
  playerRating?: number;
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onToggleZen: () => void;
  onChangeConfig?: (next: BotConfig) => void;
  onOpenFullAnalysis?: (ctx: ReviewContext) => void;
}

export function BotGameView({
  config,
  playerName,
  playerRating = 1500,
  settings,
  onBack,
  onOpenSettings,
  onToggleZen,
  onChangeConfig,
  onOpenFullAnalysis,
}: BotGameViewProps) {
  const { t, lang } = useI18n();
  const botMeta = getBotProfile(config.botId);
  const botColor: Color = config.playerColor === 'w' ? 'b' : 'w';
  const nextBot = useMemo(() => {
    const idx = MAIA_BOTS.findIndex((b) => b.id === botMeta.id);
    return idx >= 0 && idx + 1 < MAIA_BOTS.length ? MAIA_BOTS[idx + 1] : null;
  }, [botMeta.id]);

  const [chessRef] = useState(() => ({ current: new Chess(config.initialFen || undefined) }));
  const confirmRef = useRef<HTMLDialogElement>(null);
  const [pendingAction, setPendingAction] = useState<'resign'|'restart'|null>(null);
  const [gameNumber, setGameNumber] = useState(0);
  const maiaReadyRef = useRef<Promise<boolean> | null>(null);
  const sfFallbackRef = useRef<StockfishClient | null>(null);
  const botAbortRef = useRef<AbortController | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const savedIdRef = useRef<string | null>(null);
  const moveInputRef = useRef<HTMLInputElement | null>(null);

  const [fen, setFen] = useState(() => chessRef.current.fen());
  const [pgn, setPgn] = useState(() => chessRef.current.pgn());
  const [lastMove, setLastMove] = useState<[Key, Key] | undefined>(undefined);
  const [botThinking, setBotThinking] = useState(false);
  const [maiaProgress, setMaiaProgress] = useState<number | null>(null);
  const [usingFallback, setUsingFallback] = useState(false);
  const [maiaError, setMaiaError] = useState<string | null>(null);
  const [botRemark, setBotRemark] = useState<keyof typeof botMeta.remarks>('start');
  const [status, setStatus] = useState<'playing' | 'finished'>('playing');
  const [result, setResult] = useState<'1-0' | '0-1' | '1/2-1/2' | undefined>(undefined);
  const [endReason, setEndReason] = useState<string>('');
  const [flipped, setFlipped] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [blindfoldOverride, setBlindfoldOverride] = useState<BlindfoldMode | undefined>(config.blindfold);
  const [peeking, setPeeking] = useState(false);

  const initialClockMs = config.timeControl?.initialMs ?? 0;
  const incrementClockMs = config.timeControl?.incrementMs ?? 0;
  const [clocks, setClocks] = useState<{ w: number; b: number }>({
    w: initialClockMs,
    b: initialClockMs,
  });
  const clocksRef = useRef(clocks);
  clocksRef.current = clocks;
  const turnStartedAtRef = useRef<number>(Date.now());

  // Maç sırasında açılış ismini gizle; yalnızca maç bittiğinde analizde göster
  const opening = useOpening(status === 'finished' ? pgn : '');

  const [replay, setReplay] = useState(() => buildReplayPositions('', config.initialFen));
  const totalPlies = replay.moves.length;
  const activePly = viewPly === null ? totalPlies : Math.min(viewPly, totalPlies);
  const isViewingLive = !analysis && activePly === totalPlies;

  const botDisplayName = `Maia • ${botMeta.name}`;
  const whiteName = config.playerColor === 'w' ? playerName : botDisplayName;
  const blackName = config.playerColor === 'b' ? playerName : botDisplayName;

  useEffect(() => {
    let active = true;
    const ready = ensureMaiaLoaded((pct) => {
      if (active) setMaiaProgress(pct < 100 ? pct : null);
    });
    maiaReadyRef.current = ready;
    ready.then((ok) => {
      if (active) {
        setMaiaProgress(null);
        setUsingFallback(!ok);
        setMaiaError(ok ? null : getMaiaLastError());
      }
    });

    return () => {
      active = false;
      botAbortRef.current?.abort();
      analysisAbortRef.current?.abort();
      sfFallbackRef.current?.terminate();
      sfFallbackRef.current = null;
    };
  }, [gameNumber]);

  const finishGame = useCallback(
    (res: '1-0' | '0-1' | '1/2-1/2', reason: string) => {
      chessRef.current.setHeader('White', whiteName);
      chessRef.current.setHeader('Black', blackName);
      chessRef.current.setHeader('Result', res);
      const finalPgn = chessRef.current.pgn();
      setPgn(finalPgn);
      setStatus('finished');
      setResult(res);
      setEndReason(reason);
      setPendingPromo(null);

      const hist = chessRef.current.history({ verbose: true });
      if (!hist.length) return;
      const id = `BOT_${Date.now()}`;
      const date = new Date().toISOString();
      savedIdRef.current = id;
      loadOpeningsDict().then((dict) => {
        let openingLabel = '';
        for (let i = 0; i < Math.min(hist.length, 40); i++) {
          const match = dict[normFen(hist[i].after)];
          if (match) openingLabel = `${match.eco} ${match.name}`;
        }
        saveGame({
          id, date, roomCode: 'MAIA', userColor: config.playerColor, whiteName, blackName,
          result: res, termination: reason, opening: openingLabel,
          pgn: finalPgn, initialFen: config.initialFen,
        });
      });
    },
    [whiteName, blackName, config.initialFen, config.playerColor]
  );

  const syncFromChess = useCallback(
    (
      played?: { from: string; to: string; san: string; captured?: string; promotion?: string },
      winProb?: number
    ) => {
      const c = chessRef.current;
      const nextFen = c.fen();
      setFen(nextFen);
      setViewPly(null);

      if (played) {
        const moverColor: Color = c.turn() === 'w' ? 'b' : 'w';
        if (config.timeControl) {
          const now = Date.now();
          const elapsed = c.history().length > 1 ? Math.max(0, now - turnStartedAtRef.current) : 0;
          const remaining = Math.max(0, clocksRef.current[moverColor] - elapsed);
          const updated =
            remaining <= 0
              ? 0
              : remaining + (c.history().length > 1 ? incrementClockMs : 0);
          const nextClocks = { ...clocksRef.current, [moverColor]: updated };
          clocksRef.current = nextClocks;
          setClocks(nextClocks);
          turnStartedAtRef.current = now;
        }
        const last: [Key, Key] = [played.from as Key, played.to as Key];
        setLastMove(last);
        setReplay(prev => ({
          startTurn: prev.startTurn,
          fens: [...prev.fens, nextFen],
          moves: [...prev.moves, played.san],
          lastMoves: [...prev.lastMoves, last],
        }));
        soundEngine.playForMove(played, c.isCheck());

        if (c.turn() !== botColor) {
          if (c.isCheck()) setBotRemark('check');
          else if (played.captured) setBotRemark('capture');
          else if (winProb !== undefined && winProb > 0.68) setBotRemark('advantage');
          else if (winProb !== undefined && winProb < 0.32)
            setBotRemark('disadvantage');
        }
      }

      if (c.isGameOver()) {
        let res: '1-0' | '0-1' | '1/2-1/2' = '1/2-1/2';
        let reason = uiText("Berabere", "Draw");
        if (c.isCheckmate()) {
          res = c.turn() === 'w' ? '0-1' : '1-0';
          reason = uiText("Şah Mat", "Checkmate");
        } else if (c.isStalemate()) {
          reason = uiText("Pat", "Stalemate");
        } else if (c.isThreefoldRepetition()) {
          reason = uiText("Üçlü Tekrar", "Threefold repetition");
        } else if (c.isInsufficientMaterial()) {
          reason = uiText("Yetersiz Materyal", "Insufficient material");
        } else if (c.isDrawByFiftyMoves()) {
          reason = uiText("50 Hamle Kuralı", "50-move rule");
        }
        finishGame(res, reason);

        if (res === '1/2-1/2') {
          setBotRemark('draw');
        } else {
          const playerWon = (res === '1-0') === (config.playerColor === 'w');
          setBotRemark(playerWon ? 'lose' : 'win');
        }

        window.setTimeout(() => {
          if (res === '1/2-1/2') soundEngine.play('draw');
          else soundEngine.play((res === '1-0') === (config.playerColor === 'w') ? 'victory' : 'defeat');
        }, 180);
      }
    },
    [finishGame, config.playerColor, config.timeControl, incrementClockMs, botColor, botMeta.remarks]
  );

  // Opsiyonel saat kontrolü (süre dolunca oyunu bitir)
  useEffect(() => {
    if (!config.timeControl || status !== 'playing' || totalPlies === 0) return;
    const id = window.setInterval(() => {
      const activeTurn: Color = chessRef.current.turn();
      const elapsed = Math.max(0, Date.now() - turnStartedAtRef.current);
      if (clocksRef.current[activeTurn] - elapsed <= 0) {
        window.clearInterval(id);
        botAbortRef.current?.abort();
        setBotThinking(false);
        setClocks((prev) => ({ ...prev, [activeTurn]: 0 }));
        const res: '1-0' | '0-1' = activeTurn === 'w' ? '0-1' : '1-0';
        finishGame(res, uiText('Süre Doldu', 'Time’s up'));
        const playerWon = (res === '1-0') === (config.playerColor === 'w');
        setBotRemark(playerWon ? 'lose' : 'win');
        soundEngine.play(playerWon ? 'victory' : 'defeat');
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [config.timeControl, config.playerColor, status, totalPlies, finishGame]);

  // Bot sırası gelince Maia-3 (veya yedek Stockfish) hamlesi üret
  useEffect(() => {
    if (status !== 'playing') return;
    if (chessRef.current.turn() !== botColor) return;

    botAbortRef.current?.abort();
    const controller = new AbortController();
    botAbortRef.current = controller;
    setBotThinking(true);

    const delayId = window.setTimeout(async () => {
      try {
        const currentFen = chessRef.current.fen();
        const priorFens = replay.fens.slice(-9, -1);
        let uci = '';
        let winProb: number | undefined;

        // If loading failed, use Stockfish for this game instead of downloading on every turn.
        const ready = await maiaReadyRef.current;
        if (controller.signal.aborted) return;
        const maiaRes = ready ? await getMaiaBotMove({
          fen: currentFen,
          priorFens,
          bot: botMeta,
          playerElo: playerRating,
          signal: controller.signal,
        }) : null;

        if (controller.signal.aborted) return;

        if (maiaRes?.uci) {
          uci = maiaRes.uci;
          winProb = maiaRes.winProb;
        } else {
          setUsingFallback(true);
          setMaiaError(getMaiaLastError());
          if (!sfFallbackRef.current) sfFallbackRef.current = new StockfishClient();
          uci = await sfFallbackRef.current.getBotMove(
            currentFen,
            botMeta.fallbackDifficulty,
            controller.signal,
            botMeta.elo
          );
        }

        if (controller.signal.aborted || !uci || uci.length < 4) return;
        const from = uci.slice(0, 2);
        const to = uci.slice(2, 4);
        const promotion = uci.length > 4 ? (uci[4] as PromotionPiece) : undefined;
        const m = chessRef.current.move({ from, to, ...(promotion ? { promotion } : {}) });
        syncFromChess(m, winProb);
      } catch {
        // aborted
      } finally {
        if (!controller.signal.aborted) setBotThinking(false);
      }
    }, 260);

    return () => {
      clearTimeout(delayId);
      controller.abort();
    };
  }, [gameNumber, fen, status, botColor, botMeta, playerRating, replay.fens, syncFromChess]);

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
    if (botThinking || !totalPlies) return;
    const chess = chessRef.current;
    chess.undo();
    let keep = totalPlies - 1;
    if (chess.turn() !== config.playerColor && keep > 0) {
      chess.undo();
      keep--;
    }
    setReplay({
      startTurn: replay.startTurn,
      moves: replay.moves.slice(0, keep),
      fens: replay.fens.slice(0, keep + 1),
      lastMoves: replay.lastMoves.slice(0, keep + 1),
    });
    setViewPly(null);
    setLastMove(replay.lastMoves[keep]);
    setFen(chess.fen());
    if (status === 'finished') {
      analysisAbortRef.current?.abort();
      setStatus('playing');
      setResult(undefined);
      setEndReason('');
      setAnalysis(null);
      setAnalyzing(null);
      setAnalysisError(null);
      setMistakeTrainerOpen(false);
      savedIdRef.current = null;
      if (config.timeControl) {
        const nextClocks = {
          w: Math.max(clocksRef.current.w, 10_000),
          b: Math.max(clocksRef.current.b, 10_000),
        };
        clocksRef.current = nextClocks;
        setClocks(nextClocks);
        turnStartedAtRef.current = Date.now();
      }
    }
  };

  const handleResign = () => {
    if (status !== 'playing') return;
    botAbortRef.current?.abort();
    setBotThinking(false);
    const res = config.playerColor === 'w' ? '0-1' : '1-0';
    finishGame(res, uiText("Terk", "Resignation"));
    setBotRemark('win');
    soundEngine.play('defeat');
  };

  const handleRestart = () => {
    botAbortRef.current?.abort();
    analysisAbortRef.current?.abort();
    savedIdRef.current = null;
    setPendingPromo(null);
    chessRef.current = config.initialFen ? new Chess(config.initialFen) : new Chess();
    // İlk bot hamlesinden önce yeniden başlatılırsa FEN değişmez.
    setGameNumber((n) => n + 1);
    setFen(chessRef.current.fen());
    setPgn('');
    setReplay(buildReplayPositions('', config.initialFen));
    setLastMove(undefined);
    setStatus('playing');
    setResult(undefined);
    setEndReason('');
    setBotRemark('start');
    setAnalysis(null);
    setAnalyzing(null);
    setAnalysisError(null);
    setMistakeTrainerOpen(false);
    setViewPly(null);
    setBotThinking(false);
    const freshClocks = { w: initialClockMs, b: initialClockMs };
    clocksRef.current = freshClocks;
    setClocks(freshClocks);
    turnStartedAtRef.current = Date.now();
  };

  const runAnalysis = async () => {
    if (!pgn || analyzing) return;
    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    analysisAbortRef.current = controller;
    setAnalysisError(null);
    setAnalyzing({ cur: 0, total: Math.max(1, totalPlies) });
    try {
      const res = await analyzePgn(
        pgn,
        (cur, total) => {
          if (!controller.signal.aborted) setAnalyzing({ cur, total });
        },
        settings.analysisDepth,
        controller.signal,
        config.initialFen
      );
      if (controller.signal.aborted) return;
      setAnalysis(res);
      setViewPly(res.moves.length);
      if (savedIdRef.current) {
        updateGameAccuracy(
          savedIdRef.current,
          res.whiteAccuracy,
          res.blackAccuracy,
          buildPersistedAnalysisSummary(res, pgn, settings.analysisDepth, opening)
        );
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setAnalysisError(
          e instanceof Error && e.message
            ? e.message
            : uiText('Analiz tamamlanamadı. Tekrar deneyin.', 'Analysis failed. Please try again.')
        );
      }
    } finally {
      if (!controller.signal.aborted) setAnalyzing(null);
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
  const effectiveBlindfold: BlindfoldMode =
    status === 'playing' && !analysis ? (blindfoldOverride ?? settings.blindfold) : 'off';

  const cycleBlindfold = useCallback(() => {
    const cur = blindfoldOverride ?? settings.blindfold;
    const idx = BLINDFOLD_MODES.findIndex((m) => m.id === cur);
    const next = BLINDFOLD_MODES[(idx + 1) % BLINDFOLD_MODES.length].id;
    setBlindfoldOverride(next);
  }, [blindfoldOverride, settings.blindfold]);

  useEffect(() => {
    if (effectiveBlindfold === 'off') {
      setPeeking(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setPeeking(true);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') setPeeking(false);
    };
    const onBlur = () => setPeeking(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [effectiveBlindfold]);

  useEffect(() => {
    if (pendingAction || mistakeTrainerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
      else if ((e.key === 'k' || e.key === 'K') && status === 'playing' && isViewingLive && !botThinking) {
        e.preventDefault();
        moveInputRef.current?.focus();
      } else if (e.key === 'ArrowLeft') setViewPly(Math.max(0, activePly - 1));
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
  }, [activePly, totalPlies, analysis, mistakeTrainerOpen, status, isViewingLive, botThinking, pendingAction]);

  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (pendingAction && status === 'playing') dialog.showModal();
    else if (dialog.open) dialog.close();
  }, [pendingAction, status]);

  const liveAnnouncement = useMemo(() => {
    if (status === 'finished' && result) {
      return (isEnglish() ? `Game over — ${result}${endReason ? ` (${endReason})` : ''}` : `Oyun bitti: ${result}${endReason ? ` (${endReason})` : ''}`);
    }
    const lastSan = replay.moves[replay.moves.length - 1];
    return lastSan ? (isEnglish() ? `Last move — ${lastSan}` : `Son hamle: ${lastSan}`) : '';
  }, [status, result, endReason, replay.moves]);

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      <dialog ref={confirmRef} aria-labelledby="match-confirm" onClose={() => setPendingAction(null)}
        className="match-confirm m-auto w-[min(92vw,380px)] rounded-2xl bg-yuzey text-metin p-5 border border-cizgi shadow-xl">
        <h2 className="text-lg" id="match-confirm">{pendingAction === 'resign'
          ? uiText('Maçı terk etmek istiyor musun?', 'Resign this game?')
          : uiText('Yeni maç başlatılsın mı?', 'Restart this game?')}</h2>
        <p className="mt-2 text-sm text-metin-soluk">{pendingAction === 'resign'
          ? uiText('Bu maç yenilgiyle sona erecek.', 'This game will end in a loss.')
          : uiText('Şu anki konum kaybolacak.', 'Your current position will be lost.')}</p>
        <div className="mt-5 grid grid-cols-2 gap-2 text-sm font-bold">
          <button className="min-h-11 rounded-xl bg-yuzey-2" onClick={() => confirmRef.current?.close()}>
            {uiText('Vazgeç', 'Cancel')}
          </button>
          <button className="min-h-11 rounded-xl bg-tehlike text-tehlike-ustu" onClick={() => {
            confirmRef.current?.close();
            if (status !== 'playing') return;
            if (pendingAction === 'resign') handleResign();
            if (pendingAction === 'restart') handleRestart();
          }}>{pendingAction === 'resign' ? t('bot.resign') : t('bot.restart')}</button>
        </div>
      </dialog>
      <header className="match-header flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 min-w-0">
            <StudioMenuIcon name="bot" className="w-4 h-4 text-ana shrink-0" />
            <TitleBadge title={botMeta.title} size="xs" />
            <span className="text-sm font-bold truncate">
              Maia • {botMeta.name}{' '}
              <span className="font-mono text-xs text-metin-soluk">({botMeta.elo})</span>
            </span>
            {config.oddsLabel && (
              <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-safran/15 border border-safran/40 text-safran text-[10px] font-semibold shrink-0">
                {config.oddsLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {status === 'playing' && !analysis && (
            <>
              {effectiveBlindfold !== 'off' && (
                <button
                  type="button"
                  onPointerDown={() => setPeeking(true)}
                  onPointerUp={() => setPeeking(false)}
                  onPointerLeave={() => setPeeking(false)}
                  onPointerCancel={() => setPeeking(false)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold select-none touch-none ${
                    peeking
                      ? 'bg-safran border-safran text-safran-ustu'
                      : 'bg-yuzey-2 border-cizgi text-metin hover:border-ana/50'
                  }`}
                  title={t('blindfold.peek')}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('blindfold.peek')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={cycleBlindfold}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                  effectiveBlindfold !== 'off'
                    ? 'bg-ana/15 border-ana/50 text-ana font-semibold'
                    : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-metin'
                }`}
                title={t('blindfold.label')}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {(() => {
                    const meta = BLINDFOLD_MODES.find((m) => m.id === effectiveBlindfold);
                    return meta ? (lang === 'en' ? meta.labelEn : meta.labelTr) : '';
                  })()}
                </span>
              </button>
            </>
          )}
          <button
            onClick={onToggleZen}
            className={`p-1.5 rounded-lg hover:bg-yuzey-2 ${zen ? 'bg-safran text-safran-ustu' : 'bg-yuzey-2 text-metin-soluk'}`}
            aria-label={t('bot.zenMode')}
            title={t('bot.zenMode')}
          >
            <Focus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('bot.flipBoard')}
            title={t('bot.flipBoard')}
          >
            <ArrowUpDown className="w-4 h-4 text-metin-soluk" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('nav.settings')}
            title={t('nav.settings')}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      {mistakeTrainerOpen && analysis ? (
        <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4">
          <MistakeTrainer
            userColor={config.playerColor}
            analysis={analysis}
            theme={settings.boardTheme}
            onClose={() => setMistakeTrainerOpen(false)}
          />
        </main>
      ) : (
        <main
          className={`bot-match flex-1 w-full mx-auto p-2.5 sm:p-3 grid grid-cols-1 gap-3.5 items-start ${
            zen && !analysis ? 'max-w-[640px] zen-layout' : 'max-w-5xl lg:grid-cols-[auto_1fr]'
          }`}
        >
          <BoardStage
            controls={Boolean(analysis)}
            className="lg:sticky lg:top-3"
            statusBar={
              <div className="w-full space-y-1.5">
                <div className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-yuzey border border-cizgi text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen className="w-3.5 h-3.5 text-ana shrink-0" />
                    <span
                      className="truncate text-metin"
                      title={usingFallback && maiaError ? maiaError : undefined}
                      data-maia-error={usingFallback ? (maiaError ?? '') : ''}
                    >
                      {maiaProgress !== null
                        ? `${t('bot.loadingMaia')} (${percent(maiaProgress)})...`
                        : botThinking
                          ? `${botMeta.name} ${t('bot.thinking')}`
                          : status === 'finished' && opening
                            ? `${opening.eco} — ${opening.name}`
                            : `${(lang === 'en' ? botMeta.styleEn : botMeta.styleLabel)}${usingFallback ? t('bot.fallbackEngine') : t('bot.maiaStyle')}`}
                    </span>
                  </div>
                  {!isViewingLive && !analysis && (
                    <button
                      onClick={() => setViewPly(null)}
                      className="text-[11px] px-2 py-0.5 rounded bg-safran text-safran-ustu font-semibold shrink-0"
                    >
                      {t('bot.backToLive')}
                    </button>
                  )}
                </div>
                {!zen && !analysis && status === 'playing' && (
                  <InlineMoveStrip
                    moves={replay.moves}
                    activePly={activePly}
                    startTurn={replay.startTurn}
                    onSelectPly={(ply) => setViewPly(ply === totalPlies ? null : ply)}
                  />
                )}
              </div>
            }
            topBar={
              <PlayerBar
                side={topColor}
                name={topColor === 'w' ? whiteName : blackName}
                avatar={!zen && topColor === botColor ? botMeta.avatarImg : undefined}
                title={topColor === botColor ? botMeta.title : undefined}
                rating={topColor === botColor ? botMeta.elo : playerRating}
                connected={true}
                baseMs={clocks[topColor]}
                hideClock={!config.timeControl}
                active={isViewingLive && status === 'playing' && chessRef.current.turn() === topColor}
                clockRunning={Boolean(config.timeControl) && status === 'playing' && totalPlies > 0 && chessRef.current.turn() === topColor}
                syncKey={totalPlies}
                fen={displayFen}
              />
            }
            evalBar={
              analysis ? (
                <EvalBar
                  evaluation={
                    selectedAnalyzedMove
                      ? selectedAnalyzedMove.evalAfter
                      : (analysis.initialEval ?? analysis.moves[0]?.evalBefore)
                  }
                  flipped={orientation === 'black'}
                />
              ) : undefined
            }
            board={
              <Board
                fill
                fen={displayFen}
                orientation={orientation}
                theme={settings.boardTheme}
                blindfold={effectiveBlindfold}
                playerColor={config.playerColor === 'b' ? 'black' : 'white'}
                peeking={peeking}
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
            }
            overlay={
              pendingPromo ? (
                <PromotionModal
                  color={config.playerColor}
                  onSelect={confirmPromo}
                  onCancel={() => {
                    setPendingPromo(null);
                    setResetSig((n) => n + 1);
                  }}
                />
              ) : undefined
            }
            bottomBar={
              <PlayerBar
                side={bottomColor}
                name={bottomColor === 'w' ? whiteName : blackName}
                avatar={!zen && bottomColor === botColor ? botMeta.avatarImg : undefined}
                title={bottomColor === botColor ? botMeta.title : undefined}
                rating={bottomColor === botColor ? botMeta.elo : playerRating}
                connected={true}
                baseMs={clocks[bottomColor]}
                hideClock={!config.timeControl}
                active={isViewingLive && status === 'playing' && chessRef.current.turn() === bottomColor}
                clockRunning={Boolean(config.timeControl) && status === 'playing' && totalPlies > 0 && chessRef.current.turn() === bottomColor}
                syncKey={totalPlies}
                fen={displayFen}
              />
            }
            footer={
              analysis ? (
                <BoardMoveControls
                  moves={replay.moves}
                  activePly={activePly}
                  startTurn={replay.startTurn}
                  analyzedMove={selectedAnalyzedMove}
                  onSelectPly={(ply) => setViewPly(ply)}
                />
              ) : undefined
            }
          />

          <div className="match-panel space-y-3">
            {/* Bot kişilik ve konuşma kartı */}
            {!zen && (
              <div className="bot-remark bg-yuzey border border-cizgi rounded-xl p-3 flex items-center gap-3">
                <img
                  src={botMeta.avatarImg}
                  alt={botMeta.name}
                  width={44}
                  height={44}
                  className="w-14 h-14 rounded-xl object-contain object-center border border-cizgi shrink-0 shadow-xs"
                  loading="lazy"
                  decoding="async"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <TitleBadge title={botMeta.title} size="xs" />
                    <span className="font-bold text-metin">{botMeta.name}</span>
                    <span className="font-mono text-ana">{botMeta.elo}</span>
                    <span className="text-metin-soluk">• {(lang === 'en' ? botMeta.styleEn : botMeta.styleLabel)}</span>
                  </div>
                  <p className="text-xs text-metin-soluk mt-0.5 leading-snug">&ldquo;{botMeta.remarks[botRemark]}&rdquo;</p>
                </div>
              </div>
            )}

            {status === 'playing' ? (
              <div className="space-y-2">
                <div className="match-actions grid grid-cols-3 gap-2">
                  <button
                    disabled={botThinking || totalPlies === 0}
                    onClick={handleUndo}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 disabled:opacity-40 text-xs font-medium"
                  >
                    <Undo2 className="w-3.5 h-3.5" /> {t('bot.undo')}
                  </button>
                  <button
                    onClick={() => setPendingAction('restart')}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 text-xs font-medium"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-ana" /> {t('bot.restart')}
                  </button>
                  <button
                    onClick={() => setPendingAction('resign')}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-tehlike/15 border border-tehlike/40 hover:bg-tehlike/25 text-xs font-medium text-tehlike"
                  >
                    <Flag className="w-3.5 h-3.5" /> {t('bot.resign')}
                  </button>
                </div>
                <KeyboardMoveInput
                  fen={fen}
                  disabled={!isViewingLive || botThinking || chessRef.current.turn() !== config.playerColor}
                  inputRef={moveInputRef}
                  onPlayMove={(from, to, promotion) => {
                    try {
                      const m = chessRef.current.move({
                        from,
                        to,
                        ...(promotion ? { promotion } : {}),
                      });
                      syncFromChess(m);
                    } catch {
                      setResetSig((n) => n + 1);
                    }
                  }}
                />
              </div>
            ) : (
              <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-ana">{uiText("Oyun Bitti (", "Game over (")}{result})</span>
                  <span className="text-xs px-2 py-0.5 rounded-lg bg-yuzey-2 text-metin-soluk">
                    {endReason}
                  </span>
                </div>
                {analysisError && (
                  <p role="alert" className="text-xs text-tehlike bg-tehlike/10 border border-tehlike/35 rounded-lg px-2.5 py-1.5">
                    {analysisError}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={Boolean(analyzing) || totalPlies === 0}
                    onClick={runAnalysis}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-50 text-xs font-semibold text-ana-ustu"
                  >
                    <StudioMenuIcon name="analysis" active className="w-4 h-4 shrink-0" />
                    {analyzing
                      ? (isEnglish() ? `Analysis (${analyzing.cur}/${analyzing.total})` : `Analiz (${analyzing.cur}/${analyzing.total})`)
                      : uiText("Stockfish Analiz", "Stockfish analysis")}
                  </button>
                  <button
                    onClick={handleRestart}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-safran hover:opacity-95 text-xs font-semibold text-safran-ustu"
                  >
                    <RotateCcw className="w-4 h-4" /> {uiText("Tekrar Oyna", "Play again")}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {onChangeConfig && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          playerColor: config.playerColor === 'w' ? 'b' : 'w',
                        })
                      }
                      className="flex-1 min-w-[140px] py-2 px-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-metin font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-ana" />
                      {lang === 'en' ? 'Swap sides & rematch' : 'Renk değiştir & rövanş'}
                    </button>
                  )}
                  {onChangeConfig && nextBot && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          botId: nextBot.id,
                        })
                      }
                      className="flex-1 min-w-[140px] py-2 px-2.5 rounded-xl bg-zemin border border-cizgi hover:border-safran/50 text-metin font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <span>{lang === 'en' ? `Next: ${nextBot.name}` : `Sonraki: ${nextBot.name}`}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-safran" />
                    </button>
                  )}
                  {totalPlies > 0 && (
                    <button
                      type="button"
                      onClick={handleUndo}
                      className="py-2 px-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin font-semibold inline-flex items-center justify-center gap-1"
                      title={lang === 'en' ? 'Resume from one move earlier' : 'Son hamleyi geri alıp devam et'}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      {lang === 'en' ? 'Take back' : 'Son hamleyi geri al'}
                    </button>
                  )}
                </div>
                {onOpenFullAnalysis && pgn && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenFullAnalysis({
                        id: savedIdRef.current ?? undefined,
                        pgn,
                        initialFen: config.initialFen,
                        result,
                        userColor: config.playerColor,
                        whiteName,
                        blackName,
                        openingLabel: opening ? `${opening.eco} ${opening.name}` : undefined,
                        autoAnalyze: !analysis,
                        initialAnalysis: analysis ?? undefined,
                      })
                    }
                    className="w-full min-h-10 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
                  >
                    {lang === 'en' ? 'Open in Analysis Studio (Maia + Stockfish)' : 'Maia + Stockfish Stüdyosunda incele'}
                  </button>
                )}
              </div>
            )}

            {status === 'finished' && activePly > 0 && replay.fens[activePly - 1] && replay.fens[activePly] && replay.moves[activePly - 1] && (
              <MoveNote
                before={replay.fens[activePly - 1]}
                san={replay.moves[activePly - 1]}
                after={replay.fens[activePly]}
                theme={settings.boardTheme}
              />
            )}

            {analysis ? (
              <PostGameAnalysisSection
                userColor={config.playerColor}
                analysis={analysis}
                selectedPly={activePly}
                pgn={pgn}
                opening={opening}
                result={result}
                whiteName={whiteName}
                blackName={blackName}
                finalFen={replay.fens[replay.fens.length - 1]}
                onSelectPly={(ply) => setViewPly(ply)}
                onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                onOpenFullAnalysis={
                  onOpenFullAnalysis && pgn
                    ? () =>
                        onOpenFullAnalysis({
                          id: savedIdRef.current ?? undefined,
                          pgn,
                          initialFen: config.initialFen,
                          result,
                          userColor: config.playerColor,
                          whiteName,
                          blackName,
                          openingLabel: opening ? `${opening.eco} ${opening.name}` : undefined,
                          autoAnalyze: false,
                          initialAnalysis: analysis,
                        })
                    : undefined
                }
              />
            ) : zen ? null : (
              <MoveList
                moves={replay.moves}
                activePly={activePly}
                pgn={pgn}
                startTurn={replay.startTurn}
                allowPgnExport={status === 'finished'}
                onSelectPly={(ply) => setViewPly(ply === totalPlies ? null : ply)}
              />
            )}
          </div>
        </main>
      )}
    </div>
  );
}
