import { SICILIAN_NAJDORF_COURSE } from './sicilianNajdorf.ts';
import { ITALIAN_GAME_COURSE } from './italianGame.ts';
import { RUY_LOPEZ_COURSE } from './ruyLopez.ts';
import { QUEENS_GAMBIT_COURSE } from './queensGambit.ts';
import { LONDON_SYSTEM_COURSE } from './londonSystem.ts';
import { ENGLISH_CATALAN_COURSE } from './englishCatalan.ts';
import { VIENNA_GAME_COURSE } from './viennaGame.ts';
import { SCOTCH_GAME_COURSE } from './scotchGame.ts';
import { CARO_KANN_COURSE } from './caroKann.ts';
import { FRENCH_DEFENSE_COURSE } from './frenchDefense.ts';
import { KINGS_INDIAN_COURSE } from './kingsIndian.ts';
import { SLAV_DEFENSE_COURSE } from './slavDefense.ts';
import { NIMZO_INDIAN_COURSE } from './nimzoIndian.ts';
import { GRUNFELD_DEFENSE_COURSE } from './grunfeldDefense.ts';
import type { OpeningCourse } from './types.ts';

export * from './types.ts';

export const OPENING_COURSES: OpeningCourse[] = [
  SICILIAN_NAJDORF_COURSE,
  ITALIAN_GAME_COURSE,
  RUY_LOPEZ_COURSE,
  QUEENS_GAMBIT_COURSE,
  LONDON_SYSTEM_COURSE,
  ENGLISH_CATALAN_COURSE,
  VIENNA_GAME_COURSE,
  SCOTCH_GAME_COURSE,
  CARO_KANN_COURSE,
  FRENCH_DEFENSE_COURSE,
  KINGS_INDIAN_COURSE,
  SLAV_DEFENSE_COURSE,
  NIMZO_INDIAN_COURSE,
  GRUNFELD_DEFENSE_COURSE,
];

export function findCourseById(id: string): OpeningCourse | undefined {
  return OPENING_COURSES.find((c) => c.id === id);
}

export function findCourseForOpeningName(openingName: string): OpeningCourse | undefined {
  const lower = openingName.toLowerCase();
  return OPENING_COURSES.find((c) =>
    c.ecoFamilies.some((fam) => lower.includes(fam.toLowerCase()))
  );
}
