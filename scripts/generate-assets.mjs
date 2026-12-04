import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const PUBLIC_DIR = path.resolve('web/public');

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="72%">
      <stop offset="0%" stop-color="#1d2633"/>
      <stop offset="55%" stop-color="#11161d"/>
      <stop offset="100%" stop-color="#0b0e11"/>
    </radialGradient>
    <linearGradient id="gold" x1="20%" y1="10%" x2="85%" y2="95%">
      <stop offset="0%" stop-color="#fbd374"/>
      <stop offset="50%" stop-color="#e5a93c"/>
      <stop offset="100%" stop-color="#b97716"/>
    </linearGradient>
    <linearGradient id="rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#e5a93c" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="#334155" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#2ea06b" stop-opacity="0.35"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <rect x="10" y="10" width="492" height="492" rx="104" fill="none" stroke="url(#rim)" stroke-width="4"/>
  <!-- Subtle chess motif squares -->
  <g opacity="0.06" fill="#e5a93c">
    <rect x="96" y="96" width="80" height="80" rx="12"/>
    <rect x="256" y="96" width="80" height="80" rx="12"/>
    <rect x="176" y="176" width="80" height="80" rx="12"/>
    <rect x="336" y="176" width="80" height="80" rx="12"/>
    <rect x="96" y="256" width="80" height="80" rx="12"/>
    <rect x="256" y="256" width="80" height="80" rx="12"/>
    <rect x="176" y="336" width="80" height="80" rx="12"/>
    <rect x="336" y="336" width="80" height="80" rx="12"/>
  </g>
  <!-- Knight & Crown emblem -->
  <g transform="translate(256 266) scale(8.6) translate(-22.5 -23)">
    <!-- Crown crest above knight -->
    <path d="M16.5 6.4 L18.0 2.8 L20.5 5.0 L22.5 2.0 L24.5 5.0 L27.0 2.8 L28.5 6.4 Z" fill="#fbd374"/>
    <!-- Knight body -->
    <path d="M 22 10 C 32.5 11 38.5 18 38 38.5 L 15 38.5 C 15 30 25 32 23 18 C 23.38 20.91 17.45 25.37 15 27 C 12 29 12.18 31.34 10 31 C 8.958 30.06 11.41 27.96 10 28 C 9 28 10.19 29.23 9 30 C 8 30 4.997 31 5 26 C 5 24 11 14 11 14 C 11 14 12.89 12.1 13 10.5 C 12.27 9.506 12.5 8.5 12.5 7.5 C 13.5 6.5 15.5 10 15.5 10 L 17.5 10 C 17.5 10 18.28 8.008 20 7 C 21 7 21 10 21 10 Z" fill="url(#gold)" stroke="#0b0e11" stroke-width="1.2" stroke-linejoin="round"/>
    <!-- Base pedestal -->
    <rect x="11.5" y="39.8" width="29" height="3.0" rx="1.5" fill="url(#gold)"/>
    <!-- Eye cutout -->
    <circle cx="15.2" cy="15.6" r="1.35" fill="#0b0e11"/>
    <!-- Mane highlight -->
    <path d="M24.2 12.4 C31 13.8 34.8 19.2 35.2 35.5" fill="none" stroke="#fff3cd" stroke-opacity="0.45" stroke-width="1.1" stroke-linecap="round"/>
  </g>
</svg>
`;

// Minimal pure-Node PNG encoder (CRC32 + zlib)
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

function buildKnightPolygon() {
  // Normalized in [0..45] chessground/cburnett-style knight coordinate space
  const pts = [];
  const pushCubic = (p0, p1, p2, p3, steps = 20) => {
    for (let i = 1; i <= steps; i++) pts.push(cubicPoint(p0, p1, p2, p3, i / steps));
  };
  pts.push([22, 10]);
  pushCubic([22, 10], [32.5, 11], [38.5, 18], [38, 38.5], 28);
  pts.push([15, 38.5]);
  pushCubic([15, 38.5], [15, 30], [25, 32], [23, 18], 24);
  pushCubic([23, 18], [23.38, 20.91], [17.45, 25.37], [15, 27], 16);
  pushCubic([15, 27], [12, 29], [12.18, 31.34], [10, 31], 14);
  pushCubic([10, 31], [8.96, 30.06], [11.41, 27.96], [10, 28], 10);
  pushCubic([10, 28], [9, 28], [10.19, 29.23], [9, 30], 10);
  pushCubic([9, 30], [8, 30], [4.997, 31], [5, 26], 12);
  pushCubic([5, 26], [5, 24], [11, 14], [11, 14], 16);
  pushCubic([11, 14], [11, 14], [12.89, 12.1], [13, 10.5], 10);
  pushCubic([13, 10.5], [12.27, 9.506], [12.5, 8.5], [12.5, 7.5], 10);
  pushCubic([12.5, 7.5], [13.5, 6.5], [15.5, 10], [15.5, 10], 10);
  pts.push([17.5, 10]);
  pushCubic([17.5, 10], [17.5, 10], [18.28, 8.008], [20, 7], 10);
  pushCubic([20, 7], [21, 7], [21, 10], [22, 10], 8);
  return pts;
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function roundedRectDist(px, py, size, radius) {
  const cx = px - size * 0.5;
  const cy = py - size * 0.5;
  const bx = size * 0.5 - radius;
  const by = size * 0.5 - radius;
  const dx = Math.abs(cx) - bx;
  const dy = Math.abs(cy) - by;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

function renderIconPng(size, { maskable = false, square = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const knightPoly = buildKnightPolygon();
  const crownPoly = [
    [16.5, 6.4],
    [18.0, 2.8],
    [20.5, 5.0],
    [22.5, 2.0],
    [24.5, 5.0],
    [27.0, 2.8],
    [28.5, 6.4],
  ];

  // Scale emblem into [0..size]
  const scaleFactor = maskable ? 0.66 : 0.84;
  const unitScale = (size * scaleFactor) / 45;
  const offsetX = size * 0.5 - 22.5 * unitScale;
  const offsetY = size * 0.525 - 23.0 * unitScale;

  // 4x4 supersampling offsets
  const sub = [0.125, 0.375, 0.625, 0.875];
  const radius = square || maskable ? 0 : size * (112 / 512);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < 4; sy++) {
        for (let sx = 0; sx < 4; sx++) {
          const px = x + sub[sx];
          const py = y + sub[sy];

          let alpha = 1;
          let dist = -100;
          if (radius > 0) {
            dist = roundedRectDist(px, py, size, radius);
            if (dist > 0) {
              alpha = 0;
            }
          }

          if (alpha === 0) continue;

          // Radial background gradient
          const gx = (px - size * 0.5) / (size * 0.55);
          const gy = (py - size * 0.38) / (size * 0.55);
          const rad = Math.min(1, Math.hypot(gx, gy));
          let r = 29 * (1 - rad) + 11 * rad;
          let g = 38 * (1 - rad) + 14 * rad;
          let b = 51 * (1 - rad) + 17 * rad;

          // Subtle chess motif squares
          const u = px / size;
          const v = py / size;
          if (u >= 0.18 && u <= 0.82 && v >= 0.18 && v <= 0.82) {
            const col = Math.floor((u - 0.18) / 0.16);
            const row = Math.floor((v - 0.18) / 0.16);
            if ((col + row) % 2 === 0) {
              r = r * 0.94 + 229 * 0.06;
              g = g * 0.94 + 169 * 0.06;
              b = b * 0.94 + 60 * 0.06;
            }
          }

          // Subtle rim stroke
          if (radius > 0 && dist > -size * 0.028 && dist <= -size * 0.016) {
            const rimMix = 0.38;
            const t = (px + py) / (2 * size);
            const rimR = 229 * (1 - t) + 46 * t;
            const rimG = 169 * (1 - t) + 160 * t;
            const rimB = 60 * (1 - t) + 107 * t;
            r = r * (1 - rimMix) + rimR * rimMix;
            g = g * (1 - rimMix) + rimG * rimMix;
            b = b * (1 - rimMix) + rimB * rimMix;
          }

          // Transform to knight coordinate space
          const kx = (px - offsetX) / unitScale;
          const ky = (py - offsetY) / unitScale;

          const inCrown = pointInPoly(kx, ky, crownPoly);
          const inKnight = pointInPoly(kx, ky, knightPoly);
          const inPedestal = kx >= 11.5 && kx <= 40.5 && ky >= 39.6 && ky <= 42.6;
          const inEye = Math.hypot(kx - 15.2, ky - 15.6) <= 1.35;

          if (inCrown || (inKnight && !inEye) || inPedestal) {
            const grad = Math.max(0, Math.min(1, (kx * 0.4 + ky * 0.6) / 42));
            if (inCrown) {
              r = 251;
              g = 211;
              b = 116;
            } else {
              r = 251 * (1 - grad) + 193 * grad;
              g = 211 * (1 - grad) + 123 * grad;
              b = 116 * (1 - grad) + 25 * grad;
            }
          } else if (inKnight && inEye) {
            r = 11;
            g = 14;
            b = 17;
          }

          rAcc += r;
          gAcc += g;
          bAcc += b;
          aAcc += 255;
        }
      }

      const idx = (y * size + x) * 4;
      if (aAcc === 0) {
        buf[idx] = 0;
        buf[idx + 1] = 0;
        buf[idx + 2] = 0;
        buf[idx + 3] = 0;
      } else {
        const samples = aAcc / 255;
        buf[idx] = Math.round(rAcc / samples);
        buf[idx + 1] = Math.round(gAcc / samples);
        buf[idx + 2] = Math.round(bAcc / samples);
        buf[idx + 3] = Math.round(aAcc / 16);
      }
    }
  }

  return encodePng(size, size, buf);
}

async function main() {
  await fs.mkdir(PUBLIC_DIR, { recursive: true });
  await fs.writeFile(path.join(PUBLIC_DIR, 'icon.svg'), ICON_SVG, 'utf8');

  const specs = [
    { file: 'icon-192.png', size: 192, opts: {} },
    { file: 'icon-512.png', size: 512, opts: {} },
    { file: 'icon-maskable-512.png', size: 512, opts: { maskable: true } },
    { file: 'apple-touch-icon.png', size: 180, opts: { square: true } },
  ];

  for (const s of specs) {
    const png = renderIconPng(s.size, s.opts);
    await fs.writeFile(path.join(PUBLIC_DIR, s.file), png);
  }

  console.log('Görsel varlıklar oluşturuldu: icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
