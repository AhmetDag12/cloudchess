import { localizeResult } from '../i18n/serverMessages';
import { uiText, isEnglish } from '../i18n/language.ts';
import { frameStyle, type Career } from '../../../shared/career';
import { CareerPanel } from './CareerPanel';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Crosshair,
  Eye,
  Flame,
  Globe,
  Plus,
  Puzzle,
  RefreshCw,
  Scale,
  Settings,
  Shield,
  Smartphone,
  Swords,
  TrendingUp,
  Trophy,
  Tv,
  Users,
  Zap,
} from 'lucide-react';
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
import { ensureMaiaLoaded, getBotProfile, isMaiaLoaded, MAIA_BOTS, type BotPersonalityId } from '../engine/maia';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { useI18n } from '../i18n';
import { BLINDFOLD_MODES, type BlindfoldMode } from '../storage/settings';
import {
  getEffectiveDailyStreak,
  loadCoordBest,
  loadPuzzleStats,
  loadStormStats,
  todayIsoDate,
} from '../storage/training';
import { formatTimeControl } from '../utils/timeControl';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

export type LobbySection = 'play' | 'open' | 'bot';

interface LobbyProps {
  profile: UserProfile | null;
  onCareer: (career: Career) => void;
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
  onStartBot: (opts: {
    botId: BotPersonalityId;
    playerColor: Color;
    initialFen?: string;
    blindfold?: BlindfoldMode;
    oddsLabel?: string;
  }) => void;
  onOpenPuzzles: (mode?: 'daily' | 'training' | 'storm') => void;
  onOpenLeaderboard: () => void;
  onOpenTournaments: () => void;
  onOpenClubs?: () => void;
  onOpenProfile?: () => void;
  onOpenAchievements?: () => void;
  achievementsUnlockedCount?: number;
  achievementsTotalCount?: number;
  activeTournamentsCount?: number;
  onOpenCoordinates: () => void;
  onOpenTv: () => void;
  onOpenLichess?: () => void;
  onOpenAnalysis: () => void;
  onOpenInsights?: () => void;
  onOpenOpenings?: () => void;
  onOpenLessons?: () => void;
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
  bullet: [clock(1, 0)],
  blitz: [clock(3, 0), clock(3, 2), clock(5, 0), clock(5, 3)],
  rapid: [clock(10, 0), clock(10, 5), clock(15, 10)],
  daily: [daily(1), daily(2), daily(3)],
};
type Tempo = keyof typeof TEMPOS;
const TEMPO_LABELS = {
  bullet: { tr: 'Bullet', en: 'Bullet' },
  blitz: { tr: 'Yıldırım', en: 'Blitz' },
  rapid: { tr: 'Rapid', en: 'Rapid' },
  daily: { tr: 'Günlük', en: 'Daily' },
};

export function Lobby({
  profile,
  onCareer,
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
  onOpenAchievements,
  achievementsUnlockedCount = 0,
  achievementsTotalCount = 10,
  activeTournamentsCount = 0,
  onOpenCoordinates,
  onOpenTv,
  onOpenLichess,
  onOpenAnalysis,
  onOpenInsights,
  onOpenOpenings,
  onOpenLessons,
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
  const [tempoChoices, setTempoChoices] = useState({ bullet: 0, blitz: 3, rapid: 0, daily: 0 });
  const [customMode, setCustomMode] = useState(false);
  const [customMin, setCustomMin] = useState(7);
  const [customInc, setCustomInc] = useState(3);
  const timeChosen = useRef(false);
  useEffect(() => {
    const tc = siteConfig?.defaultTimeControl;
    if (!tc || timeChosen.current) return;
    for (const speed of ['bullet', 'blitz', 'rapid'] as const) {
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
  const [customFen, setCustomFen] = useState('');
  const [roomOddsPreset, setRoomOddsPreset] = useState<OddsPresetId>('none');
  const [roomOddsColor, setRoomOddsColor] = useState<Color>('w');
  const [roomClockOdds, setRoomClockOdds] = useState<ClockOddsId>('none');
  const [roomClockStrongColor, setRoomClockStrongColor] = useState<Color>('w');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(initialError || null);

  // Maia Bot ayarları
  const [maiaPreload, setMaiaPreload] = useState<'idle' | 'loading' | 'ready' | 'failed'>(
    () => isMaiaLoaded() ? 'ready' : 'idle'
  );
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const [botId, setBotId] = useState<BotPersonalityId>('mert');
  const selectedBot = getBotProfile(botId);
  const [botColorPref, setBotColorPref] = useState<ColorPreference>('w');
  const [botOddsPreset, setBotOddsPreset] = useState<OddsPresetId>('none');
  const [botOddsSide, setBotOddsSide] = useState<'bot' | 'player'>('bot');
  const [botBlindfold, setBotBlindfold] = useState<BlindfoldMode>('off');

  // Lichess Günün Bulmacası önizleme & veritabanı sayısı & yerel antrenman istatistikleri
  const [dailyRating, setDailyRating] = useState<number | null>(null);
  const [puzzleDbCount, setPuzzleDbCount] = useState<number>(12000);
  const puzzleStats = useMemo(() => loadPuzzleStats(), []);
  const stormStats = useMemo(() => loadStormStats(), []);
  const coordBest = useMemo(() => loadCoordBest(), []);
  const bestCoordOverall = Math.max(coordBest.white, coordBest.black, coordBest.random);
  const dailyDoneToday = puzzleStats.dailySolvedDate === todayIsoDate();
  const effectiveDailyStreak = getEffectiveDailyStreak(puzzleStats);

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
    setLoading(true);
    setErr(null);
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
        daysPerMove === null && roomClockOdds !== 'none'
          ? CLOCK_ODDS_PRESETS.find((c) => c.id === roomClockOdds)
          : undefined;
      const whiteInitialMs = clockPreset
        ? roomClockStrongColor === 'w'
          ? clockPreset.strongMs
          : clockPreset.weakMs
        : undefined;
      const blackInitialMs = clockPreset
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
    const code = (explicitCode ?? joinCode).trim().toUpperCase();
    if (code.length < 5) {
      setErr(uiText("5-6 karakterlik oda kodunu girin.", "Enter a 5–6 character room code."));
      return;
    }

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

  const handleQuickQueue = () => {
    if (activeQueueKey) return onLeaveQueue();
    if (daysPerMove !== null || chess960Mode) {
      void handleCreateRoom();
      return;
    }
    const { key, tc } = getSelectedTimeControl();
    if (!authToken) return onOpenFriends();
    onJoinQueue(key, tc);
  };

  const selectedTime = getSelectedTimeControl();
  const selectedTimeLabel =
    daysPerMove !== null ? `${daysPerMove}${lang === 'en' ? 'd' : 'g'}` : selectedTime.key;
  const waitingRoomsCount = openRooms.filter((r) => r.status === 'waiting').length;
  const totalQueued = Object.values(queueCounts ?? {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const isAdmin = profile?.role === 'admin';
  const siteName = siteConfig?.siteName || 'CloudChess';
  const heroTitle = siteConfig?.heroTitle || siteName;
  const heroSubtitle = siteConfig?.heroSubtitle?.trim() || '';

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      {/* Üst gezinme — masaüstünde AppShell sol çubuğu olduğu için yalnızca mobilde görünür */}
      <header
        className={`w-full border-b border-cizgi bg-yuzey/95 backdrop-blur sticky top-0 z-20 ${
          hideDesktopHeader ? 'md:hidden' : ''
        } ${isStandalone ? 'pt-[env(safe-area-inset-top)]' : ''}`}
      >
        <div className="max-w-4xl mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2">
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
                <span className={"text-[11px] text-metin-soluk truncate font-mono " + frameStyle(profile?.career?.frame)}>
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
                <StudioMenuIcon name="admin" active className="w-4 h-4" />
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
                <StudioMenuIcon name="install" className="w-4 h-4 text-ana" />
                <span className="hidden sm:inline">{uiText("Yükle", "Install")}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenFriends}
              className="relative inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors touch-manipulation"
              title={t('nav.friends')}
            >
              <StudioMenuIcon name="friends" className="w-4 h-4 text-metin" />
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
              <StudioMenuIcon name="settings" className="w-4 h-4 text-metin" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-3.5 py-4 sm:py-5 space-y-4">
        {/* Mobil Oyun Modu Seçici — masaüstünde gizli (sol yan panel tek gezinme kaynağı) */}
        <div className="md:hidden grid grid-cols-3 [&>button]:min-h-11 gap-1.5 p-1 rounded-2xl bg-yuzey border border-cizgi text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSection('play')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors touch-manipulation ${
              section === 'play'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <StudioMenuIcon name="play" active={section === 'play'} className="w-4 h-4" />
            <span>{t('lobby.tabQuick')}</span>
          </button>
          <button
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
            <StudioMenuIcon name="open" active={section === 'open'} className="w-4 h-4" />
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
            type="button"
            onClick={() => setSection('bot')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors touch-manipulation ${
              section === 'bot'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <StudioMenuIcon name="bot" active={section === 'bot'} className="w-4 h-4" />
            <span>{t('lobby.tabBot')}</span>
          </button>
        </div>

        {/* 1. OYNA ANA EKRANI */}
        {section === 'play' && (
          <>
            {/* Vezir Kapak Kartı (sade, işlev odaklı) */}
            <section className="kart overflow-hidden grid grid-cols-1 sm:grid-cols-[1fr_240px] items-stretch">
              <div className="min-w-0 p-4 sm:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                    <img src="/queen-hero-gold-600.webp" alt="" className="sm:hidden w-14 h-14 object-cover rounded-2xl" />
                    <h1 className="truncate text-2xl sm:text-3xl font-extrabold tracking-tight text-metin leading-none">
                      {heroTitle}
                    </h1>
                    </div>
                    {isAdmin && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-safran text-safran-ustu font-bold hover:opacity-95"
                      >
                        <Shield className="w-3.5 h-3.5" /> {uiText("Yönetim", "Admin")}
                      </button>
                    )}
                  </div>

                  {profile && legacyAccount && (
                    <button onClick={onOpenFriends} className="text-left text-xs text-safran font-semibold hover:underline">
                      {lang === 'en' ? 'Protect your account · Set up sign-in →' : 'Hesabını koru · Giriş yöntemi ekle →'}
                    </button>
                  )}

                  {heroSubtitle && <p className="text-sm text-metin-soluk">{heroSubtitle}</p>}

                  <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                    {profile ? (
                      <>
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
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenFriends}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
                      >
                        <span>{t('lobby.guest')}</span>
                        <span className="text-ana font-semibold">{t('lobby.signInAccount')}</span>
                      </button>
                    )}

                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi font-mono text-[11px] text-metin-soluk tabular">
                      <Globe className="w-3 h-3 text-ana" />
                      {waitingRoomsCount} {t('lobby.openRooms')}
                    </span>

                    {queueCounts && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi font-mono text-[11px] text-metin-soluk tabular">
                        <Zap className="w-3 h-3 text-safran" />
                        {totalQueued} {t('lobby.inQueue')}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenPuzzles('daily')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-mono text-[11px] font-semibold transition-colors ${
                        effectiveDailyStreak > 0
                          ? 'bg-safran/15 border-safran/40 text-safran hover:bg-safran/25'
                          : 'bg-zemin border-cizgi text-metin-soluk hover:border-ana/50 hover:text-metin'
                      }`}
                      title={t('lobby.dailyReady')}
                    >
                      <Flame className="w-3 h-3" />
                      {effectiveDailyStreak > 0
                        ? `${effectiveDailyStreak} ${t('lobby.dailyStreak')}`
                        : t('lobby.dailyReady')}
                    </button>

                    {onOpenAchievements && (
                      <button
                        type="button"
                        onClick={onOpenAchievements}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 font-mono text-[11px] text-metin font-semibold transition-colors"
                        title={t('lobby.achievements')}
                      >
                        <Award className="w-3 h-3 text-ana" />
                        <span>
                          {achievementsUnlockedCount}/{achievementsTotalCount}
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleQuickQueue}
                    className={`btn-tok ${
                      activeQueueKey ? 'btn-tehlike' : 'btn-tok-ana'
                    } w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm touch-manipulation`}
                  >
                    <Zap className="w-4 h-4" />
                    {activeQueueKey
                      ? `${t('lobby.searching')} ${activeQueueKey} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
                      : daysPerMove !== null || chess960Mode
                        ? `${t('lobby.createRoom')} (${chess960Mode ? '960' : selectedTimeLabel})`
                        : `${t('lobby.quickMatch')} (${selectedTimeLabel})`}
                  </button>
                  {!authToken && daysPerMove === null && !chess960Mode && (
                    <button type="button" onClick={onOpenFriends}
                      className="w-full min-h-11 rounded-xl bg-ana/10 border border-ana/30 text-ana text-sm font-semibold">
                      {lang === 'en' ? 'Sign in or create a free account' : 'Giriş yap veya ücretsiz hesap oluştur'}
                    </button>
                  )}
                  <a href="/analysis" onClick={(e) => followLink(e, onOpenAnalysis)} className="btn-tok btn-ikincil inline-flex flex-1 items-center justify-center gap-2 text-sm">
                    <StudioMenuIcon name="analysis" className="hidden min-[390px]:inline-block w-4 h-4 shrink-0" />
                    {lang === 'en' ? 'Review a game' : 'Maçımı analiz et'}
                  </a>
                  <a href="/insights" onClick={(e) => followLink(e, onOpenInsights)} className="btn-tok btn-ikincil inline-flex items-center justify-center gap-2 text-sm">
                    <StudioMenuIcon name="insights" className="w-4 h-4 shrink-0" />
                    {t('nav.insights')}
                  </a>
                  {onOpenLichess && (
                    <button
                      type="button"
                      onClick={onOpenLichess}
                      className="hidden md:inline-flex btn-tok btn-ikincil items-center justify-center gap-2 text-sm"
                    >
                      <StudioMenuIcon name="lichess" className="w-4 h-4 text-metin shrink-0" /> {t('lobby.playLichess')}
                    </button>
                  )}
                </div>
              </div>

              <div className="relative hidden sm:block min-h-32 aspect-[3/1] w-full sm:aspect-auto sm:min-h-48 bg-[#26231e] overflow-hidden border-t sm:border-t-0 sm:border-l border-cizgi">
                <img
                  src="/queen-hero-gold-1200.webp"
                  srcSet="/queen-hero-gold-600.webp 600w, /queen-hero-gold-1200.webp 1200w, /queen-hero-gold-1800.webp 1800w"
                  sizes="(min-width: 640px) 900px, (min-width: 420px) 100vw, 390px"
                  alt={t('lobby.heroAlt')}
                  width={1200}
                  height={400}
                  className="absolute inset-0 h-full w-full object-cover object-center"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </section>

            {profile && <CareerPanel career={profile.career} token={authToken} onUpdate={onCareer} />}
            {/* Aktif Yazışmalı Maçların */}
            {correspondenceGames.length > 0 && (
              <section className="kart p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-metin">
                    <Calendar className="w-3.5 h-3.5 text-ana" />
                    {t('lobby.correspondenceHeading')} ({correspondenceGames.length})
                  </span>
                  <span className="text-[10px] font-mono text-metin-soluk">{uiText("Yazışmalı", "Correspondence")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {correspondenceGames.map((g) => {
                    const opp = g.myColor === 'w' ? g.blackHandle : g.whiteHandle;
                    return (
                      <button
                        key={g.roomCode}
                        type="button"
                        onClick={() =>
                          onEnterRoom({ roomCode: g.roomCode, name: displayName, spectate: false })
                        }
                        className={`p-2.5 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 text-xs ${
                          g.isMyTurn
                            ? 'bg-ana/10 border-ana/45 hover:border-ana'
                            : 'bg-zemin border-cizgi hover:border-ana/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-metin truncate">vs {opp}</div>
                          <div className="text-[10px] font-mono text-metin-soluk">
                            {g.roomCode} • {g.daysPerMove}{uiText("g/hamle •", "days/move •")} {g.ply} {uiText("hamle", "moves")}
                          </div>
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
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-start">
              <div className="kart p-4 space-y-4">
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
                      className="grid grid-cols-4 gap-1 rounded-xl border border-cizgi bg-zemin p-1">
                      {(Object.keys(TEMPOS) as Tempo[]).map((speed) => (
                        <button
                          key={speed}
                          type="button"
                          aria-pressed={speed === tempo}
                          onClick={() => { timeChosen.current = true; setTempo(speed); }}
                          className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition-colors sm:flex-row sm:gap-1.5 ${
                            speed === tempo ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:bg-yuzey-2 hover:text-metin'
                          }`}
                        >
                          <img src={`/art/symbols/symbol_${speed}.webp`} alt="" className="rounded-full" width={20} height={20} />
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
                  <div className="grid grid-cols-2 gap-2.5 bg-zemin p-3 rounded-xl border border-cizgi">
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
                )}

                {/* Renk seçimi + Açık Lobi anahtarı */}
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
                          onClick={() => setColorPref(opt.id)}
                          className={`py-1.5 rounded-lg border text-xs font-medium transition-colors touch-manipulation ${
                            colorPref === opt.id
                              ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-zemin border border-cizgi">
                    <div>
                      <div className="text-xs font-medium text-metin">{t('lobby.showOpenRooms')}</div>
                      <div className="text-[10px] text-metin-soluk">{t('lobby.showOpenRoomsDesc')}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPublic((v) => !v)}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                        isPublic ? 'bg-ana' : 'bg-cizgi'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                          isPublic ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <details>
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
                          onClick={() => setChess960Mode(true)}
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
                        onChange={(e) => setCustomFen(e.target.value)}
                        placeholder={t('lobby.customFenPlaceholder')}
                        className="mt-2 w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-ana"
                      />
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
                                onClick={() => setRoomOddsPreset(p.id)}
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
                            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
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
                            </div>
                          </div>
                        )}
                      </div>
                    </details>

                  </div>
                </details>
                {/* Ana Aksiyonlar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleQuickQueue}
                    disabled={!activeQueueKey && (daysPerMove !== null || chess960Mode || hasRoomHandicap)}
                    title={
                      !activeQueueKey && (daysPerMove !== null || chess960Mode || hasRoomHandicap)
                        ? t('lobby.startWithRoomHint')
                        : undefined
                    }
                    className={`btn-tok ${
                      activeQueueKey ? 'btn-tehlike' : 'btn-tok-ana'
                    } flex items-center justify-center gap-2 text-sm disabled:opacity-45 touch-manipulation`}
                  >
                    <Zap className="w-4 h-4" />
                    {activeQueueKey
                      ? `${t('lobby.searching')} ${activeQueueKey} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
                      : daysPerMove !== null || chess960Mode || hasRoomHandicap
                        ? t('lobby.startWithRoom')
                        : `${t('lobby.ratedMatch')} (${selectedTime.key})`}
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCreateRoom}
                    className="btn-tok btn-ikincil flex items-center justify-center gap-2 text-sm touch-manipulation"
                  >
                    <Plus className="w-4 h-4" />
                    {loading ? '...' : t('lobby.createRoom')}
                  </button>
                </div>
              </div>

              {/* Sağ kutu: Kod ile Odaya Katıl */}
              <div className="kart p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold text-metin">{t('lobby.joinWithCode')}</h2>
                  <p className="text-[11px] text-metin-soluk mt-0.5">
                    {t('lobby.joinWithCodeDesc')}
                  </p>
                </div>

                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder={t('lobby.joinCodePlaceholder')}
                  className="w-full px-3 py-2.5 rounded-xl bg-zemin border border-cizgi text-sm uppercase tracking-widest font-mono text-center text-metin focus:outline-none focus:border-ana"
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

            {/* Yarışma & Topluluk: Turnuvalar, Kulüpler, Liderlik */}
            <section className="space-y-2 pt-1">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-metin-soluk">
                  {t('lobby.competeHeading')}
                </h2>
                <span className="text-[11px] text-metin-soluk">Arena • Swiss • Glicko-2</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenTournaments}
                  className="group text-left kart overflow-hidden hover:border-ana transition-colors flex items-center sm:items-stretch sm:flex-col"
                >
                  <div className="relative aspect-video w-[36%] ml-2.5 rounded-lg sm:rounded-none sm:ml-0 sm:w-full shrink-0 overflow-hidden bg-yuzey-ic">
                    <ModeImage
                      src="/art/modes/mode_tournaments.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    {activeTournamentsCount > 0 ? (
                      <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-ana/50 text-ana font-bold">
                        {activeTournamentsCount}
                      </span>
                    ) : (
                      <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                        Arena/Swiss
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="tournaments" className="w-[18px] h-[18px] text-ana shrink-0" />
                      <span className="leading-snug">{t('lobby.tournamentsTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {t('lobby.tournamentsDesc')}
                    </p>
                    <div className="text-[11px] font-mono text-ana pt-0.5">
                      {t('lobby.tournamentsCta')}
                    </div>
                  </div>
                </button>

                {onOpenClubs && (
                  <button
                    type="button"
                    onClick={onOpenClubs}
                    className="group text-left kart overflow-hidden hover:border-ana transition-colors flex items-center sm:items-stretch sm:flex-col"
                  >
                    <div className="relative aspect-video w-[36%] ml-2.5 rounded-lg sm:rounded-none sm:ml-0 sm:w-full shrink-0 overflow-hidden bg-yuzey-ic">
                      <ModeImage
                        src="/art/modes/mode_clubs.webp"
                        alt=""
                        aria-hidden="true"
                        width={640}
                        height={360}
                        className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                      <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                        {t('lobby.clubsBadge')}
                      </span>
                    </div>
                    <div className="p-2.5 sm:p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                        <StudioMenuIcon name="clubs" className="w-[18px] h-[18px] text-ana shrink-0" />
                        <span className="leading-snug">{t('lobby.clubsTitle')}</span>
                      </div>
                      <p className="text-[11px] text-metin-soluk leading-snug">
                        {t('lobby.clubsDesc')}
                      </p>
                      <div className="text-[11px] font-mono text-ana pt-0.5">
                        {t('lobby.clubsCta')}
                      </div>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="group text-left kart overflow-hidden hover:border-safran transition-colors flex items-center sm:items-stretch sm:flex-col"
                >
                  <div className="relative aspect-video w-[36%] ml-2.5 rounded-lg sm:rounded-none sm:ml-0 sm:w-full shrink-0 overflow-hidden bg-yuzey-ic">
                    <ModeImage
                      src="/art/modes/mode_leaderboard.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute bottom-0 right-0 sm:bottom-auto sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                      Glicko-2
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="leaderboard" className="w-[18px] h-[18px] text-safran shrink-0" />
                      <span className="leading-snug">{t('lobby.leaderboardTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {t('lobby.leaderboardDesc')}
                    </p>
                    <div className="text-[11px] font-mono text-safran pt-0.5">
                      {t('lobby.leaderboardCta')}
                    </div>
                  </div>
                </button>
              </div>
            </section>

            {/* Antrenman & Canlı İzle */}
            <section className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-metin-soluk">
                  {t('lobby.trainHeading')}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="text-metin-soluk">{t('lobby.trainSub')}</span>
                  {onOpenOpenings && (
                    <button
                      type="button"
                      onClick={onOpenOpenings}
                      className="text-safran font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      <StudioMenuIcon name="openings" className="w-3.5 h-3.5" />
                      <span>{t('nav.openings')} →</span>
                    </button>
                  )}
                  {onOpenLessons && (
                    <button
                      type="button"
                      onClick={onOpenLessons}
                      className="text-metin font-semibold hover:text-ana hover:underline inline-flex items-center gap-1"
                    >
                      <StudioMenuIcon name="lessons" className="w-3.5 h-3.5" />
                      <span>{t('nav.lessons')} →</span>
                    </button>
                  )}
                  {onOpenInsights && (
                    <button
                      type="button"
                      onClick={onOpenInsights}
                      className="text-ana font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      <StudioMenuIcon name="insights" className="w-3.5 h-3.5" />
                      <span>{t('nav.insights')} →</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenPuzzles('storm')}
                  className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
                >
                  <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
                    <ModeImage
                      src="/art/modes/mode_storm.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-safran/45 text-safran font-bold">
                      3m
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="storm" className="w-[18px] h-[18px] text-safran shrink-0" />
                      <span className="leading-snug">{t('lobby.stormTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {t('lobby.stormDesc')}
                    </p>
                    <div className="flex items-center flex-wrap gap-1.5 sm:gap-3 text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
                      <span className={stormStats.bestScore > 0 ? 'text-ana font-bold' : 'text-metin-soluk'}>
                        {stormStats.bestScore > 0 ? (isEnglish() ? `Record ${stormStats.bestScore}` : `Rekor: ${stormStats.bestScore}`) : '—'}
                      </span>
                    </div>
                  </div>
                </button>

                <button
                  ref={dailyCard}
                  type="button"
                  onClick={() => onOpenPuzzles('daily')}
                  className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
                >
                  <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
                    <ModeImage
                      src="/art/modes/mode_puzzles.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    {dailyDoneToday ? (
                      <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-ana/45 text-ana">
                        <CheckCircle2 className="w-3 h-3" /> OK
                      </span>
                    ) : (
                      <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                        <Calendar className="w-3 h-3" />
                        {dailyRating ? `${dailyRating}` : t('lobby.dailyReady')}
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="puzzles" className="w-[18px] h-[18px] text-ana shrink-0" />
                      <span className="leading-snug">{t('lobby.puzzlesTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {puzzleDbCount.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')} Lichess &amp;{' '}
                      {t('lobby.dailyReady')}.
                    </p>
                    <div className="flex items-center flex-wrap gap-1.5 sm:gap-3 text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
                      <span className="inline-flex items-center gap-1">
                        <Trophy className="w-3 h-3 text-ana" /> {puzzleStats.rating}
                      </span>
                      <span className="inline-flex items-center gap-1 text-ana">
                        <Flame className="w-3 h-3" /> {puzzleStats.streak}
                      </span>
                      {effectiveDailyStreak > 0 && (
                        <span className="inline-flex items-center gap-1 text-safran font-bold ml-auto">
                          🔥 {effectiveDailyStreak}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenCoordinates}
                  className="group text-left kart overflow-hidden hover:border-ana transition-colors flex flex-col"
                >
                  <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
                    <ModeImage
                      src="/art/modes/mode_coordinates.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-1 right-1 sm:top-2 sm:right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                      30s
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="coordinates" className="w-[18px] h-[18px] text-ana shrink-0" />
                      <span className="leading-snug">{t('lobby.coordTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {t('lobby.coordDesc')}
                    </p>
                    <div className="text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
                      {bestCoordOverall > 0 ? (
                        <span className="text-ana">{bestCoordOverall} pts</span>
                      ) : (
                        <span className="text-metin-soluk">30s</span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenTv}
                  className="group text-left kart overflow-hidden hover:border-ana transition-colors flex flex-col"
                >
                  <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-yuzey-ic">
                    <ModeImage
                      src="/art/modes/mode_tv.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="absolute inset-0 w-full h-full object-contain object-center motion-safe:transition-[filter] group-hover:brightness-110"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-1 right-1 sm:top-2 sm:right-2 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-tehlike/45 text-tehlike">
                      <span className="w-1.5 h-1.5 rounded-full bg-tehlike animate-pulse" /> LIVE
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="tv" className="w-[18px] h-[18px] text-tehlike shrink-0" />
                      <span className="leading-snug">{t('lobby.tvTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {t('lobby.tvDesc')}
                    </p>
                    <div className="text-[11px] text-metin-soluk pt-0.5 mt-auto">
                      Bullet • Blitz • Rapid • 960
                    </div>
                  </div>
                </button>
              </div>
            </section>
          </>
        )}

        {/* 2. AÇIK ODALAR & CANLI MAÇLAR (Odaklı Görünüm) */}
        {section === 'open' && (
          <div className="space-y-4">
            <div className="kart p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/art/modes/mode_rooms.webp"
                  alt=""
                  aria-hidden="true"
                  width={128}
                  height={72}
                  className="w-16 h-9 rounded-lg object-contain object-center border border-cizgi shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-lg font-extrabold text-metin flex items-center gap-2">
                    <StudioMenuIcon name="open" className="w-5 h-5 text-ana shrink-0" />
                    <span className="truncate">{uiText("Açık Odalar & Canlı Maçlar", "Open rooms and live games")}</span>
                  </h1>
                  <p className="text-xs text-metin-soluk mt-0.5">
                    {uiText("Bekleyen odalara tek tıkla katıl, kodla bağlan veya devam eden maçları canlı izle.", "Join a waiting room, enter a code or watch a game in progress.")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSection('play')}
                  className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('lobby.createRoom')}
                </button>
                <button
                  type="button"
                  onClick={onRefreshOpenRooms}
                  className="inline-flex items-center gap-1 text-xs px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> {uiText("Yenile", "Refresh")}
                </button>
              </div>
            </div>

            {/* Kompakt Kodla Katıl şeridi */}
            <div className="kart p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="text-xs font-semibold text-metin shrink-0">
                {t('lobby.joinWithCode')}:
              </div>
              <div className="flex-1 flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder={t('lobby.joinCodePlaceholder')}
                  className="flex-1 min-w-[130px] px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs uppercase tracking-widest font-mono text-center text-metin focus:outline-none focus:border-ana"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleJoinCode(false)}
                  className="btn-tok btn-tok-ana text-xs whitespace-nowrap px-3"
                >
                  {t('lobby.joinPlayer')}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleJoinCode(true)}
                  className="btn-tok btn-ikincil flex items-center justify-center gap-1.5 text-xs whitespace-nowrap px-3"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" /> {t('lobby.spectate')}
                </button>
              </div>
            </div>

            <div className="kart p-4 space-y-3">
              {openRooms.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-3">
                  <img
                    src="/art/modes/mode_rooms.webp"
                    alt=""
                    aria-hidden="true"
                    width={640}
                    height={360}
                    className="mx-auto w-44 aspect-video rounded-xl object-contain object-center border border-cizgi shadow-xs"
                  />
                  <p className="text-xs text-metin-soluk">{t('lobby.noOpenRooms')}</p>
                  <button
                    type="button"
                    onClick={() => setSection('play')}
                    className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('lobby.createOpenRoomCta')}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-cizgi">
                  {openRooms.map((r) => (
                    <div
                      key={r.roomCode}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-ana">{r.roomCode}</span>
                          <span className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi font-mono text-[10px] text-metin-soluk">
                            {formatTimeControl(
                              r.timeControl.initialMs,
                              r.timeControl.incrementMs,
                              r.timeControl.daysPerMove
                            )}
                          </span>
                          {r.chess960Index !== undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-safran/20 border border-safran/40 text-safran text-[10px] font-mono font-bold">
                              960 #{r.chess960Index}
                            </span>
                          )}
                          {r.customFen && r.chess960Index === undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-safran/25 text-metin text-[10px] font-medium">
                              FEN
                            </span>
                          )}
                        </div>
                        <div className="text-metin mt-0.5 flex items-center gap-1.5 truncate">
                          {r.status === 'waiting' ? (
                            <>
                              <TitleBadge title={r.hostTitle} size="xs" />
                              <span>
                                {r.hostHandle || r.hostName}
                                {r.hostRating ? ` (${r.hostRating})` : ''} {t('lobby.waitingOppRoom')}
                              </span>
                            </>
                          ) : (
                            <span>
                              {r.whiteName || t('lobby.white')} vs {r.blackName || t('lobby.black')}
                            </span>
                          )}
                        </div>
                      </div>

                      {r.status === 'waiting' ? (
                        <button
                          type="button"
                          onClick={() => handleJoinCode(false, r.roomCode)}
                          className="px-3 py-1.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold shrink-0"
                        >
                          {t('lobby.join')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleJoinCode(true, r.roomCode)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" /> {t('lobby.spectate')} ({r.spectatorCount})
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. MAİA-3 KİŞİLİKLİ BOTLAR (Odaklı Görünüm) */}
        {section === 'bot' && (
          <section className="kart p-3 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-base font-extrabold text-metin sm:text-xl">
                {lang === 'en' ? 'Choose your opponent' : 'Rakibini seç'}
              </h1>
              <span className="text-xs font-medium text-metin-soluk">Maia-3</span>
            </div>
            <div className="flex items-center gap-3 sm:gap-6 rounded-2xl border border-cizgi bg-zemin overflow-hidden">
              <img
                src={selectedBot.portraitImg}
                alt={selectedBot.name}
                width={384}
                height={384}
                className="w-[38%] max-w-52 aspect-square object-contain object-center shrink-0 rounded-xl"
                fetchPriority="high"
              />
              <div aria-live="polite" aria-atomic="true" className="min-w-0 py-3 pr-2 space-y-1 sm:space-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <TitleBadge title={selectedBot.title} size="xs" />
                  <h2 className="text-xl font-extrabold text-metin sm:text-3xl">{selectedBot.name}</h2>
                  <span className="font-mono text-[11px] sm:text-sm font-bold text-safran">{selectedBot.elo} ELO</span>
                </div>
                <p className="font-bold text-ana text-xs sm:text-base">{lang === 'en' ? selectedBot.styleEn : selectedBot.styleLabel}</p>
                <p className="text-[11px] sm:text-sm text-metin-soluk leading-snug">{lang === 'en' ? selectedBot.bioEn : selectedBot.shortBio}</p>
              </div>
            </div>
            <div role="group" aria-label={t('lobby.tabBot')} className="grid grid-cols-4 md:grid-cols-8 gap-1.5 sm:gap-2">
              {MAIA_BOTS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={botId === b.id}
                  onClick={() => setBotId(b.id)}
                  className={`relative p-1.5 rounded-xl border text-center transition-colors flex flex-col items-center gap-1 touch-manipulation ${
                    botId === b.id
                      ? 'bg-ana/10 border-ana ring-1 ring-ana text-metin'
                      : 'bg-zemin border-cizgi text-metin hover:border-ana/60'
                  }`}
                >
                  <img src={b.avatarImg} alt="" width={72} height={72}
                    className="w-full max-w-[72px] aspect-square object-contain object-center rounded-lg" />
                  <span className="text-xs font-bold">{b.name}</span>
                  <span className="font-mono text-[10px] text-metin-soluk">{b.elo}</span>
                  {botId === b.id && <CheckCircle2 className="absolute right-0.5 top-0.5 w-4 h-4 text-ana bg-zemin rounded-full" />}
                </button>
              ))}
            </div>

            <details className="rounded-xl border border-cizgi bg-zemin">
              <summary className="cursor-pointer p-3 text-xs font-semibold text-metin">
                {lang === 'en' ? 'Handicap and blindfold' : 'Handikap ve körleme'}
                {botOddsPreset !== 'none' && <span className="text-safran"> · {getOddsPresetLabel(botOddsPreset, lang)}</span>}
                {botBlindfold !== 'off' && <span className="text-safran"> · {t('blindfold.label')}</span>}
              </summary>
              {/* Bot Avantaj / Handikap & Körleme Seçenekleri */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 border-t border-cizgi text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-metin">{t('odds.material')}</span>
                    {botOddsPreset !== 'none' && (
                      <div className="flex items-center gap-1">
                        {(['bot', 'player'] as const).map((side) => (
                          <button
                            key={side}
                            type="button"
                            onClick={() => setBotOddsSide(side)}
                            className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                              botOddsSide === side
                                ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                                : 'border-cizgi text-metin-soluk'
                            }`}
                          >
                            {side === 'bot' ? t('odds.botGives') : t('odds.playerGives')}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {ODDS_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setBotOddsPreset(p.id)}
                        title={lang === 'en' ? p.descEn : p.descTr}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                          botOddsPreset === p.id
                            ? 'bg-safran/20 border-safran/60 text-safran font-semibold'
                            : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                        }`}
                      >
                        {lang === 'en' ? p.labelEn : p.labelTr}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-metin block">
                    {t('blindfold.label')}
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {BLINDFOLD_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setBotBlindfold(m.id)}
                        title={lang === 'en' ? m.descEn : m.descTr}
                        className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                          botBlindfold === m.id
                            ? 'bg-ana/15 border-ana/60 text-ana font-semibold'
                            : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                        }`}
                      >
                        {lang === 'en' ? m.labelEn : m.labelTr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

            </details>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-metin-soluk mr-1">{t('lobby.yourColor')}</span>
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
                    onClick={() => setBotColorPref(opt.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium touch-manipulation ${
                      botColorPref === opt.id
                        ? 'bg-yuzey-2 border-ana text-metin font-semibold'
                        : 'bg-zemin border-cizgi text-metin-soluk'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const chosen: Color =
                    botColorPref === 'random'
                      ? Math.random() < 0.5
                        ? 'w'
                        : 'b'
                      : botColorPref;
                  const botColor: Color = chosen === 'w' ? 'b' : 'w';
                  const disadvantagedColor: Color = botOddsSide === 'bot' ? botColor : chosen;
                  const initialFen = buildOddsFen(botOddsPreset, disadvantagedColor);
                  const oddsLabel =
                    botOddsPreset !== 'none'
                      ? `${getOddsPresetLabel(botOddsPreset, lang)} (${
                          botOddsSide === 'bot' ? t('odds.botGives') : t('odds.playerGives')
                        })`
                      : undefined;
                  onStartBot({
                    botId,
                    playerColor: chosen,
                    ...(initialFen ? { initialFen } : {}),
                    ...(botBlindfold !== 'off' ? { blindfold: botBlindfold } : {}),
                    ...(oddsLabel ? { oddsLabel } : {}),
                  });
                }}
                className="btn-tok btn-tok-ana w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm touch-manipulation"
              >
                <StudioMenuIcon name="bot" active className="w-4 h-4 shrink-0" /> {lang === 'en' ? `Play against ${selectedBot.name}` : `${selectedBot.name} ile oyna`}
              </button>
            </div>
            <div className="border-t border-cizgi pt-3 text-xs text-metin-soluk">
              {lang === 'en' ? 'Maia runs in your browser. Review your game with Stockfish afterwards.'
                : 'Maia tarayıcında çalışır. Maç bitince Stockfish ile analiz yapabilirsin.'}
              <div>
                {!saveData && (
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-ana hover:underline disabled:text-metin-soluk"
                    disabled={maiaPreload === 'loading' || maiaPreload === 'ready'}
                    onClick={async () => {
                      setMaiaPreload('loading');
                      const ok = await ensureMaiaLoaded();
                      setMaiaPreload(ok ? 'ready' : 'failed');
                    }}
                  >
                    {maiaPreload === 'ready' ? (lang === 'en' ? 'Maia ready' : 'Maia hazır')
                      : maiaPreload === 'loading' ? (lang === 'en' ? 'Loading Maia…' : 'Maia yükleniyor…')
                      : maiaPreload === 'failed' ? (lang === 'en' ? 'Retry loading Maia' : 'Maia yüklenemedi, tekrar dene')
                      : lang === 'en' ? 'Preload Maia (~37 MB)' : 'Maia’yı önceden yükle (~37 MB)'}
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {err && (
          <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-center text-xs text-tehlike">
            {err}
          </div>
        )}
      </main>

      <footer
        className={`border-t border-cizgi py-3 px-4 ${isStandalone ? 'hidden md:block' : ''}`}
      >
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-metin-soluk">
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

function whenNear(element: Element, load: () => void) {
  if (typeof IntersectionObserver === 'undefined') {
    load();
    return () => {};
  }
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    load();
  }, { rootMargin: '240px' });
  observer.observe(element);
  return () => observer.disconnect();
}

function ModeImage({ src, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (ref.current) return whenNear(ref.current, () => setVisible(true));
  }, []);
  return <img {...props} ref={ref} src={visible ? src : undefined} />;
}
