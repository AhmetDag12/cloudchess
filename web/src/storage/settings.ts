import { uiText } from '../i18n/language.ts';
import { createContext, useContext } from 'react';

export type BoardTheme =
  | 'toprak'
  | 'nane'
  | 'brown'
  | 'green'
  | 'slate'
  | 'blue'
  | 'walnut'
  | 'obsidian'
  | 'marble'
  | 'olive';

export type PieceSet =
  | 'cburnett'
  | 'merida'
  | 'chessnut'
  | 'fantasy'
  | 'celtic'
  | 'spatial'
  | 'kiwen-suwi'
  | 'rhosgfx'
  | 'shapes';

export type AnimationSpeed = 'off' | 'fast' | 'normal' | 'slow';
export type BlindfoldMode = 'off' | 'silhouettes' | 'opponent' | 'full';
export type ConfirmMoveMode = 'off' | 'correspondence' | 'always';

export const BLINDFOLD_MODES: Array<{
  id: BlindfoldMode;
  labelTr: string;
  labelEn: string;
  descTr: string;
  descEn: string;
}> = [
  {
    id: 'off',
    labelTr: 'Kapalı',
    labelEn: 'Off',
    descTr: 'Tüm taşlar görünür',
    descEn: 'All pieces visible',
  },
  {
    id: 'silhouettes',
    labelTr: 'Diskler',
    labelEn: 'Discs',
    descTr: 'Taş türleri gizli, renk diskleri',
    descEn: 'Piece types hidden, color discs',
  },
  {
    id: 'opponent',
    labelTr: 'Rakip Gizli',
    labelEn: 'Hide Opponent',
    descTr: 'Yalnızca kendi taşların görünür',
    descEn: 'Only your pieces visible',
  },
  {
    id: 'full',
    labelTr: 'Tam Körleme',
    labelEn: 'Full Blindfold',
    descTr: 'Tüm taşlar tamamen gizli',
    descEn: 'All pieces completely hidden',
  },
];

export interface UserSettings {
  autoQueenPremove: boolean;
  alwaysAutoQueen: boolean;
  premoveEnabled: boolean;
  confirmMove: ConfirmMoveMode;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
  analysisDepth: number;
  confirmResign: boolean;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  animation: AnimationSpeed;
  zenMode: boolean;
  blindfold: BlindfoldMode;
}

export const PIECE_SETS: Array<{ id: PieceSet; label: string }> = [
  { id: 'cburnett', get label() { return uiText("Klasik", "Classic"); } },
  { id: 'merida', label: 'Merida' },
  { id: 'chessnut', label: 'Chessnut' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'celtic', get label() { return uiText("Kelt", "Celtic"); } },
  { id: 'spatial', label: 'Spatial' },
  { id: 'kiwen-suwi', label: 'Kiwen' },
  { id: 'rhosgfx', get label() { return uiText("Piksel", "Pixel"); } },
  { id: 'shapes', get label() { return uiText("Şekiller", "Shapes"); } },
];

export const BOARD_THEMES: Array<{ id: BoardTheme; label: string; swatch: [string, string] }> = [
  { id: 'toprak', get label() { return uiText("Toprak", "Earth"); }, swatch: ['#F0E9C9', '#8D9059'] },
  { id: 'nane', get label() { return uiText("Nane", "Mint"); }, swatch: ['#e9efe0', '#7fa88a'] },
  { id: 'brown', get label() { return uiText("Ahşap", "Wood"); }, swatch: ['#f0d9b5', '#b58863'] },
  { id: 'walnut', get label() { return uiText("Ceviz", "Walnut"); }, swatch: ['#d7c3a8', '#7c5338'] },
  { id: 'green', get label() { return uiText("Turnuva", "Tournament"); }, swatch: ['#eeeed2', '#769656'] },
  { id: 'olive', get label() { return uiText("Zeytin", "Olive"); }, swatch: ['#e8e4cf', '#8b8f5a'] },
  { id: 'slate', get label() { return uiText("Arduvaz", "Slate"); }, swatch: ['#dee3e6', '#8ca2ad'] },
  { id: 'blue', get label() { return uiText("Okyanus", "Ocean"); }, swatch: ['#e3e9f2', '#5b7fa6'] },
  { id: 'marble', get label() { return uiText("Mermer", "Marble"); }, swatch: ['#e9e4dc', '#a39a8e'] },
  { id: 'obsidian', get label() { return uiText("Obsidyen", "Obsidian"); }, swatch: ['#8c96a3', '#3d4654'] },
];

export const ANIMATION_MS: Record<AnimationSpeed, number> = {
  off: 0,
  fast: 120,
  normal: 200,
  slow: 320,
};

const KEY = 'cloudchess_settings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  autoQueenPremove: true,
  alwaysAutoQueen: false,
  premoveEnabled: true,
  confirmMove: 'off',
  boardTheme: 'toprak',
  pieceSet: 'cburnett',
  analysisDepth: 12,
  confirmResign: true,
  showCoordinates: true,
  showLegalMoves: true,
  animation: 'normal',
  zenMode: false,
  blindfold: 'off',
};

export function sanitizeSettings(raw: unknown): UserSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const parsed: UserSettings = {
    ...DEFAULT_SETTINGS,
    autoQueenPremove:
      typeof obj.autoQueenPremove === 'boolean'
        ? obj.autoQueenPremove
        : DEFAULT_SETTINGS.autoQueenPremove,
    alwaysAutoQueen:
      typeof obj.alwaysAutoQueen === 'boolean'
        ? obj.alwaysAutoQueen
        : DEFAULT_SETTINGS.alwaysAutoQueen,
    premoveEnabled:
      typeof obj.premoveEnabled === 'boolean'
        ? obj.premoveEnabled
        : DEFAULT_SETTINGS.premoveEnabled,
    confirmMove:
      obj.confirmMove === 'off' ||
      obj.confirmMove === 'correspondence' ||
      obj.confirmMove === 'always'
        ? obj.confirmMove
        : DEFAULT_SETTINGS.confirmMove,
    boardTheme: BOARD_THEMES.some((t) => t.id === obj.boardTheme)
      ? (obj.boardTheme as BoardTheme)
      : typeof obj.boardTheme === 'string'
        ? 'brown'
        : DEFAULT_SETTINGS.boardTheme,
    pieceSet: PIECE_SETS.some((p) => p.id === obj.pieceSet)
      ? (obj.pieceSet as PieceSet)
      : DEFAULT_SETTINGS.pieceSet,
    analysisDepth:
      typeof obj.analysisDepth === 'number' &&
      Number.isFinite(obj.analysisDepth) &&
      obj.analysisDepth >= 8 &&
      obj.analysisDepth <= 20
        ? Math.round(obj.analysisDepth)
        : DEFAULT_SETTINGS.analysisDepth,
    confirmResign:
      typeof obj.confirmResign === 'boolean' ? obj.confirmResign : DEFAULT_SETTINGS.confirmResign,
    showCoordinates:
      typeof obj.showCoordinates === 'boolean'
        ? obj.showCoordinates
        : DEFAULT_SETTINGS.showCoordinates,
    showLegalMoves:
      typeof obj.showLegalMoves === 'boolean'
        ? obj.showLegalMoves
        : DEFAULT_SETTINGS.showLegalMoves,
    animation:
      typeof obj.animation === 'string' && obj.animation in ANIMATION_MS
        ? (obj.animation as AnimationSpeed)
        : DEFAULT_SETTINGS.animation,
    zenMode: typeof obj.zenMode === 'boolean' ? obj.zenMode : DEFAULT_SETTINGS.zenMode,
    blindfold: BLINDFOLD_MODES.some((b) => b.id === obj.blindfold)
      ? (obj.blindfold as BlindfoldMode)
      : DEFAULT_SETTINGS.blindfold,
  };
  return parsed;
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const lite =
        (typeof document !== 'undefined' && document.documentElement.classList.contains('lite')) ||
        (typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      return lite ? { ...DEFAULT_SETTINGS, animation: 'off' } : DEFAULT_SETTINGS;
    }
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(next: UserSettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // depolama dolu / gizli mod
  }
}

/** Tahta görünüm tercihlerini her <Board>'a prop geçirmeden ulaştırır. */
export const SettingsContext = createContext<UserSettings>(DEFAULT_SETTINGS);
export const useSettings = () => useContext(SettingsContext);
