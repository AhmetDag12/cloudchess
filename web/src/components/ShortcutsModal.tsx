import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; label: string }> = [
  { keys: ['←', '→'], label: 'Önceki / sonraki hamleye git' },
  { keys: ['↑', '↓'], label: 'Başlangıca / son hamleye atla' },
  { keys: ['F'], label: 'Tahtayı çevir (Beyaz / Siyah)' },
  { keys: ['Z'], label: 'Zen Modunu aç / kapat' },
  { keys: ['M'], label: 'Ses efektlerini aç / kapat' },
  { keys: ['?'], label: 'Klavye kısayollarını göster' },
  { keys: ['Esc'], label: 'Açık pencereyi kapat' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-[#12171e] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Keyboard className="w-4 h-4 text-[#e5a93c]" />
            Klavye Kısayolları
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2.5 text-xs">
          {SHORTCUTS.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-between gap-3 py-1 border-b border-slate-800/60 last:border-0"
            >
              <span className="text-slate-300">{s.label}</span>
              <div className="flex items-center gap-1 shrink-0">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-[#0b0e11] border border-slate-700 font-mono text-[11px] font-semibold text-[#e5a93c]"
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
