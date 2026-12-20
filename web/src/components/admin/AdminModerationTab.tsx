import {
  AlertTriangle,
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  Eye,
  MessageSquareOff,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  FairPlayFlag,
  FairPlayStatus,
  ModerationReport,
  ReportStatus,
} from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';
import { REPORT_CATEGORY_LABELS, type AdminTab } from './types';

interface AdminReportsTabProps {
  reports: ModerationReport[];
  loading: boolean;
  reportFilter: ReportStatus | 'all';
  notes: Record<string, string>;
  confirmKey: string | null;
  setReportFilter: (f: ReportStatus | 'all') => void;
  setNotes: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  setTab: (tab: AdminTab) => void;
  setPenalty: (p: {
    id: string;
    name?: string;
    action: 'mute' | 'ban';
    reason?: string;
  }) => void;
  onBulkReports: (status: ReportStatus) => void | Promise<void>;
  onReportStatus: (id: string, status: ReportStatus) => void | Promise<void>;
  onDeleteReport: (id: string) => void | Promise<void>;
  onConfirmStep: (key: string, action: () => void | Promise<void>) => void;
  onOpenUserDetail: (userId: string) => void | Promise<void>;
  onInspectPgn: (pgn: string, title?: string) => void;
  onSpectateRoom: (roomCode: string) => void;
  onClose: () => void;
}

export function AdminReportsTab({
  reports,
  loading,
  reportFilter,
  notes,
  confirmKey,
  setReportFilter,
  setNotes,
  setTab,
  setPenalty,
  onBulkReports,
  onReportStatus,
  onDeleteReport,
  onConfirmStep,
  onOpenUserDetail,
  onInspectPgn,
  onSpectateRoom,
  onClose,
}: AdminReportsTabProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['open', 'resolved', 'dismissed', 'all'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setReportFilter(f)}
              className={`px-3 py-1.5 rounded-lg font-medium border ${
                reportFilter === f
                  ? 'bg-yuzey-2 border-ana/50 text-metin'
                  : 'border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {f === 'open'
                ? uiText('Açık', 'Open')
                : f === 'resolved'
                  ? uiText('Çözülen', 'Resolved')
                  : f === 'dismissed'
                    ? uiText('Kapatılan', 'Closed')
                    : uiText('Tümü', 'All')}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => void onBulkReports('resolved')}
            className="px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana font-semibold"
          >
            {uiText('Tüm Açıkları Çöz', 'Resolve all open reports')}
          </button>
          <button
            type="button"
            onClick={() => void onBulkReports('dismissed')}
            className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin font-semibold"
          >
            {uiText('Tüm Açıkları Kapat', 'Close all open reports')}
          </button>
        </div>
      </div>

      {reports.length === 0 && !loading && (
        <p className="text-center text-xs text-metin-soluk py-8">
          {uiText('Bu filtrede şikayet kaydı bulunmuyor.', 'No reports match this filter.')}
        </p>
      )}

      {reports.map((rep) => (
        <div
          key={rep.id}
          className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded-md bg-tehlike/15 text-tehlike font-semibold">
                {REPORT_CATEGORY_LABELS[rep.category]}
              </span>
              <span className="font-mono font-bold text-metin">
                {uiText('Hedef:', 'Target')} {rep.targetHandle || rep.targetUserId || '—'}
              </span>
              <span className="text-metin-soluk">
                {uiText('Bildiren:', 'Reporter')} <b className="text-metin">{rep.reporterHandle}</b>
              </span>
            </div>
            <span className="text-[10px] font-mono text-metin-soluk">
              {new Date(rep.createdAt).toLocaleString(uiText('tr-TR', 'en-US'))} • {rep.status}
            </span>
          </div>

          {rep.chatSnippet && rep.chatSnippet.length > 0 && (
            <details className="text-xs space-y-1 text-metin-soluk">
              <summary className="text-ana cursor-pointer">
                {uiText('Sohbet kaydı (', 'Chat log (')}
                {rep.chatSnippet.length})
              </summary>
              {rep.chatSnippet.map((msg) => (
                <p key={msg.id} className="break-words">
                  <b>{msg.sender}</b> · {msg.text}
                </p>
              ))}
            </details>
          )}
          {rep.status === 'open' ? (
            <input
              className="w-full p-2 rounded-lg bg-yuzey border border-cizgi text-xs"
              maxLength={300}
              placeholder={uiText('İnceleme notu (isteğe bağlı)', 'Review note (optional)')}
              value={notes[rep.id] ?? rep.resolutionNote ?? ''}
              onChange={(e) => setNotes({ ...notes, [rep.id]: e.target.value })}
            />
          ) : (
            <div className="flex flex-wrap gap-2 items-center text-xs">
              <span className="break-words">
                {rep.resolvedBy} · {rep.resolutionNote || uiText('Not yok', 'No notes')}
              </span>
              <button
                className="p-2 text-ana"
                onClick={() => void onReportStatus(rep.id, 'open')}
              >
                {uiText('Yeniden aç', 'Reopen')}
              </button>
            </div>
          )}
          {rep.reason && (
            <p className="text-xs text-metin bg-yuzey rounded-lg px-2.5 py-2 border border-cizgi">
              {rep.reason}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {rep.targetUserId && (
              <button
                className="text-ana p-2"
                onClick={() => {
                  setTab('users');
                  void onOpenUserDetail(rep.targetUserId!);
                }}
              >
                {uiText('Oyuncuyu incele', 'Review player')}
              </button>
            )}
            {rep.pgn && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInspectPgn(
                    rep.pgn!,
                    isEnglish()
                      ? `Report ${rep.targetHandle || rep.id}`
                      : `Şikayet: ${rep.targetHandle || rep.id}`
                  );
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 border border-ana/40 text-ana font-semibold"
              >
                <BarChart3 className="w-3.5 h-3.5" />{' '}
                {uiText('Stockfish İncele', 'Review in Stockfish')}
              </button>
            )}

            {rep.roomCode && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSpectateRoom(rep.roomCode!);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50"
              >
                <Eye className="w-3.5 h-3.5 text-ana" /> {uiText('Odayı İzle (', 'Watch room (')}
                {rep.roomCode})
              </button>
            )}

            {rep.targetUserId && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setPenalty({
                      id: rep.targetUserId!,
                      name: rep.targetHandle,
                      action: 'mute',
                      reason: rep.reason,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                >
                  <MessageSquareOff className="w-3.5 h-3.5" /> {uiText('Sustur', 'Mute')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPenalty({
                      id: rep.targetUserId!,
                      name: rep.targetHandle,
                      action: 'ban',
                      reason: rep.reason,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                >
                  <Ban className="w-3.5 h-3.5" /> {uiText('Yasakla', 'Ban')}
                </button>
              </>
            )}

            {rep.status === 'open' && (
              <>
                <button
                  type="button"
                  onClick={() => void onReportStatus(rep.id, 'resolved')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold ml-auto"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {uiText('Çözüldü', 'Resolved')}
                </button>
                <button
                  type="button"
                  onClick={() => void onReportStatus(rep.id, 'dismissed')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 text-metin-soluk hover:text-metin"
                >
                  <XCircle className="w-3.5 h-3.5" /> {uiText('Kapat', 'Close')}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onConfirmStep(`del-rep-${rep.id}`, () => onDeleteReport(rep.id))}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold ${
                confirmKey === `del-rep-${rep.id}`
                  ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                  : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-tehlike'
              }`}
            >
              <Trash2 className="w-3 h-3" />
              {confirmKey === `del-rep-${rep.id}`
                ? uiText('Silmeyi Onayla', 'Confirm deletion')
                : uiText('Sil', 'Delete')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

interface AdminFairPlayTabProps {
  fairPlayFlags: FairPlayFlag[];
  loading: boolean;
  fairPlayFilter: FairPlayStatus | 'all';
  setFairPlayFilter: (f: FairPlayStatus | 'all') => void;
  setFairPlayFlags: React.Dispatch<React.SetStateAction<FairPlayFlag[]>>;
  setTab: (tab: AdminTab) => void;
  onOpenUserDetail: (userId: string) => void | Promise<void>;
  onInspectPgn: (pgn: string, title?: string) => void;
  onUpdateFairPlayFlag?: (
    flagId: string,
    status: FairPlayStatus
  ) => Promise<{ ok: boolean; flag?: FairPlayFlag; error?: string }>;
  onClearFeedback: () => void;
  onActionMsg: (msg: string) => void;
  onErrorMsg: (msg: string) => void;
  onClose: () => void;
}

export function AdminFairPlayTab({
  fairPlayFlags,
  loading,
  fairPlayFilter,
  setFairPlayFilter,
  setFairPlayFlags,
  setTab,
  onOpenUserDetail,
  onInspectPgn,
  onUpdateFairPlayFlag,
  onClearFeedback,
  onActionMsg,
  onErrorMsg,
  onClose,
}: AdminFairPlayTabProps) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-safran/10 border border-safran/35 p-3 text-xs text-metin flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-safran shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-safran">
            {uiText('Pasif İnceleme Sırası', 'Review queue')}
          </div>
          <div className="text-[11px] text-metin-soluk mt-0.5">
            {uiText(
              'Otomatik yasaklama yapılmaz — yalnızca yönetici incelemesi içindir. Yüksek motor doğruluğu ve olağandışı sabit hamle süresi sinyalleri burada listelenir.',
              'These signals flag high engine accuracy and unusually consistent move times for manual review. No automatic bans.'
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {(['pending', 'reviewed', 'cleared', 'all'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFairPlayFilter(f)}
            className={`px-3 py-1.5 rounded-lg font-medium border ${
              fairPlayFilter === f
                ? 'bg-yuzey-2 border-ana/50 text-metin'
                : 'border-cizgi text-metin-soluk hover:text-metin'
            }`}
          >
            {f === 'pending'
              ? uiText('Bekleyen', 'Pending')
              : f === 'reviewed'
                ? uiText('İncelendi', 'Reviewed')
                : f === 'cleared'
                  ? uiText('Temiz', 'Cleared')
                  : uiText('Tümü', 'All')}
          </button>
        ))}
      </div>

      {fairPlayFlags.length === 0 && !loading && (
        <p className="text-center text-xs text-metin-soluk py-8">
          {uiText(
            'Bu filtrede Fair Play inceleme kaydı bulunmuyor.',
            'No fair play records match this filter.'
          )}
        </p>
      )}

      {fairPlayFlags.map((flag) => (
        <div
          key={flag.id}
          className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-metin">{flag.targetHandle}</span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                  flag.score >= 80 ? 'bg-tehlike/20 text-tehlike' : 'bg-safran/20 text-safran'
                }`}
              >
                {uiText('Skor', 'Score')} {flag.score}/100
              </span>
              <span className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi font-mono text-[10px] text-metin-soluk">
                {uiText('Oda', 'Room')} {flag.roomCode}
              </span>
              <span className="px-2 py-0.5 rounded bg-yuzey-2 text-[10px] text-metin-soluk">
                {flag.status === 'pending'
                  ? uiText('Bekliyor', 'Waiting')
                  : flag.status === 'reviewed'
                    ? uiText('İncelendi', 'Reviewed')
                    : uiText('Temiz', 'Cleared')}
              </span>
            </div>
            <span className="text-[10px] font-mono text-metin-soluk">
              {new Date(flag.createdAt).toLocaleString(uiText('tr-TR', 'en-US'))}
            </span>
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-mono text-metin-soluk">
            {flag.accuracy !== undefined && (
              <span>
                {uiText('Doğruluk: %', 'Accuracy %')}
                {flag.accuracy.toFixed(1)}
              </span>
            )}
            {flag.timingCv !== undefined && (
              <span>
                {uiText('Süre CV:', 'Time CV')} {flag.timingCv}
              </span>
            )}
            {flag.reviewedBy && (
              <span>
                {uiText('İnceleyen:', 'Reviewer')} {flag.reviewedBy}
              </span>
            )}
          </div>

          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-metin">
            {flag.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              className="text-ana p-2"
              onClick={() => {
                setTab('users');
                void onOpenUserDetail(flag.targetUserId);
              }}
            >
              {uiText('Oyuncuyu incele', 'Review player')}
            </button>
            {flag.pgn && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInspectPgn(flag.pgn, `Fair Play • ${flag.targetHandle}`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
              >
                <BarChart3 className="w-3.5 h-3.5 text-ana" />{' '}
                {uiText('PGN İncele', 'Review PGN')}
              </button>
            )}

            {onUpdateFairPlayFlag && (
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={async () => {
                    onClearFeedback();
                    const res = await onUpdateFairPlayFlag(flag.id, 'reviewed');
                    if (res.ok && res.flag) {
                      setFairPlayFlags((prev) =>
                        prev
                          .map((x) => (x.id === flag.id ? res.flag! : x))
                          .filter((x) => fairPlayFilter === 'all' || x.status === fairPlayFilter)
                      );
                      onActionMsg(
                        isEnglish()
                          ? `Marked ${flag.targetHandle} as reviewed.`
                          : `${flag.targetHandle} kaydı incelendi olarak işaretlendi.`
                      );
                    } else {
                      onErrorMsg(res.error || uiText('Güncellenemedi.', 'Update failed.'));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                >
                  <Check className="w-3.5 h-3.5" /> {uiText('İncelendi', 'Reviewed')}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    onClearFeedback();
                    const res = await onUpdateFairPlayFlag(flag.id, 'cleared');
                    if (res.ok && res.flag) {
                      setFairPlayFlags((prev) =>
                        prev
                          .map((x) => (x.id === flag.id ? res.flag! : x))
                          .filter((x) => fairPlayFilter === 'all' || x.status === fairPlayFilter)
                      );
                      onActionMsg(
                        isEnglish()
                          ? `Cleared ${flag.targetHandle}.`
                          : `${flag.targetHandle} kaydı temiz olarak işaretlendi.`
                      );
                    } else {
                      onErrorMsg(res.error || uiText('Güncellenemedi.', 'Update failed.'));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {uiText('Temiz', 'Cleared')}
                </button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
