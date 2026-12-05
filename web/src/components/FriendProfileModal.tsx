import { useEffect, useState } from 'react';
import { Ban, BarChart3, Eye, Flag, Swords, Trophy, X } from 'lucide-react';
import type { CloudGameRecord, TimeControl, UserProfile } from '../../../shared/protocol';
import { TitleBadge } from './TitleBadge';

interface FriendProfileModalProps {
  userId: string | null;
  myUserId?: string;
  isBlocked?: boolean;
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
  onReportUser?: (target: UserProfile) => void;
  onBlockUser?: (userId: string) => Promise<{ ok: boolean; error?: string }>;
  onUnblockUser?: (userId: string) => Promise<{ ok: boolean; error?: string }>;
}

export function FriendProfileModal({
  userId,
  myUserId,
  isBlocked = false,
  fetchUserGames,
  onClose,
  onAnalyzeCloudGame,
  onChallenge,
  onSpectateRoom,
  onReportUser,
  onBlockUser,
  onUnblockUser,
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
        className="w-full max-w-lg max-h-[88vh] bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-4 h-4 text-ana shrink-0" />
            {profile && <TitleBadge title={profile.title} size="xs" />}
            <span className="font-semibold text-sm text-metin truncate">
              {profile ? `${profile.handle} — Profil & Maçlar` : 'Oyuncu Profili'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-xs text-metin-soluk">Maç geçmişi yükleniyor...</div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-tehlike/15 border border-tehlike/40 text-center text-xs text-tehlike">
              {error}
            </div>
          ) : profile ? (
            <>
              {/* Reyting & İstatistik kartları */}
              <div className="grid grid-cols-5 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-zemin border border-safran/35">
                  <div className="text-[10px] text-ana">Reyting</div>
                  <div className="text-base font-bold font-mono text-ana">
                    {profile.rating.rating}
                    {profile.rating.rd > 110 ? '?' : ''}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">Toplam</div>
                  <div className="text-base font-bold font-mono text-metin">
                    {profile.stats.gamesPlayed}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">Galibiyet</div>
                  <div className="text-base font-bold font-mono text-ana">
                    {profile.stats.wins}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">Berabere</div>
                  <div className="text-base font-bold font-mono text-metin">
                    {profile.stats.draws}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">Mağlubiyet</div>
                  <div className="text-base font-bold font-mono text-tehlike">
                    {profile.stats.losses}
                  </div>
                </div>
              </div>

              {!isMe && (
                <div className="flex flex-wrap gap-2">
                  {onChallenge && (
                    <button
                      onClick={() => {
                        onChallenge(profile.userId, { initialMs: 300_000, incrementMs: 3_000 });
                        onClose();
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold"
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
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-metin text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5 text-sky-600" /> Canlı İzle
                    </button>
                  )}
                  {onReportUser && (
                    <button
                      onClick={() => {
                        onReportUser(profile);
                        onClose();
                      }}
                      className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-tehlike/15 hover:bg-tehlike/25 border border-tehlike/40 text-tehlike text-xs font-medium transition-colors"
                    >
                      <Flag className="w-3.5 h-3.5" /> Şikayet Et
                    </button>
                  )}
                  {(onBlockUser || onUnblockUser) && (
                    <button
                      onClick={async () => {
                        if (isBlocked && onUnblockUser) {
                          await onUnblockUser(profile.userId);
                        } else if (!isBlocked && onBlockUser) {
                          await onBlockUser(profile.userId);
                          onClose();
                        }
                      }}
                      className={`flex items-center justify-center gap-1 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                        isBlocked
                          ? 'bg-ana/15 hover:bg-ana/25 border-ana/40 text-ana'
                          : 'bg-yuzey-2 border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin'
                      }`}
                    >
                      <Ban className="w-3.5 h-3.5" /> {isBlocked ? 'Engeli Kaldır' : 'Engelle'}
                    </button>
                  )}
                </div>
              )}

              {/* Maç listesi */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-metin-soluk">
                  Son Maçlar ({games.length})
                </div>
                {games.length === 0 ? (
                  <div className="p-8 rounded-xl bg-zemin border border-cizgi text-center text-xs text-metin-soluk">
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
                        className="p-3 rounded-xl bg-zemin border border-cizgi space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-metin truncate">
                            {g.white.title ? `[${g.white.title}] ` : ''}
                            {g.white.handle || g.white.name}
                            {g.white.ratingDelta !== undefined && (
                              <span
                                className={`ml-1 font-mono text-[10px] ${
                                  g.white.ratingDelta >= 0 ? 'text-ana' : 'text-tehlike'
                                }`}
                              >
                                ({g.white.ratingDelta >= 0 ? `+${g.white.ratingDelta}` : g.white.ratingDelta})
                              </span>
                            )}{' '}
                            <span className="text-metin-soluk font-normal">vs</span>{' '}
                            {g.black.title ? `[${g.black.title}] ` : ''}
                            {g.black.handle || g.black.name}
                            {g.black.ratingDelta !== undefined && (
                              <span
                                className={`ml-1 font-mono text-[10px] ${
                                  g.black.ratingDelta >= 0 ? 'text-ana' : 'text-tehlike'
                                }`}
                              >
                                ({g.black.ratingDelta >= 0 ? `+${g.black.ratingDelta}` : g.black.ratingDelta})
                              </span>
                            )}
                          </span>
                          <span className="font-mono font-bold px-2 py-0.5 rounded bg-yuzey-2 text-ana shrink-0">
                            {g.result}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-metin-soluk">
                          <span>
                            {tc} • {new Date(g.date).toLocaleString('tr-TR')}
                          </span>
                          {g.whiteAccuracy !== undefined && (
                            <span className="font-mono text-ana">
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
                            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-ana/20 hover:bg-ana/30 text-ana font-medium transition-colors"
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
