import { uiText } from '../i18n/language.ts';
export const LICHESS_HOST = 'https://lichess.org';
export const LICHESS_CLIENT_ID = 'CloudChess';
export const LICHESS_SCOPES = 'board:play challenge:read challenge:write';
export const LICHESS_PERSONAL_TOKEN_URL =
  'https://lichess.org/account/oauth/token/create?scopes[]=board:play&scopes[]=challenge:read&scopes[]=challenge:write&description=CloudChess';

const SESSION_KEY = 'cloudchess_lichess_session_v1';
export const EXPLORER_PAT_KEY = 'cloudchess_lichess_explorer_pat_v1';
export const LICHESS_CLEARED = 'cloudchess:lichess-cleared';
let generation = 0;

export function removePersistentLichessKeys() {
  try {
    for (const key of [SESSION_KEY, EXPLORER_PAT_KEY, 'cloudchess_lichess_sessions_v1']) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Storage may be disabled.
  }
}

function validAccount(value: Partial<LichessAccount> | null | undefined): value is LichessAccount {
  return typeof value?.id === 'string' && /^[a-zA-Z0-9_-]{2,32}$/.test(value.id)
    && typeof value.username === 'string' && !!value.username.trim();
}

const SS_PKCE_KEY = 'cloudchess_lichess_pkce_v1';
const PKCE_TTL_MS = 15 * 60 * 1000;

export interface LichessPerf {
  games?: number;
  rating?: number;
  rd?: number;
  prog?: number;
  prov?: boolean;
}

export interface LichessAccount {
  id: string;
  username: string;
  title?: string;
  url?: string;
  perfs?: {
    bullet?: LichessPerf;
    blitz?: LichessPerf;
    rapid?: LichessPerf;
    classical?: LichessPerf;
    correspondence?: LichessPerf;
    chess960?: LichessPerf;
  };
}

export interface LichessSession {
  accessToken: string;
  authMethod: 'oauth' | 'pat';
  account: LichessAccount;
  connectedAt: number;
}

interface PendingPkceState {
  verifier: string;
  state: string;
  redirectUri: string;
  createdAt: number;
}

export function base64UrlEncode(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined' && typeof btoa === 'undefined') {
    return Buffer.from(bytes)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateRandomBase64Url(byteLen = 48): string {
  const bytes = new Uint8Array(byteLen);
  globalThis.crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function computePkceChallenge(verifier: string): Promise<string> {
  const encoded = new TextEncoder().encode(verifier);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return base64UrlEncode(new Uint8Array(digest));
}

export function buildLichessAuthUrl(opts: {
  clientId?: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
  scope?: string;
}): string {
  const params = new URLSearchParams();
  params.set('response_type', 'code');
  params.set('client_id', opts.clientId || LICHESS_CLIENT_ID);
  params.set('redirect_uri', opts.redirectUri);
  params.set('code_challenge_method', 'S256');
  params.set('code_challenge', opts.codeChallenge);
  params.set('state', opts.state);
  params.set('scope', opts.scope || LICHESS_SCOPES);
  return `${LICHESS_HOST}/oauth?${params.toString()}`;
}

export function loadLichessSession(): LichessSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LichessSession>;
    if (
      typeof parsed?.accessToken !== 'string' ||
      !/^[\x21-\x7e]{1,512}$/.test(parsed.accessToken) ||
      !validAccount(parsed.account)
    ) {
      return null;
    }
    return {
      accessToken: parsed.accessToken,
      authMethod: parsed.authMethod === 'pat' ? 'pat' : 'oauth',
      account: parsed.account,
      connectedAt: typeof parsed.connectedAt === 'number' ? parsed.connectedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveLichessSession(session: LichessSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    throw new Error(uiText("Tarayıcı sekme depolamasına izin vermiyor.", "This browser does not allow session storage."));
  }
}

export function clearLichessSession(): void {
  if (typeof window === 'undefined') return;
  generation++;
  removePersistentLichessKeys();
  clearPendingLichessOAuth();
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
    window.sessionStorage.removeItem(EXPLORER_PAT_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(LICHESS_CLEARED));
}

function validPending(parsed: Partial<PendingPkceState> | null): parsed is PendingPkceState {
  return typeof parsed?.verifier === 'string' && /^[a-zA-Z0-9_-]{43,128}$/.test(parsed.verifier)
    && typeof parsed.state === 'string' && parsed.state.length >= 24
    && parsed.redirectUri === window.location.origin + window.location.pathname
    && typeof parsed.createdAt === 'number' && parsed.createdAt <= Date.now()
    && Date.now() - parsed.createdAt < PKCE_TTL_MS;
}

export function hasPendingLichessOAuth(state?: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(SS_PKCE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<PendingPkceState>;
    return validPending(parsed) && (state === undefined || parsed.state === state);
  } catch {
    return false;
  }
}

export function clearPendingLichessOAuth(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(SS_PKCE_KEY);
  } catch {
    // ignore
  }
}

export async function fetchLichessAccount(accessToken: string, signal?: AbortSignal): Promise<LichessAccount> {
  if (!/^[\x21-\x7e]{1,512}$/.test(accessToken)) throw new Error('LICHESS_UNAUTHORIZED');
  const res = await fetch(`${LICHESS_HOST}/api/account`, {
    redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (res.status === 401) {
    throw new Error('LICHESS_UNAUTHORIZED');
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || `Lichess account error (${res.status})`);
  }

  const account = await res.json();
  if (!validAccount(account)) throw new Error(uiText("Lichess hesap bilgisi alınamadı.", "Could not load Lichess account."));
  const { id, username, title, perfs } = account;
  return { id, username, title, perfs };
}

export async function startLichessOAuth(): Promise<void> {
  if (typeof window === 'undefined') return;
  const verifier = generateRandomBase64Url(48);
  const state = 'ccl-' + generateRandomBase64Url(24);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const codeChallenge = await computePkceChallenge(verifier);

  const pending: PendingPkceState = {
    verifier,
    state,
    redirectUri,
    createdAt: Date.now(),
  };
  window.sessionStorage.setItem(SS_PKCE_KEY, JSON.stringify(pending));

  const authUrl = buildLichessAuthUrl({
    clientId: LICHESS_CLIENT_ID,
    redirectUri,
    codeChallenge,
    state,
    scope: LICHESS_SCOPES,
  });
  window.location.assign(authUrl);
}

export async function completeLichessOAuthCallback(
  code: string,
  state: string
): Promise<LichessSession> {
  if (typeof window === 'undefined') {
    throw new Error('Browser environment required');
  }
  const raw = window.sessionStorage.getItem(SS_PKCE_KEY);
  if (!raw) throw new Error('LICHESS_PKCE_MISSING');
  let pending: PendingPkceState | null = null;
  try { pending = JSON.parse(raw); } catch { /* rejected below */ }
  if (!validPending(pending) || !code || pending.state !== state) {
    throw new Error('LICHESS_PKCE_INVALID');
  }
  const attempt = ++generation;
  clearPendingLichessOAuth();

  const form = new URLSearchParams();
  form.set('grant_type', 'authorization_code');
  form.set('code', code);
  form.set('code_verifier', pending.verifier);
  form.set('redirect_uri', pending.redirectUri);
  form.set('client_id', LICHESS_CLIENT_ID);

  const res = await fetch(`${LICHESS_HOST}/api/token`, {
    method: 'POST', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: form.toString(),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };

  if (!res.ok || !payload.access_token) {
    throw new Error(
      payload.error_description || payload.error || `Lichess OAuth error (${res.status})`
    );
  }

  const account = await fetchLichessAccount(payload.access_token);
  const session: LichessSession = {
    accessToken: payload.access_token,
    authMethod: 'oauth',
    account,
    connectedAt: Date.now(),
  };
  if (attempt !== generation) throw new Error(uiText("Lichess bağlantısı iptal edildi.", "Lichess connection canceled."));
  saveLichessSession(session);
  return session;
}

export async function connectWithPersonalToken(rawKey: string): Promise<LichessSession> {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    throw new Error('LICHESS_EMPTY_KEY');
  }
  const attempt = ++generation;
  const account = await fetchLichessAccount(trimmed);
  const session: LichessSession = {
    accessToken: trimmed,
    authMethod: 'pat',
    account,
    connectedAt: Date.now(),
  };
  if (attempt !== generation) throw new Error(uiText("Lichess bağlantısı iptal edildi.", "Lichess connection canceled."));
  saveLichessSession(session);
  return session;
}

export async function disconnectLichessSession(session: LichessSession | null): Promise<void> {
  clearLichessSession();
  if (session?.authMethod === 'oauth' && session.accessToken) {
    try {
      await fetch(`${LICHESS_HOST}/api/token`, {
        method: 'DELETE', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
        },
      });
    } catch {
      // ignore network error during logout cleanup
    }
  }
}
