import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { normalizeTimeControl } from '../shared/protocol.ts';
import {
  isAdminAccountCode,
  isReservedName,
  resolveRoomLocationHint,
  sanitizeGuestName,
  sanitizeRegisteredUsername,
  timingSafeEqualStr,
} from '../worker/src/env.ts';
import { DEFAULT_RATING, matchGlicko2 } from '../worker/src/glicko2.ts';
import {
  computeLichessRatingUpdate,
  countMovesPlies,
  evaluateLichessGameEligibility,
  normalizeLichessGameId,
} from '../worker/src/lichessElo.ts';
import {
  buildLichessAnalysisPgn,
  formatLichessStatus,
  isLichessGameOver,
  replayLichessMoves,
  resolveEffectiveLichessMoves,
  tryApplyLichessUciMove,
} from '../web/src/lichess/replay.ts';
import { LichessApiError, streamNdjson } from '../web/src/lichess/boardApi.ts';
import {
  buildLichessAuthUrl,
  computePkceChallenge,
  generateRandomBase64Url,
} from '../web/src/lichess/auth.ts';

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
    subject: 'mailto:test@cloudchess.online',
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

import { Chess } from 'chess.js';
import { generateChess960Position } from '../shared/chess960.ts';
import { computeBuchholz, generateSwissRound } from '../worker/src/swiss.ts';
import { evaluateFairPlaySignals } from '../worker/src/fairPlay.ts';

test('generateChess960Position generates all 960 valid positions compatible with chess.js', () => {
  const seen = new Set();
  for (let i = 0; i < 960; i++) {
    const pos = generateChess960Position(i);
    assert.equal(pos.index, i);
    assert.equal(pos.backRank.length, 8);
    assert.equal(pos.backRank.split('').sort().join(''), 'BBKNNQRR');

    const b1 = pos.backRank.indexOf('B');
    const b2 = pos.backRank.lastIndexOf('B');
    assert.notEqual(b1 % 2, b2 % 2, `Bishops must have opposite colors for #${i}`);

    const r1 = pos.backRank.indexOf('R');
    const r2 = pos.backRank.lastIndexOf('R');
    const k = pos.backRank.indexOf('K');
    assert.ok(r1 < k && k < r2, `King must sit between rooks for #${i}`);

    seen.add(pos.backRank);
    // Spot-check loading into chess.js across 120 sample positions + boundaries
    if (i % 8 === 0 || i === 518) {
      const c = new Chess(pos.fen);
      assert.ok(c.moves().length > 0);
    }
  }
  assert.equal(seen.size, 960);

  const std = generateChess960Position(518);
  assert.equal(std.backRank, 'RNBQKBNR');
  assert.equal(std.castlingEnabled, true);
  assert.ok(std.fen.endsWith('w KQkq - 0 1'));

  const zero = generateChess960Position(0);
  assert.equal(zero.backRank, 'BBQNNRKR');
  assert.equal(zero.castlingEnabled, false);
  assert.ok(zero.fen.endsWith('w - - 0 1'));
});

test('normalizeTimeControl handles correspondence daysPerMove controls', () => {
  assert.deepEqual(normalizeTimeControl({ daysPerMove: 2 }), {
    timeControl: { initialMs: 2 * 86_400_000, incrementMs: 0, daysPerMove: 2 },
    timeKey: '2g',
  });
  assert.deepEqual(normalizeTimeControl({ daysPerMove: 10 }), {
    timeControl: { initialMs: 3 * 86_400_000, incrementMs: 0, daysPerMove: 3 },
    timeKey: '3g',
  });
});

test('Swiss pairing and Buchholz avoid rematches, grant byes fairly, and compute tiebreaks', () => {
  const mkPlayer = (userId, score, rating, byes = 0) => ({
    userId,
    handle: `${userId}#1000`,
    rating,
    score,
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    streak: 0,
    joinedAt: 1000,
    byes,
    buchholz: 0,
  });

  // Odd count -> bye goes to lowest ranked player without prior bye
  const three = [mkPlayer('u1', 1, 1800), mkPlayer('u2', 1, 1600), mkPlayer('u3', 0, 1400)];
  const oddRound = generateSwissRound({ players: three, existingPairings: [], round: 1 });
  assert.equal(oddRound.pairs.length, 1);
  assert.equal(oddRound.byePlayer?.userId, 'u3');

  // Four players: round 1 then finished round 1 -> Buchholz + rematch avoidance in round 2
  const fourMap = {
    u1: mkPlayer('u1', 1, 1900),
    u2: mkPlayer('u2', 0, 1800),
    u3: mkPlayer('u3', 1, 1700),
    u4: mkPlayer('u4', 0, 1600),
  };
  const round1Pairings = [
    {
      id: 'p1',
      round: 1,
      roomCode: 'AAA111',
      whiteUserId: 'u1',
      blackUserId: 'u2',
      whiteHandle: 'u1#1000',
      blackHandle: 'u2#1000',
      startedAt: 1000,
      status: 'finished',
      result: '1-0',
    },
    {
      id: 'p2',
      round: 1,
      roomCode: 'BBB222',
      whiteUserId: 'u3',
      blackUserId: 'u4',
      whiteHandle: 'u3#1000',
      blackHandle: 'u4#1000',
      startedAt: 1000,
      status: 'finished',
      result: '1-0',
    },
  ];

  const bh = computeBuchholz(fourMap, round1Pairings);
  assert.equal(bh.u1, 0);
  assert.equal(bh.u2, 1);

  const round2 = generateSwissRound({
    players: Object.values(fourMap),
    existingPairings: round1Pairings,
    round: 2,
  });
  assert.equal(round2.pairs.length, 2);
  for (const pair of round2.pairs) {
    const pairKey = [pair.white.userId, pair.black.userId].sort().join(':');
    assert.notEqual(pairKey, 'u1:u2');
    assert.notEqual(pairKey, 'u3:u4');
  }
});

test('evaluateFairPlaySignals excludes correspondence, flags robotic signals, ignores natural play', () => {
  const flatDurations = Array.from({ length: 24 }, () => 4000);
  const corrRes = evaluateFairPlaySignals({
    moveDurationsMs: flatDurations,
    accuracy: 99.5,
    plyCount: 48,
    isCorrespondence: true,
  });
  assert.equal(corrRes.score, 0);
  assert.equal(corrRes.reasons.length, 0);

  const flagged = evaluateFairPlaySignals({
    moveDurationsMs: flatDurations,
    accuracy: 98.4,
    plyCount: 48,
    isCorrespondence: false,
  });
  assert.ok(flagged.score >= 60);
  assert.ok(flagged.reasons.length >= 2);

  const naturalDurations = Array.from({ length: 24 }, (_, i) =>
    i % 3 === 0 ? 900 : i % 3 === 1 ? 14_500 : 4_200
  );
  const clean = evaluateFairPlaySignals({
    moveDurationsMs: naturalDurations,
    accuracy: 84.0,
    plyCount: 48,
    isCorrespondence: false,
  });
  assert.ok(clean.score < 60);
});

test('replayLichessMoves handles opening, promotions, standard & king-on-rook castling, custom FEN, and invalid stops', () => {
  const std = replayLichessMoves('startpos', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1');
  assert.equal(std.invalidCount, 0);
  assert.deepEqual(std.sanMoves, ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O']);
  assert.equal(std.turn, 'b');
  assert.deepEqual(std.lastMoves[std.lastMoves.length - 1], ['e1', 'g1']);
  assert.equal(std.fens.length, 10);

  // Lichess king-on-rook castling notation fallback
  const kingRook = replayLichessMoves(undefined, 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1h1');
  assert.equal(kingRook.invalidCount, 0);
  assert.equal(kingRook.sanMoves[kingRook.sanMoves.length - 1], 'O-O');

  // Pawn promotion + check detection from custom FEN
  const promoFen = '6k1/4P3/8/8/8/8/8/4K3 w - - 0 1';
  const promo = replayLichessMoves(promoFen, 'e7e8q');
  assert.equal(promo.invalidCount, 0);
  assert.deepEqual(promo.sanMoves, ['e8=Q+']);
  assert.equal(promo.inCheck, true);

  // Empty moves and graceful stop on invalid token
  const empty = replayLichessMoves('startpos', '   ');
  assert.equal(empty.sanMoves.length, 0);
  assert.equal(empty.invalidCount, 0);

  const broken = replayLichessMoves(undefined, 'e2e4 bogusmove e7e5');
  assert.equal(broken.invalidCount, 1);
  assert.deepEqual(broken.sanMoves, ['e4']);
});

test('formatLichessStatus, isLichessGameOver, and buildLichessAnalysisPgn format outcomes accurately', () => {
  assert.equal(isLichessGameOver('started'), false);
  assert.equal(isLichessGameOver('created'), false);
  assert.equal(isLichessGameOver('mate'), true);

  assert.deepEqual(formatLichessStatus('mate', 'white', 'tr'), {
    headline: 'Şah Mat • Beyaz kazandı',
    pgnResult: '1-0',
  });
  assert.deepEqual(formatLichessStatus('outoftime', 'black', 'en'), {
    headline: 'Time out • Black wins',
    pgnResult: '0-1',
  });
  assert.deepEqual(formatLichessStatus('draw', undefined, 'en'), {
    headline: 'Draw',
    pgnResult: '1/2-1/2',
  });

  const pgn = buildLichessAnalysisPgn({
    moves: 'e2e4 c7c5 g1f3',
    whiteName: 'Ahmet',
    blackName: 'Magnus',
    result: '1-0',
    gameId: 'abcd1234',
  });
  assert.ok(pgn.includes('[Site "https://lichess.org/abcd1234"]'));
  assert.ok(pgn.includes('[White "Ahmet"]'));
  assert.ok(pgn.includes('[Result "1-0"]'));
  assert.ok(pgn.includes('1. e4 c5 2. Nf3'));
});

test('Lichess PKCE S256 challenge matches RFC 7636 Appendix B test vector and builds valid OAuth URL', async () => {
  // Official RFC 7636 Appendix B vector
  const challenge = await computePkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk');
  assert.equal(challenge, 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');

  const rand = generateRandomBase64Url(32);
  assert.ok(rand.length >= 42);
  assert.equal(/[+/=]/.test(rand), false);

  const authUrl = buildLichessAuthUrl({
    clientId: 'CloudChess',
    redirectUri: 'https://cloudchess.online/',
    codeChallenge: challenge,
    state: 'abc123state',
    scope: 'board:play challenge:read challenge:write',
  });
  const parsed = new URL(authUrl);
  assert.equal(parsed.origin, 'https://lichess.org');
  assert.equal(parsed.pathname, '/oauth');
  assert.equal(parsed.searchParams.get('response_type'), 'code');
  assert.equal(parsed.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(parsed.searchParams.get('code_challenge'), challenge);
  assert.equal(parsed.searchParams.get('client_id'), 'CloudChess');
  assert.equal(parsed.searchParams.get('scope'), 'board:play challenge:read challenge:write');
});

test('resolveEffectiveLichessMoves, tryApplyLichessUciMove, and invalidInitialFen handle optimistic updates & edge cases', () => {
  const pending = { basePly: 2, uci: 'g1f3' };
  assert.equal(
    resolveEffectiveLichessMoves('e2e4 e7e5', 2, 'started', pending),
    'e2e4 e7e5 g1f3'
  );
  // Yields immediately once server confirms move (basePly + 1) or AI replies fast (basePly + 2)
  assert.equal(
    resolveEffectiveLichessMoves('e2e4 e7e5 g1f3', 3, 'started', pending),
    'e2e4 e7e5 g1f3'
  );
  assert.equal(
    resolveEffectiveLichessMoves('e2e4 e7e5 g1f3 b8c6', 4, 'started', pending),
    'e2e4 e7e5 g1f3 b8c6'
  );
  // Yields when game ends
  assert.equal(
    resolveEffectiveLichessMoves('e2e4 e7e5', 2, 'resign', pending),
    'e2e4 e7e5'
  );

  // Legal move, promotion, and castling apply cleanly; illegal moves are rejected without throwing
  const applied = tryApplyLichessUciMove('startpos', 'e2e4 e7e5', 'g1f3');
  assert.equal(applied.ok, true);
  if (applied.ok) {
    assert.equal(applied.nextMoves, 'e2e4 e7e5 g1f3');
    assert.equal(applied.replay.sanMoves[2], 'Nf3');
    assert.equal(applied.replay.turn, 'b');
  }

  const promo = tryApplyLichessUciMove('6k1/4P3/8/8/8/8/8/4K3 w - - 0 1', '', 'e7e8q');
  assert.equal(promo.ok, true);
  if (promo.ok) {
    assert.equal(promo.replay.sanMoves[0], 'e8=Q+');
    assert.equal(promo.replay.inCheck, true);
  }

  const castle = tryApplyLichessUciMove('startpos', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', 'e1g1');
  assert.equal(castle.ok, true);
  if (castle.ok) {
    assert.equal(castle.replay.sanMoves[castle.replay.sanMoves.length - 1], 'O-O');
  }

  const illegal = tryApplyLichessUciMove('startpos', 'e2e4 e7e5', 'e1e8');
  assert.equal(illegal.ok, false);

  // Chess960 X-FEN sets invalidInitialFen cleanly
  const bad960 = replayLichessMoves('rk2r3/pppppppp/8/8/8/8/PPPPPPPP/RK2R3 w AEae - 0 1', '');
  assert.equal(bad960.invalidInitialFen, true);
  assert.equal(tryApplyLichessUciMove('rk2r3/pppppppp/8/8/8/8/PPPPPPPP/RK2R3 w AEae - 0 1', '', 'b1c3').ok, false);
});

test('streamNdjson handles blank keep-alives, split TCP JSON chunks, 401 LichessApiError, and AbortController abort', async () => {
  const server = http.createServer((req, res) => {
    if (req.url === '/unauth') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid token' }));
      return;
    }
    if (req.url === '/slow') {
      res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
      res.write(JSON.stringify({ n: 1 }) + '\n');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    res.write('\n\n{"id":"g1","type":');
    setTimeout(() => {
      res.write('"gameFull"}\n\n{"id":"g2","type":"gameState"}\n');
      res.end();
    }, 15);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;

  try {
    // 1) Chunked NDJSON + blank keep-alives
    const events = [];
    const ac1 = new AbortController();
    await streamNdjson(`${baseUrl}/stream`, 'secret', (ev) => events.push(ev), ac1.signal);
    assert.deepEqual(events, [
      { id: 'g1', type: 'gameFull' },
      { id: 'g2', type: 'gameState' },
    ]);

    // 2) HTTP 401 -> LichessApiError
    const ac2 = new AbortController();
    await assert.rejects(
      () => streamNdjson(`${baseUrl}/unauth`, 'bad', () => {}, ac2.signal),
      (err) => err instanceof LichessApiError && err.status === 401 && err.message === 'Invalid token'
    );

    // 3) AbortController cancels slow open stream cleanly
    const ac3 = new AbortController();
    const slowEvents = [];
    await assert.rejects(
      () =>
        streamNdjson(
          `${baseUrl}/slow`,
          'secret',
          (ev) => {
            slowEvents.push(ev);
            ac3.abort();
          },
          ac3.signal
        ),
      (err) => err && (err.name === 'AbortError' || ac3.signal.aborted)
    );
    assert.deepEqual(slowEvents, [{ n: 1 }]);
  } finally {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
});
import {
  scrollChildIntoContainer,
  scrollChipIntoHorizontalContainer,
  scrollContainerToBottom,
} from '../web/src/utils/scrollContainer.ts';

test('scrollContainer helpers adjust only container scrollTop/scrollLeft within bounds', () => {
  scrollContainerToBottom(null);
  scrollChildIntoContainer(null, null);
  scrollChipIntoHorizontalContainer(null, null);

  const box = {
    scrollTop: 40,
    scrollHeight: 500,
    clientHeight: 200,
    scrollLeft: 20,
    scrollWidth: 400,
    clientWidth: 150,
    getBoundingClientRect: () => ({ top: 100, bottom: 300, left: 50, right: 200 }),
  };

  scrollContainerToBottom(box);
  assert.equal(box.scrollTop, 500);

  // Child below visible area -> scrolls down within maxScroll (500 - 200 = 300)
  box.scrollTop = 40;
  scrollChildIntoContainer(box, { getBoundingClientRect: () => ({ top: 310, bottom: 340 }) }, 12);
  assert.equal(box.scrollTop, 92);

  // Clamps to maxScroll
  box.scrollTop = 280;
  scrollChildIntoContainer(box, { getBoundingClientRect: () => ({ top: 340, bottom: 380 }) }, 12);
  assert.equal(box.scrollTop, 300);

  // Child above visible area -> scrolls up, clamped to >= 0
  box.scrollTop = 100;
  scrollChildIntoContainer(box, { getBoundingClientRect: () => ({ top: 80, bottom: 105 }) }, 12);
  assert.equal(box.scrollTop, 68);

  box.scrollTop = 10;
  scrollChildIntoContainer(box, { getBoundingClientRect: () => ({ top: 60, bottom: 85 }) }, 12);
  assert.equal(box.scrollTop, 0);

  // Child already comfortably inside visible area -> no-op
  box.scrollTop = 90;
  scrollChildIntoContainer(box, { getBoundingClientRect: () => ({ top: 140, bottom: 200 }) }, 12);
  assert.equal(box.scrollTop, 90);

  // Horizontal chip scrolling: off to right -> scrolls right clamped to 400 - 150 = 250
  box.scrollLeft = 20;
  scrollChipIntoHorizontalContainer(
    box,
    { getBoundingClientRect: () => ({ left: 205, right: 245 }) },
    12
  );
  assert.equal(box.scrollLeft, 77);

  // Off to left -> scrolls left clamped to 0
  box.scrollLeft = 60;
  scrollChipIntoHorizontalContainer(
    box,
    { getBoundingClientRect: () => ({ left: 30, right: 60 }) },
    12
  );
  assert.equal(box.scrollLeft, 28);

  // Already visible horizontally -> no-op
  box.scrollLeft = 45;
  scrollChipIntoHorizontalContainer(
    box,
    { getBoundingClientRect: () => ({ left: 90, right: 140 }) },
    12
  );
  assert.equal(box.scrollLeft, 45);
});

import {
  classifyMove,
  evalToEP,
  normalizeEval,
  toRawEval,
} from '../web/src/engine/moveClassifier.ts';

function baseMoveContext(overrides = {}) {
  return {
    ply: 25,
    isBookMove: false,
    legalMovesCount: 20,
    isCheckmate: false,
    wasInCheck: false,
    isPromotion: false,
    isQueenPromotion: false,
    isTopMove: false,
    best1: { cp: 0 },
    played: { cp: 0 },
    opponentPrevLossEP: 0,
    isTrivialRecapture: false,
    capturedFreePiece: false,
    isGenuineSacrifice: false,
    losesMaterialAlongPV: false,
    ...overrides,
  };
}

test('normalizeEval produces expected sign across all lichess/wasm x w/b x before/after combinations', () => {
  const cases = [
    ['lichess', 'w', 'before', 1],
    ['lichess', 'w', 'after', 1],
    ['lichess', 'b', 'before', -1],
    ['lichess', 'b', 'after', -1],
    ['wasm', 'w', 'before', 1],
    ['wasm', 'w', 'after', -1],
    ['wasm', 'b', 'before', 1],
    ['wasm', 'b', 'after', -1],
  ];

  for (const [source, mover, phase, sign] of cases) {
    assert.deepEqual(normalizeEval({ source, cp: 150 }, mover, phase), { cp: 150 * sign });
    assert.deepEqual(normalizeEval({ source, mate: 3 }, mover, phase), { mate: 3 * sign });
  }

  // mate === 0 must never produce -0 under negative perspective signs
  const mateZeroWasm = normalizeEval({ source: 'wasm', mate: 0 }, 'w', 'after');
  const mateZeroLichess = normalizeEval({ source: 'lichess', mate: 0 }, 'b', 'after');
  assert.equal(Object.is(mateZeroWasm.mate, 0), true);
  assert.equal(Object.is(mateZeroLichess.mate, 0), true);
});

test('toRawEval throws when both cp and mate are missing and accepts 0 values', () => {
  assert.throws(() => toRawEval('lichess'), /cp ve mate/);
  assert.throws(() => toRawEval('wasm', undefined, undefined), /cp ve mate/);
  assert.throws(() => toRawEval('lichess', null, null), /cp ve mate/);

  assert.deepEqual(toRawEval('lichess', 0, undefined), { source: 'lichess', cp: 0 });
  assert.deepEqual(toRawEval('wasm', undefined, 0), { source: 'wasm', mate: 0 });
  assert.deepEqual(toRawEval('wasm', 120, 3), { source: 'wasm', mate: 3 });
});

test('classifyMove handles mate horizon, missed mates/wins, losing mate acceleration, theory ply limit, checkmate, and forced single move', () => {
  // isTopMove=true when best1 sees non-mate and played sees mate -> 'En İyi' (never 'Büyük Hata')
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        best1: { cp: 0 },
        played: { mate: -5 },
      })
    ),
    'En İyi'
  );
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        best1: { cp: 300 },
        played: { mate: 4 },
      })
    ),
    'En İyi'
  );
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: false,
        best1: { cp: 0 },
        played: { mate: -5 },
      })
    ),
    'Büyük Hata'
  );

  // best1 M3, played +600 cp -> 'İyi'
  assert.ok(evalToEP({ cp: 600 }) > 0.85);
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: false,
        best1: { mate: 3 },
        played: { cp: 600 },
      })
    ),
    'İyi'
  );

  // best1 M3, played +350 cp -> 'Kaçan'
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: false,
        best1: { mate: 3 },
        played: { cp: 350 },
      })
    ),
    'Kaçan'
  );

  // best1 -M10, played -M1 (not top move) -> 'Hatalı'
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: false,
        best1: { mate: -10 },
        played: { mate: -1 },
      })
    ),
    'Hatalı'
  );

  // Teori: ply 20 can be 'Teori', ply 21 cannot
  assert.equal(
    classifyMove(
      baseMoveContext({
        ply: 20,
        isBookMove: true,
        isTopMove: true,
        best1: { cp: 20 },
        played: { cp: 10 },
      })
    ),
    'Teori'
  );
  assert.equal(
    classifyMove(
      baseMoveContext({
        ply: 21,
        isBookMove: true,
        isTopMove: true,
        best1: { cp: 20 },
        played: { cp: 10 },
      })
    ),
    'En İyi'
  );

  // isCheckmate=true -> 'En İyi'
  assert.equal(
    classifyMove(
      baseMoveContext({
        ply: 10,
        isBookMove: true,
        isCheckmate: true,
        isTopMove: false,
        best1: { cp: 500 },
        played: { cp: 0 },
      })
    ),
    'En İyi'
  );

  // legalMovesCount=1 -> 'En İyi'
  assert.equal(
    classifyMove(
      baseMoveContext({
        legalMovesCount: 1,
        isTopMove: false,
        best1: { cp: 300 },
        played: { mate: -2 },
      })
    ),
    'En İyi'
  );
});

test('resolveRoomLocationHint maps Cloudflare geo hints to closest Durable Object region', () => {
  assert.equal(resolveRoomLocationHint({ country: 'TR', continent: 'AS' }), 'eeur');
  assert.equal(resolveRoomLocationHint({ country: 'tr', continent: 'eu' }), 'eeur');
  assert.equal(resolveRoomLocationHint({ country: 'DE', continent: 'EU' }), 'weur');
  assert.equal(resolveRoomLocationHint({ country: 'US', continent: 'NA', longitude: -74.0 }), 'enam');
  assert.equal(resolveRoomLocationHint({ country: 'US', continent: 'NA', longitude: '-122.4' }), 'wnam');
  assert.equal(resolveRoomLocationHint({ country: 'AE', continent: 'AS' }), 'me');
  assert.equal(resolveRoomLocationHint({ country: 'EG', continent: 'AF' }), 'me');
  assert.equal(resolveRoomLocationHint({ country: 'JP', continent: 'AS' }), 'apac');
  assert.equal(resolveRoomLocationHint({ country: 'AU', continent: 'OC' }), 'oc');
  assert.equal(resolveRoomLocationHint({ country: 'BR', continent: 'SA' }), 'sam');
  assert.equal(resolveRoomLocationHint({ country: 'ZA', continent: 'AF' }), 'afr');
  assert.equal(resolveRoomLocationHint(undefined), undefined);
  assert.equal(resolveRoomLocationHint({}), undefined);
});

test('normalizeLichessGameId and countMovesPlies validate IDs and ply counts', () => {
  assert.equal(normalizeLichessGameId('AbCd1234'), 'AbCd1234');
  assert.equal(normalizeLichessGameId('AbCd1234EfGh'), 'AbCd1234');
  assert.equal(normalizeLichessGameId('  XyZ98765  '), 'XyZ98765');
  assert.equal(normalizeLichessGameId('short'), null);
  assert.equal(normalizeLichessGameId('AbCd_234'), null);
  assert.equal(normalizeLichessGameId('TooLong1234567'), null);

  assert.equal(countMovesPlies('e4 e5 Nf3 Nc6'), 4);
  assert.equal(countMovesPlies('e4 e5 Nf3'), 3);
  assert.equal(
    countMovesPlies(
      undefined,
      '[Event "Lichess"]\n\n1. e4 {best} e5 2. Qh5 (2. Nf3 Nc6) g6?? 3. Qxe5# 1-0'
    ),
    5
  );
  assert.equal(countMovesPlies('', ''), 0);
});

test('evaluateLichessGameEligibility enforces rated/standard/human/speed/ply rules and derives metadata', () => {
  const baseGame = {
    id: 'AbCd1234',
    rated: true,
    variant: 'standard',
    speed: 'rapid',
    createdAt: 1_700_000_000_000,
    lastMoveAt: 1_700_000_120_000,
    status: 'mate',
    winner: 'white',
    moves: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7',
    opening: { eco: 'C20', name: 'King\'s Pawn Game' },
    clock: { initial: 600, increment: 5 },
    players: {
      white: { user: { id: 'alice_li', name: 'Alice_Li', title: 'FM' }, rating: 1620 },
      black: { user: { id: 'bob_li', name: 'Bob_Li', title: 'LM' }, rating: 1580 },
    },
  };

  const valid = evaluateLichessGameEligibility(baseGame, 'Alice_Li');
  assert.equal(valid.eligible, true);
  if (valid.eligible) {
    assert.equal(valid.gameId, 'AbCd1234');
    assert.equal(valid.myColor, 'w');
    assert.equal(valid.result, '1-0');
    assert.equal(valid.score, 1);
    assert.equal(valid.termination, 'checkmate');
    assert.equal(valid.opponentLichessId, 'bob_li');
    assert.equal(valid.opponentRating, 1580);
    assert.equal(valid.opponentTitle, undefined); // LM filtered out of KNOWN_PLAYER_TITLES
    assert.equal(valid.myLichessTitle, 'FM');
    assert.deepEqual(valid.timeControl, { initialMs: 600_000, incrementMs: 5_000 });
    assert.equal(valid.opening, 'C20 King\'s Pawn Game');
    assert.ok(valid.pgn.includes('[Result "1-0"]'));
  }

  // Draw / stalemate without winner
  const drawRes = evaluateLichessGameEligibility(
    { ...baseGame, status: 'stalemate', winner: undefined },
    'bob_li'
  );
  assert.equal(drawRes.eligible, true);
  if (drawRes.eligible) {
    assert.equal(drawRes.myColor, 'b');
    assert.equal(drawRes.result, '1/2-1/2');
    assert.equal(drawRes.score, 0.5);
    assert.equal(drawRes.termination, 'stalemate');
  }

  // Correspondence game maps daysPerTurn -> daysPerMove
  const corrRes = evaluateLichessGameEligibility(
    {
      ...baseGame,
      speed: 'correspondence',
      clock: undefined,
      daysPerTurn: 2,
      status: 'resign',
      winner: 'white',
    },
    'bob_li'
  );
  assert.equal(corrRes.eligible, true);
  if (corrRes.eligible) {
    assert.equal(corrRes.score, 0);
    assert.equal(corrRes.termination, 'resign');
    assert.equal(corrRes.timeControl.daysPerMove, 2);
  }

  // Explicit standard FEN and 'startpos' are accepted; custom FEN is rejected
  assert.equal(
    evaluateLichessGameEligibility({ ...baseGame, initialFen: 'startpos' }, 'alice_li').eligible,
    true
  );
  assert.equal(
    evaluateLichessGameEligibility(
      {
        ...baseGame,
        initialFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      },
      'alice_li'
    ).eligible,
    true
  );
  assert.deepEqual(
    evaluateLichessGameEligibility(
      { ...baseGame, initialFen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1' },
      'alice_li'
    ),
    { eligible: false, reason: 'custom_fen' }
  );

  // Rejections
  assert.deepEqual(
    evaluateLichessGameEligibility({ ...baseGame, rated: false }, 'alice_li'),
    { eligible: false, reason: 'casual' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility({ ...baseGame, variant: 'chess960' }, 'alice_li'),
    { eligible: false, reason: 'non_standard' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility({ ...baseGame, speed: 'ultraBullet' }, 'alice_li'),
    { eligible: false, reason: 'ineligible_speed' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility({ ...baseGame, status: 'aborted', winner: undefined }, 'alice_li'),
    { eligible: false, reason: 'not_finished' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility({ ...baseGame, status: 'cheat' }, 'alice_li'),
    { eligible: false, reason: 'not_finished' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility(
      {
        ...baseGame,
        players: { ...baseGame.players, black: { user: { id: 'ai' }, rating: 1500, aiLevel: 4 } },
      },
      'alice_li'
    ),
    { eligible: false, reason: 'ai_game' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility(baseGame, 'someone_else'),
    { eligible: false, reason: 'not_participant' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility({ ...baseGame, moves: 'e4 e5 Nf3' }, 'alice_li'),
    { eligible: false, reason: 'too_short' }
  );
  assert.deepEqual(
    evaluateLichessGameEligibility(
      {
        ...baseGame,
        players: { ...baseGame.players, black: { user: { id: 'bob_li', name: 'Bob_Li' } } },
      },
      'alice_li'
    ),
    { eligible: false, reason: 'missing_opponent_rating' }
  );
});

test('computeLichessRatingUpdate scales virtual RD and clamps single-game rating swings', () => {
  const establishedPlayer = { rating: 1500, rd: 80, volatility: 0.06, ratedGames: 30 };
  const winVsEstablished = computeLichessRatingUpdate(establishedPlayer, 1500, false, 1);
  const winVsProvisional = computeLichessRatingUpdate(establishedPlayer, 1500, true, 1);
  assert.ok(winVsEstablished.delta > 0 && winVsEstablished.delta <= 24);
  assert.ok(winVsProvisional.delta > 0 && winVsProvisional.delta < winVsEstablished.delta);

  // Huge upset vs established player: clamped to +-45 for provisional player (RD > 150)
  const hugeProvisional = computeLichessRatingUpdate(
    { rating: 1200, rd: 350, volatility: 0.06, ratedGames: 0 },
    2400,
    false,
    1
  );
  assert.ok(hugeProvisional.delta <= 45 && hugeProvisional.delta > 0);

  // Huge upset for established player (RD <= 150): clamped to +-24
  const hugeEstablished = computeLichessRatingUpdate(
    { rating: 1200, rd: 80, volatility: 0.06, ratedGames: 40 },
    2600,
    false,
    1
  );
  assert.ok(hugeEstablished.delta <= 24 && hugeEstablished.delta > 0);

  const lossEstablished = computeLichessRatingUpdate(
    { rating: 2200, rd: 80, volatility: 0.06, ratedGames: 40 },
    1200,
    false,
    0
  );
  assert.ok(lossEstablished.delta >= -24 && lossEstablished.delta < 0);
  assert.equal(lossEstablished.next.rating, 2200 + lossEstablished.delta);
  assert.equal(lossEstablished.next.ratedGames, 41);
});


