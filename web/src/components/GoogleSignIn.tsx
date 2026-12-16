import { useEffect, useRef, useState } from 'react';
import type { AuthForm, AuthMode } from '../utils/googleAuth';

type Identity = {
  initialize(options: { client_id: string; callback: (result: { credential: string }) => void }): void;
  renderButton(parent: HTMLElement, options: { text: string; size: string; width: number }): void;
};
let script: Promise<Identity> | undefined;
function loadIdentity() {
  if (!script) {
    script = new Promise<Identity>((resolve, reject) => {
      const element = document.createElement('script');
      element.src = 'https://accounts.google.com/gsi/client';
      element.async = true;
      element.onload = () => {
        const id = (window as Window & { google?: { accounts?: { id?: Identity } } }).google?.accounts?.id;
        if (id) resolve(id);
        else reject(new Error('Google Identity Services'));
      };
      element.onerror = () => { element.remove(); reject(new Error('Google Identity Services')); };
      document.head.appendChild(element);
    }).catch(error => { script = undefined; throw error; });
  }
  return script;
}

export function GoogleSignIn({ clientId, mode, submit }: {
  clientId: string; mode: AuthMode; submit: (form: AuthForm) => Promise<void>;
}) {
  const slot = useRef<HTMLDivElement>(null);
  const submitRef = useRef(submit);
  submitRef.current = submit;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const parent = slot.current!;
    let active = true;
    loadIdentity().then(id => {
      if (!active) return;
      id.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active && credential) void submitRef.current({ mode, googleCredential: credential });
        },
      });
      id.renderButton(parent, {
        text: mode === 'register' ? 'signup_with' : mode === 'link' ? 'continue_with' : 'signin_with',
        size: 'large', width: Math.min(400, parent.clientWidth),
      });
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; parent.replaceChildren(); };
  }, [clientId, mode]);
  return <div>
    {failed && <p role="alert" className="text-xs text-tehlike">Google oturum açma hizmeti yüklenemedi.</p>}
    <div ref={slot} className="min-h-10 w-full" />
  </div>;
}
