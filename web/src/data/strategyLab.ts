import type { StudyCard } from './studyCard.ts';

// Positions from the local model games. Continuations include analysis.
export const strategyLab: StudyCard[] = [
  {
    id: 'plan_wing',
    group: 'strategy',
    fen: 'r2qrbk1/1bp2pp1/pn1p1n1p/1p2p3/3PP3/1PP2NNP/P1B2PP1/R1BQR1K1 w - - 1 16',
    title: [
      'Kanat değişimine merkez cevabı · Fischer–Gligoric 1970',
      'A wing exchange or a central reply · Fischer–Gligoric 1970',
    ],
    question: [
      'Siyahın atı b6’ya döndü. Hangi piyon sürüşüyle hem b5’e dokunur hem de ileride o atı kovalayabilirsin?',
      'Black’s knight has returned to b6. Which pawn push puts pressure on b5 and could later chase that knight?',
    ],
    principle: [
      'Kanatta bir değişim önerdiğinde rakibin kabul etmesi gerekmez. Önce d4’ü kontrol et. Merkez kapanırsa kanattaki ikinci kararı o zaman ver.',
      'An offer to trade on the wing can be declined. Check d4 first. Once the centre closes you can make your next decision on the wing.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezi kapat', 'Close the centre'],
        moves: 'a4 c5 d5 c4 b4',
        notes: [
          [
            'a4 ile b5’e saldır. Siyah beklerse a5 ile b6 atını da rahatsız edebilirsin.',
            'Attack b5 with the a-pawn. If Black waits, a5 can chase the knight on b6.',
          ],
          [
            'Siyah a4’ü almadı. c5 piyonu şimdi d4’e saldırıyor. Sen de hemen b5’i alırsan merkezinde ne olacak?',
            'Black declines the capture. The c5 pawn attacks d4. Before taking on b5, check what would happen to your centre.',
          ],
          [
            'd4 piyonunu ileri çıkarak kurtar. Artık c5 ile d6 piyonları d5’i alamaz. e4 piyonun da d5’i koruyor.',
            'Save the d-pawn by advancing. Neither c5 nor d6 can take it on d5, and e4 supports it.',
          ],
          [
            'Siyah b3’ü hedef alıyor. b3’te değişilirse c2 filinin hangi piyonla komşu olduğunu düşün.',
            'Black targets b3. Trace how a capture on b3 would bring the black pawn into contact with your c2 bishop.',
          ],
          [
            'b3’ü boşalt. Şimdi c4 piyonu b3’te alamıyor. Üstelik b4 piyonun b5 piyonunun ilerleyişini durduruyor.',
            'Step out of capture by advancing to b4. The pawn on c4 has lost its target and Black’s b5 pawn cannot advance.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['b hattını aç', 'Open the b-file'],
        moves: 'a4 bxa4 bxa4',
        notes: [
          [
            'Aynı a4 sürüşüyle başla. Geri alış için b3’te bir piyonun bulunduğuna dikkat et.',
            'Start with the same a4 push. Notice the pawn on b3 available to recapture.',
          ],
          [
            'Bu kez Siyah b5 piyonunu merkeze müdahale etmeden değişti. d4’ü sürmek için acele etmene gerek kaldı mı?',
            'This time Black trades the b5 pawn without attacking your centre. Is there still any urgency to push d4?',
          ],
          [
            'b piyonuyla al. b2’den b6 atına kadar bütün kareler boş. c1 filini geliştirdikten sonra b hattından baskı kurmayı düşün.',
            'Recapture with the b-pawn. The b-file is clear all the way up to the knight on b6. Consider rook pressure there as you develop.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_isolated',
    group: 'strategy',
    fen: '3r1rk1/pp1bnp1p/1q2pbp1/4N3/3PQ3/P2BB3/1P3PPP/R2R2K1 b - - 3 18',
    title: ['Yalnız piyona giden yol · Kamsky–Karpov 1996', 'Reaching an isolated pawn · Kamsky–Karpov 1996'],
    question: [
      'd4 piyonunun yanında beyaz c ve e piyonları yok. Hangi at hamlesi hem bu piyonu hem onu koruyan e3 filini hedefler?',
      'White has no c- or e-pawn alongside d4. Can a knight attack both the pawn and its defender on e3?',
    ],
    principle: [
      'İzole piyonu almak için önce onu destekleyen taşları say. Bir savunucuyu değişirken rakibin aynı piyona yeni bir komşu getirip getiremeyeceğine de bak.',
      'Count the pieces holding an isolated pawn. When you trade a defender, check whether the recapture can give the pawn a new neighbour.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Vezire karşı saldırı', 'Counterattack on the queen'],
        moves: 'Nf5 Nc4 Qa6',
        notes: [
          [
            'e7 atını f5’e yerleştir. d4 ve e3’e birlikte bakıyor. e6 ve g6 piyonlarının ikisi de atı koruyor.',
            'Plant the e7 knight on f5. It attacks d4 and e3, protected by pawns on both e6 and g6.',
          ],
          [
            'Beyaz savunma yerine e5 atıyla c4’ten b6 vezirine saldırıyor. Vezirini kaçırırken bu ata karşılık verebilir misin?',
            'White sends the e5 knight to c4 to attack your queen on b6. Can you retreat with a threat of your own?',
          ],
          [
            'a6’dan b5 üzerinden c4’e bak. At yer değiştirirse çaprazın gerisinde d3 fili kalıyor.',
            'Look from a6 through b5 to c4. If the knight moves, the bishop on d3 is next on the diagonal.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Savunucuları değiş', 'Trade defenders'],
        moves: 'Nf5 Qf4 Bxe5 Qxe5 Nxe3',
        notes: [
          [
            'f5’ten d4 ile e3’ü hedefle. f6 filinin de e5 atına baktığını gör.',
            'Target d4 and e3 from f5. Notice the f6 bishop also eyes the knight on e5.',
          ],
          [
            'Vezir f4’ten hem e5 atını hem e3 filini tutuyor. İki değişimi hangi sırayla yapacağını hesapla.',
            'From f4 the queen guards both the e5 knight and e3 bishop. Work out the order of the two exchanges.',
          ],
          [
            'Önce e5 atını kaldır. Vezir geri alırsa f4’ü boşaltacak.',
            'Remove the knight on e5 first. A queen recapture will vacate f4.',
          ],
          [
            'Vezir e5’te. Şimdi e3’te alırsan f2 piyonunun nereye geleceğini göster.',
            'The queen is on e5. Show where the f2 pawn can go if you now take on e3.',
          ],
          [
            'fxe3 gelirse d4 artık yalnız kalmaz. Karşılığında b6 vezirinin b2 piyonuna kadar yolunun açık olduğunu gör.',
            'After fxe3 the d4 pawn gains a neighbour. In return, trace your queen’s clear path from b6 to the pawn on b2.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_rooklift',
    group: 'strategy',
    fen: 'r2qr1k1/pp1b1ppp/1b3n2/3p4/5B2/1N1Q1N1P/PPP2PP1/R3R1K1 b - - 0 16',
    title: [
      'Kaleyi piyonun önüne getir · Van Foreest–Giri 2024',
      'A rook in front of its pawn · Van Foreest–Giri 2024',
    ],
    question: [
      'e hattında kaleler birbirine bakıyor. Hemen değişmek yerine d5 piyonunun koruduğu hangi kareden f4 filine saldırabilirsin?',
      'The rooks face each other on the e-file. Instead of exchanging, which square protected by d5 lets your rook attack the f4 bishop?',
    ],
    principle: [
      'd5’teki izole piyonun sana bir görev karesi sağlıyor. İleri sürdüğünde e4’teki kaleni kimin koruyacağını önceden hesapla.',
      'Your isolated pawn on d5 supplies an active square. Before advancing the pawn, identify who will protect the rook on e4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fil geri dönerse', 'If the bishop retreats'],
        moves: 'Re4 Be3 Bxe3 Rxe3 Qb6',
        notes: [
          [
            'e4’ten f4 filini sıkıştır. Beyaz Rxe4 oynarsa d5 piyonunla geri alabilirsin.',
            'Attack the bishop on f4 from e4. If White plays Rxe4, the d5 pawn can recapture.',
          ],
          [
            'Fil e3’e geçerek e1 kalesinin önünü kapattı. b6 filinin çaprazını sonuna kadar izle.',
            'The bishop steps in front of the e1 rook. Trace your b6 bishop’s diagonal all the way to e3.',
          ],
          [
            'c5 ve d4 boş. e3’te değişerek b6’yı vezirine bırakıyorsun.',
            'With c5 and d4 clear, trade on e3 and make b6 available for your queen.',
          ],
          [
            'Kale e3’te geri aldı. Bu kareye hangi siyah ağır taş aynı çaprazdan saldırabilir?',
            'The rook recaptures on e3. Which black heavy piece can attack it along that same diagonal?',
          ],
          [
            'Vezir filin bıraktığı yerden kaleye saldırdı. b3 atını da b hattı boyunca hedefliyor.',
            'The queen takes the bishop’s place and attacks the rook. It also eyes the b3 knight down the file.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Fil ileri çıkarsa', 'If the bishop advances'],
        moves: 'Re4 Be5 Bf5',
        notes: [
          [
            'Kaleni e4’e getir. Siyahın d7 filinin f5’e ulaşmak için geçeceği e6 karesi boş.',
            'Lift your rook to e4. The d7 bishop has a clear path through e6 to f5.',
          ],
          [
            'Beyazın fili bu kez e5’ten f6 atına saldırıyor. b6 filin e5’i göremiyor.',
            'This time the bishop attacks your f6 knight from e5. Your bishop on b6 cannot reach e5.',
          ],
          [
            'd7 filini f5’e geliştir. e4 kalesine bir savunucu ekledin. Bxf6 gelirse d8 vezirin e7 üzerinden geri alabilir.',
            'Develop the d7 bishop to f5, adding a defender to e4. After Bxf6 your queen can recapture from d8 via e7.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_openfile',
    group: 'strategy',
    fen: 'r3rk2/1p3p1p/2p3p1/b1n1p3/p1P1P3/4RNP1/PPK2P1P/3R1B2 b - - 3 20',
    title: [
      'Açık hatta hangi kale? · Danailov–Kasparov 1980',
      'Which rook belongs on the open file? · Danailov–Kasparov 1980',
    ],
    question: [
      'Beyaz d hattına önce yerleşti. Hangi kaleyle meydan okursan değişim olmazsa bile e5 piyonunu savunmuş olursun?',
      'White got to the open d-file first. Which rook can challenge there while leaving e5 defended if White declines the exchange?',
    ],
    principle: [
      'Kaleleri aynı sayma. e8 kalesi e5’i koruyor. a8 kalesi d8’e geçince rakip hangi yolu seçerse seçsin iki kalenin de bir işi var.',
      'Your rooks have different jobs. The e8 rook guards e5. Bringing the a8 rook to d8 gives both rooks a purpose whichever way White responds.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Değişimi kabul ederse', 'If White trades'],
        moves: 'Rad8 Rxd8 Rxd8',
        notes: [
          [
            'a8 kalesini getir. e8 kalesi hem e5’i hem yeni gelen kaleyi koruyor.',
            'Bring the rook from a8. The e8 rook covers both e5 and its partner on d8.',
          ],
          [
            'Beyaz açık hattı bırakmak pahasına bir çift kaleyi değişiyor. Geri alınca e5’in savunmasını yeniden say.',
            'White trades a pair of rooks at the cost of giving up the file. Count the defenders of e5 again after recapturing.',
          ],
          [
            'e8 kalesi d8’e geldi. d hattı senin ama f3 atı e5’i görüyor. Artık ...f6 ile piyona destek vermeyi düşün.',
            'Your e8 rook takes over the d-file. The f3 knight eyes e5, so consider reinforcing that pawn with ...f6.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Fil araya girerse', 'If the bishop intervenes'],
        moves: 'Rad8 Bd3 Rd6',
        notes: [
          [
            'd8’den açık hattı paylaşmayı teklif et. d1 kalesiyle aranda şimdilik taş yok.',
            'Challenge on d8. For now there is nothing between your rook and the one on d1.',
          ],
          [
            'Beyaz f1 filini d3’e getirdi. e4 savunuldu ama fil d1 kalesinin önünde kaldı.',
            'White develops the f1 bishop to d3. It protects e4 but stands in the way of the d1 rook.',
          ],
          [
            'Kaleyi d6’ya indir. d3 filinin önündeki d4 ve d5 boş. e8 kalesini hâlâ e5’i korumak için kullanıyorsun.',
            'Bring the rook down to d6. The d4 and d5 squares in front of the bishop are clear. Your e8 rook still protects e5.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_route',
    group: 'strategy',
    fen: 'r2qr1k1/bppb1pp1/p2p1n1p/P2Pp3/1PP1Pn2/5N1P/3N1PP1/R1BQRBK1 w - - 1 17',
    title: [
      'At için kare aç · Kramnik–Radjabov 2016',
      'Clear a square for the knight · Kramnik–Radjabov 2016',
    ],
    question: [
      'd2 atın e4’ü koruyor ama c1 filinin yolunu da daraltıyor. Hangi piyon sürüşüyle ata yeni bir kare açarken Siyahın d6 piyonuna yüklenirsin?',
      'Your d2 knight protects e4 but restricts the c1 bishop. Which pawn push clears a square for that knight while challenging d6?',
    ],
    principle: [
      'Bir piyon sürüşünü değerlendirirken boşalan kareye de bak. c4’e gelecek at, e4’ü savunmayı bırakıp e5’e saldırmaya başlar.',
      'When evaluating a pawn push, look at the square it leaves behind. A knight moving to c4 stops defending e4 and starts attacking e5.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['d6 piyonu alırsa', 'If the d6 pawn captures'],
        moves: 'c5 dxc5 Nc4 Ng6 Bb2',
        notes: [
          [
            'c5 ile d6’ya saldır. Rakip alırsa e5’i bir daha say. O piyonu şimdi hangi taş koruyor?',
            'Play c5 to attack d6. If Black takes, count the defenders of e5 again. Which piece is left guarding it?',
          ],
          [
            'd6 piyonu c5’e geçti. Artık e5’i arkadan e8 kalesi koruyor.',
            'The d6 pawn moves to c5. The rook on e8 now guards e5 from behind.',
          ],
          [
            'd2 atına açtığın kareyi kullan. At e5’e saldırırken b6’ya da sıçrayabilir.',
            'Use the square you cleared for the d2 knight. It attacks e5 and can jump to b6.',
          ],
          [
            'Siyah f4 atını g6’ya çekip e5’e ikinci bir destek getirdi.',
            'Black withdraws the f4 knight to g6 and adds a second defender to e5.',
          ],
          [
            'b2’den c3 ve d4 üzerinden e5’e bir kez daha saldır. Hemen almak zorunda değilsin. Rakip artık e5’in savunucularını rahatça oynatamaz.',
            'From b2, add pressure through c3 and d4 to e5. There is no rush to take. Black now has less freedom to move those defenders.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['At geri çekilirse', 'If the knight retreats'],
        moves: 'c5 Ng6 Ba3',
        notes: [
          [
            'c5’e sür. Bu kez c5’i koruyan b4 piyonunun da bir savunucuya ihtiyaç duyabileceğini düşün.',
            'Push to c5. Consider how you could reinforce the b4 pawn that supports c5.',
          ],
          [
            'At g6’ya döndü. d6 piyonu hâlâ yerinde ve c5’e bakıyor. c1 filinle zincirin tabanını nasıl tutarsın?',
            'The knight returns to g6. The pawn still eyes c5 from d6. How can your c1 bishop guard the base of the chain?',
          ],
          [
            'a3 fili b4’ü tutar. c5’te değişim olursa önündeki piyonlar çekildikçe aynı çapraz uzayacak.',
            'The bishop on a3 protects b4. An exchange on c5 can extend its reach as the pawns leave the diagonal.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_regroup',
    group: 'strategy',
    fen: '5rk1/1bqn2p1/p3pr1p/1p1p1P2/3R3Q/P1NB4/1PP3PP/6RK b - - 2 22',
    title: [
      'Hücum altında at manevrası · Karjakin–Carlsen 2010',
      'Rerouting a knight under attack · Karjakin–Carlsen 2010',
    ],
    question: [
      'Beyaz kalelerini d4 ile g1’e yerleştirdi. d7 atına hem e6’yı savunacağı hem d3 filine saldıracağı bir kare bul.',
      'White’s rooks stand on d4 and g1. Find the d7 knight a square that protects e6 while attacking the bishop on d3.',
    ],
    principle: [
      'Savunmada rakibin en etkin taşına tempo ile saldırmak zaman kazandırır. e6’da hangi taşla geri alacağını seçerken d4 kalesinin yerini kontrol et.',
      'Defending with a threat buys time. Before choosing a piece to recapture on e6, check where the white rook on d4 stands.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Piyon alırsa', 'If the pawn takes'],
        moves: 'Nc5 fxe6 Nxe6 Rg4 Nf4',
        notes: [
          [
            'c5 atı d3 filine saldırırken e6’yı da tutuyor. Atı d7’den çıkarınca c7 vezirinin sağındaki yol açıldı.',
            'The knight attacks d3 and guards e6 from c5. Leaving d7 also opens a path across the seventh rank for your queen.',
          ],
          [
            'Beyaz f piyonuyla aldı. f6 kalesi de e6’ya gidebilir. Hangi alış d4 kalesine saldırır?',
            'White captures with the f-pawn. The f6 rook can also take on e6. Which recapture attacks the rook on d4?',
          ],
          [
            'Atla al. At bir yandan kaleyi kovalarken bir yandan f4’e sıçramaya hazırlanıyor.',
            'Recapture with the knight. It drives the rook away and prepares to jump to f4.',
          ],
          [
            'Kale g4’e geçince g7’ye bakıyor. Savunucu atın hem g6’yı hem d3’ü tutabileceği kareyi bul.',
            'The rook on g4 eyes g7. Find the square from which your knight can cover both g6 and d3.',
          ],
          [
            'f4 atı d3 filine yeniden saldırdı. g6’yı denetleyerek beyaz kalenin o kareye girişini de zorlaştırıyor.',
            'The knight attacks the d3 bishop again. From f4 it also controls g6, making it harder for White’s rook to enter there.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Vezir geri dönerse', 'If the queen retreats'],
        moves: 'Nc5 Qe1 Qf7',
        notes: [
          [
            'd7 atını c5’e getir. d3’ü hedef alırken vezirine yatayda yer açıyorsun.',
            'Bring the knight to c5. You target d3 and give your queen room along the rank.',
          ],
          [
            'Vezir e1’den e6’ya bakıyor. f5’teki beyaz piyon ise hâlâ f6 kalesinin önünde.',
            'From e1 the queen eyes e6. The white f5 pawn still stands in front of your rook on f6.',
          ],
          [
            'Veziri f7’ye getir. e6’ya bir savunucu daha ekledin. fxe6 olursa yine atla alıp d4’e saldırabilirsin.',
            'Bring the queen to f7 to reinforce e6. After fxe6 you can still recapture with the knight and attack d4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_secondfront',
    group: 'strategy',
    fen: '4rrk1/2qb3p/1pn1pppb/1B6/2pP4/1N3NP1/1P2QP1P/R3R1K1 w - - 0 21',
    title: ['İkinci hedefi seç · Carlsen–Kaidanov 2023', 'Choose a second target · Carlsen–Kaidanov 2023'],
    question: [
      'Siyah d5 piyonuyla c4’te aldı. Vezirle geri aldıktan sonra a hattını kullanmak mı, d piyonunu sürmek mi daha anlamlı?',
      'Black has just played ...dxc4. After recapturing with the queen, should you use the a-file or advance the d-pawn?',
    ],
    principle: [
      'Rakibin veziri d6’ya gelirse d piyonunun yolunu gözetir. c hattına kale getirirse şahına giden d5–g8 çaprazını kontrol et.',
      'If the queen comes to d6, it watches your d-pawn’s advance. If a rook comes to the c-file, check the d5–g8 diagonal to the king.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Vezir d6’ya gelirse', 'If the queen moves to d6'],
        moves: 'Qxc4 Qd6 Ra6 Rb8 Nc5',
        notes: [
          [
            'Vezir c4’e geçince d4’ü yandan savunuyor. a1 kalenle a6 arasında tek bir piyon bile kalmadı.',
            'From c4 the queen guards d4 sideways. There is no pawn left between the rook on a1 and a6.',
          ],
          [
            'Siyahın veziri d6’dan d5’e bakıyor. b6 piyonunun da korunmaya ihtiyacı var. Rakibi bir de o kanatta savunmaya zorla.',
            'The queen watches d5 from d6. Make Black defend on the other wing by attacking b6.',
          ],
          [
            'Kaleyi altıncı yataya sok. b6 piyonu şimdi saldırı altında. O piyon giderse c6 atı da kalenin önünde kalacak.',
            'Bring the rook to the sixth rank. It attacks b6. If that pawn disappears, the knight on c6 is next in line.',
          ],
          [
            'Siyah b8 kalesiyle b6’yı tuttu. Savunucuyu yerinde bırak ve d7 filini hedef al.',
            'Black reinforces b6 with the rook on b8. Leave that defender tied down and target the bishop on d7.',
          ],
          [
            'b3 atı c5’e atlayıp d7’ye saldırdı. ...bxc5 düşünürsen b6’nın boşalmasıyla a6 kalesinin hangi atı göreceğini de hesapla.',
            'The b3 knight jumps to c5 and attacks d7. If you consider ...bxc5, check which knight the a6 rook will see once b6 is clear.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Kale c hattına gelirse', 'If the rook comes to the c-file'],
        moves: 'Qxc4 Rc8 d5 exd5 Qxd5+',
        notes: [
          [
            'Vezirle geri al. c4’ten d5’e tek çapraz adım var. Oradan g8’e kadar hangi kareler var?',
            'Recapture with the queen. From c4 it is one diagonal step to d5. Trace the path from there to g8.',
          ],
          [
            'Siyah c hattını güçlendirdi. Fakat vezir hâlâ c7’de. d5’e bir piyon sürersen hem e6 hem c6 hedef olur.',
            'Black reinforces the c-file but the queen is still on c7. A pawn on d5 would attack both e6 and c6.',
          ],
          [
            'd5 ile e6 piyonunu yerinden çıkmaya davet et. O piyon şahın önündeki çaprazı kapatıyordu.',
            'Push d5 to draw the e6 pawn away. That pawn was blocking the diagonal to the king.',
          ],
          [
            'Piyon d5’e gelince e6 boşaldı. f7 piyonu da daha önce f6’ya sürülmüştü.',
            'The capture on d5 clears e6. Black’s f-pawn has already moved to f6.',
          ],
          [
            'Vezirle alırken e6 ve f7 üzerinden şah çekiyorsun. Bu tempo sayesinde Siyah c hattındaki planını hemen uygulayamıyor.',
            'Recapture with check through e6 and f7. That tempo interrupts Black’s plans on the c-file.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_tempo',
    group: 'strategy',
    fen: 'r1b2rk1/p4ppp/5b2/qpPQ4/2B5/4PN2/P3KPPP/2R4R w - b6 0 16',
    title: [
      'Şah merkezdeyken sadeleşme · Kramnik–Mamedyarov 2010',
      'Simplify with the king in the centre · Kramnik–Mamedyarov 2010',
    ],
    question: [
      'Siyah b7’den b5’e iki kare sürdü. Hangi özel alışla hem c4 filini kurtarabilir hem vezir değişimi önerebilirsin?',
      'Black has just pushed from b7 to b5. Which special capture saves your bishop on c4 while offering a queen exchange?',
    ],
    principle: [
      'Geçerken alma iki kareyi birden boşaltır. Burada hem b5 hem c5 boşalınca a5 ve d5 vezirleri birbirini görür. Şahın e2’deyken bu değişimi istemenin iyi bir nedeni var.',
      'En passant clears two squares. With b5 and c5 empty, the queens on a5 and d5 face each other. Your exposed king on e2 gives you a reason to welcome the trade.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce vezirler değişirse', 'If queens come off first'],
        moves: 'cxb6 Qxd5 Bxd5 Ba6+ Bc4',
        notes: [
          [
            'c5’ten b6’ya geç ve b5 piyonunu kaldır. Bu hakkı sonraki hamleye saklayamazsın.',
            'Move from c5 to b6 and remove the pawn on b5. The right to do this expires after this move.',
          ],
          [
            'Siyah vezir d5’te aldı. c4 filini oynatınca a6’dan gelebilecek şahı şimdiden hesapla.',
            'The black queen takes on d5. Before moving the c4 bishop, calculate the check that could come from a6.',
          ],
          [
            'Filinle geri al. Vezirler gitti ama a6–e2 çaprazında artık c4 boş.',
            'Recapture with the bishop. The queens are gone, but c4 is now empty on the a6–e2 diagonal.',
          ],
          [
            'c8 fili a6’dan şah çekti. Şahını yürütmeden önce c1 kalesinin hangi ara kareyi desteklediğine bak.',
            'The c8 bishop checks from a6. Before moving the king, find a blocking square covered by your c1 rook.',
          ],
          [
            'Filini c4’e geri getir. ...Bxc4+ gelirse kaleyle geri alabilirsin. Şahın yerinden oynamadı.',
            'Return the bishop to c4. You can meet ...Bxc4+ with a rook recapture. The king stays put.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Önce piyon düşerse', 'If the pawn falls first'],
        moves: 'cxb6 axb6 Rhd1',
        notes: [
          [
            'Yine geçerken al. İki vezir birbirine bakarken d5 vezirini c4 filinin koruduğuna dikkat et.',
            'Capture en passant again. As the queens face each other, notice the bishop on c4 defending your queen on d5.',
          ],
          [
            'Siyah a7 piyonuyla b6’da aldı. Vezirleri hemen değiştirmek zorunda mısın?',
            'Black recaptures on b6 with the a-pawn. Do you have to trade queens immediately?',
          ],
          [
            'h1 kalesini d1’e getir. d5 vezirini desteklerken c1 kalesini de c4 filinin arkasında bırakıyorsun.',
            'Bring the h1 rook to d1. It reinforces the queen on d5 while the c1 rook stays behind the bishop on c4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_break',
    group: 'strategy',
    fen: '1rbqk2r/4ppb1/p2p3p/4n1p1/1p1BP3/5P2/PPPQ2PP/R2NKB1R b KQk - 0 16',
    title: [
      'Merkezi açmanın zamanı · Ivanchuk–Kasparov 1999',
      'When to open the centre · Ivanchuk–Kasparov 1999',
    ],
    question: [
      'İki şah da merkezde. Beyazın d1 atı uzun roka engel oluyor. Hangi sürüşle e4’ü hedef alıp d hattını açabilirsin?',
      'Both kings are central. White’s knight on d1 rules out queenside castling for now. Which push challenges e4 and could open the d-file?',
    ],
    principle: [
      'Merkezi açmadan önce vezirlerin arasındaki taşları sırayla say. Beyaz filin d4’te kalması veya oradan ayrılması geri alışın şeklini değiştiriyor.',
      'Count the pieces separating the queens before opening the centre. The way you recapture depends on whether White’s bishop stays on d4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Beyaz merkezde alırsa', 'If White takes in the centre'],
        moves: 'd5 exd5 Qxd5',
        notes: [
          [
            'd5 ile e4’e saldır. Beyaz alırsa d6’nın boşalması sayesinde d8 vezirin oyuna girecek.',
            'Strike at e4 with d5. If White takes, your queen can come out because d6 is clear.',
          ],
          [
            'Beyaz e4’ü boşalttı. d4 fili artık g7 filine giden çaprazda e5 atına bakıyor.',
            'White vacates e4. The bishop on d4 eyes the knight on e5 along the diagonal towards g7.',
          ],
          [
            'Vezirle geri al. d4 filine saldırırken e5 atını da koruyorsun. c3 ile fil savunulursa kısa rok yapabilirsin.',
            'Recapture with the queen, attacking the d4 bishop and defending the e5 knight. If c3 guards the bishop, you can castle kingside.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Fil d4’ü boşaltırsa', 'If the bishop leaves d4'],
        moves: 'd5 Bf2 dxe4 Qxd8+ Kxd8',
        notes: [
          [
            'Aynı d5 sürüşünde bu kez d2 veziri ile kendi vezirinin arasına bak. d4 fili henüz yolu kapatıyor.',
            'After the same d5 push, look between your queen and the queen on d2. The bishop on d4 still blocks the file.',
          ],
          [
            'Fil f2’ye geri çekildi. Artık d hattında iki vezirin arasında yalnızca d5 piyonun var.',
            'The bishop retreats to f2. Your d5 pawn is now the only piece between the queens.',
          ],
          [
            'e4’te alarak d hattını aç. Rakibin f3 piyonu hemen geri almak yerine bekleyebilir. Önce vezir değişimini hesapla.',
            'Take on e4 to open the d-file. White can delay recapturing with the f3 pawn. Calculate the queen trade first.',
          ],
          [
            'Vezir d8’e kadar gelip şah çekti. Hangi taşla geri alırsan rok hakkından vazgeçersin?',
            'The queen checks all the way from d8. What will happen to your castling rights when you recapture?',
          ],
          [
            'Şahla al. Rok hakkın gitti ama vezirler de gitti. fxe4 sonrasında e5 atın merkezde duruyor.',
            'Take with the king. You lose castling rights, but the queens are gone. After fxe4 your knight still holds e5.',
          ],
        ],
      },
    ],
  },
  {
    id: 'plan_castle',
    group: 'strategy',
    fen: '3rk2r/1pp3b1/p1b1B2p/6p1/4p3/2P1B1P1/PPP4P/R3K2R w KQk - 1 18',
    title: [
      'Vezirler yokken neden rok? · Nakamura–Yermolinsky 2007',
      'Why castle without queens? · Nakamura–Yermolinsky 2007',
    ],
    question: [
      'Vezirler çoktan değişildi. Yine de tek hamlede şahını d hattından uzaklaştırıp kaleni açık f hattına nasıl getirebilirsin?',
      'The queens have already been exchanged. How can one move take your king further from the d-file and put a rook on the open f-file?',
    ],
    principle: [
      'Rokla kaleyi de geliştirirsin. f hattındaki ilk kalen değişilirse a1 kalesinin f1’e giden yolunu bir daha kontrol et.',
      'Castling develops a rook too. If the first rook on the f-file gets exchanged, check the path from a1 to f1 again.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fil değişimi teklif edilirse', 'If Black offers a bishop trade'],
        moves: 'O-O Bd5 Bf5',
        notes: [
          [
            'Kısa rokla h1 kalesi f1’e gelir. f2 ve f7’de piyon kalmadığı için kalenin önünde uzun bir yol var.',
            'Castle kingside to bring the h1 rook to f1. With both f-pawns gone it has a long stretch of open file.',
          ],
          [
            'c6 fili d5’e gelerek e6 filine saldırdı. Bxd5 Rxd5 oynarsan siyah kaleye merkezde etkin bir kare verirsin.',
            'The c6 bishop attacks your e6 bishop from d5. Bxd5 Rxd5 would give a black rook an active central square.',
          ],
          [
            'Fili f5’e çek. f1 kalesi arkasında, e4 piyonu hedefinde. Bedeli de var. Filin şimdi kalenin ileri gidişini sınırlıyor.',
            'Retreat to f5. The f1 rook backs the bishop, which attacks e4. The price is that the bishop now limits the rook’s advance.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Kaleler karşılaşırsa', 'If the rooks face off'],
        moves: 'O-O Rf8 Rxf8+ Kxf8 Rf1+',
        notes: [
          [
            'f hattına kaleyle gir. a1’deki diğer kalenin önünde de birinci yatay boyunca engel kalmadı.',
            'Castle to occupy the f-file. Your other rook on a1 also has a clear path along the first rank.',
          ],
          [
            'Siyah h8 kalesini karşıya getirdi. Değişimden sonra rakip şahın hangi hatta kalacağını düşün.',
            'Black opposes you with the h8 rook. Picture the file the black king will stand on after an exchange.',
          ],
          [
            'f8’de şah çekerek al. Şahın geri alması hâlinde ikinci kalen aynı hatta tempoyla girebilir.',
            'Capture on f8 with check. If the king recaptures, your second rook can take over the file with tempo.',
          ],
          [
            'Şah f8’e çıktı. f1 ile f8 arasındaki bütün kareleri sırayla say.',
            'The king steps onto f8. Trace every square between f1 and f8.',
          ],
          [
            'a1 kalesini f1’e getirerek şah çek. Bir çift kale değişildi ama açık hattı hâlâ sen kullanıyorsun.',
            'Bring the a1 rook to f1 with check. A pair of rooks has come off and you still control the open file.',
          ],
        ],
      },
    ],
  },
];
