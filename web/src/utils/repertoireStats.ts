import { State } from 'ts-fsrs';
import type { RepertoireEntry } from '../storage/idb.ts';
export { State };

const START_NORM_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

export interface RepertoireMaturityBucket {
  total: number;
  positions: number;
  newCards: number;
  learning: number;
  mature: number;
  due: number;
  lapsesTotal: number;
}

export interface RepertoireMaturitySummary extends RepertoireMaturityBucket {
  byColor: {
    w: RepertoireMaturityBucket;
    b: RepertoireMaturityBucket;
  };
}

function emptyBucket(): RepertoireMaturityBucket {
  return {
    total: 0,
    positions: 0,
    newCards: 0,
    learning: 0,
    mature: 0,
    due: 0,
    lapsesTotal: 0,
  };
}

function isMatureEntry(entry: RepertoireEntry): boolean {
  if (entry.memory) {
    return entry.memory.state === State.Review && entry.memory.scheduled_days >= 21;
  }
  return entry.intervalDays >= 21;
}

function isNewEntry(entry: RepertoireEntry): boolean {
  if (entry.memory) {
    return entry.memory.state === State.New;
  }
  return entry.repetitions === 0 && entry.intervalDays === 0;
}

function normFour(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

/** Summarizes FSRS maturity buckets (`new`, `learning`, `mature`, `due`) overall and per color. */
export function summarizeRepertoireMaturity(
  entries: RepertoireEntry[],
  nowMs = Date.now()
): RepertoireMaturitySummary {
  const allPos = new Set<string>();
  const posByColor = { w: new Set<string>(), b: new Set<string>() };
  const all = emptyBucket();
  const byColor = { w: emptyBucket(), b: emptyBucket() };

  for (const entry of entries) {
    const color = entry.color === 'b' ? 'b' : 'w';
    const bucket = byColor[color];
    const posKey = `${color}|${entry.normFenBefore}`;
    allPos.add(posKey);
    posByColor[color].add(posKey);

    all.total += 1;
    bucket.total += 1;
    all.lapsesTotal += entry.lapses || 0;
    bucket.lapsesTotal += entry.lapses || 0;

    if (entry.dueAt <= nowMs) {
      all.due += 1;
      bucket.due += 1;
    }

    if (isNewEntry(entry)) {
      all.newCards += 1;
      bucket.newCards += 1;
    } else if (isMatureEntry(entry)) {
      all.mature += 1;
      bucket.mature += 1;
    } else {
      all.learning += 1;
      bucket.learning += 1;
    }
  }

  all.positions = allPos.size;
  byColor.w.positions = posByColor.w.size;
  byColor.b.positions = posByColor.b.size;

  return {
    ...all,
    byColor,
  };
}

function sanitizeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/"/g, "'").trim();
}

function sanitizeNote(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/\{/g, '(').replace(/\}/g, ')').trim();
}

/**
 * Exports repertoire cards into valid PGN games by reconstructing connected
 * position chains with cycle protection.
 */
export function exportRepertoireToPgn(
  entries: RepertoireEntry[],
  options?: { color?: 'w' | 'b'; site?: string }
): string {
  const filtered = options?.color
    ? entries.filter((e) => e.color === options.color)
    : entries.slice();
  if (filtered.length === 0) return '';

  const site = options?.site ?? 'https://cloudchess.online';
  const producedNorms = new Set<string>();
  const childrenByNorm = new Map<string, RepertoireEntry[]>();

  for (const e of filtered) {
    producedNorms.add(normFour(e.fenAfter));
    const list = childrenByNorm.get(e.normFenBefore) ?? [];
    list.push(e);
    childrenByNorm.set(e.normFenBefore, list);
  }

  // Sort entries deterministically for stable output
  const sortEntries = (list: RepertoireEntry[]) =>
    list.sort((a, b) => a.san.localeCompare(b.san) || a.id.localeCompare(b.id));
  for (const list of childrenByNorm.values()) sortEntries(list);

  // Pick root entries (start position or not produced by another entry in the set)
  const roots = filtered
    .filter((e) => e.normFenBefore === START_NORM_FEN || !producedNorms.has(e.normFenBefore))
    .sort((a, b) => a.fenBefore.localeCompare(b.fenBefore) || a.san.localeCompare(b.san));

  const visitedIds = new Set<string>();
  const games: string[] = [];

  const emitGame = (chain: RepertoireEntry[]) => {
    if (chain.length === 0) return;
    const first = chain[0];
    const startFen = first.fenBefore;
    const isStart = first.normFenBefore === START_NORM_FEN;
    const colorLabel = first.color === 'w' ? 'White' : 'Black';
    const openingName = [...chain].reverse().find((e) => e.openingName)?.openingName;

    const headers: string[] = [
      `[Event "CloudChess Repertoire (${colorLabel})"]`,
      `[Site "${sanitizeHeader(site)}"]`,
      `[White "${first.color === 'w' ? 'You' : 'Opponent'}"]`,
      `[Black "${first.color === 'b' ? 'You' : 'Opponent'}"]`,
      '[Result "*"]',
    ];
    if (openingName) {
      headers.push(`[Opening "${sanitizeHeader(openingName)}"]`);
    }
    if (!isStart) {
      headers.push('[SetUp "1"]');
      headers.push(`[FEN "${sanitizeHeader(startFen)}"]`);
    }

    const tokens: string[] = [];
    let needBlackNum = false;
    for (let i = 0; i < chain.length; i++) {
      const e = chain[i];
      const parts = e.fenBefore.trim().split(/\s+/);
      const turn = parts[1] === 'b' ? 'b' : 'w';
      const moveNum = Number(parts[5]) || 1;
      const gapFromPrev = i > 0 && chain[i - 1].normFenBefore !== undefined && normFour(chain[i - 1].fenAfter) !== e.normFenBefore;

      if (turn === 'w') {
        tokens.push(`${moveNum}. ${e.san}`);
        needBlackNum = false;
      } else {
        if (i === 0 || needBlackNum || gapFromPrev) {
          tokens.push(`${moveNum}... ${e.san}`);
        } else {
          tokens.push(e.san);
        }
        needBlackNum = false;
      }

      if (e.note) {
        const clean = sanitizeNote(e.note);
        if (clean) {
          tokens.push(`{ ${clean} }`);
          if (turn === 'w') needBlackNum = true;
        }
      }
    }
    tokens.push('*');
    games.push(`${headers.join('\n')}\n\n${tokens.join(' ')}`);
  };

  // Walk each root entry into standalone valid PGN lines.
  // Because repertoire stores only the student's moves (every other ply),
  // consecutive entries won't share fenAfter===fenBefore directly; emit each
  // card cleanly as a valid single-move FEN study position unless directly linked.
  const walk = (entry: RepertoireEntry, path: RepertoireEntry[], seenPos: Set<string>) => {
    visitedIds.add(entry.id);
    const nextPath = [...path, entry];
    const afterNorm = normFour(entry.fenAfter);
    const nextKids = (childrenByNorm.get(afterNorm) ?? []).filter(
      (k) => k.color === entry.color && !seenPos.has(k.normFenBefore)
    );
    if (nextKids.length === 0) {
      emitGame(nextPath);
      return;
    }
    for (const kid of nextKids) {
      const nextSeen = new Set(seenPos);
      nextSeen.add(kid.normFenBefore);
      walk(kid, nextPath, nextSeen);
    }
  };

  for (const r of roots) {
    if (visitedIds.has(r.id)) continue;
    walk(r, [], new Set([r.normFenBefore]));
  }
  // Emit any remaining entries caught in an isolated cycle
  for (const e of filtered) {
    if (!visitedIds.has(e.id)) {
      visitedIds.add(e.id);
      emitGame([e]);
    }
  }

  return games.join('\n\n');
}
