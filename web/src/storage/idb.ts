import type { MoveClass, PhaseAccuracy } from '../engine/analyzer';
import type { SavedGame } from './history';

export type GameSource = 'cloudchess' | 'bot' | 'lichess' | 'chesscom' | 'pgn';

export interface PersistedMistakeRecord {
  ply: number;
  color: 'w' | 'b';
  phase: 'opening' | 'middlegame' | 'endgame';
  classification: MoveClass;
  motif?: string;
  puzzleTheme?: string;
  winDrop: number;
  cpLoss: number;
  clockSec?: number;
  fenBefore: string;
  playedSan: string;
  bestMoveUci: string;
  bestMoveSan: string;
}

export interface TimePressureStats {
  lowClockMoves: { w: number; b: number };
  lowClockMistakes: { w: number; b: number };
  normalMoves: { w: number; b: number };
  normalMistakes: { w: number; b: number };
}

export interface PersistedAnalysisSummary {
  analyzedAt: string;
  depth: number;
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteAcpl: number;
  blackAcpl: number;
  phaseAccuracy: PhaseAccuracy;
  classCounts: {
    w: Record<MoveClass, number>;
    b: Record<MoveClass, number>;
  };
  openingEco?: string;
  openingName?: string;
  mistakes: PersistedMistakeRecord[];
  timePressureStats?: TimePressureStats;
}

export interface StoredGameRecord extends SavedGame {
  source: GameSource;
  externalKey?: string;
  userColor?: 'w' | 'b';
  userUsername?: string;
  timeControl?: string;
  eco?: string;
  analysisSummary?: PersistedAnalysisSummary;
}

export interface RepertoireEntry {
  id: string;
  color: 'w' | 'b';
  fenBefore: string;
  normFenBefore: string;
  uci: string;
  san: string;
  fenAfter: string;
  openingName?: string;
  note?: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lapses: number;
  createdAt: number;
  updatedAt: number;
}

const DB_NAME = 'cloudchess_db_v1';
const DB_VERSION = 1;
const STORE_GAMES = 'games';
const STORE_REPERTOIRE = 'repertoire';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_GAMES)) {
            const gs = db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
            gs.createIndex('byDate', 'date', { unique: false });
            gs.createIndex('bySource', 'source', { unique: false });
            gs.createIndex('byExternalKey', 'externalKey', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_REPERTOIRE)) {
            const rs = db.createObjectStore(STORE_REPERTOIRE, { keyPath: 'id' });
            rs.createIndex('byColor', 'color', { unique: false });
            rs.createIndex('byDueAt', 'dueAt', { unique: false });
          }
          if (!db.objectStoreNames.contains(STORE_META)) {
            db.createObjectStore(STORE_META, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function inferGameSource(game: Partial<SavedGame> & { source?: GameSource }): GameSource {
  if (game.source) return game.source;
  if (game.roomCode === 'MAIA' || game.id?.startsWith('BOT_')) return 'bot';
  if (game.id?.startsWith('lichess_')) return 'lichess';
  return 'cloudchess';
}

export async function putStoredGame(rec: StoredGameRecord): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_GAMES, 'readwrite');
    tx.objectStore(STORE_GAMES).put(rec);
    await txDone(tx);
  } catch {
    // ignore storage errors
  }
}

export async function putStoredGames(records: StoredGameRecord[]): Promise<{ added: number; updated: number }> {
  const db = await openDb();
  if (!db || records.length === 0) return { added: 0, updated: 0 };
  let added = 0;
  let updated = 0;
  try {
    const tx = db.transaction(STORE_GAMES, 'readwrite');
    const store = tx.objectStore(STORE_GAMES);
    const extIdx = store.index('byExternalKey');

    for (const rec of records) {
      let existing: StoredGameRecord | undefined;
      if (rec.externalKey) {
        existing = await reqToPromise(extIdx.get(rec.externalKey) as IDBRequest<StoredGameRecord | undefined>);
      }
      if (!existing) {
        existing = await reqToPromise(store.get(rec.id) as IDBRequest<StoredGameRecord | undefined>);
      }
      if (existing) {
        store.put({
          ...existing,
          ...rec,
          id: existing.id,
          whiteAccuracy: rec.whiteAccuracy ?? existing.whiteAccuracy,
          blackAccuracy: rec.blackAccuracy ?? existing.blackAccuracy,
          analysisSummary: rec.analysisSummary ?? existing.analysisSummary,
        });
        updated++;
      } else {
        store.put(rec);
        added++;
      }
    }
    await txDone(tx);
  } catch {
    // ignore
  }
  return { added, updated };
}

export async function getAllStoredGames(limit = 500): Promise<StoredGameRecord[]> {
  const db = await openDb();
  if (!db) return [];
  try {
    const tx = db.transaction(STORE_GAMES, 'readonly');
    const rows = (await reqToPromise(tx.objectStore(STORE_GAMES).getAll())) as StoredGameRecord[];
    rows.sort((a, b) => {
      const ta = Date.parse(a.date) || 0;
      const tb = Date.parse(b.date) || 0;
      return tb - ta;
    });
    return rows.slice(0, limit);
  } catch {
    return [];
  }
}

export async function getStoredGame(id: string): Promise<StoredGameRecord | null> {
  const db = await openDb();
  if (!db) return null;
  try {
    const tx = db.transaction(STORE_GAMES, 'readonly');
    const row = (await reqToPromise(tx.objectStore(STORE_GAMES).get(id))) as StoredGameRecord | undefined;
    return row ?? null;
  } catch {
    return null;
  }
}

export async function deleteStoredGame(id: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_GAMES, 'readwrite');
    tx.objectStore(STORE_GAMES).delete(id);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function clearStoredGames(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_GAMES, 'readwrite');
    tx.objectStore(STORE_GAMES).clear();
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function updateStoredGameAnalysis(
  id: string,
  summary: PersistedAnalysisSummary,
  fallbackMeta?: Partial<StoredGameRecord>
): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_GAMES, 'readwrite');
    const store = tx.objectStore(STORE_GAMES);
    let existing = (await reqToPromise(store.get(id))) as StoredGameRecord | undefined;
    if (!existing && fallbackMeta?.externalKey) {
      existing = (await reqToPromise(
        store.index('byExternalKey').get(fallbackMeta.externalKey)
      )) as StoredGameRecord | undefined;
    }
    const base: StoredGameRecord = existing ?? {
      id,
      source: inferGameSource({ id, ...(fallbackMeta ?? {}) }),
      date: fallbackMeta?.date || new Date().toISOString(),
      roomCode: fallbackMeta?.roomCode || '',
      whiteName: fallbackMeta?.whiteName || 'Beyaz',
      blackName: fallbackMeta?.blackName || 'Siyah',
      result: fallbackMeta?.result || '*',
      opening:
        fallbackMeta?.opening ||
        (summary.openingEco && summary.openingName
          ? `${summary.openingEco} ${summary.openingName}`
          : ''),
      pgn: fallbackMeta?.pgn || '',
      initialFen: fallbackMeta?.initialFen,
      userColor: fallbackMeta?.userColor,
      userUsername: fallbackMeta?.userUsername,
    };
    const next: StoredGameRecord = {
      ...base,
      whiteAccuracy: summary.whiteAccuracy,
      blackAccuracy: summary.blackAccuracy,
      eco: base.eco || summary.openingEco,
      opening:
        base.opening ||
        (summary.openingEco && summary.openingName
          ? `${summary.openingEco} ${summary.openingName}`
          : ''),
      analysisSummary: summary,
    };
    store.put(next);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function getAllRepertoire(color?: 'w' | 'b'): Promise<RepertoireEntry[]> {
  const db = await openDb();
  if (!db) return [];
  try {
    const tx = db.transaction(STORE_REPERTOIRE, 'readonly');
    const store = tx.objectStore(STORE_REPERTOIRE);
    const rows = color
      ? ((await reqToPromise(store.index('byColor').getAll(color))) as RepertoireEntry[])
      : ((await reqToPromise(store.getAll())) as RepertoireEntry[]);
    return rows.sort((a, b) => a.dueAt - b.dueAt);
  } catch {
    return [];
  }
}

export async function putRepertoireEntry(entry: RepertoireEntry): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_REPERTOIRE, 'readwrite');
    tx.objectStore(STORE_REPERTOIRE).put(entry);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function putRepertoireEntries(entries: RepertoireEntry[]): Promise<number> {
  const db = await openDb();
  if (!db || entries.length === 0) return 0;
  let added = 0;
  try {
    const tx = db.transaction(STORE_REPERTOIRE, 'readwrite');
    const store = tx.objectStore(STORE_REPERTOIRE);
    for (const entry of entries) {
      const existing = (await reqToPromise(store.get(entry.id))) as RepertoireEntry | undefined;
      if (!existing) {
        store.put(entry);
        added++;
      } else {
        store.put({
          ...existing,
          openingName: entry.openingName || existing.openingName,
          note: entry.note ?? existing.note,
          updatedAt: Date.now(),
        });
      }
    }
    await txDone(tx);
  } catch {
    // ignore
  }
  return added;
}

export async function deleteRepertoireEntry(id: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_REPERTOIRE, 'readwrite');
    tx.objectStore(STORE_REPERTOIRE).delete(id);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function getMeta<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  try {
    const tx = db.transaction(STORE_META, 'readonly');
    const row = (await reqToPromise(tx.objectStore(STORE_META).get(key))) as
      | { key: string; value: T }
      | undefined;
    return row ? row.value : null;
  } catch {
    return null;
  }
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key, value });
    await txDone(tx);
  } catch {
    // ignore
  }
}

let migratedOnce = false;

export async function migrateLegacyHistoryToIdb(legacyGames: SavedGame[]): Promise<void> {
  if (migratedOnce || legacyGames.length === 0) return;
  migratedOnce = true;
  const done = await getMeta<boolean>('legacy_history_migrated_v1');
  if (done) return;
  const records: StoredGameRecord[] = legacyGames.map((g) => ({
    ...g,
    source: inferGameSource(g),
  }));
  await putStoredGames(records);
  await setMeta('legacy_history_migrated_v1', true);
}
