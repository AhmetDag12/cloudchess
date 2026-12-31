import { positions } from './techniquePositions.ts';
import type { EndgameLesson } from './endgameLessons.ts';

// One short positional hint per drill. Group takeaways stay shared.
const drillHints: [string, string][] = [
  ['Şahın e6’da; d4 ile piyonu ilerlet ve d6–e6–f6 karelerini hedefle.','Your king is on e6: push d4 and aim for the d6–e6–f6 squares.'],
  ['a4 ile geçerini sür; şahın f4 üzerinden piyona yaklaşmalı.','Push a4 and bring your king toward the pawn via f4.'],
  ['g6 ile piyonu ilerlet; b4 şahın c5 veya d5’e yürümesine yardım eder.','Advance g6; the king on b4 can march toward c5 or d5.'],
  ['b4 sür ve şahını h5 üzerinden piyonun yanına getir.','Push b4 and walk the king toward the pawn via h5.'],
  ['b4 ile iki kare sıçra; e6 şahın d5’e inerek piyonu destekler.','Jump with b4; the king on e6 can drop to d5 to escort the pawn.'],
  ['Şahını c2’ye çıkar; e7 piyonunu uzaktan kesmenin yolu bu.','Step the king to c2: that is the route that cuts off the e7 pawn.'],
  ['f7, ardından f8=V; c6 şahı d7’ye gelse de terfiyi durduramaz.','Play f7, then f8=Q; the king on c6 cannot stop promotion via d7.'],
  ['d3 ile piyonu koru ve şahını b5 üzerinden yakına getir.','Keep the pawn safe with d3 and bring the king closer via b5.'],
  ['Kg2 ile h2 piyonunun önüne geç; şahın köşeye zamanında yetişir.','Step to g2 in front of the h2 pawn; your king arrives in time.'],
  ['Şahını b7’ye koy; b6 piyonunun önünü kapatmadan beraberlik olmaz.','Place the king on b7; you cannot hold without standing in front of b6.'],
  ['Kb3 ile c3 piyonuna yaklaş; f1 şahı henüz kareye giremez.','Approach the c3 pawn with Kb3; the king on f1 is still outside the square.'],
  ['Kd4 ile c2 piyonunun karesine gir; şahın piyonu yakalamalı.','Enter the square of the c2 pawn with Kd4 so the king can catch it.'],
  ['Kf3 ile e3 piyonunun önünü kes; şahın piyondan uzaklaşmasın.','Cut off the e3 pawn with Kf3 and keep your king close to it.'],
  ['Kd7 ile c7 piyonunun yolunu kes; şahın c8’e yürümeye hazır.','Block the c7 pawn with Kd7; your king is ready to march to c8.'],
  ['Kc6 ile a7 piyonuna yaklaş; c2 şahı henüz piyonu savunamaz.','Approach the a7 pawn with Kc6; the king on c2 cannot defend it yet.'],
  ['Kc3 ile d3 piyonunun karesine gir; g3 şahı uzakta kalıyor.','Enter the d3 pawn’s square with Kc3 while the king on g3 stays far away.'],
  ['a5 ile yarışı başlat; f3 şahı f7 piyonuna henüz yetişemez.','Start the race with a5; the king on f3 cannot catch the f7 pawn yet.'],
  ['e2 ile kendi geçerini sür; a8 şahı köşede kalsa da tempo kazanırsın.','Push e2 with your own passer; even with the king on a8 you gain tempi.'],
  ['g5 ile şah kanadı piyonunu ilerlet; b7 şahı e6’ya uzaktır.','Advance the kingside pawn with g5; the king on b7 is far from e6.'],
  ['f3 ile piyonunu sür; d1 şahın e2 üzerinden yarışa katılır.','Push f3; your king on d1 can join the race via e2.'],
  ['f7 ile terfiye bir adım kalır; c8 şahı d8’e kaçsa da yetişemez.','f7 leaves one step to promotion; the king on c8 cannot catch it via d8.'],
  ['c5 ile iki kare ilerle; h1 şahı g piyonuna henüz yardım edemez.','Advance two squares with c5; the king on h1 cannot help the g-pawn yet.'],
  ['e7 ile piyonu şah çekmeden ilerlet; f5 şahı g6’ya çekilmek zorunda.','Push e7 without rushing mate ideas; the king on f5 must step toward g6.'],
  ['h3 ile kenar piyonunu koştur; a6 şahı c5 piyonuna uzaktır.','Race the rook pawn with h3; the king on a6 is far from the c5 pawn.'],
  ['h4 ile uzak geçeri sür; a8 şahın c1 şahını meşgul eder.','Push the distant passer with h4; your king on a8 keeps the c1 king busy.'],
  ['g4 ile piyonunu ilerlet; b7 şahın h5 piyonunu durdurmaya çalışır.','Advance with g4; your king on b7 tries to stop the h5 pawn.'],
  ['Kb3 ile şahını oyuna sok; e7 ve f3 piyonlarının yarışını şahın belirler.','Bring the king in with Kb3; the king decides the e7 versus f3 race.'],
  ['g2 ile terfiye yaklaş; a8 şahı d7 piyonunu tek başına tutamaz.','Approach promotion with g2; the king on a8 cannot hold the d7 pawn alone.'],
  ['Kb2 ile c2 piyonunu almaya yürü; a5 şahı e4 piyonuna yetişemez.','March to take the c2 pawn with Kb2; the king on a5 cannot catch e4.'],
  ['b4 ile piyonunu sür; f1 şahın g piyonuna karşı yarışa girer.','Push b4; your king on f1 enters the race against the g-pawn.'],
  ['c4 ile iki kare sıçra; c8 şahın h4 piyonunu durdurmaya koşar.','Jump with c4; your king on c8 runs to stop the h4 pawn.'],
  ['Kd8 ile şahını merkeze al; b6 piyonu c6 piyonuna karşı tempo ister.','Centralize with Kd8; the b6 pawn needs tempi against the c6 pawn.'],
  ['Rg7 ile g2 piyonunun önünü kes; kale yedinci sıradan çalışır.','Cut off the g2 pawn with Rg7; the rook works from the seventh rank.'],
  ['Rc4 ile c5 karesini hedefle; kale piyonun önüne geçmeli.','Aim at c5 with Rc4; the rook must get in front of the pawn.'],
  ['Rd8 ile d2 piyonunun önüne geç; f7 şahı kaleyi rahatsız edemez.','Stand in front of the d2 pawn with Rd8; the king on f7 cannot harass the rook.'],
  ['Ke4 ile şahını merkeze çıkar; e1 kalesi c6 piyonunu yandan tutar.','Centralize with Ke4; the rook on e1 holds the c6 pawn from the side.'],
  ['Rf1 ile f5 piyonunun önünü kapat; h2 şahı piyona henüz yardım edemez.','Block the f5 pawn with Rf1; the king on h2 cannot help the pawn yet.'],
  ['Re2 ile e4 karesini hedefle; h1 şahı kaleyi kesemez.','Target e4 with Re2; the king on h1 cannot cut the rook off.'],
  ['Rg5 ile g2 piyonunu yandan tut; d3 şahı kaleye yaklaşamaz.','Hold the g2 pawn from the side with Rg5; the king on d3 cannot approach the rook.'],
  ['Re1 ile e7 piyonunun yolunu kes; b7 şahın kaleyi korur.','Cut the e7 pawn’s path with Re1; your king on b7 protects the rook.'],
  ['g4 ile piyonu ilerlet; f5 şahın b6 kalesine karşı siper olur.','Push g4; the king on f5 shelters against the rook on b6.'],
  ['Kc5 ile c4 piyonunu destekle; a7 şahı g2 kalesinden uzaktır.','Support the c4 pawn with Kc5; the king on a7 is far from the rook on g2.'],
  ['b4 ile piyonu sür; c7 şahın g6 kalesine karşı tempo kazandırır.','Push b4; the king on c7 gains tempi against the rook on g6.'],
  ['f2 ile terfi tehdidi yarat; h1 şahın b5 kalesinden kaçacak kare arar.','Create a promotion threat with f2; the king on h1 must find luft from the b5 rook.'],
  ['h5 ile piyonu ilerlet; h7 şahın a4 şahını uzakta tutar.','Advance with h5; the king on h7 keeps the a4 king away.'],
  ['h5 sür; g4 şahın c7 kalesine karşı piyonu korur.','Push h5; the king on g4 protects the pawn against the rook on c7.'],
  ['a4 ile geçerini ilerlet; c4 şahın b1 kalesine yaklaşır.','Advance the passer with a4; the king on c4 approaches the rook on b1.'],
  ['c3 ile piyonu koştur; b3 şahın f8 kalesinden uzaklaşır.','Race the pawn with c3; the king on b3 steps away from the f8 rook.'],
  ['Bd3 ile b2 piyonunun çaprazını kes; d4 şahın file yaklaşır.','Cut the b2 pawn’s diagonal with Bd3; the king on d4 can approach the bishop.'],
  ['Bd4 ile uzun çaprazı tut; h1 şahın g6 piyonunu izler.','Hold the long diagonal with Bd4; the king on h1 watches the g6 pawn.'],
  ['Bg6 ile b2 piyonunun yolunu kes; f8 şahın file destek olur.','Cut the b2 pawn’s path with Bg6; the king on f8 supports the bishop.'],
  ['Be4 ile a7 piyonunun çaprazını kapat; g8 şahın köşeyi tutar.','Close the a7 pawn’s diagonal with Be4; the king on g8 holds the corner.'],
  ['Bf1 ile e3 piyonunun önünü kes; h7 şahın file sığınak olur.','Block the e3 pawn with Bf1; the king on h7 shelters the bishop.'],
  ['Kg7 ile h7 piyonuna yaklaş; d5 filin çaprazı piyonu durdurur.','Approach the h7 pawn with Kg7; the bishop on d5 stops the pawn on the diagonal.'],
  ['Bb2 ile c2 piyonunun çaprazını tut; f3 şahın file yaklaşır.','Hold the c2 pawn’s diagonal with Bb2; the king on f3 approaches the bishop.'],
  ['Bh6 ile g6 piyonunun önünü kes; f1 şahın fili kovalayamaz.','Block the g6 pawn with Bh6; the king on f1 cannot chase the bishop.'],
  ['Ne5+ ile tempo kazan; b4 piyonunu at iki sıçramada yakalar.','Gain a tempo with Ne5+; the knight catches the b4 pawn in two jumps.'],
  ['Nb5 ile a6 piyonunun önüne geç; f4 şahın ata yardım edemez.','Stand in front of the a6 pawn with Nb5; the king on f4 cannot help the knight.'],
  ['Nh3 ile g2 piyonunu durdur; f8 şahı ata yaklaşamaz.','Stop the g2 pawn with Nh3; the king on f8 cannot approach the knight.'],
  ['Nf6+ ile şah çek; h7 piyonunu at bir sonraki sıçramada alır.','Check with Nf6+; the knight takes the h7 pawn on the next jump.'],
  ['Nc3+ ile tempo al; g3 piyonunu at yandan yakalar.','Gain time with Nc3+; the knight catches the g3 pawn from the side.'],
  ['Nc7 ile a7 piyonunun önünü kapat; e3 şahı ata yetişemez.','Block the a7 pawn with Nc7; the king on e3 cannot catch the knight.'],
  ['Kf2 ile e2 piyonuna yaklaş; h3 atın iki sıçramalık rotası hazır.','Approach the e2 pawn with Kf2; the knight on h3 has a two-jump route ready.'],
  ['Ng5+ ile şah çek; h7 karesi atın bir sonraki durağıdır.','Check with Ng5+; h7 is the knight’s next stop.'],
  ['Qb8+ ile şah çek; c3 piyonunu vezir tempo ile durdurur.','Check with Qb8+; the queen stops the c3 pawn with tempo.'],
  ['Qe4 ile a7 piyonunun çaprazını kes; f1 şahın vezire uzaktır.','Cut the a7 pawn’s diagonal with Qe4; the king on f1 is far from the queen.'],
  ['Qe6+ ile şah çek; f2 karesi vezirin bir sonraki durağıdır.','Check with Qe6+; f2 is the queen’s next stop.'],
  ['Qg2 ile a7 piyonuna yaklaş; b6 şahı vezir şahlarından kaçamaz.','Approach the a7 pawn with Qg2; the king on b6 cannot escape queen checks.'],
  ['Qd5 ile h2 piyonunun yolunu kes; e7 şahın vezire destek olur.','Cut the h2 pawn’s path with Qd5; the king on e7 supports the queen.'],
  ['Qf8+ ile şah çek; f7 piyonunu vezir bir sonraki hamlede alır.','Check with Qf8+; the queen takes the f7 pawn next move.'],
  ['Qh2 ile f2 piyonunun önüne geç; c5 şahın vezire yaklaşır.','Stand in front of the f2 pawn with Qh2; the king on c5 approaches the queen.'],
  ['Qc8 ile c7 piyonunun önünü kapat; b2 şahı veziri kovalayamaz.','Block the c7 pawn with Qc8; the king on b2 cannot chase the queen.'],
  ['Rc4+ ile şah çek; a4 filini kale bir sonraki hamlede alır.','Check with Rc4+; the rook takes the bishop on a4 next.'],
  ['Rb4+ ile şah çek; g4 filini kale yandan alır.','Check with Rb4+; the rook takes the bishop on g4 from the side.'],
  ['Rd6+ ile şah çek; c6 filini kale yedinci sıradan bağlar.','Check with Rd6+; the rook ties the bishop on c6 from the sixth rank.'],
  ['Rb1+ ile şah çek; b6 filini kale dikey boyunca alır.','Check with Rb1+; the rook takes the bishop on b6 along the file.'],
  ['Rb1+ ile b8 filine saldır; b5 şahı fili koruyamaz.','Attack the bishop on b8 with Rb1+; the king on b5 cannot defend it.'],
  ['Re6+ ile şah çek; e1 filini kale e hattından alır.','Check with Re6+; the rook takes the bishop on e1 along the e-file.'],
  ['Re1 ile e4 filine bağ kur; e7 şahı fili kurtaramaz.','Pin the bishop on e4 with Re1; the king on e7 cannot save it.'],
  ['Ra8 ile c8 filine saldır; g8 şahı fili koruyamaz.','Attack the bishop on c8 with Ra8; the king on g8 cannot defend it.'],
];

const pieceSquares = (fen: string) => {
  const rows = fen.split(' ')[0].split('/');
  const found: string[] = [];
  rows.forEach((row, rank) => {
    let file = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') file += Number(ch);
      else {
        found.push(ch + 'abcdefgh'[file] + (8 - rank));
        file += 1;
      }
    }
  });
  return found;
};

const drillTitle = (fen: string, lang: 'tr' | 'en') => {
  const pieces = pieceSquares(fen);
  const names: Record<string, [string, string]> = {
    K: ['şah', 'king'], Q: ['vezir', 'queen'], R: ['kale', 'rook'], B: ['fil', 'bishop'], N: ['at', 'knight'], P: ['piyon', 'pawn'],
    k: ['şah', 'king'], q: ['vezir', 'queen'], r: ['kale', 'rook'], b: ['fil', 'bishop'], n: ['at', 'knight'], p: ['piyon', 'pawn'],
  };
  const bits = pieces
    .filter((p) => p[0].toLowerCase() !== 'k')
    .map((p) => {
      const [tr, en] = names[p[0]];
      const sq = p.slice(1);
      return lang === 'tr' ? `${sq} ${tr}` : `${en} on ${sq}`;
    });
  const kings = pieces.filter((p) => p[0].toLowerCase() === 'k').map((p) => p.slice(1));
  if (lang === 'tr') return `${bits.join(', ')}; şahlar ${kings.join(' ve ')}`;
  return `${bits.join(', ')}; kings on ${kings.join(' and ')}`;
};

const drillObjective = (fen: string, move: string, draw: boolean, lang: 'tr' | 'en') => {
  const title = drillTitle(fen, lang);
  const from = move.slice(0, 2);
  const to = move.slice(2, 4);
  if (lang === 'tr') {
    return draw
      ? `${title}. ${from}–${to} ile başlayıp üç hamle boyunca beraberliği koru.`
      : `${title}. ${from}–${to} ile başlayıp üç hamle boyunca kazancı koru.`;
  }
  return draw
    ? `${title}. Start with ${from}–${to} and hold the draw for three turns.`
    : `${title}. Start with ${from}–${to} and keep the win for three turns.`;
};

const drillAnnotations = (fen: string, move: string) => {
  const from = move.slice(0, 2);
  const to = move.slice(2, 4);
  const pieces = pieceSquares(fen);
  const enemyKing = pieces.find((p) => p[0] === (fen.split(' ')[1] === 'w' ? 'k' : 'K'));
  const other = pieces.find((p) => p[0].toLowerCase() !== 'k' && p.slice(1) !== from);
  const marks: NonNullable<EndgameLesson['annotations']> = [
    { orig: from, dest: to, brush: 'green' },
  ];
  if (other) marks.push({ orig: other.slice(1), brush: 'yellow' });
  else if (enemyKing) marks.push({ orig: enemyKing.slice(1), brush: 'red' });
  return marks;
};

export const drills: EndgameLesson[] = positions.map(([fen, move, reply, follow], i) => {
  const group = Math.floor(i / 8);
  const [hintTr, hintEn] = drillHints[i];
  const draw = [1,3,5,6,7].includes(group);
  const playerColor = fen.split(' ')[1] as 'w'|'b';
  return {
    id: 'tech_' + i, fen, playerColor, goal: draw ? 'draw' : 'win',
    category: group < 4 ? 'pawn_endgames' : [4,5,9].includes(group) ? 'rook_endgames' : 'practical',
    titleTr: drillTitle(fen, 'tr'), titleEn: drillTitle(fen, 'en'), hintTr, hintEn, line: [move, reply, follow],
    objectiveTr: drillObjective(fen, move, draw, 'tr'),
    objectiveEn: drillObjective(fen, move, draw, 'en'),
    annotations: drillAnnotations(fen, move),
  };
});
