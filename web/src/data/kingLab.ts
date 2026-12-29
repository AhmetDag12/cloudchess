import type { StudyCard } from './studyCard.ts';

// White decisions, with annotated candidate lines. See docs/tr/acik-oyunlar.md.
export const kingLab: StudyCard[] = [
  {
    group: 'course_italian',
    id: 'italian_tempi',
    title: ['Giuoco Piano · d4 ne zaman hazır?', 'Giuoco Piano · When is d4 ready?'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5',
    question: [
      'e5’teki piyon d4’e bakıyor. Merkeze iki piyon koymak istiyorsan geri alışı hangi piyonla yaparsın?',
      'The e5 pawn covers d4. If you want two pawns in the centre, which pawn should recapture?',
    ],
    principle: [
      'c3, d4’ü destekler ama b1 atının doğal karesini kapatır. Merkez hemen açılmazsa at için d2’yi boş bırak.',
      'Playing c3 supports d4 but occupies the natural square of the b1 knight. If the centre stays closed, leave d2 open for that knight.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['İki piyon yan yana', 'Pawns side by side'],
        moves: 'c3 Nf6 d4 exd4 cxd4',
        notes: [
          [
            'c piyonun artık d4’ü korur. Bedeli var, bu hamle e4’ü savunmuyor.',
            'Your c-pawn now guards d4. There is a price to pay as it does nothing for e4.',
          ],
          [
            'Siyah tam da bu yüzden e4’e saldırıyor. d piyonunu sürersen c5’teki fili de hedeflersin.',
            'Black targets e4 for exactly that reason. A d-pawn advance will hit the bishop on c5 too.',
          ],
          [
            'Hem fil hem e5 piyonu tehdit altında. Rakibin senin tehditlerine de yanıt vermesi gerekiyor.',
            'You attack both the bishop and the e5 pawn. Black has threats to answer too.',
          ],
          [
            'Siyah filini kurtarmak için piyonları değişiyor. Şimdi atla alırsan c3’ün amacı ne olurdu?',
            'Black trades pawns to save the bishop. If you take back with the knight, what was c3 for?',
          ],
          [
            'Fil bir daha saldırı altında. d4 ve e4 sana alan veriyor ama ...Bb4+ ile gelecek şahı hesaba kat.',
            'The bishop is attacked again. Your d4 and e4 pawns give you space, but budget for a check on b4.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Merkezi beklet', 'Postpone the break'],
        moves: 'd3 Nf6 O-O',
        notes: [
          [
            'e4’ü tutarken c1 filinin önünü aç. d4 için bir tempo daha harcamayı göze aldın.',
            'Guard e4 and free the c1 bishop. You accept that reaching d4 will cost another tempo.',
          ],
          [
            'At e4’e baktı ama d3 onu koruyor. Şimdi açılışın hangi işini bitirebilirsin?',
            'The knight eyes e4 but d3 holds it. Which opening task can you finish now?',
          ],
          [
            'Şahın artık b4’ten şah çekilecek çaprazda değil. c3 ve d4 hâlâ gündemde.',
            'Your king has left the diagonal of a future check from b4. The c3 and d4 plan is still available.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_interpose',
    title: ['Merkezde şah · Hangi taşı araya koymalı?', 'Check in the centre · What should block?'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+',
    question: [
      'Şahı kapatırken e4’ü de koruduğunu sanabilirsin. c3’e getireceğin at gerçekten hareket edebilecek mi?',
      'You might think you can block and protect e4 at once. Would a knight on c3 actually be free to move?',
    ],
    principle: [
      'Açmazdaki bir savunucuyu saymadan önce taşı zihninde oynat. Şahın açıkta kalıyorsa o taşla geri alamazsın.',
      'Mentally move a pinned defender before counting it. If doing so exposes your king, you cannot recapture with it.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fil değişimi', 'Exchange bishops'],
        moves: 'Bd2 Bxd2+ Nbxd2',
        notes: [
          [
            'b4 filine saldırarak şahı kes. b1 atın c3’e, değişim olursa d2’ye gelebilir.',
            'Block the check by attacking the bishop on b4. Your knight still has c3 and, after an exchange, d2.',
          ],
          [
            'Siyah fili değişti. Vezirle alabilirsin ama b1’deki taşın geleceğini de düşün.',
            'Black trades bishops. You can take with the queen, but consider the future of the piece on b1.',
          ],
          [
            'b1 atı gelişti, e4’ü koruyor. f3 atın d4’teki komşu piyonu bırakmadı.',
            'Your b1 knight develops and protects e4. The f3 knight still guards the neighbouring d4 pawn.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Piyon karşılığı gelişim', 'Development for a pawn'],
        moves: 'Nc3 Nxe4 O-O',
        notes: [
          [
            'At araya giriyor ama şahın e1’de kaldığı sürece c3’ten ayrılamaz.',
            'The knight blocks, but it cannot leave c3 while your king stays on e1 and the bishop pins it.',
          ],
          [
            'Siyah piyonunu aldı. Atla geri almak yasal bile değil, b4’ten şah açılır.',
            'Black takes your pawn. A knight recapture would be illegal because it would expose a check from b4.',
          ],
          [
            'Şah açmazını çözdün. Şimdi hem e4 atını hem de ...Bxc3 sonrasında d5 sürerek tempo kazanmayı hesapla.',
            'Castling breaks the pin. Look at the e4 knight and calculate how d5 might gain time after ...Bxc3.',
          ],
        ],
        marks: {
          '0': '!?',
          '1': '!',
        },
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_evans',
    title: ['Evans · Feda edilen piyon ne aldı?', 'Evans · What did the pawn buy?'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4',
    question: [
      'Siyahın fili b4’te. Normalde bir hazırlık hamlesi olan c3 şimdi neden zaman kazandırıyor?',
      'With the bishop on b4, why does the usual preparatory c3 now gain time?',
    ],
    principle: [
      'Gambitte kazancını hamlelerle ölç. Rakip aynı fili oynarken sen merkezi kurup şahını güvene alabiliyor musun?',
      'Measure compensation in moves. While Black keeps moving the same bishop, can you build a centre and secure your king?',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fil a5’e giderse', 'Bishop to a5'],
        moves: 'c3 Ba5 d4 exd4 O-O',
        notes: [
          [
            'd4’ü hazırlarken b4 filini bir kez daha oynamaya zorluyorsun.',
            'Prepare d4 while making the b4 bishop spend another move.',
          ],
          [
            'Fil c3 piyonunu şaha bağladı. Piyonun şu anda d4’te geri alamaz.',
            'The bishop pins your c3 pawn to the king. That pawn cannot currently recapture on d4.',
          ],
          [
            'e5’i hedef al, ama hemen geri almayı planlama. a5’ten gelen çaprazı takip et.',
            'Hit e5 without counting on an immediate recapture. Trace the diagonal from a5.',
          ],
          [
            'Siyah ikinci piyonu aldı. c3 kıpırdarsa şah açıkta kalır.',
            'Black takes a second pawn. Moving the pawn from c3 would expose your king.',
          ],
          [
            'Şahı çaprazdan çıkardın. Artık cxd4 yasal ve f1 kalesi de oyuna daha yakın.',
            'Take the king off the diagonal. Now cxd4 is legal and the f1 rook is closer to the action.',
          ],
        ],
        marks: {
          '0': '!',
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Fil c5’e dönerse', 'Bishop back to c5'],
        moves: 'c3 Bc5 d4 exd4 cxd4',
        notes: [
          [
            'b4 filine saldır. Kaçacağı kare, geri alışın zamanını belirleyecek.',
            'Attack the b4 bishop. Its retreat square will decide when you can take back.',
          ],
          [
            'Fil f2’yi hedefliyor ama c3 piyonun serbest.',
            'The bishop targets f2, but your c3 pawn is free.',
          ],
          [
            'c5 filine ve e5 piyonuna aynı anda saldırıyorsun.',
            'You attack the bishop on c5 and the pawn on e5 together.',
          ],
          [
            'Şimdi c3’ten alışın önünde bir açmaz yok.',
            'This time there is no pin preventing a capture from c3.',
          ],
          [
            'İki merkez piyonu kurdun. Siyah ...Bb4+ ile tempo isteyebilir, o zaman Bd2’yi düşün.',
            'You have both central pawns. Black may seek time with ...Bb4+, when Bd2 is worth considering.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_blackburne',
    title: ['Blackburne · e5’teki yem', 'Blackburne · The bait on e5'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Nd4',
    question: [
      'c6 atı e5’i korumayı bıraktı. Senin f3 atın da yerinden ayrılırsa g5’i kim tutacak?',
      'The c6 knight has left e5 undefended. Who guards g5 if your f3 knight also moves?',
    ],
    principle: [
      'Rakibin savunmasız taşına bakarken kendi taşının terk edeceği kareyi de sor. Burada vezirin g5’e girişi hem g2’yi hem e5’i tehdit eder.',
      'As you eye a loose target, ask what your own piece would stop defending. Here a queen on g5 threatens both g2 and e5.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce atı değiş', 'Trade knights first'],
        moves: 'Nxd4 exd4 O-O',
        notes: [
          [
            'Saldırgan atı kaldır. Böylece f3’e şah çekerek sıçrayacak bir at kalmaz.',
            'Remove the advanced knight. There will be no knight ready to jump to f3 with check.',
          ],
          [
            'e hattı açılmaya başladı. d4’teki piyonu hemen kazanman gerekmiyor.',
            'The e-file is opening. You need not win the pawn on d4 immediately.',
          ],
          [
            'Şahı güvene al. Ardından c3 ile d4 piyonuna saldırabilir veya Re1 ile e hattına geçebilirsin.',
            'Secure the king. You can then challenge d4 with c3 or bring a rook to the e-file with Re1.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Çatalın cazibesi', 'The tempting fork'],
        moves: 'Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#',
        notes: [
          [
            'e5’i aldın ama g5 boşta kaldı. Siyahın en tehditkâr vezir çıkışını bul.',
            'You collect e5 but give up control of g5. Find the most threatening queen move for Black.',
          ],
          [
            'Vezir hem e5 atını hem g2’yi hedef aldı. Atla çatal atmak iki tehdidi de çözer mi?',
            'The queen attacks the knight on e5 and the g2 pawn. Would a knight fork deal with both threats?',
          ],
          [
            'Vezirle kaleyi çatala aldın ama şah çekmedin. Dolayısıyla rakip tehdidini sürdürebilir.',
            'You fork queen and rook without giving check. Black can pursue the attack.',
          ],
          [
            'h1 kalen saldırıda. f7 atını koruyan filin şahını korumuyor.',
            'The h1 rook is under attack. Your bishop guards the knight on f7 but leaves your king vulnerable.',
          ],
          [
            'Kaleyi kurtarıyorsun ama şahına kaçış karesi bırakmadın.',
            'You save the rook but deprive your king of an escape square.',
          ],
          [
            'e hattı ilk alışın yüzünden açılmıştı. Şimdi araya girecek taşı bul.',
            'Your first capture cleared the e-file. Find a piece to block this check.',
          ],
          [
            'Fil e2’yi de kapattı. d4 atının hangi şahı kaldı?',
            'The bishop also occupies e2. Which check does the knight on d4 have?',
          ],
          [
            'Kendi taşların şahını sardı. At şahında araya giremezsin ve fil e hattında açmazda.',
            'Your own pieces surround the king. You cannot block a knight check, and the bishop is pinned on the e-file.',
          ],
        ],
        marks: {
          '0': '?!',
          '1': '!',
          '2': '??',
          '4': '?',
          '5': '!',
        },
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_rousseau',
    title: ['Rousseau · Rakip f piyonunu sürerse', 'Rousseau · A thrust on the f-file'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 f5',
    question: [
      'Siyah e4’ü almaya hazır. f3 atın saldırıya uğramadan önce e5 karesini nasıl tartışmalı hâle getirirsin?',
      'Black is ready to take on e4. How can you contest e5 before your f3 knight comes under fire?',
    ],
    principle: [
      'Kanat piyonunu alıp e4’ü boşaltırsan ...e4 atını kovabilir. Önce d4 sürünce e5’i kendi atın için hazırlarsın.',
      'Capturing on the wing vacates e4 and allows ...e4 to chase your knight. Starting with d4 prepares e5 for your own knight.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Siyah e piyonuyla alır', 'Black takes with the e-pawn'],
        moves: 'd4 exd4 e5',
        notes: [
          [
            'd4 piyonu e5’e saldırır. Merkez açıldığında Siyahın f piyonu artık şahını örtemez.',
            'The d4 pawn attacks e5. If the centre opens, the black f-pawn is no longer shielding the king.',
          ],
          [
            'Siyah e5’i boşalttı. f5 piyonunu geri kazanmak için acele etme.',
            'Black has cleared e5. There is no need to rush to capture on f5.',
          ],
          [
            'f6 karesini g8 atının elinden al. Dikkat et, d4’teki siyah piyon c3’ü tuttuğu için b1 atını henüz oraya çıkaramazsın.',
            'Deny f6 to the g8 knight. Notice that the black pawn on d4 controls c3, so your b1 knight cannot develop there safely yet.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Siyah f piyonuyla alır', 'Black takes with the f-pawn'],
        moves: 'd4 fxe4 Nxe5',
        notes: [
          [
            'd4’e ikinci kez bak. Kendi vezirin bu piyonu destekliyor.',
            'Look at d4 again. Your queen supports this pawn.',
          ],
          [
            'f3 atına saldırı geldi ama e5’te hâlâ bir hedef var.',
            'Your f3 knight is attacked, but there is still a target on e5.',
          ],
          [
            'At kaçarak piyonu aldı. ...Nxe5 gelirse d4 piyonun e5’te geri alır.',
            'The knight escapes with a pawn. If ...Nxe5 follows, your d4 pawn can recapture on e5.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_traxler',
    title: ['Traxler · Kimin şahı daha açık?', 'Traxler · Which king is more exposed?'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5',
    question: [
      'f7’yi iki taşla alabilirsin. Hangi alış rakibin ...Bxf2+ ile araya girmesini bu hamle için önler?',
      'Two pieces can take on f7. Which capture prevents Black from inserting ...Bxf2+ on this turn?',
    ],
    principle: [
      'Çataldan önce rakibin şah çekişlerini incele. Fil ile almak şah çeker, at ile almak rakibe f2’de bir karşı saldırı fırsatı verir.',
      'Check your opponent’s forcing moves before playing a fork. The bishop capture gives check, the knight capture lets Black strike back on f2.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce şah', 'Check first'],
        moves: 'Bxf7+ Ke7 Bc4',
        notes: [
          [
            'Şahın fili almasına g5 atın engel oluyor. Şimdi Siyah kendi şahıyla ilgilenmek zorunda.',
            'The g5 knight prevents the king from taking your bishop. Black must attend to the check now.',
          ],
          [
            'Şah rok hakkını kaybetti. f7’deki filini koruyan atı ...h6 ile kovmayı düşünebilir.',
            'The king loses castling rights. Black can consider ...h6 to chase the knight guarding your bishop.',
          ],
          [
            'Fazla piyonla geri dön. f2 hâlâ c5 filinin hedefi, rok hazırlığını unutma.',
            'Return with the extra pawn. The c5 bishop still targets f2, so remember to castle.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Atla çatal', 'Knight fork'],
        moves: 'Nxf7 Bxf2+ Kf1',
        notes: [
          [
            'Vezir ve kale hedefte, ama Siyah şah altında değil. Şimdi f2’ye bak.',
            'Queen and rook are attacked, but Black is not in check. Look at f2 now.',
          ],
          [
            'Filini ortaya koyarak şahını rok hakkından vazgeçmeye zorluyor. Şahla alırsan ...Nxe4+ gelir.',
            'Offering the bishop forces you to give up castling rights. Taking with the king allows ...Nxe4+.',
          ],
          [
            'Şahını e4’e gelebilecek atın menzilinden uzak tut. h8 kalesini alırsan atının nasıl döneceğini de hesapla.',
            'Stay out of reach of a knight on e4. If you take the h8 rook, also calculate how the knight might return.',
          ],
        ],
        marks: {
          '0': '!?',
          '1': '!',
        },
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_polerio',
    title: ['Polerio · Fazla piyonun bedeli', 'Polerio · The cost of the pawn'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6',
    question: [
      'c6 piyonu filini sıkıştırıyor. Bir sonraki ...h6 hamlesini de düşünerek fili nereye çekersin?',
      'The pawn on c6 attacks your bishop. Where can you retreat with ...h6 in mind?',
    ],
    principle: [
      'Bir piyon öndesin ama rakip seni aynı taşları tekrar oynamaya zorluyor. Filin d piyonunun yolunu kapatırsa onu nasıl çıkaracağını önceden düşün.',
      'You are a pawn up, but Black keeps making you move the same pieces. If your bishop blocks the d-pawn, work out how to free it.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezin önünü aç', 'Keep the d-pawn free'],
        moves: 'Be2 h6 Nh3',
        notes: [
          [
            'Fil güvende ve d piyonu serbest. Gözünü g5 atından ayırma.',
            'Your bishop is safe and the d-pawn is free. Keep an eye on the g5 knight.',
          ],
          [
            'Siyahın e5 piyonu f3’e dönen atı ...e4 ile kovalayabilir. Başka bir kare seçebilir misin?',
            'The e5 pawn can chase a knight returning to f3 with ...e4. Can you choose a different square?',
          ],
          [
            'Kenarda kalmanın bedeli var ama burada ...e4 ata saldırmaz. f4’e ve g5’e dönüş fırsatlarını izle.',
            'There is a cost to being on the rim, but ...e4 will not attack the knight here. Watch for chances to return via f4 or g5.',
          ],
        ],
        marks: {
          '2': '!?',
        },
      },
      {
        verdict: 'alternative',
        label: ['e4’ü denetle', 'Control e4'],
        moves: 'Bd3 Nd5 Nf3',
        notes: [
          [
            'Fil d piyonunun yolunu kesiyor ama e4’ü tutuyor. Şimdi f3’e dönüş daha çekici.',
            'The bishop blocks your d-pawn but controls e4. Returning to f3 is now more attractive.',
          ],
          [
            'Siyah atını merkeze getirerek ...Nf4 ile filine saldırmayı planlayabilir.',
            'Black centralises the knight and may attack your bishop with ...Nf4.',
          ],
          [
            'e5 piyonuna saldırıyorsun. d piyonunu sürmeden önce fili taşıman gerekecek.',
            'Attack the e5 pawn. You will need to move the bishop before pushing the d-pawn.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_accepted',
    title: ['Viyana Gambiti · Vezirin şah yolunu kes', 'Vienna Gambit · Close the checking route'],
    setup: 'e4 e5 Nc3 Nf6 f4 exf4',
    question: [
      'f2 boşaldı. e5 ile atı sürdükten sonra g5 ve h4 üzerinden gelebilecek tehdidi görebiliyor musun?',
      'Your f2 pawn has left home. After driving the knight away with e5, can you spot the threat via g5 to h4?',
    ],
    principle: [
      'f piyonunu sürdükten sonra e1–h4 çaprazını kontrol et. Nf3 hem rok hazırlığıdır hem de h4’teki şah çekişini önler.',
      'After pushing the f-pawn, check the e1–h4 diagonal. Nf3 prepares castling and guards against a queen check on h4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce at', 'Knight first'],
        moves: 'e5 Ng8 Nf3',
        notes: [
          [
            'f6 atını kov. d5’i c3 atın, h5’i d1 vezirin kontrol ediyor.',
            'Chase the f6 knight. Your c3 knight controls d5 and your queen on d1 covers h5.',
          ],
          [
            'At geri giderken d8 vezirinin h4’e giden yolunu da açtı.',
            'In retreating, the knight has also opened the route from d8 to h4 for the queen.',
          ],
          [
            'Artık ...Qh4+ gelirse Nxh4 var. Sonra d4 ile c1 filinin f4’e yolunu açabilirsin.',
            'Now ...Qh4+ would meet Nxh4. You can follow up with d4 to clear a path from c1 to f4.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Erken merkez', 'The premature pawn centre'],
        moves: 'e5 Ng8 d4 Qh4+ Kd2',
        notes: [
          [
            'Ata saldırırken f6’nın boşalacağını unutma.',
            'As you attack the knight, remember that f6 is about to be vacated.',
          ],
          [
            'd8’den çaprazı say. e7, f6, g5 ve h4 artık açık.',
            'Trace the diagonal from d8. The squares e7, f6, g5 and h4 are now clear.',
          ],
          [
            'Geniş bir merkez kurdun ama h4’te veziri karşılayacak bir taşın yok.',
            'You build a broad centre but have no piece ready to meet a queen on h4.',
          ],
          [
            'Şah çekildi. g3 ile kapatırsan ...fxg3 ile yeni hatlar açılır.',
            'Check. Blocking with g3 lets ...fxg3 open more lines.',
          ],
          [
            'Rok hakkını vererek kurtuldun. Piyon merkezin duruyor ama şahın da artık o merkezin hemen gerisinde.',
            'You escape at the cost of castling rights. Your pawn centre remains, but your king now stands right behind it.',
          ],
        ],
        marks: {
          '2': '?!',
          '3': '!',
        },
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_heyde',
    title: ['Viyana · e4 atının dayanağı', 'Vienna · The anchor on e4'],
    setup: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4',
    question: [
      'e4 atını hemen alırsan d5 piyonu geri alabilir. Kendi e5 piyonunu da koruyacak bir taş bul.',
      'If you take on e4 now, the d5 pawn can recapture. Find a piece that also supports your pawn on e5.',
    ],
    principle: [
      'At f3’teyken d4 ile e5’i zincirin ucuna dönüştürebilirsin. Siyah önce ...Bg4 oynarsa vezirin açmazdan çıkmasını düşün.',
      'With a knight on f3, d4 can make e5 the head of a pawn chain. If ...Bg4 comes first, consider moving the queen out of the pin.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fil e7’de', 'Bishop on e7'],
        moves: 'Nf3 Be7 d4',
        notes: [
          [
            'e5’e destek ver. Vezirin h4’ten şah çekmesine karşı da önlem aldın.',
            'Reinforce e5. You have also taken precautions against a queen check on h4.',
          ],
          [
            'Siyah rok hazırlıyor ama f3 atına dokunmuyor.',
            'Black prepares to castle without disturbing your f3 knight.',
          ],
          [
            'Piyon e5’i savunurken c1 filini açıyor. Siyahın bu desteğe ...c5 ile saldırmasını bekle.',
            'The pawn guards e5 and releases your c1 bishop. Expect Black to challenge that support with ...c5.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Fil g4’te', 'Bishop on g4'],
        moves: 'Nf3 Bg4 Qe2',
        notes: [
          [
            'At e5’i tutar. Hangi taşının önünde durduğuna da bak.',
            'The knight guards e5. Notice which piece sits behind it.',
          ],
          [
            'Vezirin d1’deyken atı oynatmak veziri açıkta bırakır. Açmazı kırarken e4’e baskı kurabilir misin?',
            'With the queen on d1, moving your knight would expose her. Can you break the pin and attack e4?',
          ],
          [
            'Vezir d1’den çıktı. Örneğin ...Nc6 gelirse Nxe4 dxe4 Qxe4 ile piyon kazanırsın.',
            'Your queen leaves d1. For instance, ...Nc6 would allow Nxe4 dxe4 Qxe4 to win a pawn.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_d5fork',
    title: ['Stanley · Siyah neden atını veriyor?', 'Stanley · Why offer a knight?'],
    setup: 'e4 e5 Nc3 Nf6 Bc4 Nxe4',
    question: [
      'Siyah e4’te piyon aldı. Hemen atını alırsan d7 piyonunun hangi iki taşına birden saldıracağını bul.',
      'Black has taken a pawn on e4. If you take the knight at once, which two pieces will the d7 pawn attack?',
    ],
    principle: [
      'At fedasından sonra ...d5 çatalı iki taşı birden yakalar. Buna izin verebilirsin, yeter ki fili çekerken e4’ü yeniden tut.',
      'A knight sacrifice followed by ...d5 forks two pieces. You can allow it if you also cover e4 when retreating the bishop.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Çatalı hesapla', 'Calculate the fork'],
        moves: 'Nxe4 d5 Bd3 dxe4 Bxe4',
        notes: [
          [
            'Geçici olarak bir at aldın. Taş sayımını rakibin cevabından sonraya bırak.',
            'You have won a knight for the moment. Wait for the reply before counting material.',
          ],
          [
            'c4 fili ve e4 atı aynı piyonun iki çaprazında. İkisini de kaçıracak vaktin yok.',
            'Your c4 bishop and e4 knight sit on the two diagonals of one pawn. There is no time to save both.',
          ],
          [
            'Fil, atın birazdan boşaltacağı e4 karesini koruyor. Bu sayede piyonunu geri alabilirsin.',
            'The bishop guards e4, which the knight will soon vacate. This lets you recover the pawn.',
          ],
          [
            'Siyah taşı geri aldı. Filin neden b3’e çekilmediği şimdi belli.',
            'Black retrieves the piece. Now you can see why the bishop did not retreat to b3.',
          ],
          [
            'Maddi denge kuruldu. Filin b7’ye ve h7’ye uzanan çaprazlarına bak.',
            'Material is level. Trace your bishop’s diagonals towards b7 and h7.',
          ],
        ],
        marks: {
          '1': '!',
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Önce mat tehdidi', 'Threaten mate first'],
        moves: 'Qh5 Nf6 Qxf7#',
        notes: [
          [
            'Vezir ve fil aynı anda f7’ye bakıyor. Rakibin atını kurtarırken matı da önlemesi gerekiyor.',
            'Queen and bishop both eye f7. Black has to prevent mate while saving the knight.',
          ],
          [
            'At vezirine saldırdı ama f7’yi savunmuyor. Veziri kaçırmak zorunda mısın?',
            'The knight attacks your queen but does not defend f7. Must the queen retreat?',
          ],
          [
            'c4 fili veziri koruyor. Vezir e7’yi tutarken e8’e bitişik çaprazdan şah çekiyor.',
            'The bishop on c4 guards your queen. From f7 the queen controls e7 and checks on the adjacent diagonal to e8.',
          ],
        ],
        marks: {
          '0': '!?',
          '1': '??',
        },
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_nd6',
    title: ['Stanley · Savunurken saldıran at', 'Stanley · A knight does two jobs'],
    setup: 'e4 e5 Nc3 Nf6 Bc4 Nxe4 Qh5 Nd6',
    question: [
      'd6 atı f7’yi savundu ve c4 filine saldırdı. Filini f7 baskısını kaybetmeden hangi kareye çekebilirsin?',
      'The knight on d6 guards f7 and attacks your bishop on c4. How can the bishop retreat and still pressure f7?',
    ],
    principle: [
      'b3’teki fil f7’ye bakmayı sürdürür. Rakip e5’i koruyunca başka bir hedef ara, korumazsa merkez piyonunu geri al.',
      'The b3 bishop keeps watching f7. If Black defends e5, look for another target. Otherwise recover your central pawn.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['...Nc6 savunması', 'Defence with ...Nc6'],
        moves: 'Bb3 Nc6 Nb5',
        notes: [
          [
            'Geri çekilince d6 atı artık filine saldıramıyor. Vezirin h5’ten e5’i de görüyor.',
            'The retreat takes your bishop out of range of the d6 knight. Your queen on h5 eyes e5 too.',
          ],
          [
            'e5’teki piyon artık korunuyor. c7 karesini ise yalnızca vezir tutuyor.',
            'The pawn on e5 is now guarded. Only the queen guards c7.',
          ],
          [
            'At c7’ye ve f7’yi tutan d6 atına saldırıyor. d6 atı oynarsa f7’deki matı yeniden kontrol et.',
            'Attack c7 and the d6 knight that guards f7. Check again for mate on f7 if the knight moves.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['...Be7 gelişimi', 'Development with ...Be7'],
        moves: 'Bb3 Be7 Nf3 Nc6 Nxe5',
        notes: [
          [
            'Fili güvende tut. c4 karesi boşaldı ama f7 hâlâ baskı altında.',
            'Keep the bishop safe. The c4 square is clear, but f7 is still under pressure.',
          ],
          [
            'Siyah kısa rok yapmaya hazırlanıyor. e5 piyonu henüz savunulmadı.',
            'Black is preparing to castle. The e5 pawn remains undefended.',
          ],
          [
            'e5’e vezirden sonra ikinci bir saldırgan getir. Şimdi atla e5’te almayı istiyorsun.',
            'Add a second attacker to your queen’s pressure. You want to take on e5 with the knight.',
          ],
          [
            'Siyah e5’i bir kez tuttu. Sende iki saldırgan var.',
            'Black guards e5 once. You have two attackers.',
          ],
          [
            'Piyonu geri al. ...Nxe5 gelirse Qxe5 ile vezirin de merkeze girer.',
            'Recover the pawn. After ...Nxe5, Qxe5 brings your queen to the centre.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_queen_chase',
    title: ['Frankenstein–Dracula · Veziri kovunca', 'Frankenstein–Dracula · The queen chase'],
    setup: 'e4 e5 Nc3 Nf6 Bc4 Nxe4 Qh5 Nd6 Bb3 Nc6 Nb5 g6',
    question: [
      'Vezirin saldırıda. f7’deki tehdidi sürdürecek bir kare arıyorsun. Vezir f hattına hangi güvenli kareden ulaşır?',
      'Your queen is attacked. How can you keep up pressure on f7? Which safe square gives your queen access to the f-file?',
    ],
    principle: [
      'Rakip ...f5 ile vezirinin yolunu kesince hedefin ortadan kalkmıyor. Aynı f7 karesine d5’ten yeniden saldırıp c7 çatalına hazırlan.',
      'The target survives even when ...f5 blocks your queen. Attack f7 again from d5 while setting up the fork on c7.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Siyah vezirle kapatır', 'Black blocks with the queen'],
        moves: 'Qf3 f5 Qd5 Qe7 Nxc7+',
        notes: [
          [
            'Vezir f hattından f7’ye, at b5’ten d6’ya bakıyor. Savunucuya bir kez daha dikkat et.',
            'Your queen looks up the f-file to f7 while the b5 knight eyes d6. Keep track of that defender.',
          ],
          [
            'Siyah vezirin önünü bir piyonla kesti ama f7 karesini boşalttı.',
            'Black interrupts the queen’s line with a pawn but vacates f7.',
          ],
          [
            'Vezir filiyle aynı çaprazda. Qf7+ fikri ve d6 atına baskı birlikte çalışıyor.',
            'The queen lines up with the bishop. The idea of Qf7+ combines with pressure on the knight on d6.',
          ],
          [
            'f7 artık korunuyor. d8’den ayrılan vezir hangi piyonu bıraktı?',
            'The queen now guards f7. Which pawn did she leave behind when she moved from d8?',
          ],
          [
            'Şah ve a8 kalesi çatalda. Atı köşeye sokmadan önce dönüş karelerini say.',
            'Fork king and a8 rook. Count the return squares before sending the knight into the corner.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Kaleyi alınca', 'After taking the rook'],
        moves: 'Qf3 f5 Qd5 Qf6 Nxc7+ Kd8 Nxa8',
        notes: [
          ['f7 baskısını f hattına taşı.', 'Shift the pressure on f7 to the f-file.'],
          ['Siyah veziri f7’den uzak tutuyor.', 'Black cuts the queen off from f7.'],
          [
            'Çaprazdan geri dön. d6 atı artık hem atın hem vezirin hedefi.',
            'Return by the diagonal. Both your knight and queen now attack d6.',
          ],
          ['Siyah vezir f7’yi tutuyor ama c7’yi bıraktı.', 'The black queen covers f7 but has left c7.'],
          [
            'Şah çektiğin için rakip atı kovmaya vakit bulamıyor.',
            'The check leaves no time to chase your knight.',
          ],
          [
            'Şah c7’ye yaklaştı. Şimdi kaleyi almanın devamını hesapla.',
            'The king closes in on c7. Calculate beyond the capture of the rook.',
          ],
          [
            'Kale gitti ama atın yolu c7 ve b6’dan ibaret. ...b6 oynanırsa c8 filinin b7 üzerinden ata ulaşacağını gör.',
            'The rook is gone but your knight can leave only by c7 or b6. After ...b6 the c8 bishop can reach the knight via b7.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_meitner',
    title: ['Meitner–Mieses · Veziri avlama', 'Meitner–Mieses · Chasing a queen'],
    setup: 'e4 e5 Nc3 Nc6 Bc4 Bc5 Qg4 Qf6',
    question: [
      'Siyah vezir g7’yi tuttu ve c5 filiyle f2’ye yüklendi. Veziri kovalarken c7’yi de hangi taşla hedeflersin?',
      'The queen defends g7 and joins the c5 bishop against f2. Which piece can chase the queen while attacking c7?',
    ],
    principle: [
      'f2’ye saldırı her zaman mat değildir. Şahın d1’e kaçabildiğini doğrula ve rakip vezirin hangi şah çekişlerini filinle karşılayabileceğini bul.',
      'An attack on f2 does not always mean mate. Check whether d1 is available and which queen checks your bishop can answer.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Ata tempo kazandır', 'Gain time with the knight'],
        moves: 'Nd5 Qxf2+ Kd1 Qf1+ Bxf1',
        notes: [
          [
            'At hem f6 vezirine hem c7’ye saldırdı. f2’deki şah çekişi için d1’i ayırdın.',
            'The knight attacks the queen on f6 and c7. You have d1 available for a check on f2.',
          ],
          [
            'Fil veziri koruyor, şahınla alamazsın. Vezirin g4’te olması bir kaçış karesi açtı.',
            'The bishop guards the queen, so the king cannot capture. Moving your queen to g4 has opened an escape square.',
          ],
          [
            'Rok hakkı gitti. Şimdi ...Qf1+ gelirse filin c4’ten f1’e dönebildiğini kontrol et.',
            'You give up castling. Check that your bishop can return from c4 to f1 after ...Qf1+.',
          ],
          [
            'Vezir d1 şahına aynı yataydan saldırıyor ama f1’i kimin tuttuğunu unuttu.',
            'The queen checks along the first rank but overlooks the defender of f1.',
          ],
          [
            'd3 ve e2 boş. Başlangıçta saldırıya çıkan fil bu kez şahını kurtardı.',
            'Both d3 and e2 are clear. Your attacking bishop comes home to save the king.',
          ],
        ],
        marks: {
          '0': '!',
          '3': '??',
          '4': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['g7’deki piyon', 'The pawn on g7'],
        moves: 'Qxg7 Qxg7',
        notes: [
          [
            'Hedef gözünün önünde ama f6 vezirinin çaprazını izle.',
            'The pawn is right there, but trace the black queen’s diagonal from f6.',
          ],
          [
            'Vezirini bir piyon karşılığında verdin. f6’dan g7’ye yalnızca bir çapraz adım var.',
            'You traded a queen for a pawn. It is just one diagonal step from f6 to g7.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_reverse',
    title: ['Viyana · Çatalı bu kez sen kur', 'Vienna · Your turn to fork'],
    setup: 'e4 e5 Nc3 Bc5 Nf3 Nc6',
    question: [
      'Stanley örneğinde Siyahın ...Nxe4 ve ...d5 fikrini gördüysen renkleri ters çevir. d4 sürünce c5 filinin yanına hangi taşı çekmek istiyorsun?',
      'Reverse the colours of Black’s ...Nxe4 and ...d5 idea from the Stanley. Which piece would you like to draw next to the c5 bishop before playing d4?',
    ],
    principle: [
      'Piyon çatalında ikinci hedef tahtada hazır olmayabilir. Bir değişimle onu istenen kareye çekebilirsin. Çatalın sonunda taşlar eşitlenebilir.',
      'The second target for a pawn fork may not be in place yet. A trade can draw it onto the right square. The fork may simply restore material equality.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Atı e5’e çek', 'Draw the knight to e5'],
        moves: 'Nxe5 Nxe5 d4 Bd6 dxe5',
        notes: [
          [
            'Siyahın e piyonunu kaldırıp c6 atına yem bırak.',
            'Remove the e-pawn and offer bait to the knight on c6.',
          ],
          [
            'Şimdi siyah fil c5’te, at e5’te. Aynı renkteki bu iki kareyi tek piyonla vur.',
            'Now the black bishop is on c5 and the knight on e5. Hit both squares of the same colour with one pawn.',
          ],
          [
            'İki taş da saldırıda. Siyahın bir taşı kaçırırken diğerinin karesini tutabileceğini unutma.',
            'Both pieces are attacked. Black can retreat one piece while guarding the other’s square.',
          ],
          [
            'Fil e5’e bakıyor. Siyah taşını verirken senin d piyonunu da alacak.',
            'The bishop covers e5. Black will take your d-pawn in return for the piece.',
          ],
          [
            'Atı geri kazandın. ...Bxe5 sonrası d hattı iki taraf için de daha hareketli olacak.',
            'You win back the knight. After ...Bxe5 the d-file becomes more useful to both sides.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Sade gelişim', 'Simple development'],
        moves: 'Bc4 Nf6 d3',
        notes: [
          [
            'Sen de f7’ye baskı kur. Rok için önün açıldı.',
            'Put pressure on f7 yourself. You have cleared the way for castling.',
          ],
          [
            'Siyah e4’e saldırırken rok hazırlıyor. c3 atının e4’ü tuttuğunu kontrol et.',
            'Black attacks e4 while preparing to castle. Check that your c3 knight guards e4.',
          ],
          [
            'e4’e ikinci destek ver. Bundan sonra d4 sürüşü için bir tempo daha harcayacaksın.',
            'Reinforce e4. Keep in mind that reaching d4 will now take a further pawn move.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_lolli',
    title: ['Lolli · Bu kez vezir alabilir mi?', 'Lolli · Can the queen take this time?'],
    setup: 'e4 e5 Nf3 Nc6 d4 Nxd4',
    question: [
      'Siyah d4’ü piyonla değil atla aldı. Atları değişirsen vezirini d4’te yakalayacak bir c6 atı kalır mı?',
      'Black took on d4 with the knight instead of the pawn. After a knight exchange, will a knight on c6 still threaten your queen on d4?',
    ],
    principle: [
      'Aynı kare farklı hamle sıralarında güvenli de olabilir, tehlikeli de. d4’e vezirle almadan önce c6 atının nerede olduğunu göster.',
      'The same square can be safe or dangerous depending on move order. Locate the c6 knight before taking on d4 with your queen.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce atlar', 'Knights first'],
        moves: 'Nxd4 exd4 Qxd4',
        notes: [
          [
            'c6’dan gelen atı eşdeğer taşla değiş. e5 piyonunun d4’e baktığını biliyorsun.',
            'Trade the knight from c6 for a piece of equal value. Remember that the e5 pawn attacks d4.',
          ],
          [
            'Şimdi d4’te rakip piyon var ama c6 boş. d7 piyonu da siyah vezirin önünde duruyor.',
            'Now a black pawn sits on d4 but c6 is empty. The d7 pawn also blocks the black queen.',
          ],
          [
            'Piyonu geri al. Vezirin e5’i ve d5’i denetliyor, ...Nc6 ile kovulamaz çünkü o at değişildi.',
            'Recover the pawn. Your queen controls e5 and d5 and cannot be chased by ...Nc6 because that knight was traded.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Önce vezir', 'Queen first'],
        moves: 'Qxd4 exd4',
        notes: [
          [
            'c6 boş ama e5 piyonu d4’ü tutmayı sürdürüyor. Vezirini bu piyonun önüne koydun.',
            'The c6 square is empty, but the pawn on e5 still covers d4. You have placed your queen in its path.',
          ],
          [
            'Siyah piyonunla birlikte vezirini de aldı. f3 atın şimdi yalnızca bir piyonu geri alabilir.',
            'Black has taken your pawn and now your queen. Your f3 knight can only recover a pawn.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_pressure',
    title: ['Klasik İskoç · d4’e kaç saldırı var?', 'Classical Scotch · Count the attacks on d4'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5',
    question: [
      'c6 atı ve c5 fili d4’e bakıyor. Vezirin tek başına yeterli mi? Atı çekmeden ikinci savunucuyu getir.',
      'The c6 knight and c5 bishop both attack d4. Is your queen enough? Add a second defender without moving the knight.',
    ],
    principle: [
      'Saldırganları saydıktan sonra alış sırasını da kontrol et. Vezir en son geri alacaksa önünde daha ucuz bir savunucu bulunsun.',
      'After counting attackers, check the order of exchanges. Keep a cheaper defender available so your queen can recapture last.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Baskıyı karşıla', 'Meet the pressure'],
        moves: 'Be3 Qf6 c3',
        notes: [
          [
            'Fil d4’ü tuttu. ...Bxd4 gelirse fili filinle alabilir, vezirini son alış için saklayabilirsin.',
            'The bishop guards d4. After ...Bxd4 you can take bishop for bishop and save your queen for the last capture.',
          ],
          [
            'Siyah d4’e üçüncü kez saldırıyor. Vezirin f2’ye baktığını da gör, şimdilik kendi filin e3’te c5 filinin yolunu kesiyor.',
            'Black attacks d4 a third time. The queen eyes f2 as well, but your e3 bishop currently blocks the c5 bishop.',
          ],
          [
            'd4’ü bir piyonla destekledin. Böylece f1 filini geliştirip rok yapmaya zaman ayırabilirsin.',
            'A pawn now reinforces d4. You can turn to developing the f1 bishop and castling.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Atı geri çek', 'Retreat the knight'],
        moves: 'Nb3 Bb4+ c3',
        notes: [
          [
            'd4’ü bıraktın ama c5 filine saldırdın. Rakibin şah çekerek kaçabileceği kareyi bul.',
            'You give up d4 but attack the c5 bishop. Find the retreat that gives check.',
          ],
          [
            'Siyah b4’ten şah çekti. Araya hangi piyon girerse fil yine oynamak zorunda kalır?',
            'Black checks from b4. Which pawn can block and force the bishop to move again?',
          ],
          [
            'Bir hamlede şahı kesip file saldırdın. Bedeli b1 atının c3’e çıkamaması.',
            'Block and attack the bishop in a single move. The price is denying c3 to your b1 knight.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_zwischenzug',
    title: ['Ara hamle · Atı neden geri almıyor?', 'Intermezzo · Why ignore the knight?'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nxc6 Qf6',
    question: [
      'c6’da bir at aldın. Siyah vezirini çıkardı. c5’teki fil ile vezirin ortak hedefini bulmadan atını kurtarmaya kalkma.',
      'You have just captured a knight on c6. Black responds with the queen. Find its common target with the c5 bishop before rescuing your knight.',
    ],
    principle: [
      'Ara hamle, beklenen geri alıştan önce daha acil bir tehdit yaratır. Mat tehdidini önledikten sonra malzeme hesabına dön.',
      'An intermezzo creates a more urgent threat before the expected recapture. Answer the mate threat before counting material again.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Vezire karşı vezir', 'Queen against queen'],
        moves: 'Qf3 dxc6 Nc3',
        notes: [
          [
            'f hattına gir. ...Qxf3 gelirse g piyonunla alabilirsin, f2’deki mat da ortadan kalkar.',
            'Interpose on the f-file. If ...Qxf3 follows, your g-pawn can recapture and the mate on f2 disappears.',
          ],
          [
            'Siyah ancak şimdi atını geri aldı. d7 boşaldığı için c8 fili de oyuna girebilir.',
            'Only now does Black recover the knight. Vacating d7 also releases the c8 bishop.',
          ],
          [
            'Geri kalan atını geliştir ve e4’ü destekle. Vezir değişiminden sonra açılabilecek g hattını da aklında tut.',
            'Develop the remaining knight and support e4. Keep in mind that a queen exchange could open the g-file.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Önce atı kurtar', 'Saving the knight first'],
        moves: 'Na5 Qxf2#',
        notes: [
          [
            'At d7 ve b7 piyonlarından kaçtı ama f2 hâlâ yalnızca şah tarafından tutuluyor.',
            'The knight escapes the d7 and b7 pawns, but only the king guards f2.',
          ],
          [
            'c5 fili veziri koruyor. Şahın d1’de kendi veziri var ve e2 de siyah vezirin denetiminde.',
            'The c5 bishop protects the queen. Your own queen occupies d1, and the black queen controls e2.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_mieses',
    title: ['Mieses · e5’i kim tutuyor?', 'Mieses · Who controls e5?'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6',
    question: [
      'Siyah atın e4’e saldırdı. Piyonu sürersen c6 atı onu alabilir. Hangi değişimden sonra e5 daha güçlü olur?',
      'Black attacks e4. Advancing the pawn would let the c6 knight take it. Which exchange makes e5 stronger?',
    ],
    principle: [
      'Piyonla bir atı kovmadan önce gideceğin kareyi tutan rakip taşı kaldır. Değişimden sonra yeni bir açmaz çıkıp çıkmadığını da kontrol et.',
      'Remove the defender of the destination square before chasing a knight with a pawn. Check for a new pin after the exchange.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce savunucuyu kaldır', 'Remove the defender first'],
        moves: 'Nxc6 bxc6 e5 Qe7 Qe2',
        notes: [
          [
            'Atı değişince e5 karesini kontrol eden siyah at kalmıyor.',
            'The exchange removes the black knight controlling e5.',
          ],
          [
            'Rakip b hattını kalesi için açtı. Yeni c6 piyonu d5’i tutuyor ama e5’e bakmıyor.',
            'Black opens the b-file for a rook. The new c6 pawn covers d5 but not e5.',
          ],
          [
            'Şimdi f6 atına saldır. Siyahın atı hemen kaçırmak yerine seni açmaza alabileceğini hesapla.',
            'Now attack the f6 knight. Consider how Black might pin your pawn instead of moving the knight at once.',
          ],
          [
            'e5 piyonu hareket ederse vezir e1’e şah çeker. Bu yüzden exf6 şu an yasal değil.',
            'Moving your e5 pawn would expose a check on e1 from the queen. That makes exf6 illegal for now.',
          ],
          [
            'Vezirini şahın önüne koyarak açmazı kaldırdın. f6 atı tekrar tehdit altında.',
            'Interpose your queen to release the pin. The f6 knight is under attack again.',
          ],
        ],
        marks: {
          '0': '!',
          '3': '!',
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Dört At’a geç', 'Reach the Four Knights'],
        moves: 'Nc3 Bb4 Nxc6',
        notes: [
          [
            'e4’ü tutarken son atını geliştir. Dört at da tahtada ve merkezde.',
            'Develop your other knight and protect e4. All four knights have developed towards the centre.',
          ],
          [
            'Siyah e4’ü tutan atı şaha bağladı. Şahın e1’deyken bunu hesaba kat.',
            'Black pins the defender of e4 to your king. Remember that while your king stays on e1.',
          ],
          [
            'd4 atını değiş. ...bxc6 sonrasında Bd3 ile e4’ü savunup rok yapmayı planla.',
            'Trade the d4 knight. After ...bxc6 plan to guard e4 with Bd3 and castle.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_steinitz',
    title: ['Steinitz · Erken vezire cevap', 'Steinitz · Answer the early queen'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4',
    question: [
      'h4 veziri e4’e saldırdı. Piyonu hemen savunmak mı, c7’de daha büyük bir tehdit yaratmak mı? Önce ...Bb4+ şahını hesapla.',
      'The h4 queen attacks e4. Defend at once or create a bigger threat on c7? Calculate the check on b4 first.',
    ],
    principle: [
      'c7’deki şah çatalı rakibi savunmaya zorlar, ama o zamana kadar iki kez şah yiyebilirsin. Araya giren iki filin rok yolunu nasıl açtığına bak.',
      'A checking fork on c7 can force a concession, but Black can check you twice first. Notice how blocking with both bishops clears the way to castle.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['c7 için piyonu bırak', 'Give up a pawn for c7'],
        moves: 'Nb5 Bb4+ Bd2 Qxe4+ Be2 Kd8 O-O',
        notes: [
          [
            'Nxc7+ ile şah ve kaleyi çatala almayı planla. d8 veziri artık h4’te.',
            'Threaten to fork king and rook with Nxc7+. The d8 queen has gone to h4.',
          ],
          [
            'Siyah araya şah sokuyor. c7 tehdidini bozmadan araya bir taş getir.',
            'Black inserts a check. Block without giving up the threat on c7.',
          ],
          [
            'Fil b4’teki rakibine de saldırıyor. Fakat e4 hâlâ korunmuyor.',
            'The bishop also attacks its counterpart on b4. But e4 remains undefended.',
          ],
          [
            'İkinci şah e hattından geldi. Şimdi öbür filin görevi ne?',
            'The second check comes down the e-file. What can your other bishop do?',
          ],
          [
            'Hem şahı kestin hem rok yolunu açtın. Nxc7+ hâlâ tehdit.',
            'You stop the check and clear the way to castle. Nxc7+ is still a threat.',
          ],
          [
            'Siyah c7’yi tutmak için şahını oynatınca rok hakkını kaybetti.',
            'Black moves the king to guard c7 and forfeits castling rights.',
          ],
          [
            'Sen rok yaptın. Bir piyon karşılığında iki şahın güvenliği arasındaki farkı satın aldın.',
            'You castle. The pawn has bought a difference in king safety.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Veziri kov', 'Chase the queen'],
        moves: 'Nf3 Qxe4+ Be2',
        notes: [
          [
            'At h4’teki vezire saldırıyor. Vezirin her geri çekilişi sana tempo kazandırmaz.',
            'Your knight attacks the h4 queen. Not every queen retreat will gain time for you.',
          ],
          [
            'Vezir şah çekerek kaçtı. Şimdi e hattını kapatman gerekiyor.',
            'The queen retreats with check. You must now block the e-file.',
          ],
          [
            'Şahı keserken rok hazırladın. c7 tehdidi olmadığı için Siyahın şahını oynatması gerekmiyor.',
            'You block and prepare to castle. Without a threat on c7, Black need not move the king.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_gambit',
    title: ['İskoç Gambiti · İki taş birden saldırıda', 'Scotch Gambit · Two pieces under fire'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6',
    question: [
      'Rakip e4’e saldırdı. e5 ile atı kovalarsan Siyahın c4 filine hangi piyonla saldırabileceğini düşün.',
      'Black attacks e4. After e5 chases the knight, which pawn can attack your bishop on c4?',
    ],
    principle: [
      'Bir tehditle karşılaşınca rakibinin de taş kaçırmak zorunda olduğunu sanma. ...d5 sürüşü hem filine saldırır hem e4’e gidecek atı korur.',
      'Do not assume Black has to retreat when attacked. The ...d5 thrust attacks your bishop while guarding e4 for the knight.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Karşı saldırı', 'Counterattack'],
        moves: 'e5 d5 Bb5 Ne4 Nxd4',
        notes: [
          [
            'Atı f6’dan sür. d4’teki fazla piyonu geri almak için zaman arıyorsun.',
            'Drive the knight from f6. You want time to recover the pawn on d4.',
          ],
          [
            'Siyah filine saldırdı. Şimdi iki tarafta da saldırı altında bir taş var.',
            'Black attacks your bishop. Each side now has a piece under attack.',
          ],
          [
            'c6 atını şaha bağladın. d7 piyonu az önce ilerlediği için bu açmaz mümkün oldu.',
            'Pin the c6 knight to the king. This pin is possible because the d7 pawn just advanced.',
          ],
          [
            'At d5 piyonunun desteğiyle merkeze girdi. d4 piyonunu tutan c6 atına bak.',
            'The knight lands centrally with support from d5. Look at the knight on c6 defending the pawn on d4.',
          ],
          [
            'c6 atı şaha bağlı. d4’te geri alamadığı için piyonu şimdi kazanabiliyorsun.',
            'The c6 knight is pinned to the king and cannot recapture on d4. That lets you recover the pawn now.',
          ],
        ],
        marks: {
          '1': '!',
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['At g4’e çıkarsa', 'If the knight jumps to g4'],
        moves: 'e5 Ng4 O-O',
        notes: [
          [
            'f6 atına saldır. Rakibin aynı zamanda e5 piyonunu görecek bir kareye gidebilir.',
            'Chase the f6 knight. It can move to a square from which it attacks e5.',
          ],
          [
            'At f2’ye de bakıyor ama tek başına orada şahınla baş edemez.',
            'The knight also eyes f2, but alone it cannot overcome your king there.',
          ],
          [
            'Şahın yanına f1 kalesini getir. f2 şimdi iki kez tutuluyor ve e5’i f3 atın savunuyor.',
            'Bring the f1 rook next to the king. Two pieces now guard f2 and your f3 knight covers e5.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_cadet',
    title: ['Deniz Harbiyesi matı · Açmazı boz', 'Sea Cadet mate · Break the pin'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 c3 dxc3 Nxc3 d6 Bc4 Bg4 O-O Ne5',
    question: [
      'f3 atı vezirini koruyor. Atı oynadığında Siyah vezirini alırsa kaç şah çekişiyle mat edebilirsin? d5’i hangi atın tuttuğunu bul.',
      'Your f3 knight shields your queen. If you move it and Black takes the queen, how many checks will mate? Which knight covers d5?',
    ],
    principle: [
      'Vezir açmazı şah açmazından farklıdır. Rakip veziri alırsa matı sonuna kadar hesapla, ardından teklifi reddederse ne kazanacağını da göster.',
      'A pin to the queen differs from a pin to the king. Calculate the mate if Black accepts the queen, then show what you gain if the offer is declined.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Vezir alınırsa', 'If Black takes the queen'],
        moves: 'Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',
        notes: [
          [
            'Atı f3’ten çekince d1 vezirini açıkta bıraktın. Aynı anda f7’ye ikinci kez saldırıyorsun.',
            'Vacating f3 exposes the queen on d1. At the same time you add a second attack on f7.',
          ],
          [
            'Siyah vezirini aldı. Taş hesabını bırak ve f7’ye saldıran taşlarını say.',
            'Black grabs the queen. Stop counting material and count attackers on f7 instead.',
          ],
          [
            'e5 atı fili koruyor, şah onu alamaz. d7’yi de aynı at tutuyor.',
            'The e5 knight protects the bishop, so the king cannot take it. That knight also covers d7.',
          ],
          [
            'Şah tek kaçış karesine gitti. Atla şah çekersen rakip araya taş koyamaz.',
            'The king takes its only escape square. A knight check cannot be blocked.',
          ],
          [
            'c3 atı mat etti. f7 fili e8’i ve e6’yı, e5 atı d7’yi ve f7’yi tutuyor. d5 atı f6’yı tuttuğu için diğer çıkışı da yok.',
            'The c3 knight mates. Your f7 bishop covers e8 and e6, the e5 knight covers d7 and f7. The d5 knight guards f6. Black blocks the remaining exits.',
          ],
        ],
        marks: {
          '0': '!',
          '1': '??',
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Vezir reddedilirse', 'If Black declines'],
        moves: 'Nxe5 dxe5 Qxg4',
        notes: [
          [
            'Vezirini teklif ettin ama rakibin onu almak zorunda değil.',
            'You offer the queen, but Black need not accept it.',
          ],
          [
            'Siyah f7’ye saldıran atı kaldırdı. Buna karşılık kendi filine ne oldu?',
            'Black removes the knight attacking f7. What has happened to the bishop on g4?',
          ],
          [
            'd1–g4 çaprazı iki yönlüdür. Fil vezirini almadı, sen de filini aldın. Bu kez mat yerine taş kazandın.',
            'The d1–g4 diagonal works both ways. The bishop declined your queen, so your queen takes the bishop. This time you win a piece instead of mating.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
    ],
  },
  {
    group: 'course_italian',
    id: 'italian_hungarian',
    title: ['Macar Savunması · Merkezde alan', 'Hungarian Defence · Space in the centre'],
    setup: 'e4 e5 Nf3 Nc6 Bc4 Be7',
    question: [
      'Siyahın fili c5 yerine e7’ye çıktı. Bu değişiklik d4’ten sonra b4’teki şah ihtimalini nasıl etkiler?',
      'Black has developed the bishop to e7 instead of c5. How does that affect the chances of a check on b4 after d4?',
    ],
    principle: [
      'e7 filinin b4’e gitmesi için d6 boş olmalı. ...d6 gelirse merkezi kapatıp c6 atını kovabilir, ...exd4 gelirse atını merkeze getirebilirsin.',
      'The bishop on e7 needs d6 clear to reach b4. After ...d6 you can close the centre and chase the c6 knight. After ...exd4 you can centralise your own knight.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Siyah merkezi tutar', 'Black holds the centre'],
        moves: 'd4 d6 d5 Nb8 Bd3',
        notes: [
          [
            'e5’e şimdi hem atın hem piyonun saldırıyor. c1 filinin yolu da açıldı.',
            'Your knight and pawn now both attack e5. The c1 bishop is free as well.',
          ],
          [
            'Siyah e5’e ikinci bir savunucu getirdi ama e7 filinin b4 yolunu kapattı.',
            'Black adds a second defender to e5 but blocks the route from e7 to b4.',
          ],
          [
            'Merkezde alan kazanıp c6 atını kovuyorsun. Kendi c4 filinin de f7’yi artık görmediğini fark et.',
            'Take space and drive off the c6 knight. Notice that your own bishop on c4 can no longer see f7.',
          ],
          [
            'At başlangıç karesine döndü. Alan üstünlüğün varken rakibin ileride ...c6 ile d5’i sorgulayabileceğini hatırla.',
            'The knight returns home. While you enjoy extra space, remember that ...c6 could later challenge d5.',
          ],
          [
            'Fil artık kendi e4 piyonunu koruyor. c piyonunu c4’e sürüp d5’e destek vermek için de yer açtın.',
            'The bishop now guards e4. You have also cleared room to support d5 by advancing the c-pawn to c4.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Siyah merkezi açar', 'Black opens the centre'],
        moves: 'd4 exd4 Nxd4',
        notes: [
          [
            'd hattını açma fırsatını değerlendir. Piyonlar değişirse atının yeni bir merkezi olacak.',
            'Look to open the d-file. A pawn exchange can give your knight a new central post.',
          ],
          [
            'e5 piyonu d4’e geldi. c6 atı hâlâ d4’ü tutuyor, bu yüzden vezirle alma.',
            'The e5 pawn lands on d4. The c6 knight still covers d4, so avoid a queen recapture.',
          ],
          [
            'Atla alınca ...Nxd4 hamlesine Qxd4 ile cevap verebilirsin. Bu yapı İskoç Açılışı’nda da karşına çıkar.',
            'Taking with the knight lets you meet ...Nxd4 with Qxd4. This structure also occurs in the Scotch.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_vienna',
    id: 'vienna_mariotti',
    title: ['Mariotti · Açılan h hattı', 'Mariotti · The open h-file'],
    setup: 'e4 e5 Nc3 Nc6 g3 Bc5 Bg2 h5 Nf3 h4',
    question: [
      'Siyahın h piyonu g3’e saldırıyor. Atla alırsan h8 kalesi ata ulaşabilecek mi? Vezirin de aynı kareye yolunu çiz.',
      'Black’s h-pawn attacks g3. If you take with the knight, can the h8 rook reach it? Trace the queen’s route to that square as well.',
    ],
    principle: [
      'Kanat saldırısında geri alışı seçerken yalnızca kazandığın malzemeyi sayma. h hattını kimin kullanacağını ve merkezde nasıl karşılık vereceğini hesapla.',
      'When choosing a recapture under a flank attack, count more than material. Calculate who can use the h-file and how you can strike in the centre.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Kaleyi kabul et', 'Accept the rook'],
        moves: 'Nxh4 Rxh4 gxh4 Qxh4 d4',
        notes: [
          [
            'Atın f3’ten ayrıldı ve h4’te piyon aldı. h8’den h4’e kadar siyah kalenin önünde engel kalmadı.',
            'Your knight leaves f3 and takes the pawn on h4. There are now no obstacles between the h8 rook and h4.',
          ],
          [
            'Siyah at karşılığında kalesini veriyor. g3 piyonu h4’e çekilirse d8 veziri oyuna şahına yakın bir yerden girecek.',
            'Black offers a rook for your knight. Drawing the g3 pawn to h4 lets the queen enter dangerously close to your king.',
          ],
          [
            'Kaleyi aldın. f3 atın gitmiş olduğundan h4 karesini başka hangi taşının savunduğunu kontrol et.',
            'You take the rook. With your f3 knight gone, check what else covers h4.',
          ],
          [
            'Siyah vezirin hedefi f2, c5 fili de o kareye bakıyor. Hangi piyonla filin yolunu kesebilirsin?',
            'The queen targets f2 together with the c5 bishop. Put a pawn in the path of that bishop.',
          ],
          [
            'd4 piyonu c5 filine saldırıp f2’ye yolunu kesti. Şimdi ...Bxd4 gelirse Qf3 ile f2’yi tutmayı hesapla.',
            'Your d4 pawn attacks the bishop and blocks its route to f2. Calculate defending f2 with Qf3 after ...Bxd4.',
          ],
        ],
        marks: {
          '0': '!?',
          '1': '!',
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Önce şahı güvene al', 'Secure the king first'],
        moves: 'O-O hxg3 hxg3',
        notes: [
          [
            'Şahın g1’e, kalen f1’e geçti. Artık f2 hem kalenin hem şahın korumasında.',
            'King to g1 and rook to f1. Both now guard f2.',
          ],
          [
            'Siyah h hattını açmak istiyor. f2 piyonunu g3’e çekersen c5 filinin g1’e kadar baktığını fark et.',
            'Black wants to open the h-file. Notice that moving the f2 pawn to g3 would expose your king on g1 to the c5 bishop.',
          ],
          [
            'f piyonu mutlak açmazda olduğu için h piyonuyla aldın. h hattı açık, ama h4’te bir siyah vezir yok.',
            'The f-pawn is pinned to your king, so recapture with the h-pawn. The h-file is open, but there is no black queen on h4.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_scotch',
    id: 'scotch_ba6',
    title: ['Mieses · Vezirin iki görevi', 'Mieses · The queen’s two duties'],
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4 Ba6',
    question: [
      'c4 piyonu d5 atını kovdu sanıyorsun. a6 filinden vezirine, e7 vezirinden şahına kadar iki çizgiyi say. Hangi piyonu önce savunmalısın?',
      'Did the c4 pawn really chase the knight on d5? Trace two lines, from a6 to your queen and from e7 to your king. Which pawn needs immediate support?',
    ],
    principle: [
      'Vezir hem e5’i hem c4’ü tutuyor ama c4’teki piyon oynarsa a6 fili vezirini alır. Veziri gelişigüzel çekersen de e5 şah çekerek düşebilir.',
      'The queen guards both e5 and c4, but moving the c4 pawn lets the a6 bishop take her. An ill-chosen queen move can also lose e5 with check.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Piyonla tut', 'Defend with a pawn'],
        moves: 'b3 g6 Ba3',
        notes: [
          [
            'c4’ü piyonla destekle. Vezir c4’ü savunma işinden kurtuldu ama e5’e hâlâ bakmalı.',
            'Guard c4 with a pawn. The queen no longer has to defend c4 but still needs to guard e5.',
          ],
          [
            'Siyah f8 filine g7’yi hazırlıyor. Şimdi a6 filinin sana yaptığını rakip vezire yapabilir misin?',
            'Black prepares g7 for the f8 bishop. Can you now do to the enemy queen what the bishop on a6 is doing to yours?',
          ],
          [
            'b2 boşaldığı için c1 filin a3’e çıktı. Çapraz boyunca b4, c5 ve d6 boş, e7 veziri saldırıda.',
            'With b2 clear, your c1 bishop reaches a3. Trace the empty squares b4, c5 and d6 to the queen on e7.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Atla tut', 'Defend with a knight'],
        moves: 'Nd2 g6 Nf3',
        notes: [
          [
            'b1 atını çıkarırken c4’e ikinci bir savunucu getirdin. c1 filinin yolu geçici olarak kapandı.',
            'Develop the b1 knight and add a defender to c4. Your c1 bishop is temporarily blocked.',
          ],
          [
            'Siyah g7’ye fil getirip e5’i hedefleyebilir. d2 atını şimdi hangi kareye aktarırsın?',
            'Black can put a bishop on g7 to target e5. Where can the d2 knight move now?',
          ],
          [
            'At bu kez e5’i tutuyor. Vezirin e2’den ayrıldığında e5 artık savunmasız kalmayacak.',
            'The knight now guards e5. When your queen leaves e2, e5 will no longer be undefended.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'mistake',
        label: ['Veziri tek başına çek', 'Move the queen too soon'],
        moves: 'Qg4 Qxe5+',
        notes: [
          [
            'Vezirini a6 filinin çaprazından kurtardın ama e5’i hangi taşın savunuyor?',
            'Your queen leaves the a6 bishop’s diagonal, but what is guarding e5 now?',
          ],
          [
            'Siyah piyonunu şah çekerek aldı. Vezirin e2’deyken bu alışa Qxe5 ile karşılık verebilirdin.',
            'Black takes the pawn with check. With the queen still on e2 you could have answered such a capture with Qxe5.',
          ],
        ],
        marks: {
          '0': '?',
          '1': '!',
        },
      },
    ],
  },
];
