export const LICHESS_HOST = 'https://lichess.org';
export const LICHESS_CLIENT_ID = 'CloudChess';
export const LICHESS_SCOPES = 'board:play challenge:read challenge:write';
export const LICHESS_PERSONAL_TOKEN_URL =
  'https://lichess.org/account/oauth/token/create?scopes[]=board:play&scopes[]=challenge:read&scopes[]=challenge:write&description=CloudChess';

const LS_SESSION_KEY = 'cloudchess_lichess_session_v1';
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
    const raw = window.localStorage.getItem(LS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LichessSession>;
    if (
      typeof parsed?.accessToken !== 'string' ||
      !parsed.accessToken.trim() ||
      !parsed.account ||
      typeof parsed.account.username !== 'string'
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
    window.localStorage.setItem(LS_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearLichessSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LS_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function hasPendingLichessOAuth(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(SS_PKCE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<PendingPkceState>;
    return Boolean(
      typeof parsed?.verifier === 'string' &&
        typeof parsed?.state === 'string' &&
        typeof parsed?.createdAt === 'number' &&
        Date.now() - parsed.createdAt < PKCE_TTL_MS
    );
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

export async function fetchLichessAccount(accessToken: string): Promise<LichessAccount> {
  const res = await fetch(`${LICHESS_HOST}/api/account`, {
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

  return (await res.json()) as LichessAccount;
}

export async function startLichessOAuth(): Promise<void> {
  if (typeof window === 'undefined') return;
  const verifier = generateRandomBase64Url(48);
  const state = generateRandomBase64Url(24);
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
  window.sessionStorage.removeItem(SS_PKCE_KEY);
  if (!raw) {
    throw new Error('LICHESS_PKCE_MISSING');
  }

  const pending = JSON.parse(raw) as PendingPkceState;
  if (
    !pending.verifier ||
    !pending.state ||
    pending.state !== state ||
    Date.now() - pending.createdAt > PKCE_TTL_MS
  ) {
    throw new Error('LICHESS_PKCE_INVALID');
  }

  const form = new URLSearchParams();
  form.set('grant_type', 'authorization_code');
  form.set('code', code);
  form.set('code_verifier', pending.verifier);
  form.set('redirect_uri', pending.redirectUri);
  form.set('client_id', LICHESS_CLIENT_ID);

  const res = await fetch(`${LICHESS_HOST}/api/token`, {
    method: 'POST',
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
  saveLichessSession(session);
  return session;
}

export async function connectWithPersonalToken(rawKey: string): Promise<LichessSession> {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    throw new Error('LICHESS_EMPTY_KEY');
  }
  const account = await fetchLichessAccount(trimmed);
  const session: LichessSession = {
    accessToken: trimmed,
    authMethod: 'pat',
    account,
    connectedAt: Date.now(),
  };
  saveLichessSession(session);
  return session;
}

export async function disconnectLichessSession(session: LichessSession | null): Promise<void> {
  clearLichessSession();
  clearPendingLichessOAuth();
  if (session?.authMethod === 'oauth' && session.accessToken) {
    try {
      await fetch(`${LICHESS_HOST}/api/token`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
        },
      });
    } catch {
      // ignore network error during logout cleanup
    }
  }
}
