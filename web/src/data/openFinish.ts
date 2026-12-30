import type { StudyCard } from './studyCard.ts';

// See docs/tr/acik-oyunlar.md for references and practice pairs.
export const openFinish: StudyCard[] = [
  {
    id: 'of_ip',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6',
    title: ['Pianissimo · Acele etmeden d4', 'Pianissimo · Preparing d4'],
    question: [
      'c3 zaten d4’ü tutuyor. d3’teki piyon ilerlerse e4’ü kim koruyacak?',
      'Your c-pawn already guards d4. Who will guard e4 once the d3 pawn advances?',
    ],
    principle: [
      'd3 iki iş görür. Fili çıkarır ve e4’ü tutar. Piyonu sürmeden önce ikinci görevi başka bir taşa ver.',
      'The d3 pawn frees a bishop and defends e4. Give its second job to another piece before pushing.',
    ],
    lines: [
      {
        label: ['Rok ve kale', 'Castle and bring a rook'],
        moves: 'O-O O-O Re1',
        verdict: 'main',
        notes: [
          [
            'Şah köşeye geçince kale f1’e gelir. e1’e artık tek adım kaldı.',
            'Castling puts the rook on f1, one step from e1.',
          ],
          [
            'İki şah da merkezden çıktı. Siyahın f6 atı hâlâ e4’e bakıyor.',
            'Both kings have left the centre. The f6 knight still eyes e4.',
          ],
          [
            'Kale e4’ü arkadan tuttu. d4 sürme kararını artık c5 filinin yerine göre ver.',
            'The rook protects e4 from behind. Consider where the c5 bishop stands before playing d4.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Kanatta alan', 'Space on the wing'],
        moves: 'b4 Bb6 a4',
        verdict: 'alternative',
        notes: [
          [
            'c3 piyonunun ikinci işi b4’ü korumak. Beyaz alan alırken fili kovdu.',
            'Your c3 pawn also guards b4. Gain space with an attack on the bishop.',
          ],
          ['Fil geri gitti ama f2’ye bakmaya devam ediyor.', 'The bishop retreats but still eyes f2.'],
          [
            'a5 sürüp fili tekrar kovmayı düşün. ...a6 gelirse a7’de kaçış karesi açılır.',
            'Consider a5 to chase the bishop again. If Black plays ...a6 the bishop gains a7 as an escape.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_ia',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3 a6',
    title: ['...a6 · b5’te kim söz sahibi?', '...a6 · Who controls b5?'],
    question: [
      'Siyah filine a7’yi açtı. Aynı piyon sürüşü senin c4 filini nasıl etkileyebilir?',
      'Black made room for a bishop on a7. How could the same pawn move affect your bishop on c4?',
    ],
    principle: [
      '...a6 hem bir kaçış karesi yaratır hem de ...b5’i hazırlar. İkinci fikri engellemekle kendi merkezini güçlendirmek arasında seçim yap.',
      '...a6 creates a retreat and prepares ...b5. Decide whether to discourage the advance or reinforce your centre.',
    ],
    lines: [
      {
        label: ['Kanadı tut', 'Restrain the wing'],
        moves: 'a4 Ba7 Re1',
        verdict: 'main',
        notes: [
          [
            'a piyonun b5’i tutar. Siyah ...b5 oynarsa önce axb5’i hesapla.',
            'The a-pawn controls b5. Calculate axb5 first if Black advances.',
          ],
          [
            'Fil, d4’ün tempo kazanacağı c5 karesini önceden terk etti.',
            'The bishop leaves c5 before d4 can hit it with tempo.',
          ],
          [
            'Kale e4’ü tuttu. d4 artık file saldırmayacak ama merkezde alan kazanabilir.',
            'The rook covers e4. Playing d4 no longer hits the bishop but can gain central space.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Atın rotası', 'Knight route'],
        moves: 'Re1 O-O Nbd2',
        verdict: 'alternative',
        notes: [
          [
            'e4’ü destekle. b5 gelirse fil için b3’ü ayır.',
            'Support e4 and keep b3 available for the bishop if ...b5 comes.',
          ],
          [
            'Siyah önce rok yaptı. Bir gelişim hamlesi için zamanın var.',
            'Black castles first, giving you time to develop.',
          ],
          [
            'b1 atı d2’den f1’e, sonra g3’e gidebilir. Kaleyi önce e1’e almak f1’i bu yüzden boşalttı.',
            'The b1 knight can reroute via d2 and f1 to g3. Moving the rook to e1 cleared f1 for this purpose.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_iq',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Qe7',
    title: ['Vezir e7’de · d4 hâlâ mümkün mü?', 'Queen on e7 · Can you still play d4?'],
    question: [
      'Vezir e5 piyonunu destekledi. Fil c5’teyken iki hedefe birden saldırabilir misin?',
      'The queen supports e5. With the bishop on c5, can you hit two targets at once?',
    ],
    principle: [
      'Bir piyonu korumak onun ilerlemesini veya alışını zorunlu kılmaz. Filin çekilmesiyle piyonun alması iki ayrı hesap gerektirir.',
      'Defending a pawn does not force it to advance or capture. Calculate the bishop retreat and pawn capture separately.',
    ],
    lines: [
      {
        label: ['Fil çekilirse', 'Bishop retreat'],
        moves: 'd4 Bb6 O-O',
        verdict: 'main',
        notes: [
          [
            'd4 sürüşü hem e5’e hem c5’e saldırıyor. c3 piyonu geri almaya hazır.',
            'Attack e5 and c5 at once. The c3 pawn is ready to recapture.',
          ],
          [
            'Fil d4’ü uzaktan hedef alıyor. Kendi piyonunu hemen e5’te değiştirmek zorunda değilsin.',
            'The bishop targets d4 from a distance. You need not exchange on e5 yet.',
          ],
          [
            'Önce şahı açıklaşabilecek e hattından çıkar. e4 piyonu artık şahın önünde değil.',
            'Get the king off the e-file before it opens. The e4 pawn no longer stands in front of your king.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        label: ['Merkez açılırsa', 'Centre opens'],
        moves: 'd4 exd4 O-O',
        verdict: 'alternative',
        notes: [
          [
            'c5 filine tempo ile saldırırken e5 piyonunu da sorgula.',
            'Challenge the e5 pawn while attacking the c5 bishop.',
          ],
          [
            'Siyah d4’e alarak e hattını açtı. e4 piyonuna şimdi vezir bakıyor.',
            'Black opens the e-file. The queen now eyes your pawn on e4.',
          ],
          [
            'Rokla e4 piyonunun açmazını kaldır. ...Qxe4 gelirse Re1 ile veziri şaha bağlama fikrini bul.',
            'Castling unpins e4. On ...Qxe4 consider Re1 to pin the queen to the king.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_ie',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bb6',
    title: ['Evans reddedildi · Piyon sende kaldı', 'Evans declined · You kept the pawn'],
    question: [
      'Siyah b4’te almadı. b4 piyonu bu kez hangi taşına yer açtı?',
      'Black declined your offer. Which of your pieces gained a square when the pawn moved?',
    ],
    principle: [
      'Gambit reddedilince planı yeniden kur. b2’yi filine açtın. Kanatta alanın var ama şahın hâlâ merkezde.',
      'Reassess a declined gambit. You cleared b2 for the bishop. You have space on the wing but your king is still central.',
    ],
    lines: [
      {
        label: ['Filin yolunu daralt', 'Restrict the bishop'],
        moves: 'a4 a6 Nc3',
        verdict: 'main',
        notes: [
          [
            'a5 ile fili sıkıştırmayı hazırla. Şimdi ...a6’nın neden yararlı olduğunu düşün.',
            'Prepare a5 to restrict the bishop. Why might Black play ...a6?',
          ],
          [
            'Fil a7’ye çekilebilir. Bir piyon daha sürmek artık onu hapsetmez.',
            'The bishop can retreat to a7. One more pawn push will not trap it.',
          ],
          [
            'Atı çıkarıp e4’ü koru. Artık d4 sürüşüne de hazırlanabilirsin.',
            'Develop and defend e4. You can now prepare d4 as well.',
          ],
        ],
        marks: {},
      },
      {
        label: ['b2 çaprazı', 'The b2 diagonal'],
        moves: 'Bb2 d6 d4',
        verdict: 'alternative',
        notes: [
          [
            'b piyonunun boşalttığı kareyi kullan. Fil e5’e ikinci saldırgan oldu.',
            'Use the square the b-pawn cleared. The bishop becomes a second attacker on e5.',
          ],
          [
            'Siyah e5’i piyonla korudu. Bir piyonla e5’e dördüncü yataydan saldırmayı düşün.',
            'Black protects e5 with a pawn. Look for another way to challenge that point.',
          ],
          [
            'd4 piyonu filin yolunu kesse de e5’e kendisi saldırır. ...exd4 gelirse bu kez siyah piyonu çaprazdan nasıl uzaklaştırırsın?',
            'The pawn blocks the bishop but attacks e5 itself. After ...exd4 how can you clear the black pawn off that diagonal?',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_im',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Nc3 Nxe4 O-O Bxc3',
    title: ['Møller · Neden fili hemen almadık?', 'Møller · Why leave the bishop?'],
    question: [
      'Siyah fil c3’te bir at yedi. b piyonun hazır ama e4’teki atı e hattında ne tutuyor?',
      'Black captured your knight on c3. Your b-pawn can recapture. What protects the e4 knight along the e-file?',
    ],
    principle: [
      'Taş geri almayı ertelemeden önce zorlayıcı hamleleri sırala. d5 bir ata, Re1 öteki ata tempo ile gelir.',
      'Before delaying a recapture, list your forcing moves. d5 hits one knight, Re1 the other.',
    ],
    lines: [
      {
        label: ['İki ayrı at', 'Two different knights'],
        moves: 'd5 Bf6 Re1 Ne7 Rxe4',
        verdict: 'main',
        notes: [
          [
            'c6 atına saldır. Vezirin d hattından d5’i koruyor.',
            'Hit the c6 knight. Your queen guards d5 along the file.',
          ],
          [
            'Fil c3’ten f6’ya çekildi. d5 piyonunun c6 atına saldırısı sürüyor.',
            'The bishop retreats from c3 to f6 but the c6 knight is still attacked.',
          ],
          [
            'Öteki ata geç. e4 atı e8 şahının önünde kaldı.',
            'Switch targets. The e4 knight now shields the king on e8.',
          ],
          [
            'c6 atı e7’ye gelir ve kale ile şah arasına girer.',
            'The c6 knight drops to e7 and interposes on the e-file.',
          ],
          [
            'Kale e4 atını aldı. Başta c3’teki fil yerine bu atı alarak kaleyi de oyuna kattın.',
            'By winning the e4 knight instead of recapturing the bishop on c3 you activated a rook.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        label: ['Doğal geri alış', 'Natural recapture'],
        moves: 'bxc3 d5 Bd3',
        verdict: 'alternative',
        notes: [
          [
            'Fili geri aldın. Şimdi c3 piyonu d4’ü destekliyor.',
            'Recover the bishop. Your c3 pawn now supports d4.',
          ],
          [
            'Siyah hem e4 atını korudu hem c4 filine saldırdı.',
            'Black defends the e4 knight while attacking your bishop on c4.',
          ],
          [
            'Fil d3’ten e4’e yöneldi. Bu kez atı d5 piyonu koruyor.',
            'The bishop eyes e4 from d3. Now the d5 pawn defends the knight.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_il',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Nxe4',
    title: ['Greco · Aynı hatta şah ve at', 'Greco · A king and knight on one rank'],
    question: [
      'At e4’te piyon aldı. Önce b4’teki fili değişirsen geri alan at hangi şah çekişine hedef olur?',
      'A knight took on e4. If you first exchange the bishop on b4, which check could target the recapturing knight?',
    ],
    principle: [
      'Şah çekerek rakip şahı bir çapraza çek. Vezirin şah çektiği kareden ikinci bir hedefe de saldırıp saldırmadığını kontrol et.',
      'Draw the king onto a diagonal. Then check whether your queen can attack a second target from its checking square.',
    ],
    lines: [
      {
        label: ['b3 çatalı', 'Fork on b3'],
        moves: 'Bxb4 Nxb4 Bxf7+ Kxf7 Qb3+ d5 Qxb4',
        verdict: 'main',
        notes: [
          [
            'Önce fili al. c6 atı nereye gidecek?',
            'Take the bishop first. Where is the c6 knight going?',
          ],
          [
            'At b4’e geldi. b3 ile f7 arasındaki çaprazı say.',
            'The knight lands on b4. Trace the diagonal from b3 to f7.',
          ],
          [
            'Şahı f7’ye çağır. c4 boşalınca vezirin çaprazı açılır.',
            'Invite the king to f7. Vacating c4 clears the queen’s diagonal.',
          ],
          [
            'Şah f7’ye çıktı. Vezir d1’den c2 üzerinden b3’e ulaşır.',
            'The king lands on f7. Your queen can reach b3 via c2.',
          ],
          ['b3’ten hem şah çek hem b4 atına saldır.', 'Check from b3 and attack the b4 knight at once.'],
          [
            'Siyah piyonu araya sürdü. At hâlâ b4’te.',
            'Black blocks with a pawn but the knight is still on b4.',
          ],
          [
            'Vezir atı geri aldı. c4 filini verirken hesapladığın ikinci hedef buydu.',
            'Recover the knight. This was your second target when you gave up the bishop on c4.',
          ],
        ],
        marks: {
          '2': '!',
          '4': '!',
        },
      },
      {
        label: ['Önce rok', 'Castle first'],
        moves: 'O-O Nxd2 Nbxd2',
        verdict: 'mistake',
        notes: [
          [
            'Rok yasal ama d2 filinin durumuna bak. e4 atı onu alabiliyor.',
            'Castling is legal but the e4 knight can take your bishop on d2.',
          ],
          [
            'Siyah atını b4’e götürmeye gerek kalmadan filini aldı.',
            'Black takes your bishop without putting a knight on b4.',
          ],
          [
            'Atla geri aldın ama b4’te fil duruyor. f7 ve b4 çatalının hesabı artık aynı değil.',
            'Your knight recaptures but b4 still holds a bishop. The calculation of the f7 and b4 fork has changed.',
          ],
        ],
        marks: {
          '0': '?!',
        },
      },
    ],
  },
  {
    id: 'of_if',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5',
    title: ['Kızarmış Ciğer · Fedanın hesabı', 'Fried Liver · Costing the sacrifice'],
    question: [
      'f6 atı d5’te geri aldı. Hangi iki hat aynı anda açıldı veya kapandı?',
      'The knight recaptured on d5. Which line did it clear and which did it block?',
    ],
    principle: [
      'd5’teki at filin f7’yi korumasını engeller. Buna karşılık f6 boşalınca vezire f3’ten şah çekme yolu açılır.',
      'The knight on d5 blocks your bishop’s protection of f7. In exchange, vacating f6 opens the queen’s check from f3.',
    ],
    lines: [
      {
        label: ['Şahı açığa çek', 'Draw out the king'],
        moves: 'Nxf7 Kxf7 Qf3+ Ke6 Nc3',
        verdict: 'main',
        notes: [
          [
            'Vezir ve kaleye çatal attın ama atın korunmuyor. Şah alırsa sonraki şah çekişini bul.',
            'Fork the queen and rook with an undefended knight. Find your next check if the king takes.',
          ],
          [
            'Şah f7’de. f3 ile f7 arasında artık engel yok.',
            'The king is on f7. Nothing blocks the line from f3.',
          ],
          [
            'Şah çek ve d5 atını hedefle. Fil de o ata bakıyor.',
            'Check and attack the d5 knight. Your bishop targets the same knight.',
          ],
          [
            'Şah kendi atını savunmak için merkezde kaldı. Burada otomatik mat varsayma.',
            'The king stays central to defend its knight. Do not assume a forced mate.',
          ],
          [
            'Üçüncü saldırganı getir. ...Ncb4 gelirse c2’deki çatalı da hesaba kat.',
            'Add a third attacker. If ...Ncb4 comes, account for the fork on c2.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        label: ['Lolli · Önce merkez', 'Lolli · Centre first'],
        moves: 'd4 Be7 Nxf7',
        verdict: 'alternative',
        notes: [
          [
            'd piyonunu sür. c1 filinin yolu açıldı ve e5 hedef oldu.',
            'Push the d-pawn. You free the c1 bishop and target e5.',
          ],
          [
            'Siyah f8 filini e7’ye çekip roka hazırlandı. g5 atın artık filin hedefi.',
            'Black prepares to castle by developing to e7. Your g5 knight is now under attack.',
          ],
          [
            'Aynı çatalı bir hamle sonra denedin. Şah alırsa Qf3+ fikri yine var, ama d4 piyonu e5’e de saldırıyor.',
            'Try the fork a move later. If the king takes, Qf3+ remains possible and the d4 pawn pressures e5.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    id: 'of_id',
    group: 'course_italian',
    setup: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 b5',
    title: ['Ulvestad · b5 hangi hattı kesiyor?', 'Ulvestad · What does b5 interrupt?'],
    question: [
      'Siyah b piyonuyla filini tehdit ediyor. Çekilirsen ...Nd4 fikrine nasıl cevap vereceksin?',
      'Black attacks your bishop with a b-pawn. How will you answer ...Nd4 after retreating?',
    ],
    principle: [
      'Rakip bir kanat piyonu verdiğinde merkezde kazanacağı tempoyu hesapla. ...Qxd5 hem d5’i geri alır hem g2’ye bakar.',
      'When offered a wing pawn, count the central tempi your opponent gains. ...Qxd5 both recovers d5 and targets g2.',
    ],
    lines: [
      {
        label: ['Eve dönüş', 'Back home'],
        moves: 'Bf1 Nd4 c3',
        verdict: 'main',
        notes: [
          [
            'Fil f1’e dönerek g2’yi korur. Bedeli, kısa rokun gecikmesi.',
            'The bishop returns home to defend g2. You temporarily lose the option to castle short.',
          ],
          [
            'At d4’ten c2’ye göz dikti. Vezirin c2’yi savunuyor ama at burada kalmasın.',
            'The knight eyes c2 from d4. Your queen guards c2 but challenge the knight now.',
          ],
          [
            'Atı sürerken d4’e piyonla denetim kur. Bir sonraki ...Nxd5 olasılığını incele.',
            'Drive the knight and control d4 with a pawn. Check whether ...Nxd5 is coming.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        label: ['Piyonu al', 'Take the pawn'],
        moves: 'Bxb5 Qxd5 Bxc6+ Qxc6',
        verdict: 'alternative',
        notes: [
          [
            'Piyonu aldın. Fil c6 atını şaha bağlıyor ama d5’i kim savunuyor?',
            'You win a pawn. The bishop pins c6 but who defends d5?',
          ],
          [
            'Vezir d5’ten hem g2’yi hem b5 filini hedefliyor.',
            'The queen hits both g2 and the bishop on b5.',
          ],
          [
            'Şah çekerek fili değiş. Siyahın vezirini d5’ten uzaklaştırıyorsun.',
            'Trade the bishop with check. You draw the queen away from d5.',
          ],
          [
            'Vezir c6’dan g2’ye hâlâ bakıyor. Fil çiftini verdin, şimdi ilk iş g2’yi düşün.',
            'The queen still eyes g2 from c6. Having given up the bishop pair, check on g2 first.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_va',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nc6',
    title: ['İki at karşı karşıya · Hangi kanat?', 'Two knights face off · Which wing?'],
    question: [
      'Siyah atını f6 yerine c6’ya koydu. f4 sürüp piyonu verirsen e5 ile hangi atı kovabilirsin?',
      'Black chose c6 rather than f6. If you gambit the f-pawn, which knight could e5 drive away?',
    ],
    principle: [
      'f6’da at yokken e5 bir tempo kazanmaz. Piyon fedasının karşılığını baştan hesapla. Daha sakin bir yol da e4’ü g2’den korumak.',
      'With no knight on f6, e5 buys no tempo. Recalculate the gambit. For a quieter game defend e4 from g2.',
    ],
    lines: [
      {
        label: ['Fili hazırlamak', 'Prepare the bishop'],
        moves: 'g3 Nf6 Bg2',
        verdict: 'main',
        notes: [
          [
            'g2’yi boşalt. Fil bu kareden e4 ve d5’e bakacak.',
            'Vacate g2. From there the bishop will watch e4 and d5.',
          ],
          [
            'Şimdi f6 atı e4’e saldırdı. c3 atın şimdilik koruyor.',
            'The f6 knight now attacks e4. Your c3 knight guards it for now.',
          ],
          [
            'e4 iki kez korunuyor. c3 atını ileride d5’e götürebilirsin.',
            'With e4 defended twice, you can consider moving the c3 knight to d5.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Piyon fedası', 'Pawn offer'],
        moves: 'f4 exf4 Nf3',
        verdict: 'alternative',
        notes: [
          ['e5’i sorgula. f hattının açılmasını istiyorsun.', 'Challenge e5 and seek an open f-file.'],
          [
            'Piyon f4’te. Şimdi e5 sürersen c6 atına saldırmadığını fark et.',
            'The pawn lands on f4. Notice that e5 would not hit the c6 knight.',
          ],
          [
            'Önce ...Qh4+ girişini kes. Siyah ...g5 ile fazla piyonu destekleyebilir.',
            'Stop ...Qh4+ first. Black can try to hold the extra pawn with ...g5.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    id: 'of_vb',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nc6 f4 exf4',
    title: ['h4 şahı · Önlemek mi izin vermek mi?', 'A check on h4 · Prevent it or allow it?'],
    question: [
      'f2 boşaldı. Siyahın veziri d8’den hangi kareye gelirse şah çeker? Önce bu yolu işaretle.',
      'f2 is vacant. From which square can the queen on d8 check? Trace the route first.',
    ],
    principle: [
      'f piyonunu sürünce şahın e1–h4 çaprazına açılır. d4 ile merkezi almanın bedeli rok hakkın olabilir.',
      'A moving f-pawn exposes the e1–h4 diagonal. Taking the centre with d4 may cost castling rights.',
    ],
    lines: [
      {
        label: ['Atla savun', 'Knight defence'],
        moves: 'Nf3 g5 h4',
        verdict: 'main',
        notes: [
          [
            'At h4’ü kontrol ediyor. Şimdi ...Qh4+ gelirse Nxh4 oynayabilirsin.',
            'The knight covers h4. Now ...Qh4+ would allow Nxh4.',
          ],
          [
            'Siyah f4’ü piyonla korudu. Bu desteği nasıl sarsarsın?',
            'Black supports f4 with a pawn. How could you undermine it?',
          ],
          [
            'g5’e saldır. ...g4 ile atın kovulabileceğini şimdiden hesaba kat.',
            'Attack g5. Prepare for ...g4 chasing your knight.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Steinitz’in tercihi', 'Steinitz’s choice'],
        moves: 'd4 Qh4+ Ke2',
        verdict: 'alternative',
        notes: [
          [
            'Merkezi işgal ederken c1 filini f4’e açtın. Şah çekişine hazırsın, değil mi?',
            'Take central space and open the c1 bishop toward f4. Are you ready for a check?',
          ],
          [
            'Vezir h4’ten şah çekti. g3 ile araya girdiğinde f4 piyonunu unutma.',
            'The queen checks from h4. If you interpose g3, remember the pawn on f4.',
          ],
          [
            'Şah e2’de. Rok hakkın gitti, f1 filinin çıkışı da zorlaştı. Bu bedeli hesaba katmadan girme.',
            'The king on e2 loses castling rights and obstructs the f1 bishop. Weigh that price before choosing this line.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
    ],
  },
  {
    id: 'of_vc',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nc6 f4 exf4 Nf3 g5',
    title: ['g piyonunun takibi', 'Chasing the g-pawn'],
    question: [
      'Siyah fazla piyonu g5 ile zincire bağladı. Saldırıyı kanattan mı, merkezden mi başlatacaksın?',
      'Black chains the extra pawn to g5. Will you break from the wing or the centre?',
    ],
    principle: [
      'g4’e kadar gelen piyon atına saldırır. Karşı tehdit ararken atın f3’te alınmasından sonraki vezir konumunu da hesapla.',
      'A pawn reaching g4 hits your knight. When seeking counterplay, calculate where your queen lands if Black captures on f3.',
    ],
    lines: [
      {
        label: ['Zinciri sars', 'Undermine the chain'],
        moves: 'h4 g4 Ng5',
        verdict: 'main',
        notes: [
          [
            'h4 g5’e saldırır. g piyonu ilerlerse f4’ü artık tutamaz.',
            'Attack g5. If the g-pawn advances it stops guarding f4.',
          ],
          [
            'Atın tehdit altında. g5 boşaldı ve h4 piyonu orayı koruyor.',
            'Your knight is attacked. The h4 pawn covers the newly vacant g5 square.',
          ],
          [
            'At f7’ye saldırdı. ...h6 gelirse atın ikinci kaçışını da hesapla. g1’e geri dönmek de düşünülebilirdi.',
            'The knight hits f7. Plan a second retreat if ...h6 follows. Returning to g1 was another possibility.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Önce merkez', 'Centre first'],
        moves: 'd4 g4 Bc4',
        verdict: 'alternative',
        notes: [
          [
            'd4 ile c1 filini oyuna kat. Siyah g4 sürerse şah kanadına karşı tehdidin hazır olsun.',
            'Open the c1 bishop with d4. Prepare a kingside counterthreat in case of ...g4.',
          ],
          [
            'Atını kurtarmak için bir hamlen var. Ya rakibin şahına daha hızlı varabilirsen?',
            'You have one move to save the knight. Can you reach the opposing king first?',
          ],
          [
            'f7’ye baskı kurup roka hazırlan. ...gxf3 sonrası kısa rok ile kaleyi f hattına getirebilirsin. Atı bilerek bırakıyorsun, zorunlu mat yok.',
            'Hit f7 and prepare to castle. After ...gxf3 castling can bring a rook to the f-file. This is a deliberate sacrifice with no guaranteed mate.',
          ],
        ],
        marks: {
          '0': '!?',
        },
      },
      {
        label: ['Yanlış atı oynatmak', 'Moving the wrong knight'],
        moves: 'd4 g4 Nd5 gxf3 Qxf3 Nxd4',
        verdict: 'mistake',
        notes: [
          [
            'd4 c1 filine yol açtı. Siyahın önceliği atını kovmak olabilir.',
            'Open the c1 bishop. Black may prioritise chasing your knight.',
          ],
          [
            'Piyon f3’e bakıyor. Hangi atın tehdit altında olduğunu tekrar kontrol et.',
            'The pawn attacks f3. Check again which knight is in danger.',
          ],
          [
            'c3 atı c7’ye göz dikti ama f3 atını savunmuyor.',
            'The c3 knight eyes c7 but leaves the f3 knight exposed.',
          ],
          [
            'Atı kaybettin. Vezirle alırsan rakibin hangi taşı tempo kazanır?',
            'Your knight falls. Which black piece will gain time after a queen recapture?',
          ],
          [
            'Vezir f3’e çıktı. c6 atının sıçrayabileceği merkezi kareyi ara.',
            'The queen comes to f3. Find the central square the c6 knight can use.',
          ],
          [
            'At hem vezire hem c2’ye saldırıyor. c7 tehdidin kendi kaybını karşılamadı.',
            'The knight attacks both queen and c2. Your threat to c7 failed to compensate for the lost piece.',
          ],
        ],
        marks: {
          '2': '?',
        },
      },
    ],
  },
  {
    id: 'of_vd',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 d6',
    title: ['...d6 · Vezir ne zaman çıkabilir?', '...d6 · When can the queen emerge?'],
    question: [
      'Siyah e5’i savundu ama c6’ya henüz at gelmedi. d4’te alırsa vezirini kim hemen alabilir?',
      'Black defended e5 but has no knight on c6 yet. After an exchange on d4, who could take your queen immediately?',
    ],
    principle: [
      'Bir vezir çıkışını değerlendirirken iki tehlikeyi ayır. Rakip veziri hemen alabilir mi, yoksa gelişirken tempo mu kazanır?',
      'Distinguish two risks. Can the opponent capture your queen immediately or only gain time by developing?',
    ],
    lines: [
      {
        label: ['Doğrudan merkez', 'Straight to the centre'],
        moves: 'd4 exd4 Qxd4',
        verdict: 'main',
        notes: [
          [
            'd4 ile değişim öner. Siyahın iki atı da ilk karelerinde.',
            'Offer a central exchange. Both black knights are still at home.',
          ],
          [
            'e5 boşaldı. c6’dan d4’e saldıran bir at yok.',
            'The pawn vacates e5. No knight attacks d4 from c6.',
          ],
          [
            'Geri alış güvenli. ...Nc6 gelirse veziri oynatıp bir tempo vermen gerekecek.',
            'The recapture is safe. After ...Nc6 you will have to spend a tempo moving your queen.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Şah çekişini önle', 'Stop the check'],
        moves: 'f4 exf4 Nf3',
        verdict: 'alternative',
        notes: [
          [
            'f4 de e5’i zorlar. Şimdi şahın h4’ten gelebilecek şah çekişine açık.',
            'The f-pawn also challenges e5. Now your king is exposed to a check from h4.',
          ],
          ['Siyah aldı. Vezirin d8–h4 yolunu takip et.', 'Black accepts. Trace the d8–h4 route.'],
          [
            'At h4’ü tuttu. Siyahın ...g5 ile f4’ü desteklemesine karşı d4 ile fili devreye sokabilirsin.',
            'The knight guards h4. If Black supports f4 with ...g5 you can bring the bishop into play with d4.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_ve',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nf6 f4 d5',
    title: ['Gambitte iki alış · Hangi piyon?', 'Two gambit captures · Which pawn?'],
    question: [
      'Siyah d5 sürdü. Şimdi iki yönde de alabilirsin. f6 atını hangi piyon yerinden eder?',
      'Black pushed d5. You can capture in two directions. Which pawn dislodges the f6 knight?',
    ],
    principle: [
      'fxe5 sonrasında e4’e bir at, exd5 sonrasında ise bir piyon gelebilir. Bu değişim f3’ün güvenliğini belirler.',
      'After fxe5 a knight can occupy e4. After exd5 a pawn can occupy it. That changes the safety of f3.',
    ],
    lines: [
      {
        label: ['At gelirse', 'If a knight comes'],
        moves: 'fxe5 Nxe4 Nf3',
        verdict: 'main',
        notes: [
          [
            'f piyonu e5’ten ata saldırıyor. Kendi e4 piyonunu da hesaba kat.',
            'The f-pawn attacks the knight from e5. Remember your own pawn on e4.',
          ],
          [
            'At piyonunu aldı ve c3 atına saldırdı. f3 karesini bu at tutmuyor.',
            'The knight captures and hits c3. It does not control f3.',
          ],
          ['Atı doğal karesine çıkararak e5’i savun ve h4’ü tut.', 'Develop to defend e5 and cover h4.'],
        ],
        marks: {},
      },
      {
        label: ['Piyon gelirse', 'If a pawn comes'],
        moves: 'exd5 e4 d3',
        verdict: 'alternative',
        notes: [
          [
            'e piyonuyla aldın. d5’ten c6 ve e6’yı kontrol ediyorsun.',
            'The e-pawn captures. It covers c6 and e6 from d5.',
          ],
          [
            'Siyah e4 sürerek f3’ü tuttu. Şimdi aynı at çıkışı taş kaybettirebilir.',
            'Black advances to e4 and controls f3. The same development could now lose a piece.',
          ],
          [
            'd3 ile e4’ü sorgula. g1 atını sürmeden önce bu piyonu uzaklaştırmak istiyorsun.',
            'Challenge e4 with d3. Remove that pawn before developing the g1 knight to f3.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_vf',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nf6 g3 d5',
    title: ['Fianşetto · Filin önünü aç', 'Fianchetto · Clear the diagonal'],
    question: [
      'Siyah ...d5 ile beklemedi. e4 piyonun alınırsa g2’den gelişecek fil önce hangi kareye bakar?',
      'Black wasted no time playing ...d5. If your e4 pawn disappears, which central square will the g2 bishop see beyond it?',
    ],
    principle: [
      'e4’ü boşaltmak g2 filine d5’i açar. Geri alışın türü, oyuna tempoyla hangi tarafın taş sokacağını değiştirir.',
      'Vacating e4 opens the g2 bishop toward d5. The recapture determines which side can develop with tempo.',
    ],
    lines: [
      {
        label: ['At geri alırsa', 'Knight recapture'],
        moves: 'exd5 Nxd5 Bg2',
        verdict: 'main',
        notes: [
          [
            'd5’te alarak e4’ü boşalt. Henüz fil g2’de değil ama yolunu gör.',
            'Capture on d5 and clear e4. Visualise the bishop on g2 before it arrives.',
          ],
          [
            'At d5’e geldi. g2’den oraya kadar blokaj var mı?',
            'The knight reaches d5. Is anything blocking the line from g2?',
          ],
          [
            'Fil gelişirken ata saldırır. ...Nxc3 sonrası bxc3 ile piyon yapındaki değişikliği incele.',
            'Develop with an attack on the knight. After ...Nxc3 bxc3 inspect your changed pawn structure.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Siyah piyon önerirse', 'Black offers a pawn'],
        moves: 'exd5 c6 dxc6',
        verdict: 'alternative',
        notes: [
          [
            'Aynı alıştan sonra bu kez b8 atını izle.',
            'After the same capture keep your eyes on the b8 knight.',
          ],
          [
            'Siyah ...c6 sürdü. Hemen geri almadı, taş geliştirme karşılığında piyon önerdi.',
            'Instead of recapturing Black offers a pawn for development with ...c6.',
          ],
          [
            'Piyonu aldın ama ...Nxc6 ile Siyah ikinci atını oyuna sokacak. Senin g1 atın hâlâ yerinde.',
            'You accept, but ...Nxc6 brings Black’s second knight into play while yours is still on g1.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_vg',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nc6 g3 Nf6 Bg2 Bc5 Nge2 d5',
    title: ['İki at · Hangisi d5’te alır?', 'Two knights · Which one takes on d5?'],
    question: [
      'd5’i hem e4 piyonu hem c3 atı alabilir. Siyahın c6 atının d4’e gelişini de hesabına ekle.',
      'Both your pawn on e4 and knight on c3 can take d5. Account for the c6 knight jumping to d4.',
    ],
    principle: [
      'd5’teki piyon c6 atını sürer ama d4’e basmaz. Geri alış sırası, g2 filinin ve e2 atının görevlerini değiştirir.',
      'A pawn on d5 attacks c6 but not d4. The capture order changes the jobs of the g2 bishop and e2 knight.',
    ],
    lines: [
      {
        label: ['Önce piyon', 'Pawn first'],
        moves: 'exd5 Nd4 h3',
        verdict: 'main',
        notes: [
          [
            'e4’ü boşaltarak g2 filinin desteğini d5’e taşı. c6 atı saldırıda.',
            'Clear e4 to bring your bishop’s support to d5. Attack the c6 knight.',
          ],
          [
            'At d4’e gelerek e2 atına saldırdı. c8 filinin g4’e çıkışını da izle.',
            'The knight attacks e2 from d4. Watch for the c8 bishop coming to g4.',
          ],
          [
            'h3 g4’ü kontrol eder. ...Bg4 ile vezire karşı açmaz kurmayı zorlaştırdın.',
            'Cover g4 to discourage ...Bg4 pinning your knight to the queen.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Önce at', 'Knight first'],
        moves: 'Nxd5 Nxd5 exd5',
        verdict: 'alternative',
        notes: [
          ['c3 atıyla alırken f6 atını hedefle.', 'Take with the c3 knight and attack f6.'],
          [
            'f6 atı geri aldı. d5’te piyonla alma sırası şimdi sende.',
            'The f6 knight recaptures. You can now take with the pawn.',
          ],
          [
            'd5’teki piyonu fil koruyor. ...Nb4 gelirse c2’yi ve d5’i aynı anda kontrol et.',
            'Your bishop backs the pawn on d5. After ...Nb4 check on both c2 and d5.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_vh',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Bc5',
    title: ['Siyah fil c5’te · Şimdi mi d4?', 'Black bishop on c5 · Is it time for d4?'],
    question: [
      'Fil f2’ye bakıyor. Merkeze bir piyon sürerek hem bu çaprazı kesmek hem de file saldırmak için ne hazırlarsın?',
      'The bishop eyes f2. How can you prepare a pawn advance that blocks its diagonal and attacks it?',
    ],
    principle: [
      'd4 iki iş görür ama ...exd4 sonrasına bir geri alış hazırla. Alternatif olarak d3 ile e4’ü sağlam tutabilirsin.',
      'A d4 push serves two purposes but prepare a recapture after ...exd4. A quieter option is to support e4 with d3.',
    ],
    lines: [
      {
        label: ['Ata görev ver', 'Give the knight a job'],
        moves: 'Nf3 d6 d4',
        verdict: 'main',
        notes: [
          [
            'At f3’ten d4’ü destekler. e5’e de saldırdı.',
            'The knight supports d4 from f3 and attacks e5.',
          ],
          [
            'Siyah e5’i korudu. c5 filinin geri çekilebileceği d6 karesi artık dolu.',
            'Black guards e5 and occupies d6, a potential retreat for the bishop.',
          ],
          [
            'Filin f2’ye yolu kesildi. ...exd4 gelirse Nxd4 ile merkezde at kurabilirsin.',
            'Block the bishop’s path to f2. After ...exd4 you can centralise with Nxd4.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Filini karşıya çıkar', 'Mirror the bishop'],
        moves: 'Bc4 Nf6 d3',
        verdict: 'alternative',
        notes: [
          [
            'Sen de f7’ye bak. Şimdilik e4 piyonunu c3 atı tutuyor.',
            'Aim at f7. Your c3 knight guards e4 for now.',
          ],
          [
            'f6 atı e4’e saldırdı. ...Nxe4 Nxe4 d5 çatalını hatırla.',
            'The knight attacks e4. Remember the ...Nxe4 Nxe4 d5 fork.',
          ],
          [
            'd3 ile e4’e ikinci savunucu ekle. Artık ...Nxe4 gelirse piyonla alabilirsin.',
            'A second defender arrives. On ...Nxe4 you can now recapture with a pawn.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_vi',
    group: 'course_vienna',
    setup: 'e4 e5 Nc3 Nf6 Bc4 Bb4',
    title: ['b4 fili · Açmaz ne zaman başlar?', 'The b4 bishop · When does the pin begin?'],
    question: [
      'c3 atını şaha bağlayan fil gibi görünüyor. d2 piyonun yerindeyken gerçekten bir açmaz var mı?',
      'The bishop appears to pin your knight to the king. Is that true while your pawn is still on d2?',
    ],
    principle: [
      'Bir piyon sürerken arkasında açtığın hattı da düşün. d3 e4’ü korur ama c3 atını şaha bağlar. Rok yapmak bu bağı kaldırır.',
      'Consider the line a pawn clears behind it. Playing d3 guards e4 but pins the c3 knight. Castling breaks that pin.',
    ],
    lines: [
      {
        label: ['Önce e4', 'Guard e4 first'],
        moves: 'd3 d5 exd5',
        verdict: 'main',
        notes: [
          [
            'Piyon artık e4’ü koruyor. d2 boşaldığı için c3 atı tek başına şahın önünde.',
            'The pawn now guards e4. With d2 empty only the c3 knight shields your king.',
          ],
          [
            'Siyah d5 ile merkezde fil ve piyona saldırdı. c3 atın d5’te alamaz.',
            'Black attacks bishop and pawn with ...d5. Your c3 knight cannot take on d5.',
          ],
          [
            'Piyonla alarak filini kurtar. Açmazı kırmak için Bd2 veya kısa rok hazırlığını düşün.',
            'Use the pawn to relieve the bishop. Consider Bd2 or preparing to castle to break the pin.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Önce rok hazırlığı', 'Prepare to castle'],
        moves: 'Nge2 O-O O-O',
        verdict: 'alternative',
        notes: [
          [
            'g1 atını e2’ye getir. ...Bxc3 gelirse piyon yapını bozmadan atla alabilirsin.',
            'Bring the g1 knight to e2. After ...Bxc3 a knight can recapture without disturbing your pawns.',
          ],
          [
            'Siyah önce rok yaptı. Şahın hâlâ e1’de, d2 hâlâ dolu.',
            'Black castles first. Your king is still on e1 and d2 remains occupied.',
          ],
          [
            'Şah g1’e geçti. d piyonunu sürdüğünde artık c3 atın şaha bağlı kalmayacak.',
            'The king reaches g1. Moving the d-pawn will no longer pin the c3 knight to it.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_sa',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nxd4',
    title: ['Erken at değişimi · Güvenli vezir', 'Early knight trade · Safe queen'],
    question: [
      'Bir önceki konumda Qxd4 taş kaybettiriyordu. c6’da artık hangi taş eksik?',
      'A queen capture on d4 used to lose material. What is missing from c6 now?',
    ],
    principle: [
      'Veziri tehdit edebilecek at değişildiyse geri alışın bedeli düşer. Merkezdeki veziri c piyonu hâlâ kovalayabilir.',
      'Once the knight that could hit your queen is exchanged, recapturing costs less. The c-pawn can still chase the queen.',
    ],
    lines: [
      {
        label: ['Siyah çekingen oynarsa', 'Quiet defence'],
        moves: 'Qxd4 d6 Nc3',
        verdict: 'main',
        notes: [
          [
            'c6 atı d4’teydi. Onu alınca vezire saldıracak diğer at çok uzakta.',
            'The c6 knight reached d4. Once it falls the other knight is too far away to strike.',
          ],
          [
            'Siyah c8 filinin yolunu açtı. ...c5 ile vezirine saldırabilir.',
            'Black frees the c8 bishop and could chase your queen with ...c5.',
          ],
          [
            'e4’ü destekle. Vezir d2’ye çekilirse uzun rok için c1 filini de çıkar.',
            'Support e4. If your queen retreats to d2, develop the c1 bishop to prepare long castling.',
          ],
        ],
        marks: {},
      },
      {
        label: ['At gelişirse', 'Knight development'],
        moves: 'Qxd4 Nf6 e5',
        verdict: 'alternative',
        notes: [
          ['Vezir merkezde e5’i de destekliyor.', 'The central queen also covers e5.'],
          [
            'At e4’e saldırdı ama e5 karesini hangi piyon koruyor?',
            'The knight attacks e4. Which pawn guards e5?',
          ],
          [
            'Piyonu vezirin desteğiyle sür. ...c5 ile vezirine karşı saldırı gelirse at tehdidini unutma.',
            'Advance with the queen’s backing. If ...c5 hits the queen remember that you are attacking a knight.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
    ],
  },
  {
    id: 'of_sb',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bb4+',
    title: ['b4 şahı · Hangi taşla kapatmalı?', 'Check on b4 · How to block?'],
    question: [
      'Araya girecek taşın bir sonraki görevi ne? d4’ü tutmakla e4’ü tutmak arasında seçim yap.',
      'What will your blocking piece do next? Choose between defending d4 and e4.',
    ],
    principle: [
      'c3 file saldırır ve d4’ü savunur. Nc3 ise e4’ü tutan bir at geliştirir ama bu at şahın önünde bağlı kalır.',
      'A pawn on c3 hits the bishop and guards d4. A knight on c3 covers e4 but is pinned to the king.',
    ],
    lines: [
      {
        label: ['Tempo ile kapat', 'Block with tempo'],
        moves: 'c3 Bc5 Be3',
        verdict: 'main',
        notes: [
          [
            'Şahı kapatıp fili kov. b1 atının doğal karesini kullandın.',
            'Block the check and chase the bishop at the cost of the b1 knight’s natural square.',
          ],
          [
            'Fil c5’ten d4 atına saldırıyor. c3 piyonu onu destekliyor.',
            'The bishop attacks d4 from c5. Your c3 pawn backs the knight.',
          ],
          [
            'Bir savunucu daha ekle. c1 boşalınca d2 üzerinden vezir kanadını geliştirebilirsin.',
            'Add a defender. With c1 clear consider developing the queenside via d2.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Gelişerek kapat', 'Develop to block'],
        moves: 'Nc3 Nf6 Nxc6',
        verdict: 'alternative',
        notes: [
          [
            'At şahı örttü. e4’e baksa da açmaz sürerken kıpırdayamaz.',
            'The knight shields the king. It eyes e4 but cannot move while pinned.',
          ],
          [
            'Siyah e4’e saldırdı. Savunmaya geçmeden önce c6’ya bak.',
            'Black attacks e4. Look at c6 before defending.',
          ],
          [
            'd4 atı c6’da alınca d8 vezirine saldırdı. Bu tempo sana e4 için zaman kazandırır.',
            'Capturing on c6 with your d4 knight hits the queen on d8, buying time to deal with e4.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_sc',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6',
    title: ['Vezir f6’da · c7’ye dalmadan önce', 'Queen on f6 · Before attacking c7'],
    question: [
      'd4 atı b5’e giderse c5 filinin yolu nereye açılır? Vezirin h4 üzerinden şahını hesapla.',
      'If your d4 knight jumps to b5, where can the bishop on c5 go? Calculate the queen check from h4.',
    ],
    principle: [
      'Bir atı ileri sürerken arkasında açtığı çaprazı kontrol et. e3 filini f piyonuyla almak şahının önünü açabilir.',
      'Before a knight jumps inspect the diagonal it clears. Recapturing on e3 with the f-pawn can expose your king.',
    ],
    lines: [
      {
        label: ['Merkezde kal', 'Hold the centre'],
        moves: 'c3 Nge7 Qd2',
        verdict: 'main',
        notes: [
          [
            'Piyonla d4’ü koru. İleride ...Bxd4 gelirse filini yerinde bırakabilirsin.',
            'Guard d4 with a pawn. After ...Bxd4 you could leave your bishop in place.',
          ],
          [
            'Siyah roka hazırlanırken d5’i de kontrol ediyor.',
            'Black prepares to castle and covers d5.',
          ],
          [
            'Veziri e3 filinin arkasına koy. b1 atını geliştirince uzun rok seçeneğin olur.',
            'Place your queen behind the e3 bishop. Developing the b1 knight will enable long castling.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Erken çatal arayışı', 'Premature fork'],
        moves: 'Nb5 Bxe3 fxe3 Qh4+',
        verdict: 'mistake',
        notes: [
          ['At c7’ye göz dikti ama d4 boşaldı.', 'The knight targets c7 but vacates d4.'],
          [
            'Fil e3’ü aldı. f piyonu yerinden ayrılacak.',
            'The bishop captures on e3. Your f-pawn is about to move.',
          ],
          ['Cevabın h4–e1 çaprazını açtı.', 'Your recapture clears the h4–e1 diagonal.'],
          [
            'Şah çekince rakip c7 çatalından önce oynuyor. g3 sürersen vezirin e4 piyonuna baktığını da gör.',
            'Black checks before you can fork on c7. If you block with g3, notice the queen also eyes e4.',
          ],
        ],
        marks: {
          '0': '?!',
        },
      },
    ],
  },
  {
    id: 'of_sd',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7',
    title: ['e3’ü hangi at savunur?', 'Which knight can defend e3?'],
    question: [
      'Siyah rok için hazır. d4 atını çekersen ...Bxe3’e piyon dışında hangi taşla cevap verebilirsin?',
      'Black can castle now. If your d4 knight moves, what could recapture on e3 instead of a pawn?',
    ],
    principle: [
      'c2 geri çekilişi e3’ü tutar. b5’e sıçramak aynı çaprazı açar ama e3’e yetişemez.',
      'Retreating to c2 covers e3. Jumping to b5 opens the same diagonal without covering e3.',
    ],
    lines: [
      {
        label: ['Fili geliştir', 'Develop the bishop'],
        moves: 'Bb5 O-O O-O',
        verdict: 'main',
        notes: [
          [
            'Fil c6 atına saldırır. Atın arkasında d7 piyonu var, mutlak açmaz yok.',
            'Attack c6 with your bishop. The d7 pawn stands behind the knight so there is no absolute pin.',
          ],
          [
            'Siyah şahı merkezden çıkardı. d4 baskısı sürüyor.',
            'Black castles. The pressure on d4 remains.',
          ],
          [
            'Şahını koru ve d4’ü şimdilik atınla kapalı tut.',
            'Bring your king to safety and keep your knight blocking d4 for now.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Savunarak çekil', 'Defensive retreat'],
        moves: 'Nc2 Bxe3 Nxe3',
        verdict: 'alternative',
        notes: [
          [
            'c2’ye gelerek e3’ü tut. c5 filinin yolunu bilerek açtın.',
            'Cover e3 from c2. You have deliberately opened the bishop’s path.',
          ],
          [
            'Siyah e3’te aldı. f piyonuna ihtiyacın var mı?',
            'Black takes on e3. Do you need your f-pawn?',
          ],
          [
            'At merkezde, f2 yerinde kaldı. ...Qh4 artık şah çekmiyor.',
            'Your knight returns centrally with the f2 pawn intact. ...Qh4 is no longer check.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
    ],
  },
  {
    id: 'of_se',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6',
    title: ['Çifte c piyonları · Şimdi mi e5?', 'Doubled c-pawns · Push e5 now?'],
    question: [
      'Siyah b piyonu ile geri aldı. e4’ü ileri sürmek ve savunmak arasında hangi fark var?',
      'Black recaptured with the b-pawn. Compare advancing e4 with defending it.',
    ],
    principle: [
      'e5 ata tempo ile saldırır ama ...Qe7 açmazını davet eder. Nd2 e4’ü tutar ama c1 filinin yolunu keser.',
      'Playing e5 hits the knight but invites the ...Qe7 pin. Nd2 guards e4 but obstructs the c1 bishop.',
    ],
    lines: [
      {
        label: ['İleri sür', 'Push ahead'],
        moves: 'e5 Qe7 Qe2',
        verdict: 'main',
        notes: [
          [
            'e5 ile f6 atına saldır. e hattındaki şahını gözden kaçırma.',
            'Attack f6 with e5. Remember your king on the e-file.',
          ],
          [
            'Vezir e5 piyonunu açmaza aldı. exf6 yasal değil.',
            'The queen pins e5. Taking on f6 is illegal.',
          ],
          [
            'Kendi vezirini araya koy. At tekrar tehdit altında ama f1 filinin çıkışı daraldı.',
            'Interpose your queen. The knight is threatened again but your f1 bishop has less room.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Yerinde tut', 'Hold the pawn'],
        moves: 'Nd2 d5 Bd3',
        verdict: 'alternative',
        notes: [
          [
            'At e4’ü savunur. d2’yi kullandığın için c1 filinin gelişimini ayrıca planla.',
            'Defend e4. With d2 occupied plan how the c1 bishop will develop.',
          ],
          ['Siyah d5’i sürüp e4’e ikinci kez saldırdı.', 'Black advances to d5 and attacks e4 again.'],
          [
            'Fil d3’ten e4’ü savundu. Şimdi kısa rok yapabilirsin.',
            'The bishop supports e4 from d3 and clears the path for castling.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_sf',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 c3 dxc3',
    title: ['Göring · Kaç piyon vermeli?', 'Göring · How many pawns?'],
    question: [
      'Siyah c3’te aldı ve b2’ye bakıyor. Piyonu şimdi alırsan hangi taşın, beklersen hangi filin gelişir?',
      'Black took on c3 and eyes b2. Which piece develops if you capture now, which bishop if you wait?',
    ],
    principle: [
      'İkinci piyon fedası b2’yi file açar. Karşılığını ölçmek için Siyah rok yapmadan önce oyuna kaç taş katabileceğini say.',
      'A second pawn offer clears b2 for a bishop. Count how many pieces you can mobilise before Black castles.',
    ],
    lines: [
      {
        label: ['Bir piyon ver', 'Offer one pawn'],
        moves: 'Nxc3 Bb4 Bc4',
        verdict: 'main',
        notes: [
          [
            'Atını doğal karesine geliştirerek rakibin ileri piyonunu ortadan kaldır.',
            'Develop to a natural square while removing the advanced pawn.',
          ],
          [
            'Fil atı şaha bağladı. d2 ve c2 artık boş.',
            'The bishop pins your knight. Both d2 and c2 are vacant.',
          ],
          [
            'f7’ye bak ve rok hazırla. Qb3 için c2 yolu açık.',
            'Target f7 and prepare to castle. The path through c2 to b3 is open.',
          ],
        ],
        marks: {},
      },
      {
        label: ['İkinci piyon', 'A second pawn'],
        moves: 'Bc4 cxb2 Bxb2',
        verdict: 'alternative',
        notes: [
          [
            'Önce fili çıkar. c3’teki piyon b2’ye inerse a1 kalen tehlikede.',
            'Develop the bishop first. If the pawn reaches b2 it will attack a1.',
          ],
          [
            'Siyah ikinci fazla piyonu aldı ve kaleye saldırdı.',
            'Black takes a second extra pawn and attacks your rook.',
          ],
          [
            'b2 fili e5 ve g7’ye bakıyor. İki filini de geliştirdin ama iki piyon geridesin.',
            'The b2 bishop eyes e5 and g7. Both bishops are out at the cost of two pawns.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_sg',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 c3 d5',
    title: ['Göring reddedildi · Alış sırası', 'Göring declined · Capture order'],
    question: [
      'd4 ve d5’te iki siyah piyon var. Hangisini bırakırsan f3 atına tempo ile saldırabilir?',
      'Black has pawns on d4 and d5. Which one could capture with an attack on f3?',
    ],
    principle: [
      'Bir alışın değerini tahtada kalan rakip piyon belirleyebilir. d5 piyonunun e4’te almasına izin verirsen atını da sürer.',
      'The enemy pawn you leave behind may decide the value of a capture. A pawn capturing on e4 also drives your knight away.',
    ],
    lines: [
      {
        label: ['Önce d5', 'Take d5 first'],
        moves: 'exd5 Qxd5 cxd4',
        verdict: 'main',
        notes: [
          [
            'e4’ü boşaltarak ...dxe4 tehdidini ortadan kaldır.',
            'Vacate e4 and eliminate the threat of ...dxe4.',
          ],
          [
            'Siyah vezirle geri aldı. d4 piyonu hâlâ hedef.',
            'Black recaptures with the queen. The d4 pawn is still a target.',
          ],
          [
            'Piyon dengesi kuruldu. d4’teki piyonu f3 atı ve d1 veziri destekliyor.',
            'Material is level. The f3 knight and d1 queen defend d4.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        label: ['Önce d4', 'Take d4 first'],
        moves: 'cxd4 dxe4 Ne5 Qxd4',
        verdict: 'mistake',
        notes: [
          [
            'Piyonu geri aldın ama d5 piyonu e4’e bakıyor.',
            'You recover a pawn but the d5 pawn eyes e4.',
          ],
          [
            'Siyah alarak atını kovuyor. d hattı da vezire açıldı.',
            'Black captures with tempo on your knight and opens the d-file for the queen.',
          ],
          [
            'At e5’e gelerek c6’ya saldırdı ama d4’ü bıraktı.',
            'The knight attacks c6 from e5 but stops defending d4.',
          ],
          [
            'Vezir ikinci piyonu aldı. Qxd4 gelirse c6 atı d4’te geri alabilir.',
            'The queen takes a second pawn. On Qxd4 the c6 knight can recapture.',
          ],
        ],
        marks: {
          '0': '?',
        },
      },
    ],
  },
  {
    id: 'of_sh',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Bb4+',
    title: ['İskoç Gambiti · Rok ile ara hamle', 'Scotch Gambit · Castling in between'],
    question: [
      'Şah çekildi. c3 ile fili kovaladıktan sonra piyon alırsa rok hâlâ yasal mı?',
      'You are in check. After c3 attacks the bishop and a pawn captures, is castling legal?',
    ],
    principle: [
      'Rakip kendi filinin önüne bir piyon koyduğunda şah çekişi kesilir. Şahının geçeceği kareleri sonra da tek tek kontrol et.',
      'An enemy pawn can block its own bishop’s check. Still inspect every square the king must cross.',
    ],
    lines: [
      {
        label: ['Önce rok', 'Castle first'],
        moves: 'c3 dxc3 O-O cxb2 Bxb2',
        verdict: 'main',
        notes: [
          ['Araya piyon koyarak file saldır.', 'Block with a pawn and attack the bishop.'],
          [
            'Siyah c3’te aldı. Kendi piyonu b4 filinin yolunu kapattı.',
            'Black takes on c3. Its own pawn now blocks the bishop on b4.',
          ],
          [
            'Şah tehdit altında değil, f1 ve g1 de güvenli. Önce rok yapabilirsin.',
            'You are no longer in check. With f1 and g1 safe you may castle first.',
          ],
          [
            'Piyon b2’yi aldı. Rok sayesinde b4’ten şah gelmedi.',
            'The pawn takes on b2. Thanks to castling the bishop gives no check.',
          ],
          [
            'Kalen saldırıdan kurtuldu ve fil b2’den uzun çapraza çıktı.',
            'Save your rook and develop the bishop along the long diagonal.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Önce geri al', 'Recapture first'],
        moves: 'c3 dxc3 bxc3 Ba5 O-O',
        verdict: 'alternative',
        notes: [
          [
            'c3 ile şahı kes. b2 piyonunun desteğini unutma.',
            'Block on c3, keeping in mind the support from b2.',
          ],
          [
            'Siyah piyonla aldı. Şahına giden yol kapalı.',
            'Black takes with the pawn. The line to your king is blocked.',
          ],
          ['Piyonla geri alırken b4 filine saldırdın.', 'Recapture with an attack on the b4 bishop.'],
          ['Fil geri çekilince c3 piyonu şaha bağlandı.', 'The retreat pins the c3 pawn to your king.'],
          [
            'Rokla piyon serbest. c3’ten d4’ü tutması ileride işine yarar.',
            'Castling frees the pawn. Its control of d4 may come in handy.',
          ],
        ],
        marks: {},
      },
    ],
  },
  {
    id: 'of_si',
    group: 'course_scotch',
    setup: 'e4 e5 Nf3 Nc6 d4 exd4 Bc4 Bc5',
    title: ['İki İtalyan fili · Hamle sırası', 'Two Italian bishops · Move order'],
    question: [
      'Fil c5’ten d4 piyonunu tutuyor. c3 ile geri almayı hazırlarken Siyah e4’e saldırırsa ne yaparsın?',
      'The c5 bishop guards the d4 pawn. What if Black attacks e4 as you prepare to recapture with c3?',
    ],
    principle: [
      'İskoç Gambiti bazen İtalyan’a dönüşür. Açılış adından önce c3, d4 ve e5’teki taşları ve rok durumunu karşılaştır.',
      'The Scotch Gambit can transpose into an Italian. Compare c3, d4, e5 and castling status before naming the opening.',
    ],
    lines: [
      {
        label: ['Önce c3', 'Start with c3'],
        moves: 'c3 Nf6 e5',
        verdict: 'main',
        notes: [
          [
            'd4’e ikinci kez saldır. Siyahın atı f6’ya çıkarsa e4’ü izle.',
            'Add pressure on d4. Keep an eye on e4 if Black develops to f6.',
          ],
          [
            'At e4’e saldırdı. Şimdi piyonunu ilerleterek atı kovabilirsin.',
            'The knight attacks e4. Advancing the pawn can chase it away.',
          ],
          [
            'Atı kovdun ama ...d5 c4 filini tehdit edebilir. Bu iki tehdit birlikte hesaplanmalı.',
            'You hit the knight but ...d5 could attack your bishop on c4. Calculate both threats together.',
          ],
        ],
        marks: {},
      },
      {
        label: ['Önce şah güvenliği', 'Secure the king first'],
        moves: 'O-O d6 c3',
        verdict: 'alternative',
        notes: [
          [
            'Rokla şahını ortadan çek. d4 piyonunu henüz bırakmış değilsin.',
            'Castle out of the centre. You can still challenge the d4 pawn later.',
          ],
          [
            'Siyah c8 filine yol açtı. f3 atını ...Bg4 ile vezirine bağlayabilir.',
            'Black frees the c8 bishop and may pin your f3 knight to the queen with ...Bg4.',
          ],
          [
            'Geri alışı c piyonuyla hazırla. ...Bg4 gelirse Qb3 ile veziri açmazdan çıkarıp f7’ye yüklenmeyi incele.',
            'Prepare a pawn recapture. On ...Bg4 examine Qb3 to escape the pin and add pressure on f7.',
          ],
        ],
        marks: {},
      },
    ],
  },
];
