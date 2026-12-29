import type { StudyCard } from './studyCard.ts';

// Original teaching notes. Position references and verification in docs/tr/oyunsonu-kaynaklar.md.
export const endingLab: StudyCard[] = [
  {
    id: 'queen_shadow',
    group: 'endgame',
    fen: '8/7k/8/4Q3/8/8/8/K7 w - - 0 1',
    title: ['Vezirle kutuyu küçült', 'Shrink the box with your queen'],
    question: [
      'Şah çekmeden h7’deki şahı son yataya nasıl sürersin? İki kare yana, bir kare yukarı ölç.',
      'How can you push the king on h7 to the back rank without checking? Count two files and one rank.',
    ],
    principle: [
      'Vezir rakip şaha bir at sıçraması uzaklıktayken çıkışları kesebilir. Bu bir başlangıç yöntemi. Şah köşeye gelince veziri sabitle ve kendi şahını getir.',
      'A queen a knight’s jump away can cut off the king’s exits. This is a starting guide. Once the king reaches a corner, park the queen and bring up your king.',
    ],
    lines: [
      {
        moves: 'Qf6 Kg8 Qe7 Kh8 Kb2',
        label: ['Şah kenara gelince dur', 'Stop following at the edge'],
        verdict: 'main',
        notes: [
          [
            'f6’dan g6 ve h6’yı yatayda, g7 ve h8’i çaprazda tutarsın. h7’deki şaha yalnızca g8 kaldı.',
            'From f6 the queen covers g6 and h6 across the rank, g7 and h8 on the diagonal. Only g8 remains.',
          ],
          [
            'Şah g8’e gitti. Vezir ile şah arasındaki ikiye bir uzaklığı yeniden kurabilir misin?',
            'The king moves to g8. Can you restore the two-by-one spacing?',
          ],
          [
            'e7’den yedinci yatayı kapatıp f8’i denetlersin. Siyahın tek hamlesi h8.',
            'From e7 the queen seals the seventh rank and guards f8. Black has only h8.',
          ],
          [
            'Şah köşede. Yeni sorumuz şu. Hangi kareyi açık bırakırsan oyun devam eder?',
            'The king is in the corner. Which square must stay open for the game to continue?',
          ],
          [
            'g8’i serbest bırak. a1’deki şahın b2’ye gelerek vezire destek olmaya başlar.',
            'Leave g8 open. Your king takes its first step from a1 to b2 to help the queen.',
          ],
        ],
        marks: {
          '0': '!',
          '4': '!',
        },
      },
      {
        moves: 'Qf6 Kg8 Qe7 Kh8 Qf7',
        label: ['Bir adım fazla', 'One step too far'],
        verdict: 'mistake',
        notes: [
          ['f6, şahı g8’e yönlendirir.', 'The queen on f6 steers the king to g8.'],
          ['Şah zorunlu olarak son yataya çıktı.', 'The king is forced onto the last rank.'],
          ['e7, geriye dönüş yolunu kapatır.', 'On e7 the queen blocks the way back.'],
          [
            'Şah h8’e girince veziri tekrar oynatmadan önce çıkışları say.',
            'When the king reaches h8, count the exits before moving the queen again.',
          ],
          [
            'f7 veziri g8, g7 ve h7’yi tutar ama h8’e şah çekmez. Siyahın başka taşı da yok. Pat ve beraberlik.',
            'From f7 the queen covers g8, g7 and h7 without checking h8. Black has no other pieces. Stalemate draws the game.',
          ],
        ],
        marks: {
          '4': '??',
        },
      },
      {
        moves: 'Qh5+ Kg7',
        label: ['Şah çekince neden uzuyor?', 'Why does checking take longer?'],
        verdict: 'alternative',
        notes: [
          [
            'h hattından şah çektin fakat g7 açık kaldı. Kaçış karesi sayısını karşılaştır.',
            'Checking along the h-file leaves g7 free. Compare how many escape squares remain.',
          ],
          [
            'Şah merkeze yaklaştı. Kazanç sürüyor, fakat yeniden alan daraltman gerekiyor.',
            'The king gets closer to the centre. You still win, but have to restrict it again.',
          ],
        ],
      },
    ],
  },
  {
    id: 'queen_pause',
    group: 'endgame',
    fen: '7k/8/8/6Q1/5K2/8/8/8 w - - 0 1',
    title: ['Veziri beklet, şahı getir', 'Park the queen and bring up the king'],
    question: [
      'Rakip köşede ama g7’deki veziri koruyacak kadar yakın mısın? g7 üzerinde hangi taşın desteğine ihtiyacın var?',
      'The enemy king is cornered. Are you close enough to protect a queen on g7? Which piece must help?',
    ],
    principle: [
      'Rakip yalnız şahsa her hamleden önce iki şeyi say. Şah çekiyor musun? Çekmiyorsan ona en az bir yasal hamle kalıyor mu?',
      'Against a lone king, ask two questions before every move. Is it check? If not, will the king have at least one legal move?',
    ],
    lines: [
      {
        moves: 'Kf5 Kh7 Kf6 Kh8 Qg7#',
        label: ['Siper görevini şaha ver', 'Let the king guard the queen'],
        verdict: 'main',
        notes: [
          [
            'Veziri g5’te bırak. g hattı kapalı ama h7 açık. Kendi şahın yaklaşabilir.',
            'Leave the queen on g5. The g-file is sealed but h7 is free. Your king can approach.',
          ],
          [
            'Şahın h7’ye çıkması sorun değil. g hattını geçemiyor.',
            'Let the king step to h7. It cannot cross the g-file.',
          ],
          [
            'f6 şahın g7’yi koruyor. Şimdi veziri o karede kimse alamaz.',
            'The king on f6 guards g7. The queen will be safe there now.',
          ],
          [
            'h8’e geri dönmek zorunda. Mat hamlesinin hem şah çekmesi hem g8 ve h7’yi tutması gerek.',
            'Back to h8. The mating move must check while covering g8 and h7.',
          ],
          [
            'Vezir hem h8’e şah çeker hem kaçışları tutar. Şahın veziri koruduğu için mat.',
            'The queen checks on h8 and covers the exits. Your king protects her, so this is mate.',
          ],
        ],
        marks: {
          '0': '!',
          '4': '!',
        },
      },
      {
        moves: 'Qg6',
        label: ['Köşeyi erken kapatmak', 'Closing the corner too early'],
        verdict: 'mistake',
        notes: [
          [
            'g6’da vezir h7’yi de kapatır. h8’e saldırmadığından oyun pat olur. g5’te kalsaydı h7 açık kalacaktı.',
            'On g6 the queen also cuts off h7. She does not attack h8, so it is stalemate. On g5 she would leave h7 open.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
      {
        moves: 'Qg7+ Kxg7',
        label: ['Korumasız vezir', 'An unguarded queen'],
        verdict: 'mistake',
        notes: [
          [
            'Şah çektin fakat f4’teki şahın g7’ye yetişemiyor. Siyah veziri alabilir mi?',
            'This is check, but your king on f4 cannot reach g7. Can Black take the queen?',
          ],
          [
            'Evet. Tahtada yalnız iki şah kaldı. Mat edecek taş yok.',
            'Yes. Only the two kings remain, so neither side can mate.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    id: 'rule_chase',
    group: 'endgame',
    fen: '8/8/8/7k/5p2/8/1K6/8 w - - 0 1',
    title: ['Kare kuralı · Savunan şah', 'The square rule · Defending king'],
    question: [
      'f4 piyonu f1’e üç sürüşte varır. f4–f1–c1–c4 karesine bu hamlede girebilir misin?',
      'The f4 pawn is three pushes from f1. Can you enter the square with corners f4, f1, c1 and c4 on this move?',
    ],
    principle: [
      'Yol açıksa ve başka taşlar karışmıyorsa kareye yetişen şah geçeri durdurur. Terfiye izin vermek de olur, yeter ki yeni taşı hemen alabil.',
      'On a clear board without interference, a king that reaches the square can stop the passer. Even promotion is harmless if you can take the new piece immediately.',
    ],
    lines: [
      {
        moves: 'Kc3 f3 Kd2 f2 Ke2 f1=Q+ Kxf1',
        label: ['Her adımda bir hat kapat', 'Gain a file on each step'],
        verdict: 'main',
        notes: [
          [
            'b2’den c3’e çapraz git. Artık terfi karesi f1’e üç şah hamlesi uzaktasın.',
            'Move diagonally from b2 to c3. You are now three king moves from f1.',
          ],
          [
            'Piyon f3’te. Kare küçüldü ve sol sınırı d hattına geldi.',
            'The pawn reaches f3. The square shrinks, with its left edge now on the d-file.',
          ],
          [
            'd2 ile küçülen karenin içine yeniden gir. f1’e iki adım kaldı.',
            'Step into the new square with d2. Two steps to f1.',
          ],
          [
            'Piyon artık bir sürüş uzakta. e1’e gidersen piyonun saldırdığı kareye basarsın.',
            'One push remains. The pawn attacks e1, so the king cannot go there.',
          ],
          [
            'e2’den hem piyonu hem f1’i denetliyorsun. Şah çekerek terfi etmesi kurtarır mı?',
            'From e2 the king covers both the pawn and f1. Will promotion with check save it?',
          ],
          [
            'Yeni vezir şah çekiyor ama h5 şahı f1’i koruyamıyor.',
            'The queen gives check, but the king on h5 cannot guard f1.',
          ],
          [
            'Şah çekişine veziri alarak yanıt ver. İki şah kaldığı için beraberlik.',
            'Answer the check by taking the queen. Only kings remain, so it is a draw.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Kb3 f3 Kc3 f2 Kd2 f1=Q',
        label: ['Bir hat geride kalmak', 'One file short'],
        verdict: 'mistake',
        notes: [
          [
            'b3’te hâlâ c hattının dışındasın. Bir adımı yana yaklaşmadan harcadın.',
            'On b3 you remain outside the c-file. You spent a step without moving closer sideways.',
          ],
          ['Artık yetişmen gereken sınır d hattı.', 'Now you need to reach the d-file.'],
          [
            'c3 az önce yeterliydi. Şimdi bir hat eksik.',
            'A move ago c3 was enough. Now it falls one file short.',
          ],
          [
            'Piyonun bir sürüşü kaldı. Şahın f1’e üç hamle uzakta.',
            'The pawn has one push left. The king is three moves from f1.',
          ],
          [
            'd2’ye gelsen de terfiden sonra veziri hemen alamazsın.',
            'Even from d2 you cannot capture the new queen immediately.',
          ],
          [
            'Vezir güvende. Tek bir tempo beraberliği kayba çevirdi.',
            'The queen is safe. One wasted move has turned a draw into a loss.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    id: 'rule_square',
    group: 'endgame',
    fen: '8/8/8/8/8/7k/1P6/7K w - - 0 1',
    title: ['Kare kuralı · İlk sürüşün değeri', 'The square rule · The first push'],
    question: [
      'b2 piyonu b8’e altı kare uzakta. Peki gerçekten altı hamle mi gerekiyor? Siyah şah h3’ten koşacak.',
      'The b2 pawn is six squares from b8. Does it really need six moves? The black king starts on h3.',
    ],
    principle: [
      'Başlangıç karesinden iki adım mümkünse kareyi hesaplarken piyonu üçüncü yataydaymış gibi düşün. Şahın çapraz gidebildiğini unutma.',
      'When a double push is legal, count as if the pawn already stood on its third rank. Remember that a king can travel diagonally.',
    ],
    lines: [
      {
        moves: 'b4 Kg4 b5 Kf5 b6 Ke6 b7 Kd7 b8=Q',
        label: ['İki kareyle başla', 'Use the double push'],
        verdict: 'main',
        notes: [
          [
            'Önündeki b3 ve b4 boş. İki kare git ve terfiye dört sürüş bırak.',
            'Both b3 and b4 are clear. The double push leaves four more moves to promote.',
          ],
          [
            'g4’ten b8’e en az beş şah adımı gerekiyor. Piyon bir tempo önde.',
            'The king needs at least five moves from g4 to b8. The pawn is a tempo ahead.',
          ],
          [
            'Üç sürüş kaldı. Kare b5–b8–e8–e5 ile sınırlı.',
            'Three pushes left. The new square has corners b5, b8, e8 and e5.',
          ],
          [
            'f5 şahı solunda kalan e hattına henüz ulaşamadı.',
            'The king on f5 is still one file short of the e-file.',
          ],
          ['Şimdi b7 ve b8 olmak üzere iki sürüş say.', 'Count the two remaining pushes, b7 and b8.'],
          [
            'e6 ile b8 arası üç şah adımı. Fark değişmedi.',
            'It takes three moves from e6 to b8. The gap is unchanged.',
          ],
          [
            'Siyahın veziri alabilmesi için şimdi c7 veya c8’e erişmesi gerekir.',
            'Black would have to reach c7 or c8 now to capture the new queen.',
          ],
          ['d7 şahı b8’e tek hamlede ulaşamaz.', 'The king on d7 cannot reach b8 in one move.'],
          [
            'Terfi ettin ve vezir güvende. Çift sürüşün kazandırdığı tek tempo belirleyici oldu.',
            'You promote safely. The tempo saved by the first push decided the race.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'b3 Kg4 b4 Kf5 b5 Ke6 b6 Kd7 b7 Kc7 b8=Q+ Kxb8',
        label: ['Bir kareyle başlarsan', 'If you push only once'],
        verdict: 'mistake',
        notes: [
          ['Şimdi aynı mesafeyi altı hamlede gideceksin.', 'Now the journey will take six moves.'],
          [
            'g4’teki şah beş adımda b8’e gidebilir. Piyonun da beş hamleye ihtiyacı var.',
            'From g4 the king needs five steps to b8, exactly as many as the pawn.',
          ],
          [
            'Az önce tek hamlede vardığın b4’e şimdi iki hamlede geldin.',
            'Reaching b4 has taken two turns instead of one.',
          ],
          [
            'Şah f5’e kadar geldi. b8’e dört adım kaldı.',
            'The king is already on f5, four steps from b8.',
          ],
          ['Üç sürüşün var.', 'Three pushes remain.'],
          [
            'Şah karenin e hattındaki sınırında. Sınır da karenin içindedir.',
            'The king stands on the e-file boundary. The edge counts as inside.',
          ],
          ['İki sürüş kaldı.', 'Two pushes left.'],
          ['d7 şahı b8’e tam iki adım uzakta.', 'The king on d7 is exactly two moves from b8.'],
          [
            'Bir hamle sonra vezir çıkaracaksın. Yeni veziri kim koruyor?',
            'One push from promotion. Who will guard the queen?',
          ],
          ['c7 şahı terfi karesini denetliyor.', 'The king on c7 covers the promotion square.'],
          [
            'Şah çekerek terfi etmek yeterli mi? Vezir korumasız.',
            'Does promotion with check save you? The queen is undefended.',
          ],
          ['Siyah veziri alır ve oyun berabere biter.', 'Black takes the queen and the game is drawn.'],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    id: 'breakthrough_center',
    group: 'endgame',
    fen: '8/ppp4k/8/PPP5/8/8/8/7K w - - 0 1',
    title: ['Üçe üç · İki piyon ver, yol aç', 'Three against three · Give two to free one'],
    question: [
      'Şahlar uzakta. a7 ve c7 piyonlarının ikisini de önlerindeki hattan ayrılmaya zorlayabilecek tek ilk sürüş hangisi?',
      'Both kings are far away. Which push gives either outside pawn a chance to leave its file?',
    ],
    principle: [
      'Önce ortadaki piyonu sür. Rakibin aldığı taraftaki hattı açık tutmak için öbür kanattaki piyonu ver. Bu fikirde şahların uzaklığı ve kimin önce terfi ettiği belirleyici.',
      'Push the middle pawn first. Sacrifice on the opposite wing to keep the capturing pawn’s original file clear. Check the kings’ distance and the promotion race before using this idea.',
    ],
    lines: [
      {
        moves: 'b6 axb6 c6 bxc6 a6',
        label: ['a piyonu alırsa', 'If the a-pawn takes'],
        verdict: 'main',
        notes: [
          [
            'b6, a7 ve c7’ye birlikte saldırır. Feda hangi hattın açılacağını rakibin seçmesini sağlar.',
            'The b6 push attacks a7 and c7. Let Black choose which file to open.',
          ],
          [
            'a7 boşaldı. Fakat hemen a6 oynarsan b7 piyonu onu alır. Önce bu savunucuyu uzaklaştır.',
            'The a7 square is clear. But immediate a6 allows the b7 pawn to take it. Distract that defender first.',
          ],
          [
            'c6 ile b7 piyonuna saldır. b7’de kalırsa onu alıp terfiye yaklaşacaksın.',
            'Attack b7 with c6. If the pawn stays there, you can take it and approach promotion.',
          ],
          [
            'b7 savunucusu c6’ya çekildi. a hattının önünü bir kez daha kontrol et.',
            'The defender has been drawn to c6. Look down the a-file again.',
          ],
          [
            'Siyahın b6 piyonu geriye alamaz. a7 ve a8 boş, h7 şahı yetişemez.',
            'The black pawn on b6 cannot capture backwards. Both a7 and a8 are clear and the king on h7 is too far away.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        moves: 'b6 cxb6 a6 bxa6 c6',
        label: ['c piyonu alırsa', 'If the c-pawn takes'],
        verdict: 'alternative',
        notes: [
          [
            'Aynı b6 sürüşü. Bu kez siyahın öbür piyonla alacağını düşün.',
            'Start with b6 again. This time expect the other pawn to capture.',
          ],
          [
            'c7 boşaldı. Kazanmasını istediğin piyon artık c5’te.',
            'Now c7 is empty. The pawn you want to promote is on c5.',
          ],
          [
            'a6, b7 piyonunu öbür yöne çeker. c piyonunu şimdilik yerinde tut.',
            'Use a6 to draw the b7 pawn away. Leave the c-pawn in place.',
          ],
          ['b7’den c6’ya saldıracak piyon kalmadı.', 'There is no pawn left on b7 to attack c6.'],
          [
            'Geçer piyon iki sürüşte vezir olur. h7 şahı c8’den beş hat uzakta.',
            'Two more pushes will promote the passer. The king on h7 is five files from c8.',
          ],
        ],
        marks: {
          '2': '!',
        },
      },
      {
        moves: 'b6 axb6 a6 bxa6 c6',
        label: ['Savunucuyu unutmak', 'Forgetting the defender'],
        verdict: 'mistake',
        notes: [
          ['Ortadaki sürüş doğru.', 'The middle push is right.'],
          [
            'a hattı açıldı ama b7 piyonu hâlâ a6’yı tutuyor.',
            'The a-file opens, but b7 still covers a6.',
          ],
          [
            'Rakibin b7 piyonunu uzaklaştırmadan ileri çıktın.',
            'You push before drawing away the b7 pawn.',
          ],
          [
            'Siyah a piyonunu alıyor. Beyazın tek piyonu c5’te.',
            'Black captures the a-pawn. Only the c5 pawn remains for White.',
          ],
          [
            'c7 piyonu geçişi kapatıyor. Siyahın artık üç piyonu var.',
            'The pawn on c7 blocks the route. Black still has three pawns.',
          ],
        ],
        marks: {
          '2': '??',
        },
      },
    ],
  },
  {
    id: 'breakthrough_defense',
    group: 'endgame',
    fen: '8/ppp4k/8/PPP5/8/8/8/7K b - - 0 1',
    title: ['Aynı konum · Şimdi savun', 'Same position · Now defend'],
    question: [
      'Taşların yerini değiştirmedik. Bu kez siyah başlıyor. Beyazın az önceki iki fedasını nasıl engellersin?',
      'The pieces have not moved. This time Black starts. How can you prevent White’s two sacrifices?',
    ],
    principle: [
      'Önce b6 karesini doldur. Beyaz bir kanattan alırsa aynı kanattan geri al. Öbür taraftaki piyonun geçiş yolunu kapalı tut.',
      'Occupy b6 first. If White captures from a wing, take back from that same wing. Preserve the blockade on the opposite side.',
    ],
    lines: [
      {
        moves: 'b6 axb6 axb6 cxb6 cxb6',
        label: ['Aynı kanattan geri al', 'Recapture on the same wing'],
        verdict: 'main',
        notes: [
          [
            'Beyaz b5’ten b6’ya artık süremez. Rakibin iki kanattan da almasına hazırlıklı ol.',
            'White can no longer push b5 to b6. Be ready for captures from either side.',
          ],
          [
            'a5 piyonu b6’ya geldi. Hangi beyaz kanat piyonu hâlâ yerinde?',
            'The a5 pawn lands on b6. Which white flank pawn is still on its original file?',
          ],
          [
            'a7 ile geri al. c7’deki piyon c5’i karşılamaya devam etsin.',
            'Take back from a7. Keep the c7 pawn facing the c5 pawn.',
          ],
          [
            'Beyaz son kanat piyonuyla alıyor. c hattından kaçabilecek piyonu kalmadı.',
            'White captures with the last flank pawn. No white pawn can run down the c-file now.',
          ],
          [
            'b5 ve b6 piyonları kilitlendi. İlk yarış bitti. Şimdi şahların merkeze hangi yoldan ulaşacağını hesapla.',
            'The b5 and b6 pawns are locked. That race is over. Now work out the kings’ routes to the centre.',
          ],
        ],
        marks: {
          '0': '!',
          '2': '!',
        },
      },
      {
        moves: 'b6 axb6 cxb6 c6',
        label: ['Yanlış kanattan almak', 'Recapturing from the wrong side'],
        verdict: 'mistake',
        notes: [
          ['b6 sürüşü önceki kırışı durdurdu.', 'The push to b6 stops the original breakthrough.'],
          [
            'a5 piyonu hattını terk etti. c5 ise yerinde.',
            'The a-pawn leaves its file. The c5 pawn stays put.',
          ],
          [
            'c7’den alırsan c5 piyonunun yolundaki son engeli kaldırırsın.',
            'Capturing from c7 removes the last obstacle in front of the c5 pawn.',
          ],
          [
            'c6’dan sonra terfiye iki sürüş kaldı. h7’deki şah çok uzakta.',
            'After c6, two pushes remain to promotion. The king on h7 is too far away.',
          ],
        ],
        marks: {
          '2': '??',
        },
      },
    ],
  },
  {
    id: 'reti_dual',
    group: 'endgame',
    fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1',
    title: ['Réti 1921 · Bir adım, iki görev', 'Réti 1921 · One step, two jobs'],
    question: [
      'h piyonu senden hızlı. Siyah şahı c6 piyonuyla oyalarken kendi şahını h1’e yaklaştırabilir misin?',
      'The h-pawn is faster than your king. Can you approach h1 while making the black king deal with c6?',
    ],
    principle: [
      'Şahın çaprazda iki hedefe birden yaklaşabilir. Rakip durursa geçeri yakala. Koşmaya devam ederse kendi piyonuna destek ol.',
      'A diagonal king move can approach two goals at once. Catch their passer if they pause. Help yours if they keep racing.',
    ],
    lines: [
      {
        moves: 'Kg7 h4 Kf6 Kb6 Ke5 Kxc6 Kf4 h3 Kg3 h2 Kxh2',
        label: ['Siyah c6’yı alırsa', 'If Black takes c6'],
        verdict: 'main',
        notes: [
          [
            'g7, h1’e de c6’ya da bir adım daha yakın. h7 ise sadece bir işi görür.',
            'The step to g7 brings you closer to both h1 and c6. Moving to h7 would serve only one goal.',
          ],
          [
            'Siyah koşuyor. h hattına dönmeden önce kendi piyonunun gücüne bak.',
            'Black races ahead. Notice the strength of your pawn before turning back.',
          ],
          [
            'f6’dan e5’e geçersen d6’ya yaklaşacaksın. Oradan c7’yi koruyabilirsin.',
            'From f6 you can reach e5, then d6, where your king would protect c7.',
          ],
          ['Siyah c6’yı almaya ilk temposunu harcadı.', 'Black spends a first tempo going after c6.'],
          [
            'e5’ten hem d6 hem f4 bir adım. Siyahın kararına göre yön değiştireceksin.',
            'From e5 both d6 and f4 are one step away. Wait for Black to choose.',
          ],
          [
            'Piyonu aldılar ama ikinci tempoyu da harcadılar. h piyonu hâlâ h4’te.',
            'The pawn is gone, but Black has spent a second tempo. The h-pawn is still on h4.',
          ],
          [
            'Şimdi kareye girdin. h1’e en fazla üç adım var.',
            'You have caught the square. At most three steps remain to h1.',
          ],
          ['İki sürüş kaldı.', 'Two pushes remain.'],
          ['g3’ten h2’yi tut.', 'From g3 guard h2.'],
          ['Siyah piyon korumasız ilerliyor.', 'The black pawn advances without support.'],
          [
            'İki şah kaldı. Kendi piyonunu kaybetmek sana gereken zamanı kazandırdı.',
            'Only the kings remain. Giving up your pawn bought the time you needed.',
          ],
        ],
        marks: {
          '0': '!',
          '4': '!',
        },
      },
      {
        moves: 'Kg7 h4 Kf6 Kb6 Ke5 h3 Kd6 h2 c7 h1=Q c8=Q',
        label: ['Siyah koşmayı sürdürürse', 'If Black continues racing'],
        verdict: 'alternative',
        notes: [
          ['İlk hedef g7. Şahı iki piyona da yaklaştır.', 'Head for g7 to approach both pawns.'],
          ['Siyah h4’e indi.', 'Black reaches h4.'],
          ['f6’dan her iki yol da açık.', 'Both routes remain open from f6.'],
          ['c6 piyonu artık tehdit altında.', 'The c6 pawn is under attack.'],
          [
            'e5 karar noktası. Rakibin c6’yı alıp almadığına bak.',
            'The decision point is e5. Watch whether Black takes on c6.',
          ],
          [
            'Siyah almadan ilerledi. Beyazın yön değiştirme zamanı.',
            'Black pushes instead of taking. Time for White to change direction.',
          ],
          ['d6’dan hem c6 hem c7 korunuyor.', 'The king on d6 protects both c6 and c7.'],
          ['Siyah terfiye bir adım uzakta.', 'Black is one push away from promotion.'],
          [
            'c7 şahın korumasında. b6’daki şah onu alamaz.',
            'Your king guards c7. The king on b6 cannot take the pawn.',
          ],
          [
            'Siyah önce terfi etti. Şah çekmediğini kontrol et.',
            'Black promotes first. Notice that the promotion does not give check.',
          ],
          [
            'Beyaz da vezir çıkarır. Bu etütte iki taraf da doğru oynarsa beraberlik.',
            'White also queens. This study draws with correct play on both sides.',
          ],
        ],
        marks: {
          '6': '!',
        },
      },
      {
        moves: 'Kh7 h4 Kh6 h3 Kh5 h2 Kh4 h1=Q+',
        label: ['Doğrudan kovalamak', 'Chasing in a straight line'],
        verdict: 'mistake',
        notes: [
          [
            'h7 ile piyonuna destek verme şansını bıraktın.',
            'On h7 you give up the chance to support your pawn.',
          ],
          ['Siyahın durmasına gerek kalmadı.', 'Black has no reason to pause.'],
          ['h6’dan h1’e hâlâ beş adım var.', 'Five steps remain from h6 to h1.'],
          ['Siyahın sadece iki sürüşü kaldı.', 'Black needs only two more pushes.'],
          ['Şah geriden geliyor.', 'The king is trailing.'],
          ['Siyah terfiye hazır.', 'Black is ready to promote.'],
          ['Şah hâlâ h1’den üç kare uzakta.', 'The king remains three squares from h1.'],
          [
            'Siyah şah çekerek vezir çıkarır. a6’daki şah da c piyonunu durdurmaya hazır.',
            'Black promotes with check. The king on a6 is ready to stop the c-pawn.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    id: 'triangle',
    group: 'endgame',
    fen: '8/1p1k4/1P6/2PK4/8/8/8/8 w - - 0 1',
    title: ['Üçgen · Hamle sırasını değiştir', 'Triangulation · Give the move away'],
    question: [
      'd5 ve d7 şahları karşı karşıya. Üç şah hamlesinde aynı konuma dönüp sırayı siyaha bırakabilir misin?',
      'The kings face each other on d5 and d7. Can you return to this position in three king moves and leave Black to move?',
    ],
    principle: [
      'Üçgen çizmenin değeri rakibin aynı manevrayı yapamamasından gelir. c piyonunun tehdidi siyah şahın bekleme karelerini sınırlar.',
      'Triangulation works because the opponent cannot copy the manoeuvre. The c-pawn threat limits the black king’s waiting squares.',
    ],
    lines: [
      {
        moves: 'Ke5 Kc6 Kd4 Kd7 Kd5 Kc8 Ke6',
        label: ['d5–e5–d4–d5 üçgeni', 'Trace d5–e5–d4–d5'],
        verdict: 'main',
        notes: [
          [
            'e5 ilk köşe. c6 sürüşünden vazgeçmiyorsun, yalnızca zamanlamayı değiştiriyorsun.',
            'Start the detour on e5. You are changing the timing of c6, not giving it up.',
          ],
          ['Şah c5’e yaklaştı. Piyonunu korumalısın.', 'The king closes in on c5. Guard the pawn.'],
          [
            'd4’ten c5’i korurken d5’e dönüşü hazırla.',
            'Guard c5 from d4 while preparing the return to d5.',
          ],
          [
            'Siyah başlangıç karesine iki adımda geri döndü.',
            'Black has returned to the starting square in two steps.',
          ],
          [
            'Aynı taş dizilişi, farklı hamle sırası. Şimdi siyah yer vermek zorunda.',
            'Same placement, opposite turn. Now Black must yield ground.',
          ],
          ['Şah c8’e çekilince e6’ya giden yol açıldı.', 'The retreat to c8 opens a route to e6.'],
          [
            'e6’dan d7’yi tutuyorsun. Şahını içeri sokup ileride c6’yı destekleyebilirsin.',
            'From e6 you control d7. Get the king inside to support a later c6.',
          ],
        ],
        marks: {
          '0': '!',
          '4': '!',
        },
      },
      {
        moves: 'c6+ Kc8',
        label: ['Şah çekmekte acele etmek', 'Checking too soon'],
        verdict: 'mistake',
        notes: [
          [
            'c6 ile şah çekmek cazip. Siyah almak zorunda mı?',
            'A check on c6 looks tempting. Must Black take?',
          ],
          [
            'Hayır. c8’deki şah b7’yi korur. Piyonların bekleme hamlesi kalmadı ve doğru savunmayla oyun berabere.',
            'No. From c8 the king guards b7. Your pawns have no waiting move left and correct defence draws.',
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
    id: 'rook_corner',
    group: 'endgame',
    fen: '8/1k6/8/P1K5/8/8/8/4B3 b - - 0 1',
    title: ['Yanlış fil · Köşenin rengi', 'Wrong bishop · The corner colour'],
    question: [
      'Siyah şahın a8’e girebiliyor. e1’deki fil terfi karesine hiç ulaşabilir mi?',
      'The black king can reach a8. Can the bishop on e1 ever attack that promotion square?',
    ],
    principle: [
      'Kenar piyonu ve fil karşısında terfi köşesine bak. Fil o rengin karelerine basamıyorsa ve savunan şah köşeye ulaşırsa fazladan fil kazanca yetmez.',
      'Against bishop and rook pawn, check the promotion corner. If the bishop cannot cover its colour and the defending king reaches it, the extra bishop is not enough to win.',
    ],
    lines: [
      {
        moves: 'Ka8 Kb6 Kb8 a6 Ka8 a7',
        label: ['Köşeye sığın', 'Head for the corner'],
        verdict: 'main',
        notes: [
          [
            'a8 açık renkli, e1 koyu renkli. Fil şahı buradan sökemez.',
            'The a8 square is light, e1 is dark. The bishop cannot chase you out.',
          ],
          [
            'Beyaz şah a7 ve b7’yi kapatıyor. b8 hâlâ açık.',
            'The white king covers a7 and b7. The b8 square remains free.',
          ],
          ['Terfi karesinden bir adım uzakta kal.', 'Stay one step from the promotion corner.'],
          ['a6 piyonunun hedefi b7. a8 hâlâ güvende.', 'The pawn on a6 attacks b7. The corner is safe.'],
          [
            'Tekrar köşeye gir. Bundan sonra beyazın acele sürüşünü hesapla.',
            'Return to the corner. Calculate what happens if White pushes now.',
          ],
          [
            'a7 piyonu b8’i tutuyor. Şah çekilmedi ve siyahın hamlesi yok. Pat.',
            'The a7 pawn guards b8. Black has no move and is not in check. Stalemate.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Kb8 Kb6 Ka8 a6 Kb8 a7+ Ka8',
        label: ['Diğer bekleme karesi', 'The other waiting square'],
        verdict: 'alternative',
        notes: [
          ['b8 de yeterli. a8’e giriş yolunu koru.', 'The b8 square works too. Keep a route to a8.'],
          ['Beyaz şah b7’yi tutuyor.', 'White covers b7.'],
          ['Köşeye gir.', 'Step into the corner.'],
          ['Piyon bir kare ilerliyor.', 'The pawn steps forward.'],
          ['Bu kez şah çekilmesine izin ver.', 'This time allow a check.'],
          ['Piyon b8’e şah çekiyor. a8’e saldırmıyor.', 'The pawn checks on b8. It does not attack a8.'],
          [
            'a8’e dön. Beyaz fil bu renge geçemez. Beyaz şah uzakta kalırsa piyonu alabilirsin.',
            'Return to a8. The bishop cannot change colour. If the white king walks away, you can take the pawn.',
          ],
        ],
      },
    ],
  },
  {
    id: 'queen_pin',
    group: 'endgame',
    fen: '8/1K6/8/8/6Q1/8/3kp3/8 w - - 0 1',
    title: ['Vezire karşı geçer · Önünü kapat', 'Queen versus passer · Block its path'],
    question: [
      'e2 piyonu hemen vezir olmak istiyor. Şahın b7’de. Siyah şahı kendi piyonunun önüne nasıl getirirsin?',
      'The pawn on e2 threatens to queen. Your king is on b7. How can you manoeuvre the black king in front of its own pawn?',
    ],
    principle: [
      'Şah çekişlerini bir amaçla kullan. Savunan şah terfi karesini işgal ettiğinde piyon süremez. Kazandığın tempoyla kendi şahını yaklaştır.',
      'Give checks with a purpose. When the defending king occupies the promotion square, the pawn cannot advance. Spend that tempo bringing your own king closer.',
    ],
    lines: [
      {
        moves: 'Qd4+ Kc2 Qe3 Kd1 Qd3+ Ke1 Kc6',
        label: ['Şahı e1’e zorla', 'Drive the king to e1'],
        verdict: 'main',
        notes: [
          [
            'd hattından şah çek. Siyah piyonunu sürmek yerine şahını kurtarmalı.',
            'Check along the d-file. Black must deal with the check rather than promote.',
          ],
          [
            'Şah c2’ye kaçınca e2 piyonuyla arasına bir kare girdi.',
            'The king moves to c2, one empty square away from its pawn.',
          ],
          [
            'e3 ile piyona saldır. Piyon ilerlerse vezirin e1’den geri alabilir.',
            'Attack the pawn from e3. If it advances, the queen can recapture on e1.',
          ],
          [
            'Şah e2’yi korumaya döndü. Şimdi hangi şah çekişi onu piyonun önüne sürer?',
            'The king returns to guard e2. Which check drives it in front of the pawn?',
          ],
          [
            'd3 hem d hattından şah çeker hem e2’ye saldırır. Şah c1’e kaçarsa piyonu alırsın.',
            'The queen on d3 checks along the file and attacks e2. If the king goes to c1, take the pawn.',
          ],
          [
            'Piyonu savunmak için e1’i kapattı. Artık bir serbest hamlen var.',
            'To keep the pawn defended, the king occupies e1. You have a free move.',
          ],
          [
            'Şahını yaklaştır. e1 tekrar boşalınca aynı yöntemi kullan ve şahını adım adım getir.',
            'Approach with the king. Repeat the process when e1 becomes free and bring the king closer each time.',
          ],
        ],
        marks: {
          '4': '!',
          '6': '!',
        },
      },
      {
        moves: 'Kc6 e1=Q',
        label: ['Şahı bir hamle erken getirmek', 'Approaching one move too soon'],
        verdict: 'mistake',
        notes: [
          [
            'Şahın yaklaştı ama e1 denetlenmiyor. Önce rakibin tehdidini çözmeliydin.',
            'Your king comes closer, but e1 is unguarded. The promotion threat needed attention first.',
          ],
          [
            'Siyah vezir çıkardı. Az önceki vezire karşı piyon kazancı artık yok.',
            'Black promotes. The previous queen-against-pawn win is gone.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    id: 'queen_fortress',
    group: 'endgame',
    fen: '8/1K6/8/8/8/1Q6/p7/1k6 b - - 0 1',
    title: ['Kenar piyonu · Vezire pat tuzağı', 'Rook pawn · A stalemate trick against the queen'],
    question: [
      'Şah çekildi. Siyah vezir çıkarmaktan bir an vazgeçip hangi kareye sığınmalı?',
      'You are in check. Where should Black hide, even if it means blocking promotion for a moment?',
    ],
    principle: [
      'Şah kendi kenar piyonunun önüne geçince yalnızca iki komşu kaçış karesi kalabilir. Vezir ikisini de tutuyorsa saldıran taraf şahını bedava yaklaştıramaz.',
      'A king in front of its rook pawn may have just two neighbouring escape squares. If the queen covers both, the attacker cannot use a free move to bring up the king.',
    ],
    lines: [
      {
        moves: 'Ka1 Kc6',
        label: ['a1 piyonun önünde güvende', 'Safe in front of the pawn'],
        verdict: 'main',
        notes: [
          [
            'a1’e git. a2’yi kendi piyonun kapatıyor. Vezir b1 ve b2’yi tuttuğundan siyahın yasal hamlesi kalmadı.',
            'Go to a1. Your pawn fills a2. The queen covers b1 and b2, leaving Black no legal move.',
          ],
          [
            'Beyazın şahı yaklaşmaya çalıştı. Şah çekilmediği için artık sıra sana geldiğinde pat. Beyaz devam etmek istese veziri oynatmak zorundaydı.',
            'White tries to approach. With no check, Black is stalemated on its turn. White had to move the queen to keep the game going.',
          ],
        ],
        marks: {
          '0': '!',
          '1': '?',
        },
      },
      {
        moves: 'Kc1 Qxa2',
        label: ['a2’yi terk etmek', 'Abandoning a2'],
        verdict: 'mistake',
        notes: [
          [
            'c1 şahı a2’yi korumuyor. Burada iki kare uzaklaşmak pahalıya mal olur.',
            'The king on c1 no longer guards a2. Moving two files away from the pawn costs it.',
          ],
          [
            'Vezir piyonu alır ve c1 şahının kaçabileceği d1 karesi vardır. Pat yok, beyaz kazanır.',
            'The queen takes the pawn. The king on c1 still has d1. There is no stalemate and White wins.',
          ],
        ],
        marks: {
          '0': '??',
        },
      },
    ],
  },
  {
    id: 'rook_wait',
    group: 'endgame',
    fen: '7k/1R6/5K2/8/8/8/8/8 w - - 0 1',
    title: ['Kaleyle mat · Önce şahın görevi', 'Rook mate · The king’s job comes first'],
    question: [
      'b7 kalesi yedinci yatayı kapatmış. Hemen şah çekersen h7’ye kim bakacak?',
      'Your rook on b7 guards the seventh rank. If you check immediately, who will cover h7?',
    ],
    principle: [
      'Kale yer değiştirdiğinde bıraktığı görevi şahın üstlenmeli. Rakip şahın karşısına arada bir sıra bırakacak şekilde geç, sonra kenardan şah çek.',
      'Your king must take over the squares your rook gives up. Face the enemy king across one empty rank, then check along the edge.',
    ],
    lines: [
      {
        moves: 'Kg6 Kg8 Rb8#',
        label: ['Üç kaçışı birden kapat', 'Take away three exits'],
        verdict: 'main',
        notes: [
          [
            'g6 şahı f7, g7 ve h7’yi tutar. Kale görevini şaha devretti. g8’i özellikle açık bırak.',
            'The king on g6 covers f7, g7 and h7. It has taken over the rook’s job. Leave g8 open on purpose.',
          ],
          [
            'Siyahın tek yasal hamlesi g8. Şahlar artık aynı hatta, aralarında bir kare var.',
            'Black can only play to g8. The kings now face each other with one square between.',
          ],
          [
            'Kale sekizinci yataya şah çekerken üç çıkışı beyaz şah tutuyor. Mat.',
            'The rook checks across the eighth rank while the king guards the three exits. Checkmate.',
          ],
        ],
        marks: {
          '0': '!',
        },
      },
      {
        moves: 'Rb8+ Kh7',
        label: ['Şah çekersen oyun uzar', 'An early check takes longer'],
        verdict: 'alternative',
        notes: [
          [
            'Şah çekerken yedinci yatayı terk ettin. f6 şahı h7’ye yetişmez.',
            'Checking leaves the seventh rank unguarded. The king on f6 cannot cover h7.',
          ],
          [
            'Şah köşeden çıktı. Hâlâ kazanırsın ama mat ağını yeniden kurman gerekir.',
            'The king escapes the corner. You still win, but must rebuild the mating net.',
          ],
        ],
      },
    ],
  },
  {
    id: 'saavedra',
    group: 'endgame',
    fen: '8/2P5/8/8/3r4/8/2K5/k7 w - - 0 1',
    title: ['Saavedra · Daha az güçle kazan', 'Saavedra · Win with less power'],
    question: [
      'İki terfi taşı da c4’e ulaşır. Siyah c4’ten şah çekerse onu aldıktan sonra a2’yi hangi taş açık bırakır?',
      'Both promotion choices can reach c4. What matters after Black checks on c4 is whether your new piece also seals a2. Which choice avoids that trap?',
    ],
    principle: [
      'Taşın değerini terfiden hemen sonra değil, rakibin son şah çekişinden sonra ölç. Vezirin çapraz gücü bazen rakibin son kaçışını da kapatır.',
      'Judge the promotion after the opponent’s last check. The extra diagonals of a queen can accidentally take away the last escape square.',
    ],
    lines: [
      {
        moves: 'c8=R Ra4 Kb3',
        label: ['Kalenin fazladan bir çaprazı yok', 'The rook leaves the diagonal open'],
        verdict: 'main',
        notes: [
          [
            'Kale seç. a8’den mat tehdit ediyorsun. Siyah c4’ten şah çekip kaleyi verirse c4’teki kalen a2’yi tutmaz.',
            'Choose a rook. You threaten mate on a8. If Black gives up the rook with a check on c4, your rook on c4 leaves a2 open.',
          ],
          [
            'Siyah a hattını kapatmak için kaleyi a4’e çekiyor. Şimdi kaleye saldırırken mat tehdidi kurabilir misin?',
            'Black moves the rook to a4 to guard the a-file. Can you attack it while threatening mate?',
          ],
          [
            'b3 şahı kaleye saldırıyor. Siyah kaleyi kaçırırsa c1’den mat tehdidini de çözmeli. İkisini birden kurtaramaz.',
            'The king on b3 attacks the rook. Saving it also requires stopping mate on c1. Black cannot solve both problems.',
          ],
        ],
        marks: {
          '0': '!!',
          '2': '!',
        },
      },
      {
        moves: 'c8=Q Rc4+ Qxc4',
        label: ['Vezir çıkınca pat', 'Queening allows stalemate'],
        verdict: 'mistake',
        notes: [
          [
            'Vezir de a8’den mat tehdit ediyor. Ancak c4–b3–a2 çaprazını aklında tut.',
            'The queen also threatens mate on a8. Remember the c4–b3–a2 diagonal.',
          ],
          [
            'Kale kendini şah çekerek sunuyor. Siyah şahın yasal karelerini say.',
            'Black offers the rook with check. Count the squares left for the black king.',
          ],
          [
            'Vezir a2’yi çaprazdan kapattı. Şahın b1 ve b2’yi tutuyor. a1’e şah çekilmediği için pat.',
            'The queen now covers a2 diagonally. Your king guards b1 and b2. There is no check on a1, so it is stalemate.',
          ],
        ],
        marks: {
          '0': '?',
          '1': '!',
        },
      },
      {
        moves: 'c8=R Rc4+ Rxc4 Ka2',
        label: ['Aynı tuzak neden işlemez?', 'Why does the same trap fail?'],
        verdict: 'alternative',
        notes: [
          [
            'Kale seç ve biraz önceki şah çekişini tekrar hesapla.',
            'Choose a rook and calculate the same check again.',
          ],
          ['Siyah kaleyi c4’e getiriyor.', 'The black rook checks on c4.'],
          [
            'Kale c4’ten a2’yi tutamaz. Beyaz şahın da oraya iki hat uzakta.',
            'The rook cannot guard a2 from c4. The white king is also two files away.',
          ],
          [
            'Siyahın yasal hamlesi var. Pat oluşmadı. Şimdi tek kaleyle mat tekniğini uygula.',
            'Black has a legal move. There is no stalemate. Now apply the basic rook mate.',
          ],
        ],
      },
    ],
  },
];
