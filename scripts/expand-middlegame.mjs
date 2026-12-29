#!/usr/bin/env node
// Usage: node scripts/expand-middlegame.mjs PATH_TO_LICHESS_CSV
// Re-running against a new dump replaces only the extension. The first 2,000
// rows in each file remain the general-purpose pack from build-puzzles.mjs.
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';

const dir = new URL('../web/public/puzzles/', import.meta.url);
const read = (id) => JSON.parse(readFileSync(new URL(id + '.json', dir), 'utf8'));
const write = (id, value) => writeFileSync(new URL(id + '.json', dir), value);
const baseSize = 2000;
const quota = 1000;
const index = read('index');
const ids = new Set();
const decisions = new Set();

function verify(row) {
  const moves = row[3].split(' ');
  if (moves.length < 2 || moves.length % 2 !== 0) throw Error('Incomplete solution: ' + row[0]);
  const board = new Chess(row[2]);
  let decision;
  for (const [i, uci] of moves.entries()) {
    if (board.move(uci).lan !== uci) throw Error('Invalid UCI: ' + row[0]);
    if (i === 0) decision = board.fen().split(' ', 4).join(' ');
  }
  const unique = !decisions.has(decision) && !ids.has(row[0]);
  decisions.add(decision);
  ids.add(row[0]);
  return unique;
}

function add(counts, key) {
  counts[key] = (counts[key] ?? 0) + 1;
}

const packs = index.buckets.map((bucket) => {
  const rows = read(bucket.id);
  if (rows.length !== baseSize + (bucket.extraMiddlegames ?? 0))
    throw Error('Unexpected bucket size: ' + bucket.id);
  const base = rows.slice(0, baseSize);
  for (const row of base) verify(row);
  return { bucket, base, candidates: [] };
});

// Lichess export has no commas inside these fields. Ignore the trailing
// GameUrl, OpeningTags and DailyDate columns. The puzzle ID is the permalink.
const csv = createInterface({ input: createReadStream(process.argv[2]), crlfDelay: Infinity });
let scanned = 0;
for await (const line of csv) {
  if (!scanned && line.startsWith('PuzzleId,')) continue;
  if (scanned === 239999) break;
  scanned++;
  const [id, fen, moves, rating, deviation, popularity, plays, tags] = line.split(',', 8);
  const themes = tags?.split(' ') ?? [];
  if (ids.has(id) || !themes.includes('middlegame') || themes.includes('oneMove')) continue;
  if (!(+deviation <= 100 && +popularity >= 85 && +plays >= 300)) continue;
  const pack = packs.find(({ bucket: b }) => +rating >= b.min && +rating <= b.max);
  const codes = themes.map((t) => index.themes.indexOf(t));
  if (pack && !codes.includes(-1)) pack.candidates.push([id, +rating, fen, moves, codes, +plays]);
}

for (const { bucket, base, candidates } of packs) {
  // Rotate motifs instead of letting prolific mating patterns dominate.
  const pools = [
    'interference',
    'quietMove',
    'intermezzo',
    'capturingDefender',
    'defensiveMove',
    'xRayAttack',
    'clearance',
    'trappedPiece',
    'attraction',
    'deflection',
    'skewer',
    'discoveredAttack',
    'pin',
    'fork',
    'sacrifice',
    'kingsideAttack',
    'queensideAttack',
    'doubleCheck',
    'hangingPiece',
    'mate',
    'middlegame',
  ].map((t) => candidates.filter((row) => row[4].includes(index.themes.indexOf(t))).values());
  const extra = [];
  while (extra.length < quota) {
    const before = extra.length;
    for (const pool of pools) {
      if (extra.length === quota) break;
      for (const row of pool) {
        if (ids.has(row[0]) || !verify(row)) continue;
        extra.push(row);
        break;
      }
    }
    if (extra.length === before) throw Error('Insufficient candidates for ' + bucket.id);
  }
  base.push(...extra.sort((a, b) => a[1] - b[1]));
  bucket.count = base.length;
  bucket.extraMiddlegames = extra.length;
  bucket.themeCounts = {};
  bucket.middlegameCounts = {};
  for (const row of base) {
    const themes = row[4].map((t) => index.themes[t]);
    for (const theme of themes) {
      add(bucket.themeCounts, theme);
      if (themes.includes('middlegame')) add(bucket.middlegameCounts, theme);
    }
  }
  console.log(bucket.id, bucket.count, bucket.themeCounts.middlegame);
}

index.totalCount = packs.reduce((sum, pack) => sum + pack.base.length, 0);
for (const { bucket, base } of packs) write(bucket.id, JSON.stringify(base));
write('index', JSON.stringify(index, null, 2));
console.log(index.totalCount, 'puzzles;', ids.size, 'IDs;', decisions.size, 'decision positions');
