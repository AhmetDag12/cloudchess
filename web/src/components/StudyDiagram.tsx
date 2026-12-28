import { memo } from 'react';
import { Chess } from 'chess.js';
import { replayLine } from '../utils/openingStudy';
export const StudyDiagram = memo(function StudyDiagram({
  fen,
  moves,
  flip = false,
}: {
  fen?: string;
  moves?: string;
  flip?: boolean;
}) {
  const board = new Chess(fen ?? replayLine(moves!).at(-1)!.fenAfter).board().flat();
  if (flip) board.reverse();
  return (
    <div className="study-diagram" aria-hidden="true">
      {board.map(
        (piece, i) =>
          piece && (
            <img
              key={i}
              draggable={false}
              alt=""
              src={'/pieces/merida/' + piece.color + piece.type.toUpperCase() + '.svg'}
              style={{ gridRow: Math.floor(i / 8) + 1, gridColumn: (i % 8) + 1 }}
            />
          ),
      )}
    </div>
  );
});
