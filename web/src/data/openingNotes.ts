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
};
