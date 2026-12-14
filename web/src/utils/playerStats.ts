import { Chess } from 'chess.js';
import type { CloudGameRecord } from '../../../shared/protocol';
import type { OpeningInfo } from '../hooks/useOpening';

export interface ColorBreakdown {
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
}

export interface OpeningStatRow {
  eco: string;
  name: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
}

export interface PlayerAnalytics {
  totalGames: number;
  white: ColorBreakdown;
  black: ColorBreakdown;
  avgAccuracy: number | null;
  openings: OpeningStatRow[];
}

function createBreakdown(): ColorBreakdown {
  return { games: 0, wins: 0, draws: 0, losses: 0, winRate: 0 };
}

function finalizeBreakdown(b: ColorBreakdown): ColorBreakdown {
  return {
    ...b,
    winRate: b.games > 0 ? Math.round((b.wins / b.games) * 100) : 0,
  };
}

function normFenLocal(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

function detectOpeningPure(pgn: string, dict: Record<string, OpeningInfo>): OpeningInfo | null {
  if (!pgn) return null;
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    return null;
  }
  const headers = chess.getHeaders();
  if (headers.FEN) {
    return dict[normFenLocal(headers.FEN)] ?? null;
  }
  const history = chess.history({ verbose: true });
  let matched: OpeningInfo | null = null;
  const limit = Math.min(history.length, 24);
  for (let i = 0; i < limit; i++) {
    const entry = dict[normFenLocal(history[i].after)];
    if (entry) matched = entry;
  }
  return matched;
}

function parseOpeningLabel(
  rawOpening: string | undefined,
  pgn: string,
  dict?: Record<string, OpeningInfo>
): OpeningInfo | null {
  const trimmed = rawOpening?.trim();
  if (trimmed) {
    const m = trimmed.match(/^([A-E]\d\d)\s+(.+)$/);
    if (m) return { eco: m[1], name: m[2].trim() };
    return { eco: '?', name: trimmed };
  }
  if (dict && pgn) {
    return detectOpeningPure(pgn, dict);
  }
  return null;
}

export function computePlayerAnalytics(
  target: string | { userId?: string; handle?: string },
  games: CloudGameRecord[],
  openingsDict?: Record<string, OpeningInfo>
): PlayerAnalytics {
  const targetUserId = typeof target === 'string' ? target : target.userId;
  const targetHandleLower =
    typeof target === 'string' ? undefined : target.handle?.trim().toLowerCase();

  const matchesPlayer = (player: CloudGameRecord['white']): boolean => {
    if (targetUserId && player.userId) return player.userId === targetUserId;
    if (targetHandleLower && player.handle) return player.handle.toLowerCase() === targetHandleLower;
    return false;
  };

  const white = createBreakdown();
  const black = createBreakdown();
  let accSum = 0;
  let accCount = 0;

  const openingMap = new Map<
    string,
    { eco: string; name: string; games: number; wins: number; draws: number; losses: number }
  >();

  for (const g of games) {
    const isWhite = matchesPlayer(g.white);
    const isBlack = !isWhite && matchesPlayer(g.black);
    if (!isWhite && !isBlack) continue;
    if (g.result === '*') continue;

    const side = isWhite ? white : black;
    side.games += 1;

    const outcome: 'w' | 'd' | 'l' =
      g.result === '1/2-1/2'
        ? 'd'
        : (isWhite && g.result === '1-0') || (isBlack && g.result === '0-1')
          ? 'w'
          : 'l';

    if (outcome === 'w') side.wins += 1;
    else if (outcome === 'd') side.draws += 1;
    else side.losses += 1;

    const acc = isWhite ? g.whiteAccuracy : g.blackAccuracy;
    if (typeof acc === 'number' && Number.isFinite(acc)) {
      accSum += acc;
      accCount += 1;
    }

    const op = parseOpeningLabel(g.opening, g.pgn, openingsDict);
    if (op) {
      const key = `${op.eco}|${op.name}`;
      let row = openingMap.get(key);
      if (!row) {
        row = { eco: op.eco, name: op.name, games: 0, wins: 0, draws: 0, losses: 0 };
        openingMap.set(key, row);
      }
      row.games += 1;
      if (outcome === 'w') row.wins += 1;
      else if (outcome === 'd') row.draws += 1;
      else row.losses += 1;
    }
  }

  const openings: OpeningStatRow[] = Array.from(openingMap.values())
    .map((r) => ({
      ...r,
      winRate: r.games > 0 ? Math.round((r.wins / r.games) * 100) : 0,
    }))
    .sort((a, b) => b.games - a.games || b.winRate - a.winRate)
    .slice(0, 8);

  return {
    totalGames: white.games + black.games,
    white: finalizeBreakdown(white),
    black: finalizeBreakdown(black),
    avgAccuracy: accCount > 0 ? Math.round(accSum / accCount) : null,
    openings,
  };
}
