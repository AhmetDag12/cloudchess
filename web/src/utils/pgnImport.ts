import { throwIfAborted } from './abort.ts';
import type { StoredGameRecord } from '../storage/idb';
import { parseMultiPgn } from './pgnParser.ts';

export async function parsePgnAsync(
  text: string,
  focusUsername: string,
  signal: AbortSignal,
  onProgress: (percent: number) => void
): Promise<StoredGameRecord[]> {
  throwIfAborted(signal);
  if (text.length <= 128 || typeof Worker === 'undefined') {
    return parseMultiPgn(text, { focusUsername, onProgress });
  }

  const worker = new Worker(new URL('./pgn.worker.ts', import.meta.url), { type: 'module' });
  let abort: () => void;
  const result = new Promise<StoredGameRecord[]>((resolve, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    worker.onerror = worker.onmessageerror = () => reject(new Error('PGN worker failed'));
    worker.onmessage = ({ data }) => {
      if (data.games) resolve(data.games);
      else onProgress(data.percent);
    };
    worker.postMessage({ text, focusUsername });
  });
  return result.finally(() => {
    signal.removeEventListener('abort', abort);
    worker.terminate();
  });
}
