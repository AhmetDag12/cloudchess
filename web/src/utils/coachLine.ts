import { Chess } from 'chess.js';
import { getCoachRepliesSync, type CoachReplyTable } from './coachRepliesLoader.ts';

export function coachLine(
  fen: string,
  first: string,
  branch?: string,
  replyTable?: CoachReplyTable
) {
  const replies = replyTable ?? getCoachRepliesSync()?.replies ?? {};
  const game = new Chess(fen);
  const line = [];
  const seen = new Set<string>();
  const scripted = branch?.split(' ');
  for (let i = 0; i < (scripted?.length ?? 6); i++) {
    const key = game.fen().split(' ', 4).join(' ');
    if (seen.has(key) || game.isGameOver()) break;
    seen.add(key);
    const san = scripted?.[i] ?? (i === 0 ? first : replies[key]?.[1]?.[0]);
    if (!san) break;
    try {
      const m = game.move(san, { strict: true });
      line.push(m);
    } catch {
      break;
    }
  }
  return line;
}
