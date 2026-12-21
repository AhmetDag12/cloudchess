import { Chess } from 'chess.js';
import type { EndgameLesson } from '../data/endgameLessons';
import type { Lang } from '../i18n/language';

const plans: Record<string, [string, string]> = {
  mate_backrank: ['Beyaz şahın ikinci yataya çıkışı kapalı. İlk yatayın tamamını hangi taşınla kontrol edebilirsin?', 'The king cannot escape to the second rank. Which piece can cover the entire first rank?'],
  mate_net: ['Veziri rakip şaha yaklaştırdığında alınabiliyor mu? Şahınla koruduğun kareleri kontrol et.', 'Can the king capture your queen if you bring it closer? Check which squares your king guards.'],
  pawn_sprint: ['Beyaz şahın b1’e kaç adımda varacağını say. Piyonun kaç hamleye ihtiyaç duyuyor?', 'Count the steps from the white king to b1. How many moves does your pawn need?'],
  pawn_corner: ['Kenar piyonunun dış tarafında bir hat yok. Beyaz şah seni köşeden uzaklaştırabilir mi?', 'A rook pawn has no outside file. Can the white king force you away from the corner?'],
  prac_wrong_bishop: ['Terfi karesinin rengiyle filin bulunduğu karenin rengini karşılaştır. Şahın hangi karede güvende?', 'Compare the color of the promotion square with the bishop’s square. Where is your king safe?'],
  prac_underpromotion: ['Terfi hamlen şah çekiyor mu? Çekmiyorsa her terfi seçeneğinden sonra siyah şahın karelerini say.', 'Does promotion give check? If it does not, count the king’s legal squares after each promotion.'],
  mate_kq: ['Veziri oynatmadan önce rakip şahın kaçış karelerini say. Şahın yaklaşırken rakibe bir hamle bırak.', 'Count the king’s escape squares before moving the queen. Leave one free while your king approaches.'],
  mate_kr: ['Kalenin kestiği hattı koru. Şahınla yaklaşırken rakip şahın kaleye saldırabileceği kareleri kontrol et.', 'Keep the rook’s barrier intact. As your king approaches, watch for squares where the enemy king could attack your rook.'],
  mate_krr: ['Şah bir kaleye yaklaştığında onu aynı yatayın uzak ucuna taşı. Diğer kale kaçış yolunu tutmalı.', 'When the king approaches a rook, slide it to the far end of its rank. The other rook should still cut off the escape route.'],
  mate_kbb: ['Filler komşu çaprazları tuttuğunda şahınla bir adım yaklaş. Rakip şahın aradan sızabileceği boşluk var mı?', 'Once the bishops cover adjacent diagonals, bring your king a step closer. Can the defending king slip through a gap?'],
  pawn_opposition: ['Şahlar arasında bir kare bırakıp hamleyi rakibe ver. Rakip çekildiğinde hangi yandan geçebilirsin?', 'Leave one square between the kings with your opponent to move. Which side can you enter when their king steps aside?'],
  pawn_key_squares: ['Şahın piyonun önünde kalmalı. Piyonu sürmeden önce rakip şahın terfi karesine ulaşabileceği yolu hesapla.', 'Keep your king ahead of the pawn. Before pushing, trace the defending king’s route to the promotion square.'],
  pawn_rule_of_square: ['Terfiye kaç sürüş kaldı? Aynı sayıda hamleyle rakip şahın ulaşabileceği en yakın kareyi bul.', 'Count the pushes to promotion. Find the closest square the enemy king can reach in that many moves.'],
  pawn_zugzwang: ['Rakip şah piyonunu korumak zorunda. Kendi piyonunu savunurken rakip piyona yandan yaklaşabilir misin?', 'The enemy king must defend its pawn. Can you attack from the side while protecting your own pawn?'],
  rook_lucena: ['Şahını çıkaracağın kareyi seç. Rakip arkadan şah çekerse kalen hangi karede araya girebilir?', 'Choose an exit square for your king. If the enemy rook checks from behind, where can your rook interpose?'],
  rook_philidor: ['Beyaz piyon ilerleyince şahı arkadan gelecek şahlardan saklanabilir mi? Kaleni arkaya geçirmenin zamanını buna göre seç.', 'Once the pawn advances, can the white king hide from checks? Use that to decide when to move your rook behind it.'],
  rook_cutoff: ['Önce korumasız kaleleri kontrol et. Kale değişiminden sonra hangi şah piyona daha yakın kalır?', 'Look for undefended rooks first. Which king would be closer to the pawn after a rook trade?'],
  rook_behind_pawn: ['Piyon ilerledikçe arkadaki kalenin alanı genişler. Şahınla piyonun önündeki kareyi destekle.', 'Each pawn push gives the rook behind it more space. Use your king to support the square ahead of the pawn.'],
  prac_q_vs_p: ['Rakip şah kendi piyonunun önüne geçtiğinde terfiyi bir hamle engeller. Bu zamanı şahını yaklaştırmak için kullan.', 'When the enemy king blocks its own pawn, promotion has to wait a move. Use that tempo to bring your king closer.'],
  prac_opp_bishops: ['Rakip filin ulaşamadığı renkte bir blokaj karesi bul. Piyonu durdurmak için şah ve fil görev paylaşabilir.', 'Find a blockading square the attacking bishop cannot reach. Divide the work of stopping the pawn between your king and bishop.'],
  prac_knight_endgame: ['At şahlarını ve çatalları say. Piyonu sürdüğünde rakip at aynı anda hem şahına hem piyona saldırabilir mi?', 'Check for knight forks. After a pawn push, can the enemy knight attack both your king and the pawn?'],
  prac_bishop_endgame: ['Filler aynı çaprazda. Değişimden sonra rakip şahın uzak geçer piyona yetişip yetişemeyeceğini hesapla.', 'The bishops share a diagonal. After an exchange, can the enemy king catch the outside passer?'],
  mate_knb_corner: ['h8 köşesi koyu renkli ve filinle uyumlu. Siyah şahın f8’e kaçışını kesip atınla son kareleri daraltabilir misin?', 'The h8 corner matches your dark-squared bishop. Can you seal off f8 and tighten the net with your knight?'],
  pawn_distant_opp: ['Piyonu hemen sürmek yerine şahını öne çıkar. Hangi kareye gidersen siyah şahın karşısında üstünlüğü korursun?', 'Lead with your king instead of pushing the pawn early. Which square lets you keep control over the key squares ahead?'],
  pawn_triangulation: ['Doğrudan e5’e gitmek rakibe Şe7 ile opozisyon verir. Yandan dolaşarak siyah şahı c6 savunmasında sıkıştırabilir misin?', 'Stepping directly to e5 gives Black opposition with Ke7. Can you outflank from the side to force Black back?'],
  pawn_breakthrough: ['Siyah şah çok uzakta ama piyonların kilitli görünüyor. Hangi feda hamlesi rakibin her iki alışına karşı geçer açar?', 'The black king is far away, yet the pawns look blocked. Which sacrifice creates a runner against either capture?'],
  rook_vancura: ['Kalenle beyaz şaha yandan şah çekip ardından a6 piyonuna yan hattan baskı kurabilir misin? Şahın g7’de güvende.', 'Can you check the white king from the side and then attack the a6 pawn laterally while your king stays safe on g7?'],
  rook_short_side: ['e6 piyonunun kısa tarafında şahın, uzun tarafında kalen var. Kaleni yan şahlara hazırlarken şahını hangi bölgede tutmalısın?', 'Your king stands on the short side of the e6 pawn and your rook on the long side. How do you prepare lateral checks?'],
  prac_fortress_qr: ['Vezir tek başına bu kaleyi yıkamaz; beyaz şahın sızmasını engellemelisin. Piyon ve kaleyi birbirine bağlı tutan hamle hangisi?', 'The queen cannot break this fortress alone as long as the white king stays out. Which move keeps rook and pawn linked?'],
  prac_good_knight: ['Siyah fil kendi e6 piyonuyla kısıtlı. Koyu kareleri kontrol ederken geçer c-piyonunu ve at manevrasını nasıl birleştirirsin?', 'The black bishop is restricted by its own e6 pawn. How can you combine dark-square control with advancing the c-pawn?'],
};

export function lessonGuide(lesson: EndgameLesson, fen: string, lang: Lang, completed: boolean) {
  const en = lang === 'en';
  const board = new Chess(fen);
  if (lesson.line) {
    if (completed) {
      if (board.isCheckmate()) return en ? 'Checkmate. Which piece covered the last escape square?' : 'Mat. Son kaçış karesini hangi taş kapattı?';
      if (board.isDraw()) return analysisGuide(fen,lang);
      return en ? 'Replay the line without hints. What would change if the opponent chose a different reply?' : 'Seriyi ipucusuz tekrar oyna. Rakip farklı bir cevap verse planın nasıl değişirdi?';
    }
    if (fen !== lesson.fen) {
      if (board.isCheck()) return en ? 'You are in check. Compare capturing, blocking and moving your king.' : 'Şah çekildi. Taşı almayı, araya girmeyi ve şahını kaçırmayı karşılaştır.';
      return lesson.goal === 'draw'
        ? en ? 'Can you trade into a draw? Check the pawn race before exchanging.' : 'Taş değişimi beraberliğe götürür mü? Değişmeden önce piyon yarışını hesapla.'
        : en ? 'What did the last move leave undefended? Check for stalemate before taking material.' : 'Son hamle neyi savunmasız bıraktı? Taş almadan önce pat ihtimalini kontrol et.';
    }
    const king = board.board().flat().find(p => p?.type === 'k' && p.color === lesson.playerColor)?.square;
    return en ? `${lesson.titleEn} · Your king starts on ${king}. ${lesson.hintEn}`
      : `${lesson.titleTr} · Şahın ${king} karesinde. ${lesson.hintTr}`;
  }
  if (completed) return lesson.goal === 'draw'
    ? en ? 'Replay without hints. Which square did you have to protect to stop the pawn?' : 'İpucu olmadan tekrar dene. Piyonu durdurmak için hangi kareyi koruman gerekti?'
    : en ? 'Try again without the arrow. Before each move, predict the strongest defense.' : 'Bu kez ok olmadan dene. Her hamleden önce en güçlü savunmayı tahmin et.';
  if (board.isStalemate()) return en ? 'Stalemate. The king is safe but has no legal move. Undo and leave an escape square until you can give checkmate.' : 'Pat oldu. Rakip şah tehdit altında değil ama yasal hamlesi yok. Geri al ve mat edene kadar bir kaçış karesi bırak.';
  if (board.isGameOver()) return analysisGuide(fen, lang);
  if (board.isCheck()) return analysisGuide(fen, lang);
  if (fen !== lesson.fen) {
    const pieces = board.board().flat().filter(p => p && p.type !== 'k');
    if (pieces.length === 1 && pieces[0]?.type === 'q') return plans.mate_kq[en ? 1 : 0];
    if (pieces.length === 1 && pieces[0]?.type === 'r') return plans.mate_kr[en ? 1 : 0];
    if (pieces.every(p => p?.type === 'p')) return plans.pawn_rule_of_square[en ? 1 : 0];
  }
  return plans[lesson.id]?.[en ? 1 : 0];
}

export function analysisGuide(fen: string, lang: Lang, score?: { mate?: number; cp?: number }) {
  const en = lang === 'en';
  const board = new Chess(fen);
  const side = board.turn() === 'w' ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah');
  if (board.isCheckmate()) return en ? `${side} is checkmated. Go back one move and find which escape squares were covered.` : `${side} mat oldu. Bir hamle geri dön ve hangi kaçış karelerinin kapandığını bul.`;
  if (board.isStalemate()) return en ? 'Stalemate. The side to move has no legal move and is not in check. The game is drawn.' : 'Pat. Sıradaki oyuncunun yasal hamlesi yok ve şahı tehdit altında değil. Oyun berabere.';
  if (board.isInsufficientMaterial()) return en ? 'Neither side has enough material to give mate. Go back to the last exchange.' : 'İki tarafın da mat için yeterli taşı yok. Son taş değişimine geri dön.';
  if (board.isDrawByFiftyMoves()) return en ? 'Fifty moves have passed without a pawn move or capture. A draw can be claimed.' : 'Piyon sürülmeden ve taş alınmadan 50 hamle geçti. Beraberlik talep edilebilir.';
  if (board.isCheck()) return en ? `${side} is in check. Can you take the attacker, block the check or move the king?` : `${side} şah altında. Saldıran taşı alabilir, araya girebilir veya şahı kaçırabilir misin?`;
  if (score?.mate) return en ? 'The engine sees a forced mate. Test the defender’s longest escape line before looking at the solution.' : 'Motor zorunlu mat görüyor. Çözüme bakmadan önce savunmanın matı en çok geciktiren yolunu bul.';
  if (board.board().flat().filter(Boolean).length <= 7) return en ? 'Count the moves each king needs to reach the critical square. Does moving first help?' : 'İki şahın da kritik kareye kaç hamlede ulaşacağını say. İlk hamleyi yapmak avantaj mı?';
  if (score?.cp !== undefined && Math.abs(score.cp) >= 200) {
    const ahead = score.cp > 0 ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah');
    return en ? `${ahead} has the advantage. Compare a trade with keeping the pieces on. Which line gives the defender less counterplay?` : `${ahead} üstün. Taş değişimini taşları tahtada tutmakla karşılaştır. Hangi yol rakibe daha az karşı oyun veriyor?`;
  }
  if (board.moveNumber() <= 10) return en ? 'Find an undeveloped piece. Can it join the fight for the center while helping your king castle?' : 'Gelişmemiş bir taş bul. Bu taş hem merkeze baskı yapıp hem de rok yolunu açabilir mi?';
  return en ? 'What is your opponent threatening? Compare two candidate moves against their strongest check or capture.' : 'Rakip ne tehdit ediyor? İki aday hamleyi rakibin en güçlü şah çekişine veya taş alışına karşı dene.';
}
