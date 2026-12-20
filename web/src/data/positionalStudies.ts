export interface PositionalPlan {
  uci: string;
  labelTr: string;
  labelEn: string;
  explanationTr: string;
  explanationEn: string;
  /** 2 to 5 legal UCI half-moves illustrating the plan and a typical reply. */
  followUp: string[];
}

export interface PositionalStudy {
  id: string;
  themeTr: string;
  themeEn: string;
  titleTr: string;
  titleEn: string;
  playerColor: 'w' | 'b';
  fen: string;
  situationTr: string;
  situationEn: string;
  questionTr: string;
  questionEn: string;
  avoidNoteTr: string;
  avoidNoteEn: string;
  plans: PositionalPlan[];
}

export const POSITIONAL_STUDIES: PositionalStudy[] = [
  {
    id: 'pos_ruy_center',
    themeTr: 'Merkezi gerilim',
    themeEn: 'Central tension',
    titleTr: 'İspanyol Açılışında Merkez Gerilimi',
    titleEn: 'Central Tension in the Ruy Lopez',
    playerColor: 'b',
    fen: 'r1bq1rk1/4bppp/p2p1n2/npp1p3/3PP3/2P2N1P/PPB2PP1/RNBQR1K1 b - - 0 11',
    situationTr:
      'Klasik İspanyol (Chigorin) konumu. Beyaz d4 ile merkezde gerilim kurdu. Siyahın e5 ve c5 piyonları sağlam; taşlar dengeli gelişmiş durumda.',
    situationEn:
      'A classic Ruy Lopez Chigorin position. White has challenged the center with d4 while Black holds e5 and c5 with balanced development.',
    questionTr:
      'Siyah merkezdeki gerilimi nasıl yönetmeli? İki usta düzeyinde devam yolunu karşılaştır.',
    questionEn:
      'How should Black handle the central tension? Compare two master-level plans.',
    avoidNoteTr:
      'e5 piyonunu korumasız bırakmak veya kanatlarda acele etmek beyazın merkezde alan ve tempo kazanmasına yol açar.',
    avoidNoteEn:
      'Neglecting the e5 anchor or rushing on the flank lets White seize central space with tempo.',
    plans: [
      {
        uci: 'd8c7',
        labelTr: '...Qc7 ile gerilimi koru ve e5’i sağlamlaştır',
        labelEn: '...Qc7 to keep tension and reinforce e5',
        explanationTr:
          'Merkezi hemen çözmeden e5 piyonunu korur, kaleleri bağlar ve c-hattında esnek bir yapı bırakır.',
        explanationEn:
          'Overprotects e5 without surrendering the center early, connects the rooks, and keeps options open on the c-file.',
        followUp: ['b1d2', 'c5d4', 'c3d4', 'f8e8'],
      },
      {
        uci: 'c5d4',
        labelTr: '...cxd4 ile c-hattını erken aç',
        labelEn: '...cxd4 to open the c-file',
        explanationTr:
          'd4 üzerindeki gerginliği çözer ve beyaz cxd4 aldığında c-hattını siyah taşlara (özellikle kale ve at manevralarına) açar.',
        explanationEn:
          'Clarifies the center and opens the c-file for Black’s pieces after cxd4, simplifying counterplay on the queenside.',
        followUp: ['c3d4', 'a5c6', 'b1c3', 'c8b7'],
      },
    ],
  },
  {
    id: 'pos_minority_attack',
    themeTr: 'Azınlık saldırısı',
    themeEn: 'Minority attack',
    titleTr: 'Carlsbad Yapısında İki Büyük Plan',
    titleEn: 'Two Classic Carlsbad Plans',
    playerColor: 'w',
    fen: 'r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/R4RK1 w - - 8 11',
    situationTr:
      'Vezir Gambiti Değişim varyantının ünlü Carlsbad yapısı. İki taraf da gelişimini tamamlamış ve şahlar güvende. Şimdi orta oyun planını belirleme zamanı.',
    situationEn:
      'The famous Carlsbad structure from the Queen’s Gambit Exchange. Both sides are castled and developed; it is time to pick a long-term plan.',
    questionTr:
      'Beyaz bu yapıda klasik azınlık saldırısına mı (Rab1 → b4-b5) hazırlanmalı yoksa merkezden (Rae1 → e4) mi oynamalı?',
    questionEn:
      'Should White prepare the classic queenside minority attack (Rab1 → b4-b5) or central play (Rae1 → e4)?',
    avoidNoteTr:
      'Piyon yapısının işaret ettiği iki ana hattan (vezir kanadı b4-b5 veya merkez e3-e4) kopuk hamleler beyazın uzun vadeli üstünlüğünü azaltır.',
    avoidNoteEn:
      'Moves disconnected from either the b4-b5 minority attack or the e3-e4 central break give away White’s structural initiative.',
    plans: [
      {
        uci: 'a1b1',
        labelTr: 'Rab1 ile azınlık saldırısını hazırla',
        labelEn: 'Rab1 to prepare the minority attack',
        explanationTr:
          'Amaç b4-b5 sürerek siyahın c6 piyonunu zayıflatmak ve uzun vadede vezir kanadında hedef yaratmaktır.',
        explanationEn:
          'Sets up b4-b5 to strike Black’s c6 pawn and create lasting structural targets on the queenside.',
        followUp: ['a7a5', 'a2a3', 'g7g6', 'b2b4'],
      },
      {
        uci: 'a1e1',
        labelTr: 'Rae1 ile merkezi e4 kırışına hazırla',
        labelEn: 'Rae1 to prepare the e4 break',
        explanationTr:
          'e3-e4 sürüşüyle merkezi açmayı ve aktif taş oyunuyla doğrudan şah kanadına yönelmeyi hedefler.',
        explanationEn:
          'Prepares e3-e4 to open the center and mobilize White’s well-placed minor pieces toward the kingside.',
        followUp: ['g7g6', 'f3e5', 'f8e6', 'f2f4'],
      },
    ],
  },
  {
    id: 'pos_prophylaxis_english',
    themeTr: 'Alan ve gelişim',
    themeEn: 'Space vs development',
    titleTr: 'İngiliz Açılışında Vezir Kanadı veya Merkez',
    titleEn: 'Expansion vs Development in the English',
    playerColor: 'w',
    fen: 'r2q1rk1/ppp1bppp/1nn1b3/4p3/8/P1NP1NP1/1P2PPBP/R1BQ1RK1 w - - 1 10',
    situationTr:
      'İngiliz açılışında esnek bir yapı. Siyah b6 atı ve e6 filiyle d5/c4 karelerini kontrol ediyor. Beyazın c1 fili henüz oyunda değil.',
    situationEn:
      'A flexible English Opening setup. Black’s knight on b6 and bishop on e6 monitor c4 and d5. White’s c1 bishop is still waiting on its home square.',
    questionTr:
      'Beyaz vezir kanadında alan mı kazanmalı (b4), yoksa önce gelişimini tamamlayıp c-hattını mı (Be3) kontrol etmeli?',
    questionEn:
      'Should White expand on the queenside with b4 or complete development with Be3 first?',
    avoidNoteTr:
      'Veziri gereksizce erken taşımak veya şah kanadını gevşetmek siyahın ...f5 veya ...Nd4 karşı oyununu güçlendirir.',
    avoidNoteEn:
      'Early queen excursions or loosening the kingside invite strong counterplay with ...Nd4 or ...f5.',
    plans: [
      {
        uci: 'b2b4',
        labelTr: 'b4 ile vezir kanadında alan kazan',
        labelEn: 'b4 to expand on the queenside',
        explanationTr:
          'g2 filinin uzun çaprazını destekler, c5 karesini kontrol eder ve siyahın a-ve-b hatlarını sıkıştırır.',
        explanationEn:
          'Supports the g2 bishop’s diagonal, grabs queenside space, and restricts Black’s minor pieces around c5.',
        followUp: ['f7f6', 'c1b2', 'a7a5', 'b4b5'],
      },
      {
        uci: 'c1e3',
        labelTr: 'Be3 ile gelişimi tamamla ve kaleleri bağla',
        labelEn: 'Be3 to finish development',
        explanationTr:
          'En pasif taşı oyuna sokar, b6 atı ve c5 karesine bakar; ardından Rc1 ve Ne4/b4 fikirlerini esnek tutar.',
        explanationEn:
          'Activates White’s last minor piece, watches c5 and b6, and unites the rooks before committing pawns.',
        followUp: ['f7f5', 'a1c1', 'g8h8', 'b2b4'],
      },
    ],
  },
  {
    id: 'pos_worst_piece_london',
    themeTr: 'Taş etkinliği',
    themeEn: 'Piece activity',
    titleTr: 'London Sisteminde Karakol mu, Gelişim mi?',
    titleEn: 'Outpost vs Safety in the London',
    playerColor: 'w',
    fen: 'r1bq1rk1/p4ppp/1pnbpn2/2pp4/3P4/2PBPNB1/PP1N1PPP/R2QK2R w KQ - 0 9',
    situationTr:
      'Klasik London yapısı. Beyaz sağlam bir piramit kurmuş. Şimdi e5 karesini hemen kullanmak ile şah güvenliğini tamamlamak arasında seçim zamanı.',
    situationEn:
      'A textbook London setup with a sturdy pawn pyramid. White must weigh leaping into the e5 outpost against castling cleanly.',
    questionTr:
      'Hemen merkezi bir karakol mu kurarsın (Ne5) yoksa şah güvenliğini önceler misin (O-O)?',
    questionEn:
      'Will you plant the knight on e5 right away or tuck the king away with O-O first?',
    avoidNoteTr:
      'c4 veya d4 gerginliğini hesapsız bozmak siyahın d6 filiyle ve ...c5 sürüşüyle merkeze hakim olmasına fırsat verir.',
    avoidNoteEn:
      'Releasing central tension carelessly lets Black take over the center with ...c4 or ...e5.',
    plans: [
      {
        uci: 'f3e5',
        labelTr: 'Ne5 ile merkezi karakolu hemen tut',
        labelEn: 'Ne5 to occupy the outpost immediately',
        explanationTr:
          'London sisteminin imza hamlesi. At e5’ten tahtanın iki kanadına baskı kurar ve f4 sürüşünü hazırlar.',
        explanationEn:
          'The signature London thrust: plants a knight on e5 eyeing both flanks and preparing f4 reinforcement.',
        followUp: ['c8b7', 'f2f4', 'c6e7', 'e1g1'],
      },
      {
        uci: 'e1g1',
        labelTr: 'O-O ile şahı güvene al',
        labelEn: 'O-O to secure the king first',
        explanationTr:
          'Şah güvenliğini sağladıktan sonra Re1 ve e4 ya da Ne5 planlarını en doğru anda seçme esnekliği verir.',
        explanationEn:
          'Secures the king and connects the rooks, preserving flexibility between Ne5 and a central e4 break.',
        followUp: ['c8b7', 'f3e5', 'c6e7', 'f2f4'],
      },
    ],
  },
  {
    id: 'pos_bad_bishop_french',
    themeTr: 'Gelişim ve güvenlik',
    themeEn: 'King safety vs counterplay',
    titleTr: 'Fransız İlerleme Yapısında Öncelik',
    titleEn: 'Priority in the French Advance',
    playerColor: 'b',
    fen: 'r1b1k2r/pp3ppp/1qn1p3/3pPn2/1b1P4/1P3N2/PB2BPPP/RN1Q1K1R b kq - 4 10',
    situationTr:
      'Fransız İlerleme varyantından doğan canlı bir pozisyon. Beyazın şahı f1’de rok hakkını kaybetmiş ama siyahın da d4 üzerindeki baskıyı sürdürmesi gerekiyor.',
    situationEn:
      'A lively French Advance middlegame. White’s king lost castling rights on f1; Black needs to coordinate the attack while staying safe.',
    questionTr:
      'Siyah şah güvenliğini tamamlayıp kaleleri mi bağlamalı (O-O), yoksa hemen c8 filini geliştirip değişimlere mi (Bd7) hazırlanmalı?',
    questionEn:
      'Should Black castle immediately (O-O) or develop the bishop with ...Bd7 to prepare queenside rook play?',
    avoidNoteTr:
      'Beyazın g4 ile f5 atını kovalama tehdidi varken şahı ve gelişimi ihmal etmek pozisyonu gereksiz riske sokar.',
    avoidNoteEn:
      'Ignoring king safety and coordination gives White time to unwind with g4 and Kg2.',
    plans: [
      {
        uci: 'e8g8',
        labelTr: 'O-O ile şahı güvene al ve f-hattını açmaya hazırlan',
        labelEn: 'O-O to secure the king',
        explanationTr:
          'Şahı merkezden çıkarır ve ...f6 kırışı için kalesini f8’e yerleştirir. Beyazın h1 kalesi hâlâ sıkışık kalır.',
        explanationEn:
          'Tucks the king safely away and positions the rook on f8 to support future ...f6 breaks while White’s h1 rook stays trapped.',
        followUp: ['g2g4', 'f5e7', 'f1g2', 'f7f6'],
      },
      {
        uci: 'c8d7',
        labelTr: '...Bd7 ile gelişimi tamamla ve c-hattına hazırlan',
        labelEn: '...Bd7 to finish development',
        explanationTr:
          'Klasik Fransız kötü filini devreye alır, kaleleri bağlamaya hazırlar ve ...Rc8 ile vezir kanadı baskısını hızlandırır.',
        explanationEn:
          'Activates the light-squared bishop, prepares to link the rooks, and speeds up pressure along the c-file.',
        followUp: ['g2g4', 'f5e7', 'f1g2', 'e8g8'],
      },
    ],
  },
  {
    id: 'pos_iqp_plan',
    themeTr: 'İzole piyon',
    themeEn: 'Isolated queen pawn',
    titleTr: 'İzole d-Piyonu ile Aktif Oyun',
    titleEn: 'Playing With an Isolated Pawn',
    playerColor: 'b',
    fen: 'r1bqkb1r/pp3ppp/2n2n2/3p4/3N4/2N3P1/PP2PPBP/R1BQ1RK1 b kq - 0 9',
    situationTr:
      'Vezir Gambiti/Tarrasch benzeri açık merkez. Beyazın d4 atı ve g2 fili oldukça etkin; siyahın d5 veya b6/e6 ile taş değişimi veya sağlamlık araması gerekiyor.',
    situationEn:
      'An open central battle where White’s knight on d4 and bishop on g2 exert strong diagonal pressure. Black must contest the center calmly.',
    questionTr:
      'Siyah merkezi nasıl dengelemeli? Taş değişimiyle baskıyı azaltmak mı (...Nxd4), yoksa fil gelişimini tamamlamak mı (...Be7)?',
    questionEn:
      'How should Black neutralize White’s active pieces? Clarify with ...Nxd4 or develop solidly with ...Be7?',
    avoidNoteTr:
      'Gelişim gerideyken acele kanat piyon sürüşleri yapmak beyazın uzun çaprazdaki g2 filini çok tehlikeli hâle getirir.',
    avoidNoteEn:
      'Flank pawn pushes while behind in development supercharge White’s g2 bishop.',
    plans: [
      {
        uci: 'f8e7',
        labelTr: '...Be7 ile gelişimi ve roku hızlandır',
        labelEn: '...Be7 to prioritize development',
        explanationTr:
          'Şah güvenliğini önceler ve kısa roku hazırlar. Beyaz Nxc6 alırsa b-piyonu merkezi güçlendirir.',
        explanationEn:
          'Prepares immediate castling while contesting central pressure; Nxc6 actually reinforces Black’s center after bxc6.',
        followUp: ['b2b3', 'e8g8', 'c1b2', 'f8e8'],
      },
      {
        uci: 'c6d4',
        labelTr: '...Nxd4 ile aktif atı değiştir',
        labelEn: '...Nxd4 to trade off the active knight',
        explanationTr:
          'Merkezi baskıyı sadeleştirir ancak beyazın veziri d4’te merkezileşeceği için gelişimi takip etmek gerekir.',
        explanationEn:
          'Reduces piece tension on the queenside; Black must follow up promptly with ...Be7 and ...O-O.',
        followUp: ['d1d4', 'f8e7', 'f1d1', 'e8g8'],
      },
    ],
  },
  {
    id: 'pos_caro_central',
    themeTr: 'Merkez kontrolü',
    themeEn: 'Central control',
    titleTr: 'Caro-Kann İlerleme: Tutmak mı, Değişmek mi?',
    titleEn: 'Caro-Kann Advance: Hold or Trade?',
    playerColor: 'w',
    fen: 'r2qkb1r/pp2nppp/2n1p3/2ppPb2/3P4/2P2N2/PP2BPPP/RNBQ1RK1 w kq - 1 8',
    situationTr:
      'Caro-Kann İlerleme varyantında kritik kırılma noktası. Siyah ...c5 ile d4 merkezine vurdu; beyaz gerginliği koruyabilir veya hemen çözebilir.',
    situationEn:
      'A classic decision point in the Caro-Kann Advance. Black has struck d4 with ...c5, forcing White to decide how to shape the center.',
    questionTr:
      'Beyaz d4 merkezini koruyarak alan mı tutmalı (Be3), yoksa piyonu alıp açık c-hattıyla mı oynamalı (dxc5)?',
    questionEn:
      'Should White bolster d4 with Be3 or capture on c5 to claim the d4 outpost?',
    avoidNoteTr:
      'd4 piyonunu desteksiz bırakmak siyahın ...cxd4 ve ...Nf5 ile merkezde baskıyı ele geçirmesine neden olur.',
    avoidNoteEn:
      'Leaving d4 under-defended allows ...cxd4 followed by strong pressure on d4 and e5.',
    plans: [
      {
        uci: 'c1e3',
        labelTr: 'Be3 ile d4 merkezini sağlamlaştır',
        labelEn: 'Be3 to reinforce d4',
        explanationTr:
          'Alan üstünlüğünü korur, gelişimi tamamlar ve siyahı ...cxd4 ya da ...c4 kararı vermeye davet eder.',
        explanationEn:
          'Maintains the central space advantage, develops a piece, and invites Black to clarify the queenside pawns.',
        followUp: ['c5d4', 'c3d4', 'f5g6', 'b1c3'],
      },
      {
        uci: 'd4c5',
        labelTr: 'dxc5 ile d4 karakolunu boşalt',
        labelEn: 'dxc5 to free the d4 square',
        explanationTr:
          'Siyah piyonu geri almaya çalışırken beyaz b4 veya Nd4-Nb5 fikirleriyle hızlı taş oyunu elde eder.',
        explanationEn:
          'Clears the d4 outpost for the knight and lets White fight for the initiative with Nd4 and Nbd2/b4.',
        followUp: ['e7g6', 'b2b4', 'f8e7', 'f3d4'],
      },
    ],
  },
  {
    id: 'pos_kid_space',
    themeTr: 'Kanat planı',
    themeEn: 'Flank strategy',
    titleTr: 'Şah Hint Savunmasında İki Saldırı Rotası',
    titleEn: 'Choosing the Attack Route in the KID',
    playerColor: 'w',
    fen: 'r1bq1rk1/ppp1npbp/3p1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 1 9',
    situationTr:
      'Klasik Şah Hint kapalı merkezi. Beyazın vezir kanadında doğal alan avantajı var; siyah ise ...Nd7 veya ...Ne8 ile ...f5 şah kanadı saldırısına hazırlanıyor.',
    situationEn:
      'The locked center of the Classical King’s Indian Defense. White owns queenside space while Black readies the thematic ...f5 kingside attack.',
    questionTr:
      'Hız çok önemli! Beyaz c4-c5 kırışına hazırlanmak için atı mı çekmeli (Ne1), yoksa doğrudan piyonla mı (b4) ilerlemeli?',
    questionEn:
      'Speed matters in opposite-wing races. Reroute the knight with Ne1 or launch queenside play with b4?',
    avoidNoteTr:
      'Kapalı Şah Hint yapısında şah kanadında pasif beklemek siyahın ...f5-f4-g5 fırtınasını rakipsiz başlatmasına izin verir.',
    avoidNoteEn:
      'Passivity in the King’s Indian hands Black a free hand for ...f5, ...f4, and ...g5.',
    plans: [
      {
        uci: 'f3e1',
        labelTr: 'Ne1 ile klasik Nd3-c5 manevrasını başlat',
        labelEn: 'Ne1 to start the classic Nd3-c5 plan',
        explanationTr:
          'Hem c5 kırışını destekler hem de f3 karesini boşaltarak f3 piyonuyla siyahın şah kanadı saldırısını frenleme şansı verir.',
        explanationEn:
          'Reroutes to d3 to back up the c5 break while freeing f3 as a defensive pawn square against ...f5.',
        followUp: ['f6d7', 'c1e3', 'f7f5', 'f2f3'],
      },
      {
        uci: 'b2b4',
        labelTr: 'b4 ile vezir kanadı saldırısını hızlandır',
        labelEn: 'b4 to accelerate the queenside race',
        explanationTr:
          'Doğrudan c4-c5 sürüşünü hazırlar. Beyazın şah kanadı savunmasından çok karşı saldırı hızına dayanan iddialı plandır.',
        explanationEn:
          'The direct Bayonet-style push aiming to open the c-file before Black’s kingside storm lands.',
        followUp: ['a7a5', 'b4a5', 'f6d7', 'c1a3'],
      },
    ],
  },
];
