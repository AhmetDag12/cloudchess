import { timeoutSignal } from '../utils/abort.ts';
import { localizeResult, serverMessage } from '../i18n/serverMessages.ts';
import { uiText, isEnglish } from '../i18n/language.ts';
import type { SystemAction, SystemResponse } from '../../../shared/system';
import { finishGoogle, type AuthForm } from '../utils/googleAuth';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  normalizeTimeControl,
  type AdminAuditEntry,
  type AdminDashboardStats,
  type AdminLiveRoomItem,
  type AdminUserDetail,
  type BlockedUserSummary,
  type CloudGameRecord,
  type ClubDetail,
  type ClubSummary,
  type Color,
  type ColorPreference,
  type CorrespondenceGameSummary,
  type FairPlayFlag,
  type FairPlayStatus,
  type FriendRequestItem,
  type FriendSummary,
  type GameInvite,
  type HubClientMessage,
  type HubServerMessage,
  type LeaderboardEntry,
  type LichessClaimResult,
  type ModerationReport,
  type OpenRoomListing,
  type PlayerTitle,
  type PublicUserProfile,
  type RatingHistoryPoint,
  type ReportCategory,
  type ReportStatus,
  type SiteBannerTone,
  type SiteConfig,
  type SimulSummary,
  type TimeControl,
  type TournamentDetail,
  type TournamentSummary,
  type UserProfile,
} from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { clearLichessSession, removePersistentLichessKeys } from '../lichess/auth';
import {
  apiAdminBroadcastNotice,
  apiAdminBulkUpdateReports,
  apiAdminClearQueue,
  apiAdminCreateUser,
  apiAdminDeleteReport,
  apiAdminEditUser,
  apiAdminFetchFairPlayFlags,
  apiAdminGetAuditLog,
  apiAdminGetLiveRooms,
  apiAdminGetStats,
  apiAdminGetUserDetail,
  apiAdminListReports,
  apiAdminModerateUser,
  apiAdminPurgeOpenRooms,
  apiAdminReadSiteConfig,
  apiAdminRoomAction,
  apiAdminSearchUsers,
  apiAdminSystem,
  apiAdminUpdateFairPlayFlag,
  apiAdminUpdateReport,
  apiAdminUpdateSiteConfig,
} from '../utils/adminApi';
import {
  apiCreateClub,
  apiCreateSimul,
  apiCreateTournament,
  apiDeleteClub,
  apiDeleteClubWall,
  apiDeleteTournament,
  apiFetchClubDetail,
  apiFetchClubs,
  apiFetchCorrespondenceGames,
  apiFetchSimulDetail,
  apiFetchSimuls,
  apiFetchTournamentDetail,
  apiFetchTournaments,
  apiJoinClub,
  apiKickClubMember,
  apiLeaveClub,
  apiPostClubWall,
  apiRotateClubInvite,
  apiSimulAction,
  apiTournamentAction,
  apiTransferClubOwner,
  apiUpdateClub,
  type CreateSimulPayload,
  type CreateTournamentPayload,
} from '../utils/hubApi';
import { getTurnstileToken } from '../utils/turnstile';
import { getWorkerApiUrl, getWorkerWsUrl } from './useChessRoom';

const AUTH_TOKEN_KEY = 'cloudchess_auth_token_v1';
const ACCOUNT_CODE_KEY = 'cloudchess_account_code_v1';
const LOGGED_OUT_KEY = 'cloudchess_logged_out_v1';

export function useAuthAndSocial() {
  const [authToken, setAuthToken] = useState<string>(
    () => localStorage.getItem(AUTH_TOKEN_KEY) || ''
  );
  const [recovery, setRecovery] = useState<{ token: string; loginName: string; code: string }>();
  useEffect(() => {
    if (recovery && recovery.token !== authToken) setRecovery(undefined);
  }, [recovery, authToken]);
  const [loginMethod, setLoginMethod] = useState('');
  const [email, setEmail] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserSummary[]>([]);
  const [activeSessions, setActiveSessions] = useState<number>(1);
  const [openRooms, setOpenRooms] = useState<OpenRoomListing[]>([]);
  const tournamentRevision = useRef(0);
  const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
  const [simuls, setSimuls] = useState<SimulSummary[]>([]);
  const [queueCounts, setQueueCounts] = useState<Record<string, number> | null>(null);
  const [activeQueueKey, setActiveQueueKey] = useState<string | null>(null);
  const [queueSearchRange, setQueueSearchRange] = useState<number | null>(null);
  const [incomingInvites, setIncomingInvites] = useState<GameInvite[]>([]);
  const [matchFound, setMatchFound] = useState<{
    roomCode: string;
    timeControl: TimeControl;
  } | null>(null);
  const [hubConnected, setHubConnected] = useState(false);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);
  const [bannedNotice, setBannedNotice] = useState<string | null>(null);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const currentRoomRef = useRef<string | undefined>(undefined);
  const pendingQueueRef = useRef<{ timeKey: string; timeControl: TimeControl } | null>(null);

  const apiUrl = getWorkerApiUrl();

  useEffect(() => {
    removePersistentLichessKeys();
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || (event.key === AUTH_TOKEN_KEY && !event.newValue)) clearLichessSession();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const showNotice = useCallback((msg: string) => {
    setSocialNotice(msg);
    window.setTimeout(() => {
      setSocialNotice((prev) => (prev === msg ? null : prev));
    }, 3800);
  }, []);

  const reportedPaint = useRef(false);
  const configRevision = useRef(0);
  const refreshSiteConfig = useCallback(async () => {
    try {
      const revision = ++configRevision.current;
      const res = await fetch(`${apiUrl}/api/site`);
      if (res.ok) {
        const data = (await res.json().then(localizeResult)) as { config?: SiteConfig };
        if (data.config && revision === configRevision.current) setSiteConfig(data.config);
      }
    } catch {
      // ignore
    }
  }, [apiUrl]);

  useEffect(() => {
    void refreshSiteConfig();
  }, [refreshSiteConfig]);

  // Authenticated clients receive settings in the snapshot and on each change.
  // Guests only poll in visible tabs and refresh when returning from the background.
  useEffect(() => {
    if (hubConnected) return;
    let timer: number;
    const schedule = () => {
      window.clearTimeout(timer);
      if (!document.hidden && navigator.onLine) {
        timer = window.setTimeout(() => {
          void refreshSiteConfig();
          schedule();
        }, 300_000);
      }
    };
    let lastResume = Date.now();
    const resume = () => {
      if (!document.hidden && navigator.onLine && Date.now() - lastResume > 15_000) {
        lastResume = Date.now();
        void refreshSiteConfig();
      }
      schedule();
    };
    schedule();
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('online', resume);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('online', resume);
    };
  }, [hubConnected, refreshSiteConfig]);

  const sendHub = useCallback((msg: HubClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const refreshOpenRooms = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/api/rooms/open`);
      if (res.ok) {
        const data = (await res.json().then(localizeResult)) as { rooms?: OpenRoomListing[] };
        if (data.rooms) setOpenRooms(data.rooms);
      }
    } catch {
      // ignore
    }
  }, [apiUrl]);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | undefined;

    const scheduleRetry = (attempt: number) => {
      if (!cancelled && attempt < 3) {
        retryTimer = window.setTimeout(() => {
          void bootstrap(attempt + 1);
        }, 1500 * (attempt + 1));
      }
    };

    const bootstrap = async (attempt = 0) => {
      const savedToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
      if (!savedToken) {
        void refreshOpenRooms();
        return;
      }

      try {
        const res = await fetch(`${apiUrl}/api/auth/me`, {
          headers: { Authorization: `Bearer ${savedToken}` },
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          banned?: boolean;
          error?: string;
          rotatedToken?: string;
          activeSessions?: number;
          loginMethod?: string;
          email?: string;
          emailVerified?: boolean;
          needsEmail?: boolean;
          profile?: UserProfile;
          friends?: FriendSummary[];
          incomingRequests?: FriendRequestItem[];
          blockedUsers?: BlockedUserSummary[];
        };

        // A newer login may have completed while this session check was pending.
        if (cancelled || localStorage.getItem(AUTH_TOKEN_KEY) !== savedToken) return;
        if (res.status === 403 && data.banned) {
          if (!cancelled) {
            setBannedNotice(data.error || uiText("Hesabınız askıya alındı.", "Account suspended."));
          }
          return;
        }

        if (res.ok && data.ok && data.profile) {
          if (!cancelled) {
            const activeToken = data.rotatedToken || savedToken;
            if (data.rotatedToken) {
              localStorage.setItem(AUTH_TOKEN_KEY, data.rotatedToken);
            }
            localStorage.removeItem(LOGGED_OUT_KEY);
            setBannedNotice(null);
            setAuthToken(activeToken);
            setActiveSessions(data.activeSessions ?? 1);
            setLoginMethod(data.loginMethod || 'legacy');
            setEmail(data.email || '');
            setEmailVerified(Boolean(data.emailVerified));
            setNeedsEmail(Boolean(data.needsEmail));
            localStorage.removeItem(ACCOUNT_CODE_KEY);
            setProfile(data.profile);
            setFriends(data.friends ?? []);
            setIncomingRequests(data.incomingRequests ?? []);
            setBlockedUsers(data.blockedUsers ?? []);
            localStorage.setItem('chess_username', data.profile.username);
          }
          return;
        }

        if (res.status === 401) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(ACCOUNT_CODE_KEY);
          if (!cancelled) {
            clearLichessSession();
            setAuthToken('');
            setLoginMethod('');
            setEmail('');
            setEmailVerified(false);
            setNeedsEmail(false);
            setProfile(null);
            setFriends([]);
            setIncomingRequests([]);
            setBlockedUsers([]);
            setActiveSessions(0);
          }
          void refreshOpenRooms();
          return;
        }

        // 5xx / 429 veya geçici sunucu hatası: mevcut token ve accountCode korunur
        void refreshOpenRooms();
        scheduleRetry(attempt);
      } catch {
        void refreshOpenRooms();
        scheduleRetry(attempt);
      }
    };

    void bootstrap(0);
    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
    };
  }, [apiUrl, refreshOpenRooms]);

  // Hub WebSocket bağlantısı (ilk mesaj ile kimlik doğrulama)
  useEffect(() => {
    if (!authToken || bannedNotice) return;
    let unmounted = false;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    let retry = 0;

    const connect = () => {
      if (unmounted) return;
      const ws = new WebSocket(`${getWorkerWsUrl()}/ws/hub`);
      wsRef.current = ws;

      ws.onopen = () => {
        retry = 0;
        const firstPaint = performance.getEntriesByName('first-contentful-paint')[0]?.startTime;
        const paint = !reportedPaint.current && firstPaint
          ? { mobile: window.innerWidth < 768, ms: Math.round(firstPaint) } : undefined;
        if (paint) reportedPaint.current = true;
        ws.send(
          JSON.stringify({
            type: 'auth',
            authToken,
            paint,
          } satisfies HubClientMessage)
        );
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' } satisfies HubClientMessage));
          }
        }, 25_000);
      };

      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data) as HubServerMessage;
          if (msg.type === 'hub_snapshot') {
            if (msg.siteConfig) {
              configRevision.current++;
              setSiteConfig(msg.siteConfig);
            }
            setHubConnected(true);
            setProfile(msg.profile);
            setFriends(msg.friends);
            setIncomingRequests(msg.incomingRequests);
            setBlockedUsers(msg.blockedUsers ?? []);
            if (msg.activeSessions !== undefined) setActiveSessions(msg.activeSessions);
            setOpenRooms(msg.openRooms);
            setQueueCounts(msg.queueCounts);
            if (currentRoomRef.current) {
              ws.send(
                JSON.stringify({
                  type: 'presence_room',
                  roomCode: currentRoomRef.current,
                } satisfies HubClientMessage)
              );
            }
            const pending = pendingQueueRef.current;
            if (pending) {
              pendingQueueRef.current = null;
              setActiveQueueKey(pending.timeKey);
              setQueueSearchRange(150);
              ws.send(
                JSON.stringify({
                  type: 'queue_join',
                  timeKey: pending.timeKey,
                  timeControl: pending.timeControl,
                } satisfies HubClientMessage)
              );
            }
          } else if (msg.type === 'profile_updated') {
            setProfile(msg.profile);
          } else if (msg.type === 'friends_updated') {
            setFriends(msg.friends);
            setIncomingRequests(msg.incomingRequests);
            if (msg.blockedUsers !== undefined) setBlockedUsers(msg.blockedUsers);
          } else if (msg.type === 'open_rooms') {
            setOpenRooms(msg.rooms);
          } else if (msg.type === 'queue_counts') {
            setQueueCounts(msg.counts);
            if (msg.activeKey !== undefined) setActiveQueueKey(msg.activeKey);
          } else if (msg.type === 'queue_status') {
            setActiveQueueKey(msg.activeKey);
            setQueueSearchRange(msg.searchRange ?? null);
          } else if (msg.type === 'match_found') {
            setActiveQueueKey(null);
            setQueueSearchRange(null);
            soundEngine.play('notify');
            setMatchFound({ roomCode: msg.roomCode, timeControl: msg.timeControl });
          } else if (msg.type === 'game_invite') {
            soundEngine.play('notify');
            setIncomingInvites((prev) => [
              msg.invite,
              ...prev.filter((i) => i.id !== msg.invite.id),
            ]);
          } else if (msg.type === 'invite_created') {
            showNotice((isEnglish() ? `Invite sent! Opening room ${msg.invite.roomCode}…` : `Davet gönderildi! Oda ${msg.invite.roomCode} açılıyor...`));
            setMatchFound({ roomCode: msg.invite.roomCode, timeControl: msg.invite.timeControl });
          } else if (msg.type === 'invite_declined') {
            showNotice((isEnglish() ? `${msg.byHandle} declined your invitation.` : `${msg.byHandle} oyun davetini reddetti.`));
          } else if (msg.type === 'tournament_match') {
            soundEngine.play('notify');
            showNotice((isEnglish() ? `${msg.tournamentName} — your tournament game has started!` : `${msg.tournamentName}: Turnuva maçın başladı!`));
            setMatchFound({ roomCode: msg.roomCode, timeControl: msg.timeControl });
          } else if (msg.type === 'tournaments_updated') {
            tournamentRevision.current++;
            setTournaments(msg.tournaments);
          } else if (msg.type === 'simul_started') {
            soundEngine.play('notify');
            showNotice(
              isEnglish()
                ? `${msg.simulName} — your simul board is ready!`
                : `${msg.simulName}: Simultane masan hazır!`
            );
            setMatchFound({ roomCode: msg.roomCode, timeControl: msg.timeControl });
          } else if (msg.type === 'simuls_updated') {
            setSimuls(msg.simuls);
          } else if (msg.type === 'kicked') {
            if (msg.revoked) {
              localStorage.removeItem(AUTH_TOKEN_KEY);
              localStorage.removeItem(ACCOUNT_CODE_KEY);
              localStorage.setItem(LOGGED_OUT_KEY, '1');
              clearLichessSession();
              setAuthToken('');
              setLoginMethod('');
              setEmail('');
              setEmailVerified(false);
              setNeedsEmail(false);
              setProfile(null);
              setFriends([]);
              setIncomingRequests([]);
              setBlockedUsers([]);
              setActiveSessions(0);
              showNotice(serverMessage(msg.reason) || uiText("Oturumunuz başka bir cihazdan sonlandırıldı.", "Signed out from another device."));
              ws.close(4001, 'Revoked');
            } else {
              setBannedNotice(serverMessage(msg.reason));
              showNotice(serverMessage(msg.reason));
            }
          } else if (msg.type === 'site_config') {
            configRevision.current++;
            setSiteConfig(msg.config);
          } else if (msg.type === 'admin_notice') {
            window.dispatchEvent(
              new CustomEvent('cloudchess:admin-notice', {
                detail: {
                  id: msg.id,
                  text: msg.text,
                  tone: msg.tone,
                  from: msg.from,
                  ts: msg.ts,
                },
              })
            );
          } else if (msg.type === 'error') {
            showNotice(serverMessage(msg.message));
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = (ev) => {
        clearInterval(pingTimer);
        setHubConnected(false);
        setQueueCounts(null);
        setActiveQueueKey(null);
        setQueueSearchRange(null);
        if (!unmounted && ev.code !== 4003 && ev.code !== 4001) {
          const delay = Math.min(1000 * 2 ** retry++, 10_000);
          reconnectTimer = window.setTimeout(connect, delay);
        }
      };
    };

    connect();
    return () => {
      unmounted = true;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      wsRef.current?.close();
    };
  }, [apiUrl, authToken, bannedNotice, showNotice]);

  const setPresenceRoom = useCallback(
    (roomCode?: string) => {
      currentRoomRef.current = roomCode;
      sendHub({ type: 'presence_room', roomCode });
    },
    [sendHub]
  );

  const authenticate = useCallback(async (form: AuthForm) => {
    try {
      const register = form.mode === 'register';
      const link = form.mode === 'link';
      let tsToken: string | null = null;
      if (register) {
        try {
          tsToken = await getTurnstileToken();
        } catch {
          return { ok: false, error: uiText("Doğrulama tamamlanamadı. Bağlantını ve içerik engelleyici ayarlarını kontrol edip tekrar dene.", "Verification failed. Check your connection and content blocker settings, then try again.") };
        }
      }
      const res = await fetch(apiUrl + '/api/auth/' + (register ? 'register' : 'login'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(tsToken ? { 'X-Turnstile-Token': tsToken } : {}),
          ...(link ? { Authorization: 'Bearer ' + authToken } : {}),
        },
        signal: timeoutSignal(30_000),
        body: JSON.stringify({ ...form, link }),
      });
      if ([502, 503, 504].includes(res.status) && !res.headers.get('content-type')?.includes('application/json'))
        return { ok: false, error: uiText("Hesap hizmeti geçici olarak yanıt vermiyor. Biraz sonra tekrar dene.", "Account service unavailable. Try again shortly.") };
      const data = await res.json().then(localizeResult) as {
        ok: boolean; authToken?: string; loginMethod?: string; profile?: UserProfile;
        activeSessions?: number; error?: string; recoveryCode?: string;
        email?: string; emailVerified?: boolean; needsEmail?: boolean;
      };
      if (!res.ok || !data.ok || !data.authToken || !data.profile)
        return { ok: false, error: data.error || uiText("Giriş yapılamadı.", "Sign-in failed.") };
      localStorage.removeItem(LOGGED_OUT_KEY);
      localStorage.removeItem(ACCOUNT_CODE_KEY);
      localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
      localStorage.setItem('chess_username', data.profile.username);
      setBannedNotice(null);
      setAuthToken(data.authToken);
      setLoginMethod(data.loginMethod || 'legacy');
      setEmail(data.email || '');
      setEmailVerified(Boolean(data.emailVerified));
      setNeedsEmail(Boolean(data.needsEmail));
      setRecovery(data.recoveryCode && form.loginName
        ? { token: data.authToken, loginName: form.loginName, code: data.recoveryCode } : undefined);
      setProfile(data.profile);
      setActiveSessions(data.activeSessions ?? 1);
      return { ok: true };
    } catch {
      return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
    }
  }, [apiUrl, authToken]);

  useEffect(() => {
    if (authToken && !profile) return;
    try {
      const form = finishGoogle(profile?.userId);
      if (!form) return;
      void authenticate(form).then(res => showNotice(res.ok
        ? form.mode === 'link' ? uiText("Google hesabın bağlandı.", "Google account linked.") : uiText("Google ile giriş yapıldı.", "Signed in with Google.")
        : res.error || uiText("Google ile giriş yapılamadı.", "Google sign-in failed.")));
    } catch {
      showNotice(uiText("Google girişi iptal edildi veya süresi doldu.", "Google sign-in canceled or expired."));
    }
  }, [authenticate, authToken, profile, showNotice]);

  const updateUsername = useCallback(
    async (username: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Hesap henüz hazır değil.", "Account not ready yet.") };
      try {
        const res = await fetch(`${apiUrl}/api/auth/profile`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ username }),
        });
        const data = (await res.json().then(localizeResult)) as { ok: boolean; profile?: UserProfile; error?: string };
        if (!res.ok || !data.ok || !data.profile) {
          return { ok: false, error: data.error || uiText("Ad güncellenemedi.", "Could not update name.") };
        }
        setProfile(data.profile);
        localStorage.setItem('chess_username', data.profile.username);
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucu bağlantı hatası.", "Connection failed.") };
      }
    },
    [apiUrl, authToken]
  );

  const sendFriendRequest = useCallback(
    async (target: string): Promise<{ ok: boolean; message?: string; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Hesap bağlı değil.", "No linked account.") };
      try {
        const res = await fetch(`${apiUrl}/api/friends/request`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ target }),
        });
        const data = (await res.json().then(localizeResult)) as { ok: boolean; message?: string; error?: string };
        return data;
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const respondFriendRequest = useCallback(
    async (fromUserId: string, accept: boolean) => {
      if (!authToken) return;
      await fetch(`${apiUrl}/api/friends/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ fromUserId, accept }),
      }).catch(() => {});
    },
    [apiUrl, authToken]
  );

  const removeFriend = useCallback(
    async (friendUserId: string) => {
      if (!authToken) return;
      await fetch(`${apiUrl}/api/friends/remove`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ friendUserId }),
      }).catch(() => {});
    },
    [apiUrl, authToken]
  );

  const fetchUserGames = useCallback(
    async (
      userIdOrHandle: string
    ): Promise<{
      ok: boolean;
      profile?: PublicUserProfile;
      games?: CloudGameRecord[];
      ratingHistory?: RatingHistoryPoint[];
      online?: boolean;
      activeRoomCode?: string;
      error?: string;
    }> => {
      try {
        const res = await fetch(`${apiUrl}/api/users/${encodeURIComponent(userIdOrHandle)}/games`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          profile?: PublicUserProfile;
          games?: CloudGameRecord[];
          ratingHistory?: RatingHistoryPoint[];
          online?: boolean;
          activeRoomCode?: string;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Maç geçmişi yüklenemedi.", "Could not load game history.") };
      }
    },
    [apiUrl, authToken]
  );

  const submitReport = useCallback(
    async (payload: {
      targetUserId?: string;
      targetHandle?: string;
      category: ReportCategory;
      reason: string;
      roomCode?: string;
      gameId?: string;
      pgn?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/reports`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(payload),
        });
        return (await res.json().then(localizeResult)) as { ok: boolean; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminSystem = useCallback(async (cmd?: SystemAction): Promise<SystemResponse> => {
    const result = await apiAdminSystem(apiUrl, authToken, cmd);
    if (result.ok && cmd?.action === 'restore' && cmd.player === 'site') void refreshSiteConfig();
    return result;
  }, [apiUrl, authToken, refreshSiteConfig]);

  const adminGetStats = useCallback(() => apiAdminGetStats(apiUrl, authToken), [apiUrl, authToken]);
  const adminListReports = useCallback((status: ReportStatus | 'all' = 'open') => apiAdminListReports(apiUrl, authToken, status), [apiUrl, authToken]);
  const adminUpdateReport = useCallback((reportId: string, status: ReportStatus, resolutionNote?: string) => apiAdminUpdateReport(apiUrl, authToken, reportId, status, resolutionNote), [apiUrl, authToken]);
  const adminDeleteReport = useCallback((reportId: string) => apiAdminDeleteReport(apiUrl, authToken, reportId), [apiUrl, authToken]);
  const adminBulkUpdateReports = useCallback((status: ReportStatus, onlyOpen = true) => apiAdminBulkUpdateReports(apiUrl, authToken, status, onlyOpen), [apiUrl, authToken]);
  const adminSearchUsers = useCallback((query: string, filter: string, page: number) => apiAdminSearchUsers(apiUrl, authToken, query, filter, page), [apiUrl, authToken]);
  const adminGetUserDetail = useCallback((targetUserId: string) => apiAdminGetUserDetail(apiUrl, authToken, targetUserId), [apiUrl, authToken]);
  const adminCreateUser = useCallback((opts: Parameters<typeof apiAdminCreateUser>[2]) => apiAdminCreateUser(apiUrl, authToken, opts), [apiUrl, authToken]);
  const adminEditUser = useCallback((targetUserId: string, patch: Parameters<typeof apiAdminEditUser>[3]) => apiAdminEditUser(apiUrl, authToken, targetUserId, patch), [apiUrl, authToken]);
  const adminModerateUser = useCallback((opts: Parameters<typeof apiAdminModerateUser>[2]) => apiAdminModerateUser(apiUrl, authToken, opts), [apiUrl, authToken]);
  const adminGetLiveRooms = useCallback((code: string) => apiAdminGetLiveRooms(apiUrl, authToken, code), [apiUrl, authToken]);
  const adminRoomAction = useCallback((roomCode: string, opts: Parameters<typeof apiAdminRoomAction>[3]) => apiAdminRoomAction(apiUrl, authToken, roomCode, opts), [apiUrl, authToken]);
  const adminClearQueue = useCallback(() => apiAdminClearQueue(apiUrl, authToken), [apiUrl, authToken]);
  const adminPurgeOpenRooms = useCallback(() => apiAdminPurgeOpenRooms(apiUrl, authToken), [apiUrl, authToken]);
  const adminReadSiteConfig = useCallback(async () => {
    const cfg = await apiAdminReadSiteConfig(apiUrl, authToken);
    if (cfg) setSiteConfig(cfg);
    return cfg;
  }, [apiUrl, authToken]);
  const adminUpdateSiteConfig = useCallback(async (patch: Partial<SiteConfig>) => {
    const data = await apiAdminUpdateSiteConfig(apiUrl, authToken, patch);
    if (data.ok && data.config) setSiteConfig(data.config);
    return data;
  }, [apiUrl, authToken]);
  const adminBroadcastNotice = useCallback((text: string, tone: SiteBannerTone = 'info') => apiAdminBroadcastNotice(apiUrl, authToken, text, tone), [apiUrl, authToken]);
  const adminGetAuditLog = useCallback((limit = 100) => apiAdminGetAuditLog(apiUrl, authToken, limit), [apiUrl, authToken]);

  const sendGameInvite = useCallback(
    (toUserId: string, timeControl: TimeControl, colorPref: ColorPreference = 'random') => {
      sendHub({ type: 'send_invite', toUserId, timeControl, colorPref });
    },
    [sendHub]
  );

  const declineInvite = useCallback(
    (inviteId: string) => {
      setIncomingInvites((prev) => prev.filter((i) => i.id !== inviteId));
      sendHub({ type: 'decline_invite', inviteId });
    },
    [sendHub]
  );

  const dismissInvite = useCallback((inviteId: string) => {
    setIncomingInvites((prev) => prev.filter((i) => i.id !== inviteId));
  }, []);

  const joinQueue = useCallback(
    (_rawKey: string, rawTimeControl: TimeControl) => {
      const { timeControl, timeKey } = normalizeTimeControl(rawTimeControl);
      setActiveQueueKey(timeKey);
      setQueueSearchRange(150);

      if (authToken && hubConnected && wsRef.current?.readyState === WebSocket.OPEN) {
        pendingQueueRef.current = null;
        sendHub({ type: 'queue_join', timeKey, timeControl });
        return;
      }

      pendingQueueRef.current = { timeKey, timeControl };
    },
    [authToken, hubConnected, sendHub]
  );

  const leaveQueue = useCallback(() => {
    pendingQueueRef.current = null;
    setActiveQueueKey(null);
    setQueueSearchRange(null);
    sendHub({ type: 'queue_leave' });
  }, [sendHub]);

  const clearMatchFound = useCallback(() => setMatchFound(null), []);

  const logoutAllDevices = useCallback(
    async (keepCurrent: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Aktif oturum bulunamadı.", "No active session.") };
      try {
        const res = await fetch(`${apiUrl}/api/auth/logout-all`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ keepCurrent }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          authToken?: string;
          activeSessions?: number;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Oturumlar kapatılamadı.", "Could not close sessions.") };
        }
        if (keepCurrent) {
          if (data.authToken) {
            localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
            setAuthToken(data.authToken);
          }
          setActiveSessions(data.activeSessions ?? 1);
          showNotice(uiText("Diğer cihazlardaki oturumlar kapatıldı.", "Signed out on other devices."));
        } else {
          localStorage.setItem(LOGGED_OUT_KEY, '1');
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(ACCOUNT_CODE_KEY);
          wsRef.current?.close();
          clearLichessSession();
          setAuthToken('');
          setLoginMethod('');
          setEmail('');
          setEmailVerified(false);
          setNeedsEmail(false);
          setProfile(null);
          setFriends([]);
          setIncomingRequests([]);
          setBlockedUsers([]);
          setIncomingInvites([]);
          setActiveQueueKey(null);
          setQueueSearchRange(null);
          setActiveSessions(0);
          showNotice(uiText("Tüm cihazlardan çıkış yapıldı.", "Signed out on all devices."));
        }
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const blockUser = useCallback(
    async (targetUserId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Hesap bağlı değil.", "No linked account.") };
      try {
        const res = await fetch(`${apiUrl}/api/users/block`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ targetUserId }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          blockedUsers?: BlockedUserSummary[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Kullanıcı engellenemedi.", "Could not block user.") };
        }
        if (data.blockedUsers) setBlockedUsers(data.blockedUsers);
        setFriends((prev) => prev.filter((f) => f.userId !== targetUserId));
        setIncomingRequests((prev) => prev.filter((r) => r.fromUserId !== targetUserId));
        setIncomingInvites((prev) => prev.filter((i) => i.fromUserId !== targetUserId));
        showNotice(uiText("Kullanıcı engellendi.", "User blocked."));
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const unblockUser = useCallback(
    async (targetUserId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Hesap bağlı değil.", "No linked account.") };
      try {
        const res = await fetch(`${apiUrl}/api/users/unblock`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ targetUserId }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          blockedUsers?: BlockedUserSummary[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Engel kaldırılamadı.", "Could not unblock user.") };
        }
        if (data.blockedUsers) setBlockedUsers(data.blockedUsers);
        showNotice(uiText("Kullanıcı engeli kaldırıldı.", "User unblocked."));
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const fetchLeaderboard = useCallback(
    async (opts?: {
      limit?: number;
      offset?: number;
      activeOnly?: boolean;
      onlineOnly?: boolean;
      q?: string;
    }): Promise<{
      ok: boolean;
      entries?: LeaderboardEntry[];
      totalRanked?: number;
      total?: number;
      offset?: number;
      hasMore?: boolean;
      myEntry?: LeaderboardEntry;
      myRank?: number;
      error?: string;
    }> => {
      try {
        const params = new URLSearchParams();
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.offset && opts.offset > 0) params.set('offset', String(opts.offset));
        if (opts?.activeOnly) params.set('activeOnly', '1');
        if (opts?.onlineOnly) params.set('onlineOnly', '1');
        if (opts?.q?.trim()) params.set('q', opts.q.trim());
        const q = params.toString();
        const res = await fetch(`${apiUrl}/api/leaderboard${q ? `?${q}` : ''}`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          entries?: LeaderboardEntry[];
          totalRanked?: number;
          total?: number;
          offset?: number;
          hasMore?: boolean;
          myEntry?: LeaderboardEntry;
          myRank?: number;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Lider tablosu yüklenemedi.", "Could not load leaderboard.") };
      }
    },
    [apiUrl, authToken]
  );

  const fetchTournaments = useCallback(async (): Promise<{
    ok: boolean;
    tournaments?: TournamentSummary[];
    error?: string;
  }> => {
    const rev = tournamentRevision.current;
    const res = await apiFetchTournaments(apiUrl);
    if (res.ok && res.tournaments && rev === tournamentRevision.current) {
      setTournaments(res.tournaments);
    }
    return res;
  }, [apiUrl]);

  const fetchTournamentDetail = useCallback(
    (id: string) => apiFetchTournamentDetail(apiUrl, authToken, id),
    [apiUrl, authToken]
  );

  const createTournament = useCallback(
    async (opts: CreateTournamentPayload): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> => {
      const res = await apiCreateTournament(apiUrl, authToken, opts);
      if (res.ok && res.tournament) {
        await fetchTournaments();
        showNotice(isEnglish() ? `Created tournament “${res.tournament.name}”.` : `"${res.tournament.name}" turnuvası oluşturuldu.`);
      }
      return res;
    },
    [apiUrl, authToken, fetchTournaments, showNotice]
  );

  const callTournamentAction = useCallback(
    async (id: string, action: 'join' | 'leave' | 'start' | 'cancel', body?: Record<string, unknown>) => {
      const res = await apiTournamentAction(apiUrl, authToken, id, action, body);
      if (res.ok) await fetchTournaments();
      return res;
    },
    [apiUrl, authToken, fetchTournaments]
  );

  const joinTournament = useCallback(
    (id: string, password?: string, clubId?: string) =>
      callTournamentAction(id, 'join', { ...(password ? { password } : {}), ...(clubId ? { clubId } : {}) }),
    [callTournamentAction]
  );
  const leaveTournament = useCallback((id: string) => callTournamentAction(id, 'leave'), [callTournamentAction]);
  const startTournamentNow = useCallback((id: string) => callTournamentAction(id, 'start'), [callTournamentAction]);
  const cancelTournament = useCallback((id: string) => callTournamentAction(id, 'cancel'), [callTournamentAction]);

  const deleteTournament = useCallback(
    async (id: string) => {
      const res = await apiDeleteTournament(apiUrl, authToken, id);
      if (res.ok) {
        tournamentRevision.current++;
        setTournaments((prev) => prev.filter((t) => t.id !== id));
        showNotice(uiText("Turnuva silindi.", "Tournament deleted."));
      }
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const fetchSimuls = useCallback(async () => {
    const res = await apiFetchSimuls(apiUrl);
    if (res.ok && res.simuls) setSimuls(res.simuls);
    return res;
  }, [apiUrl]);

  const fetchSimulDetail = useCallback(
    (id: string) => apiFetchSimulDetail(apiUrl, authToken, id),
    [apiUrl, authToken]
  );

  const createSimul = useCallback(
    async (opts: CreateSimulPayload) => {
      const res = await apiCreateSimul(apiUrl, authToken, opts);
      if (res.ok && res.simul) {
        await fetchSimuls();
        showNotice(isEnglish() ? `Created simul “${res.simul.name}”.` : `"${res.simul.name}" simultanesi oluşturuldu.`);
      }
      return res;
    },
    [apiUrl, authToken, fetchSimuls, showNotice]
  );

  const callSimulAction = useCallback(
    async (id: string, action: 'join' | 'leave' | 'start' | 'cancel') => {
      const res = await apiSimulAction(apiUrl, authToken, id, action);
      if (res.ok) await fetchSimuls();
      return res;
    },
    [apiUrl, authToken, fetchSimuls]
  );

  const joinSimul = useCallback((id: string) => callSimulAction(id, 'join'), [callSimulAction]);
  const leaveSimul = useCallback((id: string) => callSimulAction(id, 'leave'), [callSimulAction]);
  const startSimul = useCallback((id: string) => callSimulAction(id, 'start'), [callSimulAction]);
  const cancelSimul = useCallback((id: string) => callSimulAction(id, 'cancel'), [callSimulAction]);

  const fetchCorrespondenceGames = useCallback(() => apiFetchCorrespondenceGames(apiUrl, authToken), [apiUrl, authToken]);
  const fetchClubs = useCallback(() => apiFetchClubs(apiUrl, authToken), [apiUrl, authToken]);
  const fetchClubDetail = useCallback((clubId: string) => apiFetchClubDetail(apiUrl, authToken, clubId), [apiUrl, authToken]);

  const createClub = useCallback(
    async (opts: { name: string; tag: string; description?: string; isPrivate?: boolean }) => {
      const res = await apiCreateClub(apiUrl, authToken, opts);
      if (res.ok && res.club) {
        showNotice(isEnglish() ? `Created club “${res.club.name}”.` : `"${res.club.name}" kulübü oluşturuldu.`);
      }
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const joinClub = useCallback(
    async (opts: { clubId?: string; inviteCode?: string }) => {
      const res = await apiJoinClub(apiUrl, authToken, opts);
      if (res.ok && res.club) {
        showNotice(isEnglish() ? `Joined “${res.club.name}”.` : `"${res.club.name}" kulübüne katıldın.`);
      }
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const leaveClub = useCallback(
    async (clubId: string) => {
      const res = await apiLeaveClub(apiUrl, authToken, clubId);
      if (res.ok) showNotice(uiText("Kulüpten ayrıldın.", "Left club."));
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const updateClub = useCallback(
    async (clubId: string, opts: { description?: string; isPrivate?: boolean; pinnedNotice?: string }) => {
      const res = await apiUpdateClub(apiUrl, authToken, clubId, opts);
      if (res.ok) showNotice(uiText("Kulüp bilgileri güncellendi.", "Club settings saved."));
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const rotateClubInvite = useCallback(
    async (clubId: string) => {
      const res = await apiRotateClubInvite(apiUrl, authToken, clubId);
      if (res.ok) showNotice(uiText("Yeni davet kodu üretildi.", "Invite code rotated."));
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const kickClubMember = useCallback(
    async (clubId: string, targetUserId: string) => {
      const res = await apiKickClubMember(apiUrl, authToken, clubId, targetUserId);
      if (res.ok) showNotice(uiText("Üye kulüpten çıkarıldı.", "Member removed from club."));
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const transferClubOwner = useCallback(
    async (clubId: string, targetUserId: string) => {
      const res = await apiTransferClubOwner(apiUrl, authToken, clubId, targetUserId);
      if (res.ok) showNotice(uiText("Kuruculuk devredildi.", "Ownership transferred."));
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const deleteClub = useCallback(
    async (clubId: string) => {
      const res = await apiDeleteClub(apiUrl, authToken, clubId);
      if (res.ok) showNotice(uiText("Kulüp silindi.", "Club deleted."));
      return res;
    },
    [apiUrl, authToken, showNotice]
  );

  const postClubWall = useCallback(
    async (clubId: string, text: string) => apiPostClubWall(apiUrl, authToken, clubId, text),
    [apiUrl, authToken]
  );

  const deleteClubWall = useCallback(
    async (clubId: string, postId: string) => apiDeleteClubWall(apiUrl, authToken, clubId, postId),
    [apiUrl, authToken]
  );

  const adminFetchFairPlayFlags = useCallback(
    (status: FairPlayStatus | 'all' = 'all') => apiAdminFetchFairPlayFlags(apiUrl, authToken, status),
    [apiUrl, authToken]
  );

  const adminUpdateFairPlayFlag = useCallback(
    (flagId: string, status: FairPlayStatus) => apiAdminUpdateFairPlayFlag(apiUrl, authToken, flagId, status),
    [apiUrl, authToken]
  );

  const linkLichessAccount = useCallback(
    async (
      lichessAccessToken: string
    ): Promise<{ ok: boolean; profile?: UserProfile; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Önce CloudChess hesabı ile oturum açmalısın.", "Sign in to CloudChess first.") };
      try {
        const res = await fetch(`${apiUrl}/api/lichess/link`, {
          method: 'POST', redirect: 'error', signal: timeoutSignal(15000),
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ lichessAccessToken }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          profile?: UserProfile;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.profile) {
          return { ok: false, error: data.error || uiText("Lichess hesabı bağlanamadı.", "Could not link Lichess account.") };
        }
        setProfile(prev => prev && prev.userId === data.profile?.userId ? data.profile : prev);
        return { ok: true, profile: data.profile };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const unlinkLichessAccount = useCallback(async (): Promise<{
    ok: boolean;
    profile?: UserProfile;
    error?: string;
  }> => {
    if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
    try {
      const res = await fetch(`${apiUrl}/api/lichess/unlink`, {
        method: 'POST', redirect: 'error', signal: timeoutSignal(15000),
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
        ok?: boolean;
        profile?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.profile) {
        return { ok: false, error: data.error || uiText("Lichess bağlantısı kaldırılamadı.", "Could not unlink Lichess account.") };
      }
      setProfile(prev => prev && prev.userId === data.profile?.userId ? data.profile : prev);
      return { ok: true, profile: data.profile };
    } catch {
      return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
    }
  }, [apiUrl, authToken]);

  const registerLichessSession = useCallback(
    async (gameId: string): Promise<{ ok: boolean; gameId?: string; retryable?: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/lichess/session`, {
          method: 'POST', redirect: 'error', signal: timeoutSignal(15000),
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ gameId }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          gameId?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, retryable: res.status === 404 || res.status >= 500, error: data.error || uiText("Lichess maç oturumu kaydedilemedi.", "Could not register Lichess game.") };
        }
        return { ok: true, gameId: data.gameId };
      } catch {
        return { ok: false, retryable: true, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const claimLichessGame = useCallback(
    async (gameId: string): Promise<LichessClaimResult> => {
      if (!authToken) {
        return { ok: false, applied: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      }
      try {
        const res = await fetch(`${apiUrl}/api/lichess/claim-game`, {
          method: 'POST', redirect: 'error', signal: timeoutSignal(15000),
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ gameId }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as LichessClaimResult;
        if (data.profile) {
          setProfile(prev => prev && prev.userId === data.profile?.userId ? data.profile : prev);
        }
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            applied: false,
            retryable: res.status === 404 || res.status >= 500,
            profile: data.profile,
            error: data.error || uiText("Lichess maçı CloudChess ELO’suna eklenemedi.", "Could not apply Lichess game to your CloudChess rating."),
          };
        }
        return data;
      } catch {
        return { ok: false, applied: false, retryable: true, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  return {
    authToken,
    recovery: recovery?.token === authToken ? recovery : undefined,
    dismissRecovery: () => setRecovery(undefined),
    loginMethod,
    email,
    emailVerified,
    needsEmail,
    setEmailState: (next: { email?: string; emailVerified?: boolean; needsEmail?: boolean }) => {
      if (next.email !== undefined) setEmail(next.email || '');
      if (next.emailVerified !== undefined) setEmailVerified(Boolean(next.emailVerified));
      if (next.needsEmail !== undefined) setNeedsEmail(Boolean(next.needsEmail));
    },
    profile,
    friends,
    incomingRequests,
    blockedUsers,
    activeSessions,
    openRooms,
    tournaments,
    simuls,
    queueCounts,
    activeQueueKey,
    queueSearchRange,
    incomingInvites,
    matchFound,
    hubConnected,
    socialNotice,
    bannedNotice,
    siteConfig,
    refreshSiteConfig,
    setPresenceRoom,
    refreshOpenRooms,
    authenticate,
    logoutAllDevices,
    updateUsername,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    blockUser,
    unblockUser,
    fetchUserGames,
    fetchLeaderboard,
    fetchTournaments,
    fetchTournamentDetail,
    createTournament,
    joinTournament,
    leaveTournament,
    startTournamentNow,
    cancelTournament,
    deleteTournament,
    fetchSimuls,
    fetchSimulDetail,
    createSimul,
    joinSimul,
    leaveSimul,
    startSimul,
    cancelSimul,
    fetchCorrespondenceGames,
    fetchClubs,
    fetchClubDetail,
    createClub,
    joinClub,
    leaveClub,
    updateClub,
    rotateClubInvite,
    kickClubMember,
    transferClubOwner,
    deleteClub,
    postClubWall,
    deleteClubWall,
    submitReport,
    adminSystem,
    adminGetStats,
    adminListReports,
    adminUpdateReport,
    adminDeleteReport,
    adminBulkUpdateReports,
    adminSearchUsers,
    adminGetUserDetail,
    adminCreateUser,
    adminEditUser,
    adminModerateUser,
    adminGetLiveRooms,
    adminRoomAction,
    adminClearQueue,
    adminPurgeOpenRooms,
    adminUpdateSiteConfig,
    adminReadSiteConfig,
    adminBroadcastNotice,
    adminGetAuditLog,
    adminFetchFairPlayFlags,
    adminUpdateFairPlayFlag,
    sendGameInvite,
    declineInvite,
    dismissInvite,
    joinQueue,
    leaveQueue,
    clearMatchFound,
    linkLichessAccount,
    unlinkLichessAccount,
    registerLichessSession,
    claimLichessGame,
  };
}
