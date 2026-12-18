import { uiText } from '../i18n/language.ts';
import { TitleBadge } from './TitleBadge';
import { PLAYER_TITLES } from '../../../shared/protocol';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  Clock,
  ExternalLink,
  Flag,
  Handshake,
  History,
  KeyRound,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Swords,
  Undo2,
  X,
} from 'lucide-react';
import type {
  Color,
  LichessClaimResult,
  PlayerTitle,
  PromotionPiece,
  UserProfile,
} from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { useI18n } from '../i18n';
import {
  connectWithPersonalToken,
  disconnectLichessSession,
  LICHESS_HOST,
  LICHESS_CLEARED,
  LICHESS_PERSONAL_TOKEN_URL,
  loadLichessSession,
  startLichessOAuth,
  type LichessSession,
} from '../lichess/auth';
import {
  abortLichessGame,
  acceptLichessChallenge,
  cancelLichessChallenge,
  challengeLichessAi,
  challengeLichessUser,
  claimLichessVictory,
  createLichessSeek,
  declineLichessChallenge,
  fetchNowPlaying,
  fetchRecentLichessGames,
  LichessApiError,
  resignLichessGame,
  respondLichessDraw,
  respondLichessTakeback,
  sendLichessChat,
  sendLichessMove,
  streamLichessEvents,
  streamLichessGame,
  type LichessChallengeInfo,
  type LichessChatLine,
  type LichessGameFull,
  type LichessGameState,
  type LichessNowPlaying,
  type LichessRecentGame,
} from '../lichess/boardApi';
import {
  buildLichessAnalysisPgn,
  formatLichessStatus,
  isLichessGameOver,
  replayLichessMoves,
  resolveEffectiveLichessMoves,
  tryApplyLichessUciMove,
  type OptimisticLichessMove,
} from '../lichess/replay';
import type { UserSettings } from '../storage/settings';
import { isLegalPromotion } from '../utils/chessHelpers';
import { showLocalNotificationIfHidden } from '../utils/notifications';
import { scrollContainerToBottom } from '../utils/scrollContainer';
import type { ReviewContext } from './AnalysisSandboxView';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { InlineMoveStrip } from './InlineMoveStrip';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { StudioMenuIcon } from './MenuIcons';
import { MoveList } from './MoveList';
import { PlayerBar } from './PlayerBar';
import { PromotionModal } from './PromotionModal';

export interface LichessPlayViewProps {
  settings: UserSettings;
  oauthConnecting?: boolean;
  sessionVersion?: number;
  initialNotice?: string | null;
  onClearInitialNotice?: () => void;
  onActiveGameChange?: (active: boolean) => void;
  cloudProfile?: UserProfile | null;
  onLinkLichess?: (
    lichessAccessToken: string
  ) => Promise<{ ok: boolean; profile?: UserProfile; error?: string }>;
  onUnlinkLichess?: () => Promise<{ ok: boolean; profile?: UserProfile; error?: string }>;
  onRegisterLichessSession?: (
    gameId: string
  ) => Promise<{ ok: boolean; gameId?: string; retryable?: boolean; error?: string }>;
  onClaimLichessGame?: (gameId: string) => Promise<LichessClaimResult>;
  onBack: () => void;
  onOpenSettings: () => void;
  onAnalyzeGame: (ctx: ReviewContext) => void;
}

const KNOWN_TITLES = new Set<string>(PLAYER_TITLES);
function toKnownTitle(title?: string): PlayerTitle | undefined {
  return title && KNOWN_TITLES.has(title) ? (title as PlayerTitle) : undefined;
}

const POOL_PRESETS: Array<{
  key: string;
  label: string;
  labelEn: string;
  speed: 'Rapid' | 'Klasik' | 'Günlük';
  speedEn: 'Rapid' | 'Classical' | 'Daily';
  time?: number;
  increment?: number;
  days?: 1 | 2 | 3;
}> = [
  { key: '10+0', label: '10 + 0', labelEn: '10 + 0', speed: 'Rapid', speedEn: 'Rapid', time: 10, increment: 0 },
  { key: '10+5', label: '10 + 5', labelEn: '10 + 5', speed: 'Rapid', speedEn: 'Rapid', time: 10, increment: 5 },
  { key: '15+10', label: '15 + 10', labelEn: '15 + 10', speed: 'Rapid', speedEn: 'Rapid', time: 15, increment: 10 },
  { key: '30+0', label: '30 + 0', labelEn: '30 + 0', speed: 'Klasik', speedEn: 'Classical', time: 30, increment: 0 },
  { key: '30+20', label: '30 + 20', labelEn: '30 + 20', speed: 'Klasik', speedEn: 'Classical', time: 30, increment: 20 },
  { key: '1d', label: '1 Gün', labelEn: '1 Day', speed: 'Günlük', speedEn: 'Daily', days: 1 },
  { key: '2d', label: '2 Gün', labelEn: '2 Days', speed: 'Günlük', speedEn: 'Daily', days: 2 },
  { key: '3d', label: '3 Gün', labelEn: '3 Days', speed: 'Günlük', speedEn: 'Daily', days: 3 },
];

const CHALLENGE_PRESETS: Array<{
  key: string;
  label: string;
  labelEn: string;
  clockLimitSec?: number;
  clockIncrementSec?: number;
  days?: number;
}> = [
  { key: '3+2', label: '3 + 2', labelEn: '3 + 2', clockLimitSec: 180, clockIncrementSec: 2 },
  { key: '5+0', label: '5 + 0', labelEn: '5 + 0', clockLimitSec: 300, clockIncrementSec: 0 },
  { key: '5+3', label: '5 + 3', labelEn: '5 + 3', clockLimitSec: 300, clockIncrementSec: 3 },
  { key: '10+0', label: '10 + 0', labelEn: '10 + 0', clockLimitSec: 600, clockIncrementSec: 0 },
  { key: '15+10', label: '15 + 10', labelEn: '15 + 10', clockLimitSec: 900, clockIncrementSec: 10 },
  { key: '1d', get label() { return uiText("1 Gün", "1 day"); }, labelEn: '1 Day', days: 1 },
];

const AI_PRESETS: Array<{
  key: string;
  label: string;
  clockLimitSec?: number;
  clockIncrementSec?: number;
}> = [
  { key: '3+2', label: '3 + 2', clockLimitSec: 180, clockIncrementSec: 2 },
  { key: '5+0', label: '5 + 0', clockLimitSec: 300, clockIncrementSec: 0 },
  { key: '10+0', label: '10 + 0', clockLimitSec: 600, clockIncrementSec: 0 },
  { key: '15+10', label: '15 + 10', clockLimitSec: 900, clockIncrementSec: 10 },
  { key: 'unlimited', label: '∞', clockLimitSec: undefined, clockIncrementSec: undefined },
];

function formatChallengeTime(tc: LichessChallengeInfo['timeControl'], unlimitedLabel: string): string {
  if (tc.type === 'correspondence' && tc.daysPerTurn) return `${tc.daysPerTurn}g`;
  if (tc.type === 'clock' && typeof tc.limit === 'number') {
    const mins = Math.round(tc.limit / 60);
    return `${mins}+${tc.increment ?? 0}`;
  }
  return unlimitedLabel;
}

export function LichessPlayView({
  settings,
  oauthConnecting = false,
  sessionVersion = 0,
  initialNotice = null,
  onClearInitialNotice,
  onActiveGameChange,
  cloudProfile = null,
  onLinkLichess,
  onUnlinkLichess,
  onRegisterLichessSession,
  onClaimLichessGame,
  onBack,
  onOpenSettings,
  onAnalyzeGame,
}: LichessPlayViewProps) {
  const { t, lang } = useI18n();

  const [session, setSession] = useState<LichessSession | null>(() => loadLichessSession());
  const [errorMsg, setErrorMsg] = useState<string | null>(initialNotice);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [linkStatus, setLinkStatus] = useState<
    'idle' | 'linking' | 'linked' | 'mismatch' | 'error'
  >('idle');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [claimStatus, setClaimStatus] = useState<
    | null
    | { state: 'pending' }
    | { state: 'applied'; ratingBefore: number; ratingAfter: number; ratingDelta: number }
    | { state: 'skipped'; reason: string }
    | { state: 'error'; message: string }
  >(null);

  // Token login form
  const [patInput, setPatInput] = useState('');
  const [patLoading, setPatLoading] = useState(false);

  // Connected lobby state
  const [streamConnected, setStreamConnected] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<LichessNowPlaying[]>([]);
  const [incomingChallenges, setIncomingChallenges] = useState<LichessChallengeInfo[]>([]);
  const [outgoingChallenges, setOutgoingChallenges] = useState<LichessChallengeInfo[]>([]);
  const [recentGames, setRecentGames] = useState<LichessRecentGame[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  // Seek pool form
  const [seekPresetKey, setSeekPresetKey] = useState<string>('10+0');
  const [seekRated, setSeekRated] = useState(true);
  const [seekColor, setSeekColor] = useState<'random' | 'white' | 'black'>('random');
  const [seeking, setSeeking] = useState(false);
  const seekAbortRef = useRef<AbortController | null>(null);

  // Direct challenge / AI form
  const [sideTab, setSideTab] = useState<'challenge' | 'ai'>('challenge');
  const [targetUser, setTargetUser] = useState('');
  const [challengePresetKey, setChallengePresetKey] = useState('5+3');
  const [challengeRated, setChallengeRated] = useState(false);
  const [challengeColor, setChallengeColor] = useState<'random' | 'white' | 'black'>('random');
  const [sendingChallenge, setSendingChallenge] = useState(false);

  const [aiLevel, setAiLevel] = useState(2);
  const [aiPresetKey, setAiPresetKey] = useState('10+0');
  const [aiColor, setAiColor] = useState<'random' | 'white' | 'black'>('random');
  const [startingAi, setStartingAi] = useState(false);

  // Active game board state
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [gameFull, setGameFull] = useState<LichessGameFull | null>(null);
  const [gameState, setGameState] = useState<LichessGameState | null>(null);
  const [clockSyncKey, setClockSyncKey] = useState(0);
  const [chatLines, setChatLines] = useState<LichessChatLine[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [goneRemainingSec, setGoneRemainingSec] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [viewPly, setViewPly] = useState<number | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);
  const [resignConfirm, setResignConfirm] = useState(false);
  const [pendingOptimistic, setPendingOptimistic] = useState<OptimisticLichessMove | null>(null);
  const [gameStreamConnected, setGameStreamConnected] = useState(false);

  const moveInputRef = useRef<HTMLInputElement | null>(null);
  const chatListRef = useRef<HTMLDivElement | null>(null);
  const prevPliesRef = useRef(0);
  const prevStatusRef = useRef<string | null>(null);
  const latestGameStatusRef = useRef<string | null>(null);
  const goneDeadlineRef = useRef<number | null>(null);
  const knownOngoingIdsRef = useRef<Set<string>>(new Set());
  const expectingNewGameRef = useRef(false);
  const serverPlyRef = useRef(0);
  const pendingOptimisticRef = useRef<OptimisticLichessMove | null>(null);
  pendingOptimisticRef.current = pendingOptimistic;
  const lobbyRequest = useRef<AbortController | null>(null);
  const activeGameRef = useRef(activeGameId);
  activeGameRef.current = activeGameId;
  const registeredSessionsRef = useRef(new Set<string>());
  const sessionPromisesRef = useRef<Map<string, Promise<boolean>>>(new Map());
  const claimedGamesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setClaimStatus(null);
    if (!activeGameId) claimedGamesRef.current.clear();
  }, [activeGameId, cloudProfile?.userId, cloudProfile?.lichessLinkedAt]);

  useEffect(() => {
    onActiveGameChange?.(Boolean(activeGameId));
    return () => onActiveGameChange?.(false);
  }, [activeGameId, onActiveGameChange]);

  useEffect(() => {
    setSession(loadLichessSession());
    const clear = () => {
      lobbyRequest.current?.abort();
      seekAbortRef.current?.abort();
      expectingNewGameRef.current = false;
      registeredSessionsRef.current.clear();
      sessionPromisesRef.current.clear();
      claimedGamesRef.current.clear();
      knownOngoingIdsRef.current.clear();
      setSession(null);
      setActiveGameId(null);
      setPendingOptimistic(null);
      setSeeking(false);
      setNowPlaying([]);
      setIncomingChallenges([]);
      setOutgoingChallenges([]);
      setRecentGames([]);
      setPatInput('');
    };
    window.addEventListener(LICHESS_CLEARED, clear);
    return () => window.removeEventListener(LICHESS_CLEARED, clear);
  }, [sessionVersion]);

  useEffect(() => {
    if (initialNotice) {
      setErrorMsg(initialNotice);
      onClearInitialNotice?.();
    }
  }, [initialNotice, onClearInitialNotice]);

  const handleUnauthorized = useCallback(async () => {
    await disconnectLichessSession(null);
    setErrorMsg(t('lichess.sessionExpired'));
  }, [t]);

  const loadLobbyData = useCallback(
    async (tok: string, username: string) => {
      if (lobbyRequest.current && !lobbyRequest.current.signal.aborted) return;
      const controller = new AbortController();
      lobbyRequest.current = controller;
      const { signal } = controller;
      setLoadingRecent(true);
      try {
        const playing = await fetchNowPlaying(tok, signal);
        if (signal.aborted) return;
        knownOngoingIdsRef.current = new Set(playing.map(g => g.gameId));
        setNowPlaying(playing);
        const recent = await fetchRecentLichessGames(tok, username, 10, signal);
        if (signal.aborted) return;
        setRecentGames(recent);
      } catch (err) {
        if (signal.aborted) return;
        if (err instanceof LichessApiError && err.status === 401) await handleUnauthorized();
        else setErrorMsg(err instanceof Error ? err.message : uiText("Lichess bağlantı hatası", "Lichess connection failed"));
      } finally {
        if (lobbyRequest.current === controller) {
          lobbyRequest.current = null;
          setLoadingRecent(false);
        }
      }
    },
    [handleUnauthorized]
  );

  // Permanent /api/stream/event listener while logged in
  useEffect(() => {
    if (!session) return;
    let disposed = false;
    let attempt = 0;
    let retryTimer: number | undefined;
    let currentController: AbortController | null = null;

    let refreshTimer: number | undefined;
    const refresh = (delay: number) => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (!disposed) void loadLobbyData(session.accessToken, session.account.username);
      }, delay);
    };
    refresh(150);

    const connectStream = async () => {
      if (disposed) return;
      const controller = new AbortController();
      currentController = controller;
      let streamOpenedAt = Date.now();
      let retryAfter = 0;
      let stop = false;
      try {
        await streamLichessEvents(
          session.accessToken,
          (ev) => {
            if (disposed) return;
            if (Date.now() - streamOpenedAt > 10000) attempt = 0;
            if (ev.type === 'gameStart') {
              const gid = (ev.game.gameId || ev.game.id)?.slice(0, 8);
              if (!gid || !/^[a-zA-Z0-9]{8}$/.test(gid)) return;
              setOutgoingChallenges(prev => prev.filter(c => c.id !== gid));
              setIncomingChallenges(prev => prev.filter(c => c.id !== gid));
              if (knownOngoingIdsRef.current.has(gid) && !expectingNewGameRef.current) return;
              refresh(300);
              const shouldAutoEnter =
                expectingNewGameRef.current ||
                (Date.now() - streamOpenedAt > 2500 && !knownOngoingIdsRef.current.has(gid));
              knownOngoingIdsRef.current.add(gid);

              if (shouldAutoEnter && !activeGameRef.current) {
                seekAbortRef.current?.abort();
                seekAbortRef.current = null;
                setSeeking(false);
                expectingNewGameRef.current = false;
                setActiveGameId(gid);
                soundEngine.play('gameStart');
              }
            } else if (ev.type === 'gameFinish') {
              const gid = (ev.game.gameId || ev.game.id)?.slice(0, 8);
              if (!gid || !/^[a-zA-Z0-9]{8}$/.test(gid)) return;
              knownOngoingIdsRef.current.delete(gid);
              refresh(600);
            } else if (ev.type === 'challenge') {
              const ch = ev.challenge;
              if (!ch?.challenger?.id) return;
              const isMine =
                ch.challenger.id.toLowerCase() === session.account.id.toLowerCase();
              if (isMine) {
                setOutgoingChallenges((prev) => [ch, ...prev.filter((x) => x.id !== ch.id)]);
              } else {
                setIncomingChallenges((prev) => [ch, ...prev.filter((x) => x.id !== ch.id)]);
                soundEngine.play('notify');
              }
            } else if (ev.type === 'challengeCanceled' || ev.type === 'challengeDeclined') {
              setIncomingChallenges((prev) => prev.filter((x) => x.id !== ev.challenge.id));
              setOutgoingChallenges((prev) => prev.filter((x) => x.id !== ev.challenge.id));
            }
          },
          controller.signal,
          () => {
            if (disposed) return;
            streamOpenedAt = Date.now();
            setStreamConnected(true);
            setIncomingChallenges([]);
            setOutgoingChallenges([]);
          }
        );
      } catch (err) {
        if (disposed || controller.signal.aborted) return;
        if (err instanceof LichessApiError) {
          retryAfter = err.retryAfterMs;
          stop = err.status === 401 || err.status === 403;
          if (err.status === 401) await handleUnauthorized();
          else if (stop || retryAfter) setErrorMsg(err.message);
        }
      } finally {
        if (!disposed) setStreamConnected(false);
        if (!disposed && !stop) {
          const delay = Math.max(retryAfter, Math.min(30000, 2000 * 2 ** attempt));
          attempt += 1;
          retryTimer = window.setTimeout(connectStream, delay);
        }
      }
    };

    connectStream();

    return () => {
      disposed = true;
      window.clearTimeout(refreshTimer);
      lobbyRequest.current?.abort();
      setStreamConnected(false);
      if (retryTimer) window.clearTimeout(retryTimer);
      currentController?.abort();
    };
  }, [session?.accessToken, session?.account.id, session?.account.username, loadLobbyData, handleUnauthorized]);

  // Cancel seek if leaving component
  useEffect(() => {
    return () => {
      seekAbortRef.current?.abort();
      seekAbortRef.current = null;
    };
  }, []);

  // Stream active game NDJSON with automatic reconnect while game is active
  useEffect(() => {
    if (!session || !activeGameId) {
      setGameFull(null);
      setGameState(null);
      setChatLines([]);
      setViewPly(null);
      setPendingPromo(null);
      setResignConfirm(false);
      setPendingOptimistic(null);
      setGameStreamConnected(false);
      setGoneRemainingSec(null);
      goneDeadlineRef.current = null;
      prevPliesRef.current = 0;
      prevStatusRef.current = null;
      latestGameStatusRef.current = null;
      return;
    }

    let disposed = false;
    let ended = false;
    let attempt = 0;
    let retryTimer: number | undefined;
    let currentController: AbortController | null = null;

    setGameFull(null);
    setGameState(null);
    setChatLines([]);
    setViewPly(null);
    setPendingPromo(null);
    setResignConfirm(false);
    setPendingOptimistic(null);
    setGameStreamConnected(false);
    setGoneRemainingSec(null);
    goneDeadlineRef.current = null;
    prevPliesRef.current = 0;
    prevStatusRef.current = null;
    latestGameStatusRef.current = null;

    const connectGameStream = async () => {
      if (disposed || ended) return;
      const controller = new AbortController();
      currentController = controller;
      let retryAfter = 0;
      try {
        await streamLichessGame(
          session.accessToken,
          activeGameId,
          (ev) => {
            if (disposed) return;
            attempt = 0;
            if (ev.type === 'gameFull') {
              if (ev.id !== activeGameId) return;
              setGameStreamConnected(true);
              setPendingOptimistic(null);
              setGameFull(ev);
              setGameState(ev.state);
              setClockSyncKey((k) => k + 1);
              latestGameStatusRef.current = ev.state.status;
              if (isLichessGameOver(ev.state.status)) ended = true;
              prevPliesRef.current = (ev.state.moves || '').trim().split(/\s+/).filter(Boolean).length;
              prevStatusRef.current = ev.state.status;
            } else if (ev.type === 'gameState') {
              setGameState(ev);
              setClockSyncKey((k) => k + 1);
              latestGameStatusRef.current = ev.status;
              if (isLichessGameOver(ev.status)) ended = true;
            } else if (ev.type === 'chatLine') {
              if (ev.room === 'player') {
                setChatLines((prev) => [...prev.slice(-80), ev]);
              }
            } else if (ev.type === 'opponentGone') {
              if (ev.gone) {
                const sec = Math.max(0, ev.claimWinInSeconds ?? 0);
                goneDeadlineRef.current = Date.now() + sec * 1000;
                setGoneRemainingSec(sec);
              } else {
                goneDeadlineRef.current = null;
                setGoneRemainingSec(null);
              }
            }
          },
          controller.signal
        );
      } catch (err) {
        if (disposed || controller.signal.aborted) return;
        if (err instanceof LichessApiError) {
          retryAfter = err.retryAfterMs;
          ended = [400, 401, 403, 404].includes(err.status);
          if (err.status === 401) await handleUnauthorized();
          else if (ended || retryAfter) setErrorMsg(err.message);
        }
      } finally {
        if (!disposed) {
          setGameStreamConnected(false);
          if (!ended && !isLichessGameOver(latestGameStatusRef.current ?? undefined)) {
            const delay = Math.max(retryAfter, Math.min(30000, 1500 * 2 ** attempt));
            attempt += 1;
            retryTimer = window.setTimeout(connectGameStream, delay);
          }
        }
      }
    };

    connectGameStream();

    return () => {
      disposed = true;
      setGameStreamConnected(false);
      if (retryTimer) window.clearTimeout(retryTimer);
      currentController?.abort();
    };
  }, [session?.accessToken, activeGameId, handleUnauthorized]);

  // Countdown tick for claimWinInSeconds
  useEffect(() => {
    if (goneRemainingSec === null || goneRemainingSec <= 0) return;
    const id = window.setInterval(() => {
      if (!goneDeadlineRef.current) return;
      const rem = Math.max(0, Math.ceil((goneDeadlineRef.current - Date.now()) / 1000));
      setGoneRemainingSec(rem);
    }, 500);
    return () => window.clearInterval(id);
  }, [goneRemainingSec]);

  const lastServerReplay = useRef<ReturnType<typeof replayLichessMoves>>();
  const serverReplay = useMemo(() => {
    return replayLichessMoves(gameFull?.initialFen, gameState?.moves || '', lastServerReplay.current);
  }, [gameFull?.initialFen, gameState?.moves]);

  useEffect(() => { lastServerReplay.current = serverReplay; }, [serverReplay]);
  serverPlyRef.current = serverReplay.sanMoves.length;

  useEffect(() => {
    if (!pendingOptimistic) return;
    if (
      serverReplay.sanMoves.length !== pendingOptimistic.basePly ||
      isLichessGameOver(gameState?.status)
    ) {
      setPendingOptimistic(null);
    }
  }, [pendingOptimistic, serverReplay.sanMoves.length, gameState?.status]);

  const effectiveMoves = useMemo(
    () =>
      resolveEffectiveLichessMoves(
        gameState?.moves || '',
        serverReplay.sanMoves.length,
        gameState?.status,
        pendingOptimistic
      ),
    [gameState?.moves, serverReplay.sanMoves.length, gameState?.status, pendingOptimistic]
  );

  const replay = useMemo(() => {
    if (effectiveMoves === (gameState?.moves || '').trim()) return serverReplay;
    return replayLichessMoves(gameFull?.initialFen, effectiveMoves, serverReplay);
  }, [gameFull?.initialFen, effectiveMoves, gameState?.moves, serverReplay]);

  const myColor: Color = useMemo(() => {
    if (!gameFull || !session) return 'w';
    const myId = session.account.id.toLowerCase();
    const whiteId = (gameFull.white.id || gameFull.white.name || '').toLowerCase();
    const blackId = (gameFull.black.id || gameFull.black.name || '').toLowerCase();
    if (blackId === myId) return 'b';
    if (whiteId === myId) return 'w';
    return 'w';
  }, [gameFull, session]);

  useEffect(() => {
    if (chatLines.length > 0) {
      scrollContainerToBottom(chatListRef.current);
    }
  }, [chatLines.length]);

  // Move / end-of-game audio cues & hidden-tab turn notification
  useEffect(() => {
    if (!gameFull || !gameState) return;
    const totalPlies = replay.sanMoves.length;
    const nowOver = isLichessGameOver(gameState.status);
    if (totalPlies > prevPliesRef.current) {
      const lastSan = replay.sanMoves[totalPlies - 1];
      if (lastSan) {
        soundEngine.playForMove({ san: lastSan }, replay.inCheck);
        if (!nowOver && replay.turn === myColor) {
          showLocalNotificationIfHidden(
            'CloudChess • Lichess',
            `${t('lichess.yourTurn')} (${lastSan})`,
            `lichess-turn-${gameFull.id}`
          );
        }
      }
    }
    prevPliesRef.current = totalPlies;

    const wasOver = isLichessGameOver(prevStatusRef.current ?? undefined);
    if (!wasOver && nowOver) {
      const mySideStr = myColor === 'w' ? 'white' : 'black';
      if (gameState.winner === mySideStr) soundEngine.play('victory');
      else if (gameState.winner) soundEngine.play('defeat');
      else if (gameState.status === 'draw' || gameState.status === 'stalemate') soundEngine.play('draw');
      else soundEngine.play('gameEnd');
    }
    prevStatusRef.current = gameState.status;
  }, [gameFull, gameState, replay.sanMoves, replay.inCheck, replay.turn, myColor, t]);

  const formatClaimSkipReason = useCallback(
    (reason?: string): string => {
      switch (reason) {
        case 'casual':
          return t('lichess.eloSkipCasual');
        case 'ai_game':
          return t('lichess.eloSkipAi');
        case 'non_standard':
          return t('lichess.eloSkipNonStandard');
        case 'custom_fen':
          return t('lichess.eloSkipCustomFen');
        case 'ineligible_speed':
          return t('lichess.eloSkipSpeed');
        case 'too_short':
          return t('lichess.eloSkipShort');
        case 'not_finished':
          return t('lichess.eloSkipNotFinished');
        case 'opponent_daily_cap':
          return t('lichess.eloSkipOppCap');
        case 'daily_cap':
          return t('lichess.eloSkipDailyCap');
        case 'not_session':
          return t('lichess.eloNotSession');
        default:
          return t('lichess.eloSkipDefault');
      }
    },
    [t]
  );

  // Account verification is an explicit choice, including after unlink or a user switch.
  useEffect(() => {
    setLinkError(null);
    const lid = session?.account.id.toLowerCase();
    if (!lid || !cloudProfile?.lichessId) setLinkStatus('idle');
    else setLinkStatus(cloudProfile.lichessId === lid ? 'linked' : 'mismatch');
  }, [session?.account.id, cloudProfile?.userId, cloudProfile?.lichessId]);

  const handleLinkToCloudChess = useCallback(async () => {
    if (!session || !cloudProfile || !onLinkLichess) return;
    setLinkStatus('linking');
    setLinkError(null);
    const res = await onLinkLichess(session.accessToken);
    if (res.ok) {
      setLinkStatus('linked');
      setLinkError(null);
    } else {
      setLinkStatus('error');
      setLinkError(res.error || uiText("Lichess hesabı eşlenemedi.", "Could not link Lichess account."));
    }
  }, [session, cloudProfile, onLinkLichess]);

  const handleUnlinkCloudChess = useCallback(async () => {
    if (!session || !cloudProfile || !onUnlinkLichess) return;
    setLinkError(null);
    const res = await onUnlinkLichess();
    if (res.ok) {
      setLinkStatus('idle');
    } else {
      setLinkStatus('error');
      setLinkError(res.error || uiText("Bağlantı kaldırılamadı.", "Could not unlink account."));
    }
  }, [session, cloudProfile, onUnlinkLichess]);

  // Register live CloudChess-played Lichess session so post-game claim is eligible
  useEffect(() => {
    if (!gameFull || activeGameId !== gameFull.id || !session || !cloudProfile || !onRegisterLichessSession) return;
    const liId = session.account.id.toLowerCase();
    if (cloudProfile.lichessId !== liId) return;
    if (isLichessGameOver(gameFull.state.status)) return;
    if (!gameFull.rated || gameFull.variant.key !== 'standard') return;
    if (gameFull.white.aiLevel != null || gameFull.black.aiLevel != null) return;
    if (gameFull.speed === 'ultraBullet') return;
    const initFen = gameFull.initialFen?.trim() || '';
    if (
      initFen &&
      initFen !== 'startpos' &&
      initFen !== 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    ) {
      return;
    }

    const gid = gameFull.id.slice(0, 8);
    const key = [cloudProfile.userId, liId, cloudProfile.lichessLinkedAt, gid].join(':');
    if (registeredSessionsRef.current?.has(key) || sessionPromisesRef.current.has(key)) {
      return;
    }

    const register = async () => {
      let res = await onRegisterLichessSession(gid);
      if (res.retryable) {
        await new Promise(resolve => window.setTimeout(resolve, 2000));
        if (activeGameRef.current !== gid || isLichessGameOver(latestGameStatusRef.current ?? undefined)) return false;
        res = await onRegisterLichessSession(gid);
      }
      return res.ok;
    };
    const p = register()
      .then(ok => { if (ok) registeredSessionsRef.current.add(key); return ok; })
      .catch(() => false);
    sessionPromisesRef.current.set(key, p);
    void p.finally(() => sessionPromisesRef.current.delete(key));
  }, [gameFull, activeGameId, session?.account.id, cloudProfile?.userId, cloudProfile?.lichessId, cloudProfile?.lichessLinkedAt, onRegisterLichessSession]);

  // Claim CloudChess ELO automatically once a live Lichess game finishes
  useEffect(() => {
    if (!gameFull || !gameState || !isLichessGameOver(gameState.status)) return;
    if (!session || !cloudProfile || !onClaimLichessGame) return;
    const liId = session.account.id.toLowerCase();
    if (cloudProfile.lichessId !== liId) return;

    const gid = gameFull.id.slice(0, 8);
    const key = [cloudProfile.userId, liId, cloudProfile.lichessLinkedAt, gid].join(':');
    if (claimedGamesRef.current.has(key)) return;

    if (!gameFull.rated) {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('casual') });
      return;
    }
    if (gameFull.white.aiLevel != null || gameFull.black.aiLevel != null) {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('ai_game') });
      return;
    }
    if (gameFull.variant.key !== 'standard') {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('non_standard') });
      return;
    }
    const initFen = gameFull.initialFen?.trim() || '';
    if (
      initFen &&
      initFen !== 'startpos' &&
      initFen !== 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    ) {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('custom_fen') });
      return;
    }
    if (gameFull.speed === 'ultraBullet') {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('ineligible_speed') });
      return;
    }
    if (serverReplay.sanMoves.length < 4) {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('too_short') });
      return;
    }
    if (gameState.status === 'aborted' || gameState.status === 'noStart') {
      claimedGamesRef.current.add(key);
      setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason('not_finished') });
      return;
    }

    let cancelled = false;
    let finished = false;
    claimedGamesRef.current.add(key);

    const run = async () => {
      setClaimStatus({ state: 'pending' });
      await sessionPromisesRef.current.get(key);
      if (cancelled) return;
      // The Worker owns the registration, including after a tab reload.
      let res = await onClaimLichessGame(gid);
      for (const delay of [1800, 4000]) {
        if (res.skippedReason !== 'not_finished' && !res.retryable) break;
        await new Promise(resolve => window.setTimeout(resolve, delay));
        if (cancelled) return;
        res = await onClaimLichessGame(gid);
      }
      if (cancelled) return;
      finished = true;
      if (
        res.ok &&
        (res.applied || (res.alreadyClaimed && res.ratingAfter !== undefined))
      ) {
        setClaimStatus({
          state: 'applied',
          ratingBefore: res.ratingBefore ?? cloudProfile.rating.rating,
          ratingAfter: res.ratingAfter ?? cloudProfile.rating.rating,
          ratingDelta: res.ratingDelta ?? 0,
        });
      } else if (res.ok && !res.applied) {
        setClaimStatus({ state: 'skipped', reason: formatClaimSkipReason(res.skippedReason) });
      } else {
        setClaimStatus({ state: 'error', message: res.error || t('lichess.eloSkipDefault') });
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (!finished) {
        claimedGamesRef.current.delete(key);
      }
    };
  }, [
    gameFull,
    gameState,
    serverReplay.sanMoves.length,
    session?.account.id,
    cloudProfile?.userId,
    cloudProfile?.lichessId,
    cloudProfile?.lichessLinkedAt,
    onClaimLichessGame,
    formatClaimSkipReason,
    t,
  ]);

  const handlePatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patInput.trim()) return;
    setPatLoading(true);
    setErrorMsg(null);
    try {
      const s = await connectWithPersonalToken(patInput);
      setSession(s);
      setPatInput('');
      setInfoMsg(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message === 'LICHESS_UNAUTHORIZED'
          ? t('lichess.sessionExpired')
          : err instanceof Error
            ? err.message
            : 'Token error'
      );
    } finally {
      setPatLoading(false);
    }
  };

  const handleDisconnect = async () => {
    await disconnectLichessSession(session);
  };

  const handleBackToLichessLobby = useCallback(() => {
    setActiveGameId(null);
    setPendingOptimistic(null);
    setErrorMsg(null);
    if (session) {
      loadLobbyData(session.accessToken, session.account.username);
    }
  }, [session, loadLobbyData]);

  const runGameAction = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
      } catch (err) {
        if (err instanceof LichessApiError && err.status === 401) {
          await handleUnauthorized();
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Lichess action failed');
        }
      }
    },
    [handleUnauthorized]
  );

  const handleToggleSeek = async () => {
    if (!session) return;
    if (seeking) {
      seekAbortRef.current?.abort();
      seekAbortRef.current = null;
      expectingNewGameRef.current = false;
      setSeeking(false);
      return;
    }

    const preset = POOL_PRESETS.find((p) => p.key === seekPresetKey) || POOL_PRESETS[0];
    const controller = new AbortController();
    seekAbortRef.current = controller;
    expectingNewGameRef.current = true;
    setSeeking(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      await createLichessSeek(
        session.accessToken,
        {
          time: preset.time,
          increment: preset.increment,
          days: preset.days,
          rated: seekRated,
          variant: 'standard',
          color: seekColor,
        },
        controller.signal
      );
      if (!controller.signal.aborted && preset.days) {
        expectingNewGameRef.current = false;
        setInfoMsg(
          lang === 'en'
            ? 'Correspondence seek created on Lichess!'
            : 'Lichess yazışmalı araması oluşturuldu!'
        );
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        expectingNewGameRef.current = false;
        if (err instanceof LichessApiError && err.status === 401) {
          await handleUnauthorized();
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Lichess seek error');
        }
      }
    } finally {
      if (seekAbortRef.current === controller) {
        seekAbortRef.current = null;
        setSeeking(false);
      }
    }
  };

  const handleSendChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !targetUser.trim()) return;
    const preset =
      CHALLENGE_PRESETS.find((p) => p.key === challengePresetKey) || CHALLENGE_PRESETS[2];
    setSendingChallenge(true);
    setErrorMsg(null);
    setInfoMsg(null);
    expectingNewGameRef.current = true;
    try {
      const ch = await challengeLichessUser(session.accessToken, targetUser, {
        clockLimitSec: preset.clockLimitSec,
        clockIncrementSec: preset.clockIncrementSec,
        days: preset.days,
        rated: challengeRated,
        variant: 'standard',
        color: challengeColor,
      });
      setOutgoingChallenges((prev) => [ch, ...prev.filter((x) => x.id !== ch.id)]);
      setTargetUser('');
      setInfoMsg(
        lang === 'en'
          ? `Challenge sent to ${ch.destUser?.name || targetUser}!`
          : `${ch.destUser?.name || targetUser} kullanıcısına davet gönderildi!`
      );
    } catch (err) {
      expectingNewGameRef.current = false;
      setErrorMsg(err instanceof Error ? err.message : 'Challenge failed');
    } finally {
      setSendingChallenge(false);
    }
  };

  const handleStartAi = async () => {
    if (!session) return;
    const preset = AI_PRESETS.find((p) => p.key === aiPresetKey) || AI_PRESETS[2];
    setStartingAi(true);
    setErrorMsg(null);
    setInfoMsg(null);
    expectingNewGameRef.current = true;
    try {
      const res = await challengeLichessAi(session.accessToken, {
        level: aiLevel,
        clockLimitSec: preset.clockLimitSec,
        clockIncrementSec: preset.clockIncrementSec,
        variant: 'standard',
        color: aiColor,
      });
      if (res.id) {
        knownOngoingIdsRef.current.add(res.id);
        expectingNewGameRef.current = false;
        setActiveGameId(res.id);
        soundEngine.play('gameStart');
      }
    } catch (err) {
      expectingNewGameRef.current = false;
      setErrorMsg(err instanceof Error ? err.message : 'Lichess AI start failed');
    } finally {
      setStartingAi(false);
    }
  };

  const submitUciMove = useCallback(
    async (from: string, to: string, promo?: PromotionPiece) => {
      if (
        !session ||
        !gameFull ||
        !gameState ||
        isLichessGameOver(gameState.status) ||
        !gameStreamConnected || pendingOptimisticRef.current ||
        serverReplay.turn !== myColor
      ) {
        setResetSig((s) => s + 1);
        return;
      }

      const uci = `${from}${to}${promo || ''}`;
      const probe = tryApplyLichessUciMove(serverReplay.currentFen, '', uci);
      if (!probe.ok || serverReplay.invalidCount || serverReplay.invalidInitialFen) {
        setResetSig((s) => s + 1);
        return;
      }

      const opt: OptimisticLichessMove = {
        basePly: serverPlyRef.current,
        uci,
      };
      pendingOptimisticRef.current = opt;
      setPendingOptimistic(opt);
      setErrorMsg(null);

      try {
        await sendLichessMove(session.accessToken, gameFull.id, uci);
      } catch (err) {
        if (
          pendingOptimisticRef.current?.basePly === opt.basePly &&
          pendingOptimisticRef.current?.uci === opt.uci
        ) {
          pendingOptimisticRef.current = null;
          setPendingOptimistic(null);
        }
        prevPliesRef.current = serverPlyRef.current;
        if (serverPlyRef.current === opt.basePly) {
          setResetSig((s) => s + 1);
        }
        if (err instanceof LichessApiError && err.status === 401) {
          await handleUnauthorized();
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Move rejected');
        }
      }
    },
    [session, gameFull, gameState, serverReplay, gameStreamConnected, myColor, handleUnauthorized]
  );

  const handleBoardMove = useCallback(
    (from: string, to: string, isPremove?: boolean) => {
      if (!gameFull || !gameState || isLichessGameOver(gameState.status)) return;
      if (isLegalPromotion(replay.currentFen, from, to)) {
        if (settings.autoQueenPremove && isPremove) {
          submitUciMove(from, to, 'q');
          return;
        }
        setPendingPromo({ from, to });
        return;
      }
      submitUciMove(from, to);
    },
    [gameFull, gameState, replay.currentFen, settings.autoQueenPremove, submitUciMove]
  );

  const handleKeyboardMove = useCallback(
    (from: string, to: string, promo?: PromotionPiece) => {
      if (!gameFull || !gameState || isLichessGameOver(gameState.status)) return;
      if (!promo && isLegalPromotion(replay.currentFen, from, to)) {
        setPendingPromo({ from, to });
        return;
      }
      submitUciMove(from, to, promo);
    },
    [gameFull, gameState, replay.currentFen, submitUciMove]
  );

  const handleOpenRecentAnalysis = (g: LichessRecentGame) => {
    if (!isLichessGameOver(g.status)) return;
    const whiteName =
      g.players.white.user?.name ||
      (g.players.white.aiLevel ? `Stockfish Lv.${g.players.white.aiLevel}` : 'White');
    const blackName =
      g.players.black.user?.name ||
      (g.players.black.aiLevel ? `Stockfish Lv.${g.players.black.aiLevel}` : 'Black');
    const statusInfo = formatLichessStatus(g.status, g.winner, lang);
    const pgn = buildLichessAnalysisPgn({
      pgn: g.pgn,
      moves: g.moves,
      initialFen: g.initialFen,
      whiteName,
      blackName,
      result: statusInfo.pgnResult,
      gameId: g.id,
    });
    if (!pgn) {
      setErrorMsg(lang === 'en' ? 'Cannot read this game.' : 'Bu maçın hamleleri okunamadı.');
      return;
    }
    onAnalyzeGame({
      id: `lichess_${g.id}`,
      userColor: session?.account.username.toLowerCase() === whiteName.toLowerCase()
        ? 'w' : session?.account.username.toLowerCase() === blackName.toLowerCase() ? 'b' : undefined,
      pgn,
      initialFen: g.initialFen === 'startpos' ? undefined : g.initialFen,
      result: statusInfo.pgnResult,
      whiteName,
      blackName,
      openingLabel: g.opening?.name,
      autoAnalyze: true,
    });
  };

  const finishedReview = useMemo(() => {
    if (!gameFull || !gameState || !isLichessGameOver(gameState.status)) return;
    const whiteName =
      gameFull.white.name ||
      (gameFull.white.aiLevel ? `Stockfish Lv.${gameFull.white.aiLevel}` : 'White');
    const blackName =
      gameFull.black.name ||
      (gameFull.black.aiLevel ? `Stockfish Lv.${gameFull.black.aiLevel}` : 'Black');
    const statusInfo = formatLichessStatus(gameState.status, gameState.winner, lang);
    const pgn = buildLichessAnalysisPgn({
      moves: gameState.moves,
      initialFen: gameFull.initialFen,
      whiteName,
      blackName,
      result: statusInfo.pgnResult,
      gameId: gameFull.id,
    });
    if (!pgn) return;
    return { pgn, whiteName, blackName, statusInfo };
  }, [gameFull, gameState, lang]);

  const handleAnalyzeFinishedActiveGame = () => {
    if (!gameFull || !finishedReview) return;
    const { pgn, whiteName, blackName, statusInfo } = finishedReview;
    onAnalyzeGame({
      id: `lichess_${gameFull.id}`,
      userColor: myColor,
      pgn,
      initialFen: gameFull.initialFen === 'startpos' ? undefined : gameFull.initialFen,
      result: statusInfo.pgnResult,
      whiteName,
      blackName,
      autoAnalyze: true,
    });
  };

  // Keyboard shortcuts during live Lichess game
  const totalPlies = replay.sanMoves.length;
  const activePly = viewPly === null ? totalPlies : Math.min(viewPly, totalPlies);
  const isViewingLive = viewPly === null || viewPly >= totalPlies;
  const isOver = Boolean(gameState && isLichessGameOver(gameState.status));
  const isMyTurnLive = Boolean(gameStreamConnected && gameFull && gameState && !isOver && replay.turn === myColor);

  useEffect(() => {
    if (!activeGameId || !gameFull) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
      else if ((e.key === 'k' || e.key === 'K') && isMyTurnLive && isViewingLive) {
        e.preventDefault();
        moveInputRef.current?.focus();
      } else if (e.key === 'ArrowLeft') setViewPly(Math.max(0, activePly - 1));
      else if (e.key === 'ArrowRight') {
        const next = Math.min(totalPlies, activePly + 1);
        setViewPly(next === totalPlies ? null : next);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setViewPly(0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setViewPly(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeGameId, gameFull, activePly, totalPlies, isMyTurnLive, isViewingLive]);

  // ---------------------------------------------------------------------------
  // State 1: OAuth callback verification screen
  // ---------------------------------------------------------------------------
  if (oauthConnecting) {
    return (
      <div className="min-h-full bg-zemin text-metin flex items-center justify-center p-6">
        <div className="kart p-6 max-w-md w-full text-center space-y-3">
          <StudioMenuIcon name="lichess" className="w-8 h-8 text-safran mx-auto animate-pulse" />
          <div className="text-sm font-bold">{t('lichess.connecting')}</div>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // State 2: Not Connected View
  // ---------------------------------------------------------------------------
  if (!session) {
    return (
      <div className="min-h-full bg-zemin text-metin flex flex-col">
        <header className="flex items-center justify-between px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              aria-label={t('bot.backToLobby')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
              <h1 className="text-sm font-bold truncate">{t('lichess.title')}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('nav.settings')}
          >
            <Settings className="w-4 h-4" />
          </button>
        </header>

        <main className="max-w-2xl w-full mx-auto px-3 sm:px-5 py-6 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2"
            >
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="p-0.5 hover:opacity-75"
                aria-label={lang === 'en' ? 'Close' : 'Kapat'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <section className="kart p-5 sm:p-6 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-safran/15 border border-safran/40 text-safran text-[11px] font-semibold">
                <StudioMenuIcon name="lichess" className="w-3.5 h-3.5 shrink-0" />
                Lichess Board API
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-metin">
                {t('lichess.connectIntroTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-metin-soluk leading-relaxed">
                {t('lichess.connectIntroDesc')}
              </p>
            </div>

            <ul className="space-y-2 text-xs text-metin-soluk">
              <li className="flex items-start gap-2">
                <Swords className="w-4 h-4 text-ana shrink-0 mt-0.5" />
                <span>{t('lichess.featPool')}</span>
              </li>
              <li className="flex items-start gap-2">
                <KeyRound className="w-4 h-4 text-ana shrink-0 mt-0.5" />
                <span>{t('lichess.featDirect')}</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-safran shrink-0 mt-0.5" />
                <span>{t('lichess.featFairPlay')}</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={() => startLichessOAuth().catch(() => setErrorMsg(lang === 'en'
                ? 'Enable tab storage and try again.' : 'Sekme depolamasına izin verip tekrar dene.'))}
              className="btn-tok btn-tok-ana w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm"
            >
              <StudioMenuIcon name="lichess" active className="w-4 h-4 shrink-0" />
              {t('lichess.connectOAuth')}
            </button>

            <details className="pt-2 border-t border-cizgi">
              <summary className="text-xs font-semibold text-metin-soluk hover:text-metin cursor-pointer select-none inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                {t('lichess.tokenSummary')}
              </summary>
              <form onSubmit={handlePatSubmit} className="mt-3 space-y-2.5">
                <p className="text-[11px] text-metin-soluk leading-snug">
                  {t('lichess.tokenHint')}{' '}
                  <a
                    href={LICHESS_PERSONAL_TOKEN_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ana hover:underline inline-flex items-center gap-1 font-medium"
                  >
                    {t('lichess.tokenCreateLink')}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    value={patInput}
                    onChange={(e) => setPatInput(e.target.value)}
                    aria-label={t('lichess.tokenSummary')}
                    placeholder={t('lichess.tokenPlaceholder')}
                    autoComplete="off"
                    className="flex-1 h-9 px-3 rounded-lg bg-zemin border border-cizgi text-xs font-mono text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                  />
                  <button
                    type="submit"
                    disabled={patLoading || !patInput.trim()}
                    className="btn-tok btn-ikincil h-9 px-4 text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    {t('lichess.tokenConnect')}
                  </button>
                </div>
              </form>
            </details>
          </section>
        </main>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // State 4: Live Lichess Game Board View
  // ---------------------------------------------------------------------------
  if (activeGameId) {
    if (!gameFull || !gameState) {
      return (
        <div className="min-h-full bg-zemin text-metin flex flex-col">
          <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={handleBackToLichessLobby}
                className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                aria-label={t('lichess.backToLichessLobby')}
                title={t('lichess.backToLichessLobby')}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
                <span className="text-sm font-bold truncate">Lichess • {activeGameId}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={`${LICHESS_HOST}/${activeGameId}`}
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                title={t('lichess.openOnLichess')}
              >
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                aria-label={t('nav.settings')}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </header>

          <main className="flex-1 flex items-center justify-center p-4">
            <div className="kart p-6 max-w-sm w-full text-center space-y-3">
              <StudioMenuIcon name="lichess" className="w-8 h-8 text-safran mx-auto animate-pulse" />
              <div className="text-sm font-bold">{t('lichess.connectingGame')}</div>
              {errorMsg && (
                <div role="alert" className="text-xs text-tehlike bg-tehlike/10 border border-tehlike/30 rounded-lg px-3 py-2">
                  {errorMsg}
                </div>
              )}
              <button
                type="button"
                onClick={handleBackToLichessLobby}
                className="btn-tok btn-ikincil w-full text-xs inline-flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('lichess.backToLichessLobby')}
              </button>
            </div>
          </main>
        </div>
      );
    }

    const baseOrientation = myColor === 'b' ? 'black' : 'white';
    const orientation = flipped
      ? baseOrientation === 'white'
        ? 'black'
        : 'white'
      : baseOrientation;
    const topColor: Color = orientation === 'white' ? 'b' : 'w';
    const bottomColor: Color = orientation === 'white' ? 'w' : 'b';

    const displayFen = isViewingLive
      ? replay.currentFen
      : replay.fens[activePly] || replay.currentFen;
    const displayLastMove = (
      isViewingLive ? replay.lastMoves[totalPlies] : replay.lastMoves[activePly]
    ) as [Key, Key] | undefined;

    const getPlayerProps = (side: Color) => {
      const info = side === 'w' ? gameFull.white : gameFull.black;
      const name =
        info?.name ||
        (info?.aiLevel ? `Stockfish Lv.${info.aiLevel}` : side === 'w' ? 'White' : 'Black');
      const rating = info?.rating;
      const title = toKnownTitle(info?.title);
      const baseMs = side === 'w' ? gameState.wtime : gameState.btime;
      return { name, rating, title, baseMs };
    };

    const topP = getPlayerProps(topColor);
    const botP = getPlayerProps(bottomColor);
    const hasClock = Boolean(gameFull.clock);
    const clockRunning = Boolean(hasClock && !isOver && totalPlies >= 2);
    const unsupportedVariant =
      gameFull.variant.key !== 'standard' || serverReplay.invalidInitialFen;

    const oppDrawOffered = Boolean(myColor === 'w' ? gameState.bdraw : gameState.wdraw);
    const myDrawOffered = Boolean(myColor === 'w' ? gameState.wdraw : gameState.bdraw);
    const oppTakebackOffered = Boolean(
      myColor === 'w' ? gameState.btakeback : gameState.wtakeback
    );
    const canTakeback = Boolean(!gameFull.rated && totalPlies > 0 && !isOver);
    const canAbort = Boolean(!isOver && totalPlies < 2);
    const statusInfo = formatLichessStatus(gameState.status, gameState.winner, lang);

    const sendChat = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!chatInput.trim()) return;
      setSendingChat(true);
      try {
        await sendLichessChat(session.accessToken, gameFull.id, chatInput);
        setChatInput('');
      } catch (err) {
        if (err instanceof LichessApiError && err.status === 401) {
          await handleUnauthorized();
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Chat error');
        }
      } finally {
        setSendingChat(false);
      }
    };

    return (
      <div className="min-h-full bg-zemin text-metin flex flex-col">
        <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleBackToLichessLobby}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              aria-label={t('lichess.backToLichessLobby')}
              title={t('lichess.backToLichessLobby')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
              <span className="text-sm font-bold truncate">
                Lichess • {`${gameFull.speed.toUpperCase()} (${gameFull.variant.name})`}
              </span>
              {!isOver && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ana/10 border border-ana/30 text-[10px] font-semibold text-ana shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  {t('lichess.fairPlayBadge')}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href={`${LICHESS_HOST}/${gameFull.id}`}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              title={t('lichess.openOnLichess')}
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              title={t('bot.flipBoard')}
              aria-label={t('bot.flipBoard')}
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              aria-label={t('nav.settings')}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-3.5 items-start">
          <BoardStage
            className="lg:sticky lg:top-3"
            statusBar={
              <div className="w-full space-y-1.5">
                {errorMsg ? (
                  <div className="w-full px-2.5 py-1.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2">
                    <span className="truncate">{errorMsg}</span>
                    <button type="button" onClick={() => setErrorMsg(null)}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : unsupportedVariant ? (
                  <div className="w-full px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs flex items-center justify-between gap-2">
                    <span className="text-safran font-medium truncate">
                      {t('lichess.unsupportedVariant')}
                    </span>
                    <a
                      href={`${LICHESS_HOST}/${gameFull.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-safran hover:underline shrink-0"
                    >
                      {t('lichess.openOnLichess')}
                    </a>
                  </div>
                ) : !gameStreamConnected && !isOver ? (
                  <div className="w-full px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs text-safran font-medium">
                    {t('lichess.reconnectingGame')}
                  </div>
                ) : !isViewingLive ? (
                  <div className="w-full px-2.5 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs flex items-center justify-between gap-2">
                    <span className="text-safran font-medium">
                      {activePly} / {totalPlies}
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewPly(null)}
                      className="text-xs font-bold text-safran hover:underline shrink-0"
                    >
                      {t('bot.backToLive')}
                    </button>
                  </div>
                ) : (
                  <div className="w-full px-2.5 py-1.5 rounded-xl bg-yuzey border border-cizgi text-xs flex items-center justify-between gap-2">
                    <span
                      className={`font-medium truncate ${
                        !isOver && replay.turn === myColor ? 'text-ana font-semibold' : 'text-metin'
                      }`}
                    >
                      {isOver
                        ? statusInfo.headline
                        : totalPlies < 2
                          ? t('lichess.waitingFirstMove')
                          : replay.turn === myColor
                            ? t('lichess.yourTurn')
                            : t('lichess.opponentTurn')}
                    </span>
                  </div>
                )}

                {!isOver && (
                  <InlineMoveStrip
                    moves={replay.sanMoves}
                    activePly={activePly}
                    startTurn={replay.startTurn}
                    onSelectPly={(ply) => setViewPly(ply >= totalPlies ? null : ply)}
                  />
                )}
              </div>
            }
            topBar={
              <PlayerBar
                side={topColor}
                name={topP.name}
                title={topP.title}
                rating={topP.rating}
                connected={topColor === myColor ? true : goneRemainingSec === null}
                baseMs={topP.baseMs}
                hideClock={!hasClock}
                active={!isOver && replay.turn === topColor}
                clockRunning={clockRunning}
                syncKey={clockSyncKey}
                fen={displayFen}
                onLowTime={() => soundEngine.play('lowTime')}
              />
            }
            board={
              <Board
                fill
                fen={displayFen}
                orientation={orientation}
                theme={settings.boardTheme}
                movableColor={
                  !gameStreamConnected || unsupportedVariant || isOver || !isViewingLive
                    ? undefined
                    : myColor === 'w'
                      ? 'white'
                      : 'black'
                }
                premoveEnabled={gameStreamConnected && !unsupportedVariant && !isOver && isViewingLive}
                lastMove={displayLastMove}
                resetSignal={resetSig}
                onMove={handleBoardMove}
                onPremoveSet={() => soundEngine.play('premove')}
              />
            }
            overlay={
              pendingPromo ? (
                <PromotionModal
                  color={myColor}
                  onSelect={(piece) => {
                    const p = pendingPromo;
                    setPendingPromo(null);
                    submitUciMove(p.from, p.to, piece);
                  }}
                  onCancel={() => {
                    setPendingPromo(null);
                    setResetSig((s) => s + 1);
                  }}
                />
              ) : undefined
            }
            bottomBar={
              <PlayerBar
                side={bottomColor}
                name={botP.name}
                title={botP.title}
                rating={botP.rating}
                connected={bottomColor === myColor ? true : goneRemainingSec === null}
                baseMs={botP.baseMs}
                hideClock={!hasClock}
                active={!isOver && replay.turn === bottomColor}
                clockRunning={clockRunning}
                syncKey={clockSyncKey}
                fen={displayFen}
                onLowTime={() => soundEngine.play('lowTime')}
              />
            }
          />

          <aside className="space-y-3 min-w-0">
            {/* Result banner & post-game analysis CTA */}
            {isOver && (
              <div className="kart p-3.5 space-y-2.5 border-ana/50">
                <div className="text-sm font-extrabold text-metin">{statusInfo.headline}</div>
                {claimStatus && (
                  <div
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                      claimStatus.state === 'applied'
                        ? claimStatus.ratingDelta >= 0
                          ? 'bg-ana/10 border-ana/35 text-ana'
                          : 'bg-tehlike/10 border-tehlike/35 text-tehlike'
                        : claimStatus.state === 'error'
                          ? 'bg-tehlike/10 border-tehlike/35 text-tehlike'
                          : 'bg-zemin border-cizgi text-metin-soluk'
                    }`}
                  >
                    {claimStatus.state === 'pending' && (
                      <span className="font-medium animate-pulse">{t('lichess.eloUpdating')}</span>
                    )}
                    {claimStatus.state === 'applied' && (
                      <>
                        <span className="font-semibold text-metin">{t('lichess.eloUpdated')}</span>
                        <span className="font-mono font-bold tabular">
                          {claimStatus.ratingBefore} → {claimStatus.ratingAfter} (
                          {claimStatus.ratingDelta >= 0
                            ? `+${claimStatus.ratingDelta}`
                            : claimStatus.ratingDelta}
                          )
                        </span>
                      </>
                    )}
                    {claimStatus.state === 'skipped' && (
                      <span className="leading-snug">{claimStatus.reason}</span>
                    )}
                    {claimStatus.state === 'error' && (
                      <span className="leading-snug">{claimStatus.message}</span>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2">
                  {!unsupportedVariant && (
                    <button
                      type="button"
                      onClick={handleAnalyzeFinishedActiveGame}
                      className="btn-tok btn-tok-ana w-full inline-flex items-center justify-center gap-1.5 text-xs"
                    >
                      <StudioMenuIcon name="analysis" active className="w-4 h-4 shrink-0" />
                      {t('lichess.analyzeStockfish')}
                    </button>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={`${LICHESS_HOST}/${gameFull.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-tok btn-ikincil inline-flex items-center justify-center gap-1 text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t('lichess.openOnLichess')}
                    </a>
                    <button
                      type="button"
                      onClick={handleBackToLichessLobby}
                      className="btn-tok btn-ikincil inline-flex items-center justify-center gap-1 text-xs"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {t('lichess.backToLichessLobby')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Opponent gone notification & Claim Victory */}
            {!isOver && goneRemainingSec !== null && (
              <div className="kart p-3 border-safran/60 bg-safran/10 space-y-2">
                <div className="text-xs font-semibold text-safran">
                  {t('lichess.opponentGone')}{' '}
                  {goneRemainingSec > 0 ? `(${goneRemainingSec}s)` : ''}
                </div>
                <button
                  type="button"
                  disabled={goneRemainingSec > 0}
                  onClick={() => runGameAction(() => claimLichessVictory(session.accessToken, gameFull.id))}
                  className="btn-tok btn-tok-ana w-full text-xs disabled:opacity-50"
                >
                  {t('lichess.claimVictory')}
                </button>
              </div>
            )}

            {/* Incoming Draw or Takeback offers */}
            {!isOver && oppDrawOffered && (
              <div className="kart p-3 border-safran/60 bg-safran/10 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-safran">{t('lichess.drawAccept')}?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => runGameAction(() => respondLichessDraw(session.accessToken, gameFull.id, true))}
                    className="px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-xs font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => runGameAction(() => respondLichessDraw(session.accessToken, gameFull.id, false))}
                    className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-xs font-bold"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {!isOver && oppTakebackOffered && (
              <div className="kart p-3 border-safran/60 bg-safran/10 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-safran">{t('lichess.takebackAccept')}?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      runGameAction(() => respondLichessTakeback(session.accessToken, gameFull.id, true))
                    }
                    className="px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-xs font-bold"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      runGameAction(() => respondLichessTakeback(session.accessToken, gameFull.id, false))
                    }
                    className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-xs font-bold"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <MoveList
              moves={replay.sanMoves}
              activePly={activePly}
              pgn={finishedReview?.pgn || ''}
              startTurn={replay.startTurn}
              allowPgnExport={isOver}
              onSelectPly={(ply) => setViewPly(ply >= totalPlies ? null : ply)}
            />

            {!isOver && isViewingLive && (
              <KeyboardMoveInput
                fen={replay.currentFen}
                disabled={unsupportedVariant || !isMyTurnLive || Boolean(pendingOptimistic)}
                inputRef={moveInputRef}
                onPlayMove={handleKeyboardMove}
              />
            )}

            {/* Game action controls */}
            {!isOver && (
              <div className="grid grid-cols-2 gap-2">
                {canAbort ? (
                  <button
                    type="button"
                    onClick={() => runGameAction(() => abortLichessGame(session.accessToken, gameFull.id))}
                    className="btn-tok btn-ikincil col-span-2 inline-flex items-center justify-center gap-1.5 text-xs"
                  >
                    <X className="w-3.5 h-3.5" />
                    {t('lichess.abort')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        runGameAction(() =>
                          respondLichessDraw(session.accessToken, gameFull.id, !myDrawOffered)
                        )
                      }
                      className={`btn-tok inline-flex items-center justify-center gap-1.5 text-xs ${
                        myDrawOffered
                          ? 'bg-safran/25 border border-safran/60 text-metin font-semibold'
                          : 'btn-ikincil'
                      }`}
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      {myDrawOffered ? t('lichess.drawCancel') : t('lichess.drawOffer')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (settings.confirmResign && !resignConfirm) {
                          setResignConfirm(true);
                          window.setTimeout(() => setResignConfirm(false), 3500);
                        } else {
                          runGameAction(() => resignLichessGame(session.accessToken, gameFull.id));
                          setResignConfirm(false);
                        }
                      }}
                      className={`btn-tok ${
                        resignConfirm ? 'btn-tehlike' : 'btn-ikincil'
                      } inline-flex items-center justify-center gap-1.5 text-xs`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      {resignConfirm ? t('lichess.resignConfirm') : t('lichess.resign')}
                    </button>
                    {canTakeback && (
                      <button
                        type="button"
                        onClick={() =>
                          runGameAction(() => respondLichessTakeback(session.accessToken, gameFull.id, true))
                        }
                        className="btn-tok btn-ikincil col-span-2 inline-flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        {t('lichess.takeback')}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Player chat */}
            <div className="kart overflow-hidden flex flex-col">
              <div className="px-3 py-2 border-b border-cizgi flex items-center gap-1.5 text-xs font-semibold text-metin">
                <MessageSquare className="w-3.5 h-3.5 text-ana" />
                {t('lichess.chatTitle')}
              </div>
              <div ref={chatListRef} className="h-32 overflow-y-auto px-3 py-2 space-y-1.5 text-xs">
                {chatLines.length === 0 ? (
                  <p className="text-metin-soluk text-[11px]">{t('lichess.chatEmpty')}</p>
                ) : (
                  chatLines.map((c, idx) => (
                    <div key={idx} className="leading-snug break-words">
                      <span className="font-bold text-ana">{c.username}: </span>
                      <span className="text-metin">{c.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={sendChat} className="p-2 border-t border-cizgi flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={t('lichess.chatPlaceholder')}
                  maxLength={140}
                  className="flex-1 h-8 px-2.5 rounded-lg bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="h-8 px-2.5 rounded-lg bg-ana text-ana-ustu text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
                  aria-label={t('lichess.chatSend')}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </aside>
        </main>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // State 3: Connected Lichess Lobby View
  // ---------------------------------------------------------------------------
  const acct = session.account;
  const ratingChips = [
    { label: 'Rapid', r: acct.perfs?.rapid?.rating },
    { label: 'Blitz', r: acct.perfs?.blitz?.rating },
    { label: lang === 'en' ? 'Classical' : 'Klasik', r: acct.perfs?.classical?.rating },
    { label: 'Bullet', r: acct.perfs?.bullet?.rating },
  ].filter((x) => typeof x.r === 'number');

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <StudioMenuIcon name="lichess" className="w-4 h-4 text-safran shrink-0" />
            <h1 className="text-sm font-bold truncate">{t('lichess.title')}</h1>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              streamConnected
                ? 'bg-ana/10 border-ana/30 text-ana'
                : 'bg-yuzey-2 border-cizgi text-metin-soluk'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                streamConnected ? 'bg-ana animate-pulse' : 'bg-metin-soluk'
              }`}
            />
            {streamConnected ? t('lichess.streamLive') : t('lichess.streamConnecting')}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
          aria-label={t('nav.settings')}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <main className="max-w-6xl w-full mx-auto px-3 sm:px-5 py-5 space-y-4">
        {errorMsg && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2"
          >
            <span>{errorMsg}</span>
            <button type="button" onClick={() => setErrorMsg(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {infoMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-ana/15 border border-ana/40 text-xs text-ana flex items-center justify-between gap-2">
            <span>{infoMsg}</span>
            <button type="button" onClick={() => setInfoMsg(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Connected account header */}
        <section className="kart p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <TitleBadge title={toKnownTitle(acct.title)} />
              <span className="text-base font-extrabold text-metin truncate">{acct.username}</span>
              <span className="px-2 py-0.5 rounded-full bg-yuzey-2 border border-cizgi text-[10px] font-mono text-metin-soluk">
                {session.authMethod === 'oauth'
                  ? t('lichess.authMethodOAuth')
                  : t('lichess.authMethodPat')}
              </span>
            </div>
            {ratingChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {ratingChips.map((chip) => (
                  <span
                    key={chip.label}
                    className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-[11px] font-mono tabular"
                  >
                    <span className="text-metin-soluk">{chip.label}: </span>
                    <span className="font-bold text-metin">{chip.r}</span>
                  </span>
                ))}
              </div>
            )}

            {/* CloudChess ELO sync indicator */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
              {!cloudProfile ? (
                <span className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi text-metin-soluk">
                  {t('lichess.eloSyncGuest')}
                </span>
              ) : linkStatus === 'linked' ? (
                <>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-ana/10 border border-ana/35 text-ana font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-ana" />
                    <span>
                      {t('lichess.eloUpdated')}:{' '}
                      <strong className="font-mono tabular">{cloudProfile.rating.rating}</strong> •{' '}
                      {t('lichess.eloSyncActive')}
                    </span>
                  </span>
                  {onUnlinkLichess && (
                    <button
                      type="button"
                      onClick={handleUnlinkCloudChess}
                      className="text-metin-soluk hover:text-tehlike underline-offset-2 hover:underline transition-colors"
                    >
                      {t('lichess.eloSyncUnlink')}
                    </button>
                  )}
                </>
              ) : linkStatus === 'linking' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-yuzey-2 border border-cizgi text-metin-soluk animate-pulse">
                  {t('lichess.eloSyncLinking')}
                </span>
              ) : linkStatus === 'mismatch' ? (
                <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-safran/10 border border-safran/35 text-safran">
                  <span>
                    {t('lichess.eloSyncMismatch')}
                    {cloudProfile.lichessUsername ? ` (${cloudProfile.lichessUsername})` : ''}
                  </span>
                  {onLinkLichess && (
                    <button
                      type="button"
                      onClick={handleLinkToCloudChess}
                      className="px-2 py-0.5 rounded bg-safran text-safran-ustu font-bold hover:opacity-95"
                    >
                      {t('lichess.eloSyncSwitch')}
                    </button>
                  )}
                </div>
              ) : linkStatus === 'error' ? (
                <div className="inline-flex flex-wrap items-center gap-2 px-2.5 py-1 rounded-lg bg-tehlike/10 border border-tehlike/35 text-tehlike">
                  <span>{linkError || t('lichess.eloSkipDefault')}</span>
                  {onLinkLichess && (
                    <button
                      type="button"
                      onClick={handleLinkToCloudChess}
                      className="px-2 py-0.5 rounded bg-tehlike/20 hover:bg-tehlike/30 font-semibold"
                    >
                      {t('lichess.eloSyncRetry')}
                    </button>
                  )}
                </div>
              ) : (
                onLinkLichess && (
                  <button
                    type="button"
                    onClick={handleLinkToCloudChess}
                    className="px-2.5 py-0.5 rounded-full bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin font-medium transition-colors"
                  >
                    {t('lichess.eloSyncLink')}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={`${LICHESS_HOST}/@/${encodeURIComponent(acct.username)}`}
              target="_blank"
              rel="noreferrer"
              className="btn-tok btn-ikincil h-8 px-3 text-xs inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t('lichess.openProfile')}
            </a>
            <button
              type="button"
              onClick={handleDisconnect}
              className="btn-tok btn-ikincil h-8 px-3 text-xs inline-flex items-center gap-1.5 text-tehlike"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t('lichess.disconnect')}
            </button>
          </div>
        </section>

        {/* Ongoing games strip */}
        {nowPlaying.length > 0 && (
          <section className="kart p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-metin flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-ana" />
              {t('lichess.ongoingGames')} ({nowPlaying.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {nowPlaying.map((g) => (
                <button
                  key={g.gameId}
                  type="button"
                  onClick={() => setActiveGameId(g.gameId)}
                  className={`p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 text-xs ${
                    g.isMyTurn
                      ? 'bg-ana/10 border-ana/50 hover:border-ana'
                      : 'bg-zemin border-cizgi hover:border-ana/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-metin truncate">
                      vs {g.opponent.username}
                      {g.opponent.rating ? ` (${g.opponent.rating})` : ''}
                    </div>
                    <div className="text-[10px] font-mono text-metin-soluk">
                      {g.speed} • {g.color === 'white' ? t('lobby.white') : t('lobby.black')}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      g.isMyTurn ? 'bg-ana text-ana-ustu' : 'bg-yuzey-2 text-metin-soluk'
                    }`}
                  >
                    {t('lichess.returnGame')}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Incoming & Outgoing Challenges */}
        {(incomingChallenges.length > 0 || outgoingChallenges.length > 0) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {incomingChallenges.length > 0 && (
              <div className="kart p-3.5 space-y-2">
                <div className="text-xs font-bold text-safran">
                  {t('lichess.incomingChallenges')} ({incomingChallenges.length})
                </div>
                {incomingChallenges.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-metin truncate">
                        {c.challenger.name} {c.challenger.rating ? `(${c.challenger.rating})` : ''}
                      </div>
                      <div className="text-[10px] font-mono text-metin-soluk">
                        {formatChallengeTime(c.timeControl, t('lichess.unlimited'))} •{' '}
                        {c.rated ? t('lichess.rated') : t('lichess.casual')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          expectingNewGameRef.current = true;
                          acceptLichessChallenge(session.accessToken, c.id).catch((err) => {
                            expectingNewGameRef.current = false;
                            setErrorMsg(err instanceof Error ? err.message : 'Accept challenge failed');
                          });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-ana text-ana-ustu text-[11px] font-bold"
                      >
                        {t('lichess.accept')}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          runGameAction(() => declineLichessChallenge(session.accessToken, c.id))
                        }
                        className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-semibold"
                      >
                        {t('lichess.decline')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {outgoingChallenges.length > 0 && (
              <div className="kart p-3.5 space-y-2">
                <div className="text-xs font-bold text-metin">
                  {t('lichess.outgoingChallenges')} ({outgoingChallenges.length})
                </div>
                {outgoingChallenges.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-metin truncate">
                        → {c.destUser?.name || c.id}
                      </div>
                      <div className="text-[10px] font-mono text-metin-soluk">
                        {formatChallengeTime(c.timeControl, t('lichess.unlimited'))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runGameAction(() => cancelLichessChallenge(session.accessToken, c.id))
                      }
                      className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-semibold shrink-0"
                    >
                      {t('lichess.cancel')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Main Matchmaking + Challenge + Recent Games Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 7 columns: Random Seek + Challenge/AI */}
          <div className="lg:col-span-7 space-y-4">
            {/* Random Seek Pool */}
            <div className="kart p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-metin inline-flex items-center gap-1.5">
                  <Search className="w-4 h-4 text-ana" />
                  {t('lichess.seekTitle')}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-yuzey-2 text-metin-soluk">
                  Rapid • Classical • Daily
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {POOL_PRESETS.map((p) => {
                  const selected = seekPresetKey === p.key;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      disabled={seeking}
                      onClick={() => setSeekPresetKey(p.key)}
                      className={`py-2 px-1 rounded-xl border text-center transition-colors disabled:opacity-60 ${
                        selected
                          ? 'bg-ana/15 border-ana text-metin font-bold'
                          : 'bg-zemin border-cizgi hover:border-ana/40 text-metin-soluk'
                      }`}
                    >
                      <div className="text-xs font-mono">{lang === 'en' ? p.labelEn : p.label}</div>
                      <div className="text-[10px] opacity-80">
                        {lang === 'en' ? p.speedEn : p.speed}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  disabled={seeking}
                  onClick={() => setSeekRated((r) => !r)}
                  className={`h-8 px-2.5 rounded-lg border font-semibold transition-colors ${
                    seekRated
                      ? 'bg-ana/15 border-ana text-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk'
                  }`}
                >
                  {seekRated ? t('lichess.rated') : t('lichess.casual')}
                </button>

                <select
                  value={seekColor}
                  disabled={seeking}
                  onChange={(e) => setSeekColor(e.target.value as 'random' | 'white' | 'black')}
                  className="h-8 px-2.5 rounded-lg bg-zemin border border-cizgi text-metin font-medium"
                >
                  <option value="random">{t('lobby.random')}</option>
                  <option value="white">{t('lobby.white')}</option>
                  <option value="black">{t('lobby.black')}</option>
                </select>
              </div>

              <p className="text-[11px] text-metin-soluk leading-snug">{t('lichess.seekRuleNote')}</p>

              <button
                type="button"
                disabled={!seeking && !streamConnected}
                onClick={handleToggleSeek}
                className={`btn-tok w-full inline-flex items-center justify-center gap-2 text-sm ${
                  seeking ? 'btn-tehlike' : 'btn-tok-ana'
                }`}
              >
                <Clock className="w-4 h-4" />
                {seeking ? t('lichess.seekSearching') : t('lichess.seekStart')}
              </button>
            </div>

            {/* Direct Challenge & Stockfish AI */}
            <div className="kart overflow-hidden">
              <div className="grid grid-cols-2 border-b border-cizgi bg-yuzey-2/60">
                <button
                  type="button"
                  onClick={() => setSideTab('challenge')}
                  className={`py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    sideTab === 'challenge'
                      ? 'bg-yuzey text-ana border-b-2 border-ana'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  {t('lichess.directTab')}
                </button>
                <button
                  type="button"
                  onClick={() => setSideTab('ai')}
                  className={`py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    sideTab === 'ai'
                      ? 'bg-yuzey text-ana border-b-2 border-ana'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  <StudioMenuIcon name="bot" className="w-3.5 h-3.5 shrink-0" />
                  {t('lichess.aiTab')}
                </button>
              </div>

              {sideTab === 'challenge' ? (
                <form onSubmit={handleSendChallenge} className="p-4 space-y-3">
                  <div>
                    <label
                      htmlFor="lichess-target-user"
                      className="block text-[11px] font-semibold text-metin-soluk mb-1"
                    >
                      {t('lichess.challengeUsername')}
                    </label>
                    <input
                      id="lichess-target-user"
                      type="text"
                      value={targetUser}
                      onChange={(e) => setTargetUser(e.target.value)}
                      placeholder={t('lichess.challengeUsernamePlaceholder')}
                      className="w-full h-9 px-3 rounded-lg bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                    />
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {CHALLENGE_PRESETS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setChallengePresetKey(p.key)}
                        className={`py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                          challengePresetKey === p.key
                            ? 'bg-ana/15 border-ana text-metin font-bold'
                            : 'bg-zemin border-cizgi text-metin-soluk'
                        }`}
                      >
                        {lang === 'en' ? p.labelEn : p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setChallengeRated((r) => !r)}
                      className={`h-8 px-2 rounded-lg border font-semibold ${
                        challengeRated
                          ? 'bg-ana/15 border-ana text-ana'
                          : 'bg-zemin border-cizgi text-metin-soluk'
                      }`}
                    >
                      {challengeRated ? t('lichess.rated') : t('lichess.casual')}
                    </button>
                    <select
                      value={challengeColor}
                      onChange={(e) =>
                        setChallengeColor(e.target.value as 'random' | 'white' | 'black')
                      }
                      className="h-8 px-2 rounded-lg bg-zemin border border-cizgi text-metin"
                    >
                      <option value="random">{t('lobby.random')}</option>
                      <option value="white">{t('lobby.white')}</option>
                      <option value="black">{t('lobby.black')}</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={sendingChallenge || !targetUser.trim()}
                    className="btn-tok btn-ikincil w-full text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {t('lichess.sendChallenge')}
                  </button>
                </form>
              ) : (
                <div className="p-4 space-y-3">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-metin-soluk">
                      {t('lichess.aiLevel')}: <span className="text-metin font-bold">{aiLevel}</span>
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setAiLevel(lvl)}
                          className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors ${
                            aiLevel === lvl
                              ? 'bg-ana text-ana-ustu border-ana'
                              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {AI_PRESETS.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setAiPresetKey(p.key)}
                        className={`py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                          aiPresetKey === p.key
                            ? 'bg-ana/15 border-ana text-metin font-bold'
                            : 'bg-zemin border-cizgi text-metin-soluk'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 text-xs">
                    <select
                      value={aiColor}
                      onChange={(e) =>
                        setAiColor(e.target.value as 'random' | 'white' | 'black')
                      }
                      className="h-8 px-2 rounded-lg bg-zemin border border-cizgi text-metin"
                    >
                      <option value="random">{t('lobby.random')}</option>
                      <option value="white">{t('lobby.white')}</option>
                      <option value="black">{t('lobby.black')}</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={startingAi}
                    onClick={handleStartAi}
                    className="btn-tok btn-tok-ana w-full text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <StudioMenuIcon name="bot" active className="w-4 h-4 shrink-0" />
                    {t('lichess.startAi')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right 5 columns: Recent 10 Lichess Games + One-click Stockfish Review */}
          <div className="lg:col-span-5 kart p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-metin inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-safran" />
                {t('lichess.recentGames')}
              </span>
              <button
                type="button"
                disabled={loadingRecent}
                onClick={() => loadLobbyData(session.accessToken, acct.username)}
                className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin disabled:opacity-50"
                title={t('lichess.refresh')}
                aria-label={t('lichess.refresh')}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRecent ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {recentGames.length === 0 ? (
              <p className="text-xs text-metin-soluk py-6 text-center">{t('lichess.recentEmpty')}</p>
            ) : (
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
                {recentGames.map((g) => {
                  const isWhite =
                    g.players.white.user?.id?.toLowerCase() === acct.id.toLowerCase();
                  const opp = isWhite ? g.players.black : g.players.white;
                  const oppName =
                    opp.user?.name || (opp.aiLevel ? `Stockfish Lv.${opp.aiLevel}` : 'Opponent');
                  const myWon =
                    (isWhite && g.winner === 'white') || (!isWhite && g.winner === 'black');
                  const lost = Boolean(g.winner) && !myWon;
                  const statusInfo = formatLichessStatus(g.status, g.winner, lang);

                  return (
                    <div
                      key={g.id}
                      className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-metin truncate">
                          <span
                            className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                              isWhite
                                ? 'bg-white border-metin-soluk'
                                : 'bg-zinc-900 border-zinc-500'
                            }`}
                          />
                          <span className="truncate">
                            vs {oppName} {opp.rating ? `(${opp.rating})` : ''}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-metin-soluk truncate">
                          {g.speed} • {g.opening?.name || statusInfo.headline}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                            myWon
                              ? 'bg-ana/15 text-ana'
                              : lost
                                ? 'bg-tehlike/15 text-tehlike'
                                : 'bg-yuzey-2 text-metin-soluk'
                          }`}
                        >
                          {myWon ? 'W' : lost ? 'L' : '½'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenRecentAnalysis(g)}
                          className="px-2 py-1 rounded-lg bg-yuzey-2 hover:border-ana/50 border border-cizgi text-[11px] font-semibold text-metin inline-flex items-center gap-1"
                        >
                          <StudioMenuIcon name="analysis" className="w-3.5 h-3.5 text-ana shrink-0" />
                          <span className="hidden sm:inline">{t('lichess.analyzeStockfish')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
