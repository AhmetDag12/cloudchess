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
