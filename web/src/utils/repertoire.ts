import { Chess } from 'chess.js';
import { normFen } from '../hooks/useOpening.ts';
import type { RepertoireEntry } from '../storage/idb.ts';

export type Sm2Quality = 0 | 3 | 4 | 5;

export interface PrepDeviation {
  ply: number;
  moveNumber: number;
  color: 'w' | 'b';
  fenBefore: string;
  playedSan: string;
  playedUci: string;
  expectedSan: string;
  expectedUci: string;
  openingName?: string;
  whoDeviated: 'user' | 'opponent';
}

export function createRepertoireEntry(params: {
  color: 'w' | 'b';
  fenBefore: string;
  uci: string;
  san: string;
  fenAfter: string;
  openingName?: string;
  note?: string;
  leadIn?: string[];
  nowMs?: number;
}): RepertoireEntry {
  const now = params.nowMs ?? Date.now();
  const normFenBefore = normFen(params.fenBefore);
  return {
    id: `${params.color}|${normFenBefore}|${params.uci}`,
    color: params.color,
    fenBefore: params.fenBefore,
    normFenBefore,
    uci: params.uci,
    san: params.san,
    fenAfter: params.fenAfter,
    ...(params.openingName ? { openingName: params.openingName } : {}),
    ...(params.note ? { note: params.note } : {}),
    leadIn: params.leadIn,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    lapses: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function reviewSm2Card(
  entry: RepertoireEntry,
  quality: Sm2Quality,
  nowMs = Date.now()
): RepertoireEntry {
  let repetitions = entry.repetitions;
  let intervalDays = entry.intervalDays;
  let lapses = entry.lapses;
  let easeFactor = entry.easeFactor;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else {
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    }
    const diff = 5 - quality;
    const efDelta = 0.1 - diff * (0.08 + diff * 0.02);
    easeFactor = Math.max(1.3, Number((easeFactor + efDelta).toFixed(2)));
  }

  return {
    ...entry,
    easeFactor,
    intervalDays,
    repetitions,
    lapses,
    dueAt: nowMs + intervalDays * 86_400_000,
    updatedAt: nowMs,
  };
}

export function importPgnIntoRepertoire(
  pgn: string,
  color: 'w' | 'b',
  maxPlies = 20,
  openingName?: string,
  nowMs = Date.now()
): RepertoireEntry[] {
  const clean = pgn.trim();
  if (!clean) return [];

  const source = new Chess();
  try {
    source.loadPgn(clean);
  } catch {
    return [];
  }

  const headers = source.getHeaders();
  const initialFen = headers.FEN;
  const lineOpening = openingName || headers.Opening || undefined;
  const replay = initialFen ? new Chess(initialFen) : new Chess();
  const hist = source.history({ verbose: true }).slice(0, maxPlies);

  const out: RepertoireEntry[] = [];
  for (const [idx,h] of hist.entries()) {
    const fenBefore = replay.fen();
    replay.move(h);
    const fenAfter = replay.fen();
    if (h.color === color) {
      out.push(
        createRepertoireEntry({
          color,
          leadIn: hist.slice(Math.max(0, idx - 2), idx).map(m => m.before),
          fenBefore,
          uci: `${h.from}${h.to}${h.promotion ?? ''}`,
          san: h.san,
          fenAfter,
          openingName: lineOpening,
          nowMs,
        })
      );
    }
  }
  return out;
}

export function findPrepDeviation(
  pgn: string,
  repertoire: RepertoireEntry[],
  userColor: 'w' | 'b',
  initialFen?: string
): PrepDeviation | null {
  if (!pgn || repertoire.length === 0) return null;

  const byPos = new Map<string, RepertoireEntry[]>();
  for (const entry of repertoire) {
    if (entry.color !== userColor) continue;
    const list = byPos.get(entry.normFenBefore) ?? [];
    list.push(entry);
    byPos.set(entry.normFenBefore, list);
  }
  if (byPos.size === 0) return null;

  const source = new Chess();
  try {
    source.loadPgn(pgn);
  } catch {
    return null;
  }

  const startFen = initialFen || source.getHeaders().FEN;
  const replay = startFen ? new Chess(startFen) : new Chess();
  const hist = source.history({ verbose: true });

  let matchedUserMoves = 0;
  let lastBookOpening: string | undefined;

  for (let i = 0; i < hist.length && i < 30; i++) {
    const h = hist[i];
    const fenBefore = replay.fen();
    const nFen = normFen(fenBefore);
    const uci = `${h.from}${h.to}${h.promotion ?? ''}`;
    const candidates = byPos.get(nFen);

    if (h.color === userColor) {
      if (candidates && candidates.length > 0) {
        const hit = candidates.find((c) => c.uci === uci);
        if (hit) {
          matchedUserMoves++;
          if (hit.openingName) lastBookOpening = hit.openingName;
        } else {
          return {
            ply: i + 1,
            moveNumber: Math.ceil((i + 1) / 2),
            color: userColor,
            fenBefore,
            playedSan: h.san,
            playedUci: uci,
            expectedSan: candidates[0].san,
            expectedUci: candidates[0].uci,
            openingName: candidates[0].openingName || lastBookOpening,
            whoDeviated: 'user',
          };
        }
      } else if (matchedUserMoves > 0 && i > 0) {
        const prev = hist[i - 1];
        return {
          ply: i,
          moveNumber: Math.ceil(i / 2),
          color: prev.color,
          fenBefore: prev.before,
          playedSan: prev.san,
          playedUci: `${prev.from}${prev.to}${prev.promotion ?? ''}`,
          expectedSan: h.san,
          expectedUci: uci,
          openingName: lastBookOpening,
          whoDeviated: 'opponent',
        };
      }
    }

    replay.move(h);
  }

  return null;
}
