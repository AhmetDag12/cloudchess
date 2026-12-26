import { Keyboard, X } from 'lucide-react';
import { useI18n, type I18nKey } from '../i18n';
import { uiText } from '../i18n/language.ts';
import { ModalShell } from './ModalShell';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; keyLabel?: I18nKey; tr?: string; en?: string }> = [
  { keys: ['←', '→'], keyLabel: 'shortcuts.prevNext' },
  { keys: ['↑', '↓'], keyLabel: 'shortcuts.firstLast' },
  { keys: ['F'], keyLabel: 'shortcuts.flip' },
  { keys: ['K'], keyLabel: 'shortcuts.moveInput' },
  { keys: ['H'], tr: 'İpucu göster (Bulmaca / Açılış)', en: 'Show hint (Puzzles / Openings)' },
  { keys: ['Enter', 'Space'], tr: 'Başlat / sonraki (Fırtına, Koordinat, Tuzak)', en: 'Start / next (Storm, Coordinates, Traps)' },
  { keys: ['Z'], keyLabel: 'shortcuts.zen' },
  { keys: ['M'], keyLabel: 'shortcuts.mute' },
  { keys: ['?'], keyLabel: 'shortcuts.help' },
  { keys: ['Esc'], keyLabel: 'shortcuts.esc' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  const { t } = useI18n();

  return (
    <ModalShell
      open={open}
      label={t('shortcuts.title')}
      onClose={onClose}
      panelClassName="w-full max-w-sm bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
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
        {SHORTCUTS.map((s) => {
          const label = s.keyLabel ? t(s.keyLabel) : uiText(s.tr ?? '', s.en ?? '');
          return (
            <div
              key={s.keys.join('+')}
              className="flex items-center justify-between gap-3 py-1 border-b border-cizgi last:border-0"
            >
              <span className="text-metin-soluk">{label}</span>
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
          );
        })}
      </div>
    </ModalShell>
  );
}
