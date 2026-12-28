import type { OpeningCourse } from '../data/openingCourses/types.ts';
// Sharp to quiet, open to closed, theory, rating band, time control.
const profiles: Record<string, number[]> = {
  italian: [1, 0, 0, 0, 1],
  ruy_lopez: [1, 1, 2, 3, 2],
  queens_gambit: [2, 2, 1, 1, 2],
  london: [2, 2, 0, 0, 0],
  english_catalan: [2, 1, 2, 3, 2],
  vienna: [0, 1, 0, 1, 0],
  scotch: [0, 0, 1, 1, 1],
  sicilian_najdorf: [0, 1, 2, 3, 1],
  caro_kann: [2, 1, 0, 0, 1],
  french: [1, 2, 1, 1, 1],
  kings_indian: [0, 2, 1, 2, 0],
  slav: [2, 2, 1, 1, 2],
  nimzo_indian: [1, 1, 2, 2, 2],
  grunfeld: [0, 0, 2, 3, 2],
};
export const limits = [2, 2, 2, 3, 2];
export function rankCourses(courses: OpeningCourse[], answers: number[], side: 'w' | 'b') {
  const weights = [30, 20, 20, answers[3] === 4 ? 0 : 20, 10];
  return courses
    .filter((c) => c.side === side)
    .map((course) => {
      const profile = profiles[course.id.slice(7)];
      const parts = weights.map((w, i) => w * (1 - Math.abs(profile[i] - answers[i]) / limits[i]));
      return {
        course,
        profile,
        reasons: parts
          .map((_, i) => i)
          .filter((i) => weights[i])
          .sort((a, b) => parts[b] - parts[a])
          .slice(0, 2),
        score: Math.round((100 * parts.reduce((a, b) => a + b)) / weights.reduce((a, b) => a + b)),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}
