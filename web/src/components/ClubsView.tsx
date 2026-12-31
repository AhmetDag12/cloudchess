import { SectionHeader } from './ui/SectionHeader';
import { PageHeader } from './ui/PageHeader';
import { CategoryIntro } from './CategoryIntro';
import { uiText } from '../i18n/language.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Eye,
  KeyRound,
  Link2,
  Lock,
  Megaphone,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Shield,
  Swords,
  Trash2,
  Trophy,
  UserMinus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { ClubDetail, ClubSummary, ClubWallPost, TimeControl, UserProfile } from '../../../shared/protocol';
import { useI18n } from '../i18n';
import { copyToClipboard } from '../utils/chessHelpers';
import { clubTournamentStatusKey, countOnlineMembers, sortClubMembers } from '../utils/clubSort';
import { StudioMenuIcon } from './MenuIcons';
import { TitleBadge } from './TitleBadge';

type ClubSortMode = 'members' | 'rating' | 'newest';

interface ClubsViewProps {
  profile: UserProfile | null;
  initialInviteCode?: string;
  onClearInitialInvite?: () => void;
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
  onUpdateClub?: (
    clubId: string,
    opts: { description?: string; isPrivate?: boolean; pinnedNotice?: string }
  ) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onRotateClubInvite?: (clubId: string) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onKickClubMember?: (
    clubId: string,
    targetUserId: string
  ) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onTransferClubOwner?: (
    clubId: string,
    targetUserId: string
  ) => Promise<{ ok: boolean; club?: ClubDetail; error?: string }>;
  onDeleteClub: (clubId: string) => Promise<{ ok: boolean; error?: string }>;
  onPostClubWall?: (
    clubId: string,
    text: string
  ) => Promise<{ ok: boolean; post?: ClubWallPost; wallPosts?: ClubWallPost[]; error?: string }>;
  onDeleteClubWall?: (
    clubId: string,
    postId: string
  ) => Promise<{ ok: boolean; wallPosts?: ClubWallPost[]; error?: string }>;
  onCreateClubTournament: (clubId: string) => void;
  onOpenTournament: (tournamentId: string) => void;
  onOpenSimul?: (simulId: string) => void;
  onSpectateRoom?: (roomCode: string) => void;
  onChallengeMember?: (userId: string, tc: TimeControl) => void;
  onSelectPlayer: (userId: string) => void;
  onOpenAccount: () => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function ClubsView({
  profile,
  initialInviteCode,
  onClearInitialInvite,
  fetchClubs,
  fetchClubDetail,
  onCreateClub,
  onJoinClub,
  onLeaveClub,
  onUpdateClub,
  onRotateClubInvite,
  onKickClubMember,
  onTransferClubOwner,
  onDeleteClub,
  onPostClubWall,
  onDeleteClubWall,
  onCreateClubTournament,
  onOpenTournament,
  onOpenSimul,
  onSpectateRoom,
  onChallengeMember,
  onSelectPlayer,
  onOpenAccount,
  onBack,
  onOpenSettings,
}: ClubsViewProps) {
  const { t } = useI18n();
  const [clubSearch, setClubSearch] = useState('');
  const [clubSort, setClubSort] = useState<ClubSortMode>('members');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSort, setMemberSort] = useState<'online' | 'rating'>('online');
  const [wallInput, setWallInput] = useState('');
  const [wallBusy, setWallBusy] = useState(false);
  const [clubs, setClubs] = useState<ClubSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ClubDetail | null>(null);
  const detailVersion = useRef(0);
  const listVersion = useRef(0);
  const [listError, setListError] = useState<string | null>(null);
  const clubQuery = clubSearch.trim().toLocaleLowerCase(uiText('tr', 'en'));
  const visibleClubs = useMemo(() => {
    const filtered = clubs.filter((c) =>
      `${c.name} ${c.tag}`.toLocaleLowerCase(uiText('tr', 'en')).includes(clubQuery)
    );
    return [...filtered].sort((a, b) => {
      if (clubSort === 'rating') return b.avgRating - a.avgRating || b.memberCount - a.memberCount;
      if (clubSort === 'newest') return b.createdAt - a.createdAt;
      return b.memberCount - a.memberCount || b.avgRating - a.avgRating;
    });
  }, [clubs, clubQuery, clubSort]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inviteCodeInput, setInviteCodeInput] = useState(initialInviteCode?.trim().toUpperCase() || '');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [confirmTransferId, setConfirmTransferId] = useState<string | null>(null);
  const [confirmKickId, setConfirmKickId] = useState<string | null>(null);

  // Kurucu Düzenleme Paneli
  const [editOpen, setEditOpen] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editNotice, setEditNotice] = useState('');
  const [editPrivate, setEditPrivate] = useState(false);

  // Kulüp Oluşturma Modalı
  const [createOpen, setCreateOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (initialInviteCode) {
      setInviteCodeInput(initialInviteCode.trim().toUpperCase());
      setSelectedId(null);
    }
  }, [initialInviteCode]);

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
      setConfirmRotate(false);
      setConfirmTransferId(null);
      setConfirmKickId(null);
      setEditOpen(false);
      return;
    }
    setConfirmDelete(false);
    setConfirmRotate(false);
    setConfirmTransferId(null);
    setConfirmKickId(null);
    setEditOpen(false);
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
    onClearInitialInvite?.();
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

  const openEditPanel = () => {
    if (!detail) return;
    setEditDesc(detail.description || '');
    setEditNotice(detail.pinnedNotice || '');
    setEditPrivate(detail.isPrivate);
    setEditOpen((v) => !v);
  };

  const handleSaveClub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !onUpdateClub) return;
    setBusy(true);
    setErrorMsg(null);
    const res = await onUpdateClub(detail.id, {
      description: editDesc,
      pinnedNotice: editNotice,
      isPrivate: editPrivate,
    });
    setBusy(false);
    if (!res.ok || !res.club) {
      setErrorMsg(res.error || uiText('Kulüp güncellenemedi.', 'Could not update club.'));
      return;
    }
    setDetail(res.club);
    setEditOpen(false);
    await loadList();
  };

  const handleRotateInvite = async () => {
    if (!detail || !onRotateClubInvite) return;
    if (!confirmRotate) {
      setConfirmRotate(true);
      return;
    }
    setConfirmRotate(false);
    setBusy(true);
    setErrorMsg(null);
    const res = await onRotateClubInvite(detail.id);
    setBusy(false);
    if (!res.ok || !res.club) {
      setErrorMsg(res.error || uiText('Davet kodu yenilenemedi.', 'Could not rotate invite code.'));
      return;
    }
    setDetail(res.club);
  };

  const handleKickMember = async (targetUserId: string) => {
    if (!detail || !onKickClubMember) return;
    if (confirmKickId !== targetUserId) {
      setConfirmKickId(targetUserId);
      setConfirmTransferId(null);
      return;
    }
    setConfirmKickId(null);
    setBusy(true);
    setErrorMsg(null);
    const res = await onKickClubMember(detail.id, targetUserId);
    setBusy(false);
    if (!res.ok || !res.club) {
      setErrorMsg(res.error || uiText('Üye çıkarılamadı.', 'Could not remove member.'));
      return;
    }
    setDetail(res.club);
    await loadList();
  };

  const handleTransferOwner = async (targetUserId: string) => {
    if (!detail || !onTransferClubOwner) return;
    if (confirmTransferId !== targetUserId) {
      setConfirmTransferId(targetUserId);
      setConfirmKickId(null);
      return;
    }
    setConfirmTransferId(null);
    setBusy(true);
    setErrorMsg(null);
    const res = await onTransferClubOwner(detail.id, targetUserId);
    setBusy(false);
    if (!res.ok || !res.club) {
      setErrorMsg(res.error || uiText('Kuruculuk devredilemedi.', 'Could not transfer ownership.'));
      return;
    }
    setDetail(res.club);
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

  const handleCopyInviteLink = async (code: string) => {
    const url = `${window.location.origin}/clubs?clubInvite=${encodeURIComponent(code)}`;
    if (await copyToClipboard(url)) {
      setCopiedShareLink(true);
      window.setTimeout(() => setCopiedShareLink(false), 1800);
    } else {
      window.prompt(uiText('Kulüp davet bağlantısını kopyala', 'Copy the club invite link'), url);
    }
  };

  const canManage =
    Boolean(detail && profile) &&
    (detail!.ownerUserId === profile!.userId || profile!.role === 'admin');

  const onlineCount = useMemo(
    () => (detail ? countOnlineMembers(detail.members) : 0),
    [detail]
  );

  const sortedMembers = useMemo(() => {
    if (!detail) return [];
    const base =
      memberSort === 'online'
        ? sortClubMembers(detail.members)
        : [...detail.members].sort((a, b) => b.rating - a.rating || a.joinedAt - b.joinedAt);
    const q = memberSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter((m) => m.handle.toLowerCase().includes(q));
  }, [detail, memberSort, memberSearch]);

  const handlePostWall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !onPostClubWall) return;
    const text = wallInput.trim();
    if (!text) return;
    setWallBusy(true);
    setErrorMsg(null);
    const res = await onPostClubWall(detail.id, text);
    setWallBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || uiText('Mesaj gönderilemedi.', 'Could not post message.'));
      return;
    }
    setWallInput('');
    if (res.wallPosts) {
      setDetail((prev) => (prev ? { ...prev, wallPosts: res.wallPosts } : prev));
    }
  };

  const handleDeleteWall = async (postId: string) => {
    if (!detail || !onDeleteClubWall) return;
    setWallBusy(true);
    setErrorMsg(null);
    const res = await onDeleteClubWall(detail.id, postId);
    setWallBusy(false);
    if (!res.ok) {
      setErrorMsg(res.error || uiText('Mesaj silinemedi.', 'Could not delete message.'));
      return;
    }
    if (res.wallPosts) {
      setDetail((prev) => (prev ? { ...prev, wallPosts: res.wallPosts } : prev));
    }
  };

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
          <PageHeader
            icon={<StudioMenuIcon name="clubs" className="w-4 h-4 text-ana shrink-0" />}
            title={selectedId && detail ? (
              <span className="line-clamp-2 [overflow-wrap:anywhere]">{`[${detail.tag}] ${detail.name}`}</span>
            ) : (
              <>
                <span className="sm:hidden">{t('nav.clubs')}</span>
                <span className="hidden sm:block">{t('clubs.title')}</span>
              </>
            )}
            description={<span className="hidden sm:block truncate">
              {selectedId && detail
                ? `${detail.memberCount} • Ø ${detail.avgRating} ELO • ${detail.ownerHandle}`
                : t('clubs.subtitle')}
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
              <span className="max-sm:sr-only">{t('clubs.create')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => (selectedId ? loadDetail(selectedId) : loadList())}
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
                    <h2 className="baslik-bolum">{detail.name}</h2>
                    {detail.description && (
                      <p className="text-xs text-metin-soluk">{detail.description}</p>
                    )}
                  </div>

                  {detail.inviteCode && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite(detail.inviteCode!)}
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
                      <button
                        type="button"
                        onClick={() => void handleCopyInviteLink(detail.inviteCode!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin-soluk hover:text-metin"
                        title={uiText('Davet bağlantısını kopyala', 'Copy invite link')}
                      >
                        {copiedShareLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-ana" /> {uiText('Link', 'Link')}
                          </>
                        ) : (
                          <>
                            <Link2 className="w-3.5 h-3.5" /> {uiText('Davet Linki', 'Share link')}
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {detail.pinnedNotice && (
                  <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-safran/10 border border-safran/35 text-xs text-metin">
                    <Megaphone className="w-4 h-4 text-safran shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="ust-etiket">
                        {uiText('Kulüp duyurusu', 'Club announcement')}
                      </div>
                      <p className="text-metin [overflow-wrap:anywhere]">{detail.pinnedNotice}</p>
                    </div>
                  </div>
                )}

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

                  {canManage && (
                    <div className="ml-auto flex flex-wrap items-center gap-1.5">
                      {onUpdateClub && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={openEditPanel}
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                            editOpen
                              ? 'bg-ana/15 border-ana text-ana'
                              : 'bg-yuzey-2 border-cizgi text-metin hover:border-ana/50'
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" /> {uiText('Düzenle', 'Edit')}
                        </button>
                      )}
                      {onRotateClubInvite && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRotateInvite()}
                          className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                            confirmRotate
                              ? 'bg-safran border-safran text-safran-ustu'
                              : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          {confirmRotate
                            ? uiText('Kodu Yenilemeyi Onayla', 'Confirm rotate')
                            : uiText('Kodu Yenile', 'Rotate code')}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteClub(detail.id)}
                        className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-50 ${
                          confirmDelete
                            ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                            : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-tehlike'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {confirmDelete ? uiText('Silmeyi Onayla', 'Confirm delete') : t('clubs.delete')}
                      </button>
                    </div>
                  )}
                </div>

                {canManage && editOpen && onUpdateClub && (
                  <form
                    onSubmit={handleSaveClub}
                    className="p-3.5 rounded-xl bg-zemin border border-cizgi space-y-3 text-xs"
                  >
                    <div className="font-bold text-metin flex items-center justify-between">
                      <span>{uiText('Kulüp Ayarları & Sabit Duyuru', 'Club Settings & Pinned Notice')}</span>
                      <button
                        type="button"
                        onClick={() => setEditOpen(false)}
                        className="text-metin-soluk hover:text-metin"
                        aria-label={uiText('Kapat', 'Close')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-metin-soluk">
                        {uiText('Açıklama', 'Description')}
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-metin-soluk">
                        {uiText('Sabit Duyuru (isteğe bağlı)', 'Pinned notice (optional)')}
                      </label>
                      <input
                        type="text"
                        maxLength={220}
                        value={editNotice}
                        onChange={(e) => setEditNotice(e.target.value)}
                        placeholder={uiText('Örn: Pazar 20:00 takım turnuvası!', 'e.g. Sunday 8 PM team battle!')}
                        className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-ana"
                      />
                    </div>
                    <label className="flex items-center gap-2 font-semibold text-metin cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editPrivate}
                        onChange={(e) => setEditPrivate(e.target.checked)}
                        className="accent-[var(--ana)] w-4 h-4"
                      />
                      {uiText('Özel kulüp (davet kodu gerekli)', 'Private club (invite code required)')}
                    </label>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditOpen(false)}
                        className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin font-semibold"
                      >
                        {uiText('Vazgeç', 'Cancel')}
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-tok btn-tok-ana px-3.5 py-1.5 text-xs disabled:opacity-50"
                      >
                        {uiText('Kaydet', 'Save')}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-start">
                {/* Üye Liderlik Tablosu */}
                <div className="kart overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-yuzey-2 border-b border-cizgi space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-ana" /> {t('clubs.members')} (
                        {detail.members.length}/50)
                        {onlineCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-ana/15 text-ana text-[10px] font-semibold">
                            {onlineCount} {uiText('çevrimiçi', 'online')}
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-1 font-normal">
                        <button
                          type="button"
                          onClick={() => setMemberSort('online')}
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                            memberSort === 'online'
                              ? 'bg-ana/15 border-ana text-ana'
                              : 'bg-zemin border-cizgi text-metin-soluk'
                          }`}
                        >
                          {uiText('Çevrimiçi', 'Online')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setMemberSort('rating')}
                          className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                            memberSort === 'rating'
                              ? 'bg-ana/15 border-ana text-ana'
                              : 'bg-zemin border-cizgi text-metin-soluk'
                          }`}
                        >
                          ELO
                        </button>
                      </div>
                    </div>
                    {detail.members.length > 5 && (
                      <input
                        type="search"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder={uiText('Üye ara...', 'Filter members…')}
                        aria-label={uiText('Üye ara', 'Filter members')}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-zemin border border-cizgi text-xs font-normal text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                      />
                    )}
                  </div>
                  <div className="divide-y divide-cizgi/60">
                    {sortedMembers.length === 0 ? (
                      <div className="p-4 text-center text-xs text-metin-soluk">
                        {uiText('Eşleşen üye yok.', 'No matching members.')}
                      </div>
                    ) : (
                      sortedMembers.map((m, idx) => {
                        const isSelf = profile?.userId === m.userId;
                        return (
                          <div
                            key={m.userId}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-yuzey-2/60 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => onSelectPlayer(m.userId)}
                              className="flex-1 flex items-center justify-between gap-2 min-w-0 text-left"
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
                            <div className="flex items-center gap-1 shrink-0">
                              {m.activeRoomCode && onSpectateRoom && (
                                <button
                                  type="button"
                                  onClick={() => onSpectateRoom(m.activeRoomCode!)}
                                  title={uiText('Canlı maçı izle', 'Watch live')}
                                  aria-label={uiText(`${m.handle} maçını izle`, `Watch ${m.handle}`)}
                                  className="px-1.5 py-1 rounded-md bg-[var(--bilgi-yuzey)] border border-[var(--bilgi-cizgi)] text-bilgi hover:opacity-85"
                                >
                                  <Eye className="w-3 h-3" />
                                </button>
                              )}
                              {!isSelf && m.online && onChallengeMember && profile && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChallengeMember(m.userId, { initialMs: 300_000, incrementMs: 3_000 })
                                  }
                                  title={uiText('5+3 maça davet et', 'Challenge to 5+3')}
                                  aria-label={uiText(`${m.handle} oyuncusuna meydan oku`, `Challenge ${m.handle}`)}
                                  className="px-1.5 py-1 rounded-md bg-safran/15 border border-safran/40 text-safran hover:bg-safran/25"
                                >
                                  <Swords className="w-3 h-3" />
                                </button>
                              )}
                              {canManage && m.role !== 'owner' && (
                                <>
                                  {onTransferClubOwner && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => void handleTransferOwner(m.userId)}
                                      title={uiText('Kuruculuğu devret', 'Transfer ownership')}
                                      aria-label={uiText(`${m.handle} kullanıcısına kuruculuğu devret`, `Transfer ownership to ${m.handle}`)}
                                      className={`px-1.5 py-1 rounded-md border text-[10px] font-semibold transition-colors ${
                                        confirmTransferId === m.userId
                                          ? 'bg-safran border-safran text-safran-ustu'
                                          : 'bg-yuzey border-cizgi text-metin-soluk hover:text-safran'
                                      }`}
                                    >
                                      {confirmTransferId === m.userId ? (
                                        uiText('Devret?', 'Confirm?')
                                      ) : (
                                        <Crown className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}
                                  {onKickClubMember && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => void handleKickMember(m.userId)}
                                      title={uiText('Üyeyi çıkar', 'Remove member')}
                                      aria-label={uiText(`${m.handle} üyesini çıkar`, `Remove ${m.handle}`)}
                                      className={`px-1.5 py-1 rounded-md border text-[10px] font-semibold transition-colors ${
                                        confirmKickId === m.userId
                                          ? 'bg-tehlike border-tehlike text-tehlike-ustu'
                                          : 'bg-yuzey border-cizgi text-metin-soluk hover:text-tehlike'
                                      }`}
                                    >
                                      {confirmKickId === m.userId ? (
                                        uiText('Çıkar?', 'Kick?')
                                      ) : (
                                        <UserMinus className="w-3 h-3" />
                                      )}
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="space-y-4">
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
                                  {ct.timeKey} • {ct.format === 'swiss' ? 'Swiss' : ct.format === 'team_battle' ? uiText('Takım', 'Team') : 'Arena'} •{' '}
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

                  {/* Kulüp Simultaneleri */}
                  {detail.simuls && detail.simuls.length > 0 && (
                    <div className="kart p-3.5 space-y-2.5">
                      <div className="text-xs font-bold text-metin flex items-center gap-1.5">
                        <Swords className="w-3.5 h-3.5 text-ana" /> {uiText('Kulüp Simultaneleri', 'Club Simuls')}
                      </div>
                      <div className="space-y-2">
                        {detail.simuls.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => onOpenSimul?.(s.id)}
                            className="w-full p-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-left flex items-center justify-between gap-2 text-xs transition-colors"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-semibold text-metin truncate">{s.name}</div>
                              <div className="text-[11px] text-metin-soluk font-mono">
                                {s.hostHandle} • {s.boardCount}/{s.maxBoards} • {s.hostScore}–{s.challengerScore}
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-ana shrink-0">→</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Kulüp Duvarı */}
                  <div className="kart p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-metin flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-ana" /> {uiText('Kulüp Duvarı', 'Club Wall')}
                      </div>
                      <span className="text-[10px] font-mono text-metin-soluk">
                        {(detail.wallPosts ?? []).length}/30
                      </span>
                    </div>

                    {detail.isMember && onPostClubWall && (
                      <form onSubmit={handlePostWall} className="flex gap-1.5">
                        <input
                          type="text"
                          maxLength={280}
                          value={wallInput}
                          onChange={(e) => setWallInput(e.target.value)}
                          placeholder={uiText('Kulüp üyelerine mesaj yaz...', 'Post a note to the club wall…')}
                          aria-label={uiText('Kulüp duvarına mesaj yaz', 'Post to club wall')}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-zemin border border-cizgi text-xs text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                        />
                        <button
                          type="submit"
                          disabled={wallBusy || !wallInput.trim()}
                          className="px-3 py-1.5 rounded-xl bg-ana text-ana-ustu text-xs font-bold hover:bg-ana-hover disabled:opacity-45 inline-flex items-center gap-1 shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    )}

                    {(detail.wallPosts ?? []).length === 0 ? (
                      <div className="text-xs text-metin-soluk py-3 text-center">
                        {uiText('Henüz duvar mesajı yok.', 'No club wall messages yet.')}
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                        {(detail.wallPosts ?? []).map((post) => {
                          const canDeletePost = Boolean(
                            profile &&
                              (profile.role === 'admin' ||
                                detail.ownerUserId === profile.userId ||
                                post.userId === profile.userId)
                          );
                          return (
                            <div
                              key={post.id}
                              className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-1 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectPlayer(post.userId)}
                                  className="inline-flex items-center gap-1 font-semibold text-metin hover:underline min-w-0 truncate"
                                >
                                  <TitleBadge title={post.title} size="xs" />
                                  <span className="truncate">{post.handle}</span>
                                </button>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] font-mono text-metin-soluk">
                                    {new Date(post.createdAt).toLocaleDateString(uiText('tr-TR', 'en-US'))}
                                  </span>
                                  {canDeletePost && onDeleteClubWall && (
                                    <button
                                      type="button"
                                      disabled={wallBusy}
                                      onClick={() => void handleDeleteWall(post.id)}
                                      aria-label={uiText('Mesajı sil', 'Delete message')}
                                      className="p-1 rounded text-metin-soluk hover:text-tehlike transition-colors"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-metin/90 [overflow-wrap:anywhere]">{post.text}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="space-y-4">
            <CategoryIntro scene="team" label={t('nav.clubs')}
              heading={uiText('Takımını bul', 'Find your team')}>
              {clubs.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={clubSearch}
                    aria-label={uiText('Kulüp ara', 'Search clubs')}
                    placeholder={uiText('Kulüp adı veya etiketi', 'Club name or tag')}
                    onChange={(e) => setClubSearch(e.target.value)}
                  />
                  <select
                    value={clubSort}
                    onChange={(e) => setClubSort(e.target.value as ClubSortMode)}
                    aria-label={uiText('Kulüpleri sırala', 'Sort clubs')}
                    className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs font-semibold text-metin focus:outline-none focus:border-ana"
                  >
                    <option value="members">{uiText('Üye sayısı', 'Members')}</option>
                    <option value="rating">{uiText('Ort. ELO', 'Avg ELO')}</option>
                    <option value="newest">{uiText('En yeni', 'Newest')}</option>
                  </select>
                </div>
              )}
            </CategoryIntro>
            <form
              onSubmit={handleJoinByCode}
              className="join-strip kart p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between"
            >
              <SectionHeader title={t('clubs.joinByCodeTitle')} description={t('clubs.joinByCodeDesc')} />
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                <input
                  type="text"
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
                  maxLength={10}
                  aria-label={t('clubs.joinByCodeTitle')}
                  placeholder={uiText('Davet kodu', 'Invite code')}
                  className="min-w-0 flex-1 sm:flex-none sm:w-32 px-3 py-2 rounded-xl bg-zemin border border-cizgi font-mono text-xs uppercase text-center text-metin focus:outline-none focus:border-ana"
                />
                <button
                  type="submit"
                  disabled={busy || !inviteCodeInput.trim()}
                  className="min-h-11 px-3.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin disabled:opacity-45"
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
                <SectionHeader title={uiText('Kendi takımını kur', 'Start a team')} description={t('clubs.empty')} />
                <button
                  type="button"
                  onClick={() => (profile ? setCreateOpen(true) : onOpenAccount())}
                  className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" /> {t('clubs.create')}
                </button>
                {!profile && (
                  <p className="guest-gate">
                    {uiText('Kulüp kurmak için giriş gerekir.', 'Sign in to create a club.')}
                  </p>
                )}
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
                        <h3 className="baslik-alt">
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
          aria-label={uiText("Yeni kulüp oluştur", "Create a new club")}
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 bg-ortu backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-yuzey border border-cizgi rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="baslik-bolum flex items-center gap-2">
                <Shield className="w-4 h-4 text-ana" /> {uiText("Kulüp oluştur", "Create club")}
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
