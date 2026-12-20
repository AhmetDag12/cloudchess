import { uiText } from '../i18n/language.ts';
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
      aria-label={uiText("Uygulama Olarak Yükle", "Install app")}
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
            {uiText("Ana Ekrana Ekle", "Add to Home Screen")}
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
              <div className="text-sm font-bold text-metin">{uiText("CloudChess Uygulaması", "CloudChess app")}</div>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                {uiText("Tam ekran satranç deneyimi, çevrimdışı Stockfish bot ve hızlı başlatma.", "Play full screen, start faster and face Stockfish offline.")}
              </p>
            </div>
          </div>

          {canPromptNative ? (
            <button
              onClick={onInstall}
              className="btn-tok btn-tok-ana w-full flex items-center justify-center gap-2 text-sm"
            >
              <Download className="w-4 h-4" /> {uiText("Cihaza Yükle", "Install on this device")}
            </button>
          ) : isIos ? (
            <ol className="space-y-2.5 text-metin-soluk leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  {uiText("Safari alt çubuğundaki", "In Safari, tap the")} <Share className="inline w-3.5 h-3.5 text-bilgi mx-0.5" />{' '}
                  <strong>{uiText("Paylaş", "Share")}</strong> {uiText("simgesine dokunun.", "icon in the bottom bar.")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  {uiText("Listede aşağı kaydırıp", "Scroll down and select")} <strong>{uiText("\"Ana Ekrana Ekle\"", "“Add to Home Screen”")}</strong> {uiText("seçeneğine dokunun.", "from the list.")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>{uiText("Sağ üstten", "At the top right, tap")} <strong>{uiText("Ekle", "Add")}</strong> {uiText("butonuna basın.", "to confirm.")}</span>
              </li>
            </ol>
          ) : (
            <ol className="space-y-2.5 text-metin-soluk leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>
                  {uiText("Tarayıcı menüsünü (", "Open your browser menu (")}<strong>⋮</strong>{uiText(") veya adres çubuğundaki yükleme simgesini açın.", ") or tap the install icon in the address bar.")}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-yuzey-2 text-ana font-mono font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>
                  <strong>{uiText("\"Ana ekrana ekle\"", "“Add to Home Screen”")}</strong> {uiText("veya", "or")}{' '}
                  <strong>{uiText("\"Uygulamayı yükle\"", "“Install app”")}</strong> {uiText("seçeneğine tıklayın.", "to install.")}
                </span>
              </li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
