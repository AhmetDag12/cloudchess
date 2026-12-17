import { isEnglish } from '../i18n/language.ts';
export function formatTimeControl(initialMs: number, incrementMs: number, daysPerMove?: number): string {
  if (typeof daysPerMove === 'number' && daysPerMove > 0) {
    return (isEnglish() ? `${daysPerMove} ${daysPerMove === 1 ? "day" : "days"}/move` : `${daysPerMove} gün/hamle`);
  }
  const min = Math.round(initialMs / 60_000);
  const inc = Math.round(incrementMs / 1000);
  return `${min} + ${inc}`;
}
