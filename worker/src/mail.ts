import type { Env } from './env.ts';

export const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
export const RESET_TTL_MS = 60 * 60 * 1000;

export type MailKind = 'verify' | 'reset';

export type OutboundMail = {
  kind: MailKind;
  to: string;
  token: string;
};

const EMAIL_RE = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (email.length < 6 || email.length > 254 || !EMAIL_RE.test(email)) return null;
  return email;
}

export function displayNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Oyuncu';
  return local.replace(/[^a-zA-Z0-9_çğıöşüÇĞİÖŞÜ ]/g, '').trim().slice(0, 20) || 'Oyuncu';
}

export function newMailToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
}

export function publicOrigin(env: Env, requestOrigin?: string | null): string {
  const configured = env.APP_PUBLIC_ORIGIN?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (requestOrigin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(requestOrigin)) {
    return requestOrigin.replace(/\/+$/, '');
  }
  return 'https://cloudchess.online';
}

function mailCopy(kind: MailKind, link: string) {
  if (kind === 'verify') {
    return {
      subject: 'CloudChess e-posta doğrulama / Verify your email',
      text:
        `CloudChess hesabının e-postasını doğrulamak için bu bağlantıyı aç:\n${link}\n\n` +
        `Bağlantı 24 saat geçerlidir. Bu isteği sen yapmadıysan yok say.\n\n` +
        `Open this link to verify your CloudChess email:\n${link}\n\n` +
        `The link expires in 24 hours. Ignore this message if you did not request it.`,
      html:
        `<p>CloudChess hesabının e-postasını doğrulamak için <a href="${link}">bu bağlantıyı aç</a>.</p>` +
        `<p>Bağlantı 24 saat geçerlidir. Bu isteği sen yapmadıysan yok say.</p>` +
        `<p>Open <a href="${link}">this link</a> to verify your CloudChess email. It expires in 24 hours.</p>`,
    };
  }
  return {
    subject: 'CloudChess şifre sıfırlama / Password reset',
    text:
      `CloudChess şifreni sıfırlamak için bu bağlantıyı aç:\n${link}\n\n` +
      `Bağlantı 1 saat geçerlidir ve bir kez kullanılır. Bu isteği sen yapmadıysan yok say.\n\n` +
      `Open this link to reset your CloudChess password:\n${link}\n\n` +
      `The link expires in 1 hour and can be used once. Ignore this message if you did not request it.`,
    html:
      `<p>CloudChess şifreni sıfırlamak için <a href="${link}">bu bağlantıyı aç</a>.</p>` +
      `<p>Bağlantı 1 saat geçerlidir ve bir kez kullanılır.</p>` +
      `<p>Open <a href="${link}">this link</a> to reset your CloudChess password. It expires in 1 hour and can be used once.</p>`,
  };
}

export function mailLink(origin: string, kind: MailKind, token: string): string {
  const hash = kind === 'verify' ? 'email-verify' : 'password-reset';
  return `${origin}/#${hash}=${token}`;
}

export async function sendAccountEmail(
  env: Env,
  mail: OutboundMail,
  origin: string
): Promise<void> {
  const link = mailLink(origin, mail.kind, mail.token);
  const copy = mailCopy(mail.kind, link);
  const fromEmail = env.EMAIL_FROM?.trim() || 'noreply@cloudchess.online';
  const fromName = env.EMAIL_FROM_NAME?.trim() || 'CloudChess';
  const apiKey = env.RESEND_API_KEY?.trim();
  const devLog = env.EMAIL_DEV_LOG === '1' || !apiKey;

  if (devLog) {
    console.log(
      JSON.stringify({
        mail: 'dev',
        kind: mail.kind,
        to: mail.to,
        subject: copy.subject,
        token: mail.token,
      })
    );
    return;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [mail.to],
      subject: copy.subject,
      text: copy.text,
      html: copy.html,
    }),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error('Resend send failed');
  }
}
