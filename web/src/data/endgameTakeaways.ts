import type { EndgameCategory, EndgameLesson } from './endgameLessons.ts';

export interface EndgameTakeaway {
  mottoTr: string;
  mottoEn: string;
  practicalRuleTr: string;
  practicalRuleEn: string;
  commonMistakeTr: string;
  commonMistakeEn: string;
}

export interface PracticalEndgameRule {
  id: string;
  category: EndgameCategory;
  lessonId: string;
  titleTr: string;
  titleEn: string;
  mottoTr: string;
  mottoEn: string;
  ruleTr: string;
  ruleEn: string;
  mistakeTr: string;
  mistakeEn: string;
}

export const CORE_ENDGAME_TAKEAWAYS: Record<string, EndgameTakeaway> = {
  mate_kq: {
    mottoTr: 'At Mesafesi (L) + Pat Kontrolü!',
    mottoEn: 'Knight’s Jump (L) + Stalemate Check!',
    practicalRuleTr: 'Veziri rakip şaha at sıçraması (L) mesafesinde tutarak onu kenara it; şah kenara sıkışınca veziri durdur ve kendi şahını getir.',
    practicalRuleEn: 'Keep your queen a knight’s jump away to herd the king to the edge; once it reaches the rim, freeze the queen and walk your king in.',
    commonMistakeTr: 'Rakip şahı köşeye sıkıştırdıktan sonra vezirle bir kare daha yaklaşıp pat yapmak — kendi şahın gelmeden rakibe en az 2 kaçış karesi bırak.',
    commonMistakeEn: 'Closing in one square too far with the queen and causing stalemate—always leave the enemy king at least two squares while bringing your king up.',
  },
  mate_kr: {
    mottoTr: 'Kutu Küçült, Şahlar Karşılaşınca Mat Et!',
    mottoEn: 'Shrink the Box, Check on Opposition!',
    practicalRuleTr: 'Kale ile rakip şahın önünü bir yatay/dikey boyunca kes; kendi şahın tam karşısına (opozisyon) geldiğinde kale şahı bir sıra geriye iter.',
    practicalRuleEn: 'Cut off a rank or file with the rook; whenever the kings face each other in opposition, deliver a rook check to push the defender back.',
    commonMistakeTr: 'Sürekli şah çekerek rakip şahı merkezde kovalamak — şah çekişi yalnızca iki şah tam karşı karşıyayken işe yarar.',
    commonMistakeEn: 'Giving endless checks in the middle of the board—rook checks only force the king back when your king directly opposes it.',
  },
  mate_krr: {
    mottoTr: 'Merdiven: Bir Kale Tutar, Diğeri İter!',
    mottoEn: 'Ladder: One Guards, One Pushes!',
    practicalRuleTr: 'İki kaleyi bitişik hatlarda sırayla kaydır: biri rakip şahın dönüş yolunu keserken diğeri şah çekerek bir yatay geri sürer.',
    practicalRuleEn: 'Alternate rooks on adjacent ranks: one builds a fence while the other checks and pushes the king one rank closer to the edge.',
    commonMistakeTr: 'İki kaleyi aynı hatta üst üste koyup birbirinin yolunu tıkamak veya rakip şahın kaleye yaklaştığını fark etmeyip kaleyi bırakmak.',
    commonMistakeEn: 'Placing both rooks on the same rank or forgetting to swing a threatened rook far across the board.',
  },
  mate_kbb: {
    mottoTr: 'Yan Yana Çapraz Duvar Ör!',
    mottoEn: 'Side-by-Side Diagonal Wall!',
    practicalRuleTr: 'İki fili yan yana tutup kesintisiz bir çapraz bariyer kur; kendi şahın rakibi köşeye iterken filler duvarı adım adım daraltır.',
    practicalRuleEn: 'Keep both bishops side by side to slice the board in half; advance your king to force the defender into any corner.',
    commonMistakeTr: 'Filleri tahtanın farklı uçlarına dağıtıp rakip şaha merkez kaçış koridoru bırakmak.',
    commonMistakeEn: 'Separating the bishops across the board and letting the enemy king slip back into the center.',
  },
  pawn_opposition: {
    mottoTr: 'Önce Şah, Sonra Piyon!',
    mottoEn: 'King First, Pawn Second!',
    practicalRuleTr: 'Piyonu erken sürme: şahını piyonun önünde 6. yataya (c6/d6/e6) sokabildiğin an hamle sırası kimde olursa olsun kazanırsın.',
    practicalRuleEn: 'Never rush the pawn: once your king reaches the 6th rank in front of the pawn, you win regardless of whose turn it is.',
    commonMistakeTr: 'Piyonu şahla aynı sıraya sürüp rakip şahın opozisyon alarak pat veya beraberlik yapmasına izin vermek.',
    commonMistakeEn: 'Pushing the pawn alongside your king too early, allowing the defender to seize opposition and draw.',
  },
  pawn_key_squares: {
    mottoTr: '5. Yatayda 3 Anahtar Kare, 6. Yatayda Kesin Kazanç!',
    mottoEn: '3 Key Squares Ahead of the Pawn!',
    practicalRuleTr: 'Piyon 5. yataya kadar iki sıra önündeki 3 kareyi (örn. d4 için c6–d6–e6) anahtar kare olarak alır; şahın bunlardan birine girerse oyun biter.',
    practicalRuleEn: 'Up to the 4th rank, the key squares are the three squares two ranks ahead of your pawn; occupy any one with your king to force promotion.',
    commonMistakeTr: 'Anahtar kareyi ele geçirmeden piyonu şah çekerek sürmek ve rakip şahı terfi karesine yerleştirmek.',
    commonMistakeEn: 'Pushing the pawn with check before seizing a key square, letting the defending king camp in front of it.',
  },
  pawn_rule_of_square: {
    mottoTr: 'Kareye Gir, Piyonu Yakala!',
    mottoEn: 'Step Into the Square, Catch the Pawn!',
    practicalRuleTr: 'Piyondan terfi karesine kadar kare say, aynı sayıyı yana doğru çizerek hayali kareyi kur: rakip şah hamle sırasıyla bu kareye girebiliyorsa piyonu yakalar.',
    practicalRuleEn: 'Count the squares from the pawn to promotion and form a square sideways: if the enemy king can step inside it on its move, it catches the pawn.',
    commonMistakeTr: 'Başlangıç sırasındaki (2./7. yatay) piyonun ilk hamlede 2 kare zıplayabileceğini unutup kareyi 1 sıra büyük çizmek.',
    commonMistakeEn: 'Forgetting that an unmoved pawn on the 2nd/7th rank can jump two squares, making its true square one step smaller.',
  },
  pawn_zugzwang: {
    mottoTr: 'Hamle Sırasını Rakibe Devret — Omuz At!',
    mottoEn: 'Hand Over the Move — Shoulder Them Out!',
    practicalRuleTr: 'Piyon oyunsonunda kritik kareye tam opozisyonla çık; rakip şah kıpırdadığı anda yanından (outflanking) içeri sız.',
    practicalRuleEn: 'Take direct opposition on critical squares; the instant the defending king yields, outflank on the opposite side.',
    commonMistakeTr: 'Gereksiz piyon hamlesiyle kritik boş zaman (tempo) rezervini erkenden tüketmek.',
    commonMistakeEn: 'Burning your spare pawn move too early when you needed it to put the opponent in zugzwang.',
  },
  rook_lucena: {
    mottoTr: 'Lucena = 4. Yatayda Köprü Kur!',
    mottoEn: 'Lucena = Build the 4th-Rank Bridge!',
    practicalRuleTr: '1) Rakip şahı 1 dikey kes, 2) Kaleyi 4. yataya (veya 5.) çıkar, 3) Şahını çıkar ve rakip şah çektiğinde kaleni önüne siper (köprü) koy!',
    practicalRuleEn: '1) Cut off the enemy king by one file, 2) lift your rook to the 4th rank, 3) step your king out and block checks with the rook bridge!',
    commonMistakeTr: 'Kaleyi 4. yataya çıkarmadan şahı piyondan ayırmak — o zaman rakip kale arkadan sonsuz şah çekip beraberlik yapar.',
    commonMistakeEn: 'Walking your king out before lifting the rook to the 4th rank, allowing endless vertical checks.',
  },
  rook_philidor: {
    mottoTr: 'Philidor = 3. Yatay Bekle, Piyon Gelince Arkaya Geç!',
    mottoEn: 'Philidor = Hold the 3rd Rank, Then Check From Behind!',
    practicalRuleTr: 'Şahın terfi karesinde, kalen 3. (veya 6.) yatayda bekler ki rakip şah geçemesin. Piyon 6. yataya sürülünce hemen 1. yataya inip arkadan sonsuz şah çek!',
    practicalRuleEn: 'Keep your king in front and your rook on the 3rd rank to block the enemy king; the moment the pawn advances to the 6th, drop to the back rank and check from behind!',
    commonMistakeTr: 'Rakip piyon henüz 5. yataydayken kaleyi erken 1. yataya indirip pasif savunmaya (Lucena kaybına) düşmek.',
    commonMistakeEn: 'Dropping your rook to the back rank too early before the pawn reaches the 6th, letting the enemy king walk in.',
  },
  rook_cutoff: {
    mottoTr: 'Rakip Şahı 1 Dikey Kes, Kendi Şahınla Yürü!',
    mottoEn: 'Cut Off the King by One File!',
    practicalRuleTr: 'Kale oyunsonunda rakip şahı piyonun yolundan bir dikey uzakta kesmek, piyonu terfiye taşımanın en güvenli anahtarıdır.',
    practicalRuleEn: 'Cutting off the defending king along a file next to your passed pawn guarantees a smooth Lucena conversion.',
    commonMistakeTr: 'Kaleyi pasif şekilde kendi piyonunu korumaya bağlayıp rakip şahın piyonun önüne yerleşmesine izin vermek.',
    commonMistakeEn: 'Using your rook passively to guard the pawn instead of slicing the enemy king out of the game.',
  },
  rook_behind_pawn: {
    mottoTr: 'Tarrasch Kuralı: Kale Geçer Piyonun Arkasında!',
    mottoEn: 'Tarrasch Rule: Put Rooks Behind Passed Pawns!',
    practicalRuleTr: 'Hem kendi geçer piyonunun hem rakip geçer piyonun arkasında duran kale, piyon ilerledikçe alan kazanır; öndeki kale ise hapsolur.',
    practicalRuleEn: 'Rooks belong behind passed pawns—yours or your opponent’s! As the pawn advances, a rook behind it gains scope while one in front gets trapped.',
    commonMistakeTr: 'Kalenle piyonun önüne geçip hareket alanını sıfırlamak ve rakip kaleye arkadan bedava aktivite vermek.',
    commonMistakeEn: 'Parking your rook in front of a passed pawn, tying it down passively.',
  },
  prac_q_vs_p: {
    mottoTr: 'Merkez/At Piyonu Kazanç · Fil/Kale Piyonu Pat Tuzağı!',
    mottoEn: 'Center/Knight Pawn Wins · Bishop/Rook Pawn Has Stalemate!',
    practicalRuleTr: 'Vezirle sürekli şah + açmaz kombinasyonlarıyla rakip şahı kendi piyonunun önüne zorla, her seferinde kendi şahınla 1 adım yaklaş!',
    practicalRuleEn: 'Use checks and pins to force the enemy king onto the promotion square, gaining a free tempo each time to walk your own king closer!',
    commonMistakeTr: 'c/f (fil) veya a/h (kale) piyonlarına karşı kendi şahın yeterince yakın değilken pat tuzağını unutmak.',
    commonMistakeEn: 'Forgetting the stalemate defense against a 7th-rank bishop or rook pawn when your king is too far away.',
  },
  prac_opp_bishops: {
    mottoTr: 'Zıt Renkli Filler = Aynı Renk Karesinde Kale Kur!',
    mottoEn: 'Opposite Bishops = Blockade on Your Bishop’s Color!',
    practicalRuleTr: 'Savunmada şahını ve filini rakip piyonların önündeki kendi filinin rengindeki karelere kilitle; rakibin fili o karelere asla dokunamaz!',
    practicalRuleEn: 'Set up your king and bishop on squares of your bishop’s color in front of enemy pawns—the opponent’s bishop can never drive you off!',
    commonMistakeTr: 'Piyonlarını rakip filin renginde bırakıp tek tek hedef olmak yerine tek bir blokaj hattında durmamak.',
    commonMistakeEn: 'Leaving pawns on the opponent’s bishop color or chasing material instead of holding a solid color blockade.',
  },
  prac_knight_endgame: {
    mottoTr: 'At Oyunsonu = Piyon Oyunsonu Kuralları + Uzak Geçer!',
    mottoEn: 'Knight Endgames = Pawn Endgame Rules + Outside Passer!',
    practicalRuleTr: 'Atlar kısa menzillidir: uzak kanatta bir geçer piyon yaratıp rakip şahı ve atı oyalarken kendi şahınla karşı kanattaki piyonları topla.',
    practicalRuleEn: 'Knights are slow across the board: create an outside passed pawn to decoy the enemy king and knight while your king invades the other wing.',
    commonMistakeTr: 'Atı kenar piyonu durdurmaya gönderip kendi şahını pasif bırakmak — atlar a/h piyonlarına karşı çok zorlanır.',
    commonMistakeEn: 'Sending the knight to chase a rook pawn while your king sits passively—knights struggle badly against edge pawns.',
  },
  prac_bishop_endgame: {
    mottoTr: 'Piyonlarını Kendi Filinin Zıt Rengine Koy!',
    mottoEn: 'Place Pawns Opposite Your Bishop’s Color!',
    practicalRuleTr: 'Aynı renkli fil oyunsonunda kendi piyonlarını filinin zıt rengine koy ki çaprazın açık kalsın; rakibin piyonlarını ise kendi filinin renginde sabitle!',
    practicalRuleEn: 'Keep your pawns opposite your bishop’s color for maximum mobility, and fix the opponent’s pawns on the same color as your bishop so they become targets!',
    commonMistakeTr: 'Kendi piyonlarını filinin rengine sürerek kendi filini büyük bir piyona dönüştürmek.',
    commonMistakeEn: 'Fixing your own pawns on your bishop’s color and turning your bishop into a tall pawn.',
  },
  mate_backrank: {
    mottoTr: 'Hava Deliği Yoksa 8. Yatay Öldürür!',
    mottoEn: 'No Luft = Fatal Back Rank!',
    practicalRuleTr: 'Rakip şah kendi piyonlarının arkasında kilitliyse önce tehdit/saptırma ile savunucuyu çek, sonra kaleyi 8. yataya indir.',
    practicalRuleEn: 'When the enemy king is boxed in by its own pawns, deflect the back-rank defender and strike on the 8th rank.',
    commonMistakeTr: 'Kendi şahına h3/g3 hava deliği açmadan rakibin son yatay karşı matını gözden kaçırmak.',
    commonMistakeEn: 'Going on a back-rank raid without checking whether your own back rank is vulnerable.',
  },
  mate_net: {
    mottoTr: 'Önce Kaçış Karelerini Kapat, Sonra Şah Çek!',
    mottoEn: 'Seal Escape Squares Before Checking!',
    practicalRuleTr: 'Vezir mat ağında sessiz (şah çekmeyen) bir yaklaşma hamlesi, on tane rastgele şah çekişten daha ölümcüldür.',
    practicalRuleEn: 'In queen mating nets, one quiet move sealing the king’s exit beats ten aimless checks.',
    commonMistakeTr: 'Rakip şahı açık tahtaya kaçıran sabırsız şah çekişleriyle mat ağını bozmak.',
    commonMistakeEn: 'Giving impulsive checks that let the defending king escape to safety.',
  },
  pawn_sprint: {
    mottoTr: 'Yarışta Terfi Şahı veya Çapraz Kontrolü Hesapla!',
    mottoEn: 'In Pawn Races, Count Checks & Promotion Diagonals!',
    practicalRuleTr: 'İki taraf aynı anda vezire koşarken sadece hamle sayma: ilk çıkan vezirin şah çekip çekmediğini veya rakip terfi karesini tutup tutmadığını mutlaka kontrol et.',
    practicalRuleEn: 'In promotion races, don’t just count tempi—check whether the first queen arrives with check or controls the opponent’s queening square.',
    commonMistakeTr: 'Kendi piyonunu koştururken rakibin şahla yetişip yetişmediğini veya karşı terfinin şahla gelip gelmediğini saymamak.',
    commonMistakeEn: 'Ignoring whether the opponent’s pawn promotes with check or skewers your king.',
  },
  pawn_corner: {
    mottoTr: 'Kale Piyonu (a/h) = Köşeye Gir, Pat Yap!',
    mottoEn: 'Rook Pawn (a/h) = Reach the Corner for Stalemate!',
    practicalRuleTr: 'a veya h piyonuna karşı savunmada tek hedefin köşe karesine (a8/h8) ulaşmaktır — ulaştığın an rakip seni oradan çıkaramaz ve oyun patla biter!',
    practicalRuleEn: 'Against a rook pawn, simply reach the corner square (a8/h8/a1/h1): the attacker can never evict you without stalemate!',
    commonMistakeTr: 'Köşeden ayrılıp opozisyon aramaya kalkışmak — kale piyonunda köşe karesi mutlak kaledir.',
    commonMistakeEn: 'Leaving the corner to fight for opposition—for rook pawns, sitting in the corner is an ironclad draw.',
  },
  prac_wrong_bishop: {
    mottoTr: 'Yanlış Renkli Fil + Kale Piyonu = Köşede Beraberlik!',
    mottoEn: 'Wrong-Color Bishop + Rook Pawn = Corner Draw!',
    practicalRuleTr: 'Rakibin fili, kenar (a/h) piyonunun terfi karesiyle AYNI renkte değilse şahını o köşeye koy — asla mat edilemez ve patla berabere kalırsın!',
    practicalRuleEn: 'If the attacker’s bishop does not control the rook pawn’s promotion corner, park your king in that corner—it’s an unstoppable draw!',
    commonMistakeTr: 'Piyonu durduracağım diye köşe yolunu açık bırakmak ve rakip şahın seni köşeden kesmesine izin vermek.',
    commonMistakeEn: 'Chasing the pawn instead of sprinting straight to the safe corner square.',
  },
  prac_underpromotion: {
    mottoTr: 'Vezir Çıkmadan Önce Pat Var mı Bak — Kale/At Terfisini Hatırla!',
    mottoEn: 'Check for Stalemate Before Queening — Use Underpromotion!',
    practicalRuleTr: 'Rakip şah köşede kıpırdayamaz haldeyse vezire çıkmak pat yapabilir; kaleye çıkmak (mat) veya ata çıkmak (şah-vezir çatalı!) oyunu anında kazanır.',
    practicalRuleEn: 'Before promoting to a queen, check if it leaves the opponent stalemated: promoting to a rook or knight often wins on the spot!',
    commonMistakeTr: 'Otomatik olarak vezir seçip kazanılmış oyunu 1 hamlede patla hediye etmek.',
    commonMistakeEn: 'Auto-promoting to a queen and throwing away a win to instant stalemate.',
  },
  mate_knb_corner: {
    mottoTr: 'Fil ve At = Filin Rengindeki Köşeye Sür (W Rotası)!',
    mottoEn: 'Bishop & Knight = Drive to the Bishop’s Corner (W Maneuver)!',
    practicalRuleTr: 'Rakip şahı yanlış köşeden doğru köşeye (filinin rengindeki köşeye!) atın W şeklindeki zıplamaları ve filin kesme hamleleriyle sür.',
    practicalRuleEn: 'Force the enemy king from the wrong corner to the corner matching your bishop’s color using the knight’s W-shaped maneuver.',
    commonMistakeTr: 'Rakip şahı filin renginde OLMAYAN köşeye sıkıştırıp orada mat aramak — o köşede mat imkansızdır!',
    commonMistakeEn: 'Trying to checkmate in the corner opposite your bishop’s color—mate is only possible in the bishop’s corner!',
  },
  pawn_distant_opp: {
    mottoTr: 'Uzak Opozisyon = İki Şah Arasında Tek Sayı Kare (1, 3, 5)!',
    mottoEn: 'Distant Opposition = Odd Number of Squares Between Kings!',
    practicalRuleTr: 'Aynı dikey/yatayda iki şah arasında tek sayıda boş kare (1, 3 veya 5) bırakarak hamleyi rakibe verirsen, yaklaşınca yakın opozisyonu da sen alırsın.',
    practicalRuleEn: 'Keep an odd number of squares (1, 3, or 5) between the kings to convert distant opposition smoothly into close opposition.',
    commonMistakeTr: 'Sabırsızca iki kare öne zıplayıp şahlar arasında çift sayıda kare bırakarak opozisyonu rakibe hediye etmek.',
    commonMistakeEn: 'Stepping forward impulsively to an even-square distance and handing opposition to the opponent.',
  },
  pawn_triangulation: {
    mottoTr: 'Üçgenleme = 3 Hamlede Aynı Kareye Dön, Sırayı Rakibe Ver!',
    mottoEn: 'Triangulation = Return in 3 Moves to Pass the Turn!',
    practicalRuleTr: 'Aynı konumu hamle sırası rakipteyken görmek istiyorsan şahınla 3 karelik bir üçgen çiz; rakip şahın 3 karelik alanı yoksa zugzwanga düşer.',
    practicalRuleEn: 'Walk your king in a 3-square triangle back to your starting square when the enemy king has only 2 squares—now it’s their turn in zugzwang!',
    commonMistakeTr: 'İki kare arasında gidip gelmek — 2 hamle hamle sırasını değiştirmez; sırayı devretmek için tek sayıda (3) hamle gerekir!',
    commonMistakeEn: 'Shuttling between two squares (2 moves never changes the turn; you need a 3-move triangle!).',
  },
  pawn_breakthrough: {
    mottoTr: 'Piyon Yarma = 1 (veya 2) Piyon Feda Et, Durdurulamaz Geçer Yarat!',
    mottoEn: 'Breakthrough = Sacrifice a Pawn to Create an Unstoppable Passer!',
    practicalRuleTr: '3’e 3 piyon zinciri kilitli göründüğünde ortadaki piyonu feda edip rakip piyonları saptır; rakip şah uzaktayken serbest kalan geçer terfiye koşar.',
    practicalRuleEn: 'When opposing pawn chains look locked, sacrifice the central pawn to deflect defenders and let a wing passer sprint to promotion.',
    commonMistakeTr: 'Kilitli piyon yapısını "beraberlik" sanıp feda olasılığını hiç hesaplamamak.',
    commonMistakeEn: 'Assuming equal locked pawns are automatically drawn without checking for a tactical pawn sacrifice.',
  },
  rook_vancura: {
    mottoTr: 'Vancura = Kenar Piyonuna Yandan (6. Yataydan) Saldır!',
    mottoEn: 'Vancura = Attack the Rook Pawn From the Side!',
    practicalRuleTr: 'Rakibin a6/h6 piyonu ve önünde kendi kalesi varsa kaleni 6. yataya (f6/g6) koyup piyona YANDAN saldır — rakip şah yaklaşınca şah çekip piyonu kopar!',
    practicalRuleEn: 'Against an a6 rook pawn with the attacker’s rook stuck on a8, place your rook on f6/g6 to attack laterally and harass the enemy king from the side!',
    commonMistakeTr: 'Kaleyi arkaya (a1’e) çekip pasif beklemek — a6 piyonuna karşı pasif bekleyiş kaybeder, yandan Vancura berabere yapar!',
    commonMistakeEn: 'Defending passively from behind against an a6 pawn—only the lateral Vancura setup holds the draw!',
  },
  rook_short_side: {
    mottoTr: 'Şah Kısa Tarafta, Kale Uzun Taraftan 3+ Kare Şah Çeker!',
    mottoEn: 'King on the Short Side, Rook Checks From the Long Side!',
    practicalRuleTr: 'Piyonun böldüğü tahtada şahını dar (kısa) tarafa koy; kaleni geniş (uzun) tarafa geçir ki en az 3 kare mesafeden yandan sonsuz şah çekebilesin.',
    practicalRuleEn: 'Place your defending king on the short side of the pawn and swing your rook to the long side so it has 3+ files of checking distance!',
    commonMistakeTr: 'Şahı uzun tarafa, kaleyi kısa tarafa sıkıştırmak — 1–2 kare mesafeden atılan kale şahlarına rakip şah hemen yetişip sığınır.',
    commonMistakeEn: 'Putting your rook on the short side where it lacks the 3-file distance needed to keep checking.',
  },
  prac_fortress_qr: {
    mottoTr: 'Kale + Piyon Kalesi = Taşlarını Birbirine Bağlı Tut!',
    mottoEn: 'Rook + Pawn Fortress = Keep All Three Pieces Connected!',
    practicalRuleTr: 'Vezire karşı kale + piyon savunmasında şah, kale ve piyonu tek bir sıkı düğümde tut (örn. g7 şah, f6 kale, g6 piyon) — rakip şah içeri sızamadığı sürece beraberliktir.',
    practicalRuleEn: 'Against a lone queen, lock your king, rook, and pawn into a tight fortress on the 6th/3rd rank; if the enemy king cannot penetrate, it’s a fortress draw.',
    commonMistakeTr: 'Kaleyi piyonundan uzaklaştırıp vezir çatalına yakalanmak.',
    commonMistakeEn: 'Letting the rook wander away from the king and pawn into a queen fork.',
  },
  prac_good_knight: {
    mottoTr: 'İyi At vs Kötü Fil = Rakibin Piyonlarını Kendi Filinin Rengine Kilitle!',
    mottoEn: 'Good Knight vs Bad Bishop = Fix Enemy Pawns on Their Bishop’s Color!',
    practicalRuleTr: 'Rakip piyonlar kendi filinin renginde sıkıştığında fili "büyük piyon" olur; atını zıt renkli karakollara yerleştir ve kendi şahınla içeri gir!',
    practicalRuleEn: 'When the opponent’s pawns clog their own bishop’s color, dominate the opposite color complex with your knight and king.',
    commonMistakeTr: 'Kötü fille iyi atı gereksiz yere değişip tüm konumsal üstünlüğü tek hamlede sıfırlamak.',
    commonMistakeEn: 'Trading your dominant knight for the opponent’s trapped bad bishop.',
  },
};

export const TECHNIQUE_GROUP_TAKEAWAYS: EndgameTakeaway[] = [
  // 0: Anahtar kareler
  {
    mottoTr: 'Piyonu Sürmeden Önce 3 Anahtar Kareyi Say!',
    mottoEn: 'Count the 3 Key Squares Before Pushing!',
    practicalRuleTr: 'Şahını piyonun önünde anahtar karelere yerleştirdiğinde terfi zorunlu hale gelir; piyonu sadece şah öndeyken it.',
    practicalRuleEn: 'Place your king ahead of the pawn onto a key square first; only push the pawn once your king leads the way.',
    commonMistakeTr: 'Acele piyon sürüp kendi şahının önünü kapatmak ve opozisyonu kaybetmek.',
    commonMistakeEn: 'Pushing the pawn prematurely and blocking your own king out of the key squares.',
  },
  // 1: Piyonu durdur
  {
    mottoTr: 'Piyonun Önünde Opozisyonu Al!',
    mottoEn: 'Hold Opposition in Front of the Pawn!',
    practicalRuleTr: 'Savunmada rakip şahı piyonun önüne sokmamak için tam karşısında (opozisyonda) dur ve geri çekilirken daima piyonun dikeyinde kal.',
    practicalRuleEn: 'Stand directly in front of the pawn and step straight back along its file so you can seize opposition when the attacker advances.',
    commonMistakeTr: 'Geri çekilirken yana kayıp rakip şahın 6. yatay anahtar karesine girmesine izin vermek.',
    commonMistakeEn: 'Stepping sideways instead of straight back, letting the attacker invade a key square.',
  },
  // 2: Piyon yarışı
  {
    mottoTr: 'Tempoyu Say + İlk Vezirin Şahını Kontrol Et!',
    mottoEn: 'Count Tempi + Check for Promotion Checks!',
    practicalRuleTr: 'İki piyon yarışırken her hamleyi say ve vezire ilk çıkan tarafın rakibin terfi karesini çaprazdan kesip kesmediğine bak.',
    practicalRuleEn: 'Count exact moves to promotion and always check whether the faster queen controls the rival queening square.',
    commonMistakeTr: 'Sadece piyon sürmeye odaklanıp şahın omuz atarak rakip piyonu durdurabileceği 1 hamlelik fırsatı kaçırmak.',
    commonMistakeEn: 'Tunnel-visioning on your own pawn when a single king move could both advance and stop the rival passer.',
  },
  // 3: Karşı geçer
  {
    mottoTr: 'Pasif Savunma Yerine Karşı Geçer Yarat!',
    mottoEn: 'Create a Counter-Passer Instead of Defending Passively!',
    practicalRuleTr: 'Rakip piyonunu tutamıyorsan karşı kanatta kendi geçer piyonunu yaratıp rakip şahı geri dönmeye zorla.',
    practicalRuleEn: 'When passive defense fails, generate counterplay with your own passed pawn to drag the enemy king back.',
    commonMistakeTr: 'Yetişemeyeceğin bir piyonun peşinden koşup kendi karşı şansını 1 tempo geç bırakmak.',
    commonMistakeEn: 'Chasing an unstoppable pawn instead of launching your counter-passer one move earlier.',
  },
  // 4: Kale ve geçer
  {
    mottoTr: 'Kale Piyonun Arkasında, Şah Önde!',
    mottoEn: 'Rook Behind the Passer, King Active!',
    practicalRuleTr: 'Kaleni geçer piyonun arkasına yerleştir ve şahını mutlaka mücadeleye sok — tek başına kale piyonu durdurmakta zorlanır.',
    practicalRuleEn: 'Swing your rook behind the passed pawn and activate your king—a lone rook without king help struggles against connected threats.',
    commonMistakeTr: 'Kaleyi piyonun önüne koyup hareket alanını sıfırlamak.',
    commonMistakeEn: 'Sticking your rook passively in front of the passed pawn.',
  },
  // 5: Kaleye karşı piyon
  {
    mottoTr: 'Şahını Piyona Yapıştır, Kale Şahlarından Saklan!',
    mottoEn: 'Glue Your King to the Pawn!',
    practicalRuleTr: 'Kaleye karşı geçer piyonla oynarken şahını piyonundan ayırma; şah çekişlerinde piyona yaklaşarak kaleyi feda etmeye zorla.',
    practicalRuleEn: 'Keep your king glued to the pawn so every rook check lets your king step forward and threaten promotion.',
    commonMistakeTr: 'Kale şahından kaçarken şahını piyonundan 2 kare uzağa çekip piyonu bedava bırakmak.',
    commonMistakeEn: 'Stepping away from your pawn under rook checks and dropping it for free.',
  },
  // 6: Filin savunma çaprazı
  {
    mottoTr: 'Fil Piyonu Uzun Çaprazdan Uzaktan Durdurur!',
    mottoEn: 'Stop the Pawn Along a Long Diagonal!',
    practicalRuleTr: 'Fili piyonun yolunu kesen uzun çaprazda güvenli bir kareye koy; rakip şah yaklaşırsa çaprazın diğer ucuna kayarak kontrolü sürdür.',
    practicalRuleEn: 'Place your bishop on a safe diagonal controlling a square ahead of the pawn, keeping plenty of room to slide away from the enemy king.',
    commonMistakeTr: 'Fili piyonun dibine koyup rakip şahın çifte tehdidine (şah + terfi) yakalanmak.',
    commonMistakeEn: 'Parking the bishop too close to the pawn where the enemy king can kick it off the diagonal.',
  },
  // 7: Atın savunma rotası
  {
    mottoTr: 'Atı Piyonun Önündeki Kareye 2 Sıçramada Yetiş!',
    mottoEn: 'Reach the Blockade Square in Two Knight Jumps!',
    practicalRuleTr: 'Atla geçer piyonu durdururken terfi karesine değil, piyonun önündeki ilk kontrol karesine (veya çatal karesine!) en kısa rotayı hesapla.',
    practicalRuleEn: 'Calculate the two-jump route to control a square directly ahead of the pawn—or set up a royal fork on the queening square!',
    commonMistakeTr: 'Atı kenar piyonunun arkasına sürükleyip 1 tempo geç kalmak.',
    commonMistakeEn: 'Chasing a rook pawn from behind with a knight—knights need to get in front of edge pawns.',
  },
  // 8: Vezir ve geçer
  {
    mottoTr: 'Şah Çek + Piyonu Açmaza Al + Şahını Yaklaştır!',
    mottoEn: 'Check, Pin the Pawn, Walk the King In!',
    practicalRuleTr: 'Vezirle her şah çekişinde rakip şahı piyonun önüne itip açmaz kur ve kazandığın her tempoda kendi şahını bir kare yaklaştır.',
    practicalRuleEn: 'Use checks to force the defending king in front of its own pawn, using each gained tempo to march your king closer.',
    commonMistakeTr: 'Şahını getirmeden sadece vezirle şah çekip durmak (50 hamle beraberliği!).',
    commonMistakeEn: 'Giving perpetual checks with the queen without bringing your own king to finish the job.',
  },
  // 9: Kaleyle fili sıkıştır
  {
    mottoTr: 'Filin Kaçış Karelerini Kes, Şahı Kenara İt!',
    mottoEn: 'Cut Off the Bishop’s Diagonals and Pin to the Edge!',
    practicalRuleTr: 'Kale file karşı oynarken rakip şahı kenara sıkıştır ve fili kendi şahından uzaklaştıran çifte tehditler (açmaz + mat tehdidi) kur.',
    practicalRuleEn: 'Drive the enemy king to the edge and create dual threats of checkmate and winning the bishop via pins or forks.',
    commonMistakeTr: 'Sadece fili kovalayıp şahını merkeze sokmamak — fili tek başına kale yakalayamaz, şah desteği şart!',
    commonMistakeEn: 'Chasing the bishop with your rook alone—you need your king to build a mating net.',
  },
];

export function getEndgameTakeaway(
  lesson: Pick<EndgameLesson, 'id' | 'category'> &
    Partial<Pick<EndgameLesson, 'hintTr' | 'hintEn' | 'titleTr' | 'titleEn' | 'goal' | 'line'>>
): EndgameTakeaway {
  const core = CORE_ENDGAME_TAKEAWAYS[lesson.id];
  if (core) return core;

  if (lesson.id.startsWith('tech_')) {
    const num = Number(lesson.id.slice(5));
    const group = Math.floor(num / 8);
    const shared = Number.isFinite(group) ? TECHNIQUE_GROUP_TAKEAWAYS[group] : undefined;
    if (shared && lesson.line && lesson.hintTr && lesson.hintEn && lesson.titleTr && lesson.titleEn) {
      return {
        mottoTr: lesson.titleTr,
        mottoEn: lesson.titleEn,
        practicalRuleTr: lesson.hintTr,
        practicalRuleEn: lesson.hintEn,
        commonMistakeTr: shared.commonMistakeTr,
        commonMistakeEn: shared.commonMistakeEn,
      };
    }
    if (shared) return shared;
  }

  return CORE_ENDGAME_TAKEAWAYS.pawn_opposition;
}

export const PRACTICAL_ENDGAME_RULES: PracticalEndgameRule[] = [
  {
    id: 'rule_lucena',
    category: 'rook_endgames',
    lessonId: 'rook_lucena',
    titleTr: 'Lucena Köprüsü',
    titleEn: 'The Lucena Bridge',
    mottoTr: 'Kaleyi 4. yataya çık, şahı çıkar, köprü kur!',
    mottoEn: 'Lift rook to the 4th rank, step out, build the bridge!',
    ruleTr: 'Piyonun 7. yatayda ve şahın önündeyse kaleni 4. yataya yükselt; şahın çıkıp dikey şah yediğinde kaleyi araya koyarak terfiyi garantile.',
    ruleEn: 'With your pawn on the 7th and king in front, lift your rook to the 4th rank to shield your king from vertical checks.',
    mistakeTr: 'Kaleyi 4. yataya çıkarmadan şahı piyonun önünden ayırmak.',
    mistakeEn: 'Stepping out with your king before lifting the rook to the 4th rank.',
  },
  {
    id: 'rule_philidor',
    category: 'rook_endgames',
    lessonId: 'rook_philidor',
    titleTr: 'Philidor 3. Yatay Savunması',
    titleEn: 'Philidor 3rd-Rank Defense',
    mottoTr: '3. yatayda bekle, piyon 6’ya gelince arkaya in!',
    mottoEn: 'Hold the 3rd rank; once the pawn hits the 6th, check from behind!',
    ruleTr: 'Kaleni 3. (veya 6.) yatayda tutarak rakip şahı durdur; rakip piyonunu 6. yataya sürdüğü anda kaleni 1. yataya indirip sonsuz şah çek.',
    ruleEn: 'Keep your rook on the 3rd rank so the attacker’s king cannot advance; when the pawn reaches the 6th, drop to the back rank and check forever.',
    mistakeTr: 'Piyon 6. yataya gelmeden kaleyi erken 1. yataya indirip pasif kalmak.',
    mistakeEn: 'Dropping to the back rank before the pawn advances to the 6th.',
  },
  {
    id: 'rule_tarrasch',
    category: 'rook_endgames',
    lessonId: 'rook_behind_pawn',
    titleTr: 'Tarrasch Kuralı',
    titleEn: 'The Tarrasch Rule',
    mottoTr: 'Kaleler daima geçer piyonun arkasında durur!',
    mottoEn: 'Rooks belong behind passed pawns!',
    ruleTr: 'İster kendi geçer piyonun ister rakibinki olsun, kaleyi piyonun arkasına koy: piyon ilerledikçe arkasındaki kalenin alanı genişler.',
    ruleEn: 'Put your rook behind either your own or your opponent’s passed pawn so its activity grows with every push.',
    mistakeTr: 'Kaleyi geçer piyonun önüne koyup pasif bir bloğa hapsetmek.',
    mistakeEn: 'Putting your rook in front of a passer and running out of squares.',
  },
  {
    id: 'rule_short_side',
    category: 'rook_endgames',
    lessonId: 'rook_short_side',
    titleTr: 'Kısa Taraf Savunması',
    titleEn: 'Short-Side Defense',
    mottoTr: 'Şah kısa tarafta, kale uzun tarafta!',
    mottoEn: 'King on the short side, rook on the long side!',
    ruleTr: 'Kale oyunsonunda şahın piyonun dar (kısa) tarafına sığınırken, kalen geniş (uzun) taraftan en az 3 kare mesafeden yandan şah çeker.',
    ruleEn: 'Tuck your defending king on the short side of the pawn and swing your rook to the long side for 3+ files of checking space.',
    mistakeTr: 'Kaleyi kısa tarafa sıkıştırıp rakip şahın kale şahlarından kolayca kaçmasına izin vermek.',
    mistakeEn: 'Placing the rook on the short side where it cannot keep checking.',
  },
  {
    id: 'rule_vancura',
    category: 'rook_endgames',
    lessonId: 'rook_vancura',
    titleTr: 'Vancura Yandan Saldırı',
    titleEn: 'Vancura Lateral Defense',
    mottoTr: 'a6/h6 piyonuna arkadan değil YANDAN saldır!',
    mottoEn: 'Attack the a6/h6 rook pawn from the SIDE!',
    ruleTr: 'Kenar piyonu 6. yataydayken kaleni 6. yatayda (f6/g6) tutup piyona yandan saldır; rakip şah yaklaşınca şah çekip piyonu kopar.',
    ruleEn: 'Keep your rook on the 6th rank attacking the a6 pawn laterally so White’s king never finds shelter.',
    mistakeTr: 'Kenar piyonuna karşı a1’de pasif bekleyip kolayca kaybetmek.',
    mistakeEn: 'Defending passively from the back rank against an a6 rook pawn.',
  },
  {
    id: 'rule_cutoff',
    category: 'rook_endgames',
    lessonId: 'rook_cutoff',
    titleTr: 'Şahı 1 Dikey Kesme',
    titleEn: 'Cutting Off the Enemy King',
    mottoTr: 'Rakip şahı 1 dikey kes, zaferi kilitle!',
    mottoEn: 'Cut off the king by one file to lock in the win!',
    ruleTr: 'Kale oyunsonunda rakip şahın piyonun önüne ulaşmasını tek bir dikey duvarıyla kesmek çoğu zaman 1 piyon fazlayı kolayca kazanca çevirir.',
    ruleEn: 'Cutting the defending king off along an adjacent file is the cleanest way to convert an extra pawn.',
    mistakeTr: 'Rakip şahın terfi karesine yerleşmesine göz yummak.',
    mistakeEn: 'Allowing the defending king to reach the promotion square unchallenged.',
  },
  {
    id: 'rule_king_first',
    category: 'pawn_endgames',
    lessonId: 'pawn_opposition',
    titleTr: 'Önce Şah, Sonra Piyon',
    titleEn: 'King Ahead of the Pawn',
    mottoTr: 'Şah 6. yatayda öndeyse hamle sırası önemsiz!',
    mottoEn: 'King on the 6th ahead of the pawn always wins!',
    ruleTr: 'Piyon oyunsonunda şahın savaşçı bir taştır: piyonu sürmeden önce şahını piyonun önüne geçir ve 6. yatay anahtar karelerine gir.',
    ruleEn: 'Your king is an attacking piece in the endgame: lead with your king and claim the 6th-rank key squares before pushing the pawn.',
    mistakeTr: 'Piyonu erken itip kendi şahını geride bırakmak.',
    mistakeEn: 'Pushing the pawn ahead of your king and surrendering opposition.',
  },
  {
    id: 'rule_square',
    category: 'pawn_endgames',
    lessonId: 'pawn_rule_of_square',
    titleTr: 'Kare Kuralı',
    titleEn: 'Rule of the Square',
    mottoTr: 'Hesap yapma — piyonun karesini çiz!',
    mottoEn: 'Don’t calculate move by move—draw the square!',
    ruleTr: 'Geçer piyondan terfi karesine olan mesafeyi yatay çiz; rakip şah hamle sırasıyla bu hayali karenin içine basabiliyorsa piyonu yakalar.',
    ruleEn: 'Form a square from the pawn to its promotion square: if the enemy king can step inside on its turn, it catches the pawn.',
    mistakeTr: 'Başlangıç karesindeki piyonun 2 kare sıçrama hakkını unutmak.',
    mistakeEn: 'Forgetting the initial two-square pawn advance when drawing the square.',
  },
  {
    id: 'rule_distant_opp',
    category: 'pawn_endgames',
    lessonId: 'pawn_distant_opp',
    titleTr: 'Uzak Opozisyon (Tek Sayı)',
    titleEn: 'Distant Opposition (Odd Number)',
    mottoTr: 'İki şah arasında 1, 3 veya 5 boş kare bırak!',
    mottoEn: 'Leave 1, 3, or 5 empty squares between the kings!',
    ruleTr: 'Aynı hat veya renkte iki şah arasında tek sayıda kare bıraktığında, rakip yaklaştıkça yakın opozisyonu otomatik olarak sen alırsın.',
    ruleEn: 'Maintaining an odd number of squares between kings guarantees close opposition when the kings meet.',
    mistakeTr: 'Çift sayıda kare bırakarak opozisyonu rakibe devretmek.',
    mistakeEn: 'Stepping to an even square distance and handing opposition over.',
  },
  {
    id: 'rule_triangulation',
    category: 'pawn_endgames',
    lessonId: 'pawn_triangulation',
    titleTr: 'Üçgenleme (Zugzwang)',
    titleEn: 'Triangulation (Zugzwang)',
    mottoTr: '3 hamlede geri dön, hamleyi rakibe devret!',
    mottoEn: 'Return in 3 moves to pass the turn!',
    ruleTr: 'Aynı konumu rakibin hamlesiyle görmek istediğinde şahınla 3 karelik üçgen çiz — tek sayıda hamle sırayı değiştirir ve rakibi zugzwanga sokar.',
    ruleEn: 'Walk your king in a 3-square triangle to reach the same position with your opponent to move in zugzwang.',
    mistakeTr: '2 hamle gidip gelerek sırayı değiştireceğini sanmak.',
    mistakeEn: 'Using a 2-move shuttle, which leaves the same player to move.',
  },
  {
    id: 'rule_breakthrough',
    category: 'pawn_endgames',
    lessonId: 'pawn_breakthrough',
    titleTr: 'Piyon Yarma Fedası',
    titleEn: 'Pawn Breakthrough',
    mottoTr: '1 piyon ver, durdurulamaz geçer yarat!',
    mottoEn: 'Sacrifice a pawn to break a locked chain!',
    ruleTr: 'Rakip şah uzaktayken 3’e 3 piyon duvarını ortadan feda ederek parçala; serbest kalan geçer piyon tek başına maçı bitirir.',
    ruleEn: 'When the enemy king is far away, sacrifice in the middle of opposing pawns to launch an unstoppable passer.',
    mistakeTr: 'Eşit piyon görünce feda olasılığını hiç aramamak.',
    mistakeEn: 'Assuming symmetrical pawns cannot be broken tactically.',
  },
  {
    id: 'rule_wrong_bishop',
    category: 'practical',
    lessonId: 'prac_wrong_bishop',
    titleTr: 'Yanlış Renkli Fil & Köşe Patı',
    titleEn: 'Wrong-Color Bishop Corner Draw',
    mottoTr: 'Fil köşeyi görmüyorsa köşeye otur, berabere!',
    mottoEn: 'If the bishop misses the corner, park in it for a draw!',
    ruleTr: 'Kale piyonu (a/h) + terfi köşesinin zıt rengindeki fil asla kazanamaz — savunan şah o köşeye ulaştığı anda oyun beraberedir.',
    ruleEn: 'A rook pawn plus a bishop that doesn’t control the promotion corner cannot win if the defending king reaches that corner.',
    mistakeTr: 'Köşeye koşmak yerine piyonu yan taraftan kovalamak.',
    mistakeEn: 'Chasing the pawn instead of sprinting straight into the safe corner.',
  },
  {
    id: 'rule_good_knight',
    category: 'practical',
    lessonId: 'prac_good_knight',
    titleTr: 'İyi At vs Kötü Fil',
    titleEn: 'Good Knight vs Bad Bishop',
    mottoTr: 'Rakip piyonları kendi filinin renginde kilitle!',
    mottoEn: 'Fix enemy pawns on their own bishop’s color!',
    ruleTr: 'Kapalı piyon zincirinde rakibin piyonları kendi filiyle aynı renkteyse o fil "büyük piyon" olur; atın ve şahın zıt renkli kareleri domine eder.',
    ruleEn: 'Fix the opponent’s pawns on their bishop’s color so your knight and king dominate the opposite color complex.',
    mistakeTr: 'Dominant atını rakibin sıkışık filiyle değişmek.',
    mistakeEn: 'Trading your dominant knight for a passive bad bishop.',
  },
  {
    id: 'rule_opp_bishops',
    category: 'practical',
    lessonId: 'prac_opp_bishops',
    titleTr: 'Zıt Renkli Fil Kalesi',
    titleEn: 'Opposite-Colored Bishop Fortress',
    mottoTr: 'Kendi filinin renginde blokaj kur!',
    mottoEn: 'Build an unbreakable blockade on your bishop’s color!',
    ruleTr: '1 hatta 2 piyon geride olsan bile, şahın ve filinle tek bir renkte blokaj hattı kurduğunda rakibin fili o karelere asla saldıramaz.',
    ruleEn: 'Even two pawns down, a blockade on squares of your own bishop’s color is often an impenetrable fortress.',
    mistakeTr: 'Blokaj hattını terk edip uzak bir piyonun peşine düşmek.',
    mistakeEn: 'Abandoning the color blockade to chase a distant pawn.',
  },
  {
    id: 'rule_queen_mate',
    category: 'basic_mates',
    lessonId: 'mate_kq',
    titleTr: 'Vezir Matında Pat Kalkanı',
    titleEn: 'Queen Mate Anti-Stalemate Rule',
    mottoTr: 'At mesafesi (L) + köşede en az 2 kaçış karesi!',
    mottoEn: 'Knight’s jump + leave 2 squares on the edge!',
    ruleTr: 'Vezirle rakip şahı kenara iterken hep at mesafesinde (L) kal; şah kenara varınca veziri durdur ve matı kendi şahınla tamamla.',
    ruleEn: 'Keep the queen a knight’s jump away until the king hits the edge, then freeze the queen and bring your king to deliver mate.',
    mistakeTr: 'Rakip şah köşedeyken veziri bir kare daha itip pat yapmak.',
    mistakeEn: 'Moving the queen one square too close and stalemating.',
  },
  {
    id: 'rule_underpromo',
    category: 'practical',
    lessonId: 'prac_underpromotion',
    titleTr: 'Pat Korumalı Eksik Terfi',
    titleEn: 'Anti-Stalemate Underpromotion',
    mottoTr: 'Vezir pat yapıyorsa Kale veya At çık!',
    mottoEn: 'If a queen stalemates, promote to a Rook or Knight!',
    ruleTr: 'Terfi ederken rakip şahın yasal hamlesi kalıp kalmadığını kontrol et: kale terfisi patı önler, at terfisi ise anında şah+vezir çatalı atabilir!',
    ruleEn: 'Before auto-queening, check for stalemate—a rook avoids stalemate, and a knight can deliver an instant royal fork!',
    mistakeTr: 'Düşünmeden vezire çıkıp kazanç konumu pat yapmak.',
    mistakeEn: 'Auto-queening into instant stalemate.',
  },
];
