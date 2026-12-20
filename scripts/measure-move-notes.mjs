// Replay every distinct position + move in the shipped ECO lines, counting transpositions once.
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import {moveNote} from '../web/src/utils/moveNote.ts';
import {openingNotes} from '../web/src/data/openingNotes.ts';
const book=JSON.parse(readFileSync('web/public/openings.json','utf8'));
const samples=new Map();
let full=0, partial=0;
const listNone = process.argv.includes('--list-none');
const listPartial = process.argv.includes('--list-partial');
const noneEntries = [];
const partialEntries = [];
for (const [id, {line, name}] of Object.entries(book)) {
  const game=new Chess();
  let covered=0;
  const moves=line.split(' ');
  for (const san of moves) {
    const m=game.move(san);
    const key=m.before.split(' ',4).join(' ')+' '+m.lan;
    if (!samples.has(key)) {
      const tr=moveNote(m.before,m.san,m.after,false);
      const en=moveNote(m.before,m.san,m.after,true);
      if (Boolean(tr)!==Boolean(en)) throw Error(line);
      const kind=tr ? openingNotes[key]?'authored':'rule':'none';
      samples.set(key,kind);
      if (listNone && kind==='none') {
        noneEntries.push({key, san: m.san, piece: m.piece, from: m.from, to: m.to, id, name, line});
      }
    }
    if(samples.get(key)!=='none') covered++;
  }
  if (covered) partial++;
  if (covered===moves.length) full++;
  else if (listPartial) partialEntries.push({id, name, covered, total: moves.length, line});
}
const counts={};
for(const value of samples.values())counts[value]=(counts[value]??0)+1;
console.log({lines:Object.keys(book).length,partial,full,unique:samples.size,counts});
if (listNone) {
  for (const e of noneEntries) console.log(`NONE ${e.piece} ${e.from}->${e.to} (${e.san}) | ${e.key} | ${e.id} ${e.name} | ${e.line}`);
}
if (listPartial) {
  for (const e of partialEntries) console.log(`PARTIAL ${e.covered}/${e.total} | ${e.id} ${e.name} | ${e.line}`);
}
