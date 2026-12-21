export const STUDIES_STORAGE_KEY = 'cloudchess_studies_v1';
export const MAX_STUDIES = 50;
export const MAX_CHAPTERS_PER_STUDY = 30;

export interface StudyChapter {
  id: string;
  title: string;
  initialFen?: string;
  pgn: string;
  updatedAt: number;
}

export interface StudyRecord {
  id: string;
  title: string;
  description?: string;
  chapters: StudyChapter[];
  createdAt: number;
  updatedAt: number;
}

function sanitizeChapter(raw: unknown): StudyChapter | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<StudyChapter>;
  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  if (typeof r.title !== 'string') return null;
  if (typeof r.pgn !== 'string') return null;
  return {
    id: r.id.trim().slice(0, 80),
    title: (r.title.trim() || 'Chapter').slice(0, 120),
    ...(typeof r.initialFen === 'string' && r.initialFen.trim()
      ? { initialFen: r.initialFen.trim().slice(0, 160) }
      : {}),
    pgn: r.pgn.slice(0, 120_000),
    updatedAt: Number.isFinite(Number(r.updatedAt)) ? Number(r.updatedAt) : Date.now(),
  };
}

export function sanitizeStudies(raw: unknown): StudyRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: StudyRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Partial<StudyRecord>;
    if (typeof s.id !== 'string' || !s.id.trim()) continue;
    if (typeof s.title !== 'string') continue;
    const chapters = Array.isArray(s.chapters)
      ? s.chapters
          .map(sanitizeChapter)
          .filter((c): c is StudyChapter => c !== null)
          .slice(0, MAX_CHAPTERS_PER_STUDY)
      : [];
    const createdAt = Number.isFinite(Number(s.createdAt)) ? Number(s.createdAt) : Date.now();
    const updatedAt = Number.isFinite(Number(s.updatedAt)) ? Number(s.updatedAt) : createdAt;
    out.push({
      id: s.id.trim().slice(0, 80),
      title: (s.title.trim() || 'Study').slice(0, 120),
      ...(typeof s.description === 'string' && s.description.trim()
        ? { description: s.description.trim().slice(0, 400) }
        : {}),
      chapters,
      createdAt,
      updatedAt,
    });
    if (out.length >= MAX_STUDIES) break;
  }
  return out;
}

export function mergeStudies(existing: StudyRecord[], incoming: StudyRecord[]): StudyRecord[] {
  const map = new Map<string, StudyRecord>();
  for (const s of sanitizeStudies(existing)) {
    map.set(s.id, s);
  }
  for (const inc of sanitizeStudies(incoming)) {
    const prev = map.get(inc.id);
    if (!prev) {
      map.set(inc.id, inc);
      continue;
    }
    const chapterMap = new Map<string, StudyChapter>();
    for (const ch of prev.chapters) chapterMap.set(ch.id, ch);
    for (const ch of inc.chapters) {
      const prevCh = chapterMap.get(ch.id);
      if (!prevCh || ch.updatedAt >= prevCh.updatedAt) {
        chapterMap.set(ch.id, ch);
      }
    }
    const newer = inc.updatedAt >= prev.updatedAt ? inc : prev;
    map.set(inc.id, {
      ...newer,
      createdAt: Math.min(prev.createdAt, inc.createdAt),
      updatedAt: Math.max(prev.updatedAt, inc.updatedAt),
      chapters: Array.from(chapterMap.values()).slice(0, MAX_CHAPTERS_PER_STUDY),
    });
  }
  return Array.from(map.values())
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_STUDIES);
}

export function loadStudies(): StudyRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STUDIES_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeStudies(JSON.parse(raw)).sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveStudies(list: StudyRecord[]): StudyRecord[] {
  const clean = sanitizeStudies(list)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_STUDIES);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STUDIES_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // ignore storage quota errors
  }
  return clean;
}

export function upsertStudy(study: StudyRecord): StudyRecord[] {
  const current = loadStudies().filter((s) => s.id !== study.id);
  return saveStudies([{ ...study, updatedAt: Date.now() }, ...current]);
}

export function deleteStudy(id: string): StudyRecord[] {
  return saveStudies(loadStudies().filter((s) => s.id !== id));
}

export function generateStudyId(prefix = 'study'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function exportStudyToPgn(study: StudyRecord): string {
  const parts: string[] = [];
  for (const ch of study.chapters) {
    const body = ch.pgn.trim();
    if (!body) continue;
    const hasEvent = /^\[Event\s+/m.test(body);
    if (hasEvent) {
      parts.push(body);
    } else {
      const headers = [
        `[Event "${(study.title + ' — ' + ch.title).replace(/"/g, "'")}"]`,
        '[Site "CloudChess Study"]',
      ];
      if (ch.initialFen) {
        headers.push('[SetUp "1"]', `[FEN "${ch.initialFen}"]`);
      }
      parts.push(`${headers.join('\n')}\n\n${body}`);
    }
  }
  return parts.join('\n\n\n');
}
