import { Chess } from 'chess.js';
import type { StudyCard } from '../data/studyCard.ts';
import { spanishLab } from '../data/spanishLab.ts';
import { endingLab } from '../data/endingLab.ts';
import openingCases from '../data/openingCases.json' with { type: 'json' };
import { replay, type Lesson } from './guidedLessons.ts';

export const studies: StudyCard[] = [...spanishLab, ...(openingCases as StudyCard[]), ...endingLab];

export function studyLibrary(en: boolean): Lesson[] {
  const i = en ? 1 : 0;
  return studies.map((c) => {
    const board = new Chess(c.fen);
    if (c.setup) for (const san of c.setup.split(/\s+/)) board.move(san, { strict: true });
    return {
      id: 'study:' + c.id,
      group: c.group,
      kind: c.group === 'endgame' ? 'endgame' : 'opening',
      title: c.title[i],
      question: c.question[i],
      rule: c.principle[i],
      setup: c.setup,
      fen: board.fen(),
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

// Only persist the reference. Rebuild the position and localized coaching
// from the lesson rather than trusting a stored FEN or a translated string.
export function decisionLesson(
  parent: Lesson,
  branch: number,
  ply: number,
  en: boolean,
): Lesson | undefined {
  if (!/^(opening|study|tactics|example):/.test(parent.id) || ply <= 0 || ply % 2 !== 0) return;
  const path = parent.lines[branch];
  if (!path?.moves[ply] || path.verdict === 'mistake') return;
  const board = new Chess(parent.fen);
  for (const move of path.moves.slice(0, ply)) board.move(move);
  const lines = parent.lines
    .filter(
      (s) =>
        s.verdict !== 'mistake' &&
        s.moves[ply] &&
        path.moves.slice(0, ply).every((m, i) => s.moves[i] === m),
    )
    .map((s) => ({ moves: [s.moves[ply]], notes: [s.notes[ply]] }));
  return {
    id: 'spot:' + parent.id.replace(':', '_') + '_' + branch + '_' + ply,
    sourceId: parent.id,
    kind: parent.kind,
    group: parent.group,
    fen: board.fen(),
    title: parent.title + (en ? ' · Move ' : ' · Hamle ') + board.moveNumber(),
    question: en
      ? 'What changed after the last move? Find the continuation you studied.'
      : 'Son hamle neyi değiştirdi? Çalıştığın devamı bul.',
    rule: parent.rule,
    lines,
    acceptsMate: parent.acceptsMate,
  };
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
