import { Chess } from 'chess.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const UNICODE_PIECE: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
};

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseSq(sq: string): { fileIdx: number; rankIdx: number } | null {
  if (!/^[a-h][1-8]$/.test(sq)) return null;
  return {
    fileIdx: FILES.indexOf(sq[0]),
    rankIdx: RANKS.indexOf(sq[1]),
  };
}

/**
 * Verilen FEN için güvenli, XML-escaped, zero-dependency SVG tahta kartı üretir.
 * format='og' (1200x630) varsayılan, format='square' (640x640) kompakt kare üretir.
 */
export function renderBoardSvg(opts: {
  fen: string;
  flip?: boolean;
  lastMove?: string;
  title?: string;
  subtitle?: string;
  format?: 'og' | 'square';
}): { ok: true; svg: string } | { ok: false; error: string } {
  let chess: Chess;
  try {
    chess = new Chess(opts.fen.trim());
  } catch {
    return { ok: false, error: 'Geçersiz FEN pozisyonu.' };
  }

  const flip = Boolean(opts.flip);
  const format = opts.format === 'square' ? 'square' : 'og';
  const board = chess.board();
  const turnText = chess.turn() === 'w' ? 'Beyaz oynar' : 'Siyah oynar';
  const statusText = chess.isCheckmate()
    ? 'Şah Mat'
    : chess.isStalemate()
      ? 'Pat'
      : chess.isCheck()
        ? `${turnText} • Şah`
        : turnText;

  let hlFrom: { fileIdx: number; rankIdx: number } | null = null;
  let hlTo: { fileIdx: number; rankIdx: number } | null = null;
  if (opts.lastMove && opts.lastMove.length >= 4) {
    hlFrom = parseSq(opts.lastMove.slice(0, 2).toLowerCase());
    hlTo = parseSq(opts.lastMove.slice(2, 4).toLowerCase());
  }

  const width = format === 'square' ? 640 : 1200;
  const height = format === 'square' ? 640 : 630;
  const boardSize = format === 'square' ? 576 : 528;
  const sqSize = boardSize / 8;
  const originX = format === 'square' ? 32 : 52;
  const originY = format === 'square' ? 32 : 51;

  const squaresSvg: string[] = [];
  const piecesSvg: string[] = [];
  const coordsSvg: string[] = [];

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const boardRow = flip ? 7 - r : r;
      const boardCol = flip ? 7 - f : f;
      const isLight = (boardRow + boardCol) % 2 === 0;
      const isHighlighted =
        (hlFrom && hlFrom.rankIdx === boardRow && hlFrom.fileIdx === boardCol) ||
        (hlTo && hlTo.rankIdx === boardRow && hlTo.fileIdx === boardCol);

      const x = originX + f * sqSize;
      const y = originY + r * sqSize;
      const fill = isHighlighted
        ? isLight
          ? '#d6d476'
          : '#9db154'
        : isLight
          ? '#e8ede6'
          : '#5a8267';

      squaresSvg.push(`<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" fill="${fill}" />`);

      const piece = board[boardRow]?.[boardCol];
      if (piece) {
        const key = piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase();
        const glyph = UNICODE_PIECE[key] || '';
        const isWhite = piece.color === 'w';
        const pFill = isWhite ? '#ffffff' : '#1b1a17';
        const pStroke = isWhite ? '#242320' : '#f1efe9';
        piecesSvg.push(
          `<text x="${x + sqSize / 2}" y="${y + sqSize * 0.76}" font-size="${Math.round(sqSize * 0.74)}" text-anchor="middle" font-family="'DejaVu Sans', 'Segoe UI Symbol', sans-serif" fill="${pFill}" stroke="${pStroke}" stroke-width="${isWhite ? '1.6' : '0.8'}" paint-order="stroke">${glyph}</text>`
        );
      }

      if (f === 0) {
        const rankLabel = RANKS[boardRow];
        const cFill = isLight ? '#3d5a46' : '#e8ede6';
        coordsSvg.push(
          `<text x="${x + 4}" y="${y + 14}" font-size="12" font-weight="700" font-family="ui-monospace, monospace" fill="${cFill}">${rankLabel}</text>`
        );
      }
      if (r === 7) {
        const fileLabel = FILES[boardCol];
        const cFill = isLight ? '#3d5a46' : '#e8ede6';
        coordsSvg.push(
          `<text x="${x + sqSize - 11}" y="${y + sqSize - 5}" font-size="12" font-weight="700" font-family="ui-monospace, monospace" fill="${cFill}">${fileLabel}</text>`
        );
      }
    }
  }

  const safeTitle = escapeXml((opts.title || 'CloudChess Pozisyonu').slice(0, 64));
  const safeSub = escapeXml((opts.subtitle || statusText).slice(0, 80));
  const safeFen = escapeXml(chess.fen());

  const infoPanel =
    format === 'og'
      ? `
    <g transform="translate(628, 84)">
      <rect x="0" y="0" width="520" height="462" rx="20" fill="#262421" stroke="#3c3934" stroke-width="2" />
      <text x="36" y="64" font-size="22" font-weight="800" fill="#81b64c" font-family="system-ui, -apple-system, sans-serif">♛ CloudChess</text>
      <text x="36" y="132" font-size="34" font-weight="800" fill="#f1efe9" font-family="system-ui, -apple-system, sans-serif">${safeTitle}</text>
      <rect x="36" y="164" width="220" height="36" rx="10" fill="#302e2b" stroke="#47433d" />
      <text x="52" y="188" font-size="17" font-weight="700" fill="#e5b94c" font-family="system-ui, -apple-system, sans-serif">${safeSub}</text>
      <text x="36" y="258" font-size="15" font-weight="600" fill="#a8a298" font-family="system-ui, -apple-system, sans-serif">FEN Pozisyonu</text>
      <foreignObject x="36" y="274" width="448" height="90">
        <div xmlns="http://www.w3.org/1999/xhtml" style="font-family:monospace;font-size:15px;line-height:1.45;color:#d6d1c7;word-break:break-all;background:#1d1b19;padding:12px;border-radius:10px;border:1px solid #3c3934;">${safeFen}</div>
      </foreignObject>
      <text x="36" y="422" font-size="16" font-weight="600" fill="#81b64c" font-family="system-ui, -apple-system, sans-serif">cloudchess.is-a.dev • Stockfish &amp; Canlı Satranç</text>
    </g>`
      : '';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="#302e2b" />
  <rect x="${originX - 4}" y="${originY - 4}" width="${boardSize + 8}" height="${boardSize + 8}" rx="12" fill="#1e1c1a" stroke="#49453f" stroke-width="2" />
  <g>${squaresSvg.join('')}${coordsSvg.join('')}${piecesSvg.join('')}</g>
  ${infoPanel}
</svg>`;

  return { ok: true, svg };
}
