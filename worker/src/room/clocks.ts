import type { Color } from '../../../shared/protocol';
import { MAX_LAG_COMP_MS, type StoredRoom } from './types.ts';

export function isCorrespondenceRoom(room: StoredRoom): boolean {
  return Boolean(room.timeControl.daysPerMove && room.timeControl.daysPerMove > 0);
}

// A simul host leaves each socket while visiting the other boards.
export function isSimulHost(room: StoredRoom, side: Color): boolean {
  return Boolean(room.simulId && room.hostColor === side);
}

export function computeLiveRemaining(
  room: StoredRoom,
  turn: Color,
  ply: number,
  now: number
): {
  remainingMs: number;
  serverElapsed: number;
  clockRunning: boolean;
} {
  const corr = isCorrespondenceRoom(room);
  const clockRunning = room.status === 'playing' && (corr ? ply >= 1 : ply >= 2 || isSimulHost(room, turn));

  if (!clockRunning) {
    return { remainingMs: room.clocks[turn], serverElapsed: 0, clockRunning: false };
  }

  const serverElapsed = Math.max(0, now - room.turnStartedAt);
  return {
    remainingMs: Math.max(0, room.turnStartClockMs - serverElapsed),
    serverElapsed,
    clockRunning: true,
  };
}

/**
 * Computes server-authoritative lag refund using only the room's measured EWMA
 * turn acknowledgment delay and per-player lag quota bucket.
 */
export function computeLagCompensation(opts: {
  playerLagMs: number | undefined;
  lagQuotaMs: number | undefined;
  turnAckedPly: number;
  currentPly: number;
  serverElapsed: number;
}): {
  effectiveElapsed: number;
  nextQuota: number;
  appliedRefund: number;
} {
  const estLag = Math.max(20, Math.min(MAX_LAG_COMP_MS, opts.playerLagMs ?? 80));
  const quota = opts.lagQuotaMs ?? 300;
  const maxPerMove = opts.turnAckedPly === opts.currentPly ? estLag : Math.min(estLag, 120);
  const replenished = Math.min(MAX_LAG_COMP_MS * 2, quota + Math.round(estLag * 0.75));
  const appliedRefund = Math.min(maxPerMove, replenished, opts.serverElapsed);
  const nextQuota = Math.max(0, replenished - appliedRefund);
  const effectiveElapsed = Math.max(0, opts.serverElapsed - appliedRefund);
  return { effectiveElapsed, nextQuota, appliedRefund };
}
