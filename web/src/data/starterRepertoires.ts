import { importMultiPgnIntoRepertoire } from '../utils/repertoire.ts';
import type { RepertoireEntry } from '../storage/idb.ts';

export interface StarterRepertoirePack {
  id: string;
  color: 'w' | 'b';
  eco: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  folderTr: string;
  folderEn: string;
  /** Mainline SAN sequence for 1-click guided visual tour in the Opening Explorer */
  previewLine: string;
  pgnTr: string;
  pgnEn: string;
}

export const STARTER_REPERTOIRE_PACKS: StarterRepertoirePack[] = [
  // =========================================================================
  // WHITE REPERTOIRE PACKS (8)
  // =========================================================================
  {
    id: 'starter_italian_w',
    color: 'w',
    eco: 'C50',
    titleTr: 'İtalyan Açılışı (Beyaz)',
    titleEn: 'Italian Game (White)',
    descTr: 'Giuoco Pianissimo (c3-d3), İki At Savunması ve Evans Gambiti fikirleri — oklarla görsel anlatım.',
    descEn: 'Giuoco Pianissimo (c3-d3), Two Knights Defense, and Evans Gambit ideas with visual arrows.',
    folderTr: 'İtalyan',
    folderEn: 'Italian',
    previewLine: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4 Ba7 Re1',
    pgnTr: `[Event "İtalyan — Giuoco Pianissimo"]
[Opening "C54 Italian Game: Giuoco Pianissimo"]

1. e4 { [%cal Ge4d5,Ge4f5,Bf1c4] Merkezi kontrol et ve fil/vezir yolunu aç. } e5 2. Nf3 { [%cal Rf3e5,Gf3d4] e5 piyonuna saldırarak geliş. } Nc6 3. Bc4 { [%cal Rc4f7,Gc2c3,Gd2d4] [%csl Rf7] f7 zayıf karesini hedef al ve kısa rok yolunu aç. } Bc5 4. c3 { [%cal Gc3d4,Gd2d4,Yd4c5] d4 merkez kırışını ve a4–b4 esnekliğini hazırla. } Nf6 5. d3 { [%cal Gd3e4,Bb1d2] Merkez piyonunu sağlam tut; rok ve Nbd2–f1–g3 manevrasına hazırlan. } d6 6. O-O { [%cal Bf1e1] Şahı güvenceye al ve e-hattını kaleye hazırla. } a6 7. a4 { [%cal Ga4b5,Bc4a2] ...b5 hamlesini sınırla ve file a2 kaçış karesi aç. } Ba7 8. Re1 { [%cal Be1e4,Bd2f1] e4 piyonunu aşırı koru ve f1 karesini at manevrasına aç. } *

[Event "İtalyan — İki At Savunması"]
[Opening "C55 Italian Game: Two Knights Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 { [%cal Gd3e4,Bc1g5] Keskin 4.Ng5 yerine sağlam gelişim ve merkez hakimiyeti. } Bc5 5. c3 { [%cal Gc3d4,Gd3d4] d4 kırışını ve b4 alanını esnek tut. } d6 6. O-O { [%cal Bf1e1] Şah güvenliği tamam; şimdi merkezde d4 veya c4–b4 planı. } *

[Event "İtalyan — Evans Gambiti"]
[Opening "C51 Italian Game: Evans Gambit"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 { [%cal Rb4c5,Gc2c3,Gd2d4] [%csl Rc5] Fil temposuyla piyon feda edip c3–d4 fırtınasını başlat! } Bxb4 5. c3 { [%cal Rc3b4,Gd2d4] Fili tekrar kovala ve d4 ile tam merkezi ele geçir. } Ba5 6. d4 { [%cal Gd4e5,Bc1a3] Merkez açılırken gelişim üstünlüğü ve f7 baskısı büyüyor. } *`,
    pgnEn: `[Event "Italian — Giuoco Pianissimo"]
[Opening "C54 Italian Game: Giuoco Pianissimo"]

1. e4 { [%cal Ge4d5,Ge4f5,Bf1c4] Claim the center and open diagonals for bishop and queen. } e5 2. Nf3 { [%cal Rf3e5,Gf3d4] Develop with tempo against e5. } Nc6 3. Bc4 { [%cal Rc4f7,Gc2c3,Gd2d4] [%csl Rf7] Target the sensitive f7 square and clear the kingside. } Bc5 4. c3 { [%cal Gc3d4,Gd2d4,Yd4c5] Prepare the d4 push and flexible queenside play. } Nf6 5. d3 { [%cal Gd3e4,Bb1d2] Solidify e4 and prepare O-O plus the Nbd2–f1–g3 maneuver. } d6 6. O-O { [%cal Bf1e1] Castle early and prepare Re1. } a6 7. a4 { [%cal Ga4b5,Bc4a2] Restrain ...b5 and create an a2 retreat for the bishop. } Ba7 8. Re1 { [%cal Be1e4,Bd2f1] Overprotect e4 and vacate f1 for the knight. } *

[Event "Italian — Two Knights"]
[Opening "C55 Italian Game: Two Knights Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 { [%cal Gd3e4,Bc1g5] Solid classical development avoiding murky gambits. } Bc5 5. c3 { [%cal Gc3d4,Gd3d4] Keep d4 and queenside expansion ready. } d6 6. O-O { [%cal Bf1e1] King is safe; next prepare d4 or queenside space. } *

[Event "Italian — Evans Gambit"]
[Opening "C51 Italian Game: Evans Gambit"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 { [%cal Rb4c5,Gc2c3,Gd2d4] [%csl Rc5] Sacrifice a flank pawn to gain massive tempo with c3 and d4! } Bxb4 5. c3 { [%cal Rc3b4,Gd2d4] Chase the bishop again and seize the center. } Ba5 6. d4 { [%cal Gd4e5,Bc1a3] Open lines rapidly with a huge lead in development. } *`,
  },
  {
    id: 'starter_ruy_lopez_w',
    color: 'w',
    eco: 'C84',
    titleTr: 'İspanyol Açılışı — Ruy Lopez (Beyaz)',
    titleEn: 'Ruy Lopez — Spanish Game (White)',
    descTr: 'Morphy Savunması (a6–Ba4), Berlin duvarı ve Kapalı İspanyol c3–d4 stratejisi.',
    descEn: 'Morphy Defense (a6–Ba4), Berlin wall, and Closed Spanish c3–d4 strategic squeeze.',
    folderTr: 'İspanyol',
    folderEn: 'Ruy Lopez',
    previewLine: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3',
    pgnTr: `[Event "İspanyol — Kapalı Ana Hat"]
[Opening "C84 Ruy Lopez: Closed Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 { [%cal Yb5c6,Bc6e5,Rf3e5] e5 piyonunu koruyan c6 atına baskı kurarak stratejik gerilim başlat. } a6 4. Ba4 { [%cal Ba4c6,Rc6e5] Gerginliği koru ve fili b3–a2 çaprazına sakla. } Nf6 5. O-O { [%cal Bf1e1,Gc2c3] Şahı güvenceye al; e4 alınırsa Re1 ile güçlü merkez inisiyatifi doğar. } Be7 6. Re1 { [%cal Be1e4,Rf3e5] e4'ü koruyarak artık Bxc6 ve Nxe5 tehdidini gerçek kıl! } b5 7. Bb3 { [%cal Rb3f7,Gc2c3,Gd2d4] İspanyol fili a2–g8 çaprazına yerleşti; şimdi c3–d4 zamanı. } d6 8. c3 { [%cal Gc3d4,Gd2d4,Bb3c2] d4 sürüşünü hazırla ve fil için c2 yuvası aç. } O-O 9. h3 { [%cal Gh3g4,Gd2d4] ...Bg4 açmazını önle, sonra d4 ve Nbd2–f1–g3 ile oyna. } *

[Event "İspanyol — Berlin'e Karşı d3"]
[Opening "C65 Ruy Lopez: Berlin Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. d3 { [%cal Gd3e4,Gc2c3,Bb1d2] Berlin oyunsonu yerine canlı orta oyun: e4 sağlam, c3–Re1–Nbd2 planı. } Bc5 5. c3 { [%cal Gc3d4,Bb5a4] d4 kırışına ve Ba4–c2 çekilişine hazırlan. } O-O 6. O-O { [%cal Bf1e1,Gd3d4] Şah güvenliği tamam; Re1 ve d4 ile merkezi aç. } *`,
    pgnEn: `[Event "Ruy Lopez — Closed Main Line"]
[Opening "C84 Ruy Lopez: Closed Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 { [%cal Yb5c6,Bc6e5,Rf3e5] Pressure the c6 knight defending Black's e5 center pawn. } a6 4. Ba4 { [%cal Ba4c6,Rc6e5] Maintain the tension and preserve the Spanish bishop. } Nf6 5. O-O { [%cal Bf1e1,Gc2c3] Castle early; if Black grabs e4, Re1 yields strong central initiative. } Be7 6. Re1 { [%cal Be1e4,Rf3e5] Defend e4 so Bxc6 followed by Nxe5 becomes a real threat! } b5 7. Bb3 { [%cal Rb3f7,Gc2c3,Gd2d4] Place the Spanish bishop on the active a2–g8 diagonal. } d6 8. c3 { [%cal Gc3d4,Gd2d4,Bb3c2] Prepare d4 and create the c2 shelter for the bishop. } O-O 9. h3 { [%cal Gh3g4,Gd2d4] Prevent ...Bg4 pins before launching d4 and Nbd2–f1–g3. } *

[Event "Ruy Lopez — Anti-Berlin 4.d3"]
[Opening "C65 Ruy Lopez: Berlin Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. d3 { [%cal Gd3e4,Gc2c3,Bb1d2] Sidestep the Berlin endgame and steer into a rich middlegame. } Bc5 5. c3 { [%cal Gc3d4,Bb5a4] Prepare d4 and a safe retreat on a4–c2. } O-O 6. O-O { [%cal Bf1e1,Gd3d4] Secure the king and prepare Re1 followed by d4. } *`,
  },
  {
    id: 'starter_scotch_w',
    color: 'w',
    eco: 'C45',
    titleTr: 'İskoç Açılışı (Beyaz)',
    titleEn: 'Scotch Game (White)',
    descTr: 'Erken 3.d4 ile açık merkez, hızlı taş gelişimi ve ...Bc5 / ...Nf6 ana hatları.',
    descEn: 'Early 3.d4 central strike for open lines, rapid piece play vs ...Bc5 and ...Nf6.',
    folderTr: 'İskoç',
    folderEn: 'Scotch',
    previewLine: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4',
    pgnTr: `[Event "İskoç — Schmidt Varyantı (4...Nf6)"]
[Opening "C45 Scotch Game: Schmidt Variation"]

1. e4 e5 2. Nf3 Nc6 3. d4 { [%cal Rd4e5,Bc1f4] Merkezi hemen aç ve e5 piyonunu sorgula! } exd4 4. Nxd4 { [%cal Gd4c6,Gd4e6,Ge4e5] Merkezde güçlü at ve açık d-hattı. } Nf6 5. Nxc6 { [%cal Yc6b7,Ge4e5] Siyahın piyon yapısını boz ve e5 sürüşünü hazırla. } bxc6 6. e5 { [%cal Re5f6] [%csl Rf6] Atı tempoyla sür ve alan avantajı kazan! } Qe7 7. Qe2 { [%cal Be2e5] e5 piyonunu koruyup atı rahatsız etmeye devam et. } Nd5 8. c4 { [%cal Rc4d5,Bb1c3] d5 atını merkezden kov ve c3–g3–Bg2 ile geliş. } *

[Event "İskoç — Klasik Varyant (4...Bc5)"]
[Opening "C45 Scotch Game: Classical Variation"]

1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 { [%cal Be3c5,Be3d4] d4 atını destekle ve c5 filine karşı koy. } Qf6 6. c3 { [%cal Gc3d4,Bf1c4] d4 karesini betonla; ardından Bc4 veya f4 ile aktif gelişim. } Nge7 7. Bc4 { [%cal Rc4f7,Ge1g1] f7 çaprazına çık ve kısa roka hazırlan. } *`,
    pgnEn: `[Event "Scotch — Schmidt Variation (4...Nf6)"]
[Opening "C45 Scotch Game: Schmidt Variation"]

1. e4 e5 2. Nf3 Nc6 3. d4 { [%cal Rd4e5,Bc1f4] Strike the center immediately and challenge e5! } exd4 4. Nxd4 { [%cal Gd4c6,Gd4e6,Ge4e5] Centralize the knight with an open d-file. } Nf6 5. Nxc6 { [%cal Yc6b7,Ge4e5] Double Black's c-pawns and prepare e5. } bxc6 6. e5 { [%cal Re5f6] [%csl Rf6] Gain space with tempo against the f6 knight! } Qe7 7. Qe2 { [%cal Be2e5] Defend e5 and keep the pin pressure on the e-file. } Nd5 8. c4 { [%cal Rc4d5,Bb1c3] Kick the d5 knight and follow with Nc3 and g3–Bg2. } *

[Event "Scotch — Classical Variation (4...Bc5)"]
[Opening "C45 Scotch Game: Classical Variation"]

1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 { [%cal Be3c5,Be3d4] Reinforce d4 and challenge the c5 bishop. } Qf6 6. c3 { [%cal Gc3d4,Bf1c4] Anchor the d4 square before developing with Bc4. } Nge7 7. Bc4 { [%cal Rc4f7,Ge1g1] Aim at f7 and prepare castling. } *`,
  },
  {
    id: 'starter_vienna_w',
    color: 'w',
    eco: 'C25',
    titleTr: 'Viyana Oyunu & Gambiti (Beyaz)',
    titleEn: 'Vienna Game & Gambit (White)',
    descTr: '2.Nc3 ile keskin f4 kırışı, Viyana Gambiti ve Kopya Varyantta aktif şah kanadı hücumu.',
    descEn: 'Aggressive 2.Nc3 with the f4 break, Vienna Gambit, and lively kingside attacks.',
    folderTr: 'Viyana',
    folderEn: 'Vienna',
    previewLine: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Bc5 d4 Bb4 Bd2',
    pgnTr: `[Event "Viyana Gambiti — 2...Nf6 3.f4"]
[Opening "C29 Vienna Gambit"]

1. e4 e5 2. Nc3 { [%cal Gc3d5,Gf2f4] d5'i kontrol et ve keskin f4 kırışını hazırla. } Nf6 3. f4 { [%cal Rf4e5,Ge4e5] Viyana Gambiti! Siyah exf4 oynarsa 4.e5 ile atı kovalarsın. } d5 4. fxe5 { [%cal Re5f6,Yd5e4] Merkezde gerilimi aç ve atı hareket ettir. } Nxe4 5. Nf3 { [%cal Gf3d4,Gd2d4] Gelişimi hızlandır ve d4 ile merkezi sağlamlaştır. } Bc5 6. d4 { [%cal Rd4c5,Bc1e3] Fil temposuyla tam merkez hakimiyeti! } Bb4 7. Bd2 { [%cal Bd2b4,Bf1d3] c3 açmazını çöz ve güvenli gelişimi tamamla. } *

[Event "Viyana — 2...Nc6 3.Bc4"]
[Opening "C25 Vienna Game: Max Lange Defense"]

1. e4 e5 2. Nc3 Nc6 3. Bc4 { [%cal Rc4f7,Gd2d3,Gf2f4] f7'ye baskı kur ve d3–f4 saldırısına hazırlan. } Nf6 4. d3 { [%cal Gf2f4,Bc1g5] e4'ü koru; sonraki hedef f4 ile f-hattını açmak! } Bc5 5. f4 { [%cal Rf4e5,Bf1f3] Şah kanadı kırışı başladı; f-hattı Beyaz kaleye açılıyor. } *`,
    pgnEn: `[Event "Vienna Gambit — 2...Nf6 3.f4"]
[Opening "C29 Vienna Gambit"]

1. e4 e5 2. Nc3 { [%cal Gc3d5,Gf2f4] Control d5 and prepare a sharp f4 kingside break. } Nf6 3. f4 { [%cal Rf4e5,Ge4e5] Vienna Gambit! If 3...exf4, 4.e5 drives the knight away. } d5 4. fxe5 { [%cal Re5f6,Yd5e4] Open the f-file and challenge the f6 knight. } Nxe4 5. Nf3 { [%cal Gf3d4,Gd2d4] Develop rapidly and prepare d4. } Bc5 6. d4 { [%cal Rd4c5,Bc1e3] Seize the center with tempo against the c5 bishop! } Bb4 7. Bd2 { [%cal Bd2b4,Bf1d3] Neutralize the pin on c3 and complete development. } *

[Event "Vienna — 2...Nc6 3.Bc4"]
[Opening "C25 Vienna Game: Max Lange Defense"]

1. e4 e5 2. Nc3 Nc6 3. Bc4 { [%cal Rc4f7,Gd2d3,Gf2f4] Eye f7 while preparing the classic d3–f4 attack. } Nf6 4. d3 { [%cal Gf2f4,Bc1g5] Solidify e4 before striking with f4. } Bc5 5. f4 { [%cal Rf4e5,Bf1f3] Launch the f-file break against Black's center. } *`,
  },
  {
    id: 'starter_london_w',
    color: 'w',
    eco: 'D02',
    titleTr: 'Londra Sistemi (Beyaz)',
    titleEn: 'London System (White)',
    descTr: 'd4–Bf4–e3–Nf3–c3 üçgeni ile ...d5, ...c5 ve Şah Hint kurulumlarına karşı tutarlı plan.',
    descEn: 'Reliable d4–Bf4–e3–Nf3–c3 pyramid against ...d5, ...c5, and King’s Indian setups.',
    folderTr: 'Londra',
    folderEn: 'London',
    previewLine: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3',
    pgnTr: `[Event "Londra — Klasik ...d5"]
[Opening "D02 Queen's Pawn Game: London System"]

1. d4 { [%cal Gd4e5,Gd4c5,Bc1f4] Merkezi kapla ve vezir filini aç. } d5 2. Bf4 { [%cal Bf4c7,Gf3e5] [%csl Ye5] e3 oynamadan önce fili piyon zincirinin dışına çıkar. } Nf6 3. e3 { [%cal Ge3d4,Bf1d3] Sağlam d4–e3 yapısı ve f1 filinin yolu. } e6 4. Nf3 { [%cal Gf3e5,Bf4e5] [%csl Ge5] Kritik e5 ileri karakolunu kontrol et. } c5 5. c3 { [%cal Gc3d4,Ge3d4] Londra piramidi tamamlandı: d4 beton gibi sağlam. } Nc6 6. Nbd2 { [%cal Gd2e4,Gf3e5] e5 karesini destekle ve c3 piyonunu koru. } Bd6 7. Bg3 { [%cal Bh2g3,Bh1h8] Fil değişilirse hxg3 ile yarı açık h-hattı kazanırsın! } O-O 8. Bd3 { [%cal Rd3h7,Gf3e5] h7'ye bakan agresif çapraz; sonraki hedef Ne5! } *

[Event "Londra — Şah Hint Kurulumu"]
[Opening "A48 London System vs King's Indian"]

1. d4 Nf6 2. Bf4 g6 3. Nc3 { [%cal Gc3e4,Ge2e4] e4 kırışıyla merkezi ele geçirmeye hazırlan. } d5 4. e3 { [%cal Bd1d2,Gh2h4] Sağlam merkez ve Qd2–O-O-O veya h4 planı. } Bg7 5. h4 { [%cal Rh4h5,Bh1h8] ...g6 fianchetto yapısına karşı şah kanadı hücumu! } *`,
    pgnEn: `[Event "London — Classical ...d5"]
[Opening "D02 Queen's Pawn Game: London System"]

1. d4 { [%cal Gd4e5,Gd4c5,Bc1f4] Stake the center and free the dark-squared bishop. } d5 2. Bf4 { [%cal Bf4c7,Gf3e5] [%csl Ye5] Develop the bishop outside the pawn chain before e3. } Nf6 3. e3 { [%cal Ge3d4,Bf1d3] Build the solid chain and open the f1 bishop. } e6 4. Nf3 { [%cal Gf3e5,Bf4e5] [%csl Ge5] Control the signature e5 outpost square. } c5 5. c3 { [%cal Gc3d4,Ge3d4] Complete the rock-solid London pyramid supporting d4. } Nc6 6. Nbd2 { [%cal Gd2e4,Gf3e5] Reinforce e5 while keeping c3 protected. } Bd6 7. Bg3 { [%cal Bh2g3,Bh1h8] If Black trades, hxg3 opens the h-file for your rook! } O-O 8. Bd3 { [%cal Rd3h7,Gf3e5] Aim straight at h7 and prepare Ne5. } *

[Event "London — vs King's Indian"]
[Opening "A48 London System vs King's Indian"]

1. d4 Nf6 2. Bf4 g6 3. Nc3 { [%cal Gc3e4,Ge2e4] Fight for the e4 break right away against ...g6. } d5 4. e3 { [%cal Bd1d2,Gh2h4] Solid center with Qd2 and flexible castling. } Bg7 5. h4 { [%cal Rh4h5,Bh1h8] Challenge the ...g6 fianchetto with a kingside attack! } *`,
  },
  {
    id: 'starter_qgd_w',
    color: 'w',
    eco: 'D35',
    titleTr: 'Vezir Gambiti Değişimi (Beyaz)',
    titleEn: "Queen's Gambit Exchange (White)",
    descTr: 'Carlsbad piyon yapısında azınlık saldırısı (b4–b5), c-hattı hakimiyeti ve merkez e4 kırışı.',
    descEn: 'Carlsbad structure with the classic b4–b5 minority attack and central e4 break.',
    folderTr: 'Vezir Gambiti',
    folderEn: "Queen's Gambit",
    previewLine: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 c6 Bd3 Nbd7 Qc2 O-O Nf3 Re8 O-O',
    pgnTr: `[Event "Vezir Gambiti — Carlsbad Yapısı"]
[Opening "D35 Queen's Gambit Declined: Exchange Variation"]

1. d4 d5 2. c4 { [%cal Rc4d5,Gb1c3] Siyahın d5 merkez piyonuna hemen baskı kur. } e6 3. Nc3 { [%cal Rc3d5,Gc3e4] d5 baskısını artır ve e4 karesini kontrol et. } Nf6 4. cxd5 { [%cal Gc1c8,Gb2b4] Carlsbad piyon yapısına geç ve yarı açık c-hattını aç! } exd5 5. Bg5 { [%cal Rg5f6,Rf6d8] f6 atını açmaza al ve d5 üzerinde dolaylı baskı yarat. } Be7 6. e3 { [%cal Ge3d4,Bf1d3] Fil zincir dışındayken d4'ü destekle. } c6 7. Bd3 { [%cal Rd3h7,Bd1c2] h7'ye bakan aktif çapraz ve Qc2 planı. } Nbd7 8. Qc2 { [%cal Gc2e4,Bb2b4] e4 karesini tut ve vezir kanadında b4–b5 azınlık saldırısına hazırlan. } O-O 9. Nf3 { [%cal Ge1g1,Ba1b1] Kısa rok, ardından Rb1–b4–b5 ile c6 piyonuna baskı! } *`,
    pgnEn: `[Event "QGD — Carlsbad Structure"]
[Opening "D35 Queen's Gambit Declined: Exchange Variation"]

1. d4 d5 2. c4 { [%cal Rc4d5,Gb1c3] Challenge Black's central d5 pawn immediately. } e6 3. Nc3 { [%cal Rc3d5,Gc3e4] Increase pressure on d5 and eye e4. } Nf6 4. cxd5 { [%cal Gc1c8,Gb2b4] Fix the Carlsbad pawn structure and open the c-file! } exd5 5. Bg5 { [%cal Rg5f6,Rf6d8] Pin the f6 knight to undermine d5. } Be7 6. e3 { [%cal Ge3d4,Bf1d3] Support d4 now that the dark-squared bishop is active. } c6 7. Bd3 { [%cal Rd3h7,Bd1c2] Target h7 and prepare Qc2. } Nbd7 8. Qc2 { [%cal Gc2e4,Bb2b4] Control e4 and prepare either the b4–b5 minority attack or f3–e4. } O-O 9. Nf3 { [%cal Ge1g1,Ba1b1] Castle kingside, then launch Rb1–b4–b5 against c6! } *`,
  },
  {
    id: 'starter_catalan_w',
    color: 'w',
    eco: 'E04',
    titleTr: 'Katalan Açılışı (Beyaz)',
    titleEn: 'Catalan Opening (White)',
    descTr: 'g2 fianchetto filinin a8–h1 uzun çapraz baskısıyla Açık ve Kapalı Katalan stratejisi.',
    descEn: 'Long-diagonal g2 bishop pressure in both Open and Closed Catalan structures.',
    folderTr: 'Katalan',
    folderEn: 'Catalan',
    previewLine: 'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 Be7 O-O O-O Qc2 a6 Qxc4 b5 Qc2',
    pgnTr: `[Event "Katalan — Açık Katalan (4...dxc4)"]
[Opening "E04 Catalan Opening: Open Defense"]

1. d4 Nf6 2. c4 e6 3. g3 { [%cal Bf1g2,Bg2a8] [%csl Gg2] g2 filiyle a8–h1 uzun çaprazına kalıcı stratejik baskı kur! } d5 4. Bg2 { [%cal Gg2d5,Rg2b7,Rg2a8] Katalan fili uzun çapraza oturdu; c4 piyonu geçici olarak verilebilir. } dxc4 5. Nf3 { [%cal Gf3e5,Ge1g1] Piyonu hemen kovalamak yerine geliş ve rok at. } Be7 6. O-O { [%cal Bd1c2,Gc4a4] Şah güvenliği tamam; şimdi Qc2 veya Qa4+ ile c4'ü geri al. } O-O 7. Qc2 { [%cal Rc2c4,Ge2e4] c4 piyonuna saldır ve e4 sürüşünü hazırla. } a6 8. Qxc4 { [%cal Bc4c2,Gg2a8] Piyon geri alındı; şimdi c-hattı ve g2 filiyle vezir kanadını sıkıştır! } *

[Event "Katalan — Kapalı Katalan (4...Be7)"]
[Opening "E06 Catalan Opening: Closed Variation"]

1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O { [%cal Bd1c2,Bb1d2] Merkezde baskıyı tut ve c4–d5 gerilimini koru. } c6 7. Qc2 { [%cal Gc2e4,Bb1d2] e4 karesini kontrol et ve Nbd2–Rd1–e4 planına geç. } *`,
    pgnEn: `[Event "Catalan — Open Catalan (4...dxc4)"]
[Opening "E04 Catalan Opening: Open Defense"]

1. d4 Nf6 2. c4 e6 3. g3 { [%cal Bf1g2,Bg2a8] [%csl Gg2] Prepare the mighty g2 bishop along the h1–a8 diagonal! } d5 4. Bg2 { [%cal Gg2d5,Rg2b7,Rg2a8] The Catalan bishop dominates the long diagonal; c4 is a temporary gambit. } dxc4 5. Nf3 { [%cal Gf3e5,Ge1g1] Prioritize development and castling over grabbing the pawn back. } Be7 6. O-O { [%cal Bd1c2,Gc4a4] Secure the king, then reclaim c4 smoothly with Qc2. } O-O 7. Qc2 { [%cal Rc2c4,Ge2e4] Target c4 while preparing e4. } a6 8. Qxc4 { [%cal Bc4c2,Gg2a8] Pawn regained with active pieces and long-diagonal pressure! } *

[Event "Catalan — Closed Catalan (4...Be7)"]
[Opening "E06 Catalan Opening: Closed Variation"]

1. d4 Nf6 2. c4 e6 3. g3 d5 4. Bg2 Be7 5. Nf3 O-O 6. O-O { [%cal Bd1c2,Bb1d2] Keep central tension alive while completing development. } c6 7. Qc2 { [%cal Gc2e4,Bb1d2] Control e4 and prepare Nbd2–Rd1–e4. } *`,
  },
  {
    id: 'starter_english_w',
    color: 'w',
    eco: 'A20',
    titleTr: 'İngiliz Açılışı (Beyaz)',
    titleEn: 'English Opening (White)',
    descTr: '1.c4 ile Ters Sicilya ve Botvinnik (c4–d3–e4–g3–Bg2) esnek piyon stratejisi.',
    descEn: 'Flexible 1.c4 Reversed Sicilian and Botvinnik (c4–d3–e4–g3–Bg2) setup.',
    folderTr: 'İngiliz',
    folderEn: 'English',
    previewLine: 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O',
    pgnTr: `[Event "İngiliz — Ters Ejderha (1...e5)"]
[Opening "A22 English Opening: Carls-Bremen System"]

1. c4 { [%cal Gc4d5,Bg2g2] [%csl Yd5] d5 karesini kanat piyonuyla kontrol et; esnek yapı kur. } e5 2. Nc3 { [%cal Gc3d5,Bg2g2] d5 üzerindeki baskıyı ikiye katla! } Nf6 3. g3 { [%cal Bf1g2,Bg2a8] Uzun çaprazda fili fianchetto ederek d5'e üçüncü taşı ekle. } d5 4. cxd5 { [%cal Gc1c8,Bg2d5] Kanat piyonunu merkez piyonuyla değiş ve c-hattını aç. } Nxd5 5. Bg2 { [%cal Rg2d5,Gg2b7] d5 atına ve b7 piyonuna doğrudan baskı kur! } Nb6 6. Nf3 { [%cal Rf3e5,Ge1g1] e5 piyonuna saldırarak geliş ve kısa roka hazırlan. } Nc6 7. O-O { [%cal Gd2d3,Bc1e3] Şah güvende; d3–Be3–Rc1–a3–b4 ile vezir kanadını aç. } *

[Event "İngiliz — Botvinnik Sistemi (1...c5)"]
[Opening "A30 English Opening: Symmetrical Variation"]

1. c4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. e4 { [%cal Ge4d5,Gc4d5,Bc3d5] [%csl Gd5] Botvinnik üçgeni: d5 karesini kilitle, Nge2–d3–O-O ve f4 hazırla! } d6 6. Nge2 { [%cal Ge2f4,Gd2d3] f4 sürüşünün yolunu açık bırakarak atı geliştir. } *`,
    pgnEn: `[Event "English — Reversed Dragon (1...e5)"]
[Opening "A22 English Opening: Carls-Bremen System"]

1. c4 { [%cal Gc4d5] [%csl Yd5] Control d5 with a flank pawn and keep central options flexible. } e5 2. Nc3 { [%cal Gc3d5] Double down on the d5 square! } Nf6 3. g3 { [%cal Bf1g2,Bg2a8] Fianchetto to add a third attacker to d5. } d5 4. cxd5 { [%cal Gc1c8,Bg2d5] Trade a wing pawn for a central pawn and open the c-file. } Nxd5 5. Bg2 { [%cal Rg2d5,Gg2b7] Hit the d5 knight and eye b7 along the long diagonal! } Nb6 6. Nf3 { [%cal Rf3e5,Ge1g1] Develop with tempo against e5 and prepare castling. } Nc6 7. O-O { [%cal Gd2d3,Bc1e3] King is safe; follow with d3, Be3, Rc1, and b4. } *

[Event "English — Botvinnik Setup (1...c5)"]
[Opening "A30 English Opening: Symmetrical Variation"]

1. c4 c5 2. Nc3 Nc6 3. g3 g6 4. Bg2 Bg7 5. e4 { [%cal Ge4d5,Gc4d5,Bc3d5] [%csl Gd5] Botvinnik clamp on d5: prepare d3, Nge2, O-O, and f4! } d6 6. Nge2 { [%cal Ge2f4,Gd2d3] Develop without blocking the f-pawn break. } *`,
  },

  // =========================================================================
  // BLACK REPERTOIRE PACKS (8)
  // =========================================================================
  {
    id: 'starter_carokann_b',
    color: 'b',
    eco: 'B12',
    titleTr: 'Caro-Kann Savunması (Siyah)',
    titleEn: 'Caro-Kann Defense (Black)',
    descTr: '1.e4 karşısında sağlam c6–d5 yapısı: İlerleme (...Bf5 + ...c5), Klasik ve Değişim hatları.',
    descEn: 'Rock-solid 1...c6 vs 1.e4: Advance (...Bf5 + ...c5), Classical, and Exchange lines.',
    folderTr: 'Caro-Kann',
    folderEn: 'Caro-Kann',
    previewLine: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6',
    pgnTr: `[Event "Caro-Kann — İlerleme Varyantı"]
[Opening "B12 Caro-Kann Defense: Advance Variation"]

1. e4 c6 { [%cal Gc6d5,Gd7d5] ...d5 merkez kırışını piyon desteğiyle hazırla ve c8 filini kilitleme. } 2. d4 d5 { [%cal Rd5e4] Merkezi hemen sorgula. } 3. e5 Bf5 { [%cal Bf5c2,Ge7e6] ...e6 oynamadan önce beyaz kareli fili dışarı çıkar! } 4. Nf3 e6 { [%cal Ge6d5,Gc6c5] Sağlam zincir kur ve ...c5 karşı kırışını hazırla. } 5. Be2 c5 { [%cal Rc5d4,Gb8c6] [%csl Rd4] Beyazın d4 merkez tabanına saldır! } 6. O-O Nc6 { [%cal Rc6d4,Bd8b6] d4 üzerindeki baskıyı büyüt ve aktif oyun kur. } *

[Event "Caro-Kann — Klasik Varyant"]
[Opening "B18 Caro-Kann Defense: Classical Variation"]

1. e4 c6 2. d4 d5 3. Nc3 dxe4 { [%cal Gd5e4] Merkezi temizce aç ve taşlarına rahat kareler kazan. } 4. Nxe4 Bf5 { [%cal Rf5e4,Bf5c2] Atı tempoyla kovarak fili aktif çapraza çıkar. } 5. Ng3 Bg6 { [%cal Bg6c2] Fili uzun ve güvenli h7–b1 çaprazında tut. } 6. h4 h6 { [%cal Bg6h7] h5 tuzağına karşı h7 kaçış karesini hemen aç! } *`,
    pgnEn: `[Event "Caro-Kann — Advance Variation"]
[Opening "B12 Caro-Kann Defense: Advance Variation"]

1. e4 c6 { [%cal Gc6d5,Gd7d5] Prepare ...d5 backed by a pawn without locking in the c8 bishop. } 2. d4 d5 { [%cal Rd5e4] Strike the center immediately. } 3. e5 Bf5 { [%cal Bf5c2,Ge7e6] Get the light-squared bishop outside the chain before ...e6! } 4. Nf3 e6 { [%cal Ge6d5,Gc6c5] Solidify the center and prepare ...c5. } 5. Be2 c5 { [%cal Rc5d4,Gb8c6] [%csl Rd4] Undermine the base of White's d4–e5 pawn chain! } 6. O-O Nc6 { [%cal Rc6d4,Bd8b6] Pile pressure onto d4. } *

[Event "Caro-Kann — Classical Variation"]
[Opening "B18 Caro-Kann Defense: Classical Variation"]

1. e4 c6 2. d4 d5 3. Nc3 dxe4 { [%cal Gd5e4] Open the center cleanly. } 4. Nxe4 Bf5 { [%cal Rf5e4,Bf5c2] Develop with tempo against the e4 knight. } 5. Ng3 Bg6 { [%cal Bg6c2] Tuck the bishop safely on the h7–b1 diagonal. } 6. h4 h6 { [%cal Bg6h7] Create the h7 escape square against h5! } *`,
  },
  {
    id: 'starter_sicilian_b',
    color: 'b',
    eco: 'B90',
    titleTr: 'Sicilya Savunması — Najdorf & Alapin (Siyah)',
    titleEn: 'Sicilian Defense — Najdorf & Alapin (Black)',
    descTr: 'Asimetrik karşı oyun: Najdorf (...a6, ...e5, ...b5) ve Alapin (2.c3 Nf6) ana cevapları.',
    descEn: 'Dynamic counterplay vs 1.e4: Najdorf (...a6, ...e5, ...b5) and Alapin (2.c3 Nf6).',
    folderTr: 'Sicilya',
    folderEn: 'Sicilian',
    previewLine: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6',
    pgnTr: `[Event "Sicilya — Najdorf Ana Hat"]
[Opening "B90 Sicilian Defense: Najdorf Variation"]

1. e4 c5 { [%cal Gc5d4,Bc8c1] Asimetrik yapı ve d4 karesi için mücadele. } 2. Nf3 d6 { [%cal Gd6e5,Gg8f6] e5 karesini kontrol et ve c8 filinin yolunu aç. } 3. d4 cxd4 { [%cal Bc8c1] Kanat piyonunu merkez piyonuyla değiş; yarı açık c-hattı senin! } 4. Nxd4 Nf6 { [%cal Rf6e4] e4 piyonuna saldırarak tempoyla geliş. } 5. Nc3 a6 { [%cal Ga6b5,Ge7e5] [%csl Yb5] Najdorf imzası: b5 karesini kapat, ...e5 veya ...b5 hazırla. } 6. Be3 e5 { [%cal Re5d4,Bc8e6] Atı merkezden kov ve aktif parça oyunu kur! } 7. Nb3 Be6 { [%cal Be6c4,Gb8d7] c4 karesini ve d5'i kontrol ederek gelişimi tamamla. } *

[Event "Sicilya — Alapin'e Karşı (2.c3)"]
[Opening "B22 Sicilian Defense: Alapin Variation"]

1. e4 c5 2. c3 Nf6 { [%cal Rf6e4] e4 piyonuna hemen saldır ve Beyazın d4 planını boz! } 3. e5 Nd5 { [%cal Gd5c3,Gd7d6] Merkezde aktif at; ardından ...d6 ve ...Nc6 ile e5'i parçala. } 4. d4 cxd4 5. cxd4 d6 { [%cal Rd6e5,Gb8c6] Beyazın ileri e5 piyonuna baskı kur. } *`,
    pgnEn: `[Event "Sicilian — Najdorf Main Line"]
[Opening "B90 Sicilian Defense: Najdorf Variation"]

1. e4 c5 { [%cal Gc5d4,Bc8c1] Fight asymmetrically for d4 and the c-file. } 2. Nf3 d6 { [%cal Gd6e5,Gg8f6] Guard e5 and prepare ...Nf6. } 3. d4 cxd4 { [%cal Bc8c1] Trade a flank pawn for a central pawn and open the c-file! } 4. Nxd4 Nf6 { [%cal Rf6e4] Develop with an immediate threat on e4. } 5. Nc3 a6 { [%cal Ga6b5,Ge7e5] [%csl Yb5] Signature Najdorf: prevent Bb5/Nb5 and prepare ...e5 or ...b5. } 6. Be3 e5 { [%cal Re5d4,Bc8e6] Drive the knight back and seize active piece play! } 7. Nb3 Be6 { [%cal Be6c4,Gb8d7] Control c4 and d5 while developing cleanly. } *

[Event "Sicilian — vs Alapin (2.c3)"]
[Opening "B22 Sicilian Defense: Alapin Variation"]

1. e4 c5 2. c3 Nf6 { [%cal Rf6e4] Counterattack e4 right away to disrupt d4! } 3. e5 Nd5 { [%cal Gd5c3,Gd7d6] Centralize the knight and follow with ...d6 and ...Nc6. } 4. d4 cxd4 5. cxd4 d6 { [%cal Rd6e5,Gb8c6] Undermine White's overextended e5 pawn. } *`,
  },
  {
    id: 'starter_french_b',
    color: 'b',
    eco: 'C02',
    titleTr: 'Fransız Savunması (Siyah)',
    titleEn: 'French Defense (Black)',
    descTr: 'İlerleme Varyantında ...c5, ...Nc6 ve ...Qb6 ile d4 piyon zincirine klasik yıkım planı.',
    descEn: 'Classic French counterattack: ...c5, ...Nc6, and ...Qb6 piling up on White’s d4 chain.',
    folderTr: 'Fransız',
    folderEn: 'French',
    previewLine: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4',
    pgnTr: `[Event "Fransız — İlerleme Varyantı (3.e5)"]
[Opening "C02 French Defense: Advance Variation"]

1. e4 e6 { [%cal Ge6d5,Gd7d5] Sağlam ...d5 kırışını hazırla. } 2. d4 d5 { [%cal Rd5e4] Merkezde e4 piyonuna hemen saldır. } 3. e5 c5 { [%cal Rc5d4,Gb8c6,Rd8b6] [%csl Rd4] Fransız Savunmasının kalbi: piyon zincirinin tabanı d4'e saldır! } 4. c3 Nc6 { [%cal Rc6d4,Bd8b6] d4 karesine ikinci baskı. } 5. Nf3 Qb6 { [%cal Rb6d4,Rb6b2] Hem d4'e hem b2'ye aynı anda baskı kur! } 6. a3 c4 { [%cal Gc4b3,Bb6b3] Vezir kanadında alan kazan ve b3–a4 karelerini kontrol et. } *

[Event "Fransız — Klasik (3.Nc3 Nf6)"]
[Opening "C11 French Defense: Classical Variation"]

1. e4 e6 2. d4 d5 3. Nc3 Nf6 { [%cal Rf6e4] e4 piyonuna baskı yaparak Beyazı karar vermeye zorla. } 4. e5 Nfd7 { [%cal Gc7c5,Gf7f6] At d7'ye çekilip ...c5 ve ...f6 çift kırışına hazırlanır! } 5. f4 c5 { [%cal Rc5d4,Gb8c6] Beyazın büyük merkezini hemen parçalamaya başla. } *`,
    pgnEn: `[Event "French — Advance Variation (3.e5)"]
[Opening "C02 French Defense: Advance Variation"]

1. e4 e6 { [%cal Ge6d5,Gd7d5] Prepare a solid central ...d5 strike. } 2. d4 d5 { [%cal Rd5e4] Challenge e4 immediately. } 3. e5 c5 { [%cal Rc5d4,Gb8c6,Rd8b6] [%csl Rd4] Heart of the French: attack the base of White's pawn chain on d4! } 4. c3 Nc6 { [%cal Rc6d4,Bd8b6] Add a second attacker to d4. } 5. Nf3 Qb6 { [%cal Rb6d4,Rb6b2] Pressure both d4 and the weakened b2 pawn! } 6. a3 c4 { [%cal Gc4b3,Bb6b3] Seize queenside space and clamp down on the dark squares. } *

[Event "French — Classical (3.Nc3 Nf6)"]
[Opening "C11 French Defense: Classical Variation"]

1. e4 e6 2. d4 d5 3. Nc3 Nf6 { [%cal Rf6e4] Pressure e4 and force White to declare intentions. } 4. e5 Nfd7 { [%cal Gc7c5,Gf7f6] Tuck the knight to prepare both ...c5 and ...f6 breaks! } 5. f4 c5 { [%cal Rc5d4,Gb8c6] Strike White's pawn chain right away. } *`,
  },
  {
    id: 'starter_scandinavian_b',
    color: 'b',
    eco: 'B01',
    titleTr: 'İskandinav Savunması (Siyah)',
    titleEn: 'Scandinavian Defense (Black)',
    descTr: '1.e4 d5 ile doğrudan merkez takası: sağlam ...Qa5 ve ...Qd6 kurulumlarıyla kolay gelişim.',
    descEn: 'Direct 1.e4 d5 central trade with solid ...Qa5 and ...Qd6 setups and easy development.',
    folderTr: 'İskandinav',
    folderEn: 'Scandinavian',
    previewLine: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5',
    pgnTr: `[Event "İskandinav — Ana Hat (3...Qa5)"]
[Opening "B01 Scandinavian Defense: Main Line"]

1. e4 d5 { [%cal Rd5e4] 1. hamlede merkezi hemen sorgula ve Beyazı hazırlığından çıkar! } 2. exd5 Qxd5 { [%cal Bd5a5,Bc8f5] Piyonu vezirle geri al; ...c6 sonrası c8 fili rahatça dışarı çıkacak. } 3. Nc3 Qa5 { [%cal Ba5e5,Gc7c6] Veziri güvenli a5 karesine çek, c3 atını dolaylı baskıda tut. } 4. d4 Nf6 { [%cal Gf6e4,Bc8f5] Hızlı gelişim ve e4 karesinin kontrolü. } 5. Nf3 c6 { [%cal Gc6d5,Ba5c7] d5 karesini tut ve vezire c7 kaçış koridoru aç. } 6. Bc4 Bf5 { [%cal Bf5c2,Ge7e6] ...e6 oynamadan önce fili dışarı çıkar; kaya gibi sağlam yapı! } *`,
    pgnEn: `[Event "Scandinavian — Main Line (3...Qa5)"]
[Opening "B01 Scandinavian Defense: Main Line"]

1. e4 d5 { [%cal Rd5e4] Challenge the center on move one and steer out of main theory! } 2. exd5 Qxd5 { [%cal Bd5a5,Bc8f5] Recapture actively; after ...c6 the c8 bishop develops freely. } 3. Nc3 Qa5 { [%cal Ba5e5,Gc7c6] Retreat to the active a5 square while eyeing the diagonal. } 4. d4 Nf6 { [%cal Gf6e4,Bc8f5] Develop swiftly and control e4. } 5. Nf3 c6 { [%cal Gc6d5,Ba5c7] Guard d5 and give the queen a retreat to c7. } 6. Bc4 Bf5 { [%cal Bf5c2,Ge7e6] Develop the light-squared bishop outside the chain before ...e6! } *`,
  },
  {
    id: 'starter_slav_b',
    color: 'b',
    eco: 'D15',
    titleTr: 'Slav Savunması (Siyah)',
    titleEn: 'Slav Defense (Black)',
    descTr: '1.d4 karşısında c6–d5 sağlamlığı: c8 fili kilitlenmeden ...Bf5 veya ...dxc4 + Londra karşıtı plan.',
    descEn: 'Solid 1.d4 d5 2.c4 c6 keeping the c8 bishop free for ...Bf5, plus an anti-London setup.',
    folderTr: 'Slav',
    folderEn: 'Slav',
    previewLine: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4',
    pgnTr: `[Event "Slav — Ana Hat"]
[Opening "D15 Slav Defense: Three Knights"]

1. d4 d5 { [%cal Gd5e4,Gd5c4] Merkezde eşit alan talep et. } 2. c4 c6 { [%cal Gc6d5,Bc8f5] d5'i piyonla destekle ve c8 filinin yolunu açık tut! } 3. Nf3 Nf6 { [%cal Gf6e4] e4 karesini kontrol et. } 4. Nc3 dxc4 { [%cal Bc8f5,Ge7e6] c4 piyonunu alıp ...Bf5 ve ...e6 ile rahat gelişim kur. } 5. a4 Bf5 { [%cal Bf5c2,Ge7e6] Fil zincir dışına çıktı; artık ...e6 güvenle oynanabilir. } 6. e3 e6 { [%cal Bf8b4,Ge8g8] Merkezi kapat ve ...Bb4–...O-O ile gelişimi tamamla. } 7. Bxc4 Bb4 { [%cal Rb4c3,Ge8g8] c3 atını açmaza al ve e4 sürüşünü engelle. } *

[Event "Slav — Londra'ya Karşı"]
[Opening "D02 Queen's Pawn: vs London"]

1. d4 d5 2. Bf4 Nf6 3. e3 c5 { [%cal Rc5d4,Bd8b6] Londra yapısına erken ...c5 ve ...Qb6 ile baskı kur! } 4. c3 Nc6 5. Nf3 Qb6 { [%cal Rb6b2,Rc5d4] b2 piyonunu hedef al ve Beyazı savunmaya zorla. } *`,
    pgnEn: `[Event "Slav — Main Line"]
[Opening "D15 Slav Defense: Three Knights"]

1. d4 d5 { [%cal Gd5e4,Gd5c4] Match White in the center. } 2. c4 c6 { [%cal Gc6d5,Bc8f5] Support d5 with a pawn while leaving the c8 bishop free! } 3. Nf3 Nf6 { [%cal Gf6e4] Control e4 and develop naturally. } 4. Nc3 dxc4 { [%cal Bc8f5,Ge7e6] Capture on c4 to prepare ...Bf5 and ...e6. } 5. a4 Bf5 { [%cal Bf5c2,Ge7e6] Get the bishop outside the pawn chain before ...e6. } 6. e3 e6 { [%cal Bf8b4,Ge8g8] Solidify and follow with ...Bb4 and ...O-O. } 7. Bxc4 Bb4 { [%cal Rb4c3,Ge8g8] Pin the c3 knight and clamp down on e4. } *

[Event "Slav — vs London System"]
[Opening "D02 Queen's Pawn: vs London"]

1. d4 d5 2. Bf4 Nf6 3. e3 c5 { [%cal Rc5d4,Bd8b6] Challenge the London center early with ...c5 and ...Qb6! } 4. c3 Nc6 5. Nf3 Qb6 { [%cal Rb6b2,Rc5d4] Hit the undefended b2 pawn immediately. } *`,
  },
  {
    id: 'starter_kid_b',
    color: 'b',
    eco: 'E90',
    titleTr: 'Şah Hint Savunması (Siyah)',
    titleEn: "King's Indian Defense (Black)",
    descTr: 'g7 ejderha fili, erken rok ve ...e5 / ...f5 şah kanadı saldırısıyla dinamik karşı hücum.',
    descEn: 'Fianchetto g7 bishop, rapid castling, and explosive ...e5 / ...f5 kingside counterattack.',
    folderTr: 'Şah Hint',
    folderEn: "King's Indian",
    previewLine: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7',
    pgnTr: `[Event "Şah Hint — Klasik ...e5 Planı"]
[Opening "E97 King's Indian Defense: Mar del Plata"]

1. d4 Nf6 2. c4 g6 { [%cal Bf8g7,Bg7a1] Şah Hint fianchettosu: uzun çaprazı ele geçirmeye hazırlan. } 3. Nc3 Bg7 { [%cal Gg7d4,Gg7a1] [%csl Gg7] Güçlü g7 fili d4 merkezine baskı kuruyor. } 4. e4 d6 { [%cal Gd6e5,Ge7e5] e5 sürüşünü durdur ve kendi ...e5 kırışını hazırla. } 5. Nf3 O-O { [%cal Ge7e5,Gf7f5] Şahı güvenceye al; şimdi merkeze vurma zamanı! } 6. Be2 e5 { [%cal Re5d4,Gb8c6] Klasik Şah Hint merkez darbesi! } 7. O-O Nc6 { [%cal Rc6d4,Gf6e8] d4'e baskıyı artır ve Beyazı d5 sürmeye teşvik et. } 8. d5 Ne7 { [%cal Gf6d7,Gf7f5] [%csl Rf5] Merkez kapandı: şimdi ...Nd7–...f5–...f4 ile şah kanadı fırtınası başlıyor! } *`,
    pgnEn: `[Event "King's Indian — Classical ...e5 Plan"]
[Opening "E97 King's Indian Defense: Mar del Plata"]

1. d4 Nf6 2. c4 g6 { [%cal Bf8g7,Bg7a1] Prepare the hypermodern fianchetto on the long dark diagonal. } 3. Nc3 Bg7 { [%cal Gg7d4,Gg7a1] [%csl Gg7] The g7 bishop pressures d4 from afar. } 4. e4 d6 { [%cal Gd6e5,Ge7e5] Stop e5 and prepare your own ...e5 strike. } 5. Nf3 O-O { [%cal Ge7e5,Gf7f5] Castle early before counterattacking the center! } 6. Be2 e5 { [%cal Re5d4,Gb8c6] Classic King's Indian central strike! } 7. O-O Nc6 { [%cal Rc6d4,Gf6e8] Pressure d4 and invite White to close the center with d5. } 8. d5 Ne7 { [%cal Gf6d7,Gf7f5] [%csl Rf5] Center locked: reroute ...Nd7 and launch ...f5–...f4 on the kingside! } *`,
  },
  {
    id: 'starter_nimzo_b',
    color: 'b',
    eco: 'E20',
    titleTr: 'Nimzo-Hint Savunması (Siyah)',
    titleEn: 'Nimzo-Indian Defense (Black)',
    descTr: '3...Bb4 açmazıyla e4 karesini kilitleme, duble c-piyonu baskısı ve esnek ...c5/...d5 kırışı.',
    descEn: 'Pinning c3 with 3...Bb4 to control e4, double White’s c-pawns, and strike with ...c5/...d5.',
    folderTr: 'Nimzo-Hint',
    folderEn: 'Nimzo-Indian',
    previewLine: 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6',
    pgnTr: `[Event "Nimzo-Hint — Rubinstein (4.e3)"]
[Opening "E54 Nimzo-Indian Defense: Gligoric / Main Line"]

1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 { [%cal Rb4c3,Gf6e4,Gb4e1] [%csl Ge4] c3 atını açmaza alarak e4 karesini kontrol et! } 4. e3 O-O { [%cal Gd7d5,Gc7c5] Şahı hızla güvenceye al, merkez kırışlarını esnek tut. } 5. Bd3 d5 { [%cal Rd5c4,Gc7c5] Merkezde alan talep et ve d4'e karşı koy. } 6. Nf3 c5 { [%cal Rc5d4,Gb8c6] Beyazın merkezini iki koldan sorgula! } 7. O-O Nc6 { [%cal Rc6d4,Bc5d4] Tüm taşlar uyumlu; d4 gerilimiyle canlı orta oyun. } *

[Event "Nimzo-Hint — Capablanca (4.Qc2)"]
[Opening "E32 Nimzo-Indian Defense: Classical Variation"]

1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 O-O { [%cal Gd7d5,Gc7c5] 4.Qc2 duble piyonu önler ama zaman harcar; hızlı gelişimle cezalandır. } 5. a3 Bxc3+ { [%cal Bc3c2,Gf6e4] Fil çiftini verip e4 kontrolü ve gelişim üstünlüğü al. } 6. Qxc3 b6 { [%cal Bc8b7,Gb7e4] b7 filiyle e4 karesini sonsuza kadar kilitle! } *`,
    pgnEn: `[Event "Nimzo-Indian — Rubinstein (4.e3)"]
[Opening "E54 Nimzo-Indian Defense: Main Line"]

1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 { [%cal Rb4c3,Gf6e4,Gb4e1] [%csl Ge4] Pin c3 to dominate the e4 square! } 4. e3 O-O { [%cal Gd7d5,Gc7c5] Castle immediately and keep both ...d5 and ...c5 ready. } 5. Bd3 d5 { [%cal Rd5c4,Gc7c5] Stake a claim in the center. } 6. Nf3 c5 { [%cal Rc5d4,Gb8c6] Attack White's center from both flanks! } 7. O-O Nc6 { [%cal Rc6d4,Bc5d4] Harmonious development with lively central tension. } *

[Event "Nimzo-Indian — Classical (4.Qc2)"]
[Opening "E32 Nimzo-Indian Defense: Classical Variation"]

1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 O-O { [%cal Gd7d5,Gc7c5] 4.Qc2 avoids doubled pawns at the cost of a tempo; race ahead in development. } 5. a3 Bxc3+ { [%cal Bc3c2,Gf6e4] Trade bishop for knight to keep the initiative. } 6. Qxc3 b6 { [%cal Bc8b7,Gb7e4] Fianchetto on b7 to clamp down on e4! } *`,
  },
  {
    id: 'starter_grunfeld_b',
    color: 'b',
    eco: 'D85',
    titleTr: 'Grünfeld Savunması (Siyah)',
    titleEn: 'Grünfeld Defense (Black)',
    descTr: '3...d5 hipermodern darbesi: Beyaza geniş merkez verip Bg7, ...c5 ve ...Nc6 ile merkezini yık!',
    descEn: 'Hypermodern 3...d5: hand White a big pawn center, then shatter it with ...Bg7, ...c5, and ...Nc6.',
    folderTr: 'Grünfeld',
    folderEn: 'Grünfeld',
    previewLine: 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5',
    pgnTr: `[Event "Grünfeld — Değişim Ana Hattı"]
[Opening "D85 Grünfeld Defense: Exchange Variation"]

1. d4 Nf6 2. c4 g6 3. Nc3 d5 { [%cal Rd5c4,Gf6d5] Grünfeld darbesi: Beyazı merkeze davet edip taşlarla vur! } 4. cxd5 Nxd5 { [%cal Rd5c3,Bf8g7] Atla geri al ve Beyazı e4 sürmeye kışkırt. } 5. e4 Nxc3 { [%cal Yc3b2,Bf8g7] c3'ü kır ki Beyazın d4–e4 merkezi ...Bg7 ve ...c5'e açık hedef olsun. } 6. bxc3 Bg7 { [%cal Rg7d4,Rg7c3,Gc7c5] [%csl Rd4] Uzun çaprazdaki ejderha fili d4 ve c3'e ateş açıyor! } 7. Nf3 c5 { [%cal Rc5d4,Gb8c6] Beyazın merkezini parçalayan imza kırış! } *`,
    pgnEn: `[Event "Grünfeld — Exchange Main Line"]
[Opening "D85 Grünfeld Defense: Exchange Variation"]

1. d4 Nf6 2. c4 g6 3. Nc3 d5 { [%cal Rd5c4,Gf6d5] Hypermodern Grünfeld strike: invite White's center and attack it with pieces! } 4. cxd5 Nxd5 { [%cal Rd5c3,Bf8g7] Recapture with the knight and provoke e4. } 5. e4 Nxc3 { [%cal Yc3b2,Bf8g7] Trade on c3 so White's broad center becomes a target for ...Bg7 and ...c5. } 6. bxc3 Bg7 { [%cal Rg7d4,Rg7c3,Gc7c5] [%csl Rd4] The g7 bishop rakes the entire h8–a1 diagonal straight at d4 and c3! } 7. Nf3 c5 { [%cal Rc5d4,Gb8c6] Signature counterblow undermining White's center! } *`,
  },
];

export function buildStarterRepertoireEntries(
  packId: string,
  lang: 'tr' | 'en',
  nowMs = Date.now()
): RepertoireEntry[] {
  const pack = STARTER_REPERTOIRE_PACKS.find((p) => p.id === packId);
  if (!pack) return [];
  const pgn = lang === 'en' ? pack.pgnEn : pack.pgnTr;
  const folder = lang === 'en' ? pack.folderEn : pack.folderTr;
  const entries = importMultiPgnIntoRepertoire(pgn, pack.color, 24, undefined, nowMs);
  return entries.map((e) => ({
    ...e,
    folder,
  }));
}
