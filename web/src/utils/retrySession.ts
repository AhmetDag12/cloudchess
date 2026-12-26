import { Chess } from 'chess.js';

type Result = 'first' | 'assisted' | 'skipped';
type Card = { fenBefore: string; bestMoveUci: string; line?: {lan:string}[] };
export interface RetrySession {
  deck: string;
  queue: number[];
  results: Result[];
  assisted: boolean;
  solved: boolean;
  step: number;
}

// A change in the position or the saved engine move invalidates old card indices.
export function deckId(cards: Card[]) {
  let hash = 2166136261;
  for (const card of cards) {
    for (const c of card.fenBefore + '/' + card.bestMoveUci + (card.line?.slice(1).map(m=>m.lan).join('') ?? '') + '|') {
      hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    }
  }
  return cards.length + '-' + (hash >>> 0).toString(36);
}

export function retryRound(cards: Card[], raw?: string | null): RetrySession {
  const deck = deckId(cards);
  if (raw) {
    try {
      const state = JSON.parse(raw);
      const {queue, results, assisted, solved} = state;
      state.step ??= 0;
      if (state.deck === deck && Array.isArray(queue) && queue.length > 0 &&
          queue.length <= cards.length && new Set(queue).size === queue.length &&
          queue.every(n=>Number.isInteger(n) && n>=0 && n<cards.length) &&
          Array.isArray(results) && results.length <= queue.length &&
          results.every(r=>['first','assisted','skipped'].includes(r)) &&
          Number.isInteger(state.step) && state.step >= 0 &&
          (state.step === 0 || state.step*2 < (cards[queue[results.length]]?.line?.length ?? 0)) &&
          typeof assisted === 'boolean' && typeof solved === 'boolean' &&
          (results.length < queue.length || (!solved && !assisted))) return state;
    } catch { /* Ignore incomplete local data. */ }
  }
  return { deck, queue:cards.map((_,i)=>i), results:[], assisted:false, solved:false,step:0 };
}

export function updateRound(state: RetrySession, action:'advance'|'help'|'solve'|'next'|'repeat'): RetrySession {
  const {queue,results,assisted,solved} = state;
  if (results.length === queue.length) {
    if (action !== 'repeat') return state;
    const missed = queue.filter((_,i)=>results[i] !== 'first');
    return missed.length ? {...state,queue:missed,results:[]} : state;
  }
  if (action === 'next') {
    const result: Result = solved ? assisted ? 'assisted' : 'first' : 'skipped';
    return {...state,results:[...results,result],solved:false,step:0,assisted:false};
  }
  if (solved || action === 'repeat') return state;
  if (action === 'advance') return {...state,step:state.step+1};
  return action === 'solve' ? {...state,solved:true} : {...state,assisted:true};
}

export type RetryAttemptOutcome =
  | { outcome: 'invalid' }
  | { outcome: 'wrong'; san: string }
  | { outcome: 'good_alt'; san: string }
  | { outcome: 'advance'; san: string; fenAfter: string; from: string; to: string }
  | {
      outcome: 'solved';
      san: string;
      fenAfter: string;
      from: string;
      to: string;
      alternateMate: boolean;
    };

export function evaluateRetryAttempt(
  fen: string,
  uci: string,
  targetLan: string,
  hasNextUserMove: boolean,
  opts?: { best2Uci?: string; best2CpDiff?: number }
): RetryAttemptOutcome {
  try {
    const board = new Chess(fen);
    const move = board.move(uci);
    if (!move) return { outcome: 'invalid' };
    const exact = move.lan === targetLan;
    const altMate = !exact && board.isCheckmate();
    if (exact || altMate) {
      if (altMate || !hasNextUserMove) {
        return {
          outcome: 'solved',
          san: move.san,
          fenAfter: move.after,
          from: move.from,
          to: move.to,
          alternateMate: altMate,
        };
      }
      return {
        outcome: 'advance',
        san: move.san,
        fenAfter: move.after,
        from: move.from,
        to: move.to,
      };
    }
    if (
      opts?.best2Uci &&
      move.lan === opts.best2Uci &&
      (opts.best2CpDiff === undefined || opts.best2CpDiff <= 50)
    ) {
      return { outcome: 'good_alt', san: move.san };
    }
    return { outcome: 'wrong', san: move.san };
  } catch {
    return { outcome: 'invalid' };
  }
}

