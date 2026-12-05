import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BlockedUserSummary,
  CloudGameRecord,
  ColorPreference,
  FriendRequestItem,
  FriendSummary,
  GameInvite,
  HubClientMessage,
  HubServerMessage,
  ModerationReport,
  OpenRoomListing,
  PlayerTitle,
  ReportCategory,
  ReportStatus,
  TimeControl,
  UserProfile,
} from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { fetchWsTicket, getWorkerApiUrl, getWorkerWsUrl } from './useChessRoom';

const AUTH_TOKEN_KEY = 'cloudchess_auth_token_v1';
const ACCOUNT_CODE_KEY = 'cloudchess_account_code_v1';
const LOGGED_OUT_KEY = 'cloudchess_logged_out_v1';

export function useAuthAndSocial() {
  const [authToken, setAuthToken] = useState<string>(
    () => localStorage.getItem(AUTH_TOKEN_KEY) || ''
  );
  const [accountCode, setAccountCode] = useState<string>(
    () => localStorage.getItem(ACCOUNT_CODE_KEY) || ''
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserSummary[]>([]);
  const [activeSessions, setActiveSessions] = useState<number>(1);
  const [openRooms, setOpenRooms] = useState<OpenRoomListing[]>([]);
  const [queueCounts, setQueueCounts] = useState<Record<string, number>>({});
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

  const wsRef = useRef<WebSocket | null>(null);
  const currentRoomRef = useRef<string | undefined>(undefined);

  const apiUrl = getWorkerApiUrl();

  const showNotice = useCallback((msg: string) => {
    setSocialNotice(msg);
    window.setTimeout(() => {
      setSocialNotice((prev) => (prev === msg ? null : prev));
    }, 3800);
  }, []);

  const sendHub = useCallback((msg: HubClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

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
      const isLoggedOut = localStorage.getItem(LOGGED_OUT_KEY) === '1';

      if (savedToken) {
        try {
          const res = await fetch(`${apiUrl}/api/auth/me`, {
            headers: { Authorization: `Bearer ${savedToken}` },
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            banned?: boolean;
            error?: string;
            rotatedToken?: string;
            activeSessions?: number;
            accountCode?: string;
            profile?: UserProfile;
            friends?: FriendSummary[];
            incomingRequests?: FriendRequestItem[];
            blockedUsers?: BlockedUserSummary[];
          };

          if (res.status === 403 && data.banned) {
            if (!cancelled) {
              setBannedNotice(data.error || 'Hesabınız askıya alındı.');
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
              setAccountCode(data.accountCode || localStorage.getItem(ACCOUNT_CODE_KEY) || '');
              if (data.accountCode) localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode);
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
              setAuthToken('');
              setAccountCode('');
              setProfile(null);
              setActiveSessions(0);
            }
          }
        } catch {
          scheduleRetry(attempt);
          return;
        }
      }

      if (isLoggedOut) return;

      try {
        const preferredName = localStorage.getItem('chess_username') || 'Oyuncu';
        const res = await fetch(`${apiUrl}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: preferredName }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok: boolean;
            authToken: string;
            accountCode: string;
            profile: UserProfile;
            activeSessions?: number;
          };
          if (!cancelled && data.ok) {
            localStorage.removeItem(LOGGED_OUT_KEY);
            localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
            localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode);
            localStorage.setItem('chess_username', data.profile.username);
            setAuthToken(data.authToken);
            setAccountCode(data.accountCode);
            setProfile(data.profile);
            setActiveSessions(data.activeSessions ?? 1);
          }
        }
      } catch {
        scheduleRetry(attempt);
      }
    };

    void bootstrap(0);
    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
    };
  }, [apiUrl]);

  // Hub WebSocket bağlantısı (tek kullanımlık bilet ile)
  useEffect(() => {
    if (!authToken || bannedNotice) return;
    let unmounted = false;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    let retry = 0;

    const connect = async () => {
      const ticketRes = await fetchWsTicket(apiUrl, authToken);
      if (unmounted) return;

      if (ticketRes.status === 403) {
        setBannedNotice(ticketRes.error || 'Hesabınız askıya alındı.');
        return;
      }

      if (ticketRes.status === 401) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(ACCOUNT_CODE_KEY);
        localStorage.setItem(LOGGED_OUT_KEY, '1');
        setAuthToken('');
        setAccountCode('');
        setProfile(null);
        setActiveSessions(0);
        return;
      }

      if (!ticketRes.ok || !ticketRes.ticket) {
        const delay = Math.min(1000 * 2 ** retry++, 10_000);
        reconnectTimer = window.setTimeout(connect, delay);
        return;
      }

      const ws = new WebSocket(
        `${getWorkerWsUrl()}/ws/hub?ticket=${encodeURIComponent(ticketRes.ticket)}`
      );
      wsRef.current = ws;

      ws.onopen = () => {
        retry = 0;
        setHubConnected(true);
        if (currentRoomRef.current) {
          ws.send(
            JSON.stringify({
              type: 'presence_room',
              roomCode: currentRoomRef.current,
            } satisfies HubClientMessage)
          );
        }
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
            setProfile(msg.profile);
            setFriends(msg.friends);
            setIncomingRequests(msg.incomingRequests);
            setBlockedUsers(msg.blockedUsers ?? []);
            if (msg.activeSessions !== undefined) setActiveSessions(msg.activeSessions);
            setOpenRooms(msg.openRooms);
            setQueueCounts(msg.queueCounts);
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
            showNotice(`Davet gönderildi! Oda ${msg.invite.roomCode} açılıyor...`);
            setMatchFound({ roomCode: msg.invite.roomCode, timeControl: msg.invite.timeControl });
          } else if (msg.type === 'invite_declined') {
            showNotice(`${msg.byHandle} oyun davetini reddetti.`);
          } else if (msg.type === 'kicked') {
            if (msg.revoked) {
              localStorage.removeItem(AUTH_TOKEN_KEY);
              localStorage.removeItem(ACCOUNT_CODE_KEY);
              localStorage.setItem(LOGGED_OUT_KEY, '1');
              setAuthToken('');
              setAccountCode('');
              setProfile(null);
              setFriends([]);
              setIncomingRequests([]);
              setBlockedUsers([]);
              setActiveSessions(0);
              showNotice(msg.reason || 'Oturumunuz başka bir cihazdan sonlandırıldı.');
              ws.close(4001, 'Revoked');
            } else {
              setBannedNotice(msg.reason);
              showNotice(msg.reason);
            }
          } else if (msg.type === 'error') {
            showNotice(msg.message);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = (ev) => {
        clearInterval(pingTimer);
        setHubConnected(false);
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

  const refreshOpenRooms = useCallback(async () => {
    try {
      const res = await fetch(`${apiUrl}/api/rooms/open`);
      if (res.ok) {
        const data = (await res.json()) as { rooms?: OpenRoomListing[] };
        if (data.rooms) setOpenRooms(data.rooms);
      }
    } catch {
      // ignore
    }
  }, [apiUrl]);

  const loginWithCode = useCallback(
    async (code: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch(`${apiUrl}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accountCode: code }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          authToken?: string;
          accountCode?: string;
          profile?: UserProfile;
          activeSessions?: number;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.authToken || !data.profile) {
          return { ok: false, error: data.error || 'Hesaba giriş yapılamadı.' };
        }
        localStorage.removeItem(LOGGED_OUT_KEY);
        localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
        localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode || code);
        localStorage.setItem('chess_username', data.profile.username);
        setBannedNotice(null);
        setAuthToken(data.authToken);
        setAccountCode(data.accountCode || code);
        setProfile(data.profile);
        setActiveSessions(data.activeSessions ?? 1);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Sunucuya ulaşılamadı.' };
      }
    },
    [apiUrl]
  );

  const updateUsername = useCallback(
    async (username: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: 'Hesap henüz hazır değil.' };
      try {
        const res = await fetch(`${apiUrl}/api/auth/profile`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ username }),
        });
        const data = (await res.json()) as { ok: boolean; profile?: UserProfile; error?: string };
        if (!res.ok || !data.ok || !data.profile) {
          return { ok: false, error: data.error || 'Ad güncellenemedi.' };
        }
        setProfile(data.profile);
        localStorage.setItem('chess_username', data.profile.username);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Sunucu bağlantı hatası.' };
      }
    },
    [apiUrl, authToken]
  );

  const sendFriendRequest = useCallback(
    async (target: string): Promise<{ ok: boolean; message?: string; error?: string }> => {
      if (!authToken) return { ok: false, error: 'Hesap bağlı değil.' };
      try {
        const res = await fetch(`${apiUrl}/api/friends/request`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ target }),
        });
        const data = (await res.json()) as { ok: boolean; message?: string; error?: string };
        return data;
      } catch {
        return { ok: false, error: 'Sunucuya ulaşılamadı.' };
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
      userId: string
    ): Promise<{
      ok: boolean;
      profile?: UserProfile;
      games?: CloudGameRecord[];
      online?: boolean;
      activeRoomCode?: string;
      error?: string;
    }> => {
      try {
        const res = await fetch(`${apiUrl}/api/users/${encodeURIComponent(userId)}/games`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        return (await res.json()) as {
          ok: boolean;
          profile?: UserProfile;
          games?: CloudGameRecord[];
          online?: boolean;
          activeRoomCode?: string;
          error?: string;
        };
      } catch {
        return { ok: false, error: 'Maç geçmişi yüklenemedi.' };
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
      if (!authToken) return { ok: false, error: 'Oturum gerekli.' };
      try {
        const res = await fetch(`${apiUrl}/api/reports`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(payload),
        });
        return (await res.json()) as { ok: boolean; error?: string };
      } catch {
        return { ok: false, error: 'Sunucuya ulaşılamadı.' };
      }
    },
    [apiUrl, authToken]
  );

  const adminListReports = useCallback(
    async (status: ReportStatus | 'all' = 'open') => {
      if (!authToken) return { ok: false, error: 'Yetkisiz.' };
      try {
        const res = await fetch(`${apiUrl}/api/admin/reports?status=${status}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        return (await res.json()) as {
          ok: boolean;
          reports?: ModerationReport[];
          error?: string;
        };
      } catch {
        return { ok: false, error: 'Sunucu hatası.' };
      }
    },
    [apiUrl, authToken]
  );

  const adminUpdateReport = useCallback(
    async (reportId: string, status: ReportStatus, resolutionNote?: string) => {
      if (!authToken) return { ok: false, error: 'Yetkisiz.' };
      try {
        const res = await fetch(`${apiUrl}/api/admin/reports/${encodeURIComponent(reportId)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status, resolutionNote }),
        });
        return (await res.json()) as {
          ok: boolean;
          report?: ModerationReport;
          error?: string;
        };
      } catch {
        return { ok: false, error: 'Sunucu hatası.' };
      }
    },
    [apiUrl, authToken]
  );

  const adminSearchUsers = useCallback(
    async (query: string) => {
      if (!authToken) return { ok: false, error: 'Yetkisiz.' };
      try {
        const res = await fetch(`${apiUrl}/api/admin/users?q=${encodeURIComponent(query)}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        return (await res.json()) as {
          ok: boolean;
          users?: Array<UserProfile & { online: boolean; activeRoomCode?: string }>;
          error?: string;
        };
      } catch {
        return { ok: false, error: 'Sunucu hatası.' };
      }
    },
    [apiUrl, authToken]
  );

  const adminModerateUser = useCallback(
    async (opts: {
      targetUserId: string;
      action: 'mute' | 'unmute' | 'ban' | 'unban' | 'set_title';
      durationMinutes?: number;
      reason?: string;
      title?: PlayerTitle | null;
    }) => {
      if (!authToken) return { ok: false, error: 'Yetkisiz.' };
      try {
        const res = await fetch(`${apiUrl}/api/admin/moderate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(opts),
        });
        return (await res.json()) as { ok: boolean; profile?: UserProfile; error?: string };
      } catch {
        return { ok: false, error: 'Sunucu hatası.' };
      }
    },
    [apiUrl, authToken]
  );

  const adminGetLiveRooms = useCallback(async () => {
    if (!authToken) return { ok: false, error: 'Yetkisiz.' };
    try {
      const res = await fetch(`${apiUrl}/api/admin/rooms`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      return (await res.json()) as {
        ok: boolean;
        rooms?: Array<{
          roomCode: string;
          status: 'waiting' | 'playing' | 'finished';
          isPublic: boolean;
          whiteName?: string;
          blackName?: string;
          spectatorCount: number;
          ply: number;
        }>;
        error?: string;
      };
    } catch {
      return { ok: false, error: 'Sunucu hatası.' };
    }
  }, [apiUrl, authToken]);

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
    (timeKey: string, timeControl: TimeControl) => {
      setActiveQueueKey(timeKey);
      setQueueSearchRange(150);
      sendHub({ type: 'queue_join', timeKey, timeControl });
    },
    [sendHub]
  );

  const leaveQueue = useCallback(() => {
    setActiveQueueKey(null);
    setQueueSearchRange(null);
    sendHub({ type: 'queue_leave' });
  }, [sendHub]);

  const clearMatchFound = useCallback(() => setMatchFound(null), []);

  const logoutAllDevices = useCallback(
    async (keepCurrent: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: 'Aktif oturum bulunamadı.' };
      try {
        const res = await fetch(`${apiUrl}/api/auth/logout-all`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ keepCurrent }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          authToken?: string;
          activeSessions?: number;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Oturumlar kapatılamadı.' };
        }
        if (keepCurrent) {
          if (data.authToken) {
            localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
            setAuthToken(data.authToken);
          }
          setActiveSessions(data.activeSessions ?? 1);
          showNotice('Diğer cihazlardaki oturumlar kapatıldı.');
        } else {
          localStorage.setItem(LOGGED_OUT_KEY, '1');
          localStorage.removeItem(AUTH_TOKEN_KEY);
          localStorage.removeItem(ACCOUNT_CODE_KEY);
          wsRef.current?.close();
          setAuthToken('');
          setAccountCode('');
          setProfile(null);
          setFriends([]);
          setIncomingRequests([]);
          setBlockedUsers([]);
          setIncomingInvites([]);
          setActiveQueueKey(null);
          setQueueSearchRange(null);
          setActiveSessions(0);
          showNotice('Tüm cihazlardan çıkış yapıldı.');
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'Sunucuya ulaşılamadı.' };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const createFreshAccount = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const preferredName = localStorage.getItem('chess_username') || 'Oyuncu';
      const res = await fetch(`${apiUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: preferredName }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        authToken?: string;
        accountCode?: string;
        profile?: UserProfile;
        activeSessions?: number;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.authToken || !data.accountCode || !data.profile) {
        return { ok: false, error: data.error || 'Yeni hesap oluşturulamadı.' };
      }
      localStorage.removeItem(LOGGED_OUT_KEY);
      localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
      localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode);
      localStorage.setItem('chess_username', data.profile.username);
      setBannedNotice(null);
      setAuthToken(data.authToken);
      setAccountCode(data.accountCode);
      setProfile(data.profile);
      setFriends([]);
      setIncomingRequests([]);
      setBlockedUsers([]);
      setIncomingInvites([]);
      setActiveSessions(data.activeSessions ?? 1);
      showNotice('Yeni anonim hesap oluşturuldu.');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Sunucuya ulaşılamadı.' };
    }
  }, [apiUrl, showNotice]);

  const blockUser = useCallback(
    async (targetUserId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: 'Hesap bağlı değil.' };
      try {
        const res = await fetch(`${apiUrl}/api/users/block`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ targetUserId }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          blockedUsers?: BlockedUserSummary[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Kullanıcı engellenemedi.' };
        }
        if (data.blockedUsers) setBlockedUsers(data.blockedUsers);
        setFriends((prev) => prev.filter((f) => f.userId !== targetUserId));
        setIncomingRequests((prev) => prev.filter((r) => r.fromUserId !== targetUserId));
        setIncomingInvites((prev) => prev.filter((i) => i.fromUserId !== targetUserId));
        showNotice('Kullanıcı engellendi.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Sunucuya ulaşılamadı.' };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  const unblockUser = useCallback(
    async (targetUserId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!authToken) return { ok: false, error: 'Hesap bağlı değil.' };
      try {
        const res = await fetch(`${apiUrl}/api/users/unblock`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ targetUserId }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          blockedUsers?: BlockedUserSummary[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Engel kaldırılamadı.' };
        }
        if (data.blockedUsers) setBlockedUsers(data.blockedUsers);
        showNotice('Kullanıcı engeli kaldırıldı.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Sunucuya ulaşılamadı.' };
      }
    },
    [apiUrl, authToken, showNotice]
  );

  return {
    authToken,
    accountCode,
    profile,
    friends,
    incomingRequests,
    blockedUsers,
    activeSessions,
    openRooms,
    queueCounts,
    activeQueueKey,
    queueSearchRange,
    incomingInvites,
    matchFound,
    hubConnected,
    socialNotice,
    bannedNotice,
    setPresenceRoom,
    refreshOpenRooms,
    loginWithCode,
    logoutAllDevices,
    createFreshAccount,
    updateUsername,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    blockUser,
    unblockUser,
    fetchUserGames,
    submitReport,
    adminListReports,
    adminUpdateReport,
    adminSearchUsers,
    adminModerateUser,
    adminGetLiveRooms,
    sendGameInvite,
    declineInvite,
    dismissInvite,
    joinQueue,
    leaveQueue,
    clearMatchFound,
  };
}
