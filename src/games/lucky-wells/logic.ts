import { shuffle } from '../shared/iq/rules';

/** Lucky Wells: each well pays with a chance you can't see. Find the best with few buckets. */
export interface Well {
  /** Chance of a coin, 0 to 1. */
  luck: number;
  /** Coins each time it pays. */
  pays: number;
}
export interface Puzzle {
  wells: Well[];
  buckets: number;
  /** The wells after the rain moves, and from which bucket. */
  later: Well[] | null;
  turn: number;
}
export const worth = (w: Well) => w.luck * w.pays;
export const wellsAt = (p: Puzzle, bucket: number) => (p.later && bucket >= p.turn ? p.later : p.wells);

export interface Band {
  wells: number;
  buckets: number;
  /** How much better the best well is than the next. */
  gap: number;
  rain: boolean;
  mixed: boolean;
}
export function bandFor(level: number): Band {
  const wells = Math.min(6, 2 + Math.floor((level + 1) / 4));
  return { wells, buckets: 18 + wells * 3 + (level >= 12 && level < 22 ? 6 : 0), gap: Math.max(0.15, 0.36 - level * 0.007), rain: level >= 12 && level < 22 && level % 2 === 0 || level >= 26, mixed: level >= 15 && level % 2 === 1 };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  const deal = (): Well[] => {
    const best = 0.6 + rng() * 0.25;
    const worths = [best, ...Array.from({ length: b.wells - 1 }, (_, i) => Math.max(0.05, best - b.gap - (i ? rng() * 0.3 : 0)))];
    return shuffle(rng, worths.map((w): Well => {
      const pays = b.mixed ? 1 + Math.floor(rng() * 3) : 1;
      return { luck: w / pays, pays };
    }));
  };
  const wells = deal();
  let later: Well[] | null = null;
  const top = (list: Well[]) => list.indexOf(list.reduce((x, y) => (worth(y) > worth(x) ? y : x)));
  if (b.rain) {
    do later = shuffle(rng, wells);
    while (top(later) === top(wells));
  }
  const buckets = b.buckets + (b.rain ? 8 : 0);
  return { wells, buckets, later, turn: Math.floor(buckets * (0.4 + rng() * 0.2)) };
}

/** A chance drawn from what has been seen of a well: a Beta(1 + hits, 1 + misses) number. */
function guess(rng: () => number, hits: number, misses: number): number {
  const u = Array.from({ length: hits + misses + 1 }, rng).sort((a, b) => a - b);
  return u[hits]!;
}
/** What a sensible player would expect to get from the wells they choose (Thompson sampling). */
export function botScore(rng: () => number, p: Puzzle, runs = 60): number {
  let sum = 0;
  for (let r = 0; r < runs; r++) {
    const seen: boolean[][] = p.wells.map(() => []);
    for (let t = 0; t < p.buckets; t++) {
      const now = wellsAt(p, t);
      let best = 0;
      let top = -1;
      now.forEach((w, i) => {
        // If the rain may move, only trust the last few.
        const s = p.later ? seen[i]!.slice(-8) : seen[i]!;
        const hits = s.filter(Boolean).length;
        // A well that pays more is expected to pay less often.
        const g = guess(rng, hits, s.length - hits + (w.pays - 1) * 2) * w.pays;
        if (g > top) {
          top = g;
          best = i;
        }
      });
      sum += worth(now[best]!);
      seen[best]!.push(rng() < now[best]!.luck);
    }
  }
  return sum / runs;
}
export const randomScore = (p: Puzzle) => Array.from({ length: p.buckets }, (_, t) => wellsAt(p, t).reduce((s, w) => s + worth(w), 0) / p.wells.length).reduce((a, b) => a + b, 0);

/** Stars for the wells chosen, not for how lucky the buckets were. */
export function starsFor(score: number, bot: number, random: number): number {
  const k = (score - random) / Math.max(0.01, bot - random);
  return k >= 0.9 ? 3 : k >= 0.55 ? 2 : k >= 0.2 ? 1 : 0;
}
