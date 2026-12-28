export function squareName(n: number) {
  return 'abcdefgh'[n % 8] + (8 - Math.floor(n / 8));
}
export function isLight(n: number) {
  return (Math.floor(n / 8) + n) % 2 === 0;
}
export function knightStep(a: number, b: number) {
  return Math.abs(((a % 8) - (b % 8)) * (Math.floor(a / 8) - Math.floor(b / 8))) === 2;
}
export const squares = Array.from({ length: 64 }, (_, i) => i);
const edges = squares.map((i) => squares.filter((j) => knightStep(i, j)));
export function knightDistances(start: number) {
  const dist = squares.map(() => Infinity),
    queue = [start];
  dist[start] = 0;
  for (const at of queue)
    for (const to of edges[at])
      if (!Number.isFinite(dist[to])) {
        dist[to] = dist[at] + 1;
        queue.push(to);
      }
  return dist;
}
