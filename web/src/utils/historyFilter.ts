import type { MoveClass } from '../engine/analyzer';
import type { GameSource, StoredGameRecord } from '../storage/idb.ts';

export type HistoryResultFilter = 'all' | '1-0' | '0-1' | '1/2-1/2';
export type HistoryAnalysisFilter = 'all' | 'analyzed' | 'unanalyzed' | 'brilliant';

export interface HistoryFilterState {
  query: string;
  from?: string;
  to?: string;
  source: 'all' | GameSource;
  result: HistoryResultFilter;
  analysis: HistoryAnalysisFilter;
}

export const DEFAULT_HISTORY_FILTER: HistoryFilterState = {
  query: '',
  source: 'all',
  result: 'all',
  analysis: 'all',
};

export function hasActiveHistoryFilter(filter: HistoryFilterState): boolean {
  return (
    Boolean(filter.from || filter.to) ||
    filter.query.trim().length > 0 ||
    filter.source !== 'all' ||
    filter.result !== 'all' ||
    filter.analysis !== 'all'
  );
}

export function hasGameAnalysis(g: StoredGameRecord): boolean {
  return g.whiteAccuracy !== undefined || g.analysisSummary !== undefined;
}

export function getGameClassCount(g: StoredGameRecord, cls: MoveClass): number {
  const counts = g.analysisSummary?.classCounts;
  if (!counts) return 0;
  return (counts.w?.[cls] ?? 0) + (counts.b?.[cls] ?? 0);
}

export function filterHistoryGames(
  games: StoredGameRecord[],
  filter: HistoryFilterState
): StoredGameRecord[] {
  const q = filter.query.trim().toLowerCase();
  // Date inputs describe local calendar days. Advance the upper bound by
  // one calendar day so the entire last day is included even across DST.
  const start = filter.from ? new Date(filter.from + 'T00:00:00').getTime() : -Infinity;
  const end = filter.to ? new Date(filter.to + 'T00:00:00') : null;
  const until = end ? end.setDate(end.getDate() + 1) : Infinity;
  return games.filter((g) => {
    if (filter.from || filter.to) {
      const when = Date.parse(g.date);
      if (!(when >= start && when < until)) return false;
    }
    if (filter.source !== 'all' && g.source !== filter.source) return false;
    if (filter.result !== 'all' && g.result !== filter.result) return false;
    if (filter.analysis === 'analyzed' && !hasGameAnalysis(g)) return false;
    if (filter.analysis === 'unanalyzed' && hasGameAnalysis(g)) return false;
    if (filter.analysis === 'brilliant' && getGameClassCount(g, 'Brilliant') === 0) return false;

    if (q) {
      const hay = [
        g.whiteName,
        g.blackName,
        g.opening,
        g.eco,
        g.roomCode,
        g.analysisSummary?.openingEco,
        g.analysisSummary?.openingName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface HistoryCountsSummary {
  total: number;
  analyzed: number;
  brilliantGames: number;
  bySource: Partial<Record<GameSource, number>>;
}

export function summarizeHistoryCounts(games: StoredGameRecord[]): HistoryCountsSummary {
  const bySource: Partial<Record<GameSource, number>> = {};
  let analyzed = 0;
  let brilliantGames = 0;

  for (const g of games) {
    bySource[g.source] = (bySource[g.source] ?? 0) + 1;
    if (hasGameAnalysis(g)) analyzed += 1;
    if (getGameClassCount(g, 'Brilliant') > 0) brilliantGames += 1;
  }

  return {
    total: games.length,
    analyzed,
    brilliantGames,
    bySource,
  };
}

function escapeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/"/g, "'").trim();
}

function formatSingleGamePgn(g: StoredGameRecord): string {
  const trimmed = (g.pgn || '').trim();
  if (trimmed.startsWith('[')) return trimmed;

  const d = new Date(g.date);
  const dateHeader = Number.isNaN(d.getTime())
    ? '????.??.??'
    : `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;

  const headers: string[] = [
    '[Event "CloudChess Game"]',
    '[Site "https://cloudchess.online"]',
    `[Date "${dateHeader}"]`,
    `[White "${escapeHeader(g.whiteName || 'White')}"]`,
    `[Black "${escapeHeader(g.blackName || 'Black')}"]`,
    `[Result "${escapeHeader(g.result || '*')}"]`,
  ];
  if (g.eco) headers.push(`[ECO "${escapeHeader(g.eco)}"]`);
  if (g.opening) headers.push(`[Opening "${escapeHeader(g.opening)}"]`);
  if (g.initialFen) {
    headers.push('[SetUp "1"]');
    headers.push(`[FEN "${escapeHeader(g.initialFen)}"]`);
  }

  const body = trimmed || g.result || '*';
  return `${headers.join('\n')}\n\n${body}`;
}

export function exportGamesToPgn(games: StoredGameRecord[]): string {
  return games.map(formatSingleGamePgn).filter(Boolean).join('\n\n');
}
