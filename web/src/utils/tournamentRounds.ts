export type TournamentStatus = 'upcoming' | 'running' | 'finished' | 'cancelled';
export type TournamentFormat = 'arena' | 'swiss' | 'team_battle';
export type TournamentListFilter = 'active' | 'past';

export function collectRounds(
  activeGames: ReadonlyArray<{ round?: number }>,
  recentGames: ReadonlyArray<{ round?: number }>
): number[] {
  const rounds = new Set<number>();
  for (const g of activeGames) {
    if (typeof g.round === 'number') rounds.add(g.round);
  }
  for (const g of recentGames) {
    if (typeof g.round === 'number') rounds.add(g.round);
  }
  return [...rounds].sort((a, b) => a - b);
}

export function filterByRound<T extends { round?: number }>(
  games: T[],
  format: TournamentFormat | undefined,
  roundFilter: number | 'all'
): T[] {
  if (format !== 'swiss' || roundFilter === 'all') return games;
  return games.filter((g) => g.round === roundFilter);
}

export function filterTournamentList<T extends { status: TournamentStatus }>(
  list: T[],
  filter: TournamentListFilter
): T[] {
  return list.filter((t) =>
    filter === 'active'
      ? t.status === 'upcoming' || t.status === 'running'
      : t.status === 'finished' || t.status === 'cancelled'
  );
}

export function shouldAlertPairing(
  prevRoom: string | undefined,
  nextRoom: string | undefined,
  status: TournamentStatus | undefined
): boolean {
  return Boolean(status === 'running' && nextRoom && nextRoom !== prevRoom);
}
