import type { TournamentPairing, TournamentPlayer } from '../../shared/protocol';

/**
 * Her oyuncunun karşılaştığı rakiplerin güncel turnuva puanlarını toplayarak Buchholz eşitlik bozmasını hesaplar.
 */
export function computeBuchholz(
  players: Record<string, TournamentPlayer>,
  pairings: TournamentPairing[]
): Record<string, number> {
  const sum: Record<string, number> = {};
  for (const uid of Object.keys(players)) sum[uid] = 0;

  for (const p of pairings) {
    if (p.status !== 'finished' || !p.result || p.result === '*') continue;
    const wp = players[p.whiteUserId];
    const bp = players[p.blackUserId];
    if (wp && bp) {
      sum[wp.userId] = (sum[wp.userId] ?? 0) + bp.score;
      sum[bp.userId] = (sum[bp.userId] ?? 0) + wp.score;
    }
  }
  return sum;
}

function colorBalance(userId: string, pairings: TournamentPairing[]): number {
  let balance = 0;
  for (const p of pairings) {
    if (p.whiteUserId === userId) balance += 1;
    else if (p.blackUserId === userId) balance -= 1;
  }
  return balance;
}

function havePlayed(u1: string, u2: string, pairings: TournamentPairing[]): boolean {
  return pairings.some(
    (p) =>
      (p.whiteUserId === u1 && p.blackUserId === u2) ||
      (p.whiteUserId === u2 && p.blackUserId === u1)
  );
}

/**
 * Deterministik Swiss tur eşleştiricisi:
 * - Çekilmemiş oyuncuları (puan, buchholz, rating, joinedAt) sırasıyla dizer.
 * - Tek sayıda oyuncuda daha önce bye almamış en alt sıradaki oyuncuya bye verir.
 * - Önceden karşılaşmamış rakipleri ve dengeli renk dağılımını tercih eder.
 */
export function generateSwissRound(opts: {
  players: TournamentPlayer[];
  existingPairings: TournamentPairing[];
  round: number;
}): {
  pairs: Array<{ white: TournamentPlayer; black: TournamentPlayer }>;
  byePlayer?: TournamentPlayer;
} {
  const active = opts.players
    .filter((p) => !p.withdrawn)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.buchholz ?? 0) - (a.buchholz ?? 0) ||
        b.rating - a.rating ||
        a.joinedAt - b.joinedAt
    );

  if (active.length < 2) {
    return { pairs: [], byePlayer: active.length === 1 ? active[0] : undefined };
  }

  let pool = [...active];
  let byePlayer: TournamentPlayer | undefined;

  if (pool.length % 2 === 1) {
    // Sondan başlayarak henüz bye almamış ilk oyuncuyu seç
    let byeIdx = pool.length - 1;
    for (let i = pool.length - 1; i >= 0; i--) {
      if ((pool[i].byes ?? 0) === 0) {
        byeIdx = i;
        break;
      }
    }
    byePlayer = pool[byeIdx];
    pool.splice(byeIdx, 1);
  }

  const paired = new Set<string>();
  const pairs: Array<{ white: TournamentPlayer; black: TournamentPlayer }> = [];

  for (let i = 0; i < pool.length; i++) {
    const p1 = pool[i];
    if (paired.has(p1.userId)) continue;

    let oppIdx = -1;
    for (let j = i + 1; j < pool.length; j++) {
      const cand = pool[j];
      if (paired.has(cand.userId)) continue;
      if (!havePlayed(p1.userId, cand.userId, opts.existingPairings)) {
        oppIdx = j;
        break;
      }
      if (oppIdx < 0) oppIdx = j;
    }
    if (oppIdx < 0) continue;

    const p2 = pool[oppIdx];
    paired.add(p1.userId);
    paired.add(p2.userId);

    const b1 = colorBalance(p1.userId, opts.existingPairings);
    const b2 = colorBalance(p2.userId, opts.existingPairings);
    const p1White = b1 === b2 ? opts.round % 2 === 1 : b1 < b2;

    pairs.push(p1White ? { white: p1, black: p2 } : { white: p2, black: p1 });
  }

  return { pairs, byePlayer };
}
