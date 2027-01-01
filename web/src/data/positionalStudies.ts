export interface PositionalPlan {
  uci: string;
  labelTr: string;
  labelEn: string;
  explanationTr: string;
  explanationEn: string;
  /** 2 to 5 legal UCI half-moves illustrating the plan and a typical reply. */
  followUp: string[];
}

import type { PositionalCategory } from '../utils/positionalFilter';

export type PositionalDifficulty = 'core' | 'intermediate' | 'advanced';

export interface PositionalAnnotation {
  orig: string;
  dest?: string;
  brush: 'green' | 'yellow' | 'blue' | 'red';
}

export interface PositionalStudy {
  id: string;
  category: PositionalCategory;
  difficulty: PositionalDifficulty;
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
  annotations?: PositionalAnnotation[];
}

export const POSITIONAL_STUDIES: PositionalStudy[] = [
  {
    id: 'pos_ruy_center',
    category: 'structure',
    difficulty: 'core',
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
    annotations: [
      { orig: 'e5', brush: 'yellow' },
      { orig: 'c5', dest: 'd4', brush: 'blue' },
    ],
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
    category: 'structure',
    difficulty: 'intermediate',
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
    annotations: [
      { orig: 'b2', dest: 'b5', brush: 'blue' },
      { orig: 'c6', brush: 'red' },
      { orig: 'e3', dest: 'e4', brush: 'yellow' },
    ],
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
    category: 'pieces',
    difficulty: 'core',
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
    annotations: [
      { orig: 'd5', brush: 'yellow' },
      { orig: 'b7', dest: 'b5', brush: 'red' },
      { orig: 'a2', dest: 'a4', brush: 'blue' },
    ],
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
    category: 'pieces',
    difficulty: 'core',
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
    annotations: [
      { orig: 'e5', brush: 'yellow' },
      { orig: 'b1', dest: 'd2', brush: 'blue' },
      { orig: 'd3', dest: 'h7', brush: 'green' },
    ],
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
    category: 'attack',
    difficulty: 'intermediate',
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
    annotations: [
      { orig: 'c8', brush: 'red' },
      { orig: 'd4', brush: 'yellow' },
      { orig: 'c5', dest: 'd4', brush: 'blue' },
    ],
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
    category: 'structure',
    difficulty: 'intermediate',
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
    annotations: [
      { orig: 'd4', brush: 'yellow' },
      { orig: 'd4', dest: 'd5', brush: 'blue' },
      { orig: 'e5', brush: 'green' },
    ],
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
    category: 'structure',
    difficulty: 'core',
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
    annotations: [
      { orig: 'd5', brush: 'yellow' },
      { orig: 'c5', dest: 'd4', brush: 'blue' },
      { orig: 'e6', brush: 'green' },
    ],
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
    category: 'attack',
    difficulty: 'intermediate',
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
    annotations: [
      { orig: 'c4', dest: 'c5', brush: 'blue' },
      { orig: 'f7', dest: 'f5', brush: 'red' },
      { orig: 'd6', brush: 'yellow' },
    ],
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
  {
    id: 'pos_weak_color_complex',
    category: 'structure',
    difficulty: 'intermediate',
    themeTr: 'Renk kompleksi',
    themeEn: 'Color complex',
    titleTr: 'Dragon Yapısında Koyu Karelere Baskı',
    titleEn: 'Dark-Square Pressure in the Dragon',
    playerColor: 'w',
    fen: 'r1bq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPPQ2PP/R3KB1R w KQ - 3 9',
    situationTr:
      'Sicilya Dragon yapısında beyaz f3 ve Be3/Qd2 dizilişiyle h6 kırışına hazırlanıyor. Siyahın g7 fili şah kanadının en kritik savunucusu.',
    situationEn:
      'In this Sicilian Dragon structure, White is lining up Be3 and Qd2 behind f3. Black’s dark-squared bishop on g7 is the keystone of the kingside shield.',
    questionTr:
      'Önce c4 ile merkezi mi sıkıştırırsın (Bc4), yoksa doğrudan ters kanat rokuna mı geçersin (O-O-O)?',
    questionEn:
      'Will you clamp the center with Bc4 first or commit to opposite-side castling with O-O-O?',
    avoidNoteTr:
      'Dragon’da yavaş kanat hamleleri siyahın ...d5 veya ...Rc8 karşı oyununu zamanında yetiştirmesine fırsat verir.',
    avoidNoteEn:
      'Slow moves against the Dragon hand Black a free hand for ...d5 or ...Rc8 counterplay.',
    annotations: [
      { orig: 'f6', brush: 'red' },
      { orig: 'h6', brush: 'red' },
      { orig: 'g7', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'f1c4',
        labelTr: 'Bc4 ile d5 karesini kontrol et ve gelişimi tamamla',
        labelEn: 'Bc4 to clamp d5 and finish development',
        explanationTr:
          'Hem ...d5 kırışını frenler hem de f7’ye baskı kurarak siyahı ...Bd7 ve ...Rc8 kurulumuna zorlar.',
        explanationEn:
          'Controls the d5 break and eyes f7 while keeping options open between O-O-O and rapid h4-h5 expansion.',
        followUp: ['c8d7', 'e1c1', 'a8c8', 'c4b3'],
      },
      {
        uci: 'e1c1',
        labelTr: 'O-O-O ile kaleyi d-hattına indir',
        labelEn: 'O-O-O to activate the rook on the d-file',
        explanationTr:
          'Doğrudan d-hattı baskısını başlatır ve f1 filinin yerini esnek tutar. ...d5 kırışı taktik hesap gerektirir.',
        explanationEn:
          'Immediately contests the d-file and leaves the f1 bishop flexible; ...d5 must be met accurately.',
        followUp: ['d6d5', 'e4d5', 'f6d5', 'd4c6'],
      },
    ],
  },
  {
    id: 'pos_closed_center_flank',
    category: 'attack',
    difficulty: 'intermediate',
    themeTr: 'Kapalı merkez',
    themeEn: 'Closed center',
    titleTr: 'Fransız İlerleme: Aktif Fil mi, Sağlamlık mı?',
    titleEn: 'French Advance: Active Bishop or Solidity?',
    playerColor: 'w',
    fen: 'r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 3 6',
    situationTr:
      'Fransız İlerleme varyantında siyah ...Qb6 ile d4 ve b2 karelerine baskıyı artırdı. Beyazın d4 merkezini korurken f1 filini nasıl konumlandıracağı önemli.',
    situationEn:
      'In the French Advance, Black’s queen on b6 increases pressure on d4 and b2. White must decide how to develop the light-squared bishop.',
    questionTr:
      'Şah kanadına yönelen aktif Bd3 mü, yoksa b2 ve d4’ü daha sakin destekleyen Be2 mi?',
    questionEn:
      'Play the active Bd3 eyeing the kingside or the solid Be2 keeping pressure off b2?',
    avoidNoteTr:
      'b2 ve d4 üzerindeki çifte baskıyı görmeden yapılan erken vezir hamleleri piyon kaybına yol açabilir.',
    avoidNoteEn:
      'Ignoring the combined pressure on d4 and b2 invites immediate tactical losses.',
    annotations: [
      { orig: 'c4', dest: 'c5', brush: 'blue' },
      { orig: 'f5', dest: 'f4', brush: 'red' },
      { orig: 'd5', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'f1d3',
        labelTr: 'Bd3 ile şah kanadına aktif gelişim',
        labelEn: 'Bd3 for active kingside pressure',
        explanationTr:
          'Fil en aktif çaprazda durur; beyaz rok sonrası f5/h7 yönünde baskı hedefler ancak d4 taktiklerini izlemek gerekir.',
        explanationEn:
          'Places the bishop on its most aggressive diagonal aiming toward h7, while watching tactical hits on d4.',
        followUp: ['c5d4', 'c3d4', 'c8d7', 'e1g1'],
      },
      {
        uci: 'f1e2',
        labelTr: 'Be2 ile güvenli gelişim ve merkez dengesi',
        labelEn: 'Be2 for calm development and safety',
        explanationTr:
          'd4 üzerinde açmaz veya sürpriz taktik riskini azaltır; kısa rok sonrası sakin bir yapısal üstünlük arar.',
        explanationEn:
          'Reduces tactical complications against d4 and prepares O-O with a solid structural edge.',
        followUp: ['c5d4', 'c3d4', 'g8h6', 'c1h6'],
      },
    ],
  },
  {
    id: 'pos_opposite_bishops_attack',
    category: 'attack',
    difficulty: 'advanced',
    themeTr: 'Ters renkli filler',
    themeEn: 'Opposite bishops',
    titleTr: 'Ters Renkli Fillerde İnisiyatif Seçimi',
    titleEn: 'Initiative With Opposite-Colored Bishops',
    playerColor: 'w',
    fen: 'r2q1rk1/pp2ppbp/6p1/3p4/3P4/3B4/PPP1QPPP/R3R1K1 w - - 0 15',
    situationTr:
      'Tahtada açık renkli beyaz fil (d3) ile koyu renkli siyah fil (g7) var. Ters renkli filler beraberlik eğilimi yaratsa da orta oyunda inisiyatif çok değerlidir.',
    situationEn:
      'White has a light-squared bishop on d3 against Black’s dark-squared bishop on g7. With queens and rooks still on, initiative outweighs symmetry.',
    questionTr:
      'd4’ü sağlam tutup vezirle şah kanadına mı yönelirsin (c3), yoksa hemen e7 piyonunu alıp sadeleşir misin (Qxe7)?',
    questionEn:
      'Reinforce d4 and keep queens on with c3, or grab the e7 pawn immediately with Qxe7?',
    avoidNoteTr:
      'Ters renkli fillerle saldırı şansı varken gereksiz pasif savunma oyunu tek taraflı beraberliğe kilitler.',
    avoidNoteEn:
      'Passive play in opposite-colored bishop positions throws away your attacking chances.',
    annotations: [
      { orig: 'g7', brush: 'red' },
      { orig: 'h6', brush: 'yellow' },
      { orig: 'd4', dest: 'g7', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'c2c3',
        labelTr: 'c3 ile d4’ü koru ve saldırıyı sürdür',
        labelEn: 'c3 to secure d4 and keep attacking',
        explanationTr:
          'g7 filinin d4 baskısını keser, vezirleri tahtada tutar ve Qg4/h4 ile şah kanadı baskısına kapı açar.',
        explanationEn:
          'Blunts the g7 bishop against d4, preserves queens for kingside pressure, and frees e2/g4 plans.',
        followUp: ['e7e6', 'e2g4', 'd8d6', 'h2h4', 'a8e8'],
      },
      {
        uci: 'e2e7',
        labelTr: 'Qxe7 ile e7 piyonunu alıp e-hattına in',
        labelEn: 'Qxe7 to seize the e-file',
        explanationTr:
          'Kaleyi e7’ye aktif indirir; siyah d4 piyonunu alsa da beyaz c3 sonrasında 7. sıra baskısıyla dengeli aktif konum bulur.',
        explanationEn:
          'Drives a rook onto the 7th rank; even after ...Bxd4 White keeps lively active counterplay.',
        followUp: ['d8e7', 'e1e7', 'g7d4', 'c2c3', 'd4f6'],
      },
    ],
  },
  {
    id: 'pos_rook_seventh_rank',
    category: 'pieces',
    difficulty: 'core',
    themeTr: 'Kale etkinliği',
    themeEn: 'Rook activity',
    titleTr: 'Açık c-Hattı ve 7. Sıra İşgali',
    titleEn: 'Open c-File and the 7th Rank',
    playerColor: 'w',
    fen: 'r4rk1/pp3ppp/4p3/3p4/3P4/4P3/PP3PPP/2R1R1K1 w - - 0 20',
    situationTr:
      'Sadeleşmiş bir kale oyunsonu. Beyaz açık c-hattını kontrol ediyor; siyahın kaleleri henüz pasif durumda.',
    situationEn:
      'A simplified rook endgame where White controls the sole open c-file while Black’s rooks remain passive.',
    questionTr:
      'Doğrudan 7. sıraya mı sızarsın (Rc7), yoksa önce şahını merkeze mi yürütürsün (Kf1)?',
    questionEn:
      'Invade the 7th rank immediately with Rc7 or activate your king first with Kf1?',
    avoidNoteTr:
      'Açık hattı rakibe bırakıp kaleleri pasif tutmak oyunsonundaki en büyük avantajı kaybettirir.',
    avoidNoteEn:
      'Surrendering the open file allows Black to equalize effortlessly with ...Rac8.',
    annotations: [
      { orig: 'c7', brush: 'green' },
      { orig: 'a7', brush: 'yellow' },
      { orig: 'f7', brush: 'red' },
    ],
    plans: [
      {
        uci: 'c1c7',
        labelTr: 'Rc7 ile 7. sıraya anında baskı kur',
        labelEn: 'Rc7 to seize the 7th rank immediately',
        explanationTr:
          'b7 ve f7 piyonlarını baskı altında tutar, siyah kaleyi savunmaya bağlar ve diğer kaleyi c1’e getirme şansı verir.',
        explanationEn:
          'Pressures b7 and f7 right away, ties down Black’s rook, and prepares doubling along the c-file.',
        followUp: ['a8b8', 'e1c1', 'g7g6', 'g2g3'],
      },
      {
        uci: 'g1f1',
        labelTr: 'Kf1 ile şahı oyunsonuna sok',
        labelEn: 'Kf1 to centralize the king first',
        explanationTr:
          'Daha sakin bir plan: şahı e2/d2 hattına çıkarırken ...Rac8 takasına hazırlıklı kalır.',
        explanationEn:
          'A calm positional approach bringing the king toward the center while meeting ...Rac8 constructively.',
        followUp: ['a8c8', 'f1e2', 'g7g6', 'e2d2'],
      },
    ],
  },
  {
    id: 'pos_passed_pawn_blockade',
    category: 'structure',
    difficulty: 'intermediate',
    themeTr: 'İzole piyon',
    themeEn: 'Isolated pawn',
    titleTr: 'Panov Yapısında Merkez Baskısı ve Koordinasyon',
    titleEn: 'Central Pressure in the Panov Structure',
    playerColor: 'w',
    fen: 'r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2NB1N2/PP1B1PPP/R2Q1RK1 w - - 6 11',
    situationTr:
      'Klasik izole vezir piyonu (IQP) konumu. Siyah d5 atıyla blokaj kurmuş; beyazın ise taş etkinliği ve açık e/c hatlarıyla dinamik şansları var.',
    situationEn:
      'A textbook isolated queen pawn (IQP) battle. Black blockades on d5 with a knight, while White relies on dynamic piece activity.',
    questionTr:
      'Beyaz e-hattına kale mi indirir (Re1), yoksa veziri e2’ye geliştirip kaleleri mi bağlar (Qe2)?',
    questionEn:
      'Place a rook on the e-file (Re1) or unite the rooks actively with Qe2?',
    avoidNoteTr:
      'İzole piyonu olan taraf hiçbir tazminat almadan ağır taşları ve hafif taşları değiştirirse oyunsonunda zayıf kalır.',
    avoidNoteEn:
      'Trading down pieces without compensation leaves the isolated d4 pawn vulnerable in the endgame.',
    annotations: [
      { orig: 'd5', brush: 'green' },
      { orig: 'd6', brush: 'yellow' },
      { orig: 'd4', dest: 'd8', brush: 'red' },
    ],
    plans: [
      {
        uci: 'f1e1',
        labelTr: 'Re1 ile e-hattını tut ve taşları merkezileştir',
        labelEn: 'Re1 to occupy the e-file',
        explanationTr:
          'Merkezi kontrolü artırır, Be4 ve Qe2/Rad1 fikirlerini destekler; siyahın e6 karesi üzerinde baskı hazırlar.',
        explanationEn:
          'Claims the e-file and sets up active piece coordination with Be4 and Qe2.',
        followUp: ['e7f6', 'd3e4', 'd5c3', 'b2c3'],
      },
      {
        uci: 'd1e2',
        labelTr: 'Qe2 ile kaleleri bağla ve Qe4 tehdidine hazırlan',
        labelEn: 'Qe2 to connect rooks and eye e4',
        explanationTr:
          'Kaleleri tek hamlede bağlar ve h7/e4 yönünde dinamik baskı oluşturur; izole piyonun hücum enerjisini kullanır.',
        explanationEn:
          'Connects both rooks and prepares central queen activity with Qe4 against the kingside.',
        followUp: ['d5f6', 'c3e4', 'c6d4', 'f3d4'],
      },
    ],
  },
  {
    id: 'pos_outpost_creation',
    category: 'pieces',
    difficulty: 'core',
    themeTr: 'İleri karakol',
    themeEn: 'Outpost square',
    titleTr: 'Najdorf Yapısında d5 Karesi İçin İki Yol',
    titleEn: 'Fighting for d5 in the Najdorf',
    playerColor: 'w',
    fen: 'rn1q1rk1/1p2bppp/p2pbn2/4p3/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 w - - 6 10',
    situationTr:
      'Klasik Sicilya Najdorf/Boleslavsky yapısı. Siyahın e5 ve d6 piyonları d5 karesinde kalıcı bir zayıflık bırakmış durumda.',
    situationEn:
      'A classic Sicilian Najdorf structure where ...e5 and ...d6 leave behind a lasting outpost on d5.',
    questionTr:
      'Atı hemen d5 karesine mi feda/yerleştirirsin (Nd5), yoksa önce a4 ve kalelerle konumu mu güçlendirirsin (Qd2)?',
    questionEn:
      'Jump into d5 immediately with Nd5 or build up coordination calmly with Qd2?',
    avoidNoteTr:
      'd5 üzerindeki kontrolü kaybetmek siyahın ...d5 sürüşüyle tüm merkez sorunlarını çözmesine yol açar.',
    avoidNoteEn:
      'Losing control of d5 allows Black to equalize immediately with the ...d5 break.',
    annotations: [
      { orig: 'd5', brush: 'green' },
      { orig: 'c6', brush: 'yellow' },
      { orig: 'e5', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'c3d5',
        labelTr: 'Nd5 ile d5 karakolunu hemen ele geçir',
        labelEn: 'Nd5 to seize the outpost immediately',
        explanationTr:
          'Siyah alırsa exd5 ile c6 karesi zayıflar ve beyazın c4/vezir kanadı alanı büyür.',
        explanationEn:
          'After ...Bxd5 exd5 White gains lasting space and keeps pressure along the e-file and c4.',
        followUp: ['e6d5', 'e4d5', 'b8d7', 'c2c4'],
      },
      {
        uci: 'd1d2',
        labelTr: 'Qd2 ile kaleleri bağla ve baskıyı biriktir',
        labelEn: 'Qd2 to connect rooks and build pressure',
        explanationTr:
          'd5 kozunu elinde tutar, Rfd1 ve a4 fikirleriyle siyahın gelişimini kısıtlar.',
        explanationEn:
          'Keeps the Nd5 option in reserve while preparing Rfd1 and queenside clamping with a4.',
        followUp: ['b8d7', 'a2a4', 'a8c8', 'f1d1'],
      },
    ],
  },
  {
    id: 'pos_endgame_king_activity',
    category: 'endgame',
    difficulty: 'core',
    themeTr: 'Şah aktivitesi',
    themeEn: 'King activity',
    titleTr: 'Piyon Oyunsonunda Şahın Yolu',
    titleEn: 'Activating the King in a Pawn Endgame',
    playerColor: 'w',
    fen: '4k3/pp3ppp/4p3/3p4/3P4/4P3/PP3PPP/4K3 w - - 0 30',
    situationTr:
      'Simetrik piyon oyunsonu. Taş kalmadığında en güçlü parça şahtır ve merkeze ilk ulaşan şah inisiyatifi alır.',
    situationEn:
      'A symmetrical pawn endgame. With no pieces left, the king becomes a fighting piece and must sprint toward the center.',
    questionTr:
      'Şahı vezir kanadına doğru d2’ye mi (Kd2), yoksa merkezi esnek tutarak e2’ye mi (Ke2) yürütürsün?',
    questionEn:
      'Head toward the queenside with Kd2 or keep central flexibility with Ke2?',
    avoidNoteTr:
      'Şahı birinci sırada bırakıp gereksiz kenar piyonu sürüşleri yapmak rakip şahın sızmasına neden olur.',
    avoidNoteEn:
      'Leaving the king on the back rank invites the opposing king to invade the center.',
    annotations: [
      { orig: 'e4', brush: 'green' },
      { orig: 'd4', brush: 'yellow' },
      { orig: 'f5', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'e1d2',
        labelTr: 'Kd2 ile vezir kanadına erken yönel',
        labelEn: 'Kd2 to march toward the queenside',
        explanationTr:
          'c3 ve b4 rotasıyla siyahın vezir kanadı piyonlarını baskı altında tutar ve merkezi kontrol eder.',
        explanationEn:
          'Targets the queenside via c3-b4 while still preventing Black’s king from crossing the center.',
        followUp: ['e8d7', 'd2c3', 'd7c6', 'c3b4', 'b7b6'],
      },
      {
        uci: 'e1e2',
        labelTr: 'Ke2 ile esnek merkez rotası',
        labelEn: 'Ke2 for central flexibility',
        explanationTr:
          'Hem şah kanadını hem c3/d3 karelerini gözler; rakip şahın hamlesine göre kanat seçimi bırakır.',
        explanationEn:
          'Keeps options open for both flanks while activating toward d3 and c3.',
        followUp: ['e8d7', 'e2d3', 'd7c6', 'd3c3', 'a7a5'],
      },
    ],
  },
  {
    id: 'pos_good_knight_bad_bishop',
    category: 'endgame',
    difficulty: 'intermediate',
    themeTr: 'İyi at kötü fil',
    themeEn: 'Good knight vs bad bishop',
    titleTr: 'Bloke Piyonlar ve İyi At – Kötü Fil',
    titleEn: 'Exploiting a Good Knight Against a Bad Bishop',
    playerColor: 'w',
    fen: '2b3k1/pp4pp/4p3/2ppPp2/3P1P2/2P1N3/PP4PP/6K1 w - - 0 24',
    situationTr:
      'Siyahın açık renkli fili (c8) kendi d5/e6/f5 piyonlarıyla aynı renkte sıkışmış. Beyazın atı ise zayıf koyu karelere sızmak için çok elverişli.',
    situationEn:
      'Black’s bishop on c8 is hemmed in by pawns on e6 and f5. White’s knight is ready to target the weak squares.',
    questionTr:
      'c5 piyonunu alıp yapıyı açmak mı (dxc5), yoksa önce şahı oyunsonuna sokmak mı (Kf2)?',
    questionEn:
      'Capture on c5 to seize a passed pawn/square (dxc5) or centralize the king first (Kf2)?',
    avoidNoteTr:
      'Atı pasif karelerde tutmak veya rakip filin serbest çaprazlara çıkmasına izin vermek üstünlüğü eritir.',
    avoidNoteEn:
      'Letting Black activate the bishop or failing to reroute the knight gives away the positional trump.',
    annotations: [
      { orig: 'e5', brush: 'green' },
      { orig: 'c8', brush: 'red' },
      { orig: 'd6', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'd4c5',
        labelTr: 'dxc5 ile d4 karakolunu boşalt',
        labelEn: 'dxc5 to open the d4 outpost',
        explanationTr:
          'Atı Nc2-d4 üzerinden mükemmel bir merkez karesine yerleştirir; c5 piyonu da alan kazandırır.',
        explanationEn:
          'Clears d4 for the knight maneuver Nc2-d4 while creating a queenside space advantage.',
        followUp: ['g8f7', 'e3c2', 'c8d7', 'c2d4', 'f7e7'],
      },
      {
        uci: 'g1f2',
        labelTr: 'Kf2 ile şahı merkezi devreye al',
        labelEn: 'Kf2 to activate the king first',
        explanationTr:
          'Yapıyı erken çözmeden şahı e2-d3 karesine yürütür ve siyahın karşı oyun planını sınırlar.',
        explanationEn:
          'Centralizes the king smoothly via e2-d3 before committing the central pawn structure.',
        followUp: ['g8f7', 'f2e2', 'c8d7', 'e2d3', 'd7b5'],
      },
    ],
  },
  {
    id: 'pos_bishop_pair_open',
    category: 'pieces',
    difficulty: 'intermediate',
    themeTr: 'Merkezi açma',
    themeEn: 'Opening the center',
    titleTr: 'İspanyol Değişim: Siyah Şaha Karşı Merkez',
    titleEn: 'Central Play Against the Berlin/Exchange Setup',
    playerColor: 'w',
    fen: 'r1bqk1nr/1pp3pp/p1pb1p2/8/3QP3/5N2/PPP2PPP/RNB2RK1 w kq - 0 8',
    situationTr:
      'Vezirler ve kaleler tahtada, siyahın şahı hâlâ e8’de ve duble c-piyonları var. Beyaz rokunu tamamlamış durumda.',
    situationEn:
      'White has castled and controls the open d-file while Black’s king remains on e8 with doubled c-pawns.',
    questionTr:
      'Kaleyi e-hattına indirip e4-e5 kırışına mı hazırlanırsın (Re1), yoksa gelişimi mi tamamlarsın (Be3)?',
    questionEn:
      'Prepare the e5 break with Re1 or finish development harmoniously with Be3?',
    avoidNoteTr:
      'Vezirleri erken takas edip siyahın şah güvenliği sorununu çözmek inisiyatifi azaltır.',
    avoidNoteEn:
      'Prematurely releasing the tension lets Black castle smoothly and exploit the bishop pair.',
    annotations: [
      { orig: 'd4', dest: 'e5', brush: 'blue' },
      { orig: 'e4', dest: 'e5', brush: 'yellow' },
      { orig: 'c4', dest: 'f7', brush: 'green' },
    ],
    plans: [
      {
        uci: 'f1e1',
        labelTr: 'Re1 ile e4-e5 kırışına hazırlan',
        labelEn: 'Re1 to prepare the e5 break',
        explanationTr:
          'e-hattından merkezde baskı kurar; ...Ne7 sonrası e5 sürüşü siyah şahı rahatsız eder.',
        explanationEn:
          'Aligns the rook against the uncastled king and prepares an energetic e5 central thrust.',
        followUp: ['g8e7', 'e4e5', 'f6e5', 'f3e5'],
      },
      {
        uci: 'c1e3',
        labelTr: 'Be3 ile gelişimi ve Nbd2-c4 rotasını kur',
        labelEn: 'Be3 to develop and eye c4',
        explanationTr:
          'En pasif hafif taşı geliştirir ve kaleleri bağlarken atın d2-c4 üzerinden d6 filini hedeflemesini hazırlar.',
        explanationEn:
          'Completes minor-piece development cleanly and prepares Nbd2-c4 against the d6 bishop.',
        followUp: ['g8e7', 'b1d2', 'e8g8', 'd2c4'],
      },
    ],
  },
  {
    id: 'pos_exchange_sac_compensation',
    category: 'attack',
    difficulty: 'advanced',
    themeTr: 'Alan ve manevra',
    themeEn: 'Space and maneuvering',
    titleTr: 'Modern Benoni Yapısında Plan Seçimi',
    titleEn: 'Planning in the Modern Benoni',
    playerColor: 'w',
    fen: 'rnbqr1k1/pp3pbp/3p1np1/2pP4/4P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - 6 10',
    situationTr:
      'Modern Benoni yapısı. Beyazın d5-e4 merkezi alan avantajı verir; siyah ise ...Re8 ile e4 piyonuna baskı kurarak ...b5/a6 karşı oyununu hazırlar.',
    situationEn:
      'A sharp Modern Benoni middlegame. White owns central space with d5-e4 while Black targets e4 with ...Re8 and prepares queenside expansion.',
    questionTr:
      'Atı d2’ye çekip e4’ü destekleyerek c4-f4 planını mı (Nd2), yoksa e4’ü vezirle koruyup a4 ile ...b5’i mi frenlersin (Qc2)?',
    questionEn:
      'Reroute the knight with Nd2 to fortify e4 and aim for c4, or defend with Qc2 and prepare a4?',
    avoidNoteTr:
      'e4 piyonunu desteksiz bırakmak siyahın ...Nxe4 taktiğiyle merkezi çökertmesine yol açar.',
    avoidNoteEn:
      'Leaving e4 vulnerable invites immediate ...Nxe4 tactics and frees Black’s g7 bishop.',
    annotations: [
      { orig: 'c3', brush: 'red' },
      { orig: 'c8', dest: 'c3', brush: 'blue' },
      { orig: 'e4', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'f3d2',
        labelTr: 'Nd2 ile e4’ü koru ve c4 karesini hedefle',
        labelEn: 'Nd2 to reinforce e4 and target c4',
        explanationTr:
          'At e4’ü güvenle savunurken Nc4 üzerinden d6 piyonuna baskı kurma planını başlatır.',
        explanationEn:
          'Overprotects e4 and reroutes the knight to c4 to pressure d6 and contest ...b5.',
        followUp: ['b8d7', 'a2a4', 'd7e5', 'h2h3'],
      },
      {
        uci: 'd1c2',
        labelTr: 'Qc2 ile esnek savunma ve a4 profilaksisi',
        labelEn: 'Qc2 for flexible defense and a4',
        explanationTr:
          'f3 atını merkezde aktif tutar, e4’ü vezirle korur ve hemen a4 ile vezir kanadı kontrolüne geçer.',
        explanationEn:
          'Keeps the f3 knight active, guards e4 with the queen, and clears d1 for rook play.',
        followUp: ['a7a6', 'a2a4', 'c8g4', 'c1f4'],
      },
    ],
  },
  {
    id: 'pos_prophylactic_king_safety',
    category: 'structure',
    difficulty: 'advanced',
    themeTr: 'Profilaksi',
    themeEn: 'Prophylaxis',
    titleTr: 'Vezir Gambiti: Gelişim mi, Önlem mi?',
    titleEn: 'QGD/Slav: Development or Prophylaxis?',
    playerColor: 'w',
    fen: 'r1bq1rk1/pp1nbppp/2p1pn2/2Pp4/3P1B2/2N1PN2/PP3PPP/R2QKB1R w KQ - 0 8',
    situationTr:
      'Beyaz c5 sürüşüyle vezir kanadında alan kazandı. Siyah ...b6 ile c5 piyonunu parçalamaya ve ...Nh5 ile f4 filini kovalamaya hazırlanıyor.',
    situationEn:
      'White has gained queenside space with c5. Black prepares ...b6 to undermine the chain and ...Nh5 to harass the dark-squared bishop.',
    questionTr:
      'Gelişimi hemen tamamlamak mı (Bd3), yoksa f4 filine kaçış karesi açan önleyici h3 mü?',
    questionEn:
      'Develop swiftly with Bd3 or play prophylactic h3 to give the f4 bishop a retreat?',
    avoidNoteTr:
      'c5 zincirini ve f4 filini plansız bırakmak siyahın ...e5 veya ...Nh5 ile kolay eşitlik almasını sağlar.',
    avoidNoteEn:
      'Ignoring ...Nh5 and ...b6 lets Black trade off the strong f4 bishop and undermine c5.',
    annotations: [
      { orig: 'h2', dest: 'h3', brush: 'blue' },
      { orig: 'g1', dest: 'h1', brush: 'yellow' },
      { orig: 'g4', brush: 'red' },
    ],
    plans: [
      {
        uci: 'f1d3',
        labelTr: 'Bd3 ile rok hazırlığı ve e4 kontrolü',
        labelEn: 'Bd3 to prepare castling and control e4',
        explanationTr:
          'Gelişimde öne geçer ve e4 karesini güçlendirerek ...b6 karşısında b4 ile esnek savunma sağlar.',
        explanationEn:
          'Speeds up castling and controls e4 while keeping b4 ready against ...b6.',
        followUp: ['b7b6', 'b2b4', 'a7a5', 'a2a3'],
      },
      {
        uci: 'h2h3',
        labelTr: 'h3 ile f4 fili için h2 kaçış karesini aç',
        labelEn: 'h3 to secure the h2 retreat for Bf4',
        explanationTr:
          'Klasik profilaksi: ...Nh5 gelirse fil h2’ye çekilip güçlü çaprazını korur.',
        explanationEn:
          'Textbook prophylaxis: preserves the bishop pair/strong dark-squared bishop against ...Nh5.',
        followUp: ['b7b6', 'b2b4', 'a7a5', 'a2a3'],
      },
    ],
  },
  {
    id: 'pos_rook_endgame_activity',
    category: 'endgame',
    difficulty: 'advanced',
    themeTr: 'Aktif savunma',
    themeEn: 'Active rook defense',
    titleTr: 'Kale Oyunsonunda Pasiflikten Kaçınma',
    titleEn: 'Staying Active in a Rook Endgame',
    playerColor: 'b',
    fen: 'r5k1/pp3ppp/4p3/3p4/3P4/4P3/PP3PPP/R5K1 b - - 0 28',
    situationTr:
      'Eşit materyalli kale oyunsonunda sıra siyahta. Beyazın bir sonraki hamlede Rc1 ile c-hattını ele geçirme tehdidi var.',
    situationEn:
      'An equal rook endgame with Black to move. White threatens to grab the only open file immediately with Rc1.',
    questionTr:
      'c-hattını hemen kapmak mı (...Rc8), yoksa şahı merkeze yürütmek mi (...Kf8)?',
    questionEn:
      'Seize the open c-file right away (...Rc8) or centralize your king first (...Kf8)?',
    avoidNoteTr:
      'Kale oyunsonlarında pasif kalıp rakip kalenin 7. sıraya inmesine izin vermek en sık yapılan oyunsonu hatasıdır.',
    avoidNoteEn:
      'Allowing the opponent’s rook uncontested control of the open file and 7th rank turns equal endgames miserable.',
    annotations: [
      { orig: 'a7', brush: 'green' },
      { orig: 'e5', brush: 'yellow' },
      { orig: 'c7', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'a8c8',
        labelTr: '...Rc8 ile açık hattı ilk sen ele geçir',
        labelEn: '...Rc8 to seize the open file first',
        explanationTr:
          'Rc2 tehdidiyle beyazın şahını ve kalesini savunmaya iter; aktif kale her zaman piyon oyunundan önce gelir.',
        explanationEn:
          'Claims the c-file first and threatens ...Rc2, keeping White’s pieces tied down.',
        followUp: ['g1f1', 'c8c2', 'b2b4', 'g8f8', 'a2a4'],
      },
      {
        uci: 'g8f8',
        labelTr: '...Kf8 ile şahı merkeze yaklaştır',
        labelEn: '...Kf8 to activate the king first',
        explanationTr:
          'Şahı hızla e7/f6 üzerinden devreye alır; ancak beyaz Rc1-c7 ile inisiyatif alırsa aktif karşı oyun gerekir.',
        explanationEn:
          'Brings the king rapidly toward the center, though Black must stay vigilant after Rc1-c7.',
        followUp: ['a1c1', 'f8e7', 'c1c7', 'e7f6', 'g1f1'],
      },
    ],
  },
  {
    id: 'pos_black_sicilian_cfile',
    category: 'pieces',
    difficulty: 'core',
    themeTr: 'c-hattı karşı oyunu',
    themeEn: 'c-file counterplay',
    titleTr: 'Sicilya’da Siyahla c4 Karesi ve Vezir Kanadı',
    titleEn: 'Black’s c-File & c4 Outpost in the Sicilian',
    playerColor: 'b',
    fen: 'r2q1rk1/1p1nbppp/p2pbn2/4p3/4P3/1NN1BP2/PPP1B1PP/R2Q1RK1 b - - 2 11',
    situationTr:
      'Sicilya Najdorf/Scheveningen yapısında beyaz merkezi sağlam tutup f3 ile e4’ü destekledi. Siyahın yarı-açık c-hattını ve vezir kanadındaki alanını harekete geçirme zamanı.',
    situationEn:
      'In a Sicilian Najdorf structure White fortified e4 with f3. Black is ready to generate queenside counterplay along the half-open c-file.',
    questionTr:
      'Yarı-açık c-hattını hemen kale ile tutmak mı (...Rc8), yoksa önce ...b5 ile vezir kanadından alan almak mı?',
    questionEn:
      'Occupy the half-open c-file immediately (...Rc8) or seize queenside space first (...b5)?',
    avoidNoteTr:
      'Vezir kanadında karşı oyun üretmeden pasif beklemek beyazın d5 ve g4-g5 planlarıyla kolayca alan kazanmasına izin verir.',
    avoidNoteEn:
      'Waiting passively lets White seize d5 and launch a slow kingside bind without counterplay.',
    annotations: [
      { orig: 'c8', dest: 'c2', brush: 'blue' },
      { orig: 'c4', brush: 'green' },
      { orig: 'd5', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'a8c8',
        labelTr: '...Rc8 ile c-hattını tut ve ...Nb6-c4 rotasını aç',
        labelEn: '...Rc8 to claim the c-file and prepare ...Nb6-c4',
        explanationTr:
          'Kaleyi en doğal yarı-açık hatta getirir; ...Nb6-c4 manevrası e3 filine ve b2 piyonuna sürekli baskı kurar.',
        explanationEn:
          'Places the rook on its ideal half-open file and prepares ...Nb6-c4 eyeing both e3 and b2.',
        followUp: ['d1d2', 'd7b6', 'f1d1', 'b6c4'],
      },
      {
        uci: 'b7b5',
        labelTr: '...b5 ile vezir kanadı alanını hemen genişlet',
        labelEn: '...b5 to expand on the queenside right away',
        explanationTr:
          'Beyazın a4-a5 baskısını önceden keser ve ...Nb6 / ...Rc8 ile c4 karesini uzun vadeli hedef haline getirir.',
        explanationEn:
          'Claims queenside space immediately, blunts White’s queenside clamp, and supports ...Nb6 and ...Rc8.',
        followUp: ['a2a3', 'd7b6', 'd1d2', 'a8c8'],
      },
    ],
  },
  {
    id: 'pos_black_kid_f5_attack',
    category: 'attack',
    difficulty: 'intermediate',
    themeTr: 'Kanat yarışı',
    themeEn: 'Opposite-wing race',
    titleTr: 'Şah Hint Savunması: Şah Kanadı Fırtınası',
    titleEn: 'King’s Indian: Launching the Kingside Storm',
    playerColor: 'b',
    fen: 'r1bq1rk1/pppnn1b1/3p2pp/3Pp3/2P1Pp2/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 12',
    situationTr:
      'Merkez kilitli; beyaz b4-c5 ile vezir kanadını yarmaya hazırlanıyor. Siyahın şah kanadındaki piyon zinciri (...f4, ...h6) ise karşı saldırı için hazır.',
    situationEn:
      'The center is locked and White is ready for b4-c5 on the queenside. Black’s kingside pawn chain (...f4, ...h6) points straight at White’s king.',
    questionTr:
      'Doğrudan ...g5 ile şah kanadında piyon fırtınası mı başlatırsın, yoksa ...Rf7 ile önce ağır taşları ve fili yeniden mi düzenlersin?',
    questionEn:
      'Strike immediately with ...g5, or regroup patiently with ...Rf7 and ...Bf8 first?',
    avoidNoteTr:
      'Kilitli merkezde vezir kanadını pasifçe savunmaya çalışmak beyazın açık hatlardan içeri sızmasını hızlandırır.',
    avoidNoteEn:
      'Defending passively on the queenside in a locked center hands White a free attack.',
    annotations: [
      { orig: 'f7', dest: 'f5', brush: 'green' },
      { orig: 'f5', dest: 'f4', brush: 'red' },
      { orig: 'g5', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'g6g5',
        labelTr: '...g5 ile anında şah kanadı saldırısı',
        labelEn: '...g5 for immediate kingside expansion',
        explanationTr:
          '...Ng6 ve ...g4 fikirleriyle f3 atını kovalar; beyazın vezir kanadındaki b4-c5 yarışına doğrudan hızla yanıt verir.',
        explanationEn:
          'Starts the pawn storm immediately with ...Ng6 and ...g4 to displace White’s defensive knight on f3.',
        followUp: ['b2b4', 'e7g6', 'c4c5', 'g5g4'],
      },
      {
        uci: 'f8f7',
        labelTr: '...Rf7 ile g7-h7 hattında esnek yığınak',
        labelEn: '...Rf7 to coordinate ...Bf8 and ...Rg7',
        explanationTr:
          'Klasik büyükusta tekniği: ...Bf8 ile d6’yı korur, kaleyi g7’ye aktarır ve ...g5 saldırısını tam destekle başlatır.',
        explanationEn:
          'Classic grandmaster prophylaxis: clears f8 for the bishop to defend d6 while routing the rook to g7.',
        followUp: ['b2b4', 'g7f8', 'c4c5', 'f7g7'],
      },
    ],
  },
  {
    id: 'pos_black_carlsbad_counterplay',
    category: 'structure',
    difficulty: 'intermediate',
    themeTr: 'Yapısal karşı oyun',
    themeEn: 'Structural counterplay',
    titleTr: 'Yarı-Slav / Vezir Gambiti: Merkez Gerilimini Çözmek',
    titleEn: 'Semi-Slav / QGD: Resolving Central Tension',
    playerColor: 'b',
    fen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/2PP4/2N1PN2/PP2BPPP/R1BQ1RK1 b - - 2 8',
    situationTr:
      'Sağlam piyon üçgeni (c6-d5-e6) kuruldu ama c8 fili henüz sıkışık. Siyahın alanı açıp taşlarına nefes aldırması gerekiyor.',
    situationEn:
      'Black has a rock-solid c6-d5-e6 triangle, yet the c8 bishop is hemmed in. It is time to free the position actively.',
    questionTr:
      '...dxc4 ardından ...b5 ile vezir kanadı alanını mı alırsın, yoksa ...Ne4 ile taş değişip ...f5 karşı oyunu mu kurarsın?',
    questionEn:
      'Play ...dxc4 followed by ...b5 to free the queenside, or plant ...Ne4 to trade minor pieces?',
    avoidNoteTr:
      'Hiçbir piyon kırışı veya taş değişimi yapmadan pasif kalmak c8 filini oyun boyunca kapalı bırakır.',
    avoidNoteEn:
      'Staying passive without a break or piece trade leaves the c8 bishop entombed.',
    annotations: [
      { orig: 'e4', brush: 'green' },
      { orig: 'c6', brush: 'yellow' },
      { orig: 'f6', dest: 'e4', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'd5c4',
        labelTr: '...dxc4 ve ...b5 ile fili serbest bırak',
        labelEn: '...dxc4 and ...b5 to liberate the c8 bishop',
        explanationTr:
          'Merkez gerilimini tempo ile çözer, ...b5-...a6-...c5/...Bb7 planıyla vezir kanadında canlı karşı oyun yaratır.',
        explanationEn:
          'Releases tension with tempo, preparing ...b5, ...Bb7, and a timely ...c5 break.',
        followUp: ['e2c4', 'b7b5', 'c4d3', 'a7a6'],
      },
      {
        uci: 'f6e4',
        labelTr: '...Ne4 ile taş azaltıp ...f5 duvarı kur',
        labelEn: '...Ne4 to trade pieces and build ...f5',
        explanationTr:
          'Sıkışık konumu taş değişerek rahatlatır; e4 piyonu ve ...f5 desteğiyle şah kanadında sağlam alan elde eder.',
        explanationEn:
          'Eases congestion via trades and sets up a resilient Stonewall-style ...e4/...f5 structure.',
        followUp: ['c3e4', 'd5e4', 'f3d2', 'f7f5'],
      },
    ],
  },
  {
    id: 'pos_black_iqp_blockade',
    category: 'structure',
    difficulty: 'core',
    themeTr: 'İzole piyona karşı oyun',
    themeEn: 'Playing against an IQP',
    titleTr: 'İzole d4 Piyonuna Karşı Blokaj ve Gelişim',
    titleEn: 'Blockading the Isolated d4 Pawn as Black',
    playerColor: 'b',
    fen: 'r1bq1rk1/pp2bppp/2n1pn2/8/3P4/2NB1N2/PP3PPP/R1BQ1RK1 b - - 0 10',
    situationTr:
      'Beyazın d4’te izole piyonu var. İzole piyona karşı en güçlü strateji d5 karesini kontrol altına almak ve hafif taşları verimli yerleştirmektir.',
    situationEn:
      'White has an isolated d4 pawn. Against an IQP, Black wants firm control over the d5 blockade square and smooth piece development.',
    questionTr:
      'Atı hemen ...Nb4-d5 rotasına mı sokarsın, yoksa ...b6 ve ...Bb7 ile d5 karesini uzun çaprazdan mı kuşatırsın?',
    questionEn:
      'Route the knight immediately via ...Nb4-d5, or fianchetto with ...b6 and ...Bb7 to clamp d5?',
    avoidNoteTr:
      'd5 karesini kontrolsüz bırakmak beyazın d4-d5 kırışıyla tüm yapısal zayıflığından kurtulmasına izin verir.',
    avoidNoteEn:
      'Allowing White a free d4-d5 push dissolves the structural weakness and opens lines against your king.',
    annotations: [
      { orig: 'd5', brush: 'green' },
      { orig: 'd4', brush: 'red' },
      { orig: 'f6', dest: 'd5', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'c6b4',
        labelTr: '...Nb4 ile d3 filini rahatsız et ve d5’e otur',
        labelEn: '...Nb4 to harass Bd3 and land on d5',
        explanationTr:
          'Beyazın güçlü hücum filini geri iter, ardından ...b6 ve ...Nbd5 ile izole piyonun önünde kaya gibi blokaj kurar.',
        explanationEn:
          'Forces White’s dangerous d3 bishop back and establishes a lasting knight blockade on d5.',
        followUp: ['d3b1', 'b7b6', 'a2a3', 'b4d5'],
      },
      {
        uci: 'b7b6',
        labelTr: '...b6 ve ...Bb7 ile d5’i uzun çaprazdan kilitle',
        labelEn: '...b6 and ...Bb7 to control d5 from the long diagonal',
        explanationTr:
          'c8 filini en aktif çapraza çıkarır, ...Rc8 ile c-hattını tutar ve d4-d5 kırışını tamamen engeller.',
        explanationEn:
          'Activates the light-squared bishop on b7, clamping d5 and preparing ...Rc8.',
        followUp: ['f1e1', 'c8b7', 'a2a3', 'a8c8'],
      },
    ],
  },
  {
    id: 'pos_black_french_pawn_break',
    category: 'pieces',
    difficulty: 'advanced',
    themeTr: 'Piyon zincirine saldırı',
    themeEn: 'Undermining the pawn chain',
    titleTr: 'Fransız Yapısında d4-e5 Zincirini Parçalamak',
    titleEn: 'Undermining the French d4–e5 Chain',
    playerColor: 'b',
    fen: 'r1bq1rk1/pp1nbppp/2p1p2n/3pP3/3P1P2/2N2N2/PPP1B1PP/R1BQ1RK1 b - - 2 10',
    situationTr:
      'Beyaz d4-e5-f4 piyon zinciriyle şah kanadında alan üstünlüğü kurdu. Nimzowitsch ilkesine göre piyon zincirine ya tabanından (...c5) ya da tepesinden (...f6) saldırmak gerekir.',
    situationEn:
      'White built a spacious d4-e5-f4 chain. Classic strategy says to strike a pawn chain at its base (...c5) or its head (...f6).',
    questionTr:
      'Zincirin tabanına ...c5 ile mi vurursun, yoksa tepesini hedefleyen ...f6 kırışını mı önce oynarsın?',
    questionEn:
      'Attack the base of the chain with ...c5, or strike the head immediately with ...f6?',
    avoidNoteTr:
      'Piyon kırışı olmadan beklemek beyazın g4-f5 saldırısını karşı oyundan yoksun biçimde izlemek demektir.',
    avoidNoteEn:
      'Failing to challenge the chain lets White steamroll the kingside with g4 and f5.',
    annotations: [
      { orig: 'c6', dest: 'c5', brush: 'blue' },
      { orig: 'f7', dest: 'f6', brush: 'yellow' },
      { orig: 'd4', brush: 'red' },
    ],
    plans: [
      {
        uci: 'c6c5',
        labelTr: '...c5 ile d4 tabanına hemen saldır',
        labelEn: '...c5 to strike the d4 base immediately',
        explanationTr:
          'c-hattını açar, d4’ün desteğini zayıflatır ve d7 atına c5 karesini boşaltarak aktif taş oyunu kazandırır.',
        explanationEn:
          'Opens the c-file, pressures d4, and clears c5 for the d7 knight.',
        followUp: ['c1e3', 'c5d4', 'f3d4', 'd7c5'],
      },
      {
        uci: 'f7f6',
        labelTr: '...f6 ile e5 ucunu parçala ve f-hattını aç',
        labelEn: '...f6 to dismantle e5 and open the f-file',
        explanationTr:
          'Beyazın e5 alan üstünlüğünü çözer, f8 kalesine açık hat kazandırır ve ardından ...c5 ile merkezi sarsar.',
        explanationEn:
          'Dissolves White’s e5 wedge, activates the f8 rook, and combines naturally with ...c5.',
        followUp: ['c1e3', 'f6e5', 'f4e5', 'c6c5'],
      },
    ],
  },
  {
    id: 'pos_black_endgame_active_king',
    category: 'endgame',
    difficulty: 'intermediate',
    themeTr: 'Piyon oyunsonu',
    themeEn: 'Pawn endgame technique',
    titleTr: 'Siyahla Piyon Oyunsonunda Merkez ve Şah Yolu',
    titleEn: 'Central Tension & King Activation as Black',
    playerColor: 'b',
    fen: '6k1/pp3pp1/4p2p/2ppP3/3P1P2/2P3P1/PP5P/6K1 b - - 0 26',
    situationTr:
      'Saf piyon oyunsonunda her iki şah da kenarda. Siyahın hem c5-d4 gerilimine hem de şahın merkeze en hızlı çıkışına karar vermesi gerekiyor.',
    situationEn:
      'In a pure pawn endgame both kings are still on the back rank. Black must judge the c5-d4 tension and race the king toward the center.',
    questionTr:
      '...cxd4 ile d4 karesini sabitleyip şahla merkeze mi koşarsın, yoksa gerilimi tutup önce ...Kf8 ile şahını mı aktifleştirirsin?',
    questionEn:
      'Clarify with ...cxd4 before sprinting the king in, or activate with ...Kf8 first while keeping ...c4 in reserve?',
    avoidNoteTr:
      'Piyon oyunsonunda şahı g8’de unutmak veya rakibe korunmuş geçer piyon vermek oyunu hızla kaybettirir.',
    avoidNoteEn:
      'Leaving the king idle on g8 concedes key central squares and opposition.',
    annotations: [
      { orig: 'g8', dest: 'e7', brush: 'blue' },
      { orig: 'c5', dest: 'd4', brush: 'yellow' },
      { orig: 'd4', brush: 'red' },
    ],
    plans: [
      {
        uci: 'c5d4',
        labelTr: '...cxd4 ardından ...Kf8-e7 ile merkezi tut',
        labelEn: '...cxd4 then ...Kf8-e7 to contest the center',
        explanationTr:
          'Beyazın d4-d5 veya c4 sürüş tehditlerini ortadan kaldırır; siyah şah hızla e7-d7 üzerinden oyuna girer.',
        explanationEn:
          'Neutralizes any dxc5/c4 breaks and lets Black’s king race smoothly via f8-e7.',
        followUp: ['c3d4', 'g8f8', 'g1f2', 'f8e7'],
      },
      {
        uci: 'g8f8',
        labelTr: '...Kf8 ile önce şahı çıkar ve ...c4 kozunu sakla',
        labelEn: '...Kf8 to mobilize the king and keep ...c4 flexible',
        explanationTr:
          'Şahı bir tempo önce merkeze yaklaştırır; beyaz şahı ilerletince ...c4 ile vezir kanadı alanını sabitleyebilirsin.',
        explanationEn:
          'Activates the king immediately while keeping the option to clamp the queenside with ...c4.',
        followUp: ['g1f2', 'f8e7', 'f2e3', 'c5c4'],
      },
    ],
  },
  {
    "id": "pos_catalan_long_diagonal",
    "category": "pieces",
    "difficulty": "core",
    "themeTr": "Uzun çapraz baskısı",
    "themeEn": "Long-diagonal pressure",
    "titleTr": "Katalan Filinin Uzun Çapraz Hakimiyeti",
    "titleEn": "Catalan Bishop Long-Diagonal Squeeze",
    "playerColor": "w",
    "fen": "r1bq1rk1/pp2bppp/2n1pn2/2pp4/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w - - 0 7",
    "situationTr": "Katalan düzeninde siyah merkezde ...c5 ile karşı oyun arıyor. Beyazın g2 fili uzun çaprazda pusuya yatmış durumda.",
    "situationEn": "In a Catalan setup Black challenges the center with ...c5 while White’s g2 bishop waits to unleash its power on the h1–a8 diagonal.",
    "questionTr": "cxd5 ile g2 filinin çaprazını hemen mi açarsın, yoksa Nc3 ile merkez gerilimini koruyup gelişimi mi tamamlarsın?",
    "questionEn": "Clarify with cxd5 to awaken the g2 bishop immediately, or keep tension with Nc3 first?",
    "avoidNoteTr": "dxc5 oynamak siyahın f8 filini tempoyla geliştirmesine yardım eder ve beyazın merkez kontrolünü zayıflatır.",
    "avoidNoteEn": "Capturing dxc5 hands Black free development for the f8 bishop while surrendering central control.",
    "annotations": [
      {
        "orig": "g2",
        "dest": "d5",
        "brush": "blue"
      },
      {
        "orig": "c4",
        "dest": "d5",
        "brush": "yellow"
      },
      {
        "orig": "b1",
        "dest": "c3",
        "brush": "green"
      }
    ],
    "plans": [
      {
        "uci": "c4d5",
        "labelTr": "cxd5 ile g2 filinin uzun çaprazını aç",
        "labelEn": "cxd5 to open the h1–a8 diagonal for Bg2",
        "explanationTr": "Siyah ...exd5 aldığında d5 ve c5 üzerinde kalıcı hedefler oluşur; ...Nxd5 alırsa Nc3 ile merkezde tempo kazanırsın.",
        "explanationEn": "Clarifies the center so the g2 bishop directly pressures d5 and b7 while preparing Nc3 and Be3.",
        "followUp": [
          "f6d5",
          "b1c3",
          "c5d4",
          "f3d4"
        ]
      },
      {
        "uci": "b1c3",
        "labelTr": "Nc3 ile gerilimi tut ve tüm taşları oyuna sok",
        "labelEn": "Nc3 to keep central tension and develop rapidly",
        "explanationTr": "Merkezi hemen çözmeden d5 üzerindeki baskıyı artırır ve siyahı c4/d4 geriliminde karar vermeye zorlar.",
        "explanationEn": "Increases pressure on d5 without releasing tension prematurely, keeping both cxd5 and Bg5 options open.",
        "followUp": [
          "c5d4",
          "f3d4",
          "c6d4",
          "d1d4"
        ]
      }
    ]
  },
  {
    "id": "pos_d5_outpost_sicilian",
    "category": "pieces",
    "difficulty": "intermediate",
    "themeTr": "d5 ileri karakolu",
    "themeEn": "Central d5 outpost",
    "titleTr": "Sicilya Yapısında Kalıcı d5 Karakolu",
    "titleEn": "Claiming the Permanent d5 Outpost",
    "playerColor": "w",
    "fen": "r1bq1rk1/1p2bppp/p1np4/4p3/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 w - - 0 11",
    "situationTr": "Sicilya Boleslavsky / Najdorf yapısında siyah ...e5 sürerek d5 karesinde kalıcı bir delik bıraktı. Beyazın c3 atı ve e3 fili bu kareye bakıyor.",
    "situationEn": "In a Sicilian Boleslavsky structure Black’s ...e5 left a permanent hole on d5. White’s c3 knight and e3 bishop already eye that square.",
    "questionTr": "Nd5 ile d5 karakoluna hemen mi yerleşirsin, yoksa önce a4 ile siyahın ...b5 karşı oyununu mu frenlersin?",
    "questionEn": "Plant the knight on d5 immediately, or restrain Black’s ...b5 queenside expansion with a4 first?",
    "avoidNoteTr": "d5 karesini ve siyahın ...b5/...d5 kırışlarını ihmal etmek beyazın tüm yapısal avantajını eritir.",
    "avoidNoteEn": "Letting Black achieve ...b5 or ...d5 unhindered throws away White’s structural clamp on d5.",
    "annotations": [
      {
        "orig": "d5",
        "brush": "green"
      },
      {
        "orig": "c3",
        "dest": "d5",
        "brush": "blue"
      },
      {
        "orig": "a2",
        "dest": "a4",
        "brush": "yellow"
      }
    ],
    "plans": [
      {
        "uci": "c3d5",
        "labelTr": "Nd5 ile merkezi domine et ve ...b5 fikrini baskıla",
        "labelEn": "Nd5 to seize the hole immediately",
        "explanationTr": "At d5’te dokunulmaz bir ileri karakol kurar; siyah ...Nxd5 oynarsa exd5 ile c6 karesini ve alanı kazanırsın.",
        "explanationEn": "Occupies the d5 hole right away, hitting e7 and threatening Bb6/c4.",
        "followUp": [
          "c8e6",
          "c2c4",
          "e6d5",
          "c4d5"
        ]
      },
      {
        "uci": "a2a4",
        "labelTr": "a4 ile profilaksi: ...b5 karşı oyununu kökten kes",
        "labelEn": "a4 prophylaxis to stop ...b5 counterplay",
        "explanationTr": "d5 karesi bir yere kaçmıyor! Önce siyahın tek aktif fikri olan ...b5 sürüşünü durdurup ardından Nd5–c4 kurarsın.",
        "explanationEn": "The d5 hole isn’t going anywhere — first kill Black’s ...b5 expansion, then settle on d5.",
        "followUp": [
          "c8e6",
          "c3d5",
          "e6d5",
          "e4d5"
        ]
      }
    ]
  },
  {
    "id": "pos_open_file_doubling",
    "category": "pieces",
    "difficulty": "core",
    "themeTr": "Açık hat kontrolü",
    "themeEn": "Open-file domination",
    "titleTr": "Açık c-Hattında Kaleleri Çiftleme",
    "titleEn": "Doubling Rooks on the Open c-File",
    "playerColor": "w",
    "fen": "r2q1rk1/pp2bppp/2n1pn2/3p4/3P4/2NB1N2/PP3PPP/R1BQR1K1 w - - 0 11",
    "situationTr": "Açık c-hattı ve dengeli merkez piyonları. İki tarafın da şahı güvende; oyunun kaderini açık c-hattının ve e5 karesinin kontrolü belirleyecek.",
    "situationEn": "With an open c-file and symmetrical central structure, the battle revolves around controlling the c-file and the e5 square.",
    "questionTr": "Bf4–Rc1 planıyla açık c-hattına mı yüklenirsin yoksa a3–Bf4 ile vezir kanadını güvenceye alıp e5 karesine mi oynarsın?",
    "questionEn": "Activate Bf4 to connect rooks for the c-file, or play a3 first to prevent ...Nb4 before seizing the c-file?",
    "avoidNoteTr": "Kaleleri başlangıç karelerinde bırakmak siyahın ...Rc8 ile açık c-hattını tek başına ele geçirmesine yol açar.",
    "avoidNoteEn": "Leaving the rooks disconnected lets Black take sole ownership of the c-file with ...Rc8.",
    "annotations": [
      {
        "orig": "c1",
        "dest": "c8",
        "brush": "blue"
      },
      {
        "orig": "e5",
        "brush": "green"
      },
      {
        "orig": "b4",
        "brush": "red"
      }
    ],
    "plans": [
      {
        "uci": "c1f4",
        "labelTr": "Bf4 ile gelişimi tamamla ve kaleleri c-hattına bağla",
        "labelEn": "Bf4 to connect rooks and seize the c-file",
        "explanationTr": "Son hafif taşı aktif çapraza çıkarır, e5 karesini destekler ve a1 kalesini hemen c1’e getirir.",
        "explanationEn": "Completes development on an active diagonal, reinforces e5, and clears the first rank for Rac1.",
        "followUp": [
          "a8c8",
          "a1c1",
          "a7a6",
          "a2a3"
        ]
      },
      {
        "uci": "a2a3",
        "labelTr": "a3 ile ...Nb4 tehdidini kes, ardından Bf4–Rc1 oyna",
        "labelEn": "a3 prophylaxis against ...Nb4 before Bf4–Rc1",
        "explanationTr": "Siyahın ...Nb4 ile değerli d3 filini değişme fikrini baştan engeller, ardından sakinçe c-hattını tutar.",
        "explanationEn": "Prevents ...Nb4 from harassing your active d3 bishop, then calmly connects rooks.",
        "followUp": [
          "a8c8",
          "c1f4",
          "a7a6",
          "a1c1"
        ]
      }
    ]
  },
  {
    "id": "pos_queenside_majority_push",
    "category": "structure",
    "difficulty": "intermediate",
    "themeTr": "Vezir kanadı çoğunluğu",
    "themeEn": "Queenside pawn majority",
    "titleTr": "Vezir Kanadı 3’e 2 Piyon Çoğunluğunu Yürütmek",
    "titleEn": "Mobilizing a 3-vs-2 Queenside Majority",
    "playerColor": "w",
    "fen": "2rr2k1/1p3ppp/p3pn2/8/1P2P3/P3BP2/2R3PP/2R3K1 w - - 0 22",
    "situationTr": "Oyunsonuna geçişte beyazın vezir kanadında 3’e 2 piyon çoğunluğu (a3–b4) ve c-hattında çiftlenmiş kaleleri var. Hedef uzak bir geçer piyon yaratmak.",
    "situationEn": "Entering the endgame White owns a 3-vs-2 queenside majority and doubled rooks on the c-file. The goal is creating a distant passed pawn.",
    "questionTr": "Kaleleri değişip şahı mı merkeze getirirsin, yoksa önce Kf2 ile şahı yaklaştırıp c-hattını ve çoğunluğu birlikte mi ilerletirsin?",
    "questionEn": "Trade a pair of rooks to simplify toward your majority, or bring Kf2 into the center first?",
    "avoidNoteTr": "Şahı g1’de pasif bırakmak siyahın ...Rd3 ile aktif karşı oyun bulmasına izin verir.",
    "avoidNoteEn": "Leaving the king idle on g1 allows Black counterplay along the d-file.",
    "annotations": [
      {
        "orig": "a3",
        "dest": "a4",
        "brush": "blue"
      },
      {
        "orig": "g1",
        "dest": "f2",
        "brush": "green"
      },
      {
        "orig": "c2",
        "dest": "c8",
        "brush": "yellow"
      }
    ],
    "plans": [
      {
        "uci": "g1f2",
        "labelTr": "Kf2 ile şahı merkeze yaklaştır ve son yatayı güçlendir",
        "labelEn": "Kf2 to centralize the king and secure the back rank",
        "explanationTr": "Oyunsonunda şah savaşçı bir taştır! Kf2 hem son yatay matını önler hem de e3–d3 karelerini tutar.",
        "explanationEn": "Activates the king toward the center while removing any back-rank issues before pushing the majority.",
        "followUp": [
          "c8c2",
          "c1c2",
          "g8f8",
          "f2e2"
        ]
      },
      {
        "uci": "c2c8",
        "labelTr": "Rxc8 ile baskıyı artırıp c-hattını ele geçir",
        "labelEn": "Rxc8 to simplify and dominate the open c-file",
        "explanationTr": "Bir çift kale değişimi siyahın karşı oyununu azaltır ve beyazın vezir kanadı çoğunluğunu daha belirgin kılar.",
        "explanationEn": "Trading one pair of rooks reduces Black’s counterplay and highlights White’s queenside majority.",
        "followUp": [
          "d8c8",
          "c1c8",
          "f6e8",
          "g1f2"
        ]
      }
    ]
  },
  {
    "id": "pos_prophylaxis_greek_gift",
    "category": "attack",
    "difficulty": "intermediate",
    "themeTr": "Şah kanadı profilaksisi",
    "themeEn": "Kingside prophylaxis",
    "titleTr": "Yunan Hediyesi ve Şah Kanadı Saldırısına Profilaksi",
    "titleEn": "Stopping the Greek Gift & Kingside Attack",
    "playerColor": "b",
    "fen": "r1bq1rk1/pp1nnppp/2p1p3/3pP3/3P4/2PB1N2/PP3PPP/R1BQ1RK1 b - - 0 9",
    "situationTr": "Beyazın d3 fili, e5 piyonu ve f3 atı klasik Bxh7+! Yunan Hediyesi fedasını tehdit ediyor! Siyah f6’ya at koyamadığı için hemen profilaktik önlem almalı.",
    "situationEn": "White’s Bd3, e5 pawn, and Nf3 are lined up for the classic Bxh7+! Greek Gift sacrifice. Because e5 denies f6 to Black’s knight, immediate prophylaxis is vital.",
    "questionTr": "Bxh7+! tehdidini hangi profilaktik hamleyle durdurursun: ...h6 ile çaprazı mı kesersin yoksa ...f5 ile merkezde karşı duvar mı örersin?",
    "questionEn": "How do you neutralize Bxh7+!: block the diagonal with ...h6, or build a kingside shield with ...f5 / ...Ng6?",
    "avoidNoteTr": "Vezir kanadında umursamazca ...b6 veya ...c5 oynamak doğrudan Bxh7+! Kxh7 Ng5+ fırtınasına yakalatır.",
    "avoidNoteEn": "Ignoring kingside safety with slow queenside moves walks straight into Bxh7+! Kxh7 Ng5+.",
    "annotations": [
      {
        "orig": "d3",
        "dest": "h7",
        "brush": "red"
      },
      {
        "orig": "h7",
        "dest": "h6",
        "brush": "green"
      },
      {
        "orig": "e7",
        "dest": "g6",
        "brush": "blue"
      }
    ],
    "plans": [
      {
        "uci": "h7h6",
        "labelTr": "...h6 ile Bxh7+! fedasını tamamen imkânsız kıl",
        "labelEn": "...h6 to shut down Bxh7+! completely",
        "explanationTr": "h7 karesini boşaltıp g5 karesini de kontrol ederek beyazın Yunan Hediyesi fikrini kökten söndürür, ardından ...c5 gelir.",
        "explanationEn": "Eliminates Bxh7+! and guards g5, letting Black safely counterattack White’s center with ...c5 next.",
        "followUp": [
          "d1e2",
          "c6c5",
          "c1e3",
          "b7b6"
        ]
      },
      {
        "uci": "e7g6",
        "labelTr": "...Ng6 ile h7–f8 kalkanı kur ve ...f6 kırışını hazırla",
        "labelEn": "...Ng6 to reinforce the kingside and prepare ...f6",
        "explanationTr": "Atı savunmaya çekip h7 çaprazını örter; ardından ...f6 ile beyazın e5 kamasını parçalamaya hazırlanır.",
        "explanationEn": "Shields the b1–h7 diagonal with the knight while preparing the freeing ...f6 pawn break.",
        "followUp": [
          "f1e1",
          "c6c5",
          "c1e3",
          "b7b6"
        ]
      }
    ]
  },
  {
    "id": "pos_black_minority_defense",
    "category": "structure",
    "difficulty": "advanced",
    "themeTr": "Azınlık saldırısına savunma",
    "themeEn": "Defending the minority attack",
    "titleTr": "Carlsbad Yapısında Siyahla b4–b5 Saldırısını Durdurmak",
    "titleEn": "Halting White’s Minority Attack in the Carlsbad",
    "playerColor": "b",
    "fen": "r2q1rk1/pp1nbppp/2p1pn2/3p2B1/1P1P4/2NBPN2/P1Q2PPP/1R3RK1 b - - 0 12",
    "situationTr": "Beyaz Rab1 ve b4 ile klasik azınlık saldırısını başlattı; bir sonraki hamlede b5 sürerek siyahın c6 piyonunu zayıflatmak istiyor.",
    "situationEn": "White has launched the minority attack with Rab1 and b4, ready to push b5 and shatter Black’s c6 pawn.",
    "questionTr": "Siyah b5 sürüşünü ...a6 ile mi frenlemeli yoksa ...b5 sürüp c4 karesini kontrol etmeye mi çalışmalı?",
    "questionEn": "Should Black restrain b5 with ...a6, or counterattack in the center / kingside with ...h6 and ...Ne4?",
    "avoidNoteTr": "Pasif bekleyiş beyazın b5–bxc6 sonrasında c6’da kalıcı geri kalmış piyon yaratmasına izin verir.",
    "avoidNoteEn": "Passive waiting allows b5 and bxc6, leaving Black saddled with a permanent backward c6 pawn.",
    "annotations": [
      {
        "orig": "b4",
        "dest": "b5",
        "brush": "red"
      },
      {
        "orig": "a7",
        "dest": "a6",
        "brush": "blue"
      },
      {
        "orig": "f6",
        "dest": "e4",
        "brush": "green"
      }
    ],
    "plans": [
      {
        "uci": "a7a6",
        "labelTr": "...a6 ile b5 kırışını yavaşlat ve a-hattını kontrol et",
        "labelEn": "...a6 to slow down b5 and keep queenside control",
        "explanationTr": "Beyazın hemen b5 sürmesini zorlaştırır; axb5 sonrası a-hattı siyaha karşı oyun sağlar.",
        "explanationEn": "Forces White to prepare b5 with a4, giving Black time to reorganize pieces and contest the a-file.",
        "followUp": [
          "a2a4",
          "h7h6",
          "g5f4",
          "f6h5"
        ]
      },
      {
        "uci": "h7h6",
        "labelTr": "...h6 ile fili sorgula ve şah kanadında karşı oyun kur",
        "labelEn": "...h6 to question the g5 bishop and prepare ...Ne4",
        "explanationTr": "Beyazın filini karar vermeye zorlar, şaha hava deliği açar ve ardından ...Ne4 / ...f5 karşı oyununa zemin hazırlar.",
        "explanationEn": "Creates luft, pushes the bishop back, and sets up active counterplay around the e4 square.",
        "followUp": [
          "g5h4",
          "a7a6",
          "a2a4",
          "f6e8"
        ]
      }
    ]
  },
  {
    id: 'pos_endgame_opposite_bishops',
    category: 'endgame',
    difficulty: 'intermediate',
    themeTr: 'Ters renkli filler',
    themeEn: 'Opposite-colored bishops',
    titleTr: 'Ters Renkli Fillerde Geçer Piyon',
    titleEn: 'Passed Pawns With Opposite-Colored Bishops',
    playerColor: 'w',
    fen: '8/5pk1/4p1p1/3pP2p/3P3P/4B1P1/5PK1/2b5 w - - 0 30',
    situationTr:
      'Beyazın bir piyonu fazla ama filler ters renkli. Siyahın c1 fili koyu karelerde serbest; beyazın e3 fili ise e5 piyonunu koruyor.',
    situationEn:
      'White is a pawn up, yet the bishops run on opposite colors. Black’s bishop on c1 is free on the dark squares, while White’s bishop on e3 guards e5.',
    questionTr:
      'Fili d2’ye çekip koyu kareleri mi tartışırsın, yoksa önce şahı f3 ile merkeze mi yürütürsün?',
    questionEn:
      'Challenge the dark squares with Bd2, or centralize the king first with Kf3?',
    avoidNoteTr:
      'Ters renkli fillerde şahı geride bırakıp yalnızca piyon sürmek, rakip filin blokaj kurmasına yeter.',
    avoidNoteEn:
      'Leaving the king idle and only pushing pawns lets the opposing bishop build a blockade.',
    annotations: [
      { orig: 'e5', brush: 'green' },
      { orig: 'c1', brush: 'red' },
      { orig: 'e3', dest: 'd2', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'e3d2',
        labelTr: 'Bd2 ile koyu karelerde fili sorgula',
        labelEn: 'Bd2 to challenge the dark-squared bishop',
        explanationTr:
          'c1 filini değişime veya geri çekilmeye zorlar; ardından şah f3–e3 üzerinden piyonlara yaklaşır.',
        explanationEn:
          'Forces the c1 bishop to trade or retreat, then the king walks toward the pawns via f3–e3.',
        followUp: ['c1b2', 'g2f3', 'g7f8', 'f3e3'],
      },
      {
        uci: 'g2f3',
        labelTr: 'Kf3 ile şahı önce merkeze çıkar',
        labelEn: 'Kf3 to centralize the king first',
        explanationTr:
          'Şahı e2–d3 rotasına hazırlar; fil henüz yerinde kalsa da siyahın koyu kare bloğu şah olmadan işlemez.',
        explanationEn:
          'Prepares the king march via e2–d3; even if the bishop stays put, Black’s dark-square bind needs the king.',
        followUp: ['c1b2', 'f3e2', 'g7f8', 'e3f4'],
      },
    ],
  },
  {
    id: 'pos_endgame_rook_open_file',
    category: 'endgame',
    difficulty: 'core',
    themeTr: 'Kale etkinliği',
    themeEn: 'Rook activity',
    titleTr: 'Açık c-Hattında Kale Değişimi mi, Şah mı?',
    titleEn: 'Trade on the c-File or Activate the King?',
    playerColor: 'w',
    fen: '2r3k1/5ppp/p3p3/1p6/1P6/P3P3/5PPP/2R3K1 w - - 0 24',
    situationTr:
      'Eşit kale oyunsonunda tek açık hat c. İki kale de hatta; değişim piyon yapısını, şah yürüyüşü ise etkinliği değiştirir.',
    situationEn:
      'An equal rook endgame with only the c-file open. Both rooks already occupy it; a trade changes the pawns, while a king march changes activity.',
    questionTr:
      'Rc5 ile değişime mi zorlarsın, yoksa Kf1 ile şahı oyuna mı sokarsın?',
    questionEn:
      'Force a trade with Rc5, or bring the king into play with Kf1?',
    avoidNoteTr:
      'Açık hattı bırakıp kaleyi pasif sıraya çekmek, rakibe yedinci sırayı hediye eder.',
    avoidNoteEn:
      'Abandoning the open file and dropping the rook to a passive rank gifts the seventh rank away.',
    annotations: [
      { orig: 'c1', dest: 'c5', brush: 'green' },
      { orig: 'c8', brush: 'red' },
      { orig: 'g1', dest: 'f1', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'c1c5',
        labelTr: 'Rc5 ile c-hattında değişime zorla',
        labelEn: 'Rc5 to force a trade on the c-file',
        explanationTr:
          'Kaleler değişince bxc5 geçer piyon üretir; şahın ardından f1–e2 ile merkeze yürür.',
        explanationEn:
          'After the trade, bxc5 creates a passer, and the king then walks toward the centre via f1–e2.',
        followUp: ['c8c5', 'b4c5', 'g8f8', 'g1f1'],
      },
      {
        uci: 'g1f1',
        labelTr: 'Kf1 ile şahı oyunsonuna sok',
        labelEn: 'Kf1 to activate the king first',
        explanationTr:
          'Hattı hemen bırakmaz; siyah değişirse şah e2–d3 üzerinden aktif kalır ve c2 şahını karşılar.',
        explanationEn:
          'Keeps the file contested; if Black trades, the king stays active via e2–d3 and meets a rook on c2.',
        followUp: ['c8c1', 'f1e2', 'c1c2', 'e2d3'],
      },
    ],
  },
  {
    id: 'pos_endgame_queen_central',
    category: 'endgame',
    difficulty: 'intermediate',
    themeTr: 'Vezir oyunsonu',
    themeEn: 'Queen endgame',
    titleTr: 'Vezir Oyunsonunda Merkez ve Şah Yolu',
    titleEn: 'Central Queen Play and King March',
    playerColor: 'w',
    fen: '6k1/5ppp/4p3/3pP3/3P4/4Q3/5PPP/6K1 w - - 0 28',
    situationTr:
      'Vezirler tahtada ve piyon yapısı kilitli. Beyaz vezir e3’te; siyah şah g8’de. Açık hat yok, tempo ve şah güvenliği belirleyici.',
    situationEn:
      'Queens remain and the pawn skeleton is locked. White’s queen sits on e3 and Black’s king is on g8. With no open file, tempi and king safety decide.',
    questionTr:
      'Qc3 ile veziri c hattına mı kaydırırsın, yoksa Kf1 ile şahı mı çıkarırsın?',
    questionEn:
      'Shift the queen to the c-file with Qc3, or bring the king out with Kf1?',
    avoidNoteTr:
      'Veziri kenarda tutup şahı birinci sırada bırakmak, siyahın ...Qb8–b1 fikirlerine kapı açar.',
    avoidNoteEn:
      'Keeping the queen idle and the king on the back rank invites ...Qb8–b1 ideas.',
    annotations: [
      { orig: 'e3', dest: 'c3', brush: 'green' },
      { orig: 'g1', dest: 'f1', brush: 'blue' },
      { orig: 'g8', brush: 'red' },
    ],
    plans: [
      {
        uci: 'e3c3',
        labelTr: 'Qc3 ile c-hattından sızmaya hazırlan',
        labelEn: 'Qc3 to prepare infiltration on the c-file',
        explanationTr:
          'Vezir c8 ve c7 üzerinden yedinci sıraya bakabilir; siyah şah f8–e7 ile merkeze kaçmak zorunda kalır.',
        explanationEn:
          'The queen can swing to c8 and c7 toward the seventh rank, forcing Black’s king toward f8–e7.',
        followUp: ['g8f8', 'c3c8', 'f8e7', 'c8c7'],
      },
      {
        uci: 'g1f1',
        labelTr: 'Kf1 ile şahı vezir oyunsonuna sok',
        labelEn: 'Kf1 to bring the king into the queen endgame',
        explanationTr:
          'Şah e2 üzerinden merkeze yürür; vezir sonra c3’e geçerek hem şahı korur hem c hattını yoklar.',
        explanationEn:
          'The king walks toward the centre via e2; the queen can later swing to c3, guarding the king and probing the c-file.',
        followUp: ['g8f8', 'f1e2', 'f8e7', 'e3c3'],
      },
    ],
  },
  {
    id: 'pos_endgame_knight_vs_bishop',
    category: 'endgame',
    difficulty: 'advanced',
    themeTr: 'At file karşı',
    themeEn: 'Knight versus bishop',
    titleTr: 'Atın d5 Karesi mi, Şahın Merkezi mi?',
    titleEn: 'Knight on d5 or King in the Centre?',
    playerColor: 'w',
    fen: '8/5pk1/4p1p1/3p3p/3P1N1P/4P1P1/5PK1/2b5 w - - 0 28',
    situationTr:
      'Beyazın atı f4’te, siyahın fili c1’de. d5 piyonu atın doğal hedefi; şah ise henüz g2’de bekliyor.',
    situationEn:
      'White’s knight is on f4 and Black’s bishop on c1. The d5 pawn is the knight’s natural target, while the king still waits on g2.',
    questionTr:
      'Nxd5 ile piyonu hemen mi alırsın, yoksa Kf3 ile şahı mı aktifleştirirsin?',
    questionEn:
      'Grab the pawn at once with Nxd5, or activate the king first with Kf3?',
    avoidNoteTr:
      'Atı kenarda tutup filin a3–b4 çaprazında serbest kalmasına izin vermek üstünlüğü azaltır.',
    avoidNoteEn:
      'Leaving the knight idle and allowing the bishop free play on a3–b4 wastes the positional trumps.',
    annotations: [
      { orig: 'f4', dest: 'd5', brush: 'green' },
      { orig: 'd5', brush: 'red' },
      { orig: 'g2', dest: 'f3', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'f4d5',
        labelTr: 'Nxd5 ile merkez piyonunu al',
        labelEn: 'Nxd5 to take the central pawn',
        explanationTr:
          'At d5’te hem e3’ü korur hem c3’e dönebilir; siyah fil a3’e çıksa da şah f3 ile oyuna girer.',
        explanationEn:
          'The knight on d5 guards e3 and can reroute to c3; even if the bishop reaches a3, the king joins via f3.',
        followUp: ['c1a3', 'd5c3', 'g7f6', 'g2f3'],
      },
      {
        uci: 'g2f3',
        labelTr: 'Kf3 ile şahı merkeze yaklaştır',
        labelEn: 'Kf3 to bring the king toward the centre',
        explanationTr:
          'Piyonu hemen almadan şahı e2’ye hazırlar; at d3 karesinden hem d5’i hem c5’i gözetler.',
        explanationEn:
          'Prepares Ke2 without grabbing at once; the knight on d3 then eyes both d5 and c5.',
        followUp: ['c1a3', 'f3e2', 'a3b4', 'f4d3'],
      },
    ],
  },
  {
    id: 'pos_attack_iqp_kingside',
    category: 'attack',
    difficulty: 'intermediate',
    themeTr: 'İzole piyon saldırısı',
    themeEn: 'Isolated-pawn attack',
    titleTr: 'İzole d-Piyonuyla Şah Kanadı Baskısı',
    titleEn: 'Kingside Pressure With an Isolated Queen Pawn',
    playerColor: 'w',
    fen: 'r1bqr1k1/pp2bppp/2n2n2/3p2B1/3P4/2NB1N2/PP3PPP/R2Q1RK1 w - - 1 11',
    situationTr:
      'Klasik IQP konumu. Beyazın d3 fili ve g5 fili şah kanadına bakıyor; siyah ...Re8 ile e hattını tuttu.',
    situationEn:
      'A classical IQP position. White’s bishops on d3 and g5 point toward the kingside, while Black has claimed the e-file with ...Re8.',
    questionTr:
      'Re1 ile e hattını mı tartışırsın, yoksa Qc2 ile h7’ye pil mi kurarsın?',
    questionEn:
      'Contest the e-file with Re1, or build a battery toward h7 with Qc2?',
    avoidNoteTr:
      'İzole piyonu olan taraf taşları değiştirip saldırıyı bırakırsa d4 piyonu oyunsonunda zayıf kalır.',
    avoidNoteEn:
      'Trading pieces and dropping the attack leaves the isolated d4 pawn weak in the endgame.',
    annotations: [
      { orig: 'd3', dest: 'h7', brush: 'green' },
      { orig: 'g5', dest: 'f6', brush: 'blue' },
      { orig: 'd4', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'f1e1',
        labelTr: 'Re1 ile e-hattını dengele ve veziri c2’ye al',
        labelEn: 'Re1 to contest the e-file and swing the queen to c2',
        explanationTr:
          'Kaleyi e hattına koyar, ardından Qc2 ile h7’ye ikinci bakış ekler; at e2 üzerinden f4’e gidebilir.',
        explanationEn:
          'Places a rook on the e-file, then Qc2 adds a second glance at h7; the knight can later hop via e2 toward f4.',
        followUp: ['c8g4', 'd1c2', 'g7g6', 'c3e2'],
      },
      {
        uci: 'd1c2',
        labelTr: 'Qc2 ile h7 pilini hemen kur',
        labelEn: 'Qc2 to build the h7 battery at once',
        explanationTr:
          'd3 filiyle h7’ye pil kurar; Rad1 ve Ne5 fikirleriyle merkezi ve şah kanadını birlikte tutar.',
        explanationEn:
          'Forms a battery with the d3 bishop against h7, then Rad1 and Ne5 keep both the centre and kingside in view.',
        followUp: ['g7g6', 'a1d1', 'c8e6', 'f3e5'],
      },
    ],
  },
  {
    id: 'pos_attack_opposite_castling',
    category: 'attack',
    difficulty: 'advanced',
    themeTr: 'Karşıt rok saldırısı',
    themeEn: 'Opposite-side castling attack',
    titleTr: 'Sicilya’da Karşıt Rok Yarışı',
    titleEn: 'Opposite-Side Castling Race in the Sicilian',
    playerColor: 'w',
    fen: 'r2q1rk1/3nbppp/p2pbn2/1p2p3/4P1P1/1NN1BP2/PPPQ2PP/2KR1B1R w - - 0 12',
    situationTr:
      'Beyaz uzun, siyah kısa rok yaptı. g4 sürülmüş; siyah ...b5 ile vezir kanadında karşı oyun arıyor.',
    situationEn:
      'White has castled long and Black short. The g4 pawn is already advanced, while Black seeks queenside counterplay with ...b5.',
    questionTr:
      'g5 ile f6 atını mı kovarsın, yoksa h4 ile piyon fırtınasını mı genişletirsin?',
    questionEn:
      'Chase the f6 knight with g5, or widen the pawn storm with h4?',
    avoidNoteTr:
      'Karşıt rokta yavaş gelişim, siyahın ...b4 ve ...Rc8 ile c hattından içeri girmesine izin verir.',
    avoidNoteEn:
      'Slow development with opposite castling lets Black break in with ...b4 and ...Rc8.',
    annotations: [
      { orig: 'g4', dest: 'g5', brush: 'green' },
      { orig: 'b5', dest: 'b4', brush: 'red' },
      { orig: 'c1', brush: 'yellow' },
    ],
    plans: [
      {
        uci: 'g4g5',
        labelTr: 'g5 ile f6 atını şah kanadından uzaklaştır',
        labelEn: 'g5 to drive the f6 knight from the kingside',
        explanationTr:
          'At h5’e çekilince Kb1 şahı güvenli tutar; Be2 ile f1 fili de saldırıya katılır.',
        explanationEn:
          'Once the knight drops to h5, Kb1 keeps the king safe and Be2 brings the f1 bishop into the attack.',
        followUp: ['f6h5', 'c1b1', 'a8c8', 'f1e2'],
      },
      {
        uci: 'h2h4',
        labelTr: 'h4 ile piyon fırtınasını iki koldan büyüt',
        labelEn: 'h4 to widen the pawn storm on both files',
        explanationTr:
          'h4–h5 fikrini hazırlar; siyah ...b4 sürerse Nd5 ile e6 filini ve merkezi aynı anda sorar.',
        explanationEn:
          'Prepares h4–h5; if Black plays ...b4, Nd5 questions both the e6 bishop and the centre.',
        followUp: ['b5b4', 'c3d5', 'e6d5', 'e4d5'],
      },
    ],
  },
  {
    id: 'pos_attack_french_opposite',
    category: 'attack',
    difficulty: 'intermediate',
    themeTr: 'Uzun rok saldırısı',
    themeEn: 'Queenside-castle attack',
    titleTr: 'Fransız’da Uzun Rok Sonrası Şah Kanadı',
    titleEn: 'Kingside Play After Castling Long in the French',
    playerColor: 'w',
    fen: 'r1b2rk1/pp1nqppp/2n1p3/3pP3/2pP1P2/2N2N2/PPPQ2PP/2KR1B1R w - - 0 11',
    situationTr:
      'Beyaz uzun rok yaptı ve e5–f4 zinciriyle alan aldı. Siyah ...c4 ile vezir kanadını kilitledi; şah kanadı piyonları henüz duruyor.',
    situationEn:
      'White has castled long and gained space with the e5–f4 chain. Black locked the queenside with ...c4, while the kingside pawns are still at home.',
    questionTr:
      'h4 ile şah kanadında alan mı alırsın, yoksa Bd3 ile fili saldırı çaprazına mı koyarsın?',
    questionEn:
      'Gain kingside space with h4, or place the bishop on the attacking diagonal with Bd3?',
    avoidNoteTr:
      'c4 piyonunu görmezden gelip şahı c1’de bırakmak, ...b5–b4 kırışına tempo verir.',
    avoidNoteEn:
      'Ignoring the c4 pawn and leaving the king on c1 gives ...b5–b4 a free tempo.',
    annotations: [
      { orig: 'h2', dest: 'h4', brush: 'green' },
      { orig: 'f1', dest: 'd3', brush: 'blue' },
      { orig: 'c4', brush: 'red' },
    ],
    plans: [
      {
        uci: 'h2h4',
        labelTr: 'h4 ile şah kanadı piyonlarını harekete geçir',
        labelEn: 'h4 to start the kingside pawns moving',
        explanationTr:
          'h5 fikrini hazırlar; Be2 fili geliştirir ve Kb1 şahı ...b4 öncesi güvenli kareye çeker.',
        explanationEn:
          'Prepares h5; Be2 develops the bishop and Kb1 tucks the king away before ...b4.',
        followUp: ['b7b5', 'f1e2', 'a7a5', 'c1b1'],
      },
      {
        uci: 'f1d3',
        labelTr: 'Bd3 ile fili h7 çaprazına yerleştir',
        labelEn: 'Bd3 to place the bishop on the h7 diagonal',
        explanationTr:
          'Fil en aktif çapraza çıkar; Ne2 atı c3’ten çekilerek hem d4’ü korur hem f4’e yol açar.',
        explanationEn:
          'The bishop reaches its most active diagonal; Ne2 leaves c3, guards d4, and frees the f-pawn.',
        followUp: ['b7b5', 'c3e2', 'a7a5', 'c1b1'],
      },
    ],
  },
  {
    id: 'pos_attack_kid_bayonet',
    category: 'attack',
    difficulty: 'intermediate',
    themeTr: 'Kanat yarışı',
    themeEn: 'Opposite-wing race',
    titleTr: 'Şah Hint’te ...f5 Sonrası Beyazın Yanıtı',
    titleEn: 'White’s Reply After ...f5 in the King’s Indian',
    playerColor: 'w',
    fen: 'r1bq1rk1/pppnn1bp/3p2p1/3Ppp2/2P1P3/2N2P2/PP2B1PP/R1BQNRK1 w - - 0 11',
    situationTr:
      'Klasik Şah Hint: merkez kilitli, siyah ...f5 ile şah kanadına vurdu. Beyazın e1 atı henüz d3’e çıkmadı.',
    situationEn:
      'A classical King’s Indian: the centre is locked and Black has struck with ...f5. White’s knight on e1 has not yet reached d3.',
    questionTr:
      'g4 ile ...f5’i yerinde mi karşılarsın, yoksa Nd3 ile atı vezir kanadı planına mı bağlarsın?',
    questionEn:
      'Meet ...f5 on the spot with g4, or tie the knight to the queenside plan with Nd3?',
    avoidNoteTr:
      'f5 piyonunu umursamadan yalnızca c5 kırmak, siyahın ...f4–g5 fırtınasını hızlandırır.',
    avoidNoteEn:
      'Ignoring the f5 pawn and only racing with c5 speeds up Black’s ...f4–g5 storm.',
    annotations: [
      { orig: 'f5', dest: 'f4', brush: 'red' },
      { orig: 'g2', dest: 'g4', brush: 'green' },
      { orig: 'e1', dest: 'd3', brush: 'blue' },
    ],
    plans: [
      {
        uci: 'g2g4',
        labelTr: 'g4 ile f5 piyonunu yerinde sorgula',
        labelEn: 'g4 to challenge the f5 pawn at once',
        explanationTr:
          '...f4 gelirse Ng2 atı f4’ü gözetler; Kh1 şahı g hattı açılmadan önce kenara çeker.',
        explanationEn:
          'If ...f4 comes, Ng2 watches f4, and Kh1 steps the king aside before the g-file can open.',
        followUp: ['f5f4', 'e1g2', 'd7f6', 'g1h1'],
      },
      {
        uci: 'e1d3',
        labelTr: 'Nd3 ile atı c5 kırışına bağla',
        labelEn: 'Nd3 to tie the knight to the c5 break',
        explanationTr:
          'At d3’te hem c5’i hem e5/f4 karelerini tutar; Bd2 fili gelişir ve a4 vezir kanadını sabitler.',
        explanationEn:
          'The knight on d3 covers c5 and the e5/f4 squares; Bd2 develops the bishop and a4 clamps the queenside.',
        followUp: ['f5f4', 'c1d2', 'g6g5', 'a2a4'],
      },
    ],
  },
];
