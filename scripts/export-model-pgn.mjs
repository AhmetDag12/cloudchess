// Usage: node scripts/export-model-pgn.mjs OUTPUT_DIRECTORY
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const output = process.argv[2];
if (!output) throw new Error('Pass an output directory for the annotated games.');
const folder = fileURLToPath(new URL('../web/src/data/models/', import.meta.url));
const files = readdirSync(folder).filter((name) => /^course_.*\.json$/.test(name)).sort();

for (const lang of ['tr', 'en']) {
  const collection = [];
  let prompts = 0;
  for (const file of files) {
    const games = JSON.parse(readFileSync(join(folder, file), 'utf8'));
    for (const game of games) {
      const b = new Chess();
      for (const key of ['Event', 'Site', 'Date', 'White', 'Black', 'Result', 'ECO', 'Source']) {
        b.setHeader(key, game[key.toLowerCase()]);
      }
      b.setHeader('Course', file.slice(7, -5));
      const line = game.moves.split(' ');
      for (const [i, san] of line.entries()) {
        const q = game.questions.find((item) => item.before === i);
        if (q) {
          const ask = lang === 'tr' ? 'Usta burada ne oynadı?' : 'What did the master play here?';
          b.setComment(ask);
          prompts++;
        }
        assert.equal(b.move(san, { strict: true }).san, san);
        if (q) b.setComment(q[lang]);
      }
      // Wrap only the move text. chess.js maxWidth may join a move number
      // to the preceding SAN token when a long comment breaks the line.
      const [tags, body] = b.pgn().split('\n\n');
      const pgn = tags + '\n\n' + body.replace(/(.{1,78}) +/gu, '$1\n').trim();
      const copy = new Chess();
      copy.loadPgn(pgn);
      assert.deepEqual(copy.history(), line);
      assert.equal(copy.getComments().length, 2 * game.questions.length);
      collection.push(pgn);
    }
  }
  mkdirSync(join(output, lang), { recursive: true });
  writeFileSync(join(output, lang, 'models.pgn'), collection.join('\n\n') + '\n');
  console.log(lang, collection.length, 'games,', prompts, 'decisions');
}
