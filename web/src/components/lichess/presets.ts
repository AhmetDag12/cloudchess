import { PLAYER_TITLES, type PlayerTitle } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import type { LichessChallengeInfo } from '../../lichess/boardApi';

const KNOWN_TITLES = new Set<string>(PLAYER_TITLES);

export function toKnownTitle(title?: string): PlayerTitle | undefined {
  return title && KNOWN_TITLES.has(title) ? (title as PlayerTitle) : undefined;
}

export const POOL_PRESETS: Array<{
  key: string;
  label: string;
  labelEn: string;
  speed: 'Rapid' | 'Klasik' | 'Günlük';
  speedEn: 'Rapid' | 'Classical' | 'Daily';
  time?: number;
  increment?: number;
  days?: 1 | 2 | 3;
}> = [
  { key: '10+0', label: '10 + 0', labelEn: '10 + 0', speed: 'Rapid', speedEn: 'Rapid', time: 10, increment: 0 },
  { key: '10+5', label: '10 + 5', labelEn: '10 + 5', speed: 'Rapid', speedEn: 'Rapid', time: 10, increment: 5 },
  { key: '15+10', label: '15 + 10', labelEn: '15 + 10', speed: 'Rapid', speedEn: 'Rapid', time: 15, increment: 10 },
  { key: '30+0', label: '30 + 0', labelEn: '30 + 0', speed: 'Klasik', speedEn: 'Classical', time: 30, increment: 0 },
  { key: '30+20', label: '30 + 20', labelEn: '30 + 20', speed: 'Klasik', speedEn: 'Classical', time: 30, increment: 20 },
  { key: '1d', label: '1 Gün', labelEn: '1 Day', speed: 'Günlük', speedEn: 'Daily', days: 1 },
  { key: '2d', label: '2 Gün', labelEn: '2 Days', speed: 'Günlük', speedEn: 'Daily', days: 2 },
  { key: '3d', label: '3 Gün', labelEn: '3 Days', speed: 'Günlük', speedEn: 'Daily', days: 3 },
];

export const CHALLENGE_PRESETS: Array<{
  key: string;
  label: string;
  labelEn: string;
  clockLimitSec?: number;
  clockIncrementSec?: number;
  days?: number;
}> = [
  { key: '3+2', label: '3 + 2', labelEn: '3 + 2', clockLimitSec: 180, clockIncrementSec: 2 },
  { key: '5+0', label: '5 + 0', labelEn: '5 + 0', clockLimitSec: 300, clockIncrementSec: 0 },
  { key: '5+3', label: '5 + 3', labelEn: '5 + 3', clockLimitSec: 300, clockIncrementSec: 3 },
  { key: '10+0', label: '10 + 0', labelEn: '10 + 0', clockLimitSec: 600, clockIncrementSec: 0 },
  { key: '15+10', label: '15 + 10', labelEn: '15 + 10', clockLimitSec: 900, clockIncrementSec: 10 },
  { key: '1d', get label() { return uiText('1 Gün', '1 day'); }, labelEn: '1 Day', days: 1 },
];

export const AI_PRESETS: Array<{
  key: string;
  label: string;
  clockLimitSec?: number;
  clockIncrementSec?: number;
}> = [
  { key: '3+2', label: '3 + 2', clockLimitSec: 180, clockIncrementSec: 2 },
  { key: '5+0', label: '5 + 0', clockLimitSec: 300, clockIncrementSec: 0 },
  { key: '10+0', label: '10 + 0', clockLimitSec: 600, clockIncrementSec: 0 },
  { key: '15+10', label: '15 + 10', clockLimitSec: 900, clockIncrementSec: 10 },
  { key: 'unlimited', label: '∞', clockLimitSec: undefined, clockIncrementSec: undefined },
];

export function formatChallengeTime(tc: LichessChallengeInfo['timeControl'], unlimitedLabel: string): string {
  if (tc.type === 'correspondence' && tc.daysPerTurn) return `${tc.daysPerTurn}${uiText('g', 'd')}`;
  if (tc.type === 'clock' && typeof tc.limit === 'number') {
    const mins = Math.round(tc.limit / 60);
    return `${mins}+${tc.increment ?? 0}`;
  }
  return unlimitedLabel;
}
