import { Chess, type PieceSymbol, type Square } from 'chess.js';
import type { MoveClass } from './analyzer.ts';
import { evalToEP, type NormalizedEval } from './moveClassifier.ts';

export type MistakeMotif =
  | 'brilliantSacrifice'
  | 'indirectSacrifice'
  | 'underpromotion'
  | 'greatMove'
  | 'missedMate'
  | 'backRankMate'
  | 'allowsMate'
  | 'fork'
  | 'pin'
  | 'skewer'
  | 'hangingPiece'
  | 'trappedPiece'
  | 'missedTactic'
  | 'endgameTechnique'
  | 'kingSafety'
  | 'development'
  | 'doubledPawns'
  | 'positional';

export interface MoveExplanation {
  motif: MistakeMotif;
  puzzleTheme: string;
  textTr: string;
  textEn: string;
  refutationUci?: string;
  refutationSan?: string;
  targetSquares?: string[];
}

export interface ExplainMistakeInput {
  fenBefore: string;
  fenAfter: string;
  playedUci: string;
  playedSan: string;
  color: 'w' | 'b';
  bestMoveUci: string;
  bestMoveSan: string;
  beforePvUci: string[];
  afterPvUci: string[];
  best1: NormalizedEval;
  best2?: NormalizedEval;
  best2San?: string;
  played: NormalizedEval;
  classification: MoveClass;
  seeLossOnTarget: number;
  wasTrapped: boolean;
  losesMaterialAlongPV: boolean;
  matBefore: number;
  matBest1PV: number;
  matPlayedPV: number;
  directSacrifice?: boolean;
  indirectSacrifice?: boolean;
  sacrificedSquare?: string;
  isPromotion?: boolean;
  isQueenPromotion?: boolean;
}

const PIECE_VAL: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

const PIECE_NAME_TR: Record<PieceSymbol, string> = {
  p: 'piyonunu',
  n: 'atını',
  b: 'filini',
  r: 'kaleni',
  q: 'vezirini',
  k: 'şahını',
};

const PIECE_NAME_EN: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const PIECE_NOM_TR: Record<PieceSymbol, string> = {
  p: 'piyon',
  n: 'at',
  b: 'fil',
  r: 'kale',
  q: 'vezir',
  k: 'şah',
};

const PIECE_NOM_EN: Record<PieceSymbol, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const FILES = 'abcdefgh';

function sqToCoords(sq: string): { f: number; r: number } | null {
  if (sq.length < 2) return null;
  const f = FILES.indexOf(sq[0]);
  const r = Number(sq[1]) - 1;
  if (f < 0 || f > 7 || r < 0 || r > 7 || Number.isNaN(r)) return null;
  return { f, r };
}

function coordsToSq(f: number, r: number): Square | null {
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  return `${FILES[f]}${r + 1}` as Square;
}

function uciToSanSafe(fen: string, uci?: string): string {
  if (!uci || uci.length < 4) return '';
  try {
    const c = new Chess(fen);
    const m = c.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      ...(uci[4] ? { promotion: uci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
    });
    return m ? m.san : '';
  } catch {
    return '';
  }
}

function countNonKingPieces(fen: string): number {
  const board = fen.split(' ')[0] || '';
  let n = 0;
  for (const ch of board) {
    if (/[pnbrqPNBRQ]/.test(ch)) n++;
  }
  return n;
}

function getSliderDirs(piece: PieceSymbol): Array<[number, number]> {
  if (piece === 'b') {
    return [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
  }
  if (piece === 'r') {
    return [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
  }
  if (piece === 'q') {
    return [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
  }
  return [];
}

function getAttackedSquaresByPiece(
  chess: Chess,
  fromSq: Square,
  piece: PieceSymbol,
  attackerColor: 'w' | 'b'
): Square[] {
  const origin = sqToCoords(fromSq);
  if (!origin) return [];
  const targets: Square[] = [];

  if (piece === 'p') {
    const dir = attackerColor === 'w' ? 1 : -1;
    for (const df of [-1, 1]) {
      const sq = coordsToSq(origin.f + df, origin.r + dir);
      if (sq) targets.push(sq);
    }
    return targets;
  }

  if (piece === 'n') {
    const steps = [
      [1, 2],
      [2, 1],
      [2, -1],
      [1, -2],
      [-1, -2],
      [-2, -1],
      [-2, 1],
      [-1, 2],
    ];
    for (const [df, dr] of steps) {
      const sq = coordsToSq(origin.f + df, origin.r + dr);
      if (sq) targets.push(sq);
    }
    return targets;
  }

  if (piece === 'k') {
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (df === 0 && dr === 0) continue;
        const sq = coordsToSq(origin.f + df, origin.r + dr);
        if (sq) targets.push(sq);
      }
    }
    return targets;
  }

  const dirs = getSliderDirs(piece);
  for (const [df, dr] of dirs) {
    let f = origin.f + df;
    let r = origin.r + dr;
    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const sq = coordsToSq(f, r)!;
      targets.push(sq);
      if (chess.get(sq)) break;
      f += df;
      r += dr;
    }
  }
  return targets;
}

function localSeeScore(chess: Chess, target: Square, depth = 0): number {
  if (depth >= 10) return 0;
  const captures = chess
    .moves({ verbose: true })
    .filter((m) => m.to === target && Boolean(m.captured) && !m.flags.includes('e'));
  if (captures.length === 0) return 0;
  captures.sort((a, b) => PIECE_VAL[a.piece] - PIECE_VAL[b.piece]);
  const best = captures[0];
  if (!best.captured) return 0;
  const gain =
    PIECE_VAL[best.captured] + (best.promotion ? PIECE_VAL[best.promotion] - PIECE_VAL.p : 0);
  chess.move(best);
  const reply = localSeeScore(chess, target, depth + 1);
  chess.undo();
  return Math.max(0, gain - reply);
}

function findKingSquare(chess: Chess, color: 'w' | 'b'): Square | null {
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq && sq.color === color && sq.type === 'k') {
        return sq.square;
      }
    }
  }
  return null;
}

function isBackRankMatePosition(chessAtMate: Chess, victimColor: 'w' | 'b'): Square | null {
  const kingSq = findKingSquare(chessAtMate, victimColor);
  if (!kingSq) return null;
  const backRank = victimColor === 'w' ? '1' : '8';
  const shieldRank = victimColor === 'w' ? '2' : '7';
  if (kingSq[1] !== backRank) return null;

  const coords = sqToCoords(kingSq);
  if (!coords) return null;

  let ownShieldCount = 0;
  for (const df of [-1, 0, 1]) {
    const frontSq = coordsToSq(coords.f + df, Number(shieldRank) - 1);
    if (!frontSq) continue;
    const p = chessAtMate.get(frontSq);
    if (p && p.color === victimColor && p.type === 'p') {
      ownShieldCount++;
    }
  }
  if (ownShieldCount < 2) return null;

  const attackers = chessAtMate.attackers(kingSq, victimColor === 'w' ? 'b' : 'w');
  const mateAlongBackRank = attackers.some((sq) => sq[1] === backRank);
  return mateAlongBackRank ? kingSq : null;
}

export function explainMistake(input: ExplainMistakeInput): MoveExplanation | undefined {
  const destSq = input.playedUci.length >= 4 ? input.playedUci.slice(2, 4) : '';

  if (input.classification === 'Brilliant') {
    const continuationUci = input.afterPvUci[0] || undefined;
    const continuationSan = continuationUci ? uciToSanSafe(input.fenAfter, continuationUci) : '';
    const mateSuffixTr =
      input.played.mate !== undefined && input.played.mate > 0
        ? ` ${input.played.mate} hamlede zorunlu mata gider.`
        : '';
    const mateSuffixEn =
      input.played.mate !== undefined && input.played.mate > 0
        ? ` It forces mate in ${input.played.mate}.`
        : '';

    if (input.isPromotion && !input.isQueenPromotion) {
      const promoPiece = (input.playedUci[4] || 'n') as PieceSymbol;
      const trName = PIECE_NOM_TR[promoPiece] || 'taş';
      const enName = PIECE_NOM_EN[promoPiece] || 'piece';
      return {
        motif: 'underpromotion',
        puzzleTheme: 'underPromotion',
        textTr: `${input.playedSan} taktik alt terfisi! Vezir yerine ${trName} seçmek bu konumdaki üstün çözümdü.${mateSuffixTr}`,
        textEn: `Tactical underpromotion with ${input.playedSan}! Promoting to a ${enName} instead of a queen is the strongest choice.${mateSuffixEn}`,
        ...(continuationUci ? { refutationUci: continuationUci } : {}),
        ...(continuationSan ? { refutationSan: continuationSan } : {}),
        ...(destSq ? { targetSquares: [destSq] } : {}),
      };
    }

    if (input.indirectSacrifice && input.sacrificedSquare) {
      let pieceType: PieceSymbol | undefined;
      try {
        pieceType = new Chess(input.fenAfter).get(input.sacrificedSquare as Square)?.type;
      } catch {
        pieceType = undefined;
      }
      const trPiece = pieceType ? PIECE_NAME_TR[pieceType] : 'taşını';
      const enPiece = pieceType ? PIECE_NAME_EN[pieceType] : 'piece';
      return {
        motif: 'indirectSacrifice',
        puzzleTheme: 'sacrifice',
        textTr: `${input.playedSan} ile ${input.sacrificedSquare} karesindeki ${trPiece} rakibin alışına açık bırakarak güçlü bir karşı saldırı başlattın.${mateSuffixTr}`,
        textEn: `With ${input.playedSan}, you left your ${enPiece} on ${input.sacrificedSquare} open to capture to launch a decisive counterattack.${mateSuffixEn}`,
        ...(continuationUci ? { refutationUci: continuationUci } : {}),
        ...(continuationSan ? { refutationSan: continuationSan } : {}),
        targetSquares: [input.sacrificedSquare],
      };
    }

    let movedPiece: PieceSymbol | undefined;
    try {
      movedPiece = destSq ? new Chess(input.fenAfter).get(destSq as Square)?.type : undefined;
    } catch {
      movedPiece = undefined;
    }
    const trPiece = movedPiece ? PIECE_NAME_TR[movedPiece] : 'taşını';
    const enPiece = movedPiece ? PIECE_NAME_EN[movedPiece] : 'piece';
    return {
      motif: 'brilliantSacrifice',
      puzzleTheme: 'sacrifice',
      textTr: destSq
        ? `${input.playedSan} ile ${destSq} karesinde ${trPiece} bilerek feda ettin.${mateSuffixTr}`
        : `${input.playedSan} gerçek bir taş fedasıyla güçlü bir inisiyatif kuruyor.${mateSuffixTr}`,
      textEn: destSq
        ? `${input.playedSan} boldly sacrifices the ${enPiece} on ${destSq}.${mateSuffixEn}`
        : `${input.playedSan} finds a strong piece sacrifice.${mateSuffixEn}`,
      ...(continuationUci ? { refutationUci: continuationUci } : {}),
      ...(continuationSan ? { refutationSan: continuationSan } : {}),
      ...(destSq ? { targetSquares: [destSq] } : {}),
    };
  }

  if (input.classification === 'Great') {
    const continuationUci = input.afterPvUci?.[0] || undefined;
    const continuationSan = continuationUci ? uciToSanSafe(input.fenAfter, continuationUci) : '';
    const isSave =
      input.best2 !== undefined &&
      evalToEP(input.best2) < 0.35 &&
      evalToEP(input.played) >= 0.42;
    const altTr = input.best2San ? ` (${input.best2San} belirgin dezavantaj veriyordu)` : '';
    const altEn = input.best2San ? ` (${input.best2San} gave away a clear edge)` : '';
    return {
      motif: 'greatMove',
      puzzleTheme: isSave ? 'defensiveMove' : 'crushing',
      textTr: isSave
        ? `${input.playedSan} konumu kurtaran tek güçlü savunma hamlesiydi${altTr}.`
        : `${input.playedSan} diğer seçeneklerden açık ara üstün olan tek hamleydi${altTr}.`,
      textEn: isSave
        ? `${input.playedSan} was the only strong defensive move keeping the position intact${altEn}.`
        : `${input.playedSan} was the standout move, far stronger than alternatives${altEn}.`,
      ...(continuationUci ? { refutationUci: continuationUci } : {}),
      ...(continuationSan ? { refutationSan: continuationSan } : {}),
      ...(destSq ? { targetSquares: [destSq] } : {}),
    };
  }

  if (
    input.classification !== 'Inaccuracy' &&
    input.classification !== 'Mistake' &&
    input.classification !== 'Blunder' &&
    input.classification !== 'Miss'
  ) {
    return undefined;
  }

  const refutationUci = input.afterPvUci?.[0] || undefined;
  const refutationSan = refutationUci ? uciToSanSafe(input.fenAfter, refutationUci) : '';
  const refPrefixTr = refutationSan ? `Rakip ${refutationSan} ile` : 'Rakip';
  const refPrefixEn = refutationSan ? `With ${refutationSan}, opponent` : 'Opponent';
  const oppColor: 'w' | 'b' = input.color === 'w' ? 'b' : 'w';

  // 0. Kazanc konumda pat gafi
  try {
    const afterBoard = new Chess(input.fenAfter);
    if (afterBoard.isStalemate() && evalToEP(input.best1) >= 0.7) {
      const bestLabel = input.bestMoveSan || input.bestMoveUci;
      return {
        motif: 'endgameTechnique',
        puzzleTheme: 'endgame',
        textTr: bestLabel
          ? `${input.playedSan} kazanç konumda pat verdi — ${bestLabel} kazancı koruyordu.`
          : `${input.playedSan} kazanç konumda pat verdi.`,
        textEn: bestLabel
          ? `${input.playedSan} threw away a win into stalemate — ${bestLabel} kept the win.`
          : `${input.playedSan} threw away a winning position into stalemate.`,
        ...(input.bestMoveUci.length >= 4 ? { targetSquares: [input.bestMoveUci.slice(2, 4)] } : {}),
      };
    }
  } catch {
    // ignore
  }

  // 1. Kacirilan zorunlu mat
  if (
    input.best1.mate !== undefined &&
    input.best1.mate > 0 &&
    (input.played.mate === undefined || input.played.mate <= 0)
  ) {
    const mateMoves = Math.max(1, Math.abs(input.best1.mate));
    const bestLabel = input.bestMoveSan || input.bestMoveUci;
    return {
      motif: 'missedMate',
      puzzleTheme: 'mate',
      textTr: bestLabel
        ? `${bestLabel} ile ${mateMoves} hamlede zorunlu mat fırsatını kaçırdın.`
        : `${mateMoves} hamlede zorunlu mat fırsatını kaçırdın.`,
      textEn: bestLabel
        ? `You missed a forced mate in ${mateMoves} with ${bestLabel}.`
        : `You missed a forced mate in ${mateMoves}.`,
      ...(refutationUci ? { refutationUci } : {}),
      ...(refutationSan ? { refutationSan } : {}),
      ...(input.bestMoveUci.length >= 4 ? { targetSquares: [input.bestMoveUci.slice(2, 4)] } : {}),
    };
  }

  // 2. Arka sira mati veya zorunlu mata izin verme
  if (
    input.played.mate !== undefined &&
    input.played.mate < 0 &&
    (input.best1.mate === undefined || input.best1.mate > input.played.mate)
  ) {
    const mateIn = Math.max(1, Math.abs(input.played.mate));
    let mateChess: Chess | null = null;
    try {
      const c = new Chess(input.fenAfter);
      for (const u of input.afterPvUci.slice(0, 8)) {
        if (u.length < 4) break;
        const m = c.move({
          from: u.slice(0, 2),
          to: u.slice(2, 4),
          ...(u[4] ? { promotion: u[4] as 'q' | 'r' | 'b' | 'n' } : {}),
        });
        if (!m) break;
        if (c.isCheckmate()) {
          mateChess = c;
          break;
        }
      }
    } catch {
      // yoksay
    }

    const backRankSq =
      mateChess && mateChess.turn() === input.color
        ? isBackRankMatePosition(mateChess, input.color)
        : null;
    if (backRankSq) {
      return {
        motif: 'backRankMate',
        puzzleTheme: 'backRankMate',
        textTr: `${refPrefixTr} arka sırada mat ağını kurabiliyor (${mateIn} hamlede mat).`,
        textEn: `${refPrefixEn} threatens a back-rank checkmate (mate in ${mateIn}).`,
        ...(refutationUci ? { refutationUci } : {}),
        ...(refutationSan ? { refutationSan } : {}),
        targetSquares: [backRankSq],
      };
    }

    const fallbackKing = (() => {
      try {
        return findKingSquare(new Chess(input.fenAfter), input.color);
      } catch {
        return null;
      }
    })();
    return {
      motif: 'allowsMate',
      puzzleTheme: 'mate',
      textTr: `${refPrefixTr} ${mateIn} hamlede mat veriyor.`,
      textEn: `${refPrefixEn} forces checkmate in ${mateIn}.`,
      ...(refutationUci ? { refutationUci } : {}),
      ...(refutationSan ? { refutationSan } : {}),
      ...(fallbackKing ? { targetSquares: [fallbackKing] } : {}),
    };
  }

  // 3 & 4. Catal, Acmaz ve Sis (afterPvUci[0] uygulandiginda)
  if (refutationUci && refutationUci.length >= 4) {
    try {
      const cAfterRef = new Chess(input.fenAfter);
      const refMove = cAfterRef.move({
        from: refutationUci.slice(0, 2),
        to: refutationUci.slice(2, 4),
        ...(refutationUci[4] ? { promotion: refutationUci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
      });
      if (refMove) {
        const destSq = refMove.to;
        const forkerVal = PIECE_VAL[refMove.piece];
        const attackersOnForker = cAfterRef.attackers(destSq, input.color);
        const defendersOfForker = cAfterRef.attackers(destSq, oppColor);
        const forkerEasilyTaken =
          !cAfterRef.inCheck() &&
          attackersOnForker.length > 0 &&
          (defendersOfForker.length === 0 ||
            attackersOnForker.some((sq) => {
              const ap = cAfterRef.get(sq);
              return ap && PIECE_VAL[ap.type] < forkerVal;
            }));
        const attackedSquares = getAttackedSquaresByPiece(
          cAfterRef,
          destSq,
          refMove.piece,
          oppColor
        );
        const valuableAttacked = attackedSquares
          .map((sq) => {
            const p = cAfterRef.get(sq);
            if (!p || p.color !== input.color || PIECE_VAL[p.type] < 3) return null;
            const isKing = p.type === 'k';
            const undef = !cAfterRef.isAttacked(sq, input.color);
            if (!isKing && !undef && PIECE_VAL[p.type] <= forkerVal) return null;
            return { sq, piece: p.type, val: PIECE_VAL[p.type] };
          })
          .filter((x): x is { sq: Square; piece: PieceSymbol; val: number } => x !== null)
          .sort((a, b) => b.val - a.val);

        if (!forkerEasilyTaken && valuableAttacked.length >= 2) {
          const [t1, t2] = valuableAttacked;
          return {
            motif: 'fork',
            puzzleTheme: 'fork',
            textTr: `${refPrefixTr} ${PIECE_NAME_TR[t1.piece]} ve ${PIECE_NAME_TR[t2.piece]} çatala alıyor.`,
            textEn: `${refPrefixEn} forks your ${PIECE_NAME_EN[t1.piece]} and ${PIECE_NAME_EN[t2.piece]}.`,
            refutationUci,
            ...(refutationSan ? { refutationSan } : {}),
            targetSquares: [t1.sq, t2.sq],
          };
        }

        // Slider pin / skewer kontrolu
        const dirs = getSliderDirs(refMove.piece);
        if (dirs.length > 0) {
          const origin = sqToCoords(destSq);
          if (origin) {
            let detectedPin: { frontSq: Square; front: PieceSymbol; backSq: Square; back: PieceSymbol } | null =
              null;
            for (const [df, dr] of dirs) {
              let f = origin.f + df;
              let r = origin.r + dr;
              let first: { sq: Square; piece: PieceSymbol; val: number } | null = null;
              while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
                const sq = coordsToSq(f, r)!;
                const occupant = cAfterRef.get(sq);
                if (occupant) {
                  if (occupant.color === oppColor) break;
                  const val = PIECE_VAL[occupant.type];
                  if (!first) {
                    first = { sq, piece: occupant.type, val };
                  } else {
                    if (first.val > val && val >= 3) {
                      return {
                        motif: 'skewer',
                        puzzleTheme: 'skewer',
                        textTr: `${refPrefixTr} ${PIECE_NOM_TR[first.piece]} ve ${PIECE_NOM_TR[occupant.type]} şişliyor.`,
                        textEn: `${refPrefixEn} skewers your ${PIECE_NAME_EN[first.piece]} against the ${PIECE_NAME_EN[occupant.type]}.`,
                        refutationUci,
                        ...(refutationSan ? { refutationSan } : {}),
                        targetSquares: [first.sq, sq],
                      };
                    }
                    if (!detectedPin && first.val < val && val >= 5) {
                      detectedPin = {
                        frontSq: first.sq,
                        front: first.piece,
                        backSq: sq,
                        back: occupant.type,
                      };
                    }
                    break;
                  }
                }
                f += df;
                r += dr;
              }
            }

            if (detectedPin) {
              return {
                motif: 'pin',
                puzzleTheme: 'pin',
                textTr: `${refPrefixTr} ${PIECE_NAME_TR[detectedPin.front]} ${PIECE_NOM_TR[detectedPin.back]} önüne açmaza alıyor.`,
                textEn: `${refPrefixEn} pins your ${PIECE_NAME_EN[detectedPin.front]} to your ${PIECE_NAME_EN[detectedPin.back]}.`,
                refutationUci,
                ...(refutationSan ? { refutationSan } : {}),
                targetSquares: [detectedPin.frontSq, detectedPin.backSq],
              };
            }
          }
        }
      }
    } catch {
      // yoksay
    }
  }

  // 5. Sikismis tas (hamle oncesi sikismis tasi korumasiz kareye surme)
  if (input.wasTrapped && input.playedUci.length >= 4) {
    const targetSq = input.playedUci.slice(2, 4);
    let movedPiece: PieceSymbol | undefined;
    try {
      movedPiece = new Chess(input.fenAfter).get(targetSq as Square)?.type;
    } catch {
      movedPiece = undefined;
    }
    return {
      motif: 'trappedPiece',
      puzzleTheme: 'trappedPiece',
      textTr: movedPiece
        ? `Sıkışan ${PIECE_NOM_TR[movedPiece]} güvenli bir kareye kaçamadı ve materyal kaybetti.`
        : 'Sıkışan taşın güvenli bir kareye çıkışı kalmadı.',
      textEn: movedPiece
        ? `Your trapped ${PIECE_NOM_EN[movedPiece]} had no safe square and lost material.`
        : 'Your trapped piece had no safe retreat.',
      ...(refutationUci ? { refutationUci } : {}),
      ...(refutationSan ? { refutationSan } : {}),
      targetSquares: [targetSq],
    };
  }

  // 6. Bosta tas birakma
  const playedDest = input.playedUci.slice(2, 4) as Square;
  if (input.seeLossOnTarget >= 2 && input.playedUci.length >= 4) {
    let movedPiece: PieceSymbol | undefined;
    try {
      movedPiece = new Chess(input.fenAfter).get(playedDest)?.type;
    } catch {
      movedPiece = undefined;
    }
    return {
      motif: 'hangingPiece',
      puzzleTheme: 'hangingPiece',
      textTr: movedPiece
        ? `${playedDest} karesinde ${PIECE_NAME_TR[movedPiece]} boşta bıraktın.`
        : `${playedDest} karesinde taşını boşta bıraktın.`,
      textEn: movedPiece
        ? `You left your ${PIECE_NAME_EN[movedPiece]} hanging on ${playedDest}.`
        : `You left a piece hanging on ${playedDest}.`,
      ...(refutationUci ? { refutationUci } : {}),
      ...(refutationSan ? { refutationSan } : {}),
      targetSquares: [playedDest],
    };
  }

  if (refutationUci && refutationUci.length >= 4) {
    try {
      const probeAfter = new Chess(input.fenAfter);
      const destSq = refutationUci.slice(2, 4) as Square;
      const seeGain = localSeeScore(new Chess(input.fenAfter), destSq);
      const refMove = probeAfter.move({
        from: refutationUci.slice(0, 2),
        to: destSq,
        ...(refutationUci[4] ? { promotion: refutationUci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
      });
      if (refMove?.captured) {
        const capVal = PIECE_VAL[refMove.captured];
        const undefended = !new Chess(input.fenAfter).isAttacked(destSq, input.color);
        if ((capVal >= 3 || (input.losesMaterialAlongPV && capVal >= 1)) && (undefended || seeGain >= 2)) {
          return {
            motif: 'hangingPiece',
            puzzleTheme: 'hangingPiece',
            textTr: `${refPrefixTr} ${destSq} karesindeki ${PIECE_NAME_TR[refMove.captured]} alabiliyor.`,
            textEn: `${refPrefixEn} captures your hanging ${PIECE_NAME_EN[refMove.captured]} on ${destSq}.`,
            refutationUci,
            ...(refutationSan ? { refutationSan } : {}),
            targetSquares: [destSq],
          };
        }
      }
    } catch {
      // yoksay
    }
  }

  // 7. Kacirilan taktik kazanc (beforePvUci[0] uzerinde catal, acarak sah, acmaz, sis taramasi)
  if (
    input.classification === 'Miss' ||
    (input.matBest1PV >= input.matBefore + 2 && input.matPlayedPV <= input.matBefore)
  ) {
    const bestLabel = input.bestMoveSan || input.bestMoveUci;
    const bestUci = input.beforePvUci[0] || input.bestMoveUci;
    if (bestUci && bestUci.length >= 4 && bestLabel) {
      try {
        const cBest = new Chess(input.fenBefore);
        const bm = cBest.move({
          from: bestUci.slice(0, 2),
          to: bestUci.slice(2, 4),
          ...(bestUci[4] ? { promotion: bestUci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
        });
        if (bm) {
          const bDest = bm.to;
          const bAtt = getAttackedSquaresByPiece(cBest, bDest, bm.piece, input.color);
          const bForkTargets = bAtt
            .map((sq) => {
              const p = cBest.get(sq);
              if (!p || p.color !== oppColor || PIECE_VAL[p.type] < 3) return null;
              const isKing = p.type === 'k';
              const undef = !cBest.isAttacked(sq, oppColor);
              if (!isKing && !undef && PIECE_VAL[p.type] <= PIECE_VAL[bm.piece]) return null;
              return { sq, piece: p.type, val: PIECE_VAL[p.type] };
            })
            .filter((x): x is { sq: Square; piece: PieceSymbol; val: number } => x !== null)
            .sort((a, b) => b.val - a.val);

          if (bForkTargets.length >= 2) {
            const [t1, t2] = bForkTargets;
            return {
              motif: 'fork',
              puzzleTheme: 'fork',
              textTr: `${bestLabel} ile rakibin ${PIECE_NAME_TR[t1.piece]} ve ${PIECE_NAME_TR[t2.piece]} çatala alabilirdin.`,
              textEn: `${bestLabel} would have forked the opponent's ${PIECE_NAME_EN[t1.piece]} and ${PIECE_NAME_EN[t2.piece]}.`,
              ...(refutationUci ? { refutationUci } : {}),
              ...(refutationSan ? { refutationSan } : {}),
              targetSquares: [t1.sq, t2.sq],
            };
          }

          if (cBest.inCheck()) {
            const oppKingSq = findKingSquare(cBest, oppColor);
            if (oppKingSq && !bAtt.includes(oppKingSq)) {
              return {
                motif: 'missedTactic',
                puzzleTheme: 'discoveredCheck',
                textTr: `${bestLabel} ile güçlü bir açarak şah fırsatını kaçırdın.`,
                textEn: `You missed a strong discovered check with ${bestLabel}.`,
                ...(refutationUci ? { refutationUci } : {}),
                ...(refutationSan ? { refutationSan } : {}),
                targetSquares: [bDest, oppKingSq],
              };
            }
          }

          const bDirs = getSliderDirs(bm.piece);
          if (bDirs.length > 0) {
            const orig = sqToCoords(bDest);
            if (orig) {
              for (const [df, dr] of bDirs) {
                let f = orig.f + df;
                let r = orig.r + dr;
                let first: { sq: Square; piece: PieceSymbol; val: number } | null = null;
                while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
                  const sq = coordsToSq(f, r)!;
                  const occ = cBest.get(sq);
                  if (occ) {
                    if (occ.color === input.color) break;
                    const val = PIECE_VAL[occ.type];
                    if (!first) first = { sq, piece: occ.type, val };
                    else {
                      if (first.val > val && val >= 3) {
                        return {
                          motif: 'skewer',
                          puzzleTheme: 'skewer',
                          textTr: `${bestLabel} ile rakibin ${PIECE_NOM_TR[first.piece]} ve ${PIECE_NOM_TR[occ.type]} şişleyebilirdin.`,
                          textEn: `${bestLabel} would have skewered the ${PIECE_NAME_EN[first.piece]} and ${PIECE_NAME_EN[occ.type]}.`,
                          ...(refutationUci ? { refutationUci } : {}),
                          ...(refutationSan ? { refutationSan } : {}),
                          targetSquares: [first.sq, sq],
                        };
                      }
                      if (first.val < val && val >= 5) {
                        return {
                          motif: 'pin',
                          puzzleTheme: 'pin',
                          textTr: `${bestLabel} ile rakibin ${PIECE_NAME_TR[first.piece]} ${PIECE_NOM_TR[occ.type]} önüne açmaza alabilirdin.`,
                          textEn: `${bestLabel} would have pinned the ${PIECE_NAME_EN[first.piece]} to the ${PIECE_NAME_EN[occ.type]}.`,
                          ...(refutationUci ? { refutationUci } : {}),
                          ...(refutationSan ? { refutationSan } : {}),
                          targetSquares: [first.sq, sq],
                        };
                      }
                      break;
                    }
                  }
                  f += df;
                  r += dr;
                }
              }
            }
          }
        }
      } catch {
        // yoksay
      }
    }
    return {
      motif: 'missedTactic',
      puzzleTheme: 'short',
      textTr: bestLabel
        ? `${bestLabel} hamlesi ile önemli bir taktik kazancı kaçırdın.`
        : 'Konumda önemli bir taktik kazancı kaçırdın.',
      textEn: bestLabel
        ? `You missed a concrete tactical win with ${bestLabel}.`
        : 'You missed a concrete tactical win in the position.',
      ...(refutationUci ? { refutationUci } : {}),
      ...(refutationSan ? { refutationSan } : {}),
      ...(input.bestMoveUci.length >= 4 ? { targetSquares: [input.bestMoveUci.slice(2, 4)] } : {}),
    };
  }

  // 8. Oyun sonu teknigi
  if (countNonKingPieces(input.fenBefore) <= 10) {
    const bestLabel = input.bestMoveSan || input.bestMoveUci;
    return {
      motif: 'endgameTechnique',
      puzzleTheme: 'endgame',
      textTr: bestLabel
        ? `Oyunsonunda kritik teknik hata — en iyisi ${bestLabel} idi.`
        : 'Oyunsonunda kritik bir teknik hata yapıldı.',
      textEn: bestLabel
        ? `Critical endgame technique inaccuracy — ${bestLabel} kept the edge.`
        : 'Critical endgame technique error in this simplified position.',
      ...(refutationUci ? { refutationUci } : {}),
      ...(refutationSan ? { refutationSan } : {}),
    };
  }

  // 9. Pozisyonel zayiflama
  const bestLabel = input.bestMoveSan || input.bestMoveUci;
  // Describe observable differences only after checking concrete tactical motifs.
  if (bestLabel) {
    const before = new Chess(input.fenBefore);
    const after = new Chess(input.fenAfter);
    const from = input.playedUci.slice(0,2) as Square;
    const to = input.playedUci.slice(2,4) as Square;
    const moved = before.get(from);
    const bestPiece = before.get(input.bestMoveUci.slice(0,2) as Square);
    if (/^O-O/.test(input.bestMoveSan) && !/^O-O/.test(input.playedSan)) {
      return {
        motif:'kingSafety', puzzleTheme:'defensiveMove',
        textTr:`${bestLabel} ile şahını merkezden çıkarabilirdin. ${input.playedSan} sonrası merkezin açılması hangi şah çekişlerine izin verir?`,
        textEn:`${bestLabel} would move the king away from the center. After ${input.playedSan}, what checks become possible if the center opens?`,
        refutationUci, refutationSan,
      };
    }
    if (moved?.type === 'q' && before.moveNumber() <= 10 && bestPiece &&
        ['b','n'].includes(bestPiece.type) && input.bestMoveUci[1] === (input.color==='w'?'1':'8')) {
      return {
        motif:'development', puzzleTheme:'opening',
        textTr:`Veziri oynadın. ${bestLabel} ile arka sıradaki bir taşı geliştirmeyi karşılaştır. Rakip vezirine saldırarak tempo kazanabilir mi?`,
        textEn:`Compare the queen move with developing a back-rank piece by ${bestLabel}. Can your opponent gain time by attacking your queen?`,
        refutationUci, refutationSan,
      };
    }
    if (moved?.type === 'p' && from[0] !== to[0] && after.get(to)?.type==='p' &&
        after.board().flat().some(p=>p?.type==='p' && p.color===input.color && p.square!==to && p.square[0]===to[0])) {
      return {
        motif:'doubledPawns', puzzleTheme:'quietMove',
        textTr:`${to[0]} sütununda üst üste piyonların oluştu. ${bestLabel} ile karşılaştır. Öndeki piyonu nasıl savunacaksın?`,
        textEn:`Your pawns are doubled on the ${to[0]}-file. Compare with ${bestLabel}. How will you defend the front pawn?`,
        refutationUci, refutationSan, targetSquares:[to],
      };
    }
  }
  return {
    motif: 'positional',
    puzzleTheme: 'advantage',
    textTr: bestLabel
      ? `Pozisyonel üstünlük azaldı; ${bestLabel} daha güçlüydü.`
      : 'Pozisyonel inisiyatif rakibe geçti.',
    textEn: bestLabel
      ? `Positional concession — ${bestLabel} maintained a stronger structure.`
      : 'Positional initiative slipped to the opponent.',
    ...(refutationUci ? { refutationUci } : {}),
    ...(refutationSan ? { refutationSan } : {}),
  };
}
