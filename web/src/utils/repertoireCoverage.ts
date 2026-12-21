import { Chess } from 'chess.js';
import type { RepertoireEntry, StoredGameRecord } from '../storage/idb.ts';
import { extractOpeningPlies } from './openingExplorer.ts';
import { createRepertoireEntry } from './repertoire.ts';
import type { PracticePosition } from './gamePractice.ts';
import { normFen } from './pgnParser.ts';

const start = normFen(new Chess().fen());

export interface Decision {
  targets: RepertoireEntry[];
  position: string;
  color: 'w' | 'b';
  line: string[];
  saved: string[];
  played: Map<string, number>;
  games: number;
}

// Count each decision once per game, even if the players repeat a position.
export function repertoireCoverage(games: StoredGameRecord[], entries: RepertoireEntry[], side: 'w' | 'b' | 'both') {
  const book = new Map<string, Map<string,RepertoireEntry>>();
  for (const entry of entries) {
    const key = entry.color + '|' + entry.normFenBefore;
    const options = book.get(key) ?? new Map<string,RepertoireEntry>();
    options.set(entry.uci, entry);
    book.set(key, options);
  }
  let eligible = 0;
  let matched = 0;
  let different = 0;
  let missing = 0;
  const decisions = new Map<string, Decision>();
  for (const game of games.slice(0,200)) {
    const color = game.userColor;
    if ((color !== 'w' && color !== 'b') || (side !== 'both' && side !== color)) continue;
    if (!['1-0','0-1','1/2-1/2'].includes(game.result)) continue;
    const moves = extractOpeningPlies(game);
    if (moves[0]?.normFen !== start) continue;
    const seen = new Set<string>();
    for (const [i,move] of moves.entries()) {
      if (move.color !== color || seen.has(move.normFen)) continue;
      seen.add(move.normFen);
      const key = color + '|' + move.normFen;
      const saved = book.get(key);
      if (saved?.has(move.uci)) {
        matched++;
        continue;
      }
      if (saved) different++;
      else missing++;
      const row = decisions.get(key) ?? {
        position:move.normFen, color, line:moves.slice(0,i).map(m => m.san),
        targets:[...(saved?.values() ?? [])], saved:[...(saved?.values() ?? [])].map(e => e.san), played:new Map<string,number>(), games:0
      };
      row.games++;
      row.played.set(move.san, (row.played.get(move.san) ?? 0) + 1);
      decisions.set(key,row);
    }
    if (seen.size) eligible++;
  }
  const rows = [...decisions.values()].sort((a,b) => b.games - a.games || a.line.length - b.line.length);
  return {eligible, matched, different, missing, total: matched + different + missing,
    gaps:rows.filter(r => !r.saved.length), deviations:rows.filter(r => r.saved.length)};
}

export function coveragePractice(rows: Decision[]): PracticePosition[] {
  return rows.filter(row => row.targets.length > 0).slice(0,10).map(row => ({
    targets:row.targets,
    played:[...row.played.keys()].join(' / '),
    games:row.games
  }));
}

// Replay the actual path, including the empty line at White's first move.
export function coverageEntry(row: Decision, san: string): RepertoireEntry {
  if (!row.played.has(san)) throw new Error('Move absent from game sample');
  const board = new Chess();
  const leadIn = row.line.map(move => board.move(move, {strict:true}).before).slice(-2);
  if (board.turn() !== row.color || normFen(board.fen()) !== row.position) {
    throw new Error('Mismatched opening position');
  }
  const move = board.move(san, {strict:true});
  return createRepertoireEntry({color:row.color, fenBefore:move.before, fenAfter:move.after,
    uci:move.lan, san:move.san, leadIn});
}
