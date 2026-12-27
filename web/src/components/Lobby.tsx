import { parseRoomInvite } from '../utils/roomInvite';
import './lobby.css';
import type { BotPersonalityId } from '../engine/maia';
import type { BlindfoldMode } from '../storage/settings';
import { LobbyExtrasSections } from './lobby/LobbyExtrasSections';
import { whenNear } from './lobby/ModeImage';
import { localizeResult } from '../i18n/serverMessages';
import { uiText, isEnglish } from '../i18n/language.ts';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  Calendar,
  Clock,
  Eye,
  Globe,
  Plus,
  Puzzle,
  Rocket,
  Timer,
  Scale,
  Settings,
  Shield,
  TrendingUp,
  Tv,
  Zap,
} from 'lucide-react';

const StudyFocusStrip = lazy(() =>
  import('./StudyFocusStrip').then((m) => ({ default: m.StudyFocusStrip }))
);
const OpenRoomsSection = lazy(() =>
  import('./lobby/OpenRoomsSection').then((m) => ({ default: m.OpenRoomsSection }))
);
const BotPlaySection = lazy(() =>
  import('./lobby/BotPlaySection').then((m) => ({ default: m.BotPlaySection }))
);

function hasLocalStudyHint(): boolean {
  try {
    const ls = localStorage;
    const rawSession = ls.getItem('cloudchess_lesson_session_v1');
    if (rawSession && rawSession.includes('"moves":["')) return true;
    const rawEndgame = ls.getItem('cloudchess_endgame_progress_v1');
    if (rawEndgame && rawEndgame.includes('"completedIds":["')) return true;
    const rawPos = ls.getItem('cloudchess_positional_progress_v1');
    if (rawPos && rawPos.includes('"completedIds":["')) return true;
    const rawPath = ls.getItem('cc_learning_path');
    if (rawPath && rawPath.startsWith('["')) return true;
    const rawHist = ls.getItem('cloudchess_history_v1');
    if (rawHist && rawHist.length > 20) return true;
  } catch {
    // ignore storage access errors
  }
  return false;
}
import type {
  Color,
  ColorPreference,
  CorrespondenceGameSummary,
  OpenRoomListing,
  SiteConfig,
  TimeControl,
  UserProfile,
} from '../../../shared/protocol';
import {
  buildOddsFen,
  CLOCK_ODDS_PRESETS,
  getOddsPresetLabel,
  ODDS_PRESETS,
  type ClockOddsId,
  type OddsPresetId,
} from '../../../shared/odds';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { useI18n } from '../i18n';
import {
  loadCoordBest,
  loadPuzzleStats,
  loadStormStats,
  todayIsoDate,
} from '../storage/training';
import { formatTimeControl } from '../utils/timeControl';
import { NavGlyph } from './NavGlyph';
import { TitleBadge } from './TitleBadge';

export type LobbySection = 'play' | 'open' | 'bot';

interface LobbyProps {
  profile: UserProfile | null;
  legacyAccount: boolean;
  authToken: string;
  section?: LobbySection;
  onChangeSection?: (s: LobbySection) => void;
  siteConfig?: SiteConfig | null;
  hideDesktopHeader?: boolean;
  isStandalone?: boolean;
  onlineFriendsCount: number;
  pendingRequestsCount: number;
  openRooms: OpenRoomListing[];
  correspondenceGames?: CorrespondenceGameSummary[];
  queueCounts: Record<string, number> | null;
  activeQueueKey: string | null;
  queueSearchRange: number | null;
  showInstallBtn: boolean;
  initialError?: string | null;
  onEnterRoom: (opts: { roomCode: string; name: string; spectate: boolean }) => void;
  onStartBot: (opts: import('./BotGameView').BotConfig) => void;
  onOpenPuzzles: (mode?: 'daily' | 'training' | 'storm') => void;
  onOpenLeaderboard: () => void;
  onOpenTournaments: () => void;
  onOpenClubs?: () => void;
  onOpenProfile?: () => void;
  activeTournamentsCount?: number;
  onOpenCoordinates: () => void;
  onOpenTv: () => void;
  onOpenLichess?: () => void;
  onOpenAnalysis: () => void;
  onOpenInsights?: () => void;
  onOpenOpenings?: () => void;
  onOpenLessons?: () => void;
  libraryVersion?: number;
  onOpenRepertoireReview?: () => void;
  onOpenMistakesRetry?: () => void;
  onAnalyzeGame?: (ctx: import('./AnalysisSandboxView').ReviewContext) => void;
  onOpenPositionalStudies?: (id?: string) => void;
  onOpenPuzzleTopic?: (theme: string) => void;
  onJoinQueue: (timeKey: string, tc: TimeControl) => void;
  onLeaveQueue: () => void;
  onRefreshOpenRooms: () => void;
  onOpenFriends: () => void;
  onOpenSettings: () => void;
  onOpenInstall: () => void;
  onOpenAdmin?: () => void;
  onOpenLicenses: () => void;
}

function clock(minutes: number, seconds: number) {
  return {
    key: `${minutes}+${seconds}`,
    label: `${minutes} + ${seconds}`,
    tc: { initialMs: minutes * 60_000, incrementMs: seconds * 1_000 },
  };
}

function daily(daysPerMove: 1 | 2 | 3) {
  return {
    key: `${daysPerMove}d`,
    label: String(daysPerMove),
    tc: { initialMs: daysPerMove * 86_400_000, incrementMs: 0, daysPerMove },
  };
}

const TEMPOS = {
  bullet: [clock(1, 0), clock(1, 1), clock(2, 1)],
  blitz: [clock(3, 0), clock(3, 2), clock(5, 0), clock(5, 3)],
  rapid: [clock(10, 0), clock(10, 5), clock(15, 10)],
  classical: [clock(30, 0), clock(30, 20)],
  daily: [daily(1), daily(2), daily(3)],
};
type Tempo = keyof typeof TEMPOS;
const TEMPO_LABELS = {
  bullet: { tr: 'Bullet', en: 'Bullet' },
  blitz: { tr: 'Yıldırım', en: 'Blitz' },
  rapid: { tr: 'Rapid', en: 'Rapid' },
  classical: { tr: 'Klasik', en: 'Classical' },
  daily: { tr: 'Günlük', en: 'Daily' },
};

function TempoIcon({speed}: {speed:Tempo}) {
  const Icon = {bullet:Rocket, blitz:Zap, rapid:Timer, classical:Clock, daily:Calendar}[speed];
  return <Icon aria-hidden="true" size={18}/>;
}

export function Lobby({
  profile,
  legacyAccount,
  authToken,
  section: controlledSection,
  onChangeSection,
  siteConfig,
  hideDesktopHeader = false,
  isStandalone = false,
  onlineFriendsCount,
  pendingRequestsCount,
  openRooms,
  correspondenceGames = [],
  queueCounts,
  activeQueueKey,
  queueSearchRange,
  showInstallBtn,
  initialError,
  onEnterRoom,
  onStartBot,
  onOpenPuzzles,
  onOpenLeaderboard,
  onOpenTournaments,
  onOpenClubs,
  onOpenProfile,
  activeTournamentsCount = 0,
  onOpenCoordinates,
  onOpenTv,
  onOpenLichess,
  onOpenAnalysis,
  onOpenInsights,
  onOpenOpenings,
  onOpenLessons,
  libraryVersion = 0,
  onOpenRepertoireReview,
  onOpenMistakesRetry,
  onAnalyzeGame,
  onOpenPositionalStudies,
  onOpenPuzzleTopic,
  onJoinQueue,
  onLeaveQueue,
  onRefreshOpenRooms,
  onOpenFriends,
  onOpenSettings,
  onOpenInstall,
  onOpenAdmin,
  onOpenLicenses,
}: LobbyProps) {
  const { t, lang } = useI18n();
  const [localSection, setLocalSection] = useState<LobbySection>('play');
  const section = controlledSection ?? localSection;
  const setSection = (next: LobbySection) => {
    setLocalSection(next);
    onChangeSection?.(next);
  };
  const [tempo, setTempo] = useState<Tempo>('blitz');
  const [tempoChoices, setTempoChoices] = useState({ bullet: 0, blitz: 3, rapid: 0, classical: 0, daily: 0 });
  const [customMode, setCustomMode] = useState(false);
  const [customMin, setCustomMin] = useState(7);
  const [customInc, setCustomInc] = useState(3);
  const timeChosen = useRef(false);
  useEffect(() => {
    const tc = siteConfig?.defaultTimeControl;
    if (!tc || timeChosen.current) return;
    for (const speed of ['bullet', 'blitz', 'rapid', 'classical'] as const) {
      const index = TEMPOS[speed].findIndex(item =>
        item.tc.initialMs === tc.initialMs && item.tc.incrementMs === tc.incrementMs);
      if (index >= 0) {
        setCustomMode(false);
        setTempo(speed);
        setTempoChoices(prev => ({ ...prev, [speed]: index }));
        return;
      }
    }
    setCustomMode(true);
    setCustomMin(tc.initialMs / 60000);
    setCustomInc(tc.incrementMs / 1000);
  }, [siteConfig?.defaultTimeControl.initialMs, siteConfig?.defaultTimeControl.incrementMs]);
  const preset = TEMPOS[tempo][tempoChoices[tempo]];
  const daysPerMove = !customMode && 'daysPerMove' in preset.tc ? preset.tc.daysPerMove : null;
  const [chess960Mode, setChess960Mode] = useState(false);
  const [chess960IndexInput, setChess960IndexInput] = useState('');
  const [colorPref, setColorPref] = useState<ColorPreference>('random');
  const [isPublic, setIsPublic] = useState(true);
  const [ratedRoom, setRatedRoom] = useState(true);
  const [customFen, setCustomFen] = useState('');
  const [roomOddsPreset, setRoomOddsPreset] = useState<OddsPresetId>('none');
  const [roomOddsColor, setRoomOddsColor] = useState<Color>('w');
  const [roomClockOdds, setRoomClockOdds] = useState<ClockOddsId | 'custom'>('none');
  const [roomClockStrongColor, setRoomClockStrongColor] = useState<Color>('w');
  const [customClockWhiteMin, setCustomClockWhiteMin] = useState<number>(1);
  const [customClockBlackMin, setCustomClockBlackMin] = useState<number>(5);
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(initialError || null);
  const [guestQuickNotice, setGuestQuickNotice] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (correspondenceGames.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [correspondenceGames.length]);

  useEffect(() => {
    if (authToken) setGuestQuickNotice(false);
  }, [authToken]);

  const customFenError = useMemo(() => {
    const trimmed = customFen.trim();
    if (!trimmed) return null;
    try {
      new Chess(trimmed);
      return null;
    } catch {
      return uiText('Geçersiz FEN konumu. Lütfen geçerli bir FEN gir.', 'Invalid FEN position. Please enter a valid FEN.');
    }
  }, [customFen]);

  const sortedCorrespondence = useMemo(() => {
    return [...correspondenceGames].sort((a, b) => {
      if (a.isMyTurn !== b.isMyTurn) return a.isMyTurn ? -1 : 1;
      return a.deadlineAt - b.deadlineAt;
    });
  }, [correspondenceGames]);

  const formatDeadline = (deadlineAt: number) => {
    const diff = deadlineAt - nowMs;
    if (diff <= 0) return uiText('Süre doldu', 'Expired');
    const mins = Math.floor(diff / 60_000);
    const hrs = Math.floor(mins / 60);
    const days = Math.floor(hrs / 24);
    if (days >= 1) return lang === 'en' ? `${days}d ${hrs % 24}h` : `${days}g ${hrs % 24}s`;
    if (hrs >= 1) return lang === 'en' ? `${hrs}h ${mins % 60}m` : `${hrs}s ${mins % 60}dk`;
    return lang === 'en' ? `${Math.max(1, mins)}m` : `${Math.max(1, mins)}dk`;
  };

  // Lichess Günün Bulmacası önizleme & veritabanı sayısı & yerel antrenman istatistikleri
  const [dailyRating, setDailyRating] = useState<number | null>(null);
  const [puzzleDbCount, setPuzzleDbCount] = useState<number>(12000);
  const puzzleStats = useMemo(() => loadPuzzleStats(), []);
  const stormStats = useMemo(() => loadStormStats(), []);
  const coordBest = useMemo(() => loadCoordBest(), []);
  const bestCoordOverall = Math.max(coordBest.white, coordBest.black, coordBest.random);
  const dailyDoneToday = puzzleStats.dailySolvedDate === todayIsoDate();

  useEffect(() => {
    if (initialError) setErr(initialError);
  }, [initialError]);

  const dailyCard = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const card = dailyCard.current;
    if (!card) return;
    const controller = new AbortController();
    const { signal } = controller;
    const stop = whenNear(card, () => {
      void import('../utils/lichessApi').then(({ fetchDailyPuzzle, loadPuzzleIndex }) => {
        if (signal.aborted) return;
        // A preview should never download an entire offline puzzle bucket.
        void fetchDailyPuzzle(signal, false).then(item => {
          if (item && !signal.aborted) setDailyRating(item.rating);
        }).catch(() => {});
        void loadPuzzleIndex().then(idx => {
          if (idx?.totalCount && !signal.aborted) setPuzzleDbCount(idx.totalCount);
        }).catch(() => {});
      }).catch(() => {});
    });
    return () => {
      stop();
      controller.abort();
    };
  }, [section]);

  const [shouldLoadStudyFocus, setShouldLoadStudyFocus] = useState(false);
  useEffect(() => {
    if (shouldLoadStudyFocus) return;
    let alive = true;
    const check = () => {
      if (!alive) return;
      if (hasLocalStudyHint()) {
        setShouldLoadStudyFocus(true);
        return;
      }
      void import('../storage/idb')
        .then((m) => m.hasStoredGamesOrRepertoire())
        .then((hasData) => {
          if (alive && hasData) setShouldLoadStudyFocus(true);
        })
        .catch(() => {});
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(check, { timeout: 600 });
      return () => {
        alive = false;
        w.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(check, 120);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [shouldLoadStudyFocus, libraryVersion]);

  const apiUrl = getWorkerApiUrl();
  const displayName = profile?.username || localStorage.getItem('chess_username') || t('lobby.playerDefault');

  const getSelectedTimeControl = (): { key: string; tc: TimeControl } => {
    if (!customMode) return preset;
    const m = Math.max(1, Math.min(120, Math.round(customMin || 5)));
    const inc = Math.max(0, Math.min(120, Math.round(customInc || 0)));
    return clock(m, inc);
  };

  const hasRoomHandicap = roomOddsPreset !== 'none' || (daysPerMove === null && roomClockOdds !== 'none');

  const handleCreateRoom = async () => {
    if (customFenError) {
      setErr(customFenError);
      return;
    }
    setLoading(true);
    setErr(null);
    setGuestQuickNotice(false);
    try {
      const { tc } = getSelectedTimeControl();
      const parsed960 =
        chess960Mode && !customFen.trim() && roomOddsPreset === 'none' && chess960IndexInput.trim() !== ''
          ? Math.max(0, Math.min(959, Math.round(Number(chess960IndexInput))))
          : undefined;
      const oddsFen =
        !customFen.trim() && roomOddsPreset !== 'none'
          ? buildOddsFen(roomOddsPreset, roomOddsColor)
          : undefined;
      const effectiveInitialFen = customFen.trim() || oddsFen || undefined;
      const clockPreset =
        daysPerMove === null && roomClockOdds !== 'none' && roomClockOdds !== 'custom'
          ? CLOCK_ODDS_PRESETS.find((c) => c.id === roomClockOdds)
          : undefined;
      const isCustomClock = daysPerMove === null && roomClockOdds === 'custom';
      const clampMinMs = (m: number) => Math.max(30_000, Math.min(3_600_000, Math.round((Number.isFinite(m) ? m : 1) * 60_000)));
      const whiteInitialMs = isCustomClock
        ? clampMinMs(customClockWhiteMin)
        : clockPreset
          ? roomClockStrongColor === 'w'
            ? clockPreset.strongMs
            : clockPreset.weakMs
          : undefined;
      const blackInitialMs = isCustomClock
        ? clampMinMs(customClockBlackMin)
        : clockPreset
          ? roomClockStrongColor === 'b'
            ? clockPreset.strongMs
            : clockPreset.weakMs
          : undefined;

      const res = await fetch(`${apiUrl}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          initialMs: clockPreset ? Math.max(clockPreset.strongMs, clockPreset.weakMs) : tc.initialMs,
          incrementMs: clockPreset ? clockPreset.incrementMs : tc.incrementMs,
          ...(whiteInitialMs !== undefined && blackInitialMs !== undefined
            ? { whiteInitialMs, blackInitialMs }
            : {}),
          daysPerMove: daysPerMove ?? undefined,
          chess960: chess960Mode && !effectiveInitialFen ? true : undefined,
          chess960Index:
            parsed960 !== undefined && Number.isFinite(parsed960) ? parsed960 : undefined,
          colorPref,
          isPublic,
          rated: ratedRoom,
          initialFen: effectiveInitialFen,
          hostName: displayName,
        }),
      });
      const data = (await res.json().then(localizeResult)) as { roomCode?: string; error?: string };
      if (!res.ok || !data.roomCode) {
        throw new Error(data.error || uiText("Oda oluşturulamadı.", "Could not create room."));
      }
      onEnterRoom({
        roomCode: data.roomCode,
        name: displayName,
        spectate: false,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : uiText("Sunucu bağlantı hatası", "Server connection failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCode = async (spectate: boolean, explicitCode?: string) => {
    const invite = parseRoomInvite(explicitCode ?? joinCode);
    if (!invite) {
      setErr(uiText('Geçerli bir oda kodu veya CloudChess davet bağlantısı gir.', 'Enter a valid room code or CloudChess invite link.'));
      return;
    }
    const { code } = invite;
    spectate = spectate || invite.spectate;

    setLoading(true);
    setErr(null);
    try {
      const savedToken = localStorage.getItem(`chess_token_${code}`) || '';
      const query = spectate ? '?spectate=1' : '';

      const res = await fetch(`${apiUrl}/api/rooms/${code}/check${query}`, {
        headers: savedToken ? { 'X-Room-Token': savedToken } : undefined,
      });
      const data = (await res.json().then(localizeResult)) as {
        ok: boolean;
        isFull?: boolean;
        canRejoin?: boolean;
        error?: string;
      };
      if (!data.ok) {
        setErr(data.error || uiText("Oda bulunamadı.", "Room not found."));
        return;
      }

      onEnterRoom({
        roomCode: code,
        name: displayName,
        spectate: spectate || Boolean(data.isFull && !data.canRejoin),
      });
    } catch {
      setErr(uiText("Sunucuya ulaşılamadı.", "Could not reach the server."));
    } finally {
      setLoading(false);
    }
  };

  const followLink = (event: React.MouseEvent<HTMLAnchorElement>, navigate?: () => void) => {
    if (!navigate || event.button !== 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    navigate();
  };

  const roomOnly = daysPerMove !== null || chess960Mode || hasRoomHandicap || !!customFen.trim();
  const handleQuickQueue = () => {
    if (activeQueueKey) return onLeaveQueue();
    if (roomOnly) {
      void handleCreateRoom();
      return;
    }
    const { key, tc } = getSelectedTimeControl();
    if (!authToken) {
      setGuestQuickNotice(true);
      return;
    }
    setGuestQuickNotice(false);
    onJoinQueue(key, tc);
  };

  const selectedTime = getSelectedTimeControl();
  const selectedTimeLabel =
    daysPerMove !== null ? `${daysPerMove}${lang === 'en' ? 'd' : 'g'}` : selectedTime.key;
  const waitingRoomsCount = openRooms.filter((r) => r.status === 'waiting').length;
  const totalQueued = Object.values(queueCounts ?? {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const isAdmin = profile?.role === 'admin';
  const siteName = siteConfig?.siteName || 'CloudChess';
  const heroTitle = siteConfig?.heroTitle || uiText('Sıra sende', 'Your move');
  const heroSubtitle = siteConfig?.heroSubtitle?.trim() || '';

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      {/* Üst gezinme — masaüstünde AppShell sol çubuğu olduğu için yalnızca mobilde görünür */}
      <header
        className={`w-full border-b border-cizgi bg-yuzey/95 backdrop-blur sticky top-0 z-20 ${
          hideDesktopHeader ? 'md:hidden' : ''
        } ${isStandalone ? 'pt-[env(safe-area-inset-top)]' : ''}`}
      >
        <div className="max-w-[1024px] mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/art/app-icon.webp"
              alt={siteName}
              width={32}
              height={32}
              className="w-8 h-8 rounded-xl object-cover object-center shrink-0 shadow-xs"
            />
            <div className="min-w-0">
              <span className="logo block text-sm font-extrabold tracking-tight leading-none text-metin truncate">
                {siteName}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                <TitleBadge title={profile?.title} size="xs" />
                <span className="text-[11px] text-metin-soluk truncate font-mono">
                  {profile ? profile.handle : displayName}
                </span>
                {profile && (
                  <span className="text-[11px] font-mono font-semibold text-ana shrink-0 tabular">
                    • {profile.rating.rating}
                    {profile.rating.rd > 110 ? '?' : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isAdmin && onOpenAdmin && (
              <button
                id="btn-admin-panel"
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-safran hover:opacity-90 text-safran-ustu font-bold touch-manipulation"
                title={uiText("GM Yönetim Merkezi", "GM admin center")}
              >
                <NavGlyph name="admin" active className="w-4 h-4" />
                <span className="hidden sm:inline">{uiText("Yönetim", "Admin")}</span>
              </button>
            )}

            {showInstallBtn && (
              <button
                type="button"
                onClick={onOpenInstall}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-safran/20 border border-safran/50 text-metin hover:bg-safran/30 font-semibold touch-manipulation"
                title={uiText("Ana Ekrana Ekle", "Add to Home Screen")}
              >
                <NavGlyph name="install" className="w-4 h-4 text-ana" />
                <span className="hidden sm:inline">{uiText("Yükle", "Install")}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenFriends}
              className="relative inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors touch-manipulation"
              title={t('nav.friends')}
            >
              <NavGlyph name="friends" className="w-4 h-4 text-metin" />
              {onlineFriendsCount > 0 && (
                <span className="font-mono text-[10px] text-ana tabular">{onlineFriendsCount}</span>
              )}
              {pendingRequestsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-safran text-safran-ustu text-[10px] font-bold flex items-center justify-center">
                  {pendingRequestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors touch-manipulation"
              title={t('nav.settings')}
              aria-label={t('nav.settings')}
            >
              <NavGlyph name="settings" className="w-4 h-4 text-metin" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1024px] mx-auto px-3.5 py-4 sm:py-5 space-y-4">
        {err && (
          <div role="alert" className="fixed top-16 inset-x-3 mx-auto z-50 max-w-md p-3 flex items-center justify-between gap-3 rounded-xl bg-yuzey shadow-xl border border-tehlike text-sm text-metin">
            <span>{err}</span>
            <button type="button" className="text-ana p-2 font-semibold" onClick={() => setErr(null)}>{uiText('Kapat', 'Close')}</button>
          </div>
        )}
        {/* Mobil Oyun Modu Seçici — masaüstünde gizli (sol yan panel tek gezinme kaynağı) */}
        <div className="play-switch md:hidden grid grid-cols-3 [&>button]:min-h-11 gap-1.5 p-1 rounded-2xl bg-yuzey border border-cizgi text-xs font-semibold">
          <button
            aria-pressed={section === 'play'}
            type="button"
            onClick={() => setSection('play')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors touch-manipulation ${
              section === 'play'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <NavGlyph name="play" active={section === 'play'} className="w-4 h-4" />
            <span>{t('lobby.tabQuick')}</span>
          </button>
          <button
            aria-pressed={section === 'open'}
            type="button"
            onClick={() => {
              setSection('open');
              onRefreshOpenRooms();
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors touch-manipulation ${
              section === 'open'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <NavGlyph name="open" active={section === 'open'} className="w-4 h-4" />
            <span>{t('lobby.tabOpen')}</span>
            {waitingRoomsCount > 0 && (
              <span
                className={`px-1.5 rounded-full text-[10px] font-mono ${
                  section === 'open'
                    ? 'bg-ana-ustu/20 text-ana-ustu'
                    : 'bg-ana/20 text-ana'
                }`}
              >
                {waitingRoomsCount}
              </span>
            )}
          </button>
          <button
            aria-pressed={section === 'bot'}
            type="button"
            onClick={() => setSection('bot')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors touch-manipulation ${
              section === 'bot'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <NavGlyph name="bot" active={section === 'bot'} className="w-4 h-4" />
            <span>{t('lobby.tabBot')}</span>
          </button>
        </div>

        {/* 1. OYNA ANA EKRANI */}
        {section === 'play' && (
          <>
            <section className="play-cover">
              <img src="/art/lobby/knight.svg" className="play-landscape" fetchPriority="high" alt="" width="580" height="330" />
              <div className="play-intro">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button className="play-summary" type="button" onClick={() => {
                    setSection('open');
                    onRefreshOpenRooms();
                  }}>
                    <Globe size={14} />
                    {waitingRoomsCount} {t('lobby.openRooms')}
                    {queueCounts && <span>· {totalQueued} {t('lobby.inQueue')}</span>}
                    <span aria-hidden="true">→</span>
                  </button>
                  {activeTournamentsCount > 0 && (
                    <button
                      type="button"
                      onClick={onOpenTournaments}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-safran/15 border border-safran/40 text-safran text-[11px] font-bold hover:bg-safran/25 transition-colors"
                    >
                      <span>{activeTournamentsCount} {lang === 'en' ? 'live tournaments' : 'aktif turnuva'}</span>
                    </button>
                  )}
                  {onlineFriendsCount > 0 && (
                    <button
                      type="button"
                      onClick={onOpenFriends}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ana/15 border border-ana/35 text-ana text-[11px] font-bold hover:bg-ana/25 transition-colors"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-ana" />
                      <span>{onlineFriendsCount} {lang === 'en' ? 'friends online' : 'arkadaş çevrimiçi'}</span>
                    </button>
                  )}
                </div>
                <h1>{heroTitle}</h1>
                {heroSubtitle && <p className="mb-3 text-sm">{heroSubtitle}</p>}
                <button
                  type="button"
                  disabled={!activeQueueKey && roomOnly && loading}
                  onClick={handleQuickQueue}
                  className={`btn-tok ${
                    activeQueueKey ? 'btn-tehlike' : 'btn-tok-ana'
                  } max-w-full inline-flex items-center justify-center gap-2 text-sm touch-manipulation`}
                >
                  <Zap className="w-4 h-4" />
                  {activeQueueKey
                    ? `${t('lobby.searching')} ${activeQueueKey} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
                    : roomOnly
                      ? `${t('lobby.createRoom')} (${chess960Mode ? '960' : selectedTimeLabel})`
                      : `${t('lobby.quickMatch')} (${selectedTimeLabel})`}
                </button>

                {guestQuickNotice && !authToken && (
                  <div
                    role="status"
                    className="mt-2.5 p-2.5 rounded-xl bg-zemin border border-safran/50 text-xs space-y-2 text-left"
                  >
                    <p className="text-metin">
                      {lang === 'en'
                        ? 'Rated Quick Match requires a free account. You can sign in or create an open room right away as a guest.'
                        : 'Puanlı Hızlı Eşleştirme ücretsiz hesap gerektirir. Giriş yapabilir veya misafir olarak hemen açık oda kurabilirsin.'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setGuestQuickNotice(false);
                          onOpenFriends();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-ana text-ana-ustu font-semibold"
                      >
                        {lang === 'en' ? 'Sign in / Create account' : 'Giriş yap / Hesap oluştur'}
                      </button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void handleCreateRoom()}
                        className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-semibold"
                      >
                        {lang === 'en' ? `Create open room (${selectedTimeLabel})` : `Açık oda kur (${selectedTimeLabel})`}
                      </button>
                    </div>
                  </div>
                )}

                {profile ? (
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={onOpenFriends}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 transition-colors"
                    >
                      <TitleBadge title={profile.title} size="xs" />
                      <span className="font-mono font-semibold text-metin">{profile.handle}</span>
                      <span className="font-mono font-bold text-ana tabular">
                        {profile.rating.rating}
                        {profile.rating.rd > 110 ? '?' : ''}
                      </span>
                    </button>
                    {onOpenProfile && (
                      <button
                        type="button"
                        onClick={onOpenProfile}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana/10 border border-ana/35 hover:border-ana text-ana font-semibold transition-colors"
                        title={t('lobby.myStatsTitle')}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{t('lobby.myStats')}</span>
                      </button>
                    )}
                    {isAdmin && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-safran text-safran-ustu font-bold hover:opacity-95"
                      >
                        <Shield className="w-3.5 h-3.5" /> {uiText("Yönetim", "Admin")}
                      </button>
                    )}
                    {legacyAccount && (
                      <button onClick={onOpenFriends} className="text-left text-xs text-safran font-semibold hover:underline">
                        {lang === 'en' ? 'Protect your account · Set up sign-in →' : 'Hesabını koru · Giriş yöntemi ekle →'}
                      </button>
                    )}
                  </div>
                ) : (
                  <button type="button" onClick={onOpenFriends} className="play-signin">
                    {lang === 'en' ? 'Sign in or create a free account' : 'Giriş yap veya ücretsiz hesap oluştur'}
                  </button>
                )}
              </div>
              <nav className="play-links">
                <a href="/analysis" onClick={(e) => followLink(e, onOpenAnalysis)} className="inline-flex items-center justify-center gap-2 text-sm">
                  <NavGlyph name="analysis" className="hidden min-[390px]:inline-block w-4 h-4 shrink-0" />
                  {lang === 'en' ? 'Review a game' : 'Maçımı analiz et'}
                </a>
                <a href="/insights" onClick={(e) => followLink(e, onOpenInsights)} className="inline-flex items-center justify-center gap-2 text-sm">
                  <NavGlyph name="insights" className="w-4 h-4 shrink-0" />
                  {t('nav.insights')}
                </a>
                {onOpenLichess && (
                  <button
                    type="button"
                    onClick={onOpenLichess}
                    className="inline-flex items-center justify-center gap-2 text-sm"
                  >
                    <NavGlyph name="lichess" className="w-4 h-4 text-metin shrink-0" /> {t('lobby.playLichess')}
                  </button>
                )}
              </nav>
            </section>

            {/* Aktif Yazışmalı Maçların */}
            {sortedCorrespondence.length > 0 && (
              <section className="kart p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-metin">
                    <Calendar className="w-3.5 h-3.5 text-ana" />
                    {t('lobby.correspondenceHeading')} ({sortedCorrespondence.length})
                  </span>
                  <span className="text-[10px] font-mono text-metin-soluk">{uiText("Yazışmalı", "Correspondence")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {sortedCorrespondence.map((g) => {
                    const opp = g.myColor === 'w' ? g.blackHandle : g.whiteHandle;
                    const urgent = g.isMyTurn && g.deadlineAt - nowMs < 6 * 3_600_000;
                    return (
                      <button
                        key={g.roomCode}
                        type="button"
                        onClick={() =>
                          onEnterRoom({ roomCode: g.roomCode, name: displayName, spectate: false })
                        }
                        className={`p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 text-xs ${
                          urgent
                            ? 'bg-tehlike/10 border-tehlike/55 hover:border-tehlike'
                            : g.isMyTurn
                              ? 'bg-ana/10 border-ana/45 hover:border-ana'
                              : 'bg-zemin border-cizgi hover:border-ana/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-metin truncate">vs {opp}</div>
                          <div className="text-[10px] font-mono text-metin-soluk">
                            {g.roomCode} • {g.daysPerMove}{uiText("g/hamle •", "d/move •")} {g.ply} {uiText("hamle", "moves")}
                          </div>
                          {g.deadlineAt > 0 && (
                            <div className={`text-[10px] font-mono font-semibold mt-0.5 ${urgent ? 'text-tehlike' : 'text-safran'}`}>
                              ⏱ {formatDeadline(g.deadlineAt)}
                            </div>
                          )}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                            g.isMyTurn
                              ? 'bg-ana text-ana-ustu'
                              : 'bg-yuzey-2 text-metin-soluk'
                          }`}
                        >
                          {g.isMyTurn ? t('lobby.yourTurn') : t('lobby.waitingOpp')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Hızlı Eşleştirme + Oda Kur + Oda Koduyla Katıl */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
              <div className="match-settings kart p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-metin">{t('lobby.timeAndRoom')}</h2>
                  <button
                    type="button"
                    onClick={() => { timeChosen.current = true; setCustomMode((v) => !v); }}
                    className="inline-flex items-center gap-1 text-[11px] text-ana font-medium hover:underline"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {customMode ? t('lobby.presets') : t('lobby.customTime')}
                  </button>
                </div>

                {!customMode ? (
                  <div className="space-y-3">
                    <div role="group" aria-label={lang === 'en' ? 'Game speed' : 'Oyun temposu'}
                      className="grid grid-cols-5 gap-1 rounded-xl border border-cizgi bg-zemin p-1">
                      {(Object.keys(TEMPOS) as Tempo[]).map((speed) => (
                        <button
                          key={speed}
                          type="button"
                          aria-pressed={speed === tempo}
                          onClick={() => { timeChosen.current = true; setTempo(speed); }}
                          className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] sm:text-xs font-bold transition-colors sm:flex-row sm:gap-1 ${
                            speed === tempo ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:bg-yuzey-2 hover:text-metin'
                          }`}
                        >
                          <TempoIcon speed={speed}/>
                          {TEMPO_LABELS[speed][lang]}
                        </button>
                      ))}
                    </div>
                    <div role="group" aria-label={TEMPO_LABELS[tempo][lang]} className="flex gap-1.5">
                      {TEMPOS[tempo].map((option, idx) => {
                        const active = option.key === preset.key;
                        const count = queueCounts?.[option.key] ?? 0;
                        return (
                          <button
                            key={option.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => { timeChosen.current = true; setTempoChoices((prev) => ({ ...prev, [tempo]: idx })); }}
                            className={`relative min-h-11 flex-1 rounded-xl border py-2 text-center font-mono text-sm font-bold transition-colors ${
                              active ? 'bg-safran text-safran-ustu border-safran' : 'bg-zemin text-metin border-cizgi hover:border-safran'
                            }`}
                          >
                            {option.label}
                            {tempo === 'daily' && <span className="block text-[10px] font-medium">{t('lobby.dayPerMove')}</span>}
                            {count > 0 && (
                              <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-ana text-ana-ustu text-[9px]">
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <p aria-live="polite" className="text-xs text-metin-soluk">
                      {daysPerMove !== null
                        ? (lang === 'en' ? 'Daily games are played in a room.' : 'Günlük oyunlar oda kurularak oynanır.')
                        : lang === 'en'
                          ? `${preset.tc.initialMs / 60_000} min per player · ${preset.tc.incrementMs ? '+' + preset.tc.incrementMs / 1000 + ' sec per move' : 'No increment'}`
                          : `Oyuncu başına ${preset.tc.initialMs / 60_000} dk · ${preset.tc.incrementMs ? 'Hamle başına +' + preset.tc.incrementMs / 1000 + ' sn' : 'Artırmasız'}`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 bg-zemin p-3 rounded-xl border border-cizgi">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[11px] text-metin-soluk">{t('lobby.minutes')}</label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={customMin}
                          onChange={(e) => setCustomMin(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin text-sm font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] text-metin-soluk">{t('lobby.incrementSec')}</label>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          value={customInc}
                          onChange={(e) => setCustomInc(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin text-sm font-mono"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-safran">
                      {lang === 'en'
                        ? 'Custom clocks match only players with the exact same time control — creating an open room is usually faster.'
                        : 'Özel süreler yalnızca aynı süreyi seçenlerle eşleşir — açık oda kurmak genellikle daha hızlıdır.'}
                    </p>
                  </div>
                )}

                {/* Renk seçimi + Açık Lobi / Puanlı-Puansız anahtarları */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-metin-soluk">{t('lobby.pieceColor')}</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'w', label: t('lobby.white') },
                          { id: 'random', label: t('lobby.random') },
                          { id: 'b', label: t('lobby.black') },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={colorPref === opt.id}
                          onClick={() => setColorPref(opt.id)}
                          className={`min-h-11 py-1.5 rounded-lg border text-xs font-medium transition-colors touch-manipulation ${
                            colorPref === opt.id
                              ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          <span aria-hidden="true" className={`side-chip side-${opt.id}`}/>{opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-zemin border border-cizgi">
                      <div>
                        <div className="text-xs font-medium text-metin">
                          {lang === 'en' ? 'Rated game' : 'Puanlı maç'}
                        </div>
                        <div className="text-[10px] text-metin-soluk">
                          {ratedRoom
                            ? lang === 'en'
                              ? 'Affects Glicko-2 rating · takebacks disabled'
                              : 'Glicko-2 puanını etkiler · geri alma kapalı'
                            : lang === 'en'
                              ? 'Casual · unrated, takebacks allowed'
                              : 'Puansız (Casual) · geri alma serbest'}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={ratedRoom}
                        aria-label={lang === 'en' ? 'Rated game' : 'Puanlı maç'}
                        onClick={() => setRatedRoom((v) => !v)}
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                          ratedRoom ? 'bg-ana' : 'bg-cizgi'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-zemin shadow-xs transition-transform ${
                            ratedRoom ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-zemin border border-cizgi">
                      <div>
                        <div className="text-xs font-medium text-metin">{t('lobby.showOpenRooms')}</div>
                        <div className="text-[10px] text-metin-soluk">{t('lobby.showOpenRoomsDesc')}</div>
                      </div>
                      <button
                        type="button"
                        role="switch" aria-checked={isPublic} aria-label={t('lobby.showOpenRooms')}
                        onClick={() => setIsPublic((v) => !v)}
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                          isPublic ? 'bg-ana' : 'bg-cizgi'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-zemin shadow-xs transition-transform ${
                            isPublic ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                <details className="advanced-room">
                  <summary className="cursor-pointer py-1.5 text-xs font-semibold text-metin">
                    {lang === 'en' ? 'Advanced room settings' : 'Gelişmiş oda ayarları'}
                    <span className="ml-2 text-[11px] text-metin-soluk">
                      {customFen.trim() ? 'FEN' : chess960Mode && roomOddsPreset === 'none' ? 'Chess960' : t('lobby.standard')}
                      {hasRoomHandicap && (lang === 'en' ? ' · Handicap' : ' · Handikap')}
                    </span>
                  </summary>
                  <div className="pt-2 space-y-3">
                    {/* Varyant seçimi: Standart / Chess960 */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-zemin border border-cizgi">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="text-metin-soluk">{t('lobby.variant')}:</span>
                        <button
                          type="button"
                          onClick={() => setChess960Mode(false)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                            !chess960Mode
                              ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                              : 'bg-transparent border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          {t('lobby.standard')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setChess960Mode(true);
                            setRoomOddsPreset('none');
                            setCustomFen('');
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                            chess960Mode
                              ? 'bg-safran/20 border-safran/55 text-safran font-semibold'
                              : 'bg-transparent border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          Chess960
                        </button>
                      </div>
                      {chess960Mode && !customFen.trim() && roomOddsPreset === 'none' && (
                        <p className="text-xs text-safran" role="status">
                          {lang === 'en'
                            ? 'Limited castling. Only positions with the king on e and rooks on a and h allow castling (18 of 960).'
                            : 'Rok kısıtlı. Yalnızca şah e, kaleler a ve h sütunlarındayken rok yapılabilir (960 dizilimden 18’i).'}
                        </p>
                      )}
                      {chess960Mode && !customFen.trim() && (
                        <input
                          type="number"
                          min={0}
                          max={959}
                          value={chess960IndexInput}
                          onChange={(e) => setChess960IndexInput(e.target.value)}
                          placeholder={t('lobby.chess960Placeholder')}
                          className="w-52 max-w-full px-2.5 py-1 rounded-lg bg-yuzey border border-cizgi font-mono text-[11px] text-metin focus:outline-none focus:border-ana"
                        />
                      )}
                    </div>

                    {/* İsteğe bağlı özel başlangıç FEN */}
                    <details className="text-xs">
                      <summary className="cursor-pointer text-metin-soluk hover:text-metin select-none">
                        {t('lobby.customFenSummary')}
                      </summary>
                      <input
                        value={customFen}
                        onChange={(e) => {
                          setCustomFen(e.target.value);
                          if (e.target.value.trim()) {
                            setChess960Mode(false);
                            setRoomOddsPreset('none');
                          }
                        }}
                        placeholder={t('lobby.customFenPlaceholder')}
                        className={`mt-2 w-full px-3 py-2 rounded-xl bg-zemin border font-mono text-xs text-metin focus:outline-none ${
                          customFenError ? 'border-tehlike' : 'border-cizgi focus:border-ana'
                        }`}
                      />
                      {customFenError && (
                        <p role="alert" className="mt-1 text-[11px] text-tehlike font-medium">
                          {customFenError}
                        </p>
                      )}
                    </details>

                    {/* İsteğe bağlı Avantaj / Handikap */}
                    <details className="text-xs">
                      <summary className="cursor-pointer text-metin-soluk hover:text-metin select-none flex items-center gap-1.5">
                        <span>{t('odds.title')}</span>
                        {hasRoomHandicap && (
                          <span className="px-1.5 py-0.5 rounded bg-safran/20 text-safran text-[10px] font-semibold">
                            {uiText("Aktif", "Active")}
                          </span>
                        )}
                      </summary>
                      <div className="mt-2 p-3 rounded-xl bg-zemin border border-cizgi space-y-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-metin">{t('odds.material')}</span>
                            <div className="flex items-center gap-1">
                              {(['w', 'b'] as const).map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setRoomOddsColor(c)}
                                  className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                                    roomOddsColor === c
                                      ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                                      : 'border-cizgi text-metin-soluk'
                                  }`}
                                >
                                  {c === 'w' ? t('odds.whiteGives') : t('odds.blackGives')}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                            {ODDS_PRESETS.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setRoomOddsPreset(p.id);
                                  if (p.id !== 'none') {
                                    setChess960Mode(false);
                                    setCustomFen('');
                                  }
                                }}
                                title={lang === 'en' ? p.descEn : p.descTr}
                                className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                                  roomOddsPreset === p.id
                                    ? 'bg-safran/20 border-safran/60 text-safran font-semibold'
                                    : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                                }`}
                              >
                                {lang === 'en' ? p.labelEn : p.labelTr}
                              </button>
                            ))}
                          </div>
                        </div>

                        {daysPerMove === null && (
                          <div className="space-y-1.5 pt-2 border-t border-cizgi">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-metin">{t('odds.clock')}</span>
                              <div className="flex items-center gap-1">
                                {(['w', 'b'] as const).map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => setRoomClockStrongColor(c)}
                                    className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                                      roomClockStrongColor === c
                                        ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                                        : 'border-cizgi text-metin-soluk'
                                    }`}
                                  >
                                    {c === 'w' ? t('odds.whiteGives') : t('odds.blackGives')}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                              {CLOCK_ODDS_PRESETS.map((c) => (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => setRoomClockOdds(c.id)}
                                  className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                                    roomClockOdds === c.id
                                      ? 'bg-ana/15 border-ana/60 text-ana font-semibold'
                                      : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                                  }`}
                                >
                                  {lang === 'en' ? c.labelEn : c.labelTr}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setRoomClockOdds('custom')}
                                className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                                  roomClockOdds === 'custom'
                                    ? 'bg-safran/20 border-safran/60 text-safran font-semibold'
                                    : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                                }`}
                              >
                                {lang === 'en' ? 'Custom' : 'Özel'}
                              </button>
                            </div>
                            {roomClockOdds === 'custom' && (
                              <div className="grid grid-cols-2 gap-2 pt-1.5">
                                <label className="space-y-0.5 text-[10px] font-semibold text-metin-soluk">
                                  <span>{lang === 'en' ? 'White (min)' : 'Beyaz (dk)'}</span>
                                  <input
                                    type="number"
                                    min={0.5}
                                    max={60}
                                    step={0.5}
                                    value={customClockWhiteMin}
                                    onChange={(e) => setCustomClockWhiteMin(Math.max(0.5, Math.min(60, Number(e.target.value) || 0.5)))}
                                    className="w-full px-2 py-1 rounded-lg bg-yuzey border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-ana"
                                  />
                                </label>
                                <label className="space-y-0.5 text-[10px] font-semibold text-metin-soluk">
                                  <span>{lang === 'en' ? 'Black (min)' : 'Siyah (dk)'}</span>
                                  <input
                                    type="number"
                                    min={0.5}
                                    max={60}
                                    step={0.5}
                                    value={customClockBlackMin}
                                    onChange={(e) => setCustomClockBlackMin(Math.max(0.5, Math.min(60, Number(e.target.value) || 0.5)))}
                                    className="w-full px-2 py-1 rounded-lg bg-yuzey border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-ana"
                                  />
                                </label>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </details>

                  </div>
                </details>
                {/* Oda Oluşturma Aksiyonu (Hızlı Eşleştirme üstteki ana kapakta) */}
                <div className="setup-actions flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                  {roomOnly && !activeQueueKey ? (
                    <p className="text-xs text-metin-soluk">{t('lobby.startWithRoomHint')}</p>
                  ) : (
                    <p className="text-xs text-metin-soluk">
                      {lang === 'en'
                        ? `Create a shareable room (${selectedTimeLabel}) or use Quick Match above.`
                        : `Paylaşılabilir oda kur (${selectedTimeLabel}) veya yukarıdan Hızlı Eşleştir.`}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCreateRoom}
                    className={`btn-tok ${roomOnly ? 'btn-tok-ana' : 'btn-ikincil'} flex items-center justify-center gap-2 text-sm shrink-0 touch-manipulation`}
                  >
                    <Plus className="w-4 h-4" />
                    {loading ? '...' : `${t('lobby.createRoom')} (${selectedTimeLabel})`}
                  </button>
                </div>
              </div>

              {/* Sağ kutu: Kod ile Odaya Katıl */}
              <div className="kart join-panel">
                <img src="/art/lobby/pair.svg" width="360" height="132" alt="" />
                <div>
                  <h2 className="text-sm font-semibold text-metin">{t('lobby.joinWithCode')}</h2>
                  <p className="text-[11px] text-metin-soluk mt-0.5">
                    {t('lobby.joinWithCodeDesc')}
                  </p>
                </div>

                <input
                  aria-label={t('lobby.joinWithCode')}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !loading && !e.repeat) void handleJoinCode(false); }}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  autoCapitalize="none" spellCheck={false}
                  placeholder={t('lobby.joinCodePlaceholder')}
                  className="w-full px-3 py-2.5 rounded-xl bg-zemin border border-cizgi text-sm font-mono text-center text-metin focus:outline-none focus:border-ana"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleJoinCode(false)}
                    className="btn-tok btn-tok-ana text-xs whitespace-nowrap px-2 touch-manipulation"
                  >
                    {t('lobby.joinPlayer')}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleJoinCode(true)}
                    className="btn-tok btn-ikincil flex items-center justify-center gap-1.5 text-xs whitespace-nowrap px-2 touch-manipulation"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" /> {t('lobby.spectate')}
                  </button>
                </div>
              </div>
            </div>

            {shouldLoadStudyFocus && (
              <Suspense fallback={null}>
                <StudyFocusStrip
                  profile={profile}
                  libraryVersion={libraryVersion}
                  onOpenRepertoireReview={onOpenRepertoireReview}
                  onOpenMistakesRetry={onOpenMistakesRetry}
                  onAnalyzeGame={onAnalyzeGame}
                  onOpenLessons={(tab, id) => {
                    if (tab === 'positional' && onOpenPositionalStudies) onOpenPositionalStudies(id);
                    else onOpenLessons?.();
                  }}
                  onOpenPuzzleTopic={onOpenPuzzleTopic}
                />
              </Suspense>
            )}


            <LobbyExtrasSections
              dailyCard={dailyCard}
              onOpenOpenings={onOpenOpenings}
              onOpenLessons={onOpenLessons}
              onOpenPuzzles={onOpenPuzzles}
              onOpenCoordinates={onOpenCoordinates}
              onOpenAnalysis={onOpenAnalysis}
              onOpenTv={onOpenTv}
              onOpenLichess={onOpenLichess}
              onOpenTournaments={onOpenTournaments}
              onOpenClubs={onOpenClubs}
              onOpenLeaderboard={onOpenLeaderboard}
              activeTournamentsCount={activeTournamentsCount}
              stormStats={stormStats}
              puzzleStats={puzzleStats}
              dailyDoneToday={dailyDoneToday}
              dailyRating={dailyRating}
              puzzleDbCount={puzzleDbCount}
              bestCoordOverall={bestCoordOverall}
            />
          </>
        )}

        {/* 2. AÇIK ODALAR & CANLI MAÇLAR (Odaklı Görünüm) */}
        {section === 'open' && (
          <Suspense fallback={<div className="kart p-6 text-center text-xs text-metin-soluk">{uiText('Yükleniyor…', 'Loading…')}</div>}>
            <OpenRoomsSection
              openRooms={openRooms}
              joinCode={joinCode}
              onJoinCodeChange={setJoinCode}
              loading={loading}
              onJoinCode={handleJoinCode}
              onRefreshOpenRooms={onRefreshOpenRooms}
              onGoToPlay={() => setSection('play')}
            />
          </Suspense>
        )}

        {/* 3. MAİA-3 KİŞİLİKLİ BOTLAR (Odaklı Görünüm) */}
        {section === 'bot' && (
          <Suspense fallback={<div className="kart p-6 text-center text-xs text-metin-soluk">{uiText('Yükleniyor…', 'Loading…')}</div>}>
            <BotPlaySection onStartBot={onStartBot} />
          </Suspense>
        )}

      </main>

      <footer
        className={`border-t border-cizgi py-3 px-4 ${isStandalone ? 'hidden md:block' : ''}`}
      >
        <div className="max-w-[1024px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-metin-soluk">
          <span>
            {siteName} v5 • {t('lobby.footerLicense')}
          </span>
          <button
            type="button"
            onClick={onOpenLicenses}
            className="inline-flex items-center gap-1.5 text-metin-soluk hover:text-ana transition-colors"
          >
            <Scale className="w-3.5 h-3.5" /> {t('lobby.licenses')}
          </button>
        </div>
      </footer>
    </div>
  );
}
