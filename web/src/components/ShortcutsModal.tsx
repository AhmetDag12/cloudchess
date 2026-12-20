import { Keyboard, X } from 'lucide-react';
import { useI18n, type I18nKey } from '../i18n';
import { uiText } from '../i18n/language.ts';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; keyLabel: I18nKey }> = [
  { keys: ['←', '→'], keyLabel: 'shortcuts.prevNext' },
  { keys: ['↑', '↓'], keyLabel: 'shortcuts.firstLast' },
  { keys: ['F'], keyLabel: 'shortcuts.flip' },
  { keys: ['K'], keyLabel: 'shortcuts.moveInput' },
  { keys: ['Z'], keyLabel: 'shortcuts.zen' },
  { keys: ['M'], keyLabel: 'shortcuts.mute' },
  { keys: ['?'], keyLabel: 'shortcuts.help' },
  { keys: ['Esc'], keyLabel: 'shortcuts.esc' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('shortcuts.title')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi">
          <div className="flex items-center gap-2 text-sm font-semibold text-metin">
            <Keyboard className="w-4 h-4 text-ana" />
            {t('shortcuts.title')}
          </div>
          <button
            type="button"
            aria-label={uiText('Kapat', 'Close')}
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5 text-xs">
          {SHORTCUTS.map((s) => (
            <div
              key={s.keyLabel}
              className="flex items-center justify-between gap-3 py-1 border-b border-cizgi last:border-0"
            >
              <span className="text-metin-soluk">{t(s.keyLabel)}</span>
              <div className="flex items-center gap-1 shrink-0">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-zemin border border-cizgi font-mono text-[11px] font-semibold text-ana"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
