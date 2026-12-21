import { Chess } from 'chess.js';
import type { RepertoireEntry, StoredGameRecord } from '../storage/idb.ts';
import { extractOpeningPlies } from './openingExplorer.ts';
import { normFen } from './pgnParser.ts';

const start = normFen(new Chess().fen());

interface Decision {
  position: string;
  color: 'w' | 'b';
  line: string[];
  saved: string[];
  played: Map<string, number>;
  games: number;
}

// Count each decision once per game, even if the players repeat a position.
export function repertoireCoverage(games: StoredGameRecord[], entries: RepertoireEntry[], side: 'w' | 'b' | 'both') {
  const book = new Map<string, Map<string,string>>();
  for (const entry of entries) {
    const key = entry.color + '|' + entry.normFenBefore;
    const options = book.get(key) ?? new Map<string,string>();
    options.set(entry.uci, entry.san);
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
        saved:[...(saved?.values() ?? [])], played:new Map<string,number>(), games:0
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
