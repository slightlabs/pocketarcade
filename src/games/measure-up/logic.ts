import { pick } from '../shared/iq/rules';

/** Measure Up: cut, pour, weigh and warm to exactly the amount asked, by reading a scale. */
export type Tool = 'ribbon' | 'jug' | 'scales' | 'heat';
export interface Job {
  tool: Tool;
  /** The scale runs from 0 to here, with a number every `label` and a mark every `tick`. */
  max: number;
  label: number;
  tick: number;
  /** The smallest move. */
  step: number;
  ask: number;
  /** Where a ribbon begins. */
  from: number;
}
interface Band {
  max: number;
  label: number;
  tick: number;
  step: number;
}
const BANDS: Band[] = [
  { max: 10, label: 1, tick: 1, step: 1 },
  { max: 20, label: 5, tick: 1, step: 1 },
  { max: 20, label: 2, tick: 1, step: 1 },
  { max: 100, label: 10, tick: 10, step: 5 },
  { max: 100, label: 20, tick: 5, step: 5 },
  { max: 50, label: 10, tick: 2, step: 2 },
  { max: 100, label: 20, tick: 4, step: 4 },
  { max: 1000, label: 100, tick: 50, step: 50 },
  { max: 1000, label: 200, tick: 50, step: 50 },
  { max: 500, label: 100, tick: 25, step: 25 },
];
export const bandFor = (level: number) => BANDS[Math.min(BANDS.length - 1, Math.floor(level / 3))]!;

export function makeJob(rng: () => number, level: number, i: number): Job {
  const b = bandFor(level);
  const tools = ['ribbon', 'jug', 'scales', ...(b.max > 100 ? [] : ['heat' as const])] as const;
  const tool = tools[(i + level) % tools.length]!;
  const steps = b.max / b.step;
  // Skip the numbered marks, which need no working out, once past the first levels.
  const asks = Array.from({ length: steps - 1 }, (_, k) => (k + 1) * b.step).filter((v) => level < 3 || v % b.label !== 0);
  let ask = pick(rng, asks);
  let from = 0;
  if (tool === 'ribbon' && level >= 6) {
    // A ribbon that doesn't start at nought.
    const starts = Array.from({ length: steps }, (_, k) => k * b.step).filter((v) => v > 0 && v < b.max / 2 && v % b.label === 0);
    if (starts.length) from = pick(rng, starts);
    while (from + ask > b.max) ask = pick(rng, asks);
  }
  return { tool, ...b, ask, from };
}
export const unit = (j: Job) => (j.tool === 'ribbon' ? (j.max > 100 ? 'mm' : 'cm') : j.tool === 'jug' ? (j.max > 50 ? 'ml' : 'l') : j.tool === 'scales' ? (j.max > 50 ? 'g' : 'kg') : '°C');
