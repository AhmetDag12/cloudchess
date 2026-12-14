import type { Color } from './protocol';

export type OddsPresetId = 'none' | 'pawn_f' | 'knight_b' | 'rook_a' | 'queen' | 'two_minors';

export interface OddsPresetMeta {
  id: OddsPresetId;
  labelTr: string;
  labelEn: string;
  descTr: string;
  descEn: string;
}

export const ODDS_PRESETS: OddsPresetMeta[] = [
  {
    id: 'none',
    labelTr: 'Standart',
    labelEn: 'Standard',
    descTr: 'Eşit taşlarla başla',
    descEn: 'Equal starting material',
  },
  {
    id: 'pawn_f',
    labelTr: 'f Piyonu',
    labelEn: 'f-Pawn',
    descTr: 'f2 / f7 piyonu olmadan başlar',
    descEn: 'Starts without the f2 / f7 pawn',
  },
  {
    id: 'knight_b',
    labelTr: 'At (b)',
    labelEn: 'Knight (b)',
    descTr: 'Vezir kanadı atı olmadan başlar',
    descEn: 'Starts without the queenside knight',
  },
  {
    id: 'rook_a',
    labelTr: 'Kale (a)',
    labelEn: 'Rook (a)',
    descTr: 'a1 / a8 kalesi olmadan başlar',
    descEn: 'Starts without the a1 / a8 rook',
  },
  {
    id: 'queen',
    labelTr: 'Vezir',
    labelEn: 'Queen',
    descTr: 'Vezir olmadan başlar',
    descEn: 'Starts without the queen',
  },
  {
    id: 'two_minors',
    labelTr: 'At + Fil',
    labelEn: 'Knight + Bishop',
    descTr: 'b ve c kanadındaki hafif taşlar olmadan',
    descEn: 'Without queenside knight and bishop',
  },
];

export type ClockOddsId = 'none' | '5v1' | '5v2' | '3v1' | '10v3';

export interface ClockOddsPreset {
  id: ClockOddsId;
  labelTr: string;
  labelEn: string;
  strongMs: number;
  weakMs: number;
  incrementMs: number;
}

export const CLOCK_ODDS_PRESETS: ClockOddsPreset[] = [
  { id: 'none', labelTr: 'Eşit Süre', labelEn: 'Equal Clock', strongMs: 300_000, weakMs: 300_000, incrementMs: 3_000 },
  { id: '5v1', labelTr: '5 dk vs 1 dk', labelEn: '5m vs 1m', strongMs: 60_000, weakMs: 300_000, incrementMs: 2_000 },
  { id: '5v2', labelTr: '5 dk vs 2 dk', labelEn: '5m vs 2m', strongMs: 120_000, weakMs: 300_000, incrementMs: 2_000 },
  { id: '3v1', labelTr: '3 dk vs 1 dk', labelEn: '3m vs 1m', strongMs: 60_000, weakMs: 180_000, incrementMs: 1_000 },
  { id: '10v3', labelTr: '10 dk vs 3 dk', labelEn: '10m vs 3m', strongMs: 180_000, weakMs: 600_000, incrementMs: 3_000 },
];

function removeFilePiece(rankStr: string, fileIndex: number): string {
  const expanded: string[] = [];
  for (const ch of rankStr) {
    if (ch >= '1' && ch <= '8') {
      const n = Number(ch);
      for (let i = 0; i < n; i++) expanded.push('.');
    } else {
      expanded.push(ch);
    }
  }
  if (fileIndex >= 0 && fileIndex < 8) {
    expanded[fileIndex] = '.';
  }
  let out = '';
  let emptyCount = 0;
  for (const cell of expanded) {
    if (cell === '.') {
      emptyCount++;
    } else {
      if (emptyCount > 0) {
        out += String(emptyCount);
        emptyCount = 0;
      }
      out += cell;
    }
  }
  if (emptyCount > 0) out += String(emptyCount);
  return out;
}

/**
 * Verilen avantaj şablonuna göre standart satranç pozisyonundan başlangıç FEN'i üretir.
 * Kaleler kaldırıldığında ilgili rok hakkı da FEN'den temizlenir.
 */
export function buildOddsFen(
  preset: OddsPresetId,
  disadvantagedColor: Color
): string | undefined {
  if (preset === 'none') return undefined;

  // ranks[0] = rank 8 (Siyah arka yatay), ranks[7] = rank 1 (Beyaz arka yatay)
  const ranks = [
    'rnbqkbnr',
    'pppppppp',
    '8',
    '8',
    '8',
    '8',
    'PPPPPPPP',
    'RNBQKBNR',
  ];
  let castling = 'KQkq';

  const isWhite = disadvantagedColor === 'w';
  const backRankIdx = isWhite ? 7 : 0;
  const pawnRankIdx = isWhite ? 6 : 1;

  switch (preset) {
    case 'pawn_f':
      ranks[pawnRankIdx] = removeFilePiece(ranks[pawnRankIdx], 5); // f2 / f7
      break;
    case 'knight_b':
      ranks[backRankIdx] = removeFilePiece(ranks[backRankIdx], 1); // b1 / b8
      break;
    case 'rook_a':
      ranks[backRankIdx] = removeFilePiece(ranks[backRankIdx], 0); // a1 / a8
      castling = castling.replace(isWhite ? 'Q' : 'q', '');
      break;
    case 'queen':
      ranks[backRankIdx] = removeFilePiece(ranks[backRankIdx], 3); // d1 / d8
      break;
    case 'two_minors':
      ranks[backRankIdx] = removeFilePiece(ranks[backRankIdx], 1); // b1 / b8
      ranks[backRankIdx] = removeFilePiece(ranks[backRankIdx], 2); // c1 / c8
      break;
  }

  return `${ranks.join('/')} w ${castling || '-'} - 0 1`;
}

export function getOddsPresetLabel(preset: OddsPresetId, lang: 'tr' | 'en'): string {
  const found = ODDS_PRESETS.find((p) => p.id === preset);
  if (!found) return '';
  return lang === 'en' ? found.labelEn : found.labelTr;
}
