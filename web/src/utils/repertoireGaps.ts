import { Chess } from 'chess.js';
import type { RepertoireEntry } from '../storage/idb.ts';
import type { ExplorerMoveItem } from './openingExplorer.ts';
import { normFen } from './pgnParser.ts';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface RepertoireGap {
  fen: string;
  normFen: string;
  lineSans: string[];
  opponentMoveSan: string;
  opponentGames: number;
  reachProb: number;
  oneInGames: number;
}

export interface FindRepertoireGapsOptions {
  entries: RepertoireEntry[];
  side: 'w' | 'b';
  queryMoves: (fen: string) => Promise<ExplorerMoveItem[]>;
  maxDepth?: number;
  maxNodes?: number;
  minReachProb?: number;
  minGames?: number;
  maxResults?: number;
  signal?: AbortSignal;
}

interface SearchNode {
  fen: string;
  norm: string;
  lineSans: string[];
  opponentMoveSan: string;
  opponentGames: number;
  reachProb: number;
  depth: number;
  pathNorms: Set<string>;
}

/**
 * Best-first DAG scan over the user's repertoire against practical game frequencies
 * to find the most likely unanswered opponent replies ("1 in N games"), summing
 * reach probabilities across distinct transpositions.
 */
export async function findRepertoireGaps(
  opts: FindRepertoireGapsOptions
): Promise<{ gaps: RepertoireGap[]; scannedPositions: number; truncated: boolean }> {
  const {
    entries,
    side,
    queryMoves,
    maxDepth = 10,
    maxNodes = 64,
    minReachProb = 0.005,
    minGames = 15,
    maxResults = 10,
    signal,
  } = opts;

  const byPos = new Map<string, RepertoireEntry[]>();
  for (const e of entries) {
    if (e.color !== side || e.suspended) continue;
    const list = byPos.get(e.normFenBefore) ?? [];
    list.push(e);
    byPos.set(e.normFenBefore, list);
  }

  const startNorm = normFen(START_FEN);
  const queue: SearchNode[] = [
    {
      fen: START_FEN,
      norm: startNorm,
      lineSans: [],
      opponentMoveSan: '',
      opponentGames: 0,
      reachProb: 1,
      depth: 0,
      pathNorms: new Set([startNorm]),
    },
  ];
  const movesCache = new Map<string, ExplorerMoveItem[]>();
  const expandedCount = new Map<string, number>();
  const gapByNorm = new Map<string, RepertoireGap>();
  const gapPathsSeen = new Map<string, Set<string>>();
  let scannedPositions = 0;
  let truncated = false;

  while (queue.length > 0) {
    if (signal?.aborted) break;
    // Best-first: always expand the highest probability node next.
    queue.sort((a, b) => b.reachProb - a.reachProb);
    const node = queue.shift()!;
    if (node.depth > maxDepth) continue;

    let board: Chess;
    try {
      board = new Chess(node.fen);
    } catch {
      continue;
    }
    if (board.isGameOver()) continue;

    const turn = board.turn();
    if (turn === side) {
      const prepared = byPos.get(node.norm) ?? [];
      if (prepared.length === 0) {
        if (node.lineSans.length > 0) {
          const lineKey = node.lineSans.join(' ');
          const seenPaths = gapPathsSeen.get(node.norm) ?? new Set<string>();
          if (!seenPaths.has(lineKey)) {
            seenPaths.add(lineKey);
            gapPathsSeen.set(node.norm, seenPaths);
            const existing = gapByNorm.get(node.norm);
            if (!existing) {
              gapByNorm.set(node.norm, {
                fen: node.fen,
                normFen: node.norm,
                lineSans: node.lineSans,
                opponentMoveSan: node.opponentMoveSan,
                opponentGames: node.opponentGames,
                reachProb: Math.min(1, node.reachProb),
                oneInGames: Math.max(1, Math.round(1 / Math.max(node.reachProb, 1e-6))),
              });
            } else {
              const combinedProb = Math.min(1, existing.reachProb + node.reachProb);
              const preferNew = node.reachProb > existing.reachProb;
              gapByNorm.set(node.norm, {
                ...existing,
                ...(preferNew
                  ? {
                      lineSans: node.lineSans,
                      opponentMoveSan: node.opponentMoveSan,
                      opponentGames: node.opponentGames,
                    }
                  : {}),
                reachProb: combinedProb,
                oneInGames: Math.max(1, Math.round(1 / Math.max(combinedProb, 1e-6))),
              });
            }
          }
        }
        continue;
      }

      if (node.depth >= maxDepth) continue;
      // Cap repeated transposition expansions of the same interior node to keep scan bounded.
      const prevExp = expandedCount.get(node.norm) ?? 0;
      if (prevExp >= 4) continue;
      expandedCount.set(node.norm, prevExp + 1);

      for (const p of prepared) {
        try {
          const next = new Chess(node.fen);
          const m = next.move(p.san, { strict: true });
          if (!m) continue;
          const nextNorm = normFen(next.fen());
          if (node.pathNorms.has(nextNorm)) continue;
          const nextPath = new Set(node.pathNorms);
          nextPath.add(nextNorm);
          queue.push({
            fen: next.fen(),
            norm: nextNorm,
            lineSans: [...node.lineSans, m.san],
            opponentMoveSan: node.opponentMoveSan,
            opponentGames: node.opponentGames,
            reachProb: node.reachProb,
            depth: node.depth + 1,
            pathNorms: nextPath,
          });
        } catch {
          // ignore illegal stored card
        }
      }
      continue;
    }

    // Opponent turn: query practical frequencies (cached per normalized FEN across transpositions).
    if (node.depth >= maxDepth) continue;
    const prevExp = expandedCount.get(node.norm) ?? 0;
    if (prevExp >= 4) continue;
    expandedCount.set(node.norm, prevExp + 1);

    let moves = movesCache.get(node.norm);
    if (!moves) {
      if (scannedPositions >= maxNodes) {
        truncated = true;
        continue;
      }
      scannedPositions += 1;
      try {
        moves = await queryMoves(node.fen);
        movesCache.set(node.norm, moves);
      } catch {
        if (signal?.aborted) break;
        continue;
      }
      if (signal?.aborted) break;
    }

    const total = moves.reduce((sum, m) => sum + m.total, 0);
    if (total === 0) continue;

    for (const mv of moves) {
      if (mv.total < minGames) continue;
      const share = mv.total / total;
      if (share < 0.05) continue;
      const nextProb = node.reachProb * share;
      if (nextProb < minReachProb) continue;

      try {
        const next = new Chess(node.fen);
        const m = next.move(mv.san, { strict: true });
        if (!m) continue;
        const nextNorm = normFen(next.fen());
        if (node.pathNorms.has(nextNorm)) continue;
        const nextPath = new Set(node.pathNorms);
        nextPath.add(nextNorm);
        queue.push({
          fen: next.fen(),
          norm: nextNorm,
          lineSans: [...node.lineSans, m.san],
          opponentMoveSan: m.san,
          opponentGames: mv.total,
          reachProb: nextProb,
          depth: node.depth + 1,
          pathNorms: nextPath,
        });
      } catch {
        // ignore illegal move
      }
    }
  }

  const gaps = Array.from(gapByNorm.values())
    .sort((a, b) => b.reachProb - a.reachProb || b.opponentGames - a.opponentGames)
    .slice(0, maxResults);

  return { gaps, scannedPositions, truncated };
}
