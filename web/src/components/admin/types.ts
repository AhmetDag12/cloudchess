import type {
  ModerationReport,
  PlayerTitle,
  SiteBannerTone,
  UserProfile,
} from '../../../../shared/protocol';
import { PLAYER_TITLES } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';

export type AdminUserItem = UserProfile & { online: boolean; activeRoomCode?: string };
export type AdminTab =
  | 'system'
  | 'overview'
  | 'users'
  | 'rooms'
  | 'reports'
  | 'fairplay'
  | 'site'
  | 'audit';

export const TITLE_OPTIONS: Array<PlayerTitle | ''> = ['', ...PLAYER_TITLES];

export const TONE_LABELS: Record<SiteBannerTone, string> = {
  get info() {
    return uiText('Bilgi', 'Info');
  },
  get warning() {
    return uiText('Uyarı', 'Warning');
  },
  get success() {
    return uiText('Olumlu', 'Positive');
  },
  get danger() {
    return uiText('Kritik', 'Critical');
  },
};

export const REPORT_CATEGORY_LABELS: Record<ModerationReport['category'], string> = {
  get cheating() {
    return uiText('Hile / Motor Şüphesi', 'Suspected cheating');
  },
  get abuse() {
    return uiText('Hakaret / Taciz', 'Abuse or harassment');
  },
  get stalling() {
    return uiText('Süre Sabotajı', 'Stalling');
  },
  get other() {
    return uiText('Diğer', 'Other');
  },
};
