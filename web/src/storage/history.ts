export interface SavedGame {
  id: string;
  date: string;
  roomCode: string;
  result: string;
  opening: string;
  pgn: string;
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
  localStorage.setItem(KEY, JSON.stringify([game, ...list].slice(0, 50)));
}

export function updateGameAccuracy(id: string, whiteAccuracy: number, blackAccuracy: number) {
  const list = getGameHistory().map((g) =>
    g.id === id ? { ...g, whiteAccuracy, blackAccuracy } : g
  );
  localStorage.setItem(KEY, JSON.stringify(list));
}
