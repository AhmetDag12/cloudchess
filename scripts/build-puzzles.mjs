#!/usr/bin/env node
/**
 * Çevrimdışı taktik bulmaca paketini (web/public/puzzles.json) üretir ve
 * her pozisyon + çözüm zincirini chess.js ile kesin olarak doğrular.
 *
 * Çevrimiçiyken uygulama Lichess'in canlı /api/puzzle/daily ve /api/puzzle/next
 * uçlarını kullanır; çevrimdışı veya hız sınırında bu paket otomatik devreye girer.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'web', 'public', 'puzzles.json');

const CURATED = [
  // --- 1 HAMLEDE MAT (Kolay) ---
  {
    id: 'CC101',
    rating: 820,
    themes: ['mateIn1', 'backRankMate', 'oneMove'],
    prevFen: '6k1/p4ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1',
    setupUci: 'a7a6',
    solution: ['d1d8'],
    expectMate: true,
  },
  {
    id: 'CC102',
    rating: 860,
    themes: ['mateIn1', 'opening', 'oneMove'],
    prevFen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    setupUci: 'g8f6',
    solution: ['h5f7'],
    expectMate: true,
  },
  {
    id: 'CC103',
    rating: 910,
    themes: ['mateIn1', 'backRankMate', 'endgame'],
    prevFen: '3r2k1/5ppp/8/8/8/8/P4PPP/6K1 w - - 0 1',
    setupUci: 'a2a3',
    solution: ['d8d1'],
    expectMate: true,
  },
  {
    id: 'CC104',
    rating: 940,
    themes: ['mateIn1', 'kingsideAttack', 'oneMove'],
    prevFen: '6k1/1b3ppp/8/8/8/6q1/P4PPP/4R1K1 w - - 0 1',
    setupUci: 'a2a3',
    solution: ['g3g2'],
    expectMate: true,
  },
  {
    id: 'CC105',
    rating: 980,
    themes: ['mateIn1', 'backRankMate', 'oneMove'],
    prevFen: '6k1/p4ppp/8/8/2B5/8/5PPP/4Q1K1 b - - 0 1',
    setupUci: 'a7a6',
    solution: ['e1e8'],
    expectMate: true,
  },
  {
    id: 'CC106',
    rating: 1080,
    themes: ['mateIn1', 'kingsideAttack', 'oneMove'],
    prevFen: '6k1/R7/5N2/8/8/8/6PP/6K1 b - - 0 1',
    setupUci: 'g8h8',
    solution: ['a7h7'],
    expectMate: true,
  },
  {
    id: 'CC107',
    rating: 1180,
    themes: ['mateIn1', 'promotion', 'endgame'],
    prevFen: '7k/5Ppp/6K1/8/8/8/8/8 b - - 0 1',
    setupUci: 'h7h6',
    solution: ['f7f8q'],
    expectMate: true,
  },
  {
    id: 'CC108',
    rating: 1240,
    themes: ['mateIn1', 'smotheredMate', 'oneMove'],
    prevFen: '6rk/p5pp/8/4N3/8/8/5PPP/6K1 b - - 0 1',
    setupUci: 'a7a6',
    solution: ['e5f7'],
    expectMate: true,
  },

  // --- 2 HAMLEDE MAT & FEDALAR (Orta) ---
  {
    id: 'CC201',
    rating: 1410,
    themes: ['mateIn2', 'deflection', 'backRankMate', 'sacrifice'],
    prevFen: '3rr1k1/5ppp/8/8/3Q4/8/5PPP/3R2K1 b - - 0 1',
    setupUci: 'e8e7',
    solution: ['d4d8', 'e7e8', 'd8e8'],
    expectMate: true,
  },
  {
    id: 'CC202',
    rating: 1440,
    themes: ['mateIn2', 'backRankMate', 'sacrifice'],
    prevFen: '3r2k1/5ppp/8/8/8/5q2/5PPP/5RK1 w - - 0 1',
    setupUci: 'f1e1',
    solution: ['d8d1', 'e1d1', 'f3d1'],
    expectMate: true,
  },
  {
    id: 'CC203',
    rating: 1460,
    themes: ['mateIn2', 'backRankMate', 'sacrifice'],
    prevFen: '3r2k1/5ppp/8/8/8/1q6/5PPP/1R4K1 w - - 0 1',
    setupUci: 'b1e1',
    solution: ['d8d1', 'e1d1', 'b3d1'],
    expectMate: true,
  },
  {
    id: 'CC204',
    rating: 1520,
    themes: ['mateIn2', 'sacrifice', 'backRankMate'],
    prevFen: '3rkb1r/p2n1ppp/1q6/4p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 0 1',
    setupUci: 'b6e6',
    solution: ['b3b8', 'd7b8', 'd1d8'],
    expectMate: true,
  },
  {
    id: 'CC205',
    rating: 1560,
    themes: ['mateIn2', 'sacrifice', 'kingsideAttack'],
    prevFen: '5rk1/1b2Nppp/8/8/8/3R3Q/5PPP/6K1 b - - 0 1',
    setupUci: 'g8h8',
    solution: ['h3h7', 'h8h7', 'd3h3'],
    expectMate: true,
  },
  {
    id: 'CC206',
    rating: 1580,
    themes: ['mateIn2', 'backRankMate', 'deflection'],
    prevFen: '2r3k1/5ppp/8/8/8/1Q6/5PPP/2R3K1 b - - 0 1',
    setupUci: 'c8c7',
    solution: ['b3b8', 'c7c8', 'b8c8'],
    expectMate: true,
  },
  {
    id: 'CC207',
    rating: 1640,
    themes: ['mateIn2', 'smotheredMate', 'sacrifice'],
    prevFen: '5r1k/p5pp/8/4N3/2Q5/8/5PPP/6K1 b - - 0 1',
    setupUci: 'a7a6',
    solution: ['c4g8', 'f8g8', 'e5f7'],
    expectMate: true,
  },
  {
    id: 'CC208',
    rating: 1730,
    themes: ['mateIn2', 'sacrifice', 'middlegame'],
    prevFen: '2kr3r/pp3ppp/2p5/8/5B2/2Q5/PPP2PPP/2KR1B2 b - - 0 1',
    setupUci: 'h8e8',
    solution: ['c3c6', 'b7c6', 'f1a6'],
    expectMate: true,
  },

  // --- 3 HAMLEDE MAT (Zor) ---
  {
    id: 'CC301',
    rating: 1750,
    themes: ['mateIn3', 'backRankMate', 'sacrifice', 'long'],
    prevFen: '2rr2k1/5ppp/8/8/4Q3/8/4RPPP/4R1K1 b - - 0 1',
    setupUci: 'c8b8',
    solution: ['e4e8', 'd8e8', 'e2e8', 'b8e8', 'e1e8'],
    expectMate: true,
  },
  {
    id: 'CC302',
    rating: 1790,
    themes: ['mateIn3', 'sacrifice', 'kingsideAttack', 'long'],
    prevFen: 'r4rk1/p4ppp/8/6N1/8/7Q/5PPP/4R1K1 b - - 0 1',
    setupUci: 'a7a6',
    solution: ['h3h7'],
    expectMate: true,
  },

  // --- TAKTİK MOTİFLER: ÇATAL, AÇMAZ, ŞİŞ, AÇARAK SALDIRI, EKSİK TERFİ ---
  {
    id: 'CC401',
    rating: 1150,
    themes: ['fork', 'middlegame', 'crushing'],
    prevFen: '6k1/pp3ppp/8/8/3n4/2Q5/PP3PPP/6K1 w - - 0 1',
    setupUci: 'b2b3',
    solution: ['d4e2', 'g1f1', 'e2c3'],
    expectMate: false,
  },
  {
    id: 'CC402',
    rating: 1160,
    themes: ['fork', 'crushing', 'short'],
    prevFen: '6k1/pp3p1p/6p1/3q4/4N3/8/PP3PPP/4R1K1 b - - 0 1',
    setupUci: 'b7b6',
    solution: ['e4f6', 'g8g7', 'f6d5'],
    expectMate: false,
  },
  {
    id: 'CC403',
    rating: 1240,
    themes: ['pin', 'middlegame', 'crushing'],
    prevFen: '4k3/pp3ppp/2q5/8/8/1B6/PP3PPP/6K1 b - - 0 1',
    setupUci: 'a7a6',
    solution: ['b3a4', 'c6a4'],
    expectMate: false,
  },
  {
    id: 'CC404',
    rating: 1270,
    themes: ['skewer', 'endgame', 'crushing'],
    prevFen: 'q3k3/p7/8/8/8/8/5PP1/6KR b - - 0 1',
    setupUci: 'a7a6',
    solution: ['h1h8', 'e8d7', 'h8a8'],
    expectMate: false,
  },
  {
    id: 'CC405',
    rating: 1290,
    themes: ['skewer', 'rookEndgame', 'endgame'],
    prevFen: '3k3r/8/8/8/8/8/5PPP/R5K1 b - - 0 1',
    setupUci: 'h8e8',
    solution: ['a1a8', 'd8e7', 'a8e8'],
    expectMate: false,
  },
  {
    id: 'CC406',
    rating: 1360,
    themes: ['discoveredAttack', 'middlegame', 'crushing'],
    prevFen: '3qk2r/ppp2ppp/2n5/3B4/8/8/PPP2PPP/3Q1RK1 b k - 0 1',
    setupUci: 'c6e7',
    solution: ['d5f7', 'e8f7', 'd1d8'],
    expectMate: false,
  },
  {
    id: 'CC407',
    rating: 1860,
    themes: ['promotion', 'fork', 'endgame', 'crushing'],
    prevFen: '8/2q1P1k1/p7/8/8/8/6PP/6K1 b - - 0 1',
    setupUci: 'a6a5',
    solution: ['e7e8n', 'g7f7', 'e8c7'],
    expectMate: false,
  },
];

const output = [];
for (const p of CURATED) {
  const replay = new Chess(p.prevFen);
  const setup = replay.move({
    from: p.setupUci.slice(0, 2),
    to: p.setupUci.slice(2, 4),
    promotion: p.setupUci[4] || undefined,
  });
  if (!setup) throw new Error(`${p.id}: geçersiz setupUci ${p.setupUci}`);
  const fen = replay.fen();

  const verify = new Chess(fen);
  for (const uci of p.solution) {
    const m = verify.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] || undefined,
    });
    if (!m) throw new Error(`${p.id}: geçersiz çözüm hamlesi ${uci}`);
  }
  if (p.expectMate && !verify.isCheckmate()) {
    throw new Error(`${p.id}: mat bekleniyordu ama sonuç mat değil! FEN: ${verify.fen()}`);
  }

  output.push({
    id: p.id,
    rating: p.rating,
    themes: p.themes,
    prevFen: p.prevFen,
    fen,
    lastMove: p.setupUci,
    solution: p.solution,
  });
}

output.sort((a, b) => a.rating - b.rating);

writeFileSync(
  out,
  JSON.stringify(
    {
      source: 'CloudChess Curated Tactical Pack (CC0) + Live Lichess API',
      generatedAt: new Date().toISOString(),
      puzzles: output,
    },
    null,
    2
  )
);

console.log(`✓ ${output.length} taktik bulmaca chess.js ile doğrulandı ve kaydedildi: ${out}`);
