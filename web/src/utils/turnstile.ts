/**
 * Cloudflare Turnstile (görünmez mod). VITE_TURNSTILE_SITEKEY tanımlı değilse null döner
 * ve kayıt akışı olduğu gibi çalışır.
 */
const SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY as string | undefined;

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export async function getTurnstileToken(): Promise<string | null> {
  if (!SITEKEY) return null;
  try {
    await loadScript();
    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;bottom:8px;right:8px;z-index:60';
    document.body.appendChild(host);
    return await new Promise<string | null>((resolve) => {
      let id = '';
      const done = (v: string | null) => {
        try {
          if (id) window.turnstile?.remove(id);
        } catch {
          /* yoksay */
        }
        host.remove();
        resolve(v);
      };
      const timer = window.setTimeout(() => done(null), 15_000);
      id = window.turnstile!.render(host, {
        sitekey: SITEKEY,
        appearance: 'interaction-only',
        callback: (t: string) => {
          window.clearTimeout(timer);
          done(t);
        },
        'error-callback': () => {
          window.clearTimeout(timer);
          done(null);
        },
      });
    });
  } catch {
    return null;
  }
}
