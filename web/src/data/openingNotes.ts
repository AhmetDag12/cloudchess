// Key: position before the move (first four FEN fields) + UCI. The SAN line is checked in unit tests.
export const openingNotes: Record<string, [line:string, tr:string, en:string]> = {
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - e2e4": [
    "e4",
    "e4 piyonu d5 ve f5’i kontrol ediyor. Vezirin d1’den, filin f1’den çıkabileceği çaprazlar açıldı.",
    "The e4 pawn controls d5 and f5. The queen on d1 and bishop on f1 now have open diagonals."
  ],
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - d2d4": [
    "d4",
    "d4 piyonu e5’i kontrol ediyor. d1’deki vezir piyonu arkadan korurken c1’deki filin yolu açılıyor.",
    "The d4 pawn controls e5. The queen on d1 backs it up while the c1 bishop gains a diagonal."
  ],
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - g1f3": [
    "Nf3",
    "At merkezde d4 ve e5’i kontrol ediyor. Beyaz henüz merkez piyonlarını sürmediği için farklı açılışlara geçebilir.",
    "The knight controls d4 and e5. White can still choose a central pawn structure."
  ],
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - c2c4": [
    "c4",
    "Beyaz kanat piyonuyla d5’i kontrol ediyor. Siyah d5 sürerse beyaz c piyonunu bir merkez piyonuyla değişebilir.",
    "White controls d5 with a flank pawn. If Black pushes d5, White can trade the c-pawn for a central pawn."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - e7e5": [
    "e4 e5",
    "Siyah d4 ve f4’ü kontrol ediyor. Beyazın atını f3’e geliştirmesi e5 piyonuna hemen baskı yapar.",
    "Black controls d4 and f4. Developing the knight to f3 would immediately attack e5."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - g1f3": [
    "e4 e5 Nf3",
    "At e5 piyonuna saldırdı. Siyah hem atını geliştirip hem de piyonu korumak için Nc6 oynayabilir.",
    "The knight attacks e5. Black can develop a knight and defend the pawn with Nc6."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - b8c6": [
    "e4 e5 Nf3 Nc6",
    "c6’daki at e5’i koruyor. Beyaz şimdi filini c4’e çıkarıp f7’ye veya b5’e çıkarıp bu ata baskı yapabilir.",
    "The c6 knight defends e5. White can aim at f7 with Bc4 or target that knight with Bb5."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - g8f6": [
    "e4 e5 Nf3 Nf6",
    "Petrov Savunması’nda siyah e4’e karşı saldırı yapıyor. İki tarafın da e piyonu şu an tehdit altında.",
    "In the Petrov, Black counterattacks e4. Both e-pawns are now under attack."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - f1c4": [
    "e4 e5 Nf3 Nc6 Bc4",
    "Fil c4’ten f7’ye bakıyor. Bu piyonu şimdilik yalnızca siyah şah koruyor. Beyazın kısa rok yolu da açıldı.",
    "The bishop targets f7 from c4. Only the black king defends that pawn for now. White has also cleared the way to castle kingside."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - f8c5": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5",
    "Siyah da f2’yi hedef aldı. Beyaz c3 ile d4 sürüşünü hazırlarsa d4 piyonu c5’teki file saldıracak.",
    "Black targets f2 in return. If White prepares d4 with c3, the pawn push will attack the bishop on c5."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - c2c3": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3",
    "c3 piyonu d4 sürüşünü destekliyor. Bunun karşılığında b1’deki at doğal gelişim karesi c3’ü şimdilik kullanamıyor.",
    "The c3 pawn supports a d4 push, but it also occupies the b1 knight’s natural development square."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - g8f6": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6",
    "Siyah e4’e saldırdı. Beyaz Ng5 ile f7’ye ikinci bir taş yöneltirse siyah d5 sürerek filin yolunu kesebilir.",
    "Black attacks e4. If White adds pressure to f7 with Ng5, Black can block the bishop’s diagonal with d5."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - f3g5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5",
    "At ve fil f7’ye birlikte saldırıyor. Siyahın d5 sürüşü hem filin yolunu keser hem de file saldırır.",
    "The bishop and knight both attack f7. A d5 push blocks the diagonal and attacks the bishop at the same time."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - f1b5": [
    "e4 e5 Nf3 Nc6 Bb5",
    "Fil, e5 piyonunu koruyan c6 atına saldırıyor. Atın arkasında d7 piyonu olduğu için henüz açmaz yok.",
    "The bishop attacks the c6 knight that guards e5. The pawn on d7 means the knight is not pinned yet."
  ],
  "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - a7a6": [
    "e4 e5 Nf3 Nc6 Bb5 a6",
    "a6 piyonu file saldırdı. Fil a4’e çekilirse c6 atına baskısını korur. Bxc6 ise siyahın piyon yapısını değiştirir.",
    "The a6 pawn attacks the bishop. Ba4 keeps pressure on c6, while Bxc6 invites a change in Black’s pawn structure."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - d2d4": [
    "e4 e5 Nf3 Nc6 d4",
    "Beyaz merkezde e5’e saldırıyor. Siyah exd4 oynarsa f3 atı d4’te geri alarak merkeze yerleşebilir.",
    "White challenges e5. After exd4 the f3 knight can recapture on d4 and occupy the center."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - c7c5": [
    "e4 c5",
    "Sicilya Savunması’nda c5 piyonu d4’ü kontrol ediyor. Beyaz d4 sürerse siyah c piyonunu verip iki merkez piyonunu da tutabilir.",
    "In the Sicilian, c5 controls d4. If White pushes d4, Black can trade the c-pawn and keep both central pawns."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - g1f3": [
    "e4 c5 Nf3",
    "At d4’ü destekliyor. Beyaz d4 sürdüğünde siyah c piyonu ile alırsa atla geri alabilir.",
    "The knight supports d4. After a d4 push and a capture by Black’s c-pawn, White can recapture with the knight."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - d7d6": [
    "e4 c5 Nf3 d6",
    "d6 piyonu e5’i kontrol ederek beyazın e piyonunun ilerlemesini zorlaştırıyor. c8 filinin de yolu açıldı.",
    "The d6 pawn controls e5, making it harder for White to advance the e-pawn. The c8 bishop gains a diagonal."
  ],
  "rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - d2d4": [
    "e4 c5 Nf3 d6 d4",
    "d4 piyonu c5’e saldırıyor. Siyah cxd4 ile değişirse c hattı siyahın kaleleri için yarı açık hale gelir.",
    "The d4 pawn attacks c5. Trading with cxd4 would give Black a half-open c-file for the rooks."
  ],
  "rnbqkbnr/pp2pppp/3p4/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - c5d4": [
    "e4 c5 Nf3 d6 d4 cxd4",
    "Siyahın c piyonu d4’e geçti. Beyaz Nxd4 ile geri alırsa at c6 ve e6 karelerini kontrol edecek.",
    "Black’s c-pawn has landed on d4. Recapturing with Nxd4 would give the knight control of c6 and e6."
  ],
  "rnbqkbnr/pp2pppp/3p4/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - f3d4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4",
    "At merkezden c6 ve e6’yı kontrol ediyor. Siyah Nf6 ile e4 piyonuna saldırarak tempo kazanmayı deneyebilir.",
    "The knight controls c6 and e6. Black can develop with tempo by attacking e4 with Nf6."
  ],
  "rnbqkbnr/pp2pppp/3p4/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - g8f6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6",
    "At e4 piyonuna saldırdı. Beyaz Nc3 ile hem bu piyonu koruyabilir hem de son atını geliştirebilir.",
    "The knight attacks e4. White can defend the pawn and develop the remaining knight with Nc3."
  ],
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - a7a6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6",
    "Najdorf’ta a6, beyaz atların b5’e girişini denetler ve vezir kanadında b5 sürüşünü destekler.",
    "In the Najdorf, a6 controls b5 against both white knights and supports a queenside b5 push."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - e7e6": [
    "e4 e6",
    "Fransız Savunması’nda e6 piyonu d5 sürüşünü destekliyor. Siyahın c8 fili artık e6’daki kendi piyonuna takılacak.",
    "In the French, e6 supports a d5 push. The downside is that Black’s own pawn on e6 restricts the c8 bishop."
  ],
  "rnbqkbnr/pppp1ppp/4p3/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - d7d5": [
    "e4 e6 d4 d5",
    "Siyah e4’e baskı yapıyor. Beyaz e5 ile alan kazanabilir, exd5 ile merkezi açabilir veya Nc3 ile e4’ü koruyabilir.",
    "Black puts pressure on e4. White can gain space with e5, open the center with exd5 or defend e4 with Nc3."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - e4e5": [
    "e4 e6 d4 d5 e5",
    "Beyaz e5 ile f6 karesini kontrol ediyor. Siyah c5 ile beyaz piyon zincirinin tabanı olan d4’e saldırabilir.",
    "White takes control of f6. Black can challenge d4, the base of White’s pawn chain, with c5."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - c7c6": [
    "e4 c6",
    "Caro-Kann’da c6 piyonu d5 sürüşünü destekliyor. Siyah e piyonunu yerinde tutarak d5’ten sonra c8 filine çıkış bırakıyor.",
    "In the Caro-Kann, c6 supports d5. Keeping the e-pawn at home leaves a route out for the c8 bishop after d5."
  ],
  "rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - d7d5": [
    "e4 c6 d4 d5",
    "Siyah e4’e saldırdı. Beyaz e5 ile ilerlerse siyah e6 sürmeden önce filini f5’e çıkarabilir.",
    "Black attacks e4. If White advances with e5, Black can develop the bishop to f5 before playing e6."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - d7d5": [
    "e4 d5",
    "İskandinav Savunması’nda siyah e4’e hemen saldırıyor. exd5 Qxd5 sonrası beyaz Nc3 ile vezire saldırarak gelişebilir.",
    "Black immediately challenges e4 in the Scandinavian. After exd5 Qxd5, White can develop with tempo by attacking the queen with Nc3."
  ],
  "rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - d7d5": [
    "d4 d5",
    "Siyah e4’ü kontrol ediyor. Beyaz c4 ile d5’e saldırarak bu merkez piyonunun yerini değiştirmeyi deneyebilir.",
    "Black controls e4. White can challenge the d5 pawn with c4 and try to draw it away from the center."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - c2c4": [
    "d4 d5 c4",
    "Vezir Gambiti’nde beyaz c piyonunu sunuyor. Siyah dxc4 oynarsa d5 piyonu e4’ü kontrol etmeyi bırakır.",
    "White offers the c-pawn in the Queen’s Gambit. After dxc4, Black’s d-pawn no longer controls e4."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - e7e6": [
    "d4 d5 c4 e6",
    "Siyah d5’i e piyonu ile koruyor. cxd5 sonrası exd5 ile merkezde yeniden bir piyon tutabilir.",
    "Black supports d5 with the e-pawn. After cxd5, exd5 would restore a pawn in the center."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - c7c6": [
    "d4 d5 c4 c6",
    "Slav Savunması’nda c6, d5’i koruyor. Siyahın c8 fili hâlâ f5 veya g4’e çıkabilir.",
    "In the Slav, c6 guards d5. Black’s c8 bishop can still develop to f5 or g4."
  ],
  "rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - g8f6": [
    "d4 Nf6",
    "At e4’ü kontrol ediyor. Siyah d piyonunu henüz sürmeden beyazın geniş bir merkez kurmasını zorlaştırıyor.",
    "The knight controls e4, making it harder for White to build a broad center while Black keeps the d-pawn flexible."
  ],
  "rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - g7g6": [
    "d4 Nf6 c4 g6",
    "Siyah f8 filine g7 karesini hazırlıyor. Fil oradan f6 atının arkasında uzun çapraza yerleşecek.",
    "Black prepares g7 for the f8 bishop. From there it will sit on the long diagonal behind the f6 knight."
  ],
  "rnbqkb1r/pppp1ppp/4pn2/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - f8b4": [
    "d4 Nf6 c4 e6 Nc3 Bb4",
    "Fil, c3 atını e1’deki şaha karşı açmaza aldı. At yerinden oynarsa b4 ile e1 arasındaki çapraz açılır.",
    "The bishop pins the c3 knight to the king on e1. Moving that knight would expose the b4–e1 diagonal."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - c1f4": [
    "d4 d5 Bf4",
    "Beyaz e3 sürmeden önce c1 filini piyon zincirinin dışına çıkarıyor. Fil f4’ten e5’i kontrol ediyor.",
    "White brings the c1 bishop outside the pawn chain before playing e3. From f4 it controls e5."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - d1h5": [
    "e4 e5 Bc4 Nc6 Qh5",
    "Vezir ve fil f7’de buluşuyor. Siyah vezire saldırmadan önce f7’deki mat tehdidini çözmeli.",
    "The queen and bishop converge on f7. Black must address the mate threat before chasing the queen."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - g7g6": [
    "e4 e5 Bc4 Nc6 Qh5 g6",
    "g6 piyonu h5 ile f7 arasına girdi ve vezire saldırdı. Qf3 ile tehdit yenilenirse f6 karesini nasıl kapatabileceğine bak.",
    "The g6 pawn blocks the h5–f7 diagonal and attacks the queen. If Qf3 renews the threat, look for a way to block the f-file on f6."
  ],
  "r1bqkb1r/ppp2ppp/2n2n2/3pp1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - e4d5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5",
    "e4 piyonu d5’e geçerek c6 atına saldırdı. Siyah, piyonu hemen geri almakla c4 filine tempo kazanarak saldırmak arasında seçim yapıyor.",
    "The pawn from e4 now attacks the c6 knight. Black can recapture immediately or gain time by attacking the c4 bishop."
  ],
  "r1b1k2r/ppppqppp/2n5/4P3/1bP2Bn1/P4N2/1P1NPPPP/R2QKB1R b KQkq - g4e5": [
    "d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 a3 Ngxe5",
    "e5 atı d3’e sıçrarsa e hattı açılır. e7’deki vezir o anda e2 piyonunu şaha karşı açmaza alacağı için piyon atı alamaz.",
    "A jump from e5 to d3 clears the e-file. The queen on e7 then pins the e2 pawn to the king, so the pawn cannot take the knight."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p2B1/2PP4/2N5/PP2PPPP/R2QKBNR b KQkq - b8d7": [
    "d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7",
    "d7 atı f6’daki atı destekliyor. g5 filinin f6 atını vezire bağlaması, d5’te taş kazanılacağını garanti etmiyor.",
    "The d7 knight supports f6. The bishop on g5 pins the f6 knight to the queen, but that does not guarantee a gain on d5."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - c6d4": [
    "e4 e5 Nf3 Nc6 Bc4 Nd4",
    "At f3’teki ata ve c2’ye saldırıyor. c2’de şah çekerek kaleyi de hedefleyebilir. Beyaz e5’i almadan önce bu tehdidi hesaplamalı.",
    "The knight attacks f3 and threatens a checking fork on c2 against the king and rook. White should calculate the danger before taking e5."
  ],
  "r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - f3d4": [
    "e4 e5 Nf3 Nc6 Bc4 Nd4 Nxd4",
    "Beyaz c2’ye bakan atı ortadan kaldırdı. Siyah exd4 oynarsa siyahın e piyonu bu hattan ayrılır ve beyaz kısa rok yapabilir.",
    "White removes the knight threatening c2. After exd4, Black’s e-pawn leaves the file and White can castle kingside."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - f7f6": [
    "e4 e5 Nf3 f6",
    "Piyon e5’i koruyor ama şahın önündeki f7 karesini boşaltıyor. Nxe5 fxe5 sonrasında Qh5+ ile açılan çaprazı incele.",
    "The pawn defends e5 but vacates f7 in front of the king. After Nxe5 fxe5, look at the open diagonal used by Qh5+."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - f2f4": [
    "e4 e5 f4",
    "Şah Gambiti’nde beyaz e5 piyonunu merkezden uzaklaştırmak için f piyonunu sunuyor. f2 boşaldığı için h4’ten gelebilecek şahları hesapla.",
    "In the King’s Gambit, White offers the f-pawn to draw the e5 pawn away from the center. With f2 empty, watch for checks from h4."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4PP2/8/PPPP2PP/RNBQKBNR b KQkq - e5f4": [
    "e4 e5 f4 exf4",
    "Siyah piyonu kabul etti. Beyaz Nf3 ile hem h4 karesini denetleyebilir hem de kısa rok için bir taş geliştirebilir.",
    "Black accepts the pawn. White can play Nf3 to cover h4 while developing a piece for kingside castling."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - b1c3": [
    "e4 e5 Nc3",
    "Viyana Açılışı’nda at e4’ü koruyor. g1 atı henüz f3’e çıkmadığı için f piyonunun iki kare ilerleme yolu açık.",
    "In the Vienna, the knight defends e4. With the g1 knight still at home, the f-pawn can still advance two squares."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - f1c4": [
    "e4 e5 Bc4",
    "Fil f7’yi hedef alıyor. Beyaz g1 atının yerini henüz belirlemediği için f4 sürüşünü de seçebilir.",
    "The bishop targets f7. White has kept the g1 knight at home, leaving the option of an early f4 push."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - d7d6": [
    "e4 e5 Nf3 d6",
    "Philidor Savunması’nda d6, e5 piyonunu destekliyor. Bedeli f8 filinin c5’e giden çaprazının kapanması.",
    "In the Philidor, d6 supports e5 but blocks the f8 bishop’s route to c5."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - b1c3": [
    "e4 e5 Nf3 Nc6 Nc3",
    "İki beyaz at da merkezle ilgileniyor. c3 atı e4’ü savunurken f3 atı e5’e baskı yapıyor.",
    "Both white knights influence the center. The c3 knight defends e4 while the f3 knight puts pressure on e5."
  ],
  "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - g8f6": [
    "e4 e5 Nf3 Nc6 Bb5 Nf6",
    "Berlin Savunması’nda siyah e4’e karşı saldırıyor. Beyaz rok yaparsa e4’ü hemen korumak yerine kaleyi e1’e getirmeye hazırlanır.",
    "In the Berlin, Black counterattacks e4. Castling would prepare to bring the rook to e1 instead of defending the pawn immediately."
  ],
  "r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - b5a4": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4",
    "Fil a4’ten c6 atına baskıyı sürdürüyor. Siyah b5 sürerek bir tempo daha kazanabilir ama vezir kanadında yeni piyon hedefleri oluşur.",
    "The bishop maintains pressure on c6 from a4. Black can gain another tempo with b5 at the cost of advancing the queenside pawns."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - b2b4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4",
    "Evans Gambiti’nde b piyonu file saldırıyor. Fil b4’te alırsa beyaz c3 ile ona yeniden saldırıp d4 sürüşüne hazırlanabilir.",
    "In the Evans Gambit the b-pawn attacks the bishop. If it takes on b4, White can chase it again with c3 while preparing d4."
  ],
  "rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - d8d5": [
    "e4 d5 exd5 Qxd5",
    "Vezir piyonu geri aldı ama d5’te bir hedef oldu. Nc3 ile beyaz hem taş geliştirir hem de vezire saldırır.",
    "The queen recovers the pawn but becomes a target on d5. Nc3 develops a piece with an attack on the queen."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - g8f6": [
    "e4 Nf6",
    "Alehin Savunması’nda at e4’e saldırıyor. Beyaz e5 ile atı kovabilir. İlerleyen piyonları daha sonra hangi taşların koruyacağını da düşün.",
    "In Alekhine’s Defense the knight attacks e4. White can chase it with e5, but consider which pieces will support the advanced pawns later."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - d7d6": [
    "e4 d6",
    "Siyah e5’i denetliyor ve f6 atına karşı e5 sürüşüne hazırlanıyor. Beyaz d4 ile iki merkez piyonunu yan yana getirebilir.",
    "Black controls e5 in preparation for developing a knight to f6. White can put two pawns side by side in the center with d4."
  ],
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - g7g6": [
    "e4 g6",
    "Siyah g7’ye fil çıkmayı hazırlıyor. Beyaz d4 ile yer kazanırsa bu piyon uzun çaprazda filin hedefi olabilir.",
    "Black prepares to develop the bishop to g7. If White gains space with d4, that pawn may become a target on the long diagonal."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - c2c3": [
    "e4 c5 c3",
    "Alapin varyantında c3 piyonu d4’ü destekliyor. Beyaz d4 cxd4 sonrasında c piyonuyla geri alıp iki merkez piyonu tutmak istiyor.",
    "In the Alapin, c3 supports d4. After d4 cxd4 White plans to recapture with the c-pawn and keep two central pawns."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - b1c3": [
    "e4 c5 Nc3",
    "Kapalı Sicilya’ya giden bu hamle e4’ü korur. Beyaz d4 ile merkezi hemen açmak yerine g3 ve Bg2 düzenini kurabilir.",
    "The knight guards e4. White can head for a Closed Sicilian with g3 and Bg2 rather than immediately opening the center with d4."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - b8c6": [
    "e4 c5 Nf3 Nc6",
    "c6 atı d4’ü kontrol eden c5 piyonuna yardım ediyor. d4 cxd4 Nxd4 sonrasında siyah d4 atını değiştirebilir.",
    "The c6 knight joins the c5 pawn in controlling d4. After d4 cxd4 Nxd4, Black has the option of trading knights on d4."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - e7e6": [
    "e4 c5 Nf3 e6",
    "e6 ile siyah d5’i denetliyor. Beyaz d4 ile merkezi açarsa siyahın d5 sürüşünü hangi koşullarda yapabileceğine dikkat et.",
    "Black takes control of d5 with e6. If White opens the center with d4, watch for the right moment for Black to break with d5."
  ],
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - g7g6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6",
    "Ejder varyantında siyah filini g7’ye hazırlıyor. f6 atı hareket ettiğinde fil d4 atına ve c3 atına uzanan çapraza bakacak.",
    "In the Dragon, Black prepares Bg7. Once the f6 knight moves, the bishop will face the diagonal running through both white knights on d4 and c3."
  ],
  "rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - e7e6": [
    "d4 Nf6 c4 e6",
    "Siyah d5’i destekliyor ve f8 filinin önünü açıyor. Nc3 sonrasında Bb4 ile atı şaha karşı açmaza almak mümkün.",
    "Black supports d5 and frees the f8 bishop. After Nc3, Bb4 can pin the knight to the king."
  ],
  "rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - d7d5": [
    "d4 Nf6 c4 g6 Nc3 d5",
    "Grünfeld Savunması’nda siyah d5 ile c4’e saldırıyor. cxd5 Nxd5 e4 sonrasında beyaz alan kazanır ama merkezini korumak zorunda kalır.",
    "In the Grünfeld, d5 challenges c4. After cxd5 Nxd5 e4 White gains space but must be ready to defend the center."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - d5c4": [
    "d4 d5 c4 dxc4",
    "Siyah c4 piyonunu aldı. Beyaz e3 sürerse f1 filinin c4’e giden yolu açılır ve piyonun geri alınması kolaylaşır.",
    "Black takes on c4. White can open a path from f1 to c4 with e3 to help recover the pawn."
  ],
  "rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - f7f5": [
    "d4 f5",
    "Hollanda Savunması’nda f5 piyonu e4’ü kontrol ediyor. f7 karesinin boşalması siyah şahın çevresindeki çaprazları nasıl etkiliyor?",
    "In the Dutch, the f5 pawn controls e4. How does vacating f7 affect the diagonals near the black king?"
  ],
  "rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq - e7e5": [
    "c4 e5",
    "Ters Sicilya’da siyah e5 ile d4 karesini kontrol ediyor. Beyaz Nc3 ile d5’e ikinci bir taşla baskı yapabilir.",
    "In the Reversed Sicilian, Black controls d4 with e5. White can add a second attacker to d5 with Nc3."
  ],
  "rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq - c7c5": [
    "c4 c5",
    "Simetrik İngiliz Açılışı’nda c piyonları karşılıklı d4 ve d5’i denetliyor. Simetriyi ilk hangi merkez sürüşü bozacak?",
    "In the Symmetrical English the c-pawns control d4 and d5. Which central pawn break will be the first to disturb the symmetry?"
  ],
  "rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - g2g3": [
    "d4 Nf6 c4 e6 g3",
    "Katalan hazırlığı: g2’ye yerleşecek fil d5 ve b7 üzerinden uzun çapraz baskısı kurar.",
    "Preparing the Catalan: a bishop on g2 exerts lasting pressure along the long diagonal."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/6P1/PP2PP1P/RNBQKBNR w KQkq - f1g2": [
    "d4 Nf6 c4 e6 g3 d5 Bg2",
    "Katalan fili hem şah kanadını korur hem de merkezdeki d5 karesini uzaktan hedef alır.",
    "The Catalan bishop shields the kingside while targeting d5 and the queenside from afar."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - f2f4": [
    "e4 e5 Nc3 Nf6 f4",
    "Viyana Gambiti f dikeyini açıp merkezde inisiyatif arar; siyah genellikle d5 ile karşılık verir.",
    "The Vienna Gambit opens the f-file for initiative; Black usually strikes back with d5."
  ],
  "rnbqkbnr/pppp1ppp/8/8/4Pp2/8/PPPP2PP/RNBQKBNR w KQkq - g1f3": [
    "e4 e5 f4 exf4 Nf3",
    "f3 atı Qh4+ şahını keserek siyahın piyonu tutarken şah kanadını zayıflatmasını bekler.",
    "Nf3 prevents Qh4+ while preparing to reclaim space in the center."
  ],
  "rnbqkb1r/pp1ppppp/5n2/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR w KQkq - e4e5": [
    "e4 c5 c3 Nf6 e5",
    "e5 sürüşü f6 atını kovarak merkezde alan kazanır; siyah genellikle Nd5 ile karşılık verir.",
    "Pushing e5 gains central space and drives the knight away, typically to d5."
  ],
  "r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - c6a5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5",
    "İki At Savunması’nda Na5 fili kovarak inisiyatif karşılığı bir piyon feda eder.",
    "In the Two Knights Defense, Na5 attacks the c4 bishop to seize initiative for a pawn."
  ],
  "rnbqkb1r/pppppppp/5n2/8/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - c7c5": [
    "d4 Nf6 c4 c5",
    "Benoni c5 ile d4 merkezine yandan saldırır ve d5 sürüşüne karşı asimetrik bir yapı kurar.",
    "The Benoni attacks d4 from the flank and steers into an asymmetric pawn structure."
  ],
  "rnbqkb1r/pp1ppppp/5n2/2p5/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - d4d5": [
    "d4 Nf6 c4 c5 d5",
    "d5 sürüşü merkezde alan kazanır ve siyahın c5/d6 kanadına karşı e4-e5 planını hazırlar.",
    "Advancing d5 grabs central space and prepares future e4-e5 pressure."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - c2c4": [
    "Nf3 d5 c4",
    "Réti Açılışı d5 piyonuna yandan saldırır; d4 sürülürse merkez taşlarla ve e3 ile yıpratılır.",
    "The Réti challenges d5 from the flank, aiming to undermine the center if Black pushes d4."
  ],
  "rnbqkb1r/ppp1pppp/3p1n2/8/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - g7g6": [
    "e4 d6 d4 Nf6 Nc3 g6",
    "Pirc Savunması esnek bekleyip g7 filiyle beyazın geniş merkezine karşı saldırı hazırlar.",
    "The Pirc stays flexible and prepares to strike White’s center with the g7 bishop and c5/e5."
  ],
  "rnbqkb1r/pppppppp/5n2/4P3/8/8/PPPP1PPP/RNBQKBNR b KQkq - f6d5": [
    "e4 Nf6 e5 Nd5",
    "Alekhine Savunması beyazın piyonlarını ileri çekip sonradan d6 ve c5 ile hedef almayı amaçlar.",
    "Alekhine’s Defense lures White’s pawns forward so Black can undermine them with d6 and c5."
  ],
  "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - d5c4": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4",
    "Slav’da dxc4 b5 tehdidiyle c4 piyonunu tutmaya çalışır; beyaz genellikle a4 ile karşılık verir.",
    "In the Slav, dxc4 threatens b5 to hold the extra pawn; White typically answers with a4."
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - e2e3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3",
    "e3 piyonu d4’ü destekler ve f1 filinin yolunu açarak sakin bir Nimzo-Hint gelişimi kurar.",
    "e3 reinforces d4 and clears the diagonal for the light-squared bishop in the Nimzo-Indian."
  ],
  "rnbqkb1r/ppp1pp1p/6p1/3n4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq - e2e4": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4",
    "Beyaz d5 atını tempo ile kovarak d4-e4 güçlü piyon merkezini kuruyor.",
    "White gains tempo on the d5 knight to establish a broad e4-d4 pawn center."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/6P1/PP2PPBP/RNBQK1NR b KQkq - d5c4": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 dxc4",
    "Açık Katalan’da siyah c4’ü alır; beyaz uzun çaprazdaki g2 filiyle hızlı gelişim ve baskı arar.",
    "In the Open Catalan, Black captures on c4 while White counts on the g2 bishop and rapid development."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR b KQkq - d7d5": [
    "e4 e5 Nc3 Nf6 f4 d5",
    "d5 hamlesi Viyana Gambiti’ne karşı en ilkeli merkez karşı saldırısıdır.",
    "Pushing d5 is the most principled central counterattack against the Vienna Gambit."
  ],
  "rnbqkb1r/pp1ppppp/8/2pnP3/8/2P5/PP1P1PPP/RNBQKBNR w KQkq - d2d4": [
    "e4 c5 c3 Nf6 e5 Nd5 d4",
    "d4 sürüşü e5 piyonunu destekleyip c1 filinin yolunu açarken merkezi tamamen ele geçiriyor.",
    "d4 backs up the e5 pawn, frees the c1 bishop, and claims central space."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - d2d4": [
    "e4 e5 Nf3 Nc6 Nc3 Nf6 d4",
    "Dört At İskoç varyantı simetriyi erkenden kırıp açık hatlarda aktif taş oyunu arar.",
    "The Scotch Four Knights breaks symmetry early to open lines for active piece play."
  ],
  "rnbqkb1r/pp1p1ppp/5n2/2pP4/8/2N5/PP2PPPP/R1BQKBNR b KQkq - d7d6": [
    "d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6",
    "Modern Benoni yapısı kuruldu: siyah e dikeyi ve vezir kanadı çoğunluğuyla karşı oyun arar.",
    "The Modern Benoni structure is set: Black seeks counterplay on the e-file and queenside majority."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/2P5/5N2/PP1PPPPP/RNBQKB1R b KQkq - d5d4": [
    "Nf3 d5 c4 d4",
    "Siyah d4 ile merkezde alan kazanıyor; beyaz şimdi e3 veya b4 ile bu ileri piyonu hedef alabilir.",
    "Black claims central space with d4; White can immediately challenge it with e3 or b4."
  ],
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - b1c3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3",
    "c3 atı e4 piyonunu koruyarak gelişiyor ve d5 karesini denetliyor; artık Sicilya ana hatlarına girildi.",
    "Nc3 defends e4 while developing and controlling d5, reaching the main Open Sicilian crossroads."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - b1c3": [
    "d4 d5 c4 e6 Nc3",
    "At d5 piyonuna ek baskı kuruyor ve e4 karesini destekleyerek vezir kanadında gelişimi hızlandırıyor.",
    "The knight increases pressure on d5 while supporting e4 and accelerating queenside development."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - g8f6": [
    "d4 d5 c4 e6 Nc3 Nf6",
    "Siyah d5’i atla destekleyip kısa rok yolunu açıyor; klasik Reddedilmiş Vezir Gambiti kuruluyor.",
    "Black reinforces d5 with a piece and clears the path for kingside castling in the Queen’s Gambit Declined."
  ],
  "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - d2d4": [
    "e4 c6 d4",
    "Beyaz iki merkez piyonunu yan yana kurarak alan kazanıyor ve siyahın d5 hamlesini bekliyor.",
    "White claims the full center with two pawns side by side, inviting Black’s planned d5 thrust."
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - e4e5": [
    "e4 c6 d4 d5 e5",
    "İlerleme varyantı: beyaz şah kanadında alan kazanıp f6 karesini kısıtlarken siyahın c8 filine tepki vermesini bekliyor.",
    "The Advance Variation: White grabs kingside space and takes away f6 while challenging Black to deploy the c8 bishop."
  ],
  "rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - c8f5": [
    "e4 c6 d4 d5 e5 Bf5",
    "Caro-Kann’ın temel fikri: siyah e6 sürmeden önce beyaz kareli filini piyon zincirinin dışına çıkarıyor.",
    "The hallmark Caro-Kann move: Black develops the light-squared bishop outside the pawn chain before playing e6."
  ],
  "rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - d2d4": [
    "e4 e6 d4",
    "Beyaz e4-d4 ikilisiyle merkezi ele geçiriyor; siyah bir sonraki hamlede d5 ile bu merkeze saldıracak.",
    "White builds an ideal e4–d4 pawn center before Black strikes back with d5."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - c7c5": [
    "e4 e6 d4 d5 e5 c5",
    "Fransız Savunması’nın ana kırışı: siyah beyaz piyon zincirinin tabanı olan d4’e hemen saldırıyor.",
    "The essential French counterblow: Black immediately attacks d4, the base of White’s pawn chain."
  ],
  "rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/8/PPP2PPP/RNBQKBNR w KQkq - c2c3": [
    "e4 e6 d4 d5 e5 c5 c3",
    "c3 piyonu d4’ü sağlamlaştırarak beyazın merkez zincirini koruyor ve siyahın c5 baskısını karşılıyor.",
    "Supporting d4 with c3 anchors White’s central pawn chain against Black’s pressure on the c-file."
  ],
  "rnbqkbnr/pp3ppp/4p3/2ppP3/3P4/2P5/PP3PPP/RNBQKBNR b KQkq - b8c6": [
    "e4 e6 d4 d5 e5 c5 c3 Nc6",
    "c6 atı d4 piyonuna ikinci bir saldırı ekliyor ve ardından Qb6 ile baskıyı artırmaya hazırlanıyor.",
    "Nc6 adds a second attacker to d4 and prepares to step up the pressure with Qb6."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - g1f3": [
    "d4 d5 Nf3",
    "Esnek bir gelişim hamlesi: beyaz e5’i kontrol ediyor ve Londra, Colle ya da Vezir Gambiti seçeneklerini açık tutuyor.",
    "A flexible developing move controlling e5 while keeping London, Colle, and Queen’s Gambit setups open."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/5N2/PPP1PPPP/RNBQKB1R b KQkq - g8f6": [
    "d4 d5 Nf3 Nf6",
    "Siyah e4’ü kontrol ederek simetrik ve sağlam bir gelişim sürdürüyor.",
    "Black develops naturally, contesting the e4 square and preparing kingside safety."
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P4/5N2/PPP1PPPP/RNBQKB1R w KQkq - c1f4": [
    "d4 d5 Nf3 Nf6 Bf4",
    "Londra Sistemi: beyaz e3 sürmeden önce koyu renkli filini dışarı çıkararak e5 karesini kontrol ediyor.",
    "The London System: White brings the dark-squared bishop outside the pawn chain before playing e3."
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/5N2/PPP1PPPP/RN1QKB1R b KQkq - e7e6": [
    "d4 d5 Nf3 Nf6 Bf4 e6",
    "Siyah d5’i sağlamlaştırıyor ve f8 filine çıkış açarak c5 karşı saldırısına hazırlanıyor.",
    "Black solidifies d5, frees the f8 bishop, and prepares a timely c5 counterstrike."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/3P1B2/5N2/PPP1PPPP/RN1QKB1R w KQkq - e2e3": [
    "d4 d5 Nf3 Nf6 Bf4 e6 e3",
    "e3 piyonu d4’ü destekleyip f1 filinin yolunu açıyor; Londra piyon piramidi şekilleniyor.",
    "e3 reinforces d4 and opens the diagonal for the f1 bishop, forming the London pyramid."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/3P1B2/4PN2/PPP2PPP/RN1QKB1R b KQkq - c7c5": [
    "d4 d5 Nf3 Nf6 Bf4 e6 e3 c5",
    "Siyah merkezdeki d4 piyonuna saldırarak Londra yapısına karşı aktif alan ve karşı oyun arıyor.",
    "Black challenges d4 right away, fighting for central space and queenside counterplay against the London."
  ],
  "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - c2c4": [
    "d4 Nf6 c4",
    "Beyaz c4 ile d5 karesini denetliyor ve merkeze piyonla yayılmadan önce alan avantajı kuruyor.",
    "White claims queenside space and controls d5, keeping the center flexible against Indian defenses."
  ],
  "rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - b1c3": [
    "d4 Nf6 c4 g6 Nc3",
    "At e4 sürüşünü hazırlıyor; siyah şimdi d5 ile Grünfeld’e veya Bg7 ile Şah Hint’e yönelebilir.",
    "Nc3 prepares e4, inviting Black to choose between Bg7 (King’s Indian) or d5 (Grünfeld)."
  ],
  "rnbqkb1r/pppppp1p/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - f8g7": [
    "d4 Nf6 c4 g6 Nc3 Bg7",
    "Şah Hint fili uzun çapraza yerleşti; ileride d4 merkezine ve e5 karesine güçlü baskı yapacak.",
    "The King’s Indian bishop claims the long diagonal, aiming toward e5 and White’s future d4 center."
  ],
  "rnbqk2r/ppppppbp/5np1/8/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - e2e4": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4",
    "Beyaz c4-d4-e4 üçlüsüyle geniş bir merkez kuruyor; siyah şimdi bunu d6 ve e5/c5 ile hedef alacak.",
    "White establishes a broad c4–d4–e4 pawn center, which Black will counterattack with d6 and e5 or c5."
  ],
  "rnbqk2r/ppppppbp/5np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR b KQkq - d7d6": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6",
    "d6 piyonu beyazın e5 sürüşünü durduruyor ve siyahın ...e5 merkez karşı saldırısını hazırlıyor.",
    "d6 prevents e5 and prepares Black’s classic ...e5 central counterstrike after castling."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - e5d4": [
    "e4 e5 Nf3 Nc6 d4 exd4",
    "Siyah merkezdeki gerilimi çözüyor; aksi hâlde beyaz dxe5 ile piyon ve alan kazanır.",
    "Black resolves central tension; leaving e5 undefended would hand White space and a pawn."
  ],
  "r1bqkbnr/pppp1ppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - f3d4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4",
    "İskoç Açılışı’nda beyaz piyonu atla geri alıyor ve açık merkezde hızlı taş oyunu başlatıyor.",
    "White recaptures in the Scotch, centralizing the knight and opening lines for rapid piece play."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - e4d5": [
    "e4 d5 exd5",
    "En ilkeli yanıt: beyaz piyonu alarak siyahı ya vezirle erken çıkmaya ya da Nf6 ile vakit harcamaya zorluyor.",
    "The most principled reply, forcing Black to recapture early with the queen or spend time recovering the pawn with Nf6."
  ],
  "rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - b1c3": [
    "e4 d5 exd5 Qxd5 Nc3",
    "Beyaz atını tempo ile geliştirerek merkezdeki siyah vezire saldırıyor.",
    "White develops with tempo by attacking Black’s exposed queen in the center."
  ],
  "rnb1kbnr/ppp1pppp/8/3q4/8/2N5/PPPP1PPP/R1BQKBNR b KQkq - d5a5": [
    "e4 d5 exd5 Qxd5 Nc3 Qa5",
    "İskandinav’ın ana hattı: vezir güvenli a5 karesine çekilirken c3 atını dolaylı biçimde gözlüyor.",
    "The main Scandinavian retreat: the queen sidesteps further attacks while indirectly eyeing the c3 knight."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/2P5/8/PP1PPPPP/RNBQKBNR w KQkq - b1c3": [
    "c4 e5 Nc3",
    "Beyaz d5 karesine ikinci bir kontrol ekliyor ve ters Sicilya yapısında esnek gelişimini sürdürüyor.",
    "White reinforces control of d5 and develops harmoniously in the Reversed Sicilian."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/2P5/2N5/PP1PPPPP/R1BQKBNR b KQkq - g8f6": [
    "c4 e5 Nc3 Nf6",
    "Siyah atını merkeze çıkararak d5 sürüşünü hazırlıyor ve beyazın e4 planını engelliyor.",
    "Black develops actively, preparing a potential d5 break and keeping an eye on e4."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4p3/2P5/2N5/PP1PPPPP/R1BQKBNR w KQkq - g2g3": [
    "c4 e5 Nc3 Nf6 g3",
    "Beyaz fianchetto ile g2 filini uzun çapraza yerleştirip d5 karesi üzerindeki baskıyı artırmaya hazırlanıyor.",
    "White prepares Bg2 to intensify long-diagonal pressure on d5 and the queenside."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4p3/2P5/2N3P1/PP1PPP1P/R1BQKBNR b KQkq - d7d5": [
    "c4 e5 Nc3 Nf6 g3 d5",
    "Siyah zaman kaybetmeden merkezi açarak beyazın g2 fili yerleşmeden aktif taş oyunu arıyor.",
    "Black opens the center immediately, seizing active piece play before White completes the fianchetto."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - f3e5": [
    "e4 e5 Nf3 Nf6 Nxe5",
    "Beyaz e5 piyonunu alıyor; siyah simetrik Nxe4 yerine önce d6 ile atı kovmalı.",
    "White captures on e5; Black must drive the knight away with d6 before taking on e4."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - d7d6": [
    "e4 e5 Nf3 Nf6 Nxe5 d6",
    "Petrov’un zorunlu ara hamlesi: atı e5’ten uzaklaştırdıktan sonra siyah e4’ü güvenle geri alacak.",
    "The key Petrov intermediate move: driving the white knight back before safely recapturing on e4."
  ],
  "rnbqkb1r/ppp2ppp/3p1n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - e5f3": [
    "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3",
    "At güvenli f3 karesine çekiliyor; beyaz şimdi gelişim ve d4 ile merkezde üstünlük arayacak.",
    "The knight retreats safely to f3, preparing to fight for the center with d4."
  ],
  "rnbqkb1r/ppp2ppp/3p1n2/8/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - f6e4": [
    "e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4",
    "Siyah piyonu geri aldı ve dengeli, sağlam bir Petrov orta oyununa girildi.",
    "Black restores material equality and enters a solid, balanced Petrov position."
  ],
  "rnbqkbnr/pp1ppppp/8/2p5/4P3/2P5/PP1P1PPP/RNBQKBNR b KQkq - g8f6": [
    "e4 c5 c3 Nf6",
    "Alapin’e karşı en dinamik yanıt: siyah e4’e saldırarak beyazı e5 sürmeye teşvik ediyor.",
    "The most dynamic answer to the Alapin: attacking e4 to provoke e5."
  ],
  "rnbqkb1r/pp1ppppp/5n2/2p1P3/8/2P5/PP1P1PPP/RNBQKBNR b KQkq - f6d5": [
    "e4 c5 c3 Nf6 e5 Nd5",
    "At d5’te merkezileşiyor; siyah şimdi d6 veya Nc6 ile beyazın merkez piyonlarına saldıracak.",
    "The knight centralizes on d5, setting up counterplay against White’s pawn center with Nc6 and d6."
  ],
  "rnbqkb1r/pp1ppppp/8/2pnP3/3P4/2P5/PP3PPP/RNBQKBNR b KQkq - c5d4": [
    "e4 c5 c3 Nf6 e5 Nd5 d4 cxd4",
    "Siyah c5-d4 değişimiyle merkezi sadeleştiriyor ve c3’teki piyonun bıraktığı karelerden yararlanıyor.",
    "Black trades on d4 to liquidate tension and fight for active piece squares."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - d7d5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5",
    "f7’ye yönelik çift saldırıyı durdurmanın tek ilkeli yolu: filin çaprazını tempo ile kesiyor.",
    "The only principled defense against Nxf7: blocking the c4 bishop’s diagonal with tempo."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - g8f6": [
    "e4 e5 Nc3 Nf6",
    "Siyah e4’e karşı gelişerek Viyana Açılışı’na en doğal ve esnek yanıtı veriyor.",
    "Black develops actively against e4, meeting the Vienna with natural piece play."
  ],
  "rnbqkb1r/ppp2ppp/5n2/3pp3/4PP2/2N5/PPPP2PP/R1BQKBNR w KQkq - f4e5": [
    "e4 e5 Nc3 Nf6 f4 d5 fxe5",
    "Beyaz e5’i alarak siyahın atını harekete geçmeye zorluyor ve keskin merkez mücadelesini başlatıyor.",
    "White captures on e5, forcing Black’s knight to jump forward into a sharp central struggle."
  ],
  "rnbqkb1r/ppp2ppp/5n2/3pP3/4P3/2N5/PPPP2PP/R1BQKBNR b KQkq - f6e4": [
    "e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4",
    "At merkeze sıçrıyor; siyah d5’i tutarak beyazın f4 kırışına aktif taş oyunuyla karşılık veriyor.",
    "The knight leaps to e4, fighting actively for the center and keeping White’s initiative in check."
  ],
  "rnbqkbnr/pppp1ppp/8/8/4Pp2/5N2/PPPP2PP/RNBQKB1R b KQkq - g7g5": [
    "e4 e5 f4 exf4 Nf3 g5",
    "Klasik Şah Gambiti savunması: siyah f4 piyonunu tutmaya çalışıyor ve g4 tehdidi yaratıyor.",
    "The classical King’s Gambit defense: Black clings to the f4 pawn and threatens g4."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R b KQkq - g8f6": [
    "e4 e5 Nf3 Nc6 Nc3 Nf6",
    "Dört At Oyunu: iki taraf da tüm atlarını merkeze geliştirerek sağlam bir düzen kurdu.",
    "The Four Knights Game: both sides develop all knights toward the center for solid control."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/3PP3/2N2N2/PPP2PPP/R1BQKB1R b KQkq - e5d4": [
    "e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4",
    "Siyah merkezdeki gerilimi çözüyor; beyaz şimdi Nxd4 ile açık hatlarda aktif oyun kuracak.",
    "Black resolves the central tension, inviting Nxd4 and an open, tactical middlegame."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/8/3pP3/2N2N2/PPP2PPP/R1BQKB1R w KQkq - f3d4": [
    "e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4 Nxd4",
    "Beyaz piyonu atla geri alıyor; siyah genellikle Bb4 ile c3 atını açmaza alarak karşılık verir.",
    "White recaptures centrally; Black usually counterattacks with Bb4 pinning the c3 knight."
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - g1f3": [
    "d4 d5 c4 c6 Nf3",
    "Beyaz e5 karesini kontrol edip gelişimini sürdürerek Slav Savunması’nda c3 karesini esnek tutuyor.",
    "White develops naturally and controls e5 while keeping flexibility against the Slav."
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R b KQkq - g8f6": [
    "d4 d5 c4 c6 Nf3 Nf6",
    "Siyah d5’i taşla destekliyor ve e4 sürüşünü denetleyerek ana Slav hattına giriyor.",
    "Black develops toward the center, reinforcing d5 and entering the main Slav lines."
  ],
  "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - b1c3": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3",
    "At d5 piyonuna baskı kuruyor; siyah şimdi dxc4, e6 (Yarı-Slav) veya a6 arasında seçim yapacak.",
    "Nc3 increases pressure on d5, asking Black to pick between dxc4, e6 (Semi-Slav), or a6."
  ],
  "rnbqkb1r/pppp1ppp/4pn2/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - b1c3": [
    "d4 Nf6 c4 e6 Nc3",
    "Beyaz e4 kurmaya hazırlanıyor ve siyahı Nimzo-Hint’in imza hamlesi Bb4’e davet ediyor.",
    "White prepares e4 and invites Black’s signature Nimzo-Indian pin with Bb4."
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N1P3/PP3PPP/R1BQKBNR b KQkq - e8g8": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O",
    "Siyah şahını erkenden güvene alıp d5 veya c5 ile merkeze saldırmaya hazırlanıyor.",
    "Black castles promptly, preparing to strike White’s center with c5 or d5."
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - c4d5": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5",
    "Grünfeld Değişim varyantı: beyaz merkezi genişletmek için d5’te değişime giriyor.",
    "The Grünfeld Exchange: White trades on d5 to build a dominant pawn center with e4."
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3P4/3P4/2N5/PP2PPPP/R1BQKBNR b KQkq - f6d5": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5",
    "Siyah atla geri alarak c3 atına baskı kuruyor ve beyazın e4 sürüşüne hazırlanıyor.",
    "Black recaptures with the knight, eyeing c3 and inviting White’s ambitious e4 push."
  ],
  "rnbqkb1r/ppp1pp1p/6p1/3n4/3PP3/2N5/PP3PPP/R1BQKBNR b KQkq - d5c3": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3",
    "Siyah c3 atını kırarak beyazın merkezini piyonla desteklemesine izin veriyor; ardından c5 ve Bg7 ile bu merkeze saldıracak.",
    "Black trades on c3 to hand White a big center that Black will immediately undermine with Bg7 and c5."
  ],
  "rnbqkb1r/ppp1pp1p/6p1/8/3PP3/2n5/PP3PPP/R1BQKBNR w KQkq - b2c3": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3",
    "Beyaz d4’ü c3 piyonuyla destekleyip açık b-hattını alıyor; keskin Grünfeld ana tablosu kuruldu.",
    "White fortifies d4 with bxc3 and opens the b-file, setting up the classic Grünfeld battle."
  ],
  "rnbqkb1r/pppp1ppp/4pn2/8/2PP4/6P1/PP2PP1P/RNBQKBNR b KQkq - d7d5": [
    "d4 Nf6 c4 e6 g3 d5",
    "Siyah merkezde yer tutuyor ve Katalan filinin uzun çaprazını piyon yapısıyla sınırlamaya çalışıyor.",
    "Black stakes a claim in the center to blunt White’s upcoming Catalan bishop on g2."
  ],
  "rnbqkb1r/pp1ppppp/5n2/2pP4/2P5/8/PP2PPPP/RNBQKBNR b KQkq - e7e6": [
    "d4 Nf6 c4 c5 d5 e6",
    "Modern Benoni kırışı: siyah d5 piyonuna saldırarak e-hattını ve vezir kanadındaki çoğunluğunu harekete geçiriyor.",
    "The Modern Benoni break: Black attacks d5 to open the e-file and create a queenside majority."
  ],
  "rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/8/PP2PPPP/RNBQKBNR w KQkq - b1c3": [
    "d4 Nf6 c4 c5 d5 e6 Nc3",
    "Beyaz d5 piyonunu taşla koruyor ve exd5 sonrası merkezdeki alan avantajını tutmaya hazırlanıyor.",
    "White develops and supports d5, preparing to keep a strong central space advantage after exd5."
  ],
  "rnbqkb1r/pp1p1ppp/4pn2/2pP4/2P5/2N5/PP2PPPP/R1BQKBNR b KQkq - e6d5": [
    "d4 Nf6 c4 c5 d5 e6 Nc3 exd5",
    "Siyah e-hattını açıyor; e6’daki gerilimi çözerek Re8 ile e4 piyonuna baskı kurmayı planlıyor.",
    "Black opens the e-file to generate piece pressure against White’s future e4 pawn."
  ],
  "rnbqkb1r/pp1p1ppp/5n2/2pp4/2P5/2N5/PP2PPPP/R1BQKBNR w KQkq - c4d5": [
    "d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5",
    "Beyaz piyonla geri alarak merkezde 4’e 3 çoğunluk kazanıyor ve e4 sürüşüne zemin hazırlıyor.",
    "White recaptures with the c-pawn, establishing a central pawn majority and preparing e4."
  ],
  "rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - d7d5": [
    "Nf3 d5",
    "Siyah merkezde doğrudan alan alarak beyazın hipermodern Réti düzenine sağlam bir yanıt veriyor.",
    "Black occupies the center directly in response to White’s flexible Réti Opening."
  ],
  "rnbqkbnr/ppp1pppp/8/8/2Pp4/5N2/PP1PPPPP/RNBQKB1R w KQkq - e2e3": [
    "Nf3 d5 c4 d4 e3",
    "Beyaz siyahın ileri d4 piyonuna hemen saldırarak merkezi açıyor ve f1 filinin yolunu temizliyor.",
    "White immediately challenges Black’s advanced d4 pawn while freeing the f1 bishop."
  ],
  "rnbqkbnr/ppp1pppp/8/8/2Pp4/4PN2/PP1P1PPP/RNBQKB1R b KQkq - b8c6": [
    "Nf3 d5 c4 d4 e3 Nc6",
    "Siyah d4’ü geliştirici bir hamleyle koruyor ve exd4 sonrası Nxd4 ile aktif merkez atı kurmayı hedefliyor.",
    "Black defends d4 while developing, ready to meet exd4 with a centralized knight on d4."
  ],
  "r1bqkbnr/ppp1pppp/2n5/8/2Pp4/4PN2/PP1P1PPP/RNBQKB1R w KQkq - e3d4": [
    "Nf3 d5 c4 d4 e3 Nc6 exd4",
    "Beyaz d4’teki piyon kancasını kaldırıp e-hattını açıyor ve dinamik taş mücadelesine giriyor.",
    "White removes the d4 wedge and opens the e-file for active piece play."
  ],
  "r1bqkbnr/ppp1pppp/2n5/8/2PP4/5N2/PP1P1PPP/RNBQKB1R b KQkq - c6d4": [
    "Nf3 d5 c4 d4 e3 Nc6 exd4 Nxd4",
    "Siyah merkezde d4’ü atla tutuyor; iki taraf için de açık hatlı, dengeli bir orta oyun başlıyor.",
    "Black recaptures centrally with the knight, entering a balanced, open-file middlegame."
  ],
  "r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - e1g1": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O",
    "Beyaz şahını güvenceye alıyor; Siyah e4 piyonunu alırsa Re1 ile güçlü merkez inisiyatifi doğar.",
    "White castles early; if Black captures e4, Re1 creates strong central initiative."
  ],
  "r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - f1e1": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1",
    "e4 piyonu artık korunduğu için Bxc6 ve Nxe5 gerçek bir tehdit haline geldi.",
    "With e4 defended, Bxc6 followed by Nxe5 is now a real threat."
  ],
  "r1bqk2r/2ppbppp/p1n2n2/1p2p3/B3P3/5N2/PPPP1PPP/RNBQR1K1 w kq - a4b3": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3",
    "İspanyol fili f7 karesine bakan ideal a2–g8 çaprazına yerleşti.",
    "The Spanish bishop reaches its ideal a2–g8 diagonal eyeing f7."
  ],
  "r1bqk2r/2p1bppp/p1np1n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 w kq - c2c3": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3",
    "c3 piyonu hem d4 sürüşünü hazırlar hem de file güvenli c2 yuvasını açar.",
    "c3 prepares the d4 central push and clears the c2 shelter for the bishop."
  ],
  "r1bq1rk1/2p1bppp/p1np1n2/1p2p3/4P3/1BP2N2/PP1P1PPP/RNBQR1K1 w - - h2h3": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3",
    "h3 hamlesi ...Bg4 açmazını keser; şimdi beyaz d4 sürüşü ve Nbd2–f1–g3 manevrasına hazır.",
    "h3 prevents ...Bg4 pins before White launches d4 and the classic Nbd2–f1–g3 maneuver."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - d2d3": [
    "e4 e5 Nf3 Nc6 Bb5 Nf6 d3",
    "Anti-Berlin 4.d3: beyaz erken vezir değişiminden kaçınıp zengin orta oyun kurar.",
    "Anti-Berlin 4.d3 sidesteps the Berlin endgame to keep a rich middlegame."
  ],
  "r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/5N2/P1PP1PPP/RNBQK2R w KQkq - c2c3": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3",
    "Beyaz c5 filini tekrar kovalayarak d4 merkez kırışına hazırlanıyor.",
    "White gains another tempo on the bishop while preparing the d4 central strike."
  ],
  "r1bqk1nr/pppp1ppp/2n5/b3p3/2B1P3/2P2N2/P2P1PPP/RNBQK2R w KQkq - d2d4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4",
    "Merkez açılırken beyazın gelişim üstünlüğü ve a3–f8 / c4–f7 çaprazları canlanıyor.",
    "Opening the center activates White’s lead in development along the a3–f8 and c4–f7 diagonals."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - d2d3": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3",
    "Giuoco Pianissimo: merkezde sağlam e4–d3 yapısı kurulup rok ve Nbd2–f1–g3 manevrası hazırlanır.",
    "Giuoco Pianissimo: White reinforces e4 solidly before castling and rerouting Nbd2–f1–g3."
  ],
  "r1bqk2r/1pp2ppp/p1np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w kq - a2a4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4",
    "a4 hamlesi siyahın ...b5 alan kazanışını sınırlar ve c4 filine a2 çekilişi açar.",
    "a4 restrains Black’s ...b5 expansion and opens an a2 retreat for the bishop."
  ],
  "r1bqk2r/bpp2ppp/p1np1n2/4p3/P1B1P3/2PP1N2/1P3PPP/RNBQ1RK1 w kq - f1e1": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4 Ba7 Re1",
    "Re1 hamlesi e4’ü aşırı korur ve at için f1 karesini boşaltır.",
    "Re1 overprotects e4 and vacates f1 for the knight maneuver."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/8/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - d4c6": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6",
    "İskoç Schmidt Varyantı: beyaz c6 atını kırarak siyahın piyonlarını dubleler ve e5 sürüşünü hazırlar.",
    "Scotch Schmidt Variation: White doubles Black’s c-pawns and prepares the e5 push."
  ],
  "r1bqkb1r/p1pp1ppp/2p2n2/8/4P3/8/PPP2PPP/RNBQKB1R w KQkq - e4e5": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5",
    "e5 sürüşü f6 atını tempoyla kovarak beyaz için alan avantajı yaratır.",
    "Pushing e5 drives the f6 knight back with tempo and seizes central space."
  ],
  "r1b1kb1r/p1ppqppp/2p5/3nP3/8/8/PPP1QPPP/RNB1KB1R w KQkq - c2c4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4",
    "c4 hamlesi d5 atını merkezden kovarak beyazın alan üstünlüğünü pekiştiriyor.",
    "c4 kicks the d5 knight out of the center and consolidates White’s space edge."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b5/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - c1e3": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3",
    "Beyaz d4 atını desteklerken c5 filine karşı oyun kurar ve c3 planını hazırlar.",
    "White reinforces the d4 knight while challenging the c5 bishop and preparing c3."
  ],
  "r1b1k1nr/pppp1ppp/2n2q2/2b5/3NP3/4B3/PPP2PPP/RN1QKB1R w KQkq - c2c3": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3",
    "c3 hamlesi d4 karesini betonlar; siyahın c5 fili ve f6 vezirinin ortak baskısını keser.",
    "c3 anchors the d4 square and blunts the combined pressure of Black’s bishop and queen."
  ],
  "rnbqkb1r/ppp2ppp/8/3pP3/4n3/2N5/PPPP2PP/R1BQKBNR w KQkq - g1f3": [
    "e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3",
    "Beyaz f-hattını açarak hızla gelişiyor ve d4 sürüşüne hazırlanıyor.",
    "White opens the f-file, develops swiftly, and prepares to claim the center with d4."
  ],
  "rnbqk2r/ppp2ppp/8/2bpP3/4n3/2N2N2/PPPP2PP/R1BQKB1R w KQkq - d2d4": [
    "e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3 Bc5 d4",
    "d4 hamlesi c5 filine tempo kazanarak merkezi ele geçirir.",
    "d4 seizes the center with tempo against Black’s c5 bishop."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - f1c4": [
    "e4 e5 Nc3 Nc6 Bc4",
    "Beyaz f7 karesine baskı kurup d3 ve f4 ile şah kanadı saldırısına hazırlanıyor.",
    "White eyes f7 and prepares a kingside attack with d3 and f4."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP4/PPP2PPP/R1BQK1NR w KQkq - f2f4": [
    "e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5 f4",
    "Viyana saldırısı başladı: beyaz f-hattını açarak şah kanadında inisiyatif arıyor.",
    "The Vienna attack launches: White opens the f-file to build kingside initiative."
  ],
  "r1bqkbnr/pp3ppp/2n1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R b KQkq - d8b6": [
    "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6",
    "Siyah vezir b6’dan hem d4 merkezine hem de zayıflayan b2 piyonuna çifte baskı kuruyor.",
    "From b6, Black’s queen pressures both the d4 center and the undefended b2 pawn."
  ],
  "r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/P1P2N2/1P3PPP/RNBQKB1R b KQkq - c5c4": [
    "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4",
    "c4 sürüşü vezir kanadında alan kazanıp beyazın taş hareketliliğini kısıtlar.",
    "Pushing c4 gains queenside space and clamps down on White’s dark squares."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3pP3/3P4/2N5/PPP2PPP/R1BQKBNR b KQkq - f6d7": [
    "e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7",
    "At d7’ye çekilerek siyahın ...c5 ve ...f6 çifte merkez kırışının yolunu açıyor.",
    "Retreating to d7 clears the way for Black’s thematic ...c5 and ...f6 pawn breaks."
  ],
  "rnbqkb1r/pppn1ppp/4p3/3pP3/3P1P2/2N5/PPP3PP/R1BQKBNR b KQkq - c7c5": [
    "e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5",
    "Siyah beyazın geniş merkezini hemen ...c5 kırışıyla sorguluyor.",
    "Black immediately strikes at White’s broad pawn chain with ...c5."
  ],
  "rnb1kb1r/ppp1pppp/5n2/q7/3P4/2N2N2/PPP2PPP/R1BQKB1R b KQkq - c7c6": [
    "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6",
    "c6 hamlesi d5 karesini tutar ve siyah vezire c7 kaçış koridoru açar.",
    "c6 guards d5 and creates a safe c7 retreat square for the queen."
  ],
  "rnb1kb1r/pp2pppp/2p2n2/q7/2BP4/2N2N2/PPP2PPP/R1BQK2R b KQkq - c8f5": [
    "e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5",
    "Siyah ...e6 oynamadan önce c8 filini dışarı çıkararak piyon zinciri içine kilitlenmekten kurtuluyor.",
    "Black develops the light-squared bishop outside the pawn chain before playing ...e6."
  ],
  "rn1qkbnr/pp3ppp/2p1p3/3pPb2/3P4/5N2/PPP1BPPP/RNBQK2R b KQkq - c6c5": [
    "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5",
    "Siyah d4 tabanına ...c5 darbesiyle vurarak beyazın merkez üstünlüğünü kırıyor.",
    "Black strikes the d4 base with ...c5 to undermine White’s central space."
  ],
  "rnbqkbnr/pp2pppp/2p5/8/3PN3/8/PPP2PPP/R1BQKBNR b KQkq - c8f5": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5",
    "Klasik Caro-Kann: siyah e4 atına tempoyla saldırarak filini doğal karesine yerleştiriyor.",
    "Classical Caro-Kann: Black develops the c8 bishop with tempo against White’s e4 knight."
  ],
  "rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - h7h6": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6",
    "h6 hamlesi beyazın h5 ile fili sıkıştırmasını engellemek için h7 kaçış karesi açar.",
    "h6 creates the vital h7 escape square before White can trap the bishop with h5."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N1B3/PPP2PPP/R2QKB1R b KQkq - e7e5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5",
    "Najdorf’ta ...e5 merkezdeki atı kovar ve d5 karesi karşılığında dinamik taş oyunu kazandırır.",
    "In the Najdorf, ...e5 drives the knight back and trades control of d5 for dynamic piece play."
  ],
  "rnbqkb1r/1p3ppp/p2p1n2/4p3/4P3/1NN1B3/PPP2PPP/R2QKB1R b KQkq - c8e6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6",
    "Be6 gelişimi d5 ve c4 karelerini denetlerken siyahın vezir kanadı planını destekler.",
    "Be6 controls c4 and d5 while smoothly completing Black’s queenside development."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/8/2pP4/6P1/PP2PPBP/RNBQK1NR w KQkq - g1f3": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3",
    "Açık Katalan: beyaz piyonu kovalamak yerine gelişip rok atar ve Qc2/Qa4+ ile piyonu geri alır.",
    "Open Catalan: White prioritizes development and castling before smoothly regaining the c4 pawn."
  ],
  "rnbq1rk1/ppp1bppp/4pn2/8/2pP4/5NP1/PP2PPBP/RNBQ1RK1 w - - d1c2": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 Be7 O-O O-O Qc2",
    "Qc2 hamlesi hem c4 piyonuna saldırır hem de e4 sürüşünü hazırlar.",
    "Qc2 attacks c4 while preparing a timely central e4 push."
  ],
  "rnbq1rk1/1pp1bppp/p3pn2/8/2pP4/5NP1/PPQ1PPBP/RNB2RK1 w - - c2c4": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 Be7 O-O O-O Qc2 a6 Qxc4",
    "Beyaz c4 piyonunu geri alırken g2 fili ve c-hattıyla kalıcı inisiyatif tutar.",
    "White regains c4 while retaining lasting pressure with the g2 bishop and c-file."
  ],
  "rnbqkb1r/ppp2ppp/8/3np3/8/2N3P1/PP1PPP1P/R1BQKBNR w KQkq - f1g2": [
    "c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2",
    "g2 fili d5 atına ve b7 piyonuna doğrudan uzun çapraz baskısı kuruyor.",
    "The g2 bishop immediately hits the d5 knight and eyes b7 along the long diagonal."
  ],
  "r1bqk1nr/pp1pppbp/2n3p1/2p5/2P5/2N3P1/PP1PPPBP/R1BQK1NR w KQkq - e2e4": [
    "c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4",
    "Botvinnik Sistemi: c4–d3–e4 piyonları d5 karesini kilitler; Nge2 ve f4 planlanır.",
    "Botvinnik System: White clamps down on d5 and prepares Nge2, d3, and f4."
  ],
  "r1bqk1nr/pp2ppbp/2np2p1/2p5/2P1P3/2N3P1/PP1P1PBP/R1BQK1NR w KQkq - g1e2": [
    "c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4 d6 Nge2",
    "Nge2 gelişimi f-piyonunun yolunu açık bırakarak beyazın f4 kırışını hazırlar.",
    "Developing Nge2 keeps the f-pawn unobstructed for White’s planned f4 push."
  ],
  "rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQK2R b KQ - e7e5": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5",
    "Şah Hint ana kırışı: siyah şahını güvenceye aldıktan sonra d4 merkezine ...e5 ile vuruyor.",
    "The thematic King’s Indian strike: after castling, Black challenges d4 directly with ...e5."
  ],
  "r1bq1rk1/ppp2pbp/2np1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 b - - c6e7": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7",
    "Merkez kilitlendi; siyah ...Nd7 ve ...f5 ile şah kanadı saldırısını başlatacak, beyaz ise c5’e gidecek.",
    "With the center closed, Black prepares ...Nd7 and ...f5 on the kingside while White expands on the queenside."
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/1bPP4/2NBP3/PP3PPP/R1BQK1NR b KQ - d7d5": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5",
    "Rubinstein Varyantı: siyah hızlı rok sonrası ...d5 ve ...c5 ile merkeze baskı kuruyor.",
    "Rubinstein Variation: after rapid castling, Black strikes the center with ...d5 and ...c5."
  ],
  "rnbq1rk1/ppp2ppp/4pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQK2R b KQ - c7c5": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5",
    "Siyah hem d5 hem c5 ile beyazın merkezini iki koldan zorluyor.",
    "Black challenges White’s center from both d5 and c5 simultaneously."
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/2PP4/P1Q5/1P2PPPP/R1B1KBNR b KQ - b7b6": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6",
    "Klasik Nimzo-Hint: siyah fil çiftini verip b7 filiyle e4 karesini kalıcı olarak kontrol ediyor.",
    "Classical Nimzo-Indian: Black trades on c3 and fianchettoes on b7 to clamp down on e4."
  ],
  "rnbqkb1r/ppp1pp1p/6p1/8/3PP3/2P5/P4PPP/R1BQKBNR b KQkq - f8g7": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7",
    "Grünfeld’in kalbi: g7 fili uzun çaprazdan d4 ve c3’e ateş açarken ...c5 kırışı geliyor.",
    "Heart of the Grünfeld: the g7 bishop rakes the long diagonal at d4 while ...c5 is next."
  ],
  "rnbqk2r/ppp1ppbp/6p1/8/3PP3/2P2N2/P4PPP/R1BQKB1R b KQkq - c7c5": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5",
    "Siyah ...c5 ile beyazın büyük d4–e4 merkezini parçalamaya başlıyor.",
    "Black launches the signature ...c5 blow to shatter White’s broad d4–e4 center."
  ],
  "rnbqkb1r/pp2pppp/2p2n2/8/P1pP4/2N2N2/1P2PPPP/R1BQKB1R b KQkq - c8f5": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5",
    "c8 fili piyon zincirinin dışına çıktı; artık siyah ...e6 ile kaya gibi sağlam yapı kurabilir.",
    "The c8 bishop is safely outside the chain, allowing Black a rock-solid ...e6 next."
  ],
  "rn1qkb1r/pp3ppp/2p1pn2/5b2/P1BP4/2N1PN2/1P3PPP/R1BQK2R b KQkq - f8b4": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4",
    "b4 fili c3 atını açmaza alarak beyazın e4 sürüşünü frenliyor.",
    "Pinning c3 with ...Bb4 restrains White’s central e4 advance."
  ],
  "r1bqk2r/pp3ppp/2nbpn2/2pp4/3P1B2/2P1PN2/PP1N1PPP/R2QKB1R w KQkq - f4g3": [
    "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3",
    "Londra’nın imza çekilişi: siyah fili değişirse hxg3 ile beyaz yarı açık h-hattı kazanır.",
    "Signature London retreat: if Black trades bishops, hxg3 opens the h-file for White’s rook."
  ],
  "r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2P1PNB1/PP1N1PPP/R2QKB1R w KQ - f1d3": [
    "d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3",
    "d3 fili h7 çaprazına yerleşti; şimdi Ne5 ve şah kanadı saldırısı gündemde.",
    "The d3 bishop eyes h7 while White prepares Ne5 and a kingside initiative."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - c1e3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3",
    "İngiliz Saldırısı! Beyaz f3, Qd2, O-O-O ve g4–h4 ile şah kanadından mat saldırısına hazırlanıyor.",
    "The English Attack! White gears up for f3, Qd2, O-O-O, and a kingside g4–h4 pawn storm."
  ],
  "rnbqkb1r/1p3ppp/p2p1n2/4p3/3NP3/2N1B3/PPP2PPP/R2QKB1R w KQkq - d4b3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3",
    "At b3’e çekilir; buradan a5 ve d5’i destekler ancak artık şah kanadından uzaktadır.",
    "The knight retreats to b3, eyeing a5 and clearing the d-file, though far from the kingside."
  ],
  "rn1qkb1r/1p3ppp/p2pbn2/4p3/4P3/1NN1B3/PPP2PPP/R2QKB1R w KQkq - f2f3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3",
    "Beyaz e4’ü taş gibi sağlamlaştırır, ...Ng4’ü keser ve g4 piyon sürüşüne temel atar.",
    "White reinforces e4, stops ...Ng4 forever, and prepares to launch g2–g4."
  ],
  "rn1qkb1r/1p3ppp/p2pbn2/4p3/4P3/1NN1BP2/PPP3PP/R2QKB1R b KQkq - f8e7": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7",
    "Sağlam gelişim ve kısa rok hazırlığı. h5 yerine önce şah güvenliğini ve taş koordinasyonunu tamamlıyoruz.",
    "Solid development preparing kingside castling and smooth rook coordination."
  ],
  "rn1qk2r/1p2bppp/p2pbn2/4p3/4P3/1NN1BP2/PPP3PP/R2QKB1R w KQkq - d1d2": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2",
    "Beyaz uzun rok (O-O-O) yolunu açar ve Bh6 ile siyahın g7 savunucularını takas etmeyi de tehdit eder.",
    "White clears the way for O-O-O and aligns the e3 bishop with the d2 queen."
  ],
  "rn1qk2r/1p2bppp/p2pbn2/4p3/4P3/1NN1BP2/PPPQ2PP/R3KB1R b KQkq - e8g8": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O",
    "Kısa rok cesur görünür ama Siyah hazırdır: Beyaz g4 sürerken sen ...b5, ...Nbd7, ...Nb6–c4 ve ...Rc8 ile uzun rok şahına yetişirsin!",
    "Castling into the storm looks bold, yet Black is ready: while White pushes g4, you strike on the queenside with ...Nbd7, ...b5, ...Rc8, and ...Nb6–c4!"
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - c1g5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5",
    "En keskin silah! Beyaz f6 atını vezire açmaza alır; 6...e5? oynarsan d5 karesi kalıcı olarak düşer.",
    "White’s sharpest weapon! Pinning f6 directly stops 6...e5? because d5 would fall permanently."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/6B1/3NP3/2N5/PPP2PPP/R2QKB1R b KQkq - e7e6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6",
    "Tek ve zorunlu yapı: e6 piyonu d5’i duvar gibi tutar, f8 filini açar ve e5 yarmasına hazır bekler.",
    "The essential Scheveningen-Najdorf shield: 6...e6 guards d5 solidly and prepares ...Be7 to break the pin."
  ],
  "rnbqkb1r/1p3ppp/p2ppn2/6B1/3NP3/2N5/PPP2PPP/R2QKB1R w KQkq - f2f4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4",
    "Beyaz tam güçle yükleniyor: Qf3, O-O-O ve e4–e5 veya f4–f5 yarmasıyla Siyah şahı merkezde yakalamak istiyor.",
    "Full aggression: White prepares Qf3, O-O-O, and a devastating e4–e5 or f4–f5 central breakthrough."
  ],
  "rnbqkb1r/1p3ppp/p2ppn2/6B1/3NPP2/2N5/PPP3PP/R2QKB1R b KQkq - f8e7": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7",
    "Pratik ve güvenilir ana cevap! Açmazı derhal çözer, kısa rok hazırlar ve 8.Qf3 sonrası 8...Qc7 ile güvenli gelişim sağlar.",
    "The practical, battle-tested choice! Breaks the pin cleanly, prepares castling, and sidesteps chaotic Poisoned Pawn theory."
  ],
  "rnbqk2r/1p2bppp/p2ppn2/6B1/3NPP2/2N5/PPP3PP/R2QKB1R w KQkq - d1f3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3",
    "Vezir hem f4/e5 sürüşünü destekler hem de a8–h1 çaprazından b7 piyonuna gizlice göz kırpar.",
    "The queen backs up e4–e5, prepares O-O-O, and x-rays b7 along the long diagonal."
  ],
  "rnbqk2r/1p2bppp/p2ppn2/6B1/3NPP2/2N2Q2/PPP3PP/R3KB1R b KQkq - d8c7": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7",
    "Çok amaçlı Sicilya veziri! Yarı açık c dikeyini tutar, e5 karesini kontrol eder ve a8 kalesinin tehlikeye girmesini önler.",
    "The multipurpose Sicilian queen! Controls the c-file, reinforces e5, and steps off the d-file while guarding against e5 x-rays."
  ],
  "rnb1k2r/1pq1bppp/p2ppn2/6B1/3NPP2/2N2Q2/PPP3PP/R3KB1R w KQkq - e1c1": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O",
    "Beyaz uzun rokla d dikeyine kale getirir; artık g4 veya Bd3–Rhe1 ile hücum başlayacak.",
    "White castles long, bringing a rook to the d-file before launching g4 or Rhe1."
  ],
  "rnb1k2r/1pq1bppp/p2ppn2/6B1/3NPP2/2N2Q2/PPP3PP/2KR1B1R b kq - b8d7": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7",
    "Esnek gelişim tamamlandı! At c5 veya b6’ya zıplayabilir, b7 fili özgür kalır ve ...b5 + ...Bb7 ile Beyaz şaha karşı güçlü saldırı başlar.",
    "Flexible development complete! The knight eyes c5/b6 without blocking the c-file, readying ...b5 and ...Bb7 against White’s king."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - f1e2": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2",
    "Klasik 6.Be2: Beyaz keskin taktiklerden kaçıp kısa rok, f4 ve d5 karesine konumsal baskı kurmak ister.",
    "Classical 6.Be2: White sidesteps wild tactics, aiming for O-O, f4, and long-term control of d5."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP1BPPP/R1BQK2R b KQkq - e7e5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5",
    "6.Bg5 olmadığı için 6...e5! artık tam zamanında! Merkezde alan kazanır ve atı b3’e sürer.",
    "With no Bg5 pin, 6...e5! is fully justified! You gain central space and drive the knight back to b3."
  ],
  "rnbqkb1r/1p3ppp/p2p1n2/4p3/3NP3/2N5/PPP1BPPP/R1BQK2R w KQkq - d4b3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3",
    "At b3’e döner; Beyazın uzun vadeli fikri a4–a5 veya Bg5–Bxf6 ile d5 karesini ele geçirmektir.",
    "The knight retreats to b3; White hopes to trade off d5 defenders with Bg5 or clamp down with a4."
  ],
  "rnbqkb1r/1p3ppp/p2p1n2/4p3/4P3/1NN5/PPP1BPPP/R1BQK2R b KQkq - f8e7": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7",
    "Doğal gelişim: kısa rok hazırlar ve Bg5 tehdidini şimdiden etkisizleştirir.",
    "Natural development preparing castling and neutralizing any Bg5 pin."
  ],
  "rnbqk2r/1p2bppp/p2p1n2/4p3/4P3/1NN5/PPP1BPPP/R1BQK2R w KQkq - e1g1": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O",
    "Beyaz şahını güvenceye alır; sırada Be3, Qd2/a4 ve f4 planı var.",
    "White secures the king before continuing with Be3, a4, and f4."
  ],
  "rnbqk2r/1p2bppp/p2p1n2/4p3/4P3/1NN5/PPP1BPPP/R1BQ1RK1 b kq - e8g8": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O",
    "Siyah da kısa rok atar. İki şah da güvende olduğundan mücadele artık tamamen d5 ve c4 kareleri üzerindedir.",
    "Black castles too. With both kings safe, the entire positional struggle revolves around d5 and c4."
  ],
  "rnbq1rk1/1p2bppp/p2p1n2/4p3/4P3/1NN5/PPP1BPPP/R1BQ1RK1 w - - c1e3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3",
    "Beyaz filini geliştirir; b3 atını koruyup a4–a5 veya f4 sürüşüne hazırlanır.",
    "White develops the bishop, backing up b3 and preparing a4 or f4."
  ],
  "rnbq1rk1/1p2bppp/p2p1n2/4p3/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 b - - c8e6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3 Be6",
    "Kritik kare kontrolü! Be6 hem d5’i sıkıca tutar hem de b3 atına basar. Ardından ...Nbd7, ...Rc8 ve fırsatında ...d5! ile mükemmel oyun.",
    "Key square control! ...Be6 fights for d5 and eyes b3. Next come ...Nbd7, ...Rc8, ...b5, and a well-timed ...d5!."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - f1c4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4",
    "Fischer–Sozin Saldırısı! Fil c4’ten f7 ve e6’ya keskin biçimde bakar; Bb3, f4–f5 ve Bxe6 fedaları planlanır.",
    "The Fischer–Sozin Attack! Targeting e6 and f7 immediately, aiming for Bb3, f4–f5, and sacrificial breakthroughs."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/2BNP3/2N5/PPP2PPP/R1BQK2R b KQkq - e7e6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6",
    "Tek doğru duvar! e6 piyonu c4 filinin f7’ye giden yolunu taş gibi kapatır ve 7...b5 sürüşüne zemin hazırlar.",
    "The exact shield! 6...e6 blunts the c4 bishop immediately and sets up a fast ...b5 expansion."
  ],
  "rnbqkb1r/1p3ppp/p2ppn2/8/2BNP3/2N5/PPP2PPP/R1BQK2R w KQkq - c4b3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3",
    "Beyaz filini ...b5 ve ...Nxe4/d5 çatalından kaçırır, çapraz baskısını korur.",
    "White tucks the bishop safely on b3 away from ...b5 and ...d5 forks while keeping the diagonal."
  ],
  "rnbqkb1r/1p3ppp/p2ppn2/8/3NP3/1BN5/PPP2PPP/R1BQK2R b KQkq - b7b5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5",
    "Aktif karşı saldırı! Siyah b4 ile e4’ü savunan c3 atını kovmak ve c8 filini uzun çapraza (b7) geliştirmek ister.",
    "Active counterplay! Black threatens ...b4 to kick the defender of e4 and prepares ...Bb7 on the long diagonal."
  ],
  "rnbqkb1r/5ppp/p2ppn2/1p6/3NP3/1BN5/PPP2PPP/R1BQK2R w KQkq - e1g1": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5 O-O",
    "Beyaz şahını saklayıp f4–f5 veya Qf3–Bg5 saldırısına hazırlanır.",
    "White castles and prepares f4–f5 or Qf3 pressure."
  ],
  "rnbqkb1r/5ppp/p2ppn2/1p6/3NP3/1BN5/PPP2PPP/R1BQ1RK1 b kq - f8e7": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5 O-O Be7",
    "Önce sakin gelişim ve rok! (Hemen 8...Bb7? oynanırsa Beyazın 9.Bxe6! veya 9.f4–f5 taktikleri şahı merkezde yakalayabilir.)",
    "Develop and prepare to castle first! (An immediate 8...Bb7? can run into sharp Bxe6! or f4–f5 tactics while the king is on e8.)"
  ],
  "rnbqkbnr/pp2pppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - f1b5": [
    "e4 c5 Nf3 d6 Bb5+",
    "Moskova Varyantı! Beyaz Najdorf teorisine girmek istemiyor; konumu sadeleştirip c4 ile alan üstünlüğü arıyor.",
    "The Moscow Variation! White avoids sharp Najdorf lines, aiming to simplify and clamp down with c4."
  ],
  "rnbqkbnr/pp2pppp/3p4/1Bp5/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - c8d7": [
    "e4 c5 Nf3 d6 Bb5+ Bd7",
    "En temiz ve en pratik çözüm! Kötü olabilecek açık renkli filini Beyazın aktif filiyle değişmeyi teklif ediyorsun.",
    "The cleanest practical answer! You offer to trade your potentially passive light-squared bishop for White’s active bishop."
  ],
  "rn1qkbnr/pp1bpppp/3p4/1Bp5/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - b5d7": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+",
    "Beyaz fili değişir; artık Siyahın beyaz karelerde zayıflığı kalmaz.",
    "White trades bishops, leaving Black without light-square weaknesses."
  ],
  "rn1qkbnr/pp1Bpppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - d8d7": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7",
    "Vezirle geri al! Böylece b8 atı doğal c6 karesine çıkabilir ve f6–g6–Bg7 fianchetto planı akıcı olur.",
    "Recapture with the queen! This keeps c6 free for the b8 knight and sets up a smooth ...g6–...Bg7 fianchetto."
  ],
  "rn2kbnr/pp1qpppp/3p4/2p5/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - c2c4": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4",
    "Beyaz Maroczy Bağı kurarak d5 karesini kilitlemeye çalışır.",
    "White establishes a Maroczy Bind to clamp down on d5."
  ],
  "rn2kbnr/pp1qpppp/3p4/2p5/2P1P3/5N2/PP1P1PPP/RNBQK2R b KQkq - b8c6": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6",
    "At d4 karesine hemen baskı kurar ve gelişimi hızlandırır.",
    "Develops smoothly while eyeing d4 immediately."
  ],
  "r3kbnr/pp1qpppp/2np4/2p5/2P1P3/5N2/PP1P1PPP/RNBQK2R w KQkq - b1c3": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6 Nc3",
    "Beyaz da gelişip d4 kırışını hazırlar. At c3 karesinden merkez piyonlarını denetler.",
    "White develops and prepares d4. The knight on c3 watches the central pawns."
  ],
  "r3kbnr/pp1qpppp/2np4/2p5/2P1P3/2N2N2/PP1P1PPP/R1BQK2R b KQkq - g8f6": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6 Nc3 Nf6",
    "Normal gelişim; hem d5’i hem e4’ü kontrol eder.",
    "Natural development fighting for central squares."
  ],
  "r3kb1r/pp1qpppp/2np1n2/2p5/2P1P3/2N2N2/PP1P1PPP/R1BQ1RK1 b kq - g7g6": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6 Nc3 Nf6 O-O g6",
    "Ejderha fianchettosu! Açık renkli filler değişildiği için g7 fili uzun çaprazda rakipsiz bir canavara dönüşür.",
    "The Dragon fianchetto! With light-squared bishops gone, the g7 bishop dominates the long dark diagonal."
  ],
  "r3kb1r/pp1qpp1p/2np1np1/2p5/2PPP3/2N2N2/PP3PPP/R1BQ1RK1 b kq - c5d4": [
    "e4 c5 Nf3 d6 Bb5+ Bd7 Bxd7+ Qxd7 c4 Nc6 Nc3 Nf6 O-O g6 d4 cxd4",
    "Değiş ve 9.Nxd4 Bg7 10.O-O ile rahat, dinamik bir orta oyun elde et! (Ardından ...O-O, ...Rc8 ve ...a6–b5.)",
    "Trade and follow with 9.Nxd4 Bg7! and ...O-O for a super-harmonious middlegame with ...Rc8 and ...b5."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R b KQkq - g8f6": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6",
    "Siyah e4’e saldırarak kısa rok hazırlanır.",
    "Black attacks e4 and prepares castling."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R b KQkq - d7d6": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6",
    "Siyah e5’i sağlamlaştırır ve c8 filini açar.",
    "Black reinforces e5 and frees the c8 bishop."
  ],
  "r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQK2R w KQkq - e1g1": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O",
    "Şah güvende! Artık Re1, Nbd2–f1–g3 ve h3 planı tıkır tıkır işleyecek.",
    "King tucked away! Now Re1, h3, and the Nbd2–f1–g3 tour run smoothly."
  ],
  "r1bqk2r/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 b kq - a7a6": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6",
    "Siyah ...Ba7 kaçışı açar ve ...b5 / ...Na5 ile c4 filini rahatsız etmek ister.",
    "Black creates an a7 shelter and hints at ...b5 or ...Na5 to harass the c4 bishop."
  ],
  "r1bqk2r/1pp2ppp/p1np1n2/2b1p3/P1B1P3/2PP1N2/1P3PPP/RNBQ1RK1 b kq - c5a7": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4 Ba7",
    "Siyah filini d4/b4 temposundan önceden kaçırır.",
    "Black tucks the bishop away from future d4/b4 tempos."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R w KQkq - d2d4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4",
    "Doğrudan merkez fırtınası! c5 filine saldırırken iki merkez piyonuyla tam hakimiyet hedeflersin.",
    "Direct central strike! Attacks the c5 bishop while fighting for a massive d4+e4 center."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2BPP3/2P2N2/PP3PPP/RNBQK2R b KQkq - e5d4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4",
    "Siyah almak zorundadır; yoksa d4–d5 veya dxe5 gelir.",
    "Forced—otherwise White takes over the whole center."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b5/2BpP3/2P2N2/PP3PPP/RNBQK2R w KQkq - c3d4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4",
    "Tempo ile geri al! Şimdi d4+e4 dev piyon ikilisi c5 filini kovalıyor.",
    "Recapture with tempo! The twin d4+e4 pawns chase the c5 bishop."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b5/2BPP3/5N2/PP3PPP/RNBQK2R b KQkq - c5b4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+",
    "Siyahın tek aktif yanıtı: şah çekerek Beyazın taşlarını koordine etmesini bozmaya çalışır.",
    "Black’s key counter: checks to disrupt White’s harmony and pressure e4."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/8/1bBPP3/5N2/PP3PPP/RNBQK2R w KQkq - c1d2": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2",
    "Pratik ve sağlam! (7.Nc3 Nxe4 8.O-O keskin gambitine girmek istemiyorsan 7.Bd2 piyon vermeden rahat üstünlük sağlar.)",
    "Clean and reliable! Avoids wild pawn sacrifices (7.Nc3 Nxe4) while keeping a healthy central edge."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/8/1bBPP3/5N2/PP1B1PPP/RN1QK2R b KQkq - b4d2": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+",
    "Siyah değişip 8...d5! ile merkezi parçalamaya hazırlanır.",
    "Black trades bishops to prepare an immediate ...d5! break."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/8/2BPP3/5N2/PP1b1PPP/RN1QK2R w KQkq - b1d2": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2",
    "At gelişerek geri alır ve e4’ü taş gibi korur! Şimdi 8...d5 9.exd5 Nxd5 10.Qb3! ile Siyahın d5 atına keskin baskı kurarsın.",
    "Develops the knight while defending e4! Against 8...d5 9.exd5 Nxd5, 10.Qb3! creates strong initiative."
  ],
  "r1bqkb1r/ppp2ppp/5n2/n2Pp1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - c4b5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+",
    "Tempo şahı! Siyahı c6 sürmeye zorlayıp taş koordinasyonunu bozarsın.",
    "In-between check! Forces ...c6 and keeps a clean extra pawn."
  ],
  "r1bqkb1r/ppp2ppp/5n2/nB1Pp1N1/8/8/PPPP1PPP/RNBQK2R b KQkq - c7c6": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6",
    "Siyah c6 ile piyonları temizlemek istiyor.",
    "Black challenges the bishop and the d5 pawn."
  ],
  "r1bqkb1r/pp3ppp/2p2n2/nB1Pp1N1/8/8/PPPP1PPP/RNBQK2R w KQkq - d5c6": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6",
    "Piyon önde kal! 7...bxc6 8.Be2! (veya 8.Bd3) sonrası sağlam gelişip fazla piyonla kazanmaya oyna.",
    "Keep the extra pawn! After 7...bxc6 8.Be2!, finish development smoothly and enjoy your extra pawn."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b1p3/1PB1P3/5N2/P1PP1PPP/RNBQK2R b KQkq - c5b4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4",
    "Siyah gambiti kabul eder; fili artık c3 temposuna hedef.",
    "Black accepts the pawn, walking straight into c3 with tempo."
  ],
  "r1bqk1nr/pppp1ppp/2n5/4p3/1bB1P3/2P2N2/P2P1PPP/RNBQK2R b KQkq - b4a5": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5",
    "Siyahın en sağlam çekilişi (c3’ü açmazda tutar).",
    "Black’s most popular retreat, keeping a pin on c3."
  ],
  "r1bqk1nr/pppp1ppp/2n5/b3p3/2BPP3/2P2N2/P4PPP/RNBQK2R b KQkq - e5d4": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4",
    "Siyah merkezi açmak zorunda kalır. d4 karesindeki piyon sonraki gelişime yer açar.",
    "Black captures, opening even more lines for White. The pawn on d4 frees a path for the next developing move."
  ],
  "r1bqk1nr/pppp1ppp/2n5/b7/2BpP3/2P2N2/P4PPP/RNBQK2R w KQkq - e1g1": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O",
    "Piyonu hemen geri alma, gelişimi tamamla! Şah güvende; sırada Qb3 (f7+b7 çifte tehdit!) ve Ba3 (Siyahın rokunu kilitle!) geliyor.",
    "Don’t waste time recapturing yet—castle! Next come Qb3 (hitting f7 & b7) and Ba3 (cutting off Black’s castling!)."
  ],
  "r1bqkbnr/1ppp1ppp/p1n5/4p3/B3P3/5N2/PPPP1PPP/RNBQK2R b KQkq - g8f6": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6",
    "Siyah gelişirken e4 piyonuna saldırır. At f6 karesinden merkez piyonlarını denetler.",
    "Black develops while attacking e4. The knight on f6 watches the central pawns."
  ],
  "r1bqk2r/1pppbppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQR1K1 b kq - b7b5": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5",
    "Siyah a4 filini kovup e5’e olan dolaylı baskıyı kırar.",
    "Black drives the bishop back to break the threat on e5."
  ],
  "r1bqk2r/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 b kq - d7d6": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6",
    "Siyah e5’i piyonla sağlamlaştırır ve c8 filinin önünü açar.",
    "Black bolsters e5 and frees the c8 bishop."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/1B2p3/4P3/3P1N2/PPP2PPP/RNBQK2R b KQkq - f8c5": [
    "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5",
    "Siyah filini aktif c5 karesine çıkarıp kısa rok hazırlanır.",
    "Black develops actively to c5 and prepares to castle."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/1Bb1p3/4P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - c2c3": [
    "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3",
    "d4 sürüşünü ve Bb5–a4–c2/b3 esnekliğini hazırlar.",
    "Prepares d4 and gives the b5 bishop a clean retreat corridor."
  ],
  "r1bq1rk1/pppp1ppp/2n2n2/1Bb1p3/4P3/2PP1N2/PP3PPP/RNBQK2R w KQ - e1g1": [
    "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3 O-O O-O",
    "Beyaz da rok atar; sırada Re1, Nbd2 ve d4 merkez genişlemesi var.",
    "White castles; next come Re1, Nbd2, and a timely d4 push."
  ],
  "r1bq1rk1/ppp2ppp/2np1n2/1Bb1p3/4P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - h2h3": [
    "e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5 c3 O-O O-O d6 h3",
    "...Bg4 açmazını keser! Ardından Re1, Nbd2–f1–g3 ve d4 ile hiçbir teori ezberi gerektirmeden rahat üstünlük oynarsın.",
    "Stops ...Bg4 cleanly! Follow up with Re1, Nbd2–f1–g3, and d4 for a pleasant, theory-light edge."
  ],
  "r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - f6e4": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4",
    "Açık İspanyol! Siyah e4 piyonunu alıp taşlarını hızla aktif hale getirmek istiyor.",
    "The Open Spanish! Black grabs e4 hoping for active piece counterplay."
  ],
  "r1bqkb1r/1ppp1ppp/p1n5/4p3/B3n3/5N2/PPPP1PPP/RNBQ1RK1 w kq - d2d4": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4",
    "Ana silah! e dikeyini açma tehdidiyle hemen merkeze vurur (6...exd4? oynarsa 7.Re1! atı açmazdan kazanır).",
    "The principled strike! Threatens Re1 down the e-file (6...exd4? loses to 7.Re1!)."
  ],
  "r1bqkb1r/1ppp1ppp/p1n5/4p3/B2Pn3/5N2/PPP2PPP/RNBQ1RK1 b kq - b7b5": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5",
    "Siyah a4 filini kovarak e4 atına nefes açar.",
    "Black kicks the bishop to buy time for ...d5."
  ],
  "r1bqkb1r/2pp1ppp/p1n5/1p2p3/B2Pn3/5N2/PPP2PPP/RNBQ1RK1 w kq - a4b3": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3",
    "Fil a2–g8 çaprazına yerleşir ve d5’e baskı kurar.",
    "The bishop eyes d5 and f7 from b3."
  ],
  "r1bqkb1r/2p2ppp/p1n5/1p1pp3/3Pn3/1B3N2/PPP2PPP/RNBQ1RK1 w kq - d4e5": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5 dxe5",
    "Piyonu geri aldın ve d5 piyonu artık izole hedef! Sırada 9.c3, 10.Nbd2 ve Bc2 ile e4 atını kovup d5’e yüklenmek var.",
    "Material is restored and Black’s d5 pawn is a lasting target! Follow up with c3, Nbd2, and Bc2."
  ],
  "r1bqk2r/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 b kq - e8g8": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O",
    "Siyah 7...d6 yerine hemen 7...O-O oynadı! Bu, 8.c3’e karşı 8...d5! Marshall Gambiti hazırlığının sinyalidir.",
    "Black castles before ...d6—the unmistakable signal for the sharp 8...d5! Marshall Attack!"
  ],
  "r1bq1rk1/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 w - - a2a4": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O a4",
    "ANTİ-MARSHALL (8.a4!) — Siyahın b5 piyonuna anında saldırır! 8...b4’ten sonra c4/d4 kareleri Beyaza açılır; 8...Bb7 sonrası ise 9.d3 ile sakin ve güçlü üstünlük kurarsın.",
    "THE ANTI-MARSHALL (8.a4!) — Attacks b5 immediately, sidestepping 20 moves of Marshall theory and opening the a-file!"
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - c4d5": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5",
    "DEĞİŞİM VARYANTI! Siyahı 4...exd5 almaya zorlayarak meşhur Karlsbad yapısını sabitlersin ve c8 fili içeride kalır.",
    "THE EXCHANGE VARIATION! Locks in the famous Carlsbad pawn structure while keeping Black’s c8 bishop passive."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3P4/3P4/2N5/PP2PPPP/R1BQKBNR b KQkq - e6d5": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5",
    "Siyah e dikeyini açar ama vezir kanadında b4–b5 azınlık hücumuna açık hale gelir.",
    "Black recaptures toward the center, fixing the asymmetric queenside."
  ],
  "rnbqkb1r/ppp2ppp/5n2/3p4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq - c1g5": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5",
    "e3’ten önce c1 fili dışarıda! f6 atını açmaza alıp d5 piyonuna dolaylı baskı kurar.",
    "Bishop outside the chain before e3! Pins f6 and pressures d5 indirectly."
  ],
  "rnbqkb1r/pp3ppp/2p2n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR w KQkq - e2e3": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3",
    "Merkezi kapatır ve f1 filinin d3 çaprazını açar.",
    "Solidifies d4 and opens the d3 diagonal for the f1 bishop."
  ],
  "rnbqkb1r/pp3ppp/2p2n2/3p2B1/3P4/2N1P3/PP3PPP/R2QKBNR b KQkq - f8e7": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7",
    "Siyah açmazı kırıp kısa rok hazırlanır. Fil e7 çaprazından merkez planına yardım eder.",
    "Black breaks the pin and prepares O-O. The bishop on e7 supports the centre plan along its diagonal."
  ],
  "rnbqk2r/pp2bppp/2p2n2/3p2B1/3P4/2N1P3/PP3PPP/R2QKBNR w KQkq - f1d3": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3",
    "Fil h7 karesine bakar ve Siyahın ...Bf5 ile kötü filini değişmesini kontrol eder.",
    "Eyes h7 and keeps watch over Black’s ...Bf5 attempt."
  ],
  "rnbqk2r/pp2bppp/2p2n2/3p2B1/3P4/2NBP3/PP3PPP/R2QK1NR b KQkq - b8d7": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 Nbd7",
    "Siyah taşlarını geliştirip kısa rok ve ...Nf8–e6/g6 planlar.",
    "Black prepares O-O and the ...Nf8–e6 maneuver."
  ],
  "r1bqk2r/pp1nbppp/2p2n2/3p2B1/3P4/2NBP3/PP3PPP/R2QK1NR w KQkq - d1c2": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6 e3 Be7 Bd3 Nbd7 Qc2",
    "Mükemmel koordinasyon! Hem h7’ye pil kurar hem ...Bf5’i engeller. Sıradaki plan: Nf3/Nge2, O-O, Rab1 ve b4–b5 AZINLIK HÜCUMU!",
    "Peak harmony! Forms a battery on h7 and stops ...Bf5. Next: Nf3/Nge2, O-O, Rab1, and the b4–b5 MINORITY ATTACK!"
  ],
  "rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - g1f3": [
    "d4 d5 c4 dxc4 Nf3",
    "En esnek hamle! Siyahın hemen 3...e5? karşı darbesini engeller ve kısa rok hazırlar.",
    "The most accurate move! Prevents Black’s active 3...e5 counter-strike."
  ],
  "rnbqkb1r/ppp1pppp/5n2/8/2pP4/5N2/PP2PPPP/RNBQKB1R w KQkq - e2e3": [
    "d4 d5 c4 dxc4 Nf3 Nf6 e3",
    "f1 fili c4 piyonuna saldırır! Siyah piyonu tutmaya çalışırsa a4! ile dağılır.",
    "Attacks c4 with the f1 bishop! Any attempt to hold c4 with ...b5 collapses to a4!."
  ],
  "rnbqkb1r/ppp1pppp/5n2/8/2pP4/4PN2/PP3PPP/RNBQKB1R b KQkq - e7e6": [
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6",
    "Siyah piyonu akıllıca geri verip ...c5 karşı oyununa hazırlanır.",
    "Black wisely returns the pawn and prepares ...c5."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/8/2pP4/4PN2/PP3PPP/RNBQKB1R w KQkq - f1c4": [
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4",
    "Piyon temizce geri alındı ve fil aktif! Beyaz şimdi O-O, Qe2, Rd1 ve e4 ile güzel bir merkez üstünlüğü kurar.",
    "Pawn regained with an active bishop! Next: O-O, Qe2, Rd1, and a pleasant central initiative."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/8/2BP4/4PN2/PP3PPP/RNBQK2R b KQkq - c7c5": [
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5",
    "Siyah d4 merkezine karşı vurur. c5 karesindeki piyon sonraki gelişime yer açar.",
    "Black challenges White’s d4 center. The pawn on c5 frees a path for the next developing move."
  ],
  "rnbqkb1r/pp3ppp/4pn2/2p5/2BP4/4PN2/PP3PPP/RNBQK2R w KQkq - e1g1": [
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O",
    "Şah güvende! Sırada Qe2, Rd1 ve Nc3 ile gelişim üstünlüğünü baskıya çevir.",
    "King castled! Follow up with Qe2, Rd1, and Nc3 to turn your lead in development into lasting pressure."
  ],
  "rnbqkb1r/pp2pppp/2p2n2/8/2pP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - a2a4": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4",
    "ZORUNLU VE GÜÇLÜ! Siyahın ...b5 hamlesini sonsuza kadar keser ve c4’ü geri almaya hazırlanır.",
    "ESSENTIAL! Stops ...b5 cold and prepares to recapture c4 with a strong center."
  ],
  "rn1qkb1r/pp2pppp/2p2n2/5b2/P1pP4/2N2N2/1P2PPPP/R1BQKB1R w KQkq - e2e3": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3",
    "f1 filini c4’e açar ve d4’ü taş gibi destekler.",
    "Prepares Bxc4 and reinforces d4 solidly."
  ],
  "rn1qkb1r/pp2pppp/2p2n2/5b2/P1pP4/2N1PN2/1P3PPP/R1BQKB1R b KQkq - e7e6": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6",
    "Siyah f8 filini açıp ...Bb4 ile c3’ü açmaza almaya hazırlanır.",
    "Black prepares ...Bb4 and castling."
  ],
  "rn1qkb1r/pp3ppp/2p1pn2/5b2/P1pP4/2N1PN2/1P3PPP/R1BQKB1R w KQkq - f1c4": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4",
    "Piyon geri alındı! O-O, Qe2 ve e4! sürüşüyle geniş ve aktif merkez Beyazın elinde.",
    "Pawn restored! Follow up with O-O, Qe2, and e4! to claim broad central space."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR b KQkq - c7c5": [
    "d4 d5 c4 e6 Nc3 c5",
    "Tarrasch Savunması! Siyah aktif taş oyunu karşılığında izole d5 piyonunu göze alır.",
    "The Tarrasch Defense! Black accepts an isolated d5 pawn in exchange for active pieces."
  ],
  "rnbqkbnr/pp3ppp/4p3/2pp4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - c4d5": [
    "d4 d5 c4 e6 Nc3 c5 cxd5",
    "Önce d5’te değiş ki Siyahın izole piyonu kesinleşsin.",
    "Clarify the center immediately to saddle Black with an isolated d-pawn."
  ],
  "rnbqkbnr/pp3ppp/4p3/2pP4/3P4/2N5/PP2PPPP/R1BQKBNR b KQkq - e6d5": [
    "d4 d5 c4 e6 Nc3 c5 cxd5 exd5",
    "Siyah e dikeyini ve c8 filini açar. d5 karesindeki piyon sonraki gelişime yer açar.",
    "Black opens the c8 bishop’s diagonal. The pawn on d5 frees a path for the next developing move."
  ],
  "rnbqkbnr/pp3ppp/8/2pp4/3P4/2N5/PP2PPPP/R1BQKBNR w KQkq - g1f3": [
    "d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3",
    "d4 karesini kontrol eder ve g3–Bg2 fianchettosunu hazırlar.",
    "Controls d4 and prepares the Rubinstein g3–Bg2 setup."
  ],
  "r1bqkbnr/pp3ppp/2n5/2pp4/3P4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - g2g3": [
    "d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3",
    "Rubinstein Sistemi! Bg2 uzun çaprazdan doğrudan Siyahın zayıf d5 piyonuna nişan alacak!",
    "The Rubinstein System! Bg2 will fire directly at Black’s isolated d5 pawn down the long diagonal!"
  ],
  "r1bqk2r/pp2bppp/2n2n2/2pp4/3P4/2N2NP1/PP2PPBP/R1BQK2R w KQkq - e1g1": [
    "d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2 Be7 O-O",
    "Harika yapı! Sırada dxc5, Bg5 ve Nd4 blokajı: taşları değişip zayıf d5 piyonunu oyunsonunda kazan.",
    "Dream setup! Next: dxc5, Bg5, and plant a piece on d4—trade pieces and win the isolated d5 pawn."
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR w KQkq - e2e3": [
    "d4 d5 Bf4 Nf6 e3",
    "d4 piyonunu destekler ve f1 filini d3 karesine açar.",
    "Supports d4 and opens the d3 diagonal for the f1 bishop."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq - b1d2": [
    "d4 d5 Bf4 Nf6 e3 e6 Nd2",
    "At c3 yerine d2’ye çıkar ki c2–c3 sürüp sağlam piramidi kurabilelim ve e5’i iki taşla destekleyelim.",
    "Develops to d2 so c3 stays free for the pyramid and both knights can fight for e5."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/3P1B2/4P3/PPPN1PPP/R2QKBNR b KQkq - f8d6": [
    "d4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6",
    "Siyah Londra filini değişmek istiyor. Fil d6 çaprazından merkez planına yardım eder.",
    "Black challenges the strong f4 bishop. The bishop on d6 supports the centre plan along its diagonal."
  ],
  "rnbqk2r/ppp2ppp/3bpn2/3p4/3P1B2/4P3/PPPN1PPP/R2QKBNR w KQkq - f4g3": [
    "d4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6 Bg3",
    "Fil değişimini sen yapma — bırak o alsın! ...Bxg3 hxg3 sonrası h dikeyi doğrudan senin kalene açılır!",
    "Never trade first—let Black take on g3! After ...Bxg3 hxg3, your h1 rook owns the open h-file!"
  ],
  "rnbq1rk1/ppp2ppp/3bpn2/3p4/3P4/4P1B1/PPPN1PPP/R2QKBNR w KQ - g1f3": [
    "d4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6 Bg3 O-O Ngf3",
    "At artık e5 karakoluna zıplamaya hazır. At f3 karesinden merkez piyonlarını denetler.",
    "The knight prepares to leap straight into the e5 outpost. The knight on f3 watches the central pawns."
  ],
  "rnbq1rk1/pp3ppp/3bpn2/2pp4/3P4/4PNB1/PPPN1PPP/R2QKB1R w KQ - c2c3": [
    "d4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6 Bg3 O-O Ngf3 c5 c3",
    "Piramit tamamlandı! d4 taşıyıcı duvar gibi sağlam.",
    "The pyramid is complete! d4 is rock solid."
  ],
  "r1bqkb1r/pp2pppp/2n2n2/2pp4/3P1B2/2P1P3/PP1N1PPP/R2QKBNR b KQkq - d8b6": [
    "d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6",
    "Klasik Anti-Londra darbesi! Siyah c1 fili çıktığı için korumasız kalan b2 piyonuna saldırıyor.",
    "The classic Anti-London jab! Attacks b2 now that White’s dark-squared bishop left c1."
  ],
  "r1b1kb1r/pp2pppp/1qn2n2/2pp4/3P1B2/2P1P3/PP1N1PPP/R2QKBNR w KQkq - d1b3": [
    "d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Qb3",
    "En temiz ve en etkili cevap! b2’yi korurken vezir değişimi teklif eder: Siyah alırsa axb3 sonrası a1 kalen açık dikeye kavuşur!",
    "The cleanest answer! Defends b2 and offers a queen trade—after ...Qxb3 axb3, your a1 rook rules the a-file!"
  ],
  "r1b1kb1r/pp2pppp/1qn2n2/2pp4/3P1B2/1QP1P3/PP1N1PPP/R3KBNR b KQkq - c5c4": [
    "d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Qb3 c4",
    "Siyah değişmeyip vezirini kurtarmak için c4 sürebilir.",
    "Black may push ...c4 to avoid opening the a-file."
  ],
  "r1b1kb1r/pp2pppp/1qn2n2/3p4/2pP1B2/1QP1P3/PP1N1PPP/R3KBNR w KQkq - b3c2": [
    "d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Qb3 c4 Qc2",
    "Mükemmel! Şimdi d4 üzerindeki baskı bitti — 8.Ngf3, 9.Be2 ve e3–e4! merkez kırışıyla Beyaz çok rahat üstünlük kurar!",
    "Terrific! With central tension released, follow up with Ngf3, Be2, and a strong e3–e4! central push!"
  ],
  "rnbqkb1r/pppppppp/5n2/8/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - g7g6": [
    "d4 Nf6 Bf4 g6",
    "Siyah Şah Hint fianchettosuna hazırlanıyor.",
    "Black prepares a King’s Indian fianchetto."
  ],
  "rnbqkb1r/pppppp1p/5np1/8/3P1B2/8/PPP1PPPP/RN1QKBNR w KQkq - b1c3": [
    "d4 Nf6 Bf4 g6 Nc3",
    "Siyah d5 oynamadığı için c3 piyonuna gerek yok — 3.Nc3! ile hemen 4.e4 merkez patlaması ve Qd2–Bh6 hazırlıyoruz!",
    "Since Black skipped ...d5, play 3.Nc3! immediately threatening 4.e4 and setting up Qd2–Bh6!"
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3p4/3P1B2/2N5/PPP1PPPP/R2QKBNR w KQkq - e2e3": [
    "d4 Nf6 Bf4 g6 Nc3 d5 e3",
    "Merkezi kapatır ve f1 filini e2/d3’e açar; ayrıca h2–h4 saldırı planı hazırdır.",
    "Secures d4 while keeping h2–h4 and Qd2–Bh6 ready."
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3p4/3P1B2/2N1P3/PPP2PPP/R2QKBNR b KQkq - f8g7": [
    "d4 Nf6 Bf4 g6 Nc3 d5 e3 Bg7",
    "Siyah ejderha filini yerleştirir. Fil g7 çaprazından merkez planına yardım eder.",
    "Black completes the fianchetto. The bishop on g7 supports the centre plan along its diagonal."
  ],
  "rnbqk2r/ppp1ppbp/5np1/3p4/3P1B2/2N1P3/PPP2PPP/R2QKBNR w KQkq - h2h4": [
    "d4 Nf6 Bf4 g6 Nc3 d5 e3 Bg7 h4",
    "Keskin 150 Saldırısı ruhu! Siyahın g6 piyonuna anında çengel atıp h5 ile h dikeyini açmak istiyoruz.",
    "Direct kingside hook! Threatens h5 to rip open the h-file before Black feels safe."
  ],
  "rnbq1rk1/ppp1ppbp/5np1/3p4/3P1B1P/2N1P3/PPP2PP1/R2QKBNR w KQ - d1d2": [
    "d4 Nf6 Bf4 g6 Nc3 d5 e3 Bg7 h4 O-O Qd2",
    "Uzun rok (O-O-O) yolunu açar ve Bh6 ile Siyahın tek şah savunucusu g7 filini takas etmeye hazırlanır.",
    "Clears O-O-O and sets up Bh6 to trade off Black’s prized g7 defender."
  ],
  "rnbq1rk1/pp2ppbp/5np1/2pp4/3P1B1P/2N1P3/PPPQ1PP1/R3KBNR w KQ - e1c1": [
    "d4 Nf6 Bf4 g6 Nc3 d5 e3 Bg7 h4 O-O Qd2 c5 O-O-O",
    "Uzun rok tamam! Şimdi Bh6, h5 ve f3–g4 ile şah kanadında doğrudan mat saldırısı başlat!",
    "Castled queenside! Launch Bh6, h5, and f3–g4 right at Black’s king!"
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/4P3/PPP2PPP/RN1QKBNR b KQkq - c8f5": [
    "d4 d5 Bf4 Nf6 e3 Bf5",
    "Siyah seni taklit ediyor — ama bir tempo geride ve b7 piyonu savunmasız kaldı!",
    "Black copies your setup—a tempo down, leaving the b7 pawn undefended!"
  ],
  "rn1qkb1r/ppp1pppp/5n2/3p1b2/3P1B2/4P3/PPP2PPP/RN1QKBNR w KQkq - c2c4": [
    "d4 d5 Bf4 Nf6 e3 Bf5 c4",
    "SİMETRİYİ KIR! Siyah filini f5’e çıkardığı için c4 + Qb3 ile hem d5’e hem savunmasız b7’ye çifte baskı kuruyoruz!",
    "BREAK SYMMETRY! Because Black’s bishop left c8, c4 + Qb3 immediately targets both d5 and b7!"
  ],
  "rn1qkb1r/ppp2ppp/4pn2/3p1b2/2PP1B2/4P3/PP3PPP/RN1QKBNR w KQkq - b1c3": [
    "d4 d5 Bf4 Nf6 e3 Bf5 c4 e6 Nc3",
    "c3 yerine Nc3 — artık aktif Vezir Gambiti ruhuyla d5’e yükleniyoruz.",
    "Active development adding pressure to d5."
  ],
  "rn1qkb1r/pp3ppp/2p1pn2/3p1b2/2PP1B2/2N1P3/PP3PPP/R2QKBNR w KQkq - d1b3": [
    "d4 d5 Bf4 Nf6 e3 Bf5 c4 e6 Nc3 c6 Qb3",
    "b7 piyonuna doğrudan saldırı! Siyah Qb6 oynarsa Qxb6 axb6 ile yapısını bozar ya da 6...Qc8 ile pasif savunmaya çekilir.",
    "Direct hit on b7! Black must either play passive ...Qc8 or accept a tough queenside squeeze."
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - b1c3": [
    "d4 d5 Nc3",
    "JOBAVA LONDRA! c3 piyonu yerine atı hemen geliştirir: hem e4 sürüşünü hem Nb5–c7 çatalını tehdit eder!",
    "THE JOBAVA LONDON! Develops actively right away, eyeing e4 and a sudden Nb5–c7 fork!"
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P4/2N5/PPP1PPPP/R1BQKBNR w KQkq - c1f4": [
    "d4 d5 Nc3 Nf6 Bf4",
    "Fil c7’ye nişan alır — artık 4.Nb5! tehdit haline geldi (c7’ye çifte saldırı!).",
    "Targets c7 immediately—making 4.Nb5! a concrete double attack on c7!"
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/2N5/PPP1PPPP/R2QKBNR b KQkq - a7a6": [
    "d4 d5 Nc3 Nf6 Bf4 a6",
    "Siyah 4.Nb5 tehdidini önlemek için zaman harcar.",
    "Black spends a tempo stopping Nb5."
  ],
  "rnbqkb1r/1pp1pppp/p4n2/3p4/3P1B2/2N5/PPP1PPPP/R2QKBNR w KQkq - e2e3": [
    "d4 d5 Nc3 Nf6 Bf4 a6 e3",
    "Sağlam merkez; sırada Bd3/Nf3 veya Qd2 + O-O-O + f3–g4 keskin saldırı var.",
    "Solid center while keeping Qd2 + O-O-O + g4 attacks wide open."
  ],
  "rnbqkb1r/1pp2ppp/p3pn2/3p4/3P1B2/2N1P3/PPP2PPP/R2QKBNR w KQkq - g2g4": [
    "d4 d5 Nc3 Nf6 Bf4 a6 e3 e6 g4",
    "Jobava’nın imzası! Hemen şah kanadında alan kazanıp 6.g5 ile f6 atını kovma tehdidi kurar.",
    "The Jobava trademark! Grabs kingside space and immediately threatens g5 against the f6 knight."
  ],
  "rnbqkb1r/1pp2ppp/p3pn2/3p4/3P1BP1/2N1P3/PPP2P1P/R2QKBNR b KQkq - c7c5": [
    "d4 d5 Nc3 Nf6 Bf4 a6 e3 e6 g4 c5",
    "Siyah merkezden karşı vuruş arar. c5 karesindeki piyon sonraki gelişime yer açar.",
    "Black counterattacks in the center. The pawn on c5 frees a path for the next developing move."
  ],
  "rnbqkb1r/1p3ppp/p3pn2/2pp4/3P1BP1/2N1P3/PPP2P1P/R2QKBNR w KQkq - g4g5": [
    "d4 d5 Nc3 Nf6 Bf4 a6 e3 e6 g4 c5 g5",
    "f6 atı geri kovuluyor! Ardından Nf3, Qf3, O-O-O ile rakiplerini şaşkına çeviren keskin bir hücum!",
    "Kicks the knight back! Follow with Nf3, Qf3, and O-O-O for a super-dynamic attack!"
  ],
  "rnbqkb1r/ppp2ppp/5n2/3pp3/2P5/2N3P1/PP1PPP1P/R1BQKBNR w KQkq - c4d5": [
    "c4 e5 Nc3 Nf6 g3 d5 cxd5",
    "Merkez piyonunu kanat piyonuyla değiş: c dikeyi artık senin!",
    "Trade flank pawn for center pawn—the c-file is now yours!"
  ],
  "rnbqkb1r/ppp2ppp/1n6/4p3/8/2N3P1/PP1PPPBP/R1BQK1NR w KQkq - g1f3": [
    "c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3",
    "Tempo ile e5’e saldırı ve kısa rok hazırlığı!",
    "Attacks e5 with tempo and prepares O-O!"
  ],
  "r1bqkb1r/ppp2ppp/1nn5/4p3/8/2N2NP1/PP1PPPBP/R1BQK2R w KQkq - e1g1": [
    "c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O",
    "Mükemmel Ters Ejderha! Sırada d3, Be3, Rc1 ve a3–b4 ile vezir kanadında kalıcı baskı!",
    "Dream Reversed Dragon! Next: d3, Be3, Rc1, and a3–b4 for relentless queenside pressure!"
  ],
  "r1bqk1nr/pppp1pbp/2n3p1/4p3/2P5/2N3P1/PP1PPPBP/R1BQK1NR w KQkq - e2e4": [
    "c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4",
    "BOTVİNNİK ÜÇGENİ! c4 ve e4 piyonları d5 karesini sonsuza kadar mengene içine alır. (At f3 yerine e2’ye çıkar ki f2–f4 yolu açık kalsın!)",
    "THE BOTVINNIK TRIANGLE! Pawns on c4 and e4 clamp down on d5 forever, while Nge2 keeps f2–f4 open!"
  ],
  "r1bqk1nr/ppp2pbp/2np2p1/4p3/2P1P3/2N3P1/PP1P1PBP/R1BQK1NR w KQkq - g1e2": [
    "c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4 d6 Nge2",
    "At f3 yerine e2’ye çıkar — hem f4 sürüşünün yolunu tıkamaz hem de d4 boşluğunu gözetler!",
    "Develops to e2 so the f-pawn stays free for f4 while guarding d4!"
  ],
  "r1bqk2r/ppp1npbp/2np2p1/4p3/2P1P3/2N3P1/PP1PNPBP/R1BQK2R w KQkq - d2d3": [
    "c4 e5 Nc3 Nc6 g3 g6 Bg2 Bg7 e4 d6 Nge2 Nge7 d3",
    "Botvinnik kalesi hazır! Sırada O-O, h3, Be3 ve f4 (şah kanadı) veya Rb1–b4 (vezir kanadı) çift yönlü saldırı!",
    "The Botvinnik fortress is complete! Next: O-O, Be3, and choose either f4 or Rb1–b4!"
  ],
  "r1bqkb1r/pp1ppppp/2n2n2/2p5/2P5/2N2N2/PP1PPPPP/R1BQKB1R w KQkq - d2d4": [
    "c4 c5 Nc3 Nc6 Nf3 Nf6 d4",
    "SİMETRİYİ BOZ! Bir tempo önde olduğun için merkezi ilk sen açıp alan ve aktif taş oyunu alıyorsun!",
    "BREAK SYMMETRY! Being a tempo ahead, you open the center first to claim space and piece activity!"
  ],
  "r1bqkb1r/pp1ppppp/2n2n2/8/2Pp4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - f3d4": [
    "c4 c5 Nc3 Nc6 Nf3 Nf6 d4 cxd4 Nxd4",
    "Merkezi at! Siyah 5...d5 sürerse cxd5 Nxd5 6.Nxc6 bxc6 sonrası yapısını bozarsın.",
    "Dominant central knight! Threatening to clamp down with e4 or g3–Bg2."
  ],
  "r1bqkb1r/pp1ppppp/2n2n2/8/2PN4/2N5/PP2PPPP/R1BQKB1R b KQkq - e7e6": [
    "c4 c5 Nc3 Nc6 Nf3 Nf6 d4 cxd4 Nxd4 e6",
    "Siyah ...Bb4 ile aktif karşı oyun arar. e6 karesindeki piyon sonraki gelişime yer açar.",
    "Black prepares ...Bb4 or ...d5. The pawn on e6 frees a path for the next developing move."
  ],
  "r1bqkb1r/pp1p1ppp/2n1pn2/8/2PN4/2N5/PP2PPPP/R1BQKB1R w KQkq - g2g3": [
    "c4 c5 Nc3 Nc6 Nf3 Nf6 d4 cxd4 Nxd4 e6 g3",
    "Ejderha fili uzun çaprazda! Ardından Bg2, O-O ve e4 ile Maroczy benzeri muazzam merkez hakimiyeti!",
    "Fianchetto on the long diagonal! Next: Bg2, O-O, and strong central grip!"
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/6P1/PP2PPBP/RNBQK1NR b KQkq - f8e7": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7",
    "Kapalı Katalan: Siyah güvenli gelişip rok atmaya hazırlanır.",
    "Closed Catalan: Black prepares safe castling."
  ],
  "rnbq1rk1/ppp1bppp/4pn2/3p4/2PP4/5NP1/PP2PPBP/RNBQK2R w KQ - e1g1": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O",
    "Beyaz da rok atar — c4 piyonu hâlâ yem gibi duruyor; alırsa Qc2 + a4/Na3 ile baskı büyür.",
    "White castles—c4 is bait! If Black grabs it, Qc2 + Ne5/Na3 yields massive pressure."
  ],
  "rnbq1rk1/ppp1bppp/4pn2/3p4/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b - - d5c4": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4",
    "Açık Katalan! Siyah piyonu alıp ...a6–b5 ile tutmaya çalışabilir ya da ...c5 ile eşitlik arayabilir.",
    "Open Catalan! Black takes c4, hoping to free the c8 bishop."
  ],
  "rnbq1rk1/ppp1bppp/4pn2/3p4/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b - - c7c6": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O c6",
    "Kapalı Katalan duvarı! Siyah c4’ü almayıp d5’i betonluyor.",
    "The Closed Catalan wall: Black refuses ...dxc4 and fortifies d5."
  ],
  "rnbq1rk1/pp2bppp/2p1pn2/3p4/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w - - d1c2": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O c6 Qc2",
    "Hem c4’ü korur hem de Nbd2 + e4! kırışına hazırlık yapar.",
    "Guards c4 and prepares Nbd2 followed by the central e4! break."
  ],
  "rnbq1rk1/pp2bppp/2p1pn2/3p4/2PP4/5NP1/PPQ1PPBP/RNB2RK1 b - - b7b6": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O c6 Qc2 b6",
    "Siyah sıkışık c8 filini b7’den çıkarmaya çalışıyor.",
    "Black tries to free the cramped c8 bishop via b7."
  ],
  "rnbq1rk1/p3bppp/1pp1pn2/3p4/2PP4/5NP1/PPQ1PPBP/RNB2RK1 w - - b1d2": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O c6 Qc2 b6 Nbd2",
    "Kusursuz hazırlık! Bir sonraki hamle e4! — merkez açıldığı anda g2 fili, c2 veziri ve kalelerin tüm tahtaya hakim olur!",
    "Ideal preparation! Next move is e4!—opening the center so your g2 bishop and rooks dominate the board!"
  ],
  "rn1qkbnr/pp2pppp/2p5/3pPb2/3P4/8/PPP2PPP/RNBQKBNR w KQkq - g1f3": [
    "e4 c6 d4 d5 e5 Bf5 Nf3",
    "Klasik Short Sistemi: Beyaz sakin gelişip Be2–O-O planlar.",
    "Short System: White develops calmly for Be2 and O-O."
  ],
  "rn1qkbnr/pp2pppp/2p5/3pPb2/3P4/5N2/PPP2PPP/RNBQKB1R b KQkq - e7e6": [
    "e4 c6 d4 d5 e5 Bf5 Nf3 e6",
    "Artık fil dışarıda olduğu için e6 güvenle oynanır; f8 fili açılır ve d5–f5 desteklenir.",
    "Now that the bishop is out, ...e6 locks down the center and frees the f8 bishop."
  ],
  "rn2kbnr/pp3ppp/1q2p3/2ppPb2/3P4/2N1BN2/PPP1BPPP/R2QK2R b KQkq - b8c6": [
    "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Qb6 Nc3 Nc6",
    "Açgözlü ...Qxb2? yerine geliş! (b2’yi alırsan Na4! vezirini sıkıştırır.) Şimdi d4 çökmek üzere ve ...Nge7–f5 geliyor!",
    "Develop instead of greedy ...Qxb2? (which runs into Na4!). Black has tremendous pressure on d4!"
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - d5e4": [
    "e4 c6 d4 d5 Nc3 dxe4",
    "Merkezi sadeleştir ve f5 karesini filine aç!",
    "Clarifies the center and clears f5 for your bishop!"
  ],
  "rn1qkbnr/pp2pppp/2p5/5b2/3P4/6N1/PPP2PPP/R1BQKBNR b KQkq - f5g6": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6",
    "Fil güvenli g6 çaprazına çekilir — hâlâ b1–h7 hattını kontrol eder.",
    "Safe retreat keeping eyes on the b1–h7 diagonal."
  ],
  "rn1qkbnr/pp2pppp/2p3b1/8/3P4/6N1/PPP2PPP/R1BQKBNR w KQkq - h2h4": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4",
    "DİKKAT! Beyaz 7.h5! ile g6 filini yakalamayı tehdit ediyor!",
    "ALERT! White threatens 7.h5! to trap your g6 bishop!"
  ],
  "rn1qkbnr/pp2ppp1/2p3bp/8/3P3P/5NN1/PPP2PP1/R1BQKB1R b KQkq - b8d7": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7",
    "e5 karesini tutar, f6 atına destek verir ve 8.h5 Bh7 sonrası ...Ngf6, ...e6, ...Be7 ve ...O-O ile kaya gibi sağlam konum sağlar!",
    "Controls e5 and prepares ...Ngf6, ...e6, ...Be7, and ...O-O with an unbreakable setup!"
  ],
  "r2qkbnr/pp1nppp1/2p3bp/7P/3P4/5NN1/PPP2PP1/R1BQKB1R b KQkq - g6h7": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7",
    "Klasik Caro-Kann kalesi tamam! Sıradaki gelişim sırası: ...Ngf6, ...e6, ...Be7, ...O-O ve zamanında ...c5!",
    "The Classical Caro-Kann fortress! Next: ...Ngf6, ...e6, ...Be7, ...O-O, and a timely ...c5!."
  ],
  "rnbqkbnr/pp2pppp/8/3p4/3P4/8/PPP2PPP/RNBQKBNR w KQkq - c2c4": [
    "e4 c6 d4 d5 exd5 cxd5 c4",
    "Panov Saldırısı! Beyaz izole d4 piyonu pahasına hızlı taş hücumu istiyor.",
    "The Panov Attack! White accepts an isolated d4 pawn for fast piece play."
  ],
  "rnbqkbnr/pp2pppp/8/3p4/2PP4/8/PP3PPP/RNBQKBNR b KQkq - g8f6": [
    "e4 c6 d4 d5 exd5 cxd5 c4 Nf6",
    "d5’i destekler ve aktif gelişir. At f6 karesinden merkez piyonlarını denetler.",
    "Backs up d5 and develops cleanly. The knight on f6 watches the central pawns."
  ],
  "rnbqkb1r/pp2pppp/5n2/3p4/2PP4/2N5/PP3PPP/R1BQKBNR b KQkq - b8c6": [
    "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 Nc6",
    "Aktif karşı baskı! Hem d4 piyonuna saldırır hem e6’dan önce c8 filini özgür bırakır.",
    "Active counterpressure! Targets d4 while keeping the c8 bishop ready for g4."
  ],
  "r1bqkb1r/pp2pppp/2n2n2/3p4/2PP4/2N2N2/PP3PPP/R1BQKB1R b KQkq - c8g4": [
    "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 Nc6 Nf3 Bg4",
    "d4 savunucusunu (f3 atını) açmaza al! Artık 7.cxd5 Nxd5 sonrası d5 karesinde taş gibi bir blokajın var.",
    "Pins the f3 defender of d4! After cxd5 Nxd5, you dominate the d5 blockade square."
  ],
  "r2qkb1r/pp2pppp/2n2n2/3P4/3P2b1/2N2N2/PP3PPP/R1BQKB1R b KQkq - f6d5": [
    "e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 Nc6 Nf3 Bg4 cxd5 Nxd5",
    "MÜKEMMEL BLOKAJ! Beyazın izole d4 piyonu önünde kalıcı bir atın var; sırada ...e6, ...Be7, ...O-O!",
    "TEXTBOOK BLOCKADE! Your knight sits securely in front of White’s isolated d4 pawn; next: ...e6, ...Be7, ...O-O!"
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - f2f3": [
    "e4 c6 d4 d5 f3",
    "Fantezi Varyantı! Beyaz büyük merkez ister ama e1–h4 çaprazını tehlikeli biçimde zayıflatır!",
    "The Fantasy Variation! Aims for a huge center, but seriously weakens the e1–h4 diagonal!"
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/5P2/PPP3PP/RNBQKBNR b KQkq - d5e4": [
    "e4 c6 d4 d5 f3 dxe4",
    "Önce e4’ü al ki f3 piyonu merkeze çekilsin.",
    "Capture first to pull the f-pawn away from the king."
  ],
  "rnbqkbnr/pp2pppp/2p5/8/3Pp3/5P2/PPP3PP/RNBQKBNR w KQkq - f3e4": [
    "e4 c6 d4 d5 f3 dxe4 fxe4",
    "Beyaz merkez piyonlarını kurdu ama şah çaprazı tamamen çıplak!",
    "White has two center pawns, yet the e1–h4 diagonal is wide open!"
  ],
  "rnbqkbnr/pp2pppp/2p5/8/3PP3/8/PPP3PP/RNBQKBNR b KQkq - e7e5": [
    "e4 c6 d4 d5 f3 dxe4 fxe4 e5",
    "BOMBA DARBE (4...e5!) — Hem d4’e vuruyor hem de 5...Qh4+! çatal tehdidi kuruyor!",
    "THE KILLER STRIKE (4...e5!) — Challenges d4 while threatening a devastating ...Qh4+! check!"
  ],
  "rnbqkbnr/pp3ppp/2p5/4p3/3PP3/8/PPP3PP/RNBQKBNR w KQkq - g1f3": [
    "e4 c6 d4 d5 f3 dxe4 fxe4 e5 Nf3",
    "Beyaz ...Qh4+ tehdidini durdurmak için hemen atını çıkarır.",
    "White develops quickly to stop ...Qh4+."
  ],
  "rnbqkbnr/pp3ppp/2p5/4p3/3PP3/5N2/PPP3PP/RNBQKB1R b KQkq - c8g4": [
    "e4 c6 d4 d5 f3 dxe4 fxe4 e5 Nf3 Bg4",
    "f3 atını açmaza alıp d4’ü düşürmeyi tehdit ediyorsun!",
    "Pins the knight on f3, increasing pressure on d4!"
  ],
  "rn1qkbnr/pp3ppp/2p5/4p3/2BPP1b1/5N2/PPP3PP/RNBQK2R b KQkq - b8d7": [
    "e4 c6 d4 d5 f3 dxe4 fxe4 e5 Nf3 Bg4 Bc4 Nd7",
    "Sağlam gelişim! e5 ve f6 destekli, Beyazın e4/d4 merkezi baskı altında — Siyah çok rahat eşitlik hatta üstünlük elde eder!",
    "Solid development! Defends e5/f6 cleanly while White’s overextended center remains under heavy fire!"
  ],
  "r1b1kbnr/pp3ppp/1qn1p3/3pP3/2pP4/P1P2N2/1P1N1PPP/R1BQKB1R b KQkq - c6a5": [
    "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4 Nbd2 Na5",
    "b3 karesini kilitle, ...Bd7 ile iyi fili değişmeye hazırlan ve ...Ne7–f5 ile tahtanın hakimi ol!",
    "Clamps down on b3, frees ...Bd7, and prepares ...Ne7–f5 for awesome positional play!"
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - g8f6": [
    "e4 e6 d4 d5 Nc3 Nf6",
    "Klasik Fransız! Tempo ile e4’e saldırır.",
    "Classical French! Attacks e4 with tempo."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - c1g5": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5",
    "Beyaz f6 atını açmaza alıp e5 tehdit eder.",
    "Pins the f6 knight and threatens e5."
  ],
  "rnbqkb1r/ppp2ppp/4pn2/3p2B1/3PP3/2N5/PPP2PPP/R2QKBNR b KQkq - f8e7": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7",
    "Sakin ve kaya gibi: açmazı kırıp kısa rok hazırlanır.",
    "Calmly breaks the pin and prepares O-O."
  ],
  "rnbqk2r/ppp1bppp/4pn2/3p2B1/3PP3/2N5/PPP2PPP/R2QKBNR w KQkq - e4e5": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5",
    "Beyaz merkezi kilitleyip şah kanadında alan alır.",
    "White gains space and drives the knight back."
  ],
  "rnbqk2r/ppp1bppp/4pn2/3pP1B1/3P4/2N5/PPP2PPP/R2QKBNR b KQkq - f6d7": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7",
    "At geri çekilir ama hem e5’e hem ...c5 sürüşüne destek verir!",
    "Retreats to support both ...c5 and ...f6!"
  ],
  "rnbqk2r/pppnbppp/4p3/3pP1B1/3P4/2N5/PPP2PPP/R2QKBNR w KQkq - g5e7": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7",
    "Beyaz koyu renkli filleri değişir. Fil e7 çaprazından merkez planına yardım eder.",
    "White trades dark-squared bishops. The bishop on e7 supports the centre plan along its diagonal."
  ],
  "rnbqk2r/pppnBppp/4p3/3pP3/3P4/2N5/PPP2PPP/R2QKBNR b KQkq - d8e7": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7",
    "Vezir güvenli ve aktif; artık Beyazın f4–Nf3 planına karşı tam zamanlı ...c5! geliyor.",
    "Queen recaptures harmoniously, ready to strike with ...c5! and ...a6–...O-O."
  ],
  "rnb1k2r/pppnqppp/4p3/3pP3/3P4/2N5/PPP2PPP/R2QKBNR w KQkq - f2f4": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4",
    "Beyaz e5’i sağlamlaştırır ve şah kanadı saldırısı kurar.",
    "White shores up e5 for a kingside offensive."
  ],
  "rnb1k2r/pppnqppp/4p3/3pP3/3P1P2/2N5/PPP3PP/R2QKBNR b KQkq - e8g8": [
    "e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7 f4 O-O",
    "Önce kısa rok, sonraki hamle 8...c5! ve 9...Nc6 (ardından ...f6!) — Beyazın merkezi iki taraftan da yıkılır!",
    "Castle first, then smash White’s center on both flanks with ...c5!, ...Nc6, and ...f6!."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/2N5/PPP2PPP/R1BQKBNR b KQkq - f8b4": [
    "e4 e6 d4 d5 Nc3 Bb4",
    "WİNAWER VARYANTI! e4 savunucusu c3 atını açmaza alır — hemen 4...dxe4 tehdit eder!",
    "THE WINAWER! Pins the c3 defender of e4, immediately threatening 4...dxe4!"
  ],
  "rnbqk1nr/ppp2ppp/4p3/3p4/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - e4e5": [
    "e4 e6 d4 d5 Nc3 Bb4 e5",
    "Beyaz e4’ü kurtarıp alan kazanır. e5 karesindeki piyon sonraki gelişime yer açar.",
    "White saves the pawn and claims space. The pawn on e5 frees a path for the next developing move."
  ],
  "rnbqk1nr/ppp2ppp/4p3/3pP3/1b1P4/2N5/PPP2PPP/R1BQKBNR b KQkq - c7c5": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5",
    "Anında d4’e vur! Beyaz 5.a3 oynarsa 5...Bxc3+ 6.bxc3 ile piyon yapısını kalıcı olarak bozacaksın!",
    "Strike d4 right away! If 5.a3, 5...Bxc3+ 6.bxc3 permanently shatters White’s queenside pawns!"
  ],
  "rnbqk1nr/pp3ppp/4p3/2ppP3/1b1P4/P1N5/1PP2PPP/R1BQKBNR b KQkq - b4c3": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+",
    "Beyazın c dikeyinde duble piyon yarat. Fil c3 çaprazından merkez planına yardım eder.",
    "Doubles White’s c-pawns permanently. The bishop on c3 supports the centre plan along its diagonal."
  ],
  "rnbqk1nr/pp3ppp/4p3/2ppP3/3P4/P1b5/1PP2PPP/R1BQKBNR w KQkq - b2c3": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3",
    "Beyaz fil çiftini aldı ama c3–c4 kareleri zayıf kaldı.",
    "White gets the bishop pair at the cost of a damaged queenside."
  ],
  "rnbqk1nr/pp3ppp/4p3/2ppP3/3P4/P1P5/2P2PPP/R1BQKBNR b KQkq - g8e7": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7",
    "At f5’e (veya c6’ya) yönelir ve 7.Qg4’e karşı g7’yi korumaya/karşı saldırıya hazır bekler!",
    "Heads for f5 or c6 while staying flexible against 7.Qg4!"
  ],
  "rnbqk2r/pp2nppp/4p3/2ppP3/3P4/P1P2N2/2P2PPP/R1BQKB1R b KQkq - d8c7": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Nf3 Qc7",
    "c dikeyini ele geçir, 8...Bd7–a4! ile c2/c4 zayıflıklarına yüklen ve Beyazın duble piyonlarını hedef al!",
    "Controls the c-file and prepares ...Bd7–a4! plus ...Nbc6 to hammer White’s doubled c-pawns!"
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - b1d2": [
    "e4 e6 d4 d5 Nd2",
    "Tarrasch Varyantı: Beyaz ...Bb4 açmazından kaçınır ama d5’e baskısı yok ve c1 fili geçici kapalı.",
    "The Tarrasch: avoids ...Bb4, but blocks the c1 bishop and leaves d5 unpressured."
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPPN1PPP/R1BQKBNR b KQkq - c7c5": [
    "e4 e6 d4 d5 Nd2 c5",
    "EN AKTİF CEVAP (3...c5!) — Beyazın atı d2’deyken merkezi hemen açıp c8 filini özgürleştiriyorsun!",
    "THE MOST ACTIVE REPLY (3...c5!) — Immediately opens the center and frees your c8 bishop!"
  ],
  "rnbqkbnr/pp3ppp/4p3/2pP4/3P4/8/PPPN1PPP/R1BQKBNR b KQkq - d8d5": [
    "e4 e6 d4 d5 Nd2 c5 exd5 Qxd5",
    "Modern GM tercihi! (4...exd5 izole piyonuna girmeden!) Vezirle alıp c5/d4’e baskı kurar; Beyazın c3 atı olmadığı için vezir tempo kaybetmez!",
    "Modern grandmaster favorite! Because White’s knight is on d2 (not c3!), Black’s queen sits comfortably without losing time!"
  ],
  "rnb1kbnr/pp3ppp/4p3/3q4/2Bp4/5N2/PPPN1PPP/R1BQK2R b KQkq - d5d6": [
    "e4 e6 d4 d5 Nd2 c5 exd5 Qxd5 Ngf3 cxd4 Bc4 Qd6",
    "Mükemmel! Sırada ...Nf6, ...Nc6, ...Be7, ...O-O — tüm taşların özgür, c8 filin açık ve sıfır piyon zayıflığı!",
    "Smooth! Next: ...Nf6, ...Nc6, ...Be7, ...O-O—all pieces active and zero pawn weaknesses!"
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - e4d5": [
    "e4 e6 d4 d5 exd5",
    "Değişim Varyantı: Beyaz simetrik ve sakin bir oyun istiyor — ama bizim c8 filimiz artık ÖZGÜR!",
    "Exchange Variation: White wants quiet symmetry, accidentally freeing your c8 bishop!"
  ],
  "rnbqkbnr/ppp2ppp/4p3/3P4/3P4/8/PPP2PPP/RNBQKBNR b KQkq - e6d5": [
    "e4 e6 d4 d5 exd5 exd5",
    "e dikeyi açıldı ve her iki filin de artık pırıl pırıl çaprazlara sahip!",
    "Both of your bishops now enjoy completely open diagonals!"
  ],
  "rnbqkbnr/ppp2ppp/8/3p4/3P4/5N2/PPP2PPP/RNBQKB1R b KQkq - b8c6": [
    "e4 e6 d4 d5 exd5 exd5 Nf3 Nc6",
    "Hızlı ve aktif gelişim — simetriyi bozmaya hazırlanıyoruz!",
    "Active development preparing to break symmetry!"
  ],
  "r1bqkbnr/ppp2ppp/2n5/3p4/3P4/3B1N2/PPP2PPP/RNBQK2R b KQkq - f8d6": [
    "e4 e6 d4 d5 exd5 exd5 Nf3 Nc6 Bd3 Bd6",
    "Fil h2’ye bakar; şah kanadı saldırısı için hazır!",
    "Eyes h2 for future kingside play!"
  ],
  "r1bqk1nr/ppp2ppp/2nb4/3p4/3P4/3B1N2/PPP2PPP/RNBQ1RK1 b kq - c8g4": [
    "e4 e6 d4 d5 exd5 exd5 Nf3 Nc6 Bd3 Bd6 O-O Bg4",
    "f3 atını açmaza al! Artık 7.c3 Qd7 ve ...O-O-O! ile ters kanat rok savaşı başlıyor!",
    "Pins the f3 knight! Now ...Qd7 and ...O-O-O! create a sharp opposite-side castling battle!"
  ],
  "r2qk1nr/ppp2ppp/2nb4/3p4/3P2b1/2PB1N2/PP3PPP/RNBQ1RK1 b kq - g8e7": [
    "e4 e6 d4 d5 exd5 exd5 Nf3 Nc6 Bd3 Bd6 O-O Bg4 c3 Nge7",
    "f6 yerine e7! Böylece f3 açmazı bozulmaz; sonraki hamleler ...Qd7, ...O-O-O ve ...f6–g5 ile kazanmaya oyna!",
    "Develops to e7 so ...Qd7, ...O-O-O, and ...f6–g5 launch a real fight for the win!"
  ],
  "rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP3PPP/R1BQKB1R b KQkq - e8g8": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O",
    "Şah güvende — artık merkezde vurmaya hazırız!",
    "King castled—time to strike the center!"
  ],
  "rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 b - - b8c6": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6",
    "d4’e baskıyı artırır ve Beyazı 8.d5 sürmeye kışkırtır!",
    "Increases pressure on d4, provoking 8.d5!"
  ],
  "r1bq1rk1/ppp2pbp/2np1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQ1RK1 w - - d4d5": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5",
    "Merkez kilitlendi! Artık Beyaz vezir kanadından (c5), Siyah şah kanadından (...f5!) yarışacak!",
    "Center locked! The famous opposite-flank race officially begins!"
  ],
  "r1bq1rk1/ppp1npbp/3p1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 w - - f3e1": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1",
    "Beyaz Nd3 + c5 hazırlığına başlar. At e1 karesinden merkez piyonlarını denetler.",
    "White prepares Nd3 and c5 on the queenside. The knight on e1 watches the central pawns."
  ],
  "r1bq1rk1/ppp1npbp/3p1np1/3Pp3/2P1P3/2N5/PP2BPPP/R1BQNRK1 b - - f6d7": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7 Ne1 Nd7",
    "FIRTINA BAŞLIYOR! f piyonunun önü açıldı: sırada ...f5!, ...Nf6, ...f4!, ...g5!, ...Ng6, ...Rf7–g7 ve ...g4 MAT SALDIRISI!",
    "UNLEASH THE STORM! Clears the f-pawn: next come ...f5!, ...Nf6, ...f4!, ...g5!, and a raging kingside attack!"
  ],
  "rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR w KQkq - f2f3": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3",
    "Sämisch Varyantı: e4 betonlandı, Beyaz Be3–Qd2–O-O-O ve g4–h4 planlıyor.",
    "The Sämisch: fortifies e4 and prepares Be3, Qd2, O-O-O, and g4–h4."
  ],
  "rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2P2/PP4PP/R1BQKBNR w KQ - c1e3": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3",
    "Beyaz uzun rok şemasını kuruyor. Fil e3 çaprazından merkez planına yardım eder.",
    "White builds the queenside castling shell. The bishop on e3 supports the centre plan along its diagonal."
  ],
  "rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N1BP2/PP4PP/R2QKBNR b KQ - c7c5": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 c5",
    "SÄMİSCH GAMBİTİ! Beyaz 7.dxc5 dxc5 8.Bxc5? alırsa bile 8...Nc6 + ...Nd7 ile tüm taşların canlanır; 7.d5 sürerse Benoni’de g7 filin şahlanır!",
    "THE SÄMISCH COUNTERSTRIKE! Forces White’s hand: 7.d5 gives your g7 bishop a dream Benoni diagonal!"
  ],
  "rnbq1rk1/pp2ppbp/3p1np1/2p5/2PPP3/2N1BP2/PP2N1PP/R2QKB1R b KQ - b8c6": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 c5 Nge2 Nc6",
    "d4’e baskı tam gaz! 8.d5 Ne5! sonrası atın muhteşem e5 karesine yerleşir ve c4 piyonu düşmeye hazır hedef olur!",
    "Piles onto d4! After 8.d5 Ne5!, your knight lands on a monster e5 square while eyeing c4!"
  ],
  "rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR w KQkq - f2f4": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4",
    "DÖRT PİYON SALDIRISI! Çok korkutucu görünür ama Beyaz şah hâlâ e1’de ve taşları çıkmamış!",
    "FOUR PAWNS ATTACK! Looks terrifying, yet White’s king is uncastled and development lags!"
  ],
  "rnbqk2r/ppp1ppbp/3p1np1/8/2PPPP2/2N5/PP4PP/R1BQKBNR b KQkq - e8g8": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O",
    "Sen rok attın, Beyazın 4 piyonu arkadan desteksiz kaldı!",
    "Your king is safe while White’s four pawns are overextended!"
  ],
  "rnbq1rk1/ppp1ppbp/3p1np1/8/2PPPP2/2N2N2/PP4PP/R1BQKB1R b KQ - c7c5": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5",
    "HEMEN VUR! Beyaz rok atmadan merkezi aç ki şahı e1’de yakalansın!",
    "STRIKE IMMEDIATELY! Rip open the center before White can castle!"
  ],
  "rnbq1rk1/pp2ppbp/3p1np1/2p5/2PPPP2/2N2N2/PP4PP/R1BQKB1R w KQ - d4d5": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5 d5",
    "Beyaz merkezi kapalı tutmaya çalışır. d5 karesindeki piyon sonraki gelişime yer açar.",
    "White tries to keep the center closed. The pawn on d5 frees a path for the next developing move."
  ],
  "rnbq1rk1/pp2ppbp/3p1np1/2pP4/2P1PP2/2N2N2/PP4PP/R1BQKB1R b KQ - e7e6": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3 c5 d5 e6",
    "İKİNCİ DARBE (7...e6!) — e dikeyini Beyaz şahın yüzüne açıyoruz! 8.Be2 exd5 9.cxd5 Re8! ile e4 piyonu ve Beyaz şah ağır ateş altında!",
    "SECOND BLOW (7...e6!) — Opens the e-file right at White’s king! After 8.Be2 exd5 9.cxd5 Re8!, e4 collapses!"
  ],
  "rnbqk2r/ppppppbp/5np1/8/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - g2g3": [
    "d4 Nf6 c4 g6 Nf3 Bg7 g3",
    "Fianchetto Sistemi: Beyaz e4 sürmeden g2 filiyle Siyahın şah kanadı saldırısını önceden zırhlıyor.",
    "The Fianchetto System: armors White’s kingside against Black’s usual attack."
  ],
  "rnbq1rk1/ppp1ppbp/3p1np1/8/2PP4/5NP1/PP2PPBP/RNBQ1RK1 b - - b8d7": [
    "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7",
    "Panno / Klasik Fianchetto düzeni! ...e5’i destekler ve c6 piyonunu esnek bırakır.",
    "Supports ...e5 cleanly while keeping ...c6 and ...a5 flexible."
  ],
  "r1bq1rk1/pppnppbp/3p1np1/8/2PP4/2N2NP1/PP2PPBP/R1BQ1RK1 b - - e7e5": [
    "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5",
    "Merkezde tam denge! Ardından ...c6, ...Re8 ve ...exd4 / ...a5 ile aktif, sorunsuz bir orta oyun.",
    "Claims central equality! Follow with ...c6, ...Re8, and ...a5 for an active, harmonious middlegame."
  ],
  "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - e7e6": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6",
    "YARI-SLAV ÜÇGENİ! c6–d5–e6 üçgeni beton gibi sağlamdır; şimdi Beyazın 5.e3 mü yoksa keskin 5.Bg5 mi oynayacağını görürsün.",
    "THE SEMI-SLAV TRIANGLE! Rock solid and ready to explode on the queenside once White plays e3."
  ],
  "rnbqkb1r/pp3ppp/2p1pn2/3p4/2PP4/2N1PN2/PP3PPP/R1BQKB1R b KQkq - b8d7": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7",
    "e5 ve c5 kırışlarını destekleyen klasik at karesi.",
    "Classic knight square preparing ...dxc4 and ...b5."
  ],
  "r1bqkb1r/pp1n1ppp/2p1pn2/3p4/2PP4/2N1PN2/PP3PPP/R1BQKB1R w KQkq - f1d3": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3",
    "Beyaz f1 filini geliştirdi — tam da beklediğimiz an! (Artık ...dxc4 alınca Beyaz filiyle 2 kez oynamış olacak!)",
    "The exact moment we waited for! Now ...dxc4 forces White’s bishop to move twice!"
  ],
  "r1bqkb1r/pp1n1ppp/2p1pn2/3p4/2PP4/2NBPN2/PP3PPP/R1BQK2R b KQkq - d5c4": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4",
    "MERAN VARYANTI! Beyazın fili d3’e çıktıktan SONRA c4’ü alarak bedava 1 tempo kazanıyorsun!",
    "THE MERAN VARIATION! Capturing AFTER Bd3 costs White a full tempo!"
  ],
  "r1bqkb1r/pp1n1ppp/2p1pn2/8/2BP4/2N1PN2/PP3PPP/R1BQK2R b KQkq - b7b5": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5",
    "İKİNCİ TEMPO! Fili tekrar kovalarken c8 filine b7 uzun çaprazını açıyorsun!",
    "SECOND TEMPO! Chases the bishop again while clearing b7 for your c8 bishop!"
  ],
  "r1bqkb1r/p2n1ppp/2p1pn2/1p6/3P4/2NBPN2/PP3PPP/R1BQK2R b KQkq - c8b7": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7 Bd3 dxc4 Bxc4 b5 Bd3 Bb7",
    "MERAN TABİYASI! c8 fili canavar gibi uyandı! Sırada ...a6, ...c5! ve ...Be7–O-O ile fırtına gibi karşı oyun!",
    "THE MERAN TABIYA! Your c8 bishop awakens on the long diagonal—next come ...a6 and ...c5!."
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - c4d5": [
    "d4 d5 c4 c6 cxd5",
    "Değişim Slav: Beyaz risk almadan eşit konum arıyor.",
    "Exchange Slav: White plays safely."
  ],
  "rnbqkbnr/pp2pppp/2p5/3P4/3P4/8/PP2PPPP/RNBQKBNR b KQkq - c6d5": [
    "d4 d5 c4 c6 cxd5 cxd5",
    "c6 karesi atın için açıldı ve c8 filin tamamen özgür!",
    "Frees c6 for the knight and opens the c8 bishop!"
  ],
  "r1bqkb1r/pp2pppp/2n2n2/3p4/3P1B2/2N2N2/PP2PPPP/R2QKB1R b KQkq - c8f5": [
    "d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4 Bf5",
    "Tam eşitlik! 7.e3 e6 sonrası ...Bb4 (veya ...Be7), ...O-O, ...Rc8 ve ...Na5–c4 ile Siyahın oyunu son derece akıcı!",
    "Effortless equality! Follow with ...e6, ...Bb4, ...O-O, ...Rc8, and ...Na5–c4 for active counterplay!"
  ],
  "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/5N2/PP2PPPP/RNBQKB1R w KQkq - e2e3": [
    "d4 d5 c4 c6 Nf3 Nf6 e3",
    "Sakin 4.e3: Beyaz c1 filini şimdilik içeride bıraktı — artık bizim için 4...Bf5 tamamen güvenli!",
    "Quiet 4.e3: White locks in their own c1 bishop, letting us play 4...Bf5! cleanly!"
  ],
  "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/4PN2/PP3PPP/RNBQKB1R b KQkq - c8f5": [
    "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5",
    "Fili anında dışarı çıkar! Beyaz 5.Qb3 oynasa bile 5...Qb6! ile b7’yi rahatça korursun.",
    "Develops the bishop outside the chain immediately! Even 5.Qb3 is easily met by 5...Qb6!."
  ],
  "rn1qkb1r/pp2pppp/2p2n2/3p1b2/2PP4/2N1PN2/PP3PPP/R1BQKB1R b KQkq - e7e6": [
    "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6",
    "Ters Londra duvarı! Siyahın iki fili de aktif, Beyazın c1 fili ise hâlâ kapalı!",
    "A rock-solid reversed London! Both your bishops are active while White’s c1 bishop is stuck!"
  ],
  "rn1qkb1r/pp3ppp/2p1pn2/3p1b2/2PP4/2N1PN2/PP3PPP/R1BQKB1R w KQkq - f3h4": [
    "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6 Nh4",
    "Beyaz f5 filini avlamaya çalışabilir. At h4 karesinden merkez piyonlarını denetler.",
    "White tries to hunt the f5 bishop. The knight on h4 watches the central pawns."
  ],
  "rn1qkb1r/pp3ppp/2p1pn2/3p1b2/2PP3N/2N1P3/PP3PPP/R1BQKB1R b KQkq - f5g6": [
    "d4 d5 c4 c6 Nf3 Nf6 e3 Bf5 Nc3 e6 Nh4 Bg6",
    "Bırak alsın! Nxg6 hxg6 sonrası h dikeyi doğrudan senin kalene açılır — Siyahın oyunu mükemmel!",
    "Let White take! After Nxg6 hxg6, the h-file opens directly for your h8 rook!"
  ],
  "rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - c7c5": [
    "d4 d5 Bf4 c5",
    "HEMEN VUR (2...c5!) — Londra’ya karşı c6 yerine c5 sürerek hem d4’e vur hem ...Qb6 yolunu aç!",
    "STRIKE AT ONCE (2...c5!) — Against the London, push c5 in one go to hit d4 and open ...Qb6!"
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR b KQkq - g8f6": [
    "e4 e5 Nc3 Nc6 Bc4 Nf6",
    "Siyahın en doğru yanıtı: g4 vezir baskısını önler.",
    "Black’s solid reply, guarding g4 and attacking e4."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR w KQkq - d2d3": [
    "e4 e5 Nc3 Nc6 Bc4 Nf6 d3",
    "e4’ü sağlamlaştırıp c1 filini açar ve bir sonraki hamle f4! kırışını hazırlar.",
    "Solidifies e4, frees the c1 bishop, and prepares a crushing f4! push."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2NP4/PPP2PPP/R1BQK1NR b KQkq - f8c5": [
    "e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5",
    "Siyah filini aktif kareye çıkarır. Fil c5 çaprazından merkez planına yardım eder.",
    "Black brings the bishop out actively. The bishop on c5 supports the centre plan along its diagonal."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1PP2/2NP4/PPP3PP/R1BQK1NR b KQkq - d7d6": [
    "e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5 f4 d6",
    "Siyah e5’i tutar ve f8 kanadını açar. d6 karesindeki piyon sonraki gelişime yer açar.",
    "Black shores up e5 and opens the c8 bishop. The pawn on d6 frees a path for the next developing move."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - g2g3": [
    "e4 e5 Nc3 Nc6 g3",
    "Kapalı Viyana / Fianchetto! Siyahın e5 yapısına g2 uzun çaprazından baskı kurmaya hazırlanıyorsun.",
    "Fianchetto Vienna! Builds rock-solid positional pressure while keeping f4 ready."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b1p3/4P3/2N3P1/PPPP1P1P/R1BQKBNR w KQkq - f1g2": [
    "e4 e5 Nc3 Nc6 g3 Bc5 Bg2",
    "Fil e4’ü destekler ve d5 karesini ateşler.",
    "Rules the h1–a8 diagonal and eyes d5."
  ],
  "r1bqk2r/ppp2ppp/2np1n2/2b1p3/4P3/2NP2P1/PPP2PBP/R1BQK1NR w KQkq - g1e2": [
    "e4 e5 Nc3 Nc6 g3 Bc5 Bg2 Nf6 d3 d6 Nge2",
    "Örnek Viyana düzeni! At f3 yerine e2’de olduğu için f2–f4 yolu AÇIK ve ...Bg4 açmazı etkisiz. Sırada h3, O-O ve f4!",
    "Textbook harmony! Placing the knight on e2 keeps f2–f4 wide open and laughs off ...Bg4! Next: h3, O-O, f4!"
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - f8c5": [
    "e4 e5 Nc3 Bc5",
    "Siyah f2’ye baskı kurarak atını esnek bırakıyor.",
    "Black eyes f2 and delays ...Nf6."
  ],
  "rnbqk1nr/pppp1ppp/8/2b1p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - g1f3": [
    "e4 e5 Nc3 Bc5 Nf3",
    "e5’e hemen saldırı — artık 3...Nf6? gelirse 4.Nxe5! piyon kazandırır!",
    "Attacks e5 immediately while threatening the famous 4.Nxe5! fork trick!"
  ],
  "rnbqk1nr/ppp2ppp/3p4/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - c3a4": [
    "e4 e5 Nc3 Bc5 Nf3 d6 Na4",
    "c5’teki değerli fili hemen avla! Fil çiftini alıp merkezi açmaya hazırlanıyorsun.",
    "Hunts down Black’s active c5 bishop to grab the bishop pair and prepare d4!"
  ],
  "rnbqk1nr/ppp2ppp/3p4/2b1p3/N3P3/5N2/PPPP1PPP/R1BQKB1R b KQkq - c5b6": [
    "e4 e5 Nc3 Bc5 Nf3 d6 Na4 Bb6",
    "Siyah fili değişmemek için geri çekiyor (ama duble piyon yapısını göze alır).",
    "Retreats to keep a diagonal, inviting doubled pawns."
  ],
  "rnbqk1nr/ppp2ppp/1b1p4/4p3/N3P3/5N2/PPPP1PPP/R1BQKB1R w KQkq - a4b6": [
    "e4 e5 Nc3 Bc5 Nf3 d6 Na4 Bb6 Nxb6",
    "Fil çifti cepte ve Siyahın vezir kanadı piyon yapısı bozuldu!",
    "Snags the bishop pair while damaging Black’s queenside structure!"
  ],
  "rnbqk1nr/1pp2ppp/1p1p4/4p3/4P3/5N2/PPPP1PPP/R1BQKB1R w KQkq - d2d4": [
    "e4 e5 Nc3 Bc5 Nf3 d6 Na4 Bb6 Nxb6 axb6 d4",
    "MERKEZİ AÇ! Fil çiftin açık tahtada parlıyor — exd4 sonrası Nxd4/Qxd4 ile çok rahat üstünlük!",
    "OPEN THE CENTER! Your bishop pair thrives once files and diagonals fly open!"
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b5/3NP3/4B3/PPP2PPP/RN1QKB1R b KQkq - d8f6": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6",
    "Siyah hem d4’e 3. saldırganı getirir hem c5 filini korur.",
    "Adds pressure on d4 while defending c5 indirectly."
  ],
  "r1b1k1nr/pppp1ppp/2n2q2/2b5/3NP3/2P1B3/PP3PPP/RN1QKB1R b KQkq - g8e7": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7",
    "Siyah ...d5 kırışına hazırlanıyor. At e7 karesinden merkez piyonlarını denetler.",
    "Black prepares ...d5 and ...O-O. The knight on e7 watches the central pawns."
  ],
  "r1b1k2r/ppppnppp/2n2q2/2b5/3NP3/2P1B3/PP3PPP/RN1QKB1R w KQkq - f1c4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4",
    "Aktif gelişim! O-O, Nd2/Be2 ve f4 ile tüm taşların uyumlu — Beyaz çok rahat bir alan üstünlüğüne sahip!",
    "Active development! Next: O-O, f4 (or Nd2), and lasting central space!"
  ],
  "r1bqkb1r/pppp1ppp/2N2n2/8/4P3/8/PPP2PPP/RNBQKB1R b KQkq - b7c6": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6",
    "Siyah merkeze doğru alır ama a7–c6–c7 piyonları zayıflar.",
    "Recaptures toward the center at the cost of a damaged queenside."
  ],
  "r1bqkb1r/p1pp1ppp/2p2n2/4P3/8/8/PPP2PPP/RNBQKB1R b KQkq - d8e7": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7",
    "Siyah e5 piyonunu açmaza alarak şimdilik tutunur.",
    "Pins the e5 pawn to the king temporarily."
  ],
  "r1b1kb1r/p1ppqppp/2p2n2/4P3/8/8/PPP2PPP/RNBQKB1R w KQkq - d1e2": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2",
    "Açmazı sakin kırar ve e5’i tekrar tehdit eder!",
    "Calmly breaks the pin and renews the threat on f6!"
  ],
  "r1bqkbnr/pppp1ppp/2n5/8/3pP3/5N2/PPP2PPP/RNBQKB1R w KQkq - f1c4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4",
    "İSKOÇ GAMBİTİ! d4’ü hemen almıyorsun — f7’ye nişan alıp hızlı kısa rok + Re1 ile Siyah şahı merkezde yakalayacaksın!",
    "THE SCOTCH GAMBIT! Skips recapturing d4 to target f7 and launch a blazing e-file attack!"
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/8/2BpP3/5N2/PPP2PPP/RNBQK2R w KQkq - e1g1": [
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 O-O",
    "Şah güvende! Artık e dikeyi kalene açılmak üzere!",
    "Castle into safety while preparing Re1 down the open e-file!"
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/8/2BpP3/5N2/PPP2PPP/RNBQ1RK1 b kq - f6e4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 O-O Nxe4",
    "Siyah ikinci piyonu alır ama şahı hâlâ e8’de!",
    "Greedy! Black leaves the king on e8."
  ],
  "r1bqkb1r/pppp1ppp/2n5/8/2Bpn3/5N2/PPP2PPP/RNBQ1RK1 w kq - f1e1": [
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 O-O Nxe4 Re1",
    "ÖLÜMCÜL AÇMAZ! e4 atı şaha çivilendi — Siyah 6...d5 oynamazsa taş kaybeder!",
    "BRUTAL PIN! Forces 6...d5 immediately or the knight falls!"
  ],
  "r1bqkb1r/ppp2ppp/2n5/3p4/2Bpn3/5N2/PPP2PPP/RNBQR1K1 w kq - c4d5": [
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 O-O Nxe4 Re1 d5 Bxd5",
    "Zehirli taktik! 7...Qxd5 8.Nc3! ile vezir ve açmazdaki e4 atına yıkıcı çifte saldırı!",
    "Tactical crusher! After 7...Qxd5, 8.Nc3! hits both the queen and the pinned e4 knight!"
  ],
  "r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - d8h4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4",
    "Siyah erken vezirle e4’e yükleniyor. Vezir h4 karesinden merkez ile şah kanadını izler.",
    "Black attacks e4 immediately with the queen. The queen on h4 watches the centre and the kingside."
  ],
  "r1b1kbnr/pppp1ppp/2n5/8/3NP2q/8/PPP2PPP/RNBQKB1R w KQkq - b1c3": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3",
    "En temiz yanıt: e4’ü doğal bir gelişimle savun!",
    "Cleanly defends e4 with development."
  ],
  "r1b1k1nr/pppp1ppp/2n5/8/1b1NP2q/2N5/PPP2PPP/R1BQKB1R w KQkq - f1e2": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4 Be2",
    "Piyon yemi! e4 alırsa 7.Nb5! ve 8.O-O ile büyük gelişim fırtınası kopar!",
    "Poisoned pawn! If Black grabs e4, White’s lead in development becomes overwhelming!"
  ],
  "r1b1k1nr/pppp1ppp/2n5/8/1b1NP2q/2N5/PPP1BPPP/R1BQK2R b KQkq - h4e4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4 Be2 Qxe4",
    "Siyah piyonu alır ancak vezir tahtanın ortasında açık hedef!",
    "Black takes the bait, leaving the queen exposed."
  ],
  "r1b1k1nr/pppp1ppp/2n5/8/1b1Nq3/2N5/PPP1BPPP/R1BQK2R w KQkq - d4b5": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4 Be2 Qxe4 Nb5",
    "DEV TEHDİT! c7’ye çifte baskı (şah+kale çatalı!), O-O ve Bf3/Re1 geliyor — Siyah savunmada dağılır!",
    "MONSTER THREAT! Hits c7, threatening a royal fork while preparing Bf3 and Re1!"
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/1bPP4/2N1P3/PP3PPP/R1BQKBNR w KQ - f1d3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3",
    "Beyaz f1 filini h7’ye doğru çıkarır. Fil d3 çaprazından merkez planına yardım eder.",
    "White develops the bishop eyeing h7. The bishop on d3 supports the centre plan along its diagonal."
  ],
  "rnbq1rk1/pp3ppp/4pn2/2pp4/1bPP4/2NBPN2/PP3PPP/R1BQ1RK1 b - - b8c6": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5 O-O Nc6",
    "Klasik ana tabiya! Artık ...dxc4, ...cxd4 veya ...b6–Bb7 ile her türlü eşitlik ve orta oyun şansı elinde!",
    "The classic Rubinstein tabiya! Black has smooth pressure with ...dxc4, ...cxd4, or ...b6–...Bb7!"
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - d1c2": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2",
    "Klasik Capablanca Varyantı: c3’ü vezirle korur (e4 de hazırlar).",
    "Classical 4.Qc2: avoids doubled c-pawns by using the queen."
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PPQ1PPPP/R1B1KBNR b KQkq - e8g8": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O",
    "Gelişimde önde kal! (Vezir c2’de şah kanadından uzak.)",
    "Lead in development while White’s queen wanders early!"
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/1bPP4/P1N5/1PQ1PPPP/R1B1KBNR b KQ - b4c3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+",
    "Değiş — Beyazın veziri tekrar oynamak zorunda kalacak!",
    "Forces White’s queen to move yet again!"
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/2PP4/P1b5/1PQ1PPPP/R1B1KBNR w KQ - c2c3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3",
    "Beyaz fil çiftini aldı ama gelişimde 2 tempo geride!",
    "White keeps clean pawns, yet lags badly in development."
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/2PP4/P1Q5/1P2PPPP/R1B1KBNR b KQ - d7d5": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 d5",
    "HEMEN MERKEZİ AÇ! Beyazın şahı e1’de ve taşları çıkmamış — ...dxc4, ...b6–Bb7 ve ...c5! geliyor!",
    "STRIKE NOW! Punishes White’s slow queen moves with ...dxc4, ...b6–...Bb7, and ...c5!."
  ],
  "rnbq1rk1/ppp2ppp/4pn2/3p2B1/2PP4/P1Q5/1P2PPPP/R3KBNR b KQ - d5c4": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 d5 Bg5 dxc4",
    "Açık hatlar! 8.Qxc4 b6! ve ...Ba6! ile Beyazın c4 vezirini tempo ile kovala!",
    "After 8.Qxc4, hit the queen with tempo via ...b6 and ...Ba6! (or ...Qd5)!"
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - a2a3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3",
    "Sämisch Varyantı! Beyaz piyon yapısını bozma pahasına fil çiftini alıyor.",
    "The Sämisch: demands the bishop pair at the cost of shattered c-pawns."
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/P1N5/1P2PPPP/R1BQKBNR b KQkq - b4c3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+",
    "Hemen boz! Duble c3–c4 piyonları sonsuza kadar hedef olacak.",
    "Shatters White’s queenside pawn structure permanently!"
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/2PP4/P1b5/1P2PPPP/R1BQKBNR w KQkq - b2c3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3",
    "c4 piyonu artık bir başka piyon tarafından korunamaz!",
    "The c4 pawn is now permanently weak and isolated from neighbors!"
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/2PP4/P1P5/4PPPP/R1BQKBNR b KQkq - c7c5": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5",
    "c4 piyonunu yerine ÇİVİLE! (Artık Beyaz c5 süremez, d4 de baskıda.)",
    "FIXES the c4 pawn permanently so White can never trade it off!"
  ],
  "rnbqk2r/pp1p1ppp/4pn2/2p5/2PP4/P1P1P3/5PPP/R1BQKBNR b KQkq - b8c6": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3 Nc6",
    "At ...a5 rotasına hazırlanıyor — c4 hedefi!",
    "Heads straight for ...Na5 to pile onto c4!"
  ],
  "r1bqk2r/pp1p1ppp/2n1pn2/2p5/2PP4/P1P1P3/5PPP/R1BQKBNR w KQkq - f1d3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3 Nc6 Bd3",
    "Beyaz şah kanadı saldırısı kuruyor. Fil d3 çaprazından merkez planına yardım eder.",
    "White gears up for kingside play. The bishop on d3 supports the centre plan along its diagonal."
  ],
  "r1bq1rk1/pp1p1ppp/2n1pn2/2p5/2PP4/P1PBP3/4NPPP/R1BQK2R b KQ - b7b6": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3 Nc6 Bd3 O-O Ne2 b6",
    "UNUTULMAZ NIMZO KUŞATMASI! Sıradaki iki hamle: ...Ba6! ve ...Na5! — Beyazın c4 piyonu tamamen düşecek!",
    "THE TEXTBOOK NIMZO SIEGE! Next two moves: ...Ba6! and ...Na5!—the weak c4 pawn falls right off the board!"
  ],
  "rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N1P3/PP3PPP/R1BQKBNR b KQkq - c7c5": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 c5",
    "Hübner kapısı: d4’e hemen saldır. c5 karesindeki piyon sonraki gelişime yer açar.",
    "Hübner move order challenging d4 early. The pawn on c5 frees a path for the next developing move."
  ],
  "r1bqk2r/pp1p1ppp/2n1pn2/2p5/1bPP4/2NBPN2/PP3PPP/R1BQK2R b KQkq - b4c3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6 Nf3 Bxc3+",
    "Koyu renkli duvarı kurmadan önce c piyonlarını dublele!",
    "Doubles White’s c-pawns right before sealing the center!"
  ],
  "r1bqk2r/pp1p1ppp/2n1pn2/2p5/2PP4/2PBPN2/P4PPP/R1BQK2R b KQkq - d7d6": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6 Nf3 Bxc3+ bxc3 d6",
    "e5 sürüşünü destekler ve c8 filine hazırlanır.",
    "Prepares ...e5 to close the center."
  ],
  "r1bqk2r/pp3ppp/2nppn2/2p5/2PP4/2PBPN2/P4PPP/R1BQK2R w KQkq - e3e4": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6 Nf3 Bxc3+ bxc3 d6 e4",
    "Beyaz merkezde alan almaya çalışır. e4 karesindeki piyon sonraki gelişime yer açar.",
    "White grabs space in the center. The pawn on e4 frees a path for the next developing move."
  ],
  "r1bqk2r/pp3ppp/2nppn2/2p5/2PPP3/2PB1N2/P4PPP/R1BQK2R b KQkq - e6e5": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6 Nf3 Bxc3+ bxc3 d6 e4 e5",
    "HÜBNER DUVARI! Merkez kilitlendi — Beyazın fil çifti kendi piyonlarına çarpıyor, senin atların ve c4 kuşatman (...Ba6–Na5) şahane!",
    "THE HÜBNER WALL! Closes the position so White’s bishops are blunted while your knights feast on c4!"
  ],
  "rnbqk2r/ppp1ppbp/6p1/8/3PP3/2P5/P4PPP/R1BQKBNR w KQkq - f1c4": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4",
    "Beyaz f7’ye nişan alıp Ne2–O-O planlar (Nf3 yerine Ne2 ki ...Bg4 açmazı olmasın).",
    "Targets f7 and prepares Ne2 to avoid ...Bg4 pins."
  ],
  "rnbqk2r/ppp1ppbp/6p1/8/2BPP3/2P5/P4PPP/R1BQK1NR b KQkq - c7c5": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4 c5",
    "GRÜNFELD BOMBASI (7...c5!) — d4’e 2. saldırgan! Artık ...Nc6 ve ...Bg4 ile d4 ateşe veriliyor!",
    "THE GRÜNFELD BOMB (7...c5!) — Second attacker on d4! Next come ...Nc6, ...O-O, and ...Bg4!"
  ],
  "rnbqk2r/pp2ppbp/6p1/2p5/2BPP3/2P5/P4PPP/R1BQK1NR w KQkq - g1e2": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4 c5 Ne2",
    "Beyaz d4’ü e2’deki atla destekler. At e2 karesinden merkez piyonlarını denetler.",
    "Reinforces d4 while keeping the f-pawn free. The knight on e2 watches the central pawns."
  ],
  "rnbqk2r/pp2ppbp/6p1/2p5/2BPP3/2P5/P3NPPP/R1BQK2R b KQkq - b8c6": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4 c5 Ne2 Nc6",
    "d4’e 3. saldırgan! Beyaz şimdi 9.Be3 ile d4’ü savunmak zorunda!",
    "THIRD attacker on d4! Forces White into defensive 9.Be3!"
  ],
  "r1bqk2r/pp2ppbp/2n3p1/2p5/2BPP3/2P1B3/P3NPPP/R2QK2R b KQkq - e8g8": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Bc4 c5 Ne2 Nc6 Be3 O-O",
    "Kusursuz Grünfeld baskısı! Sıradaki fikirler: ...cxd4, ...Bg4, ...Na5! (c4 filini kov!) ve ...Rc8 ile c dikeyi!",
    "Dream Grünfeld pressure! Follow up with ...Bg4, ...Na5! (hitting c4!), and ...Rc8!"
  ],
  "rnbqk2r/ppp1ppbp/6p1/8/3PP3/2P5/P4PPP/R1BQKBNR w KQkq - g1f3": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3",
    "Modern ana hat: Beyaz ...Bg4’e rağmen f3’te gelişip Rb1 ile b7’ye basmayı planlıyor.",
    "Modern mainline: develops to f3, readying Rb1 pressure on b7."
  ],
  "rnbqk2r/pp2ppbp/6p1/2p5/3PP3/2P2N2/P4PPP/R1BQKB1R w KQkq - a1b1": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1",
    "Kaleyi b7 hattına getirir ve ...Bg4 sonrası b7’yi hedef alır.",
    "Steps off the a1–h8 diagonal while eyeing b7!"
  ],
  "rnbq1rk1/pp2ppbp/6p1/2p5/3PP3/2P2N2/P3BPPP/1RBQK2R b K - c5d4": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O Be2 cxd4",
    "Merkezi açarak ...Nc6 ve ...Qa5+ (veya ...Bg4) baskısını ateşle!",
    "Opens the c-file and lines up ...Qa5+ tactics!"
  ],
  "rnbq1rk1/pp2ppbp/6p1/8/3PP3/5N2/P3BPPP/1RBQK2R b K - d8a5": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O Be2 cxd4 cxd4 Qa5+",
    "AKTİF ŞAH! Hem şah çekip Beyazın rokunu/koordinasyonunu test eder hem a2 piyonuna göz kırpar!",
    "ACTIVE CHECK! Hits a2 and disrupts White’s harmony before ...Qxa2 or ...Rd8 + ...Bg4!"
  ],
  "rnbqk2r/ppp1ppbp/5np1/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - d1b3": [
    "d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3",
    "Rus Sistemi! d5 ve b7’ye baskı kurarak Değişim yapmadan merkez tutmak istiyor.",
    "Russian System: hits d5 and b7 trying to keep the center intact."
  ],
  "rnbqk2r/ppp1ppbp/5np1/3p4/2PP4/1QN2N2/PP2PPPP/R1B1KB1R b KQkq - d5c4": [
    "d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4",
    "c4 piyonunu alıp veziri tekrar hareket ettir!",
    "Grab c4 so White’s queen moves twice!"
  ],
  "rnbqk2r/ppp1ppbp/5np1/8/2pP4/1QN2N2/PP2PPPP/R1B1KB1R w KQkq - b3c4": [
    "d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4 Qxc4",
    "Beyaz geri aldı ve 7.e4 kurmaya hazır. Vezir c4 karesinden merkez ile şah kanadını izler.",
    "White recaptures aiming for e4. The queen on c4 watches the centre and the kingside."
  ],
  "rnbq1rk1/ppp1ppbp/5np1/8/2QPP3/2N2N2/PP3PPP/R1B1KB1R b KQ - c8g4": [
    "d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 dxc4 Qxc4 O-O e4 Bg4",
    "PRİNCE / SMYSLOV SİLAHI! d4’ün en büyük savunucusunu (f3 atını) yok etmekle tehdit ediyorsun; sırada ...Nfd7–b6/c6 ve ...c5!",
    "Attacks the key f3 defender of d4! Follow up with ...Nfd7 (or ...Nc6) and a fierce ...c5! counter-break!"
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - c1f4": [
    "d4 Nf6 c4 g6 Nc3 d5 Bf4",
    "Beyaz c1 filini dışarı çıkarır ama b2 ve e4 kareleri yumuşar.",
    "Solid bishop move, yet leaves b2 and c3 vulnerable to queenside tactics."
  ],
  "rnbqk2r/ppp1ppbp/5np1/3p4/2PP1B2/2N1P3/PP3PPP/R2QKBNR b KQkq - c7c5": [
    "d4 Nf6 c4 g6 Nc3 d5 Bf4 Bg7 e3 c5",
    "HEMEN VUR! Beyaz henüz rok atmadan merkezi patlat!",
    "Strike d4 right away while White’s king is uncastled!"
  ],
  "rnbqk2r/pp2ppbp/5np1/2pp4/2PP1B2/2N1P3/PP3PPP/R2QKBNR w KQkq - d4c5": [
    "d4 Nf6 c4 g6 Nc3 d5 Bf4 Bg7 e3 c5 dxc5",
    "Beyaz piyon alır ama g7 filinin uzun çaprazı tamamen açılır!",
    "Opens the deadly h8–a1 diagonal right into White’s queenside!"
  ],
  "rnbqk2r/pp2ppbp/5np1/2Pp4/2P2B2/2N1P3/PP3PPP/R2QKBNR b KQkq - d8a5": [
    "d4 Nf6 c4 g6 Nc3 d5 Bf4 Bg7 e3 c5 dxc5 Qa5",
    "BOMBA TAKTİK (6...Qa5!) — c3 atı e1 şahına açmazda! 7...Ne4! ile c3’e çifte saldırı geliyor, Beyaz ağır savunmada!",
    "TACTICAL BOMBSHELL (6...Qa5!) — Pins c3 to e1, immediately threatening ...Ne4! winning material!"
  ],
  "rnbqkbnr/pp2pppp/3p4/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - a7a6": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 a6",
    "4...a6? erken olur çünkü e4’e baskı yokken Beyaz 5.c4! (Maroczy Bağı) oynayıp Siyahın ...d5 ve ...b5 sürüşlerini kalıcı olarak kilitler.",
    "4...a6? is premature: without pressure on e4, White plays 5.c4! (Maroczy Bind) and clamps down on d5 and b5."
  ],
  "rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - e7e5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e5",
    "5...e5? 5...a6 olmadan oynanırsa 6.Bb5+! gelir; Siyah d5 karesini ve taş koordinasyonunu kaybeder.",
    "Playing 5...e5? without 5...a6 allows 6.Bb5+!, disrupting Black’s pieces and conceding d5."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N1B3/PPP2PPP/R2QKB1R b KQkq - f6g4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 Ng4",
    "6...Ng4? e3 filini hemen avlamaya çalışır ama 7.Bg5! sonrası Siyahın atı havada kalır ve gelişim geriliği büyür.",
    "6...Ng4? chases the e3 bishop prematurely; after 7.Bg5!, Black’s knight is exposed and development lags."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/6B1/3NP3/2N5/PPP2PPP/R2QKB1R b KQkq - e7e5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e5",
    "6...e5? burada büyük hatadır: 7.Bxf6! gxf6 (veya Qxf6 8.Nd5!) sonrası Siyahın piyon yapısı parçalanır ve d5 karesi Beyaza kalır.",
    "6...e5? fails tactically to 7.Bxf6! Qxf6 8.Nd5! or 7...gxf6 leaving d5 shattered."
  ],
  "rnbqkb1r/1p2pppp/p2p1n2/8/2BNP3/2N5/PPP2PPP/R1BQK2R b KQkq - e7e5": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e5",
    "6...e5? burada çok zayıftır: c4 fili d5 karesini ekstra kontrol ettiği için Siyahın d5 zayıflığı kalıcı ve ölümcül olur.",
    "6...e5? is a major strategic blunder here because White’s c4 bishop permanently dominates the d5 hole."
  ],
  "r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - b5c6": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Bxc6",
    "4.Bxc6 dxc6 5.Nxe5? oynarsan Siyah 5...Qd4! ile hem atına hem e4’üne çatal atıp piyonu üstünlükle geri alır.",
    "4.Bxc6 dxc6 5.Nxe5? falls for 5...Qd4!, forking the knight and e4 pawn!"
  ],
  "r1bqkb1r/2pp1ppp/p1n5/1p2p3/3Pn3/1B3N2/PPP2PPP/RNBQ1RK1 b kq - d7d5": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4 d4 b5 Bb3 d5",
    "Siyah merkezdeki atını destekler. d5 karesindeki piyon sonraki gelişime yer açar.",
    "Black shores up the e4 knight. The pawn on d5 frees a path for the next developing move."
  ],
  "r1bq1rk1/2ppbppp/p1n2n2/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQR1K1 w - - c2c3": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3",
    "8.c3 oynarsan Siyah 8...d5! (Marshall Gambiti) sürer; piyon feda edip şahına karşı korkunç bir taktik fırtına başlatır.",
    "8.c3 invites 8...d5! (the Marshall Attack), unleashing ferocious kingside tactics if you aren’t deeply booked up."
  ],
  "rnbqkb1r/ppp2ppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR b KQkq - c7c6": [
    "d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5 Bg5 c6",
    "Siyah d5’i beton gibi güçlendirir. c6 karesindeki piyon sonraki gelişime yer açar.",
    "Black fortifies d5 with ...c6. The pawn on c6 frees a path for the next developing move."
  ],
  "r1bqkb1r/pp3ppp/2n2n2/2pp4/3P4/2N2NP1/PP2PP1P/R1BQKB1R w KQkq - f1g2": [
    "d4 d5 c4 e6 Nc3 c5 cxd5 exd5 Nf3 Nc6 g3 Nf6 Bg2",
    "d5 üzerindeki baskı büyüyor. Fil g2 çaprazından merkez planına yardım eder.",
    "Pressure on d5 intensifies. The bishop on g2 supports the centre plan along its diagonal."
  ],
  "rnbq1rk1/ppp2ppp/3bpn2/3p4/3P4/4PNB1/PPPN1PPP/R2QKB1R b KQ - c7c5": [
    "d4 d5 Bf4 Nf6 e3 e6 Nd2 Bd6 Bg3 O-O Ngf3 c5",
    "Siyah vezir kanadında alan açar. c5 karesindeki piyon sonraki gelişime yer açar.",
    "Black strikes at the center. The pawn on c5 frees a path for the next developing move."
  ],
  "r1b1kb1r/pp2pppp/1qn2n2/2pp4/3P1B2/2P1P3/PP1N1PPP/R2QKBNR w KQkq - a1b1": [
    "d4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 Qb6 Rb1",
    "6.Rb1? kaleyi pasif savunmaya bağlar ve Siyah ...Bf5! ile b1 kalesine tempo kazanarak saldırır.",
    "6.Rb1? ties the rook down passively and walks straight into ...Bf5! with tempo."
  ],
  "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - c1f4": [
    "d4 Nf6 Bf4",
    "Londra fili hemen dışarıda. Fil f4 çaprazından merkez planına yardım eder.",
    "London bishop out immediately. The bishop on f4 supports the centre plan along its diagonal."
  ],
  "rnbqkb1r/pppppp1p/5np1/8/3P1B2/2N5/PPP1PPPP/R2QKBNR b KQkq - d7d5": [
    "d4 Nf6 Bf4 g6 Nc3 d5",
    "Siyah 4.e4’ü durdurmak için d5 sürer. d5 karesindeki piyon sonraki gelişime yer açar.",
    "Black stops e4 with ...d5. The pawn on d5 frees a path for the next developing move."
  ],
  "rnbq1rk1/ppp1ppbp/5np1/3p4/3P1B1P/2N1P3/PPPQ1PP1/R3KBNR b KQ - c7c5": [
    "d4 Nf6 Bf4 g6 Nc3 d5 e3 Bg7 h4 O-O Qd2 c5",
    "Siyah merkezden karşı vurmaya çalışır. c5 karesindeki piyon sonraki gelişime yer açar.",
    "Black strikes in the center. The pawn on c5 frees a path for the next developing move."
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2P5/2N3P1/PP1PPP1P/R1BQKBNR b KQkq - g7g6": [
    "c4 e5 Nc3 Nc6 g3 g6",
    "Siyah da fianchetto kuruyor. g6 karesindeki piyon sonraki gelişime yer açar.",
    "Black mirrors with ...g6. The pawn on g6 frees a path for the next developing move."
  ],
  "r1bqkbnr/pp1ppppp/2n5/2p5/2P5/2N5/PP1PPPPP/R1BQKBNR w KQkq - g1f3": [
    "c4 c5 Nc3 Nc6 Nf3",
    "Hızlı d4 kırışını hazırlıyor. At f3 karesinden merkez piyonlarını denetler.",
    "Prepares an early d4 break. The knight on f3 watches the central pawns."
  ],
  "rnbqk2r/ppp1bppp/4pn2/3p4/2PP4/6P1/PP2PPBP/RNBQK1NR w KQkq - g1f3": [
    "d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3",
    "Kısa rok hazırlığı ve e5 kontrolü. At f3 karesinden merkez piyonlarını denetler.",
    "Prepares O-O and controls e5. The knight on f3 watches the central pawns."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR w KQkq - f2f4": [
    "e4 e5 Nc3 Nc6 Bc4 Nf6 f4",
    "4.f4? burada acele olur çünkü Siyah 4...Nxe4! 5.Nxe4 d5! ile merkez çatalı atıp eşitlik sağlar.",
    "4.f4? is premature here because 4...Nxe4! 5.Nxe4 d5! forks bishop and knight in the center."
  ],
  "r1bqk2r/pppp1ppp/2n2n2/2b1p3/4P3/2N3P1/PPPP1PBP/R1BQK1NR w KQkq - d2d3": [
    "e4 e5 Nc3 Nc6 g3 Bc5 Bg2 Nf6 d3",
    "e4 kilitlendi, c1 fili özgür. d3 karesindeki piyon sonraki gelişime yer açar.",
    "Secures e4 and opens the c1 bishop. The pawn on d3 frees a path for the next developing move."
  ],
  "rnbqk1nr/pppp1ppp/8/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R b KQkq - d7d6": [
    "e4 e5 Nc3 Bc5 Nf3 d6",
    "Siyah e5’i piyonla savunur. d6 karesindeki piyon sonraki gelişime yer açar.",
    "Black defends e5 solidly. The pawn on d6 frees a path for the next developing move."
  ],
  "r1bqk1nr/pppp1ppp/2n5/2b5/3NP3/8/PPP2PPP/RNBQKB1R w KQkq - d4c6": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Nxc6",
    "5.Nxc6? oynarsan Siyah 5...Qf6! ile f2’de mat tehdit eder ve c6 atını kaybetmeden vezir saldırısı başlatır!",
    "5.Nxc6? runs straight into 5...Qf6!, threatening mate on f2 and forcing awkward concessions!"
  ],
  "r1bqkb1r/pppp1ppp/2n5/8/2Bpn3/5N2/PPP2PPP/RNBQR1K1 b kq - d7d5": [
    "e4 e5 Nf3 Nc6 d4 exd4 Bc4 Nf6 O-O Nxe4 Re1 d5",
    "Siyahın tek çaresi: d5 ile atı korur. d5 karesindeki piyon sonraki gelişime yer açar.",
    "Black’s only try to defend e4. The pawn on d5 frees a path for the next developing move."
  ],
  "r1b1kbnr/pppp1ppp/2n5/8/3NP2q/2N5/PPP2PPP/R1BQKB1R b KQkq - f8b4": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Qh4 Nc3 Bb4",
    "Siyah c3 atını açmaza alıp e4’ü düşürmeye çalışır.",
    "Pins the c3 defender of e4."
  ],
  "rn1qkbnr/pp3ppp/4p3/2ppPb2/3P4/5N2/PPP1BPPP/RNBQK2R w KQkq - c1e3": [
    "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3",
    "Beyaz d4’ü korur ve c5’e baskı yapar. Fil e3 çaprazından merkez planına yardım eder.",
    "White defends d4 and eyes c5. The bishop on e3 supports the centre plan along its diagonal."
  ],
  "rn1qkbnr/pp3ppp/4p3/2ppPb2/3P4/4BN2/PPP1BPPP/RN1QK2R b KQkq - d8b6": [
    "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Qb6",
    "b2 piyonuna ve d4 merkezine çifte baskı!",
    "Double pressure on b2 and d4!"
  ],
  "rn2kbnr/pp3ppp/1q2p3/2ppPb2/3P4/4BN2/PPP1BPPP/RN1QK2R w KQkq - b1c3": [
    "e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Qb6 Nc3",
    "Beyaz aktif gelişimle b2’yi bırakıp taktik arar.",
    "White develops dynamically."
  ],
  "rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - e7e6": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 e6",
    "6...e6? oynarsan 7.h5! gelir ve g6 filin tahtanın ortasında hapsolur!",
    "6...e6? loses the g6 bishop on the spot to 7.h5!."
  ],
  "rn1qkbnr/pp2ppp1/2p3bp/8/3P3P/6N1/PPP2PP1/R1BQKBNR w KQkq - g1f3": [
    "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3",
    "Beyaz gelişir ve Ne5’i tehdit eder. At f3 karesinden merkez piyonlarını denetler.",
    "White develops and eyes Ne5. The knight on f3 watches the central pawns."
  ],
  "rnbqkbnr/pp2pppp/2p5/3P4/3P4/8/PPP2PPP/RNBQKBNR b KQkq - c6d5": [
    "e4 c6 d4 d5 exd5 cxd5",
    "Simetrik olmayan Karlsbad yapısı: c6 karesi artık atın için serbest!",
    "Opens c6 for your b8 knight!"
  ],
  "rn1qkbnr/pp3ppp/2p5/4p3/3PP1b1/5N2/PPP3PP/RNBQKB1R w KQkq - f1c4": [
    "e4 c6 d4 d5 f3 dxe4 fxe4 e5 Nf3 Bg4 Bc4",
    "Beyaz f7’ye karşı tehdit kurmaya çalışır.",
    "White counter-targets f7."
  ],
  "r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - a2a3": [
    "e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3",
    "Beyaz b4 ile vezir kanadında alan kazanmak istiyor.",
    "White prepares b4 expansion."
  ],
  "rnbqk1nr/pp3ppp/4p3/2ppP3/1b1P4/2N5/PPP2PPP/R1BQKBNR w KQkq - a2a3": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3",
    "Beyaz fil çiftini istiyor. a3 karesindeki piyon sonraki gelişime yer açar.",
    "White demands the bishop pair. The pawn on a3 frees a path for the next developing move."
  ],
  "rnbqk2r/pp2nppp/4p3/2ppP3/3P4/P1P5/2P2PPP/R1BQKBNR w KQkq - g1f3": [
    "e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7 Nf3",
    "Beyaz sağlam gelişimi seçer. At f3 karesinden merkez piyonlarını denetler.",
    "White chooses solid development. The knight on f3 watches the central pawns."
  ],
  "rnb1kbnr/pp3ppp/4p3/2pq4/3P4/8/PPPN1PPP/R1BQKBNR w KQkq - g1f3": [
    "e4 e6 d4 d5 Nd2 c5 exd5 Qxd5 Ngf3",
    "Beyaz gelişip Bc4 hazırlıyor. At f3 karesinden merkez piyonlarını denetler.",
    "White develops and prepares Bc4. The knight on f3 watches the central pawns."
  ],
  "rnb1kbnr/pp3ppp/4p3/2pq4/3P4/5N2/PPPN1PPP/R1BQKB1R b KQkq - c5d4": [
    "e4 e6 d4 d5 Nd2 c5 exd5 Qxd5 Ngf3 cxd4",
    "Önce d4 piyonunu temizle. d4 karesindeki piyon sonraki gelişime yer açar.",
    "Snap off the d4 pawn first. The pawn on d4 frees a path for the next developing move."
  ],
  "rnb1kbnr/pp3ppp/4p3/3q4/3p4/5N2/PPPN1PPP/R1BQKB1R w KQkq - f1c4": [
    "e4 e6 d4 d5 Nd2 c5 exd5 Qxd5 Ngf3 cxd4 Bc4",
    "Beyaz veziri kovup gelişir. Fil c4 çaprazından merkez planına yardım eder.",
    "White develops with tempo on the queen. The bishop on c4 supports the centre plan along its diagonal."
  ],
  "r1bqkbnr/ppp2ppp/2n5/3p4/3P4/5N2/PPP2PPP/RNBQKB1R w KQkq - f1d3": [
    "e4 e6 d4 d5 exd5 exd5 Nf3 Nc6 Bd3",
    "Beyaz doğal kareye çıkar. Fil d3 çaprazından merkez planına yardım eder.",
    "Natural bishop development. The bishop on d3 supports the centre plan along its diagonal."
  ],
  "rnbq1rk1/ppp1ppbp/3p1np1/8/2PPPP2/2N5/PP4PP/R1BQKBNR w KQ - g1f3": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f4 O-O Nf3",
    "Beyaz gelişmeye çalışıyor. At f3 karesinden merkez piyonlarını denetler.",
    "White tries to catch up in development. The knight on f3 watches the central pawns."
  ],
  "rnbq1rk1/ppppppbp/5np1/8/2PP4/5NP1/PP2PP1P/RNBQKB1R w KQ - f1g2": [
    "d4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2",
    "Beyaz uzun çapraza yerleşti. Fil g2 çaprazından merkez planına yardım eder.",
    "White completes the fianchetto. The bishop on g2 supports the centre plan along its diagonal."
  ],
  "rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/2N2N2/PP2PPPP/R1BQKB1R b KQkq - c8f5": [
    "d4 d5 c4 c6 Nf3 Nf6 Nc3 Bf5",
    "4...Bf5? çok erken! Beyaz 5.cxd5 cxd5 6.Qb3! ile b7 ve d5’e çifte saldırı yapıp piyon kazanır!",
    "4...Bf5? is premature! White hits b7 and d5 simultaneously with 5.cxd5 cxd5 6.Qb3!."
  ],
  "r1bqkb1r/pp2pppp/2n2n2/3p4/3P4/2N2N2/PP2PPPP/R1BQKB1R w KQkq - c1f4": [
    "d4 d5 c4 c6 cxd5 cxd5 Nc3 Nf6 Nf3 Nc6 Bf4",
    "Beyaz da filini dışarı çıkarır. Fil f4 çaprazından merkez planına yardım eder.",
    "White brings out the bishop. The bishop on f4 supports the centre plan along its diagonal."
  ],
  "rnbqkbnr/pp2pppp/8/2pp4/3P1B2/4P3/PPP2PPP/RN1QKBNR b KQkq - b8c6": [
    "d4 d5 Bf4 c5 e3 Nc6",
    "d4’e baskı ve ...cxd4 tehdidi. At c6 karesinden merkez piyonlarını denetler.",
    "Develops with pressure on d4. The knight on c6 watches the central pawns."
  ],
  "rnbq1rk1/pppp1ppp/4pn2/8/1bPP4/2N5/PPQ1PPPP/R1B1KBNR w KQ - a2a3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3",
    "Beyaz fil çiftini istiyor. a3 karesindeki piyon sonraki gelişime yer açar.",
    "White asks for the bishop pair. The pawn on a3 frees a path for the next developing move."
  ],
  "rnbqk2r/pp1p1ppp/4pn2/2p5/2PP4/P1P5/4PPPP/R1BQKBNR w KQkq - e2e3": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3",
    "Beyaz gelişir ve f1 filini açar. e3 karesindeki piyon sonraki gelişime yer açar.",
    "White prepares Bd3 and Ne2. The pawn on e3 frees a path for the next developing move."
  ],
  "r1bq1rk1/pp1p1ppp/2n1pn2/2p5/2PP4/P1PBP3/4NPPP/R1BQK2R b KQ - c5d4": [
    "d4 Nf6 c4 e6 Nc3 Bb4 a3 Bxc3+ bxc3 c5 e3 Nc6 Bd3 O-O Ne2 cxd4",
    "8...cxd4? oynarsan 9.cxd4! ile Beyazın duble c piyonlarını KENDİ elinle çözersin ve c4 hedefini yok edersin!",
    "8...cxd4? is a positional gift: 9.cxd4! magically repairs White’s doubled c-pawns and erases your c4 target!"
  ],
  "rnbqk2r/pp1p1ppp/4pn2/2p5/1bPP4/2NBP3/PP3PPP/R1BQK1NR b KQkq - b8c6": [
    "d4 Nf6 c4 e6 Nc3 Bb4 e3 c5 Bd3 Nc6",
    "d4’e baskı ve ...e5 hazırlığı. At c6 karesinden merkez piyonlarını denetler.",
    "Adds d4 pressure and readies ...e5. The knight on c6 watches the central pawns."
  ],
  "rnbq1rk1/pp2ppbp/6p1/8/3pP3/2P2N2/P3BPPP/1RBQK2R w K - c3d4": [
    "d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7 Nf3 c5 Rb1 O-O Be2 cxd4 cxd4",
    "Beyaz dev d4+e4 merkezini tutar. d4 karesindeki piyon sonraki gelişime yer açar.",
    "White keeps twin center pawns. The pawn on d4 frees a path for the next developing move."
  ],
  "rnbqk2r/ppp1ppbp/5np1/3p4/2PP4/1QN2N2/PP2PPPP/R1B1KB1R b KQkq - e7e6": [
    "d4 Nf6 c4 g6 Nc3 d5 Nf3 Bg7 Qb3 e6",
    "5...e6? pasiftir: c8 filini içeride kilitler ve Beyaza 6.Bg5 / 6.cxd5 ile bedava baskı hediye eder.",
    "5...e6? is too passive—it buries your c8 bishop and hands White easy pressure on d5 and b7."
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3p4/2PP1B2/2N5/PP2PPPP/R2QKBNR b KQkq - f8g7": [
    "d4 Nf6 c4 g6 Nc3 d5 Bf4 Bg7",
    "Ejderha fili uzun çaprazda. Fil g7 çaprazından merkez planına yardım eder.",
    "Dragon bishop claims the diagonal. The bishop on g7 supports the centre plan along its diagonal."
  ],
  "rn1q1rk1/1p2bppp/p2pbn2/4p3/4P3/1NN1BP2/PPPQ2PP/R3KB1R w KQ - e1c1": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O O-O-O",
    "Beyaz 10.O-O-O ardından 11.g4 ve 12.h4 ile şah kanadını açmaya geliyor. 10...Nbd7! ardından 11...b5 ve 12...Nb6–c4! veya merkezde zamanında ...d5! kırışı yap.",
    "White castles long and storms with 11.g4–h4–g5 to rip open Black’s king. Answer with 10...Nbd7!, ...b5, and ...Nb6–c4!—always watching for a liberating ...d5! break."
  ],
  "rn1q1rk1/1p2bppp/p2pbn2/4p3/4P3/1NN1BP2/PPPQ2PP/R3KB1R w KQ - g2g4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O g4",
    "Beyaz rok atmadan hemen 10.g4 ve 11.g5 ile f6 atını kovmak istiyor. 10...d5! merkez karşı darbesi (veya 10...Nbd7–b5) Beyazın merkezdeki şahını cezalandırır!",
    "White skips O-O-O for a move to kick the f6 knight immediately with g5. Strike in the center with 10...d5! while White’s king is still stuck on e1!"
  ],
  "r1b1k2r/1pqnbppp/p2ppn2/6B1/3NPP2/2N2Q2/PPP3PP/2KR1B1R w kq - g2g4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7 Qf3 Qc7 O-O-O Nbd7 g4",
    "Beyaz g4–g5 ve Bxf6 ile f6 savunucusunu kovmak istiyor. 10...b5! 11.Bxf6 Nxf6 12.g5 Nd7! ile sakin kal; ...Bb7 ve ...b4 ile Beyaz şahı sars!",
    "White pushes g4–g5 to drive away the f6 knight and open lines. Strike back with 10...b5! After 11.Bxf6 Nxf6 12.g5 Nd7!, ...Bb7 and ...b4 hit White’s king fast!"
  ],
  "rn1q1rk1/1p2bppp/p2pbn2/4p3/4P3/1NN1B3/PPP1BPPP/R2Q1RK1 w - - f2f4": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be2 e5 Nb3 Be7 O-O O-O Be3 Be6 f4",
    "Beyaz f4–f5 sürerek e6 filini kovmak ve g4 ile şah kanadından yürümek istiyor. 10...exf4! 11.Bxf4 Nc6! oyna: e5 karesini atın için harika bir üs yap!",
    "White wants f5 to kick the e6 bishop and gain kingside space. Capture 10...exf4! 11.Bxf4 Nc6!, turning e5 into a monster outpost for your knight!"
  ],
  "rnbqk2r/4bppp/p2ppn2/1p6/3NP3/1BN5/PPP2PPP/R1BQ1RK1 w kq - d1f3": [
    "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bc4 e6 Bb3 b5 O-O Be7 Qf3",
    "DİKKAT! Beyaz 9.Qf3 ile e4–e5! sürüp a8 kaleni çaprazdan düşürmeyi tehdit ediyor. 9...Qc7! veya 9...Qb6! ile a8–h1 çaprazını ve e5 karesini koru, sonra ...O-O ve ...Bb7 oyna!",
    "WATCH OUT! 9.Qf3 threatens 10.e5!, attacking the f6 knight and revealing an x-ray on the a8 rook. Stop it cold with 9...Qc7! (guarding e5 and stepping off threats) before playing ...O-O and ...Bb7!"
  ],
  "r1bqk2r/bpp2ppp/p1np1n2/4p3/P1B1P3/2PP1N2/1P3PPP/RNBQR1K1 b kq - e8g8": [
    "e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O a6 a4 Ba7 Re1 O-O",
    "Siyah ...Be6 ile c4 filini değişip konumu eşitlemek istiyor. h3 ve Nbd2 oyna; ...Be6 gelirse Bxe6! fxe6 sonrası zayıf e6 piyonuna baskı kur veya Bb3 çek.",
    "Black plans ...Be6 to challenge your strong c4 bishop. Play h3 and Nbd2; meet ...Be6 calmly with Bxe6 fxe6 (targeting e6) or Bb3."
  ],
  "r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - f8c5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 Bc5",
    "DİKKAT! 5.Nxf7? oynarsan 5...Bxf2+! 6.Kxf2 Nxe4+ ile vahşi bir f2 tuzağına düşersin! 5.Bxf7+! Şahla al — 5...Ke7 6.Bb3 ile güvenli biçimde bir piyon önde ve rok hakkını bozmuş olursun!",
    "TRAP ALERT! 5.Nxf7? walks into 5...Bxf2+! 6.Kxf2 Nxe4+ with a ferocious counterattack! Refute it calmly with 5.Bxf7+! Ke7 6.Bb3—cleanly up a pawn with Black’s king stuck!"
  ],
  "r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - f6d5": [
    "e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5",
    "Siyah piyonu hemen geri almaya çalışıyor — bu büyük bir hata! 6.Nxf7! (veya 6.d4!) 6...Kxf7 7.Qf3+! ile d5 atını açmazdan kazanıp Siyah şahı orta tahtada yakala!",
    "Black greedily recaptures—walking straight into the Fried Liver Attack! Punish with 6.Nxf7! Kxf7 7.Qf3+!, pinning d5 and dragging Black’s king into the open!"
  ],
  "r1bqkb1r/1ppp1ppp/p1n2n2/4p3/B3P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - f8e7": [
    "e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7",
    "En sağlam savunma: Siyah e dikeyini kapatıp ...O-O ve ...b5–d6 ile taş gibi dizilir. 6.Re1! ile e4’ü koru, sonra c3, h3 ve d4 ile klasik İspanyol mengenesini kur.",
    "The main defense: shields the e-file and prepares ...b5, ...d6, and ...O-O. Play 6.Re1! to protect e4, then set up c3, h3, and d4 for the classic Spanish squeeze."
  ],
  "rnbqkb1r/ppp1pppp/5n2/8/2pP4/4PN2/PP3PPP/RNBQKB1R b KQkq - b7b5": [
    "d4 d5 c4 dxc4 Nf3 Nf6 e3 b5",
    "Siyah fazla piyonu zorla korumaya çalışıyor. 5.a4! c6 6.axb5 cxb5 7.b3! veya 5...a6 6.axb5 ile Siyahın vezir kanadı tamamen çöker!",
    "Black tries to cling to the extra pawn on c4. Smash it immediately with 5.a4!—if 5...c6 6.axb5 cxb5 7.b3! (or Qf3!) wins material!"
  ],
  "rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/2N5/PPP1PPPP/R2QKBNR b KQkq - e7e6": [
    "d4 d5 Nc3 Nf6 Bf4 e6",
    "Siyah ...a6 oynamadan 3...e6 oynadı — c7 karesi açıkta! 4.Nb5! Na6 (veya Bd6 5.Nxd6+!) ile Siyahın taşlarını boz veya fil çiftini al!",
    "Black skipped ...a6, leaving c7 vulnerable to Nb5! Strike with 4.Nb5!—forcing ugly ...Na6 or winning the bishop pair after ...Bd6 5.Nxd6+!"
  ],
  "rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq - e7e6": [
    "c4 e6",
    "Siyah ...d5 oynayıp sağlam Vezir Gambiti yapısına girmek istiyor. 2.Nf3 d5 3.d4 Nf6 4.g3! ile Katalan uzun çapraz baskısına geç!",
    "Black aims for ...d5 and a solid QGD fortress. Steer straight into the deadly Catalan with 2.Nf3 d5 3.d4 Nf6 4.g3!."
  ],
  "rnbqkbnr/pppp1ppp/8/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - b8c6": [
    "e4 e5 Nc3 Nc6",
    "Siyah güvenli ve simetrik kalıp 3...Nf6 veya 3...Bc5 ile rahat gelişmek istiyor. 3.Bc4! ile f7’ye nişan al (3...Bc5? oynarsa 4.Qg4! şoku!) veya 3.g3–Bg2 ile sakin üstünlük kur.",
    "Black mirrors Nc3 aiming for easy symmetry. Aim at f7 with 3.Bc4! (meeting 3...Bc5? with 4.Qg4!) or squeeze positionally with 3.g3."
  ],
  "rnbqkb1r/pppp1ppp/5n2/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR b KQkq - e5f4": [
    "e4 e5 Nc3 Nf6 f4 exf4",
    "Siyah gambiti kabul edip bir piyon öne geçmeye çalışıyor. 4.e5! f6 atının gidecek güvenli karesi kalmaz — 4...Ng8’e döner, sonra Nf3–d4–Bxf4 ile ezici gelişim üstünlüğü!",
    "Black greedily accepts the f4 pawn. Blast back with 4.e5! The f6 knight is forced back to g8 while White dominates the entire board!"
  ],
  "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/2N5/PPPP1PPP/R1BQK1NR b KQkq - f8c5": [
    "e4 e5 Nc3 Nc6 Bc4 Bc5",
    "Siyah f2’ye bakarak normal İtalyan oynadığını sanıyor. 4.Qg4! g7 piyonuna doğrudan saldırı — 4...Qf6?? 5.Nd5! çatalı, 4...g6 5.Qf3! mat tehdidi!",
    "Black thinks it’s a normal Italian setup. Strike g7 with 4.Qg4!—if 4...Qf6?? 5.Nd5! wins on the spot; if 4...g6 5.Qf3! threatens mate on f7!"
  ],
  "r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - f8c5": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5",
    "Siyah d4 atına baskı yapıp f2’ye nişan alıyor. 5.Be3! ile d4’ü koru ve 6.Nxc6 tehdidiyle Siyahı 5...Qf6’ya zorla!",
    "Black puts pressure directly on the d4 knight. Defend d4 actively with 5.Be3! threatening Nxc6 against the c5 bishop!"
  ],
  "r1bqkbnr/pppp1ppp/2n5/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - g8f6": [
    "e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6",
    "Siyah e4’e karşı saldırıyor. 5.Nxc6 bxc6 6.e5! ile hemen f6 atını kovalayıp alan kazan!",
    "Black counterattacks the e4 pawn. Play 5.Nxc6 bxc6 6.e5!, doubling Black’s pawns and seizing space with tempo!"
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - b1c3": [
    "e4 c6 d4 d5 Nc3",
    "Beyaz e4’ü koruyup aktif taş oyunu ve hızlı gelişim arıyor. 3...dxe4 4.Nxe4 Bf5! ile aktif fil, sağlam yapı ve rahat eşitlik al.",
    "White defends e4 and aims for active piece play. Trade 3...dxe4 4.Nxe4 and develop with tempo via 4...Bf5!."
  ],
  "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - e4d5": [
    "e4 c6 d4 d5 exd5",
    "Beyaz Karlsbad yapısı (4.Bd3) veya Panov Saldırısı (4.c4) ile baskı arıyor. 3...cxd5 sonrası Nc6, Nf6, Bg4/Bf5 ile tüm taşlarını özgürce geliştir.",
    "White aims for either a quiet Exchange structure or the sharp Panov (4.c4). After 3...cxd5, enjoy smooth development with ...Nc6, ...Nf6, and ...Bg4/Bf5."
  ],
  "rn1qkbnr/pp2pppp/2p5/3pPb2/3P4/8/PPP2PPP/RNBQKBNR w KQkq - h2h4": [
    "e4 c6 d4 d5 e5 Bf5 h4",
    "DİKKAT! Beyaz 5.g4 ve 6.h5 ile f5 filini yakalamayı tehdit ediyor! 4...h5! (veya 4...h6) ile g4’ü kes ve filine h7 sığınağı aç — saldırı anında söner!",
    "WATCH OUT! White threatens 5.g4 and 6.h5 to trap your f5 bishop! Play 4...h5! immediately to stop g4 and secure the h7 retreat!"
  ],
  "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - b1c3": [
    "e4 e6 d4 d5 Nc3",
    "En keskin test: Beyaz e4’ü taşla koruyup aktif gelişim istiyor. 3...Nf6! (Klasik) veya 3...Bb4! (Winawer açmazı) ile e4’e hemen baskıyı artır!",
    "White’s sharpest try, defending e4 with a piece. Hit e4 immediately with 3...Nf6! (Classical) or 3...Bb4! (Winawer pin)."
  ],
  "rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR w KQkq - g1f3": [
    "d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3",
    "Beyaz Be2, O-O, d5 ve b4–c5 vezir kanadı hücumu kuracak. 5...O-O 6.Be2 e5! 7.O-O Nc6 8.d5 Ne7 ve ...Nd7 + ...f5! ile şah kanadından mat yarışı!",
    "White plans Be2, O-O, d5, and a fast b4–c5 queenside offensive. Play 5...O-O 6.Be2 e5! 7.O-O Nc6 8.d5 Ne7 and unleash ...f5–f4–g5!."
  ],
  "rnbqkb1r/ppp1pp1p/5np1/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - g1f3": [
    "d4 Nf6 c4 g6 Nc3 d5 Nf3",
    "Beyaz 5.Qb3 ile d5’e ve b7’ye baskı kurmak istiyor. 4...Bg7 5.Qb3 dxc4 6.Qxc4 O-O 7.e4 Bg4! ile d4 savunucusunu hemen tehdit et!",
    "White prepares 5.Qb3 pressuring d5 and b7. Meet 5.Qb3 with ...dxc4, ...O-O, and ...Bg4! undermining d4."
  ]
};
