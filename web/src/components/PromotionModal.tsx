import { uiText } from '../i18n/language.ts';
import { useEffect } from 'react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { PieceIcon } from './PieceIcon';

interface PromotionModalProps {
  color: Color;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const PIECES: Array<{ type: PromotionPiece; label: string }> = [
  { type: 'q', get label() { return uiText("Vezir", "Queen"); } },
  { type: 'r', get label() { return uiText("Kale", "Rook"); } },
  { type: 'b', get label() { return uiText("Fil", "Bishop"); } },
  { type: 'n', get label() { return uiText("At", "Knight"); } },
];

export function PromotionModal({ color, onSelect, onCancel }: PromotionModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={uiText("Terfi Taşını Seç", "Choose a promotion piece")}
      onClick={onCancel}
      className="absolute inset-0 z-30 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4 rounded-xl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-yuzey border border-cizgi rounded-2xl p-3.5 shadow-2xl space-y-2.5"
      >
        <div className="text-center text-xs font-semibold text-metin-soluk">{uiText("Terfi Taşını Seç", "Choose a promotion piece")}</div>
        <div className="grid grid-cols-4 gap-2">
          {PIECES.map((p, idx) => (
            <button
              key={p.type}
              type="button"
              autoFocus={idx === 0}
              aria-label={p.label}
              onClick={() => onSelect(p.type)}
              className="flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-zemin hover:bg-safran/20 border border-cizgi hover:border-safran transition-colors"
            >
              <PieceIcon type={p.type} color={color} className="w-9 h-9" />
              <span className="text-[10px] mt-1 font-medium text-metin">{p.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
