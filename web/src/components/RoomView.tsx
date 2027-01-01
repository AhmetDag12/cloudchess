import { isEnglish, uiText } from '../i18n/language.ts';
import { extendRoomReplay } from '../utils/liveReplay';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  BarChart3,
  BookOpen,
  Check,
  Clock,
  Flag,
  Handshake,
  List,
  MessageSquare,
  PlusCircle,
  Undo2,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type { PromotionPiece, ReportCategory, TimeControl, UserRole } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import { getWorkerApiUrl, useChessRoom } from '../hooks/useChessRoom';
import { useOpening } from '../hooks/useOpening';
import { localizeOpeningName } from '../utils/openingStudy.ts';
import { useI18n } from '../i18n';
import { saveGame, updateGameAccuracy } from '../storage/history';
import { BLINDFOLD_MODES, type BlindfoldMode, type UserSettings } from '../storage/settings';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import {
  buildAnalysisArrows,
  buildReplayPositions,
  isLegalPromotion,
  TERMINATION_TR,
} from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardMoveControls } from './BoardMoveControls';
import { BoardStage } from './BoardStage';
import { ChatBox } from './ChatBox';
import { EvalBar } from './EvalBar';
import { InlineMoveStrip } from './InlineMoveStrip';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { cloudAnalysisEnabled } from '../utils/cloudEval';
import { MistakeTrainer } from './MistakeTrainer';
import { MoveList } from './MoveList';
import { MoveNote } from './MoveNote';
import { SimulStrip } from './room/SimulStrip';
import { PlayerBar } from './PlayerBar';
import { PostGameAnalysisSection } from './PostGameAnalysisSection';
import type { ReviewContext } from './AnalysisSandboxView';
import { PromotionModal } from './PromotionModal';
import { ReportModal } from './ReportModal';
import { RoomAdminBar } from './room/RoomAdminBar';
import { RoomFinishedCard } from './room/RoomFinishedCard';
import { RoomHeader } from './room/RoomHeader';
import { ShareInviteActions } from './ShareInviteActions';

export interface SessionConfig {
  roomCode: string;
  name: string;
  spectate: boolean;
}

interface RoomViewProps {
  session: SessionConfig;
  authToken?: string;
  myUserId?: string;
  myRole?: UserRole;
  friendIds: Set<string>;
  blockedUserIds?: Set<string>;
  settings: UserSettings;
  onLeave: (errorNotice?: string) => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onToggleZen: () => void;
  onOpenFriends: () => void;
  onAddFriendByHandle: (handle: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onPresenceChange: (roomCode?: string) => void;
  onBlockUser?: (targetUserId: string) => Promise<{ ok: boolean; error?: string }>;
  onSubmitReport: (payload: {
    targetUserId?: string;
    targetHandle?: string;
    category: ReportCategory;
    reason: string;
    roomCode?: string;
    gameId?: string;
    pgn?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onAdminModerateUser?: (opts: {
    targetUserId: string;
    action: 'mute' | 'unmute' | 'ban' | 'unban';
    durationMinutes?: number;
    reason?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onOpenFullAnalysis?: (ctx: ReviewContext) => void;
  onEnterRoom?: (roomCode: string, spectate: boolean) => void;
  onOpenTournament?: (tournamentId: string) => void;
  onQuickMatch?: (tc: TimeControl) => void;
  onSelectPlayer?: (userIdOrHandle: string) => void;
}

export function RoomView({
  session,
  authToken,
  myUserId,
  myRole = 'user',
  friendIds,
  blockedUserIds,
  settings,
  onLeave,
  onOpenHistory,
  onOpenSettings,
  onToggleZen,
  onOpenFriends,
  onAddFriendByHandle,
  onPresenceChange,
  onBlockUser,
  onSubmitReport,
  onAdminModerateUser,
  onOpenFullAnalysis,
  onEnterRoom,
  onOpenTournament,
  onQuickMatch,
  onSelectPlayer,
}: RoomViewProps) {
  const { t, lang } = useI18n();
  const { state, role, connected, reconnecting, reconnectAttempt, error, fatalError, pingMs, send, clearError, retryNow } = useChessRoom(
    session.roomCode,
    session.name,
    session.spectate,
    authToken
  );
  // Maç devam ederken açılış adını gizle; yalnızca maç bittikten sonra göster
  const opening = useOpening(state?.status === 'finished' ? state.pgn : '');

  const [analysis, setAnalysis] = useState<GameAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [spectatorEvalOn, setSpectatorEvalOn] = useState(false);
  const [spectatorEval, setSpectatorEval] = useState<import('../engine/stockfish').EngineEval | null>(null);
  const spectatorSfRef = useRef<import('../engine/stockfish').StockfishClient | null>(null);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTargetOverride, setReportTargetOverride] = useState<{
    name: string;
    userId?: string;
    handle?: string;
  } | null>(null);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const viewPlyRef = useRef<number | null>(null);
  viewPlyRef.current = viewPly;
  const resignTimerRef = useRef<number | null>(null);
  const [activeTab, setActiveTab] = useState<'moves' | 'chat' | 'analysis'>('moves');
  const [unreadChat, setUnreadChat] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [pendingMoveConfirm, setPendingMoveConfirm] = useState<{
    from: string;
    to: string;
    promotion?: PromotionPiece;
    previewFen: string;
    san: string;
  } | null>(null);
  const [resignConfirm, setResignConfirm] = useState(false);
  const [abortCountdown, setAbortCountdown] = useState<number | null>(null);
  const [boardResetSignal, setBoardResetSignal] = useState(0);
  const [clockSyncKey, setClockSyncKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [blindfoldOverride, setBlindfoldOverride] = useState<BlindfoldMode | undefined>(undefined);
  const [peeking, setPeeking] = useState(false);
  const [premoveQueued, setPremoveQueued] = useState(false);

  useEffect(() => {
    setPendingMoveConfirm(null);
  }, [state?.ply, state?.status]);

  useEffect(() => {
    return () => {
      spectatorSfRef.current?.terminate();
      spectatorSfRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (resignTimerRef.current !== null) {
        window.clearTimeout(resignTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!premoveQueued) return;
    if (state?.status !== 'playing' || state?.turn === role || role === 'spectator') {
      setPremoveQueued(false);
    }
  }, [premoveQueued, state?.ply, state?.status, state?.turn, role]);

  useEffect(() => {
    if (!premoveQueued) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPremoveQueued(false);
        setBoardResetSignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [premoveQueued]);

  const effectiveBlindfold: BlindfoldMode =
    state?.status === 'playing' && role !== 'spectator' && !analysis
      ? (blindfoldOverride ?? settings.blindfold)
      : 'off';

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

  const savedGameIdRef = useRef<string | null>(null);
  const prevPlyRef = useRef(0);
  const prevStatusRef = useRef<string | undefined>(undefined);
  const prevChatCountRef = useRef(0);
  const abortAnalysisRef = useRef<AbortController | null>(null);
  const moveInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = myRole === 'admin';

  useEffect(() => {
    onPresenceChange(session.roomCode);
    return () => onPresenceChange(undefined);
  }, [session.roomCode, onPresenceChange]);

  useEffect(() => {
    if (fatalError) {
      onLeave(fatalError);
    }
  }, [fatalError, onLeave]);

  const lastReplay = useRef<{
    pgn: string; initialFen?: string; positions: ReturnType<typeof buildReplayPositions>;
  } | null>(null);
  const replay = useMemo(() => {
    const prev = lastReplay.current;
    if (prev && state && prev.initialFen === state.initialFen && state.ply === prev.positions.moves.length + 1) {
      const next = extendRoomReplay(prev.positions, prev.pgn, state.pgn, state.fen);
      if (next) return next;
    }
    return buildReplayPositions(state?.pgn || '', state?.initialFen);
  }, [state?.pgn, state?.initialFen, state?.ply, state?.fen]);
  useEffect(() => {
    lastReplay.current = { pgn: state?.pgn || '', initialFen: state?.initialFen, positions: replay };
  }, [state?.pgn, state?.initialFen, replay]);
  const totalPlies = replay.moves.length;
  const activePly = viewPly === null ? totalPlies : Math.min(viewPly, totalPlies);
  const isViewingLive = !analysis && activePly === totalPlies;

  useEffect(() => {
    return () => abortAnalysisRef.current?.abort();
  }, []);

  useEffect(() => {
    if (state?.status !== 'playing' || state.clockRunning || state.ply >= 2) {
      setAbortCountdown(null);
      return;
    }
    const baseElapsed = Math.max(0, (state.serverNow ?? Date.now()) - state.turnStartedAt);
    const startPerf = performance.now();
    const tick = () => {
      const elapsed = baseElapsed + (performance.now() - startPerf);
      setAbortCountdown(Math.max(0, Math.ceil((30_000 - elapsed) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => clearInterval(id);
  }, [state?.status, state?.clockRunning, state?.ply, state?.serverNow, state?.turnStartedAt]);

  useEffect(() => {
    const count = state?.chat.length ?? 0;
    if (count > prevChatCountRef.current && activeTab !== 'chat') {
      setUnreadChat((u) => u + (count - prevChatCountRef.current));
    }
    prevChatCountRef.current = count;
  }, [state?.chat.length, activeTab]);

  useEffect(() => {
    if (mistakeTrainerOpen || reportOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
      if ((e.key === 'k' || e.key === 'K') && isViewingLive && state?.status === 'playing' && role !== 'spectator') {
        e.preventDefault();
        moveInputRef.current?.focus();
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setViewPly(0);
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setViewPly(analysis ? totalPlies : null);
      }
      if (e.key === 'ArrowLeft') setViewPly(Math.max(0, activePly - 1));
      if (e.key === 'ArrowRight') {
        const next = Math.min(totalPlies, activePly + 1);
        setViewPly(next === totalPlies && !analysis ? null : next);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePly, totalPlies, analysis, mistakeTrainerOpen, reportOpen, isViewingLive, state?.status, role]);

  useEffect(() => {
    if (state?.status === 'playing' && state.ply === 0) {
      abortAnalysisRef.current?.abort();
      setAnalysis(null);
      setAnalyzing(null);
      setAnalysisError(null);
      setMistakeTrainerOpen(false);
      setPendingPromo(null);
      setResignConfirm(false);
      setViewPly(null);
      setActiveTab('moves');
      savedGameIdRef.current = null;
    }
  }, [state?.status, state?.ply]);

  useEffect(() => {
    if (!state) return;
    setClockSyncKey((k) => k + 1);
    setResignConfirm(false);

    if (state.status === 'finished' && prevStatusRef.current === 'playing') {
      if (state.termination === 'aborted' || !state.result || state.result === '1/2-1/2') {
        soundEngine.play(state.result === '1/2-1/2' ? 'draw' : 'gameEnd');
      } else if (role === 'spectator') {
        soundEngine.play('gameEnd');
      } else {
        const iWon = (state.result === '1-0') === (role === 'w');
        soundEngine.play(iWon ? 'victory' : 'defeat');
      }
    } else if (
      state.status === 'playing' &&
      (prevStatusRef.current === 'waiting' || prevStatusRef.current === 'finished')
    ) {
      soundEngine.play('gameStart');
    } else if (state.ply > prevPlyRef.current && state.pgn) {
      const wasAtLive = viewPlyRef.current === null || viewPlyRef.current === prevPlyRef.current;
      const isNowMyTurn = role !== 'spectator' && state.turn === role;
      if (wasAtLive || isNowMyTurn) {
        setViewPly(null);
      }
      const lastSan = replay.moves[replay.moves.length - 1];
      if (lastSan) soundEngine.playForMove({ san: lastSan });
      else soundEngine.play('move');
    }

    prevPlyRef.current = state.ply;
    prevStatusRef.current = state.status;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    if (state?.status === 'finished' && state.pgn && state.termination !== 'aborted') {
      const detId = `${state.roomCode}_${state.ply}_${state.result || 'end'}`;
      savedGameIdRef.current = detId;
      saveGame({
        id: detId,
        userColor: role === 'w' || role === 'b' ? role : null,
        date: new Date().toISOString(),
        roomCode: state.roomCode,
        whiteName: state.players.w?.handle || state.players.w?.name || uiText("Beyaz", "White"),
        blackName: state.players.b?.handle || state.players.b?.name || uiText("Siyah", "Black"),
        result: state.result || '*',
        termination: state.termination,
        opening: opening ? `${opening.eco} ${opening.name}` : '',
        pgn: state.pgn,
        initialFen: state.initialFen,
      });
    }
  }, [
    role,
    state?.status,
    state?.pgn,
    state?.ply,
    state?.result,
    state?.roomCode,
    state?.termination,
    state?.initialFen,
    state?.players.w?.name,
    state?.players.w?.handle,
    state?.players.b?.name,
    state?.players.b?.handle,
    opening,
  ]);

  const showToast = useCallback((msg: string) => {
    setCopiedNotice(msg);
    window.setTimeout(() => setCopiedNotice((prev) => (prev === msg ? null : prev)), 2400);
  }, []);

  const runAnalysis = async () => {
    if (!state?.pgn || analyzing) return;
    abortAnalysisRef.current?.abort();
    const controller = new AbortController();
    abortAnalysisRef.current = controller;

    setAnalysisError(null);
    setAnalyzing({ cur: 0, total: Math.max(1, totalPlies) });
    try {
      const res = await analyzePgn(
        state.pgn,
        (cur, total) => setAnalyzing({ cur, total }),
        settings.analysisDepth,
        controller.signal,
        state.initialFen
      );
      setAnalysis(res);
      setViewPly(res.moves.length);
      setActiveTab('analysis');
      if (savedGameIdRef.current) {
        updateGameAccuracy(
          savedGameIdRef.current,
          res.whiteAccuracy,
          res.blackAccuracy,
          buildPersistedAnalysisSummary(res, state.pgn, settings.analysisDepth, opening)
        );
      }
      if (state.gameId && authToken && cloudAnalysisEnabled()) {
        fetch(`${getWorkerApiUrl()}/api/games/${encodeURIComponent(state.gameId)}/accuracy`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            whiteAccuracy: res.whiteAccuracy,
            blackAccuracy: res.blackAccuracy,
            opening: opening ? `${opening.eco} ${opening.name}` : undefined,
          }),
        }).catch(() => {});
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setAnalysisError(uiText("Stockfish analizi başlatılamadı. Sayfayı yenileyip tekrar deneyin.", "Could not start Stockfish. Refresh the page and try again."));
      }
    } finally {
      setAnalyzing(null);
    }
  };

  const sendMoveOrReset = useCallback(
    (msg: { type: 'move'; from: string; to: string; promotion?: PromotionPiece }) => {
      if (!send(msg)) {
        setBoardResetSignal((n) => n + 1);
        showToast(uiText('Bağlantı yenileniyor — hamle gönderilemedi.', 'Reconnecting — move was not sent.'));
      }
    },
    [send, showToast]
  );

  const needsMoveConfirmation = useCallback(() => {
    if (settings.confirmMove === 'always') return true;
    if (
      settings.confirmMove === 'correspondence' &&
      Boolean(state?.timeControl.daysPerMove && state.timeControl.daysPerMove > 0)
    ) {
      return true;
    }
    return false;
  }, [settings.confirmMove, state?.timeControl.daysPerMove]);

  const queueOrSendMove = useCallback(
    (from: string, to: string, promotion: PromotionPiece | undefined, isPremove: boolean) => {
      if (!state) return;
      const probe = new Chess(state.fen);
      try {
        const m = probe.move({ from, to, ...(promotion ? { promotion } : {}) });
        if (!isPremove && needsMoveConfirmation()) {
          setPendingMoveConfirm({
            from,
            to,
            promotion,
            previewFen: probe.fen(),
            san: m.san,
          });
          return;
        }
        sendMoveOrReset({ type: 'move', from, to, ...(promotion ? { promotion } : {}) });
      } catch {
        setBoardResetSignal((n) => n + 1);
      }
    },
    [state, needsMoveConfirmation, sendMoveOrReset]
  );

  const handleBoardMove = useCallback(
    (from: string, to: string, isPremove: boolean) => {
      if (!state) return;

      if (isLegalPromotion(state.fen, from, to)) {
        if (settings.alwaysAutoQueen || (isPremove && settings.autoQueenPremove)) {
          queueOrSendMove(from, to, 'q', isPremove);
        } else {
          setPendingPromo({ from, to });
        }
        return;
      }

      queueOrSendMove(from, to, undefined, isPremove);
    },
    [state, settings.alwaysAutoQueen, settings.autoQueenPremove, queueOrSendMove]
  );

  const confirmPromotion = (piece: PromotionPiece) => {
    if (!pendingPromo) return;
    queueOrSendMove(pendingPromo.from, pendingPromo.to, piece, false);
    setPendingPromo(null);
  };

  const cancelPromotion = () => {
    setPendingPromo(null);
    setBoardResetSignal((n) => n + 1);
  };

  const confirmPendingMove = useCallback(() => {
    if (!pendingMoveConfirm) return;
    const { from, to, promotion } = pendingMoveConfirm;
    setPendingMoveConfirm(null);
    sendMoveOrReset({ type: 'move', from, to, ...(promotion ? { promotion } : {}) });
  }, [pendingMoveConfirm, sendMoveOrReset]);

  const cancelPendingMove = useCallback(() => {
    setPendingMoveConfirm(null);
    setBoardResetSignal((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!pendingMoveConfirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmPendingMove();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        cancelPendingMove();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingMoveConfirm, confirmPendingMove, cancelPendingMove]);

  const handleResignClick = () => {
    if ((state?.ply ?? 0) < 2) {
      send({ type: 'resign' });
      return;
    }
    if (settings.confirmResign && !resignConfirm) {
      setResignConfirm(true);
      if (resignTimerRef.current !== null) window.clearTimeout(resignTimerRef.current);
      resignTimerRef.current = window.setTimeout(() => {
        resignTimerRef.current = null;
        setResignConfirm(false);
      }, 4000);
      return;
    }
    if (resignTimerRef.current !== null) {
      window.clearTimeout(resignTimerRef.current);
      resignTimerRef.current = null;
    }
    setResignConfirm(false);
    send({ type: 'resign' });
  };

  const handleQuickAddFriend = async (handle?: string) => {
    if (!handle) return;
    const res = await onAddFriendByHandle(handle);
    showToast(res.message || res.error || uiText("İşlem tamamlandı", "Done"));
  };

  const handleAdminUserMod = async (
    targetUserId: string,
    action: 'mute' | 'ban'
  ) => {
    if (!onAdminModerateUser) return;
    const res = await onAdminModerateUser({
      targetUserId,
      action,
      durationMinutes: action === 'mute' ? 60 : undefined,
      reason: action === 'ban' ? (isEnglish() ? `GM action in room ${session.roomCode}` : `Oda ${session.roomCode} GM müdahalesi`) : undefined,
    });
    showToast(
      res.ok
        ? action === 'mute'
          ? uiText("Kullanıcı 1 saat susturuldu.", "User muted for one hour.")
          : uiText("Kullanıcı banlandı ve odadan çıkarıldı.", "User banned and removed from room.")
        : res.error || uiText("İşlem başarısız.", "Action failed.")
    );
  };

  const baseOrientation = role === 'b' ? 'black' : 'white';
  const orientation = flipped
    ? baseOrientation === 'white'
      ? 'black'
      : 'white'
    : baseOrientation;
  const topColor = orientation === 'white' ? 'b' : 'w';
  const bottomColor = orientation === 'white' ? 'w' : 'b';

  const selectedAnalyzedMove =
    analysis && activePly > 0 ? analysis.moves[activePly - 1] : undefined;

  const displayFen = analysis
    ? selectedAnalyzedMove
      ? selectedAnalyzedMove.fenAfter
      : replay.fens[0]
    : isViewingLive
      ? state?.fen || replay.fens[0]
      : replay.fens[activePly] || replay.fens[0];

  useEffect(() => {
    if (role !== 'spectator' || !spectatorEvalOn || Boolean(analysis) || !displayFen) {
      if (!spectatorEvalOn) setSpectatorEval(null);
      return;
    }
    const ctrl = new AbortController();
    void (async () => {
      try {
        if (!spectatorSfRef.current) {
          const { StockfishClient } = await import('../engine/stockfish');
          if (ctrl.signal.aborted) return;
          spectatorSfRef.current = new StockfishClient();
        }
        const ev = await spectatorSfRef.current.evaluateFen(displayFen, 12, ctrl.signal);
        if (!ctrl.signal.aborted) setSpectatorEval(ev);
      } catch {
        // ignore aborted or unavailable engine
      }
    })();
    return () => ctrl.abort();
  }, [role, spectatorEvalOn, analysis, displayFen]);

  const displayLastMove: [Key, Key] | undefined = analysis
    ? selectedAnalyzedMove
      ? [
          selectedAnalyzedMove.uci.slice(0, 2) as Key,
          selectedAnalyzedMove.uci.slice(2, 4) as Key,
        ]
      : undefined
    : isViewingLive
      ? state?.lastMove
        ? [state.lastMove.from as Key, state.lastMove.to as Key]
        : undefined
      : replay.lastMoves[activePly];

  const arrows = useMemo(() => buildAnalysisArrows(selectedAnalyzedMove), [selectedAnalyzedMove]);

  const movableColor =
    isViewingLive && state?.status === 'playing' && role !== 'spectator'
      ? role === 'w'
        ? 'white'
        : 'black'
      : undefined;

  const zen = settings.zenMode;
  const terminationLabel = state?.termination ? TERMINATION_TR[state.termination] : '';
  const topPlayer = state?.players[topColor];
  const bottomPlayer = state?.players[bottomColor];

  const opponentInfo =
    role === 'w'
      ? state?.players.b
      : role === 'b'
        ? state?.players.w
        : state?.players.w || state?.players.b;

  const canReportOpponent = Boolean(
    authToken && opponentInfo && opponentInfo.userId !== myUserId
  );

  const canAddTopFriend = Boolean(
    topPlayer?.userId &&
      topPlayer.handle &&
      topPlayer.userId !== myUserId &&
      !friendIds.has(topPlayer.userId)
  );
  const canAddBottomFriend = Boolean(
    bottomPlayer?.userId &&
      bottomPlayer.handle &&
      bottomPlayer.userId !== myUserId &&
      !friendIds.has(bottomPlayer.userId)
  );

  const liveAnnouncement = useMemo(() => {
    if (state?.status === 'finished' && state.result) {
      return (isEnglish() ? `Game over — ${state.result}${terminationLabel ? ` (${terminationLabel})` : ''}` : `Maç bitti: ${state.result}${terminationLabel ? ` (${terminationLabel})` : ''}`);
    }
    const lastSan = replay.moves[replay.moves.length - 1];
    return lastSan ? (isEnglish() ? `Last move — ${lastSan}` : `Son hamle: ${lastSan}`) : '';
  }, [state?.status, state?.result, terminationLabel, replay.moves]);

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      <RoomHeader
        roomCode={session.roomCode}
        state={state}
        role={role}
        connected={connected}
        reconnecting={reconnecting}
        pingMs={pingMs}
        hasAnalysis={Boolean(analysis)}
        zen={zen}
        effectiveBlindfold={effectiveBlindfold}
        peeking={peeking}
        canReportOpponent={canReportOpponent}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        setPeeking={setPeeking}
        cycleBlindfold={cycleBlindfold}
        onFlip={() => setFlipped((f) => !f)}
        onToggleZen={onToggleZen}
        onOpenFriends={onOpenFriends}
        onOpenHistory={onOpenHistory}
        onOpenSettings={onOpenSettings}
        onOpenReport={() => setReportOpen(true)}
        onLeave={() => onLeave()}
        onShowToast={showToast}
      />

      {reconnecting && state && !fatalError && (
        <div
          role="status"
          className="bg-safran/15 border-b border-safran/45 text-metin px-3 py-1.5 text-xs flex flex-wrap items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-safran shrink-0" />
          <span className="font-medium">
            {lang === 'en'
              ? `Connection lost — reconnecting (attempt ${Math.max(1, reconnectAttempt)})…`
              : `Bağlantı koptu — yeniden bağlanılıyor (deneme ${Math.max(1, reconnectAttempt)})…`}
          </span>
          <button
            type="button"
            onClick={retryNow}
            className="px-2 py-0.5 rounded-lg bg-safran text-safran-ustu font-semibold hover:opacity-90"
          >
            {uiText('Şimdi Dene', 'Retry now')}
          </button>
        </div>
      )}

      {state?.simulId && onEnterRoom && (
        <SimulStrip id={state.simulId} current={state} authToken={authToken}
          myUserId={myUserId} onEnterRoom={onEnterRoom} />
      )}

      {copiedNotice && (
        <div className="bg-ana text-ana-ustu text-center text-xs py-1 font-medium">
          {copiedNotice}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="bg-tehlike text-tehlike-ustu text-center text-xs py-1 px-3 font-medium flex items-center justify-center gap-2"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
            aria-label={uiText('Hata mesajını kapat', 'Dismiss error')}
            className="px-1.5 py-0.5 rounded bg-tehlike-ustu/15 hover:bg-tehlike-ustu/25 text-tehlike-ustu text-[11px] font-bold leading-none"
          >
            ×
          </button>
        </div>
      )}

      {mistakeTrainerOpen && analysis ? (
        <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4">
          <MistakeTrainer
            userColor={role === 'w' || role === 'b' ? role : null}
            analysis={analysis}
            theme={settings.boardTheme}
            onClose={() => setMistakeTrainerOpen(false)}
          />
        </main>
      ) : (
        <main
          className={`flex-1 w-full mx-auto p-2.5 sm:p-3 grid grid-cols-1 gap-3.5 items-start ${
            zen ? 'max-w-[640px] zen-layout' : 'max-w-5xl lg:grid-cols-[auto_1fr]'
          }`}
        >
          {/* Sol kolon: hizalanmış tahta sahnesi */}
          <BoardStage
            compact={zen && abortCountdown === null && isViewingLive}
            controls={Boolean(analysis) || (role === 'spectator' && totalPlies > 0)}
            className="lg:sticky lg:top-3"
            statusBar={
              !(zen && abortCountdown === null && isViewingLive) ? (
                <div className="w-full space-y-1.5">
                  <div className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-yuzey border border-cizgi text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen className="w-3.5 h-3.5 text-ana shrink-0" />
                      <span className="truncate text-metin">
                        {state?.status === 'finished' && opening
                          ? `${opening.eco} — ${localizeOpeningName(opening.name, isEnglish())}`
                          : state?.status === 'waiting'
                            ? uiText("Rakip bekleniyor — Davet bağlantısını paylaş", "Waiting for opponent — share the invite link")
                            : state?.status === 'playing' && (state?.ply ?? 0) < 2
                              ? uiText("İlk hamle bekleniyor (saat 2. hamlede başlar)", "Waiting for the first move (clock starts on move two)")
                              : state?.initialFen
                                ? uiText("Özel FEN Pozisyonu (Puansız)", "Custom FEN position (unrated)")
                                : state?.status === 'playing'
                                  ? uiText("Maç devam ediyor", "Game in progress")
                                  : uiText("Maç tamamlandı", "Game finished")}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {role === 'spectator' && !analysis && (
                        <button
                          type="button"
                          aria-pressed={spectatorEvalOn}
                          onClick={() => setSpectatorEvalOn((v) => !v)}
                          className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border font-semibold transition-colors ${
                            spectatorEvalOn
                              ? 'bg-ana/15 border-ana text-ana'
                              : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                          title={uiText('Seyirci motor değerlendirmesi', 'Spectator engine eval')}
                        >
                          <BarChart3 className="w-3 h-3" /> Eval
                        </button>
                      )}
                      {abortCountdown !== null && state?.status === 'playing' && state.ply < 2 && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-ana shrink-0 tabular">
                          <Clock className="w-3 h-3" /> {abortCountdown}s
                        </span>
                      )}
                      {!isViewingLive && !analysis && (
                        <button
                          onClick={() => setViewPly(null)}
                          className="text-[11px] px-2 py-0.5 rounded bg-safran text-safran-ustu font-semibold shrink-0"
                        >
                          {uiText("Canlıya Dön", "Return to live game")}
                        </button>
                      )}
                    </div>
                  </div>
                  {!zen && !analysis && state?.status === 'playing' && (
                    <InlineMoveStrip
                      moves={replay.moves}
                      activePly={activePly}
                      startTurn={replay.startTurn}
                      onSelectPly={(ply) => setViewPly(ply === totalPlies ? null : ply)}
                    />
                  )}
                </div>
              ) : undefined
            }
            topBar={
              <PlayerBar
                side={topColor}
                name={topPlayer?.name || uiText("Rakip bekleniyor...", "Waiting for opponent…")}
                handle={topPlayer?.handle}
                isGuest={Boolean(topPlayer?.isGuest)}
                title={topPlayer?.title}
                rating={topPlayer?.rating}
                rd={topPlayer?.rd}
                ratingDelta={state?.ratingDeltas?.[topColor]}
                connected={topPlayer?.connected ?? false}
                disconnectedAt={state?.disconnectedAt[topColor]}
                serverNow={state?.serverNow}
                baseMs={state?.clocks[topColor] ?? 0}
                active={state?.status === 'playing' && state.turn === topColor}
                clockRunning={state?.clockRunning ?? false}
                syncKey={clockSyncKey}
                fen={displayFen}
                canAddFriend={canAddTopFriend}
                zen={zen && role !== 'spectator' && topColor !== role}
                onAddFriend={() => handleQuickAddFriend(topPlayer?.handle)}
                onClickPlayer={
                  onSelectPlayer && !topPlayer?.isGuest && (topPlayer?.userId || topPlayer?.handle)
                    ? () => onSelectPlayer((topPlayer.userId || topPlayer.handle)!)
                    : undefined
                }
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
              ) : role === 'spectator' && spectatorEvalOn ? (
                <EvalBar evaluation={spectatorEval ?? undefined} flipped={orientation === 'black'} />
              ) : undefined
            }
            board={
              <Board
                fill
                fen={pendingMoveConfirm ? pendingMoveConfirm.previewFen : displayFen}
                orientation={orientation}
                theme={settings.boardTheme}
                blindfold={effectiveBlindfold}
                playerColor={role === 'b' ? 'black' : 'white'}
                peeking={peeking}
                movableColor={pendingMoveConfirm ? undefined : movableColor}
                premoveEnabled={
                  settings.premoveEnabled &&
                  !pendingMoveConfirm &&
                  isViewingLive &&
                  state?.status === 'playing' &&
                  role !== 'spectator'
                }
                lastMove={
                  pendingMoveConfirm
                    ? [pendingMoveConfirm.from as Key, pendingMoveConfirm.to as Key]
                    : displayLastMove
                }
                arrows={arrows}
                resetSignal={boardResetSignal}
                onMove={handleBoardMove}
                onPremoveSet={() => {
                  soundEngine.play('premove');
                  setPremoveQueued(true);
                }}
                onPremoveUnset={() => {
                  setPremoveQueued(false);
                }}
              />
            }
            overlay={
              pendingPromo && role !== 'spectator' ? (
                <PromotionModal
                  color={role}
                  onSelect={confirmPromotion}
                  onCancel={cancelPromotion}
                />
              ) : pendingMoveConfirm ? (
                <div className="pointer-events-none absolute top-2 inset-x-0 flex justify-center z-10 px-2">
                  <div className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-yuzey/95 border border-ana/60 text-xs font-semibold text-metin shadow-lg">
                    <span className="font-mono text-ana">{pendingMoveConfirm.san}</span>
                    <button
                      type="button"
                      onClick={confirmPendingMove}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-ana text-ana-ustu hover:bg-ana-hover font-bold"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {uiText('Onayla', 'Confirm')}
                    </button>
                    <button
                      type="button"
                      onClick={cancelPendingMove}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
                    >
                      <X className="w-3.5 h-3.5" />
                      {uiText('İptal', 'Cancel')}
                    </button>
                  </div>
                </div>
              ) : premoveQueued ? (
                <div className="pointer-events-none absolute top-2 inset-x-0 flex justify-center z-10">
                  <button
                    type="button"
                    data-premove-cancel=""
                    onClick={() => {
                      setPremoveQueued(false);
                      setBoardResetSignal((n) => n + 1);
                    }}
                    className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-yuzey/95 border border-safran/60 text-[11px] font-semibold text-metin shadow-lg hover:bg-safran/20"
                  >
                    <span>{uiText('Ön hamle hazır · İptal', 'Premove queued · Cancel')}</span>
                    <X className="w-3 h-3 text-safran" />
                  </button>
                </div>
              ) : undefined
            }
            bottomBar={
              <PlayerBar
                side={bottomColor}
                name={bottomPlayer?.name || session.name}
                handle={bottomPlayer?.handle}
                isGuest={Boolean(bottomPlayer?.isGuest)}
                title={bottomPlayer?.title}
                rating={bottomPlayer?.rating}
                rd={bottomPlayer?.rd}
                ratingDelta={state?.ratingDeltas?.[bottomColor]}
                connected={bottomPlayer?.connected ?? connected}
                disconnectedAt={state?.disconnectedAt[bottomColor]}
                serverNow={state?.serverNow}
                baseMs={state?.clocks[bottomColor] ?? 0}
                active={state?.status === 'playing' && state.turn === bottomColor}
                clockRunning={state?.clockRunning ?? false}
                syncKey={clockSyncKey}
                fen={displayFen}
                canAddFriend={canAddBottomFriend}
                zen={zen && role !== 'spectator' && bottomColor !== role}
                onAddFriend={() => handleQuickAddFriend(bottomPlayer?.handle)}
                onClickPlayer={
                  onSelectPlayer && !bottomPlayer?.isGuest && (bottomPlayer?.userId || bottomPlayer?.handle)
                    ? () => onSelectPlayer((bottomPlayer.userId || bottomPlayer.handle)!)
                    : undefined
                }
                onLowTime={() => soundEngine.play('lowTime')}
              />
            }
            footer={
              analysis || (role === 'spectator' && totalPlies > 0) ? (
                <BoardMoveControls
                  moves={replay.moves}
                  activePly={activePly}
                  startTurn={replay.startTurn}
                  analyzedMove={selectedAnalyzedMove}
                  onSelectPly={(ply) => setViewPly(ply === totalPlies && !analysis ? null : ply)}
                />
              ) : undefined
            }
          />

          {/* Sağ kolon */}
          <div className="space-y-3 min-w-0">
            {/* Bekleme ekranında tek tıkla davet ve WhatsApp paylaşımı */}
            {state?.status === 'waiting' && (
              <ShareInviteActions
                roomCode={session.roomCode}
                timeControl={state.timeControl}
                onNotice={showToast}
              />
            )}

            {/* Gelen beraberlik teklifi */}
            {state?.drawOfferedBy &&
              state.drawOfferedBy !== role &&
              role !== 'spectator' &&
              state.status === 'playing' && (
                <div className="p-3 rounded-xl bg-safran/15 border border-safran/45 flex items-center justify-between text-xs">
                  <span className="font-medium text-metin">{uiText("Rakip beraberlik teklif etti.", "Your opponent offered a draw.")}</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => send({ type: 'accept_draw' })}
                      className="px-2.5 py-1 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu font-semibold"
                    >
                      {uiText("Kabul Et", "Accept")}
                    </button>
                    <button
                      onClick={() => send({ type: 'decline_draw' })}
                      className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                    >
                      {uiText("Reddet", "Decline")}
                    </button>
                  </div>
                </div>
              )}

            {/* Gelen hamle geri alma (Takeback) teklifi */}
            {state?.takebackOfferedBy &&
              state.takebackOfferedBy !== role &&
              role !== 'spectator' &&
              state.status === 'playing' &&
              state.rated === false &&
              !(state.tournamentId || state.simulId) && (
                <div className="p-3 rounded-xl bg-[var(--bilgi-yuzey)] border border-[var(--bilgi-cizgi)] flex items-center justify-between text-xs">
                  <span className="font-medium text-metin">{uiText("Rakip hamle geri almak istiyor.", "Your opponent requested a takeback.")}</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => send({ type: 'accept_takeback' })}
                      className="px-2.5 py-1 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu font-semibold"
                    >
                      {uiText("Onayla", "Confirm")}
                    </button>
                    <button
                      type="button"
                      onClick={() => send({ type: 'decline_takeback' })}
                      className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                    >
                      {uiText("Reddet", "Decline")}
                    </button>
                  </div>
                </div>
              )}

            {/* Oyun içi aksiyonlar (Turnuva/simülde ve puanlı oyunda geri alma, yazışmalıda +15s kapalı) */}
            {state?.status === 'playing' &&
              role !== 'spectator' &&
              state.allowBerserk &&
              !state.berserk?.[role] &&
              (role === 'w' ? state.ply === 0 : state.ply <= 1) && (
                <button
                  type="button"
                  onClick={() => send({ type: 'berserk' })}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-safran/20 border border-safran/60 hover:bg-safran/30 text-safran text-xs font-extrabold transition-colors"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  {uiText('Berserk (Yarı süre, artış yok · +1 puan)', 'Berserk (Half clock, no increment · +1 pt)')}
                </button>
              )}

            {state?.status === 'playing' && role !== 'spectator' && (() => {
              const isEventRoom = Boolean(state.tournamentId || state.simulId);
              const allowTakeback = !isEventRoom && state.rated === false;
              const isCorrespondence = Boolean(state.timeControl.daysPerMove && state.timeControl.daysPerMove > 0);
              const actionCount = 2 + (allowTakeback ? 1 : 0) + (!isCorrespondence ? 1 : 0);
              const gridCols =
                actionCount === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : actionCount === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2';
              return (
                <div className={`match-actions grid ${gridCols} gap-1.5`}>
                  {allowTakeback && (
                    <button
                      type="button"
                      disabled={state.ply === 0}
                      onClick={() => send({ type: 'offer_takeback' })}
                      className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-medium disabled:opacity-40 transition-colors ${
                        state.takebackOfferedBy === role
                          ? 'bg-[var(--bilgi-yuzey)] border-[var(--bilgi-cizgi)] text-metin font-semibold'
                          : 'bg-yuzey border-cizgi hover:bg-yuzey-2 text-metin'
                      }`}
                      title={uiText("Son hamleyi geri almayı teklif et", "Request a takeback")}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      {state.takebackOfferedBy === role ? uiText("İptal Et", "Cancel") : uiText("Geri Al", "Take back")}
                    </button>
                  )}

                  {!isCorrespondence && (
                    <button
                      type="button"
                      onClick={() => send({ type: 'give_time', seconds: 15 })}
                      className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 text-xs font-medium text-metin"
                      title={uiText("Rakibe +15 saniye süre ekle", "Give your opponent 15 seconds")}
                    >
                      <PlusCircle className="w-3.5 h-3.5 text-ana" /> +15s
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => send({ type: 'offer_draw' })}
                    className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-medium transition-colors ${
                      state.drawOfferedBy === role
                        ? 'bg-safran/25 border-safran/55 text-metin font-semibold'
                        : 'bg-yuzey border-cizgi hover:bg-yuzey-2 text-metin'
                    }`}
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    {state.drawOfferedBy === role ? uiText("Teklifi Çek", "Withdraw offer") : uiText("Berabere", "Draw")}
                  </button>

                  <button
                    type="button"
                    onClick={handleResignClick}
                    className={`flex items-center justify-center gap-1 py-2 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                      resignConfirm
                        ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                        : 'bg-tehlike/15 border-tehlike/40 hover:bg-tehlike/25 text-tehlike'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {(state.ply ?? 0) < 2 ? uiText("İptal Et", "Cancel") : resignConfirm ? uiText("Emin misin?", "Are you sure?") : uiText("Terk Et", "Resign")}
                  </button>
                </div>
              );
            })()}

            {state?.status === 'finished' && (
              <>
                <RoomFinishedCard
                  state={state}
                  role={role}
                  opponentConnected={opponentInfo?.connected ?? false}
                  terminationLabel={terminationLabel}
                  analyzing={analyzing}
                  analysis={analysis}
                  analysisError={analysisError}
                  totalPlies={totalPlies}
                  opening={opening}
                  lang={lang}
                  onRunAnalysis={runAnalysis}
                  onRematch={() => send({ type: 'rematch' })}
                  onNewOpponent={
                    onQuickMatch ? () => onQuickMatch(state.timeControl) : undefined
                  }
                  onOpenTournament={onOpenTournament}
                  onOpenFullAnalysis={onOpenFullAnalysis}
                />
                {activePly > 0 && replay.moves[activePly - 1] && (
                  <MoveNote
                    before={replay.fens[activePly - 1]}
                    san={replay.moves[activePly - 1]}
                    after={replay.fens[activePly]}
                    orientation={orientation}
                  />
                )}
              </>
            )}

            {/* Sekmeler (Zen modunda gizli) */}
            {!zen && (
              <>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-yuzey border border-cizgi text-xs font-medium">
                  <button
                    onClick={() => setActiveTab('moves')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors ${
                      activeTab === 'moves'
                        ? 'bg-yuzey-2 text-metin font-semibold'
                        : 'text-metin-soluk hover:text-metin'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" /> {uiText("Hamleler", "Moves")}
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('chat');
                      setUnreadChat(0);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors ${
                      activeTab === 'chat'
                        ? 'bg-yuzey-2 text-metin font-semibold'
                        : 'text-metin-soluk hover:text-metin'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> {uiText("Sohbet", "Chat")}
                    {unreadChat > 0 && (
                      <span className="px-1.5 rounded-full bg-safran text-safran-ustu text-[10px] font-bold">
                        {unreadChat}
                      </span>
                    )}
                  </button>
                  <button
                    disabled={!analysis}
                    onClick={() => setActiveTab('analysis')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors disabled:opacity-40 ${
                      activeTab === 'analysis'
                        ? 'bg-ana/25 text-ana'
                        : 'text-metin-soluk hover:text-metin'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" /> {uiText("Analiz", "Analysis")}
                  </button>
                </div>

                {activeTab === 'moves' && (
                  <MoveList
                    moves={replay.moves}
                    activePly={activePly}
                    pgn={state?.pgn || ''}
                    startTurn={replay.startTurn}
                    allowPgnExport={state?.status === 'finished'}
                    onSelectPly={(ply) => setViewPly(ply === totalPlies && !analysis ? null : ply)}
                  />
                )}

                {activeTab === 'chat' && (
                  <ChatBox
                    messages={state?.chat || []}
                    myUserId={myUserId}
                    blockedUserIds={blockedUserIds}
                    isAdmin={isAdmin}
                    isSpectatorIsolated={
                      role === 'spectator' && state?.status === 'playing' && !isAdmin
                    }
                    onDeleteMessage={(messageId) =>
                      send({ type: 'admin_delete_chat', messageId })
                    }
                    onBlockUser={
                      onBlockUser
                        ? (userId) => {
                            void onBlockUser(userId);
                          }
                        : undefined
                    }
                    onReportMessage={(userId, senderHandle) => {
                      setReportTargetOverride({
                        name: senderHandle,
                        userId,
                        handle: senderHandle,
                      });
                      setReportOpen(true);
                    }}
                    onSend={(text) => send({ type: 'chat', text })}
                  />
                )}

                {activeTab === 'analysis' && analysis && state && (
                  <PostGameAnalysisSection
                    userColor={role === 'w' || role === 'b' ? role : null}
                    analysis={analysis}
                    selectedPly={activePly}
                    pgn={state.pgn}
                    opening={opening}
                    result={state.result}
                    whiteName={state.players.w?.handle || state.players.w?.name}
                    blackName={state.players.b?.handle || state.players.b?.name}
                    finalFen={replay.fens[replay.fens.length - 1]}
                    onSelectPly={(ply) => setViewPly(ply)}
                    onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                    onOpenFullAnalysis={
                      onOpenFullAnalysis && state.pgn
                        ? () =>
                            onOpenFullAnalysis({
                              id: state.gameId,
                              isCloudGame: true,
                              pgn: state.pgn,
                              initialFen: state.initialFen,
                              result: state.result,
                              userColor: role === 'w' || role === 'b' ? role : null,
                              whiteName: state.players.w?.handle || state.players.w?.name,
                              blackName: state.players.b?.handle || state.players.b?.name,
                              openingLabel: opening ? `${opening.eco} ${opening.name}` : undefined,
                              autoAnalyze: false,
                              initialAnalysis: analysis,
                            })
                        : undefined
                    }
                  />
                )}
              </>
            )}

            {state?.status === 'playing' && role !== 'spectator' && (
              <KeyboardMoveInput
                fen={state.fen}
                disabled={!(isViewingLive && state.turn === role) || Boolean(pendingMoveConfirm)}
                inputRef={moveInputRef}
                onPlayMove={(from, to, promotion) =>
                  queueOrSendMove(from, to, promotion, false)
                }
              />
            )}

            {isAdmin && state && (
              <RoomAdminBar
                state={state}
                myUserId={myUserId}
                hasModerationCallback={Boolean(onAdminModerateUser)}
                onSend={send}
                onModerateUser={handleAdminUserMod}
              />
            )}
          </div>
        </main>
      )}

      <ReportModal
        open={reportOpen}
        targetName={reportTargetOverride?.name || opponentInfo?.name || uiText("Oyuncu", "Player")}
        targetUserId={reportTargetOverride ? reportTargetOverride.userId : opponentInfo?.userId}
        targetHandle={reportTargetOverride ? reportTargetOverride.handle : opponentInfo?.handle}
        roomCode={session.roomCode}
        gameId={state?.gameId}
        pgn={state?.pgn}
        onClose={() => {
          setReportOpen(false);
          setReportTargetOverride(null);
        }}
        onSubmit={onSubmitReport}
      />
    </div>
  );
}
