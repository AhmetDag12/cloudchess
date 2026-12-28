import { Chess, type Square } from 'chess.js';

export type OpeningArrowBrush = 'green' | 'red' | 'yellow' | 'blue';

export interface OpeningArrowShape {
  orig: string;
  dest?: string;
  brush: OpeningArrowBrush;
}

export interface OpeningArrowResult {
  shapes: OpeningArrowShape[];
  captionTr?: string;
  captionEn?: string;
}

interface CuratedArrowEntry {
  line: string;
  shapes: OpeningArrowShape[];
  captionTr: string;
  captionEn: string;
}

/**
 * Curated strategic arrows & square highlights for iconic opening positions.
 * Indexed lazily by 4-field FEN after replaying `line` so transpositions match automatically.
 */
const CURATED_ARROW_SPECS: CuratedArrowEntry[] = [
  {
    line: 'e4',
    shapes: [
      { orig: 'e4', dest: 'd5', brush: 'green' },
      { orig: 'e4', dest: 'f5', brush: 'green' },
      { orig: 'f1', dest: 'c4', brush: 'blue' },
      { orig: 'd1', dest: 'h5', brush: 'yellow' },
    ],
    captionTr: 'e4 merkezi (d5–f5) tutar; f1 fili ve d1 vezirine açık çapraz sağlar.',
    captionEn: 'e4 controls d5 & f5 while opening diagonals for the f1 bishop and d1 queen.',
  },
  {
    line: 'd4',
    shapes: [
      { orig: 'd4', dest: 'e5', brush: 'green' },
      { orig: 'd4', dest: 'c5', brush: 'green' },
      { orig: 'c1', dest: 'f4', brush: 'blue' },
      { orig: 'd1', dest: 'd4', brush: 'yellow' },
    ],
    captionTr: 'd4 piyonu d1 vezirinden desteklidir; e5–c5 karelerini tutar ve c1 filini açar.',
    captionEn: 'd4 is backed by the d1 queen, controls e5–c5, and frees the c1 bishop.',
  },
  {
    line: 'c4',
    shapes: [
      { orig: 'c4', dest: 'd5', brush: 'green' },
      { orig: 'g2', brush: 'blue' },
      { orig: 'd5', brush: 'yellow' },
    ],
    captionTr: 'İngiliz Açılışı kanat piyonuyla d5’e baskı kurar; g3–Bg2 ile uzun çapraz hedeflenir.',
    captionEn: 'The English fights for d5 with a flank pawn, preparing g3–Bg2 pressure.',
  },
  {
    line: 'Nf3',
    shapes: [
      { orig: 'f3', dest: 'e5', brush: 'green' },
      { orig: 'f3', dest: 'd4', brush: 'green' },
      { orig: 'g2', brush: 'blue' },
    ],
    captionTr: 'Réti / Zukertort: e5 ve d4’ü taşla kontrol eder, piyon yapısını esnek bırakır.',
    captionEn: 'Réti / Zukertort: controls e5 and d4 with a piece while keeping pawns flexible.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bc4',
    shapes: [
      { orig: 'c4', dest: 'f7', brush: 'red' },
      { orig: 'f7', brush: 'red' },
      { orig: 'c2', dest: 'c3', brush: 'blue' },
      { orig: 'd2', dest: 'd4', brush: 'green' },
    ],
    captionTr: 'İtalyan Fil (c4) zayıf f7 karesine bakar; c3–d4 merkez kırışı ve rok hazırlanır.',
    captionEn: 'The Italian bishop targets sensitive f7 while preparing c3–d4 and early castling.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3',
    shapes: [
      { orig: 'c3', dest: 'd4', brush: 'green' },
      { orig: 'd2', dest: 'd4', brush: 'green' },
      { orig: 'd4', dest: 'c5', brush: 'yellow' },
      { orig: 'c4', dest: 'f7', brush: 'red' },
    ],
    captionTr: 'c3 piyonu d4 sürüşünü destekleyerek c5 filine tempo kazanmaya hazırlanır.',
    captionEn: 'c3 supports the d4 push to seize the center with tempo against the c5 bishop.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5',
    shapes: [
      { orig: 'g5', dest: 'f7', brush: 'red' },
      { orig: 'c4', dest: 'f7', brush: 'red' },
      { orig: 'd7', dest: 'd5', brush: 'green' },
      { orig: 'f7', brush: 'red' },
    ],
    captionTr: 'At ve fil birlikte f7’ye yüklenir; Siyahın ana karşı hamlesi d5 ile çaprazı kesmektir.',
    captionEn: 'Knight and bishop double up on f7; Black’s key counter is d5 to block the diagonal.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bb5',
    shapes: [
      { orig: 'b5', dest: 'c6', brush: 'yellow' },
      { orig: 'c6', dest: 'e5', brush: 'blue' },
      { orig: 'f3', dest: 'e5', brush: 'red' },
    ],
    captionTr: 'İspanyol Açılışı (Ruy Lopez): b5 fili e5’i koruyan c6 atına dolaylı baskı kurar.',
    captionEn: 'Ruy Lopez: Bb5 pressures the c6 defender of Black’s e5 pawn.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O',
    shapes: [
      { orig: 'f1', dest: 'e1', brush: 'blue' },
      { orig: 'c2', dest: 'c3', brush: 'green' },
      { orig: 'd2', dest: 'd4', brush: 'green' },
      { orig: 'e5', brush: 'yellow' },
    ],
    captionTr: 'Rok sonrası Re1 ile e4 korunur, ardından c3–d4 merkez hakimiyeti planlanır.',
    captionEn: 'After castling, Re1 guards e4 and sets up the classical c3–d4 central push.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 d4',
    shapes: [
      { orig: 'd4', dest: 'e5', brush: 'red' },
      { orig: 'f3', dest: 'd4', brush: 'green' },
      { orig: 'c1', dest: 'e3', brush: 'blue' },
    ],
    captionTr: 'İskoç Açılışı: d4 merkezi hemen açar; exd4 sonrası at d4’e yerleşerek alan kazanır.',
    captionEn: 'Scotch Game: d4 opens the center early; Nxd4 claims active central space.',
  },
  {
    line: 'e4 e5 Nc3',
    shapes: [
      { orig: 'c3', dest: 'e4', brush: 'blue' },
      { orig: 'c3', dest: 'd5', brush: 'green' },
      { orig: 'f2', dest: 'f4', brush: 'yellow' },
    ],
    captionTr: 'Viyana Açılışı: c3 atı e4’ü destekler, d5’i kontrol eder ve f4 kırışına zemin hazırlar.',
    captionEn: 'Vienna Game: Nc3 backs up e4, eyes d5, and prepares a sharp f4 break.',
  },
  {
    line: 'e4 e5 Nf3 Nf6',
    shapes: [
      { orig: 'f6', dest: 'e4', brush: 'red' },
      { orig: 'f3', dest: 'e5', brush: 'red' },
      { orig: 'd7', dest: 'd6', brush: 'blue' },
    ],
    captionTr: 'Petrov Savunması: Siyah e4’e karşı saldırı yapar; Nxe5 sonrası önce ...d6 ile at kovulur.',
    captionEn: 'Petrov Defense: Black counterattacks e4; after Nxe5, kick the knight with ...d6 first.',
  },
  {
    line: 'e4 c5',
    shapes: [
      { orig: 'c5', dest: 'd4', brush: 'green' },
      { orig: 'd4', brush: 'yellow' },
    ],
    captionTr: 'Sicilya Savunması: Kanat piyonu d4’e saldırarak asimetrik yapı ve yarı açık c-hattı arar.',
    captionEn: 'Sicilian Defense: flank pawn fights for d4, aiming for an asymmetric game and half-open c-file.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
    shapes: [
      { orig: 'a6', dest: 'b5', brush: 'green' },
      { orig: 'b7', dest: 'b5', brush: 'blue' },
      { orig: 'e7', dest: 'e5', brush: 'yellow' },
      { orig: 'c8', dest: 'b7', brush: 'blue' },
    ],
    captionTr: 'Sicilya Najdorf (a6): b5 karesini kapatır; ...e5 merkez darbesi ve ...b5 vezir kanadı oyununu hazırlar.',
    captionEn: 'Sicilian Najdorf (a6): stops Bb5/Nb5 and prepares ...e5 central counterplay plus ...b5 expansion.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6',
    shapes: [
      { orig: 'f8', dest: 'g7', brush: 'green' },
      { orig: 'g7', dest: 'b2', brush: 'red' },
      { orig: 'c8', dest: 'c1', brush: 'blue' },
    ],
    captionTr: 'Sicilya Ejderhası: g7 fili uzun h8–a1 çaprazında vezir kanadına baskı kurar.',
    captionEn: 'Sicilian Dragon: the g7 bishop radiates intense pressure along the h8–a1 diagonal.',
  },
  {
    line: 'e4 e6 d4 d5',
    shapes: [
      { orig: 'd5', dest: 'e4', brush: 'red' },
      { orig: 'c7', dest: 'c5', brush: 'green' },
      { orig: 'c8', brush: 'yellow' },
    ],
    captionTr: 'Fransız Savunması: d5 hemen e4’e saldırır; Siyahın ana planı c5 ile merkez tabanını yıkmaktır.',
    captionEn: 'French Defense: d5 challenges e4 immediately; Black plans ...c5 to undermine White’s center.',
  },
  {
    line: 'e4 e6 d4 d5 e5 c5',
    shapes: [
      { orig: 'c5', dest: 'd4', brush: 'red' },
      { orig: 'b8', dest: 'c6', brush: 'green' },
      { orig: 'd8', dest: 'b6', brush: 'green' },
      { orig: 'd4', brush: 'yellow' },
    ],
    captionTr: 'Fransız İlerleme: d4 piyon zincirinin tabanıdır! ...c5, ...Nc6 ve ...Qb6 ile d4’e yüklenilir.',
    captionEn: 'French Advance: d4 is the base of White’s chain! Pile pressure on d4 with ...c5, ...Nc6, and ...Qb6.',
  },
  {
    line: 'e4 c6 d4 d5 e5 Bf5',
    shapes: [
      { orig: 'f5', dest: 'c2', brush: 'green' },
      { orig: 'e7', dest: 'e6', brush: 'blue' },
      { orig: 'c6', dest: 'c5', brush: 'yellow' },
    ],
    captionTr: 'Caro-Kann İlerleme: c8 fili ...e6 oynamadan zincir dışına çıkar, ardından ...c5 ile d4 hedef alınır.',
    captionEn: 'Caro-Kann Advance: the c8 bishop escapes outside the chain before ...e6, preparing ...c5.',
  },
  {
    line: 'e4 d5',
    shapes: [
      { orig: 'd5', dest: 'e4', brush: 'red' },
      { orig: 'd8', dest: 'a5', brush: 'blue' },
      { orig: 'c8', dest: 'f5', brush: 'green' },
    ],
    captionTr: 'İskandinav Savunması: Siyah e4’ü hemen sorgular; exd5 sonrası ...Qxd5–Qa5 veya ...Nf6 ile aktif gelişim arar.',
    captionEn: 'Scandinavian Defense: challenges e4 on move 1, aiming for active ...Bf5/...Bg4 piece play.',
  },
  {
    line: 'd4 d5 c4',
    shapes: [
      { orig: 'c4', dest: 'd5', brush: 'red' },
      { orig: 'e2', dest: 'e4', brush: 'blue' },
      { orig: 'd5', brush: 'yellow' },
    ],
    captionTr: 'Vezir Gambiti: c4 piyonu d5 merkez piyonunu saptırıp e4 ile tam merkez kurmayı hedefler.',
    captionEn: 'Queen’s Gambit: c4 deflects Black’s d5 pawn to build a strong central presence with e4.',
  },
  {
    line: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5',
    shapes: [
      { orig: 'g5', dest: 'f6', brush: 'red' },
      { orig: 'b2', dest: 'b4', brush: 'green' },
      { orig: 'b4', dest: 'b5', brush: 'green' },
      { orig: 'c6', brush: 'yellow' },
    ],
    captionTr: 'Carlsbad Yapısı: Beyaz b4–b5 azınlık saldırısıyla c6’da kalıcı piyon zayıflığı yaratmayı planlar.',
    captionEn: 'Carlsbad Structure: White plans the b4–b5 minority attack to create a lasting weakness on c6.',
  },
  {
    line: 'd4 d5 c4 c6',
    shapes: [
      { orig: 'c6', dest: 'd5', brush: 'green' },
      { orig: 'c8', dest: 'f5', brush: 'blue' },
      { orig: 'd5', dest: 'c4', brush: 'yellow' },
    ],
    captionTr: 'Slav Savunması: c6 piyonu d5’i korurken c8 filinin f5’e çıkış yolunu açık bırakır.',
    captionEn: 'Slav Defense: c6 reinforces d5 without blocking the c8 bishop’s path to f5.',
  },
  {
    line: 'd4 d5 Bf4',
    shapes: [
      { orig: 'f4', dest: 'c7', brush: 'green' },
      { orig: 'e2', dest: 'e3', brush: 'blue' },
      { orig: 'c2', dest: 'c3', brush: 'blue' },
      { orig: 'e5', brush: 'yellow' },
    ],
    captionTr: 'Londra Sistemi: Fil e3’ten önce dışarı çıkar; d4–e3–c3 piramidi kurulup e5 karesi kontrol edilir.',
    captionEn: 'London System: bishop develops outside the chain before e3, building the d4–e3–c3 pyramid targeting e5.',
  },
  {
    line: 'd4 Nf6 c4 e6 g3 d5 Bg2',
    shapes: [
      { orig: 'g2', dest: 'a8', brush: 'green' },
      { orig: 'g2', dest: 'd5', brush: 'red' },
      { orig: 'b7', brush: 'yellow' },
    ],
    captionTr: 'Katalan Açılışı: g2 fili tüm h1–a8 uzun çaprazından d5 ve b7 üzerinde sürekli baskı kurar.',
    captionEn: 'Catalan Opening: the g2 bishop exerts relentless long-diagonal pressure on d5 and b7.',
  },
  {
    line: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6',
    shapes: [
      { orig: 'e7', dest: 'e5', brush: 'green' },
      { orig: 'f7', dest: 'f5', brush: 'red' },
      { orig: 'g7', dest: 'b2', brush: 'yellow' },
      { orig: 'c4', dest: 'c5', brush: 'blue' },
    ],
    captionTr: 'Şah Hint Savunması: Siyah ...e5 ve ...f5 ile şah kanadından fırtına başlatır; Beyaz vezir kanadında c5 arar.',
    captionEn: 'King’s Indian Defense: Black aims for ...e5 and a kingside ...f5 storm while White attacks with c5.',
  },
  {
    line: 'd4 Nf6 c4 e6 Nc3 Bb4',
    shapes: [
      { orig: 'b4', dest: 'c3', brush: 'red' },
      { orig: 'c3', dest: 'e1', brush: 'red' },
      { orig: 'f6', dest: 'e4', brush: 'green' },
      { orig: 'e4', brush: 'yellow' },
    ],
    captionTr: 'Nimzo-Hint Savunması: Bb4 c3 atını açmaza alarak Beyazın e4 sürmesini engeller.',
    captionEn: 'Nimzo-Indian Defense: Bb4 pins the c3 knight to clamp down on the central e4 square.',
  },
  {
    line: 'd4 Nf6 c4 g6 Nc3 d5',
    shapes: [
      { orig: 'd5', dest: 'c4', brush: 'red' },
      { orig: 'f8', dest: 'g7', brush: 'green' },
      { orig: 'c7', dest: 'c5', brush: 'blue' },
      { orig: 'd4', brush: 'yellow' },
    ],
    captionTr: 'Grünfeld Savunması: Siyah merkeze taş ve piyonlarla (...Bg7, ...c5) uzaktan saldırır.',
    captionEn: 'Grünfeld Defense: Black allows a broad White center only to strike it from afar with ...Bg7 and ...c5.',
  },
  {
    line: 'd4 Nf6 c4 c5 d5',
    shapes: [
      { orig: 'b7', dest: 'b5', brush: 'green' },
      { orig: 'e4', dest: 'e5', brush: 'blue' },
      { orig: 'g7', dest: 'b2', brush: 'yellow' },
    ],
    captionTr: 'Benoni Yapısı: Siyah vezir kanadında ...b5 çoğunluğu, Beyaz merkezde e4–e5 kırışı için yarışır.',
    captionEn: 'Benoni Structure: asymmetric race between Black’s queenside ...b5 majority and White’s e4–e5 break.',
  },
  {
    line: 'd4 f5',
    shapes: [
      { orig: 'f5', dest: 'e4', brush: 'green' },
      { orig: 'e4', brush: 'yellow' },
      { orig: 'e8', dest: 'h5', brush: 'red' },
    ],
    captionTr: 'Hollanda Savunması: f5 piyonu e4’ü hemen kontrol eder; şah kanadı çaprazı (e8–h5) korunmalıdır.',
    captionEn: 'Dutch Defense: f5 fights for e4 immediately, while Black must watch the e8–h5 diagonal.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5',
    shapes: [
      { orig: 'e5', dest: 'd4', brush: 'green' },
      { orig: 'd4', dest: 'b3', brush: 'yellow' },
      { orig: 'c8', dest: 'e6', brush: 'blue' },
      { orig: 'f2', dest: 'f3', brush: 'red' },
    ],
    captionTr: 'Najdorf İngiliz Saldırısı: 6...e5! atı b3’e sürer; Siyah Be6–Be7–O-O–Nbd7 ve ...b5 ile uzun rok şahına karşı yarışır.',
    captionEn: 'Najdorf English Attack: 6...e5! kicks the knight to b3 while Black readies ...Be6, ...Be7, ...O-O, and ...b5.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6',
    shapes: [
      { orig: 'g5', dest: 'f6', brush: 'red' },
      { orig: 'e6', dest: 'd5', brush: 'green' },
      { orig: 'f8', dest: 'e7', brush: 'blue' },
      { orig: 'f2', dest: 'f4', brush: 'red' },
    ],
    captionTr: 'Najdorf 6.Bg5 Ana Hat: 6...e6! d5 karesini kapatır ve ...Be7–Qc7–Nbd7 ile açmazı sağlamca çözer.',
    captionEn: 'Najdorf 6.Bg5 Mainline: 6...e6! fortifies d5 and prepares ...Be7, ...Qc7, and ...Nbd7 to neutralize the pin.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5',
    shapes: [
      { orig: 'e5', dest: 'd4', brush: 'green' },
      { orig: 'd5', brush: 'yellow' },
      { orig: 'c8', dest: 'e6', brush: 'blue' },
      { orig: 'f2', dest: 'f4', brush: 'red' },
    ],
    captionTr: 'Najdorf Klasik 6.Be2: 6...e5! merkezde alan alır; Siyah Be6–Nbd7 ile d5’i tutup ...Rc8 ve ...d5 kırışı hazırlar.',
    captionEn: 'Najdorf Classical 6.Be2: 6...e5! claims space; Black fights for d5 with ...Be6 and ...Nbd7.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6',
    shapes: [
      { orig: 'c4', dest: 'f7', brush: 'red' },
      { orig: 'e6', dest: 'd5', brush: 'green' },
      { orig: 'b7', dest: 'b5', brush: 'green' },
      { orig: 'c8', dest: 'b7', brush: 'blue' },
    ],
    captionTr: 'Najdorf Fischer–Sozin: 6...e6! c4 filinin f7 çaprazını köreltir ve 7...b5! genişlemesini hazırlar.',
    captionEn: 'Najdorf Fischer–Sozin: 6...e6! blunts the c4 bishop and prepares a fast ...b5! queenside push.',
  },
  {
    line: 'e4 c5 Nf3 d6 Bb5+ Bd7',
    shapes: [
      { orig: 'b5', dest: 'd7', brush: 'yellow' },
      { orig: 'd8', dest: 'd7', brush: 'green' },
      { orig: 'g7', dest: 'g6', brush: 'blue' },
    ],
    captionTr: 'Moskova Varyantı: 3...Bd7! Beyazın aktif filini değişir; Qxd7 sonrası ...Nc6–g6–Bg7 ile akıcı oyun.',
    captionEn: 'Moscow Variation: 3...Bd7! trades off White’s active bishop, leading to smooth ...Qxd7, ...Nc6, and ...Bg7 play.',
  },
  {
    line: 'e4 c5 c3 Nf6',
    shapes: [
      { orig: 'f6', dest: 'e4', brush: 'green' },
      { orig: 'e4', dest: 'e5', brush: 'red' },
      { orig: 'c3', dest: 'd4', brush: 'yellow' },
    ],
    captionTr: 'Alapin Sicilya (2.c3): 2...Nf6! Beyazın tam d4+e4 merkezi kurmasına izin vermeden e4’e karşı saldırır.',
    captionEn: 'Sicilian Alapin (2.c3): 2...Nf6! strikes e4 at once so White cannot cruise into a free d4+e4 center.',
  },
  {
    line: 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5',
    shapes: [
      { orig: 'e5', dest: 'd4', brush: 'green' },
      { orig: 'd4', dest: 'b5', brush: 'red' },
      { orig: 'd5', brush: 'yellow' },
      { orig: 'f7', dest: 'f5', brush: 'blue' },
    ],
    captionTr: 'Sicilya Sveshnikov: 5...e5! atı kovup aktif taş oyunu ve ...f5 kırışı karşılığında d5 karesini dinamik biçimde bırakır.',
    captionEn: 'Sicilian Sveshnikov: 5...e5! accepts a dynamic d5 hole in exchange for fierce piece activity and ...f5.',
  },
  {
    line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3',
    shapes: [
      { orig: 'd1', dest: 'd2', brush: 'red' },
      { orig: 'g7', dest: 'a1', brush: 'green' },
      { orig: 'h2', dest: 'h4', brush: 'red' },
      { orig: 'a8', dest: 'c8', brush: 'green' },
    ],
    captionTr: 'Sicilya Ejderha Yugoslav Saldırısı: Beyaz Qd2–O-O-O–h4–Bh6 ile saldırırken Siyah ...O-O–Nc6–Rc8–Ne5–Nc4 ile karşı yarışır.',
    captionEn: 'Dragon Yugoslav Attack: White prepares Qd2–O-O-O–h4–Bh6 while Black counters along the c-file with ...Rc8 and ...Nc4.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4',
    shapes: [
      { orig: 'b4', dest: 'c5', brush: 'green' },
      { orig: 'c2', dest: 'c3', brush: 'blue' },
      { orig: 'd2', dest: 'd4', brush: 'green' },
      { orig: 'c1', dest: 'a3', brush: 'yellow' },
    ],
    captionTr: 'Evans Gambiti: b4 kanat piyonu feda edilerek c3–d4–O-O–Ba3 ile Siyah şaha karşı hız fırtınası açılır.',
    captionEn: 'Evans Gambit: sacrifices the b-pawn for explosive c3–d4–O-O–Ba3 tempos against Black’s uncastled king.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4',
    shapes: [
      { orig: 'a4', dest: 'b5', brush: 'green' },
      { orig: 'c4', dest: 'a2', brush: 'blue' },
      { orig: 'f1', dest: 'e1', brush: 'blue' },
      { orig: 'b1', dest: 'd2', brush: 'green' },
    ],
    captionTr: 'Giuoco Pianissimo (a4): ...b5 sürüşünü keser, İtalyan filine a2 yuvası açar ve Re1–Nbd2–f1–g3 manevrasına geçer.',
    captionEn: 'Giuoco Pianissimo (a4): stops ...b5, clears a2 for the Italian bishop, and starts the Re1–Nbd2–f1–g3 tour.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bb5 Nf6 d3',
    shapes: [
      { orig: 'd3', dest: 'e4', brush: 'green' },
      { orig: 'c2', dest: 'c3', brush: 'blue' },
      { orig: 'b5', dest: 'a4', brush: 'yellow' },
    ],
    captionTr: 'Anti-Berlin 4.d3: Kuru Berlin oyunsonundan kaçınıp vezirleri tahtada tutar; c3–O-O–Re1–d4 planı kurulur.',
    captionEn: 'Anti-Berlin 4.d3: sidesteps the dry Berlin endgame for a rich middlegame with c3, O-O, and Re1.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O a4',
    shapes: [
      { orig: 'a4', dest: 'b5', brush: 'green' },
      { orig: 'd7', dest: 'd5', brush: 'red' },
      { orig: 'a1', dest: 'a8', brush: 'blue' },
    ],
    captionTr: 'Anti-Marshall 8.a4!: Siyahın tehlikeli 8...d5 Marshall Gambiti’ni başlamadan söndürür ve a dikeyini açar.',
    captionEn: 'Anti-Marshall 8.a4!: sidesteps the fierce 8...d5 Marshall Attack while immediately pressuring b5.',
  },
  {
    line: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 Nbd7 Qc2',
    shapes: [
      { orig: 'b2', dest: 'b4', brush: 'green' },
      { orig: 'b4', dest: 'b5', brush: 'green' },
      { orig: 'c2', dest: 'h7', brush: 'blue' },
      { orig: 'c6', brush: 'yellow' },
    ],
    captionTr: 'Karlsbad Azınlık Hücumu Tabiyası: Qc2 + Bd3 hem ...Bf5’i durdurur hem Rab1 + b4–b5 azınlık hücumunu başlatır.',
    captionEn: 'Carlsbad Minority Attack Tabiya: Qc2 + Bd3 stops ...Bf5 and sets up Rab1 + b4–b5 against c6.',
  },
  {
    line: 'd4 d5 c4 dxc4 Nf3 Nf6 e3',
    shapes: [
      { orig: 'f1', dest: 'c4', brush: 'green' },
      { orig: 'b7', dest: 'b5', brush: 'red' },
      { orig: 'a2', dest: 'a4', brush: 'blue' },
    ],
    captionTr: 'QGA (4.e3): Beyaz c4’ü rahatça geri alır; Siyah ...b5 ile piyonu korumaya çalışırsa a4! vezir kanadını parçalar.',
    captionEn: 'QGA (4.e3): smoothly regains c4; any greedy ...b5 attempt gets crushed by a4!.',
  },
  {
    line: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5',
    shapes: [
      { orig: 'a4', dest: 'b5', brush: 'red' },
      { orig: 'f5', dest: 'e4', brush: 'green' },
      { orig: 'f8', dest: 'b4', brush: 'blue' },
    ],
    captionTr: 'Ana Slav (5...Bf5!): Önce ...dxc4 alınıp b7 tuzağı önlendi; şimdi fil dışarıda, sırada ...e6 ve ...Bb4!',
    captionEn: 'Main Slav (5...Bf5!): after 4...dxc4 prevented Qb3 tricks, the bishop escapes cleanly to dominate e4.',
  },
  {
    line: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5',
    shapes: [
      { orig: 'b5', dest: 'c4', brush: 'green' },
      { orig: 'c8', dest: 'b7', brush: 'green' },
      { orig: 'c6', dest: 'c5', brush: 'blue' },
    ],
    captionTr: 'Yarı-Slav Meran: Beyaz Bd3 oynadıktan sonra ...dxc4 + ...b5! çift tempo kazanır ve ...Bb7 + ...c5! fırtınasını açar.',
    captionEn: 'Semi-Slav Meran: capturing after Bd3 lets ...dxc4 and ...b5! gain two tempi and unleash ...Bb7 + ...c5!.',
  },
  {
    line: 'e4 c6 d4 d5 e5 Bf5 h4 h5',
    shapes: [
      { orig: 'f5', dest: 'h7', brush: 'blue' },
      { orig: 'h5', dest: 'g4', brush: 'green' },
      { orig: 'c6', dest: 'c5', brush: 'green' },
    ],
    captionTr: 'Caro-Kann Tal Savunması (4...h5!): g4 tuzağını anında durdurur ve f5 filine kalıcı h7 sığınağı açar.',
    captionEn: 'Caro-Kann Tal Counter (4...h5!): stops g4 cold and guarantees the f5 bishop a safe h7 retreat.',
  },
  {
    line: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5',
    shapes: [
      { orig: 'f5', dest: 'e4', brush: 'green' },
      { orig: 'f5', dest: 'g6', brush: 'blue' },
      { orig: 'h2', dest: 'h4', brush: 'red' },
    ],
    captionTr: 'Klasik Caro-Kann (4...Bf5!): Tempo ile fil gelişir; Ng3 Bg6 h4 gelince mutlaka ...h6! ile h7 kaçışı açılır.',
    captionEn: 'Classical Caro-Kann (4...Bf5!): develops with tempo; remember ...h6! when White pushes h4 against Bg6.',
  },
  {
    line: 'e4 c6 d4 d5 f3 dxe4 fxe4 e5',
    shapes: [
      { orig: 'e5', dest: 'd4', brush: 'green' },
      { orig: 'd8', dest: 'h4', brush: 'green' },
      { orig: 'h4', dest: 'e1', brush: 'yellow' },
    ],
    captionTr: 'Caro-Kann Fantezi’ye Karşı 4...e5!: Zayıflayan e1–h4 çaprazını (...Qh4+ tehdidiyle) ve d4’ü anında cezalandırır!',
    captionEn: 'Punishing the Fantasy (4...e5!): strikes d4 immediately while threatening ...Qh4+ along the weakened diagonal!',
  },
  {
    line: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6',
    shapes: [
      { orig: 'b6', dest: 'd4', brush: 'green' },
      { orig: 'b6', dest: 'b2', brush: 'green' },
      { orig: 'c6', dest: 'd4', brush: 'blue' },
      { orig: 'd4', brush: 'yellow' },
    ],
    captionTr: 'Fransız İlerleme d4 Kuşatması (5...Qb6!): Hem d4’e 3. saldırgan hem b2’ye baskı (c1 filini eve hapseder!).',
    captionEn: 'French Advance Siege (5...Qb6!): piles a third attacker onto d4 while tying down White’s c1 bishop to b2!',
  },
  {
    line: 'e4 e6 d4 d5 Nc3 Bb4',
    shapes: [
      { orig: 'b4', dest: 'e1', brush: 'green' },
      { orig: 'd5', dest: 'e4', brush: 'green' },
      { orig: 'c7', dest: 'c5', brush: 'blue' },
    ],
    captionTr: 'Fransız Winawer (3...Bb4!): e4 savunucusunu açmaza alır; 4.e5 c5 5.a3 Bxc3+ 6.bxc3 ile Beyazın c piyonlarını bozar.',
    captionEn: 'French Winawer (3...Bb4!): pins the defender of e4 and prepares ...c5 and ...Bxc3+ to double White’s c-pawns.',
  },
  {
    line: 'e4 e6 d4 d5 Nd2 c5',
    shapes: [
      { orig: 'c5', dest: 'd4', brush: 'green' },
      { orig: 'd8', dest: 'd5', brush: 'blue' },
      { orig: 'c8', dest: 'g4', brush: 'blue' },
    ],
    captionTr: 'Fransız Tarrasch (3...c5!): d2 atı d5’e baskı yapmadığı için Siyah hemen merkezi açıp c8 filini özgürleştirir.',
    captionEn: 'French Tarrasch (3...c5!): immediately challenges the center while White’s d2 knight blocks the c1 bishop.',
  },
  {
    line: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',
    shapes: [
      { orig: 'f7', dest: 'f5', brush: 'green' },
      { orig: 'f5', dest: 'f4', brush: 'green' },
      { orig: 'c4', dest: 'c5', brush: 'red' },
      { orig: 'e7', dest: 'g6', brush: 'blue' },
    ],
    captionTr: 'Şah Hint Mar del Plata: d5 merkezi kilitledi! Beyaz c5’le vezir kanadında, Siyah ...Nd7–f5–f4–g5 ile şah kanadında yarışır!',
    captionEn: 'KID Mar del Plata: classic opposite-wing race—White pushes c5 while Black storms the king with ...f5–f4–g5!',
  },
  {
    line: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5',
    shapes: [
      { orig: 'c5', dest: 'd4', brush: 'green' },
      { orig: 'e7', dest: 'e6', brush: 'blue' },
      { orig: 'f8', dest: 'e8', brush: 'green' },
    ],
    captionTr: 'Şah Hint Dört Piyon’a Karşı (6...c5!): Beyaz rok atmadan aşırı uzamış merkezi 6...c5! ve 7...e6! ile parçala.',
    captionEn: 'Countering the KID Four Pawns (6...c5!): rip open White’s overextended center before White castles!',
  },
  {
    line: 'd4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6 Bg3',
    shapes: [
      { orig: 'h2', dest: 'g3', brush: 'green' },
      { orig: 'h1', dest: 'h8', brush: 'green' },
      { orig: 'g1', dest: 'f3', brush: 'blue' },
    ],
    captionTr: 'Londra Sistemi (Bg3!): ...Bd6’ya karşı fili kendin değişme — bırak Siyah alsın ki hxg3 ile h dikeyi kalene açılsın!',
    captionEn: 'London System (Bg3!): invite ...Bxg3 hxg3 to open the h-file for White’s rook before leaping Ne5!',
  },
  {
    line: 'd4 d5 Nc3 Nf6 Bf4',
    shapes: [
      { orig: 'c3', dest: 'b5', brush: 'green' },
      { orig: 'f4', dest: 'c7', brush: 'green' },
      { orig: 'c7', brush: 'yellow' },
    ],
    captionTr: 'Jobava Londra: Siyah ...a6 oynamazsa 4.Nb5! ile c7 karesine çifte saldırı tehdidi doğar.',
    captionEn: 'Jobava London: threatens an immediate 4.Nb5! fork on c7 unless Black spends time on ...a6.',
  },
  {
    line: 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2',
    shapes: [
      { orig: 'c2', dest: 'c4', brush: 'green' },
      { orig: 'g2', dest: 'b7', brush: 'green' },
      { orig: 'a2', dest: 'a4', brush: 'blue' },
    ],
    captionTr: 'Açık Katalan (7.Qc2!): c4 piyonunu geri isterken g2 ejderha fili b7–a8 çaprazına sürekli baskı uygular.',
    captionEn: 'Open Catalan (7.Qc2!): calmly regains c4 while the g2 bishop rules the entire h1–a8 diagonal.',
  },
  {
    line: 'e4 e5 Nc3 Nf6 f4 d5',
    shapes: [
      { orig: 'f4', dest: 'e5', brush: 'green' },
      { orig: 'd5', dest: 'e4', brush: 'red' },
      { orig: 'e5', brush: 'yellow' },
    ],
    captionTr: 'Viyana Gambiti (3.f4 d5!): Siyahın e5’teki merkeze karşı en keskin yanıtı; Beyaz f4’le e5’i düşürüp f hattını açmak ister.',
    captionEn: 'Vienna Gambit (3.f4 d5!): Black’s sharpest counterpunch in the center against White’s plan to crack open the f-file.',
  },
  {
    line: 'e4 e5 Nc3 Nf6 Bc4 Nxe4 Qh5 Nd6 Bb3',
    shapes: [
      { orig: 'h5', dest: 'f7', brush: 'red' },
      { orig: 'h5', dest: 'e5', brush: 'red' },
      { orig: 'b3', dest: 'f7', brush: 'green' },
    ],
    captionTr: 'Viyana Kopya Varyantı (5.Qh5 Nd6 6.Bb3): Beyaz vezir ve fil aynı anda f7’ye nişan alırken e5 piyonu da baskı altındadır.',
    captionEn: 'Vienna Copycat (5.Qh5 Nd6 6.Bb3): queen and bishop zero in on f7 while keeping pressure on the e5 pawn.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5',
    shapes: [
      { orig: 'c5', dest: 'd4', brush: 'red' },
      { orig: 'c1', dest: 'e3', brush: 'green' },
      { orig: 'c2', dest: 'c3', brush: 'blue' },
    ],
    captionTr: 'İskoç Klasik (4...Bc5): d4’teki ata doğrudan baskı kurar; Beyaz Be3 veya Nb3 ile karşılık verip merkez üstünlüğünü korur.',
    captionEn: 'Scotch Classical (4...Bc5): attacks the d4 knight directly; White answers with Be3 or Nb3 to keep central control.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5',
    shapes: [
      { orig: 'e5', dest: 'f6', brush: 'red' },
      { orig: 'd8', dest: 'e7', brush: 'yellow' },
      { orig: 'f1', dest: 'd3', brush: 'green' },
    ],
    captionTr: 'İskoç Mieses (6.e5!): Siyah atı kovalar; Siyah genellikle 6...Qe7 açmazıyla karşı koyarken Beyaz gelişim temposu kazanır.',
    captionEn: 'Scotch Mieses (6.e5!): drives the knight away; Black counters with the 6...Qe7 pin while White builds a lead in space.',
  },
  {
    line: 'e4 e5 Nf3 Nc6 d4 exd4 Bc4',
    shapes: [
      { orig: 'c4', dest: 'f7', brush: 'green' },
      { orig: 'e1', dest: 'g1', brush: 'blue' },
      { orig: 'c2', dest: 'c3', brush: 'green' },
    ],
    captionTr: 'İskoç Gambiti (4.Bc4): d4’ü hemen almak yerine hızlı gelişim ve f7 baskısına oynar; rok ve c3–d4 dalgası hazırdır.',
    captionEn: 'Scotch Gambit (4.Bc4): sacrifices a quick recapture for rapid development, f7 pressure, castling, and a c3–d4 push.',
  },
  {
    line: 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5',
    shapes: [
      { orig: 'b4', dest: 'c3', brush: 'red' },
      { orig: 'd3', dest: 'h7', brush: 'green' },
      { orig: 'e3', dest: 'e4', brush: 'blue' },
    ],
    captionTr: 'Nimzo-Hint Rubinstein (4.e3 O-O 5.Bd3 d5): Siyah d5 ile e4’ü frenlerken Beyaz sakin gelişim ve ilerdeki e4 kırışına hazırlanır.',
    captionEn: 'Nimzo-Indian Rubinstein (4.e3 O-O 5.Bd3 d5): Black clamps down on e4 while White prepares smooth development and an eventual e4 break.',
  },
  {
    line: 'd4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5',
    shapes: [
      { orig: 'c5', dest: 'd4', brush: 'red' },
      { orig: 'c3', brush: 'yellow' },
      { orig: 'f2', dest: 'f3', brush: 'green' },
    ],
    captionTr: 'Nimzo-Hint Sämisch (4.a3 Bxc3+ 5.bxc3 c5): Beyaz fil çifti ve kalın merkez alır, Siyah ise duble c4/c3 piyonlarına yüklenir.',
    captionEn: 'Nimzo-Indian Sämisch (4.a3 Bxc3+ 5.bxc3 c5): White gets the bishop pair and a broad center while Black targets the doubled c-pawns.',
  },
  {
    line: 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3',
    shapes: [
      { orig: 'c3', dest: 'g7', brush: 'green' },
      { orig: 'b7', dest: 'b6', brush: 'yellow' },
      { orig: 'c1', dest: 'g5', brush: 'blue' },
    ],
    captionTr: 'Nimzo-Hint Klasik (4.Qc2): Beyaz piyon yapısını bozmadan fil çiftini alır; c3’teki vezir uzun çaprazı ve c hattını kontrol eder.',
    captionEn: 'Nimzo-Indian Classical (4.Qc2): White keeps intact pawns with the bishop pair while the queen on c3 eyes the long diagonal.',
  },
  {
    line: 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7',
    shapes: [
      { orig: 'g7', dest: 'd4', brush: 'red' },
      { orig: 'c7', dest: 'c5', brush: 'red' },
      { orig: 'e4', brush: 'green' },
    ],
    captionTr: 'Grünfeld Değişim (4.cxd5 Nxd5 5.e4): Beyaz dev merkezi ele geçirir; Siyah Bg7 ve ...c5! ile d4 üssünü hedefe koyar.',
    captionEn: 'Grünfeld Exchange (4.cxd5 Nxd5 5.e4): White builds a huge center and Black immediately targets d4 with Bg7 and ...c5!',
  },
  {
    line: 'd4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4 Qxc4 O-O e4',
    shapes: [
      { orig: 'e4', brush: 'green' },
      { orig: 'c4', dest: 'f7', brush: 'green' },
      { orig: 'c8', dest: 'g4', brush: 'red' },
    ],
    captionTr: 'Grünfeld Rus Sistemi (5.Qb3): Beyaz d4’ü korurken merkezde e4’ü kurar; Siyah aktif taş oyunu ve d4/e4 baskısıyla yanıt verir.',
    captionEn: 'Grünfeld Russian System (5.Qb3): White secures d4 and installs e4; Black fights back dynamically against the central pawns.',
  },
];

let curatedMapCache: Map<string, Omit<CuratedArrowEntry, 'line'>> | null = null;

function fenKey4(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

function getCuratedMap(): Map<string, Omit<CuratedArrowEntry, 'line'>> {
  if (curatedMapCache) return curatedMapCache;
  const map = new Map<string, Omit<CuratedArrowEntry, 'line'>>();
  for (const spec of CURATED_ARROW_SPECS) {
    try {
      const chess = new Chess();
      for (const san of spec.line.split(/\s+/).filter(Boolean)) {
        chess.move(san);
      }
      map.set(fenKey4(chess.fen()), {
        shapes: spec.shapes,
        captionTr: spec.captionTr,
        captionEn: spec.captionEn,
      });
    } catch {
      // ignore invalid spec
    }
  }
  curatedMapCache = map;
  return map;
}

const CENTER_SQUARES = new Set<string>(['d4', 'e4', 'd5', 'e5']);

/**
 * Generates dynamic educational arrows for any opening move when no curated entry matches.
 * Shows the piece's central control, enemy targets attacked from the destination square, or castling/rook file.
 */
function computeDynamicMoveArrows(
  beforeFen: string | undefined,
  san: string | undefined,
  afterFen: string
): OpeningArrowResult {
  if (!beforeFen || !san) return { shapes: [] };
  try {
    const pre = new Chess(beforeFen);
    const mv = pre.move(san);
    if (!mv) return { shapes: [] };

    const post = new Chess(afterFen);
    const moverColor = mv.color;
    const oppColor = moverColor === 'w' ? 'b' : 'w';
    const shapes: OpeningArrowShape[] = [];

    // 1. Castling: highlight king safety & rook activation
    if (mv.flags.includes('k') || mv.flags.includes('q')) {
      const rookDest = mv.flags.includes('k') ? (moverColor === 'w' ? 'f1' : 'f8') : (moverColor === 'w' ? 'd1' : 'd8');
      const rookTarget = mv.flags.includes('k') ? (moverColor === 'w' ? 'e1' : 'e8') : (moverColor === 'w' ? 'd4' : 'd5');
      shapes.push({ orig: mv.to, brush: 'green' });
      shapes.push({ orig: rookDest, dest: rookTarget, brush: 'blue' });
      return {
        shapes,
        captionTr: 'Rok şahı güvenceye alır ve kaleyi merkez hatlarına bağlar.',
        captionEn: 'Castling safeguards the king and brings the rook toward the central files.',
      };
    }

    // 2. Find squares attacked by the moved piece on `mv.to`
    // Temporarily flip turn in post FEN to ask chess.js what `mv.to` attacks/targets
    const parts = afterFen.split(' ');
    parts[1] = moverColor;
    parts[3] = '-';
    let attackedCenter: string[] = [];
    let attackedEnemies: Array<{ sq: string; val: number }> = [];
    const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 10 };

    try {
      const probe = new Chess(parts.join(' '));
      const pseudoMoves = probe.moves({ square: mv.to as Square, verbose: true });
      for (const pm of pseudoMoves) {
        if (pm.captured) {
          attackedEnemies.push({ sq: pm.to, val: VAL[pm.captured] ?? 1 });
        } else if (CENTER_SQUARES.has(pm.to)) {
          attackedCenter.push(pm.to);
        }
      }
      // For pawns, diagonal control squares even if empty
      if (mv.piece === 'p') {
        const fileIdx = mv.to.charCodeAt(0) - 97;
        const rank = Number(mv.to[1]);
        const nextRank = moverColor === 'w' ? rank + 1 : rank - 1;
        if (nextRank >= 1 && nextRank <= 8) {
          for (const df of [-1, 1]) {
            const nf = fileIdx + df;
            if (nf >= 0 && nf <= 7) {
              const sq = `${String.fromCharCode(97 + nf)}${nextRank}`;
              const occ = post.get(sq as Square);
              if (occ && occ.color === oppColor) {
                attackedEnemies.push({ sq, val: VAL[occ.type] ?? 1 });
              } else if (CENTER_SQUARES.has(sq)) {
                attackedCenter.push(sq);
              }
            }
          }
        }
      }
    } catch {
      // ignore invalid flipped probe (e.g. opponent king already in check)
    }

    attackedEnemies.sort((a, b) => b.val - a.val);
    const seen = new Set<string>();
    for (const enemy of attackedEnemies.slice(0, 2)) {
      if (seen.has(enemy.sq)) continue;
      seen.add(enemy.sq);
      shapes.push({ orig: mv.to, dest: enemy.sq, brush: 'red' });
    }
    for (const cSq of attackedCenter.slice(0, 2)) {
      if (seen.has(cSq)) continue;
      seen.add(cSq);
      shapes.push({ orig: mv.to, dest: cSq, brush: 'green' });
    }

    if (shapes.length === 0) {
      shapes.push({ orig: mv.from, dest: mv.to, brush: 'blue' });
    }

    return {
      shapes,
      captionTr:
        attackedEnemies.length > 0
          ? `${mv.san} doğrudan rakip hedefe (${attackedEnemies[0].sq}) baskı kurar.`
          : attackedCenter.length > 0
            ? `${mv.san} merkez kontrolünü (${attackedCenter.join(', ')}) güçlendirir.`
            : undefined,
      captionEn:
        attackedEnemies.length > 0
          ? `${mv.san} puts direct pressure on ${attackedEnemies[0].sq}.`
          : attackedCenter.length > 0
            ? `${mv.san} strengthens central control over ${attackedCenter.join(', ')}.`
            : undefined,
    };
  } catch {
    return { shapes: [] };
  }
}

/**
 * Returns educational board arrows & highlights explaining the strategic idea of an opening position.
 */
export function getOpeningTeachingArrows(
  beforeFen: string | undefined,
  san: string | undefined,
  afterFen: string
): OpeningArrowResult {
  const curated = getCuratedMap().get(fenKey4(afterFen));
  if (curated) {
    return {
      shapes: curated.shapes,
      captionTr: curated.captionTr,
      captionEn: curated.captionEn,
    };
  }
  return computeDynamicMoveArrows(beforeFen, san, afterFen);
}

export function getCuratedOpeningArrowCount(): number {
  return getCuratedMap().size;
}

/**
 * Generates red/yellow opponent reply arrows from the top continuations in the current Explorer position,
 * skipping arrows that already overlap with existing plan shapes.
 */
export function getOpponentThreatArrows(
  candidateUcis: Array<{ uci: string; san: string }>,
  existingShapes: OpeningArrowShape[] = []
): OpeningArrowShape[] {
  const existingKeys = new Set(existingShapes.map((s) => `${s.orig}-${s.dest ?? ''}`));
  const out: OpeningArrowShape[] = [];
  const brushes: OpeningArrowBrush[] = ['red', 'yellow'];

  for (const cand of candidateUcis) {
    if (out.length >= 2) break;
    if (!cand.uci || cand.uci.length < 4) continue;
    const orig = cand.uci.slice(0, 2);
    const dest = cand.uci.slice(2, 4);
    if (existingKeys.has(`${orig}-${dest}`)) continue;
    existingKeys.add(`${orig}-${dest}`);
    out.push({ orig, dest, brush: brushes[out.length] });
  }
  return out;
}

