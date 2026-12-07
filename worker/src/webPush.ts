import type { Env } from './env';
import type { PushSubscriptionRecord } from '../../shared/protocol';

const enc = new TextEncoder();

export function base64UrlEncode(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(str: string): Uint8Array {
  const clean = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  const bin = atob(clean + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const len = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(len);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.length);
  copy.set(bytes);
  return copy.buffer;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey(
    'raw',
    asArrayBuffer(keyBytes),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', k, asArrayBuffer(data));
  return new Uint8Array(sig);
}

async function hkdfExpand(prk: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const t1 = await hmacSha256(prk, concatBytes(info, new Uint8Array([1])));
  return t1.slice(0, length);
}

export function isWebPushConfigured(env: Pick<Env, 'VAPID_PUBLIC_KEY' | 'VAPID_PRIVATE_KEY'>): boolean {
  return Boolean(env.VAPID_PUBLIC_KEY?.trim() && env.VAPID_PRIVATE_KEY?.trim());
}

/**
 * Standart uncompressed P-256 public key (65 byte: 0x04 + X + Y) ve 32 byte private key'den
 * WebCrypto ES256 Authorization header (`vapid t=..., k=...`) üretir.
 */
export async function createVapidAuthHeader(opts: {
  audience: string;
  subject: string;
  publicKey: string;
  privateKey: string;
  expSeconds?: number;
}): Promise<string> {
  const pubBytes = base64UrlDecode(opts.publicKey.trim());
  const privBytes = base64UrlDecode(opts.privateKey.trim());
  if (pubBytes.length !== 65 || pubBytes[0] !== 4 || privBytes.length !== 32) {
    throw new Error('Geçersiz VAPID P-256 anahtar formatı.');
  }

  const x = base64UrlEncode(pubBytes.slice(1, 33));
  const y = base64UrlEncode(pubBytes.slice(33, 65));
  const d = base64UrlEncode(privBytes);

  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', d, x, y },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );

  const now = Math.floor(Date.now() / 1000);
  const headerB64 = base64UrlEncode(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payloadB64 = base64UrlEncode(
    enc.encode(
      JSON.stringify({
        aud: opts.audience,
        exp: now + (opts.expSeconds ?? 12 * 3600),
        sub: opts.subject,
      })
    )
  );
  const signingInput = `${headerB64}.${payloadB64}`;
  const sigBuf = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    enc.encode(signingInput)
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
  return `vapid t=${jwt}, k=${opts.publicKey.trim()}`;
}

/** RFC 8291 (aes128gcm) Web Push içerik şifrelemesi */
export async function encryptWebPushPayload(
  plaintext: string,
  p256dhB64: string,
  authB64: string
): Promise<Uint8Array> {
  const uaPublicBytes = base64UrlDecode(p256dhB64);
  const authSecret = base64UrlDecode(authB64);
  if (uaPublicBytes.length !== 65 || uaPublicBytes[0] !== 4 || authSecret.length !== 16) {
    throw new Error('Geçersiz PushSubscription anahtarı.');
  }

  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    asArrayBuffer(uaPublicBytes),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const asKeys = (await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  )) as CryptoKeyPair;
  const asPublicBytes = new Uint8Array(
    (await crypto.subtle.exportKey('raw', asKeys.publicKey)) as ArrayBuffer
  );
  const sharedBits = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: uaPublicKey } as unknown as SubtleCryptoDeriveKeyAlgorithm,
    asKeys.privateKey,
    256
  );
  const ecdhSecret = new Uint8Array(sharedBits);

  const prkKey = await hmacSha256(authSecret, ecdhSecret);
  const keyInfo = concatBytes(enc.encode('WebPush: info\0'), uaPublicBytes, asPublicBytes);
  const ikm = await hkdfExpand(prkKey, keyInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmacSha256(salt, ikm);
  const cek = await hkdfExpand(prk, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdfExpand(prk, enc.encode('Content-Encoding: nonce\0'), 12);

  const aesKey = await crypto.subtle.importKey(
    'raw',
    asArrayBuffer(cek),
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );
  const padded = concatBytes(enc.encode(plaintext), new Uint8Array([2]));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: asArrayBuffer(nonce) }, aesKey, asArrayBuffer(padded))
  );

  const header = new Uint8Array(16 + 4 + 1 + asPublicBytes.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = asPublicBytes.length;
  header.set(asPublicBytes, 21);

  return concatBytes(header, ciphertext);
}

/** Güvenli Push endpoint doğrulaması (yalnızca HTTPS ve private/yerel IP dışı) */
export function isAllowedPushEndpoint(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host === '127.0.0.1' ||
      host === '::1' ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return false;
    }
    return host.includes('.') && rawUrl.length <= 1024;
  } catch {
    return false;
  }
}

export async function sendWebPush(
  env: Pick<Env, 'VAPID_PUBLIC_KEY' | 'VAPID_PRIVATE_KEY' | 'VAPID_SUBJECT'>,
  sub: PushSubscriptionRecord,
  payload: { title: string; body: string; url?: string; tag?: string }
): Promise<{ ok: boolean; expired?: boolean }> {
  if (!isWebPushConfigured(env) || !isAllowedPushEndpoint(sub.endpoint)) {
    return { ok: false };
  }
  try {
    const origin = new URL(sub.endpoint).origin;
    const authHeader = await createVapidAuthHeader({
      audience: origin,
      subject: env.VAPID_SUBJECT?.trim() || 'mailto:noreply@cloudchess.is-a.dev',
      publicKey: env.VAPID_PUBLIC_KEY!,
      privateKey: env.VAPID_PRIVATE_KEY!,
    });
    const encrypted = await encryptWebPushPayload(
      JSON.stringify(payload),
      sub.keys.p256dh,
      sub.keys.auth
    );
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '86400',
        Urgency: 'normal',
      },
      body: asArrayBuffer(encrypted),
    });
    if (res.status === 404 || res.status === 410) {
      return { ok: false, expired: true };
    }
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}
