import type { StudyCard } from './studyCard.ts';

// Vančura and the adjacent-file king comparison use the classical analysis at
// https://en.wikipedia.org/wiki/Rook_and_pawn_versus_rook_endgame#Vančura_position
export const PIECE_ENDGAMES: StudyCard[] = [
  {
    id: 'vancura_side',
    group: 'endgame',
    fen: 'R7/6k1/P4r2/8/3K4/8/8/8 b - - 0 1',
    title: ['Vančura savunması · Yandan arkaya', 'Vančura defence · From the side to the rear'],
    question: [
      'Beyaz şah c5’e yürümek istiyor. Hemen şah çekmek mi, a6’yı hedefte tutmak mı? Piyon ilerlerse kalen nereye geçecek?',
      'The white king wants to walk to c5. Should you check now or keep a6 under attack? Where will your rook go if the pawn advances?',
    ],
    principle: [
      'Beyaz kale kendi piyonunun yolunda. Altıncı yataydan piyona baskı yaparak kaleyi savunmaya bağla. Piyon a7’ye gelince arkasına geç. Şahını g7 civarında tut ki beyaz kale şah çekerek aradan çıkamasın.',
      'White’s rook blocks its own pawn. Attack the pawn along the sixth rank to tie the rook to its defence. Switch behind the pawn once it reaches a7. Keep your king near g7 so the white rook cannot step aside with check.',
    ],
    lines: [
      {
        moves: 'Rb6 Kc5 Rf6 a7 Ra6 Kb5 Ra1 Kb6 Rb1+',
        label: ['Piyon ilerlerse arkaya geç', 'Switch behind an advancing pawn'],
        verdict: 'main',
        marks: { 0: '!', 4: '!' },
        notes: [
          ['b6’dan a6’yı hedefte tut. Beyaz kale kaçarsa piyonu alırsın.', 'Keep a6 in sight from b6. If the white rook leaves, take the pawn.'],
          ['Şah şimdi b6’daki kalene saldırıyor. Yatay boyunca geri çekilmek için yerin var.', 'The king now attacks your rook on b6. You have room to retreat along the rank.'],
          ['f6’dan a6 hâlâ baskı altında. Şah b6’ya girmek isterse aynı yataydan geçemez.', 'From f6 you still attack a6. The king cannot step onto b6 across your line of fire.'],
          ['Piyon artık altıncı yatayda değil. Beyaz kalenin önünden çekilmesi tek başına yeterli olabilir.', 'The pawn has left the sixth rank. Moving the white rook aside could now be enough.'],
          ['Az önce boşalan kareye gir. a8’deki kale çekilirse a7 düşer.', 'Occupy the square just vacated. If the rook leaves a8, a7 falls.'],
          ['Şah b6’ya gelip piyonu korumak istiyor. Kaleni yakalamadan uzaklaş.', 'The king wants to defend the pawn from b6. Move away before the king traps your rook.'],
          ['a hattını bırakmadan şah çekme mesafesi kazanıyorsun.', 'Stay on the a-file and gain room for checks.'],
          ['Şah sonunda a7’yi korudu. Artık hedef piyondan şaha dönüyor.', 'The king finally guards a7. Now switch targets from pawn to king.'],
          ['b hattı boyunca siper yok. Şah c7’ye geçerse c1’den şah çekebilirsin. Şah uzaklaşınca yeniden a hattına dön.', 'There is no shelter on the b-file. If the king goes to c7, check from c1. Return to the a-file when the king moves away.'],
        ],
      },
      {
        moves: 'Rb6 Kc5 Rf6 Ra7+ Kg6 Ra8 Kg7',
        label: ['Kale şah çekerse', 'When the rook checks'],
        verdict: 'alternative',
        notes: [
          ['Piyonun yanındaki b6’yı kullan. Beyaz şah henüz orayı tutmuyor.', 'Use b6 next to the pawn while the white king does not cover it.'],
          ['Şah kaleyi kovalıyor ama a6’yı korumuyor.', 'The king chases the rook but does not guard a6.'],
          ['Piyonla teması kesmeden güvenli uzaklığa çık.', 'Keep contact with the pawn from a safe distance.'],
          ['Beyaz bu kez kaleyle çıkıyor. a7 dolu olduğu için piyon ilerleyemez.', 'This time White moves the rook out with check. The occupied a7-square stops the pawn.'],
          ['Şahı kalene yaklaştır. Beyaz kale a hattını terk ederse a6 korumasız kalır.', 'Step toward your rook. If the white rook leaves the a-file, a6 is undefended.'],
          ['Kale a7’yi boşalttı. Şahını g6’da unutursan piyon ilerledikten sonra g8’den şah gelebilir.', 'The rook vacates a7. Leave your king on g6 and a check on g8 may follow the pawn push.'],
          ['Şah yeniden g7’de. a7’ye aynı savunmayla, kaleni a6’ya getirerek karşılık ver.', 'Your king is back on g7. Meet a7 as before by bringing the rook to a6.'],
        ],
      },
      {
        moves: 'Rf4+ Ke5',
        label: ['Rakibe yarayan şah', 'A check that helps the attacker'],
        verdict: 'mistake',
        marks: { 0: '?', 1: '!' },
        notes: [
          ['Şah çektin ama a6 üzerindeki baskı kalktı. Beyaz şahın kalene saldırarak yaklaşacağı kareyi bul.', 'Your check releases the pressure on a6. Find a square where the white king can approach with an attack on your rook.'],
          ['Şah f4’e saldırıyor ve f6’ya dönüşü de engelliyor. Beyaz tempo kazanarak yandan savunmayı bozdu.', 'The king attacks f4 and denies the return to f6. White has broken the lateral defence with tempo.'],
        ],
      },
    ],
  },
  {
    id: 'rook_skewer_seventh',
    group: 'endgame',
    fen: 'R7/P4k2/r7/8/3K4/8/8/8 w - - 0 1',
    title: ['Yedinci yatayda şiş', 'Skewer on the seventh rank'],
    question: [
      'Siyah şah g7 yerine f7’de. Siyah kale a7’yi alırsa şah ile aynı yataya gelecek. Hangi köşeden bunu kullanırsın?',
      'Black’s king is on f7 instead of g7. If the black rook takes a7 it will share a rank with its king. Which corner lets you exploit this?',
    ],
    principle: [
      'Kale piyonun önündeyse yol açmadan önce piyonun alınacağı kareyi incele. Burada h7 şahın erişimi dışında. Oradan şah çekince arkadaki kale düşüyor.',
      'When your rook blocks its pawn, examine the square where the pawn could be taken. Here h7 lies beyond the king’s reach. A check from there wins the rook behind it.',
    ],
    lines: [
      {
        moves: 'Rh8 Rxa7 Rh7+ Kg6 Rxa7',
        label: ['Piyonu yem olarak bırak', 'Offer the pawn as bait'],
        verdict: 'main',
        marks: { 0: '!', 2: '!' },
        notes: [
          ['a8’i boşalt ve h7’ye bak. Siyah beklerse piyon vezir çıkar, kalen de a8’i korur.', 'Clear a8 and look toward h7. If Black waits, the pawn promotes with a8 protected by your rook.'],
          ['Kale ve şah şimdi aynı yatayda. Önce şahı hedef al.', 'Rook and king now share a rank. Target the king first.'],
          ['f7’deki şah iki hat uzakta. Kaleni alamaz ve yedinci yatayı boşaltmak zorunda.', 'The king on f7 is two files away. It cannot take your rook and must leave the seventh rank.'],
          ['Şah kalene saldırdı ama a7’ye giden yol açıldı.', 'The king attacks your rook but the path to a7 is clear.'],
          ['Kaleyi alarak saldırıdan çık. Artık tek kaleyle mat tekniğini uygulayabilirsin.', 'Capture the rook to escape the attack. You can now apply the lone-rook mate technique.'],
        ],
      },
      {
        moves: 'Rh8 Ra4+ Kc5 Ra5+ Kb6 Rxa7 Kxa7',
        label: ['Şahları yaklaşmak için kullan', 'Use the checks to get closer'],
        verdict: 'alternative',
        notes: [
          ['h8’den a8’i desteklerken piyona yol aç.', 'Clear the pawn’s path while guarding a8 from h8.'],
          ['Siyah hemen almak yerine şah çekiyor. Kendi şahınla a7 arasındaki mesafeyi ölç.', 'Black checks before capturing. Count the steps between your king and a7.'],
          ['Çapraz adımla piyona yaklaş. c5’ten b6’ya bir hamlen kaldı.', 'Approach on the diagonal. From c5 you need one more step to reach b6.'],
          ['Yeniden şah geldi. Beşinci yataydan çıkarken a7’ye destek verebilirsin.', 'Another check. You can guard a7 as you leave the fifth rank.'],
          ['b6’dan hem a7’yi koru hem a5’teki kaleye saldır.', 'From b6 protect a7 and attack the rook on a5.'],
          ['Siyah terfiyi durdurmak için kaleyi veriyor.', 'Black gives up the rook to prevent promotion.'],
          ['Bu kez şişe gerek kalmadı. Şahın piyona zamanında yetişti.', 'There is no need for a skewer this time. Your king reached the pawn in time.'],
        ],
      },
      {
        moves: 'Kc5 Kg7',
        label: ['Bir tempo gecikince', 'One tempo too late'],
        verdict: 'mistake',
        marks: { 0: '?', 1: '!' },
        notes: [
          ['Şahını yaklaştırmak doğal görünüyor. Fakat f7’deki şahın yer değiştirmesine izin verdin.', 'Bringing up your king looks natural. But you allowed the king on f7 to move.'],
          ['Artık h7’yi şah koruyor. Rh8 ve Rxa7 sonrasında Rh7+ oynarsan Kxh7 gelir. Şiş fırsatı geçti.', 'The king now guards h7. After Rh8 and Rxa7, Rh7+ would meet Kxh7. The skewer is gone.'],
        ],
      },
    ],
  },
  {
    id: 'bishop_knight_door',
    group: 'endgame',
    fen: '6k1/8/5K2/4B3/6N1/8/8/8 w - - 0 1',
    title: ['Fil ve atla mat · Önce f8’i kapat', 'Bishop and knight mate · Seal f8 first'],
    question: [
      'Filin h8 ile aynı renkte. Siyah şahı o köşeye yöneltmek için hangi çaprazı tutmalısın? Atın şah çekişini sona sakla.',
      'Your bishop matches the colour of h8. Which diagonal steers the king into that corner? Save the knight check for the finish.',
    ],
    principle: [
      'Fil f8’i keser, şah g7 ve h7’yi tutar. At g8’i devraldıktan sonra fil görevini bırakıp mat verebilir. Bir taşı oynatırken boşalttığı kareyi kimin tutacağını sor.',
      'The bishop covers f8 and the king guards g7 and h7. Once the knight takes over g8, the bishop can leave its post to mate. Before moving a piece, ask who will cover the square it gives up.',
    ],
    lines: [
      {
        moves: 'Bd6 Kh7 Kf7 Kh8 Kg6 Kg8 Nh6+ Kh8 Be5#',
        label: ['Şah h7’ye kaçarsa', 'If the king slips to h7'],
        verdict: 'main',
        marks: { 0: '!', 4: '!', 6: '!' },
        notes: [
          ['d6’dan e7 üzerinden f8’i kes. Filin h8’i boşaltması rakibi doğru köşeye davet ediyor.', 'Cut off f8 along d6–e7–f8. By releasing h8 the bishop invites the king into the right corner.'],
          ['Şah köşeye hemen girmedi. h6’yı atın tuttuğuna dikkat et.', 'The king avoids the corner for now. Notice that your knight guards h6.'],
          ['Şahın g6, g7 ve g8’i birden tutuyor. Atın h6’yı kesince tek çıkış h8.', 'Your king covers g6, g7 and g8. With h6 covered by the knight, only h8 remains.'],
          ['Şah doğru köşede ama henüz h7’ye dönebilir.', 'The king is in the right corner but can still return to h7.'],
          ['h7’yi kapatırken g8’i bilerek aç. Oraya çıkınca atın şah çekecek.', 'Cover h7 and deliberately release g8. The knight will check when the king steps there.'],
          ['Şah g8’de. Fil hâlâ f8’i tutuyor.', 'The king is on g8. Your bishop still guards f8.'],
          ['At g8’e saldırıyor. f8’i fil, yedinci yataydaki kaçışları şahın tutuyor.', 'The knight attacks g8. Your bishop covers f8 and your king covers the seventh-rank escapes.'],
          ['Şah geri döndü. Artık f8 iki kare uzakta, fil görevini bırakabilir.', 'The king returns. Now f8 is two squares away and the bishop is free to move.'],
          ['Fil e5–f6–g7–h8 çaprazından mat veriyor. At g8’i, şah g7 ile h7’yi kapatıyor.', 'The bishop mates on the e5–f6–g7–h8 diagonal. The knight guards g8 and your king seals g7 and h7.'],
        ],
      },
      {
        moves: 'Bd6 Kh8 Kg6 Kg8 Nh6+ Kh8 Be5#',
        label: ['Şah doğrudan köşeye girerse', 'If the king goes straight to the corner'],
        verdict: 'alternative',
        notes: [
          ['Önce f8’i keserek kaçış yönünü belirle.', 'Choose the escape direction by denying f8 first.'],
          ['Şah kendi isteğiyle h8’e gitti. f7 üzerinden dolaşmana gerek kalmadı.', 'The king goes to h8 voluntarily. There is no need for the detour through f7.'],
          ['Doğrudan g6’ya gel. h7 kapandı ve g8 açık kaldı.', 'Come straight to g6. You seal h7 and leave g8 open.'],
          ['Şah mecburen atın hedef karesine çıktı.', 'The king must step onto the knight’s target.'],
          ['h6’dan şah çekerek g8’i kalıcı olarak kapat.', 'Check from h6 and keep g8 guarded.'],
          ['h8’deki şahın çıkışlarını say. g8, g7 ve h7 artık kapalı.', 'Count the exits from h8. All three squares g8, g7 and h7 are covered.'],
          ['Fil e5’e dönünce çapraz boş. Üç taşın birlikte kurduğu ağ matı getiriyor.', 'The diagonal is clear as the bishop returns to e5. All three pieces cooperate in the mate.'],
        ],
      },
      {
        moves: 'Nh6+ Kf8',
        label: ['Erken şah çekmek neden uzatır?', 'Why does an early check take longer?'],
        verdict: 'alternative',
        notes: [
          ['Atın g8’e şah çekiyor ama f8 henüz açık.', 'The knight checks on g8 but f8 is still open.'],
          ['Şah köşeden uzaklaştı. Kazanç sürüyor ama f8’i önce kapatsaydın bu kaçış hiç olmayacaktı.', 'The king escapes the corner. You still win, but covering f8 first would have prevented this escape.'],
        ],
      },
    ],
  },
  {
    id: 'rook_last_sacrifice',
    group: 'endgame',
    fen: 'k7/2Q5/8/8/8/6P1/6rP/7K b - - 0 1',
    title: ['Son kaleyi vererek pat kur', 'Give up the last rook for stalemate'],
    question: [
      'a8’deki şahının hiç hamlesi yok. Beyaz şahı kaleni almaya mecbur edebilir misin? h2’deki beyaz piyonun görevini düşün.',
      'Your king on a8 has no moves. Can you force the white king to take your rook? Think about the role of White’s pawn on h2.',
    ],
    principle: [
      'Pat için kendi şahının tehdit altında olmaması ve hiçbir yasal hamlenin kalmaması gerekir. Son hareketli taşını verirken rakibin almayı reddedip reddedemeyeceğini kontrol et.',
      'Stalemate requires that your king is safe and you have no legal move. When giving up your last mobile piece, check whether the opponent can decline the offer.',
    ],
    lines: [
      {
        moves: 'Rg1+ Kxg1',
        label: ['Tek cevabı zorla', 'Force the only reply'],
        verdict: 'main',
        marks: { 0: '!' },
        notes: [
          ['Kale g2’yi kesiyor ve h2’de beyazın kendi piyonu var. Bitişik şah çekişine araya taş da girmez.', 'The rook covers g2 and White’s own pawn occupies h2. There is no room to block this adjacent check.'],
          ['Şah kaleyi almak zorunda kaldı. c7’deki vezir a7, b7 ve b8’i tutuyor, a8’e şah çekmiyor. Siyahın sırası ve oyun pat.', 'The king had to capture. The queen on c7 covers a7, b7 and b8 without checking a8. Black to move, stalemate.'],
        ],
      },
      {
        moves: 'Rxg3 Qc6+ Ka7 hxg3',
        label: ['Rakibin ara şahı', 'An intermediate check'],
        verdict: 'mistake',
        marks: { 0: '?', 1: '!' },
        notes: [
          ['Piyonu alıp kaleyi sundun. Beyaz hemen hxg3 oynarsa pat olur. Ama şah çekmediğin için başka bir hamle seçebilir.', 'You offer the rook by taking a pawn. An immediate hxg3 would stalemate you. But without check White may choose another move.'],
          ['Vezir önce şah çekerek a7’yi serbest bıraktı.', 'The queen checks first and releases a7.'],
          ['Şahın köşeden çıktı. Artık kaleyi kaybedersen b8 gibi kaçış karelerin var.', 'Your king leaves the corner. If you lose the rook now, you have escape squares such as b8.'],
          ['Beyaz kaleyi bir hamle gecikmeyle alıyor. Şahın oynayabildiği için pat yok ve beyaz vezir kazanır.', 'White captures one move later. Your king has legal moves, so there is no stalemate and the queen wins.'],
        ],
      },
    ],
  },
  {
    id: 'rook_wait_opposition',
    group: 'endgame',
    fen: '6k1/1R6/5K2/8/8/8/8/8 w - - 0 1',
    title: ['Kale matı · Sırayı rakibe ver', 'Rook mate · Pass the move'],
    question: [
      'Şahlar aynı hatta olsa son yataydan mat verebilirdin. Yedinci yatayı bırakmadan hamle sırasını nasıl değiştirirsin?',
      'If the kings faced each other on one file you could mate along the back rank. How can you pass the move without giving up the seventh rank?',
    ],
    principle: [
      'Kale şaha ayrılan alanı sınırlarken kendi şahın çıkışları tutar. Rakip şah tam karşıya gelmiyorsa kaleyi aynı yatayda bir kare kaydırarak bekleyebilirsin.',
      'The rook restricts the enemy king while your king covers the exits. If the enemy king is not directly opposite yours, you can wait by sliding the rook one square along its rank.',
    ],
    lines: [
      {
        moves: 'Ra7 Kh8 Kg6 Kg8 Ra8#',
        label: ['Köşeye giderse yaklaş', 'Follow into the corner'],
        verdict: 'main',
        marks: { 0: '!' },
        notes: [
          ['Kalen hâlâ yedinci yatayı tutuyor. Siyah şah f8 veya h8’e gitmek zorunda.', 'Your rook still controls the seventh rank. The king must go to f8 or h8.'],
          ['Şah köşeye saklandı. Şimdi a8’den şah çekersen h7 boş kalır.', 'The king hides in the corner. A check from a8 now would leave h7 free.'],
          ['g6’dan h7’yi de tut. Kalen yerinde kaldığı için şah yalnızca g8’e dönebilir.', 'Cover h7 from g6. With the rook standing still the king can only return to g8.'],
          ['Şahlar aynı hatta ve arada tek kare var. Kaçışları artık şahın kapatıyor.', 'The kings face each other with one square between them. Your king now guards the exits.'],
          ['Kale son yatayı süpürürken şahın f7, g7 ve h7’yi kapatıyor. Mat.', 'Your rook sweeps the back rank while your king covers f7, g7 and h7. Checkmate.'],
        ],
      },
      {
        moves: 'Ra7 Kf8 Ra8#',
        label: ['Karşına gelirse hemen bitir', 'Mate at once if the kings face each other'],
        verdict: 'alternative',
        notes: [
          ['Bekleme hamlesiyle sırayı rakibe ver.', 'Pass the move with a waiting rook move.'],
          ['Bu kez şah f8’e geldi. Kendi şahın zaten e7, f7 ve g7’yi tutuyor.', 'This time the king goes to f8. Your king already covers e7, f7 and g7.'],
          ['Bir kez daha beklemene gerek yok. Son yataydan gelen şah mat.', 'No need to wait again. A check along the back rank mates.'],
        ],
      },
      {
        moves: 'Rb8+ Kh7 Ra8 Kh6 Rh8#',
        label: ['Aynı fikri h hattına çevir', 'Turn the same idea onto the h-file'],
        verdict: 'alternative',
        notes: [
          ['Şah çekerek h7’ye izin veriyorsun. Şimdi tahtanın sağ kenarını kullan.', 'Your check allows h7. Now use the right edge of the board.'],
          ['Şahın g6 ve g7’yi, kale de g8’i tutuyor. h6 tek çıkış.', 'Your king guards g6 and g7 and the rook covers g8. Only h6 is open.'],
          ['Kaleyi sekizinci yatayda kaydır. Şahın g hattındaki nöbetini bozma.', 'Slide the rook along the eighth rank. Leave your king on guard over the g-file.'],
          ['Şahlar bu kez aynı yatayda karşı karşıya. g5, g6 ve g7 kapalı.', 'The kings now face each other on the same rank. The g5, g6 and g7 squares are covered.'],
          ['h hattı boyunca şah çek. Mat kalıbı aynı, yalnızca yönü değişti.', 'Give check down the h-file. It is the same mating pattern turned sideways.'],
        ],
      },
    ],
  },
];
