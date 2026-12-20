import type { PromotionPiece } from '../../../shared/protocol.ts';

export const VALID_PROMOTIONS: ReadonlySet<string> = new Set<PromotionPiece>(['q', 'r', 'b', 'n']);
const SQUARE_RE = /^[a-h][1-8]$/;

export function sanitizeChatText(raw: unknown, maxLen = 240): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

export function isValidSquare(sq: unknown): sq is string {
  return typeof sq === 'string' && SQUARE_RE.test(sq);
}

export function normalizePromotion(promo: unknown): PromotionPiece | undefined {
  return typeof promo === 'string' && VALID_PROMOTIONS.has(promo)
    ? (promo as PromotionPiece)
    : undefined;
}
