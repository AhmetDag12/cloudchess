import { readFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { Chess } from 'chess.js';

const load = async name => JSON.parse(await readFile(new URL('../web/public/' + name, import.meta.url),'utf8'));
const { dates, positions } = await load('practical-v1.json');
const archive = await load('opening-evals-v1.json');
assert(Object.keys(archive).every(key=>positions[key]));
const eco = await load('openings.json');
const root = new Chess().fen().split(' ').slice(0,4).join(' ');
const ratings = Array(7).fill(0);
const speeds = Array(4).fill(0);
const codes = new Set();
let moves = 0;
let openings = 0;
for (const [key, row] of Object.entries(positions)) {
  const board = new Chess(key+' 0 1');
  const legal = new Set(board.moves({verbose:true}).map(m => m.lan));
  if (archive[key]) {
    const [depth, lines] = archive[key];
    assert(depth >= 12 && lines.length >= 3);
    for (const [uci,cp] of lines) {
      assert(legal.has(uci), key+' '+uci);
      assert(Number.isFinite(cp) && (board.turn()==='w' ? cp <= lines[0][1] : cp >= lines[0][1]));
    }
  }
  let total = 0;
  if (eco[key]) {
    codes.add(eco[key].eco);
    openings++;
  }
  for (const [uci, counts] of Object.entries(row)) {
    assert(legal.has(uci), key+' '+uci);
    assert(counts.length > 0 && counts.length % 2 === 0);
    moves++;
    for (let i = 0; i < counts.length; i += 2) {
      const code = counts[i];
      const count = counts[i+1];
      assert(Number.isInteger(code) && code >= 0 && code < 84 && (i === 0 || code > counts[i-2]));
      assert(Number.isSafeInteger(count) && count > 0);
      total += count;
      if (key === root) {
        ratings[Math.floor(code/12)] += count;
        speeds[Math.floor(code/3)%4] += count;
      }
    }
  }
  assert(total >= 20);
}
const sum = arr => arr.reduce((a,b) => a+b,0);
assert.equal(sum(ratings), sum(Object.values(dates)));
assert.equal(sum(speeds), sum(ratings));
assert(ratings.every(n => n > 0) && speeds.every(n => n > 0));
assert(openings >= 100);
console.log({archive:Object.keys(archive).length,dates,games:sum(ratings),ratings,speeds,positions:Object.keys(positions).length,moves,openings,ecoCodes:codes.size});
