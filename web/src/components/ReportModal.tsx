import { uiText } from '../i18n/language.ts';
import { useState } from 'react';
import { Flag, ShieldAlert, X } from 'lucide-react';
import type { ReportCategory } from '../../../shared/protocol';

interface ReportModalProps {
  open: boolean;
  targetName: string;
  targetUserId?: string;
  targetHandle?: string;
  roomCode?: string;
  gameId?: string;
  pgn?: string;
  onClose: () => void;
  onSubmit: (payload: {
    targetUserId?: string;
    targetHandle?: string;
    category: ReportCategory;
    reason: string;
    roomCode?: string;
    gameId?: string;
    pgn?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const CATEGORIES: Array<{ id: ReportCategory; label: string; desc: string }> = [
  { id: 'cheating', get label() { return uiText("Hile / Motor Kullanımı", "Cheating or engine use"); }, get desc() { return uiText("Şüpheli motor benzeri hamleler", "Suspected engine assistance"); } },
  { id: 'abuse', get label() { return uiText("Küfür / Hakaret", "Abuse or harassment"); }, get desc() { return uiText("Sohbette uygunsuz dil veya taciz", "Offensive language or harassment in chat"); } },
  { id: 'stalling', get label() { return uiText("Kasıtlı Süre Uzatma", "Stalling"); }, get desc() { return uiText("Kayıp konumda bilerek bekletme", "Deliberately running down the clock in a lost position"); } },
  { id: 'other', get label() { return uiText("Diğer", "Other"); }, get desc() { return uiText("Yukarıdakiler dışındaki durumlar", "Other issues"); } },
];

export function ReportModal({
  open,
  targetName,
  targetUserId,
  targetHandle,
  roomCode,
  gameId,
  pgn,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const [category, setCategory] = useState<ReportCategory>('abuse');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 4) {
      setFeedback({ ok: false, text: uiText("Lütfen en az birkaç kelimelik açıklama yazın.", "Please describe the issue in a few words.") });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    const res = await onSubmit({
      targetUserId,
      targetHandle: targetHandle || targetName,
      category,
      reason: reason.trim(),
      roomCode,
      gameId,
      pgn,
    });
    setSubmitting(false);
    if (res.ok) {
      setFeedback({
        ok: true,
        text: uiText("Şikayetin GM moderasyon ekibine iletildi. Teşekkürler.", "Report sent to the moderation team. Thank you."),
      });
      setReason('');
      window.setTimeout(() => {
        setFeedback(null);
        onClose();
      }, 1300);
    } else {
      setFeedback({ ok: false, text: res.error || uiText("Şikayet gönderilemedi.", "Could not send report.") });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={uiText("Oyuncuyu Şikayet Et", "Report player")}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi">
          <div className="flex items-center gap-2 text-sm font-semibold text-metin">
            <ShieldAlert className="w-4 h-4 text-tehlike" />
            {uiText("Oyuncuyu Şikayet Et", "Report player")}
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
          <div className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between">
            <span className="text-metin-soluk">{uiText("Bildirilen oyuncu:", "Reported player")}</span>
            <span className="font-mono font-bold text-ana">
              {targetHandle || targetName}
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-metin-soluk">{uiText("Şikayet Türü", "Reason")}</label>
            <div className="grid grid-cols-2 gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`p-2 rounded-xl border text-left transition-colors ${
                    category === c.id
                      ? 'bg-yuzey-2 border-safran text-metin font-semibold'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                >
                  <div className="font-semibold text-[11px]">{c.label}</div>
                  <div className="text-[10px] text-metin-soluk mt-0.5 leading-tight">{c.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-reason" className="text-[11px] font-medium text-metin-soluk">
              {uiText("Açıklama", "Description")} {roomCode ? `(Oda ${roomCode} PGN ve sohbeti otomatik eklenir)` : ''}
            </label>
            <textarea
              id="report-reason"
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={uiText("Yaşanan durumu kısaca özetle...", "Briefly describe what happened…")}
              className="w-full p-2.5 rounded-xl bg-zemin border border-cizgi text-metin focus:outline-none focus:border-safran"
            />
          </div>

          {feedback && (
            <div
              className={`p-2.5 rounded-xl border text-center ${
                feedback.ok
                  ? 'bg-ana/15 border-ana/40 text-ana'
                  : 'bg-tehlike/15 border-tehlike/40 text-tehlike'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin font-medium"
            >
              {uiText("Vazgeç", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-tehlike hover:bg-tehlike-hover disabled:opacity-50 text-tehlike-ustu font-semibold"
            >
              <Flag className="w-3.5 h-3.5" />
              {submitting ? uiText("Gönderiliyor...", "Sending…") : uiText("Şikayeti Gönder", "Send report")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
