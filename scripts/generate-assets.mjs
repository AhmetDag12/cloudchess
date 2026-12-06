// CloudChess uygulama ikonları — modern Vezir amblemi (sıcak kömür + turnuva yeşili + fildişi/altın).
// SVG kaynak tek yerde; PNG ve çoklu çözünürlüklü favicon.ico `sharp` + pure-Node ICO kodlayıcı ile üretilir.
import fs from 'node:fs/promises';
import path from 'node:path';

const PUBLIC_DIR = path.resolve('web/public');

function iconSvg({ maskable = false, square = false, small = false } = {}) {
  const rx = square || maskable ? 0 : 112;
  const k = maskable ? 0.74 : small ? 1.04 : 0.94;
  const orbR = small ? 18 : 15;
  const topOrbR = small ? 21 : 17;
  const strokeW = small ? 10 : 7;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="glow" cx="28%" cy="22%" r="86%">
      <stop offset="0%" stop-color="#81b64c" stop-opacity="0.78"/>
      <stop offset="55%" stop-color="#45753c" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#2b2926" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ivory" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fffdf7"/>
      <stop offset="100%" stop-color="#ded6c2"/>
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffe18c"/>
      <stop offset="55%" stop-color="#f5c542"/>
      <stop offset="100%" stop-color="#b97716"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rx}" fill="#2b2926"/>
  <rect width="512" height="512" rx="${rx}" fill="url(#glow)"/>
  ${!maskable && !square ? `<rect x="12" y="12" width="488" height="488" rx="100" fill="none" stroke="#81b64c" stroke-width="24"/>` : ''}
  <g transform="translate(256 264) scale(${k}) translate(-256 -294)">
    <path d="M164 176 L200 264 L214 152 L240 262 L256 134 L272 262 L298 152 L312 264 L348 176 L326 314 C324 340 306 350 304 374 L304 396 L208 396 L208 374 C206 350 188 340 186 314 Z" fill="url(#ivory)" stroke="#1b1917" stroke-width="${strokeW}" stroke-linejoin="round"/>
    <circle cx="164" cy="166" r="${orbR}" fill="url(#gold)" stroke="#1b1917" stroke-width="${Math.max(4, strokeW - 3)}"/>
    <circle cx="214" cy="144" r="${orbR}" fill="url(#gold)" stroke="#1b1917" stroke-width="${Math.max(4, strokeW - 3)}"/>
    <circle cx="256" cy="126" r="${topOrbR}" fill="url(#gold)" stroke="#1b1917" stroke-width="${Math.max(4, strokeW - 3)}"/>
    <circle cx="298" cy="144" r="${orbR}" fill="url(#gold)" stroke="#1b1917" stroke-width="${Math.max(4, strokeW - 3)}"/>
    <circle cx="348" cy="166" r="${orbR}" fill="url(#gold)" stroke="#1b1917" stroke-width="${Math.max(4, strokeW - 3)}"/>
    <rect x="190" y="394" width="132" height="24" rx="9" fill="url(#gold)" stroke="#1b1917" stroke-width="${Math.max(4, strokeW - 3)}"/>
    <rect x="158" y="418" width="196" height="40" rx="14" fill="url(#ivory)" stroke="#1b1917" stroke-width="${strokeW}"/>
  </g>
</svg>
`;
}

function encodeIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dirSize = entries.length * 16;
  let offset = 6 + dirSize;
  const dirs = [];
  const chunks = [];

  for (const { size, data } of entries) {
    const dir = Buffer.alloc(16);
    dir.writeUInt8(size >= 256 ? 0 : size, 0);
    dir.writeUInt8(size >= 256 ? 0 : size, 1);
    dir.writeUInt8(0, 2); // color palette count
    dir.writeUInt8(0, 3); // reserved
    dir.writeUInt16LE(1, 4); // planes
    dir.writeUInt16LE(32, 6); // bpp
    dir.writeUInt32LE(data.length, 8);
    dir.writeUInt32LE(offset, 12);
    dirs.push(dir);
    chunks.push(data);
    offset += data.length;
  }

  return Buffer.concat([header, ...dirs, ...chunks]);
}

async function main() {
  await fs.mkdir(PUBLIC_DIR, { recursive: true });
  await fs.writeFile(path.join(PUBLIC_DIR, 'icon.svg'), iconSvg(), 'utf8');

  const { default: sharp } = await import('sharp');
  const specs = [
    { file: 'favicon-16.png', size: 16, opts: { small: true } },
    { file: 'favicon-32.png', size: 32, opts: { small: true } },
    { file: 'icon-192.png', size: 192, opts: {} },
    { file: 'icon-512.png', size: 512, opts: {} },
    { file: 'icon-maskable-512.png', size: 512, opts: { maskable: true } },
    { file: 'apple-touch-icon.png', size: 180, opts: { square: true } },
  ];

  const pngBySize = new Map();
  for (const s of specs) {
    const buf = await sharp(Buffer.from(iconSvg(s.opts)), { density: 144 })
      .resize(s.size, s.size)
      .png({ compressionLevel: 9 })
      .toBuffer();
    await fs.writeFile(path.join(PUBLIC_DIR, s.file), buf);
    pngBySize.set(s.size, buf);
  }

  const icoBuf = encodeIco([
    { size: 16, data: pngBySize.get(16) },
    { size: 32, data: pngBySize.get(32) },
  ]);
  await fs.writeFile(path.join(PUBLIC_DIR, 'favicon.ico'), icoBuf);

  console.log(
    'Görsel varlıklar oluşturuldu: icon.svg, favicon-16.png, favicon-32.png, favicon.ico, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
