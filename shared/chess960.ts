const KNIGHT_PAIRS: ReadonlyArray<[number, number]> = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 4],
  [3, 4],
];

function randomIndex960(): number {
  const buf = new Uint16Array(1);
  // 65280 = 68 * 960, modulo yanlılığını önlemek için rejection sampling
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < 65280) return buf[0] % 960;
  }
}

/**
 * Resmi Scharnagl numaralandırmasıyla (0..959) Chess960 başlangıç konumu üretir.
 * Not: 518 = standart satranç (RNBQKBNR). chess.js v1.0.0 yalnızca a1/h1 kaleleri ve e1 şahında
 * yasal rok desteklediği için yalnızca o dizilimlerde KQkq verilir; diğerlerinde '-' kullanılır.
 */
export function generateChess960Position(requestedIndex?: number): {
  index: number;
  backRank: string;
  fen: string;
  castlingEnabled: boolean;
} {
  const index =
    typeof requestedIndex === 'number' && Number.isFinite(requestedIndex)
      ? ((Math.round(requestedIndex) % 960) + 960) % 960
      : randomIndex960();

  const squares = new Array<string>(8).fill('');

  const b1 = index % 4;
  squares[b1 * 2 + 1] = 'B';

  const n2 = Math.floor(index / 4);
  const b2 = n2 % 4;
  squares[b2 * 2] = 'B';

  const n3 = Math.floor(n2 / 4);
  const q = n3 % 6;
  const n4 = Math.floor(n3 / 6);

  const emptyAfterBishops: number[] = [];
  for (let i = 0; i < 8; i++) {
    if (!squares[i]) emptyAfterBishops.push(i);
  }
  squares[emptyAfterBishops[q]] = 'Q';

  const emptyAfterQueen = emptyAfterBishops.filter((idx) => !squares[idx]);
  const [nA, nB] = KNIGHT_PAIRS[n4];
  squares[emptyAfterQueen[nA]] = 'N';
  squares[emptyAfterQueen[nB]] = 'N';

  const remaining = emptyAfterQueen.filter((idx) => !squares[idx]);
  squares[remaining[0]] = 'R';
  squares[remaining[1]] = 'K';
  squares[remaining[2]] = 'R';

  const backRank = squares.join('');
  const castlingEnabled =
    backRank[0] === 'R' && backRank[4] === 'K' && backRank[7] === 'R';
  const castling = castlingEnabled ? 'KQkq' : '-';
  const fen = `${backRank.toLowerCase()}/pppppppp/8/8/8/8/PPPPPPPP/${backRank} w ${castling} - 0 1`;

  return { index, backRank, fen, castlingEnabled };
}
