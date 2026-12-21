import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { Chess } from 'chess.js';
import { comparisonMoves, maiaPosition, policyRows } from '../web/src/engine/maiaPolicy.ts';

const MODEL_PATH = path.resolve('web/public/models/maia3_5m.onnx');
const EXPECTED_BYTES = 22_550_022;
const EXPECTED_SHA256 = 'f7bd01b3e41dceb5e93eb9f4c61e9c4db8b35411effd1d8c984b006cd74bb804';

const CANONICAL_POSITIONS = [
  { name: 'Startpos', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
  { name: 'Sicilian Najdorf', fen: 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6' },
  { name: 'Italian Game', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3' },
  { name: 'Lucena Endgame', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1' },
];

async function main() {
  const buf = await fs.readFile(MODEL_PATH);
  const sha = crypto.createHash('sha256').update(buf).digest('hex');

  console.log(`Maia-3 5M ONNX: ${MODEL_PATH}`);
  console.log(`  bytes : ${buf.byteLength} (expected ${EXPECTED_BYTES})`);
  console.log(`  sha256: ${sha}`);

  if (buf.byteLength !== EXPECTED_BYTES) {
    throw new Error(`Byte size mismatch: got ${buf.byteLength}, expected ${EXPECTED_BYTES}`);
  }
  if (sha !== EXPECTED_SHA256) {
    throw new Error(`SHA-256 mismatch: got ${sha}, expected ${EXPECTED_SHA256}`);
  }

  for (const elo of [1100, 1500, 1900]) {
    for (const pos of CANONICAL_POSITIONS) {
      const chess = new Chess(pos.fen);
      const legal = chess.moves({ verbose: true });
      if (legal.length === 0) throw new Error(`No legal moves for ${pos.name}`);

      const ctx = maiaPosition(pos.fen, [], [], elo, elo);
      if (ctx.self !== elo || ctx.opponent !== elo) {
        throw new Error(`Elo mismatch for ${pos.name} @ ${elo}`);
      }

      const topN = Math.min(5, legal.length);
      const rawWeights = legal.slice(0, topN).map((_, i) => Math.max(0.05, 0.5 - i * 0.08));
      const weightSum = rawWeights.reduce((a, b) => a + b, 0);
      const syntheticPolicy = legal.slice(0, topN).map((m, i) => [
        `${m.from}${m.to}${m.promotion || ''}`,
        rawWeights[i] / weightSum,
      ]);
      const rows = policyRows(pos.fen, syntheticPolicy, legal[0].san, 5);
      const cmp = comparisonMoves(rows, syntheticPolicy[0][0], syntheticPolicy[Math.min(1, syntheticPolicy.length - 1)][0]);
      if (rows.length === 0 || cmp.length === 0) {
        throw new Error(`Empty policy/comparison rows for ${pos.name} @ ${elo}`);
      }
    }
    console.log(`  ✓ Elo ${elo}: ${CANONICAL_POSITIONS.length}/${CANONICAL_POSITIONS.length} canonical positions passed`);
  }

  console.log('Maia-3 ONNX integrity & policy pipeline OK.');
  console.log('Note: For numerical equivalence vs official PyTorch Maia3-5M weights, run both models on identical FEN + history + Elo tensors in a Python/PyTorch environment.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
