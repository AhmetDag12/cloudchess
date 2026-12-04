import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const needsStockfish = !fs.existsSync(path.resolve('web/public/stockfish/manifest.json'));
const needsOpenings = !fs.existsSync(path.resolve('web/public/openings.json'));
const needsPuzzles = !fs.existsSync(path.resolve('web/public/puzzles.json'));
const needsIcons = !fs.existsSync(path.resolve('web/public/icon-512.png'));

if (needsStockfish) {
  execSync('node scripts/setup-stockfish.mjs', { stdio: 'inherit' });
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
