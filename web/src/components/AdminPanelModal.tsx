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
  info: 'Bilgi',
  warning: 'Uyarı',
  success: 'Olumlu',
  danger: 'Kritik',
};

const REPORT_CATEGORY_LABELS: Record<ModerationReport['category'], string> = {
  cheating: 'Hile / Motor Şüphesi',
  abuse: 'Hakaret / Taciz',
  stalling: 'Süre Sabotajı',
  other: 'Diğer',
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
    'Sistem kısa süreli bakım modundadır.'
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
      setErrorMsg('Duyuru metni boş olamaz.');
      return;
    }
    clearFeedback();
    setLoading(true);
    try {
      const res = await broadcastNotice(trimmed, broadcastTone);
      if (res.ok) {
        setBroadcastText('');
        setActionMsg(`Canlı bildirim ${res.deliveredCount ?? 0} çevrimiçi bağlantıya iletildi.`);
      } else {
        setErrorMsg(res.error || 'Bildirim gönderilemedi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClearQueue = async () => {
    clearFeedback();
    const res = await clearQueue();
    if (res.ok) {
      setActionMsg(`Eşleştirme kuyruğu temizlendi (${res.clearedCount ?? 0} oyuncu).`);
      void loadTabData(tab);
    } else {
      setErrorMsg(res.error || 'Kuyruk temizlenemedi.');
    }
  };

  const handlePurgeOpenRooms = async () => {
    clearFeedback();
    const res = await purgeOpenRooms();
    if (res.ok) {
      setActionMsg(`Bekleyen açık oda listesi temizlendi (${res.purgedCount ?? 0} oda).`);
      void loadTabData(tab);
    } else {
      setErrorMsg(res.error || 'Açık odalar temizlenemedi.');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    if (!newUsername.trim()) {
      setErrorMsg('Kullanıcı adı zorunludur.');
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
        setActionMsg(`${res.profile.handle} hesabı oluşturuldu.`);
        void loadTabData('users');
      } else {
        setErrorMsg(res.error || 'Kullanıcı oluşturulamadı.');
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
        setErrorMsg(res.error || 'Kullanıcı detayı alınamadı.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail) return;
    if ((editResetRating || editResetStats || editClearGames) &&
        !window.confirm(selectedDetail.profile.handle + ' için seçili veriler sıfırlanacak. Devam edilsin mi?')) return;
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
        setActionMsg(`${res.profile.handle} profili güncellendi.`);
        const refreshed = await getUserDetail(res.profile.userId);
        if (refreshed.ok && refreshed.detail) {
          setSelectedDetail(refreshed.detail);
          populateEditFields(refreshed.detail.profile);
        }
        void loadTabData('users');
      } else {
        setErrorMsg(res.error || 'Kullanıcı güncellenemedi.');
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
          ? 'Kullanıcı hesabı kalıcı olarak silindi.'
          : action === 'revoke_sessions'
            ? 'Kullanıcının tüm aktif oturumları sonlandırıldı.'
            : `${res.profile?.handle || 'Kullanıcı'} üzerinde işlem uygulandı (${action}).`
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
      setErrorMsg(res.error || 'İşlem başarısız.');
    }
  };

  const handleRoomCmd = async (
    roomCode: string,
    opts: Parameters<typeof roomAction>[1],
    successLabel: string
  ) => {
    clearFeedback();
    const confirmation = {
      abort: 'Maç iptal edilsin mi?',
      force_result: 'Maç ' + opts.result + ' sonucuyla bitirilsin mi?',
      kick_player: (opts.side === 'w' ? 'Beyaz' : 'Siyah') + ' oyuncunun bağlantısı kesilsin mi?',
      clear_chat: 'Sohbet geçmişi silinsin mi?',
      delete_listing: 'Oda açık odalar listesinden kaldırılsın mı?',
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
      setErrorMsg(res.error || 'Oda komutu başarısız.');
    }
  };

  const handleReportStatus = async (reportId: string, status: ReportStatus) => {
    clearFeedback();
    const res = await updateReport(reportId, status, notes[reportId]?.trim());
    if (res.ok) {
      setActionMsg('Şikayet durumu güncellendi.');
      void loadTabData('reports');
    } else {
      setErrorMsg(res.error || 'Şikayet güncellenemedi.');
    }
  };

  const handleBulkReports = async (status: ReportStatus) => {
    clearFeedback();
    if (!window.confirm(status === 'resolved' ? 'Tüm açık şikayetler çözüldü olarak işaretlensin mi?' : 'Tüm açık şikayetler kapatılsın mı?')) return;
    const res = await bulkUpdateReports(status, true);
    if (res.ok) {
      setActionMsg(`${res.updatedCount ?? 0} açık şikayet güncellendi.`);
      void loadTabData('reports');
    } else {
      setErrorMsg(res.error || 'Toplu güncelleme başarısız.');
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    clearFeedback();
    const res = await deleteReport(reportId);
    if (res.ok) {
      setActionMsg('Şikayet kaydı silindi.');
      void loadTabData('reports');
    } else {
      setErrorMsg(res.error || 'Şikayet silinemedi.');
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
          message: cfgMaintMsg.trim() || 'Sistem bakım modundadır.',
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
        setActionMsg('Site yapılandırması kaydedildi ve tüm oturumlara yayınlandı.');
      } else {
        setErrorMsg(res.error || 'Site yapılandırması kaydedilemedi.');
      }
    } finally {
      setLoading(false);
    }
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof Activity }> = [
    { id: 'overview', label: 'Özet', icon: Activity },
    { id: 'system', label: 'Sistem', icon: Wrench },
    { id: 'users', label: 'Kullanıcılar', icon: Users },
    { id: 'rooms', label: 'Odalar', icon: Globe },
    { id: 'reports', label: 'Şikayetler', icon: Flag },
    { id: 'fairplay', label: 'Fair Play', icon: Eye },
    { id: 'site', label: 'Site Ayarları', icon: Sliders },
    { id: 'audit', label: 'Denetim Kaydı', icon: ScrollText },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Süper Yönetici Merkezi"
    >
      <div className="bg-yuzey border border-cizgi rounded-2xl w-full max-w-5xl h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-metin">
        {/* Başlık */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi bg-zemin/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-safran text-safran-ustu flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-metin truncate">Süper Yönetici Merkezi</h2>
              <p className="text-[11px] text-metin-soluk truncate">
                Site ayarları, bakım modu, kullanıcılar, canlı odalar ve denetim kaydı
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
                    else setErrorMsg('Ayarlar alınamadı.');
                  });
                }
                else void loadTabData(tab);
              }}
              className="p-2 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
              title="Yenile"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2 transition-colors"
              aria-label="Kapat"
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
              aria-label="Bilgiyi kapat"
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
              aria-label="Hatayı kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {penalty && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-3" role="dialog" aria-modal="true" aria-label="Yaptırımı onayla">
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
              <h3 className="font-bold break-all">{penalty.name} · {penalty.action === 'ban' ? 'Yasaklama' : 'Susturma'}</h3>
              <label className="block">Süre
                <select name="duration" autoFocus defaultValue="60" className="block w-full bg-zemin p-2 rounded-lg mt-1">
                  <option value="15">15 dakika</option><option value="60">1 saat</option>
                  <option value="1440">1 gün</option><option value="10080">7 gün</option>
                  <option value="43200">30 gün</option>
                  {penalty.action === 'ban' && <option value="0">Süresiz</option>}
                </select>
              </label>
              <label className="block">Gerekçe
                <input name="reason" required pattern=".*\S.*" maxLength={120} defaultValue={penalty.reason?.slice(0,120)}
                  className="block w-full bg-zemin p-2 rounded-lg mt-1" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="p-2" onClick={() => setPenalty(null)}>Vazgeç</button>
                <button className="bg-tehlike text-white rounded-lg p-2">Onayla ve uygula</button>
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
                  { label: 'Toplam Hesap', val: stats?.totalUsers ?? '—', tone: 'text-metin' },
                  { label: 'Çevrimiçi Kullanıcı', val: stats?.onlineUsers ?? '—', tone: 'text-ana' },
                  { label: 'Aktif Odalar', val: stats?.activeRoomsCount ?? '—', tone: 'text-bilgi' },
                  { label: 'Açık Oda Listesi', val: stats?.openRoomsCount ?? '—', tone: 'text-metin' },
                  { label: 'Eşleştirme Kuyruğu', val: stats?.queueCount ?? '—', tone: 'text-safran' },
                  { label: 'Açık Şikayet', val: stats?.openReportsCount ?? '—', tone: 'text-tehlike' },
                  { label: 'Yasaklı Hesap', val: stats?.bannedUsersCount ?? '—', tone: 'text-tehlike' },
                  { label: 'Moderatörler', val: stats?.modUsersCount ?? '—', tone: 'text-bilgi' },
                  { label: 'Kayıtlı Maçlar', val: stats?.totalGamesRecorded ?? '—', tone: 'text-metin' },
                  {
                    label: 'Bakım Modu',
                    val: stats?.maintenanceActive ? 'AÇIK' : 'KAPALI',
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
                  Anlık Küresel Bildirim Gönder
                </div>
                <p className="text-[11px] text-metin-soluk">
                  Şu an bağlı tüm lobi ve masaüstü istemcilerinin ekranında sağ üstte anlık bildirim olarak görünür.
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
                    placeholder="Örn: 5 dakika içinde kısa sunucu güncellemesi yapılacaktır..."
                    maxLength={240}
                    className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                  />
                  <button
                    type="button"
                    onClick={handleBroadcast}
                    disabled={loading}
                    className="px-4 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-bold shrink-0"
                  >
                    Herkese Yayınla
                  </button>
                </div>
              </div>

              {/* Acil Bakım Kısayolları */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-bold text-metin">Hızlı Sistem Müdahalesi</span>
                  <p className="text-[11px] text-metin-soluk">
                    Kuyruğu veya bekleyen açık oda vitrinini tek tıkla sıfırlayın.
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
                    {confirmKey === 'overview-queue' ? 'Emin misiniz? Kuyruğu Sil' : 'Kuyruğu Temizle'}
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
                      ? 'Emin misiniz? Listeyi Sil'
                      : 'Bekleyen Odaları Temizle'}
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
                    placeholder="Ad, #etiket veya ID ara"
                    className="flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin"
                  />
                  <button
                    type="button"
                    onClick={() => void loadTabData('users')}
                    className="px-3.5 py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Ara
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
                  Yeni Hesap Oluştur
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select aria-label="Kullanıcı filtresi" value={userFilter}
                  onChange={e => { setUserPage(1); setUserFilter(e.target.value); }}
                  className="rounded-lg border border-cizgi bg-zemin py-2 px-2 text-metin">
                  <option value="all">Tümü · Reyting</option>
                  <option value="recent">Yeni kayıtlar</option>
                  <option value="titled">Unvanlı oyuncular</option>
                  <option value="admin">Yöneticiler</option>
                  <option value="mod">Moderatörler</option>
                  <option value="muted">Susturulanlar</option>
                  <option value="banned">Yasaklılar</option>
                </select>
                <span className="text-metin-soluk">{pagination.total} hesap</span>
                <div className="ml-auto flex items-center gap-2">
                  <button disabled={loading || pagination.page <= 1} className="p-2 bg-yuzey-2 rounded-lg disabled:opacity-40"
                    onClick={() => setUserPage(pagination.page - 1)}>Önceki</button>
                  <span>{pagination.page} / {pagination.pages}</span>
                  <button disabled={loading || pagination.page >= pagination.pages} className="p-2 bg-yuzey-2 rounded-lg disabled:opacity-40"
                    onClick={() => setUserPage(pagination.page + 1)}>Sonraki</button>
                </div>
              </div>
              {showCreateUser && (
                <form
                  onSubmit={handleCreateUser}
                  className="rounded-xl bg-zemin border border-safran/40 p-3.5 space-y-3"
                >
                  <div className="text-xs font-bold text-metin flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-safran" /> Yönetici Tarafından Hesap Oluştur
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder="Kullanıcı adı"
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
                          {t === '' ? 'Unvan: Yok' : t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={100}
                      max={3500}
                      value={newUserRating}
                      onChange={(e) => setNewUserRating(e.target.value)}
                      placeholder="Başlangıç Elo (1500)"
                      className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin font-mono"
                    />
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as 'user' | 'mod')}
                      className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                    >
                      <option value="user">Rol: Oyuncu</option>
                      <option value="mod">Rol: Moderatör</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateUser(false)}
                      className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-xs text-metin-soluk"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-3.5 py-1.5 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold"
                    >
                      Oluştur ve Kodu Al
                    </button>
                  </div>

                  {createdCredential && (
                    <div className="rounded-xl bg-ana/15 border border-ana/40 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-metin">{createdCredential.handle}</span> için
                        tek seferlik giriş kodu:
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
                            <Check className="w-3.5 h-3.5 text-ana" /> Kopyalandı
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Kodu Kopyala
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
                      Detayı Kapat
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">Aktif Oturum</span>
                      <span className="font-mono font-bold text-metin">
                        {selectedDetail.activeSessions}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">Arkadaş / Engel</span>
                      <span className="font-mono font-bold text-metin">
                        {selectedDetail.friendsCount} / {selectedDetail.blockedCount}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">Kayıtlı Maç</span>
                      <span className="font-mono font-bold text-metin">
                        {selectedDetail.recentGames.length}
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
                      <span className="text-metin-soluk block">Hakkındaki Şikayet</span>
                      <span className="font-mono font-bold text-tehlike">
                        {selectedDetail.reportsAgainst.length}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-metin-soluk space-y-1">
                    <p>Giriş yöntemi · {selectedDetail.loginMethod === 'password' ? 'Şifre' : selectedDetail.loginMethod === 'google' ? 'Google' : 'Eski hesap kodu'}</p>
                    {selectedDetail.profile.banned && <p>Yasak · {selectedDetail.profile.bannedUntil ? new Date(selectedDetail.profile.bannedUntil).toLocaleString('tr') : 'Süresiz'} · {selectedDetail.profile.banReason}</p>}
                    {!!selectedDetail.reportsAgainst.length && <details>
                      <summary className="cursor-pointer text-safran">Oyuncu hakkındaki şikayetler</summary>
                      {selectedDetail.reportsAgainst.map(r => <p key={r.id} className="py-1 break-words">{r.reporterHandle} · {REPORT_CATEGORY_LABELS[r.category]} · {r.reason}</p>)}
                    </details>}
                  </div>
                  <form onSubmit={handleSaveUserEdit} className="space-y-2.5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">Kullanıcı Adı</span>
                        <input
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value)}
                          maxLength={20}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">Unvan</span>
                        <select
                          aria-label="Unvan"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value as PlayerTitle | '')}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin"
                        >
                          {TITLE_OPTIONS.map((t) => (
                            <option key={t || 'none'} value={t}>
                              {t === '' ? 'Yok' : t}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">Yetki Rolü</span>
                        <select
                          value={selectedDetail.profile.role === 'admin' ? 'admin' : editRole}
                          disabled={selectedDetail.profile.role === 'admin'}
                          onChange={(e) => setEditRole(e.target.value as 'user' | 'mod')}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin disabled:opacity-50"
                        >
                          {selectedDetail.profile.role === 'admin' && <option value="admin">Yönetici</option>}
                          <option value="user">Oyuncu (user)</option>
                          <option value="mod">Moderatör (mod)</option>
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
                        <span className="text-[11px] text-metin-soluk">Galibiyet</span>
                        <input
                          type="number"
                          value={editWins}
                          disabled={editResetStats}
                          onChange={(e) => setEditWins(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">Berabere</span>
                        <input
                          type="number"
                          value={editDraws}
                          disabled={editResetStats}
                          onChange={(e) => setEditDraws(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-metin-soluk">Mağlubiyet</span>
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
                        Puanı Sıfırla
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-metin cursor-pointer pt-4">
                        <input
                          type="checkbox"
                          checked={editResetStats}
                          onChange={(e) => setEditResetStats(e.target.checked)}
                          className="accent-[var(--ana)]"
                        />
                        İstatistiği Sıfırla
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-tehlike cursor-pointer pt-4">
                        <input
                          type="checkbox"
                          checked={editClearGames}
                          onChange={(e) => setEditClearGames(e.target.checked)}
                          className="accent-[var(--tehlike)]"
                        />
                        Maçları Sil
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
                              Oturumları Düşür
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
                                ? 'Onayla: Hesabı Sil!'
                                : 'Hesabı Sil'}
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
                        Değişiklikleri Kaydet
                      </button>
                    </div>
                  </form>

                  {selectedDetail.recentGames.length > 0 && (
                    <div className="pt-2 border-t border-cizgi space-y-1.5">
                      <div className="text-[11px] font-bold text-metin-soluk">
                        Son Bulut Maçları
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
                              İncele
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
                    Eşleşen kullanıcı bulunamadı.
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
                            ({u.stats.wins}G/{u.stats.draws}B/{u.stats.losses}M)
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
                              YASAKLI
                            </span>
                          )}
                          {isMuted && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran/20 text-safran font-bold">
                              SUSTURULMUŞ
                            </span>
                          )}
                        </div>
                        {u.activeRoomCode && (
                          <div className="text-[11px] text-metin-soluk">
                            Aktif oda:{' '}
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
                          Detay / Düzenle
                        </button>

                        <select
                              aria-label={`${u.handle} unvanı`}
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
                                  {t === '' ? 'Unvan yok' : t}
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
                                <Volume2 className="w-3 h-3" /> Aç
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setPenalty({ id: u.userId, name: u.handle, action: 'mute' })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                              >
                                <MessageSquareOff className="w-3 h-3" /> Sustur
                              </button>
                            )}

                            {u.banned ? (
                              <button
                                type="button"
                                onClick={() => void handleUserModeration(u.userId, 'unban')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                              >
                                <Award className="w-3 h-3" /> Yasağı Kaldır
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setPenalty({ id: u.userId, name: u.handle, action: 'ban' })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                              >
                                <Ban className="w-3 h-3" /> Yasakla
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
                  Toplam <b className="text-metin">{rooms.length}</b> oda listeleniyor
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
                    {confirmKey === 'rooms-clear-q' ? 'Onayla: Kuyruğu Sil' : 'Kuyruğu Temizle'}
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
                      ? 'Onayla: Vitrin Listesini Sil'
                      : 'Bekleyen Listeyi Temizle'}
                  </button>
                </div>
              </div>

              <form className="flex flex-wrap gap-2 text-xs" onSubmit={e => {
                e.preventDefault();
                const code = roomInput.trim().toUpperCase();
                if (code === roomLookup) void loadTabData('rooms');
                else { setRooms([]); setRoomLookup(code); }
              }}>
                <input value={roomInput} placeholder="Oda kodu" aria-label="Oda kodu" maxLength={12}
                  onChange={e => setRoomInput(e.target.value.toUpperCase())}
                  className="min-w-0 flex-1 bg-zemin rounded-lg px-3 py-2 border border-cizgi" />
                <button className="bg-ana text-ana-ustu font-semibold px-3 py-2 rounded-lg">Odayı bul</button>
                {roomLookup && <button type="button" onClick={() => { setRoomInput(''); setRoomLookup(''); }}>Listeye dön</button>}
              </form>
              {rooms.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  {roomLookup ? 'Bu kodla oda bulunamadı.' : 'Şu anda aktif veya açık oda yok.'}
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
                          {r.isPublic ? 'Açık' : 'Gizli'} • {r.rated ? 'Puanlı' : 'Puansız'}
                        </span>
                        <span className="text-[11px] font-mono text-metin-soluk">
                          {Math.ceil(r.ply / 2)} hamle • {r.spectatorCount} izleyici
                        </span>
                      </div>
                      <div className="text-xs text-metin-soluk">
                        ♔ {r.whiteName || 'Bekleniyor'} vs ♚ {r.blackName || 'Bekleniyor'}
                        {r.result ? ` • Sonuç: ${r.result}` : ''}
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
                      <Eye className="w-3.5 h-3.5" /> İzle
                    </button>
                  </div>

                  {/* Oda Müdahale Komutları */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'abort', reason: 'Yönetici tarafından iptal edildi.' },
                          'Oda iptal edildi'
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-tehlike/15 text-tehlike border border-tehlike/35 font-semibold"
                    >
                      İptal Et
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'force_result', result: '1-0' },
                          '1-0 karara bağlandı'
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
                          '½-½ berabere'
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
                          '0-1 karara bağlandı'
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
                          'Beyaz +60s'
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi inline-flex items-center gap-1 font-mono"
                    >
                      <Clock className="w-3 h-3 text-ana" /> +60s B
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'adjust_clock', side: 'b', deltaSeconds: 60 },
                          'Siyah +60s'
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi inline-flex items-center gap-1 font-mono"
                    >
                      <Clock className="w-3 h-3 text-safran" /> +60s S
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'clear_chat' },
                          'Sohbet temizlendi'
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
                    >
                      Sohbeti Temizle
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoomCmd(
                          r.roomCode,
                          { action: 'delete_listing' },
                          'Vitrinden kaldırıldı'
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-tehlike"
                    >
                      Listeden Kaldır
                    </button>
                  </div>

                  {r.status !== 'finished' && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {(['w','b'] as const).map(side => {
                        const name = side === 'w' ? r.whiteName : r.blackName;
                        if (!name) return null;
                        return <button key={side} className="text-tehlike rounded-lg border border-tehlike/30 px-2 py-1"
                          onClick={() => void handleRoomCmd(r.roomCode, { action: 'kick_player', side }, name + ' bağlantısı kesildi')}>
                          {side === 'w' ? 'Beyaz' : 'Siyah'} bağlantısını kes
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
                      placeholder="Odaya yönetici duyurusu gönder…"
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
                          'Duyuru gönderildi'
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-safran text-safran-ustu text-xs font-bold shrink-0"
                    >
                      Gönder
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
                      {f === 'open' ? 'Açık' : f === 'resolved' ? 'Çözülen' : f === 'dismissed' ? 'Kapatılan' : 'Tümü'}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => void handleBulkReports('resolved')}
                    className="px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana font-semibold"
                  >
                    Tüm Açıkları Çöz
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkReports('dismissed')}
                    className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin font-semibold"
                  >
                    Tüm Açıkları Kapat
                  </button>
                </div>
              </div>

              {reports.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  Bu filtrede şikayet kaydı bulunmuyor.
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
                        Hedef: {rep.targetHandle || rep.targetUserId || '—'}
                      </span>
                      <span className="text-metin-soluk">
                        Bildiren: <b className="text-metin">{rep.reporterHandle}</b>
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-metin-soluk">
                      {new Date(rep.createdAt).toLocaleString('tr-TR')} • {rep.status}
                    </span>
                  </div>

                  {rep.chatSnippet && rep.chatSnippet.length > 0 && (
                    <details className="text-xs space-y-1 text-metin-soluk">
                      <summary className="text-ana cursor-pointer">Sohbet kaydı ({rep.chatSnippet.length})</summary>
                      {rep.chatSnippet.map(msg => <p key={msg.id} className="break-words"><b>{msg.sender}</b> · {msg.text}</p>)}
                    </details>
                  )}
                  {rep.status === 'open' ? (
                    <input className="w-full p-2 rounded-lg bg-yuzey border border-cizgi text-xs"
                      maxLength={300} placeholder="İnceleme notu (isteğe bağlı)"
                      value={notes[rep.id] ?? rep.resolutionNote ?? ''}
                      onChange={e => setNotes({ ...notes, [rep.id]: e.target.value })} />
                  ) : (
                    <div className="flex flex-wrap gap-2 items-center text-xs">
                      <span className="break-words">{rep.resolvedBy} · {rep.resolutionNote || 'Not yok'}</span>
                      <button className="p-2 text-ana" onClick={() => void handleReportStatus(rep.id, 'open')}>Yeniden aç</button>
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
                    }}>Oyuncuyu incele</button>}
                    {rep.pgn && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectPgn(rep.pgn!, `Şikayet: ${rep.targetHandle || rep.id}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 border border-ana/40 text-ana font-semibold"
                      >
                        <BarChart3 className="w-3.5 h-3.5" /> Stockfish İncele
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
                        <Eye className="w-3.5 h-3.5 text-ana" /> Odayı İzle ({rep.roomCode})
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
                          <MessageSquareOff className="w-3.5 h-3.5" /> Sustur
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPenalty({ id: rep.targetUserId!, name: rep.targetHandle, action: 'ban', reason: rep.reason })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                        >
                          <Ban className="w-3.5 h-3.5" /> Yasakla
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
                          <CheckCircle2 className="w-3.5 h-3.5" /> Çözüldü
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReportStatus(rep.id, 'dismissed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 text-metin-soluk hover:text-metin"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Kapat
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
                      {confirmKey === `del-rep-${rep.id}` ? 'Silmeyi Onayla' : 'Sil'}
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
                  <div className="font-bold text-safran">Pasif İnceleme Sırası</div>
                  <div className="text-[11px] text-metin-soluk mt-0.5">
                    Otomatik yasaklama yapılmaz — yalnızca yönetici incelemesi içindir. Yüksek motor
                    doğruluğu ve olağandışı sabit hamle süresi sinyalleri burada listelenir.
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
                      ? 'Bekleyen'
                      : f === 'reviewed'
                        ? 'İncelendi'
                        : f === 'cleared'
                          ? 'Temiz'
                          : 'Tümü'}
                  </button>
                ))}
              </div>

              {fairPlayFlags.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  Bu filtrede Fair Play inceleme kaydı bulunmuyor.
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
                        Skor {flag.score}/100
                      </span>
                      <span className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi font-mono text-[10px] text-metin-soluk">
                        Oda {flag.roomCode}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-yuzey-2 text-[10px] text-metin-soluk">
                        {flag.status === 'pending'
                          ? 'Bekliyor'
                          : flag.status === 'reviewed'
                            ? 'İncelendi'
                            : 'Temiz'}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-metin-soluk">
                      {new Date(flag.createdAt).toLocaleString('tr-TR')}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3 text-[11px] font-mono text-metin-soluk">
                    {flag.accuracy !== undefined && (
                      <span>Doğruluk: %{flag.accuracy.toFixed(1)}</span>
                    )}
                    {flag.timingCv !== undefined && <span>Süre CV: {flag.timingCv}</span>}
                    {flag.reviewedBy && <span>İnceleyen: {flag.reviewedBy}</span>}
                  </div>

                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-metin">
                    {flag.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button className="text-ana p-2" onClick={() => {
                        setTab('users'); void handleOpenUserDetail(flag.targetUserId);
                      }}>Oyuncuyu incele</button>
                    {flag.pgn && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onInspectPgn(flag.pgn, `Fair Play • ${flag.targetHandle}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
                      >
                        <BarChart3 className="w-3.5 h-3.5 text-ana" /> PGN İncele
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
                              setActionMsg(`${flag.targetHandle} kaydı incelendi olarak işaretlendi.`);
                            } else {
                              setErrorMsg(res.error || 'Güncellenemedi.');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> İncelendi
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
                              setActionMsg(`${flag.targetHandle} kaydı temiz olarak işaretlendi.`);
                            } else {
                              setErrorMsg(res.error || 'Güncellenemedi.');
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Temiz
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
                  <Settings className="w-4 h-4 text-ana" /> Marka ve Kapak Başlıkları
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">Site Adı (Sekme ve Menü)</span>
                    <input
                      value={cfgSiteName}
                      onChange={(e) => setCfgSiteName(e.target.value)}
                      maxLength={32}
                      className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin font-semibold"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">Kapak Başlığı (H1)</span>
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
                    Kapak Alt Satırı (isteğe bağlı, boş bırakılabilir)
                  </span>
                  <input
                    value={cfgHeroSubtitle}
                    onChange={(e) => setCfgHeroSubtitle(e.target.value)}
                    placeholder="Örn: Hafta sonu Yıldırım Turnuvası başlıyor..."
                    maxLength={140}
                    className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
                  />
                </label>
              </div>

              <section className="bg-zemin border border-cizgi rounded-xl p-3 space-y-2 text-xs">
                <label className="block font-semibold">Google ile giriş · Web istemci kimliği
                  <input autoComplete="off" value={googleId} onChange={e => setGoogleId(e.target.value)}
                    placeholder="….apps.googleusercontent.com"
                    className="block w-full mt-2 bg-yuzey rounded-lg border border-cizgi p-2 font-mono font-normal"/>
                </label>
                <p className="text-metin-soluk">Yalnızca herkese açık istemci kimliğini gir. Gizli anahtar girme. Google Cloud’da izin verilen JavaScript kaynaklarına https://cloudchess.online ve https://www.cloudchess.online adreslerini ekle.</p>
                <a className="text-ana underline" target="_blank" rel="noreferrer" href="https://console.cloud.google.com/auth/clients">Google Cloud istemcilerini aç</a>
              </section>

              {/* Site Geneli Üst Duyuru Bandı */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-metin">
                    <Megaphone className="w-4 h-4 text-safran" /> Sabit Site Duyuru Bandı
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgBannerEnabled}
                      onChange={(e) => setCfgBannerEnabled(e.target.checked)}
                      className="accent-[var(--ana)]"
                    />
                    Duyuru Bandını Göster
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
                    placeholder="Tüm sayfalarda üstte görünecek sabit duyuru metni..."
                    maxLength={240}
                    className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-metin"
                  />
                </div>
              </div>

              {/* Bakım ve Güvenlik Kısıtlamaları */}
              <div className="rounded-xl bg-zemin border border-cizgi p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-metin">
                    <Wrench className="w-4 h-4 text-tehlike" /> Bakım Modu ve Kısıtlama Anahtarları
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-tehlike cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cfgMaintEnabled}
                      onChange={(e) => setCfgMaintEnabled(e.target.checked)}
                      className="accent-[var(--tehlike)]"
                    />
                    Bakım Bandını Etkinleştir
                  </label>
                </div>
                <input
                  value={cfgMaintMsg}
                  onChange={(e) => setCfgMaintMsg(e.target.value)}
                  placeholder="Bakım mesajı..."
                  maxLength={220}
                  className="w-full px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                  {[
                    {
                      label: 'Yeni Kayıtları Durdur',
                      val: cfgDisableReg,
                      set: setCfgDisableReg,
                    },
                    {
                      label: 'Oda Kurmayı Durdur',
                      val: cfgDisableRooms,
                      set: setCfgDisableRooms,
                    },
                    {
                      label: 'Eşleştirme Kuyruğunu Durdur',
                      val: cfgDisableQueue,
                      set: setCfgDisableQueue,
                    },
                    {
                      label: 'Misafir Oda Kurmayı Durdur',
                      val: cfgDisableGuest,
                      set: setCfgDisableGuest,
                    },
                    {
                      label: 'Oda Sohbetlerini Kapat',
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
                <div className="text-xs font-bold text-metin">Oda ve Süre Limitleri</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="text-[11px] text-metin-soluk">
                      Kullanıcı Başına Açık Oda Limiti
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
                    <span className="text-[11px] text-metin-soluk">Varsayılan Süre (Dakika)</span>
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
                    <span className="text-[11px] text-metin-soluk">Varsayılan Ek (Saniye)</span>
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
                  Site Yapılandırmasını Kaydet
                </button>
              </div>
            </form>
          )}

          {/* 6. DENETİM KAYDI SEKMESİ */}
          {tab === 'audit' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 text-xs items-center">
                <input type="search" placeholder="Yönetici, işlem veya hedef ara" value={auditQuery}
                  onChange={e => setAuditQuery(e.target.value)} className="min-w-0 flex-1 p-2 bg-zemin border border-cizgi rounded-lg" />
                <span>{visibleAudit.length} / {auditEntries.length}</span>
                <button disabled={!visibleAudit.length} className="bg-yuzey-2 p-2 rounded-lg" onClick={() => {
                  const a = document.createElement('a');
                  a.href = URL.createObjectURL(new Blob([JSON.stringify(visibleAudit, null, 2)], { type: 'application/json' }));
                  a.download = 'cloudchess-denetim.json';
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                }}>JSON indir</button>
              </div>
              {visibleAudit.length === 0 && !loading && (
                <p className="text-center text-xs text-metin-soluk py-8">
                  Henüz denetim kaydı bulunmuyor.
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
                    {new Date(entry.ts).toLocaleString('tr-TR')}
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
