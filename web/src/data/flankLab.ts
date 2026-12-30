import type { StudyCard } from './studyCard.ts';

// Cross-references and study order in docs/tr/kanat-dersleri.md.
export const flankLab: StudyCard[] = [
  {
    id: 'qg_accept',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 dxc4',
    title: ['Kabul edilen gambit · Önce hangi taş?', 'Accepted gambit · Which piece first?'],
    question: [
      'Siyahın d piyonu c4’e geldi. Neden onu almadan önce bir at geliştirmek için vaktin var?',
      'Black’s d-pawn landed on c4. Why do you have time to develop a knight before recovering it?',
    ],
    principle: [
      'c4’ü geri almak filini oyuna sokmalı. İki sırayı ayıran soru şu. Siyah ...e5 sürdüğünde o kareyi hangi taşın tutuyor?',
      'Recapturing on c4 should bring your bishop into play. To compare the two move orders, ask which piece controls e5 when Black pushes there.',
    ],
    lines: [
      {
        moves: 'Nf3 Nf6 e3 e6 Bxc4',
        label: ['e5’i denetle', 'Watch e5'],
        verdict: 'main',
        notes: [
          [
            'At d4’ü savunur ve e5’e bakar. Hemen ...e5 gelirse artık atla da alabilirsin.',
            'The knight guards d4 and eyes e5. If Black pushes ...e5 now you can also take with the knight.',
          ],
          [
            'Rakip de e4’ü tutuyor. İki merkez piyonunu yan yana getirmek artık hazırlık ister.',
            'Black controls e4 in return. Building a broad pawn centre now takes preparation.',
          ],
          [
            'Filin f1’den c4’e giden çaprazını açtın. d4’e bir destek daha geldi.',
            'You open the diagonal from f1 to c4 and give d4 another defender.',
          ],
          [
            'Siyah c4’ü savunmaya bir hamle harcamadı. f8 filini çıkarıp rok yapabilecek.',
            'Black spent no time holding c4. The f8 bishop can develop to enable castling.',
          ],
          [
            'Malzeme eşit. Fil f7’ye bakıyor. ...c5 gelince önce d4’e kaç taşın saldırdığını say.',
            'Material is level and your bishop eyes f7. If ...c5 comes, count attacks on d4 first.',
          ],
        ],
      },
      {
        moves: 'e3 e5 Bxc4 exd4 exd4',
        label: ['Önce filin yolunu aç', 'Bishop first'],
        verdict: 'alternative',
        notes: [
          [
            'Aynı geri alışı hazırladın ama atın g1’de. e5’i yalnız d piyonun tutuyor.',
            'You prepare the same recapture with your knight still on g1. Only the d-pawn covers e5.',
          ],
          [
            'Siyah bu fırsatı kullanıp d4’e saldırıyor. f8 filinin de önü açıldı.',
            'Black uses the opportunity to attack d4, opening the f8 bishop’s path too.',
          ],
          [
            'c4’teki piyonu şimdi al. d4’te bir değişim olursa e3 piyonun hazır.',
            'Recover on c4 now. Your e3 pawn is ready for a trade on d4.',
          ],
          [
            'Rakip, d4’ü önce hangi piyonla geri alacağını belirledi.',
            'Black forces a decision about the new occupant of d4.',
          ],
          [
            'Komşu c ve e hatlarında beyaz piyon kalmadı. Bu yalnız piyonu taşlarınla koru, fırsat doğunca d5’e sür.',
            'No white pawns remain on the adjacent c- and e-files. Guard this isolated pawn with pieces and look for a chance to push d5.',
          ],
        ],
      },
    ],
  },
  {
    id: 'qg_pawn',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 dxc4 e3 b5',
    title: ['Fazla piyonu tutarsa · İki yönlü baskı', 'Holding the pawn · Two lines of attack'],
    question: [
      'c4’ü b5 tutuyor. b5’in desteğini koparırken hangi kalelerin karşı karşıya gelebileceğini fark ettin mi?',
      'The b5 pawn protects c4. Which rooks could face each other when you undermine b5?',
    ],
    principle: [
      '...b5’e a4 ile dokun. ...c6 ve ...a6 aynı piyonu savunur. İlki uzun çaprazı, ikincisi a hattını açma tehlikesi taşır.',
      'Challenge ...b5 with a4. Both ...c6 and ...a6 protect the same pawn. The first risks opening the long diagonal, the second the a-file.',
    ],
    lines: [
      {
        moves: 'a4 c6 axb5 cxb5 Qf3',
        label: ['c piyonuyla savunursa', 'The c-pawn defends'],
        verdict: 'main',
        notes: [
          [
            'c4’e bir taş daha getirmek yerine onu destekleyen piyona saldırıyorsun.',
            'Attack the pawn supporting c4 instead of bringing another piece to c4.',
          ],
          [
            'b5 iki aşamada düşebilir. Önce c piyonunun c6’yı terk etmesini sağla.',
            'The attack works in two stages. First lure the c-pawn away from c6.',
          ],
          [
            'Siyah almazsa c6 da tehdit altında. Alırsa f3’ten a8’e kadar çaprazı tara.',
            'Declining leaves c6 attacked. If Black takes, scan from f3 all the way to a8.',
          ],
          [
            'c6 ve b7 artık boş. Köşedeki kaleyi savunmak için araya taş girmek gerekecek.',
            'Both c6 and b7 are empty. Saving the corner rook will require an interposition.',
          ],
          [
            'Vezir kaleye saldırdı. ...Nc6 ile kapatırsa Qxc6+ oynayıp atı kazanırsın. Şahın e8’de olduğunu unutma.',
            'The queen attacks the rook. Against ...Nc6, Qxc6+ wins the knight. Notice the king on e8.',
          ],
        ],
        marks: {
          '0': '!',
          '3': '??',
          '4': '!',
        },
      },
      {
        moves: 'a4 a6 axb5 axb5 Rxa8',
        label: ['a piyonuyla savunursa', 'The a-pawn defends'],
        verdict: 'alternative',
        notes: [
          [
            'Aynı sürüş. Bu kez a1 kalenin önündeki iki piyonu say.',
            'Same push. Count the two pawns blocking your a1 rook this time.',
          ],
          [
            'Siyah a piyonuyla b5’i korudu. a8 kalesinin b8’deki kendi atına takıldığına dikkat et.',
            'Black guards b5 with the a-pawn. The knight on b8 blocks the a8 rook’s escape.',
          ],
          [
            'a hattında tek engel kaldı. Rakip otomatik olarak geri alırsa ne olur?',
            'One obstacle remains on the a-file. What if Black recaptures automatically?',
          ],
          [
            'Son engel de kalktı. Kaleler karşı karşıya ve sıra sende.',
            'The last obstacle disappears. The rooks face each other and it is your turn.',
          ],
          [
            'f1’deki filin henüz oynamadı. Buna rağmen a1’deki kalen oyunu etkiledi.',
            'Your f1 bishop has yet to move, but your a1 rook has already made its presence felt.',
          ],
        ],
        marks: {
          '3': '??',
          '4': '!',
        },
      },
      {
        moves: 'a4 b4 Bxc4',
        label: ['İleri kaçarsa', 'The pawn advances'],
        verdict: 'alternative',
        notes: [
          [
            'b5’i tehdit ederek savunucuyu karar vermeye zorluyorsun.',
            'Threaten b5 and make the defender choose.',
          ],
          [
            'b4’ten c3’e bakar, c4’e değil. Köşedeki kale için bir taktik araman gerekmiyor.',
            'From b4 the pawn controls c3, no longer c4. There is no need to hunt for a rook tactic.',
          ],
          [
            'Fil gelişirken kayıp piyonu geri alıyorsun. b4’teki piyon yüzünden b1 atın için d2’yi düşün.',
            'Develop the bishop and regain the pawn. Consider d2 for your b1 knight because the b4 pawn controls c3.',
          ],
        ],
      },
    ],
  },
  {
    id: 'qg_albin',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 e5 dxe5 d4',
    title: ['Albin · İleri piyonu sökmek', 'Albin · Dislodging the wedge'],
    question: [
      'd4 piyonu c3’ü ve e3’ü tutuyor. Doğal görünen e3 sürüşü rakibe hangi şah çekişini verir?',
      'The d4 pawn controls c3 and e3. Which check becomes troublesome after the natural e3?',
    ],
    principle: [
      'Şah merkezdeyken ...Bb4+ sonrası d2’de hangi taşın duracağını hesapla. Bir piyonu sürmeden önce rakip piyonun geçebileceği ikinci kareye de bak.',
      'With your king in the centre, picture what will stand on d2 after ...Bb4+. Before pushing a pawn, look two steps ahead for the opposing pawn too.',
    ],
    lines: [
      {
        moves: 'Nf3 Nc6 Nbd2',
        label: ['Önce atlar', 'Knights first'],
        verdict: 'main',
        notes: [
          [
            'At hem d4’e saldırıyor hem e5’i koruyor. İleri piyonun dikkatini dağıtmasına izin verme.',
            'The knight attacks d4 while protecting e5. Do not let the advanced pawn distract you from your own.',
          ],
          [
            'Siyah da tek hamleyle d4’ü koruyup e5’e saldırdı.',
            'Black also achieves two things, defending d4 and attacking e5.',
          ],
          [
            'b1 atının c3’e gidememesi sorun değil. d2’den b3’e geçerse d4’ü tekrar hedefler.',
            'The b1 knight need not use c3. From d2 it can reach b3 to attack d4 again.',
          ],
        ],
      },
      {
        moves: 'e3 Bb4+ Bd2 dxe3',
        label: ['Lasker tuzağına giriş', 'Entering the Lasker trap'],
        verdict: 'mistake',
        notes: [
          [
            'd4’ü piyonla sökmek doğal. Önce rakibin zorlayıcı hamlesini ara.',
            'It looks natural to undermine d4 with a pawn. Check Black’s forcing moves first.',
          ],
          [
            'd2 artık boş. Şah çekişiyle seni araya bir taş koymaya zorluyor.',
            'With d2 empty, this check forces you to interpose a piece.',
          ],
          [
            'Filin b4 filine saldırıyor ama şahın arkasında kaldığı için henüz rahatça hareket edemez.',
            'Your bishop attacks b4, but the king behind it restricts its movement.',
          ],
          [
            'Siyah fili bile bile bırakıyor. e3 piyonu hem d2’ye hem f2’ye bakıyor. Sonraki derste önce bu piyonu nasıl durduracağını bul.',
            'Black deliberately leaves the bishop. The e3 pawn attacks d2 and f2. In the next lesson work out how to stop that pawn first.',
          ],
        ],
        marks: {
          '0': '?!',
          '1': '!',
          '3': '!',
        },
      },
    ],
  },
  {
    id: 'qg_lasker',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 e5 dxe5 d4 e3 Bb4+ Bd2 dxe3',
    title: ['Lasker tuzağı · Bir at kadar fark', 'Lasker trap · A knight makes the difference'],
    question: [
      'Rakibin b4 filini alabiliyorsun. Önce siyah piyonun f2’ye gelince hangi taşı, hangi şah çekişiyle alacağını bul.',
      'You can take the bishop on b4. First calculate what the black pawn could capture with check after reaching f2.',
    ],
    principle: [
      'Terfide dört taş seçilebilir. Son yataya ulaşan piyona yalnız vezir gözüyle bakarsan atın şah çekerek kazandırdığı tempoyu kaçırırsın.',
      'There are four promotion choices. Thinking only of a queen makes it easy to overlook the tempo gained by promoting to a knight with check.',
    ],
    lines: [
      {
        moves: 'fxe3 Qh4+ g3 Qe4',
        label: ['Tehdidi söndür', 'Remove the threat'],
        verdict: 'main',
        notes: [
          [
            'f piyonuyla e3’ü temizle. Rok kanadını zayıflattın ama tehlikeli geçer piyon artık yok.',
            'Use the f-pawn to clear e3. Your kingside is weaker, but the dangerous passer is gone.',
          ],
          [
            'f2 boşalınca h4’ten e1’e çapraz açıldı. Şimdi araya korunaklı bir piyon koyabilirsin.',
            'With f2 vacant, h4–e1 opens up. Now you can interpose a protected pawn.',
          ],
          [
            'Hem şahı kapatır hem vezire saldırır. g3’ü h2 piyonu koruyor.',
            'Block the check while attacking the queen. The h2 pawn protects g3.',
          ],
          [
            'Vezir h1 kalesine göz dikti. Nf3 ile çaprazı kapatıp bir taş daha geliştir.',
            'The queen now eyes your h1 rook. Block the diagonal by developing with Nf3.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Bxb4 exf2+ Ke2 fxg1=N+ Rxg1 Bg4+',
        label: ['Filin peşine düşersen', 'Chasing the bishop'],
        verdict: 'mistake',
        notes: [
          [
            'Fili aldın. Şimdi şah çekişlerini sırala. İlk tehdit vezirden gelmiyor.',
            'You win the bishop. List the checks. The first one comes from a pawn.',
          ],
          [
            'Piyon e1’e şah çekiyor. Şahla alırsan ...Qxd1 ile vezir düşer. d hattının boşaldığını fark ettin mi?',
            'The pawn checks e1. Taking with the king allows ...Qxd1, winning the queen. Did you see the d-file clear?',
          ],
          [
            'Şah veziri koruyor gibi görünüyor. g1’e gelecek hangi taş e2’ye şah çekebilir?',
            'The king seems to guard the queen. What piece on g1 would give check on e2?',
          ],
          [
            'Ata terfi! Vezir seçilse Qxd8+ oynayabilirdin. Şimdi önce şahı kurtarman gerekiyor.',
            'A knight! A queen promotion would allow Qxd8+. Now you have to answer the check first.',
          ],
          [
            'Kale atı topladı ama şah hâlâ d1 veziriyle aynı çaprazda. Önce ...Bg4 fikrini hesapla.',
            'The rook collects the knight, but the king still shares a diagonal with the queen on d1. Calculate ...Bg4 first.',
          ],
          [
            'Şiş. Şah çekilince d1’deki veziri fil alacak. Atın şah çekerek kazandığı hamlenin değeri bu.',
            'A skewer. When the king steps away the bishop takes the queen on d1. That is the value of the checking promotion.',
          ],
        ],
        marks: {
          '0': '??',
          '1': '!',
          '3': '!!',
          '4': '?',
          '5': '!',
        },
      },
    ],
  },
  {
    id: 'qg_slav',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4',
    title: ['Slav · c6 neyi değiştirdi?', 'Slav · What changed with c6?'],
    question: [
      'Aynı ...dxc4 alışını gördün. Bu kez Siyah ...b5’i önceden hazırlamış. Piyonu mu, merkezi mi önceleyeceksin?',
      'You recognise ...dxc4, but Black prepared ...b5 in advance. Will you prioritise the pawn or the centre?',
    ],
    principle: [
      'Bir piyonun değerini onu savunmak için gereken hamleler belirler. c6 varken ...b5 destekli. a4’ü hemen oynamakla bekletmenin farkını ölç.',
      'A pawn’s value depends on the time needed to hold it. With c6 already supporting ...b5, compare playing a4 now and waiting.',
    ],
    lines: [
      {
        moves: 'a4 Bf5 e3 e6 Bxc4',
        label: ['Önce b5’i tut', 'Prevent ...b5'],
        verdict: 'main',
        notes: [
          [
            'b5’e hem a4 piyonu hem c3 atı bakıyor. ...b5 gelirse axb5 cxb5 Nxb5 ile zincir çözülür.',
            'Your a4 pawn and c3 knight both cover b5. After ...b5, axb5 cxb5 Nxb5 breaks the chain.',
          ],
          [
            'Siyah piyonu tutmaktan vazgeçip e4’ü denetliyor. Fil dışarı çıktığı için ...e6 da rahat.',
            'Black gives up on holding the pawn and controls e4. With the bishop outside, ...e6 is easy.',
          ],
          [
            'e4’ü zorlamadan f1 filine c4 yolunu açtın.',
            'Give your f1 bishop access to c4 without forcing e4.',
          ],
          [
            'd5 karesini c6 ve e6 piyonları birlikte tutuyor. c4 piyonunu filinle geri aldığında d5’e hemen yerleşemezsin.',
            'The c6 and e6 pawns control d5 together. After your bishop wins back the pawn on c4, it cannot safely land on d5.',
          ],
          [
            'Piyon geri geldi. Şimdi rokla şahı güvene alıp e4’ü hazırlayabilirsin.',
            'The pawn is back. Castle and prepare e4.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'e4 b5 e5 Nd5 a4',
        label: ['Geller gambiti', 'Geller gambit'],
        verdict: 'alternative',
        notes: [
          [
            'Bir piyon karşılığında iki merkez piyonu ve alan istiyorsun. Hemen geri almayı bekleme.',
            'You want two centre pawns and space for the pawn. Do not expect to win it back at once.',
          ],
          [
            'b5’i c6 koruyor. Fil c4’te alırsa ...bxc4 ile fil kaybedersin.',
            'The c6 pawn guards b5. Taking on c4 with your bishop would lose it to ...bxc4.',
          ],
          [
            'Atı tempo ile kovalayıp alan kazandın. Şimdi b5’i hedefleyeceksin.',
            'Gain space and chase the knight with tempo. Next, target b5.',
          ],
          [
            'At bu kez d5’e yerleşti ve c3 atına saldırdı.',
            'The knight lands on d5 and attacks your c3 knight.',
          ],
          [
            'a4’ü şimdi sürmek b5’i engellemiyor, zinciri sökmeye çalışıyor. Siyahın ...e6 ile d5’i güçlendirmesini hesapla.',
            'Now a4 tries to dismantle the chain instead of preventing it. Calculate ...e6 reinforcing d5.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    id: 'qg_bishop',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Bf5',
    title: ['Değişim · Açmaz bozulunca', 'Exchange · When the pin dissolves'],
    question: [
      'c8 fili f5’e çıktı. Vezir f6’da geri alırsa hangi piyon korumasız kalacak?',
      'The c8 bishop came out to f5. If the queen recaptures on f6, which pawn loses its cover?',
    ],
    principle: [
      'Önce değişimden sonraki savunucuları say. Vezir d8’i, at f6’yı terk ederse d5’i tutan kimse kalmıyor.',
      'Count defenders after the exchange. If the queen leaves d8 and the knight leaves f6, nobody guards d5.',
    ],
    lines: [
      {
        moves: 'Bxf6 Qxf6 Nxd5 Qd6 Nc3',
        label: ['Vezirle geri alırsa', 'Queen recaptures'],
        verdict: 'main',
        notes: [
          [
            'Atı değişince d5 bir savunucu kaybetti. Şimdi vezirin yerini izle.',
            'Trading the knight removes one defender of d5. Watch the queen next.',
          ],
          [
            'İkinci savunucu da gitti. Piyonu alırken vezire saldırabilecek taşın hangisi?',
            'The second defender has left too. Which piece can take the pawn while attacking the queen?',
          ],
          [
            'd5’ten f6 ve c7’ye bakıyorsun. c7’de şah ve kale çatalı var.',
            'From d5 you attack f6 and c7. Taking on c7 would fork king and rook.',
          ],
          [
            'Vezir hem c7’yi savundu hem d5 atına saldırdı. Daha fazla malzeme zorlama.',
            'The queen covers c7 and attacks your d5 knight. Do not force further gains.',
          ],
          [
            'At eve döndü. Bir piyon öndesin ama Siyahın iki fili var. Gelişimi ihmal etme.',
            'The knight returns. You are a pawn up, but Black has both bishops. Keep developing.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        moves: 'Bxf6 gxf6 e3',
        label: ['Piyonla geri alırsa', 'Pawn recaptures'],
        verdict: 'alternative',
        notes: [
          [
            'Aynı değişimi bu kez rakibin diğer cevabıyla ölç.',
            'Test the same exchange against Black’s other reply.',
          ],
          [
            'Vezir d8’de kaldı. Şimdi Nxd5? Qxd5 olur. Karşılığında Siyahın f piyonları üst üste bindi.',
            'The queen stays on d8. Now Nxd5? allows Qxd5. Black does have doubled f-pawns in return.',
          ],
          [
            'd4’ü sağlamlaştır. Fil d3’ten çıkınca f5 filini değişip kareleri zayıflatabilirsin.',
            'Reinforce d4. Developing to d3 may let you trade the f5 bishop and weaken its squares.',
          ],
        ],
      },
    ],
  },
  {
    id: 'qg_carlsbad',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 Be7 e3 O-O Bd3 Nbd7 Qc2 Re8',
    title: ['Carlsbad · Atın rotası planını açıklıyor', 'Carlsbad · Your knight reveals the plan'],
    question: [
      'g1 atını nereye koyarsan f piyonu ilerleyebilir? Vezir kanadından oynamak istersen aynı kareyi mi seçersin?',
      'Where could the g1 knight go to keep the f-pawn mobile? Would you choose the same square for queenside play?',
    ],
    principle: [
      'e4 için f3 hazırlığı atın e2’ye gitmesini gerektirir. Vezir kanadında iki piyonla üç piyona saldıracaksan b hattına kale yerleştir.',
      'Preparing e4 with f3 calls for a knight on e2. For a two-against-three minority attack on the queenside, bring a rook to the b-file.',
    ],
    lines: [
      {
        moves: 'Nge2 c6 O-O Nf8 f3',
        label: ['Merkezde genişle', 'Expand in the centre'],
        verdict: 'main',
        notes: [
          [
            'e2’den c3 atını korurken f3’ü boş tutuyorsun. f piyonunun nereye gideceği artık belli.',
            'From e2 the knight guards c3 while leaving f3 free. The f-pawn has a job ahead.',
          ],
          [
            'Siyah d5’i tutuyor. Bu piyon e4’te alış yapabilecek.',
            'Black supports d5. That pawn will be able to capture on e4.',
          ],
          [
            'f piyonunu sürmeden şahını merkezden çıkardın.',
            'Take the king out of the centre before moving the f-pawn.',
          ],
          [
            'At h7’yi korurken g6’ya gitmeye hazırlanıyor. Filin ve vezirin h7’ye baskısı tek başına yeterli değil.',
            'The knight guards h7 and prepares to reach g6. Your queen and bishop battery alone is not enough.',
          ],
          [
            'İleride e4 dxe4 olursa fxe4 ile iki merkez piyonu oluşturabilirsin. Önce ...Nd5 gibi karşı hamlelere bak.',
            'After a future e4 dxe4, fxe4 could give you two centre pawns. Check counters such as ...Nd5 first.',
          ],
        ],
      },
      {
        moves: 'Nf3 c6 O-O Nf8 Rab1',
        label: ['Azınlık hücumu', 'Minority attack'],
        verdict: 'alternative',
        notes: [
          [
            'At e5’i tutuyor. f3 kapandı ama b piyonunun yolu açık.',
            'The knight guards e5. The f-pawn is blocked but your b-pawn can advance.',
          ],
          [
            'İleride b5 sürüp c6 ile değişebilirsen d5’i destekleyen bu piyon kaybolur.',
            'If you can play b5 and trade on c6 later, the pawn supporting d5 disappears.',
          ],
          [
            'Şahın güvende. Kalelerin artık b1’e giden yolu açık.',
            'Your king is safe and both rooks have a path to b1.',
          ],
          [
            'Siyah h7’yi korudu. Oyunu kalabalık olan şah kanadında sürdürmek zorunda değilsin.',
            'Black guards h7. You need not keep playing on the crowded kingside.',
          ],
          [
            'a1 kalesi b piyonunun arkasına geldi. b4 ve b5 ile ...bxc6’ya zorlarsan yeni c6 piyonu geri kalabilir.',
            'The a1 rook backs the b-pawn. If b4 and b5 induce ...bxc6, the new c6 pawn may become backward.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_retake',
    group: 'course_london',
    setup: 'd4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6',
    title: ['Londra · Fil değişimi kime yarar?', 'London · Who benefits from the bishop trade?'],
    question: [
      'Siyah ...Bd6 ile f4 filini istiyor. İki fil de gidecekse hangi tarafın piyon yapısını değiştirmeyi tercih edersin?',
      'Black wants your f4 bishop with ...Bd6. If both bishops leave, whose pawn structure would you prefer to change?',
    ],
    principle: [
      'Kendi h piyonunla geri alabilmek h hattını açar. Rakip almayı reddederse planı zorlama. Kendi şahının hangi kanatta güvende olacağını yeniden değerlendir.',
      'Recapturing with the h-pawn opens the h-file. If Black declines the trade, do not force the plan. Reassess which side will be safe for your king.',
    ],
    lines: [
      {
        moves: 'Bg3 Bxg3 hxg3',
        label: ['Rakip alırsa', 'Let Black take'],
        verdict: 'main',
        notes: [
          [
            'Bu geri çekiliş filini h2 piyonunun korumasına sokar. Takasın nerede yapılacağını sen seçtin.',
            'This retreat puts your bishop under the protection of h2. You chose the site of the exchange.',
          ],
          [
            'Siyah fili değişti. g3’e hangi piyonun yetişebildiğine bak.',
            'Black takes the bishop. See which pawn can reach g3.',
          ],
          [
            'Üst üste binen g piyonlarının bir bedeli var ama h1 kalesi artık h7’ye bakıyor. Kısa rok bu kaleyi f1’e taşır.',
            'Doubled g-pawns are a cost, but your h1 rook now eyes h7. Castling short would relocate that rook to f1.',
          ],
        ],
      },
      {
        moves: 'Bxd6 Qxd6 Ngf3',
        label: ['Sen alırsan', 'Take first'],
        verdict: 'alternative',
        notes: [
          [
            'Fili hemen alıp tempoyu rakibe bırakıyorsun. h piyonun yerinde kalacak.',
            'Exchange at once and let Black choose a recapture. Your h-pawn stays home.',
          ],
          [
            'Vezir gelişirken h2 çaprazını gözetiyor. Önünde artık f4 filin yok.',
            'The queen develops while watching the diagonal to h2. Your f4 bishop no longer blocks it.',
          ],
          [
            'g1 atı h2’yi tutar. İleride e5’e giderse bu görevi kimin devralacağını unutma.',
            'The g1 knight guards h2. Before it jumps to e5, decide who takes over this task.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_knight',
    group: 'course_london',
    setup: 'd4 d5 Bf4 Nf6 e3 e6 Nd2 c5 c3 Nc6 Ngf3 Nh5',
    title: ['Londra · Kenardaki atın açtığı yol', 'London · A knight clears a diagonal'],
    question: [
      '...Nh5 f4’e saldırdı. At f6’yı boşaltırken hangi taşına karşı bir tempo bıraktı?',
      'The knight threatens f4 from h5. In leaving f6, which of Black’s pieces did it expose to a gain of tempo?',
    ],
    principle: [
      'Saldırıya uğrayan taşla geri çekilmeden önce rakibin son hamlesiyle boşalan hattı tara. Burada g5–f6–e7–d8 hattının ucunda vezir var.',
      'Before retreating an attacked piece, scan the line just cleared by your opponent. Here g5–f6–e7–d8 ends at the queen.',
    ],
    lines: [
      {
        moves: 'Bg5 Be7 Bxe7 Qxe7',
        label: ['Vezire dokun', 'Target the queen'],
        verdict: 'main',
        notes: [
          [
            'Fil h5 atından kurtulurken doğrudan vezire saldırır. Filini f3 atı da koruyor.',
            'Escape the h5 knight with a direct attack on the queen. Your f3 knight protects the bishop too.',
          ],
          [
            'Fil araya girdi. Şimdi hangi taşı değiştiğini karşılaştır. h5 atı yerinde kalıyor.',
            'A bishop interposes. Compare the resulting trade. The knight stays on h5.',
          ],
          [
            'Atla değişmek yerine rakibin aynı renkli filini aldın.',
            'You take the opposing bishop of the same colour instead of trading for a knight.',
          ],
          [
            'Vezir geri aldı. Şimdi Ne5 ile merkezi tutarken h5 atının geri dönüş yolunu izle.',
            'The queen recaptures. Now consider Ne5 and watch how the h5 knight might return.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Be5 f6 Bg3',
        label: ['e5 üzerinden dön', 'Retreat via e5'],
        verdict: 'alternative',
        notes: [
          [
            'Fil g7’ye bakıyor ama burada uzun kalamayabilir.',
            'The bishop targets g7 but may not stay here long.',
          ],
          [
            'Siyah f piyonunu sürüp fili kovaladı. e6 piyonunu artık f7 korumuyor.',
            'Black chases the bishop with the f-pawn. The e6 pawn loses the support of f7.',
          ],
          [
            '...Nxg3 gelirse hxg3 ile h hattını açabilirsin. Fakat rakip iki filini korur.',
            'After ...Nxg3 you could open the h-file with hxg3. Black would retain the bishop pair.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    id: 'london_queenside',
    group: 'course_london',
    setup: 'd4 Nf6 Nf3 d5 Bf4 c5 e3 Qb6',
    title: ['Londra · Zehirli b2 piyonu', 'London · The poisoned b2 pawn'],
    question: [
      '...Qb6 geldi ama c3 sürülmedi. Atı c3’e çıkarıp b2’yi bırakırsan vezire karşı hangi şah tehdidini yaratabilirsin?',
      'Black has played ...Qb6 before you played c3. If you develop to c3 and leave b2, which threat to the king can outweigh the attack on your rook?',
    ],
    principle: [
      'c7 boş, çünkü siyah c piyonu c5’e gitti. f4 fili c7’yi koruyorsa b5 atı oradan şah çekebilir. Vezir avına çıkmadan bu koşulları kontrol et.',
      'The c-pawn left c7 for c5. With your f4 bishop guarding c7, a knight on b5 can check from there. Verify these details before hunting the queen.',
    ],
    lines: [
      {
        moves: 'Nc3 Qxb2 Nb5 Na6 Rb1',
        label: ['Piyonu alırsa', 'If the queen takes'],
        verdict: 'main',
        notes: [
          [
            'At b5 yolunu açıyor. b1 de boşaldığı için a1 kalesi vezire saldırabilecek.',
            'The knight prepares to jump to b5. Vacating b1 also gives the a1 rook a route to attack the queen.',
          ],
          [
            'Vezir a1 kalesine saldırdı. Sıradan bir savunma yerine rakip şahın kaçış karelerini say.',
            'The queen attacks a1. Count the king’s escape squares before defending routinely.',
          ],
          [
            'Nc7+ şahı ve a8 kalesini çatala alır. Şimdi Siyah bir hamlesini bu tehdide ayırmalı.',
            'Nc7+ would fork the king and a8 rook. Black needs to spend a move on the threat.',
          ],
          [
            'a6 atı c7’yi tutuyor. Şimdi kaleyi kurtarabilirsin.',
            'The knight on a6 controls c7. Now save the rook.',
          ],
          [
            'Kale kaçarken vezire saldırdı. ...Qxa2 gelirse beyaz atların c7 ve c3 imkânlarını tekrar say.',
            'The rook attacks the queen as it escapes. After ...Qxa2, reconsider the knight jumps to c7 and c3.',
          ],
        ],
        marks: {
          '0': '!?',
          '1': '?!',
          '2': '!',
        },
      },
      {
        moves: 'Qc1 Nc6 c3',
        label: ['Önce piyonu koru', 'Guard the pawn first'],
        verdict: 'alternative',
        notes: [
          [
            'Vezir c1’den b2’yi tutar. c piyonunu oynatmadan savundun ama a1 kalesinin merkez yolu daraldı.',
            'From c1 the queen guards b2. You kept the c-pawn flexible but obstructed the a1 rook’s path towards the centre.',
          ],
          [
            'At d4’e yeni bir saldırgan getiriyor. Rakibin veziri hâlâ b2’ye bakıyor.',
            'The knight adds an attacker on d4. Black’s queen still eyes b2.',
          ],
          [
            'c3 hem d4’ü destekler hem vezirin c2’ye çıkmasına izin verir. b1 atı için d2’yi ayır.',
            'The push supports d4 and gives the queen access to c2. Save d2 for the b1 knight.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_mirror',
    group: 'course_london',
    setup: 'd4 d5 Bf4 Bf5',
    title: ['Londra · Rakip seni taklit ederse', 'London · Breaking the mirror'],
    question: [
      'Rakip de filini piyon zincirinin dışına çıkardı. c8 boşalınca b7’yi hangi hamle sırasıyla hedef yapabilirsin?',
      'Black has also developed outside the pawn chain. With c8 empty, how can you target b7 in stages?',
    ],
    principle: [
      'Kopyalanan hamlelerin sonunda ilk farklı hamle sende. c4’ü seçersen d5’i ve b7’yi aynı anda hedefleyecek bir vezir karesi ara.',
      'After Black copies you, you can change course first. If you play c4, find a square where the queen can pressure d5 and b7.',
    ],
    lines: [
      {
        moves: 'c4 e6 Nc3 c6 Qb3',
        label: ['Vezir Gambiti fikri', 'Borrow from the Queen’s Gambit'],
        verdict: 'main',
        notes: [
          [
            'c piyonun d5’e yüklenirken vezire b3 çaprazını açtı.',
            'The c-pawn pressures d5 and opens the queen’s path to b3.',
          ],
          [
            'Siyah d5’i savundu. b7’ye henüz yardım gelmedi.',
            'Black defends d5. The b7 pawn is still unattended.',
          ],
          [
            'At ikinci kez d5’e saldırır. c piyonunun önüne geçme sorunu yok, piyon çoktan c4’te.',
            'A second attack on d5. Your knight cannot block the c-pawn since it is already on c4.',
          ],
          [
            'Siyah d5’i sağlamlaştırdı ve vezirine b6 yolunu açtı.',
            'Black reinforces d5 and gives the queen a route to b6.',
          ],
          [
            'b7 hemen tehdit altında. c4’teki kendi piyonun değişilirse vezirin d5’i de görecek.',
            'Attack b7 now. If your own c4 pawn leaves the diagonal in an exchange, the queen will also see d5.',
          ],
        ],
      },
      {
        moves: 'e3 e6 Bd3 Bxd3 Qxd3',
        label: ['Merkezi kapalı tut', 'Keep the centre closed'],
        verdict: 'alternative',
        notes: [
          [
            'd4 korunuyor. Hedefin c4 sürmeden f1 filini etkinleştirmek.',
            'Protect d4 and prepare to activate the f1 bishop without c4.',
          ],
          [
            'Rakip yine seni kopyaladı. Bu kez ilk fil değişimini sen önerebilirsin.',
            'Black mirrors you again. You can offer the first bishop trade.',
          ],
          [
            'Fil f5’e bakıyor. Rakip değişirse veziri hangi kareye çıkaracağını düşündün mü?',
            'The bishop targets f5. Where could your queen develop if Black trades?',
          ],
          [
            'Rakip aldı. c piyonu ile geri alırsan aynı hatta iki beyaz piyonun olur.',
            'Black takes. Recapturing with the c-pawn would leave two white pawns on the d-file.',
          ],
          [
            'Vezir d4’ü korurken h7’ye de bakıyor. c piyonun hâlâ c3 veya c4’e gidebilir.',
            'The queen guards d4 and eyes h7. Your c-pawn can still choose c3 or c4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_indian',
    group: 'course_london',
    setup: 'd4 Nf6 Nf3 g6 Bf4 Bg7 e3 d6',
    title: ['Londra · Fianşettoya karşı h3', 'London · Why h3 against a fianchetto?'],
    question: [
      'Siyah filini g7’ye koydu. ...Nh5 geldiğinde kendi filini değiştirmemek için hangi kareyi önceden boşaltabilirsin?',
      'Black has a bishop on g7. Can you clear a retreat now to keep your own bishop after ...Nh5?',
    ],
    principle: [
      'Bir kenar sürüşünün değerini iki şey belirler. Açtığı kaçış karesi ve rakibe merkezde bıraktığın zaman. ...e5 tehdidini her adımda yeniden say.',
      'Judge a flank push by the retreat it creates and the time it gives your opponent in the centre. Reassess ...e5 at each step.',
    ],
    lines: [
      {
        moves: 'h3 O-O Be2',
        label: ['Fil için kapı aç', 'Make a retreat'],
        verdict: 'main',
        notes: [
          [
            'h2 boşaldı. Fil, f4’ten g3 üzerinden h2’ye ulaşır. ...Ng4 karesini de kontrol ediyorsun.',
            'Vacate h2. From f4 the bishop can retreat via g3 to h2. You also cover g4.',
          ],
          [
            'Şah g8’e geçti. Siyah artık merkezi ...e5 ile açmaya daha hazır.',
            'The king reaches g8. Black is better prepared to open the centre with ...e5.',
          ],
          [
            'Fil e2’ye çıktığı için d hattı açılırsa orada hedef olmayacak. Rok yolu da açıldı.',
            'The bishop on e2 clears the way for castling without standing on the d-file as the centre opens.',
          ],
        ],
      },
      {
        moves: 'Be2 O-O O-O',
        label: ['Önce rok', 'Castle first'],
        verdict: 'alternative',
        notes: [
          [
            'Rok için son taşı çıkardın. h2 henüz dolu, bu yüzden ...Nh5 gelirse Bg3 ile değişime izin verebilirsin.',
            'You develop the last piece needed for castling. Since h2 is occupied, meeting ...Nh5 with Bg3 would allow an exchange.',
          ],
          [
            'Siyah da rok yaptı. Şimdi şahların yeri ve merkezin açılma ihtimali birlikte önem taşıyor.',
            'Black castles too. King placement now matters if the centre opens.',
          ],
          [
            'Şah güvene çıktı. Filin için h3’ü daha sonra oynayabilirsin ama rakip ...Nh5 ile senden önce davranabilir.',
            'Your king is safe. You may still play h3 later, though ...Nh5 could come first.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_center',
    group: 'course_london',
    setup: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3 Re8',
    title: ['Londra · e5’e ilk kim yetişecek?', 'London · Who reaches e5 first?'],
    question: [
      'Siyah kalesini e8’e getirdi. Sıradaki hamlen otomatik olarak rok mu? Önce e5 karesine iki tarafın ne koyabileceğini düşün.',
      'Black put a rook on e8. Is castling automatic? First consider what each side might put on e5.',
    ],
    principle: [
      'Rakibin piyon kırışını engellemenin bir yolu hedef kareyi kendi taşınla doldurmak. Rakip değiştirecekse geri alırken hangi piyonunun ilerleyeceğini seç.',
      'One way to stop a pawn break is to occupy its destination. If Black trades, decide which pawn should advance in the recapture.',
    ],
    lines: [
      {
        moves: 'Ne5 Qc7 f4',
        label: ['Atla yerleş', 'Occupy with a knight'],
        verdict: 'main',
        notes: [
          [
            'd4 piyonu atı destekliyor. Siyah artık e piyonunu sürmeden önce bu atı kaldırmalı.',
            'The d4 pawn backs your knight. Black must remove it before the e-pawn can advance to e5.',
          ],
          [
            'Vezir c7’den e5’e bakmak istiyor ama d6’daki kendi fili yolu kapatıyor. O fil e5’te alırsa vezirin yolu açılır.',
            'The queen would like to eye e5 from c7, but its own bishop on d6 blocks it. A bishop capture on e5 would clear that line.',
          ],
          [
            'e5’e ikinci bir piyon desteği ekledin. Bir değişimde fxe5 ile f hattını açma seçeneğin var. Şahın henüz merkezde, bunu da hesaba kat.',
            'Add a second pawn defender to e5. A trade could let you open the f-file with fxe5. Factor in that your king is still in the centre.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'O-O e5 dxe5 Nxe5 Nxe5 Bxe5',
        label: ['Önce rok yaparsan', 'If you castle first'],
        verdict: 'alternative',
        notes: [
          [
            'Şahın güvende ama e5 hâlâ boş. Siyah bu kareyi piyonuyla kullanabilir.',
            'Your king is safe but e5 is still free for Black’s pawn.',
          ],
          [
            'e6’dan gelen piyon d4’e saldırır. e8 kalesi artık arkadan destekliyor.',
            'The pawn from e6 attacks d4 with support from the e8 rook.',
          ],
          [
            'd piyonun merkezden ayrıldı. Hangi siyah taşın d3 filine saldırarak geri alabileceğini bul.',
            'Your d-pawn leaves the centre. Find a black recapture that attacks your bishop on d3.',
          ],
          [
            'c6 atı d3 filini ve f3 atını birden hedef aldı.',
            'The c6 knight attacks both your d3 bishop and your f3 knight.',
          ],
          [
            'Tehdidi değişerek çözdün. Fakat e5’te kalıcı bir at tutamayacaksın.',
            'You resolve the threat by trading. You will no longer have a lasting knight on e5.',
          ],
          [
            'Siyah filini merkeze taşıdı. Artık g3 filin de değişime açık ve e hattı açıldı.',
            'Black centralises the bishop. Your g3 bishop can now be traded too, and the e-file has opened toward e3.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_trap',
    group: 'course_london',
    setup: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Qb3 c4',
    title: ['Londra · Vezir b1’e nasıl döner?', 'London · How does the queen reach b1?'],
    question: [
      'Siyah ...c4 ile b3 vezirine saldırdı. Değişirsen hangi rakip piyon b hattına gelir? Çekilirsen b2’nin nasıl savunulacağını hesapla.',
      'Black advances ...c4 against your queen on b3. If you trade, which pawn comes to the b-file? If you retreat, calculate how to defend b2.',
    ],
    principle: [
      'Veziri geri çekmek bazen kazandığın taşı koruyan tek yoldur. Bu örnekte f5–e4–d3–c2–b1 çaprazı kendi kaleni kurtarıyor.',
      'A long queen retreat can help you keep a piece you just won. Here the f5–e4–d3–c2–b1 diagonal saves your own rook.',
    ],
    lines: [
      {
        moves: 'Qc2 Bf5 Qxf5 Qxb2 Qb1',
        label: ['Fil tempo ararsa', 'If the bishop seeks tempo'],
        verdict: 'main',
        notes: [
          [
            'Vezir c2’ye çekildi. b2’yi korurken f5’e uzanan çaprazda duruyor.',
            'The queen guards b2 from c2 and sits on the diagonal to f5.',
          ],
          [
            'Siyah vezire saldırıp b2’yi boş bırakmanı umuyor. Fili alırsan vezirin geri dönebilir mi?',
            'Black attacks your queen and hopes to lure it away from b2. Can your queen return after taking the bishop?',
          ],
          [
            'Fili aldın. Şimdi aceleyle kaleyi oynama. b1’e kadar geri dönüş yolunu izle.',
            'Take the bishop. Resist the urge to move the rook immediately. Trace the return route to b1.',
          ],
          [
            'Vezir hem a1 kalesine hem c3 piyonuna saldırdı. Kaleni savunurken vezir değişimi öner.',
            'The queen attacks both a1 and c3. Offer a queen trade while protecting your rook.',
          ],
          [
            'b1’den a1’i tutuyor ve b2’ye saldırıyorsun. ...Qxb1+ gelirse Rxb1 ile fazladan fil sende kalır.',
            'From b1 you guard a1 and attack b2. Against ...Qxb1+, Rxb1 leaves you a bishop ahead.',
          ],
        ],
        marks: {
          '1': '?',
          '2': '!',
          '4': '!',
        },
      },
      {
        moves: 'Qxb6 axb6 Ngf3',
        label: ['Vezirler değişirse', 'If queens come off'],
        verdict: 'mistake',
        notes: [
          [
            'Vezirleri değişmek tehlikeyi azaltır gibi görünüyor. Şimdi Siyahın hangi hattı açtığına bak.',
            'Trading queens looks calming. Watch which file Black opens now.',
          ],
          [
            'a hattı a2’ye kadar açıldı. b6 piyonu da ...b5 ile c4’ü destekleyebilir.',
            'The a-file opens all the way to a2. The b6 pawn can support c4 by advancing to b5.',
          ],
          [
            'Gelişime devam ettin ama Siyah ...b5 ve ...b4 ile c3’e saldırabilir. a3 seçeneğini de incele.',
            'You keep developing, but Black can attack c3 via ...b5 and ...b4. Consider a3 as well.',
          ],
        ],
        marks: {
          '0': '?!',
        },
      },
    ],
  },
  {
    id: 'ec_reversed',
    group: 'course_english_catalan',
    setup: 'c4 e5 Nc3 Nf6 g3 d5',
    title: ['Ters Sicilya · Merkez değişimi', 'Reversed Sicilian · Central exchange'],
    question: [
      'Siyah ...d5 ile iki merkez piyonunu yan yana getirdi. Filini g2’ye çıkarırken d5’teki hangi taşı hedef almak istersin?',
      'Black has two pawns side by side after ...d5. Which piece would you like to target on d5 as you develop your bishop to g2?',
    ],
    principle: [
      'Önce d5’te hangi taşın kalacağını hesapla. Taşın arkasındaki b7 piyonunu da izle. c3’te değişim olursa b hattı beyaz kaleye açılabilir.',
      'Calculate which piece will occupy d5. Keep an eye on b7 behind it too. A trade on c3 can open the b-file for your rook.',
    ],
    lines: [
      {
        moves: 'cxd5 Nxd5 Bg2 Nb6 Nf3',
        label: ['At geri çekilirse', 'The knight retreats'],
        verdict: 'main',
        notes: [
          [
            'Kanat piyonunu merkez piyonuyla değiş. Artık d5’te bir taş hedef olabilecek.',
            'Trade a wing pawn for a centre pawn. A piece might now become a target on d5.',
          ],
          [
            'At d5’ten c3’e saldırıyor. b2 piyonun c3’ü koruduğundan atı hemen kaçırmak gerekmez.',
            'The knight attacks c3 from d5. Your b2 pawn guards c3, so you need not retreat at once.',
          ],
          [
            'Fil d5’e ikinci saldırıyı getirdi. Vezir tek başına oradaki atı tutamaz.',
            'The bishop adds a second attack on d5. The queen alone cannot maintain the knight there.',
          ],
          [
            'At b6’ya çekildi. g2 fili artık e4 ve d5 üzerinden c6’yı görüyor.',
            'The knight retreats to b6. Your g2 bishop now sees c6 via e4 and d5.',
          ],
          [
            'At e5’e saldırarak gelişti. f3’te filinin yolunu şimdilik kapatman karşılığında rok hazır.',
            'Develop with an attack on e5. Your knight on f3 temporarily blocks the g2 bishop, but now you can castle.',
          ],
        ],
      },
      {
        moves: 'cxd5 Nxd5 Bg2 Nxc3 bxc3',
        label: ['At değişirse', 'The knight trades'],
        verdict: 'alternative',
        notes: [
          [
            'Aynı merkez değişimini yap. Bu kez rakip atını geri çekmeyecek.',
            'Make the same central trade. This time Black will not retreat the knight.',
          ],
          [
            'd5 atı c3’e saldırdı. Şimdiden b ve d piyonlarının hangisiyle geri alacağını düşün.',
            'The d5 knight attacks c3. Decide in advance whether to recapture with the b- or d-pawn.',
          ],
          [
            'd5’e baskı yaparken uzun çaprazı açıyorsun.',
            'Develop along the long diagonal with pressure on d5.',
          ],
          [
            'Siyah c3’te değişti. d piyonunu merkezde ilerletme imkânını koruyabilirsin.',
            'Black trades on c3. You can preserve the option of a central d-pawn advance.',
          ],
          [
            'Yeni c3 piyonu d4’ü destekliyor. Rb1 ile b7’ye baskı kurmak için artık önünde bir b piyonu yok.',
            'The new c3 pawn supports d4. There is no b-pawn left to obstruct a rook on b1 targeting b7.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ec_four',
    group: 'course_english_catalan',
    setup: 'c4 e5 Nc3 Nf6 Nf3 Nc6',
    title: ['Dört At · Fil gerçekten açmaza mı aldı?', 'Four Knights · Is that really a pin?'],
    question: [
      'Siyah filini b4’e getirmek istiyor. c3 atı oynarsa e1 şahına kadar çaprazda hangi taş kalacak?',
      'Black plans ...Bb4. If your c3 knight moves, which piece will still block the diagonal to your king on e1?',
    ],
    principle: [
      'd2 piyonu yerindeyken c3 atı şaha bağlı değil. d piyonunu sürdüğün an aynı çaprazı tekrar kontrol et.',
      'While your d2 pawn stays home, the knight on c3 is not pinned to the king. Check the same diagonal again when you push that pawn.',
    ],
    lines: [
      {
        moves: 'g3 Bb4 Bg2 O-O O-O',
        label: ['Çaprazı rokla terk et', 'Castle off the diagonal'],
        verdict: 'main',
        notes: [
          [
            'Filin için g2’yi boşalt. c3 atını alırsa iki piyonla da geri alabilirsin.',
            'Clear g2 for your bishop. If Black takes on c3 you can recapture with either pawn.',
          ],
          [
            'Fil c3’e saldırdı ama arada d2 piyonu var. Her fil saldırısı açmaz değildir.',
            'The bishop attacks c3, but d2 remains occupied. A bishop attack need not be a pin.',
          ],
          [
            'f3 atın şimdilik filini kapatıyor. Buradaki ilk kazanç şahı merkezden çıkarabilmek.',
            'Your knight on f3 blocks the bishop for now. The immediate gain is getting your king out of the centre.',
          ],
          [
            'Siyah şahını güvene aldı. ...e4 ile f3 atına saldırma fikrini gözden geçir.',
            'Black secures the king. Check the idea of ...e4 against your f3 knight.',
          ],
          [
            'Şah g1’de. Artık d piyonunu sürmek c3 atını şahına bağlayamaz.',
            'With your king on g1, pushing the d-pawn can no longer pin your c3 knight to the king.',
          ],
        ],
      },
      {
        moves: 'e3 Bb4 Qc2 O-O Nd5',
        label: ['Atı ileri çıkar', 'Jump forward'],
        verdict: 'alternative',
        notes: [
          [
            'e3 piyonu hem d4’ü destekliyor hem f1 filine başka bir yol açıyor.',
            'The e3 pawn supports d4 and gives your f1 bishop another route.',
          ],
          [
            'c3 atı saldırı altında. Onu c2’den vezirle de koruyabilirsin.',
            'The c3 knight is attacked. Your queen can add protection from c2.',
          ],
          [
            'Vezir c3’ü korurken e4 karesine de bakar. ...Bxc3 gelirse piyon yapını bozmadan alabilirsin.',
            'The queen guards c3 and eyes e4. Against ...Bxc3 you can recapture without disturbing your pawns.',
          ],
          [
            'Rakip rok yaptı. Şimdi d2’deki piyonun görevini hatırla.',
            'Black castles. Remember the job of your d2 pawn.',
          ],
          [
            'At d5’ten b4 filine ve f6 atına saldırdı. d2 piyonu şahı örttüğü için bu sıçrama yasal.',
            'From d5 the knight attacks the b4 bishop and f6 knight. The d2 pawn shields your king, making the jump legal.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ec_botvinnik',
    group: 'course_english_catalan',
    setup: 'c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6',
    title: ['Botvinnik · d5’i tutmanın maliyeti', 'Botvinnik · The cost of controlling d5'],
    question: [
      'c4 ve d3 piyonlarının yanına e4 eklediğinde hangi kareyi iki kez tutar, hangi kareyi komşu piyonlarla artık savunamazsın?',
      'If you add e4 to c4 and d3, which square will two pawns guard and which can neighbouring pawns no longer defend?',
    ],
    principle: [
      'c4 ve e4 d5’i tutar ama d4’ü geride bırakır. ...Nd4 geldiğinde onu piyonla kovalayamazsın. At değişimine hazır ol.',
      'Both c4 and e4 control d5, leaving d4 behind. If a knight reaches d4 you cannot chase it with a pawn. Be ready to trade knights.',
    ],
    lines: [
      {
        moves: 'e4 Nge7 Nge2 O-O O-O',
        label: ['Üçgeni tamamla', 'Complete the triangle'],
        verdict: 'main',
        notes: [
          [
            'd3 iki komşu piyonu da destekliyor. g2 filinin önü e4’te kapanıyor ama d5’teki denetimin artıyor.',
            'The d3 pawn supports both neighbours. You block your g2 bishop at e4 but increase control of d5.',
          ],
          [
            'Siyah da atı e7’den geliştirerek f piyonunu serbest bıraktı.',
            'Black develops the knight on e7 to leave the f-pawn mobile.',
          ],
          [
            'g1 atı d4’ü tutarken f4 sürüşünün yolundan çekiliyor. c3 atını d5 için sakla.',
            'The g1 knight covers d4 while keeping the path clear for f4. Save the c3 knight for d5.',
          ],
          [
            'Şah g8’e geçti. ...f5 gelirse e4’ü nasıl koruyacağını şimdiden düşün.',
            'The king reaches g8. Work out how you might meet ...f5 against e4.',
          ],
          [
            'Roktan sonra f4 veya vezir kanadında b4 planını seçebilirsin. Önce ...Nd4’ü kontrol et.',
            'After castling, choose between f4 and queenside play with b4. Check ...Nd4 first.',
          ],
        ],
      },
      {
        moves: 'Nf3 Nge7 O-O',
        label: ['e piyonunu beklet', 'Keep the e-pawn flexible'],
        verdict: 'alternative',
        notes: [
          [
            'f3 atı e5’e saldırıyor. Şimdilik f piyonun ilerleyemez ama e3 ile d4’ü tutabilirsin.',
            'The knight attacks e5. It blocks the f-pawn for now, but e3 can still guard d4.',
          ],
          [
            'Rakip ...f5 için yolu açık bırakıyor. Siyahın planıyla kendi planın artık farklı.',
            'Black leaves room for ...f5. The plans have diverged.',
          ],
          [
            'Şah güvende. İki seçeneği karşılaştır. e4 d5’i güçlendirir, e3 ise d4’ü savunur.',
            'Secure your king. Compare the two choices. The push e4 strengthens d5, while e3 defends d4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ec_sym',
    group: 'course_english_catalan',
    setup: 'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7',
    title: ['Simetrik İngiliz · İlk farklı hamle', 'Symmetrical English · Breaking symmetry'],
    question: [
      'İki taraf da aynı gelişimi seçti. Aynayı merkezde kırmak istersen d4’teki piyonu hangi atla geri alırsın?',
      'Both sides developed identically. If you break the symmetry in the centre, which knight could recapture on d4?',
    ],
    principle: [
      'Piyon kırışını onu destekleyen taş hazırken yap. d4 için f3 atı, b4 için b1 kalesi aynı işi farklı hatlarda görebilir.',
      'Prepare a pawn break by placing a supporting piece first. The f3 knight for d4 and b1 rook for b4 can do similar jobs on different files.',
    ],
    lines: [
      {
        moves: 'Nf3 Nf6 O-O O-O d4',
        label: ['Merkezi aç', 'Open the centre'],
        verdict: 'main',
        notes: [
          [
            'At d4’ü destekliyor. c3 atı d4’e gidemez, çünkü o kare bir çapraz adım uzakta.',
            'Support d4 with your knight. Your c3 knight cannot reach d4 since it is only one diagonal step away.',
          ],
          [
            'Siyah da d5’i tuttu. Hamle sırası neden önemli olacak, birazdan göreceksin.',
            'Black covers d5 too. Soon you will see why the move order matters.',
          ],
          [
            'Önce şahı güvene alıyorsun. Hemen d4 de bir seçenekti.',
            'Choose king safety first. An immediate d4 was an option too.',
          ],
          [
            'Ayna sürdü. Siyah sana merkezi ilk açma hakkını verdi.',
            'The symmetry holds. Black lets you open the centre first.',
          ],
          [
            '...cxd4 gelirse Nxd4 ile hem merkezde durur hem g2 filinin yolunu açarsın.',
            'Against ...cxd4, Nxd4 would occupy the centre and clear the path for the g2 bishop.',
          ],
        ],
      },
      {
        moves: 'a3 e6 Rb1',
        label: ['Kanattan hazırlan', 'Prepare on the flank'],
        verdict: 'alternative',
        notes: [
          [
            'a3 piyonu b4’ü tutuyor ama Siyahın hem c5 piyonu hem c6 atı b4’e bakıyor.',
            'The a3 pawn guards b4, but Black controls it with both the c5 pawn and the c6 knight.',
          ],
          [
            'Siyah d5’i hazırlıyor. Kanatta zaman harcamadan önce merkezdeki tehdidi gör.',
            'Black prepares d5. Notice the central threat before spending time on the flank.',
          ],
          [
            'b4 için ikinci destek. ...Nxb4 axb4 cxb4 olursa şimdi Rxb4 ile geri alabilirsin. Önce ...d5’i de hesapla.',
            'Add a second defender for b4. After a future ...Nxb4 axb4 cxb4 you could now play Rxb4. Calculate ...d5 too.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ec_check',
    group: 'course_english_catalan',
    setup: 'd4 Nf6 c4 e6 g3 d5 Bg2 Bb4+',
    title: ['Katalan · Şah çekişiyle yön değiştirtmek', 'Catalan · A check that redirects a piece'],
    question: [
      'Rakip ...Bb4+ verip geri dönerse hamle mi kaybeder? d2’ye hangi taşını çekmiş olacağını düşün.',
      'Does Black lose time if the bishop retreats after ...Bb4+? Think about which piece will have been drawn to d2.',
    ],
    principle: [
      'Rakibin aynı taşı iki kez oynamasının karşılığında sen hangi kareyi doldurdun? d2’deki fil b1 atının, d2’deki at da c1 filinin yolunu kesebilir.',
      'When your opponent moves the same piece twice, ask which square you had to occupy. A bishop on d2 can obstruct the b1 knight, a knight there can block the c1 bishop.',
    ],
    lines: [
      {
        moves: 'Bd2 Be7 Nf3 O-O O-O',
        label: ['Fil araya girsin', 'Interpose the bishop'],
        verdict: 'main',
        notes: [
          [
            'Şahı kapatıp b4 filine saldırıyorsun. Değişim gelirse vezirin geri alabilir.',
            'Block the check and attack the bishop on b4. Your queen could recapture after a trade.',
          ],
          [
            'Siyah geri döndü ama b1 atının d2 karesi artık dolu. At için c3’ü düşün.',
            'Black retreats but d2 is occupied. Consider c3 for your b1 knight.',
          ],
          [
            'g1 atı d4’ü destekler ve rok yolunu açar. d2’deki filin işi bitti mi, tekrar düşün.',
            'Your g1 knight supports d4 and clears the way to castle. Reassess the bishop on d2.',
          ],
          [
            'Siyah rok yaptı. ...dxc4 gelirse vezirin a4’ten şah çekemeyeceğini unutma.',
            'Black castles. Remember that after ...dxc4, Qa4 would no longer give check.',
          ],
          [
            'Şahını güvene aldın. Gerekirse d2 filini yeniden oynatmanın bedelini gelişim hesabına kat.',
            'Your king is safe. Budget a move in your development plan if the bishop needs to leave d2.',
          ],
        ],
      },
      {
        moves: 'Nd2 O-O Nf3',
        label: ['At araya girsin', 'Interpose the knight'],
        verdict: 'alternative',
        notes: [
          [
            'At hem şahı kapatır hem c4’ü tutar gibi görünüyor. Ama şah e1’deyken at mutlak açmazda.',
            'The knight blocks the check and seems to cover c4. With the king still on e1 the knight is absolutely pinned.',
          ],
          [
            'Siyah rok yaptı ve fili b4’te tuttu. Açmaz hâlâ sürüyor.',
            'Black castles and keeps the bishop on b4. The pin remains.',
          ],
          [
            'f3’e yasal olarak yalnız g1 atı gidebilir. Rok yapınca d2 atının c4’ü savunması gerçek olacak.',
            'Only the g1 knight can legally reach f3. Once you castle, your d2 knight can truly guard c4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ec_catalan',
    group: 'course_english_catalan',
    setup: 'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4',
    title: ['Erken alış · Şah çekerek geri almak', 'Early capture · Recover with check'],
    question: [
      'Rakip rok yapmadan c4’ü aldı. Vezirin hangi kareden aynı anda hem şaha hem piyona bakabilir?',
      'Black took c4 before castling. Where can your queen attack the king and the pawn at once?',
    ],
    principle: [
      'a4’ten şah çekmek için b5, c6 ve d7 boş olmalı, şah e8’de durmalı. Başka bir Katalan dizilişinde bu fikri otomatik olarak uygulama.',
      'Checking from a4 requires empty squares on b5, c6 and d7 and a king on e8. Do not apply this idea automatically in a different Catalan position.',
    ],
    lines: [
      {
        moves: 'Qa4+ Nbd7 Qxc4 c5 Nf3',
        label: ['Hemen geri al', 'Regain it now'],
        verdict: 'main',
        notes: [
          [
            'Vezir a4’ten e8’e çapraz, c4’e yatay bakıyor. Şah çekişi rakibe piyonu savunacak zamanı bırakmıyor.',
            'From a4 your queen looks diagonally at e8 and horizontally at c4. The check denies Black a free move to defend the pawn.',
          ],
          [
            'b8 atı araya girdi. Şimdi c4’ü geri alırken ...Nb6 saldırısını da hesapla.',
            'The b8 knight blocks. Factor in a future ...Nb6 attacking your queen as you recover c4.',
          ],
          [
            'Piyon geri geldi. Vezir d5’i tutuyor fakat rakip atla tempo kazanabilir.',
            'The pawn is back. Your queen controls d5, but Black could gain time by attacking it with a knight.',
          ],
          [
            'Siyah d4’e yüklendi. Vezirini tekrar oynatmadan d4’ü hangi taşın destekleyebilir?',
            'Black attacks d4. Which piece can reinforce it without moving your queen again?',
          ],
          [
            'At d4’ü korudu, rok hazır. ...Nb6 gelirse vezire bir dönüş karesi seç.',
            'The knight guards d4 and prepares castling. Choose a retreat for your queen in case of ...Nb6.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Nf3 a6 O-O Nc6 e3',
        label: ['Gelişime öncelik ver', 'Develop first'],
        verdict: 'alternative',
        notes: [
          [
            'c4’ü bekletip rok hazırladın. Rakibin ...b5 fırsatını hesaba katmalısın.',
            'Prepare to castle before recovering c4. You must allow for Black’s chance to play ...b5.',
          ],
          [
            'Siyah b5’i destekliyor. b5’e bir piyon gelirse a4–e8 çaprazı kapanır.',
            'Black supports b5. A pawn arriving there would block the a4–e8 diagonal.',
          ],
          [
            'Şahın artık merkezde değil. Buna karşılık c4 piyonunu hemen alamadın.',
            'Your king leaves the centre, but the c4 pawn has survived for now.',
          ],
          [
            'c6’ya çıkan at da a4’ten şahı kapatıyor. Önceki dalın koşulları artık yok.',
            'The knight on c6 also blocks a check from a4. The earlier branch no longer applies.',
          ],
          [
            'd4’ü destekle. Vezir kanadında a4 ile ...b5’i durdurma ve b3 ile c4’e saldırma fikirlerini karşılaştır.',
            'Support d4. Compare a4 to discourage ...b5 and b3 to challenge c4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ec_closed',
    group: 'course_english_catalan',
    setup: 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O Nbd7 Qc2 c6',
    title: ['Kapalı Katalan · Uzun çaprazı açmak', 'Closed Catalan · Opening the long diagonal'],
    question: [
      'Siyah c6 ve d5 ile g2 filinin etkisini sınırladı. Hangi at gelişimi e4 sürüşüne yardım eder?',
      'Black limits your g2 bishop with c6 and d5. Which knight development supports an e4 push?',
    ],
    principle: [
      'Rakip sağlam merkezi korursa alan kazanmayı dene. ...dxc4 ile gerilimi çözerse hangi taşla geri alacağını daha e4 sürmeden belirle.',
      'If Black holds the centre, try to gain space. If ...dxc4 releases the tension, know how you would recapture before you push e4.',
    ],
    lines: [
      {
        moves: 'Nbd2 b6 e4 Bb7 e5',
        label: ['e4’ü hazırla', 'Prepare e4'],
        verdict: 'main',
        notes: [
          [
            'b1 atı d2’den hem e4’e hem c4’e bakıyor. f3 atını d4 savunmasından çekmedin.',
            'From d2 the b1 knight eyes e4 and c4. You keep the f3 knight guarding d4.',
          ],
          [
            'Siyah b7’den merkez baskısı hazırlıyor. Fili oraya gelmeden e4’ü sınayabilirsin.',
            'Black plans to pressure the centre from b7. You can test e4 before the bishop gets there.',
          ],
          [
            'Vezir ve d2 atı e4’ü koruyor. ...dxc4 gelirse Nxc4 seçeneğin var.',
            'The queen and d2 knight guard e4. You can meet ...dxc4 with Nxc4.',
          ],
          [
            'Rakip merkezi değiştirmedi. b7 filinin önünde kendi c6 piyonu duruyor.',
            'Black keeps the tension. The bishop on b7 is blocked by its own c6 pawn.',
          ],
          [
            'Atı kovarak alan kazandın. f3 atın ileride çekildiğinde g2 filin d5’e bakacak.',
            'Gain space by driving the knight away. Once your f3 knight moves, the g2 bishop will eye d5.',
          ],
        ],
        marks: {
          '2': '!',
          '4': '!',
        },
      },
      {
        moves: 'b3 b6 Bb2 Bb7 Nc3',
        label: ['İki fili de kanattan çıkar', 'Fianchetto both bishops'],
        verdict: 'alternative',
        notes: [
          [
            'b3 c4’ü piyonla destekler. Rakip ...dxc4 oynarsa bxc4 ile merkezi koruyabilirsin.',
            'Support c4 with a pawn. Against ...dxc4 you could use bxc4 to maintain a central presence.',
          ],
          [
            'Rakip kendi filine b7’yi boşaltıyor. Hangi filin önü önce açılabilir?',
            'Black clears b7 for the bishop. Which bishop might gain an open diagonal first?',
          ],
          [
            'Fil c3 üzerinden d4’ü koruyor. c3’e at getirirsen bu desteğin geçici olarak kesileceğini unutma.',
            'The bishop guards d4 via c3. A knight on c3 would temporarily cut that support.',
          ],
          [
            'Siyahın b7 fili kendi c6 piyonuna takılıyor. ...c5 sürüşü bu yüzden önemli.',
            'Black’s bishop on b7 runs into its own c6 pawn. That makes ...c5 important.',
          ],
          [
            'At d5’e saldırırken b2 filinin önüne geçti. ...dxc4 gelirse b piyonuyla geri almak hâlâ mümkün.',
            'The knight pressures d5 but obstructs your b2 bishop. You can still recapture on c4 with the b-pawn.',
          ],
        ],
      },
    ],
  },
  {
    id: 'qg_cambridge',
    group: 'course_queens_gambit',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 e3 c6 Nf3 Qa5',
    title: ['Cambridge Springs · İki açmaz', 'Cambridge Springs · Two pins'],
    question: [
      'Vezir a5’e geldi. Şimdi f6 atı hâlâ vezire bağlı mı? c3 atının arkasında hangi şah duruyor?',
      'The queen has moved to a5. Is the f6 knight still pinned to her? Whose king stands behind the c3 knight?',
    ],
    principle: [
      'Vezirin her yer değiştirişinde iki hattı incele. Geride bıraktığı hatta bir taş serbest kalabilir, yeni girdiği hatta bir taşın hareketi kısıtlanabilir.',
      'Whenever a queen moves, inspect two lines. A piece on the old line may be free to move, while a piece on the new line may be tied down.',
    ],
    lines: [
      {
        moves: 'Nd2 Bb4 Qc2',
        label: ['Atı araya getir', 'Interpose a knight'],
        verdict: 'main',
        notes: [
          [
            'f3 atını d2’ye çekerek a5–e1 hattına ikinci bir taş yerleştirdin. c3 atı artık hareket edebilir.',
            'Moving the f3 knight to d2 puts a second piece on a5–e1. The c3 knight can now move.',
          ],
          [
            'Fil c3’e ikinci baskıyı ekledi. Atın hareket edebilmesi onu mutlaka oynaman gerektiği anlamına gelmez.',
            'The bishop adds pressure on c3. Having the option to move your knight need not mean using it.',
          ],
          [
            'Vezir c3’e destek oldu. ...dxc4 gelirse d2 atın c4 piyonunu geri alabilir.',
            'The queen guards c3. If ...dxc4 comes, your d2 knight can recover on c4.',
          ],
        ],
      },
      {
        moves: 'cxd5 Nxd5 Qd2',
        label: ['Merkezde değiş', 'Trade in the centre'],
        verdict: 'alternative',
        notes: [
          [
            'd5’te alarak rakibe hangi taşla geri alacağını soruyorsun. f6 atı serbest.',
            'Take on d5 and ask how Black will recapture. The f6 knight is free.',
          ],
          [
            'At d5’ten c3 atına ikinci kez saldırır. Rakibin vezir hamlesi bu sıçramayı hazırlamıştı.',
            'From d5 the knight adds a second attack on c3. Black’s queen move made that jump possible.',
          ],
          [
            'Vezir c3’ü koruyor. ...Nxc3 gelirse Qxc3 Qxc3+ bxc3 ile iki veziri de tahtadan indirebilirsin.',
            'Your queen guards c3. After ...Nxc3 you could trade queens by Qxc3 Qxc3+ bxc3.',
          ],
        ],
      },
    ],
  },
  {
    id: 'london_retreat',
    group: 'course_london',
    setup: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Qb3 c4 Qc2 Bf5 Qxf5 Qxb2',
    title: ['Londra · Aynı kare, farklı taş', 'London · Same square, different piece'],
    question: [
      'b1’e vezir de kale de gelebilir. Her iki durumda ...Qxc3 oynanırsa hangi taş şahının önünde açmaza girer?',
      'Both rook and queen can reach b1. After ...Qxc3, which of your pieces would be pinned to your king?',
    ],
    principle: [
      'Vezirleri değişmek d2’ye gelecek baskıyı keser. Rakip vezir değişiminden kaçınırsa kendi şahını açmazdan kurtarmayı düşün. Bir hamleyi değerlendirirken taşın bir sonraki görevine de bak.',
      'Trading queens prevents pressure on d2. If Black declines the trade, consider getting your king off the line of the pin. Evaluate the piece’s next job as well as the immediate move.',
    ],
    lines: [
      {
        moves: 'Qb1 Qxb1+ Rxb1',
        label: ['Vezirle savun', 'Defend with the queen'],
        verdict: 'main',
        notes: [
          [
            'Vezir hem a1 kalesini savunuyor hem b2’ye saldırıyor. ...Qxc3 gelirse at d2’de açmaza girer ama kalen evinde kalır.',
            'The queen guards the rook on a1 and attacks b2. After ...Qxc3 the knight would be pinned on d2 but the rook would stay home.',
          ],
          [
            'Rakip vezir değişimini kabul edip şah çekti. Şah çekişleri her zaman zaman kazandırmaz.',
            'Black accepts the queen trade with check. Not every check gains time.',
          ],
          [
            'Kale geri alırken b hattına yerleşti. Siyah vezirin d2’yi hedef alma şansı kalmadı.',
            'Your rook recaptures and takes the b-file. The black queen can no longer apply pressure on d2.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Rb1 Qxc3',
        label: ['Kaleyi kaçırırsan', 'If the rook runs'],
        verdict: 'mistake',
        notes: [
          [
            'Vezire saldırmak doğal. Fakat b1 kalesi d2’yi savunmak için ne kadar yol kat etmek zorunda?',
            'Attacking the queen looks natural. How far would a rook on b1 have to travel to defend d2?',
          ],
          [
            'Vezir c3 piyonunu aldı. d2 atın şaha bağlı, ...Ne4 baskıyı artırabilir. Siyahın fil karşılığında iki piyonu ve saldırısı var.',
            'The queen collects a pawn. Your d2 knight is pinned to the king and ...Ne4 could add pressure. Black has two pawns for the bishop as well as an attack.',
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
    id: 'ec_bot_jump',
    group: 'course_english_catalan',
    setup: 'c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6 e4 Nge7 Nge2 O-O O-O Nd4',
    title: ['Botvinnik · At d4’e yerleştiğinde', 'Botvinnik · When a knight lands on d4'],
    question: [
      'Artık komşu piyonların d4’e saldıramıyor. e2 atıyla değişirsen c3’teki diğer atın hangi kareyi kullanacak?',
      'Your adjacent pawns can no longer attack d4. If you trade with the e2 knight, which square could your other knight use?',
    ],
    principle: [
      'Kuvvetli bir atı değişmek hesaplamanın yarısıdır. Geri alan piyonun saldırdığı kareye bak. Kaçış yerini boşaltan taş bazen tam da değiştirdiğin attır.',
      'Removing a strong knight is only half the calculation. Check where the recapturing pawn attacks. The knight you traded away may have just cleared a retreat.',
    ],
    lines: [
      {
        moves: 'Nxd4 exd4 Ne2',
        label: ['Atların nöbet değişimi', 'Knights change shifts'],
        verdict: 'main',
        notes: [
          [
            'e2 atını vererek d4’teki atı kaldırdın. e2 karesi diğer atın için boşaldı.',
            'The e2 knight removes the intruder on d4, freeing e2 for the other knight.',
          ],
          [
            'e5’ten gelen piyon şimdi c3’e saldırıyor. g7 filinin d4’ü desteklediğine dikkat et.',
            'The pawn from e5 attacks c3. Notice how the g7 bishop now supports d4.',
          ],
          [
            'At e2’den d4’ü gözetiyor. İleride f4’e sıçrarsa aynı piyona baskı yapmayı sürdürür.',
            'From e2 the knight eyes d4. A later jump to f4 would keep pressure on the same pawn.',
          ],
        ],
      },
      {
        moves: 'Be3 c6 Qd2',
        label: ['Fille baskı kur', 'Add a bishop'],
        verdict: 'alternative',
        notes: [
          [
            'Fil d4’e ikinci saldırıyı getiriyor. Ancak e5 piyonu hâlâ o atı destekliyor.',
            'The bishop adds a second attack on d4. The e5 pawn still supports the knight.',
          ],
          [
            'Siyah c6 ile d5’i tutup ...d5 için hazırlık yaptı. Artık yalnız d4’e odaklanamazsın.',
            'Black covers d5 with ...c6 and prepares a central push. You cannot focus solely on d4 now.',
          ],
          [
            'Vezir e3 filinin arkasında. Bh6 ile g7 filini değiştirmeyi düşünürken önce rakibin merkezdeki seçeneklerini hesapla.',
            'Your queen stands behind the e3 bishop. Before planning Bh6 to trade off the g7 bishop, calculate Black’s central options.',
          ],
        ],
      },
    ],
  },
];
