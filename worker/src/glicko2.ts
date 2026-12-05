import type { UserRating } from '../../shared/protocol';

const SCALE = 173.7178;
const TAU = 0.5;
const EPSILON = 1e-6;

export const DEFAULT_RATING: UserRating = {
  rating: 1500,
  rd: 350,
  volatility: 0.06,
  ratedGames: 0,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function g(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
}

function E(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));
}

export function normalizeRating(r?: Partial<UserRating> | null): UserRating {
  if (!r || !Number.isFinite(r.rating)) return { ...DEFAULT_RATING };
  return {
    rating: Math.round(clamp(r.rating ?? 1500, 400, 3200)),
    rd: Number(clamp(Number.isFinite(r.rd) ? r.rd! : 350, 45, 350).toFixed(1)),
    volatility: Number.isFinite(r.volatility) ? clamp(r.volatility!, 0.01, 0.2) : 0.06,
    ratedGames: Math.max(0, Math.round(r.ratedGames ?? 0)),
  };
}

/**
 * Mark Glickman'ın resmi Glicko-2 tek-maç güncelleme algoritması.
 */
export function updateGlicko2(
  playerRaw: UserRating,
  opponentRaw: UserRating,
  score: 1 | 0.5 | 0
): { next: UserRating; delta: number } {
  const player = normalizeRating(playerRaw);
  const opponent = normalizeRating(opponentRaw);

  const mu = (player.rating - 1500) / SCALE;
  const phi = player.rd / SCALE;
  const sigma = player.volatility;

  const muJ = (opponent.rating - 1500) / SCALE;
  const phiJ = opponent.rd / SCALE;

  const gJ = g(phiJ);
  const eVal = E(mu, muJ, phiJ);
  const v = 1 / Math.max(1e-9, gJ * gJ * eVal * (1 - eVal));
  const delta = v * gJ * (score - eVal);

  const a = Math.log(sigma * sigma);
  const deltaSq = delta * delta;
  const phiSq = phi * phi;

  const f = (x: number): number => {
    const ex = Math.exp(x);
    const num = ex * (deltaSq - phiSq - v - ex);
    const den = 2 * (phiSq + v + ex) * (phiSq + v + ex);
    return num / den - (x - a) / (TAU * TAU);
  };

  let A = a;
  let B: number;
  if (deltaSq > phiSq + v) {
    B = Math.log(deltaSq - phiSq - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0 && k < 50) {
      k += 1;
    }
    B = a - k * TAU;
  }

  let fA = f(A);
  let fB = f(B);
  let iter = 0;
  while (Math.abs(B - A) > EPSILON && iter < 100) {
    iter += 1;
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }
    B = C;
    fB = fC;
  }

  const sigmaPrime = Math.exp(A / 2);
  const phiStar = Math.sqrt(phiSq + sigmaPrime * sigmaPrime);
  const phiNew = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muNew = mu + phiNew * phiNew * gJ * (score - eVal);

  const nextRating = Math.round(clamp(1500 + SCALE * muNew, 400, 3200));
  const nextRd = Number(clamp(SCALE * phiNew, 45, 350).toFixed(1));
  const nextVol = Number(clamp(sigmaPrime, 0.01, 0.2).toFixed(6));

  return {
    next: {
      rating: nextRating,
      rd: nextRd,
      volatility: nextVol,
      ratedGames: player.ratedGames + 1,
    },
    delta: nextRating - player.rating,
  };
}

export function matchGlicko2(
  white: UserRating,
  black: UserRating,
  result: '1-0' | '0-1' | '1/2-1/2'
): {
  whiteNext: UserRating;
  blackNext: UserRating;
  whiteDelta: number;
  blackDelta: number;
} {
  const wScore: 1 | 0.5 | 0 = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
  const bScore: 1 | 0.5 | 0 = result === '0-1' ? 1 : result === '1-0' ? 0 : 0.5;

  const wRes = updateGlicko2(white, black, wScore);
  const bRes = updateGlicko2(black, white, bScore);

  return {
    whiteNext: wRes.next,
    blackNext: bRes.next,
    whiteDelta: wRes.delta,
    blackDelta: bRes.delta,
  };
}
