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
