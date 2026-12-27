import { STUDIES_STORAGE_KEY, mergeStudies, parseStudies, type StudyRecord } from './studies.ts';
import { uiText } from '../i18n/language.ts';
import type { GameAnalysis, MoveClass, PhaseAccuracy } from '../engine/analyzer';
import type { SavedGame } from './history';

export type GameSource = 'cloudchess' | 'bot' | 'lichess' | 'chesscom' | 'pgn';

export type PieceLetter = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface PersistedMistakeRecord {
  ply: number;
  color: 'w' | 'b';
  phase: 'opening' | 'middlegame' | 'endgame';
  classification: MoveClass;
  motif?: string;
  puzzleTheme?: string;
  textTr?: string;
  textEn?: string;
  refutationSan?: string;
  winDrop: number;
  cpLoss: number;
  clockSec?: number;
  spentSec?: number;
  piece?: PieceLetter;
  fenBefore: string;
  prevMoveUci?: string;
  playedSan: string;
  bestMoveUci: string;
  bestMoveSan: string;
  best2Uci?: string;
  best2San?: string;
  best2CpDiff?: number;
  refutationPvUci?: string[];
  pvSan?: string[];
  source?: 'stockfish' | 'eval_only';
}

export interface TimePressureStats {
  lowClockMoves: { w: number; b: number };
  lowClockMistakes: { w: number; b: number };
  normalMoves: { w: number; b: number };
  normalMistakes: { w: number; b: number };
}

export interface EvalExtremaSummary {
  maxW: number;
  minW: number;
  openingExitCp?: number;
}

export interface PieceStatBucket {
  moves: number;
  errors: number;
  accSum: number;
}

export type SidePieceStats = Record<PieceLetter, PieceStatBucket>;

export interface TimeBehaviorSummary {
  fastMistakes: { w: number; b: number };
  phaseTimeMs: { w: [number, number, number]; b: [number, number, number] };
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
  evalExtrema?: EvalExtremaSummary;
  pieceStats?: { w: SidePieceStats; b: SidePieceStats };
  timeBehavior?: TimeBehaviorSummary;
}

export interface MistakeCardRecord {
  id: string;
  memory: import('ts-fsrs').Card;
  suspended?: boolean;
  lastReviewedAt: number;
  attempts: number;
  cleanSolves: number;
}

export interface StoredGameRecord extends SavedGame {
  source: GameSource;
  externalKey?: string;
  legacyExternalKey?: string;
  userUsername?: string;
  timeControl?: string;
  eco?: string;
  analysisSummary?: PersistedAnalysisSummary;
  cachedAnalysis?: GameAnalysis;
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
  opponentNote?: string;
  folder?: string;
  tags?: string[];
  suspended?: boolean;
  shapes?: import('../utils/variationTree.ts').BoardAnnotationShape[];
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lapses: number;
  createdAt: number;
  updatedAt: number;
}

const DB_NAME = 'cloudchess_db_v1';
const DB_VERSION = 4;
const STORE_STUDIES = 'studies';
const STORE_GAMES = 'games';
const STORE_REPERTOIRE = 'repertoire';
const STORE_MISTAKE_CARDS = 'mistake_cards';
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
          if (!db.objectStoreNames.contains(STORE_STUDIES)) {
            db.createObjectStore(STORE_STUDIES, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORE_MISTAKE_CARDS)) {
            db.createObjectStore(STORE_MISTAKE_CARDS, { keyPath: 'id' });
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

async function mergeStoredGames(store: IDBObjectStore, records: StoredGameRecord[]) {
  let added = 0;
  let updated = 0;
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
  return { added, updated };
}

export async function putStoredGames(records: StoredGameRecord[]): Promise<{ added: number; updated: number }> {
  const db = await openDb();
  if (!db || records.length === 0) return { added: 0, updated: 0 };
  try {
    const tx = db.transaction(STORE_GAMES, 'readwrite');
    const counts = await mergeStoredGames(tx.objectStore(STORE_GAMES), records);
    await txDone(tx);
    return counts;
  } catch {
    return { added: 0, updated: 0 };
  }
}

export async function getAllStoredGames(limit: number | null = 500): Promise<StoredGameRecord[]> {
  if (limit !== null && (limit < 1 || !Number.isFinite(limit))) return [];
  const db = await openDb();
  if (!db) return [];
  try {
    const tx = db.transaction(STORE_GAMES, 'readonly');
    const index = tx.objectStore(STORE_GAMES).index('byHistoryOrder');
    return await reqToPromise(limit === null ? index.getAll() : index.getAll(undefined, Math.floor(limit)));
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
      ...(fallbackMeta?.cachedAnalysis ? { cachedAnalysis: fallbackMeta.cachedAnalysis } : {}),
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

async function mergeRepertoire(store: IDBObjectStore, entries: RepertoireEntry[]) {
  let added = 0;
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
  return added;
}

export async function putRepertoireEntries(entries: RepertoireEntry[]): Promise<number> {
  const db = await openDb();
  if (!db || entries.length === 0) return 0;
  try {
    const tx = db.transaction(STORE_REPERTOIRE, 'readwrite');
    const added = await mergeRepertoire(tx.objectStore(STORE_REPERTOIRE), entries);
    await txDone(tx);
    return added;
  } catch {
    return 0;
  }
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

// Keep the original local copy until IndexedDB confirms the entire migration.
async function studyDb(): Promise<IDBDatabase> {
  const db = await openDb();
  if (!db) throw new Error('IndexedDB unavailable');
  const raw = localStorage.getItem(STUDIES_STORAGE_KEY);
  if (raw !== null) {
    const legacy = parseStudies(raw);
    const tx = db.transaction(STORE_STUDIES, 'readwrite');
    const store = tx.objectStore(STORE_STUDIES);
    const current = await reqToPromise(store.getAll());
    for (const study of mergeStudies(legacy, current)) store.put(study);
    await txDone(tx);
    if (localStorage.getItem(STUDIES_STORAGE_KEY) === raw) localStorage.removeItem(STUDIES_STORAGE_KEY);
  }
  return db;
}

export async function loadStudies(): Promise<StudyRecord[]> {
  const db = await studyDb();
  const tx = db.transaction(STORE_STUDIES, 'readonly');
  const rows: StudyRecord[] = await reqToPromise(tx.objectStore(STORE_STUDIES).getAll());
  return rows.sort((a, b) => b.updatedAt - a.updatedAt);
}

// Read and write a single notebook under the same lock to preserve other chapters.
export async function editStudy(
  id: string, change: (current: StudyRecord | undefined) => StudyRecord | null
): Promise<void> {
  const db = await studyDb();
  const tx = db.transaction(STORE_STUDIES, 'readwrite');
  const store = tx.objectStore(STORE_STUDIES);
  const next = change(await reqToPromise(store.get(id)));
  if (next) store.put({ ...next, id, updatedAt: Date.now() });
  else store.delete(id);
  await txDone(tx);
}

export function autosaveChapter(studyId: string, chapterId: string, pgn: string, initialFen: string) {
  return editStudy(studyId, study => {
    if (!study?.chapters.some(ch => ch.id === chapterId)) throw new Error('Missing chapter');
    return {
      ...study,
      chapters: study.chapters.map(ch => ch.id === chapterId
        ? { ...ch, pgn, initialFen, updatedAt: Date.now() } : ch),
    };
  });
}

export async function getAllMistakeCards(): Promise<MistakeCardRecord[]> {
  const db = await openDb();
  if (!db) return [];
  try {
    const tx = db.transaction(STORE_MISTAKE_CARDS, 'readonly');
    const rows = (await reqToPromise(tx.objectStore(STORE_MISTAKE_CARDS).getAll())) as MistakeCardRecord[];
    return rows.map((row) => ({
      ...row,
      memory: {
        ...row.memory,
        due: row.memory.due instanceof Date ? row.memory.due : new Date(row.memory.due),
        last_review:
          row.memory.last_review === undefined
            ? undefined
            : row.memory.last_review instanceof Date
              ? row.memory.last_review
              : new Date(row.memory.last_review),
      },
    }));
  } catch {
    return [];
  }
}

export async function putMistakeCard(card: MistakeCardRecord): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_MISTAKE_CARDS, 'readwrite');
    tx.objectStore(STORE_MISTAKE_CARDS).put(card);
    await txDone(tx);
  } catch {
    // ignore storage errors
  }
}

export async function putMistakeCards(cards: MistakeCardRecord[]): Promise<void> {
  if (cards.length === 0) return;
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_MISTAKE_CARDS, 'readwrite');
    const store = tx.objectStore(STORE_MISTAKE_CARDS);
    for (const card of cards) store.put(card);
    await txDone(tx);
  } catch {
    // ignore
  }
}

export async function deleteMistakeCard(id: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_MISTAKE_CARDS, 'readwrite');
    tx.objectStore(STORE_MISTAKE_CARDS).delete(id);
    await txDone(tx);
  } catch {
    // ignore
  }
}

async function mergeMistakeCards(store: IDBObjectStore, cards: MistakeCardRecord[]) {
  let imported = 0;
  for (const card of cards) {
    const existing = (await reqToPromise(store.get(card.id))) as MistakeCardRecord | undefined;
    if (!existing) {
      store.put(card);
      imported++;
    } else if (card.lastReviewedAt > existing.lastReviewedAt) {
      store.put({
        ...card,
        attempts: Math.max(existing.attempts, card.attempts),
        cleanSolves: Math.max(existing.cleanSolves, card.cleanSolves),
      });
      imported++;
    }
  }
  return imported;
}

// Read the full stores in one snapshot. UI history limits and fallback empty
// lists would silently turn an incomplete read into a destructive backup.
export async function readBackupStores(): Promise<{
  games: StoredGameRecord[];
  repertoire: RepertoireEntry[];
  studies: StudyRecord[];
  mistakeCards: MistakeCardRecord[];
}> {
  const db = await studyDb();
  const tx = db.transaction(
    [STORE_GAMES, STORE_REPERTOIRE, STORE_STUDIES, STORE_MISTAKE_CARDS],
    'readonly'
  );
  const [games, repertoire, studies, mistakeCards] = await Promise.all([
    reqToPromise(tx.objectStore(STORE_GAMES).getAll()),
    reqToPromise(tx.objectStore(STORE_REPERTOIRE).getAll()),
    reqToPromise(tx.objectStore(STORE_STUDIES).getAll()),
    reqToPromise(tx.objectStore(STORE_MISTAKE_CARDS).getAll()),
    txDone(tx),
  ]);
  return { games, repertoire, studies, mistakeCards };
}

export async function restoreBackupStores(
  games: StoredGameRecord[],
  repertoire: RepertoireEntry[],
  mode: 'merge' | 'replace',
  studies: StudyRecord[],
  mistakeCards?: MistakeCardRecord[]
) {
  const db = await studyDb();
  const tx = db.transaction(
    [STORE_GAMES, STORE_REPERTOIRE, STORE_STUDIES, STORE_MISTAKE_CARDS],
    'readwrite'
  );
  const gameStore = tx.objectStore(STORE_GAMES);
  const cardStore = tx.objectStore(STORE_REPERTOIRE);
  const studyStore = tx.objectStore(STORE_STUDIES);
  const mistakeStore = tx.objectStore(STORE_MISTAKE_CARDS);
  try {
    let repertoireImported = repertoire.length;
    if (mode === 'replace') {
      // Clear and add in the same transaction. Duplicate IDs must abort it.
      gameStore.clear();
      cardStore.clear();
      studyStore.clear();
      if (mistakeCards !== undefined) {
        mistakeStore.clear();
        for (const mc of mistakeCards) mistakeStore.add(mc);
      }
      for (const study of studies) studyStore.add(study);
      for (const game of games) gameStore.add(indexedGame(game));
      for (const entry of repertoire) cardStore.add(entry);
    } else {
      if (studies.length) {
        const current = await reqToPromise(studyStore.getAll());
        for (const study of mergeStudies(current, studies)) studyStore.put(study);
      }
      await mergeStoredGames(gameStore, games);
      repertoireImported = await mergeRepertoire(cardStore, repertoire);
      if (mistakeCards && mistakeCards.length) {
        await mergeMistakeCards(mistakeStore, mistakeCards);
      }
    }
    await txDone(tx);
    return { gamesImported: games.length, repertoireImported };
  } catch (error) {
    // Synchronous exceptions (e.g. an invalid key) do not auto-abort.
    try { tx.abort(); } catch { /* Already aborted. */ }
    throw error;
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
