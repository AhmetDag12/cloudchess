export type TrapTuple = readonly [string, string, string, string, string, string, string];

export type TrapOpeningGroup = 'all' | 'e4' | 'd4' | 'other';
export type TrapSideFilter = 'all' | 'w' | 'b';

export interface FilteredTrapItem {
  index: number;
  trap: TrapTuple;
  group: Exclude<TrapOpeningGroup, 'all'>;
  defender: 'w' | 'b';
}

export function classifyTrapMeta(prefixSans: string): {
  group: Exclude<TrapOpeningGroup, 'all'>;
  defender: 'w' | 'b';
} {
  const moves = prefixSans.trim().split(/\s+/).filter(Boolean);
  const first = moves[0] ?? '';
  const group: Exclude<TrapOpeningGroup, 'all'> =
    first === 'e4' ? 'e4' : first === 'd4' ? 'd4' : 'other';
  const defender: 'w' | 'b' = moves.length % 2 === 1 ? 'b' : 'w';
  return { group, defender };
}

export function countTrapsByGroup(list: readonly TrapTuple[]): Record<TrapOpeningGroup, number> {
  const counts: Record<TrapOpeningGroup, number> = {
    all: list.length,
    e4: 0,
    d4: 0,
    other: 0,
  };
  for (const trap of list) {
    const { group } = classifyTrapMeta(trap[2]);
    counts[group] += 1;
  }
  return counts;
}

export function filterTraps(
  list: readonly TrapTuple[],
  group: TrapOpeningGroup,
  side: TrapSideFilter,
  studiedKeys?: ReadonlySet<string>,
  onlyUnstudied = false
): FilteredTrapItem[] {
  const out: FilteredTrapItem[] = [];
  for (let index = 0; index < list.length; index++) {
    const trap = list[index];
    const meta = classifyTrapMeta(trap[2]);
    if (group !== 'all' && meta.group !== group) continue;
    if (side !== 'all' && meta.defender !== side) continue;
    if (onlyUnstudied && studiedKeys?.has(trap[1])) continue;
    out.push({ index, trap, group: meta.group, defender: meta.defender });
  }
  return out;
}
