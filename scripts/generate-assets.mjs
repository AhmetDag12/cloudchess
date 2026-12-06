// CloudChess uygulama ikonları — modern Vezir amblemi (sıcak kömür + turnuva yeşili + fildişi/altın).
// SVG kaynak tek yerde; PNG'ler `sharp` ile rasterize edilir (devDependency).
import fs from 'node:fs/promises';
import path from 'node:path';

const PUBLIC_DIR = path.resolve('web/public');

function iconSvg({ maskable = false, square = false } = {}) {
  const rx = square || maskable ? 0 : 112;
  const k = maskable ? 0.72 : 0.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="glow" cx="30%" cy="22%" r="85%">
      <stop offset="0%" stop-color="#81b64c" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#302e2b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ivory" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fffaf0"/>
      <stop offset="100%" stop-color="#d9d1bd"/>
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f6cf79"/>
      <stop offset="100%" stop-color="#b97716"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${rx}" fill="#302e2b"/>
  <rect width="512" height="512" rx="${rx}" fill="url(#glow)"/>
  <g transform="translate(256 256) scale(${k}) translate(-256 -290)">
    <path d="M178 170 L206 262 L216 156 L240 262 L256 140 L272 262 L296 156 L306 262 L334 170 L318 312 C318 336 300 346 298 372 L298 396 L214 396 L214 372 C212 346 194 336 194 312 Z" fill="url(#ivory)" stroke="#1d1b19" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="178" cy="160" r="14" fill="url(#gold)"/>
    <circle cx="216" cy="146" r="14" fill="url(#gold)"/>
    <circle cx="256" cy="128" r="16" fill="url(#gold)"/>
    <circle cx="296" cy="146" r="14" fill="url(#gold)"/>
    <circle cx="334" cy="160" r="14" fill="url(#gold)"/>
    <rect x="196" y="396" width="120" height="20" rx="8" fill="url(#gold)"/>
    <rect x="168" y="416" width="176" height="36" rx="14" fill="url(#ivory)" stroke="#1d1b19" stroke-width="6"/>
  </g>
</svg>
`;
}

async function main() {
  await fs.mkdir(PUBLIC_DIR, { recursive: true });
  await fs.writeFile(path.join(PUBLIC_DIR, 'icon.svg'), iconSvg(), 'utf8');

  const { default: sharp } = await import('sharp');
  const specs = [
    { file: 'icon-192.png', size: 192, opts: {} },
    { file: 'icon-512.png', size: 512, opts: {} },
    { file: 'icon-maskable-512.png', size: 512, opts: { maskable: true } },
    { file: 'apple-touch-icon.png', size: 180, opts: { square: true } },
  ];
  for (const s of specs) {
    await sharp(Buffer.from(iconSvg(s.opts)), { density: 144 })
      .resize(s.size, s.size)
      .png({ compressionLevel: 9 })
      .toFile(path.join(PUBLIC_DIR, s.file));
  }
  console.log('Görsel varlıklar oluşturuldu: icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
