import { Chess } from 'chess.js';
import type { StoredGameRecord, PersistedMistakeRecord } from '../storage/idb.ts';

export interface RetryFilter {
  motif?: string;
  severity?: 'all' | 'blunder' | 'mistake_plus';
  color?: 'all' | 'w' | 'b';
  suspendedIds?: Set<string>;
  dueAt?: (card: PersistedMistakeRecord) => number | undefined;
  now?: number;
}

interface RetrySourceMeta {
  sourceGameId?: string;
  sourcePgn?: string;
  sourceInitialFen?: string;
  sourceWhite?: string;
  sourceBlack?: string;
  sourceResult?: string;
  sourceOpponent?: string;
  sourceDate?: string;
}

export function retryPositions(games: StoredGameRecord[], phase: string, limit = 12, filter: RetryFilter = {}) {
  const now = filter.now ?? Date.now();
  const seen = new Map<string, PersistedMistakeRecord & RetrySourceMeta & { count: number }>();
  const counts = new Map<string, number>();
  for (const game of games) {
    const inGame = new Set<string>();
    const oppName = game.userColor === 'w' ? game.blackName : game.whiteName;
    const meta: RetrySourceMeta = {
      sourceGameId: game.id,
      sourcePgn: game.pgn,
      sourceInitialFen: game.initialFen,
      sourceWhite: game.whiteName,
      sourceBlack: game.blackName,
      sourceResult: game.result,
      sourceOpponent: oppName,
      sourceDate: game.date,
    };
    for (const m of game.analysisSummary?.mistakes ?? []) {
      if (m.color !== game.userColor || !m.bestMoveUci || !m.fenBefore || (phase && m.phase !== phase)) continue;
      if (filter.color && filter.color !== 'all' && m.color !== filter.color) continue;
      if (filter.severity === 'blunder' && m.classification !== 'Blunder' && m.classification !== 'Miss') continue;
      if (filter.severity === 'mistake_plus' && m.classification === 'Inaccuracy') continue;
      if (filter.motif && m.motif !== filter.motif) continue;
      const cardId = `${m.fenBefore.split(' ', 4).join(' ')}:${m.bestMoveUci}`;
      if (filter.suspendedIds?.has(cardId)) continue;
      if (filter.dueAt && (filter.dueAt(m) ?? Infinity) > now) continue;
      const key = m.fenBefore.split(' ',4).join(' ');
      if (inGame.has(key)) continue;
      inGame.add(key);
      const old = seen.get(key);
      const count = (old?.count ?? 0) + 1;
      const keepOld = Boolean(old && old.winDrop > m.winDrop);
      seen.set(key, { ...(keepOld ? old! : { ...m, ...meta }), count });
      if (m.motif) counts.set(m.motif, (counts.get(m.motif) ?? 0) + 1);
    }
  }
  const frequency = (m: PersistedMistakeRecord) => counts.get(m.motif || '') ?? 0;
  const sorted = [...seen.values()].sort((a,b) =>
    (filter.dueAt?.(a) ?? 0) - (filter.dueAt?.(b) ?? 0) ||
    b.count-a.count || frequency(b)-frequency(a) || b.winDrop-a.winDrop);
  const output = [];
  for (const entry of sorted) {
    try {
      const board = new Chess(entry.fenBefore);
      if (board.turn() !== entry.color) continue;
      const best = board.move(entry.bestMoveUci);
      if (best.lan !== entry.bestMoveUci || best.san === entry.playedSan) continue;
      const line = [best];
      if (Array.isArray(entry.pvSan) && entry.pvSan[0] === best.san) {
        for (const san of entry.pvSan.slice(1,5)) {
          if (board.isGameOver() || typeof san !== 'string') break;
          try {
            const move = board.move(san,{strict:true});
            if (move.san !== san) break;
            line.push(move);
          } catch { break; }
        }
        if (line.length % 2 === 0) line.pop();
      }
      output.push({...entry,bestMoveSan:best.san,line});
      if (output.length >= limit) break;
    } catch { /* Skip outdated or corrupt game summaries. */ }
  }
  return output;
}
