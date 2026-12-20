import type { Env } from '../env.ts';

export const MAX_JSON_BYTES = 128 * 1024;

export function isOriginAllowed(origin: string, env: Env): boolean {
  if (!origin) return false;
  if (env.ALLOWED_ORIGINS) {
    const allowed = env.ALLOWED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowed.includes('*')) return true;
    return allowed.includes(origin);
  }
  try {
    const u = new URL(origin);
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    if (
      u.protocol === 'https:' &&
      (u.hostname.endsWith('.workers.dev') || u.hostname.endsWith('.pages.dev'))
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') || '';
  const defaultOrigin =
    (env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .find((s) => s && s !== '*') || 'https://cloudchess.online';
  const allowOrigin = isOriginAllowed(origin, env) ? origin : defaultOrigin;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Room-Token, X-Turnstile-Token',
    'Access-Control-Expose-Headers': 'Retry-After',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    Vary: 'Origin',
  };
}

export function jsonResponse(
  request: Request,
  env: Env,
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(data, {
    status,
    headers: {
      ...buildCorsHeaders(request, env),
      'Cache-Control': 'private, no-store',
      ...extraHeaders,
    },
  });
}

export function rateLimitResponse(
  request: Request,
  env: Env,
  error: string,
  retryAfterSec: number
): Response {
  return jsonResponse(
    request,
    env,
    { ok: false, error, retryAfterSec },
    429,
    { 'Retry-After': String(Math.max(1, retryAfterSec)) }
  );
}

export type JsonParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 400 | 413; error: string };

export async function readJson<T>(request: Request): Promise<JsonParseResult<T>> {
  const cl = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(cl) && cl > MAX_JSON_BYTES) {
    return { ok: false, status: 413, error: 'İstek gövdesi çok büyük.' };
  }
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) {
      return { ok: false, status: 413, error: 'İstek gövdesi çok büyük.' };
    }
    if (!text.trim()) {
      return { ok: false, status: 400, error: 'Geçersiz JSON gövdesi.' };
    }
    return { ok: true, data: JSON.parse(text) as T };
  } catch {
    return { ok: false, status: 400, error: 'Geçersiz JSON gövdesi.' };
  }
}

export function extractAuthToken(request: Request, bodyToken?: string): string {
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return bodyToken || '';
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'local'
  );
}

export async function sha256Prefix(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf).slice(0, 12))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
