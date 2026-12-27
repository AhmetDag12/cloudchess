import { SICILIAN_NAJDORF_COURSE } from './sicilianNajdorf.ts';
import type { OpeningCourse } from './types.ts';

export * from './types.ts';

export const OPENING_COURSES: OpeningCourse[] = [
  SICILIAN_NAJDORF_COURSE,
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
