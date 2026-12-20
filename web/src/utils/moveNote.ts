import { strategyNote } from './strategyNote.ts';
import { Chess, type PieceSymbol } from 'chess.js';
import { openingNotes } from '../data/openingNotes.ts';

const names:Record<PieceSymbol,[string,string]> = {
  k:['şah','king'],q:['vezir','queen'],r:['kale','rook'],
  b:['fil','bishop'],n:['at','knight'],p:['piyon','pawn'],
};

// Never guess a plan from SAN alone. A PGN and a board can briefly differ during navigation.
export function moveNote(before:string, san:string, after:string, en:boolean) {
  if (!before || !san || !after) return null;
  try {
    const board=new Chess(before);
    const move=board.move(san,{strict:true});
    if (move.after!==after || move.san!==san) return null;
    const {from,to,color,piece}=move;
    const name=(p:PieceSymbol)=>names[p][en?1:0];
    const text=(tr:string,eng:string)=>en?eng:tr;
    if (board.isCheckmate()) return text(
      'Mat. Şahın kaçabileceği güvenli bir kare yok ve şah tehdidi başka bir hamleyle de giderilemiyor.',
      'Checkmate. The king has no safe escape and no other move can stop the check.');
    if (board.isStalemate()) return text(
      'Pat. Sıradaki tarafın şahı tehdit altında değil ama hiçbir yasal hamlesi yok. Oyun berabere.',
      'Stalemate. The side to move is not in check but has no legal move. The game is drawn.');
    if (board.isInsufficientMaterial() || board.isDrawByFiftyMoves()) return null;
    const note=openingNotes[before.split(' ',4).join(' ')+' '+move.lan];
    if (note) return note[en?2:1];
    if (move.isEnPassant()) {
      const taken=to[0]+from[1];
      return text(`Geçerken alma. Piyon ${to} karesine geçti ve ${taken} karesindeki rakip piyonu aldı. Bu hak yalnızca hemen sonraki hamlede geçerliydi.`,
        `En passant. The pawn moved to ${to} and removed the pawn on ${taken}. This capture was available for one turn only.`);
    }
    if (move.promotion) return text(`Piyon ${to} karesinde terfi etti. Yeni taşın (${name(move.promotion)}) hangi kareleri kontrol ettiğine bak.`,
      `The pawn promoted to a ${name(move.promotion)} on ${to}. Which squares does the new piece control?`);
    if (move.isKingsideCastle() || move.isQueensideCastle()) {
      const rook=(move.isKingsideCastle()?'f':'d')+to[1];
      return text(`Rokla şah ${to} karesine, kale ${rook} karesine geçti. Şimdi kalenin önündeki hattı incele.`,
        `Castling moved the king to ${to} and the rook to ${rook}. Look down the file in front of the rook.`);
    }
    const pieces=board.board().flat();
    const defenders=pieces.filter(p=>p && p.color!==color);
    const king=defenders.find(p=>p?.type==='k')?.square;
    if (!king) return null;
    const checks=board.attackers(king,color);
    if (checks.length===2) return text(
      `Çifte şah. ${checks[0]} ve ${checks[1]} karelerinden aynı anda şah çekildi. Rakip şahını oynatmak zorunda.`,
      `Double check from ${checks[0]} and ${checks[1]}. The king has to move.`);
    if (checks.length===1 && checks[0]!==to) return text(
      `Açarak şah. ${from} karesi boşalınca ${checks[0]} karesindeki taş ${king} karesindeki şaha saldırdı.`,
      `Discovered check. Leaving ${from} opened the line from ${checks[0]} to the king on ${king}.`);
    const targets=defenders.filter(p=>p && p.type!=='p' && board.attackers(p.square,color).includes(to))
      .sort((a,b)=>'kqrbn'.indexOf(a!.type)-'kqrbn'.indexOf(b!.type));
    const a=targets[0], b=targets[1];
    if (a && b && (piece==='n'||piece==='p')) return text(
      `Çatal. ${to} karesindeki ${name(piece)} iki hedefe birden saldırıyor. ${a.square} (${name(a.type)}) ve ${b.square} (${name(b.type)}). Rakip saldıran taşı alabilir mi?`,
      `Fork. The ${name(piece)} on ${to} attacks the ${name(a.type)} on ${a.square} and the ${name(b.type)} on ${b.square}. Can the opponent capture the attacker?`);
    if (board.isCheck()) return text(
      `${to} karesindeki ${name(piece)} şah çekiyor. Rakip başka bir plan uygulamadan önce ${king} karesindeki şahı güvene almalı.`,
      `The ${name(piece)} on ${to} gives check. The opponent must first deal with the threat to the king on ${king}.`);
    if (a?.type==='q' && piece!=='q') return text(
      `${to} karesindeki ${name(piece)} rakip vezire saldırıyor. Vezirin ${a.square} karesinden çekilmek dışında hangi seçenekleri var?`,
      `The ${name(piece)} on ${to} attacks the queen on ${a.square}. Can the opponent respond without moving the queen?`);
    if (piece==='p' && !a && !defenders.some(p=>p?.type==='p' &&
      Math.abs(p.square.charCodeAt(0)-to.charCodeAt(0))<=1 &&
      (color==='w'?p.square[1]>to[1]:p.square[1]<to[1]))) {
      const goal=to[0]+(color==='w'?'8':'1');
      return text(`Geçer piyon. ${to} piyonunun önünde kendi hattında veya komşu hatlarda rakip piyon yok. Rakip hangi taşla ${goal} karesine ulaşmasını engelleyebilir?`,
        `Passed pawn. No enemy pawn is ahead of ${to} on its file or either adjacent file. Which piece can stop it from reaching ${goal}?`);
    }
    if (piece==='r' && from[0]!==to[0] && !pieces.some(p=>p?.type==='p' && p.square[0]===to[0])) {
      return text(`Kale açık ${to[0]} hattına geçti. Bu hatta iki tarafın da piyonu yok. Kalenin rakip kampa girebileceği kareleri ara.`,
        `The rook moved onto the open ${to[0]}-file. Neither side has a pawn on it. Look for entry squares in the opponent’s camp.`);
    }
    return strategyNote(board,move,king,en,name);
  } catch { return null; }
}
