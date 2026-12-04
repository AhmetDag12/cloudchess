import { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  History,
  KeyRound,
  Swords,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  ColorPreference,
  FriendRequestItem,
  FriendSummary,
  TimeControl,
  UserProfile,
} from '../../../shared/protocol';
import { copyToClipboard } from '../utils/chessHelpers';

interface AccountFriendsDrawerProps {
  open: boolean;
  profile: UserProfile | null;
  accountCode: string;
  hubConnected: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  onClose: () => void;
  onUpdateUsername: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginWithCode: (code: string) => Promise<{ ok: boolean; error?: string }>;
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
  onClose,
  onUpdateUsername,
  onLoginWithCode,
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
    if (res.ok) setLoginCodeInput('');
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-black/75 flex justify-end">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#0b0e11] border-l border-slate-800 h-full flex flex-col"
      >
        {/* Başlık */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800 bg-[#12171e]">
          <div className="flex items-center gap-2 font-semibold text-slate-100">
            <Users className="w-4 h-4 text-[#e5a93c]" />
            <span>Arkadaşlar & Hesabım</span>
            <span
              className={`w-2 h-2 rounded-full ${hubConnected ? 'bg-[#2ea06b]' : 'bg-slate-600'}`}
              title={hubConnected ? 'Çevrimiçi' : 'Bağlanıyor'}
            />
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profil Özeti */}
        {profile && (
          <div className="px-4 py-3 border-b border-slate-800/80 bg-[#12171e]/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-slate-100 truncate">{profile.handle}</span>
                <button
                  onClick={() => copyText('handle', profile.handle)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                  title="Etiketini kopyala"
                >
                  {copiedKey === 'handle' ? (
                    <Check className="w-3 h-3 text-[#2ea06b]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
                {profile.stats.wins}G • {profile.stats.draws}B • {profile.stats.losses}M (
                {profile.stats.gamesPlayed} maç)
              </div>
            </div>
            <button
              onClick={() => {
                onOpenUserProfile(profile.userId);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200 font-medium shrink-0"
            >
              <History className="w-3.5 h-3.5 text-[#e5a93c]" /> Maçlarım
            </button>
          </div>
        )}

        {/* Sekmeler */}
        <div className="grid grid-cols-2 gap-1 p-2 border-b border-slate-800 bg-[#12171e]/40 text-xs font-medium">
          <button
            onClick={() => setTab('friends')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'friends' ? 'bg-[#1b222c] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Arkadaşlar ({friends.length})
            {incomingRequests.length > 0 && (
              <span className="px-1.5 rounded-full bg-[#e5a93c] text-slate-950 text-[10px] font-bold">
                {incomingRequests.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('account')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'account' ? 'bg-[#1b222c] text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" /> Hesap Kodu & Profil
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'friends' ? (
            <>
              {/* Arkadaş Ekle */}
              <form onSubmit={handleAddFriend} className="space-y-2">
                <label className="text-[11px] font-medium text-slate-400">
                  Arkadaş Ekle (Örn: Ahmet#4821)
                </label>
                <div className="flex gap-2">
                  <input
                    value={friendInput}
                    onChange={(e) => setFriendInput(e.target.value)}
                    placeholder="KullanıcıAdı#1234"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#12171e] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-[#e5a93c]"
                  />
                  <button className="px-3.5 py-2 rounded-xl bg-[#e5a93c] hover:bg-[#eab653] text-slate-950 text-xs font-semibold flex items-center gap-1">
                    <UserPlus className="w-3.5 h-3.5" /> Ekle
                  </button>
                </div>
                {friendMsg && (
                  <p className={`text-[11px] ${friendMsg.ok ? 'text-[#2ea06b]' : 'text-rose-400'}`}>
                    {friendMsg.text}
                  </p>
                )}
              </form>

              {/* Gelen İstekler */}
              {incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#e5a93c]">
                    Gelen İstekler ({incomingRequests.length})
                  </div>
                  {incomingRequests.map((req) => (
                    <div
                      key={req.fromUserId}
                      className="p-2.5 rounded-xl bg-[#151b23] border border-[#e5a93c]/30 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {req.fromHandle}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => onRespondRequest(req.fromUserId, true)}
                          className="px-2.5 py-1 rounded-lg bg-[#2ea06b] hover:bg-[#35b378] text-white text-[11px] font-semibold"
                        >
                          Kabul
                        </button>
                        <button
                          onClick={() => onRespondRequest(req.fromUserId, false)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px]"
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
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Arkadaşların
                </div>
                {friends.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#12171e] border border-slate-800/80 text-center text-xs text-slate-400">
                    Henüz arkadaşın yok. Yukarıdan arkadaşının{' '}
                    <span className="font-mono text-slate-200">Ad#Etiket</span> kodunu girerek ekle.
                  </div>
                ) : (
                  friends.map((f) => (
                    <div
                      key={f.userId}
                      className="p-3 rounded-xl bg-[#12171e] border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                f.online ? 'bg-[#2ea06b]' : 'bg-slate-600'
                              }`}
                            />
                            <span className="text-sm font-semibold text-slate-100 truncate">
                              {f.handle}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 pl-4">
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
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30"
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
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#e5a93c]/15 hover:bg-[#e5a93c]/25 text-[#e5a93c] text-xs font-semibold transition-colors"
                        >
                          <Swords className="w-3.5 h-3.5" /> Maça Davet Et
                        </button>

                        {f.activeRoomCode && (
                          <button
                            onClick={() => {
                              onSpectateRoom(f.activeRoomCode!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-xs font-medium"
                          >
                            <Eye className="w-3.5 h-3.5" /> İzle
                          </button>
                        )}

                        <button
                          onClick={() => {
                            onOpenUserProfile(f.userId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-slate-200 text-xs font-medium"
                        >
                          <History className="w-3.5 h-3.5" /> Geçmiş
                        </button>
                      </div>

                      {challengeTargetId === f.userId && (
                        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                          <div className="text-[11px] text-slate-400">Davet süresini seç:</div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {QUICK_CHALLENGE_TC.map((opt) => (
                              <button
                                key={opt.label}
                                onClick={() => {
                                  onChallengeFriend(f.userId, opt.tc, 'random');
                                  setChallengeTargetId(null);
                                  onClose();
                                }}
                                className="py-1.5 rounded-lg bg-[#0b0e11] hover:bg-[#2ea06b] hover:text-white border border-slate-700 text-xs font-mono font-semibold text-slate-200 transition-colors"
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
              {/* Şifresiz Hesap Kodu */}
              <div className="p-3.5 rounded-xl bg-[#12171e] border border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-100">
                  Şifresiz Hesap Giriş Kodun
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  CloudChess şifre istemez. Başka bir telefon veya bilgisayarda arkadaşlarına ve
                  maç geçmişine ulaşmak için bu kodu sakla.
                </p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 px-3 py-2 rounded-lg bg-[#0b0e11] border border-slate-800 font-mono text-sm font-bold text-[#e5a93c] tracking-wider text-center">
                    {accountCode || 'Oluşturuluyor...'}
                  </div>
                  {accountCode && (
                    <button
                      onClick={() => copyText('code', accountCode)}
                      className="px-3 py-2 rounded-lg bg-[#1b222c] hover:bg-slate-700 text-xs font-medium text-slate-200 flex items-center gap-1"
                    >
                      {copiedKey === 'code' ? (
                        <Check className="w-3.5 h-3.5 text-[#2ea06b]" />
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
                className="p-3.5 rounded-xl bg-[#12171e] border border-slate-800 space-y-2"
              >
                <div className="text-xs font-semibold text-slate-100">Görünen Adı Değiştir</div>
                <div className="flex gap-2">
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={20}
                    placeholder={profile?.username || 'Yeni adın'}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#0b0e11] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-[#e5a93c]"
                  />
                  <button className="px-3.5 py-2 rounded-xl bg-[#1b222c] hover:bg-slate-700 text-xs font-semibold text-slate-100">
                    Kaydet
                  </button>
                </div>
              </form>

              {/* Başka Hesap Koduyla Giriş */}
              <form
                onSubmit={handleCodeLogin}
                className="p-3.5 rounded-xl bg-[#12171e] border border-slate-800 space-y-2"
              >
                <div className="text-xs font-semibold text-slate-100">
                  Mevcut Hesaba Kodla Giriş Yap
                </div>
                <div className="flex gap-2">
                  <input
                    value={loginCodeInput}
                    onChange={(e) => setLoginCodeInput(e.target.value.toUpperCase())}
                    placeholder="CC-XXXX-XXXX"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#0b0e11] border border-slate-800 font-mono text-xs uppercase text-slate-100 focus:outline-none focus:border-[#e5a93c]"
                  />
                  <button className="px-3.5 py-2 rounded-xl bg-[#2ea06b] hover:bg-[#35b378] text-xs font-semibold text-white">
                    Giriş Yap
                  </button>
                </div>
              </form>

              {accountMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs text-center border ${
                    accountMsg.ok
                      ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                      : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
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
