import { throwIfAborted } from './abort.ts';
import type { EngineEval } from '../engine/stockfish';
import type { ExplorerMoveItem } from './openingExplorer.ts';
import {
  archivedEval,
  buildBranchesWithProvider,
  loadArchive,
  loadPracticalBook,
  practicalChoice,
  sampleMoves,
  type BookFilters,
  type BranchStep,
} from './practicalBook.ts';
import type {
  PracticalWorkerRequest,
  PracticalWorkerResponse,
} from './practicalBook.worker';

let worker: Worker | null = null;
let workerFailed = false;
let nextId = 1;
const pending = new Map<
  number,
  {
    resolve: (res: PracticalWorkerResponse) => void;
    reject: (err: Error) => void;
  }
>();

function getWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') return null;
  if (worker) return worker;
  try {
    const w = new Worker(new URL('./practicalBook.worker.ts', import.meta.url), {
      type: 'module',
    });
    w.onmessage = (ev: MessageEvent<PracticalWorkerResponse>) => {
      const msg = ev.data;
      if (!msg) return;
      const entry = pending.get(msg.id);
      if (!entry) return;
      pending.delete(msg.id);
      if (!msg.ok) entry.reject(new Error(msg.error));
      else entry.resolve(msg);
    };
    const failAll = () => {
      workerFailed = true;
      worker = null;
      try {
        w.terminate();
      } catch {
        // ignore
      }
      for (const entry of pending.values()) {
        entry.reject(new Error('Practical book worker unavailable'));
      }
      pending.clear();
    };
    w.onerror = failAll;
    w.onmessageerror = failAll;
    worker = w;
    return w;
  } catch {
    workerFailed = true;
    return null;
  }
}

function callWorker(
  payload:
    | { type: 'sample'; fen: string; filters: BookFilters }
    | { type: 'eval'; fen: string }
    | { type: 'sampleAndEval'; fen: string; filters: BookFilters },
  signal?: AbortSignal
): Promise<PracticalWorkerResponse> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  const w = getWorker();
  if (!w) {
    return Promise.reject(new Error('No worker'));
  }
  return new Promise<PracticalWorkerResponse>((resolve, reject) => {
    const id = nextId++;
    const onAbort = () => {
      pending.delete(id);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
    pending.set(id, {
      resolve: (res) => {
        signal?.removeEventListener('abort', onAbort);
        resolve(res);
      },
      reject: (err) => {
        signal?.removeEventListener('abort', onAbort);
        reject(err);
      },
    });
    const req: PracticalWorkerRequest = { id, ...payload };
    w.postMessage(req);
  });
}

export async function queryPracticalSample(
  fen: string,
  filters: BookFilters,
  signal?: AbortSignal
): Promise<{ dates: Record<string, number>; moves: ExplorerMoveItem[] }> {
  try {
    const res = await callWorker({ type: 'sample', fen, filters }, signal);
    if (res.ok && res.type === 'sample') {
      return { dates: res.dates, moves: res.moves };
    }
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err;
    }
  }
  const book = await loadPracticalBook();
  throwIfAborted(signal);
  return { dates: book.dates, moves: sampleMoves(book, fen, filters) };
}

export async function queryPracticalEval(
  fen: string,
  signal?: AbortSignal
): Promise<EngineEval | undefined> {
  try {
    const res = await callWorker({ type: 'eval', fen }, signal);
    if (res.ok && res.type === 'eval') {
      return res.evaluation;
    }
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err;
    }
  }
  const archive = await loadArchive();
  throwIfAborted(signal);
  return archivedEval(archive, fen);
}

export async function queryPracticalSummary(
  fen: string,
  filters: BookFilters,
  signal?: AbortSignal
): Promise<{
  moves: ExplorerMoveItem[];
  evaluation?: EngineEval;
  choice?: ExplorerMoveItem;
}> {
  try {
    const res = await callWorker({ type: 'sampleAndEval', fen, filters }, signal);
    if (res.ok && res.type === 'sampleAndEval') {
      return { moves: res.moves, evaluation: res.evaluation, choice: res.choice };
    }
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err;
    }
  }
  const [book, archive] = await Promise.all([loadPracticalBook(), loadArchive()]);
  throwIfAborted(signal);
  const moves = sampleMoves(book, fen, filters);
  const evaluation = archivedEval(archive, fen);
  const turn = fen.split(' ')[1] as 'w' | 'b';
  const choice = evaluation ? practicalChoice(moves, turn, evaluation) : undefined;
  return { moves, evaluation, choice };
}

export async function buildPracticalBranches(
  root: string,
  filters: BookFilters,
  side: 'w' | 'b',
  depth: number,
  evaluateLocal: (fen: string) => Promise<EngineEval>,
  signal: AbortSignal,
  progress: (count: number) => void,
  minOppShare = 0.05
): Promise<{ limited: boolean; paths: BranchStep[][] }> {
  return buildBranchesWithProvider(
    root,
    side,
    depth,
    async (fen) => (await queryPracticalSample(fen, filters, signal)).moves,
    async (fen) => {
      const archived = await queryPracticalEval(fen, signal);
      throwIfAborted(signal);
      return archived ?? evaluateLocal(fen);
    },
    signal,
    progress,
    minOppShare
  );
}
