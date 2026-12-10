/**
 * Waggle: read the honeybee's dance and send foragers to the flowers.
 *
 * - A scout dances on the vertical comb. The angle of her waggle run, clockwise from straight up,
 *   is the flowers' bearing clockwise from the sun.
 * - The length of the run gives the distance: here a tenth of a second for every hundred metres.
 * - The sun crosses the sky through the day (east at dawn, south at noon, west at dusk), so the
 *   same dance points somewhere new by afternoon.
 * - Tap where you think the flowers are; the nearer you land, the more nectar comes home.
 */

export const MAX_M = 1500;
/** Seconds of waggling per metre. */
export const WAGGLE_PER_M = 0.001;
export const DANCES_PER_DAY = 6;

export interface Dance {
  /** Compass bearing of the flowers from the hive, degrees clockwise from north. */
  bearing: number;
  /** Metres from the hive. */
  dist: number;
  /** 1 to 3: richer patches fill more cells. */
  rich: number;
  /** Time of day, 0 at dawn (6:00) to 1 at dusk (18:00). */
  t: number;
}
export interface DayRule {
  sunRay: boolean;
  sun: boolean;
  rings: boolean;
  readout: boolean;
}
export const DAYS: DayRule[] = [
  { sunRay: true, sun: true, rings: true, readout: true },
  { sunRay: true, sun: true, rings: true, readout: true },
  { sunRay: true, sun: true, rings: true, readout: false },
  { sunRay: false, sun: true, rings: true, readout: false },
  { sunRay: false, sun: true, rings: true, readout: false },
  { sunRay: false, sun: true, rings: false, readout: false },
  { sunRay: false, sun: false, rings: true, readout: false },
  { sunRay: false, sun: false, rings: true, readout: false },
  { sunRay: false, sun: false, rings: false, readout: false },
  { sunRay: false, sun: false, rings: false, readout: false },
];
export const DAY_COUNT = DAYS.length;

const norm = (a: number) => ((a % 360) + 540) % 360 - 180;
/** The sun's compass bearing: east (90) at dawn, south (180) at noon, west (270) at dusk. */
export const sunAzimuth = (t: number) => 90 + 180 * t;
/** The dance angle on the comb, clockwise from up, in -180..180. */
export const danceAngle = (d: Pick<Dance, 'bearing' | 't'>) => norm(d.bearing - sunAzimuth(d.t));
export const waggleSeconds = (dist: number) => dist * WAGGLE_PER_M;
export const clock = (t: number) => {
  const mins = Math.round((6 + 12 * t) * 60);
  return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
};

/** Where a bearing and distance lie on the map, in metres east and south of the hive. */
export const place = (bearing: number, dist: number) => {
  const r = (bearing * Math.PI) / 180;
  return { x: Math.sin(r) * dist, y: -Math.cos(r) * dist };
};
/** Patch radius in metres. */
export const PATCH_M = 110;
/** Nectar from a guess: full inside the patch, falling to nothing 500 m beyond it. */
export function nectar(d: Dance, x: number, y: number): number {
  const p = place(d.bearing, d.dist);
  const err = Math.hypot(p.x - x, p.y - y);
  const k = Math.max(0, 1 - Math.max(0, err - PATCH_M) / 500);
  return Math.round(k * d.rich * 10);
}
export const best = (dances: Dance[]) => dances.reduce((a, d) => a + d.rich * 10, 0);

/** A day's dances, spread from morning to evening. */
export function dayDances(rng: () => number): Dance[] {
  return Array.from({ length: DANCES_PER_DAY }, (_, i) => ({
    bearing: Math.floor(rng() * 72) * 5,
    dist: 200 + Math.floor(rng() * 12) * 100,
    rich: 1 + Math.floor(rng() * 3),
    t: (i + 0.3 + rng() * 0.5) / DANCES_PER_DAY,
  }));
}
export const daySeed = (n: number) => 5300 + n * 71;
/** Stars from the share of the best possible nectar. */
export const starsFor = (got: number, most: number) => {
  const f = most ? got / most : 0;
  return f >= 0.85 ? 3 : f >= 0.7 ? 2 : f >= 0.5 ? 1 : 0;
};
