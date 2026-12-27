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
  pgnTr: string;
  pgnEn: string;
}

export const STARTER_REPERTOIRE_PACKS: StarterRepertoirePack[] = [
  {
    id: 'starter_italian_w',
    color: 'w',
    eco: 'C50',
    titleTr: 'İtalyan Açılışı (Beyaz)',
    titleEn: 'Italian Game (White)',
    descTr: 'Giuoco Piano (c3-d3), İki At (Ng5 & d3) ve Macar Savunmasına karşı klasik merkez planı.',
    descEn: 'Classical central setup vs Giuoco Piano (c3-d3), Two Knights, and Hungarian Defense.',
    folderTr: 'İtalyan',
    folderEn: 'Italian',
    pgnTr: `[Event "İtalyan — Giuoco Piano"]
[Opening "C54 Italian Game: Giuoco Pianissimo"]

1. e4 { Merkezi kontrol et ve fil/vezir yolunu aç. } e5 2. Nf3 { e5 piyonuna saldırarak geliş. } Nc6 3. Bc4 { f7 zayıf karesini hedef al. } Bc5 4. c3 { d4 merkez kırışını ve b4 alanını hazırla. } Nf6 5. d3 { Merkez piyonunu sağlam tut, rok ve Nbd2-f1-g3 planına geç. } d6 6. O-O { Şahı güvenceye al. } a6 7. a4 { ...b5 ve ...Na5 fikirlerini sınırla. } Ba7 8. Re1 { e4 karesini destekle ve Nbd2-f1 manevrasını aç. } *

[Event "İtalyan — İki At Savunması"]
[Opening "C55 Italian Game: Two Knights Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 { Keskin 4.Ng5 yerine sağlam gelişim ve merkez hakimiyeti. } Bc5 5. c3 { d4 ve a4-b4 esnekliğini koru. } d6 6. O-O *`,
    pgnEn: `[Event "Italian — Giuoco Piano"]
[Opening "C54 Italian Game: Giuoco Pianissimo"]

1. e4 { Claim the center and open lines for bishop and queen. } e5 2. Nf3 { Develop with tempo against e5. } Nc6 3. Bc4 { Target the sensitive f7 square. } Bc5 4. c3 { Prepare d4 and flexible queenside expansion. } Nf6 5. d3 { Solidify e4 and prepare O-O plus Nbd2-f1-g3. } d6 6. O-O { Castle early for king safety. } a6 7. a4 { Restrain ...b5 and give the bishop a retreat on a2. } Ba7 8. Re1 { Overprotect e4 and clear f1 for the knight maneuver. } *

[Event "Italian — Two Knights"]
[Opening "C55 Italian Game: Two Knights Defense"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 { Solid classical development avoiding murky gambits. } Bc5 5. c3 { Keep d4 and queenside ideas ready. } d6 6. O-O *`,
  },
  {
    id: 'starter_london_w',
    color: 'w',
    eco: 'D02',
    titleTr: 'Londra Sistemi (Beyaz)',
    titleEn: 'London System (White)',
    descTr: 'd4-Bf4-e3-Nf3-c3 üçgeni ile ...d5 ve ...Nf6 kurulumlarına karşı tutarlı plan.',
    descEn: 'Reliable d4-Bf4-e3-Nf3-c3 triangle against both ...d5 and ...Nf6 setups.',
    folderTr: 'Londra',
    folderEn: 'London',
    pgnTr: `[Event "Londra — Klasik ...d5"]
[Opening "D02 Queen's Pawn Game: London System"]

1. d4 { Merkezi kapla ve vezir filini aç. } d5 2. Bf4 { e3 oynamadan önce fili piyon zincirinin dışına çıkar. } Nf6 3. e3 { Sağlam d4-e3 yapısı ve f1 filinin yolu. } e6 4. Nf3 { e5 karesini kontrol et. } c5 5. c3 { Londra piramidi: d4'ü sağlamlaştır, Qb3/Nbd2 hazırla. } Nc6 6. Nbd2 { e5 karesini destekle ve c3 atını esnek tut. } Bd6 7. Bg3 { Fil değişilirse h-hattını açarak kale aktifliği kazan. } *

[Event "Londra — Şah Hint Kurulumu"]
[Opening "A48 London System vs King's Indian"]

1. d4 Nf6 2. Bf4 g6 3. Nc3 { e4 kırışıyla merkezi ele geçirmeye hazırlan. } d5 4. e3 { Sağlam merkez ve Qd2-O-O-O veya Be2-O-O esnekliği. } Bg7 5. h4 { ...g6 yapısına karşı şah kanadı baskısı. } *`,
    pgnEn: `[Event "London — Classical ...d5"]
[Opening "D02 Queen's Pawn Game: London System"]

1. d4 { Stake the center and free the dark-squared bishop. } d5 2. Bf4 { Develop the bishop outside the pawn chain before e3. } Nf6 3. e3 { Solid structure opening the f1 bishop. } e6 4. Nf3 { Control the key e5 outpost. } c5 5. c3 { Complete the London pyramid protecting d4. } Nc6 6. Nbd2 { Reinforce e5 and keep c3 solid. } Bd6 7. Bg3 { If Black trades, recapture hxg3 to open the h-file. } *

[Event "London — vs King's Indian"]
[Opening "A48 London System vs King's Indian"]

1. d4 Nf6 2. Bf4 g6 3. Nc3 { Fight for e4 immediately against ...g6. } d5 4. e3 { Solid center with Qd2 and flexible castling. } Bg7 5. h4 { Challenge the fianchetto structure on the kingside. } *`,
  },
  {
    id: 'starter_qgd_w',
    color: 'w',
    eco: 'D35',
    titleTr: 'Vezir Gambiti Değişimi (Beyaz)',
    titleEn: "Queen's Gambit Exchange (White)",
    descTr: 'Carlsbad piyon yapısında azınlık saldırısı (b4-b5) ve merkez (f3-e4) planları.',
    descEn: 'Carlsbad pawn structure with the b4-b5 minority attack and central e4 break.',
    folderTr: 'Vezir Gambiti',
    folderEn: "Queen's Gambit",
    pgnTr: `[Event "Vezir Gambiti — Carlsbad Yapısı"]
[Opening "D35 Queen's Gambit Declined: Exchange Variation"]

1. d4 d5 2. c4 { Siyahın d5 merkez piyonuna baskı kur. } e6 3. Nc3 { d5 baskısını artır ve e4 karesini kontrol et. } Nf6 4. cxd5 { Carlsbad piyon yapısına geç ve c-hattını aç. } exd5 5. Bg5 { f6 atını açmaza al ve d5 üzerinde baskı yarat. } Be7 6. e3 { Fil dışarıdayken d4'ü destekle. } c6 7. Bd3 { h7'ye bakan aktif çapraz ve Qc2-Nge2 planı. } Nbd7 8. Qc2 { e4 karesini kontrol et ve rok için hazırlan. } *`,
    pgnEn: `[Event "QGD — Carlsbad Structure"]
[Opening "D35 Queen's Gambit Declined: Exchange Variation"]

1. d4 d5 2. c4 { Challenge Black's central d5 pawn immediately. } e6 3. Nc3 { Increase pressure on d5 and eye e4. } Nf6 4. cxd5 { Fix the Carlsbad pawn structure and open the c-file. } exd5 5. Bg5 { Pin the f6 knight to pressure d5. } Be7 6. e3 { Support d4 after the bishop is outside the chain. } c6 7. Bd3 { Target h7 and prepare Qc2 plus minority attack or e4. } Nbd7 8. Qc2 { Control e4 and keep both kingside and queenside plans open. } *`,
  },
  {
    id: 'starter_carokann_b',
    color: 'b',
    eco: 'B12',
    titleTr: 'Caro-Kann Savunması (Siyah)',
    titleEn: 'Caro-Kann Defense (Black)',
    descTr: '1.e4 karşısında sağlam c6-d5 yapısı: İlerleme, Klasik ve Değişim varyantları.',
    descEn: 'Rock-solid 1...c6 against 1.e4: Advance, Classical, and Exchange responses.',
    folderTr: 'Caro-Kann',
    folderEn: 'Caro-Kann',
    pgnTr: `[Event "Caro-Kann — İlerleme Varyantı"]
[Opening "B12 Caro-Kann Defense: Advance Variation"]

1. e4 c6 { ...d5 merkez kırışını piyon desteğiyle hazırla. } 2. d4 d5 { Merkezi hemen sorgula. } 3. e5 Bf5 { ...e6 oynamadan önce beyaz kareli fili dışarı çıkar. } 4. Nf3 e6 { Sağlam piyon zinciri ve ...c5 kırışı hazırlığı. } 5. Be2 c5 { Beyazın d4 merkez tabanına saldır! } 6. O-O Nc6 { d4 üzerindeki baskıyı büyüt. } *

[Event "Caro-Kann — Klasik / Tartakower"]
[Opening "B18 Caro-Kann Defense: Classical Variation"]

1. e4 c6 2. d4 d5 3. Nc3 dxe4 { Merkezi aç ve rahat gelişim elde et. } 4. Nxe4 Bf5 { Atı tempoyla kovarak fili geliştir. } 5. Ng3 Bg6 { Fili uzun ve güvenli çaprazda tut. } 6. h4 h6 { Fil için h7 kaçış karesini aç. } *`,
    pgnEn: `[Event "Caro-Kann — Advance Variation"]
[Opening "B12 Caro-Kann Defense: Advance Variation"]

1. e4 c6 { Prepare ...d5 backed by a pawn without locking in the c8 bishop. } 2. d4 d5 { Strike the center immediately. } 3. e5 Bf5 { Develop the light-squared bishop before playing ...e6. } 4. Nf3 e6 { Solidify the chain and prepare ...c5. } 5. Be2 c5 { Attack the base of White's d4-e5 pawn chain! } 6. O-O Nc6 { Pile pressure onto d4. } *

[Event "Caro-Kann — Classical Variation"]
[Opening "B18 Caro-Kann Defense: Classical Variation"]

1. e4 c6 2. d4 d5 3. Nc3 dxe4 { Open the center cleanly. } 4. Nxe4 Bf5 { Develop with tempo against the e4 knight. } 5. Ng3 Bg6 { Tuck the bishop on the active h7-b1 diagonal. } 6. h4 h6 { Create the h7 escape square against h5. } *`,
  },
  {
    id: 'starter_sicilian_b',
    color: 'b',
    eco: 'B54',
    titleTr: 'Sicilya Savunması — Klasik/Najdorf (Siyah)',
    titleEn: 'Sicilian Defense — Classical/Najdorf (Black)',
    descTr: '1.e4 karşısında asimetrik karşı oyun: d6, Nf6, a6/Nc6 ve ...e5/...c-hattı baskısı.',
    descEn: 'Dynamic counterplay vs 1.e4 with ...d6, ...Nf6, ...a6 and c-file pressure.',
    folderTr: 'Sicilya',
    folderEn: 'Sicilian',
    pgnTr: `[Event "Sicilya — Najdorf Başlangıcı"]
[Opening "B90 Sicilian Defense: Najdorf Variation"]

1. e4 c5 { Asimetrik yapı ve d4 karesi için mücadele. } 2. Nf3 d6 { e5 karesini kontrol et ve filin yolunu aç. } 3. d4 cxd4 { Kanat piyonunu merkez piyonuyla değiş; c-hattı senin! } 4. Nxd4 Nf6 { e4 piyonuna saldırarak geliş. } 5. Nc3 a6 { Najdorf: b5 karesini kapat, ...e5 veya ...e6 ve ...b5 hazırla. } 6. Be3 e5 { Atı merkezden kov ve aktif parça oyunu kur. } *

[Event "Sicilya — Alapin (2.c3)"]
[Opening "B22 Sicilian Defense: Alapin Variation"]

1. e4 c5 2. c3 Nf6 { e4 piyonuna hemen saldır ve Beyazın d4 planını boz. } 3. e5 Nd5 { Merkezi aktifleştir, ardından ...d6 ve ...Nc6 ile baskı kur. } 4. d4 cxd4 5. cxd4 d6 *`,
    pgnEn: `[Event "Sicilian — Najdorf Setup"]
[Opening "B90 Sicilian Defense: Najdorf Variation"]

1. e4 c5 { Fight for d4 asymmetrically and open the c-file. } 2. Nf3 d6 { Guard e5 and prepare ...Nf6. } 3. d4 cxd4 { Trade a flank pawn for a center pawn. } 4. Nxd4 Nf6 { Develop with an immediate threat on e4. } 5. Nc3 a6 { Najdorf: prevent Bb5/Nb5 and prepare ...e5 or ...b5. } 6. Be3 e5 { Drive the knight back and seize active piece play. } *

[Event "Sicilian — vs Alapin (2.c3)"]
[Opening "B22 Sicilian Defense: Alapin Variation"]

1. e4 c5 2. c3 Nf6 { Counterattack e4 right away to disrupt d4. } 3. e5 Nd5 { Centralize and follow with ...d6 and ...Nc6. } 4. d4 cxd4 5. cxd4 d6 *`,
  },
  {
    id: 'starter_slav_b',
    color: 'b',
    eco: 'D10',
    titleTr: 'Slav Savunması (Siyah)',
    titleEn: 'Slav Defense (Black)',
    descTr: '1.d4 karşısında c6-d5 sağlamlığı: c8 fili kilitlenmeden ...Bf5 veya ...dxc4.',
    descEn: 'Solid 1.d4 d5 2.c4 c6 keeping the c8 bishop free for ...Bf5 or ...dxc4.',
    folderTr: 'Slav',
    folderEn: 'Slav',
    pgnTr: `[Event "Slav — Ana Hat"]
[Opening "D15 Slav Defense: Three Knights"]

1. d4 d5 { Merkezde eşit alan talep et. } 2. c4 c6 { d5'i piyonla destekle ve c8 filinin yolunu açık tut. } 3. Nf3 Nf6 { e4 karesini kontrol et. } 4. Nc3 dxc4 { c4 piyonunu alıp ...Bf5 ve ...e6 ile rahat gelişim kur. } 5. a4 Bf5 { Fil zincir dışına çıktı; artık ...e6 güvenle oynanabilir. } 6. e3 e6 { Merkezi kapat ve Bb4/O-O ile gelişimi tamamla. } *

[Event "Slav — Londra'ya Karşı"]
[Opening "D02 Queen's Pawn: vs London"]

1. d4 d5 2. Bf4 Nf6 3. e3 c5 { Londra yapısına erken ...c5 ve ...Qb6 ile baskı kur. } 4. c3 Nc6 5. Nf3 Qb6 { b2 piyonunu hedef al. } *`,
    pgnEn: `[Event "Slav — Main Line"]
[Opening "D15 Slav Defense: Three Knights"]

1. d4 d5 { Match White in the center. } 2. c4 c6 { Support d5 with a pawn while leaving the c8 bishop free. } 3. Nf3 Nf6 { Control e4 and develop naturally. } 4. Nc3 dxc4 { Capture on c4 to prepare ...Bf5 and ...e6. } 5. a4 Bf5 { Get the bishop outside the pawn chain before ...e6. } 6. e3 e6 { Solidify and follow with ...Bb4 and ...O-O. } *

[Event "Slav — vs London System"]
[Opening "D02 Queen's Pawn: vs London"]

1. d4 d5 2. Bf4 Nf6 3. e3 c5 { Challenge the London center early with ...c5 and ...Qb6. } 4. c3 Nc6 5. Nf3 Qb6 { Pressure the b2 pawn immediately. } *`,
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
