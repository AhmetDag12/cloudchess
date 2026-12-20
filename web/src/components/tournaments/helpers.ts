import type { TimeControl, TournamentSummary } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';

export const TOURNAMENT_TIME_PRESETS: Array<{ key: string; label: string; tc: TimeControl }> = [
  { key: '1+0', label: '1 + 0 Bullet', tc: { initialMs: 60_000, incrementMs: 0 } },
  { key: '3+0', label: '3 + 0 Blitz', tc: { initialMs: 180_000, incrementMs: 0 } },
  { key: '3+2', label: '3 + 2 Blitz', tc: { initialMs: 180_000, incrementMs: 2_000 } },
  { key: '5+0', label: '5 + 0 Blitz', tc: { initialMs: 300_000, incrementMs: 0 } },
  { key: '5+3', label: '5 + 3 Blitz', tc: { initialMs: 300_000, incrementMs: 3_000 } },
  { key: '10+0', label: '10 + 0 Rapid', tc: { initialMs: 600_000, incrementMs: 0 } },
  { key: '10+5', label: '10 + 5 Rapid', tc: { initialMs: 600_000, incrementMs: 5_000 } },
];

export function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const h = Math.floor(diff / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function statusMeta(status: TournamentSummary['status']): { label: string; cls: string } {
  if (status === 'running') {
    return { label: uiText('Canlı', 'Live'), cls: 'bg-ana/15 border-ana/40 text-ana' };
  }
  if (status === 'upcoming') {
    return { label: uiText('Başlıyor', 'Starting'), cls: 'bg-safran/15 border-safran/40 text-safran' };
  }
  if (status === 'cancelled') {
    return { label: uiText('İptal Edildi', 'Canceled'), cls: 'bg-tehlike/15 border-tehlike/40 text-tehlike' };
  }
  return { label: uiText('Tamamlandı', 'Complete'), cls: 'bg-yuzey-2 border-cizgi text-metin-soluk' };
}
