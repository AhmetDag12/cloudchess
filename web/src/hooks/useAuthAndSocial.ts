import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CloudGameRecord,
  ColorPreference,
  FriendRequestItem,
  FriendSummary,
  GameInvite,
  HubClientMessage,
  HubServerMessage,
  OpenRoomListing,
  TimeControl,
  UserProfile,
} from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { getWorkerApiUrl, getWorkerWsUrl } from './useChessRoom';

const AUTH_TOKEN_KEY = 'cloudchess_auth_token_v1';
const ACCOUNT_CODE_KEY = 'cloudchess_account_code_v1';

export function useAuthAndSocial() {
  const [authToken, setAuthToken] = useState<string>(() => localStorage.getItem(AUTH_TOKEN_KEY) || '');
  const [accountCode, setAccountCode] = useState<string>(
    () => localStorage.getItem(ACCOUNT_CODE_KEY) || ''
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [openRooms, setOpenRooms] = useState<OpenRoomListing[]>([]);
  const [queueCounts, setQueueCounts] = useState<Record<string, number>>({});
  const [activeQueueKey, setActiveQueueKey] = useState<string | null>(null);
  const [incomingInvites, setIncomingInvites] = useState<GameInvite[]>([]);
  const [matchFound, setMatchFound] = useState<{ roomCode: string; timeControl: TimeControl } | null>(
    null
  );
  const [hubConnected, setHubConnected] = useState(false);
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const currentRoomRef = useRef<string | undefined>(undefined);

  const apiUrl = getWorkerApiUrl();

  const showNotice = useCallback((msg: string) => {
    setSocialNotice(msg);
    window.setTimeout(() => {
      setSocialNotice((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const sendHub = useCallback((msg: HubClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  // İlk açılışta oturumu doğrula veya otomatik şifresiz hesap oluştur
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const savedToken = localStorage.getItem(AUTH_TOKEN_KEY) || '';
      if (savedToken) {
        try {
          const res = await fetch(`${apiUrl}/api/auth/me`, {
            headers: { Authorization: `Bearer ${savedToken}` },
          });
          if (res.ok) {
            const data = (await res.json()) as {
              ok: boolean;
              accountCode?: string;
              profile?: UserProfile;
              friends?: FriendSummary[];
              incomingRequests?: FriendRequestItem[];
            };
            if (!cancelled && data.ok && data.profile) {
              setAuthToken(savedToken);
              setAccountCode(data.accountCode || localStorage.getItem(ACCOUNT_CODE_KEY) || '');
              if (data.accountCode) localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode);
              setProfile(data.profile);
              setFriends(data.friends ?? []);
              setIncomingRequests(data.incomingRequests ?? []);
              localStorage.setItem('chess_username', data.profile.username);
              return;
            }
          }
        } catch {
          // Devam edip kayıt veya yeniden deneme yap
        }
      }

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
          };
          if (!cancelled && data.ok) {
            localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
            localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode);
            localStorage.setItem('chess_username', data.profile.username);
            setAuthToken(data.authToken);
            setAccountCode(data.accountCode);
            setProfile(data.profile);
          }
        }
      } catch {
        // Çevrimdışı durumda sessiz kal
      }
    };

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  // Hub WebSocket bağlantısı
  useEffect(() => {
    if (!authToken) return;
    let unmounted = false;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    let retry = 0;

    const connect = () => {
      const ws = new WebSocket(`${getWorkerWsUrl()}/ws/hub?authToken=${encodeURIComponent(authToken)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        retry = 0;
        setHubConnected(true);
        if (currentRoomRef.current) {
          ws.send(JSON.stringify({ type: 'presence_room', roomCode: currentRoomRef.current } satisfies HubClientMessage));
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
            setOpenRooms(msg.openRooms);
            setQueueCounts(msg.queueCounts);
          } else if (msg.type === 'friends_updated') {
            setFriends(msg.friends);
            setIncomingRequests(msg.incomingRequests);
          } else if (msg.type === 'open_rooms') {
            setOpenRooms(msg.rooms);
          } else if (msg.type === 'queue_counts') {
            setQueueCounts(msg.counts);
            if (msg.activeKey !== undefined) setActiveQueueKey(msg.activeKey);
          } else if (msg.type === 'match_found') {
            setActiveQueueKey(null);
            soundEngine.play('notify');
            setMatchFound({ roomCode: msg.roomCode, timeControl: msg.timeControl });
          } else if (msg.type === 'game_invite') {
            soundEngine.play('notify');
            setIncomingInvites((prev) => [msg.invite, ...prev.filter((i) => i.id !== msg.invite.id)]);
          } else if (msg.type === 'invite_created') {
            showNotice(`Davet gönderildi! Oda ${msg.invite.roomCode} açılıyor...`);
            setMatchFound({ roomCode: msg.invite.roomCode, timeControl: msg.invite.timeControl });
          } else if (msg.type === 'invite_declined') {
            showNotice(`${msg.byHandle} oyun davetini reddetti.`);
          } else if (msg.type === 'error') {
            showNotice(msg.message);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        clearInterval(pingTimer);
        setHubConnected(false);
        setActiveQueueKey(null);
        if (!unmounted) {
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
  }, [authToken, showNotice]);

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
          error?: string;
        };
        if (!res.ok || !data.ok || !data.authToken || !data.profile) {
          return { ok: false, error: data.error || 'Hesaba giriş yapılamadı.' };
        }
        localStorage.setItem(AUTH_TOKEN_KEY, data.authToken);
        localStorage.setItem(ACCOUNT_CODE_KEY, data.accountCode || code);
        localStorage.setItem('chess_username', data.profile.username);
        setAuthToken(data.authToken);
        setAccountCode(data.accountCode || code);
        setProfile(data.profile);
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
        const res = await fetch(`${apiUrl}/api/users/${encodeURIComponent(userId)}/games`);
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
    [apiUrl]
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
    (timeKey: string, timeControl: TimeControl) => {
      setActiveQueueKey(timeKey);
      sendHub({ type: 'queue_join', timeKey, timeControl });
    },
    [sendHub]
  );

  const leaveQueue = useCallback(() => {
    setActiveQueueKey(null);
    sendHub({ type: 'queue_leave' });
  }, [sendHub]);

  const clearMatchFound = useCallback(() => setMatchFound(null), []);

  return {
    authToken,
    accountCode,
    profile,
    friends,
    incomingRequests,
    openRooms,
    queueCounts,
    activeQueueKey,
    incomingInvites,
    matchFound,
    hubConnected,
    socialNotice,
    setPresenceRoom,
    refreshOpenRooms,
    loginWithCode,
    updateUsername,
    sendFriendRequest,
    respondFriendRequest,
    removeFriend,
    fetchUserGames,
    sendGameInvite,
    declineInvite,
    dismissInvite,
    joinQueue,
    leaveQueue,
    clearMatchFound,
  };
}
