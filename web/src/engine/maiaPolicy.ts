import { Chess } from 'chess.js';

// Keep probabilities relative to ALL legal moves, even when showing only five.
export function policyRows(fen: string, policy: [string, number][], played?: string, limit = 5) {
  const probabilities = new Map(policy);
  const moves = new Chess(fen).moves({ verbose: true });
  const rows = moves.map(m => {
    const probability = probabilities.get(m.lan) ?? 0;
    if (!Number.isFinite(probability) || probability < 0 || probability > 1) throw new Error('Invalid Maia probability');
    return { san: m.san, uci: m.lan, probability, played: m.san === played };
  }).sort((a, b) => b.probability - a.probability);
  if (Math.abs(rows.reduce((sum, row) => sum + row.probability, 0) - 1) > 0.001) throw new Error('Incomplete Maia policy');
  return rows.filter((row, i) => i < limit || row.played);
}
