export function roomInviteUrl(code: string, spectate = false, origin = window.location.origin) {
  const url = new URL('/', origin);
  url.searchParams.set('room', code.toUpperCase());
  if (spectate) url.searchParams.set('spectate', '1');
  return url.href;
}

export function parseRoomQuery(params: URLSearchParams) {
  const codes = params.getAll('room');
  const modes = params.getAll('spectate');
  const code = codes[0]?.trim();
  if (codes.length !== 1 || !code || !/^[a-z0-9]{5,6}$/i.test(code)) return null;
  if (modes.length > 1 || (modes.length && !/^[01]$/.test(modes[0]))) return null;
  return { code: code.toUpperCase(), spectate: modes[0] === '1' };
}

export function parseRoomInvite(input: string, origin = window.location.origin) {
  const value = input.trim();
  if (/^[a-z0-9]{5,6}$/i.test(value)) return { code: value.toUpperCase(), spectate: false };
  try {
    const url = new URL(value);
    if (url.username || url.password || ![origin, 'https://cloudchess.online', 'https://www.cloudchess.online'].includes(url.origin)) return null;
    return parseRoomQuery(url.searchParams);
  } catch {
    return null;
  }
}
