import { uiText } from '../i18n/language.ts';
import { localizeResult } from '../i18n/serverMessages';
import { timeoutSignal } from '../utils/abort.ts';
import { useState } from 'react';
import { getWorkerApiUrl } from '../hooks/useChessRoom';

export function EmailAccountPanel({
  authToken,
  email,
  emailVerified,
  needsEmail,
  onUpdated,
}: {
  authToken: string;
  email?: string;
  emailVerified?: boolean;
  needsEmail?: boolean;
  onUpdated: (next: { email?: string; emailVerified?: boolean; needsEmail?: boolean }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const field = 'block w-full rounded-xl bg-zemin border border-cizgi px-3 py-3 text-base text-metin mt-1 focus:border-ana';

  const post = async (path: string, body?: Record<string, string>) => {
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(getWorkerApiUrl() + path, {
        method: 'POST',
        signal: timeoutSignal(30_000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken },
        body: JSON.stringify(body || {}),
      });
      const data = await res.json().then(localizeResult) as {
        ok?: boolean; error?: string; email?: string; emailVerified?: boolean;
      };
      if (!res.ok || !data.ok) {
        setMessage(data.error || uiText("İşlem tamamlanamadı.", "Could not complete the request."));
        return;
      }
      onUpdated({ email: data.email, emailVerified: data.emailVerified, needsEmail: !data.email });
      setMessage(data.emailVerified
        ? uiText("E-posta doğrulandı.", "Email verified.")
        : uiText("Doğrulama bağlantısı gönderildi. Gelen kutunu kontrol et.", "Verification link sent. Check your inbox."));
    } catch {
      setMessage(uiText("Sunucuya ulaşılamadı.", "Could not reach the server."));
    } finally {
      setBusy(false);
    }
  };

  if (!needsEmail && emailVerified) {
    return (
      <div className="rounded-xl border border-ana/30 bg-ana/10 p-3 text-xs text-ana">
        {uiText("E-posta doğrulandı:", "Email verified:")} {email}
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-cizgi bg-yuzey p-3.5 space-y-3 text-sm">
      <div className="font-semibold text-metin">
        {needsEmail
          ? uiText("E-posta ekle", "Add an email")
          : uiText("E-postanı doğrula", "Verify your email")}
      </div>
      <p className="text-xs text-metin-soluk">
        {needsEmail
          ? uiText("Şifre sıfırlama için doğrulanmış bir e-posta gerekir. Ekledikten sonra oynamaya devam edebilirsin.", "A verified email is required for password reset. You can keep playing after adding it.")
          : uiText("Doğrulama bağlantısı gönderildi. Şifre sıfırlama, doğrulanmış adrese gider.", "A verification link was sent. Password reset mail goes only to a verified address.")}
      </p>
      {needsEmail ? (
        <form className="space-y-2" onSubmit={e => {
          e.preventDefault();
          void post('/api/auth/email', { email: String(new FormData(e.currentTarget).get('email')).trim() });
        }}>
          <label className="block text-xs">{uiText("E-posta", "Email")}
            <input name="email" type="email" required autoComplete="email" className={field} />
          </label>
          <button disabled={busy} className="btn-tok btn-tok-ana w-full">{busy ? uiText("Bekle…", "Please wait…") : uiText("E-postayı kaydet", "Save email")}</button>
        </form>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-metin">{email}</p>
          <button type="button" disabled={busy} className="btn-tok btn-ikincil w-full" onClick={() => void post('/api/auth/email/resend')}>
            {busy ? uiText("Bekle…", "Please wait…") : uiText("Doğrulama bağlantısını yeniden gönder", "Resend verification link")}
          </button>
        </div>
      )}
      {message && <p role="status" className="text-xs text-metin-soluk">{message}</p>}
    </div>
  );
}
