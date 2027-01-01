import { parseRoomQuery, roomInviteUrl } from './utils/roomInvite';
import { localizeResult } from './i18n/serverMessages';
import { uiText, isEnglish } from './i18n/language.ts';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CloudGameRecord,
  Color,
  CorrespondenceGameSummary,
  GameInvite,
  PublicUserProfile,
} from '../../shared/protocol';
import { soundEngine } from './audio/sounds';
import type { ReviewContext } from './components/AnalysisSandboxView';
import { AppShell, type AppNavSection } from './components/AppShell';
import { HubNav, HubScreen } from './components/HubNav';
import type { BotConfig } from './components/BotGameView';
import { InviteToast } from './components/InviteToast';
import { Lobby, type LobbySection } from './components/Lobby';
import type { SessionConfig } from './components/RoomView';
import { SiteBanner } from './components/SiteBanner';
import { RecoveryDialog } from './components/RecoveryCode';
import { useAuthAndSocial } from './hooks/useAuthAndSocial';
import { getWorkerApiUrl } from './hooks/useChessRoom';
import { usePwaInstall } from './hooks/usePwaInstall';
import { getStoredLang, useI18n } from './i18n';
import {
  clearPendingLichessOAuth,
  completeLichessOAuthCallback,
  hasPendingLichessOAuth,
} from './lichess/auth';
import {
  clearGameHistory,
  deleteGame,
  ensureLegacyHistoryMigrated,
  getGameHistory,
  type SavedGame,
} from './storage/history';
import {
  loadSettings,
  saveSettings,
  SettingsContext,
  type UserSettings,
} from './storage/settings';
import { temayiOku, temayiUygula, type Tema } from './storage/tema';
import { showLocalNotificationIfHidden } from './utils/notifications';
import { getRouteMetaForScreen, parseRoutePath, screenToPath } from './utils/routes';

const RoomView = lazy(() =>
  import('./components/RoomView').then((m) => ({ default: m.RoomView }))
);
const BotGameView = lazy(() =>
  import('./components/BotGameView').then((m) => ({ default: m.BotGameView }))
);
const AnalysisSandboxView = lazy(() =>
  import('./components/AnalysisSandboxView').then((m) => ({ default: m.AnalysisSandboxView }))
);
const PuzzleView = lazy(() =>
  import('./components/PuzzleView').then((m) => ({ default: m.PuzzleView }))
);
const CoordinateTrainer = lazy(() =>
  import('./components/CoordinateTrainer').then((m) => ({ default: m.CoordinateTrainer }))
);
const LichessTvView = lazy(() =>
  import('./components/LichessTvView').then((m) => ({ default: m.LichessTvView }))
);
const LichessPlayView = lazy(() =>
  import('./components/LichessPlayView').then((m) => ({ default: m.LichessPlayView }))
);
const LeaderboardView = lazy(() =>
  import('./components/LeaderboardView').then((m) => ({ default: m.LeaderboardView }))
);
const TournamentsView = lazy(() =>
  import('./components/TournamentsView').then((m) => ({ default: m.TournamentsView }))
);
const ClubsView = lazy(() =>
  import('./components/ClubsView').then((m) => ({ default: m.ClubsView }))
);
const InsightsView = lazy(() =>
  import('./components/InsightsView').then((m) => ({ default: m.InsightsView }))
);
const OpeningsRepertoireView = lazy(() =>
  import('./components/OpeningsRepertoireView').then((m) => ({
    default: m.OpeningsRepertoireView,
  }))
);
const EndgameTrainerView = lazy(() =>
  import('./components/EndgameTrainerView').then((m) => ({ default: m.EndgameTrainerView }))
);
const AdminPanelModal = lazy(() =>
  import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal }))
);
const PracticeFromPositionModal = lazy(() =>
  import('./components/PracticeFromPositionModal').then((m) => ({
    default: m.PracticeFromPositionModal,
  }))
);
const AccountFriendsDrawer = lazy(() =>
  import('./components/AccountFriendsDrawer').then((m) => ({ default: m.AccountFriendsDrawer }))
);
const FriendProfileModal = lazy(() =>
  import('./components/FriendProfileModal').then((m) => ({ default: m.FriendProfileModal }))
);
const ReportModal = lazy(() =>
  import('./components/ReportModal').then((m) => ({ default: m.ReportModal }))
);
const HistoryDrawer = lazy(() =>
  import('./components/HistoryDrawer').then((m) => ({ default: m.HistoryDrawer }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const ShortcutsModal = lazy(() =>
  import('./components/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal }))
);
const AboutLicensesModal = lazy(() =>
  import('./components/AboutLicensesModal').then((m) => ({ default: m.AboutLicensesModal }))
);
const InstallPwaModal = lazy(() =>
  import('./components/InstallPwaModal').then((m) => ({ default: m.InstallPwaModal }))
);
const ImportGamesModal = lazy(() =>
  import('./components/ImportGamesModal').then((m) => ({ default: m.ImportGamesModal }))
);

function savedGameToReviewContext(g: SavedGame): ReviewContext {
  return {
    id: g.id,
    userColor: g.userColor,
    pgn: g.pgn,
    initialFen: g.initialFen,
    result: g.result,
    whiteName: g.whiteName,
    blackName: g.blackName,
    openingLabel: g.opening,
    autoAnalyze: true,
  };
}

type ActiveScreen =
  | { kind: 'lobby' }
  | { kind: 'room'; session: SessionConfig }
  | { kind: 'bot'; config: BotConfig }
  | {
      kind: 'analysis';
      ctx?: ReviewContext;
      fromLesson?: { tab: 'endgame' | 'positional'; positionalId?: string };
      fromInsights?: { openRetry?: boolean };
    }
  | { kind: 'puzzles'; mode: 'daily' | 'training' | 'storm'; theme?: string; planDate?: string }
  | { kind: 'coordinates' }
  | { kind: 'insights'; openRetry?: boolean }
  | { kind: 'openings'; initialTab?: 'explorer' | 'repertoire' | 'review' | 'courses'; courseId?: string; target?: import('./utils/courseDeviation').CourseTarget }
  | { kind: 'lessons'; initialTab?: 'endgame' | 'positional' | 'atlas'; atlasId?: string; positionalId?: string }
  | { kind: 'tv' }
  | { kind: 'lichess' }
  | { kind: 'leaderboard' }
  | { kind: 'tournaments'; tournamentId?: string; simulId?: string }
  | { kind: 'clubs'; inviteCode?: string };

function ScreenFallback() {
  const { t } = useI18n();
  return (
    <div className="min-h-[60vh] bg-zemin text-metin-soluk flex items-center justify-center text-xs font-medium">
      {t('app.loadingBoard')}
    </div>
  );
}

function routeToScreen(pathname: string): { screen: ActiveScreen; lobbySection: LobbySection } {
  const parsed = parseRoutePath(pathname);
  if (parsed.screenKind === 'puzzles') {
    return { screen: { kind: 'puzzles', mode: parsed.puzzleMode }, lobbySection: parsed.lobbySection };
  }
  if (parsed.screenKind === 'lobby') {
    return { screen: { kind: 'lobby' }, lobbySection: parsed.lobbySection };
  }
  if (
    parsed.screenKind === 'analysis' ||
    parsed.screenKind === 'coordinates' ||
    parsed.screenKind === 'insights' ||
    parsed.screenKind === 'openings' ||
    parsed.screenKind === 'lessons' ||
    parsed.screenKind === 'tv' ||
    parsed.screenKind === 'lichess' ||
    parsed.screenKind === 'leaderboard' ||
    parsed.screenKind === 'tournaments' ||
    parsed.screenKind === 'clubs'
  ) {
    return { screen: { kind: parsed.screenKind }, lobbySection: 'play' };
  }
  return { screen: { kind: 'lobby' }, lobbySection: 'play' };
}

function getInitialRouteState(): { screen: ActiveScreen; lobbySection: LobbySection } {
  if (typeof window === 'undefined') {
    return { screen: { kind: 'lobby' }, lobbySection: 'play' };
  }
  const sp = new URLSearchParams(window.location.search);
  if (
    sp.has('room') ||
    sp.has('tournament') ||
    sp.has('simul') ||
    sp.has('clubInvite') ||
    (hasPendingLichessOAuth() && (sp.has('code') || sp.has('error')))
  ) {
    return { screen: { kind: 'lobby' }, lobbySection: 'play' };
  }
  return routeToScreen(window.location.pathname);
}

export default function App() {
  const { lang, setLang } = useI18n();
  const social = useAuthAndSocial();
  const pwa = usePwaInstall();

  const initialRouteRef = useRef<{ screen: ActiveScreen; lobbySection: LobbySection } | null>(null);
  if (!initialRouteRef.current) {
    initialRouteRef.current = getInitialRouteState();
  }

  const [screen, setScreen] = useState<ActiveScreen>(initialRouteRef.current.screen);
  const [lobbySection, setLobbySection] = useState<LobbySection>(initialRouteRef.current.lobbySection);
  const isPoppingRef = useRef(false);
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [mailNotice, setMailNotice] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [libraryVersion, setLibraryVersion] = useState(0);
  const [adminOpen, setAdminOpen] = useState(false);
  const [licensesOpen, setLicensesOpen] = useState(false);
  const [inspectUserId, setInspectUserId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<PublicUserProfile | null>(null);
  const [correspondenceGames, setCorrespondenceGames] = useState<CorrespondenceGameSummary[]>([]);
  const [pendingClubTournamentId, setPendingClubTournamentId] = useState<string | undefined>(
    undefined
  );
  const [lichessConnecting, setLichessConnecting] = useState(false);
  const [lichessAuthKey, setLichessAuthKey] = useState(0);
  const [lichessNotice, setLichessNotice] = useState<string | null>(null);
  const [activeLichessGame, setActiveLichessGame] = useState(false);
  const [practiceTarget, setPracticeTarget] = useState<{
    fen: string;
    initialColor?: Color;
    title?: string;
  } | null>(null);

  const [historyList, setHistoryList] = useState<SavedGame[]>([]);
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [tema, setTema] = useState<Tema>(() => temayiOku());
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  useEffect(() => {
    const hash = window.location.hash;
    const verify = hash.match(/^#email-verify=([a-f0-9]{64})$/i);
    const reset = hash.match(/^#password-reset=([a-f0-9]{64})$/i);
    if (!verify && !reset) return;
    window.history.replaceState({}, '', window.location.pathname + window.location.search);
    if (reset) {
      setResetToken(reset[1].toLowerCase());
      setFriendsOpen(true);
      return;
    }
    void fetch(getWorkerApiUrl() + '/api/auth/email/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: verify![1].toLowerCase() }),
    }).then(async (res) => {
      const data = await res.json().then(localizeResult).catch(() => ({} as { ok?: boolean; error?: string }));
      if (res.ok && data.ok) {
        social.setEmailState({ emailVerified: true, needsEmail: false });
        setMailNotice(uiText("E-posta doğrulandı.", "Email verified."));
      } else {
        setMailNotice(data.error || uiText("Doğrulama bağlantısı geçersiz veya süresi doldu.", "Verification link is invalid or expired."));
      }
    }).catch(() => {
      setMailNotice(uiText("Sunucuya ulaşılamadı.", "Could not reach the server."));
    });
  }, [social.setEmailState]);

  useEffect(() => {
    if (social.needsEmail) setFriendsOpen(true);
  }, [social.needsEmail]);

  useEffect(() => {
    let timerId: number | undefined;
    let idleId: number | undefined;
    const run = () => {
      void ensureLegacyHistoryMigrated();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(run, { timeout: 1500 });
    } else {
      timerId = window.setTimeout(run, 1500);
    }
    return () => {
      if (idleId !== undefined && typeof w.cancelIdleCallback === 'function') {
        w.cancelIdleCallback(idleId);
      }
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
    };
  }, []);

  const prevInviteCountRef = useRef(0);
  useEffect(() => {
    const count = social.incomingInvites.length;
    if (count > prevInviteCountRef.current) {
      const latest = social.incomingInvites[0];
      if (latest) {
        showLocalNotificationIfHidden(
          uiText("CloudChess — Maç Daveti", "CloudChess game invitation"),
          (isEnglish() ? `${latest.fromHandle} challenged you to a game!` : `${latest.fromHandle} seni maça davet etti!`),
          `invite-${latest.id}`
        );
      }
    }
    prevInviteCountRef.current = count;
  }, [social.incomingInvites]);

  useEffect(() => {
    const onPopState = () => {
      const sp = new URLSearchParams(window.location.search);
      if (sp.has('room') || sp.has('tournament')) return;
      const next = routeToScreen(window.location.pathname);
      isPoppingRef.current = true;
      setLobbySection(next.lobbySection);
      setScreen(next.screen);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const meta = getRouteMetaForScreen(screen, lobbySection, lang);
    const customSite = social.siteConfig?.siteName;
    document.title =
      customSite && meta.canonicalPath === '/'
        ? `${customSite} — ${lang === 'en' ? 'Real-Time Chess & Analysis' : 'Gerçek Zamanlı Satranç & Analiz'}`
        : meta.title;

    const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descEl) descEl.content = meta.description;
    const canonEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonEl) {
      canonEl.href = `https://cloudchess.online${meta.canonicalPath === '/' ? '/' : meta.canonicalPath}`;
    }

    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      return;
    }

    const sp = new URLSearchParams(window.location.search);
    if (sp.has('room') || sp.has('tournament') || sp.has('code') || sp.has('error')) return;

    const targetPath = screenToPath(screen, lobbySection);
    // A trailing slash from a static host must not create a second history entry.
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    if (targetPath && currentPath !== targetPath) {
      window.history.pushState({}, '', targetPath);
      window.scrollTo(0, 0);
    }
  }, [screen, lobbySection, lang, social.siteConfig?.siteName]);

  const playerName =
    social.profile?.username || localStorage.getItem('chess_username') || uiText("Oyuncu", "Player");

  const updateSettings = useCallback((next: UserSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const updateTema = useCallback((next: Tema) => {
    setTema(next);
    temayiUygula(next);
  }, []);

  const cycleTema = useCallback(() => {
    setTema((prev) => {
      const next: Tema = prev === 'sistem' ? 'acik' : prev === 'acik' ? 'koyu' : 'sistem';
      temayiUygula(next);
      return next;
    });
  }, []);

  useEffect(() => {
    temayiUygula(tema);
    if (tema !== 'sistem' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => temayiUygula('sistem');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [tema]);

  const toggleZenMode = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, zenMode: !prev.zenMode };
      saveSettings(next);
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted(soundEngine.toggleMute());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setHistoryOpen(false);
        setFriendsOpen(false);
        setInstallOpen(false);
        setImportOpen(false);
        setAdminOpen(false);
        setLicensesOpen(false);
        setInspectUserId(null);
        setReportTarget(null);
        return;
      }
      if (
        e.defaultPrevented ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (
        (e.key === 'z' || e.key === 'Z') &&
        (screen.kind === 'room' ||
          screen.kind === 'bot' ||
          screen.kind === 'lichess' ||
          screen.kind === 'analysis')
      ) {
        toggleZenMode();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleZenMode, toggleMute, screen.kind]);

  const enterRoom = useCallback((cfg: SessionConfig) => {
    setLobbyNotice(null);
    window.history.replaceState({}, '', roomInviteUrl(cfg.roomCode, cfg.spectate));
    setScreen({ kind: 'room', session: cfg });
  }, []);

  const leaveToLobby = useCallback((errorNotice?: string) => {
    window.history.replaceState({}, '', '/');
    if (errorNotice) setLobbyNotice(errorNotice);
    setLobbySection('play');
    setScreen({ kind: 'lobby' });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthCode = params.get('code');
    const oauthState = params.get('state');
    const oauthError = params.get('error');
    if (!oauthState?.startsWith('ccg-') && (oauthCode || oauthError)
        && (window.location.pathname === '/lichess' || oauthState?.startsWith('ccl-') || hasPendingLichessOAuth())) {
      window.history.replaceState({}, '', window.location.pathname);
      setScreen({ kind: 'lichess' });
      if (!oauthState || !hasPendingLichessOAuth(oauthState)) {
        setLichessNotice(lang === 'en' ? 'Please reconnect to Lichess in this tab.' : 'Bu sekmede Lichess bağlantısını yeniden başlat.');
        return;
      }
      if (oauthError) {
        clearPendingLichessOAuth();
        setLichessNotice(lang === 'en' ? 'Lichess sign-in was canceled.' : 'Lichess girişi iptal edildi.');
        return;
      }
      if (oauthCode && oauthState) {
        setLichessConnecting(true);
        setLichessNotice(null);
        completeLichessOAuthCallback(oauthCode, oauthState)
          .then(() => {
            setLichessAuthKey((k) => k + 1);
          })
          .catch((err) => {
            setLichessNotice(err instanceof Error ? err.message : 'Lichess OAuth error');
          })
          .finally(() => {
            setLichessConnecting(false);
          });
        return;
      }
    }

    const rawCode = params.get('room');
    const rawTournament = params.get('tournament');
    const rawSimul = params.get('simul');
    const rawClubInvite = params.get('clubInvite');
    if (rawCode === null) {
      if (rawTournament) {
        setScreen({ kind: 'tournaments', tournamentId: rawTournament.trim().toUpperCase() });
      } else if (rawSimul) {
        setScreen({ kind: 'tournaments', simulId: rawSimul.trim().toUpperCase() });
      } else if (rawClubInvite) {
        setScreen({ kind: 'clubs', inviteCode: rawClubInvite.trim().toUpperCase() });
      }
      return;
    }

    const invite = parseRoomQuery(params);
    const failInvite = (message: string) => {
      leaveToLobby(message);
      window.scrollTo(0, 0);
    };
    if (!invite) {
      failInvite(uiText('Davet bağlantısı geçersiz. Oda kodunu kontrol et.', 'Invalid invitation. Check the room code.'));
      return;
    }
    const { code, spectate: wantSpectate } = invite;
    const savedToken = localStorage.getItem(`chess_token_${code}`) || '';
    const checkQuery = wantSpectate ? '?spectate=1' : '';

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    const initialUrl = window.location.href;
    let cancelled = false;
    const isCurrent = () => !cancelled && window.location.href === initialUrl;
    fetch(`${getWorkerApiUrl()}/api/rooms/${code}/check${checkQuery}`, {
      signal: controller.signal,
      headers: savedToken ? { 'X-Room-Token': savedToken } : undefined,
    }).then(async res => {
      if (!isCurrent()) return;
      if (res.status === 404) {
        failInvite(isEnglish() ? `Room ${code} was not found or has expired.` : `Oda (${code}) bulunamadı veya süresi doldu.`);
        return;
      }
      const data = await res.json() as { ok?: boolean; isFull?: boolean; canRejoin?: boolean };
      if (!isCurrent()) return;
      if (!res.ok || !data.ok) throw new Error();
      enterRoom({
        roomCode: code,
        name: localStorage.getItem('chess_username') || uiText('Oyuncu', 'Player'),
        spectate: wantSpectate || Boolean(data.isFull && !data.canRejoin),
      });
    }).catch(() => {
      if (isCurrent()) failInvite(uiText(
        `Odaya bağlanılamadı. ${code} koduyla tekrar dene.`,
        `Could not connect. Try again with code ${code}.`
      ));
    }).finally(() => window.clearTimeout(timeout));

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!social.matchFound) return;
    showLocalNotificationIfHidden(
      'CloudChess — Rakip Bulundu!',
      (isEnglish() ? `Room ${social.matchFound.roomCode} is ready.` : `Oda ${social.matchFound.roomCode} hazır.`),
      `match-${social.matchFound.roomCode}`
    );
    enterRoom({
      roomCode: social.matchFound.roomCode,
      name: playerName,
      spectate: false,
    });
    social.clearMatchFound();
  }, [social.matchFound, social.clearMatchFound, enterRoom, playerName]);

  const handleAcceptInvite = (invite: GameInvite) => {
    social.dismissInvite(invite.id);
    enterRoom({
      roomCode: invite.roomCode,
      name: playerName,
      spectate: false,
    });
  };

  const handleAnalyzeCloudGame = (g: CloudGameRecord) => {
    setScreen({
      kind: 'analysis',
      ctx: {
        id: g.id,
        userColor: social.profile?.userId && g.white.userId === social.profile.userId ? 'w'
          : social.profile?.userId && g.black.userId === social.profile.userId ? 'b' : undefined,
        isCloudGame: true,
        pgn: g.pgn,
        initialFen: g.initialFen,
        result: g.result,
        whiteName: g.white.handle || g.white.name,
        blackName: g.black.handle || g.black.name,
        openingLabel: g.opening,
        autoAnalyze: true,
      },
    });
  };

  const handleAnalyzeFen = useCallback((fen: string) => {
    setScreen({
      kind: 'analysis',
      ctx: {
        pgn: '',
        initialFen: fen,
        autoAnalyze: false,
      },
    });
  }, []);

  const handleCreateRoomFromFen = async (fen: string) => {
    try {
      const res = await fetch(`${getWorkerApiUrl()}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(social.authToken ? { Authorization: `Bearer ${social.authToken}` } : {}),
        },
        body: JSON.stringify({
          initialMs: 300_000,
          incrementMs: 3_000,
          colorPref: 'w',
          initialFen: fen,
          isPublic: false,
          hostName: playerName,
        }),
      });
      const data = (await res.json().then(localizeResult)) as { roomCode?: string; error?: string };
      if (res.ok && data.roomCode) {
        enterRoom({ roomCode: data.roomCode, name: playerName, spectate: false });
      } else {
        setLobbyNotice(data.error || uiText("Bu konumdan oda oluşturulamadı.", "Could not create a room from this position."));
      }
    } catch {
      setLobbyNotice(uiText("Sunucuya ulaşılamadı.", "Could not reach the server."));
    }
  };

  const friendIds = useMemo(
    () => new Set(social.friends.map((f) => f.userId)),
    [social.friends]
  );

  const blockedUserIds = useMemo(
    () => new Set(social.blockedUsers.map((u) => u.userId)),
    [social.blockedUsers]
  );
  const onlineFriendsCount = useMemo(
    () => social.friends.filter((f) => f.online).length,
    [social.friends]
  );

  const activeNav: AppNavSection = useMemo(() => {
    if (screen.kind === 'lobby') {
      if (lobbySection === 'open') return 'open';
      if (lobbySection === 'bot') return 'bot';
      return 'play';
    }
    return screen.kind;
  }, [screen.kind, lobbySection]);

  const activeTournamentsCount = useMemo(
    () =>
      social.tournaments.filter((t) => t.status === 'upcoming' || t.status === 'running').length,
    [social.tournaments]
  );

  useEffect(() => {
    if (!social.authToken) {
      setCorrespondenceGames([]);
      return;
    }
    if (screen.kind !== 'lobby') return;
    let cancelled = false;
    social.fetchCorrespondenceGames().then((res) => {
      if (!cancelled && res.ok && res.games) {
        setCorrespondenceGames(res.games);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [social.authToken, screen.kind, social.fetchCorrespondenceGames]);

  const handleShellNavigate = useCallback(
    (nav: Exclude<AppNavSection, 'room'>) => {
      if (
        window.location.search.includes('room=') ||
        window.location.search.includes('tournament=') ||
        window.location.search.includes('simul=') ||
        window.location.search.includes('clubInvite=')
      ) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      setLobbyNotice(null);
      if (nav === 'play') {
        setLobbySection('play');
        setScreen({ kind: 'lobby' });
      } else if (nav === 'open') {
        setLobbySection('open');
        setScreen({ kind: 'lobby' });
        social.refreshOpenRooms();
      } else if (nav === 'bot') {
        setLobbySection('bot');
        setScreen({ kind: 'lobby' });
      } else if (nav === 'analysis') {
        setScreen({ kind: 'analysis' });
      } else if (nav === 'puzzles') {
        setScreen({ kind: 'puzzles', mode: 'daily' });
      } else if (nav === 'coordinates') {
        setScreen({ kind: 'coordinates' });
      } else if (nav === 'insights') {
        setScreen({ kind: 'insights' });
      } else if (nav === 'openings') {
        setScreen({ kind: 'openings' });
      } else if (nav === 'lessons') {
        setScreen({ kind: 'lessons' });
      } else if (nav === 'tv') {
        setScreen({ kind: 'tv' });
      } else if (nav === 'lichess') {
        setScreen({ kind: 'lichess' });
      } else if (nav === 'tournaments') {
        setScreen({ kind: 'tournaments' });
      } else if (nav === 'clubs') {
        setScreen({ kind: 'clubs' });
      } else if (nav === 'leaderboard') {
        setScreen({ kind: 'leaderboard' });
      }
    },
    [social]
  );

  return (
    <SettingsContext.Provider value={settings}>
      {social.recovery && <RecoveryDialog code={social.recovery.code} loginName={social.recovery.loginName} onDismiss={social.dismissRecovery} />}
      {mailNotice && (
        <div className="bg-ana/15 border-b border-ana/40 px-4 py-2 text-center text-xs text-ana">
          {mailNotice}
        </div>
      )}
      {social.bannedNotice && (
        <div className="bg-tehlike/15 border-b border-tehlike/40 px-4 py-2 text-center text-xs text-tehlike flex flex-wrap items-center justify-center gap-3">
          <span>{social.bannedNotice}</span>
          <button
            onClick={() => setFriendsOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-tehlike hover:bg-tehlike-hover text-tehlike-ustu font-semibold"
          >
            {uiText("Başka Hesapla Gir", "Switch accounts")}
          </button>
        </div>
      )}

      {social.socialNotice && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-yuzey border border-safran/60 text-xs font-medium text-metin shadow-xl">
          {social.socialNotice}
        </div>
      )}

      <InviteToast
        invites={social.incomingInvites}
        onAccept={handleAcceptInvite}
        onDecline={social.declineInvite}
      />

      <AppShell
        activeNav={activeNav}
        onNavigate={handleShellNavigate}
        siteName={social.siteConfig?.siteName || 'CloudChess'}
        openRoomsCount={social.openRooms.filter((r) => r.status === 'waiting').length}
        onlineFriendsCount={onlineFriendsCount}
        pendingRequestsCount={social.incomingRequests.length}
        activeTournamentsCount={activeTournamentsCount}
        isAdmin={social.profile?.role === 'admin'}
        tema={tema}
        zenMode={settings.zenMode && (screen.kind === 'room' || screen.kind === 'bot')}
        hideMobileNav={
          screen.kind === 'room' ||
          screen.kind === 'bot' ||
          (screen.kind === 'lichess' && activeLichessGame)
        }
        isStandalone={pwa.isInstalled}
        showInstallBtn={!pwa.isInstalled}
        onOpenInstall={() => setInstallOpen(true)}
        onOpenFriends={() => setFriendsOpen(true)}
        onOpenHistory={() => {
          setHistoryList(getGameHistory());
          setHistoryOpen(true);
        }}
        onOpenAdmin={social.profile?.role === 'admin' ? () => setAdminOpen(true) : undefined}
        onCycleTema={cycleTema}
        onOpenSettings={() => setSettingsOpen(true)}
        bannerSlot={<SiteBanner siteConfig={social.siteConfig} />}
      >
        {screen.kind === 'lobby' && (
          <Lobby
            legacyAccount={social.loginMethod === 'legacy'}
            profile={social.profile}
            authToken={social.authToken}
            section={lobbySection}
            onChangeSection={setLobbySection}
            siteConfig={social.siteConfig}
            hideDesktopHeader
            isStandalone={pwa.isInstalled}
            onlineFriendsCount={onlineFriendsCount}
            pendingRequestsCount={social.incomingRequests.length}
            openRooms={social.openRooms}
            correspondenceGames={correspondenceGames}
            queueCounts={social.queueCounts}
            activeQueueKey={social.activeQueueKey}
            queueSearchRange={social.queueSearchRange}
            showInstallBtn={!pwa.isInstalled}
            initialError={lobbyNotice}
            onEnterRoom={enterRoom}
            onStartBot={(cfg) => setScreen({ kind: 'bot', config: cfg })}
            onOpenPuzzles={(mode = 'daily') => setScreen({ kind: 'puzzles', mode })}
            onOpenTournaments={() => setScreen({ kind: 'tournaments' })}
            onOpenProfile={
              social.profile ? () => setInspectUserId(social.profile!.userId) : undefined
            }
            activeTournamentsCount={activeTournamentsCount}
            onOpenLichess={() => setScreen({ kind: 'lichess' })}
            onOpenAnalysis={() => handleShellNavigate('analysis')}
            onOpenOpenings={() => setScreen({ kind: 'openings' })}
            onOpenLessons={() => setScreen({ kind: 'lessons' })}
            libraryVersion={libraryVersion}
            onOpenRepertoireReview={() => setScreen({ kind: 'openings', initialTab: 'review' })}
            onOpenMistakesRetry={() => setScreen({ kind: 'insights', openRetry: true })}
            onAnalyzeGame={(ctx) => setScreen({ kind: 'analysis', ctx })}
            onOpenPositionalStudies={(id) =>
              setScreen({ kind: 'lessons', initialTab: 'positional', positionalId: id })
            }
            onOpenPuzzleTopic={(theme) => setScreen({ kind: 'puzzles', mode: 'training', theme })}
            onJoinQueue={social.joinQueue}
            onLeaveQueue={social.leaveQueue}
            onRefreshOpenRooms={social.refreshOpenRooms}
            onOpenFriends={() => setFriendsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenInstall={() => setInstallOpen(true)}
            onOpenAdmin={social.profile?.role === 'admin' ? () => setAdminOpen(true) : undefined}
            onOpenLicenses={() => setLicensesOpen(true)}
          />
        )}

        <Suspense fallback={<ScreenFallback />}>
          {screen.kind === 'room' && (
            <RoomView
              key={screen.session.roomCode}
              session={screen.session}
              authToken={social.authToken}
              myUserId={social.profile?.userId}
              myRole={social.profile?.role}
              friendIds={friendIds}
              blockedUserIds={blockedUserIds}
              settings={settings}
              onLeave={leaveToLobby}
              onOpenHistory={() => {
                setHistoryList(getGameHistory());
                setHistoryOpen(true);
              }}
              onOpenSettings={() => setSettingsOpen(true)}
              onToggleZen={toggleZenMode}
              onOpenFriends={() => setFriendsOpen(true)}
              onAddFriendByHandle={social.sendFriendRequest}
              onPresenceChange={social.setPresenceRoom}
              onBlockUser={social.blockUser}
              onSubmitReport={social.submitReport}
              onAdminModerateUser={
                social.profile?.role === 'admin' ? social.adminModerateUser : undefined
              }
              onOpenFullAnalysis={(ctx) => setScreen({ kind: 'analysis', ctx })}
              onEnterRoom={(roomCode, spectate) =>
                enterRoom({ roomCode, name: playerName, spectate })
              }
              onOpenTournament={(tid) => {
                window.history.replaceState({}, '', '/tournaments');
                setScreen({ kind: 'tournaments', tournamentId: tid });
              }}
              onQuickMatch={(tc) => {
                leaveToLobby();
                social.joinQueue('', tc);
              }}
              onSelectPlayer={(uidOrHandle) => setInspectUserId(uidOrHandle)}
            />
          )}

          {screen.kind === 'bot' && (
            <BotGameView
              key={`${screen.config.botId}-${screen.config.playerColor}-${screen.config.initialFen ?? ''}-${screen.config.timeControl?.initialMs ?? 0}-${screen.config.timeControl?.incrementMs ?? 0}-${screen.config.mode ?? 'match'}-${screen.config.engineType ?? 'maia'}-${screen.config.customElo ?? 0}-${screen.config.stockfishLevel ?? 0}`}
              config={screen.config}
              playerName={playerName}
              playerRating={social.profile?.rating.rating}
              settings={settings}
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
              onToggleZen={toggleZenMode}
              onChangeConfig={(cfg) => setScreen({ kind: 'bot', config: cfg })}
              onOpenFullAnalysis={(ctx) => setScreen({ kind: 'analysis', ctx })}
            />
          )}

          {screen.kind === 'analysis' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Review sections' : 'İnceleme bölümleri'}
                  active="analysis"
                  onSelect={(id) => handleShellNavigate(id as 'analysis' | 'insights')}
                  items={[
                    { id: 'analysis', label: lang === 'en' ? 'Board' : 'Tahta' },
                    { id: 'insights', label: lang === 'en' ? 'Report' : 'Rapor' },
                  ]}
                />
              }
            >
            <AnalysisSandboxView
              onAtlas={(atlasId) => setScreen({ kind: 'lessons', initialTab: 'atlas', atlasId })}
              onOpenOpeningCourse={(courseId, target) => setScreen({ kind: 'openings', initialTab: 'courses', courseId, target })}
              key={screen.ctx?.id || screen.ctx?.pgn || screen.ctx?.initialFen}
              initial={screen.ctx}
              profile={social.profile}
              authToken={social.authToken}
              settings={settings}
              onBack={() =>
                setScreen(
                  screen.fromLesson
                    ? {
                        kind: 'lessons',
                        initialTab: screen.fromLesson.tab,
                        positionalId: screen.fromLesson.positionalId,
                      }
                    : screen.fromInsights
                      ? { kind: 'insights', openRetry: screen.fromInsights.openRetry }
                      : { kind: 'lobby' }
                )
              }
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenImport={() => setImportOpen(true)}
              onHistoryUpdated={() => {
                setHistoryList(getGameHistory());
                setLibraryVersion((v) => v + 1);
              }}
              onCreateRoomFromFen={handleCreateRoomFromFen}
              onPlayBotFromFen={(fen) => setPracticeTarget({ fen })}
            />
            </HubScreen>
          )}

          {screen.kind === 'puzzles' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Puzzle sections' : 'Bulmaca bölümleri'}
                  active="puzzles"
                  onSelect={(id) => handleShellNavigate(id as 'puzzles' | 'coordinates')}
                  items={[
                    { id: 'puzzles', label: lang === 'en' ? 'Puzzles' : 'Bulmaca' },
                    { id: 'coordinates', label: lang === 'en' ? 'Vision' : 'Görüş' },
                  ]}
                />
              }
            >
            <PuzzleView
              key={`${social.profile?.userId ?? 'guest'}-${libraryVersion}`}
              owner={social.profile?.userId ?? 'guest'}
              mode={screen.mode}
              onModeChange={mode => setScreen({ ...screen, mode })}
              initialTheme={screen.theme}
              planDate={screen.planDate}
              onBack={() => setScreen({ kind: screen.planDate ? 'insights' : 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
              onAnalyzePosition={handleAnalyzeFen}
              onPuzzleSolved={(themes, planDate) => {
                void import('./utils/insightsEngine').then((m) =>
                  m.recordWeeklyPlanPuzzleSolved(themes, planDate, social.profile?.userId)
                );
              }}
            />
            </HubScreen>
          )}

          {screen.kind === 'coordinates' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Puzzle sections' : 'Bulmaca bölümleri'}
                  active="coordinates"
                  onSelect={(id) => handleShellNavigate(id as 'puzzles' | 'coordinates')}
                  items={[
                    { id: 'puzzles', label: lang === 'en' ? 'Puzzles' : 'Bulmaca' },
                    { id: 'coordinates', label: lang === 'en' ? 'Vision' : 'Görüş' },
                  ]}
                />
              }
            >
            <CoordinateTrainer
              key={libraryVersion}
              onBack={() => setScreen({ kind: 'puzzles', mode: 'daily' })}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            </HubScreen>
          )}

          {screen.kind === 'insights' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Review sections' : 'İnceleme bölümleri'}
                  active="insights"
                  onSelect={(id) => handleShellNavigate(id as 'analysis' | 'insights')}
                  items={[
                    { id: 'analysis', label: lang === 'en' ? 'Board' : 'Tahta' },
                    { id: 'insights', label: lang === 'en' ? 'Report' : 'Rapor' },
                  ]}
                />
              }
            >
            <InsightsView
              profile={social.profile}
              libraryVersion={libraryVersion}
              initialRetryOpen={screen.openRetry}
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenImport={() => setImportOpen(true)}
              onAnalyzeGame={(ctx, fromRetry) =>
                setScreen({ kind: 'analysis', fromInsights: { openRetry: fromRetry }, ctx })
              }
              onStartThemedPuzzles={(theme, planDate) =>
                setScreen({ kind: 'puzzles', mode: 'training', theme, planDate })
              }
              onOpenOpenings={() => setScreen({ kind: 'openings', initialTab: 'repertoire' })}
              onOpenOpeningCourse={(courseId, target) => setScreen({ kind: 'openings', initialTab: 'courses', courseId, target })}
              onOpenLessons={(tab) => setScreen({ kind: 'lessons', initialTab: tab })}
              onPlayFromFen={(fen) => setPracticeTarget({ fen })}
            />
            </HubScreen>
          )}

          {screen.kind === 'openings' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Study sections' : 'Çalışma bölümleri'}
                  active="openings"
                  onSelect={(id) => handleShellNavigate(id as 'openings' | 'lessons')}
                  items={[
                    { id: 'openings', label: lang === 'en' ? 'Openings' : 'Açılış' },
                    { id: 'lessons', label: lang === 'en' ? 'Lessons' : 'Dersler' },
                  ]}
                />
              }
            >
            <OpeningsRepertoireView
              key={`${screen.initialTab ?? 'explorer'}-${screen.courseId ?? ''}`}
              initialTab={screen.initialTab}
              initialCourseId={screen.courseId} courseTarget={screen.target}
              libraryVersion={libraryVersion}
              onOpenImport={() => setImportOpen(true)}
              onAnalyze={pgn => setScreen({ kind: 'analysis', ctx: { pgn } })}
              settings={settings}
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenLichess={() => setScreen({ kind: 'lichess' })}
              onPlayFromFen={(fen) => setPracticeTarget({ fen })}
              onStartOpeningPuzzles={() =>
                setScreen({ kind: 'puzzles', mode: 'training', theme: 'opening' })
              }
            />
            </HubScreen>
          )}

          {screen.kind === 'lessons' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Study sections' : 'Çalışma bölümleri'}
                  active="lessons"
                  onSelect={(id) => handleShellNavigate(id as 'openings' | 'lessons')}
                  items={[
                    { id: 'openings', label: lang === 'en' ? 'Openings' : 'Açılış' },
                    { id: 'lessons', label: lang === 'en' ? 'Lessons' : 'Dersler' },
                  ]}
                />
              }
            >
            <EndgameTrainerView
              key={libraryVersion}
              initialTab={screen.initialTab}
              atlasId={screen.atlasId}
              openCourse={(courseId) => setScreen({kind:'openings', initialTab:'courses', courseId})}
              initialPositionalId={screen.positionalId}
              onAnalyze={(initialFen, pgn, userColor, source) => setScreen({
                kind: 'analysis',
                fromLesson: source ?? { tab: 'endgame' },
                ctx: { initialFen, pgn, userColor },
              })}
              onPlayFromFen={(fen, color, title) =>
                setPracticeTarget({ fen, initialColor: color, title })
              }
              settings={settings}
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            </HubScreen>
          )}

          {screen.kind === 'tv' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Community sections' : 'Topluluk bölümleri'}
                  active="tv"
                  onSelect={(id) => handleShellNavigate(id as 'tournaments' | 'clubs' | 'leaderboard' | 'tv')}
                  items={[
                    { id: 'tournaments', label: lang === 'en' ? 'Tournaments' : 'Turnuvalar' },
                    { id: 'clubs', label: lang === 'en' ? 'Clubs' : 'Kulüpler' },
                    { id: 'leaderboard', label: lang === 'en' ? 'Leaderboard' : 'Liderlik' },
                    { id: 'tv', label: lang === 'en' ? 'Live TV' : 'Canlı TV' },
                  ]}
                />
              }
            >
            <LichessTvView
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
              onAnalyzePosition={handleAnalyzeFen}
            />
            </HubScreen>
          )}

          {screen.kind === 'lichess' && (
            <LichessPlayView
              settings={settings}
              oauthConnecting={lichessConnecting}
              sessionVersion={lichessAuthKey}
              initialNotice={lichessNotice}
              onClearInitialNotice={() => setLichessNotice(null)}
              onActiveGameChange={setActiveLichessGame}
              cloudProfile={social.profile}
              onLinkLichess={social.linkLichessAccount}
              onUnlinkLichess={social.unlinkLichessAccount}
              onRegisterLichessSession={social.registerLichessSession}
              onClaimLichessGame={social.claimLichessGame}
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
              onAnalyzeGame={(ctx) => setScreen({ kind: 'analysis', ctx })}
            />
          )}

          {screen.kind === 'leaderboard' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Community sections' : 'Topluluk bölümleri'}
                  active="leaderboard"
                  onSelect={(id) => handleShellNavigate(id as 'tournaments' | 'clubs' | 'leaderboard' | 'tv')}
                  items={[
                    { id: 'tournaments', label: lang === 'en' ? 'Tournaments' : 'Turnuvalar' },
                    { id: 'clubs', label: lang === 'en' ? 'Clubs' : 'Kulüpler' },
                    { id: 'leaderboard', label: lang === 'en' ? 'Leaderboard' : 'Liderlik' },
                    { id: 'tv', label: lang === 'en' ? 'Live TV' : 'Canlı TV' },
                  ]}
                />
              }
            >
            <LeaderboardView
              myHandle={social.profile?.handle}
              fetchLeaderboard={social.fetchLeaderboard}
              onSelectPlayer={(uidOrHandle) => setInspectUserId(uidOrHandle)}
              onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
              onBack={() => setScreen({ kind: 'lobby' })}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            </HubScreen>
          )}

          {screen.kind === 'tournaments' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Community sections' : 'Topluluk bölümleri'}
                  active="tournaments"
                  onSelect={(id) => handleShellNavigate(id as 'tournaments' | 'clubs' | 'leaderboard' | 'tv')}
                  items={[
                    { id: 'tournaments', label: lang === 'en' ? 'Tournaments' : 'Turnuvalar' },
                    { id: 'clubs', label: lang === 'en' ? 'Clubs' : 'Kulüpler' },
                    { id: 'leaderboard', label: lang === 'en' ? 'Leaderboard' : 'Liderlik' },
                    { id: 'tv', label: lang === 'en' ? 'Live TV' : 'Canlı TV' },
                  ]}
                />
              }
            >
            <TournamentsView
              profile={social.profile}
              tournaments={social.tournaments}
              initialTournamentId={screen.tournamentId}
              initialSimulId={screen.simulId}
              defaultClubId={pendingClubTournamentId}
              onClearDefaultClub={() => setPendingClubTournamentId(undefined)}
              fetchTournaments={social.fetchTournaments}
              fetchTournamentDetail={social.fetchTournamentDetail}
              onCreateTournament={social.createTournament}
              onJoinTournament={social.joinTournament}
              onLeaveTournament={social.leaveTournament}
              onStartTournamentNow={social.startTournamentNow}
              onCancelTournament={social.cancelTournament}
              onDeleteTournament={social.deleteTournament}
              fetchClubs={social.fetchClubs}
              simuls={social.simuls}
              fetchSimuls={social.fetchSimuls}
              fetchSimulDetail={social.fetchSimulDetail}
              onCreateSimul={social.createSimul}
              onJoinSimul={social.joinSimul}
              onLeaveSimul={social.leaveSimul}
              onStartSimul={social.startSimul}
              onCancelSimul={social.cancelSimul}
              onEnterRoom={(roomCode, spectate) =>
                enterRoom({ roomCode, name: playerName, spectate })
              }
              onSelectPlayer={(uid) => setInspectUserId(uid)}
              onOpenAccount={() => setFriendsOpen(true)}
              onBack={() => {
                if (
                  window.location.search.includes('tournament=') ||
                  window.location.search.includes('simul=')
                ) {
                  window.history.replaceState({}, '', window.location.pathname);
                }
                setScreen({ kind: 'lobby' });
              }}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            </HubScreen>
          )}

          {screen.kind === 'clubs' && (
            <HubScreen
              nav={
                <HubNav
                  ariaLabel={lang === 'en' ? 'Community sections' : 'Topluluk bölümleri'}
                  active="clubs"
                  onSelect={(id) => handleShellNavigate(id as 'tournaments' | 'clubs' | 'leaderboard' | 'tv')}
                  items={[
                    { id: 'tournaments', label: lang === 'en' ? 'Tournaments' : 'Turnuvalar' },
                    { id: 'clubs', label: lang === 'en' ? 'Clubs' : 'Kulüpler' },
                    { id: 'leaderboard', label: lang === 'en' ? 'Leaderboard' : 'Liderlik' },
                    { id: 'tv', label: lang === 'en' ? 'Live TV' : 'Canlı TV' },
                  ]}
                />
              }
            >
            <ClubsView
              profile={social.profile}
              initialInviteCode={screen.inviteCode}
              onClearInitialInvite={() => {
                if (window.location.search.includes('clubInvite=')) {
                  window.history.replaceState({}, '', window.location.pathname);
                }
              }}
              fetchClubs={social.fetchClubs}
              fetchClubDetail={social.fetchClubDetail}
              onCreateClub={social.createClub}
              onJoinClub={social.joinClub}
              onLeaveClub={social.leaveClub}
              onUpdateClub={social.updateClub}
              onRotateClubInvite={social.rotateClubInvite}
              onKickClubMember={social.kickClubMember}
              onTransferClubOwner={social.transferClubOwner}
              onDeleteClub={social.deleteClub}
              onPostClubWall={social.postClubWall}
              onDeleteClubWall={social.deleteClubWall}
              onCreateClubTournament={(cid) => {
                setPendingClubTournamentId(cid);
                setScreen({ kind: 'tournaments' });
              }}
              onOpenTournament={(tid) => setScreen({ kind: 'tournaments', tournamentId: tid })}
              onOpenSimul={(sid) => setScreen({ kind: 'tournaments', simulId: sid })}
              onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
              onChallengeMember={(uid, tc) => social.sendGameInvite(uid, tc, 'random')}
              onSelectPlayer={(uid) => setInspectUserId(uid)}
              onOpenAccount={() => setFriendsOpen(true)}
              onBack={() => {
                if (window.location.search.includes('clubInvite=')) {
                  window.history.replaceState({}, '', window.location.pathname);
                }
                setScreen({ kind: 'lobby' });
              }}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            </HubScreen>
          )}
        </Suspense>
      </AppShell>

      <Suspense fallback={null}>
        {friendsOpen && (
          <AccountFriendsDrawer
            authToken={social.authToken}
            open={friendsOpen}
            profile={social.profile}
            loginMethod={social.loginMethod}
            email={social.email}
            emailVerified={social.emailVerified}
            needsEmail={social.needsEmail}
            resetToken={resetToken}
            onEmailUpdated={social.setEmailState}
            onPasswordReset={() => {
              setResetToken('');
              setMailNotice(uiText("Şifren değişti. Yeni şifrenle giriş yapabilirsin.", "Password updated. You can sign in with your new password."));
            }}
            hubConnected={social.hubConnected}
            friends={social.friends}
            incomingRequests={social.incomingRequests}
            blockedUsers={social.blockedUsers}
            activeSessions={social.activeSessions}
            onClose={() => setFriendsOpen(false)}
            onUpdateUsername={social.updateUsername}
            onAuthenticate={social.authenticate}
            onLogoutAllDevices={social.logoutAllDevices}
            onUnblockUser={social.unblockUser}
            onSendFriendRequest={social.sendFriendRequest}
            onRespondRequest={social.respondFriendRequest}
            onRemoveFriend={social.removeFriend}
            onChallengeFriend={social.sendGameInvite}
            onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
            onOpenUserProfile={(uid) => setInspectUserId(uid)}
          />
        )}

        {inspectUserId && (
          <FriendProfileModal
            userId={inspectUserId}
            myUserId={social.profile?.userId}
            myHandle={social.profile?.handle}
            isBlocked={blockedUserIds.has(inspectUserId)}
            blockedUserIds={blockedUserIds}
            fetchUserGames={social.fetchUserGames}
            onClose={() => setInspectUserId(null)}
            onAnalyzeCloudGame={handleAnalyzeCloudGame}
            onChallenge={(toUid, tc, colorPref) => social.sendGameInvite(toUid, tc, colorPref ?? 'random')}
            onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
            onReportUser={(target) => setReportTarget(target)}
            onBlockUser={social.blockUser}
            onUnblockUser={social.unblockUser}
          />
        )}

        {reportTarget && (
          <ReportModal
            open={true}
            targetName={reportTarget?.username || playerName}
            targetUserId={reportTarget?.userId}
            targetHandle={reportTarget?.handle}
            onClose={() => setReportTarget(null)}
            onSubmit={social.submitReport}
          />
        )}

        {adminOpen && social.profile?.role === 'admin' && (
          <AdminPanelModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            siteConfig={social.siteConfig}
            systemRequest={social.adminSystem}
            fetchStats={social.adminGetStats}
            fetchReports={social.adminListReports}
            updateReport={social.adminUpdateReport}
            deleteReport={social.adminDeleteReport}
            bulkUpdateReports={social.adminBulkUpdateReports}
            searchUsers={social.adminSearchUsers}
            getUserDetail={social.adminGetUserDetail}
            createUser={social.adminCreateUser}
            editUser={social.adminEditUser}
            moderateUser={social.adminModerateUser}
            fetchLiveRooms={social.adminGetLiveRooms}
            roomAction={social.adminRoomAction}
            clearQueue={social.adminClearQueue}
            purgeOpenRooms={social.adminPurgeOpenRooms}
            readSiteConfig={social.adminReadSiteConfig}
            updateSiteConfig={social.adminUpdateSiteConfig}
            broadcastNotice={social.adminBroadcastNotice}
            fetchAuditLog={social.adminGetAuditLog}
            onFetchFairPlayFlags={social.adminFetchFairPlayFlags}
            onUpdateFairPlayFlag={social.adminUpdateFairPlayFlag}
            onInspectPgn={(pgn, openingLabel) =>
              setScreen({
                kind: 'analysis',
                ctx: { pgn, openingLabel, autoAnalyze: true },
              })
            }
            onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
          />
        )}

        {historyOpen && (
          <HistoryDrawer
            open={historyOpen}
            games={historyList}
            onClose={() => setHistoryOpen(false)}
            onInspectGame={(g) =>
              setScreen({ kind: 'analysis', ctx: savedGameToReviewContext(g) })
            }
            onDeleteGame={(id) => setHistoryList(deleteGame(id))}
            onClearAll={() => setHistoryList(clearGameHistory())}
            onStartPlay={() => {
              setLobbySection('play');
              setScreen({ kind: 'lobby' });
            }}
            onOpenImport={() => setImportOpen(true)}
          />
        )}

        {importOpen && (
          <ImportGamesModal
            open={importOpen}
            onClose={() => setImportOpen(false)}
            onGamesImported={() => {
              setHistoryList(getGameHistory());
              setLibraryVersion((v) => v + 1);
            }}
            onAnalyzeGame={(ctx) => setScreen({ kind: 'analysis', ctx })}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            open={settingsOpen}
            settings={settings}
            tema={tema}
            muted={muted}
            authToken={social.authToken}
            onClose={() => setSettingsOpen(false)}
            onChange={updateSettings}
            onChangeTema={updateTema}
            onToggleMute={toggleMute}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onOpenLicenses={() => setLicensesOpen(true)}
            backupOwner={social.profile?.userId}
            onBackupRestored={() => {
              updateSettings(loadSettings());
              const nextTema = temayiOku();
              setTema(nextTema);
              temayiUygula(nextTema);
              setLang(getStoredLang());
              soundEngine.reload();
              setMuted(soundEngine.isMuted());
              setHistoryList(getGameHistory());
              setLibraryVersion((v) => v + 1);
            }}
          />
        )}

        {shortcutsOpen && (
          <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
        )}
        {licensesOpen && (
          <AboutLicensesModal open={licensesOpen} onClose={() => setLicensesOpen(false)} />
        )}
        {installOpen && (
          <InstallPwaModal
            open={installOpen}
            isIos={pwa.isIos}
            canPromptNative={pwa.canPromptNative}
            onInstall={async () => {
              const accepted = await pwa.promptInstall();
              if (accepted) setInstallOpen(false);
            }}
            onClose={() => setInstallOpen(false)}
          />
        )}
        {practiceTarget && (
          <PracticeFromPositionModal
            open={Boolean(practiceTarget)}
            fen={practiceTarget.fen}
            initialColor={practiceTarget.initialColor}
            initialTitle={practiceTarget.title}
            onClose={() => setPracticeTarget(null)}
            onStart={(config) => {
              setPracticeTarget(null);
              setScreen({ kind: 'bot', config });
            }}
          />
        )}
      </Suspense>
    </SettingsContext.Provider>
  );
}
