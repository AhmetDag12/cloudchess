import { Megaphone } from 'lucide-react';
import type { AdminDashboardStats, SiteBannerTone } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import { TONE_LABELS } from './types';

interface AdminOverviewTabProps {
  stats: AdminDashboardStats | null;
  loading: boolean;
  confirmKey: string | null;
  broadcastTone: SiteBannerTone;
  broadcastText: string;
  setBroadcastTone: (tone: SiteBannerTone) => void;
  setBroadcastText: (text: string) => void;
  onBroadcast: () => void;
  onConfirmStep: (key: string, action: () => void | Promise<void>) => void;
  onClearQueue: () => void | Promise<void>;
  onPurgeOpenRooms: () => void | Promise<void>;
}

export function AdminOverviewTab({
  stats,
  loading,
  confirmKey,
  broadcastTone,
  broadcastText,
  setBroadcastTone,
  setBroadcastText,
  onBroadcast,
  onConfirmStep,
  onClearQueue,
  onPurgeOpenRooms,
}: AdminOverviewTabProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {[
          { label: uiText('Toplam Hesap', 'Total accounts'), val: stats?.totalUsers ?? '—', tone: 'text-metin' },
          { label: uiText('Çevrimiçi Kullanıcı', 'Online users'), val: stats?.onlineUsers ?? '—', tone: 'text-ana' },
          { label: uiText('Aktif Odalar', 'Active rooms'), val: stats?.activeRoomsCount ?? '—', tone: 'text-bilgi' },
          { label: uiText('Açık Oda Listesi', 'Open rooms'), val: stats?.openRoomsCount ?? '—', tone: 'text-metin' },
          { label: uiText('Eşleştirme Kuyruğu', 'Matchmaking queue'), val: stats?.queueCount ?? '—', tone: 'text-safran' },
          { label: uiText('Açık Şikayet', 'Open reports'), val: stats?.openReportsCount ?? '—', tone: 'text-tehlike' },
          { label: uiText('Yasaklı Hesap', 'Banned accounts'), val: stats?.bannedUsersCount ?? '—', tone: 'text-tehlike' },
          { label: uiText('Moderatörler', 'Moderators'), val: stats?.modUsersCount ?? '—', tone: 'text-bilgi' },
          { label: uiText('Kayıtlı Maçlar', 'Saved games'), val: stats?.totalGamesRecorded ?? '—', tone: 'text-metin' },
          {
            label: uiText('Bakım Modu', 'Maintenance mode'),
            val: stats?.maintenanceActive ? uiText('AÇIK', 'ON') : uiText('KAPALI', 'OFF'),
            tone: stats?.maintenanceActive ? 'text-tehlike' : 'text-ana',
          },
        ].map((k) => (
          <div key={k.label} className="rounded-xl bg-zemin border border-cizgi p-3 space-y-1">
            <div className="text-[11px] text-metin-soluk">{k.label}</div>
            <div className={`text-xl font-mono font-extrabold tabular ${k.tone}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Hızlı Küresel Bildirim */}
      <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold text-metin">
          <Megaphone className="w-4 h-4 text-safran" />
          {uiText('Anlık Küresel Bildirim Gönder', 'Broadcast notification')}
        </div>
        <p className="text-[11px] text-metin-soluk">
          {uiText(
            'Şu an bağlı tüm lobi ve masaüstü istemcilerinin ekranında sağ üstte anlık bildirim olarak görünür.',
            'Appears at the top right for all connected players.'
          )}
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={broadcastTone}
            onChange={(e) => setBroadcastTone(e.target.value as SiteBannerTone)}
            className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin sm:w-28"
          >
            {(['info', 'warning', 'success', 'danger'] as SiteBannerTone[]).map((t) => (
              <option key={t} value={t}>
                {TONE_LABELS[t]}
              </option>
            ))}
          </select>
          <input
            value={broadcastText}
            onChange={(e) => setBroadcastText(e.target.value)}
            placeholder={uiText(
              'Örn: 5 dakika içinde kısa sunucu güncellemesi yapılacaktır...',
              'e.g. A short update starts in five minutes…'
            )}
            maxLength={240}
            className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
          />
          <button
            type="button"
            onClick={onBroadcast}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-bold shrink-0"
          >
            {uiText('Herkese Yayınla', 'Broadcast to all')}
          </button>
        </div>
      </div>

      {/* Acil Bakım Kısayolları */}
      <div className="rounded-xl bg-zemin border border-cizgi p-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs">
          <span className="font-bold text-metin">
            {uiText('Hızlı Sistem Müdahalesi', 'Quick actions')}
          </span>
          <p className="text-[11px] text-metin-soluk">
            {uiText(
              'Kuyruğu veya bekleyen açık oda vitrinini tek tıkla sıfırlayın.',
              'Clear matchmaking or the waiting room list.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onConfirmStep('overview-queue', onClearQueue)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              confirmKey === 'overview-queue'
                ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                : 'bg-yuzey-2 text-metin border-cizgi hover:border-safran/60'
            }`}
          >
            {confirmKey === 'overview-queue'
              ? uiText('Emin misiniz? Kuyruğu Sil', 'Confirm clearing queue')
              : uiText('Kuyruğu Temizle', 'Clear queue')}
          </button>
          <button
            type="button"
            onClick={() => onConfirmStep('overview-rooms', onPurgeOpenRooms)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              confirmKey === 'overview-rooms'
                ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                : 'bg-yuzey-2 text-metin border-cizgi hover:border-safran/60'
            }`}
          >
            {confirmKey === 'overview-rooms'
              ? uiText('Emin misiniz? Listeyi Sil', 'Confirm clearing list')
              : uiText('Bekleyen Odaları Temizle', 'Clear waiting rooms')}
          </button>
        </div>
      </div>
    </div>
  );
}
