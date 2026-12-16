export interface Career {
  xp: number;
  coins: number;
  day: string;
  games: number;
  wins: number;
  season: string;
  points: number;
  owned: string[];
  frame: string;
}

export const missions = [
  { tr: 'Bir maç tamamla', en: 'Finish a game', metric: 'games', goal: 1, xp: 20 },
  { tr: 'Bir maç kazan', en: 'Win a game', metric: 'wins', goal: 1, xp: 30 },
  { tr: 'Üç maç tamamla', en: 'Finish three games', metric: 'games', goal: 3, xp: 50 },
] as const;

export function currentCareer(previous?: Career, now = Date.now()): Career {
  const day = new Date(now).toISOString().slice(0, 10);
  const season = day.slice(0, 7);
  return {
    day, season, xp: previous?.xp ?? 0, coins: previous?.coins ?? 0,
    games: previous?.day === day ? previous.games : 0,
    wins: previous?.day === day ? previous.wins : 0,
    points: previous?.season === season ? previous.points : 0,
    owned: previous?.owned ?? [], frame: previous?.frame ?? '',
  };
}

export function finishRated(previous: Career | undefined, result: 'win' | 'draw' | 'loss', now = Date.now()) {
  const next = currentCareer(previous, now);
  next.games++;
  if (result === 'win') next.wins++;
  for (const task of missions) {
    if (next[task.metric] !== task.goal || (task.metric === 'wins' && result !== 'win')) continue;
    next.xp += task.xp;
    next.coins += task.xp / 2;
  }
  next.points += result === 'win' ? 3 : result === 'draw' ? 1 : 0;
  return next;
}

export const leagues = [
  { min: 0, tr: 'Bronz', en: 'Bronze' }, { min: 10, tr: 'Gümüş', en: 'Silver' },
  { min: 25, tr: 'Altın', en: 'Gold' }, { min: 50, tr: 'Elmas', en: 'Diamond' },
  { min: 100, tr: 'Usta', en: 'Master' },
];
export const league = (points: number) => leagues.filter(item => item.min <= points).at(-1)!;
