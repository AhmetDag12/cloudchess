import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Eraser,
  FlipVertical2,
  Play,
  RotateCcw,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import type { PieceSet } from '../../storage/settings';
import { useI18n } from '../../i18n';
import { copyToClipboard } from '../../utils/chessHelpers';
import {
  applyEditorTool,
  editorStateToFen,
  EMPTY_BOARD_FEN,
  fenToEditorState,
  FILES,
  moveEditorPiece,
  RANKS,
  START_BOARD_FEN,
  validateEditorState,
  type EditorColor,
  type EditorPiece,
  type EditorPieceType,
  type EditorState,
  type EditorValidationError,
} from '../../utils/boardEditor';
import { PieceIcon } from '../PieceIcon';

interface BoardEditorModalProps {
  open: boolean;
  initialFen: string;
  pieceSet: PieceSet;
  onClose: () => void;
  onApply: (fen: string) => void;
  onPlayBot: (fen: string) => void;
  onCreateRoom: (fen: string) => void;
}

const PIECE_TYPES: EditorPieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];

function EditorPieceGlyph({
  piece,
  pieceSet,
  className = 'w-7 h-7',
}: {
  piece: EditorPiece;
  pieceSet: PieceSet;
  className?: string;
}) {
  const code = `${piece.color}${piece.type.toUpperCase()}`;
  if (pieceSet === 'cburnett' && piece.type !== 'k') {
    return <PieceIcon type={piece.type} color={piece.color} className={className} />;
  }
  return (
    <img
      src={`/pieces/${pieceSet === 'cburnett' ? 'merida' : pieceSet}/${code}.svg`}
      alt={code}
      className={`${className} object-contain pointer-events-none select-none`}
      draggable={false}
    />
  );
}

function validationLabel(err: EditorValidationError, en: boolean): string {
  switch (err) {
    case 'missing_white_king':
      return en ? 'Place a white king.' : 'Tahtaya beyaz şah ekleyin.';
    case 'missing_black_king':
      return en ? 'Place a black king.' : 'Tahtaya siyah şah ekleyin.';
    case 'multiple_white_kings':
      return en ? 'Only one white king allowed.' : 'Yalnızca bir beyaz şah olabilir.';
    case 'multiple_black_kings':
      return en ? 'Only one black king allowed.' : 'Yalnızca bir siyah şah olabilir.';
    case 'pawn_on_edge_rank':
      return en ? 'Pawns cannot be placed on rank 1 or 8.' : 'Piyonlar 1. veya 8. yataya konulamaz.';
    case 'opponent_king_in_check':
      return en
        ? 'The side not to move cannot already be in check.'
        : 'Hamle sırası kendisinde olmayan şah tehdit altında olamaz.';
    case 'invalid_fen':
    default:
      return en ? 'Invalid position.' : 'Geçersiz konum.';
  }
}

export function BoardEditorModal({
  open,
  initialFen,
  pieceSet,
  onClose,
  onApply,
  onPlayBot,
  onCreateRoom,
}: BoardEditorModalProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [state, setState] = useState<EditorState>(() => fenToEditorState(initialFen || START_BOARD_FEN));
  const [fenDraft, setFenDraft] = useState<string>(() => initialFen || START_BOARD_FEN);
  const [tool, setTool] = useState<'erase' | EditorPiece>({ color: 'w', type: 'q' });
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const next = fenToEditorState(initialFen || START_BOARD_FEN);
    setState(next);
    setFenDraft(editorStateToFen(next));
  }, [open, initialFen]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const liveFen = useMemo(() => editorStateToFen(state), [state]);
  const validation = useMemo(() => validateEditorState(state), [state]);

  if (!open) return null;

  const updateState = (next: EditorState) => {
    setState(next);
    setFenDraft(editorStateToFen(next));
  };

  const displayRanks = flipped ? [...RANKS].reverse() : [...RANKS];
  const displayFiles = flipped ? [...FILES].reverse() : [...FILES];

  const handleSquareClick = (sq: string) => {
    updateState(applyEditorTool(state, sq, tool));
  };

  const handleDropOnSquare = (e: React.DragEvent, targetSq: string) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    if (raw.startsWith('sq:')) {
      const fromSq = raw.slice(3);
      updateState(moveEditorPiece(state, fromSq, targetSq));
      return;
    }
    if (raw.startsWith('palette:') && raw.length === 10) {
      const color = raw[8] as EditorColor;
      const type = raw[9] as EditorPieceType;
      const nextBoard = { ...state.board, [targetSq]: { color, type } };
      updateState({ ...state, board: nextBoard });
    }
  };

  const handleFenInput = (val: string) => {
    setFenDraft(val);
    if (val.trim().split(/\s+/)[0]?.split('/').length === 8) {
      setState(fenToEditorState(val));
    }
  };

  const handleCopyFen = async () => {
    if (await copyToClipboard(liveFen)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    }
  };

  const isToolActive = (candidate: 'erase' | EditorPiece) => {
    if (candidate === 'erase') return tool === 'erase';
    return tool !== 'erase' && tool.color === candidate.color && tool.type === candidate.type;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Visual Board Editor' : 'Görsel Tahta Düzenleyici'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-yuzey border border-cizgi rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-cizgi shrink-0">
          <h2 className="text-sm font-bold text-metin">
            {en ? 'Board Editor' : 'Tahta Düzenleyici'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close' : 'Kapat'}
            className="p-1.5 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-[minmax(0,360px)_1fr] gap-4">
          {/* Sol: 8x8 düzenlenebilir React ızgarası (ikinci cg-board oluşturmaz) */}
          <div className="space-y-2.5">
            <div
              className="grid grid-cols-8 aspect-square w-full max-w-[360px] mx-auto rounded-xl overflow-hidden border border-cizgi select-none touch-manipulation"
              role="grid"
              aria-label={en ? 'Editable chessboard' : 'Düzenlenebilir satranç tahtası'}
            >
              {displayRanks.map((rank, rIdx) =>
                displayFiles.map((file, fIdx) => {
                  const sq = `${file}${rank}`;
                  const piece = state.board[sq];
                  const isLight = (rIdx + fIdx) % 2 === 0;
                  return (
                    <button
                      key={sq}
                      type="button"
                      data-editor-square={sq}
                      aria-label={piece ? `${sq} ${piece.color}${piece.type.toUpperCase()}` : sq}
                      onClick={() => handleSquareClick(sq)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropOnSquare(e, sq)}
                      draggable={Boolean(piece)}
                      onDragStart={(e) => {
                        if (piece) e.dataTransfer.setData('text/plain', `sq:${sq}`);
                      }}
                      className={`relative flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-ana ${
                        isLight
                          ? 'bg-[#e8dcc8] hover:brightness-95'
                          : 'bg-[#8d7458] hover:brightness-110'
                      }`}
                    >
                      {piece && (
                        <EditorPieceGlyph piece={piece} pieceSet={pieceSet} className="w-[84%] h-[84%]" />
                      )}
                      {fIdx === 0 && (
                        <span
                          className={`pointer-events-none absolute top-0.5 left-1 text-[9px] font-mono font-bold ${
                            isLight ? 'text-[#735c42]' : 'text-[#efe5d4]'
                          }`}
                        >
                          {rank}
                        </span>
                      )}
                      {rIdx === 7 && (
                        <span
                          className={`pointer-events-none absolute bottom-0.5 right-1 text-[9px] font-mono font-bold ${
                            isLight ? 'text-[#735c42]' : 'text-[#efe5d4]'
                          }`}
                        >
                          {file}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 justify-center">
              <button
                type="button"
                onClick={() => updateState(fenToEditorState(START_BOARD_FEN))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/60 text-xs font-medium text-metin"
              >
                <RotateCcw className="w-3.5 h-3.5 text-ana" />
                {en ? 'Start' : 'Başlangıç'}
              </button>
              <button
                type="button"
                onClick={() => updateState(fenToEditorState(EMPTY_BOARD_FEN))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-tehlike/60 text-xs font-medium text-metin"
              >
                <Trash2 className="w-3.5 h-3.5 text-tehlike" />
                {en ? 'Clear' : 'Temizle'}
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/60 text-xs font-medium text-metin"
              >
                <FlipVertical2 className="w-3.5 h-3.5 text-safran" />
                {en ? 'Flip' : 'Çevir'}
              </button>
            </div>
          </div>

          {/* Sağ: Taş paleti, sıra, rok hakları, FEN ve eylemler */}
          <div className="space-y-3.5 text-xs">
            <div className="space-y-2">
              <div className="font-semibold text-metin-soluk">
                {en ? 'Pick or drag pieces' : 'Taş seç veya tahtaya sürükle'}
              </div>
              {(['w', 'b'] as const).map((color) => (
                <div key={color} className="grid grid-cols-6 gap-1.5">
                  {PIECE_TYPES.map((type) => {
                    const active = isToolActive({ color, type });
                    return (
                      <button
                        key={`${color}${type}`}
                        type="button"
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', `palette:${color}${type}`)}
                        onClick={() => setTool({ color, type })}
                        aria-label={`${color === 'w' ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah')} ${type.toUpperCase()}`}
                        aria-pressed={active}
                        className={`aspect-square rounded-xl border flex items-center justify-center transition-colors ${
                          active
                            ? 'bg-ana/20 border-ana ring-1 ring-ana/50'
                            : 'bg-zemin border-cizgi hover:border-ana/50'
                        }`}
                      >
                        <EditorPieceGlyph piece={{ color, type }} pieceSet={pieceSet} className="w-7 h-7" />
                      </button>
                    );
                  })}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setTool('erase')}
                aria-pressed={isToolActive('erase')}
                className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border font-semibold transition-colors ${
                  isToolActive('erase')
                    ? 'bg-tehlike/15 border-tehlike text-tehlike'
                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                {en ? 'Erase piece' : 'Taş Sil'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-cizgi">
              <div className="space-y-1.5">
                <span className="font-semibold text-metin-soluk block">
                  {en ? 'Side to move' : 'Hamle sırası'}
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {(['w', 'b'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => updateState({ ...state, turn: c })}
                      className={`py-1.5 rounded-lg border font-semibold ${
                        state.turn === c
                          ? 'bg-ana text-ana-ustu border-ana'
                          : 'bg-zemin border-cizgi text-metin-soluk'
                      }`}
                    >
                      {c === 'w' ? (en ? 'White' : 'Beyaz') : (en ? 'Black' : 'Siyah')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-metin-soluk block">
                  {en ? 'Castling' : 'Rok hakları'}
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {(['K', 'Q', 'k', 'q'] as const).map((flag) => (
                    <label
                      key={flag}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border cursor-pointer font-mono font-bold ${
                        state.castling[flag]
                          ? 'bg-safran/20 border-safran/60 text-safran'
                          : 'bg-zemin border-cizgi text-metin-soluk'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={state.castling[flag]}
                        onChange={(e) =>
                          updateState({
                            ...state,
                            castling: { ...state.castling, [flag]: e.target.checked },
                          })
                        }
                        className="sr-only"
                      />
                      {flag}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-cizgi">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-metin-soluk">FEN</span>
                <button
                  type="button"
                  onClick={() => void handleCopyFen()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ana hover:underline"
                >
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copied ? (en ? 'Copied' : 'Kopyalandı') : (en ? 'Copy' : 'Kopyala')}
                </button>
              </div>
              <input
                type="text"
                value={fenDraft}
                onChange={(e) => handleFenInput(e.target.value)}
                aria-label="FEN"
                className="w-full px-2.5 py-2 rounded-xl bg-zemin border border-cizgi font-mono text-[11px] text-metin focus:outline-none focus:border-ana"
              />
            </div>

            {!validation.valid && (
              <div
                role="alert"
                className="p-2.5 rounded-xl bg-tehlike/10 border border-tehlike/40 text-tehlike space-y-0.5 text-[11px]"
              >
                {validation.errors.map((err) => (
                  <div key={err}>• {validationLabel(err, en)}</div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-cizgi">
              <button
                type="button"
                disabled={!validation.valid}
                onClick={() => {
                  if (validation.valid) {
                    onApply(validation.fen);
                    onClose();
                  }
                }}
                className="w-full btn-tok btn-tok-ana py-2.5 text-xs disabled:opacity-40"
              >
                {en ? 'Apply to Analysis Board' : 'Analiz Tahtasına Uygula'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={() => {
                    if (validation.valid) {
                      onPlayBot(validation.fen);
                      onClose();
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/60 font-semibold text-metin disabled:opacity-40"
                >
                  <Play className="w-3.5 h-3.5 text-ana" />
                  {en ? 'Play vs Bot' : 'Botla Oyna'}
                </button>
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={() => {
                    if (validation.valid) {
                      onCreateRoom(validation.fen);
                      onClose();
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-safran/60 font-semibold text-metin disabled:opacity-40"
                >
                  <Swords className="w-3.5 h-3.5 text-safran" />
                  {en ? 'Create Room' : 'Oda Kur'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
