type Attempt = { theme: string; id: string; clean: boolean };
const maxHistory = 160;
const windowSize = 8;

export function validAttempts(value: unknown): value is Attempt[] {
  return Array.isArray(value) && value.length <= maxHistory && value.every(entry =>
    entry && Object.keys(entry).length === 3 &&
    typeof entry.theme === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(entry.theme) &&
    typeof entry.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(entry.id) &&
    typeof entry.clean === 'boolean') && new Set(value.map(a => a.id)).size === value.length;
}

export function readAttempts(raw: string | null): Attempt[] {
  try {
    const data = JSON.parse(raw || '[]');
    if (validAttempts(data)) return data;
  } catch { /* Start with no sample if local storage is corrupt. */ }
  return [];
}

// Newest first. A second encounter cannot turn a miss into a first-try solve.
export function recordAttempt(history: Attempt[], attempt: Attempt) {
  if (!validAttempts([attempt]) || history.some(a => a.id === attempt.id)) return history;
  return [attempt, ...history].slice(0, maxHistory);
}

export function mergeAttempts(current: Attempt[], incoming: Attempt[]) {
  const ids = new Set(current.map(a => a.id));
  return [...current, ...incoming.filter(a => !ids.has(a.id))].slice(0, maxHistory);
}

export function adaptiveTarget(history: Attempt[], theme: string, rating: number) {
  const sample = history.filter(a => a.theme === theme).slice(0, windowSize);
  const count = sample.length;
  const clean = sample.filter(a => a.clean).length;
  const offset = count < 4 ? 0 : clean / count >= 0.75 ? 125 : clean / count <= 0.375 ? -125 : 0;
  const target = Math.min(2600, Math.max(700, rating + offset));
  return {count, clean, target, offset};
}

export function bucketDistance(bucket: { min:number; max:number }, target: number) {
  return Math.max(0, bucket.min - target, target - bucket.max);
}
