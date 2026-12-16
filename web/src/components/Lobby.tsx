import { useEffect, useMemo, useState } from 'react';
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
import { ensureMaiaLoaded, isMaiaLoaded, MAIA_BOTS, type BotPersonalityId } from '../engine/maia';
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
import { formatTimeControl } from '../utils/chessHelpers';
import { fetchDailyPuzzle, loadPuzzleIndex } from '../utils/lichessApi';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

export type LobbySection = 'play' | 'open' | 'bot';

interface LobbyProps {
  profile: UserProfile | null;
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

const TIME_PRESETS = [
  { key: '1+0', label: '1 + 0', tag: 'Bullet', initialMs: 60_000, incrementMs: 0 },
  { key: '3+0', label: '3 + 0', tag: 'Blitz', initialMs: 180_000, incrementMs: 0 },
  { key: '3+2', label: '3 + 2', tag: 'Blitz', initialMs: 180_000, incrementMs: 2_000 },
  { key: '5+0', label: '5 + 0', tag: 'Blitz', initialMs: 300_000, incrementMs: 0 },
  { key: '5+3', label: '5 + 3', tag: 'Blitz', initialMs: 300_000, incrementMs: 3_000 },
  { key: '10+0', label: '10 + 0', tag: 'Rapid', initialMs: 600_000, incrementMs: 0 },
  { key: '10+5', label: '10 + 5', tag: 'Rapid', initialMs: 600_000, incrementMs: 5_000 },
  { key: '15+10', label: '15 + 10', tag: 'Rapid', initialMs: 900_000, incrementMs: 10_000 },
];

const CORRESPONDENCE_PRESETS: Array<{ key: string; label: string; days: 1 | 2 | 3 }> = [
  { key: '1d', label: '1 Gün/Hamle', days: 1 },
  { key: '2d', label: '2 Gün/Hamle', days: 2 },
  { key: '3d', label: '3 Gün/Hamle', days: 3 },
];

const TIME_TAG_SYMBOL: Record<string, string> = {
  Bullet: '/art/symbols/symbol_bullet.webp',
  Blitz: '/art/symbols/symbol_blitz.webp',
  Rapid: '/art/symbols/symbol_rapid.webp',
};

export function Lobby({
  profile,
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
  const [presetIdx, setPresetIdx] = useState(4); // 5+3
  const [customMode, setCustomMode] = useState(false);
  const [customMin, setCustomMin] = useState(7);
  const [customInc, setCustomInc] = useState(3);
  const [daysPerMove, setDaysPerMove] = useState<1 | 2 | 3 | null>(null);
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

  useEffect(() => {
    const controller = new AbortController();
    fetchDailyPuzzle(controller.signal)
      .then((item) => {
        if (item) setDailyRating(item.rating);
      })
      .catch(() => {});
    loadPuzzleIndex()
      .then((idx) => {
        if (idx?.totalCount) setPuzzleDbCount(idx.totalCount);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const apiUrl = getWorkerApiUrl();
  const displayName = profile?.username || localStorage.getItem('chess_username') || t('lobby.playerDefault');

  const getSelectedTimeControl = (): { key: string; tc: TimeControl } => {
    if (daysPerMove !== null) {
      return {
        key: `${daysPerMove}d`,
        tc: { initialMs: daysPerMove * 86_400_000, incrementMs: 0, daysPerMove },
      };
    }
    if (customMode) {
      const m = Math.max(1, Math.min(120, Math.round(customMin || 5)));
      const inc = Math.max(0, Math.min(60, Math.round(customInc || 0)));
      return { key: `${m}+${inc}`, tc: { initialMs: m * 60_000, incrementMs: inc * 1000 } };
    }
    const p = TIME_PRESETS[presetIdx];
    return { key: p.key, tc: { initialMs: p.initialMs, incrementMs: p.incrementMs } };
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
      const data = (await res.json()) as { roomCode?: string; error?: string };
      if (!res.ok || !data.roomCode) {
        throw new Error(data.error || 'Oda oluşturulamadı.');
      }
      onEnterRoom({
        roomCode: data.roomCode,
        name: displayName,
        spectate: false,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Sunucu bağlantı hatası');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCode = async (spectate: boolean, explicitCode?: string) => {
    const code = (explicitCode ?? joinCode).trim().toUpperCase();
    if (code.length < 5) {
      setErr('5-6 karakterlik oda kodunu girin.');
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
      const data = (await res.json()) as {
        ok: boolean;
        isFull?: boolean;
        canRejoin?: boolean;
        error?: string;
      };
      if (!data.ok) {
        setErr(data.error || 'Oda bulunamadı.');
        return;
      }

      onEnterRoom({
        roomCode: code,
        name: displayName,
        spectate: spectate || Boolean(data.isFull && !data.canRejoin),
      });
    } catch {
      setErr('Sunucuya ulaşılamadı.');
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
    if (daysPerMove !== null || chess960Mode) {
      void handleCreateRoom();
      return;
    }
    const { key, tc } = getSelectedTimeControl();
    if (activeQueueKey === key) {
      onLeaveQueue();
    } else {
      onJoinQueue(key, tc);
    }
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
                title="GM Yönetim Merkezi"
              >
                <StudioMenuIcon name="admin" active className="w-4 h-4" />
                <span className="hidden sm:inline">Yönetim</span>
              </button>
            )}

            {showInstallBtn && (
              <button
                type="button"
                onClick={onOpenInstall}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-safran/20 border border-safran/50 text-metin hover:bg-safran/30 font-semibold touch-manipulation"
                title="Ana Ekrana Ekle"
              >
                <StudioMenuIcon name="install" className="w-4 h-4 text-ana" />
                <span className="hidden sm:inline">Yükle</span>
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
        <div className="md:hidden grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-yuzey border border-cizgi text-xs font-semibold">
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
              <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-metin leading-none">
                      {heroTitle}
                    </h1>
                    {isAdmin && onOpenAdmin && (
                      <button
                        type="button"
                        onClick={onOpenAdmin}
                        className="hidden md:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-safran text-safran-ustu font-bold hover:opacity-95"
                      >
                        <Shield className="w-3.5 h-3.5" /> Yönetim
                      </button>
                    )}
                  </div>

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
                      activeQueueKey === selectedTime.key ? 'btn-tehlike' : 'btn-tok-ana'
                    } w-full sm:w-auto inline-flex items-center justify-center gap-2 text-sm touch-manipulation`}
                  >
                    <Zap className="w-4 h-4" />
                    {activeQueueKey === selectedTime.key
                      ? `${t('lobby.searching')} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
                      : daysPerMove !== null || chess960Mode
                        ? `${t('lobby.createRoom')} (${chess960Mode ? '960' : selectedTimeLabel})`
                        : `${t('lobby.quickMatch')} (${selectedTimeLabel})`}
                  </button>
                  {!authToken && daysPerMove === null && !chess960Mode && (
                    <p className="w-full text-[11px] leading-snug text-metin-soluk">
                      {lang === 'en'
                        ? 'Quick Match creates an account. Save your account code to sign in on another device.'
                        : 'Hızlı eşleştirme bir hesap oluşturur. Başka cihazda giriş için hesap kodunu sakla.'}
                    </p>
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

              <div className="relative h-32 sm:h-auto bg-yuzey-ic overflow-hidden border-t sm:border-t-0 sm:border-l border-cizgi">
                <img
                  src="/queen-hero-800.webp"
                  srcSet="/queen-hero-480.webp 480w, /queen-hero-800.webp 800w, /queen-hero-1200.webp 1200w"
                  sizes="(min-width: 640px) 50vw, 100vw"
                  alt={t('lobby.heroAlt')}
                  width={1200}
                  height={896}
                  className="w-full h-full object-cover object-top sm:object-center"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </section>

            {/* Aktif Yazışmalı Maçların */}
            {correspondenceGames.length > 0 && (
              <section className="kart p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-metin">
                    <Calendar className="w-3.5 h-3.5 text-ana" />
                    {t('lobby.correspondenceHeading')} ({correspondenceGames.length})
                  </span>
                  <span className="text-[10px] font-mono text-metin-soluk">Yazışmalı</span>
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
                            {g.roomCode} • {g.daysPerMove}g/hamle • {g.ply} hamle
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
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-4 items-start">
              <div className="kart p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-metin">{t('lobby.timeAndRoom')}</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDaysPerMove(null);
                      setCustomMode((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-ana font-medium hover:underline"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {customMode ? t('lobby.presets') : t('lobby.customTime')}
                  </button>
                </div>

                {!customMode ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-4 gap-1.5">
                      {TIME_PRESETS.map((p, idx) => {
                        const qCount = queueCounts?.[p.key] ?? 0;
                        const active = daysPerMove === null && presetIdx === idx;
                        const symbolSrc = TIME_TAG_SYMBOL[p.tag];
                        return (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => {
                              setDaysPerMove(null);
                              setPresetIdx(idx);
                            }}
                            className={`relative py-2.5 px-1.5 rounded-xl border text-center transition-colors touch-manipulation ${
                              active
                                ? 'bg-safran text-safran-ustu border-safran font-bold'
                                : 'bg-zemin text-metin border-cizgi hover:border-ana/60'
                            }`}
                          >
                            <div className="text-xs font-mono font-bold leading-none">{p.label}</div>
                            <div
                              className={`text-[10px] mt-1 inline-flex items-center justify-center gap-1 ${
                                active ? 'text-safran-ustu/85' : 'text-metin-soluk'
                              }`}
                            >
                              {symbolSrc && (
                                <img
                                  src={symbolSrc}
                                  alt=""
                                  aria-hidden="true"
                                  width={16}
                                  height={16}
                                  className="w-4 h-4 rounded-full object-cover object-center shrink-0"
                                />
                              )}
                              <span>{p.tag}</span>
                            </div>
                            {qCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-ana text-ana-ustu text-[9px] font-mono font-bold">
                                {qCount}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {CORRESPONDENCE_PRESETS.map((cp) => {
                        const active = daysPerMove === cp.days;
                        return (
                          <button
                            key={cp.key}
                            type="button"
                            onClick={() => setDaysPerMove(cp.days)}
                            className={`py-1.5 px-2 rounded-xl border text-[11px] font-mono inline-flex items-center justify-center gap-1.5 transition-colors touch-manipulation ${
                              active
                                ? 'bg-safran text-safran-ustu border-safran font-bold'
                                : 'bg-zemin text-metin-soluk border-cizgi hover:border-ana/60 hover:text-metin'
                            }`}
                          >
                            <img
                              src="/art/symbols/symbol_daily.webp"
                              alt=""
                              aria-hidden="true"
                              width={16}
                              height={16}
                              className="w-4 h-4 rounded-full object-cover object-center shrink-0"
                            />
                            <span>
                              {cp.days} {t('lobby.dayPerMove')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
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
                        max={60}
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
                        Aktif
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

                {/* Ana Aksiyonlar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleQuickQueue}
                    disabled={daysPerMove !== null || chess960Mode || hasRoomHandicap}
                    title={
                      daysPerMove !== null || chess960Mode || hasRoomHandicap
                        ? t('lobby.startWithRoomHint')
                        : undefined
                    }
                    className={`btn-tok ${
                      activeQueueKey === selectedTime.key ? 'btn-tehlike' : 'btn-tok-ana'
                    } flex items-center justify-center gap-2 text-sm disabled:opacity-45 touch-manipulation`}
                  >
                    <Zap className="w-4 h-4" />
                    {activeQueueKey === selectedTime.key
                      ? `${t('lobby.searching')} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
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
                  className="group text-left kart overflow-hidden hover:border-ana transition-colors flex flex-col"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                    <img
                      src="/art/modes/mode_tournaments.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    {activeTournamentsCount > 0 ? (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-ana/50 text-ana font-bold">
                        {activeTournamentsCount}
                      </span>
                    ) : (
                      <span className="absolute top-2 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                        Arena/Swiss
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="tournaments" className="w-[18px] h-[18px] text-ana shrink-0" />
                      <span className="truncate">{t('lobby.tournamentsTitle')}</span>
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
                    className="group text-left kart overflow-hidden hover:border-ana transition-colors flex flex-col"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                      <img
                        src="/art/modes/mode_clubs.webp"
                        alt=""
                        aria-hidden="true"
                        width={640}
                        height={360}
                        className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                      <span className="absolute top-2 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                        {t('lobby.clubsBadge')}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                        <StudioMenuIcon name="clubs" className="w-[18px] h-[18px] text-ana shrink-0" />
                        <span className="truncate">{t('lobby.clubsTitle')}</span>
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
                  className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                    <img
                      src="/art/modes/mode_leaderboard.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-2 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                      Glicko-2
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="leaderboard" className="w-[18px] h-[18px] text-safran shrink-0" />
                      <span className="truncate">{t('lobby.leaderboardTitle')}</span>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenPuzzles('storm')}
                  className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                    <img
                      src="/art/modes/mode_storm.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-safran/45 text-safran font-bold">
                      3m
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="storm" className="w-[18px] h-[18px] text-safran shrink-0" />
                      <span className="truncate">{t('lobby.stormTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {t('lobby.stormDesc')}
                    </p>
                    <div className="flex items-center gap-3 text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
                      <span className={stormStats.bestScore > 0 ? 'text-ana font-bold' : 'text-metin-soluk'}>
                        {stormStats.bestScore > 0 ? `Rekor: ${stormStats.bestScore}` : '—'}
                      </span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPuzzles('daily')}
                  className="group text-left kart overflow-hidden hover:border-safran transition-colors flex flex-col"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                    <img
                      src="/art/modes/mode_puzzles.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    {dailyDoneToday ? (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-ana/45 text-ana">
                        <CheckCircle2 className="w-3 h-3" /> OK
                      </span>
                    ) : (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                        <Calendar className="w-3 h-3" />
                        {dailyRating ? `${dailyRating}` : t('lobby.dailyReady')}
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="puzzles" className="w-[18px] h-[18px] text-ana shrink-0" />
                      <span className="truncate">{t('lobby.puzzlesTitle')}</span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-snug">
                      {puzzleDbCount.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')} Lichess &amp;{' '}
                      {t('lobby.dailyReady')}.
                    </p>
                    <div className="flex items-center gap-3 text-[11px] font-mono text-metin pt-0.5 mt-auto tabular">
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
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                    <img
                      src="/art/modes/mode_coordinates.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-2 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-cizgi text-metin font-semibold">
                      30s
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="coordinates" className="w-[18px] h-[18px] text-ana shrink-0" />
                      <span className="truncate">{t('lobby.coordTitle')}</span>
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
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-yuzey-ic border-b border-cizgi">
                    <img
                      src="/art/modes/mode_tv.webp"
                      alt=""
                      aria-hidden="true"
                      width={640}
                      height={360}
                      className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/45 to-transparent pointer-events-none" />
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-yuzey/90 backdrop-blur-xs border border-tehlike/45 text-tehlike">
                      <span className="w-1.5 h-1.5 rounded-full bg-tehlike animate-pulse" /> LIVE
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0">
                      <StudioMenuIcon name="tv" className="w-[18px] h-[18px] text-tehlike shrink-0" />
                      <span className="truncate">{t('lobby.tvTitle')}</span>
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
                  className="w-16 h-9 rounded-lg object-cover object-center border border-cizgi shrink-0"
                />
                <div className="min-w-0">
                  <h1 className="text-lg font-extrabold text-metin flex items-center gap-2">
                    <StudioMenuIcon name="open" className="w-5 h-5 text-ana shrink-0" />
                    <span className="truncate">Açık Odalar & Canlı Maçlar</span>
                  </h1>
                  <p className="text-xs text-metin-soluk mt-0.5">
                    Bekleyen odalara tek tıkla katıl, kodla bağlan veya devam eden maçları canlı izle.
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
                  <RefreshCw className="w-3.5 h-3.5" /> Yenile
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
                    className="mx-auto w-44 aspect-[16/9] rounded-xl object-cover object-center border border-cizgi shadow-xs"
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
          <div className="kart p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-metin flex items-center gap-2">
                  <StudioMenuIcon name="bot" className="w-5 h-5 text-ana shrink-0" />
                  <span>{lang === 'en' ? 'Maia-3 bots with human playing styles' : 'Maia-3 ile farklı oyun tarzları'}</span>
                </h1>
                <p className="text-xs text-metin-soluk mt-1">
                  {lang === 'en'
                    ? 'Maia learns from millions of human games and runs in your browser. Review the game with Stockfish afterwards.'
                    : 'Milyonlarca insan maçıyla eğitilen Maia tarayıcında çalışır. Maç bitince Stockfish ile analiz yapabilirsin.'}
                </p>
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
              <img
                src="/art/modes/mode_maia.webp"
                alt=""
                aria-hidden="true"
                width={640}
                height={360}
                className="hidden sm:block w-40 aspect-[16/9] rounded-xl object-cover object-center border border-cizgi shrink-0 shadow-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {MAIA_BOTS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBotId(b.id)}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1.5 touch-manipulation ${
                    botId === b.id
                      ? 'bg-yuzey-2 border-ana text-metin'
                      : 'bg-zemin border-cizgi text-metin hover:border-ana/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={b.avatarImg}
                      alt={b.name}
                      width={44}
                      height={44}
                      className="w-11 h-11 rounded-xl object-cover object-center border border-cizgi shrink-0 shadow-xs"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <TitleBadge title={b.title} size="xs" />
                        <span className="text-xs font-bold truncate">{b.name}</span>
                      </div>
                      <div className="font-mono text-[11px] text-metin-soluk">{b.elo} ELO</div>
                    </div>
                  </div>
                  <div className="text-[11px] font-semibold text-ana leading-none">
                    {lang === 'en' ? b.styleEn : b.styleLabel}
                  </div>
                  <div className="text-[10px] text-metin-soluk leading-snug">{lang === 'en' ? b.bioEn : b.shortBio}</div>
                </button>
              ))}
            </div>

            {/* Bot Avantaj / Handikap & Körleme Seçenekleri */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-zemin border border-cizgi text-xs">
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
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
                <StudioMenuIcon name="bot" active className="w-4 h-4 shrink-0" /> {t('lobby.startBot')}
              </button>
            </div>
          </div>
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
            {siteName} v4 • {t('lobby.footerLicense')}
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
