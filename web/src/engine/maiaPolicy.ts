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

type PolicyRow = ReturnType<typeof policyRows>[number];

// Keep the most likely human move, the engine choice and the played move distinct.
export function comparisonMoves(rows: PolicyRow[], engine?: string, preview?: string) {
  const candidates = [rows[0], rows.find(r=>r.uci===engine), rows.find(r=>r.played),
    rows.find(r=>r.uci===preview)];
  const unique = [...new Set(candidates.filter((r): r is PolicyRow => !!r))];
  if (unique.length===1 && rows[1]) unique.push(rows[1]);
  return unique;
}

export function maiaPosition(fen:string, history:string[], moves:string[], white:number, black:number) {
  const board = new Chess(fen);
  const prior = history.slice(-7);
  const line = [];
  for (const uci of moves) {
    if (board.isGameOver()) throw new Error('Game over');
    const move = board.move(uci);
    if (move.lan !== uci) throw new Error('Expected UCI move');
    prior.push(move.before);
    line.push(move);
  }
  const self = board.turn()==='w' ? white : black;
  const opponent = board.turn()==='w' ? black : white;
  return {fen:board.fen(), history:prior.slice(-7), line, self, opponent,
    end:board.isCheckmate() ? 'mate' : board.isDraw() ? 'draw' : null};
}
