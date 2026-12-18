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
  type TimeControl,
  type TournamentDetail,
  type TournamentFormat,
  type TournamentSummary,
  type UserProfile,
  type UserStats,
} from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { clearLichessSession, removePersistentLichessKeys } from '../lichess/auth';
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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserSummary[]>([]);
  const [activeSessions, setActiveSessions] = useState<number>(1);
  const [openRooms, setOpenRooms] = useState<OpenRoomListing[]>([]);
  const tournamentRevision = useRef(0);
  const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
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
          } else if (msg.type === 'kicked') {
            if (msg.revoked) {
              localStorage.removeItem(AUTH_TOKEN_KEY);
              localStorage.removeItem(ACCOUNT_CODE_KEY);
              localStorage.setItem(LOGGED_OUT_KEY, '1');
              clearLichessSession();
              setAuthToken('');
              setLoginMethod('');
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
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ ...form, link, supportsRecovery: true }),
      });
      if ([502, 503, 504].includes(res.status) && !res.headers.get('content-type')?.includes('application/json'))
        return { ok: false, error: uiText("Hesap hizmeti geçici olarak yanıt vermiyor. Biraz sonra tekrar dene.", "Account service unavailable. Try again shortly.") };
      const data = await res.json().then(localizeResult) as {
        ok: boolean; authToken?: string; loginMethod?: string; profile?: UserProfile;
        activeSessions?: number; error?: string; recoveryCode?: string;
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
    if (!authToken) return {ok:false, error:uiText("Oturum gerekli.", "Sign in first.")};
    try {
      const response = await fetch(`${apiUrl}/api/admin/system`, {
        method: cmd ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${authToken}`, 'Content-Type':'application/json' },
        body: cmd ? JSON.stringify(cmd) : undefined,
        cache: 'no-store',
      });
      const result = await response.json().then(localizeResult) as SystemResponse;
      if (result.ok && cmd?.action === 'restore' && cmd.player === 'site') void refreshSiteConfig();
      return result;
    } catch {
      return {ok:false, error:uiText("Sunucuya ulaşılamadı. Yenileyerek işlem durumunu kontrol edin.", "Could not reach the server. Refresh to check the result.")};
    }
  }, [apiUrl, authToken, refreshSiteConfig]);

  const adminGetStats = useCallback(async () => {
    if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
    try {
      const res = await fetch(`${apiUrl}/api/admin/stats`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      return (await res.json().then(localizeResult)) as {
        ok: boolean;
        stats?: AdminDashboardStats;
        error?: string;
      };
    } catch {
      return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
    }
  }, [apiUrl, authToken]);

  const adminListReports = useCallback(
    async (status: ReportStatus | 'all' = 'open') => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/reports?status=${status}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          reports?: ModerationReport[];
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminUpdateReport = useCallback(
    async (reportId: string, status: ReportStatus, resolutionNote?: string) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/reports/${encodeURIComponent(reportId)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status, resolutionNote }),
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          report?: ModerationReport;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminDeleteReport = useCallback(
    async (reportId: string) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/reports/${encodeURIComponent(reportId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        return (await res.json().then(localizeResult)) as { ok: boolean; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminBulkUpdateReports = useCallback(
    async (status: ReportStatus, onlyOpen = true) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/reports/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status, onlyOpen }),
        });
        return (await res.json().then(localizeResult)) as { ok: boolean; updatedCount?: number; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminSearchUsers = useCallback(
    async (query: string, filter: string, page: number) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/users?q=${encodeURIComponent(query)}&filter=${encodeURIComponent(filter)}&page=${page}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          total?: number; pages?: number; page?: number;
          users?: Array<UserProfile & { online: boolean; activeRoomCode?: string }>;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminGetUserDetail = useCallback(
    async (targetUserId: string) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(
          `${apiUrl}/api/admin/users/${encodeURIComponent(targetUserId)}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          detail?: AdminUserDetail;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminCreateUser = useCallback(
    async (opts: {
      username: string;
      title?: PlayerTitle | null;
      rating?: number;
      role?: 'user' | 'mod';
    }) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(opts),
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          profile?: UserProfile;
          accountCode?: string;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminEditUser = useCallback(
    async (
      targetUserId: string,
      patch: {
        username?: string;
        title?: PlayerTitle | null;
        role?: 'user' | 'mod';
        rating?: number;
        rd?: number;
        resetRating?: boolean;
        stats?: Partial<UserStats>;
        resetStats?: boolean;
        clearGames?: boolean;
      }
    ) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(
          `${apiUrl}/api/admin/users/${encodeURIComponent(targetUserId)}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(patch),
          }
        );
        return (await res.json().then(localizeResult)) as { ok: boolean; profile?: UserProfile; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminModerateUser = useCallback(
    async (opts: {
      targetUserId: string;
      action:
        | 'mute'
        | 'unmute'
        | 'ban'
        | 'unban'
        | 'set_title'
        | 'revoke_sessions'
        | 'delete_account';
      durationMinutes?: number;
      reason?: string;
      title?: PlayerTitle | null;
    }) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/moderate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(opts),
        });
        return (await res.json().then(localizeResult)) as { ok: boolean; profile?: UserProfile; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminGetLiveRooms = useCallback(async (code: string) => {
    if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
    try {
      const res = await fetch(`${apiUrl}/api/admin/rooms?code=${encodeURIComponent(code)}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      return (await res.json().then(localizeResult)) as {
        ok: boolean;
        rooms?: AdminLiveRoomItem[];
        error?: string;
      };
    } catch {
      return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
    }
  }, [apiUrl, authToken]);

  const adminRoomAction = useCallback(
    async (
      roomCode: string,
      opts: {
        action:
          | 'abort'
          | 'force_result'
          | 'system_message'
          | 'clear_chat'
          | 'adjust_clock'
          | 'kick_player'
          | 'delete_listing';
        result?: '1-0' | '0-1' | '1/2-1/2' | '*';
        reason?: string;
        message?: string;
        side?: Color;
        deltaSeconds?: number;
      }
    ) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(
          `${apiUrl}/api/admin/rooms/${encodeURIComponent(roomCode)}/action`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(opts),
          }
        );
        return (await res.json().then(localizeResult)) as { ok: boolean; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminClearQueue = useCallback(async () => {
    if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
    try {
      const res = await fetch(`${apiUrl}/api/admin/queue/clear`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      return (await res.json().then(localizeResult)) as { ok: boolean; clearedCount?: number; error?: string };
    } catch {
      return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
    }
  }, [apiUrl, authToken]);

  const adminPurgeOpenRooms = useCallback(async () => {
    if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
    try {
      const res = await fetch(`${apiUrl}/api/admin/rooms/purge-open`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      return (await res.json().then(localizeResult)) as { ok: boolean; purgedCount?: number; error?: string };
    } catch {
      return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
    }
  }, [apiUrl, authToken]);

  const adminReadSiteConfig = useCallback(async () => {
    try {
      const res = await fetch(apiUrl + '/api/admin/site', { headers: { Authorization: 'Bearer ' + authToken } });
      const data = await res.json().then(localizeResult) as { config?: SiteConfig };
      if (res.ok && data.config) {
        setSiteConfig(data.config);
        return data.config;
      }
    } catch { /* Panel reports the failed refresh. */ }
    return null;
  }, [apiUrl, authToken]);

  const adminUpdateSiteConfig = useCallback(
    async (patch: Partial<SiteConfig>) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/site`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(patch),
        });
        const data = (await res.json().then(localizeResult)) as {
          ok: boolean;
          config?: SiteConfig;
          error?: string;
        };
        if (data.ok && data.config) setSiteConfig(data.config);
        return data;
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminBroadcastNotice = useCallback(
    async (text: string, tone: SiteBannerTone = 'info') => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/broadcast`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ text, tone }),
        });
        return (await res.json().then(localizeResult)) as { ok: boolean; deliveredCount?: number; error?: string };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminGetAuditLog = useCallback(
    async (limit = 100) => {
      if (!authToken) return { ok: false, error: uiText("Yetkisiz.", "Unauthorized.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/audit?limit=${limit}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          entries?: AdminAuditEntry[];
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Sunucu hatası.", "Server error.") };
      }
    },
    [apiUrl, authToken]
  );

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
      activeOnly?: boolean;
    }): Promise<{
      ok: boolean;
      entries?: LeaderboardEntry[];
      totalRanked?: number;
      myEntry?: LeaderboardEntry;
      myRank?: number;
      error?: string;
    }> => {
      try {
        const params = new URLSearchParams();
        if (opts?.limit) params.set('limit', String(opts.limit));
        if (opts?.activeOnly) params.set('activeOnly', '1');
        const q = params.toString();
        const res = await fetch(`${apiUrl}/api/leaderboard${q ? `?${q}` : ''}`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          entries?: LeaderboardEntry[];
          totalRanked?: number;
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
    try {
      const revision = ++tournamentRevision.current;
      const res = await fetch(`${apiUrl}/api/tournaments`);
      const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
        ok?: boolean;
        tournaments?: TournamentSummary[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || uiText("Turnuvalar yüklenemedi.", "Could not load tournaments.") };
      }
      if (data.tournaments && revision === tournamentRevision.current) setTournaments(data.tournaments);
      return { ok: true, tournaments: data.tournaments ?? [] };
    } catch {
      return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
    }
  }, [apiUrl]);

  const fetchTournamentDetail = useCallback(
    async (
      id: string
    ): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> => {
      try {
        const res = await fetch(`${apiUrl}/api/tournaments/${encodeURIComponent(id)}`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        return (await res.json().then(localizeResult)) as {
          ok: boolean;
          tournament?: TournamentDetail;
          error?: string;
        };
      } catch {
        return { ok: false, error: uiText("Turnuva detayı yüklenemedi.", "Could not load tournament details.") };
      }
    },
    [apiUrl, authToken]
  );

  const createTournament = useCallback(
    async (opts: {
      name: string;
      description?: string;
      timeControl: TimeControl;
      durationMinutes: number;
      startDelayMinutes: number;
      maxPlayers: number;
      rated: boolean;
      password?: string;
      format?: TournamentFormat;
      totalRounds?: number;
      clubId?: string;
    }): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/tournaments`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(opts),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          tournament?: TournamentDetail;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.tournament) {
          return { ok: false, error: data.error || uiText("Turnuva oluşturulamadı.", "Could not create tournament.") };
        }
        await fetchTournaments();
        showNotice((isEnglish() ? `Created tournament “${data.tournament.name}”.` : `"${data.tournament.name}" turnuvası oluşturuldu.`));
        return { ok: true, tournament: data.tournament };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, fetchTournaments, showNotice]
  );

  const callTournamentAction = useCallback(
    async (
      id: string,
      action: 'join' | 'leave' | 'start' | 'cancel',
      body?: Record<string, unknown>
    ): Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(
          `${apiUrl}/api/tournaments/${encodeURIComponent(id)}/${action}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: body ? JSON.stringify(body) : '{}',
          }
        );
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          tournament?: TournamentDetail;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.tournament) {
          return { ok: false, error: data.error || uiText("Turnuva işlemi başarısız.", "Tournament action failed.") };
        }
        await fetchTournaments();
        return { ok: true, tournament: data.tournament };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, fetchTournaments]
  );

  const joinTournament = useCallback(
    (id: string, password?: string) => callTournamentAction(id, 'join', { password }),
    [callTournamentAction]
  );

  const leaveTournament = useCallback(
    (id: string) => callTournamentAction(id, 'leave'),
    [callTournamentAction]
  );

  const startTournamentNow = useCallback(
    (id: string) => callTournamentAction(id, 'start'),
    [callTournamentAction]
  );

  const cancelTournament = useCallback(
    (id: string) => callTournamentAction(id, 'cancel'),
    [callTournamentAction]
  );

  const deleteTournament = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/tournaments/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Turnuva silinemedi.", "Could not delete tournament.") };
        }
        tournamentRevision.current++;
        setTournaments((prev) => prev.filter((t) => t.id !== id));
        showNotice(uiText("Turnuva silindi.", "Tournament deleted."));
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const fetchCorrespondenceGames = useCallback(async (): Promise<{
    ok: boolean;
    games?: CorrespondenceGameSummary[];
    error?: string;
  }> => {
    if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
    try {
      const res = await fetch(`${apiUrl}/api/correspondence`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
        ok?: boolean;
        games?: CorrespondenceGameSummary[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || uiText("Yazışmalı maçlar yüklenemedi.", "Could not load correspondence games.") };
      }
      return { ok: true, games: data.games ?? [] };
    } catch {
      return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
    }
  }, [apiUrl, authToken]);

  const fetchClubs = useCallback(async (): Promise<{
    ok: boolean;
    clubs?: ClubSummary[];
    error?: string;
  }> => {
    try {
      const res = await fetch(`${apiUrl}/api/clubs`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
        ok?: boolean;
        clubs?: ClubSummary[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || uiText("Kulüpler yüklenemedi.", "Could not load clubs.") };
      }
      return { ok: true, clubs: data.clubs ?? [] };
    } catch {
      return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
    }
  }, [apiUrl, authToken]);

  const fetchClubDetail = useCallback(
    async (clubId: string): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> => {
      try {
        const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          club?: ClubDetail;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.club) {
          return { ok: false, error: data.error || uiText("Kulüp detayı yüklenemedi.", "Could not load club details.") };
        }
        return { ok: true, club: data.club };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const createClub = useCallback(
    async (opts: {
      name: string;
      tag: string;
      description?: string;
      isPrivate?: boolean;
    }): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/clubs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(opts),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          club?: ClubDetail;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.club) {
          return { ok: false, error: data.error || uiText("Kulüp oluşturulamadı.", "Could not create club.") };
        }
        showNotice((isEnglish() ? `Created club “${data.club.name}”.` : `"${data.club.name}" kulübü oluşturuldu.`));
        return { ok: true, club: data.club };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const joinClub = useCallback(
    async (opts: {
      clubId?: string;
      inviteCode?: string;
    }): Promise<{ ok: boolean; club?: ClubDetail; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/clubs/join`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(opts),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          club?: ClubDetail;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.club) {
          return { ok: false, error: data.error || uiText("Kulübe katılınamadı.", "Could not join club.") };
        }
        showNotice((isEnglish() ? `Joined “${data.club.name}”.` : `"${data.club.name}" kulübüne katıldın.`));
        return { ok: true, club: data.club };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const leaveClub = useCallback(
    async (clubId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}/leave`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Kulüpten ayrılınamadı.", "Could not leave club.") };
        }
        showNotice(uiText("Kulüpten ayrıldın.", "Left club."));
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const deleteClub = useCallback(
    async (clubId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/clubs/${encodeURIComponent(clubId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Kulüp silinemedi.", "Could not delete club.") };
        }
        showNotice(uiText("Kulüp silindi.", "Club deleted."));
        return { ok: true };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const adminFetchFairPlayFlags = useCallback(
    async (
      status: FairPlayStatus | 'all' = 'all'
    ): Promise<{ ok: boolean; flags?: FairPlayFlag[]; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(
          `${apiUrl}/api/admin/fair-play?status=${encodeURIComponent(status)}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          flags?: FairPlayFlag[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Fair Play kayıtları alınamadı.", "Could not load fair play records.") };
        }
        return { ok: true, flags: data.flags ?? [] };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const adminUpdateFairPlayFlag = useCallback(
    async (
      flagId: string,
      status: FairPlayStatus
    ): Promise<{ ok: boolean; flag?: FairPlayFlag; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Oturum gerekli.", "Sign in first.") };
      try {
        const res = await fetch(`${apiUrl}/api/admin/fair-play/${encodeURIComponent(flagId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status }),
        });
        const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
          ok?: boolean;
          flag?: FairPlayFlag;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || uiText("Durum güncellenemedi.", "Could not update status.") };
        }
        return { ok: true, flag: data.flag };
      } catch {
        return { ok: false, error: uiText("Sunucuya ulaşılamadı.", "Could not reach the server.") };
      }
    },
    [apiUrl, authToken]
  );

  const linkLichessAccount = useCallback(
    async (
      lichessAccessToken: string
    ): Promise<{ ok: boolean; profile?: UserProfile; error?: string }> => {
      if (!authToken) return { ok: false, error: uiText("Önce CloudChess hesabı ile oturum açmalısın.", "Sign in to CloudChess first.") };
      try {
        const res = await fetch(`${apiUrl}/api/lichess/link`, {
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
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
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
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
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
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
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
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
    profile,
    friends,
    incomingRequests,
    blockedUsers,
    activeSessions,
    openRooms,
    tournaments,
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
    fetchCorrespondenceGames,
    fetchClubs,
    fetchClubDetail,
    createClub,
    joinClub,
    leaveClub,
    deleteClub,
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
