import { writeFileSync } from 'node:fs';
import { OPENING_COURSES, replayCourseChapter } from '../web/src/data/openingCourses/index.ts';
import { pathToFileURL } from 'node:url';
const gates = {
  sicilian_najdorf: 10,
  italian: 5,
  ruy_lopez: 5,
  queens_gambit: 3,
  london: 3,
  english_catalan: 3,
  vienna: 3,
  scotch: 5,
  caro_kann: 4,
  french: 4,
  kings_indian: 6,
  slav: 4,
  nimzo_indian: 6,
  grunfeld: 6,
};
export function buildCourseIndex() {
  const positions = {},
    courses = {};
  for (const { id, side, titleTr, titleEn, chapters } of OPENING_COURSES) {
    courses[id] = { side, titleTr, titleEn };
    for (const ch of chapters) {
      const line = replayCourseChapter(ch);
      let start = gates[id.slice(7)];
      if (id.endsWith('najdorf') && line[4]?.san === 'Bb5+') start = 5;
      if (id.endsWith('london')) start = line.find((s) => s.san === 'Bf4').ply;
      if (id.endsWith('catalan') && line[0].san === 'd4') start = 5;
      if (!start) throw Error(id);
      for (const s of line.slice(start - 1)) {
        const key = s.fenAfter.split(' ').slice(0, 4).join(' ');
        const next = line[s.ply];
        (positions[key] ??= []).push([id, ch.id, s.ply, next?.uci ?? '', next?.san ?? '']);
      }
    }
  }
  return { courses, positions };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  writeFileSync(
    new URL('../web/src/data/courseIndex.json', import.meta.url),
    JSON.stringify(buildCourseIndex()) + '\n',
  );
