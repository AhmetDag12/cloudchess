import { uiText } from '../i18n/language.ts';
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
  pvSan?: string[];
}

export interface TimePressureStats {
  lowClockMoves: { w: number; b: number };
  lowClockMistakes: { w: number; b: number };
  normalMoves: { w: number; b: number };
  normalMistakes: { w: number; b: number };
}

export interface PersistedHighlightRecord {
  ply: number;
  color: 'w' | 'b';
  classification: 'Brilliant' | 'Great';
  san: string;
  motif?: string;
  fenBefore: string;
  textTr?: string;
  textEn?: string;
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
  highlights?: PersistedHighlightRecord[];
  timePressureStats?: TimePressureStats;
}

export interface StoredGameRecord extends SavedGame {
  source: GameSource;
  externalKey?: string;
  legacyExternalKey?: string;
  userUsername?: string;
  timeControl?: string;
  eco?: string;
  analysisSummary?: PersistedAnalysisSummary;
}

export interface RepertoireEntry {
  memory?: import('ts-fsrs').Card;
  leadIn?: string[];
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
const DB_VERSION = 2;
const STORE_GAMES = 'games';
const STORE_REPERTOIRE = 'repertoire';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase | null> | null = null;

// Artan indeks sırasıyla en yeni oyunlar önce gelir. Eşit tarihlerde
// IndexedDB birincil anahtara göre sıralar, eski kararlı sıralama korunur.
function indexedGame(game: StoredGameRecord) {
  return { ...game, historyOrder: -(Date.parse(game.date) || 0) };
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (event) => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_GAMES)) {
            const gs = db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
            gs.createIndex('bySource', 'source', { unique: false });
            gs.createIndex('byExternalKey', 'externalKey', { unique: false });
          }
          if (event.oldVersion < 2) {
            const games = req.transaction!.objectStore(STORE_GAMES);
            if (games.indexNames.contains('byDate')) games.deleteIndex('byDate');
            games.createIndex('byHistoryOrder', 'historyOrder');
            if (event.oldVersion > 0) {
              const request = games.openCursor();
              request.onsuccess = () => {
                const cursor = request.result;
                if (!cursor) return;
                cursor.update(indexedGame(cursor.value));
                cursor.continue();
              };
            }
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
        req.onsuccess = () => {
          const db = req.result;
          db.onversionchange = () => {
            db.close();
            dbPromise = null;
          };
          // A v1 tab may have blocked the upgrade temporarily.
          dbPromise = Promise.resolve(db);
          resolve(db);
        };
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
    tx.objectStore(STORE_GAMES).put(indexedGame(rec));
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

    for (const { legacyExternalKey, ...rec } of records) {
      let existing: StoredGameRecord | undefined;
      if (rec.externalKey) {
        existing = await reqToPromise(extIdx.get(rec.externalKey) as IDBRequest<StoredGameRecord | undefined>);
      }
      // Eski anahtar yalnızca ilk 10 yarım hamleyi kapsıyordu.
      // Kaydı ancak oyun gerçekten aynıysa yeni anahtara taşı.
      if (!existing && legacyExternalKey) {
        const legacy = await reqToPromise(extIdx.get(legacyExternalKey) as IDBRequest<StoredGameRecord | undefined>);
        if (legacy?.pgn === rec.pgn) existing = legacy;
      }
      if (!existing) {
        existing = await reqToPromise(store.get(rec.id) as IDBRequest<StoredGameRecord | undefined>);
      }
      if (existing) {
        store.put(indexedGame({
          ...existing,
          ...rec,
          id: existing.id,
          userColor: rec.userColor === undefined ? existing.userColor : rec.userColor,
          whiteAccuracy: rec.whiteAccuracy ?? existing.whiteAccuracy,
          blackAccuracy: rec.blackAccuracy ?? existing.blackAccuracy,
          analysisSummary: rec.analysisSummary ?? existing.analysisSummary,
        }));
        updated++;
      } else {
        store.put(indexedGame(rec));
        added++;
      }
    }
    await txDone(tx);
  } catch {
    // A failed transaction rolls back all writes, including earlier requests.
    return { added: 0, updated: 0 };
  }
  return { added, updated };
}

export async function getAllStoredGames(limit = 500): Promise<StoredGameRecord[]> {
  if (limit < 1 || !Number.isFinite(limit)) return [];
  const db = await openDb();
  if (!db) return [];
  try {
    const tx = db.transaction(STORE_GAMES, 'readonly');
    const index = tx.objectStore(STORE_GAMES).index('byHistoryOrder');
    return await reqToPromise(index.getAll(undefined, Math.floor(limit)));
  } catch {
    return [];
  }
}

export async function hasStoredGamesOrRepertoire(): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  try {
    const tx = db.transaction([STORE_GAMES, STORE_REPERTOIRE], 'readonly');
    const [gamesCount, repCount] = await Promise.all([
      reqToPromise(tx.objectStore(STORE_GAMES).count()),
      reqToPromise(tx.objectStore(STORE_REPERTOIRE).count()),
    ]);
    return gamesCount > 0 || repCount > 0;
  } catch {
    return false;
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
      whiteName: fallbackMeta?.whiteName || uiText("Beyaz", "White"),
      blackName: fallbackMeta?.blackName || uiText("Siyah", "Black"),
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
      ...(fallbackMeta?.userColor !== undefined ? { userColor: fallbackMeta.userColor } : {}),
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
    store.put(indexedGame(next));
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

export async function savePositionReview(entries: RepertoireEntry[]): Promise<void> {
  const db = await openDb();
  if (!db) throw new Error('IndexedDB unavailable');
  const tx = db.transaction(STORE_REPERTOIRE, 'readwrite');
  const store = tx.objectStore(STORE_REPERTOIRE);
  for (const entry of entries) store.put(entry);
  await txDone(tx);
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
          leadIn: entry.leadIn ?? existing.leadIn,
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

export async function clearRepertoireEntries(): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_REPERTOIRE, 'readwrite');
    tx.objectStore(STORE_REPERTOIRE).clear();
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
  const { added, updated } = await putStoredGames(records);
  if (added + updated === records.length) {
    await setMeta('legacy_history_migrated_v1', true);
  } else {
    migratedOnce = false;
  }
}
