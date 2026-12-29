import { Chess } from 'chess.js';

export const middlegamePrompts: Record<string, [string, string]> = {
  fork: [
    'Şahı ve ağır taşları işaretle. Hangilerine tek hamlede aynı taşla saldırabilirsin?',
    'Locate the king, queen and rooks. Which two can you attack with the same piece?',
  ],
  pin: [
    'Savunucu yerinden ayrılsa arkasında hangi taş kalır? Açmazdaki taşa bir saldırgan daha getirebilir misin?',
    'If the defender moved, which piece would it expose? Can you add another attacker to the pin?',
  ],
  skewer: [
    'Aynı hat üzerindeki iki hedeften daha değerli olanı uzaklaşmaya zorla. Arkadakini güvenle alabilir misin?',
    'Force the more valuable of two aligned targets to move. Can you safely take the piece behind it?',
  ],
  discoveredAttack: [
    'Kendi taşlarından hangisi bir kale, fil ya da vezirinin önünde duruyor? Çekilirken ikinci bir tehdit yaratabilir mi?',
    'Which of your pieces blocks a rook, bishop or queen? Can it make a second threat as it moves away?',
  ],
  intermezzo: [
    'Hemen geri almak zorunda mısın? Önce rakibi yanıt vermeye zorlayan bir hamle ara.',
    'Do you need to recapture immediately? Look for a forcing move you can insert first.',
  ],
  sacrifice: [
    'Taşı verdikten sonraki konumu gözünde kur. Rakip fedayı kabul etmezse ne değişir?',
    'Visualize the position after giving up material. What changes if the opponent declines?',
  ],
  deflection: [
    'Hedefi koruyan tek taşı bul. Onu başka bir tehditle görevinden uzaklaştırabilir misin?',
    'Find the only piece guarding your target. Can another threat draw it away?',
  ],
  attraction: [
    'Rakip taşı hangi kareye çekersen bir sonraki şah veya çatal işe yarar?',
    'Where would you need to lure the enemy piece for a check or fork to work?',
  ],
  capturingDefender: [
    'Almak istediğin taşı kim koruyor? Savunucuyu önce almak değişimin sonucunu nasıl etkiler?',
    'What guards your target? How does the exchange change if you capture that defender first?',
  ],
  interference: [
    'Savunucu ile koruduğu taşın arasından geçen hattı izle. O hattı hangi karede kesebilirsin?',
    'Trace the line from the defender to its target. On which square can you block it?',
  ],
  clearance: [
    'Saldırın için gereken kareyi ya da hattı kendi hangi taşın kapatıyor? Onu tehditle boşaltmayı dene.',
    'Which friendly piece occupies a square or line you need? Try clearing it with tempo.',
  ],
  quietMove: [
    'Bütün şah çekişleri sonuçsuzsa rakibin kaçış karelerine bak. Sessiz bir hamleyle hangilerini kapatabilirsin?',
    'If the checks fall short, look at the escape squares. Which can a quiet move take away?',
  ],
  defensiveMove: [
    'Sıra rakipte olsa ilk tehdidi ne olurdu? Kaçışı, araya girmeyi ve karşı tehdidi ayrı ayrı hesapla.',
    'If your opponent moved now, what would they threaten? Compare retreat, blocking and counterattack.',
  ],
  kingsideAttack: [
    'Şahın önündeki piyonlara ve kaçış karelerine bak. Saldırına hangi taşı en hızlı katabilirsin?',
    'Inspect the pawn shield and flight squares. Which piece can join the attack fastest?',
  ],
  trappedPiece: [
    'Sıkışan taşın gidebileceği her kareyi say. Şah çekerek kurtulma şansı var mı?',
    'Count every destination of the trapped piece. Could it escape with check?',
  ],
  doubleCheck: [
    'Bir taşın hamlesi hem kendiyle hem arkasındaki taşla şah çekebilir mi? Çifte şahta sadece şah hareket edebilir.',
    'Can one move give check with two pieces? Double check can only be answered by moving the king.',
  ],
};

// Show verifiable facts for the actual position while stepping through the line.
// No engine evaluation or claims that a specific reply is forced unless unique.
export function explainMiddlegamePly(fen: string, uci: string, en: boolean) {
  const board = new Chess(fen);
  const m = board.move(uci);
  if (board.isCheckmate())
    return en
      ? 'Checkmate. There is no legal reply to this check.'
      : 'Mat. Bu şah çekişine karşı yasal yanıt yok.';
  const replies = board.moves({ verbose: true });
  if (board.isCheck()) {
    if (replies.length === 1)
      return en
        ? `Only ${replies[0].san} gets out of check.`
        : `Şahtan kurtulmanın tek yolu ${replies[0].san}.`;
    return en
      ? `There are ${replies.length} legal replies to this check. Compare them before continuing.`
      : `Bu şah çekişine ${replies.length} yasal yanıt var. Devam etmeden önce seçenekleri karşılaştır.`;
  }
  const targets = board
    .board()
    .flat()
    .filter((p) => p && p.color === board.turn() && board.attackers(p.square, m.color).includes(m.to))
    .map((p) => p!.square);
  if (targets.length >= 2)
    return en
      ? `The piece on ${m.to} attacks several targets → ${targets.join(', ')}. Which are defended?`
      : `${m.to} üzerindeki taş aynı anda şu karelere saldırıyor → ${targets.join(', ')}. Hangileri korunuyor?`;
  if (m.captured) {
    const recaptures = replies.filter((r) => r.to === m.to && r.captured).map((r) => r.san);
    if (recaptures.length)
      return en
        ? `Possible recaptures on ${m.to} → ${recaptures.join(', ')}. Is there a stronger intermediate move?`
        : `${m.to} karesinde olası geri alışlar → ${recaptures.join(', ')}. Daha güçlü bir ara hamle var mı?`;
    return en
      ? `No immediate recapture on ${m.to} is legal. Check for counterplay elsewhere.`
      : `${m.to} karesinde hemen geri almak mümkün değil. Başka bir yerde karşı tehdit var mı?`;
  }
  if (targets.length)
    return en
      ? `From ${m.to} the piece attacks ${targets[0]}. Can the target move with tempo?`
      : `${m.to} üzerindeki taş ${targets[0]} karesine saldırıyor. Hedefteki taş tehditle kaçabilir mi?`;
  return en
    ? `Now that ${m.from} is free, which lines have opened? What does ${m.to} control?`
    : `${m.from} boşalınca hangi hatlar açıldı? ${m.to} üzerindeki taş hangi kareleri tutuyor?`;
}

// Hand-annotated positions. The SAN in each note is checked against the shipped
// puzzle so an archive refresh cannot silently change the lesson.
export const middlegameExamples: Record<
  string,
  { id: string; bucket: string; line: string; tr: string; en: string }
> = {
  fork: {
    id: '0IEiO',
    bucket: 'b0',
    line: 'Na2+ Kb1 Nxb4',
    tr: 'Atı kenara götürmenin bir nedeni var. a2’den hem c1’deki şaha hem b4’teki kaleye saldırıyor. Beyaz şahını kurtarırken kale kaçamıyor.',
    en: 'Why put a knight on the rim? From a2 it attacks the king on c1 and rook on b4. White spends a move saving the king, so the rook has no time to escape.',
  },
  pin: {
    id: '14NRA',
    bucket: 'b0',
    line: 'Ng5+ Kg7 Nxf7',
    tr: 'g5’i h6 piyonu tutuyor gibi görünüyor. Piyonu zihninde kaldır. h1’deki vezir h7’deki şaha bakıyor. Piyon atı alamadığı için g5’ten şah çekip f7’deki veziri kazanabilirsin.',
    en: 'The h6 pawn appears to guard g5. Remove it in your mind. The queen on h1 would check the king on h7. The pawn cannot capture, so the knight can check from g5 and take the queen on f7.',
  },
  skewer: {
    id: '0dez6',
    bucket: 'b0',
    line: 'Qxa8+ Ke7 Qxh8',
    tr: 'a8’de ilk kaleyi alınca bakışını sekizinci yatayda gezdir. e8’deki şah çekilince arkasındaki h8 kalesi de vezirin menziline giriyor.',
    en: 'After taking the first rook on a8, scan the eighth rank. When the king leaves e8, the queen can see the second rook on h8.',
  },
  discoveredAttack: {
    id: '0LY9k',
    bucket: 'b0',
    line: 'Nc3+ bxc3 Rxd1+ Rxd1 Rxd1+',
    tr: 'd5’teki at kendi kalelerinin yolunu kapatıyor. Şah çekerek çekildiğinde Beyaz d1’deki kaleyi kaçıracak zaman bulamıyor. d7’deki kaleyi d8’deki destekliyor.',
    en: 'The knight on d5 blocks its own rooks. Moving it with check denies White time to save the rook on d1. The rook on d8 backs up the first capture from d7.',
  },
  intermezzo: {
    id: '0MSMN',
    bucket: 'b2',
    line: 'Rxe8 Rxe8 Nxc4',
    tr: 'Hemen Nxc4 oynarsan Rxe1+ Kxg2 sonrasında kaleni kaybedersin. Önce e8’de kaleleri değiş. Siyah geri aldığında c4’teki fil hâlâ atın menzilinde.',
    en: 'An immediate Nxc4 loses your rook after Rxe1+ Kxg2. Trade rooks on e8 first. When Black recaptures, the bishop on c4 is still within reach.',
  },
  sacrifice: {
    id: '0JxkB',
    bucket: 'b1',
    line: 'Nf6+ gxf6 Bxh7+ Kxh7 Qxd5',
    tr: 'd2’deki vezirle d5’teki vezir arasını d3’teki fil kapatıyor. Fil h7’ye gitmek için e4’teki atın çekilmesini bekliyor. Atı şah çekerek ver. Ardından fil de şah çekerek hattı açıyor. İki hafif taş karşılığında vezir ve piyon alıyorsun.',
    en: 'Your bishop on d3 blocks the queens on d2 and d5. That bishop needs the knight on e4 to move before it can reach h7. Give up the knight with check. The bishop then clears the file with another check. Two minor pieces buy a queen and a pawn.',
  },
  deflection: {
    id: '1TcKI',
    bucket: 'b0',
    line: 'Nxf6+ Nxf6 Kxe5',
    tr: 'Şah e5’teki kaleyi hemen alamaz. d7’deki at o kareyi koruyor. f6’da şah çekince örnekte at geri alıyor ve artık e5’i kontrol etmiyor.',
    en: 'Your king cannot take the rook on e5 yet. The knight on d7 guards it. In this line the knight answers the check by recapturing on f6 and abandons e5.',
  },
  attraction: {
    id: '13eyg',
    bucket: 'b0',
    line: 'Rxd1+ Kxd1 Nf2+ Ke2 Nxh1',
    tr: 'At f2’den h1’i tutuyor ama e1’e şah çekemiyor. Önce d1’de kale değişimiyle şahı d1’e çek. Şimdi aynı at hamlesi hem şah çekiyor hem h1’deki kaleye saldırıyor.',
    en: 'A knight on f2 attacks h1 but cannot check a king on e1. Trade rooks on d1 to lure the king there. Now the same knight move checks and attacks the rook on h1.',
  },
  capturingDefender: {
    id: '1VKXL',
    bucket: 'b0',
    line: 'Nxe5 Qxe5 Bxg4',
    tr: 'f3’teki at hem kendi filinin önünü kapatıyor hem de g4’ü koruyan e5 atını alabiliyor. Tek hamleyle yolu açıp savunucuyu kaldırıyorsun. Vezir e5’e gelince g4’teki fil korumasız.',
    en: 'Your knight on f3 blocks your bishop and can capture the knight on e5 that guards g4. One move clears the diagonal and removes the defender. After the queen recaptures on e5 the bishop on g4 is loose.',
  },
  interference: {
    id: '0rfoh',
    bucket: 'b0',
    line: 'e6+ Kg8 Qxg4',
    tr: 'c8’deki vezir g4’teki fili d7–e6–f5 üzerinden koruyor. Piyon e6’ya gelince bu bağı keserken d4’teki filin h8’e şah çekmesini de sağlıyor.',
    en: 'The queen on c8 guards the bishop on g4 via d7, e6 and f5. The pawn blocks that diagonal on e6 and simultaneously uncovers a check from the bishop on d4 to h8.',
  },
  clearance: {
    id: '1r00F',
    bucket: 'b0',
    line: 'Bxd7+ Rxd7 Rb8+',
    tr: 'b1’deki kalenin b8’e ulaşmasını kendi filin engelliyor. Fil d7’de şah çekerek yolu açıyor. Siyah kalesiyle geri alınca d8 de boşalıyor ve b8’den şah çekebiliyorsun.',
    en: 'Your bishop blocks the rook’s path from b1 to b8. It clears the file with check on d7. When Black recaptures with the rook, d8 is empty too, so the check from b8 works.',
  },
  quietMove: {
    id: '0cqCF',
    bucket: 'b3',
    line: 'Bg2 Rxg2 Qh1+ Kf2 Qxg2+',
    tr: 'h5’teki vezirin h1’e yolu h3’teki kendi filin yüzünden kapalı. Fil g2’ye sessizce geçince hem yol açılıyor hem de onu alan kale vezirin sonraki şah çekişine hedef oluyor.',
    en: 'Your own bishop on h3 blocks the queen’s route from h5 to h1. Moving it quietly to g2 opens the file. The rook that captures it becomes the target of the next queen check after Kf2.',
  },
  defensiveMove: {
    id: '0fwC8',
    bucket: 'b5',
    line: 'Kxg2 Qxe4+ Kh2',
    tr: 'Kaleyi almadan önce Siyahın e4’ten çekeceği şahı hesapla. Vezir e4–f3–g2–h1 çaprazını tutuyor. h2 bu çizginin dışında kaldığı için şahın güvenli bir çıkışı var.',
    en: 'Before accepting the rook, calculate the check from e4. The queen controls the e4–f3–g2–h1 diagonal. The king has a safe exit on h2, one square off that line.',
  },
  kingsideAttack: {
    id: '0IvTE',
    bucket: 'b0',
    line: 'Bxh7+ Kxh7 Qxd4',
    tr: 'Rakip vezir d4’te. Kendi vezirinin önünü kapatan fili şah çekerek h7’ye gönder. Siyah şahıyla geri alırken d hattı açılmış oluyor ve sıra yeniden sende.',
    en: 'The enemy queen sits on d4. Send the bishop that blocks your own queen to h7 with check. As Black recaptures with the king the d-file is open and it is your turn again.',
  },
  trappedPiece: {
    id: '0zho9',
    bucket: 'b0',
    line: 'c4 Qxb2 Rxb2',
    tr: 'c3’teki piyon ilerleyince b2’deki fil e5’teki vezire saldırıyor. Vezir fille aynı çaprazdan kaçmaya çalışırsa b1’deki kale b2’yi koruyor. Saldırganı almak da veziri kurtarmıyor.',
    en: 'Moving the c3 pawn uncovers an attack by the bishop on b2 against the queen on e5. The rook on b1 guards b2. Even capturing the attacking bishop cannot save the queen.',
  },
  doubleCheck: {
    id: '0mfI7',
    bucket: 'b0',
    line: 'Ng6+ Kf7 Nxh8+',
    tr: 'İlk şahta yalnız at saldırıyor. Şah f7’ye gelince at h8’deki kaleyi alıp g6’yı boşaltıyor. Şimdi hem h8’deki at hem h5’teki fil f7’ye bakıyor. Savunma için şah oynamalı.',
    en: 'Only the knight gives the first check. Once the king reaches f7, the knight takes the rook on h8 and clears g6. Both the knight on h8 and bishop on h5 now attack f7. The king must move.',
  },
};
