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
};
