/** Rules shared by the IQ games' frame: levels, stars and endless mode. */

export const LEVELS = 30;

export const levelSeed = (level: number, attempt: number) => 90001 + level * 977 + attempt * 7919;

/** Hints cost a star each, but a solved puzzle always keeps one. */
export const finalStars = (stars: number, hints: number) => (stars <= 0 ? 0 : Math.max(1, Math.min(3, stars) - hints));

/** The last level open: one hard level never blocks the way, since two unsolved are open at a time. */
export function unlockedTo(stars: number[]): number {
  let gaps = 0;
  for (let i = 0; i < stars.length; i++) if (!stars[i] && ++gaps === 2) return i;
  return stars.length - 1;
}

export interface Endless {
  level: number;
  /** Good results in a row. */
  run: number;
  lives: number;
  /** Highest level reached. */
  peak: number;
}
/** Three stars, or two good results in a row, go up a level; one star or less costs a life and a level. */
export function endlessStep(e: Endless, stars: number): Endless {
  if (stars < 2) return { ...e, run: 0, lives: e.lives - 1, level: Math.max(0, e.level - 1) };
  const up = e.run + 1 >= 2 || stars === 3;
  const level = up ? e.level + 1 : e.level;
  return { ...e, run: up ? 0 : e.run + 1, level, peak: Math.max(e.peak, level) };
}

export const pick = <T>(rng: () => number, list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
export function shuffle<T>(rng: () => number, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}
/** Spread levels over bands: the band a level falls in, the last one holding for endless. */
export const band = <T>(level: number, bands: readonly T[]): T => bands[Math.min(bands.length - 1, Math.floor((level * bands.length) / LEVELS))]!;
