import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { parseRoomInvite, roomInviteUrl } from '../web/src/utils/roomInvite.ts';
import { normalizeTimeControl } from '../shared/protocol.ts';
import {
  isAdminAccountCode,
  isReservedName,
  resolveRoomLocationHint,
  distinguishGuestName,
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
import { buildOddsFen, ODDS_PRESETS } from '../shared/odds.ts';
import { parseRoutePath, screenToPath } from '../web/src/utils/routes.ts';
import { normalizeTurkishSan, parseKeyboardMove } from '../web/src/utils/moveInput.ts';
import { extractPgnClockSeconds, formatPgnClock } from '../web/src/utils/pgnClocks.ts';
import { parsePgnAsync } from '../web/src/utils/pgnImport.ts';
import { parseMultiPgn } from '../web/src/utils/gameImporter.ts';
import { trainableMoves } from '../web/src/utils/training.ts';
import {
  cloudAnalysisEnabled,
  fetchLichessCloudEval,
  setCloudAnalysisEnabled,
} from '../web/src/utils/cloudEval.ts';
import { explainMistake } from '../web/src/engine/mistakeExplainer.ts';
import {
  buildWeeklyPuzzlePlan,
  loadOrCreateWeeklyPlan,
  recordWeeklyPlanPuzzleSolved,
  computePersonalInsights,
} from '../web/src/utils/insightsEngine.ts';
import {
  createRepertoireEntry,
  findPrepDeviation,
  importPgnIntoRepertoire,
  reviewSm2Card,
} from '../web/src/utils/repertoire.ts';
import { ENDGAME_LESSONS } from '../web/src/data/endgameLessons.ts';
import { scoreAndSampleMaiaCandidates } from '../web/src/engine/maiaScoring.ts';
import {
  fetchWsTicketWithRetry,
  getWorkerApiUrl,
  getWorkerWsUrl,
  reconnectDelay,
} from '../web/src/hooks/useChessRoom.ts';
import {
  collectRounds,
  filterByRound,
  filterTournamentList,
  shouldAlertPairing,
} from '../web/src/utils/tournamentRounds.ts';
import {
  clubTournamentStatusKey,
  countOnlineMembers,
  sortClubMembers,
} from '../web/src/utils/clubSort.ts';
import {
  BACKUP_ALLOWED_LS_KEYS,
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  buildLocalBackup,
  importLocalBackup,
  mergeBackupLocalStorage,
  sanitizeBackupPayload,
} from '../web/src/utils/backup.ts';
import {
  START_BOARD_FEN,
  applyEditorTool,
  editorStateToFen,
  fenToEditorState,
  moveEditorPiece,
  validateEditorState,
} from '../web/src/utils/boardEditor.ts';
import {
  addMoveToTree,
  createVariationTree,
  deleteVariation,
  getMainlineNodes,
  getMainlinePgn,
  parsePgnToTree,
  promoteVariation,
  serializeTreeToPgn,
  setNodeComment,
  toggleNodeNag,
} from '../web/src/utils/variationTree.ts';
import {
  computeArenaPoints,
  computeTeamStandings,
  countPgnPlies,
} from '../worker/src/tournamentScoring.ts';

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
  assert.equal(distinguishGuestName('Misafir', 'w'), 'Misafir-W');
  assert.equal(distinguishGuestName('Misafir', 'b'), 'Misafir-B');
  assert.equal(distinguishGuestName('Deniz', 'w', 'Ali'), 'Deniz');
  assert.equal(distinguishGuestName('Ali', 'b', 'Ali'), 'Ali-B');
  assert.equal(distinguishGuestName('Misafir-W', 'w'), 'Misafir-W');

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
  const game = new Chess();
  game.loadPgn(pgn);
  assert.equal(game.getHeaders().White,'Ahmet');
  assert.equal(game.getHeaders().Result,'1-0');
  assert.equal(pgn.match(/\[Result /g).length,1);
  assert.ok(pgn.endsWith('1-0'));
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

test('streamNdjson handles blank keep-alives, split TCP JSON chunks, 401 LichessApiError, and AbortController abort', async (t) => {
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
  const baseUrl = 'https://lichess.org/api';
  const local = 'http://127.0.0.1:' + addr.port;
  const nativeFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, init) => {
    assert.equal(init.redirect, 'error');
    assert.equal(new URL(url).origin, 'https://lichess.org');
    return nativeFetch(local + new URL(url).pathname.slice(4), {signal: init.signal});
  });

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
import { evaluateMoveSacrifice } from '../web/src/engine/sacrifice.ts';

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

test('classifyMove awards Parlak for valid sacrifices, near-top sacs, Opera-style mate sacs, and underpromotions while rejecting bluffs/overkill', () => {
  // Real sacrifice as top move even when gap to best2 is small
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        isGenuineSacrifice: true,
        best1: { cp: 120 },
        best2: { cp: 95 },
        played: { cp: 120 },
      })
    ),
    'Parlak'
  );

  // Near-top alternative sacrifice (deltaEP <= 0.025)
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: false,
        isGenuineSacrifice: true,
        best1: { cp: 180 },
        best2: { cp: 120 },
        played: { cp: 165 },
      })
    ),
    'Parlak'
  );

  // Opera Game style mate sacrifice where best2 is +380 cp (previously blocked by alreadyWinningCp: 350)
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        isGenuineSacrifice: true,
        best1: { mate: 2 },
        best2: { cp: 380 },
        played: { mate: 1 },
      })
    ),
    'Parlak'
  );

  // Counter-sacrifice while in check is allowed to be Parlak
  assert.equal(
    classifyMove(
      baseMoveContext({
        wasInCheck: true,
        isTopMove: true,
        isGenuineSacrifice: true,
        best1: { cp: 200 },
        best2: { cp: -100 },
        played: { cp: 200 },
      })
    ),
    'Parlak'
  );

  // Negative: another move already forces mate -> show-off sacrifice is not Parlak
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        isGenuineSacrifice: true,
        best1: { mate: 2 },
        best2: { mate: 3 },
        played: { mate: 2 },
      })
    ),
    'En İyi'
  );

  // Negative: already crushing (+700 cp alternative) -> not Parlak
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        isGenuineSacrifice: true,
        best1: { cp: 750 },
        best2: { cp: 700 },
        played: { cp: 750 },
      })
    ),
    'En İyi'
  );

  // Negative: bad/bluff sacrifice
  assert.notEqual(
    classifyMove(
      baseMoveContext({
        isTopMove: false,
        isGenuineSacrifice: true,
        best1: { cp: 150 },
        best2: { cp: 100 },
        played: { cp: -80 },
      })
    ),
    'Parlak'
  );

  // Negative: desperate sacrifice in a losing position (epAfter < 0.42)
  assert.equal(
    classifyMove(
      baseMoveContext({
        isTopMove: true,
        isGenuineSacrifice: true,
        best1: { cp: -250 },
        best2: { cp: -400 },
        played: { cp: -250 },
      })
    ),
    'En İyi'
  );

  // Tactical underpromotion (e.g. =N fork / stalemate avoidance) with clear gap
  assert.equal(
    classifyMove(
      baseMoveContext({
        isPromotion: true,
        isQueenPromotion: false,
        isTopMove: true,
        best1: { cp: 250 },
        best2: { cp: 0 },
        played: { cp: 250 },
      })
    ),
    'Parlak'
  );

  // Ordinary queen promotion is NOT Parlak
  assert.notEqual(
    classifyMove(
      baseMoveContext({
        isPromotion: true,
        isQueenPromotion: true,
        isTopMove: true,
        best1: { cp: 250 },
        best2: { cp: 0 },
        played: { cp: 250 },
      })
    ),
    'Parlak'
  );
});

test('evaluateMoveSacrifice detects Greek Gift, Opera queen sac, exchange sac, pure indirect queen sac, and filters traps/equal trades', () => {
  // 1. Greek Gift (Bxh7+)
  const gg = new Chess();
  for (const s of ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'Nf3', 'c5', 'Bd3', 'Nc6', 'O-O', 'Be7', 'Re1', 'O-O', 'dxc5', 'Nxc5']) {
    gg.move(s);
  }
  const ggMove = gg.move('Bxh7+');
  assert.equal(
    evaluateMoveSacrifice({
      fenBefore: ggMove.before,
      fenAfter: ggMove.after,
      move: ggMove,
      afterPvUci: ['g8h7', 'f3g5', 'h7g8', 'd1h5'],
    }).isGenuineSacrifice,
    true
  );

  // 2. Opera Game (16.Qb8+! Nxb8 17.Rd8#)
  const op = new Chess('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16');
  const opMove = op.move('Qb8+');
  assert.equal(
    evaluateMoveSacrifice({
      fenBefore: opMove.before,
      fenAfter: opMove.after,
      move: opMove,
      afterPvUci: ['d7b8', 'd1d8'],
    }).isGenuineSacrifice,
    true
  );

  // 3. Pure indirect sacrifice (Nxe5 leaves Qd1 hanging to Bh5 with no defense on e5)
  const ind = new Chess('rn1qkbnr/ppp2ppp/8/4p2b/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5');
  const indMove = ind.move('Nxe5');
  const indRes = evaluateMoveSacrifice({
    fenBefore: indMove.before,
    fenAfter: indMove.after,
    move: indMove,
    afterPvUci: ['h5d1', 'c4f7', 'e8e7'],
  });
  assert.equal(indRes.directSacrifice, false);
  assert.equal(indRes.indirectSacrifice, true);
  assert.equal(indRes.isGenuineSacrifice, true);
  assert.equal(indRes.sacrificedSquare, 'd1');

  // 4. Exchange sacrifice (Rxc3 defended by b2 pawn)
  const ex = new Chess('2r3k1/pp3ppp/8/8/8/2N5/PP3PPP/5RK1 b - - 0 1');
  const exMove = ex.move('Rxc3');
  assert.equal(
    evaluateMoveSacrifice({
      fenBefore: exMove.before,
      fenAfter: exMove.after,
      move: exMove,
      afterPvUci: ['b2c3'],
    }).isGenuineSacrifice,
    true
  );

  // Negative 1: equal trade exd5
  const eq = new Chess('r1bqkbnr/ppp2ppp/2n5/3p4/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3');
  const eqMove = eq.move('exd5');
  assert.equal(
    evaluateMoveSacrifice({
      fenBefore: eqMove.before,
      fenAfter: eqMove.after,
      move: eqMove,
      afterPvUci: ['d8d5'],
    }).isGenuineSacrifice,
    false
  );

  // Negative 2: trapped knight taking pawn on b6
  const tr = new Chess('N6r/2p5/1p1k4/8/8/8/8/4K3 w - - 0 1');
  const trMove = tr.move({ from: 'a8', to: 'b6' });
  const trRes = evaluateMoveSacrifice({
    fenBefore: trMove.before,
    fenAfter: trMove.after,
    move: trMove,
    afterPvUci: ['c7b6'],
  });
  assert.equal(trRes.wasTrapped, true);
  assert.equal(trRes.isGenuineSacrifice, false);

  // Negative 3: free piece capture and normal development
  const fr = new Chess('4k3/8/8/4n3/8/8/8/4R2K w - - 0 1');
  const frMove = fr.move('Rxe5+');
  assert.equal(
    evaluateMoveSacrifice({
      fenBefore: frMove.before,
      fenAfter: frMove.after,
      move: frMove,
      afterPvUci: ['e8d7'],
    }).isGenuineSacrifice,
    false
  );
  const dev = new Chess();
  const devMove = dev.move('Nf3');
  assert.equal(
    evaluateMoveSacrifice({
      fenBefore: devMove.before,
      fenAfter: devMove.after,
      move: devMove,
      afterPvUci: ['g8f6'],
    }).isGenuineSacrifice,
    false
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

test('parseRoutePath and screenToPath map clean SEO routes bidirectionally', () => {
  assert.deepEqual(parseRoutePath('/'), { screenKind: 'lobby', lobbySection: 'play', puzzleMode: 'daily' });
  assert.deepEqual(parseRoutePath('/bot/'), { screenKind: 'lobby', lobbySection: 'bot', puzzleMode: 'daily' });
  assert.deepEqual(parseRoutePath('/puzzles/storm'), { screenKind: 'puzzles', lobbySection: 'play', puzzleMode: 'storm' });
  assert.deepEqual(parseRoutePath('/analysis'), { screenKind: 'analysis', lobbySection: 'play', puzzleMode: 'daily' });
  assert.deepEqual(parseRoutePath('/unknown-path'), { screenKind: 'lobby', lobbySection: 'play', puzzleMode: 'daily' });

  assert.equal(screenToPath({ kind: 'lobby' }, 'play'), '/');
  assert.equal(screenToPath({ kind: 'lobby' }, 'bot'), '/bot');
  assert.equal(screenToPath({ kind: 'puzzles', mode: 'storm' }, 'play'), '/puzzles/storm');
  assert.equal(screenToPath({ kind: 'room' }, 'play'), null);
});

test('parseKeyboardMove supports UCI, English SAN, and Turkish piece letters', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  assert.deepEqual(parseKeyboardMove(startFen, 'e2e4'), { from: 'e2', to: 'e4', promotion: undefined });
  assert.deepEqual(parseKeyboardMove(startFen, 'Nf3'), { from: 'g1', to: 'f3', promotion: undefined });
  assert.deepEqual(parseKeyboardMove(startFen, 'Af3'), { from: 'g1', to: 'f3', promotion: undefined });

  const devFen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  assert.deepEqual(parseKeyboardMove(devFen, '0-0'), { from: 'e1', to: 'g1', promotion: undefined });

  const bishopCheckFen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
  assert.deepEqual(parseKeyboardMove(bishopCheckFen, 'Fb5'), { from: 'f1', to: 'b5', promotion: undefined });
  assert.deepEqual(parseKeyboardMove(bishopCheckFen, 'Vh5'), { from: 'd1', to: 'h5', promotion: undefined });

  const promoFen = '8/4P3/8/8/8/8/6k1/4K3 w - - 0 1';
  assert.equal(normalizeTurkishSan('e8=V'), 'e8=Q');
  assert.deepEqual(parseKeyboardMove(promoFen, 'e8=V'), { from: 'e7', to: 'e8', promotion: 'q' });
  assert.deepEqual(parseKeyboardMove(promoFen, 'Şd2'), { from: 'e1', to: 'd2', promotion: undefined });
  assert.equal(parseKeyboardMove(startFen, 'Ke5'), null);
});

test('UCI accepts promotions only when a pawn reaches the last rank', () => {
  const start = new Chess().fen();
  assert.equal(parseKeyboardMove(start, 'e2e4q'), null);
  assert.equal(parseKeyboardMove(start, 'g1f3n'), null);
  const fen = '7k/4P3/8/8/8/8/8/4K3 w - - 0 1';
  assert.equal(parseKeyboardMove(fen, 'e7e8'), null);
  for (const promotion of ['q', 'n', 'b', 'r']) {
    assert.deepEqual(parseKeyboardMove(fen, 'e7e8' + promotion), { from: 'e7', to: 'e8', promotion });
  }
});

test('buildOddsFen generates legal chess.js positions and strips castling rights when rook is removed', () => {
  assert.equal(buildOddsFen('none', 'w'), undefined);
  for (const preset of ODDS_PRESETS) {
    if (preset.id === 'none') continue;
    for (const color of ['w', 'b']) {
      const fen = buildOddsFen(preset.id, color);
      assert.ok(fen, `Missing FEN for ${preset.id}/${color}`);
      const c = new Chess(fen);
      assert.equal(c.isGameOver(), false);
      if (preset.id === 'rook_a') {
        const castlingField = fen.split(' ')[2];
        assert.equal(castlingField.includes(color === 'w' ? 'Q' : 'q'), false);
        assert.equal(castlingField.includes(color === 'w' ? 'K' : 'k'), true);
      }
      if (preset.id === 'pawn_f') {
        assert.equal(c.get(color === 'w' ? 'f2' : 'f7'), undefined);
      }
      if (preset.id === 'queen') {
        assert.equal(c.get(color === 'w' ? 'd1' : 'd8'), undefined);
      }
    }
  }
});

test('formatPgnClock, extractPgnClockSeconds, and chess.js setComment round-trip work across formats', () => {
  assert.equal(formatPgnClock(0), '0:00:00');
  assert.equal(formatPgnClock(305_900), '0:05:05');
  assert.equal(formatPgnClock(3_661_000), '1:01:01');

  const c = new Chess();
  c.move('e4');
  c.setComment('[%clk 0:05:02]');
  c.move('e5');
  c.setComment('[%clk 0:05:00]');
  c.move('Nf3');
  c.setComment('[%clk 0:04:55]');
  const pgn = c.pgn();

  const reloaded = new Chess();
  reloaded.loadPgn(pgn);
  assert.equal(reloaded.history().length, 3);
  assert.deepEqual(extractPgnClockSeconds(pgn), [302, 300, 295]);

  const chessComSample = `[Event "Live Chess"]\n[Result "1-0"]\n\n1. e4 {[%clk 0:03:00.5]} 1... c5 {[%clk 0:02:58.9]} 2. Nf3 {[%clk 0:02:57.1]} 1-0`;
  assert.deepEqual(extractPgnClockSeconds(chessComSample), [180, 178, 177]);
});

test('parseMultiPgn parses single and multiple PGNs while ignoring corrupted chunks', () => {
  const multi = `[Event "Game 1"]
[White "Ahmet"]
[Black "Bot"]
[Result "1-0"]
[Date "2026.12.01"]

1. e4 e5 2. Nf3 Nc6 1-0

INVALID CHUNK THAT SHOULD BE SKIPPED

[Event "Game 2"]
[White "Opponent"]
[Black "Ahmet"]
[Result "0-1"]
[ECO "B20"]

1. e4 c5 2. c3 Nf6 0-1`;

  const parsed = parseMultiPgn(multi, { focusUsername: 'ahmet' });
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].source, 'pgn');
  assert.equal(parsed[0].userColor, 'w');
  assert.equal(parsed[0].result, '1-0');
  assert.equal(parsed[1].userColor, 'b');
  assert.equal(parsed[1].eco, 'B20');
  assert.equal(parsed[1].result, '0-1');
});

test('PGN imports distinguish games sharing the first ten plies and deduplicate reimports', () => {
  const prefix = '[White "A"]\n[Black "B"]\n[Date "2026.01.01"]\n\n' +
    '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. ';
  const [a, b] = parseMultiPgn(prefix + 'Re1 *\n\n' + prefix + 'd3 *');
  assert.equal(a.legacyExternalKey, b.legacyExternalKey);
  assert.notEqual(a.externalKey, b.externalKey);
  const [again] = parseMultiPgn(prefix + 'Re1 {note} *');
  assert.equal(a.externalKey, again.externalKey);
  assert.notEqual(a.id, again.id);
});

test('PGN progress is bounded and reaches 100 even with a damaged final game', () => {
  const progress = [];
  const games = parseMultiPgn('1. e4 e5 *\n\n'.repeat(50) + 'INVALID', {
    onProgress: (value) => progress.push(value),
  });
  assert.equal(games.length, 50);
  assert.equal(progress.at(-1), 100);
  assert.ok(progress.length > 1 && progress.length <= 20);
  assert.ok(progress.every((value, i) => value > (progress[i - 1] ?? 0)));
});

test('PGN import terminates a pending worker when cancelled', async () => {
  const original = globalThis.Worker;
  let terminated = 0;
  globalThis.Worker = class {
    postMessage() {}
    terminate() { terminated++; }
  };
  try {
    const controller = new AbortController();
    const pending = parsePgnAsync('1. e4 e5 *\n\n'.repeat(100), '', controller.signal, () => {});
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(terminated, 1);
    await assert.rejects(parsePgnAsync('1. e4 *', '', controller.signal, () => {}), { name: 'AbortError' });
  } finally {
    if (original === undefined) delete globalThis.Worker;
    else globalThis.Worker = original;
  }
});

test('explainMistake identifies tactical motifs accurately in TR/EN and ignores Best moves', () => {
  const base = {
    fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    playedUci: 'e2e4',
    playedSan: 'e4',
    color: 'w',
    bestMoveUci: 'd2d4',
    bestMoveSan: 'd4',
    beforePvUci: ['d2d4'],
    afterPvUci: [],
    best1: { cp: 30 },
    played: { cp: 25 },
    seeLossOnTarget: 0,
    wasTrapped: false,
    losesMaterialAlongPV: false,
    matBefore: 0,
    matBest1PV: 0,
    matPlayedPV: 0,
  };

  assert.equal(explainMistake({ ...base, classification: 'Best' }), undefined);

  const missedMate = explainMistake({
    ...base,
    classification: 'Miss',
    best1: { mate: 1 },
    played: { cp: 180 },
    bestMoveUci: 'd3h7',
    bestMoveSan: 'Qh7#',
  });
  assert.equal(missedMate?.motif, 'missedMate');
  assert.equal(missedMate?.puzzleTheme, 'mate');
  assert.ok(missedMate?.textTr.includes('Qh7#'));
  assert.ok(missedMate?.textEn.includes('Qh7#'));

  const backRank = explainMistake({
    ...base,
    fenAfter: '3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',
    afterPvUci: ['d8d1'],
    best1: { cp: 0 },
    played: { mate: -1 },
    classification: 'Blunder',
  });
  assert.equal(backRank?.motif, 'backRankMate');
  assert.equal(backRank?.puzzleTheme, 'backRankMate');
  assert.equal(backRank?.refutationSan, 'Rd1#');

  const allowsMate = explainMistake({
    ...base,
    fenAfter: '6k1/7r/8/8/8/6q1/8/7K b - - 0 1',
    afterPvUci: ['h7h1'],
    best1: { cp: 0 },
    played: { mate: -1 },
    classification: 'Blunder',
  });
  assert.equal(allowsMate?.motif, 'allowsMate');
  assert.equal(allowsMate?.puzzleTheme, 'mate');

  const fork = explainMistake({
    ...base,
    fenAfter: '4k3/8/8/8/3n4/8/8/R3K3 b - - 0 1',
    afterPvUci: ['d4c2'],
    best1: { cp: 0 },
    played: { cp: -500 },
    classification: 'Blunder',
  });
  assert.equal(fork?.motif, 'fork');
  assert.equal(fork?.puzzleTheme, 'fork');
  assert.ok(fork?.targetSquares?.includes('e1'));
  assert.ok(fork?.targetSquares?.includes('a1'));

  const pin = explainMistake({
    ...base,
    fenAfter: '4k3/4b3/8/8/8/8/3Q4/4K3 b - - 0 1',
    afterPvUci: ['e7b4'],
    best1: { cp: 0 },
    played: { cp: -600 },
    classification: 'Blunder',
  });
  assert.equal(pin?.motif, 'pin');
  assert.equal(pin?.puzzleTheme, 'pin');
  assert.deepEqual(pin?.targetSquares, ['d2', 'e1']);

  const skewer = explainMistake({
    ...base,
    fenAfter: '6k1/4b3/8/8/8/8/3K4/4Q3 b - - 0 1',
    afterPvUci: ['e7b4'],
    best1: { cp: 0 },
    played: { cp: -800 },
    classification: 'Blunder',
  });
  assert.equal(skewer?.motif, 'skewer');
  assert.equal(skewer?.puzzleTheme, 'skewer');
  assert.deepEqual(skewer?.targetSquares, ['d2', 'e1']);

  const trapped = explainMistake({
    ...base,
    fenAfter: '4k3/8/6B1/8/8/8/8/4K3 b - - 0 1',
    playedUci: 'h7g6',
    seeLossOnTarget: 3,
    wasTrapped: true,
    classification: 'Blunder',
  });
  assert.equal(trapped?.motif, 'trappedPiece');
  assert.equal(trapped?.puzzleTheme, 'trappedPiece');

  const hanging = explainMistake({
    ...base,
    fenAfter: '4k3/8/8/8/8/5N2/8/4K3 b - - 0 1',
    playedUci: 'g1f3',
    seeLossOnTarget: 3,
    wasTrapped: false,
    classification: 'Blunder',
  });
  assert.equal(hanging?.motif, 'hangingPiece');
  assert.equal(hanging?.puzzleTheme, 'hangingPiece');

  const endgame = explainMistake({
    ...base,
    fenBefore: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1',
    fenAfter: '4k3/8/8/8/4P3/8/8/4K3 b - - 0 1',
    afterPvUci: ['e8d7'],
    classification: 'Mistake',
  });
  assert.equal(endgame?.motif, 'endgameTechnique');
  assert.equal(endgame?.puzzleTheme, 'endgame');

  for (const [prefix,played,best,motif] of [
    ['e4 e5','Qh5','Nf3','development'],
    ['e4 e5 Nf3 Nc6 Bc4 Bc5','d3','O-O','kingSafety'],
    ['e4 e5 Nf3 Bb4 Nc3 Bxc3','dxc3','bxc3','doubledPawns'],
  ]) {
    const board=new Chess();
    for(const san of prefix.split(' ')) board.move(san);
    const fenBefore=board.fen();
    const bestMoveUci=new Chess(fenBefore).move(best).lan;
    const playedUci=board.move(played).lan;
    const note=explainMistake({...base,fenBefore,fenAfter:board.fen(),playedSan:played,playedUci,
      bestMoveUci,bestMoveSan:best,classification:'Mistake'});
    assert.equal(note.motif,motif);
    assert.ok(note.textEn.includes(best) && note.textTr.includes(best));
  }
  const positional = explainMistake({
    ...base,
    classification: 'Inaccuracy',
  });
  assert.equal(positional?.motif, 'positional');
  assert.equal(positional?.puzzleTheme, 'advantage');
});

test('computePersonalInsights and buildWeeklyPuzzlePlan aggregate blind spots, phases, time trouble, and openings', () => {
  const sampleGames = [
    {
      id: 'g1',
      source: 'lichess',
      date: '2026-12-01T10:00:00.000Z',
      roomCode: 'LICHESS',
      whiteName: 'Ahmet',
      blackName: 'Rival1',
      result: '1-0',
      opening: 'C50 Italian Game',
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4',
      whiteAccuracy: 86.2,
      blackAccuracy: 74.1,
      analysisSummary: {
        analyzedAt: '2026-12-01T10:05:00.000Z',
        depth: 12,
        whiteAccuracy: 86.2,
        blackAccuracy: 74.1,
        whiteAcpl: 24,
        blackAcpl: 55,
        phaseAccuracy: {
          opening: { w: 92, b: 80 },
          middlegame: { w: 85, b: 72 },
          endgame: { w: 68, b: 60 },
        },
        classCounts: { w: {}, b: {} },
        openingEco: 'C50',
        openingName: 'Italian Game',
        mistakes: [
          {
            ply: 15,
            color: 'w',
            phase: 'middlegame',
            classification: 'Blunder',
            motif: 'fork',
            puzzleTheme: 'fork',
            winDrop: 25,
            cpLoss: 300,
            clockSec: 18,
            fenBefore: '8/8/8/8/8/8/8/8 w - - 0 1',
            playedSan: 'Nf3',
            bestMoveUci: 'd2d4',
            bestMoveSan: 'd4',
          },
          {
            ply: 24,
            color: 'b',
            phase: 'middlegame',
            classification: 'Blunder',
            motif: 'pin',
            puzzleTheme: 'pin',
            winDrop: 30,
            cpLoss: 350,
            fenBefore: '8/8/8/8/8/8/8/8 b - - 0 1',
            playedSan: 'Qc7',
            bestMoveUci: 'e7e6',
            bestMoveSan: 'Qe6',
          },
        ],
        timePressureStats: {
          lowClockMoves: { w: 4, b: 2 },
          lowClockMistakes: { w: 2, b: 1 },
          normalMoves: { w: 20, b: 18 },
          normalMistakes: { w: 2, b: 3 },
        },
      },
    },
    {
      id: 'g2',
      source: 'chesscom',
      date: '2026-12-02T12:00:00.000Z',
      roomCode: 'CHESSCOM',
      whiteName: 'Rival2',
      blackName: 'Ahmet',
      result: '0-1',
      opening: 'B20 Sicilian Defense',
      pgn: '1. e4 c5',
      whiteAccuracy: 71.0,
      blackAccuracy: 91.0,
      analysisSummary: {
        analyzedAt: '2026-12-02T12:05:00.000Z',
        depth: 12,
        whiteAccuracy: 71.0,
        blackAccuracy: 91.0,
        whiteAcpl: 60,
        blackAcpl: 18,
        phaseAccuracy: {
          opening: { w: 78, b: 94 },
          middlegame: { w: 70, b: 90 },
          endgame: { w: 65, b: 84 },
        },
        classCounts: { w: {}, b: {} },
        openingEco: 'B20',
        openingName: 'Sicilian Defense',
        mistakes: [
          {
            ply: 18,
            color: 'b',
            phase: 'middlegame',
            classification: 'Mistake',
            motif: 'fork',
            puzzleTheme: 'fork',
            winDrop: 12,
            cpLoss: 140,
            fenBefore: '8/8/8/8/8/8/8/8 b - - 0 1',
            playedSan: 'Be7',
            bestMoveUci: 'd7d5',
            bestMoveSan: 'd5',
          },
        ],
      },
    },
  ];

  const report = computePersonalInsights(sampleGames, ['ahmet']);
  assert.equal(report.totalGames, 2);
  assert.equal(report.analyzedGames, 2);
  assert.equal(report.unanalyzedGames, 0);
  assert.equal(report.avgAccuracy, 88.6);
  assert.equal(report.accuracyTrend.length, 2);
  assert.equal(report.weakestPhase, 'endgame');
  assert.equal(report.topMistakeMotifs[0].motif, 'fork');
  assert.equal(report.topMistakeMotifs[0].count, 2);
  assert.equal(report.timePressure.lowClockMoves, 4);
  assert.equal(report.timePressure.lowClockRate, 50);
  assert.equal(report.timePressure.normalRate, 10);
  assert.equal(report.timePressure.multiplier, 5);
  assert.equal(report.openingsWhite[0].eco, 'C50');
  assert.equal(report.openingsWhite[0].winRate, 100);
  assert.equal(report.openingsBlack[0].eco, 'B20');

  const plan = buildWeeklyPuzzlePlan(report, '2026-12-13');
  assert.equal(plan.days.length, 7);
  assert.equal(plan.days[0].dateIso, '2026-12-13');
  assert.equal(plan.days[0].theme, 'fork');
  assert.equal(plan.days[6].theme, 'endgame');
  assert.equal(plan.days[0].targetCount, 5);
});

test('SM-2 repertoire scheduling, PGN import, and prep deviation detection work end-to-end', () => {
  const baseCard = createRepertoireEntry({
    color: 'w',
    fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    uci: 'e2e4',
    san: 'e4',
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    openingName: 'B20 Sicilian',
    nowMs: 1_000_000,
  });

  const r1 = reviewSm2Card(baseCard, 4, 1_000_000);
  assert.equal(r1.repetitions, 1);
  assert.equal(r1.intervalDays, 1);

  const r2 = reviewSm2Card(r1, 4, 2_000_000);
  assert.equal(r2.repetitions, 2);
  assert.equal(r2.intervalDays, 6);

  const r3 = reviewSm2Card(r2, 5, 3_000_000);
  assert.equal(r3.repetitions, 3);
  assert.ok(r3.intervalDays >= 14);
  assert.ok(r3.easeFactor > 2.5);

  const lapsed = reviewSm2Card(r3, 0, 4_000_000);
  assert.equal(lapsed.repetitions, 0);
  assert.equal(lapsed.intervalDays, 1);
  assert.equal(lapsed.lapses, 1);
  assert.ok(lapsed.easeFactor >= 1.3);

  const rep = importPgnIntoRepertoire('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', 'w', 10, 'Ruy Lopez');
  assert.equal(rep.length, 3);
  assert.deepEqual(
    rep.map((c) => c.san),
    ['e4', 'Nf3', 'Bb5']
  );

  assert.equal(findPrepDeviation('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', rep, 'w'), null);

  const userDev = findPrepDeviation('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5', rep, 'w');
  assert.equal(userDev?.whoDeviated, 'user');
  assert.equal(userDev?.expectedSan, 'Bb5');
  assert.equal(userDev?.playedSan, 'Bc4');
  assert.equal(userDev?.ply, 5);

  const oppNovelty = findPrepDeviation('1. e4 c5 2. Nf3 d6', rep, 'w');
  assert.equal(oppNovelty?.whoDeviated, 'opponent');
});

test('all 110 ENDGAME_LESSONS have unique IDs, valid FENs, turn equality, non-adjacent kings, and legal moves', () => {
  assert.equal(ENDGAME_LESSONS.length, 110);
  const seenIds = new Set();

  for (const lesson of ENDGAME_LESSONS) {
    assert.equal(seenIds.has(lesson.id), false, `Duplicate lesson id ${lesson.id}`);
    seenIds.add(lesson.id);

    const chess = new Chess(lesson.fen);
    assert.equal(chess.turn(), lesson.playerColor, `Turn mismatch in ${lesson.id}`);
    assert.equal(chess.isGameOver(), false, `Lesson already over: ${lesson.id}`);
    assert.ok(chess.moves().length > 0, `No legal moves in ${lesson.id}`);

    let wKing = null;
    let bKing = null;
    const files = 'abcdefgh';
    for (const row of chess.board()) {
      for (const piece of row) {
        if (piece?.type === 'k') {
          const coord = {
            sq: piece.square,
            f: files.indexOf(piece.square[0]),
            r: Number(piece.square[1]) - 1,
          };
          if (piece.color === 'w') wKing = coord;
          else bKing = coord;
        }
      }
    }
    assert.ok(wKing && bKing, `Missing king in ${lesson.id}`);
    const dist = Math.max(Math.abs(wKing.f - bKing.f), Math.abs(wKing.r - bKing.r));
    assert.ok(dist > 1, `Kings adjacent in ${lesson.id}`);
    const oppKingSq = lesson.playerColor === 'w' ? bKing.sq : wKing.sq;
    assert.equal(
      chess.isAttacked(oppKingSq, lesson.playerColor),
      false,
      `Opponent king in check in ${lesson.id}`
    );
  }
});

test('Insights, openings and lessons routes round-trip', () => {
  for (const [path, expectedKind] of [
    ['/insights', 'insights'],
    ['/openings', 'openings'],
    ['/lessons', 'lessons'],
  ]) {
    assert.equal(parseRoutePath(path).screenKind, expectedKind);
    assert.equal(screenToPath({ kind: expectedKind }, 'play'), path);
  }
});

test('fetchWsTicketWithRetry succeeds on 200, retries once with rotated token after 401, and never retries on 403', async () => {
  // 1. First attempt succeeds directly
  const okCalls = [];
  const resOk = await fetchWsTicketWithRetry({
    apiUrl: 'https://worker.example',
    getCurrentToken: () => 'tok_1',
    getStoredToken: () => 'tok_1',
    fetchTicket: async (_url, tok) => {
      okCalls.push(tok);
      return { ok: true, status: 200, ticket: 'wst-direct' };
    },
  });
  assert.deepEqual(okCalls, ['tok_1']);
  assert.equal(resOk.ok, true);
  assert.equal(resOk.ticket, 'wst-direct');

  // 2. 401 on stale token -> retries once using rotated token from storage/ref
  let currentTok = 'tok_stale';
  let storedTok = 'tok_stale';
  const retryCalls = [];
  const resRetry = await fetchWsTicketWithRetry({
    apiUrl: 'https://worker.example',
    getCurrentToken: () => currentTok,
    getStoredToken: () => storedTok,
    fetchTicket: async (_url, tok) => {
      retryCalls.push(tok);
      if (tok === 'tok_stale') {
        // Simulate concurrent refresh updating storage/ref mid-flight
        storedTok = 'tok_fresh';
        return { ok: false, status: 401, error: 'Oturum geçersiz.' };
      }
      return { ok: true, status: 200, ticket: 'wst-rotated' };
    },
  });
  assert.deepEqual(retryCalls, ['tok_stale', 'tok_fresh']);
  assert.equal(resRetry.ok, true);
  assert.equal(resRetry.ticket, 'wst-rotated');

  // 3. 403 banned -> must not retry even if token changes
  const banCalls = [];
  currentTok = 'tok_a';
  storedTok = 'tok_b';
  const resBanned = await fetchWsTicketWithRetry({
    apiUrl: 'https://worker.example',
    getCurrentToken: () => currentTok,
    getStoredToken: () => storedTok,
    fetchTicket: async (_url, tok) => {
      banCalls.push(tok);
      return { ok: false, status: 403, error: 'Banned' };
    },
  });
  assert.deepEqual(banCalls, ['tok_a']);
  assert.equal(resBanned.ok, false);
  assert.equal(resBanned.status, 403);
});

test('scoreAndSampleMaiaCandidates applies trait weights, skips illegal candidates, and selects top score at low temperature', () => {
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const lowTempTraits = {
    temperature: 0.05,
    topP: 0.9,
    aggression: 0,
    tradeBias: 0,
    checkBias: 0,
    solidity: 0,
    winWeight: 0,
  };

  // Skips illegal candidate e7e5 for white and selects legal e2e4 over g1f3
  const pick = scoreAndSampleMaiaCandidates({
    fen: startFen,
    candidates: [
      { uci: 'e7e5', probability: 0.95, winProbability: 0.55 },
      { uci: 'e2e4', probability: 0.6, winProbability: 0.52 },
      { uci: 'g1f3', probability: 0.25, winProbability: 0.5 },
    ],
    bestMove: 'd2d4',
    winProbability: 0.52,
    traits: lowTempTraits,
  });
  assert.deepEqual(pick, { uci: 'e2e4', winProb: 0.52 });

  // Castling solidity trait boosts O-O above nearly equal probability quiet move
  const castleFen = 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  const castlePick = scoreAndSampleMaiaCandidates({
    fen: castleFen,
    candidates: [
      { uci: 'd2d3', probability: 0.42, winProbability: 0.5 },
      { uci: 'e1g1', probability: 0.35, winProbability: 0.5 },
    ],
    bestMove: 'd2d3',
    winProbability: 0.5,
    traits: { ...lowTempTraits, solidity: 0.8 },
  });
  assert.equal(castlePick?.uci, 'e1g1');
});

test('computePlayerAnalytics matches players by handle when public game records omit userId', () => {
  const gamesWithoutUserIds = [
    {
      id: 'g1',
      roomCode: '',
      date: '2026-12-14T00:00:00Z',
      white: { name: 'Ali', handle: 'Ali#1001' },
      black: { name: 'Veli', handle: 'Veli#2002' },
      result: '1-0',
      termination: 'checkmate',
      timeControl: { initialMs: 300_000, incrementMs: 3_000 },
      opening: 'C20 King Pawn Game',
      pgn: '1. e4 e5 1-0',
      whiteAccuracy: 92,
      blackAccuracy: 80,
    },
    {
      id: 'g2',
      roomCode: '',
      date: '2026-12-14T00:10:00Z',
      white: { name: 'Ayse', handle: 'Ayse#3003' },
      black: { name: 'Ali', handle: 'Ali#1001' },
      result: '1/2-1/2',
      termination: 'agreement',
      timeControl: { initialMs: 300_000, incrementMs: 3_000 },
      opening: 'B20 Sicilian Defense',
      pgn: '1. e4 c5 1/2-1/2',
      whiteAccuracy: 85,
      blackAccuracy: 88,
    },
  ];

  const stats = computePlayerAnalytics({ handle: 'ali#1001' }, gamesWithoutUserIds);
  assert.equal(stats.totalGames, 2);
  assert.equal(stats.white.wins, 1);
  assert.equal(stats.black.draws, 1);
  assert.equal(stats.avgAccuracy, 90);
});

test('getWorkerApiUrl and getWorkerWsUrl use the public host on both production domains', () => {
  const origWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: {
        location: {
          origin: 'https://cloudchess.online',
          hostname: 'cloudchess.online',
        },
      },
    });
    assert.equal(getWorkerApiUrl(), 'https://cloudchess.online');
    assert.equal(getWorkerWsUrl(), 'wss://cloudchess.online');
    globalThis.window.location = { hostname: 'www.cloudchess.online', origin: 'https://www.cloudchess.online' };
    assert.equal(getWorkerApiUrl(), 'https://www.cloudchess.online');
    assert.equal(getWorkerWsUrl(), 'wss://www.cloudchess.online');

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: {
        location: {
          origin: 'http://localhost:5173',
          hostname: 'localhost',
        },
      },
    });
    assert.equal(getWorkerApiUrl(), 'http://127.0.0.1:8787');
    assert.equal(getWorkerWsUrl(), 'ws://127.0.0.1:8787');
  } finally {
    if (origWindowDesc) {
      Object.defineProperty(globalThis, 'window', origWindowDesc);
    } else {
      delete globalThis.window;
    }
  }
});










function useTestStorage(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      removeItem: (key) => values.delete(key),
      setItem: (key, value) => values.set(key, String(value)),
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
}

test('local-only analysis never queries or reuses a cloud evaluation', async (t) => {
  useTestStorage(t);
  const request = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ depth: 16, pvs: [{ cp: 12, moves: 'e2e4' }] })
  );
  const fen = new Chess().fen();
  setCloudAnalysisEnabled(false);
  assert.equal(cloudAnalysisEnabled(), false);
  assert.equal(await fetchLichessCloudEval(fen, 1), null);
  assert.equal(request.mock.callCount(), 0);
  setCloudAnalysisEnabled(true);
  assert.equal((await fetchLichessCloudEval(fen, 1)).source, 'cloud');
  setCloudAnalysisEnabled(false);
  assert.equal(await fetchLichessCloudEval(fen, 1), null);
  assert.equal(request.mock.callCount(), 1);
});

test('review excludes unidentified and study games and trains only the selected side', () => {
  const game = {
    id: 'manual', source: 'pgn', whiteName: 'A', blackName: 'B',
    whiteAccuracy: 95.1, blackAccuracy: 18.9, result: '1-0',
  };
  assert.equal(computePersonalInsights([game]).totalGames, 0);
  assert.equal(computePersonalInsights([game], ['A', 'B']).avgAccuracy, null);
  assert.equal(computePersonalInsights([{ ...game, userColor: null }], ['A']).avgAccuracy, null);
  assert.equal(computePersonalInsights([{ ...game, userColor: 'b' }], ['A']).avgAccuracy, 18.9);
  assert.equal(computePersonalInsights([game], ['A']).avgAccuracy, 95.1);
  const moves = [
    { color: 'b', classification: 'Blunder', bestMoveUci: 'g7g6' },
    { color: 'w', classification: 'Mistake', bestMoveUci: 'd1h5' },
    { color: 'b', classification: 'Miss', bestMoveUci: '' },
    { color: 'b', classification: 'Best', bestMoveUci: 'e7e5' },
  ];
  assert.deepEqual(trainableMoves(moves, 'b'), [moves[0]]);
  assert.deepEqual(trainableMoves(moves, 'w'), [moves[1]]);
  assert.deepEqual(trainableMoves(moves, null), moves.slice(0, 2));
});

test('time pressure multiplier requires comparable data and a nonzero baseline', () => {
  const stats = (lowMoves, normalMistakes) => computePersonalInsights([{
    id: 'clock', userColor: 'w',
    analysisSummary: {
      mistakes: [],
      timePressureStats: {
        lowClockMoves: { w: lowMoves }, lowClockMistakes: { w: 1 },
        normalMoves: { w: 20 }, normalMistakes: { w: normalMistakes },
      },
    },
  }]).timePressure;
  assert.equal(stats(1, 0).multiplier, null);
  assert.equal(stats(4, 0).multiplier, null);
  assert.equal(stats(1, 2).multiplier, null);
  assert.equal(stats(4, 2).multiplier, 2.5);
});

test('weekly progress credits only today’s matching theme and caps it at the target', (t) => {
  useTestStorage(t);
  const plan = loadOrCreateWeeklyPlan(computePersonalInsights([]));
  for (const themes of [[], ['deflection'], [plan.days[1].theme]]) {
    assert.deepEqual(recordWeeklyPlanPuzzleSolved(themes), plan);
  }
  for (let i = 0; i < 7; i++) {
    const result = recordWeeklyPlanPuzzleSolved([plan.days[0].theme, plan.days[1].theme]);
    assert.equal(result.days[0].completedCount, Math.min(i + 1, 5));
    assert.deepEqual(result.days.slice(1), plan.days.slice(1));
  }
});

test('weekly starter plan adapts to analysis while preserving work already started', (t) => {
  useTestStorage(t);
  const starter = computePersonalInsights([]);
  loadOrCreateWeeklyPlan(starter);
  recordWeeklyPlanPuzzleSolved(['fork']);
  const report = { ...starter, topMistakeMotifs: [{ puzzleTheme: 'deflection' }, { puzzleTheme: 'skewer' }] };
  const plan = loadOrCreateWeeklyPlan(report);
  assert.equal(plan.personalized, true);
  assert.equal(plan.days[0].theme, 'fork');
  assert.equal(plan.days[0].completedCount, 1);
  assert.equal(plan.days[1].theme, 'skewer');
  assert.equal(plan.days[3].theme, 'deflection');
  assert.deepEqual(loadOrCreateWeeklyPlan(starter), plan);
});

test('Google sign-in uses the configured redirect, PKCE and Google subject, rejects untrusted origins', async (t) => {
  const { googleIdentity } = await import('../worker/src/account.ts');
  const origin = 'https://cloudchess.online';
  const config = { ALLOWED_ORIGINS: origin, GOOGLE_CLIENT_ID: 'test-id', GOOGLE_CLIENT_SECRET: 'test-secret' };
  const form = { googleCode: 'example-code', verifier: 'a'.repeat(43) };
  const mock = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      assert.equal(options.body.get('redirect_uri'), origin + '/');
      assert.equal(options.body.get('code_verifier'), form.verifier);
      assert.equal(options.body.get('client_id'), config.GOOGLE_CLIENT_ID);
      return Response.json({ access_token: 'mock-token' });
    }
    assert.equal(url, 'https://openidconnect.googleapis.com/v1/userinfo');
    assert.equal(options.headers.Authorization, 'Bearer mock-token');
    return Response.json({ sub: 'subject123', given_name: 'Aslı' });
  });
  assert.equal(await googleIdentity(config, 'https://example.org', form), null);
  assert.equal(await googleIdentity(config, origin, { ...form, verifier: '' }), null);
  assert.equal(mock.mock.callCount(), 0);
  assert.deepEqual(await googleIdentity(config, origin, form), { key: 'google:subject123', username: 'Aslı' });
  mock.mock.mockImplementation(async () => Response.json({}, { status: 401 }));
  assert.equal(await googleIdentity(config, origin, form), null);
});

test('Google Identity Services checks issuer, signature, expiry and authorized audience', async () => {
  const { SignJWT, generateKeyPair } = await import('jose');
  const { verifyGoogleCredential } = await import('../worker/src/account.ts');
  const pair = await generateKeyPair('RS256');
  const client = '1234-test.apps.googleusercontent.com';
  const key = async () => pair.publicKey;
  const sign = (issuer = 'https://accounts.google.com', expires = '2m') =>
    new SignJWT({ given_name: 'Ada' }).setSubject('10000001').setIssuedAt().setExpirationTime(expires)
      .setIssuer(issuer).setAudience(client).setProtectedHeader({ alg: 'RS256' }).sign(pair.privateKey);
  const token = await sign();
  assert.deepEqual(await verifyGoogleCredential(token, client, key), { key: 'google:10000001', username: 'Ada' });
  await assert.rejects(verifyGoogleCredential(token, 'other', key));
  await assert.rejects(verifyGoogleCredential(await sign('https://example.org'), client, key));
  await assert.rejects(verifyGoogleCredential(await sign(undefined, '-1h'), client, key));
  const other = await generateKeyPair('RS256');
  await assert.rejects(verifyGoogleCredential(token, client, async () => other.publicKey));
});

import {
  clearLichessSession, completeLichessOAuthCallback, hasPendingLichessOAuth, loadLichessSession,
  removePersistentLichessKeys, startLichessOAuth, EXPLORER_PAT_KEY,
} from '../web/src/lichess/auth.ts';
import { readNdjson, streamLichessEvents } from '../web/src/lichess/boardApi.ts';

test('Lichess login is bound to the tab, original path, one-use state and expiry', async t => {
  const previous = globalThis.window;
  t.after(() => { if (previous) globalThis.window = previous; else delete globalThis.window; });
  const storage = () => {
    const values = new Map();
    return {getItem:key=>values.get(key) ?? null, setItem:(key,value)=>values.set(key,value), removeItem:key=>values.delete(key)};
  };
  let redirect;
  const location = {origin:'https://cloudchess.online', pathname:'/lichess', assign:url=>{redirect=new URL(url);}};
  const localStorage = storage(), sessionStorage = storage();
  globalThis.window = {location,localStorage,sessionStorage,dispatchEvent:()=>true};
  const legacy = 'cloudchess_lichess_session_v1';
  localStorage.setItem(legacy,'old');
  localStorage.setItem(EXPLORER_PAT_KEY,'old');
  removePersistentLichessKeys();
  assert.equal(localStorage.getItem(legacy),null);
  assert.equal(localStorage.getItem(EXPLORER_PAT_KEY),null);
  const request = t.mock.method(globalThis,'fetch',async (url,init) => {
    assert.equal(init.redirect,'error');
    assert.equal(init.credentials,'omit');
    if (url === 'https://lichess.org/api/token') return Response.json({access_token:'test-only'});
    assert.equal(url,'https://lichess.org/api/account');
    return Response.json({id:'local_test',username:'Local_Test',email:'test@example.invalid'});
  });
  await startLichessOAuth();
  const state = redirect.searchParams.get('state');
  assert.equal(hasPendingLichessOAuth(state),true);
  await assert.rejects(completeLichessOAuthCallback('code','invalid'),/INVALID/);
  location.pathname='/';
  await assert.rejects(completeLichessOAuthCallback('code',state),/INVALID/);
  location.pathname='/lichess';
  assert.equal(request.mock.callCount(),0);
  await completeLichessOAuthCallback('code',state);
  assert.equal(loadLichessSession().account.id,'local_test');
  assert.equal(loadLichessSession().account.email,undefined);
  assert.equal(localStorage.getItem(legacy),null);
  await assert.rejects(completeLichessOAuthCallback('code',state),/MISSING/);
  sessionStorage.setItem(EXPLORER_PAT_KEY,'test-only');
  clearLichessSession();
  assert.equal(loadLichessSession(),null);
  assert.equal(sessionStorage.getItem(EXPLORER_PAT_KEY),null);
  await startLichessOAuth();
  const now=Date.now();
  t.mock.method(Date,'now',()=>now+16*60000);
  assert.equal(hasPendingLichessOAuth(),false);
  await assert.rejects(completeLichessOAuthCallback('code',redirect.searchParams.get('state')),/INVALID/);
  assert.equal(request.mock.callCount(),2);
});

test('Lichess stream handles split UTF-8, limits line size and stops immediately on cancel', async () => {
  const body = new Response('{"name":"şah"}\ninvalid\n{"name":"vezir"}').body;
  const ac = new AbortController();
  const seen=[];
  await assert.rejects(readNdjson(body,event=>{seen.push(event);ac.abort()},ac.signal),{name:'AbortError'});
  assert.deepEqual(seen,[{name:'şah'}]);
  const split = new ReadableStream({start(c){
    const bytes = new TextEncoder().encode('{"name":"şah"}\r\n\n{"last":true}');
    c.enqueue(bytes.slice(0,10)); c.enqueue(bytes.slice(10)); c.close();
  }});
  const events=[];
  await readNdjson(split,e=>events.push(e),new AbortController().signal);
  assert.deepEqual(events,[{name:'şah'},{last:true}]);
  await assert.rejects(readNdjson(new Response('a'.repeat(524289)).body,()=>{},new AbortController().signal),/too large/);
});

test('Lichess events open only after success and honor the rate limit', async t => {
  const request = t.mock.method(globalThis,'fetch',async () => new Response('',{status:429,headers:{'Retry-After':'90'}}));
  const signal=new AbortController().signal;
  let opened=false;
  await assert.rejects(streamNdjson('https://example.invalid/api/stream/event','test',()=>{},signal),/destination/);
  assert.equal(request.mock.callCount(),0);
  await assert.rejects(streamLichessEvents('test',()=>{},signal,()=>{opened=true}),
    e=>e instanceof LichessApiError && e.retryAfterMs===90000);
  assert.equal(opened,false);
  assert.equal(new LichessApiError('busy',429).retryAfterMs,60000);
});

test('Lichess analysis accepts SAN exports and UCI streams with the same player names and result', () => {
  const metadata = {gameId:'Abcd1234xxxx',whiteName:'Blue',blackName:'Red',result:'0-1'};
  const san = buildLichessAnalysisPgn({...metadata,moves:'e4 e5 Nf3 Nc6'});
  const uci = buildLichessAnalysisPgn({...metadata,moves:'e2e4 e7e5 g1f3 b8c6'});
  assert.equal(uci,san);
  const loaded = new Chess();
  loaded.loadPgn(uci);
  assert.equal(loaded.getHeaders().Site,'https://lichess.org/Abcd1234');
  assert.equal(loaded.getHeaders().Result,'0-1');
  assert.equal(loaded.getHeaders().Black,'Red');
  assert.deepEqual(loaded.history(),['e4','e5','Nf3','Nc6']);
  assert.equal(buildLichessAnalysisPgn({...metadata,moves:'e4 invalid'}),'');
});

import { queryOfflineEcoMoves, queryMyGamesExplorer } from '../web/src/utils/openingExplorer.ts';

test('offline explorer uses legal successor positions and isolates cached results', async (t) => {
  const board = new Chess();
  const root = board.fen();
  const after = board.move('e4').after.split(' ').slice(0, 4).join(' ');
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({ [after]: { eco: 'B00', name: 'King pawn' } }),
  }));
  const first = await queryOfflineEcoMoves(root);
  assert.deepEqual(first.moves.map(m => m.uci), ['e2e4']);
  assert.equal(first.moves[0].total, 0);
  first.moves[0].san = 'edited';
  assert.equal((await queryOfflineEcoMoves(root)).moves[0].san, 'e4');
  assert.deepEqual((await queryOfflineEcoMoves('bad fen')).moves, []);
});

test('personal opening index handles filters, same-length PGN edits and result changes', () => {
  const board = new Chess();
  const root = board.fen();
  const game = { id: '1', pgn: '1. e4 e5 *', result: '1-0', userColor: 'w' };
  const games = [game, { ...game, id: '2', userColor: 'b', result: '0-1' }];
  assert.equal(queryMyGamesExplorer(root, games).moves[0].total, 2);
  assert.equal(queryMyGamesExplorer(root, games, 'w').moves[0].total, 1);
  assert.equal(queryMyGamesExplorer(board.move('e4').after, games, 'b').moves[0].san, 'e5');
  assert.equal(queryMyGamesExplorer(root, games).moves[0].white, 1);
  game.result = '0-1';
  assert.equal(queryMyGamesExplorer(root, games).moves[0].black, 2);
  game.pgn = '1. d4 d5 *';
  assert.deepEqual(queryMyGamesExplorer(root, games).moves.map(m => m.san), ['d4', 'e4']);
});

test('Google Identity shares pending requests, clears failed scripts and recovers after a timeout', async () => {
  const { loadIdentity } = await import('../web/src/utils/googleIdentity.ts');
  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  const scripts = [];
  let timeout;
  globalThis.window = {
    setTimeout(fn) { timeout = fn; return 1; },
    clearTimeout() { timeout = undefined; },
  };
  globalThis.document = {
    head: { appendChild(element) { scripts.push(element); } },
    createElement() { return { remove() { this.removed = true; } }; },
  };
  try {
    const first = loadIdentity();
    assert.equal(first, loadIdentity());
    assert.equal(scripts.length, 1);
    scripts[0].onerror();
    await assert.rejects(first);
    assert.ok(scripts[0].removed);
    const stalled = loadIdentity();
    timeout();
    await assert.rejects(stalled);
    assert.ok(scripts[1].removed);
    const third = loadIdentity();
    const id = { initialize() {}, renderButton() {} };
    window.google = { accounts: { id } };
    scripts[2].onload();
    assert.equal(await third, id);
    assert.equal(await loadIdentity(), id);
    assert.equal(scripts.length, 3);
    assert.equal(timeout, undefined);
  } finally {
    if (oldWindow === undefined) delete globalThis.window;
    else globalThis.window = oldWindow;
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  }
});

test('English UI localizes service messages and percentages without changing user content', async () => {
  const { selectLanguage, percent, uiText } = await import('../web/src/i18n/language.ts');
  const { localizeResult, serverMessage } = await import('../web/src/i18n/serverMessages.ts');
  const { formatTimeControl } = await import('../web/src/utils/timeControl.ts');
  try {
    selectLanguage('en');
    assert.equal(uiText('Oyna', 'Play'), 'Play');
    assert.equal(percent(85), '85%');
    assert.equal(formatTimeControl(0,0,1), '1 day/move');
    assert.equal(formatTimeControl(0,0,3), '3 days/move');
    const result = localizeResult({error:'Kurtarma bilgileri geçersiz.', profile:{username:'Oyuncu'}});
    assert.equal(result.error,'Invalid recovery details.');
    assert.equal(result.profile.username,'Oyuncu');
    assert.equal(serverMessage('Çağla ile arkadaş oldunuz!'),'You and Çağla are now friends!');
    assert.equal(serverMessage('Kendi metnim'), 'Kendi metnim');
    selectLanguage('tr');
    assert.equal(serverMessage('Oda bulunamadı.'), 'Oda bulunamadı.');
    assert.equal(percent(85), '%85');
  } finally { selectLanguage('tr'); }
});

test('Every lesson has bilingual plans and a follow-up, with separate stalemate guidance', async () => {
  const { ENDGAME_LESSONS } = await import('../web/src/data/endgameLessons.ts');
  const { lessonGuide } = await import('../web/src/utils/positionGuide.ts');
  const plans = new Set();
  for (const lesson of ENDGAME_LESSONS) {
    const plan = lessonGuide(lesson,lesson.fen,'en',false);
    assert.ok(plan.length > 40, lesson.id);
    assert.doesNotMatch(plan, /[ğşçıöüİ]/);
    assert.notEqual(plan,lessonGuide(lesson,lesson.fen,'tr',false));
    assert.notEqual(plan,lessonGuide(lesson,lesson.fen,'en',true));
    plans.add(plan);
  }
  assert.equal(plans.size,ENDGAME_LESSONS.length);
  assert.match(lessonGuide(ENDGAME_LESSONS[0],'7k/5Q2/6K1/8/8/8/8/8 b - - 0 1','en',false),/Stalemate/);
});

test('Analysis questions distinguish check, mate, draws, material and evaluation sign', async () => {
  const { analysisGuide } = await import('../web/src/utils/positionGuide.ts');
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  assert.match(analysisGuide(start,'en'), /undeveloped/);
  assert.match(analysisGuide(start,'en',{cp:-250}),/Black has/);
  assert.match(analysisGuide(start,'tr',{cp:250}),/Beyaz üstün/);
  assert.match(analysisGuide(start,'en',{mate:4}),/forced mate/);
  assert.match(analysisGuide('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1','en'),/checkmated/);
  assert.match(analysisGuide('7k/8/8/8/8/8/6K1/7R b - - 0 1','en'),/in check/);
  assert.match(analysisGuide('7k/8/8/8/8/8/6K1/8 b - - 0 1','en'),/material/);
});

test('Background notifications use the selected language and preserve player and event names', async () => {
  const { readFile } = await import('node:fs/promises');
  const { runInNewContext } = await import('node:vm');
  const source = await readFile(new URL('../web/public/push-sw.js', import.meta.url),'utf8');
  let lang = 'en';
  let result;
  const handlers = {};
  runInNewContext(source, {
    self: {
      addEventListener(type, fn) { handlers[type] = fn; },
      registration: { showNotification(title, options) { result = [title, options.body]; } },
    },
    caches: { match: async () => new Response(lang) },
  });
  const send = (title,body) => handlers.push({data:{json:()=>({title,body})},waitUntil(p){ result = p; }});
  send('Maç Daveti','Çağla seni satranç maçına davet etti!');
  await result;
  assert.deepEqual(result,['Game invitation','Çağla challenged you to a game!']);
  send('Turnuva Maçı Başladı','İzmir — Siyah taşlarla oynuyorsun');
  await result;
  assert.deepEqual(result,['Tournament game started','İzmir — you play Black']);
  lang = 'tr';
  send('Maç Daveti','Çağla seni satranç maçına davet etti!');
  await result;
  assert.deepEqual(result,['Maç Daveti','Çağla seni satranç maçına davet etti!']);
});

test('Common ECO opening names localize for the Turkish UI', async () => {
  const { localizeOpeningName, localizeOpeningLabel } = await import('../web/src/utils/openingStudy.ts');
  assert.equal(localizeOpeningName("King's Pawn Game", false), 'Şah Piyonu Açılışı');
  assert.equal(localizeOpeningName("Queen's Pawn Game", false), 'Vezir Piyonu Açılışı');
  assert.equal(localizeOpeningName('Zukertort Opening', false), 'Zukertort Açılışı');
  assert.equal(localizeOpeningName('Sicilian Defense: Najdorf Variation', false), 'Sicilya Savunması: Najdorf Variation');
  assert.equal(localizeOpeningName("King's Pawn Game", true), "King's Pawn Game");
  assert.equal(localizeOpeningLabel("B00 King's Pawn Game", false), 'B00 Şah Piyonu Açılışı');
});

test('Opening search ranks families, matches Turkish aliases and preserves move order', async () => {
  const { openingIndex, searchLines, replayLine, notation, continuations } = await import('../web/src/utils/openingStudy.ts');
  const index = openingIndex({
    a: { eco:'C42', name:"Petrov's Defense: Italian Variation", line:'e4 e5 Nf3 Nf6 Bc4' },
    b: { eco:'C50', name:'Italian Game', line:'e4 e5 Nf3 Nc6 Bc4' },
    c: { eco:'B20', name:'Sicilian Defense', line:'e4 c5' },
    d: { eco:'B90', name:'Sicilian Defense: Najdorf Variation', line:'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6' },
    old: { eco:'A00', name:'Legacy record' },
  });
  assert.equal(searchLines(index,'Italian')[0].eco,'C50');
  assert.equal(searchLines(index,'italyan')[0].eco,'C50');
  assert.equal(searchLines(index,'SİCİLYA')[0].eco,'B20');
  assert.equal(searchLines(index,'1. e4 c5 2. Nf3')[0].eco,'B90');
  assert.equal(searchLines(index,'c5 e4').length,0);
  assert.equal(searchLines(index,'  ').length,0);
  const steps = replayLine(searchLines(index,'B90')[0].line);
  const board = new Chess();
  board.loadPgn(notation(steps.map(m => m.san)) + ' *');
  assert.equal(steps.at(-1).fenAfter,board.fen());
  assert.equal(steps.at(-1).uci,'a7a6');
  assert.equal(continuations(index,['e4']).get('c5'),2);
  assert.equal(continuations(index,['e4','c5']).get('Nf3'),1);
  assert.throws(() => replayLine('e4 e4'));
});

test('Explorer scores follow the side to move and rounded bars always add up', async () => {
  const { resultWidths, scoreFor } = await import('../web/src/utils/openingStudy.ts');
  const counts = { white:6, draws:2, black:2 };
  assert.equal(scoreFor(counts,'w'),0.7);
  assert.equal(scoreFor(counts,'b'),0.3);
  assert.deepEqual(resultWidths({white:0,draws:0,black:0}),[0,0,0]);
  for (let white=1;white<80;white++) {
    const bars = resultWidths({white,draws:7,black:5});
    assert.equal(bars.reduce((a,b)=>a+b),100);
    assert.ok(bars.every(n => n >= 0));
  }
});

test('Personal explorer counts a game once, excludes unfinished records and keeps opponent replies', () => {
  const board = new Chess();
  const games = [
    { pgn:'1. Nf3 Nf6 2. Ng1 Ng8 3. e4 e5 *', result:'1-0', userColor:'w' },
    { pgn:'1. d4 d5 *', result:'*', userColor:'w' },
    { pgn:'1. c4 c5 *', result:'1/2-1/2' },
  ];
  assert.deepEqual(queryMyGamesExplorer(board.fen(),games,'w').moves.map(m=>m.san),['Nf3']);
  assert.equal(queryMyGamesExplorer(board.fen(),games).moves.length,2);
  board.move('Nf3');
  assert.equal(queryMyGamesExplorer(board.fen(),games,'w').moves[0].san,'Nf6');
});

import { advanceQueue, attemptGrade, reviewQueue, schedulePosition, Rating } from '../web/src/utils/openingReview.ts';

test('opening review respects hints and timing boundaries', () => {
  assert.equal(attemptGrade(false, true, 100), Rating.Again);
  assert.equal(attemptGrade(true, true, 100), Rating.Hard);
  assert.equal(attemptGrade(true, false, 2499), Rating.Easy);
  assert.equal(attemptGrade(true, false, 2500), Rating.Good);
  assert.equal(attemptGrade(true, false, 8000), Rating.Good);
  assert.equal(attemptGrade(true, false, 8001), Rating.Hard);
});

test('FSRS groups alternative moves, replays context, retries after two and persists dates', () => {
  const now = Date.UTC(2026, 5, 1);
  const line = importPgnIntoRepertoire('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4', 'w', 20, '', now);
  const extra = importPgnIntoRepertoire('1. d4 d5', 'w', 20, '', now);
  const queue = reviewQueue([...line,...extra], now);
  assert.equal(queue.length, 4);
  assert.equal(queue[0].length, 2);
  assert.deepEqual(line[1].leadIn, [line[0].fenBefore, line[0].fenAfter]);
  const missed = schedulePosition(queue[0], Rating.Again, now);
  assert.equal(advanceQueue(queue, missed)[2], missed);
  assert.equal(advanceQueue([missed], missed)[0], missed);
  assert.equal(missed[0].dueAt, missed[1].dueAt);
  assert.equal(reviewQueue(missed, now).length, 0);
  const [next] = schedulePosition(structuredClone(missed), Rating.Good, missed[0].dueAt);
  assert.equal(next.repetitions, 2);
  assert.ok(next.dueAt > missed[0].dueAt);
});

test('FSRS initializes existing SM-2 progress without resetting repetitions', () => {
  const [entry] = importPgnIntoRepertoire('1. e4', 'w');
  const old = reviewSm2Card(entry, 4);
  const [updated] = schedulePosition([old], Rating.Good, old.dueAt);
  assert.equal(updated.repetitions, 2);
  assert.ok(updated.memory.stability > 0);
  assert.ok(updated.dueAt > old.dueAt);
});

import { strongAlternative } from '../web/src/utils/openingReview.ts';
test('Stockfish alternatives require actual scores within half a pawn for either side', () => {
  const lines = [{ cp: -33, pvUci: ['c7c5'] }, { cp: 17, pvUci: ['e7e5'] }];
  assert.equal(strongAlternative(lines, 'e7e5'), true);
  assert.equal(strongAlternative(lines, 'd7d6'), false);
  assert.equal(strongAlternative([{ cp: 33, pvUci: ['e2e4'] }, { cp: -18, pvUci: ['d2d4'] }], 'd2d4'), false);
});

import { practiceFromGames } from '../web/src/utils/gamePractice.ts';

test('personal opening practice groups repeated deviations and respects player identity and alternatives', () => {
  const game = { pgn:'1. d4 d5 2. c4', userColor:'w', result:'0-1', date:'2026-01-01' };
  const book = importPgnIntoRepertoire('1. e4 e5','w');
  const games = [game, {...game,userColor:null}, {...game,result:'*'}, {...game,userColor:'b'}, {...game,pgn:'bad'}, {...game,id:'second'}];
  const {ranked, eligible} = practiceFromGames(games, book, 'w');
  assert.equal(eligible, 2);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].games, 2);
  assert.equal(ranked[0].played, 'd4');
  assert.equal(ranked[0].loss, undefined);
  assert.equal(practiceFromGames(games, book, 'b').ranked.length, 0);
  assert.equal(practiceFromGames(games, [...book,...importPgnIntoRepertoire('1. d4','w')], 'both').ranked.length, 0);
  const studied = schedulePosition(book, Rating.Good, Date.parse('2026-01-02'));
  assert.equal(practiceFromGames(games, studied, 'both').ranked.length, 0);
  assert.equal(practiceFromGames([{...game,date:'2026-01-03'}], studied, 'both').ranked.length, 1);
});

test('opening practice checks saved analysis against the actual position and validates the engine move', () => {
  const pgn = '1. e4 f6 2. d4';
  const [black] = importPgnIntoRepertoire(pgn,'b');
  const mistake = { ply:2, color:'b', playedSan:'f6', fenBefore:black.fenBefore, bestMoveUci:'c7c5', cpLoss:100 };
  const run = overrides => practiceFromGames([{ pgn, result:'1-0',userColor:'b',
    analysisSummary:{mistakes:[{...mistake,...overrides}]} }], [], 'both').ranked;
  const [position] = run({});
  assert.equal(position.targets[0].san,'c5');
  assert.equal(position.targets[0].leadIn.length,1);
  assert.equal(position.loss,100);
  for (const change of [{cpLoss:99},{color:'w'},{bestMoveUci:'f7f6'},{bestMoveUci:'a7a1'},{ply:26},{fenBefore:black.fenAfter},{playedSan:'e5'}]) {
    assert.deepEqual(run(change),[]);
  }
});

import { buildBranches, practicalChoice, sampleMoves } from '../web/src/utils/practicalBook.ts';
import { explorerUrl } from '../web/src/utils/openingExplorer.ts';

test('rating and speed buckets aggregate legal moves by position, independent of counters', () => {
  const fen = new Chess().fen();
  const root = fen.split(' ').slice(0,4).join(' ');
  const book = {positions:{[root]: { e2e4:[0,8,39,12,40,6,41,3,81,4], d2d4:[0,1], e2e6:[39,99] }}};
  const moves = sampleMoves(book, fen.replace('0 1','4 3'), {rating:1600,speed:'blitz'});
  assert.equal(moves.length,1);
  assert.deepEqual([moves[0].san,moves[0].white,moves[0].draws,moves[0].black],['e4',12,6,3]);
  assert.equal(sampleMoves(book,fen,{rating:0,speed:''})[0].total,33);
  assert.equal(sampleMoves(book,fen,{rating:2200,speed:'classical'})[0].total,4);
  assert.equal(sampleMoves(book,fen,{rating:1000,speed:'rapid'}).length,0);
});

test('practical choice requires engine support, 15 games and side-aware score', () => {
  const moves = [['a7a5',1,14],['b7b5',5,10],['c7c5',6,9],['d7d5',0,14]].map(([uci,white,black]) =>
    ({uci,white,black,draws:0,total:white+black}));
  const lines = [['c7c5',-20],['b7b5',30],['a7a5',31],['d7d5',0]].map(([m,cp])=>({cp,pvUci:[m]}));
  assert.equal(practicalChoice(moves,'b',{depth:10,lines}).uci,'b7b5');
  assert.equal(practicalChoice(moves,'b',{depth:9,lines}),undefined);
  assert.equal(practicalChoice(moves,'b',{depth:10,lines:[]}),undefined);
});

test('practical tree expands frequent replies, trims unsupported lines and respects abort', async () => {
  const chess = new Chess();
  const root = chess.fen();
  const key = fen => fen.split(' ').slice(0,4).join(' ');
  const positions = {[key(root)]:{e2e4:[0,370],d2d4:[0,20],g1f3:[0,10]}};
  for (const san of ['e4','d4','Nf3']) positions[key(new Chess().move(san).after)] = {g8f6:[2,16]};
  const ctrl = new AbortController();
  const run = () => buildBranches({positions},root,{rating:0,speed:''},'b',6,async()=>({
    depth:10,lines:[{cp:0,pvUci:['g8f6']}]
  }),ctrl.signal,()=>{});
  assert.deepEqual((await run()).paths.map(path=>path.map(m=>m.san)),[['e4','Nf6'],['d4','Nf6']]);
  ctrl.abort();
  await assert.rejects(run(),{name:'AbortError'});
});

test('only Lichess player pool receives speed and rating filters', () => {
  const args = {rating:1800,speed:'rapid'};
  const params = new URL(explorerUrl(new Chess().fen(),'lichess',args)).searchParams;
  assert.equal(params.get('ratings'),'1800');
  assert.equal(params.get('speeds'),'rapid');
  assert.equal(new URL(explorerUrl(new Chess().fen(),'masters',args)).searchParams.has('ratings'),false);
});

import { replyCoverage, exportTreePgn } from '../web/src/utils/practicalBook.ts';
test('reply coverage weights actual games and exported branches retain their starting line', () => {
  const board = new Chess();
  board.move('e4');
  const key = new Chess(board.fen()).move('c5').after.split(' ').slice(0,4).join(' ');
  const {total,covered,missing} = replyCoverage(board.fen(),[{uci:'c7c5',total:80},{uci:'e7e5',total:20}],new Set([key]));
  assert.equal(total,100);
  assert.equal(covered,80);
  assert.deepEqual(missing.map(m => m.uci),['e7e5']);
  const text = exportTreePgn(['e4'],[[{uci:'c7c5'},{uci:'g1f3'}],[{uci:'e7e5'},{uci:'f1c4'}]]);
  const lines = text.split(/\n\n(?=\[Event )/);
  assert.deepEqual(lines.map(pgn => { const c = new Chess(); c.loadPgn(pgn); return c.history(); }),
    [['e4','c5','Nf3'],['e4','e5','Bc4']]);
});

test('live opening cache separates filters, isolates copies and pauses after rate limiting', async t => {
  const previous = cloudAnalysisEnabled();
  setCloudAnalysisEnabled(true);
  t.after(() => setCloudAnalysisEnabled(previous));
  const {queryLichessExplorer} = await import('../web/src/utils/openingExplorer.ts');
  const original = Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem:()=> 'fixture'}});
  t.after(() => {
    if (original) Object.defineProperty(globalThis,'sessionStorage',original);
    else delete globalThis.sessionStorage;
  });
  let calls = 0;
  t.mock.method(globalThis,'fetch',async url => {
    calls++;
    if (url.includes('speeds=rapid')) return new Response('',{status:429});
    return Response.json({moves:[{san:'e4',white:10,black:7,draws:3}]});
  });
  const fen = new Chess().fen();
  const get = (rating, speed='blitz') => queryLichessExplorer(fen,'lichess',undefined,{rating,speed});
  (await get(1400)).moves[0].white = 0;
  assert.equal((await get(1400)).moves[0].white,10);
  assert.equal(calls,1);
  await get(1600);
  assert.equal(calls,2);
  assert.equal((await get(1400,'rapid')).error,'HTTP 429');
  assert.equal((await get(1800)).error,'HTTP 429');
  assert.equal((await get(1400)).moves.length,1);
  assert.equal(calls,3);
});

import { beginWorkout, playerTurn, workoutStep, starterLines, rememberLine } from '../web/src/utils/openingWorkout.ts';
test('all featured lines replay legally and practice alternates correctly on either side', async () => {
  const {replayLine} = await import('../web/src/utils/openingStudy.ts');
  assert.equal(new Set(starterLines.map(s=>s[4])).size,24);
  for (const [,,,,moves] of starterLines) {
    const line = replayLine(moves);
    for (const side of ['w','b']) {
      let state = beginWorkout(side);
      for (const [i,step] of line.entries()) {
        assert.equal(playerTurn(state), (i%2===0) === (side==='w'));
        const play = {uci:step.uci};
        assert.equal(workoutStep(state,line,playerTurn(state)?'auto':play),state);
        state=workoutStep(state,line,playerTurn(state)?play:'auto');
      }
      assert.equal(state.ply,line.length);
      assert.deepEqual(state.assisted,[]);
      assert.equal(workoutStep(state,line,'auto'),state);
    }
  }
});
test('a hinted wrong move only counts once and retry skips already mastered plies', () => {
  const line = ['e2e4','e7e5','g1f3','b8c6','f1c4'].map(uci=>({uci}));
  let state = beginWorkout('w');
  state=workoutStep(state,line,{uci:'d2d4'});
  assert.equal(state.ply,0);
  state=workoutStep(state,line,'hint');
  assert.deepEqual(state.assisted,[0]);
  state=beginWorkout('w',[0,4]);
  state=workoutStep(state,line,{uci:'e2e4'});
  assert.equal(state.ply,4);
  assert.equal(workoutStep(state,line,{uci:'f1c4'}).ply,line.length);
});
test('saved lines retain independent personal bests and bookmarks', () => {
  let rows=rememberLine([],'e4 c5','star');
  for (const score of [90,50]) rows=rememberLine(rows,'e4 c5',{side:'w',score});
  rows=rememberLine(rows,'e4 c5',{side:'b',score:0});
  assert.deepEqual(rows,[{moves:'e4 c5',starred:true,white:90,black:0}]);
  assert.equal(rememberLine(rows,'e4 c5','star')[0].white,90);
});

import { extendRoomReplay } from '../web/src/utils/liveReplay.ts';
test('live replay preserves export and history across extensions, takebacks and corrections', () => {
  let previous = replayLichessMoves(undefined, 'e2e4 e7e5');
  for (const moves of [
    'e2e4 e7e5 g1f3', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1h1',
    'e2e4 e7e5', 'e2e4 c7c5', 'e2e4 c7c5 bad', 'e2e4 c7c5 g1f3',
  ]) {
    const snapshot = previous.pgn;
    const next = replayLichessMoves(undefined, moves, previous);
    assert.deepEqual(next, replayLichessMoves(undefined, moves));
    assert.equal(previous.pgn, snapshot);
    previous = next;
  }
  const fen = 'k7/4P3/8/8/8/8/8/K7 w - - 0 1';
  assert.deepEqual(replayLichessMoves(fen, 'e7e8q', previous), replayLichessMoves(fen, 'e7e8q'));
});
test('room replay requires a matching PGN prefix and verified final FEN', () => {
  const base = replayLichessMoves(undefined, 'e2e4 e7e5');
  const next = replayLichessMoves(undefined, 'e2e4 e7e5 g1f3');
  const positions = { fens: base.fens, moves: base.sanMoves, lastMoves: base.lastMoves, startTurn: base.startTurn };
  const update = (pgn, fen) => extendRoomReplay(positions, base.pgn, pgn, fen);
  assert.deepEqual(update(next.pgn, next.currentFen)?.moves, next.sanMoves);
  assert.equal(update(next.pgn, base.currentFen), undefined);
  assert.equal(update(next.pgn.replace('e5', 'c5'), next.currentFen), undefined);
  assert.equal(update(base.pgn, base.currentFen), undefined);
});

import { policyRows } from '../web/src/engine/maiaPolicy.ts';
test('Maia keeps absolute move probabilities and includes the played move outside the top five', () => {
  const fen = replayLichessMoves(undefined, '').currentFen;
  const policy = [['e2e4',.4],['d2d4',.3],['g1f3',.12],['c2c4',.1],['b1c3',.05],['a2a4',.02],['a2a3',.01]];
  const rows = policyRows(fen, policy, 'a3');
  assert.equal(rows.length, 6);
  assert.equal(rows[0].probability,.4);
  assert.deepEqual(rows.at(-1), {san:'a3',uci:'a2a3',probability:.01,played:true});
  assert.throws(() => policyRows(fen, [['e2e5', 1]]));
  assert.throws(() => policyRows(fen, [['e2e4', NaN]]));
});

import { endgameRoots } from '../web/src/data/endgameRoots.ts';
import { restoreLesson, losesGoal, nextLesson, repeats } from '../web/src/utils/lessonSession.ts';

test('every offline lesson hint and alternative is legal, including the stalemate trap', () => {
  for (const lesson of ENDGAME_LESSONS) {
    const root = endgameRoots[lesson.fen];
    const legal = new Chess(lesson.fen).moves({verbose:true}).map(m => m.lan);
    assert.ok(root.hold.includes(root.best), lesson.id);
    assert.ok(root.hold.every(uci => legal.includes(uci)), lesson.id);
    assert.equal(losesGoal(lesson, root.best), false);
  }
  const lesson = ENDGAME_LESSONS.find(l => l.id === 'prac_underpromotion');
  assert.equal(losesGoal(lesson, 'c7c8q'), true);
  assert.equal(losesGoal(lesson, 'c7c8r'), false);
  const board = new Chess(lesson.fen);
  board.move('c7c8q');
  assert.ok(board.isStalemate());
  assert.equal(losesGoal(lesson, '', 'unknown'), undefined);
  assert.equal(losesGoal(lesson, '', 'draw'), true);
});
test('lesson resume accepts only complete legal turns and category navigation skips completed lessons', () => {
  const id = 'prac_underpromotion';
  const resumed = restoreLesson(JSON.stringify({id, moves:['c7c8r','a7a6']}));
  assert.deepEqual(resumed.sans, ['c8=R','Ka6']);
  assert.equal(resumed.fens.length,3);
  for (const moves of [['c7c8r'], ['c7c8q','a7a6'], ['e2e4','e7e5']]) {
    assert.deepEqual(restoreLesson(JSON.stringify({id,moves})).moves, []);
  }
  const list = ENDGAME_LESSONS.filter(l => l.category === 'basic_mates');
  assert.equal(nextLesson(list,list.at(-1).id,[list[0].id]).id,list[1].id);
  assert.equal(repeats(['a w - - 0 1','a b - - 0 1','a w - - 2 2']),false);
  assert.equal(repeats(['a w - - 0 1','a w - - 2 2','a w - - 4 3']),true);
});


test('room invite links preserve spectator mode and omit unrelated parameters', () => {
  const origin = 'https://cloudchess.online';
  for (const spectate of [false, true]) {
    const url = roomInviteUrl('k7m2p9', spectate, origin + '/open?secret=ignore');
    assert.equal(url, origin + '/?room=K7M2P9' + (spectate ? '&spectate=1' : ''));
    assert.deepEqual(parseRoomInvite(url, 'https://www.cloudchess.online'), {code:'K7M2P9', spectate});
  }
  assert.deepEqual(parseRoomInvite(' ab123 ',origin), {code:'AB123', spectate:false});
});

test('room invites reject ambiguous codes and untrusted origins', () => {
  const origin = 'https://cloudchess.online';
  for (const raw of ['1234', '1234567', '../aa', 'https://example.org/?room=ABCDE',
    origin+'/?room=ABCDE&room=ABCDF', origin+'/?room=ABCDE&spectate=yes',
    origin+'/?room=AB%2FCD', origin+'/?room=ABCDE&spectate=0&spectate=1']) {
    assert.equal(parseRoomInvite(raw, origin), null);
  }
});

test('80 technique drills have distinct positions with legal defense and follow-up', () => {
  const cards = ENDGAME_LESSONS.filter(l=>l.line);
  assert.equal(cards.length,80);
  assert.equal(new Set(ENDGAME_LESSONS.map(l=>l.fen)).size,110);
  assert.equal(cards.filter(l=>l.playerColor==='b').length,40);
  assert.equal(new Set(cards.map(l=>l.hintTr)).size,80);
  assert.equal(new Set(cards.map(l=>l.hintEn)).size,80);
  assert.equal(new Set(cards.map(l=>l.titleTr)).size,80);
  assert.equal(new Set(cards.map(l=>l.titleEn)).size,80);
  assert.equal(new Set(cards.map(l=>l.objectiveTr)).size,80);
  assert.equal(new Set(cards.map(l=>l.objectiveEn)).size,80);
  for (const item of cards) {
    assert.ok(item.hintTr && item.hintEn && item.hintTr !== item.hintEn);
    assert.ok(item.titleTr && item.titleEn && item.titleTr !== item.titleEn);
    assert.ok(item.objectiveTr && item.objectiveEn && item.objectiveTr !== item.objectiveEn);
    assert.ok((item.annotations?.length ?? 0) >= 2);
    assert.doesNotMatch(item.titleTr, / · \d+$/);
    assert.doesNotMatch(item.titleEn, / · \d+$/);
    assert.doesNotMatch(item.objectiveTr, /Üç hamle boyunca kazancı koru/);
    assert.doesNotMatch(item.objectiveEn, /Keep the win for three turns or deliver checkmate sooner/);
    assert.deepEqual(endgameRoots[item.fen].hold,[item.line[0]]);
    const board = new Chess(item.fen);
    for (const uci of item.line) assert.equal(board.move(uci).lan,uci);
  }
});

test('core endgame walkthroughs stay legal and cover every core lesson', async () => {
  const { walkthroughs } = await import('../web/src/data/endgameWalkthroughs.ts');
  const { endgameRoots } = await import('../web/src/data/endgameRoots.ts');
  const expected = ENDGAME_LESSONS.filter((l) => !l.id.startsWith('tech_')).map((l) => l.id);
  assert.equal(expected.length, 30);
  assert.deepEqual(Object.keys(walkthroughs).sort(), expected.slice().sort());
  for (const id of expected) {
    const lesson = ENDGAME_LESSONS.find((l) => l.id === id);
    const tour = walkthroughs[id];
    const minPlies = id === 'mate_backrank' || id === 'mate_net' ? 1 : 3;
    assert.ok(lesson && tour.length >= minPlies, id);
    const board = new Chess(lesson.fen);
    for (const [san, tr, en] of tour) {
      assert.ok(tr && en && tr !== en, `${id} ${san}`);
      assert.ok(tr.length >= 40, `${id} ${san} short note`);
      const move = board.move(san, { strict: true });
      assert.equal(move.san, san, `${id} ${san}`);
    }
    const first = new Chess(lesson.fen);
    const played = first.move(tour[0][0], { strict: true });
    assert.ok(endgameRoots[lesson.fen].hold.includes(played.lan), `${id} first move ${played.lan}`);
  }
});

test('opening trap and defensive branches replay legally and multiple lines end in mate', async () => {
  const { traps } = await import('../web/src/data/openingTraps.ts');
  let mates=0;
  for (const [,,prefix,line,defense] of traps) {
    for (const continuation of [line,defense]) {
      const board=new Chess();
      for (const san of (prefix+' '+continuation).split(' ')) board.move(san,{strict:true});
      if (continuation===defense) assert.equal(board.isGameOver(),false);
      else if (board.isCheckmate()) mates++;
    }
  }
  assert.ok(mates>=3, `expected >= 3 checkmates, got ${mates}`);
});

test('study path has local content for each topic', async () => {
  const {pathTopics} = await import('../web/src/data/learningPath.ts');
  const {readFile} = await import('node:fs/promises');
  const index=JSON.parse(await readFile('web/public/puzzles/index.json','utf8'));
  for (const [id,,label,tr,en] of pathTopics) {
    assert.ok(index.buckets.some(b=>b.themeCounts[id]>0),label);
    assert.ok(tr.length>30 && en.length>30);
  }
});

test('practice prioritizes repeated errors, deduplicates transpositions and filters by side', async () => {
  const {retryPositions} = await import('../web/src/utils/retryPositions.ts');
  const first={fenBefore:new Chess().fen(),color:'w',playedSan:'f3',bestMoveUci:'e2e4',phase:'opening',winDrop:3};
  const board=new Chess();
  board.move('e4');
  const other={...first, color:'b',fenBefore:board.fen(),bestMoveUci:'c7c5',playedSan:'f6',winDrop:10};
  const game=(userColor,mistakes)=>({userColor,analysisSummary:{mistakes}});
  const games=[game('w',[first,first,other]),game('w',[{...first,fenBefore:first.fenBefore.replace('0 1','2 2')}]),game('b',[other])];
  const cards=retryPositions(games,'');
  assert.deepEqual(cards.map(c=>[c.bestMoveSan,c.count]),[['e4',2],['c5',1]]);
  assert.deepEqual(retryPositions(games,'endgame'),[]);
  assert.deepEqual(retryPositions([game('w',[{...first,bestMoveUci:'a1a8'}])],''),[]);
});

test('archived candidates are legal, ordered for the mover and keyed by FEN-4', async () => {
  const {archivedEval} = await import('../web/src/utils/practicalBook.ts');
  const {readFile}=await import('node:fs/promises');
  const data=JSON.parse(await readFile('web/public/opening-evals-v1.json','utf8'));
  assert.ok(Object.keys(data).length>=12000);
  for(const fen of Object.keys(data).slice(0,80)){
    const ev=archivedEval(data,fen+' 9 14');
    const board=new Chess(fen+' 0 1');
    const legal=board.moves({verbose:true}).map(m=>m.lan);
    for(const row of ev.lines){
      assert.ok(legal.includes(row.pvUci[0]));
      assert.ok(board.turn()==='w'?row.cp<=ev.cp:row.cp>=ev.cp);
    }
  }
});

test('personal training retains first attempts and retries only assisted and skipped positions', async () => {
  const {retryRound, updateRound} = await import('../web/src/utils/retrySession.ts');
  const cards = ['e2e4','d2d4','g1f3'].map(bestMoveUci=>({fenBefore:new Chess().fen(),bestMoveUci}));
  const start=retryRound(cards);
  const partial=['solve','next','help'].reduce(updateRound,start);
  const resumed=retryRound(cards,JSON.stringify(partial));
  assert.deepEqual(resumed,partial);
  const end=['solve','next','next'].reduce(updateRound,resumed);
  assert.deepEqual(end.results,['first','assisted','skipped']);
  const repeat=updateRound(end,'repeat');
  assert.deepEqual(repeat.queue,[1,2]);
  const done=['solve','next','solve','next'].reduce(updateRound,repeat);
  assert.deepEqual(done.results,['first','first']);
  assert.deepEqual(updateRound(done,'repeat'),done);
  assert.deepEqual(retryRound(cards,JSON.stringify(done)),done);
});

test('changed engine moves, bad local data and duplicate card indices reset personal training', async () => {
  const {retryRound,updateRound} = await import('../web/src/utils/retrySession.ts');
  const cards=[{fenBefore:new Chess().fen(),bestMoveUci:'e2e4'}];
  const start=retryRound(cards);
  const solved=updateRound(start,'solve');
  assert.equal(retryRound(cards,JSON.stringify(solved)).solved,true);
  assert.equal(retryRound([{...cards[0],bestMoveUci:'d2d4'}],JSON.stringify(solved)).solved,false);
  for(const raw of ['[', 'null', ...[[0,0],[-1],[1],[]].map(queue=>JSON.stringify({...solved,queue}))]){
    assert.deepEqual(retryRound(cards,raw),start);
  }
});

test('all 80 endgame trees accept legal branches, resume and require a follow-up', async () => {
  const {drillAnswers,restoreLesson}=await import('../web/src/utils/lessonSession.ts');
  const {techniqueTree}=await import('../web/src/data/techniqueTree.ts');
  for (const lesson of ENDGAME_LESSONS.filter(l=>l.line)) {
    const id=lesson.id;
    const seen=new Set();
    function visit(moves) {
      const restored=restoreLesson(JSON.stringify({id,moves}));
      assert.equal(restored.lesson.id,id);
      assert.deepEqual(restored.moves,moves);
      seen.add(moves.join(' '));
      const answers=drillAnswers(id,moves);
      assert.ok(Object.keys(answers).length);
      for (const [move,reply] of Object.entries(answers)) {
        const board=new Chess(restored.fens.at(-1));
        assert.equal(board.turn(),lesson.playerColor);
        assert.equal(board.move(move).lan,move);
        if (!reply) {
          assert.ok(moves.length>=2);
          assert.ok(moves.length===4 || board.isGameOver());
        } else {
          assert.equal(board.move(reply).lan,reply);
          assert.ok(moves.length<4);
          if (!board.isGameOver()) visit([...moves,move,reply]);
        }
      }
    }
    visit([]);
    assert.equal(seen.size,Object.keys(techniqueTree[id]).length);
  }
});

test('personal practice restores the next decision and drops corrupt or incomplete lines', async () => {
  const {retryPositions}=await import('../web/src/utils/retryPositions.ts');
  const {retryRound,updateRound}=await import('../web/src/utils/retrySession.ts');
  const deck=pvSan=>retryPositions([{userColor:'w',analysisSummary:{mistakes:[{
    color:'w',fenBefore:new Chess().fen(),bestMoveUci:'e2e4',playedSan:'f3',pvSan
  }]}}],'');
  const cards=deck(['e4','e5','Nf3','Nc6','Bb5','a6']);
  assert.equal(cards[0].line.length,5);
  const state=updateRound(updateRound(retryRound(cards),'help'),'advance');
  const restored=retryRound(cards,JSON.stringify(state));
  assert.equal(restored.step,1);
  assert.equal(restored.assisted,true);
  assert.equal(cards[0].line[restored.step*2].san,'Nf3');
  assert.equal(retryRound(cards,JSON.stringify({...state,step:3})).step,0);
  assert.equal(retryRound(deck(['e4','c5','Nf3']),JSON.stringify(state)).step,0);
  for (const pv of [undefined,['d4','d5','c4'],['e4','e5','bad'],['e4','c5']]) assert.equal(deck(pv)[0].line.length,1);
});

test('Maia comparison merges shared choices, includes played and selected moves and handles forced moves', async ()=>{
  const {comparisonMoves}=await import('../web/src/engine/maiaPolicy.ts');
  const rows=policyRows(new Chess().fen(),[['e2e4',.5],['d2d4',.3],['c2c4',.15],['g1f3',.05]],'c4');
  assert.deepEqual(comparisonMoves(rows,'d2d4','g1f3').map(r=>r.san),['e4','d4','c4','Nf3']);
  assert.deepEqual(comparisonMoves(rows,'e2e4','c2c4').map(r=>r.san),['e4','c4']);
  assert.deepEqual(comparisonMoves(rows.slice(0,2),'e2e4'),rows.slice(0,2));
  assert.deepEqual(comparisonMoves([rows[0]]),[rows[0]]);
  assert.deepEqual(comparisonMoves([]),[]);
});

test('Maia branch keeps history in order, swaps Elo on black turns, and stops at mate or draw', async ()=>{
  const {maiaPosition}=await import('../web/src/engine/maiaPolicy.ts');
  const root=new Chess().fen();
  const first=maiaPosition(root,[],['e2e4'],900,2100);
  assert.deepEqual([first.self,first.opponent,first.history],[2100,900,[root]]);
  const reply=maiaPosition(root,[],['e2e4','c7c5'],900,2100);
  assert.deepEqual([reply.self,reply.opponent,reply.history],[900,2100,[root,first.fen]]);
  const long=maiaPosition(root,[],['e2e4','e7e5','g1f3','b8c6','f1b5','a7a6','b5a4','g8f6'],900,2100);
  assert.equal(long.history.length,7);
  assert.equal(long.history[0],first.fen);
  const mate=['f2f3','e7e5','g2g4','d8h4'];
  assert.equal(maiaPosition(root,[],mate,900,2100).end,'mate');
  assert.throws(()=>maiaPosition(root,[],[...mate,'a2a3'],900,2100));
  assert.equal(maiaPosition('7k/8/8/8/8/8/1r6/1K6 w - - 0 1',[],['b1b2'],900,2100).end,'draw');
});

test('buildStudyFocus returns empty for brand-new guests, prioritizes active study tasks, and caps at 3 items', async () => {
  const { buildStudyFocus } = await import('../web/src/utils/studyFocus.ts');
  const { POSITIONAL_STUDIES } = await import('../web/src/data/positionalStudies.ts');
  const { pathTopics } = await import('../web/src/data/learningPath.ts');

  const base = {
    dueRepertoireCount: 0,
    retryMistakeCount: 0,
    resumedLesson: null,
    completedEndgameIds: [],
    totalEndgameCount: 102,
    completedPathIds: [],
    pathTopics,
    completedPositionalIds: [],
    positionalStudies: POSITIONAL_STUDIES.map((s) => ({ id: s.id, titleTr: s.titleTr, titleEn: s.titleEn })),
  };

  assert.deepEqual(buildStudyFocus(base), []);

  const full = buildStudyFocus({
    ...base,
    dueRepertoireCount: 4,
    retryMistakeCount: 3,
    resumedLesson: { id: 'rook_lucena', titleTr: 'Lucena Konumu', titleEn: 'Lucena Position', movesCount: 2 },
    completedEndgameIds: ['mate_kq'],
    completedPathIds: ['hangingPiece'],
  });
  assert.deepEqual(full.map((i) => i.kind), ['repertoire_due', 'mistakes_retry', 'lesson_resume']);
  assert.equal(full.length, 3);

  const discovery = buildStudyFocus({
    ...base,
    completedEndgameIds: ['mate_kq'],
    completedPathIds: ['hangingPiece'],
  });
  assert.deepEqual(discovery.map((i) => i.kind), ['puzzle_path', 'positional_study']);
  assert.equal(discovery[0].targetId, pathTopics[1][0]);
  assert.equal(discovery[1].targetId, POSITIONAL_STUDIES[0].id);

  const positionalResumed = buildStudyFocus({
    ...base,
    completedPositionalIds: [POSITIONAL_STUDIES[0].id],
    dueRepertoireCount: 2,
  });
  assert.deepEqual(positionalResumed.map((i) => i.kind), ['repertoire_due', 'positional_study']);
  assert.equal(positionalResumed[1].targetId, POSITIONAL_STUDIES[1].id);

  const onlyUnanalyzed = buildStudyFocus({
    ...base,
    unanalyzedGame: { id: 'BOT_1', labelTr: 'Sen – Mert (1-0)', labelEn: 'You vs Mert (1-0)', count: 1 },
  });
  assert.deepEqual(onlyUnanalyzed.map((i) => i.kind), ['analyze_game', 'positional_study']);
  assert.equal(onlyUnanalyzed[0].targetId, 'BOT_1');
  assert.equal(onlyUnanalyzed[0].count, 1);
});

test('evaluateRetryAttempt handles invalid moves, exact matches, multi-move advance, and alternate checkmates', async () => {
  const { evaluateRetryAttempt } = await import('../web/src/utils/retrySession.ts');
  const start = new Chess().fen();

  assert.deepEqual(evaluateRetryAttempt(start, 'e2e5', 'e2e4', false), { outcome: 'invalid' });
  assert.deepEqual(evaluateRetryAttempt(start, 'd2d4', 'e2e4', false), { outcome: 'wrong', san: 'd4' });

  const adv = evaluateRetryAttempt(start, 'e2e4', 'e2e4', true);
  assert.equal(adv.outcome, 'advance');
  assert.equal(adv.san, 'e4');

  const solved = evaluateRetryAttempt(start, 'e2e4', 'e2e4', false);
  assert.equal(solved.outcome, 'solved');
  assert.equal(solved.alternateMate, false);

  const dualMateFen = '7k/8/5KQ1/8/8/8/8/R7 w - - 0 1';
  const alt = evaluateRetryAttempt(dualMateFen, 'a1a8', 'g6g7', false);
  assert.equal(alt.outcome, 'solved');
  assert.equal(alt.alternateMate, true);
  assert.equal(alt.san, 'Ra8#');
});

test('POSITIONAL_STUDIES contains 20 unique multi-plan studies with legal moves and category/difficulty metadata', async () => {
  const { POSITIONAL_STUDIES } = await import('../web/src/data/positionalStudies.ts');
  assert.ok(POSITIONAL_STUDIES.length >= 20, `expected >= 20 studies, got ${POSITIONAL_STUDIES.length}`);
  const ids = new Set();
  const validCategories = new Set(['structure', 'pieces', 'attack', 'endgame']);
  const validDifficulties = new Set(['core', 'intermediate', 'advanced']);
  for (const study of POSITIONAL_STUDIES) {
    assert.ok(!ids.has(study.id), `Duplicate id: ${study.id}`);
    ids.add(study.id);
    assert.ok(validCategories.has(study.category), `${study.id} invalid category: ${study.category}`);
    assert.ok(validDifficulties.has(study.difficulty), `${study.id} invalid difficulty: ${study.difficulty}`);
    assert.ok(study.titleTr && study.titleEn && study.situationTr && study.situationEn);
    assert.ok(study.questionTr && study.questionEn && study.avoidNoteTr && study.avoidNoteEn);
    assert.ok(study.plans.length >= 2, `${study.id} should have at least 2 valid plans`);
    const root = new Chess(study.fen);
    assert.equal(root.turn(), study.playerColor, `${study.id} turn mismatch`);
    for (const plan of study.plans) {
      assert.ok(plan.labelTr && plan.labelEn && plan.explanationTr && plan.explanationEn);
      const board = new Chess(study.fen);
      const first = board.move(plan.uci);
      assert.equal(first.lan, plan.uci, `${study.id} plan move mismatch`);
      assert.ok(plan.followUp.length >= 4, `${study.id} followUp too short`);
      for (const uci of plan.followUp) {
        const next = board.move(uci);
        assert.equal(next.lan, uci, `${study.id} illegal followUp ${uci}`);
      }
    }
  }
});

import {openingNotes} from '../web/src/data/openingNotes.ts';
import {moveNote} from '../web/src/utils/moveNote.ts';

test('every authored opening note matches the legal position, move and language',()=>{
  assert.ok(Object.keys(openingNotes).length>=70);
  for(const [key,[line,tr,en]] of Object.entries(openingNotes)){
    const game=new Chess();
    let last;
    for(const san of line.split(' '))last=game.move(san,{strict:true});
    assert.equal(last.before.split(' ',4).join(' ')+' '+last.lan,key);
    assert.notEqual(tr,en);
    for (const english of [true,false]) {
      assert.equal(moveNote(last.before,last.san,last.after,english),english?en:tr);
    }
  }
});

test('transposed openings match, unrelated Bc4 moves and stale boards do not',()=>{
  function lastNote(moves){
    const game=new Chess();
    let m;
    for(const san of moves.split(' '))m=game.move(san);
    return moveNote(m.before,m.san,m.after,true);
  }
  assert.match(lastNote('Nf3 Nc6 e4 e5 Bc4'),/f7/);
  assert.match(lastNote('e4 c5 Bc4'),/control of d5/);
  assert.doesNotMatch(lastNote('e4 c5 Bc4'),/f7/);
  assert.match(lastNote('a3') || '',/Flank prophylaxis.*b4/);
  assert.equal(moveNote(new Chess().fen(),'e4',new Chess().fen(),true),null);
  assert.equal(moveNote('invalid','e4','invalid',true),null);
});

test('board facts explain forks, checks, special moves, open files and passed pawns',()=>{
  const cases=[
    ['3k3r/8/8/4N3/8/8/8/K7 w - - 0 1','e5f7',/Fork.*d8.*h8/,/Çatal/],
    ['4k3/8/8/8/8/8/4B3/K3R3 w - - 0 1','e2b5',/Double check/,/Çifte şah/],
    ['4k3/8/8/8/8/8/4B3/K3R3 w - - 0 1','e2c4',/Discovered check/,/Açarak şah/],
    ['7k/8/8/3pP3/8/8/8/K7 w - d6 0 2','e5d6',/En passant.*d5/,/Geçerken alma/],
    ['7k/P7/8/8/8/8/8/K7 w - - 0 1','a7a8r',/promoted to a rook/,/terfi/],
    ['4k3/8/8/8/8/8/8/4K2R w K - 0 1','e1g1',/g1.*f1/,/Rokla/],
    ['7k/8/8/8/8/8/8/R3K3 w - - 0 1','a1c1',/open c-file/,/açık c/],
    ['7k/8/8/8/8/2P5/8/K7 w - - 0 1','c3c4',/Passed pawn.*c8/,/Geçer piyon/],
    ['7k/8/8/8/8/2p5/8/K7 b - - 0 1','c3c2',/Passed pawn.*c1/,/Geçer piyon/],
    ['7k/8/1p6/8/8/2P5/8/K7 w - - 0 1','c3c4',/controls d5/,/d5 karesini/],
    ['7k/8/5KQ1/8/8/8/8/8 w - - 0 1','g6g7',/Checkmate/,/Mat/],
    ['7k/8/5KQ1/8/8/8/8/8 w - - 0 1','g6f7',/Stalemate/,/Pat/]
  ];
  for(const [fen,uci,en,tr] of cases){
    const m=new Chess(fen).move(uci);
    for(const english of [true,false]){
      const note=moveNote(fen,m.san,m.after,english);
      if(en) assert.match(note,english?en:tr,m.san);
      else assert.equal(note,null);
    }
  }
});

test('buildPracticalBranches expands moves via practicalBookClient fallback and honors archived evals', async () => {
  const { buildPracticalBranches } = await import('../web/src/utils/practicalBookClient.ts');
  const start = new Chess();
  const afterE4 = new Chess();
  afterE4.move('e4');
  const afterE5 = new Chess(afterE4.fen());
  afterE5.move('e5');

  const norm = (fen) => fen.split(' ').slice(0, 4).join(' ');
  const bucket = 3 * 12 + 1 * 3; // 1600 rating band, blitz
  const syntheticBook = {
    dates: { '2025.01.01': 100 },
    positions: {
      [norm(start.fen())]: { e2e4: [bucket, 60, bucket + 2, 40] },
      [norm(afterE4.fen())]: { e7e5: [bucket, 50, bucket + 2, 50] },
      [norm(afterE5.fen())]: { g1f3: [bucket, 30, bucket + 2, 10] },
    },
  };
  const syntheticArchive = {
    [norm(start.fen())]: [14, [['e2e4', 30], ['d2d4', 25], ['c2c4', 20]]],
    [norm(afterE5.fen())]: [14, [['g1f3', 35], ['f1c4', 20], ['b1c3', 15]]],
  };

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const s = String(url);
    if (s.includes('practical-v1.json')) {
      return new Response(JSON.stringify(syntheticBook), { status: 200 });
    }
    if (s.includes('opening-evals-v1.json')) {
      return new Response(JSON.stringify(syntheticArchive), { status: 200 });
    }
    throw new Error(`Unexpected fetch: ${s}`);
  };

  try {
    let localCalls = 0;
    const result = await buildPracticalBranches(
      start.fen(),
      { rating: 0, speed: '' },
      'w',
      3,
      async () => {
        localCalls++;
        throw new Error('Should not invoke local Stockfish when archive covers position');
      },
      new AbortController().signal,
      () => {}
    );
    assert.equal(localCalls, 0);
    assert.equal(result.limited, false);
    assert.equal(result.paths.length, 1);
    assert.deepEqual(
      result.paths[0].map((s) => s.san),
      ['e4', 'e5', 'Nf3']
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('offlineCache inspects caches safely, estimates sizes, clears selectively, and formats bytes', async () => {
  const {
    inspectOfflineCaches,
    clearOfflineCacheGroup,
    clearAllOfflineCaches,
    formatBytes,
  } = await import('../web/src/utils/offlineCache.ts');

  // Graceful fallback when CacheStorage is unavailable
  const unsupported = await inspectOfflineCaches(undefined, undefined);
  assert.equal(unsupported.supported, false);
  assert.equal(unsupported.totalCachedBytes, 0);
  assert.deepEqual(await clearOfflineCacheGroup('maia', undefined), { cleared: [] });
  assert.deepEqual(await clearAllOfflineCaches(undefined), { cleared: [] });

  // In-memory CacheStorage mock with Content-Length and missing-header entries
  const store = new Map([
    [
      'chess-maia-ort-v2',
      new Map([
        ['https://example.test/models/maia3_5m.onnx', new Headers()], // fallback 22,550,022
        ['https://example.test/ort/ort-wasm.wasm', new Headers({ 'content-length': '1000' })],
      ]),
    ],
    [
      'chess-practical-v2',
      new Map([
        ['https://example.test/practical-v1.json', new Headers({ 'content-length': '9800000' })],
      ]),
    ],
    [
      'unrelated-user-cache',
      new Map([['https://example.test/keep.txt', new Headers({ 'content-length': '12' })]]),
    ],
  ]);

  const mockCaches = {
    keys: async () => [...store.keys()],
    open: async (name) => {
      const bucket = store.get(name);
      return {
        keys: async () => [...bucket.keys()].map((url) => ({ url })),
        match: async (url) => {
          const headers = bucket.get(url);
          return headers ? { headers } : undefined;
        },
      };
    },
    delete: async (name) => store.delete(name),
  };

  const summary = await inspectOfflineCaches(mockCaches, async () => ({
    usage: 32_351_022,
    quota: 500_000_000,
  }));
  assert.equal(summary.supported, true);
  assert.equal(summary.browserUsageBytes, 32_351_022);
  assert.equal(summary.browserQuotaBytes, 500_000_000);
  const maiaGroup = summary.groups.find((g) => g.id === 'maia');
  const practicalGroup = summary.groups.find((g) => g.id === 'practical');
  const stockfishGroup = summary.groups.find((g) => g.id === 'stockfish');
  assert.equal(maiaGroup.cached, true);
  assert.equal(maiaGroup.entryCount, 2);
  assert.equal(maiaGroup.estimatedBytes, 22_551_022);
  assert.equal(practicalGroup.cached, true);
  assert.equal(practicalGroup.estimatedBytes, 9_800_000);
  assert.equal(stockfishGroup.cached, false);
  assert.equal(summary.totalCachedBytes, 32_351_022);

  // Selective clear removes only Maia cache
  assert.deepEqual(await clearOfflineCacheGroup('maia', mockCaches), {
    cleared: ['chess-maia-ort-v2'],
  });
  assert.equal(store.has('chess-maia-ort-v2'), false);
  assert.equal(store.has('chess-practical-v2'), true);
  assert.equal(store.has('unrelated-user-cache'), true);

  // Clear all removes remaining managed caches without touching unrelated ones
  assert.deepEqual(await clearAllOfflineCaches(mockCaches), {
    cleared: ['chess-practical-v2'],
  });
  assert.equal(store.has('chess-practical-v2'), false);
  assert.equal(store.has('unrelated-user-cache'), true);

  assert.equal(formatBytes(0, 'tr'), '0 B');
  assert.equal(formatBytes(1536, 'tr'), '1,5 KB');
  assert.equal(formatBytes(1536, 'en'), '1.5 KB');
  assert.equal(formatBytes(22_550_022, 'en'), '21.5 MB');
});

test('strategic notes identify the right supporting pieces, pins and pawn structure',()=>{
  const pinned=new Chess("4k3/8/4p3/8/8/2N5/8/4R1K1 w - - 0 1").move("c3d5");
  assert.doesNotMatch(moveNote(pinned.before,pinned.san,pinned.after,true) ?? "",/exd5/);
  for(const [fen,uci,tr,en] of [
    ['6k1/8/4p3/8/8/2N5/8/6K1 w - - 0 1','c3d5',/korumasız.*exd5/,/undefended.*exd5/],
    ['6k1/8/8/3p4/4B3/8/8/1N4K1 w - - 0 1','b1c3',/koruyor/,/now guards/],
    ['8/8/4k3/8/8/4K3/2P5/8 w - - 0 1','e3e4',/opozisyon.*e5/,/opposition.*e5/],
    ['6k1/8/4p3/3p4/4P3/2N5/8/6K1 w - - 0 1','c3d5',/exd5/,/exd5/],
    ['4k3/3n4/8/8/2B5/8/8/4K3 w - - 0 1','c4b5',/Açmaz.*b5.*d7.*e8/,/Pin.*d7/],
    ['4k3/3n4/2p5/8/2B5/8/8/4K3 w - - 0 1','c4b5',null,null],
    ['6k1/8/8/8/3P4/5N2/8/6K1 w - - 0 1','f3e5',/karakol.*d4.*e5/,/Outpost.*d4/],
    ['6k1/5p2/8/8/3P4/5N2/8/6K1 w - - 0 1','f3e5',null,null],
    ['6k1/8/8/3p4/8/2N5/8/6K1 b - - 0 1','d5d4',/c3/,/knight on c3/],
    ['6k1/8/4p3/3p4/2P5/8/3P4/6K1 w - - 0 1','c4d5',/Aynı hatta.*d5.*d2/,/doubled/],
    ['6k1/8/4p3/3p4/2P5/8/8/6K1 w - - 0 1','c4d5',/izole/,/isolated/],
    ['6k1/8/8/3p4/8/2P1P3/8/6K1 w - - 0 1','c3c4',/temas.*d5/,/tension/],
    ['6k1/8/8/2p5/8/2PP4/8/6K1 w - - 0 1','c3c4',/c4 ve c5/,/block each other/],
    ['6k1/7p/8/8/8/8/8/4KB2 w - - 0 1','f1g2',/Fianşetto/,/Fianchetto/],
    ['6k1/1p6/8/8/8/8/8/R5K1 w - - 0 1','a1b1',/Yarı açık.*b7/,/Half-open/],
    ['6k1/1p6/8/8/8/8/8/R5K1 w - - 0 1','a1a7',/ikinci sırasına/,/second rank/],
    ['6k1/8/4p3/3p4/8/2N5/8/6K1 w - - 0 1','c3d5',/korumasız.*exd5/,/undefended.*exd5/],
  ]){
    const m=new Chess(fen).move(uci);
    for(const expected of [tr,en]){
      const result=moveNote(fen,m.san,m.after,expected===en);
      if(expected) assert.match(result,expected,uci);
      else assert.doesNotMatch(result||'',/Pin\.|Outpost|Açmaz|karakol/);
    }
  }
});

test('coach examples use legal replies, preserve sample frequencies and never loop',async()=>{
  const {replies,decisions}=await import('../web/src/data/coachReplies.ts');
  const {coachLine}=await import('../web/src/utils/coachLine.ts');
  const {traps}=await import('../web/src/data/openingTraps.ts');
  const {readFileSync}=await import('node:fs');
  const {positions}=JSON.parse(readFileSync('web/public/practical-v1.json','utf8'));
  assert.equal(Object.keys(decisions).length,traps.length);
  for(const [fen,i] of Object.entries(decisions)){
    const b=new Chess();
    let last;
    for(const san of traps[i][2].split(' ')) last=b.move(san);
    assert.equal(b.fen().split(' ',4).join(' '),fen);
    assert.ok(moveNote(last.before,last.san,last.after,true));
    for(const branch of traps[i].slice(3,5)){
      assert.equal(coachLine(b.fen(),'',branch).map(m=>m.san).join(' '),branch);
    }
  }
  assert.ok(Object.keys(replies).length>=900);
  for(const [fen,[total,...options]] of Object.entries(replies)){
    const frequencies=Object.values(positions[fen]).map(x=>x.reduce((s,v,i)=>s+(i%2?v:0),0)).sort((a,b)=>b-a);
    assert.equal(total,frequencies.reduce((x,y)=>x+y,0));
    assert.ok(total>=500);
    for(const [i,[san,n]] of options.entries()){
      const path=coachLine(fen+' 0 1',san,undefined,replies);
      assert.equal(path[0].san,san);
      assert.equal(n,frequencies[i]);
      assert.equal(n,positions[fen][path[0].lan].reduce((s,v,j)=>s+(j%2?v:0),0));
      assert.ok(path.length<=6);
      assert.equal(new Set(path.map(m=>m.before.split(' ',4).join(' '))).size,path.length);
    }
  }
});

test('coachRepliesLoader lazily loads and caches coach reply tables for coachLine', async () => {
  const { loadCoachReplies, getCoachRepliesSync } = await import('../web/src/utils/coachRepliesLoader.ts');
  const { coachLine } = await import('../web/src/utils/coachLine.ts');
  const loaded = await loadCoachReplies();
  assert.ok(Object.keys(loaded.replies).length >= 900);
  assert.strictEqual(getCoachRepliesSync(), loaded);
  const path = coachLine(new Chess().fen(), 'e4');
  assert.equal(path[0].san, 'e4');
  assert.ok(path.length >= 2);
});

test('strategyNote explains verified safe retreats, connected rooks, rook centralization, development, and flank prophylaxis', () => {
  const cases = [
    // Safe retreat: White knight on f3 attacked by e4 pawn retreats to g1
    ['rnbqkbnr/pppp1ppp/8/8/4p3/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 1', 'g1', 'n', 'f3', /Güvenli geri çekilme/, /Safe retreat/],
    // Connected rooks: White queen moves off d1 so Ra1 and Rh1 see each other
    ['r5k1/ppp2ppp/8/8/8/8/PPP2PKP/R2Q3R w - - 0 1', 'e2', 'q', 'd1', /Kaleler bağlandı/, /Connected rooks/],
    // Flank pawn prophylaxis: h3 restricts g4
    ['rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1', 'h3', 'p', 'h2', /Kanat önlemi/, /Flank prophylaxis/],
    // Minor piece development from home rank: Be7
    ['rnbqkbnr/pppp1ppp/4p3/8/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - 0 2', 'e7', 'b', 'f8', /Gelişim/, /Development/],
  ];
  for (const [fen, target, piece, from, tr, en] of cases) {
    const b = new Chess(fen);
    const m = b.move({ from, to: target });
    assert.ok(m && m.piece === piece);
    const trNote = moveNote(m.before, m.san, m.after, false);
    const enNote = moveNote(m.before, m.san, m.after, true);
    assert.match(trNote || '', tr, `${fen} ${m.san} TR`);
    assert.match(enNote || '', en, `${fen} ${m.san} EN`);
  }
});

test('room clock, lag quota, and mating material helpers enforce server authority', async () => {
  const { computeLiveRemaining, computeLagCompensation, isCorrespondenceRoom } = await import(
    '../worker/src/room/clocks.ts'
  );
  const { hasMatingMaterial, cleanHeaderValue } = await import('../worker/src/room/pgn.ts');

  const baseRoom = {
    status: 'playing',
    timeControl: { initialMs: 180_000, incrementMs: 2_000 },
    clocks: { w: 180_000, b: 180_000 },
    turnStartedAt: 10_000,
    turnStartClockMs: 180_000,
  };
  assert.equal(isCorrespondenceRoom(baseRoom), false);
  // Before ply 2 clocks do not run in live games
  assert.deepEqual(computeLiveRemaining(baseRoom, 'b', 1, 15_000), {
    remainingMs: 180_000,
    serverElapsed: 0,
    clockRunning: false,
  });
  // A host can be at another board even before making their first move.
  for (const hostColor of ['w', 'b']) {
    const simul = { ...baseRoom, simulId: 'exhibition', hostColor };
    const ply = hostColor === 'w' ? 0 : 1;
    assert.equal(computeLiveRemaining(simul, hostColor, ply, 41_000).remainingMs, 149_000);
    const challenger = hostColor === 'w' ? 'b' : 'w';
    assert.equal(computeLiveRemaining(simul, challenger, 1 - ply, 15_000).clockRunning, false);
  }
  // From ply 2 onwards server elapsed is deducted accurately
  assert.deepEqual(computeLiveRemaining(baseRoom, 'w', 2, 12_500), {
    remainingMs: 177_500,
    serverElapsed: 2_500,
    clockRunning: true,
  });
  // Lag refund is capped by measured EWMA lag and 120ms when turn was not acked
  const unacked = computeLagCompensation({
    playerLagMs: 400,
    lagQuotaMs: 300,
    turnAckedPly: 1,
    currentPly: 2,
    serverElapsed: 1_000,
  });
  assert.equal(unacked.appliedRefund, 120);
  assert.equal(unacked.effectiveElapsed, 880);
  const acked = computeLagCompensation({
    playerLagMs: 200,
    lagQuotaMs: 300,
    turnAckedPly: 2,
    currentPly: 2,
    serverElapsed: 500,
  });
  assert.equal(acked.appliedRefund, 200);
  assert.equal(acked.effectiveElapsed, 300);

  // Correspondence rooms start running at ply 1
  const corrRoom = { ...baseRoom, timeControl: { initialMs: 0, incrementMs: 0, daysPerMove: 2 } };
  assert.equal(isCorrespondenceRoom(corrRoom), true);
  assert.equal(computeLiveRemaining(corrRoom, 'b', 1, 15_000).clockRunning, true);

  // Mating material checks & PGN header sanitization
  assert.equal(hasMatingMaterial(new Chess('4k3/8/8/8/8/8/8/4K2B w - - 0 1'), 'w'), false);
  assert.equal(hasMatingMaterial(new Chess('4k3/8/8/8/8/8/8/4K2N b - - 0 1'), 'w'), false);
  assert.equal(hasMatingMaterial(new Chess('4k2n/8/8/8/8/8/8/4K2B w - - 0 1'), 'w'), true);
  assert.equal(hasMatingMaterial(new Chess('4k3/8/8/8/8/8/P7/4K3 w - - 0 1'), 'w'), true);
  assert.equal(cleanHeaderValue('Evil"\r\n[Event "X"]'), 'Evil   [Event  X ]');
});

test('tournamentRounds collects, filters rounds/tournaments, and guards pairing alerts', () => {
  assert.deepEqual(collectRounds([], []), []);
  assert.deepEqual(
    collectRounds(
      [{ round: 3 }, { round: undefined }, { round: 1 }],
      [{ round: 2 }, { round: 3 }, {}]
    ),
    [1, 2, 3]
  );

  const games = [
    { id: 'a', round: 1 },
    { id: 'b', round: 2 },
    { id: 'c' },
  ];
  assert.deepEqual(filterByRound(games, 'arena', 1), games);
  assert.deepEqual(filterByRound(games, 'swiss', 'all'), games);
  assert.deepEqual(filterByRound(games, 'swiss', 2), [{ id: 'b', round: 2 }]);
  assert.deepEqual(filterByRound(games, 'swiss', 9), []);

  const tournaments = [
    { id: 'u', status: 'upcoming' },
    { id: 'r', status: 'running' },
    { id: 'f', status: 'finished' },
    { id: 'c', status: 'cancelled' },
  ];
  assert.deepEqual(
    filterTournamentList(tournaments, 'active').map((t) => t.id),
    ['u', 'r']
  );
  assert.deepEqual(
    filterTournamentList(tournaments, 'past').map((t) => t.id),
    ['f', 'c']
  );

  assert.equal(shouldAlertPairing(undefined, 'ROOM1', 'running'), true);
  assert.equal(shouldAlertPairing('ROOM1', 'ROOM1', 'running'), false);
  assert.equal(shouldAlertPairing('ROOM1', 'ROOM2', 'running'), true);
  assert.equal(shouldAlertPairing('ROOM1', 'ROOM2', 'upcoming'), false);
  assert.equal(shouldAlertPairing('ROOM1', 'ROOM2', 'finished'), false);
  assert.equal(shouldAlertPairing('ROOM1', undefined, 'running'), false);
});

test('clubSort sorts online members first by rating and maps tournament status keys', () => {
  const members = [
    { id: 'off-hi', online: false, rating: 2200 },
    { id: 'on-lo', online: true, rating: 1400 },
    { id: 'on-hi', online: true, rating: 1900 },
    { id: 'undef-mid', rating: 1700 },
  ];
  const sorted = sortClubMembers(members);
  assert.deepEqual(
    sorted.map((m) => m.id),
    ['on-hi', 'on-lo', 'off-hi', 'undef-mid']
  );
  // Original array must not be mutated
  assert.equal(members[0].id, 'off-hi');
  assert.equal(countOnlineMembers(members), 2);
  assert.equal(countOnlineMembers([]), 0);

  assert.equal(clubTournamentStatusKey('running'), 'running');
  assert.equal(clubTournamentStatusKey('upcoming'), 'upcoming');
  assert.equal(clubTournamentStatusKey('cancelled'), 'cancelled');
  assert.equal(clubTournamentStatusKey('finished'), 'finished');
  assert.equal(clubTournamentStatusKey('unknown'), 'finished');
});

test('reconnectDelay applies bounded exponential backoff', () => {
  assert.equal(reconnectDelay(0), 1000);
  assert.equal(reconnectDelay(1), 1000);
  assert.equal(reconnectDelay(2), 2000);
  assert.equal(reconnectDelay(3), 4000);
  assert.equal(reconnectDelay(4), 8000);
  assert.equal(reconnectDelay(10), 8000);
});

test('strategyNote Wave 3 fallback motifs cover real opening lines in TR and EN', () => {
  const replayCases = [
    ['e4 e5 Ke2', /rok hakkı kayboldu/, /giving up castling rights/],
    ['d4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 g6 Nc3 Bxa6 Nf3 d6 e4 Bxf1 Kxf1 Bg7 g3 O-O Kg2', /Rakip vezir tahtadayken şah/, /enemy queen on the board/],
    ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6 Bc4 Bd7 O-O-O Rc8', /yarı açık c hattına/, /half-open c-file/],
    ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Rg1', /1\. sırada g hattına/, /1-rank to the g-file/],
    ['g3 e5 Nf3 e4 Nh4', /Kenardaki at \(h4\)/, /knight on the rim \(h4\)/],
    ['d4 Nf6 Nf3 Ne4', /At e4 merkez karesine/, /central square e4/],
    ['d4 f5 c4 Nf6 g3 e6 Bg2 Be7 Nf3 O-O O-O d6 Nc3 Qe8', /8\. sıraya döndü/, /8-rank/],
    ['c4 e5 Nc3 Nf6 Nf3 Nc6 e3 Bb4 Qc2 O-O Nd5 Re8 Qf5', /Vezir c2 karesinden f5 karesine/, /queen moved from c2 to f5/],
    ['d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nbd7 Re1 c6 Bf1', /geri çekilerek yeniden konuşlandı/, /retreated from e2 to f1/],
    ['d4 Nf6 c4 c5 d5 b5 cxb5 a6 bxa6 g6 Nc3 Bxa6 e4 Bxf1 Kxf1 d6 g3', /f3 çevresindeki/, /around f3/],
  ];
  for (const [line, trRe, enRe] of replayCases) {
    const g = new Chess();
    let last;
    for (const san of line.split(' ')) last = g.move(san);
    assert.ok(last, line);
    const tr = moveNote(last.before, last.san, last.after, false);
    const en = moveNote(last.before, last.san, last.after, true);
    assert.ok(tr && en, `missing note for: ${line}`);
    assert.match(tr, trRe, `TR mismatch for: ${line} -> ${tr}`);
    assert.match(en, enRe, `EN mismatch for: ${line} -> ${en}`);
  }

  // Open file rook move (no pawns on c-file for either side)
  const openBoard = new Chess('r4rk1/pp2pppp/8/8/8/8/PP2PPPP/R4RK1 w - - 0 1');
  const openMove = openBoard.move({ from: 'a1', to: 'c1' });
  assert.ok(openMove);
  assert.match(moveNote(openMove.before, openMove.san, openMove.after, false) || '', /açık c hattına/);
  assert.match(moveNote(openMove.before, openMove.san, openMove.after, true) || '', /open c-file/);
});

test('explainMistake explains Brilliant direct/indirect sacrifices, underpromotions, and Great moves in TR and EN', () => {
  // 1. Direct sacrifice with forced mate (Opera Qb8+)
  const op = new Chess('4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 16');
  const opMove = op.move('Qb8+');
  const direct = explainMistake({
    fenBefore: opMove.before,
    fenAfter: opMove.after,
    playedUci: opMove.lan,
    playedSan: opMove.san,
    color: 'w',
    bestMoveUci: opMove.lan,
    bestMoveSan: opMove.san,
    beforePvUci: [opMove.lan, 'd7b8', 'd1d8'],
    afterPvUci: ['d7b8', 'd1d8'],
    best1: { mate: 2 },
    played: { mate: 1 },
    classification: 'Brilliant',
    seeLossOnTarget: 9,
    wasTrapped: false,
    losesMaterialAlongPV: false,
    matBefore: 0,
    matBest1PV: 0,
    matPlayedPV: 0,
    directSacrifice: true,
    indirectSacrifice: false,
    sacrificedSquare: 'b8',
  });
  assert.ok(direct);
  assert.equal(direct.motif, 'brilliantSacrifice');
  assert.match(direct.textTr, /b8.*vezir.*1 hamlede zorunlu mata/i);
  assert.match(direct.textEn, /sacrifices the queen on b8.*mate in 1/i);
  assert.deepEqual(direct.targetSquares, ['b8']);

  // 2. Indirect sacrifice (Nxe5 leaving Qd1 hanging to Bh5)
  const ind = new Chess('rn1qkbnr/ppp2ppp/8/4p2b/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5');
  const indMove = ind.move('Nxe5');
  const indirect = explainMistake({
    fenBefore: indMove.before,
    fenAfter: indMove.after,
    playedUci: indMove.lan,
    playedSan: indMove.san,
    color: 'w',
    bestMoveUci: indMove.lan,
    bestMoveSan: indMove.san,
    beforePvUci: [indMove.lan, 'h5d1'],
    afterPvUci: ['h5d1'],
    best1: { cp: 450 },
    played: { cp: 450 },
    classification: 'Brilliant',
    seeLossOnTarget: 0,
    wasTrapped: false,
    losesMaterialAlongPV: false,
    matBefore: 0,
    matBest1PV: 0,
    matPlayedPV: 0,
    directSacrifice: false,
    indirectSacrifice: true,
    sacrificedSquare: 'd1',
  });
  assert.ok(indirect);
  assert.equal(indirect.motif, 'indirectSacrifice');
  assert.match(indirect.textTr, /d1.*vezir/i);
  assert.match(indirect.textEn, /queen on d1/i);
  assert.deepEqual(indirect.targetSquares, ['d1']);

  // 3. Tactical underpromotion (=N)
  const up = explainMistake({
    fenBefore: '4k3/3P4/8/8/8/8/8/4K3 w - - 0 1',
    fenAfter: '4k3/8/8/8/8/8/8/4K3 w - - 0 1',
    playedUci: 'd7d8n',
    playedSan: 'd8=N',
    color: 'w',
    bestMoveUci: 'd7d8n',
    bestMoveSan: 'd8=N',
    beforePvUci: ['d7d8n'],
    afterPvUci: [],
    best1: { cp: 300 },
    played: { cp: 300 },
    classification: 'Brilliant',
    seeLossOnTarget: 0,
    wasTrapped: false,
    losesMaterialAlongPV: false,
    matBefore: 0,
    matBest1PV: 0,
    matPlayedPV: 0,
    isPromotion: true,
    isQueenPromotion: false,
  });
  assert.ok(up);
  assert.equal(up.motif, 'underpromotion');
  assert.match(up.textTr, /alt terfi.*at/i);
  assert.match(up.textEn, /underpromotion.*knight/i);

  // 4. Great defensive save vs crushing
  const save = explainMistake({
    fenBefore: '4k3/8/8/8/8/8/8/4K3 w - - 0 1',
    fenAfter: '4k3/8/8/8/8/8/8/4K3 b - - 0 1',
    playedUci: 'e1f1',
    playedSan: 'Kf1',
    color: 'w',
    bestMoveUci: 'e1f1',
    bestMoveSan: 'Kf1',
    beforePvUci: ['e1f1'],
    afterPvUci: [],
    best1: { cp: 0 },
    best2: { cp: -300 },
    played: { cp: 0 },
    classification: 'Great',
    seeLossOnTarget: 0,
    wasTrapped: false,
    losesMaterialAlongPV: false,
    matBefore: 0,
    matBest1PV: 0,
    matPlayedPV: 0,
  });
  assert.ok(save);
  assert.equal(save.motif, 'greatMove');
  assert.equal(save.puzzleTheme, 'defensiveMove');
  assert.match(save.textTr, /kurtaran tek güçlü savunma/);
});

test('positionalFilter filters by category and completion state accurately', async () => {
  const { countPositionalByCategory, filterPositionalStudies } = await import(
    '../web/src/utils/positionalFilter.ts'
  );
  const sample = [
    { id: 'a', category: 'structure' },
    { id: 'b', category: 'structure' },
    { id: 'c', category: 'endgame' },
    { id: 'd', category: 'attack' },
  ];
  assert.deepEqual(countPositionalByCategory(sample), {
    all: 4,
    structure: 2,
    pieces: 0,
    attack: 1,
    endgame: 1,
  });
  assert.deepEqual(
    filterPositionalStudies(sample, { category: 'structure', onlyIncomplete: false, completedIds: ['a'] }).map((s) => s.id),
    ['a', 'b']
  );
  assert.deepEqual(
    filterPositionalStudies(sample, { category: 'structure', onlyIncomplete: true, completedIds: ['a'] }).map((s) => s.id),
    ['b']
  );
  assert.deepEqual(
    filterPositionalStudies(sample, { category: 'all', onlyIncomplete: true, completedIds: ['a', 'c'] }).map((s) => s.id),
    ['b', 'd']
  );
});

test('worker route HTTP and ChessRoom validation helpers enforce security and format rules', async () => {
  const { extractAuthToken, getClientIp, isOriginAllowed } = await import(
    '../worker/src/routes/http.ts'
  );
  const { isValidSquare, normalizePromotion, sanitizeChatText } = await import(
    '../worker/src/room/validation.ts'
  );

  // Never extract secrets from URL query string
  const reqWithQuery = new Request('https://cloudchess.online/api/auth/me?token=secret123');
  assert.equal(extractAuthToken(reqWithQuery), '');
  const reqWithBearer = new Request('https://cloudchess.online/api/auth/me', {
    headers: { Authorization: 'Bearer tok_abc' },
  });
  assert.equal(extractAuthToken(reqWithBearer), 'tok_abc');
  assert.equal(
    getClientIp(new Request('https://cloudchess.online/', { headers: { 'CF-Connecting-IP': '1.2.3.4' } })),
    '1.2.3.4'
  );
  assert.equal(isOriginAllowed('https://cloudchess.online', { ALLOWED_ORIGINS: 'https://cloudchess.online' }), true);
  assert.equal(isOriginAllowed('https://evil.example', { ALLOWED_ORIGINS: 'https://cloudchess.online' }), false);
  assert.equal(isOriginAllowed('http://127.0.0.1:5173', {}), true);

  // ChessRoom validation helpers
  assert.equal(sanitizeChatText('  hi\u0000\u0007there  ', 10), 'hithere');
  assert.equal(sanitizeChatText('x'.repeat(300), 240).length, 240);
  assert.equal(sanitizeChatText(123), '');
  assert.equal(isValidSquare('e4'), true);
  assert.equal(isValidSquare('i9'), false);
  assert.equal(isValidSquare('e4e5'), false);
  assert.equal(normalizePromotion('n'), 'n');
  assert.equal(normalizePromotion('k'), undefined);
});

test('criticalMoments and Insights classTotals/bestMoments work across new and legacy summaries', async () => {
  const { findNextCriticalPly, getCriticalPlies, summarizeCriticalCounts } = await import(
    '../web/src/utils/criticalMoments.ts'
  );
  const moves = [
    { ply: 1, classification: 'Book' },
    { ply: 5, classification: 'Brilliant' },
    { ply: 8, classification: 'Mistake' },
    { ply: 11, classification: 'Great' },
    { ply: 14, classification: 'Blunder' },
  ];
  assert.deepEqual(getCriticalPlies(moves, 'all'), [5, 11, 14]);
  assert.deepEqual(getCriticalPlies(moves, 'brilliant'), [5, 11]);
  assert.deepEqual(getCriticalPlies(moves, 'mistakes'), [8, 14]);
  assert.equal(findNextCriticalPly(moves, 0, 'next'), 5);
  assert.equal(findNextCriticalPly(moves, 14, 'next'), 5);
  assert.equal(findNextCriticalPly(moves, 0, 'prev'), 14);
  assert.deepEqual(summarizeCriticalCounts(moves), { all: 3, brilliant: 2, mistakes: 2 });

  // Insights aggregation with one new summary (with highlights) and one legacy summary (no highlights)
  const empty = () => ({ Brilliant: 0, Great: 0, Best: 0, Book: 0, Good: 0, Miss: 0, Inaccuracy: 0, Mistake: 0, Blunder: 0 });
  const games = [
    {
      id: 'g1',
      date: '2026-12-10T10:00:00Z',
      source: 'cloudchess',
      whiteName: 'Ali',
      blackName: 'Veli',
      userColor: 'w',
      result: '1-0',
      pgn: '1. e4 e5',
      analysisSummary: {
        analyzedAt: '2026-12-10T10:00:00Z',
        depth: 12,
        whiteAccuracy: 92,
        blackAccuracy: 80,
        whiteAcpl: 15,
        blackAcpl: 35,
        phaseAccuracy: { opening: { w: 95 }, middlegame: { w: 90 }, endgame: {} },
        classCounts: {
          w: { ...empty(), Brilliant: 1, Great: 2, Best: 5 },
          b: { ...empty(), Blunder: 1 },
        },
        mistakes: [],
        highlights: [
          { ply: 7, color: 'w', classification: 'Great', san: 'Nd5', fenBefore: 'f1', textTr: 'Harika', textEn: 'Great' },
          { ply: 15, color: 'w', classification: 'Brilliant', san: 'Bxh7+', fenBefore: 'f2', textTr: 'Parlak', textEn: 'Brilliant' },
          { ply: 16, color: 'b', classification: 'Brilliant', san: 'Qxc3', fenBefore: 'f3', textTr: 'Rakip', textEn: 'Opp' },
        ],
      },
    },
    {
      id: 'g2',
      date: '2026-12-09T10:00:00Z',
      source: 'cloudchess',
      whiteName: 'Ali',
      blackName: 'Can',
      userColor: 'w',
      result: '1-0',
      pgn: '1. d4 d5',
      analysisSummary: {
        analyzedAt: '2026-12-09T10:00:00Z',
        depth: 12,
        whiteAccuracy: 84,
        blackAccuracy: 78,
        whiteAcpl: 25,
        blackAcpl: 40,
        phaseAccuracy: { opening: { w: 84 }, middlegame: {}, endgame: {} },
        classCounts: {
          w: { ...empty(), Brilliant: 1, Good: 4 },
          b: { ...empty() },
        },
        mistakes: [],
      },
    },
  ];
  const report = computePersonalInsights(games, ['Ali']);
  assert.equal(report.brilliantCount, 2);
  assert.equal(report.greatCount, 2);
  assert.equal(report.totalClassifiedMoves, 13);
  assert.equal(report.classTotals.Best, 5);
  assert.equal(report.bestMoments.length, 2);
  assert.equal(report.bestMoments[0].classification, 'Brilliant');
  assert.equal(report.bestMoments[0].san, 'Bxh7+');
  assert.equal(report.bestMoments[1].san, 'Nd5');
});

test('annotatedPgn formats eval tags, NAGs, TR/EN comments, custom Black-to-move FEN and round-trips through chess.js', async () => {
  const { formatEvalTag, classificationToNag, buildAnnotatedPgn } = await import(
    '../web/src/utils/annotatedPgn.ts'
  );
  assert.equal(formatEvalTag({ cp: 145 }), '1.45');
  assert.equal(formatEvalTag({ cp: -80 }), '-0.80');
  assert.equal(formatEvalTag({ mate: 3 }), '#3');
  assert.equal(formatEvalTag({ mated: 'b' }), '#0');
  assert.equal(formatEvalTag({ mated: 'w' }), '#-0');
  assert.equal(classificationToNag('Brilliant'), '$3');
  assert.equal(classificationToNag('Great'), '$1');
  assert.equal(classificationToNag('Inaccuracy'), '$6');
  assert.equal(classificationToNag('Mistake'), '$2');
  assert.equal(classificationToNag('Miss'), '$4');
  assert.equal(classificationToNag('Blunder'), '$4');
  assert.equal(classificationToNag('Good'), '');

  const c = new Chess();
  const m1 = c.move('e4');
  const m2 = c.move('e5');
  const m3 = c.move('Qh5');
  const emptyCounts = () => ({
    Brilliant: 0, Great: 0, Best: 0, Book: 0, Good: 0, Miss: 0, Inaccuracy: 0, Mistake: 0, Blunder: 0,
  });
  const analysis = {
    moves: [
      {
        ply: 1, san: m1.san, uci: 'e2e4', fenBefore: m1.before, fenAfter: m1.after, color: 'w',
        evalBefore: { cp: 20 }, evalAfter: { cp: 30 }, winBeforeWhite: 51, winAfterWhite: 52,
        bestMoveUci: 'e2e4', bestMoveSan: 'e4', pvSan: ['e4'], winDrop: 0, cpLoss: 0, accuracy: 98,
        classification: 'Book',
      },
      {
        ply: 2, san: m2.san, uci: 'e7e5', fenBefore: m2.before, fenAfter: m2.after, color: 'b',
        evalBefore: { cp: 30 }, evalAfter: { cp: 35 }, winBeforeWhite: 52, winAfterWhite: 52,
        bestMoveUci: 'e7e5', bestMoveSan: 'e5', pvSan: ['e5'], winDrop: 0, cpLoss: 5, accuracy: 96,
        classification: 'Good',
      },
      {
        ply: 3, san: m3.san, uci: 'd1h5', fenBefore: m3.before, fenAfter: m3.after, color: 'w',
        evalBefore: { cp: 35 }, evalAfter: { cp: -90 }, winBeforeWhite: 52, winAfterWhite: 41,
        bestMoveUci: 'g1f3', bestMoveSan: 'Nf3', pvSan: ['Nf3'], winDrop: 11, cpLoss: 125, accuracy: 62,
        classification: 'Mistake',
        explanation: {
          motif: 'earlyQueen',
          textTr: 'Vezir {erken} çıktı.',
          textEn: 'Queen {early} out.',
        },
      },
    ],
    whiteAccuracy: 80, blackAccuracy: 96, whiteAcpl: 62, blackAcpl: 5,
    whiteEstimatedElo: 1400, blackEstimatedElo: 1800,
    phaseAccuracy: { opening: { w: 80, b: 96 }, middlegame: {}, endgame: {} },
    classCounts: { w: emptyCounts(), b: emptyCounts() },
  };

  const pgnTr = buildAnnotatedPgn({
    analysis,
    whiteName: 'Ali',
    blackName: 'Veli',
    result: '0-1',
    opening: { eco: 'C20', name: 'Wayward Queen' },
    lang: 'tr',
    date: '2026.12.20',
  });
  assert.ok(pgnTr.includes('[ECO "C20"]'));
  assert.ok(pgnTr.includes('$2'));
  assert.ok(pgnTr.includes('[%eval -0.90]'));
  assert.ok(pgnTr.includes('Vezir (erken) çıktı.'));
  assert.ok(pgnTr.includes('En iyi: Nf3'));
  const parsedTr = new Chess();
  parsedTr.loadPgn(pgnTr);
  assert.deepEqual(parsedTr.history(), ['e4', 'e5', 'Qh5']);

  const pgnEn = buildAnnotatedPgn({ analysis, lang: 'en', result: '*' });
  assert.ok(pgnEn.includes('Queen (early) out.'));
  assert.ok(pgnEn.includes('Best: Nf3'));

  // Custom Black-to-move initialFen round-trip
  const customFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
  const cb = new Chess(customFen);
  const cm = cb.move('c5');
  const pgnCustom = buildAnnotatedPgn({
    analysis: {
      ...analysis,
      initialFen: customFen,
      moves: [{
        ply: 1, san: cm.san, uci: 'c7c5', fenBefore: cm.before, fenAfter: cm.after, color: 'b',
        evalBefore: { cp: 30 }, evalAfter: { cp: 25 }, winBeforeWhite: 52, winAfterWhite: 51,
        bestMoveUci: 'c7c5', bestMoveSan: 'c5', pvSan: ['c5'], winDrop: 0, cpLoss: 0, accuracy: 99,
        classification: 'Brilliant',
      }],
    },
    lang: 'en',
  });
  assert.ok(pgnCustom.includes('[SetUp "1"]'));
  assert.ok(pgnCustom.includes('1... c5 $3'));
  const parsedCustom = new Chess();
  parsedCustom.loadPgn(pgnCustom);
  assert.deepEqual(parsedCustom.history(), ['c5']);
});

test('openingTraps has >= 20 traps and trapFilter classifies and filters accurately', async () => {
  const { traps } = await import('../web/src/data/openingTraps.ts');
  const { classifyTrapMeta, countTrapsByGroup, filterTraps } = await import(
    '../web/src/utils/trapFilter.ts'
  );
  assert.ok(traps.length >= 20, `expected >= 20 traps, got ${traps.length}`);
  const counts = countTrapsByGroup(traps);
  assert.equal(counts.all, traps.length);
  assert.equal(counts.e4 + counts.d4 + counts.other, traps.length);
  assert.ok(counts.e4 >= 10 && counts.d4 >= 5 && counts.other >= 2);

  assert.deepEqual(classifyTrapMeta('e4 e5 Qh5'), { group: 'e4', defender: 'b' });
  assert.deepEqual(classifyTrapMeta('d4 d5 c4 e6'), { group: 'd4', defender: 'w' });
  assert.deepEqual(classifyTrapMeta('Nf3 d5 e4'), { group: 'other', defender: 'b' });

  const studied = new Set([traps[0][1], traps[3][1]]);
  const d4Unstudied = filterTraps(traps, 'd4', 'all', studied, true);
  assert.ok(d4Unstudied.every((item) => item.group === 'd4' && !studied.has(item.trap[1])));
  const whiteDef = filterTraps(traps, 'all', 'w');
  assert.ok(whiteDef.length > 0 && whiteDef.every((item) => item.defender === 'w'));
});

test('repertoireStats computes FSRS maturity buckets and exports valid PGN', async () => {
  const { State, summarizeRepertoireMaturity, exportRepertoireToPgn } = await import(
    '../web/src/utils/repertoireStats.ts'
  );
  const { createRepertoireEntry } = await import('../web/src/utils/repertoire.ts');
  const now = 1_700_000_000_000;

  const b = new Chess();
  const m1 = b.move('e4');
  const m2 = b.move('c5');
  const m3 = b.move('Nf3');

  const eNew = createRepertoireEntry({
    color: 'w', fenBefore: m1.before, uci: 'e2e4', san: m1.san, fenAfter: m1.after,
    openingName: 'Sicilian', note: 'Main {line}', nowMs: now,
  });
  const eLearning = {
    ...createRepertoireEntry({
      color: 'w', fenBefore: m3.before, uci: 'g1f3', san: m3.san, fenAfter: m3.after,
      openingName: 'Sicilian', nowMs: now,
    }),
    repetitions: 2,
    intervalDays: 6,
    dueAt: now + 86_400_000,
    memory: { state: State.Learning, scheduled_days: 6, due: new Date(now + 86_400_000) },
  };
  const eMature = {
    ...createRepertoireEntry({
      color: 'b', fenBefore: m2.before, uci: 'c7c5', san: m2.san, fenAfter: m2.after,
      openingName: 'Sicilian', nowMs: now,
    }),
    repetitions: 5,
    intervalDays: 30,
    dueAt: now + 30 * 86_400_000,
  };

  const summary = summarizeRepertoireMaturity([eNew, eLearning, eMature], now);
  assert.equal(summary.total, 3);
  assert.equal(summary.newCards, 1);
  assert.equal(summary.learning, 1);
  assert.equal(summary.mature, 1);
  assert.equal(summary.due, 1);
  assert.equal(summary.byColor.w.total, 2);
  assert.equal(summary.byColor.b.mature, 1);

  const pgn = exportRepertoireToPgn([eNew, eLearning, eMature], { color: 'w' });
  const chunks = pgn.split(/\n\n(?=\[Event )/);
  assert.equal(chunks.length, 1);
  for (const chunk of chunks) {
    const parser = new Chess();
    parser.loadPgn(chunk);
    assert.ok(parser.history().length >= 3);
  }
  assert.ok(pgn.includes('Main (line)'));
});

test('historyFilter filters by query/source/result/analysis/brilliant, summarizes counts and exports PGN', async () => {
  const {
    DEFAULT_HISTORY_FILTER,
    filterHistoryGames,
    summarizeHistoryCounts,
    exportGamesToPgn,
  } = await import('../web/src/utils/historyFilter.ts');

  const empty = () => ({
    Brilliant: 0, Great: 0, Best: 0, Book: 0, Good: 0, Miss: 0, Inaccuracy: 0, Mistake: 0, Blunder: 0,
  });
  const games = [
    {
      id: 'g1', source: 'cloudchess', date: '2026-12-10T10:00:00Z', whiteName: 'Ahmet', blackName: 'Defne',
      result: '1-0', pgn: '1. e4 e5 2. Nf3 Nc6 1-0', opening: 'Italian Game', eco: 'C50',
      whiteAccuracy: 92, blackAccuracy: 80,
      analysisSummary: {
        analyzedAt: '2026-12-10T10:05:00Z', depth: 14, whiteAccuracy: 92, blackAccuracy: 80,
        whiteAcpl: 15, blackAcpl: 35, phaseAccuracy: { opening: {}, middlegame: {}, endgame: {} },
        classCounts: { w: { ...empty(), Brilliant: 1 }, b: empty() }, mistakes: [],
      },
    },
    {
      id: 'g2', source: 'lichess', date: '2026-12-09T10:00:00Z', whiteName: 'Can', blackName: 'Mert',
      result: '0-1', pgn: '[Event "Lichess"]\n[White "Can"]\n[Black "Mert"]\n[Result "0-1"]\n\n1. d4 d5 0-1',
      opening: 'Queen Gambit', eco: 'D06',
    },
  ];

  const counts = summarizeHistoryCounts(games);
  assert.equal(counts.total, 2);
  assert.equal(counts.analyzed, 1);
  assert.equal(counts.brilliantGames, 1);
  assert.equal(counts.bySource.cloudchess, 1);
  assert.equal(counts.bySource.lichess, 1);

  assert.equal(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, query: 'c50' }).length, 1);
  assert.equal(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, source: 'lichess' }).length, 1);
  assert.equal(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, result: '0-1' }).length, 1);
  assert.equal(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, analysis: 'analyzed' }).length, 1);
  assert.equal(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, analysis: 'unanalyzed' }).length, 1);
  assert.equal(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, analysis: 'brilliant' }).length, 1);

  const exported = exportGamesToPgn(games);
  assert.ok(exported.includes('[White "Ahmet"]'));
  assert.ok(exported.includes('[Event "Lichess"]'));
  const g1Only = exportGamesToPgn([games[0]]);
  const p = new Chess();
  p.loadPgn(g1Only);
  assert.deepEqual(p.history(), ['e4', 'e5', 'Nf3', 'Nc6']);
});

test('positionSummary builds legal null-move FENs and detects hanging pieces, bishop pair, pawns and king status', async () => {
  const { buildNullMoveFen, summarizePosition } = await import(
    '../web/src/utils/positionSummary.ts'
  );
  // Start position
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const nullFen = buildNullMoveFen(startFen);
  assert.ok(nullFen && nullFen.includes(' b KQkq - '));

  // Black king in check -> buildNullMoveFen returns null
  const inCheckFen = 'rnbqkbnr/ppppp1pp/8/5p1Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2';
  assert.equal(buildNullMoveFen(inCheckFen), null);

  // En passant cleared & fullmove incremented when flipping b -> w
  const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
  const flipped = buildNullMoveFen(afterE4);
  assert.ok(flipped && flipped.endsWith(' w KQkq - 0 2'));

  // Position with hanging knight on e5, castled white king, passed d-pawn, isolated a-pawn, doubled f-pawns
  const testFen = 'r3k3/8/8/4n3/3P4/5P2/5P1P/5RK1 w - - 0 20';
  const s = summarizePosition(testFen);
  assert.equal(s.kingStatus.w, 'castled');
  assert.equal(s.kingStatus.b, 'center');
  assert.equal(s.pawns.w.doubled, 1);
  assert.ok(s.pawns.w.passed.includes('d4'));
  assert.ok(s.pawns.w.isolated.includes('d4'));
  assert.equal(s.bishopPair.w, false);
  // Material: White has R+4P=9, Black has R+N=8 -> +1
  assert.equal(s.materialDiff, 1);

  // Hanging piece detection: undefended knight on e5 attacked by white rook on e1
  const hangFen = '4k3/8/8/4n3/8/8/8/4R1K1 w - - 0 1';
  const sh = summarizePosition(hangFen);
  assert.ok(sh.hanging.b.includes('e5'));
});

test('timeStats computes spent time, averages, longest thinks and fast mistakes from PGN clocks', async () => {
  const { computeMoveTimeStats } = await import('../web/src/utils/timeStats.ts');
  const pgn = '1. e4 { [%clk 0:03:00] } e5 { [%clk 0:03:00] } 2. Nf3 { [%clk 0:02:58] } Nc6 { [%clk 0:02:40] } 3. Qh5 { [%clk 0:02:56] } Nf6 { [%clk 0:02:10] }';
  const mk = (ply, color, san, classification) => ({ ply, color, san, classification });
  const moves = [
    mk(1, 'w', 'e4', 'Book'),
    mk(2, 'b', 'e5', 'Book'),
    mk(3, 'w', 'Nf3', 'Good'),
    mk(4, 'b', 'Nc6', 'Good'),
    mk(5, 'w', 'Qh5', 'Blunder'),
    mk(6, 'b', 'Nf6', 'Best'),
  ];
  const stats = computeMoveTimeStats(pgn, moves);
  assert.ok(stats);
  assert.equal(stats.avgSpent.w, 2);
  assert.equal(stats.avgSpent.b, 25);
  assert.equal(stats.longestMoves[0].san, 'Nf6');
  assert.equal(stats.longestMoves[0].spentSec, 30);
  assert.equal(stats.fastMistakes.length, 1);
  assert.equal(stats.fastMistakes[0].san, 'Qh5');

  // Missing clock data -> null
  assert.equal(computeMoveTimeStats('1. e4 e5 2. Nf3 Nc6', moves.slice(0, 4)), null);
});

test('openingStudy includes >= 30 families, pawn structures and hidden gem detection', async () => {
  const { openingFamilyCount, openingStructureOf, isHiddenGem } = await import(
    '../web/src/utils/openingStudy.ts'
  );
  assert.ok(openingFamilyCount() >= 30);
  assert.ok(openingStructureOf('Sicilian Defense: Najdorf', false));
  assert.ok(openingStructureOf('Grünfeld Defense: Exchange', true));
  assert.ok(openingStructureOf('Slav Defense', false));

  assert.equal(
    isHiddenGem({ white: 60, draws: 10, black: 30, total: 100 }, 'w', 1000),
    true
  );
  // Too popular (> 18%) -> not a hidden gem
  assert.equal(
    isHiddenGem({ white: 300, draws: 50, black: 50, total: 400 }, 'w', 1000),
    false
  );
  // Too few games -> not a hidden gem
  assert.equal(
    isHiddenGem({ white: 15, draws: 0, black: 0, total: 15 }, 'w', 1000),
    false
  );
});

test('openingReport aggregates W/D/L, score percentage, opening accuracy and sample lines', async () => {
  const { computeOpeningReport } = await import('../web/src/utils/openingReport.ts');
  const games = [
    {
      id: '1', source: 'cloudchess', date: '2026-12-01', result: '1-0', userColor: 'w',
      opening: 'C50 Italian Game', eco: 'C50', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 1-0',
      analysisSummary: { phaseAccuracy: { opening: { w: 90 } } },
    },
    {
      id: '2', source: 'cloudchess', date: '2026-12-02', result: '1-0', userColor: 'w',
      opening: 'C50 Italian Game', eco: 'C50', pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 1-0',
      analysisSummary: { phaseAccuracy: { opening: { w: 80 } } },
    },
    {
      id: '3', source: 'cloudchess', date: '2026-12-03', result: '0-1', userColor: 'w',
      opening: 'B20 Sicilian Defense', eco: 'B20', pgn: '1. e4 c5 2. Nf3 0-1',
    },
    {
      id: '4', source: 'cloudchess', date: '2026-12-04', result: '0-1', userColor: 'w',
      opening: 'B20 Sicilian Defense', eco: 'B20', pgn: '1. e4 c5 2. Nc3 0-1',
    },
  ];
  const rep = computeOpeningReport(games, 'w');
  assert.equal(rep.totalGames, 4);
  assert.equal(rep.rows.length, 2);
  assert.equal(rep.strongest[0].eco, 'C50');
  assert.equal(rep.strongest[0].scorePct, 100);
  assert.equal(rep.strongest[0].avgOpeningAcc, 85);
  assert.equal(rep.struggling[0].eco, 'B20');
  assert.equal(rep.struggling[0].scorePct, 0);
  assert.ok(rep.strongest[0].sampleLine.startsWith('e4 e5'));
});

test('repertoireGaps finds the most frequent unanswered opponent moves in best-first order', async () => {
  const { findRepertoireGaps } = await import('../web/src/utils/repertoireGaps.ts');
  const { createRepertoireEntry } = await import('../web/src/utils/repertoire.ts');
  const b = new Chess();
  const m1 = b.move('e4');
  const entries = [
    createRepertoireEntry({
      color: 'w', fenBefore: m1.before, uci: 'e2e4', san: 'e4', fenAfter: m1.after,
    }),
  ];

  const afterE4 = m1.after;
  const { gaps, scannedPositions } = await findRepertoireGaps({
    entries,
    side: 'w',
    maxDepth: 4,
    queryMoves: async (fen) => {
      if (fen.split(' ', 4).join(' ') === afterE4.split(' ', 4).join(' ')) {
        return [
          { san: 'e5', uci: 'e7e5', white: 250, draws: 100, black: 250, total: 600, source: 'sample' },
          { san: 'c5', uci: 'c7c5', white: 150, draws: 50, black: 200, total: 400, source: 'sample' },
        ];
      }
      return [];
    },
  });
  assert.equal(scannedPositions, 1);
  assert.equal(gaps.length, 2);
  assert.equal(gaps[0].opponentMoveSan, 'e5');
  assert.equal(gaps[0].oneInGames, 2); // 1 / 0.6 = 1.67 -> round 2
  assert.equal(gaps[1].opponentMoveSan, 'c5');
  assert.deepEqual(gaps[0].lineSans, ['e4', 'e5']);
});

test('importMultiPgnIntoRepertoire parses multiple games, nested variations and comments', async () => {
  const { importMultiPgnIntoRepertoire } = await import('../web/src/utils/repertoire.ts');
  const raw = `[Event "Study 1"]
[Opening "Sicilian"]

1. e4 { main center } c5 2. Nf3 (2. Nc3 Nc6 3. g3) 2... d6 3. d4 cxd4 *

[Event "Study 2"]
[Opening "French"]

1. e4 e6 2. d4 d5 (2... Nf6 3. e5) 3. Nc3 *`;

  const whiteCards = importMultiPgnIntoRepertoire(raw, 'w', 10);
  const sans = new Set(whiteCards.map((c) => c.san));
  assert.ok(sans.has('e4'));
  assert.ok(sans.has('Nf3'));
  assert.ok(sans.has('Nc3'));
  assert.ok(sans.has('g3'));
  assert.ok(sans.has('d4'));
  assert.ok(sans.has('e5'));
  const e4Card = whiteCards.find((c) => c.san === 'e4');
  assert.equal(e4Card?.note, 'main center');
  // Deduplicated: only one e4 card from the starting position
  assert.equal(whiteCards.filter((c) => c.san === 'e4').length, 1);
});

test('starterLines group filters partition all 24 curated opening lines and openingNotes has 200+ bilingual entries', async () => {
  const {
    classifyStarterGroup,
    filterStarterLines,
    countStarterLinesByGroup,
  } = await import('../web/src/utils/openingWorkout.ts');
  const { openingNotes } = await import('../web/src/data/openingNotes.ts');

  const counts = countStarterLinesByGroup();
  assert.equal(counts.all, 24);
  assert.equal(counts.e4 + counts.d4 + counts.other, 24);
  assert.ok(counts.e4 >= 10 && counts.d4 >= 8 && counts.other >= 2);
  assert.equal(filterStarterLines('all').length, 24);
  assert.equal(filterStarterLines('e4').length, counts.e4);
  assert.equal(filterStarterLines('d4').length, counts.d4);
  assert.equal(filterStarterLines('other').length, counts.other);
  for (const row of filterStarterLines('e4')) assert.equal(classifyStarterGroup(row[4]), 'e4');
  for (const row of filterStarterLines('d4')) assert.equal(classifyStarterGroup(row[4]), 'd4');
  for (const row of filterStarterLines('other')) assert.equal(classifyStarterGroup(row[4]), 'other');

  const noteKeys = Object.keys(openingNotes);
  assert.ok(noteKeys.length >= 202, `expected >= 202 openingNotes entries, got ${noteKeys.length}`);
  for (const key of noteKeys) {
    const [, tr, en] = openingNotes[key];
    assert.ok(tr.length > 20 && en.length > 20, `Short openingNote for ${key}`);
    assert.equal(/[ğşçıİ]/.test(en), false, `Turkish diacritic in EN openingNote for ${key}`);
  }
});

test('endgameFilter summarizes 30 long + 80 short lessons, filters by goal/side/format/query, and recommends least-completed category', async () => {
  const {
    filterEndgameLessons,
    summarizeEndgameProgress,
    pickRecommendedEndgameLesson,
    pickRandomUnfinishedLesson,
  } = await import('../web/src/utils/endgameFilter.ts');

  const summary = summarizeEndgameProgress(ENDGAME_LESSONS, ['mate_kq', 'rook_vancura']);
  assert.equal(summary.total, 110);
  assert.equal(summary.longTotal, 30);
  assert.equal(summary.shortTotal, 80);
  assert.equal(summary.done, 2);
  assert.equal(summary.longDone, 2);
  assert.equal(summary.shortDone, 0);
  assert.equal(summary.byCategory.reduce((acc, c) => acc + c.total, 0), 110);

  const drawBlackLong = filterEndgameLessons(
    ENDGAME_LESSONS,
    ['rook_vancura'],
    { category: 'rook_endgames', format: 'long', goal: 'draw', side: 'b', unfinished: true, query: '' },
    'en'
  );
  assert.ok(drawBlackLong.some((l) => l.id === 'rook_short_side'));
  assert.equal(drawBlackLong.some((l) => l.id === 'rook_vancura'), false);
  assert.ok(drawBlackLong.every((l) => l.goal === 'draw' && l.playerColor === 'b' && !l.line));

  const lucenaSearch = filterEndgameLessons(
    ENDGAME_LESSONS,
    [],
    { category: 'all', format: 'all', goal: 'all', side: 'all', unfinished: false, query: 'Lucena' },
    'en'
  );
  assert.equal(lucenaSearch.length, 1);
  assert.equal(lucenaSearch[0].id, 'rook_lucena');

  // With basic_mates partially done, pawn_endgames (0% done) should be recommended first with a long lesson
  const rec = pickRecommendedEndgameLesson(ENDGAME_LESSONS, ['mate_kq'], 'mate_kq');
  assert.equal(rec?.category, 'pawn_endgames');
  assert.equal(Boolean(rec?.line), false);

  // Random unfinished avoids currentId when alternatives exist, and returns null if all done
  const rand = pickRandomUnfinishedLesson(ENDGAME_LESSONS, [], ENDGAME_LESSONS[0].id, () => 0);
  assert.notEqual(rand?.id, ENDGAME_LESSONS[0].id);
  const allDone = pickRandomUnfinishedLesson(ENDGAME_LESSONS, ENDGAME_LESSONS.map((l) => l.id));
  assert.equal(allDone, null);
});








test('backup allowlist strips auth secrets, rejects invalid schema, and merges vs replaces', () => {
  assert.ok(!BACKUP_ALLOWED_LS_KEYS.includes('cloudchess_auth_token'));
  assert.ok(!BACKUP_ALLOWED_LS_KEYS.includes('cloudchess_account_code'));
  assert.ok(!BACKUP_ALLOWED_LS_KEYS.includes('cloudchess_lichess_session_v1'));

  assert.equal(sanitizeBackupPayload(null).ok, false);
  assert.equal(sanitizeBackupPayload({ format: 'wrong', schemaVersion: 1 }).ok, false);
  assert.equal(sanitizeBackupPayload({ format: BACKUP_FORMAT, schemaVersion: 999 }).ok, false);

  const sanitized = sanitizeBackupPayload({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    localStorage: {
      cloudchess_settings_v1: '{"boardTheme":"green"}',
      cloudchess_endgame_progress_v1: JSON.stringify({
        completedIds: ['lucena', 'philidor'],
        attempts: { lucena: 3, philidor: 1 },
      }),
      cloudchess_auth_token: 'SECRET_MUST_DROP',
      cloudchess_account_code: 'CC-AAAA-BBBB',
      cloudchess_lichess_session_v1: '{"accessToken":"lip_secret"}',
      cloudchess_room_token_ABCDEF: 'room-secret',
    },
    games: [],
    repertoire: [],
  });
  assert.equal(sanitized.ok, true);
  assert.equal(sanitized.data.localStorage.cloudchess_auth_token, undefined);
  assert.equal(sanitized.data.localStorage.cloudchess_account_code, undefined);
  assert.equal(sanitized.data.localStorage.cloudchess_lichess_session_v1, undefined);
  assert.equal(sanitized.data.localStorage.cloudchess_room_token_ABCDEF, undefined);
  assert.equal(sanitized.data.localStorage.cloudchess_settings_v1, '{"boardTheme":"green"}');

  const current = {
    cloudchess_settings_v1: '{"boardTheme":"brown"}',
    cloudchess_endgame_progress_v1: JSON.stringify({
      completedIds: ['lucena', 'opposition'],
      attempts: { lucena: 5, opposition: 2 },
    }),
  };
  const merged = mergeBackupLocalStorage(current, sanitized.data.localStorage, 'merge');
  assert.equal(merged.cloudchess_settings_v1, '{"boardTheme":"brown"}');
  const mergedEndgame = JSON.parse(merged.cloudchess_endgame_progress_v1);
  assert.deepEqual(mergedEndgame.completedIds.sort(), ['lucena', 'opposition', 'philidor']);
  assert.equal(mergedEndgame.attempts.lucena, 5);
  assert.equal(mergedEndgame.attempts.philidor, 1);

  const replaced = mergeBackupLocalStorage(current, sanitized.data.localStorage, 'replace');
  assert.equal(replaced.cloudchess_settings_v1, '{"boardTheme":"green"}');
  const replacedEndgame = JSON.parse(replaced.cloudchess_endgame_progress_v1);
  assert.deepEqual(replacedEndgame.completedIds.sort(), ['lucena', 'philidor']);
});

test('backup preserves all games and rolls back incomplete or failed replacements', async (t) => {
  useTestStorage(t);
  const { IDBFactory, IDBObjectStore } = await import('fake-indexeddb');
  const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'indexedDB', original);
    else delete globalThis.indexedDB;
  });
  const db = await import('../web/src/storage/idb.ts');
  const games = Array.from({ length: 501 }, (_, i) => ({
    id: 'game-' + i, date: new Date(1700000000000 + i * 1000).toISOString(),
    pgn: '1. e4 1-0', result: '1-0', source: 'pgn', roomCode: 'PGN', opening: '',
  }));
  const card = createRepertoireEntry({
    color: 'w', fenBefore: START_BOARD_FEN, uci: 'e2e4', san: 'e4', fenAfter: new Chess().move('e4').after,
  });
  const progress = 'cloudchess_endgame_progress_v1';
  const saved = JSON.stringify({ completedIds: ['lucena'], attempts: { lucena: 2 } });
  localStorage.setItem(progress, saved);
  localStorage.setItem('cloudchess_auth_token_v1', 'private');
  await db.putStoredGames(games);
  const [reviewed] = schedulePosition([card], Rating.Good, card.dueAt);
  await db.putRepertoireEntries([reviewed]);
  const backup = await buildLocalBackup();
  assert.equal(backup.games.length, 501);
  assert.equal(backup.repertoire.length, 1);
  assert.deepEqual(backup.localStorage, { [progress]: saved });
  const restore = data => importLocalBackup(JSON.stringify(data), 'replace');
  const header = { format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION };
  const empty = { ...header, games: [], repertoire: [], localStorage: {} };
  for (const invalid of [
    header, empty, { ...backup, games: undefined }, { ...backup, repertoire: null },
    { ...backup, repertoire: [{ ...reviewed, memory: { ...reviewed.memory, due: 'invalid' } }] },
    { ...backup, localStorage: [] }, { ...backup, games: [games[0], {}] },
    { ...backup, repertoire: [card, card] }, { ...backup, localStorage: { [progress]: '{' } },
  ]) {
    assert.equal((await restore(invalid)).ok, false);
  }
  assert.deepEqual(await db.readBackupStores(), {
    games: backup.games,
    repertoire: backup.repertoire,
    studies: [],
    mistakeCards: [],
  });
  assert.equal(localStorage.getItem(progress), saved);

  const adding = t.mock.method(IDBObjectStore.prototype, 'add', () => { throw new Error('write failed'); });
  assert.equal((await restore({ ...empty, repertoire: [card] })).ok, false);
  adding.mock.restore();
  assert.equal(localStorage.getItem(progress), saved);
  assert.equal((await db.readBackupStores()).games.length, 501);
  assert.equal((await db.getAllRepertoire()).length, 1);

  assert.equal((await restore({ ...empty, games: [games[0]] })).ok, true);
  assert.equal((await db.readBackupStores()).games.length, 1);
  assert.equal(localStorage.getItem(progress), null);
  assert.deepEqual(await restore(backup), {
    ok: true, gamesImported: 501, repertoireImported: 1, studiesImported: 0, keysUpdated: 1,
  });
  assert.equal(localStorage.getItem(progress), saved);
  assert.equal(localStorage.getItem('cloudchess_auth_token_v1'), 'private');
  assert.equal((await db.getAllStoredGames()).length, 500);
  assert.equal((await db.getAllStoredGames(null)).length, 501);
  assert.deepEqual((await db.getAllStoredGames(501)).map(g => g.id), games.map(g => g.id).reverse());
  const [restoredCard] = await db.getAllRepertoire();
  assert.equal(restoredCard.id, card.id);
  assert.equal(restoredCard.memory.due.getTime(), reviewed.dueAt);
  assert.equal(restoredCard.memory.last_review.getTime(), card.dueAt);
  assert.deepEqual(await importLocalBackup(JSON.stringify(backup), 'merge'), {
    ok: true, gamesImported: 501, repertoireImported: 0, studiesImported: 0, keysUpdated: 1,
  });
});

test('boardEditor round-trips FEN, auto-prunes castling, and validates illegal setups', () => {
  const start = fenToEditorState(START_BOARD_FEN);
  assert.equal(editorStateToFen(start), START_BOARD_FEN);
  const startVal = validateEditorState(start);
  assert.equal(startVal.valid, true);

  // Moving white king removes K/Q castling rights automatically
  const movedKing = moveEditorPiece(start, 'e1', 'e2');
  assert.equal(movedKing.castling.K, false);
  assert.equal(movedKing.castling.Q, false);
  assert.equal(movedKing.castling.k, true);

  // Moving h1 rook removes only K
  const movedRook = moveEditorPiece(start, 'h1', 'h2');
  assert.equal(movedRook.castling.K, false);
  assert.equal(movedRook.castling.Q, true);

  // Missing king
  const noBlackKing = applyEditorTool(start, 'e8', 'erase');
  const r1 = validateEditorState(noBlackKing);
  assert.equal(r1.valid, false);
  assert.ok(r1.errors.includes('missing_black_king'));

  // Multiple white kings
  const twoWhiteKings = applyEditorTool(start, 'd4', { color: 'w', type: 'k' });
  const r2 = validateEditorState(twoWhiteKings);
  assert.equal(r2.valid, false);
  assert.ok(r2.errors.includes('multiple_white_kings'));

  // Pawn on edge rank
  const pawnEdge = applyEditorTool(start, 'a8', { color: 'w', type: 'p' });
  const r3 = validateEditorState(pawnEdge);
  assert.equal(r3.valid, false);
  assert.ok(r3.errors.includes('pawn_on_edge_rank'));

  // Opponent king currently in check (Black king on e8 attacked by White queen on e7, White to move)
  const oppCheck = fenToEditorState('4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1');
  const r4 = validateEditorState(oppCheck);
  assert.equal(r4.valid, false);
  assert.ok(r4.errors.includes('opponent_king_in_check'));
});

test('PGN parsing skips unmatched closing braces without dropping later moves', () => {
  const { tree } = parsePgnToTree('} 1. e4 {note}} e5}} 2. Nf3 *');
  const main = getMainlineNodes(tree);
  assert.deepEqual(main.map(n => n.san), ['e4', 'e5', 'Nf3']);
  assert.equal(main[0].comment, 'note');
});

test('PGN round trips keep first-move alternatives only at the root', () => {
  const pgn = '1. e4 (1. d4 d5) (1. c4 e5) e5 2. Nf3 Nc6 *';
  const { tree } = parsePgnToTree(pgn);
  const saved = serializeTreeToPgn(tree);
  assert.equal(saved.match(/1\. d4/g)?.length, 1);
  assert.equal(saved.match(/1\. c4/g)?.length, 1);
  const { tree: loaded } = parsePgnToTree(saved);
  assert.deepEqual(loaded.rootChildren.map(id => loaded.nodes[id].san), ['e4', 'd4', 'c4']);
  assert.equal(Object.keys(loaded.nodes).length, 8);
  assert.equal(serializeTreeToPgn(loaded), saved);
});

test('variationTree parses nested RAV/comments/NAGs, branches, promotes, deletes, and round-trips PGN', () => {
  const sample = '1. e4 $1 {strong center} e5 (1... c5 2. Nf3 (2. Nc3 Nc6) d6) 2. Nf3! Nc6 ± *';
  const { tree: parsed } = parsePgnToTree(sample);
  const main = getMainlineNodes(parsed);
  assert.deepEqual(main.map((n) => n.san), ['e4', 'e5', 'Nf3', 'Nc6']);
  assert.equal(main[0].comment, 'strong center');
  assert.ok(main[0].nags?.includes('!'));
  assert.ok(main[2].nags?.includes('!'));
  assert.ok(main[3].nags?.includes('±'));

  // Branch after 1. e4 e5 without losing mainline 2. Nf3
  const e5Id = main[1].id;
  const branched = addMoveToTree(parsed, e5Id, 'f4');
  assert.ok(branched && branched.created);
  assert.deepEqual(getMainlineNodes(branched.tree).map((n) => n.san), ['e4', 'e5', 'Nf3', 'Nc6']);

  // Annotate & promote 2. f4 to mainline
  let t = setNodeComment(branched.tree, branched.nodeId, 'King Gambit');
  t = toggleNodeNag(t, branched.nodeId, '!?');
  const promoted = promoteVariation(t, branched.nodeId);
  assert.deepEqual(getMainlineNodes(promoted).map((n) => n.san), ['e4', 'e5', 'f4']);

  // Delete branch falls back cleanly to e5
  const deleted = deleteVariation(promoted, branched.nodeId);
  assert.equal(deleted.fallbackNodeId, e5Id);
  assert.deepEqual(getMainlineNodes(deleted.tree).map((n) => n.san), ['e4', 'e5', 'Nf3', 'Nc6']);

  // Serialize and re-parse preserves variations, comments, and NAGs
  const pgn = serializeTreeToPgn(promoted, { Event: 'Study' });
  assert.match(pgn, /\[Event "Study"\]/);
  assert.match(pgn, /\{strong center\}/);
  assert.match(pgn, /\{King Gambit\}/);
  assert.match(pgn, /1\.\.\. c5/);
  assert.equal(getMainlinePgn(createVariationTree()), '');
  const { tree: reparsed } = parsePgnToTree(pgn);
  assert.deepEqual(getMainlineNodes(reparsed).map((n) => n.san), ['e4', 'e5', 'f4']);
});

test('tournamentScoring computes PGN plies, Arena/Berserk points, and Team Battle standings', () => {
  assert.equal(countPgnPlies('[Event "X"]\n\n1. e4 {note} e5 2. Qh5 (2. Nf3 Nc6) Nc6 1-0'), 4);
  assert.equal(countPgnPlies('1. f3 e5 2. g4 Qh4# 0-1'), 4);
  assert.equal(countPgnPlies('1. e4 e5 *'), 2);

  // Normal win = 2, Berserk win (ply >= 4) = 3, streak win = 4, streak + Berserk = 5
  assert.deepEqual(
    computeArenaPoints({ result: '1-0', side: 'w', streak: 0, berserk: false, plyCount: 10 }),
    { points: 2, nextStreak: 1, berserkBonus: false }
  );
  assert.deepEqual(
    computeArenaPoints({ result: '1-0', side: 'w', streak: 0, berserk: true, plyCount: 10 }),
    { points: 3, nextStreak: 1, berserkBonus: true }
  );
  assert.deepEqual(
    computeArenaPoints({ result: '0-1', side: 'b', streak: 2, berserk: true, plyCount: 12 }),
    { points: 5, nextStreak: 3, berserkBonus: true }
  );
  // Short resign (<4 plies, no mate) blocks Berserk bonus
  assert.deepEqual(
    computeArenaPoints({ result: '1-0', side: 'w', streak: 0, berserk: true, plyCount: 2, termination: 'resign' }),
    { points: 2, nextStreak: 1, berserkBonus: false }
  );
  // Short checkmate still grants Berserk bonus
  assert.deepEqual(
    computeArenaPoints({ result: '0-1', side: 'b', streak: 0, berserk: true, plyCount: 3, termination: 'checkmate' }),
    { points: 3, nextStreak: 1, berserkBonus: true }
  );

  // Team Battle top-N leader aggregation
  const clubMeta = new Map([
    ['clubA', { name: 'Alpha', tag: 'ALP' }],
    ['clubB', { name: 'Beta', tag: 'BET' }],
  ]);
  const players = [
    { userId: 'u1', handle: 'a1#1', rating: 1500, score: 6, wins: 3, losses: 0, draws: 0, streak: 3, gamesPlayed: 3, berserks: 0, joinedAt: 1, clubId: 'clubA' },
    { userId: 'u2', handle: 'a2#2', rating: 1500, score: 4, wins: 2, losses: 0, draws: 0, streak: 2, gamesPlayed: 2, berserks: 0, joinedAt: 1, clubId: 'clubA' },
    { userId: 'u3', handle: 'a3#3', rating: 1500, score: 1, wins: 0, losses: 0, draws: 1, streak: 0, gamesPlayed: 1, berserks: 0, joinedAt: 1, clubId: 'clubA' },
    { userId: 'u4', handle: 'b1#4', rating: 1500, score: 11, wins: 5, losses: 0, draws: 0, streak: 2, gamesPlayed: 5, berserks: 1, joinedAt: 1, clubId: 'clubB' },
  ];
  const standings = computeTeamStandings(players, clubMeta, 2);
  assert.equal(standings[0].clubId, 'clubB');
  assert.equal(standings[0].score, 11);
  assert.equal(standings[1].clubId, 'clubA');
  assert.equal(standings[1].score, 10); // 6 + 4 (top 2 leaders only, excludes a3's 1)
  assert.equal(standings[1].leaders.length, 2);
});

test('weekly training credits only the selected date even if another day shares its theme', t => {
  useTestStorage(t);
  const plan = loadOrCreateWeeklyPlan(computePersonalInsights([]));
  const chosen = plan.days[3];
  assert.equal(chosen.theme, plan.days[0].theme);
  const updated = recordWeeklyPlanPuzzleSolved([chosen.theme], chosen.dateIso);
  assert.equal(updated.days[3].completedCount, 1);
  assert.equal(updated.days[0].completedCount, 0);
  assert.deepEqual(recordWeeklyPlanPuzzleSolved([chosen.theme], '2000-01-01'), updated);
});

test('archive date filters include local midnight through the end of the last day', async () => {
  const { filterHistoryGames, DEFAULT_HISTORY_FILTER } = await import('../web/src/utils/historyFilter.ts');
  const games = ['2026-05-01T23:59:59', '2026-05-02T00:00:00', '2026-05-02T23:59:59', '2026-05-03T00:00:00']
    .map(date => ({ date: new Date(date).toISOString(), whiteName: 'Sarp' }));
  assert.deepEqual(filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, from: '2026-05-02', to: '2026-05-02', query: 'sarp' }), games.slice(1, 3));
});

test('simul host can go to the most urgent board and skip completed boards', async () => {
  const { boardTime, nextSimulBoard } = await import('../web/src/utils/simulBoards.ts');
  const rows = [1,2,3,4,5].map(i => ({
    roomCode: String(i), status: i === 2 ? 'finished' : 'playing', hostColor: 'b',
    live: { status: 'playing', turn: i === 3 ? 'w' : 'b', clocks: { w: 5000, b: 10000 * i }, clockRunning: true },
  }));
  assert.equal(nextSimulBoard(rows, '1', 1000), '4');
  assert.equal(boardTime(rows[3].live, 'b', 1800), 38200);
  assert.equal(boardTime(rows[3].live, 'w', 1800), 5000);
  assert.equal(nextSimulBoard(rows.slice(0,2), '1', 0), undefined);
});

test('study migration, autosave, full backup and training progress survive the old limits', async t => {
  useTestStorage(t);
  const { IDBFactory } = await import('fake-indexeddb');
  const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: new IDBFactory() });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'indexedDB', original);
    else delete globalThis.indexedDB;
  });
  const db = await import('../web/src/storage/idb.ts');
  const chapter = i => ({ id: 'c'+i, title: 'chapter', updatedAt: 2, pgn: '1. e4 *' });
  const study = i => ({ id: 's'+i, title: 'book', chapters: [], createdAt: 1, updatedAt: 2 });
  const legacy = Array.from({length: 50}, (_,i) => study(i));
  legacy[0].chapters = Array.from({length: 30}, (_,i) => chapter(i));
  localStorage.setItem('cloudchess_studies_v1', JSON.stringify(legacy));
  assert.equal((await db.loadStudies()).length, 50);
  assert.equal(localStorage.getItem('cloudchess_studies_v1'), null);
  await db.editStudy('s50', () => study(50));
  await db.editStudy('s0', s => ({ ...s, chapters: [...s.chapters, chapter(30)] }));
  await db.autosaveChapter('s0', 'c30', '1. e4 e5 *', START_BOARD_FEN);
  const progress = {
    cloudchess_lesson_session_v1: '{"id":"lucena","moves":[]}',
    cloudchess_opening_lines_v1: '[{"moves":"e4 e5","starred":true,"white":3}]',
    cloudchess_traps_studied_v1: '["a","b"]',
    'cc_retry_v1.owner.phase': 'opening',
    'cc_retry_v1.owner.opening': '{"deck":"sample","queue":[0],"results":[],"solved":false,"assisted":false}',
  };
  for (const [key, value] of Object.entries(progress)) localStorage.setItem(key, value);
  localStorage.setItem('cc_retry_v1.other.phase', 'endgame');
  const backup = JSON.stringify(await buildLocalBackup('owner'));
  assert.ok(!backup.includes('cc_retry_v1.other'));
  await db.editStudy('s0', () => null);
  for (const key of Object.keys(progress)) localStorage.removeItem(key);
  assert.equal((await importLocalBackup(backup, 'replace', 'owner')).ok, true);
  for (const [key, value] of Object.entries(progress)) assert.equal(localStorage.getItem(key), value);
  assert.equal(localStorage.getItem('cc_retry_v1.other.phase'), 'endgame');
  assert.equal(localStorage.getItem('cloudchess_studies_v1'), null);
  const books = await db.loadStudies();
  assert.equal(books.length, 51);
  const chapters = books.find(s => s.id === 's0').chapters;
  assert.equal(chapters.length, 31);
  assert.equal(chapters[30].pgn, '1. e4 e5 *');
  await db.editStudy('s0', () => null);
  await assert.rejects(db.autosaveChapter('s0', 'c30', '1. d4 *', START_BOARD_FEN));
});

test('mistake coach counts distinct games on the player side and compares equal windows', async () => {
  const {coachFocus} = await import('../web/src/utils/mistakeCoach.ts');
  const mistake = {color:'w', motif:'fork', puzzleTheme:'fork'};
  const game = hit => ({userColor:'w', analysisSummary:{mistakes:hit ? [mistake,mistake] : [{...mistake,color:'b'}]}});
  assert.equal(coachFocus([game(true),game(false)]), null);
  const sample = Array.from({length:21}, (_,i) => game(i < 2 || i >= 16));
  assert.deepEqual(coachFocus(sample), {recent:2,prior:4,theme:'fork',motif:'fork',compare:true,total:10});
  assert.equal(coachFocus(sample.slice(0,19)).compare, false);
});

test('mistake reviews use position identity, respect due dates and shorten assisted intervals', async () => {
  const {reviewKey,scheduleReview,readSchedule} = await import('../web/src/utils/mistakeCoach.ts');
  const card = {fenBefore:new Chess().fen(),bestMoveUci:'e2e4'};
  const key = reviewKey(card);
  assert.equal(key,reviewKey({...card,fenBefore:card.fenBefore.replace('0 1','4 8')}));
  let now = 1000;
  let schedule = {};
  for (const days of [1,3,7,14,30,30]) {
    schedule = scheduleReview(schedule,card,true,now);
    assert.equal(schedule[key].due,now + days*86400000);
    assert.equal(scheduleReview(schedule,card,true,now+1),schedule);
    now = schedule[key].due;
  }
  assert.deepEqual(readSchedule(JSON.stringify(schedule)),schedule);
  assert.deepEqual(readSchedule('{"bogus":{}}'),{});
  assert.deepEqual(scheduleReview(schedule,card,false,now)[key],{level:0,due:now+600000});
});

test('coach breaks frequency ties by trend only for equal windows, then by worst loss per game', async () => {
  const {coachFocus} = await import('../web/src/utils/mistakeCoach.ts');
  const hit = (motif,winDrop,puzzleTheme=motif) => ({color:'w', motif, winDrop, puzzleTheme});
  const game = (...mistakes) => ({userColor:'w', analysisSummary:{mistakes}});
  const recent = [
    game(hit('pin',8),hit('pin',8),hit('fork',2),hit('fork',12,'doubleAttack')),
    game(hit('pin',8),hit('fork',6)), ...Array.from({length:8},()=>game())
  ];
  const prior = Array.from({length:10},()=>game(hit('fork',90)));
  const partial = coachFocus([...recent,...prior.slice(0,9)]);
  assert.equal(partial.motif,'fork');
  assert.equal(partial.theme,'doubleAttack');
  assert.equal(coachFocus([...recent,...prior]).motif,'pin');
  assert.equal(coachFocus([game(hit('fork',1)),...recent,...prior]).motif,'fork');
});

test('review filters before deduplication and prioritizes overdue positions before applying the limit', async () => {
  const {retryPositions} = await import('../web/src/utils/retryPositions.ts');
  const board = new Chess();
  const first = {color:'w',fenBefore:board.fen(),bestMoveUci:'e2e4',playedSan:'f3',motif:'pin',winDrop:10};
  board.move('e4');
  const second = {...first,color:'b',fenBefore:board.fen(),bestMoveUci:'c7c5',playedSan:'e5',winDrop:2};
  const game = (...mistakes) => ({userColor:mistakes[0].color,analysisSummary:{mistakes}});
  const games = [game(first,{...first,motif:'fork',winDrop:1}),game(first),game(second)];
  assert.equal(retryPositions(games,'',12,{motif:'fork'})[0].count,1);
  const dueAt = m => m.color === 'w' ? 20 : 10;
  assert.equal(retryPositions(games,'',1,{dueAt,now:20})[0].bestMoveSan,'c5');
  assert.equal(retryPositions(games,'',12,{dueAt,now:10}).length,1);
  assert.deepEqual(retryPositions(games,'',12,{dueAt,now:9}),[]);
});

function reviewPuzzle(id) {
  const board = new Chess();
  const prevFen = board.fen();
  board.move('e4');
  return {id, rating:1400, themes:['opening'], prevFen, fen:board.fen(), lastMove:'e2e4',
    solution:['e7e5','g1f3','b8c6'], source:'lichess-db', isDaily:true, pgn:'1. e4'};
}

test('puzzle reviews deduplicate, rotate and clear only clean solves without retaining game metadata', async () => {
  const {updatePuzzleQueue,readPuzzleQueue} = await import('../web/src/utils/puzzleReview.ts');
  let queue = [];
  for (const id of ['one','two','one']) queue = updatePuzzleQueue(queue,reviewPuzzle(id),false);
  assert.deepEqual(queue.map(p=>p.id),['two','one']);
  assert.equal(queue[1].isDaily,undefined);
  assert.equal(queue[1].pgn,undefined);
  assert.deepEqual(readPuzzleQueue(JSON.stringify(queue)),queue);
  assert.deepEqual(updatePuzzleQueue(queue,reviewPuzzle('one'),true),[queue[0]]);
  for (let i=0;i<51;i++) queue=updatePuzzleQueue(queue,reviewPuzzle(String(i)),false);
  assert.equal(queue.length,53);
  assert.equal(queue[0].id,'two');
});

test('puzzle reviews reject corrupt setup and illegal continuations, merge backups by puzzle ID', async () => {
  const {updatePuzzleQueue,validPuzzleQueue} = await import('../web/src/utils/puzzleReview.ts');
  const [item] = updatePuzzleQueue([],reviewPuzzle('one'),false);
  for (const change of [{fen:item.prevFen},{solution:['e7e5','g1f3']},{solution:['e7e5','g1f3','a8a1']},{id:'../bad'}]) {
    assert.equal(validPuzzleQueue([{...item,...change}]),false);
  }
  const key = 'cc_retry_v1.current.puzzles';
  const incoming = JSON.stringify([item,{...item,id:'two'}]);
  const result = sanitizeBackupPayload({format:BACKUP_FORMAT,schemaVersion:BACKUP_SCHEMA_VERSION,
    localStorage:{[key]:incoming},games:[],repertoire:[]});
  assert.equal(result.ok,true);
  const merged = mergeBackupLocalStorage({[key]:JSON.stringify([item])},result.data.localStorage,'merge');
  assert.deepEqual(JSON.parse(merged[key]).map(p=>p.id),['one','two']);
});

test('automatic training waits for four different puzzles and uses the latest eight per theme', async () => {
  const {adaptiveTarget,recordAttempt} = await import('../web/src/utils/adaptivePuzzles.ts');
  let history = [];
  const add = (id,clean,theme='fork') => {
    history = recordAttempt(history,{id:String(id),theme,clean});
  };
  add(0,true,'pin');
  for (let i=1;i<=3;i++) add(i,true);
  assert.deepEqual(adaptiveTarget(history,'fork',1500),{clean:3,count:3,target:1500,offset:0});
  add(4,false);
  add(4,true);
  assert.equal(adaptiveTarget(history,'fork',1500).target,1625);
  assert.equal(adaptiveTarget(history,'fork',2550).target,2600);
  add(5,false);
  assert.equal(adaptiveTarget(history,'fork',1500).target,1500);
  for (let i=6;i<=10;i++) add(i,false);
  assert.deepEqual(adaptiveTarget(history,'fork',1500),{clean:1,count:8,target:1375,offset:-125});
  assert.equal(adaptiveTarget(history,'fork',780).target,700);
  assert.equal(adaptiveTarget(history,'pin',1500).count,1);
});

test('automatic puzzle history validates backups, keeps local decisions and limits storage', async () => {
  const {readAttempts, recordAttempt} = await import('../web/src/utils/adaptivePuzzles.ts');
  const first = {theme:'mix',id:'first',clean:false};
  const key = 'cc_retry_v1.current.adaptive';
  const incoming = JSON.stringify([{...first,clean:true},{...first,id:'second'}]);
  const result = sanitizeBackupPayload({format:BACKUP_FORMAT,schemaVersion:BACKUP_SCHEMA_VERSION,
    localStorage:{[key]:incoming},games:[],repertoire:[]});
  assert.equal(result.ok,true);
  const merged = mergeBackupLocalStorage({[key]:JSON.stringify([first])},result.data.localStorage,'merge');
  let history = readAttempts(merged[key]);
  assert.deepEqual(history,[first,{...first,id:'second'}]);
  assert.deepEqual(readAttempts(JSON.stringify([{...first,clean:'true'}])),[]);
  assert.deepEqual(readAttempts(JSON.stringify([first,first])),[]);
  for(let i=0;i<170;i++) history=recordAttempt(history,{...first,id:String(i)});
  assert.equal(history.length,160);
  assert.equal(history.at(-1).id,'10');
});

test('automatic puzzle selection uses the actual rating range and skips a seen puzzle', async t => {
  const {fetchNextPuzzle} = await import('../web/src/utils/lichessApi.ts');
  const buckets = [{id:'low',min:1950,max:2249,themeCounts:{fork:1}},
    {id:'high',min:2250,max:4000,themeCounts:{fork:2}}];
  const row = (id,rating) => [id,rating,new Chess().fen(),'e2e4 e7e5',[0],10];
  const data = {'/puzzles/index.json':{themes:['fork'],buckets},
    '/puzzles/low.json':[row('low',2240)],'/puzzles/high.json':[row('seen',2300),row('fresh',2320)]};
  t.mock.method(globalThis,'fetch', async url=>({ok:true,json:async()=>data[url]}));
  const picked = await fetchNextPuzzle('fork','normal',new Set(['seen']),2300,undefined,2300);
  assert.equal(picked.id,'fresh');
  const other = await fetchNextPuzzle('fork','normal',new Set(['seen','fresh']),2300,undefined,2300);
  assert.equal(other.id,'low');
});

import { repertoireCoverage } from '../web/src/utils/repertoireCoverage.ts';

test('coverage counts saved alternatives, missing replies and deviations separately for each color', () => {
  const game = {pgn:'1. e4 e5 2. Nf3 Nc6', userColor:'w', result:'1-0'};
  const book = [...importPgnIntoRepertoire('1. d4','w'), ...importPgnIntoRepertoire('1. e4','w'),
    ...importPgnIntoRepertoire('1. e4 c5','b')];
  const games = [game,{...game,userColor:'b'},{...game,userColor:null},{...game,result:'*'},{...game,pgn:'bad'}];
  const report = repertoireCoverage(games,book,'both');
  assert.deepEqual([report.eligible,report.total,report.matched,report.different,report.missing],[2,4,1,1,2]);
  assert.deepEqual(report.deviations[0].line,['e4']);
  assert.deepEqual(report.deviations[0].saved,['c5']);
  assert.equal(report.deviations[0].played.get('e5'),1);
  assert.equal(repertoireCoverage(games,book,'w').different,0);
  assert.equal(repertoireCoverage(games,book,'b').eligible,1);
});

test('coverage combines transpositions, keeps different replies and counts repeated positions once', () => {
  const game = {pgn:'1. Nf3 d5 2. g3 Nf6 3. Bg2', userColor:'w', result:'1/2-1/2'};
  const other = {...game,pgn:'1. g3 Nf6 2. Nf3 d5 3. d4'};
  const report = repertoireCoverage([game,other],[],'both');
  const row = report.gaps.find(r => r.line.length === 4);
  assert.equal(row.games,2);
  assert.deepEqual([...row.played],[['Bg2',1],['d4',1]]);
  assert.equal(report.gaps[0].line.length,0);
  const cycle = {...game,pgn:'1. Nf3 Nf6 2. Ng1 Ng8 3. d4'};
  assert.equal(repertoireCoverage([cycle],[],'w').total,2);
});

test('coverage excludes setup positions and limits the snapshot to 200 games and 12 moves', () => {
  const game = {pgn:'1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 10. Bc2 c5 11. d4 Qc7 12. Nbd2 Nc6 13. d5',userColor:'w',result:'1-0'};
  assert.equal(repertoireCoverage([game],[],'both').total,12);
  const setup = {...game,pgn:'[SetUp "1"]\n[FEN "8/8/8/8/8/5k2/8/4K3 w - - 0 1"]\n\n1. Kd2'};
  assert.equal(repertoireCoverage([setup],[],'both').total,0);
  assert.equal(repertoireCoverage([...Array(200).fill(setup),game],[],'both').eligible,0);
});

import { coverageEntry, coveragePractice } from '../web/src/utils/repertoireCoverage.ts';

test('coverage saves only actual moves, including the root, and recalculates gaps and deviations', () => {
  const games = ['1. d4 d5 2. c4','1. e4 e5 2. Nf3'].map(pgn => ({pgn,userColor:'w',result:'1-0'}));
  const report = repertoireCoverage(games,[],'w');
  const root = report.gaps[0];
  assert.throws(() => coverageEntry(root,'c4'));
  assert.throws(() => coverageEntry({...root,color:'b'},'d4'));
  assert.throws(() => coverageEntry({...root,position:'invalid'},'d4'));
  const card = coverageEntry(root,'d4');
  assert.equal(card.uci,'d2d4');
  assert.deepEqual(card.leadIn,[]);
  const updated = repertoireCoverage(games,[card],'w');
  assert.deepEqual([updated.matched,updated.different,updated.missing],[1,1,2]);
  const alt = coverageEntry(updated.deviations[0],'e4');
  assert.equal(repertoireCoverage(games,[card,alt],'w').matched,2);
  const next = coverageEntry(updated.gaps[0],'c4');
  assert.equal(next.leadIn.length,2);
  assert.equal(new Chess(next.fenBefore).move(next.uci).after,next.fenAfter);
});

test('coverage practice accepts saved alternatives, preserves memory, skips gaps and caps the session', () => {
  const games = ['1. e4 e5 2. Nf3 Nc6','1. e4 e6 2. d4 d5'].map(pgn => ({pgn,userColor:'b',result:'0-1'}));
  const book = [...importPgnIntoRepertoire('1. e4 c5','b'), ...importPgnIntoRepertoire('1. e4 c6','b')];
  book[0].memory = {reps:4};
  const report = repertoireCoverage(games,book,'b');
  const session = coveragePractice([...report.gaps,...report.deviations]);
  assert.equal(session.length,1);
  assert.equal(session[0].games,2);
  assert.equal(session[0].played,'e5 / e6');
  assert.deepEqual(session[0].targets.map(t => t.san),['c5','c6']);
  assert.equal(session[0].targets[0].memory.reps,4);
  assert.equal(coveragePractice(Array(12).fill(report.deviations[0])).length,10);
});

test('Older browsers retain timeouts and cancellation without native AbortSignal helpers', async (t) => {
  const { combineSignals, throwIfAborted, timeoutSignal } = await import('../web/src/utils/abort.ts');
  for (const name of ['any', 'timeout']) {
    const original = Object.getOwnPropertyDescriptor(AbortSignal, name);
    Object.defineProperty(AbortSignal, name, { configurable: true, value: undefined });
    t.after(() => Object.defineProperty(AbortSignal, name, original));
  }
  const first = new AbortController();
  const second = new AbortController();
  const combined = combineSignals(first.signal, second.signal);
  second.abort();
  assert.throws(() => throwIfAborted(combined), { name: 'AbortError' });
  assert.equal(first.signal.aborted, false);
  const timeout = timeoutSignal(5000, first.signal);
  first.abort();
  assert.equal(timeout.aborted, true);
  assert.equal(timeoutSignal(1, first.signal), first.signal);
  const expired = timeoutSignal(2);
  await new Promise(resolve => expired.addEventListener('abort', resolve, { once: true }));
  assert.throws(() => throwIfAborted(expired), { name: 'TimeoutError' });
});

test('My Games shares a validated opening path across reports, skips duplicates and rejects broken games', async () => {
  const { openingPath, missingOpeningPaths, parseOpeningPath, rememberOpeningPaths } =
    await import('../web/src/utils/openingPaths.ts');
  const game = { pgn: '[Event "Shared path"]\n\n1. c4 e5 2. Nc3 Nf6 3. g3 d5 4. cxd5 Nxd5 5. Bg2', result: '1-0' };
  const unique = missingOpeningPaths([game, { ...game }, { pgn: '1. c3', result: '*' }]);
  assert.equal(unique.length, 1);
  const parsed = unique.map(parseOpeningPath);
  rememberOpeningPaths(unique, parsed);
  assert.equal(openingPath(game), parsed[0]);
  assert.equal(openingPath(game).moves.length, 9);
  assert.equal(openingPath(game).sampleLine, 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5');
  assert.deepEqual(missingOpeningPaths([game]), []);
  assert.deepEqual(openingPath({ pgn: '1. e4 e5 2. Ke8' }).moves, []);
  assert.equal(openingPath({ ...game, initialFen: new Chess().fen() }).sampleLine, '');
});

test('Opening preparation respects cancellation and works without module workers', async () => {
  const { prepareOpeningPaths } = await import('../web/src/utils/prepareOpeningPaths.ts');
  const { missingOpeningPaths } = await import('../web/src/utils/openingPaths.ts');
  const games = [{ pgn: '[Event "No worker"]\n\n1. d4 d5 2. Bf4', result: '1-0' }];
  const cancel = new AbortController();
  cancel.abort();
  await prepareOpeningPaths(games, cancel.signal);
  assert.equal(missingOpeningPaths(games).length, 1);
  await prepareOpeningPaths(games, new AbortController().signal);
  assert.deepEqual(missingOpeningPaths(games), []);
});

test('Training retries the index after an outage and shares overlapping bucket requests', async t => {
  const { fetchNextPuzzle, loadPuzzleIndex } = await import('../web/src/utils/lichessApi.ts?reconnect');
  let indexes = 0;
  let buckets = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (url === '/puzzles/index.json') {
      if (++indexes === 1) throw new TypeError('Offline');
      return { ok: true, json: async () => ({ themes: ['fork'], buckets: [
        { id: 'test', min: 1000, max: 2000, themeCounts: { fork: 1 } },
      ] }) };
    }
    buckets++;
    return { ok: true, json: async () => [['test', 1500, new Chess().fen(), 'e2e4 e7e5', [0], 10]] };
  });
  assert.equal(await loadPuzzleIndex(), null);
  const request = () => fetchNextPuzzle('fork', 'normal', new Set(), 1500);
  const rows = await Promise.all([request(), request()]);
  assert.deepEqual(rows.map(row => row.id), ['test', 'test']);
  assert.equal(indexes, 2);
  assert.equal(buckets, 1);
});

test('All 73 puzzle themes in web/public/puzzles/index.json have TR and EN labels', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const idx = JSON.parse(readFileSync(join(process.cwd(), 'web/public/puzzles/index.json'), 'utf8'));
  const { PUZZLE_THEME_LABELS, themeLabelTr } = await import('../web/src/utils/lichessApi.ts');
  const { selectLanguage } = await import('../web/src/i18n/language.ts');
  for (const lang of ['tr', 'en']) {
    selectLanguage(lang);
    for (const theme of idx.themes) {
      assert.ok(theme in PUZZLE_THEME_LABELS, `Missing PUZZLE_THEME_LABELS entry for ${theme}`);
      const label = themeLabelTr(theme);
      assert.ok(label && label.trim().length > 0, `Empty label for ${theme} (${lang})`);
      if (theme !== 'zugzwang') {
        assert.notEqual(label, theme, `Unlocalized raw key returned for ${theme} (${lang})`);
      }
    }
  }
  selectLanguage('tr');
});

test('variationTree extractMainlineUcisFromPgn ignores clocks/headers and promoteVariationToMainline promotes deeply nested lines', async () => {
  const {
    parsePgnToTree,
    getMainlineUcis,
    extractMainlineUcisFromPgn,
    addLineToTree,
    promoteVariationToMainline,
    isNodeOnMainline,
  } = await import('../web/src/utils/variationTree.ts');
  const clockedPgn = `[Event "Rated"]\n[White "A"]\n[Black "B"]\n\n1. e4 {[%clk 0:03:00]} 1... e5 {[%clk 0:03:00]} 2. Nf3 {[%clk 0:02:58]} 2... Nc6 {[%clk 0:02:57]} *`;
  const parsed = parsePgnToTree(clockedPgn);
  assert.deepEqual(getMainlineUcis(parsed.tree), extractMainlineUcisFromPgn(clockedPgn));
  assert.deepEqual(getMainlineUcis(parsed.tree), ['e2e4', 'e7e5', 'g1f3', 'b8c6']);

  // Create a nested variation 2 plies deep and promote all the way to mainline
  const v1 = addLineToTree(parsed.tree, 'root', ['d2d4', 'd7d5', 'c2c4']);
  const d4Id = v1.tree.rootChildren[1];
  const v2 = addLineToTree(v1.tree, d4Id, ['g8f6', 'c2c4']);
  assert.equal(isNodeOnMainline(v2.tree, v2.nodeId), false);
  const promoted = promoteVariationToMainline(v2.tree, v2.nodeId);
  assert.equal(isNodeOnMainline(promoted, v2.nodeId), true);
  assert.deepEqual(getMainlineUcis(promoted), ['d2d4', 'g8f6', 'c2c4']);
});

test('All positional studies terminate cleanly without an out-of-bounds move prompt', async () => {
  const { POSITIONAL_STUDIES } = await import('../web/src/data/positionalStudies.ts');
  for (const study of POSITIONAL_STUDIES) {
    assert.ok(study.plans.length >= 2, `${study.id} should have at least 2 plans`);
    for (const plan of study.plans) {
      const c = new Chess(study.fen);
      assert.ok(c.move(plan.uci), `${study.id} invalid root move ${plan.uci}`);
      for (const u of plan.followUp) {
        assert.ok(c.move(u), `${study.id} invalid followUp move ${u}`);
      }
      const maxPly = 1 + plan.followUp.length;
      const totalUserSteps = Math.floor(plan.followUp.length / 2) + 1;
      // Simulate user playing every expected move (ply 0, 2, 4, ...)
      let ply = 0;
      let steps = 0;
      while (steps < 10) {
        steps++;
        if (ply === 0) {
          if (!plan.followUp[1]) break;
          ply = 2;
        } else {
          assert.ok(plan.followUp[ply - 1], `${study.id} expected move missing at ply ${ply}`);
          const nextUserExpected = plan.followUp[ply + 1];
          if (!nextUserExpected || ply + 2 >= maxPly) break;
          ply += 2;
        }
      }
      assert.equal(steps, totalUserSteps, `${study.id} should complete in ${totalUserSteps} user moves`);
    }
  }
});

test('Package 2: timeStats respects TimeControl increment, isEndgamePosition uses material, and annotatedPgn emits RAV alternatives', async () => {
  const { computeMoveTimeStats } = await import('../web/src/utils/timeStats.ts');
  const { isEndgamePosition } = await import('../web/src/utils/analysisPersistence.ts');
  const { buildAnnotatedPgn } = await import('../web/src/utils/annotatedPgn.ts');

  // 180+2 increment: White goes 180 -> 179 (spent 3s including 2s increment, not 1s)
  const pgn = `[TimeControl "180+2"]\n\n1. e4 {[%clk 0:03:00]} 1... e5 {[%clk 0:03:00]} 2. Nf3 {[%clk 0:02:59]} 2... Nc6 {[%clk 0:02:55]} *`;
  const stubMoves = [
    { ply: 1, san: 'e4', color: 'w', classification: 'Book' },
    { ply: 2, san: 'e5', color: 'b', classification: 'Book' },
    { ply: 3, san: 'Nf3', color: 'w', classification: 'Best' },
    { ply: 4, san: 'Nc6', color: 'b', classification: 'Best' },
  ];
  const stats = computeMoveTimeStats(pgn, stubMoves);
  assert.equal(stats.entries[2].spentSec, 3);
  assert.equal(stats.entries[3].spentSec, 7);

  // Closed 24-piece middlegame is NOT endgame even at ply 60; queenless 12-piece IS endgame
  assert.equal(isEndgamePosition('r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 30'), false);
  assert.equal(isEndgamePosition('4r1k1/ppp2pp1/8/8/8/8/PPP2PP1/4R1K1 w - - 0 20'), true);

  // buildAnnotatedPgn emits RAV engine best move on mistakes
  const annotated = buildAnnotatedPgn({
    analysis: {
      moves: [
        { ply: 1, san: 'e4', color: 'w', fenBefore: new Chess().fen(), evalAfter: { cp: 20 }, classification: 'Book', bestMoveSan: 'e4', bestMoveUci: 'e2e4', pvSan: ['e4'] },
        { ply: 2, san: 'e5', color: 'b', fenBefore: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', evalAfter: { cp: 20 }, classification: 'Book', bestMoveSan: 'e5', bestMoveUci: 'e7e5', pvSan: ['e5'] },
        { ply: 3, san: 'Qh5', color: 'w', fenBefore: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', evalAfter: { cp: -60 }, classification: 'Mistake', bestMoveSan: 'Nf3', bestMoveUci: 'g1f3', pvSan: ['Nf3', 'Nc6', 'Bc4'] },
      ],
    },
  });
  assert.ok(annotated.includes('( 2. Nf3 Nc6 3. Bc4 )'), `Expected RAV variation in annotated PGN, got:\n${annotated}`);
});

test('Package 2: positionSummary king luft + cheaper-attacker hanging, moveClassifier underpromotion Brilliant & in-check Great, mistakeExplainer stalemate & missed fork', async () => {
  const { summarizePosition } = await import('../web/src/utils/positionSummary.ts');
  const { classifyMove } = await import('../web/src/engine/moveClassifier.ts');
  const { explainMistake } = await import('../web/src/engine/mistakeExplainer.ts');
  const { filterInsightGames } = await import('../web/src/utils/insightsEngine.ts');
  const { filterHistoryGames, DEFAULT_HISTORY_FILTER } = await import('../web/src/utils/historyFilter.ts');

  // King stepped to f1/g2 with intact pawn shelter should be castled, not exposed
  const luftSummary = summarizePosition('r4rk1/ppp2ppp/8/8/8/8/PPPP1PPP/R4K2 w - - 0 1');
  assert.equal(luftSummary.kingStatus.w, 'castled');

  // Queen on d4 defended by pawn e3, attacked by cheaper knight f5 -> flagged as hanging/en prise
  const cheaperSummary = summarizePosition('4k3/8/8/5n2/3Q4/4P3/8/4K3 w - - 0 1');
  assert.ok(cheaperSummary.hanging.w.includes('d4'), 'Queen attacked by cheaper knight should be flagged');

  // Underpromotion checkmate earns Parlak (Brilliant) when no other forced mate/crushing alternative exists
  const underpromo = classifyMove({
    ply: 40,
    isBookMove: false,
    legalMovesCount: 4,
    isCheckmate: true,
    wasInCheck: false,
    isPromotion: true,
    isQueenPromotion: false,
    isTopMove: true,
    best1: { mate: 1 },
    best2: { cp: 0 },
    played: { mate: 0 },
    opponentPrevLossEP: 0,
    isTrivialRecapture: false,
    capturedFreePiece: false,
    isGenuineSacrifice: false,
    losesMaterialAlongPV: false,
  });
  assert.equal(underpromo, 'Parlak');

  // In-check only-good-escape with >= 3 legal moves and wide gap earns Harika (Great)
  const checkSave = classifyMove({
    ply: 25,
    isBookMove: false,
    legalMovesCount: 4,
    isCheckmate: false,
    wasInCheck: true,
    isPromotion: false,
    isQueenPromotion: false,
    isTopMove: true,
    best1: { cp: 100 },
    best2: { cp: -200 },
    played: { cp: 100 },
    opponentPrevLossEP: 0,
    isTrivialRecapture: false,
    capturedFreePiece: false,
    isGenuineSacrifice: false,
    losesMaterialAlongPV: false,
  });
  assert.equal(checkSave, 'Harika');

  // Stalemate blunder from winning position
  const stalemateNote = explainMistake({
    color: 'w',
    fenBefore: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    fenAfter: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',
    playedSan: 'Qg7',
    playedUci: 'f7g7',
    bestMoveSan: 'Qg7#',
    bestMoveUci: 'f7g7',
    best1: { mate: 1 },
    played: { cp: 0 },
    classification: 'Blunder',
  });
  // Use an actual stalemate position: White plays Qf7 leaving Black king on h8 stalemated
  const actualStalemate = explainMistake({
    color: 'w',
    fenBefore: '7k/8/5KQ1/8/8/8/8/8 w - - 0 1',
    fenAfter: '7k/5Q2/5K2/8/8/8/8/8 b - - 1 1',
    playedSan: 'Qf7',
    playedUci: 'g6f7',
    bestMoveSan: 'Qg7#',
    bestMoveUci: 'g6g7',
    best1: { mate: 1 },
    played: { cp: 0 },
    classification: 'Blunder',
  });
  assert.ok(stalemateNote !== undefined);
  assert.equal(actualStalemate?.motif, 'endgameTechnique');
  assert.ok(actualStalemate?.textEn.toLowerCase().includes('stalemate'));

  // Great move note with best2San
  const greatNote = explainMistake({
    color: 'w',
    fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    playedSan: 'e4',
    playedUci: 'e2e4',
    bestMoveSan: 'e4',
    bestMoveUci: 'e2e4',
    best2San: 'd4',
    best1: { cp: 200 },
    played: { cp: 200 },
    classification: 'Great',
  });
  assert.ok(greatNote?.textEn.includes('d4'));

  // Insights filter + history color/outcome/sort filters
  const games = [
    { id: '1', source: 'lichess', date: '2026-12-24T10:00:00.000Z', roomCode: 'L', whiteName: 'Ahmet', blackName: 'Bob', userColor: 'w', result: '1-0', pgn: '[TimeControl "180+2"]\n\n1. e4 e5', whiteAccuracy: 92, blackAccuracy: 70 },
    { id: '2', source: 'bot', date: '2026-10-01T10:00:00.000Z', roomCode: 'MAIA', whiteName: 'Maia', blackName: 'Ahmet', userColor: 'b', result: '1-0', pgn: '[TimeControl "600+0"]\n\n1. d4 d5', whiteAccuracy: 88, blackAccuracy: 75 },
  ];
  const recentBlitz = filterInsightGames(games, { dateRange: '7d', source: 'all', color: 'w', speed: 'blitz' }, ['Ahmet'], Date.parse('2026-12-25T12:00:00.000Z'));
  assert.equal(recentBlitz.length, 1);
  assert.equal(recentBlitz[0].id, '1');

  const winsSorted = filterHistoryGames(games, { ...DEFAULT_HISTORY_FILTER, outcome: 'win', sort: 'accuracy' });
  assert.equal(winsSorted.length, 1);
  assert.equal(winsSorted[0].id, '1');
});

test('Package 3: repertoire PGN export bridges opponent replies into connected multi-move RAV trees', async () => {
  const { exportRepertoireToPgn } = await import('../web/src/utils/repertoireStats.ts');
  const { importMultiPgnIntoRepertoire } = await import('../web/src/utils/repertoire.ts');
  const dict = {
    'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq -': {
      eco: 'C40',
      name: "King's Knight Opening",
    },
  };
  const pgnIn = '1. e4 e5 (1... c5 2. Nf3 d6 3. d4) 2. Nf3 Nc6 3. Bb5 *';
  const imported = importMultiPgnIntoRepertoire(pgnIn, 'w', 0, undefined, Date.now(), dict);
  assert.ok(imported.length >= 4, `Expected >= 4 entries, got ${imported.length}`);
  // Variation branch (1... c5 2. Nf3) preserves 2-ply leadIn FENs
  const sicilianNf3 = imported.find((e) => e.san === 'Nf3' && e.fenBefore.includes('/2p5/'));
  assert.ok(sicilianNf3 && (sicilianNf3.leadIn?.length ?? 0) === 2, 'Variation entry preserves 2-ply leadIn FENs');
  // Opening dictionary auto-names matching positions
  const named = imported.find((e) => e.openingName?.includes("King's Knight"));
  assert.ok(named, 'importMultiPgnIntoRepertoire auto-fills openingName from dict');

  // Re-exporting produces connected multi-move PGN with RAV branch rather than 4 detached [FEN] puzzles
  const exported = exportRepertoireToPgn(imported, { color: 'w' });
  assert.ok(exported.includes('1. e4'), `Expected mainline e4, got:\n${exported}`);
  assert.ok(exported.includes('2. Nf3') && exported.includes('3. Bb5'), `Expected bridged moves, got:\n${exported}`);
  assert.ok(exported.includes('c5') && exported.includes('('), `Expected RAV variation, got:\n${exported}`);
  assert.equal((exported.match(/\[Event /g) || []).length, 1, 'Root moves grouped into a single PGN tree');
});

test('Package 3: 34 traps synced with coachReplies, 100% curated starterLines notes, and 20 positional studies', async () => {
  const { traps } = await import('../web/src/data/openingTraps.ts');
  const { decisions } = await import('../web/src/data/coachReplies.ts');
  const { starterLines } = await import('../web/src/utils/openingWorkout.ts');
  const { openingNotes } = await import('../web/src/data/openingNotes.ts');
  const { POSITIONAL_STUDIES } = await import('../web/src/data/positionalStudies.ts');

  assert.ok(traps.length >= 34, `Expected >= 34 traps, got ${traps.length}`);
  assert.equal(Object.keys(decisions).length, traps.length);

  // Every move in all 24 starterLines has a curated TR/EN note in openingNotes.ts
  let missingNotes = 0;
  for (const row of starterLines) {
    const b = new Chess();
    for (const san of row[4].split(/\s+/).filter(Boolean)) {
      const before = b.fen().split(' ').slice(0, 4).join(' ');
      const m = b.move(san);
      const key = `${before} ${m.from}${m.to}${m.promotion ?? ''}`;
      const hit = openingNotes[key];
      if (!hit || !hit[1] || !hit[2]) {
        missingNotes += 1;
      }
    }
  }
  assert.equal(missingNotes, 0, 'Every move in starterLines must have curated TR and EN notes');

  // Positional studies expanded with >= 7 Black-side studies, all moves legal
  const blackStudies = POSITIONAL_STUDIES.filter((s) => s.playerColor === 'b');
  assert.ok(POSITIONAL_STUDIES.length >= 20);
  assert.ok(blackStudies.length >= 7);
  for (const s of POSITIONAL_STUDIES) {
    for (const p of s.plans) {
      const c = new Chess(s.fen);
      for (const uci of [p.uci, ...p.followUp]) {
        const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci[4] ? { promotion: uci[4] } : {}) });
        assert.ok(m, `Illegal move ${uci} in ${s.id}`);
      }
    }
  }
});

test('Package 4: backup allowlists sound and cloud-analysis preferences and validates values', async () => {
  const {
    BACKUP_FORMAT,
    BACKUP_SCHEMA_VERSION,
    BACKUP_APP_VERSION,
    sanitizeBackupPayload,
    mergeBackupLocalStorage,
  } = await import('../web/src/utils/backup.ts');

  assert.equal(BACKUP_APP_VERSION, '6.0.0');
  const validPayload = {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: '5.7.0',
    exportedAt: '2026-12-25T12:00:00.000Z',
    localStorage: {
      chess_muted: '0',
      chess_sound_theme: 'wood',
      chess_sound_volume: '0.75',
      cloudchess_cloud_analysis_v1: 'off',
      secret_auth_token: 'must_be_stripped',
    },
    games: [],
    repertoire: [],
  };

  const sanitized = sanitizeBackupPayload(validPayload);
  assert.equal(sanitized.ok, true);
  assert.equal(sanitized.data.localStorage.chess_muted, '0');
  assert.equal(sanitized.data.localStorage.chess_sound_theme, 'wood');
  assert.equal(sanitized.data.localStorage.chess_sound_volume, '0.75');
  assert.equal(sanitized.data.localStorage.cloudchess_cloud_analysis_v1, 'off');
  assert.equal('secret_auth_token' in sanitized.data.localStorage, false);

  assert.equal(
    sanitizeBackupPayload({
      ...validPayload,
      localStorage: { chess_sound_volume: '9.5' },
    }).ok,
    false
  );
  assert.equal(
    sanitizeBackupPayload({
      ...validPayload,
      localStorage: { cloudchess_cloud_analysis_v1: 'maybe' },
    }).ok,
    false
  );

  const merged = mergeBackupLocalStorage(
    { chess_sound_volume: '0.4', cloudchess_cloud_analysis_v1: 'on' },
    { chess_sound_volume: '0.9', cloudchess_cloud_analysis_v1: 'off' },
    'merge'
  );
  assert.equal(merged.chess_sound_volume, '0.4');
  assert.equal(merged.cloudchess_cloud_analysis_v1, 'on');

  const replaced = mergeBackupLocalStorage(
    { chess_sound_volume: '0.4', cloudchess_cloud_analysis_v1: 'on' },
    { chess_sound_volume: '0.9', cloudchess_cloud_analysis_v1: 'off' },
    'replace'
  );
  assert.equal(replaced.chess_sound_volume, '0.9');
  assert.equal(replaced.cloudchess_cloud_analysis_v1, 'off');
});

test('5.7.0 Wave 1: variationTree [%cal]/[%csl]/[%clk]/[%eval] roundtrip, truncateFromNode and reorderSiblingVariation', async () => {
  const {
    parsePgnToTree,
    serializeTreeToPgn,
    setNodeShapes,
    truncateFromNode,
    reorderSiblingVariation,
    addMoveToTree,
    getMainlineNodes,
  } = await import('../web/src/utils/variationTree.ts');

  const rawPgn =
    '1. e4 {[%eval 0.25] [%clk 0:05:00] [%csl Gd4,Re5] [%cal Gf1b5,Re4e5] Merkez kontrolu} e5 (1... c5 {Sicilya}) (1... e6 {Fransiz}) 2. Nf3 Nc6';
  const parsed = parsePgnToTree(rawPgn);
  const mainline = getMainlineNodes(parsed.tree);
  assert.equal(mainline.length, 4);
  const e4 = mainline[0];
  assert.equal(e4.comment, 'Merkez kontrolu');
  assert.equal(e4.evalTag, '0.25');
  assert.equal(e4.clk, '0:05:00');
  assert.equal(e4.shapes?.length, 4);
  assert.deepEqual(
    e4.shapes?.map((s) => `${s.brush}:${s.orig}${s.dest ?? ''}`),
    ['green:d4', 'red:e5', 'green:f1b5', 'red:e4e5']
  );

  // Serialize & re-parse preserves shapes, clk, eval and human comment
  const serialized = serializeTreeToPgn(parsed.tree);
  assert.match(serialized, /\[%csl Gd4,Re5\]/);
  assert.match(serialized, /\[%cal Gf1b5,Re4e5\]/);
  assert.match(serialized, /\[%clk 0:05:00\]/);
  assert.match(serialized, /Merkez kontrolu/);
  const reparsed = parsePgnToTree(serialized);
  const e4Again = getMainlineNodes(reparsed.tree)[0];
  assert.equal(e4Again.shapes?.length, 4);
  assert.equal(e4Again.comment, 'Merkez kontrolu');

  // setNodeShapes updates shapes on root and move nodes
  const withRootShape = setNodeShapes(parsed.tree, 'root', [{ orig: 'e2', dest: 'e4', brush: 'blue' }]);
  assert.equal(withRootShape.rootShapes?.length, 1);

  // reorderSiblingVariation swaps sibling variations (e.g. e6 above c5)
  const e4ChildrenBefore = parsed.tree.nodes[e4.id].children;
  assert.equal(e4ChildrenBefore.length, 3);
  const e6Id = e4ChildrenBefore[2];
  const reordered = reorderSiblingVariation(parsed.tree, e6Id, -1);
  assert.equal(reordered.nodes[e4.id].children[1], e6Id);

  // truncateFromNode drops all descendants after node
  const truncated = truncateFromNode(parsed.tree, mainline[1].id);
  assert.equal(getMainlineNodes(truncated).length, 2);
  assert.equal(truncated.nodes[mainline[1].id].children.length, 0);

  // Adding a new move after truncate works cleanly
  const added = addMoveToTree(truncated, mainline[1].id, { from: 'f1', to: 'c4' });
  assert.ok(added);
  assert.equal(getMainlineNodes(added.tree).length, 3);
});

test('5.7.0 Wave 1: buildUnifiedPgn merges branches, NAGs, [%cal]/[%csl], [%clk] and Stockfish [%eval] losslessly', async () => {
  const { parsePgnToTree, setNodeShapes, toggleNodeNag, getMainlineNodes } = await import(
    '../web/src/utils/variationTree.ts'
  );
  const { buildUnifiedPgn } = await import('../web/src/utils/annotatedPgn.ts');

  const parsed = parsePgnToTree('1. e4 {[%clk 0:03:00] Acilis} e5 (1... c5 {Yan dal}) 2. Nf3');
  const main = getMainlineNodes(parsed.tree);
  let tree = setNodeShapes(parsed.tree, main[0].id, [{ orig: 'e4', dest: 'd5', brush: 'green' }]);
  tree = toggleNodeNag(tree, main[0].id, '!');

  const fakeAnalysis = {
    whiteAccuracy: 95,
    blackAccuracy: 90,
    moves: [
      {
        ply: 1,
        san: 'e4',
        uci: 'e2e4',
        color: 'w',
        classification: 'Good',
        evalBefore: { cp: 20, depth: 14 },
        evalAfter: { cp: 32, depth: 14 },
        cpLoss: 0,
      },
      {
        ply: 2,
        san: 'e5',
        uci: 'e7e5',
        color: 'b',
        classification: 'Good',
        evalBefore: { cp: 32, depth: 14 },
        evalAfter: { cp: 28, depth: 14 },
        cpLoss: 0,
      },
      {
        ply: 3,
        san: 'Nf3',
        uci: 'g1f3',
        color: 'w',
        classification: 'Best',
        evalBefore: { cp: 28, depth: 14 },
        evalAfter: { cp: 35, depth: 14 },
        cpLoss: 0,
      },
    ],
  };

  const unified = buildUnifiedPgn({
    tree,
    analysis: fakeAnalysis,
    headers: { White: 'Ali', Black: 'Veli', Result: '*' },
    lang: 'tr',
  });
  assert.match(unified, /\[White "Ali"\]/);
  assert.match(unified, /1\. e4 \$1/);
  assert.match(unified, /\[%eval 0\.32\]/);
  assert.match(unified, /\[%clk 0:03:00\]/);
  assert.match(unified, /\[%cal Ge4d5\]/);
  assert.match(unified, /Acilis/);
  assert.match(unified, /\(1\.\.\. c5 \{Yan dal\}\)/);
  assert.match(unified, /2\. Nf3/);
});

test('5.7.0 Wave 1: splitPgnIntoChapters and exportStudyToPgn preserve ChapterName and Orientation', async () => {
  const { splitPgnIntoChapters, exportStudyToPgn } = await import('../web/src/storage/studies.ts');

  const multiPgn = [
    '[Event "Sicilian Lesson"]',
    '[White "Carlsen"]',
    '[Black "Nepo"]',
    '[Orientation "black"]',
    '',
    '1. e4 c5 2. Nf3 d6 *',
    '',
    '[ChapterName "Endgame Drill"]',
    '[SetUp "1"]',
    '[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]',
    '',
    '1. e4 *',
  ].join('\n');

  const chapters = splitPgnIntoChapters(multiPgn, 'Bölüm');
  assert.equal(chapters.length, 2);
  assert.equal(chapters[0].title, 'Sicilian Lesson');
  assert.equal(chapters[0].orientation, 'black');
  assert.equal(chapters[1].title, 'Endgame Drill');
  assert.equal(chapters[1].initialFen, '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');

  const exported = exportStudyToPgn({
    id: 'study_1',
    title: 'Test Study',
    chapters,
    createdAt: 1,
    updatedAt: 2,
  });
  assert.match(exported, /\[ChapterName "Sicilian Lesson"\]/);
  assert.match(exported, /\[Orientation "black"\]/);
  assert.match(exported, /\[ChapterName "Endgame Drill"\]/);
});

test('5.7.0 Wave 2: buildAnalysisSummaryFromPgnEvals and parseMultiPgn extract Elo, termination, and server [%eval] summary', async () => {
  const { parseMultiPgn } = await import('../web/src/utils/pgnParser.ts');
  const { buildAnalysisSummaryFromPgnEvals } = await import('../web/src/utils/analysisPersistence.ts');

  const pgn = [
    '[Event "Rated Blitz"]',
    '[White "Alice"]',
    '[Black "Bob"]',
    '[WhiteElo "1800"]',
    '[BlackElo "1950"]',
    '[Result "1-0"]',
    '[Termination "Time forfeit"]',
    '',
    '1. e4 {[%eval 0.25]} e5 {[%eval 0.30]} 2. Nf3 {[%eval 0.28]} Nc6 {[%eval 0.35]} 3. Bb5 {[%eval 0.30]} a6 {[%eval 3.80]} 4. Ba4 {[%eval 3.50]} Nf6 {[%eval 4.00]} 1-0',
  ].join('\n');

  const parsed = parseMultiPgn(pgn, { focusUsername: 'Alice' });
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].whiteElo, 1800);
  assert.equal(parsed[0].blackElo, 1950);
  assert.equal(parsed[0].termination, 'timeout');
  assert.ok(parsed[0].analysisSummary);
  assert.ok(parsed[0].analysisSummary.evalExtrema);
  assert.ok(parsed[0].analysisSummary.evalExtrema.maxW >= 380);

  const direct = buildAnalysisSummaryFromPgnEvals(pgn);
  assert.ok(direct);
  assert.ok(direct.whiteAccuracy > 70);
  assert.ok(direct.pieceStats?.w.p.moves >= 1);
});

test('5.7.0 Wave 2: computePersonalInsights computes Aimchess pillars (conversion, resourcefulness, pieces, tilt, rating bands, termination)', async () => {
  const { computePersonalInsights } = await import('../web/src/utils/insightsEngine.ts');

  const baseClass = {
    Brilliant: 0, Great: 0, Best: 5, Book: 2, Good: 3, Miss: 0, Inaccuracy: 1, Mistake: 0, Blunder: 0,
  };
  const mkPiece = (moves, errors, accSum) => ({
    p: { moves, errors, accSum },
    n: { moves: 6, errors: 2, accSum: 360 },
    b: { moves: 2, errors: 0, accSum: 190 },
    r: { moves: 2, errors: 0, accSum: 185 },
    q: { moves: 1, errors: 0, accSum: 95 },
    k: { moves: 1, errors: 0, accSum: 90 },
  });

  const games = [
    {
      id: 'g1', source: 'lichess', date: '2026-12-01T10:00:00Z', roomCode: 'L',
      whiteName: 'Me', blackName: 'Opp1', whiteElo: 1600, blackElo: 1450,
      userColor: 'w', result: '1-0', termination: 'checkmate', opening: 'C50 Italian Game', pgn: '1. e4 e5 1-0',
      analysisSummary: {
        analyzedAt: '2026-12-01T10:00:00Z', depth: 14, whiteAccuracy: 90, blackAccuracy: 70,
        whiteAcpl: 15, blackAcpl: 45, phaseAccuracy: { opening: { w: 92 }, middlegame: { w: 88 }, endgame: {} },
        classCounts: { w: baseClass, b: baseClass }, mistakes: [],
        evalExtrema: { maxW: 450, minW: -20, openingExitCp: 120 },
        pieceStats: { w: mkPiece(8, 0, 740), b: mkPiece(8, 1, 600) },
        timeBehavior: { fastMistakes: { w: 1, b: 0 }, phaseTimeMs: { w: [20000, 60000, 20000], b: [20000, 60000, 20000] } },
      },
    },
    {
      id: 'g2', source: 'lichess', date: '2026-12-02T10:00:00Z', roomCode: 'L',
      whiteName: 'Me', blackName: 'Opp2', whiteElo: 1600, blackElo: 1750,
      userColor: 'w', result: '0-1', termination: 'resign', opening: 'C50 Italian Game', pgn: '1. e4 e5 0-1',
      analysisSummary: {
        analyzedAt: '2026-12-02T10:00:00Z', depth: 14, whiteAccuracy: 68, blackAccuracy: 88,
        whiteAcpl: 55, blackAcpl: 18, phaseAccuracy: { opening: { w: 80 }, middlegame: { w: 62 }, endgame: {} },
        classCounts: { w: baseClass, b: baseClass }, mistakes: [],
        evalExtrema: { maxW: 320, minW: -500, openingExitCp: -40 },
        pieceStats: { w: mkPiece(6, 1, 500), b: mkPiece(6, 0, 540) },
      },
    },
    {
      id: 'g3', source: 'lichess', date: '2026-12-02T10:15:00Z', roomCode: 'L',
      whiteName: 'Opp3', blackName: 'Me', whiteElo: 1610, blackElo: 1600,
      userColor: 'b', result: '1/2-1/2', termination: 'draw', opening: 'B20 Sicilian Defense', pgn: '1. e4 c5 1/2-1/2',
      analysisSummary: {
        analyzedAt: '2026-12-03T10:00:00Z', depth: 14, whiteAccuracy: 80, blackAccuracy: 82,
        whiteAcpl: 30, blackAcpl: 28, phaseAccuracy: { opening: { b: 85 }, middlegame: { b: 80 }, endgame: {} },
        classCounts: { w: baseClass, b: baseClass }, mistakes: [],
        evalExtrema: { maxW: 410, minW: -10, openingExitCp: 30 }, // black was -410 and saved a draw!
        pieceStats: { w: mkPiece(6, 0, 500), b: mkPiece(6, 0, 520) },
      },
    },
  ];

  const report = computePersonalInsights(games, ['Me']);
  // g1 (+450 won) & g2 (+320 lost) => 1/2 = 50%
  assert.equal(report.advantageConversion.opportunities, 2);
  assert.equal(report.advantageConversion.converted, 1);
  assert.equal(report.advantageConversion.rate, 50);

  // g2 (-500 lost) & g3 (black faced maxW=410 => -410, drew) => 1/2 = 50%
  assert.equal(report.resourcefulness.opportunities, 2);
  assert.equal(report.resourcefulness.saved, 1);
  assert.equal(report.resourcefulness.rate, 50);

  // Weakest piece should be Knight (60% avg across >=5 moves)
  assert.equal(report.weakestPiece, 'n');
  assert.equal(report.timeBehavior.fastMistakes, 1);
  assert.deepEqual(report.timeBehavior.phaseTimePct, [20, 60, 20]);
  assert.equal(report.terminationSplit.checkmate.wins, 1);
  assert.equal(report.terminationSplit.resign.losses, 1);
  assert.equal(report.opponentBands.lower.wins, 1);
  assert.equal(report.opponentBands.higher.losses, 1);
  assert.equal(report.opponentBands.equal.draws, 1);
  assert.equal(report.tilt.afterLossGames, 1);
  assert.equal(report.tilt.afterLossScoreRate, 50);
  assert.equal(report.openingsWhite[0].gameIds.length, 2);
  assert.equal(report.openingsWhite[0].avgOpeningExitCp, 40);
});

test('5.7.0 Wave 2: mistakeFsrs scheduling, best2 good_alt grading, legacy migration, and backup mistakeCards', async () => {
  const {
    Rating,
    scheduleMistakeCard,
    gradeMistakeAttempt,
    migrateLegacyMistakeSchedule,
    toggleSuspendMistakeCard,
    isMistakeCardDue,
  } = await import('../web/src/utils/mistakeFsrs.ts');
  const { evaluateRetryAttempt } = await import('../web/src/utils/retrySession.ts');
  const { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION, sanitizeBackupPayload } = await import(
    '../web/src/utils/backup.ts'
  );

  // best2 within <= 50cp counts as good_alt (no fail), > 50cp counts as wrong
  const startFen = new Chess().fen();
  assert.deepEqual(
    evaluateRetryAttempt(startFen, 'd2d4', 'e2e4', false, { best2Uci: 'd2d4', best2CpDiff: 35 }),
    { outcome: 'good_alt', san: 'd4' }
  );
  assert.deepEqual(
    evaluateRetryAttempt(startFen, 'd2d4', 'e2e4', false, { best2Uci: 'd2d4', best2CpDiff: 85 }),
    { outcome: 'wrong', san: 'd4' }
  );

  // FSRS scheduling & suspend
  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  assert.equal(gradeMistakeAttempt(true, 0, 3000), Rating.Easy);
  assert.equal(gradeMistakeAttempt(true, 1, 3000), Rating.Hard);
  assert.equal(gradeMistakeAttempt(false, 0, 3000), Rating.Again);

  const card1 = scheduleMistakeCard(undefined, `${startFen.split(' ', 4).join(' ')}:e2e4`, Rating.Good, now);
  assert.equal(card1.attempts, 1);
  assert.equal(card1.cleanSolves, 1);
  assert.ok(card1.memory.due.getTime() > now);
  assert.equal(isMistakeCardDue(card1, now), false);

  const suspended = toggleSuspendMistakeCard(card1, card1.id, true, now);
  assert.equal(isMistakeCardDue(suspended, card1.memory.due.getTime() + 1000), false);

  // Legacy schedule migration
  const migrated = migrateLegacyMistakeSchedule(
    { [`${startFen.split(' ', 4).join(' ')}:e2e4`]: { level: 3, due: now + 7 * 86400_000 } },
    now
  );
  assert.equal(migrated.length, 1);
  assert.equal(migrated[0].memory.scheduled_days, 7);

  // Backup sanitization accepts both with and without mistakeCards (backward compatible)
  const serializedCard = JSON.parse(JSON.stringify(card1));
  const okWithCards = sanitizeBackupPayload({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: '5.7.0',
    exportedAt: new Date(now).toISOString(),
    localStorage: {},
    games: [],
    repertoire: [],
    mistakeCards: [serializedCard],
  });
  assert.equal(okWithCards.ok, true);
  assert.equal(okWithCards.data.mistakeCards?.length, 1);
  assert.ok(okWithCards.data.mistakeCards[0].memory.due instanceof Date);

  const okLegacy = sanitizeBackupPayload({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: '5.6.0',
    exportedAt: new Date(now).toISOString(),
    localStorage: {},
    games: [],
    repertoire: [],
  });
  assert.equal(okLegacy.ok, true);
});

test('5.7.0 Wave 3: repertoire preserves [%cal]/[%csl] shapes, opponentNote, folder & builds visual tree with transpositions', async () => {
  const { importMultiPgnIntoRepertoire } = await import('../web/src/utils/repertoire.ts');
  const {
    buildRepertoireVisualTree,
    exportRepertoireToPgn,
    summarizeRepertoireMaturity,
  } = await import('../web/src/utils/repertoireStats.ts');

  const pgn = `
[Event "Italian Study"]
1. e4 {[%cal Ge2e4] Main center push} e5 {Classical reply} 2. Nf3! {[%csl Gf3]} Nc6 3. Bc4 *

[Event "Transposition"]
1. Nf3 Nc6 2. e4 e5 3. Bc4 *
`;
  const entries = importMultiPgnIntoRepertoire(pgn, 'w', 20, undefined, Date.now(), undefined, 'e4 Repertoire');
  const e4Entry = entries.find((e) => e.san === 'e4' && !e.leadIn?.length);
  assert.ok(e4Entry, 'Should import 1. e4');
  assert.equal(e4Entry.folder, 'e4 Repertoire');
  assert.ok(e4Entry.shapes?.some((s) => s.orig === 'e2' && s.dest === 'e4' && s.brush === 'green'));
  assert.equal(e4Entry.note, 'Main center push');

  const nf3AfterE5 = entries.find((e) => e.san === 'Nf3' && e.leadIn?.length === 2);
  assert.ok(nf3AfterE5, 'Should import 2. Nf3 after 1. e4 e5');
  assert.equal(nf3AfterE5.opponentNote, 'Classical reply');
  assert.ok(nf3AfterE5.note?.includes('!'));
  assert.ok(nf3AfterE5.shapes?.some((s) => s.orig === 'f3' && !s.dest));

  // Export PGN preserves [%cal]/[%csl] shapes and folder filter
  const exported = exportRepertoireToPgn(entries, { color: 'w', folder: 'e4 Repertoire' });
  assert.ok(exported.includes('[%cal Ge2e4]'), `Expected [%cal Ge2e4] in export:\n${exported}`);
  assert.ok(exported.includes('[%csl Gf3]'), `Expected [%csl Gf3] in export:\n${exported}`);
  assert.equal(exportRepertoireToPgn(entries, { color: 'w', folder: 'Other' }), '');

  // Visual tree detects transposition into 1. e4 e5 2. Nf3 Nc6 3. Bc4 via both move orders
  const { roots } = buildRepertoireVisualTree(entries, 'w');
  assert.ok(roots.length >= 2, 'Root should have both 1. e4 and 1. Nf3');
  const findNodes = (nodes, san, out = []) => {
    for (const n of nodes) {
      if (n.san === san) out.push(n);
      findNodes(n.children, san, out);
    }
    return out;
  };
  const bc4Nodes = findNodes(roots, 'Bc4');
  assert.ok(bc4Nodes.length >= 1 && bc4Nodes.some((n) => n.transpositionCount >= 2));

  // Suspended entries are skipped by maturity summary
  const withSuspended = entries.map((e, i) => (i === 0 ? { ...e, suspended: true } : e));
  assert.equal(
    summarizeRepertoireMaturity(withSuspended, 'w').total,
    summarizeRepertoireMaturity(entries, 'w').total - 1
  );
});

test('5.7.0 Wave 3: repertoireGaps sums reach probabilities across transpositions (DAG)', async () => {
  const { findRepertoireGaps } = await import('../web/src/utils/repertoireGaps.ts');
  const { importMultiPgnIntoRepertoire } = await import('../web/src/utils/repertoire.ts');

  // Two move orders reaching the exact same position after 1. e4 e5 2. Nf3 Nc6 / 1. Nf3 Nc6 2. e4 e5
  // White has saved 1. e4 -> 2. Nf3 and 1. Nf3 -> 2. e4, but has NO reply to 2... Nc6 / 2... e5!
  const entries = importMultiPgnIntoRepertoire(
    '1. e4 e5 2. Nf3 *\n\n1. Nf3 Nc6 2. e4 *',
    'w',
    20
  );
  const queryMoves = async (fen) => {
    const c = new Chess(fen);
    if (c.turn() !== 'b') return [];
    const legal = c.moves({ verbose: true });
    const pick = (san) => legal.find((m) => m.san === san);
    const e5 = pick('e5');
    const nc6 = pick('Nc6');
    const moves = [];
    if (e5) moves.push({ uci: `${e5.from}${e5.to}`, san: 'e5', white: 50, draws: 25, black: 25, total: 100 });
    if (nc6) moves.push({ uci: `${nc6.from}${nc6.to}`, san: 'Nc6', white: 50, draws: 25, black: 25, total: 100 });
    return moves;
  };

  const result = await findRepertoireGaps({
    entries,
    side: 'w',
    maxDepth: 6,
    minGames: 10,
    queryMoves,
  });
  // Both move orders reach the 4-ply position (e4 e5 Nf3 Nc6) with 0.5*0.5 = 0.25 each -> combined ~0.50
  const transposedGap = result.gaps.find((g) => g.lineSans.length === 4);
  assert.ok(transposedGap, 'Should find 4-ply gap after transposing move orders');
  assert.ok(
    transposedGap.reachProb >= 0.45,
    `Expected summed DAG reachProb >= 0.45, got ${transposedGap.reachProb}`
  );
});

test('5.7.0 Wave 3: openingReview supports branch/cram queues, excludes suspended, and reinserts misses 2-3 slots later', async () => {
  const {
    reviewQueue,
    branchReviewQueue,
    cramReviewQueue,
    advanceQueue,
    schedulePosition,
    Rating,
  } = await import('../web/src/utils/openingReview.ts');
  const { importMultiPgnIntoRepertoire } = await import('../web/src/utils/repertoire.ts');

  const now = Date.UTC(2026, 11, 26, 12, 0, 0);
  const raw = importMultiPgnIntoRepertoire(
    '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 *',
    'w',
    20,
    undefined,
    now,
    undefined,
    'Ruy'
  );
  assert.ok(raw.length >= 4);

  // Mark card 0 suspended, card 2 due in future with higher lapses
  const entries = raw.map((e, i) => {
    if (i === 0) return { ...e, suspended: true };
    if (i === 2) {
      const [missed] = schedulePosition([e], Rating.Again, now - 10_000);
      return {
        ...missed,
        lapses: 4,
        dueAt: now + 86400_000,
        memory: missed.memory ? { ...missed.memory, lapses: 4, due: new Date(now + 86400_000) } : undefined,
      };
    }
    return e;
  });

  // Due queue excludes suspended & future-due cards
  const due = reviewQueue(entries, now);
  assert.ok(due.every((g) => g.every((c) => !c.suspended)));
  assert.ok(!due.some((g) => g.some((c) => c.id === entries[2].id)));

  // Cram queue includes future-due cards (excluding suspended) and prioritizes highest lapses first
  const cram = cramReviewQueue(entries, 'w', { folder: 'Ruy' });
  assert.equal(cram.length, entries.length - 1);
  assert.equal(cram[0][0].id, entries[2].id);

  // Branch queue starts from a subtree node
  const branch = branchReviewQueue(entries, 'w', entries[1].normFenBefore);
  assert.ok(branch.length >= 2);
  assert.ok(branch.some((g) => g.some((c) => c.id === entries[1].id)));

  // Missed card reinserted 2 slots later instead of the very end
  const q = [[entries[1]], [entries[2]], [entries[3]], [raw[0]]];
  const next = advanceQueue(q, q[0]);
  assert.equal(next[2][0].id, entries[1].id);
});

test('5.7.0 Wave 4: UserSettings ergonomics fields sanitize cleanly and remain backup-compatible', async () => {
  const { DEFAULT_SETTINGS, sanitizeSettings } = await import('../web/src/storage/settings.ts');
  const { BACKUP_FORMAT, BACKUP_SCHEMA_VERSION, sanitizeBackupPayload } = await import(
    '../web/src/utils/backup.ts'
  );

  assert.equal(DEFAULT_SETTINGS.boardTheme, 'toprak');
  assert.equal(sanitizeSettings({}).boardTheme, 'toprak');
  assert.equal(sanitizeSettings({ boardTheme: 'green' }).boardTheme, 'green');
  assert.equal(DEFAULT_SETTINGS.confirmMove, 'off');
  assert.equal(DEFAULT_SETTINGS.alwaysAutoQueen, false);
  assert.equal(DEFAULT_SETTINGS.premoveEnabled, true);

  // Legacy settings without new keys fill safe defaults
  const fromLegacy = sanitizeSettings({ boardTheme: 'nane', zenMode: true });
  assert.equal(fromLegacy.boardTheme, 'nane');
  assert.equal(fromLegacy.zenMode, true);
  assert.equal(fromLegacy.confirmMove, 'off');
  assert.equal(fromLegacy.alwaysAutoQueen, false);
  assert.equal(fromLegacy.premoveEnabled, true);

  // Invalid values are coerced safely
  const coerced = sanitizeSettings({
    confirmMove: 'bogus',
    alwaysAutoQueen: 'yes',
    premoveEnabled: 0,
  });
  assert.equal(coerced.confirmMove, 'off');
  assert.equal(coerced.alwaysAutoQueen, false);
  assert.equal(coerced.premoveEnabled, true);

  // Valid new settings persist and pass backup sanitization
  const custom = sanitizeSettings({
    confirmMove: 'correspondence',
    alwaysAutoQueen: true,
    premoveEnabled: false,
  });
  assert.equal(custom.confirmMove, 'correspondence');
  assert.equal(custom.alwaysAutoQueen, true);
  assert.equal(custom.premoveEnabled, false);

  const okBackup = sanitizeBackupPayload({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: '5.7.0',
    exportedAt: '2026-12-26T12:00:00.000Z',
    localStorage: { cloudchess_settings_v1: JSON.stringify(custom) },
    games: [],
    repertoire: [],
  });
  assert.equal(okBackup.ok, true);

  const badBackup = sanitizeBackupPayload({
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appVersion: '5.7.0',
    exportedAt: '2026-12-26T12:00:00.000Z',
    localStorage: { cloudchess_settings_v1: JSON.stringify({ confirmMove: 'invalid' }) },
    games: [],
    repertoire: [],
  });
  assert.equal(badBackup.ok, false);
});

test('5.8.0 Wave 1: Buddy sharpness, pawn structures, position concepts, tactical PGN injection, and replay grading', async () => {
  const {
    computeBuddySharpness,
    classifyPawnStructure,
    analyzePositionConcepts,
    injectTacticalAnalysisIntoTree,
    gradeReplayGuess,
  } = await import('../web/src/utils/chessbaseAnalysis.ts');
  const { parsePgnToTree } = await import('../web/src/utils/variationTree.ts');
  const { exportStudyToPgn, splitPgnIntoChapters } = await import('../web/src/storage/studies.ts');

  // Buddy Engine sharpness across all 4 tiers
  assert.equal(computeBuddySharpness([{ pvUci: ['e2e4'], cp: 50 }], 'w'), null);
  assert.equal(
    computeBuddySharpness(
      [
        { pvUci: ['e2e4'], cp: 260 },
        { pvUci: ['d2d4'], cp: 80 },
      ],
      'w'
    )?.kind,
    'only_move'
  );
  assert.equal(
    computeBuddySharpness(
      [
        { pvUci: ['e7e5'], cp: -180 },
        { pvUci: ['c7c5'], cp: -90 },
      ],
      'b'
    )?.kind,
    'sharp'
  );
  assert.equal(
    computeBuddySharpness(
      [
        { pvUci: ['e2e4'], cp: 65 },
        { pvUci: ['d2d4'], cp: 20 },
      ],
      'w'
    )?.kind,
    'clear'
  );
  assert.equal(
    computeBuddySharpness(
      [
        { pvUci: ['e2e4'], cp: 30 },
        { pvUci: ['d2d4'], cp: 20 },
      ],
      'w'
    )?.kind,
    'flexible'
  );

  // Pawn structures (true IQP: d4 pawn with no c- or e-pawns)
  const iqpFen = 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 9';
  const iqp = classifyPawnStructure(iqpFen);
  assert.equal(iqp?.id, 'iqp');
  const french = classifyPawnStructure('rnbqkb1r/pp3ppp/4pn2/2ppP3/3P4/2N5/PPP2PPP/R1BQKBNR w KQkq - 0 5');
  assert.equal(french?.id, 'french_chain');
  const maroczy = classifyPawnStructure('r1bq1rk1/pp1nbppp/3ppn2/8/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 0 9');
  assert.equal(maroczy?.id, 'maroczy');
  const stonewall = classifyPawnStructure('rnbqkb1r/ppp2ppp/4pn2/3p4/3P1P2/2P1PN2/PP4PP/RNBQKB1R b KQkq - 0 5');
  assert.equal(stonewall?.id, 'stonewall');

  // DecodeChess-style Position Concept Report
  const report = analyzePositionConcepts(iqpFen);
  assert.equal(report.structure?.id, 'iqp');
  assert.ok(report.plans.length > 0);

  // Tactical Analysis PGN tree injection
  const { tree } = parsePgnToTree('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6');
  const fakeAnalysis = {
    moves: [
      { ply: 1, san: 'e4', uci: 'e2e4', classification: 'Book', winDrop: 0, bestMoveUci: 'e2e4', bestMoveSan: 'e4' },
      { ply: 2, san: 'e5', uci: 'e7e5', classification: 'Book', winDrop: 0, bestMoveUci: 'e7e5', bestMoveSan: 'e5' },
      {
        ply: 3,
        san: 'Nf3',
        uci: 'g1f3',
        classification: 'Blunder',
        winDrop: 24,
        bestMoveUci: 'f1c4',
        bestMoveSan: 'Bc4',
        pvUci: ['f1c4', 'g8f6'],
      },
    ],
  };
  const injected = injectTacticalAnalysisIntoTree(tree, fakeAnalysis, 'en');
  assert.equal(injected.annotatedCount, 1);
  const ply2Id = injected.tree.nodes[injected.tree.rootChildren[0]].children[0];
  const ply2Children = injected.tree.nodes[ply2Id].children;
  assert.equal(ply2Children.length, 2, 'Refutation side branch added on blunder parent');
  const blunderNode = injected.tree.nodes[ply2Children[0]];
  assert.ok(blunderNode.nags?.includes('??'));
  assert.ok(blunderNode.shapes?.some((s) => s.orig === 'f1' && s.dest === 'c4'));
  assert.ok(blunderNode.comment?.includes('Bc4'));

  // Replay Training grading
  assert.equal(gradeReplayGuess({ playedUci: 'e2e4', gameMoveUci: 'e2e4' }).grade, 'exact');
  assert.equal(
    gradeReplayGuess({ playedUci: 'd2d4', gameMoveUci: 'e2e4', bestMoveUci: 'd2d4', cpLoss: 5 }).grade,
    'strong_alt'
  );
  assert.equal(
    gradeReplayGuess({ playedUci: 'c2c4', gameMoveUci: 'e2e4', cpLoss: 80 }).grade,
    'playable'
  );
  assert.equal(
    gradeReplayGuess({ playedUci: 'g2g4', gameMoveUci: 'e2e4', cpLoss: 300 }).grade,
    'blunder'
  );

  // Study interactive mode PGN round-trip
  const exported = exportStudyToPgn({
    id: 'st_1',
    title: 'Interactive Lesson',
    createdAt: 1,
    updatedAt: 2,
    chapters: [
      {
        id: 'ch_1',
        title: 'Lesson 1',
        orientation: 'black',
        mode: 'interactive',
        pgn: '1. e4 c5 2. Nf3 d6 *',
        updatedAt: 2,
      },
    ],
  });
  assert.ok(exported.includes('[Mode "interactive"]'));
  assert.ok(exported.includes('[Orientation "black"]'));
  const reimported = splitPgnIntoChapters(exported);
  assert.equal(reimported.length, 1);
  assert.equal(reimported[0].mode, 'interactive');
  assert.equal(reimported[0].orientation, 'black');
});

test('5.8.0 Wave 2: Starter repertoires, transposition branchReviewQueue, Player Dossier, and Local DB search', async () => {
  const { STARTER_REPERTOIRE_PACKS, buildStarterRepertoireEntries } = await import(
    '../web/src/data/starterRepertoires.ts'
  );
  const {
    branchReviewQueue,
    cramReviewQueueWithMeta,
    reconstructCardLine,
  } = await import('../web/src/utils/openingReview.ts');
  const { importPgnIntoRepertoire } = await import('../web/src/utils/repertoire.ts');
  const { buildPlayerDossier } = await import('../web/src/utils/playerDossier.ts');
  const { searchGameDatabase } = await import('../web/src/utils/gameDatabaseSearch.ts');

  // 1. All 16 curated starter repertoire packs validate cleanly in TR & EN with visual arrows
  assert.ok(STARTER_REPERTOIRE_PACKS.length >= 16);
  for (const pack of STARTER_REPERTOIRE_PACKS) {
    assert.ok(pack.previewLine && pack.previewLine.split(' ').length >= 6, `${pack.id} should define previewLine`);
    for (const lang of ['tr', 'en']) {
      const entries = buildStarterRepertoireEntries(pack.id, lang);
      assert.ok(entries.length >= 6, `${pack.id} (${lang}) should have >= 6 cards`);
      assert.ok(entries.some((e) => Boolean(e.note)), `${pack.id} (${lang}) should carry instructional notes`);
      assert.ok(entries.some((e) => (e.shapes?.length ?? 0) > 0), `${pack.id} (${lang}) should include [%cal]/[%csl] arrows`);
      assert.ok(entries.every((e) => e.color === pack.color));
    }
  }

  // 2. Transposition-safe branchReviewQueue, cramReviewQueueWithMeta, and reconstructCardLine
  const lineA = importPgnIntoRepertoire('1. d4 Nf6 2. c4 e6 3. Nf3 d5', 'w', 10);
  const lineB = importPgnIntoRepertoire('1. c4 e6 2. d4 Nf6 3. Nf3 d5 4. Nc3', 'w', 10);
  // Strip leadIn to prove branchReviewQueue bridges via legal move adjacency even across transpositions
  const merged = [...lineA, lineB[lineB.length - 1]].map((e) => ({ ...e, leadIn: undefined }));
  const branchQ = branchReviewQueue(merged, 'w', merged[0].normFenBefore);
  assert.ok(
    branchQ.some((g) => g.some((c) => c.san === 'Nc3')),
    'branchReviewQueue should reach 4.Nc3 across transposition without leadIn'
  );

  const recon = reconstructCardLine(merged, lineB[lineB.length - 1]);
  assert.ok(recon && recon.at(-1) === 'Nc3' && recon.length === 7);

  const cramMeta = cramReviewQueueWithMeta(merged, 'w', { onlyHard: true });
  assert.equal(cramMeta.widenedFromHard, true);
  assert.ok(cramMeta.queue.length > 0);

  // 3. ChessBase 18 Player Dossier
  const dossierGames = [
    {
      id: 'd1',
      pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 1-0',
      whiteName: 'ScoutTarget',
      blackName: 'Opp1',
      whiteElo: 1850,
      blackElo: 1820,
      result: '1-0',
      eco: 'B90',
      opening: 'B90 Sicilian Defense: Najdorf',
    },
    {
      id: 'd2',
      pgn: '1. e4 e6 2. d4 d5 3. Nc3 Bb4 0-1',
      whiteName: 'ScoutTarget',
      blackName: 'Opp2',
      whiteElo: 1850,
      blackElo: 1880,
      result: '0-1',
      eco: 'C15',
      opening: 'C15 French Defense: Winawer',
    },
    {
      id: 'd3',
      pgn: '1. e4 e6 2. d4 d5 3. Nc3 Nf6 0-1',
      whiteName: 'ScoutTarget',
      blackName: 'Opp3',
      whiteElo: 1850,
      blackElo: 1870,
      result: '0-1',
      eco: 'C11',
      opening: 'C11 French Defense: Classical',
    },
    {
      id: 'd4',
      pgn: '1. d4 d5 2. c4 c6 3. Nf3 Nf6 0-1',
      whiteName: 'Opp4',
      blackName: 'ScoutTarget',
      whiteElo: 1830,
      blackElo: 1850,
      result: '0-1',
      eco: 'D15',
      opening: 'D15 Slav Defense',
    },
  ];
  const dossier = buildPlayerDossier('ScoutTarget', 'lichess', dossierGames);
  assert.equal(dossier.style.totalGames, 4);
  assert.equal(dossier.style.whiteGames, 3);
  assert.equal(dossier.style.blackGames, 1);
  assert.equal(dossier.style.wins, 2);
  assert.equal(dossier.style.losses, 2);
  assert.ok(dossier.style.shortGamePct >= 50);

  // 4. Local Game Database Search (FEN, pawn structure, endgame, theme)
  const localGames = [
    {
      id: 'db1',
      date: '2026-12-20T10:00:00Z',
      source: 'pgn',
      result: '1-0',
      whiteName: 'W1',
      blackName: 'B1',
      pgn: '1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. a3 c4 1-0',
    },
    {
      id: 'db2',
      date: '2026-12-21T10:00:00Z',
      source: 'pgn',
      result: '1-0',
      whiteName: 'W2',
      blackName: 'B2',
      pgn: '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 g6 6. Be3 Bg7 7. f3 O-O 8. Qd2 Nc6 9. O-O-O Bd7 1-0',
    },
    {
      id: 'db3',
      date: '2026-12-22T10:00:00Z',
      source: 'pgn',
      result: '1-0',
      whiteName: 'W3',
      blackName: 'B3',
      initialFen: '4k3/4p3/8/8/8/8/4P3/4K2R w K - 0 40',
      pgn: '40. Rh7 Kd7 41. Kd2 Kd6 42. Kd3 e6 43. Ke4 e5 44. Rh6+ Kc5 45. Kxe5 Kc4 46. Rd6 Kc5 47. Rd1 Kc4 48. Rd2 Kc3 49. Rd4 Kc2 50. Ke4 Kc3 51. Ke3 Kc2 52. Rc4+ Kb3 53. Kd3 Kb2 54. Rb4+ Ka3 55. Kc3 Ka2 1-0',
    },
  ];
  // Exact FEN search after 1. e4 e6 2. d4 d5 3. e5
  const frenchProbe = new Chess();
  for (const m of ['e4', 'e6', 'd4', 'd5', 'e5']) frenchProbe.move(m);
  const byFen = searchGameDatabase(localGames, { positionFen: frenchProbe.fen() });
  assert.deepEqual(byFen.map((g) => g.id), ['db1']);

  const byStruct = searchGameDatabase(localGames, { pawnStructure: 'french_chain' });
  assert.deepEqual(byStruct.map((g) => g.id), ['db1']);

  const byOppCastle = searchGameDatabase(localGames, { theme: 'opposite_castling' });
  assert.deepEqual(byOppCastle.map((g) => g.id), ['db2']);

  const byRookEndgame = searchGameDatabase(localGames, { endgame: 'rook' });
  assert.deepEqual(byRookEndgame.map((g) => g.id), ['db3']);
});

test('5.8.0 Wave 3: eval_only mistakes, session-aware tilt, sample guards, coachSample sort, puzzleTeaching, and puzzleReview metadata', async () => {
  const { buildAnalysisSummaryFromPgnEvals } = await import('../web/src/utils/analysisPersistence.ts');
  const { computePersonalInsights } = await import('../web/src/utils/insightsEngine.ts');
  const { coachSample } = await import('../web/src/utils/mistakeCoach.ts');
  const { explainPuzzleSolution } = await import('../web/src/utils/puzzleTeaching.ts');
  const { updatePuzzleQueue, validPuzzleQueue } = await import('../web/src/utils/puzzleReview.ts');

  // 1. Lichess [%eval] summary extracts eval_only mistakes & relative low-clock threshold
  const evalPgn = [
    '[TimeControl "60+0"]',
    '',
    '1. e4 { [%eval 0.25] [%clk 0:00:58] } 1... e5 { [%eval 0.30] [%clk 0:00:57] }',
    '2. Nf3 { [%eval 0.28] [%clk 0:00:55] } 2... Nc6 { [%eval 0.30] [%clk 0:00:54] }',
    '3. Bc4 { [%eval 0.20] [%clk 0:00:08] } 3... Nf6 { [%eval 4.50] [%clk 0:00:50] }',
    '4. Ng5 { [%eval 4.40] [%clk 0:00:07] } 4... d5 { [%eval 4.30] [%clk 0:00:48] }',
  ].join('\n');
  const evalSummary = buildAnalysisSummaryFromPgnEvals(evalPgn);
  assert.ok(evalSummary);
  assert.equal(evalSummary.depth, 0);
  assert.ok(evalSummary.mistakes.length >= 1);
  assert.equal(evalSummary.mistakes[0].source, 'eval_only');
  assert.equal(evalSummary.mistakes[0].color, 'b');
  // In 60+0, lowClockThreshold = max(10, min(30, 6)) = 10s -> 8s and 7s count as lowClockMoves
  assert.equal(evalSummary.timePressureStats?.lowClockMoves.w, 2);

  // 2. Insights distinguishes evalSummaryGames vs deepAnalyzedGames, enforces 30m tilt window, lowSample, and full movingAvg5
  const t0 = Date.UTC(2026, 11, 20, 10, 0, 0);
  const insightGames = [
    {
      id: 'g1',
      date: new Date(t0).toISOString(),
      source: 'lichess',
      result: '0-1',
      userColor: 'w',
      whiteName: 'Me',
      blackName: 'Opp1',
      pgn: '1. e4 e5 0-1',
      analysisSummary: { ...evalSummary, whiteAccuracy: 60 },
    },
    // 10 min later -> same session after loss -> counts toward tilt.afterLossGames
    {
      id: 'g2',
      date: new Date(t0 + 10 * 60_000).toISOString(),
      source: 'cloudchess',
      result: '0-1',
      userColor: 'w',
      whiteName: 'Me',
      blackName: 'Opp2',
      pgn: '1. d4 d5 0-1',
      analysisSummary: {
        ...evalSummary,
        depth: 12,
        whiteAccuracy: 70,
        evalExtrema: { maxW: 350, minW: -350 },
        mistakes: [],
      },
    },
    // 2 hours later -> new session -> resets loss streak so counts as normalGames
    {
      id: 'g3',
      date: new Date(t0 + 130 * 60_000).toISOString(),
      source: 'cloudchess',
      result: '1-0',
      userColor: 'w',
      whiteName: 'Me',
      blackName: 'Opp3',
      pgn: '1. c4 e5 1-0',
      analysisSummary: {
        ...evalSummary,
        depth: 12,
        whiteAccuracy: 90,
        evalExtrema: { maxW: 400, minW: 0 },
        mistakes: [],
      },
    },
  ];
  const rep = computePersonalInsights(insightGames, ['Me']);
  assert.equal(rep.evalSummaryGames, 1);
  assert.equal(rep.deepAnalyzedGames, 2);
  assert.equal(rep.analyzedGames, 3);
  assert.equal(rep.tilt.afterLossGames, 1);
  assert.equal(rep.tilt.normalGames, 2);
  assert.equal(rep.tilt.lowSample, true);
  assert.deepEqual(rep.tilt.sampleGameIds, ['g2']);
  assert.equal(rep.advantageConversion.lowSample, true);
  assert.deepEqual(rep.advantageConversion.sampleGameIds, ['g2', 'g1']);
  assert.equal(rep.accuracyTrend.length, 3);
  assert.equal(rep.accuracyTrend[2].movingAvg5, 73.3);

  // 3. coachSample sorts unsorted games newest-first and excludes depth=0 eval summaries
  const sampled = coachSample([insightGames[0], insightGames[1], insightGames[2]]);
  assert.deepEqual(sampled.map((g) => g.id), ['g3', 'g2']);

  // 4. puzzleTeaching produces bilingual explanations & arrows
  const puz = {
    id: 'teach1',
    rating: 1450,
    themes: ['short', 'fork', 'crushing'],
    prevFen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
    fen: 'r1bqkb1r/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
    lastMove: 'f6h5',
    solution: ['h5f7'],
    source: 'lichess-db',
  };
  const noteEn = explainPuzzleSolution(puz, 'en');
  const noteTr = explainPuzzleSolution(puz, 'tr');
  assert.equal(noteEn.primaryMotif, 'fork');
  assert.notEqual(noteEn.title, noteTr.title);
  assert.equal(noteEn.firstMoveSan, 'Qxf7#');
  assert.equal(noteEn.arrows.length, 1);
  assert.equal(noteEn.arrows[0].orig, 'h5');
  assert.equal(noteEn.arrows[0].dest, 'f7');

  // 5. puzzleReview records missedAt + increments missCount and passes validPuzzleQueue
  const board = new Chess();
  const prevFen = board.fen();
  board.move('e2e4');
  const fenAfterOpp = board.fen();
  const qItem = {
    id: 'rev1',
    rating: 1500,
    themes: ['fork'],
    prevFen,
    fen: fenAfterOpp,
    lastMove: 'e2e4',
    solution: ['e7e5'],
    source: 'lichess-db',
  };
  const q1 = updatePuzzleQueue([], qItem, false);
  assert.equal(q1.length, 1);
  assert.equal(q1[0].missCount, 1);
  assert.ok(typeof q1[0].missedAt === 'number');
  assert.equal(validPuzzleQueue(q1), true);
  const q2 = updatePuzzleQueue(q1, qItem, false);
  assert.equal(q2[0].missCount, 2);
  assert.equal(validPuzzleQueue(q2), true);
  assert.equal(updatePuzzleQueue(q2, qItem, true).length, 0);
});

test('5.9.0: openingArrows, 44 traps, 30 Lichess-style tactics lessons, annotated endgames & 40 positional studies, concept arrows, and dossier first-move splits', async () => {
  const { Chess } = await import('chess.js');
  const {
    getCuratedOpeningArrowCount,
    getOpeningTeachingArrows,
  } = await import('../web/src/utils/openingArrows.ts');
  const { traps } = await import('../web/src/data/openingTraps.ts');
  const { TACTICS_LESSONS } = await import('../web/src/data/tacticsLessons.ts');
  const { ENDGAME_LESSONS } = await import('../web/src/data/endgameLessons.ts');
  const { POSITIONAL_STUDIES } = await import('../web/src/data/positionalStudies.ts');
  const { getConceptArrows } = await import('../web/src/utils/chessbaseAnalysis.ts');
  const { buildPlayerDossier } = await import('../web/src/utils/playerDossier.ts');
  const { BACKUP_ALLOWED_LS_KEYS } = await import('../web/src/utils/backup.ts');

  // 1. Opening arrows engine: curated positions + transposition matching + dynamic fallback
  assert.ok(getCuratedOpeningArrowCount() >= 25);
  const cItalian = new Chess();
  let prev = '';
  let lastSan = '';
  for (const s of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']) {
    prev = cItalian.fen();
    cItalian.move(s);
    lastSan = s;
  }
  const italianArrows = getOpeningTeachingArrows(prev, lastSan, cItalian.fen());
  assert.ok(italianArrows.shapes.length >= 2);
  assert.ok(italianArrows.captionTr && italianArrows.captionEn);
  assert.ok(italianArrows.shapes.some((s) => s.orig === 'c4' && s.dest === 'f7'));

  // Dynamic fallback on a non-curated position
  const cDyn = new Chess();
  for (const s of ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'a6']) cDyn.move(s);
  const beforeDyn = cDyn.fen();
  cDyn.move('O-O');
  const dynArrows = getOpeningTeachingArrows(beforeDyn, 'O-O', cDyn.fen());
  assert.ok(dynArrows.shapes.length >= 1);

  // 2. Expanded opening traps (44+)
  assert.ok(traps.length >= 44, `expected >= 44 traps, got ${traps.length}`);

  // 3. All 30 Lichess-style tactics lessons verify legally & checkmate lessons end in checkmate
  assert.equal(TACTICS_LESSONS.length, 30);
  const sqRe = /^[a-h][1-8]$/;
  const byCat = { checkmate_patterns: 0, tactical_motifs: 0, opening_principles: 0 };
  for (const l of TACTICS_LESSONS) {
    byCat[l.category]++;
    const b = new Chess(l.fen);
    assert.equal(b.turn(), l.playerColor, `${l.id} turn mismatch`);
    assert.equal(l.solutionUcis.length % 2, 1, `${l.id} odd solutionUcis`);
    for (const uci of l.solutionUcis) {
      const m = b.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci[4] ? { promotion: uci[4] } : {}),
      });
      assert.ok(m, `${l.id} illegal move ${uci}`);
    }
    if (l.category === 'checkmate_patterns') {
      assert.equal(b.isCheckmate(), true, `${l.id} must end in checkmate`);
    }
    assert.equal(l.stepAnnotations.length, Math.ceil(l.solutionUcis.length / 2));
    for (const st of l.stepAnnotations) {
      assert.ok(st.tipTr.length > 10 && st.tipEn.length > 10);
      assert.ok(st.shapes.length > 0);
      for (const sh of st.shapes) {
        assert.match(sh.orig, sqRe);
        if (sh.dest) assert.match(sh.dest, sqRe);
      }
    }
  }
  assert.equal(byCat.checkmate_patterns, 12);
  assert.equal(byCat.tactical_motifs, 12);
  assert.equal(byCat.opening_principles, 6);
  assert.ok(BACKUP_ALLOWED_LS_KEYS.includes('cloudchess_tactics_lessons_v1'));

  // 4. All 30 core endgame lessons annotated (total 110) & all 40 positional studies annotated
  assert.equal(ENDGAME_LESSONS.length, 110);
  const coreEndgames = ENDGAME_LESSONS.filter((l) => !l.line);
  assert.equal(coreEndgames.length, 30);
  assert.ok(coreEndgames.every((l) => (l.annotations?.length ?? 0) >= 2));
  assert.equal(POSITIONAL_STUDIES.length, 40);
  assert.ok(POSITIONAL_STUDIES.every((s) => (s.annotations?.length ?? 0) >= 2));
  assert.equal(POSITIONAL_STUDIES.filter((s) => s.category === 'endgame').length, 8);
  assert.equal(POSITIONAL_STUDIES.filter((s) => s.category === 'attack').length, 11);

  // 5. getConceptArrows emits visual shapes for Carlsbad / IQP / open files
  const carlsbadFen = 'r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/R4RK1 w - - 8 11';
  const conceptArrows = getConceptArrows(carlsbadFen);
  assert.ok(conceptArrows.some((s) => s.orig === 'b2' && s.dest === 'b5'));
  assert.ok(conceptArrows.some((s) => s.orig === 'c6' && s.brush === 'red'));

  // 6. Player Dossier computes first-move splits for White and Black vs 1.e4 / 1.d4
  const dossier = buildPlayerDossier('Hero', 'lichess', [
    { id: 'd1', pgn: '1. e4 e5 2. Nf3 Nc6 1-0', whiteName: 'Hero', blackName: 'Opp1', result: '1-0' },
    { id: 'd2', pgn: '1. e4 c5 2. Nf3 d6 1-0', whiteName: 'Hero', blackName: 'Opp2', result: '1-0' },
    { id: 'd3', pgn: '1. d4 d5 2. c4 c6 0-1', whiteName: 'Hero', blackName: 'Opp3', result: '0-1' },
    { id: 'd4', pgn: '1. e4 c6 2. d4 d5 0-1', whiteName: 'Opp4', blackName: 'Hero', result: '0-1' },
    { id: 'd5', pgn: '1. d4 Nf6 2. c4 g6 1/2-1/2', whiteName: 'Opp5', blackName: 'Hero', result: '1/2-1/2' },
  ]);
  assert.equal(dossier.firstMovesWhite[0].san, 'e4');
  assert.equal(dossier.firstMovesWhite[0].games, 2);
  assert.equal(dossier.firstMovesWhite[0].pct, 67);
  assert.equal(dossier.firstMovesBlackVsE4[0].san, 'c6');
  assert.equal(dossier.firstMovesBlackVsD4[0].san, 'Nf6');
});

test('5.10.0: 10 opening masterclass courses (51 chapters), endgame practical takeaways & 16-rule pocket guide, 56 arrows, opponent reply arrows, and 421 opening notes', async () => {
  const { Chess } = await import('chess.js');
  const {
    OPENING_COURSES,
    replayCourseChapter,
    courseChapterToRepertoireEntries,
    findCourseForOpeningName,
  } = await import('../web/src/data/openingCourses/index.ts');
  const { ENDGAME_LESSONS } = await import('../web/src/data/endgameLessons.ts');
  const {
    CORE_ENDGAME_TAKEAWAYS,
    PRACTICAL_ENDGAME_RULES,
    getEndgameTakeaway,
  } = await import('../web/src/data/endgameTakeaways.ts');
  const {
    getCuratedOpeningArrowCount,
    getOpponentThreatArrows,
  } = await import('../web/src/utils/openingArrows.ts');
  const { openingNotes } = await import('../web/src/data/openingNotes.ts');
  const { BACKUP_ALLOWED_LS_KEYS } = await import('../web/src/utils/backup.ts');

  // 1. All opening courses & chapters valid under strict chess.js
  assert.ok(OPENING_COURSES.length >= 14, `expected >= 14 courses, got ${OPENING_COURSES.length}`);
  const sqRe = /^[a-h][1-8]$/;
  const seenCourseIds = new Set();
  const seenChapterIds = new Set();
  let totalSteps = 0;

  for (const course of OPENING_COURSES) {
    assert.ok(!seenCourseIds.has(course.id), `duplicate course id ${course.id}`);
    seenCourseIds.add(course.id);
    assert.ok(course.whyPlayTr.length > 40 && course.whyPlayEn.length > 40);
    assert.ok(course.structureTr.length >= 110 && course.structureEn.length >= 110, `${course.id} structure`);
    assert.ok(course.idealSquaresTr.length >= 110 && course.idealSquaresEn.length >= 110, `${course.id} ideal squares`);
    assert.ok(course.goldenRules.length >= 4);
    assert.ok(course.chapters.length >= 5);

    for (const ch of course.chapters) {
      assert.ok(!seenChapterIds.has(ch.id), `duplicate chapter id ${ch.id}`);
      seenChapterIds.add(ch.id);
      assert.ok(ch.takeawaysTr.length >= 1 && ch.takeawaysEn.length >= 1);

      const replayed = replayCourseChapter(ch);
      totalSteps += replayed.length;
      for (const s of replayed) {
        assert.ok(s.whyTr.trim().length >= 20 && s.whyEn.trim().length > 0);
        if (s.mover === course.side && s.arrows.length === 1) {
          assert.ok(s.whyTr.trim().length >= 40, `${course.id} ${ch.id} ${s.san} thin learner note`);
        }
        for (const a of s.arrows) {
          assert.match(a.orig, sqRe);
          if (a.dest) assert.match(a.dest, sqRe);
        }
        if (s.pitfall) {
          const b = new Chess(s.fenBefore);
          b.move(s.pitfall.badSan, { strict: true });
          for (const a of s.pitfall.arrows ?? []) {
            assert.match(a.orig, sqRe);
            if (a.dest) assert.match(a.dest, sqRe);
          }
        }
        for (const th of s.opponentThreats ?? []) {
          const b = new Chess(s.fenAfter);
          b.move(th.san, { strict: true });
          for (const a of th.arrows) {
            assert.match(a.orig, sqRe);
            if (a.dest) assert.match(a.dest, sqRe);
          }
          if (th.jumpChapterId) {
            assert.ok(course.chapters.some((c) => c.id === th.jumpChapterId));
          }
        }
      }

      const fsrsEntries = courseChapterToRepertoireEntries(course, ch, 'tr');
      assert.ok(fsrsEntries.length >= 2);
      assert.ok(fsrsEntries.every((e) => e.color === course.side && e.note && (e.shapes?.length ?? 0) >= 1));
    }
  }
  assert.ok(seenChapterIds.size >= 71, `expected >= 71 chapters, got ${seenChapterIds.size}`);
  assert.ok(totalSteps >= 650);
  for (const id of ['course_english_catalan','course_french','course_italian','course_kings_indian','course_queens_gambit']) {
    const course = OPENING_COURSES.find((c) => c.id === id);
    const pitfalls = course.chapters.flatMap((ch) => ch.steps.filter((s) => s.pitfall));
    assert.ok(pitfalls.length >= 1 && pitfalls.length <= 2, `${id} pitfalls ${pitfalls.length}`);
  }
  assert.equal(findCourseForOpeningName('Sicilian Defense: Najdorf')?.id, 'course_sicilian_najdorf');

  // 2. All 110 endgame lessons covered by practical takeaways & all 16 pocket rules link to valid lessons
  assert.equal(Object.keys(CORE_ENDGAME_TAKEAWAYS).length, 30);
  const lessonIds = new Set(ENDGAME_LESSONS.map((l) => l.id));
  for (const lesson of ENDGAME_LESSONS) {
    const tk = getEndgameTakeaway(lesson);
    assert.ok(tk.mottoTr.length > 8 && tk.mottoEn.length > 8);
    assert.ok(tk.practicalRuleTr.length > 20 && tk.practicalRuleEn.length > 20);
    assert.ok(tk.commonMistakeTr.length > 15 && tk.commonMistakeEn.length > 15);
  }
  const drillTakeaways = ENDGAME_LESSONS.filter((l) => l.line).map((l) => getEndgameTakeaway(l));
  assert.equal(new Set(drillTakeaways.map((tk) => tk.practicalRuleTr)).size, 80);
  assert.equal(new Set(drillTakeaways.map((tk) => tk.practicalRuleEn)).size, 80);
  assert.equal(new Set(drillTakeaways.map((tk) => tk.mottoTr)).size, 80);
  assert.equal(PRACTICAL_ENDGAME_RULES.length, 16);
  for (const rule of PRACTICAL_ENDGAME_RULES) {
    assert.ok(lessonIds.has(rule.lessonId), `broken practical rule lessonId ${rule.lessonId}`);
  }

  // 3. Curated arrows >= 56, opponent threat arrows deduplicate, opening notes >= 420, backup allowlist includes course progress
  assert.ok(getCuratedOpeningArrowCount() >= 56);
  const oppArrows = getOpponentThreatArrows(
    [
      { uci: 'e2e4', san: 'e4' },
      { uci: 'c1e3', san: 'Be3' },
      { uci: 'c1g5', san: 'Bg5' },
    ],
    [{ orig: 'e2', dest: 'e4', brush: 'green' }]
  );
  assert.equal(oppArrows.length, 2);
  assert.equal(oppArrows[0].orig, 'c1');
  assert.equal(oppArrows[0].dest, 'e3');
  assert.equal(oppArrows[0].brush, 'red');
  assert.equal(oppArrows[1].brush, 'yellow');

  assert.ok(Object.keys(openingNotes).length >= 420);
  assert.ok(BACKUP_ALLOWED_LS_KEYS.includes('cloudchess_course_progress_v1'));
});

test('5.11.0 expands to 14 courses (7W/7B, 71 chapters), mixed course exam, courseLookup, 66+ arrows, and 540+ notes', async () => {
  const {
    OPENING_COURSES,
    replayCourseChapter,
    buildMixedCourseExam,
  } = await import('../web/src/data/openingCourses/index.ts');
  const { matchCourseIdByOpeningName } = await import('../web/src/utils/courseLookup.ts');
  const { getCuratedOpeningArrowCount } = await import('../web/src/utils/openingArrows.ts');
  const { openingNotes } = await import('../web/src/data/openingNotes.ts');

  assert.equal(OPENING_COURSES.length, 14);
  assert.equal(OPENING_COURSES.filter((c) => c.side === 'w').length, 7);
  assert.equal(OPENING_COURSES.filter((c) => c.side === 'b').length, 7);
  const totalChapters = OPENING_COURSES.reduce((sum, c) => sum + c.chapters.length, 0);
  assert.equal(totalChapters, 71);
  const totalSteps = OPENING_COURSES.reduce(
    (sum, c) => sum + c.chapters.reduce((cs, ch) => cs + replayCourseChapter(ch).length, 0),
    0
  );
  assert.ok(totalSteps >= 900, `expected >= 900 total plies, got ${totalSteps}`);

  // Mixed course exam produces valid legal cards across Najdorf + all 4 new courses
  for (const cid of [
    'course_sicilian_najdorf',
    'course_vienna',
    'course_scotch',
    'course_nimzo_indian',
    'course_grunfeld',
  ]) {
    const course = OPENING_COURSES.find((c) => c.id === cid);
    assert.ok(course, `missing course ${cid}`);
    const deck = buildMixedCourseExam(course, { maxCards: 10, shuffle: false });
    assert.ok(deck.length >= 4, `expected >= 4 exam cards for ${cid}, got ${deck.length}`);
    for (const card of deck) {
      const b = new Chess(card.fenBefore);
      assert.equal(b.turn(), course.side);
      b.move(card.san, { strict: true });
    }
  }

  // Lightweight family lookup resolves all 14 courses + ASCII Grunfeld
  const familyExpectations = [
    ['Sicilian Defense: Najdorf Variation', 'course_sicilian_najdorf'],
    ['Italian Game: Giuoco Piano', 'course_italian'],
    ['Ruy Lopez: Closed', 'course_ruy_lopez'],
    ["Queen's Gambit Declined: Exchange", 'course_queens_gambit'],
    ['Caro-Kann Defense: Advance', 'course_caro_kann'],
    ['French Defense: Advance', 'course_french'],
    ["King's Indian Defense: Classical", 'course_kings_indian'],
    ['Slav Defense: Main Line', 'course_slav'],
    ['Semi-Slav Defense: Meran', 'course_slav'],
    ['London System', 'course_london'],
    ['English Opening: Symmetrical', 'course_english_catalan'],
    ['Catalan Opening: Open', 'course_english_catalan'],
    ['Vienna Game: Vienna Gambit', 'course_vienna'],
    ['Scotch Game: Mieses', 'course_scotch'],
    ['Nimzo-Indian Defense: Rubinstein', 'course_nimzo_indian'],
    ['Grünfeld Defense: Exchange', 'course_grunfeld'],
    ['Grunfeld Defense', 'course_grunfeld'],
  ];
  for (const [name, expectedId] of familyExpectations) {
    assert.equal(matchCourseIdByOpeningName(name), expectedId, `lookup mismatch for ${name}`);
  }

  assert.ok(getCuratedOpeningArrowCount() >= 66, `expected >= 66 curated arrows, got ${getCuratedOpeningArrowCount()}`);
  assert.ok(Object.keys(openingNotes).length >= 540, `expected >= 540 opening notes, got ${Object.keys(openingNotes).length}`);
});








test('style picker ranks all 405 profiles for each side and normalizes unknown ratings', async () => {
  const {rankCourses}=await import('../web/src/utils/stylePicker.ts');
  const {OPENING_COURSES:courses}=await import('../web/src/data/openingCourses/index.ts');
  for(let i=0;i<405;i++)for(const side of ['w','b']){
    const a=[i%3,Math.floor(i/3)%3,Math.floor(i/9)%3,Math.floor(i/27)%5,Math.floor(i/135)];
    const [best,alt]=rankCourses(courses,a,side);
    assert.ok(best.score<=100 && best.score>=alt.score && alt.score>=0);
    assert.notEqual(best.course.id,alt.course.id);
    for(const item of [best,alt]){
      assert.equal(item.course.side,side);
      if(a[3]===4)assert.ok(!item.reasons.includes(3));
    }
  }
  assert.equal(rankCourses(courses,[0,1,2,4,1],'b')[0].score,100);
});

test('course index stays current and accepts every chapter, transpositions and alternative moves',async()=>{
  const {courseDeviation:find}=await import('../web/src/utils/courseDeviation.ts');
  const {buildCourseIndex}=await import('../scripts/course-index.mjs');
  const {default:data}=await import('../web/src/data/courseIndex.json',{with:{type:'json'}});
  assert.deepEqual(buildCourseIndex(),data);
  const {OPENING_COURSES}=await import('../web/src/data/openingCourses/index.ts');
  for(const c of OPENING_COURSES)for(const ch of c.chapters){
    assert.equal(find(ch.steps.map(s=>s.san).join(' '),c.side),null);
  }
  const pgn='1. e4 e5 2.Nf3 {comment} Nc6 3.Bc4 (3.Bb5 a6) h6 4.d4';
  const item=find(pgn,'b');
  assert.equal(item.mine,true);
  assert.equal(item.number,3);
  assert.equal(item.mover,'b');
  assert.equal(item.played,'h6');
  assert.equal(item.target.before,5);
  assert.equal(find(pgn,'w').mine,false);
  assert.equal(find(pgn).mine,false);
  assert.equal(find('1.e4 e5 2.Bc4 Nc6 3.Nf3 h6').id,'course_italian');
  assert.equal(find('1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6'),null);
  assert.equal(find('1.e4 a5'),null);
  assert.equal(find('invalid'),null);
  assert.equal(find(pgn,null,'8/8/8/8/8/8/K7/7k w - - 0 1'),null);
});

test('28 sourced model games replay legally with 140 decision points on the course side',async()=>{
  const {Chess}=await import('chess.js');
  const {OPENING_COURSES}=await import('../web/src/data/openingCourses/index.ts');
  const seen=new Set();
  const explanations = { tr: new Set(), en: new Set() };
  for(const c of OPENING_COURSES){
    const {default:games}=await import('../web/src/data/models/'+c.id+'.json',{with:{type:'json'}});
    assert.equal(games.length,2);
    for(const g of games){
      assert.match(g.source,/^https:\/\/www\.pgnmentor\.com\/players\/\w+\.zip$/);
      assert.ok(g.white&&g.black&&g.date&&g.event&&g.eco);
      assert.equal(g.result,c.side==='w'?'1-0':'0-1');
      seen.add(g.moves);
      const board=new Chess();
      const moves=g.moves.split(' ').map(san=>board.move(san,{strict:true}));
      assert.equal(g.questions.length,5);
      assert.equal(new Set(g.questions.map(q=>q.before)).size,5);
      for(const q of g.questions){
        assert.equal(moves[q.before].color,c.side);
        for (const lang of ['tr', 'en']) {
          const note = q[lang].trim();
          assert.ok(note && !explanations[lang].has(note), c.id + ' ' + lang + ' ' + q.before);
          explanations[lang].add(note);
        }
      }
    }
  }
  assert.equal(seen.size,28);
});

test('atlas recognizes 12 diagrams and all 36 exercises are legal',async()=>{
  const {Chess}=await import('chess.js');
  const {classifyPawnStructure}=await import('../web/src/utils/chessbaseAnalysis.ts');
  const {default:atlas}=await import('../web/src/data/atlas.json',{with:{type:'json'}});
  assert.equal(new Set(atlas.map(a=>a.id)).size,12);
  for(const a of atlas){
    assert.equal(a.tasks.length,3);
    for(const t of a.tasks){
      assert.equal(classifyPawnStructure(t.fen).id,a.id);
      assert.equal(new Chess(t.fen).move(t.move).lan,t.move);
    }
  }
});

test('64 square colors, all 4096 knight pairs and 45 blind exercises',async()=>{
  const {Chess}=await import('chess.js');
  const {isLight,squares,squareName,knightDistances,knightStep}=await import('../web/src/utils/visualization.ts');
  const board=new Chess();
  const distances=squares.map(knightDistances);
  for(const a of squares){
    assert.equal(isLight(a),board.squareColor(squareName(a))==='light');
    for(const b of squares){
      const d=distances[a][b];
      assert.equal(d,distances[b][a]);
      assert.ok(d<=6);
      assert.equal(d===0,a===b);
      if(a!==b)assert.equal(d,1+Math.min(...squares.filter(n=>knightStep(a,n)).map(n=>distances[n][b])));
    }
  }
  const {default:levels}=await import('../web/src/data/blind.json',{with:{type:'json'}});
  assert.equal(levels.length,3);
  for(const drills of levels){
    assert.equal(drills.length,15);
    for(const d of drills){
      const b=new Chess(d.fen);
      const piece=b.get(d.origin);
      for(const san of d.moves)b.move(san,{strict:true});
      assert.ok(piece);
      assert.deepEqual(b.get(d.answer),piece);
    }
  }
});

test('guided library replays all bilingual lines and preserves the endgame goal', async () => {
  const { library, replay, explain } = await import('../web/src/utils/guidedLessons.ts');
  const { endgameRoots } = await import('../web/src/data/endgameRoots.ts');
  const { replayLine } = await import('../web/src/utils/openingStudy.ts');
  const en = library(true);
  const tr = library(false);
  assert.equal(new Set(en.map(l => l.id)).size, 299);
  assert.equal(en.filter(l => l.kind === 'endgame').length, 118);
  assert.equal(en.filter(l => l.id.startsWith('example:')).length, 12);
  for (const [i, lesson] of en.entries()) {
    assert.equal(lesson.id, tr[i].id);
    assert.ok(lesson.question && tr[i].question && lesson.rule && tr[i].rule);
    assert.notEqual(lesson.question, tr[i].question, lesson.id);
    if (lesson.preview) assert.ok(replayLine(lesson.preview).length);
    const lines = replay(lesson);
    assert.ok(lines.length);
    for (const [j, seq] of lines.entries()) {
      assert.deepEqual(lesson.lines[j].moves, tr[i].lines[j].moves);
      assert.ok(seq.length, lesson.id);
      if (lesson.id.startsWith('endgame:')) {
        assert.ok(endgameRoots[lesson.fen].hold.includes(seq[0].move.lan),lesson.id);
      }
      for (const {move,note} of seq) {
        assert.ok(note || explain(move,true));
        assert.notEqual(explain(move,true), explain(move,false));
      }
    }
  }
  const lucena = en.find(l => l.id === 'endgame:rook_lucena');
  assert.equal(replay(lucena)[0].at(-1).move.san,'Re4');
  for (const id of ['ladder','back-rank']) {
    const seq = replay(en.find(l => l.id === 'example:' + id))[0];
    assert.ok(seq.at(-1).move.san.endsWith('#'));
  }
});

test('guided technique accepts alternate tablebase branches through the next decision', async () => {
  const { techniqueLine, replay, library } = await import('../web/src/utils/guidedLessons.ts');
  const { drillAnswers } = await import('../web/src/utils/lessonSession.ts');
  const lesson=library(true).find(l=>l.id==='endgame:tech_0');
  const initial=techniqueLine('tech_0').slice(0,2);
  const alternatives=Object.entries(drillAnswers('tech_0',initial));
  assert.ok(alternatives.length > 1);
  for (const [move,reply] of alternatives) {
    const moves=techniqueLine('tech_0',[...initial,move,reply]);
    const seq=replay({...lesson,lines:[{moves,notes:[]}]})[0];
    assert.equal(seq[2].move.lan,move);
    assert.equal(seq[3].move.lan,reply);
    assert.equal(seq.length,5);
  }
});

test('guided FSRS revives dates, grades assistance and refuses early interval inflation',async t=>{
  useTestStorage(t);
  const {recordLesson,loadMemory,lessonKey,gradeLesson}=await import('../web/src/utils/lessonMemory.ts');
  const {Rating,isMistakeCardDue}=await import('../web/src/utils/mistakeFsrs.ts');
  const {BACKUP_ALLOWED_LS_KEYS}=await import('../web/src/utils/backup.ts');
  assert.ok(BACKUP_ALLOWED_LS_KEYS.includes(lessonKey));
  assert.equal(gradeLesson(true,true),Rating.Again);
  assert.equal(gradeLesson(false,true),Rating.Hard);
  assert.equal(gradeLesson(false,false),Rating.Good);
  const now=Date.parse('2026-01-01T09:00:00Z');
  const id='example:ladder';
  const first=recordLesson(id,Rating.Good,now);
  assert.deepEqual(loadMemory()[id],first);
  assert.equal(isMistakeCardDue(first,now),false);
  const early=recordLesson(id,Rating.Good,now+1000);
  assert.equal(+early.memory.due,+first.memory.due);
  assert.equal(isMistakeCardDue(early,+early.memory.due),true);
  assert.ok(recordLesson(id,Rating.Again,+early.memory.due).attempts===3);
  localStorage.setItem(lessonKey,JSON.stringify({[id]:{id,memory:{due:'invalid'}}}));
  assert.deepEqual(loadMemory(),{});
});

test('post-game lessons use existing mistake memory and ignore illegal engine tails',async()=>{
  const {gameLesson,replay}=await import('../web/src/utils/guidedLessons.ts');
  const {mistakeCardKey}=await import('../web/src/utils/mistakeFsrs.ts');
  const {Chess}=await import('chess.js');
  const m={color:'w',fenBefore:new Chess().fen(),ply:1,playedSan:'a3',bestMoveUci:'e2e4',
    pvSan:['e4','e5','Nf3','illegal'],textTr:'Merkezi tut.',textEn:'Take the centre.'};
  const lesson=gameLesson(m,true);
  assert.equal(lesson.id,mistakeCardKey(m));
  assert.equal(lesson.rule,m.textEn);
  assert.equal(gameLesson(m,false).rule,m.textTr);
  assert.deepEqual(replay(lesson)[0].map(s=>s.move.san),['e4','e5','Nf3']);
  assert.equal(gameLesson({...m,color:'b'},true),null);
  assert.equal(gameLesson({...m,bestMoveUci:'a3a4'},true),null);
});

test('all fourteen opening courses and endgame studies have annotated legal comparisons',async()=>{
  const { studies,studyLibrary }=await import('../web/src/utils/studyLibrary.ts');
  const { OPENING_COURSES }=await import('../web/src/data/openingCourses/index.ts');
  const tr=studyLibrary(false),en=studyLibrary(true);
  assert.deepEqual(new Set(studies.map(c=>c.group)),new Set(['endgame','strategy',...OPENING_COURSES.map(c=>c.id)]));
  assert.equal(new Set(tr.map(l=>l.id)).size,studies.length);
  for (const [i,c] of studies.entries()){
    assert.ok(c.lines.length>=2 && c.lines[0].verdict==='main',c.id);
    assert.match(c.id,/^[\w-]+$/);
    for(const pair of [c.title,c.question,c.principle,...c.lines.flatMap(l=>[l.label,...l.notes])]){
      assert.ok(pair[0]?.trim() && pair[1]?.trim() && (pair[0]!==pair[1] || c.lines.some(l=>l.label===pair)),c.id);
    }
    for(const [j,line] of tr[i].lines.entries()){
      const board=new Chess(tr[i].fen);
      assert.equal(line.notes.length,line.moves.length,c.id);
      assert.deepEqual(en[i].lines[j].moves,line.moves);
      for(const san of line.moves)assert.equal(board.move(san,{strict:true}).san,san,c.id);
      for(const key of Object.keys(line.marks??{}))assert.ok(line.moves[key],c.id);
    }
  }
});

test('a decision keeps its selected reply, rejects the trap, and reopens at the missed ply',async t=>{
  useTestStorage(t);
  const {studyLibrary,matchBranch,decisionLesson,restoreDecisions}=await import('../web/src/utils/studyLibrary.ts');
  const {replay}=await import('../web/src/utils/guidedLessons.ts');
  const {loadMemory,recordLesson,gradeLesson}=await import('../web/src/utils/lessonMemory.ts');
  const en=studyLibrary(true);
  const l=en.find(l=>l.id==='study:breakthrough_center');
  const lines=replay(l);
  assert.equal(matchBranch(l,lines,1,0,'b5b6'),1);
  assert.equal(matchBranch(l,lines,0,2,'a5a6'),-1);
  assert.equal(matchBranch(l,lines,0,2,'a5a6',true),2);
  const spot=decisionLesson(l,0,2,true);
  assert.equal(spot.fen,lines[0][2].move.before);
  assert.equal(spot.lines.length,1);
  assert.deepEqual(spot.lines[0].moves,['c6']);
  for(const id of [l.id,spot.id])recordLesson(id,gradeLesson(true,false));
  const keys=Object.keys(loadMemory());
  assert.ok(keys.includes(l.id));
  const restored=restoreDecisions(studyLibrary(false),[...keys,'spot:study_removed_1_2','spot:study_breakthrough_center_1_90'],false);
  assert.equal(restored.length,1);
  assert.equal(restored[0].fen,spot.fen);
  assert.notEqual(restored[0].title,spot.title);
});

test('focused practice restores every decision, with both colors, no trap answers and no duplicate positions per topic',async()=>{
  const {studyLibrary,practicePositions,restoreDecisions}=await import('../web/src/utils/studyLibrary.ts');
  const {replay}=await import('../web/src/utils/guidedLessons.ts');
  const catalog=studyLibrary(true);
  const all=[];
  for(const group of new Set(catalog.map(l=>l.group))){
    const drills=practicePositions(catalog,group,true);
    assert.ok(drills.length>=20,group);
    assert.equal(new Set(drills.map(l=>l.fen.split(' ',4).join(' '))).size,drills.length);
    for(const l of drills){
      const parent=catalog.find(p=>p.id===l.sourceId);
      const paths=replay(parent).flatMap((line,i)=>parent.lines[i].verdict==='mistake'?[]:line);
      for(const line of l.lines){
        assert.equal(line.moves.length,1);
        assert.ok(paths.some(({move})=>move.before===l.fen&&move.san===line.moves[0]),l.id);
      }
      if(l.setup){
        const b=new Chess();
        for(const san of l.setup.split(' '))b.move(san,{strict:true});
        assert.equal(b.fen(),l.fen,l.id);
      }
    }
    all.push(...drills);
  }
  assert.equal(all.length,new Set(all.map(l=>l.id)).size);
  assert.ok(all.length>=500);
  assert.deepEqual(restoreDecisions(studyLibrary(false),all.map(l=>l.id),false).map(l=>l.fen),all.map(l=>l.fen));
});

test('free exploration sees unprotected mate, explains a double attack and truncates broken variations',async()=>{
  const {exploreLine,exploreNote}=await import('../web/src/utils/lessonExplore.ts');
  const f=new Chess().fen();
  const line=exploreLine(f,['f2f3','e7e5','g2g4','d8h4','e2e4']);
  assert.equal(line.length,4);
  assert.match(exploreNote(line[2],false),/Qh4#/);
  assert.match(exploreNote(line[3],true),/Checkmate/);
  const b=new Chess();
  for(const san of 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5'.split(' '))b.move(san);
  const fork=b.move('Nxf7');
  for(const lang of [true,false]){
    const note=exploreNote(fork,lang);
    assert.ok(note.includes('d8')&&note.includes('h8'));
  }
});

test('puzzle FSRS retains clean reviews, imports older replays and survives backup', async () => {
  const { schedulePuzzle, duePuzzles, readPuzzleQueue, updatePuzzleQueue, validPuzzleQueue } =
    await import('../web/src/utils/puzzleReview.ts');
  const now = Date.UTC(2026, 5, 1);
  const p = reviewPuzzle('position');
  const legacy = updatePuzzleQueue([],reviewPuzzle('old'),false);
  assert.deepEqual(duePuzzles(legacy,now),legacy);
  assert.equal(schedulePuzzle(legacy,p,true,now),legacy);
  const queue = schedulePuzzle(legacy,p,false,now);
  const first = queue[1].fsrs;
  assert.ok(first.due > now);
  assert.deepEqual(duePuzzles(queue,first.due-1),legacy);
  assert.deepEqual(duePuzzles(queue,first.due),queue);
  assert.deepEqual(schedulePuzzle(queue,p,true,now+1)[1].fsrs,first);
  const later=schedulePuzzle(queue,p,true,first.due);
  assert.ok(later[1].fsrs.due>first.due);
  assert.equal(later[1].fsrs.reps,2);
  assert.equal(later[1].missCount,1);
  assert.ok(validPuzzleQueue(later));
  const key='cc_retry_v1.current.puzzles';
  const result=sanitizeBackupPayload({format:BACKUP_FORMAT,schemaVersion:BACKUP_SCHEMA_VERSION,
    localStorage:{[key]:JSON.stringify(later)},games:[],repertoire:[]});
  assert.equal(result.ok,true);
  const merged=mergeBackupLocalStorage({},result.data.localStorage,'merge');
  assert.deepEqual(readPuzzleQueue(merged[key]),later);
  for(const patch of [{due:NaN},{state:99},{stability:-1},{extra:0},{last_review:0,due:-5}]) {
    assert.equal(validPuzzleQueue([{...queue[1],fsrs:{...first,...patch}}]),false);
  }
  assert.deepEqual(updatePuzzleQueue(later,p,true),legacy);
});

test('every opening and the ending lab have at least 18 distinct decision boards',async()=>{
  const {studyLibrary}=await import('../web/src/utils/studyLibrary.ts');
  const cards=studyLibrary(false);
  const positions=new Set();
  for(const c of cards){
    const key=c.fen.split(' ',4).join(' ');
    assert.ok(!positions.has(key),c.id);
    positions.add(key);
    if(c.setup){
      const b=new Chess();
      for(const m of c.setup.split(' ')) assert.equal(b.move(m,{strict:true}).san,m,c.id);
      assert.equal(c.fen,b.fen(),c.id);
    }
  }
  const grouped=Object.groupBy(cards,c=>c.group);
  assert.equal(Object.keys(grouped).length,16);
  for(const [name,lessons] of Object.entries(grouped))assert.ok(lessons.length>=(name==='strategy'?10:18),name);
  const {replay}=await import('../web/src/utils/guidedLessons.ts');
  const end=(id,i=0)=>new Chess(replay(cards.find(c=>c.id==='study:'+id))[i].at(-1).move.after);
  assert.ok(end('tempo_draw').isStalemate());
  assert.ok(end('rim_draw',1).isStalemate());
  assert.ok(end('tempo_win',1).isInsufficientMaterial());
  assert.equal(end('lucena_last').get('e8').type,'q');
});

test('500 local puzzle slots protect due and repeatedly missed cards and keep the incoming mistake', async () => {
  const { PUZZLE_REVIEW_LIMIT, schedulePuzzle, readPuzzleQueue, validPuzzleQueue, updatePuzzleQueue } =
    await import('../web/src/utils/puzzleReview.ts');
  const { State } = await import('../web/src/utils/mistakeFsrs.ts');
  const now = Date.UTC(2026, 5, 5);
  assert.equal(PUZZLE_REVIEW_LIMIT, 500);
  const [template] = schedulePuzzle([], reviewPuzzle('seed'), false, now);
  const learned = (id, days, misses = 1) => ({
    ...template, id, missCount: misses, fsrs: {
      ...template.fsrs, state: State.Review, due: now + days * 86400000, scheduled_days: days,
    },
  });
  const cards = [
    learned('due', 0), learned('many-misses', 90, 4),
    learned('later', 21), learned('sooner', 2),
    ...Array.from({length: 496}, (_, i) => ({ ...template, id: 'learning-' + i })),
  ];
  const next = schedulePuzzle(cards, reviewPuzzle('new'), false, now);
  assert.equal(cards.length, 500);
  assert.equal(cards[2].id, 'later');
  assert.equal(next.length, 500);
  assert.equal(next.some(q => q.id === 'later'), false);
  assert.equal(next.at(-1).id, 'new');
  assert.deepEqual(next.slice(0, 3).map(q => q.id), ['due', 'many-misses', 'sooner']);
  const repeated = schedulePuzzle(next, reviewPuzzle('new'), false, now + 1000);
  assert.equal(repeated.at(-1).missCount, 2);
  assert.deepEqual(repeated.slice(0, -1), next.slice(0, -1));
  assert.equal(schedulePuzzle(next, reviewPuzzle('unseen'), true, now), next);
  assert.equal(updatePuzzleQueue(next, {...reviewPuzzle('bad'), solution: ['a1a8']}, false), next);
  assert.equal(validPuzzleQueue([...next, template]), false);
  assert.deepEqual(readPuzzleQueue(JSON.stringify(next)), next);
  const key = 'cc_retry_v1.current.puzzles';
  const result = sanitizeBackupPayload({ format: BACKUP_FORMAT, schemaVersion: BACKUP_SCHEMA_VERSION,
    localStorage: { [key]: JSON.stringify(next) }, games: [], repertoire: [] });
  assert.equal(result.ok, true);
});

test('puzzle backup merges protect local items and select the most important incoming cards when full', async () => {
  const { updatePuzzleQueue, mergePuzzleQueues, schedulePuzzle } = await import('../web/src/utils/puzzleReview.ts');
  const { State } = await import('../web/src/utils/mistakeFsrs.ts');
  const now = Date.UTC(2026, 5, 5);
  const [legacy] = updatePuzzleQueue([], reviewPuzzle('legacy'), false, now);
  const current = Array.from({length: 498}, (_, i) => ({...legacy, id: 'prior-' + i}));
  const [future] = schedulePuzzle([], reviewPuzzle('future'), false, now);
  future.fsrs.state = State.Review;
  const merged = mergePuzzleQueues(current, [
    { ...current[0], missCount: 4 }, future, legacy, {...legacy, id: 'hard', missCount: 3},
  ], now);
  assert.deepEqual(merged.slice(0, 498), current);
  assert.deepEqual(merged.slice(-2).map(c => c.id), ['hard', 'legacy']);
  assert.deepEqual(mergePuzzleQueues(merged, [future], now), merged);
  const full = updatePuzzleQueue(merged, reviewPuzzle('extra'), false, now);
  assert.equal(full[0].id, 'prior-1');
  assert.deepEqual(full.slice(-3).map(c => c.id), ['hard', 'legacy', 'extra']);
});

test('reply practice presents real alternatives from the same board and restores the played line', async () => {
  const { studyLibrary, practicePositions, restoreDecisions } =
    await import('../web/src/utils/studyLibrary.ts');
  const catalog = studyLibrary(true);
  const tr = studyLibrary(false);
  for (const group of new Set(catalog.map(l => l.group))) {
    const cards = practicePositions(catalog, group, true, true);
    assert.ok(cards.length >= 2, group);
    assert.equal(new Set(cards.map(l => l.fen.split(' ', 4).join(' '))).size, cards.length);
    if (group === 'course_ruy_lopez') {
      const castling = cards.filter(l => l.sourceId === 'study:ruy_castle');
      assert.deepEqual(castling.map(l => l.origin.last.san), ['Be7','Nxe4','b5']);
    }
    const restored = restoreDecisions(tr, cards.map(c => c.id), false);
    assert.equal(restored.length, cards.length);
    for (const [i, card] of cards.entries()) {
      const { last, branch, ply } = card.origin;
      assert.ok(last);
      assert.equal(last.after, card.fen);
      assert.equal(new Chess(last.before).move(last.san, { strict: true }).after, card.fen);
      assert.ok(cards.some(x =>
        x.origin.last.before.split(' ',4).join(' ') === last.before.split(' ',4).join(' ') &&
        x.origin.last.lan !== last.lan), card.id);
      const path = catalog.find(l => l.id === card.sourceId).lines[branch];
      assert.notEqual(path.verdict, 'mistake');
      assert.equal(path.moves[ply-1], last.san);
      assert.equal(restored[i].origin.branch, branch);
      assert.equal(restored[i].origin.ply, ply);
      assert.equal(restored[i].origin.last.lan, last.lan);
      assert.equal(restored[i].fen, card.fen);
      assert.notEqual(restored[i].origin.note, card.origin.note);
    }
  }
  const pair = practicePositions(catalog, 'endgame', true, true)
    .filter(l => l.sourceId === 'study:breakthrough_center');
  assert.deepEqual(pair.map(l => [l.origin.last.san, l.lines[0].moves[0]]), [['axb6','c6'], ['cxb6','a6']]);
});

test('mixed replies put due cards before new and early practice without changing saved data', async () => {
  const { mixReplies } = await import('../web/src/utils/lessonMemory.ts');
  const now = Date.UTC(2026, 6, 1);
  const cards = {
    later: { memory: {due: new Date(now+1)} },
    paused: { suspended: true },
    due: { memory: {due: new Date(now)} },
  };
  const ids = ['new','later','paused','new','other','due'];
  const snapshot = JSON.stringify(cards);
  assert.deepEqual(mixReplies(ids, cards, now, () => 0), ['due','other','new','later']);
  assert.deepEqual(mixReplies(ids, cards, now, () => 0.9), ['due','new','other','later']);
  assert.equal(JSON.stringify(cards), snapshot);
});

test('two missed storm puzzles survive insertion together in a full review queue', async () => {
  const { updatePuzzleQueue, schedulePuzzleBatch } = await import('../web/src/utils/puzzleReview.ts');
  const [sample] = updatePuzzleQueue([], reviewPuzzle('seed'), false);
  const full = Array.from({ length: 500 }, (_, i) => ({ ...sample, id: 'old-' + i, missCount: 5 }));
  const saved = schedulePuzzleBatch(full, [reviewPuzzle('a'), reviewPuzzle('b')]);
  assert.equal(saved.length, 500);
  assert.equal(new Set(saved.map(q => q.id)).size, 500);
  for (const id of ['a', 'b']) assert.equal(saved.find(q => q.id === id)?.fsrs.reps, 1);
  assert.equal(schedulePuzzleBatch(full, []), full);
});

test('each strategy decision starts in a sourced game and changes plan after the reply', async () => {
  const { strategyLab } = await import('../web/src/data/strategyLab.ts');
  const { OPENING_COURSES } = await import('../web/src/data/openingCourses/index.ts');
  const sources = new Map();
  for (const c of OPENING_COURSES) {
    const { default: games } = await import('../web/src/data/models/' + c.id + '.json', { with: { type: 'json' } });
    for (const g of games) {
      const name = g.white.split(',')[0] + '–' + g.black.split(',')[0] + ' ' + g.date.slice(0, 4);
      const b = new Chess();
      for (const [i, move] of g.moves.split(' ').entries()) {
        if (g.questions.some(q => q.before === i)) sources.set(b.fen(), { name, move });
        b.move(move, {strict:true});
      }
    }
  }
  for (const lesson of strategyLab) {
    assert.ok(sources.has(lesson.fen), lesson.id);
    const { name, move } = sources.get(lesson.fen);
    assert.ok(lesson.title.every(t => t.includes(name)), lesson.id);
    assert.equal(lesson.lines[0].moves.split(' ')[0], move);
    const [a,b] = lesson.lines.map(line => line.moves.split(' '));
    assert.equal(a[0], b[0]);
    assert.notEqual(a[1], b[1]);
    assert.notEqual(a[2], b[2]);
  }
});

test('6.0 compares plans from the same board, in the player’s perspective', async () => {
  const { playerScore, compareMoves, continuation, stepNote } = await import('../web/src/utils/mistakeAnalysis.ts');
  const a = { cp: 240 }, b = { cp: -40 };
  assert.equal(playerScore(a, 'b', true), '-2.40');
  assert.equal(playerScore(b, 'b', false), '+0,40');
  assert.equal(playerScore({mate:-3}, 'b', true), 'Mate in 3');
  assert.equal(playerScore({mated:'b'}, 'w', false), 'Mat');
  assert.match(compareMoves(a, b, 'w', true), /prefers your move/);
  assert.match(compareMoves(a, b, 'b', true), /prefers the other/);
  assert.match(compareMoves(a, {cp:256}, 'b', false), /oynanabilir/);
  const attempt = new Chess().move('e4');
  const example = [{move:attempt}, {move:new Chess(attempt.after).move('c5'),note:'Sicilian'}];
  const score = {pvUci:['e7e5','g1f3','g1f3']};
  assert.equal(continuation(attempt,example,score)[1].note,'Sicilian');
  assert.deepEqual(continuation(attempt,undefined,score).map(s=>s.move.san), ['e4','e5','Nf3']);
  const stale = new Chess('5B2/5K1k/8/8/8/5N2/8/8 w - - 0 1').move('Bg7');
  assert.equal(continuation(stale).length,1);
  assert.match(stepNote({move:stale},true),/Stalemate/);
  assert.match(stepNote({move:stale},false),/Pat/);
});

test('6.0 endgame examples show a concrete consequence and allow a retry', async () => {
  const {studyLibrary,matchBranch}=await import('../web/src/utils/studyLibrary.ts');
  const {replay}=await import('../web/src/utils/guidedLessons.ts');
  const {continuation}=await import('../web/src/utils/mistakeAnalysis.ts');
  for (const en of [true,false]) {
    const lessons=studyLibrary(en);
    const card=id=>lessons.find(c=>c.id==='study:'+id);
    const fork=card('knight_fork_escape');
    const paths=replay(fork);
    assert.equal(matchBranch(fork,paths,0,0,'e7e8q',true),1);
    assert.equal(continuation(paths[1][0].move)[1].move.san,'Qg5#');
    assert.ok(new Chess(paths[0].at(-1).move.after).isInsufficientMaterial());
    const [mate,pat]=replay(card('minor_mate_gate'));
    assert.ok(new Chess(mate.at(-1).move.after).isCheckmate());
    assert.ok(new Chess(pat.at(-1).move.after).isStalemate());
    assert.ok(replay(card('passing_capture'))[1][1].move.isEnPassant());
    assert.equal(replay(card('vancura_side'))[0][0].move.color,'b');
  }
});
