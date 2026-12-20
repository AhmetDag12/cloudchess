import { uiText } from '../i18n/language.ts';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Megaphone, WifiOff, Wrench, X } from 'lucide-react';
import type { SiteBannerTone, SiteConfig } from '../../../shared/protocol';

export interface AdminBroadcastEventDetail {
  id: string;
  text: string;
  tone: SiteBannerTone;
  from: string;
  ts: number;
}

const DISMISS_KEY = 'cloudchess_dismissed_banner_v1';

const TONE_CLASS: Record<SiteBannerTone, string> = {
  info: 'bg-[var(--bilgi-yuzey)] border-[var(--bilgi-cizgi)] text-metin',
  warning: 'bg-safran/15 border-safran/45 text-metin',
  success: 'bg-ana/15 border-ana/45 text-metin',
  danger: 'bg-tehlike/15 border-tehlike/45 text-metin',
};

const TONE_ICON_CLASS: Record<SiteBannerTone, string> = {
  info: 'text-bilgi',
  warning: 'text-safran',
  success: 'text-ana',
  danger: 'text-tehlike',
};

function ToneIcon({ tone }: { tone: SiteBannerTone }) {
  const cls = `w-4 h-4 shrink-0 ${TONE_ICON_CLASS[tone]}`;
  if (tone === 'warning') return <AlertTriangle className={cls} />;
  if (tone === 'success') return <CheckCircle2 className={cls} />;
  if (tone === 'danger') return <Megaphone className={cls} />;
  return <Info className={cls} />;
}

export function SiteBanner({ siteConfig }: { siteConfig: SiteConfig | null }) {
  const [offline, setOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [dismissedText, setDismissedText] = useState<string>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) || '';
    } catch {
      return '';
    }
  });
  const [toasts, setToasts] = useState<AdminBroadcastEventDetail[]>([]);

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  useEffect(() => {
    const onNotice = (e: Event) => {
      const custom = e as CustomEvent<AdminBroadcastEventDetail>;
      const d = custom.detail;
      if (!d?.text) return;
      setToasts((prev) => [d, ...prev.filter((t) => t.id !== d.id)].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== d.id));
      }, 15_000);
    };
    window.addEventListener('cloudchess:admin-notice', onNotice);
    return () => window.removeEventListener('cloudchess:admin-notice', onNotice);
  }, []);

  const showMaint = Boolean(siteConfig?.maintenance?.enabled);
  const bannerText = siteConfig?.banner?.enabled ? siteConfig.banner.text.trim() : '';
  const showAnnouncement = Boolean(bannerText && bannerText !== dismissedText);

  const handleDismissBanner = () => {
    setDismissedText(bannerText);
    try {
      localStorage.setItem(DISMISS_KEY, bannerText);
    } catch {
      // ignore
    }
  };

  return (
    <>
      {offline && (
        <div
          role="status"
          data-offline-banner="true"
          className="w-full px-4 py-2 border-b bg-safran/15 border-safran/45 text-metin text-xs flex items-center justify-center gap-2 text-center"
        >
          <WifiOff className="w-4 h-4 text-safran shrink-0" />
          <span className="font-medium">
            {uiText(
              'Çevrimdışısın — Önbellekteki botlar, oyunsonu/konumsal dersler, bulmacalar ve analiz çalışmaya devam eder.',
              'You’re offline — Cached bots, endgame/positional lessons, puzzles, and analysis still work.'
            )}
          </span>
        </div>
      )}

      {showMaint && siteConfig && (
        <div
          role="status"
          className="w-full px-4 py-2 border-b bg-tehlike/15 border-tehlike/40 text-metin text-xs flex items-center justify-center gap-2 text-center"
        >
          <Wrench className="w-4 h-4 text-tehlike shrink-0" />
          <span className="font-semibold">{siteConfig.maintenance.message}</span>
        </div>
      )}

      {showAnnouncement && siteConfig && (
        <div
          role="status"
          className={`w-full px-4 py-2 border-b text-xs flex items-center justify-between gap-3 ${
            TONE_CLASS[siteConfig.banner.tone]
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 mx-auto">
            <ToneIcon tone={siteConfig.banner.tone} />
            <span className="font-medium break-words">{bannerText}</span>
          </div>
          <button
            type="button"
            onClick={handleDismissBanner}
            className="p-1 rounded-lg hover:bg-yuzey-2 text-metin-soluk hover:text-metin shrink-0"
            aria-label={uiText("Duyuruyu kapat", "Dismiss announcement")}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="fixed top-3 right-3 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-24px)]">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="alert"
              className={`rounded-xl border bg-yuzey p-3 shadow-2xl flex items-start gap-2.5 text-xs ${
                t.tone === 'danger'
                  ? 'border-tehlike/60'
                  : t.tone === 'warning'
                    ? 'border-safran/60'
                    : t.tone === 'success'
                      ? 'border-ana/60'
                      : 'border-[var(--bilgi-cizgi)]'
              }`}
            >
              <ToneIcon tone={t.tone} />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-metin-soluk">
                  {uiText("Yönetici Duyurusu •", "Admin announcement •")} {t.from}
                </div>
                <div className="text-metin font-medium break-words">{t.text}</div>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="p-1 rounded-lg hover:bg-yuzey-2 text-metin-soluk hover:text-metin shrink-0"
                aria-label={uiText("Bildirimi kapat", "Dismiss notification")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
