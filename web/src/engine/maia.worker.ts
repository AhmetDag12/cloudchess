import { scoreAndSampleMaiaCandidates, type MaiaBotTraits } from './maiaScoring';

export type MaiaWorkerRequest =
  | { type: 'load'; id: number }
  | {
      type: 'predict';
      id: number;
      fen: string;
      priorFens: string[];
      selfElo: number;
      oppoElo: number;
      traits: MaiaBotTraits;
    }
  | { type: 'cancel'; id: number };

export type MaiaWorkerResponse =
  | { type: 'progress'; pct: number }
  | { type: 'loaded'; id: number; ok: boolean; error?: string }
  | {
      type: 'result';
      id: number;
      move: { uci: string; winProb?: number } | null;
      error?: string;
    };

interface WorkerScope {
  location: Location;
  caches?: CacheStorage;
  onmessage: ((ev: MessageEvent<MaiaWorkerRequest>) => void) | null;
  postMessage: (msg: MaiaWorkerResponse) => void;
}

const ctx = globalThis as unknown as WorkerScope;

type Maia3Instance = {
  load: () => Promise<void>;
  isLoaded: () => boolean;
  predict: (input: {
    fen: string;
    priorFens?: string[];
    selfElo: number;
    oppoElo?: number;
    temperature?: number;
    topP?: number;
    topK?: number;
  }) => Promise<{
    bestMove: string;
    candidates: Array<{
      uci: string;
      probability: number;
      winProbability: number;
    }>;
    winProbability: number;
  }>;
};

let sharedMaia: Maia3Instance | null = null;
let loadPromise: Promise<{ ok: boolean; error?: string }> | null = null;
let inferQueue: Promise<void> = Promise.resolve();
const canceledIds = new Set<number>();

async function evictCachedModel(url: string): Promise<void> {
  if (!ctx.caches) return;
  try {
    const keys = await ctx.caches.keys();
    await Promise.all(
      keys.map(async (k) => {
        if (k === 'chess-maia-ort-v1') {
          await ctx.caches!.delete(k);
          return;
        }
        const cache = await ctx.caches!.open(k);
        await cache.delete(url);
      })
    );
  } catch {
    // ignore CacheStorage errors
  }
}

async function fetchModelBytes(
  url: string,
  onProgress?: (pct: number) => void,
  init?: RequestInit
): Promise<ArrayBuffer> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(`Maia-3 model indirilemedi (HTTP ${res.status})`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error('Maia-3 model isteği HTML döndürdü (önbellek/yönlendirme hatası)');
  }

  if (!res.body) {
    const buf = await res.arrayBuffer();
    if (buf.byteLength <= 1_000_000) {
      throw new Error(`Maia-3 model boyutu geçersiz (${buf.byteLength} bayt)`);
    }
    return buf;
  }

  const total = Number(res.headers.get('content-length') ?? 0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      if (total > 0) {
        onProgress?.(Math.min(99, Math.round((loaded / total) * 100)));
      }
    }
  }

  if (loaded <= 1_000_000) {
    throw new Error(`Maia-3 model boyutu geçersiz (${loaded} bayt)`);
  }

  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out.buffer;
}

async function ensureLoadedInWorker(): Promise<{ ok: boolean; error?: string }> {
  if (sharedMaia?.isLoaded()) {
    ctx.postMessage({ type: 'progress', pct: 100 });
    return { ok: true };
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const origin = ctx.location?.origin || '';
      const modelUrl = origin
        ? new URL('/models/maia3_5m.onnx', origin).href
        : '/models/maia3_5m.onnx';
      const wasmBaseUrl = origin ? new URL('/ort/', origin).href : '/ort/';

      const emitProgress = (pct: number) => {
        ctx.postMessage({ type: 'progress', pct });
      };

      const loadBytesWithHeal = async () => {
        try {
          return await fetchModelBytes(modelUrl, emitProgress);
        } catch {
          await evictCachedModel(modelUrl);
          return await fetchModelBytes(modelUrl, emitProgress, { cache: 'reload' });
        }
      };

      const [{ Maia3 }, modelBytes] = await Promise.all([
        import('maia3-js/web'),
        loadBytesWithHeal(),
      ]);

      const instance = new Maia3({
        variant: '5m',
        modelBytes,
        wasmPaths: wasmBaseUrl,
        numThreads: 1,
        simd: true,
        proxy: false,
        executionProviders: ['wasm'],
      });
      await instance.load();
      sharedMaia = instance as unknown as Maia3Instance;
      emitProgress(100);
      return { ok: true };
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      return { ok: false, error };
    } finally {
      loadPromise = null;
    }
  })();

  return loadPromise;
}

ctx.onmessage = (ev: MessageEvent<MaiaWorkerRequest>) => {
  const msg = ev.data;
  if (!msg) return;

  if (msg.type === 'cancel') {
    if (canceledIds.size > 200) {
      canceledIds.clear();
    }
    canceledIds.add(msg.id);
    return;
  }

  if (msg.type === 'load') {
    void ensureLoadedInWorker().then((res) => {
      ctx.postMessage({ type: 'loaded', id: msg.id, ok: res.ok, error: res.error });
    });
    return;
  }

  if (msg.type === 'predict') {
    inferQueue = inferQueue
      .catch(() => {})
      .then(async () => {
        if (canceledIds.has(msg.id)) {
          canceledIds.delete(msg.id);
          return;
        }
        const loaded = await ensureLoadedInWorker();
        if (!loaded.ok || !sharedMaia) {
          ctx.postMessage({ type: 'result', id: msg.id, move: null, error: loaded.error });
          return;
        }
        if (canceledIds.has(msg.id)) {
          canceledIds.delete(msg.id);
          return;
        }
        try {
          const res = await sharedMaia.predict({
            fen: msg.fen,
            priorFens: msg.priorFens.slice(-8),
            selfElo: msg.selfElo,
            oppoElo: msg.oppoElo,
            topK: 8,
            temperature: 0,
          });
          if (canceledIds.has(msg.id)) {
            canceledIds.delete(msg.id);
            return;
          }
          const move = scoreAndSampleMaiaCandidates({
            fen: msg.fen,
            candidates: res.candidates,
            bestMove: res.bestMove,
            winProbability: res.winProbability,
            traits: msg.traits,
          });
          ctx.postMessage({ type: 'result', id: msg.id, move });
        } catch (err) {
          const error = err instanceof Error ? err.message : String(err);
          ctx.postMessage({ type: 'result', id: msg.id, move: null, error });
        }
      });
  }
};
