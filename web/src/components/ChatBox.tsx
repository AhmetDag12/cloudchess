import { uiText } from '../i18n/language.ts';
import { useEffect, useRef, useState } from 'react';
import { Ban, Eye, Flag, Send, Trash2 } from 'lucide-react';
import type { ChatMessage } from '../../../shared/protocol';
import { scrollContainerToBottom } from '../utils/scrollContainer';
import { TitleBadge } from './TitleBadge';

export function ChatBox({
  messages,
  onSend,
  myUserId,
  blockedUserIds,
  isAdmin = false,
  isSpectatorIsolated = false,
  onDeleteMessage,
  onBlockUser,
  onReportMessage,
}: {
  messages: ChatMessage[];
  onSend: (t: string) => void;
  myUserId?: string;
  blockedUserIds?: Set<string>;
  isAdmin?: boolean;
  isSpectatorIsolated?: boolean;
  onDeleteMessage?: (messageId: string) => void;
  onBlockUser?: (userId: string, handle: string) => void;
  onReportMessage?: (userId: string | undefined, senderHandle: string) => void;
}) {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const visibleMessages = messages.filter(
    (m) => !m.userId || !blockedUserIds || !blockedUserIds.has(m.userId)
  );

  useEffect(() => {
    scrollContainerToBottom(listRef.current);
  }, [visibleMessages.length]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <div className="flex flex-col h-56 bg-yuzey border border-cizgi rounded-xl overflow-hidden">
      {isSpectatorIsolated && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-safran/10 border-b border-cizgi text-[11px] text-metin-soluk">
          <Eye className="w-3.5 h-3.5 text-safran shrink-0" />
          <span className="leading-snug">
            {uiText(
              'İzleyici kanalı: Aktif oyuncular maç bitene kadar bu mesajları göremez.',
              'Spectator channel: Active players cannot see these messages until the game ends.'
            )}
          </span>
        </div>
      )}
      <div ref={listRef} className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
        {visibleMessages.length === 0 && (
          <p className="text-metin-soluk text-center py-8">{uiText("Henüz mesaj yok.", "No messages yet.")}</p>
        )}
        {visibleMessages.map((m) => {
          const isOtherUser = Boolean(m.userId && (!myUserId || m.userId !== myUserId));
          return (
            <div key={m.id} className="leading-relaxed flex items-start justify-between gap-2 group">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 align-middle">
                  <TitleBadge title={m.title} size="xs" />
                  <span className="font-semibold text-ana">{m.sender}</span>
                </span>
                {m.isGuest && !m.sender.includes(uiText("(Misafir)", "(Guest)")) && (
                  <span className="ml-1 text-[10px] text-metin-soluk">{uiText("(misafir)", "(guest)")}</span>
                )}
                {(m.role === 'spectator' || m.channel === 'spectators') && (
                  <span className="ml-1 text-[10px] text-safran">{uiText("(izleyici)", "(spectator)")}</span>
                )}
                <span className="text-metin-soluk">: </span>
                <span className="text-metin break-words">{m.text}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 opacity-65 group-hover:opacity-100">
                {isOtherUser && onReportMessage && (
                  <button
                    type="button"
                    onClick={() => onReportMessage(m.userId, m.sender)}
                    className="p-0.5 text-metin-soluk hover:text-ana"
                    title={uiText("Kullanıcıyı şikayet et", "Report user")}
                  >
                    <Flag className="w-3 h-3" />
                  </button>
                )}
                {isOtherUser && m.userId && onBlockUser && (
                  <button
                    type="button"
                    onClick={() => onBlockUser(m.userId!, m.sender)}
                    className="p-0.5 text-metin-soluk hover:text-tehlike"
                    title={uiText("Kullanıcıyı engelle", "Block user")}
                  >
                    <Ban className="w-3 h-3" />
                  </button>
                )}
                {isAdmin && onDeleteMessage && (
                  <button
                    type="button"
                    onClick={() => onDeleteMessage(m.id)}
                    className="p-0.5 text-metin-soluk hover:text-tehlike"
                    title={uiText("Mesajı sil (Admin)", "Delete message (admin)")}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={submit} className="flex border-t border-cizgi bg-zemin/70">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={uiText("Mesaj yaz...", "Write a message…")}
          maxLength={240}
          className="flex-1 bg-transparent px-3 py-2.5 text-xs text-metin placeholder:text-metin-soluk focus:outline-none"
        />
        <button
          className="px-3.5 text-xs font-medium bg-yuzey-2 border-l border-cizgi hover:bg-ana/15 text-metin flex items-center gap-1 transition-colors"
          aria-label={uiText("Gönder", "Send")}
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
