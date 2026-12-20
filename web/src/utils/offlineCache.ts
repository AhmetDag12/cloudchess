export type OfflineCacheGroupId = 'maia' | 'practical' | 'stockfish' | 'study' | 'assets';

export interface OfflineCacheGroupDef {
  id: OfflineCacheGroupId;
  caches: string[];
  labelTr: string;
  labelEn: string;
  descTr: string;
  descEn: string;
}

export interface OfflineCacheGroupStatus extends OfflineCacheGroupDef {
  entryCount: number;
  estimatedBytes: number;
  cached: boolean;
}

export interface OfflineCacheSummary {
  supported: boolean;
  groups: OfflineCacheGroupStatus[];
  totalCachedBytes: number;
  browserUsageBytes?: number;
  browserQuotaBytes?: number;
}

export interface CacheLike {
  keys: () => Promise<ReadonlyArray<{ url: string }>>;
  match: (req: string) => Promise<{ headers: { get: (name: string) => string | null } } | undefined>;
}

export interface CacheStorageLike {
  keys: () => Promise<string[]>;
  open: (name: string) => Promise<CacheLike>;
  delete: (name: string) => Promise<boolean>;
}

export type StorageEstimateFn = () => Promise<{ usage?: number; quota?: number }>;

export const OFFLINE_CACHE_GROUPS: OfflineCacheGroupDef[] = [
  {
    id: 'maia',
    caches: ['chess-maia-ort-v2'],
    labelTr: 'Maia-3 & ONNX',
    labelEn: 'Maia-3 & ONNX',
    descTr: 'İnsansı bot ve analiz modeli (~37 MB)',
    descEn: 'Human-like bot and analysis model (~37 MB)',
  },
  {
    id: 'practical',
    caches: ['chess-practical-v2'],
    labelTr: 'Elo Açılış Ağacı',
    labelEn: 'Rating Opening Tree',
    descTr: '573 bin maç örneklemi ve değerlendirme arşivi (~11 MB)',
    descEn: '573k game sample and evaluation archive (~11 MB)',
  },
  {
    id: 'stockfish',
    caches: ['chess-stockfish-v1'],
    labelTr: 'Stockfish WASM',
    labelEn: 'Stockfish WASM',
    descTr: 'Tarayıcı içi analiz ve bot motoru (~7 MB)',
    descEn: 'In-browser analysis and bot engine (~7 MB)',
  },
  {
    id: 'study',
    caches: ['chess-openings-v2', 'chess-puzzles-v1'],
    labelTr: 'Bulmacalar & ECO',
    labelEn: 'Puzzles & ECO',
    descTr: 'Çevrimdışı taktik paketleri ve açılış sözlüğü',
    descEn: 'Offline puzzle packs and opening catalog',
  },
  {
    id: 'assets',
    caches: ['chess-pieces-v1', 'chess-art-v1'],
    labelTr: 'Taşlar & Görseller',
    labelEn: 'Pieces & Artwork',
    descTr: 'Önbelleğe alınmış taş setleri ve arayüz görselleri',
    descEn: 'Cached piece sets and UI artwork',
  },
];

const FALLBACK_BYTES_BY_PATTERN: Array<[RegExp, number]> = [
  [/maia3_5m\.onnx/i, 22_550_022],
  [/ort-wasm.*\.wasm/i, 14_500_000],
  [/practical-v1\.json/i, 9_800_000],
  [/opening-evals-v1\.json/i, 1_500_000],
  [/stockfish.*\.wasm/i, 6_500_000],
  [/openings\.json/i, 400_000],
];

function getDefaultCacheStorage(): CacheStorageLike | undefined {
  if (typeof globalThis === 'undefined') return undefined;
  const cs = (globalThis as { caches?: CacheStorageLike }).caches;
  return cs && typeof cs.keys === 'function' ? cs : undefined;
}

function getDefaultStorageEstimate(): StorageEstimateFn | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const est = navigator.storage?.estimate;
  return typeof est === 'function' ? () => est.call(navigator.storage) : undefined;
}

/**
 * Estimates cached response size using Content-Length first to avoid allocating
 * multi-megabyte Blobs in memory for ONNX/WASM assets.
 */
export function estimateResponseBytes(
  url: string,
  response?: { headers: { get: (name: string) => string | null } } | null
): number {
  const rawLen = response?.headers?.get('content-length');
  const parsed = rawLen ? Number(rawLen) : 0;
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  for (const [pattern, bytes] of FALLBACK_BYTES_BY_PATTERN) {
    if (pattern.test(url)) return bytes;
  }
  return 0;
}

export function formatBytes(bytes: number, lang: 'tr' | 'en' = 'tr'): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(units.length - 1, Math.floor(Math.log(safe) / Math.log(1024)));
  const val = safe / Math.pow(1024, exp);
  const digits = exp === 0 ? 0 : val >= 100 ? 0 : 1;
  return `${val.toFixed(digits).replace('.', lang === 'tr' ? ',' : '.')} ${units[exp]}`;
}

export async function inspectOfflineCaches(
  cacheStorage: CacheStorageLike | undefined = getDefaultCacheStorage(),
  storageEstimate: StorageEstimateFn | undefined = getDefaultStorageEstimate()
): Promise<OfflineCacheSummary> {
  if (!cacheStorage) {
    return {
      supported: false,
      groups: OFFLINE_CACHE_GROUPS.map((g) => ({
        ...g,
        entryCount: 0,
        estimatedBytes: 0,
        cached: false,
      })),
      totalCachedBytes: 0,
    };
  }

  let existingKeys: Set<string>;
  try {
    existingKeys = new Set(await cacheStorage.keys());
  } catch {
    return {
      supported: false,
      groups: OFFLINE_CACHE_GROUPS.map((g) => ({
        ...g,
        entryCount: 0,
        estimatedBytes: 0,
        cached: false,
      })),
      totalCachedBytes: 0,
    };
  }

  const groups: OfflineCacheGroupStatus[] = [];
  let totalCachedBytes = 0;

  for (const def of OFFLINE_CACHE_GROUPS) {
    let entryCount = 0;
    let estimatedBytes = 0;

    for (const cacheName of def.caches) {
      if (!existingKeys.has(cacheName)) continue;
      try {
        const cache = await cacheStorage.open(cacheName);
        const requests = await cache.keys();
        entryCount += requests.length;
        for (const req of requests) {
          const resp = await cache.match(req.url);
          estimatedBytes += estimateResponseBytes(req.url, resp);
        }
      } catch {
        // Ignore unreadable cache bucket
      }
    }

    totalCachedBytes += estimatedBytes;
    groups.push({
      ...def,
      entryCount,
      estimatedBytes,
      cached: entryCount > 0,
    });
  }

  let browserUsageBytes: number | undefined;
  let browserQuotaBytes: number | undefined;
  if (storageEstimate) {
    try {
      const est = await storageEstimate();
      if (typeof est.usage === 'number' && Number.isFinite(est.usage)) {
        browserUsageBytes = est.usage;
      }
      if (typeof est.quota === 'number' && Number.isFinite(est.quota)) {
        browserQuotaBytes = est.quota;
      }
    } catch {
      // Storage estimate unavailable
    }
  }

  return {
    supported: true,
    groups,
    totalCachedBytes,
    browserUsageBytes,
    browserQuotaBytes,
  };
}

export async function clearOfflineCacheGroup(
  groupId: OfflineCacheGroupId,
  cacheStorage: CacheStorageLike | undefined = getDefaultCacheStorage()
): Promise<{ cleared: string[] }> {
  if (!cacheStorage) return { cleared: [] };
  const def = OFFLINE_CACHE_GROUPS.find((g) => g.id === groupId);
  if (!def) return { cleared: [] };
  const cleared: string[] = [];
  for (const name of def.caches) {
    try {
      const deleted = await cacheStorage.delete(name);
      if (deleted) cleared.push(name);
    } catch {
      // Ignore failed delete
    }
  }
  return { cleared };
}

export async function clearAllOfflineCaches(
  cacheStorage: CacheStorageLike | undefined = getDefaultCacheStorage()
): Promise<{ cleared: string[] }> {
  if (!cacheStorage) return { cleared: [] };
  const cleared: string[] = [];
  for (const def of OFFLINE_CACHE_GROUPS) {
    for (const name of def.caches) {
      try {
        const deleted = await cacheStorage.delete(name);
        if (deleted) cleared.push(name);
      } catch {
        // Ignore failed delete
      }
    }
  }
  return { cleared };
}
