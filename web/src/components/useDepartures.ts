import { useState, useEffect } from 'react';
import type { StoredGameRecord } from '../storage/idb';
import { courseDeviation, type Deviation } from '../utils/courseDeviation';
// Yield between batches so importing a large archive never blocks navigation.
export function useDepartures(games: Map<string, StoredGameRecord>) {
  const [result, set] = useState<{
    games: typeof games;
    items: (Deviation & { gameId: string; date: string })[];
  }>();
  useEffect(() => {
    const it = games.values(),
      items: (Deviation & { gameId: string; date: string })[] = [];
    let timer = window.setTimeout(batch);
    function batch() {
      const deadline = performance.now() + 10;
      do {
        const { value: g, done } = it.next();
        if (done) {
          set({ games, items });
          return;
        }
        const d = courseDeviation(g.pgn, g.userColor, g.initialFen);
        if (d) items.push({ ...d, gameId: g.id, date: new Date(g.date).toLocaleDateString() });
      } while (performance.now() < deadline);
      timer = window.setTimeout(batch);
    }
    return () => clearTimeout(timer);
  }, [games]);
  return result?.games === games ? result.items : null;
}
