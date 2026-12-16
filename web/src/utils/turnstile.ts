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
    const fail = () => {
      window.clearTimeout(timer);
      s.remove();
      reject(new Error('turnstile'));
    };
    const timer = window.setTimeout(fail, 15_000);
    s.onload = () => {
      if (!window.turnstile) return fail();
      window.clearTimeout(timer);
      resolve();
    };
    s.onerror = fail;
    document.head.appendChild(s);
  }).catch(error => {
    scriptPromise = null;
    throw error;
  });
  return scriptPromise;
}

export async function getTurnstileToken(): Promise<string | null> {
  if (!SITEKEY) return null;
  await loadScript();
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;bottom:16px;width:min(300px,100vw);left:50%;transform:translateX(-50%);z-index:9999';
  document.body.appendChild(host);
  let id: string | undefined;
  let timer: number | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error('turnstile'));
      timer = window.setTimeout(fail, 120_000);
      id = window.turnstile!.render(host, {
        sitekey: SITEKEY,
        appearance: 'interaction-only',
        size: 'flexible',
        callback: resolve,
        'error-callback': fail,
        'timeout-callback': fail,
        'expired-callback': fail,
      });
    });
  } finally {
    window.clearTimeout(timer);
    try {
      if (id) window.turnstile?.remove(id);
    } finally {
      host.remove();
    }
  }
}
