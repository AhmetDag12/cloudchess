import type { StudyCard } from './studyCard.ts';

// Teaching order and references in docs/tr/kanat-dersleri.md.
export const flankFinish: StudyCard[] = [
  {
    group: 'course_queens_gambit',
    id: 'qg_chigorin',
    setup: 'd4 d5 c4 Nc6',
    title: ['Çigorin · Piyonun arkasındaki at', 'Chigorin · The knight behind the pawn'],
    lines: [
      {
        verdict: 'main',
        label: ['Veziri karşıla', 'Meet the queen'],
        moves: 'cxd5 Qxd5 e3 e5 Nc3',
        notes: [
          [
            'At d5’i korumuyor. Şimdi vezirin çıkmasını bekle.',
            'The knight does not defend d5. Expect the queen to come out.',
          ],
          [
            'Vezir d4’ü hedef alıyor. Hemen kovmadan önce kendi piyonunu düşün.',
            'The queen targets d4. Check your own pawn before chasing her.',
          ],
          ['d4’ü korurken f1 filini serbest bırak.', 'Guard d4 and free the f1 bishop.'],
          [
            'c6 atının e5’e verdiği destek işte burada işe yarıyor.',
            'Now the knight on c6 puts its control of e5 to work.',
          ],
          [
            'Vezire saldırarak geliş. Siyahın piyon alacağı hamleyi sen belirledin.',
            'Develop with an attack on the queen. Black must address that threat before grabbing anything.',
          ],
        ],
        marks: {
          '4': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Önce at', 'Knight first'],
        moves: 'Nf3 Bg4 cxd5 Bxf3 gxf3',
        notes: [
          [
            'd4’ü tut. Rakip fil g4’e gelse bu atı nasıl savunacağını düşün.',
            'Guard d4. How would you cope with a bishop coming to g4?',
          ],
          [
            'At artık veziri örtüyor. Siyah onu değişirse piyonların bozulabilir.',
            'The knight shields your queen. A trade could damage your pawns.',
          ],
          [
            'Filin kararını beklemeden d5 piyonunu aldın.',
            'You take d5 without waiting for the bishop to decide.',
          ],
          [
            'Siyah kendi piyonunu geri almadan önce taşları değiştiriyor.',
            'Black trades pieces before recovering the pawn.',
          ],
          [
            'f piyonların üst üste geldi ama iki filin kaldı. g hattına kale getirme fikrini sakla.',
            'Your f-pawns are doubled but you have both bishops. Remember the open g-file for a rook.',
          ],
        ],
      },
    ],
    question: [
      'Siyah c piyonunun önüne at koydu. d5’te değişirsen hangi siyah taş hemen geri alabilir?',
      'Black put a knight in front of the c-pawn. Which black piece can recapture if you exchange on d5?',
    ],
    principle: [
      'c6 atı ...c6 desteğini engeller ama e5’i tutar. Siyahın bu takasını iki farklı merkezde sınayabilirsin.',
      'The knight blocks ...c6 but controls e5. Test that trade-off in two different centres.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_baltic',
    setup: 'd4 d5 c4 Bf5',
    title: ['Baltık · Şah çekerek geri al', 'Baltic · Check before recapturing'],
    lines: [
      {
        verdict: 'main',
        label: ['Ara şah', 'An in-between check'],
        moves: 'cxd5 Bxb1 Qa4+ c6 Rxb1',
        notes: [
          [
            'd5’te aldın. Vezirin c2 ve b3 üzerinden a4’e gidebilir.',
            'Take on d5. Your queen can reach a4 through c2 and b3.',
          ],
          [
            'Fil atı aldı. Ne kale ne de vezir b1’de almak için acele etmeli.',
            'The bishop takes your knight. Neither rook nor queen needs to rush to b1.',
          ],
          [
            'a4–e8 çaprazında d7 boş. İlk hamlede yürüyen d piyonunun bıraktığı kareyi kullandın.',
            'The d7 square on the a4–e8 diagonal is empty. Use the square Black’s d-pawn vacated on move one.',
          ],
          [
            'Siyah vezire yol açan c piyonunu kullanarak araya girdi.',
            'Black blocks with the c-pawn, clearing a route for the queen.',
          ],
          [
            'Kale ile al. Vezirin hâlâ a4’ten c6 piyonuna baskı yapıyor.',
            'Recapture with the rook. Your queen still pressures c6 from a4.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['İki piyon hedefte', 'Two pawn targets'],
        moves: 'Nc3 e6 Qb3',
        notes: [
          [
            'At d5’e saldırıyor. b1’deki hedefi de kaldırdı.',
            'Attack d5 and vacate the bishop’s target on b1.',
          ],
          ['Siyah d5’i takviye etti ama b7’ye bakmıyor.', 'Black reinforces d5 but is neglecting b7.'],
          [
            'Fil c8’den uzaklaşınca b7 savunmasız kaldı. Almadan önce ...Nc6 ile d4’e karşı saldırıyı hesapla.',
            'The bishop left c8 and b7 is loose. Before taking, calculate counterplay against d4 with ...Nc6.',
          ],
        ],
      },
    ],
    question: [
      'f5 fili b1 atını görüyor. İlk iki sürüşten sonra vezirin a4’ten ne yapabilir?',
      'The bishop on f5 sees b1. After your first two pawn moves what can the queen do from a4?',
    ],
    principle: [
      'Bir taşın alınması hemen geri alma zorunluluğu doğurmaz. Önce şah çekişiyle rakibin piyon yapısını değiştirebilir misin?',
      'A capture need not be answered immediately. Can you first change the opposing pawn structure with check?',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_tarrasch',
    setup: 'd4 d5 c4 e6 Nc3 c5',
    title: ['Tarrasch · İzole piyona acele etme', 'Tarrasch · No rush to isolate'],
    lines: [
      {
        verdict: 'main',
        label: ['Uzaktan baskı', 'Long-range pressure'],
        moves: 'cxd5 exd5 Nf3 Nc6 g3',
        notes: [
          [
            'e6 piyonunu d5’e çekerek merkezin şeklini değiştir.',
            'Invite the e6 pawn to d5 and reshape the centre.',
          ],
          [
            'Siyahın c5 piyonu d4’e, d5 piyonu c4’e bakıyor.',
            'Black’s c5 pawn eyes d4 and the d5 pawn covers c4.',
          ],
          ['At d4’e ikinci bir dayanak getiriyor.', 'The knight gives d4 another defender.'],
          ['Siyah da d4’e bir at daha yöneltti.', 'Black brings the knight to bear on d4.'],
          [
            'Filini g2’ye hazırla. f3 atı çekildiğinde fil d5’e ulaşacak.',
            'Prepare Bg2. Once the f3 knight moves, the bishop will see d5.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Geçici piyon kazancı', 'A temporary pawn'],
        moves: 'cxd5 exd5 Nf3 Nc6 dxc5 d4 Ne4',
        notes: [
          ['Aynı değişimle başla.', 'Start with the same exchange.'],
          [
            'd5 piyonunu yalnız bırakma fırsatını gördün.',
            'You spot a chance to isolate the pawn on d5.',
          ],
          [
            'd4’ü koruyan atın c3’teki arkadaşına da ihtiyacı var.',
            'Your knight guards d4, but watch the fate of its partner on c3.',
          ],
          ['Siyah d4’ü bir kez daha kontrol etti.', 'Black adds control of d4.'],
          [
            'Şimdi d5 yalnız. Ancak önündeki kareyi de boşalttın.',
            'Now d5 is isolated, but the square in front is free too.',
          ],
          [
            'Piyon ilerleyip c3 atına saldırdı. Siyah gelişmek için zaman bulacak.',
            'The pawn advances with an attack on c3. Black gains time to develop.',
          ],
          [
            'Atı kurtardın. f8 filinin c5 piyonunu alarak çıkabileceğini unutma.',
            'Save the knight. The f8 bishop may now develop by recapturing on c5.',
          ],
        ],
        marks: {
          '5': '!',
        },
      },
    ],
    question: [
      'Siyahın c ve d piyonları yan yana. Hemen birini alırsan diğeri hangi taşına saldırarak ilerler?',
      'Black’s c- and d-pawns stand together. If you take one now, which piece can the other chase?',
    ],
    principle: [
      'Yalnız kalan piyon durursa hedef olur. İleri yürüyerek tempo kazanabiliyorsa önce önündeki kareyi tut.',
      'An isolated pawn is a target if it stays put. Control its advance before allowing it to gain time.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_semi',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 cxd5 Nxd5',
    title: ['Yarı Tarrasch · Atla geri alınca', 'Semi-Tarrasch · A knight recaptures'],
    lines: [
      {
        verdict: 'main',
        label: ['Merkez çifti', 'Central pair'],
        moves: 'e4 Nxc3 bxc3 c5 Nf3',
        notes: [
          [
            'd5 atını kovarken d4 ve e4’ü yan yana getir.',
            'Drive the knight off d5 and build a pawn pair on d4 and e4.',
          ],
          ['Siyah geri çekilmek yerine atları değişti.', 'Black trades knights instead of retreating.'],
          [
            'c piyonun daha önce değişildi. Bu yüzden c3’te çift piyon yok.',
            'Your original c-pawn was exchanged. This recapture leaves no doubled pawns.',
          ],
          ['d4’e hemen saldırı geldi.', 'Black hits d4 at once.'],
          [
            'c3 piyonu ile at d4’ü birlikte savunuyor. ...cxd4 gelirse c piyonuyla almayı hesapla.',
            'Knight and pawn defend d4 together. Calculate a pawn recapture after ...cxd4.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Sahte şah', 'An apparent check'],
        moves: 'e4 Nxc3 bxc3 Bb4 cxb4',
        notes: [
          ['Atı aynı şekilde sorgula.', 'Challenge the knight again.'],
          ['Açılan b hattını takip et.', 'Watch the b-file opening up.'],
          ['Şimdi c3’te bir piyon olduğunu aklında tut.', 'Keep the new pawn on c3 in mind.'],
          [
            'Fil şah çekmiyor. b4–c3–d2–e1 hattını say.',
            'The bishop gives no check. Trace b4–c3–d2–e1.',
          ],
          [
            'Açmazdaki piyon çapraz boyunca ilerleyip onu bağlayan fili alabilir. Şahın güvende.',
            'The pinned pawn can move along the pin to capture the bishop itself. Your king is safe.',
          ],
        ],
        marks: {
          '3': '??',
          '4': '!',
        },
      },
    ],
    question: [
      'd5’te bir piyon yerine at var. Merkezde hangi sürüşü tempoyla yapabilirsin?',
      'A knight occupies d5 in place of a pawn. Which central advance comes with tempo?',
    ],
    principle: [
      'c3’te geri alan piyon d4’ü destekler ve şaha giden çaprazı kapatır. İkinci görevini bir fil hamlesiyle sına.',
      'The pawn recapturing on c3 guards d4 and blocks a diagonal to your king. Test the second job against a bishop move.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_vienna',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 Nf3 dxc4',
    title: ['Viyana · e4 için risk hesabı', 'Vienna · The price of e4'],
    lines: [
      {
        verdict: 'main',
        label: ['Karşı açmaz', 'Counterpin'],
        moves: 'e4 Bb4 Bg5 c5 Bxc4',
        notes: [
          [
            'Siyahın c4 piyonunu hemen geri almadan merkezde alan kazan.',
            'Take central space before recovering the pawn.',
          ],
          [
            'At şaha bağlandı. f6 atı şimdi e4’ü gözlüyor.',
            'The knight is pinned to the king. The f6 knight eyes e4.',
          ],
          [
            'Sen de f6 atını vezire bağla. ...Nxe4 alışı artık vezirin güvenliğine bağlı.',
            'Pin the f6 knight to the queen. ...Nxe4 now depends on the queen’s safety.',
          ],
          [
            'Siyah baskıyı d4’e çevirdi. Merkez açılabilir.',
            'Black shifts pressure to d4. The centre may open.',
          ],
          [
            'Fili geliştirerek piyonu geri aldın. Artık kısa roka hazırsın.',
            'Develop with a recapture. Short castling is now possible.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Sağlam geri alış', 'Solid recovery'],
        moves: 'e3 a6 Bxc4',
        notes: [
          [
            'd4’ü piyonla destekle ve f1 filini c4’e yönelt.',
            'Reinforce d4 and aim the f1 bishop at c4.',
          ],
          ['...b5 ile c4’ü tutma hazırlığı var.', 'Black prepares ...b5 to hold c4.'],
          [
            'Piyonu şimdi al. ...b5 gelirken fil için b3 veya d3’ü hesapla.',
            'Take now. Weigh b3 and d3 for the bishop if ...b5 follows.',
          ],
        ],
      },
    ],
    question: [
      'Siyah d5’i boşalttı. Beyazın e4 sürüşü artık mümkün. c3 atı açmaza girerse e4’ü nasıl savunursun?',
      'Black vacated d5. White can now advance e4. How will you defend it if the c3 knight is pinned?',
    ],
    principle: [
      'Bir açmaza karşı başka bir açmaz kurabilirsin. En keskin dalda hangi atın hangi veziri örttüğünü söyle.',
      'One pin can answer another. In the sharp line identify which knight shields the queen.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_laskerde',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 Ne4',
    title: ['Lasker savunması · Değişim sırası', 'Lasker defence · Order of exchanges'],
    lines: [
      {
        verdict: 'main',
        label: ['Fille başla', 'Bishop first'],
        moves: 'Bxe7 Qxe7 Qc2',
        notes: [
          [
            'f6 boşaldı. h4 filin artık e7’deki fili görebiliyor.',
            'With f6 clear, the bishop on h4 can see its counterpart on e7.',
          ],
          [
            'Siyah veziri e hattına geldi. At hâlâ e4’te.',
            'Black’s queen comes to the e-file. The knight remains on e4.',
          ],
          [
            'Vezir e4’e bakarken c3 atına da destek oluyor.',
            'The queen pressures e4 while supporting your c3 knight.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Atla başla', 'Knight first'],
        moves: 'Nxe4 dxe4 Bxe7 Qxe7 Nd2',
        notes: [
          [
            'Önce atları değişirsen d5 piyonu e4’e gelebilir.',
            'A knight trade first allows the d5 pawn to reach e4.',
          ],
          [
            'Piyon f3 atını kovalıyor. Yine de arada bir alışın var.',
            'The pawn chases your f3 knight. You still have an in-between capture.',
          ],
          ['Filini değişerek siyah vezire saldır.', 'Trade your bishop with an attack on the queen.'],
          ['Siyah geri aldı. f3 atına dön.', 'Black recaptures. Remember the f3 knight.'],
          [
            'Atı kurtarırken e4 piyonuna yeniden baskı kur.',
            'Save the knight and attack the e4 pawn again.',
          ],
        ],
      },
    ],
    question: [
      'e4 atı c3’teki ata ve h4’teki file saldırıyor. Bu iki hedeften hangisini önce hareket ettirirsin?',
      'The knight on e4 attacks your c3 knight and h4 bishop. Which target moves first?',
    ],
    principle: [
      'Taşlar kaybolduğunda geride kalan piyonları say. Aynı iki değişimin sırası d5 piyonunu e4’e getirebilir.',
      'Count the pawns left after the trades. Reversing the order can bring the d5 pawn to e4.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_tarta',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4 b6',
    title: ['Tartakower · Büyük çapraz açılmadan', 'Tartakower · Before the diagonal opens'],
    lines: [
      {
        verdict: 'main',
        label: ['Atı yerinden çıkar', 'Dislodge the knight'],
        moves: 'cxd5 Nxd5 Bxe7 Qxe7 Nxd5',
        notes: [
          [
            'Siyahın d5’i hangi taşla tutacağına karar vermesini sağla.',
            'Ask Black to choose a recapturing piece.',
          ],
          [
            'At f6’dan ayrıldı. e7 hedefin artık açık.',
            'The knight vacates f6, exposing the bishop on e7.',
          ],
          [
            'Filini değişerek veziri d8’den uzaklaştır.',
            'Trade bishops to draw the queen away from d8.',
          ],
          ['Vezir artık d hattından d5’e bakmıyor.', 'The queen no longer looks down the d-file at d5.'],
          [
            'Atları da değiş. ...exd5 gelirse c hattı ve d5 hedefiyle bir plan kur.',
            'Trade knights too. After ...exd5 build a plan around the c-file and d5.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Önce şah güvenliği', 'King safety first'],
        moves: 'Be2 Bb7 O-O',
        notes: [
          [
            'Fili kısa rok için geliştir. c4’te gerilimi koruyorsun.',
            'Develop to castle without resolving the tension on c4.',
          ],
          [
            'Fil d5’i desteklemeye geldi. Uzun çaprazın ilk engeli kendi piyonu.',
            'The bishop now backs d5. Its own pawn blocks the long diagonal.',
          ],
          [
            'Şahı korudun. d5 piyonunun yer değiştirmesi hâlinde f3 atına bak.',
            'Secure your king. Watch your f3 knight if the d5 pawn moves.',
          ],
        ],
      },
    ],
    question: [
      '...b6 ile hangi fil için yol açıldı? ...Bb7 henüz gelmeden d5’te değişmenin farkını bul.',
      'Which bishop does ...b6 free? Compare trading on d5 before and after ...Bb7.',
    ],
    principle: [
      '...Bb7 gelmeden ...exd5 olursa fil kendi piyonuna bakabilir. ...Nxd5 ise h4 filinin e7’ye yolunu açar.',
      'Before ...Bb7, an ...exd5 recapture could obstruct the bishop. ...Nxd5 clears the route from h4 to e7.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_blackpawn',
    setup: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6',
    title: ['Kabul edilen gambit · ...b5’i durdurmak', 'Accepted gambit · Stopping ...b5'],
    lines: [
      {
        verdict: 'main',
        label: ['Kanadı durdur', 'Restrain the wing'],
        moves: 'a4 Nc6 Qe2',
        notes: [
          ['...b5 sürüşünü axb5 ile karşılamaya hazırlan.', 'Prepare to answer ...b5 with axb5.'],
          [
            'At şimdi b4’e gidebilir. a piyonu artık geri dönemez.',
            'The knight may now reach b4. Your a-pawn cannot come back.',
          ],
          [
            'Vezir d1’i boşalttı. Kalelerden biriyle d hattına gelmeyi düşün.',
            'The queen clears d1. Consider bringing a rook to the d-file.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Fili geri çek', 'Drop the bishop back'],
        moves: 'Qe2 b5 Bb3',
        notes: [
          [
            'Vezir c4 filini çaprazdan da koruyor.',
            'The queen also protects the c4 bishop along a diagonal.',
          ],
          [
            'Fil sürüldü. b7 karesini hangi siyah taş kullanacak?',
            'The bishop is chased. Which black piece will use b7?',
          ],
          [
            'Filin hâlâ e6 yönüne bakıyor. Siyah ...Bb7 ile f3 atına baskı kurabilir.',
            'Your bishop still eyes e6. Black can play ...Bb7 to pressure f3.',
          ],
        ],
      },
    ],
    question: [
      'Vezir kanadına bir tempo ayırıp fili c4’te tutmak mı, veziri geliştirip fili geri çekmek mi?',
      'Spend a tempo to keep the bishop on c4 or develop your queen and let the bishop retreat?',
    ],
    principle: [
      'a4 alan alır ama b4 karesini kalıcı olarak piyon kontrolünden çıkarabilir. Hangi kareyi rakibin atına bıraktığını sor.',
      'Playing a4 gains space but may give up pawn control over b4. Ask which square you leave for the enemy knight.',
    ],
  },
  {
    group: 'course_queens_gambit',
    id: 'qg_pin',
    setup: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 Nbd7 Rc1 c6 Bd3 dxc4 Bxc4 Nd5',
    title: ['Ortodoks · c hattını açmak', 'Orthodox · Opening the c-file'],
    lines: [
      {
        verdict: 'main',
        label: ['Siyah at kalsın', 'Keep the black knight'],
        moves: 'Bxe7 Qxe7 O-O',
        notes: [
          [
            'd5 atı g5 filine saldırdı. Filini değiş.',
            'The d5 knight attacks your g5 bishop. Trade it off.',
          ],
          [
            'Siyah vezir e7’ye geldi ama c6 piyonu yerinde.',
            'Black’s queen reaches e7, but the c6 pawn remains.',
          ],
          [
            'Şahını güvene al. c3 atını ileride oynadığında c4 filinin hâlâ kalenin önünde olduğunu unutma.',
            'Castle. Even after the c3 knight moves, your c4 bishop still blocks the rook.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Fil ile atı değiş', 'Trade bishop for knight'],
        moves: 'Bxd5 exd5 Bxe7 Qxe7 O-O',
        notes: [
          [
            'c4’teki fili atla değişerek kalenin önünden bir engel kaldır.',
            'Trade the c4 bishop for a knight to clear one obstacle.',
          ],
          [
            'Siyah e piyonuyla aldı. Hâlâ c6’da bir hedefin var.',
            'Black recaptures with the e-pawn. The c6 pawn remains a target.',
          ],
          [
            'Diğer filinle de e7’de al. İki atla oynayacağını fark et.',
            'Trade your remaining bishop on e7. You will play with two knights.',
          ],
          [
            'Vezir geri aldı. c3 atı artık c hattındaki son beyaz engel.',
            'The queen recaptures. Your c3 knight is the last white obstacle on the c-file.',
          ],
          [
            'Rok yap. Atı taşımadan önce d5 piyonunun hangi giriş karelerini tuttuğunu kontrol et.',
            'Castle. Before moving the knight, check which entry squares the d5 pawn controls.',
          ],
        ],
      },
    ],
    question: [
      'Kaleyi c1’e koymuştun. c hattında kendi taşlarından hangileri kalenin önünü kapatıyor?',
      'Your rook went to c1. Which of your own pieces still stand in its way?',
    ],
    principle: [
      'Taş değişince hemen açık hat var sanma. Rakip e piyonuyla geri alırsa c6’daki piyon hâlâ hedef olabilir.',
      'A trade does not automatically open a file. If Black recaptures with the e-pawn, the pawn on c6 can still be a target.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_jobava',
    setup: 'd4 d5 Nc3 Nf6 Bf4 e6',
    title: ['Jobava · İki taş c7’de', 'Jobava · Two attackers on c7'],
    lines: [
      {
        verdict: 'main',
        label: ['Savunma geldi', 'Black defends'],
        moves: 'Nb5 Na6 e3',
        notes: [
          [
            'At c7’de şah çekip a8 kalesine saldırmak istiyor.',
            'The knight wants to check on c7 and attack the a8 rook.',
          ],
          [
            'At kenarda ama görev başında. c7’yi artık ikinci bir taş koruyor.',
            'The knight on the rim has a job. A second defender now covers c7.',
          ],
          [
            'Zorlamayı bırak. d4’ü güçlendir ve f1 filini oyuna çağır.',
            'Stop forcing matters. Reinforce d4 and free the f1 bishop.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Doğal gelişimin bedeli', 'When development fails'],
        moves: 'Nb5 Nc6 Nxc7+ Qxc7 Bxc7',
        notes: [
          ['c7’ye at ile fil birlikte bakıyor.', 'Bishop and knight both eye c7.'],
          [
            'c6’daki at hangi kareleri tutuyor? c7 bunlardan biri değil.',
            'Check the squares covered by the knight on c6. They do not include c7.',
          ],
          [
            'Şah ve kaleye çatal. Şah kaçarsa a8’i hesapla.',
            'Fork the king and rook. If the king moves, calculate taking on a8.',
          ],
          [
            'Siyah şahı kurtardı ama vezir f4 filinin çaprazına girdi.',
            'Black saves the king but puts the queen on your bishop’s diagonal.',
          ],
          [
            'Veziri aldın. ...Nxd4 gelirse d1 vezirin de d4’e bakıyor.',
            'Collect the queen. If ...Nxd4 follows, your queen on d1 also covers d4.',
          ],
        ],
        marks: {
          '1': '??',
          '2': '!',
        },
      },
    ],
    question: [
      'At b5’e sıçrarsa c7 piyonuna kaç taş saldırır? Siyah vezir tek başına yeter mi?',
      'If your knight jumps to b5, how many pieces attack c7? Is the black queen enough?',
    ],
    principle: [
      'Şah ile kaleye çatal atmak için önce atın indiği kareyi koru. f4 filinin c7’ye kadar olan yolunda e5 ve d6 boş olmalı.',
      'Before forking king and rook, protect the landing square. The f4 bishop needs a clear route through e5 and d6 to c7.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_dragon',
    setup: 'd4 d5 Nc3 Nf6 Bf4 g6',
    title: ['Jobava · ...g6’ya karşı iki kanat', 'Jobava · Two wings against ...g6'],
    lines: [
      {
        verdict: 'main',
        label: ['Önce c7', 'First c7'],
        moves: 'Nb5 Na6 e3 Bg7 Nf3',
        notes: [
          ['Şah ve kale çatalını tehdit et.', 'Threaten a fork of king and rook.'],
          [
            'Siyah c7’yi korudu ama at merkezden uzaklaştı.',
            'Black guards c7 but puts a knight far from the centre.',
          ],
          ['d4’e piyon desteği ekle.', 'Reinforce d4 with a pawn.'],
          [
            'Fil f6 atının arkasında bekliyor. At oynarsa d4’ü görecek.',
            'The bishop waits behind the f6 knight. It will see d4 when the knight moves.',
          ],
          [
            'd4’ü bir kez daha tut. Siyah ...c6 sürerse b5 atın için c3’ü sakla.',
            'Add another defender to d4. Keep c3 available if ...c6 chases your knight.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Önce h hattı', 'First the h-file'],
        moves: 'e3 Bg7 h4',
        notes: [
          [
            'Filin f4’e çoktan çıktığı için e piyonun onu içeride bırakmıyor.',
            'The bishop already escaped to f4, so e3 will not shut it in.',
          ],
          [
            'Siyah rok için hazır. Henüz şahının nereye gideceği kesin değil.',
            'Black can castle but the king’s destination is still uncertain.',
          ],
          [
            'h5 sürerek g6’ya dokunmak istiyorsun. Merkez açılırsa bu hamle gelişimini geciktirmiş olacak.',
            'You want h5 to attack g6. If the centre opens, this move has delayed development.',
          ],
        ],
        marks: {
          '2': '!?',
        },
      },
    ],
    question: [
      'Siyah filini g7’ye hazırlıyor. c7’deki tehdidi sürdürmekle h piyonunu yürütmek arasında ne fark var?',
      'Black prepares Bg7. Compare pressure on c7 with advancing your h-pawn.',
    ],
    principle: [
      '...g6 h5’te bir temas noktası yaratır. Kanat piyonunu sürmeden önce merkezde ...c5 gelirse şahını nereye götüreceğini düşün.',
      'The pawn on g6 creates contact on h5. Before pushing the wing pawn decide where your king belongs if ...c5 opens the centre.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_c5',
    setup: 'd4 d5 Bf4 c5',
    title: ['Erken ...c5 · Piyonu tutmak mı?', 'Early ...c5 · Hold the pawn?'],
    lines: [
      {
        verdict: 'main',
        label: ['Zincir kur', 'Build the chain'],
        moves: 'e3 Nc6 c3',
        notes: [
          ['d4’ü savunurken filin f1’den çıkabilir.', 'Defend d4 and let your f1 bishop out.'],
          ['At d4’e ikinci saldırıyı getirdi.', 'The knight adds a second attack on d4.'],
          [
            'Cevabın bir piyon desteği daha. b1 atının yolu artık d2’den geçecek.',
            'Add another pawn defender. The b1 knight will need a route through d2.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Alan için değiş', 'Trade for space'],
        moves: 'dxc5 e6 e4 Bxc5',
        notes: [
          [
            'Piyonu aldın ama d4’teki dayanağın kayboldu.',
            'You pocket a pawn but lose your foothold on d4.',
          ],
          ['f8 filinin c5’e yolu açıldı.', 'The f8 bishop now has a path to c5.'],
          [
            '...Bxc5 gelmeden d5’i sorgula. ...dxe4 olursa f4 filin e5’i tutmaya devam eder.',
            'Challenge d5 before ...Bxc5. If ...dxe4 follows, the f4 bishop still controls e5.',
          ],
          [
            'Maddi denge geri geldi. f2’ye bakan fili gelişirken hesaba kat.',
            'Material is level. Account for the bishop eyeing f2 as you develop.',
          ],
        ],
      },
    ],
    question: [
      'Siyah daha ikinci hamlede d4’ü hedef aldı. c5’te alırsan rakibin hangi fili gelişir?',
      'Black targets d4 on move two. If you capture on c5, which enemy bishop can develop?',
    ],
    principle: [
      'c5’te fazladan piyonu tutmak için kanadı zayıflatmak yerine merkezi açma fırsatını tart.',
      'Before weakening your flank to hold the c5 pawn, weigh the opportunity to open the centre.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_mirror',
    setup: 'd4 d5 Bf4 Bf5 c4 e6 Nc3 c6 Qb3 Qb6',
    title: ['Simetri · Vezir değişimini kim yapar?', 'Symmetry · Who trades queens?'],
    lines: [
      {
        verdict: 'main',
        label: ['Vezire tempo', 'Tempo on the queen'],
        moves: 'c5 Qxb3 axb3',
        notes: [
          [
            'Piyon b6’daki vezire saldırıyor. b3’teki vezirini de a2 piyonu koruyor.',
            'The pawn attacks the queen on b6. Your a2 pawn guards your own queen.',
          ],
          [
            'Siyah değişimi seçti. Hangi piyon hattı açacak?',
            'Black chooses the trade. Which pawn opens a file?',
          ],
          [
            'Kalenin önünde açık bir yol var. c5 piyonu b6 ve d6’yı tutuyor.',
            'Your rook has a clear path. The c5 pawn covers b6 and d6.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Gerilimi koru', 'Keep the tension'],
        moves: 'e3 Qxb3 axb3',
        notes: [
          [
            'Filin için yol açtın. Siyah vezire saldırmadığın için değişimi erteleyebilir.',
            'You free your bishop. With no attack on the queen, Black could postpone the trade.',
          ],
          [
            'Bu örnekte Siyah yine aldı. c piyonunun yerini karşılaştır.',
            'Black takes in this line too. Compare the position of your c-pawn.',
          ],
          [
            'Bu kez c4’teki piyonu d5’te değiştirebilirsin. Karşılığında d6’yı kontrol etmiyorsun.',
            'Now you can exchange your c4 pawn on d5. You no longer control d6.',
          ],
        ],
      },
    ],
    question: [
      'Vezirler b hattında karşı karşıya. c piyonu hangi kareden siyah veziri geri çekilmeye zorlar?',
      'The queens face each other on the b-file. Where could your c-pawn attack Black’s queen?',
    ],
    principle: [
      'Değişime rakibi zorlarsan geri alacak piyonunu sen seçersin. a hattını açmak için a piyonunu kullan.',
      'Inviting the other side to trade lets you choose the recapturing pawn. Use the a-pawn to open a rook file.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_bishop',
    setup: 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 Bf5',
    title: ['...Bf5’in arkada bıraktığı kare', 'The square abandoned by ...Bf5'],
    lines: [
      {
        verdict: 'main',
        label: ['b7’ye baskı', 'Pressure b7'],
        moves: 'Qb3 Qb6 dxc5',
        notes: [
          [
            'Fil b7’yi bıraktı. Vezirin d5’e de bakıyor.',
            'The bishop left b7. Your queen also watches d5.',
          ],
          [
            'Siyah karşılık verdi ama c5 piyonunu şimdi say.',
            'Black counters. Count the defenders of c5.',
          ],
          [
            'Vezirler değişilirse a piyonu ile alabilirsin. ...Qxc5 gelirse b7 piyonuna dön.',
            'You can recapture a queen trade with the a-pawn. If ...Qxc5 follows, look back at b7.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Roka hazırlan', 'Prepare to castle'],
        moves: 'Ngf3 e6 Be2',
        notes: [
          [
            'g1 atını d4’e destek için çıkar. d2 atı yerinde kalsın.',
            'Send the g1 knight to defend d4. Keep the d2 knight in place.',
          ],
          [
            'd5 artık bir piyonla korunuyor. c8 fili zaten zincirin dışında.',
            'A pawn now guards d5 and the c8 bishop is already outside the chain.',
          ],
          [
            'Rok hazırlığı tamam. Filleri değiştirmek isteseydin d3’ü seçerdin.',
            'Castling is ready. If you wanted to exchange bishops you could have considered d3.',
          ],
        ],
      },
    ],
    question: [
      'İki taraf da filini dışarı çıkardı. b2 ve b7 piyonlarından hangisine önce saldırabilirsin?',
      'Both bishops have come out. Which of the b-pawns can you attack first?',
    ],
    principle: [
      'Vezirler b3 ve b6’da karşı karşıya gelirse ...Qxb3 axb3 sonrasını düşün. a hattı kalene açılır. Önce rok hazırlarsan b7’ye baskı yapmayı ertelersin.',
      'If the queens face each other on b3 and b6, picture ...Qxb3 axb3. Your rook gets a half-open a-file. Preparing to castle first delays the pressure on b7.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_queen',
    setup: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Qb3 Qxb3',
    title: ['b3’te hangi taşla almalı?', 'Which recapture on b3?'],
    lines: [
      {
        verdict: 'main',
        label: ['Kale için hat', 'A file for the rook'],
        moves: 'axb3 Bf5 Ngf3',
        notes: [
          [
            'Kale a1’den a7’ye bakıyor. a7’yi şimdi hangi taş koruyor?',
            'Your rook looks from a1 to a7. Which piece protects a7?',
          ],
          [
            'Siyah c8 filini çıkardı. b7 piyonu ileride bir hedef olabilir.',
            'Black develops the c8 bishop. The b7 pawn might become a target later.',
          ],
          [
            'd2 atını yerinde bırak. g1 atı hem rok yolunu açar hem d4’ü savunur.',
            'Keep the d2 knight in place. The g1 knight prepares castling and guards d4.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Atla geri al', 'Recapture with the knight'],
        moves: 'Nxb3 c4 Nd2 Bf5',
        notes: [
          [
            'b piyonlarını üst üste getirmedin. Şimdi c5 piyonuna bak.',
            'You avoid doubled b-pawns. Look at the c5 pawn.',
          ],
          ['Siyah alan kazanırken b3 atına saldırıyor.', 'Black gains space with an attack on b3.'],
          [
            'At başladığı kareye döndü. Rakibin c4 piyonu d3’ü kontrol ediyor.',
            'The knight is back where it started. Black’s c4 pawn now covers d3.',
          ],
          [
            'Siyah gelişirken sen hâlâ g1 atını çıkarmadın.',
            'Black develops while your g1 knight waits at home.',
          ],
        ],
      },
    ],
    question: [
      'Atla alırsan piyonların düzgün kalır. Siyah c piyonunu hangi kareye sürerek o ata saldırır?',
      'A knight recapture keeps your pawns tidy. Where could Black push the c-pawn to chase it?',
    ],
    principle: [
      'Piyon yapısını taşların harcadığı tempoyla birlikte değerlendir. Aynı atın arka arkaya iki kez oynaması da bir maliyettir.',
      'Weigh pawn structure against time. Moving the same knight twice in succession is also a cost.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_advance',
    setup: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 e6 Ngf3 c4',
    title: ['...c4 · Zincire nereden vurulur?', '...c4 · Where to hit the chain?'],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezden', 'Through the centre'],
        moves: 'e4 Be7 e5 Nd7',
        notes: [
          [
            'd2 atı e4’ü tutuyor. d5’teki destek piyonuna saldır.',
            'Your d2 knight covers e4. Attack the supporting pawn on d5.',
          ],
          [
            'Siyah almadı. İlerlersen hangi atı kovalarsın?',
            'Black declines. Which knight can you chase by advancing?',
          ],
          [
            'f6 atını sürerek şah kanadında alan kazandın.',
            'Chase the f6 knight and gain kingside space.',
          ],
          [
            'At geri gitti. d4 piyonun artık e5 zincirinin dayanağı.',
            'The knight retreats. Your d4 pawn now anchors the chain on e5.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Kanattan', 'From the flank'],
        moves: 'b3 b5 a4',
        notes: [
          ['c4’teki ileri piyonu doğrudan hedefle.', 'Attack the advanced pawn on c4 directly.'],
          ['Siyah zinciri bir uçtan daha destekledi.', 'Black adds another pawn to support the chain.'],
          [
            'b5’i de sorgula. ...a6 ile savunursa a hattının nasıl açılacağını hesapla.',
            'Challenge b5 too. Calculate how the a-file might open if Black defends with ...a6.',
          ],
        ],
      },
    ],
    question: [
      'Siyah d3’ü filine kapattı ama d4’e baskıyı bıraktı. Hangi iki piyon sürüşü zinciri farklı noktalardan zorlar?',
      'Black denies your bishop d3 but releases pressure on d4. Which two pawn pushes challenge different links in the chain?',
    ],
    principle: [
      'e4 ile d5’i, b3 ile c4’ü sorgula. Her iki durumda sonraki alışın bir taşına tempo kazandırıp kazandırmadığını hesapla.',
      'Challenge d5 with e4 or c4 with b3. In both cases calculate whether a subsequent capture gains time for a piece.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_benoni',
    setup: 'd4 Nf6 Nf3 c5 Bf4 cxd4',
    title: ['...cxd4 · e5 çatalı', '...cxd4 · The e5 fork'],
    lines: [
      {
        verdict: 'main',
        label: ['Veziri çıkar', 'Bring out the queen'],
        moves: 'Qxd4 Nc6 Qd3',
        notes: [
          [
            'Vezir d4’ten e5’i de kontrol eder. Önce ...Nc6’yı bekle.',
            'The queen covers e5 from d4. Expect ...Nc6.',
          ],
          [
            'At vezire saldırarak gelişti. Artık savunmasız bir taş bırakmadan çekil.',
            'The knight develops with tempo. Retreat without leaving a piece loose.',
          ],
          [
            'e4 sürüşünü destekle. ...Qa5+ gelirse araya girecek taşları say.',
            'Support e4. If ...Qa5+ comes count your possible interpositions.',
          ],
        ],
      },
      {
        verdict: 'mistake',
        label: ['İki çatal üst üste', 'Two forks in a row'],
        moves: 'Nxd4 e5 Bxe5 Qa5+ Nd2 Qxe5',
        notes: [
          [
            'At d4’te, fil f4’te. Aralarındaki e5’i işaretle.',
            'Knight on d4, bishop on f4. Mark e5 between them.',
          ],
          [
            'Piyon iki taşa saldırıyor. Filin onu alabilmesi güvenli olduğunu gösterir mi?',
            'The pawn forks both pieces. Does the bishop’s ability to take make it safe?',
          ],
          [
            'Beyaz çatalı kaldırdı ama e5’teki fil ile e1’deki şahı şimdi vezir hedef alacak.',
            'White removes the fork but leaves bishop on e5 and king on e1 as queen targets.',
          ],
          [
            'Vezir çaprazdan şah çekiyor, beşinci yataydan file bakıyor.',
            'The queen checks on the diagonal and eyes the bishop along the fifth rank.',
          ],
          ['Şahı örttün ama fil savunmasız kaldı.', 'The check is blocked but the bishop is loose.'],
          [
            'Siyah fili aldı. İlk geri alışın maliyeti şimdi göründü.',
            'Black takes the bishop. Now the cost of the first recapture is clear.',
          ],
        ],
        marks: {
          '0': '??',
          '1': '!',
          '3': '!',
        },
      },
    ],
    question: [
      'd4’te vezirle alırsan ...Nc6 gelebilir. Atla alırsan e7 piyonunun yapacağı daha büyük tehdidi görüyor musun?',
      'A queen recapture on d4 allows ...Nc6. Can you see the bigger threat from the e-pawn after a knight recapture?',
    ],
    principle: [
      'Bir tempo kaybetmekle bir taş kaybetmek arasındaki farkı ölç. d4 ve f4’teki iki hafif taş aynı piyonun hedefi olabilir.',
      'Weigh a lost tempo against a lost piece. Two minor pieces on d4 and f4 can be hit by a single pawn.',
    ],
  },
  {
    group: 'course_london',
    id: 'lon_nh5',
    setup: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 Bxg3 hxg3 O-O',
    title: ['h hattı · Mat var mı?', 'The h-file · Is there mate?'],
    lines: [
      {
        verdict: 'main',
        label: ['Önce fili getir', 'Bishop first'],
        moves: 'Bd3 c5 c3',
        notes: [
          [
            'h7’ye ikinci saldırganı ekle. f6 atı ve g8 şahı savunmada.',
            'Add a second attacker to h7. The f6 knight and g8 king defend.',
          ],
          [
            'Siyah merkezde karşı oyun arıyor. d4’e saldırdı.',
            'Black seeks counterplay by attacking d4.',
          ],
          [
            'd4’ü sağlam tut. d4 düşerse rakibin hattı senden önce açılabilir.',
            'Reinforce d4. Losing it might open lines for Black first.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['At ileri çıkarsa', 'If the knight jumps'],
        moves: 'Ng5 h6 Nf3',
        notes: [
          [
            'At h7’ye bakıyor ama savunucular hâlâ yerinde.',
            'The knight eyes h7 but the defenders are still in place.',
          ],
          [
            'Piyon kendini h7’den kurtarırken ata saldırdı.',
            'The pawn escapes h7 with an attack on the knight.',
          ],
          [
            'Atı geri çek. h6’ya karşı ileride g4 ve g5 planlarını şahının güvenliğiyle birlikte tart.',
            'Withdraw the knight. Before using g4 and g5 against h6 weigh your own king safety.',
          ],
        ],
      },
    ],
    question: [
      'Kalen h1’den h7’ye bakıyor. Fil, at ve vezirden hangileri gerçekten o kareye saldırabiliyor?',
      'Your rook eyes h7 from h1. Which of the bishop, knight and queen can actually attack that square?',
    ],
    principle: [
      'h hattı açıldığında taşları tek tek getir. Rakip h piyonunu sürünce hedefin değiştiğini fark et.',
      'Build up pressure one piece at a time. Notice how the target changes when the h-pawn advances.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_anglo',
    setup: 'c4 d5',
    title: ['İngiliz · ...d5’e hemen cevap', 'English · Meeting ...d5 at once'],
    lines: [
      {
        verdict: 'main',
        label: ['Vezir kenara giderse', 'Queen to the edge'],
        moves: 'cxd5 Qxd5 Nc3 Qa5 d4',
        notes: [
          ['Kanat piyonunu bir merkez piyonuyla değiş.', 'Trade a flank pawn for a central pawn.'],
          ['Vezir merkezde ama bir hedef.', 'The queen occupies the centre but offers a target.'],
          ['d5’e saldırırken e4’ü de tuttun.', 'Attack d5 and cover e4 as well.'],
          [
            'Vezir c3 atına bakıyor. d2 piyonunu sürersen at şaha bağlanacak.',
            'The queen eyes c3. Moving the d2 pawn will pin your knight to the king.',
          ],
          [
            'Alan al. Atın açmazını daha sonra Bd2 ile kaldırabilirsin.',
            'Take space. You can break the pin later with Bd2.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Vezir merkezde kalırsa', 'Queen stays central'],
        moves: 'cxd5 Qxd5 Nc3 Qd4 Nf3',
        notes: [
          ['d5’i al ve veziri bekle.', 'Take on d5 and expect the queen.'],
          ['c3 karesi hâlâ atına açık.', 'The c3 square is free for your knight.'],
          ['Vezire saldırarak geliştir.', 'Develop with an attack on the queen.'],
          ['Vezir yeni bir atın menziline girdi.', 'The queen moves within reach of another knight.'],
          [
            'İki atın da oyunda. Siyahın vezirine yeniden yer bulması gerekiyor.',
            'Both knights are out. Black has to find another square for the queen.',
          ],
        ],
        marks: {
          '3': '?!',
          '4': '!',
        },
      },
    ],
    question: [
      'İlk sürüşün c4 ile hangi kareyi tutmuştun? Vezir o kareye gelirse hangi taşı tempoyla geliştirirsin?',
      'Which square did you take under control with c4? If the queen lands there, which piece develops with tempo?',
    ],
    principle: [
      'Veziri kovarken kendi gelişimine bak. Her saldırı yeni bir taş çıkarıyorsa rakibin aynı taşıyla harcadığı hamleler sana zaman kazandırır.',
      'As you chase the queen, count your developed pieces. If each attack brings out a fresh piece, repeated queen moves give you time.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_bishop',
    setup: 'c4 e5 Nc3 Bb4',
    title: ['...Bb4 · Gerçek bir açmaz mı?', '...Bb4 · A real pin?'],
    lines: [
      {
        verdict: 'main',
        label: ['Filin üstüne git', 'Attack the bishop'],
        moves: 'Nd5 Be7 d4',
        notes: [
          [
            'At d5’e geldiğinde b4 filine saldırıyor. Şahın önünde d2 piyonu hâlâ duruyor.',
            'Your knight attacks b4 from d5. The pawn on d2 still shields your king.',
          ],
          [
            'Fil çekildi. ...c6 gelirse merkezdeki atını yeniden oynatman gerekebilir.',
            'The bishop retreats. Keeping a knight this far forward may cost time if ...c6 drives it back.',
          ],
          [
            'e5 piyonuna saldır. c1 filinin de yolu açılır.',
            'Attack e5 and clear a path for your c1 bishop.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Fil alırsa', 'If the bishop takes'],
        moves: 'g3 Bxc3 bxc3',
        notes: [
          ['f1 filini uzun çapraza hazırla.', 'Prepare to put the f1 bishop on the long diagonal.'],
          [
            'Siyah atı aldı ama şah çekmedi. d2 piyonun arada.',
            'Black captures without check. Your d2 pawn is in the way.',
          ],
          [
            'b hattı kalene açıldı. c piyonların üst üste ama d4 sürüşü için c3 desteğin var.',
            'Open the b-file for a rook. Your c-pawns are doubled but c3 supports a d4 break.',
          ],
        ],
      },
    ],
    question: [
      'Siyahın fili b4’te. c3 atıyla şahın arasında hangi piyon duruyor? At hareket edebilir mi?',
      'Black’s bishop stands on b4. Which pawn lies between the c3 knight and your king? Can the knight move?',
    ],
    principle: [
      'Bir filin ata saldırması, atın şaha bağlı olduğu anlamına gelmez. d2 piyonu yerindeyken iki ayrı geri alışın bile olabilir.',
      'A bishop attacking a knight does not automatically pin it. With the d2 pawn at home you may even have two ways to recapture.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_break',
    setup: 'c4 e5 Nc3 Nf6 g3 c6',
    title: ['...c6 · ...d5’e hazırlık', '...c6 · Preparing ...d5'],
    lines: [
      {
        verdict: 'main',
        label: ['Atı kullan', 'Use the knight'],
        moves: 'Nf3 e4 Nd4 d5 cxd5',
        notes: [
          [
            'At e5’e saldırıyor. ...e4 sürüşüne d4 karesiyle cevap ver.',
            'Attack e5. Reserve d4 in case ...e4 comes.',
          ],
          [
            'Siyah bir tempo kazandı ama ileri piyonu desteklemesi gerekecek.',
            'Black gains time but will need support for the advanced pawn.',
          ],
          [
            'Atı merkeze taşı. Şimdi d piyonun önünde kaldığını unutma.',
            'Centralise. Remember that the knight now obstructs your own d-pawn.',
          ],
          [
            'Siyah e4’e destek verdi. c4 piyonun d5’e bakıyor.',
            'Black reinforces e4. Your c4 pawn eyes d5.',
          ],
          [
            'Desteği kaldır. ...cxd5 gelirse c6’nın boşaldığını gör.',
            'Remove the supporting pawn. If ...cxd5 follows, note that c6 is free.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Önce piyon', 'Pawn first'],
        moves: 'd4 exd4 Qxd4',
        notes: [
          ['Siyah ...d5 sürmeden merkezi sorgula.', 'Challenge the centre before Black can play ...d5.'],
          [
            'e5 piyonu d4’e geçti. f3’te geri alacak atın yok.',
            'The e5 pawn lands on d4. No knight on f3 can recapture.',
          ],
          [
            'Vezir merkeze geldi. Siyah ...Nc6 ile onu hemen kovamaz çünkü c6’da kendi piyonu var.',
            'Centralise the queen. Black cannot chase it at once with ...Nc6 because a pawn occupies c6.',
          ],
        ],
      },
    ],
    question: [
      'Siyah merkezde ikinci piyonu hazırlıyor. Önce e5’e atla saldırırsan seni hangi piyon kovabilir?',
      'Black wants a second central pawn. If you attack e5 with a knight, which pawn can chase it?',
    ],
    principle: [
      'Atı geliştirirken kovulduğunda nereye gideceğini gör. Burada d4’ü hem atın hem d piyonun kullanmak istiyor.',
      'When developing a knight check where it will go if chased. Your knight and d-pawn both want d4.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_hedgehog',
    setup: 'c4 c5 Nf3 Nf6 Nc3 e6 g3 b6 Bg2 Bb7 O-O Be7',
    title: ['Kirpi · Fil değişimini kim seçer?', 'Hedgehog · Who chooses the bishop trade?'],
    lines: [
      {
        verdict: 'main',
        label: ['Vezirle geri al', 'Queen recapture'],
        moves: 'd4 cxd4 Qxd4 d6 Rd1',
        notes: [
          [
            'c5’i sorgula. Vezir ile at d4’ü birlikte kontrol ediyor.',
            'Challenge c5. Queen and knight both control d4.',
          ],
          ['c hattındaki iki piyondan biri gitti.', 'One of the two c-pawns disappears from the file.'],
          [
            'Atın f3’te kaldı. b7 fili şimdilik g2’ye ulaşamıyor.',
            'Leave the knight on f3. The bishop on b7 cannot reach g2 yet.',
          ],
          [
            'Siyah e5 ve c5’i tutuyor. Vezirinin arkasına hangi kale gelebilir?',
            'Black guards e5 and c5. Which rook can line up behind your queen?',
          ],
          [
            'd hattına kaleyi getir. Veziri oynattığında d6 piyonuna bakacak.',
            'Occupy the d-file. Once the queen moves the rook will eye d6.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Atla geri al', 'Knight recapture'],
        moves: 'd4 cxd4 Nxd4 Bxg2 Kxg2',
        notes: [
          ['Aynı merkez değişimini hazırla.', 'Prepare the same central trade.'],
          ['Piyon alındı. Şimdi b7–g2 hattını say.', 'The pawn takes. Trace b7–g2 now.'],
          ['At merkezde ama f3 boşaldı.', 'The knight centralises but vacates f3.'],
          ['Siyah iki filin değişimini başlattı.', 'Black initiates the bishop trade.'],
          [
            'Şahın bir kare çıktı. h3 ve f3 karelerine dikkat et.',
            'Your king steps out. Watch the squares h3 and f3.',
          ],
        ],
      },
    ],
    question: [
      'b7 ve g2 filleri aynı çaprazda. f3 atı geri alırken bu iki fil arasında kaç engel kalır?',
      'The bishops on b7 and g2 share a diagonal. How many obstacles remain if your f3 knight recaptures?',
    ],
    principle: [
      'Bir taşı geri alırken ayrıldığı kareye de bak. f3 boşaldığında uzun çapraz iki taraf için birden açılır.',
      'On every recapture inspect the square just vacated. Clearing f3 opens the long diagonal in both directions.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_grunfeld',
    setup: 'c4 Nf6 Nc3 d5',
    title: ['...Nxd5 sonrası · Büyük merkez mi?', 'After ...Nxd5 · A broad centre?'],
    lines: [
      {
        verdict: 'main',
        label: ['Alan kazan', 'Gain space'],
        moves: 'cxd5 Nxd5 e4 Nxc3 bxc3',
        notes: [
          ['Siyahın d piyonunu değiş.', 'Exchange Black’s d-pawn.'],
          [
            'At merkeze yerleşti. Bir piyonla kovabilirsin.',
            'The knight occupies the centre. A pawn can chase it.',
          ],
          ['d5’e saldırırken f1 filini açtın.', 'Attack d5 while freeing the f1 bishop.'],
          [
            'Siyah atları değişiyor. Hem d2 hem b2 piyonu geri alabilir.',
            'Black trades knights. The d2 pawn offers an alternative to the b-pawn.',
          ],
          [
            'd piyonunu sakladın. d4 ile yan yana iki piyon kurmak mümkün.',
            'Keep the d-pawn so you can play d4 for a broad centre.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Merkezi beklet', 'Delay the centre'],
        moves: 'cxd5 Nxd5 Nf3 g6 g3',
        notes: [
          ['Yine d piyonunu kaldır.', 'Remove the d-pawn again.'],
          [
            'Bu kez atı hemen kovmak zorunda değilsin.',
            'There is no obligation to drive the knight away.',
          ],
          ['e5 ve d4’ü kontrol et.', 'Control e5 and d4.'],
          ['Siyah filini g7’ye koymayı planlıyor.', 'Black intends to put a bishop on g7.'],
          [
            'Sen de g2’ye hazırlan. At f3’ten ayrılınca g2 filin d5’i görecek.',
            'Prepare Bg2. Once your f3 knight moves the bishop will eye d5.',
          ],
        ],
      },
    ],
    question: [
      'd5’teki piyonu alırsan Siyah atıyla geri alabilir. O atı e4 ile kovarsan c3’teki atını kimler koruyor?',
      'If you take the pawn on d5, Black can recapture with a knight. Who guards c3 if you chase that knight with e4?',
    ],
    principle: [
      'Grünfeld’deki at değişimine benzeyen bir yapı çıkabilir. d piyonu henüz ilerlemediğinde merkezini hangi sırayla kuracağını sen seçersin.',
      'A Grünfeld-like exchange may arise. With the d-pawn still at home you can choose the order in which to build the centre.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_bluff',
    setup: 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5',
    title: ['Dört At · Korunan e5 piyonu', 'Four knights · The defended e5 pawn'],
    lines: [
      {
        verdict: 'main',
        label: ['Önce geliş', 'Develop first'],
        moves: 'cxd5 Nxd5 Bg2 Nb6 O-O',
        notes: [
          ['Siyahın merkez çiftini dağıt.', 'Break up Black’s central pair.'],
          [
            'f6 atı geri aldı, c6 atı yerinde kaldı.',
            'The knight from f6 recaptures. Its partner stays on c6.',
          ],
          [
            'Filini uzun çapraza koy. f3 atı çekilince d5 hedef olacak.',
            'Develop on the long diagonal. Moving the f3 knight will expose d5.',
          ],
          ['Siyah atı çaprazdan çekti.', 'Black takes the knight off the diagonal.'],
          [
            'Şahını çıkar. Şimdi d3 ile e4 karesini tutmayı düşünebilirsin.',
            'Castle. Consider d3 to control e4.',
          ],
        ],
      },
      {
        verdict: 'mistake',
        label: ['Piyon avı', 'Pawn hunting'],
        moves: 'cxd5 Nxd5 Nxe5 Nxe5',
        notes: [
          ['Aynı alışla başla.', 'Begin with the same capture.'],
          ['Hangi atın d5’e geldiğini kontrol et.', 'Identify the knight arriving on d5.'],
          [
            'Piyon aldın ama e5’teki atı kim savunuyor?',
            'You take a pawn. Who protects your knight on e5?',
          ],
          [
            'c6 atı aldı. d4 sürüşün atlara aynı anda saldırmaz çünkü d5’teki at bir önündedir.',
            'The c6 knight recaptures. A pawn on d4 would not fork both knights. The d5 knight is directly in front of it.',
          ],
        ],
        marks: {
          '2': '??',
        },
      },
    ],
    question: [
      'Siyah ...d5 sürünce e5’in koruması kalkmış gibi görünebilir. c6’daki atın görevini söyle.',
      'After ...d5 it may look as if e5 is loose. What does the knight on c6 defend?',
    ],
    principle: [
      'Bir değişimin başka bir karedeki savunmayı gerçekten kaldırıp kaldırmadığını kontrol et. d5’te alan at f6’dan geliyor.',
      'Check whether the trade actually removes the defender you want. The knight recapturing on d5 comes from f6.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_b5',
    setup: 'd4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 a6 O-O b5',
    title: ['Katalan · İki hedefli at', 'Catalan · A knight with two targets'],
    lines: [
      {
        verdict: 'main',
        label: ['Çaprazı aç', 'Open the diagonal'],
        moves: 'Ne5 Nd5 a4',
        notes: [
          [
            'c4 piyonu ve a8 kalesi ayrı taşların hedefi. Şimdi rakip hangi hattı kapatır?',
            'Two different pieces target c4 and a8. Which line will Black close?',
          ],
          [
            'At d5’e geldi ve g2 filinin önünü kesti. b5 piyonu hâlâ c4’ü destekliyor.',
            'The knight blocks your bishop on d5. The b5 pawn still backs c4.',
          ],
          [
            'Artık b5 desteğine saldır. ...Bb7 gelirse kaleyi hemen alamayacağını fark et.',
            'Attack the support on b5. If ...Bb7 follows the rook will remain out of reach.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        verdict: 'alternative',
        label: ['Önce piyon', 'First a pawn'],
        moves: 'a4 Bb7 b3',
        notes: [
          [
            'b5’i hemen sorguladın ama f3 atı hâlâ filinin önünde.',
            'You challenge b5 directly but your f3 knight still blocks the bishop.',
          ],
          [
            'Siyah g2 filine kendi filiyle karşılık verdi. Artık a8 korunuyor.',
            'Black meets your bishop on the diagonal with its counterpart. The rook on a8 is now screened.',
          ],
          [
            'c4’ü doğrudan hedefle. ...cxb3 gelirse vezirin b3’e yolunu say.',
            'Challenge c4 directly. After ...cxb3 trace the route from d1 to b3 for your queen.',
          ],
        ],
      },
    ],
    question: [
      'Siyah ...b5 ile c4 piyonunu tuttu. g2 filinin önünü açarken c4’ü de hangi at hamlesiyle hedef alırsın?',
      'Black supports c4 with ...b5. Which knight move attacks c4 and clears your g2 bishop’s path?',
    ],
    principle: [
      'e5 atı c4’e bakar. Aynı hamleyle açılan uzun çaprazda b7 boşsa a8 kalesini say. Rakip araya taş koyabilir.',
      'A knight on e5 eyes c4. With b7 empty, trace the newly opened diagonal to the rook on a8. Black can interpose.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_open',
    setup: 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4 Qc2 a6 a4 Bd7 Qxc4 Bc6',
    title: ['Katalan · Vezire saldırı', 'Catalan · An attack on the queen'],
    lines: [
      {
        verdict: 'main',
        label: ['Ata baskı', 'Challenge the knight'],
        moves: 'Bg5 Bd5 Qc2',
        notes: [
          [
            'Atı değişme fikriyle geliş. e7 fili arada olduğu için at vezire bağlı değil.',
            'Develop with the option of trading for the knight. The bishop on e7 means there is no pin to the queen.',
          ],
          [
            'Fil vezire saldırıyor. Onu hemen alamazsın çünkü iki savunucusu var.',
            'The bishop attacks your queen. Taking it now would run into two defenders.',
          ],
          [
            'Vezirle geriye gel. c7 piyonuna baskı sürüyor.',
            'Retreat the queen. You keep pressure on c7.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['c7’ye iki saldırı', 'Two attacks on c7'],
        moves: 'Bf4 Bd5 Qxc7',
        notes: [
          [
            'Fil ve vezir c7’ye bakıyor. Rakip araya girerse bu çizgi değişecek.',
            'Bishop and queen target c7. The geometry changes if Black interposes.',
          ],
          [
            'Fil vezirine saldırırken c7’nin savunmasını da kontrol et. d8 veziri orayı tutuyor.',
            'Black attacks your queen. Check c7’s defenders too. The queen on d8 guards it.',
          ],
          [
            'Vezir değişimi teklif et. ...Qxc7 gelirse f4 filin geri alır.',
            'Offer a queen trade. If ...Qxc7 follows your f4 bishop can recapture.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
    ],
    question: [
      'c6 fili ...Bd5 ile hem vezirini kovacak hem uzun çaprazı tutacak. f6 atına baskı kurarak ne kazanırsın?',
      'The c6 bishop can drive your queen away with ...Bd5 and cover the long diagonal. What can pressure on f6 achieve?',
    ],
    principle: [
      'Rakibin filini merkezden uzaklaştırmak istiyorsan önce hangi taşların onu tuttuğunu say. d5’teki fili e6 piyonu ve f6 atı korur.',
      'Before challenging a central bishop count its defenders. On d5 it enjoys support from the e6 pawn and f6 knight.',
    ],
  },
  {
    group: 'course_english_catalan',
    id: 'ec_defense',
    setup: 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O c5',
    title: ['Katalan · Merkez hangi hattan açılır?', 'Catalan · Which file will open?'],
    lines: [
      {
        verdict: 'main',
        label: ['d5’te değiş', 'Trade on d5'],
        moves: 'cxd5 Nxd5 Nc3',
        notes: [
          [
            'Rakibin d piyonunu al. c hattında artık senin piyonun yok.',
            'Take Black’s d-pawn. Your pawn no longer obstructs the c-file.',
          ],
          [
            'At f6’dan d5’e geldi. f3 atın çekildiğinde g2 filin bu ata saldıracak.',
            'The knight moves from f6 to d5. Once your f3 knight moves, your g2 bishop will attack this knight.',
          ],
          [
            'c3 atıyla d5’i zorla. ...Nxc3 olursa b2 ile alıp d4’ü destekleyebilirsin.',
            'Challenge d5 with your c3 knight. After ...Nxc3 a b-pawn recapture can support d4.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['c5’te değiş', 'Trade on c5'],
        moves: 'dxc5 Bxc5 Qc2',
        notes: [
          [
            'Bu kez d4’ü boşalttın. f3 atın oynarsa filin d5’e kadar bakabilir.',
            'Clear d4 instead. Once the f3 knight moves your bishop can see d5.',
          ],
          [
            'Fil c5’ten d4 ve e3 üzerinden f2’ye bakıyor. Şimdilik hem şahın hem f1 kalen f2’yi koruyor.',
            'Trace the bishop’s path from c5 through d4 and e3 to f2. Both your king and the rook on f1 guard f2 for now.',
          ],
          [
            'Vezir c4 piyonunu desteklerken d1’i kaleye bırakıyor.',
            'The queen supports the c4 pawn while leaving d1 available to a rook.',
          ],
        ],
      },
    ],
    question: [
      'Siyah ...c5 oynadı. c4 ve d4 piyonlarından hangisiyle alırsan rakibe e7 filiyle geri alma fırsatı verirsin?',
      'Black played ...c5. Which capture with your c- or d-pawn lets the bishop on e7 recapture?',
    ],
    principle: [
      'Geri alışa bakarak plan kur. Bir dalda siyah at d5’ten g2 filine perde olur. Diğerinde c5 fili f2’ye bakar.',
      'Plan around the recapture. In one line a knight on d5 screens the g2 bishop. In the other the bishop on c5 eyes f2.',
    ],
  },
];
