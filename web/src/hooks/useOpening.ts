import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { normFen } from '../utils/pgnParser.ts';
export { normFen };

export interface OpeningInfo {
  eco: string;
  name: string;
  line?: string;
}

let cache: Record<string, OpeningInfo> | null = null;
let inflight: Promise<Record<string, OpeningInfo>> | null = null;

export async function loadOpeningsDict(): Promise<Record<string, OpeningInfo>> {
  if (cache) return cache;
  if (!inflight) {
    inflight = fetch('/openings.json')
      .then(async (res) => {
        if (!res.ok) throw new Error('openings.json unavailable');
        const dict = (await res.json()) as Record<string, OpeningInfo>;
        if (dict && Object.keys(dict).length > 0) {
          cache = dict;
        } else {
          inflight = null;
        }
        return dict ?? {};
      })
      .catch(() => {
        inflight = null;
        return {};
      });
  }
  return inflight;
}

export function detectOpeningFromPgn(
  pgn: string,
  dict: Record<string, OpeningInfo>,
  maxPlies = 24
): OpeningInfo | null {
  if (!pgn) return null;
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    return null;
  }
  const headers = chess.getHeaders();
  if (headers.FEN) {
    return dict[normFen(headers.FEN)] ?? null;
  }

  const history = chess.history({ verbose: true });
  let lastMatched: OpeningInfo | null = null;
  const limit = Math.min(history.length, maxPlies);
  for (let i = 0; i < limit; i++) {
    const match = dict[normFen(history[i].after)];
    if (match) lastMatched = match;
  }
  return lastMatched;
}

export function useOpening(pgn: string): OpeningInfo | null {
  const [opening, setOpening] = useState<OpeningInfo | null>(null);

  useEffect(() => {
    let active = true;
    loadOpeningsDict().then((dict) => {
      if (!active) return;
      setOpening(detectOpeningFromPgn(pgn, dict, 40));
    });
    return () => {
      active = false;
    };
  }, [pgn]);

  return opening;
}
