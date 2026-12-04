import { useEffect } from 'react';
import type { Color, PromotionPiece } from '../../../shared/protocol';

interface PromotionModalProps {
  color: Color;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const PIECES: Array<{ type: PromotionPiece; label: string; w: string; b: string }> = [
  { type: 'q', label: 'Vezir', w: '♕', b: '♛' },
  { type: 'r', label: 'Kale', w: '♖', b: '♜' },
  { type: 'b', label: 'Fil', w: '♗', b: '♝' },
  { type: 'n', label: 'At', w: '♘', b: '♞' },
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
      className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 border border-zinc-700 rounded-xl p-3 shadow-2xl space-y-2"
      >
        <div className="text-center text-xs font-medium text-zinc-400">Terfi Tasini Sec</div>
        <div className="grid grid-cols-4 gap-2">
          {PIECES.map((p) => (
            <button
              key={p.type}
              onClick={() => onSelect(p.type)}
              className="flex flex-col items-center justify-center w-16 h-16 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 transition-colors"
            >
              <span className="text-3xl leading-none">{color === 'w' ? p.w : p.b}</span>
              <span className="text-[10px] mt-1 font-medium">{p.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
