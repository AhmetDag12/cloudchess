import { PageHeader } from './ui/PageHeader';
import { CategoryIntro } from './CategoryIntro';
import { copyToClipboard } from '../utils/chessHelpers';
import { uiText, isEnglish } from '../i18n/language.ts';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Swords,
  Trophy,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ClubSummary,
  SimulDetail,
  SimulSummary,
  TimeControl,
  TournamentDetail,
  TournamentFormat,
  TournamentSummary,
  UserProfile,
} from '../../../shared/protocol';
import type { CreateSimulPayload } from '../utils/hubApi';
import { useI18n } from '../i18n';
import { soundEngine } from '../audio/sounds';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';
import {
  collectRounds,
  filterByRound,
  filterTournamentList,
  shouldAlertPairing,
} from '../utils/tournamentRounds';
import { TOURNAMENT_TIME_PRESETS, formatCountdown, statusMeta } from './tournaments/helpers';
import { TournamentCreateModal } from './tournaments/TournamentCreateModal';
import { TournamentListCard } from './tournaments/TournamentListCard';
import { TournamentRulesCard } from './tournaments/TournamentRulesCard';
import { TournamentStandingsCard } from './tournaments/TournamentStandingsCard';

const SimulPanel = lazy(() =>
  import('./tournaments/SimulPanel').then((m) => ({ default: m.SimulPanel }))
);

interface TournamentsViewProps {
  profile: UserProfile | null;
  tournaments: TournamentSummary[];
  initialTournamentId?: string;
  initialSimulId?: string;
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
    allowBerserk?: boolean;
    teamClubIds?: string[];
    teamLeadersCount?: number;
  }) => Promise<{ ok: boolean; tournament?: TournamentDetail; error?: string }>;
  onJoinTournament: (
    id: string,
    password?: string,
    clubId?: string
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
  fetchClubs?: () => Promise<{ ok: boolean; clubs?: ClubSummary[]; error?: string }>;
  simuls?: SimulSummary[];
  fetchSimuls?: () => Promise<{ ok: boolean; simuls?: SimulSummary[]; error?: string }>;
  fetchSimulDetail?: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onCreateSimul?: (opts: CreateSimulPayload) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onJoinSimul?: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onLeaveSimul?: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onStartSimul?: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onCancelSimul?: (id: string) => Promise<{ ok: boolean; simul?: SimulDetail; error?: string }>;
  onEnterRoom: (roomCode: string, spectate: boolean) => void;
  onSelectPlayer: (userId: string) => void;
  onOpenAccount: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function TournamentsView({
  profile,
  tournaments,
  initialTournamentId,
  initialSimulId,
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
  fetchClubs,
  simuls = [],
  fetchSimuls,
  fetchSimulDetail,
  onCreateSimul,
  onJoinSimul,
  onLeaveSimul,
  onStartSimul,
  onCancelSimul,
  onEnterRoom,
  onSelectPlayer,
  onOpenAccount,
  onBack,
  onOpenSettings,
}: TournamentsViewProps) {
  const { t: tr } = useI18n();
  const [sectionTab, setSectionTab] = useState<'tournaments' | 'simuls'>(
    initialSimulId ? 'simuls' : 'tournaments'
  );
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
  const [joinClubId, setJoinClubId] = useState<string>('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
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
  const [clubs, setClubs] = useState<ClubSummary[]>([]);
  const [teamClubIds, setTeamClubIds] = useState<string[]>([]);
  const [teamLeadersCount, setTeamLeadersCount] = useState(4);
  const [allowBerserk, setAllowBerserk] = useState(true);
  const [createError, setCreateError] = useState<string | null>(null);

  const needsClubs = createOpen || sectionTab === 'simuls' || detail?.format === 'team_battle';
  useEffect(() => {
    if (!needsClubs || !fetchClubs) return;
    let alive = true;
    void fetchClubs().then((res) => {
      if (alive && res.ok && res.clubs) setClubs(res.clubs);
    });
    return () => {
      alive = false;
    };
  }, [needsClubs, fetchClubs]);

  const eligibleJoinClubs = useMemo(() => {
    if (!detail || detail.format !== 'team_battle' || !Array.isArray(detail.teamClubIds)) return [];
    return clubs.filter((c) => c.isMember && detail.teamClubIds!.includes(c.id));
  }, [clubs, detail]);

  useEffect(() => {
    if (eligibleJoinClubs.length === 1) {
      setJoinClubId(eligibleJoinClubs[0].id);
    } else if (eligibleJoinClubs.length > 1 && !eligibleJoinClubs.some((c) => c.id === joinClubId)) {
      setJoinClubId(eligibleJoinClubs[0].id);
    } else if (eligibleJoinClubs.length === 0) {
      setJoinClubId('');
    }
  }, [eligibleJoinClubs, joinClubId]);

  useEffect(() => {
    if (initialSimulId) {
      setSelectedId(null);
      setSectionTab('simuls');
    }
  }, [initialSimulId]);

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
      setConfirmLeave(false);
      setConfirmCancel(false);
      setConfirmDelete(false);
      setJoinPassword('');
      setJoinClubId('');
      return;
    }
    setConfirmLeave(false);
    setConfirmCancel(false);
    setConfirmDelete(false);
    void loadDetail(selectedId);
    return () => { detailVersion.current++; };
  }, [selectedId, loadDetail]);

  const selectedSummarySig = useMemo(() => {
    if (!selectedId) return '';
    const sum = tournaments.find((t) => t.id === selectedId);
    if (!sum) return '';
    return `${sum.status}:${sum.playerCount}:${sum.currentRound ?? 0}:${sum.winnerHandle ?? ''}`;
  }, [selectedId, tournaments]);
  const prevSummarySigRef = useRef('');
  useEffect(() => {
    if (!selectedId || !selectedSummarySig) {
      prevSummarySigRef.current = '';
      return;
    }
    if (prevSummarySigRef.current && prevSummarySigRef.current !== selectedSummarySig) {
      void loadDetail(selectedId, true);
    }
    prevSummarySigRef.current = selectedSummarySig;
  }, [selectedId, selectedSummarySig, loadDetail]);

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
    if (shouldAlertPairing(prevRoomCodeRef.current, curRoom, detail?.status)) {
      soundEngine.play('notify');
      setPairingAlertRoom(curRoom ?? null);
    } else if (!curRoom) {
      setPairingAlertRoom(null);
    }
    prevRoomCodeRef.current = curRoom;
  }, [detail?.id, detail?.status, detail?.myActiveRoomCode]);

  const availableRounds = useMemo(() => {
    if (!detail || detail.format !== 'swiss') return [];
    return collectRounds(detail.activeGames, detail.recentGames);
  }, [detail]);

  const visibleActiveGames = useMemo(() => {
    if (!detail) return [];
    return filterByRound(detail.activeGames, detail.format, roundFilter);
  }, [detail, roundFilter]);

  const visibleRecentGames = useMemo(() => {
    if (!detail) return [];
    return filterByRound(detail.recentGames, detail.format, roundFilter);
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

  const filteredList = useMemo(
    () => filterTournamentList(tournaments, filter),
    [tournaments, filter]
  );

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
    if (format === 'team_battle' && teamClubIds.length < 2) {
      setCreateError(uiText('Takım savaşı için en az 2 kulüp seçmelisiniz.', 'Select at least 2 clubs for a team battle.'));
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
      allowBerserk: format === 'swiss' ? false : allowBerserk,
      teamClubIds: format === 'team_battle' ? teamClubIds : undefined,
      teamLeadersCount: format === 'team_battle' ? teamLeadersCount : undefined,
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
    setTeamClubIds([]);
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
    const res = await onJoinTournament(
      detail.id,
      detail.isPrivate ? joinPassword : undefined,
      detail.format === 'team_battle' && joinClubId ? joinClubId : undefined
    );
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
    if (detail.status === 'running' && !confirmLeave) {
      setConfirmLeave(true);
      return;
    }
    setConfirmLeave(false);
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
    if (!confirmCancel) {
      setConfirmCancel(true);
      return;
    }
    setConfirmCancel(false);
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
          <PageHeader
            icon={<StudioMenuIcon name="tournaments" className="w-4 h-4 text-ana shrink-0" />}
            title={selectedId && detail ? (
              <span className="line-clamp-2 [overflow-wrap:anywhere]">{detail.name}</span>
            ) : (
              <>
                <span className="sm:hidden">{tr('nav.tournaments')}</span>
                <span className="hidden sm:block">{tr('tournaments.title')}</span>
              </>
            )}
            description={<span className="hidden sm:block truncate">
              {selectedId && detail
                ? (isEnglish() ? `${detail.timeKey} • ${detail.durationMinutes} min • ${detail.createdByHandle}` : `${detail.timeKey} • ${detail.durationMinutes} dk • ${detail.createdByHandle}`)
                : tr('tournaments.subtitle')}
            </span>}
          />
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
            aria-label={uiText("Yenile", "Refresh")}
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
            aria-label={uiText("Ayarlar", "Settings")}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto p-3 sm:p-5 space-y-4">
        {!selectedId && fetchSimuls && fetchSimulDetail && onCreateSimul && onJoinSimul && onLeaveSimul && onStartSimul && onCancelSimul && (
          <div className="choice-bar" role="group" aria-label={uiText('Etkinlik türü', 'Event type')}>
            <button
              type="button"
              aria-pressed={sectionTab === 'tournaments'}
              onClick={() => setSectionTab('tournaments')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                sectionTab === 'tournaments'
                  ? 'bg-ana text-ana-ustu border-ana'
                  : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {uiText('Arena / İsviçre', 'Arena / Swiss')}
            </button>
            <button
              type="button"
              aria-pressed={sectionTab === 'simuls'}
              onClick={() => setSectionTab('simuls')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                sectionTab === 'simuls'
                  ? 'bg-safran text-safran-ustu border-safran'
                  : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {uiText('Simultane', 'Simuls')} {simuls.length > 0 ? `(${simuls.length})` : ''}
            </button>
          </div>
        )}

        {sectionTab === 'simuls' && !selectedId && fetchSimuls && fetchSimulDetail && onCreateSimul && onJoinSimul && onLeaveSimul && onStartSimul && onCancelSimul ? (
          <Suspense fallback={<div className="kart p-8 text-center text-xs text-metin-soluk">{uiText('Yükleniyor...', 'Loading...')}</div>}>
            <SimulPanel
              profile={profile}
              simuls={simuls}
              clubs={clubs}
              initialSimulId={initialSimulId}
              fetchSimuls={fetchSimuls}
              fetchSimulDetail={fetchSimulDetail}
              onCreateSimul={onCreateSimul}
              onJoinSimul={onJoinSimul}
              onLeaveSimul={onLeaveSimul}
              onStartSimul={onStartSimul}
              onCancelSimul={onCancelSimul}
              onEnterRoom={onEnterRoom}
              onOpenAccount={onOpenAccount}
            />
          </Suspense>
        ) : selectedId ? (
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
                          : detail.format === 'team_battle'
                            ? uiText('Takım Savaşı', 'Team Battle')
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
                    <h2 className="baslik-bolum">{detail.name}</h2>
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
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                          confirmLeave
                            ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                            : 'bg-yuzey-2 border-cizgi hover:border-tehlike/50 text-metin hover:text-tehlike'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {confirmLeave
                          ? uiText('Ayrılmayı Onayla', 'Confirm leave')
                          : uiText("Turnuvadan Ayrıl", "Leave tournament")}
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {detail.format === 'team_battle' && eligibleJoinClubs.length > 1 && (
                          <select
                            value={joinClubId}
                            onChange={(e) => setJoinClubId(e.target.value)}
                            aria-label={uiText('Temsil edilecek kulüp', 'Club to represent')}
                            className="px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                          >
                            {eligibleJoinClubs.map((c) => (
                              <option key={c.id} value={c.id}>
                                [{c.tag}] {c.name}
                              </option>
                            ))}
                          </select>
                        )}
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
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                            confirmCancel
                              ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                              : 'bg-tehlike/15 border-tehlike/40 text-tehlike hover:bg-tehlike/25'
                          }`}
                        >
                          {confirmCancel ? uiText('İptali Onayla', 'Confirm cancel') : uiText("İptal Et", "Cancel")}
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
                <TournamentStandingsCard
                  detail={detail}
                  myUserId={profile?.userId}
                  onSelectPlayer={onSelectPlayer}
                  onEnterRoom={onEnterRoom}
                />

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
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => g.roomCode && onEnterRoom(g.roomCode, true)}
                            disabled={!g.roomCode}
                            className="w-full flex items-center justify-between gap-2 p-2 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 text-xs text-left transition-colors disabled:hover:border-cizgi"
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
                            <span className="inline-flex items-center gap-1.5 font-mono font-bold text-ana shrink-0">
                              <span>{g.result || '*'}</span>
                              {g.roomCode && <Eye className="w-3 h-3 text-metin-soluk" />}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <TournamentRulesCard
                    format={detail.format}
                    currentRound={detail.currentRound}
                    totalRounds={detail.totalRounds}
                    allowBerserk={detail.allowBerserk}
                  />
                </div>
              </div>
            </div>
          )
        ) : (
          /* Turnuva Listesi */
          <div className="space-y-4">
            <CategoryIntro scene="arena" label={uiText('Turnuva takvimi', 'Tournament schedule')}
              heading={filter === 'active' ? uiText('Sıradaki turnuvan', 'Your next tournament') : uiText('Turnuva sonuçları', 'Tournament results')}>
              <div className="choice-bar" role="group" aria-label={uiText('Turnuva durumu', 'Tournament status')}>
                <button
                  type="button"
                  aria-pressed={filter === 'active'}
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
                  aria-pressed={filter === 'past'}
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
            </CategoryIntro>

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
                <Trophy className="empty-scene" aria-hidden="true" />
                <div className="text-xs text-metin-soluk">
                  {filter === 'active'
                    ? uiText("Şu anda aktif veya yaklaşan turnuva yok.", "No live or upcoming tournaments.")
                    : uiText("Tamamlanmış turnuva kaydı bulunmuyor.", "No completed tournaments.")}
                </div>
                {filter === 'active' && (
                  <>
                    <button
                      type="button"
                      onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
                      className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4"
                    >
                      <Plus className="w-3.5 h-3.5" /> {uiText("İlk Turnuvayı Oluştur", "Create the first tournament")}
                    </button>
                    {!profile && (
                      <p className="guest-gate">
                        {uiText('Turnuva kurmak için giriş gerekir.', 'Sign in to create a tournament.')}
                      </p>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="event-directory grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredList.map((t) => (
                  <TournamentListCard
                    key={t.id}
                    tournament={t}
                    nowMs={nowMs}
                    onSelect={setSelectedId}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {createOpen && (
        <TournamentCreateModal
          clubId={clubId}
          onClearClubId={() => setClubId(undefined)}
          clubs={clubs}
          teamClubIds={teamClubIds}
          onToggleTeamClub={(cid) =>
            setTeamClubIds((prev) =>
              prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]
            )
          }
          teamLeadersCount={teamLeadersCount}
          onTeamLeadersCountChange={setTeamLeadersCount}
          allowBerserk={allowBerserk}
          onAllowBerserkChange={setAllowBerserk}
          createError={createError}
          busyAction={busyAction}
          nameInput={nameInput}
          onNameChange={setNameInput}
          descInput={descInput}
          onDescChange={setDescInput}
          format={format}
          onFormatChange={setFormat}
          totalRounds={totalRounds}
          onTotalRoundsChange={setTotalRounds}
          durationMinutes={durationMinutes}
          onDurationMinutesChange={setDurationMinutes}
          timePresetKey={timePresetKey}
          onTimePresetKeyChange={setTimePresetKey}
          startDelayMinutes={startDelayMinutes}
          onStartDelayMinutesChange={setStartDelayMinutes}
          maxPlayers={maxPlayers}
          onMaxPlayersChange={setMaxPlayers}
          rated={rated}
          onRatedChange={setRated}
          passwordInput={passwordInput}
          onPasswordChange={setPasswordInput}
          formatLabel={tr('tournaments.format')}
          swissLabel={tr('tournaments.swiss')}
          roundsLabel={tr('tournaments.rounds')}
          onSubmit={handleCreateSubmit}
          onClose={() => setCreateOpen(false)}
        />
      )}
    </div>
  );
}
