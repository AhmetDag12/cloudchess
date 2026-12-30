import type { StudyCard } from './studyCard.ts';

const group = 'course_ruy_lopez';

export const spanishReplies: StudyCard[] = [
  {
    id: 'ruy_castle',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6',
    title: [
      'Morphy · Roktan sonra üç yol',
      'Morphy · Three paths after castling',
    ],
    question: [
      'f6 atı e4’e saldırıyor. Şahını güvene alırken e piyonunu bir hamleliğine bırakabilir misin?',
      'The knight on f6 attacks e4. Can you afford to leave that pawn for a move while you shelter your king?',
    ],
    principle: [
      'Sıra sana döndüğünde önce a4 filine, sonra e4’e bak. Fil güvendeyse e4’teki taşın rengi sana planını söyler.',
      'When your turn comes back, check the bishop on a4 first, then e4. If the bishop is safe, the colour of the piece on e4 tells you how to play.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Piyon hâlâ sende', 'Your pawn is still there'],
        moves: 'O-O Be7 Re1',
        notes: [
          [
            'Rokla f1’e gelen kale bir hamlede e hattına geçebilir.',
            'Castling brings a rook to f1, one move away from the e-file.',
          ],
          [
            'Siyah da rok hazırlıyor. At e4’e bakıyor ama henüz almadı.',
            'Black prepares to castle too. The knight still eyes e4 but has yet to capture.',
          ],
          [
            'Kaleyi piyonun arkasına getir. Artık ...Nxe4 gelirse Rxe4 ile atı alabilirsin.',
            'Put the rook behind the pawn. Now ...Nxe4 would let you take the knight with Rxe4.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Piyonu aldı', 'The pawn falls'],
        moves: 'O-O Nxe4 d4',
        marks: { 2: '!' },
        notes: [
          [
            'e4’ü bırakmanın bedelini hesaplarken siyah şahın hâlâ e8’de olduğunu hatırla.',
            'As you calculate the cost of losing e4, remember that the black king is still on e8.',
          ],
          [
            'Piyon gitti. İleri çıkan atın arkasında savunulması gereken bir e5 piyonu var.',
            'Your pawn is gone. Behind the advanced knight Black still has an e5 pawn to defend.',
          ],
          [
            'd4’ten e5’e saldır ve c1 filini aç. ...b5 Bb3 d5 sonrasında dxe5 ile piyonu geri alırsın.',
            'Attack e5 and free the c1 bishop. After ...b5 Bb3 d5, dxe5 restores material equality.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Önce fili kovdu', 'A chase first'],
        moves: 'O-O b5 Bb3',
        notes: [
          [
            'Şah g1’e geçti. Şimdi yalnız merkeze bakarsan rakibin kanattaki hamlesini kaçırabilirsin.',
            'Your king is on g1. Watch the flank as well as the centre.',
          ],
          [
            'b5 piyonu a4 filine saldırırken a6 piyonu da b5’i koruyor.',
            'The b5 pawn attacks the bishop on a4 and enjoys protection from a6.',
          ],
          [
            'Filini b3’e çek. Buradan c4, d5 ve e6 üzerinden f7’yi görür. e4’ü hâlâ f6 atı tehdit ediyor.',
            'Retreat to b3. Trace the new diagonal through c4, d5 and e6 to f7. The threat to e4 still stands.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_arkhangelsk',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O b5',
    title: [
      'Arhangelsk · İki farklı fil gelişimi',
      'Arkhangelsk · Which bishop came out?',
    ],
    question: [
      'b5 piyonu filini kovdu. Filine yeni bir çapraz bul ve Siyahın hangi fili geliştirdiğine dikkat et.',
      'The b5 pawn chased your bishop. Find a new diagonal and watch which bishop Black develops.',
    ],
    principle: [
      'c5’teki file d4 ile tempo kazanabilirsin. b7’deki fil ise kendi c6 atı çekilince e4’e bakacak. Piyonlarını buna göre yerleştir.',
      'A bishop on c5 gives you a target for d4. A bishop on b7 will eye e4 once the c6 knight moves. Set your pawns accordingly.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['f8 fili c5’te', 'The f8 bishop goes to c5'],
        moves: 'Bb3 Bc5 c3 d6 d4',
        notes: [
          [
            'b3’ten f7’yi hedef al. c4 ve d5 şimdilik boş.',
            'From b3 you target f7. Both c4 and d5 are clear for now.',
          ],
          [
            'Siyah f2’ye aynı baskıyı kuruyor. İki filin çaprazları d4’te kesişiyor mu? b3 filinin yolunu tekrar say.',
            'Black returns the pressure on f2. Does your bishop also cover d4? Trace its diagonal again.',
          ],
          [
            'b3 fili d4’ü tutmaz. Bu işi c3 piyonuna ver. ...exd4 gelirse c piyonuyla geri alabileceksin.',
            'Your b3 bishop misses d4. Give that job to the c-pawn so you can recapture after ...exd4.',
          ],
          [
            'Rakip e5’i destekledi ama c5’teki fili hâlâ hedef.',
            'Black reinforces e5 but the bishop on c5 is still a target.',
          ],
          [
            'Şimdi fil ve e5 piyonu aynı anda saldırı altında. Fil çekilince merkezde iki piyonun yan yana kalır.',
            'Now both bishop and e5 pawn are under attack. If the bishop retreats you retain two pawns abreast in the centre.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['c8 fili b7’de', 'The c8 bishop goes to b7'],
        moves: 'Bb3 Bb7 d3',
        notes: [
          [
            'Fili kurtardın. Rakibin b piyonunu iki kare sürmesi hangi gelişim karesini boşalttı?',
            'Your bishop is safe. Which development square did the two-square pawn push vacate?',
          ],
          [
            'b7’den e4’e giderken önce c6 atına çarparsın. ...Na5 gibi bir hamle hem filini kovar hem çaprazı açar.',
            'The c6 knight stands between b7 and e4. A move like ...Na5 could chase your bishop and uncover the diagonal.',
          ],
          [
            'Bir adımla e4’e destek ver ve c1 filinin yolunu aç. Bu kez d4’te bir siyah file tempo kazanamazsın.',
            'One step backs e4 and frees your c1 bishop. This time d4 would gain no tempo against a bishop.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_exchange_file',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6',
    title: [
      'Değişim · d hattını kim açacak?',
      'Exchange · Who opens the d-file?',
    ],
    question: [
      'Siyah e5’i f6 ile tuttu. Hangi merkezi sürüşten sonra iki vezir birbirini görmeye başlayabilir?',
      'Black secured e5 with f6. Which central push could bring the two queens face to face?',
    ],
    principle: [
      'd4’te taş kaldığı sürece vezirler birbirine ulaşamaz. Hat açılınca d1’deki veziri hangi kalenin koruduğunu önceden bil.',
      'A piece on d4 keeps the queens apart. Before clearing the file, identify the rook that protects your queen on d1.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['At perde oluyor', 'The knight screens the queen'],
        moves: 'd4 exd4 Nxd4 c5 Nb3',
        notes: [
          [
            'e5’i hem atın hem d piyonunla hedef al. c6’da artık o piyonu tutan bir at yok.',
            'Both knight and pawn attack e5. There is no longer a knight on c6 to defend it.',
          ],
          [
            'Siyah merkezde alarak d hattına kendi piyonunu yerleştirdi.',
            'Black captures, placing a pawn of its own on the d-file.',
          ],
          [
            'f3 atıyla geri al. Vezirin d1’den d4’ü koruduğu için ...Qxd4 gelirse Qxd4 ile veziri kazanırsın.',
            'Recapture with your f3 knight. Your queen guards d4 from d1, so ...Qxd4 would lose the queen to Qxd4.',
          ],
          [
            'c6 piyonu bir adım gelerek atı kovdu. At çekilince d hattında ne kalacak?',
            'The c6 pawn chases your knight. What remains on the d-file after it moves?',
          ],
          [
            'b3’ten c5’e bakarken vezirleri karşı karşıya bıraktın. ...Qxd1 gelirse Rxd1 hazır.',
            'From b3 you eye c5 and let the queens face each other. Answer ...Qxd1 with Rxd1.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Piyon çekiliyor', 'The pawn steps aside'],
        moves: 'd4 Bg4 dxe5 Qxd1 Rxd1',
        notes: [
          [
            'd piyonun e5’e giderse bu kez doğrudan vezirlerin önünü açacak.',
            'If your pawn captures on e5, the queens will have a clear path at once.',
          ],
          [
            'Fil g4’ten f3 atını vezirine bağladı. Bu açmaz hangi taşını etkilemiyor?',
            'The bishop pins your f3 knight to your queen. Which attacker on e5 is unaffected?',
          ],
          [
            'Atı kıpırdatmadan piyonla al. Artık d8 ile d1 arasında tek bir taş yok.',
            'Use the pawn and leave the knight in place. The entire stretch between d8 and d1 is clear.',
          ],
          [
            'Siyah vezir d1’e indi. e1 boş ama f1’deki kalen şahın önünde duruyor.',
            'The black queen reaches d1. The e1 square is empty but your rook on f1 shields the king.',
          ],
          [
            'f1 kalesi geri aldı. Bir sonraki kararı düşün. ...fxe5 sonrasında filin f3 atını almasına karşı Rd3 nasıl yardım eder?',
            'Your f1 rook recaptures. Look ahead after ...fxe5. How could Rd3 help if the bishop captures on f3?',
          ],
        ],
      },
      {
        verdict: 'mistake',
        label: ['Fili aceleyle kovarsan', 'Chasing the bishop too soon'],
        moves: 'd4 Bg4 h3 Bxf3 Qxf3 Qxd4',
        marks: { 2: '?!' },
        notes: [
          [
            'd4’ü vezirin ve f3 atın koruyor. Bu iki savunucuyu izle.',
            'Your queen and f3 knight defend d4. Follow both defenders.',
          ],
          [
            'Fil, savunuculardan birini almakla tehdit ediyor.',
            'The bishop threatens to trade for one of them.',
          ],
          [
            'Fili kovdun ama d4 hâlâ d8 vezirinin hedefi.',
            'You chase the bishop but the queen on d8 still eyes d4.',
          ],
          [
            'İlk savunucu gitti. İkinciyi nereye götürmek üzeresin?',
            'One defender is gone. Where are you about to move the other?',
          ],
          [
            'Piyonlarını bozmadın ama vezirin f3’ten d4’ü tutmuyor.',
            'Your pawns remain intact but the queen on f3 no longer guards d4.',
          ],
          [
            'Siyah piyon kazandı. Rd1 ile veziri kovalayabilirsin ama onu yakalamış sayılmazsın. c4’e kaçabilir.',
            'Black wins a pawn. Rd1 can chase the queen but cannot trap it. It can escape to c4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_steinitz_c3',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 d6',
    title: [
      'Modern Steinitz · Bir piyon, iki görev',
      'Modern Steinitz · A pawn does two jobs',
    ],
    question: [
      'Hemen d4 sürersen ...b5 sonrası b3 filinin kaçışı daralır. Hangi hazırlık hem file yer açar hem d4’ü destekler?',
      'If you push d4 at once, ...b5 may leave the bishop short of space on b3. How can you prepare d4 and provide a retreat?',
    ],
    principle: [
      'c3 sürüşü c2’yi boşaltır. Bu kareye yalnız b3’ten değil, b3 boşsa a4’ten tek hamlede de ulaşabilirsin.',
      'The move c3 vacates c2. Your bishop can get there from b3, or even go straight from a4 if b3 is empty.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Merkezi hazırla', 'Prepare the centre'],
        moves: 'c3 Bd7 d4',
        notes: [
          [
            'c3’teki piyon d4’te geri alabilir. b1 atına başka bir gelişim karesi bulman gerekecek.',
            'The pawn on c3 can recapture on d4. You will need another development square for the b1 knight.',
          ],
          [
            'd7 fili c6 atının arkasına geçti. At artık şahını açıkta bırakmadan hareket edebilir.',
            'The bishop steps behind the c6 knight, freeing it to move without exposing its king.',
          ],
          [
            'Merkezi kur. ...exd4 cxd4 olursa d4 ve e4 piyonların yan yana durur, c3 de atına açılır.',
            'Build the centre. After ...exd4 cxd4 your pawns stand side by side on d4 and e4, and c3 is available to your knight again.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Kanattan gelen itiraz', 'A challenge from the flank'],
        moves: 'c3 f5 exf5 Bxf5 O-O',
        notes: [
          [
            'Fili geri çekmek için açtığın c2 karesini aklında tut.',
            'Remember the c2 retreat you just made available.',
          ],
          [
            'Siyah e4’e saldırdı. f piyonunu alırsan hangi siyah taş gelişecek?',
            'Black attacks e4. Which black piece can develop if you take the f-pawn?',
          ],
          [
            'f piyonunu kaldırdın. Siyah şahın f7’den aldığı koruma gitti ama senin e piyonun da merkezden ayrıldı.',
            'You remove the f-pawn, thinning the king’s shelter on f7. Your own e-pawn has also left the centre.',
          ],
          [
            'c8 fili d7 ve e6 üzerinden geri aldı. Şimdi e4 ve d3 üzerinden c2’ye bakıyor.',
            'The c8 bishop recaptures via d7 and e6. It now eyes c2 through e4 and d3.',
          ],
          [
            'Rok yap. ...b5 Bc2 Bxc2 gelirse d1 vezirin c2’de geri alabilir. Kaçış karesini kimin tuttuğunu da say.',
            'Castle. After ...b5 Bc2 Bxc2, the queen on d1 can recapture on c2. Check the defenders of your escape square too.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_berlin_d4',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4',
    title: [
      'Berlin · At çekilirse, piyon alırsa',
      'Berlin · Retreat or capture?',
    ],
    question: [
      'Siyah e4’ü aldı. d piyonunla hangi karşı tehdidi kurarsan ...exd4 sonrası e hattı açılır?',
      'Black took e4. Which counterattack with your d-pawn would open the e-file after ...exd4?',
    ],
    principle: [
      'd6’ya çekilen at filine saldırır. e5’ten ayrılan piyon ise siyah şah ile e4 atı arasındaki son piyondur.',
      'A retreat to d6 attacks your bishop. A capture from e5 removes the last pawn between the black king and the knight on e4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['At filine döndü', 'The knight turns on your bishop'],
        moves: 'd4 Nd6 Bxc6 dxc6 dxe5',
        notes: [
          [
            'Atınla birlikte e5’e yüklen. Önce siyah atın nereye gittiğine bak.',
            'Add a pawn attack on e5 to the knight’s pressure. Watch where the black knight goes.',
          ],
          [
            'd6 atı b5’e saldırıyor. e5’te hemen almak filini boşta bırakır.',
            'From d6 the knight attacks b5. Taking on e5 right away leaves the bishop hanging.',
          ],
          [
            'Filini vermeden önce e5’in savunucusuyla değiş.',
            'Trade the threatened bishop for the defender of e5.',
          ],
          [
            'd7 boşaldı. Şimdi d hattında iki vezir arasında hangi taşlar duruyor?',
            'The pawn vacated d7. Which pieces still stand between the two queens?',
          ],
          [
            'Piyonu geri al. d6 atı çekilirse vezirler birbirini görecek.',
            'Recover the pawn. Once the d6 knight moves, the queens will face each other.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Piyon hattı açtı', 'The pawn clears the file'],
        moves: 'd4 exd4 Re1 d5 Qxd4',
        marks: { 2: '!' },
        notes: [
          [
            'e5’teki piyonun d4’e gelmesini de hesaba kat.',
            'Calculate what happens if the e5 pawn comes to d4.',
          ],
          [
            'Siyah ikinci bir piyon aldı. e4 atının arkasından e8’e kadar say. Arada taş kaldı mı?',
            'Black takes a second pawn. Trace the file behind the knight on e4 all the way to e8. Is anything in between?',
          ],
          [
            'Kaleyle atı şaha bağla. Hemen d4’te almaya gerek yok.',
            'Pin the knight to its king before recovering material on d4.',
          ],
          [
            'd5 piyonu atı koruyor. Fakat d4’teki öteki piyonu kendi vezirinden ayırdı.',
            'The pawn on d5 protects the knight but cuts off the d4 pawn from its queen.',
          ],
          [
            'Boşalan d2 ve d3 üzerinden vezirle al. Siyahın d5 piyonu e4 atını tutmakla görevli.',
            'Bring the queen through d2 and d3 to recapture. Black’s d5 pawn is tied to the defence of the e4 knight.',
          ],
        ],
      },
      {
        verdict: 'mistake',
        label: ['Atın tehdidini unutursan', 'Ignoring the knight'],
        moves: 'd4 Nd6 Nxe5 Nxb5',
        marks: { 2: '?' },
        notes: [
          [
            'e5’e iki taşla saldırdın.',
            'You have two attackers on e5.',
          ],
          [
            'At geri geldi ama b5’te bir hedef buldu.',
            'The retreating knight found a target on b5.',
          ],
          [
            'Bir piyonu geri aldın. d6 atının sıçrayabildiği kareleri say.',
            'You recover a pawn. Count the squares reached by the knight on d6.',
          ],
          [
            'Fil gitti. Re1 ile e hattını açıp oyun arayabilirsin. İlk hesapta filin bedelini hesaba katmadın.',
            'The bishop falls. You can look for activity with Re1 on the open file, but your original count omitted the cost of the bishop.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_berlin_queens_off',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8',
    title: [
      'Berlin oyunsonu · Şah d8’de kaldı mı?',
      'Berlin ending · Is the king still on d8?',
    ],
    question: [
      'Vezirler gitti. b1 atını d5’i tutan bir kareye çıkar. Sonra siyah şahın d hattında kalıp kalmadığına bak.',
      'The queens are off. Develop your b1 knight to control d5, then check whether the black king stays on the d-file.',
    ],
    principle: [
      'Kaleyi d1’e getirmek iki yolda da yararlı. Şah çekebildiğin yolda önce sen bir tempo kazanırsın. Diğerinde g4’ü denetlemek için zaman ayırabilirsin.',
      'The rook belongs on d1 in both lines. If you can go there with check, you gain a tempo. Otherwise you can first spend a move controlling g4.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Şah d hattını terk etti', 'The king leaves the file'],
        moves: 'Nc3 Ke8 h3 h6 Rd1',
        notes: [
          [
            'At d5’le birlikte e4’ü tutuyor. c1 filini çıkardığında iki kalen birbirini görecek.',
            'The knight controls e4 as well as d5. Once your c1 bishop develops, the rooks will be connected.',
          ],
          [
            'Şah e8’e döndü ama rok hakkı geri gelmedi. Rd1 artık şah çekmiyor.',
            'The king returns to e8 without regaining castling rights. Rd1 no longer comes with check.',
          ],
          [
            'g4 karesini al. c8 fili oraya yerleşirse e5 piyonunu koruyan f3 atına saldırır.',
            'Control g4. A bishop on g4 would attack the f3 knight that protects your e5 pawn.',
          ],
          [
            'Siyah da c1 filinin g5’e çıkmasını güçleştirdi.',
            'Black also makes it harder for your bishop on c1 to reach g5.',
          ],
          [
            'Şimdi açık hattı işgal et. c1’deki kendi filin yüzünden d1’e yalnız f1 kalesi gelebilir.',
            'Now claim the open file. With your bishop still on c1, only the f1 rook can reach d1.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Şah d8’de kaldı', 'The king stays on d8'],
        moves: 'Nc3 Be7 Rd1+ Ke8 Bg5',
        notes: [
          [
            'Atı geliştirirken d hattını boş tut. Kalene birazdan lazım olabilir.',
            'Develop without blocking the d-file. Your rook may need it shortly.',
          ],
          [
            'Siyah filini çıkardı ama şahı d8’de. d1 ile d8 arasını kontrol et.',
            'Black develops a bishop but leaves the king on d8. Check every square between d1 and d8.',
          ],
          [
            'Kaleni şah çekerek geliştir. Rakip şah tehdidine yanıt verirken sıradaki taşını seç.',
            'Develop the rook with check. While Black deals with the check, choose your next piece to bring out.',
          ],
          [
            'Şah artık e8’de ama e7’deki fil hâlâ g5’i görüyor.',
            'The king is on e8 now, but the bishop on e7 still covers g5.',
          ],
          [
            'Filler değişilirse ...Bxg5 Nxg5 ile siyahın fil çiftini bozarsın. At g5’ten f7’ye de bakar.',
            'After ...Bxg5 Nxg5 Black loses the bishop pair. The knight on g5 also eyes f7.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_anti_berlin_d4',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5',
    title: [
      'Anti-Berlin · d4’ü kim kullanacak?',
      'Anti-Berlin · Who gets d4?',
    ],
    question: [
      'd3 piyonu e4’ü tutuyor. Şahını güvene al. Sonra c6 atının hamlesiyle d6 piyon sürüşü arasındaki farkı bul.',
      'The pawn on d3 guards e4. Shelter your king, then compare a jump by the c6 knight with a pawn push to d6.',
    ],
    principle: [
      'Rakip d4’e önce ulaşırsa oradaki taşı değiş. Ulaşmazsa c3 sürüp kendi d piyonunu ileri taşımaya hazırlan.',
      'If Black reaches d4 first, trade off the invader. If not, prepare to advance your own d-pawn with c3.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Önce e5’i tuttu', 'Black backs e5 first'],
        moves: 'O-O d6 c3',
        notes: [
          [
            'f2’ye bakan c5 filini izle. Rokla hem kale hem şah f2’yi tutar.',
            'Watch the c5 bishop pointing at f2. After castling, both rook and king guard f2.',
          ],
          [
            'e5’e bir savunucu geldi. c6 atı da b5 filinin karşısında şimdi şaha açmazda.',
            'The e5 pawn gains a defender. The knight on c6 is now pinned to the king by your b5 bishop.',
          ],
          [
            'c3’ten d4’ü tut. d3 piyonun ileri geldiğinde c5 filine tempo kazanacaksın.',
            'Use c3 to support d4. When the d3 pawn advances it will attack the bishop on c5.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['At d4’e sıçradı', 'The knight jumps to d4'],
        moves: 'O-O Nd4 Nxd4 Bxd4 c3',
        notes: [
          [
            'Şah ve kale f2’yi tuttu. Bu kez gözünü b5’teki filinden ayırma.',
            'King and rook secure f2. Now keep an eye on your bishop on b5.',
          ],
          [
            'At d4’ten hem b5 filine hem f3 atına saldırır. d7 piyonu hâlâ yerinde olduğu için at serbestti.',
            'The knight attacks your b5 bishop and f3 knight together. It was free to move because the d7 pawn never moved.',
          ],
          [
            'Tehdidi kaldırırken f3 atını değiş. Geri alışa göre c piyonunun görevini belirle.',
            'Trade your f3 knight to remove the threat. The recapture will tell you what to do with your c-pawn.',
          ],
          [
            'c5 fili geri aldı. d4’ten b2’ye kadar uzanan çaprazı izle.',
            'The bishop recaptures from c5. Trace the diagonal from d4 to b2.',
          ],
          [
            'c3 sürerek hem b2’nin önünü kes hem fili kov. Fil b6’ya dönerse d4 sürüşü yine hazır.',
            'Block the route to b2 and chase the bishop with c3. If it retreats to b6 you are ready for d4 again.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_schliemann_pin',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 f5 Nc3 fxe4',
    title: [
      'Schliemann · Çatala karşı ara hamle',
      'Schliemann · An in-between move against a fork',
    ],
    question: [
      'Siyah f piyonuyla e4’te aldı. Önce piyonu geri kazan. Ardından ...d5 gelirse iki taşın birden saldırıya uğrayacak. c6 atı o anda oynayabilir mi?',
      'Black captured on e4 with the f-pawn. Recover it. If ...d5 attacks two pieces at once, can the c6 knight move at that moment?',
    ],
    principle: [
      'd7’deki piyon iki kare sürülünce b5 filinin şaha giden yolunda yalnız c6 atı kalır. Bu tek ayrıntı e5’te alışın hesabını değiştirir.',
      'Once the d7 pawn advances two squares, only the c6 knight stands between your b5 bishop and the king. That one detail changes the calculation on e5.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Piyon çatalı', 'The pawn fork'],
        moves: 'Nxe4 d5 Nxe5 dxe4 Nxc6',
        marks: { 2: '!' },
        notes: [
          [
            'c3 atı e4’te aldı. Şimdi e4 ve b5 karelerinin ortak düşmanını bul.',
            'The knight from c3 recaptures on e4. Find the pawn move that attacks both e4 and b5.',
          ],
          [
            'd5 piyonu filine ve atına çatal attı. Ama d7’yi de boşalttı.',
            'The d5 pawn forks your bishop and knight. It also vacated d7.',
          ],
          [
            'f3 atıyla e5’i al. ...Nxe5 yasal değil. c6 atı oynarsa b5 fili e8 şahını görür.',
            'Capture on e5 with the f3 knight. ...Nxe5 is illegal. Moving the c6 knight would expose the king on e8 to your bishop.',
          ],
          [
            'Siyah ilk atını aldı. Öteki atının hem taş alıp hem vezire saldıracağı kareyi bul.',
            'Black takes your first knight. Where can your other knight take a piece and attack the queen?',
          ],
          [
            'Atı geri kazandın. c6’dan d8 vezirini tehdit ediyorsun. ...Qg5 gelirse bu kez g2 piyonunun güvenliğini kontrol et.',
            'You recover the piece and attack the queen on d8. If it escapes to g5, check the safety of your g2 pawn.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Atlar karşı karşıya', 'Knights face each other'],
        moves: 'Nxe4 Nf6 Nxf6+ Qxf6 Qe2',
        notes: [
          [
            'c3 atıyla geri alarak e4’e yerleştin. f3 atın hâlâ e5’i görüyor.',
            'Take back with the c3 knight. Your f3 knight still eyes e5.',
          ],
          [
            'f6 atı e4’e saldırdı. Bu kez d7 piyonu yerinde, dolayısıyla c6 atı da e5’i savunabilir.',
            'The f6 knight attacks e4. This time the pawn remains on d7, so the c6 knight can defend e5.',
          ],
          [
            'e4 atını şah çekerek değiş. f6’ya gelen at e8’deki şaha saldırıyor.',
            'Trade the e4 knight with check. The knight landing on f6 attacks the king on e8.',
          ],
          [
            'Vezir geri alıp e5 piyonunu da savundu.',
            'The queen recaptures and adds another defender to e5.',
          ],
          [
            'Vezirini e2’ye getir. ...Be7 Bxc6 dxc6 sonrasında Nxe5 gelirse vezirin e5’teki atı destekler.',
            'Bring your queen to e2. After ...Be7 Bxc6 dxc6, the queen will support a knight capture on e5.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_zaitsev',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Bb7',
    title: [
      'Zaytsev · b7 filinin perdesi',
      'Zaitsev · The bishop behind the knight',
    ],
    question: [
      'b7 fili şimdilik kendi atına bakıyor. Merkezde alan al. At çekilirse aynı anda hangi iki beyaz taşın hedef olacağını söyle.',
      'The bishop on b7 currently looks at its own knight. Claim space in the centre. If that knight moves, which two white units will come under attack?',
    ],
    principle: [
      '...Na5 hamlesi hem b3 filine tempo kazanır hem e4’e saldırı açar. Bc2 tek hamlede iki işi de çözer.',
      'The jump ...Na5 chases the b3 bishop and uncovers an attack on e4. Bc2 deals with both problems in one move.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['Kale e hattında', 'The rook comes to the e-file'],
        moves: 'd4 Re8 Nbd2',
        notes: [
          [
            'c3’te hazırladığın sürüşü yap. f3 atı da d4’ü destekliyor.',
            'Use the advance you prepared with c3. The f3 knight also backs d4.',
          ],
          [
            'Kale e8’e geldi. Önündeki fil f8’e dönerse kale e5’i arkadan destekleyecek.',
            'The rook arrives on e8. Once the bishop retreats to f8 the rook will back the e5 pawn.',
          ],
          [
            'b1 atını d2’ye getirip e4’ü bir kez daha koru. c3’ü kendi piyonun tuttuğu için atın bu yolu kullanıyor.',
            'Bring the b1 knight to d2 for extra cover on e4. Your own pawn still occupies its usual c3 square.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['At çekilip çaprazı açtı', 'The knight uncovers the diagonal'],
        moves: 'd4 Na5 Bc2',
        marks: { 2: '!' },
        notes: [
          [
            'd piyonun iki adım ilerledi. d3 şimdi boş. c2’den e4’e giden yola bak.',
            'Your pawn advanced two squares and d3 is now clear. Trace the path from c2 to e4.',
          ],
          [
            'a5 atı b3 filine saldırıyor. b7 fili de c6 ve d5 üzerinden e4’e ulaştı.',
            'The knight attacks b3. The bishop on b7 now reaches e4 through c6 and d5.',
          ],
          [
            'Filini kurtarırken e4’ü destekle. c3 sürüşünün ikinci faydası işte bu geri çekilme karesiydi.',
            'Save your bishop while reinforcing e4. Providing this retreat was the second benefit of playing c3.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['Merkezde değişim', 'A central exchange'],
        moves: 'd4 exd4 cxd4',
        notes: [
          [
            'd4’te rakip alırsa birden fazla taşla geri alabilirsin. c3 karesini hangisi boşaltır?',
            'You have more than one way to recapture on d4. Which one frees c3?',
          ],
          [
            'Siyah e5 piyonunu d4’e taşıdı. Artık b1 atının doğal gelişim yolunu açabilirsin.',
            'Black moved the e5 pawn to d4. You can now open the natural development route for your b1 knight.',
          ],
          [
            'c piyonun d4’e geçti. Hem d4 ve e4’te iki piyonun var hem Nc3 ile e4’ü güçlendirebilirsin.',
            'The c-pawn recaptures. You keep pawns on d4 and e4 and can reinforce e4 with Nc3.',
          ],
        ],
      },
    ],
  },
  {
    id: 'ruy_open_knight',
    group,
    setup: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5 Be6',
    title: [
      'Açık İspanyol · e4 atının iki çıkışı',
      'Open Spanish · Two exits for the e4 knight',
    ],
    question: [
      'e4’teki atı kendi atınla sorgula. e5 piyonunu tutan atın yerinde kalması için hangi atı geliştirmelisin?',
      'Challenge the e4 knight with one of yours. Which knight should develop if you want to keep the defender of e5 in place?',
    ],
    principle: [
      'İki at da d2’ye gelebilir ama görevleri farklı. f3 atı e5’i tutarken d2 atı gerektiğinde b3’te geri alabilir.',
      'Both knights can reach d2 but have different jobs. The f3 knight guards e5 while the knight on d2 can recapture on b3 if needed.',
    ],
    lines: [
      {
        verdict: 'main',
        label: ['At file yöneldi', 'The knight goes after the bishop'],
        moves: 'Nbd2 Nc5 c3 Nxb3 Nxb3',
        notes: [
          [
            'b1 atını çıkar. d2’den hem e4’e saldırır hem b3 filini korur.',
            'Develop the b1 knight. From d2 it attacks e4 and guards your bishop on b3.',
          ],
          [
            'At c5’ten b3’e saldırdı. Fili tutmak istiyorsan hangi kaçış karesini boşaltman gerekiyor?',
            'The knight attacks b3 from c5. Which escape square must you clear to keep the bishop?',
          ],
          [
            'c2’ye yol açtın. Fakat rakip hemen alabilir. Geri alırken a hattını açmak zorunda mısın?',
            'You make room on c2. But Black can take at once. Must you open the a-file when you recapture?',
          ],
          [
            'Siyah filini atıyla değişti. b3’e hem a2 ve c2 piyonları hem d2 atı ulaşabilir mi? c piyonunun yeni yerini kontrol et.',
            'Black trades a knight for your bishop. Can both the a- and c-pawns still recapture alongside your d2 knight? Check where the c-pawn stands.',
          ],
          [
            'Atla geri al. a2 piyonu yerinde kalır. b3 atı d4’ü tutar ve d2 boşaldığı için c1 filinin yolu açılır.',
            'Recapture with the knight. Your a-pawn stays home. The knight guards d4 from b3 and clears d2 for your c1 bishop.',
          ],
        ],
      },
      {
        verdict: 'alternative',
        label: ['At d2’de değişildi', 'The knight trades on d2'],
        moves: 'Nbd2 Nxd2 Qxd2 Be7 Rd1',
        notes: [
          [
            'b1 atını d2’ye getir. Rakip değişirse d2’yi savunan vezirini unutma.',
            'Bring the b1 knight to d2. Remember that your queen guards d2 if Black exchanges.',
          ],
          [
            'Rakip ileri karakolunu bıraktı. d1’e kaleni getirebilmek için hangi taşla geri alırsın?',
            'Black gives up its outpost. Which recapture would make room for a rook on d1?',
          ],
          [
            'Vezirle alıp d1’i boşalt. d2’den d5 piyonunu hedefliyorsun.',
            'Recapture with the queen, clearing d1. From d2 you target the d5 pawn.',
          ],
          [
            'Siyah rok hazırladı. Şimdi d5’e bakan b3 filinin yanına bir saldırgan daha eklemek için vezirinin arkasına bak.',
            'Black prepares to castle. Look behind your queen to reinforce the pressure your b3 bishop puts on d5.',
          ],
          [
            'Vezirin arkasına kaleni getir. ...O-O Bxd5 Bxd5 Qxd5 Qxd5 sonrasında Rxd5 ile son sözü kale söyler.',
            'Stack the rook behind your queen. After ...O-O Bxd5 Bxd5 Qxd5 Qxd5, the rook has the last word with Rxd5.',
          ],
        ],
      },
    ],
  },
];
