// Read-only production checks. Never send cookies or print login credentials.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const defaultClient = readFileSync(new URL('../worker/wrangler.toml', import.meta.url), 'utf8')
  .match(/^DEFAULT_GOOGLE_CLIENT_ID = "([^"]+)"/m)?.[1];
const asset = '/art/bots/defne-384.webp';
const lobbyAssets = ['knight', 'pair', 'arena', 'team', 'ending', 'study', 'review'].map(name => `/art/lobby/${name}.svg`);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const expected = sha(readFileSync(new URL('../web/public' + asset, import.meta.url)));

async function probe(host) {
  const report = [];
  let ok = true;
  for (const path of ['/', '/bot', '/puzzles', '/puzzles/storm', '/puzzles/training', asset, ...lobbyAssets, '/api/site', '/api/auth/google', '/api/admin/system', '/sw.js']) {
    try {
      const response = await fetch('https://' + host + path, {
        headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(12000),
      });
      const bytes = Buffer.from(await response.arrayBuffer());
      const body = bytes.toString();
      let detail = '';
      let valid = response.ok;
      if (path === '/' || path === '/bot' || path.startsWith('/puzzles')) {
        if (path.startsWith('/puzzles')) {
          valid &&= /(?:no-cache|max-age=0\b)/i.test(response.headers.get('cache-control') || '');
        }
        const hasGoogle = response.headers.get('content-security-policy')?.includes('https://accounts.google.com/gsi/client');
        valid &&= (path.startsWith('/puzzles') || body.includes('/art/lobby/knight.svg')) && hasGoogle;
        detail = (body.match(/assets\/index-[\w-]+\.js/)?.[0] || 'missing') + (valid ? ' new' : ' old');
        valid &&= body.includes('name="application-version" content="5.12.0"');
      } else if (path === '/api/admin/system') {
        valid = response.status === 401 && response.headers.get('cache-control')?.includes('no-store')
          && JSON.parse(body).ok === false;
        detail = 'admin protection';
      } else if (path === asset || path.endsWith('.svg')) {
        valid &&= sha(bytes) === (path === asset ? expected : sha(readFileSync(new URL('../web/public' + path, import.meta.url))));
        detail = valid ? 'match' : 'mismatch';
      } else if (path.startsWith('/api/')) {
        let data;
        try { data = JSON.parse(body); } catch {}
        if (path === '/api/site') valid &&= !!data?.config;
        else {
          valid &&= !!data && Object.hasOwn(data, 'clientId') && typeof data.redirect === 'boolean';
          valid &&= Boolean(data?.clientId);
          detail = !data?.clientId ? 'unconfigured' : data.clientId === defaultClient ? 'configured-default' : 'configured-override';
        }
      } else {
        valid &&= body.includes('precacheAndRoute');
        detail = sha(bytes).slice(0, 10);
      }
      report.push(path + ' ' + response.status + ' ' + detail + (valid ? '' : ' FAIL'));
      ok &&= valid;
    } catch (err) {
      ok = false;
      report.push(path + ' ' + (err.cause?.code || err.name));
    }
  }
  console.log((ok ? '::notice::' : '::warning::') + host + ' ' + report.join(' | '));
  return ok;
}
const results = await Promise.all(['cloudchess.online', 'www.cloudchess.online', 'cloudchess-web.dagahmett1221.workers.dev'].map(probe));
if (!results[0] || !results[1]) process.exitCode = 1;
