import React, { useState } from 'react';
import { Chess } from 'chess.js';
import { Keyboard, CornerDownLeft } from 'lucide-react';
import { useI18n } from '../i18n';
import type { PromotionPiece } from '../../../shared/protocol';

interface KeyboardMoveInputProps {
  fen: string;
  disabled?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  onPlayMove: (from: string, to: string, promotion?: PromotionPiece) => void;
}

const VALID_PROMOS: PromotionPiece[] = ['q', 'r', 'b', 'n'];

export const KeyboardMoveInput: React.FC<KeyboardMoveInputProps> = ({
  fen,
  disabled,
  inputRef,
  onPlayMove,
}) => {
  const { lang } = useI18n();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    const raw = value.trim();
    if (!raw) return;

    const chess = new Chess(fen);
    try {
      // UCI formatı (ör. e2e4, e7e8q)
      const uciMatch = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i.exec(raw);
      if (uciMatch) {
        const from = uciMatch[1].toLowerCase();
        const to = uciMatch[2].toLowerCase();
        const promoRaw = uciMatch[3]?.toLowerCase() as PromotionPiece | undefined;
        const promo = promoRaw && VALID_PROMOS.includes(promoRaw) ? promoRaw : undefined;
        const m = chess.move({ from, to, ...(promo ? { promotion: promo } : {}) });
        if (m) {
          setValue('');
          setError(null);
          onPlayMove(m.from, m.to, (m.promotion as PromotionPiece | undefined) || promo);
          return;
        }
      }
    } catch {
      // UCI değilse SAN olarak dene
    }

    try {
      // Türkçe/standart küçük-büyük O-O toleransı
      const normalized = raw
        .replace(/^0-0-0$/, 'O-O-O')
        .replace(/^0-0$/, 'O-O')
        .replace(/^o-o-o$/i, 'O-O-O')
        .replace(/^o-o$/i, 'O-O');
      const m = chess.move(normalized);
      if (m) {
        setValue('');
        setError(null);
        onPlayMove(m.from, m.to, m.promotion as PromotionPiece | undefined);
        return;
      }
    } catch {
      // geçersiz hamle
    }

    setError(
      lang === 'en'
        ? `Illegal or invalid move: "${raw}"`
        : `Geçersiz veya kuralsız hamle: "${raw}"`
    );
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-1">
      <div className="flex items-center gap-1.5">
        <label htmlFor="keyboard-move-input" className="sr-only">
          {lang === 'en' ? 'Enter move in SAN or UCI notation' : 'SAN veya UCI hamle girin'}
        </label>
        <div className="relative flex-1">
          <Keyboard className="w-3.5 h-3.5 text-metin-soluk absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            id="keyboard-move-input"
            type="text"
            value={value}
            disabled={disabled}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            placeholder={
              lang === 'en'
                ? 'Type move (e.g. e4, Nf3, O-O, e2e4) • K'
                : 'Hamle yaz (ör. e4, Nf3, O-O, e2e4) • K'
            }
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-zemin border border-cizgi text-xs font-mono text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana disabled:opacity-45"
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="h-8 px-2.5 rounded-lg bg-yuzey-2 hover:bg-cizgi border border-cizgi text-xs font-medium text-metin disabled:opacity-40 inline-flex items-center gap-1 transition-colors"
          title={lang === 'en' ? 'Play move (Enter)' : 'Hamleyi oyna (Enter)'}
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
          <span>{lang === 'en' ? 'Play' : 'Oyna'}</span>
        </button>
      </div>
      {error && (
        <div role="alert" className="text-[11px] text-tehlike px-1">
          {error}
        </div>
      )}
    </form>
  );
};
