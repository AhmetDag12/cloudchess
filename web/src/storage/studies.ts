export const STUDIES_STORAGE_KEY = 'cloudchess_studies_v1';

export type StudyChapterMode = 'normal' | 'interactive';

export interface StudyChapter {
  id: string;
  title: string;
  initialFen?: string;
  pgn: string;
  orientation?: 'white' | 'black';
  mode?: StudyChapterMode;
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
    ...(r.orientation === 'white' || r.orientation === 'black'
      ? { orientation: r.orientation }
      : {}),
    ...(r.mode === 'normal' || r.mode === 'interactive'
      ? { mode: r.mode }
      : {}),
    pgn: r.pgn,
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
      chapters: Array.from(chapterMap.values()),
    });
  }
  return Array.from(map.values())
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

// A damaged notebook must never be silently shortened on migration or import.
export function parseStudies(raw: string): StudyRecord[] {
  const values = JSON.parse(raw);
  const rows = sanitizeStudies(values);
  if (!Array.isArray(values) || rows.length !== values.length ||
      new Set(rows.map(s => s.id)).size !== rows.length ||
      rows.some((s, i) => !Array.isArray(values[i].chapters) ||
        s.chapters.length !== values[i].chapters.length ||
        new Set(s.chapters.map(ch => ch.id)).size !== s.chapters.length)) {
    throw new Error('Invalid study data');
  }
  return rows;
}

export function generateStudyId(prefix = 'study'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

/** Splits a multi-game PGN text into individual study chapters. */
export function splitPgnIntoChapters(rawPgn: string, fallbackPrefix = 'Chapter'): StudyChapter[] {
  const normalized = (rawPgn || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Split whenever a new PGN header block starts after movetext has appeared.
  const chunks: string[] = [];
  let buf: string[] = [];
  let hasMoves = false;
  for (const line of normalized.split('\n')) {
    const trimmed = line.trim();
    const isHeader = /^\[[A-Za-z0-9_]+\s+"[^"]*"\]$/.test(trimmed);
    if (isHeader && hasMoves) {
      const joined = buf.join('\n').trim();
      if (joined) chunks.push(joined);
      buf = [line];
      hasMoves = false;
      continue;
    }
    if (trimmed && !isHeader) hasMoves = true;
    buf.push(line);
  }
  const tail = buf.join('\n').trim();
  if (tail) chunks.push(tail);

  const now = Date.now();
  return chunks.map((chunk, idx) => {
    const evMatch = chunk.match(/^\[Event\s+"([^"]*)"\]/m);
    const chMatch = chunk.match(/^\[ChapterName\s+"([^"]*)"\]/m);
    const whiteMatch = chunk.match(/^\[White\s+"([^"]*)"\]/m);
    const blackMatch = chunk.match(/^\[Black\s+"([^"]*)"\]/m);
    const fenMatch = chunk.match(/^\[FEN\s+"([^"]*)"\]/m);
    const oriMatch = chunk.match(/^\[Orientation\s+"(white|black)"\]/im);
    const modeMatch = chunk.match(/^\[Mode\s+"(normal|interactive)"\]/im);

    let title = chMatch?.[1]?.trim() || evMatch?.[1]?.trim() || '';
    if (!title || title === '?') {
      if (whiteMatch?.[1] && blackMatch?.[1]) {
        title = `${whiteMatch[1]} vs ${blackMatch[1]}`;
      } else {
        title = `${fallbackPrefix} ${idx + 1}`;
      }
    }
    const orientation = oriMatch
      ? (oriMatch[1].toLowerCase() as 'white' | 'black')
      : undefined;
    const mode = modeMatch
      ? (modeMatch[1].toLowerCase() as StudyChapterMode)
      : undefined;

    return {
      id: generateStudyId(`ch${idx}`),
      title: title.slice(0, 120),
      ...(fenMatch?.[1]?.trim() ? { initialFen: fenMatch[1].trim().slice(0, 160) } : {}),
      ...(orientation ? { orientation } : {}),
      ...(mode ? { mode } : {}),
      pgn: chunk,
      updatedAt: now + idx,
    };
  });
}

export function exportStudyToPgn(study: StudyRecord): string {
  const parts: string[] = [];
  for (const ch of study.chapters) {
    const body = ch.pgn.trim();
    if (!body) continue;
    const safeTitle = ch.title.replace(/"/g, "'");
    const safeEvent = `${study.title} — ${ch.title}`.replace(/"/g, "'");
    const hasEvent = /^\[Event\s+/m.test(body);
    if (hasEvent) {
      const extraHeaders: string[] = [];
      if (!/^\[ChapterName\s+/m.test(body)) {
        extraHeaders.push(`[ChapterName "${safeTitle}"]`);
      }
      if (ch.orientation && !/^\[Orientation\s+/im.test(body)) {
        extraHeaders.push(`[Orientation "${ch.orientation}"]`);
      }
      if (ch.mode === 'interactive' && !/^\[Mode\s+/im.test(body)) {
        extraHeaders.push('[Mode "interactive"]');
      }
      parts.push(extraHeaders.length > 0 ? `${extraHeaders.join('\n')}\n${body}` : body);
    } else {
      const headers = [
        `[Event "${safeEvent}"]`,
        `[ChapterName "${safeTitle}"]`,
        '[Site "CloudChess Study"]',
      ];
      if (ch.orientation) {
        headers.push(`[Orientation "${ch.orientation}"]`);
      }
      if (ch.mode === 'interactive') {
        headers.push('[Mode "interactive"]');
      }
      if (ch.initialFen) {
        headers.push('[SetUp "1"]', `[FEN "${ch.initialFen}"]`);
      }
      parts.push(`${headers.join('\n')}\n\n${body}`);
    }
  }
  return parts.join('\n\n\n');
}
