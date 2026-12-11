import { pick, shuffle } from '../shared/iq/rules';

/** Zoo Charts: tallies, pictograms and bar charts. */
export type Show = 'animals' | 'tally';
export interface Chart {
  /** Which animals, by number. */
  kinds: number[];
  counts: number[];
  /** What a line of the chart, or a picture, is worth. */
  step: number;
  style: 'bars' | 'pictures';
}
export type Question =
  | { ask: 'count'; a: number }
  | { ask: 'more'; a: number; b: number }
  | { ask: 'both'; a: number; b: number }
  | { ask: 'all' }
  | { ask: 'most' }
  | { ask: 'fewest' };
export type Job = { mode: 'build'; chart: Chart; show: Show } | { mode: 'ask'; chart: Chart; q: Question; options: number[]; answer: number };
export const ROWS = 8;
export const ANIMALS = 8;

/** The answer: a number, or for most and fewest which column. */
export function answerTo(c: Chart, q: Question): number {
  switch (q.ask) {
    case 'count':
      return c.counts[q.a]!;
    case 'more':
      return c.counts[q.a]! - c.counts[q.b]!;
    case 'both':
      return c.counts[q.a]! + c.counts[q.b]!;
    case 'all':
      return c.counts.reduce((x, y) => x + y, 0);
    case 'most':
      return c.counts.indexOf(Math.max(...c.counts));
    case 'fewest':
      return c.counts.indexOf(Math.min(...c.counts));
  }
}
/** The smallest change on a chart. */
export const unitOf = (step: number) => (step === 2 ? 1 : step === 10 ? 5 : step);

export function makeJob(rng: () => number, level: number, i: number): Job {
  const columns = level < 3 ? 3 : 4;
  const kinds = shuffle(rng, Array.from({ length: ANIMALS }, (_, k) => k)).slice(0, columns);
  const build = i % 2 === 0 && (level < 12 || (level >= 20 && i === 0));
  const pictures = !build && (level >= 12 && level < 20);
  const step = level < 6 ? 1 : level < 12 ? 2 : pictures ? pick(rng, level < 14 ? [2] : level < 17 ? [2, 10] : [2, 5, 10]) : level < 24 ? 2 : pick(rng, [5, 10]);
  const unit = pictures && step === 5 ? 5 : unitOf(step);
  const most = build && step > 2 ? 4 * step : pictures ? 5 * step : ROWS * step;
  const units = Math.floor(Math.min(most, build && level < 6 ? 6 : 99) / unit);
  let counts: number[];
  do counts = kinds.map(() => (1 + Math.floor(rng() * units)) * unit);
  while (new Set(counts).size < columns);
  const chart: Chart = { kinds, counts, step, style: pictures ? 'pictures' : 'bars' };
  if (build) return { mode: 'build', chart, show: level < 5 ? 'animals' : 'tally' };

  const [x, y] = shuffle(rng, kinds.map((_, k) => k));
  const [a, b] = counts[x!]! > counts[y!]! ? [x!, y!] : [y!, x!];
  const asks: Question['ask'][] = level < 3 ? ['most', 'fewest', 'count'] : level < 6 ? ['count', 'more'] : level < 10 ? ['more', 'both', 'count'] : ['more', 'both', 'all'];
  const ask = pick(rng, asks);
  const q: Question = ask === 'count' ? { ask, a } : ask === 'more' || ask === 'both' ? { ask, a, b } : { ask };
  const answer = answerTo(chart, q);
  if (ask === 'most' || ask === 'fewest') return { mode: 'ask', chart, q, options: kinds.map((_, k) => k), answer };
  // Wrong answers near the right one, and some likely slips.
  const near = [answer + unit, answer - unit, answer + step, answer + 2 * unit, counts[a]!, counts[b]!, answer + 10].filter((v) => v > 0 && v !== answer);
  const options = shuffle(rng, [answer, ...shuffle(rng, [...new Set(near)]).slice(0, 3)]);
  return { mode: 'ask', chart, q, options, answer };
}
