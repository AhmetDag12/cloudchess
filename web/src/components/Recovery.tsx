import { useRef, useState } from 'react';
import { getWorkerApiUrl } from '../hooks/useChessRoom';

export function Recovery({ token }: { token?: string }) {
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
      : 'Hesap ayarlarında daha önce oluşturduğun kodu kullan. İşlem tüm oturumları kapatır. Google ile kaydolduysan Google üzerinden giriş yap.'}</p>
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
        else setMessage('Şifren değişti. Yeni şifrenle giriş yapıp yeni bir kurtarma kodu oluştur.');
      } catch {
        if (requestRevision === revision.current) setMessage('Yanıt alınamadı. Bağlantını kontrol et.');
      } finally { setBusy(false); }
    }}>
      <label>Giriş adı<input required name="loginName" autoComplete="username" autoCapitalize="none" className={field}/></label>
      {!token && <label>Kurtarma kodu<input required name="code" autoComplete="off" type="password" className={field}/></label>}
      <label>{token ? 'Mevcut şifre' : 'Yeni şifre (en az 10 karakter)'}<input type="password" required name="password" autoComplete={token ? 'current-password' : 'new-password'} minLength={10} maxLength={128} className={field}/></label>
      {!token && <label>Yeni şifreyi tekrarla<input required type="password" name="confirm" autoComplete="new-password" className={field}/></label>}
      <button className="btn-tok btn-ikincil" disabled={busy}>{busy ? 'Bekle…' : token ? 'Yeni kod oluştur' : 'Şifremi sıfırla'}</button>
    </form>
    {message && <p role="status" className="mt-2">{message}</p>}
    {secret && <div role="status" className="mt-3">Bu kod yalnızca bir kez gösterilir.
      <code className="block p-3 bg-zemin break-all select-all">{secret}</code></div>}
  </details>;
}
