import { pick, shuffle } from '../shared/iq/rules';

/** Bubble Bonds: pop the bubbles that go together to make the number. */
export type Rule = 'add' | 'gap' | 'times';
export interface Goal {
  rule: Rule;
  target: number;
  /** How many bubbles to choose. */
  need: 2 | 3;
  /** Numbers come in steps of this. */
  step: number;
}
export const SLOTS = 8;

export function makes(goal: Goal, picked: number[]): number {
  if (goal.rule === 'gap') return Math.abs(picked[0]! - picked[1]!);
  if (goal.rule === 'times') return picked.reduce((a, b) => a * b, 1);
  return picked.reduce((a, b) => a + b, 0);
}

export function makeGoal(rng: () => number, level: number, i: number): Goal {
  const add = (target: number, step = 1, need: 2 | 3 = 2): Goal => ({ rule: 'add', target, need, step });
  if (level < 4) return add(i || level < 2 ? 10 : pick(rng, [7, 8, 9]));
  if (level < 8) return add(i ? 20 : pick(rng, [12, 15, 16, 18]));
  if (level < 11) return add(100, 10);
  if (level < 14) return add(i ? 20 : 10 + level - 11, 1, 3);
  if (level < 17) return add(100, 5);
  if (level < 20) return { rule: 'gap', target: pick(rng, i ? [6, 7, 8, 9] : [3, 4, 5]), need: 2, step: 1 };
  if (level < 24) return add(i ? 100 : 50);
  if (level < 27) return { rule: 'times', target: pick(rng, i ? [24, 30, 36, 40] : [12, 16, 18, 20]), need: 2, step: 1 };
  return i % 2 ? add(100, 10, 3) : add(pick(rng, [30, 40, 50]), 1, 3);
}

/** Bubbles that make the number. */
export function group(rng: () => number, g: Goal): number[] {
  const between = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  if (g.rule === 'gap') {
    const a = between(1, 20 - g.target);
    return [a, a + g.target];
  }
  if (g.rule === 'times') {
    const f = [2, 3, 4, 5, 6, 8, 9, 10].filter((k) => g.target % k === 0 && g.target / k <= 12);
    const a = pick(rng, f);
    return [a, g.target / a];
  }
  const all = g.target / g.step;
  const a = between(1, all - g.need + 1);
  if (g.need === 2) return [a * g.step, (all - a) * g.step];
  const b = between(1, all - a - 1);
  return [a, b, all - a - b].map((v) => v * g.step);
}

export function fill(rng: () => number, g: Goal): number[] {
  const out: number[] = [];
  while (out.length + g.need <= SLOTS) {
    let next = group(rng, g);
    // Different groups make a better puzzle.
    for (let t = 0; t < 12 && next.some((v) => out.includes(v)); t++) next = group(rng, g);
    out.push(...next);
  }
  while (out.length < SLOTS) out.push(group(rng, g)[0]!);
  return shuffle(rng, out);
}

/** Bubbles, by place, that make the number. */
export function find(g: Goal, values: number[]): number[] | null {
  const walk = (from: number, got: number[]): number[] | null => {
    if (got.length === g.need) return makes(g, got.map((k) => values[k]!)) === g.target ? got : null;
    for (let k = from; k < values.length; k++) {
      const r = walk(k + 1, [...got, k]);
      if (r) return r;
    }
    return null;
  };
  return walk(0, []);
}
