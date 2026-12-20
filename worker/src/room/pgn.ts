import { Chess } from 'chess.js';
import type { Color } from '../../../shared/protocol';
import type { StoredRoom } from './types';

export function cleanHeaderValue(raw: string): string {
  return raw.replace(/["\r\n\x00-\x1F\x7F]/g, ' ').trim().slice(0, 64) || '?';
}

export function setPgnHeader(chess: Chess, key: string, value: string) {
  const c = chess as unknown as {
    setHeader?: (k: string, v: string) => void;
    header?: (k: string, v: string) => void;
  };
  if (typeof c.setHeader === 'function') c.setHeader(key, value);
  else if (typeof c.header === 'function') c.header(key, value);
}

export function createFreshChess(initialFen?: string): Chess {
  return initialFen ? new Chess(initialFen) : new Chess();
}

export function applyPgnHeaders(chess: Chess, room: StoredRoom, resultOverride?: string) {
  const d = new Date(room.createdAt || Date.now());
  const dateStr = `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
  const tcStr = `${Math.round(room.timeControl.initialMs / 1000)}+${Math.round(room.timeControl.incrementMs / 1000)}`;

  setPgnHeader(chess, 'Event', 'CloudChess Match');
  setPgnHeader(chess, 'Site', 'CloudChess');
  setPgnHeader(chess, 'Date', dateStr);
  setPgnHeader(
    chess,
    'White',
    cleanHeaderValue(room.tokens.w?.handle || room.tokens.w?.name || 'Beyaz')
  );
  setPgnHeader(
    chess,
    'Black',
    cleanHeaderValue(room.tokens.b?.handle || room.tokens.b?.name || 'Siyah')
  );
  setPgnHeader(chess, 'TimeControl', tcStr);
  setPgnHeader(chess, 'Result', resultOverride ?? room.result ?? '*');
  if (room.initialFen) {
    setPgnHeader(chess, 'SetUp', '1');
    setPgnHeader(chess, 'FEN', room.initialFen);
  }
}

export function hasMatingMaterial(chess: Chess, color: Color): boolean {
  let ownMinors = 0;
  let ownRooksOrQueensOrPawns = 0;
  let oppNonKing = 0;

  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      if (sq.color === color) {
        if (sq.type === 'p' || sq.type === 'r' || sq.type === 'q') {
          ownRooksOrQueensOrPawns++;
        } else {
          ownMinors++;
        }
      } else {
        oppNonKing++;
      }
    }
  }

  if (ownRooksOrQueensOrPawns > 0) return true;
  if (ownMinors >= 2) return true;
  if (ownMinors === 1 && oppNonKing > 0) return true;
  return false;
}
