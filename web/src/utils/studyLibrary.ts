import { ENDGAME_ACADEMY } from '../data/endgameAcademy.ts';
import { PIECE_ENDGAMES } from '../data/pieceEndgames.ts';
import { spanishReplies } from '../data/spanishReplies.ts';
import { strategyLab } from '../data/strategyLab.ts';
import endingFinish from '../data/endingFinish.json' with { type: 'json' };
import { blackFinish } from '../data/blackFinish.ts';
import { openFinish } from '../data/openFinish.ts';
import { flankFinish } from '../data/flankFinish.ts';
import indianFinish from '../data/indianFinish.json' with { type: 'json' };
import { flankLab } from '../data/flankLab.ts';
import { kingLab } from '../data/kingLab.ts';
import { blackLab } from '../data/blackLab.ts';
import indianSlav from '../data/indianSlav.json' with { type: 'json' };
import { Chess, type Move } from 'chess.js';
import type { StudyCard } from '../data/studyCard.ts';
import { spanishLab } from '../data/spanishLab.ts';
import { endingLab } from '../data/endingLab.ts';
import openingCases from '../data/openingCases.json' with { type: 'json' };
import { replay, type Lesson } from './guidedLessons.ts';

export const studies: StudyCard[] = [
  ...spanishLab,
  ...(openingCases as StudyCard[]),
  ...ENDGAME_ACADEMY,
  ...PIECE_ENDGAMES,
  ...endingLab,
  ...flankLab,
  ...kingLab,
  ...blackLab,
  ...(indianSlav as StudyCard[]),
  ...blackFinish,
  ...openFinish,
  ...flankFinish,
  ...(indianFinish as StudyCard[]),
  ...(endingFinish as StudyCard[]),
  ...spanishReplies,
  ...strategyLab,
];

// Most lessons begin with the same few moves. Cache only the authored
// prefixes, so opening the library does not replay every game from move one.
const prefixFen = new Map<string, string>();
function setupFen(setup: string): string {
  const cached = prefixFen.get(setup);
  if (cached) return cached;
  const split = setup.lastIndexOf(' ');
  const board = new Chess(split < 0 ? undefined : setupFen(setup.slice(0, split)));
  const fen = board.move(setup.slice(split + 1), { strict: true }).after;
  prefixFen.set(setup, fen);
  return fen;
}

export function studyLibrary(en: boolean): Lesson[] {
  const i = en ? 1 : 0;
  return studies.map((c) => {
    const fen = c.setup ? setupFen(c.setup) : new Chess(c.fen).fen();
    return {
      id: 'study:' + c.id,
      group: c.group,
      kind: c.group === 'endgame' ? 'endgame' : c.group === 'strategy' ? 'position' : 'opening',
      title: c.title[i],
      question: c.question[i],
      rule: c.principle[i],
      setup: c.setup,
      fen,
      lines: c.lines.map((s) => ({
        label: s.label[i],
        verdict: s.verdict,
        marks: s.marks,
        moves: s.moves.split(/\s+/),
        notes: s.notes.map((note) => note[i]),
      })),
    };
  });
}

// A shared first move is not enough. Follow the selected response, and only
// switch lines if the entire history up to this decision agrees.
export function matchBranch(
  l: Lesson,
  lines: ReturnType<typeof replay>,
  branch: number,
  ply: number,
  lan: string,
  mistake = false,
) {
  function matches(i: number) {
    const seq = lines[i];
    return (
      (l.lines[i].verdict === 'mistake') === mistake &&
      seq[ply]?.move.lan === lan &&
      seq.slice(0, ply).every((step, j) => step.move.lan === lines[branch][j].move.lan)
    );
  }
  return matches(branch) ? branch : lines.findIndex((_, i) => matches(i));
}

// The catalog is immutable for the lifetime of a lesson desk. Avoid replaying
// every previously seen decision whenever just one FSRS card changes.
const decisions = new WeakMap<Lesson, Map<string, Lesson>>();

// Only persist the reference. Rebuild the position and localized coaching
// from the lesson rather than trusting a stored FEN or a translated string.
export function decisionLesson(parent: Lesson, branch: number, ply: number, en: boolean): Lesson | undefined {
  if (!/^(opening|study|tactics|example):/.test(parent.id) || ply < 0 || ply % 2 !== 0) return;
  const path = parent.lines[branch];
  if (!path?.moves[ply] || path.verdict === 'mistake') return;
  // Branches that have not diverged yet are the same memory.
  const keyBranch = parent.lines.findIndex(
    (s) =>
      s.verdict !== 'mistake' && s.moves[ply] && path.moves.slice(0, ply).every((m, i) => s.moves[i] === m),
  );
  const key = [keyBranch, ply, en].join(':');
  const cache = decisions.get(parent) ?? new Map<string, Lesson>();
  const cached = cache.get(key);
  if (cached) return cached;
  const board = new Chess(parent.fen);
  let last;
  for (const move of path.moves.slice(0, ply)) last = board.move(move);
  const lines = parent.lines
    .filter(
      (s) =>
        s.verdict !== 'mistake' && s.moves[ply] && path.moves.slice(0, ply).every((m, i) => s.moves[i] === m),
    )
    .map((s) => ({ moves: [s.moves[ply]], notes: [s.notes[ply]] }));
  const lesson: Lesson = {
    id: 'spot:' + parent.id.replace(':', '_') + '_' + keyBranch + '_' + ply,
    sourceId: parent.id,
    origin: { branch: keyBranch, ply, last, note: parent.lines[keyBranch].notes[ply - 1] },
    kind: parent.kind,
    group: parent.group,
    fen: board.fen(),
    title: parent.title + (en ? ' · Move ' : ' · Hamle ') + board.moveNumber(),
    setup: parent.setup ? [parent.setup, ...path.moves.slice(0, ply)].join(' ') : undefined,
    question:
      ply === 0
        ? parent.question
        : en
          ? `After ${last?.san}, check what the piece on ${last?.to} attacks. What changed on ${last?.from}?`
          : `${last?.san} sonrası ${last?.to} karesindeki taşın hedeflerini say. ${last?.from} boşalınca ne değişti?`,
    rule: parent.rule,
    lines,
    acceptsMate: parent.acceptsMate,
  };
  cache.set(key, lesson);
  decisions.set(parent, cache);
  return lesson;
}

export function restoreDecisions(catalog: Lesson[], keys: string[], en: boolean) {
  const lessons = new Map(catalog.map((l) => [l.id, l]));
  return keys.flatMap((key) => {
    const parts = /^spot:([a-z]+)_([\w-]+)_(\d+)_(\d+)$/.exec(key);
    if (!parts) return [];
    const parent = lessons.get(parts[1] + ':' + parts[2]);
    const spot = parent && decisionLesson(parent, Number(parts[3]), Number(parts[4]), en);
    return spot && spot.id === key ? [spot] : [];
  });
}

// Independent, single-decision recall. Keep both sides' moves in the path,
// but never use a trap or a forced opponent reply as a solution.
export function practicePositions(catalog: Lesson[], group: string, en: boolean, repliesOnly = false) {
  if (!group) return [];
  const seen = new Set<string>();
  const list: Lesson[] = [];
  for (const parent of catalog) {
    if (parent.group !== group || !parent.id.startsWith('study:')) continue;
    for (const [i, line] of parent.lines.entries()) {
      if (line.verdict === 'mistake') continue;
      for (let ply = 0; ply < line.moves.length; ply += 2) {
        const l = decisionLesson(parent, i, ply, en);
        if (l) list.push(l);
      }
    }
  }
  // A position may also begin another lesson with no last move. Select
  // the reply context before deduplication so those replies stay playable.
  return (repliesOnly ? opponentReplies(list) : list).filter((l) => {
    const key = l.fen.split(' ', 4).join(' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Offer a comparison only if the opponent actually has two studied moves
// from one position. Different replies to different first moves don't count.
function opponentReplies(drills: Lesson[]) {
  const replies = new Map<string, Set<string>>();
  const position = (move?: Move) => move?.before.split(' ', 4).join(' ') ?? '';
  for (const l of drills) {
    const move = l.origin?.last;
    if (!move) continue;
    const key = position(move);
    if (!replies.has(key)) replies.set(key, new Set());
    replies.get(key)!.add(move.lan);
  }
  return drills.filter((l) => (replies.get(position(l.origin?.last))?.size ?? 0) > 1);
}
