import { Chess } from 'chess.js';
import { openingPath } from './openingPaths.ts';
import { normFen } from './pgnParser.ts';
import type { StoredGameRecord } from '../storage/idb.ts';

export interface OpeningReportRow {
  key: string;
  eco?: string;
  name: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  scorePct: number;
  avgOpeningAcc?: number;
  sampleLine: string;
}

export interface OpeningReportSummary {
  totalGames: number;
  rows: OpeningReportRow[];
  strongest: OpeningReportRow[];
  struggling: OpeningReportRow[];
}

function detectOpeningFromSampleLine(
  sampleLine: string,
  openingDict?: Record<string, { eco?: string; name: string }>
): { eco?: string; name: string } | null {
  if (!sampleLine || !openingDict) return null;
  const chess = new Chess();
  let last: { eco?: string; name: string } | null = null;
  for (const san of sampleLine.split(/\s+/).filter(Boolean)) {
    try {
      const m = chess.move(san);
      if (!m) break;
      const hit = openingDict[normFen(m.after)];
      if (hit?.name) last = hit;
    } catch {
      break;
    }
  }
  return last;
}

/**
 * Aggregates personal W/D/L, score percentage, and average opening accuracy
 * grouped by ECO / opening name from finished local games.
 */
export function computeOpeningReport(
  games: StoredGameRecord[],
  side: 'w' | 'b' | 'both' = 'both',
  openingDict?: Record<string, { eco?: string; name: string }>
): OpeningReportSummary {
  const map = new Map<
    string,
    {
      key: string;
      eco?: string;
      name: string;
      games: number;
      wins: number;
      draws: number;
      losses: number;
      accSum: number;
      accCount: number;
      sampleLine: string;
    }
  >();

  let totalGames = 0;
  for (const g of games) {
    if (g.result !== '1-0' && g.result !== '0-1' && g.result !== '1/2-1/2') continue;
    if (side !== 'both' && g.userColor !== side) continue;
    let rawName = (g.opening || g.analysisSummary?.openingName || '').trim();
    let eco = (g.eco || g.analysisSummary?.openingEco || '').trim() || undefined;
    let cachedLine: string | undefined;
    if (!rawName && openingDict) {
      cachedLine = openingPath(g).sampleLine;
      const hit = detectOpeningFromSampleLine(cachedLine, openingDict);
      if (hit) {
        rawName = hit.name;
        eco = eco || hit.eco;
      }
    }
    if (!rawName) continue;

    const cleanName = eco && rawName.startsWith(eco + ' ') ? rawName.slice(eco.length + 1).trim() : rawName;
    const key = eco ? `${eco}|${cleanName}` : cleanName;

    let row = map.get(key);
    if (!row) {
      row = {
        key,
        eco,
        name: cleanName,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        accSum: 0,
        accCount: 0,
        sampleLine: '',
      };
      map.set(key, row);
    }

    const perspective: 'w' | 'b' =
      g.userColor === 'w' || g.userColor === 'b'
        ? g.userColor
        : side === 'b'
          ? 'b'
          : 'w';

    row.games += 1;
    totalGames += 1;
    if (g.result === '1/2-1/2') row.draws += 1;
    else if ((g.result === '1-0' && perspective === 'w') || (g.result === '0-1' && perspective === 'b')) {
      row.wins += 1;
    } else {
      row.losses += 1;
    }

    const opAcc = g.analysisSummary?.phaseAccuracy?.opening?.[perspective];
    if (typeof opAcc === 'number') {
      row.accSum += opAcc;
      row.accCount += 1;
    }
    if (!row.sampleLine) {
      row.sampleLine = openingPath(g).sampleLine;
    }
  }

  const rows: OpeningReportRow[] = Array.from(map.values())
    .map((r) => ({
      key: r.key,
      eco: r.eco,
      name: r.name,
      games: r.games,
      wins: r.wins,
      draws: r.draws,
      losses: r.losses,
      scorePct: Math.round(((r.wins + r.draws * 0.5) / r.games) * 100),
      ...(r.accCount > 0 ? { avgOpeningAcc: Math.round(r.accSum / r.accCount) } : {}),
      sampleLine: r.sampleLine,
    }))
    .sort((a, b) => b.games - a.games || b.scorePct - a.scorePct);

  const qualifying = rows.filter((r) => r.games >= 2);
  const pool = qualifying.length >= 2 ? qualifying : rows;

  const strongest = [...pool]
    .sort((a, b) => b.scorePct - a.scorePct || b.games - a.games)
    .slice(0, 3);
  const struggling = [...pool]
    .filter((r) => r.scorePct < 55)
    .sort((a, b) => a.scorePct - b.scorePct || b.games - a.games)
    .slice(0, 3);

  return { totalGames, rows, strongest, struggling };
}
