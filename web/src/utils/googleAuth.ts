import { uiText } from '../i18n/language.ts';
export type AuthMode = 'login' | 'register' | 'link';
export type AuthForm = {
  mode: AuthMode;
  loginName?: string;
  email?: string;
  username?: string;
  password?: string;
  googleCode?: string;
  googleCredential?: string;
  verifier?: string;
  accountCode?: string;
};

const pendingKey = 'cc_google_pending';
const base64 = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function startGoogle(clientId: string, mode: AuthMode, userId?: string) {
  const state = 'ccg-' + base64(crypto.getRandomValues(new Uint8Array(24)));
  const verifier = base64(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  sessionStorage.setItem(pendingKey, JSON.stringify({ state, verifier, mode, userId, time: Date.now() }));
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: location.origin + '/', response_type: 'code',
    scope: 'openid profile', prompt: 'select_account', state,
    code_challenge: base64(new Uint8Array(digest)), code_challenge_method: 'S256',
  });
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + params);
}

export function finishGoogle(userId?: string): AuthForm | null {
  const params = new URLSearchParams(location.search);
  const state = params.get('state');
  if (!state?.startsWith('ccg-')) return null;
  const pending = JSON.parse(sessionStorage.getItem(pendingKey) || 'null');
  history.replaceState({}, '', location.pathname);
  sessionStorage.removeItem(pendingKey);
  const googleCode = params.get('code');
  if (!pending || state !== pending.state || Date.now() - pending.time > 600000 ||
      pending.userId !== userId || !googleCode) throw new Error(uiText("Google girişi iptal edildi veya süresi doldu.", "Google sign-in canceled or expired."));
  return { mode: pending.mode, googleCode, verifier: pending.verifier };
}
