import { SectionHeader } from './ui/SectionHeader';
import { uiText } from '../i18n/language.ts';
import { Recovery } from './Recovery';
import { useEffect, useRef, useState } from 'react';
import { GoogleSignIn } from './GoogleSignIn';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { startGoogle, type AuthForm, type AuthMode } from '../utils/googleAuth';

export function AccountAccess({ userId, onAuthenticate }: {
  userId?: string;
  onAuthenticate: (form: AuthForm) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [mode, setMode] = useState<AuthMode>(userId ? 'link' : 'login');
  const [resetDone, setResetDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const loginForm = useRef<HTMLFormElement>(null);
  const [visible, setVisible] = useState(false);
  const [google, setGoogle] = useState<{ clientId: string; redirect?: boolean }>();
  useEffect(() => {
    if (import.meta.env.MODE === 'android') return;
    const controller = new AbortController();
    fetch(getWorkerApiUrl() + '/api/auth/google', { signal: controller.signal })
      .then(res => res.json()).then(data => setGoogle(data.clientId ? data : undefined)).catch(() => {});
    return () => controller.abort();
  }, []);
  const submit = async (form: AuthForm) => {
    setResetDone(false);
    setBusy(true);
    setError('');
    const result = await onAuthenticate(form);
    setBusy(false);
    if (!result.ok) setError(result.error || uiText("İşlem tamamlanamadı.", "Could not complete the request."));
  };
  const field = 'block w-full rounded-xl bg-zemin border border-cizgi px-3 py-3 text-base text-metin mt-1 focus:border-ana';
  return (
    <div className="rounded-2xl bg-yuzey border border-cizgi p-4 space-y-4">
      {userId ? (
        <SectionHeader
          level={3}
          title={uiText("Hesabını kalıcı hâle getir", "Secure your account")}
          description={uiText("Puanın, unvanın ve geçmişin korunur. E-posta veya Google seçtiğinde eski kodun devre dışı kalır.", "Keep your rating, title and history. Choosing email or Google disables your old code.")}
        />
      ) : (
        <div className="flex rounded-xl p-1 bg-zemin">
          {(['login', 'register'] as const).map(value => (
            <button key={value} type="button" disabled={busy} aria-pressed={value === mode}
              onClick={() => { setMode(value); setError(''); setVisible(false); }}
              className={'flex-1 rounded-lg py-2.5 text-sm font-semibold ' + (value === mode ? 'bg-yuzey-2 text-ana' : 'text-metin-soluk')}>
              {value === 'login' ? uiText("Giriş yap", "Sign in") : uiText("Hesap oluştur", "Create account")}
            </button>
          ))}
        </div>
      )}
      {google && !google.redirect && <GoogleSignIn clientId={google.clientId} mode={mode} submit={submit} />}
      {google?.redirect && <>
        <button type="button" disabled={busy} className="w-full flex justify-center items-center gap-2 rounded-xl py-3 bg-yuzey-2 text-metin font-semibold text-sm"
          onClick={() => startGoogle(google.clientId, mode, userId).catch(() => setError(uiText("Google açılamadı. Tarayıcı ayarlarını kontrol et.", "Could not open Google. Check your browser settings.")))}>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18">
            <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.71v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.61Z"/>
            <path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.19l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.95v2.33A9 9 0 0 0 9 18Z"/>
            <path fill="#FBBC05" d="M3.96 10.7a5.4 5.4 0 0 1 0-3.4V4.97H.95a9 9 0 0 0 0 8.06Z"/>
            <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .95 4.97L3.96 7.3A5.32 5.32 0 0 1 9 3.58Z"/>
          </svg>
          {userId ? uiText("Google hesabını bağla", "Link Google account") : mode === 'login' ? uiText("Google ile giriş yap", "Sign in with Google") : uiText("Google ile kayıt ol", "Sign up with Google")}
        </button>
        <div className="flex items-center gap-3 text-xs text-metin-soluk"><hr className="flex-1 border-cizgi"/>{uiText("veya", "or")}<hr className="flex-1 border-cizgi"/></div>
      </>}
      {mode === 'login' && resetDone && <p className="text-sm text-ana" role="status">
        {uiText("Şifren değişti. Yeni şifrenle giriş yapabilirsin.", "Password updated. You can sign in with your new password.")}
      </p>}
      <form ref={loginForm} key={mode} className="space-y-4 text-sm" onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const identifier = String(data.get('email') || '').trim();
        const password = String(data.get('password'));
        const username = String(data.get('username') || '').trim();
        if (mode === 'login') {
          void submit(identifier.includes('@')
            ? { mode, email: identifier, password }
            : { mode, loginName: identifier, password });
          return;
        }
        void submit({ mode, email: identifier, password, username: username || undefined });
      }}>
        <label className="block">{mode === 'login' ? uiText("E-posta veya eski kullanıcı adı", "Email or old username") : uiText("E-posta", "Email")}
          <input name="email" type={mode === 'login' ? 'text' : 'email'} autoComplete={mode === 'login' ? 'username' : 'email'} autoCapitalize="none" required className={field} placeholder={mode === 'login' ? uiText("E-posta veya kullanıcı adı", "Email or username") : "name@example.com"} />
        </label>
        {mode !== 'login' && (
          <label className="block">{uiText("Görünen ad", "Display name")}
            <input name="username" autoComplete="nickname" maxLength={20} className={field} placeholder={uiText("İsteğe bağlı", "Optional")} />
          </label>
        )}
        <div className="relative">
          <label className="block">{uiText("Şifre", "Password")}
            <input name="password" type={visible ? 'text' : 'password'} required minLength={10} maxLength={128}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className={field + ' pr-12'} placeholder={uiText("En az 10 karakter", "At least 10 characters")}/>
          </label>
          <button type="button" className="absolute bottom-0 right-0 p-3.5" aria-label={visible ? uiText("Şifreyi gizle", "Hide password") : uiText("Şifreyi göster", "Show password")} onClick={() => setVisible(!visible)}>
            {visible ? <EyeOff size={20}/> : <Eye size={20}/>}
          </button>
        </div>
        {mode !== 'login' && <p className="text-xs text-metin-soluk">{uiText("E-postanı doğrulaman istenecek. Doğrulamadan da oynayabilirsin. Şifre sıfırlama yalnızca doğrulanmış adrese gider.", "You will be asked to verify your email. You can play before verifying. Password reset mail is sent only to a verified address.")}</p>}
        <button disabled={busy} className="btn-tok btn-tok-ana w-full flex justify-center items-center gap-2">
          {busy ? uiText("Bekle…", "Please wait…") : userId ? uiText("E-posta ile girişe geç", "Switch to email sign-in") : mode === 'login' ? uiText("Giriş yap", "Sign in") : uiText("Hesabımı oluştur", "Create my account")} <ArrowRight size={16}/>
        </button>
      </form>
      {mode === 'login' && <Recovery onReset={() => {
        setError('');
        setVisible(false);
        setResetDone(true);
      }} />}
      {!userId && <details className="text-xs text-metin-soluk">
        <summary className="cursor-pointer py-2">{uiText("Eski hesabımı taşı", "Migrate an old account")}</summary>
        <form onSubmit={e => { e.preventDefault(); void submit({ mode: 'login', accountCode: String(new FormData(e.currentTarget).get('code')).trim() }); }}>
          <input type="password" autoComplete="off" name="code" aria-label={uiText("Eski hesap kodu", "Old account code")} required placeholder={uiText("Eski hesap kodu", "Old account code")} className={field}/>
          <button disabled={busy} className="btn-tok btn-ikincil w-full mt-2">{uiText("Mevcut hesabımı aç", "Open existing account")}</button>
        </form>
      </details>}
      {error && <p role="alert" className="text-sm text-tehlike">{error}</p>}
    </div>
  );
}
