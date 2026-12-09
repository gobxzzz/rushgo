export type Sport = 'running' | 'cycling';

export const GPS_RULES = {
  maxAccuracyM: 35,
  minMoveM: 3,
  maxSpeedMps: { running: 15, cycling: 35 },
  maxConsecutiveSpeedRejects: 5,
} as const;

export function haversineM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type Verdict =
  | { accept: true; distM: number }
  | { accept: false; reason: 'accuracy' | 'still' | 'speed' | 'time' };

export function judgePoint(
  prev: { lat: number; lng: number; t: number } | null,
  next: { lat: number; lng: number; t: number; acc: number | null },
  sport: Sport,
): Verdict {
  if (next.acc != null && next.acc > GPS_RULES.maxAccuracyM) return { accept: false, reason: 'accuracy' };
  if (!prev) return { accept: true, distM: 0 };

  const dtS = (next.t - prev.t) / 1000;
  if (dtS <= 0) return { accept: false, reason: 'time' };

  const d = haversineM(prev, next);
  if (d < GPS_RULES.minMoveM) return { accept: false, reason: 'still' };
  if (d / dtS > GPS_RULES.maxSpeedMps[sport]) return { accept: false, reason: 'speed' };

  return { accept: true, distM: d };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}