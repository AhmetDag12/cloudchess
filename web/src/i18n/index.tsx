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
  'nav.account': 'Hesap',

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
  'lobby.competeHeading': 'Yarışma & Topluluk',
  'lobby.trainHeading': 'Antrenman & Canlı İzle',
  'lobby.variant': 'Varyant',
  'lobby.standard': 'Standart',
  'lobby.dayPerMove': 'Gün/Hamle',
  'lobby.tournamentsTitle': 'Turnuvalar',
  'lobby.tournamentsDesc':
    'Arkadaşlarınla özel veya açık turnuva kur; Arena seri puanı ya da İsviçre tur maçlarıyla yarış.',
  'lobby.tournamentsCta': 'Turnuva kur & katıl →',
  'lobby.clubsTitle': 'Kulüpler & Takımlar',
  'lobby.clubsDesc':
    'Okul veya arkadaş grubu kulübü aç, üyeleri sırala ve kulüp turnuvaları düzenle.',
  'lobby.clubsCta': 'Kulüplere göz at →',
  'lobby.clubsBadge': 'Takım',
  'lobby.leaderboardTitle': 'Top 50 Lider Tablosu',
  'lobby.leaderboardDesc':
    'En yüksek ELO sıralamasını incele, oyuncuların reyting grafiği ve açılışlarını gör.',
  'lobby.leaderboardCta': 'Sıralamayı aç →',
  'lobby.stormTitle': 'Bulmaca Fırtınası',
  'lobby.stormDesc':
    'Zamanla yarışarak artan zorlukta arka arkaya taktik çöz, seri rekorunu geliştir.',
  'lobby.puzzlesTitle': 'Taktik Bulmaca',
  'lobby.coordTitle': 'Koordinat Hızı',
  'lobby.coordDesc': 'Tahta karelerini refleks hızında bularak notasyon ve tahta görüşünü geliştir.',
  'lobby.tvTitle': 'Lichess Canlı TV',
  'lobby.tvDesc':
    'GM & IM ustaların oynadığı maçları canlı izle, istediğin an Stockfish ile analiz et.',
  'lobby.correspondenceHeading': 'Yazışmalı Maçların',
  'lobby.yourTurn': 'Sıra Sende',
  'lobby.waitingOpp': 'Rakip Bekleniyor',
  'lobby.guest': 'Misafir',
  'lobby.signInAccount': '• Giriş / Hesap',
  'lobby.myStats': 'İstatistiklerim',
  'lobby.myStatsTitle': 'Reyting Grafiği ve Açılış İstatistikleri',
  'lobby.searching': 'Aranıyor',
  'lobby.openRange': 'Açık',
  'lobby.cancel': 'İptal',
  'lobby.minutes': 'Dakika',
  'lobby.incrementSec': 'Artış (saniye)',
  'lobby.pieceColor': 'Taş Rengi (Oda Kurarken)',
  'lobby.white': 'Beyaz',
  'lobby.random': 'Rastgele',
  'lobby.black': 'Siyah',
  'lobby.showOpenRooms': 'Açık Odalarda Göster',
  'lobby.showOpenRoomsDesc': 'Herkes lobiden katılabilir',
  'lobby.chess960Placeholder': 'Pozisyon # (0–959 / boş = rastgele)',
  'lobby.customFenSummary': 'Özel başlangıç pozisyonu (FEN) ekle — puansız dostluk maçı',
  'lobby.customFenPlaceholder': 'Boş bırakırsanız standart satranç (Glicko-2 puanlı) başlar...',
  'lobby.startWithRoom': 'Oda ile Başlat',
  'lobby.startWithRoomHint': 'Yazışmalı ve Chess960 oyunlar Oda Oluştur ile başlatılır',
  'lobby.ratedMatch': 'Reytingli Eşleştir',
  'lobby.joinWithCodeDesc': '6 karakterli oda kodunu gir, şifresiz anında bağlan.',
  'lobby.joinCodePlaceholder': 'ÖRN: K7M2P9',
  'lobby.trainSub': 'Taktik • Koordinat • TV',
  'lobby.footerLicense': 'GNU GPL-3.0 Açık Kaynak',
  'lobby.licenses': 'Lisanslar & Atıflar',
  'lobby.heroAlt': 'Vezir',
  'lobby.waitingOppRoom': 'rakip bekliyor',
  'lobby.join': 'Katıl',
  'lobby.yourColor': 'Rengin:',
  'lobby.startBot': 'Maia ile Maçı Başlat',
  'lobby.playerDefault': 'Oyuncu',

  'bot.undo': 'Geri Al',
  'bot.restart': 'Yeniden',
  'bot.resign': 'Terk Et',

  'clubs.title': 'Kulüpler & Takımlar',
  'clubs.subtitle': 'Okul, arkadaş veya lig takımları oluştur ve takım turnuvaları düzenle',
  'clubs.create': 'Kulüp Oluştur',
  'clubs.joinByCodeTitle': 'Davet Koduyla Özel Kulübe Katıl',
  'clubs.joinByCodeDesc': 'Okul veya arkadaş grubu kulübünden aldığın 6 haneli kodu gir.',
  'clubs.join': 'Katıl',
  'clubs.leave': 'Kulüpten Ayrıl',
  'clubs.delete': 'Kulübü Sil',
  'clubs.members': 'Üyeler',
  'clubs.tournaments': 'Kulüp Turnuvaları',
  'clubs.createTournament': 'Kulüp Turnuvası Aç',
  'clubs.empty': 'Henüz herkese açık bir kulüp yok. İlk kulübü oluşturup arkadaşlarını davet et!',
  'clubs.privateClub': 'Özel Kulüp',
  'clubs.memberBadge': 'Üye',

  'tournaments.title': 'Arena & İsviçre Turnuvaları',
  'tournaments.subtitle': 'Otomatik eşleşmeli Arena ve Buchholz eşitlik bozmalı İsviçre turnuvaları',
  'tournaments.create': 'Turnuva Oluştur',
  'tournaments.format': 'Format',
  'tournaments.swiss': 'İsviçre',
  'tournaments.rounds': 'Tur Sayısı',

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

  'app.loadingBoard': 'Tahta hazırlanıyor...',
  'nav.mainMenu': 'Ana Menü',
  'moves.first': 'İlk konum',
  'moves.prev': 'Önceki hamle',
  'moves.next': 'Sonraki hamle',
  'moves.last': 'Son konum',
  'moves.download': 'İndir',
  'moves.empty': 'Henüz hamle yapılmadı.',
  'bot.backToLobby': 'Lobiye dön',
  'bot.zenMode': 'Zen Modu (Z)',
  'bot.flipBoard': 'Tahtayı Çevir (F)',
  'bot.loadingMaia': 'Maia-3 Sinir Ağı Yükleniyor',
  'bot.thinking': 'düşünüyor...',
  'bot.fallbackEngine': ' (Yedek Motor)',
  'bot.maiaStyle': ' • Maia-3 İnsan Stili',
  'bot.backToLive': 'Canlıya Dön',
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
  'nav.account': 'Account',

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
  'lobby.competeHeading': 'Compete & Community',
  'lobby.trainHeading': 'Train & Watch',
  'lobby.variant': 'Variant',
  'lobby.standard': 'Standard',
  'lobby.dayPerMove': 'Day/Move',
  'lobby.tournamentsTitle': 'Tournaments',
  'lobby.tournamentsDesc':
    'Create private or public Arena streak or Swiss round tournaments with friends.',
  'lobby.tournamentsCta': 'Create & join →',
  'lobby.clubsTitle': 'Clubs & Teams',
  'lobby.clubsDesc': 'Create a school or friend club, rank members and host club tournaments.',
  'lobby.clubsCta': 'Browse clubs →',
  'lobby.clubsBadge': 'Team',
  'lobby.leaderboardTitle': 'Top 50 Leaderboard',
  'lobby.leaderboardDesc': 'Explore top Glicko-2 ratings, player rating charts and opening stats.',
  'lobby.leaderboardCta': 'View rankings →',
  'lobby.stormTitle': 'Puzzle Storm',
  'lobby.stormDesc': 'Race the clock solving escalating tactics to beat your streak.',
  'lobby.puzzlesTitle': 'Tactical Puzzles',
  'lobby.coordTitle': 'Coordinate Speed',
  'lobby.coordDesc': 'Drill board squares at speed to sharpen notation and board vision.',
  'lobby.tvTitle': 'Lichess Live TV',
  'lobby.tvDesc': 'Watch titled GM & IM games live and analyze any position with Stockfish.',
  'lobby.correspondenceHeading': 'Correspondence Games',
  'lobby.yourTurn': 'Your Turn',
  'lobby.waitingOpp': 'Opponent Turn',
  'lobby.guest': 'Guest',
  'lobby.signInAccount': '• Sign In / Account',
  'lobby.myStats': 'My Stats',
  'lobby.myStatsTitle': 'Rating Chart & Opening Stats',
  'lobby.searching': 'Searching',
  'lobby.openRange': 'Open',
  'lobby.cancel': 'Cancel',
  'lobby.minutes': 'Minutes',
  'lobby.incrementSec': 'Increment (sec)',
  'lobby.pieceColor': 'Piece Color (Create Room)',
  'lobby.white': 'White',
  'lobby.random': 'Random',
  'lobby.black': 'Black',
  'lobby.showOpenRooms': 'List in Open Rooms',
  'lobby.showOpenRoomsDesc': 'Anyone can join from the lobby',
  'lobby.chess960Placeholder': 'Position # (0–959 / blank = random)',
  'lobby.customFenSummary': 'Custom starting position (FEN) — unrated casual game',
  'lobby.customFenPlaceholder': 'Leave blank for standard chess (Glicko-2 rated)...',
  'lobby.startWithRoom': 'Start via Room',
  'lobby.startWithRoomHint': 'Correspondence and Chess960 games start with Create Room',
  'lobby.ratedMatch': 'Rated Match',
  'lobby.joinWithCodeDesc': 'Enter a 6-character room code to join instantly.',
  'lobby.joinCodePlaceholder': 'E.G. K7M2P9',
  'lobby.trainSub': 'Tactics • Coordinates • TV',
  'lobby.footerLicense': 'GNU GPL-3.0 Open Source',
  'lobby.licenses': 'Licenses & Attributions',
  'lobby.heroAlt': 'Queen',
  'lobby.waitingOppRoom': 'waiting for opponent',
  'lobby.join': 'Join',
  'lobby.yourColor': 'Your color:',
  'lobby.startBot': 'Start Game vs Maia',
  'lobby.playerDefault': 'Player',

  'bot.undo': 'Undo',
  'bot.restart': 'Restart',
  'bot.resign': 'Resign',

  'clubs.title': 'Clubs & Teams',
  'clubs.subtitle': 'Create school or friend teams, rank members and host club tournaments',
  'clubs.create': 'Create Club',
  'clubs.joinByCodeTitle': 'Join Private Club with Invite Code',
  'clubs.joinByCodeDesc': 'Enter the 6-character invite code shared by your club.',
  'clubs.join': 'Join',
  'clubs.leave': 'Leave Club',
  'clubs.delete': 'Delete Club',
  'clubs.members': 'Members',
  'clubs.tournaments': 'Club Tournaments',
  'clubs.createTournament': 'Host Club Tournament',
  'clubs.empty': 'No public clubs yet. Create the first one and invite your friends!',
  'clubs.privateClub': 'Private Club',
  'clubs.memberBadge': 'Member',

  'tournaments.title': 'Arena & Swiss Tournaments',
  'tournaments.subtitle': 'Auto-paired Arena and Swiss (Buchholz tiebreak) tournaments',
  'tournaments.create': 'Create Tournament',
  'tournaments.format': 'Format',
  'tournaments.swiss': 'Swiss',
  'tournaments.rounds': 'Rounds',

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

  'app.loadingBoard': 'Preparing board...',
  'nav.mainMenu': 'Main Menu',
  'moves.first': 'First position',
  'moves.prev': 'Previous move',
  'moves.next': 'Next move',
  'moves.last': 'Final position',
  'moves.download': 'Download',
  'moves.empty': 'No moves played yet.',
  'bot.backToLobby': 'Back to lobby',
  'bot.zenMode': 'Zen Mode (Z)',
  'bot.flipBoard': 'Flip Board (F)',
  'bot.loadingMaia': 'Loading Maia-3 Neural Net',
  'bot.thinking': 'is thinking...',
  'bot.fallbackEngine': ' (Fallback Engine)',
  'bot.maiaStyle': ' • Maia-3 Human Style',
  'bot.backToLive': 'Back to Live',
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
