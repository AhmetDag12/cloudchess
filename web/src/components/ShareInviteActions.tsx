import { roomInviteUrl } from '../utils/roomInvite';
import { uiText, isEnglish } from '../i18n/language.ts';
import { useState } from 'react';
import { Check, Copy, MessageCircle, Share2 } from 'lucide-react';
import type { TimeControl } from '../../../shared/protocol';
import { copyToClipboard, formatTimeControl } from '../utils/chessHelpers';

interface ShareInviteActionsProps {
  roomCode: string;
  timeControl?: TimeControl;
  compact?: boolean;
  onNotice?: (msg: string) => void;
}

export function ShareInviteActions({
  roomCode,
  timeControl,
  compact = false,
  onNotice,
}: ShareInviteActionsProps) {
  const [copied, setCopied] = useState(false);

  const inviteUrl = roomInviteUrl(roomCode);
  const tcLabel = timeControl
    ? ` (${formatTimeControl(timeControl.initialMs, timeControl.incrementMs)})`
    : '';
  const shareText = (isEnglish() ? `Join me for a game on CloudChess!${tcLabel} Room code ${roomCode} Join here ${inviteUrl}` : `CloudChess'te seni satranç maçına davet ediyorum!${tcLabel}\nOda Kodu: ${roomCode}\nHemen katıl: ${inviteUrl}`);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    const ok = await copyToClipboard(inviteUrl);
    if (!ok) {
      window.prompt(uiText('Davet bağlantısını kopyala', 'Copy the invite link'), inviteUrl);
    } else {
      setCopied(true);
      onNotice?.(uiText("Davet linki kopyalandı", "Invite link copied"));
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) {
      await handleCopy();
      return;
    }
    try {
      await navigator.share({
        title: (isEnglish() ? `CloudChess invitation (${roomCode})` : `CloudChess — Maç Daveti (${roomCode})`),
        text: (isEnglish() ? `Join me for a game on CloudChess!${tcLabel} Room ${roomCode}` : `CloudChess'te seni satranç maçına davet ediyorum!${tcLabel} Oda: ${roomCode}`),
        url: inviteUrl,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      await handleCopy();
    }
  };

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        <button
          id="btn-copy-invite"
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-medium text-metin transition-colors"
          title={uiText("Davet linkini tek tıkla kopyala", "Copy invite link")}
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-ana" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-ana" />
          )}
          <span>{copied ? uiText("Kopyalandı", "Copied") : uiText("Davet", "Invite")}</span>
        </button>

        <a
          id="btn-whatsapp-invite"
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-ana/20 hover:bg-ana/30 border border-ana/40 text-ana font-medium transition-colors"
          title={uiText("WhatsApp ile maça davet et", "Invite via WhatsApp")}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    );
  }

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-metin">{uiText("Arkadaşını Maça Davet Et", "Challenge a friend")}</div>
          <div className="text-[11px] text-metin-soluk">
            {uiText("Şifresiz tek tıkla katılma bağlantısı", "Join in one click without a password")}{tcLabel}
          </div>
        </div>
        <span className="font-mono text-sm font-bold tracking-widest px-2.5 py-1 rounded-lg bg-zemin border border-cizgi text-ana">
          {roomCode}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-safran hover:opacity-95 text-safran-ustu font-semibold transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? uiText("Kopyalandı", "Copied") : uiText("Linki Kopyala", "Copy link")}
        </button>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
        </a>

        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" /> {uiText("Paylaş", "Share")}
          </button>
        )}
      </div>
    </div>
  );
}
