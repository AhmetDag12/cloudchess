import { uiText, isEnglish } from '../i18n/language.ts';
import type { AuthForm } from '../utils/googleAuth';
import { AccountAccess } from './AccountAccess';
import { EmailAccountPanel } from './EmailAccountPanel';
import { Recovery } from './Recovery';
import { useState } from 'react';
import {
  Ban,
  Check,
  Copy,
  Eye,
  History,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  BlockedUserSummary,
  ColorPreference,
  FriendRequestItem,
  FriendSummary,
  TimeControl,
  UserProfile,
} from '../../../shared/protocol';
import { copyToClipboard } from '../utils/chessHelpers';
import { TitleBadge } from './TitleBadge';

interface AccountFriendsDrawerProps {
  open: boolean;
  authToken: string;
  profile: UserProfile | null;
  loginMethod: string;
  email?: string;
  emailVerified?: boolean;
  needsEmail?: boolean;
  resetToken?: string;
  onEmailUpdated?: (next: { email?: string; emailVerified?: boolean; needsEmail?: boolean }) => void;
  onPasswordReset?: () => void;
  hubConnected: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  blockedUsers: BlockedUserSummary[];
  activeSessions: number;
  onClose: () => void;
  onUpdateUsername: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onAuthenticate: (form: AuthForm) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAllDevices: (keepCurrent: boolean) => Promise<{ ok: boolean; error?: string }>;
  onUnblockUser: (targetUserId: string) => Promise<{ ok: boolean; error?: string }>;
  onSendFriendRequest: (target: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onRespondRequest: (fromUserId: string, accept: boolean) => void;
  onRemoveFriend: (friendUserId: string) => void;
  onChallengeFriend: (toUserId: string, timeControl: TimeControl, colorPref: ColorPreference) => void;
  onSpectateRoom: (roomCode: string) => void;
  onOpenUserProfile: (userId: string) => void;
}

const QUICK_CHALLENGE_TC: Array<{ label: string; tc: TimeControl }> = [
  { label: '1+0', tc: { initialMs: 60_000, incrementMs: 0 } },
  { label: '3+2', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { label: '5+3', tc: { initialMs: 300_000, incrementMs: 3_000 } },
  { label: '10+5', tc: { initialMs: 600_000, incrementMs: 5_000 } },
];

export function AccountFriendsDrawer({
  open,
  authToken,
  profile,
  loginMethod,
  email,
  emailVerified,
  needsEmail,
  resetToken,
  onEmailUpdated,
  onPasswordReset,
  hubConnected,
  friends,
  incomingRequests,
  blockedUsers,
  activeSessions,
  onClose,
  onUpdateUsername,
  onAuthenticate,
  onLogoutAllDevices,
  onUnblockUser,
  onSendFriendRequest,
  onRespondRequest,
  onRemoveFriend,
  onChallengeFriend,
  onSpectateRoom,
  onOpenUserProfile,
}: AccountFriendsDrawerProps) {
  const [tab, setTab] = useState<'friends' | 'account'>(profile && loginMethod !== 'legacy' && !needsEmail && !resetToken ? 'friends' : 'account');
  const [friendInput, setFriendInput] = useState('');
  const [friendMsg, setFriendMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [accountMsg, setAccountMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [challengeTargetId, setChallengeTargetId] = useState<string | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [sessionBusy, setSessionBusy] = useState(false);

  if (!open) return null;

  const copyText = async (key: string, text: string) => {
    if (await copyToClipboard(text)) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1800);
    }
  };

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendInput.trim()) return;
    const res = await onSendFriendRequest(friendInput);
    setFriendMsg({ ok: res.ok, text: res.message || res.error || '' });
    if (res.ok) setFriendInput('');
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const res = await onUpdateUsername(nameInput);
    setAccountMsg({
      ok: res.ok,
      text: res.ok ? uiText("Kullanıcı adın güncellendi.", "Display name updated.") : res.error || uiText("Güncellenemedi.", "Update failed."),
    });
    if (res.ok) setNameInput('');
  };

  const handleCloseOtherSessions = async () => {
    setSessionBusy(true);
    const res = await onLogoutAllDevices(true);
    setSessionBusy(false);
    setAccountMsg({
      ok: res.ok,
      text: res.ok
        ? uiText("Diğer tüm cihazların oturumları kapatıldı ve anahtar yenilendi.", "Other devices signed out and session token refreshed.")
        : res.error || uiText("İşlem başarısız oldu.", "Request failed."),
    });
  };

  const handleLogoutAllDevices = async () => {
    setSessionBusy(true);
    const res = await onLogoutAllDevices(false);
    setSessionBusy(false);
    setConfirmLogoutAll(false);
    setAccountMsg({
      ok: res.ok,
      text: res.ok
        ? uiText("Tüm cihazlardan çıkış yapıldı.", "Signed out on all devices.")
        : res.error || uiText("Çıkış yapılamadı.", "Could not sign out."),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={uiText("Hesap ve Arkadaşlar", "Account and friends")}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-ortu flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-zemin border-l border-cizgi h-full flex flex-col"
      >
        {/* Başlık */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-cizgi bg-yuzey">
          <h2 className="baslik-bolum flex items-center gap-2">
            <Users className="w-4 h-4 text-ana" />
            <span>{profile ? uiText("Arkadaşlar ve hesabım", "Friends and account") : uiText("CloudChess hesabı", "CloudChess account")}</span>
            <span
              className={`w-2 h-2 rounded-full ${hubConnected ? 'bg-ana' : 'bg-cizgi'}`}
              title={hubConnected ? uiText("Çevrimiçi", "Online") : uiText("Bağlanıyor", "Connecting")}
            />
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profil Özeti */}
        {profile && (
          <div className="px-4 py-3 border-b border-cizgi bg-yuzey/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <TitleBadge title={profile.title} size="xs" />
                <span className="font-bold text-sm text-metin truncate">{profile.handle}</span>
                <span className="font-mono text-xs text-ana font-semibold">
                  {profile.rating.rating}
                  {profile.rating.rd > 110 ? '?' : ''}
                </span>
                <button
                  onClick={() => copyText('handle', profile.handle)}
                  className="p-1 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
                  title={uiText("Etiketini kopyala", "Copy your tag")}
                >
                  {copiedKey === 'handle' ? (
                    <Check className="w-3 h-3 text-ana" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
              <div className="text-[11px] text-metin-soluk mt-0.5 font-mono">
                {profile.stats.wins}{uiText("G •", "W •")} {profile.stats.draws}{uiText("B •", "D •")} {profile.stats.losses}{uiText("M (", "L (")}
                {profile.stats.gamesPlayed} {uiText("maç)", "games)")}
              </div>
            </div>
            <button
              onClick={() => {
                onOpenUserProfile(profile.userId);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium shrink-0 transition-colors"
            >
              <History className="w-3.5 h-3.5 text-ana" /> {uiText("Maçlarım", "My games")}
            </button>
          </div>
        )}

        {/* Sekmeler */}
        {profile && <div className="grid grid-cols-2 gap-1 p-2 border-b border-cizgi bg-yuzey/40 text-xs font-medium">
          <button
            onClick={() => setTab('friends')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'friends' ? 'bg-yuzey-2 text-metin font-semibold' : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> {uiText("Arkadaşlar (", "Friends (")}{friends.length})
            {incomingRequests.length > 0 && (
              <span className="px-1.5 rounded-full bg-safran text-safran-ustu text-[10px] font-bold">
                {incomingRequests.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('account')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'account' ? 'bg-yuzey-2 text-metin font-semibold' : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> {uiText("Hesap & Güvenlik", "Account and security")}
          </button>
        </div>}

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'friends' && profile ? (
              <>
                {/* Arkadaş Ekle */}
                <form onSubmit={handleAddFriend} className="space-y-2">
                  <label className="text-[11px] font-medium text-metin-soluk">
                    {uiText("Arkadaş Ekle (Örn: Ahmet#4821)", "Add a friend (e.g. Alex#4821)")}
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={friendInput}
                      onChange={(e) => setFriendInput(e.target.value)}
                      placeholder={uiText("KullanıcıAdı#1234", "Username#1234")}
                      className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-safran"
                    />
                    <button className="px-3.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold flex items-center gap-1">
                      <UserPlus className="w-3.5 h-3.5" /> {uiText("Ekle", "Add")}
                    </button>
                  </div>
                  {friendMsg && (
                    <p className={`text-[11px] ${friendMsg.ok ? 'text-ana' : 'text-tehlike'}`}>
                      {friendMsg.text}
                    </p>
                  )}
                </form>

              {/* Gelen İstekler */}
              {incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <div className="ust-etiket">
                    {uiText("Gelen istekler (", "Incoming requests (")}{incomingRequests.length})
                  </div>
                  {incomingRequests.map((req) => (
                    <div
                      key={req.fromUserId}
                      className="p-2.5 rounded-xl bg-yuzey border border-safran/30 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-metin truncate">
                        {req.fromHandle}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => onRespondRequest(req.fromUserId, true)}
                          className="px-2.5 py-1 rounded-lg bg-ana hover:bg-ana-hover text-ana-ustu text-[11px] font-semibold"
                        >
                          {uiText("Kabul", "Accept")}
                        </button>
                        <button
                          onClick={() => onRespondRequest(req.fromUserId, false)}
                          className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin text-[11px]"
                        >
                          {uiText("Red", "Decline")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Arkadaş Listesi */}
              <div className="space-y-2">
                <div className="ust-etiket">
                  {uiText("Arkadaşların", "Your friends")}
                </div>
                {friends.length === 0 ? (
                  <div className="p-6 rounded-xl bg-yuzey border border-cizgi text-center text-xs text-metin-soluk">
                    {uiText("Henüz arkadaşın yok. Yukarıdan arkadaşının", "No friends yet. Enter a friend’s")}{' '}
                    <span className="font-mono text-metin">{uiText("Ad#Etiket", "Name#Tag")}</span> {uiText("kodunu girerek ekle.", "above to add them.")}
                  </div>
                ) : (
                  friends.map((f) => (
                    <div
                      key={f.userId}
                      className="p-3 rounded-xl bg-yuzey border border-cizgi space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                f.online ? 'bg-ana' : 'bg-cizgi'
                              }`}
                            />
                            <TitleBadge title={f.title} size="xs" />
                            <span className="text-sm font-semibold text-metin truncate">
                              {f.handle}
                            </span>
                            <span className="font-mono text-[11px] text-ana">
                              {f.rating}
                              {f.rd > 110 ? '?' : ''}
                            </span>
                          </div>
                          <div className="text-[11px] text-metin-soluk mt-0.5 pl-4">
                            {f.activeRoomCode
                              ? (isEnglish() ? `Playing (${f.activeRoomCode})` : `Oyunda (${f.activeRoomCode})`)
                              : f.online
                                ? uiText("Çevrimiçi", "Online")
                                : uiText("Çevrimdışı", "Offline")}{' '}
                            • {f.stats.wins}{uiText("G /", "W /")} {f.stats.draws}{uiText("B /", "D /")} {f.stats.losses}{uiText("M", "L")}
                          </div>
                        </div>

                        <button
                          onClick={() => onRemoveFriend(f.userId)}
                          className="p-1.5 rounded-lg text-metin-soluk hover:text-tehlike hover:bg-tehlike/15"
                          title={uiText("Arkadaşlıktan çıkar", "Remove friend")}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() =>
                            setChallengeTargetId((prev) => (prev === f.userId ? null : f.userId))
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-safran/15 hover:bg-safran/25 text-ana text-xs font-semibold transition-colors"
                        >
                          <Swords className="w-3.5 h-3.5" /> {uiText("Maça Davet Et", "Challenge")}
                        </button>

                        {f.activeRoomCode && (
                          <button
                            onClick={() => {
                              onSpectateRoom(f.activeRoomCode!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[var(--bilgi-yuzey)] hover:opacity-90 border border-[var(--bilgi-cizgi)] text-metin text-xs font-medium"
                          >
                            <Eye className="w-3.5 h-3.5 text-bilgi" /> {uiText("İzle", "Watch")}
                          </button>
                        )}

                        <button
                          onClick={() => {
                            onOpenUserProfile(f.userId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium"
                        >
                          <History className="w-3.5 h-3.5" /> {uiText("Geçmiş", "History")}
                        </button>
                      </div>

                      {challengeTargetId === f.userId && (
                        <div className="pt-2 border-t border-cizgi space-y-1.5">
                          <div className="text-[11px] text-metin-soluk">{uiText("Davet süresini seç:", "Choose a time control")}</div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {QUICK_CHALLENGE_TC.map((opt) => (
                              <button
                                key={opt.label}
                                onClick={() => {
                                  onChallengeFriend(f.userId, opt.tc, 'random');
                                  setChallengeTargetId(null);
                                  onClose();
                                }}
                                className="py-1.5 rounded-lg bg-zemin hover:bg-ana hover:text-ana-ustu border border-cizgi text-xs font-mono font-semibold text-metin transition-colors"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
              </>
          ) : (
            <div className="space-y-4">
              {resetToken ? (
                <Recovery resetToken={resetToken} onReset={onPasswordReset} />
              ) : (!profile || loginMethod === 'legacy') ? (
                <AccountAccess key={profile?.userId || 'guest'} userId={profile?.userId} onAuthenticate={onAuthenticate} />
              ) : (
                <div className="rounded-xl border border-ana/30 bg-ana/10 p-3 text-xs text-ana">
                  {loginMethod === 'google' ? uiText("Google hesabın bağlı", "Google account linked") : uiText("E-posta ve şifreyle giriş etkin", "Email and password sign-in enabled")}
                </div>
              )}
              {profile && loginMethod === 'password' && profile.role !== 'admin' && onEmailUpdated && (
                <EmailAccountPanel
                  authToken={authToken}
                  email={email}
                  emailVerified={emailVerified}
                  needsEmail={needsEmail}
                  onUpdated={onEmailUpdated}
                />
              )}
              {profile && (
                <>
                  {/* İsim değiştir */}
                  <form
                    onSubmit={handleSaveName}
                    className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2"
                  >
                    <div className="text-xs font-semibold text-metin">{uiText("Görünen Adı Değiştir", "Change display name")}</div>
                    <div className="flex gap-2">
                      <input
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        maxLength={20}
                        placeholder={profile?.username || uiText("Yeni adın", "New name")}
                        className="flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-safran"
                      />
                      <button className="px-3.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin">
                        {uiText("Kaydet", "Save")}
                      </button>
                    </div>
                  </form>

                  {/* Oturum Güvenliği */}
                  <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin">
                        <ShieldCheck className="w-4 h-4 text-ana" /> {uiText("Oturum Güvenliği", "Session security")}
                      </span>
                      <span className="text-[11px] font-mono text-metin-soluk">
                        {uiText("Aktif oturum:", "Active sessions")} <strong className="text-metin">{activeSessions}</strong> {uiText("cihaz", "devices")}
                      </span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-relaxed">
                      {uiText("Oturum anahtarları 7 günde bir otomatik yenilenir ve 30 gün sonra sona erer.", "Session tokens refresh every 7 days and expire after 30 days.")}
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={sessionBusy}
                        onClick={handleCloseOtherSessions}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-50 text-xs font-medium text-metin transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-ana" />
                        {uiText("Diğer Cihazları Kapat & Token Yenile", "Sign out other devices and refresh token")}
                      </button>

                      {!confirmLogoutAll ? (
                        <button
                          type="button"
                          disabled={sessionBusy}
                          onClick={() => setConfirmLogoutAll(true)}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-tehlike/15 hover:bg-tehlike/25 border border-tehlike/40 disabled:opacity-50 text-xs font-medium text-tehlike transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          {uiText("Tüm Cihazlardan Çık", "Sign out everywhere")}
                        </button>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 space-y-2">
                          <p className="text-[11px] text-tehlike leading-relaxed">
                            {loginMethod === 'legacy' && uiText("Çıkmadan önce hesabına bir giriş yöntemi ekle. ", "Add a sign-in method before signing out. ")}
                            {uiText("Bu cihaz dahil tüm oturumlar sonlandırılacak.", "You’ll be signed out everywhere, including this device.")}
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={sessionBusy}
                              onClick={handleLogoutAllDevices}
                              className="flex-1 py-1.5 rounded-lg bg-tehlike hover:bg-tehlike-hover text-tehlike-ustu text-xs font-semibold"
                            >
                              {uiText("Evet, Çıkış Yap", "Yes, sign out")}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmLogoutAll(false)}
                              className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin text-xs"
                            >
                              {uiText("Vazgeç", "Cancel")}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Engellenen Kullanıcılar */}
              {profile && (
                <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-metin">
                    <span className="inline-flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5 text-tehlike" /> {uiText("Engellenen Kullanıcılar (", "Blocked users (")}
                      {blockedUsers.length})
                    </span>
                  </div>
                  {blockedUsers.length === 0 ? (
                    <p className="text-[11px] text-metin-soluk">{uiText("Engellediğin kullanıcı yok.", "No blocked users.")}</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {blockedUsers.map((u) => (
                        <div
                          key={u.userId}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-zemin border border-cizgi text-xs"
                        >
                          <span className="text-metin font-medium truncate">{u.handle}</span>
                          <button
                            type="button"
                            onClick={() => onUnblockUser(u.userId)}
                            className="px-2 py-0.5 rounded bg-yuzey-2 border border-cizgi hover:border-ana/50 text-ana text-[11px] font-medium shrink-0"
                          >
                            {uiText("Engeli Kaldır", "Unblock")}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {accountMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs text-center border ${
                    accountMsg.ok
                      ? 'bg-ana/15 border-ana/40 text-ana'
                      : 'bg-tehlike/15 border-tehlike/40 text-tehlike'
                  }`}
                >
                  {accountMsg.text}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
