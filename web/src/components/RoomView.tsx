import { roomInviteUrl } from '../utils/roomInvite';
import { uiText, isEnglish } from '../i18n/language.ts';
import { extendRoomReplay } from '../utils/liveReplay';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowUpDown,
  Ban,
  BarChart3,
  BookOpen,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Focus,
  Handshake,
  History,
  List,
  MessageSquare,
  MessageSquareOff,
  MoreHorizontal,
  PlusCircle,
  RotateCcw,
  Send,
  Settings,
  Shield,
  ShieldAlert,
  Trash2,
  Undo2,
  Users,
} from 'lucide-react';
import type { PromotionPiece, ReportCategory, UserRole } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import { getWorkerApiUrl, useChessRoom } from '../hooks/useChessRoom';
import { useOpening } from '../hooks/useOpening';
import { useI18n } from '../i18n';
import { saveGame, updateGameAccuracy } from '../storage/history';
import { BLINDFOLD_MODES, type BlindfoldMode, type UserSettings } from '../storage/settings';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import {
  buildAnalysisArrows,
  buildReplayPositions,
  copyToClipboard,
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
import { PlayerBar } from './PlayerBar';
import { PostGameAnalysisSection } from './PostGameAnalysisSection';
import type { ReviewContext } from './AnalysisSandboxView';
import { PromotionModal } from './PromotionModal';
import { ReportModal } from './ReportModal';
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
}: RoomViewProps) {
  const { t, lang } = useI18n();
  const { state, role, connected, error, fatalError, pingMs, send } = useChessRoom(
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
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTargetOverride, setReportTargetOverride] = useState<{
    name: string;
    userId?: string;
    handle?: string;
  } | null>(null);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'moves' | 'chat' | 'analysis'>('moves');
  const [unreadChat, setUnreadChat] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resignConfirm, setResignConfirm] = useState(false);
  const [abortCountdown, setAbortCountdown] = useState<number | null>(null);
  const [boardResetSignal, setBoardResetSignal] = useState(0);
  const [clockSyncKey, setClockSyncKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminMsgText, setAdminMsgText] = useState('');
  const [blindfoldOverride, setBlindfoldOverride] = useState<BlindfoldMode | undefined>(undefined);
  const [peeking, setPeeking] = useState(false);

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
    if (state?.status !== 'playing' || state.ply >= 2) {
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
  }, [state?.status, state?.ply, state?.serverNow, state?.turnStartedAt]);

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
      setViewPly(null);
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

  const handleBoardMove = useCallback(
    (from: string, to: string, isPremove: boolean) => {
      if (!state) return;

      if (isLegalPromotion(state.fen, from, to)) {
        if (isPremove && settings.autoQueenPremove) {
          send({ type: 'move', from, to, promotion: 'q' });
        } else {
          setPendingPromo({ from, to });
        }
        return;
      }

      const probe = new Chess(state.fen);
      try {
        probe.move({ from, to });
        send({ type: 'move', from, to });
      } catch {
        setBoardResetSignal((n) => n + 1);
      }
    },
    [state, settings.autoQueenPremove, send]
  );

  const confirmPromotion = (piece: PromotionPiece) => {
    if (!pendingPromo) return;
    send({
      type: 'move',
      from: pendingPromo.from,
      to: pendingPromo.to,
      promotion: piece,
    });
    setPendingPromo(null);
  };

  const cancelPromotion = () => {
    setPendingPromo(null);
    setBoardResetSignal((n) => n + 1);
  };

  const handleResignClick = () => {
    if ((state?.ply ?? 0) < 2) {
      send({ type: 'resign' });
      return;
    }
    if (settings.confirmResign && !resignConfirm) {
      setResignConfirm(true);
      window.setTimeout(() => setResignConfirm(false), 4000);
      return;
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
      {/* Üst bar */}
      <header className="relative z-20 flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey/95 backdrop-blur">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => onLeave()}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin shrink-0"
            aria-label={uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <span className="font-mono font-bold text-ana tracking-wider text-sm shrink-0">
            {session.roomCode}
          </span>
          {state?.chess960Index !== undefined && (
            <span className="px-1.5 py-0.5 rounded bg-safran/15 border border-safran/35 text-safran font-mono text-[10px] font-bold shrink-0">
              960 #{state.chess960Index}
              {state.initialFen?.split(' ')[2] === '-' && (lang === 'en' ? ' · No castling' : ' · Rok yok')}
            </span>
          )}
          {state?.timeControl.daysPerMove && state.timeControl.daysPerMove > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/35 text-ana font-mono text-[10px] font-bold shrink-0">
              {state.timeControl.daysPerMove}{uiText("g/hamle", "days/move")}
            </span>
          )}
          {!connected ? (
            <span className="text-[11px] text-tehlike truncate">{uiText("Bağlanıyor...", "Connecting…")}</span>
          ) : pingMs !== null ? (
            <span className="text-[10px] font-mono text-metin-soluk hidden sm:inline tabular">
              {pingMs}ms
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {state?.status === 'playing' && role !== 'spectator' && !analysis && (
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
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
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
          <ShareInviteActions
            roomCode={session.roomCode}
            timeControl={state?.timeControl}
            compact
            onNotice={showToast}
          />
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText("Tahtayı Çevir (F)", "Flip board (F)")}
          >
            <ArrowUpDown className="w-4 h-4 text-metin-soluk" />
          </button>

          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const url = roomInviteUrl(session.roomCode, true);
                if (!await copyToClipboard(url)) {
                  window.prompt(uiText('İzleyici bağlantısını kopyala', 'Copy spectator link'), url);
                } else {
                  showToast(uiText("İzleyici linki kopyalandı", "Spectator link copied"));
                }
              }}
              className="inline-flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
              title={uiText("İzleyici linkini kopyala", "Copy spectator link")}
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="font-mono text-[11px] tabular">{state?.spectatorCount ?? 0}</span>
            </button>
            {canReportOpponent && (
              <button
                onClick={() => setReportOpen(true)}
                className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:bg-tehlike/15 text-metin-soluk hover:text-tehlike"
                title={uiText("Oyuncuyu Şikayet Et", "Report player")}
              >
                <ShieldAlert className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onToggleZen}
              className={`p-1.5 rounded-lg border ${zen ? 'bg-safran border-safran text-safran-ustu' : 'bg-yuzey-2 border-cizgi hover:border-ana/50 text-metin-soluk'}`}
              title={uiText("Zen Modu (Z) — yalnızca tahta ve saatler", "Zen mode (Z) — board and clocks only")}
            >
              <Focus className="w-4 h-4" />
            </button>
            <button
              onClick={onOpenFriends}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              title={uiText("Arkadaşlar", "Friends")}
            >
              <Users className="w-4 h-4 text-metin-soluk" />
            </button>
            <button
              onClick={onOpenSettings}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              title={uiText("Ayarlar", "Settings")}
            >
              <Settings className="w-4 h-4 text-metin-soluk" />
            </button>
            <button
              onClick={onOpenHistory}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              title={uiText("Oyun Geçmişi", "Game history")}
            >
              <History className="w-4 h-4 text-ana" />
            </button>
          </div>

          <div className="relative sm:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={uiText("Diğer oda seçenekleri", "More room options")}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {mobileMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-yuzey border border-cizgi shadow-2xl p-1.5 space-y-0.5 text-xs z-30">
                {state?.status === 'playing' && role !== 'spectator' && !analysis && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      cycleBlindfold();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                  >
                    <span className="inline-flex items-center gap-2">
                      <EyeOff className="w-3.5 h-3.5 text-ana" /> {t('blindfold.label')}
                    </span>
                    <span className="text-[10px] font-semibold text-ana">
                      {(() => {
                        const meta = BLINDFOLD_MODES.find((m) => m.id === effectiveBlindfold);
                        return meta ? (lang === 'en' ? meta.labelEn : meta.labelTr) : '';
                      })()}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    setMobileMenuOpen(false);
                    const url = roomInviteUrl(session.roomCode, true);
                    if (await copyToClipboard(url)) showToast(uiText("İzleyici linki kopyalandı", "Spectator link copied"));
                    else window.prompt(uiText('İzleyici bağlantısını kopyala', 'Copy spectator link'), url);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                >
                  <span className="inline-flex items-center gap-2">
                    <Eye className="w-3.5 h-3.5 text-ana" /> {uiText("İzleyici Linki", "Spectator link")}
                  </span>
                  <span className="font-mono text-[11px] text-metin-soluk tabular">
                    {state?.spectatorCount ?? 0}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onToggleZen();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                >
                  <Focus className="w-3.5 h-3.5 text-safran" />
                  {zen ? uiText("Zen Modundan Çık", "Exit Zen mode") : uiText("Zen Modu", "Zen mode")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenFriends();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                >
                  <Users className="w-3.5 h-3.5 text-ana" /> {uiText("Arkadaşlar", "Friends")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                >
                  <History className="w-3.5 h-3.5 text-ana" /> {uiText("Geçmiş", "History")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                >
                  <Settings className="w-3.5 h-3.5 text-metin-soluk" /> {uiText("Ayarlar", "Settings")}
                </button>
                {canReportOpponent && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setReportOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-tehlike/15 text-tehlike font-medium"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" /> {uiText("Şikayet Et", "Report")}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {copiedNotice && (
        <div className="bg-ana text-ana-ustu text-center text-xs py-1 font-medium">
          {copiedNotice}
        </div>
      )}
      {error && (
        <div className="bg-tehlike text-tehlike-ustu text-center text-xs py-1 font-medium">{error}</div>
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
            controls={Boolean(analysis)}
            className="lg:sticky lg:top-3"
            statusBar={
              !(zen && abortCountdown === null && isViewingLive) ? (
                <div className="w-full space-y-1.5">
                  <div className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-yuzey border border-cizgi text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen className="w-3.5 h-3.5 text-ana shrink-0" />
                      <span className="truncate text-metin">
                        {state?.status === 'finished' && opening
                          ? `${opening.eco} — ${opening.name}`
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
                onAddFriend={() => handleQuickAddFriend(topPlayer?.handle)}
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
                playerColor={role === 'b' ? 'black' : 'white'}
                peeking={peeking}
                movableColor={movableColor}
                premoveEnabled={
                  isViewingLive && state?.status === 'playing' && role !== 'spectator'
                }
                lastMove={displayLastMove}
                arrows={arrows}
                resetSignal={boardResetSignal}
                onMove={handleBoardMove}
                onPremoveSet={() => soundEngine.play('premove')}
              />
            }
            overlay={
              pendingPromo && role !== 'spectator' ? (
                <PromotionModal
                  color={role}
                  onSelect={confirmPromotion}
                  onCancel={cancelPromotion}
                />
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
                onAddFriend={() => handleQuickAddFriend(bottomPlayer?.handle)}
                onLowTime={() => soundEngine.play('lowTime')}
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
              state.status === 'playing' && (
                <div className="p-3 rounded-xl bg-[var(--bilgi-yuzey)] border border-[var(--bilgi-cizgi)] flex items-center justify-between text-xs">
                  <span className="font-medium text-metin">{uiText("Rakip hamle geri almak istiyor.", "Your opponent requested a takeback.")}</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => send({ type: 'accept_takeback' })}
                      className="px-2.5 py-1 rounded-lg bg-bilgi hover:opacity-90 text-white font-semibold"
                    >
                      {uiText("Onayla", "Confirm")}
                    </button>
                    <button
                      onClick={() => send({ type: 'decline_takeback' })}
                      className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                    >
                      {uiText("Reddet", "Decline")}
                    </button>
                  </div>
                </div>
              )}

            {/* Oyun içi aksiyonlar (Tüm maçlarda açık) */}
            {state?.status === 'playing' && role !== 'spectator' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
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

                <button
                  onClick={() => send({ type: 'give_time', seconds: 15 })}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-yuzey border border-cizgi hover:bg-yuzey-2 text-xs font-medium text-metin"
                  title={uiText("Rakibe +15 saniye süre ekle", "Give your opponent 15 seconds")}
                >
                  <PlusCircle className="w-3.5 h-3.5 text-ana" /> +15s
                </button>

                <button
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
            )}

            {state?.status === 'playing' && role !== 'spectator' && (
              <KeyboardMoveInput
                fen={state.fen}
                disabled={!(isViewingLive && state.turn === role)}
                inputRef={moveInputRef}
                onPlayMove={(from, to, promotion) =>
                  send({ type: 'move', from, to, ...(promotion ? { promotion } : {}) })
                }
              />
            )}

            {/* GM / Admin Oda İçi Kontrol Çubuğu */}
            {isAdmin && state && (
              <div className="p-3 rounded-xl bg-yuzey border border-safran/45 space-y-2 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ana">
                    <Shield className="w-3.5 h-3.5" /> {uiText("GM Oda Yetkisi", "GM room controls")}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {state.status !== 'finished' && (
                      <>
                        <button
                          onClick={() => send({ type: 'admin_abort_room', reason: uiText("GM kararı", "GM decision") })}
                          className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                        >
                          {uiText("İptal Et", "Cancel")}
                        </button>
                        <button
                          onClick={() =>
                            send({ type: 'admin_force_result', result: '1-0', reason: uiText("Hükmen", "Forfeit") })
                          }
                          className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                        >
                          1-0
                        </button>
                        <button
                          onClick={() =>
                            send({ type: 'admin_force_result', result: '1/2-1/2', reason: uiText("Hükmen", "Forfeit") })
                          }
                          className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                        >
                          ½-½
                        </button>
                        <button
                          onClick={() =>
                            send({ type: 'admin_force_result', result: '0-1', reason: uiText("Hükmen", "Forfeit") })
                          }
                          className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                        >
                          0-1
                        </button>
                        <button
                          onClick={() =>
                            send({ type: 'admin_adjust_clock', side: 'w', deltaSeconds: 60 })
                          }
                          className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                          title={uiText("Beyaz saatine +60sn ekle", "Add 60 seconds to White’s clock")}
                        >
                          {uiText("+60s B", "+60s W")}
                        </button>
                        <button
                          onClick={() =>
                            send({ type: 'admin_adjust_clock', side: 'b', deltaSeconds: 60 })
                          }
                          className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                          title={uiText("Siyah saatine +60sn ekle", "Add 60 seconds to Black’s clock")}
                        >
                          {uiText("+60s S", "+60s B")}
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => send({ type: 'admin_clear_chat' })}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-tehlike/60 text-metin-soluk hover:text-tehlike transition-colors"
                      title={uiText("Oda sohbetini tamamen temizle", "Clear room chat")}
                    >
                      <Trash2 className="w-3 h-3" /> {uiText("Sohbeti Temizle", "Clear chat")}
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const t = adminMsgText.trim();
                    if (!t) return;
                    send({ type: 'admin_system_message', text: t });
                    setAdminMsgText('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    value={adminMsgText}
                    onChange={(e) => setAdminMsgText(e.target.value)}
                    placeholder={uiText("[GM] Oda içi duyuru yaz...", "[GM] Write a room announcement…")}
                    maxLength={240}
                    className="flex-1 px-2.5 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin focus:outline-none focus:border-ana"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana text-ana-ustu font-semibold"
                  >
                    <Send className="w-3 h-3" /> {uiText("Gönder", "Send")}
                  </button>
                </form>

                {onAdminModerateUser && (
                  <div className="flex flex-wrap gap-1.5">
                    {(['w', 'b'] as const).map((side) => {
                      const p = state.players[side];
                      if (!p?.userId || p.userId === myUserId) return null;
                      return (
                        <div
                          key={side}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi"
                        >
                          <span className="text-metin-soluk font-medium truncate max-w-[100px]">
                            {side === 'w' ? uiText("B:", "W:") : uiText("S:", "B:")} {p.name}
                          </span>
                          <button
                            onClick={() => handleAdminUserMod(p.userId!, 'mute')}
                            className="p-1 rounded hover:bg-safran/25 text-metin-soluk hover:text-metin"
                            title={uiText("1 saat sustur", "Mute for one hour")}
                          >
                            <MessageSquareOff className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleAdminUserMod(p.userId!, 'ban')}
                            className="p-1 rounded hover:bg-tehlike/20 text-tehlike"
                            title={uiText("Hesabı banla", "Ban account")}
                          >
                            <Ban className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Oyun bitti kartı */}
            {state?.status === 'finished' && (
              <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-ana">{uiText("Oyun Bitti (", "Game over (")}{state.result})</span>
                  <span className="text-xs px-2 py-0.5 rounded-lg bg-yuzey-2 text-metin-soluk">
                    {terminationLabel}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    disabled={Boolean(analyzing) || totalPlies === 0}
                    onClick={runAnalysis}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-50 text-xs font-semibold text-ana-ustu"
                  >
                    <BarChart3 className="w-4 h-4" />
                    {analyzing
                      ? (isEnglish() ? `Analysis (${analyzing.cur}/${analyzing.total})` : `Analiz (${analyzing.cur}/${analyzing.total})`)
                      : analysis
                        ? uiText("Yeniden Analiz", "Analyze again")
                        : uiText("Stockfish Analiz", "Stockfish analysis")}
                  </button>

                  {role !== 'spectator' && (
                    <button
                      onClick={() => send({ type: 'rematch' })}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-safran hover:opacity-95 text-xs font-semibold text-safran-ustu"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {state.rematchOfferedBy && state.rematchOfferedBy !== role
                        ? uiText("Rematch Kabul Et", "Accept rematch")
                        : state.rematchOfferedBy === role
                          ? uiText("Rakip Bekleniyor...", "Waiting for opponent…")
                          : 'Rematch'}
                    </button>
                  )}
                </div>

                {onOpenFullAnalysis && state.pgn && (
                  <button
                    type="button"
                    onClick={() =>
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
                        autoAnalyze: !analysis,
                      })
                    }
                    className="w-full min-h-10 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
                  >
                    {lang === 'en' ? 'Open in Analysis Studio (Maia + Stockfish)' : 'Maia + Stockfish Stüdyosunda incele'}
                  </button>
                )}

                {analysisError && <p className="text-xs text-tehlike">{analysisError}</p>}
              </div>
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
                            })
                        : undefined
                    }
                  />
                )}
              </>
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
