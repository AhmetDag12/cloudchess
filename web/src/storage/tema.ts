// Tema seçimi: 'sistem' (varsayılan) | 'acik' | 'koyu'

export type Tema = 'sistem' | 'acik' | 'koyu';
const KEY = 'cloudchess_tema_v1';

const TEMA_RENK = { acik: '#f5f6f0', koyu: '#0f1411' } as const;

export function temayiOku(): Tema {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'acik' || v === 'koyu' ? v : 'sistem';
  } catch {
    return 'sistem';
  }
}

export function etkinTemayiBul(tema: Tema): 'acik' | 'koyu' {
  if (tema === 'acik' || tema === 'koyu') return tema;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'koyu' : 'acik';
}

export function temayiUygula(tema: Tema) {
  const root = document.documentElement;
  if (tema === 'sistem') root.removeAttribute('data-tema');
  else root.setAttribute('data-tema', tema);

  try {
    if (tema === 'sistem') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, tema);
  } catch {
    // depolama dolu / gizli mod
  }

  const etkin = etkinTemayiBul(tema);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', TEMA_RENK[etkin]);
}
