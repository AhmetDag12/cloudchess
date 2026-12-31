import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Eye, Play, Plus, RefreshCw, Swords, Users, X, XCircle } from 'lucide-react';
import type { ClubSummary, Color, SimulDetail, SimulSummary, TimeControl, UserProfile } from '../../../../shared/protocol';
import type { CreateSimulPayload } from '../../utils/hubApi';
import { uiText } from '../../i18n/language.ts';
import { copyToClipboard } from '../../utils/chessHelpers';
import { formatTimeControl } from '../../utils/timeControl';
import { TitleBadge } from '../TitleBadge';

function formatBoardClock(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

interface SimulPanelProps {
  profile: UserProfile | null;
  simuls: SimulSummary[];
  clubs?: ClubSummary[];
  initialSimulId?: string;
  fetchSimuls: () => Promise<{ ok: boolean; simuls?: SimulSummary[]; error?: string }>;
  fetchSimulDetail: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onCreateSimul: (opts: CreateSimulPayload) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onJoinSimul: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onLeaveSimul: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onStartSimul: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onCancelSimul: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onEnterRoom: (roomCode: string, spectate: boolean) => void;
  onOpenAccount: () => void;
}

const SIMUL_TEMPOS: Array<{ key: string; label: string; tc: TimeControl }> = [
  { key: '3+2', label: '3+2', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { key: '5+5', label: '5+5', tc: { initialMs: 300_000, incrementMs: 5_000 } },
  { key: '10+5', label: '10+5', tc: { initialMs: 600_000, incrementMs: 5_000 } },
  { key: '15+10', label: '15+10', tc: { initialMs: 900_000, incrementMs: 10_000 } },
];

export function SimulPanel({
  profile,
  simuls,
  clubs = [],
  initialSimulId,
  fetchSimuls,
  fetchSimulDetail,
  onCreateSimul,
  onJoinSimul,
  onLeaveSimul,
  onStartSimul,
  onCancelSimul,
  onEnterRoom,
  onOpenAccount,
}: SimulPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialSimulId ?? null);
  const [detail, setDetail] = useState<SimulDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [tempoKey, setTempoKey] = useState('5+5');
  const [hostExtraMinutes, setHostExtraMinutes] = useState(10);
  const [hostColor, setHostColor] = useState<Color>('w');
  const [maxBoards, setMaxBoards] = useState(8);
  const [clubId, setClubId] = useState('');

  useEffect(() => {
    if (initialSimulId) setSelectedId(initialSimulId);
  }, [initialSimulId]);

  const refreshList = useCallback(async () => {
    setLoading(true);
    setErr(null);
    const res = await fetchSimuls();
    if (!res.ok) setErr(res.error || uiText('Simultaneler yüklenemedi.', 'Could not load simuls.'));
    setLoading(false);
  }, [fetchSimuls]);

  const refreshDetail = useCallback(
    async (id: string) => {
      const res = await fetchSimulDetail(id);
      if (res.ok && res.simul) setDetail(res.simul);
    },
    [fetchSimulDetail]
  );

  useEffect(() => {
    void refreshList();
  }, [refreshList]);

  const isDetailDone = detail?.status === 'finished' || detail?.status === 'cancelled';

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setConfirmCancel(false);
      return;
    }
    setConfirmCancel(false);
    void refreshDetail(selectedId);
    if (isDetailDone) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void refreshDetail(selectedId);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [selectedId, isDetailDone, refreshDetail]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const tc = SIMUL_TEMPOS.find((t) => t.key === tempoKey)?.tc ?? SIMUL_TEMPOS[1].tc;
    const res = await onCreateSimul({
      name,
      description: desc.trim() || undefined,
      timeControl: tc,
      hostExtraMinutes,
      hostColor,
      maxBoards,
      clubId: clubId || undefined,
    });
    setBusy(false);
    if (!res.ok || !res.simul) {
      setErr(res.error || uiText('Simultane oluşturulamadı.', 'Could not create simul.'));
      return;
    }
    setCreateOpen(false);
    setName('');
    setDesc('');
    setClubId('');
    setSelectedId(res.simul.id);
    setDetail(res.simul);
  };

  const runAction = async (
    fn: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>,
    after?: (simul: SimulDetail) => void
  ) => {
    if (!detail) return;
    setBusy(true);
    setErr(null);
    const res = await fn(detail.id);
    setBusy(false);
    if (!res.ok) {
      setErr(res.error || uiText('İşlem başarısız.', 'Action failed.'));
      return;
    }
    if (res.simul) {
      setDetail(res.simul);
      after?.(res.simul);
    }
  };

  const copyShareUrl = async () => {
    if (!detail) return;
    const url = `${window.location.origin}/tournaments?simul=${encodeURIComponent(detail.id)}`;
    if (!(await copyToClipboard(url))) {
      window.prompt(uiText('Simultane bağlantısını kopyala', 'Copy the simul link'), url);
      return;
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const statusBadge = (s: SimulSummary['status']) => {
    if (s === 'running') return { cls: 'bg-ana/15 text-ana border-ana/40', label: uiText('Canlı', 'Live') };
    if (s === 'upcoming') return { cls: 'bg-safran/15 text-safran border-safran/40', label: uiText('Kayıt Açık', 'Open') };
    if (s === 'finished') return { cls: 'bg-yuzey-2 text-metin-soluk border-cizgi', label: uiText('Bitti', 'Finished') };
    return { cls: 'bg-tehlike/15 text-tehlike border-tehlike/40', label: uiText('İptal', 'Cancelled') };
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs text-metin-soluk">
          {uiText(
            'Tek bir eğitmen veya usta aynı anda birden fazla oyuncuya karşı oynar. Ev sahibi ekstra süre alabilir.',
            'One host plays multiple challengers simultaneously with optional extra clock time.'
          )}
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void refreshList()}
            className="p-2 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin"
            aria-label={uiText('Yenile', 'Refresh')}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
            className="btn-tok btn-tok-ana text-xs py-2 px-3 inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            {uiText('Simultane Aç', 'Host simul')}
          </button>
        </div>
      </div>

      {err && (
        <div role="alert" className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
          {err}
        </div>
      )}

      {selectedId && detail ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="text-xs font-semibold text-ana hover:underline"
          >
            ← {uiText('Tüm simultanelere dön', 'Back to simuls')}
          </button>

          <div className="kart p-4 space-y-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="baslik-bolum">{detail.name}</h2>
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusBadge(detail.status).cls}`}>
                    {statusBadge(detail.status).label}
                  </span>
                </div>
                <div className="text-xs text-metin-soluk flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <TitleBadge title={detail.hostTitle} size="xs" />
                    <strong className="text-metin">{detail.hostHandle}</strong> ({detail.hostRating})
                  </span>
                  <span>· {formatTimeControl(detail.timeControl.initialMs, detail.timeControl.incrementMs)}</span>
                  <span>· +{detail.hostExtraMinutes} {uiText('dk ev sahibi', 'min host')}</span>
                  <span>· {detail.hostColor === 'w' ? uiText('Ev sahibi Beyaz', 'Host White') : uiText('Ev sahibi Siyah', 'Host Black')}</span>
                </div>
                {detail.description && <p className="text-xs text-metin-soluk">{detail.description}</p>}
              </div>

              <div className="px-3 py-2 rounded-xl bg-zemin border border-cizgi text-center font-mono tabular shrink-0">
                <div className="text-[10px] text-metin-soluk">{uiText('Skor', 'Score')}</div>
                <div className="text-lg font-extrabold text-ana">
                  {detail.hostScore} – {detail.challengerScore}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              {detail.status === 'upcoming' && !detail.isHost && !detail.isJoined && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (profile ? void runAction(onJoinSimul) : onOpenAccount())}
                  className="btn-tok btn-tok-ana text-xs py-2 px-4 inline-flex items-center gap-1.5"
                >
                  <Swords className="w-3.5 h-3.5" />
                  {uiText('Katıl', 'Join Simul')}
                </button>
              )}
              {detail.status === 'upcoming' && detail.isJoined && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runAction(onLeaveSimul)}
                  className="px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-xs font-semibold text-metin"
                >
                  {uiText('Ayrıl', 'Leave')}
                </button>
              )}
              {detail.status === 'upcoming' && (detail.isHost || profile?.role === 'admin') && (
                <button
                  type="button"
                  disabled={busy || detail.boards.length === 0}
                  onClick={() =>
                    void runAction(onStartSimul, (started) => {
                      if (started.isHost) {
                        const firstBoard = started.boards.find((b) => b.roomCode);
                        if (firstBoard?.roomCode) {
                          onEnterRoom(firstBoard.roomCode, false);
                        }
                      }
                    })
                  }
                  className="btn-tok btn-tok-ana text-xs py-2 px-4 inline-flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Play className="w-3.5 h-3.5" />
                  {uiText('Simultaneyi Başlat', 'Start Simul')}
                </button>
              )}
              <button
                type="button"
                onClick={() => void copyShareUrl()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin-soluk hover:text-metin transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-ana" /> {uiText('Kopyalandı', 'Copied')}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> {uiText('Davet Linki', 'Share link')}
                  </>
                )}
              </button>
              {(detail.status === 'upcoming' || detail.status === 'running') &&
                (detail.isHost || profile?.role === 'admin') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (!confirmCancel) {
                        setConfirmCancel(true);
                        return;
                      }
                      setConfirmCancel(false);
                      void runAction(onCancelSimul);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                      confirmCancel
                        ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                        : 'bg-tehlike/15 border-tehlike/40 text-tehlike'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {confirmCancel
                      ? uiText('İptali Onayla', 'Confirm End / Cancel')
                      : uiText('Bitir / İptal', 'End / Cancel')}
                  </button>
                )}
            </div>
          </div>

          <div className="kart overflow-hidden">
            <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi text-xs font-bold flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-ana" />
                {uiText(`Masalar (${detail.boardCount}/${detail.maxBoards})`, `Boards (${detail.boardCount}/${detail.maxBoards})`)}
              </span>
            </div>
            {detail.boards.length === 0 ? (
              <div className="p-6 text-center text-xs text-metin-soluk">
                {uiText('Henüz rakip katılmadı.', 'No challengers have joined yet.')}
              </div>
            ) : (
              <div className="divide-y divide-cizgi/60">
                {detail.boards.map((b, idx) => {
                  const isPlayer = Boolean(profile && (profile.userId === detail.hostUserId || profile.userId === b.challengerUserId));
                  const hostSide = b.hostColor;
                  const oppSide = hostSide === 'w' ? 'b' : 'w';
                  const isHostTurn = b.live?.status === 'playing' && b.live.turn === hostSide;
                  return (
                    <div key={b.id} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-metin-soluk w-5">#{idx + 1}</span>
                          <TitleBadge title={b.challengerTitle} size="xs" />
                          <span className="font-semibold text-metin truncate">{b.challengerHandle}</span>
                          <span className="font-mono text-[11px] text-metin-soluk">({b.challengerRating})</span>
                        </div>
                        {b.live?.status === 'playing' && (
                          <div className="pl-7 flex items-center gap-2 font-mono text-[10px] tabular">
                            <span
                              className={`px-1.5 py-0.5 rounded font-semibold ${
                                isHostTurn
                                  ? 'bg-safran/15 text-safran'
                                  : 'bg-yuzey-2 text-metin-soluk'
                              }`}
                            >
                              {isHostTurn
                                ? uiText('Sıra ev sahibinde', 'Host to move')
                                : uiText('Sıra rakipte', 'Challenger to move')}
                            </span>
                            <span className="text-metin-soluk">
                              {formatBoardClock(b.live.clocks[hostSide])} / {formatBoardClock(b.live.clocks[oppSide])}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {b.result && (
                          <span className="font-mono font-bold px-2 py-0.5 rounded bg-zemin border border-cizgi text-metin">
                            {b.result}
                          </span>
                        )}
                        {b.roomCode && (
                          <button
                            type="button"
                            onClick={() => onEnterRoom(b.roomCode!, !isPlayer)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana/15 border border-ana/40 text-ana font-semibold text-[11px] hover:bg-ana/25"
                          >
                            {isPlayer ? <Swords className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            {isPlayer ? uiText('Masaya Geç', 'Open Board') : uiText('İzle', 'Watch')}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : simuls.length === 0 ? (
        <div className="kart p-8 text-center text-xs text-metin-soluk space-y-3">
          <Swords className="empty-scene" aria-hidden="true" />
          <div className="font-semibold text-metin">
            {uiText('Aktif simultane gösteri yok', 'No active simultaneous exhibitions')}
          </div>
          <p>
            {uiText(
              'İlk simultaneyi açarak kulüp üyeleri veya arkadaşlarınla aynı anda maç yapabilirsin.',
              'Host the first simul to play multiple friends or club members at once.'
            )}
          </p>
          <button
            type="button"
            onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
            className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4"
          >
            <Plus className="w-3.5 h-3.5" />
            {uiText('Simultane Aç', 'Host simul')}
          </button>
          {!profile && (
            <p className="guest-gate">
              {uiText('Simultane açmak için giriş gerekir.', 'Sign in to host a simul.')}
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {simuls.map((s) => {
            const st = statusBadge(s.status);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedId(s.id)}
                className="kart p-3.5 text-left space-y-2 hover:border-ana/60 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-sm text-metin truncate">{s.name}</div>
                  <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${st.cls}`}>
                    {st.label}
                  </span>
                </div>
                <div className="text-[11px] text-metin-soluk flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="inline-flex items-center gap-1">
                    <TitleBadge title={s.hostTitle} size="xs" />
                    <span className="text-metin font-medium">{s.hostHandle}</span>
                  </span>
                  <span className="font-mono">{formatTimeControl(s.timeControl.initialMs, s.timeControl.incrementMs)}</span>
                  <span className="font-mono">+{s.hostExtraMinutes}m</span>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-metin-soluk">
                  <span>{s.boardCount}/{s.maxBoards} {uiText('masa', 'boards')}</span>
                  <span className="font-bold text-ana">{s.hostScore} – {s.challengerScore}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={uiText('Yeni Simultane Oluştur', 'Host New Simul')}
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 bg-ortu backdrop-blur-[2px] flex items-center justify-center p-3"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreate}
            className="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl p-4 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="baslik-bolum">
                {uiText('Simultane gösteri oluştur', 'Host simul')}
              </h2>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label={uiText('Kapat', 'Close')} className="p-1 text-metin-soluk hover:text-metin">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">{uiText('Başlık *', 'Title *')}</label>
              <input
                required
                minLength={3}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={uiText('Örn: Kulüp Simultane Gecesi', 'e.g. Club Simul Night')}
                className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">{uiText('Açıklama', 'Description')}</label>
              <input
                maxLength={200}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText('Tempo', 'Time control')}</label>
                <select value={tempoKey} onChange={(e) => setTempoKey(e.target.value)} className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin">
                  {SIMUL_TEMPOS.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText('Ev sahibi ek süre (dk)', 'Host extra time (min)')}</label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={hostExtraMinutes}
                  onChange={(e) => setHostExtraMinutes(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
                  className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs font-mono text-metin"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText('Ev sahibi rengi', 'Host color')}</label>
                <select value={hostColor} onChange={(e) => setHostColor(e.target.value === 'b' ? 'b' : 'w')} className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin">
                  <option value="w">{uiText('Beyaz', 'White')}</option>
                  <option value="b">{uiText('Siyah', 'Black')}</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText('Maks. masa', 'Max boards')}</label>
                <select value={maxBoards} onChange={(e) => setMaxBoards(Number(e.target.value))} className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin">
                  {[2, 4, 6, 8, 12, 16].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
            {clubs.some((c) => c.isMember) && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">
                  {uiText('Kulüp (isteğe bağlı)', 'Club (optional)')}
                </label>
                <select
                  value={clubId}
                  onChange={(e) => setClubId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin"
                >
                  <option value="">{uiText('Herkese açık simultane', 'Public simul')}</option>
                  {clubs
                    .filter((c) => c.isMember)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        [{c.tag}] {c.name}
                      </option>
                    ))}
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-xs font-semibold text-metin">
                {uiText('Vazgeç', 'Cancel')}
              </button>
              <button type="submit" disabled={busy} className="btn-tok btn-tok-ana text-xs py-2 px-4 disabled:opacity-50">
                {uiText('Oluştur', 'Create')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
