import { Clock, Eye } from 'lucide-react';
import type { AdminLiveRoomItem } from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';

interface AdminRoomsTabProps {
  rooms: AdminLiveRoomItem[];
  loading: boolean;
  confirmKey: string | null;
  roomInput: string;
  roomLookup: string;
  roomMessages: Record<string, string>;
  setRoomInput: (v: string) => void;
  setRoomLookup: (v: string) => void;
  setRooms: (v: AdminLiveRoomItem[]) => void;
  setRoomMessages: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onReloadRooms: () => void | Promise<void>;
  onConfirmStep: (key: string, action: () => void | Promise<void>) => void;
  onClearQueue: () => void | Promise<void>;
  onPurgeOpenRooms: () => void | Promise<void>;
  onRoomCmd: (
    roomCode: string,
    payload: {
      action:
        | 'abort'
        | 'force_result'
        | 'clear_chat'
        | 'adjust_clock'
        | 'system_message'
        | 'delete_listing'
        | 'kick_player';
      result?: '1-0' | '0-1' | '1/2-1/2';
      reason?: string;
      side?: 'w' | 'b';
      deltaSeconds?: number;
      message?: string;
    },
    successLabel: string
  ) => void | Promise<void>;
  onSpectateRoom: (roomCode: string) => void;
  onClose: () => void;
}

export function AdminRoomsTab({
  rooms,
  loading,
  confirmKey,
  roomInput,
  roomLookup,
  roomMessages,
  setRoomInput,
  setRoomLookup,
  setRooms,
  setRoomMessages,
  onReloadRooms,
  onConfirmStep,
  onClearQueue,
  onPurgeOpenRooms,
  onRoomCmd,
  onSpectateRoom,
  onClose,
}: AdminRoomsTabProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div className="text-xs text-metin-soluk">
          {uiText('Toplam', 'Total')} <b className="text-metin">{rooms.length}</b>{' '}
          {uiText('oda listeleniyor', 'rooms listed')}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onConfirmStep('rooms-clear-q', onClearQueue)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
              confirmKey === 'rooms-clear-q'
                ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                : 'bg-yuzey-2 border-cizgi text-metin'
            }`}
          >
            {confirmKey === 'rooms-clear-q'
              ? uiText('Onayla: Kuyruğu Sil', 'Confirm clearing queue')
              : uiText('Kuyruğu Temizle', 'Clear queue')}
          </button>
          <button
            type="button"
            onClick={() => onConfirmStep('rooms-purge', onPurgeOpenRooms)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
              confirmKey === 'rooms-purge'
                ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                : 'bg-yuzey-2 border-cizgi text-metin'
            }`}
          >
            {confirmKey === 'rooms-purge'
              ? uiText('Onayla: Vitrin Listesini Sil', 'Confirm clearing list')
              : uiText('Bekleyen Listeyi Temizle', 'Clear waiting list')}
          </button>
        </div>
      </div>

      <form
        className="flex flex-wrap gap-2 text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          const code = roomInput.trim().toUpperCase();
          if (code === roomLookup) void onReloadRooms();
          else {
            setRooms([]);
            setRoomLookup(code);
          }
        }}
      >
        <input
          value={roomInput}
          placeholder={uiText('Oda kodu', 'Room code')}
          aria-label={uiText('Oda kodu', 'Room code')}
          maxLength={12}
          onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
          className="min-w-0 flex-1 bg-zemin rounded-lg px-3 py-2 border border-cizgi"
        />
        <button className="bg-ana text-ana-ustu font-semibold px-3 py-2 rounded-lg">
          {uiText('Odayı bul', 'Find room')}
        </button>
        {roomLookup && (
          <button
            type="button"
            onClick={() => {
              setRoomInput('');
              setRoomLookup('');
            }}
          >
            {uiText('Listeye dön', 'Back to list')}
          </button>
        )}
      </form>
      {rooms.length === 0 && !loading && (
        <p className="text-center text-xs text-metin-soluk py-8">
          {roomLookup
            ? uiText('Bu kodla oda bulunamadı.', 'Room not found.')
            : uiText('Şu anda aktif veya açık oda yok.', 'No active or open rooms.')}
        </p>
      )}

      {rooms.map((r) => (
        <div
          key={r.roomCode}
          className="rounded-xl bg-zemin border border-cizgi p-3 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-mono font-extrabold text-metin">{r.roomCode}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                    r.status === 'playing'
                      ? 'bg-ana/20 text-ana'
                      : r.status === 'waiting'
                        ? 'bg-safran/20 text-safran'
                        : 'bg-yuzey-2 text-metin-soluk'
                  }`}
                >
                  {r.status}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk">
                  {r.isPublic ? uiText('Açık', 'Open') : uiText('Gizli', 'Private')} •{' '}
                  {r.rated ? uiText('Puanlı', 'Rated') : uiText('Puansız', 'Unrated')}
                </span>
                <span className="text-[11px] font-mono text-metin-soluk">
                  {Math.ceil(r.ply / 2)} {uiText('hamle •', 'moves •')} {r.spectatorCount}{' '}
                  {uiText('izleyici', 'spectators')}
                </span>
              </div>
              <div className="text-xs text-metin-soluk">
                ♔ {r.whiteName || uiText('Bekleniyor', 'Waiting')} vs ♚{' '}
                {r.blackName || uiText('Bekleniyor', 'Waiting')}
                {r.result
                  ? isEnglish()
                    ? ` • Result ${r.result}`
                    : ` • Sonuç: ${r.result}`
                  : ''}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onSpectateRoom(r.roomCode);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold shrink-0"
            >
              <Eye className="w-3.5 h-3.5" /> {uiText('İzle', 'Watch')}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  {
                    action: 'abort',
                    reason: uiText('Yönetici tarafından iptal edildi.', 'Aborted by admin.'),
                  },
                  uiText('Oda iptal edildi', 'Room canceled')
                )
              }
              className="px-2 py-1 rounded-lg bg-tehlike/15 text-tehlike border border-tehlike/35 font-semibold"
            >
              {uiText('İptal Et', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'force_result', result: '1-0' },
                  uiText('1-0 karara bağlandı', 'Award White win')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-mono"
            >
              1-0
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'force_result', result: '1/2-1/2' },
                  uiText('½-½ berabere', '½–½ draw')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-mono"
            >
              ½-½
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'force_result', result: '0-1' },
                  uiText('0-1 karara bağlandı', 'Award Black win')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-mono"
            >
              0-1
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'adjust_clock', side: 'w', deltaSeconds: 60 },
                  uiText('Beyaz +60s', 'White +60s')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi inline-flex items-center gap-1 font-mono"
            >
              <Clock className="w-3 h-3 text-ana" /> {uiText('+60s B', '+60s W')}
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'adjust_clock', side: 'b', deltaSeconds: 60 },
                  uiText('Siyah +60s', 'Black +60s')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi inline-flex items-center gap-1 font-mono"
            >
              <Clock className="w-3 h-3 text-safran" /> {uiText('+60s S', '+60s B')}
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'clear_chat' },
                  uiText('Sohbet temizlendi', 'Chat cleared')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
            >
              {uiText('Sohbeti Temizle', 'Clear chat')}
            </button>
            <button
              type="button"
              onClick={() =>
                void onRoomCmd(
                  r.roomCode,
                  { action: 'delete_listing' },
                  uiText('Vitrinden kaldırıldı', 'Removed from list')
                )
              }
              className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-tehlike"
            >
              {uiText('Listeden Kaldır', 'Unlist')}
            </button>
          </div>

          {r.status !== 'finished' && (
            <div className="flex flex-wrap gap-2 text-xs">
              {(['w', 'b'] as const).map((side) => {
                const name = side === 'w' ? r.whiteName : r.blackName;
                if (!name) return null;
                return (
                  <button
                    key={side}
                    className="text-tehlike rounded-lg border border-tehlike/30 px-2 py-1"
                    onClick={() =>
                      void onRoomCmd(
                        r.roomCode,
                        { action: 'kick_player', side },
                        name + uiText(' bağlantısı kesildi', ' disconnected')
                      )
                    }
                  >
                    {side === 'w' ? uiText('Beyaz', 'White') : uiText('Siyah', 'Black')}{' '}
                    {uiText('bağlantısını kes', 'disconnect')}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex gap-1.5">
            <input
              value={roomMessages[r.roomCode] || ''}
              onChange={(e) =>
                setRoomMessages((prev) => ({ ...prev, [r.roomCode]: e.target.value }))
              }
              placeholder={uiText(
                'Odaya yönetici duyurusu gönder…',
                'Send announcement to room…'
              )}
              maxLength={220}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-xs text-metin"
            />
            <button
              type="button"
              onClick={() => {
                const msg = (roomMessages[r.roomCode] || '').trim();
                if (!msg) return;
                void onRoomCmd(
                  r.roomCode,
                  { action: 'system_message', message: msg },
                  uiText('Duyuru gönderildi', 'Announcement sent')
                );
              }}
              className="px-3 py-1.5 rounded-lg bg-safran text-safran-ustu text-xs font-bold shrink-0"
            >
              {uiText('Gönder', 'Send')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
