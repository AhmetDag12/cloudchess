import { timeoutSignal } from '../utils/abort.ts';
import { localizeResult } from '../i18n/serverMessages';
import { uiText } from '../i18n/language.ts';
import { useState } from 'react';
import { getTurnstileToken } from '../utils/turnstile';
import { getWorkerApiUrl } from '../hooks/useChessRoom';

export function Recovery({ resetToken, onReset }: { resetToken?: string; onReset?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const field = 'mt-1 w-full rounded-xl border border-cizgi bg-zemin p-3 text-base';
  if (resetToken) {
    return (
      <form className="grid gap-3 text-sm" onSubmit={async e => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        const data = new FormData(form);
        if (data.get('password') !== data.get('confirm')) {
          setMessage(uiText("Şifreler eşleşmiyor.", "Passwords do not match."));
          return;
        }
        setBusy(true);
        setMessage('');
        try {
          const response = await fetch(getWorkerApiUrl() + '/api/auth/reset', {
            method: 'POST',
            signal: timeoutSignal(30000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: resetToken, password: data.get('password') }),
          });
          const result = await response.json().then(localizeResult);
          if (!result.ok) {
            setMessage(result.error || uiText("İşlem tamamlanamadı.", "Could not complete the request."));
            return;
          }
          form.reset();
          onReset?.();
        } catch {
          setMessage(uiText("Yanıt alınamadı. Bağlantını kontrol et.", "No response. Check your connection."));
        } finally {
          setBusy(false);
        }
      }}>
        <p className="text-sm text-metin">{uiText("Yeni şifreni belirle. Tüm oturumların kapatılacak.", "Choose a new password. You will be signed out on all devices.")}</p>
        <label>{uiText("Yeni şifre (en az 10 karakter)", "New password (at least 10 characters)")}<input type="password" required name="password" autoComplete="new-password" minLength={10} maxLength={128} className={field}/></label>
        <label>{uiText("Yeni şifreyi tekrarla", "Repeat new password")}<input required type="password" name="confirm" autoComplete="new-password" className={field}/></label>
        <button className="btn-tok btn-tok-ana" disabled={busy}>{busy ? uiText("Bekle…", "Please wait…") : uiText("Şifremi sıfırla", "Reset password")}</button>
        {message && <p role="status">{message}</p>}
      </form>
    );
  }
  return <details className="text-sm">
    <summary className="cursor-pointer py-3 font-semibold text-ana">{uiText("Şifremi unuttum", "Forgot password?")}</summary>
    <p className="text-xs text-metin-soluk mb-3">{uiText("Doğrulanmış e-posta adresini gir. Hesap varsa sıfırlama bağlantısı gönderilir.", "Enter your verified email. If a matching account exists, a reset link is sent.")}</p>
    <form className="grid gap-3" onSubmit={async e => {
      e.preventDefault();
      if (busy) return;
      const form = e.currentTarget;
      const data = new FormData(form);
      setBusy(true);
      setMessage('');
      try {
        let tsToken: string | null = null;
        try { tsToken = await getTurnstileToken(); } catch {
          setMessage(uiText("Doğrulama tamamlanamadı. Bağlantını ve içerik engelleyici ayarlarını kontrol edip tekrar dene.", "Verification failed. Check your connection and content blocker settings, then try again."));
          return;
        }
        const response = await fetch(getWorkerApiUrl() + '/api/auth/forgot', {
          method: 'POST',
          signal: timeoutSignal(30000),
          headers: { 'Content-Type': 'application/json', ...(tsToken ? { 'X-Turnstile-Token': tsToken } : {}) },
          body: JSON.stringify({ email: String(data.get('email')).trim() }),
        });
        const result = await response.json().then(localizeResult);
        setMessage(result.message || result.error || uiText("Bu adrese ait doğrulanmış bir hesap varsa sıfırlama bağlantısı gönderildi.", "If a verified account exists for that address, a reset link was sent."));
        if (result.ok) form.reset();
      } catch {
        setMessage(uiText("Yanıt alınamadı. Bağlantını kontrol et.", "No response. Check your connection."));
      } finally {
        setBusy(false);
      }
    }}>
      <label>{uiText("E-posta", "Email")}<input required type="email" name="email" autoComplete="email" autoCapitalize="none" className={field}/></label>
      <button className="btn-tok btn-ikincil" disabled={busy}>{busy ? uiText("Bekle…", "Please wait…") : uiText("Sıfırlama bağlantısı gönder", "Send reset link")}</button>
    </form>
    {message && <p role="status" className="mt-2">{message}</p>}
  </details>;
}
