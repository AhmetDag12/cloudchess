import {
  archivedEval,
  loadArchive,
  loadPracticalBook,
  practicalChoice,
  sampleMoves,
  type Archive,
  type BookFilters,
  type PracticalBook,
} from './practicalBook';
import type { EngineEval } from '../engine/stockfish';
import type { ExplorerMoveItem } from './openingExplorer';

export type PracticalWorkerRequest =
  | { id: number; type: 'sample'; fen: string; filters: BookFilters }
  | { id: number; type: 'eval'; fen: string }
  | { id: number; type: 'sampleAndEval'; fen: string; filters: BookFilters };

export type PracticalWorkerResponse =
  | { id: number; ok: false; error: string }
  | { id: number; ok: true; type: 'sample'; dates: Record<string, number>; moves: ExplorerMoveItem[] }
  | { id: number; ok: true; type: 'eval'; evaluation?: EngineEval }
  | {
      id: number;
      ok: true;
      type: 'sampleAndEval';
      moves: ExplorerMoveItem[];
      evaluation?: EngineEval;
      choice?: ExplorerMoveItem;
    };

interface WorkerScope {
  location?: Location;
  onmessage: ((ev: MessageEvent<PracticalWorkerRequest>) => void) | null;
  postMessage: (msg: PracticalWorkerResponse) => void;
}

const ctx = globalThis as unknown as WorkerScope;

let cachedBook: PracticalBook | null = null;
let cachedArchive: Archive | null = null;

function assetUrl(pathname: string): string {
  const origin = ctx.location?.origin;
  return origin && origin !== 'null' ? new URL(pathname, origin).href : pathname;
}

async function ensureBook(): Promise<PracticalBook> {
  if (cachedBook) return cachedBook;
  cachedBook = await loadPracticalBook(assetUrl('/practical-v1.json'));
  return cachedBook;
}

async function ensureArchive(): Promise<Archive> {
  if (cachedArchive) return cachedArchive;
  cachedArchive = await loadArchive(assetUrl('/opening-evals-v1.json'));
  return cachedArchive;
}

ctx.onmessage = (ev: MessageEvent<PracticalWorkerRequest>) => {
  const req = ev.data;
  if (!req) return;

  void (async () => {
    try {
      if (req.type === 'sample') {
        const book = await ensureBook();
        const moves = sampleMoves(book, req.fen, req.filters);
        ctx.postMessage({ id: req.id, ok: true, type: 'sample', dates: book.dates, moves });
        return;
      }

      if (req.type === 'eval') {
        const archive = await ensureArchive();
        const evaluation = archivedEval(archive, req.fen);
        ctx.postMessage({ id: req.id, ok: true, type: 'eval', evaluation });
        return;
      }

      if (req.type === 'sampleAndEval') {
        const [book, archive] = await Promise.all([ensureBook(), ensureArchive()]);
        const moves = sampleMoves(book, req.fen, req.filters);
        const evaluation = archivedEval(archive, req.fen);
        const turn = req.fen.split(' ')[1] as 'w' | 'b';
        const choice = evaluation ? practicalChoice(moves, turn, evaluation) : undefined;
        ctx.postMessage({ id: req.id, ok: true, type: 'sampleAndEval', moves, evaluation, choice });
      }
    } catch (err) {
      ctx.postMessage({
        id: req.id,
        ok: false,
        error: err instanceof Error ? err.message : 'Worker error',
      });
    }
  })();
};
