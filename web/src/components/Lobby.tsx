import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Crosshair,
  Crown,
  Eye,
  Flame,
  Globe,
  History,
  Keyboard,
  Monitor,
  Moon,
  Plus,
  Puzzle,
  RefreshCw,
  Scale,
  Settings,
  Shield,
  Smartphone,
  Sun,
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
import { MAIA_BOTS, type BotPersonalityId } from '../engine/maia';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { useI18n } from '../i18n';
import {
  getEffectiveDailyStreak,
  loadCoordBest,
  loadPuzzleStats,
  loadStormStats,
  todayIsoDate,
} from '../storage/training';
import type { Tema } from '../storage/tema';
import { formatTimeControl } from '../utils/chessHelpers';
import { fetchDailyPuzzle, loadPuzzleIndex } from '../utils/lichessApi';
import { TitleBadge } from './TitleBadge';

export type LobbySection = 'play' | 'open' | 'bot' | 'analyze';

interface LobbyProps {
  profile: UserProfile | null;
  authToken: string;
  tema: Tema;
  section?: LobbySection;
  onChangeSection?: (s: LobbySection) => void;
  siteConfig?: SiteConfig | null;
  hideDesktopHeader?: boolean;
  onlineFriendsCount: number;
  pendingRequestsCount: number;
  openRooms: OpenRoomListing[];
  correspondenceGames?: CorrespondenceGameSummary[];
  queueCounts: Record<string, number>;
  activeQueueKey: string | null;
  queueSearchRange: number | null;
  showInstallBtn: boolean;
  initialError?: string | null;
  onEnterRoom: (opts: { roomCode: string; name: string; spectate: boolean }) => void;
  onStartBot: (opts: { botId: BotPersonalityId; playerColor: Color }) => void;
  onOpenSandbox: (opts?: { initialFen?: string; pgn?: string }) => void;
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
  onJoinQueue: (timeKey: string, tc: TimeControl) => void;
  onLeaveQueue: () => void;
  onRefreshOpenRooms: () => void;
  onOpenFriends: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onCycleTema: () => void;
  onOpenShortcuts: () => void;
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

export function Lobby({
  profile,
  authToken,
  tema,
  section: controlledSection,
  onChangeSection,
  siteConfig,
  hideDesktopHeader = false,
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
  onOpenSandbox,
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
  onJoinQueue,
  onLeaveQueue,
  onRefreshOpenRooms,
  onOpenFriends,
  onOpenHistory,
  onOpenSettings,
  onCycleTema,
  onOpenShortcuts,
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
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(initialError || null);

  // Maia Bot ayarları
  const [botId, setBotId] = useState<BotPersonalityId>('mert');
  const [botColorPref, setBotColorPref] = useState<ColorPreference>('w');

  // Hızlı FEN/PGN analiz kutusu
  const [quickImport, setQuickImport] = useState('');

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

  const handleCreateRoom = async () => {
    setLoading(true);
    setErr(null);
    try {
      const { tc } = getSelectedTimeControl();
      const parsed960 =
        chess960Mode && !customFen.trim() && chess960IndexInput.trim() !== ''
          ? Math.max(0, Math.min(959, Math.round(Number(chess960IndexInput))))
          : undefined;
      const res = await fetch(`${apiUrl}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          initialMs: tc.initialMs,
          incrementMs: tc.incrementMs,
          daysPerMove: daysPerMove ?? undefined,
          chess960: chess960Mode && !customFen.trim() ? true : undefined,
          chess960Index:
            parsed960 !== undefined && Number.isFinite(parsed960) ? parsed960 : undefined,
          colorPref,
          isPublic,
          initialFen: customFen.trim() || undefined,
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
  const totalQueued = Object.values(queueCounts).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const isAdmin = profile?.role === 'admin';
  const siteName = siteConfig?.siteName || 'CloudChess';
  const heroTitle = siteConfig?.heroTitle || siteName;
  const heroSubtitle = siteConfig?.heroSubtitle?.trim() || '';

  const TemaIcon = tema === 'acik' ? Sun : tema === 'koyu' ? Moon : Monitor;
  const temaTitle =
    tema === 'acik'
      ? 'Tema: Açık (Sıcak keten) — Değiştir'
      : tema === 'koyu'
        ? 'Tema: Koyu (Sıcak kömür) — Değiştir'
        : 'Tema: Sistem — Değiştir';

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      {/* Üst gezinme — masaüstünde AppShell sol çubuğu olduğu için yalnızca mobilde görünür */}
      <header
        className={`w-full border-b border-cizgi bg-yuzey/95 backdrop-blur sticky top-0 z-20 ${
          hideDesktopHeader ? 'md:hidden' : ''
        }`}
      >
        <div className="max-w-4xl mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg?v=2" alt={siteName} className="w-8 h-8 rounded-xl shrink-0" />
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
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-safran hover:opacity-90 text-safran-ustu font-bold"
                title="GM Yönetim Merkezi"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Yönetim</span>
              </button>
            )}

            {showInstallBtn && (
              <button
                onClick={onOpenInstall}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-safran/20 border border-safran/50 text-metin hover:bg-safran/30 font-semibold"
                title="Ana Ekrana Ekle"
              >
                <Smartphone className="w-3.5 h-3.5 text-ana" />
                <span className="hidden sm:inline">Yükle</span>
              </button>
            )}

            <button
              onClick={onOpenFriends}
              className="relative inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-ana" />
              <span className="hidden sm:inline">Arkadaşlar</span>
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
              onClick={onOpenHistory}
              className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
              title="Oyun Geçmişi"
            >
              <History className="w-4 h-4 text-ana" />
            </button>

            <button
              id="btn-tema-degistir"
              onClick={onCycleTema}
              className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
              title={temaTitle}
              aria-label={temaTitle}
            >
              <TemaIcon className="w-4 h-4 text-ana" />
            </button>

            <button
              onClick={onOpenShortcuts}
              className="hidden sm:inline-flex p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
              title="Klavye Kısayolları (?)"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            <button
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
              title="Ayarlar"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-3.5 py-5 space-y-4">
        {/* Vezir Kapak Kartı (sade, işlev odaklı Chess.com tarzı) */}
        <section className="kart overflow-hidden grid grid-cols-1 sm:grid-cols-[1fr_240px] items-stretch">
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-metin leading-none">
                  {heroTitle}
                </h1>
                {isAdmin && onOpenAdmin && (
                  <button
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

                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi font-mono text-[11px] text-metin-soluk tabular">
                  <Zap className="w-3 h-3 text-safran" />
                  {totalQueued} {t('lobby.inQueue')}
                </span>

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
                onClick={handleQuickQueue}
                className={`btn-tok ${
                  activeQueueKey === selectedTime.key ? 'btn-tehlike' : 'btn-tok-ana'
                } inline-flex items-center justify-center gap-2 text-sm`}
              >
                <Zap className="w-4 h-4" />
                {activeQueueKey === selectedTime.key
                  ? `${t('lobby.searching')} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
                  : daysPerMove !== null || chess960Mode
                    ? `${t('lobby.createRoom')} (${chess960Mode ? '960' : selectedTimeLabel})`
                    : `${t('lobby.quickMatch')} (${selectedTimeLabel})`}
              </button>
              <button
                onClick={() => setSection('bot')}
                className="btn-tok btn-ikincil inline-flex items-center justify-center gap-2 text-sm"
              >
                <Bot className="w-4 h-4" /> {t('lobby.playBot')}
              </button>
              {onOpenLichess && (
                <button
                  type="button"
                  onClick={onOpenLichess}
                  className="btn-tok btn-ikincil inline-flex items-center justify-center gap-2 text-sm"
                >
                  <Crown className="w-4 h-4 text-safran" /> {t('lobby.playLichess')}
                </button>
              )}
            </div>
          </div>

          <div className="relative min-h-[156px] sm:min-h-0 bg-yuzey-ic overflow-hidden border-t sm:border-t-0 sm:border-l border-cizgi">
            <img
              src="/queen-hero-800.webp"
              srcSet="/queen-hero-480.webp 480w, /queen-hero-800.webp 800w, /queen-hero-1200.webp 1200w"
              sizes="(min-width: 640px) 50vw, 100vw"
              alt={t('lobby.heroAlt')}
              width={1200}
              height={896}
              className="w-full h-full object-cover object-center"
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

        {/* Mod sekmeleri */}
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-yuzey border border-cizgi text-xs font-semibold">
          <button
            onClick={() => setSection('play')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'play'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Swords className="w-3.5 h-3.5" /> {t('lobby.tabPlay')}
          </button>
          <button
            onClick={() => {
              setSection('open');
              onRefreshOpenRooms();
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'open'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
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
            onClick={() => setSection('bot')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'bot'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> {t('lobby.tabBot')}
          </button>
          <button
            onClick={() => setSection('analyze')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'analyze'
                ? 'bg-ana text-ana-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> {t('lobby.tabAnalyze')}
          </button>
        </div>

        {/* 1. OYNA: Hızlı Eşleştirme + Oda Kur + Oda Koduyla Katıl */}
        {section === 'play' && (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-4 items-start">
            <div className="kart p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-metin">{t('lobby.timeAndRoom')}</h2>
                <button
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
                      const qCount = queueCounts[p.key] ?? 0;
                      const active = daysPerMove === null && presetIdx === idx;
                      return (
                        <button
                          key={p.key}
                          onClick={() => {
                            setDaysPerMove(null);
                            setPresetIdx(idx);
                          }}
                          className={`relative py-2.5 px-1.5 rounded-xl border text-center transition-colors ${
                            active
                              ? 'bg-safran text-safran-ustu border-safran font-bold'
                              : 'bg-zemin text-metin border-cizgi hover:border-ana/60'
                          }`}
                        >
                          <div className="text-xs font-mono font-bold leading-none">{p.label}</div>
                          <div
                            className={`text-[10px] mt-1 ${
                              active ? 'text-safran-ustu/80' : 'text-metin-soluk'
                            }`}
                          >
                            {p.tag}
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
                          className={`py-1.5 px-2 rounded-xl border text-[11px] font-mono transition-colors ${
                            active
                              ? 'bg-safran text-safran-ustu border-safran font-bold'
                              : 'bg-zemin text-metin-soluk border-cizgi hover:border-ana/60 hover:text-metin'
                          }`}
                        >
                          {cp.days} {t('lobby.dayPerMove')}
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
                        onClick={() => setColorPref(opt.id)}
                        className={`py-1.5 rounded-lg border text-xs font-medium transition-colors ${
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

              {/* Ana Aksiyonlar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={handleQuickQueue}
                  disabled={daysPerMove !== null || chess960Mode}
                  title={
                    daysPerMove !== null || chess960Mode
                      ? t('lobby.startWithRoomHint')
                      : undefined
                  }
                  className={`btn-tok ${
                    activeQueueKey === selectedTime.key ? 'btn-tehlike' : 'btn-tok-ana'
                  } flex items-center justify-center gap-2 text-sm disabled:opacity-45`}
                >
                  <Zap className="w-4 h-4" />
                  {activeQueueKey === selectedTime.key
                    ? `${t('lobby.searching')} (${queueSearchRange ? `±${queueSearchRange}` : t('lobby.openRange')}) — ${t('lobby.cancel')}`
                    : daysPerMove !== null || chess960Mode
                      ? t('lobby.startWithRoom')
                      : `${t('lobby.ratedMatch')} (${selectedTime.key})`}
                </button>

                <button
                  disabled={loading}
                  onClick={handleCreateRoom}
                  className="btn-tok btn-ikincil flex items-center justify-center gap-2 text-sm"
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
                  disabled={loading}
                  onClick={() => handleJoinCode(false)}
                  className="btn-tok btn-tok-ana text-xs whitespace-nowrap px-2"
                >
                  {t('lobby.joinPlayer')}
                </button>
                <button
                  disabled={loading}
                  onClick={() => handleJoinCode(true)}
                  className="btn-tok btn-ikincil flex items-center justify-center gap-1.5 text-xs whitespace-nowrap px-2"
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" /> {t('lobby.spectate')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. AÇIK ODALAR & CANLI MAÇLAR */}
        {section === 'open' && (
          <div className="kart p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-metin">Açık Odalar & Canlı Maçlar</h2>
                <p className="text-[11px] text-metin-soluk">
                  Bekleyen odalara tek tıkla katıl veya devam eden maçları canlı izle.
                </p>
              </div>
              <button
                onClick={onRefreshOpenRooms}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Yenile
              </button>
            </div>

            {openRooms.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-3">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-zemin border border-cizgi flex items-center justify-center text-2xl text-ana">
                  ♛
                </div>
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
                        onClick={() => handleJoinCode(false, r.roomCode)}
                        className="px-3 py-1.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold shrink-0"
                      >
                        {t('lobby.join')}
                      </button>
                    ) : (
                      <button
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
        )}

        {/* 3. MAİA-3 KİŞİLİKLİ BOTLAR */}
        {section === 'bot' && (
          <div className="kart p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-metin">
                Maia-3 İnsan-Benzeri Kişilikli Botlar
              </h2>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                Milyonlarca insan maçından eğitilen Maia sinir ağı tarayıcında çalışır; maç bitince
                Stockfish ile tam analiz yapabilirsin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {MAIA_BOTS.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setBotId(b.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors flex flex-col gap-1.5 ${
                    botId === b.id
                      ? 'bg-yuzey-2 border-ana text-metin'
                      : 'bg-zemin border-cizgi text-metin hover:border-ana/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold shrink-0 ${b.avatarBg}`}
                    >
                      {b.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <TitleBadge title={b.title} size="xs" />
                        <span className="text-xs font-bold truncate">{b.name}</span>
                      </div>
                      <div className="font-mono text-[11px] text-metin-soluk">{b.elo} ELO</div>
                    </div>
                  </div>
                  <div className="text-[11px] font-semibold text-ana leading-none">
                    {b.styleLabel}
                  </div>
                  <div className="text-[10px] text-metin-soluk leading-snug">{b.shortBio}</div>
                </button>
              ))}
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
                    onClick={() => setBotColorPref(opt.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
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
                onClick={() => {
                  const chosen: Color =
                    botColorPref === 'random'
                      ? Math.random() < 0.5
                        ? 'w'
                        : 'b'
                      : botColorPref;
                  onStartBot({ botId, playerColor: chosen });
                }}
                className="btn-tok btn-tok-ana inline-flex items-center gap-2 text-sm"
              >
                <Bot className="w-4 h-4" /> {t('lobby.startBot')}
              </button>
            </div>
          </div>
        )}

        {/* 4. ANALİZ TAHTASI & FEN / PGN YÜKLE */}
        {section === 'analyze' && (
          <div className="kart p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-metin">
                Analiz Tahtası, Lichess Kaşif & FEN/PGN İçe Aktar
              </h2>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                Herhangi bir maçın PGN&apos;ini veya özel FEN konumunu yapıştırıp Stockfish +
                Lichess Usta Kaşifi ile incele.
              </p>
            </div>

            <textarea
              rows={4}
              value={quickImport}
              onChange={(e) => setQuickImport(e.target.value)}
              placeholder="İsteğe bağlı: PGN veya FEN yapıştır..."
              className="w-full p-3 rounded-xl bg-zemin border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-ana"
            />

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const raw = quickImport.trim();
                  if (!raw) {
                    onOpenSandbox();
                  } else if (raw.includes('/') && !raw.includes('1.')) {
                    onOpenSandbox({ initialFen: raw });
                  } else {
                    onOpenSandbox({ pgn: raw });
                  }
                }}
                className="btn-tok btn-tok-ana inline-flex items-center gap-2 text-xs"
              >
                <Compass className="w-4 h-4" />
                {quickImport.trim() ? 'Yapıştırılanı Analiz Et' : 'Boş Analiz Tahtasını Aç'}
              </button>
            </div>
          </div>
        )}

        {/* Yarışma & Topluluk: Turnuvalar, Kulüpler, Liderlik (dengeli 3'lü ızgara) */}
        <section className="space-y-2 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-metin-soluk">
              {t('lobby.competeHeading')}
            </h2>
            <span className="text-[11px] text-metin-soluk">Arena • Swiss • Glicko-2</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Arena & İsviçre Turnuvaları */}
            <button
              type="button"
              onClick={onOpenTournaments}
              className="group text-left p-3.5 kart hover:border-ana transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                  <Trophy className="w-4 h-4 text-ana shrink-0" />
                  <span className="truncate">{t('lobby.tournamentsTitle')}</span>
                </span>
                {activeTournamentsCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-ana/20 text-ana font-bold shrink-0">
                    {activeTournamentsCount}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey-2 text-metin-soluk font-semibold shrink-0">
                    Arena/Swiss
                  </span>
                )}
              </div>
              <p className="text-[11px] text-metin-soluk leading-snug">
                {t('lobby.tournamentsDesc')}
              </p>
              <div className="text-[11px] font-mono text-ana pt-0.5">
                {t('lobby.tournamentsCta')}
              </div>
            </button>

            {/* Kulüpler & Takımlar */}
            {onOpenClubs && (
              <button
                type="button"
                onClick={onOpenClubs}
                className="group text-left p-3.5 kart hover:border-ana transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                    <Shield className="w-4 h-4 text-ana shrink-0" />
                    <span className="truncate">{t('lobby.clubsTitle')}</span>
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk font-semibold shrink-0">
                    {t('lobby.clubsBadge')}
                  </span>
                </div>
                <p className="text-[11px] text-metin-soluk leading-snug">
                  {t('lobby.clubsDesc')}
                </p>
                <div className="text-[11px] font-mono text-ana pt-0.5">
                  {t('lobby.clubsCta')}
                </div>
              </button>
            )}

            {/* Top 50 Lider Tablosu */}
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="group text-left p-3.5 kart hover:border-safran transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                  <Award className="w-4 h-4 text-safran shrink-0" />
                  <span className="truncate">{t('lobby.leaderboardTitle')}</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk font-semibold shrink-0">
                  Glicko-2
                </span>
              </div>
              <p className="text-[11px] text-metin-soluk leading-snug">
                {t('lobby.leaderboardDesc')}
              </p>
              <div className="text-[11px] font-mono text-safran pt-0.5">
                {t('lobby.leaderboardCta')}
              </div>
            </button>
          </div>
        </section>

        {/* Antrenman & Canlı İzle (dengeli 4'lü ızgara) */}
        <section className="space-y-2 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-metin-soluk">
              {t('lobby.trainHeading')}
            </h2>
            <span className="text-[11px] text-metin-soluk">{t('lobby.trainSub')}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Bulmaca Fırtınası (3 dk / 3 Can) */}
            <button
              type="button"
              onClick={() => onOpenPuzzles('storm')}
              className="group text-left p-3.5 kart hover:border-safran transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                  <Zap className="w-4 h-4 text-safran shrink-0" />
                  <span className="truncate">{t('lobby.stormTitle')}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-safran/20 text-safran font-bold shrink-0">
                  3m
                </span>
              </div>
              <p className="text-[11px] text-metin-soluk leading-snug">
                {t('lobby.stormDesc')}
              </p>
              <div className="flex items-center gap-3 text-[11px] font-mono text-metin pt-0.5 tabular">
                <span className={stormStats.bestScore > 0 ? 'text-ana font-bold' : 'text-metin-soluk'}>
                  {stormStats.bestScore > 0
                    ? `Rekor: ${stormStats.bestScore}`
                    : '—'}
                </span>
              </div>
            </button>

            {/* Günün Bulmacası & Taktik */}
            <button
              onClick={() => onOpenPuzzles('daily')}
              className="group text-left p-3.5 kart hover:border-safran transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                  <Puzzle className="w-4 h-4 text-ana shrink-0" />
                  <span className="truncate">{t('lobby.puzzlesTitle')}</span>
                </span>
                {dailyDoneToday ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-ana shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> OK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-safran/25 text-metin font-semibold shrink-0">
                    <Calendar className="w-3 h-3" />
                    {dailyRating ? `${dailyRating}` : t('lobby.dailyReady')}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-metin-soluk leading-snug">
                {puzzleDbCount.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')} Lichess &amp;{' '}
                {t('lobby.dailyReady')}.
              </p>
              <div className="flex items-center gap-3 text-[11px] font-mono text-metin pt-0.5 tabular">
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
            </button>

            {/* Koordinat Antrenörü */}
            <button
              onClick={onOpenCoordinates}
              className="group text-left p-3.5 kart hover:border-ana transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                  <Crosshair className="w-4 h-4 text-ana shrink-0" />
                  <span className="truncate">{t('lobby.coordTitle')}</span>
                </span>
                <span className="text-[10px] font-mono text-metin-soluk shrink-0">30s</span>
              </div>
              <p className="text-[11px] text-metin-soluk leading-snug">
                {t('lobby.coordDesc')}
              </p>
              <div className="text-[11px] font-mono text-metin pt-0.5 tabular">
                {bestCoordOverall > 0 ? (
                  <span className="text-ana">{bestCoordOverall} pts</span>
                ) : (
                  <span className="text-metin-soluk">30s</span>
                )}
              </div>
            </button>

            {/* Lichess Canlı TV */}
            <button
              onClick={onOpenTv}
              className="group text-left p-3.5 kart hover:border-ana transition-colors space-y-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin min-w-0 truncate">
                  <Tv className="w-4 h-4 text-tehlike shrink-0" />
                  <span className="truncate">{t('lobby.tvTitle')}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-tehlike shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-tehlike animate-pulse" /> LIVE
                </span>
              </div>
              <p className="text-[11px] text-metin-soluk leading-snug">
                {t('lobby.tvDesc')}
              </p>
              <div className="text-[11px] text-metin-soluk pt-0.5">
                Bullet • Blitz • Rapid • 960
              </div>
            </button>
          </div>
        </section>

        {err && (
          <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-center text-xs text-tehlike">
            {err}
          </div>
        )}
      </main>

      <footer className="border-t border-cizgi py-3 px-4">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-metin-soluk">
          <span>
            {siteName} v4 • {t('lobby.footerLicense')}
          </span>
          <button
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
