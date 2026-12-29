import { Chess } from 'chess.js';
import type { PuzzleItem } from './lichessApi.ts';

export interface PuzzleTeachingArrow {
  orig: string;
  dest?: string;
  brush: 'green' | 'yellow' | 'blue' | 'red';
}

export interface PuzzleTeachingNote {
  primaryMotif: string;
  title: string;
  explanation: string;
  firstMoveSan: string;
  arrows: PuzzleTeachingArrow[];
}

interface MotifExplanation {
  trTitle: string;
  enTitle: string;
  tr: string;
  en: string;
  priority: number;
}

export const PUZZLE_MOTIF_EXPLANATIONS: Record<string, MotifExplanation> = {
  smotheredMate: {
    trTitle: 'Boğmaca Matı',
    enTitle: 'Smothered Mate',
    tr: 'Rakip şah kendi taşlarıyla çevrili kaldığı için at şahına kaçış karesi bulamaz.',
    en: 'The enemy king is boxed in by its own pieces and cannot escape the knight check.',
    priority: 10,
  },
  backRankMate: {
    trTitle: 'Arka Sıra Matı',
    enTitle: 'Back-Rank Mate',
    tr: 'Piyon duvarı rakip şahın kaçışını kapatıyor; son yatayda kale veya vezir matı belirleyici.',
    en: 'The king is trapped behind its own pawn shield, allowing a decisive back-rank mate.',
    priority: 10,
  },
  arabianMate: {
    trTitle: 'Arap Matı',
    enTitle: 'Arabian Mate',
    tr: 'Kale ve at uyumuyla köşedeki şahın kaçış kareleri kapatılır.',
    en: 'Rook and knight coordinate to seal off the cornered king.',
    priority: 10,
  },
  bodenMate: {
    trTitle: 'Boden Matı',
    enTitle: 'Boden’s Mate',
    tr: 'İki çapraz fil birbiriyle kesişerek şahın tüm kaçış yollarını keser.',
    en: 'Crisscrossing bishops slice the king’s remaining escape squares.',
    priority: 10,
  },
  hookMate: {
    trTitle: 'Kanca Matı',
    enTitle: 'Hook Mate',
    tr: 'Kale, at ve piyon üçlüsü şahı kenarda kilitler.',
    en: 'Rook, knight, and pawn form a tight mating net on the edge.',
    priority: 10,
  },
  anastasiaMate: {
    trTitle: 'Anastasia Matı',
    enTitle: 'Anastasia’s Mate',
    tr: 'At şahın kaçış karelerini tutarken kale kenar hattında matı tamamlar.',
    en: 'The knight seals the escape squares while the rook delivers mate along the edge file.',
    priority: 10,
  },
  doubleCheck: {
    trTitle: 'Çifte Şah',
    enTitle: 'Double Check',
    tr: 'İki taş birden şah çekiyor. Şahın güvenle kaçabileceği ya da bir saldırganı alabileceği kareleri say.',
    en: 'Two pieces give check at once. Count the squares where the king can escape or safely capture an attacker.',
    priority: 9,
  },
  discoveredAttack: {
    trTitle: 'Açarak Saldırı',
    enTitle: 'Discovered Attack',
    tr: 'Öndeki taş çekilince arkadaki uzun menzilli taşın hattı açılır ve iki tehdit birden oluşur.',
    en: 'Moving the front piece unleashes a hidden line behind it, creating a double threat.',
    priority: 9,
  },
  fork: {
    trTitle: 'Çatal (Çifte Tehdit)',
    enTitle: 'Fork (Double Attack)',
    tr: 'Tek bir hamleyle iki değerli hedefe aynı anda saldırılarak materyal kazanılır.',
    en: 'A single move attacks two valuable targets at once so only one can be saved.',
    priority: 9,
  },
  pin: {
    trTitle: 'Açmaz',
    enTitle: 'Pin',
    tr: 'Öndeki taş, arkasındaki daha değerli taş veya şah nedeniyle yerinden ayrılamaz.',
    en: 'The front piece is immobilized because moving it exposes a more valuable piece or the king.',
    priority: 9,
  },
  skewer: {
    trTitle: 'Şiş',
    enTitle: 'Skewer',
    tr: 'Değerli taş hattan kaçmak zorunda kalır ve arkasındaki taş savunmasız bırakılır.',
    en: 'Attacking the higher-value piece forces it away, winning the piece lined up behind it.',
    priority: 9,
  },
  deflection: {
    trTitle: 'Saptırma',
    enTitle: 'Deflection',
    tr: 'Kritik savunma taşı görevinden uzaklaştırılarak mat veya taş kazancı açılır.',
    en: 'A key defender is lured away from its defensive duty, collapsing the position.',
    priority: 9,
  },
  attraction: {
    trTitle: 'Çekme (Tuzak Kareye Sürükleme)',
    enTitle: 'Attraction',
    tr: 'Rakip şah veya vezir taktik açıdan zayıf bir kareye çekilerek çatal ya da mata yakalanır.',
    en: 'The enemy king or piece is drawn onto a vulnerable square for a tactical strike.',
    priority: 9,
  },
  decoy: {
    trTitle: 'Yemleme',
    enTitle: 'Decoy',
    tr: 'Feda ile rakip taş kötü bir kareye çekilir ve belirleyici devam yolu kazanılır.',
    en: 'A sacrifice lures an enemy piece to an awkward square, enabling the winning follow-up.',
    priority: 9,
  },
  interference: {
    trTitle: 'Araya Girme',
    enTitle: 'Interference',
    tr: 'Rakibin iki taşı arasındaki savunma bağlantısı araya taş yerleştirilerek kesilir.',
    en: 'Placing a piece between two enemy defenders cuts their mutual protection.',
    priority: 9,
  },
  clearance: {
    trTitle: 'Kare / Hat Boşaltma',
    enTitle: 'Clearance',
    tr: 'Öndeki taş tempoyla çekilerek daha güçlü bir taş için kritik kare veya hat açılır.',
    en: 'Vacating a square or line with tempo unleashes a stronger piece behind it.',
    priority: 9,
  },
  xRayAttack: {
    trTitle: 'X-Ray Saldırı',
    enTitle: 'X-Ray Attack',
    tr: 'Uzun menzilli taş araya giren taşın arkasındaki kareyi kontrol ederek taktiği destekler.',
    en: 'A slider indirectly defends or attacks a critical square right through another piece.',
    priority: 8,
  },
  zwischenzug: {
    trTitle: 'Ara Hamle (Zwischenzug)',
    enTitle: 'In-Between Move (Zwischenzug)',
    tr: 'Beklenen geri alıştan önce zorlayıcı bir ara tehdit veya şah ile inisiyatif kazanılır.',
    en: 'Instead of an automatic recapture, an urgent in-between threat changes the tactical balance.',
    priority: 9,
  },
  intermezzo: {
    trTitle: 'Ara Hamle (Intermezzo)',
    enTitle: 'Intermezzo',
    tr: 'Sıradan geri alış yerine zorlayıcı bir ara hamle yapılarak somut kazanç elde edilir.',
    en: 'A forcing in-between move interrupts the expected sequence to gain material or tempo.',
    priority: 9,
  },
  capturingDefender: {
    trTitle: 'Savunmacıyı Yok Etme',
    enTitle: 'Removing the Defender',
    tr: 'Kritik kareyi veya taşı koruyan tek savunmacı ortadan kaldırılarak konum çökertilir.',
    en: 'Eliminating the sole defender of a key piece or square leaves the target undefended.',
    priority: 9,
  },
  removingTheDefender: {
    trTitle: 'Savunmacıyı Yok Etme',
    enTitle: 'Removing the Defender',
    tr: 'Kilit savunmacı taş alınarak veya kovularak koruduğu hedef düşürülür.',
    en: 'Eliminating or chasing away the key defender collapses the defense of its target.',
    priority: 9,
  },
  overloading: {
    trTitle: 'Aşırı Yüklenme',
    enTitle: 'Overloading',
    tr: 'Tek bir savunma taşı aynı anda iki görevi üstlenemez; birini korurken diğerini bırakır.',
    en: 'One defender cannot guard two vital tasks simultaneously.',
    priority: 9,
  },
  trappedPiece: {
    trTitle: 'Sıkışmış Taş',
    enTitle: 'Trapped Piece',
    tr: 'Rakip taşın tüm güvenli kaçış kareleri kapatılarak materyal kazanılır.',
    en: 'Every safe retreat square for the enemy piece is sealed off, winning material.',
    priority: 8,
  },
  hangingPiece: {
    trTitle: 'Boşta Taş',
    enTitle: 'Hanging Piece',
    tr: 'Korunmasız bırakılan taş doğrudan veya zorlayıcı bir ara şahla toplanır.',
    en: 'An undefended enemy piece is picked up cleanly or via a forcing sequence.',
    priority: 8,
  },
  sacrifice: {
    trTitle: 'Taktik Feda',
    enTitle: 'Tactical Sacrifice',
    tr: 'Kısa vadeli materyal fedasıyla rakip şah açılır veya daha büyük karşılık zorlanır.',
    en: 'Giving up material temporarily shatters the opponent’s king safety or wins more back.',
    priority: 8,
  },
  quietMove: {
    trTitle: 'Sessiz Hamle',
    enTitle: 'Quiet Move',
    tr: 'Şah çekmeden veya taş almadan durdurulamaz bir tehdit kurarak rakibi çaresiz bırakır.',
    en: 'A non-forcing move sets up an unstoppable threat with no adequate defense.',
    priority: 8,
  },
  promotion: {
    trTitle: 'Terfi Yarışı',
    enTitle: 'Promotion',
    tr: 'Geçer piyonun vezire çıkış yolu zorlayıcı hamlelerle güvenceye alınır.',
    en: 'Forcing play clears the path for a passed pawn to promote decisively.',
    priority: 8,
  },
  underPromotion: {
    trTitle: 'Alt Terfi',
    enTitle: 'Underpromotion',
    tr: 'Vezir yerine at, kale veya fil seçerek pattan kaçınılır ya da belirleyici çatal/mat kurulur.',
    en: 'Promoting to a knight, rook, or bishop avoids stalemate or delivers an immediate fork/mate.',
    priority: 9,
  },
  zugzwang: {
    trTitle: 'Zugzwang',
    enTitle: 'Zugzwang',
    tr: 'Rakibin yapacağı her yasal hamle konumunu daha da bozduğu için hamle sırası rakibe verilir.',
    en: 'Any legal reply worsens the opponent’s position, so passing the move decides the game.',
    priority: 9,
  },
  mateIn1: {
    trTitle: '1 Hamlede Mat',
    enTitle: 'Mate in 1',
    tr: 'Rakip şahın tüm kaçış kareleri kapalı; tek hamlede doğrudan mat mevcut.',
    en: 'All escape squares are covered—deliver immediate checkmate in one move.',
    priority: 7,
  },
  mateIn2: {
    trTitle: '2 Hamlede Mat',
    enTitle: 'Mate in 2',
    tr: 'İlk zorlayıcı hamle rakibin tüm savunmalarını keser ve ikinci hamlede matı garantiler.',
    en: 'The forcing first move leaves only helpless replies before mate on move two.',
    priority: 7,
  },
  mateIn3: {
    trTitle: '3 Hamlede Mat',
    enTitle: 'Mate in 3',
    tr: 'Kesin zorlayıcı hamle zinciri rakip şahı üç hamlede mat ağına sürükler.',
    en: 'An exact forcing sequence drives the enemy king into a checkmate net in three moves.',
    priority: 7,
  },
  mate: {
    trTitle: 'Mat Ağı',
    enTitle: 'Checkmate Net',
    tr: 'Taş koordinasyonuyla rakip şahın kaçış yolları kesilerek zorunlu mat kurulur.',
    en: 'Coordinated pieces seal the king’s flight squares to force checkmate.',
    priority: 6,
  },
  exposedKing: {
    trTitle: 'Açıkta Kalan Şah',
    enTitle: 'Exposed King',
    tr: 'Korunmasız kalan şaha karşı tempolu şahlar ve tehditlerle belirleyici saldırı kurulur.',
    en: 'Attacking the unshielded king with tempo forces material gain or checkmate.',
    priority: 7,
  },
  kingsideAttack: {
    trTitle: 'Şah Kanadı Hücumu',
    enTitle: 'Kingside Attack',
    tr: 'Rok bölgesindeki zayıf kareler ve açık hatlar üzerinden doğrudan şaha yüklenilir.',
    en: 'Exploiting weak squares and open lines around the castled king breaks through.',
    priority: 7,
  },
  queensideAttack: {
    trTitle: 'Vezir Kanadı Hücumu',
    enTitle: 'Queenside Attack',
    tr: 'Vezir kanadındaki taş yoğunluğu ve açık hatlarla rakip savunma yarılır.',
    en: 'Open files and piece activity on the queenside overwhelm the opponent’s defenses.',
    priority: 7,
  },
  defensiveMove: {
    trTitle: 'Tek Savunma Hamlesi',
    enTitle: 'Only Defensive Move',
    tr: 'Rakibin yıkıcı tehdidini durduran ve dengeyi (veya üstünlüğü) koruyan hassas savunma.',
    en: 'The precise defensive resource neutralizes the opponent’s threat and saves the game.',
    priority: 8,
  },
  rookEndgame: {
    trTitle: 'Kale Oyunsonu Tekniği',
    enTitle: 'Rook Endgame Technique',
    tr: 'Aktif kale yerleşimi ve şah desteğiyle oyunsonu net şekilde kazanca taşınır.',
    en: 'Active rook placement and king coordination convert the endgame cleanly.',
    priority: 6,
  },
  pawnEndgame: {
    trTitle: 'Piyon Oyunsonu Hesabı',
    enTitle: 'Pawn Endgame Calculation',
    tr: 'Şah muhalefeti, anahtar kareler veya geçer piyon yarışı kesin hesapla kazanılır.',
    en: 'Exact calculation of opposition, key squares, or pawn races decides the ending.',
    priority: 6,
  },
  endgame: {
    trTitle: 'Oyunsonu Tekniği',
    enTitle: 'Endgame Technique',
    tr: 'Az taşlı konumda kesin hesap ve şah aktivitesi kazancı belirler.',
    en: 'Precise calculation and king activity decide the simplified ending.',
    priority: 5,
  },
  stalemate: {
    trTitle: 'Pat Kurtarışı / Pat Kontrolü',
    enTitle: 'Stalemate Resource',
    tr: 'Pat fikri kullanılarak kayıp konum kurtarılır veya kazanırken pat tuzağından kaçınılır.',
    en: 'Using a stalemate resource saves a lost game—or avoiding it secures the win.',
    priority: 8,
  },
  crushing: {
    trTitle: 'Belirleyici Taktik Vuruş',
    enTitle: 'Decisive Tactical Strike',
    tr: 'Zorlayıcı hamle sırası rakibin savunmasını kırarak kesin üstünlük sağlar.',
    en: 'A forcing tactical sequence breaks through for a decisive advantage.',
    priority: 2,
  },
  advantage: {
    trTitle: 'Üstünlük Kazanan Devam',
    enTitle: 'Winning Advantage',
    tr: 'En keskin devam yolu rakibe karşı net materyal veya konumsal üstünlük getirir.',
    en: 'The sharpest continuation secures a clear material or positional advantage.',
    priority: 1,
  },
};

export function explainPuzzleSolution(
  puzzle: Pick<PuzzleItem, 'fen' | 'solution' | 'themes'>,
  lang: 'tr' | 'en',
  preferredMotif?: string
): PuzzleTeachingNote {
  const themes = Array.isArray(puzzle.themes) ? puzzle.themes : [];
  let primaryMotif = 'crushing';
  let bestPriority = -1;
  for (const t of themes) {
    const info = PUZZLE_MOTIF_EXPLANATIONS[t];
    if (info && t === preferredMotif) {
      primaryMotif = t;
      break;
    }
    if (info && info.priority > bestPriority) {
      bestPriority = info.priority;
      primaryMotif = t;
    }
  }
  const meta = PUZZLE_MOTIF_EXPLANATIONS[primaryMotif] ?? PUZZLE_MOTIF_EXPLANATIONS.crushing;

  const arrows: PuzzleTeachingArrow[] = [];
  let firstMoveSan = '';
  const firstUci = puzzle.solution?.[0];
  if (firstUci && firstUci.length >= 4) {
    const orig = firstUci.slice(0, 2);
    const dest = firstUci.slice(2, 4);
    arrows.push({ orig, dest, brush: 'green' });
    try {
      const board = new Chess(puzzle.fen);
      const played = board.move({
        from: orig,
        to: dest,
        ...(firstUci[4] ? { promotion: firstUci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
      });
      firstMoveSan = played.san;

      // Highlight the continuation key move (player's second move, ply index 2) in yellow if present
      if (puzzle.solution.length >= 3) {
        const oppUci = puzzle.solution[1];
        const nextUci = puzzle.solution[2];
        if (oppUci && oppUci.length >= 4 && nextUci && nextUci.length >= 4) {
          board.move({
            from: oppUci.slice(0, 2),
            to: oppUci.slice(2, 4),
            ...(oppUci[4] ? { promotion: oppUci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
          });
          arrows.push({ orig: nextUci.slice(0, 2), dest: nextUci.slice(2, 4), brush: 'yellow' });
        }
      }
    } catch {
      // keep primary arrow
    }
  }

  return {
    primaryMotif,
    title: lang === 'en' ? meta.enTitle : meta.trTitle,
    explanation: lang === 'en' ? meta.en : meta.tr,
    firstMoveSan,
    arrows,
  };
}
