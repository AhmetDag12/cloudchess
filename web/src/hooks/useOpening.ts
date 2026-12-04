import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';

export interface OpeningInfo {
  eco: string;
  name: string;
}

let cache: Record<string, OpeningInfo> | null = null;

async function loadOpenings(): Promise<Record<string, OpeningInfo>> {
  if (!cache) {
    try {
      const res = await fetch('/openings.json');
      cache = res.ok ? await res.json() : {};
    } catch {
      cache = {};
    }
  }
  return cache!;
}

function normFen(fen: string) {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function useOpening(pgn: string): OpeningInfo | null {
  const [opening, setOpening] = useState<OpeningInfo | null>(null);

  useEffect(() => {
    let active = true;
    loadOpenings().then((dict) => {
      if (!active) return;
      const chess = new Chess();
      if (pgn) {
        try {
          chess.loadPgn(pgn);
        } catch {
          return;
        }
      }
      const history = chess.history();

      const replay = new Chess();
      let lastMatched: OpeningInfo | null = null;

      for (const san of history) {
        replay.move(san);
        const match = dict[normFen(replay.fen())];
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
