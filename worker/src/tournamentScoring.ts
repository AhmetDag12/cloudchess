import type {
  TerminationReason,
  TournamentPlayer,
  TournamentTeamStanding,
} from '../../shared/protocol.ts';

/**
 * Counts plies in a PGN movetext string so Berserk bonus guards can reject quick resigns/aborts.
 */
export function countPgnPlies(pgn: string): number {
  const body = (pgn || '')
    .replace(/\[[^\]]*\]\s*/g, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\([^)]*\)/g, ' ');
  const tokens = body
    .split(/\s+/)
    .filter((tok) => tok && !/^\d+\.+$/.test(tok) && tok !== '1-0' && tok !== '0-1' && tok !== '1/2-1/2' && tok !== '*');
  return tokens.length;
}

/**
 * Computes Arena / Team Battle scoring points, streak progression, and Berserk bonus (+1 on win if ply >= 4 or checkmate).
 */
export function computeArenaPoints(opts: {
  result: '1-0' | '0-1' | '1/2-1/2';
  side: 'w' | 'b';
  streak: number;
  berserk: boolean;
  plyCount: number;
  termination?: TerminationReason;
}): { points: number; nextStreak: number; berserkBonus: boolean } {
  const won =
    (opts.side === 'w' && opts.result === '1-0') ||
    (opts.side === 'b' && opts.result === '0-1');
  if (won) {
    const base = opts.streak >= 2 ? 4 : 2;
    const berserkBonus = Boolean(
      opts.berserk && (opts.plyCount >= 4 || opts.termination === 'checkmate')
    );
    return {
      points: base + (berserkBonus ? 1 : 0),
      nextStreak: opts.streak + 1,
      berserkBonus,
    };
  }
  if (opts.result === '1/2-1/2') {
    return { points: 1, nextStreak: 0, berserkBonus: false };
  }
  return { points: 0, nextStreak: 0, berserkBonus: false };
}

/**
 * Aggregates top-N leader scores per club for Club Team Battle standings.
 */
export function computeTeamStandings(
  players: TournamentPlayer[],
  clubMeta: Map<string, { name: string; tag: string }>,
  leadersCount = 4
): TournamentTeamStanding[] {
  const n = Math.max(1, Math.min(10, Math.round(leadersCount || 4)));
  const grouped = new Map<string, TournamentPlayer[]>();

  for (const p of players) {
    if (!p.clubId) continue;
    const list = grouped.get(p.clubId);
    if (list) list.push(p);
    else grouped.set(p.clubId, [p]);
  }

  const standings: TournamentTeamStanding[] = [];
  for (const [clubId, meta] of clubMeta.entries()) {
    const roster = (grouped.get(clubId) ?? [])
      .slice()
      .sort((a, b) => b.score - a.score || b.wins - a.wins || b.rating - a.rating);
    const leaders = roster.slice(0, n).map((p) => ({ handle: p.handle, score: p.score }));
    const score = leaders.reduce((sum, l) => sum + l.score, 0);
    standings.push({
      clubId,
      clubName: meta.name,
      clubTag: meta.tag,
      score,
      playerCount: roster.length,
      leaders,
    });
  }

  return standings.sort(
    (a, b) => b.score - a.score || b.playerCount - a.playerCount || a.clubName.localeCompare(b.clubName)
  );
}
