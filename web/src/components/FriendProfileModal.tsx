import { uiText, isEnglish, percent } from '../i18n/language.ts';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  ExternalLink,
  Eye,
  Flag,
  Swords,
  TrendingUp,
  Trophy,
  UserSearch,
  X,
} from 'lucide-react';
import type {
  CloudGameRecord,
  ColorPreference,
  PublicUserProfile,
  RatingHistoryPoint,
  TimeControl,
} from '../../../shared/protocol';
import { loadOpeningsDict, type OpeningInfo } from '../hooks/useOpening';
import { computePlayerAnalytics } from '../utils/playerStats';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

const OpponentDossierPanel = lazy(() =>
  import('./openings/OpponentDossierPanel').then((m) => ({ default: m.OpponentDossierPanel }))
);

const CHALLENGE_TEMPOS: Array<{ key: string; tc: TimeControl }> = [
  { key: '1+0', tc: { initialMs: 60_000, incrementMs: 0 } },
  { key: '3+0', tc: { initialMs: 180_000, incrementMs: 0 } },
  { key: '3+2', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { key: '5+0', tc: { initialMs: 300_000, incrementMs: 0 } },
  { key: '5+3', tc: { initialMs: 300_000, incrementMs: 3_000 } },
  { key: '10+0', tc: { initialMs: 600_000, incrementMs: 0 } },
];

interface FriendProfileModalProps {
  userId: string | null;
  myUserId?: string;
  myHandle?: string;
  isBlocked?: boolean;
  blockedUserIds?: Set<string>;
  fetchUserGames: (userIdOrHandle: string) => Promise<{
    ok: boolean;
    profile?: PublicUserProfile;
    games?: CloudGameRecord[];
    ratingHistory?: RatingHistoryPoint[];
    online?: boolean;
    activeRoomCode?: string;
    error?: string;
  }>;
  onClose: () => void;
  onAnalyzeCloudGame: (game: CloudGameRecord) => void;
  onChallenge?: (toUserId: string, timeControl: TimeControl, colorPref?: ColorPreference) => void;
  onSpectateRoom?: (roomCode: string) => void;
  onReportUser?: (target: PublicUserProfile) => void;
  onBlockUser?: (userId: string) => Promise<{ ok: boolean; error?: string }>;
  onUnblockUser?: (userId: string) => Promise<{ ok: boolean; error?: string }>;
}

export function FriendProfileModal({
  userId,
  myUserId,
  myHandle,
  isBlocked = false,
  blockedUserIds,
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
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [games, setGames] = useState<CloudGameRecord[]>([]);
  const [ratingHistory, setRatingHistory] = useState<RatingHistoryPoint[]>([]);
  const [openingsDict, setOpeningsDict] = useState<Record<string, OpeningInfo>>({});
  const [activeTab, setActiveTab] = useState<'stats' | 'games' | 'dossier'>('stats');
  const [online, setOnline] = useState(false);
  const [activeRoomCode, setActiveRoomCode] = useState<string | undefined>(undefined);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengeTempoKey, setChallengeTempoKey] = useState('5+3');
  const [challengeColor, setChallengeColor] = useState<ColorPreference>('random');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [gameResultFilter, setGameResultFilter] = useState<'all' | 'w' | 'd' | 'l'>('all');
  const [gameColorFilter, setGameColorFilter] = useState<'all' | 'w' | 'b'>('all');

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setActiveTab('stats');
    setChallengeOpen(false);
    setHoveredIdx(null);
    setGameResultFilter('all');
    setGameColorFilter('all');

    loadOpeningsDict()
      .then((dict) => {
        if (!cancelled) setOpeningsDict(dict);
      })
      .catch(() => {});

    fetchUserGames(userId)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok || !res.profile) {
          setError(res.error || uiText("Profil yüklenemedi.", "Could not load profile."));
          return;
        }
        setProfile(res.profile);
        setGames(res.games ?? []);
        setRatingHistory(res.ratingHistory ?? []);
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

  const analytics = useMemo(() => {
    if (!userId) return null;
    return computePlayerAnalytics(
      {
        userId: profile?.userId ?? (userId.includes('#') ? undefined : userId),
        handle: profile?.handle ?? (userId.includes('#') ? userId : undefined),
      },
      games,
      openingsDict
    );
  }, [userId, profile?.userId, profile?.handle, games, openingsDict]);

  const isMe = Boolean(
    (myUserId && (myUserId === userId || (profile?.userId && myUserId === profile.userId))) ||
      (myHandle && profile?.handle && myHandle.toLowerCase() === profile.handle.toLowerCase())
  );

  const headToHead = useMemo(() => {
    if (isMe || (!myUserId && !myHandle) || games.length === 0) return null;
    const myHandleLower = myHandle?.toLowerCase();
    let myWins = 0;
    let draws = 0;
    let theirWins = 0;
    for (const g of games) {
      const iAmWhite = Boolean(
        (myUserId && g.white.userId === myUserId) ||
          (myHandleLower && g.white.handle?.toLowerCase() === myHandleLower)
      );
      const iAmBlack = Boolean(
        (myUserId && g.black.userId === myUserId) ||
          (myHandleLower && g.black.handle?.toLowerCase() === myHandleLower)
      );
      if (!iAmWhite && !iAmBlack) continue;
      if (g.result === '1/2-1/2') draws++;
      else if ((g.result === '1-0' && iAmWhite) || (g.result === '0-1' && iAmBlack)) myWins++;
      else if (g.result === '1-0' || g.result === '0-1') theirWins++;
    }
    const total = myWins + draws + theirWins;
    return total > 0 ? { myWins, draws, theirWins, total } : null;
  }, [isMe, myUserId, myHandle, games]);

  const filteredGames = useMemo(() => {
    const targetUid = profile?.userId;
    const targetHandleLower = profile?.handle?.toLowerCase();
    return games.filter((g) => {
      const isWhite = Boolean(
        (targetUid && g.white.userId === targetUid) ||
          (targetHandleLower && g.white.handle?.toLowerCase() === targetHandleLower)
      );
      const isBlack = Boolean(
        (targetUid && g.black.userId === targetUid) ||
          (targetHandleLower && g.black.handle?.toLowerCase() === targetHandleLower)
      );
      if (gameColorFilter === 'w' && !isWhite) return false;
      if (gameColorFilter === 'b' && !isBlack) return false;
      if (gameResultFilter !== 'all') {
        if (gameResultFilter === 'd' && g.result !== '1/2-1/2') return false;
        const won = (g.result === '1-0' && isWhite) || (g.result === '0-1' && isBlack);
        const lost = (g.result === '0-1' && isWhite) || (g.result === '1-0' && isBlack);
        if (gameResultFilter === 'w' && !won) return false;
        if (gameResultFilter === 'l' && !lost) return false;
      }
      return true;
    });
  }, [games, profile?.userId, profile?.handle, gameColorFilter, gameResultFilter]);

  if (!userId) return null;

  const effectiveBlocked =
    isBlocked || Boolean(profile?.userId && blockedUserIds?.has(profile.userId));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={uiText("Oyuncu Profili", "Player profile")}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl flex flex-col"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Trophy className="w-4 h-4 text-ana shrink-0" />
            <span className="font-semibold text-sm text-metin truncate">
              {profile ? (isEnglish() ? `${profile.handle} — Profile and games` : `${profile.handle} — Profil & Maçlar`) : uiText("Oyuncu Profili", "Player profile")}
            </span>
            {profile?.lichessUsername && (
              <a
                href={`https://lichess.org/@/${encodeURIComponent(profile.lichessUsername)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-safran/15 border border-safran/40 text-safran text-[10px] font-semibold hover:bg-safran/25 transition-colors shrink-0"
                title={`Lichess: ${profile.lichessUsername}`}
              >
                <StudioMenuIcon name="lichess" className="w-3 h-3 shrink-0" />
                <span className="truncate max-w-[90px]">{profile.lichessUsername}</span>
              </a>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-xs text-metin-soluk">{uiText("Maç geçmişi yükleniyor...", "Loading game history…")}</div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-tehlike/15 border border-tehlike/40 text-center text-xs text-tehlike">
              {error}
            </div>
          ) : profile ? (
            <>
              <TitleBadge title={profile.title} expanded />
              {/* Reyting & İstatistik kartları */}
              <div className="grid grid-cols-5 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-zemin border border-safran/35">
                  <div className="text-[10px] text-ana">{uiText("Reyting", "Rating")}</div>
                  <div className="text-base font-bold font-mono text-ana">
                    {profile.rating.rating}
                    {profile.rating.rd > 110 ? '?' : ''}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">{uiText("Toplam", "Total")}</div>
                  <div className="text-base font-bold font-mono text-metin">
                    {profile.stats.gamesPlayed}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">{uiText("Galibiyet", "Win")}</div>
                  <div className="text-base font-bold font-mono text-ana">
                    {profile.stats.wins}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">{uiText("Berabere", "Draw")}</div>
                  <div className="text-base font-bold font-mono text-metin">
                    {profile.stats.draws}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-zemin border border-cizgi">
                  <div className="text-[10px] text-metin-soluk">{uiText("Mağlubiyet", "Loss")}</div>
                  <div className="text-base font-bold font-mono text-tehlike">
                    {profile.stats.losses}
                  </div>
                </div>
              </div>

              {headToHead && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-ana/10 border border-ana/30 text-xs">
                  <span className="font-semibold text-metin">
                    {uiText(`Sen vs ${profile.username}`, `You vs ${profile.username}`)}
                  </span>
                  <span className="font-mono font-bold tabular">
                    <span className="text-ana">{headToHead.myWins}{uiText('G', 'W')}</span>
                    {' – '}
                    <span className="text-metin-soluk">{headToHead.draws}{uiText('B', 'D')}</span>
                    {' – '}
                    <span className="text-tehlike">{headToHead.theirWins}{uiText('M', 'L')}</span>
                  </span>
                </div>
              )}

              {!isMe && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {profile.userId && onChallenge && (
                      <button
                        type="button"
                        onClick={() => setChallengeOpen((v) => !v)}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold"
                      >
                        <Swords className="w-3.5 h-3.5" /> {uiText("Maça Davet Et", "Challenge")}
                      </button>
                    )}
                    {online && activeRoomCode && onSpectateRoom && (
                      <button
                        type="button"
                        onClick={() => {
                          onSpectateRoom(activeRoomCode);
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bilgi-yuzey)] hover:opacity-90 border border-[var(--bilgi-cizgi)] text-metin text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5 text-bilgi" /> {uiText("Canlı İzle", "Watch live")}
                      </button>
                    )}
                    {onReportUser && (
                      <button
                        type="button"
                        onClick={() => {
                          onReportUser(profile);
                          onClose();
                        }}
                        className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-tehlike/15 hover:bg-tehlike/25 border border-tehlike/40 text-tehlike text-xs font-medium transition-colors"
                      >
                        <Flag className="w-3.5 h-3.5" /> {uiText("Şikayet Et", "Report")}
                      </button>
                    )}
                    {profile.userId && (onBlockUser || onUnblockUser) && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!profile.userId) return;
                          if (effectiveBlocked && onUnblockUser) {
                            await onUnblockUser(profile.userId);
                          } else if (!effectiveBlocked && onBlockUser) {
                            await onBlockUser(profile.userId);
                            onClose();
                          }
                        }}
                        className={`flex items-center justify-center gap-1 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
                          effectiveBlocked
                            ? 'bg-ana/15 hover:bg-ana/25 border-ana/40 text-ana'
                            : 'bg-yuzey-2 border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" /> {effectiveBlocked ? uiText("Engeli Kaldır", "Unblock") : uiText("Engelle", "Block")}
                      </button>
                    )}
                  </div>

                  {challengeOpen && profile.userId && onChallenge && (
                    <div className="p-3 rounded-xl bg-zemin border border-safran/45 space-y-2.5 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {CHALLENGE_TEMPOS.map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => setChallengeTempoKey(t.key)}
                            className={`px-2.5 py-1 rounded-lg border font-mono font-bold transition-colors ${
                              challengeTempoKey === t.key
                                ? 'bg-safran text-safran-ustu border-safran'
                                : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                            }`}
                          >
                            {t.key}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1">
                          {([
                            ['random', uiText('Rastgele', 'Random')],
                            ['w', uiText('Beyaz', 'White')],
                            ['b', uiText('Siyah', 'Black')],
                          ] as const).map(([c, label]) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setChallengeColor(c)}
                              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold ${
                                challengeColor === c
                                  ? 'bg-ana/15 border-ana text-ana'
                                  : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const picked = CHALLENGE_TEMPOS.find((t) => t.key === challengeTempoKey) ?? CHALLENGE_TEMPOS[4];
                            onChallenge(profile.userId!, picked.tc, challengeColor);
                            onClose();
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-ana text-ana-ustu font-bold hover:bg-ana-hover"
                        >
                          {uiText(`Gönder (${challengeTempoKey})`, `Send (${challengeTempoKey})`)}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Sekmeler: İstatistik | Son Maçlar | Dosya */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zemin border border-cizgi text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('stats')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors ${
                    activeTab === 'stats'
                      ? 'bg-ana text-ana-ustu'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span className="truncate">{uiText("İstatistik", "Stats")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('games')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors ${
                    activeTab === 'games'
                      ? 'bg-ana text-ana-ustu'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  <StudioMenuIcon name="history" active={activeTab === 'games'} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{uiText("Maçlar (", "Games (")}{games.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('dossier')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors ${
                    activeTab === 'dossier'
                      ? 'bg-ana text-ana-ustu'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  <UserSearch className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{uiText("Dosya", "Dossier")}</span>
                </button>
              </div>

              {activeTab === 'dossier' ? (
                <Suspense
                  fallback={
                    <div className="py-8 text-center text-xs text-metin-soluk">
                      {uiText('Oyuncu dosyası hazırlanıyor...', 'Preparing player dossier…')}
                    </div>
                  }
                >
                  <OpponentDossierPanel
                    en={isEnglish()}
                    initialSource="cloudchess"
                    initialUsername={profile.handle}
                    preloadedCloudGames={games}
                    ecoDict={openingsDict}
                    compact
                  />
                </Suspense>
              ) : activeTab === 'stats' && analytics ? (
                <div className="space-y-3">
                  {/* Reyting Gelişim Grafiği (SVG — etkileşimli + tıklanabilir) */}
                  <div className="p-3 rounded-xl bg-zemin border border-cizgi space-y-2">
                    {(() => {
                      const series =
                        ratingHistory.length > 0
                          ? ratingHistory
                          : [{ ts: profile.createdAt, rating: profile.rating.rating, delta: 0 }];
                      const ratings = series.map((p) => p.rating);
                      const minR = Math.min(...ratings);
                      const maxR = Math.max(...ratings);
                      const netDelta =
                        series.length >= 2 ? series[series.length - 1].rating - series[0].rating : 0;
                      const pad = Math.max(15, Math.round((maxR - minR) * 0.25));
                      const low = minR - pad;
                      const high = maxR + pad;
                      const span = Math.max(1, high - low);

                      const coords = series.map((pt, i) => {
                        const x =
                          series.length === 1 ? 190 : 38 + (i / (series.length - 1)) * (348 - 38);
                        const y = 94 - ((pt.rating - low) / span) * (94 - 14);
                        return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), ...pt };
                      });

                      const polyPoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
                      const areaPoints =
                        coords.length >= 2
                          ? `${coords[0].x},98 ${polyPoints} ${coords[coords.length - 1].x},98`
                          : '';
                      const last = coords[coords.length - 1];
                      const activePt = hoveredIdx !== null ? coords[hoveredIdx] : null;
                      const activeGame = activePt?.gameId
                        ? games.find((g) => g.id === activePt.gameId)
                        : undefined;

                      return (
                        <>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-metin flex items-center gap-1.5">
                              <TrendingUp className="w-3.5 h-3.5 text-ana" /> {uiText("Reyting Grafiği", "Rating history")}
                            </span>
                            <div className="flex items-center gap-2 font-mono text-[11px] tabular">
                              {activePt ? (
                                <span className="text-metin font-semibold">
                                  {activePt.rating} ({activePt.delta >= 0 ? `+${activePt.delta}` : activePt.delta}) ·{' '}
                                  {new Date(activePt.ts).toLocaleDateString(uiText('tr-TR', 'en-US'))}
                                </span>
                              ) : (
                                <span className="text-metin-soluk">
                                  Min {minR} {uiText("• Maks", "• Max")} {maxR}
                                </span>
                              )}
                              {series.length >= 2 && (
                                <span
                                  className={`px-1.5 py-0.5 rounded font-bold ${
                                    netDelta >= 0
                                      ? 'bg-ana/15 text-ana'
                                      : 'bg-tehlike/15 text-tehlike'
                                  }`}
                                >
                                  {netDelta >= 0 ? `+${netDelta}` : netDelta}
                                </span>
                              )}
                            </div>
                          </div>

                          <svg
                            viewBox="0 0 360 110"
                            className="w-full h-28 overflow-visible"
                            role="img"
                            aria-label={uiText("Reyting gelişim grafiği", "Rating chart")}
                            onMouseLeave={() => setHoveredIdx(null)}
                          >
                            <text x="2" y="17" fontSize="9" fill="var(--metin-soluk)" fontFamily="monospace">
                              {Math.round(high)}
                            </text>
                            <text x="2" y="96" fontSize="9" fill="var(--metin-soluk)" fontFamily="monospace">
                              {Math.round(low)}
                            </text>
                            <line
                              x1="36"
                              y1="14"
                              x2="348"
                              y2="14"
                              stroke="var(--cizgi)"
                              strokeDasharray="3 3"
                              strokeWidth="1"
                            />
                            <line
                              x1="36"
                              y1="54"
                              x2="348"
                              y2="54"
                              stroke="var(--cizgi)"
                              strokeDasharray="3 3"
                              strokeWidth="1"
                            />
                            <line
                              x1="36"
                              y1="94"
                              x2="348"
                              y2="94"
                              stroke="var(--cizgi)"
                              strokeWidth="1"
                            />
                            {areaPoints && (
                              <polygon points={areaPoints} fill="var(--ana)" fillOpacity="0.14" />
                            )}
                            {coords.length >= 2 && (
                              <polyline
                                points={polyPoints}
                                fill="none"
                                stroke="var(--ana)"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            )}
                            {coords.map((pt, i) => {
                              const linkedGame = pt.gameId ? games.find((g) => g.id === pt.gameId) : undefined;
                              const isActive = hoveredIdx === i || (hoveredIdx === null && i === coords.length - 1);
                              return (
                                <g key={`${pt.ts}-${i}`}>
                                  <circle
                                    cx={pt.x}
                                    cy={pt.y}
                                    r={isActive ? 4.5 : 2.5}
                                    fill={isActive ? 'var(--safran)' : 'var(--ana)'}
                                    stroke="var(--yuzey)"
                                    strokeWidth="1.5"
                                    className={linkedGame ? 'cursor-pointer' : undefined}
                                    onMouseEnter={() => setHoveredIdx(i)}
                                    onClick={() => {
                                      if (linkedGame) {
                                        onAnalyzeCloudGame(linkedGame);
                                        onClose();
                                      }
                                    }}
                                  />
                                </g>
                              );
                            })}
                            {coords.length === 1 && (
                              <circle
                                cx={last.x}
                                cy={last.y}
                                r="4.5"
                                fill="var(--ana)"
                                stroke="var(--yuzey)"
                                strokeWidth="2"
                              />
                            )}
                          </svg>

                          {activeGame ? (
                            <p className="text-[11px] text-ana text-center font-medium">
                              {uiText(
                                'Bu maçı Stockfish analizinde açmak için noktaya tıkla.',
                                'Click this point to open the game in Analysis.'
                              )}
                            </p>
                          ) : series.length < 2 ? (
                            <p className="text-[11px] text-metin-soluk text-center">
                              {uiText("Reyting eğrisi en az 2 puanlı bulut maçından sonra oluşur.", "Play at least two rated cloud games to see your rating history.")}
                            </p>
                          ) : null}
                        </>
                      );
                    })()}
                  </div>

                  {/* Beyaz / Siyah Performansı + Ortalama Doğruluk */}
                  <div className="p-3 rounded-xl bg-zemin border border-cizgi space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-metin">{uiText("Renklere Göre Başarı", "Results by color")}</span>
                      {analytics.avgAccuracy !== null && (
                        <span className="px-2 py-0.5 rounded-md bg-ana/15 border border-ana/35 font-mono text-[11px] font-bold text-ana">
                          {uiText("Ort. Doğruluk %", "Average accuracy %")}{analytics.avgAccuracy}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {[
                        { label: uiText("Beyaz ile", "As White"), data: analytics.white, swatch: 'bg-[#f1efe9] border-[#635f59]' },
                        { label: uiText("Siyah ile", "As Black"), data: analytics.black, swatch: 'bg-[#262421] border-[#bab7b2]' },
                      ].map((row) => {
                        const wPct = row.data.games
                          ? Math.round((row.data.wins / row.data.games) * 100)
                          : 0;
                        const dPct = row.data.games
                          ? Math.round((row.data.draws / row.data.games) * 100)
                          : 0;
                        const lPct = Math.max(0, 100 - wPct - dPct);
                        return (
                          <div key={row.label} className="p-2.5 rounded-lg bg-yuzey border border-cizgi space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 font-semibold text-metin">
                                <span className={`w-3 h-3 rounded-sm border ${row.swatch}`} />
                                {row.label}
                              </span>
                              <span className="font-mono font-bold text-ana tabular">
                                {percent(row.data.winRate)}
                              </span>
                            </div>
                            <div className="text-[10px] font-mono text-metin-soluk tabular">
                              {row.data.games} {uiText("maç •", "games •")} {row.data.wins}{uiText("G /", "W /")} {row.data.draws}{uiText("B /", "D /")} {row.data.losses}{uiText("M", "L")}
                            </div>
                            <div className="h-2 rounded-full overflow-hidden flex bg-yuzey-2 border border-cizgi/60">
                              <div style={{ width: `${wPct}%` }} className="bg-ana" />
                              <div style={{ width: `${dPct}%` }} className="bg-metin-soluk/45" />
                              <div style={{ width: `${lPct}%` }} className="bg-tehlike/80" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Açılış İstatistikleri */}
                  <div className="p-3 rounded-xl bg-zemin border border-cizgi space-y-2">
                    <div className="text-xs font-semibold text-metin flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-ana" /> {uiText("En Çok Oynanan Açılışlar", "Most played openings")}
                    </div>
                    {analytics.openings.length === 0 ? (
                      <div className="text-[11px] text-metin-soluk py-2 text-center">
                        {uiText("Açılış istatistiği için henüz yeterli tamamlanmış bulut maçı yok.", "Finish more cloud games to see opening statistics.")}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {analytics.openings.map((op) => (
                          <div
                            key={`${op.eco}-${op.name}`}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-yuzey border border-cizgi text-xs"
                          >
                            <div className="min-w-0 flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi font-mono text-[10px] font-bold text-safran shrink-0">
                                {op.eco}
                              </span>
                              <span className="truncate font-medium text-metin">{op.name}</span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 font-mono text-[10px] tabular">
                              <span className="text-metin-soluk">
                                {op.games}{uiText("m (", "games (")}{op.wins}/{op.draws}/{op.losses})
                              </span>
                              <span className="font-bold text-ana">{percent(op.winRate)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Maç listesi + sonuç/renk filtreleri */
                <div className="space-y-2">
                  {games.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                      <div className="flex items-center gap-1">
                        {([
                          ['all', uiText('Tümü', 'All')],
                          ['w', uiText('Galibiyet', 'Win')],
                          ['d', uiText('Berabere', 'Draw')],
                          ['l', uiText('Mağlubiyet', 'Loss')],
                        ] as const).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setGameResultFilter(key)}
                            className={`px-2 py-1 rounded-lg border font-semibold ${
                              gameResultFilter === key
                                ? 'bg-ana/15 border-ana text-ana'
                                : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        {([
                          ['all', uiText('İki renk', 'Both')],
                          ['w', uiText('Beyaz', 'White')],
                          ['b', uiText('Siyah', 'Black')],
                        ] as const).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setGameColorFilter(key)}
                            className={`px-2 py-1 rounded-lg border font-semibold ${
                              gameColorFilter === key
                                ? 'bg-safran/15 border-safran text-safran'
                                : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {filteredGames.length === 0 ? (
                    <div className="p-8 rounded-xl bg-zemin border border-cizgi text-center text-xs text-metin-soluk">
                      {games.length === 0
                        ? uiText("Henüz kaydedilmiş bulut maçı yok.", "No saved cloud games yet.")
                        : uiText("Bu filtreyle eşleşen maç yok.", "No games match this filter.")}
                    </div>
                  ) : (
                    filteredGames.map((g) => {
                      const tc = g.timeControl.daysPerMove
                        ? `${g.timeControl.daysPerMove}g`
                        : `${Math.round(g.timeControl.initialMs / 60_000)}+${Math.round(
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
                          <div className="flex items-center justify-between gap-2 text-[11px] text-metin-soluk">
                            <span className="inline-flex items-center gap-1.5 flex-wrap">
                              {g.source === 'lichess' && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-safran/15 border border-safran/35 text-safran text-[10px] font-semibold">
                                  <StudioMenuIcon name="lichess" className="w-2.5 h-2.5 shrink-0" />
                                  Lichess
                                </span>
                              )}
                              {g.opening && (
                                <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-[10px] font-medium text-metin">
                                  {g.opening}
                                </span>
                              )}
                              <span>
                                {tc} • {new Date(g.date).toLocaleString(uiText("tr-TR", "en-US"))}
                              </span>
                            </span>
                            {g.whiteAccuracy !== undefined && (
                              <span className="font-mono text-ana shrink-0">
                                {uiText("B %", "W %")}{g.whiteAccuracy} {uiText("/ S %", "/ B %")}{g.blackAccuracy}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-1">
                            {g.externalUrl && (
                              <a
                                href={g.externalUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran/50 text-metin-soluk hover:text-metin transition-colors"
                              >
                                <ExternalLink className="w-3 h-3" /> Lichess
                              </a>
                            )}
                            <button
                              onClick={() => {
                                onAnalyzeCloudGame(g);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-ana/20 hover:bg-ana/30 text-ana font-medium transition-colors"
                            >
                              <StudioMenuIcon name="analysis" className="w-3.5 h-3.5 shrink-0" /> {uiText("Stockfish ile Analiz Et", "Analyze with Stockfish")}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
