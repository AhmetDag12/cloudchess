import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Ban,
  BarChart3,
  CheckCircle2,
  Eye,
  Flag,
  MessageSquareOff,
  RefreshCw,
  Search,
  Shield,
  Users,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ModerationReport,
  PlayerTitle,
  ReportStatus,
  UserProfile,
} from '../../../shared/protocol';
import { TitleBadge } from './TitleBadge';

type AdminUserItem = UserProfile & { online: boolean; activeRoomCode?: string };
type LiveRoomItem = {
  roomCode: string;
  status: 'waiting' | 'playing' | 'finished';
  isPublic: boolean;
  whiteName?: string;
  blackName?: string;
  spectatorCount: number;
  ply: number;
};

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  fetchReports: (status?: ReportStatus | 'all') => Promise<{
    ok: boolean;
    reports?: ModerationReport[];
    error?: string;
  }>;
  updateReport: (
    reportId: string,
    status: ReportStatus,
    note?: string
  ) => Promise<{ ok: boolean; report?: ModerationReport; error?: string }>;
  searchUsers: (query: string) => Promise<{
    ok: boolean;
    users?: AdminUserItem[];
    error?: string;
  }>;
  moderateUser: (opts: {
    targetUserId: string;
    action: 'mute' | 'unmute' | 'ban' | 'unban' | 'set_title';
    durationMinutes?: number;
    reason?: string;
    title?: PlayerTitle | null;
  }) => Promise<{ ok: boolean; profile?: UserProfile; error?: string }>;
  fetchLiveRooms: () => Promise<{
    ok: boolean;
    rooms?: LiveRoomItem[];
    error?: string;
  }>;
  onInspectPgn: (pgn: string, title?: string) => void;
  onSpectateRoom: (roomCode: string) => void;
}

const CAT_LABEL: Record<ModerationReport['category'], string> = {
  cheating: 'Hile Şüphesi',
  abuse: 'Küfür / Hakaret',
  stalling: 'Süre Uzatma',
  other: 'Diğer',
};

const TITLES: Array<PlayerTitle | ''> = ['', 'GM', 'IM', 'FM', 'NM', 'CM', 'WGM'];

export function AdminPanelModal({
  open,
  onClose,
  fetchReports,
  updateReport,
  searchUsers,
  moderateUser,
  fetchLiveRooms,
  onInspectPgn,
  onSpectateRoom,
}: AdminPanelModalProps) {
  const [tab, setTab] = useState<'reports' | 'users' | 'rooms'>('reports');
  const [reportFilter, setReportFilter] = useState<ReportStatus | 'all'>('open');
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [rooms, setRooms] = useState<LiveRoomItem[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const res = await fetchReports(reportFilter);
    setLoading(false);
    if (res.ok && res.reports) setReports(res.reports);
  }, [fetchReports, reportFilter]);

  const loadUsers = useCallback(
    async (q = userQuery) => {
      setLoading(true);
      const res = await searchUsers(q);
      setLoading(false);
      if (res.ok && res.users) setUsers(res.users);
    },
    [searchUsers, userQuery]
  );

  const loadRooms = useCallback(async () => {
    setLoading(true);
    const res = await fetchLiveRooms();
    setLoading(false);
    if (res.ok && res.rooms) setRooms(res.rooms);
  }, [fetchLiveRooms]);

  useEffect(() => {
    if (!open) return;
    if (tab === 'reports') loadReports();
    else if (tab === 'users') loadUsers();
    else loadRooms();
  }, [open, tab, loadReports, loadUsers, loadRooms]);

  if (!open) return null;

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((p) => (p === msg ? null : p)), 2500);
  };

  const handleMod = async (
    targetUserId: string,
    action: 'mute' | 'unmute' | 'ban' | 'unban' | 'set_title',
    extra?: { durationMinutes?: number; reason?: string; title?: PlayerTitle | null }
  ) => {
    const res = await moderateUser({ targetUserId, action, ...extra });
    if (res.ok) {
      flashNotice('Moderasyon işlemi uygulandı.');
      if (tab === 'users') loadUsers();
    } else {
      flashNotice(res.error || 'İşlem başarısız.');
    }
  };

  const handleResolveReport = async (id: string, status: ReportStatus) => {
    const res = await updateReport(id, status);
    if (res.ok) {
      flashNotice(status === 'resolved' ? 'Şikayet çözüldü işaretlendi.' : 'Şikayet kapatıldı.');
      loadReports();
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-ana" />
            <h2 className="text-sm font-bold text-metin">GM Moderasyon & Yönetim Merkezi</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sekmeler */}
        <div className="grid grid-cols-3 gap-1 p-2 border-b border-cizgi bg-zemin/60 text-xs font-semibold">
          <button
            onClick={() => setTab('reports')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'reports'
                ? 'bg-safran text-safran-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Flag className="w-3.5 h-3.5" /> Şikayetler
          </button>
          <button
            onClick={() => setTab('users')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'users'
                ? 'bg-safran text-safran-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Kullanıcılar
          </button>
          <button
            onClick={() => setTab('rooms')}
            className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'rooms'
                ? 'bg-safran text-safran-ustu'
                : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Canlı Odalar
          </button>
        </div>

        {notice && (
          <div className="px-4 py-1.5 bg-ana text-ana-ustu text-xs font-medium text-center">
            {notice}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          {/* 1. ŞİKAYETLER */}
          {tab === 'reports' && (
            <>
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'open', label: 'Açık' },
                      { id: 'resolved', label: 'Çözüldü' },
                      { id: 'all', label: 'Tümü' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setReportFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg border font-medium ${
                        reportFilter === f.id
                          ? 'bg-yuzey-2 border-safran text-metin font-semibold'
                          : 'bg-zemin border-cizgi text-metin-soluk'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={loadReports}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Yenile
                </button>
              </div>

              {loading ? (
                <div className="py-10 text-center text-metin-soluk">Yükleniyor...</div>
              ) : reports.length === 0 ? (
                <div className="py-10 text-center text-metin-soluk">
                  Bu filtrede şikayet kaydı yok.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {reports.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl bg-zemin border border-cizgi space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 text-tehlike border border-rose-500/30 font-semibold text-[11px]">
                            {CAT_LABEL[r.category]}
                          </span>
                          <span className="font-mono font-bold text-metin">
                            {r.targetHandle}
                          </span>
                          <span className="text-metin-soluk">← {r.reporterHandle}</span>
                        </div>
                        <span className="text-[11px] font-mono text-metin-soluk">
                          {new Date(r.createdAt).toLocaleString('tr-TR')}
                        </span>
                      </div>

                      <p className="text-metin leading-relaxed">{r.reason}</p>

                      {r.chatSnippet && r.chatSnippet.length > 0 && (
                        <div className="p-2 rounded-lg bg-yuzey border border-cizgi max-h-24 overflow-y-auto space-y-0.5 text-[11px]">
                          {r.chatSnippet.map((c) => (
                            <div key={c.id}>
                              <span className="text-ana font-semibold">{c.sender}: </span>
                              <span className="text-metin-soluk">{c.text}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {r.pgn && (
                          <button
                            onClick={() => {
                              onInspectPgn(r.pgn!, `Şikayet İnceleme: ${r.targetHandle}`);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana/20 hover:bg-ana/30 text-ana font-medium"
                          >
                            <BarChart3 className="w-3.5 h-3.5" /> Stockfish&apos;te İncele
                          </button>
                        )}
                        {r.roomCode && (
                          <button
                            onClick={() => {
                              onSpectateRoom(r.roomCode!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-metin border border-sky-500/35 font-medium"
                          >
                            <Eye className="w-3.5 h-3.5 text-sky-600" /> Oda {r.roomCode}
                          </button>
                        )}
                        {r.targetUserId && (
                          <>
                            <button
                              onClick={() =>
                                handleMod(r.targetUserId!, 'mute', { durationMinutes: 60 })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-safran/20 hover:bg-safran/30 text-metin border border-safran/45"
                            >
                              <MessageSquareOff className="w-3.5 h-3.5" /> 1s Sustur
                            </button>
                            <button
                              onClick={() =>
                                handleMod(r.targetUserId!, 'ban', {
                                  reason: `${CAT_LABEL[r.category]}: ${r.reason.slice(0, 80)}`,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-tehlike/20 hover:bg-tehlike/35 text-tehlike font-semibold"
                            >
                              <Ban className="w-3.5 h-3.5" /> Banla
                            </button>
                          </>
                        )}
                        {r.status === 'open' && (
                          <div className="ml-auto flex gap-1.5">
                            <button
                              onClick={() => handleResolveReport(r.id, 'resolved')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana text-ana-ustu font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Çözüldü
                            </button>
                            <button
                              onClick={() => handleResolveReport(r.id, 'dismissed')}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Kapat
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* 2. KULLANICILAR */}
          {tab === 'users' && (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadUsers(userQuery);
                }}
                className="flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-metin-soluk absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Kullanıcı adı, #etiket veya ID ara..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-zemin border border-cizgi text-metin focus:outline-none focus:border-safran"
                  />
                </div>
                <button className="px-3.5 py-2 rounded-xl bg-safran text-safran-ustu font-semibold">
                  Ara
                </button>
              </form>

              {loading ? (
                <div className="py-10 text-center text-metin-soluk">Aranıyor...</div>
              ) : (
                <div className="space-y-2">
                  {users.map((u) => {
                    const isMuted = Boolean(u.mutedUntil && u.mutedUntil > Date.now());
                    const isBanned = Boolean(u.banned);
                    return (
                      <div
                        key={u.userId}
                        className="p-3 rounded-xl bg-zemin border border-cizgi space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                u.online ? 'bg-ana' : 'bg-cizgi'
                              }`}
                            />
                            <TitleBadge title={u.title} size="xs" />
                            <span className="font-bold text-metin">{u.handle}</span>
                            <span className="font-mono text-ana">
                              {u.rating.rating}
                              {u.rating.rd > 110 ? '?' : ''}
                            </span>
                            {isMuted && (
                              <span className="px-1.5 py-0.5 rounded bg-safran/25 text-metin border border-safran/45 text-[10px]">
                                Susturulu
                              </span>
                            )}
                            {isBanned && (
                              <span className="px-1.5 py-0.5 rounded bg-tehlike/20 text-tehlike text-[10px]">
                                Banlı
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-metin-soluk">
                            {u.stats.wins}G/{u.stats.draws}B/{u.stats.losses}M
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Unvan Seçici */}
                          <div className="inline-flex items-center gap-1 bg-yuzey border border-cizgi rounded-lg px-2 py-1">
                            <Award className="w-3 h-3 text-ana" />
                            <select
                              value={u.title || ''}
                              disabled={u.role === 'admin'}
                              onChange={(e) =>
                                handleMod(u.userId, 'set_title', {
                                  title: (e.target.value || null) as PlayerTitle | null,
                                })
                              }
                              className="bg-transparent text-[11px] text-metin focus:outline-none"
                            >
                              {TITLES.map((t) => (
                                <option key={t || 'none'} value={t} className="bg-yuzey">
                                  {t || 'Unvan Yok'}
                                </option>
                              ))}
                            </select>
                          </div>

                          {u.role !== 'admin' && (
                            <>
                              {isMuted ? (
                                <button
                                  onClick={() => handleMod(u.userId, 'unmute')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana/20 text-ana"
                                >
                                  <Volume2 className="w-3 h-3" /> Susturmayı Kaldır
                                </button>
                              ) : (
                                <button
                                  onClick={() =>
                                    handleMod(u.userId, 'mute', { durationMinutes: 60 })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-safran/20 text-metin border border-safran/45"
                                >
                                  <MessageSquareOff className="w-3 h-3" /> 1s Sustur
                                </button>
                              )}

                              {isBanned ? (
                                <button
                                  onClick={() => handleMod(u.userId, 'unban')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana text-ana-ustu font-semibold"
                                >
                                  Banı Kaldır
                                </button>
                              ) : (
                                <button
                                  onClick={() =>
                                    handleMod(u.userId, 'ban', { reason: 'Yönetici kararı' })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                                >
                                  <Ban className="w-3 h-3" /> Kalıcı Ban
                                </button>
                              )}
                            </>
                          )}

                          {u.activeRoomCode && (
                            <button
                              onClick={() => {
                                onSpectateRoom(u.activeRoomCode!);
                                onClose();
                              }}
                              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 text-metin border border-sky-500/35"
                            >
                              <Eye className="w-3 h-3 text-sky-600" /> Oda {u.activeRoomCode}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* 3. CANLI ODALAR */}
          {tab === 'rooms' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-metin-soluk">
                  Açık ve aktif odalara GM yetkisiyle girip canlı moderasyon yapabilirsin.
                </span>
                <button
                  onClick={loadRooms}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Yenile
                </button>
              </div>

              {loading ? (
                <div className="py-10 text-center text-metin-soluk">Odalar getiriliyor...</div>
              ) : rooms.length === 0 ? (
                <div className="py-10 text-center text-metin-soluk">Şu anda aktif oda yok.</div>
              ) : (
                <div className="divide-y divide-cizgi bg-zemin border border-cizgi rounded-xl">
                  {rooms.map((rm) => (
                    <div
                      key={rm.roomCode}
                      className="p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-ana">{rm.roomCode}</span>
                          <span className="px-1.5 py-0.5 rounded bg-yuzey text-[10px] text-metin-soluk">
                            {rm.status === 'playing'
                              ? `Oynanıyor (${rm.ply} hamle)`
                              : rm.status === 'waiting'
                                ? 'Bekliyor'
                                : 'Bitti'}
                          </span>
                          {!rm.isPublic && (
                            <span className="text-[10px] text-metin-soluk">Özel</span>
                          )}
                        </div>
                        <div className="text-metin-soluk mt-0.5 truncate">
                          {rm.whiteName || 'Beyaz'} vs {rm.blackName || 'Bekleniyor'}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          onSpectateRoom(rm.roomCode);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5 text-ana" /> Gir ({rm.spectatorCount})
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
