import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const PORT = 8799;
const BASE_HTTP = `http://127.0.0.1:${PORT}`;
const BASE_WS = `ws://127.0.0.1:${PORT}`;
const TEST_ADMIN_CODE = 'CC-TEST-ADM1';
const LEGACY_ADMIN = ['CC', 'HF9Z', '3FVW'].join('-');
const BROWSER_UA = 'Mozilla/5.0 (X11; Linux x86_64) CloudChessE2E/1.0';

let tmpPersistDir = '';
let wranglerProc = null;
let wranglerLogs = '';
let mockLichessServer = null;
let mockLichessPort = 0;
const mockLichessGames = new Map();
const mockLichessAccounts = new Map([
  ['tok-alice', { id: 'alice_li', username: 'Alice_Li' }],
  ['tok-bob', { id: 'bob_li', username: 'Bob_Li' }],
]);

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function apiFetch(pathname, init = {}) {
  const headers = new Headers(init.headers || {});
  if (!headers.has('User-Agent')) {
    headers.set('User-Agent', BROWSER_UA);
  }
  return fetch(`${BASE_HTTP}${pathname}`, { ...init, headers });
}

function testEmail(prefix = 'u') {
  return `${prefix}${crypto.randomUUID().slice(0, 8)}@example.invalid`.toLowerCase();
}

async function latestDevMail(kind, to) {
  const res = await apiFetch('/api/auth/dev-mailbox');
  assert.equal(res.status, 200);
  const data = await res.json();
  return [...(data.mails || [])].reverse().find((mail) => mail.kind === kind && (!to || mail.to === to));
}

function rawHttpUpgradeStatus(pathname) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1',
      port: PORT,
      path: pathname,
      method: 'GET',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
        'Sec-WebSocket-Version': '13',
        'User-Agent': BROWSER_UA,
      },
    });
    req.on('response', (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('upgrade', (_res, socket) => {
      socket.destroy();
      resolve(101);
    });
    req.on('error', reject);
    req.end();
  });
}

function connectWs(pathname) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${BASE_WS}${pathname}`);
    const messages = [];
    const waiters = [];
    let closedInfo = null;
    const closeWaiters = [];

    const flushWaiters = () => {
      for (let i = waiters.length - 1; i >= 0; i--) {
        const w = waiters[i];
        const idx = messages.findIndex(w.pred);
        if (idx >= 0) {
          const [matched] = messages.splice(idx, 1);
          waiters.splice(i, 1);
          clearTimeout(w.timer);
          w.resolve(matched);
        }
      }
    };

    ws.addEventListener('message', (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data));
        messages.push(parsed);
        flushWaiters();
      } catch {
        // ignore non-json
      }
    });

    ws.addEventListener('close', (ev) => {
      closedInfo = { code: ev.code, reason: ev.reason };
      while (closeWaiters.length) {
        closeWaiters.shift()(closedInfo);
      }
    });

    const timer = setTimeout(() => {
      reject(new Error(`Timed out opening WS ${pathname}`));
    }, 5000);

    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve({
        ws,
        messages,
        waitFor(pred, timeoutMs = 5000) {
          const idx = messages.findIndex(pred);
          if (idx >= 0) {
            return Promise.resolve(messages.splice(idx, 1)[0]);
          }
          return new Promise((res, rej) => {
            const t = setTimeout(() => {
              const wIdx = waiters.findIndex((x) => x.resolve === res);
              if (wIdx >= 0) waiters.splice(wIdx, 1);
              rej(new Error(`Timed out waiting for WS message on ${pathname}`));
            }, timeoutMs);
            waiters.push({ pred, resolve: res, timer: t });
          });
        },
        waitClose(timeoutMs = 5000) {
          if (closedInfo) return Promise.resolve(closedInfo);
          return new Promise((res, rej) => {
            const t = setTimeout(() => rej(new Error('Timed out waiting for WS close')), timeoutMs);
            closeWaiters.push((info) => {
              clearTimeout(t);
              res(info);
            });
          });
        },
        close() {
          try {
            if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
              ws.close();
            }
          } catch {
            // ignore
          }
        },
      });
    });

    ws.addEventListener('error', () => {
      // handled via open timeout or close
    });
  });
}

before(async () => {
  mockLichessServer = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    if (req.method === 'GET' && reqUrl.pathname === '/api/account') {
      const auth = req.headers.authorization || '';
      const tok = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      const acct = mockLichessAccounts.get(tok);
      if (!acct) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid token' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(acct));
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname.startsWith('/game/export/')) {
      const gid = decodeURIComponent(reqUrl.pathname.slice('/game/export/'.length));
      const game = mockLichessGames.get(gid);
      if (!game) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      const live = reqUrl.searchParams.get('moves') === 'false' && gid !== 'Ended001';
      res.end(JSON.stringify(live ? { id: game.id, status: 'started', players: game.players } : game));
      return;
    }

    res.writeHead(404);
    res.end();
  });

  await new Promise((resolve) => {
    mockLichessServer.listen(0, '127.0.0.1', () => {
      const addr = mockLichessServer.address();
      mockLichessPort = typeof addr === 'object' && addr ? addr.port : 0;
      resolve();
    });
  });

  tmpPersistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cloudchess-e2e-'));
  const wranglerBin = path.resolve('node_modules/.bin/wrangler');
  wranglerProc = spawn(
    wranglerBin,
    [
      'dev',
      '--ip',
      '127.0.0.1',
      '--port',
      String(PORT),
      '--persist-to',
      tmpPersistDir,
      '--var',
      `ADMIN_ACCOUNT_CODES:${TEST_ADMIN_CODE}`,
      '--var',
      `LICHESS_API_BASE:http://127.0.0.1:${mockLichessPort}`,
      '--var',
      'EMAIL_DEV_LOG:1',
      '--var',
      'ALLOW_LEGACY_USERNAME_REGISTER:1',
    ],
    {
      cwd: path.resolve('worker'),
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, CI: '1' },
    }
  );

  wranglerProc.stdout.on('data', (chunk) => {
    wranglerLogs += chunk.toString();
  });
  wranglerProc.stderr.on('data', (chunk) => {
    wranglerLogs += chunk.toString();
  });

  const deadline = Date.now() + 35_000;
  let ready = false;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_HTTP}/`);
      if (res.status === 200) {
        ready = true;
        break;
      }
    } catch {
      // waiting for server bind
    }
    await sleep(300);
  }

  if (!ready) {
    throw new Error(`wrangler dev did not become ready:\n${wranglerLogs}`);
  }
});

after(async () => {
  if (mockLichessServer) {
    await new Promise((resolve) => mockLichessServer.close(resolve));
  }
  if (wranglerProc?.pid) {
    try {
      process.kill(-wranglerProc.pid, 'SIGTERM');
    } catch {
      // ignore
    }
    await Promise.race([
      new Promise((res) => wranglerProc.once('exit', res)),
      sleep(2000),
    ]);
    try {
      process.kill(-wranglerProc.pid, 'SIGKILL');
    } catch {
      // ignore
    }
    wranglerProc.stdout?.destroy();
    wranglerProc.stderr?.destroy();
  }
  if (tmpPersistDir) {
    fs.rmSync(tmpPersistDir, { recursive: true, force: true });
  }
});

test('1. Rejects URL query tokens/tickets/authToken with 401 on HTTP and WebSockets', async () => {
  for (const qs of ['token=abc', 'ticket=abc', 'authToken=abc']) {
    const res = await apiFetch(`/api/rooms/open?${qs}`);
    assert.equal(res.status, 401, `Expected 401 for /api/rooms/open?${qs}`);
  }

  assert.equal(await rawHttpUpgradeStatus('/ws/hub?ticket=abc'), 401);
  assert.equal(await rawHttpUpgradeStatus('/ws/TESTRM?token=abc'), 401);
  assert.equal(await rawHttpUpgradeStatus('/ws/TESTRM?authToken=abc'), 401);
});

test('2. Blocks crawler UAs on registration and sanitizes # and reserved names', async () => {
  const botRes = await fetch(`${BASE_HTTP}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    },
    body: JSON.stringify({ username: 'BotTest' }),
  });
  assert.equal(botRes.status, 403);

  const hashRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'kaleustasi@example.invalid', password: 'OnlyInTests_123', username: 'Ahmet#1234' }),
  });
  assert.equal(hashRes.status, 200);
  const hashData = await hashRes.json();
  assert.equal(hashData.profile.username, 'Ahmet1234');

  const reservedRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'GM Admin' }),
  });
  assert.equal(reservedRes.status, 200);
  const reservedData = await reservedRes.json();
  assert.equal(reservedData.profile.username, 'Oyuncu');
});

test('3. Rejects legacy admin code (401/404) and accepts configured secret admin code (200)', async () => {
  const oldLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountCode: LEGACY_ADMIN }),
  });
  assert.equal(oldLogin.ok, false);
  assert.ok(oldLogin.status === 401 || oldLogin.status === 404);

  const newLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountCode: TEST_ADMIN_CODE }),
  });
  assert.equal(newLogin.status, 200);
  const adminData = await newLogin.json();
  assert.equal(adminData.ok, true);
  assert.equal(adminData.profile.role, 'admin');
  assert.equal(adminData.profile.title, 'GM');

  const targetRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'BannedTarget' }),
  });
  assert.equal(targetRes.status, 200);
  const targetData = await targetRes.json();

  const system = (auth, action) => apiFetch('/api/admin/system', {
    method: action ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + auth, 'Content-Type':'application/json' },
    ...(action ? {body: JSON.stringify(action)} : {}),
  });
  assert.equal((await apiFetch('/api/admin/system')).status,401);
  assert.equal((await system(targetData.authToken, {action:'backup'})).status,403);
  const started = await system(adminData.authToken, {action:'backup'});
  assert.equal(started.status,200,await started.clone().text());
  assert.match(started.headers.get('cache-control'),/no-store/);
  const id = (await started.json()).system.backups[0].id;
  assert.equal((await system(adminData.authToken, {action:'backup'})).status,409);
  let state;
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r,200));
    state = (await (await system(adminData.authToken)).json()).system;
    if (state.backups[0].completed) break;
  }
  assert.ok(state.backups[0].completed, JSON.stringify(state.backups) + wranglerLogs.slice(-650));
  assert.ok(state.backups[0].players >= 2);
  assert.ok(!JSON.stringify(state).includes(TEST_ADMIN_CODE));
  const restore = {action:'restore', id, player:targetData.profile.userId, confirmation:'wrong'};
  assert.equal((await system(adminData.authToken, restore)).status,403);
  restore.confirmation = TEST_ADMIN_CODE;
  assert.equal((await system(targetData.authToken, restore)).status,403);
  assert.equal((await system(adminData.authToken, restore)).status,200);
  assert.equal((await system(adminData.authToken, {...restore,player:'site'})).status,200);
  assert.equal((await system(adminData.authToken, {...restore,player:'missing'})).status,404);

  const banRes = await apiFetch('/api/admin/moderate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminData.authToken}`,
    },
    body: JSON.stringify({
      targetUserId: targetData.profile.userId,
      action: 'ban',
      reason: 'E2E security check',
    }),
  });
  assert.equal(banRes.status, 200);

  const bannedHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${targetData.authToken}`,
  };

  assert.equal((await apiFetch('/api/friends', { headers: bannedHeaders })).status, 403);
  assert.equal(
    (
      await apiFetch('/api/friends/respond', {
        method: 'POST',
        headers: bannedHeaders,
        body: JSON.stringify({ fromUserId: adminData.profile.userId, accept: true }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await apiFetch('/api/friends/remove', {
        method: 'POST',
        headers: bannedHeaders,
        body: JSON.stringify({ friendUserId: adminData.profile.userId }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await apiFetch('/api/users/block', {
        method: 'POST',
        headers: bannedHeaders,
        body: JSON.stringify({ targetUserId: adminData.profile.userId }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await apiFetch('/api/users/unblock', {
        method: 'POST',
        headers: bannedHeaders,
        body: JSON.stringify({ targetUserId: adminData.profile.userId }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await apiFetch('/api/reports', {
        method: 'POST',
        headers: bannedHeaders,
        body: JSON.stringify({ category: 'other', reason: 'ban bypass probe' }),
      })
    ).status,
    403
  );
  assert.equal(
    (
      await apiFetch('/api/games/testgame/accuracy', {
        method: 'POST',
        headers: bannedHeaders,
        body: JSON.stringify({ whiteAccuracy: 92, blackAccuracy: 88 }),
      })
    ).status,
    403
  );

  // logoutSession remains allowed for banned users
  assert.equal(
    (await apiFetch('/api/auth/logout', { method: 'POST', headers: bannedHeaders })).status,
    200
  );
});

test('4. Hub WS requires auth first and ignores client timeKey spoofing', async () => {
  const [r1, r2] = await Promise.all([
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'QueueOne' }),
    }).then((r) => r.json()),
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'QueueTwo' }),
    }).then((r) => r.json()),
  ]);

  const badHub = await connectWs('/ws/hub');
  badHub.ws.send(
    JSON.stringify({
      type: 'queue_join',
      timeControl: { initialMs: 60_000, incrementMs: 0 },
    })
  );
  const closeInfo = await badHub.waitClose();
  assert.equal(closeInfo.code, 4001);

  const hub1 = await connectWs('/ws/hub');
  const hub2 = await connectWs('/ws/hub');
  try {
    hub1.ws.send(JSON.stringify({ type: 'auth', authToken: r1.authToken }));
    hub2.ws.send(JSON.stringify({ type: 'auth', authToken: r2.authToken }));

    await Promise.all([
      hub1.waitFor((m) => m.type === 'hub_snapshot'),
      hub2.waitFor((m) => m.type === 'hub_snapshot'),
    ]);

    // Player 1 claims spoofed timeKey '1+0' while sending 10+0 timeControl
    hub1.ws.send(
      JSON.stringify({
        type: 'queue_join',
        timeControl: { initialMs: 600_000, incrementMs: 0 },
        timeKey: '1+0',
      })
    );
    const countsAfterP1 = await hub1.waitFor((m) => m.type === 'queue_counts');
    assert.equal(countsAfterP1.counts['10+0'], 1);
    assert.equal(countsAfterP1.counts['1+0'], undefined);

    hub2.ws.send(
      JSON.stringify({
        type: 'queue_join',
        timeControl: { initialMs: 60_000, incrementMs: 0 },
        timeKey: '1+0',
      })
    );
    await hub2.waitFor((m) => m.type === 'queue_counts' && m.counts['1+0'] === 1);
    await sleep(300);
    assert.equal(
      hub1.messages.some((m) => m.type === 'match_found'),
      false
    );
    assert.equal(
      hub2.messages.some((m) => m.type === 'match_found'),
      false
    );

    // Now Player 1 switches to real 1+0
    hub1.ws.send(
      JSON.stringify({
        type: 'queue_join',
        timeControl: { initialMs: 60_000, incrementMs: 0 },
      })
    );
    const [m1, m2] = await Promise.all([
      hub1.waitFor((m) => m.type === 'match_found'),
      hub2.waitFor((m) => m.type === 'match_found'),
    ]);
    assert.equal(m1.roomCode, m2.roomCode);
    assert.deepEqual(m1.timeControl, { initialMs: 60_000, incrementMs: 0 });
  } finally {
    hub1.close();
    hub2.close();
  }
});

test('5. ChessRoom enforces X-Room-Token, first-message auth, guest labeling, and server-only clock compensation', async () => {
  const createRes = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      initialMs: 180_000,
      incrementMs: 0,
      colorPref: 'w',
      isPublic: false,
      hostName: 'OdaKurucu',
    }),
  });
  assert.equal(createRes.status, 200);
  const { roomCode } = await createRes.json();
  assert.ok(roomCode);

  const wsW = await connectWs(`/ws/${roomCode}`);
  const wsB = await connectWs(`/ws/${roomCode}`);
  try {
    wsW.ws.send(JSON.stringify({ type: 'auth', name: 'Deniz#4444', spectate: false }));
    const welcomeW = await wsW.waitFor((m) => m.type === 'welcome');
    assert.equal(welcomeW.role, 'w');
    assert.ok(welcomeW.token);
    assert.equal(welcomeW.state.players.w.name, 'Deniz4444');
    assert.equal(welcomeW.state.players.w.isGuest, true);

    const anonCheck = await apiFetch(`/api/rooms/${roomCode}/check`).then((r) => r.json());
    assert.equal(anonCheck.canRejoin, false);

    const tokenCheck = await apiFetch(`/api/rooms/${roomCode}/check`, {
      headers: { 'X-Room-Token': welcomeW.token },
    }).then((r) => r.json());
    assert.equal(tokenCheck.canRejoin, true);

    wsB.ws.send(JSON.stringify({ type: 'auth', name: 'Admin#1234', spectate: false }));
    const welcomeB = await wsB.waitFor((m) => m.type === 'welcome');
    assert.equal(welcomeB.role, 'b');
    assert.equal(welcomeB.state.players.b.name, 'Misafir-B');
    assert.equal(welcomeB.state.players.b.isGuest, true);
    assert.equal(welcomeB.state.status, 'playing');

    wsW.ws.send(JSON.stringify({ type: 'chat', text: 'Merhaba' }));
    const chatEvt = await wsB.waitFor((m) => m.type === 'chat');
    assert.equal(chatEvt.message.isGuest, true);
    assert.equal(chatEvt.message.sender, 'Deniz4444 (Misafir)');

    // Move 1 (ply 0 -> 1, clock not running yet)
    wsW.ws.send(JSON.stringify({ type: 'move', from: 'e2', to: 'e4' }));
    await wsB.waitFor((m) => m.type === 'state' && m.state.ply === 1);

    // Move 2 (ply 1 -> 2, clock begins running on White)
    wsB.ws.send(JSON.stringify({ type: 'move', from: 'e7', to: 'e5' }));
    await wsW.waitFor((m) => m.type === 'state' && m.state.ply === 2);

    // Wait 450ms and attempt to spoof thinkMs: 0 over the wire
    await sleep(450);
    wsW.ws.send(JSON.stringify({ type: 'move', from: 'g1', to: 'f3', thinkMs: 0 }));
    const afterMove3 = await wsW.waitFor((m) => m.type === 'state' && m.state.ply === 3);
    assert.ok(
      afterMove3.state.clocks.w < 179_850,
      `Expected server clock to deduct wait time (>150ms), got ${afterMove3.state.clocks.w}`
    );
  } finally {
    wsW.close();
    wsB.close();
  }
});

test('6. Super Admin controls: site config, maintenance gates, user CRUD, room actions, and audit log', async () => {
  // Log in as Admin
  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountCode: TEST_ADMIN_CODE }),
  });
  assert.equal(adminLogin.status, 200);
  const adminData = await adminLogin.json();
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminData.authToken}`,
  };

  // Public site config defaults
  const publicSiteRes = await apiFetch('/api/site');
  assert.equal(publicSiteRes.status, 200);
  const publicSite = await publicSiteRes.json();
  assert.equal(publicSite.ok, true);
  assert.equal(publicSite.config.siteName, 'CloudChess');
  assert.equal(publicSite.config.heroTitle, 'CloudChess');

  // Admin creates a user and gets one-time accountCode
  const createUserRes = await apiFetch('/api/admin/users', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      username: 'TestOyuncu', title: 'WIM',
      rating: 1620,
      role: 'user',
    }),
  });
  assert.equal(createUserRes.status, 200);
  const createdUser = await createUserRes.json();
  assert.equal(createdUser.ok, true);
  assert.ok(createdUser.profile?.userId);
  assert.ok(createdUser.accountCode);
  const targetUserId = createdUser.profile.userId;

  // Newly created user logs in with generated accountCode
  const userLoginRes = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountCode: createdUser.accountCode }),
  });
  assert.equal(userLoginRes.status, 200);
  const userLogin = await userLoginRes.json();
  const userToken = userLogin.authToken;
  const userHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${userToken}`,
  };

  const migrated = await apiFetch('/api/auth/login', {
    method: 'POST', headers: userHeaders,
    body: JSON.stringify({ link: true, email: testEmail('migrate'), password: crypto.randomUUID(), username: 'MyNewName' }),
  });
  assert.equal(migrated.status, 200);
  const linked = await migrated.json();
  assert.equal(linked.profile.userId, targetUserId);
  assert.equal(linked.profile.title, 'WIM');
  assert.equal(linked.accountCode, undefined);
  const retired = await apiFetch('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountCode: createdUser.accountCode }),
  });
  assert.equal(retired.status, 401);

  // Non-admin must be denied (403) on all Super Admin endpoints
  const nonAdminChecks = await Promise.all([
    apiFetch('/api/admin/stats', { headers: userHeaders }),
    apiFetch('/api/admin/site', {
      method: 'PUT',
      headers: userHeaders,
      body: JSON.stringify({ siteName: 'HackedChess' }),
    }),
    apiFetch('/api/admin/broadcast', {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({ text: 'Unauthorized', tone: 'danger' }),
    }),
    apiFetch('/api/admin/audit', { headers: userHeaders }),
    apiFetch('/api/admin/users', {
      method: 'POST',
      headers: userHeaders,
      body: JSON.stringify({ username: 'BypassUser' }),
    }),
    apiFetch(`/api/admin/users/${targetUserId}`, { headers: userHeaders }),
    apiFetch(`/api/admin/users/${targetUserId}`, {
      method: 'PATCH',
      headers: userHeaders,
      body: JSON.stringify({ rating: 2900 }),
    }),
    apiFetch(`/api/admin/users/${targetUserId}`, {
      method: 'DELETE',
      headers: userHeaders,
    }),
  ]);
  for (const res of nonAdminChecks) {
    assert.equal(res.status, 403);
  }

  // Admin stats & user detail
  const statsRes = await apiFetch('/api/admin/stats', { headers: adminHeaders });
  assert.equal(statsRes.status, 200);
  const statsData = await statsRes.json();
  assert.equal(statsData.ok, true);
  assert.ok(statsData.stats.totalUsers >= 1);

  const detailRes = await apiFetch(`/api/admin/users/${targetUserId}`, {
    headers: adminHeaders,
  });
  assert.equal(detailRes.status, 200);
  const detailData = await detailRes.json();
  assert.equal(detailData.detail.profile.userId, targetUserId);
  assert.ok(detailData.detail.activeSessions >= 1);

  // Admin edits user profile, title, role, rating, and stats
  const editRes = await apiFetch(`/api/admin/users/${targetUserId}`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({
      username: 'ModOyuncu',
      title: 'FM',
      role: 'mod',
      rating: 1950,
      stats: { wins: 12 },
    }),
  });
  assert.equal(editRes.status, 200);
  const edited = await editRes.json();
  assert.equal(edited.profile.username, 'ModOyuncu');
  assert.equal(edited.profile.title, 'FM');
  assert.equal(edited.profile.role, 'mod');
  assert.equal(edited.profile.rating.rating, 1950);
  assert.equal(edited.profile.stats.wins, 12);

  // A moderator cannot use the admin endpoints, even with an active session.
  for (const route of ['stats','users','reports','fair-play','audit','site','rooms']) {
    assert.equal((await apiFetch('/api/admin/' + route, { headers: userHeaders })).status, 403);
  }
  const adminCall = (route, data, method = 'POST') => apiFetch('/api/admin/' + route, {
    method, headers: adminHeaders, body: JSON.stringify(data),
  });
  const adminGet = async route => {
    const response = await apiFetch('/api/admin/' + route, { headers: adminHeaders });
    assert.equal(response.status, 200);
    return response.json();
  };
  assert.equal(detailData.detail.loginMethod, 'password');
  const adminId = adminData.profile.userId;
  assert.equal((await adminCall('users/' + adminId, { title: 'IM' }, 'PATCH')).status, 200);
  assert.equal((await adminGet('users/' + adminId)).detail.profile.title, 'IM');
  assert.equal((await adminCall('users/' + adminId, { title: 'GM' }, 'PATCH')).status, 200);
  const found = await adminGet('users?q=modoyuncu&filter=mod&page=999');
  assert.equal(found.total, 1);
  assert.equal(found.page, 1);
  assert.equal(found.users[0].userId, targetUserId);
  assert.equal((await adminGet('users?q=modoyuncu&filter=admin')).total, 0);
  assert.equal((await adminGet('users?q=modoyuncu&filter=titled')).total, 1);
  assert.equal((await adminCall('moderate', { targetUserId, action: 'bad_action' })).status, 400);
  for (const [action, filter] of [['mute', 'muted'], ['ban', 'banned']]) {
    const result = await adminCall('moderate', { targetUserId, action, durationMinutes: 15, reason: 'Test' });
    assert.equal(result.status, 200);
    assert.equal((await adminGet('users?q=modoyuncu&filter=' + filter)).total, 1);
    assert.equal((await adminCall('moderate', { targetUserId, action: 'un' + action })).status, 200);
    assert.equal((await adminGet('users?q=modoyuncu&filter=' + filter)).total, 0);
  }
  const filed = await apiFetch('/api/reports', {
    method: 'POST', headers: adminHeaders, body: JSON.stringify({ targetUserId, category: 'abuse', reason: 'Admin test' }),
  });
  assert.equal(filed.status, 200);
  const reportId = (await filed.json()).report.id;
  assert.equal((await adminCall('reports/' + reportId, { status: 'resolved', resolutionNote: 'Kontrol' })).status, 200);
  const resolved = await adminGet('reports?status=resolved');
  assert.equal(resolved.reports.find(r => r.id === reportId).resolutionNote, 'Kontrol');
  assert.equal((await adminCall('reports/' + reportId, { status: 'open' })).status, 200);
  assert.equal((await adminCall('reports/bulk', { status: 'dismissed', onlyOpen: true })).status, 200);
  assert.equal((await apiFetch('/api/admin/reports/' + reportId, { method: 'DELETE', headers: adminHeaders })).status, 200);

  const initialGoogle = await apiFetch('/api/auth/google').then(res => res.json());
  assert.match(initialGoogle.clientId, /^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i);
  assert.equal(initialGoogle.redirect, false);
  const googleConfig = googleClientId => adminCall('site', { googleClientId }, 'PUT');
  assert.equal((await googleConfig('invalid')).status, 400);
  const testClient = '123456789-abc.apps.googleusercontent.com';
  assert.equal((await googleConfig(testClient)).status, 200);
  const provider = await apiFetch('/api/auth/google').then(res => res.json());
  assert.equal(provider.clientId, testClient);
  assert.equal(provider.redirect, false);
  assert.equal((await googleConfig('')).status, 200);
  assert.equal((await apiFetch('/api/auth/google').then(res => res.json())).clientId, null);

  // Admin protection guards
  const promoteAdminRes = await apiFetch(`/api/admin/users/${targetUserId}`, {
    method: 'PATCH',
    headers: adminHeaders,
    body: JSON.stringify({ role: 'admin' }),
  });
  assert.equal(promoteAdminRes.status, 400);

  const banAdminRes = await apiFetch('/api/admin/moderate', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ targetUserId: adminData.profile.userId, action: 'ban' }),
  });
  assert.equal(banAdminRes.status, 400);

  const deleteAdminRes = await apiFetch(`/api/admin/users/${adminData.profile.userId}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(deleteAdminRes.status, 400);

  // Maintenance gate: disableRoomCreation blocks normal user (503) while admin bypasses (200)
  const maintOnRes = await apiFetch('/api/admin/site', {
    method: 'PUT',
    headers: adminHeaders,
    body: JSON.stringify({
      maintenance: {
        disableRoomCreation: true,
        message: 'Bakim Testi',
      },
    }),
  });
  assert.equal(maintOnRes.status, 200);

  const userRoomBlocked = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: userHeaders,
    body: JSON.stringify({ initialMs: 180_000, incrementMs: 0, isPublic: false }),
  });
  assert.equal(userRoomBlocked.status, 503);

  const adminRoomBypass = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ initialMs: 180_000, incrementMs: 0, isPublic: false }),
  });
  assert.equal(adminRoomBypass.status, 200);
  const { roomCode: adminRoomCode } = await adminRoomBypass.json();
  assert.ok(adminRoomCode);

  const maintOffRes = await apiFetch('/api/admin/site', {
    method: 'PUT',
    headers: adminHeaders,
    body: JSON.stringify({
      maintenance: {
        enabled: false,
        disableRoomCreation: false,
      },
    }),
  });
  assert.equal(maintOffRes.status, 200);

  // Admin room actions: system_message & abort
  const msgRoomRes = await apiFetch(`/api/admin/rooms/${adminRoomCode}/action`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ action: 'system_message', message: 'GM Test Mesaji' }),
  });
  assert.equal(msgRoomRes.status, 200);

  const lookup = await adminGet('rooms?code=' + adminRoomCode);
  assert.equal(lookup.rooms[0].roomCode, adminRoomCode);
  const control = data => adminCall('rooms/' + adminRoomCode + '/action', data);
  assert.equal((await control({ action: 'force_result', result: 'invalid' })).status, 400);
  assert.equal((await control({ action: 'adjust_clock', side: 'b', deltaSeconds: 60 })).status, 200);
  assert.equal((await control({ action: 'clear_chat' })).status, 200);
  const player = await connectWs('/ws/' + adminRoomCode);
  try {
    player.ws.send(JSON.stringify({ type: 'auth', name: 'TestPlayer', spectate: false }));
    const welcome = await player.waitFor(m => m.type === 'welcome');
    assert.equal((await control({ action: 'kick_player', side: welcome.role })).status, 200);
    assert.equal((await player.waitClose()).code, 4003);
    assert.equal((await control({ action: 'kick_player', side: welcome.role })).status, 400);
  } finally { player.close(); }

  const abortRoomRes = await apiFetch(`/api/admin/rooms/${adminRoomCode}/action`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ action: 'abort', reason: 'E2E iptal' }),
  });
  assert.equal(abortRoomRes.status, 200);

  // Revoke sessions & delete user
  const revokeRes = await apiFetch('/api/admin/moderate', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ targetUserId, action: 'revoke_sessions' }),
  });
  assert.equal(revokeRes.status, 200);

  const revokedMeRes = await apiFetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${userToken}` },
  });
  assert.equal(revokedMeRes.status, 401);

  const delUserRes = await apiFetch(`/api/admin/users/${targetUserId}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(delUserRes.status, 200);

  const afterDelRes = await apiFetch(`/api/admin/users/${targetUserId}`, {
    headers: adminHeaders,
  });
  assert.equal(afterDelRes.status, 404);

  const createAdminRoom = async () => {
    const created = await apiFetch('/api/rooms', {
      method: 'POST', headers: adminHeaders,
      body: JSON.stringify({ isPublic: true, initialMs: 300000, incrementMs: 3000 }),
    });
    assert.equal(created.status, 200);
    return (await created.json()).roomCode;
  };
  const forceCode = await createAdminRoom();
  assert.ok((await adminGet('rooms')).rooms.some(r => r.roomCode === forceCode));
  assert.equal((await adminCall('rooms/' + forceCode + '/action', { action: 'delete_listing' })).status, 200);
  assert.equal((await adminGet('rooms')).rooms.some(r => r.roomCode === forceCode), false);
  const result = await adminCall('rooms/' + forceCode + '/action', { action: 'force_result', result: '1/2-1/2' });
  assert.equal(result.status, 200);
  const finished = (await adminGet('rooms?code=' + forceCode)).rooms[0];
  assert.equal(finished.status, 'finished');
  assert.equal(finished.result, '1/2-1/2');
  assert.equal((await adminCall('rooms/' + forceCode + '/action', { action: 'abort' })).status, 400);
  await createAdminRoom();
  assert.ok((await (await adminCall('rooms/purge-open', {})).json()).purgedCount >= 1);
  assert.equal((await adminCall('queue/clear', {})).status, 200);
  assert.equal((await adminCall('reports/bulk', { status: 'invalid' })).status, 400);

  // Broadcast & audit log verification
  const broadcastRes = await apiFetch('/api/admin/broadcast', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ text: 'E2E Test Duyurusu', tone: 'info' }),
  });
  assert.equal(broadcastRes.status, 200);

  const auditRes = await apiFetch('/api/admin/audit?limit=50', { headers: adminHeaders });
  assert.equal(auditRes.status, 200);
  const auditData = await auditRes.json();
  const actions = new Set((auditData.entries || []).map((e) => e.action));
  for (const expected of [
    'site_config_update',
    'user_create',
    'user_edit',
    'room_system_message', 'room_adjust_clock', 'room_kick_player', 'room_force_result',
    'open_rooms_purge', 'queue_clear', 'room_clear_chat', 'room_delete_listing',
    'room_abort',
    'user_revoke_sessions',
    'user_delete',
    'admin_broadcast',
  ]) {
    assert.ok(actions.has(expected), `Expected audit action "${expected}" to be recorded`);
  }
});

test('7. Leaderboard, public ratingHistory, and Arena tournament pairing/scoring/cleanup work end-to-end', async () => {
  const [pA, pB] = await Promise.all([
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'ArenaHost' }),
    }).then((r) => r.json()),
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'ArenaGuest' }),
    }).then((r) => r.json()),
  ]);
  assert.equal(pA.ok, true);
  assert.equal(pB.ok, true);

  // Public leaderboard initial check
  const lbAll = await apiFetch('/api/leaderboard?limit=50').then((r) => r.json());
  assert.equal(lbAll.ok, true);
  assert.ok(Array.isArray(lbAll.entries));
  assert.equal(lbAll.entries.every((e) => !('userId' in e)), true);
  assert.ok(lbAll.entries.some((e) => e.handle === pA.profile.handle));

  // Create private password-protected Arena tournament
  const createTRes = await apiFetch('/api/tournaments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${pA.authToken}`,
    },
    body: JSON.stringify({
      name: 'E2E Gece Arenası',
      description: 'Güvenlik ve eşleştirme testi',
      timeControl: { initialMs: 180_000, incrementMs: 2_000 },
      durationMinutes: 20,
      startDelayMinutes: 5,
      maxPlayers: 16,
      rated: true,
      password: 'sifre123',
    }),
  });
  assert.equal(createTRes.status, 200);
  const createdT = await createTRes.json();
  const tournamentId = createdT.tournament.id;
  assert.equal(createdT.tournament.isPrivate, true);
  assert.equal(createdT.tournament.status, 'upcoming');

  // Wrong tournament password -> 403, correct password -> 200
  const wrongJoinRes = await apiFetch(`/api/tournaments/${tournamentId}/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${pB.authToken}`,
    },
    body: JSON.stringify({ password: 'yanlis' }),
  });
  assert.equal(wrongJoinRes.status, 403);

  const okJoinRes = await apiFetch(`/api/tournaments/${tournamentId}/join`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${pB.authToken}`,
    },
    body: JSON.stringify({ password: 'sifre123' }),
  });
  assert.equal(okJoinRes.status, 200);
  const okJoinData = await okJoinRes.json();
  assert.equal(okJoinData.tournament.playerCount, 2);

  // Connect both players to /ws/hub so they are online for Arena pairing
  const hubA = await connectWs('/ws/hub');
  const hubB = await connectWs('/ws/hub');
  let roomWsA = null;
  let roomWsB = null;
  try {
    hubA.ws.send(JSON.stringify({ type: 'auth', authToken: pA.authToken }));
    hubB.ws.send(JSON.stringify({ type: 'auth', authToken: pB.authToken }));
    await Promise.all([
      hubA.waitFor((m) => m.type === 'hub_snapshot'),
      hubB.waitFor((m) => m.type === 'hub_snapshot'),
    ]);

    // Creator starts tournament now -> both receive tournament_match
    const startRes = await apiFetch(`/api/tournaments/${tournamentId}/start`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${pA.authToken}` },
    });
    assert.equal(startRes.status, 200);

    const [matchA, matchB] = await Promise.all([
      hubA.waitFor((m) => m.type === 'tournament_match' && m.tournamentId === tournamentId),
      hubB.waitFor((m) => m.type === 'tournament_match' && m.tournamentId === tournamentId),
    ]);
    assert.equal(matchA.roomCode, matchB.roomCode);
    const roomCode = matchA.roomCode;

    // Issue single-use WS tickets for room connection
    const [tickA, tickB] = await Promise.all([
      apiFetch('/api/auth/ws-ticket', {
        method: 'POST',
        headers: { Authorization: `Bearer ${pA.authToken}` },
      }).then((r) => r.json()),
      apiFetch('/api/auth/ws-ticket', {
        method: 'POST',
        headers: { Authorization: `Bearer ${pB.authToken}` },
      }).then((r) => r.json()),
    ]);
    assert.equal(tickA.ok, true);
    assert.equal(tickB.ok, true);

    roomWsA = await connectWs(`/ws/${roomCode}`);
    roomWsB = await connectWs(`/ws/${roomCode}`);
    roomWsA.ws.send(JSON.stringify({ type: 'auth', ticket: tickA.ticket, spectate: false }));
    roomWsB.ws.send(JSON.stringify({ type: 'auth', ticket: tickB.ticket, spectate: false }));

    const [welA, welB] = await Promise.all([
      roomWsA.waitFor((m) => m.type === 'welcome'),
      roomWsB.waitFor((m) => m.type === 'welcome'),
    ]);
    assert.notEqual(welA.role, welB.role);
    const whiteWs = welA.role === 'w' ? roomWsA : roomWsB;
    const blackWs = welA.role === 'b' ? roomWsA : roomWsB;
    const whiteUserId = welA.role === 'w' ? pA.profile.userId : pB.profile.userId;
    const blackUserId = welA.role === 'b' ? pA.profile.userId : pB.profile.userId;
    const whiteHandle = welA.role === 'w' ? pA.profile.handle : pB.profile.handle;
    const blackHandle = welA.role === 'b' ? pA.profile.handle : pB.profile.handle;

    await Promise.all([
      welA.state.status === 'playing'
        ? Promise.resolve()
        : roomWsA.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
      welB.state.status === 'playing'
        ? Promise.resolve()
        : roomWsB.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
    ]);

    // Play 4 plies (so rated game completes legitimately) and have Black resign -> White wins (+2 Arena points)
    whiteWs.ws.send(JSON.stringify({ type: 'move', from: 'e2', to: 'e4' }));
    await blackWs.waitFor((m) => m.type === 'state' && m.state.ply === 1);

    blackWs.ws.send(JSON.stringify({ type: 'move', from: 'e7', to: 'e5' }));
    await whiteWs.waitFor((m) => m.type === 'state' && m.state.ply === 2);

    whiteWs.ws.send(JSON.stringify({ type: 'move', from: 'g1', to: 'f3' }));
    await blackWs.waitFor((m) => m.type === 'state' && m.state.ply === 3);

    blackWs.ws.send(JSON.stringify({ type: 'move', from: 'b8', to: 'c6' }));
    await whiteWs.waitFor((m) => m.type === 'state' && m.state.ply === 4);

    blackWs.ws.send(JSON.stringify({ type: 'resign' }));
    const finishedEvt = await whiteWs.waitFor(
      (m) => m.type === 'state' && m.state.status === 'finished'
    );
    assert.equal(finishedEvt.state.result, '1-0');

    // Poll tournament detail until Arena points & games settle
    let detailAfter = null;
    for (let i = 0; i < 15; i++) {
      const dRes = await apiFetch(`/api/tournaments/${tournamentId}`).then((r) => r.json());
      const wRow = dRes.tournament?.players?.find((p) => p.userId === whiteUserId);
      if (wRow && wRow.games >= 1) {
        detailAfter = dRes.tournament;
        break;
      }
      await sleep(100);
    }
    assert.ok(detailAfter, 'Expected tournament standings to record finished game');
    const wPlayer = detailAfter.players.find((p) => p.userId === whiteUserId);
    const bPlayer = detailAfter.players.find((p) => p.userId === blackUserId);
    assert.equal(wPlayer.score, 2);
    assert.equal(wPlayer.wins, 1);
    assert.equal(wPlayer.streak, 1);
    assert.equal(bPlayer.score, 0);
    assert.equal(bPlayer.losses, 1);

    // Rated games still count, but rewards and cosmetic purchases are retired.
    assert.equal((await apiFetch('/api/season')).status, 404);
    const winner = welA.role === 'w' ? pA : pB;
    assert.equal((await apiFetch('/api/frame', {
      method: 'POST', headers: { Authorization: 'Bearer ' + winner.authToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({id: 'jade', buy: true}),
    })).status, 404);

    // Public profile/games endpoint via handle without auth should expose ratingHistory & game without userId
    const publicGamesRes = await apiFetch(`/api/users/${encodeURIComponent(whiteHandle)}/games`);
    assert.equal(publicGamesRes.status, 200);
    const publicGamesData = await publicGamesRes.json();
    assert.equal(publicGamesData.ok, true);
    assert.equal('userId' in publicGamesData.profile, false);
    assert.equal(publicGamesData.profile.handle, whiteHandle);
    assert.equal(publicGamesData.profile.career, undefined);
    assert.ok(Array.isArray(publicGamesData.ratingHistory));
    assert.ok(publicGamesData.ratingHistory.length >= 2);
    assert.ok(publicGamesData.games.some((g) => g.tournamentId === tournamentId));
    assert.equal(
      publicGamesData.games.every((g) => !('userId' in g.white) && !('userId' in g.black)),
      true
    );

    // Authenticated handle lookup includes profile.userId so Challenge/Block actions work
    const authedHandleRes = await apiFetch(`/api/users/${encodeURIComponent(whiteHandle)}/games`, {
      headers: { Authorization: `Bearer ${pA.authToken}` },
    });
    assert.equal(authedHandleRes.status, 200);
    const authedHandleData = await authedHandleRes.json();
    assert.equal(authedHandleData.profile.userId, whiteUserId);

    // Active-only leaderboard includes winner and loser by handle without leaking userId
    const lbActive = await apiFetch('/api/leaderboard?activeOnly=1', {
      headers: { Authorization: `Bearer ${pA.authToken}` },
    }).then((r) => r.json());
    assert.equal(lbActive.ok, true);
    assert.equal(lbActive.entries.every((e) => !('userId' in e)), true);
    assert.ok(lbActive.myEntry);
    assert.equal('userId' in lbActive.myEntry, false);
    assert.ok(lbActive.entries.some((e) => e.handle === whiteHandle));
    assert.ok(lbActive.entries.some((e) => e.handle === blackHandle));
    assert.ok(lbActive.entries.every((e) => e.gamesPlayed >= 1));

    // Authorization checks: non-creator cannot cancel or delete; creator can cancel & delete
    const forbidCancel = await apiFetch(`/api/tournaments/${tournamentId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${pB.authToken}` },
    });
    assert.equal(forbidCancel.status, 403);

    const forbidDelete = await apiFetch(`/api/tournaments/${tournamentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${pB.authToken}` },
    });
    assert.equal(forbidDelete.status, 403);

    const okCancel = await apiFetch(`/api/tournaments/${tournamentId}/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${pA.authToken}` },
    });
    assert.equal(okCancel.status, 200);
    const canceledData = await okCancel.json();
    assert.equal(canceledData.tournament.status, 'finished');
    assert.equal(canceledData.tournament.winnerHandle, wPlayer.handle);

    const creatorDeleteFinished = await apiFetch(`/api/tournaments/${tournamentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${pA.authToken}` },
    });
    assert.equal(creatorDeleteFinished.status, 403);

    const adminLogin = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountCode: TEST_ADMIN_CODE }),
    }).then((r) => r.json());
    assert.equal(adminLogin.ok, true);

    const okAdminDelete = await apiFetch(`/api/tournaments/${tournamentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminLogin.authToken}` },
    });
    assert.equal(okAdminDelete.status, 200);

    const afterDelGet = await apiFetch(`/api/tournaments/${tournamentId}`);
    assert.equal(afterDelGet.status, 404);

    // Creator CAN delete their own upcoming tournament before start
    const upRes = await apiFetch('/api/tournaments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pA.authToken}`,
      },
      body: JSON.stringify({
        name: 'Silinecek Hazırlık',
        timeControl: { initialMs: 180_000, incrementMs: 0 },
        durationMinutes: 15,
        startDelayMinutes: 10,
        maxPlayers: 8,
        rated: true,
      }),
    }).then((r) => r.json());
    assert.equal(upRes.ok, true);
    const okCreatorDelete = await apiFetch(`/api/tournaments/${upRes.tournament.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${pA.authToken}` },
    });
    assert.equal(okCreatorDelete.status, 200);
  } finally {
    roomWsA?.close();
    roomWsB?.close();
    hubA.close();
    hubB.close();
  }
});

test('8. Wave 3-4 endpoints: SVG board share, Push VAPID, Chess960/correspondence, Swiss, Clubs CRUD, and Fair Play RBAC', async () => {
  // 0. Root health HEAD
  const rootHead = await apiFetch('/', { method: 'HEAD' });
  assert.equal(rootHead.status, 200);
  assert.equal(await rootHead.text(), '');

  // 1. SVG share card endpoint (GET + HEAD valid & invalid FEN)
  const sharePath =
    '/api/share/board.svg?fen=' +
    encodeURIComponent('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1') +
    '&lastMove=e2e4';
  const svgOk = await apiFetch(sharePath);
  assert.equal(svgOk.status, 200);
  assert.match(svgOk.headers.get('content-type') || '', /image\/svg\+xml/);
  const svgBody = await svgOk.text();
  assert.ok(svgBody.includes('<svg'));

  const svgHeadOk = await apiFetch(sharePath, { method: 'HEAD' });
  assert.equal(svgHeadOk.status, 200);
  assert.match(svgHeadOk.headers.get('content-type') || '', /image\/svg\+xml/);
  assert.equal(
    Number(svgHeadOk.headers.get('content-length')),
    new TextEncoder().encode(svgBody).byteLength
  );
  assert.equal(await svgHeadOk.text(), '');

  const svgBad = await apiFetch('/api/share/board.svg?fen=not-a-valid-fen');
  assert.equal(svgBad.status, 400);

  const svgHeadBad = await apiFetch('/api/share/board.svg?fen=not-a-valid-fen', { method: 'HEAD' });
  assert.equal(svgHeadBad.status, 400);
  assert.equal(await svgHeadBad.text(), '');

  // 2. Push VAPID public key config endpoint
  const vapidRes = await apiFetch('/api/push/vapid-key');
  assert.equal(vapidRes.status, 200);
  const vapidData = await vapidRes.json();
  assert.equal(vapidData.ok, true);
  assert.equal(typeof vapidData.enabled, 'boolean');

  // Register two users for rooms, Swiss, Clubs & Fair Play RBAC checks
  const [u1, u2] = await Promise.all([
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'Wave4Host' }),
    }).then((r) => r.json()),
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'Wave4Guest' }),
    }).then((r) => r.json()),
  ]);
  assert.equal(u1.ok, true);
  assert.equal(u2.ok, true);

  // 3. Chess960 + Correspondence room creation
  const corr960Res = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${u1.authToken}`,
    },
    body: JSON.stringify({
      chess960: true,
      chess960Index: 42,
      daysPerMove: 2,
      isPublic: false,
      hostName: u1.profile.username,
    }),
  });
  assert.equal(corr960Res.status, 200);
  const corr960Data = await corr960Res.json();
  assert.ok(corr960Data.roomCode);
  assert.equal(corr960Data.chess960Index, 42);

  const checkRoom = await apiFetch(`/api/rooms/${corr960Data.roomCode}/check`);
  assert.equal(checkRoom.status, 200);

  // 4. Swiss tournament creation & cleanup
  const swissRes = await apiFetch('/api/tournaments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${u1.authToken}`,
    },
    body: JSON.stringify({
      name: 'E2E İsviçre Kupası',
      timeControl: { initialMs: 180_000, incrementMs: 2_000 },
      durationMinutes: 30,
      startDelayMinutes: 10,
      maxPlayers: 16,
      rated: true,
      format: 'swiss',
      totalRounds: 4,
    }),
  });
  assert.equal(swissRes.status, 200);
  const swissData = await swissRes.json();
  assert.equal(swissData.ok, true);
  assert.equal(swissData.tournament.format, 'swiss');
  assert.equal(swissData.tournament.totalRounds, 4);

  const delSwiss = await apiFetch(`/api/tournaments/${swissData.tournament.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${u1.authToken}` },
  });
  assert.equal(delSwiss.status, 200);

  // 5. Clubs CRUD flow: create -> list -> join -> leave -> delete
  const createClubRes = await apiFetch('/api/clubs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${u1.authToken}`,
    },
    body: JSON.stringify({
      name: 'E2E Test Kulübü',
      tag: 'E2ETK',
      description: 'E2E Test Açıklaması',
      isPrivate: false,
    }),
  });
  assert.equal(createClubRes.status, 200);
  const createdClub = await createClubRes.json();
  assert.equal(createdClub.ok, true);
  const clubId = createdClub.club.id;
  assert.equal(createdClub.club.tag, 'E2ETK');

  const listClubsRes = await apiFetch('/api/clubs');
  assert.equal(listClubsRes.status, 200);
  const listClubsData = await listClubsRes.json();
  assert.ok(listClubsData.clubs.some((c) => c.id === clubId));

  const joinClubRes = await apiFetch('/api/clubs/join', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${u2.authToken}`,
    },
    body: JSON.stringify({ clubId }),
  });
  assert.equal(joinClubRes.status, 200);
  const joinClubData = await joinClubRes.json();
  assert.equal(joinClubData.club.memberCount, 2);

  const leaveClubRes = await apiFetch(`/api/clubs/${clubId}/leave`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${u2.authToken}` },
  });
  assert.equal(leaveClubRes.status, 200);

  const deleteClubRes = await apiFetch(`/api/clubs/${clubId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${u1.authToken}` },
  });
  assert.equal(deleteClubRes.status, 200);

  // 6. Fair Play admin RBAC: regular user -> 403, admin -> 200
  const userFairPlayRes = await apiFetch('/api/admin/fair-play', {
    headers: { Authorization: `Bearer ${u1.authToken}` },
  });
  assert.equal(userFairPlayRes.status, 403);

  const adminLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountCode: TEST_ADMIN_CODE }),
  }).then((r) => r.json());
  assert.equal(adminLogin.ok, true);

  const adminFairPlayRes = await apiFetch('/api/admin/fair-play', {
    headers: { Authorization: `Bearer ${adminLogin.authToken}` },
  });
  assert.equal(adminFairPlayRes.status, 200);
  const adminFairPlayData = await adminFairPlayRes.json();
  assert.equal(adminFairPlayData.ok, true);
  assert.ok(Array.isArray(adminFairPlayData.flags));
});

test('9. Lichess account linking, CloudChess session guard, ELO update, anti-farming caps, and unlink', async () => {
  const regA = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'LiSyncA' }),
  });
  assert.equal(regA.status, 200);
  const uA = await regA.json();

  const regB = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail(), password: crypto.randomUUID(), username: 'LiSyncB' }),
  });
  assert.equal(regB.status, 200);
  const uB = await regB.json();

  // Bad Lichess token -> 400
  const badLinkRes = await apiFetch('/api/lichess/link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uA.authToken}`,
    },
    body: JSON.stringify({ lichessAccessToken: 'tok-invalid' }),
  });
  assert.equal(badLinkRes.status, 400);

  // Valid Lichess link for User A -> 200
  const linkARes = await apiFetch('/api/lichess/link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uA.authToken}`,
    },
    body: JSON.stringify({ lichessAccessToken: 'tok-alice' }),
  });
  assert.equal(linkARes.status, 200);
  const linkAData = await linkARes.json();
  assert.equal(linkAData.ok, true);
  assert.equal(linkAData.profile.lichessId, 'alice_li');
  assert.equal(linkAData.profile.lichessUsername, 'Alice_Li');

  // Duplicate link of same Lichess account by User B -> 409 Conflict
  const dupLinkRes = await apiFetch('/api/lichess/link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uB.authToken}`,
    },
    body: JSON.stringify({ lichessAccessToken: 'tok-alice' }),
  });
  assert.equal(dupLinkRes.status, 409);

  // Prepare mock Lichess games
  const makeMockGame = (id, overrides = {}) => ({
    id,
    rated: true,
    variant: 'standard',
    speed: 'rapid',
    createdAt: Date.now() - 120_000,
    lastMoveAt: Date.now(),
    status: 'mate',
    winner: 'white',
    moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7',
    opening: { eco: 'C20', name: "King's Pawn Game" },
    clock: { initial: 600, increment: 5 },
    players: {
      white: { user: { id: 'alice_li', name: 'Alice_Li' }, rating: 1600 },
      black: { user: { id: 'bob_li', name: 'Bob_Li', title: 'FM' }, rating: 1580 },
    },
    ...overrides,
  });

  mockLichessGames.set('NoSess12', makeMockGame('NoSess12'));
  mockLichessGames.set('AbCd1234', makeMockGame('AbCd1234'));
  mockLichessGames.set('CasGame1', makeMockGame('CasGame1', { rated: false }));
  mockLichessGames.set(
    'AiGame01',
    makeMockGame('AiGame01', {
      players: {
        white: { user: { id: 'alice_li', name: 'Alice_Li' }, rating: 1600 },
        black: { rating: 1500, aiLevel: 4 },
      },
    })
  );
  mockLichessGames.set('Short001', makeMockGame('Short001', { moves: 'e4 e5 Nf3' }));

  // Claim without session registration -> 403
  const noSessClaim = await apiFetch('/api/lichess/claim-game', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uA.authToken}`,
    },
    body: JSON.stringify({ gameId: 'NoSess12' }),
  });
  assert.equal(noSessClaim.status, 403);

  const sync = (path, gameId, token = uA.authToken) => apiFetch('/api/lichess/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ gameId }),
  });
  mockLichessGames.set('Ended001', makeMockGame('Ended001'));
  mockLichessGames.set('Other001', makeMockGame('Other001', {
    players: { white: {user:{id:'other'}}, black: {user:{id:'bob_li'}} },
  }));
  assert.equal((await sync('session','Ended001')).status,403);
  assert.equal((await sync('session','Other001')).status,403);
  assert.equal((await sync('session','BadId')).status,400);
  assert.equal((await sync('session','AbCd1234','expired')).status,401);

  // Register session and claim valid rated game
  const regSessRes = await apiFetch('/api/lichess/session', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uA.authToken}`,
    },
    body: JSON.stringify({ gameId: 'AbCd1234EfGh' }),
  });
  assert.equal(regSessRes.status, 200);
  const regSessData = await regSessRes.json();
  assert.equal(regSessData.gameId, 'AbCd1234');

  const concurrent = await Promise.all([sync('claim-game','AbCd1234'),sync('claim-game','AbCd1234')]);
  assert.ok(concurrent.every(response => response.status === 200));
  const results = await Promise.all(concurrent.map(response => response.json()));
  assert.equal(results.filter(r => r.alreadyClaimed).length, 1);
  assert.ok(results.every(r => r.profile.stats.gamesPlayed === 1));
  const claimData = results.find(r => !r.alreadyClaimed);
  assert.equal(claimData.ok, true);
  assert.equal(claimData.applied, true);
  assert.equal(claimData.ratingBefore, 1500);
  assert.ok(claimData.ratingAfter > 1500);
  assert.ok(claimData.ratingDelta > 0);
  assert.equal(claimData.profile.stats.wins, 1);
  assert.equal(claimData.profile.stats.gamesPlayed, 1);
  assert.equal(claimData.game.source, 'lichess');
  assert.equal(claimData.game.externalGameId, 'AbCd1234');

  // Verify games & ratingHistory on profile endpoint
  const gamesRes = await apiFetch(`/api/users/${uA.profile.userId}/games`, {
    headers: { Authorization: `Bearer ${uA.authToken}` },
  });
  assert.equal(gamesRes.status, 200);
  const gamesData = await gamesRes.json();
  assert.ok(gamesData.games.some((g) => g.source === 'lichess' && g.externalGameId === 'AbCd1234'));
  assert.ok(gamesData.ratingHistory.some((h) => h.source === 'lichess' && h.gameId === 'lichess_AbCd1234'));

  // Verify leaderboard reflects updated rating without exposing userId
  const lbRes = await apiFetch('/api/leaderboard?activeOnly=true');
  assert.equal(lbRes.status, 200);
  const lbData = await lbRes.json();
  assert.equal(lbData.entries.every((e) => !('userId' in e)), true);
  const entryA = lbData.entries.find((e) => e.handle === uA.profile.handle);
  assert.ok(entryA);
  assert.equal(entryA.rating, claimData.ratingAfter);

  // Duplicate claim is idempotent and does not change rating
  const dupClaimRes = await apiFetch('/api/lichess/claim-game', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uA.authToken}`,
    },
    body: JSON.stringify({ gameId: 'AbCd1234' }),
  });
  assert.equal(dupClaimRes.status, 200);
  const dupClaimData = await dupClaimRes.json();
  assert.equal(dupClaimData.alreadyClaimed, true);
  assert.equal(dupClaimData.profile.rating.rating, claimData.ratingAfter);

  // Casual, AI, and short games are skipped without changing rating
  for (const [gid, expectedReason] of [
    ['CasGame1', 'casual'],
    ['AiGame01', 'ai_game'],
    ['Short001', 'too_short'],
  ]) {
    const sRes = await apiFetch('/api/lichess/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${uA.authToken}`,
      },
      body: JSON.stringify({ gameId: gid }),
    });
    assert.equal(sRes.status, 200);

    const cRes = await apiFetch('/api/lichess/claim-game', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${uA.authToken}`,
      },
      body: JSON.stringify({ gameId: gid }),
    });
    assert.equal(cRes.status, 200);
    const cData = await cRes.json();
    assert.equal(cData.ok, true);
    assert.equal(cData.applied, false);
    assert.equal(cData.skippedReason, expectedReason);
    assert.equal(cData.profile.rating.rating, claimData.ratingAfter);
  }

  // Same-opponent daily cap (max 3 rated games per UTC day vs opp_farm)
  for (let i = 1; i <= 4; i++) {
    const gid = `Farm000${i}`;
    mockLichessGames.set(
      gid,
      makeMockGame(gid, {
        players: {
          white: { user: { id: 'alice_li', name: 'Alice_Li' }, rating: 1600 },
          black: { user: { id: 'opp_farm', name: 'Opp_Farm' }, rating: 1550 },
        },
      })
    );
    await apiFetch('/api/lichess/session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${uA.authToken}`,
      },
      body: JSON.stringify({ gameId: gid }),
    });
    const res = await apiFetch('/api/lichess/claim-game', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${uA.authToken}`,
      },
      body: JSON.stringify({ gameId: gid }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    if (i <= 3) {
      assert.equal(body.applied, true);
    } else {
      assert.equal(body.applied, false);
      assert.equal(body.skippedReason, 'opponent_daily_cap');
    }
  }

  // Unlink frees Lichess ID so User B can link it
  const unlinkRes = await apiFetch('/api/lichess/unlink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${uA.authToken}` },
  });
  assert.equal(unlinkRes.status, 200);
  const unlinkData = await unlinkRes.json();
  assert.equal(unlinkData.ok, true);
  assert.equal(unlinkData.profile.lichessId, undefined);

  const linkBRes = await apiFetch('/api/lichess/link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${uB.authToken}`,
    },
    body: JSON.stringify({ lichessAccessToken: 'tok-alice' }),
  });
  assert.equal(linkBRes.status, 200);
  const linkBData = await linkBRes.json();
  assert.equal(linkBData.profile.lichessId, 'alice_li');
  assert.equal((await sync('session', 'AbCd1234', uB.authToken)).status,200);
  assert.equal((await sync('claim-game', 'AbCd1234', uB.authToken)).status,409);
  assert.equal((await sync('session', 'NoSess12', uB.authToken)).status,200);
  const changeLink = async tok => apiFetch('/api/lichess/link', {
    method: 'POST', headers: { 'Content-Type':'application/json', Authorization:'Bearer ' + uB.authToken },
    body: JSON.stringify({lichessAccessToken:tok}),
  });
  assert.equal((await changeLink('tok-bob')).status,200);
  assert.equal((await changeLink('tok-alice')).status,200);
  assert.equal((await sync('claim-game', 'NoSess12', uB.authToken)).status,403);

});






test('Password login preserves identity, rejects wrong password and does not expose legacy codes', async () => {
  const login = password => apiFetch('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'kaleustasi@example.invalid', password }),
  });
  assert.equal((await login('IncorrectPassword')).status, 401);
  const response = await login('OnlyInTests_123');
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.profile.username, 'Ahmet1234');
  assert.equal(data.loginMethod, 'password');
  assert.equal(data.accountCode, undefined);
  const me = await apiFetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + data.authToken } });
  assert.equal((await me.json()).accountCode, undefined);
});

test('Email registration verifies mail, hides recovery codes, and allows play before verify', async () => {
  const email = testEmail('verify');
  const password = crypto.randomUUID();
  const register = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.20', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, username: 'VerifyMe' }),
  });
  assert.equal(register.status, 200);
  const created = await register.json();
  assert.ok(created.authToken);
  assert.equal(created.recoveryCode, undefined);
  assert.equal(created.email, email);
  assert.equal(created.emailVerified, false);
  const mail = await latestDevMail('verify', email);
  assert.match(mail.token, /^[a-f0-9]{64}$/);
  const forgotUnverified = await apiFetch('/api/auth/forgot', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.20', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  assert.equal(forgotUnverified.status, 200);
  assert.equal((await latestDevMail('reset', email)), undefined);
  const verified = await apiFetch('/api/auth/email/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: mail.token }),
  });
  assert.equal(verified.status, 200);
  const me = await apiFetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + created.authToken } });
  const meData = await me.json();
  assert.equal(meData.emailVerified, true);
  assert.equal(meData.needsEmail, false);
});

test('Password reset mail is generic, single-use, and revokes sessions', async () => {
  const email = testEmail('reset');
  const password = crypto.randomUUID();
  const register = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.24', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, username: 'ResetMe' }),
  });
  const created = await register.json();
  const verifyMail = await latestDevMail('verify', email);
  assert.equal((await apiFetch('/api/auth/email/verify', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: verifyMail.token }),
  })).status, 200);
  const unknown = await apiFetch('/api/auth/forgot', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.24', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: testEmail('missing') }),
  });
  assert.equal(unknown.status, 200);
  assert.equal((await unknown.json()).ok, true);
  const forgot = await apiFetch('/api/auth/forgot', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.24', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  assert.equal(forgot.status, 200);
  const resetMail = await latestDevMail('reset', email);
  assert.match(resetMail.token, /^[a-f0-9]{64}$/);
  const nextPassword = crypto.randomUUID();
  const reset = await apiFetch('/api/auth/reset', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.24', 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: resetMail.token, password: nextPassword }),
  });
  assert.equal(reset.status, 200);
  assert.equal((await apiFetch('/api/auth/reset', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.24', 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: resetMail.token, password: crypto.randomUUID() }),
  })).status, 401);
  assert.equal((await apiFetch('/api/auth/me', { headers: { Authorization: 'Bearer ' + created.authToken } })).status, 401);
  const login = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.25', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: nextPassword }),
  });
  assert.equal(login.status, 200);
  assert.equal((await login.json()).profile.userId, created.profile.userId);
});

test('Legacy username accounts can still sign in and then attach email', async () => {
  const loginName = 'L' + crypto.randomUUID().slice(0, 8);
  const password = crypto.randomUUID();
  const register = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.26', 'Content-Type': 'application/json' },
    body: JSON.stringify({ loginName, password, username: 'LegacyUser' }),
  });
  assert.equal(register.status, 200);
  const created = await register.json();
  assert.equal(created.needsEmail, true);
  const login = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.26', 'Content-Type': 'application/json' },
    body: JSON.stringify({ loginName, password }),
  });
  assert.equal(login.status, 200);
  const email = testEmail('legacy');
  const attached = await apiFetch('/api/auth/email', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + created.authToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  assert.equal(attached.status, 200);
  const mail = await latestDevMail('verify', email);
  assert.equal((await apiFetch('/api/auth/email/verify', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: mail.token }),
  })).status, 200);
  const emailLogin = await apiFetch('/api/auth/login', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '192.0.2.26', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(emailLogin.status, 200);
  assert.equal((await emailLogin.json()).profile.userId, created.profile.userId);
});

test('13. Registered password accounts: friendship, live rated room match, accuracy update, and Swiss tournament pairing', async () => {
  const register = async (prefix, ip) => {
    const loginName = prefix + crypto.randomUUID().slice(0, 6);
    const password = crypto.randomUUID();
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${loginName.toLowerCase()}@example.invalid`, password, username: loginName }),
    });
    assert.equal(res.status, 200);
    return res.json();
  };

  const alice = await register('AliceE', '192.0.2.31');
  const bob = await register('BobE', '192.0.2.32');
  const aliceAuth = {
    Authorization: `Bearer ${alice.authToken}`,
    'CF-Connecting-IP': '192.0.2.31',
  };
  const bobAuth = {
    Authorization: `Bearer ${bob.authToken}`,
    'CF-Connecting-IP': '192.0.2.32',
  };

  // Initial /api/auth/me check
  const aliceMe0 = await apiFetch('/api/auth/me', { headers: aliceAuth }).then((r) => r.json());
  const bobMe0 = await apiFetch('/api/auth/me', { headers: bobAuth }).then((r) => r.json());
  assert.equal(aliceMe0.profile.rating.rating, 1500);
  assert.equal(bobMe0.profile.rating.rating, 1500);

  // Friendship flow: Alice -> Bob, Bob accepts
  const reqFriend = await apiFetch('/api/friends/request', {
    method: 'POST',
    headers: { ...aliceAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ target: bob.profile.handle }),
  });
  assert.equal(reqFriend.status, 200);
  const respFriend = await apiFetch('/api/friends/respond', {
    method: 'POST',
    headers: { ...bobAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fromUserId: alice.profile.userId, accept: true }),
  });
  assert.equal(respFriend.status, 200);
  const aliceFriends = await apiFetch('/api/friends', { headers: aliceAuth }).then((r) => r.json());
  assert.ok(aliceFriends.friends.some((f) => f.userId === bob.profile.userId));

  // Create live rated room
  const createRoom = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: { ...aliceAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      colorPref: 'w',
      timeControl: { initialMs: 300_000, incrementMs: 3_000 },
      rated: true,
      isPublic: false,
    }),
  });
  assert.equal(createRoom.status, 200);
  const { roomCode } = await createRoom.json();

  const [tickA, tickB] = await Promise.all([
    apiFetch('/api/auth/ws-ticket', { method: 'POST', headers: aliceAuth }).then((r) => r.json()),
    apiFetch('/api/auth/ws-ticket', { method: 'POST', headers: bobAuth }).then((r) => r.json()),
  ]);
  const wsA = await connectWs(`/ws/${roomCode}`);
  const wsB = await connectWs(`/ws/${roomCode}`);
  try {
    wsA.ws.send(JSON.stringify({ type: 'auth', ticket: tickA.ticket, spectate: false }));
    // The first authenticated socket gets the preferred color. Establish the
    // seats before verifying the winner's rating and accuracy by account.
    const welA = await wsA.waitFor((m) => m.type === 'welcome');
    assert.equal(welA.role, 'w');
    wsB.ws.send(JSON.stringify({ type: 'auth', ticket: tickB.ticket, spectate: false }));
    const welB = await wsB.waitFor((m) => m.type === 'welcome');
    assert.equal(welB.role, 'b');
    await Promise.all([
      welA.state.status === 'playing'
        ? Promise.resolve()
        : wsA.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
      welB.state.status === 'playing'
        ? Promise.resolve()
        : wsB.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
    ]);

    const whiteWs = welA.role === 'w' ? wsA : wsB;
    const blackWs = welA.role === 'b' ? wsA : wsB;
    const moves = [
      [whiteWs, 'e2', 'e4'],
      [blackWs, 'e7', 'e5'],
      [whiteWs, 'f1', 'c4'],
      [blackWs, 'b8', 'c6'],
      [whiteWs, 'd1', 'h5'],
      [blackWs, 'g8', 'f6'],
    ];
    for (let i = 0; i < moves.length; i++) {
      const [mover, from, to] = moves[i];
      const other = mover === whiteWs ? blackWs : whiteWs;
      mover.ws.send(JSON.stringify({ type: 'move', from, to }));
      await other.waitFor((m) => m.type === 'state' && m.state.ply === i + 1);
    }
    whiteWs.ws.send(JSON.stringify({ type: 'move', from: 'h5', to: 'f7' }));
    const finished = await blackWs.waitFor(
      (m) => m.type === 'state' && m.state.status === 'finished'
    );
    assert.equal(finished.state.result, '1-0');
    assert.equal(finished.state.termination, 'checkmate');
  } finally {
    wsA.ws.close();
    wsB.ws.close();
  }

  // Verify ratings, wins/losses, and game history updated
  let aliceProfileData = null;
  for (let i = 0; i < 15; i++) {
    const res = await apiFetch(`/api/users/${encodeURIComponent(alice.profile.userId)}/games`, {
      headers: aliceAuth,
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    if (body.games?.length >= 1) {
      aliceProfileData = body;
      break;
    }
    await sleep(100);
  }
  assert.ok(aliceProfileData?.games?.length >= 1, 'Expected finished game in Alice history');
  const bobMe1 = await apiFetch('/api/auth/me', { headers: bobAuth }).then((r) => r.json());
  const aliceMe1 = await apiFetch('/api/auth/me', { headers: aliceAuth }).then((r) => r.json());
  assert.ok(aliceMe1.profile.rating.rating > 1500, 'Expected Alice rating > 1500');
  assert.ok(bobMe1.profile.rating.rating < 1500, 'Expected Bob rating < 1500');
  assert.ok(aliceMe1.profile.stats.wins >= 1);
  assert.ok(bobMe1.profile.stats.losses >= 1);

  // Post-game accuracy update
  const gameId = aliceProfileData.games[0].id;
  const accRes = await apiFetch(`/api/games/${encodeURIComponent(gameId)}/accuracy`, {
    method: 'POST',
    headers: { ...aliceAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ whiteAccuracy: 98.4, blackAccuracy: 42.1, opening: "C20 King's Pawn Game" }),
  });
  assert.equal(accRes.status, 200);
  const aliceProfileAfterAcc = await apiFetch(`/api/users/${encodeURIComponent(alice.profile.userId)}/games`, {
    headers: aliceAuth,
  }).then((r) => r.json());
  assert.equal(aliceProfileAfterAcc.games.find((g) => g.id === gameId)?.whiteAccuracy, 98.4);

  // Registered Swiss tournament creation, join, start, and pairing verification
  const createSwiss = await apiFetch('/api/tournaments', {
    method: 'POST',
    headers: { ...aliceAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'E2E Swiss Cup',
      format: 'swiss',
      totalRounds: 2,
      maxPlayers: 8,
      durationMinutes: 30,
      startDelayMinutes: 10,
      timeControl: { initialMs: 180_000, incrementMs: 2_000 },
      rated: true,
    }),
  });
  assert.equal(createSwiss.status, 200);
  const swissId = (await createSwiss.json()).tournament.id;
  const joinSwiss = await apiFetch(`/api/tournaments/${swissId}/join`, {
    method: 'POST',
    headers: { ...bobAuth, 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(joinSwiss.status, 200);
  const startSwiss = await apiFetch(`/api/tournaments/${swissId}/start`, {
    method: 'POST',
    headers: aliceAuth,
  });
  assert.equal(startSwiss.status, 200);
  const swissDetail = await apiFetch(`/api/tournaments/${swissId}`).then((r) => r.json());
  assert.equal(swissDetail.tournament.status, 'running');
  assert.equal(swissDetail.tournament.players.length, 2);
  assert.ok(swissDetail.tournament.activeGames.length >= 1);
  assert.ok(swissDetail.tournament.activeGames[0].roomCode);
});


async function registerE2eUser(prefix, ip) {
  const loginName = prefix + crypto.randomUUID().slice(0, 6);
  const password = crypto.randomUUID();
  const res = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': ip, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: `${loginName.toLowerCase()}@example.invalid`, password, username: loginName }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  return {
    ...data,
    auth: {
      Authorization: `Bearer ${data.authToken}`,
      'CF-Connecting-IP': ip,
    },
  };
}

async function openRoomSocket(roomCode, userAuth, spectate = false) {
  const tickRes = await apiFetch('/api/auth/ws-ticket', { method: 'POST', headers: userAuth });
  assert.equal(tickRes.status, 200);
  const { ticket } = await tickRes.json();
  const conn = await connectWs(`/ws/${roomCode}`);
  conn.ws.send(JSON.stringify({ type: 'auth', ticket, spectate }));
  const welcome = await conn.waitFor((m) => m.type === 'welcome');
  return { conn, welcome };
}

async function openHubSocket(userAuth) {
  const tickRes = await apiFetch('/api/auth/ws-ticket', { method: 'POST', headers: userAuth });
  assert.equal(tickRes.status, 200);
  const { ticket } = await tickRes.json();
  const conn = await connectWs('/ws/hub');
  conn.ws.send(JSON.stringify({ type: 'auth', ticket }));
  await conn.waitFor((m) => m.type === 'hub_snapshot');
  return conn;
}

test('14. Arena tournament Berserk halves clock, removes increment, blocks after first move, and awards +1 bonus', async () => {
  const p1 = await registerE2eUser('BrkA', '192.0.2.41');
  const p2 = await registerE2eUser('BrkB', '192.0.2.42');
  const hub1 = await openHubSocket(p1.auth);
  const hub2 = await openHubSocket(p2.auth);

  try {
    const createRes = await apiFetch('/api/tournaments', {
      method: 'POST',
      headers: { ...p1.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Berserk Test Arena',
        format: 'arena',
        allowBerserk: true,
        maxPlayers: 8,
        durationMinutes: 20,
        startDelayMinutes: 5,
        timeControl: { initialMs: 180_000, incrementMs: 3_000 },
        rated: false,
      }),
    });
    assert.equal(createRes.status, 200);
    const tid = (await createRes.json()).tournament.id;

    const join2 = await apiFetch(`/api/tournaments/${tid}/join`, {
      method: 'POST',
      headers: { ...p2.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(join2.status, 200);

    const startRes = await apiFetch(`/api/tournaments/${tid}/start`, {
      method: 'POST',
      headers: p1.auth,
    });
    assert.equal(startRes.status, 200);

    const detail0 = await apiFetch(`/api/tournaments/${tid}`).then((r) => r.json());
    assert.equal(detail0.tournament.status, 'running');
    assert.ok(detail0.tournament.activeGames.length >= 1);
    const roomCode = detail0.tournament.activeGames[0].roomCode;

    const s1 = await openRoomSocket(roomCode, p1.auth);
    const s2 = await openRoomSocket(roomCode, p2.auth);
    try {
      const white = s1.welcome.role === 'w' ? s1 : s2;
      const black = s1.welcome.role === 'b' ? s1 : s2;
      await Promise.all([
        s1.welcome.state.status === 'playing'
          ? Promise.resolve()
          : s1.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
        s2.welcome.state.status === 'playing'
          ? Promise.resolve()
          : s2.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
      ]);

      // White activates Berserk before move 1
      white.conn.ws.send(JSON.stringify({ type: 'berserk' }));
      const afterBerserk = await white.conn.waitFor(
        (m) => m.type === 'state' && m.state.berserk?.w === true
      );
      assert.equal(afterBerserk.state.clocks.w, 90_000);
      assert.equal(afterBerserk.state.clocks.b, 180_000);

      // Play Scholar's mate: 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#
      const moves = [
        [white, 'e2', 'e4'],
        [black, 'e7', 'e5'],
        [white, 'f1', 'c4'],
        [black, 'b8', 'c6'],
        [white, 'd1', 'h5'],
        [black, 'g8', 'f6'],
      ];
      for (let i = 0; i < moves.length; i++) {
        const [mover, from, to] = moves[i];
        const other = mover === white ? black : white;
        mover.conn.ws.send(JSON.stringify({ type: 'move', from, to }));
        const st = await other.conn.waitFor((m) => m.type === 'state' && m.state.ply === i + 1);
        if (i === 1) {
          // After Black plays 1... e5, Black tries to Berserk -> must be rejected
          black.conn.ws.send(JSON.stringify({ type: 'berserk' }));
          const err = await black.conn.waitFor((m) => m.type === 'error');
          assert.ok(err.message);
          assert.ok(!st.state.berserk?.b);
        }
      }
      white.conn.ws.send(JSON.stringify({ type: 'move', from: 'h5', to: 'f7' }));
      const finished = await black.conn.waitFor(
        (m) => m.type === 'state' && m.state.status === 'finished'
      );
      assert.equal(finished.state.result, '1-0');
      assert.equal(finished.state.termination, 'checkmate');
    } finally {
      s1.conn.close();
      s2.conn.close();
    }

    let standing = null;
    for (let i = 0; i < 20; i++) {
      const det = await apiFetch(`/api/tournaments/${tid}`).then((r) => r.json());
      const winner = det.tournament.players.find((p) => p.wins >= 1);
      if (winner) {
        standing = winner;
        break;
      }
      await sleep(100);
    }
    assert.ok(standing, 'Expected tournament winner score update');
    assert.equal(standing.score, 3, 'Expected 2 base + 1 Berserk bonus = 3');
    assert.equal(standing.berserks, 1);
  } finally {
    hub1.close();
    hub2.close();
  }
});

test('15. Club Team Battle enforces membership (403), pairs cross-club, and computes teamStandings', async () => {
  const c1 = await registerE2eUser('TbA', '192.0.2.51');
  const c2 = await registerE2eUser('TbB', '192.0.2.52');
  const outsider = await registerE2eUser('TbOut', '192.0.2.53');
  const hub1 = await openHubSocket(c1.auth);
  const hub2 = await openHubSocket(c2.auth);

  try {
    const clubARes = await apiFetch('/api/clubs', {
      method: 'POST',
      headers: { ...c1.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Alpha Club E2E', tag: 'ALP', isPublic: true }),
    });
    assert.equal(clubARes.status, 200);
    const clubA = (await clubARes.json()).club.id;

    const clubBRes = await apiFetch('/api/clubs', {
      method: 'POST',
      headers: { ...c2.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Beta Club E2E', tag: 'BET', isPublic: true }),
    });
    assert.equal(clubBRes.status, 200);
    const clubB = (await clubBRes.json()).club.id;

    const createTb = await apiFetch('/api/tournaments', {
      method: 'POST',
      headers: { ...c1.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alpha vs Beta Battle',
        format: 'team_battle',
        teamClubIds: [clubA, clubB],
        teamLeadersCount: 2,
        clubId: clubA,
        maxPlayers: 16,
        durationMinutes: 20,
        startDelayMinutes: 5,
        timeControl: { initialMs: 180_000, incrementMs: 0 },
        rated: false,
      }),
    });
    assert.equal(createTb.status, 200);
    const tbId = (await createTb.json()).tournament.id;

    // Non-member cannot join
    const badJoin = await apiFetch(`/api/tournaments/${tbId}/join`, {
      method: 'POST',
      headers: { ...outsider.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ clubId: clubA }),
    });
    assert.equal(badJoin.status, 403);

    // c2 joins representing clubB
    const goodJoin = await apiFetch(`/api/tournaments/${tbId}/join`, {
      method: 'POST',
      headers: { ...c2.auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ clubId: clubB }),
    });
    assert.equal(goodJoin.status, 200);

    const startTb = await apiFetch(`/api/tournaments/${tbId}/start`, {
      method: 'POST',
      headers: c1.auth,
    });
    assert.equal(startTb.status, 200);

    const tbDetail0 = await apiFetch(`/api/tournaments/${tbId}`).then((r) => r.json());
    assert.equal(tbDetail0.tournament.status, 'running');
    assert.equal(tbDetail0.tournament.activeGames.length, 1);
    assert.equal(tbDetail0.tournament.teamStandings.length, 2);

    const roomCode = tbDetail0.tournament.activeGames[0].roomCode;
    const s1 = await openRoomSocket(roomCode, c1.auth);
    const s2 = await openRoomSocket(roomCode, c2.auth);
    try {
      const white = s1.welcome.role === 'w' ? s1 : s2;
      const black = s1.welcome.role === 'b' ? s1 : s2;
      await Promise.all([
        s1.welcome.state.status === 'playing'
          ? Promise.resolve()
          : s1.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
        s2.welcome.state.status === 'playing'
          ? Promise.resolve()
          : s2.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
      ]);
      // 1. f3 e5 2. g4 Qh4#
      white.conn.ws.send(JSON.stringify({ type: 'move', from: 'f2', to: 'f3' }));
      await black.conn.waitFor((m) => m.type === 'state' && m.state.ply === 1);
      black.conn.ws.send(JSON.stringify({ type: 'move', from: 'e7', to: 'e5' }));
      await white.conn.waitFor((m) => m.type === 'state' && m.state.ply === 2);
      white.conn.ws.send(JSON.stringify({ type: 'move', from: 'g2', to: 'g4' }));
      await black.conn.waitFor((m) => m.type === 'state' && m.state.ply === 3);
      black.conn.ws.send(JSON.stringify({ type: 'move', from: 'd8', to: 'h4' }));
      await white.conn.waitFor((m) => m.type === 'state' && m.state.status === 'finished');
    } finally {
      s1.conn.close();
      s2.conn.close();
    }

    let tbStandings = null;
    for (let i = 0; i < 20; i++) {
      const det = await apiFetch(`/api/tournaments/${tbId}`).then((r) => r.json());
      if (det.tournament.teamStandings?.some((s) => s.score > 0)) {
        tbStandings = det.tournament.teamStandings;
        break;
      }
      await sleep(100);
    }
    assert.ok(tbStandings, 'Expected teamStandings with updated club score');
    assert.equal(tbStandings[0].score, 2);
    assert.equal(tbStandings[0].leaders.length, 1);
  } finally {
    hub1.close();
    hub2.close();
  }
});

test('16. Simul spawns clock-odds rooms, tracks live score updates, and finishes when all boards complete', async () => {
  const host = await registerE2eUser('SimH', '192.0.2.61');
  const ch1 = await registerE2eUser('SimC1', '192.0.2.62');
  const ch2 = await registerE2eUser('SimC2', '192.0.2.63');

  const createRes = await apiFetch('/api/simuls', {
    method: 'POST',
    headers: { ...host.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'E2E Exhibition',
      timeControl: { initialMs: 180_000, incrementMs: 0 },
      hostExtraMinutes: 5,
      hostColor: 'w',
      maxBoards: 4,
    }),
  });
  assert.equal(createRes.status, 200);
  const simulId = (await createRes.json()).simul.id;

  assert.equal(
    (await apiFetch(`/api/simuls/${simulId}/join`, { method: 'POST', headers: ch1.auth })).status,
    200
  );
  assert.equal(
    (await apiFetch(`/api/simuls/${simulId}/join`, { method: 'POST', headers: ch2.auth })).status,
    200
  );

  const startRes = await apiFetch(`/api/simuls/${simulId}/start`, {
    method: 'POST',
    headers: host.auth,
  });
  assert.equal(startRes.status, 200);
  const started = (await startRes.json()).simul;
  assert.equal(started.status, 'running');
  assert.equal(started.boards.length, 2);

  // Verify each board gives host extra time (3+5 = 8m = 480_000ms) vs challenger (3m = 180_000ms)
  for (const board of started.boards) {
    assert.ok(board.roomCode);
    const challenger = board.challengerUserId === ch1.profile.userId ? ch1 : ch2;
    let sh = await openRoomSocket(board.roomCode, host.auth);
    const sc = await openRoomSocket(board.roomCode, challenger.auth);
    try {
      assert.equal(sh.welcome.state.simulId, simulId);
      assert.deepEqual(sh.welcome.state.clockOdds, { w: 480_000, b: 180_000 });
      await Promise.all([
        sh.welcome.state.status === 'playing'
          ? Promise.resolve()
          : sh.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
        sc.welcome.state.status === 'playing'
          ? Promise.resolve()
          : sc.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing'),
      ]);
      // Play 1. e4 e5 then challenger resigns so host scores 2-0
      sh.conn.ws.send(JSON.stringify({ type: 'move', from: 'e2', to: 'e4' }));
      await sc.conn.waitFor((m) => m.type === 'state' && m.state.ply === 1);
      sc.conn.ws.send(JSON.stringify({ type: 'move', from: 'e7', to: 'e5' }));
      await sh.conn.waitFor((m) => m.type === 'state' && m.state.ply === 2);
      if (board === started.boards[0]) {
        // Switching boards closes the current host socket. Only the chess clock should run.
        sh.conn.close();
        const away = await sc.conn.waitFor(
          (m) => m.type === 'state' && m.state.ply === 2 && !m.state.players.w.connected
        );
        assert.equal(away.state.disconnectedAt.w, undefined);
        assert.equal(away.state.clockRunning, true);
        const detail = await apiFetch(`/api/simuls/${simulId}`, { headers: host.auth }).then(r => r.json());
        assert.equal(detail.simul.boards[0].live.turn, 'w');
        assert.equal(detail.simul.boards[0].live.clockRunning, true);
        assert.ok(detail.simul.boards[0].live.clocks.w > 0);
        assert.equal(detail.simul.boards[1].live.status, 'waiting');
        const guest = await apiFetch(`/api/simuls/${simulId}`).then(r => r.json());
        assert.equal(guest.simul.boards[0].live?.turn, 'w');
        assert.ok(guest.simul.boards[0].live?.clocks.w > 0);
        const second = await openRoomSocket(started.boards[1].roomCode, host.auth);
        try {
          sh = await openRoomSocket(board.roomCode, host.auth);
          assert.equal(sh.welcome.role, 'w');
          assert.equal(sh.welcome.state.status, 'playing');
          assert.equal(sh.welcome.state.ply, 2);
        } finally {
          second.conn.close();
        }
      }
      sc.conn.ws.send(JSON.stringify({ type: 'resign' }));
      await sh.conn.waitFor((m) => m.type === 'state' && m.state.status === 'finished');
    } finally {
      sh.conn.close();
      sc.conn.close();
    }
  }

  let finishedSimul = null;
  for (let i = 0; i < 20; i++) {
    const det = await apiFetch(`/api/simuls/${simulId}`).then((r) => r.json());
    if (det.simul.status === 'finished') {
      finishedSimul = det.simul;
      break;
    }
    await sleep(100);
  }
  assert.ok(finishedSimul, 'Expected simul to transition to finished');
  assert.equal(finishedSimul.hostScore, 2);
  assert.equal(finishedSimul.challengerScore, 0);
});

test('17. Custom Time Odds enforces unrated, exposes clockOdds in state & /api/rooms/open, and swaps on rematch', async () => {
  const u1 = await registerE2eUser('OddA', '192.0.2.71');
  const u2 = await registerE2eUser('OddB', '192.0.2.72');

  const createRes = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: { ...u1.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      colorPref: 'w',
      timeControl: { initialMs: 180_000, incrementMs: 0 },
      whiteInitialMs: 60_000,
      blackInitialMs: 300_000,
      rated: true, // must be forced unrated
      isPublic: true,
    }),
  });
  assert.equal(createRes.status, 200);
  const { roomCode } = await createRes.json();

  // Verify /api/rooms/open includes clockOdds
  const openRes = await apiFetch('/api/rooms/open').then((r) => r.json());
  const listing = openRes.rooms.find((r) => r.roomCode === roomCode);
  assert.ok(listing, 'Expected public room in /api/rooms/open');
  assert.deepEqual(listing.clockOdds, { w: 60_000, b: 300_000 });

  const s1 = await openRoomSocket(roomCode, u1.auth);
  const s2 = await openRoomSocket(roomCode, u2.auth);
  try {
    assert.deepEqual(s1.welcome.state.clockOdds, { w: 60_000, b: 300_000 });
    const started = await s1.conn.waitFor(
      (m) => m.type === 'state' && m.state.status === 'playing'
    );
    assert.equal(started.state.clocks.w, 60_000);
    assert.equal(started.state.clocks.b, 300_000);
    assert.equal(started.state.rated, false);

    // Resign and accept rematch -> clockOdds must swap (rematch broadcasts welcome with new role & state)
    s1.conn.ws.send(JSON.stringify({ type: 'resign' }));
    await s2.conn.waitFor((m) => m.type === 'state' && m.state.status === 'finished');
    s1.conn.ws.send(JSON.stringify({ type: 'rematch' }));
    s2.conn.ws.send(JSON.stringify({ type: 'rematch' }));
    const rematchMsg = await s1.conn.waitFor(
      (m) => m.type === 'welcome' && m.state.status === 'playing' && m.state.ply === 0 && m.state.clockOdds?.w === 300_000
    );
    assert.deepEqual(rematchMsg.state.clockOdds, { w: 300_000, b: 60_000 });
    assert.equal(rematchMsg.state.clocks.w, 300_000);
    assert.equal(rematchMsg.state.clocks.b, 60_000);
  } finally {
    s1.conn.close();
    s2.conn.close();
  }
});

test('18. Correspondence rooms reject give_time without clamping multi-day clocks to 2 hours', async () => {
  const u1 = await registerE2eUser('CorrGtA', '192.0.2.81');
  const u2 = await registerE2eUser('CorrGtB', '192.0.2.82');
  const createRes = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: { ...u1.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      colorPref: 'w',
      daysPerMove: 1,
      isPublic: false,
    }),
  });
  assert.equal(createRes.status, 200);
  const { roomCode } = await createRes.json();

  const s1 = await openRoomSocket(roomCode, u1.auth);
  const s2 = await openRoomSocket(roomCode, u2.auth);
  try {
    const started = await s1.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing');
    assert.ok(started.state.clocks.b >= 80_000_000, 'Black should start with ~1 day clock');
    s1.conn.ws.send(JSON.stringify({ type: 'give_time', seconds: 15 }));
    const errMsg = await s1.conn.waitFor((m) => m.type === 'error');
    assert.match(errMsg.message, /Yazışmalı/i);
    // Verify clock was NOT clamped down to 7_200_000 (2h)
    s1.conn.ws.send(JSON.stringify({ type: 'move', from: 'e2', to: 'e4' }));
    const afterMove = await s1.conn.waitFor((m) => m.type === 'state' && m.state.ply === 1);
    assert.ok(afterMove.state.clocks.b > 7_200_000, 'Correspondence clock must stay > 2 hours');
  } finally {
    s1.conn.close();
    s2.conn.close();
  }
});

test('19. Club founder management: update/pinnedNotice, rotate-invite, kick, and transfer ownership', async () => {
  const owner = await registerE2eUser('ClubOwn', '192.0.2.91');
  const memberA = await registerE2eUser('ClubMemA', '192.0.2.92');
  const memberB = await registerE2eUser('ClubMemB', '192.0.2.93');

  const created = await apiFetch('/api/clubs', {
    method: 'POST',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test Yönetimi Kulübü', tag: 'TYK', isPrivate: true }),
  });
  assert.equal(created.status, 200);
  const { club } = await created.json();
  const oldCode = club.inviteCode;
  assert.ok(oldCode);

  // Member A joins with invite code
  const joinA = await apiFetch('/api/clubs/join', {
    method: 'POST',
    headers: { ...memberA.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteCode: oldCode }),
  });
  assert.equal(joinA.status, 200);

  // Non-owner cannot PATCH club -> 403
  const forbiddenPatch = await apiFetch(`/api/clubs/${club.id}`, {
    method: 'PATCH',
    headers: { ...memberA.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pinnedNotice: 'Izinsiz duyuru' }),
  });
  assert.equal(forbiddenPatch.status, 403);

  // Owner updates description, pinnedNotice, and privacy
  const patchOk = await apiFetch(`/api/clubs/${club.id}`, {
    method: 'PATCH',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      description: 'Yeni aciklama',
      pinnedNotice: 'Pazar 20:00 mac var!',
      isPrivate: true,
    }),
  });
  assert.equal(patchOk.status, 200);
  const patched = await patchOk.json();
  assert.equal(patched.club.description, 'Yeni aciklama');
  assert.equal(patched.club.pinnedNotice, 'Pazar 20:00 mac var!');

  // Rotate invite code: old code fails, new code works for memberB
  const rotRes = await apiFetch(`/api/clubs/${club.id}/rotate-invite`, {
    method: 'POST',
    headers: owner.auth,
  });
  assert.equal(rotRes.status, 200);
  const rotated = await rotRes.json();
  assert.notEqual(rotated.club.inviteCode, oldCode);

  const oldJoinFail = await apiFetch('/api/clubs/join', {
    method: 'POST',
    headers: { ...memberB.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteCode: oldCode }),
  });
  assert.equal(oldJoinFail.status, 404);

  const newJoinOk = await apiFetch('/api/clubs/join', {
    method: 'POST',
    headers: { ...memberB.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteCode: rotated.club.inviteCode }),
  });
  assert.equal(newJoinOk.status, 200);

  // Kick memberB
  const kickRes = await apiFetch(`/api/clubs/${club.id}/kick`, {
    method: 'POST',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetUserId: memberB.profile.userId }),
  });
  assert.equal(kickRes.status, 200);
  const afterKick = await kickRes.json();
  assert.equal(afterKick.club.members.some((m) => m.userId === memberB.profile.userId), false);

  // Transfer ownership to memberA
  const transferRes = await apiFetch(`/api/clubs/${club.id}/transfer`, {
    method: 'POST',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetUserId: memberA.profile.userId }),
  });
  assert.equal(transferRes.status, 200);
  const afterTransfer = await transferRes.json();
  assert.equal(afterTransfer.club.ownerUserId, memberA.profile.userId);

  // Previous owner can no longer rotate invite
  const oldOwnerDenied = await apiFetch(`/api/clubs/${club.id}/rotate-invite`, {
    method: 'POST',
    headers: owner.auth,
  });
  assert.equal(oldOwnerDenied.status, 403);
});

test('20. Leaderboard supports server search (q), pagination (offset/limit/hasMore), and onlineOnly', async () => {
  const uniquePrefix = 'LbQ' + crypto.randomUUID().slice(0, 5);
  const u1 = await registerE2eUser(uniquePrefix + 'One', '192.0.2.94');
  const u2 = await registerE2eUser(uniquePrefix + 'Two', '192.0.2.95');

  const searchRes = await apiFetch(
    `/api/leaderboard?q=${encodeURIComponent(uniquePrefix)}&limit=1&offset=0`
  ).then((r) => r.json());
  assert.equal(searchRes.ok, true);
  assert.equal(searchRes.total, 2);
  assert.equal(searchRes.entries.length, 1);
  assert.equal(searchRes.hasMore, true);

  const page2 = await apiFetch(
    `/api/leaderboard?q=${encodeURIComponent(uniquePrefix)}&limit=1&offset=1`
  ).then((r) => r.json());
  assert.equal(page2.ok, true);
  assert.equal(page2.entries.length, 1);
  assert.equal(page2.hasMore, false);
  assert.notEqual(page2.entries[0].handle, searchRes.entries[0].handle);

  // Connect u1 to /ws/hub and verify onlineOnly=1 filters strictly to u1
  const hub1 = await connectWs('/ws/hub');
  try {
    hub1.ws.send(JSON.stringify({ type: 'auth', authToken: u1.authToken }));
    await hub1.waitFor((m) => m.type === 'hub_snapshot');

    const onlineRes = await apiFetch(
      `/api/leaderboard?q=${encodeURIComponent(uniquePrefix)}&onlineOnly=1`
    ).then((r) => r.json());
    assert.equal(onlineRes.ok, true);
    assert.equal(onlineRes.entries.length, 1);
    assert.equal(onlineRes.entries[0].handle, u1.profile.handle);
    assert.equal(onlineRes.entries[0].online, true);
    assert.equal(onlineRes.entries.some((e) => e.handle === u2.profile.handle), false);
  } finally {
    hub1.close();
  }
});

test('21. Cancelling a running simul aborts active ChessRoom boards cleanly', async () => {
  const host = await registerE2eUser('SimHostC', '192.0.2.96');
  const chal = await registerE2eUser('SimChalC', '192.0.2.97');

  const createRes = await apiFetch('/api/simuls', {
    method: 'POST',
    headers: { ...host.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Iptal Testi Simultane',
      timeControl: { initialMs: 300_000, incrementMs: 3_000 },
      hostExtraMinutes: 5,
      hostColor: 'w',
      maxBoards: 4,
    }),
  });
  assert.equal(createRes.status, 200);
  const { simul } = await createRes.json();

  const joinRes = await apiFetch(`/api/simuls/${simul.id}/join`, {
    method: 'POST',
    headers: chal.auth,
  });
  assert.equal(joinRes.status, 200);

  const startRes = await apiFetch(`/api/simuls/${simul.id}/start`, {
    method: 'POST',
    headers: host.auth,
  });
  assert.equal(startRes.status, 200);
  const started = await startRes.json();
  const roomCode = started.simul.boards[0].roomCode;
  assert.ok(roomCode);

  const sHost = await openRoomSocket(roomCode, host.auth);
  const sChal = await openRoomSocket(roomCode, chal.auth);
  try {
    await sHost.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing');
    const cancelRes = await apiFetch(`/api/simuls/${simul.id}/cancel`, {
      method: 'POST',
      headers: host.auth,
    });
    assert.equal(cancelRes.status, 200);
    const cancelled = await cancelRes.json();
    assert.equal(cancelled.simul.status, 'cancelled');
    assert.equal(cancelled.simul.boards[0].status, 'finished');
    assert.equal(cancelled.simul.boards[0].result, '*');

    const abortedState = await sChal.conn.waitFor(
      (m) => m.type === 'state' && m.state.status === 'finished' && m.state.termination === 'aborted'
    );
    assert.equal(abortedState.state.result, '*');
  } finally {
    sHost.conn.close();
    sChal.conn.close();
  }
});

test('22. Spectator chat is isolated from active players while playing, visible post-game, and rated games reject takebacks', async () => {
  const pW = await registerE2eUser('SpecIsoW', '192.0.2.101');
  const pB = await registerE2eUser('SpecIsoB', '192.0.2.102');
  const spec1 = await registerE2eUser('SpecIso1', '192.0.2.103');
  const spec2 = await registerE2eUser('SpecIso2', '192.0.2.104');

  const createRes = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: { ...pW.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      initialMs: 180_000,
      incrementMs: 2_000,
      colorPref: 'w',
      isPublic: false,
      rated: true,
    }),
  });
  assert.equal(createRes.status, 200);
  const { roomCode } = await createRes.json();

  const wSock = await openRoomSocket(roomCode, pW.auth, false);
  const bSock = await openRoomSocket(roomCode, pB.auth, false);
  const s1 = await openRoomSocket(roomCode, spec1.auth, true);
  const s2 = await openRoomSocket(roomCode, spec2.auth, true);
  try {
    const startState =
      bSock.welcome.state.status === 'playing'
        ? bSock.welcome.state
        : (await bSock.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing')).state;
    assert.equal(startState.rated, true);

    // Play 2 moves
    wSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'e2', to: 'e4' }));
    await bSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 1);
    bSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'e7', to: 'e5' }));
    await wSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 2);

    // Spectator sends a chat message -> other spectator sees it with channel='spectators'
    const secretText = 'Izleyici ozel yorumu Nf3 oyna';
    s1.conn.ws.send(JSON.stringify({ type: 'chat', text: secretText }));
    const specChatEvt = await s2.conn.waitFor(
      (m) => m.type === 'chat' && m.message?.text === secretText
    );
    assert.equal(specChatEvt.message.channel, 'spectators');

    // Trigger a state broadcast via a move and confirm active players do NOT see spectator chat
    wSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'g1', to: 'f3' }));
    const ply3ForB = await bSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 3);
    assert.equal(
      ply3ForB.state.chat.some((c) => c.text === secretText),
      false,
      'Active player must not see spectator chat while playing'
    );

    // Rated game rejects takeback offer
    wSock.conn.ws.send(JSON.stringify({ type: 'offer_takeback' }));
    const errEvt = await wSock.conn.waitFor((m) => m.type === 'error');
    assert.match(errEvt.message, /Puanlı oyunlarda|geri alma/i);

    // Finish the game -> spectator chat becomes visible to players in finished state
    bSock.conn.ws.send(JSON.stringify({ type: 'resign' }));
    const finishedForW = await wSock.conn.waitFor(
      (m) => m.type === 'state' && m.state.status === 'finished'
    );
    assert.equal(
      finishedForW.state.chat.some((c) => c.text === secretText),
      true,
      'Spectator chat should become visible once the game finishes'
    );
  } finally {
    wSock.conn.close();
    bSock.conn.close();
    s1.conn.close();
    s2.conn.close();
  }
});

test('23. Casual room (rated: false) allows takebacks and leaves Glicko-2 ratings unchanged', async () => {
  const pW = await registerE2eUser('CasualW', '192.0.2.105');
  const pB = await registerE2eUser('CasualB', '192.0.2.106');

  const createRes = await apiFetch('/api/rooms', {
    method: 'POST',
    headers: { ...pW.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      initialMs: 1_800_000,
      incrementMs: 0,
      colorPref: 'w',
      isPublic: false,
      rated: false,
    }),
  });
  assert.equal(createRes.status, 200);
  const { roomCode } = await createRes.json();

  const wSock = await openRoomSocket(roomCode, pW.auth, false);
  const bSock = await openRoomSocket(roomCode, pB.auth, false);
  try {
    const startState =
      bSock.welcome.state.status === 'playing'
        ? bSock.welcome.state
        : (await bSock.conn.waitFor((m) => m.type === 'state' && m.state.status === 'playing')).state;
    assert.equal(startState.rated, false);

    // Play 2 moves, then White requests takeback and Black accepts -> ply reverts
    wSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'd2', to: 'd4' }));
    await bSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 1);
    bSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'd7', to: 'd5' }));
    await wSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 2);

    wSock.conn.ws.send(JSON.stringify({ type: 'offer_takeback' }));
    await bSock.conn.waitFor((m) => m.type === 'state' && m.state.takebackOfferedBy === 'w');
    bSock.conn.ws.send(JSON.stringify({ type: 'accept_takeback' }));
    const reverted = await wSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 0);
    assert.equal(reverted.state.ply, 0);

    // Replay 4 plies and finish via resignation -> verify zero rating change
    wSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'e2', to: 'e4' }));
    await bSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 1);
    bSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'e7', to: 'e5' }));
    await wSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 2);
    wSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'g1', to: 'f3' }));
    await bSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 3);
    bSock.conn.ws.send(JSON.stringify({ type: 'move', from: 'b8', to: 'c6' }));
    await wSock.conn.waitFor((m) => m.type === 'state' && m.state.ply === 4);

    bSock.conn.ws.send(JSON.stringify({ type: 'resign' }));
    const finished = await wSock.conn.waitFor(
      (m) => m.type === 'state' && m.state.status === 'finished'
    );
    assert.equal(finished.state.result, '1-0');
    assert.equal(finished.state.ratingDeltas, undefined);

    const meW = await apiFetch('/api/auth/me', { headers: pW.auth }).then((r) => r.json());
    const meB = await apiFetch('/api/auth/me', { headers: pB.auth }).then((r) => r.json());
    assert.equal(meW.profile.rating.ratedGames, 0);
    assert.equal(meB.profile.rating.ratedGames, 0);
  } finally {
    wSock.conn.close();
    bSock.conn.close();
  }
});

test('24. Wave 4 (5.8.0): Club Wall RBAC, club simuls listing, and spectator live board clocks on GET /api/simuls/:id', async () => {
  const owner = await registerE2eUser('WallOwner', '192.0.2.111');
  const member = await registerE2eUser('WallMember', '192.0.2.112');
  const outsider = await registerE2eUser('WallOut', '192.0.2.113');

  // Create a public club
  const createClubRes = await apiFetch('/api/clubs', {
    method: 'POST',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Wall Test Club', tag: 'WTC', isPrivate: false }),
  });
  assert.equal(createClubRes.status, 200);
  const { club } = await createClubRes.json();
  assert.ok(club?.id);

  // Outsider cannot post to club wall (403)
  const outsiderPost = await apiFetch(`/api/clubs/${club.id}/wall`, {
    method: 'POST',
    headers: { ...outsider.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Unauthorized note' }),
  });
  assert.equal(outsiderPost.status, 403);

  // Member joins club and posts a wall message
  const joinRes = await apiFetch('/api/clubs/join', {
    method: 'POST',
    headers: { ...member.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ clubId: club.id }),
  });
  assert.equal(joinRes.status, 200);

  const memberPostRes = await apiFetch(`/api/clubs/${club.id}/wall`, {
    method: 'POST',
    headers: { ...member.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Hello clubmates!' }),
  });
  assert.equal(memberPostRes.status, 200);
  const memberPostData = await memberPostRes.json();
  assert.equal(memberPostData.ok, true);
  assert.equal(memberPostData.post.text, 'Hello clubmates!');
  const postId = memberPostData.post.id;

  // Owner also posts a note; member cannot delete owner's post (403)
  const ownerPostRes = await apiFetch(`/api/clubs/${club.id}/wall`, {
    method: 'POST',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Founder note' }),
  });
  assert.equal(ownerPostRes.status, 200);
  const ownerPostData = await ownerPostRes.json();
  const ownerPostId = ownerPostData.post.id;

  const forbiddenDel = await apiFetch(`/api/clubs/${club.id}/wall/${ownerPostId}`, {
    method: 'DELETE',
    headers: member.auth,
  });
  assert.equal(forbiddenDel.status, 403);

  // Owner CAN delete member's post (200)
  const ownerDelMemberPost = await apiFetch(`/api/clubs/${club.id}/wall/${postId}`, {
    method: 'DELETE',
    headers: owner.auth,
  });
  assert.equal(ownerDelMemberPost.status, 200);
  const afterDel = await ownerDelMemberPost.json();
  assert.equal(afterDel.wallPosts.some((p) => p.id === postId), false);
  assert.equal(afterDel.wallPosts.some((p) => p.id === ownerPostId), true);

  // Create a club-linked simul, join with member, start it, and verify spectator sees board.live clocks
  const simulRes = await apiFetch('/api/simuls', {
    method: 'POST',
    headers: { ...owner.auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Club Simul E2E',
      timeControl: { initialMs: 300_000, incrementMs: 5_000 },
      hostExtraMinutes: 10,
      hostColor: 'w',
      maxBoards: 4,
      clubId: club.id,
    }),
  });
  assert.equal(simulRes.status, 200);
  const { simul } = await simulRes.json();
  assert.ok(simul?.id);

  // Club detail now lists the club's simul and wallPosts
  const clubDetailRes = await apiFetch(`/api/clubs/${club.id}`, { headers: member.auth });
  assert.equal(clubDetailRes.status, 200);
  const clubDetail = (await clubDetailRes.json()).club;
  assert.ok(Array.isArray(clubDetail.simuls) && clubDetail.simuls.some((s) => s.id === simul.id));
  assert.ok(Array.isArray(clubDetail.wallPosts) && clubDetail.wallPosts.length === 1);

  const joinSimulRes = await apiFetch(`/api/simuls/${simul.id}/join`, {
    method: 'POST',
    headers: member.auth,
  });
  assert.equal(joinSimulRes.status, 200);

  const startSimulRes = await apiFetch(`/api/simuls/${simul.id}/start`, {
    method: 'POST',
    headers: owner.auth,
  });
  assert.equal(startSimulRes.status, 200);

  // Unauthenticated spectator fetches GET /api/simuls/:id and receives board.live clocks!
  const specDetailRes = await apiFetch(`/api/simuls/${simul.id}`);
  assert.equal(specDetailRes.status, 200);
  const specSimul = (await specDetailRes.json()).simul;
  assert.equal(specSimul.status, 'running');
  assert.equal(specSimul.isHost, false);
  assert.ok(specSimul.boards[0].live, 'Spectator should receive cached board.live snapshot');
  assert.equal(typeof specSimul.boards[0].live.clocks.w, 'number');

  // Cleanup: cancel simul and delete club
  await apiFetch(`/api/simuls/${simul.id}/cancel`, { method: 'POST', headers: owner.auth });
  await apiFetch(`/api/clubs/${club.id}`, { method: 'DELETE', headers: owner.auth });
});



