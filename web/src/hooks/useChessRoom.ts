import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  Role,
  RoomStatePayload,
  ServerMessage,
} from '../../../shared/protocol';

function getWorkerWsUrl(): string {
  const explicitWs = (import.meta.env.VITE_WORKER_WS_URL || '').trim().replace(/\/+$/, '');
  if (explicitWs) return explicitWs;

  const api = (import.meta.env.VITE_WORKER_API_URL || '').trim().replace(/\/+$/, '');
  if (api) return api.replace(/^http/, 'ws');

  return 'ws://127.0.0.1:8787';
}

export function useChessRoom(
  roomCode: string,
  password: string,
  name: string,
  spectate: boolean
) {
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [role, setRole] = useState<Role>('spectator');
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);

  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  useEffect(() => {
    if (!roomCode) return;
    let unmounted = false;
    let timer: number | undefined;
    const baseWs = getWorkerWsUrl();

    const connect = () => {
      const storageKey = `chess_token_${roomCode}`;
      const savedToken = localStorage.getItem(storageKey) || '';

      const params = new URLSearchParams({ name });
      if (password) params.set('password', password);
      if (savedToken) params.set('token', savedToken);
      if (spectate) params.set('spectate', '1');

      const ws = new WebSocket(`${baseWs}/ws/${roomCode}?${params.toString()}`);
      wsRef.current = ws;

      ws.onopen = () => {
        retryRef.current = 0;
        setConnected(true);
        setError(null);
      };

      ws.onmessage = (e) => {
        const msg: ServerMessage = JSON.parse(e.data);
        if (msg.type === 'welcome') {
          setRole(msg.role);
          setState(msg.state);
          if (msg.role !== 'spectator') localStorage.setItem(storageKey, msg.token);
        } else if (msg.type === 'state') {
          setState(msg.state);
        } else if (msg.type === 'chat') {
          setState((prev) => (prev ? { ...prev, chat: [...prev.chat, msg.message] } : prev));
        } else if (msg.type === 'error') {
          setError(msg.message);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!unmounted) {
          const delay = Math.min(1000 * 2 ** retryRef.current++, 8000);
          timer = window.setTimeout(connect, delay);
        }
      };
    };

    connect();
    return () => {
      unmounted = true;
      clearTimeout(timer);
      wsRef.current?.close();
    };
  }, [roomCode, password, name, spectate]);

  return { state, role, connected, error, send };
}
