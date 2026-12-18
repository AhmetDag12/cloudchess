// Each pair begins at the same decision. Both branches are replayed by chess.js.
export const traps = [
  ['Çoban matı','Scholar’s mate','e4 e5 Bc4 Nc6 Qh5','Nf6 Qxf7#','g6 Qf3 Nf6','At vezire saldırsa da f7 matını engellemiyor. g6 ile çaprazı kapat.','Attacking the queen leaves f7 undefended. Block the diagonal with g6.'],
  ['Fried Liver','Fried Liver','e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5','Nxd5 Nxf7 Kxf7 Qf3+','Na5 Bb5+ c6','d5 piyonunu hemen almak şahı ortaya çekebilir. Önce file saldır.','Recapturing on d5 can draw the king into the open. Attack the bishop first.'],
  ['Damiano savunması','Damiano defense','e4 e5 Nf3','f6 Nxe5 fxe5 Qh5+','Nc6 Bc4 Nf6','f piyonu sürülünce h5 üzerinden şah çekilebilir. e5’i geliştirici bir hamleyle koru.','Moving the f-pawn opens a check from h5. Defend e5 while developing.'],
  ['Budapeşte matı','Budapest mate','d4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+ Nbd2 Qe7 a3 Ngxe5','axb4 Nd3#','Nxe5 Nxe5 axb4','e piyonu açmazdayken d3’e gelen atı alamaz. Önce e5 atını değiş.','The pinned e-pawn cannot take a knight on d3. Exchange the e5 knight first.'],
  ['Fil tuzağı','Elephant trap','d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7','cxd5 exd5 Nxd5 Nxd5 Bxd8 Bb4+ Qd2 Bxd2+ Kxd2 Kxd8','e3 Be7 Nf3','Veziri aldıktan sonra b4 şahını hesapla. Erken piyon avı bir taşa mal olur.','Calculate the check on b4 after taking the queen. The pawn hunt costs a piece.'],
  ['Blackburne tuzağı','Blackburne trap','e4 e5 Nf3 Nc6 Bc4 Nd4','Nxe5 Qg5 Nxf7 Qxg2 Rf1 Qxe4+ Be2 Nf3#','Nxd4 exd4 O-O','e5 piyonu zehirli. d4 atını değişip şahını güvene al.','The e5 pawn is poisoned. Exchange the d4 knight and castle.'],
];
