import { uiText } from '../i18n/language.ts';
import { Check, Swords, X } from 'lucide-react';
import type { GameInvite } from '../../../shared/protocol';

interface InviteToastProps {
  invites: GameInvite[];
  onAccept: (invite: GameInvite) => void;
  onDecline: (inviteId: string) => void;
}

function formatTc(initialMs: number, incrementMs: number): string {
  return `${Math.round(initialMs / 60_000)}+${Math.round(incrementMs / 1000)}`;
}

export function InviteToast({ invites, onAccept, onDecline }: InviteToastProps) {
  if (invites.length === 0) return null;

  return (
    <div className="fixed top-3 right-3 z-50 w-[min(360px,calc(100vw-24px))] space-y-2">
      {invites.map((inv) => (
        <div
          key={inv.id}
          className="bg-yuzey border border-safran/50 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-safran/15 text-ana flex items-center justify-center shrink-0">
                <Swords className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-metin truncate">
                  {inv.fromHandle} {uiText("seni maça davet etti!", "challenged you to a game!")}
                </div>
                <div className="text-[11px] text-metin-soluk">
                  {uiText("Süre:", "Time")} <span className="font-mono text-ana">{formatTc(inv.timeControl.initialMs, inv.timeControl.incrementMs)}</span> {uiText("• Oda", "• Room")}{' '}
                  <span className="font-mono">{inv.roomCode}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onAccept(inv)}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-semibold transition-colors"
            >
              <Check className="w-3.5 h-3.5" /> {uiText("Kabul Et", "Accept")}
            </button>
            <button
              onClick={() => onDecline(inv.id)}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium transition-colors"
            >
              <X className="w-3.5 h-3.5" /> {uiText("Reddet", "Decline")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
