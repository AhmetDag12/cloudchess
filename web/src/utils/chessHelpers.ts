import { uiText } from '../i18n/language.ts';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { TerminationReason } from '../../../shared/protocol';
import { buildBoardBadgeSvg } from '../components/MoveBadge';
import type { AnalyzedMove } from '../engine/analyzer';

export const TERMINATION_TR: Record<TerminationReason, string> = {
  get checkmate() { return uiText("Şah Mat", "Checkmate"); },
  get timeout() { return uiText("Süre Doldu", "Time’s up"); },
  get resign() { return uiText("Terk", "Resignation"); },
  get stalemate() { return uiText("Pat (Berabere)", "Stalemate (draw)"); },
  get repetition() { return uiText("Üçlü Tekrar", "Threefold repetition"); },
  get insufficient() { return uiText("Yetersiz Materyal", "Insufficient material"); },
  get fifty_move() { return uiText("50 Hamle Kuralı", "50-move rule"); },
  get draw_agreement() { return uiText("Anlaşmalı Beraberlik", "Draw by agreement"); },
  get abandonment() { return uiText("Bağlantı Koptu", "Disconnected"); },
  get aborted() { return uiText("Oyun İptal Edildi", "Game aborted"); },
};

export function isLegalPromotion(fen: string, from: string, to: string): boolean {
  try {
    const chess = new Chess(fen);
    const piece = chess.get(from as Square);
    if (!piece || piece.type !== 'p') return false;
    if (!((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'))) {
      return false;
    }
    return chess.moves({ square: from as Square, verbose: true }).some((m) => m.to === to);
  } catch {
    return false;
  }
}

export function buildReplayPositions(
  pgn: string,
  explicitInitialFen?: string
): {
  fens: string[];
  moves: string[];
  lastMoves: Array<[Key, Key] | undefined>;
  startTurn: 'w' | 'b';
} {
  let startFen = explicitInitialFen;
  const source = new Chess();

  if (pgn) {
    try {
      source.loadPgn(pgn);
      const headerFen = source.getHeaders().FEN;
      if (!startFen && headerFen) startFen = headerFen;
    } catch {
      const fallback = startFen ? new Chess(startFen) : new Chess();
      return {
        fens: [fallback.fen()],
        moves: [],
        lastMoves: [undefined],
        startTurn: fallback.turn() as 'w' | 'b',
      };
    }
  }

  const start = startFen ? new Chess(startFen) : new Chess();
  const startTurn = start.turn() as 'w' | 'b';
  const fens = [start.fen()];
  const moves: string[] = [];
  const lastMoves: Array<[Key, Key] | undefined> = [undefined];

  if (!pgn) return { fens, moves, lastMoves, startTurn };

  try {
    const hist = source.history({ verbose: true });
    // Verbose chess.js history already contains the FEN after each ply.
    const replay = hist.length && hist[0].before !== fens[0] ? start : null;
    for (const h of hist) {
      fens.push(replay ? replay.move(h).after : h.after);
      moves.push(h.san);
      lastMoves.push([h.from as Key, h.to as Key]);
    }
  } catch {
    // ignore
  }
  return { fens, moves, lastMoves, startTurn };
}

export function buildAnalysisArrows(selectedMove?: AnalyzedMove): DrawShape[] {
  if (!selectedMove || selectedMove.uci.length < 4) return [];

  const playedOrig = selectedMove.uci.slice(0, 2) as Key;
  const playedDest = selectedMove.uci.slice(2, 4) as Key;
  const bestOrig =
    selectedMove.bestMoveUci.length >= 4 ? (selectedMove.bestMoveUci.slice(0, 2) as Key) : null;
  const bestDest =
    selectedMove.bestMoveUci.length >= 4 ? (selectedMove.bestMoveUci.slice(2, 4) as Key) : null;

  const badgeShape: DrawShape = {
    orig: playedDest,
    customSvg: {
      html: buildBoardBadgeSvg(selectedMove.classification),
      center: 'orig',
    },
  };

  const isPositiveMove =
    selectedMove.classification === 'Brilliant' || selectedMove.classification === 'Great';
  const targetBrush = isPositiveMove ? 'blue' : 'red';
  const targetCircles: DrawShape[] = [];
  for (const sq of (selectedMove.explanation?.targetSquares ?? []).slice(0, 2)) {
    if (sq !== playedDest) {
      targetCircles.push({ orig: sq as Key, brush: targetBrush });
    }
  }

  // En iyi hamle oynandıysa çift ok üst üste binmesin, tek yeşil ok + hedef vurgusu + tahta rozeti göster
  if (bestOrig && bestDest && playedOrig === bestOrig && playedDest === bestDest) {
    return [{ orig: playedOrig, dest: playedDest, brush: 'green' }, ...targetCircles, badgeShape];
  }

  const shapes: DrawShape[] = [
    {
      orig: playedOrig,
      dest: playedDest,
      brush:
        selectedMove.classification === 'Blunder' || selectedMove.classification === 'Miss'
          ? 'red'
          : 'blue',
    },
  ];

  if (bestOrig && bestDest) {
    shapes.push({ orig: bestOrig, dest: bestDest, brush: 'green' });
  }

  const refUci = selectedMove.explanation?.refutationUci;
  if (refUci && refUci.length >= 4) {
    const refOrig = refUci.slice(0, 2) as Key;
    const refDest = refUci.slice(2, 4) as Key;
    const overlapsPlayed = refOrig === playedOrig && refDest === playedDest;
    const overlapsBest = bestOrig && bestDest && refOrig === bestOrig && refDest === bestDest;
    if (!overlapsPlayed && !overlapsBest) {
      shapes.push({ orig: refOrig, dest: refDest, brush: 'yellow' });
    }
  }

  shapes.push(...targetCircles, badgeShape);
  return shapes;
}

export { formatTimeControl } from './timeControl.ts';

/** HTTPS olmayan yerel ağ (LAN) testlerinde de güvenli kopyalama sağlar. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // yedek yönteme geç
  }
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
