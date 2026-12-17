import { useI18n } from '../i18n';
import { uiText } from '../i18n/language.ts';
import { useEffect, useRef, useState } from 'react';
import type { AuthForm, AuthMode } from '../utils/googleAuth';
import { loadIdentity } from '../utils/googleIdentity';

export function GoogleSignIn({ clientId, mode, submit }: {
  clientId: string; mode: AuthMode; submit: (form: AuthForm) => Promise<void>;
}) {
  const { lang } = useI18n();
  const slot = useRef<HTMLDivElement>(null);
  const submitRef = useRef(submit);
  submitRef.current = submit;
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt(n => n + 1);
  useEffect(() => {
    const parent = slot.current!;
    let active = true;
    let timer: number | undefined;
    setStatus('loading');
    const connect = (canRetry: boolean) => loadIdentity().then(id => {
      if (!active) return;
      id.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active && credential) void submitRef.current({ mode, googleCredential: credential });
        },
      });
      id.renderButton(parent, {
        text: mode === 'register' ? 'signup_with' : mode === 'link' ? 'continue_with' : 'signin_with',
        locale: lang, size: 'large', width: Math.min(400, parent.clientWidth || 260),
      });
      setStatus('ready');
    }).catch(() => {
      if (!active) return;
      parent.replaceChildren();
      if (canRetry && navigator.onLine) {
        timer = window.setTimeout(() => connect(false), 1200);
      } else {
        setStatus('failed');
        window.addEventListener('online', retry, { once: true });
      }
    });
    void connect(true);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener('online', retry);
      parent.replaceChildren();
    };
  }, [clientId, mode, attempt, lang]);

  return <div>
    {status === 'loading' && <p role="status" className="py-2 text-sm text-metin-soluk">{uiText("Google girişi yükleniyor…", "Loading Google sign-in…")}</p>}
    {status === 'failed' && <div role="alert" className="space-y-2 text-sm">
      <p>{uiText("Google’a bağlanılamadı. İnternet bağlantını kontrol et. Sorun sürerse farklı bir ağdan dene.", "Could not connect to Google. Check your connection or try another network.")}</p>
      <button type="button" className="w-full rounded-xl border border-cizgi py-3 font-semibold text-ana" onClick={retry}>
        {uiText("Google ile tekrar dene", "Retry Google sign-in")}
      </button>
    </div>}
    <div ref={slot} className={status === 'ready' ? 'min-h-10 w-full' : 'w-full'} />
  </div>;
}
