import { useEffect, useState } from 'react';
import { BarChart3, Eye, Swords, Trophy, X } from 'lucide-react';
import type { CloudGameRecord, TimeControl, UserProfile } from '../../../shared/protocol';

interface FriendProfileModalProps {
  userId: string | null;
  myUserId?: string;
  fetchUserGames: (userId: string) => Promise<{
    ok: boolean;
    profile?: UserProfile;
    games?: CloudGameRecord[];
    online?: boolean;
    activeRoomCode?: string;
    error?: string;
  }>;
  onClose: () => void;
  onAnalyzeCloudGame: (game: CloudGameRecord) => void;
  onChallenge?: (toUserId: string, timeControl: TimeControl) => void;
  onSpectateRoom?: (roomCode: string) => void;
}

export function FriendProfileModal({
  userId,
  myUserId,
  fetchUserGames,
  onClose,
  onAnalyzeCloudGame,
  onChallenge,
  onSpectateRoom,
}: FriendProfileModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [games, setGames] = useState<CloudGameRecord[]>([]);
  const [online, setOnline] = useState(false);
  const [activeRoomCode, setActiveRoomCode] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchUserGames(userId)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok || !res.profile) {
          setError(res.error || 'Profil yüklenemedi.');
          return;
        }
        setProfile(res.profile);
        setGames(res.games ?? []);
        setOnline(Boolean(res.online));
        setActiveRoomCode(res.activeRoomCode);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, fetchUserGames]);

  if (!userId) return null;

  const isMe = myUserId === userId;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] bg-[#12171e] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-4 h-4 text-[#e5a93c] shrink-0" />
            <span className="font-semibold text-sm text-slate-100 truncate">
              {profile ? `${profile.handle} — Maç Geçmişi` : 'Oyuncu Profili'}
            </span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Maç geçmişi yükleniyor...</div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-center text-xs text-rose-300">
              {error}
            </div>
          ) : profile ? (
            <>
              {/* İstatistik kartları */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#0b0e11] border border-slate-800">
                  <div className="text-[10px] text-slate-400">Toplam</div>
                  <div className="text-base font-bold font-mono text-slate-100">
                    {profile.stats.gamesPlayed}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0b0e11] border border-slate-800">
                  <div className="text-[10px] text-slate-400">Galibiyet</div>
                  <div className="text-base font-bold font-mono text-[#2ea06b]">
                    {profile.stats.wins}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0b0e11] border border-slate-800">
                  <div className="text-[10px] text-slate-400">Berabere</div>
                  <div className="text-base font-bold font-mono text-[#e5a93c]">
                    {profile.stats.draws}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0b0e11] border border-slate-800">
                  <div className="text-[10px] text-slate-400">Mağlubiyet</div>
                  <div className="text-base font-bold font-mono text-rose-400">
                    {profile.stats.losses}
                  </div>
                </div>
              </div>

              {!isMe && (
                <div className="flex gap-2">
                  {onChallenge && (
                    <button
                      onClick={() => {
                        onChallenge(profile.userId, { initialMs: 300_000, incrementMs: 3_000 });
                        onClose();
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-slate-950 text-xs font-semibold"
                    >
                      <Swords className="w-3.5 h-3.5" /> 5+3 Maça Davet Et
                    </button>
                  )}
                  {online && activeRoomCode && onSpectateRoom && (
                    <button
                      onClick={() => {
                        onSpectateRoom(activeRoomCode);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" /> Canlı İzle
                    </button>
                  )}
                </div>
              )}

              {/* Maç listesi */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Son Maçlar ({games.length})
                </div>
                {games.length === 0 ? (
                  <div className="p-8 rounded-xl bg-[#0b0e11] border border-slate-800 text-center text-xs text-slate-500">
                    Henüz kaydedilmiş bulut maçı yok.
                  </div>
                ) : (
                  games.map((g) => {
                    const tc = `${Math.round(g.timeControl.initialMs / 60_000)}+${Math.round(
                      g.timeControl.incrementMs / 1000
                    )}`;
                    return (
                      <div
                        key={g.id}
                        className="p-3 rounded-xl bg-[#0b0e11] border border-slate-800/90 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-100 truncate">
                            {g.white.handle || g.white.name}{' '}
                            <span className="text-slate-500 font-normal">vs</span>{' '}
                            {g.black.handle || g.black.name}
                          </span>
                          <span className="font-mono font-bold px-2 py-0.5 rounded bg-[#1b222c] text-[#e5a93c] shrink-0">
                            {g.result}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            {tc} • {new Date(g.date).toLocaleString('tr-TR')}
                          </span>
                          {g.whiteAccuracy !== undefined && (
                            <span className="font-mono text-emerald-400">
                              B %{g.whiteAccuracy} / S %{g.blackAccuracy}
                            </span>
                          )}
                        </div>
                        <div className="flex justify-end pt-1">
                          <button
                            onClick={() => {
                              onAnalyzeCloudGame(g);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-[#2ea06b]/20 hover:bg-[#2ea06b]/30 text-emerald-300 font-medium transition-colors"
                          >
                            <BarChart3 className="w-3.5 h-3.5" /> Stockfish ile Analiz Et
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
