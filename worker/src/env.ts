import type { RecoveryVault } from './RecoveryVault';
import type { ChessRoom } from './ChessRoom';
import type { LobbyHub } from './LobbyHub';
import type { RateLimiter } from './RateLimiter';

export function vault(env: Env) {
  return env.RECOVERY_VAULT.getByName('player-history-v1');
}

export interface Env {
  RECOVERY_VAULT: DurableObjectNamespace<RecoveryVault>;
  CHESS_ROOM: DurableObjectNamespace<ChessRoom>;
  LOBBY_HUB: DurableObjectNamespace<LobbyHub>;
  RATE_LIMITER: DurableObjectNamespace<RateLimiter>;
  ALLOWED_ORIGINS?: string;
  DEFAULT_GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  ADMIN_ACCOUNT_CODES?: string;
  /** Cloudflare Turnstile gizli anahtarı (wrangler secret). Tanımsızsa doğrulama atlanır. */
  TURNSTILE_SECRET?: string;
  /** Resend API key (wrangler secret). Absent in local/dev; mail is logged instead. */
  RESEND_API_KEY?: string;
  /** Web Push VAPID anahtarları (opsiyonel). Tanımsızsa Web Push devre dışı kalır. */
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  /** Yalnızca yerel/E2E testlerde Lichess API uç noktasını geçersiz kılmak için (--var) */
  LICHESS_API_BASE?: string;
  /** Public site origin used in verification and reset links. */
  APP_PUBLIC_ORIGIN?: string;
  EMAIL_FROM?: string;
  EMAIL_FROM_NAME?: string;
  /** When "1", log mail instead of sending. Never enable in production. */
  EMAIL_DEV_LOG?: string;
  /** Test-only: allow username registration so legacy migration can be exercised. */
  ALLOW_LEGACY_USERNAME_REGISTER?: string;
}

/** Turnstile token'ını Cloudflare siteverify ile doğrular. Secret yoksa true döner (devre dışı). */
export async function verifyTurnstile(env: Env, token: string | null, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token || token.length > 2048) return false;
  try {
    const body = new FormData();
    body.append('secret', env.TURNSTILE_SECRET);
    body.append('response', token);
    if (ip) body.append('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    // Doğrulama servisi erişilemezse gerçek kullanıcıyı engelleme (rate limit zaten var)
    return true;
  }
}

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const RL_SHARDS = 32;

const RESERVED_NAMES = new Set([
  'gm',
  'im',
  'fm',
  'nm',
  'cm',
  'wgm',
  'wim',
  'wfm',
  'wcm',
  'admin',
  'administrator',
  'yonetici',
  'yönetici',
  'mod',
  'moderator',
  'moderatör',
  'system',
  'sistem',
  'cloudchess',
  'official',
  'resmi',
  'support',
  'destek',
  'bot',
  'stockfish',
  'maia',
  'misafir',
]);

export function generateCode(len = 6): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length]).join('');
}

export function getHubStub(env: Env) {
  const id = env.LOBBY_HUB.idFromName('global-hub-v1');
  return env.LOBBY_HUB.get(id);
}

export interface CfGeoHintInput {
  continent?: string;
  country?: string;
  longitude?: string | number;
}

const EEUR_COUNTRIES = new Set([
  'TR', 'GR', 'BG', 'RO', 'UA', 'PL', 'CZ', 'SK', 'HU', 'RS', 'HR', 'BA',
  'MK', 'AL', 'MD', 'LT', 'LV', 'EE', 'FI', 'BY', 'GE', 'AZ', 'AM', 'CY',
]);

const ME_COUNTRIES = new Set([
  'AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'IL', 'JO', 'LB', 'IQ', 'EG',
]);

export function resolveRoomLocationHint(
  cf?: CfGeoHintInput | null
): DurableObjectLocationHint | undefined {
  if (!cf) return undefined;
  const country = typeof cf.country === 'string' ? cf.country.trim().toUpperCase() : '';
  const continent = typeof cf.continent === 'string' ? cf.continent.trim().toUpperCase() : '';
  if (country && EEUR_COUNTRIES.has(country)) return 'eeur';
  if (continent === 'EU') return 'weur';
  if (continent === 'NA') {
    const lon =
      typeof cf.longitude === 'number'
        ? cf.longitude
        : typeof cf.longitude === 'string' && cf.longitude.trim() !== ''
          ? Number(cf.longitude)
          : NaN;
    return Number.isFinite(lon) && lon < -100 ? 'wnam' : 'enam';
  }
  if (continent === 'SA') return 'sam';
  if (country && ME_COUNTRIES.has(country)) return 'me';
  if (continent === 'AS') return 'apac';
  if (continent === 'OC') return 'oc';
  if (continent === 'AF') return 'afr';
  return undefined;
}

export function getChessRoomStub(
  env: Env,
  roomCode: string,
  locationHint?: DurableObjectLocationHint
) {
  const id = env.CHESS_ROOM.idFromName(roomCode);
  return locationHint ? env.CHESS_ROOM.get(id, { locationHint }) : env.CHESS_ROOM.get(id);
}

export function getRateLimitStub(env: Env, key: string) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const shard = (hash >>> 0) % RL_SHARDS;
  return env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(`rl-shard-${shard}`));
}

export function getAllRateLimitStubs(env: Env) {
  return Array.from({ length: RL_SHARDS }, (_, shard) =>
    env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(`rl-shard-${shard}`))
  );
}

export function normalizeAccountCode(raw: string): string {
  const alnum = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (alnum.length === 10 && alnum.startsWith('CC')) {
    return `CC-${alnum.slice(2, 6)}-${alnum.slice(6, 10)}`;
  }
  return raw.trim().toUpperCase();
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

export function isAdminAccountCode(code: string, env?: Env): boolean {
  if (!env?.ADMIN_ACCOUNT_CODES) return false;
  const normalized = normalizeAccountCode(code);
  if (!normalized) return false;
  const configured = env.ADMIN_ACCOUNT_CODES.split(',')
    .map((c) => normalizeAccountCode(c))
    .filter(Boolean);
  let matched = false;
  for (const secret of configured) {
    if (timingSafeEqualStr(normalized, secret)) matched = true;
  }
  return matched;
}

export function sanitizeText(raw: string, maxLen: number): string {
  return raw
    .replace(/[\x00-\x1F\x7F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isReservedName(raw: string): boolean {
  const normalized = raw.toLocaleLowerCase('en-US').replace(/[\u0300-\u036f]/g, '');
  const compact = normalized.replace(/[^a-z0-9çğıöşü]/gi, '');
  if (!compact || RESERVED_NAMES.has(compact)) return Boolean(compact);
  const tokens = normalized.split(/[^a-z0-9çğıöşü]+/i).filter(Boolean);
  return tokens.some((t) => {
    if (RESERVED_NAMES.has(t)) return true;
    const base = t.replace(/\d+$/, '');
    return base.length > 0 && RESERVED_NAMES.has(base);
  });
}

export function sanitizeRegisteredUsername(
  raw: string,
  opts?: { allowReserved?: boolean }
): string {
  const cleaned = raw
    .replace(/[\x00-\x1F\x7F#@[\]()<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  if (cleaned.length < 2) return 'Oyuncu';
  if (!opts?.allowReserved && (isReservedName(raw) || isReservedName(cleaned))) return 'Oyuncu';
  return cleaned;
}

export function sanitizeGuestName(raw: string): string {
  const cleaned = raw
    .replace(/[\x00-\x1F\x7F#@[\]()<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);
  if (cleaned.length < 2) return 'Misafir';
  const lower = cleaned.toLocaleLowerCase('en-US').replace(/[\u0300-\u036f]/g, '');
  if (isReservedName(raw) || isReservedName(cleaned) || lower === 'oyuncu') return 'Misafir';
  return cleaned;
}

/** Keep default guest labels distinct when two guests share a room. */
export function distinguishGuestName(
  name: string,
  color: 'w' | 'b',
  otherName?: string
): string {
  const suffix = color === 'w' ? 'W' : 'B';
  if (name.endsWith('-W') || name.endsWith('-B')) return name;
  if (name !== 'Misafir' && name !== otherName) return name;
  return `${name}-${suffix}`.slice(0, 16);
}
