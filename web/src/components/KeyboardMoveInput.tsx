import React, { useState } from 'react';
import { Keyboard, CornerDownLeft } from 'lucide-react';
import { useI18n } from '../i18n';
import type { PromotionPiece } from '../../../shared/protocol';
import { parseKeyboardMove } from '../utils/moveInput';

export { normalizeTurkishSan, parseKeyboardMove } from '../utils/moveInput';

interface KeyboardMoveInputProps {
  fen: string;
  disabled?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  onPlayMove: (from: string, to: string, promotion?: PromotionPiece) => void;
}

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

    const parsed = parseKeyboardMove(fen, raw);
    if (parsed) {
      setValue('');
      setError(null);
      onPlayMove(parsed.from, parsed.to, parsed.promotion);
      return;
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
                : 'Hamle yaz (e4, Af3/Nf3, O-O, e2e4) • K'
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
