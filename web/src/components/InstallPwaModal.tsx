import { Download, Share, X } from 'lucide-react';
import { StudioMenuIcon } from './MenuIcons';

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
      role="dialog"
      aria-modal="true"
      aria-label="Uygulama Olarak Yükle"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi">
          <div className="flex items-center gap-2 text-sm font-semibold text-metin">
            <StudioMenuIcon name="install" className="w-[18px] h-[18px] text-ana" />
            Ana Ekrana Ekle
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-xs text-metin-soluk">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-zemin border border-cizgi">
            <img
              src="/art/app-icon.webp"
              alt="CloudChess"
              width={48}
              height={48}
              className="w-12 h-12 rounded-xl object-cover object-center shrink-0 shadow-xs"
            />
            <div>
              <div className="text-sm font-bold text-metin">CloudChess Uygulaması</div>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                Tam ekran satranç deneyimi, çevrimdışı Stockfish bot ve hızlı başlatma.
              </p>
            </div>
          </div>

          {canPromptNative ? (
            <button
              onClick={onInstall}
              className="btn-tok btn-tok-ana w-full flex items-center justify-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" /> Cihaza Yükle
            </button>
          ) : isIos ? (
            <ol className="space-y-2.5 text-metin-soluk leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Safari alt çubuğundaki <Share className="inline w-3.5 h-3.5 text-bilgi mx-0.5" />{' '}
                  <strong>Paylaş</strong> simgesine dokunun.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  Listede aşağı kaydırıp <strong>&quot;Ana Ekrana Ekle&quot;</strong> seçeneğine dokunun.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Sağ üstten <strong>Ekle</strong> butonuna basın.</span>
              </li>
            </ol>
          ) : (
            <ol className="space-y-2.5 text-metin-soluk leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  Tarayıcı menüsünü (<strong>⋮</strong>) veya adres çubuğundaki yükleme simgesini açın.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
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
