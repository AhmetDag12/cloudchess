import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'tr' | 'en';

const LANG_KEY = 'cloudchess_lang_v1';

const TR = {
  'nav.play': 'Oyna',
  'nav.open': 'Odalar',
  'nav.bot': 'Botlar',
  'nav.puzzles': 'Bulmaca',
  'nav.tournaments': 'Turnuvalar',
  'nav.clubs': 'Kulüpler',
  'nav.leaderboard': 'Liderlik',
  'nav.analysis': 'Analiz',
  'nav.coordinates': 'Koordinat',
  'nav.tv': 'Canlı TV',
  'nav.friends': 'Arkadaşlar',
  'nav.history': 'Geçmiş',
  'nav.settings': 'Ayarlar',
  'nav.admin': 'Yönetim',

  'tema.sistem': 'Sistem Teması',
  'tema.acik': 'Açık Tema',
  'tema.koyu': 'Koyu Tema',

  'lobby.quickMatch': 'Hızlı Eşleştir',
  'lobby.playBot': 'Botla Oyna',
  'lobby.openRooms': 'açık oda',
  'lobby.inQueue': 'kuyrukta',
  'lobby.tabPlay': 'Oyna',
  'lobby.tabOpen': 'Odalar',
  'lobby.tabBot': 'Maia Bot',
  'lobby.tabAnalyze': 'Analiz',
  'lobby.timeAndRoom': 'Süre & Oda Ayarları',
  'lobby.customTime': 'Özel Süre',
  'lobby.presets': 'Hazır Süreler',
  'lobby.createRoom': 'Oda Oluştur',
  'lobby.joinWithCode': 'Oda Koduyla Katıl',
  'lobby.joinPlayer': 'Oyuncu Gir',
  'lobby.spectate': 'İzle',
  'lobby.noOpenRooms': 'Şu anda açık oda yok.',
  'lobby.createOpenRoomCta': 'Açık Oda Kur',
  'lobby.achievements': 'Başarımlar',
  'lobby.dailyStreak': 'gün seri',
  'lobby.dailyReady': 'Günlük Bulmaca',
  'lobby.competitionHeading': 'Yarışma & Antrenman',
  'lobby.correspondenceHeading': 'Yazışmalı Maçların',
  'lobby.yourTurn': 'Sıra Sende',
  'lobby.waitingOpp': 'Rakip Bekleniyor',

  'history.title': 'Oyun Geçmişi',
  'history.clearAll': 'Tümünü Sil',
  'history.empty': 'Henüz tamamlanmış oyun yok.',
  'history.emptySub': 'Hemen bir maça başla; biten oyunların burada otomatik kaydedilir.',
  'history.playNow': 'Hemen Oyna',
  'history.analyze': 'Analiz Et',
  'history.notAnalyzed': 'Henüz analiz edilmedi',

  'settings.title': 'Görünüm, Ses & Oyun Ayarları',
  'settings.language': 'Dil / Language',
  'settings.theme': 'Tema',
  'settings.sound': 'Ses Efektleri',
  'settings.notifications': 'Bildirimler',
  'settings.notificationsDesc': 'Sıra sende, maç daveti ve turnuva bildirimleri',
  'settings.notificationsOn': 'Açık',
  'settings.notificationsOff': 'Kapalı',

  'shortcuts.title': 'Klavye Kısayolları',
  'shortcuts.prevNext': 'Önceki / sonraki hamleye git',
  'shortcuts.firstLast': 'Başlangıca / son hamleye atla',
  'shortcuts.flip': 'Tahtayı çevir (Beyaz / Siyah)',
  'shortcuts.zen': 'Zen Modunu aç / kapat',
  'shortcuts.mute': 'Ses efektlerini aç / kapat',
  'shortcuts.moveInput': 'Klavyeyle hamle kutusuna odaklan',
  'shortcuts.help': 'Klavye kısayollarını göster',
  'shortcuts.esc': 'Açık pencereyi kapat',

  'achievements.title': 'Başarımlar & Rozetler',
  'achievements.unlocked': 'Kazanıldı',
  'achievements.locked': 'Kilitli',

  'summary.keyMoments': 'Kilit Anlar',
  'summary.downloadCard': 'Maç Kartı (PNG)',
} as const;

export type I18nKey = keyof typeof TR;

const EN: Record<I18nKey, string> = {
  'nav.play': 'Play',
  'nav.open': 'Rooms',
  'nav.bot': 'Bots',
  'nav.puzzles': 'Puzzles',
  'nav.tournaments': 'Tournaments',
  'nav.clubs': 'Clubs',
  'nav.leaderboard': 'Leaderboard',
  'nav.analysis': 'Analysis',
  'nav.coordinates': 'Coordinates',
  'nav.tv': 'Live TV',
  'nav.friends': 'Friends',
  'nav.history': 'History',
  'nav.settings': 'Settings',
  'nav.admin': 'Admin',

  'tema.sistem': 'System Theme',
  'tema.acik': 'Light Theme',
  'tema.koyu': 'Dark Theme',

  'lobby.quickMatch': 'Quick Match',
  'lobby.playBot': 'Play Bot',
  'lobby.openRooms': 'open rooms',
  'lobby.inQueue': 'in queue',
  'lobby.tabPlay': 'Play',
  'lobby.tabOpen': 'Rooms',
  'lobby.tabBot': 'Maia Bot',
  'lobby.tabAnalyze': 'Analysis',
  'lobby.timeAndRoom': 'Time & Room Settings',
  'lobby.customTime': 'Custom Time',
  'lobby.presets': 'Presets',
  'lobby.createRoom': 'Create Room',
  'lobby.joinWithCode': 'Join by Room Code',
  'lobby.joinPlayer': 'Join Game',
  'lobby.spectate': 'Watch',
  'lobby.noOpenRooms': 'No open rooms right now.',
  'lobby.createOpenRoomCta': 'Create Open Room',
  'lobby.achievements': 'Achievements',
  'lobby.dailyStreak': 'day streak',
  'lobby.dailyReady': 'Daily Puzzle',
  'lobby.competitionHeading': 'Compete & Train',
  'lobby.correspondenceHeading': 'Correspondence Games',
  'lobby.yourTurn': 'Your Turn',
  'lobby.waitingOpp': 'Opponent Turn',

  'history.title': 'Game History',
  'history.clearAll': 'Clear All',
  'history.empty': 'No completed games yet.',
  'history.emptySub': 'Start a match now; finished games are automatically saved here.',
  'history.playNow': 'Play Now',
  'history.analyze': 'Analyze',
  'history.notAnalyzed': 'Not analyzed yet',

  'settings.title': 'Appearance, Sound & Game Settings',
  'settings.language': 'Dil / Language',
  'settings.theme': 'Theme',
  'settings.sound': 'Sound Effects',
  'settings.notifications': 'Notifications',
  'settings.notificationsDesc': 'Turn alerts, game invites and tournament starts',
  'settings.notificationsOn': 'Enabled',
  'settings.notificationsOff': 'Off',

  'shortcuts.title': 'Keyboard Shortcuts',
  'shortcuts.prevNext': 'Go to previous / next move',
  'shortcuts.firstLast': 'Jump to start / final position',
  'shortcuts.flip': 'Flip board (White / Black)',
  'shortcuts.zen': 'Toggle Zen Mode',
  'shortcuts.mute': 'Mute / unmute sounds',
  'shortcuts.moveInput': 'Focus keyboard move input',
  'shortcuts.help': 'Show keyboard shortcuts',
  'shortcuts.esc': 'Close open modal',

  'achievements.title': 'Achievements & Badges',
  'achievements.unlocked': 'Unlocked',
  'achievements.locked': 'Locked',

  'summary.keyMoments': 'Key Moments',
  'summary.downloadCard': 'Match Card (PNG)',
};

export function getStoredLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'tr';
  } catch {
    return 'tr';
  }
}

interface I18nContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (key: I18nKey) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'tr',
  setLang: () => {},
  t: (key) => TR[key],
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => getStoredLang());

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key: I18nKey) => (lang === 'en' ? EN[key] : TR[key]),
    [lang]
  );

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
