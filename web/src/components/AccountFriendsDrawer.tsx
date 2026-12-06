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
  profile: UserProfile | null;
  accountCode: string;
  hubConnected: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  blockedUsers: BlockedUserSummary[];
  activeSessions: number;
  onClose: () => void;
  onUpdateUsername: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginWithCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAllDevices: (keepCurrent: boolean) => Promise<{ ok: boolean; error?: string }>;
  onCreateFreshAccount: () => Promise<{ ok: boolean; error?: string }>;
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
  profile,
  accountCode,
  hubConnected,
  friends,
  incomingRequests,
  blockedUsers,
  activeSessions,
  onClose,
  onUpdateUsername,
  onLoginWithCode,
  onLogoutAllDevices,
  onCreateFreshAccount,
  onUnblockUser,
  onSendFriendRequest,
  onRespondRequest,
  onRemoveFriend,
  onChallengeFriend,
  onSpectateRoom,
  onOpenUserProfile,
}: AccountFriendsDrawerProps) {
  const [tab, setTab] = useState<'friends' | 'account'>('friends');
  const [friendInput, setFriendInput] = useState('');
  const [friendMsg, setFriendMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [loginCodeInput, setLoginCodeInput] = useState('');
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
      text: res.ok ? 'Kullanıcı adın güncellendi.' : res.error || 'Güncellenemedi.',
    });
    if (res.ok) setNameInput('');
  };

  const handleCodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCodeInput.trim()) return;
    const res = await onLoginWithCode(loginCodeInput);
    setAccountMsg({
      ok: res.ok,
      text: res.ok ? 'Hesaba başarıyla geçildi!' : res.error || 'Geçersiz hesap kodu.',
    });
    if (res.ok) {
      setLoginCodeInput('');
      setConfirmLogoutAll(false);
    }
  };

  const handleCloseOtherSessions = async () => {
    setSessionBusy(true);
    const res = await onLogoutAllDevices(true);
    setSessionBusy(false);
    setAccountMsg({
      ok: res.ok,
      text: res.ok
        ? 'Diğer tüm cihazların oturumları kapatıldı ve anahtar yenilendi.'
        : res.error || 'İşlem başarısız oldu.',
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
        ? 'Tüm cihazlardan çıkış yapıldı. İstediğiniz hesap koduyla yeniden girebilirsiniz.'
        : res.error || 'Çıkış yapılamadı.',
    });
  };

  const handleCreateFresh = async () => {
    setSessionBusy(true);
    const res = await onCreateFreshAccount();
    setSessionBusy(false);
    setAccountMsg({
      ok: res.ok,
      text: res.ok ? 'Yeni hesap oluşturuldu!' : res.error || 'Hesap oluşturulamadı.',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hesap ve Arkadaşlar"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-zemin border-l border-cizgi h-full flex flex-col"
      >
        {/* Başlık */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-cizgi bg-yuzey">
          <div className="flex items-center gap-2 font-semibold text-metin">
            <Users className="w-4 h-4 text-ana" />
            <span>Arkadaşlar & Hesabım</span>
            <span
              className={`w-2 h-2 rounded-full ${hubConnected ? 'bg-ana' : 'bg-cizgi'}`}
              title={hubConnected ? 'Çevrimiçi' : 'Bağlanıyor'}
            />
          </div>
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
                  title="Etiketini kopyala"
                >
                  {copiedKey === 'handle' ? (
                    <Check className="w-3 h-3 text-ana" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
              <div className="text-[11px] text-metin-soluk mt-0.5 font-mono">
                {profile.stats.wins}G • {profile.stats.draws}B • {profile.stats.losses}M (
                {profile.stats.gamesPlayed} maç)
              </div>
            </div>
            <button
              onClick={() => {
                onOpenUserProfile(profile.userId);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium shrink-0 transition-colors"
            >
              <History className="w-3.5 h-3.5 text-ana" /> Maçlarım
            </button>
          </div>
        )}

        {/* Sekmeler */}
        <div className="grid grid-cols-2 gap-1 p-2 border-b border-cizgi bg-yuzey/40 text-xs font-medium">
          <button
            onClick={() => setTab('friends')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'friends' ? 'bg-yuzey-2 text-metin font-semibold' : 'text-metin-soluk hover:text-metin'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Arkadaşlar ({friends.length})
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
            <KeyRound className="w-3.5 h-3.5" /> Hesap Kodu & Güvenlik
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'friends' ? (
            !profile ? (
              <div className="p-4 rounded-2xl bg-yuzey border border-cizgi space-y-3 text-center">
                <div className="w-10 h-10 rounded-xl bg-ana/15 text-ana mx-auto flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-metin">Misafir Oturumu</h3>
                  <p className="text-xs text-metin-soluk leading-relaxed">
                    Arkadaş eklemek, reytingli maç geçmişi tutmak ve davet göndermek için ücretsiz hesap oluştur veya mevcut hesap kodunla gir.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={sessionBusy}
                    onClick={handleCreateFresh}
                    className="btn-tok btn-tok-ana text-xs"
                  >
                    {sessionBusy ? 'Hazırlanıyor...' : 'Hesap Oluştur'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('account')}
                    className="btn-tok btn-ikincil text-xs"
                  >
                    Hesap Koduyla Giriş Yap
                  </button>
                </div>
                {accountMsg && (
                  <p className={`text-[11px] ${accountMsg.ok ? 'text-ana' : 'text-tehlike'}`}>
                    {accountMsg.text}
                  </p>
                )}
              </div>
            ) : (
              <>
                {/* Arkadaş Ekle */}
                <form onSubmit={handleAddFriend} className="space-y-2">
                  <label className="text-[11px] font-medium text-metin-soluk">
                    Arkadaş Ekle (Örn: Ahmet#4821)
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={friendInput}
                      onChange={(e) => setFriendInput(e.target.value)}
                      placeholder="KullanıcıAdı#1234"
                      className="flex-1 px-3 py-2 rounded-xl bg-yuzey border border-cizgi text-xs text-metin focus:outline-none focus:border-safran"
                    />
                    <button className="px-3.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold flex items-center gap-1">
                      <UserPlus className="w-3.5 h-3.5" /> Ekle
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
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ana">
                    Gelen İstekler ({incomingRequests.length})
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
                          Kabul
                        </button>
                        <button
                          onClick={() => onRespondRequest(req.fromUserId, false)}
                          className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin text-[11px]"
                        >
                          Red
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Arkadaş Listesi */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-metin-soluk">
                  Arkadaşların
                </div>
                {friends.length === 0 ? (
                  <div className="p-6 rounded-xl bg-yuzey border border-cizgi text-center text-xs text-metin-soluk">
                    Henüz arkadaşın yok. Yukarıdan arkadaşının{' '}
                    <span className="font-mono text-metin">Ad#Etiket</span> kodunu girerek ekle.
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
                              ? `Oyunda (${f.activeRoomCode})`
                              : f.online
                                ? 'Çevrimiçi'
                                : 'Çevrimdışı'}{' '}
                            • {f.stats.wins}G / {f.stats.draws}B / {f.stats.losses}M
                          </div>
                        </div>

                        <button
                          onClick={() => onRemoveFriend(f.userId)}
                          className="p-1.5 rounded-lg text-metin-soluk hover:text-tehlike hover:bg-tehlike/15"
                          title="Arkadaşlıktan çıkar"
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
                          <Swords className="w-3.5 h-3.5" /> Maça Davet Et
                        </button>

                        {f.activeRoomCode && (
                          <button
                            onClick={() => {
                              onSpectateRoom(f.activeRoomCode!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[var(--bilgi-yuzey)] hover:opacity-90 border border-[var(--bilgi-cizgi)] text-metin text-xs font-medium"
                          >
                            <Eye className="w-3.5 h-3.5 text-bilgi" /> İzle
                          </button>
                        )}

                        <button
                          onClick={() => {
                            onOpenUserProfile(f.userId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium"
                        >
                          <History className="w-3.5 h-3.5" /> Geçmiş
                        </button>
                      </div>

                      {challengeTargetId === f.userId && (
                        <div className="pt-2 border-t border-cizgi space-y-1.5">
                          <div className="text-[11px] text-metin-soluk">Davet süresini seç:</div>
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
            )
          ) : (
            <div className="space-y-4">
              {!profile ? (
                <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2.5">
                  <div className="text-xs font-semibold text-metin">Oturum Aktif Değil</div>
                  <p className="text-[11px] text-metin-soluk leading-relaxed">
                    Aktif bir oturumun yok. Mevcut hesap kodunla giriş yapabilir veya yeni bir
                    anonim hesap oluşturabilirsin.
                  </p>
                  <button
                    disabled={sessionBusy}
                    onClick={handleCreateFresh}
                    className="btn-tok btn-tok-ana w-full text-xs"
                  >
                    Yeni Hesap Oluştur
                  </button>
                </div>
              ) : (
                <>
                  {/* Şifresiz Hesap Kodu */}
                  <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2">
                    <div className="text-xs font-semibold text-metin">
                      Şifresiz Hesap Giriş Kodun
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-relaxed">
                      CloudChess şifre istemez. Başka bir cihazda giriş yapmak veya oturum kapandıktan
                      sonra geri dönmek için bu kodu sakla.
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 px-3 py-2 rounded-lg bg-zemin border border-cizgi font-mono text-sm font-bold text-ana tracking-wider text-center">
                        {accountCode || 'Oluşturuluyor...'}
                      </div>
                      {accountCode && (
                        <button
                          onClick={() => copyText('code', accountCode)}
                          className="px-3 py-2 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-medium text-metin flex items-center gap-1"
                        >
                          {copiedKey === 'code' ? (
                            <Check className="w-3.5 h-3.5 text-ana" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Kopyala
                        </button>
                      )}
                    </div>
                  </div>

                  {/* İsim değiştir */}
                  <form
                    onSubmit={handleSaveName}
                    className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2"
                  >
                    <div className="text-xs font-semibold text-metin">Görünen Adı Değiştir</div>
                    <div className="flex gap-2">
                      <input
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        maxLength={20}
                        placeholder={profile?.username || 'Yeni adın'}
                        className="flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs text-metin focus:outline-none focus:border-safran"
                      />
                      <button className="px-3.5 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin">
                        Kaydet
                      </button>
                    </div>
                  </form>

                  {/* Oturum Güvenliği */}
                  <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-metin">
                        <ShieldCheck className="w-4 h-4 text-ana" /> Oturum Güvenliği
                      </span>
                      <span className="text-[11px] font-mono text-metin-soluk">
                        Aktif oturum: <strong className="text-metin">{activeSessions}</strong> cihaz
                      </span>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-relaxed">
                      Oturum anahtarları 7 günde bir otomatik yenilenir ve 30 gün sonra sona erer.
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={sessionBusy}
                        onClick={handleCloseOtherSessions}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-50 text-xs font-medium text-metin transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-ana" />
                        Diğer Cihazları Kapat & Token Yenile
                      </button>

                      {!confirmLogoutAll ? (
                        <button
                          type="button"
                          disabled={sessionBusy}
                          onClick={() => setConfirmLogoutAll(true)}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-tehlike/15 hover:bg-tehlike/25 border border-tehlike/40 disabled:opacity-50 text-xs font-medium text-tehlike transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Tüm Cihazlardan Çık
                        </button>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 space-y-2">
                          <p className="text-[11px] text-tehlike leading-relaxed">
                            Çıkış yapmadan önce hesap kodunu ({accountCode}) kaydettiğinden emin ol.
                            Bu cihaz dahil tüm oturumlar sonlandırılacak.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={sessionBusy}
                              onClick={handleLogoutAllDevices}
                              className="flex-1 py-1.5 rounded-lg bg-tehlike hover:bg-tehlike-hover text-tehlike-ustu text-xs font-semibold"
                            >
                              Evet, Çıkış Yap
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmLogoutAll(false)}
                              className="px-3 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin text-xs"
                            >
                              Vazgeç
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* Başka Hesap Koduyla Giriş */}
              <form
                onSubmit={handleCodeLogin}
                className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2"
              >
                <div className="text-xs font-semibold text-metin">
                  Mevcut Hesaba Kodla Giriş Yap
                </div>
                <div className="flex gap-2">
                  <input
                    value={loginCodeInput}
                    onChange={(e) => setLoginCodeInput(e.target.value.toUpperCase())}
                    placeholder="CC-XXXX-XXXX"
                    className="flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi font-mono text-xs uppercase text-metin focus:outline-none focus:border-safran"
                  />
                  <button className="px-3.5 py-2 rounded-xl bg-ana hover:bg-ana-hover text-xs font-semibold text-ana-ustu">
                    Giriş Yap
                  </button>
                </div>
              </form>

              {/* Engellenen Kullanıcılar */}
              {profile && (
                <div className="p-3.5 rounded-xl bg-yuzey border border-cizgi space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-metin">
                    <span className="inline-flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5 text-tehlike" /> Engellenen Kullanıcılar (
                      {blockedUsers.length})
                    </span>
                  </div>
                  {blockedUsers.length === 0 ? (
                    <p className="text-[11px] text-metin-soluk">Engellediğin kullanıcı yok.</p>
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
                            Engeli Kaldır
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
