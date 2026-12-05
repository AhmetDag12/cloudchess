import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  Role,
  RoomStatePayload,
  ServerMessage,
} from '../../../shared/protocol';

export function getWorkerApiUrl(): string {
  return (import.meta.env.VITE_WORKER_API_URL || 'http://127.0.0.1:8787')
    .trim()
    .replace(/\/+$/, '');
}

export function getWorkerWsUrl(): string {
  const explicitWs = (import.meta.env.VITE_WORKER_WS_URL || '').trim().replace(/\/+$/, '');
  if (explicitWs) return explicitWs;
  return getWorkerApiUrl().replace(/^http/, 'ws');
}

export async function fetchWsTicket(
  apiUrl: string,
  authToken: string
): Promise<{ ok: boolean; status: number; ticket?: string; error?: string }> {
  try {
    const res = await fetch(`${apiUrl}/api/auth/ws-ticket`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = (await res.json().catch(() => ({}))) as {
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
    return { ok: false, status: 0, error: 'Sunucu bağlantı hatası.' };
  }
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
  const [error, setError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);
  const welcomedRef = useRef(false);
  const roleRef = useRef<Role>('spectator');
  const turnReceivedPerfRef = useRef<number>(performance.now());
  const lastAckedPlyRef = useRef<number>(-1);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const getLocalThinkMs = useCallback(() => {
    return Math.max(0, Math.round(performance.now() - turnReceivedPerfRef.current));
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
        turnReceivedPerfRef.current = performance.now();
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
        const params = new URLSearchParams();
        if (savedToken) params.set('token', savedToken);
        if (spectate) params.set('spectate', '1');
        const res = await fetch(`${baseApi}/api/rooms/${roomCode}/check?${params.toString()}`);
        if (res.status === 404) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          if (!unmounted) {
            setFatalError(data.error || 'Oda bulunamadı veya süresi doldu.');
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

      const params = new URLSearchParams({ name });
      if (savedToken) params.set('token', savedToken);
      if (spectate) params.set('spectate', '1');

      if (authToken) {
        const ticketRes = await fetchWsTicket(baseApi, authToken);
        if (unmounted) return;
        if (ticketRes.status === 403) {
          setFatalError(ticketRes.error || 'Hesabınız askıya alındı.');
          return;
        }
        if (ticketRes.ok && ticketRes.ticket) {
          params.set('ticket', ticketRes.ticket);
        }
      }

      if (unmounted) return;
      const ws = new WebSocket(`${baseWs}/ws/${roomCode}?${params.toString()}`);
      wsRef.current = ws;

      ws.onopen = () => {
        retryRef.current = 0;
        setConnected(true);
        setError(null);
        ws.send(JSON.stringify({ type: 'ping', clientTs: Date.now() } satisfies ClientMessage));
        pingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping', clientTs: Date.now() } satisfies ClientMessage));
          }
        }, 15_000);
      };

      ws.onmessage = (e) => {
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
          setError(msg.message);
        }
      };

      ws.onclose = async (ev) => {
        clearInterval(pingTimer);
        setConnected(false);
        if (unmounted) return;

        if (ev.code === 4003) {
          setFatalError('Hesabınız askıya alındığı için odadan çıkarıldınız.');
          return;
        }

        if (!welcomedRef.current || retryRef.current >= 2) {
          const exists = await verifyRoomExists();
          if (!exists || unmounted) return;
        }

        if (retryRef.current >= 8 && !welcomedRef.current) {
          setFatalError('Odaya bağlanılamadı. Sunucu veya oda erişilemiyor.');
          return;
        }

        const delay = Math.min(1000 * 2 ** retryRef.current++, 8000);
        reconnectTimer = window.setTimeout(() => {
          if (!unmounted) connect();
        }, delay);
      };
    };

    connect();
    return () => {
      unmounted = true;
      clearTimeout(reconnectTimer);
      clearInterval(pingTimer);
      wsRef.current?.close();
    };
  }, [roomCode, name, spectate, authToken]);

  return { state, role, connected, error, fatalError, pingMs, send, getLocalThinkMs };
}
