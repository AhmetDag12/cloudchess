import { timeoutSignal } from '../utils/abort.ts';
import { localizeResult } from '../i18n/serverMessages';
import { uiText } from '../i18n/language.ts';
import { useRef, useState } from 'react';
import { RecoveryCode } from './RecoveryCode';
import { getWorkerApiUrl } from '../hooks/useChessRoom';

export function Recovery({ token, onReset }: { token?: string; onReset?: (name: string) => void }) {
  const revision = useRef(0);
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState('');
  const [message, setMessage] = useState('');
  const field = 'mt-1 w-full rounded-xl border border-cizgi bg-zemin p-3 text-base';
  return <details className="text-sm" onToggle={e => {
    if (!e.currentTarget.open) {
      revision.current++;
      e.currentTarget.querySelector('form')?.reset();
      setSecret('');
      setMessage('');
    }
  }}>
    <summary className="cursor-pointer py-3 font-semibold text-ana">{token ? uiText("Kurtarma kodu oluştur", "Generate recovery code") : uiText("Şifremi unuttum", "Forgot password?")}</summary>
    <p className="text-xs text-metin-soluk mb-3">{token
      ? uiText("Kodunu güvenli bir yerde sakla. Yeni kod oluşturmak eskisini geçersiz kılar.", "Store your code safely. Generating a new one invalidates the previous code.")
      : uiText("Kayıt sırasında veya hesap ayarlarında aldığın tek kullanımlık kodu gir. Tüm oturumların kapatılacak.", "Enter the single-use code from registration or account settings. You’ll be signed out on all devices.")}</p>
    {!token && <details className="mb-3 text-xs text-metin-soluk">
      <summary className="cursor-pointer py-2 text-ana">{uiText("Kodum yok, ne yapabilirim?", "What if I don’t have a code?")}</summary>
      <p>{uiText("Google ile kaydolduysan Google ile giriş yap. Şifreni Chrome’a kaydettiysen Google Şifre Yöneticisi’nde cloudchess.online adresini ara. Şifrenle giriş yaptıktan sonra hesap ayarlarında yeni kod oluşturabilirsin. Şifre veya kurtarma kodu olmadan bu hesap sıfırlanamaz.", "If you signed up with Google, sign in with Google. If Chrome saved your password, look for cloudchess.online in Google Password Manager. You can generate a new code in account settings after signing in. Resetting a password requires a recovery code.")}</p>
    </details>}
    <form className="grid gap-3" onSubmit={async e => {
      e.preventDefault();
      if (busy) return;
      const requestRevision = revision.current;
      const form = e.currentTarget;
      const data = new FormData(form);
      setMessage(''); setSecret('');
      if (!token && data.get('password') !== data.get('confirm')) return setMessage(uiText("Şifreler eşleşmiyor.", "Passwords do not match."));
      setBusy(true);
      try {
        const response = await fetch(getWorkerApiUrl() + '/api/auth/recovery', {
          method: 'POST', signal: timeoutSignal(30000),
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
          body: JSON.stringify({loginName: String(data.get('loginName')).trim(), password: data.get('password'),
            ...(!token && {code: String(data.get('code')).trim()})}),
        });
        const result = await response.json().then(localizeResult);
        if (requestRevision !== revision.current) return;
        if (!result.ok) return setMessage(result.error || uiText("İşlem tamamlanamadı.", "Could not complete the request."));
        form.reset();
        if (token) setSecret(result.code);
        else {
          const panel = form.closest('details');
          if (panel) panel.open = false;
          onReset?.(String(data.get('loginName')).trim());
        }
      } catch {
        if (requestRevision === revision.current) setMessage(uiText("Yanıt alınamadı. Bağlantını kontrol et.", "No response. Check your connection."));
      } finally { setBusy(false); }
    }}>
      <label>{uiText("Kullanıcı adı (görünen ad değil)", "Sign-in username, not display name")}<input required minLength={3} maxLength={20} name="loginName" autoComplete="username" autoCapitalize="none" className={field}/></label>
      {!token && <label>{uiText("Kurtarma kodu", "Recovery code")}<input required name="code" autoComplete="off" autoCapitalize="none" maxLength={160} placeholder={uiText("64 karakterlik kod", "64-character code")} type="password" className={field}/></label>}
      <label>{token ? uiText("Mevcut şifre", "Current password") : uiText("Yeni şifre (en az 10 karakter)", "New password (at least 10 characters)")}<input type="password" required name="password" autoComplete={token ? 'current-password' : 'new-password'} minLength={10} maxLength={128} className={field}/></label>
      {!token && <label>{uiText("Yeni şifreyi tekrarla", "Repeat new password")}<input required type="password" name="confirm" autoComplete="new-password" className={field}/></label>}
      <button className="btn-tok btn-ikincil" disabled={busy}>{busy ? uiText("Bekle…", "Please wait…") : token ? uiText("Yeni kod oluştur", "Generate new code") : uiText("Şifremi sıfırla", "Reset password")}</button>
    </form>
    {message && <p role="status" className="mt-2">{message}</p>}
    {secret && <RecoveryCode code={secret} />}
  </details>;
}
