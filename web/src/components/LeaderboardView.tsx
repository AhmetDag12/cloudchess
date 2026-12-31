import { PageHeader } from './ui/PageHeader';
import { uiText, percent } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  Medal,
  RefreshCw,
  Search,
  Settings,
} from 'lucide-react';
import type { LeaderboardEntry } from '../../../shared/protocol';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

const PAGE_SIZE = 50;

const RATING_BUCKETS = [
  { label: '<1200', min: 0, max: 1199 },
  { label: '1200', min: 1200, max: 1399 },
  { label: '1400', min: 1400, max: 1599 },
  { label: '1600', min: 1600, max: 1799 },
  { label: '1800', min: 1800, max: 1999 },
  { label: '2000+', min: 2000, max: 9999 },
];

interface LeaderboardViewProps {
  myHandle?: string;
  fetchLeaderboard: (opts?: {
    limit?: number;
    offset?: number;
    activeOnly?: boolean;
    onlineOnly?: boolean;
    q?: string;
  }) => Promise<{
    ok: boolean;
    entries?: LeaderboardEntry[];
    totalRanked?: number;
    total?: number;
    offset?: number;
    hasMore?: boolean;
    myEntry?: LeaderboardEntry;
    myRank?: number;
    error?: string;
  }>;
  onSelectPlayer: (userIdOrHandle: string) => void;
  onSpectateRoom?: (roomCode: string) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function LeaderboardView({
  myHandle,
  fetchLeaderboard,
  onSelectPlayer,
  onSpectateRoom,
  onBack,
  onOpenSettings,
}: LeaderboardViewProps) {
  const [activeOnly, setActiveOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalRanked, setTotalRanked] = useState(0);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | undefined>(undefined);
  const [myRank, setMyRank] = useState<number | undefined>(undefined);

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      setOffset(0);
      return;
    }
    const t = window.setTimeout(() => {
      setDebouncedQuery(trimmed);
      setOffset(0);
    }, 260);
    return () => window.clearTimeout(t);
  }, [search]);

  const loadVersion = useRef(0);
  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    setLoading(true);
    setError(null);
    const res = await fetchLeaderboard({
      limit: PAGE_SIZE,
      offset,
      activeOnly,
      onlineOnly,
      q: debouncedQuery || undefined,
    });
    if (version !== loadVersion.current) return;
    if (!res.ok) {
      setError(res.error || uiText("Lider tablosu yüklenemedi.", "Could not load leaderboard."));
      setLoading(false);
      return;
    }
    const nextEntries = res.entries ?? [];
    setEntries(nextEntries);
    setTotalRanked(res.totalRanked ?? 0);
    setTotalFiltered(res.total ?? res.totalRanked ?? nextEntries.length);
    setHasMore(Boolean(res.hasMore));
    setMyEntry(res.myEntry);
    setMyRank(res.myRank);
    setLoading(false);
  }, [fetchLeaderboard, activeOnly, onlineOnly, debouncedQuery, offset]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.handle.toLowerCase().includes(q));
  }, [entries, search]);

  const top3 = useMemo(
    () => (search.trim() || debouncedQuery || onlineOnly || offset > 0 ? [] : entries.slice(0, 3)),
    [entries, search, debouncedQuery, onlineOnly, offset]
  );

  const distribution = useMemo(() => {
    if (entries.length < 3 || search.trim() || debouncedQuery) return null;
    const counts = RATING_BUCKETS.map((b) => ({
      ...b,
      count: entries.filter((e) => e.rating >= b.min && e.rating <= b.max).length,
    }));
    const max = Math.max(1, ...counts.map((c) => c.count));
    return { counts, max };
  }, [entries, search, debouncedQuery]);

  const pageNum = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="community-head flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <PageHeader
            icon={<StudioMenuIcon name="leaderboard" className="w-4 h-4 text-safran shrink-0" />}
            title={<span className="truncate">{uiText("Lider tablosu", "Leaderboard")}</span>}
            description={<span className="hidden sm:block truncate">
              {uiText("Toplam", "Total")} {totalRanked.toLocaleString(uiText("tr-TR", "en-US"))} {uiText("sıralamalı oyuncu", "ranked players")}
            </span>}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin disabled:opacity-50"
            title={uiText("Yenile", "Refresh")}
            aria-label={uiText("Yenile", "Refresh")}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-ana' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText("Ayarlar", "Settings")}
            aria-label={uiText("Ayarlar", "Settings")}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      <main className="rankings flex-1 w-full max-w-4xl mx-auto p-3 sm:p-5 space-y-4">
        {/* Filtre & Arama */}
        <div className="ranking-filters flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="choice-bar" role="group" aria-label={uiText('Oyuncu filtresi', 'Player filter')}>
              <button
                type="button"
                aria-pressed={!activeOnly}
                onClick={() => { setActiveOnly(false); setOffset(0); }}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  !activeOnly ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
                }`}
              >
                {uiText("Tümü", "All")}
              </button>
              <button
                type="button"
                aria-pressed={activeOnly}
                title={uiText("En az 1 maç oynamış oyuncular", "Players with at least 1 game")}
                onClick={() => { setActiveOnly(true); setOffset(0); }}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  activeOnly ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
                }`}
              >
                {uiText("Aktif", "Active")}
              </button>
            </div>
            <button
              type="button"
              aria-pressed={onlineOnly}
              onClick={() => { setOnlineOnly((v) => !v); setOffset(0); }}
              className={`ranking-online inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                onlineOnly
                  ? 'bg-ana/15 border-ana text-ana'
                  : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${onlineOnly ? 'bg-ana' : 'bg-metin-soluk/45'}`} />
              {uiText('Sadece çevrimiçi', 'Online only')}
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-metin-soluk absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label={uiText("Oyuncu ara", "Search players")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={uiText("Tüm oyuncularda ara (#kod veya ad)...", "Search all players by tag or name…")}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
            />
          </div>
        </div>

        {/* Benim Sıram Banner */}
        {myEntry && myRank && (
          <button
            type="button"
            onClick={() => onSelectPlayer(myEntry.handle)}
            className="w-full text-left p-3 rounded-xl bg-ana/10 border border-ana/35 hover:border-ana transition-colors flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-lg bg-ana text-ana-ustu font-mono text-xs font-extrabold tabular">
                #{myRank}
              </span>
              <TitleBadge title={myEntry.title} size="xs" />
              <span className="font-semibold text-sm text-metin truncate">
                {uiText("Benim Sıram (", "My rank (")}{myEntry.handle})
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs tabular">
              <span className="text-metin-soluk">
                {myEntry.wins}{uiText("G /", "W /")} {myEntry.draws}{uiText("B /", "D /")} {myEntry.losses}{uiText("M", "L")}
              </span>
              <span className="font-extrabold text-ana text-sm">
                {myEntry.rating}
                {myEntry.rd > 110 ? '?' : ''}
              </span>
            </div>
          </button>
        )}

        {/* Top 3 Podyum */}
        {top3.length > 0 && !loading && !error && (
          <div className="podium grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {top3.map((p, idx) => {
              const Icon = idx === 0 ? Crown : idx === 1 ? Medal : Award;
              const accentClass =
                idx === 0
                  ? 'border-safran/60 bg-safran/10'
                  : idx === 1
                    ? 'border-[var(--bilgi-cizgi)] bg-[var(--bilgi-yuzey)]'
                    : 'border-ana/45 bg-ana/10';
              const iconColor =
                idx === 0 ? 'text-safran' : idx === 1 ? 'text-bilgi' : 'text-ana';
              return (
                <button
                  key={p.handle}
                  type="button"
                  onClick={() => onSelectPlayer(p.handle)}
                  className={`kart p-3.5 text-left space-y-2 border hover:scale-[1.01] transition-transform ${accentClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 font-mono text-xs font-extrabold ${iconColor}`}>
                      <Icon className="w-4 h-4" /> #{p.rank}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                        p.online ? 'text-ana' : 'text-metin-soluk'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          p.online ? 'bg-ana' : 'bg-metin-soluk/40'
                        }`}
                      />
                      {p.online ? uiText("Çevrimiçi", "Online") : uiText("Çevrimdışı", "Offline")}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <TitleBadge title={p.title} size="xs" />
                    <span className="font-bold text-sm text-metin truncate">{p.handle}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono tabular pt-1 border-t border-cizgi/60">
                    <span className="text-metin-soluk">
                      {p.wins}{uiText("G •", "W •")} {p.draws}{uiText("B •", "D •")} {p.losses}{uiText("M", "L")}
                    </span>
                    <span className="text-base font-extrabold text-ana">
                      {p.rating}
                      {p.rd > 110 ? '?' : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Kompakt Reyting Dağılımı */}
        {distribution && !loading && !error && (
          <div className="kart p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-semibold text-metin-soluk">
              <span className="inline-flex items-center gap-1.5 text-metin">
                <BarChart3 className="w-3.5 h-3.5 text-ana" />
                {uiText('Reyting Dağılımı (bu sayfa)', 'Rating distribution (this page)')}
              </span>
              {myEntry && (
                <span className="font-mono text-ana">
                  {uiText('Sen:', 'You:')} {myEntry.rating}
                </span>
              )}
            </div>
            <div className="grid grid-cols-6 gap-1.5 items-end h-12">
              {distribution.counts.map((b) => {
                const pct = Math.max(8, Math.round((b.count / distribution.max) * 100));
                const isMine = Boolean(myEntry && myEntry.rating >= b.min && myEntry.rating <= b.max);
                return (
                  <div key={b.label} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t transition-all ${
                        isMine ? 'bg-safran' : 'bg-ana/45'
                      }`}
                      title={`${b.label}: ${b.count}`}
                    />
                    <span className={`font-mono text-[9px] tabular ${isMine ? 'text-safran font-bold' : 'text-metin-soluk'}`}>
                      {b.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Sıralama Listesi */}
        {error ? (
          <div className="p-4 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike text-center">
            {error}
            <button onClick={load} className="block mx-auto min-h-11 font-bold">{uiText('Tekrar dene', 'Retry')}</button>
          </div>
        ) : loading ? (
          <div className="kart p-8 text-center text-xs text-metin-soluk">
            {uiText("Lider tablosu yükleniyor...", "Loading leaderboard…")}
          </div>
        ) : filtered.length === 0 ? (
          <div className="kart p-8 text-center space-y-3">
            <Award className="empty-scene" aria-hidden="true" />
            <div className="text-xs text-metin-soluk">
              {search.trim() || activeOnly || onlineOnly
                ? uiText("Eşleşen oyuncu bulunamadı.", "No matching players.")
                : uiText("Henüz sıralamalı oyuncu yok. Puanlı maç oynanınca liste burada dolar.", "No ranked players yet. The list fills after rated games.")}
            </div>
            {search && (
              <button
                className="block mx-auto min-h-11 font-bold text-ana"
                onClick={() => {
                  setSearch('');
                  setDebouncedQuery('');
                  setOffset(0);
                }}
              >
                {uiText('Aramayı temizle', 'Clear search')}
              </button>
            )}
          </div>
        ) : (
          <div className="ranking-list kart overflow-hidden">
            <div className="ust-etiket grid grid-cols-[32px_minmax(0,1fr)_56px] sm:grid-cols-[52px_1fr_84px_124px_76px] items-center gap-2 px-3 py-2 bg-yuzey-2 border-b border-cizgi">
              <span>#</span>
              <span>{uiText("Oyuncu", "Player")}</span>
              <span className="text-right">ELO</span>
              <span className="hidden sm:block text-right">{uiText("G / B / M", "W / D / L")}</span>
              <span className="hidden sm:block text-right">{uiText("Kazanma", "Win rate")}</span>
            </div>
            <div className="divide-y divide-cizgi/60">
              {filtered.map((entry) => {
                const winPct = entry.gamesPlayed
                  ? Math.round((entry.wins / entry.gamesPlayed) * 100)
                  : 0;
                const isMe = Boolean(
                  myHandle && myHandle.toLowerCase() === entry.handle.toLowerCase()
                );
                return (
                  <div
                    key={entry.handle}
                    className={`flex items-center gap-1 pr-2 hover:bg-yuzey-2/80 transition-colors ${
                      isMe ? 'bg-ana/10' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPlayer(entry.handle)}
                      className="flex-1 grid grid-cols-[32px_minmax(0,1fr)_56px] sm:grid-cols-[52px_1fr_84px_124px_76px] items-center gap-2 px-3 py-2.5 text-left text-xs min-w-0"
                    >
                      <span className="font-mono font-bold text-metin-soluk tabular">
                        #{entry.rank}
                      </span>
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            entry.online ? 'bg-ana' : 'bg-metin-soluk/35'
                          }`}
                        />
                        <TitleBadge title={entry.title} size="xs" />
                        <span className="min-w-0">
                          <span className="block font-semibold text-metin [overflow-wrap:anywhere]">{entry.handle}</span>
                          <span className="block sm:hidden text-[10px] text-metin-soluk mt-1">
                            {entry.wins}{uiText('G','W')} · {entry.draws}{uiText('B','D')} · {entry.losses}{uiText('M','L')}
                          </span>
                        </span>
                      </span>
                      <span className="text-right font-mono font-extrabold text-ana tabular">
                        {entry.rating}
                        {entry.rd > 110 ? '?' : ''}
                      </span>
                      <span className="hidden sm:block text-right font-mono text-[11px] text-metin-soluk tabular">
                        {entry.wins}/{entry.draws}/{entry.losses}
                      </span>
                      <span className="hidden sm:block text-right font-mono text-[11px] font-bold text-metin tabular">
                        {percent(winPct)}
                      </span>
                    </button>
                    {entry.activeRoomCode && onSpectateRoom && (
                      <button
                        type="button"
                        onClick={() => onSpectateRoom(entry.activeRoomCode!)}
                        className="p-1.5 rounded-lg bg-[var(--bilgi-yuzey)] border border-[var(--bilgi-cizgi)] text-bilgi hover:opacity-85 shrink-0"
                        title={uiText('Canlı maçı izle', 'Watch live game')}
                        aria-label={uiText(`${entry.handle} maçını izle`, `Watch ${entry.handle}'s game`)}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {(offset > 0 || hasMore) && (
              <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-yuzey-2 border-t border-cizgi text-xs">
                <button
                  type="button"
                  disabled={offset === 0 || loading}
                  onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin font-semibold disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> {uiText('Önceki', 'Previous')}
                </button>
                <span className="font-mono text-[11px] text-metin-soluk tabular">
                  {uiText(`Sayfa ${pageNum} / ${totalPages}`, `Page ${pageNum} of ${totalPages}`)}
                </span>
                <button
                  type="button"
                  disabled={!hasMore || loading}
                  onClick={() => setOffset((o) => o + PAGE_SIZE)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin font-semibold disabled:opacity-40"
                >
                  {uiText('Sonraki', 'Next')} <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
