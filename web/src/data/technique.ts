import { positions } from './techniquePositions.ts';
import type { EndgameLesson } from './endgameLessons.ts';

const topics = [
  ['Anahtar kareler','Key squares','Piyonu sürmeden önce şahının girebileceği üç kareyi say.','Count the three entry squares for your king before pushing.'],
  ['Piyonu durdur','Stop the pawn','Şahını piyonun önüne getirmenin en kısa yolunu ara.','Look for the shortest route in front of the pawn.'],
  ['Piyon yarışı','Pawn race','İki tarafın terfiye kaç tempo uzaklıkta olduğunu karşılaştır.','Count the tempi to promotion for both sides.'],
  ['Karşı geçer','Counterplay with a passer','Rakip şahı geri dönmeye zorlayan piyon hamlesini de hesapla.','Calculate whether a pawn push can force their king back.'],
  ['Kale ve geçer','Rook against a passer','Şah çekişlerini, arkadan saldırıyı ve terfi karesini karşılaştır.','Compare checks, attacks from behind and control of promotion.'],
  ['Kaleye karşı piyon','Pawn against a rook','Şahını piyondan uzaklaştırmadan kale şahlarına bir yanıt bul.','Find a response to rook checks that keeps your king close.'],
  ['Filin savunma çaprazı','Defensive diagonal','Piyonun yolunu kesen çaprazda filin güvende kalacağı kareleri ara.','Look for safe squares on a diagonal across the pawn’s path.'],
  ['Atın savunma rotası','Knight blockade','Atın iki sıçramada ulaşacağı kareleri ve şah çekişlerini say.','Map the squares the knight can reach in two jumps, including checks.'],
  ['Vezir ve geçer','Queen against a passer','Şah çekerek tempoyla yaklaşmayı ve terfiyi engellemeyi hesapla.','Compare checking approaches with direct control of promotion.'],
  ['Kaleyle fili sıkıştır','Rook against a bishop','Filin kaçış karelerini ve rakip şahın onu koruyup korumadığını incele.','Check the bishop’s escape squares and whether its king can defend it.'],
];

export const drills: EndgameLesson[] = positions.map(([fen, move, reply, follow], i) => {
  const group = Math.floor(i / 8);
  const [tr,en,hintTr,hintEn] = topics[group];
  const draw = [1,3,5,6,7].includes(group);
  const playerColor = fen.split(' ')[1] as 'w'|'b';
  const tag = ' · ' + (i % 8 + 1);
  return {
    id: 'tech_' + i, fen, playerColor, goal: draw ? 'draw' : 'win',
    category: group < 4 ? 'pawn_endgames' : [4,5,9].includes(group) ? 'rook_endgames' : 'practical',
    titleTr: tr + tag, titleEn: en + tag, hintTr, hintEn, line: [move, reply, follow],
    objectiveTr: draw ? 'Rakibin cevaplarına karşı üç hamle boyunca beraberliği koru. Oyun biterse çalışma da biter.' : 'Üç hamle boyunca kazancı koru. Daha erken mat edebilirsen dersi tamamlarsın.',
    objectiveEn: draw ? 'Hold the draw for three turns or until the game ends.' : 'Keep the win for three turns or deliver checkmate sooner.',
  };
});
