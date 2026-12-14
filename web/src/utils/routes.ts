export type RouteLobbySection = 'play' | 'open' | 'bot';
export type RouteLang = 'tr' | 'en';

export type RoutableScreenKind =
  | 'lobby'
  | 'analysis'
  | 'puzzles'
  | 'coordinates'
  | 'tv'
  | 'lichess'
  | 'leaderboard'
  | 'tournaments'
  | 'clubs'
  | 'insights'
  | 'openings'
  | 'lessons';

export interface RouteMeta {
  path: string;
  screenKind: RoutableScreenKind;
  lobbySection?: RouteLobbySection;
  puzzleMode?: 'daily' | 'training' | 'storm';
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
}

export const PUBLIC_ROUTES: RouteMeta[] = [
  {
    path: '/',
    screenKind: 'lobby',
    lobbySection: 'play',
    titleTr: 'CloudChess — Gerçek Zamanlı Satranç & Analiz',
    titleEn: 'CloudChess — Real-Time Online Chess & Analysis',
    descTr:
      'Arkadaşlarınla canlı satranç oyna, hızlı eşleşmeye katıl, Stockfish WASM ile analiz et ve Maia botlarıyla antrenman yap.',
    descEn:
      'Play live online chess with friends, join quick matchmaking, analyze with Stockfish WASM and train with Maia bots.',
  },
  {
    path: '/open',
    screenKind: 'lobby',
    lobbySection: 'open',
    titleTr: 'Açık Satranç Odaları — CloudChess',
    titleEn: 'Open Chess Rooms — CloudChess',
    descTr:
      'Bekleyen açık satranç odalarına tek tıkla katıl, oda koduyla bağlan veya devam eden maçları canlı izle.',
    descEn:
      'Join open chess rooms in one click, connect with a room code, or spectate live games.',
  },
  {
    path: '/bot',
    screenKind: 'lobby',
    lobbySection: 'bot',
    titleTr: 'Maia-3 İnsan-Benzeri Satranç Botları — CloudChess',
    titleEn: 'Maia-3 Human-Like Chess Bots — CloudChess',
    descTr:
      'İnsan maçlarından eğitilmiş Maia-3 sinir ağı botlarına karşı tarayıcında çevrimdışı veya çevrimiçi satranç oyna.',
    descEn:
      'Play human-like Maia-3 neural network chess bots directly in your browser with full Stockfish review.',
  },
  {
    path: '/analysis',
    screenKind: 'analysis',
    titleTr: 'Stockfish WASM Satranç Analiz Tahtası — CloudChess',
    titleEn: 'Stockfish WASM Chess Analysis Board — CloudChess',
    descTr:
      'PGN veya FEN yükle, hamle kalitesini, doğruluk yüzdesini ve hata açıklamalarını Stockfish ile anında analiz et.',
    descEn:
      'Import PGN or FEN games and analyze accuracy, tactical mistakes, and engine lines in-browser with Stockfish.',
  },
  {
    path: '/puzzles',
    screenKind: 'puzzles',
    puzzleMode: 'daily',
    titleTr: 'Günlük Satranç Bulmacası & Taktik Antrenmanı — CloudChess',
    titleEn: 'Daily Chess Puzzle & Tactics Training — CloudChess',
    descTr:
      '12.000+ Lichess bulmacası, günlük seri takibi ve tema odaklı taktik antrenmanı.',
    descEn:
      '12,000+ Lichess tactical puzzles, daily puzzle streaks, and theme-filtered tactics training.',
  },
  {
    path: '/puzzles/storm',
    screenKind: 'puzzles',
    puzzleMode: 'storm',
    titleTr: 'Bulmaca Fırtınası (Puzzle Storm) — CloudChess',
    titleEn: 'Puzzle Storm Timed Tactics — CloudChess',
    descTr: '3 dakikada artan zorlukta arka arkaya taktik bulmacaları çöz, rekorunu kır.',
    descEn: 'Solve escalating chess tactics against the 3-minute clock and beat your streak record.',
  },
  {
    path: '/puzzles/training',
    screenKind: 'puzzles',
    puzzleMode: 'training',
    titleTr: 'Tematik Taktik Bulmacalar — CloudChess',
    titleEn: 'Themed Tactics Trainer — CloudChess',
    descTr: 'Çatal, açmaz, arka sıra matı ve oyun sonu temalarına göre seçilmiş taktik bulmacalar.',
    descEn: 'Practice tactical puzzles filtered by fork, pin, back-rank mate, and endgame themes.',
  },
  {
    path: '/coordinates',
    screenKind: 'coordinates',
    titleTr: 'Satranç Koordinat Hızı Antrenmanı — CloudChess',
    titleEn: 'Chess Coordinate Vision Trainer — CloudChess',
    descTr: 'Tahta karelerini refleks hızında bularak tahta görüşünü ve körleme yeteneğini geliştir.',
    descEn: 'Improve board vision and blindfold speed by finding chess coordinates under 30 seconds.',
  },
  {
    path: '/tournaments',
    screenKind: 'tournaments',
    titleTr: 'Arena & İsviçre Satranç Turnuvaları — CloudChess',
    titleEn: 'Arena & Swiss Chess Tournaments — CloudChess',
    descTr: 'Arkadaşlarınla Arena veya İsviçre (Buchholz) usulü çevrimiçi satranç turnuvaları düzenle.',
    descEn: 'Host and join live online Arena and Swiss chess tournaments with Buchholz tiebreaks.',
  },
  {
    path: '/clubs',
    screenKind: 'clubs',
    titleTr: 'Satranç Kulüpleri & Takımlar — CloudChess',
    titleEn: 'Chess Clubs & Teams — CloudChess',
    descTr: 'Okul, arkadaş veya lig satranç kulüpleri kur, üyeleri sırala ve kulüp turnuvaları başlat.',
    descEn: 'Create school or friend chess clubs, track club leaderboards, and launch team tournaments.',
  },
  {
    path: '/leaderboard',
    screenKind: 'leaderboard',
    titleTr: 'CloudChess Glicko-2 Lider Tablosu',
    titleEn: 'CloudChess Glicko-2 Leaderboard',
    descTr: 'En yüksek ELO puanlı CloudChess oyuncularını, açılış istatistiklerini ve unvanları incele.',
    descEn: 'Explore top-rated CloudChess players, Glicko-2 rating histories, and opening stats.',
  },
  {
    path: '/tv',
    screenKind: 'tv',
    titleTr: 'Canlı Usta Satranç TV — CloudChess',
    titleEn: 'Live Grandmaster Chess TV — CloudChess',
    descTr: 'Lichess üzerinden GM ve IM ustaların maçlarını canlı izle ve analiz et.',
    descEn: 'Watch live top-rated Grandmaster and International Master games with instant analysis.',
  },
  {
    path: '/lichess',
    screenKind: 'lichess',
    titleTr: 'Lichess Hesabınla Canlı Satranç — CloudChess',
    titleEn: 'Play Live on Lichess via CloudChess',
    descTr: 'Lichess hesabını bağla, CloudChess arayüzünden canlı maç oyna ve ELO eşitle.',
    descEn: 'Connect your Lichess account to play live Board API games right inside CloudChess.',
  },
  {
    path: '/insights',
    screenKind: 'insights',
    titleTr: 'Kişisel Satranç İçgörüleri & Haftalık Plan — CloudChess',
    titleEn: 'Personal Chess Insights & Weekly Plan — CloudChess',
    descTr: 'Analiz edilmiş maçlarından taktik zayıflıklarını, süre baskısı hatalarını ve kişisel 7 günlük bulmaca planını gör.',
    descEn: 'Discover your tactical blind spots, time-trouble accuracy, opening stats, and 7-day puzzle plan.',
  },
  {
    path: '/openings',
    screenKind: 'openings',
    titleTr: 'Açılış Kaşifi & SM-2 Repertuvar Çalışması — CloudChess',
    titleEn: 'Opening Explorer & SM-2 Repertoire Trainer — CloudChess',
    descTr: 'Usta veritabanı, çevrimdışı ECO açılışları ve SM-2 aralıklı tekrar kartlarıyla açılış repertuvarını kur.',
    descEn: 'Build your opening repertoire with Lichess Masters, offline ECO book, and SM-2 spaced repetition.',
  },
  {
    path: '/lessons',
    screenKind: 'lessons',
    titleTr: 'İnteraktif Oyunsonu Dersleri (16 Senaryo) — CloudChess',
    titleEn: 'Interactive Endgame Lessons (16 Drills) — CloudChess',
    descTr: 'Temel matlar, Lucena/Philidor kale oyunsonları, muhalefet ve pratik oyunsonlarını Syzygy tablebase eşliğinde pratik yap.',
    descEn: 'Practice basic mates, Lucena & Philidor rook endgames, opposition, and practical endings with Syzygy tablebase feedback.',
  },
];

function normalizePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return clean || '/';
}

export function parseRoutePath(pathname: string): {
  screenKind: RoutableScreenKind;
  lobbySection: RouteLobbySection;
  puzzleMode: 'daily' | 'training' | 'storm';
} {
  const p = normalizePath(pathname);
  const match = PUBLIC_ROUTES.find((r) => r.path === p);
  if (match) {
    return {
      screenKind: match.screenKind,
      lobbySection: match.lobbySection ?? 'play',
      puzzleMode: match.puzzleMode ?? 'daily',
    };
  }
  return { screenKind: 'lobby', lobbySection: 'play', puzzleMode: 'daily' };
}

export function screenToPath(
  screen: { kind: string; mode?: 'daily' | 'training' | 'storm' },
  lobbySection: RouteLobbySection
): string | null {
  switch (screen.kind) {
    case 'lobby':
      if (lobbySection === 'open') return '/open';
      if (lobbySection === 'bot') return '/bot';
      return '/';
    case 'analysis':
      return '/analysis';
    case 'puzzles':
      if (screen.mode === 'storm') return '/puzzles/storm';
      if (screen.mode === 'training') return '/puzzles/training';
      return '/puzzles';
    case 'coordinates':
      return '/coordinates';
    case 'tournaments':
      return '/tournaments';
    case 'clubs':
      return '/clubs';
    case 'leaderboard':
      return '/leaderboard';
    case 'tv':
      return '/tv';
    case 'lichess':
      return '/lichess';
    case 'insights':
      return '/insights';
    case 'openings':
      return '/openings';
    case 'lessons':
      return '/lessons';
    default:
      return null;
  }
}

export function getRouteMetaForScreen(
  screen: { kind: string; mode?: 'daily' | 'training' | 'storm' },
  lobbySection: RouteLobbySection,
  lang: RouteLang
): { title: string; description: string; canonicalPath: string } {
  const path = screenToPath(screen, lobbySection) || '/';
  const route = PUBLIC_ROUTES.find((r) => r.path === path) ?? PUBLIC_ROUTES[0];
  return {
    title: lang === 'en' ? route.titleEn : route.titleTr,
    description: lang === 'en' ? route.descEn : route.descTr,
    canonicalPath: path,
  };
}
