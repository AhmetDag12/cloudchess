// Illustrative continuations, not forced lines. The initial position also accepts
// all result-preserving moves from the tablebase.
export const walkthroughs: Record<string, [string, string, string][]> = {
  rook_lucena: [
    [
      'Rg1+',
      'Şahı g7’den uzaklaştır. Kalenin dördüncü yataya geçmesi için zaman kazanıyorsun.',
      'Drive the king off g7 and gain time to lift the rook to the fourth rank.',
    ],
    [
      'Kh7',
      'Şah kenara çekildi. Artık f7 üzerinden çıkışın var.',
      'The king steps aside. Your king can now exit through f7.',
    ],
    [
      'Rg4',
      'Köprünün ilk parçası burada. Birazdan kale dördüncü yatayda araya girecek.',
      'Start the bridge here. The rook will block a check along the fourth rank.',
    ],
    [
      'Rd2',
      'Siyah ikinci yataydan arkadan şah çekmeye hazırlanıyor.',
      'Black prepares to check from behind along the second rank.',
    ],
    [
      'Kf7',
      'Terfi karesini boşalt ve e7 piyonunu korumaya devam et.',
      'Clear the promotion square while guarding the e7 pawn.',
    ],
    [
      'Rf2+',
      'Kale şahının arkasına geldi. Piyondan kopmadan ilerle.',
      'The rook checks from behind. Stay near the pawn.',
    ],
    [
      'Ke6',
      'Piyonu şahınla koru. Dördüncü yataya doğru bir adım attın.',
      'Keep the pawn protected and take a step toward the fourth rank.',
    ],
    [
      'Re2+',
      'Kale e hattına geçti. Şimdi komşu hatta kaç.',
      'The rook switches to the e-file. Step to the next file.',
    ],
    ['Kf6', 'Şahın hâlâ e7’yi tutuyor.', 'Your king still covers e7.'],
    [
      'Rf2+',
      'Kale f hattına döndü. e5’e indiğinde piyon aynı hatta arkanda kalacak.',
      'The rook returns to the f-file. On e5 you will stand between the rook and the pawn after the next check.',
    ],
    [
      'Ke5',
      'Şah e hattını kapatacak konumda. Kalenin araya gireceği kareyi seç.',
      'The king can shield the e-file. Pick the square where your rook can block.',
    ],
    [
      'Re2+',
      'Son şah çekişi. g4 kalesinin önünde engel yok.',
      'One last check. The g4 rook has a clear path.',
    ],
    [
      'Re4',
      'Köprü tamamlandı. Şah kaleyi koruyor. Siyah kaleyi alırsa şahın geri alır ve piyon terfi eder.',
      'The bridge is complete. The king guards the rook. If Black captures, your king takes back and the pawn promotes.',
    ],
  ],
  rook_philidor: [
    [
      'Rb6',
      'Altıncı yatayı kapat. Beyaz şah piyona siper olmasın.',
      'Guard the sixth rank so the white king cannot shelter the pawn.',
    ],
    [
      'Kf5',
      'Şah hâlâ beşinci yatayda. Arkadan şah çekmek için erken.',
      'The king is still on the fifth rank. It is too soon to check from behind.',
    ],
    [
      'Rc6',
      'Kale yatay boyunca bekleyebilir. Beyazın piyon sürmesini bekle.',
      'Shuffle along the rank. Wait for White to push the pawn.',
    ],
    [
      'e6',
      'Piyon artık şahın arkasına saklanabileceği bir siper sunmuyor.',
      'The pawn can no longer shelter the king from checks behind it.',
    ],
    [
      'Rc1',
      'Şimdi arkaya geç. Şah yaklaşırsa birinci yataydan şah çekebilirsin.',
      'Now switch to the rear. If the king approaches you can check from the first rank.',
    ],
  ],
  pawn_opposition: [
    [
      'Ke5',
      'Şahlar arasında tek kare bırak. Şimdi kenara çekilme sırası siyahta.',
      'Leave one square between the kings. Black must give way.',
    ],
    [
      'Kd7',
      'Siyah d hattına geçti. Hemen piyon sürmek yerine karşısında kal.',
      'Black shifts to the d-file. Face the king again before pushing.',
    ],
    [
      'Kd5',
      'Şahın piyonun önünde. Rakip bir kez daha yol vermek zorunda.',
      'Your king leads the pawn. The defender has to yield again.',
    ],
  ],
  pawn_rule_of_square: [
    [
      'a6',
      'Terfiye iki sürüş kaldı. Şahının yardımına gerek yok.',
      'Two pushes remain. Your king is not needed.',
    ],
    [
      'Kf4',
      'Şah yaklaşsa bile a8’e beş adım uzakta.',
      'Even after moving closer the king is five steps from a8.',
    ],
    ['a7', 'Piyonu durdurabilecek taş kalmadı.', 'No piece can stop the pawn now.'],
    ['Ke5', 'Şah köşeye zamanında ulaşamıyor.', 'The king cannot reach the corner in time.'],
    [
      'a8=Q',
      'Vezire terfi et. Artık rakip şahın alanını daraltabilirsin.',
      'Promote to a queen. Now restrict the enemy king.',
    ],
  ],
};
