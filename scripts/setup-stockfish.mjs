import fs from 'node:fs/promises';
import path from 'node:path';

async function findStockfishDir() {
  const candidates = [
    path.resolve('node_modules/stockfish/src'),
    path.resolve('node_modules/stockfish/bin'),
    path.resolve('node_modules/stockfish'),
  ];
  for (const dir of candidates) {
    try {
      const entries = await fs.readdir(dir);
      if (entries.some((f) => f.endsWith('.wasm'))) return { dir, entries };
    } catch {
      // devam et
    }
  }
  return null;
}

async function main() {
  const found = await findStockfishDir();
  if (!found) {
    console.error('Stockfish WASM dosyalari node_modules/stockfish icinde bulunamadi.');
    process.exit(1);
  }

  const { dir, entries } = found;
  const jsFiles = entries.filter((f) => f.endsWith('.js') && !f.includes('worker') && !f.includes('cli'));

  // Oncelik sirasi: lite-single > single > lite > herhangi bir js
  const chosenJs =
    jsFiles.find((f) => f.includes('lite') && f.includes('single')) ||
    jsFiles.find((f) => f.includes('single')) ||
    jsFiles.find((f) => f.includes('lite')) ||
    jsFiles[0];

  if (!chosenJs) {
    console.error('Uygun Stockfish JS dosyasi bulunamadi:', entries);
    process.exit(1);
  }

  const base = chosenJs.replace(/\.js$/, '');
  const matchingFiles = entries.filter(
    (f) => f === chosenJs || (f.startsWith(base) && f.endsWith('.wasm'))
  );

  // Eger isim farkliysa tum .wasm dosyalarindan en kucugunu veya tekil olani ekle
  if (!matchingFiles.some((f) => f.endsWith('.wasm'))) {
    const wasmFallback =
      entries.find((f) => f.includes('lite') && f.includes('single') && f.endsWith('.wasm')) ||
      entries.find((f) => f.includes('single') && f.endsWith('.wasm')) ||
      entries.find((f) => f.endsWith('.wasm'));
    if (wasmFallback) matchingFiles.push(wasmFallback);
  }

  const outDir = path.resolve('web/public/stockfish');
  await fs.mkdir(outDir, { recursive: true });

  for (const file of matchingFiles) {
    await fs.copyFile(path.join(dir, file), path.join(outDir, file));
  }

  await fs.writeFile(
    path.join(outDir, 'manifest.json'),
    JSON.stringify({ script: `/stockfish/${chosenJs}` }, null, 2)
  );

  console.log(`Stockfish hazir: /stockfish/${chosenJs} (${matchingFiles.length} dosya kopyalandi)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
