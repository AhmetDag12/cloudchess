import { Chess, type Square } from 'chess.js';
import type { RepertoireEntry } from '../../storage/idb.ts';
import { createRepertoireEntry } from '../../utils/repertoire.ts';

export type CourseDifficulty = 'core' | 'sharp' | 'master';

export interface CourseArrow {
  orig: string;
  dest?: string;
  brush: 'green' | 'red' | 'yellow' | 'blue';
}

export interface CourseGoldenRule {
  titleTr: string;
  titleEn: string;
  textTr: string;
  textEn: string;
}

export interface CourseOpponentThreat {
  /** Legal SAN move for the opponent in this position (the position AFTER the current step). */
  san: string;
  labelTr: string;
  labelEn: string;
  threatTr: string;
  threatEn: string;
  replyTr: string;
  replyEn: string;
  arrows: CourseArrow[];
  /** Optional chapter ID in the same course to jump straight into this opponent reply. */
  jumpChapterId?: string;
}

export interface CoursePitfall {
  /** Legal SAN move in the position BEFORE the current step (a tempting mistake to avoid). */
  badSan: string;
  whyBadTr: string;
  whyBadEn: string;
  arrows?: CourseArrow[];
}

export interface CourseStep {
  san: string;
  whyTr: string;
  whyEn: string;
  arrows: CourseArrow[];
  /** Clickable "What can the opponent do next?" branches evaluated from the position AFTER `san`. */
  opponentThreats?: CourseOpponentThreat[];
  /** Common mistake to avoid instead of playing `san` (evaluated from position BEFORE `san`). */
  pitfall?: CoursePitfall;
}

export interface OpeningCourseChapter {
  id: string;
  titleTr: string;
  titleEn: string;
  summaryTr: string;
  summaryEn: string;
  /** 1-based ply index of the key tabiya position (defaults to last step). */
  tabiyaPly?: number;
  steps: CourseStep[];
  takeawaysTr: string[];
  takeawaysEn: string[];
}

export interface OpeningCourse {
  id: string;
  eco: string;
  side: 'w' | 'b';
  difficulty: CourseDifficulty;
  /** Opening family prefix(es) in ECO names used to link from Explorer OpeningPlan card. */
  ecoFamilies: string[];
  titleTr: string;
  titleEn: string;
  taglineTr: string;
  taglineEn: string;
  whyPlayTr: string;
  whyPlayEn: string;
  structureTr: string;
  structureEn: string;
  idealSquaresTr: string;
  idealSquaresEn: string;
  watchOutTr: string;
  watchOutEn: string;
  goldenRules: CourseGoldenRule[];
  chapters: OpeningCourseChapter[];
}

export interface ReplayedCourseStep extends CourseStep {
  ply: number;
  fenBefore: string;
  fenAfter: string;
  from: Square;
  to: Square;
  uci: string;
  mover: 'w' | 'b';
}

export function replayCourseChapter(chapter: OpeningCourseChapter): ReplayedCourseStep[] {
  const chess = new Chess();
  return chapter.steps.map((step, idx) => {
    const move = chess.move(step.san, { strict: true });
    return {
      ...step,
      ply: idx + 1,
      fenBefore: move.before,
      fenAfter: move.after,
      from: move.from,
      to: move.to,
      uci: move.lan,
      mover: move.color,
    };
  });
}

function toRepertoireShapes(arrows: CourseArrow[]): NonNullable<RepertoireEntry['shapes']> {
  return arrows.map((a) => ({
    orig: a.orig,
    ...(a.dest ? { dest: a.dest } : {}),
    brush: a.brush,
  }));
}

/**
 * Converts a course chapter into FSRS-ready RepertoireEntry cards for the course's target side,
 * preserving every step's TR/EN explanation and visual teaching arrows.
 */
export function courseChapterToRepertoireEntries(
  course: OpeningCourse,
  chapter: OpeningCourseChapter,
  lang: 'tr' | 'en'
): RepertoireEntry[] {
  const replayed = replayCourseChapter(chapter);
  const en = lang === 'en';
  const folder = `${en ? course.titleEn : course.titleTr} · ${en ? chapter.titleEn : chapter.titleTr}`;
  const entries: RepertoireEntry[] = [];
  const leadIn: string[] = [];

  for (const step of replayed) {
    if (step.mover === course.side) {
      entries.push(
        createRepertoireEntry({
          color: course.side,
          fenBefore: step.fenBefore,
          fenAfter: step.fenAfter,
          uci: step.uci,
          san: step.san,
          openingName: `${course.eco} ${en ? course.titleEn : course.titleTr}`,
          folder,
          note: en ? step.whyEn : step.whyTr,
          shapes: toRepertoireShapes(step.arrows),
          leadIn: [...leadIn],
        })
      );
    }
    leadIn.push(step.san);
  }
  return entries;
}

export interface CourseExamCard {
  id: string;
  chapterId: string;
  chapterTitleTr: string;
  chapterTitleEn: string;
  ply: number;
  fenBefore: string;
  fenAfter: string;
  from: Square;
  to: Square;
  uci: string;
  san: string;
  whyTr: string;
  whyEn: string;
  arrows: CourseArrow[];
  leadInSans: string[];
}

/**
 * Builds an interleaved mixed-exam deck from critical decision moves across all chapters of a course.
 * Deduplicates by 4-field FEN + UCI so identical positions never appear twice.
 */
export function buildMixedCourseExam(
  course: OpeningCourse,
  options?: { maxCards?: number; shuffle?: boolean }
): CourseExamCard[] {
  const maxCards = options?.maxCards ?? 12;
  const shouldShuffle = options?.shuffle ?? false;
  const seen = new Set<string>();
  const priorityCards: CourseExamCard[] = [];
  const secondaryCards: CourseExamCard[] = [];

  for (const ch of course.chapters) {
    const replayed = replayCourseChapter(ch);
    const userSteps = replayed.filter((s) => s.ply >= 4 && s.mover === course.side);
    const tailSet = new Set(userSteps.slice(-3).map((s) => s.ply));

    const leadIn: string[] = [];
    for (const s of replayed) {
      if (s.ply >= 4 && s.mover === course.side) {
        const key = `${s.fenBefore.split(' ').slice(0, 4).join(' ')} ${s.uci}`;
        if (!seen.has(key)) {
          seen.add(key);
          const card: CourseExamCard = {
            id: `${ch.id}:${s.ply}:${s.uci}`,
            chapterId: ch.id,
            chapterTitleTr: ch.titleTr,
            chapterTitleEn: ch.titleEn,
            ply: s.ply,
            fenBefore: s.fenBefore,
            fenAfter: s.fenAfter,
            from: s.from,
            to: s.to,
            uci: s.uci,
            san: s.san,
            whyTr: s.whyTr,
            whyEn: s.whyEn,
            arrows: s.arrows,
            leadInSans: [...leadIn],
          };
          const isCritical = Boolean(s.opponentThreats?.length || s.pitfall || tailSet.has(s.ply));
          if (isCritical) priorityCards.push(card);
          else secondaryCards.push(card);
        }
      }
      leadIn.push(s.san);
    }
  }

  // Spread picks across chapters evenly before capping at maxCards
  const byChapter = new Map<string, CourseExamCard[]>();
  for (const card of [...priorityCards, ...secondaryCards]) {
    const list = byChapter.get(card.chapterId) ?? [];
    list.push(card);
    byChapter.set(card.chapterId, list);
  }

  const deck: CourseExamCard[] = [];
  const lists = [...byChapter.values()];
  let round = 0;
  while (deck.length < maxCards) {
    let addedInRound = false;
    for (const list of lists) {
      if (deck.length >= maxCards) break;
      const item = list[round];
      if (item) {
        deck.push(item);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  if (shouldShuffle) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }

  return deck;
}

