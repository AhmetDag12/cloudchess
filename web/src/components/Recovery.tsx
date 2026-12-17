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
    <summary className="cursor-pointer py-3 font-semibold text-ana">{token ? 'Kurtarma kodu oluştur' : 'Şifremi unuttum'}</summary>
    <p className="text-xs text-metin-soluk mb-3">{token
      ? 'Kodunu güvenli bir yerde sakla. Yeni kod oluşturmak eskisini geçersiz kılar.'
      : 'Kayıt sırasında veya hesap ayarlarında aldığın tek kullanımlık kodu gir. Tüm oturumların kapatılacak.'}</p>
    {!token && <details className="mb-3 text-xs text-metin-soluk">
      <summary className="cursor-pointer py-2 text-ana">Kodum yok, ne yapabilirim?</summary>
      <p>Google ile kaydolduysan Google ile giriş yap. Şifreni Chrome’a kaydettiysen Google Şifre Yöneticisi’nde cloudchess.online adresini ara. Şifrenle giriş yaptıktan sonra hesap ayarlarında yeni kod oluşturabilirsin. Şifre veya kurtarma kodu olmadan bu hesap sıfırlanamaz.</p>
    </details>}
    <form className="grid gap-3" onSubmit={async e => {
      e.preventDefault();
      if (busy) return;
      const requestRevision = revision.current;
      const form = e.currentTarget;
      const data = new FormData(form);
      setMessage(''); setSecret('');
      if (!token && data.get('password') !== data.get('confirm')) return setMessage('Şifreler eşleşmiyor.');
      setBusy(true);
      try {
        const response = await fetch(getWorkerApiUrl() + '/api/auth/recovery', {
          method: 'POST', signal: AbortSignal.timeout(30000),
          headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
          body: JSON.stringify({loginName: String(data.get('loginName')).trim(), password: data.get('password'),
            ...(!token && {code: String(data.get('code')).trim()})}),
        });
        const result = await response.json();
        if (requestRevision !== revision.current) return;
        if (!result.ok) return setMessage(result.error || 'İşlem tamamlanamadı.');
        form.reset();
        if (token) setSecret(result.code);
        else {
          const panel = form.closest('details');
          if (panel) panel.open = false;
          onReset?.(String(data.get('loginName')).trim());
        }
      } catch {
        if (requestRevision === revision.current) setMessage('Yanıt alınamadı. Bağlantını kontrol et.');
      } finally { setBusy(false); }
    }}>
      <label>Kullanıcı adı (görünen ad değil)<input required minLength={3} maxLength={20} name="loginName" autoComplete="username" autoCapitalize="none" className={field}/></label>
      {!token && <label>Kurtarma kodu<input required name="code" autoComplete="off" autoCapitalize="none" maxLength={160} placeholder="64 karakterlik kod" type="password" className={field}/></label>}
      <label>{token ? 'Mevcut şifre' : 'Yeni şifre (en az 10 karakter)'}<input type="password" required name="password" autoComplete={token ? 'current-password' : 'new-password'} minLength={10} maxLength={128} className={field}/></label>
      {!token && <label>Yeni şifreyi tekrarla<input required type="password" name="confirm" autoComplete="new-password" className={field}/></label>}
      <button className="btn-tok btn-ikincil" disabled={busy}>{busy ? 'Bekle…' : token ? 'Yeni kod oluştur' : 'Şifremi sıfırla'}</button>
    </form>
    {message && <p role="status" className="mt-2">{message}</p>}
    {secret && <RecoveryCode code={secret} />}
  </details>;
}
