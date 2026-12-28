import { validAttempts, readAttempts, mergeAttempts } from './adaptivePuzzles.ts';
import { validPuzzleQueue, readPuzzleQueue, mergePuzzleQueues } from './puzzleReview.ts';
import { validSchedule } from './mistakeCoach.ts';
import { uiText } from '../i18n/language.ts';
import { mergeStudies, sanitizeStudies, parseStudies, STUDIES_STORAGE_KEY } from '../storage/studies.ts';
import type { MistakeCardRecord, RepertoireEntry, StoredGameRecord } from '../storage/idb.ts';

export const BACKUP_FORMAT = 'cloudchess-backup' as const;
export const BACKUP_SCHEMA_VERSION = 1 as const;
export const BACKUP_APP_VERSION = '5.12.0' as const;

/**
 * Strictly allowlisted non-secret localStorage keys included in backups.
 * Auth tokens, account codes, Lichess tokens, and room tokens are NEVER exported or imported.
 */
const RETRY_PREFIX = 'cc_retry_v1.current.';
const TRAINING_KEYS = [
  'cloudchess_lesson_session_v1',
  'cloudchess_opening_lines_v1',
  'cloudchess_traps_studied_v1',
  ...['', 'opening', 'middlegame', 'endgame', 'phase', 'schedule', 'puzzles', 'adaptive'].map(phase => RETRY_PREFIX + phase),
];

function deviceKey(key: string, owner: string) {
  return key.startsWith(RETRY_PREFIX) ? 'cc_retry_v1.' + owner + '.' + key.slice(RETRY_PREFIX.length) : key;
}

const PREF_KEYS = [
  'cloudchess_settings_v1',
  'cloudchess_tema_v1',
  'cloudchess_lang_v1',
  'chess_muted',
  'chess_sound_theme',
  'chess_sound_volume',
  'cloudchess_cloud_analysis_v1',
] as const;

const PREF_KEY_SET = new Set<string>(PREF_KEYS);

export const BACKUP_ALLOWED_LS_KEYS = [
  ...TRAINING_KEYS,
  ...PREF_KEYS,
  'cloudchess_puzzle_stats_v1',
  'cloudchess_coord_best_v1',
  'cloudchess_puzzle_storm_v1',
  'cloudchess_endgame_progress_v1',
  'cloudchess_positional_progress_v1',
  'cloudchess_tactics_lessons_v1',
  'cloudchess_course_progress_v1',
  'cloudchess_lesson_fsrs_v1',
  'cloudchess_style_v1',
  'cloudchess_cinema_v1',
  'cloudchess_atlas_v1',
  'cloudchess_visual_v1',
  'cc_learning_path',
  'cloudchess_weekly_plan_v1',
  'cloudchess_studies_v1',
  'chess_game_history_v1',
] as const;

const ALLOWED_KEY_SET = new Set<string>(BACKUP_ALLOWED_LS_KEYS);

export interface CloudChessBackupV1 {
  format: typeof BACKUP_FORMAT;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  appVersion: string;
  exportedAt: string;
  localStorage: Record<string, string>;
  games: StoredGameRecord[];
  repertoire: RepertoireEntry[];
  mistakeCards?: MistakeCardRecord[];
}

function isValidStoredGame(raw: unknown): raw is StoredGameRecord {
  if (!raw || typeof raw !== 'object') return false;
  const g = raw as Partial<StoredGameRecord>;
  return (
    typeof g.id === 'string' &&
    g.id.trim().length > 0 &&
    typeof g.pgn === 'string' &&
    typeof g.result === 'string' &&
    typeof g.date === 'string' &&
    typeof g.roomCode === 'string' &&
    typeof g.opening === 'string'
  );
}

function validCardDate(value: unknown): boolean {
  return value instanceof Date ? Number.isFinite(value.getTime()) :
    typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isValidMistakeCardRecord(raw: unknown): raw is MistakeCardRecord {
  if (!raw || typeof raw !== 'object') return false;
  const c = raw as Partial<MistakeCardRecord>;
  return (
    typeof c.id === 'string' &&
    c.id.trim().length > 0 &&
    c.memory !== undefined &&
    c.memory !== null &&
    typeof c.memory === 'object' &&
    validCardDate(c.memory.due) &&
    (c.memory.last_review === undefined || validCardDate(c.memory.last_review)) &&
    (c.suspended === undefined || typeof c.suspended === 'boolean') &&
    [c.lastReviewedAt, c.attempts, c.cleanSolves].every(
      (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0
    )
  );
}

function isValidRepertoireEntry(raw: unknown): raw is RepertoireEntry {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<RepertoireEntry>;
  return (
    typeof r.id === 'string' &&
    r.id.trim().length > 0 &&
    (r.color === 'w' || r.color === 'b') &&
    typeof r.fenBefore === 'string' &&
    typeof r.uci === 'string' &&
    typeof r.san === 'string' &&
    typeof r.fenAfter === 'string' &&
    typeof r.normFenBefore === 'string' &&
    (r.memory === undefined || (r.memory !== null && validCardDate(r.memory.due) &&
      (r.memory.last_review === undefined || validCardDate(r.memory.last_review)))) &&
    [r.easeFactor, r.intervalDays, r.repetitions, r.dueAt, r.lapses, r.createdAt, r.updatedAt].every(Number.isFinite)
  );
}

function validStorageValue(key: string, value: string): boolean {
  if (key === 'cloudchess_lang_v1') return value === 'en' || value === 'tr';
  if (key === 'cloudchess_tema_v1') return ['acik', 'koyu', 'sistem'].includes(value);
  if (key === 'chess_muted') return ['0', '1', 'true', 'false'].includes(value);
  if (key === 'chess_sound_theme') return /^[a-z0-9_-]{1,24}$/i.test(value);
  if (key === 'chess_sound_volume') {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n <= 1;
  }
  if (key === 'cloudchess_cloud_analysis_v1') return value === 'on' || value === 'off';
  const data = safeJsonParse(value);
  if (key === 'cc_learning_path') return Array.isArray(data) && data.every(id => typeof id === 'string');
  if (key === 'chess_game_history_v1') return Array.isArray(data) && data.every(isValidStoredGame);
  if (key === STUDIES_STORAGE_KEY) {
    try { parseStudies(value); return true; } catch { return false; }
  }
  if (key === 'cloudchess_traps_studied_v1') return Array.isArray(data) && data.every(id => typeof id === 'string');
  if (key === 'cloudchess_opening_lines_v1') {
    return Array.isArray(data) && data.every(line => line && typeof line.moves === 'string' &&
      typeof line.starred === 'boolean' && [line.white, line.black].every(n => n === undefined || Number.isFinite(n)));
  }
  if (key === RETRY_PREFIX + 'adaptive') return validAttempts(data);
  if (key === RETRY_PREFIX + 'puzzles') return validPuzzleQueue(data);
  if (key === RETRY_PREFIX + 'phase') return ['', 'opening', 'middlegame', 'endgame'].includes(value);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  if (key === 'cloudchess_lesson_session_v1') {
    return 'id' in data && typeof data.id === 'string' && 'moves' in data &&
      Array.isArray(data.moves) && data.moves.every(move => typeof move === 'string');
  }
  if (key === RETRY_PREFIX + 'schedule') return validSchedule(data);
  if (key.startsWith(RETRY_PREFIX)) {
    return 'deck' in data && typeof data.deck === 'string' && 'queue' in data &&
      Array.isArray(data.queue) && 'results' in data && Array.isArray(data.results);
  }
  if (key === 'cloudchess_settings_v1') {
    const s = data as Record<string, unknown>;
    if (
      s.confirmMove !== undefined &&
      s.confirmMove !== 'off' &&
      s.confirmMove !== 'correspondence' &&
      s.confirmMove !== 'always'
    ) {
      return false;
    }
    if (s.alwaysAutoQueen !== undefined && typeof s.alwaysAutoQueen !== 'boolean') return false;
    if (s.premoveEnabled !== undefined && typeof s.premoveEnabled !== 'boolean') return false;
    return true;
  }
  if (key === 'cloudchess_endgame_progress_v1' || key === 'cloudchess_positional_progress_v1') {
    return 'completedIds' in data && Array.isArray(data.completedIds) &&
      data.completedIds.every(id => typeof id === 'string');
  }
  return true;
}

function validRecords<T extends { id: string }>(
  rows: unknown, valid: (row: unknown) => row is T
): rows is T[] {
  return Array.isArray(rows) && rows.every(valid) && new Set(rows.map(row => row.id)).size === rows.length;
}

export function sanitizeBackupPayload(
  raw: unknown
): { ok: true; data: CloudChessBackupV1 } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: uiText('Geçersiz yedek dosyası.', 'Invalid backup file.') };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.format !== BACKUP_FORMAT) {
    return { ok: false, error: uiText('Yedek biçimi tanınmadı.', 'Unrecognized backup format.') };
  }
  if (obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: uiText('Yedek sürümü desteklenmiyor.', 'Unsupported backup schema version.') };
  }

  const { localStorage: values, games, repertoire, mistakeCards } = obj;
  const invalid = {
    ok: false,
    error: uiText('Yedek eksik veya bozuk. Veriler değiştirilmedi.', 'Incomplete or corrupt backup. No data was changed.'),
  } as const;
  if (
    !values ||
    typeof values !== 'object' ||
    Array.isArray(values) ||
    !validRecords(games, isValidStoredGame) ||
    !validRecords(repertoire, isValidRepertoireEntry) ||
    (mistakeCards !== undefined && !validRecords(mistakeCards, isValidMistakeCardRecord))
  ) {
    return invalid;
  }

  const cleanLs: Record<string, string> = {};
  for (const [key, val] of Object.entries(values)) {
    if (!ALLOWED_KEY_SET.has(key)) continue;
    if (typeof val !== 'string' || !validStorageValue(key, val)) return invalid;
    cleanLs[key] = val;
  }

  return {
    ok: true,
    data: {
      format: BACKUP_FORMAT,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : BACKUP_APP_VERSION,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      localStorage: cleanLs,
      games,
      // JSON stores FSRS dates as strings. Practice and review expect Date objects.
      repertoire: repertoire.map(entry => {
        const { memory } = entry;
        if (!memory) return entry;
        return {
          ...entry,
          memory: {
            ...memory,
            due: new Date(memory.due),
            last_review: memory.last_review === undefined ? undefined : new Date(memory.last_review),
          },
        };
      }),
      ...(mistakeCards !== undefined
        ? {
            mistakeCards: mistakeCards.map((card) => ({
              ...card,
              memory: {
                ...card.memory,
                due: new Date(card.memory.due),
                last_review:
                  card.memory.last_review === undefined
                    ? undefined
                    : new Date(card.memory.last_review),
              },
            })),
          }
        : {}),
    },
  };
}

function safeJsonParse(raw: string | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function unionStringArrays(a: unknown, b: unknown): string[] {
  const set = new Set<string>();
  if (Array.isArray(a)) {
    for (const v of a) if (typeof v === 'string') set.add(v);
  }
  if (Array.isArray(b)) {
    for (const v of b) if (typeof v === 'string') set.add(v);
  }
  return Array.from(set);
}

export function mergeBackupLocalStorage(
  current: Record<string, string>,
  incoming: Record<string, string>,
  mode: 'merge' | 'replace'
): Record<string, string> {
  const next: Record<string, string> = {};

  for (const [key, val] of Object.entries(incoming)) {
    if (!ALLOWED_KEY_SET.has(key) || typeof val !== 'string') continue;

    if (mode === 'replace') {
      next[key] = val;
      continue;
    }

    const curRaw = current[key];
    if (!curRaw) {
      next[key] = val;
      continue;
    }

    if (PREF_KEY_SET.has(key)) {
      // Keep current device preferences in merge mode unless absent.
      next[key] = curRaw;
      continue;
    }

    if (key === 'cloudchess_endgame_progress_v1') {
      const cur = (safeJsonParse(curRaw) || {}) as { completedIds?: unknown; attempts?: Record<string, number> };
      const inc = (safeJsonParse(val) || {}) as { completedIds?: unknown; attempts?: Record<string, number> };
      const attempts: Record<string, number> = {};
      if (cur.attempts && typeof cur.attempts === 'object') {
        for (const [id, n] of Object.entries(cur.attempts)) {
          if (typeof n === 'number' && Number.isFinite(n)) attempts[id] = n;
        }
      }
      if (inc.attempts && typeof inc.attempts === 'object') {
        for (const [id, n] of Object.entries(inc.attempts)) {
          if (typeof n === 'number' && Number.isFinite(n)) {
            attempts[id] = Math.max(attempts[id] ?? 0, n);
          }
        }
      }
      next[key] = JSON.stringify({
        completedIds: unionStringArrays(cur.completedIds, inc.completedIds),
        attempts,
      });
      continue;
    }

    if (key === 'cloudchess_positional_progress_v1') {
      const cur = (safeJsonParse(curRaw) || {}) as { completedIds?: unknown };
      const inc = (safeJsonParse(val) || {}) as { completedIds?: unknown };
      next[key] = JSON.stringify({
        completedIds: unionStringArrays(cur.completedIds, inc.completedIds),
      });
      continue;
    }

    if (key === 'cloudchess_opening_lines_v1') {
      type Line = { moves: string; starred: boolean; white?: number; black?: number };
      const lines = new Map<string, Line>();
      for (const raw of [curRaw, val]) {
        const list = safeJsonParse(raw);
        if (!Array.isArray(list)) continue;
        for (const line of list as Line[]) {
          const old = lines.get(line.moves);
          const combined = { ...line, starred: line.starred || Boolean(old?.starred) };
          for (const side of ['white', 'black'] as const) {
            const best = old?.[side];
            if (best !== undefined) combined[side] = Math.max(best, line[side] ?? 0);
          }
          lines.set(line.moves, combined);
        }
      }
      next[key] = JSON.stringify([...lines.values()]);
      continue;
    }

    if (key === RETRY_PREFIX + 'adaptive') {
      next[key] = JSON.stringify(mergeAttempts(readAttempts(curRaw), readAttempts(val)));
      continue;
    }
    if (key === RETRY_PREFIX + 'puzzles') {
      next[key] = JSON.stringify(mergePuzzleQueues(readPuzzleQueue(curRaw), readPuzzleQueue(val)));
      continue;
    }
    if (key === RETRY_PREFIX + 'schedule') {
      const combined = {...JSON.parse(val), ...JSON.parse(curRaw)};
      next[key] = JSON.stringify(Object.fromEntries(Object.entries(combined).slice(-2000)));
      continue;
    }
    if (key.startsWith(RETRY_PREFIX) || key === 'cloudchess_lesson_session_v1') {
      next[key] = curRaw;
      continue;
    }

    if (key === 'cloudchess_weekly_plan_v1') {
      const cur = JSON.parse(curRaw);
      const inc = JSON.parse(val);
      if (Array.isArray(cur.days) && Array.isArray(inc.days)) {
        for (const day of cur.days) {
          const other = inc.days.find((d: {dateIso: string; theme: string}) => d.dateIso === day.dateIso && d.theme === day.theme);
          if (other) day.completedCount = Math.max(day.completedCount, other.completedCount);
        }
      }
      next[key] = JSON.stringify(cur);
      continue;
    }

    if (key === 'cc_learning_path' || key === 'cloudchess_traps_studied_v1') {
      next[key] = JSON.stringify(unionStringArrays(safeJsonParse(curRaw), safeJsonParse(val)));
      continue;
    }

    if (key === 'cloudchess_puzzle_stats_v1') {
      const cur = (safeJsonParse(curRaw) || {}) as Record<string, unknown>;
      const inc = (safeJsonParse(val) || {}) as Record<string, unknown>;
      const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
      const curDate = typeof cur.dailySolvedDate === 'string' ? cur.dailySolvedDate : null;
      const incDate = typeof inc.dailySolvedDate === 'string' ? inc.dailySolvedDate : null;
      const latestDate =
        curDate && incDate ? (curDate >= incDate ? curDate : incDate) : curDate || incDate;
      const latestStreak =
        curDate === latestDate
          ? Math.max(num(cur.dailyStreak), incDate === latestDate ? num(inc.dailyStreak) : 0)
          : num(inc.dailyStreak);
      const solvedDates = unionStringArrays(cur.dailySolvedDates, inc.dailySolvedDates)
        .sort()
        .slice(-30);
      const solvedIds = unionStringArrays(cur.solvedIds, inc.solvedIds).slice(-500);
      const merged = {
        ...inc,
        ...cur,
        rating: num(cur.attempted) >= num(inc.attempted) ? num(cur.rating, 1500) : num(inc.rating, 1500),
        streak: Math.max(num(cur.streak), num(inc.streak)),
        bestStreak: Math.max(num(cur.bestStreak), num(inc.bestStreak)),
        solved: Math.max(num(cur.solved), num(inc.solved)),
        attempted: Math.max(num(cur.attempted), num(inc.attempted)),
        dailySolvedDate: latestDate,
        dailyStreak: latestStreak,
        bestDailyStreak: Math.max(num(cur.bestDailyStreak), num(inc.bestDailyStreak)),
        dailySolvedDates: solvedDates,
        solvedIds,
      };
      next[key] = JSON.stringify(merged);
      continue;
    }

    if (key === 'cloudchess_puzzle_storm_v1') {
      const cur = (safeJsonParse(curRaw) || {}) as Record<string, unknown>;
      const inc = (safeJsonParse(val) || {}) as Record<string, unknown>;
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
      next[key] = JSON.stringify({
        bestScore: Math.max(num(cur.bestScore), num(inc.bestScore)),
        bestStreak: Math.max(num(cur.bestStreak), num(inc.bestStreak)),
        runs: Math.max(num(cur.runs), num(inc.runs)),
      });
      continue;
    }

    if (key === 'cloudchess_coord_best_v1') {
      const cur = (safeJsonParse(curRaw) || {}) as Record<string, unknown>;
      const inc = (safeJsonParse(val) || {}) as Record<string, unknown>;
      const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
      next[key] = JSON.stringify({
        white: Math.max(num(cur.white), num(inc.white)),
        black: Math.max(num(cur.black), num(inc.black)),
        random: Math.max(num(cur.random), num(inc.random)),
      });
      continue;
    }

    if (key === 'cloudchess_studies_v1') {
      const curList = sanitizeStudies(safeJsonParse(curRaw));
      const incList = sanitizeStudies(safeJsonParse(val));
      next[key] = JSON.stringify(mergeStudies(curList, incList));
      continue;
    }

    if (key === 'chess_game_history_v1') {
      const curArr = safeJsonParse(curRaw);
      const incArr = safeJsonParse(val);
      const byId = new Map<string, Record<string, unknown>>();
      for (const list of [incArr, curArr]) {
        if (!Array.isArray(list)) continue;
        for (const item of list) {
          if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
            byId.set((item as { id: string }).id, item as Record<string, unknown>);
          }
        }
      }
      const merged = Array.from(byId.values())
        .sort((a, b) => (Date.parse(String(b.date || '')) || 0) - (Date.parse(String(a.date || '')) || 0))
        .slice(0, 60);
      next[key] = JSON.stringify(merged);
      continue;
    }

    next[key] = val;
  }

  return next;
}

function readLocalValues(owner: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const key of BACKUP_ALLOWED_LS_KEYS) {
    if (key === STUDIES_STORAGE_KEY) continue;
    const value = localStorage.getItem(deviceKey(key, owner));
    if (value !== null) values[key] = value;
  }
  return values;
}

export async function buildLocalBackup(owner = 'guest'): Promise<CloudChessBackupV1> {
  const idb = await import('../storage/idb.ts');
  const { studies, ...snapshot } = await idb.readBackupStores();
  const values = readLocalValues(owner);
  // Preserve the v1 wire format without copying large notebooks back to localStorage.
  if (studies.length) values[STUDIES_STORAGE_KEY] = JSON.stringify(studies);
  const backup = sanitizeBackupPayload({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: BACKUP_APP_VERSION,
    exportedAt: new Date().toISOString(),
    localStorage: values,
    ...snapshot,
  });
  if (!backup.ok) throw new Error(backup.error);
  return backup.data;
}

export async function downloadLocalBackup(owner = 'guest'): Promise<{
  gamesCount: number;
  repertoireCount: number;
  studiesCount: number;
  keysCount: number;
}> {
  const backup = await buildLocalBackup(owner);
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const stamp = backup.exportedAt.slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cloudchess-backup-${stamp}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  const studiesCount = backup.localStorage[STUDIES_STORAGE_KEY]
    ? parseStudies(backup.localStorage[STUDIES_STORAGE_KEY]).length
    : 0;
  return {
    gamesCount: backup.games.length,
    repertoireCount: backup.repertoire.length,
    studiesCount,
    keysCount: Object.keys(backup.localStorage).length,
  };
}

export async function importLocalBackup(
  jsonText: string,
  mode: 'merge' | 'replace',
  owner = 'guest'
): Promise<
  | {
      ok: true;
      gamesImported: number;
      repertoireImported: number;
      studiesImported: number;
      keysUpdated: number;
    }
  | { ok: false; error: string }
> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: uiText('Yedek dosyası geçerli JSON içermiyor.', 'Backup file is not valid JSON.') };
  }

  const clean = sanitizeBackupPayload(parsed);
  if (!clean.ok) return clean;

  const { games, repertoire, mistakeCards, localStorage: incoming } = clean.data;
  if (
    mode === 'replace' &&
    !games.length &&
    !repertoire.length &&
    !(mistakeCards && mistakeCards.length) &&
    !Object.keys(incoming).length
  ) {
    return { ok: false, error: uiText('Boş yedekle verilerin üzerine yazılamaz.', 'Cannot replace data with an empty backup.') };
  }

  // localStorage cannot participate in an IndexedDB transaction. Keep the
  // previous values of changed keys until both stores have committed.
  const undo: Array<[string, string | undefined]> = [];
  try {
    const idb = await import('../storage/idb.ts');
    const current = readLocalValues(owner);
    const next = mergeBackupLocalStorage(current, incoming, mode);
    const isPre56PrefKey = (k: string) =>
      (k === 'chess_muted' ||
        k === 'chess_sound_theme' ||
        k === 'chess_sound_volume' ||
        k === 'cloudchess_cloud_analysis_v1') &&
      /^5\.[12345]\./.test(clean.data.appVersion);
    for (const key of BACKUP_ALLOWED_LS_KEYS) {
      if (key === STUDIES_STORAGE_KEY) continue;
      if (!(key in next) && (mode === 'merge' ||
        isPre56PrefKey(key) ||
        (key === RETRY_PREFIX + 'adaptive' && /^5\.[1234]\./.test(clean.data.appVersion)) ||
        (key === RETRY_PREFIX + 'puzzles' && /^5\.[123]\./.test(clean.data.appVersion)) ||
        (key === RETRY_PREFIX + 'schedule' && /^5\.2\./.test(clean.data.appVersion)) ||
        (TRAINING_KEYS.includes(key) && /^5\.1\./.test(clean.data.appVersion)))) continue;
      const target = deviceKey(key, owner);
      if (current[key] === next[key]) continue;
      if (key in next) localStorage.setItem(target, next[key]);
      else localStorage.removeItem(target);
      undo.push([target, current[key]]);
    }
    const studies = parseStudies(incoming[STUDIES_STORAGE_KEY] ?? '[]');
    const counts = await idb.restoreBackupStores(games, repertoire, mode, studies, mistakeCards);
    return { ok: true, ...counts, studiesImported: studies.length, keysUpdated: Object.keys(next).length };
  } catch {
    let restored = true;
    for (const [key, previous] of undo.reverse()) {
      try {
        if (previous === undefined) localStorage.removeItem(key);
        else localStorage.setItem(key, previous);
      } catch {
        restored = false;
      }
    }
    return {
      ok: false,
      error: restored
        ? uiText('Yedek yüklenemedi. Depolama iznini ve boş alanı kontrol edin.', 'Restore failed. Check storage access and free space.')
        : uiText('Geri yükleme başarısız oldu. Bazı yerel veriler değişmiş olabilir.', 'Restore failed. Some local data may have changed.'),
    };
  }
}
