import { Chess, type Move } from 'chess.js';
import type { EngineEval } from '../engine/stockfish.ts';
import { exploreLine, exploreNote } from './lessonExplore.ts';

export interface AnalysisStep { move: Move; note?: string }

// Keep an authored example intact. A PV can illustrate a different defence,
// so never splice its tail into the middle of an annotated branch.
export function continuation(move: Move, example?: AnalysisStep[], ev?: EngineEval): AnalysisStep[] {
  if (example && example.length > 1 && example[0].move.before === move.before && example[0].move.lan === move.lan)
    return example;
  const board = new Chess(move.after);
  const pv = ev && (ev.pvUci.length ? ev.pvUci : [ev.bestMove]);
  const reply = board.isGameOver() ? [] : pv ? exploreLine(move.after, pv) : [];
  if (!reply.length && !board.isGameOver()) {
    const legal = board.moves({ verbose: true });
    const forced = legal.find(m => m.san.endsWith('#')) ?? (legal.length === 1 ? legal[0] : undefined);
    if (forced) reply.push(forced);
  }
  return [{ move, note: example?.[0]?.note }, ...reply.map(move => ({ move }))];
}

export function playerScore(ev: EngineEval, side: 'b' | 'w', en: boolean) {
  const sign = side === 'w' ? 1 : -1;
  if (ev.mated) return ev.mated === side ? (en ? 'Mated' : 'Mat oldun') : (en ? 'Mate' : 'Mat');
  if (ev.mate !== undefined) {
    const n = Math.abs(ev.mate);
    return ev.mate * sign > 0 ? (en ? 'Mate in ' + n : n + ' hamlede mat')
      : (en ? 'Mated in ' + n : n + ' hamlede mat olursun');
  }
  if (ev.cp === undefined) return '—';
  return (sign * ev.cp / 100).toLocaleString(en ? 'en' : 'tr', {
    minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'exceptZero',
  });
}

export function compareMoves(a: EngineEval, b: EngineEval, side: 'b' | 'w', en: boolean) {
  if (a.cp === undefined || b.cp === undefined) return '';
  const gap = (side === 'w' ? 1 : -1) * (b.cp - a.cp);
  if (Math.abs(gap) < 40) return en
    ? 'The estimates are close. Your move may be playable. Compare the plans.'
    : 'Tahminler birbirine yakın. Hamlen de oynanabilir. İki planı karşılaştır.';
  if (gap < 0) return en
    ? 'The engine prefers your move at this depth. Compare how each line meets the opponent’s threat.'
    : 'Motor bu derinlikte senin hamleni tercih ediyor. İki yolun rakibin tehdidini nasıl karşıladığına bak.';
  return en
    ? 'The engine prefers the other move. Play the first reply on each board and compare the targets.'
    : 'Motor diğer hamleyi tercih ediyor. İki yolda da rakibin ilk yanıtını oynat ve hedefleri karşılaştır.';
}

export function stepNote(step: AnalysisStep, en: boolean) {
  if (step.note) return step.note;
  const m = step.move;
  const board = new Chess(m.after);
  if (board.isStalemate()) return en
    ? 'Stalemate. The king is safe, yet no piece can move. To win, leave one legal move until you can give mate.'
    : 'Pat. Şah tehdit altında değil ve oynayabilecek taş kalmadı. Kazanmak için mat vereceğin ana kadar rakibe bir hamle bırak.';
  if (board.isDrawByFiftyMoves()) return en
    ? 'Fifty moves without a pawn move or capture. A draw can be claimed.'
    : 'Piyon sürülmeden ve taş alınmadan 50 hamle geçti. Beraberlik talep edilebilir.';
  if (board.isGameOver()) return exploreNote(m, en);
  const piece = {p:['piyon','pawn'], n:['at','knight'], b:['fil','bishop'], r:['kale','rook'], q:['vezir','queen'], k:['şah','king']};
  const capture = m.captured && piece[m.captured][en ? 1 : 0];
  const detail = capture ? (en ? 'A ' + capture + ' falls after ' + m.san + '. ' : m.san + ' ile ' + capture + ' alındı. ') : '';
  return detail + exploreNote(m, en);
}
