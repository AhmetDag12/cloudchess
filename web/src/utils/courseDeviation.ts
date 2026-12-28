import { Chess, DEFAULT_POSITION, type Color } from 'chess.js';
import data from '../data/courseIndex.json' with { type: 'json' };
const positions = data.positions as unknown as Record<
  string,
  [keyof typeof data.courses, string, number, string, string][]
>;
export type CourseTarget = { chapterId: string; before: number };
export type CourseLink = (id: string, target?: CourseTarget) => void;
// Read only the opening. Never treat comments or nested variations as played moves.
function* mainline(pgn: string) {
  let depth = 0;
  for (const [token] of pgn
    .replace(/^\s*\[.*\]\s*$/gm, '')
    .matchAll(/\{[^}]*\}|;[^\n]*|\(|\)|[^\s(){};]+/g)) {
    if (token === '(') depth++;
    else if (token === ')') depth--;
    else if (!depth && !/^[{;]/.test(token)) {
      const san = token.replace(/^\d+\.+/, '').replace(/\$\d+|[!?]/g, '');
      if (san && san !== '...') yield san;
    }
  }
}
export function courseDeviation(pgn: string, side?: Color | null, fen?: string) {
  const setup = /\[FEN\s+"(.*?)"/i.exec(pgn)?.[1];
  if (!pgn || (fen && fen !== DEFAULT_POSITION) || (setup && setup !== DEFAULT_POSITION)) return null;
  const chess = new Chess();
  let ply = 0;
  try {
    for (const san of mainline(pgn)) {
      if (++ply > 40) break;
      const options = positions[chess.fen().split(' ').slice(0, 4).join(' ')];
      const move = chess.move(san);
      if (!options) continue;
      if (options.some((o) => o[3] === move.lan)) continue;
      const choice = options.find((o) => o[3] && data.courses[o[0]].side === side) ?? options.find((o) => o[3]);
      if (!choice?.[3]) return null;
      const [id, chapterId, before, , expected] = choice;
      return {
        ...data.courses[id],
        id,
        target: { chapterId, before },
        expected,
        played: move.san,
        mover: move.color,
        mine: move.color === side,
        number: Math.ceil(ply / 2),
      };
    }
  } catch {
    return null;
  }
  return null;
}
export type Deviation = NonNullable<ReturnType<typeof courseDeviation>>;
