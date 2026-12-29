// Verify the shipped archive and local selection without a server or Lichess request.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import {
  fetchPuzzleExample,
  fetchNextPuzzle,
  loadPuzzleIndex,
  themeLabelTr,
} from '../web/src/utils/lichessApi.ts';
import { explainPuzzleSolution } from '../web/src/utils/puzzleTeaching.ts';
import {
  middlegameExamples,
  explainMiddlegamePly,
  middlegamePrompts,
} from '../web/src/utils/middlegamePuzzles.ts';
import { selectLanguage } from '../web/src/i18n/language.ts';

const requests = [];
const read = (path) => readFileSync(new URL('../web/public' + path, import.meta.url));
globalThis.fetch = async (path) => {
  requests.push(path);
  assert.match(path, /^\/puzzles\/(index|b\d+)\.json$/);
  return new Response(read(path));
};
const index = await loadPuzzleIndex();
const ids = new Set();
const positions = new Map();
let count = 0;
let added = 0;
for (const b of index.buckets) {
  const rows = JSON.parse(read('/puzzles/' + b.id + '.json'));
  assert.equal(rows.length, b.count);
  assert.equal(b.extraMiddlegames, 1000);
  const counts = {};
  for (const [i, [id, rating, fen, moves, codes, plays]] of rows.entries()) {
    const extra = i >= rows.length - b.extraMiddlegames;
    const tags = codes.map((k) => index.themes[k]);
    assert.ok(!ids.has(id) && rating >= b.min && rating <= b.max, id);
    ids.add(id);
    if (extra) {
      assert.ok(tags.includes('middlegame') && !tags.includes('oneMove') && plays >= 300, id);
      added++;
    }
    if (tags.includes('middlegame')) {
      count++;
      for (const tag of tags) counts[tag] = (counts[tag] ?? 0) + 1;
    }
    const board = new Chess(fen);
    const line = moves.split(' ');
    assert.ok(line.length >= 2 && line.length % 2 === 0, id);
    for (const [ply, uci] of line.entries()) {
      assert.equal(board.move(uci).lan, uci, id);
      if (ply !== 0) continue;
      const key = board.fen().split(' ', 4).join(' ');
      const old = positions.get(key);
      if (old) {
        assert.ok(!extra && !old.extra, 'Duplicate decision: ' + id);
        console.log('Legacy decision shared by', id, old.id);
      }
      positions.set(key, { id, extra });
    }
  }
  assert.deepEqual(counts, b.middlegameCounts);
}
assert.equal(ids.size, index.totalCount);
assert.equal(added, 6000);
assert.equal(count, 11529);
for (const tag of Object.keys(middlegamePrompts)) {
  const example = middlegameExamples[tag];
  const practice = await fetchPuzzleExample(example);
  assert.ok(practice?.themes.includes(tag) && practice.themes.includes('middlegame'), tag);
  const demo = new Chess(practice.fen);
  assert.equal(practice.solution.map((u) => demo.move(u).san).join(' '), example.line, tag);
  assert.ok(example.tr && example.en);
  const theme = 'middlegame-' + tag;
  const seen = new Set();
  for (const target of [undefined, 1300, 2200]) {
    const item = await fetchNextPuzzle(theme, 'normal', seen, 1500, undefined, target);
    assert.ok(item?.themes.includes('middlegame') && item.themes.includes(tag), tag);
    assert.ok(!seen.has(item.id));
    seen.add(item.id);
    for (const lang of ['tr', 'en']) {
      selectLanguage(lang);
      assert.notEqual(themeLabelTr(tag), tag);
      assert.equal(explainPuzzleSolution(item, lang, tag).primaryMotif, tag);
      const board = new Chess(item.fen);
      for (const uci of item.solution) {
        assert.ok(explainMiddlegamePly(board.fen(), uci, lang === 'en'));
        board.move(uci);
      }
    }
  }
}
assert.equal(await fetchNextPuzzle('middlegame-unknown', 'normal', new Set()), null);
assert.ok(requests.every((path) => path.startsWith('/puzzles/')));
console.log({
  total: ids.size,
  distinct: positions.size,
  middlegame: count,
  added,
  motifs: Object.keys(middlegamePrompts).length,
});
