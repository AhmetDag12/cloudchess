import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTimeControl } from '../shared/protocol.ts';
import {
  isAdminAccountCode,
  isReservedName,
  sanitizeGuestName,
  sanitizeRegisteredUsername,
  timingSafeEqualStr,
} from '../worker/src/env.ts';
import { DEFAULT_RATING, matchGlicko2 } from '../worker/src/glicko2.ts';

const LEGACY_ADMIN = ['CC', 'HF9Z', '3FVW'].join('-');

test('normalizeTimeControl canonicalizes presets, custom intervals, clamps extremes and NaN', () => {
  assert.deepEqual(normalizeTimeControl(undefined), {
    timeControl: { initialMs: 300_000, incrementMs: 3_000 },
    timeKey: '5+3',
  });

  assert.deepEqual(normalizeTimeControl({ initialMs: 60_000, incrementMs: 0 }), {
    timeControl: { initialMs: 60_000, incrementMs: 0 },
    timeKey: '1+0',
  });

  assert.deepEqual(normalizeTimeControl({ initialMs: 90_000, incrementMs: 1_000 }), {
    timeControl: { initialMs: 90_000, incrementMs: 1_000 },
    timeKey: '90s+1',
  });

  assert.deepEqual(normalizeTimeControl({ initialMs: 5_000, incrementMs: -5_000 }), {
    timeControl: { initialMs: 30_000, incrementMs: 0 },
    timeKey: '30s+0',
  });

  assert.deepEqual(normalizeTimeControl({ initialMs: 99_999_999, incrementMs: 999_999 }), {
    timeControl: { initialMs: 7_200_000, incrementMs: 120_000 },
    timeKey: '120+120',
  });

  assert.deepEqual(normalizeTimeControl({ initialMs: Number.NaN, incrementMs: Infinity }), {
    timeControl: { initialMs: 300_000, incrementMs: 3_000 },
    timeKey: '5+3',
  });
});

test('timingSafeEqualStr and isAdminAccountCode require non-empty env secret', () => {
  assert.equal(timingSafeEqualStr('abc', 'abc'), true);
  assert.equal(timingSafeEqualStr('abc', 'abd'), false);
  assert.equal(timingSafeEqualStr('abc', 'abcd'), false);

  assert.equal(isAdminAccountCode('CC-ABCD-EFGH', undefined), false);
  assert.equal(isAdminAccountCode('CC-ABCD-EFGH', { ADMIN_ACCOUNT_CODES: '' }), false);

  const env = { ADMIN_ACCOUNT_CODES: 'CC-ABCD-EFGH,CC-WXYZ-1234' };
  assert.equal(isAdminAccountCode(LEGACY_ADMIN, env), false);
  assert.equal(isAdminAccountCode('CC-ABCD-EFGH', env), true);
  assert.equal(isAdminAccountCode('ccabcdefgh', env), true);
  assert.equal(isAdminAccountCode('CC-WXYZ-1234', env), true);
});

test('sanitizeGuestName and sanitizeRegisteredUsername strip # and block reserved names', () => {
  assert.equal(isReservedName('GM'), true);
  assert.equal(isReservedName('Admin'), true);
  assert.equal(isReservedName('Mod'), true);
  assert.equal(isReservedName('Yönetici'), true);
  assert.equal(isReservedName('CloudChess'), true);
  assert.equal(isReservedName('GM Ahmet'), true);
  assert.equal(isReservedName('Ahmet'), false);

  assert.equal(sanitizeGuestName('Ahmet#1234'), 'Ahmet1234');
  assert.equal(sanitizeGuestName('Admin#1234'), 'Misafir');
  assert.equal(sanitizeGuestName('Admin1234'), 'Misafir');
  assert.equal(sanitizeGuestName('GM'), 'Misafir');
  assert.equal(sanitizeGuestName('Admin'), 'Misafir');
  assert.equal(sanitizeGuestName('Mod'), 'Misafir');
  assert.equal(sanitizeGuestName('Yönetici'), 'Misafir');
  assert.equal(sanitizeGuestName('CloudChess'), 'Misafir');
  assert.equal(sanitizeGuestName('GM Ahmet'), 'Misafir');
  assert.equal(sanitizeGuestName('Oyuncu'), 'Misafir');
  assert.equal(sanitizeGuestName('Deniz'), 'Deniz');

  assert.equal(sanitizeRegisteredUsername('Ahmet#1234'), 'Ahmet1234');
  assert.equal(sanitizeRegisteredUsername('Admin#1234'), 'Oyuncu');
  assert.equal(sanitizeRegisteredUsername('GM Ahmet'), 'Oyuncu');
  assert.equal(sanitizeRegisteredUsername('GM Ahmet', { allowReserved: true }), 'GM Ahmet');
  assert.equal(sanitizeRegisteredUsername('Admin#1234', { allowReserved: true }), 'Admin1234');
});

test('matchGlicko2 updates ratings, RD, and ratedGames accurately', () => {
  const res = matchGlicko2({ ...DEFAULT_RATING }, { ...DEFAULT_RATING }, '1-0');
  assert.ok(res.whiteDelta > 0);
  assert.ok(res.blackDelta < 0);
  assert.equal(res.whiteDelta, -res.blackDelta);
  assert.equal(res.whiteNext.ratedGames, 1);
  assert.equal(res.blackNext.ratedGames, 1);
  assert.ok(res.whiteNext.rd < DEFAULT_RATING.rd);

  const upsetDraw = matchGlicko2(
    { ...DEFAULT_RATING, rating: 1800, rd: 80 },
    { ...DEFAULT_RATING, rating: 1400, rd: 80 },
    '1/2-1/2'
  );
  assert.ok(upsetDraw.whiteDelta < 0);
  assert.ok(upsetDraw.blackDelta > 0);
});

import { formatEvalScore, uciLineToSan } from '../web/src/utils/cloudEval.ts';
import { computePlayerAnalytics } from '../web/src/utils/playerStats.ts';

test('uciLineToSan and formatEvalScore convert engine variations and scores cleanly', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  assert.deepEqual(uciLineToSan(startFen, ['e2e4', 'e7e5', 'g1f3', 'b8c6']), [
    '1.e4',
    'e5',
    '2.Nf3',
    'Nc6',
  ]);

  const blackTurnFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  assert.deepEqual(uciLineToSan(blackTurnFen, ['c7c5', 'g1f3']), ['1...c5', '2.Nf3']);

  assert.equal(formatEvalScore({ cp: 150 }), '+1.5');
  assert.equal(formatEvalScore({ cp: -230 }), '-2.3');
  assert.equal(formatEvalScore({ cp: -2 }), '0.0');
  assert.equal(formatEvalScore({ mate: 3 }), '#3');
  assert.equal(formatEvalScore({ mate: -2 }), '-#2');
  assert.equal(formatEvalScore({ mated: 'w' }), '-#');
});

test('computePlayerAnalytics calculates color win rates, accuracy, and top openings', () => {
  const mockDict = {
    'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq -': {
      eco: 'C44',
      name: 'King Knight Opening',
    },
  };

  const games = [
    {
      id: 'g1',
      roomCode: 'AAA111',
      date: '2026-12-01T10:00:00Z',
      white: { userId: 'u1', name: 'Hero' },
      black: { userId: 'u2', name: 'Opp' },
      result: '1-0',
      termination: 'checkmate',
      timeControl: { initialMs: 300_000, incrementMs: 3_000 },
      opening: 'C50 Italian Game',
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4',
      whiteAccuracy: 92,
      blackAccuracy: 80,
    },
    {
      id: 'g2',
      roomCode: 'BBB222',
      date: '2026-12-02T10:00:00Z',
      white: { userId: 'u2', name: 'Opp' },
      black: { userId: 'u1', name: 'Hero' },
      result: '1/2-1/2',
      termination: 'agreement',
      timeControl: { initialMs: 300_000, incrementMs: 3_000 },
      opening: '',
      pgn: '1. e4 e5 2. Nf3 Nc6',
      whiteAccuracy: 85,
      blackAccuracy: 88,
    },
    {
      id: 'g3',
      roomCode: 'CCC333',
      date: '2026-12-03T10:00:00Z',
      white: { userId: 'u1', name: 'Hero' },
      black: { userId: 'u3', name: 'Other' },
      result: '0-1',
      termination: 'resign',
      timeControl: { initialMs: 180_000, incrementMs: 0 },
      opening: 'C50 Italian Game',
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5',
    },
  ];

  const stats = computePlayerAnalytics('u1', games, mockDict);
  assert.equal(stats.totalGames, 3);
  assert.deepEqual(stats.white, { games: 2, wins: 1, draws: 0, losses: 1, winRate: 50 });
  assert.deepEqual(stats.black, { games: 1, wins: 0, draws: 1, losses: 0, winRate: 0 });
  assert.equal(stats.avgAccuracy, 90);
  assert.equal(stats.openings.length, 2);
  assert.equal(stats.openings[0].eco, 'C50');
  assert.equal(stats.openings[0].games, 2);
  assert.equal(stats.openings[0].winRate, 50);
  assert.equal(stats.openings[1].eco, 'C44');
});

import {
  shiftIsoDate,
  computeNextDailyStreak,
  getEffectiveDailyStreak,
} from '../web/src/storage/training.ts';
import { evaluateAchievements } from '../web/src/storage/achievements.ts';
import { renderBoardSvg } from '../worker/src/shareBoard.ts';
import {
  base64UrlEncode,
  createVapidAuthHeader,
  encryptWebPushPayload,
  isAllowedPushEndpoint,
} from '../worker/src/webPush.ts';

test('daily puzzle streak calculations track consecutive days, same day, and breaks', () => {
  assert.equal(shiftIsoDate('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftIsoDate('2026-12-31', 1), '2027-01-01');

  assert.equal(computeNextDailyStreak(null, '2026-12-06', 0), 1);
  assert.equal(computeNextDailyStreak('2026-12-05', '2026-12-06', 4), 5);
  assert.equal(computeNextDailyStreak('2026-12-06', '2026-12-06', 5), 5);
  assert.equal(computeNextDailyStreak('2026-12-03', '2026-12-06', 5), 1);

  assert.equal(
    getEffectiveDailyStreak({ dailySolvedDate: '2026-12-06', dailyStreak: 4 }, '2026-12-06'),
    4
  );
  assert.equal(
    getEffectiveDailyStreak({ dailySolvedDate: '2026-12-05', dailyStreak: 4 }, '2026-12-06'),
    4
  );
  assert.equal(
    getEffectiveDailyStreak({ dailySolvedDate: '2026-12-04', dailyStreak: 4 }, '2026-12-06'),
    0
  );
});

test('evaluateAchievements unlocks badges and tracks newly unlocked once', () => {
  const input = {
    profile: {
      userId: 'u1',
      username: 'Hero',
      tag: '1234',
      handle: 'Hero#1234',
      role: 'user',
      rating: { rating: 1620, rd: 70, volatility: 0.06, ratedGames: 12 },
      createdAt: 1000,
      stats: { wins: 6, losses: 4, draws: 2, gamesPlayed: 12 },
    },
    savedGames: [
      {
        id: 'g1',
        date: '2026-12-06',
        roomCode: 'ABC123',
        result: '1-0',
        termination: 'checkmate',
        opening: 'C50',
        pgn: '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#',
        whiteAccuracy: 94.2,
        blackAccuracy: 70,
      },
    ],
    puzzleStats: {
      rating: 1580,
      streak: 5,
      bestStreak: 6,
      solved: 12,
      attempted: 15,
      dailySolvedDate: '2026-12-06',
      dailyStreak: 3,
      bestDailyStreak: 3,
      dailySolvedDates: ['2026-12-04', '2026-12-05', '2026-12-06'],
      solvedIds: [],
    },
    stormStats: { bestScore: 18, bestStreak: 12, runs: 2 },
    coordBest: { white: 20, black: 18, random: 22 },
  };

  const first = evaluateAchievements(input, {}, 9999);
  assert.equal(first.newlyUnlocked.length, 10);
  assert.ok(first.items.every((i) => i.unlocked));

  const second = evaluateAchievements(input, first.nextPersisted, 10000);
  assert.equal(second.newlyUnlocked.length, 0);
});

test('renderBoardSvg renders valid FEN with XML escaping and rejects invalid FEN', () => {
  const good = renderBoardSvg({
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    lastMove: 'e2e4',
    title: '<script>alert(1)</script> & Test',
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.ok(good.svg.includes('<svg'));
    assert.ok(good.svg.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; Test'));
    assert.ok(!good.svg.includes('<script>'));
  }

  const bad = renderBoardSvg({ fen: 'invalid-fen-here' });
  assert.equal(bad.ok, false);
});

test('webPush VAPID JWT and RFC 8291 aes128gcm encryption succeed with WebCrypto P-256 keys', async () => {
  const vapidKeys = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );
  const vapidJwk = await crypto.subtle.exportKey('jwk', vapidKeys.privateKey);
  const vapidPubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', vapidKeys.publicKey));
  const vapidPrivRaw = Buffer.from(vapidJwk.d, 'base64url');

  const auth = await createVapidAuthHeader({
    audience: 'https://fcm.googleapis.com',
    subject: 'mailto:test@cloudchess.is-a.dev',
    publicKey: base64UrlEncode(vapidPubRaw),
    privateKey: base64UrlEncode(new Uint8Array(vapidPrivRaw)),
  });
  assert.match(auth, /^vapid t=[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+, k=[A-Za-z0-9_-]+$/);

  const subKeys = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const subPubRaw = new Uint8Array(await crypto.subtle.exportKey('raw', subKeys.publicKey));
  const authSecret = crypto.getRandomValues(new Uint8Array(16));
  const encrypted = await encryptWebPushPayload(
    JSON.stringify({ title: 'Test', body: 'Sıra sende' }),
    base64UrlEncode(subPubRaw),
    base64UrlEncode(authSecret)
  );
  assert.ok(encrypted.byteLength > 86);
  assert.equal(encrypted[20], 65);

  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc'), true);
  assert.equal(isAllowedPushEndpoint('http://fcm.googleapis.com/send'), false);
  assert.equal(isAllowedPushEndpoint('https://127.0.0.1/push'), false);
  assert.equal(isAllowedPushEndpoint('https://192.168.1.5/push'), false);
});


