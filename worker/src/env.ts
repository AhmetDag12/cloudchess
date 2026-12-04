import type { ChessRoom } from './ChessRoom';
import type { LobbyHub } from './LobbyHub';

export interface Env {
  CHESS_ROOM: DurableObjectNamespace<ChessRoom>;
  LOBBY_HUB: DurableObjectNamespace<LobbyHub>;
}

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCode(len = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('');
}

export function getHubStub(env: Env) {
  const id = env.LOBBY_HUB.idFromName('global-hub-v1');
  return env.LOBBY_HUB.get(id);
}
