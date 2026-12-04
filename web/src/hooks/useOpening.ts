import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';

export interface OpeningInfo {
  eco: string;
  name: string;
}

let cache: Record<string, OpeningInfo> | null = null;
let inflight: Promise<Record<string, OpeningInfo>> | null = null;

export async function loadOpeningsDict(): Promise<Record<string, OpeningInfo>> {
  if (cache) return cache;
  if (!inflight) {
    inflight = fetch('/openings.json')
      .then(async (res) => (res.ok ? ((await res.json()) as Record<string, OpeningInfo>) : {}))
      .catch(() => ({}))
      .then((dict) => {
        cache = dict;
        return dict;
      });
  }
  return inflight;
}

export function normFen(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function useOpening(pgn: string): OpeningInfo | null {
  const [opening, setOpening] = useState<OpeningInfo | null>(null);

  useEffect(() => {
    let active = true;
    loadOpeningsDict().then((dict) => {
      if (!active) return;
      const chess = new Chess();
      if (pgn) {
        try {
          chess.loadPgn(pgn);
        } catch {
          setOpening(null);
          return;
        }
      }
      const headers = chess.getHeaders();
      if (headers.FEN) {
        setOpening(dict[normFen(headers.FEN)] ?? null);
        return;
      }

      // chess.js verbose geçmişi her hamlenin sonrasındaki FEN'i (after) zaten içerir:
      // ikinci bir tekrar oynatmaya gerek yok. Açılış kitabı ~40 yarı-hamleden sonra biter.
      const history = chess.history({ verbose: true });
      let lastMatched: OpeningInfo | null = null;
      const limit = Math.min(history.length, 40);
      for (let i = 0; i < limit; i++) {
        const match = dict[normFen(history[i].after)];
        if (match) lastMatched = match;
      }
      setOpening(lastMatched);
    });
    return () => {
      active = false;
    };
  }, [pgn]);

  return opening;
}
