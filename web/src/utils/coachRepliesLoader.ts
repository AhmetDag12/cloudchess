export type CoachReplyTable = Record<string, [number, ...[string, number][]]>;

export interface CoachRepliesData {
  decisions: Record<string, number>;
  replies: CoachReplyTable;
}

let cached: CoachRepliesData | null = null;
let pending: Promise<CoachRepliesData> | null = null;

export function getCoachRepliesSync(): CoachRepliesData | null {
  return cached;
}

export function loadCoachReplies(): Promise<CoachRepliesData> {
  if (cached) return Promise.resolve(cached);
  if (!pending) {
    pending = import('../data/coachReplies.ts')
      .then((mod) => {
        cached = { decisions: mod.decisions, replies: mod.replies };
        return cached;
      })
      .catch((err) => {
        pending = null;
        throw err;
      });
  }
  return pending;
}
