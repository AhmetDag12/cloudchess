#!/usr/bin/env node
/**
 * Lichess (lila) deposundaki açık lisanslı taş setlerini indirir ve
 * web/public/pieces/<set>/<wK|bQ|...>.svg altına kaydeder. Ardından
 * web/src/pieces.generated.css dosyasını üretir.
 *
 * Yalnızca ticari kullanıma da izin veren (GPL / Apache / MIT / CC BY / CC0) setler seçildi.
 * cburnett zaten @lichess-org/chessground paketinde gömülü olarak gelir.
 *
 * Kullanım: node scripts/setup-pieces.mjs [--force]
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'web', 'public', 'pieces');
const cssOut = join(root, 'web', 'src', 'pieces.generated.css');
const force = process.argv.includes('--force');

export const PIECE_SETS = [
  { id: 'merida', license: 'GPLv2+', author: 'Armando Hernandez Marroquin' },
  { id: 'chessnut', license: 'Apache 2.0', author: 'Alexis Luengas' },
  { id: 'fantasy', license: 'MIT', author: 'Maurizio Monge' },
  { id: 'celtic', license: 'MIT', author: 'Maurizio Monge' },
  { id: 'spatial', license: 'MIT', author: 'Maurizio Monge' },
  { id: 'kiwen-suwi', license: 'CC BY 4.0', author: 'neverRare' },
  { id: 'rhosgfx', license: 'CC0 1.0', author: 'RhosGFX' },
  { id: 'shapes', license: 'CC BY-SA 4.0', author: 'flugsio' },
];

const ROLES = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
const BASE = 'https://raw.githubusercontent.com/lichess-org/lila/master/public/piece';

async function download(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

let failed = 0;
for (const set of PIECE_SETS) {
  const dir = join(outDir, set.id);
  mkdirSync(dir, { recursive: true });
  await Promise.all(
    ['w', 'b'].flatMap((c) =>
      Object.keys(ROLES).map(async (r) => {
        const file = join(dir, `${c}${r}.svg`);
        if (!force && existsSync(file)) return;
        try {
          writeFileSync(file, await download(`${BASE}/${set.id}/${c}${r}.svg`));
        } catch (e) {
          failed++;
          console.warn(`  ! ${set.id}/${c}${r}.svg indirilemedi: ${e.message}`);
        }
      })
    )
  );
  console.log(`✓ ${set.id} (${set.license})`);
}

// CSS üret
let css = '/* Otomatik üretildi: scripts/setup-pieces.mjs — elle düzenlemeyin */\n';
for (const set of PIECE_SETS) {
  for (const [c, color] of [
    ['w', 'white'],
    ['b', 'black'],
  ]) {
    for (const [r, role] of Object.entries(ROLES)) {
      css += `.pieces-${set.id} .cg-wrap piece.${role}.${color}{background-image:url('/pieces/${set.id}/${c}${r}.svg')}\n`;
    }
  }
}
writeFileSync(cssOut, css);

writeFileSync(
  join(outDir, 'LICENSES.md'),
  '# Taş Setleri Lisansları\n\nKaynak: https://github.com/lichess-org/lila/tree/master/public/piece\n\n' +
    PIECE_SETS.map((s) => `- **${s.id}** — ${s.author} — ${s.license}`).join('\n') +
    '\n- **cburnett** (varsayılan, @lichess-org/chessground içinde) — Colin M.L. Burnett — GPLv2+\n'
);

console.log(`\nCSS: ${cssOut}${failed ? `  (${failed} dosya eksik)` : ''}`);
