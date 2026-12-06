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
