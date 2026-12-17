export type Lang = 'tr' | 'en';
const LANG_KEY = 'cloudchess_lang_v1';

export function getStoredLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
}

// Shared by the React provider and formatters that also run outside React.
let currentLanguage = getStoredLang();
export function selectLanguage(lang: Lang) {
  currentLanguage = lang;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private browsing */ }
}
export const isEnglish = () => currentLanguage === 'en';
export const uiText = (tr: string, en: string) => isEnglish() ? en : tr;

export const percent = (value: number | string) => isEnglish() ? `${value}%` : `%${value}`;
