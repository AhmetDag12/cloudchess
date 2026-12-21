import { Chess } from 'chess.js';

export const START_BOARD_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const EMPTY_BOARD_FEN = '8/8/8/8/8/8/8/8 w - - 0 1';

export type EditorPieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
export type EditorColor = 'w' | 'b';

export interface EditorPiece {
  color: EditorColor;
  type: EditorPieceType;
}

export interface EditorCastling {
  K: boolean;
  Q: boolean;
  k: boolean;
  q: boolean;
}

export interface EditorState {
  board: Record<string, EditorPiece>;
  turn: EditorColor;
  castling: EditorCastling;
  enPassant: string;
  halfmove: number;
  fullmove: number;
}

export type EditorValidationError =
  | 'missing_white_king'
  | 'missing_black_king'
  | 'multiple_white_kings'
  | 'multiple_black_kings'
  | 'pawn_on_edge_rank'
  | 'opponent_king_in_check'
  | 'invalid_fen';

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const;

export function pruneCastling(board: Record<string, EditorPiece>, castling: EditorCastling): EditorCastling {
  const is = (sq: string, color: EditorColor, type: EditorPieceType) =>
    board[sq]?.color === color && board[sq]?.type === type;
  return {
    K: castling.K && is('e1', 'w', 'k') && is('h1', 'w', 'r'),
    Q: castling.Q && is('e1', 'w', 'k') && is('a1', 'w', 'r'),
    k: castling.k && is('e8', 'b', 'k') && is('h8', 'b', 'r'),
    q: castling.q && is('e8', 'b', 'k') && is('a8', 'b', 'r'),
  };
}

export function fenToEditorState(fen: string): EditorState {
  const board: Record<string, EditorPiece> = {};
  const parts = (fen || '').trim().split(/\s+/);
  const placement = parts[0] || '';
  const rows = placement.split('/');

  if (rows.length === 8) {
    for (let r = 0; r < 8; r++) {
      let fileIdx = 0;
      const rank = 8 - r;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          fileIdx += Number(ch);
          continue;
        }
        const lower = ch.toLowerCase();
        if (
          fileIdx < 8 &&
          (lower === 'k' || lower === 'q' || lower === 'r' || lower === 'b' || lower === 'n' || lower === 'p')
        ) {
          const sq = `${FILES[fileIdx]}${rank}`;
          board[sq] = {
            color: ch === ch.toUpperCase() ? 'w' : 'b',
            type: lower,
          };
          fileIdx++;
        }
      }
    }
  }

  const turn: EditorColor = parts[1] === 'b' ? 'b' : 'w';
  const castleStr = parts[2] || '-';
  const castling = pruneCastling(board, {
    K: castleStr.includes('K'),
    Q: castleStr.includes('Q'),
    k: castleStr.includes('k'),
    q: castleStr.includes('q'),
  });
  const ep = parts[3] && /^[a-h][36]$/.test(parts[3]) ? parts[3] : '-';
  const half = Number.parseInt(parts[4] || '0', 10);
  const full = Number.parseInt(parts[5] || '1', 10);

  return {
    board,
    turn,
    castling,
    enPassant: ep,
    halfmove: Number.isFinite(half) && half >= 0 ? half : 0,
    fullmove: Number.isFinite(full) && full >= 1 ? full : 1,
  };
}

export function editorStateToFen(state: EditorState): string {
  const rows: string[] = [];
  for (let rank = 8; rank >= 1; rank--) {
    let row = '';
    let empty = 0;
    for (const file of FILES) {
      const p = state.board[`${file}${rank}`];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          row += String(empty);
          empty = 0;
        }
        row += p.color === 'w' ? p.type.toUpperCase() : p.type;
      }
    }
    if (empty > 0) row += String(empty);
    rows.push(row);
  }
  const c = pruneCastling(state.board, state.castling);
  const castleStr =
    `${c.K ? 'K' : ''}${c.Q ? 'Q' : ''}${c.k ? 'k' : ''}${c.q ? 'q' : ''}` || '-';
  const ep = state.enPassant && /^[a-h][36]$/.test(state.enPassant) ? state.enPassant : '-';
  const half = Math.max(0, Math.floor(state.halfmove || 0));
  const full = Math.max(1, Math.floor(state.fullmove || 1));
  return `${rows.join('/')} ${state.turn} ${castleStr} ${ep} ${half} ${full}`;
}

export function applyEditorTool(
  state: EditorState,
  square: string,
  tool: 'erase' | EditorPiece
): EditorState {
  if (!/^[a-h][1-8]$/.test(square)) return state;
  const nextBoard = { ...state.board };
  const existing = nextBoard[square];
  if (tool === 'erase') {
    delete nextBoard[square];
  } else if (existing && existing.color === tool.color && existing.type === tool.type) {
    delete nextBoard[square];
  } else {
    nextBoard[square] = { color: tool.color, type: tool.type };
  }
  const nextCastling = pruneCastling(nextBoard, state.castling);
  return { ...state, board: nextBoard, castling: nextCastling };
}

export function moveEditorPiece(state: EditorState, from: string, to: string): EditorState {
  if (from === to || !/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) return state;
  const piece = state.board[from];
  if (!piece) return state;
  const nextBoard = { ...state.board };
  delete nextBoard[from];
  nextBoard[to] = piece;
  return { ...state, board: nextBoard, castling: pruneCastling(nextBoard, state.castling) };
}

export function validateEditorState(
  state: EditorState
): { valid: true; fen: string } | { valid: false; errors: EditorValidationError[] } {
  const errors: EditorValidationError[] = [];
  let wKings = 0;
  let bKings = 0;
  let pawnEdge = false;

  for (const [sq, piece] of Object.entries(state.board)) {
    if (piece.type === 'k') {
      if (piece.color === 'w') wKings++;
      else bKings++;
    } else if (piece.type === 'p' && (sq.endsWith('1') || sq.endsWith('8'))) {
      pawnEdge = true;
    }
  }

  if (wKings === 0) errors.push('missing_white_king');
  if (wKings > 1) errors.push('multiple_white_kings');
  if (bKings === 0) errors.push('missing_black_king');
  if (bKings > 1) errors.push('multiple_black_kings');
  if (pawnEdge) errors.push('pawn_on_edge_rank');

  if (errors.length > 0) return { valid: false, errors };

  const fen = editorStateToFen(state);
  try {
    const chess = new Chess(fen);
    // Check if side NOT to move has its king attacked
    const flippedFen = fen.replace(/ (w|b) /, (_, t) => ` ${t === 'w' ? 'b' : 'w'} `);
    const flippedParts = flippedFen.split(' ');
    flippedParts[3] = '-';
    const probe = new Chess(flippedParts.join(' '));
    if (probe.isCheck()) {
      return { valid: false, errors: ['opponent_king_in_check'] };
    }
    return { valid: true, fen: chess.fen() };
  } catch {
    return { valid: false, errors: ['invalid_fen'] };
  }
}
