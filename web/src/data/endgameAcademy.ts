import type { StudyCard } from './studyCard.ts';

// Composed teaching examples. Each branch starts from the same decision board.
export const ENDGAME_ACADEMY: StudyCard[] = [
  {
    id: 'reserve_h_pawn',
    group: 'endgame',
    fen: '4k3/4P3/3K3p/8/8/8/7P/8 w - - 0 1',
    title: ['Yedek tempo · Bir kare mi, iki mi?', 'Reserve tempo · One square or two?'],
    question: [
      'Şahın e7 piyonunu koruyor. h piyonları karşı karşıya geldiğinde hamle sırasının kimde olmasını istersin?',
      'Your king guards e7. Whose turn should it be when the h-pawns lock together?',
    ],
    principle: [
      'Başlangıç karesindeki piyonu iki ayrı hamlede sürerek bir tempo kazanabilirsin. Burada h hattı kilitlendiğinde ilk oynayan şah görevini bırakıyor.',
      'Moving a pawn from its starting square in two stages can buy a spare move. Once the h-file locks here, the first king to move must abandon its post.',
    ],
    lines: [
      {
        moves: 'h3 h5 h4 Kf7 Kd7 Kf6 e8=Q',
        label: ['Son bekleme hamlesini sakla', 'Save the last waiting move'],
        verdict: 'main',
        marks: { 0: '!', 2: '!' },
        notes: [
          ['h4’e varmak için iki hamle kullan. Şahın yerinden ayrılmadan bir kez daha bekleyebileceksin.', 'Take two moves to reach h4. You will get one more chance to wait without moving your king.'],
          ['Siyah da şahını e8’de tutmak istedi. h5 piyonu artık h4’e ilerlemeye hazır.', 'Black also wants the king to stay on e8. The h5-pawn is ready to advance to h4.'],
          ['Piyonlar kilitlendi. d8 ve f8’i e7 piyonu, d7 ile e7’yi şahın tutuyor. Siyahın tek çıkışı f7.', 'The pawns lock. Your pawn covers d8 and f8, your king covers d7 and e7. Black has only f7.'],
          ['Şah e8’i boşalttı ama hâlâ terfi karesini kontrol ediyor. Hemen vezir çıkarsan şah onu alır.', 'The king left e8 but still controls it. Promote immediately and the king takes your queen.'],
          ['Şahın şimdi hem e7’yi hem e8’i koruyor. Siyahın e8’e dönme yolu da kapalı.', 'Your king now guards both e7 and e8. Black cannot return to e8 either.'],
          ['Şah uzaklaştı. h piyonlarının hâlâ kıpırdayamadığına dikkat et.', 'The king steps away. Notice that the h-pawns still cannot move.'],
          ['Terfi güvenli. Kazancı hazırlayan karar, ilk hamlede h4’ü boş bırakmaktı.', 'Promotion is safe. The winning decision was to leave h4 vacant on move one.'],
        ],
      },
      {
        moves: 'h4 h5 Ke6',
        label: ['Aynı diziliş, tersine dönen sıra', 'Same pieces, opposite turn'],
        verdict: 'mistake',
        marks: { 0: '?' },
        notes: [
          ['İki kare sürünce yedek hamleni harcadın. Siyah şimdi piyonu kilitleyebilir.', 'Advancing two squares spends your spare move. Black can lock the pawns now.'],
          ['Ana yoldaki h4 konumuyla karşılaştır. Bu kez sıra sende. Şah uzaklaşırsa e7 düşer.', 'Compare this with h4 in the main line. It is your move this time. Moving away loses e7.'],
          ['Piyonu korudun ama f7’yi de kapattın. Siyah şah tehdit altında değil ve h5 piyonu ilerleyemiyor. Pat.', 'You kept the pawn defended but closed f7 as well. The king is not in check and the h5-pawn is blocked. Stalemate.'],
        ],
      },
    ],
  },
  {
    id: 'passing_capture',
    group: 'endgame',
    fen: '7k/8/8/8/4p3/8/3P1K2/8 w - - 0 1',
    title: ['Geçerken alma · Görünmeyen tehlike', 'En passant · A hidden danger'],
    question: [
      'e4 piyonu d3’ü tutuyor. d4’e sıçrarsan gerçekten güvende misin? Önce şahının e piyonunu nasıl durduracağını bul.',
      'The e4-pawn attacks d3. Is jumping to d4 really safe? Find how your king can stop the e-pawn first.',
    ],
    principle: [
      'Rakip piyon dördüncü yatayındayken yanından iki kare sürerek geçmeyi düşünüyorsan geçerken almayı hesapla. Burada d piyonunu saklamak kazanç için şart.',
      'Before pushing two squares past a pawn on your fourth rank, calculate the en passant capture. Keeping the d-pawn is essential to winning here.',
    ],
    lines: [
      {
        moves: 'Ke3 Kg7 Kxe4 Kf6 Kd5',
        label: ['Önce yolu temizle', 'Clear the path first'],
        verdict: 'main',
        marks: { 0: '!' },
        notes: [
          ['e3’te hem piyonun önünü kestin hem e4’e saldırdın. d2 hâlâ yerinde.', 'On e3 you blockade the pawn and attack e4. Your pawn is still on d2.'],
          ['Siyah şah yaklaşıyor ama e4’ü savunmak için çok uzakta.', 'The black king approaches but is too far away to defend e4.'],
          ['Şimdi tek piyon sende. Onu sürmeden önce d hattında yer kazan.', 'You have the only pawn left. Gain ground on the d-file before advancing it.'],
          ['Siyah şah e5’i tutuyor. d5’e ulaşmanı engelleyebilir mi?', 'The black king covers e5. Can it prevent you reaching d5?'],
          ['d5’ten c6 ve d6’ya girişi hazırladın. Piyonu arkadan getirirken şahın onun önünde kalabilir.', 'From d5 you prepare to enter c6 or d6. Bring the pawn up behind your king, keeping the king in front.'],
        ],
      },
      {
        moves: 'd4 exd3 Ke3 Kg7 Kxd3',
        label: ['İki kare gitmek kurtarmıyor', 'The double step fails'],
        verdict: 'mistake',
        marks: { 0: '??', 1: '!' },
        notes: [
          ['d4 boş ve e4 piyonu çapraz gidiyor. Yine de geçtiğin d3 karesini hesaba katmalısın.', 'The d4-square is empty and the e4-pawn captures diagonally. You still need to account for the square you crossed, d3.'],
          ['Yalnızca bu hamlede Siyah d3’e geçip d4’teki piyonu alabilir. Tahtada iki piyonun da eski karesi boş.', 'On this move only, Black can land on d3 and remove your pawn from d4. Both pawns have now left their original squares.'],
          ['Şahın d3’e saldırıyor. Piyon d2’ye sürülse de şahın onu alabilir.', 'Your king attacks d3. Even if the pawn goes to d2 your king can take it.'],
          ['Siyahın kendi piyonunu kurtarması gerekmiyor. Senin artık terfi edecek piyonun yok.', 'Black need not save the pawn. You no longer have a pawn to promote.'],
          ['Tahtada sadece iki şah kaldı. Piyonu geri almak beraberliği kurtardı ama kazanç kaçtı.', 'Only the two kings remain. Recovering the pawn saves the draw, but the win is gone.'],
        ],
      },
    ],
  },
  {
    id: 'knight_fork_escape',
    group: 'endgame',
    fen: '8/4P1q1/5k2/7K/8/8/8/8 w - - 0 1',
    title: ['At terfisi · Matı çatalla önle', 'Knight promotion · Fork your way out'],
    question: [
      'Siyah g5’te mat tehdit ediyor. e8’e hangi taş çıkarsa hem şah çekip hem g7’deki vezire saldırır?',
      'Black threatens mate on g5. Which piece on e8 checks the king and attacks the queen on g7?',
    ],
    principle: [
      'Terfi taşını seçerken rakibin ilk şah çekişini hesapla. Atın sıçrayışı şahı ve veziri aynı anda hedefleyince rakip mat tehdidini uygulayamaz.',
      'Calculate the opponent’s first check before choosing a promotion. A knight that attacks king and queen together gives the opponent no time to deliver mate.',
    ],
    lines: [
      {
        moves: 'e8=N+ Kf7 Nxg7',
        label: ['Şah çekerek zaman kazan', 'Gain time with check'],
        verdict: 'main',
        marks: { 0: '!!' },
        notes: [
          ['e8’den bir kare yana, iki kare aşağı sayınca f6’ya ulaşırsın. İki yana, bir aşağı ise g7. Çatal kuruldu.', 'Count one file across and two ranks down from e8 to reach f6. Two across and one down gives g7. That is the fork.'],
          ['Şah g7’yi koruyor. Veziri alınca atını kaybetmek sonucu değiştirir mi?', 'The king guards g7. Would losing your knight after taking the queen change the result?'],
          ['Tek başına atla mat kurulamaz. Tahtada başka piyon da kalmadığı için oyun burada berabere biter.', 'A lone knight cannot deliver mate. With no other pieces or pawns left, the game ends here in a draw.'],
        ],
      },
      {
        moves: 'e8=Q Qg5#',
        label: ['Vezirin hamle sırası gelmiyor', 'The queen never gets a turn'],
        verdict: 'mistake',
        marks: { 0: '??' },
        notes: [
          ['e8’deki vezir f6’ya şah çekmiyor. Siyah kendi tehdidini hemen uygulayabilir.', 'The queen on e8 does not check f6. Black can carry out the threat immediately.'],
          ['f6 şahı g5’i koruyor. Vezir h4 ve h6’yı çaprazdan, g4 ve g6’yı dikeyden kesiyor. Mat.', 'The king on f6 guards g5. The queen cuts off h4 and h6 diagonally and g4 and g6 vertically. Checkmate.'],
        ],
      },
    ],
  },
  {
    id: 'minor_mate_gate',
    group: 'endgame',
    fen: '5B2/5K1k/8/8/8/5N2/8/8 w - - 0 1',
    title: ['Fil ve at · Köşeyi doğru anda kapat', 'Bishop and knight · Time the final seal'],
    question: [
      'Filin h8 köşesinin renginde. Siyah şahı o köşeye yöneltmek için h7’ye hangi taşla şah çekersin?',
      'Your bishop matches the colour of h8. Which piece can check on h7 to steer the king into that corner?',
    ],
    principle: [
      'Önce kaçış karelerini taşlar arasında paylaştır. At h7’yi tutarken şah g8’i keser. Ancak o zaman fil h8’e şah çekerek işi bitirir.',
      'Assign the exits first. The knight covers h7 while the king seals g8. Only then does the bishop finish by checking h8.',
    ],
    lines: [
      {
        moves: 'Ng5+ Kh8 Bg7#',
        label: ['Önce at, sonra fil', 'Knight first, bishop second'],
        verdict: 'main',
        marks: { 0: '!' },
        notes: [
          ['At h7’ye şah çekiyor. f8’deki fil h6’yı, f7’deki şah ise g6, g7 ve g8’i tutuyor.', 'The knight checks h7. Your bishop on f8 guards h6 and your king on f7 guards g6, g7 and g8.'],
          ['Tek kare h8 idi. Atı yeniden oynatma. Şahın h7’ye dönmesini engelliyor.', 'Only h8 was free. Leave the knight where it is. It prevents the king returning to h7.'],
          ['Fil g7’den h8’e saldırıyor. Şahın fili koruyor ve g8’i tutuyor. Üç taşın da ayrı bir görevi var.', 'The bishop attacks h8 from g7. Your king protects the bishop and covers g8. Each of the three pieces has its own job.'],
        ],
      },
      {
        moves: 'Bg7',
        label: ['Aynı fil hamlesi bir hamle erken', 'The same bishop move one turn early'],
        verdict: 'mistake',
        marks: { 0: '??' },
        notes: [
          ['Fil h8 ve h6’yı kapattı ama h7’ye şah çekmedi. g hattındaki üç kareyi de şahın tutuyor. Rakibin hamlesi kalmadı. Pat.', 'The bishop closed h8 and h6 without checking h7. Your king covers all three g-file exits. Black has no move. Stalemate.'],
        ],
      },
    ],
  },
  {
    id: 'separated_passers',
    group: 'endgame',
    fen: '8/1k6/8/P1P5/8/8/8/7K w - - 0 1',
    title: ['Ayrık geçerler · Şahın kararını bekle', 'Separated passers · Wait for the king to commit'],
    question: [
      'Siyah şah iki piyondan da birer hat uzakta. Şimdi birini sürmek mi, şahın hangi piyona yaklaşacağını beklemek mi daha iyi?',
      'The black king is one file away from each pawn. Should you push now or wait to see which pawn the king chases?',
    ],
    principle: [
      'Ayrık geçerler birbirini doğrudan korumasa da biri alınınca diğeri terfi edebilir. Bu konumda önce rakip şahı bir kanada çek, sonra uzaktaki piyonu sür.',
      'Separated passers can protect each other indirectly. If one falls, the other may promote. Here, wait until the king commits to one side, then advance the more distant pawn.',
    ],
    lines: [
      {
        moves: 'Kg2 Ka6 c6 Kxa5 c7 Kb6 c8=Q',
        label: ['Şah a hattına gelirse', 'If the king comes to the a-file'],
        verdict: 'main',
        marks: { 0: '!', 2: '!' },
        notes: [
          ['İki piyonu da beşinci yatayda tut. Şahını bir adım yaklaştırırken rakibi karar vermeye zorluyorsun.', 'Keep both pawns on the fifth rank. Bring your king one step closer and make Black choose.'],
          ['Siyah a5’e saldırdı. Şimdi şahın c8’e kaç adımda ulaşacağını say.', 'Black attacks a5. Count how many steps the king needs to reach c8.'],
          ['c piyonu terfiye iki hamle uzakta. a5’i almak Siyahın bir hamlesini harcar.', 'The c-pawn is two moves from promotion. Taking a5 will cost Black one move.'],
          ['Şah a5’ten c8’e en az üç adımda gider. Aradaki fark artık kapanmaz.', 'The king needs at least three steps from a5 to c8. It cannot close the gap.'],
          ['c8’e bir adım kaldı. Şah b6’ya çıksa bile c8’i tutamaz.', 'One step to c8. Even from b6 the king cannot control c8.'],
          ['Şah c7’ye saldırdı ama hamle sırası sende.', 'The king attacks c7, but it is your move.'],
          ['Vezir güvende. Öteki piyonu tam zamanında verdin.', 'The queen is safe. You gave up the other pawn at exactly the right time.'],
        ],
      },
      {
        moves: 'Kg2 Kc6 a6 Kxc5 a7 Kb6 a8=Q',
        label: ['Şah c hattına gelirse', 'If the king comes to the c-file'],
        verdict: 'alternative',
        notes: [
          ['Önce rakibin hangi piyonu hedeflediğini gör.', 'First see which pawn Black targets.'],
          ['Bu kez c5 tehdit altında. Hamleni de buna göre değiştir.', 'This time c5 is under attack. Adjust your move accordingly.'],
          ['a6’dan a8’e iki hamle kaldı. Şahın c5’e inmesi onu terfi karesinden uzaklaştırır.', 'The a-pawn is two steps away. Dropping to c5 will take the king away from the promotion square.'],
          ['Siyah bir piyon aldı ama artık a8’e üç adım uzakta.', 'Black won a pawn but is now three steps from a8.'],
          ['Şahın a7’yi tehdit etmesine izin verebilirsin. a8’e yetişemiyor.', 'Let the king threaten a7. It cannot catch the pawn on a8.'],
          ['b6’dan a8’e iki adım gerekir. Piyonun yalnız bir adıma ihtiyacı var.', 'From b6 the king needs two steps to a8. Your pawn needs only one.'],
          ['Hedef değişti ama hesap aynı kaldı. En uzaktaki piyon yetişti.', 'The target changed but the count was the same. The more distant pawn made it.'],
        ],
      },
      {
        moves: 'a6+ Kxa6 c6 Kb6 c7 Kxc7',
        label: ['Acele şah çekişi', 'A premature check'],
        verdict: 'mistake',
        marks: { 0: '??' },
        notes: [
          ['Şah çekerek a piyonunu doğrudan rakip şaha sundun.', 'Checking offers the a-pawn directly to the enemy king.'],
          ['Şah a5 yerine a6’da kaldı. Tek yatay fark yarışın sonucunu değiştiriyor.', 'The king stayed on a6 instead of a5. One rank changes the race.'],
          ['Şimdi c piyonunun iki adıma ihtiyacı var. Rakibin de c7’ye iki adımı var.', 'Now your pawn needs two moves. The king also needs two moves to reach c7.'],
          ['b6’daki şah bu kez piyon c7’ye varmadan yetişti.', 'This time the king reaches b6 before the pawn gets to c7.'],
          ['c7’ye vardığında sıra artık Siyahta.', 'When the pawn arrives on c7, it is Black’s turn.'],
          ['İki şah kaldı. Şah çekmek rakibin işine yaradı.', 'Only the kings remain. Giving check helped your opponent.'],
        ],
      },
    ],
  },
  {
    id: 'check_on_promotion',
    group: 'endgame',
    fen: '7k/8/2P5/8/8/6p1/8/3K4 w - - 0 1',
    title: ['Terfi yarışı · İlk şah çekişi', 'Promotion race · The first check'],
    question: [
      'İki piyonun da iki hamleye ihtiyacı var. Hangi taş terfi ederken şah çekip sonra çaprazdan g hattına geçebilir?',
      'Both pawns need two moves. Which piece can give check on promotion and then reach the g-file diagonally?',
    ],
    principle: [
      'Yarışı hesaplarken terfi karesinde durma. Şah çekerek terfi ediyorsan kazandığın hamleyi rakibin piyonuna saldırmak için kullan.',
      'Calculate beyond the promotion square. If you promote with check, use the extra turn to attack the enemy pawn.',
    ],
    lines: [
      {
        moves: 'c7 g2 c8=Q+ Kg7 Qg4+ Kf6 Qxg2',
        label: ['Çaprazdan g hattına gir', 'Enter the g-file diagonally'],
        verdict: 'main',
        marks: { 4: '!' },
        notes: [
          ['Şahın g piyonuna uzak. En hızlı savunma kendi piyonunu sürmek.', 'Your king is far from the g-pawn. Your fastest defence is to push your own pawn.'],
          ['Siyahın g1’de vezir çıkması d1’deki şahına şah çeker. Rakibe o tempoyu verme.', 'A black queen on g1 would check your king on d1. Do not give Black that tempo.'],
          ['Vezir sekizinci yatay boyunca şah çekiyor. g piyonu bir hamle beklemek zorunda.', 'The queen checks along the eighth rank. The g-pawn must wait a turn.'],
          ['Şah g7’ye geldi. c8’den sağa aşağı uzanan çaprazı izle. Hangi kareden iki hedefi birden görüyorsun?', 'The king comes to g7. Follow the diagonal down and right from c8. Which square lines up both targets?'],
          ['g4’ten yukarıda şaha, aşağıda piyona saldırıyorsun. Rakip önce şahını kurtarmalı.', 'From g4 you attack the king above and the pawn below. Black must save the king first.'],
          ['Şah g hattından çıktı. g2 artık savunmasız.', 'The king leaves the g-file. The pawn on g2 is undefended.'],
          ['Yarış bitti. Şimdi vezirle alanı daraltıp şahını yaklaştırabilirsin.', 'The race is over. Now restrict the king with your queen and bring your own king closer.'],
        ],
      },
      {
        moves: 'c7 g2 c8=N g1=Q+',
        label: ['At burada neden çalışmıyor?', 'Why does a knight fail here?'],
        verdict: 'mistake',
        marks: { 2: '??' },
        notes: [
          ['Aynı yarışı bir de at terfisiyle dene.', 'Try the same race with a knight promotion.'],
          ['Atın c8’den saldıracağı kareleri say. h8 bunlardan biri mi?', 'Count the squares a knight would attack from c8. Is h8 among them?'],
          ['At h8’e şah çekemiyor ve g1’i de tutmuyor. Siyahın önü açık.', 'The knight neither checks h8 nor covers g1. Black has a free hand.'],
          ['Şimdi şah çeken taraf Siyah. Vezire karşı tek atla kaldın.', 'Now it is Black who checks. You are left with a lone knight against a queen.'],
        ],
      },
    ],
  },
];
