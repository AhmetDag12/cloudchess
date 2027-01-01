export type TacticsLessonCategory =
  | 'checkmate_patterns'
  | 'tactical_motifs'
  | 'opening_principles';

export interface TacticsArrowShape {
  orig: string;
  dest?: string;
  brush: 'green' | 'yellow' | 'blue' | 'red';
}

export interface TacticsStepAnnotation {
  /** Teaching arrows shown BEFORE the user plays this step (0-indexed user turn) */
  shapes: TacticsArrowShape[];
  tipTr: string;
  tipEn: string;
}

export interface TacticsLesson {
  id: string;
  category: TacticsLessonCategory;
  difficulty: 1 | 2 | 3;
  playerColor: 'w' | 'b';
  fen: string;
  titleTr: string;
  titleEn: string;
  conceptTr: string;
  conceptEn: string;
  goalTr: string;
  goalEn: string;
  /** Alternating player/opponent UCI moves; odd length so player makes first and last move. */
  solutionUcis: string[];
  /** Visual arrows & guidance keyed by user move index (0, 1, 2...). */
  stepAnnotations: TacticsStepAnnotation[];
  closingTr: string;
  closingEn: string;
}

export const TACTICS_LESSONS: TacticsLesson[] = [
  {
    "id": "mate_anastasia",
    "category": "checkmate_patterns",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "5r1k/4Nppp/8/8/8/4R2Q/5PPP/6K1 w - - 0 1",
    "titleTr": "Anastasia Matı",
    "titleEn": "Anastasia's Mate",
    "conceptTr": "e7 atı g8 ve g6 kaçışlarını keserken vezir fedası h-hattını açar ve kale mat eder.",
    "conceptEn": "The e7 knight seals g8 and g6 while a queen sacrifice opens the h-file for the rook mate.",
    "goalTr": "Veziri h7’de feda edip kaleyi h-hattına kaydırarak Anastasia Matını tamamla.",
    "goalEn": "Sacrifice the queen on h7 and swing the rook to the h-file for Anastasia’s Mate.",
    "solutionUcis": [
      "h3h7",
      "h8h7",
      "e3h3"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "e7",
            "dest": "g8",
            "brush": "blue"
          },
          {
            "orig": "e7",
            "dest": "g6",
            "brush": "blue"
          },
          {
            "orig": "h3",
            "dest": "h7",
            "brush": "green"
          },
          {
            "orig": "h8",
            "brush": "red"
          }
        ],
        "tipTr": "e7 atı şahın g8 ve g6 kaçışlarını kesiyor — Qxh7+! fedasıyla h-hattını aç!",
        "tipEn": "The e7 knight already seals g8 and g6 — sacrifice Qxh7+! to open the h-file!"
      },
      {
        "shapes": [
          {
            "orig": "e3",
            "dest": "h3",
            "brush": "green"
          },
          {
            "orig": "h3",
            "dest": "h7",
            "brush": "red"
          }
        ],
        "tipTr": "Şah h7’de kendi g7 piyonuna sıkıştı — Rh3# ile Anastasia Matını indir!",
        "tipEn": "The king is boxed against its own g7 pawn — deliver Rh3#!"
      }
    ],
    "closingTr": "Mükemmel! Anastasia matında e7 atı ve h-hattı kalesi köşedeki şahı kendi piyonuna yaslayıp mat eder.",
    "closingEn": "Textbook Anastasia’s Mate: the e7 knight and h-file rook trap the king against its own pawn."
  },
  {
    "id": "mate_arabian",
    "category": "checkmate_patterns",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "7k/6pp/5N2/8/8/8/5PPP/R5K1 w - - 0 1",
    "titleTr": "Arap Matı",
    "titleEn": "Arabian Mate",
    "conceptTr": "f6 atı hem g8 kaçışını keser hem köşe karesini kontrol eder; kale son yatayda mat eder.",
    "conceptEn": "The f6 knight seals g8 while the rook drops to the back rank for a corner mate.",
    "goalTr": "Kaleyi 8. yataya indirerek klasik Arap Matını tamamla.",
    "goalEn": "Drop the rook to the back rank to deliver the classic Arabian Mate.",
    "solutionUcis": [
      "a1a8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "f6",
            "dest": "g8",
            "brush": "blue"
          },
          {
            "orig": "f6",
            "dest": "h7",
            "brush": "blue"
          },
          {
            "orig": "a1",
            "dest": "a8",
            "brush": "green"
          },
          {
            "orig": "h8",
            "brush": "red"
          }
        ],
        "tipTr": "f6 atı g8 kaçış karesini tamamen kilitledi — Ra8# tek hamlede mat!",
        "tipEn": "The f6 knight locks g8 completely — play Ra8# for instant checkmate!"
      }
    ],
    "closingTr": "Harika! Kale ve at köşedeki şaha karşı başka hiçbir taşa ihtiyaç duymadan Arap Matı kurar.",
    "closingEn": "Clean Arabian Mate! Rook and knight coordinate in the corner with zero extra pieces."
  },
  {
    "id": "mate_boden",
    "category": "checkmate_patterns",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "2kr3r/pp1n1ppp/2p5/8/5B2/2QB4/PPP2PPP/R3K2R w KQ - 0 1",
    "titleTr": "Boden Matı",
    "titleEn": "Boden's Mate",
    "conceptTr": "İki fil çapraz makas oluşturur: vezir c6 piyonunu feda ederek a6–c8 çaprazını açar.",
    "conceptEn": "Crisscrossing bishops trap a queenside-castled king after a queen sacrifice blasts open c6.",
    "goalTr": "Veziri c6’da feda et ve ikinci fille Boden Matını tamamla.",
    "goalEn": "Sacrifice the queen on c6 and finish with the crisscrossing bishop mate.",
    "solutionUcis": [
      "c3c6",
      "b7c6",
      "d3a6"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "f4",
            "dest": "b8",
            "brush": "blue"
          },
          {
            "orig": "c3",
            "dest": "c6",
            "brush": "green"
          },
          {
            "orig": "d3",
            "dest": "a6",
            "brush": "yellow"
          },
          {
            "orig": "c8",
            "brush": "red"
          }
        ],
        "tipTr": "f4 fili b8–c7 kaçışını kesiyor; c6 duvarını Qxc6+ fedasıyla yık!",
        "tipEn": "The f4 bishop seals b8 and c7; blast open c6 with Qxc6+!"
      },
      {
        "shapes": [
          {
            "orig": "d3",
            "dest": "a6",
            "brush": "green"
          },
          {
            "orig": "a6",
            "dest": "c8",
            "brush": "red"
          }
        ],
        "tipTr": "Ba6# ile çapraz makas matını tamamla: iki fil kaçış karelerini keser.",
        "tipEn": "Deliver Ba6# for Boden’s Mate: the two bishops cut off the flight squares."
      }
    ],
    "closingTr": "Muhteşem vezir fedası! Uzun rok atan şahlara karşı çapraz fil makasını her zaman ara.",
    "closingEn": "Brilliant queen sacrifice! Always spot Boden’s crisscrossing bishops against queenside castling."
  },
  {
    "id": "mate_smothered",
    "category": "checkmate_patterns",
    "difficulty": 3,
    "playerColor": "w",
    "fen": "5r1k/6pp/7N/8/8/1Q6/5PPP/6K1 w - - 0 1",
    "titleTr": "Boğmaca Matı (Philidor Mirası)",
    "titleEn": "Smothered Mate (Philidor’s Legacy)",
    "conceptTr": "Vezir g8’de feda edilerek kaleyi şahın yanına çeker; şah kendi taşlarının arasında atla mat olur.",
    "conceptEn": "Sacrificing the queen on g8 forces the rook to seal the king in so the knight delivers mate.",
    "goalTr": "Veziri g8’de feda edip atla klasik Boğmaca Matını gerçekleştir.",
    "goalEn": "Sacrifice the queen on g8, then deliver Smothered Mate with the knight.",
    "solutionUcis": [
      "b3g8",
      "f8g8",
      "h6f7"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "b3",
            "dest": "g8",
            "brush": "green"
          },
          {
            "orig": "h6",
            "dest": "g8",
            "brush": "blue"
          },
          {
            "orig": "h6",
            "dest": "f7",
            "brush": "yellow"
          },
          {
            "orig": "h8",
            "brush": "red"
          }
        ],
        "tipTr": "Qg8+! Şah veziri alamaz (h6 atı koruyor), bu yüzden ...Rxg8 zorunlu ve şah kendi kafesine kapanır!",
        "tipEn": "Qg8+! The h6 knight guards g8, forcing ...Rxg8 and locking the king inside its own box!"
      },
      {
        "shapes": [
          {
            "orig": "h6",
            "dest": "f7",
            "brush": "green"
          },
          {
            "orig": "f7",
            "dest": "h8",
            "brush": "red"
          }
        ],
        "tipTr": "Şahın hiçbir kaçış karesi kalmadı — Nf7# ile Boğmaca Matını bitir!",
        "tipEn": "Zero escape squares left — finish with Nf7#!"
      }
    ],
    "closingTr": "Satranç tarihinin en zarif motifi: kendi taşlarıyla çevrili şah tek bir atla mat olur!",
    "closingEn": "One of chess’s purest gems: a cornered king smothered by its own pieces falls to a lone knight!"
  },
  {
    "id": "mate_hook",
    "category": "checkmate_patterns",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "4k3/4p1p1/5P2/4N3/8/8/6PP/3R2K1 w - - 0 1",
    "titleTr": "Kanca Matı (Hook Mate)",
    "titleEn": "Hook Mate",
    "conceptTr": "At tarafından korunan piyon şahın önünü kapatır, kale ise son yataydan kanca matı indirir.",
    "conceptEn": "A pawn protected by a knight seals the king’s flight while the rook mates on the back rank.",
    "goalTr": "Piyonla şahı f8’e sür ve kaleyle Kanca Matını tamamla.",
    "goalEn": "Drive the king to f8 with the pawn, then deliver Hook Mate with the rook.",
    "solutionUcis": [
      "f6f7",
      "e8f8",
      "d1d8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "f6",
            "dest": "f7",
            "brush": "green"
          },
          {
            "orig": "e5",
            "dest": "f7",
            "brush": "blue"
          },
          {
            "orig": "e8",
            "dest": "f8",
            "brush": "yellow"
          }
        ],
        "tipTr": "e5 atı f7 karesini koruyor — f7+ ile şahı f8 köşesine zorla!",
        "tipEn": "Your e5 knight guards f7 — push f7+ to force the king onto f8!"
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "green"
          },
          {
            "orig": "d8",
            "dest": "f8",
            "brush": "red"
          },
          {
            "orig": "e5",
            "dest": "g6",
            "brush": "blue"
          }
        ],
        "tipTr": "Rd8# ile Kanca Matını tamamla: kale son yatayda, at kaçışı keser.",
        "tipEn": "Deliver Rd8# to finish the Hook Mate: the rook lands on the back rank while the knight seals escape."
      }
    ],
    "closingTr": "Harika! Kale, at ve piyonun bu sıkı kanca düzeni oyunsonunda sıkça karşımıza çıkar.",
    "closingEn": "Clean Hook Mate! Rook, knight, and pawn form a deadly net in practical endgames."
  },
  {
    "id": "mate_opera",
    "category": "checkmate_patterns",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1",
    "titleTr": "Opera Matı (Paul Morphy)",
    "titleEn": "Opera Mate (Paul Morphy)",
    "conceptTr": "Vezir fedası d7 atını d-hattından saptırır; g5 fili destekli kale d8’de mat eder.",
    "conceptEn": "A queen sacrifice deflects the d7 knight off the d-file so the bishop-backed rook mates on d8.",
    "goalTr": "Paul Morphy’nin 1858 Paris Opera oyunundaki efsanevi 2 hamlelik matını oyna.",
    "goalEn": "Recreate Paul Morphy’s immortal 1858 Paris Opera House mate in two.",
    "solutionUcis": [
      "b3b8",
      "d7b8",
      "d1d8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "b3",
            "dest": "b8",
            "brush": "green"
          },
          {
            "orig": "g5",
            "dest": "d8",
            "brush": "blue"
          },
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "yellow"
          },
          {
            "orig": "e8",
            "brush": "red"
          }
        ],
        "tipTr": "d7 atı d8’i tutuyor — Qb8+! ile atı d-hattından saptır!",
        "tipEn": "The d7 knight guards d8 — deflect it with the famous Qb8+!"
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "green"
          },
          {
            "orig": "g5",
            "dest": "d8",
            "brush": "blue"
          }
        ],
        "tipTr": "g5 fili d8 karesini koruyor — Rd8# ile Opera Matını tamamla!",
        "tipEn": "The g5 bishop backs up d8 — play Rd8# for the Opera Mate!"
      }
    ],
    "closingTr": "Efsanevi Morphy Opera Matı! Gelişim üstünlüğü ve açık d-hattı her zaman büyük taktikler doğurur.",
    "closingEn": "Morphy’s immortal Opera Mate! Rapid development and open central files create decisive attacks."
  },
  {
    "id": "mate_greco",
    "category": "checkmate_patterns",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "5r1k/6pp/8/8/2B5/7R/5PPP/3Q2K1 w - - 0 1",
    "titleTr": "Greco Matı",
    "titleEn": "Greco's Mate",
    "conceptTr": "c4 fili açık a2–g8 çaprazıyla g8 kaçışını kilitler; kale h7 fedasıyla hattı açar ve vezir h5’ten mat eder.",
    "conceptEn": "The c4 bishop seals g8 along the open diagonal while a rook sacrifice on h7 clears the h-file.",
    "goalTr": "h7 piyonunu kaleyle kırıp vezirle Greco Matını tamamla.",
    "goalEn": "Smash h7 with the rook, then bring the queen to the h-file for Greco’s Mate.",
    "solutionUcis": [
      "h3h7",
      "h8h7",
      "d1h5"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "c4",
            "dest": "g8",
            "brush": "blue"
          },
          {
            "orig": "h3",
            "dest": "h7",
            "brush": "green"
          },
          {
            "orig": "d1",
            "dest": "h5",
            "brush": "yellow"
          }
        ],
        "tipTr": "c4 fili g8 karesini kesmiş durumda — Rxh7+! fedasıyla siyah şahı h-hattına çek!",
        "tipEn": "Your c4 bishop seals g8 — sacrifice Rxh7+! to drag the king onto the open h-file!"
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "h5",
            "brush": "green"
          },
          {
            "orig": "h5",
            "dest": "h7",
            "brush": "red"
          },
          {
            "orig": "c4",
            "dest": "g8",
            "brush": "blue"
          }
        ],
        "tipTr": "Qh5# ile Greco Matını indir: vezir şahın korumasında h-hattını kapatır.",
        "tipEn": "Deliver Qh5# for Greco’s Mate: the queen closes the h-file under the king’s protection."
      }
    ],
    "closingTr": "Harika! İtalyan fili (c4) ve açık h-hattı birleştiğinde şah kanadı savunmasız kalır.",
    "closingEn": "Superb! An Italian c4 bishop paired with an open h-file creates lethal mating nets."
  },
  {
    "id": "mate_lolli",
    "category": "checkmate_patterns",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "r3r1k1/pb3p1p/1p3Pp1/8/5Q2/8/PPP2PPP/R5K1 w - - 0 1",
    "titleTr": "Lolli Matı",
    "titleEn": "Lolli's Mate",
    "conceptTr": "f6 piyonu rakip şahın boğazına takılan bir kama gibidir; vezir koyu karelerden h6 ve g7’ye sızar.",
    "conceptEn": "A wedge pawn on f6 paralyzes the castled king so the queen infiltrates the dark squares to h6 and g7.",
    "goalTr": "f6 piyonunun desteğiyle h6’ya sızıp g7’de Lolli Matını kur.",
    "goalEn": "Infiltrate the weak dark square h6, then deliver Lolli’s Mate on g7.",
    "solutionUcis": [
      "f4h6",
      "g8h8",
      "h6g7"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "f6",
            "dest": "g7",
            "brush": "blue"
          },
          {
            "orig": "f4",
            "dest": "h6",
            "brush": "green"
          },
          {
            "orig": "g7",
            "brush": "red"
          }
        ],
        "tipTr": "f6 piyonu g7 karesini koruyor — Qh6 ile koyu karelerden sızarak durdurulamaz mat tehdidi kur!",
        "tipEn": "The f6 pawn guards g7 — invade with Qh6 to set up unstoppable checkmate on g7!"
      },
      {
        "shapes": [
          {
            "orig": "h6",
            "dest": "g7",
            "brush": "green"
          },
          {
            "orig": "f6",
            "dest": "g7",
            "brush": "blue"
          }
        ],
        "tipTr": "Qg7# ile Lolli Matını tamamla: vezir g7’de şahın desteğiyle mat eder.",
        "tipEn": "Finish with Qg7# for Lolli’s Mate: the queen mates on g7 with the king’s support."
      }
    ],
    "closingTr": "Harika! ...g6 sürülünce zayıflayan h6–g7 koyu kareleri, f6 piyonuyla birleşince öldürücüdür.",
    "closingEn": "Well played! Weak dark squares around ...g6 combined with an f6 pawn lead directly to Lolli’s Mate."
  },
  {
    "id": "mate_swallows_tail",
    "category": "checkmate_patterns",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "3r1r2/4k3/4p3/3P4/8/4Q3/8/6K1 w - - 0 1",
    "titleTr": "Kırlangıç Kuyruğu Matı",
    "titleEn": "Swallow's Tail Mate",
    "conceptTr": "Şahın iki arka çaprazı kendi taşlarıyla kapalıyken destekli vezir doğrudan önünden mat eder.",
    "conceptEn": "Two friendly pieces block the king’s back diagonal retreats while a protected queen mates right in front.",
    "goalTr": "d5 piyonunun desteğiyle e6 piyonunu alıp Kırlangıç Kuyruğu Matını tamamla.",
    "goalEn": "Capture on e6 backed by the d5 pawn to deliver the Swallow’s Tail Mate.",
    "solutionUcis": [
      "e3e6"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d5",
            "dest": "e6",
            "brush": "blue"
          },
          {
            "orig": "e3",
            "dest": "e6",
            "brush": "green"
          },
          {
            "orig": "d8",
            "brush": "yellow"
          },
          {
            "orig": "f8",
            "brush": "yellow"
          }
        ],
        "tipTr": "d8 ve f8 kaleleri şahın arka kaçışlarını tıkıyor; d5 destekli Qxe6# tek hamlede mat!",
        "tipEn": "Black’s rooks on d8 and f8 block the escape squares — Qxe6# is instant Swallow’s Tail Mate!"
      }
    ],
    "closingTr": "Temiz bir Kırlangıç Kuyruğu Matı! Merkezde yakalanan şahların arka kaçışlarını daima kontrol et.",
    "closingEn": "Crisp Swallow’s Tail Mate! Always check if a king’s own pieces block its rear escape squares."
  },
  {
    "id": "mate_epaulette",
    "category": "checkmate_patterns",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "3rkr2/8/4p3/8/8/4Q3/8/4R1K1 w - - 0 1",
    "titleTr": "Apolet Matı",
    "titleEn": "Epaulette Mate",
    "conceptTr": "Şahın sağında ve solunda duran iki kendi kalesi apolet gibi kaçışlarını kapatır; vezir ortadan mat eder.",
    "conceptEn": "Two friendly rooks flank the king like shoulder epaulettes, trapping it against a central queen check.",
    "goalTr": "e-hattındaki desteğinle e6’yı alıp Apolet Matını indir.",
    "goalEn": "Capture on e6 backed by your rook to deliver Epaulette Mate.",
    "solutionUcis": [
      "e3e6"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "e1",
            "dest": "e6",
            "brush": "blue"
          },
          {
            "orig": "e3",
            "dest": "e6",
            "brush": "green"
          },
          {
            "orig": "d8",
            "brush": "yellow"
          },
          {
            "orig": "f8",
            "brush": "yellow"
          }
        ],
        "tipTr": "d8 ve f8 kaleleri şahın yanlarını tıkamış — Qxe6# doğrudan Apolet Matı!",
        "tipEn": "The rooks on d8 and f8 seal both flanks — Qxe6# delivers classic Epaulette Mate!"
      }
    ],
    "closingTr": "Harika! Rok yapamamış ve kaleleri arasında sıkışmış şahlar Apolet Matına çok açıktır.",
    "closingEn": "Classic Epaulette Mate! Uncastled kings flanked by their own rooks are prime targets."
  },
  {
    "id": "mate_damiano",
    "category": "checkmate_patterns",
    "difficulty": 3,
    "playerColor": "w",
    "fen": "5rk1/5pp1/6P1/8/8/8/5Q2/6KR w - - 0 1",
    "titleTr": "Damiano Matı",
    "titleEn": "Damiano's Mate",
    "conceptTr": "g6 piyonu h7’yi tutarken kale h8 fedasıyla şahı çeker; vezir h-hattından h7’ye inip mat eder.",
    "conceptEn": "A pawn on g6 sets up a rook sacrifice on h8 so the queen sweeps down the h-file to h7#.",
    "goalTr": "Kaleyi h8’de feda ederek 3 hamlede klasik Damiano Matını kur.",
    "goalEn": "Sacrifice the rook on h8 to execute the iconic 3-move Damiano’s Mate.",
    "solutionUcis": [
      "h1h8",
      "g8h8",
      "f2h4",
      "h8g8",
      "h4h7"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "h1",
            "dest": "h8",
            "brush": "green"
          },
          {
            "orig": "g6",
            "dest": "h7",
            "brush": "blue"
          },
          {
            "orig": "f2",
            "dest": "h4",
            "brush": "yellow"
          }
        ],
        "tipTr": "g6 piyonu h7 karesini koruyor — Rh8+! fedasıyla şahı h-hattına çek ve vezire yol aç!",
        "tipEn": "Your g6 pawn guards h7 — sacrifice Rh8+! to clear the h-file for your queen!"
      },
      {
        "shapes": [
          {
            "orig": "f2",
            "dest": "h4",
            "brush": "green"
          },
          {
            "orig": "h4",
            "dest": "h8",
            "brush": "red"
          }
        ],
        "tipTr": "Veziri h4’e çıkararak şah çek ve siyah şahı g8’e geri sür!",
        "tipEn": "Swing the queen to h4+ to drive the king back to g8!"
      },
      {
        "shapes": [
          {
            "orig": "h4",
            "dest": "h7",
            "brush": "green"
          },
          {
            "orig": "g6",
            "dest": "h7",
            "brush": "blue"
          }
        ],
        "tipTr": "Qh7# ile Damiano Matını tamamla: vezir h7’de şahın korumasında mat eder.",
        "tipEn": "Finish with Qh7# for Damiano’s Mate: the queen mates on h7 beside its king."
      }
    ],
    "closingTr": "Müthiş kombinezon! g6/g3 piyon kancası + açık h-hattı olduğunda Rh8+ fedasını mutlaka hesapla.",
    "closingEn": "Brilliant combination! Whenever you have a g6 pawn hook and an open h-file, look for Rh8+!"
  },
  {
    "id": "mate_pillsbury",
    "category": "checkmate_patterns",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "2r4k/5pRp/8/8/8/8/1B3P1P/7K w - - 0 1",
    "titleTr": "Pillsbury Matı",
    "titleEn": "Pillsbury's Mate",
    "conceptTr": "g-hattındaki kale açarak şah çekerken g7–g8 kaçışlarını kilitler; uzun çapraz fili matı tamamlar.",
    "conceptEn": "The g-file rook unveils a discovered check while sealing the g-file so the long-diagonal bishop delivers mate.",
    "goalTr": "Kaleyi g6’ya çekerek açarak şah çek ve uzun çapraz filiyle Pillsbury Matını indir.",
    "goalEn": "Step the rook to g6 for a lethal discovered check, then finish with Bxf6#.",
    "solutionUcis": [
      "g7g6",
      "f7f6",
      "b2f6"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "g7",
            "dest": "g6",
            "brush": "green"
          },
          {
            "orig": "b2",
            "dest": "h8",
            "brush": "red"
          },
          {
            "orig": "g6",
            "dest": "g8",
            "brush": "blue"
          }
        ],
        "tipTr": "Rg6+! Açarak şah çekerken g-hattını kapalı tut — Siyah ...f6 ile çaprazı kapatmak zorunda!",
        "tipEn": "Rg6+! Unleash discovered check while keeping the g-file sealed — Black is forced to play ...f6!"
      },
      {
        "shapes": [
          {
            "orig": "b2",
            "dest": "f6",
            "brush": "green"
          },
          {
            "orig": "f6",
            "dest": "h8",
            "brush": "red"
          },
          {
            "orig": "g6",
            "dest": "g8",
            "brush": "blue"
          }
        ],
        "tipTr": "Şimdi Bxf6# ile g6 kalesinin desteğiyle Pillsbury Matını tamamla!",
        "tipEn": "Capture Bxf6# backed by the g6 rook for a textbook Pillsbury’s Mate!"
      }
    ],
    "closingTr": "Harika! Fianchetto fili + yarı açık g-hattı kalesi satrançtaki en keskin hücum ikililerindendir.",
    "closingEn": "Textbook Pillsbury’s Mate! A fianchettoed bishop plus a g-file rook is a lethal attacking battery."
  },
  {
    "id": "motif_pin",
    "category": "tactical_motifs",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "4k3/pp3ppp/2p5/4q3/8/8/PPP2PPP/3QR1K1 w - - 0 1",
    "titleTr": "Mutlak Açmaz (Pin)",
    "titleEn": "Absolute Pin",
    "conceptTr": "Şahın önündeki taş mutlak açmazdadır: kıpırdayamadığı için daha ucuz bir taşla veya destekle kazanılır.",
    "conceptEn": "A piece shielding the king is absolutely pinned and cannot legally step off the line.",
    "goalTr": "e-hattındaki mutlak açmazı kullanarak siyah veziri kazan ve mat et.",
    "goalEn": "Exploit the absolute pin on the e-file to win Black’s queen and finish the game.",
    "solutionUcis": [
      "e1e5",
      "e8f8",
      "d1d8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "e1",
            "dest": "e5",
            "brush": "green"
          },
          {
            "orig": "e5",
            "dest": "e8",
            "brush": "red"
          },
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "blue"
          }
        ],
        "tipTr": "e5 veziri e8 şahına bağlı. Rxe5+ ile veziri kazan, çünkü şah veziri bırakamaz.",
        "tipEn": "The queen on e5 is pinned to the king on e8. Take it with Rxe5+, because the king cannot let the queen go."
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "green"
          },
          {
            "orig": "d8",
            "dest": "f8",
            "brush": "red"
          }
        ],
        "tipTr": "Qd8# ile son yatayda oyunu bitir: vezir şahın kaçışını keser.",
        "tipEn": "Finish with Qd8# on the back rank: the queen cuts off the king’s escape."
      }
    ],
    "closingTr": "Harika! Açık e-hattında şah ve vezir aynı hizadayken açmaz her zaman belirleyicidir.",
    "closingEn": "Clean execution! Never leave your queen and king aligned on an open central file."
  },
  {
    "id": "motif_skewer",
    "category": "tactical_motifs",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "8/3k4/8/8/8/7q/2B5/6K1 w - - 0 1",
    "titleTr": "Çapraz Şiş (Skewer)",
    "titleEn": "Diagonal Skewer",
    "conceptTr": "Şiş, açmazın tersidir: öndeki şaha şah çekilir, şah çekilince arkasındaki vezir düşer.",
    "conceptEn": "A skewer reverses a pin: check the king in front so when it moves, the queen behind it falls.",
    "goalTr": "Filinle d7 şahı ve h3 vezirini aynı çaprazda şişe geçirip veziri kazan.",
    "goalEn": "Skewer the king on d7 and queen on h3 along the diagonal to win the queen.",
    "solutionUcis": [
      "c2f5",
      "d7d6",
      "f5h3"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "c2",
            "dest": "f5",
            "brush": "green"
          },
          {
            "orig": "f5",
            "dest": "d7",
            "brush": "red"
          },
          {
            "orig": "f5",
            "dest": "h3",
            "brush": "yellow"
          }
        ],
        "tipTr": "d7 şahı ve h3 veziri aynı açık çaprazda! Bf5+ ile ikisini birden şişe geçir!",
        "tipEn": "The king on d7 and queen on h3 share the same light diagonal — play Bf5+!"
      },
      {
        "shapes": [
          {
            "orig": "f5",
            "dest": "h3",
            "brush": "green"
          },
          {
            "orig": "h3",
            "brush": "red"
          }
        ],
        "tipTr": "Şah çekildi — şimdi Bxh3 ile siyah veziri bedava topla!",
        "tipEn": "The king stepped aside — capture the queen with Bxh3!"
      }
    ],
    "closingTr": "Kusursuz şiş! Açık tahtalarda şah ile vezirin aynı çaprazda veya hatta gelip gelmediğini hep tara.",
    "closingEn": "Textbook skewer! In open endgames, always scan for kings and queens sharing a line."
  },
  {
    "id": "motif_fork",
    "category": "tactical_motifs",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "6k1/3q1p1p/8/3N4/8/8/5PPP/6K1 w - - 0 1",
    "titleTr": "Kraliyet At Çatalı (Royal Fork)",
    "titleEn": "Royal Knight Fork",
    "conceptTr": "At L sıçramasıyla aynı anda şaha ve vezire saldırır; rakip şahı kaçarken vezirini kaybeder.",
    "conceptEn": "A knight leaps to attack both king and queen simultaneously — the queen is lost on the spot.",
    "goalTr": "Şah ve veziri aynı anda vuran at çatalıyla siyah veziri kazan.",
    "goalEn": "Deliver a royal knight fork hitting both king and queen to win Black’s queen.",
    "solutionUcis": [
      "d5f6",
      "g8f8",
      "f6d7"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d5",
            "dest": "f6",
            "brush": "green"
          },
          {
            "orig": "f6",
            "dest": "g8",
            "brush": "red"
          },
          {
            "orig": "f6",
            "dest": "d7",
            "brush": "red"
          }
        ],
        "tipTr": "g8 şahı ve d7 veziri f6 karesinden çatal menzilinde — Nf6+! ile ikisine birden saldır!",
        "tipEn": "Black’s king on g8 and queen on d7 are both in range of f6 — jump Nf6+!"
      },
      {
        "shapes": [
          {
            "orig": "f6",
            "dest": "d7",
            "brush": "green"
          },
          {
            "orig": "d7",
            "brush": "red"
          }
        ],
        "tipTr": "Nxd7 ile siyah veziri al: çatal hem şahı hem veziri tehdit etmişti.",
        "tipEn": "Take the queen with Nxd7: the fork hit both the king and the queen."
      }
    ],
    "closingTr": "Harika çatal! Rakip şah ile veziri aynı renkteki karelerdeyken at çatalı karelerini hemen ara.",
    "closingEn": "Textbook royal fork! Whenever enemy king and queen sit on same-colored squares, scan for knight forks."
  },
  {
    "id": "motif_discovered",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "4r3/3q1ppk/8/8/8/3B4/5PPP/3R2K1 w - - 0 1",
    "titleTr": "Açarak Saldırı (Discovered Attack)",
    "titleEn": "Discovered Attack",
    "conceptTr": "Öndeki taş şah çekerek kenara çekilir; arkasındaki kale korumasız siyah vezire doğrudan saldırır.",
    "conceptEn": "The front piece moves away with check, unmasking the rook behind it to win the enemy queen.",
    "goalTr": "Fille şah çekip d-hattını açarak siyah veziri kazan.",
    "goalEn": "Unmask your d1 rook with a bishop check to win the queen on d7.",
    "solutionUcis": [
      "d3g6",
      "h7g6",
      "d1d7"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d3",
            "dest": "g6",
            "brush": "green"
          },
          {
            "orig": "d1",
            "dest": "d7",
            "brush": "red"
          },
          {
            "orig": "g6",
            "dest": "h7",
            "brush": "yellow"
          }
        ],
        "tipTr": "d3 fili d1 kalesinin yolunu kapatıyor — Bg6+! ile şah çekerek d7 vezirini açığa çıkar!",
        "tipEn": "Your d3 bishop blocks the d1 rook — unmask it with Bg6+! so Black has no time to save the queen!"
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "d7",
            "brush": "green"
          },
          {
            "orig": "d7",
            "brush": "red"
          }
        ],
        "tipTr": "Siyah şahla uğraşmak zorunda kaldı — şimdi Rxd7 ile veziri topla!",
        "tipEn": "Black had to answer the check — now capture the queen with Rxd7!"
      }
    ],
    "closingTr": "Müthiş açarak saldırı! Rakip veziri kendi kalenle aynı hatta yakaladığında aradaki taşı şah çekerek çek.",
    "closingEn": "Textbook discovered attack! Moving the masking piece with check wins the unmasked target by force."
  },
  {
    "id": "motif_double_check",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "r3k3/ppp2ppp/4N3/8/8/8/PPP2PPP/4R1K1 w - - 0 1",
    "titleTr": "Çifte Şah (Double Check)",
    "titleEn": "Double Check",
    "conceptTr": "Çifte şahta iki taş aynı anda şah çeker: ne araya taş kapatılabilir ne de saldıran taşlar alınabilir; şah zorunlu oynar!",
    "conceptEn": "In a double check, neither attacker can be captured nor blocked — the king is forced to move!",
    "goalTr": "At ve kaleyle çifte şah çekerek a8 kalesini kazan.",
    "goalEn": "Unleash a double check with knight and rook to win the a8 rook.",
    "solutionUcis": [
      "e6c7",
      "e8d7",
      "c7a8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "e6",
            "dest": "c7",
            "brush": "green"
          },
          {
            "orig": "e1",
            "dest": "e8",
            "brush": "red"
          },
          {
            "orig": "c7",
            "dest": "e8",
            "brush": "red"
          },
          {
            "orig": "c7",
            "dest": "a8",
            "brush": "yellow"
          }
        ],
        "tipTr": "Nxc7++! Hem at hem e1 kalesi aynı anda şah çekiyor — Siyah atı alamaz, şah kaçmak zorunda!",
        "tipEn": "Nxc7++! Both your knight and e1 rook give check — Black cannot capture the knight and must move the king!"
      },
      {
        "shapes": [
          {
            "orig": "c7",
            "dest": "a8",
            "brush": "green"
          },
          {
            "orig": "a8",
            "brush": "red"
          }
        ],
        "tipTr": "Şah kaçtı. Nxa8 ile kaleyi al, çünkü çifte şah sonrası kale savunmasız kaldı.",
        "tipEn": "The king fled. Take the rook with Nxa8, because the double check left it undefended."
      }
    ],
    "closingTr": "Çifte şah satrancın en güçlü taktik silahıdır: rakibe sadece şah hamlesi hakkı tanır.",
    "closingEn": "Double check is chess’s mightiest tactical weapon — only a king move can answer it."
  },
  {
    "id": "motif_overloaded",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "3r2k1/3q1ppp/8/4b3/8/8/5PPP/3QR1K1 w - - 0 1",
    "titleTr": "Aşırı Yüklenmiş Savunmacı",
    "titleEn": "Overloaded Defender",
    "conceptTr": "Tek bir taş iki farklı görevi birden üstleniyorsa aşırı yüklenmiştir; bir görevi zorlayınca diğeri çöker.",
    "conceptEn": "When one piece guards two vital targets at once, it is overloaded — attacking one drops the other.",
    "goalTr": "Hem d8 kalesini hem e5 filini koruyan aşırı yüklenmiş siyah vezirden yararlanıp taş kazan.",
    "goalEn": "Exploit Black’s overloaded queen guarding both d8 and the e5 bishop to win a full piece.",
    "solutionUcis": [
      "d1d7",
      "d8d7",
      "e1e5"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d7",
            "dest": "e5",
            "brush": "blue"
          },
          {
            "orig": "d1",
            "dest": "d7",
            "brush": "green"
          },
          {
            "orig": "e1",
            "dest": "e5",
            "brush": "yellow"
          },
          {
            "orig": "e5",
            "brush": "red"
          }
        ],
        "tipTr": "d7 veziri e5 filinin tek savunmacısı! Qxd7 değişimiyle savunmacıyı ortadan kaldır!",
        "tipEn": "Black’s d7 queen is the sole defender of the e5 bishop — trade Qxd7 to remove the defender!"
      },
      {
        "shapes": [
          {
            "orig": "e1",
            "dest": "e5",
            "brush": "green"
          },
          {
            "orig": "e5",
            "brush": "red"
          }
        ],
        "tipTr": "Savunmasız kalan e5 filini Rxe5 ile al: fil artık hiçbir taş tarafından korunmuyor.",
        "tipEn": "Take the bishop on e5 with Rxe5: no piece defends it any more."
      }
    ],
    "closingTr": "Temiz taktik! Rakibin aynı anda iki şeyi koruyan taşlarını tespit ettiğinde ilk iş onu oyundan düşürmektir.",
    "closingEn": "Clean tactic! Always spot enemy pieces juggling two defensive duties at once."
  },
  {
    "id": "motif_zwischenzug",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "2r3k1/pp3ppp/8/3q4/3Q4/8/PP3PPP/2R3K1 w - - 0 1",
    "titleTr": "Ara Hamle (Zwischenzug)",
    "titleEn": "Zwischenzug (In-Between Move)",
    "conceptTr": "Beklenen değişimi hemen yapmak yerine araya zorunlu bir şah hamlesi sıkıştırarak taktik üstünlük kazan.",
    "conceptEn": "Before making the expected capture, insert a forcing check that completely flips the outcome.",
    "goalTr": "Vezirleri hemen değişmek yerine ara şah hamlesiyle oyunu kazan!",
    "goalEn": "Don’t trade queens blindly — insert a deadly in-between check first!",
    "solutionUcis": [
      "c1c8",
      "d5d8",
      "c8d8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d4",
            "dest": "d5",
            "brush": "red"
          },
          {
            "orig": "c1",
            "dest": "c8",
            "brush": "green"
          },
          {
            "orig": "c8",
            "dest": "g8",
            "brush": "blue"
          }
        ],
        "tipTr": "Dikkat! Hemen Qxd5 oynarsan ...Rxc1+ ile mat olursun! Önce Rxc8+! ara hamlesini sıkıştır!",
        "tipEn": "Careful! Qxd5 allows ...Rxc1+! Insert the in-between check Rxc8+! first!"
      },
      {
        "shapes": [
          {
            "orig": "c8",
            "dest": "d8",
            "brush": "green"
          },
          {
            "orig": "d8",
            "dest": "g8",
            "brush": "red"
          }
        ],
        "tipTr": "Siyah veziri d8’e kapatmak zorunda kaldı — Rxd8# ile mat et!",
        "tipEn": "Black had to block with the queen — capture Rxd8# for checkmate!"
      }
    ],
    "closingTr": "Mükemmel ara hamle (Zwischenzug)! Otomatik geri alışlardan önce her zaman şah ve mat tehditlerini kontrol et.",
    "closingEn": "Brilliant Zwischenzug! Before playing an automatic recapture, always check for forcing checks first."
  },
  {
    "id": "motif_xray",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "r2r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1",
    "titleTr": "Röntgen Saldırısı (X-Ray)",
    "titleEn": "X-Ray Attack",
    "conceptTr": "Bir kale ya da vezir, aradaki rakip taşın içinden geçerek (röntgen) arkadaki kritik kareyi korur.",
    "conceptEn": "Your heavy piece exerts x-ray control right through an enemy piece to guard the key square behind it.",
    "goalTr": "d1 kalenin d8 üzerindeki röntgen gücünü kullanarak mat et.",
    "goalEn": "Use your d1 rook’s x-ray power through the d8 rook to deliver back-rank checkmate.",
    "solutionUcis": [
      "d2d8",
      "a8d8",
      "d1d8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d2",
            "dest": "d8",
            "brush": "green"
          },
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "blue"
          },
          {
            "orig": "d8",
            "dest": "g8",
            "brush": "red"
          }
        ],
        "tipTr": "d8 kalesi korunuyor gibi görünse de d1 kalen arkadan röntgen desteği veriyor — Qxd8+! fedasını yap!",
        "tipEn": "Black’s d8 rook looks defended, but your d1 rook x-rays right through it — play Qxd8+!"
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "d8",
            "brush": "green"
          },
          {
            "orig": "d8",
            "dest": "g8",
            "brush": "red"
          }
        ],
        "tipTr": "Rxd8# ile son yatay matını tamamla: kale geri aldıktan sonra şahın kaçışı yoktur.",
        "tipEn": "Recapture with Rxd8# for back-rank mate: after the recapture the king has no flight square."
      }
    ],
    "closingTr": "Harika röntgen taktiği! Aynı hat üzerindeki uzun menzilli taşların arkasındaki kareleri de kontrol ettiğini unutma.",
    "closingEn": "Textbook x-ray tactic! Long-range pieces defend squares right through enemy pieces on the same line."
  },
  {
    "id": "motif_interference",
    "category": "tactical_motifs",
    "difficulty": 3,
    "playerColor": "w",
    "fen": "6k1/5ppp/1Nb5/Q2r4/8/8/5PPP/4R1K1 w - - 0 1",
    "titleTr": "Hat Kesme (Interference / Novotny)",
    "titleEn": "Interference (Novotny Theme)",
    "conceptTr": "Rakibin iki savunma hattının kesişim karesine taş feda ederek bir taşın diğerinin yolunu kesmesini sağla!",
    "conceptEn": "Sacrifice a piece on the intersection of two enemy defensive lines so whichever piece recaptures blocks the other!",
    "goalTr": "c6 fili ile d5 kalesinin kesişim karesi d7’ye at feda ederek matı zorla.",
    "goalEn": "Sacrifice the knight on d7 — the intersection of Black’s c6 bishop and d5 rook — to force mate.",
    "solutionUcis": [
      "b6d7",
      "d5d7",
      "e1e8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "b6",
            "dest": "d7",
            "brush": "green"
          },
          {
            "orig": "c6",
            "dest": "e8",
            "brush": "blue"
          },
          {
            "orig": "d5",
            "dest": "d8",
            "brush": "blue"
          },
          {
            "orig": "d7",
            "brush": "yellow"
          }
        ],
        "tipTr": "c6 fili e8’i, d5 kalesi d8’i tutuyor — kesişim karesi d7’ye Nd7!! feda et! Hangisi alırsa diğerinin hattını kesecek!",
        "tipEn": "The c6 bishop guards e8 and the d5 rook guards d8 — play Nd7!! on their intersection square!"
      },
      {
        "shapes": [
          {
            "orig": "e1",
            "dest": "e8",
            "brush": "green"
          },
          {
            "orig": "e8",
            "dest": "g8",
            "brush": "red"
          }
        ],
        "tipTr": "Siyah kale d7’ye gelip kendi c6 filinin yolunu kesti — şimdi Re8# ile mat et!",
        "tipEn": "Black’s rook blocked its own c6 bishop — deliver Re8#!"
      }
    ],
    "closingTr": "Şahane bir Novotny Hat Kesme fedası! İki savunma çizgisinin kesiştiği kareyi bulmak ustalık işaretidir.",
    "closingEn": "Masterful Novotny interference! Spotting the intersection of two defensive lines is pure chess art."
  },
  {
    "id": "motif_deflection",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "4r1k1/3q1ppp/2n5/8/8/2Q5/5PPP/4R1K1 w - - 0 1",
    "titleTr": "Saptırma (Deflection)",
    "titleEn": "Deflection",
    "conceptTr": "Kritik bir kareyi veya taşı koruyan savunmacıyı yemle görev yerinden uzaklaştırıp mat ya da taş kazan.",
    "conceptEn": "Lure a key defender away from its vital post with a tempting capture to unleash a decisive blow.",
    "goalTr": "e8 kalesini koruyan siyah veziri saptırarak matı gerçekleştir.",
    "goalEn": "Deflect Black’s queen away from defending the e8 rook to force checkmate.",
    "solutionUcis": [
      "c3c6",
      "d7c6",
      "e1e8"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d7",
            "dest": "e8",
            "brush": "blue"
          },
          {
            "orig": "c3",
            "dest": "c6",
            "brush": "green"
          },
          {
            "orig": "e1",
            "dest": "e8",
            "brush": "yellow"
          }
        ],
        "tipTr": "d7 veziri e8 kalesinin tek bekçisi! Qxc6! oynayarak hem atı al hem veziri e8’den saptır!",
        "tipEn": "Black’s d7 queen is the sole guard of e8 — play Qxc6! to win the knight or lure the queen away!"
      },
      {
        "shapes": [
          {
            "orig": "e1",
            "dest": "e8",
            "brush": "green"
          },
          {
            "orig": "e8",
            "dest": "g8",
            "brush": "red"
          }
        ],
        "tipTr": "Siyah vezir c6’ya saptı ve e8 savunmasız kaldı — Rxe8# ile mat et!",
        "tipEn": "The queen took the bait — deliver Rxe8# for instant checkmate!"
      }
    ],
    "closingTr": "Klasik saptırma! Rakip taşların son yatayı koruduğunu gördüğünde onları görevi bırakmaya zorlayan fedaları ara.",
    "closingEn": "Textbook deflection! Whenever a piece guards the back rank, look for a lure that drags it away."
  },
  {
    "id": "motif_greek_gift",
    "category": "tactical_motifs",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "r1bq1rk1/pppnnppp/4p3/3pP3/3P4/2PB1N2/PP3PPP/R1BQ1RK1 w - - 0 1",
    "titleTr": "Yunan Hediyesi Fedası (Bxh7+!)",
    "titleEn": "Greek Gift Sacrifice (Bxh7+!)",
    "conceptTr": "Siyahın f6’da savunma atı yokken e5 piyonu, d3 fili, f3 atı ve d1 veziri h7’de klasik feda fırtınası başlatır.",
    "conceptEn": "Without a defender on f6, White’s e5 pawn, d3 bishop, f3 knight, and d1 queen unleash the classic Bxh7+! storm.",
    "goalTr": "Bxh7+! fedasını başlat, Ng5+ ve Qh5 ile durdurulamaz şah kanadı saldırısını kur.",
    "goalEn": "Launch Bxh7+!, follow with Ng5+ and Qh5 to build a crushing kingside mating attack.",
    "solutionUcis": [
      "d3h7",
      "g8h7",
      "f3g5",
      "h7g8",
      "d1h5"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d3",
            "dest": "h7",
            "brush": "green"
          },
          {
            "orig": "f3",
            "dest": "g5",
            "brush": "yellow"
          },
          {
            "orig": "d1",
            "dest": "h5",
            "brush": "blue"
          },
          {
            "orig": "e5",
            "dest": "f6",
            "brush": "blue"
          }
        ],
        "tipTr": "e5 piyonu f6 savunmasını engelliyor — klasik Yunan Hediyesi: Bxh7+! ile şahın kalkanını parçala!",
        "tipEn": "Your e5 pawn blocks ...Nf6 — smash the kingside shelter with the classic Greek Gift Bxh7+!"
      },
      {
        "shapes": [
          {
            "orig": "f3",
            "dest": "g5",
            "brush": "green"
          },
          {
            "orig": "g5",
            "dest": "h7",
            "brush": "red"
          },
          {
            "orig": "d1",
            "dest": "h5",
            "brush": "yellow"
          }
        ],
        "tipTr": "Şimdi Ng5+ ile şahı geri it ve vezirin h5’e çıkış yolunu aç!",
        "tipEn": "Jump Ng5+ to drive the king back and clear the d1–h5 diagonal for your queen!"
      },
      {
        "shapes": [
          {
            "orig": "d1",
            "dest": "h5",
            "brush": "green"
          },
          {
            "orig": "h5",
            "dest": "h7",
            "brush": "red"
          }
        ],
        "tipTr": "Qh5! ile h7’de mat tehdidi kur: vezir ve fil aynı köşeye bakar.",
        "tipEn": "Play Qh5! and threaten mate on h7: queen and bishop aim at the same corner."
      }
    ],
    "closingTr": "Efsanevi Yunan Hediyesi! e5 piyonu + d3 fili + f3 atı + d1 veziri hazır ve f6 boşsa Bxh7+! her zaman masadadır.",
    "closingEn": "Iconic Greek Gift! With e5, Bd3, Nf3, Qd1 ready and f6 empty, always calculate Bxh7+!"
  },
  {
    "id": "motif_underpromotion",
    "category": "tactical_motifs",
    "difficulty": 3,
    "playerColor": "w",
    "fen": "8/4P1k1/3q4/8/8/8/5PPP/6K1 w - - 0 1",
    "titleTr": "At Terfisi Çatalı (Underpromotion)",
    "titleEn": "Underpromotion Knight Fork",
    "conceptTr": "Vezir terfisi yerine at terfisi seçmek şah çekerek rakip vezire anında çatal kurabilir!",
    "conceptEn": "Promoting to a knight instead of a queen delivers check and forks the enemy queen at once!",
    "goalTr": "e7 piyonunu at olarak terfi ettir (e8=N+!) ve g7 şahı ile d6 vezirine çatal at.",
    "goalEn": "Underpromote to a knight (e8=N+!) to fork the king on g7 and the queen on d6.",
    "solutionUcis": [
      "e7e8n",
      "g7f7",
      "e8d6"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "e7",
            "dest": "e8",
            "brush": "green"
          },
          {
            "orig": "e8",
            "dest": "g7",
            "brush": "red"
          },
          {
            "orig": "e8",
            "dest": "d6",
            "brush": "red"
          }
        ],
        "tipTr": "Dikkat! e8=Q oynarsan ...Qd1# yersin — ama e8=N+! hem şah çeker hem d6 vezirini çatallar!",
        "tipEn": "Careful! Promoting to a queen allows ...Qd1# — play e8=N+! to fork king and queen!"
      },
      {
        "shapes": [
          {
            "orig": "e8",
            "dest": "d6",
            "brush": "green"
          },
          {
            "orig": "d6",
            "brush": "red"
          }
        ],
        "tipTr": "Şah kaçtı. Nxd6 ile veziri al: terfi atı hem şahı hem veziri vurmuştu.",
        "tipEn": "The king fled. Take the queen with Nxd6: the promoted knight hit both king and queen."
      }
    ],
    "closingTr": "Müthiş at terfisi! Terfi karesinde vezir çıkmadan önce atla şah çatalı olup olmadığını mutlaka kontrol et.",
    "closingEn": "Brilliant underpromotion! Always check if promoting to a knight gives a decisive fork with check."
  },
  {
    "id": "open_claim_center",
    "category": "opening_principles",
    "difficulty": 1,
    "playerColor": "b",
    "fen": "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2",
    "titleTr": "Açılış İlkesi: Merkezi Koru ve Geliş",
    "titleEn": "Opening Principle: Defend & Develop",
    "conceptTr": "Açılışta saldırıya uğrayan merkez piyonunu piyon sürmek yerine taş geliştirerek korumak en verimli yoldur.",
    "conceptEn": "When your center pawn is attacked, defend it by developing a piece rather than weakening your pawns.",
    "goalTr": "e5 piyonunu taş geliştirerek koru (...f6 gibi şahı zayıflatan hamlelerden kaçın!).",
    "goalEn": "Defend e5 while developing a piece (avoid weakening moves like ...f6!).",
    "solutionUcis": [
      "b8c6"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "f3",
            "dest": "e5",
            "brush": "red"
          },
          {
            "orig": "b8",
            "dest": "c6",
            "brush": "green"
          },
          {
            "orig": "c6",
            "dest": "e5",
            "brush": "blue"
          },
          {
            "orig": "c6",
            "dest": "d4",
            "brush": "yellow"
          }
        ],
        "tipTr": "f3 atı e5’e saldırıyor — ...Nc6 ile hem atını merkeze geliştir hem e5 piyonunu sağlamca koru!",
        "tipEn": "White’s f3 knight hits e5 — play ...Nc6 to develop actively while defending e5!"
      }
    ],
    "closingTr": "Harika! ...f6 şah çaprazını zayıflatır, ...Bd6 ise d7 piyonunu tıkar; ...Nc6 hem savunur hem geliştirir.",
    "closingEn": "Well done! ...Nc6 defends e5 naturally without blocking pawns or weakening the king."
  },
  {
    "id": "open_develop_knights",
    "category": "opening_principles",
    "difficulty": 1,
    "playerColor": "b",
    "fen": "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3",
    "titleTr": "Açılış İlkesi: Hızlı Gelişim & Rok Hazırlığı",
    "titleEn": "Opening Principle: Rapid Development & Castling",
    "conceptTr": "İtalyan Açılışı’nda şah kanadı taşlarını hızla çıkararak hem merkeze baskı kur hem kısa roka hazırlan.",
    "conceptEn": "Develop your kingside pieces quickly to contest the center and prepare early castling.",
    "goalTr": "f8 filini aktif c5 çaprazına çıkararak hem f2’ye bak hem rok yolunu aç.",
    "goalEn": "Develop the f8 bishop to c5 to eye f2 and clear the way for castling.",
    "solutionUcis": [
      "f8c5"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "f8",
            "dest": "c5",
            "brush": "green"
          },
          {
            "orig": "c5",
            "dest": "f2",
            "brush": "blue"
          },
          {
            "orig": "e8",
            "dest": "g8",
            "brush": "yellow"
          }
        ],
        "tipTr": "Giuoco Piano! ...Bc5 ile fili aktif çapraza çıkar, f2’yi hedef al ve kısa roka hazırlan!",
        "tipEn": "Play ...Bc5 to place the bishop actively targeting f2 while clearing the kingside for castling!"
      }
    ],
    "closingTr": "Klasik gelişim! Kanat piyonlarıyla vakit kaybetmek yerine hafif taşları merkeze yöneltip erken rok at.",
    "closingEn": "Classical development! Prioritize minor pieces toward the center and fast castling."
  },
  {
    "id": "open_punish_uncastled",
    "category": "opening_principles",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "r1bqk2r/ppp2ppp/2n2n2/3pp3/1bB1P3/2N2N2/PPPP1PPP/R1BQ1RK1 w kq - 0 6",
    "titleTr": "Açılış İlkesi: Merkezde Kalan Şaha Karşı Merkezi Aç",
    "titleEn": "Opening Principle: Open the Center vs an Uncastled King",
    "conceptTr": "Sen rok attın, rakip şah hâlâ e8’de! Böyle konumlarda piyon değişimleriyle merkezi açmak büyük üstünlük getirir.",
    "conceptEn": "Your king is castled while the enemy king sits on e8 — open the center immediately!",
    "goalTr": "Merkezi açarak gelişim ve şah güvenliği üstünlüğünü somut baskıya çevir.",
    "goalEn": "Capture in the center to blast open lines toward Black’s uncastled king.",
    "solutionUcis": [
      "e4d5",
      "f6d5",
      "c3d5"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "e4",
            "dest": "d5",
            "brush": "green"
          },
          {
            "orig": "c4",
            "dest": "d5",
            "brush": "blue"
          },
          {
            "orig": "e8",
            "brush": "red"
          }
        ],
        "tipTr": "Siyah şah hâlâ merkezde! exd5 ile merkezi aç ve e-hattını kalene hazırla!",
        "tipEn": "Black’s king is still stuck on e8 — capture exd5 to rip open central lines!"
      },
      {
        "shapes": [
          {
            "orig": "c3",
            "dest": "d5",
            "brush": "green"
          },
          {
            "orig": "d5",
            "dest": "b4",
            "brush": "yellow"
          }
        ],
        "tipTr": "Şimdi Nxd5 ile b4 filine ve merkez karelerine doğrudan saldır!",
        "tipEn": "Capture Nxd5 with tempo against Black’s loose b4 bishop!"
      }
    ],
    "closingTr": "Harika! Rok avantajın varken merkezi açmak, rakip şahı savunmasız hatlarda yakalamanın altın kuralıdır.",
    "closingEn": "Golden rule: when castled against an uncastled king, open central files immediately!"
  },
  {
    "id": "open_tempo_attack",
    "category": "opening_principles",
    "difficulty": 1,
    "playerColor": "w",
    "fen": "rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3",
    "titleTr": "Açılış İlkesi: Erken Çıkan Veziri Tempoyla Cezalandır",
    "titleEn": "Opening Principle: Gain Tempo Against an Early Queen",
    "conceptTr": "Rakip vezirini açılışta erken çıkarırsa ona hafif taş geliştirerek saldırıp bedava gelişim temposu kazan!",
    "conceptEn": "When the opponent brings the queen out early, attack it while developing your minor pieces for free tempo.",
    "goalTr": "d5’teki siyah vezire tempoyla saldırarak atını geliştir ve ardından merkezi kapla.",
    "goalEn": "Develop your knight with tempo against the queen, then seize the center.",
    "solutionUcis": [
      "b1c3",
      "d5a5",
      "d2d4"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "b1",
            "dest": "c3",
            "brush": "green"
          },
          {
            "orig": "c3",
            "dest": "d5",
            "brush": "red"
          }
        ],
        "tipTr": "Nc3! Atını doğal karesine geliştirirken siyah veziri kaçmaya zorluyorsun — bedava tempo!",
        "tipEn": "Nc3! Develop your knight to its natural square while forcing the queen to move again!"
      },
      {
        "shapes": [
          {
            "orig": "d2",
            "dest": "d4",
            "brush": "green"
          },
          {
            "orig": "d4",
            "dest": "e5",
            "brush": "blue"
          },
          {
            "orig": "c1",
            "dest": "f4",
            "brush": "yellow"
          }
        ],
        "tipTr": "Şimdi d4 ile merkezi tam ele geçir ve c1 filinin yolunu aç!",
        "tipEn": "Now claim the full center with d4 and free your c1 bishop!"
      }
    ],
    "closingTr": "Ders kitabı gibi! Erken vezir çıkışlarına karşı piyon sürmek yerine taş geliştirerek tempo kazan.",
    "closingEn": "Textbook opening play! Punish early queen outings by developing pieces with tempo."
  },
  {
    "id": "open_connect_rooks",
    "category": "opening_principles",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "r2q1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 7",
    "titleTr": "Açılış İlkesi: Taşları Tamamla ve Kaleleri Bağla",
    "titleEn": "Opening Principle: Complete Development & Connect Rooks",
    "conceptTr": "Açılışın son adımı, kalan hafif taşı aktif bir kareye çıkarıp kaleleri birinci yatayda birbirine bağlamaktır.",
    "conceptEn": "Finish the opening by activating your last minor piece so your rooks connect along the first rank.",
    "goalTr": "c1 filini f6 atını açmaza alan aktif kareye geliştirerek gelişimi tamamla.",
    "goalEn": "Develop your last minor piece to pin the f6 knight and connect your rooks.",
    "solutionUcis": [
      "c1g5"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "c1",
            "dest": "g5",
            "brush": "green"
          },
          {
            "orig": "g5",
            "dest": "f6",
            "brush": "red"
          },
          {
            "orig": "f6",
            "dest": "d8",
            "brush": "yellow"
          },
          {
            "orig": "c3",
            "dest": "d5",
            "brush": "blue"
          }
        ],
        "tipTr": "Bg5! f6 atını d8 vezirine açmaza alır ve Nd5 zıplamasına zemin hazırlar; ayrıca a1 kalesi serbest kalır!",
        "tipEn": "Bg5! Pins the f6 knight to the queen, prepares Nd5, and connects your rooks!"
      }
    ],
    "closingTr": "Harika! Tüm hafif taşlar çıktı, şah güvende ve kaleler bağlı — artık orta oyun planına hazırsın.",
    "closingEn": "Development complete! Every minor piece is active and your rooks are ready to seize open files."
  },
  {
    "id": "open_punish_greed",
    "category": "opening_principles",
    "difficulty": 2,
    "playerColor": "w",
    "fen": "r1bqkbnr/ppp2ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4",
    "titleTr": "Açılış İlkesi: Zayıf f7 Karesi & Merkez Baskısı",
    "titleEn": "Opening Principle: Targeting Weak f7 & Seizing Initiative",
    "conceptTr": "Siyah d7 piyonunu ve gelişimi ihmal ettiğinde d4 merkez kırışı ve c4 fili büyük inisiyatif verir.",
    "conceptEn": "Strike the center with d4 while your c4 bishop eyes the sensitive f7 square.",
    "goalTr": "Doğrudan d4 ile merkezi kırarak gelişim üstünlüğünü somut baskıya çevir.",
    "goalEn": "Strike the center immediately with d4 to open diagonals for all your pieces.",
    "solutionUcis": [
      "d2d4",
      "e5d4",
      "f3d4"
    ],
    "stepAnnotations": [
      {
        "shapes": [
          {
            "orig": "d2",
            "dest": "d4",
            "brush": "green"
          },
          {
            "orig": "d4",
            "dest": "e5",
            "brush": "red"
          },
          {
            "orig": "c4",
            "dest": "f7",
            "brush": "blue"
          }
        ],
        "tipTr": "d4! Merkezi hemen aç, c1 filini serbest bırak ve e5 karesini sorgula!",
        "tipEn": "Strike with d4! Open central lines immediately and free your c1 bishop!"
      },
      {
        "shapes": [
          {
            "orig": "f3",
            "dest": "d4",
            "brush": "green"
          },
          {
            "orig": "d4",
            "dest": "c6",
            "brush": "yellow"
          }
        ],
        "tipTr": "Nxd4 ile merkezde güçlü bir at yerleştir ve hızlı rok için hazır ol!",
        "tipEn": "Recapture Nxd4 to centralize your knight and prepare rapid castling!"
      }
    ],
    "closingTr": "Temiz açılış tekniği! Hızlı gelişim, merkez kontrolü ve açık hatlar her zaman piyon avından değerlidir.",
    "closingEn": "Crisp opening play! Rapid development and open central lines beat slow wing moves every time."
  }
];
