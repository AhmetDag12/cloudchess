import { uiText, percent } from '../i18n/language.ts';
import { Chess } from 'chess.js';

export interface ShareCardOptions {
  fen: string;
  title?: string;
  whiteName?: string;
  blackName?: string;
  result?: string;
  opening?: string;
  whiteAccuracy?: number;
  blackAccuracy?: number;
  evalSeries?: number[]; // -1000..1000 cp
  flip?: boolean;
  lastMove?: [string, string];
}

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

function loadPieceImage(color: 'w' | 'b', type: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `/pieces/merida/${color}${type.toUpperCase()}.svg`;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * İstemci tarafında 1200×630 boyutlu yüksek çözünürlüklü PNG maç/konum paylaşım kartı üretir.
 */
export async function renderShareCardPng(opts: ShareCardOptions): Promise<Blob | null> {
  const chess = new Chess(opts.fen);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Arkaplan
  ctx.fillStyle = '#302e2b';
  ctx.fillRect(0, 0, 1200, 630);

  // Tahta çerçevesi
  const originX = 48;
  const originY = 48;
  const boardSize = 534;
  const sq = boardSize / 8;

  ctx.fillStyle = '#1d1b19';
  roundRect(ctx, originX - 6, originY - 6, boardSize + 12, boardSize + 12, 14);
  ctx.fill();

  const board = chess.board();
  const flip = Boolean(opts.flip);

  // SVG taş görsellerini önceden yükle (başarısız olursa Unicode yedeklenir)
  const pieceCache = new Map<string, HTMLImageElement | null>();
  const needed = new Set<string>();
  for (const row of board) {
    for (const cell of row) {
      if (cell) needed.add(`${cell.color}${cell.type.toUpperCase()}`);
    }
  }
  await Promise.all(
    Array.from(needed).map(async (k) => {
      const img = await loadPieceImage(k[0] as 'w' | 'b', k[1]);
      pieceCache.set(k, img);
    })
  );

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const boardRow = flip ? 7 - r : r;
      const boardCol = flip ? 7 - f : f;
      const isLight = (boardRow + boardCol) % 2 === 0;
      const sqName = `${FILES[boardCol]}${RANKS[boardRow]}`;
      const isHl =
        opts.lastMove && (opts.lastMove[0] === sqName || opts.lastMove[1] === sqName);

      const x = originX + f * sq;
      const y = originY + r * sq;

      ctx.fillStyle = isHl
        ? isLight
          ? '#d6d476'
          : '#9db154'
        : isLight
          ? '#e8ede6'
          : '#5a8267';
      ctx.fillRect(x, y, sq, sq);

      const cell = board[boardRow]?.[boardCol];
      if (cell) {
        const key = `${cell.color}${cell.type.toUpperCase()}`;
        const img = pieceCache.get(key);
        if (img) {
          ctx.drawImage(img, x + 4, y + 4, sq - 8, sq - 8);
        } else {
          const uKey = cell.color === 'w' ? cell.type.toUpperCase() : cell.type.toLowerCase();
          ctx.font = `bold ${Math.round(sq * 0.72)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = cell.color === 'w' ? '#ffffff' : '#181818';
          ctx.fillText(UNICODE_PIECE[uKey] || '', x + sq / 2, y + sq / 2 + 2);
        }
      }
    }
  }

  // Sağ Bilgi Paneli
  const px = 626;
  const py = 54;
  const pw = 524;
  const ph = 522;
  ctx.fillStyle = '#252320';
  ctx.strokeStyle = '#3d3934';
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#81b64c';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('♛ CloudChess', px + 34, py + 58);

  const headline = opts.title || (opts.result ? `${uiText('Maç sonucu', 'Game result')} · ${opts.result}` : uiText('Konum Analizi', 'Position analysis'));
  ctx.fillStyle = '#f1efe9';
  ctx.font = '800 32px system-ui, sans-serif';
  ctx.fillText(headline.slice(0, 30), px + 34, py + 114);

  if (opts.whiteName || opts.blackName) {
    ctx.fillStyle = '#d6d1c7';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(
      `${opts.whiteName || uiText('Beyaz', 'White')} vs ${opts.blackName || uiText('Siyah', 'Black')}`.slice(0, 40),
      px + 34,
      py + 158
    );
  }

  if (opts.opening) {
    ctx.fillStyle = '#e5b94c';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(opts.opening.slice(0, 48), px + 34, py + 196);
  }

  if (opts.whiteAccuracy !== undefined && opts.blackAccuracy !== undefined) {
    ctx.fillStyle = '#1c1a18';
    roundRect(ctx, px + 34, py + 224, pw - 68, 94, 14);
    ctx.fill();

    ctx.fillStyle = '#a8a298';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText(uiText('DOĞRULUK', 'ACCURACY'), px + 56, py + 252);

    ctx.fillStyle = '#f1efe9';
    ctx.font = '700 28px monospace';
    ctx.fillText(`⬜ ${percent(Math.round(opts.whiteAccuracy))}`, px + 56, py + 294);
    ctx.fillText(`⬛ ${percent(Math.round(opts.blackAccuracy))}`, px + 280, py + 294);
  }

  if (opts.evalSeries && opts.evalSeries.length >= 2) {
    const gx = px + 34;
    const gy = py + 346;
    const gw = pw - 68;
    const gh = 92;
    ctx.fillStyle = '#191816';
    roundRect(ctx, gx, gy, gw, gh, 12);
    ctx.fill();

    ctx.strokeStyle = '#3c3934';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh / 2);
    ctx.lineTo(gx + gw, gy + gh / 2);
    ctx.stroke();

    ctx.strokeStyle = '#81b64c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const n = opts.evalSeries.length;
    opts.evalSeries.forEach((cp, i) => {
      const clamped = Math.max(-700, Math.min(700, cp));
      const x = gx + (i / (n - 1)) * gw;
      const y = gy + gh / 2 - (clamped / 700) * (gh * 0.42);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  ctx.fillStyle = '#81b64c';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(uiText('cloudchess.online • Ücretsiz Çevrimiçi Satranç', 'cloudchess.online • Free online chess'), px + 34, py + ph - 32);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

export async function downloadShareCardPng(
  opts: ShareCardOptions,
  filename = `cloudchess-${Date.now()}.png`
): Promise<boolean> {
  const blob = await renderShareCardPng(opts);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
