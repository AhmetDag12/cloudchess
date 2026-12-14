import { Chess } from 'chess.js';

export interface MaiaBotTraits {
  temperature: number;
  topP: number;
  aggression: number;
  tradeBias: number;
  checkBias: number;
  solidity: number;
  winWeight: number;
}

export interface MaiaCandidate {
  uci: string;
  probability: number;
  winProbability: number;
}

export function sampleFromScores(
  items: Array<{ uci: string; score: number; prob: number; winProb: number }>,
  temperature: number,
  topP: number,
  rng: () => number = Math.random
): { uci: string; winProb: number } {
  if (items.length === 1 || temperature <= 0.1) {
    const best = [...items].sort((a, b) => b.score - a.score)[0];
    return { uci: best.uci, winProb: best.winProb };
  }

  const maxScore = Math.max(...items.map((x) => x.score));
  const exps = items.map((x) => Math.exp((x.score - maxScore) / temperature));
  const sum = exps.reduce((s, v) => s + v, 0);
  const probs = exps.map((e, i) => ({ item: items[i], p: e / Math.max(1e-9, sum) }));
  probs.sort((a, b) => b.p - a.p);

  const nucleus: typeof probs = [];
  let cum = 0;
  for (const entry of probs) {
    nucleus.push(entry);
    cum += entry.p;
    if (cum >= topP && nucleus.length >= 1) break;
  }

  const nucSum = nucleus.reduce((s, e) => s + e.p, 0);
  let r = rng() * nucSum;
  for (const entry of nucleus) {
    r -= entry.p;
    if (r <= 0) {
      return { uci: entry.item.uci, winProb: entry.item.winProb };
    }
  }
  return { uci: nucleus[0].item.uci, winProb: nucleus[0].item.winProb };
}

export function scoreAndSampleMaiaCandidates(opts: {
  fen: string;
  candidates?: MaiaCandidate[];
  bestMove?: string;
  winProbability: number;
  traits: MaiaBotTraits;
  rng?: () => number;
}): { uci: string; winProb?: number } | null {
  const { fen, candidates, bestMove, winProbability, traits, rng } = opts;
  if (!candidates || candidates.length === 0) {
    return bestMove ? { uci: bestMove, winProb: winProbability } : null;
  }

  const scored: Array<{ uci: string; score: number; prob: number; winProb: number }> = [];

  for (const c of candidates) {
    if (c.uci.length < 4) continue;
    try {
      const probe = new Chess(fen);
      const m = probe.move({
        from: c.uci.slice(0, 2),
        to: c.uci.slice(2, 4),
        ...(c.uci[4] ? { promotion: c.uci[4] } : {}),
      });

      let score = Math.log(Math.max(1e-5, c.probability));
      if (m.captured) {
        score += traits.aggression * 0.45;
        if (m.captured === 'q') score += traits.tradeBias * 0.6;
        else score += traits.tradeBias * 0.25;
      }
      if (probe.isCheck()) {
        score += traits.checkBias * 0.55;
      }
      if (m.san.startsWith('O-O')) {
        score += traits.solidity * 0.6;
      }
      score += (c.winProbability - 0.5) * traits.winWeight;

      scored.push({
        uci: c.uci,
        score,
        prob: c.probability,
        winProb: c.winProbability,
      });
    } catch {
      // geçersiz aday hamleyi atla
    }
  }

  if (scored.length === 0) {
    return bestMove ? { uci: bestMove, winProb: winProbability } : null;
  }

  return sampleFromScores(scored, traits.temperature, traits.topP, rng);
}
