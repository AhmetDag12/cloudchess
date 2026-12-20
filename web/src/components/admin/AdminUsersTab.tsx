import {
  Award,
  Ban,
  Check,
  Copy,
  Edit3,
  KeyRound,
  MessageSquareOff,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
  Volume2,
} from 'lucide-react';
import type { AdminUserDetail, PlayerTitle } from '../../../../shared/protocol';
import { isEnglish, uiText } from '../../i18n/language.ts';
import { TitleBadge } from '../TitleBadge';
import { REPORT_CATEGORY_LABELS, TITLE_OPTIONS, type AdminUserItem } from './types';

interface AdminUsersTabProps {
  users: AdminUserItem[];
  loading: boolean;
  userQuery: string;
  userFilter: string;
  pagination: { total: number; pages: number; page: number };
  confirmKey: string | null;
  showCreateUser: boolean;
  newUsername: string;
  newUserTitle: PlayerTitle | '';
  newUserRating: string;
  newUserRole: 'user' | 'mod';
  createdCredential: { handle: string; accountCode: string } | null;
  copiedCode: boolean;
  selectedDetail: AdminUserDetail | null;
  editUsername: string;
  editTitle: PlayerTitle | '';
  editRole: 'user' | 'mod';
  editRating: string;
  editRd: string;
  editWins: string;
  editDraws: string;
  editLosses: string;
  editResetRating: boolean;
  editResetStats: boolean;
  editClearGames: boolean;
  setUserPage: (p: number) => void;
  setUserQuery: (q: string) => void;
  setUserFilter: (f: string) => void;
  setShowCreateUser: React.Dispatch<React.SetStateAction<boolean>>;
  setCreatedCredential: (c: { handle: string; accountCode: string } | null) => void;
  setCopiedCode: (v: boolean) => void;
  setNewUsername: (v: string) => void;
  setNewUserTitle: (v: PlayerTitle | '') => void;
  setNewUserRating: (v: string) => void;
  setNewUserRole: (v: 'user' | 'mod') => void;
  setSelectedDetail: (d: AdminUserDetail | null) => void;
  setEditUsername: (v: string) => void;
  setEditTitle: (v: PlayerTitle | '') => void;
  setEditRole: (v: 'user' | 'mod') => void;
  setEditRating: (v: string) => void;
  setEditRd: (v: string) => void;
  setEditWins: (v: string) => void;
  setEditDraws: (v: string) => void;
  setEditLosses: (v: string) => void;
  setEditResetRating: (v: boolean) => void;
  setEditResetStats: (v: boolean) => void;
  setEditClearGames: (v: boolean) => void;
  setPenalty: (p: { id: string; name?: string; action: 'mute' | 'ban' }) => void;
  onSearchUsers: () => void | Promise<void>;
  onCreateUser: (e: React.FormEvent) => void;
  onSaveUserEdit: (e: React.FormEvent) => void;
  onOpenUserDetail: (userId: string) => void | Promise<void>;
  onUserModeration: (
    userId: string,
    action: 'set_title' | 'unmute' | 'unban' | 'revoke_sessions' | 'delete_account',
    extra?: { title?: PlayerTitle | null }
  ) => void | Promise<void>;
  onConfirmStep: (key: string, action: () => void | Promise<void>) => void;
  onInspectPgn: (pgn: string, title?: string) => void;
  onSpectateRoom: (roomCode: string) => void;
  onClose: () => void;
}

export function AdminUsersTab(props: AdminUsersTabProps) {
  const {
    users,
    loading,
    userQuery,
    userFilter,
    pagination,
    confirmKey,
    showCreateUser,
    createdCredential,
    copiedCode,
    selectedDetail,
  } = props;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <div className="flex-1 min-w-[200px] flex gap-2">
          <input
            value={userQuery}
            onChange={(e) => {
              props.setUserPage(1);
              props.setUserQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void props.onSearchUsers();
            }}
            placeholder={uiText('Ad, #etiket veya ID ara', 'Search by name, tag or ID')}
            className="flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin"
          />
          <button
            type="button"
            onClick={() => void props.onSearchUsers()}
            className="px-3.5 py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Search className="w-3.5 h-3.5" />
            {uiText('Ara', 'Search')}
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            props.setShowCreateUser((v) => !v);
            props.setCreatedCredential(null);
          }}
          className="px-3.5 py-2 rounded-xl bg-safran text-safran-ustu text-xs font-bold inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {uiText('Yeni Hesap Oluştur', 'New account')}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select
          aria-label={uiText('Kullanıcı filtresi', 'User filter')}
          value={userFilter}
          onChange={(e) => {
            props.setUserPage(1);
            props.setUserFilter(e.target.value);
          }}
          className="rounded-lg border border-cizgi bg-zemin py-2 px-2 text-metin"
        >
          <option value="all">{uiText('Tümü · Reyting', 'All · Rating')}</option>
          <option value="recent">{uiText('Yeni kayıtlar', 'New accounts')}</option>
          <option value="titled">{uiText('Unvanlı oyuncular', 'Titled players')}</option>
          <option value="admin">{uiText('Yöneticiler', 'Admins')}</option>
          <option value="mod">{uiText('Moderatörler', 'Moderators')}</option>
          <option value="muted">{uiText('Susturulanlar', 'Muted')}</option>
          <option value="banned">{uiText('Yasaklılar', 'Banned')}</option>
        </select>
        <span className="text-metin-soluk">
          {pagination.total} {uiText('hesap', 'accounts')}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            disabled={loading || pagination.page <= 1}
            className="p-2 bg-yuzey-2 rounded-lg disabled:opacity-40"
            onClick={() => props.setUserPage(pagination.page - 1)}
          >
            {uiText('Önceki', 'Previous')}
          </button>
          <span>
            {pagination.page} / {pagination.pages}
          </span>
          <button
            disabled={loading || pagination.page >= pagination.pages}
            className="p-2 bg-yuzey-2 rounded-lg disabled:opacity-40"
            onClick={() => props.setUserPage(pagination.page + 1)}
          >
            {uiText('Sonraki', 'Next')}
          </button>
        </div>
      </div>

      {showCreateUser && (
        <form
          onSubmit={props.onCreateUser}
          className="rounded-xl bg-zemin border border-safran/40 p-3.5 space-y-3"
        >
          <div className="text-xs font-bold text-metin flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-safran" />{' '}
            {uiText('Yönetici Tarafından Hesap Oluştur', 'Create account as admin')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              value={props.newUsername}
              onChange={(e) => props.setNewUsername(e.target.value)}
              placeholder={uiText('Kullanıcı adı', 'Username')}
              maxLength={20}
              className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
            />
            <select
              value={props.newUserTitle}
              onChange={(e) => props.setNewUserTitle(e.target.value as PlayerTitle | '')}
              className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
            >
              {TITLE_OPTIONS.map((t) => (
                <option key={t || 'none'} value={t}>
                  {t === '' ? uiText('Unvan: Yok', 'No title') : t}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={100}
              max={3500}
              value={props.newUserRating}
              onChange={(e) => props.setNewUserRating(e.target.value)}
              placeholder={uiText('Başlangıç Elo (1500)', 'Starting rating (1500)')}
              className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin font-mono"
            />
            <select
              value={props.newUserRole}
              onChange={(e) => props.setNewUserRole(e.target.value as 'user' | 'mod')}
              className="px-2.5 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin"
            >
              <option value="user">{uiText('Rol: Oyuncu', 'Role — Player')}</option>
              <option value="mod">{uiText('Rol: Moderatör', 'Role — Moderator')}</option>
            </select>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => props.setShowCreateUser(false)}
              className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-xs text-metin-soluk"
            >
              {uiText('Vazgeç', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-bold"
            >
              {uiText('Oluştur ve Kodu Al', 'Create and get code')}
            </button>
          </div>

          {createdCredential && (
            <div className="rounded-xl bg-ana/15 border border-ana/40 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-metin">{createdCredential.handle}</span>{' '}
                {uiText('için tek seferlik giriş kodu:', 'single-use sign-in code')}
                <span className="ml-2 font-mono font-bold text-ana">
                  {createdCredential.accountCode}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(createdCredential.accountCode);
                  props.setCopiedCode(true);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yuzey border border-cizgi text-xs font-semibold"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-ana" /> {uiText('Kopyalandı', 'Copied')}
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> {uiText('Kodu Kopyala', 'Copy code')}
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      )}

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
              onClick={() => props.setSelectedDetail(null)}
              className="text-xs px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
            >
              {uiText('Detayı Kapat', 'Close details')}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
              <span className="text-metin-soluk block">
                {uiText('Aktif Oturum', 'Active sessions')}
              </span>
              <span className="font-mono font-bold text-metin">
                {selectedDetail.activeSessions}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
              <span className="text-metin-soluk block">
                {uiText('Arkadaş / Engel', 'Friends / Blocked')}
              </span>
              <span className="font-mono font-bold text-metin">
                {selectedDetail.friendsCount} / {selectedDetail.blockedCount}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
              <span className="text-metin-soluk block">
                {uiText('Kayıtlı Maç', 'Saved games')}
              </span>
              <span className="font-mono font-bold text-metin">
                {selectedDetail.recentGames.length}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-yuzey border border-cizgi">
              <span className="text-metin-soluk block">
                {uiText('Hakkındaki Şikayet', 'Reports against user')}
              </span>
              <span className="font-mono font-bold text-tehlike">
                {selectedDetail.reportsAgainst.length}
              </span>
            </div>
          </div>

          <div className="text-xs text-metin-soluk space-y-1">
            <p>
              {uiText('Giriş yöntemi ·', 'Sign-in method ·')}{' '}
              {selectedDetail.loginMethod === 'password'
                ? uiText('Şifre', 'Password')
                : selectedDetail.loginMethod === 'google'
                  ? 'Google'
                  : uiText('Eski hesap kodu', 'Old account code')}
            </p>
            {selectedDetail.profile.banned && (
              <p>
                {uiText('Yasak ·', 'Ban ·')}{' '}
                {selectedDetail.profile.bannedUntil
                  ? new Date(selectedDetail.profile.bannedUntil).toLocaleString('tr')
                  : uiText('Süresiz', 'Indefinite')}{' '}
                · {selectedDetail.profile.banReason}
              </p>
            )}
            {!!selectedDetail.reportsAgainst.length && (
              <details>
                <summary className="cursor-pointer text-safran">
                  {uiText('Oyuncu hakkındaki şikayetler', 'Reports against player')}
                </summary>
                {selectedDetail.reportsAgainst.map((r) => (
                  <p key={r.id} className="py-1 break-words">
                    {r.reporterHandle} · {REPORT_CATEGORY_LABELS[r.category]} · {r.reason}
                  </p>
                ))}
              </details>
            )}
          </div>

          <form onSubmit={props.onSaveUserEdit} className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-metin-soluk">
                  {uiText('Kullanıcı Adı', 'Username')}
                </span>
                <input
                  value={props.editUsername}
                  onChange={(e) => props.setEditUsername(e.target.value)}
                  maxLength={20}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-metin-soluk">{uiText('Unvan', 'Title')}</span>
                <select
                  aria-label={uiText('Unvan', 'Title')}
                  value={props.editTitle}
                  onChange={(e) => props.setEditTitle(e.target.value as PlayerTitle | '')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin"
                >
                  {TITLE_OPTIONS.map((t) => (
                    <option key={t || 'none'} value={t}>
                      {t === '' ? uiText('Yok', 'None') : t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-metin-soluk">
                  {uiText('Yetki Rolü', 'Role')}
                </span>
                <select
                  value={selectedDetail.profile.role === 'admin' ? 'admin' : props.editRole}
                  disabled={selectedDetail.profile.role === 'admin'}
                  onChange={(e) => props.setEditRole(e.target.value as 'user' | 'mod')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin disabled:opacity-50"
                >
                  {selectedDetail.profile.role === 'admin' && (
                    <option value="admin">{uiText('Yönetici', 'Admin')}</option>
                  )}
                  <option value="user">{uiText('Oyuncu (user)', 'Player (user)')}</option>
                  <option value="mod">{uiText('Moderatör (mod)', 'Moderator (mod)')}</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="space-y-1">
                  <span className="text-[11px] text-metin-soluk">Elo</span>
                  <input
                    type="number"
                    value={props.editRating}
                    disabled={props.editResetRating}
                    onChange={(e) => props.setEditRating(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-metin-soluk">RD</span>
                  <input
                    type="number"
                    value={props.editRd}
                    disabled={props.editResetRating}
                    onChange={(e) => props.setEditRd(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs items-center">
              <label className="space-y-1">
                <span className="text-[11px] text-metin-soluk">{uiText('Galibiyet', 'Win')}</span>
                <input
                  type="number"
                  value={props.editWins}
                  disabled={props.editResetStats}
                  onChange={(e) => props.setEditWins(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-metin-soluk">{uiText('Berabere', 'Draw')}</span>
                <input
                  type="number"
                  value={props.editDraws}
                  disabled={props.editResetStats}
                  onChange={(e) => props.setEditDraws(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-metin-soluk">
                  {uiText('Mağlubiyet', 'Loss')}
                </span>
                <input
                  type="number"
                  value={props.editLosses}
                  disabled={props.editResetStats}
                  onChange={(e) => props.setEditLosses(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin font-mono"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-metin cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={props.editResetRating}
                  onChange={(e) => props.setEditResetRating(e.target.checked)}
                  className="accent-[var(--ana)]"
                />
                {uiText('Puanı Sıfırla', 'Reset rating')}
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-metin cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={props.editResetStats}
                  onChange={(e) => props.setEditResetStats(e.target.checked)}
                  className="accent-[var(--ana)]"
                />
                {uiText('İstatistiği Sıfırla', 'Reset stats')}
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-tehlike cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={props.editClearGames}
                  onChange={(e) => props.setEditClearGames(e.target.checked)}
                  className="accent-[var(--tehlike)]"
                />
                {uiText('Maçları Sil', 'Delete games')}
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {selectedDetail.profile.role !== 'admin' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        void props.onUserModeration(
                          selectedDetail.profile.userId,
                          'revoke_sessions'
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-medium hover:border-safran/60 inline-flex items-center gap-1"
                    >
                      <KeyRound className="w-3 h-3 text-safran" />
                      {uiText('Oturumları Düşür', 'Revoke sessions')}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        props.onConfirmStep(`del-user-${selectedDetail.profile.userId}`, () =>
                          props.onUserModeration(selectedDetail.profile.userId, 'delete_account')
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
                        ? uiText('Onayla: Hesabı Sil!', 'Confirm account deletion')
                        : uiText('Hesabı Sil', 'Delete account')}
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
                {uiText('Değişiklikleri Kaydet', 'Save changes')}
              </button>
            </div>
          </form>

          {selectedDetail.recentGames.length > 0 && (
            <div className="pt-2 border-t border-cizgi space-y-1.5">
              <div className="text-[11px] font-bold text-metin-soluk">
                {uiText('Son Bulut Maçları', 'Recent cloud games')}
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
                        props.onClose();
                        props.onInspectPgn(g.pgn, g.opening);
                      }}
                      className="px-2 py-0.5 rounded bg-[var(--bilgi-yuzey)] text-bilgi font-semibold shrink-0"
                    >
                      {uiText('İncele', 'Review')}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        {users.length === 0 && !loading && (
          <p className="text-center text-xs text-metin-soluk py-6">
            {uiText('Eşleşen kullanıcı bulunamadı.', 'No matching users.')}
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
                  <span className="font-mono text-xs font-bold text-metin">{u.handle}</span>
                  <span className="font-mono text-[11px] text-ana font-semibold tabular">
                    {u.rating.rating}
                  </span>
                  <span className="text-[10px] font-mono text-metin-soluk">
                    ({u.stats.wins}
                    {uiText('G/', 'W/')}
                    {u.stats.draws}
                    {uiText('B/', 'D/')}
                    {u.stats.losses}
                    {uiText('M)', 'L)')}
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
                      {uiText('YASAKLI', 'BANNED')}
                    </span>
                  )}
                  {isMuted && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran/20 text-safran font-bold">
                      {uiText('SUSTURULMUŞ', 'MUTED')}
                    </span>
                  )}
                </div>
                {u.activeRoomCode && (
                  <div className="text-[11px] text-metin-soluk">
                    {uiText('Aktif oda:', 'Active room')}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        props.onClose();
                        props.onSpectateRoom(u.activeRoomCode!);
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
                  onClick={() => void props.onOpenUserDetail(u.userId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bilgi-yuzey)] border border-[var(--bilgi-cizgi)] text-bilgi font-semibold"
                >
                  <Edit3 className="w-3 h-3" />
                  {uiText('Detay / Düzenle', 'Details / Edit')}
                </button>

                <select
                  aria-label={isEnglish() ? `${u.handle} title` : `${u.handle} unvanı`}
                  value={u.title ?? ''}
                  onChange={(e) => {
                    const val = e.target.value as PlayerTitle | '';
                    void props.onUserModeration(u.userId, 'set_title', {
                      title: val === '' ? null : val,
                    });
                  }}
                  className="px-2 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] text-metin font-mono"
                >
                  {TITLE_OPTIONS.map((t) => (
                    <option key={t || 'none'} value={t}>
                      {t === '' ? uiText('Unvan yok', 'No title') : t}
                    </option>
                  ))}
                </select>

                {!isAdminTarget && (
                  <>
                    {isMuted ? (
                      <button
                        type="button"
                        onClick={() => void props.onUserModeration(u.userId, 'unmute')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                      >
                        <Volume2 className="w-3 h-3" /> {uiText('Aç', 'Open')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          props.setPenalty({ id: u.userId, name: u.handle, action: 'mute' })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-safran/20 text-safran font-semibold"
                      >
                        <MessageSquareOff className="w-3 h-3" /> {uiText('Sustur', 'Mute')}
                      </button>
                    )}

                    {u.banned ? (
                      <button
                        type="button"
                        onClick={() => void props.onUserModeration(u.userId, 'unban')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ana/20 text-ana font-semibold"
                      >
                        <Award className="w-3 h-3" /> {uiText('Yasağı Kaldır', 'Unban')}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          props.setPenalty({ id: u.userId, name: u.handle, action: 'ban' })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tehlike/20 text-tehlike font-semibold"
                      >
                        <Ban className="w-3 h-3" /> {uiText('Yasakla', 'Ban')}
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
  );
}
