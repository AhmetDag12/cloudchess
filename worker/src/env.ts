import type { ChessRoom } from './ChessRoom';
import type { LobbyHub } from './LobbyHub';

export interface Env {
  CHESS_ROOM: DurableObjectNamespace<ChessRoom>;
  LOBBY_HUB: DurableObjectNamespace<LobbyHub>;
  ALLOWED_ORIGINS?: string;
  ADMIN_ACCOUNT_CODES?: string;
}

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const DEFAULT_ADMIN_CODES = ['CC-HF9Z-3FVW'];

export function generateCode(len = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('');
}

export function getHubStub(env: Env) {
  const id = env.LOBBY_HUB.idFromName('global-hub-v1');
  return env.LOBBY_HUB.get(id);
}

export function normalizeAccountCode(raw: string): string {
  const alnum = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (alnum.length === 10 && alnum.startsWith('CC')) {
    return `CC-${alnum.slice(2, 6)}-${alnum.slice(6, 10)}`;
  }
  return raw.trim().toUpperCase();
}

export function isAdminAccountCode(code: string, env?: Env): boolean {
  const normalized = normalizeAccountCode(code);
  if (!normalized) return false;
  const extra = (env?.ADMIN_ACCOUNT_CODES || '')
    .split(',')
    .map((c) => normalizeAccountCode(c))
    .filter(Boolean);
  return DEFAULT_ADMIN_CODES.includes(normalized) || extra.includes(normalized);
}

export function sanitizeText(raw: string, maxLen: number): string {
  return raw
    .replace(/[\x00-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLen);
}
