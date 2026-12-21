import { CategoryIntro } from './CategoryIntro';
import { uiText } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Trash2,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { ClubDetail, ClubSummary, UserProfile } from '../../../shared/protocol';
import { useI18n } from '../i18n';
import { copyToClipboard } from '../utils/chessHelpers';
import { clubTournamentStatusKey, countOnlineMembers, sortClubMembers } from '../utils/clubSort';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

interface ClubsViewProps {
  profile: UserProfile | null;
  fetchClubs: () => Promise<{ ok: boolean; clubs?: ClubSummary[]; error?: string }>;
  fetchClubDetail: (clubId: string) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onCreateClub: (opts: {
    name: string;
    tag: string;
    description?: string;
    isPrivate?: boolean;
  }) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onJoinClub: (opts: {
    clubId?: string;
    inviteCode?: string;
  }) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onLeaveClub: (clubId: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteClub: (clubId: string) => Promise<{ ok: boolean; error?: string }>;
  onCreateClubTournament: (clubId: string) => void;
  onOpenTournament: (tournamentId: string) => void;
  onSelectPlayer: (userId: string) => void;
  onOpenAccount: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function ClubsView({
  profile,
  fetchClubs,
  fetchClubDetail,
  onCreateClub,
  onJoinClub,
  onLeaveClub,
  onDeleteClub,
  onCreateClubTournament,
  onOpenTournament,
  onSelectPlayer,
  onOpenAccount,
  onBack,
  onOpenSettings,
}: ClubsViewProps) {
  const { t } = useI18n();
  const [clubSearch, setClubSearch] = useState('');
  const [clubs, setClubs] = useState<ClubSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ClubDetail | null>(null);
  const detailVersion = useRef(0);
  const listVersion = useRef(0);
  const [listError, setListError] = useState<string | null>(null);
  const clubQuery = clubSearch.trim().toLocaleLowerCase(uiText('tr', 'en'));
  const visibleClubs = clubs.filter(c =>
    `${c.name} ${c.tag}`.toLocaleLowerCase(uiText('tr', 'en')).includes(clubQuery));
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Kulüp Oluşturma Modalı
  const [createOpen, setCreateOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    const version = ++listVersion.current;
    const res = await fetchClubs();
    if (version !== listVersion.current) return;
    if (res.ok && res.clubs) {
      setClubs(res.clubs);
      setListError(null);
    } else {
      setListError(res.error || uiText('Kulüpler yüklenemedi.', 'Could not load clubs.'));
    }
    setLoadingList(false);
  }, [fetchClubs]);

  const loadDetail = useCallback(
    async (clubId: string) => {
      setLoadingDetail(true);
      const version = ++detailVersion.current;
      const res = await fetchClubDetail(clubId);
      if (version !== detailVersion.current) return;
      if (res.ok && res.club) {
        setDetail(res.club);
        setErrorMsg(null);
      } else {
        setErrorMsg(res.error || uiText("Kulüp detayı yüklenemedi.", "Could not load club details."));
      }
      setLoadingDetail(false);
    },
    [fetchClubDetail]
  );

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) {
      setLoadingDetail(false);
      setDetail(null);
      setConfirmDelete(false);
      return;
    }
    void loadDetail(selectedId);
    return () => { detailVersion.current++; };
  }, [selectedId, loadDetail]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    setCreateError(null);
    const res = await onCreateClub({
      name: nameInput.trim(),
      tag: tagInput.trim().toUpperCase(),
      description: descInput.trim() || undefined,
      isPrivate,
    });
    setBusy(false);
    if (!res.ok || !res.club) {
      setCreateError(res.error || uiText("Kulüp oluşturulamadı.", "Could not create club."));
      return;
    }
    setCreateOpen(false);
    setNameInput('');
    setTagInput('');
    setDescInput('');
    setIsPrivate(false);
    await loadList();
    setSelectedId(res.club.id);
    setDetail(res.club);
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onOpenAccount();
      return;
    }
    const code = inviteCodeInput.trim().toUpperCase();
    if (!code) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await onJoinClub({ inviteCode: code });
    setBusy(false);
    if (!res.ok || !res.club) {
      setErrorMsg(res.error || uiText("Davet kodu geçersiz.", "Invalid invitation code."));
      return;
    }
    setInviteCodeInput('');
    await loadList();
    setSelectedId(res.club.id);
    setDetail(res.club);
  };

  const handleJoinClub = async (clubId: string) => {
    if (!profile) {
      onOpenAccount();
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    const res = await onJoinClub({ clubId });
    setBusy(false);
    if (!res.ok || !res.club) {
      setErrorMsg(res.error || uiText("Kulübe katılınamadı.", "Could not join club."));
      return;
    }
    await loadList();
    if (selectedId === clubId) setDetail(res.club);
  };

  const handleLeaveClub = async (clubId: string) => {
    setBusy(true);
    const res = await onLeaveClub(clubId);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || uiText("Kulüpten ayrılınamadı.", "Could not leave club."));
      return;
    }
    await loadList();
    await loadDetail(clubId);
  };

  const handleDeleteClub = async (clubId: string) => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setBusy(true);
    const res = await onDeleteClub(clubId);
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || uiText("Kulüp silinemedi.", "Could not delete club."));
      return;
    }
    setSelectedId(null);
    setDetail(null);
    setConfirmDelete(false);
    await loadList();
  };

  const handleCopyInvite = async (code: string) => {
    if (await copyToClipboard(code)) {
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } else {
      window.prompt(uiText('Kulüp davet kodunu kopyala', 'Copy the club invite code'), code);
    }
  };

  const canDelete =
    Boolean(detail && profile) &&
    (detail!.ownerUserId === profile!.userId || profile!.role === 'admin');

  const onlineCount = useMemo(
    () => (detail ? countOnlineMembers(detail.members) : 0),
    [detail]
  );

  const sortedMembers = useMemo(
    () => (detail ? sortClubMembers(detail.members) : []),
    [detail]
  );

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="community-head flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => (selectedId ? setSelectedId(null) : onBack())}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={selectedId ? uiText("Kulüp listesine dön", "Back to clubs") : uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold flex items-center gap-1.5">
              <StudioMenuIcon name="clubs" className="w-4 h-4 text-ana shrink-0" />
              <span className="line-clamp-2 [overflow-wrap:anywhere]">
                {selectedId && detail ? `[${detail.tag}] ${detail.name}` : t('clubs.title')}
              </span>
            </h1>
            <p className="hidden sm:block text-[11px] text-metin-soluk truncate">
              {selectedId && detail
                ? `${detail.memberCount} • Ø ${detail.avgRating} ELO • ${detail.ownerHandle}`
                : t('clubs.subtitle')}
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
              <span className="max-sm:sr-only">{t('clubs.create')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => (selectedId ? loadDetail(selectedId) : loadList())}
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
        {errorMsg && (
          <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
            {errorMsg}
          </div>
        )}

        {selectedId ? (
          loadingDetail && !detail ? (
            <div className="kart p-8 text-center text-xs text-metin-soluk">{uiText("Kulüp yükleniyor...", "Loading club…")}</div>
          ) : !detail ? (
            <div className="kart p-6 text-center space-y-3">
              <p className="text-xs text-tehlike">{uiText("Kulüp yüklenemedi.", "Could not load club.")}</p>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="px-4 py-2 rounded-xl bg-yuzey-2 border border-cizgi text-xs font-semibold"
              >
                {uiText("Kulüp Listesine Dön", "Back to club list")}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="kart p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-ana/15 border border-ana/35 font-mono text-[11px] font-bold text-ana">
                        [{detail.tag}]
                      </span>
                      {detail.isPrivate && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-safran/15 border border-safran/35 text-safran text-[11px] font-semibold">
                          <Lock className="w-3 h-3" /> {t('clubs.privateClub')}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-zemin border border-cizgi font-mono text-[11px] text-metin-soluk tabular">
                        Ø {detail.avgRating} ELO
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-metin">{detail.name}</h2>
                    {detail.description && (
                      <p className="text-xs text-metin-soluk">{detail.description}</p>
                    )}
                  </div>

                  {detail.inviteCode && (
                    <button
                      type="button"
                      onClick={() => handleCopyInvite(detail.inviteCode!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-xs font-mono text-metin"
                      title={uiText("Davet kodunu kopyala", "Copy invite code")}
                    >
                      <KeyRound className="w-3.5 h-3.5 text-safran" />
                      <span>{detail.inviteCode}</span>
                      {copiedInvite ? (
                        <Check className="w-3.5 h-3.5 text-ana" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-metin-soluk" />
                      )}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {detail.isMember ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onCreateClubTournament(detail.id)}
                        className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4"
                      >
                        <Trophy className="w-3.5 h-3.5" /> {t('clubs.createTournament')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleLeaveClub(detail.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-tehlike/50 text-xs font-semibold text-metin hover:text-tehlike transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {t('clubs.leave')}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleJoinClub(detail.id)}
                      className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-2 px-4 disabled:opacity-50"
                    >
                      <Users className="w-3.5 h-3.5" />
                      {profile ? t('clubs.join') : uiText("Katılmak İçin Hesap Aç", "Sign up to join")}
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteClub(detail.id)}
                      className={`ml-auto inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                        confirmDelete
                          ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                          : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-tehlike'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {confirmDelete ? '✓' : t('clubs.delete')}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
                {/* Üye Liderlik Tablosu */}
                <div className="kart overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi flex items-center justify-between text-xs font-bold">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-ana" /> {t('clubs.members')} (
                      {detail.members.length}/50)
                      {onlineCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-ana/15 text-ana text-[10px] font-semibold">
                          {onlineCount} {uiText('çevrimiçi', 'online')}
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-normal text-metin-soluk">ELO</span>
                  </div>
                  <div className="divide-y divide-cizgi/60">
                    {sortedMembers.map((m, idx) => (
                      <button
                        key={m.userId}
                        type="button"
                        onClick={() => onSelectPlayer(m.userId)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-yuzey-2/60 text-left transition-colors"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-bold text-metin-soluk w-5 tabular">
                            {idx + 1}.
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              m.online ? 'bg-ana' : 'bg-cizgi'
                            }`}
                            title={m.online ? uiText("Çevrimiçi", "Online") : uiText("Çevrimdışı", "Offline")}
                          />
                          <TitleBadge title={m.title} size="xs" />
                          <span className="font-semibold text-metin truncate">{m.handle}</span>
                          {m.role === 'owner' && (
                            <Crown
                              className="w-3.5 h-3.5 text-safran shrink-0"
                              aria-label={uiText("Kulüp Kurucusu", "Club founder")}
                            />
                          )}
                        </span>
                        <span className="font-mono font-bold text-ana tabular shrink-0">
                          {m.rating}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Kulüp Turnuvaları */}
                <div className="kart p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-metin flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5 text-safran" /> {t('clubs.tournaments')}
                    </div>
                  </div>
                  {detail.tournaments.length === 0 ? (
                    <div className="text-xs text-metin-soluk py-5 text-center space-y-2.5">
                      <p>
                        {uiText(
                          'Bu kulüp için henüz turnuva açılmamış.',
                          'No club tournaments yet.'
                        )}
                      </p>
                      {detail.isMember && (
                        <button
                          type="button"
                          onClick={() => onCreateClubTournament(detail.id)}
                          className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs py-1.5 px-3.5"
                        >
                          <Trophy className="w-3.5 h-3.5" /> {t('clubs.createTournament')}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {detail.tournaments.map((ct) => {
                        const statusKey = clubTournamentStatusKey(ct.status);
                        const badge =
                          statusKey === 'running'
                            ? { label: uiText('Canlı', 'Live'), cls: 'bg-ana/15 text-ana' }
                            : statusKey === 'upcoming'
                              ? {
                                  label: uiText('Yaklaşan', 'Upcoming'),
                                  cls: 'bg-safran/15 text-safran',
                                }
                              : statusKey === 'cancelled'
                                ? {
                                    label: uiText('İptal', 'Canceled'),
                                    cls: 'bg-tehlike/15 text-tehlike',
                                  }
                                : {
                                    label: uiText('Bitti', 'Finished'),
                                    cls: 'bg-yuzey-2 text-metin-soluk',
                                  };
                        return (
                          <button
                            key={ct.id}
                            type="button"
                            onClick={() => onOpenTournament(ct.id)}
                            className="w-full p-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-left flex items-center justify-between gap-2 text-xs transition-colors"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                                <span className="font-semibold text-metin truncate">{ct.name}</span>
                              </div>
                              <div className="text-[11px] text-metin-soluk font-mono">
                                {ct.timeKey} • {ct.format === 'swiss' ? 'Swiss' : 'Arena'} •{' '}
                                {ct.playerCount}
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-ana shrink-0">→</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-4">
            <CategoryIntro scene="team" label={t('clubs.title')}
              heading={uiText('Takımını bul', 'Find your team')}>
              {clubs.length > 0 && <input type="search" value={clubSearch}
                aria-label={uiText('Kulüp ara', 'Search clubs')}
                placeholder={uiText('Kulüp adı veya etiketi', 'Club name or tag')}
                onChange={e => setClubSearch(e.target.value)} />}
            </CategoryIntro>
            <form
              onSubmit={handleJoinByCode}
              className="join-strip kart p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between"
            >
              <div className="text-xs">
                <div className="font-semibold text-metin">{t('clubs.joinByCodeTitle')}</div>
                <div className="text-[11px] text-metin-soluk">{t('clubs.joinByCodeDesc')}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  maxLength={10}
                  aria-label={t('clubs.joinByCodeTitle')}
                  placeholder={uiText('Davet kodu', 'Invite code')}
                  className="w-32 px-3 py-2 rounded-xl bg-zemin border border-cizgi font-mono text-xs uppercase text-center text-metin focus:outline-none focus:border-ana"
                />
                <button
                  type="submit"
                  disabled={busy || !inviteCodeInput.trim()}
                  className="px-3.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin disabled:opacity-45"
                >
                  {t('clubs.join')}
                </button>
              </div>
            </form>

            {/* Kulüp Listesi */}
            {listError && !loadingList && (
              <div role="alert" className="kart p-4 text-center text-sm">
                {listError}
                <button type="button" className="ml-2 min-h-10 font-bold text-ana" onClick={loadList}>
                  {uiText('Tekrar dene', 'Retry')}
                </button>
              </div>
            )}
            {loadingList && clubs.length === 0 ? (
              <div role="status" className="kart p-8 text-center text-xs text-metin-soluk">{uiText('Kulüpler yükleniyor…', 'Loading clubs…')}</div>
            ) : listError && clubs.length === 0 ? null : clubs.length === 0 ? (
              <div className="kart p-8 text-center space-y-3">
                <Plus className="empty-scene" aria-hidden="true" />
                <h2 className="text-lg font-bold">{uiText('Kendi takımını kur', 'Start a team')}</h2>
                <p className="text-xs text-metin-soluk">{t('clubs.empty')}</p>
                <button
                  type="button"
                  onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
                  className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> {t('clubs.create')}
                </button>
              </div>
            ) : (
              <div className="club-directory grid grid-cols-1 md:grid-cols-2 gap-3">
                {!visibleClubs.length && <div className="kart p-4 text-sm col-span-full">
                  <p role="status">{uiText('Eşleşen kulüp yok.', 'No matching clubs.')}</p>
                  <button className="text-ana font-bold min-h-11" onClick={() => setClubSearch('')}>
                    {uiText('Aramayı temizle', 'Clear search')}
                  </button>
                </div>}
                {visibleClubs.map((c) => (
                  <div
                    key={c.id}
                    className="relative kart p-4 space-y-3 hover:border-ana/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/35 font-mono text-[10px] font-bold text-ana">
                            [{c.tag}]
                          </span>
                          {c.isPrivate && <Lock className="w-3 h-3 text-safran" />}
                          {c.isMember && (
                            <span className="px-1.5 py-0.5 rounded bg-safran/15 border border-safran/35 text-[10px] font-bold text-safran">
                              {t('clubs.memberBadge')}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-metin">
                          <button type="button" className="club-title" onClick={() => setSelectedId(c.id)}>
                            {c.name}
                          </button>
                        </h3>
                        {c.description && (
                          <p className="text-[11px] text-metin-soluk line-clamp-2">
                            {c.description}
                          </p>
                        )}
                      </div>
                      <span className="font-mono text-xs text-ana font-bold shrink-0 tabular">
                        Ø {c.avgRating}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-metin-soluk pt-2 border-t border-cizgi/60">
                      <span className="inline-flex items-center gap-1 font-mono tabular">
                        <Users className="w-3.5 h-3.5 text-ana" /> {c.memberCount}{uiText("/50 üye", "/50 members")}
                      </span>
                      {c.isMember ? (
                        <span className="text-ana font-semibold">{uiText("Detaya Gir →", "View details →")}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleJoinClub(c.id)}
                          className="relative min-h-11 px-4 py-1 rounded-lg bg-ana/15 border border-ana/35 text-ana font-semibold hover:bg-ana/25"
                        >
                          {uiText("Katıl", "Join")}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Kulüp Oluşturma Modalı */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={uiText("Yeni Kulüp Oluştur", "Create a new club")}
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-metin flex items-center gap-2">
                <Shield className="w-4 h-4 text-ana" /> {uiText("Kulüp Oluştur", "Create club")}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-metin-soluk hover:text-metin"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
                {createError}
              </div>
            )}

            <div className="grid grid-cols-[1fr_110px] gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText("Kulüp Adı *", "Club name *")}</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder={uiText("Örn: Boğaziçi Satranç", "e.g. Riverside Chess")}
                  className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-metin">{uiText("Etiket *", "Tag *")}</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={6}
                  value={tagInput}
                  onChange={(e) =>
                    setTagInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  placeholder="BOUN"
                  className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi font-mono uppercase text-xs text-metin focus:outline-none focus:border-ana"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-metin">{uiText("Açıklama (İsteğe bağlı)", "Description (optional)")}</label>
              <input
                type="text"
                maxLength={160}
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                placeholder={uiText("Okul kulübü, arkadaş ligi vb.", "School club, friends’ league, etc.")}
                className="w-full px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-metin cursor-pointer">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="accent-[var(--ana)] w-4 h-4"
              />
              {uiText("Özel kulüp (yalnızca davet koduyla katılım)", "Private club (invite code required)")}
            </label>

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
                disabled={busy}
                className="btn-tok btn-tok-ana text-xs py-2 px-4 disabled:opacity-50"
              >
                {busy ? uiText("Oluşturuluyor...", "Creating…") : uiText("Oluştur", "Create")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
