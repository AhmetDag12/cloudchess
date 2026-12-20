import { useState } from 'react';
import { Ban, MessageSquareOff, Send, Shield, Trash2 } from 'lucide-react';
import type { ClientMessage, RoomStatePayload } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';

interface RoomAdminBarProps {
  state: RoomStatePayload;
  myUserId?: string;
  hasModerationCallback: boolean;
  onSend: (msg: ClientMessage) => void;
  onModerateUser: (userId: string, action: 'mute' | 'ban') => void;
}

export function RoomAdminBar({
  state,
  myUserId,
  hasModerationCallback,
  onSend,
  onModerateUser,
}: RoomAdminBarProps) {
  const [adminMsgText, setAdminMsgText] = useState('');

  return (
    <div className="p-3 rounded-xl bg-yuzey border border-safran/45 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 font-semibold text-ana">
          <Shield className="w-3.5 h-3.5" /> {uiText('GM Oda Yetkisi', 'GM room controls')}
        </span>
        <div className="flex flex-wrap gap-1">
          {state.status !== 'finished' && (
            <>
              <button
                onClick={() =>
                  onSend({ type: 'admin_abort_room', reason: uiText('GM kararı', 'GM decision') })
                }
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
              >
                {uiText('İptal Et', 'Cancel')}
              </button>
              <button
                onClick={() =>
                  onSend({
                    type: 'admin_force_result',
                    result: '1-0',
                    reason: uiText('Hükmen', 'Forfeit'),
                  })
                }
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
              >
                1-0
              </button>
              <button
                onClick={() =>
                  onSend({
                    type: 'admin_force_result',
                    result: '1/2-1/2',
                    reason: uiText('Hükmen', 'Forfeit'),
                  })
                }
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
              >
                ½-½
              </button>
              <button
                onClick={() =>
                  onSend({
                    type: 'admin_force_result',
                    result: '0-1',
                    reason: uiText('Hükmen', 'Forfeit'),
                  })
                }
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
              >
                0-1
              </button>
              <button
                onClick={() => onSend({ type: 'admin_adjust_clock', side: 'w', deltaSeconds: 60 })}
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                title={uiText('Beyaz saatine +60sn ekle', 'Add 60 seconds to White’s clock')}
              >
                {uiText('+60s B', '+60s W')}
              </button>
              <button
                onClick={() => onSend({ type: 'admin_adjust_clock', side: 'b', deltaSeconds: 60 })}
                className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                title={uiText('Siyah saatine +60sn ekle', 'Add 60 seconds to Black’s clock')}
              >
                {uiText('+60s S', '+60s B')}
              </button>
            </>
          )}
          <button
            onClick={() => onSend({ type: 'admin_clear_chat' })}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-tehlike/60 text-metin-soluk hover:text-tehlike transition-colors"
            title={uiText('Oda sohbetini tamamen temizle', 'Clear room chat')}
          >
            <Trash2 className="w-3 h-3" /> {uiText('Sohbeti Temizle', 'Clear chat')}
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = adminMsgText.trim();
          if (!t) return;
          onSend({ type: 'admin_system_message', text: t });
          setAdminMsgText('');
        }}
        className="flex gap-1.5"
      >
        <input
          value={adminMsgText}
          onChange={(e) => setAdminMsgText(e.target.value)}
          placeholder={uiText('[GM] Oda içi duyuru yaz...', '[GM] Write a room announcement…')}
          maxLength={240}
          className="flex-1 px-2.5 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin focus:outline-none focus:border-ana"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana text-ana-ustu font-semibold"
        >
          <Send className="w-3 h-3" /> {uiText('Gönder', 'Send')}
        </button>
      </form>

      {hasModerationCallback && (
        <div className="flex flex-wrap gap-1.5">
          {(['w', 'b'] as const).map((side) => {
            const p = state.players[side];
            if (!p?.userId || p.userId === myUserId) return null;
            return (
              <div
                key={side}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi"
              >
                <span className="text-metin-soluk font-medium truncate max-w-[100px]">
                  {side === 'w' ? uiText('B:', 'W:') : uiText('S:', 'B:')} {p.name}
                </span>
                <button
                  onClick={() => onModerateUser(p.userId!, 'mute')}
                  className="p-1 rounded hover:bg-safran/25 text-metin-soluk hover:text-metin"
                  title={uiText('1 saat sustur', 'Mute for one hour')}
                >
                  <MessageSquareOff className="w-3 h-3" />
                </button>
                <button
                  onClick={() => onModerateUser(p.userId!, 'ban')}
                  className="p-1 rounded hover:bg-tehlike/20 text-tehlike"
                  title={uiText('Hesabı banla', 'Ban account')}
                >
                  <Ban className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
