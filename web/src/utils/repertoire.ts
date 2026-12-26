import { Chess } from 'chess.js';
import { normFen } from '../hooks/useOpening.ts';
import type { RepertoireEntry } from '../storage/idb.ts';
import {
  parsePgnCommands,
  stripPgnCommands,
  type BoardAnnotationShape,
} from './variationTree.ts';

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
  opponentNote?: string;
  folder?: string;
  tags?: string[];
  shapes?: BoardAnnotationShape[];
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
    ...(params.opponentNote ? { opponentNote: params.opponentNote } : {}),
    ...(params.folder ? { folder: params.folder } : {}),
    ...(params.tags && params.tags.length > 0 ? { tags: params.tags } : {}),
    ...(params.shapes && params.shapes.length > 0 ? { shapes: params.shapes } : {}),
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

function splitPgnGames(raw: string): string[] {
  const clean = raw.trim();
  if (!clean) return [];
  const chunks = clean.split(/(?:\r?\n){2,}(?=\[Event\s)/);
  if (chunks.length > 1) return chunks.map((c) => c.trim()).filter(Boolean);
  return [clean];
}

const REPERTOIRE_NAG_MAP: Record<string, string> = {
  '$1': '!',
  '$2': '?',
  '$3': '!!',
  '$4': '??',
  '$5': '!?',
  '$6': '?!',
};

function parseSinglePgnWithVariations(
  chunk: string,
  color: 'w' | 'b',
  maxPlies: number,
  openingName?: string,
  nowMs = Date.now(),
  openingDict?: Record<string, { eco?: string; name: string }>,
  folder?: string
): RepertoireEntry[] {
  const headers: Record<string, string> = {};
  const headerRe = /^\[([A-Za-z0-9_]+)\s+"([^"]*)"\]\s*$/gm;
  let hm: RegExpExecArray | null;
  while ((hm = headerRe.exec(chunk)) !== null) {
    headers[hm[1]] = hm[2];
  }
  const startFen = headers.FEN;
  const baseOpening = openingName || headers.Opening || undefined;
  const body = chunk.replace(/^\[[^\]]*\]\s*$/gm, ' ');

  const tokenRe = /\{([^}]*)\}|;([^\r\n]*)|\((?=)|\)(?=)|\$\d+|\d+\.+|1-0|0-1|1\/2-1\/2|\*|[^\s(){}]+/g;
  const out: RepertoireEntry[] = [];
  const stack: Array<{
    fen: string;
    prevFen: string;
    ply: number;
    recentFens: string[];
    detectedOpening?: string;
    pendingOpponentNote?: string;
  }> = [];

  let board: Chess;
  try {
    board = startFen ? new Chess(startFen) : new Chess();
  } catch {
    return [];
  }
  let prevFen = board.fen();
  let recentFens: string[] = [];
  let detectedOpening = baseOpening;
  let pendingOpponentNote: string | undefined;
  let ply = 0;
  let lastEntryIndex = -1;
  let lastMoveWasOpponent = false;
  let tm: RegExpExecArray | null;
  const plyCap = maxPlies > 0 ? maxPlies : Infinity;

  while ((tm = tokenRe.exec(body)) !== null) {
    const tok = tm[0];
    if (tm[1] !== undefined) {
      const rawComment = tm[1];
      const cmds = parsePgnCommands(rawComment);
      const note = stripPgnCommands(rawComment);
      if (lastEntryIndex >= 0 && out[lastEntryIndex]) {
        const cur = out[lastEntryIndex];
        out[lastEntryIndex] = {
          ...cur,
          ...(note && !cur.note ? { note } : {}),
          ...(cmds.shapes.length > 0 && !cur.shapes?.length ? { shapes: cmds.shapes } : {}),
        };
      } else if (lastMoveWasOpponent && note) {
        pendingOpponentNote = note;
      }
      continue;
    }
    if (tm[2] !== undefined) continue;
    if (tok === '(') {
      // Start variation from the position BEFORE the last move played.
      stack.push({
        fen: board.fen(),
        prevFen,
        ply,
        recentFens: [...recentFens],
        detectedOpening,
        pendingOpponentNote,
      });
      try {
        board = new Chess(prevFen);
        ply = Math.max(0, ply - 1);
        recentFens = recentFens.slice(0, -1);
      } catch {
        // keep current board on error
      }
      lastEntryIndex = -1;
      lastMoveWasOpponent = false;
      pendingOpponentNote = undefined;
      continue;
    }
    if (tok === ')') {
      const saved = stack.pop();
      if (saved) {
        try {
          board = new Chess(saved.fen);
          prevFen = saved.prevFen;
          ply = saved.ply;
          recentFens = saved.recentFens;
          detectedOpening = saved.detectedOpening;
          pendingOpponentNote = saved.pendingOpponentNote;
        } catch {
          // ignore
        }
      }
      lastEntryIndex = -1;
      lastMoveWasOpponent = false;
      continue;
    }
    if (tok.startsWith('$')) {
      const glyph = REPERTOIRE_NAG_MAP[tok];
      if (glyph && lastEntryIndex >= 0 && out[lastEntryIndex]) {
        const cur = out[lastEntryIndex];
        if (!cur.note?.startsWith(glyph)) {
          out[lastEntryIndex] = {
            ...cur,
            note: cur.note ? `${glyph} ${cur.note}` : glyph,
          };
        }
      }
      continue;
    }
    if (/^\d+\.+$/.test(tok) || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) {
      continue;
    }

    // Attempt SAN move (allowing optional trailing !/? annotations)
    const nagSuffix = tok.match(/([!?]+)$/)?.[1] ?? '';
    const san = tok.replace(/[!?]+$/, '');
    if (!san) continue;
    if (ply >= plyCap) {
      // Keep scanning in case a ')' returns to a shallower branch.
      lastEntryIndex = -1;
      lastMoveWasOpponent = false;
      continue;
    }
    try {
      const beforeFen = board.fen();
      const leadIn = recentFens.slice(-2);
      const moved = board.move(san, { strict: true });
      if (!moved) {
        lastEntryIndex = -1;
        lastMoveWasOpponent = false;
        continue;
      }
      prevFen = beforeFen;
      recentFens = [...recentFens.slice(-2), beforeFen];
      ply += 1;
      if (!baseOpening && openingDict) {
        const hit = openingDict[normFen(moved.after)];
        if (hit?.name) {
          detectedOpening = hit.eco ? `${hit.eco} ${hit.name}` : hit.name;
        }
      }
      if (moved.color === color) {
        out.push(
          createRepertoireEntry({
            color,
            leadIn: leadIn.length > 0 ? leadIn : undefined,
            fenBefore: beforeFen,
            uci: `${moved.from}${moved.to}${moved.promotion ?? ''}`,
            san: moved.san,
            fenAfter: moved.after,
            openingName: detectedOpening,
            ...(nagSuffix ? { note: nagSuffix } : {}),
            ...(pendingOpponentNote ? { opponentNote: pendingOpponentNote } : {}),
            ...(folder ? { folder } : {}),
            nowMs,
          })
        );
        lastEntryIndex = out.length - 1;
        lastMoveWasOpponent = false;
        pendingOpponentNote = undefined;
      } else {
        lastEntryIndex = -1;
        lastMoveWasOpponent = true;
        pendingOpponentNote = undefined;
      }
    } catch {
      lastEntryIndex = -1;
      lastMoveWasOpponent = false;
    }
  }

  return out;
}

/**
 * Parses single or multi-game PGN pastes including nested `(...)` variations,
 * `[%cal]`/`[%csl]` arrows, NAGs, opponent move notes, and move comments into
 * deduplicated repertoire cards for `color`.
 */
export function importMultiPgnIntoRepertoire(
  rawPgn: string,
  color: 'w' | 'b',
  maxPlies = 20,
  openingName?: string,
  nowMs = Date.now(),
  openingDict?: Record<string, { eco?: string; name: string }>,
  folder?: string
): RepertoireEntry[] {
  const games = splitPgnGames(rawPgn);
  if (games.length === 0) return [];

  const dedup = new Map<string, RepertoireEntry>();
  for (const chunk of games) {
    const parsed = parseSinglePgnWithVariations(
      chunk,
      color,
      maxPlies,
      openingName,
      nowMs,
      openingDict,
      folder
    );
    for (const entry of parsed) {
      const existing = dedup.get(entry.id);
      if (!existing) {
        dedup.set(entry.id, entry);
      } else {
        const merged: RepertoireEntry = {
          ...existing,
          ...(!existing.note && entry.note ? { note: entry.note } : {}),
          ...(!existing.opponentNote && entry.opponentNote ? { opponentNote: entry.opponentNote } : {}),
          ...(!existing.shapes?.length && entry.shapes?.length ? { shapes: entry.shapes } : {}),
          ...(!existing.folder && entry.folder ? { folder: entry.folder } : {}),
          ...(!existing.leadIn?.length && entry.leadIn?.length ? { leadIn: entry.leadIn } : {}),
          ...(!existing.openingName && entry.openingName ? { openingName: entry.openingName } : {}),
        };
        dedup.set(entry.id, merged);
      }
    }
  }
  return Array.from(dedup.values());
}

