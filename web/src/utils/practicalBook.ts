import { throwIfAborted } from './abort.ts';
import { Chess } from 'chess.js';
import type { EngineEval } from '../engine/stockfish';
import type { ExplorerMoveItem } from './openingExplorer.ts';
import { scoreFor } from './openingStudy.ts';
import { normFen } from './pgnParser.ts';

export const speeds = ['bullet', 'blitz', 'rapid', 'classical'] as const;
export interface BookFilters {
  rating: number;
  speed: string;
}
export interface PracticalBook {
  dates: Record<string,number>;
  positions: Record<string,Record<string,number[]>>;
}
let pending: Promise<PracticalBook> | undefined;
export function loadPracticalBook(url = '/practical-v1.json') {
  return pending ??= fetch(url).then(async response => {
    if (!response.ok) throw new Error('Missing opening sample');
    const data: PracticalBook = await response.json();
    if (!data.positions || !data.dates) throw new Error('Invalid opening sample');
    return data;
  }).catch(error => {
    pending = undefined;
    throw error;
  });
}

export function sampleMoves(book: PracticalBook, fen: string, filters: BookFilters): ExplorerMoveItem[] {
  const row = book.positions[normFen(fen)];
  if (!row) return [];
  const result: ExplorerMoveItem[] = [];
  const speed = speeds.findIndex(s => s === filters.speed);
  for (const m of new Chess(fen).moves({verbose:true})) {
    const counts = row[m.lan];
    if (!counts) continue;
    const wdl = [0,0,0];
    for (let i = 0; i < counts.length; i += 2) {
      const code = counts[i];
      if (filters.rating && 1000 + 200 * Math.floor(code / 12) !== filters.rating) continue;
      if (speed !== -1 && Math.floor(code / 3) % 4 !== speed) continue;
      wdl[code % 3] += counts[i+1];
    }
    const [white,draws,black] = wdl;
    const total = white + draws + black;
    if (total) result.push({san:m.san, uci:m.lan, white, draws, black, total, source:'sample'});
  }
  return result.sort((a,b) => b.total - a.total);
}

export function practicalChoice(moves: ExplorerMoveItem[], side: 'w'|'b', ev: EngineEval) {
  const lines = ev.lines ?? [];
  const top = lines[0];
  if (!top || ev.depth < 10) return;
  return moves.filter(move => {
    if (move.total < 15) return false;
    const line = lines.find(l => l.pvUci[0] === move.uci);
    if (top.mate !== undefined) return line === top;
    return top.cp !== undefined && line?.cp !== undefined && Math.abs(top.cp - line.cp) <= 50;
  }).sort((a,b) => scoreFor(b, side) - scoreFor(a, side) || b.total - a.total)[0];
}

export interface BranchStep {
  san: string;
  uci: string;
  before: string;
  after: string;
  side: 'w' | 'b';
  games: number;
  share: number;
  score: number;
}

export async function buildBranchesWithProvider(
  root: string,
  side: 'w' | 'b',
  depth: number,
  getMoves: (fen: string) => Promise<ExplorerMoveItem[]> | ExplorerMoveItem[],
  evaluate: (fen: string) => Promise<EngineEval>,
  signal: AbortSignal,
  progress: (count: number) => void,
  minOppShare = 0.05
): Promise<{ limited: boolean; paths: BranchStep[][] }> {
  const queue: { fen: string; path: BranchStep[] }[] = [{ fen: root, path: [] }];
  const seen = new Set<string>();
  const paths: BranchStep[][] = [];
  let limited = false;
  while (queue.length) {
    throwIfAborted(signal);
    const { fen, path } = queue.shift()!;
    const key = normFen(fen);
    const turn = new Chess(fen).turn();
    let choices: ExplorerMoveItem[] = [];
    let total = 0;
    if (path.length < depth && !seen.has(key)) {
      if (seen.size >= 48) limited = true;
      else {
        seen.add(key);
        const moves = await getMoves(fen);
        throwIfAborted(signal);
        total = moves.reduce((sum, m) => sum + m.total, 0);
        if (turn === side && moves.some((m) => m.total >= 15)) {
          progress(seen.size);
          const choice = practicalChoice(moves, side, await evaluate(fen));
          throwIfAborted(signal);
          if (choice) choices = [choice];
        } else if (turn !== side && total > 0) {
          choices = moves.filter((m) => m.total >= 15 && m.total / total >= minOppShare);
        }
      }
    }
    if (!choices.length) {
      // Only show lines with a trainable move. Trim an unanswered final reply.
      const trainable = path.at(-1)?.side === side ? path : path.slice(0, -1);
      if (trainable.length && !paths.some((p) => p.at(-1) === trainable.at(-1))) paths.push(trainable);
    }
    for (const move of choices) {
      const after = new Chess(fen).move(move.uci).after;
      const step: BranchStep = {
        san: move.san,
        uci: move.uci,
        before: fen,
        after,
        side: turn,
        games: move.total,
        share: total > 0 ? move.total / total : 0,
        score: scoreFor(move, side),
      };
      queue.push({ fen: after, path: [...path, step] });
    }
  }
  // A short line may already be the prefix of another completed branch.
  return { limited, paths: paths.filter((p) => !paths.some((q) => q.length > p.length && q[p.length - 1] === p.at(-1))) };
}

export async function buildBranches(
  book: PracticalBook,
  root: string,
  filters: BookFilters,
  side: 'w' | 'b',
  depth: number,
  evaluate: (fen: string) => Promise<EngineEval>,
  signal: AbortSignal,
  progress: (count: number) => void,
  minOppShare = 0.05
) {
  return buildBranchesWithProvider(
    root,
    side,
    depth,
    (fen) => sampleMoves(book, fen, filters),
    evaluate,
    signal,
    progress,
    minOppShare
  );
}

// Coverage is local to the next reply. Count games, not distinct moves.
export function replyCoverage(fen: string, moves: ExplorerMoveItem[], prepared: Set<string>) {
  const board = new Chess(fen);
  let total = 0;
  let covered = 0;
  const missing = [];
  for (const move of moves) {
    const next = board.move(move.uci);
    total += move.total;
    if (prepared.has(normFen(next.after))) covered += move.total;
    else missing.push(move);
    board.undo();
  }
  return {covered,total,missing};
}

export function exportTreePgn(prefix: string[], paths: BranchStep[][]) {
  return paths.map((path,index) => {
    const board = new Chess();
    board.setHeader('Event','CloudChess • Opening practice');
    board.setHeader('Round',String(index + 1));
    board.setHeader('Result','*');
    for (const san of prefix) board.move(san);
    for (const move of path) board.move(move.uci);
    return board.pgn();
  }).join('\n\n');
}

export type Archive = Record<string, [number, [string, number][]]>;
let archive: Promise<Archive> | undefined;
export function loadArchive(url = '/opening-evals-v1.json') {
  return archive ??= fetch(url).then(async response => {
    if (!response.ok) throw Error();
    return await response.json() as Archive;
  }).catch(() => {
    archive = undefined;
    return {} as Archive;
  });
}

export function archivedEval(data: Archive, fen: string): EngineEval | undefined {
  const row = data[normFen(fen)];
  if (!row || row[0] < 12 || row[1].length < 3) return;
  const lines = row[1].map(([uci,cp],i)=>({multipv:i+1,cp,pvUci:[uci]}));
  return {depth:row[0],lines,cp:lines[0].cp,pvUci:lines[0].pvUci,bestMove:lines[0].pvUci[0]};
}
