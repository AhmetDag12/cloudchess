import { uiText } from '../i18n/language.ts';
import type { MoveClass } from '../engine/analyzer';

export interface MoveClassMeta {
  label: string;
  shortLabel: string;
  badgeImg: string;
  bg: string;
  bgDark: string;
  ring: string;
  textClass: string;
  pillClass: string;
}

export const MOVE_CLASS_META: Record<MoveClass, MoveClassMeta> = {
  Brilliant: {
    get label() { return uiText("Parlak Hamle", "Brilliant move"); },
    get shortLabel() { return uiText("Parlak", "Brilliant"); },
    badgeImg: '/art/badges/badge_brilliant.webp',
    bg: '#14b8a6',
    bgDark: '#0d9488',
    ring: '#5eead4',
    textClass: 'text-[color:var(--mv-teal)]',
    pillClass: 'bg-teal-500/15 text-metin border-teal-500/45',
  },
  Great: {
    get label() { return uiText("Harika Hamle", "Great move"); },
    get shortLabel() { return uiText("Harika", "Great"); },
    badgeImg: '/art/badges/badge_great.webp',
    bg: '#3b82f6',
    bgDark: '#2563eb',
    ring: '#93c5fd',
    textClass: 'text-[color:var(--mv-sky)]',
    pillClass: 'bg-sky-500/15 text-metin border-sky-500/45',
  },
  Best: {
    get label() { return uiText("En İyi Hamle", "Best move"); },
    get shortLabel() { return uiText("En İyi", "Best"); },
    badgeImg: '/art/badges/badge_best.webp',
    bg: '#2ea06b',
    bgDark: '#1f7a4f',
    ring: '#6ee7b7',
    textClass: 'text-ana',
    pillClass: 'bg-ana/15 text-ana border-ana/45',
  },
  Book: {
    get label() { return uiText("Kitap / Teori", "Book move"); },
    get shortLabel() { return uiText("Teori", "Book"); },
    badgeImg: '/art/badges/badge_book.webp',
    bg: '#7c3518',
    bgDark: '#56210c',
    ring: '#e6b88a',
    textClass: 'text-[color:var(--mv-amber)]',
    pillClass: 'bg-safran/20 text-metin border-safran/50',
  },
  Good: {
    get label() { return uiText("İyi Hamle", "Good move"); },
    get shortLabel() { return uiText("İyi", "Good"); },
    badgeImg: '/art/badges/badge_good.webp',
    bg: '#2b6446',
    bgDark: '#1c4630',
    ring: '#8fd4ad',
    textClass: 'text-metin-soluk',
    pillClass: 'bg-yuzey-2 text-metin border-cizgi',
  },
  Miss: {
    get label() { return uiText("Kaçan Fırsat", "Missed opportunity"); },
    get shortLabel() { return uiText("Kaçan", "Miss"); },
    badgeImg: '/art/badges/badge_miss.webp',
    bg: '#c8421a',
    bgDark: '#962c0d',
    ring: '#f7a685',
    textClass: 'text-[color:var(--mv-orange)]',
    pillClass: 'bg-orange-500/15 text-metin border-orange-500/45',
  },
  Inaccuracy: {
    get label() { return uiText("Kusurlu Hamle", "Inaccuracy"); },
    get shortLabel() { return uiText("Hatalı", "Inaccurate"); },
    badgeImg: '/art/badges/badge_inaccuracy.webp',
    bg: '#be7d18',
    bgDark: '#8a570b',
    ring: '#f5d284',
    textClass: 'text-[color:var(--mv-amber)]',
    pillClass: 'bg-safran/20 text-metin border-safran/50',
  },
  Mistake: {
    get label() { return uiText("Hata", "Mistake"); },
    get shortLabel() { return uiText("Hata", "Mistake"); },
    badgeImg: '/art/badges/badge_mistake.webp',
    bg: '#c24d18',
    bgDark: '#8f330b',
    ring: '#f5b085',
    textClass: 'text-[color:var(--mv-orange)]',
    pillClass: 'bg-orange-500/15 text-metin border-orange-500/45',
  },
  Blunder: {
    get label() { return uiText("Büyük Hata", "Blunder"); },
    get shortLabel() { return uiText("Büyük Hata", "Blunder"); },
    badgeImg: '/art/badges/badge_blunder.webp',
    bg: '#a11b20',
    bgDark: '#700f14',
    ring: '#f2999d',
    textClass: 'text-tehlike',
    pillClass: 'bg-tehlike/15 text-tehlike border-tehlike/45',
  },
};

function glyphPathsMarkup(classification: MoveClass, color = '#fcf7ea'): string {
  switch (classification) {
    case 'Brilliant':
      return `
        <path d="M13.6 12.0 L17.2 12.0 L16.4 23.0 L14.4 23.0 Z" fill="${color}" />
        <circle cx="15.4" cy="26.9" r="1.9" fill="${color}" />
        <path d="M22.8 12.0 L26.4 12.0 L25.6 23.0 L23.6 23.0 Z" fill="${color}" />
        <circle cx="24.6" cy="26.9" r="1.9" fill="${color}" />
        <path d="M10.2 8.2 L10.9 10.0 L12.7 10.7 L10.9 11.4 L10.2 13.2 L9.5 11.4 L7.7 10.7 L9.5 10.0 Z" fill="${color === '#fcf7ea' ? '#dffaf4' : color}" />
      `;
    case 'Great':
      return `
        <path d="M17.9 10.6 L22.1 10.6 L21.1 23.6 L18.9 23.6 Z" fill="${color}" />
        <circle cx="20" cy="27.9" r="2.2" fill="${color}" />
      `;
    case 'Best':
      return `
        <polygon points="20,9.4 23.0,15.6 29.8,16.5 24.8,21.2 26.1,28.0 20,24.7 13.9,28.0 15.2,21.2 10.2,16.5 17.0,15.6" fill="${color}" />
      `;
    case 'Book':
      return `
        <path d="M10.4 13.0 Q15.0 11.2 19.5 13.7 L19.5 27.0 Q15.0 24.9 10.4 26.3 Z" fill="${color}" />
        <path d="M29.6 13.0 Q25.0 11.2 20.5 13.7 L20.5 27.0 Q25.0 24.9 29.6 26.3 Z" fill="${color}" />
        ${
          color === '#fcf7ea'
            ? '<path d="M12.6 16.6 Q15.4 15.7 17.6 16.8 M12.6 20.1 Q15.4 19.2 17.6 20.3 M22.4 16.8 Q24.6 15.7 27.4 16.6 M22.4 20.3 Q24.6 19.2 27.4 20.1" stroke="#6b2b12" stroke-width="1.3" stroke-linecap="round" fill="none" />'
            : ''
        }
      `;
    case 'Good':
      return `
        <path d="M12.6 20.5 L17.7 25.6 L27.6 14.8" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
      `;
    case 'Miss':
      return `
        <path d="M13.5 13.5 L26.5 26.5 M26.5 13.5 L13.5 26.5" stroke="${color}" stroke-width="3.7" stroke-linecap="round" />
      `;
    case 'Inaccuracy':
      return `
        <path d="M10.8 15.8 C10.8 12.9 13.0 11.3 15.7 11.3 C18.2 11.3 20.1 12.8 20.1 15.1 C20.1 17.4 17.5 18.2 16.9 20.1 L16.7 22.1 L14.4 22.1 L14.5 19.9 C14.8 17.7 17.4 16.8 17.4 15.1 C17.4 14.1 16.6 13.4 15.6 13.4 C14.4 13.4 13.6 14.3 13.4 15.8 Z" fill="${color}" />
        <circle cx="15.5" cy="26.4" r="1.8" fill="${color}" />
        <path d="M23.5 12.0 L27.1 12.0 L26.2 22.5 L24.4 22.5 Z" fill="${color}" />
        <circle cx="25.3" cy="26.4" r="1.8" fill="${color}" />
      `;
    case 'Mistake':
      return `
        <path d="M14.7 15.9 C14.7 12.6 17.1 10.8 20.2 10.8 C23.2 10.8 25.5 12.5 25.5 15.3 C25.5 18.0 22.3 19.1 21.6 21.3 L21.4 23.2 L18.5 23.2 L18.6 21.0 C19.0 18.3 22.3 17.3 22.3 15.3 C22.3 14.0 21.3 13.2 20.1 13.2 C18.7 13.2 17.7 14.3 17.5 15.9 Z" fill="${color}" />
        <circle cx="20" cy="27.6" r="2.1" fill="${color}" />
      `;
    case 'Blunder':
      return `
        <path d="M10.7 16.0 C10.7 13.1 12.7 11.5 15.1 11.5 C17.5 11.5 19.2 13.0 19.2 15.2 C19.2 17.4 16.8 18.3 16.2 20.2 L16.0 22.0 L13.8 22.0 L13.9 20.0 C14.2 17.8 16.6 16.9 16.6 15.2 C16.6 14.2 15.9 13.6 15.0 13.6 C13.9 13.6 13.2 14.4 13.0 16.0 Z" fill="${color}" />
        <circle cx="14.9" cy="26.5" r="1.75" fill="${color}" />
        <path d="M20.8 16.0 C20.8 13.1 22.8 11.5 25.2 11.5 C27.6 11.5 29.3 13.0 29.3 15.2 C29.3 17.4 26.9 18.3 26.3 20.2 L26.1 22.0 L23.9 22.0 L24.0 20.0 C24.3 17.8 26.7 16.9 26.7 15.2 C26.7 14.2 26.0 13.6 25.1 13.6 C24.0 13.6 23.3 14.4 23.1 16.0 Z" fill="${color}" />
        <circle cx="25.0" cy="26.5" r="1.75" fill="${color}" />
      `;
  }
}

export function getMoveGlyphMarkup(classification: MoveClass): string {
  const m = MOVE_CLASS_META[classification];
  return `
    <circle cx="20" cy="20" r="18.6" fill="#705118" stroke="#1a150b" stroke-width="1.4" />
    <circle cx="20" cy="20" r="17.2" fill="#d5ae57" />
    <path d="M6.8 14.2 A15.2 15.2 0 0 1 28.8 7.6" fill="none" stroke="#f8e5a7" stroke-opacity="0.72" stroke-width="1.5" stroke-linecap="round" />
    <circle cx="20" cy="20" r="14.7" fill="${m.bgDark}" stroke="#593e0e" stroke-width="1.1" />
    <circle cx="20" cy="19.5" r="13.7" fill="${m.bg}" />
    <path d="M10.2 14.6 A11.6 11.6 0 0 1 29.8 14.6" fill="none" stroke="${m.ring}" stroke-opacity="0.38" stroke-width="1.2" stroke-linecap="round" />
    <g transform="translate(0, 0.9)" opacity="0.38">${glyphPathsMarkup(classification, '#120d06')}</g>
    ${glyphPathsMarkup(classification)}
  `;
}

/**
 * Chessground `customSvg` için kare içi [0..100, 0..100] koordinatlarında sağ-üst rozet SVG'si.
 */
export function buildBoardBadgeSvg(classification: MoveClass): string {
  return `<g transform="translate(61, 3) scale(0.9)"><circle cx="20.6" cy="21.6" r="18.8" fill="#000000" fill-opacity="0.42" />${getMoveGlyphMarkup(
    classification
  )}</g>`;
}

interface MoveBadgeProps {
  classification: MoveClass;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

const SIZE_PX: Record<NonNullable<MoveBadgeProps['size']>, number> = {
  xs: 20,
  sm: 22,
  md: 28,
};

export function MoveBadge({
  classification,
  size = 'xs',
  showLabel = false,
  className = '',
}: MoveBadgeProps) {
  const meta = MOVE_CLASS_META[classification];
  const px = SIZE_PX[size];

  if (showLabel) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-md border text-[10px] font-semibold ${meta.pillClass} ${className}`}
        title={meta.label}
      >
        <img
          src={meta.badgeImg}
          alt=""
          aria-hidden="true"
          width={px}
          height={px}
          className="rounded-full object-cover object-center shrink-0 shadow-xs"
          loading="lazy"
          decoding="async"
        />
        <span>{meta.label}</span>
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center shrink-0 ${className}`} title={meta.label}>
      <img
        src={meta.badgeImg}
        alt={meta.label}
        width={px}
        height={px}
        className="rounded-full object-cover object-center shrink-0 shadow-xs"
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
