import { mergeStudies, sanitizeStudies } from '../storage/studies.ts';
import type { RepertoireEntry, StoredGameRecord } from '../storage/idb.ts';

export const BACKUP_FORMAT = 'cloudchess-backup' as const;
export const BACKUP_SCHEMA_VERSION = 1 as const;
export const BACKUP_APP_VERSION = '5.1.1' as const;

/**
 * Strictly allowlisted non-secret localStorage keys included in backups.
 * Auth tokens, account codes, Lichess tokens, and room tokens are NEVER exported or imported.
 */
export const BACKUP_ALLOWED_LS_KEYS = [
  'cloudchess_settings_v1',
  'cloudchess_tema_v1',
  'cloudchess_lang_v1',
  'cloudchess_puzzle_stats_v1',
  'cloudchess_coord_best_v1',
  'cloudchess_puzzle_storm_v1',
  'cloudchess_endgame_progress_v1',
  'cloudchess_positional_progress_v1',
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
}

function isValidStoredGame(raw: unknown): raw is StoredGameRecord {
  if (!raw || typeof raw !== 'object') return false;
  const g = raw as Partial<StoredGameRecord>;
  return (
    typeof g.id === 'string' &&
    g.id.trim().length > 0 &&
    typeof g.pgn === 'string' &&
    typeof g.result === 'string'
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
    typeof r.san === 'string'
  );
}

export function sanitizeBackupPayload(
  raw: unknown
): { ok: true; data: CloudChessBackupV1 } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid backup file: expected JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.format !== BACKUP_FORMAT) {
    return { ok: false, error: 'Unrecognized backup format.' };
  }
  if (obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: 'Unsupported backup schema version.' };
  }

  const cleanLs: Record<string, string> = {};
  if (obj.localStorage && typeof obj.localStorage === 'object' && !Array.isArray(obj.localStorage)) {
    for (const [key, val] of Object.entries(obj.localStorage as Record<string, unknown>)) {
      if (!ALLOWED_KEY_SET.has(key)) continue;
      if (typeof val === 'string') {
        cleanLs[key] = val;
      }
    }
  }

  const games = Array.isArray(obj.games) ? obj.games.filter(isValidStoredGame) : [];
  const repertoire = Array.isArray(obj.repertoire)
    ? obj.repertoire.filter(isValidRepertoireEntry)
    : [];

  return {
    ok: true,
    data: {
      format: BACKUP_FORMAT,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : BACKUP_APP_VERSION,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      localStorage: cleanLs,
      games,
      repertoire,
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

    if (key === 'cloudchess_settings_v1' || key === 'cloudchess_tema_v1' || key === 'cloudchess_lang_v1') {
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

    if (key === 'cc_learning_path') {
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

export async function buildLocalBackup(): Promise<CloudChessBackupV1> {
  const lsData: Record<string, string> = {};
  if (typeof localStorage !== 'undefined') {
    for (const key of BACKUP_ALLOWED_LS_KEYS) {
      try {
        const val = localStorage.getItem(key);
        if (val !== null) lsData[key] = val;
      } catch {
        // ignore storage errors
      }
    }
  }

  const idb = await import('../storage/idb.ts');
  const [games, repertoire] = await Promise.all([
    idb.getAllStoredGames().catch(() => [] as StoredGameRecord[]),
    idb.getAllRepertoire().catch(() => [] as RepertoireEntry[]),
  ]);

  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: BACKUP_APP_VERSION,
    exportedAt: new Date().toISOString(),
    localStorage: lsData,
    games,
    repertoire,
  };
}

export async function downloadLocalBackup(): Promise<{
  gamesCount: number;
  repertoireCount: number;
  keysCount: number;
}> {
  const backup = await buildLocalBackup();
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const stamp = backup.exportedAt.slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cloudchess-backup-${stamp}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return {
    gamesCount: backup.games.length,
    repertoireCount: backup.repertoire.length,
    keysCount: Object.keys(backup.localStorage).length,
  };
}

export async function importLocalBackup(
  jsonText: string,
  mode: 'merge' | 'replace'
): Promise<
  | { ok: true; gamesImported: number; repertoireImported: number; keysUpdated: number }
  | { ok: false; error: string }
> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Backup file is not valid JSON.' };
  }

  const clean = sanitizeBackupPayload(parsed);
  if (!clean.ok) return clean;

  const currentLs: Record<string, string> = {};
  if (typeof localStorage !== 'undefined') {
    for (const key of BACKUP_ALLOWED_LS_KEYS) {
      try {
        const val = localStorage.getItem(key);
        if (val !== null) currentLs[key] = val;
      } catch {
        // ignore
      }
    }
  }

  const mergedLs = mergeBackupLocalStorage(currentLs, clean.data.localStorage, mode);
  let keysUpdated = 0;
  if (typeof localStorage !== 'undefined') {
    if (mode === 'replace') {
      for (const key of BACKUP_ALLOWED_LS_KEYS) {
        if (!(key in mergedLs)) {
          try {
            localStorage.removeItem(key);
          } catch {
            // ignore
          }
        }
      }
    }
    for (const [key, val] of Object.entries(mergedLs)) {
      try {
        localStorage.setItem(key, val);
        keysUpdated++;
      } catch {
        // ignore quota errors per key
      }
    }
  }

  const idb = await import('../storage/idb.ts');
  let gamesImported = 0;
  let repertoireImported = 0;

  if (mode === 'replace') {
    await idb.clearStoredGames();
    await idb.clearRepertoireEntries();
  }

  if (clean.data.games.length > 0) {
    const res = await idb.putStoredGames(clean.data.games);
    gamesImported = mode === 'replace' ? res.added + res.updated : res.added + res.updated;
  }

  if (clean.data.repertoire.length > 0) {
    const added = await idb.putRepertoireEntries(clean.data.repertoire);
    repertoireImported = mode === 'replace' ? clean.data.repertoire.length : added;
  }

  return {
    ok: true,
    gamesImported,
    repertoireImported,
    keysUpdated,
  };
}
