import { localizeResult, serverMessage } from '../i18n/serverMessages.ts';
import { uiText } from '../i18n/language.ts';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  Role,
  RoomStatePayload,
  ServerMessage,
} from '../../../shared/protocol';

const AUTH_TOKEN_STORAGE_KEY = 'cloudchess_auth_token_v1';

// Production uses the web Worker's API binding. Legacy Cloudflare build
// variables must never redirect credentials or sockets to another origin.
function deployedOrigin(): string | undefined {
  if (typeof window === 'undefined') return;
  const { hostname, origin } = window.location;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') return;
  if (/^https?:/.test(origin)) return origin.replace(/\/+$/, '');
}

export function getWorkerApiUrl(): string {
  const origin = deployedOrigin();
  if (origin) return origin;
  const local = import.meta.env?.DEV ? import.meta.env.VITE_WORKER_API_URL : '';
  return (local || '').trim().replace(/\/+$/, '') || 'http://127.0.0.1:8787';
}

export function getWorkerWsUrl(): string {
  const origin = deployedOrigin();
  if (origin) return origin.replace(/^http/, 'ws');
  const local = import.meta.env?.DEV ? import.meta.env.VITE_WORKER_WS_URL : '';
  return (local || '').trim().replace(/\/+$/, '') || getWorkerApiUrl().replace(/^http/, 'ws');
}

export interface WsTicketResult {
  ok: boolean;
  status: number;
  ticket?: string;
  error?: string;
}

export async function fetchWsTicket(
  apiUrl: string,
  authToken: string
): Promise<WsTicketResult> {
  try {
    const res = await fetch(`${apiUrl}/api/auth/ws-ticket`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json().then(localizeResult).catch(() => ({}))) as {
      ok?: boolean;
      ticket?: string;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok && data.ticket),
      status: res.status,
      ticket: data.ticket,
      error: data.error,
    };
  } catch {
    return { ok: false, status: 0, error: uiText("Sunucu bağlantı hatası.", "Connection failed.") };
  }
}

export async function fetchWsTicketWithRetry(opts: {
  apiUrl: string;
  getCurrentToken: () => string | undefined;
  getStoredToken?: () => string;
  fetchTicket?: (apiUrl: string, authToken: string) => Promise<WsTicketResult>;
}): Promise<WsTicketResult> {
  const fetcher = opts.fetchTicket ?? fetchWsTicket;
  const initialToken = opts.getCurrentToken()?.trim() || opts.getStoredToken?.().trim() || '';
  if (!initialToken) {
    return { ok: false, status: 0 };
  }

  const first = await fetcher(opts.apiUrl, initialToken);
  if (first.status !== 401) {
    return first;
  }

  const refToken = opts.getCurrentToken()?.trim() || '';
  const storedToken = opts.getStoredToken?.().trim() || '';
  const rotatedToken =
    refToken && refToken !== initialToken
      ? refToken
      : storedToken && storedToken !== initialToken
        ? storedToken
        : '';

  if (!rotatedToken) {
    return first;
  }

  return fetcher(opts.apiUrl, rotatedToken);
}

export function reconnectDelay(attempt: number): number {
  const safeAttempt = Math.max(1, attempt);
  return Math.min(1000 * 2 ** (safeAttempt - 1), 8000);
}

export function useChessRoom(
  roomCode: string,
  name: string,
  spectate: boolean,
  authToken?: string
) {
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [role, setRole] = useState<Role>('spectator');
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);
  const retryNowFnRef = useRef<(() => void) | null>(null);
  const welcomedRef = useRef(false);
  const roleRef = useRef<Role>('spectator');
  const lastAckedPlyRef = useRef<number>(-1);
  const authTokenRef = useRef(authToken);
  authTokenRef.current = authToken;
  const nameRef = useRef(name);
  nameRef.current = name;

  const send = useCallback((msg: ClientMessage): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const retryNow = useCallback(() => {
    retryNowFnRef.current?.();
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    let unmounted = false;
    let reconnectTimer: number | undefined;
    let pingTimer: number | undefined;
    const baseWs = getWorkerWsUrl();
    const baseApi = getWorkerApiUrl();

    welcomedRef.current = false;
    retryRef.current = 0;
    setFatalError(null);
    setError(null);

    const handleIncomingState = (nextState: RoomStatePayload, currentRole: Role, ws: WebSocket) => {
      setState(nextState);
      if (
        nextState.status === 'playing' &&
        currentRole !== 'spectator' &&
        nextState.turn === currentRole &&
        nextState.ply !== lastAckedPlyRef.current
      ) {
        lastAckedPlyRef.current = nextState.ply;
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'turn_ack', ply: nextState.ply } satisfies ClientMessage));
        }
      }
    };

    const verifyRoomExists = async (): Promise<boolean> => {
      try {
        const storageKey = `chess_token_${roomCode}`;
        const savedToken = localStorage.getItem(storageKey) || '';
        const query = spectate ? '?spectate=1' : '';
        const res = await fetch(`${baseApi}/api/rooms/${roomCode}/check${query}`, {
          headers: savedToken ? { 'X-Room-Token': savedToken } : undefined,
        });
        if (res.status === 404) {
          const data = (await res.json().then(localizeResult).catch(() => ({}))) as { error?: string };
          if (!unmounted) {
            setFatalError(data.error || uiText("Oda bulunamadı veya süresi doldu.", "Room not found or expired."));
          }
          return false;
        }
      } catch {
        // Ağ geçici olarak kopmuş olabilir, yeniden dene
      }
      return true;
    };

    const connect = async () => {
      const storageKey = `chess_token_${roomCode}`;
      const savedToken = localStorage.getItem(storageKey) || '';

      let wsTicket: string | undefined;
      const ticketRes = await fetchWsTicketWithRetry({
        apiUrl: baseApi,
        getCurrentToken: () => authTokenRef.current,
        getStoredToken: () => localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '',
      });
      if (unmounted) return;
      if (ticketRes.status === 403) {
        setFatalError(ticketRes.error || uiText("Hesabınız askıya alındı.", "Account suspended."));
        return;
      }
      if (ticketRes.ok && ticketRes.ticket) {
        wsTicket = ticketRes.ticket;
      }

      if (unmounted) return;
      const ws = new WebSocket(`${baseWs}/ws/${roomCode}`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted || wsRef.current !== ws) {
          ws.close();
          return;
        }
        clearInterval(pingTimer);
        retryRef.current = 0;
        setConnected(true);
        setReconnecting(false);
        setReconnectAttempt(0);
        setError(null);
        ws.send(
          JSON.stringify({
            type: 'auth',
            token: savedToken || undefined,
            ticket: wsTicket,
            name: nameRef.current,
            spectate,
          } satisfies ClientMessage)
        );
        ws.send(JSON.stringify({ type: 'ping', clientTs: Date.now() } satisfies ClientMessage));
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', clientTs: Date.now() } satisfies ClientMessage));
          }
        }, 15_000);
      };

      ws.onmessage = (e) => {
        if (unmounted || wsRef.current !== ws) return;
        let msg: ServerMessage;
        try {
          msg = JSON.parse(e.data) as ServerMessage;
        } catch {
          return;
        }
        if (msg.type === 'welcome') {
          welcomedRef.current = true;
          roleRef.current = msg.role;
          setRole(msg.role);
          if (msg.role !== 'spectator') localStorage.setItem(storageKey, msg.token);
          handleIncomingState(msg.state, msg.role, ws);
        } else if (msg.type === 'state') {
          handleIncomingState(msg.state, roleRef.current, ws);
        } else if (msg.type === 'chat') {
          setState((prev) => (prev ? { ...prev, chat: [...prev.chat, msg.message] } : prev));
        } else if (msg.type === 'pong') {
          setPingMs(Math.max(0, Date.now() - msg.clientTs));
        } else if (msg.type === 'error') {
          setError(serverMessage(msg.message));
        }
      };

      ws.onclose = async (ev) => {
        if (wsRef.current === ws) {
          clearInterval(pingTimer);
          setConnected(false);
        }
        if (unmounted || wsRef.current !== ws) return;

        if (ev.code === 4003) {
          setReconnecting(false);
          setFatalError(ev.reason === 'Kicked by admin'
            ? uiText("Yönetici oda bağlantınızı sonlandırdı.", "An admin disconnected you.")
            : uiText("Hesabınız askıya alındığı için odadan çıkarıldınız.", "You were removed because your account is suspended."));
          return;
        }

        if (!welcomedRef.current || retryRef.current >= 2) {
          const exists = await verifyRoomExists();
          if (!exists || unmounted || wsRef.current !== ws) return;
        }

        if (retryRef.current >= 8 && !welcomedRef.current) {
          setReconnecting(false);
          setFatalError(uiText("Odaya bağlanılamadı. Sunucu veya oda erişilemiyor.", "Could not connect to the room or server."));
          return;
        }

        const attempt = ++retryRef.current;
        if (welcomedRef.current) {
          setReconnecting(true);
          setReconnectAttempt(attempt);
        }
        const delay = reconnectDelay(attempt);
        reconnectTimer = window.setTimeout(() => {
          if (!unmounted && wsRef.current === ws) {
            void connect();
          }
        }, delay);
      };
    };

    const triggerImmediateReconnect = () => {
      if (unmounted) return;
      const ws = wsRef.current;
      if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
        return;
      }
      clearTimeout(reconnectTimer);
      retryRef.current = 0;
      if (welcomedRef.current) {
        setReconnecting(true);
        setReconnectAttempt(1);
      }
      void connect();
    };
    retryNowFnRef.current = triggerImmediateReconnect;
    window.addEventListener('online', triggerImmediateReconnect);

    void connect();
    return () => {
      unmounted = true;
      retryNowFnRef.current = null;
      window.removeEventListener('online', triggerImmediateReconnect);
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      const activeWs = wsRef.current;
      wsRef.current = null;
      activeWs?.close();
    };
  }, [roomCode, spectate]);

  return { state, role, connected, reconnecting, reconnectAttempt, error, fatalError, pingMs, send, clearError, retryNow };
}
