import type { PersistedAnalysisSummary } from './idb';

export interface SavedGame {
  id: string;
  date: string;
  roomCode: string;
  // null = explicitly reviewing both sides, undefined = legacy/unknown identity.
  userColor?: 'w' | 'b' | null;
  whiteName?: string;
  blackName?: string;
  whiteElo?: number;
  blackElo?: number;
  result: string;
  termination?: string;
  opening: string;
  pgn: string;
  initialFen?: string;
  whiteAccuracy?: number;
  blackAccuracy?: number;
}

const KEY = 'chess_game_history_v1';

export function getGameHistory(): SavedGame[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveGame(game: SavedGame) {
  const list = getGameHistory().filter((g) => g.id !== game.id);
  localStorage.setItem(KEY, JSON.stringify([game, ...list].slice(0, 60)));
  void import('./idb').then((m) =>
    m.putStoredGame({
      ...game,
      source: m.inferGameSource(game),
    })
  );
}

export function updateGameAccuracy(
  id: string,
  whiteAccuracy: number,
  blackAccuracy: number,
  analysisSummary?: PersistedAnalysisSummary,
  userColor?: SavedGame['userColor']
) {
  const list = getGameHistory().map((g) =>
    g.id === id ? { ...g, whiteAccuracy, blackAccuracy, ...(userColor !== undefined ? { userColor } : {}) } : g
  );
  localStorage.setItem(KEY, JSON.stringify(list));
  if (analysisSummary) {
    const matched = list.find((g) => g.id === id);
    void import('./idb').then((m) => m.updateStoredGameAnalysis(id, analysisSummary, matched));
  }
}

export function deleteGame(id: string): SavedGame[] {
  const next = getGameHistory().filter((g) => g.id !== id);
  localStorage.setItem(KEY, JSON.stringify(next));
  void import('./idb').then((m) => m.deleteStoredGame(id));
  return next;
}

export function clearGameHistory(): SavedGame[] {
  localStorage.setItem(KEY, JSON.stringify([]));
  void import('./idb').then((m) => m.clearStoredGames());
  return [];
}

export function ensureLegacyHistoryMigrated() {
  const legacy = getGameHistory();
  if (legacy.length === 0) return;
  void import('./idb').then((m) => m.migrateLegacyHistoryToIdb(legacy));
}
