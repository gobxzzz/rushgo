interface XY { x: number; y: number }

function toMeters(points: { lat: number; lng: number }[]): XY[] {
  const lat0 = points.reduce((s, p) => s + p.lat, 0) / Math.max(1, points.length);
  const kx = Math.cos((lat0 * Math.PI) / 180) * 111_320;
  const ky = 110_540;
  return points.map((p) => ({ x: p.lng * kx, y: p.lat * ky }));
}

function distToSegment(p: XY, a: XY, b: XY): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function simplifyPoints<T extends { lat: number; lng: number }>(points: T[], epsilonM: number): T[] {
  const n = points.length;
  if (n <= 2) return points;

  const xy = toMeters(points);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;

  const stack: [number, number][] = [[0, n - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxD = -1;
    let idx = -1;
    for (let i = start + 1; i < end; i++) {
      const d = distToSegment(xy[i], xy[start], xy[end]);
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (idx !== -1 && maxD > epsilonM) {
      keep[idx] = 1;
      stack.push([start, idx], [idx, end]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}

export function simplifyToMax<T extends { lat: number; lng: number }>(
  points: T[],
  maxPoints: number,
  startEpsilonM = 1,
): T[] {
  if (points.length <= maxPoints) return points;
  let eps = startEpsilonM;
  let out = points;
  while (out.length > maxPoints && eps < 1000) {
    out = simplifyPoints(points, eps);
    eps *= 1.6;
  }
  return out;
}