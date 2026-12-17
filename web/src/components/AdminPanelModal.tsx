import { uiText, isEnglish } from '../i18n/language.ts';
import { SystemHealth } from './SystemHealth';
import { PLAYER_TITLES } from '../../../shared/protocol';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  Eye,
  Flag,
  Globe,
  KeyRound,
  Megaphone,
  MessageSquareOff,
  Plus,
  RefreshCw,
  Save,
  ScrollText,
  Search,
  Settings,
  Shield,
  Sliders,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AdminAuditEntry,
  AdminDashboardStats,
  AdminLiveRoomItem,
  AdminUserDetail,
  Color,
  FairPlayFlag,
  FairPlayStatus,
  ModerationReport,
  PlayerTitle,
  ReportStatus,
  SiteBannerTone,
  SiteConfig,
  UserProfile,
  UserStats,
} from '../../../shared/protocol';
import { TitleBadge } from './TitleBadge';

type AdminUserItem = UserProfile & { online: boolean; activeRoomCode?: string };
type AdminTab = 'system' | 'overview' | 'users' | 'rooms' | 'reports' | 'fairplay' | 'site' | 'audit';

const TITLE_OPTIONS: Array<PlayerTitle | ''> = ['', ...PLAYER_TITLES];

const TONE_LABELS: Record<SiteBannerTone, string> = {
  get info() { return uiText("Bilgi", "Info"); },
  get warning() { return uiText("Uyarı", "Warning"); },
  get success() { return uiText("Olumlu", "Positive"); },
  get danger() { return uiText("Kritik", "Critical"); },
};

const REPORT_CATEGORY_LABELS: Record<ModerationReport['category'], string> = {
  get cheating() { return uiText("Hile / Motor Şüphesi", "Suspected cheating"); },
  get abuse() { return uiText("Hakaret / Taciz", "Abuse or harassment"); },
  get stalling() { return uiText("Süre Sabotajı", "Stalling"); },
  get other() { return uiText("Diğer", "Other"); },
};

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  siteConfig: SiteConfig | null;
  systemRequest: React.ComponentProps<typeof SystemHealth>['request'];
  fetchStats: () => Promise<{ ok: boolean; stats?: AdminDashboardStats; error?: string }>;
  fetchReports: (status?: ReportStatus | 'all') => Promise<{
    ok: boolean;
    reports?: ModerationReport[];
    error?: string;
  }>;
  updateReport: (
    reportId: string,
    status: ReportStatus,
    resolutionNote?: string
  ) => Promise<{ ok: boolean; report?: ModerationReport; error?: string }>;
  deleteReport: (reportId: string) => Promise<{ ok: boolean; error?: string }>;
  bulkUpdateReports: (
    status: ReportStatus,
    onlyOpen?: boolean
  ) => Promise<{ ok: boolean; updatedCount?: number; error?: string }>;
  searchUsers: (query: string, filter: string, page: number) => Promise<{
    total?: number; pages?: number; page?: number;
    ok: boolean;
    users?: AdminUserItem[];
    error?: string;
  }>;
  getUserDetail: (targetUserId: string) => Promise<{
    ok: boolean;
    detail?: AdminUserDetail;
    error?: string;
  }>;
  createUser: (opts: {
    username: string;
    title?: PlayerTitle | null;
    rating?: number;
    role?: 'user' | 'mod';
  }) => Promise<{ ok: boolean; profile?: UserProfile; accountCode?: string; error?: string }>;
  editUser: (
    targetUserId: string,
    patch: {
      username?: string;
      title?: PlayerTitle | null;
      role?: 'user' | 'mod';
      rating?: number;
      rd?: number;
      resetRating?: boolean;
      stats?: Partial<UserStats>;
      resetStats?: boolean;
      clearGames?: boolean;
    }
  ) => Promise<{ ok: boolean; profile?: UserProfile; error?: string }>;
  moderateUser: (opts: {
    targetUserId: string;
    action:
      | 'mute'
      | 'unmute'
      | 'ban'
      | 'unban'
      | 'set_title'
      | 'revoke_sessions'
      | 'delete_account';
    durationMinutes?: number;
    reason?: string;
    title?: PlayerTitle | null;
  }) => Promise<{ ok: boolean; profile?: UserProfile; error?: string }>;
  readSiteConfig: () => Promise<SiteConfig | null>;
  fetchLiveRooms: (code: string) => Promise<{
    ok: boolean;
    rooms?: AdminLiveRoomItem[];
    error?: string;
  }>;
  roomAction: (
    roomCode: string,
    opts: {
      action:
        | 'abort'
        | 'force_result'
        | 'system_message'
        | 'clear_chat'
        | 'adjust_clock'
        | 'kick_player'
        | 'delete_listing';
      result?: '1-0' | '0-1' | '1/2-1/2' | '*';
      reason?: string;
      message?: string;
      side?: Color;
      deltaSeconds?: number;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  clearQueue: () => Promise<{ ok: boolean; clearedCount?: number; error?: string }>;
  purgeOpenRooms: () => Promise<{ ok: boolean; purgedCount?: number; error?: string }>;
  updateSiteConfig: (
    patch: Partial<SiteConfig>
  ) => Promise<{ ok: boolean; config?: SiteConfig; error?: string }>;
  broadcastNotice: (
    text: string,
    tone?: SiteBannerTone
  ) => Promise<{ ok: boolean; deliveredCount?: number; error?: string }>;
  fetchAuditLog: (
    limit?: number
  ) => Promise<{ ok: boolean; entries?: AdminAuditEntry[]; error?: string }>;
  onFetchFairPlayFlags?: (status?: FairPlayStatus | 'all') => Promise<{
    ok: boolean;
    flags?: FairPlayFlag[];
    error?: string;
  }>;
  onUpdateFairPlayFlag?: (
    flagId: string,
    status: FairPlayStatus
  ) => Promise<{ ok: boolean; flag?: FairPlayFlag; error?: string }>;
  onInspectPgn: (pgn: string, openingLabel?: string) => void;
  onSpectateRoom: (roomCode: string) => void;
}

export function AdminPanelModal({
  open,
  onClose,
  siteConfig,
  systemRequest,
  fetchStats,
  fetchReports,
  updateReport,
  deleteReport,
  bulkUpdateReports,
  searchUsers,
  getUserDetail,
  createUser,
  editUser,
  moderateUser,
  fetchLiveRooms,
  readSiteConfig,
  roomAction,
  clearQueue,
  purgeOpenRooms,
  updateSiteConfig,
  broadcastNotice,
  fetchAuditLog,
  onFetchFairPlayFlags,
  onUpdateFairPlayFlag,
  onInspectPgn,
  onSpectateRoom,
}: AdminPanelModalProps) {
  const [systemRevision, refreshSystem] = useState(0);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmKey, setConfirmKey] = useState<string | null>(null);

  // Özet
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastTone, setBroadcastTone] = useState<SiteBannerTone>('info');

  // Kullanıcılar
  const [roomLookup, setRoomLookup] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [userPage, setUserPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, page: 1 });
  const [auditQuery, setAuditQuery] = useState('');
  const [penalty, setPenalty] = useState<{ id: string; name: string; action: 'mute' | 'ban'; reason?: string } | null>(null);
  const requestId = useRef(0);
  const detailRequest = useRef(0);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newUserTitle, setNewUserTitle] = useState<PlayerTitle | ''>('');
  const [newUserRating, setNewUserRating] = useState('1500');
  const [newUserRole, setNewUserRole] = useState<'user' | 'mod'>('user');
  const [createdCredential, setCreatedCredential] = useState<{
    handle: string;
    accountCode: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Kullanıcı Detay & Düzenleme
  const [selectedDetail, setSelectedDetail] = useState<AdminUserDetail | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editTitle, setEditTitle] = useState<PlayerTitle | ''>('');
  const [editRole, setEditRole] = useState<'user' | 'mod'>('user');
  const [editRating, setEditRating] = useState('1500');
  const [editRd, setEditRd] = useState('350');
  const [editWins, setEditWins] = useState('0');
  const [editDraws, setEditDraws] = useState('0');
  const [editLosses, setEditLosses] = useState('0');
  const [editResetRating, setEditResetRating] = useState(false);
  const [editResetStats, setEditResetStats] = useState(false);
  const [editClearGames, setEditClearGames] = useState(false);

  // Odalar
  const [rooms, setRooms] = useState<AdminLiveRoomItem[]>([]);
  const [roomMessages, setRoomMessages] = useState<Record<string, string>>({});

  // Şikayetler
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [reportFilter, setReportFilter] = useState<ReportStatus | 'all'>('open');
  const [reports, setReports] = useState<ModerationReport[]>([]);

  // Fair Play
  const [fairPlayFilter, setFairPlayFilter] = useState<FairPlayStatus | 'all'>('pending');
  const [fairPlayFlags, setFairPlayFlags] = useState<FairPlayFlag[]>([]);

  // Site Ayarları Formu
  const [googleId, setGoogleId] = useState('');
  const [cfgSiteName, setCfgSiteName] = useState('CloudChess');
  const [cfgHeroTitle, setCfgHeroTitle] = useState('CloudChess');
  const [cfgHeroSubtitle, setCfgHeroSubtitle] = useState('');
  const [cfgBannerEnabled, setCfgBannerEnabled] = useState(false);
  const [cfgBannerTone, setCfgBannerTone] = useState<SiteBannerTone>('info');
  const [cfgBannerText, setCfgBannerText] = useState('');
  const [cfgMaintEnabled, setCfgMaintEnabled] = useState(false);
  const [cfgMaintMsg, setCfgMaintMsg] = useState(
    uiText("Sistem kısa süreli bakım modundadır.", "Brief maintenance in progress.")
  );
  const [cfgDisableReg, setCfgDisableReg] = useState(false);
  const [cfgDisableRooms, setCfgDisableRooms] = useState(false);
  const [cfgDisableQueue, setCfgDisableQueue] = useState(false);
  const [cfgDisableGuest, setCfgDisableGuest] = useState(false);
  const [cfgDisableChat, setCfgDisableChat] = useState(false);
  const [cfgMaxOpenRooms, setCfgMaxOpenRooms] = useState('3');
  const [cfgDefaultMin, setCfgDefaultMin] = useState('5');
  const [cfgDefaultInc, setCfgDefaultInc] = useState('3');

  // Denetim Kaydı
  const [auditEntries, setAuditEntries] = useState<AdminAuditEntry[]>([]);

  const visibleAudit = auditEntries.filter(entry =>
    [entry.action, entry.adminHandle, entry.target, entry.detail].join(' ').toLocaleLowerCase('tr')
      .includes(auditQuery.trim().toLocaleLowerCase('tr')));
  const clearFeedback = () => {
    setActionMsg(null);
    setErrorMsg(null);
  };

  const syncFormFromConfig = useCallback((cfg: SiteConfig) => {
    setGoogleId(cfg.googleClientId || '');
    setCfgSiteName(cfg.siteName);
    setCfgHeroTitle(cfg.heroTitle);
    setCfgHeroSubtitle(cfg.heroSubtitle || '');
    setCfgBannerEnabled(cfg.banner.enabled);
    setCfgBannerTone(cfg.banner.tone);
    setCfgBannerText(cfg.banner.text || '');
    setCfgMaintEnabled(cfg.maintenance.enabled);
    setCfgMaintMsg(cfg.maintenance.message || '');
    setCfgDisableReg(cfg.maintenance.disableRegistration);
    setCfgDisableRooms(cfg.maintenance.disableRoomCreation);
    setCfgDisableQueue(cfg.maintenance.disableMatchmaking);
    setCfgDisableGuest(cfg.maintenance.disableGuestPlay);
    setCfgDisableChat(cfg.maintenance.disableChat);
    setCfgMaxOpenRooms(String(cfg.maxOpenRoomsPerUser));
    setCfgDefaultMin(String(Math.max(1, Math.round(cfg.defaultTimeControl.initialMs / 60_000))));
    setCfgDefaultInc(String(Math.max(0, Math.round(cfg.defaultTimeControl.incrementMs / 1000))));
  }, []);

  const configLoaded = useRef(false);
  useEffect(() => {
    if (siteConfig && !configLoaded.current) {
      configLoaded.current = true;
      syncFormFromConfig(siteConfig);
    }
  }, [siteConfig, syncFormFromConfig]);

  const populateEditFields = (p: UserProfile) => {
    setEditUsername(p.username);
    setEditTitle(p.title ?? '');
    setEditRole(p.role === 'mod' ? 'mod' : 'user');
    setEditRating(String(p.rating.rating));
    setEditRd(String(p.rating.rd));
    setEditWins(String(p.stats.wins));
    setEditDraws(String(p.stats.draws));
    setEditLosses(String(p.stats.losses));
    setEditResetRating(false);
    setEditResetStats(false);
    setEditClearGames(false);
  };

  const loadTabData = useCallback(
    async (targetTab: AdminTab) => {
      const id = ++requestId.current;
      setLoading(true);
      setErrorMsg(null);
      try {
        if (targetTab === 'overview') {
          const res = await fetchStats();
          if (id !== requestId.current) return;
          if (res.ok && res.stats) setStats(res.stats);
          else if (res.error) setErrorMsg(res.error);
        } else if (targetTab === 'users') {
          const res = await searchUsers(userQuery.trim(), userFilter, userPage);
          if (id !== requestId.current) return;
          if (res.ok && res.users) {
            setUsers(res.users);
            setPagination({ total: res.total ?? res.users.length, page: res.page ?? 1, pages: res.pages ?? 1 });
          }
          else if (res.error) setErrorMsg(res.error);
        } else if (targetTab === 'rooms') {
          const res = await fetchLiveRooms(roomLookup);
          if (id !== requestId.current) return;
          if (res.ok && res.rooms) setRooms(res.rooms);
          else if (res.error) setErrorMsg(res.error);
        } else if (targetTab === 'reports') {
          const res = await fetchReports(reportFilter);
          if (id !== requestId.current) return;
          if (res.ok && res.reports) setReports(res.reports);
          else if (res.error) setErrorMsg(res.error);
        } else if (targetTab === 'fairplay') {
          if (onFetchFairPlayFlags) {
            const res = await onFetchFairPlayFlags(fairPlayFilter);
          if (id !== requestId.current) return;
            if (res.ok && res.flags) setFairPlayFlags(res.flags);
            else if (res.error) setErrorMsg(res.error);
          }
        } else if (targetTab === 'audit') {
          const res = await fetchAuditLog(500);
          if (id !== requestId.current) return;
          if (res.ok && res.entries) setAuditEntries(res.entries);
          else if (res.error) setErrorMsg(res.error);
        }
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [
      fetchStats,
      searchUsers,
      userQuery, userFilter, userPage,
      fetchLiveRooms, roomLookup,
      fetchReports,
      reportFilter,
      onFetchFairPlayFlags,
      fairPlayFilter,
      fetchAuditLog,
    ]
  );

  useEffect(() => {
    if (!open) return;
    setConfirmKey(null);
    const timer = setTimeout(() => void loadTabData(tab), tab === 'users' ? 220 : 0);
    return () => { clearTimeout(timer); requestId.current++; };
  }, [open, tab, reportFilter, fairPlayFilter, loadTabData]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (penalty) setPenalty(null);
        else if (selectedDetail) setSelectedDetail(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, selectedDetail, onClose, penalty]);

  if (!open) return null;

  const handleConfirmStep = (key: string, exec: () => void | Promise<void>) => {
    if (confirmKey === key) {
      setConfirmKey(null);
      void exec();
    } else {
      setConfirmKey(key);
    }
  };

  const handleBroadcast = async () => {
    const trimmed = broadcastText.trim();
    if (!trimmed) {
      setErrorMsg(uiText("Duyuru metni boş olamaz.", "Enter an announcement."));
      return;
    }
    clearFeedback();
    setLoading(true);
    try {
      const res = await broadcastNotice(trimmed, broadcastTone);
      if (res.ok) {
        setBroadcastText('');
        setActionMsg((isEnglish() ? `Sent to ${res.deliveredCount ?? 0} connections.` : `Canlı bildirim ${res.deliveredCount ?? 0} çevrimiçi bağlantıya iletildi.`));
      } else {
        setErrorMsg(res.error || uiText("Bildirim gönderilemedi.", "Could not send notification."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClearQueue = async () => {
    clearFeedback();
    const res = await clearQueue();
    if (res.ok) {
      setActionMsg((isEnglish() ? `Cleared queue (${res.clearedCount ?? 0} players).` : `Eşleştirme kuyruğu temizlendi (${res.clearedCount ?? 0} oyuncu).`));
      void loadTabData(tab);
    } else {
      setErrorMsg(res.error || uiText("Kuyruk temizlenemedi.", "Could not clear queue."));
    }
  };

  const handlePurgeOpenRooms = async () => {
    clearFeedback();
    const res = await purgeOpenRooms();
    if (res.ok) {
      setActionMsg((isEnglish() ? `Cleared waiting list (${res.purgedCount ?? 0} rooms).` : `Bekleyen açık oda listesi temizlendi (${res.purgedCount ?? 0} oda).`));
      void loadTabData(tab);
    } else {
      setErrorMsg(res.error || uiText("Açık odalar temizlenemedi.", "Could not clear rooms."));
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!newUsername.trim()) {
      setErrorMsg(uiText("Kullanıcı adı zorunludur.", "Username required."));
      return;
    }
    setLoading(true);
    try {
      const parsedRating = Number.parseInt(newUserRating, 10);
      const res = await createUser({
        username: newUsername.trim(),
        title: newUserTitle === '' ? null : newUserTitle,
        rating: Number.isFinite(parsedRating) ? parsedRating : 1500,
        role: newUserRole,
      });
      if (res.ok && res.profile && res.accountCode) {
        setCreatedCredential({ handle: res.profile.handle, accountCode: res.accountCode });
        setCopiedCode(false);
        setNewUsername('');
        setNewUserTitle('');
        setNewUserRating('1500');
        setNewUserRole('user');
        setActionMsg((isEnglish() ? `Created account for ${res.profile.handle}.` : `${res.profile.handle} hesabı oluşturuldu.`));
        void loadTabData('users');
      } else {
        setErrorMsg(res.error || uiText("Kullanıcı oluşturulamadı.", "Could not create user."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenUserDetail = async (uid: string) => {
    clearFeedback();
    setConfirmKey(null);
    setLoading(true);
    try {
      const seq = ++detailRequest.current;
      const res = await getUserDetail(uid);
      if (seq !== detailRequest.current) return;
      if (res.ok && res.detail) {
        setSelectedDetail(res.detail);
        document.getElementById('admin-content')?.scrollTo({ top: 0 });
        populateEditFields(res.detail.profile);
      } else {
        setErrorMsg(res.error || uiText("Kullanıcı detayı alınamadı.", "Could not load user."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail) return;
    if ((editResetRating || editResetStats || editClearGames) &&
        !window.confirm(selectedDetail.profile.handle + uiText(" için seçili veriler sıfırlanacak. Devam edilsin mi?", " will have the selected data reset. Continue?"))) return;
    clearFeedback();
    setLoading(true);
    try {
      const patch: Parameters<typeof editUser>[1] = {
        username: editUsername.trim() || undefined,
        title: editTitle === '' ? null : editTitle,
        resetRating: editResetRating,
        resetStats: editResetStats,
        clearGames: editClearGames,
      };
      if (selectedDetail.profile.role !== 'admin') {
        patch.role = editRole;
      }
      if (!editResetRating) {
        const r = Number.parseInt(editRating, 10);
        const rd = Number.parseInt(editRd, 10);
        if (Number.isFinite(r)) patch.rating = r;
        if (Number.isFinite(rd)) patch.rd = rd;
      }
      if (!editResetStats) {
        const w = Number.parseInt(editWins, 10);
        const d = Number.parseInt(editDraws, 10);
        const l = Number.parseInt(editLosses, 10);
        patch.stats = {
          ...(Number.isFinite(w) ? { wins: Math.max(0, w) } : {}),
          ...(Number.isFinite(d) ? { draws: Math.max(0, d) } : {}),
          ...(Number.isFinite(l) ? { losses: Math.max(0, l) } : {}),
        };
      }
      // Never overwrite live game results when editing an unrelated field.
      const original = selectedDetail.profile;
      if (patch.username === original.username) delete patch.username;
      if (patch.title === (original.title ?? null)) delete patch.title;
      if (patch.role === original.role) delete patch.role;
      if (patch.rating === original.rating.rating) delete patch.rating;
      if (patch.rd === original.rating.rd) delete patch.rd;
      if (patch.stats) {
        for (const field of ['wins', 'draws', 'losses'] as const)
          if (patch.stats[field] === original.stats[field]) delete patch.stats[field];
        if (!Object.keys(patch.stats).length) delete patch.stats;
      }
      const res = await editUser(selectedDetail.profile.userId, patch);
      if (res.ok && res.profile) {
        setActionMsg((isEnglish() ? `Updated profile for ${res.profile.handle}.` : `${res.profile.handle} profili güncellendi.`));
        const refreshed = await getUserDetail(res.profile.userId);
        if (refreshed.ok && refreshed.detail) {
          setSelectedDetail(refreshed.detail);
          populateEditFields(refreshed.detail.profile);
        }
        void loadTabData('users');
      } else {
        setErrorMsg(res.error || uiText("Kullanıcı güncellenemedi.", "Could not update user."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUserModeration = async (
    targetUserId: string,
    action:
      | 'mute'
      | 'unmute'
      | 'ban'
      | 'unban'
      | 'set_title'
      | 'revoke_sessions'
      | 'delete_account',
    extra?: { durationMinutes?: number; reason?: string; title?: PlayerTitle | null }
  ) => {
    clearFeedback();
    const res = await moderateUser({ targetUserId, action, ...extra });
    if (res.ok) {
      setActionMsg(
        action === 'delete_account'
          ? uiText("Kullanıcı hesabı kalıcı olarak silindi.", "Account permanently deleted.")
          : action === 'revoke_sessions'
            ? uiText("Kullanıcının tüm aktif oturumları sonlandırıldı.", "All user sessions ended.")
            : (isEnglish() ? `Action applied to ${res.profile?.handle || 'Kullanıcı'} (${action}).` : `${res.profile?.handle || 'Kullanıcı'} üzerinde işlem uygulandı (${action}).`)
      );
      if (action === 'delete_account') {
        setSelectedDetail(null);
      } else if (selectedDetail?.profile.userId === targetUserId) {
        const refreshed = await getUserDetail(targetUserId);
        if (refreshed.ok && refreshed.detail) {
          setSelectedDetail(refreshed.detail);
          populateEditFields(refreshed.detail.profile);
        }
      }
      void loadTabData(tab);
    } else {
      setErrorMsg(res.error || uiText("İşlem başarısız.", "Action failed."));
    }
  };

  const handleRoomCmd = async (
    roomCode: string,
    opts: Parameters<typeof roomAction>[1],
    successLabel: string
  ) => {
    clearFeedback();
    const confirmation = {
      abort: uiText("Maç iptal edilsin mi?", "Abort game?"),
      force_result: uiText("Maç ", "Game ") + opts.result + uiText(" sonucuyla bitirilsin mi?", " — confirm this result?"),
      kick_player: (opts.side === 'w' ? uiText("Beyaz", "White") : uiText("Siyah", "Black")) + uiText(" oyuncunun bağlantısı kesilsin mi?", " — disconnect player?"),
      clear_chat: uiText("Sohbet geçmişi silinsin mi?", "Clear chat history?"),
      delete_listing: uiText("Oda açık odalar listesinden kaldırılsın mı?", "Remove room from public list?"),
      system_message: '', adjust_clock: '',
    }[opts.action];
    if (confirmation && !window.confirm(roomCode + ' · ' + confirmation)) return;
    const res = await roomAction(roomCode, opts);
    if (res.ok) {
      setActionMsg(`${roomCode}: ${successLabel}`);
      if (opts.action === 'system_message') {
        setRoomMessages((prev) => ({ ...prev, [roomCode]: '' }));
      }
      void loadTabData('rooms');
    } else {
      setErrorMsg(res.error || uiText("Oda komutu başarısız.", "Room action failed."));
    }
  };

  const handleReportStatus = async (reportId: string, status: ReportStatus) => {
    clearFeedback();
    const res = await updateReport(reportId, status, notes[reportId]?.trim());
    if (res.ok) {
      setActionMsg(uiText("Şikayet durumu güncellendi.", "Report updated."));
      void loadTabData('reports');
    } else {
      setErrorMsg(res.error || uiText("Şikayet güncellenemedi.", "Could not update report."));
    }
  };

  const handleBulkReports = async (status: ReportStatus) => {
    clearFeedback();
    if (!window.confirm(status === 'resolved' ? uiText("Tüm açık şikayetler çözüldü olarak işaretlensin mi?", "Resolve all open reports?") : uiText("Tüm açık şikayetler kapatılsın mı?", "Close all open reports?"))) return;
    const res = await bulkUpdateReports(status, true);
    if (res.ok) {
      setActionMsg((isEnglish() ? `Updated ${res.updatedCount ?? 0} reports.` : `${res.updatedCount ?? 0} açık şikayet güncellendi.`));
      void loadTabData('reports');
    } else {
      setErrorMsg(res.error || uiText("Toplu güncelleme başarısız.", "Bulk update failed."));
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    clearFeedback();
    const res = await deleteReport(reportId);
    if (res.ok) {
      setActionMsg(uiText("Şikayet kaydı silindi.", "Report deleted."));
      void loadTabData('reports');
    } else {
      setErrorMsg(res.error || uiText("Şikayet silinemedi.", "Could not delete report."));
    }
  };

  const handleSaveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setLoading(true);
    try {
      const maxRooms = Math.max(1, Math.min(10, Number.parseInt(cfgMaxOpenRooms, 10) || 3));
      const min = Math.max(1, Math.min(120, Number.parseInt(cfgDefaultMin, 10) || 5));
      const inc = Math.max(0, Math.min(120, Number.parseInt(cfgDefaultInc, 10) || 0));
      const res = await updateSiteConfig({
        ...(googleId.trim() !== (siteConfig?.googleClientId || '') ? { googleClientId: googleId.trim() } : {}),
        siteName: cfgSiteName.trim() || 'CloudChess',
        heroTitle: cfgHeroTitle.trim() || 'CloudChess',
        heroSubtitle: cfgHeroSubtitle.trim(),
        banner: {
          enabled: cfgBannerEnabled,
          tone: cfgBannerTone,
          text: cfgBannerText.trim(),
        },
        maintenance: {
          enabled: cfgMaintEnabled,
          message: cfgMaintMsg.trim() || uiText("Sistem bakım modundadır.", "Maintenance in progress."),
          disableRegistration: cfgDisableReg,
          disableRoomCreation: cfgDisableRooms,
          disableMatchmaking: cfgDisableQueue,
          disableGuestPlay: cfgDisableGuest,
          disableChat: cfgDisableChat,
        },
        maxOpenRoomsPerUser: maxRooms,
        defaultTimeControl: {
          initialMs: min * 60_000,
          incrementMs: inc * 1000,
        },
      });
      if (res.ok && res.config) {
        syncFormFromConfig(res.config);
        setActionMsg(uiText("Site yapılandırması kaydedildi ve tüm oturumlara yayınlandı.", "Settings saved and sent to all sessions."));
      } else {
        setErrorMsg(res.error || uiText("Site yapılandırması kaydedilemedi.", "Could not save settings."));
      }
    } finally {
      setLoading(false);
    }
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof Activity }> = [
    { id: 'overview', label: uiText("Özet", "Overview"), icon: Activity },
    { id: 'system', label: uiText("Sistem", "System"), icon: Wrench },
    { id: 'users', label: uiText("Kullanıcılar", "Users"), icon: Users },
    { id: 'rooms', label: uiText("Odalar", "Rooms"), icon: Globe },
    { id: 'reports', label: uiText("Şikayetler", "Reports"), icon: Flag },
    { id: 'fairplay', label: 'Fair Play', icon: Eye },
    { id: 'site', label: uiText("Site Ayarları", "Site settings"), icon: Sliders },
    { id: 'audit', label: uiText("Denetim Kaydı", "Audit log"), icon: ScrollText },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={uiText("Süper Yönetici Merkezi", "Super admin center")}
    >
      <div className="bg-yuzey border border-cizgi rounded-2xl w-full max-w-5xl h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-metin">
        {/* Başlık */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi bg-zemin/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-safran text-safran-ustu flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-metin truncate">{uiText("Süper Yönetici Merkezi", "Super admin center")}</h2>
              <p className="text-[11px] text-metin-soluk truncate">
                {uiText("Site ayarları, bakım modu, kullanıcılar, canlı odalar ve denetim kaydı", "Site settings, maintenance, users, live rooms and audit log")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (tab === 'system') refreshSystem(n => n + 1);
                else if (tab === 'site') {
                  clearFeedback();
                  void readSiteConfig().then(cfg => {
                    if (cfg) syncFormFromConfig(cfg);
                    else setErrorMsg(uiText("Ayarlar alınamadı.", "Could not load settings."));
                  });
                }
                else void loadTabData(tab);
              }}
              className="p-2 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
              title={uiText("Yenile", "Refresh")}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
              aria-label={uiText("Kapat", "Close")}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sekmeler */}
        <div className="flex flex-wrap gap-1 px-2 sm:px-4 py-2 border-b border-cizgi bg-zemin/60">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                aria-pressed={active}
                type="button"
                onClick={() => {
                  clearFeedback();
                  setConfirmKey(null);
                  setTab(t.id);
                  document.getElementById('admin-content')?.scrollTo({ top: 0 });
                }}
                className={`inline-flex flex-auto justify-center items-center gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-2 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-safran text-safran-ustu'
                    : 'bg-yuzey-2 text-metin-soluk hover:text-metin border border-cizgi'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Geri bildirim çubukları */}
        {actionMsg && (
          <div className="px-4 py-2 bg-ana/15 border-b border-ana/35 text-xs text-metin flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-ana shrink-0" />
              {actionMsg}
            </span>
            <button
              type="button"
              onClick={() => setActionMsg(null)}
              className="text-metin-soluk hover:text-metin"
              aria-label={uiText("Bilgiyi kapat", "Dismiss info")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="px-4 py-2 bg-tehlike/15 border-b border-tehlike/40 text-xs text-tehlike flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="hover:opacity-80"
              aria-label={uiText("Hatayı kapat", "Dismiss error")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {penalty && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label={uiText("Yaptırımı onayla", "Confirm action")}>
            <form className="bg-yuzey text-metin p-4 rounded-2xl space-y-4 w-full max-w-sm border border-cizgi text-sm"
              onSubmit={e => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                const duration = Number(data.get('duration'));
                setPenalty(null);
                void handleUserModeration(penalty.id, penalty.action, {
                  durationMinutes: duration || undefined, reason: String(data.get('reason')).trim(),
                });
              }}>
              <h3 className="font-bold break-all">{penalty.name} · {penalty.action === 'ban' ? uiText("Yasaklama", "Ban") : uiText("Susturma", "Mute")}</h3>
              <label className="block">{uiText("Süre", "Time")}
                <select name="duration" autoFocus defaultValue="60" className="block w-full bg-zemin p-2 rounded-lg mt-1">
                  <option value="15">{uiText("15 dakika", "15 minutes")}</option><option value="60">{uiText("1 saat", "1 hour")}</option>
                  <option value="1440">{uiText("1 gün", "1 day")}</option><option value="10080">{uiText("7 gün", "7 days")}</option>
                  <option value="43200">{uiText("30 gün", "30 days")}</option>
                  {penalty.action === 'ban' && <option value="0">{uiText("Süresiz", "Indefinite")}</option>}
                </select>
              </label>
              <label className="block">{uiText("Gerekçe", "Reason")}
                <input name="reason" required pattern=".*\S.*" maxLength={120} defaultValue={penalty.reason?.slice(0,120)}
                  className="block w-full bg-zemin p-2 rounded-lg mt-1" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="p-2" onClick={() => setPenalty(null)}>{uiText("Vazgeç", "Cancel")}</button>
                <button className="bg-tehlike text-white rounded-lg p-2">{uiText("Onayla ve uygula", "Confirm and apply")}</button>
              </div>
            </form>
          </div>
        )}
        {/* İçerik */}
        <div id="admin-content" className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
          {tab === 'system' && <SystemHealth request={systemRequest} revision={systemRevision} />}
          {/* 1. ÖZET SEKMESİ */}
          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {[
                  { label: uiText("Toplam Hesap", "Total accounts"), val: stats?.totalUsers ?? '—', tone: 'text-metin' },
                  { label: uiText("Çevrimiçi Kullanıcı", "Online users"), val: stats?.onlineUsers ?? '—', tone: 'text-ana' },
                  { label: uiText("Aktif Odalar", "Active rooms"), val: stats?.activeRoomsCount ?? '—', tone: 'text-bilgi' },
                  { label: uiText("Açık Oda Listesi", "Open rooms"), val: stats?.openRoomsCount ?? '—', tone: 'text-metin' },
                  { label: uiText("Eşleştirme Kuyruğu", "Matchmaking queue"), val: stats?.queueCount ?? '—', tone: 'text-safran' },
                  { label: uiText("Açık Şikayet", "Open reports"), val: stats?.openReportsCount ?? '—', tone: 'text-tehlike' },
                  { label: uiText("Yasaklı Hesap", "Banned accounts"), val: stats?.bannedUsersCount ?? '—', tone: 'text-tehlike' },
                  { label: uiText("Moderatörler", "Moderators"), val: stats?.modUsersCount ?? '—', tone: 'text-bilgi' },
                  { label: uiText("Kayıtlı Maçlar", "Saved games"), val: stats?.totalGamesRecorded ?? '—', tone: 'text-metin' },
                  {
                    label: uiText("Bakım Modu", "Maintenance mode"),
                    val: stats?.maintenanceActive ? uiText("AÇIK", "ON") : 'KAPALI',
                    tone: stats?.maintenanceActive ? 'text-tehlike' : 'text-ana',
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-xl bg-zemin border border-cizgi p-3 space-y-1"
                  >
                    <div className="text-[11px] text-metin-soluk">{k.label}</div>
                    <div className={`text-xl font-mono font-extrabold tabular ${k.tone}`}>
                      {k.val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Hızlı Küresel Bildirim */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-metin">
                  <Megaphone className="w-4 h-4 text-safran" />
                  {uiText("Anlık Küresel Bildirim Gönder", "Broadcast notification")}
                </div>
                <p className="text-[11px] text-metin-soluk">
                  {uiText("Şu an bağlı tüm lobi ve masaüstü istemcilerinin ekranında sağ üstte anlık bildirim olarak görünür.", "Appears at the top right for all connected players.")}
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={broadcastTone}
                    onChange={(e) => setBroadcastTone(e.target.value as SiteBannerTone)}
                    className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin sm:w-28"
                  >
                    {(['info', 'warning', 'success', 'danger'] as SiteBannerTone[]).map((t) => (
                      <option key={t} value={t}>
                        {TONE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <input
                    value={broadcastText}
                    onChange={(e) => setBroadcastText(e.target.value)}
                    placeholder={uiText("Örn: 5 dakika içinde kısa sunucu güncellemesi yapılacaktır...", "e.g. A short update starts in five minutes…")}
                    maxLength={240}
                    className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                  />
                  <button
                    type="button"
                    onClick={handleBroadcast}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-bold shrink-0"
                  >
                    {uiText("Herkese Yayınla", "Broadcast to all")}
                  </button>
                </div>
              </div>

              {/* Acil Bakım Kısayolları */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-bold text-metin">{uiText("Hızlı Sistem Müdahalesi", "Quick actions")}</span>
                  <p className="text-[11px] text-metin-soluk">
                    {uiText("Kuyruğu veya bekleyen açık oda vitrinini tek tıkla sıfırlayın.", "Clear matchmaking or the waiting room list.")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmStep('overview-queue', handleClearQueue)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      confirmKey === 'overview-queue'
                        ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                        : 'bg-yuzey-2 text-metin border-cizgi hover:border-safran/60'
                    }`}
                  >
                    {confirmKey === 'overview-queue' ? uiText("Emin misiniz? Kuyruğu Sil", "Confirm clearing queue") : uiText("Kuyruğu Temizle", "Clear queue")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmStep('overview-rooms', handlePurgeOpenRooms)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      confirmKey === 'overview-rooms'
                        ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                        : 'bg-yuzey-2 text-metin border-cizgi hover:border-safran/60'
                    }`}
                  >
                    {confirmKey === 'overview-rooms'
                      ? uiText("Emin misiniz? Listeyi Sil", "Confirm clearing list")
                      : uiText("Bekleyen Odaları Temizle", "Clear waiting rooms")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. KULLANICILAR SEKMESİ */}
          {tab === 'users' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <div className="flex-1 min-w-[200px] flex gap-2">
                  <input
                    value={userQuery}
                    onChange={(e) => { setUserPage(1); setUserQuery(e.target.value); }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void loadTabData('users');
                    }}
                    placeholder={uiText("Ad, #etiket veya ID ara", "Search by name, tag or ID")}
                    className="flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin"
                  />
                  <button
                    type="button"
                    onClick={() => void loadTabData('users')}
                    className="px-3.5 py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5" />
                    {uiText("Ara", "Search")}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateUser((v) => !v);
                    setCreatedCredential(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-safran text-safran-ustu text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  {uiText("Yeni Hesap Oluştur", "New account")}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select aria-label={uiText("Kullanıcı filtresi", "User filter")} value={userFilter}
                  onChange={e => { setUserPage(1); setUserFilter(e.target.value); }}
                  className="rounded-lg border border-cizgi bg-zemin py-2 px-2 text-metin">
                  <option value="all">{uiText("Tümü · Reyting", "All · Rating")}</option>
                  <option value="recent">{uiText("Yeni kayıtlar", "New accounts")}</option>
                  <option value="titled">{uiText("Unvanlı oyuncular", "Titled players")}</option>
                  <option value="admin">{uiText("Yöneticiler", "Admins")}</option>
                  <option value="mod">{uiText("Moderatörler", "Moderators")}</option>
                  <option value="muted">{uiText("Susturulanlar", "Muted")}</option>
                  <option value="banned">{uiText("Yasaklılar", "Banned")}</option>
                </select>
                <span className="text-metin-soluk">{pagination.total} {uiText("hesap", "accounts")}</span>
                <div className="ml-auto flex items-center gap-2">
                  <button disabled={loading || pagination.page <= 1} className="p-2 bg-yuzey-2 rounded-lg disabled:opacity-40"
                    onClick={() => setUserPage(pagination.page - 1)}>{uiText("Önceki", "Previous")}</button>
                  <span>{pagination.page} / {pagination.pages}</span>
                  <button disabled={loading || pagination.page >= pagination.pages} className="p-2 bg-yuzey-2 rounded-lg disabled:opacity-40"
                    onClick={() => setUserPage(pagination.page + 1)}>{uiText("Sonraki", "Next")}</button>
                </div>
              </div>
              {showCreateUser && (
                <form
                  onSubmit={handleCreateUser}
                  className="rounded-xl bg-zemin border border-safran/40 p-3.5 space-y-3"
                >
                  <div className="text-xs font-bold text-metin flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-safran" /> {uiText("Yönetici Tarafından Hesap Oluştur", "Create account as admin")}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder={uiText("Kullanıcı adı", "Username")}
                      maxLength={20}
                      className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                    />
                    <select
                      value={newUserTitle}
                      onChange={(e) => setNewUserTitle(e.target.value as PlayerTitle | '')}
                      className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                    >
                      {TITLE_OPTIONS.map((t) => (
                        <option key={t || 'none'} value={t}>
                          {t === '' ? uiText("Unvan: Yok", "No title") : t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={100}
                      max={3500}
                      value={newUserRating}
                      onChange={(e) => setNewUserRating(e.target.value)}
                      placeholder={uiText("Başlangıç Elo (1500)", "Starting rating (1500)")}
                      className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin font-mono"
                    />
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as 'user' | 'mod')}
                      className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                    >
                      <option value="user">{uiText("Rol: Oyuncu", "Role — Player")}</option>
                      <option value="mod">{uiText("Rol: Moderatör", "Role — Moderator")}</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateUser(false)}
                      className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-xs text-metin-soluk"
                    >
                      {uiText("Vazgeç", "Cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-3.5 py-1.5 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold"
                    >
                      {uiText("Oluştur ve Kodu Al", "Create and get code")}
                    </button>
                  </div>

                  {createdCredential && (
                    <div className="rounded-xl bg-ana/15 border border-ana/40 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-metin">{createdCredential.handle}</span> {uiText("için tek seferlik giriş kodu:", "single-use sign-in code")}
                        <span className="ml-2 font-mono font-bold text-ana">
                          {createdCredential.accountCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(createdCredential.accountCode);
                          setCopiedCode(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yuzey border border-cizgi text-xs font-semibold"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-ana" /> {uiText("Kopyalandı", "Copied")}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> {uiText("Kodu Kopyala", "Copy code")}
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </form>
              )}

              {/* Seçili Kullanıcı Detay & Düzenleme Paneli */}
              {selectedDetail && (
                <div className="rounded-xl bg-zemin border border-ana/50 p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cizgi pb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <TitleBadge title={selectedDetail.profile.title} size="xs" />
                      <span className="font-mono font-bold text-sm text-metin">
                        {selectedDetail.profile.handle}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk">
                        ID: {selectedDetail.profile.userId}
                      </span>
                      {selectedDetail.profile.role !== 'user' && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran text-safran-ustu font-bold uppercase">
                          {selectedDetail.profile.role}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedDetail(null)}
                      className="text-xs px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
                    >
                      {uiText("Detayı Kapat", "Close details")}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">{uiText("Aktif Oturum", "Active sessions")}</span>
                      <span className="font-mono font-bold text-metin">
                        {selectedDetail.activeSessions}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">{uiText("Arkadaş / Engel", "Friends / Blocked")}</span>
                      <span className="font-mono font-bold text-metin">
                        {selectedDetail.friendsCount} / {selectedDetail.blockedCount}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">{uiText("Kayıtlı Maç", "Saved games")}</span>
                      <span className="font-mono font-bold text-metin">
                        {selectedDetail.recentGames.length}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">{uiText("Hakkındaki Şikayet", "Reports against user")}</span>
                      <span className="font-mono font-bold text-tehlike">
                        {selectedDetail.reportsAgainst.length}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-metin-soluk space-y-1">
                    <p>{uiText("Giriş yöntemi ·", "Sign-in method ·")} {selectedDetail.loginMethod === 'password' ? uiText("Şifre", "Password") : selectedDetail.loginMethod === 'google' ? 'Google' : uiText("Eski hesap kodu", "Old account code")}</p>
                    {selectedDetail.profile.banned && <p>{uiText("Yasak ·", "Ban ·")} {selectedDetail.profile.bannedUntil ? new Date(selectedDetail.profile.bannedUntil).toLocaleString('tr') : uiText("Süresiz", "Indefinite")} · {selectedDetail.profile.banReason}</p>}
                    {!!selectedDetail.reportsAgainst.length && <details>
                      <summary className="cursor-pointer text-safran">{uiText("Oyuncu hakkındaki şikayetler", "Reports against player")}</summary>
                      {selectedDetail.reportsAgainst.map(r => <p key={r.id} className="py-1 break-words">{r.reporterHandle} · {REPORT_CATEGORY_LABELS[r.category]} · {r.reason}</p>)}
                    </details>}
                  </div>
                  <form onSubmit={handleSaveUserEdit} className="space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">{uiText("Kullanıcı Adı", "Username")}</span>
                        <input
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          maxLength={20}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">{uiText("Unvan", "Title")}</span>
                        <select
                          aria-label={uiText("Unvan", "Title")}
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value as PlayerTitle | '')}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin"
                        >
                          {TITLE_OPTIONS.map((t) => (
                            <option key={t || 'none'} value={t}>
                              {t === '' ? uiText("Yok", "None") : t}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">{uiText("Yetki Rolü", "Role")}</span>
                        <select
                          value={selectedDetail.profile.role === 'admin' ? 'admin' : editRole}
                          disabled={selectedDetail.profile.role === 'admin'}
                          onChange={(e) => setEditRole(e.target.value as 'user' | 'mod')}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin disabled:opacity-50"
                        >
                          {selectedDetail.profile.role === 'admin' && <option value="admin">{uiText("Yönetici", "Admin")}</option>}
                          <option value="user">{uiText("Oyuncu (user)", "Player (user)")}</option>
                          <option value="mod">{uiText("Moderatör (mod)", "Moderator (mod)")}</option>
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <label className="space-y-1">
                          <span className="text-[11px] text-metin-soluk">Elo</span>
                          <input
                            type="number"
                            value={editRating}
                            disabled={editResetRating}
                            onChange={(e) => setEditRating(e.target.value)}
                            className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-metin-soluk">RD</span>
                          <input
                            type="number"
                            value={editRd}
                            disabled={editResetRating}
                            onChange={(e) => setEditRd(e.target.value)}
                            className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs items-center">
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">{uiText("Galibiyet", "Win")}</span>
                        <input
                          type="number"
                          value={editWins}
                          disabled={editResetStats}
                          onChange={(e) => setEditWins(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">{uiText("Berabere", "Draw")}</span>
                        <input
                          type="number"
                          value={editDraws}
                          disabled={editResetStats}
                          onChange={(e) => setEditDraws(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">{uiText("Mağlubiyet", "Loss")}</span>
                        <input
                          type="number"
                          value={editLosses}
                          disabled={editResetStats}
                          onChange={(e) => setEditLosses(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-metin cursor-pointer pt-4">
                        <input
                          type="checkbox"
                          checked={editResetRating}
                          onChange={(e) => setEditResetRating(e.target.checked)}
                          className="accent-[var(--ana)]"
                        />
                        {uiText("Puanı Sıfırla", "Reset rating")}
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-metin cursor-pointer pt-4">
                        <input
                          type="checkbox"
                          checked={editResetStats}
                          onChange={(e) => setEditResetStats(e.target.checked)}
                          className="accent-[var(--ana)]"
                        />
                        {uiText("İstatistiği Sıfırla", "Reset stats")}
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-tehlike cursor-pointer pt-4">
                        <input
                          type="checkbox"
                          checked={editClearGames}
                          onChange={(e) => setEditClearGames(e.target.checked)}
                          className="accent-[var(--tehlike)]"
                        />
                        {uiText("Maçları Sil", "Delete games")}
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {selectedDetail.profile.role !== 'admin' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void handleUserModeration(
                                  selectedDetail.profile.userId,
                                  'revoke_sessions'
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-medium hover:border-safran/60 inline-flex items-center gap-1"
                            >
                              <KeyRound className="w-3 h-3 text-safran" />
                              {uiText("Oturumları Düşür", "Revoke sessions")}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleConfirmStep(
                                  `del-user-${selectedDetail.profile.userId}`,
                                  () =>
                                    handleUserModeration(
                                      selectedDetail.profile.userId,
                                      'delete_account'
                                    )
                                )
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border ${
                                confirmKey === `del-user-${selectedDetail.profile.userId}`
                                  ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                                  : 'bg-tehlike/15 text-tehlike border-tehlike/40 hover:bg-tehlike/25'
                              }`}
                            >
                              <Trash2 className="w-3 h-3" />
                              {confirmKey === `del-user-${selectedDetail.profile.userId}`
                                ? uiText("Onayla: Hesabı Sil!", "Confirm account deletion")
                                : uiText("Hesabı Sil", "Delete account")}
                            </button>
                          </>
                        )}
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-4 py-1.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {uiText("Değişiklikleri Kaydet", "Save changes")}
                      </button>
                    </div>
                  </form>

                  {selectedDetail.recentGames.length > 0 && (
                    <div className="pt-2 border-t border-cizgi space-y-1.5">
                      <div className="text-[11px] font-bold text-metin-soluk">
                        {uiText("Son Bulut Maçları", "Recent cloud games")}
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {selectedDetail.recentGames.slice(0, 6).map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-[11px]"
                          >
                            <span className="truncate font-mono">
                              {g.white.handle || g.white.name} vs {g.black.handle || g.black.name} •{' '}
                              <b>{g.result}</b>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onInspectPgn(g.pgn, g.opening);
                              }}
                              className="px-2 py-0.5 rounded bg-[var(--bilgi-yuzey)] text-bilgi font-semibold shrink-0"
                            >
                              {uiText("İncele", "Review")}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Kullanıcı Listesi */}
              <div className="space-y-2">
                {users.length === 0 && !loading && (
                  <p className="text-center text-xs text-metin-soluk py-6">
                    {uiText("Eşleşen kullanıcı bulunamadı.", "No matching users.")}
                  </p>
                )}

                {users.map((u) => {
                  const isMuted = Boolean(u.mutedUntil && u.mutedUntil > Date.now());
                  const isAdminTarget = u.role === 'admin';
                  return (
                    <div
                      key={u.userId}
                      className="rounded-xl bg-zemin border border-cizgi p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              u.online ? 'bg-ana' : 'bg-metin-soluk/40'
                            }`}
                          />
                          <TitleBadge title={u.title} size="xs" />
                          <span className="font-mono text-xs font-bold text-metin">
                            {u.handle}
                          </span>
                          <span className="font-mono text-[11px] text-ana font-semibold tabular">
                            {u.rating.rating}
                          </span>
                          <span className="text-[10px] font-mono text-metin-soluk">
                            ({u.stats.wins}{uiText("G/", "W/")}{u.stats.draws}{uiText("B/", "D/")}{u.stats.losses}{uiText("M)", "L)")}
                          </span>
                          {u.role === 'admin' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran text-safran-ustu font-bold">
                              ADMIN
                            </span>
                          )}
                          {u.role === 'mod' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bilgi-yuzey)] text-bilgi font-bold">
                              MOD
                            </span>
                          )}
                          {u.banned && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-tehlike/20 text-tehlike font-bold">
                              {uiText("YASAKLI", "BANNED")}
                            </span>
                          )}
                          {isMuted && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran/20 text-safran font-bold">
                              {uiText("SUSTURULMUŞ", "MUTED")}
                            </span>
                          )}
                        </div>
                        {u.activeRoomCode && (
                          <div className="text-[11px] text-metin-soluk">
                            {uiText("Aktif oda:", "Active room")}{' '}
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onSpectateRoom(u.activeRoomCode!);
                              }}
                              className="text-bilgi font-mono hover:underline"
                            >
                              {u.activeRoomCode}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => void handleOpenUserDetail(u.userId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bilgi-yuzey)] border border-[var(--bilgi-cizgi)] text-bilgi font-semibold"
                        >
                          <Edit3 className="w-3 h-3" />
                          {uiText("Detay / Düzenle", "Details / Edit")}
                        </button>

                        <select
                              aria-label={(isEnglish() ? `${u.handle} title` : `${u.handle} unvanı`)}
                              value={u.title ?? ''}
                              onChange={(e) => {
                                const val = e.target.value as PlayerTitle | '';
                                void handleUserModeration(u.userId, 'set_title', {
                                  title: val === '' ? null : val,
                                });
                              }}
                              className="px-2 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] text-metin font-mono"
                            >
                              {TITLE_OPTIONS.map((t) => (
                                <option key={t || 'none'} value={t}>
                                  {t === '' ? uiText("Unvan yok", "No title") : t}
                                </option>
                              ))}
                            </select>

                        {!isAdminTarget && (
                          <>
                            {isMuted ? (
                              <button
                                type="button"
                                onClick={() => void handleUserModeration(u.userId, 'unmute')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                              >
                                <Volume2 className="w-3 h-3" /> {uiText("Aç", "Open")}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setPenalty({ id: u.userId, name: u.handle, action: 'mute' })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                              >
                                <MessageSquareOff className="w-3 h-3" /> {uiText("Sustur", "Mute")}
                              </button>
                            )}

                            {u.banned ? (
                              <button
                                type="button"
                                onClick={() => void handleUserModeration(u.userId, 'unban')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                              >
                                <Award className="w-3 h-3" /> {uiText("Yasağı Kaldır", "Unban")}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setPenalty({ id: u.userId, name: u.handle, action: 'ban' })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                              >
                                <Ban className="w-3 h-3" /> {uiText("Yasakla", "Ban")}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. ODALAR SEKMESİ */}
          {tab === 'rooms' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="text-xs text-metin-soluk">
                  {uiText("Toplam", "Total")} <b className="text-metin">{rooms.length}</b> {uiText("oda listeleniyor", "rooms listed")}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmStep('rooms-clear-q', handleClearQueue)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      confirmKey === 'rooms-clear-q'
                        ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                        : 'bg-yuzey-2 border-cizgi text-metin'
                    }`}
                  >
                    {confirmKey === 'rooms-clear-q' ? uiText("Onayla: Kuyruğu Sil", "Confirm clearing queue") : uiText("Kuyruğu Temizle", "Clear queue")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleConfirmStep('rooms-purge', handlePurgeOpenRooms)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      confirmKey === 'rooms-purge'
                        ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                        : 'bg-yuzey-2 border-cizgi text-metin'
                    }`}
                  >
                    {confirmKey === 'rooms-purge'
                      ? uiText("Onayla: Vitrin Listesini Sil", "Confirm clearing list")
                      : uiText("Bekleyen Listeyi Temizle", "Clear waiting list")}
                  </button>
                </div>
              </div>

              <form className="flex flex-wrap gap-2 text-xs" onSubmit={e => {
                e.preventDefault();
                const code = roomInput.trim().toUpperCase();
                if (code === roomLookup) void loadTabData('rooms');
                else { setRooms([]); setRoomLookup(code); }
              }}>
                <input value={roomInput} placeholder={uiText("Oda kodu", "Room code")} aria-label={uiText("Oda kodu", "Room code")} maxLength={12}
                  onChange={e => setRoomInput(e.target.value.toUpperCase())}
                  className="min-w-0 flex-1 bg-zemin rounded-lg px-3 py-2 border border-cizgi" />
                <button className="bg-ana text-ana-ustu font-semibold px-3 py-2 rounded-lg">{uiText("Odayı bul", "Find room")}</button>
                {roomLookup && <button type="button" onClick={() => { setRoomInput(''); setRoomLookup(''); }}>{uiText("Listeye dön", "Back to list")}</button>}
              </form>
              {rooms.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  {roomLookup ? uiText("Bu kodla oda bulunamadı.", "Room not found.") : uiText("Şu anda aktif veya açık oda yok.", "No active or open rooms.")}
                </p>
              )}

              {rooms.map((r) => (
                <div
                  key={r.roomCode}
                  className="rounded-xl bg-zemin border border-cizgi p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-mono font-extrabold text-metin">{r.roomCode}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            r.status === 'playing'
                              ? 'bg-ana/20 text-ana'
                              : r.status === 'waiting'
                                ? 'bg-safran/20 text-safran'
                                : 'bg-yuzey-2 text-metin-soluk'
                          }`}
                        >
                          {r.status}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk">
                          {r.isPublic ? uiText("Açık", "Open") : uiText("Gizli", "Private")} • {r.rated ? uiText("Puanlı", "Rated") : uiText("Puansız", "Unrated")}
                        </span>
                        <span className="text-[11px] font-mono text-metin-soluk">
                          {Math.ceil(r.ply / 2)} {uiText("hamle •", "moves •")} {r.spectatorCount} {uiText("izleyici", "spectators")}
                        </span>
                      </div>
                      <div className="text-xs text-metin-soluk">
                        ♔ {r.whiteName || uiText("Bekleniyor", "Waiting")} vs ♚ {r.blackName || uiText("Bekleniyor", "Waiting")}
                        {r.result ? (isEnglish() ? ` • Result ${r.result}` : ` • Sonuç: ${r.result}`) : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSpectateRoom(r.roomCode);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" /> {uiText("İzle", "Watch")}
                    </button>
                  </div>

                  {/* Oda Müdahale Komutları */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'abort', reason: uiText("Yönetici tarafından iptal edildi.", "Aborted by admin.") },
                          uiText("Oda iptal edildi", "Room canceled")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-tehlike/15 text-tehlike border border-tehlike/35 font-semibold"
                    >
                      {uiText("İptal Et", "Cancel")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'force_result', result: '1-0' },
                          uiText("1-0 karara bağlandı", "Award White win")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-mono"
                    >
                      1-0
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'force_result', result: '1/2-1/2' },
                          uiText("½-½ berabere", "½–½ draw")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-mono"
                    >
                      ½-½
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'force_result', result: '0-1' },
                          uiText("0-1 karara bağlandı", "Award Black win")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-mono"
                    >
                      0-1
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'adjust_clock', side: 'w', deltaSeconds: 60 },
                          uiText("Beyaz +60s", "White +60s")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi inline-flex items-center gap-1 font-mono"
                    >
                      <Clock className="w-3 h-3 text-ana" /> {uiText("+60s B", "+60s W")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'adjust_clock', side: 'b', deltaSeconds: 60 },
                          uiText("Siyah +60s", "Black +60s")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi inline-flex items-center gap-1 font-mono"
                    >
                      <Clock className="w-3 h-3 text-safran" /> {uiText("+60s S", "+60s B")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'clear_chat' },
                          uiText("Sohbet temizlendi", "Chat cleared")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
                    >
                      {uiText("Sohbeti Temizle", "Clear chat")}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'delete_listing' },
                          uiText("Vitrinden kaldırıldı", "Removed from list")
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-tehlike"
                    >
                      {uiText("Listeden Kaldır", "Unlist")}
                    </button>
                  </div>

                  {r.status !== 'finished' && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {(['w','b'] as const).map(side => {
                        const name = side === 'w' ? r.whiteName : r.blackName;
                        if (!name) return null;
                        return <button key={side} className="text-tehlike rounded-lg border border-tehlike/30 px-2 py-1"
                          onClick={() => void handleRoomCmd(r.roomCode, { action: 'kick_player', side }, name + uiText(" bağlantısı kesildi", " disconnected"))}>
                          {side === 'w' ? uiText("Beyaz", "White") : uiText("Siyah", "Black")} {uiText("bağlantısını kes", "disconnect")}
                        </button>;
                      })}
                    </div>
                  )}
                  {/* Oda içi mesaj */}
                  <div className="flex gap-1.5">
                    <input
                      value={roomMessages[r.roomCode] || ''}
                      onChange={(e) =>
                        setRoomMessages((prev) => ({ ...prev, [r.roomCode]: e.target.value }))
                      }
                      placeholder={uiText("Odaya yönetici duyurusu gönder…", "Send announcement to room…")}
                      maxLength={220}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-xs text-metin"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const msg = (roomMessages[r.roomCode] || '').trim();
                        if (!msg) return;
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'system_message', message: msg },
                          uiText("Duyuru gönderildi", "Announcement sent")
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-safran text-safran-ustu text-xs font-bold shrink-0"
                    >
                      {uiText("Gönder", "Send")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 4. ŞİKAYETLER SEKMESİ */}
          {tab === 'reports' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {(['open', 'resolved', 'dismissed', 'all'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReportFilter(f)}
                      className={`px-3 py-1.5 rounded-lg font-medium border ${
                        reportFilter === f
                          ? 'bg-yuzey-2 border-ana/50 text-metin'
                          : 'border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {f === 'open' ? uiText("Açık", "Open") : f === 'resolved' ? uiText("Çözülen", "Resolved") : f === 'dismissed' ? uiText("Kapatılan", "Closed") : uiText("Tümü", "All")}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => void handleBulkReports('resolved')}
                    className="px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana font-semibold"
                  >
                    {uiText("Tüm Açıkları Çöz", "Resolve all open reports")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkReports('dismissed')}
                    className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin font-semibold"
                  >
                    {uiText("Tüm Açıkları Kapat", "Close all open reports")}
                  </button>
                </div>
              </div>

              {reports.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  {uiText("Bu filtrede şikayet kaydı bulunmuyor.", "No reports match this filter.")}
                </p>
              )}

              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-md bg-tehlike/15 text-tehlike font-semibold">
                        {REPORT_CATEGORY_LABELS[rep.category]}
                      </span>
                      <span className="font-mono font-bold text-metin">
                        {uiText("Hedef:", "Target")} {rep.targetHandle || rep.targetUserId || '—'}
                      </span>
                      <span className="text-metin-soluk">
                        {uiText("Bildiren:", "Reporter")} <b className="text-metin">{rep.reporterHandle}</b>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-metin-soluk">
                      {new Date(rep.createdAt).toLocaleString(uiText("tr-TR", "en-US"))} • {rep.status}
                    </span>
                  </div>

                  {rep.chatSnippet && rep.chatSnippet.length > 0 && (
                    <details className="text-xs space-y-1 text-metin-soluk">
                      <summary className="text-ana cursor-pointer">{uiText("Sohbet kaydı (", "Chat log (")}{rep.chatSnippet.length})</summary>
                      {rep.chatSnippet.map(msg => <p key={msg.id} className="break-words"><b>{msg.sender}</b> · {msg.text}</p>)}
                    </details>
                  )}
                  {rep.status === 'open' ? (
                    <input className="w-full p-2 rounded-lg bg-yuzey border border-cizgi text-xs"
                      maxLength={300} placeholder={uiText("İnceleme notu (isteğe bağlı)", "Review note (optional)")}
                      value={notes[rep.id] ?? rep.resolutionNote ?? ''}
                      onChange={e => setNotes({ ...notes, [rep.id]: e.target.value })} />
                  ) : (
                    <div className="flex flex-wrap gap-2 items-center text-xs">
                      <span className="break-words">{rep.resolvedBy} · {rep.resolutionNote || uiText("Not yok", "No notes")}</span>
                      <button className="p-2 text-ana" onClick={() => void handleReportStatus(rep.id, 'open')}>{uiText("Yeniden aç", "Reopen")}</button>
                    </div>
                  )}
                  {rep.reason && (
                    <p className="text-xs text-metin bg-yuzey rounded-lg px-2.5 py-2 border border-cizgi">
                      {rep.reason}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {rep.targetUserId && <button className="text-ana p-2" onClick={() => {
                      setTab('users'); void handleOpenUserDetail(rep.targetUserId!);
                    }}>{uiText("Oyuncuyu incele", "Review player")}</button>}
                    {rep.pgn && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectPgn(rep.pgn!, (isEnglish() ? `Report ${rep.targetHandle || rep.id}` : `Şikayet: ${rep.targetHandle || rep.id}`));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 border border-ana/40 text-ana font-semibold"
                      >
                        <BarChart3 className="w-3.5 h-3.5" /> {uiText("Stockfish İncele", "Review in Stockfish")}
                      </button>
                    )}

                    {rep.roomCode && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSpectateRoom(rep.roomCode!);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50"
                      >
                        <Eye className="w-3.5 h-3.5 text-ana" /> {uiText("Odayı İzle (", "Watch room (")}{rep.roomCode})
                      </button>
                    )}

                    {rep.targetUserId && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setPenalty({ id: rep.targetUserId!, name: rep.targetHandle, action: 'mute', reason: rep.reason })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                        >
                          <MessageSquareOff className="w-3.5 h-3.5" /> {uiText("Sustur", "Mute")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPenalty({ id: rep.targetUserId!, name: rep.targetHandle, action: 'ban', reason: rep.reason })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                        >
                          <Ban className="w-3.5 h-3.5" /> {uiText("Yasakla", "Ban")}
                        </button>
                      </>
                    )}

                    {rep.status === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleReportStatus(rep.id, 'resolved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold ml-auto"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> {uiText("Çözüldü", "Resolved")}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReportStatus(rep.id, 'dismissed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 text-metin-soluk hover:text-metin"
                        >
                          <XCircle className="w-3.5 h-3.5" /> {uiText("Kapat", "Close")}
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        handleConfirmStep(`del-rep-${rep.id}`, () => handleDeleteReport(rep.id))
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold ${
                        confirmKey === `del-rep-${rep.id}`
                          ? 'bg-tehlike text-tehlike-ustu border-tehlike'
                          : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-tehlike'
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                      {confirmKey === `del-rep-${rep.id}` ? uiText("Silmeyi Onayla", "Confirm deletion") : uiText("Sil", "Delete")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 4b. FAIR PLAY İNCELEME SIRASI SEKMESİ */}
          {tab === 'fairplay' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-safran/10 border border-safran/35 p-3 text-xs text-metin flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-safran shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-safran">{uiText("Pasif İnceleme Sırası", "Review queue")}</div>
                  <div className="text-[11px] text-metin-soluk mt-0.5">
                    {uiText("Otomatik yasaklama yapılmaz — yalnızca yönetici incelemesi içindir. Yüksek motor doğruluğu ve olağandışı sabit hamle süresi sinyalleri burada listelenir.", "These signals flag high engine accuracy and unusually consistent move times for manual review. No automatic bans.")}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(['pending', 'reviewed', 'cleared', 'all'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFairPlayFilter(f)}
                    className={`px-3 py-1.5 rounded-lg font-medium border ${
                      fairPlayFilter === f
                        ? 'bg-yuzey-2 border-ana/50 text-metin'
                        : 'border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {f === 'pending'
                      ? uiText("Bekleyen", "Pending")
                      : f === 'reviewed'
                        ? uiText("İncelendi", "Reviewed")
                        : f === 'cleared'
                          ? uiText("Temiz", "Cleared")
                          : uiText("Tümü", "All")}
                  </button>
                ))}
              </div>

              {fairPlayFlags.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  {uiText("Bu filtrede Fair Play inceleme kaydı bulunmuyor.", "No fair play records match this filter.")}
                </p>
              )}

              {fairPlayFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-metin">{flag.targetHandle}</span>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                          flag.score >= 80
                            ? 'bg-tehlike/20 text-tehlike'
                            : 'bg-safran/20 text-safran'
                        }`}
                      >
                        {uiText("Skor", "Score")} {flag.score}/100
                      </span>
                      <span className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi font-mono text-[10px] text-metin-soluk">
                        {uiText("Oda", "Room")} {flag.roomCode}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-yuzey-2 text-[10px] text-metin-soluk">
                        {flag.status === 'pending'
                          ? uiText("Bekliyor", "Waiting")
                          : flag.status === 'reviewed'
                            ? uiText("İncelendi", "Reviewed")
                            : uiText("Temiz", "Cleared")}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-metin-soluk">
                      {new Date(flag.createdAt).toLocaleString(uiText("tr-TR", "en-US"))}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] font-mono text-metin-soluk">
                    {flag.accuracy !== undefined && (
                      <span>{uiText("Doğruluk: %", "Accuracy %")}{flag.accuracy.toFixed(1)}</span>
                    )}
                    {flag.timingCv !== undefined && <span>{uiText("Süre CV:", "Time CV")} {flag.timingCv}</span>}
                    {flag.reviewedBy && <span>{uiText("İnceleyen:", "Reviewer")} {flag.reviewedBy}</span>}
                  </div>

                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-metin">
                    {flag.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button className="text-ana p-2" onClick={() => {
                        setTab('users'); void handleOpenUserDetail(flag.targetUserId);
                      }}>{uiText("Oyuncuyu incele", "Review player")}</button>
                    {flag.pgn && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectPgn(flag.pgn, `Fair Play • ${flag.targetHandle}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-ana" /> {uiText("PGN İncele", "Review PGN")}
                      </button>
                    )}

                    {onUpdateFairPlayFlag && (
                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={async () => {
                            clearFeedback();
                            const res = await onUpdateFairPlayFlag(flag.id, 'reviewed');
                            if (res.ok && res.flag) {
                              setFairPlayFlags((prev) =>
                                prev.map((x) => (x.id === flag.id ? res.flag! : x)).filter(x => fairPlayFilter === 'all' || x.status === fairPlayFilter)
                              );
                              setActionMsg((isEnglish() ? `Marked ${flag.targetHandle} as reviewed.` : `${flag.targetHandle} kaydı incelendi olarak işaretlendi.`));
                            } else {
                              setErrorMsg(res.error || uiText("Güncellenemedi.", "Update failed."));
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> {uiText("İncelendi", "Reviewed")}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            clearFeedback();
                            const res = await onUpdateFairPlayFlag(flag.id, 'cleared');
                            if (res.ok && res.flag) {
                              setFairPlayFlags((prev) =>
                                prev.map((x) => (x.id === flag.id ? res.flag! : x)).filter(x => fairPlayFilter === 'all' || x.status === fairPlayFilter)
                              );
                              setActionMsg((isEnglish() ? `Cleared ${flag.targetHandle}.` : `${flag.targetHandle} kaydı temiz olarak işaretlendi.`));
                            } else {
                              setErrorMsg(res.error || uiText("Güncellenemedi.", "Update failed."));
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> {uiText("Temiz", "Cleared")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 5. SİTE AYARLARI SEKMESİ */}
          {tab === 'site' && (
            <form onSubmit={handleSaveSiteConfig} className="space-y-4">
              {/* Marka ve Kapak Metni */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-metin">
                  <Settings className="w-4 h-4 text-ana" /> {uiText("Marka ve Kapak Başlıkları", "Brand and headings")}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">{uiText("Site Adı (Sekme ve Menü)", "Site name (tab and menu)")}</span>
                    <input
                      value={cfgSiteName}
                      onChange={(e) => setCfgSiteName(e.target.value)}
                      maxLength={32}
                      className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-semibold"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">{uiText("Kapak Başlığı (H1)", "Main heading (H1)")}</span>
                    <input
                      value={cfgHeroTitle}
                      onChange={(e) => setCfgHeroTitle(e.target.value)}
                      maxLength={40}
                      className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-semibold"
                    />
                  </label>
                </div>
                <label className="block space-y-1 text-xs">
                  <span className="text-[11px] text-metin-soluk">
                    {uiText("Kapak Alt Satırı (isteğe bağlı, boş bırakılabilir)", "Subtitle (optional)")}
                  </span>
                  <input
                    value={cfgHeroSubtitle}
                    onChange={(e) => setCfgHeroSubtitle(e.target.value)}
                    placeholder={uiText("Örn: Hafta sonu Yıldırım Turnuvası başlıyor...", "e.g. Weekend blitz starts soon…")}
                    maxLength={140}
                    className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
                  />
                </label>
              </div>

              <section className="bg-zemin border border-cizgi rounded-xl p-3 space-y-2 text-xs">
                <label className="block font-semibold">{uiText("Google ile giriş · Web istemci kimliği", "Google sign-in · Web client ID")}
                  <input autoComplete="off" value={googleId} onChange={e => setGoogleId(e.target.value)}
                    placeholder="….apps.googleusercontent.com"
                    className="block w-full mt-2 bg-yuzey rounded-lg border border-cizgi p-2 font-mono font-normal"/>
                </label>
                <p className="text-metin-soluk">{uiText("Yalnızca herkese açık istemci kimliğini gir. Gizli anahtar girme. Google Cloud’da izin verilen JavaScript kaynaklarına https://cloudchess.online ve https://www.cloudchess.online adreslerini ekle.", "Enter only the public client ID. Keep your secret private. Add https://cloudchess.online and https://www.cloudchess.online to authorized JavaScript origins in Google Cloud.")}</p>
                <a className="text-ana underline" target="_blank" rel="noreferrer" href="https://console.cloud.google.com/auth/clients">{uiText("Google Cloud istemcilerini aç", "Open Google Cloud clients")}</a>
              </section>

              {/* Site Geneli Üst Duyuru Bandı */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-metin">
                    <Megaphone className="w-4 h-4 text-safran" /> {uiText("Sabit Site Duyuru Bandı", "Announcement banner")}
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgBannerEnabled}
                      onChange={(e) => setCfgBannerEnabled(e.target.checked)}
                      className="accent-[var(--ana)]"
                    />
                    {uiText("Duyuru Bandını Göster", "Show banner")}
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 text-xs">
                  <select
                    value={cfgBannerTone}
                    onChange={(e) => setCfgBannerTone(e.target.value as SiteBannerTone)}
                    className="px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin sm:w-32"
                  >
                    {(['info', 'warning', 'success', 'danger'] as SiteBannerTone[]).map((t) => (
                      <option key={t} value={t}>
                        {TONE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <input
                    value={cfgBannerText}
                    onChange={(e) => setCfgBannerText(e.target.value)}
                    placeholder={uiText("Tüm sayfalarda üstte görünecek sabit duyuru metni...", "Announcement shown on every page…")}
                    maxLength={240}
                    className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
                  />
                </div>
              </div>

              {/* Bakım ve Güvenlik Kısıtlamaları */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-metin">
                    <Wrench className="w-4 h-4 text-tehlike" /> {uiText("Bakım Modu ve Kısıtlama Anahtarları", "Maintenance and restrictions")}
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-tehlike cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgMaintEnabled}
                      onChange={(e) => setCfgMaintEnabled(e.target.checked)}
                      className="accent-[var(--tehlike)]"
                    />
                    {uiText("Bakım Bandını Etkinleştir", "Show maintenance banner")}
                  </label>
                </div>
                <input
                  value={cfgMaintMsg}
                  onChange={(e) => setCfgMaintMsg(e.target.value)}
                  placeholder={uiText("Bakım mesajı...", "Maintenance message…")}
                  maxLength={220}
                  className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {[
                    {
                      label: uiText("Yeni Kayıtları Durdur", "Pause registrations"),
                      val: cfgDisableReg,
                      set: setCfgDisableReg,
                    },
                    {
                      label: uiText("Oda Kurmayı Durdur", "Pause room creation"),
                      val: cfgDisableRooms,
                      set: setCfgDisableRooms,
                    },
                    {
                      label: uiText("Eşleştirme Kuyruğunu Durdur", "Pause matchmaking"),
                      val: cfgDisableQueue,
                      set: setCfgDisableQueue,
                    },
                    {
                      label: uiText("Misafir Oda Kurmayı Durdur", "Pause guest room creation"),
                      val: cfgDisableGuest,
                      set: setCfgDisableGuest,
                    },
                    {
                      label: uiText("Oda Sohbetlerini Kapat", "Disable room chat"),
                      val: cfgDisableChat,
                      set: setCfgDisableChat,
                    },
                  ].map((sw) => (
                    <label
                      key={sw.label}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-yuzey border border-cizgi cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={sw.val}
                        onChange={(e) => sw.set(e.target.checked)}
                        className="accent-[var(--ana)]"
                      />
                      <span>{sw.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Oyun Kuralları & Limitler */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
                <div className="text-xs font-bold text-metin">{uiText("Oda ve Süre Limitleri", "Room and time limits")}</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">
                      {uiText("Kullanıcı Başına Açık Oda Limiti", "Open rooms per user")}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={cfgMaxOpenRooms}
                      onChange={(e) => setCfgMaxOpenRooms(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">{uiText("Varsayılan Süre (Dakika)", "Default time (minutes)")}</span>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={cfgDefaultMin}
                      onChange={(e) => setCfgDefaultMin(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">{uiText("Varsayılan Ek (Saniye)", "Default increment (seconds)")}</span>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={cfgDefaultInc}
                      onChange={(e) => setCfgDefaultInc(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-mono"
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-tok btn-tok-ana inline-flex items-center gap-2 text-xs"
                >
                  <Save className="w-4 h-4" />
                  {uiText("Site Yapılandırmasını Kaydet", "Save site settings")}
                </button>
              </div>
            </form>
          )}

          {/* 6. DENETİM KAYDI SEKMESİ */}
          {tab === 'audit' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-xs items-center">
                <input type="search" placeholder={uiText("Yönetici, işlem veya hedef ara", "Search admins, actions or targets")} value={auditQuery}
                  onChange={e => setAuditQuery(e.target.value)} className="min-w-0 flex-1 p-2 bg-zemin border border-cizgi rounded-lg" />
                <span>{visibleAudit.length} / {auditEntries.length}</span>
                <button disabled={!visibleAudit.length} className="bg-yuzey-2 p-2 rounded-lg" onClick={() => {
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(new Blob([JSON.stringify(visibleAudit, null, 2)], { type: 'application/json' }));
                  a.download = 'cloudchess-denetim.json';
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                }}>{uiText("JSON indir", "Download JSON")}</button>
              </div>
              {visibleAudit.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  {uiText("Henüz denetim kaydı bulunmuyor.", "No audit entries yet.")}
                </p>
              )}

              {visibleAudit.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl bg-zemin border border-cizgi px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-safran/20 text-safran font-mono font-bold text-[11px]">
                        {entry.action}
                      </span>
                      <span className="font-mono font-semibold text-metin">
                        {entry.adminHandle}
                      </span>
                      {entry.target && (
                        <span className="font-mono text-bilgi text-[11px]">→ {entry.target}</span>
                      )}
                    </div>
                    {entry.detail && (
                      <div className="text-[11px] text-metin-soluk truncate max-w-2xl">
                        {entry.detail}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-metin-soluk shrink-0">
                    {new Date(entry.ts).toLocaleString(uiText("tr-TR", "en-US"))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
