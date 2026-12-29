// Usage: node scripts/export-study-pgn.mjs OUTPUT_DIRECTORY
// Store each branch as a separate game so readers without RAV support can play it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { studies } from '../web/src/utils/studyLibrary.ts';

const output = process.argv[2];
if (!output) throw new Error('Pass the output directory for the PGN files.');
const nags = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };
const types = {
  main: ['Ana yol', 'Main line'],
  alternative: ['Diğer yol', 'Alternative'],
  mistake: ['Tuzak', 'Pitfall'],
};
function comment(text) {
  return '{' + text.replace(/[{}]/g, '').replace(/\s+/g, ' ') + '}';
}
function render(card, line, lang, round) {
  const board = new Chess(card.fen);
  const tokens = [];
  function play(san) {
    const turn = board.moveNumber();
    const m = board.move(san, { strict: true });
    assert.equal(m.san, san, card.id);
    tokens.push(turn + (m.color === 'w' ? '.' : '...'), san);
  }
  if (card.setup) for (const move of card.setup.split(' ')) play(move);
  tokens.push(comment(card.question[lang]));
  for (const [i, move] of line.moves.split(' ').entries()) {
    play(move);
    if (line.marks?.[i]) {
      const n = nags[line.marks[i]];
      assert.ok(n, card.id);
      tokens.push('$' + n);
    }
    tokens.push(comment(line.notes[i][lang]));
  }
  const result = board.isCheckmate()
    ? board.turn() === 'w'
      ? '0-1'
      : '1-0'
    : board.isDraw()
      ? '1/2-1/2'
      : '*';
  const tags = {
    Event: 'CloudChess · ' + card.title[lang],
    Site: '?',
    Date: '????.??.??',
    Round: round,
    White: '?',
    Black: '?',
    Result: result,
    Variation: types[line.verdict][lang] + ' · ' + line.label[lang],
    ...(card.fen ? { SetUp: '1', FEN: card.fen } : {}),
  };
  const headers = Object.entries(tags)
    .map(([k, v]) => '[' + k + ' "' + String(v).replace(/["\\]/g, '\\$&') + '"]')
    .join('\n');
  // Make the lesson goal distinct from the last position in a pitfall line.
  const final = tokens.pop().slice(1, -1);
  tokens.push(
    comment(final + (lang ? ' Principle · ' : ' Dersin ilkesi · ') + card.principle[lang]),
    result,
  );
  const body = tokens
    .join(' ')
    .split(' ')
    .reduce(
      (lines, word) => {
        if (lines.at(-1).length + word.length > 77) lines.push(word);
        else lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
        return lines;
      },
      [''],
    )
    .join('\n');
  const game = headers + '\n\n' + body + '\n';
  const copy = new Chess();
  copy.loadPgn(game);
  assert.deepEqual(copy.history(), board.history());
  assert.equal(copy.fen(), board.fen());
  return game;
}
for (const [lang, dir] of ['tr', 'en'].entries()) {
  mkdirSync(join(output, dir), { recursive: true });
  let count = 0;
  for (const [group, cards] of Object.entries(Object.groupBy(studies, (c) => c.group))) {
    const games = cards.flatMap((card, i) =>
      card.lines.map((line, j) => render(card, line, lang, i + 1 + '.' + (j + 1))),
    );
    writeFileSync(join(output, dir, group.replace(/^course_/, '') + '.pgn'), games.join('\n'));
    count += games.length;
  }
  console.log(dir, count, 'branches round-tripped');
}
