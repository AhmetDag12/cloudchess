import fs from 'node:fs/promises';
import path from 'node:path';
import { Chess } from 'chess.js';

const FILES = ['a', 'b', 'c', 'd', 'e'];
const BASE_URL = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master';

function normalizeFen(fen) {
  return fen.split(' ').slice(0, 4).join(' ');
}

async function main() {
  const openings = {};

  for (const file of FILES) {
    const url = `${BASE_URL}/${file}.tsv`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Lichess açılış verisi indirilemedi: ${url} (${res.status})`);
    const text = await res.text();
    const lines = text.trim().split('\n').slice(1);

    for (const line of lines) {
      const [eco, name, pgn] = line.split('\t');
      if (!eco || !name || !pgn) continue;

      const chess = new Chess();
      try {
        chess.loadPgn(pgn);
        const key = normalizeFen(chess.fen());
        openings[key] = { eco: eco.trim(), name: name.trim(), line: chess.history().join(" ") };
      } catch {
        // Nadir geçersiz satırları atla
      }
    }
  }

  const outPath = path.resolve('web/public/openings.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(openings));
  console.log(`Toplam ${Object.keys(openings).length} Lichess açılış pozisyonu kaydedildi.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
