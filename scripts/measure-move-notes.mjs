// Replay every distinct position + move in the shipped ECO lines, counting transpositions once.
import {readFileSync} from 'node:fs';
import {Chess} from 'chess.js';
import {moveNote} from '../web/src/utils/moveNote.ts';
import {openingNotes} from '../web/src/data/openingNotes.ts';
const book=JSON.parse(readFileSync('web/public/openings.json','utf8'));
const samples=new Map();
let full=0, partial=0;
for (const {line} of Object.values(book)) {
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
      samples.set(key,tr ? openingNotes[key]?'authored':'rule':'none');
    }
    if(samples.get(key)!=='none') covered++;
  }
  if (covered) partial++;
  if (covered===moves.length) full++;
}
const counts={};
for(const value of samples.values())counts[value]=(counts[value]??0)+1;
console.log({lines:Object.keys(book).length,partial,full,unique:samples.size,counts});
