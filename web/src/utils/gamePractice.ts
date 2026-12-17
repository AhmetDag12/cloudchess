import { Chess } from 'chess.js';
import type { RepertoireEntry, StoredGameRecord } from '../storage/idb.ts';
import { extractOpeningPlies } from './openingExplorer.ts';
import { normFen } from './pgnParser.ts';
import { createRepertoireEntry } from './repertoire.ts';

export interface PracticePosition {
  targets: RepertoireEntry[];
  played: string;
  games: number;
  loss?: number;
}

// Inputs are the same newest-first snapshot and player filter as My Games.
export function practiceFromGames(
  games: StoredGameRecord[], repertoire: RepertoireEntry[], side: 'w' | 'b' | 'both',
) {
  const book = new Map<string, RepertoireEntry[]>();
  for (const entry of repertoire) {
    const group = book.get(entry.normFenBefore) ?? [];
    group.push(entry);
    book.set(entry.normFenBefore, group);
  }

  const positions = new Map<string, PracticePosition>();
  let eligible = 0;
  let analyzed = 0;
  for (const game of games.slice(0, 200)) {
    const color = game.userColor;
    if (!color || (side !== 'both' && side !== color)) continue;
    if (!['1-0', '0-1', '1/2-1/2'].includes(game.result)) continue;
    const line = extractOpeningPlies(game);
    if (!line.length) continue;
    eligible++;
    if (game.analysisSummary) analyzed++;
    const seen = new Set<string>();
    for (const [i, move] of line.entries()) {
      if (move.color !== color || seen.has(move.normFen)) continue;
      seen.add(move.normFen);
      const saved = book.get(move.normFen)?.filter(e => e.color === color) ?? [];
      if (saved.some(e => e.uci === move.uci)) continue;
      // A historical deviation must not repeatedly pull a reviewed card forward.
      if (saved.some(e => e.memory?.last_review &&
        !(Date.parse(game.date) > e.memory.last_review.getTime()))) continue;

      const mistake = game.analysisSummary?.mistakes.find(m =>
        m.color === color && m.ply === i + 1 && m.playedSan === move.san &&
        normFen(m.fenBefore) === move.normFen && Number.isFinite(m.cpLoss) && m.cpLoss >= 100
      );
      if (!saved.length && !mistake) continue;
      const leadIn = line.slice(Math.max(0, i - 2), i).map(m => m.fen);
      const targets: RepertoireEntry[] = saved.map(e => ({ ...e, leadIn: e.leadIn ?? leadIn }));
      if (!targets.length && mistake) {
        try {
          const best = new Chess(move.fen).move(mistake.bestMoveUci);
          if (best.lan !== mistake.bestMoveUci || best.lan === move.uci) continue;
          targets.push(createRepertoireEntry({
            color, fenBefore: move.fen, fenAfter: best.after, san: best.san, uci: best.lan,
            openingName: game.analysisSummary?.openingName || game.opening, leadIn,
          }));
        } catch {
          continue;
        }
      }
      const prev = positions.get(move.normFen);
      if (prev) prev.games++;
      else positions.set(move.normFen, { targets, played: move.san, games: 1, loss: mistake?.cpLoss });
    }
  }
  const ranked = [...positions.values()].sort((a,b) => b.games - a.games || (b.loss ?? 0) - (a.loss ?? 0));
  return { eligible, analyzed, ranked };
}
