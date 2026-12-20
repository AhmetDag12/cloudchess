export type PositionalCategory = 'structure' | 'pieces' | 'attack' | 'endgame';
export type PositionalCategoryFilter = 'all' | PositionalCategory;

export interface PositionalFilterable {
  id: string;
  category: PositionalCategory;
}

export function filterPositionalStudies<T extends PositionalFilterable>(
  studies: ReadonlyArray<T>,
  opts: {
    category: PositionalCategoryFilter;
    onlyIncomplete: boolean;
    completedIds: ReadonlyArray<string>;
  }
): T[] {
  const completed = new Set(opts.completedIds);
  return studies.filter((s) => {
    if (opts.category !== 'all' && s.category !== opts.category) return false;
    if (opts.onlyIncomplete && completed.has(s.id)) return false;
    return true;
  });
}

export function countPositionalByCategory<T extends PositionalFilterable>(
  studies: ReadonlyArray<T>
): Record<PositionalCategoryFilter, number> {
  const counts: Record<PositionalCategoryFilter, number> = {
    all: studies.length,
    structure: 0,
    pieces: 0,
    attack: 0,
    endgame: 0,
  };
  for (const s of studies) {
    counts[s.category] += 1;
  }
  return counts;
}
