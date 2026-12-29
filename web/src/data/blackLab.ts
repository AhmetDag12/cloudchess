import type { StudyCard } from './studyCard.ts';

export const blackLab: StudyCard[] = [
  {
    group: 'course_caro_kann',
    id: 'ck_exit',
    title: ['Klasik · Filin son çıkışı', 'Classical · The last way out'],
    setup: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4',
    question: [
      'Parmağın e piyonuna gitmeden h5’i tahtada oyna. Filin gidebileceği kareleri g3 atına göre say.',
      'Before touching your e-pawn, imagine h5 on the board. Count the bishop’s exits against the g3 knight.',
    ],
    principle: [
      'Kaçış karesi hazırlamak da gelişimin parçasıdır. e4 ve f5’i at, h5’i kale ve at tutuyor. h7’yi kendi piyonun işgal etmesin.',
      'Making an escape square is part of development. The knight covers e4 and f5, while rook and knight cover h5. Your pawn must vacate h7.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Bir kare aç', 'Make room'],
        moves: 'h6 h5 Bh7',
        notes: [
          [
            'Filin h7’ye çekilirse g6’yı hâlâ korur. h piyonunu yolda karşılamak zorunda değilsin.',
            'On h7 the bishop still guards g6. You need not meet their pawn head on.',
          ],
          [
            'Beyaz alan kazandı ama piyon artık g5’i tutmuyor.',
            'White gains space but the pawn no longer covers g5.',
          ],
          [
            'Fil kurtuldu. Bd3 ile değişime zorlanırsa d3’te alıp e6 ile devam edebilirsin.',
            'The bishop is safe. If Bd3 challenges it, you can trade on d3 and follow with e6.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Otomatik gelişim', 'Routine development'],
        moves: 'e6 h5 Bxh5 Nxh5',
        notes: [
          [
            'Filin h7’ye dönüşünü unuttun. Kendi f7 piyonun da geri yolu kapatıyor.',
            'You forgot the route to h7. Your own f7 pawn blocks another exit.',
          ],
          [
            'Fil artık güvenli bir kareye kaçamıyor. En azından bir piyon almaya çalış.',
            'The bishop has no safe retreat. Try to collect a pawn for it.',
          ],
          [
            'Beyazın atı h5’i tutuyor. Kalenin h hattında kalabileceğini gör.',
            'White’s knight covers h5. The rook can stay on the h-file.',
          ],
          ['Beyaz bir piyon karşılığında fil kazandı.', 'White has won a bishop for a pawn.'],
        ],
        marks: {
          '0': '??',
          '1': '!',
        },
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_tal',
    title: ['Tal · Daha ortada tehdit yok mu?', 'Tal · Is there already a threat?'],
    setup: 'e4 c6 d4 d5 e5 Bf5 h4',
    question: [
      'Fil f5’teyken h4 ona dokunmuyor. Beyaz g4 ve h5’i hangi sırayla oynamak istiyor?',
      'The pawn on h4 does not touch f5. In which order would White like to play g4 and h5?',
    ],
    principle: [
      'h piyonunun bir veya iki kare gitmesi iki ayrı plan. h5 g4’ü denetler. h6 ise kovalanan filin h7’ye kadar kaçmasına izin verir.',
      'A one-step and a two-step pawn move offer different plans. On h5 you control g4. On h6 you leave a retreat all the way to h7.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Sürüşü kes', 'Stop the advance'],
        moves: 'h5 Bd3 Bxd3 Qxd3 e6',
        notes: [
          [
            'Beyaz g4 sürerse alabilirsin. Ancak g5 artık h piyonunla korunamaz.',
            'You can now capture a pawn on g4. The cost is that this pawn can never cover g5.',
          ],
          [
            'Beyaz saldırı için kullandığı fili seninkiyle değişmeye hazır.',
            'White offers to exchange a potential attacking bishop for yours.',
          ],
          [
            'c2 piyonu veya vezirle alabilir. Vezirle alış gelişimi hızlandırır.',
            'The c-pawn or the queen can take. Recapturing with the queen speeds development.',
          ],
          [
            'Vezir g6’ya bakıyor, g6 sürerken dikkat et.',
            'The queen eyes g6. Be careful about moving a pawn there.',
          ],
          ['d5 sağlamlaştı, f8 fili için de yol açıldı.', 'You secure d5 and release the f8 bishop.'],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Geri yolu açık tut', 'Leave a retreat'],
        moves: 'h6 g4 Bh7',
        notes: [
          [
            'h7’yi boşalt. Beyaz seni iki kez kovmak için iki piyon sürmek zorunda.',
            'Vacate h7. White needs two pawn moves to chase you twice.',
          ],
          [
            'Fil saldırıda ama aceleyle piyonu alma. Vezir d1’den g4’ü tutuyor.',
            'The bishop is attacked but do not grab the pawn. The d1 queen guards g4.',
          ],
          [
            'g6 üzerinden doğrudan köşeye yakın güvenli kareye git. h5 artık fili kovamaz.',
            'Pass through g6 directly to safety. Now h5 cannot chase the bishop.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_two',
    title: ['İki At · Açmazın süresi', 'Two Knights · How long will the pin last?'],
    setup: 'e4 c6 Nc3 d5 Nf3 Bg4 h3',
    question: [
      'Beyaz filine saldırıyor. f3 atı hangi taşı perdeler ve d5’teki piyonunu kimler tehdit ediyor?',
      'White attacks your bishop. Which piece does the f3 knight screen, and what attacks your pawn on d5?',
    ],
    principle: [
      'Bir açmazı hemen kullanmakla baskıyı korumak farklı bedeller getirir. Alırsan fil çiftini verirsin, çekilirsen kanat piyonlarının seni kovalamasına izin verirsin.',
      'Using a pin and maintaining it carry different costs. Trading concedes the bishop pair. Retreating invites a pawn chase.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Atı kaldır', 'Remove the knight'],
        moves: 'Bxf3 Qxf3 e6',
        notes: [
          [
            'h3 ile harcanan tempoyu kullanarak d4’ü denetleyen atı kaldır.',
            'Use the time spent on h3 to remove a knight controlling d4.',
          ],
          [
            'Vezir e4’ü desteklerken g2 piyonunun yerinde kalmasını sağladı.',
            'The queen reinforces e4 and keeps the g2 pawn in place.',
          ],
          [
            'c8 filin çoktan değişildi. e6 artık onu içeride bırakamaz ve d5’i güçlendirir.',
            'Your c8 bishop is already gone. Playing e6 cannot bury it now and strengthens d5.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Baskıyı tut', 'Preserve the pressure'],
        moves: 'Bh5 g4 Bg6',
        notes: [
          [
            'g4 boşaldı ama fil hâlâ f3 üzerinden veziri görüyor.',
            'The bishop leaves g4 but still looks through f3 at the queen.',
          ],
          [
            'Piyon sürüşü açmazı bozuyor. Beyaz kısa rok atarsa bu piyonun gerisine dikkat et.',
            'The thrust breaks the pin. Watch the squares behind the pawn if White castles short.',
          ],
          [
            'Artık yeni hedef e4. d5 piyonu ve fil birlikte basıyor, c3 atı tek başına savunuyor.',
            'The new target is e4. Bishop and d5 pawn attack it, with just the c3 knight in defence.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_early_c5',
    title: ['İleri sürüş · Piyonu sonra al', 'Advance · Recover the pawn later'],
    setup: 'e4 c6 d4 d5 e5 c5 dxc5',
    question: [
      'c piyonun gitti. e5’teki beyaz piyon hangi desteğini kaybetti? Hangi taşı geliştirirken bunu kullanabilirsin?',
      'Your c-pawn is gone. Which defender has White’s pawn on e5 lost? Which piece can use this as it develops?',
    ],
    principle: [
      'Bir piyon alışının iki ucunu da oku. d4 boşalınca Beyaz e5 üzerindeki bir koruyucusunu kaybetti.',
      'Read both ends of a pawn capture. Leaving d4 removes support for e5 and gives Black new routes into the centre.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fili hazırla', 'Prepare the bishop'],
        moves: 'e6 Nf3 Bxc5',
        notes: [
          [
            'f8 filine c5’e giden yolu aç. Bu kez c8 fili zincirin arkasında kalmayı kabul ediyor.',
            'Clear the route from f8 to c5. You accept that your c8 bishop stays behind the chain for now.',
          ],
          [
            'Beyaz e5’i savunmayı seçti. c5’teki piyon hâlâ yalnız.',
            'White chooses to defend e5. The c5 pawn is still alone.',
          ],
          [
            'Piyonu gelişerek geri aldın. Fil c5’ten f2’yi görüyor.',
            'Recover the pawn while developing. From c5 the bishop looks at f2.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Önce e5’i yokla', 'Probe e5 first'],
        moves: 'Nc6 Nf3 Bg4',
        notes: [
          [
            'At e5’i vuruyor. Beyaz c5’i tutarken merkezini unutamaz.',
            'The knight attacks e5. White cannot hold c5 and forget the centre.',
          ],
          [
            'At e5’i korudu. f1 filinin yolu açık, Beyaz kısa roka yaklaşabilir.',
            'The knight protects e5. With the f1 bishop free, White can work towards castling.',
          ],
          [
            'Vezir d1’deyken f3 atını bağla. e5’i almayı düşünürken f3 atının gerçekten oynayıp oynayamayacağına bak.',
            'Pin the f3 knight while the queen stands on d1. Before capturing e5, see if that knight can actually move.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_fantasy_check',
    title: ['Fantezi · Şahın açık çaprazı', 'Fantasy · An exposed diagonal'],
    setup: 'e4 c6 d4 d5 f3 dxe4 fxe4 e5 dxe5',
    question: [
      'Beyazın d ve f piyonları e hattında. f2’nin boşalmasından hangi taşın yararlanabilir?',
      'White’s d- and f-pawns are both on the e-file. Which piece can exploit the empty f2 square?',
    ],
    principle: [
      'Şah çekişi sana bir şey kazandırmalı. h4’ten şah çekerken e4’ü de hedeflersin. Vezir değişimi ise rakibin rok hakkını alır.',
      'Make a check do a second job. Checking from h4 also targets e4. Trading queens instead costs your opponent castling rights.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Çifte hedef', 'Double duty'],
        moves: 'Qh4+ g3 Qxe4+ Qe2 Qxh1',
        notes: [
          [
            'e1 şahı ve e4 piyonu aynı vezirin hedefinde. f2 boş olduğu için şah çekiliyor.',
            'The queen attacks both king on e1 and pawn on e4. The check works because f2 is vacant.',
          ],
          [
            'Beyaz şahın yolunu kapatıp vezire saldırdı. e4’te şah çekerek kaçabilir misin?',
            'White blocks the check and attacks the queen. Can you escape with another check on e4?',
          ],
          [
            'Vezir e4’ten hem şaha hem h1 kalesine saldırdı. g3 sürüşü g2’yi boşaltmıştı.',
            'The queen forks king and rook on h1. The g3 push had cleared g2.',
          ],
          [
            'Beyaz şahı perdeledi. Vezirleri değişirsen fazladan bir kaleyi kaçırırsın.',
            'White shields the king. Trading queens now would miss a rook.',
          ],
          [
            'e4–f3–g2–h1 çaprazını sonuna kadar izledin. Vezirini geri çıkaracak bir yol planla.',
            'Follow e4–f3–g2–h1 all the way. Now plan a way back out for the queen.',
          ],
        ],
        marks: {
          '0': '!',
          '1': '?',
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Vezirleri indir', 'Take the queens off'],
        moves: 'Qxd1+ Kxd1 Nd7',
        notes: [
          [
            'Açılan d hattını kullan. Taşların önünde piyon kalmadığı için vezirler birbirine bakıyor.',
            'Use the open d-file. With both d-pawns gone from it the queens face each other.',
          ],
          [
            'Şah yerinden çıktı. Vezirler yokken bunun bedeli daha küçük ama rok hakkı gitti.',
            'The king moves. With queens off this matters less, but castling is gone.',
          ],
          [
            'At c5’e veya e5’e ulaşabilir. Önce e5 piyonuna saldır.',
            'The knight can head to c5 or e5. Begin by attacking the e5 pawn.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_panov_isolate',
    title: ['Panov · Yalnız piyonun önü', 'Panov · In front of the isolated pawn'],
    setup: 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5',
    question: [
      'Beyazın c ve e piyonları d4’ü savunmaya geri dönebilir mi? Nasıl alırsan d4 kendi piyonlarınla kilitlenmeden hedef olur?',
      'Can either adjacent white pawn ever defend d4 again? Which recapture makes d4 a target without locking it with a pawn?',
    ],
    principle: [
      'İzole piyon, yanında dost piyonu kalmayan piyondur. Önüne at koyduğunda hem sürüşü durdurur hem komşu piyonların saldırısından uzak durursun.',
      'An isolated pawn has no friendly pawn on either adjacent file. A knight in front blocks its advance and cannot be chased by a neighbouring pawn.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Atla abluka', 'Blockade with a knight'],
        moves: 'Nxd5 Bd3 O-O',
        notes: [
          [
            'At d4’ün önüne yerleşiyor. Piyon ileri gidemez ve tam önündeki taşı alamaz.',
            'The knight sits in front of d4. The pawn cannot advance or capture straight ahead.',
          ],
          [
            'Fil h7’ye bakarak tempo yaratıyor. İzole piyonun sağladığı açık yolları küçümseme.',
            'The bishop eyes h7. Respect the open routes that come with the isolated pawn.',
          ],
          [
            'Şah güvende. Sırada ...Nc6 ile d4’e yeni bir saldırgan getirme fikri var.',
            'The king is safe. Next consider adding pressure to d4 with ...Nc6.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Simetrik yapı', 'Symmetric structure'],
        moves: 'exd5 Bd3 O-O',
        notes: [
          [
            'd4’ü sabitledin ama senin d5 piyonunun da komşu piyonu kalmadı.',
            'You fix d4, but your d5 pawn now has no neighbouring pawns either.',
          ],
          [
            'Beyaz filini h7’ye yöneltti. e hattı artık iki tarafa da açık.',
            'White aims at h7. The e-file is now open to both sides.',
          ],
          [
            'Kısa rokla kaleyi etkinleştir. Değişimden önce d5’i kaç taşla savunduğunu say.',
            'Castle to activate the rook. Count the defenders of d5 before exchanging pieces.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_milner',
    title: ['Milner–Barry · Açmazın ardındaki şah', 'Milner–Barry · A king behind the pin'],
    setup: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 Bd3 cxd4 cxd4',
    question: [
      'Beyazın d4 piyonunu at ve vezirle iki kez alabilirsin. İkinci alıştan sonra b5’ten kim şah çeker?',
      'Knight and queen can capture twice on d4. Who can check from b5 after the second capture?',
    ],
    principle: [
      'Bir taşın yer değiştirmesi iki hattı açabilir. d3 fili b5’e gidince hem şah çeker hem d1 vezirinin d4’e yolunu açar.',
      'One move can open two lines. When the d3 bishop goes to b5 it gives check and clears the path from the queen on d1 to d4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Araya önceden gir', 'Block in advance'],
        moves: 'Bd7 O-O Nxd4',
        notes: [
          [
            'b5 ile e8 arasına şimdiden bir taş koy. Bu küçük fark alışın hesabını değiştirir.',
            'Put a piece between b5 and e8 in advance. That small difference changes the calculation.',
          ],
          [
            'Beyaz yine de piyonu bırakıyor. Roktan sonra e1’e kale gelebilir.',
            'White offers the pawn anyway. Castling makes a rook lift to e1 possible.',
          ],
          [
            'Artık d4’ü alabilirsin. Beyazın Ng5 ile f7’ye saldırısını ayrıca hesapla.',
            'You can now take on d4. Still calculate Ng5 against f7.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Bir hamle erken', 'One move too early'],
        moves: 'Nxd4 Nxd4 Qxd4 Bb5+ Bd7 Qxd4',
        notes: [
          [
            'd4’e ilk saldırganını sürdün. Atın c6’dan ayrılması b5–e8 çaprazını açtı.',
            'Your first attacker takes. Leaving c6 opens the b5–e8 diagonal.',
          ],
          ['Beyaz seni vezirle geri almaya çağırıyor.', 'White invites a queen recapture.'],
          [
            'Fazladan piyon var ama vezirin d1’deki rakibinin karşısında.',
            'You have an extra pawn but your queen faces its counterpart on d1.',
          ],
          [
            'Fil hem şah çekiyor hem vezirin önünden çekiliyor. İki tehdidi birden durduramazsın.',
            'The bishop checks and uncovers the queen. You cannot stop both threats.',
          ],
          [
            'Şah kurtuldu ama d hattına müdahale edemedin.',
            'Your king is safe but you could not interfere on the d-file.',
          ],
          [
            'Beyaz veziri aldı. Fil d7’den b5’i alsa bile vezirin bedelini karşılamaz.',
            'White takes the queen. Capturing on b5 from d7 would be little compensation.',
          ],
        ],
        marks: {
          '0': '?',
          '2': '??',
          '3': '!',
        },
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_burn',
    title: ['Burn · Hangi taşla geri almalı?', 'Burn · Which recapture?'],
    setup: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 dxe4 Nxe4 Be7 Bxf6',
    question: [
      'İki yolla f6’yı alabilirsin. Hangisi kısa rok siperini korur, hangisi g hattını açar?',
      'Two pieces can take on f6. Which preserves the kingside shelter and which opens the g-file?',
    ],
    principle: [
      'Şahın gideceği yeri geri alıştan önce seç. Aynı açık hat bir konumda kalene yol, diğerinde şahına saldırı yolu olabilir.',
      'Choose a home for your king before you recapture. The same open file may give your rook activity or expose your king.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Piyonları koru', 'Keep the shelter'],
        moves: 'Bxf6 Nf3 O-O',
        notes: [
          [
            'Fil d4 piyonuna bakıyor. Beyazın e4 atı da filine saldırıyor.',
            'The bishop eyes d4, and White’s e4 knight attacks your bishop.',
          ],
          [
            'Beyaz d4’e destek verip roka yaklaştı. e4 atının f6’yı hâlâ alabildiğini unutma.',
            'White reinforces d4 and prepares to castle. The e4 knight can still take on f6.',
          ],
          [
            'Şah üç piyonun arkasında. Şimdi Nxf6+ gelirse vezirle geri alabilirsin.',
            'Your king has three pawns in front. After Nxf6+ you can recapture with your queen.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Yarı açık hattı kullan', 'Use the semi-open file'],
        moves: 'gxf6 Nf3 b6',
        notes: [
          [
            'İki f piyonunun bedeline e5’i tuttun. g hattında kendi piyonun kalmadı.',
            'You control e5 at the cost of doubled f-pawns. No friendly pawn remains on the g-file.',
          ],
          [
            'At d4’ü destekliyor. Beyazın kısa rok planını takip et.',
            'The knight supports d4. Watch for White castling short.',
          ],
          [
            'c8 filini b7’ye çıkarırsan e4 atına saldırırsın. Şahına karar vermeden bir taş daha geliştir.',
            'Preparing ...Bb7 gives your bishop a target on e4. Develop another piece before committing the king.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_tarrasch',
    title: ['Tarrasch · Aynı piyona iki soru', 'Tarrasch · Two ways to challenge the centre'],
    setup: 'e4 e6 d4 d5 Nd2',
    question: [
      'At c3 yerine d2’ye geldi. Beyazın c piyonu şimdi ne işe yarayabilir? Merkez kapanırsa hangi kanada saldırmalısın?',
      'The knight came to d2 instead of c3. What can White do with the c-pawn now? Which side of the chain should you challenge if the centre closes?',
    ],
    principle: [
      'c3 boşsa Beyaz d4’ü piyonla koruyabilir. ...c5 bunu hemen sınar. ...Nf6 ile e5’i davet edersen geri çekiliş karesini önceden belirle.',
      'With c3 clear White can support d4 with a pawn. Test this at once with ...c5, or plan a retreat before ...Nf6 invites e5.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezi kapat', 'Close the centre'],
        moves: 'Nf6 e5 Nfd7 Bd3 c5',
        notes: [
          [
            'e4’e ikinci saldırı geldi. Atın kovulursa d7’ye gidebilir.',
            'Add a second attack on e4. If chased, your knight can go to d7.',
          ],
          [
            'Beyaz alan alıyor ama e5’i savunmak için d4’e ihtiyaç duyacak.',
            'White gains space but needs d4 to support e5.',
          ],
          [
            'İki atın da d7’ye gidebilir. Saldırı altındaki f6 atını çek, b8 atı c6’ya gidecek.',
            'Both knights could go to d7. Retreat the attacked one and reserve c6 for the other.',
          ],
          ['Beyaz h7’ye bakıyor ve e4 karesini tutuyor.', 'White eyes h7 and controls e4.'],
          [
            'Beyazın saldırısını bekleme. d4’ü yokla, c3 gelirse ...Nc6 ile baskıyı artır.',
            'Do not wait for the kingside attack. Test d4 and meet c3 with more pressure from ...Nc6.',
          ],
        ],
        marks: {
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Hemen değişim iste', 'Seek exchanges now'],
        moves: 'c5 exd5 Qxd5',
        notes: [
          [
            'd4’ü hemen hedefle. e5’e geçmeden de merkezde gerilim kurulabilir.',
            'Target d4 at once. The centre can be tense without a pawn on e5.',
          ],
          [
            'e hattı açılmaya başladı. Hangi taşla alacağın piyon yapını belirler.',
            'The e-file begins to open. Your recapture determines your pawn structure.',
          ],
          [
            'Vezir merkeze çıktı. c3’e at gelmesi şimdilik zor çünkü b1 atı d2’ye gitti. Ngf3 ile gelişimi bekle.',
            'The queen takes centre stage. An immediate Nc3 is unavailable because the b1 knight went to d2. Expect Ngf3.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_winawer',
    title: ['Winawer · g7 zehirli mi?', 'Winawer · Is g7 poisoned?'],
    setup: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Qg4',
    question: [
      'Vezir g7’ye bakıyor. Bu piyonu verirsen kaleni nasıl kurtarırsın? Beyaz vezir uzaklaşınca hangi zinciri parçalarsın?',
      'The queen targets g7. How do you save your rook if you give up that pawn? Which chain can you break while the queen is away?',
    ],
    principle: [
      'Feda hesabına yalnız kaybolan piyonları yazma. Beyaz vezirin merkeze dönmek için harcayacağı zaman ile kendi şahının e8’de kalmasının riskini birlikte tart.',
      'Count more than missing pawns. Weigh the time the white queen needs to return against the danger of leaving your own king on e8.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Siperin arkasına geç', 'Defend by castling'],
        moves: 'O-O Bd3 Nbc6',
        notes: [
          [
            'g7’yi şahınla koru. Bu karar seni Beyazın saldırı yapacağı kanada da götürüyor.',
            'Your king guards g7. It also lands on the wing where White wants to attack.',
          ],
          [
            'Beyaz h7’yi hedef alıyor. Hemen Bxh7+ olursa vezirin g4’ten nasıl katılacağını düşün.',
            'The bishop targets h7. If Bxh7+ comes, calculate how the queen might join from g4.',
          ],
          [
            'b8 atını geliştir. d4’te baskı, Beyazı şah kanadından kuvvet çekmeye zorlayabilir.',
            'Develop the b8 knight. Pressure on d4 can pull white forces away from the kingside.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Merkez karşılığı', 'Central compensation'],
        moves: 'Qc7 Qxg7 Rg8 Qxh7 cxd4',
        notes: [
          [
            'Vezir e5’i hedefliyor. g7’yi almalarına izin veriyorsun, devamı hazırlamadan bu kararı verme.',
            'Your queen eyes e5. You allow the capture on g7, so plan the follow-up before committing.',
          ],
          [
            'Vezir kaleye saldırdı. h8 kalesinin önündeki g8 karesi boş.',
            'The queen attacks your rook. The g8 square next to it is free.',
          ],
          [
            'Kalen veziri kovuyor. g7’deki vezir savunmasız.',
            'The rook gains time by attacking the loose queen on g7.',
          ],
          [
            'Beyaz iki piyon aldı, fakat veziri merkezden uzak.',
            'White has two pawns but the queen is far from the centre.',
          ],
          [
            'c3 alırsa c hattı açılır. c2’deki piyon ve e1 şahı artık hesabın parçası.',
            'If the c3 pawn captures, the c-file opens. Include c2 and the king on e1 in your calculation.',
          ],
        ],
        marks: {
          '0': '!?',
          '4': '!',
        },
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_chatard',
    title: ['Alekhine–Chatard · Açılan kale', 'Alekhine–Chatard · A rook comes alive'],
    setup: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 h4',
    question: [
      'Beyaz filini piyonla korudu. Taşları değişirsen h1 kalesinin önünden hangi piyon ayrılacak?',
      'White has supported the bishop with a pawn. Which pawn leaves the h1 rook’s path if you trade?',
    ],
    principle: [
      'Bir gambiti kabul etmeden rakibin kazanacağı açık hatları belirle. h piyonunu almak kısa rok için güvenli bir hedef bırakmayabilir.',
      'Before accepting a gambit identify the files it opens for your opponent. Winning the h-pawn may make kingside castling unsafe.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezden yanıt', 'Answer in the centre'],
        moves: 'c5 Bxe7 Qxe7',
        notes: [
          [
            'Fil değişimine acele etme. d4’ü hedefleyince e5 piyonunun dayanağını da sorgularsın.',
            'Leave the bishops for now. Targeting d4 challenges the support of e5.',
          ],
          [
            'Beyaz kendi aldı. h piyonu hâlâ h1 kalesinin önünde.',
            'White trades first. The h-pawn still blocks the h1 rook.',
          ],
          [
            'Vezirin e hattına çıktı. b8 atını c6’ya getirerek d4’e bir saldırı daha ekleyebilirsin.',
            'Your queen reaches the e-file. The b8 knight can join the pressure on d4 from c6.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Fedayı kabul et', 'Accept the offer'],
        moves: 'Bxg5 hxg5 Qxg5 Nh3 Qe7',
        notes: [
          [
            'Değişimi sen başlatırsan h4 piyonu g5’e geçebilir.',
            'If you start the trade the h4 pawn can move to g5.',
          ],
          [
            'Kale artık h7’ye bakıyor. Vezirinin g5’e yolu açıldı.',
            'The rook now sees h7. Your queen has a clear path to g5.',
          ],
          [
            'Bir piyon kazandın. Vezirini kovalayacak kanat hamlesini ara.',
            'You have won a pawn. Look for a flank move that chases your queen.',
          ],
          [
            'At tempo ile gelişiyor. Kenardan da bir vezire saldırabilir.',
            'The knight develops with tempo. Even from the rim it can attack a queen.',
          ],
          [
            'Veziri geri al. ...O-O kararından önce h7’ye gelen kuvvetleri say.',
            'Retreat the queen. Count the attackers on h7 before deciding on ...O-O.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_alegambit',
    title: ['Winawer · Araya giren at', 'Winawer · The knight in between'],
    setup: 'e4 e6 d4 d5 Nc3 Bb4 Ne2 dxe4 a3',
    question: [
      'a3 filine saldırdı. c3 atını alınca bu kez Beyaz hangi piyonunu yerinden oynatmak zorunda değil?',
      'The a3 pawn attacks your bishop. If you take on c3, which white pawn no longer has to move?',
    ],
    principle: [
      'Bir varyantın tipik değişimini otomatik oynama. e2 atı c3’te şah tehdidine karşı geri alarak beyazın piyonlarını bozulmaktan kurtarır.',
      'Do not trade on autopilot. The knight on e2 can answer a check by recapturing on c3 without damaging White’s pawn structure.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Fili tut', 'Keep the bishop'],
        moves: 'Be7 Nxe4 Nf6',
        notes: [
          [
            'Fil çiftini koruyorsun. e4 piyonunun geri alınmasını göze al.',
            'Keep the bishop pair at the cost of returning the e4 pawn.',
          ],
          [
            'Beyaz piyonu geri aldı. c3 atı açmazdan çıkmıştı.',
            'White recovers the pawn. The c3 knight was no longer pinned.',
          ],
          [
            'Şimdi atı kovarak geliş. Beyazın iki atının da g3’e gidebildiğini kontrol et.',
            'Develop with an attack on the knight. Notice that both white knights can now reach g3.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Fili değiş', 'Trade the bishop'],
        moves: 'Bxc3+ Nxc3 Nc6',
        notes: [
          [
            'Fil c3’ten d2 üzerinden şah çekiyor. Beyazın iki farklı taşla geri alabileceğine dikkat et.',
            'The bishop checks along c3–d2–e1. White can now recapture with two different pieces.',
          ],
          ['Beyaz b piyonunu tutup e4’e saldırıyor.', 'White keeps the b-pawn in place and attacks e4.'],
          [
            'd4’e saldırarak geliş. e4’teki piyonun ömrü kısa olabilir.',
            'Develop with pressure on d4. Your pawn on e4 may not last long.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_english',
    title: ['İngiliz Saldırısı · Fil de hedef', 'English Attack · Target the bishop'],
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3',
    question: [
      'Beyazın uzun rok, f3 ve g4 hazırlığını biliyorsun. f piyonu henüz yerindeyken hangi kareyi atın için kullanabilirsin?',
      'White plans long castling, f3 and g4. Which square can your knight use before the f-pawn moves?',
    ],
    principle: [
      'Bir plana zamanında karşı çık. Beyaz f3 sürdüğünde g4’ü piyonla tutar. Önce ...Ng4 oynarsan rakibin fili hakkında hemen karar vermesi gerekir.',
      'Challenge a plan while you can. After f3 a pawn guards g4. Playing ...Ng4 first forces White to decide what to do with the bishop.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Filin peşine düş', 'Chase the bishop'],
        moves: 'Ng4 Bg5 h6 Bh4 g5',
        notes: [
          [
            'e3 filine saldır. Beyazın f2 piyonu g3’ü tutuyor ama g4’ü tutmuyor.',
            'Attack the bishop on e3. White’s f2 pawn controls g3 but not g4.',
          ],
          [
            'Fil geri kaçmak yerine e7 piyonunu hedef aldı. e7’yi hemen sürersen d8’deki vezirin açığa çıkabilir.',
            'The bishop counterattacks e7. Pushing that pawn now could expose your queen on d8.',
          ],
          [
            'Sen de fili kovuyorsun. Fil çekilince g4 atının nereden destek alacağını hesapla.',
            'Chase the bishop in turn. After its retreat, calculate how to support the knight on g4.',
          ],
          [
            'Fil g3’e dönebilir ve e7’ye bakmayı sürdürüyor.',
            'The bishop can return to g3 and keeps its eye on e7.',
          ],
          [
            'Fil g3’e giderse ...Bg7 ile uzun çaprazı tutabilirsin. g4 atını hâlâ c8 filin koruyor. İlerleyen piyonlar şahının önünü de açtı.',
            'After Bg3 you can play ...Bg7 along the long diagonal. Your c8 bishop still guards the knight on g4. The cost is a looser kingside.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
      {
        verdict: 'alternative',
        label: ['Merkezden kazan', 'Gain time centrally'],
        moves: 'e5 Nb3 Be6',
        notes: [
          [
            'd4 atını kovarken e5’i d6 ile tutuyorsun. d5 ise rakip at için olası bir karakol.',
            'Chase the d4 knight with a pawn supported by d6. The cost is a possible outpost on d5.',
          ],
          [
            'At geri çekildi. e3 fili uzun rok hazırlığına devam edebilir.',
            'The knight retreats. The e3 bishop can continue its queenside castling plan.',
          ],
          [
            'Filini d5’in savunmasına getir. f3’ten sonra ...Ng4 artık eskisi kadar kolay değil.',
            'Defend d5 with the bishop. Once White plays f3, ...Ng4 will be harder.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_poison',
    title: ['Zehirli piyon · Vezirin dönüş bileti', 'Poisoned Pawn · An exit for the queen'],
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Qb6 Qd2',
    question: [
      'Vezir b2’yi alırsa b1’e kale gelecek. Başka bir taşın yardımına ihtiyaç duymadan nereye kaçabilirsin?',
      'A rook will come to b1 if your queen takes b2. Where can you escape without needing help from another piece?',
    ],
    principle: [
      'Bir kanat piyonu almak sana birden çok vezir hamlesine mal olabilir. Savunmasız piyona bakarken rakibin merkezden e5 veya f5 sürüşünü de hesapla.',
      'Taking a wing pawn can cost several queen moves. When you spot a loose pawn, also calculate White’s e5 or f5 break.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Al ve çık', 'Take and get out'],
        moves: 'Qxb2 Rb1 Qa3',
        notes: [
          [
            'Atı da hedefle. b2’den c3’e bakıyorsun. Vezir d2’den o atı koruyor.',
            'You also attack the knight on c3 from b2. White’s queen defends it from d2.',
          ],
          [
            'Beyazın a1 kalesi b hattını tempo ile işgal etti. b1’i alırsan c3 atı geri alabilir.',
            'The a1 rook gains time on the b-file. Taking on b1 allows the c3 knight to recapture.',
          ],
          [
            'Vezir b hattından çıktı. Piyon öndesin ama iki filin de hâlâ evinde. Sonraki hamlede merkez saldırısı bekle.',
            'The queen leaves the b-file. You are a pawn up but both bishops are still at home. Expect a central attack next.',
          ],
        ],
        marks: {
          '0': '!?',
          '2': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Kaleyi de almak', 'Grabbing the rook too'],
        moves: 'Qxb2 Rb1 Qxb1+ Nxb1',
        notes: [
          [
            'Piyon savunmasız. Kalenin de savunmasız olduğunu varsayma.',
            'The pawn was undefended. Do not assume the rook will be too.',
          ],
          [
            'Şimdi b1’i koruyan kareleri at sıçramasıyla geriye doğru say.',
            'Trace knight jumps backwards from b1 to find its defenders.',
          ],
          [
            'Şah çekerek kale kazandığını sandın. Şah çekiliyor olması veziri dokunulmaz yapmaz.',
            'The rook comes with check. Giving check does not make your queen immune to capture.',
          ],
          [
            'At geri döndü, Beyaz şahını kurtarıp veziri kazandı. Karşılığında yalnız kale ve piyon var.',
            'The knight returns to save the king and win the queen. You received just rook and pawn.',
          ],
        ],
        marks: {
          '2': '??',
        },
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_sozin',
    title: ['Sozin · Bir çaprazın iki ucu', 'Sozin · Both ends of the diagonal'],
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4',
    question: [
      'c4 filinin ucunda f7 var. e piyonunu bir mi iki mi sürmek istersin? Beyazın f5’e at sokabileceğini unutma.',
      'The bishop on c4 points at f7. Would you move your e-pawn one square or two? Remember that a knight might jump to f5.',
    ],
    principle: [
      'Najdorf’ta ...e5 sık görülür ama her dizilişte aynı işi yapmaz. ...e6 ile filin yolunu kesip d5’i tutarsın. ...e5 ile iki kareyi de zayıflatabilirsin.',
      'The usual ...e5 does different work in different setups. With ...e6 you block the bishop and guard d5. Advancing to e5 can weaken both d5 and e6.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Çaprazı kapat', 'Close the diagonal'],
        moves: 'e6 Bb3 b5',
        notes: [
          [
            'f7’ye giden çapraza piyon koy. d5’e gelecek taşı da artık alabilirsin.',
            'Block the route to f7 with a pawn. You can now capture a piece landing on d5.',
          ],
          [
            'Fil ...b5 tehdidinden önce çekildi. Aynı çaprazdan e6’ya bakıyor.',
            'The bishop retreats before ...b5. It still targets e6 along the same diagonal.',
          ],
          [
            'a6 piyonun sürüşü destekliyor. b7’ye fil çıkarıp e4’ü hedeflemek istiyorsun.',
            'Your a6 pawn backs the advance. Plan to put a bishop on b7 against e4.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Atın ileri kaçışı', 'The knight moves forward'],
        moves: 'e5 Nf5 Be6',
        notes: [
          [
            'd4 atına saldırdın ama e6’da artık f5’i denetleyen bir piyonun yok.',
            'You attack the d4 knight but no longer have a pawn on e6 controlling f5.',
          ],
          [
            'Atın g7 ve d6’yı hedeflemesi daha çok hesap yapmanı gerektirir. f7’ye de hâlâ bir fil bakıyor.',
            'The knight targets g7 and d6, giving you more to calculate. A bishop still looks at f7.',
          ],
          [
            'c8 filini araya koyup c4 filine saldır. İki saldırganı birden gözden kaçırma.',
            'Interpose the c8 bishop to challenge the bishop on c4. Keep track of both attackers.',
          ],
        ],
        marks: {
          '0': '?!',
          '1': '!',
        },
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_adams',
    title: ['Adams · Sessiz h3', 'Adams · The quiet h3'],
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h3',
    question: [
      'Rakibin bir kale piyonunu sürdü. Atını g4’e götürebilir misin? Beyazın aynı kareye hangi taşı koyacağını tahmin et.',
      'White has moved a rook pawn. Can you still jump to g4? Predict what White intends to put there.',
    ],
    principle: [
      'Bir kanat hamlesinin savunma ve saldırı taraflarını birlikte oku. h3 hem ...Ng4’ü durdurur hem g4’e piyon sürüşünü destekler.',
      'Read both sides of a flank move. The h3 pawn discourages ...Ng4 while preparing g4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezde alan', 'Space in the centre'],
        moves: 'e5 Nde2 Be6',
        notes: [
          [
            'Atı kovarak oyunun hızını sen belirle. Beyaz hemen g4 süremezse bir hamle kazandın.',
            'Set the pace by chasing the knight. You gain a tempo if White must delay g4.',
          ],
          [
            'd4 atı g3’e gidip f5’i hedefleyebilir. c3 atı ise d5’i tutmaya devam ediyor.',
            'The d4 knight can go to g3 and target f5. The c3 knight keeps control of d5.',
          ],
          [
            'd5’i savunup vezir kanadında taş geliştirdin. At g3’e geçerse f5 sıçrayışını izle.',
            'Develop on the queenside while guarding d5. If the knight reaches g3 watch for a jump to f5.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'mistake',
        label: ['Eski plan işlemez', 'The old plan fails'],
        moves: 'Ng4 hxg4',
        notes: [
          [
            'İngiliz Saldırısı’nda e3’teki fili kovalıyordun. Bu konumda e3 boş, h3 piyonu ise atı alabilir.',
            'In the English Attack this move chased the bishop on e3. Here e3 is empty and the h3 pawn can take your knight.',
          ],
          [
            'Beyaz taşı kazandı. Pek çok konumda işe yarayan hamlenin burada hedefi yok.',
            'White wins a piece. The familiar move had no target this time.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_f4',
    title: ['Amsterdam · e5 sürüşünü tart', 'Amsterdam · Weigh the e5 break'],
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 f4',
    question: [
      'e4 ve f4 yan yana geldi. Beyaz e5 sürdüğünde d6 piyonun alırsa hangi piyon geri alacak? Ve o piyon hangi ata saldıracak?',
      'White has pawns on e4 and f4. If e5 is met by ...dxe5, which pawn can recapture and which knight will it attack?',
    ],
    principle: [
      'Piyon değişimlerini son alışa kadar oyna. e5’e ikinci kez bir beyaz piyon gelebiliyorsa f6 atı hâlâ tehlikede olabilir.',
      'Play each exchange to its last capture. If a second white pawn can arrive on e5, the knight on f6 may still be in danger.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Atı önce kov', 'Chase the knight first'],
        moves: 'e5 Nf3 Nbd7',
        notes: [
          [
            'Beyazın ileri süreceği kareyi kendin aldın. d4 atı kaçmak zorunda kalabilir.',
            'Occupy White’s intended square yourself. The d4 knight may have to retreat.',
          ],
          [
            'At f3’ten e5’e tekrar yükleniyor. Piyonunu d6 koruyor.',
            'The knight renews pressure on e5 from f3. Your d6 pawn defends it.',
          ],
          [
            'e5’e ikinci savunucu ekle. f6 atını yerinde tuttun.',
            'Add a second defender of e5 while keeping the f6 knight in place.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Küçük merkez', 'A compact centre'],
        moves: 'e6 Be2 Qc7',
        notes: [
          [
            'd5’i tutup f8 filinin yolunu aç. e5’i Beyaz sürebilir, bu yüzden merkezdeki gerilim bitmedi.',
            'Cover d5 and free the f8 bishop. White can still push e5, so the tension remains.',
          ],
          [
            'Kısa rok hazırlığı. Beyaz e5’i daha uygun bir ana sakladı.',
            'White prepares to castle and saves e5 for a better moment.',
          ],
          [
            'Yarı açık c hattını kullan. c2 piyonuna giden yolda önce c3 atı var.',
            'Use the semi-open c-file. The c3 knight stands between your queen and the pawn on c2.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_goteborg',
    title: ['Göteborg · Rokla gelen şah', 'Gothenburg · Castling with check'],
    setup:
      'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 h6 Bh4 g5 fxg5 Nfd7 Nxe6 fxe6 Qh5+ Kf8 Bb5',
    question: [
      'Beyaz ikinci taşını da sunuyor. Rok atarsa f1’e kale gelecek. Şahını f hattından çıkarmak için g8’e hangi taşının yolunu açman gerek?',
      'White offers a second piece. Castling would bring a rook to f1. Which piece needs a clear path to g8 to escape the f-file?',
    ],
    principle: [
      'Bir fedayı kabul etmeden önce rakibin şah çekişlerini say. Rok da şah çekebilir. h7’deki kalenin g7’ye yönelmesi, şahın g8’e çıkmasına yardım eder.',
      'Count checks before accepting a sacrifice. Castling can give check too. A rook on h7 controls g7 and helps the king escape to g8.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Yataydan savun', 'Defend along the rank'],
        moves: 'Rh7 O-O+ Kg8',
        notes: [
          [
            'Fil b5’ten d7 atına saldırıyor ama daha büyük tehdit f hattında. Kalen g7’yi yandan tutar ve h8’i boşaltır.',
            'The bishop attacks d7 from b5, but the greater danger is on the f-file. Your rook controls g7 from the side and vacates h8.',
          ],
          [
            'Beyaz rok attı. h1’den gelen kale f hattından şah çekiyor. Araya fil koymak yerine şahı kaçırabilirsin.',
            'White castles. The rook from h1 checks down the f-file. You can move the king away without blocking with the bishop.',
          ],
          [
            'Şah f hattından çıktı. Beyaz g6 ile kaleni kovarsa g7’yi kullanmayı hesapla. Savunma hâlâ hassas.',
            'The king is off the f-file. If g6 attacks your rook, calculate a retreat to g7. The defence is still delicate.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Fili de al', 'Take the bishop too'],
        moves: 'axb5 O-O+ Bf6 gxf6',
        notes: [
          [
            'İkinci taşı da aldın ama f hattındaki şahına bir tempo ayırmadın.',
            'You took a second piece without spending a tempo on king safety.',
          ],
          [
            'Beyaz şahını güvene alırken f hattından şah çekti.',
            'White gets the king to safety while checking down the f-file.',
          ],
          [
            'Fil şahı perdeledi. Şimdi g5 piyonunun hangi taşı alacağına bak.',
            'The bishop shields your king. See what the pawn on g5 can now capture.',
          ],
          [
            'Beyaz fili geri aldı. f6 piyonu f7’ye ilerlerse terfiye tek adım kalacak.',
            'White recovers the bishop. If the pawn reaches f7 it will be one move from promotion.',
          ],
        ],
        marks: {
          '0': '?',
          '1': '!',
        },
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_which',
    title: ['Tartakower · İki piyon, iki açık hat', 'Tartakower · Two pawns, two open files'],
    setup: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Nxf6+',
    question: [
      'Önce şaha yanıt ver. İki alış da f piyonlarını üst üste bindiriyor. Hangisi f8 filini serbest bırakır, hangisi g hattını kaleye açar?',
      'Answer the check. Both captures double the f-pawns. Which one frees the f8 bishop, and which opens the g-file for a rook?',
    ],
    principle: [
      'Bir piyon zayıflığına razı olmadan önce karşılığında açılan hattı ve hangi taşın o hattı kullanacağını belirle. Yalnızca piyonları sayma.',
      'Before accepting a pawn weakness, identify the file you open and the piece that can use it. Counting pawns alone is not enough.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['e hattında kale', 'Rook on the e-file'],
        moves: 'exf6 Bd3 Bd6',
        notes: [
          [
            'Fillerinin yolları açık. e hattı iki tarafın da kalesini çağırıyor.',
            'Both bishops have clear paths. The open e-file invites rooks from either side.',
          ],
          [
            'Fil h7’ye yöneldi. Vezir h5’e gelir ve ikinci kez saldırırsa hazırlıklı ol.',
            'The bishop points at h7. Be ready if the queen joins it from h5.',
          ],
          [
            'f8 boşaldı. Şimdi kısa rok ve ...Re8 ile merkezde etkinlik arayabilirsin.',
            'Clearing f8 prepares castling and ...Re8 to seek activity in the centre.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Bronstein–Larsen', 'Bronstein–Larsen plan'],
        moves: 'gxf6 c3 Bf5',
        notes: [
          [
            'Yarı açık g hattı için şah siperinden bir piyon uzaklaştırdın. e piyonun yerinde kaldı.',
            'You move a pawn away from the king’s shelter for a semi-open g-file. Your e-pawn stays home.',
          ],
          [
            'Beyaz d4’ü piyonla tutuyor. d3’e gelecek filin çaprazını düşün.',
            'White reinforces d4 with a pawn. Consider the diagonal of a future bishop on d3.',
          ],
          [
            'Açık renkli filini zincirin dışında tut. Bd3 gelirse aynı çaprazda değişim teklif etmiş olur.',
            'Keep your light-squared bishop outside the chain. A later Bd3 offers a trade on this diagonal.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    group: 'course_caro_kann',
    id: 'ck_breyer',
    title: ['Breyer · Merkezden çekilirse', 'Breyer · If White holds back'],
    setup: 'e4 c6 d3 d5 Nd2',
    question: [
      'Beyaz d4 sürmedi. d2 atı e4’ü tutuyor. Merkeze uzaktan mı basarsın, yoksa fili önce dışarı mı çıkarırsın?',
      'White has not played d4. The knight on d2 covers e4. Will you target the centre from a distance or develop your other bishop first?',
    ],
    principle: [
      'Beyazın yavaş dizilişini taşlarını düzene koyarak değerlendir. Fianşetto, filini kanat piyonunun arkasından uzun çapraza çıkarmaktır.',
      'Use White’s slower setup to arrange your pieces. A fianchetto develops a bishop onto the long diagonal behind a flank pawn.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Uzun çapraz', 'The long diagonal'],
        moves: 'g6 Ngf3 Bg7 g3 e5',
        notes: [
          [
            'g7 karesini file ayırdın. Atı önce f6’ya koyarsan bu çaprazın önünü kapatır.',
            'Reserve g7 for the bishop. A knight on f6 would block this diagonal.',
          ],
          [
            'İki at da f3’e gidebildiği için g harfi hangisinin oynadığını gösterir. At e5 ve d4’ü tutuyor.',
            'Both knights could reach f3 so the letter g identifies the mover. It guards e5 and d4.',
          ],
          [
            'Fil d4’e bakıyor. e piyonunla alan almaya hazırlan.',
            'The bishop covers d4. Prepare to gain space with your e-pawn.',
          ],
          [
            'Beyaz da uzun çapraz istiyor. g2’den bakınca önce kendi f3 atını görecek.',
            'White also wants a long diagonal, but a bishop on g2 will first see its own knight on f3.',
          ],
          [
            'Merkezde iki piyonun yan yana. g8 atına e7 yolunu bıraktın.',
            'Your central pawns stand side by side. The g8 knight can use e7.',
          ],
        ],
        marks: {},
      },
      {
        verdict: 'alternative',
        label: ['Doğrudan baskı', 'Direct pressure'],
        moves: 'Nf6 Ngf3 Bg4',
        notes: [
          [
            'e4’e bir saldırgan daha ekle. Beyazın d3 piyonu ve d2 atı o kareyi koruyor.',
            'Add pressure to e4. White’s d3 pawn and d2 knight defend it.',
          ],
          [
            'Beyaz iki atı birbirine bağladı, e5’i de denetliyor.',
            'White’s knights protect each other and the new knight controls e5.',
          ],
          [
            'f3 atını vezire bağla. e6 sürmeden önce c8 filini etkinleştirmiş oldun.',
            'Pin the f3 knight to the queen. Your c8 bishop is active before ...e6.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_maccutcheon',
    title: ['McCutcheon · Açmaza açmazla yanıt', 'McCutcheon · Answer a pin with a pin'],
    setup: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Bb4 e5',
    question: [
      'Atın vezirin önünde. Karşıda ise c3 atı şahın önünde. Atını kaçırırsan hangi taşı kaybedersin?',
      'Your knight screens the queen. Across the board, the c3 knight screens the king. What will you lose if you retreat your knight?',
    ],
    principle: [
      'Şaha açmaz ile vezire açmaz aynı değildir. f6 atı yasal olarak oynayabilir ama veziri bırakır. c3 atı ise şahı açıkta bırakamaz.',
      'A pin to the king differs from one to the queen. Your f6 knight can legally move but leaves the queen. The c3 knight may not expose the king.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Karşı tehdit', 'Counterthreat'],
        moves: 'h6 exf6 hxg5 fxg7 Rg8',
        notes: [
          [
            'Atını çekmeden g5 filine saldır. Piyon atını alırsa sen de fili alabilirsin.',
            'Attack the g5 bishop without moving your knight. If a pawn takes your knight, you can take the bishop.',
          ],
          [
            'e5 piyonu atı aldı. Şimdi g7’ye bakıyor ama d8’deki vezire hâlâ perde oluyor.',
            'The e5 pawn takes the knight. It eyes g7 but still screens the queen on d8.',
          ],
          [
            'Fil gitti. g7’deki piyonun alınmasına hazırlıklı ol.',
            'The bishop is gone. Be ready for the capture on g7.',
          ],
          [
            'Beyazın ileri piyonu h8 kalesini tehdit ediyor. Terfi için bir adım kaldı.',
            'White’s pawn attacks the h8 rook and is one step from promotion.',
          ],
          [
            'Kaleyi piyonun tam önüne koy. Böylece hem tehditten çıktın hem terfiyi durdurdun.',
            'Place the rook directly in front of the pawn. You escape the attack and prevent promotion.',
          ],
        ],
        marks: {
          '0': '!',
          '4': '!',
        },
      },
      {
        verdict: 'mistake',
        label: ['Panikle geri çekil', 'Retreat in haste'],
        moves: 'Nfd7 Bxd8',
        notes: [
          [
            'At e5’in saldırısından çıktı ama g5–d8 çaprazında artık hiçbir taş yok.',
            'The knight escapes the e5 pawn, leaving the g5–d8 diagonal completely clear.',
          ],
          [
            'Beyaz veziri aldı. Şimdi b4’ten şah çekmek veziri geri getirmez.',
            'White takes your queen. Checking from c3 with your b4 bishop will not recover it.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    group: 'course_french',
    id: 'fr_chigorin',
    title: ['Chigorin · Neden vezir e2’de?', 'Chigorin · Why a queen on e2?'],
    setup: 'e4 e6 Qe2',
    question: [
      'Beyaz kendi filinin yolunu kapattı. Şimdi ...d5 exd5 olursa e6 piyonun gerçekten geri alabilir mi?',
      'White has blocked a bishop. After ...d5 exd5 can your e6 pawn actually recapture?',
    ],
    principle: [
      'Piyonlar da açmaza girebilir. e4 boşalınca e2 veziri e8 şahına bakar. Aradaki tek taş e6 piyonu olduğunda d5’e çapraz alamaz.',
      'Pawns can be pinned too. Once e4 is clear the queen on e2 looks at the king on e8. A lone pawn on e6 cannot leave the file to take on d5.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Yandan vur', 'Challenge from the wing'],
        moves: 'c5 Nf3 Nc6',
        notes: [
          [
            'd4’ü denetle, e6 piyonunu şimdilik yerinde bırak. Konum Sicilya tipi bir yapıya dönebilir.',
            'Control d4 and leave your e6 pawn in place. The game can take on a Sicilian structure.',
          ],
          [
            'Beyaz d4’ü bir taşla destekledi. e2 veziri hâlâ f1 filinin yolunda.',
            'White supports d4 with a knight. The queen on e2 still blocks the f1 bishop.',
          ],
          [
            'At d4’e baskı ekliyor. d4 gelirse c piyonunla merkez piyonunu değişebilirsin.',
            'The knight adds pressure to d4. If White pushes there, you can exchange your c-pawn for a central pawn.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Vezirinle geri al', 'Recapture with the queen'],
        moves: 'd5 exd5 Qxd5',
        notes: [
          [
            'Merkez fikri hâlâ oynanabilir ama hangi taşla geri alacağına önceden karar ver.',
            'The central break is still playable, but decide which piece will recapture first.',
          ],
          [
            'e hattı açıldı. ...exd5 artık yasal değil, çünkü kendi şahın açıkta kalır.',
            'The e-file opens. Now ...exd5 is illegal because your king would be exposed.',
          ],
          [
            'Vezirle alabilirsin. Nc3 gelirse veziri yeniden oynama bedelini hesaba kat.',
            'The queen can capture. Budget another queen move if Nc3 attacks it.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_alapin',
    title: ['Alapin · c3’teki engel', 'Alapin · A roadblock on c3'],
    setup: 'e4 c5 c3',
    question: [
      'Beyaz d4’ü piyonla destekledi. Ancak b1 atı artık hangi kareye gidemiyor? Vezirini d5’e getirsen hemen kovulabilir mi?',
      'White supports d4 with a pawn. Which square has the b1 knight lost? Can your queen be chased at once if it reaches d5?',
    ],
    principle: [
      'Her vezir çıkışını aynı ölçüyle yargılama. c3’ü rakibin kendi piyonu işgal ediyorsa Nc3 ile tempo kazanamaz. O piyon d4’e geçtiği anda hesabı yenile.',
      'Judge each queen sortie on its own merits. With a white pawn on c3, Nc3 cannot gain time. Recalculate as soon as that pawn moves to d4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezi sorgula', 'Question the centre'],
        moves: 'd5 exd5 Qxd5',
        notes: [
          [
            'Beyaz d4 sürmeden e4’ü hedef al. d hattını açmaya hazırsın.',
            'Attack e4 before White plays d4. You are ready to open the d-file.',
          ],
          [
            'Beyaz e piyonunu senin d piyonunla değişti. c3’teki piyon hâlâ orada.',
            'White trades the e-pawn for your d-pawn. The pawn on c3 has not moved.',
          ],
          [
            'Veziri merkeze yerleştirdin. Beyaz d4 sürerse ...Nf6 ile gelişebilirsin.',
            'Your queen lands in the centre. If White plays d4 you can develop with ...Nf6.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Atı öne çıkar', 'Bring the knight forward'],
        moves: 'Nf6 e5 Nd5',
        notes: [
          [
            'e4’e saldırarak Beyazın piyonunu ilerlemeye davet ediyorsun.',
            'Attack e4 and invite the pawn to advance.',
          ],
          [
            'Atın kovuldu. e5’i destekleyecek d4 sürüşüne dikkat et.',
            'Your knight is chased. Watch for d4 to support e5.',
          ],
          [
            'd5’e yerleşerek c3 piyonunun önünü gözle. c4 ile kovulursan Beyaz artık d4’ü o piyonla destekleyemez.',
            'Centralise on d5. If c4 chases your knight, that pawn will no longer support d4.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    group: 'course_sicilian_najdorf',
    id: 'nj_polugaevsky',
    title: ['Polugaevsky · Önce şah çek', 'Polugaevsky · Check before recapturing'],
    setup: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 b5 e5 dxe5 fxe5',
    question: [
      'f6 atın saldırıda, d8’deki vezirin açmaz hattında. Vezirini öyle bir kareye koy ki e5’ten şah çekebilesin.',
      'Your f6 knight is attacked and your queen is behind it on d8. Where can your queen go to prepare a check from e5?',
    ],
    principle: [
      'Bir taşını bırakacaksan geri alma zincirini önceden kur. ...Qc7 hem veziri açmazdan çıkarır hem e5’ten şah çekerek g5 filini hedef alma fikri yaratır.',
      'Before leaving a piece to be taken, work out how to recover the material. ...Qc7 sidesteps the pin and prepares a check on e5 that attacks the bishop on g5.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Atı alırsa', 'If White takes the knight'],
        moves: 'Qc7 exf6 Qe5+ Be2 Qxg5',
        notes: [
          [
            'Vezir d6 üzerinden e5’i görüyor. Beyazın e piyonu çoktan kayboldu, e hattı şah çekişine hazır.',
            'The queen eyes e5 through d6. White’s original e-pawn is gone, leaving the e-file ready for a check.',
          ],
          [
            'Atı aldılar. Şimdi e5’te bir taş yok ama şah çekişi hâlâ var.',
            'They take the knight. The e5 square is now empty but the check remains.',
          ],
          [
            'e1 şahını ve g5 filini aynı anda hedefle. f5 boş olduğundan yatay açık.',
            'Target king on e1 and bishop on g5 together. The fifth rank is clear through f5.',
          ],
          [
            'Beyaz şahı örttü. Artık kaybettiğin taşı telafi edebilirsin.',
            'White blocks the check. Now you can recover the piece.',
          ],
          [
            'Fil gitti. f6’da hâlâ tehlikeli bir beyaz piyon var, g7’yi unutma.',
            'You recover the bishop. Do not forget g7 while the dangerous white pawn remains on f6.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Şahı perdelerse', 'If White shields the king'],
        moves: 'Qc7 Qe2 Nfd7',
        notes: [
          [
            'Aynı çifte saldırıyı hazırla. Beyazın da bunu görebileceğini hesaba kat.',
            'Prepare the same double attack. Expect White to spot it too.',
          ],
          [
            'Beyaz e hattına vezir koydu. e5 piyonunu savunuyor ve şah çekişini engelliyor.',
            'White interposes the queen on the e-file. It guards the e5 pawn and shields the king.',
          ],
          [
            'Atını şimdi çek. d8 artık boş olduğu için g5 fili vezir kazanamıyor.',
            'Move the knight now. With d8 vacant the g5 bishop cannot win your queen.',
          ],
        ],
        marks: {
          '1': '!',
        },
      },
    ],
  },
];
