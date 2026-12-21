import { replayLine } from './openingStudy.ts';

export const starterLines = [
  ['B90','Sicilya','Sicilian','Najdorf','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
  ['C50','İtalyan','Italian','Giuoco Piano','e4 e5 Nf3 Nc6 Bc4 Bc5'],
  ['C70','İspanyol','Ruy Lopez','Morphy','e4 e5 Nf3 Nc6 Bb5 a6'],
  ['D35','Vezir Gambiti',"Queen’s Gambit",'d5 · e6','d4 d5 c4 e6 Nc3 Nf6'],
  ['B12','Caro-Kann','Caro-Kann','e5 · Bf5','e4 c6 d4 d5 e5 Bf5'],
  ['C02','Fransız','French','e5 · c5','e4 e6 d4 d5 e5 c5 c3 Nc6'],
  ['D02','Londra','London','Bf4 · e3','d4 d5 Nf3 Nf6 Bf4 e6 e3 c5'],
  ['E70','Şah Hint',"King’s Indian",'g6 · Bg7','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6'],
  ['C45','İskoç','Scotch','d4 · Nxd4','e4 e5 Nf3 Nc6 d4 exd4 Nxd4'],
  ['B01','İskandinav','Scandinavian','Qxd5 · Qa5','e4 d5 exd5 Qxd5 Nc3 Qa5'],
  ['A22','İngiliz','English','c4 · e5','c4 e5 Nc3 Nf6 g3 d5'],
  ['C42','Petrov','Petrov','Nf6 · d6','e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4'],
  ['B70','Sicilya Ejderha','Sicilian Dragon','g6 · Bg7','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'],
  ['B22','Sicilya Alapin','Sicilian Alapin','c3 · d4','e4 c5 c3 Nf6 e5 Nd5 d4 cxd4'],
  ['C57','İki At Savunması','Two Knights','Ng5 · d5','e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5'],
  ['C25','Viyana','Vienna Game','Nc3 · f4','e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4'],
  ['C30','Şah Gambiti','King’s Gambit','f4 · exf4','e4 e5 f4 exf4 Nf3 g5'],
  ['C47','Dört At','Four Knights','Nc3 · d4','e4 e5 Nf3 Nc6 Nc3 Nf6 d4 exd4 Nxd4'],
  ['D15','Slav','Slav Defense','c6 · dxc4','d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4'],
  ['E20','Nimzo-Hint','Nimzo-Indian','Bb4 · O-O','d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O'],
  ['D85','Grünfeld','Grünfeld','d5 · Nxc3','d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3'],
  ['E04','Katalan','Catalan','g3 · Bg2','d4 Nf6 c4 e6 g3 d5 Bg2 dxc4'],
  ['A60','Benoni','Benoni','c5 · d5','d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6'],
  ['A06','Réti','Réti','Nf3 · c4','Nf3 d5 c4 d4 e3 Nc6 exd4 Nxd4'],
] as const;

export type StarterLineGroup = 'all' | 'e4' | 'd4' | 'other';

export function classifyStarterGroup(moves: string): Exclude<StarterLineGroup, 'all'> {
  const first = moves.trim().split(/\s+/, 1)[0] ?? '';
  if (first === 'e4') return 'e4';
  if (first === 'd4') return 'd4';
  return 'other';
}

export function filterStarterLines(group: StarterLineGroup) {
  if (group === 'all') return starterLines;
  return starterLines.filter((row) => classifyStarterGroup(row[4]) === group);
}

export function countStarterLinesByGroup(): Record<StarterLineGroup, number> {
  const counts: Record<StarterLineGroup, number> = {
    all: starterLines.length,
    e4: 0,
    d4: 0,
    other: 0,
  };
  for (const row of starterLines) {
    counts[classifyStarterGroup(row[4])] += 1;
  }
  return counts;
}

export type WorkoutSide = 'w'|'b';
export type WorkoutLine = ReturnType<typeof replayLine>;
export interface Workout {
  ply: number;
  side: WorkoutSide;
  assisted: number[];
  hint: boolean;
  mistakes: number;
  wrong: boolean;
  retry?: number[];
}
export function beginWorkout(side: WorkoutSide, retry?: number[]): Workout {
  return {side, ply:retry?.[0] ?? 0, retry, assisted:[], mistakes:0, hint:false, wrong:false};
}
export function playerTurn(state:Workout) {
  return state.ply % 2 === (state.side === 'w' ? 0 : 1);
}
export function workoutStep(state:Workout, line: WorkoutLine, action: 'auto'|'hint'|{uci:string}):Workout {
  const move = line[state.ply];
  if (!move || (action === 'auto') === playerTurn(state)) return state;
  if (action === 'hint' || (action !== 'auto' && move.uci !== action.uci)) {
    return {...state, hint:state.hint || action === 'hint', wrong:action !== 'hint',
      mistakes:state.mistakes + Number(action !== 'hint'),
      assisted:state.assisted.includes(state.ply) ? state.assisted : [...state.assisted,state.ply]};
  }
  const ply = state.retry ? state.retry[state.retry.indexOf(state.ply)+1] ?? line.length : state.ply+1;
  return {...state, ply, hint:false, wrong:false};
}

export interface StudyLine { moves:string; starred:boolean; white?:number; black?:number }
const key = 'cloudchess_opening_lines_v1';
export function readStudies():StudyLine[] {
  try {
    const rows: StudyLine[] = JSON.parse(localStorage.getItem(key) ?? '[]');
    return rows.filter(r => typeof r?.moves === 'string' && r.moves.length > 0 && r.moves.length <= 4096);
  } catch { return []; }
}
export function rememberLine(rows:StudyLine[], moves:string, change:'star'|{side:WorkoutSide; score:number}) {
  const row = {...(rows.find(r => r.moves === moves) ?? {moves,starred:false})};
  if (change === 'star') row.starred = !row.starred;
  else {
    const field = change.side === 'w' ? 'white' : 'black';
    row[field] = Math.max(row[field] ?? 0,change.score);
  }
  const rest = rows.filter(r => r.moves !== moves);
  const all = row.starred || row.white !== undefined || row.black !== undefined ? [row,...rest] : rest;
  const recent = all.filter(r => !r.starred).slice(0,30);
  return [...all.filter(r => r.starred),...recent];
}
export function storeStudies(rows:StudyLine[]) {
  try { localStorage.setItem(key,JSON.stringify(rows)); return true; } catch { return false; }
}
