import type { SVGProps } from 'react';

export type StudioIconName =
  | 'play'
  | 'open'
  | 'lichess'
  | 'bot'
  | 'analysis'
  | 'puzzles'
  | 'coordinates'
  | 'tournaments'
  | 'clubs'
  | 'leaderboard'
  | 'tv'
  | 'menu'
  | 'friends'
  | 'history'
  | 'install'
  | 'settings'
  | 'admin'
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'storm';

interface StudioMenuIconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: StudioIconName;
  /** Aktif yeşil buton üstünde pirinç vurgusunu sıcak fildişi-altına açar */
  active?: boolean;
}

/**
 * CloudChess Stüdyo Menü Simgeleri
 * Mat fildişi/siluet (currentColor) + fırçalanmış antik pirinç vurgulu özel 24x24 duotone satranç ikon seti.
 */
export function StudioMenuIcon({
  name,
  active = false,
  className = 'w-[18px] h-[18px]',
  ...rest
}: StudioMenuIconProps) {
  const brass = active ? '#fff1b8' : '#d8b259';
  const brassDeep = active ? '#f6d878' : '#a8812d';

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {name === 'play' && (
        <>
          {/* Çapraz turnuva kılıçları + antik pirinç kabza */}
          <path
            d="M5 4.5L9.2 5.2L15.8 11.8L13.5 14.1L6.9 7.5L5 4.5Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M19 4.5L14.8 5.2L8.2 11.8L10.5 14.1L17.1 7.5L19 4.5Z"
            fill="currentColor"
            fillOpacity="0.88"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M7.2 13.6L10.4 16.8M16.8 13.6L13.6 16.8"
            stroke={brass}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M6.4 17.6L8.8 15.2M17.6 17.6L15.2 15.2"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="5.6" cy="18.4" r="1.4" fill={brass} />
          <circle cx="18.4" cy="18.4" r="1.4" fill={brass} />
          <path d="M12 10.6L13.4 12L12 13.4L10.6 12Z" fill={brass} />
        </>
      )}

      {name === 'open' && (
        <>
          {/* Açık Odalar: stüdyo küre + antik pirinç meridyen ve canlı işaretçi */}
          <circle
            cx="12"
            cy="12"
            r="8.2"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <ellipse cx="12" cy="12" rx="3.9" ry="8.1" stroke="currentColor" strokeWidth="1.35" />
          <path d="M4.3 9.4H19.7M4.3 14.6H19.7" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.3" />
          <path d="M6.5 6.3C9.6 8.2 14.4 8.2 17.5 6.3" stroke={brass} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="17.8" cy="6.4" r="2.2" fill={brass} />
        </>
      )}

      {name === 'lichess' && (
        <>
          {/* Lichess: zarif oyulmuş taç + üç antik pirinç inci */}
          <path
            d="M4.2 16.4L3.2 8.8L8.2 12L12 6.6L15.8 12L20.8 8.8L19.8 16.4H4.2Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="4.5" y="17.3" width="15" height="2.6" rx="1.3" fill={brass} />
          <circle cx="12" cy="5.4" r="1.6" fill={brass} />
          <circle cx="3.3" cy="7.7" r="1.25" fill={brassDeep} />
          <circle cx="20.7" cy="7.7" r="1.25" fill={brassDeep} />
        </>
      )}

      {name === 'bot' && (
        <>
          {/* Maia Bot: nöral porselen satranç Atı + antik pirinç yaka */}
          <path
            d="M7.4 18.2C7.6 15.2 9.4 13.7 10.6 12.6C8.8 12.7 7.1 12.4 6.2 11.4C5.7 10.8 5.9 9.7 6.8 9.0L10.2 6.4L10.7 4.4C12.3 4.8 13.5 5.6 14.2 6.4C16.8 7.4 18.2 10.1 17.8 14.1L17.4 18.2H7.4Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <rect x="6.2" y="18.2" width="12.2" height="2.3" rx="1.15" fill={brass} />
          <circle cx="11.2" cy="8.5" r="1.1" fill={brass} />
          <path d="M13.6 11.6L15.4 13.2L14.2 15.2" stroke={brass} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {name === 'analysis' && (
        <>
          {/* Analiz: değerlendirme sütunları + pirinç trend çizgisi ve yıldız zirve */}
          <rect x="4" y="13.2" width="3.4" height="6.8" rx="1.1" fill="currentColor" fillOpacity="0.34" stroke="currentColor" strokeWidth="1.3" />
          <rect x="10.2" y="9.8" width="3.4" height="10.2" rx="1.1" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.3" />
          <rect x="16.4" y="6.6" width="3.4" height="13.4" rx="1.1" fill="currentColor" fillOpacity="0.82" stroke="currentColor" strokeWidth="1.3" />
          <path d="M4.5 9.2L11.5 6.4L18.2 3.8" stroke={brass} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18.4" cy="3.8" r="1.7" fill={brass} />
        </>
      )}

      {name === 'puzzles' && (
        <>
          {/* Bulmaca: kenetlenmiş taktik parça + pirinç anahtar pimi */}
          <path
            d="M5.5 8.5C5.5 7.4 6.4 6.5 7.5 6.5H10C10 5.1 11.1 4 12.5 4C13.9 4 15 5.1 15 6.5H16.5C17.6 6.5 18.5 7.4 18.5 8.5V10.8C19.9 10.8 21 11.9 21 13.3C21 14.7 19.9 15.8 18.5 15.8V17.5C18.5 18.6 17.6 19.5 16.5 19.5H7.5C6.4 19.5 5.5 18.6 5.5 17.5V15.2C6.9 15.2 8 14.1 8 12.7C8 11.3 6.9 10.2 5.5 10.2V8.5Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="6.2" r="1.35" fill={brass} />
          <circle cx="18.8" cy="13.3" r="1.35" fill={brass} />
          <path d="M10.5 13.2H14.5M12.5 11.2V15.2" stroke={brass} strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}

      {name === 'coordinates' && (
        <>
          {/* Koordinat: 2x2 satranç karesi üstünde pirinç nişangâh (mode_coordinates ile birebir) */}
          <rect x="4" y="4" width="7.5" height="7.5" rx="1.3" fill="currentColor" fillOpacity="0.26" />
          <rect x="12.5" y="12.5" width="7.5" height="7.5" rx="1.3" fill="currentColor" fillOpacity="0.26" />
          <circle cx="12" cy="12" r="6.4" stroke={brass} strokeWidth="1.8" />
          <path d="M12 3.2V7.2M12 16.8V20.8M3.2 12H7.2M16.8 12H20.8" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.7" fill={brass} />
        </>
      )}

      {name === 'tournaments' && (
        <>
          {/* Turnuvalar: porselen & pirinç şampiyona kupası (mode_tournaments ile birebir) */}
          <path
            d="M7.2 5.5H16.8V10.6C16.8 13.4 14.7 15.6 12 15.6C9.3 15.6 7.2 13.4 7.2 10.6V5.5Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M7.2 7.2H4.8C4.8 10.2 5.8 11.8 7.5 12.2M16.8 7.2H19.2C19.2 10.2 18.2 11.8 16.5 12.2"
            stroke={brass}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 15.6V18.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="18.4" width="8" height="2.3" rx="1.1" fill={brass} />
          <path d="M9.6 5.2L10.8 3.4L12 4.6L13.2 3.4L14.4 5.2" stroke={brass} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {name === 'clubs' && (
        <>
          {/* Kulüpler: hanedan kalkanı + antik pirinç V arması (mode_clubs ile birebir) */}
          <path
            d="M12 3.4L19 6.1V11.8C19 16.1 16 19.3 12 20.8C8 19.3 5 16.1 5 11.8V6.1L12 3.4Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M8.6 10.2L12 13.4L15.4 10.2"
            stroke={brass}
            strokeWidth="1.85"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="7.4" r="1.35" fill={brass} />
        </>
      )}

      {name === 'leaderboard' && (
        <>
          {/* Liderlik: üç basamaklı podyum + zirvede altın taç (mode_leaderboard ile birebir) */}
          <rect x="3.5" y="14.2" width="5.2" height="5.8" rx="1.1" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.4" />
          <rect x="9.4" y="10.4" width="5.2" height="9.6" rx="1.1" fill="currentColor" fillOpacity="0.46" stroke="currentColor" strokeWidth="1.4" />
          <rect x="15.3" y="15.8" width="5.2" height="4.2" rx="1.1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M9.2 8.2L8.6 5.1L10.8 6.5L12 4.2L13.2 6.5L15.4 5.1L14.8 8.2H9.2Z"
            fill={brass}
          />
        </>
      )}

      {name === 'tv' && (
        <>
          {/* Canlı TV: stüdyo yayın ekranı + pirinç oynat üçgeni ve canlı nokta */}
          <rect
            x="3.2"
            y="6.2"
            width="17.6"
            height="12"
            rx="2.4"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M9.2 3.4L12 6.2L14.8 3.4" stroke={brass} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.4 9.7L15.2 12.2L10.4 14.7V9.7Z" fill={brass} />
          <path d="M8.5 20.4H15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}

      {name === 'menu' && (
        <>
          {/* Menü: 2x2 satranç tahtası karesi + pirinç köşe taşı */}
          <rect x="4" y="4" width="6.8" height="6.8" rx="1.8" fill={brass} />
          <rect x="13.2" y="4" width="6.8" height="6.8" rx="1.8" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.5" />
          <rect x="4" y="13.2" width="6.8" height="6.8" rx="1.8" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.5" />
          <rect x="13.2" y="13.2" width="6.8" height="6.8" rx="1.8" fill="currentColor" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}

      {name === 'friends' && (
        <>
          {/* Arkadaşlar: iki kulüp oyuncusu + pirinç onur nişanı */}
          <circle cx="9.2" cy="8.2" r="3" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.55" />
          <path
            d="M3.8 18.8C4.1 15.6 6.3 13.8 9.2 13.8C12.1 13.8 14.3 15.6 14.6 18.8"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinecap="round"
          />
          <circle cx="16.2" cy="9.4" r="2.3" stroke={brass} strokeWidth="1.55" />
          <path d="M15.4 14.4C17.8 14.6 19.6 16.1 20 18.6" stroke={brass} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}

      {name === 'history' && (
        <>
          {/* Geçmiş: klasik satranç kronometresi + pirinç ibre */}
          <path
            d="M4.6 11.4A7.6 7.6 0 1 1 6.4 17.2"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          <path d="M4.4 7.4V11.6H8.5" stroke={brass} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.2 8.2V12.2L15 13.8" stroke={brass} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12.2" cy="12.2" r="1.2" fill={brass} />
        </>
      )}

      {name === 'install' && (
        <>
          {/* Uygulamayı Yükle: zarif cihaz çerçevesi + pirinç indirme oku */}
          <rect
            x="6.2"
            y="2.8"
            width="11.6"
            height="18.4"
            rx="2.5"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.55"
          />
          <path d="M12 7.2V13.8M9.3 11.2L12 14L14.7 11.2" stroke={brass} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="18.1" r="1" fill="currentColor" />
        </>
      )}

      {name === 'settings' && (
        <>
          {/* Ayarlar: hassas saatçi pirinç dişlisi */}
          <path
            d="M10.4 3.6H13.6L14.2 5.7C14.9 6 15.6 6.4 16.1 6.9L18.2 6.3L19.8 9L18.2 10.6C18.3 11.1 18.4 11.5 18.4 12C18.4 12.5 18.3 12.9 18.2 13.4L19.8 15L18.2 17.7L16.1 17.1C15.6 17.6 14.9 18 14.2 18.3L13.6 20.4H10.4L9.8 18.3C9.1 18 8.4 17.6 7.9 17.1L5.8 17.7L4.2 15L5.8 13.4C5.7 12.9 5.6 12.5 5.6 12C5.6 11.5 5.7 11.1 5.8 10.6L4.2 9L5.8 6.3L7.9 6.9C8.4 6.4 9.1 6 9.8 5.7L10.4 3.6Z"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="12" r="3" fill={brass} fillOpacity="0.28" stroke={brass} strokeWidth="1.7" />
        </>
      )}

      {name === 'admin' && (
        <>
          {/* Yönetim: Büyükusta kalkanı + pirinç taç */}
          <path
            d="M12 3.2L19 5.8V11.8C19 16.2 16 19.4 12 20.9C8 19.4 5 16.2 5 11.8V5.8L12 3.2Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M8.6 13.6L8 9.6L10.4 11.2L12 8.6L13.6 11.2L16 9.6L15.4 13.6H8.6Z" fill={brass} />
        </>
      )}

      {name === 'sun' && (
        <>
          <circle cx="12" cy="12" r="4.2" fill={brass} fillOpacity="0.32" stroke={brass} strokeWidth="1.7" />
          <path
            d="M12 3.2V5.4M12 18.6V20.8M3.2 12H5.4M18.6 12H20.8M5.8 5.8L7.4 7.4M16.6 16.6L18.2 18.2M18.2 5.8L16.6 7.4M7.4 16.6L5.8 18.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}

      {name === 'moon' && (
        <>
          <path
            d="M19.2 14.4A7.6 7.6 0 0 1 9.6 4.8A7.6 7.6 0 1 0 19.2 14.4Z"
            fill="currentColor"
            fillOpacity="0.24"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M16.8 5.2L17.4 6.8L19 7.4L17.4 8L16.8 9.6L16.2 8L14.6 7.4L16.2 6.8Z" fill={brass} />
        </>
      )}

      {name === 'monitor' && (
        <>
          <rect
            x="3.5"
            y="4.5"
            width="17"
            height="11.5"
            rx="2"
            fill="currentColor"
            fillOpacity="0.2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M8.5 19.5H15.5M12 16V19.5" stroke={brass} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}

      {name === 'storm' && (
        <>
          {/* Bulmaca Fırtınası: pirinç şimşek arması */}
          <path
            d="M13.4 3.2L6.2 13H11.6L10.4 20.8L17.8 10.8H12.4L13.4 3.2Z"
            fill={brass}
            fillOpacity="0.32"
            stroke={brass}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}
