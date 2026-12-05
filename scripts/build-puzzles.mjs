#!/usr/bin/env node
/**
 * Lichess açık bulmaca veritabanından (CC0 1.0) 12.000 doğrulanmış taktik bulmacayı
 * akış (streaming) yoluyla indirir, chess.js ile tek tek doğrular ve reyting
 * dilimlerine bölerek web/public/puzzles/ altına kaydeder.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'web', 'public', 'puzzles');
const indexPath = join(outDir, 'index.json');
const legacyPackPath = join(root, 'web', 'public', 'puzzles.json');

const FORCE = process.argv.includes('--force');
const SOURCE_URL = 'https://database.lichess.org/lichess_db_puzzle.csv.zst';

const BUCKETS = [
  { id: 'b0', min: 0, max: 1049, target: 2000 },
  { id: 'b1', min: 1050, max: 1349, target: 2000 },
  { id: 'b2', min: 1350, max: 1649, target: 2000 },
  { id: 'b3', min: 1650, max: 1949, target: 2000 },
  { id: 'b4', min: 1950, max: 2249, target: 2000 },
  { id: 'b5', min: 2250, max: 4000, target: 2000 },
];

function validatePuzzle(fen, moves) {
  if (moves.length < 2) return false;
  try {
    const chess = new Chess(fen);
    for (const uci of moves) {
      if (uci.length < 4) return false;
      const m = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci[4] ? { promotion: uci[4] } : {}),
      });
      if (!m) return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!FORCE && existsSync(indexPath)) {
    try {
      const existing = JSON.parse(readFileSync(indexPath, 'utf8'));
      if ((existing.totalCount ?? 0) >= 5000) {
        console.log(
          `✓ Lichess bulmaca paketi zaten hazır (${existing.totalCount} bulmaca): ${indexPath}`
        );
        return;
      }
    } catch {
      // bozuksa yeniden üret
    }
  }

  console.log('Lichess CC0 bulmaca veritabanı akış ile indiriliyor...');

  const curl = spawn('curl', ['-fsSL', SOURCE_URL], { stdio: ['ignore', 'pipe', 'pipe'] });
  const zstd = spawn('zstd', ['-dc'], { stdio: [curl.stdout, 'pipe', 'pipe'] });

  let curlErr = '';
  let zstdErr = '';
  curl.stderr.on('data', (d) => {
    curlErr += d.toString();
  });
  zstd.stderr.on('data', (d) => {
    zstdErr += d.toString();
  });

  const bucketItems = Object.fromEntries(BUCKETS.map((b) => [b.id, []]));
  const themeIndexMap = new Map();
  const themes = [];
  const getThemeIdx = (t) => {
    let idx = themeIndexMap.get(t);
    if (idx === undefined) {
      idx = themes.length;
      themes.push(t);
      themeIndexMap.set(t, idx);
    }
    return idx;
  };

  let headerIdx = null;
  let scanned = 0;
  let totalCollected = 0;
  const totalTarget = BUCKETS.reduce((s, b) => s + b.target, 0);
  let stoppedEarly = false;

  const rl = createInterface({ input: zstd.stdout, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line) continue;
    if (!headerIdx) {
      const cols = line.split(',');
      headerIdx = {
        id: cols.indexOf('PuzzleId'),
        fen: cols.indexOf('FEN'),
        moves: cols.indexOf('Moves'),
        rating: cols.indexOf('Rating'),
        rd: cols.indexOf('RatingDeviation'),
        pop: cols.indexOf('Popularity'),
        plays: cols.indexOf('NbPlays'),
        themes: cols.indexOf('Themes'),
      };
      continue;
    }

    scanned += 1;
    const cols = line.split(',');
    const rating = Number(cols[headerIdx.rating]);
    const rd = Number(cols[headerIdx.rd]);
    const pop = Number(cols[headerIdx.pop]);
    const plays = Number(cols[headerIdx.plays]);

    if (
      !Number.isFinite(rating) ||
      !Number.isFinite(rd) ||
      !Number.isFinite(pop) ||
      !Number.isFinite(plays)
    ) {
      continue;
    }
    if (rd > 100 || pop < 85 || plays < 300) continue;

    const bucket = BUCKETS.find((b) => rating >= b.min && rating <= b.max);
    if (!bucket) continue;
    const arr = bucketItems[bucket.id];
    if (arr.length >= bucket.target) continue;

    const id = cols[headerIdx.id];
    const fen = cols[headerIdx.fen];
    const movesStr = cols[headerIdx.moves];
    const moves = movesStr.trim().split(/\s+/);
    if (!id || !fen || !validatePuzzle(fen, moves)) continue;

    const themeList = (cols[headerIdx.themes] || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const themeIndices = themeList.map(getThemeIdx);

    arr.push([id, rating, fen, movesStr.trim(), themeIndices, plays]);
    totalCollected += 1;

    if (totalCollected % 1500 === 0) {
      const statusStr = BUCKETS.map((b) => `${b.id}:${bucketItems[b.id].length}`).join(' ');
      console.log(`  İlerleme: ${totalCollected}/${totalTarget} (${statusStr})`);
    }

    if (totalCollected >= totalTarget || scanned >= 2_500_000) {
      stoppedEarly = true;
      rl.close();
      zstd.kill('SIGTERM');
      curl.kill('SIGTERM');
      break;
    }
  }

  await new Promise((resolve) => {
    zstd.on('close', resolve);
    if (stoppedEarly) setTimeout(resolve, 250);
  });

  if (totalCollected < 5000) {
    throw new Error(
      `Yeterli bulmaca toplanamadı (${totalCollected}). curlErr=${curlErr} zstdErr=${zstdErr}`
    );
  }

  mkdirSync(outDir, { recursive: true });

  const bucketSummaries = [];
  for (const b of BUCKETS) {
    const items = bucketItems[b.id];
    items.sort((a, bItem) => a[1] - bItem[1]);

    const themeCounts = {};
    for (const item of items) {
      for (const tIdx of item[4]) {
        const tName = themes[tIdx];
        themeCounts[tName] = (themeCounts[tName] ?? 0) + 1;
      }
    }

    writeFileSync(join(outDir, `${b.id}.json`), JSON.stringify(items));
    bucketSummaries.push({
      id: b.id,
      min: b.min,
      max: b.max,
      count: items.length,
      themeCounts,
    });
  }

  const indexData = {
    source: 'Lichess Open Puzzle Database (CC0 1.0)',
    generatedAt: new Date().toISOString(),
    totalCount: totalCollected,
    themes,
    buckets: bucketSummaries,
  };
  writeFileSync(indexPath, JSON.stringify(indexData, null, 2));

  if (existsSync(legacyPackPath)) {
    rmSync(legacyPackPath, { force: true });
  }

  console.log(
    `✓ ${totalCollected} doğrulanmış Lichess bulmacası (${scanned.toLocaleString()} satır tarandı) kaydedildi: ${outDir}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
