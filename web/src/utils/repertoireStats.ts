import { Chess } from 'chess.js';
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

interface ExportEdge {
  san: string;
  fenBefore: string;
  fenAfter: string;
  note?: string;
  entryId?: string;
  openingName?: string;
  children: ExportEdge[];
}

function formatMoveToken(fenBefore: string, san: string, forceBlackNum: boolean): { text: string; turn: 'w' | 'b' } {
  const parts = fenBefore.trim().split(/\s+/);
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const moveNum = Number(parts[5]) || 1;
  if (turn === 'w') {
    return { text: `${moveNum}. ${san}`, turn };
  }
  return { text: forceBlackNum ? `${moveNum}... ${san}` : san, turn };
}

function renderExportEdges(edges: ExportEdge[], forceBlackNum: boolean): string {
  if (edges.length === 0) return '';
  const [main, ...alts] = edges;
  const parts: string[] = [];
  const tok = formatMoveToken(main.fenBefore, main.san, forceBlackNum);
  parts.push(tok.text);

  let nextForceBlack = false;
  if (main.note) {
    const clean = sanitizeNote(main.note);
    if (clean) {
      parts.push(`{ ${clean} }`);
      if (tok.turn === 'w') nextForceBlack = true;
    }
  }

  for (const alt of alts) {
    const rav = renderExportEdges([alt], true);
    if (rav) {
      parts.push(`( ${rav} )`);
      if (tok.turn === 'w') nextForceBlack = true;
    }
  }

  if (main.children.length > 0) {
    const tail = renderExportEdges(main.children, nextForceBlack);
    if (tail) parts.push(tail);
  }
  return parts.join(' ');
}

function findLastOpening(edge: ExportEdge): string | undefined {
  let found = edge.openingName;
  for (const child of edge.children) {
    const sub = findLastOpening(child);
    if (sub) found = sub;
  }
  return found;
}

/**
 * Exports repertoire cards into valid PGN games by reconstructing connected
 * multi-move lines (bridging 1-ply opponent replies) with RAV variations and cycle protection.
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
  const childrenByNorm = new Map<string, RepertoireEntry[]>();
  const producedNorms = new Set<string>();

  for (const e of filtered) {
    producedNorms.add(normFour(e.fenAfter));
    const list = childrenByNorm.get(e.normFenBefore) ?? [];
    list.push(e);
    childrenByNorm.set(e.normFenBefore, list);
  }

  const sortEntries = (list: RepertoireEntry[]) =>
    list.sort((a, b) => a.san.localeCompare(b.san) || a.id.localeCompare(b.id));
  for (const list of childrenByNorm.values()) sortEntries(list);

  // Discover 1-ply opponent moves bridging entry.fenAfter -> next student entry's normFenBefore.
  interface OpponentBridge {
    oppSan: string;
    oppFenBefore: string;
    oppFenAfter: string;
    nextEntries: RepertoireEntry[];
  }
  const bridgesByEntryId = new Map<string, OpponentBridge[]>();

  for (const e of filtered) {
    const bridges: OpponentBridge[] = [];
    const seenBridgeAfter = new Set<string>();
    try {
      const board = new Chess(e.fenAfter);
      const legal = board.moves({ verbose: true });
      for (const m of legal) {
        const afterNorm = normFour(m.after);
        if (seenBridgeAfter.has(afterNorm)) continue;
        const kids = (childrenByNorm.get(afterNorm) ?? []).filter((k) => k.color === e.color);
        if (kids.length > 0) {
          seenBridgeAfter.add(afterNorm);
          producedNorms.add(afterNorm);
          bridges.push({
            oppSan: m.san,
            oppFenBefore: e.fenAfter,
            oppFenAfter: m.after,
            nextEntries: kids,
          });
        }
      }
    } catch {
      // ignore invalid fenAfter
    }
    bridges.sort((a, b) => a.oppSan.localeCompare(b.oppSan));
    if (bridges.length > 0) {
      bridgesByEntryId.set(e.id, bridges);
    }
  }

  const visitedIds = new Set<string>();
  const buildEntryEdge = (entry: RepertoireEntry, seenPositions: Set<string>): ExportEdge => {
    visitedIds.add(entry.id);
    const nextSeen = new Set(seenPositions);
    nextSeen.add(entry.normFenBefore);

    const children: ExportEdge[] = [];

    // 1. Direct same-color follow-up (if any)
    const directAfterNorm = normFour(entry.fenAfter);
    const directKids = (childrenByNorm.get(directAfterNorm) ?? []).filter(
      (k) => k.color === entry.color && !nextSeen.has(k.normFenBefore)
    );
    for (const kid of directKids) {
      children.push(buildEntryEdge(kid, nextSeen));
    }

    // 2. 1-ply opponent reply bridges
    const bridges = bridgesByEntryId.get(entry.id) ?? [];
    for (const br of bridges) {
      const targetNorm = normFour(br.oppFenAfter);
      if (nextSeen.has(targetNorm)) continue;
      const oppChildren = br.nextEntries
        .filter((k) => !nextSeen.has(k.normFenBefore))
        .map((k) => buildEntryEdge(k, nextSeen));
      if (oppChildren.length > 0) {
        children.push({
          san: br.oppSan,
          fenBefore: br.oppFenBefore,
          fenAfter: br.oppFenAfter,
          children: oppChildren,
        });
      }
    }

    return {
      san: entry.san,
      fenBefore: entry.fenBefore,
      fenAfter: entry.fenAfter,
      note: entry.note,
      entryId: entry.id,
      openingName: entry.openingName,
      children,
    };
  };

  // Group roots by (color, normFenBefore) so alternative root moves become RAV variations in one game.
  const rootGroups = new Map<string, RepertoireEntry[]>();
  const rootEntries = filtered
    .filter((e) => e.normFenBefore === START_NORM_FEN || !producedNorms.has(e.normFenBefore))
    .sort((a, b) => a.fenBefore.localeCompare(b.fenBefore) || a.san.localeCompare(b.san));

  for (const r of rootEntries) {
    const gKey = `${r.color}|${r.normFenBefore}`;
    const list = rootGroups.get(gKey) ?? [];
    list.push(r);
    rootGroups.set(gKey, list);
  }

  const games: string[] = [];

  const emitTree = (color: 'w' | 'b', startFen: string, rootEdges: ExportEdge[]) => {
    if (rootEdges.length === 0) return;
    const isStart = normFour(startFen) === START_NORM_FEN;
    const colorLabel = color === 'w' ? 'White' : 'Black';
    let openingName: string | undefined;
    for (const edge of rootEdges) {
      openingName = findLastOpening(edge) ?? openingName;
    }

    const headers: string[] = [
      `[Event "CloudChess Repertoire (${colorLabel})"]`,
      `[Site "${sanitizeHeader(site)}"]`,
      `[White "${color === 'w' ? 'You' : 'Opponent'}"]`,
      `[Black "${color === 'b' ? 'You' : 'Opponent'}"]`,
      '[Result "*"]',
    ];
    if (openingName) {
      headers.push(`[Opening "${sanitizeHeader(openingName)}"]`);
    }
    if (!isStart) {
      headers.push('[SetUp "1"]');
      headers.push(`[FEN "${sanitizeHeader(startFen)}"]`);
    }
    const moveText = renderExportEdges(rootEdges, true);
    games.push(`${headers.join('\n')}\n\n${moveText} *`);
  };

  for (const group of rootGroups.values()) {
    const unvisited = group.filter((r) => !visitedIds.has(r.id));
    if (unvisited.length === 0) continue;
    const edges = unvisited.map((r) => buildEntryEdge(r, new Set()));
    emitTree(unvisited[0].color, unvisited[0].fenBefore, edges);
  }

  // Emit any remaining entries caught in an isolated cycle
  for (const e of filtered) {
    if (!visitedIds.has(e.id)) {
      const edge = buildEntryEdge(e, new Set());
      emitTree(e.color, e.fenBefore, [edge]);
    }
  }

  return games.join('\n\n');
}
