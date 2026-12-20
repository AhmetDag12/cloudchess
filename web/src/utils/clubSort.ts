export type ClubTournamentStatusKey = 'running' | 'upcoming' | 'cancelled' | 'finished';

export interface ClubMemberSortable {
  online?: boolean;
  rating: number;
}

export function sortClubMembers<T extends ClubMemberSortable>(members: ReadonlyArray<T>): T[] {
  return [...members].sort((a, b) => {
    if (Boolean(a.online) !== Boolean(b.online)) return a.online ? -1 : 1;
    return b.rating - a.rating;
  });
}

export function countOnlineMembers(members: ReadonlyArray<{ online?: boolean }>): number {
  let count = 0;
  for (const m of members) {
    if (m.online) count++;
  }
  return count;
}

export function clubTournamentStatusKey(status: string): ClubTournamentStatusKey {
  if (status === 'running') return 'running';
  if (status === 'upcoming') return 'upcoming';
  if (status === 'cancelled') return 'cancelled';
  return 'finished';
}
