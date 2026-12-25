import { Chess } from 'chess.js';
import { ENDGAME_LESSONS, type EndgameLesson } from '../data/endgameLessons.ts';
import { endgameRoots } from '../data/endgameRoots.ts';

import { techniqueTree } from '../data/techniqueTree.ts';

export function drillAnswers(id:string, moves:string[]) {
  return techniqueTree[id]?.[moves.join(' ')];
}

export function drillStepCount(id: string): number {
  const tree = techniqueTree[id];
  if (!tree) return 3;
  let maxSteps = 1;
  for (const k of Object.keys(tree)) {
    const plyCount = k ? k.split(' ').length : 0;
    const stepNum = Math.floor(plyCount / 2) + 1;
    if (stepNum > maxSteps) maxSteps = stepNum;
  }
  return Math.max(1, maxSteps);
}

const key = 'cloudchess_lesson_session_v1';

export function restoreLesson(raw: string | null) {
  try {
    const { id, moves } = JSON.parse(raw || '{}');
    const lesson = ENDGAME_LESSONS.find(l => l.id === id);
    if (lesson && Array.isArray(moves) && moves.length <= 300 && moves.length % 2 === 0) {
      const chess = new Chess(lesson.fen);
      const fens = [chess.fen()];
      const sans: string[] = [];
      for (const uci of moves) {
        if (typeof uci !== 'string' || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw Error();
        const m = chess.move(uci);
        fens.push(m.after);
        sans.push(m.san);
      }
      if ((!lesson.line || drillAnswers(lesson.id, moves)) && !chess.isGameOver()) return { lesson, fens, moves: moves as string[], sans };
    }
  } catch { /* Corrupt or obsolete sessions start from the first lesson. */ }
  const lesson = ENDGAME_LESSONS[0];
  return { lesson, fens: [lesson.fen], moves: [] as string[], sans: [] as string[] };
}

export function loadLesson() {
  try { return restoreLesson(localStorage.getItem(key)); }
  catch { return restoreLesson(null); }
}

export function saveLesson(id: string, moves: string[]) {
  try { localStorage.setItem(key, JSON.stringify({ id, moves })); } catch { /* Private browsing */ }
}

export function nextLesson(list: EndgameLesson[], id: string, completed: string[]) {
  const start = list.findIndex(item => item.id === id) + 1;
  const ordered = [...list.slice(start), ...list.slice(0, start)];
  return ordered.find(item => !completed.includes(item.id)) ?? ordered[0];
}

export function losesGoal(lesson: EndgameLesson, firstMove: string, category?: string) {
  const root = endgameRoots[lesson.fen];
  if (root && firstMove) return !root.hold.includes(firstMove);
  // After the move it is the opponent's turn.
  if (!category || !['win','draw','loss','cursed-win','blessed-loss'].includes(category)) return undefined;
  return lesson.goal === 'win' ? category !== 'loss' : category === 'win';
}

export function repeats(fens: string[]) {
  const key = (fen: string) => fen.split(' ', 4).join(' ');
  const last = key(fens[fens.length - 1]);
  return fens.filter(fen => key(fen) === last).length >= 3;
}
