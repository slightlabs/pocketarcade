import { pick, shuffle } from '../shared/iq/rules';

/** Pizza Parts: cut a pizza and cover the fractions that were ordered. */
export interface Frac {
  n: number;
  d: number;
}
export interface Wish {
  /** Which topping. */
  top: number;
  /** One fraction, or two to add. */
  parts: Frac[];
  /** Take the fraction away from a whole instead. */
  less?: boolean;
}
export interface Order {
  wishes: Wish[];
  /** How many slices it comes in; 0 for you to choose. */
  cut: number;
}
export const CUTS = [2, 3, 4, 5, 6, 8, 10, 12];
/** How many of `cut` slices a wish needs; not whole if the pizza is cut wrongly. */
export function slices(w: Wish, cut: number): number {
  const sum = w.parts.reduce((s, f) => s + (f.n * cut) / f.d, 0);
  return w.less ? cut - sum : sum;
}
/** Can this pizza be topped to order? */
export const fits = (o: Order, cut: number) => o.wishes.every((w) => Math.abs(slices(w, cut) - Math.round(slices(w, cut))) < 1e-9);
/** Does each wish have its slices? `tops` holds each slice's topping, or -1. */
export const right = (o: Order, tops: number[]) => o.wishes.every((w) => tops.filter((t) => t === w.top).length === slices(w, tops.length));

export function makeOrder(rng: () => number, level: number, i: number): Order {
  const top = Math.floor(rng() * 5);
  const part = (d: number): Frac => ({ n: 1 + Math.floor(rng() * (d - 1)), d });
  if (level < 5) {
    const d = pick(rng, level < 2 ? [2, 4, 3] : [3, 4, 5, 6, 8]);
    return { wishes: [{ top, parts: [level === 0 && i < 2 ? { n: 1, d } : part(d)] }], cut: d };
  }
  if (level < 10) return { wishes: [{ top, parts: [part(pick(rng, [2, 3, 4, 5, 6, 8]))] }], cut: 0 };
  if (level < 16) {
    const [d, cut] = pick(rng, [[2, 4], [2, 6], [2, 8], [3, 6], [4, 8], [5, 10], [3, 12], [4, 12]]);
    return { wishes: [{ top, parts: [part(d!)] }], cut: cut! };
  }
  if (level < 22) {
    // Two toppings on one pizza.
    const [a, b, cut] = pick(rng, [[4, 4, 4], [2, 4, 4], [2, 4, 8], [3, 6, 6], [4, 8, 8], [2, 3, 6], [3, 4, 12], [2, 5, 10]]);
    const [x, y] = shuffle(rng, [0, 1, 2, 3, 4]);
    return { wishes: [{ top: x!, parts: [{ n: 1, d: a! }] }, { top: y!, parts: [{ n: 1, d: b! }] }], cut: level < 19 ? cut! : 0 };
  }
  if (level % 2) return { wishes: [{ top, parts: [part(pick(rng, [4, 5, 6, 8, 10]))], less: true }], cut: 0 };
  const d = pick(rng, [4, 5, 6, 8, 10]);
  const a = 1 + Math.floor(rng() * (d - 2));
  const b = 1 + Math.floor(rng() * (d - a - 1));
  return { wishes: [{ top, parts: [{ n: a, d }, { n: b, d }] }], cut: 0 };
}
/** The fewest slices that will do. */
export const bestCut = (o: Order) => o.cut || CUTS.find((c) => fits(o, c))!;
