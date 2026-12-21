import type { SimulBoard, SimulBoardLive, Color } from '../../../shared/protocol.ts';

export function boardTime(live: SimulBoardLive, color: Color, elapsed: number) {
  const ticking = live.clockRunning && live.turn === color && live.status === 'playing';
  return Math.max(0, live.clocks[color] - (ticking ? Math.max(0, elapsed) : 0));
}

export function nextSimulBoard(boards: SimulBoard[], current: string, elapsed: number) {
  const start = boards.findIndex(b => b.roomCode === current) + 1;
  const others = [...boards.slice(start), ...boards.slice(0, start)].filter(b =>
    b.roomCode && b.roomCode !== current && b.status === 'playing' && b.live?.status !== 'finished');
  const ready = others.filter(b => b.live?.status === 'playing' && b.live.turn === b.hostColor);
  ready.sort((a,b) => boardTime(a.live!, a.hostColor, elapsed) - boardTime(b.live!, b.hostColor, elapsed));
  return (ready[0] ?? others.find(b => b.live?.status === 'waiting') ?? others[0])?.roomCode;
}
