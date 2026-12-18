import { positions } from './techniquePositions.ts';
// Lichess Syzygy tablebase /standard. Each key is a validated starting FEN.
// hold includes every move preserving the lesson goal, from the mover's perspective.
export const endgameRoots: Record<string, {best: string; hold: string[]}> = {
  '8/8/8/4k3/8/8/3Q4/4K3 w - - 0 1': {'best': 'd2d7', 'hold': ['d2d7', 'd2d8', 'e1e2', 'e1f2', 'd2c1', 'd2d1', 'd2c2', 'd2e2', 'd2f2', 'd2c3', 'd2d3', 'd2e3', 'd2b4', 'd2a5', 'd2g5', 'd2h6', 'e1d1', 'e1f1', 'd2a2', 'd2b2', 'd2g2', 'd2h2']},
  '8/8/8/3k4/8/8/8/R3K3 w - - 0 1': {'best': 'a1a5', 'hold': ['a1a5', 'e1e2', 'a1d1', 'a1a2', 'a1a3', 'a1a4', 'a1a6', 'a1a7', 'a1a8', 'e1d1', 'e1f1', 'e1d2', 'e1f2', 'a1b1', 'a1c1']},
  '8/8/4k3/8/8/8/R7/1R2K3 w - - 0 1': {'best': 'b1b6', 'hold': ['b1b6', 'b1b5', 'a2a5', 'a2a6', 'b1d1', 'a2d2', 'a2g2', 'e1d2', 'e1e2', 'e1f2', 'b1b4', 'a2a4', 'b1b7', 'a2a7', 'b1c1', 'b1b2', 'b1b3', 'b1b8', 'a2a1', 'a2b2', 'a2c2', 'a2e2', 'a2f2', 'a2h2', 'a2a3', 'a2a8', 'e1d1', 'e1f1', 'b1a1']},
  '8/8/8/3k4/8/8/3BB3/4K3 w - - 0 1': {'best': 'd2c1', 'hold': ['d2c1', 'd2c3', 'd2e3', 'e2d1', 'e2f1', 'e2f3', 'e1f2', 'd2b4', 'd2f4', 'd2a5', 'd2g5', 'd2h6', 'e2d3', 'e2g4', 'e2b5', 'e2h5', 'e2a6', 'e1d1', 'e1f1']},
  '8/4k3/8/8/3PK3/8/8/8 w - - 0 1': {'best': 'e4e5', 'hold': ['e4e5']},
  '4k3/8/4K3/8/4P3/8/8/8 w - - 0 1': {'best': 'e4e5', 'hold': ['e4e5', 'e6d6', 'e6f6']},
  '8/8/8/P7/8/6k1/8/4K3 w - - 0 1': {'best': 'a5a6', 'hold': ['a5a6', 'e1d2', 'e1e2', 'e1d1', 'e1f1']},
  '8/4k3/4p3/4P3/3K4/8/8/8 w - - 0 1': {'best': 'd4c5', 'hold': ['d4c5', 'd4c4']},
  '4K3/4P1k1/8/8/8/8/r7/3R4 w - - 0 1': {'best': 'd1g1', 'hold': ['d1g1', 'd1e1', 'd1c1', 'e8d7', 'd1d3', 'd1d4', 'd1d5', 'e8d8', 'd1d8', 'd1d6', 'd1d7']},
  '4k3/R7/8/4P3/4K3/8/8/1r6 b - - 0 1': {'best': 'b1b6', 'hold': ['b1c1', 'b1d1', 'b1e1', 'b1f1', 'b1g1', 'b1h1', 'b1b2', 'b1b3', 'b1b4', 'b1b5', 'b1b6', 'b1b8', 'e8d8', 'e8f8']},
  '7k/8/4K3/4P3/8/8/8/5R1r w - - 0 1': {'best': 'f1h1', 'hold': ['f1h1', 'f1f2', 'f1f3', 'f1f4', 'f1f5']},
  '1r6/8/1P2k3/2K5/8/8/8/1R6 w - - 0 1': {'best': 'b6b7', 'hold': ['b6b7', 'c5c6', 'b1a1', 'c5b5', 'b1d1', 'b1e1', 'b1b2', 'b1b3', 'b1b4', 'c5c4', 'b1h1', 'b1g1', 'b1f1', 'b1b5']},
  '8/8/8/8/4Q3/6K1/4p3/3k4 w - - 0 1': {'best': 'e4d3', 'hold': ['g3f2', 'e4d3', 'e4d4', 'e4d5', 'e4b1', 'e4a4', 'e4g4', 'e4f3']},
  '8/4k3/4b3/2P5/3K1B2/8/8/8 b - - 0 1': {'best': 'e6a2', 'hold': ['e6a2', 'e6b3', 'e6h3', 'e6g4', 'e6f5', 'e6d7', 'e6f7', 'e6c8', 'e6g8', 'e7f6', 'e7d7', 'e7f7', 'e7d8', 'e7e8', 'e7f8']},
  '8/6k1/8/1P6/8/2N4n/4K3/8 w - - 0 1': {'best': 'b5b6', 'hold': ['b5b6', 'e2e3', 'e2f1', 'e2d2', 'e2d3', 'e2f3', 'c3d5', 'c3a4']},
  '8/5k2/4p3/4b3/1P2P3/2B2K2/8/8 w - - 0 1': {'best': 'c3e5', 'hold': ['c3e5']},
  '8/8/8/8/8/6k1/r7/7K b - - 0 1': {'best': 'a2a1', 'hold': ['a2a1', 'a2b2', 'a2c2', 'a2d2', 'a2e2', 'a2a3', 'a2a4', 'a2a5', 'a2a6', 'a2a7', 'a2a8', 'a2f2', 'a2h2', 'g3f2', 'g3f3', 'g3f4', 'g3g4', 'g3h3', 'g3h4']},
  '8/8/8/8/8/6k1/5q2/7K b - - 0 1': {'best': 'f2e1', 'hold': ['f2e1', 'f2f1', 'f2g2', 'f2h2', 'f2a2', 'f2b2', 'f2c2', 'f2d2', 'f2e2', 'f2f3', 'f2f4', 'f2f5', 'f2f6', 'f2f7', 'f2f8']},
  '8/8/8/8/8/1p2k3/8/4K3 b - - 0 1': {'best': 'b3b2', 'hold': ['b3b2', 'e3d3', 'e3d4', 'e3e4']},
  '7k/8/5K2/7P/8/8/8/8 b - - 0 1': {'best': 'h8h7', 'hold': ['h8h7', 'h8g8']},
  '7k/8/5K2/7P/8/8/8/5B2 b - - 0 1': {'best': 'h8h7', 'hold': ['h8h7', 'h8g8']},
  '8/k1P5/2K5/8/8/8/8/8 w - - 0 1': {'best': 'c7c8r', 'hold': ['c7c8r', 'c6d7', 'c6d6']},
};
for (const [fen, best] of positions) endgameRoots[fen] = { best, hold: [best] };
