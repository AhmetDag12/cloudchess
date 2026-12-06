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
    body: JSON.stringify({ username: 'Ahmet#1234' }),
  });
  assert.equal(hashRes.status, 200);
  const hashData = await hashRes.json();
  assert.equal(hashData.profile.username, 'Ahmet1234');

  const reservedRes = await apiFetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'GM Admin' }),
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
    body: JSON.stringify({ username: 'BannedTarget' }),
  });
  assert.equal(targetRes.status, 200);
  const targetData = await targetRes.json();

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
      body: JSON.stringify({ username: 'QueueOne' }),
    }).then((r) => r.json()),
    apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'QueueTwo' }),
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
    assert.equal(welcomeB.state.players.b.name, 'Misafir');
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
