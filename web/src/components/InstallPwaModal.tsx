import { Download, Share, Smartphone, X } from 'lucide-react';

interface InstallPwaModalProps {
  open: boolean;
  isIos: boolean;
  canPromptNative: boolean;
  onInstall: () => void;
  onClose: () => void;
}

export function InstallPwaModal({
  open,
  isIos,
  canPromptNative,
  onInstall,
  onClose,
}: InstallPwaModalProps) {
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
            <Smartphone className="w-4 h-4 text-[#e5a93c]" />
            Ana Ekrana Ekle
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs text-slate-300">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#0b0e11] border border-slate-800/80">
            <img src="/icon-192.png" alt="CloudChess" className="w-12 h-12 rounded-xl shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-100">CloudChess Uygulaması</div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tam ekran satranç deneyimi, çevrimdışı Stockfish bot ve hızlı başlatma.
              </p>
            </div>
          </div>

          {canPromptNative ? (
            <button
              onClick={onInstall}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-slate-950 font-semibold text-sm transition-colors"
            >
              <Download className="w-4 h-4" /> Cihaza Yükle
            </button>
          ) : isIos ? (
            <ol className="space-y-2.5 text-slate-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1b222c] text-[#e5a93c] font-mono font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Safari alt çubuğundaki <Share className="inline w-3.5 h-3.5 text-sky-400 mx-0.5" />{' '}
                  <strong>Paylaş</strong> simgesine dokunun.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1b222c] text-[#e5a93c] font-mono font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Listede aşağı kaydırıp <strong>&quot;Ana Ekrana Ekle&quot;</strong> seçeneğine dokunun.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1b222c] text-[#e5a93c] font-mono font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Sağ üstten <strong>Ekle</strong> butonuna basın.</span>
              </li>
            </ol>
          ) : (
            <ol className="space-y-2.5 text-slate-300 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1b222c] text-[#e5a93c] font-mono font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Tarayıcı menüsünü (<strong>⋮</strong>) veya adres çubuğundaki yükleme simgesini açın.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-[#1b222c] text-[#e5a93c] font-mono font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  <strong>&quot;Ana ekrana ekle&quot;</strong> veya{' '}
                  <strong>&quot;Uygulamayı yükle&quot;</strong> seçeneğine tıklayın.
                </span>
              </li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
