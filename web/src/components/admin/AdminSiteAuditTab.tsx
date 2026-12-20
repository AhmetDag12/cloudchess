import { Megaphone, Save, Settings, Wrench } from 'lucide-react';
import type { AdminAuditEntry, SiteBannerTone } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import { TONE_LABELS } from './types';

interface AdminSiteTabProps {
  loading: boolean;
  cfgSiteName: string;
  cfgHeroTitle: string;
  cfgHeroSubtitle: string;
  googleId: string;
  cfgBannerEnabled: boolean;
  cfgBannerTone: SiteBannerTone;
  cfgBannerText: string;
  cfgMaintEnabled: boolean;
  cfgMaintMsg: string;
  cfgDisableReg: boolean;
  cfgDisableRooms: boolean;
  cfgDisableQueue: boolean;
  cfgDisableGuest: boolean;
  cfgDisableChat: boolean;
  cfgMaxOpenRooms: string;
  cfgDefaultMin: string;
  cfgDefaultInc: string;
  setCfgSiteName: (v: string) => void;
  setCfgHeroTitle: (v: string) => void;
  setCfgHeroSubtitle: (v: string) => void;
  setGoogleId: (v: string) => void;
  setCfgBannerEnabled: (v: boolean) => void;
  setCfgBannerTone: (v: SiteBannerTone) => void;
  setCfgBannerText: (v: string) => void;
  setCfgMaintEnabled: (v: boolean) => void;
  setCfgMaintMsg: (v: string) => void;
  setCfgDisableReg: (v: boolean) => void;
  setCfgDisableRooms: (v: boolean) => void;
  setCfgDisableQueue: (v: boolean) => void;
  setCfgDisableGuest: (v: boolean) => void;
  setCfgDisableChat: (v: boolean) => void;
  setCfgMaxOpenRooms: (v: string) => void;
  setCfgDefaultMin: (v: string) => void;
  setCfgDefaultInc: (v: string) => void;
  onSaveSiteConfig: (e: React.FormEvent) => void;
}

export function AdminSiteTab(props: AdminSiteTabProps) {
  return (
    <form onSubmit={props.onSaveSiteConfig} className="space-y-4">
      <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-metin">
          <Settings className="w-4 h-4 text-ana" />{' '}
          {uiText('Marka ve Kapak Başlıkları', 'Brand and headings')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[11px] text-metin-soluk">
              {uiText('Site Adı (Sekme ve Menü)', 'Site name (tab and menu)')}
            </span>
            <input
              value={props.cfgSiteName}
              onChange={(e) => props.setCfgSiteName(e.target.value)}
              maxLength={32}
              className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-semibold"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-metin-soluk">
              {uiText('Kapak Başlığı (H1)', 'Main heading (H1)')}
            </span>
            <input
              value={props.cfgHeroTitle}
              onChange={(e) => props.setCfgHeroTitle(e.target.value)}
              maxLength={40}
              className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-semibold"
            />
          </label>
        </div>
        <label className="block space-y-1 text-xs">
          <span className="text-[11px] text-metin-soluk">
            {uiText(
              'Kapak Alt Satırı (isteğe bağlı, boş bırakılabilir)',
              'Subtitle (optional)'
            )}
          </span>
          <input
            value={props.cfgHeroSubtitle}
            onChange={(e) => props.setCfgHeroSubtitle(e.target.value)}
            placeholder={uiText(
              'Örn: Hafta sonu Yıldırım Turnuvası başlıyor...',
              'e.g. Weekend blitz starts soon…'
            )}
            maxLength={140}
            className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
          />
        </label>
      </div>

      <section className="bg-zemin border border-cizgi rounded-xl p-3 space-y-2 text-xs">
        <label className="block font-semibold">
          {uiText('Google ile giriş · Web istemci kimliği', 'Google sign-in · Web client ID')}
          <input
            autoComplete="off"
            value={props.googleId}
            onChange={(e) => props.setGoogleId(e.target.value)}
            placeholder="….apps.googleusercontent.com"
            className="block w-full mt-2 bg-yuzey rounded-lg border border-cizgi p-2 font-mono font-normal"
          />
        </label>
        <p className="text-metin-soluk">
          {uiText(
            'Yalnızca herkese açık istemci kimliğini gir. Gizli anahtar girme. Google Cloud’da izin verilen JavaScript kaynaklarına https://cloudchess.online ve https://www.cloudchess.online adreslerini ekle.',
            'Enter only the public client ID. Keep your secret private. Add https://cloudchess.online and https://www.cloudchess.online to authorized JavaScript origins in Google Cloud.'
          )}
        </p>
        <a
          className="text-ana underline"
          target="_blank"
          rel="noreferrer"
          href="https://console.cloud.google.com/auth/clients"
        >
          {uiText('Google Cloud istemcilerini aç', 'Open Google Cloud clients')}
        </a>
      </section>

      <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-metin">
            <Megaphone className="w-4 h-4 text-safran" />{' '}
            {uiText('Sabit Site Duyuru Bandı', 'Announcement banner')}
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={props.cfgBannerEnabled}
              onChange={(e) => props.setCfgBannerEnabled(e.target.checked)}
              className="accent-[var(--ana)]"
            />
            {uiText('Duyuru Bandını Göster', 'Show banner')}
          </label>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 text-xs">
          <select
            value={props.cfgBannerTone}
            onChange={(e) => props.setCfgBannerTone(e.target.value as SiteBannerTone)}
            className="px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin sm:w-32"
          >
            {(['info', 'warning', 'success', 'danger'] as SiteBannerTone[]).map((t) => (
              <option key={t} value={t}>
                {TONE_LABELS[t]}
              </option>
            ))}
          </select>
          <input
            value={props.cfgBannerText}
            onChange={(e) => props.setCfgBannerText(e.target.value)}
            placeholder={uiText(
              'Tüm sayfalarda üstte görünecek sabit duyuru metni...',
              'Announcement shown on every page…'
            )}
            maxLength={240}
            className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
          />
        </div>
      </div>

      <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-metin">
            <Wrench className="w-4 h-4 text-tehlike" />{' '}
            {uiText('Bakım Modu ve Kısıtlama Anahtarları', 'Maintenance and restrictions')}
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-tehlike cursor-pointer">
            <input
              type="checkbox"
              checked={props.cfgMaintEnabled}
              onChange={(e) => props.setCfgMaintEnabled(e.target.checked)}
              className="accent-[var(--tehlike)]"
            />
            {uiText('Bakım Bandını Etkinleştir', 'Show maintenance banner')}
          </label>
        </div>
        <input
          value={props.cfgMaintMsg}
          onChange={(e) => props.setCfgMaintMsg(e.target.value)}
          placeholder={uiText('Bakım mesajı...', 'Maintenance message…')}
          maxLength={220}
          className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {[
            {
              label: uiText('Yeni Kayıtları Durdur', 'Pause registrations'),
              val: props.cfgDisableReg,
              set: props.setCfgDisableReg,
            },
            {
              label: uiText('Oda Kurmayı Durdur', 'Pause room creation'),
              val: props.cfgDisableRooms,
              set: props.setCfgDisableRooms,
            },
            {
              label: uiText('Eşleştirme Kuyruğunu Durdur', 'Pause matchmaking'),
              val: props.cfgDisableQueue,
              set: props.setCfgDisableQueue,
            },
            {
              label: uiText('Misafir Oda Kurmayı Durdur', 'Pause guest room creation'),
              val: props.cfgDisableGuest,
              set: props.setCfgDisableGuest,
            },
            {
              label: uiText('Oda Sohbetlerini Kapat', 'Disable room chat'),
              val: props.cfgDisableChat,
              set: props.setCfgDisableChat,
            },
          ].map((sw) => (
            <label
              key={sw.label}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-yuzey border border-cizgi cursor-pointer"
            >
              <input
                type="checkbox"
                checked={sw.val}
                onChange={(e) => sw.set(e.target.checked)}
                className="accent-[var(--ana)]"
              />
              <span>{sw.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
        <div className="text-xs font-bold text-metin">
          {uiText('Oda ve Süre Limitleri', 'Room and time limits')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[11px] text-metin-soluk">
              {uiText('Kullanıcı Başına Açık Oda Limiti', 'Open rooms per user')}
            </span>
            <input
              type="number"
              min={1}
              max={10}
              value={props.cfgMaxOpenRooms}
              onChange={(e) => props.setCfgMaxOpenRooms(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-metin-soluk">
              {uiText('Varsayılan Süre (Dakika)', 'Default time (minutes)')}
            </span>
            <input
              type="number"
              min={1}
              max={120}
              value={props.cfgDefaultMin}
              onChange={(e) => props.setCfgDefaultMin(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-metin-soluk">
              {uiText('Varsayılan Ek (Saniye)', 'Default increment (seconds)')}
            </span>
            <input
              type="number"
              min={0}
              max={120}
              value={props.cfgDefaultInc}
              onChange={(e) => props.setCfgDefaultInc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-mono"
            />
          </label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="submit"
          disabled={props.loading}
          className="btn-tok btn-tok-ana inline-flex items-center gap-2 text-xs"
        >
          <Save className="w-4 h-4" />
          {uiText('Site Yapılandırmasını Kaydet', 'Save site settings')}
        </button>
      </div>
    </form>
  );
}

interface AdminAuditTabProps {
  auditEntries: AdminAuditEntry[];
  visibleAudit: AdminAuditEntry[];
  auditQuery: string;
  loading: boolean;
  setAuditQuery: (q: string) => void;
}

export function AdminAuditTab({
  auditEntries,
  visibleAudit,
  auditQuery,
  loading,
  setAuditQuery,
}: AdminAuditTabProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 text-xs items-center">
        <input
          type="search"
          placeholder={uiText(
            'Yönetici, işlem veya hedef ara',
            'Search admins, actions or targets'
          )}
          value={auditQuery}
          onChange={(e) => setAuditQuery(e.target.value)}
          className="min-w-0 flex-1 p-2 bg-zemin border border-cizgi rounded-lg"
        />
        <span>
          {visibleAudit.length} / {auditEntries.length}
        </span>
        <button
          disabled={!visibleAudit.length}
          className="bg-yuzey-2 p-2 rounded-lg"
          onClick={() => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(visibleAudit, null, 2)], { type: 'application/json' })
            );
            a.download = 'cloudchess-denetim.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          }}
        >
          {uiText('JSON indir', 'Download JSON')}
        </button>
      </div>
      {visibleAudit.length === 0 && !loading && (
        <p className="text-center text-xs text-metin-soluk py-8">
          {uiText('Henüz denetim kaydı bulunmuyor.', 'No audit entries yet.')}
        </p>
      )}

      {visibleAudit.map((entry) => (
        <div
          key={entry.id}
          className="rounded-xl bg-zemin border border-cizgi px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-safran/20 text-safran font-mono font-bold text-[11px]">
                {entry.action}
              </span>
              <span className="font-mono font-semibold text-metin">{entry.adminHandle}</span>
              {entry.target && (
                <span className="font-mono text-bilgi text-[11px]">→ {entry.target}</span>
              )}
            </div>
            {entry.detail && (
              <div className="text-[11px] text-metin-soluk truncate max-w-2xl">
                {entry.detail}
              </div>
            )}
          </div>
          <span className="text-[10px] font-mono text-metin-soluk shrink-0">
            {new Date(entry.ts).toLocaleString(uiText('tr-TR', 'en-US'))}
          </span>
        </div>
      ))}
    </div>
  );
}
