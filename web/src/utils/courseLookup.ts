import { familyOf } from './openingStudy.ts';

/**
 * Lightweight family-to-course ID mapping kept separate from the lazy-loaded
 * `openingCourses` bundle so Explorer and Insights stay fast.
 */
export const COURSE_ID_BY_FAMILY: Record<string, string> = {
  'Sicilian Defense': 'course_sicilian_najdorf',
  'Italian Game': 'course_italian',
  'Ruy Lopez': 'course_ruy_lopez',
  "Queen's Gambit": 'course_queens_gambit',
  'Caro-Kann Defense': 'course_caro_kann',
  'French Defense': 'course_french',
  "King's Indian Defense": 'course_kings_indian',
  'Slav Defense': 'course_slav',
  'Semi-Slav Defense': 'course_slav',
  'London System': 'course_london',
  'English Opening': 'course_english_catalan',
  'Catalan Opening': 'course_english_catalan',
  'Vienna Game': 'course_vienna',
  'Scotch Game': 'course_scotch',
  'Nimzo-Indian Defense': 'course_nimzo_indian',
  'Grünfeld Defense': 'course_grunfeld',
};

export function matchCourseIdByOpeningName(name = ''): string | undefined {
  if (!name) return undefined;
  const family = familyOf(name);
  if (family && COURSE_ID_BY_FAMILY[family[0]]) {
    return COURSE_ID_BY_FAMILY[family[0]];
  }
  const lower = name.toLowerCase();
  for (const [fam, courseId] of Object.entries(COURSE_ID_BY_FAMILY)) {
    if (lower.includes(fam.toLowerCase())) return courseId;
  }
  // Handle ASCII spelling without umlaut (e.g. "Grunfeld Defense")
  if (lower.includes('grunfeld')) return COURSE_ID_BY_FAMILY['Grünfeld Defense'];
  return undefined;
}
