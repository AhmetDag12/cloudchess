import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Crosshair,
  Eye,
  Flame,
  Globe,
  History,
  Keyboard,
  Plus,
  Puzzle,
  RefreshCw,
  Settings,
  Smartphone,
  Swords,
  Trophy,
  Tv,
  Users,
  Zap,
} from 'lucide-react';
import type {
  Color,
  ColorPreference,
  OpenRoomListing,
  TimeControl,
  UserProfile,
} from '../../../shared/protocol';
import { BOT_LEVELS, type BotDifficulty } from '../engine/stockfish';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import {
  loadCoordBest,
  loadPuzzleStats,
  todayIsoDate,
} from '../storage/training';
import { formatTimeControl } from '../utils/chessHelpers';
import { fetchDailyPuzzle } from '../utils/lichessApi';

interface LobbyProps {
  profile: UserProfile | null;
  authToken: string;
  onlineFriendsCount: number;
  pendingRequestsCount: number;
  openRooms: OpenRoomListing[];
  queueCounts: Record<string, number>;
  activeQueueKey: string | null;
  showInstallBtn: boolean;
  initialError?: string | null;
  onEnterRoom: (opts: { roomCode: string; name: string; spectate: boolean }) => void;
  onStartBot: (opts: { difficulty: BotDifficulty; playerColor: Color }) => void;
  onOpenSandbox: (opts?: { initialFen?: string; pgn?: string }) => void;
  onOpenPuzzles: (mode?: 'daily' | 'training') => void;
  onOpenCoordinates: () => void;
  onOpenTv: () => void;
  onJoinQueue: (timeKey: string, tc: TimeControl) => void;
  onLeaveQueue: () => void;
  onRefreshOpenRooms: () => void;
  onOpenFriends: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
  onOpenInstall: () => void;
}

const TIME_PRESETS = [
  { key: '1+0', label: '1 + 0', tag: 'Bullet', initialMs: 60_000, incrementMs: 0 },
  { key: '3+0', label: '3 + 0', tag: 'Blitz', initialMs: 180_000, incrementMs: 0 },
  { key: '3+2', label: '3 + 2', tag: 'Blitz', initialMs: 180_000, incrementMs: 2_000 },
  { key: '5+0', label: '5 + 0', tag: 'Blitz', initialMs: 300_000, incrementMs: 0 },
  { key: '5+3', label: '5 + 3', tag: 'Blitz', initialMs: 300_000, incrementMs: 3_000 },
  { key: '10+0', label: '10 + 0', tag: 'Rapid', initialMs: 600_000, incrementMs: 0 },
  { key: '10+5', label: '10 + 5', tag: 'Rapid', initialMs: 600_000, incrementMs: 5_000 },
  { key: '15+10', label: '15 + 10', tag: 'Rapid', initialMs: 900_000, incrementMs: 10_000 },
];

export function Lobby({
  profile,
  authToken,
  onlineFriendsCount,
  pendingRequestsCount,
  openRooms,
  queueCounts,
  activeQueueKey,
  showInstallBtn,
  initialError,
  onEnterRoom,
  onStartBot,
  onOpenSandbox,
  onOpenPuzzles,
  onOpenCoordinates,
  onOpenTv,
  onJoinQueue,
  onLeaveQueue,
  onRefreshOpenRooms,
  onOpenFriends,
  onOpenHistory,
  onOpenSettings,
  onOpenShortcuts,
  onOpenInstall,
}: LobbyProps) {
  const [section, setSection] = useState<'play' | 'open' | 'bot' | 'analyze'>('play');
  const [presetIdx, setPresetIdx] = useState(4); // 5+3
  const [customMode, setCustomMode] = useState(false);
  const [customMin, setCustomMin] = useState(7);
  const [customInc, setCustomInc] = useState(3);
  const [colorPref, setColorPref] = useState<ColorPreference>('random');
  const [isPublic, setIsPublic] = useState(true);
  const [customFen, setCustomFen] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(initialError || null);

  // Bot ayarları
  const [botDiff, setBotDiff] = useState<BotDifficulty>('medium');
  const [botColorPref, setBotColorPref] = useState<ColorPreference>('w');

  // Hızlı FEN/PGN analiz kutusu
  const [quickImport, setQuickImport] = useState('');

  // Lichess Günün Bulmacası önizleme & yerel antrenman istatistikleri
  const [dailyRating, setDailyRating] = useState<number | null>(null);
  const puzzleStats = useMemo(() => loadPuzzleStats(), []);
  const coordBest = useMemo(() => loadCoordBest(), []);
  const bestCoordOverall = Math.max(coordBest.white, coordBest.black, coordBest.random);
  const dailyDoneToday = puzzleStats.dailySolvedDate === todayIsoDate();

  useEffect(() => {
    if (initialError) setErr(initialError);
  }, [initialError]);

  useEffect(() => {
    const controller = new AbortController();
    fetchDailyPuzzle(controller.signal)
      .then((item) => {
        if (item) setDailyRating(item.rating);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const apiUrl = getWorkerApiUrl();
  const displayName = profile?.username || localStorage.getItem('chess_username') || 'Oyuncu';

  const getSelectedTimeControl = (): { key: string; tc: TimeControl } => {
    if (customMode) {
      const m = Math.max(1, Math.min(120, Math.round(customMin || 5)));
      const inc = Math.max(0, Math.min(60, Math.round(customInc || 0)));
      return { key: `${m}+${inc}`, tc: { initialMs: m * 60_000, incrementMs: inc * 1000 } };
    }
    const p = TIME_PRESETS[presetIdx];
    return { key: p.key, tc: { initialMs: p.initialMs, incrementMs: p.incrementMs } };
  };

  const handleCreateRoom = async () => {
    setLoading(true);
    setErr(null);
    try {
      const { tc } = getSelectedTimeControl();
      const res = await fetch(`${apiUrl}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          initialMs: tc.initialMs,
          incrementMs: tc.incrementMs,
          colorPref,
          isPublic,
          initialFen: customFen.trim() || undefined,
          hostName: displayName,
        }),
      });
      const data = (await res.json()) as { roomCode?: string; error?: string };
      if (!res.ok || !data.roomCode) {
        throw new Error(data.error || 'Oda oluşturulamadı.');
      }
      onEnterRoom({
        roomCode: data.roomCode,
        name: displayName,
        spectate: false,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Sunucu bağlantı hatası');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCode = async (spectate: boolean, explicitCode?: string) => {
    const code = (explicitCode ?? joinCode).trim().toUpperCase();
    if (code.length < 5) {
      setErr('5-6 karakterlik oda kodunu girin.');
      return;
    }

    setLoading(true);
    setErr(null);
    try {
      const savedToken = localStorage.getItem(`chess_token_${code}`) || '';
      const params = new URLSearchParams();
      if (savedToken) params.set('token', savedToken);
      if (spectate) params.set('spectate', '1');

      const res = await fetch(`${apiUrl}/api/rooms/${code}/check?${params.toString()}`);
      const data = (await res.json()) as {
        ok: boolean;
        isFull?: boolean;
        canRejoin?: boolean;
        error?: string;
      };
      if (!data.ok) {
        setErr(data.error || 'Oda bulunamadı.');
        return;
      }

      onEnterRoom({
        roomCode: code,
        name: displayName,
        spectate: spectate || Boolean(data.isFull && !data.canRejoin),
      });
    } catch {
      setErr('Sunucuya ulaşılamadı.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQueue = () => {
    const { key, tc } = getSelectedTimeControl();
    if (activeQueueKey === key) {
      onLeaveQueue();
    } else {
      onJoinQueue(key, tc);
    }
  };

  const selectedTime = getSelectedTimeControl();
  const waitingRoomsCount = openRooms.filter((r) => r.status === 'waiting').length;

  return (
    <div className="min-h-screen bg-[#0b0e11] text-slate-100 flex flex-col">
      {/* Üst navigasyon */}
      <header className="w-full border-b border-slate-800/80 bg-[#12171e]/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt="CloudChess" className="w-9 h-9 rounded-xl shrink-0" />
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight leading-none text-slate-100">
                CloudChess
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate font-mono">
                {profile ? profile.handle : displayName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {showInstallBtn && (
              <button
                onClick={onOpenInstall}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-[#e5a93c]/15 border border-[#e5a93c]/40 text-[#e5a93c] hover:bg-[#e5a93c]/25 font-semibold"
                title="Ana Ekrana Ekle"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Yükle</span>
              </button>
            )}

            <button
              onClick={onOpenFriends}
              className="relative inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl bg-[#1b222c] border border-slate-700/80 hover:bg-slate-700 text-slate-100 font-medium"
            >
              <Users className="w-3.5 h-3.5 text-[#2ea06b]" />
              <span className="hidden sm:inline">Arkadaşlar</span>
              {onlineFriendsCount > 0 && (
                <span className="font-mono text-[10px] text-emerald-400">{onlineFriendsCount}</span>
              )}
              {pendingRequestsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#e5a93c] text-slate-950 text-[10px] font-bold flex items-center justify-center">
                  {pendingRequestsCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenHistory}
              className="p-2 rounded-xl bg-[#1b222c] border border-slate-800 hover:bg-slate-700"
              title="Oyun Geçmişi"
            >
              <History className="w-4 h-4 text-[#e5a93c]" />
            </button>

            <button
              onClick={onOpenShortcuts}
              className="hidden sm:inline-flex p-2 rounded-xl bg-[#1b222c] border border-slate-800 hover:bg-slate-700"
              title="Klavye Kısayolları (?)"
            >
              <Keyboard className="w-4 h-4 text-slate-300" />
            </button>

            <button
              onClick={onOpenSettings}
              className="p-2 rounded-xl bg-[#1b222c] border border-slate-800 hover:bg-slate-700"
              title="Ayarlar"
            >
              <Settings className="w-4 h-4 text-slate-300" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-3.5 py-5 space-y-4">
        {/* Mod sekmeleri */}
        <div className="grid grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#12171e] border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setSection('play')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'play'
                ? 'bg-[#e5a93c] text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Swords className="w-3.5 h-3.5" /> Oyna
          </button>
          <button
            onClick={() => {
              setSection('open');
              onRefreshOpenRooms();
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'open'
                ? 'bg-[#e5a93c] text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Odalar</span>
            {waitingRoomsCount > 0 && (
              <span
                className={`px-1.5 rounded-full text-[10px] font-mono ${
                  section === 'open'
                    ? 'bg-slate-950/20 text-slate-950'
                    : 'bg-[#2ea06b]/25 text-emerald-300'
                }`}
              >
                {waitingRoomsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setSection('bot')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'bot'
                ? 'bg-[#e5a93c] text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Bot
          </button>
          <button
            onClick={() => setSection('analyze')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-colors ${
              section === 'analyze'
                ? 'bg-[#e5a93c] text-slate-950'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> Analiz
          </button>
        </div>

        {/* 1. OYNA: Hızlı Eşleştirme + Oda Kur + Oda Koduyla Katıl */}
        {section === 'play' && (
          <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-4 items-start">
            <div className="bg-[#12171e] border border-slate-800 rounded-2xl p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-100">Süre & Oda Ayarları</h2>
                <button
                  onClick={() => setCustomMode((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#e5a93c] hover:underline"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {customMode ? 'Hazır Süreler' : 'Özel Süre'}
                </button>
              </div>

              {!customMode ? (
                <div className="grid grid-cols-4 gap-1.5">
                  {TIME_PRESETS.map((p, idx) => {
                    const qCount = queueCounts[p.key] ?? 0;
                    const active = presetIdx === idx;
                    return (
                      <button
                        key={p.key}
                        onClick={() => setPresetIdx(idx)}
                        className={`relative py-2.5 px-1.5 rounded-xl border text-center transition-colors ${
                          active
                            ? 'bg-[#e5a93c] text-slate-950 border-[#e5a93c] font-bold'
                            : 'bg-[#0b0e11] text-slate-200 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-mono font-bold leading-none">{p.label}</div>
                        <div
                          className={`text-[10px] mt-1 ${
                            active ? 'text-slate-900/80' : 'text-slate-500'
                          }`}
                        >
                          {p.tag}
                        </div>
                        {qCount > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.2 rounded-full bg-[#2ea06b] text-white text-[9px] font-mono font-bold">
                            {qCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 bg-[#0b0e11] p-3 rounded-xl border border-slate-800">
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Dakika</label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={customMin}
                      onChange={(e) => setCustomMin(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#12171e] border border-slate-700 text-sm font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400">Artış (saniye)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={customInc}
                      onChange={(e) => setCustomInc(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#12171e] border border-slate-700 text-sm font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Renk seçimi + Açık Lobi anahtarı */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] text-slate-400">Taş Rengi (Oda Kurarken)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'w', label: 'Beyaz' },
                        { id: 'random', label: 'Rastgele' },
                        { id: 'b', label: 'Siyah' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setColorPref(opt.id)}
                        className={`py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          colorPref === opt.id
                            ? 'bg-[#1b222c] border-[#e5a93c] text-white'
                            : 'bg-[#0b0e11] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0b0e11] border border-slate-800">
                  <div>
                    <div className="text-xs font-medium text-slate-200">Açık Odalarda Göster</div>
                    <div className="text-[10px] text-slate-500">Herkes lobiden katılabilir</div>
                  </div>
                  <button
                    onClick={() => setIsPublic((v) => !v)}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                      isPublic ? 'bg-[#2ea06b]' : 'bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        isPublic ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* İsteğe bağlı özel başlangıç FEN */}
              <details className="text-xs">
                <summary className="cursor-pointer text-slate-400 hover:text-slate-200 select-none">
                  Özel başlangıç pozisyonu (FEN) ekle — isteğe bağlı
                </summary>
                <input
                  value={customFen}
                  onChange={(e) => setCustomFen(e.target.value)}
                  placeholder="Boş bırakırsanız standart satranç başlar..."
                  className="mt-2 w-full px-3 py-2 rounded-xl bg-[#0b0e11] border border-slate-800 font-mono text-xs text-slate-100 focus:outline-none focus:border-[#e5a93c]"
                />
              </details>

              {/* Ana Aksiyonlar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={handleQuickQueue}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl font-semibold text-sm transition-colors ${
                    activeQueueKey === selectedTime.key
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'bg-[#e5a93c] hover:bg-[#eab653] text-slate-950'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  {activeQueueKey === selectedTime.key
                    ? `Rakip Aranıyor (${selectedTime.key}) — İptal`
                    : `Hızlı Eşleştir (${selectedTime.key})`}
                </button>

                <button
                  disabled={loading}
                  onClick={handleCreateRoom}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] disabled:opacity-50 font-semibold text-sm text-white transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  {loading ? 'Hazırlanıyor...' : 'Oda Oluştur'}
                </button>
              </div>
            </div>

            {/* Sağ kutu: Kod ile Odaya Katıl (Şifresiz!) */}
            <div className="bg-[#12171e] border border-slate-800 rounded-2xl p-4 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Oda Koduyla Katıl</h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  6 karakterli oda kodunu gir, şifresiz anında bağlan.
                </p>
              </div>

              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder="ÖRN: K7M2P9"
                className="w-full px-3 py-2.5 rounded-xl bg-[#0b0e11] border border-slate-800 text-sm uppercase tracking-widest font-mono text-center text-[#e5a93c] focus:outline-none focus:border-[#e5a93c]"
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={loading}
                  onClick={() => handleJoinCode(false)}
                  className="py-2 rounded-xl bg-slate-100 hover:bg-white disabled:opacity-50 text-slate-950 font-semibold text-xs transition-colors"
                >
                  Oyuncu Gir
                </button>
                <button
                  disabled={loading}
                  onClick={() => handleJoinCode(true)}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#1b222c] hover:bg-slate-700 disabled:opacity-50 text-slate-100 font-medium text-xs transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" /> İzle
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. AÇIK ODALAR & CANLI MAÇLAR */}
        {section === 'open' && (
          <div className="bg-[#12171e] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Açık Odalar & Canlı Maçlar</h2>
                <p className="text-[11px] text-slate-400">
                  Bekleyen odalara tek tıkla katıl veya devam eden maçları canlı izle.
                </p>
              </div>
              <button
                onClick={onRefreshOpenRooms}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-[#1b222c] hover:bg-slate-700 text-slate-200"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Yenile
              </button>
            </div>

            {openRooms.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Şu anda açık oda yok. &quot;Oyna&quot; sekmesinden herkese açık bir oda oluşturabilirsin!
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {openRooms.map((r) => (
                  <div
                    key={r.roomCode}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#e5a93c]">{r.roomCode}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#0b0e11] border border-slate-800 font-mono text-[10px] text-slate-300">
                          {formatTimeControl(r.timeControl.initialMs, r.timeControl.incrementMs)}
                        </span>
                        {r.customFen && (
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px]">
                            FEN
                          </span>
                        )}
                      </div>
                      <div className="text-slate-300 mt-0.5 truncate">
                        {r.status === 'waiting'
                          ? `${r.hostHandle || r.hostName} rakip bekliyor`
                          : `${r.whiteName || 'Beyaz'} vs ${r.blackName || 'Siyah'}`}
                      </div>
                    </div>

                    {r.status === 'waiting' ? (
                      <button
                        onClick={() => handleJoinCode(false, r.roomCode)}
                        className="px-3 py-1.5 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] text-white font-semibold shrink-0"
                      >
                        Katıl
                      </button>
                    ) : (
                      <button
                        onClick={() => handleJoinCode(true, r.roomCode)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1b222c] hover:bg-slate-700 text-slate-200 font-medium shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" /> İzle ({r.spectatorCount})
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. BİLGİSAYARA KARŞI (STOCKFISH BOT) */}
        {section === 'bot' && (
          <div className="bg-[#12171e] border border-slate-800 rounded-2xl p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Bilgisayara Karşı Oyna (Stockfish WASM)
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tarayıcında çevrimdışı da çalışır; oyun bitince tek tıkla analiz edebilirsin.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {BOT_LEVELS.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setBotDiff(b.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    botDiff === b.id
                      ? 'bg-[#e5a93c]/15 border-[#e5a93c] text-white'
                      : 'bg-[#0b0e11] border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold">{b.label}</div>
                  <div className="font-mono text-[11px] text-[#e5a93c]">{b.elo}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{b.desc}</div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 mr-1">Rengin:</span>
                {(
                  [
                    { id: 'w', label: 'Beyaz' },
                    { id: 'random', label: 'Rastgele' },
                    { id: 'b', label: 'Siyah' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setBotColorPref(opt.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      botColorPref === opt.id
                        ? 'bg-[#1b222c] border-[#e5a93c] text-white'
                        : 'bg-[#0b0e11] border-slate-800 text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  const chosen: Color =
                    botColorPref === 'random'
                      ? Math.random() < 0.5
                        ? 'w'
                        : 'b'
                      : botColorPref;
                  onStartBot({ difficulty: botDiff, playerColor: chosen });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] text-white font-semibold text-sm"
              >
                <Bot className="w-4 h-4" /> Bot Maçını Başlat
              </button>
            </div>
          </div>
        )}

        {/* 4. ANALİZ TAHTASI & FEN / PGN YÜKLE */}
        {section === 'analyze' && (
          <div className="bg-[#12171e] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Analiz Tahtası, Lichess Kaşif & FEN/PGN İçe Aktar
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Herhangi bir maçın PGN&apos;ini veya özel FEN konumunu yapıştırıp Stockfish +
                Lichess Usta Kaşifi ile incele.
              </p>
            </div>

            <textarea
              rows={4}
              value={quickImport}
              onChange={(e) => setQuickImport(e.target.value)}
              placeholder="İsteğe bağlı: PGN veya FEN yapıştır..."
              className="w-full p-3 rounded-xl bg-[#0b0e11] border border-slate-800 font-mono text-xs text-slate-100 focus:outline-none focus:border-[#e5a93c]"
            />

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const raw = quickImport.trim();
                  if (!raw) {
                    onOpenSandbox();
                  } else if (raw.includes('/') && !raw.includes('1.')) {
                    onOpenSandbox({ initialFen: raw });
                  } else {
                    onOpenSandbox({ pgn: raw });
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-slate-950 font-semibold text-xs"
              >
                <Compass className="w-4 h-4" />
                {quickImport.trim() ? 'Yapıştırılanı Analiz Et' : 'Boş Analiz Tahtasını Aç'}
              </button>
            </div>
          </div>
        )}

        {/* Lichess Açık Kaynak: Bulmacalar, Koordinat & Canlı GM TV */}
        <section className="space-y-2 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Antrenman & Canlı Yayın
            </h2>
            <span className="text-[11px] text-slate-500">Lichess Açık Kaynak</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Günün Bulmacası & Taktik */}
            <button
              onClick={() => onOpenPuzzles('daily')}
              className="group text-left p-3.5 rounded-2xl bg-[#12171e] border border-slate-800 hover:border-[#e5a93c]/60 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <Puzzle className="w-4 h-4 text-[#e5a93c]" />
                  Taktik Bulmaca
                </span>
                {dailyDoneToday ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Günlük OK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#e5a93c]">
                    <Calendar className="w-3 h-3" />
                    {dailyRating ? `ELO ${dailyRating}` : 'Günlük'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Günün bulmacası ve temalı taktik antrenmanı (çevrimdışı yedekli).
              </p>
              <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300 pt-0.5">
                <span className="inline-flex items-center gap-1 text-[#e5a93c]">
                  <Trophy className="w-3 h-3" /> {puzzleStats.rating}
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Flame className="w-3 h-3" /> Seri {puzzleStats.streak}
                </span>
              </div>
            </button>

            {/* Koordinat Antrenörü */}
            <button
              onClick={onOpenCoordinates}
              className="group text-left p-3.5 rounded-2xl bg-[#12171e] border border-slate-800 hover:border-[#2ea06b]/60 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <Crosshair className="w-4 h-4 text-[#2ea06b]" />
                  Koordinat Hızı
                </span>
                <span className="text-[10px] font-mono text-slate-400">30 sn</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Tahta karelerini refleks hızında bularak notasyon ve tahta görüşünü geliştir.
              </p>
              <div className="text-[11px] font-mono text-slate-300 pt-0.5">
                {bestCoordOverall > 0 ? (
                  <span className="text-emerald-400">Rekorun: {bestCoordOverall} kare</span>
                ) : (
                  <span className="text-slate-500">İlk rekorunu kır</span>
                )}
              </div>
            </button>

            {/* Lichess Canlı TV */}
            <button
              onClick={onOpenTv}
              className="group text-left p-3.5 rounded-2xl bg-[#12171e] border border-slate-800 hover:border-slate-600 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <Tv className="w-4 h-4 text-rose-400" />
                  Lichess Canlı TV
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" /> CANLI
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                GM & IM ustaların oynadığı maçları canlı izle, istediğin an Stockfish ile analiz et.
              </p>
              <div className="text-[11px] text-slate-400 pt-0.5">
                Bullet • Blitz • Rapid • Chess960
              </div>
            </button>
          </div>
        </section>

        {err && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 text-center text-xs text-rose-300">
            {err}
          </div>
        )}
      </main>
    </div>
  );
}
