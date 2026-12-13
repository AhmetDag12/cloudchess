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
    label: 'Parlak Hamle',
    shortLabel: 'Parlak',
    badgeImg: '/art/badges/badge_brilliant.webp',
    bg: '#14b8a6',
    bgDark: '#0d9488',
    ring: '#5eead4',
    textClass: 'text-[color:var(--mv-teal)]',
    pillClass: 'bg-teal-500/15 text-metin border-teal-500/45',
  },
  Great: {
    label: 'Harika Hamle',
    shortLabel: 'Harika',
    badgeImg: '/art/badges/badge_great.webp',
    bg: '#3b82f6',
    bgDark: '#2563eb',
    ring: '#93c5fd',
    textClass: 'text-[color:var(--mv-sky)]',
    pillClass: 'bg-sky-500/15 text-metin border-sky-500/45',
  },
  Best: {
    label: 'En İyi Hamle',
    shortLabel: 'En İyi',
    badgeImg: '/art/badges/badge_best.webp',
    bg: '#2ea06b',
    bgDark: '#1f7a4f',
    ring: '#6ee7b7',
    textClass: 'text-ana',
    pillClass: 'bg-ana/15 text-ana border-ana/45',
  },
  Book: {
    label: 'Kitap / Teori',
    shortLabel: 'Teori',
    badgeImg: '/art/badges/badge_book.webp',
    bg: '#c98a2e',
    bgDark: '#9c6618',
    ring: '#fcd34d',
    textClass: 'text-[color:var(--mv-amber)]',
    pillClass: 'bg-safran/20 text-metin border-safran/50',
  },
  Good: {
    label: 'İyi Hamle',
    shortLabel: 'İyi',
    badgeImg: '/art/badges/badge_good.webp',
    bg: '#4d8b6f',
    bgDark: '#386953',
    ring: '#a7f3d0',
    textClass: 'text-metin-soluk',
    pillClass: 'bg-yuzey-2 text-metin border-cizgi',
  },
  Miss: {
    label: 'Kaçan Fırsat',
    shortLabel: 'Kaçan',
    badgeImg: '/art/badges/badge_miss.webp',
    bg: '#ea580c',
    bgDark: '#c2410c',
    ring: '#fdba74',
    textClass: 'text-[color:var(--mv-orange)]',
    pillClass: 'bg-orange-500/15 text-metin border-orange-500/45',
  },
  Inaccuracy: {
    label: 'Kusurlu Hamle',
    shortLabel: 'Hatalı',
    badgeImg: '/art/badges/badge_inaccuracy.webp',
    bg: '#d99b26',
    bgDark: '#ad7916',
    ring: '#fde68a',
    textClass: 'text-[color:var(--mv-amber)]',
    pillClass: 'bg-safran/20 text-metin border-safran/50',
  },
  Mistake: {
    label: 'Hata',
    shortLabel: 'Hata',
    badgeImg: '/art/badges/badge_mistake.webp',
    bg: '#e07020',
    bgDark: '#b85410',
    ring: '#fdba74',
    textClass: 'text-[color:var(--mv-orange)]',
    pillClass: 'bg-orange-500/15 text-metin border-orange-500/45',
  },
  Blunder: {
    label: 'Büyük Hata',
    shortLabel: 'Büyük Hata',
    badgeImg: '/art/badges/badge_blunder.webp',
    bg: '#dc2626',
    bgDark: '#991b1b',
    ring: '#fca5a5',
    textClass: 'text-tehlike',
    pillClass: 'bg-tehlike/15 text-tehlike border-tehlike/45',
  },
};

function glyphPathsMarkup(classification: MoveClass): string {
  switch (classification) {
    case 'Brilliant':
      return `
        <path d="M13.5 11.5 L17.3 11.5 L16.4 23.2 L14.4 23.2 Z" fill="#ffffff" />
        <circle cx="15.4" cy="27.3" r="2.0" fill="#ffffff" />
        <path d="M22.7 11.5 L26.5 11.5 L25.6 23.2 L23.6 23.2 Z" fill="#ffffff" />
        <circle cx="24.6" cy="27.3" r="2.0" fill="#ffffff" />
        <path d="M9.5 6.8 L10.3 8.9 L12.4 9.7 L10.3 10.5 L9.5 12.6 L8.7 10.5 L6.6 9.7 L8.7 8.9 Z" fill="#ccfbf1" />
      `;
    case 'Great':
      return `
        <path d="M17.8 9.8 L22.2 9.8 L21.2 23.8 L18.8 23.8 Z" fill="#ffffff" />
        <circle cx="20" cy="28.4" r="2.3" fill="#ffffff" />
      `;
    case 'Best':
      return `
        <polygon points="20,8.5 23.2,15.2 30.6,16.2 25.2,21.3 26.6,28.7 20,25.1 13.4,28.7 14.8,21.3 9.4,16.2 16.8,15.2" fill="#ffffff" />
      `;
    case 'Book':
      return `
        <path d="M9.5 12.2 Q14.8 10.3 19.6 13.0 L19.6 27.6 Q14.6 25.2 9.5 26.8 Z" fill="#fffbeb" fill-opacity="0.96" />
        <path d="M30.5 12.2 Q25.2 10.3 20.4 13.0 L20.4 27.6 Q25.4 25.2 30.5 26.8 Z" fill="#ffffff" fill-opacity="0.96" />
        <path d="M12.2 16.2 Q15.3 15.2 17.6 16.4 M12.2 20.0 Q15.3 19.0 17.6 20.2 M22.4 16.4 Q24.7 15.2 27.8 16.2 M22.4 20.2 Q24.7 19.0 27.8 20.0" stroke="#9c6618" stroke-width="1.45" stroke-linecap="round" fill="none" />
      `;
    case 'Good':
      return `
        <path d="M12.2 20.6 L17.6 26.0 L28.2 14.2" fill="none" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
      `;
    case 'Miss':
      return `
        <circle cx="20" cy="20" r="8.8" fill="none" stroke="#ffffff" stroke-width="2.7" />
        <path d="M14.2 25.8 L25.8 14.2" stroke="#ffffff" stroke-width="2.9" stroke-linecap="round" />
      `;
    case 'Inaccuracy':
      return `
        <path d="M10.4 15.6 C10.4 12.5 12.8 10.8 15.6 10.8 C18.3 10.8 20.3 12.4 20.3 14.9 C20.3 17.3 17.5 18.2 16.9 20.2 L16.7 22.3 L14.2 22.3 L14.3 20.0 C14.6 17.6 17.4 16.7 17.4 14.9 C17.4 13.8 16.6 13.1 15.5 13.1 C14.2 13.1 13.4 14.0 13.2 15.6 Z" fill="#ffffff" />
        <circle cx="15.4" cy="26.8" r="1.9" fill="#ffffff" />
        <path d="M23.5 11.5 L27.3 11.5 L26.4 22.8 L24.4 22.8 Z" fill="#ffffff" />
        <circle cx="25.4" cy="26.8" r="1.9" fill="#ffffff" />
      `;
    case 'Mistake':
      return `
        <path d="M14.4 15.7 C14.4 12.2 17.0 10.2 20.2 10.2 C23.4 10.2 25.8 12.1 25.8 15.1 C25.8 18.0 22.4 19.1 21.7 21.4 L21.5 23.4 L18.4 23.4 L18.5 21.1 C18.9 18.2 22.4 17.2 22.4 15.1 C22.4 13.7 21.4 12.9 20.1 12.9 C18.6 12.9 17.6 14.0 17.4 15.7 Z" fill="#ffffff" />
        <circle cx="20" cy="28.1" r="2.2" fill="#ffffff" />
      `;
    case 'Blunder':
      return `
        <path d="M10.2 15.8 C10.2 12.7 12.3 11.0 14.9 11.0 C17.5 11.0 19.3 12.6 19.3 15.0 C19.3 17.3 16.7 18.3 16.1 20.3 L15.9 22.2 L13.5 22.2 L13.6 20.1 C13.9 17.7 16.5 16.8 16.5 15.0 C16.5 13.9 15.8 13.3 14.8 13.3 C13.6 13.3 12.9 14.1 12.7 15.8 Z" fill="#ffffff" />
        <circle cx="14.7" cy="26.9" r="1.85" fill="#ffffff" />
        <path d="M20.8 15.8 C20.8 12.7 22.9 11.0 25.5 11.0 C28.1 11.0 29.9 12.6 29.9 15.0 C29.9 17.3 27.3 18.3 26.7 20.3 L26.5 22.2 L24.1 22.2 L24.2 20.1 C24.5 17.7 27.1 16.8 27.1 15.0 C27.1 13.9 26.4 13.3 25.4 13.3 C24.2 13.3 23.5 14.1 23.3 15.8 Z" fill="#ffffff" />
        <circle cx="25.3" cy="26.9" r="1.85" fill="#ffffff" />
      `;
  }
}

export function getMoveGlyphMarkup(classification: MoveClass): string {
  const m = MOVE_CLASS_META[classification];
  return `
    <circle cx="20" cy="20" r="18.2" fill="${m.bgDark}" stroke="#0f1411" stroke-width="2.4" />
    <circle cx="20" cy="19.2" r="16.4" fill="${m.bg}" />
    <path d="M8.5 14.5 A13.5 13.5 0 0 1 31.5 14.5" fill="none" stroke="${m.ring}" stroke-opacity="0.45" stroke-width="1.3" stroke-linecap="round" />
    ${glyphPathsMarkup(classification)}
  `;
}

/**
 * Chessground `customSvg` için kare içi [0..100, 0..100] koordinatlarında sağ-üst rozet SVG'si.
 */
export function buildBoardBadgeSvg(classification: MoveClass): string {
  return `<g transform="translate(61, 3) scale(0.9)"><circle cx="20.5" cy="21.5" r="18.5" fill="#000000" fill-opacity="0.35" />${getMoveGlyphMarkup(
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
          className="rounded-full object-cover shrink-0 shadow-xs"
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
        className="rounded-full object-cover shrink-0 shadow-xs"
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
