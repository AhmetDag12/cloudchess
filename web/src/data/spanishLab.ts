import type { StudyCard } from './studyCard.ts';

const group = 'course_ruy_lopez';
const spanish = 'e4 e5 Nf3 Nc6 Bb5';
const morphy = spanish + ' a6';
const exchange = morphy + ' Bxc6 dxc6';
const castle = morphy + ' Ba4 Nf6 O-O';
const closed = castle + ' Be7 Re1 b5 Bb3';
const centre = closed + ' d6 c3 O-O';
const berlin = spanish + ' Nf6';

// Each card starts on White's turn. Numbers in marks index plies within the line.
export const spanishLab: StudyCard[] = [
  {
    id: 'spanish_morphy',
    group,
    setup: morphy,
    title: ['Morphy · Filin iki görevi', 'Morphy · Two jobs for the bishop'],
    question: [
      'a6 filine saldırdı. Fil c6 atını hemen almalı mı? Önce d7 piyonuna bak.',
      'Your bishop is attacked by a6. Should it take the knight at once? Look at the pawn on d7 first.',
    ],
    principle: [
      'd7 piyonu yerindeyken c6 atı şaha açmazda değil. Filin asıl katkısı e5 savunucusuna baskı yaparken rok yolunu açmış olması.',
      'The d7 pawn means the c6 knight is not pinned to the king. Your bishop puts pressure on a defender of e5 and has cleared the way to castle.',
    ],
    lines: [
      {
        moves: 'Ba4 Nf6 O-O',
        label: ['Fili koru', 'Keep the bishop'],
        verdict: 'main',
        notes: [
          [
            'a4’ten b5 üzerinden hâlâ c6’yı görüyorsun. Rakip b5 sürerse b3’e çekilme yolun var.',
            'From a4 you still see c6 through b5. If Black pushes b5 you have a retreat to b3.',
          ],
          [
            'Siyah senin planını beklemiyor. At şimdi e4 piyonuna saldırıyor.',
            'Black is not waiting for your plan. The new knight attacks e4.',
          ],
          [
            'Şahını güvene al. Siyah e4’ü alırsa d4 ile merkezde karşılık verebilirsin.',
            'Tuck your king away. You can meet a capture on e4 with the central thrust d4.',
          ],
        ],
      },
      {
        moves: 'Bxc6 dxc6 O-O',
        label: ['Yapıyı değiştir', 'Change the structure'],
        verdict: 'alternative',
        notes: [
          [
            'Atı alarak rakibin piyonlarını aynı hatta topluyorsun. Bunun bedeli açık renkli filin.',
            'You can double the opposing pawns at the cost of your light-squared bishop.',
          ],
          [
            'd7 boşaldı. Hem c8 filinin yolu hem de vezirin d hattı açıldı.',
            'With d7 vacant, the c8 bishop has a diagonal and the queen can use the d-file.',
          ],
          [
            'Şahı e hattından çıkarmak önemli. Şimdi rakibin e5 piyonunu nasıl koruyacağını izle.',
            'Getting your king off the e-file matters. Now see how Black protects e5.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_exchange',
    group,
    setup: exchange,
    title: ['Değişim · e5 gerçekten boşta mı?', 'Exchange · Is e5 really free?'],
    question: [
      'Savunucu atı kaldırdın. Piyonu aldığında siyah vezir hem atına hem hangi piyona saldırabilir?',
      'You removed the defending knight. If you take its pawn, which pawn of yours can the black queen attack along with your knight?',
    ],
    principle: [
      'Bir alışın hesabını ilk hamlede bitirme. Vezir d4’e geldiğinde iki hedefi aynı anda koruyamıyorsun. Roktan sonra e4’e gelecek vezir şah çekmez.',
      'Calculate past the capture. You cannot save both targets when the queen lands on d4. Once you castle, a queen on e4 no longer gives check.',
    ],
    lines: [
      {
        moves: 'O-O f6 d4 exd4 Qxd4',
        verdict: 'main',
        label: ['Önce şahı çek', 'Move the king first'],
        notes: [
          [
            'Kaleyi f1’e getir ve şahı e4 piyonuyla aynı hattan çıkar.',
            'Bring the rook to f1 and take the king off the file of your e4 pawn.',
          ],
          [
            'f6 e5’i tutuyor. Karşılığında g8 atının en doğal karesi doldu.',
            'The pawn guards e5 but occupies the g8 knight’s natural square.',
          ],
          [
            'Şimdi e5’e bir de piyonla yüklen. Merkez açılırsa şahı hâlâ ortada olan taraf siyah.',
            'Challenge e5 with a pawn too. If the centre opens, Black is the side with a king still in the middle.',
          ],
          [
            'Siyah gerilimi çözdü. d hattında vezirler arasındaki son engel bu piyon.',
            'Black resolves the tension. This pawn is the last obstacle between the queens on the d-file.',
          ],
          [
            'Geri alırken vezir değişimi öner. Değişimden sonra f3 atın d4’e gelebilir.',
            'Recapture and offer a queen trade. If Black accepts, the f3 knight can land on d4.',
          ],
        ],
      },
      {
        moves: 'Nxe5 Qd4 Nf3 Qxe4+ Qe2 Qxe2+ Kxe2',
        label: ['Piyonu hemen alırsan', 'Take the pawn immediately'],
        verdict: 'mistake',
        marks: { 0: '?!', 1: '!' },
        notes: [
          [
            'Sayımda bir piyon öndesin. Fakat şimdi atın savunmasız.',
            'You are a pawn up for the moment. Your knight is now loose.',
          ],
          [
            'Vezir çaprazdan e5 atını, yataydan e4 piyonunu hedef alıyor. İşte çatal.',
            'The queen attacks the e5 knight diagonally and the e4 pawn along the rank. That is a fork.',
          ],
          [
            'Atını kurtardın. f3’teki at e4’ü koruyor mu? Atın sıçradığı kareleri say.',
            'You save the knight. Trace its jumps from f3. Does it defend e4?',
          ],
          ['Hayır. Siyah piyonu geri alırken şah çekiyor.', 'No. Black wins the pawn back with check.'],
          ['Vezirle araya girerek şahı kurtarıyorsun.', 'Your queen blocks the check.'],
          [
            'Siyah vezirleri değişiyor ve şahını yerinden çıkmaya zorluyor.',
            'Black exchanges queens and forces your king to move.',
          ],
          [
            'Piyon sayısı eşit. Üstelik rok hakkın gitti. Bu bir taş kaybı değil, ilk hesabının tutmaması.',
            'Material is level and you have lost castling rights. The point is a failed calculation, not a lost piece.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_alapin',
    group,
    setup: exchange + ' O-O Bg4 h3 h5',
    title: ['Alapin · Fil neden kaçmadı?', 'Alapin · Why did the bishop stay?'],
    question: [
      'h3 piyonun g4 filini alabiliyor. İki h piyonu hattan ayrılırsa h8 kalesi neyi görür?',
      'Your h3 pawn can take the g4 bishop. What will the rook on h8 see if both h-pawns leave the file?',
    ],
    principle: [
      'Rakibin sana sunduğu taşı almadan önce onun hangi ağır taşına yol açacağını bul. Kalenin açtığı h hattına vezir de katılabilir.',
      'Before accepting a piece, identify the heavy piece you will activate for your opponent. Here the queen can join the rook on the open h-file.',
    ],
    lines: [
      {
        moves: 'd3 Qf6 Nbd2',
        verdict: 'main',
        label: ['Hattı kapalı tut', 'Keep the file shut'],
        notes: [
          [
            'h3 yerinde kalsın. d3 hem e4’ü korur hem c1 filinin yolunu açar.',
            'Leave h3 in place. The d3 pawn supports e4 and frees the c1 bishop.',
          ],
          [
            'Vezir f3 atına baskıyı artırıyor. At oynarsa g4 fili d1 vezirine uzanır.',
            'The queen adds pressure to f3. Moving that knight would uncover the bishop’s attack on your queen.',
          ],
          [
            'b1 atın f3’ü savunuyor. Böylece g4’te taş almadan gelişimini sürdürebildin.',
            'Your b1 knight defends f3. You have developed without opening the h-file.',
          ],
        ],
      },
      {
        moves: 'hxg4 hxg4 Nh2 Qh4 g3 Qxh2#',
        verdict: 'mistake',
        label: ['Taşı korumaya çalışınca', 'Trying to keep the extra piece'],
        marks: { 0: '?', 2: '??', 3: '!' },
        notes: [
          [
            'Fil gitti. Şimdi iki tarafın h piyonlarının hangi hatta olduğunu takip et.',
            'The bishop is gone. Track the file occupied by each h-pawn.',
          ],
          [
            'Siyahın h piyonu da hattan çıktı ve f3 atına saldırdı. h8 kalesi oyuna katıldı.',
            'Black’s h-pawn also leaves the file, attacking f3 and releasing the h8 rook.',
          ],
          [
            'Atı kurtarmaya çalışmak ikinci hata. g3 ile atı geri vermeyi göze almak daha dirençliydi.',
            'Trying to save the knight compounds the mistake. Playing g3 and returning the piece was more resilient.',
          ],
          [
            'Vezir d8’den h4’e gelir. f3’ü terk eden at şimdi h2’de doğrudan hedef.',
            'The queen swings from d8 to h4. The knight that left f3 is now a target on h2.',
          ],
          [
            'Piyon vezire saldırsa da mat tehdidini önlemiyor.',
            'The pawn attacks the queen but does not stop mate.',
          ],
          [
            'Şah veziri alamaz. İlk hamlede önünü açtığın h8 kalesi h2’yi koruyor.',
            'The king cannot take the queen. The rook you released at the start protects h2.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_ark',
    group,
    setup: morphy + ' Ba4 d6 d4 b5 Bb3 Nxd4 Nxd4 exd4',
    title: ['Nuh’un Gemisi · Filin çıkışı nerede?', 'Noah’s Ark · Where can the bishop go?'],
    question: [
      'd4’teki piyonu vezirle almadan önce b3 filinin a2 ve c2 karelerine bak. İkisi de doluyken …c5 ve …c4 gelirse ne olacak?',
      'Before taking on d4, check a2 and c2 for your b3 bishop. Both are occupied. What happens after …c5 and …c4?',
    ],
    principle: [
      'Geri alış bir zorunluluk değildir. Filin kaçışını şimdiden sağlamak bir piyonu geri kazanmaktan daha değerli olabilir.',
      'A recapture is optional. Buying your bishop an escape square can matter more than winning back a pawn.',
    ],
    lines: [
      {
        moves: 'c3 dxc3 Nxc3',
        verdict: 'main',
        label: ['c2’yi boşalt', 'Vacate c2'],
        marks: { 0: '!' },
        notes: [
          [
            'Bir hamleyle d4’e saldırdın ve fil için c2’yi açtın.',
            'One move attacks d4 and opens c2 for the bishop.',
          ],
          [
            'Siyah teklifi kabul edip ikinci piyonu alıyor.',
            'Black accepts the offer and takes another pawn.',
          ],
          [
            'b1 atın gelişti. Bir piyon eksiksin ama filin güvende ve artık rok yapabilirsin.',
            'Your b1 knight develops. You are a pawn down but your bishop is safe and castling is available.',
          ],
        ],
      },
      {
        moves: 'Qxd4 c5 Qd5 Be6 Qc6+ Bd7 Qd5 c4',
        verdict: 'mistake',
        label: ['Vezir şahları kurtarır mı?', 'Can queen checks save you?'],
        marks: { 0: '??', 1: '!', 7: '!' },
        notes: [
          [
            'Maddi denge geri geldi fakat vezirin temposuyla filin güvenliği birbirine bağlandı.',
            'Material is level again but a tempo against your queen now affects your bishop.',
          ],
          [
            'Vezire saldırırken c4’ü hazırlıyor. b5 piyonu a4 ile c4’ü zaten denetliyor.',
            'Black attacks the queen and prepares c4. The b5 pawn already controls a4 and c4.',
          ],
          [
            'Vezir f7’yi hedefliyor. Siyah savunurken de zaman kazanabilir mi?',
            'Your queen targets f7. Can Black gain another tempo while defending?',
          ],
          [
            'Fil f7’yi koruyor ve d5’teki vezire saldırıyor.',
            'The bishop protects f7 and attacks your queen on d5.',
          ],
          ['Bir şah çekerek zaman kazanmaya çalışıyorsun.', 'You try to gain time with a check.'],
          [
            'Siyah araya girerken yine vezire saldırıyor.',
            'Black blocks the check with another attack on the queen.',
          ],
          [
            'Vezir eski karesine döndü. c2 ise hâlâ kendi piyonunla dolu.',
            'The queen returns to d5. Your own pawn still occupies c2.',
          ],
          [
            'c4 piyonu b3 filini sıkıştırdı. a2 ve c2 dolu, a4 ile c4’ü b5 piyonu tutuyor.',
            'The c4 pawn traps the b3 bishop. Your pawns occupy a2 and c2, and b5 covers a4 and c4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_open',
    group,
    setup: castle + ' Nxe4',
    title: ['Açık İspanyol · Rakip e4’ü aldı', 'Open Spanish · Black took on e4'],
    question: [
      'Piyonunu hemen mi geri istemelisin? Siyah şah merkezdeyken e hattı nasıl açılır?',
      'Must you demand your pawn back immediately? How can you open the e-file while Black’s king is still there?',
    ],
    principle: [
      'd4 ile e5’e saldırırken f3 atının önünü kapatmazsın. Rakip bir süre piyon önde kalsa da e hattında kalenin çalışacağı bir hedef doğar.',
      'Playing d4 attacks e5 and keeps your knight active. Even if Black stays a pawn up for a while, a target appears for your rook on the e-file.',
    ],
    lines: [
      {
        moves: 'd4 b5 Bb3 d5 dxe5 Be6',
        label: ['Merkezi aç', 'Open the centre'],
        verdict: 'main',
        marks: { 0: '!' },
        notes: [
          [
            'd piyonun e5’i hedefliyor. Siyah e5 piyonuyla alırsa e hattında kendi atı ve şahı kalır.',
            'Your pawn attacks e5. If Black captures with the e-pawn, only the knight and king remain on the e-file.',
          ],
          [
            'Siyah merkezden önce filini sorguluyor. Bir sonraki hamlede …d5 için zaman arıyor.',
            'Black attacks your bishop first, looking for time to play …d5.',
          ],
          [
            'Fil yeni çaprazından f7’ye bakıyor. Aradaki d5 karesini unutma.',
            'The bishop looks towards f7 from its new diagonal. Remember the d5 square in between.',
          ],
          [
            'd5 piyonu e4 atını koruyor ve b3 filinin yolunu kesiyor.',
            'The d5 pawn supports the e4 knight and blocks the bishop on b3.',
          ],
          [
            'Piyonu geri aldın. e5’teki piyon f6’yı denetlediği için siyah at kolayca geri dönemiyor.',
            'Material is level. The e5 pawn covers f6, making it awkward for the knight to return.',
          ],
          [
            'Fil d5’i destekledi. Şimdi Beyaz c3 ile d4’ü denetleyebilir ya da Qe2 ile e hattına yüklenebilir.',
            'The bishop supports d5. White can control d4 with c3 or build pressure with Qe2.',
          ],
        ],
      },
      {
        moves: 'Qe2 Nc5 Bxc6 dxc6 Qxe5+',
        label: ['Vezirle geri iste', 'Demand the pawn with the queen'],
        verdict: 'alternative',
        notes: [
          [
            'Vezir e4 atına saldırır. Atın e5 piyonu yüzünden şaha açmazda olmadığını fark et.',
            'The queen attacks the e4 knight. The e5 pawn means the knight is not pinned to the king.',
          ],
          [
            'At hem kaçıyor hem a4 filine saldırıyor.',
            'The knight retreats with an attack on the a4 bishop.',
          ],
          [
            'Tehdit altındaki filini c6 atıyla değişiyorsun.',
            'Trade the attacked bishop for the knight on c6.',
          ],
          [
            'd piyonu geri alıyor. c6’daki yeni piyon artık e5’i korumuyor.',
            'The d-pawn recaptures. The new pawn on c6 does not guard e5.',
          ],
          [
            'Piyonunu şah çekerek geri aldın ama ana yoldaki b3 filini artık kullanamayacaksın.',
            'You recover the pawn with check but give up the bishop that reached b3 in the main line.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_closed',
    group,
    setup: castle + ' Be7',
    title: ['Kapalı İspanyol · Hangi taş e4’ü tutacak?', 'Closed Spanish · Who guards e4?'],
    question: [
      'b1 atını c3’e getirerek e4’ü koruyabilirsin. Peki c piyonunu nereye sürmeyi planlıyordun?',
      'You could defend e4 by moving the b1 knight to c3. Where were you planning to put the c-pawn?',
    ],
    principle: [
      'Gelişim hamlesi seçerken sıradaki piyon sürüşünü düşün. Kaleyi e1’e koymak hem e4’ü korur hem de c3’ü piyona bırakır.',
      'When choosing how to develop, remember the next pawn move. A rook on e1 protects e4 and leaves c3 for the pawn.',
    ],
    lines: [
      {
        moves: 'Re1 b5 Bb3 d6 c3',
        verdict: 'main',
        label: ['c3’ü piyona ayır', 'Reserve c3 for the pawn'],
        notes: [
          [
            'Kale e4’ü tutuyor. Artık c6 atını değişip e5’i alma fikrini yeniden hesaplayabilirsin.',
            'The rook guards e4. Now reconsider exchanging on c6 and taking e5.',
          ],
          [
            'Siyah bu hesabı kesiyor ve fili c6 çaprazından uzaklaştırıyor.',
            'Black prevents that idea by driving the bishop off the c6 diagonal.',
          ],
          [
            'Fil f7 yönüne döndü. Peki …Na5 gelirse nereye kaçacak?',
            'The bishop turns towards f7. Where will it go after …Na5?',
          ],
          [
            'Siyah e5’i desteklerken c8 filini de serbest bıraktı.',
            'Black reinforces e5 and frees the c8 bishop.',
          ],
          [
            'Bu piyon d4’ü destekler ve fil için c2’yi boşaltır.',
            'This pawn supports d4 and vacates c2 for the bishop.',
          ],
        ],
      },
      {
        moves: 'Nc3 b5 Bb3 d6',
        label: ['Atı hemen geliştir', 'Develop the knight at once'],
        verdict: 'alternative',
        notes: [
          [
            'At e4’ü tutuyor fakat artık c piyonunu süremezsin.',
            'The knight protects e4 but now the c-pawn cannot move.',
          ],
          ['Filin yine bir karar vermesi gerekiyor.', 'Your bishop faces the same decision again.'],
          [
            'b3’te fil aktif. c2 dolu kaldığı için a2’de yer açmayı düşünebilirsin.',
            'The bishop is active on b3. Since c2 is occupied, you might make room on a2.',
          ],
          [
            'Siyah e5’i destekledi. Beyaz d3 ile sakin biçimde devam edebilir.',
            'Black reinforces e5. White can continue quietly with d3.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_marshall_choice',
    group,
    setup: closed + ' O-O',
    title: [
      'Anti-Marshall · Rok sırası neyi değiştirdi?',
      'Anti-Marshall · What changed with castling?',
    ],
    question: [
      'Siyah d piyonunu oynatmadan rok yaptı. c3’e karşı kaç kare sürebilir?',
      'Black castled without moving the d-pawn. How far can that pawn go in reply to c3?',
    ],
    principle: [
      '…d6 yerine hemen rok gelmesi …d5 fedasını mümkün kılar. a4 bu olasılığı yasaklamaz ama b5’e saldırarak rakibe ayrı bir sorun çıkarır.',
      'Castling before …d6 keeps the …d5 gambit available. Playing a4 does not ban the break, but gives Black a new problem on b5.',
    ],
    lines: [
      {
        moves: 'a4 b4 d3',
        label: ['b5’i sorgula', 'Question b5'],
        verdict: 'main',
        notes: [
          [
            'a piyonu b5’e saldırır. a2 boşaldığı için filin de bir kaçış karesi daha var.',
            'The a-pawn attacks b5. The bishop also has a new retreat on a2.',
          ],
          [
            'Siyah değişimden kaçıyor. Artık hemen c3 sürersen b4 piyonu alabilir.',
            'Black avoids the exchange. An immediate c3 could now be met by a pawn capture from b4.',
          ],
          [
            'e4’ü bir kez daha koru. c1 filinin önünü açtın ve b1 atını d2 üzerinden geliştirebilirsin.',
            'Reinforce e4. You have freed the c1 bishop and can bring the b1 knight through d2.',
          ],
        ],
      },
      {
        moves: 'c3 d5 exd5 Nxd5',
        label: ['Marshall’a izin ver', 'Allow the Marshall'],
        verdict: 'alternative',
        notes: [
          [
            'c3 ile alıştığın merkezi kurmak istiyorsun. Bu kez siyah şah çoktan güvende.',
            'You plan the familiar centre with c3. This time Black’s king is already safe.',
          ],
          [
            'İşte fark. Siyah vezir piyonunu tek seferde d5’e getiriyor.',
            'Here is the difference. Black plays the queen’s pawn straight to d5.',
          ],
          ['Alarak e hattını kalene açıyorsun.', 'Capturing opens the e-file for your rook.'],
          [
            'At geri aldı. Artık e5’e iki beyaz taş bakıyor ve c6 atı tek savunucu.',
            'The knight recaptures. Two white pieces now attack e5 and only the c6 knight defends it.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_marshall',
    group,
    setup: closed + ' O-O c3 d5 exd5 Nxd5',
    title: ['Marshall · Bir piyonun bedeli', 'Marshall · The cost of a pawn'],
    question: [
      'e5’te iki saldırganın var. Önce kaleyle mi atla mı almalısın? Sonra gelişmemiş taşlarını say.',
      'Two pieces attack e5. Should the rook or the knight take first? Count your undeveloped pieces afterwards.',
    ],
    principle: [
      'Aynı karede iki alış varsa önce daha ucuz taşı kullanmayı dene. Piyonu aldıktan sonra saldırı sırası rakibe geçer.',
      'When two captures are possible on the same square, calculate the cheaper piece first. Once you have the pawn, it is Black’s turn to attack.',
    ],
    lines: [
      {
        moves: 'Nxe5 Nxe5 Rxe5 c6 Re1 Bd6',
        label: ['Önce at', 'Knight first'],
        verdict: 'main',
        notes: [
          [
            'At e5’i alıyor. c6 atı alırsa geride e1 kalesi hazır.',
            'Your knight takes. The e1 rook is ready if the c6 knight recaptures.',
          ],
          ['Siyah ilk saldırganı kaldırıyor.', 'Black removes the first attacker.'],
          [
            'Kaleyle geri alınca bir piyon öndesin. b1 atın ve c1 filin hâlâ başlangıçta.',
            'Recapturing leaves you a pawn up. Your b1 knight and c1 bishop are still at home.',
          ],
          [
            'Siyah d5 atını sağlamlaştırıyor. Artık e7 fili d6’ya giderek kaleye saldırabilir.',
            'Black shores up the d5 knight. The e7 bishop can now attack the rook from d6.',
          ],
          [
            'Kaleyi güvenli yere çekiyorsun ama bu hamlede yeni bir taş geliştiremedin.',
            'The rook retreats safely but this move has developed no new piece.',
          ],
          [
            'Fil h2’ye bakıyor. Vezir h4’e gelirse bu piyonu nasıl savunacağını şimdiden düşün.',
            'The bishop eyes h2. Start thinking about how to protect that pawn if the queen reaches h4.',
          ],
        ],
      },
      {
        moves: 'Rxe5 Nxe5 Nxe5',
        label: ['Önce kale', 'Rook first'],
        verdict: 'mistake',
        marks: { 0: '?' },
        notes: [
          [
            'Aynı piyonu aldın fakat c6 atının karşısına bu kez bir kale bıraktın.',
            'You take the same pawn but this time you leave a rook for the c6 knight.',
          ],
          [
            'Siyah kalesini oynatmadan seninkini tahtadan kaldırdı.',
            'Black removes your rook without moving either of theirs.',
          ],
          [
            'Geri alışın sonunda bir at ve piyon için kale verdin. Önceki sırada kalen tahtada kalıyordu.',
            'You have traded a rook for a knight and a pawn. In the other move order your rook survived.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_h3',
    group,
    setup: centre,
    title: ['Kapalı merkez · Bir tempo neden h3’e gider?', 'Closed centre · Why spend a tempo on h3?'],
    question: [
      'd4’ü hemen sürersen c8 fili f3 atını nereden açmaza alır? At hangi taşı arkasında bırakıyor?',
      'If you play d4 immediately, where can the c8 bishop pin your f3 knight? What is behind the knight?',
    ],
    principle: [
      'h3 küçük bir önlem. Atın vezirine açmaza girmesini engelliyor. d4’ü hemen oynamak da mümkün, ama o zaman …Bg4’e yanıt hazırlamalısın.',
      'The small precaution h3 prevents a pin to your queen. An immediate d4 is playable too, provided you have an answer to …Bg4.',
    ],
    lines: [
      {
        moves: 'h3 h6 d4 Re8 Nbd2 Bf8 Nf1 Bb7 Ng3',
        label: ['Fischer–Gligorić, 1970', 'Fischer–Gligorić, 1970'],
        verdict: 'main',
        notes: [
          [
            'g4’ü kontrol et. Böylece d4’ten sonra f3 atı serbest kalır.',
            'Take control of g4 so the f3 knight can move freely after d4.',
          ],
          [
            'Siyah da g5’e bir beyaz taşın girmesini engelliyor.',
            'Black similarly guards against a white piece coming to g5.',
          ],
          [
            'c3 hazırlığının karşılığını al. İki merkez piyonun yan yana duruyor.',
            'Cash in on the preparation c3. Your two centre pawns now stand side by side.',
          ],
          [
            'Kale e hattına geldi ve f8’i fil için boşalttı.',
            'The rook joins the e-file and makes f8 available to the bishop.',
          ],
          [
            'b1 atın d2’ye gelir. Neden b1 atı? Çünkü f3 atı da d2’ye gidebilirdi.',
            'Bring the b1 knight to d2. The letter b tells it apart from the f3 knight, which could also go there.',
          ],
          [
            'Fil kale ile yer değiştirdi. e8 kalesi şimdi e5’i destekliyor.',
            'The bishop has switched places with the rook. The e8 rook now supports e5.',
          ],
          [
            'Geri gidiyor gibi görünen at, c1 filinin yolunu açarak g3’e hazırlanıyor.',
            'The apparently retreating knight frees the c1 bishop and heads for g3.',
          ],
          [
            'Siyahın fili b7’den kendi c6 atına bakıyor. At çekildiğinde çapraz açılacak.',
            'The black bishop faces its own knight on c6. Moving the knight will uncover the diagonal.',
          ],
          [
            'At artık hem e4’ü korur hem f5’e girmeyi düşünür. Üç hamlelik yolun amacı buydu.',
            'The knight now guards e4 and eyes f5. That was the point of the three-move journey.',
          ],
        ],
      },
      {
        moves: 'd4 Bg4 Be3',
        label: ['Merkezi hemen kur', 'Build the centre immediately'],
        verdict: 'alternative',
        notes: [
          [
            'Bir tempo kazandın. Fakat g4’ü henüz kontrol etmedin.',
            'You save a tempo but have yet to take control of g4.',
          ],
          [
            'f3 atı oynarsa fil d1 vezirine saldırır. Bu göreli bir açmaz, atın hareketi yasal.',
            'If your f3 knight moves, the bishop attacks the queen on d1. This is a relative pin, so moving the knight is legal.',
          ],
          [
            'd4’ü bir taşla daha koru. Böylece f3 atına binen yükü azaltırsın.',
            'Give d4 another defender and reduce the burden on the f3 knight.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_berlin',
    group,
    setup: berlin,
    title: ['Berlin · Erken vezir değişimi ister misin?', 'Berlin · Do you want an early queen trade?'],
    question: [
      'Siyah henüz …a6 sürmeden e4’e saldırdı. Bu piyonun yerinde kalması mı, merkezin hemen açılması mı senin için daha önemli?',
      'Black attacks e4 before playing …a6. Do you want to keep that pawn in place or open the centre immediately?',
    ],
    principle: [
      'd3 ile e4’ü savunup vezirleri tahtada tutmayı deneyebilirsin. Rok da güçlüdür, fakat …Nxe4 sonrasında başka bir merkez yapısı oluşabilir.',
      'With d3 you can defend e4 and try to keep queens on. Castling is also strong, but …Nxe4 can lead to a very different pawn centre.',
    ],
    lines: [
      {
        moves: 'd3 Bc5 O-O',
        label: ['Anti-Berlin', 'Anti-Berlin'],
        verdict: 'main',
        notes: [
          [
            'Piyonun e4’ü korur. f3 atının e5’e saldırması için henüz acele yok.',
            'Your pawn guards e4. There is no rush to act on your knight’s pressure against e5.',
          ],
          [
            'Fil f2’ye bakıyor. Bu kareyi şimdilik sadece şahın tutuyor.',
            'The bishop aims at f2, defended for now only by your king.',
          ],
          [
            'Rokla şaha ek olarak f1 kalesi de f2’yi tutuyor. Artık c3 ile d4’ü hazırlayabilirsin.',
            'After castling, the f1 rook joins the king in defending f2. You can now prepare d4 with c3.',
          ],
        ],
      },
      {
        moves: 'O-O Nxe4 d4 Nd6',
        label: ['Merkezi hemen aç', 'Open the centre now'],
        verdict: 'alternative',
        notes: [
          [
            'Şahı kenara çekiyorsun ama e4 üzerinde henüz savunucun yok.',
            'You move the king to safety but e4 still has no defender.',
          ],
          [
            'Siyah piyonu kabul etti. e hattında kalenin önünde artık kendi piyonun olmayacak.',
            'Black takes the pawn. Your own pawn will no longer block a rook on the e-file.',
          ],
          ['e5’e saldırırken c1 filinin önünü aç.', 'Attack e5 and free the bishop on c1.'],
          [
            'At b5 filini hedefliyor. Siyahın …a6 sürmemiş olması tam burada önem kazanıyor.',
            'The knight attacks your bishop on b5. This is where Black’s omission of …a6 matters.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_berlin_wall',
    group,
    setup: berlin + ' O-O Nxe4 d4 Nd6',
    title: ['Berlin Duvarı · Vezirsiz oyuna geçiş', 'Berlin Wall · Entering a queenless game'],
    question: [
      'At filine saldırdı. c6’da değişince d hattındaki iki siyah taşın hangileri yer değiştirecek?',
      'The knight attacks your bishop. Which two black pieces will vacate the d-file after an exchange on c6?',
    ],
    principle: [
      'Vezirler gidince rok hakkının değeri azalır. Beyazın ilerideki e piyonu alan kazanır, siyahın ise iki fili vardır.',
      'With queens gone, castling rights matter less. White has space from the advanced e-pawn and Black has the bishop pair.',
    ],
    lines: [
      {
        moves: 'Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8 Nc3',
        label: ['Duvarı incele', 'Inspect the wall'],
        verdict: 'main',
        notes: [
          [
            'Saldırı altındaki filini c6 atıyla değiş. d6’daki atı değil, diğer atı aldın.',
            'Exchange your attacked bishop for the c6 knight. You have taken the other knight, not the one on d6.',
          ],
          [
            'Önce d7 piyonu d hattından çıktı. Şimdi vezirlerin arasında senin d4 piyonun ve siyahın d6 atı var.',
            'First the d7 pawn leaves the file. Your d4 pawn and the d6 knight still separate the queens.',
          ],
          [
            'Piyonu geri alıyorsun. d hattında yalnız at kaldı.',
            'You recover the pawn. Only the knight stands between the queens.',
          ],
          [
            'At da çekildi. Vezirler birbirini görüyor.',
            'The knight moves off too. The queens face each other.',
          ],
          ['Vezirleri değişerek siyah şahı d8’e çağır.', 'Trade queens to draw the black king to d8.'],
          [
            'Siyah rok yapamaz ama vezirler tahtadan kalktığı için şahını kovalamak eskisi kadar kolay değil.',
            'Black cannot castle, but chasing the king is harder without queens.',
          ],
          [
            'Gelişimi tamamlamaya yaklaş. At d5’i denetler, c1 filini oynadıktan sonra kalelerin d hattını kullanabilir.',
            'Develop and cover d5. Once the c1 bishop moves, your rooks can use the d-file.',
          ],
        ],
      },
      {
        moves: 'Ba4 exd4 Nxd4',
        label: ['Fili sakla', 'Keep the bishop'],
        verdict: 'alternative',
        notes: [
          [
            'Rakibin iki filine karşı kendi fil çiftini de tutmak istiyorsun.',
            'You retain both bishops to match Black’s pair.',
          ],
          ['Siyah merkezden bir piyon daha aldı.', 'Black takes another central pawn.'],
          [
            'Birini geri aldın. Hâlâ bir piyon geridesin, ama vezirler tahtada ve f1 kalesi e1’e hazır.',
            'You get one back. Still a pawn down, you retain queens and can bring your f1 rook to e1.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_berlin_f2',
    group,
    setup: berlin + ' d3 Bc5 Bxc6 dxc6',
    title: ['Anti-Berlin · Aynı çatal, başka hedef', 'Anti-Berlin · Same fork, different target'],
    question: [
      'd3 piyonu e4’ü koruyor. Öyleyse e5’i almak güvenli mi? c5 filinin baktığı kareye bir kez daha bak.',
      'Your d3 pawn protects e4. Does that make e5 safe to take? Look again at the square targeted by the bishop on c5.',
    ],
    principle: [
      'İlk değişim örneğinde …Qd4 e4’teki piyonu alıyordu. Burada c5 filinin yardımıyla f2’de mat tehdidi var. Tek bir taşın yeri hesabı değiştirdi.',
      'In the first exchange example …Qd4 recovered the pawn on e4. Here the c5 bishop helps threaten mate on f2. One piece changes the calculation.',
    ],
    lines: [
      {
        moves: 'O-O Qe7 Nbd2',
        label: ['f2’ye destek getir', 'Reinforce f2'],
        verdict: 'main',
        notes: [
          [
            'Kaleyi f1’e getirip f2’ye ikinci koruyucu ekle.',
            'Bring the rook to f1 to add a second defender to f2.',
          ],
          [
            'Siyah e5’i vezirle desteklerken rok için seçeneklerini koruyor.',
            'Black reinforces e5 with the queen and keeps castling options open.',
          ],
          [
            'At d2’den e4’ü korur ve c4’e gidebilir.',
            'The knight guards e4 from d2 and can head to c4.',
          ],
        ],
      },
      {
        moves: 'Nxe5 Qd4 O-O Qxe5',
        label: ['e5 piyonunu al', 'Take the e5 pawn'],
        verdict: 'mistake',
        marks: { 0: '??', 1: '!' },
        notes: [
          [
            'Piyonu aldın ama f3’ten ayrılan at artık d4 karesini denetlemiyor.',
            'You win the pawn, but the knight has left f3 and no longer covers d4.',
          ],
          [
            'Vezir hem atı alabilir hem de f2’de mat edebilir. Atı f3’e geri çekmek matı önlemiyor.',
            'The queen can take the knight or mate on f2. Retreating the knight to f3 does not stop mate.',
          ],
          [
            'Rok f2’yi kurtarır. Şimdi e5’teki atı kim koruyor?',
            'Castling saves f2. Who protects the knight on e5 now?',
          ],
          [
            'Hiçbir taş. Siyah bir piyon karşılığında at kazandı.',
            'Nobody. Black has won a knight for a pawn.',
          ],
        ],
      },
      {
        moves: 'Nxe5 Qd4 Nf3 Qxf2#',
        label: ['Atı kurtarmayı dene', 'Try to save the knight'],
        verdict: 'mistake',
        marks: { 2: '??' },
        notes: [
          ['Bir piyon aldın ve d4’ü bıraktın.', 'You win a pawn and give up control of d4.'],
          ['Vezir d4’ten e3 üzerinden f2’ye bakar.', 'The queen looks through e3 towards f2.'],
          [
            'At vezire saldırıyor ama rakibin şah çekerek kaçabileceği kareyi unuttun.',
            'You attack the queen, overlooking its escape with check.',
          ],
          [
            'c5 fili veziri koruyor. Şah f2’ye gidemez, kaçış karesi de kalmadı.',
            'The c5 bishop protects the queen. The king cannot capture on f2 and has no escape.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_schliemann',
    group,
    setup: spanish + ' f5',
    title: ['Schliemann · Kanat piyonuna merkezle yanıt', 'Schliemann · Meet a wing pawn in the centre'],
    question: [
      'f5 piyonunu alırsan …e4 hangi taşına saldırır? e4’ü koruyarak bu tempoyu rakibe vermemeyi dene.',
      'If you take on f5, which piece will …e4 attack? Try defending e4 to deny Black that tempo.',
    ],
    principle: [
      'Rakibin kanattan bir piyon sürmesi seni oradan almak zorunda bırakmaz. Önce kendi merkezini koru, sonra açık hattın kime yarayacağını hesapla.',
      'A wing thrust does not oblige you to capture there. Secure your centre and work out who benefits from the open file.',
    ],
    lines: [
      {
        moves: 'd3 fxe4 dxe4 Nf6 O-O',
        label: ['Sakin geri alış', 'A quiet recapture'],
        verdict: 'main',
        notes: [
          [
            'd piyonu e4’te geri almaya hazırlanırken c1 filinin de yolunu açıyor.',
            'The d-pawn prepares to recapture on e4 and opens the c1 bishop’s diagonal.',
          ],
          ['Siyah piyon f3 atına saldırdı.', 'The black pawn attacks your f3 knight.'],
          [
            'Atını oynatmadan tehdidi kaldırdın. d hattında artık beyaz piyon yok.',
            'You remove the threat without moving the knight. There is no white pawn on the d-file now.',
          ],
          ['Siyah e4’ü bir daha hedef alıyor.', 'Black targets e4 again.'],
          [
            'Şahın güvene çıktı. …Nxe4 gelirse e hattında Re1 ile ata baskı kurabilirsin.',
            'Your king is safe. If …Nxe4 comes, Re1 can pressure the knight on the e-file.',
          ],
        ],
      },
      {
        moves: 'Nc3 fxe4 Nxe4 d5',
        label: ['Atla geri al', 'Recapture with a knight'],
        verdict: 'alternative',
        notes: [
          [
            'Bu kez e4’ü b1 atı savunuyor. d piyonunu d4 için saklayabilirsin.',
            'The b1 knight guards e4 this time. You can save the d-pawn for d4.',
          ],
          [
            'Az öncekiyle aynı alış. Hangi taşınla geri alacağını önceden seçtin.',
            'The same capture as before. You already chose your recapturing piece.',
          ],
          [
            'At merkezde etkin ama bir piyon hamlesiyle kovulabilir.',
            'The central knight is active but a pawn can drive it away.',
          ],
          [
            'Siyah e4 atına saldırdı. d7 boşaldığı için artık c6 atı şaha açmazda.',
            'Black attacks the e4 knight. With d7 vacant, the c6 knight is now pinned to the king.',
          ],
        ],
      },
      {
        moves: 'exf5 e4 Qe2 Qe7',
        label: ['Gambiti kabul et', 'Accept the gambit'],
        verdict: 'alternative',
        notes: [
          [
            'Bir piyon kazandın ama e4 karesini rakibe bıraktın.',
            'You win a pawn but leave e4 to Black.',
          ],
          ['Piyon f3 atına saldırıyor.', 'The pawn attacks the knight on f3.'],
          [
            'Atı kaçırmak yerine piyonu şaha açmaza alıyorsun.',
            'Rather than retreat, you pin the pawn to the king.',
          ],
          [
            'Siyah veziri araya koydu. Artık piyon oynayabilir, atını yeniden düşünmelisin.',
            'Black interposes the queen. The pawn can move again, so reconsider the knight.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_bird',
    group,
    setup: spanish + ' Nd4',
    title: ['Bird · İki taşı birden kurtar', 'Bird · Save two pieces'],
    question: [
      'd4 atının hem b5 filine hem f3 atına baktığını gördün mü? İki tehdidi tek hamlede nasıl giderirsin?',
      'Did you notice that the d4 knight attacks both b5 and f3? How can you answer both threats in one move?',
    ],
    principle: [
      'Çatalda ilk adayın saldıran taşı almak olsun. Bu değişimde d4’e gelen siyah piyon, b1 atının c3’e çıkmasını da engelliyor.',
      'When forked, check whether you can take the attacker. Here the black pawn arriving on d4 also takes c3 away from the b1 knight.',
    ],
    lines: [
      {
        moves: 'Nxd4 exd4 O-O c6 Bc4',
        label: ['Saldıranı değiş', 'Trade off the attacker'],
        verdict: 'main',
        notes: [
          [
            'Atın hedefte ama aynı zamanda d4’teki saldırganı alabilir.',
            'Your knight is attacked, but it can capture the attacker on d4.',
          ],
          [
            'Siyah geri aldı. Yeni piyon c3 ve e3’ü tutuyor.',
            'Black recaptures. The new pawn controls c3 and e3.',
          ],
          [
            'Şahını ortaya bırakma. Sonra d3 ile c1 filini geliştirebilirsin.',
            'Secure the king. Later d3 can release the c1 bishop.',
          ],
          [
            'Siyah filine saldırarak …d5 için destek kuruyor.',
            'Black attacks your bishop and builds support for …d5.',
          ],
          [
            'Fil f7’ye yöneldi. …d5 gelirse exd5 seçeneğini hesapla.',
            'The bishop points at f7. Calculate exd5 if Black pushes …d5.',
          ],
        ],
      },
      {
        moves: 'Nxd4 exd4 Bc4',
        label: ['Fili erkenden çıkar', 'Move the bishop early'],
        verdict: 'alternative',
        notes: [
          ['Önce iki tehdidi yaratan atı kaldır.', 'Remove the knight that created both threats.'],
          ['d4 piyonu seni c3’ten uzak tutuyor.', 'The d4 pawn denies you c3.'],
          [
            'Fil …c6 ile kovulmadan c4’e gitti. Artık siyah …c6 oynarsa rok için zamanın var.',
            'The bishop moves to c4 before …c6 can hit it. Now …c6 gives you time to castle.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_classical',
    group,
    setup: spanish + ' Bc5',
    title: ['Klasik savunma · Tek sürüşle iki hedef', 'Classical defence · One push, two targets'],
    question: [
      'Siyahın fili c5’te, piyonu e5’te. Hangi piyonun ikisine birden saldırabilir? Sürmeden önce ona destek bul.',
      'Black has a bishop on c5 and a pawn on e5. Which pawn could attack both? Find support before advancing it.',
    ],
    principle: [
      'c3, d4’ü hazırlar. d4 gelince bazen piyon kazanmazsın ama fil tekrar oynamak zorunda kalır ve sen merkezde alan elde edersin.',
      'Play c3 to support d4. The push may win no material, but the bishop can lose time while you gain central space.',
    ],
    lines: [
      {
        moves: 'c3 Nf6 O-O O-O d4 Bb6',
        label: ['Merkezi tempoyla kur', 'Build the centre with tempo'],
        verdict: 'main',
        notes: [
          [
            'c piyonu d4’ü tutarken c6 atının d4’e girme ihtimalini de azaltır.',
            'Your c-pawn covers d4 and discourages the c6 knight from jumping in.',
          ],
          [
            'Siyah e4’ü hedef alıyor. Merkez açılırsa şahın nerede kalacak?',
            'Black targets e4. Where will your king be if the centre opens?',
          ],
          [
            'Önce şahı kenara al. f1 kalesi artık f2’yi de savunuyor.',
            'Castle first. The f1 rook also guards f2.',
          ],
          [
            'İki şah da kenarda. Planladığın sürüş için son bir kez c5’e bak.',
            'Both kings are safe. Take one more look at c5 before your push.',
          ],
          [
            'Piyon aynı anda fili ve e5’i hedefliyor. …exd4 gelirse c piyonuyla geri alabilirsin.',
            'The pawn attacks both the bishop and e5. You can recapture with the c-pawn after …exd4.',
          ],
          [
            'Fil çekildi. d4’ü e5’le hemen değiştirmek zorunda değilsin. Gelişmemiş b1 atına bir yol bul.',
            'The bishop retreats. You need not exchange on e5 immediately. Find a route for the b1 knight.',
          ],
        ],
      },
      {
        moves: 'O-O Nd4 Nxd4 Bxd4',
        label: ['Roku öne al', 'Castle first'],
        verdict: 'alternative',
        notes: [
          [
            'Şah güvene çıktı. Fakat c piyonu hâlâ başlangıçta.',
            'The king is safe but your c-pawn is still at home.',
          ],
          [
            'Siyah bu boşlukta d4’e girip b5 ve f3’e saldırıyor.',
            'Black uses that moment to enter d4, attacking b5 and f3.',
          ],
          ['At değişimiyle iki saldırıyı da karşıladın.', 'An exchange answers both threats.'],
          [
            'Bu kez fil d4’e geri aldı. c3 sürüşün artık aynı zamanda file saldıracak.',
            'This time the bishop recaptures on d4. Your c3 push will now attack it.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_steinitz',
    group,
    setup: spanish + ' d6',
    title: ['Steinitz · Açmaz ne zaman gerçek olur?', 'Steinitz · When is the pin real?'],
    question: [
      'd7 piyonu bir adım attı. Şimdi c6 atı oynarsa b5 filin hangi taşı görür?',
      'The d7 pawn moved one step. If the c6 knight moves now, which piece does your b5 bishop attack?',
    ],
    principle: [
      'Açmaz ancak atın arkasındaki hat açıkken geçerlidir. …Bd7 gelince aynı atın artık hareket edebildiğini yeniden hesapla.',
      'A pin depends on an open line behind the knight. Once …Bd7 arrives, recalculate with the knight free to move.',
    ],
    lines: [
      {
        moves: 'd4 Bd7 Nc3 Nf6',
        label: ['Açmaz sürerken ilerle', 'Push while the pin lasts'],
        verdict: 'main',
        notes: [
          [
            'At d4’teki piyonu alamaz. c6’dan ayrılsa b5 fili e8 şahını tehdit eder.',
            'The knight cannot take the pawn on d4. Leaving c6 would expose the king on e8 to your bishop.',
          ],
          [
            'Siyah araya fil koyarak bu sorunu çözüyor. c6 atı artık d4’e saldırıyor.',
            'Black interposes the bishop. The c6 knight can now take on d4.',
          ],
          [
            'b1 atını geliştir ve e4’ü destekle. f3 atın d4’ü koruyor.',
            'Develop the b1 knight and reinforce e4. Your f3 knight guards d4.',
          ],
          [
            'Yeni at e4’e bakıyor. Şimdi rok veya c6’da değişim fikirlerini karşılaştır.',
            'The new knight eyes e4. Compare castling with exchanging on c6.',
          ],
        ],
      },
      {
        moves: 'Nc3 Be7 d4',
        label: ['Önce e4’ü sağlamlaştır', 'Reinforce e4 first'],
        verdict: 'alternative',
        notes: [
          [
            'Şimdiden e4’ü korudun. Bunun karşılığında kendi c piyonun bir süre bekleyecek.',
            'You have protected e4 already, at the cost of blocking your c-pawn for a while.',
          ],
          [
            'Fil rok hazırlıyor ama d7’ye gelmedi. Yani c6 atının açmazı sürüyor.',
            'The bishop prepares to castle but did not go to d7. The c6 knight is still pinned.',
          ],
          [
            'Aynı merkez sürüşünü bu kez e4’te bir savunucun varken yaptın.',
            'You make the same central push with a defender already guarding e4.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_chigorin',
    group,
    setup: centre + ' h3 Na5',
    title: ['Çigorin · c2 karesinin ikinci işi', 'Chigorin · The second purpose of c2'],
    question: [
      'a5 atı filine saldırdı. c3 sürüşünün açtığı kareden hem fili kurtarıp hem e4’ü nasıl desteklersin?',
      'A knight on a5 attacks your bishop. Which square did c3 free that lets you save the bishop and guard e4?',
    ],
    principle: [
      'c2’deki fil d3 üzerinden e4’ü korur. Siyahın atı c6’yı boşalttıysa onun da bir planı var. c7 piyonu artık iki kare ilerleyebilir.',
      'From c2 the bishop guards e4 through d3. Black also had a reason to vacate c6. The c7 pawn can now advance two squares.',
    ],
    lines: [
      {
        moves: 'Bc2 c5 d4 Qc7 Nbd2',
        label: ['Geniş merkez', 'Broad centre'],
        verdict: 'main',
        notes: [
          [
            'c2 boş olduğu için atın fili almasına izin vermedin. Şimdi fil e4’e de bakıyor.',
            'The vacant c2 square lets your bishop escape and turn towards e4.',
          ],
          [
            'Siyah d4’e ikinci bir piyonla baskı yapıyor. c5 ve e5 aynı kareyi tutuyor.',
            'Black adds a second pawn to the fight for d4. Both c5 and e5 cover it.',
          ],
          [
            'd4’ü f3 atı ve c3 piyonu destekliyor. İki siyah piyondan hangisi alırsa alsın geri alabilirsin.',
            'Your knight on f3 and pawn on c3 back d4. You can recapture whichever black pawn takes.',
          ],
          [
            'Vezir c5’i doğrudan, e5’i ise d6 piyonunu destekleyerek koruyor.',
            'The queen guards c5 directly and backs up the d6 pawn, which guards e5.',
          ],
          [
            'Yeni bir taşın e4’ü tutuyor. Bu, f1 üzerinden g3’e giden manevranın ilk adımı olabilir.',
            'Another piece guards e4. This could be the first step on the route to g3 via f1.',
          ],
        ],
      },
      {
        moves: 'Bc2 c5 d3',
        label: ['Merkezi kapalı tut', 'Keep the centre closed'],
        verdict: 'alternative',
        notes: [
          ['Fili e4’ü koruyan çapraza al.', 'Retreat onto the diagonal that protects e4.'],
          ['Siyah d4’e iki taraftan bakıyor.', 'Black now covers d4 from both sides.'],
          [
            'd3, c1 filini serbest bırakır ama c2 filinin e4’ü görmesini keser. Şimdi e4’ü d3 piyonu savunuyor.',
            'The move frees the c1 bishop but blocks the c2 bishop’s view of e4. The d3 pawn now does that defensive job.',
          ],
        ],
      },
    ],
  },
  {
    id: 'spanish_breyer',
    group,
    setup: centre + ' h3 Nb8',
    title: ['Breyer · Rakip gerilerken sen ne kazanırsın?', 'Breyer · How do you use a retreat?'],
    question: [
      'Siyah atını başlangıç karesine geri götürdü. At d7 üzerinden e5’i yeniden tutmadan hangi sürüşü yapmak istersin?',
      'Black has returned a knight to its starting square. What do you want to push before it reaches d7 and guards e5 again?',
    ],
    principle: [
      '…Nb8 bir manevranın başlangıcıdır. At d7’den e5’i korurken c6’yı hem c piyonu hem b7 filinin çaprazı için boş bırakır.',
      'The retreat …Nb8 starts a manoeuvre. From d7 the knight guards e5 while leaving c6 open to both the c-pawn and the b7 bishop’s diagonal.',
    ],
    lines: [
      {
        moves: 'd4 Nbd7 Nbd2 Bb7 Bc2 c5',
        label: ['Merkezde alan al', 'Take central space'],
        verdict: 'main',
        notes: [
          [
            'At henüz yoldayken c3’ün desteklediği sürüşü yap.',
            'Make the push supported by c3 while the knight is in transit.',
          ],
          [
            'At geri döndü. Artık e5’i d6 piyonu ve d7 atı koruyor.',
            'The knight returns to play. The d6 pawn and d7 knight both guard e5.',
          ],
          [
            'Sen de b1 atını geliştir. e4 birazdan yeni bir saldırganla karşılaşacak.',
            'Develop your b1 knight too. A new attacker will soon target e4.',
          ],
          [
            'Fil b7’den c6 ve d5 üzerinden e4’e uzanıyor. At c6’da kalsaydı bu mümkün değildi.',
            'The bishop attacks e4 via c6 and d5. This would have been impossible with the knight still on c6.',
          ],
          [
            'Filini c2’ye alarak e4 üzerindeki baskıyı dengeliyorsun.',
            'Bringing the bishop to c2 reinforces e4.',
          ],
          [
            'c6 boş olduğu için siyah da c5’e ulaşabildi. Şimdi d4’e gelen baskıyı tekrar say.',
            'With c6 free, Black reaches c5 too. Count the pressure on d4 again.',
          ],
        ],
      },
      {
        moves: 'd3 Nbd7 Nbd2',
        label: ['Daha yavaş plan', 'A slower plan'],
        verdict: 'alternative',
        notes: [
          [
            'd piyonunu bir adım sürerek e4’ü destekledin. Karşılığında d4’te hemen alan kazanmadın.',
            'One step supports e4 but forgoes the immediate space gain on d4.',
          ],
          ['Siyah e5’i sağlamlaştırıyor.', 'Black reinforces e5.'],
          [
            'Atını f1’e doğru yola çıkar. d4’ü ileride sürmek istersen bir tempo daha harcayacaksın.',
            'Start the knight towards f1. You will spend another tempo if you want d4 later.',
          ],
        ],
      },
    ],
  },
];
