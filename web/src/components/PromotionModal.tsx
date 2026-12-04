import { useEffect } from 'react';
import type { Color, PromotionPiece } from '../../../shared/protocol';
import { PieceIcon } from './PieceIcon';

interface PromotionModalProps {
  color: Color;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const PIECES: Array<{ type: PromotionPiece; label: string }> = [
  { type: 'q', label: 'Vezir' },
  { type: 'r', label: 'Kale' },
  { type: 'b', label: 'Fil' },
  { type: 'n', label: 'At' },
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
      onClick={onCancel}
      className="absolute inset-0 z-30 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4 rounded-xl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-zinc-700 rounded-2xl p-3.5 shadow-2xl space-y-2.5"
      >
        <div className="text-center text-xs font-semibold text-zinc-300">Terfi Taşını Seç</div>
        <div className="grid grid-cols-4 gap-2">
          {PIECES.map((p) => (
            <button
              key={p.type}
              onClick={() => onSelect(p.type)}
              className="flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-zinc-800 hover:bg-amber-500/20 border border-zinc-700 hover:border-amber-400 transition-colors"
            >
              <PieceIcon type={p.type} color={color} className="w-9 h-9" />
              <span className="text-[10px] mt-1 font-medium text-zinc-200">{p.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
