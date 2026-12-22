import { isEnglish, uiText } from '../i18n/language.ts';
import { SystemHealth } from './SystemHealth';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Flag,
  Globe,
  RefreshCw,
  ScrollText,
  Shield,
  Sliders,
  Users,
  Wrench,
  X,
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
import type { AdminTab, AdminUserItem } from './admin/types';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
import { AdminUsersTab } from './admin/AdminUsersTab';
import { AdminRoomsTab } from './admin/AdminRoomsTab';
import { AdminFairPlayTab, AdminReportsTab } from './admin/AdminModerationTab';
import { AdminAuditTab, AdminSiteTab } from './admin/AdminSiteAuditTab';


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
      <div className="bg-yuzey border border-cizgi rounded-2xl w-full max-w-5xl h-[92vh] supports-[height:100dvh]:h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-metin">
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
          {tab === 'overview' && (
            <AdminOverviewTab
              stats={stats}
              loading={loading}
              confirmKey={confirmKey}
              broadcastTone={broadcastTone}
              broadcastText={broadcastText}
              setBroadcastTone={setBroadcastTone}
              setBroadcastText={setBroadcastText}
              onBroadcast={handleBroadcast}
              onConfirmStep={handleConfirmStep}
              onClearQueue={handleClearQueue}
              onPurgeOpenRooms={handlePurgeOpenRooms}
            />
          )}
          {tab === 'users' && (
            <AdminUsersTab
              users={users}
              loading={loading}
              userQuery={userQuery}
              userFilter={userFilter}
              pagination={pagination}
              confirmKey={confirmKey}
              showCreateUser={showCreateUser}
              newUsername={newUsername}
              newUserTitle={newUserTitle}
              newUserRating={newUserRating}
              newUserRole={newUserRole}
              createdCredential={createdCredential}
              copiedCode={copiedCode}
              selectedDetail={selectedDetail}
              editUsername={editUsername}
              editTitle={editTitle}
              editRole={editRole}
              editRating={editRating}
              editRd={editRd}
              editWins={editWins}
              editDraws={editDraws}
              editLosses={editLosses}
              editResetRating={editResetRating}
              editResetStats={editResetStats}
              editClearGames={editClearGames}
              setUserPage={setUserPage}
              setUserQuery={setUserQuery}
              setUserFilter={setUserFilter}
              setShowCreateUser={setShowCreateUser}
              setCreatedCredential={setCreatedCredential}
              setCopiedCode={setCopiedCode}
              setNewUsername={setNewUsername}
              setNewUserTitle={setNewUserTitle}
              setNewUserRating={setNewUserRating}
              setNewUserRole={setNewUserRole}
              setSelectedDetail={setSelectedDetail}
              setEditUsername={setEditUsername}
              setEditTitle={setEditTitle}
              setEditRole={setEditRole}
              setEditRating={setEditRating}
              setEditRd={setEditRd}
              setEditWins={setEditWins}
              setEditDraws={setEditDraws}
              setEditLosses={setEditLosses}
              setEditResetRating={setEditResetRating}
              setEditResetStats={setEditResetStats}
              setEditClearGames={setEditClearGames}
              setPenalty={(p) => setPenalty({ id: p.id, name: p.name ?? '', action: p.action })}
              onSearchUsers={() => loadTabData('users')}
              onCreateUser={handleCreateUser}
              onSaveUserEdit={handleSaveUserEdit}
              onOpenUserDetail={handleOpenUserDetail}
              onUserModeration={handleUserModeration}
              onConfirmStep={handleConfirmStep}
              onInspectPgn={onInspectPgn}
              onSpectateRoom={onSpectateRoom}
              onClose={onClose}
            />
          )}
          {tab === 'rooms' && (
            <AdminRoomsTab
              rooms={rooms}
              loading={loading}
              confirmKey={confirmKey}
              roomInput={roomInput}
              roomLookup={roomLookup}
              roomMessages={roomMessages}
              setRoomInput={setRoomInput}
              setRoomLookup={setRoomLookup}
              setRooms={setRooms}
              setRoomMessages={setRoomMessages}
              onReloadRooms={() => loadTabData('rooms')}
              onConfirmStep={handleConfirmStep}
              onClearQueue={handleClearQueue}
              onPurgeOpenRooms={handlePurgeOpenRooms}
              onRoomCmd={handleRoomCmd}
              onSpectateRoom={onSpectateRoom}
              onClose={onClose}
            />
          )}
          {tab === 'reports' && (
            <AdminReportsTab
              reports={reports}
              loading={loading}
              reportFilter={reportFilter}
              notes={notes}
              confirmKey={confirmKey}
              setReportFilter={setReportFilter}
              setNotes={setNotes}
              setTab={setTab}
              setPenalty={(p) =>
                setPenalty({ id: p.id, name: p.name ?? '', action: p.action, reason: p.reason })
              }
              onBulkReports={handleBulkReports}
              onReportStatus={handleReportStatus}
              onDeleteReport={handleDeleteReport}
              onConfirmStep={handleConfirmStep}
              onOpenUserDetail={handleOpenUserDetail}
              onInspectPgn={onInspectPgn}
              onSpectateRoom={onSpectateRoom}
              onClose={onClose}
            />
          )}
          {tab === 'fairplay' && (
            <AdminFairPlayTab
              fairPlayFlags={fairPlayFlags}
              loading={loading}
              fairPlayFilter={fairPlayFilter}
              setFairPlayFilter={setFairPlayFilter}
              setFairPlayFlags={setFairPlayFlags}
              setTab={setTab}
              onOpenUserDetail={handleOpenUserDetail}
              onInspectPgn={onInspectPgn}
              onUpdateFairPlayFlag={onUpdateFairPlayFlag}
              onClearFeedback={clearFeedback}
              onActionMsg={setActionMsg}
              onErrorMsg={setErrorMsg}
              onClose={onClose}
            />
          )}
          {tab === 'site' && (
            <AdminSiteTab
              loading={loading}
              cfgSiteName={cfgSiteName}
              cfgHeroTitle={cfgHeroTitle}
              cfgHeroSubtitle={cfgHeroSubtitle}
              googleId={googleId}
              cfgBannerEnabled={cfgBannerEnabled}
              cfgBannerTone={cfgBannerTone}
              cfgBannerText={cfgBannerText}
              cfgMaintEnabled={cfgMaintEnabled}
              cfgMaintMsg={cfgMaintMsg}
              cfgDisableReg={cfgDisableReg}
              cfgDisableRooms={cfgDisableRooms}
              cfgDisableQueue={cfgDisableQueue}
              cfgDisableGuest={cfgDisableGuest}
              cfgDisableChat={cfgDisableChat}
              cfgMaxOpenRooms={cfgMaxOpenRooms}
              cfgDefaultMin={cfgDefaultMin}
              cfgDefaultInc={cfgDefaultInc}
              setCfgSiteName={setCfgSiteName}
              setCfgHeroTitle={setCfgHeroTitle}
              setCfgHeroSubtitle={setCfgHeroSubtitle}
              setGoogleId={setGoogleId}
              setCfgBannerEnabled={setCfgBannerEnabled}
              setCfgBannerTone={setCfgBannerTone}
              setCfgBannerText={setCfgBannerText}
              setCfgMaintEnabled={setCfgMaintEnabled}
              setCfgMaintMsg={setCfgMaintMsg}
              setCfgDisableReg={setCfgDisableReg}
              setCfgDisableRooms={setCfgDisableRooms}
              setCfgDisableQueue={setCfgDisableQueue}
              setCfgDisableGuest={setCfgDisableGuest}
              setCfgDisableChat={setCfgDisableChat}
              setCfgMaxOpenRooms={setCfgMaxOpenRooms}
              setCfgDefaultMin={setCfgDefaultMin}
              setCfgDefaultInc={setCfgDefaultInc}
              onSaveSiteConfig={handleSaveSiteConfig}
            />
          )}
          {tab === 'audit' && (
            <AdminAuditTab
              auditEntries={auditEntries}
              visibleAudit={visibleAudit}
              auditQuery={auditQuery}
              loading={loading}
              setAuditQuery={setAuditQuery}
            />
          )}
        </div>
      </div>
    </div>
  );
}
