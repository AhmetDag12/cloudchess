import { copyToClipboard } from '../utils/chessHelpers';
import { uiText, isEnglish } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Eye,
  Flame,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Swords,
  Trash2,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  TimeControl,
  TournamentDetail,
  TournamentFormat,
  TournamentSummary,
  UserProfile,
} from '../../../shared/protocol';
import { useI18n } from '../i18n';
import { soundEngine } from '../audio/sounds';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

interface TournamentsViewProps {
  profile: UserProfile | null;
  tournaments: TournamentSummary[];
  initialTournamentId?: string;
  defaultClubId?: string;
  onClearDefaultClub?: () => void;
  fetchTournaments: () => Promise<{ ok: boolean; tournaments?: TournamentSummary[]; error?: string }>;
  fetchTournamentDetail: (
    id: string
  ) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onCreateTournament: (opts: {
    name: string;
    description?: string;
    timeControl: TimeControl;
    durationMinutes: number;
    startDelayMinutes: number;
    maxPlayers: number;
    rated: boolean;
    password?: string;
    format?: TournamentFormat;
    totalRounds?: number;
    clubId?: string;
  }) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onJoinTournament: (
    id: string,
    password?: string
  ) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onLeaveTournament: (
    id: string
  ) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onStartTournamentNow: (
    id: string
  ) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onCancelTournament: (
    id: string
  ) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onDeleteTournament: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onEnterRoom: (roomCode: string, spectate: boolean) => void;
  onSelectPlayer: (userId: string) => void;
  onOpenAccount: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

const TOURNAMENT_TIME_PRESETS: Array<{ key: string; label: string; tc: TimeControl }> = [
  { key: '1+0', label: '1 + 0 Bullet', tc: { initialMs: 60_000, incrementMs: 0 } },
  { key: '3+0', label: '3 + 0 Blitz', tc: { initialMs: 180_000, incrementMs: 0 } },
  { key: '3+2', label: '3 + 2 Blitz', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { key: '5+0', label: '5 + 0 Blitz', tc: { initialMs: 300_000, incrementMs: 0 } },
  { key: '5+3', label: '5 + 3 Blitz', tc: { initialMs: 300_000, incrementMs: 3_000 } },
  { key: '10+0', label: '10 + 0 Rapid', tc: { initialMs: 600_000, incrementMs: 0 } },
  { key: '10+5', label: '10 + 5 Rapid', tc: { initialMs: 600_000, incrementMs: 5_000 } },
];

function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function statusMeta(status: TournamentSummary['status']): { label: string; cls: string } {
  if (status === 'running') {
    return { label: uiText("Canlı", "Live"), cls: 'bg-ana/15 border-ana/40 text-ana' };
  }
  if (status === 'upcoming') {
    return { label: uiText("Başlıyor", "Starting"), cls: 'bg-safran/15 border-safran/40 text-safran' };
  }
  if (status === 'cancelled') {
    return { label: uiText("İptal Edildi", "Canceled"), cls: 'bg-tehlike/15 border-tehlike/40 text-tehlike' };
  }
  return { label: uiText("Tamamlandı", "Complete"), cls: 'bg-yuzey-2 border-cizgi text-metin-soluk' };
}

export function TournamentsView({
  profile,
  tournaments,
  initialTournamentId,
  defaultClubId,
  onClearDefaultClub,
  fetchTournaments,
  fetchTournamentDetail,
  onCreateTournament,
  onJoinTournament,
  onLeaveTournament,
  onStartTournamentNow,
  onCancelTournament,
  onDeleteTournament,
  onEnterRoom,
  onSelectPlayer,
  onOpenAccount,
  onBack,
  onOpenSettings,
}: TournamentsViewProps) {
  const { t: tr } = useI18n();
  const [filter, setFilter] = useState<'active' | 'past'>('active');
  const [selectedId, setSelectedId] = useState<string | null>(initialTournamentId ?? null);
  const [detail, setDetail] = useState<TournamentDetail | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const listVersion = useRef(0);
  const detailVersion = useRef(0);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [joinPassword, setJoinPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [roundFilter, setRoundFilter] = useState<number | 'all'>('all');
  const [pairingAlertRoom, setPairingAlertRoom] = useState<string | null>(null);
  const prevRoomCodeRef = useRef<string | undefined>(undefined);
  const prevTournamentIdRef = useRef<string | undefined>(undefined);

  // Oluşturma Modalı
  const [createOpen, setCreateOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [timePresetKey, setTimePresetKey] = useState('3+2');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [startDelayMinutes, setStartDelayMinutes] = useState(2);
  const [maxPlayers, setMaxPlayers] = useState(32);
  const [rated, setRated] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [format, setFormat] = useState<TournamentFormat>('arena');
  const [totalRounds, setTotalRounds] = useState(5);
  const [clubId, setClubId] = useState<string | undefined>(defaultClubId);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultClubId) {
      setClubId(defaultClubId);
      setSelectedId(null);
      setCreateOpen(true);
      onClearDefaultClub?.();
    }
  }, [defaultClubId, onClearDefaultClub]);

  const countdownVisible = selectedId
    ? detail?.status === 'running' || detail?.status === 'upcoming'
    : filter === 'active' && tournaments.some(t => t.status === 'upcoming' || t.status === 'running');
  useEffect(() => {
    if (!countdownVisible) return;
    const tick = () => { if (!document.hidden) setNowMs(Date.now()); };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [countdownVisible]);

  useEffect(() => {
    if (initialTournamentId) setSelectedId(initialTournamentId);
  }, [initialTournamentId]);

  const refreshList = useCallback(async () => {
    setLoadingList(true);
    const version = ++listVersion.current;
    const result = await fetchTournaments();
    if (version !== listVersion.current) return;
    setListError(result.ok ? null : result.error || uiText('Turnuvalar yüklenemedi.', 'Could not load tournaments.'));
    setLoadingList(false);
  }, [fetchTournaments]);

  const loadDetail = useCallback(
    async (id: string, silent = false) => {
      if (!silent) setLoadingDetail(true);
      const version = ++detailVersion.current;
      const res = await fetchTournamentDetail(id);
      if (version !== detailVersion.current) return;
      if (res.ok && res.tournament) {
        setDetail(res.tournament);
        setActionError(null);
      } else if (!silent) {
        setActionError(res.error || uiText("Turnuva detayı yüklenemedi.", "Could not load tournament details."));
      }
      if (!silent) setLoadingDetail(false);
    },
    [fetchTournamentDetail]
  );

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  useEffect(() => {
    if (!selectedId) {
      setLoadingDetail(false);
      setDetail(null);
      setConfirmDelete(false);
      setJoinPassword('');
      return;
    }
    void loadDetail(selectedId);
    return () => { detailVersion.current++; };
  }, [selectedId, loadDetail]);

  useEffect(() => {
    const curId = detail?.id;
    const curRoom = detail?.myActiveRoomCode;
    if (curId !== prevTournamentIdRef.current) {
      prevTournamentIdRef.current = curId;
      prevRoomCodeRef.current = curRoom;
      setPairingAlertRoom(null);
      setRoundFilter('all');
      return;
    }
    if (detail?.status === 'running' && curRoom && curRoom !== prevRoomCodeRef.current) {
      soundEngine.play('notify');
      setPairingAlertRoom(curRoom);
    } else if (!curRoom) {
      setPairingAlertRoom(null);
    }
    prevRoomCodeRef.current = curRoom;
  }, [detail?.id, detail?.status, detail?.myActiveRoomCode]);

  const availableRounds = useMemo(() => {
    if (!detail || detail.format !== 'swiss') return [];
    const rounds = new Set<number>();
    for (const g of detail.activeGames) {
      if (typeof g.round === 'number') rounds.add(g.round);
    }
    for (const g of detail.recentGames) {
      if (typeof g.round === 'number') rounds.add(g.round);
    }
    return [...rounds].sort((a, b) => a - b);
  }, [detail]);

  const visibleActiveGames = useMemo(() => {
    if (!detail) return [];
    if (detail.format !== 'swiss' || roundFilter === 'all') return detail.activeGames;
    return detail.activeGames.filter((g) => g.round === roundFilter);
  }, [detail, roundFilter]);

  const visibleRecentGames = useMemo(() => {
    if (!detail) return [];
    if (detail.format !== 'swiss' || roundFilter === 'all') return detail.recentGames;
    return detail.recentGames.filter((g) => g.round === roundFilter);
  }, [detail, roundFilter]);

  // Turnuva detayındayken canlı otomatik yenileme (5 sn)
  useEffect(() => {
    if (!selectedId || !detail) return;
    if (detail.status !== 'upcoming' && detail.status !== 'running') return;
    let pending = false;
    const id = window.setInterval(() => {
      if (pending || document.hidden || loadingDetail || busyAction) return;
      pending = true;
      void loadDetail(selectedId, true).finally(() => { pending = false; });
    }, 5000);
    return () => clearInterval(id);
  }, [selectedId, detail?.status, loadDetail, loadingDetail, busyAction]);

  const filteredList = useMemo(() => {
    return tournaments.filter((t) =>
      filter === 'active'
        ? t.status === 'upcoming' || t.status === 'running'
        : t.status === 'finished' || t.status === 'cancelled'
    );
  }, [tournaments, filter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onOpenAccount();
      return;
    }
    const cleanName = nameInput.trim();
    if (cleanName.length < 3) {
      setCreateError(uiText("Turnuva adı en az 3 karakter olmalıdır.", "Enter at least three characters for the name."));
      return;
    }
    const preset =
      TOURNAMENT_TIME_PRESETS.find((p) => p.key === timePresetKey) ?? TOURNAMENT_TIME_PRESETS[2];
    setBusyAction(true);
    setCreateError(null);
    const res = await onCreateTournament({
      name: cleanName,
      description: descInput.trim() || undefined,
      timeControl: preset.tc,
      durationMinutes,
      startDelayMinutes,
      maxPlayers,
      rated,
      password: passwordInput.trim() || undefined,
      format,
      totalRounds: format === 'swiss' ? totalRounds : undefined,
      clubId,
    });
    setBusyAction(false);
    if (!res.ok || !res.tournament) {
      setCreateError(res.error || uiText("Turnuva oluşturulamadı.", "Could not create tournament."));
      return;
    }
    setCreateOpen(false);
    setNameInput('');
    setDescInput('');
    setPasswordInput('');
    setClubId(undefined);
    setSelectedId(res.tournament.id);
    setDetail(res.tournament);
  };

  const handleJoin = async () => {
    if (!profile) {
      onOpenAccount();
      return;
    }
    if (!detail) return;
    setBusyAction(true);
    setActionError(null);
    const res = await onJoinTournament(detail.id, detail.isPrivate ? joinPassword : undefined);
    setBusyAction(false);
    if (!res.ok || !res.tournament) {
      setActionError(res.error || uiText("Turnuvaya katılınamadı.", "Could not join tournament."));
      return;
    }
    setDetail(res.tournament);
    setJoinPassword('');
  };

  const handleLeave = async () => {
    if (!detail) return;
    setBusyAction(true);
    setActionError(null);
    const res = await onLeaveTournament(detail.id);
    setBusyAction(false);
    if (!res.ok || !res.tournament) {
      setActionError(res.error || uiText("Turnuvadan ayrılınamadı.", "Could not leave tournament."));
      return;
    }
    setDetail(res.tournament);
  };

  const handleStartNow = async () => {
    if (!detail) return;
    setBusyAction(true);
    setActionError(null);
    const res = await onStartTournamentNow(detail.id);
    setBusyAction(false);
    if (!res.ok || !res.tournament) {
      setActionError(res.error || uiText("Turnuva başlatılamadı.", "Could not start tournament."));
      return;
    }
    setDetail(res.tournament);
  };

  const handleCancel = async () => {
    if (!detail) return;
    setBusyAction(true);
    setActionError(null);
    const res = await onCancelTournament(detail.id);
    setBusyAction(false);
    if (!res.ok || !res.tournament) {
      setActionError(res.error || uiText("Turnuva iptal edilemedi.", "Could not cancel tournament."));
      return;
    }
    setDetail(res.tournament);
  };

  const handleDelete = async () => {
    if (!detail) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusyAction(true);
    setActionError(null);
    const res = await onDeleteTournament(detail.id);
    setBusyAction(false);
    if (!res.ok) {
      setActionError(res.error || uiText("Turnuva silinemedi.", "Could not delete tournament."));
      return;
    }
    setConfirmDelete(false);
    setSelectedId(null);
    setDetail(null);
  };

  const copyShareUrl = async () => {
    if (!detail) return;
    const url = `${window.location.origin}/tournaments?tournament=${encodeURIComponent(detail.id)}`;
    if (!await copyToClipboard(url)) {
      window.prompt(uiText('Turnuva bağlantısını kopyala', 'Copy the tournament link'), url);
      return;
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const canManage =
    Boolean(detail && profile) &&
    (detail!.createdByUserId === profile!.userId || profile!.role === 'admin');

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="community-head flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => (selectedId ? setSelectedId(null) : onBack())}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={selectedId ? uiText("Turnuva listesine dön", "Back to tournaments") : uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold flex items-center gap-1.5">
              <StudioMenuIcon name="tournaments" className="w-4 h-4 text-ana shrink-0" />
              <span className="line-clamp-2 [overflow-wrap:anywhere]">
                {selectedId && detail ? detail.name : tr('tournaments.title')}
              </span>
            </h1>
            <p className="hidden sm:block text-[11px] text-metin-soluk truncate">
              {selectedId && detail
                ? (isEnglish() ? `${detail.timeKey} • ${detail.durationMinutes} min • ${detail.createdByHandle}` : `${detail.timeKey} • ${detail.durationMinutes} dk • ${detail.createdByHandle}`)
                : tr('tournaments.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!selectedId && (
            <button
              type="button"
              onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="max-sm:sr-only">{tr('tournaments.create')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => (selectedId ? loadDetail(selectedId) : refreshList())}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText("Yenile", "Refresh")}
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingList || loadingDetail ? 'animate-spin text-ana' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText("Ayarlar", "Settings")}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto p-3 sm:p-5 space-y-4">
        {selectedId ? (
          loadingDetail && !detail ? (
            <div className="kart p-8 text-center text-xs text-metin-soluk">
              {uiText("Turnuva yükleniyor...", "Loading tournament…")}
            </div>
          ) : !detail ? (
            <div className="kart p-6 text-center space-y-3">
              <div className="text-xs text-tehlike">{actionError || uiText("Turnuva bulunamadı.", "Tournament not found.")}</div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-xs font-semibold"
              >
                {uiText("Turnuva Listesine Dön", "Back to tournaments")}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Üst Özet Kartı & Aksiyonlar */}
              <div className="kart p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(() => {
                        const meta = statusMeta(detail.status);
                        return (
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                        );
                      })()}
                      <span className="px-2 py-0.5 rounded-full bg-zemin border border-cizgi font-mono text-[11px] font-semibold">
                        {detail.timeKey}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-zemin border border-cizgi text-[11px] font-semibold text-metin">
                        {detail.format === 'swiss'
                          ? (isEnglish() ? `Swiss • Round ${detail.currentRound ?? 0}/${detail.totalRounds ?? 5}` : `Swiss • Tur ${detail.currentRound ?? 0}/${detail.totalRounds ?? 5}`)
                          : 'Arena'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-zemin border border-cizgi text-[11px] text-metin-soluk">
                        {detail.rated ? uiText("Puanlı", "Rated") : uiText("Dostluk", "Casual")}
                      </span>
                      {detail.isPrivate && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-safran/15 border border-safran/35 text-safran text-[11px] font-semibold">
                          <Lock className="w-3 h-3" /> {uiText("Şifreli", "Password required")}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-metin">{detail.name}</h2>
                    {detail.description && (
                      <p className="text-xs text-metin-soluk">{detail.description}</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {(detail.status === 'upcoming' || detail.status === 'running') && (
                      <div className="px-3 py-1.5 rounded-xl bg-zemin border border-cizgi text-right">
                        <div className="text-[10px] text-metin-soluk">
                          {detail.status === 'upcoming' ? uiText("Başlamasına", "Starts in") : uiText("Kalan Süre", "Time left")}
                        </div>
                        <div className="font-mono text-lg font-extrabold text-ana tabular">
                          {formatCountdown(
                            detail.status === 'upcoming' ? detail.startsAt : detail.endsAt,
                            nowMs
                          )}
                        </div>
                      </div>
                    )}
                    {detail.status === 'finished' && detail.winnerHandle && (
                      <div className="px-3 py-1.5 rounded-xl bg-safran/15 border border-safran/40 text-xs font-bold text-safran">
                        {uiText("Şampiyon:", "Champion")} {detail.winnerHandle}
                      </div>
                    )}
                  </div>
                </div>

                {actionError && (
                  <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
                    {actionError}
                  </div>
                )}

                {pairingAlertRoom && detail.myActiveRoomCode === pairingAlertRoom && (
                  <div
                    role="status"
                    className="bg-ana/15 border border-ana/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-metin inline-flex items-center gap-1.5">
                      <Swords className="w-4 h-4 text-ana shrink-0" />
                      {uiText(
                        'Yeni tur eşleşmen hazır!',
                        'Your next round pairing is ready!'
                      )}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEnterRoom(detail.myActiveRoomCode!, false)}
                        className="btn-tok btn-tok-ana px-3 py-1.5 text-xs"
                      >
                        {uiText('Masaya Geç', 'Go to board')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPairingAlertRoom(null)}
                        className="p-1.5 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
                        aria-label={uiText('Uyarıyı kapat', 'Dismiss alert')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {detail.myActiveRoomCode && (
                    <button
                      type="button"
                      onClick={() => onEnterRoom(detail.myActiveRoomCode!, false)}
                      className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4"
                    >
                      <Swords className="w-4 h-4" /> {uiText("Aktif Maçına Dön", "Return to game")}
                    </button>
                  )}

                  {(detail.status === 'upcoming' || detail.status === 'running') &&
                    (detail.isJoined ? (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={handleLeave}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-tehlike/50 text-xs font-semibold text-metin hover:text-tehlike transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {uiText("Turnuvadan Ayrıl", "Leave tournament")}
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {detail.isPrivate && (
                          <input
                            type="password"
                            value={joinPassword}
                            onChange={(e) => setJoinPassword(e.target.value)}
                            placeholder={uiText("Turnuva parolası", "Tournament password")}
                            className="px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                          />
                        )}
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleJoin}
                          className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4 disabled:opacity-50"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {profile ? uiText("Turnuvaya Katıl", "Join tournament") : uiText("Katılmak İçin Hesap Aç", "Sign up to join")}
                        </button>
                      </div>
                    ))}

                  <button
                    type="button"
                    onClick={copyShareUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin-soluk hover:text-metin transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-ana" /> {uiText("Kopyalandı", "Copied")}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> {uiText("Davet Linki", "Invite link")}
                      </>
                    )}
                  </button>

                  {canManage && (
                    <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                      {detail.status === 'upcoming' && (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleStartNow}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-safran text-safran-ustu text-xs font-bold hover:opacity-95 disabled:opacity-50"
                        >
                          <Play className="w-3.5 h-3.5" /> {uiText("Şimdi Başlat", "Start now")}
                        </button>
                      )}
                      {(detail.status === 'upcoming' || detail.status === 'running') && (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleCancel}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-tehlike/15 border border-tehlike/40 text-tehlike text-xs font-semibold hover:bg-tehlike/25 disabled:opacity-50"
                        >
                          {uiText("İptal Et", "Cancel")}
                        </button>
                      )}
                      {(profile?.role === 'admin' || detail.status === 'upcoming') && (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleDelete}
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                            confirmDelete
                              ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                              : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-tehlike'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {confirmDelete ? uiText("Silmeyi Onayla", "Confirm deletion") : uiText("Sil", "Delete")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4 items-start">
                {/* Canlı Sıralama */}
                <div className="kart overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 text-safran" />
                      {uiText("Puan Durumu (", "Standings (")}{detail.playerCount}/{detail.maxPlayers})
                    </span>
                    <span className="text-[11px] font-normal text-metin-soluk">
                      {detail.format === 'swiss' ? uiText("İsviçre (Buchholz)", "Swiss (Buchholz)") : uiText("Arena Puanlama", "Arena scoring")}
                    </span>
                  </div>
                  {detail.players.length === 0 ? (
                    <div className="p-6 text-center text-xs text-metin-soluk">
                      {uiText("Henüz katılımcı yok.", "No participants yet.")}
                    </div>
                  ) : (
                    <div className="divide-y divide-cizgi/60">
                      {detail.players.map((p, idx) => (
                        <div
                          key={p.userId}
                          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                            p.withdrawn ? 'opacity-50' : ''
                          } ${profile?.userId === p.userId ? 'bg-ana/10' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectPlayer(p.userId)}
                            className="flex items-center gap-2 min-w-0 text-left hover:underline"
                          >
                            <span className="font-mono font-bold text-metin-soluk w-5 tabular">
                              {idx + 1}.
                            </span>
                            <TitleBadge title={p.title} size="xs" />
                            <span className="font-semibold text-metin truncate">{p.handle}</span>
                            <span className="font-mono text-[11px] text-metin-soluk">
                              ({p.rating})
                            </span>
                            {p.streak >= 2 && (
                              <span
                                className="inline-flex items-center text-safran"
                                title={(isEnglish() ? `Streak ${p.streak} — next win earns 4 points` : `Seri: ${p.streak} — Sonraki galibiyet 4 puan`)}
                              >
                                <Flame className="w-3.5 h-3.5 fill-current" />
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-2.5 shrink-0 font-mono tabular">
                            <span className="text-[11px] text-metin-soluk">
                              {p.wins}/{p.draws}/{p.losses}
                            </span>
                            {detail.format === 'swiss' && (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-metin-soluk"
                                title={uiText("Buchholz Eşitlik Bozma", "Buchholz tiebreak")}
                              >
                                BH {(p.buchholz ?? 0).toFixed(1)}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded bg-zemin border border-cizgi font-extrabold text-ana">
                              {p.score}
                            </span>
                            {p.activeRoomCode && (
                              <button
                                type="button"
                                onClick={() => onEnterRoom(p.activeRoomCode!, true)}
                                className="p-1 rounded bg-[var(--bilgi-yuzey)] text-bilgi hover:opacity-80"
                                title={uiText("Maçı canlı izle", "Watch live")}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Eşleşmeler & Arena Kuralları */}
                <div className="space-y-3">
                  <div className="kart p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-metin flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5 text-ana" /> {uiText("Canlı & Son Maçlar", "Live and recent games")}
                      </div>
                      {detail.format === 'swiss' && availableRounds.length > 1 && (
                        <div className="flex flex-wrap gap-1 text-[10px] font-semibold">
                          <button
                            type="button"
                            onClick={() => setRoundFilter('all')}
                            className={`px-2 py-0.5 rounded-md border transition-colors ${
                              roundFilter === 'all'
                                ? 'bg-ana text-ana-ustu border-ana'
                                : 'bg-yuzey-2 text-metin-soluk border-cizgi hover:text-metin'
                            }`}
                          >
                            {uiText('Tümü', 'All')}
                          </button>
                          {availableRounds.map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setRoundFilter(r)}
                              className={`px-2 py-0.5 rounded-md border font-mono transition-colors ${
                                roundFilter === r
                                  ? 'bg-safran text-safran-ustu border-safran'
                                  : 'bg-yuzey-2 text-metin-soluk border-cizgi hover:text-metin'
                              }`}
                            >
                              {uiText(`Tur ${r}`, `R${r}`)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {visibleActiveGames.length === 0 && visibleRecentGames.length === 0 ? (
                      <div className="text-xs text-metin-soluk py-4 text-center">
                        {detail.activeGames.length === 0 && detail.recentGames.length === 0
                          ? uiText("Turnuva aktif olduğunda çevrimiçi oyuncular otomatik eşleştirilir.", "Online players are paired automatically when the tournament starts.")
                          : uiText("Bu turda eşleşme bulunmuyor.", "No pairings in this round.")}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {visibleActiveGames.map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-ana/10 border border-ana/35 text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {detail.format === 'swiss' && typeof g.round === 'number' && (
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-safran/15 text-safran shrink-0">
                                  {uiText(`Tur ${g.round}`, `R${g.round}`)}
                                </span>
                              )}
                              <span className="truncate font-medium">
                                {g.whiteHandle} <span className="text-metin-soluk">vs</span>{' '}
                                {g.blackHandle}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onEnterRoom(g.roomCode, true)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-ana text-ana-ustu text-[10px] font-bold shrink-0"
                            >
                              <Eye className="w-3 h-3" /> {uiText("İzle", "Watch")}
                            </button>
                          </div>
                        ))}
                        {visibleRecentGames.map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-zemin border border-cizgi text-xs"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {detail.format === 'swiss' && typeof g.round === 'number' && (
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-safran/15 text-safran shrink-0">
                                  {uiText(`Tur ${g.round}`, `R${g.round}`)}
                                </span>
                              )}
                              <span className="truncate text-metin">
                                {g.whiteHandle} <span className="text-metin-soluk">vs</span>{' '}
                                {g.blackHandle}
                              </span>
                            </div>
                            <span className="font-mono font-bold text-ana shrink-0">
                              {g.result || '*'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {detail.format === 'swiss' ? (
                    <div className="kart p-3.5 space-y-1.5 text-xs text-metin-soluk">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-metin">
                          {uiText("İsviçre (Swiss) Kuralları", "Swiss scoring rules")}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-safran">
                          {uiText(
                            `Tur ${detail.currentRound ?? 0} / ${detail.totalRounds ?? 5}`,
                            `Round ${detail.currentRound ?? 0} / ${detail.totalRounds ?? 5}`
                          )}
                        </span>
                      </div>
                      <div>{uiText("• Galibiyet:", "• Win:")} <span className="font-mono font-bold text-ana">{uiText("+1 puan", "+1 point")}</span></div>
                      <div>{uiText("• Beraberlik:", "• Draw:")} <span className="font-mono font-bold text-metin">{uiText("+0.5 puan", "+0.5 points")}</span></div>
                      <div>{uiText("• Mağlubiyet: 0 puan", "• Loss: 0 points")}</div>
                      <div>{uiText("• Bay (tek sayıda oyuncu): +1 puan", "• Bye (odd player count): +1 point")}</div>
                      <div>{uiText("• Eşitlik bozma: Buchholz puanı", "• Tie-break: Buchholz score")}</div>
                    </div>
                  ) : (
                    <div className="kart p-3.5 space-y-1.5 text-xs text-metin-soluk">
                      <div className="font-bold text-metin">{uiText("Arena Puanlama Kuralları", "Arena scoring rules")}</div>
                      <div>{uiText("• Galibiyet:", "• Win")} <span className="font-mono font-bold text-ana">{uiText("+2 puan", "+2 points")}</span></div>
                      <div>{uiText("• 2+ Üst Üste Galibiyet Serisi:", "• Winning streak of 2 or more")} <span className="font-mono font-bold text-safran">{uiText("+4 puan", "+4 points")}</span></div>
                      <div>{uiText("• Beraberlik:", "• Draw")} <span className="font-mono font-bold text-metin">{uiText("+1 puan", "+1 point")}</span> {uiText("(seriyi bozar)", "(breaks streak)")}</div>
                      <div>{uiText("• Mağlubiyet: 0 puan", "• Loss — 0 points")}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        ) : (
          /* Turnuva Listesi */
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-yuzey border border-cizgi text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilter('active')}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    filter === 'active'
                      ? 'bg-ana text-ana-ustu'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  {uiText("Aktif & Yaklaşan", "Live and upcoming")}
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('past')}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    filter === 'past'
                      ? 'bg-ana text-ana-ustu'
                      : 'text-metin-soluk hover:text-metin'
                  }`}
                >
                  {uiText("Tamamlanan", "Completed")}
                </button>
              </div>
            </div>

            {listError && !loadingList && (
              <div role="alert" className="kart p-4 text-center text-sm">
                {listError}
                <button type="button" className="ml-2 min-h-10 font-bold text-ana" onClick={refreshList}>
                  {uiText('Tekrar dene', 'Retry')}
                </button>
              </div>
            )}
            {loadingList && !filteredList.length ? (
              <div className="kart p-6 text-center text-sm text-metin-soluk" role="status">
                {uiText('Turnuvalar yükleniyor…', 'Loading tournaments…')}
              </div>
            ) : listError && !filteredList.length ? null : filteredList.length === 0 ? (
              <div className="kart p-8 text-center space-y-3">
                <img className="empty-scene" src="/art/lobby/arena.svg" alt="" width="400" height="160" />
                <div className="text-xs text-metin-soluk">
                  {filter === 'active'
                    ? uiText("Şu anda aktif veya yaklaşan turnuva yok.", "No live or upcoming tournaments.")
                    : uiText("Tamamlanmış turnuva kaydı bulunmuyor.", "No completed tournaments.")}
                </div>
                {filter === 'active' && (
                  <button
                    type="button"
                    onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
                    className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4"
                  >
                    <Plus className="w-3.5 h-3.5" /> {uiText("İlk Turnuvayı Oluştur", "Create the first tournament")}
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredList.map((t) => {
                  const meta = statusMeta(t.status);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedId(t.id)}
                      className="kart p-4 text-left space-y-3 hover:border-ana/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${meta.cls}`}
                            >
                              {meta.label}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-zemin border border-cizgi font-mono text-[10px] font-bold">
                              {t.timeKey}
                            </span>
                            {t.format === 'swiss' && (
                              <span className="px-2 py-0.5 rounded-full bg-safran/15 border border-safran/35 text-safran text-[10px] font-bold">
                                Swiss {t.currentRound ?? 0}/{t.totalRounds ?? 5}
                              </span>
                            )}
                            {t.isPrivate && <Lock className="w-3 h-3 text-safran" />}
                          </div>
                          <h3 className="font-bold text-sm text-metin truncate">{t.name}</h3>
                        </div>
                        <span className="text-[11px] font-mono text-metin-soluk shrink-0">
                          {t.durationMinutes} {uiText("dk", "min")}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-metin-soluk pt-2 border-t border-cizgi/60">
                        <span className="inline-flex items-center gap-1 font-mono tabular">
                          <Users className="w-3.5 h-3.5 text-ana" /> {t.playerCount}/{t.maxPlayers}
                        </span>
                        {t.status === 'upcoming' || t.status === 'running' ? (
                          <span className="inline-flex items-center gap-1 font-mono text-ana font-semibold tabular">
                            <Clock className="w-3.5 h-3.5" />
                            {t.status === 'upcoming'
                              ? (isEnglish() ? `Starts in ${formatCountdown(t.startsAt, nowMs)}` : `Başlar: ${formatCountdown(t.startsAt, nowMs)}`)
                              : (isEnglish() ? `Time left ${formatCountdown(t.endsAt, nowMs)}` : `Kalan: ${formatCountdown(t.endsAt, nowMs)}`)}
                          </span>
                        ) : t.winnerHandle ? (
                          <span className="font-semibold text-safran truncate">
                            🏆 {t.winnerHandle}
                          </span>
                        ) : (
                          <span>{uiText("İncele", "Review")}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Turnuva Oluşturma Modalı */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={uiText("Yeni Turnuva Oluştur", "New tournament")}
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-metin flex items-center gap-2">
                <Trophy className="w-4 h-4 text-ana" /> {uiText("Turnuva Oluştur", "Create tournament")}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-metin-soluk hover:text-metin"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {clubId && (
              <div className="px-3 py-2 rounded-xl bg-ana/10 border border-ana/35 text-xs text-ana font-medium flex items-center justify-between">
                <span>{uiText("Seçili kulüp için kulüp turnuvası açılıyor.", "Creating a tournament for the selected club.")}</span>
                <button
                  type="button"
                  onClick={() => setClubId(undefined)}
                  className="underline text-[11px]"
                >
                  {uiText("Kaldır", "Remove")}
                </button>
              </div>
            )}

            {createError && (
              <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
                {createError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">{uiText("Turnuva Adı *", "Tournament name *")}</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={60}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={uiText("Örn: Akşam 3+2 Arena", "e.g. Evening 3+2 Arena")}
                className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">{uiText("Açıklama (İsteğe bağlı)", "Description (optional)")}</label>
              <input
                type="text"
                maxLength={200}
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                placeholder={uiText("Kısa turnuva notu...", "Short description…")}
                className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{tr('tournaments.format')}</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormat('arena')}
                    className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      format === 'arena'
                        ? 'bg-ana text-ana-ustu border-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    Arena
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat('swiss')}
                    className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      format === 'swiss'
                        ? 'bg-safran text-safran-ustu border-safran'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {tr('tournaments.swiss')}
                  </button>
                </div>
              </div>

              {format === 'swiss' ? (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-metin">{tr('tournaments.rounds')}</label>
                  <select
                    value={totalRounds}
                    onChange={(e) => setTotalRounds(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                  >
                    {[3, 4, 5, 7].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-metin">{uiText("Turnuva Süresi", "Duration")}</label>
                  <select
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                  >
                    {[15, 30, 45, 60, 90].map((d) => (
                      <option key={d} value={d}>
                        {d} {uiText("dakika", "minutes")}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText("Tempo", "Time control")}</label>
                <select
                  value={timePresetKey}
                  onChange={(e) => setTimePresetKey(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                >
                  {TOURNAMENT_TIME_PRESETS.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText("Başlangıç", "Start time")}</label>
                <select
                  value={startDelayMinutes}
                  onChange={(e) => setStartDelayMinutes(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                >
                  <option value={0}>{uiText("Hemen Başlat (0 dk)", "Start now")}</option>
                  <option value={2}>{uiText("2 dakika sonra", "In 2 minutes")}</option>
                  <option value={5}>{uiText("5 dakika sonra", "In 5 minutes")}</option>
                  <option value={15}>{uiText("15 dakika sonra", "In 15 minutes")}</option>
                  <option value={30}>{uiText("30 dakika sonra", "In 30 minutes")}</option>
                  <option value={60}>{uiText("60 dakika sonra", "In 60 minutes")}</option>
                </select>
              </div>

              <div className="space-y-1 col-span-2">
                <label className="text-xs font-semibold text-metin">{uiText("Maks. Oyuncu", "Player limit")}</label>
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                >
                  {[8, 16, 32, 64].map((n) => (
                    <option key={n} value={n}>
                      {n} {uiText("oyuncu", "players")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <label className="flex items-center gap-2 text-xs font-semibold text-metin cursor-pointer">
                <input
                  type="checkbox"
                  checked={rated}
                  onChange={(e) => setRated(e.target.checked)}
                  className="accent-[var(--ana)] w-4 h-4"
                />
                {uiText("Puanlı Turnuva (ELO Etkili)", "Rated tournament (affects rating)")}
              </label>

              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={uiText("Şifre (isteğe bağlı)", "Password (optional)")}
                className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-xs font-semibold text-metin"
              >
                {uiText("Vazgeç", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={busyAction}
                className="btn-tok btn-tok-ana text-xs py-2 px-4 disabled:opacity-50"
              >
                {busyAction ? uiText("Oluşturuluyor...", "Creating…") : uiText("Oluştur ve Katıl", "Create and join")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
