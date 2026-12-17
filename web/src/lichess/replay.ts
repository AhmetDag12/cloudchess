import { Chess, type Square } from 'chess.js';

export interface LichessReplayResult {
  initialFen: string;
  startTurn: 'w' | 'b';
  fens: string[];
  sanMoves: string[];
  lastMoves: Array<[string, string] | undefined>;
  currentFen: string;
  pgn: string;
  turn: 'w' | 'b';
  inCheck: boolean;
  invalidCount: number;
  invalidInitialFen: boolean;
}

export interface OptimisticLichessMove {
  basePly: number;
  uci: string;
}

const CASTLE_ROOK_MAP: Record<string, Record<string, string>> = {
  e1: { h1: 'g1', a1: 'c1' },
  e8: { h8: 'g8', a8: 'c8' },
};

// Keep the source separate from the public replay. Only exact prefix extensions
// are reusable. Takebacks, changed start positions and invalid feeds rebuild.
const replaySources = new WeakMap<LichessReplayResult, { start: string; moves: string }>();

export function replayLichessMoves(
  initialFen: string | undefined,
  uciMoves: string,
  previous?: LichessReplayResult
): LichessReplayResult {
  const cleanInitial =
    initialFen && initialFen !== 'startpos' ? initialFen.trim() : '';

  let chess: Chess;
  let invalidInitialFen = false;
  const trimmed = uciMoves ? uciMoves.trim() : '';
  const source = previous && replaySources.get(previous);
  const prior = previous && source && source.start === cleanInitial &&
    trimmed.startsWith(source.moves + ' ') ? previous : undefined;
  if (prior) {
    chess = new Chess(prior.currentFen);
  } else if (cleanInitial) {
    try {
      chess = new Chess(cleanInitial);
    } catch {
      chess = new Chess();
      invalidInitialFen = true;
    }
  } else {
    chess = new Chess();
  }

  const startFen = prior?.initialFen ?? chess.fen();
  const startTurn = prior?.startTurn ?? chess.turn();
  const fens = prior ? prior.fens.slice() : [startFen];
  const sanMoves: string[] = prior ? prior.sanMoves.slice() : [];
  const lastMoves: LichessReplayResult['lastMoves'] = prior ? prior.lastMoves.slice() : [undefined];
  let invalidCount = 0;

  const pending = prior && source ? trimmed.slice(source.moves.length).trim() : trimmed;
  if (pending && !invalidInitialFen) {
    const tokens = pending.split(/\s+/);
    for (const uci of tokens) {
      if (!uci) continue;
      const match = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/i.exec(uci);
      if (!match) {
        invalidCount += 1;
        break;
      }

      const from = match[1].toLowerCase();
      const to = match[2].toLowerCase();
      const promo = match[3]?.toLowerCase() as 'q' | 'r' | 'b' | 'n' | undefined;

      let moved = null;
      try {
        moved = chess.move({ from, to, ...(promo ? { promotion: promo } : {}) });
      } catch {
        moved = null;
      }

      if (!moved && !promo && CASTLE_ROOK_MAP[from]?.[to]) {
        const king = chess.get(from as Square);
        const rook = chess.get(to as Square);
        if (king?.type === 'k' && rook?.type === 'r' && king.color === rook.color) {
          const mappedTo = CASTLE_ROOK_MAP[from][to];
          try {
            moved = chess.move({ from, to: mappedTo });
          } catch {
            moved = null;
          }
        }
      }

      if (!moved) {
        invalidCount += 1;
        break;
      }

      fens.push(moved.after);
      sanMoves.push(moved.san);
      lastMoves.push([moved.from, moved.to]);
    }
  }

  const priorUsed = Boolean(prior);
  const result: LichessReplayResult = {
    initialFen: startFen,
    startTurn,
    fens,
    sanMoves,
    lastMoves,
    currentFen: chess.fen(),
    // The live board only needs positions. Serialize move text on export.
    get pgn(): string {
      return priorUsed ? replayLichessMoves(initialFen, trimmed).pgn : chess.pgn();
    },
    turn: chess.turn() as 'w' | 'b',
    inCheck: chess.inCheck(),
    invalidCount,
    invalidInitialFen,
  };
  if (!invalidCount && !invalidInitialFen) replaySources.set(result, { start: cleanInitial, moves: trimmed });
  return result;
}

export function isLichessGameOver(status: string | undefined): boolean {
  return Boolean(status && status !== 'created' && status !== 'started');
}

export function resolveEffectiveLichessMoves(
  serverMoves: string,
  serverPlyCount: number,
  status: string | undefined,
  pending: OptimisticLichessMove | null
): string {
  const base = serverMoves ? serverMoves.trim() : '';
  if (!pending || isLichessGameOver(status) || serverPlyCount !== pending.basePly) {
    return base;
  }
  return base ? `${base} ${pending.uci}` : pending.uci;
}

export function tryApplyLichessUciMove(
  initialFen: string | undefined,
  currentServerMoves: string,
  uci: string
): { ok: true; nextMoves: string; replay: LichessReplayResult } | { ok: false } {
  const baseStr = currentServerMoves ? currentServerMoves.trim() : '';
  const base = replayLichessMoves(initialFen, baseStr);
  if (base.invalidInitialFen || base.invalidCount > 0) {
    return { ok: false };
  }
  const cleanUci = uci.trim();
  const nextMoves = baseStr ? `${baseStr} ${cleanUci}` : cleanUci;
  const next = replayLichessMoves(initialFen, nextMoves);
  if (
    next.invalidInitialFen ||
    next.invalidCount > 0 ||
    next.sanMoves.length !== base.sanMoves.length + 1
  ) {
    return { ok: false };
  }
  return { ok: true, nextMoves, replay: next };
}

export function formatLichessStatus(
  status: string,
  winner: 'white' | 'black' | undefined,
  lang: 'tr' | 'en'
): { headline: string; pgnResult: '1-0' | '0-1' | '1/2-1/2' | '*' } {
  const pgnResult: '1-0' | '0-1' | '1/2-1/2' | '*' =
    winner === 'white'
      ? '1-0'
      : winner === 'black'
        ? '0-1'
        : status === 'stalemate' || status === 'draw'
          ? '1/2-1/2'
          : '*';

  const winText =
    lang === 'en'
      ? winner === 'white'
        ? 'White wins'
        : winner === 'black'
          ? 'Black wins'
          : 'Game ended'
      : winner === 'white'
        ? 'Beyaz kazandı'
        : winner === 'black'
          ? 'Siyah kazandı'
          : 'Oyun sona erdi';

  switch (status) {
    case 'created':
    case 'started':
      return {
        headline: lang === 'en' ? 'Game in progress' : 'Oyun devam ediyor',
        pgnResult: '*',
      };
    case 'mate':
      return {
        headline: lang === 'en' ? `Checkmate • ${winText}` : `Şah Mat • ${winText}`,
        pgnResult,
      };
    case 'resign':
      return {
        headline: lang === 'en' ? `Resignation • ${winText}` : `Terk • ${winText}`,
        pgnResult,
      };
    case 'outoftime':
    case 'timeout':
      return {
        headline: lang === 'en' ? `Time out • ${winText}` : `Süre doldu • ${winText}`,
        pgnResult,
      };
    case 'stalemate':
      return {
        headline: lang === 'en' ? 'Stalemate • Draw' : 'Pat • Berabere',
        pgnResult: '1/2-1/2',
      };
    case 'draw':
      return {
        headline: lang === 'en' ? 'Draw' : 'Berabere',
        pgnResult: '1/2-1/2',
      };
    case 'aborted':
      return {
        headline: lang === 'en' ? 'Game aborted' : 'Oyun iptal edildi',
        pgnResult: '*',
      };
    case 'noStart':
      return {
        headline: lang === 'en' ? 'Not started • Aborted' : 'Başlamadı • İptal edildi',
        pgnResult: '*',
      };
    case 'cheat':
      return {
        headline: lang === 'en' ? `Fair Play decision • ${winText}` : `Adil Oyun kararı • ${winText}`,
        pgnResult,
      };
    case 'variantEnd':
      return {
        headline: lang === 'en' ? `Variant end • ${winText}` : `Varyant sonu • ${winText}`,
        pgnResult,
      };
    default:
      return {
        headline: winText,
        pgnResult,
      };
  }
}

export function buildLichessAnalysisPgn(opts: {
  pgn?: string;
  moves?: string;
  initialFen?: string;
  whiteName: string;
  blackName: string;
  result: string;
  gameId?: string;
}): string {
  if (opts.pgn && opts.pgn.trim()) {
    try {
      const check = new Chess();
      check.loadPgn(opts.pgn);
      if (check.history().length > 0) {
        return opts.pgn.trim();
      }
    } catch {
      // Fallback below
    }
  }

  // Exports use SAN. Board streams use UCI, including king-to-rook castling.
  const moves = opts.moves?.trim() || '';
  const position = opts.initialFen && opts.initialFen !== 'startpos' ? opts.initialFen : undefined;
  let game: Chess;
  try { game = new Chess(position); } catch { return ''; }
  if (/^[a-h][1-8][a-h][1-8][qrbn]?(?:\s|$)/i.test(moves)) {
    const replay = replayLichessMoves(position, moves);
    if (replay.invalidCount || replay.invalidInitialFen) return '';
    for (const san of replay.sanMoves) game.move(san);
  } else if (moves) {
    try {
      for (const san of moves.split(/\s+/)) game.move(san);
    } catch {
      return '';
    }
  }
  const name = (text: string) => text.replace(/["\\\r\n]/g, ' ').trim() || '?';
  const gameId = opts.gameId?.match(/^([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?$/)?.[1];
  game.setHeader('Event', 'Lichess Game');
  game.setHeader('Site', gameId ? 'https://lichess.org/' + gameId : 'https://lichess.org');
  game.setHeader('White', name(opts.whiteName));
  game.setHeader('Black', name(opts.blackName));
  game.setHeader('Result', opts.result || '*');
  return game.pgn();
}
