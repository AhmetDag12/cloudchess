// Each pair is [Turkish, English]. Move notes belong to the position BEFORE that move.
export interface Example {
  id: string;
  kind: 'endgame' | 'tactics' | 'position';
  fen: string;
  title: [string, string];
  question: [string, string];
  rule: [string, string];
  steps: [string, string, string][];
}
export const examples: Example[] = [
  {
    id: 'ladder',
    kind: 'endgame',
    fen: '8/4k3/8/R7/1R6/8/8/6K1 w - - 0 1',
    title: ['İki kaleyle son iki basamak', 'Two rungs of the rook ladder'],
    question: [
      'Şahın geri dönmesini hangi kale engelleyecek?',
      'Which rook will stop the king coming back?',
    ],
    rule: [
      'Bir kale kaçış sırasını tutarken öteki şah çeker. Şahın kaleyi alabileceği kadar yaklaşmasına izin verme.',
      'One rook guards the escape rank while the other checks. Keep both outside the king’s reach.',
    ],
    steps: [
      [
        'Ra6',
        'Altıncı yatayı kapat. Artık şah geriye yürüyemez.',
        'Seal the sixth rank. The king cannot step back.',
      ],
      [
        'Kf7',
        'Şah yana kaydı. a6 kalesi hâlâ altıncı yatayı tutuyor.',
        'The king steps sideways. The rook on a6 still guards rank six.',
      ],
      [
        'Rb7+',
        'İkinci kaleyle şah çek. Şah sekizinci yataya çıkmak zorunda.',
        'Check with the other rook. The king has to go to the eighth rank.',
      ],
      [
        'Ke8',
        'Şah son sırada. b7 kalesinin görevini değiştirme.',
        'The king is on the edge. Leave the b7 rook on guard.',
      ],
      [
        'Ra8#',
        'a8 kalesi şah çekerken b7 kalesi tüm çıkışları kapatır.',
        'The a8 rook checks while the b7 rook seals every exit.',
      ],
    ],
  },
  {
    id: 'escort',
    kind: 'endgame',
    fen: '3k4/8/8/3K4/3P4/8/8/8 w - - 0 1',
    title: ['Şah önden yürür', 'Lead with the king'],
    question: [
      'Piyonun önündeki altıncı yataya nasıl girebilirsin?',
      'How can your king reach the sixth rank ahead of the pawn?',
    ],
    rule: [
      'Piyonu ilerletmeden önce şahına bir giriş karesi bul. Rakip şah geri çekilirse önündeki alanı kullan.',
      'Find an entry square before pushing the pawn. Take the space if the defending king retreats.',
    ],
    steps: [
      [
        'Kd6',
        'Şahlar arasında tek kare bırak. Sıra siyahta ve kenara çekilmesi gerekiyor.',
        'Leave one square between the kings. Black has to step aside.',
      ],
      ['Ke8', 'Siyah sağa gitti ve d7’ye ilerlemeni engelledi.', 'Black steps right and covers d7.'],
      [
        'Kc7',
        'Soldan dolaş. Şahın d8 terfi karesini tutuyor.',
        'Go around on the left. Your king controls the promotion square d8.',
      ],
    ],
  },
  {
    id: 'race',
    kind: 'endgame',
    fen: '8/8/1P6/7p/8/8/8/K5k1 w - - 0 1',
    title: ['Önce kimin veziri çıkar?', 'Who queens first?'],
    question: [
      'İki piyonu da terfi karesine kadar say. Şahını oynatmaya zamanın var mı?',
      'Count the pushes for both pawns. Can you spare a king move?',
    ],
    rule: [
      'Sadece mesafeyi sayma. İlk vezirin rakip piyonu durdurup durduramayacağına da bak.',
      'Count the pushes, then check if the new queen can stop the other pawn.',
    ],
    steps: [
      [
        'b7',
        'Beyaza bir sürüş kaldı. Siyahın hâlâ dört hamleye ihtiyacı var.',
        'White needs one more push. Black still needs four.',
      ],
      [
        'h4',
        'Siyah da koşuyor ama henüz h3’e bile ulaşamadı.',
        'Black races too, but has yet to reach h3.',
      ],
      [
        'b8=Q',
        'Vezir b8’den h2’yi çapraz boyunca denetliyor.',
        'From b8 the queen controls h2 along the diagonal.',
      ],
    ],
  },
  {
    id: 'knight-promotion',
    kind: 'endgame',
    fen: '8/2P1k3/1r6/8/8/8/8/K7 w - - 0 1',
    title: ['Atla terfi çatalı', 'Promote with a fork'],
    question: [
      'Hangi terfi hem şaha hem kaleye saldırır?',
      'Which promotion attacks both the king and the rook?',
    ],
    rule: [
      'Otomatik vezir seçmeden önce atın şah çekebileceği kareleri kontrol et. Buradaki çatal tek başına kazanç sağlamaz.',
      'Check the knight’s checks before choosing a queen. This fork alone does not win the game.',
    ],
    steps: [
      [
        'c8=N+',
        'At e7’ye şah çekerken b6’daki kaleyi de hedef alır.',
        'The knight checks on e7 and attacks the b6 rook.',
      ],
      [
        'Kd7',
        'Şah atın saldırısından çıktı. Kale hâlâ b6’da.',
        'The king escapes the check. The rook is still on b6.',
      ],
      [
        'Nxb6+',
        'Kale gitti. Tek atla mat edilemediği için oyun berabere.',
        'The rook falls. A lone knight cannot mate, so the game is drawn.',
      ],
    ],
  },
  {
    id: 'catch',
    kind: 'endgame',
    fen: '8/8/8/8/1p6/8/4K3/7k w - - 0 1',
    title: ['Geçeri çaprazdan yakala', 'Catch the passer diagonally'],
    question: ['b1 terfi karesine hangi yoldan zamanında varırsın?', 'Which route reaches b1 in time?'],
    rule: [
      'Şah çapraz giderken hem yana hem ileri yol alır. Rakip piyonun kalan sürüşlerini say.',
      'A diagonal king move covers a file and a rank at once. Count the remaining pawn pushes.',
    ],
    steps: [
      [
        'Kd2',
        'b1’e iki adım kaldı. Şahını piyona doğru çevir.',
        'Two steps to b1. Head towards the pawn.',
      ],
      [
        'b3',
        'Siyahın iki sürüşü var. b2 karesi artık tehdit altında olacak.',
        'Black needs two pushes. Prepare to cover b2.',
      ],
      ['Kc1', 'Şah hem b2’yi hem b1’i tutuyor.', 'The king covers both b2 and b1.'],
      [
        'b2+',
        'Piyon şah çekiyor ama onu koruyan bir taş yok.',
        'The pawn gives check but nothing protects it.',
      ],
      [
        'Kxb2',
        'Son piyonu aldın. İki çıplak şah kaldı.',
        'You capture the last pawn. Only the kings remain.',
      ],
    ],
  },
  {
    id: 'rook-behind',
    kind: 'endgame',
    fen: '8/5k2/8/P7/8/8/6K1/2R5 w - - 0 1',
    title: ['Kaleyi geçerin arkasına getir', 'Put the rook behind the passer'],
    question: [
      'Piyon ilerledikçe kalenin alanı nasıl artar?',
      'How can the rook gain space with every pawn push?',
    ],
    rule: [
      'Arkadan destek veren kale piyonun yolunu kapatmaz. Öne koyarsan terfi için bir hamle daha harcarsın.',
      'A rook behind the pawn leaves its path clear. A rook in front must move again before promotion.',
    ],
    steps: [
      [
        'Ra1',
        'Kale a piyonunu aynı hat üzerinden koruyor.',
        'The rook supports the a-pawn along its file.',
      ],
      [
        'Ke6',
        'Siyah şah yaklaşmaya başladı ama a6’yı tutamıyor.',
        'The king approaches but cannot cover a6.',
      ],
      [
        'a6',
        'Piyon ilerledi, kale yerinden oynamadan onu korumaya devam ediyor.',
        'The pawn advances and the rook still guards it without moving.',
      ],
    ],
  },
  {
    id: 'rook-corner',
    kind: 'endgame',
    fen: '8/5k2/P7/1K6/8/8/8/8 w - - 0 1',
    title: ['Şah yetişmeden terfi et', 'Promote before the king arrives'],
    question: [
      'Siyah şah a8’e yetişebilir mi? Önce uzaklığı hesapla.',
      'Can the black king reach a8? Count the distance first.',
    ],
    rule: [
      'Kenar piyonuna karşı terfi köşesini tutmak yeterlidir. Bu örnekte savunma o kadar uzakta ki yetişemiyor.',
      'Occupying the promotion corner holds against a rook pawn. Here the defender starts too far away.',
    ],
    steps: [
      [
        'a7',
        'Tek sürüş kaldı. Şahınla yaklaşman gerekmiyor.',
        'One push left. There is no need to bring your king closer.',
      ],
      [
        'Ke7',
        'Siyah şahın a8’e varması için hâlâ dört hamle gerekir.',
        'Black still needs four king moves to reach a8.',
      ],
      [
        'a8=Q',
        'Yeni vezir köşeden çıkabilir. Şimdi rakip şahın alanını daralt.',
        'The new queen can leave the corner. Start restricting the enemy king.',
      ],
    ],
  },
  {
    id: 'defend-corner',
    kind: 'endgame',
    fen: '8/2k5/P7/1K6/8/8/8/8 b - - 0 1',
    title: ['Bu kez köşeye yetiş', 'This time reach the corner'],
    question: [
      'Beyaz şah b5’teyken a8’e giden yolu bul.',
      'Find a route to a8 with the white king on b5.',
    ],
    rule: [
      'Köşenin ötesinde başka bir hat yok. Savunan şah oraya girerse saldıran şah onu yandan geçemez.',
      'There is no file beyond the corner. The attacking king cannot outflank a defender there.',
    ],
    steps: [
      ['Kb8', 'Şah piyona yaklaşırken a8’i de denetliyor.', 'Approach the pawn while covering a8.'],
      [
        'a7+',
        'Piyon şah çekti ama terfi karesi hâlâ senin kontrolünde.',
        'The pawn checks, but you still control promotion.',
      ],
      ['Ka8', 'Köşeye gir ve piyonun önünü kapat.', 'Step into the corner to block the pawn.'],
    ],
  },
  {
    id: 'fork',
    kind: 'tactics',
    fen: '3q3k/8/8/4N3/8/8/8/6K1 w - - 0 1',
    title: ['Şahla veziri çatala al', 'Fork king and queen'],
    question: [
      'Atın hangi karesi iki hedefe de bir sıçrama uzaklıkta?',
      'Which knight square is one jump away from both targets?',
    ],
    rule: [
      'Şah çekmek zaman kazandırır. İkinci hedefin bu sırada kurtulup kurtulamayacağını kontrol et.',
      'A check buys time. Check whether the second target can escape as part of the reply.',
    ],
    steps: [
      [
        'Nf7+',
        'At h8’e şah çekerken d8’deki vezire saldırıyor.',
        'The knight checks on h8 and attacks the queen on d8.',
      ],
      ['Kg8', 'Şah yaklaştı ama d8’i koruyamıyor.', 'The king moves closer but cannot guard d8.'],
      [
        'Nxd8',
        'Veziri al. Şah ve atla mat edemeyeceğinden sonuç beraberlik.',
        'Take the queen. A lone knight cannot force mate and the game is drawn.',
      ],
    ],
  },
  {
    id: 'back-rank',
    kind: 'tactics',
    fen: '3qr1k1/5ppp/8/8/8/8/4Q3/4R1K1 w - - 0 1',
    title: ['Son yatayda iki saldırgan', 'Two attackers on the back rank'],
    question: [
      'e8’deki kaleyi alırsan arkadan hangi taşın desteği gelir?',
      'Which piece backs up a capture on e8?',
    ],
    rule: [
      'Şahın önündeki üç piyon kaçışı kapatıyor. Hat boyunca saldırırken rakibin araya taş koyup koyamayacağını say.',
      'Three pawns trap the king. Look for possible blocks before checking along the rank.',
    ],
    steps: [
      [
        'Qxe8+',
        'Vezirle şah çekerek savunucuyu e8’e çağır.',
        'Check with the queen to draw the defender onto e8.',
      ],
      [
        'Qxe8',
        'Siyah veziri aldı ama e hattı tamamen açıldı.',
        'Black takes the queen but the e-file is now open.',
      ],
      [
        'Rxe8#',
        'Kale veziri geri alır. Şahın önündeki piyonlar kaçışı engeller.',
        'The rook takes back. The king’s own pawns block its escape.',
      ],
    ],
  },
  {
    id: 'file',
    kind: 'position',
    fen: '5rk1/pp3ppp/8/8/8/8/PP3PPP/R5K1 w - - 0 1',
    title: ['Açık hatta giriş karesi', 'An entry square on the open file'],
    question: [
      'd hattından rakibin piyonlarına nasıl ulaşırsın?',
      'How can the d-file lead to the enemy pawns?',
    ],
    rule: [
      'Açık hattın değeri, sonunda ulaşacağın kareden gelir. Yedinci sıradan iki kanada da bakabilirsin.',
      'An open file matters when it gives you an entry square. On the seventh rank you can look both ways.',
    ],
    steps: [
      [
        'Rd1',
        'd hattında kalenin önünde piyon yok. d7’ye bak.',
        'No pawn blocks the d-file. Look ahead to d7.',
      ],
      [
        'h6',
        'Siyah şahına hava açtı ama d7’yi korumadı.',
        'Black makes room for the king but leaves d7 unguarded.',
      ],
      ['Rd7', 'Kale b7 ve f7 piyonlarını aynı anda hedef alır.', 'The rook attacks b7 and f7 at once.'],
    ],
  },
  {
    id: 'minority',
    kind: 'position',
    fen: '6k1/pp3ppp/2p5/3p4/3P4/4P3/PP3PPP/6K1 w - - 0 1',
    title: ['Azınlık saldırısında hedef seç', 'Pick a minority attack target'],
    question: [
      'b piyonunu sürerek hangi siyah piyonu değişime zorlarsın?',
      'Which black pawn can the b-pawn challenge?',
    ],
    rule: [
      'Azınlık saldırısında amaç hemen piyon kazanmak değil. Değişimden sonra savunması zor bir hedef bırakmaya çalış.',
      'A minority attack aims to leave a lasting target after exchanges. A pawn may fall much later.',
    ],
    steps: [
      ['b4', 'İki kare ilerleyerek b5’i hazırla.', 'Advance two squares to prepare b5.'],
      [
        'Kf8',
        'Siyah şah merkeze gidiyor. Vezir kanadına henüz yetişemiyor.',
        'The king heads for the centre, still far from the queenside.',
      ],
      [
        'b5',
        'c6’ya saldır. Siyah alırsa d5 piyonu komşu piyon desteğini kaybeder.',
        'Challenge c6. If Black takes, d5 loses its neighbouring pawn support.',
      ],
    ],
  },
];
