import { Chess } from 'chess.js';
import type { PromotionPiece } from '../../../shared/protocol';

const TR_PIECE_MAP: Record<string, string> = {
  Ş: 'K',
  ş: 'K',
  V: 'Q',
  v: 'Q',
  K: 'R',
  F: 'B',
  A: 'N',
};

const TR_PROMO_MAP: Record<string, string> = {
  V: 'Q',
  v: 'Q',
  K: 'R',
  k: 'R',
  F: 'B',
  f: 'B',
  A: 'N',
  a: 'N',
};

export function normalizeTurkishSan(raw: string): string {
  let s = raw
    .trim()
    .replace(/^0-0-0([+#?!]*)$/i, 'O-O-O$1')
    .replace(/^0-0([+#?!]*)$/i, 'O-O$1')
    .replace(/^o-o-o([+#?!]*)$/i, 'O-O-O$1')
    .replace(/^o-o([+#?!]*)$/i, 'O-O$1');

  if (!s || /^O-O(-O)?[+#?!]*$/i.test(s)) return s;

  const first = s[0];
  if (first in TR_PIECE_MAP) {
    if (first === first.toUpperCase() || first === 'ş') {
      s = TR_PIECE_MAP[first] + s.slice(1);
    }
  }

  s = s.replace(/=([VKFAvkfa])([+#?!]*)$/, (_, p: string, tail: string) => {
    return `=${TR_PROMO_MAP[p] ?? p}${tail}`;
  });

  return s;
}

/**
 * UCI (e2e4, e7e8q), İngilizce SAN (Nf3, O-O) veya Türkçe SAN (Af3, Fb5, Ke1, Vd4, Şg2)
 * biçimindeki metni yasal hamleye çözer.
 */
export function parseKeyboardMove(
  fen: string,
  rawInput: string
): { from: string; to: string; promotion?: PromotionPiece } | null {
  const raw = rawInput.trim();
  if (!raw) return null;

  const uciMatch = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i.exec(raw);
  if (uciMatch) {
    try {
      const from = uciMatch[1].toLowerCase();
      const to = uciMatch[2].toLowerCase();
      const promotion = uciMatch[3]?.toLowerCase() as PromotionPiece | undefined;
      const move = new Chess(fen).move({ from, to, promotion });
      // chess.js sıradan hamlelerde gereksiz terfi ekini sessizce yok sayıyor.
      if (move.promotion !== promotion) return null;
      return { from: move.from, to: move.to, promotion };
    } catch {
      return null;
    }
  }

  const normalizedBasic = raw
    .replace(/^0-0-0([+#?!]*)$/i, 'O-O-O$1')
    .replace(/^0-0([+#?!]*)$/i, 'O-O$1')
    .replace(/^o-o-o([+#?!]*)$/i, 'O-O-O$1')
    .replace(/^o-o([+#?!]*)$/i, 'O-O$1');

  try {
    const chess = new Chess(fen);
    const m = chess.move(normalizedBasic);
    if (m) {
      return {
        from: m.from,
        to: m.to,
        promotion: m.promotion as PromotionPiece | undefined,
      };
    }
  } catch {
    // Standart SAN değilse Türkçe taş harfleriyle dene
  }

  const trSan = normalizeTurkishSan(raw);
  if (trSan !== normalizedBasic) {
    try {
      const chess = new Chess(fen);
      const m = chess.move(trSan);
      if (m) {
        return {
          from: m.from,
          to: m.to,
          promotion: m.promotion as PromotionPiece | undefined,
        };
      }
    } catch {
      // geçersiz hamle
    }
  }

  return null;
}
