import type { OpeningCourse } from './types.ts';

export const SICILIAN_NAJDORF_COURSE: OpeningCourse = {
  id: 'course_sicilian_najdorf',
  eco: 'B90',
  side: 'b',
  difficulty: 'sharp',
  ecoFamilies: ['Sicilian Defense'],
  titleTr: 'Sicilya Savunması: Najdorf Ustalık Kursu',
  titleEn: 'Sicilian Defense: Najdorf Masterclass',
  taglineTr: '1...c5 asimetrisinden 5...a6! felsefesine ve Beyazın tüm 6. hamle silahlarına karşı tam rehber.',
  taglineEn: 'From the 1...c5 asymmetry and 5...a6! philosophy to concrete antidotes against every White 6th move.',
  whyPlayTr:
    'Sicilya Najdorf, Siyahla beraberliğe razı olmadan kazanmak için oynanan en keskin ve en saygın silahtır. Bobby Fischer ve Garry Kasparov’un dünya şampiyonluğu silahı olan bu yapı, Siyahın kanat piyonunu (c5) Beyazın merkez piyonuyla (d4) değişerek yarı açık c dikeyi ve 2’ye 1 merkez piyon üstünlüğü elde etmesine dayanır.',
  whyPlayEn:
    'The Sicilian Najdorf is Black’s sharpest and most respected weapon for playing for a win against 1.e4. Championed by Bobby Fischer and Garry Kasparov, it trades a flank pawn (c5) for White’s central d4 pawn, giving Black a semi-open c-file and a 2-to-1 central pawn majority.',
  structureTr: 'Yarı açık c dikeyi · d6–e5 veya d6–e6 (Scheveningen) piyon yapıları · b5 vezir kanadı genişlemesi. ...cxd4 sonrası c hattı Siyah kaleye açılır; ...e5 veya ...e6 merkezdeki piyon çoğunluğunu belirler.',
  structureEn: 'Semi-open c-file · d6–e5 (Boleslavsky) or d6–e6 (Scheveningen) structures · queenside ...b5 expansion. After ...cxd4 the c-file opens for Black’s rook, and ...e5 or ...e6 decides how the central majority is used.',
  idealSquaresTr: 'Atlar: f6 ve d7 (b6–c4 rotası) · Filler: e6/b7 ve e7 · Vezir: c7 · Kale: c8. c7 veziri ve c8 kalesi yarı açık c hattını kullanır; d7 atı b6 üzerinden c4’e yönelir.',
  idealSquaresEn: 'Knights: f6 and d7 (routing to b6–c4) · Bishops: e6/b7 and e7 · Queen: c7 · Rook: c8. The queen on c7 and rook on c8 use the semi-open c-file, and the d7 knight heads for c4 via b6.',
  watchOutTr: 'd5 boşluğunu Beyaz taşlara bedava bırakma ve şahın merkezdeyken e4–e5 veya f4–f5 kırışlarını gözden kaçırma.',
  watchOutEn: 'Never surrender the d5 outpost for free, and always watch for e4–e5 or f4–f5 breaks while your king is still uncastled.',
  goldenRules: [
    {
      titleTr: 'c5 = Kanat Piyonuna Merkez Piyonu',
      titleEn: 'c5 = Flank Pawn for Center Pawn',
      textTr: 'Beyaz 3.d4 sürünce 3...cxd4 ile hemen değiş: Oyunsonuna gidildikçe 2 merkez piyonun (d+e) Beyazın tek e piyonuna üstün gelir.',
      textEn: 'When White plays 3.d4, capture 3...cxd4: your two central pawns (d+e) outnumber White’s lone e-pawn in the long run.',
    },
    {
      titleTr: '5...a6! = b5 Kilidi + Bekleme Hamlesi',
      titleEn: '5...a6! = The b5 Lock & Waiting Move',
      textTr: '5...a6 taş geliştirmez ama Bb5+, Ndb5 ve Ncb5 tehditlerinin tamamını keser; ...e5 ve ...b5 hazırlarken Beyazdan kartlarını açmasını ister.',
      textEn: '5...a6 develops no piece yet stops Bb5+, Ndb5, and Ncb5 all at once, prepares ...e5 and ...b5, and asks White to declare their plan first.',
    },
    {
      titleTr: 'd5 Karesi Hayat Hattıdır',
      titleEn: 'Control the d5 Square',
      textTr: '...e5 oynadığında d5 zayıflar ama geçici olarak dinamiktir: Be6, Nbd7 ve ...d5 kırışıyla bu kareyi telafi edersin.',
      textEn: 'Pushing ...e5 creates a hole on d5, which is dynamic—not fatal—as long as you fight for it with ...Be6, ...Nbd7, and a timely ...d5 break.',
    },
    {
      titleTr: 'Vezir Kanadında Hızlı Karşı Oyun',
      titleEn: 'Fast Queenside Counterplay',
      textTr: 'Beyaz şah kanadından (f4–g4) gelirken sen c8 kalesi, Qc7, ...b5 ve ...Nc4 ile vezir kanadında hızla karşı saldırı kur.',
      textEn: 'While White storms the kingside (f4–g4), generate swift counterplay with ...Rc8, ...Qc7, ...b5, and ...Nc4.',
    },
  ],
  chapters: [
    // =========================================================================
    // CHAPTER 1: 1.e4 c5 Foundations & Why 5...a6!
    // =========================================================================
    {
      id: 'najdorf_intro_a6',
      titleTr: '1. Bölüm: 1...c5 Mantığı & 5...a6! Neden Oynanır?',
      titleEn: 'Chapter 1: Why 1...c5 and the Magic of 5...a6!',
      summaryTr: 'İlk 5 hamlenin her birinin stratejik anlamı, c5 sonrası Beyazın seçenekleri ve 5...a6! hamlesinin 4 gizli görevi.',
      summaryEn: 'The strategic meaning of every single move from 1.e4 c5 to 5...a6!, plus White’s key 6th-move weapons.',
      tabiyaPly: 10,
      steps: [
        {
          san: 'e4',
          whyTr: 'Beyaz merkezi (d5–f5) tutar ve f1 fili ile d1 vezirinin çaprazlarını anında açar.',
          whyEn: 'White claims central space (d5–f5) and immediately opens diagonals for the f1 bishop and d1 queen.',
          arrows: [
            { orig: 'e4', dest: 'd5', brush: 'green' },
            { orig: 'e4', dest: 'f5', brush: 'green' },
            { orig: 'f1', dest: 'c4', brush: 'blue' },
          ],
        },
        {
          san: 'c5',
          whyTr: 'Sicilya Savunması! Siyah simetriyi ilk hamlede bozar: kanat piyonuyla d4 karesine baskı kurar ve merkez piyonuyla değişime hazırlanır.',
          whyEn: 'The Sicilian Defense! Black breaks symmetry on move 1, attacking d4 with a flank pawn to trade for White’s central d-pawn.',
          arrows: [
            { orig: 'c5', dest: 'd4', brush: 'green' },
            { orig: 'd4', brush: 'yellow' },
            { orig: 'c8', dest: 'c1', brush: 'blue' },
          ],
          opponentThreats: [
            {
              san: 'c3',
              labelTr: 'Alapin (2.c3)',
              labelEn: 'Alapin (2.c3)',
              threatTr: 'Beyaz 3.d4 sürüp cxd4 sonrası piyonla geri alarak tam merkez (d4+e4) kurmak istiyor.',
              threatEn: 'White plans 3.d4 and cxd4 4.cxd4 to build a full d4+e4 pawn center.',
              replyTr: '2...Nf6! veya 2...d5! ile Beyazın e4 piyonuna hemen karşı saldırı yap.',
              replyEn: 'Strike back immediately with 2...Nf6! or 2...d5! attacking e4.',
              arrows: [
                { orig: 'c3', dest: 'd4', brush: 'red' },
                { orig: 'd2', dest: 'd4', brush: 'red' },
                { orig: 'g8', dest: 'f6', brush: 'green' },
              ],
              jumpChapterId: 'najdorf_anti_sicilians',
            },
            {
              san: 'Nc3',
              labelTr: 'Kapalı Sicilya (2.Nc3)',
              labelEn: 'Closed Sicilian (2.Nc3)',
              threatTr: 'Beyaz açık teoriden kaçıp g3–Bg2–d3–f4 ile şah kanadından saldırmak istiyor.',
              threatEn: 'White avoids open theory and prepares a slow g3–Bg2–f4 kingside attack.',
              replyTr: '2...Nc6, ...g6, ...Bg7 ve ...Rb8–b5 ile vezir kanadında rahatça genişle.',
              replyEn: 'Counter calmly with 2...Nc6, ...g6, ...Bg7, and ...Rb8–b5 on the queenside.',
              arrows: [
                { orig: 'c3', dest: 'd5', brush: 'red' },
                { orig: 'f2', dest: 'f4', brush: 'yellow' },
                { orig: 'b8', dest: 'c6', brush: 'green' },
              ],
            },
          ],
        },
        {
          san: 'Nf3',
          whyTr: 'Beyaz Açık Sicilya’ya yönelir: atını doğal kareye çıkarıp 3.d4 kırışını hazırlar.',
          whyEn: 'White heads for the Open Sicilian, developing the knight and preparing the 3.d4 central break.',
          arrows: [
            { orig: 'f3', dest: 'd4', brush: 'red' },
            { orig: 'd2', dest: 'd4', brush: 'red' },
          ],
        },
        {
          san: 'd6',
          whyTr: 'Najdorf kapısı! d6 piyonu Beyazın e4–e5 sürüşünü engeller, c8 filinin yolunu açar ve b8 atını c6’ya bağlamadan esnek bırakır.',
          whyEn: 'The Najdorf move order! 2...d6 stops e4–e5, frees the c8 bishop, and keeps the b8 knight flexible (often going to d7 instead of c6).',
          arrows: [
            { orig: 'd6', dest: 'e5', brush: 'green' },
            { orig: 'c8', dest: 'e6', brush: 'blue' },
            { orig: 'b8', dest: 'd7', brush: 'blue' },
          ],
          opponentThreats: [
            {
              san: 'Bb5+',
              labelTr: 'Moskova (3.Bb5+)',
              labelEn: 'Moscow (3.Bb5+)',
              threatTr: 'Beyaz 3.d4 yerine şah çekip konumu sakinleştirmek ve fil çiftini/yapıyı bozmak istiyor.',
              threatEn: 'White sidesteps the Najdorf with a check to simplify into a positional squeeze.',
              replyTr: '3...Bd7! ile hemen fil değişimine zorla; vezirle geri alıp rahat gelişirsin.',
              replyEn: 'Meet it calmly with 3...Bd7! trading off White’s active bishop cleanly.',
              arrows: [
                { orig: 'b5', dest: 'e8', brush: 'red' },
                { orig: 'c8', dest: 'd7', brush: 'green' },
              ],
              jumpChapterId: 'najdorf_anti_sicilians',
            },
          ],
        },
        {
          san: 'd4',
          whyTr: 'Beyaz merkezi açarak gelişim üstünlüğü ve taşlarına açık hatlar kazanmaya çalışır.',
          whyEn: 'White rips open the center to claim space and open lines for an early initiative.',
          arrows: [
            { orig: 'd4', dest: 'c5', brush: 'red' },
            { orig: 'c1', dest: 'e3', brush: 'yellow' },
          ],
        },
        {
          san: 'cxd4',
          whyTr: 'Sicilya’nın temel takası! Kanat piyonunla Beyazın d4 merkez piyonunu ortadan kaldırıp c dikeyini kalene açarsın.',
          whyEn: 'The signature Sicilian exchange! You remove White’s central d-pawn with a flank pawn and open the c-file for your rook.',
          arrows: [
            { orig: 'c8', dest: 'c1', brush: 'green' },
            { orig: 'd6', brush: 'blue' },
            { orig: 'e7', brush: 'blue' },
          ],
        },
        {
          san: 'Nxd4',
          whyTr: 'Beyaz atını merkeze yerleştirir; buradan b5, f5 ve c6 karelerine baskı kurabilir.',
          whyEn: 'White centralizes the knight, eyeing key squares such as b5, f5, and c6.',
          arrows: [
            { orig: 'd4', dest: 'b5', brush: 'red' },
            { orig: 'd4', dest: 'f5', brush: 'yellow' },
          ],
        },
        {
          san: 'Nf6',
          whyTr: 'Tempo ile gelişim! Siyah hemen e4 piyonuna saldırarak Beyazı 5.Nc3 oynamaya mecbur bırakır (böylece Beyaz c2–c4 Maroczy kuramaz).',
          whyEn: 'Development with tempo! Attacking e4 forces 5.Nc3, preventing White from setting up a Maroczy Bind with c2–c4.',
          arrows: [
            { orig: 'f6', dest: 'e4', brush: 'green' },
            { orig: 'b1', dest: 'c3', brush: 'yellow' },
          ],
          pitfall: {
            badSan: 'a6',
            whyBadTr: '4...a6? erken olur çünkü e4’e baskı yokken Beyaz 5.c4! (Maroczy Bağı) oynayıp Siyahın ...d5 ve ...b5 sürüşlerini kalıcı olarak kilitler.',
            whyBadEn: '4...a6? is premature: without pressure on e4, White plays 5.c4! (Maroczy Bind) and clamps down on d5 and b5.',
            arrows: [
              { orig: 'c2', dest: 'c4', brush: 'red' },
              { orig: 'c4', dest: 'd5', brush: 'red' },
            ],
          },
        },
        {
          san: 'Nc3',
          whyTr: 'Beyaz e4’ü savunurken d5 ve b5 karelerine destek verir. Artık tahtada keskin bir yarış başlıyor.',
          whyEn: 'White defends e4 while adding control over d5 and b5. The real battle begins here.',
          arrows: [
            { orig: 'c3', dest: 'e4', brush: 'blue' },
            { orig: 'c3', dest: 'd5', brush: 'red' },
            { orig: 'c3', dest: 'b5', brush: 'red' },
          ],
        },
        {
          san: 'a6',
          whyTr: 'NAJDORF İMZASI (5...a6!) — Dört iş birden: (1) Bb5+, Ndb5, Ncb5 girişlerini keser; (2) ...e5 sonrası d4 atının b5’e kaçmasını önler; (3) ...b5 genişlemesini hazırlar; (4) Beyaza önce 6. hamlesini göstermesini söyler!',
          whyEn: 'THE NAJDORF SIGNATURE (5...a6!) — Four jobs in one move: (1) stops Bb5+, Ndb5, and Ncb5; (2) prepares ...e5 without allowing Ndb5; (3) prepares ...b5 expansion; (4) asks White to reveal their 6th-move setup first!',
          arrows: [
            { orig: 'a6', dest: 'b5', brush: 'green' },
            { orig: 'b5', brush: 'yellow' },
            { orig: 'e7', dest: 'e5', brush: 'blue' },
            { orig: 'b7', dest: 'b5', brush: 'green' },
          ],
          pitfall: {
            badSan: 'e5',
            whyBadTr: '5...e5? 5...a6 olmadan oynanırsa 6.Bb5+! gelir; Siyah d5 karesini ve taş koordinasyonunu kaybeder.',
            whyBadEn: 'Playing 5...e5? without 5...a6 allows 6.Bb5+!, disrupting Black’s pieces and conceding d5.',
            arrows: [
              { orig: 'f1', dest: 'b5', brush: 'red' },
              { orig: 'b5', dest: 'e8', brush: 'red' },
            ],
          },
          opponentThreats: [
            {
              san: 'Be3',
              labelTr: 'İngiliz Saldırısı (6.Be3)',
              labelEn: 'English Attack (6.Be3)',
              threatTr: 'Beyaz f3, Qd2, O-O-O ve g4–h4 ile şah kanadında mat fırtınası kurmayı planlıyor.',
              threatEn: 'White aims for f3, Qd2, O-O-O, and a fierce g4–h4 kingside pawn storm.',
              replyTr: '6...e5! ile d4 atını b3’e kov, sonra Be6–Be7–O-O–Nbd7 ve ...b5 ile karşı saldır.',
              replyEn: 'Kick the knight with 6...e5!, then play ...Be6, ...Be7, ...O-O, ...Nbd7, and ...b5.',
              arrows: [
                { orig: 'c1', dest: 'e3', brush: 'red' },
                { orig: 'f2', dest: 'f3', brush: 'yellow' },
                { orig: 'e7', dest: 'e5', brush: 'green' },
              ],
              jumpChapterId: 'najdorf_english_be3',
            },
            {
              san: 'Bg5',
              labelTr: 'Ana Hat (6.Bg5)',
              labelEn: 'Main Line (6.Bg5)',
              threatTr: 'En keskin test: f6 atını açmaza alıp f4, Qf3 ve e5/f5 yarmasıyla merkezi patlatmak istiyor.',
              threatEn: 'The sharpest test: pins f6 and prepares f4, Qf3, and a violent e5 or f5 break.',
              replyTr: '6...e6! ile d5’i kapat ve Be7–Qc7–Nbd7 ile açmazı sağlamca çöz.',
              replyEn: 'Play 6...e6! to seal the diagonal, then unpin solidly with ...Be7, ...Qc7, and ...Nbd7.',
              arrows: [
                { orig: 'c1', dest: 'g5', brush: 'red' },
                { orig: 'g5', dest: 'f6', brush: 'red' },
                { orig: 'e7', dest: 'e6', brush: 'green' },
              ],
              jumpChapterId: 'najdorf_main_bg5',
            },
            {
              san: 'Be2',
              labelTr: 'Klasik (6.Be2)',
              labelEn: 'Classical (6.Be2)',
              threatTr: 'Sakin ama zehirli: O-O, Be3, f4 ve d5 karesine uzun vadeli konumsal baskı kurmak istiyor.',
              threatEn: 'Calm yet venomous: plans O-O, Be3, f4, and long-term positional pressure on d5.',
              replyTr: '6...e5! ile hemen merkez alanı al, ardından Be7, O-O, Be6 ve ...d5 kırışı ara.',
              replyEn: 'Grab central space with 6...e5!, followed by ...Be7, ...O-O, ...Be6, and fighting for ...d5.',
              arrows: [
                { orig: 'f1', dest: 'e2', brush: 'red' },
                { orig: 'f2', dest: 'f4', brush: 'yellow' },
                { orig: 'e7', dest: 'e5', brush: 'green' },
              ],
              jumpChapterId: 'najdorf_classical_be2',
            },
            {
              san: 'Bc4',
              labelTr: 'Fischer–Sozin (6.Bc4)',
              labelEn: 'Fischer–Sozin (6.Bc4)',
              threatTr: 'Fil c4’ten f7 ve e6’ya nişan alır; Bb3, f4–f5 ve Bxe6 fedalarıyla saldırmak ister.',
              threatEn: 'The bishop aims directly at e6/f7, preparing Bb3, f4–f5, and sacrificial attacks.',
              replyTr: '6...e6! ile çaprazı hemen körelt, ardından 7...b5! ile alan ve tempo kazan.',
              replyEn: 'Blunt the diagonal at once with 6...e6!, then seize space with 7...b5!.',
              arrows: [
                { orig: 'f1', dest: 'c4', brush: 'red' },
                { orig: 'c4', dest: 'f7', brush: 'red' },
                { orig: 'e7', dest: 'e6', brush: 'green' },
              ],
              jumpChapterId: 'najdorf_sozin_bc4',
            },
          ],
        },
      ],
      takeawaysTr: [
        '4...Nf6 mutlaka 5...a6’dan önce oynanır — yoksa Beyaz 5.c4 ile Maroczy Bağı kurar.',
        '5...a6! hem b5 karesini kilitler hem de ...e5 ve ...b5 planlarının kapısını açar.',
        '5...a6 sonrası Beyazın 4 büyük silahı (6.Be3, 6.Bg5, 6.Be2, 6.Bc4) farklı yanıt ister; planını Beyazın 6. hamlesine göre seç.',
      ],
      takeawaysEn: [
        'Always play 4...Nf6 before 5...a6, or White clamps down with 5.c4 (Maroczy Bind).',
        '5...a6! locks out b5 intrusions while preparing both ...e5 and ...b5.',
        'White’s four main 6th moves (Be3, Bg5, Be2, Bc4) each ask a different question—match your setup to White’s choice.',
      ],
    },

    // =========================================================================
    // CHAPTER 2: English Attack (6.Be3 e5!)
    // =========================================================================
    {
      id: 'najdorf_english_be3',
      titleTr: '2. Bölüm: İngiliz Saldırısı’na Karşı (6.Be3 e5!)',
      titleEn: 'Chapter 2: Meeting the English Attack (6.Be3 e5!)',
      summaryTr: 'Modern GM favorisi 6.Be3’e karşı 6...e5! ile merkezi kilitleme ve ters kanat rok yarışında vezir kanadı fırtınası.',
      summaryEn: 'Meeting modern chess’s #1 test (6.Be3) with 6...e5!, contesting d5, and launching queenside counterplay.',
      tabiyaPly: 18,
      steps: [
        {
          san: 'e4',
          whyTr: 'Standart başlangıç: d5 ve f5 karelerini tutar, f1 fili ile d1 vezirinin yolunu açar.', whyEn: 'Standard opening move: controls d5 and f5 and opens lines for the f1 bishop and d1 queen.',
          arrows: [{ orig: 'e4', dest: 'd5', brush: 'blue' }],
        },
        {
          san: 'c5',
          whyTr: 'c5, d4 karesi için asimetrik mücadele başlatır. Kanat piyonu merkez piyonuyla değişmeye hazırlanır.',
          whyEn: 'c5 starts an asymmetric fight for d4. The flank pawn prepares to trade itself for White’s central pawn.',
          arrows: [{ orig: 'c5', dest: 'd4', brush: 'green' }],
        },
        {
          san: 'Nf3',
          whyTr: 'Açık Sicilya hazırlığı.',
          whyEn: 'Preparing the Open Sicilian.',
          arrows: [{ orig: 'f3', dest: 'd4', brush: 'red' }],
        },
        {
          san: 'd6',
          whyTr: 'd6, e5 karesini tutar ve Najdorf hamle sırasını korur. ...a6 gelmeden merkez erken açılmaz.',
          whyEn: 'd6 holds the e5 square and keeps the Najdorf move order. The centre is not opened early, before ...a6.',
          arrows: [{ orig: 'd6', dest: 'e5', brush: 'green' }],
        },
        {
          san: 'd4',
          whyTr: 'Merkez kırışı: e5 karesini tutar ve c1 filinin çaprazını açar.', whyEn: 'Central break: controls e5 and opens a diagonal for the c1 bishop.',
          arrows: [{ orig: 'd4', dest: 'c5', brush: 'red' }],
        },
        {
          san: 'cxd4',
          whyTr: 'c piyonu d4’ü alır. Yarı açık c hattı Siyah kaleye açılır ve merkezde piyon çoğunluğu doğar.',
          whyEn: 'The c-pawn takes on d4. The semi-open c-file opens for Black’s rook, and a central pawn majority appears.',
          arrows: [{ orig: 'c8', dest: 'c1', brush: 'green' }],
        },
        {
          san: 'Nxd4',
          whyTr: 'Merkez atı: d4 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Centralized knight: from d4 it watches the central pawns and clears a path for the other pieces.',
          arrows: [{ orig: 'd4', brush: 'yellow' }],
        },
        {
          san: 'Nf6',
          whyTr: 'At f6’ya çıkar. e4 piyonuna tempo ile saldırır ve Beyazı merkezi savunmaya zorlar.',
          whyEn: 'The knight comes to f6. It attacks the e4 pawn with tempo and forces White to defend the centre.',
          arrows: [{ orig: 'f6', dest: 'e4', brush: 'green' }],
        },
        {
          san: 'Nc3',
          whyTr: 'e4 savunması: c3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Defending e4: from c3 it watches the central pawns and clears a path for the other pieces.',
          arrows: [{ orig: 'c3', dest: 'e4', brush: 'blue' }],
        },
        {
          san: 'a6',
          whyTr: 'a6, b5 karesini hazırlar ve Bb5+ fikrini keser. Najdorf tabiyası bu yüzden kurulur.',
          whyEn: 'a6 prepares the b5 square and stops the Bb5+ idea. That is why the Najdorf tabiya is built this way.',
          arrows: [{ orig: 'a6', dest: 'b5', brush: 'green' }],
        },
        {
          san: 'Be3',
          whyTr: 'İngiliz Saldırısı! Beyaz f3, Qd2, O-O-O ve g4–h4 ile şah kanadından mat saldırısına hazırlanıyor.',
          whyEn: 'The English Attack! White gears up for f3, Qd2, O-O-O, and a kingside g4–h4 pawn storm.',
          arrows: [
            { orig: 'c1', dest: 'e3', brush: 'red' },
            { orig: 'f2', dest: 'f3', brush: 'red' },
            { orig: 'd1', dest: 'd2', brush: 'yellow' },
          ],
        },
        {
          san: 'e5',
          whyTr: 'Keskin Najdorf darbesi! 5...a6 sayesinde at b5’e kaçamaz; b3’e çekilmek zorunda kalır ve f8 filinin önü açılır.',
          whyEn: 'The crisp Najdorf thrust! Thanks to 5...a6, the knight cannot jump to b5—it gets pushed to b3 while Black frees the f8 bishop.',
          arrows: [
            { orig: 'e5', dest: 'd4', brush: 'green' },
            { orig: 'd4', dest: 'b3', brush: 'yellow' },
            { orig: 'f8', dest: 'e7', brush: 'blue' },
          ],
          pitfall: {
            badSan: 'Ng4',
            whyBadTr: '6...Ng4? e3 filini hemen avlamaya çalışır ama 7.Bg5! sonrası Siyahın atı havada kalır ve gelişim geriliği büyür.',
            whyBadEn: '6...Ng4? chases the e3 bishop prematurely; after 7.Bg5!, Black’s knight is exposed and development lags.',
            arrows: [
              { orig: 'e3', dest: 'g5', brush: 'red' },
              { orig: 'g4', brush: 'red' },
            ],
          },
        },
        {
          san: 'Nb3',
          whyTr: 'At b3’e çekilir; buradan a5 ve d5’i destekler ancak artık şah kanadından uzaktadır.',
          whyEn: 'The knight retreats to b3, eyeing a5 and clearing the d-file, though far from the kingside.',
          arrows: [
            { orig: 'b3', dest: 'a5', brush: 'yellow' },
            { orig: 'd1', dest: 'd5', brush: 'red' },
          ],
        },
        {
          san: 'Be6',
          whyTr: 'Najdorf’un altın gelişimi! Fil hem d5 karesini kontrol eder hem de Beyazın c4/b3 hattına bakar; c5 veya d5 kırışlarını destekler.',
          whyEn: 'A golden Najdorf move! The bishop fights directly for d5, eyes b3, and prepares future ...d5 breaks.',
          arrows: [
            { orig: 'e6', dest: 'd5', brush: 'green' },
            { orig: 'e6', dest: 'b3', brush: 'blue' },
          ],
        },
        {
          san: 'f3',
          whyTr: 'Beyaz e4’ü taş gibi sağlamlaştırır, ...Ng4’ü keser ve g4 piyon sürüşüne temel atar.',
          whyEn: 'White reinforces e4, stops ...Ng4 forever, and prepares to launch g2–g4.',
          arrows: [
            { orig: 'f3', dest: 'g4', brush: 'red' },
            { orig: 'g2', dest: 'g4', brush: 'red' },
          ],
        },
        {
          san: 'Be7',
          whyTr: 'Sağlam gelişim ve kısa rok hazırlığı. h5 yerine önce şah güvenliğini ve taş koordinasyonunu tamamlıyoruz.',
          whyEn: 'Solid development preparing kingside castling and smooth rook coordination.',
          arrows: [
            { orig: 'e8', dest: 'g8', brush: 'green' },
            { orig: 'e7', dest: 'd8', brush: 'blue' },
          ],
        },
        {
          san: 'Qd2',
          whyTr: 'Beyaz uzun rok (O-O-O) yolunu açar ve Bh6 ile siyahın g7 savunucularını takas etmeyi de tehdit eder.',
          whyEn: 'White clears the way for O-O-O and aligns the e3 bishop with the d2 queen.',
          arrows: [
            { orig: 'e1', dest: 'c1', brush: 'red' },
            { orig: 'd2', dest: 'h6', brush: 'yellow' },
          ],
        },
        {
          san: 'O-O',
          whyTr: 'Kısa rok cesur görünür ama Siyah hazırdır: Beyaz g4 sürerken sen ...b5, ...Nbd7, ...Nb6–c4 ve ...Rc8 ile uzun rok şahına yetişirsin!',
          whyEn: 'Castling into the storm looks bold, yet Black is ready: while White pushes g4, you strike on the queenside with ...Nbd7, ...b5, ...Rc8, and ...Nb6–c4!',
          arrows: [
            { orig: 'b8', dest: 'd7', brush: 'green' },
            { orig: 'b7', dest: 'b5', brush: 'green' },
            { orig: 'a8', dest: 'c8', brush: 'blue' },
          ],
          opponentThreats: [
            {
              san: 'O-O-O',
              labelTr: 'Uzun Rok + g4 Fırtınası',
              labelEn: 'O-O-O + g4 Storm',
              threatTr: 'Beyaz 10.O-O-O ardından 11.g4 ve 12.h4 ile şah kanadını açmaya geliyor.',
              threatEn: 'White castles long and storms with 11.g4–h4–g5 to rip open Black’s king.',
              replyTr: '10...Nbd7! ardından 11...b5 ve 12...Nb6–c4! veya merkezde zamanında ...d5! kırışı yap.',
              replyEn: 'Answer with 10...Nbd7!, ...b5, and ...Nb6–c4!—always watching for a liberating ...d5! break.',
              arrows: [
                { orig: 'e1', dest: 'c1', brush: 'red' },
                { orig: 'g2', dest: 'g4', brush: 'red' },
                { orig: 'b7', dest: 'b5', brush: 'green' },
              ],
            },
            {
              san: 'g4',
              labelTr: 'Hemen 10.g4!',
              labelEn: 'Immediate 10.g4!',
              threatTr: 'Beyaz rok atmadan hemen 10.g4 ve 11.g5 ile f6 atını kovmak istiyor.',
              threatEn: 'White skips O-O-O for a move to kick the f6 knight immediately with g5.',
              replyTr: '10...d5! merkez karşı darbesi (veya 10...Nbd7–b5) Beyazın merkezdeki şahını cezalandırır!',
              replyEn: 'Strike in the center with 10...d5! while White’s king is still stuck on e1!',
              arrows: [
                { orig: 'g4', dest: 'g5', brush: 'red' },
                { orig: 'd6', dest: 'd5', brush: 'green' },
              ],
            },
          ],
        },
      ],
      takeawaysTr: [
        '6.Be3’e karşı 6...e5! ana cevaptır — d4 atını b3’e iter ve e6 fili için d5 kontrolü açar.',
        'Beyaz g4–h4 yürürken pasif bekleme: ...Nbd7, ...b5, ...Rc8 ve ...Nb6–c4 ile Beyazın uzun rok şahına karşı hızla saldır.',
        'Beyaz çok erken g4 sürerse (şahı e1’deyken) mutlaka ...d5! merkez kırışını kontrol et.',
      ],
      takeawaysEn: [
        '6...e5! is the principled antidote to 6.Be3—pushing the knight to b3 and claiming central presence.',
        'Never defend passively against g4–h4: counter fast with ...Nbd7, ...b5, ...Rc8, and ...Nb6–c4.',
        'If White pushes g4 before castling, always check for the central counter-strike ...d5!.',
      ],
    },

    // =========================================================================
    // CHAPTER 3: Classical Main Line 6.Bg5
    // =========================================================================
    {
      id: 'najdorf_main_bg5',
      titleTr: '3. Bölüm: Keskin Ana Hat (6.Bg5 e6 7.f4 Be7)',
      titleEn: 'Chapter 3: The Sharp Main Line (6.Bg5 e6 7.f4 Be7)',
      summaryTr: 'En tehlikeli test 6.Bg5 açmazına karşı 6...e6! ve 7...Be7 ile kaya gibi savunma, ardından ...Qc7 ve ...Nbd7–b5 karşı oyunu.',
      summaryEn: 'Neutralizing the sharpest 6.Bg5 pin with the rock-solid 6...e6! and 7...Be7, followed by ...Qc7 and ...Nbd7–b5.',
      tabiyaPly: 18,
      steps: [
        { san: 'e4', whyTr: 'Merkez hakimiyeti: d5 ve f5 karelerini tutar, f1 fili ile d1 vezirinin yolunu açar.', whyEn: 'Central claim: controls d5 and f5 and opens lines for the f1 bishop and d1 queen.', arrows: [{ orig: 'e4', dest: 'd5', brush: 'blue' }] },
        { san: 'c5', whyTr: 'c5, Sicilya karşı oyununu başlatır. Kanat piyonu d4’e vurarak Beyazın merkezini hemen sorgular.', whyEn: 'c5 starts the Sicilian counterplay. The flank pawn hits d4 and questions White’s centre at once.', arrows: [{ orig: 'c5', dest: 'd4', brush: 'green' }] },
        { san: 'Nf3', whyTr: 'Gelişim + d4 hazırlığı.', whyEn: 'Development + preparing d4.', arrows: [{ orig: 'f3', dest: 'd4', brush: 'red' }] },
        { san: 'd6', whyTr: 'Najdorf düzeni: e5 karesini destekler ve c8 filine çapraz bırakır.', whyEn: 'Najdorf move order: supports e5 and leaves a diagonal for the c8 bishop.', arrows: [{ orig: 'd6', dest: 'e5', brush: 'green' }] },
        { san: 'd4', whyTr: 'Merkezi açar: e5 karesini tutar ve c1 filinin çaprazını açar.', whyEn: 'Opens the center: controls e5 and opens a diagonal for the c1 bishop.', arrows: [{ orig: 'd4', dest: 'c5', brush: 'red' }] },
        { san: 'cxd4', whyTr: 'c dikeyi açılır: d4 karesini tutarak sonraki gelişime yer açar.', whyEn: 'Opens the c-file: occupies d4 and frees a path for the next developing move.', arrows: [{ orig: 'c8', dest: 'c1', brush: 'green' }] },
        { san: 'Nxd4', whyTr: 'Aktif merkez atı: d4 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Active central knight: from d4 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'd4', brush: 'yellow' }] },
        { san: 'Nf6', whyTr: 'e4’e baskı: f6 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Pressuring e4: from f6 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'f6', dest: 'e4', brush: 'green' }] },
        { san: 'Nc3', whyTr: 'e4 savunması: c3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Defending e4: from c3 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'c3', dest: 'e4', brush: 'blue' }] },
        { san: 'a6', whyTr: 'Najdorf tabiyası: a6 karesini tutarak sonraki gelişime yer açar.', whyEn: 'Najdorf tabiya: occupies a6 and frees a path for the next developing move.', arrows: [{ orig: 'a6', dest: 'b5', brush: 'green' }] },
        {
          san: 'Bg5',
          whyTr: 'En keskin silah! Beyaz f6 atını vezire açmaza alır; 6...e5? oynarsan d5 karesi kalıcı olarak düşer.',
          whyEn: 'White’s sharpest weapon! Pinning f6 directly stops 6...e5? because d5 would fall permanently.',
          arrows: [
            { orig: 'g5', dest: 'f6', brush: 'red' },
            { orig: 'g5', dest: 'd8', brush: 'red' },
            { orig: 'd5', brush: 'yellow' },
          ],
        },
        {
          san: 'e6',
          whyTr: 'Tek ve zorunlu yapı: e6 piyonu d5’i duvar gibi tutar, f8 filini açar ve e5 yarmasına hazır bekler.',
          whyEn: 'The essential Scheveningen-Najdorf shield: 6...e6 guards d5 solidly and prepares ...Be7 to break the pin.',
          arrows: [
            { orig: 'e6', dest: 'd5', brush: 'green' },
            { orig: 'f8', dest: 'e7', brush: 'blue' },
          ],
          pitfall: {
            badSan: 'e5',
            whyBadTr: '6...e5? burada büyük hatadır: 7.Bxf6! gxf6 (veya Qxf6 8.Nd5!) sonrası Siyahın piyon yapısı parçalanır ve d5 karesi Beyaza kalır.',
            whyBadEn: '6...e5? fails tactically to 7.Bxf6! Qxf6 8.Nd5! or 7...gxf6 leaving d5 shattered.',
            arrows: [
              { orig: 'g5', dest: 'f6', brush: 'red' },
              { orig: 'c3', dest: 'd5', brush: 'red' },
            ],
          },
        },
        {
          san: 'f4',
          whyTr: 'Beyaz tam güçle yükleniyor: Qf3, O-O-O ve e4–e5 veya f4–f5 yarmasıyla Siyah şahı merkezde yakalamak istiyor.',
          whyEn: 'Full aggression: White prepares Qf3, O-O-O, and a devastating e4–e5 or f4–f5 central breakthrough.',
          arrows: [
            { orig: 'f4', dest: 'f5', brush: 'red' },
            { orig: 'e4', dest: 'e5', brush: 'red' },
            { orig: 'd1', dest: 'f3', brush: 'yellow' },
          ],
        },
        {
          san: 'Be7',
          whyTr: 'Pratik ve güvenilir ana cevap! Açmazı derhal çözer, kısa rok hazırlar ve 8.Qf3 sonrası 8...Qc7 ile güvenli gelişim sağlar.',
          whyEn: 'The practical, battle-tested choice! Breaks the pin cleanly, prepares castling, and sidesteps chaotic Poisoned Pawn theory.',
          arrows: [
            { orig: 'e7', dest: 'f6', brush: 'green' },
            { orig: 'e8', dest: 'g8', brush: 'blue' },
          ],
          opponentThreats: [
            {
              san: 'Qf3',
              labelTr: 'Klasik 8.Qf3 + O-O-O',
              labelEn: 'Classical 8.Qf3 + O-O-O',
              threatTr: 'Beyaz veziri f3’e çıkarıp uzun rok atacak, ardından g4–g5 veya e5 sürecek.',
              threatEn: 'White puts the queen on f3, castles long, and threatens g4 or e5.',
              replyTr: '8...Qc7! ve 9...Nbd7! oynayıp e5 karesini tut, sonra ...b5–Bb7 ile karşı oyuna geç.',
              replyEn: 'Respond with 8...Qc7! and 9...Nbd7! to control e5, then strike with ...b5 and ...Bb7.',
              arrows: [
                { orig: 'd1', dest: 'f3', brush: 'red' },
                { orig: 'd8', dest: 'c7', brush: 'green' },
                { orig: 'b8', dest: 'd7', brush: 'green' },
              ],
            },
          ],
        },
        {
          san: 'Qf3',
          whyTr: 'Vezir hem f4/e5 sürüşünü destekler hem de a8–h1 çaprazından b7 piyonuna gizlice göz kırpar.',
          whyEn: 'The queen backs up e4–e5, prepares O-O-O, and x-rays b7 along the long diagonal.',
          arrows: [
            { orig: 'f3', dest: 'a8', brush: 'red' },
            { orig: 'e1', dest: 'c1', brush: 'yellow' },
          ],
        },
        {
          san: 'Qc7',
          whyTr: 'Çok amaçlı Sicilya veziri! Yarı açık c dikeyini tutar, e5 karesini kontrol eder ve a8 kalesinin tehlikeye girmesini önler.',
          whyEn: 'The multipurpose Sicilian queen! Controls the c-file, reinforces e5, and steps off the d-file while guarding against e5 x-rays.',
          arrows: [
            { orig: 'c7', dest: 'c2', brush: 'green' },
            { orig: 'c7', dest: 'e5', brush: 'blue' },
          ],
        },
        {
          san: 'O-O-O',
          whyTr: 'Beyaz uzun rokla d dikeyine kale getirir; artık g4 veya Bd3–Rhe1 ile hücum başlayacak.',
          whyEn: 'White castles long, bringing a rook to the d-file before launching g4 or Rhe1.',
          arrows: [
            { orig: 'd1', dest: 'd6', brush: 'red' },
            { orig: 'g2', dest: 'g4', brush: 'red' },
          ],
        },
        {
          san: 'Nbd7',
          whyTr: 'Esnek gelişim tamamlandı! At c5 veya b6’ya zıplayabilir, b7 fili özgür kalır ve ...b5 + ...Bb7 ile Beyaz şaha karşı güçlü saldırı başlar.',
          whyEn: 'Flexible development complete! The knight eyes c5/b6 without blocking the c-file, readying ...b5 and ...Bb7 against White’s king.',
          arrows: [
            { orig: 'b7', dest: 'b5', brush: 'green' },
            { orig: 'c8', dest: 'b7', brush: 'green' },
            { orig: 'd7', dest: 'c5', brush: 'blue' },
          ],
          opponentThreats: [
            {
              san: 'g4',
              labelTr: '10.g4 Şah Kanadı Saldırısı',
              labelEn: '10.g4 Kingside Storm',
              threatTr: 'Beyaz g4–g5 ve Bxf6 ile f6 savunucusunu kovmak istiyor.',
              threatEn: 'White pushes g4–g5 to drive away the f6 knight and open lines.',
              replyTr: '10...b5! 11.Bxf6 Nxf6 12.g5 Nd7! ile sakin kal; ...Bb7 ve ...b4 ile Beyaz şahı sars!',
              replyEn: 'Strike back with 10...b5! After 11.Bxf6 Nxf6 12.g5 Nd7!, ...Bb7 and ...b4 hit White’s king fast!',
              arrows: [
                { orig: 'g4', dest: 'g5', brush: 'red' },
                { orig: 'b7', dest: 'b5', brush: 'green' },
                { orig: 'c8', dest: 'b7', brush: 'green' },
              ],
            },
          ],
        },
      ],
      takeawaysTr: [
        '6.Bg5 karşısında ASLA 6...e5? oynama — her zaman 6...e6! ile d5 duvarını kur.',
        '7...Be7 + 8...Qc7 + 9...Nbd7 üçlüsü açmazı ve e5 taktiklerini güvenle söndürür.',
        'Beyaz uzun rok attığı anda ...b5 ve ...Bb7 ile Beyazın c1 şahına karşı saldırıyı başlat.',
      ],
      takeawaysEn: [
        'Never meet 6.Bg5 with 6...e5?—always build the 6...e6! shield on d5.',
        'The trio 7...Be7, 8...Qc7, and 9...Nbd7 neutralizes the pin and guards e5 cleanly.',
        'Once White castles queenside, launch ...b5 and ...Bb7 directly at White’s king.',
      ],
    },

    // =========================================================================
    // CHAPTER 4: Classical 6.Be2 (Opocensky)
    // =========================================================================
    {
      id: 'najdorf_classical_be2',
      titleTr: '4. Bölüm: Klasik 6.Be2 — d5 Karesi Mücadelesi',
      titleEn: 'Chapter 4: Classical 6.Be2 — Battle for d5',
      summaryTr: 'Karpov’un sevdiği sakin 6.Be2’ye karşı 6...e5! ile aktif merkez, Be6–Nbd7 ve c4/d5 planı.',
      summaryEn: 'Meeting Karpov’s quiet 6.Be2 with 6...e5!, harmonious piece play (...Be6, ...Be7, ...Nbd7), and c4/d5 counterplay.',
      tabiyaPly: 18,
      steps: [
        { san: 'e4', whyTr: 'Merkez kontrolü: d5 ve f5 karelerini tutar, f1 fili ile d1 vezirinin yolunu açar.', whyEn: 'Center control: controls d5 and f5 and opens lines for the f1 bishop and d1 queen.', arrows: [{ orig: 'e4', dest: 'd5', brush: 'blue' }] },
        { san: 'c5', whyTr: 'Sicilya asimetrisi: d4 piyonuna kanattan saldırır ve vezir kanadında alan arar.', whyEn: 'Sicilian asymmetry: strikes at d4 from the flank and seeks queenside space.', arrows: [{ orig: 'c5', dest: 'd4', brush: 'green' }] },
        { san: 'Nf3', whyTr: 'Gelişim: f3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Development: from f3 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'f3', dest: 'd4', brush: 'red' }] },
        { san: 'd6', whyTr: 'Najdorf düzeni: e5 karesini destekler ve c8 filine çapraz bırakır.', whyEn: 'Najdorf order: supports e5 and leaves a diagonal for the c8 bishop.', arrows: [{ orig: 'd6', dest: 'e5', brush: 'green' }] },
        { san: 'd4', whyTr: 'Merkez açılışı: e5 karesini tutar ve c1 filinin çaprazını açar.', whyEn: 'Central break: controls e5 and opens a diagonal for the c1 bishop.', arrows: [{ orig: 'd4', dest: 'c5', brush: 'red' }] },
        { san: 'cxd4', whyTr: 'c dikeyi açılır: d4 karesini tutarak sonraki gelişime yer açar.', whyEn: 'c-file opens: occupies d4 and frees a path for the next developing move.', arrows: [{ orig: 'c8', dest: 'c1', brush: 'green' }] },
        { san: 'Nxd4', whyTr: 'Merkez atı: d4 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Central knight: from d4 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'd4', brush: 'yellow' }] },
        { san: 'Nf6', whyTr: 'e4 baskısı: f6 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Pressuring e4: from f6 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'f6', dest: 'e4', brush: 'green' }] },
        { san: 'Nc3', whyTr: 'e4 savunması: c3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Defending e4: from c3 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'c3', dest: 'e4', brush: 'blue' }] },
        { san: 'a6', whyTr: 'b5 kilitli: a6 karesini tutarak sonraki gelişime yer açar.', whyEn: 'b5 locked: occupies a6 and frees a path for the next developing move.', arrows: [{ orig: 'a6', dest: 'b5', brush: 'green' }] },
        {
          san: 'Be2',
          whyTr: 'Klasik 6.Be2: Beyaz keskin taktiklerden kaçıp kısa rok, f4 ve d5 karesine konumsal baskı kurmak ister.',
          whyEn: 'Classical 6.Be2: White sidesteps wild tactics, aiming for O-O, f4, and long-term control of d5.',
          arrows: [
            { orig: 'e1', dest: 'g1', brush: 'yellow' },
            { orig: 'f2', dest: 'f4', brush: 'red' },
            { orig: 'd5', brush: 'red' },
          ],
        },
        {
          san: 'e5',
          whyTr: '6.Bg5 olmadığı için 6...e5! artık tam zamanında! Merkezde alan kazanır ve atı b3’e sürer.',
          whyEn: 'With no Bg5 pin, 6...e5! is fully justified! You gain central space and drive the knight back to b3.',
          arrows: [
            { orig: 'e5', dest: 'd4', brush: 'green' },
            { orig: 'd4', dest: 'b3', brush: 'yellow' },
          ],
        },
        {
          san: 'Nb3',
          whyTr: 'At b3’e döner; Beyazın uzun vadeli fikri a4–a5 veya Bg5–Bxf6 ile d5 karesini ele geçirmektir.',
          whyEn: 'The knight retreats to b3; White hopes to trade off d5 defenders with Bg5 or clamp down with a4.',
          arrows: [
            { orig: 'c1', dest: 'g5', brush: 'red' },
            { orig: 'a2', dest: 'a4', brush: 'yellow' },
          ],
        },
        {
          san: 'Be7',
          whyTr: 'Doğal gelişim: kısa rok hazırlar ve Bg5 tehdidini şimdiden etkisizleştirir.',
          whyEn: 'Natural development preparing castling and neutralizing any Bg5 pin.',
          arrows: [
            { orig: 'e8', dest: 'g8', brush: 'green' },
            { orig: 'e7', dest: 'f6', brush: 'blue' },
          ],
        },
        {
          san: 'O-O',
          whyTr: 'Beyaz şahını güvenceye alır; sırada Be3, Qd2/a4 ve f4 planı var.',
          whyEn: 'White secures the king before continuing with Be3, a4, and f4.',
          arrows: [
            { orig: 'c1', dest: 'e3', brush: 'yellow' },
            { orig: 'f2', dest: 'f4', brush: 'red' },
          ],
        },
        {
          san: 'O-O',
          whyTr: 'Siyah da kısa rok atar. İki şah da güvende olduğundan mücadele artık tamamen d5 ve c4 kareleri üzerindedir.',
          whyEn: 'Black castles too. With both kings safe, the entire positional struggle revolves around d5 and c4.',
          arrows: [
            { orig: 'c8', dest: 'e6', brush: 'green' },
            { orig: 'd6', dest: 'd5', brush: 'blue' },
          ],
        },
        {
          san: 'Be3',
          whyTr: 'Beyaz filini geliştirir; b3 atını koruyup a4–a5 veya f4 sürüşüne hazırlanır.',
          whyEn: 'White develops the bishop, backing up b3 and preparing a4 or f4.',
          arrows: [
            { orig: 'a2', dest: 'a4', brush: 'red' },
            { orig: 'f2', dest: 'f4', brush: 'yellow' },
          ],
        },
        {
          san: 'Be6',
          whyTr: 'Kritik kare kontrolü! Be6 hem d5’i sıkıca tutar hem de b3 atına basar. Ardından ...Nbd7, ...Rc8 ve fırsatında ...d5! ile mükemmel oyun.',
          whyEn: 'Key square control! ...Be6 fights for d5 and eyes b3. Next come ...Nbd7, ...Rc8, ...b5, and a well-timed ...d5!.',
          arrows: [
            { orig: 'e6', dest: 'd5', brush: 'green' },
            { orig: 'b8', dest: 'd7', brush: 'blue' },
            { orig: 'a8', dest: 'c8', brush: 'green' },
          ],
          opponentThreats: [
            {
              san: 'f4',
              labelTr: '10.f4 Merkez Baskısı',
              labelEn: '10.f4 Central Pressure',
              threatTr: 'Beyaz f4–f5 sürerek e6 filini kovmak ve g4 ile şah kanadından yürümek istiyor.',
              threatEn: 'White wants f5 to kick the e6 bishop and gain kingside space.',
              replyTr: '10...exf4! 11.Bxf4 Nc6! oyna: e5 karesini atın için harika bir üs yap!',
              replyEn: 'Capture 10...exf4! 11.Bxf4 Nc6!, turning e5 into a monster outpost for your knight!',
              arrows: [
                { orig: 'f4', dest: 'f5', brush: 'red' },
                { orig: 'e5', dest: 'f4', brush: 'green' },
                { orig: 'b8', dest: 'c6', brush: 'green' },
              ],
            },
          ],
        },
      ],
      takeawaysTr: [
        '6.Be2 karşısında 6...e5! ile rahatça merkez alanı al.',
        'Beyaz f4 sürerse 10...exf4! alıp e5 karesini atına üs yap — Beyazın f5 sürüp seni sıkıştırmasına izin verme.',
        'Hedefin: ...Be6, ...Nbd7, ...Rc8, ...b5 ve doğru anda ...d5! kırışı.',
      ],
      takeawaysEn: [
        'Against 6.Be2, claim central space immediately with 6...e5!.',
        'If White pushes f4, reply ...exf4! and claim the e5 outpost rather than allowing f5.',
        'Ideal plan: ...Be6, ...Nbd7, ...Rc8, ...b5, and a timely ...d5! break.',
      ],
    },

    // =========================================================================
    // CHAPTER 5: Fischer-Sozin 6.Bc4
    // =========================================================================
    {
      id: 'najdorf_sozin_bc4',
      titleTr: '5. Bölüm: Fischer–Sozin Saldırısı (6.Bc4 e6 7.Bb3 b5!)',
      titleEn: 'Chapter 5: Countering the Fischer–Sozin (6.Bc4 e6 7.Bb3 b5!)',
      summaryTr: 'c4 filinin f7/e6 çaprazını 6...e6! ile kapatıp 7...b5! ile Beyazı savunmaya iten keskin plan.',
      summaryEn: 'Blunting the dangerous a2–g8 bishop with 6...e6! and seizing queenside initiative with 7...b5!.',
      tabiyaPly: 16,
      steps: [
        { san: 'e4', whyTr: 'Merkez başlangıcı: d5 ve f5 karelerini tutar, f1 fili ile d1 vezirinin yolunu açar.', whyEn: 'Central start: controls d5 and f5 and opens lines for the f1 bishop and d1 queen.', arrows: [{ orig: 'e4', dest: 'd5', brush: 'blue' }] },
        { san: 'c5', whyTr: 'Sicilya: d4 piyonuna kanattan saldırır ve vezir kanadında alan arar.', whyEn: 'Sicilian: strikes at d4 from the flank and seeks queenside space.', arrows: [{ orig: 'c5', dest: 'd4', brush: 'green' }] },
        { san: 'Nf3', whyTr: 'Gelişim: f3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Development: from f3 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'f3', dest: 'd4', brush: 'red' }] },
        { san: 'd6', whyTr: 'Najdorf düzeni: e5 karesini destekler ve c8 filine çapraz bırakır.', whyEn: 'Najdorf order: supports e5 and leaves a diagonal for the c8 bishop.', arrows: [{ orig: 'd6', dest: 'e5', brush: 'green' }] },
        { san: 'd4', whyTr: 'Merkezi açar: e5 karesini tutar ve c1 filinin çaprazını açar.', whyEn: 'Opens center: controls e5 and opens a diagonal for the c1 bishop.', arrows: [{ orig: 'd4', dest: 'c5', brush: 'red' }] },
        { san: 'cxd4', whyTr: 'c dikeyi açılır: d4 karesini tutarak sonraki gelişime yer açar.', whyEn: 'Opens c-file: occupies d4 and frees a path for the next developing move.', arrows: [{ orig: 'c8', dest: 'c1', brush: 'green' }] },
        { san: 'Nxd4', whyTr: 'Merkez atı: d4 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Central knight: from d4 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'd4', brush: 'yellow' }] },
        { san: 'Nf6', whyTr: 'e4 baskısı: f6 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Attacks e4: from f6 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'f6', dest: 'e4', brush: 'green' }] },
        { san: 'Nc3', whyTr: 'e4 savunması: c3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Defends e4: from c3 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'c3', dest: 'e4', brush: 'blue' }] },
        { san: 'a6', whyTr: 'Najdorf tabiyası: a6 karesini tutarak sonraki gelişime yer açar.', whyEn: 'Najdorf tabiya: occupies a6 and frees a path for the next developing move.', arrows: [{ orig: 'a6', dest: 'b5', brush: 'green' }] },
        {
          san: 'Bc4',
          whyTr: 'Fischer–Sozin Saldırısı! Fil c4’ten f7 ve e6’ya keskin biçimde bakar; Bb3, f4–f5 ve Bxe6 fedaları planlanır.',
          whyEn: 'The Fischer–Sozin Attack! Targeting e6 and f7 immediately, aiming for Bb3, f4–f5, and sacrificial breakthroughs.',
          arrows: [
            { orig: 'c4', dest: 'f7', brush: 'red' },
            { orig: 'e6', brush: 'yellow' },
            { orig: 'f2', dest: 'f4', brush: 'red' },
          ],
        },
        {
          san: 'e6',
          whyTr: 'Tek doğru duvar! e6 piyonu c4 filinin f7’ye giden yolunu taş gibi kapatır ve 7...b5 sürüşüne zemin hazırlar.',
          whyEn: 'The exact shield! 6...e6 blunts the c4 bishop immediately and sets up a fast ...b5 expansion.',
          arrows: [
            { orig: 'e6', dest: 'd5', brush: 'green' },
            { orig: 'b7', dest: 'b5', brush: 'green' },
          ],
          pitfall: {
            badSan: 'e5',
            whyBadTr: '6...e5? burada çok zayıftır: c4 fili d5 karesini ekstra kontrol ettiği için Siyahın d5 zayıflığı kalıcı ve ölümcül olur.',
            whyBadEn: '6...e5? is a major strategic blunder here because White’s c4 bishop permanently dominates the d5 hole.',
            arrows: [
              { orig: 'c4', dest: 'd5', brush: 'red' },
              { orig: 'c3', dest: 'd5', brush: 'red' },
            ],
          },
        },
        {
          san: 'Bb3',
          whyTr: 'Beyaz filini ...b5 ve ...Nxe4/d5 çatalından kaçırır, çapraz baskısını korur.',
          whyEn: 'White tucks the bishop safely on b3 away from ...b5 and ...d5 forks while keeping the diagonal.',
          arrows: [
            { orig: 'b3', dest: 'f7', brush: 'red' },
            { orig: 'f2', dest: 'f4', brush: 'yellow' },
          ],
        },
        {
          san: 'b5',
          whyTr: 'Aktif karşı saldırı! Siyah b4 ile e4’ü savunan c3 atını kovmak ve c8 filini uzun çapraza (b7) geliştirmek ister.',
          whyEn: 'Active counterplay! Black threatens ...b4 to kick the defender of e4 and prepares ...Bb7 on the long diagonal.',
          arrows: [
            { orig: 'b5', dest: 'b4', brush: 'green' },
            { orig: 'c8', dest: 'b7', brush: 'green' },
            { orig: 'b7', dest: 'e4', brush: 'blue' },
          ],
        },
        {
          san: 'O-O',
          whyTr: 'Beyaz şahını saklayıp f4–f5 veya Qf3–Bg5 saldırısına hazırlanır.',
          whyEn: 'White castles and prepares f4–f5 or Qf3 pressure.',
          arrows: [
            { orig: 'f2', dest: 'f4', brush: 'red' },
            { orig: 'd1', dest: 'f3', brush: 'yellow' },
          ],
        },
        {
          san: 'Be7',
          whyTr: 'Önce sakin gelişim ve rok! (Hemen 8...Bb7? oynanırsa Beyazın 9.Bxe6! veya 9.f4–f5 taktikleri şahı merkezde yakalayabilir.)',
          whyEn: 'Develop and prepare to castle first! (An immediate 8...Bb7? can run into sharp Bxe6! or f4–f5 tactics while the king is on e8.)',
          arrows: [
            { orig: 'e8', dest: 'g8', brush: 'green' },
            { orig: 'c8', dest: 'b7', brush: 'blue' },
          ],
          opponentThreats: [
            {
              san: 'Qf3',
              labelTr: '9.Qf3 (e5 Çapraz Tuzağı!)',
              labelEn: '9.Qf3 (The e5 X-Ray Trap!)',
              threatTr: 'DİKKAT! Beyaz 9.Qf3 ile e4–e5! sürüp a8 kaleni çaprazdan düşürmeyi tehdit ediyor.',
              threatEn: 'WATCH OUT! 9.Qf3 threatens 10.e5!, attacking the f6 knight and revealing an x-ray on the a8 rook.',
              replyTr: '9...Qc7! veya 9...Qb6! ile a8–h1 çaprazını ve e5 karesini koru, sonra ...O-O ve ...Bb7 oyna!',
              replyEn: 'Stop it cold with 9...Qc7! (guarding e5 and stepping off threats) before playing ...O-O and ...Bb7!',
              arrows: [
                { orig: 'f3', dest: 'a8', brush: 'red' },
                { orig: 'e4', dest: 'e5', brush: 'red' },
                { orig: 'd8', dest: 'c7', brush: 'green' },
              ],
            },
          ],
        },
      ],
      takeawaysTr: [
        '6.Bc4 görünce refleks hamlen 6...e6! olsun — ASLA 6...e5? oynama.',
        '7.Bb3 sonrası 7...b5! ile vezir kanadında hemen alan al ve ...Bb7 + ...b4 baskısı kur.',
        'Beyaz Qf3 oynarsa e4–e5 (a8 kalesi) tuzağını unutma: 9...Qc7! ile anında durdur.',
      ],
      takeawaysEn: [
        'Meet 6.Bc4 automatically with 6...e6!—never concede d5 with 6...e5?.',
        'After 7.Bb3, seize space immediately with 7...b5!, threatening ...b4 and ...Bb7.',
        'Whenever White plays Qf3, watch for e4–e5 attacking a8: answer cleanly with ...Qc7!.',
      ],
    },

    // =========================================================================
    // CHAPTER 6: Anti-Sicilians (3.Bb5+ Moscow & 2.c3 Alapin)
    // =========================================================================
    {
      id: 'najdorf_anti_sicilians',
      titleTr: '6. Bölüm: Anti-Sicilya Silahları (3.Bb5+ Moskova)',
      titleEn: 'Chapter 6: Anti-Sicilians (3.Bb5+ Moscow & Alapin)',
      summaryTr: 'Beyaz 3.d4 yerine 3.Bb5+ ile Najdorf’tan kaçarsa 3...Bd7! ile fil çiftini nasıl rahat eşitleyip üstünlüğe çevirirsin?',
      summaryEn: 'When White ducks the Najdorf with 3.Bb5+, trade cleanly with 3...Bd7! and launch a harmonious kingside fianchetto.',
      tabiyaPly: 16,
      steps: [
        { san: 'e4', whyTr: 'Beyaz merkezde: d5 ve f5 karelerini tutar, f1 fili ile d1 vezirinin yolunu açar.', whyEn: 'White takes the center: controls d5 and f5 and opens lines for the f1 bishop and d1 queen.', arrows: [{ orig: 'e4', dest: 'd5', brush: 'blue' }] },
        { san: 'c5', whyTr: 'Sicilya Savunması: d4 piyonuna kanattan saldırır ve vezir kanadında alan arar.', whyEn: 'Sicilian Defense: strikes at d4 from the flank and seeks queenside space.', arrows: [{ orig: 'c5', dest: 'd4', brush: 'green' }] },
        { san: 'Nf3', whyTr: 'Gelişim: f3 karesinden merkez piyonlarını denetler ve diğer taşlara yol açar.', whyEn: 'Development: from f3 it watches the central pawns and clears a path for the other pieces.', arrows: [{ orig: 'f3', dest: 'd4', brush: 'yellow' }] },
        { san: 'd6', whyTr: 'd6, Najdorf hamle sırasını korur. e5 karesi tutulur ve ...a6 için tempo kazanılır.', whyEn: 'd6 keeps the Najdorf move order. The e5 square is held, and a tempo is kept for ...a6.', arrows: [{ orig: 'd6', dest: 'e5', brush: 'green' }] },
        {
          san: 'Bb5+',
          whyTr: 'Moskova Varyantı! Beyaz Najdorf teorisine girmek istemiyor; konumu sadeleştirip c4 ile alan üstünlüğü arıyor.',
          whyEn: 'The Moscow Variation! White avoids sharp Najdorf lines, aiming to simplify and clamp down with c4.',
          arrows: [
            { orig: 'b5', dest: 'e8', brush: 'red' },
            { orig: 'c2', dest: 'c4', brush: 'yellow' },
          ],
        },
        {
          san: 'Bd7',
          whyTr: 'En temiz ve en pratik çözüm! Kötü olabilecek açık renkli filini Beyazın aktif filiyle değişmeyi teklif ediyorsun.',
          whyEn: 'The cleanest practical answer! You offer to trade your potentially passive light-squared bishop for White’s active bishop.',
          arrows: [
            { orig: 'd7', dest: 'b5', brush: 'green' },
            { orig: 'd8', dest: 'd7', brush: 'blue' },
          ],
        },
        {
          san: 'Bxd7+',
          whyTr: 'Beyaz fili değişir; artık Siyahın beyaz karelerde zayıflığı kalmaz.',
          whyEn: 'White trades bishops, leaving Black without light-square weaknesses.',
          arrows: [{ orig: 'd7', brush: 'yellow' }],
        },
        {
          san: 'Qxd7',
          whyTr: 'Vezirle geri al! Böylece b8 atı doğal c6 karesine çıkabilir ve f6–g6–Bg7 fianchetto planı akıcı olur.',
          whyEn: 'Recapture with the queen! This keeps c6 free for the b8 knight and sets up a smooth ...g6–...Bg7 fianchetto.',
          arrows: [
            { orig: 'b8', dest: 'c6', brush: 'green' },
            { orig: 'g7', dest: 'g6', brush: 'blue' },
          ],
        },
        {
          san: 'c4',
          whyTr: 'Beyaz Maroczy Bağı kurarak d5 karesini kilitlemeye çalışır.',
          whyEn: 'White establishes a Maroczy Bind to clamp down on d5.',
          arrows: [
            { orig: 'c4', dest: 'd5', brush: 'red' },
            { orig: 'e4', dest: 'd5', brush: 'red' },
          ],
        },
        {
          san: 'Nc6',
          whyTr: 'At d4 karesine hemen baskı kurar ve gelişimi hızlandırır.',
          whyEn: 'Develops smoothly while eyeing d4 immediately.',
          arrows: [{ orig: 'c6', dest: 'd4', brush: 'green' }],
        },
        {
          san: 'Nc3',
          whyTr: 'Beyaz da gelişip d4 kırışını hazırlar.',
          whyEn: 'White develops and prepares d4.',
          arrows: [{ orig: 'd2', dest: 'd4', brush: 'yellow' }],
        },
        {
          san: 'Nf6',
          whyTr: 'Normal gelişim; hem d5’i hem e4’ü kontrol eder.',
          whyEn: 'Natural development fighting for central squares.',
          arrows: [
            { orig: 'f6', dest: 'e4', brush: 'green' },
            { orig: 'f6', dest: 'd5', brush: 'blue' },
          ],
        },
        {
          san: 'O-O',
          whyTr: 'Beyaz rok atar: şah güvenliğe geçer ve kale merkeze yaklaşır.', whyEn: 'White castles kingside: the king reaches safety and the rook steps toward the centre.',
          arrows: [{ orig: 'd2', dest: 'd4', brush: 'red' }],
        },
        {
          san: 'g6',
          whyTr: 'Ejderha fianchettosu! Açık renkli filler değişildiği için g7 fili uzun çaprazda rakipsiz bir canavara dönüşür.',
          whyEn: 'The Dragon fianchetto! With light-squared bishops gone, the g7 bishop dominates the long dark diagonal.',
          arrows: [
            { orig: 'f8', dest: 'g7', brush: 'green' },
            { orig: 'g7', dest: 'a1', brush: 'green' },
          ],
        },
        {
          san: 'd4',
          whyTr: 'Beyaz merkezi açar: e5 karesini tutar ve c1 filinin çaprazını açar.', whyEn: 'White opens the center: controls e5 and opens a diagonal for the c1 bishop.',
          arrows: [{ orig: 'd4', dest: 'c5', brush: 'red' }],
        },
        {
          san: 'cxd4',
          whyTr: 'Değiş ve 9.Nxd4 Bg7 10.O-O ile rahat, dinamik bir orta oyun elde et! (Ardından ...O-O, ...Rc8 ve ...a6–b5.)',
          whyEn: 'Trade and follow with 9.Nxd4 Bg7! and ...O-O for a super-harmonious middlegame with ...Rc8 and ...b5.',
          arrows: [
            { orig: 'f8', dest: 'g7', brush: 'green' },
            { orig: 'a8', dest: 'c8', brush: 'blue' },
            { orig: 'b7', dest: 'b5', brush: 'green' },
          ],
        },
      ],
      takeawaysTr: [
        '3.Bb5+ (Moskova) karşısında panikleme: 3...Bd7! 4.Bxd7+ Qxd7! ile Beyazın en iyi filini tahtadan sil.',
        'Beyaz c4 kurarsa ...Nc6, ...Nf6, ...g6 ve ...Bg7 ile uzun çaprazı tamamen ele geçir.',
        '2.c3 (Alapin) gelirse 2...Nf6! 3.e5 Nd5 ile hemen aktif karşı oyuna geç.',
      ],
      takeawaysEn: [
        'Never fear 3.Bb5+ (Moscow): answer 3...Bd7! 4.Bxd7+ Qxd7! to eliminate White’s active bishop.',
        'Against c4, set up ...Nc6, ...Nf6, ...g6, and ...Bg7 to own the long diagonal.',
        'Against 2.c3 (Alapin), counterattack immediately with 2...Nf6! 3.e5 Nd5.',
      ],
    },
  ],
};
