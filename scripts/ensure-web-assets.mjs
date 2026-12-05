import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const needsStockfish = !fs.existsSync(path.resolve('web/public/stockfish/manifest.json'));
const needsMaia =
  !fs.existsSync(path.resolve('web/public/models/maia3_5m.onnx')) ||
  !fs.existsSync(path.resolve('web/public/ort/ort-wasm-simd-threaded.wasm'));
const needsOpenings = !fs.existsSync(path.resolve('web/public/openings.json'));
const needsPuzzles = !fs.existsSync(path.resolve('web/public/puzzles/index.json'));
const needsIcons = !fs.existsSync(path.resolve('web/public/icon-512.png'));

if (needsStockfish) {
  execSync('node scripts/setup-stockfish.mjs', { stdio: 'inherit' });
}
if (needsMaia) {
  execSync('node scripts/setup-maia.mjs', { stdio: 'inherit' });
}
if (needsOpenings) {
  execSync('node scripts/build-openings.mjs', { stdio: 'inherit' });
}
if (needsPuzzles) {
  execSync('node scripts/build-puzzles.mjs', { stdio: 'inherit' });
}
if (needsIcons) {
  execSync('node scripts/generate-assets.mjs', { stdio: 'inherit' });
}
