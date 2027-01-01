import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Env } from './env';

export type Credentials =
  | { key: string; method: 'google' }
  | { key: string; method: 'password'; salt: string; digest: string };

export type AccountRequest = {
  loginName?: string;
  email?: string;
  supportsRecovery?: boolean;
  username?: string;
  password?: string;
  googleCode?: string;
  googleCredential?: string;
  verifier?: string;
  link?: boolean;
  accountCode?: string;
};

export async function passwordDigest(password: string, salt: string) {
  const encoder = new TextEncoder();
  let material: ArrayBuffer = new Uint8Array(encoder.encode(password)).buffer;
  // Workers caps PBKDF2 at 100,000 iterations per call.
  for (let i = 0; i < 6; i++) {
    const key = await crypto.subtle.importKey('raw', material, 'PBKDF2', false, ['deriveBits']);
    material = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', iterations: 100000, salt: encoder.encode(salt + ':' + i),
    }, key, 256);
  }
  return btoa(String.fromCharCode(...new Uint8Array(material)));
}

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export async function verifyGoogleCredential(token: string, audience: string, keys: JWTVerifyGetKey = googleKeys) {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ['RS256'], issuer: ['accounts.google.com', 'https://accounts.google.com'],
    audience, requiredClaims: ['sub', 'exp', 'iat'], maxTokenAge: '5m', clockTolerance: 10,
  });
  if (!payload.sub || !/^[A-Za-z0-9_-]{1,255}$/.test(payload.sub) ||
      (payload.azp && payload.azp !== audience)) return null;
  return { key: 'google:' + payload.sub, username: typeof payload.given_name === 'string' ? payload.given_name : 'Oyuncu' };
}

export async function googleIdentity(env: Env, origin: string, input: AccountRequest) {
  if (typeof input.googleCredential === 'string' && env.GOOGLE_CLIENT_ID &&
      env.ALLOWED_ORIGINS?.split(',').some(o => o.trim() === origin)) {
    return verifyGoogleCredential(input.googleCredential, env.GOOGLE_CLIENT_ID);
  }
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET ||
      !env.ALLOWED_ORIGINS?.split(',').some(o => o.trim() === origin) ||
      typeof input.googleCode !== 'string' || typeof input.verifier !== 'string' ||
      !/^[A-Za-z0-9_-]{43,128}$/.test(input.verifier)) return null;

  const token = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      code: input.googleCode, code_verifier: input.verifier, redirect_uri: origin + '/',
      grant_type: 'authorization_code',
    }),
  });
  if (!token.ok) return null;
  const { access_token } = await token.json<{ access_token?: string }>();
  if (!access_token) return null;
  const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + access_token }, signal: AbortSignal.timeout(8000),
  });
  if (!info.ok) return null;
  const { sub, given_name } = await info.json<{ sub?: string; given_name?: string }>();
  if (!sub || !/^[A-Za-z0-9_-]{1,255}$/.test(sub)) return null;
  return { key: 'google:' + sub, username: given_name || 'Oyuncu' };
}
