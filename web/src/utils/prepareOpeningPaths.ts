import type { StoredGameRecord } from '../storage/idb.ts';
import { missingOpeningPaths, openingPath, rememberOpeningPaths, type OpeningPath } from './openingPaths.ts';

export async function prepareOpeningPaths(games: StoredGameRecord[], signal: AbortSignal) {
  if (signal.aborted) return;
  const pending = missingOpeningPaths(games);
  if (!pending.length) return;
  if (typeof Worker !== 'undefined') {
    let worker: Worker | undefined;
    let cancel: (() => void) | undefined;
    try {
      const parser = new Worker(new URL('./openingPaths.worker.ts', import.meta.url), { type: 'module' });
      worker = parser;
      const paths = await new Promise<OpeningPath[] | null>((resolve, reject) => {
        cancel = () => resolve(null);
        signal.addEventListener('abort', cancel, { once: true });
        parser.onmessage = event => resolve(event.data);
        parser.onerror = parser.onmessageerror = () => reject(new Error('Opening worker unavailable'));
        parser.postMessage(pending);
      });
      if (paths && !signal.aborted) rememberOpeningPaths(pending, paths);
      return;
    } catch {
      // Module workers may be unavailable on older browsers or offline.
    } finally {
      if (cancel) signal.removeEventListener('abort', cancel);
      worker?.terminate();
    }
  }

  // Fall back to small batches so input and navigation still get a turn.
  let start = performance.now();
  for (const game of pending) {
    if (signal.aborted) return;
    openingPath(game);
    if (performance.now() - start > 8) {
      await new Promise(resolve => setTimeout(resolve, 0));
      start = performance.now();
    }
  }
}
