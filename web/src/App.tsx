import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { CloudGameRecord, GameInvite } from '../../shared/protocol';
import { soundEngine } from './audio/sounds';
import { AccountFriendsDrawer } from './components/AccountFriendsDrawer';
import type { ReviewContext } from './components/AnalysisSandboxView';
import type { BotConfig } from './components/BotGameView';
import { FriendProfileModal } from './components/FriendProfileModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { InstallPwaModal } from './components/InstallPwaModal';
import { InviteToast } from './components/InviteToast';
import { Lobby } from './components/Lobby';
import { RoomView, type SessionConfig } from './components/RoomView';
import { SettingsModal } from './components/SettingsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useAuthAndSocial } from './hooks/useAuthAndSocial';
import { getWorkerApiUrl } from './hooks/useChessRoom';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  clearGameHistory,
  deleteGame,
  getGameHistory,
  type SavedGame,
} from './storage/history';
import {
  loadSettings,
  saveSettings,
  SettingsContext,
  type UserSettings,
} from './storage/settings';

// Büyük ikincil ekranları kod bölme (code-splitting) ile yalnızca açıldığında yükle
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

function savedGameToReviewContext(g: SavedGame): ReviewContext {
  return {
    id: g.id,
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
  | { kind: 'analysis'; ctx?: ReviewContext }
  | { kind: 'puzzles'; mode: 'daily' | 'training' }
  | { kind: 'coordinates' }
  | { kind: 'tv' };

function ScreenFallback() {
  return (
    <div className="min-h-screen bg-[#0b0e11] text-slate-400 flex items-center justify-center text-xs font-medium">
      Tahta hazırlanıyor...
    </div>
  );
}

export default function App() {
  const social = useAuthAndSocial();
  const pwa = usePwaInstall();

  const [screen, setScreen] = useState<ActiveScreen>({ kind: 'lobby' });
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [inspectUserId, setInspectUserId] = useState<string | null>(null);

  const [historyList, setHistoryList] = useState<SavedGame[]>(() => getGameHistory());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const playerName =
    social.profile?.username || localStorage.getItem('chess_username') || 'Oyuncu';

  const updateSettings = useCallback((next: UserSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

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

  // Global klavye kısayolları: Z (Zen), M (Ses), ? (Kısayollar), Esc (Pencereleri kapat)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setHistoryOpen(false);
        setFriendsOpen(false);
        setInstallOpen(false);
        setInspectUserId(null);
        return;
      }
      if (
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
      } else if (e.key === 'z' || e.key === 'Z') {
        toggleZenMode();
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleZenMode, toggleMute]);

  const enterRoom = useCallback((cfg: SessionConfig) => {
    setLobbyNotice(null);
    const url = new URL(window.location.href);
    url.searchParams.set('room', cfg.roomCode);
    if (cfg.spectate) url.searchParams.set('spectate', '1');
    else url.searchParams.delete('spectate');
    window.history.replaceState({}, '', url.toString());
    setScreen({ kind: 'room', session: cfg });
  }, []);

  const leaveToLobby = useCallback((errorNotice?: string) => {
    window.history.replaceState({}, '', window.location.pathname);
    if (errorNotice) setLobbyNotice(errorNotice);
    setScreen({ kind: 'lobby' });
  }, []);

  // Davet linkiyle (?room=KOD) gelindiğinde önce odayı doğrula (sonsuz döngüyü önler)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawCode = params.get('room');
    if (!rawCode) return;

    const code = rawCode.trim().toUpperCase();
    const wantSpectate = params.get('spectate') === '1';
    const savedToken = localStorage.getItem(`chess_token_${code}`) || '';
    const checkParams = new URLSearchParams();
    if (savedToken) checkParams.set('token', savedToken);
    if (wantSpectate) checkParams.set('spectate', '1');

    let cancelled = false;
    fetch(`${getWorkerApiUrl()}/api/rooms/${code}/check?${checkParams.toString()}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          isFull?: boolean;
          canRejoin?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          window.history.replaceState({}, '', window.location.pathname);
          setLobbyNotice(data.error || `Oda (${code}) bulunamadı veya süresi doldu.`);
          return;
        }
        setScreen({
          kind: 'room',
          session: {
            roomCode: code,
            name: localStorage.getItem('chess_username') || 'Oyuncu',
            spectate: wantSpectate || Boolean(data.isFull && !data.canRejoin),
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLobbyNotice('Sunucuya bağlanılamadı. Lütfen tekrar deneyin.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Hızlı eşleştirme veya gönderilen davet odası hazır olduğunda otomatik gir
  useEffect(() => {
    if (!social.matchFound) return;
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
      const data = (await res.json()) as { roomCode?: string; error?: string };
      if (res.ok && data.roomCode) {
        enterRoom({ roomCode: data.roomCode, name: playerName, spectate: false });
      } else {
        setLobbyNotice(data.error || 'Bu konumdan oda oluşturulamadı.');
      }
    } catch {
      setLobbyNotice('Sunucuya ulaşılamadı.');
    }
  };

  const friendIds = useMemo(
    () => new Set(social.friends.map((f) => f.userId)),
    [social.friends]
  );
  const onlineFriendsCount = useMemo(
    () => social.friends.filter((f) => f.online).length,
    [social.friends]
  );

  return (
    <SettingsContext.Provider value={settings}>
      {social.socialNotice && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#151b23] border border-[#e5a93c]/50 text-xs font-medium text-slate-100 shadow-2xl">
          {social.socialNotice}
        </div>
      )}

      <InviteToast
        invites={social.incomingInvites}
        onAccept={handleAcceptInvite}
        onDecline={social.declineInvite}
      />

      {screen.kind === 'lobby' && (
        <Lobby
          profile={social.profile}
          authToken={social.authToken}
          onlineFriendsCount={onlineFriendsCount}
          pendingRequestsCount={social.incomingRequests.length}
          openRooms={social.openRooms}
          queueCounts={social.queueCounts}
          activeQueueKey={social.activeQueueKey}
          showInstallBtn={!pwa.isInstalled}
          initialError={lobbyNotice}
          onEnterRoom={enterRoom}
          onStartBot={(cfg) => setScreen({ kind: 'bot', config: cfg })}
          onOpenSandbox={(opts) =>
            setScreen({
              kind: 'analysis',
              ctx: opts
                ? {
                    pgn: opts.pgn || '',
                    initialFen: opts.initialFen,
                    autoAnalyze: Boolean(opts.pgn),
                  }
                : undefined,
            })
          }
          onOpenPuzzles={(mode = 'daily') => setScreen({ kind: 'puzzles', mode })}
          onOpenCoordinates={() => setScreen({ kind: 'coordinates' })}
          onOpenTv={() => setScreen({ kind: 'tv' })}
          onJoinQueue={social.joinQueue}
          onLeaveQueue={social.leaveQueue}
          onRefreshOpenRooms={social.refreshOpenRooms}
          onOpenFriends={() => setFriendsOpen(true)}
          onOpenHistory={() => {
            setHistoryList(getGameHistory());
            setHistoryOpen(true);
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenInstall={() => setInstallOpen(true)}
        />
      )}

      {screen.kind === 'room' && (
        <RoomView
          session={screen.session}
          authToken={social.authToken}
          myUserId={social.profile?.userId}
          friendIds={friendIds}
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
        />
      )}

      <Suspense fallback={<ScreenFallback />}>
        {screen.kind === 'bot' && (
          <BotGameView
            config={screen.config}
            playerName={playerName}
            settings={settings}
            onBack={() => setScreen({ kind: 'lobby' })}
            onOpenSettings={() => setSettingsOpen(true)}
            onToggleZen={toggleZenMode}
          />
        )}

        {screen.kind === 'analysis' && (
          <AnalysisSandboxView
            initial={screen.ctx}
            settings={settings}
            onBack={() => setScreen({ kind: 'lobby' })}
            onOpenSettings={() => setSettingsOpen(true)}
            onHistoryUpdated={() => setHistoryList(getGameHistory())}
            onCreateRoomFromFen={handleCreateRoomFromFen}
            onPlayBotFromFen={(fen) =>
              setScreen({
                kind: 'bot',
                config: { difficulty: 'medium', playerColor: 'w', initialFen: fen },
              })
            }
          />
        )}

        {screen.kind === 'puzzles' && (
          <PuzzleView
            initialMode={screen.mode}
            onBack={() => setScreen({ kind: 'lobby' })}
            onOpenSettings={() => setSettingsOpen(true)}
            onAnalyzePosition={handleAnalyzeFen}
          />
        )}

        {screen.kind === 'coordinates' && (
          <CoordinateTrainer
            onBack={() => setScreen({ kind: 'lobby' })}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {screen.kind === 'tv' && (
          <LichessTvView
            onBack={() => setScreen({ kind: 'lobby' })}
            onOpenSettings={() => setSettingsOpen(true)}
            onAnalyzePosition={handleAnalyzeFen}
          />
        )}
      </Suspense>

      <AccountFriendsDrawer
        open={friendsOpen}
        profile={social.profile}
        accountCode={social.accountCode}
        hubConnected={social.hubConnected}
        friends={social.friends}
        incomingRequests={social.incomingRequests}
        onClose={() => setFriendsOpen(false)}
        onUpdateUsername={social.updateUsername}
        onLoginWithCode={social.loginWithCode}
        onSendFriendRequest={social.sendFriendRequest}
        onRespondRequest={social.respondFriendRequest}
        onRemoveFriend={social.removeFriend}
        onChallengeFriend={social.sendGameInvite}
        onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
        onOpenUserProfile={(uid) => setInspectUserId(uid)}
      />

      <FriendProfileModal
        userId={inspectUserId}
        myUserId={social.profile?.userId}
        fetchUserGames={social.fetchUserGames}
        onClose={() => setInspectUserId(null)}
        onAnalyzeCloudGame={handleAnalyzeCloudGame}
        onChallenge={(toUid, tc) => social.sendGameInvite(toUid, tc, 'random')}
        onSpectateRoom={(roomCode) => enterRoom({ roomCode, name: playerName, spectate: true })}
      />

      <HistoryDrawer
        open={historyOpen}
        games={historyList}
        onClose={() => setHistoryOpen(false)}
        onInspectGame={(g) =>
          setScreen({ kind: 'analysis', ctx: savedGameToReviewContext(g) })
        }
        onDeleteGame={(id) => setHistoryList(deleteGame(id))}
        onClearAll={() => setHistoryList(clearGameHistory())}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        muted={muted}
        onClose={() => setSettingsOpen(false)}
        onChange={updateSettings}
        onToggleMute={toggleMute}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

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
    </SettingsContext.Provider>
  );
}
