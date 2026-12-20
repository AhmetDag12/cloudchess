import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';

export const PIECE_VAL: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const SEE_ATTACKER_VAL: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 100,
};

export function materialBalance(chess: Chess, color: 'w' | 'b'): number {
  let sum = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq) continue;
      sum += sq.color === color ? PIECE_VAL[sq.type] : -PIECE_VAL[sq.type];
    }
  }
  return sum;
}

/**
 * Verilen konumda sırası gelen tarafın `target` karesindeki yasal taş değişimlerinden (SEE)
 * elde edeceği en az materyal kazancını (>= 0) hesaplar.
 */
export function seeScore(chess: Chess, target: Square, depth = 0): number {
  if (depth >= 12) return 0;
  const captures = chess
    .moves({ verbose: true })
    .filter((m) => m.to === target && Boolean(m.captured) && !m.flags.includes('e'));
  if (captures.length === 0) return 0;

  captures.sort((a, b) => {
    const valDiff = SEE_ATTACKER_VAL[a.piece] - SEE_ATTACKER_VAL[b.piece];
    if (valDiff !== 0) return valDiff;
    const promoA = a.promotion ? PIECE_VAL[a.promotion] : 0;
    const promoB = b.promotion ? PIECE_VAL[b.promotion] : 0;
    return promoB - promoA;
  });

  const best = captures[0];
  const capturedPiece = best.captured;
  if (!capturedPiece) return 0;

  const gain =
    PIECE_VAL[capturedPiece] + (best.promotion ? PIECE_VAL[best.promotion] - PIECE_VAL.p : 0);
  chess.move(best);
  const reply = seeScore(chess, target, depth + 1);
  chess.undo();
  return Math.max(0, gain - reply);
}

/**
 * Verilen konumda `opp` tarafının sırayı alıp `sq` karesindeki taşı yasal olarak
 * ne kadar net SEE kazancıyla alabileceğini döndürür.
 */
function enemySeeGainOnSquare(fen: string, sq: Square, opp: 'w' | 'b'): number {
  try {
    const parts = fen.split(' ');
    if (parts[1] !== opp) {
      parts[1] = opp;
      parts[3] = '-';
    }
    const probe = new Chess(parts.join(' '));
    if (!probe.isAttacked(sq, opp)) return 0;
    return seeScore(probe, sq);
  } catch {
    return 0;
  }
}

/**
 * Oynanan/bırakılan taş hamleden önce zaten düşmüş / sıkışmış mıydı kontrol eder.
 * Taş kaldığı yerde materyal kaybediyorsa ve güvenli bir kaçış/alış hamlesi yoksa true döner.
 */
export function wasPieceTrapped(
  fenBefore: string,
  chessBefore: Chess,
  fromSq: Square,
  pieceType: PieceSymbol,
  legalMovesBefore: Move[]
): boolean {
  if (PIECE_VAL[pieceType] < 3) return false;
  const opp = chessBefore.turn() === 'w' ? 'b' : 'w';
  if (!chessBefore.isAttacked(fromSq, opp)) return false;

  if (enemySeeGainOnSquare(fenBefore, fromSq, opp) <= 0) return false;

  for (const m of legalMovesBefore) {
    if (m.from !== fromSq) continue;
    const capVal = m.captured ? PIECE_VAL[m.captured] : 0;
    chessBefore.move(m);
    const loss = seeScore(chessBefore, m.to);
    chessBefore.undo();
    if (capVal - loss >= 0) return false;
  }
  return true;
}

/**
 * PV'de rakip hemen hedef karedeki taşı alıp, ardından hamleyi yapan taraf geri alma ile
 * en az başlangıç materyaline ulaşıyorsa gerçek feda değildir (basit takas/ara hamle).
 * Ancak 2. hamle doğrudan mat yapıyorsa gerçek mat fedasıdır (false döner).
 */
export function isImmediateRecaptureAlongPV(
  fenAfter: string,
  targetSq: Square,
  color: 'w' | 'b',
  matBefore: number,
  pvUci: string[]
): boolean {
  if (pvUci.length < 2) return false;
  try {
    const probe = new Chess(fenAfter);
    const uci1 = pvUci[0];
    if (uci1.length < 4) return false;
    const m1 = probe.move({
      from: uci1.slice(0, 2),
      to: uci1.slice(2, 4),
      ...(uci1[4] ? { promotion: uci1[4] } : {}),
    });
    if (!m1 || m1.to !== targetSq || !m1.captured) return false;

    const uci2 = pvUci[1];
    if (uci2.length < 4) return false;
    const m2 = probe.move({
      from: uci2.slice(0, 2),
      to: uci2.slice(2, 4),
      ...(uci2[4] ? { promotion: uci2[4] } : {}),
    });
    if (!m2) return false;
    if (probe.isCheckmate()) return false;
    if (!m2.captured) return false;

    return materialBalance(probe, color) >= matBefore;
  } catch {
    return false;
  }
}

/**
 * PV hattını ilerletip (quiescence son-kare SEE düzeltmesiyle) materyal dengesini ölçer.
 */
export function materialAlongPV(
  fen: string,
  pvUci: string[],
  color: 'w' | 'b',
  maxPlies = 6
): number {
  const probe = new Chess(fen);
  let lastMove: Move | null = null;
  const limit = Math.min(pvUci.length, maxPlies);
  for (let i = 0; i < limit; i++) {
    const uci = pvUci[i];
    if (!uci || uci.length < 4) break;
    try {
      lastMove = probe.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci[4] ? { promotion: uci[4] } : {}),
      });
    } catch {
      break;
    }
  }
  const mat = materialBalance(probe, color);
  if (lastMove?.captured) {
    const pendingSee = seeScore(probe, lastMove.to);
    return probe.turn() === color ? mat + pendingSee : mat - pendingSee;
  }
  return mat;
}

export interface SacrificeEvaluation {
  seeLossOnTarget: number;
  seeDiff: number;
  capturedFreePiece: boolean;
  wasTrapped: boolean;
  immediateRecapture: boolean;
  directSacrifice: boolean;
  indirectSacrifice: boolean;
  isGenuineSacrifice: boolean;
  sacrificedSquare?: Square;
}

/**
 * Hem hedef karedeki doğrudan fedayı (ör. Bxh7+!!, Qb8+!!, Rxc3!!) hem de başka
 * karedeki kendi değerli taşını bilerek rakibin alışına açık bırakan dolaylı fedayı
 * (ör. Légall matındaki 6.Nxe5! ile d1 vezirinin bırakılması) doğrular.
 */
export function evaluateMoveSacrifice(opts: {
  fenBefore: string;
  fenAfter: string;
  move: Move;
  afterPvUci: string[];
  legalMovesBefore?: Move[];
  matBefore?: number;
}): SacrificeEvaluation {
  const { fenBefore, fenAfter, move, afterPvUci } = opts;
  const chessBefore = new Chess(fenBefore);
  const chessAfter = new Chess(fenAfter);
  const legalMovesBefore = opts.legalMovesBefore ?? chessBefore.moves({ verbose: true });
  const matBefore = opts.matBefore ?? materialBalance(chessBefore, move.color);

  const capturedVal = move.captured ? PIECE_VAL[move.captured] : 0;
  const seeLossOnTarget = seeScore(new Chess(fenAfter), move.to);
  const seeDiff = capturedVal - seeLossOnTarget;
  const capturedFreePiece = Boolean(move.captured) && capturedVal >= 3 && seeDiff >= 2;

  if (chessAfter.isCheckmate()) {
    return {
      seeLossOnTarget,
      seeDiff,
      capturedFreePiece,
      wasTrapped: false,
      immediateRecapture: false,
      directSacrifice: false,
      indirectSacrifice: false,
      isGenuineSacrifice: false,
    };
  }

  // A) Doğrudan hedef kare fedası:
  //    - Kalite/taş fedası (seeDiff <= -2), VEYA
  //    - Küçük/büyük taşla piyon kalkanı kırma / dengesiz feda (seeLossOnTarget >= 3 && seeDiff <= -1)
  const qualifiesDirect =
    seeDiff <= -2 || (PIECE_VAL[move.piece] >= 3 && seeLossOnTarget >= 3 && seeDiff <= -1);

  const wasTrapped = qualifiesDirect
    ? wasPieceTrapped(fenBefore, new Chess(fenBefore), move.from, move.piece, legalMovesBefore)
    : false;
  const immediateRecapture =
    qualifiesDirect && !wasTrapped
      ? isImmediateRecaptureAlongPV(fenAfter, move.to, move.color, matBefore, afterPvUci)
      : false;
  const directSacrifice = qualifiesDirect && !wasTrapped && !immediateRecapture;

  if (directSacrifice) {
    return {
      seeLossOnTarget,
      seeDiff,
      capturedFreePiece,
      wasTrapped,
      immediateRecapture,
      directSacrifice: true,
      indirectSacrifice: false,
      isGenuineSacrifice: true,
      sacrificedSquare: move.to,
    };
  }

  // B) Dolaylı feda: move.to dışındaki bir karede kendi değerli taşımız (N/B/R/Q)
  //    net >= 2 SEE kazancıyla alınabilir bırakıldı mı?
  const opp: 'w' | 'b' = move.color === 'w' ? 'b' : 'w';
  let indirectSacrifice = false;
  let sacrificedSquare: Square | undefined;

  const board = chessAfter.board();
  for (const row of board) {
    for (const cell of row) {
      if (!cell || cell.color !== move.color) continue;
      if (cell.square === move.to) continue;
      if (PIECE_VAL[cell.type] < 3) continue;
      if (!chessAfter.isAttacked(cell.square, opp)) continue;

      const seeAfterOnSq = seeScore(new Chess(fenAfter), cell.square);
      if (seeAfterOnSq < 2) continue;

      const seeBeforeOnSq = enemySeeGainOnSquare(fenBefore, cell.square, opp);
      if (seeBeforeOnSq >= 2) {
        // Hamleden önce de tehdit altındaydı: yalnızca sıkışmış değilse (kaçış varken
        // bilerek bırakıldıysa) dolaylı karşı feda sayılır.
        if (wasPieceTrapped(fenBefore, new Chess(fenBefore), cell.square, cell.type, legalMovesBefore)) {
          continue;
        }
      }

      if (isImmediateRecaptureAlongPV(fenAfter, cell.square, move.color, matBefore, afterPvUci)) {
        continue;
      }

      indirectSacrifice = true;
      sacrificedSquare = cell.square;
      break;
    }
    if (indirectSacrifice) break;
  }

  return {
    seeLossOnTarget,
    seeDiff,
    capturedFreePiece,
    wasTrapped,
    immediateRecapture,
    directSacrifice: false,
    indirectSacrifice,
    isGenuineSacrifice: indirectSacrifice,
    ...(sacrificedSquare ? { sacrificedSquare } : {}),
  };
}
