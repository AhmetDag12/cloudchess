import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const root = process.argv[2];
const web = root + '/assets/www';
await mkdir(web, { recursive: true });
for (const folder of ['assets', 'art', 'ort', 'pieces', 'puzzles', 'stockfish']) {
  await cp(root + '/client/' + folder, web + '/' + folder, { recursive: true });
}
for (const name of ['opening-evals-v1.json', 'practical-v1.json', 'openings.json',
  'icon.svg', 'favicon-16.png', 'favicon-32.png', 'font-licenses.txt']) {
  await cp(root + '/client/' + name, web + '/' + name);
}
for (const name of ['LICENSE', 'THIRD_PARTY_LICENSES.md']) {
  await cp(name, root + '/assets/' + name);
}
const notices = [
  'react', 'react-dom', 'scheduler', 'chess.js', 'lucide-react',
  '@lichess-org/chessground', 'maia3-js', 'ts-fsrs', 'stockfish',
];
for (const pkg of notices) {
  const label = pkg.replaceAll('/', '-');
  const filename = pkg === 'stockfish' ? 'Copying.txt' : 'LICENSE';
  const source = pkg + '/' + filename;
  const text = await readFile('web/node_modules/' + source, 'utf8')
    .catch(() => readFile('node_modules/' + source, 'utf8'));
  await writeFile(root + '/assets/' + label + '-license.txt', text);
}
await cp('android/onnxruntime-license.txt', root + '/assets/onnxruntime-license.txt');
// Local assets are versioned by the APK. Do not install a second update channel.
const html = (await readFile(root + '/client/index.html', 'utf8'))
  .replace(/<script[^>]*src="\/registerSW.js"[^>]*><\/script>/, '')
  .replace(/<link rel="manifest"[^>]*>/, '')
  .replace('</head>', '<script src="/export.js"></script></head>');
if (/registerSW|cloudflareinsights|<script[^>]+src="https?:/.test(html)) throw Error('Unexpected remote or PWA scripts');
await writeFile(web + '/index.html', html);
await cp('android/export.js', web + '/export.js');
const policy = (await readFile('web/public/_headers', 'utf8')).match(/Content-Security-Policy: (.+)/)[1]
  .replaceAll(' https://accounts.google.com/gsi/client', '')
  .replaceAll(" https://accounts.google.com/gsi/style", "")
  .replaceAll(' https://accounts.google.com/gsi/', '')
  .replaceAll(' https://static.cloudflareinsights.com', '')
  .replaceAll(' https://cloudflareinsights.com', '');
await writeFile(root + '/assets/policy.txt', policy + '\n');
await cp('android/res', root + '/res', { recursive: true });
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const dir = root + '/res/mipmap-' + density;
  await mkdir(dir, { recursive: true });
  await sharp('web/public/icon-512.png').resize(size).png().toFile(dir + '/ic_launcher.png');
}
