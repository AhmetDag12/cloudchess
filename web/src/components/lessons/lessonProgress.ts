import { useEffect } from 'react';
import {
  markCourseChapterCompleted,
  markEndgameLessonCompleted,
  markPositionalStudyCompleted,
  markTacticsLessonCompleted,
} from '../../storage/training';
import { readStudy, saveStudy } from '../../utils/studyLocal';
import { Rating, type Grade } from '../../utils/mistakeFsrs';
const progressEvent = 'cloudchess-guided-complete';
export function useGuidedProgress(refresh: () => void) {
  useEffect(() => {
    window.addEventListener(progressEvent, refresh);
    return () => window.removeEventListener(progressEvent, refresh);
  }, [refresh]);
}
// The 30 open-ended endings have a first-decision rehearsal only. Completing
// that rehearsal cannot substitute for playing the ending to its actual goal.
export function syncProgress(key: string, grade: Grade) {
  const [kind, id] = key.split(':');
  const tier = grade === Rating.Good ? 'clean' : 'assisted';
  if (kind === 'position') markPositionalStudyCompleted(id, tier);
  else if (kind === 'tactics') markTacticsLessonCompleted(id, tier);
  else if (kind === 'opening') markCourseChapterCompleted(id, tier);
  else if (kind === 'endgame' && id.startsWith('tech_')) markEndgameLessonCompleted(id, tier);
  else if (kind === 'atlas') {
    const storage = 'cloudchess_atlas_v1';
    saveStudy(storage, { ...readStudy(storage, {}), [id.replace(/_(\d+)$/, '$1')]: true });
  } else return;
  window.dispatchEvent(new Event(progressEvent));
}
