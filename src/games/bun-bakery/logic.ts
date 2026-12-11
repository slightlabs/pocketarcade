/** Bun Bakery: hundreds, tens and ones as crates, trays and single buns. */
export type Pile = [hundreds: number, tens: number, ones: number];
export const SIZE = [100, 10, 1] as const;
export const total = (p: Pile) => p[0] * 100 + p[1] * 10 + p[2];
export const digits = (n: number): Pile => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
/** Nothing that could be packed into something bigger. */
export const neat = (p: Pile, places: number) => p[2] < 10 && (places < 3 || p[1] < 10);

export interface Order {
  mode: 'make' | 'add' | 'take';
  /** The numbers on the order; two to add. */
  asks: number[];
  /** What is on the shelf, or null for as much as you like. */
  shelf: Pile | null;
  places: 2 | 3;
}
export const wanted = (o: Order) => o.asks.reduce((a, b) => a + b, 0);

/** Open a crate or a tray: one becomes ten of the next size down. */
export function open(p: Pile, place: 0 | 1): Pile | null {
  if (!p[place]) return null;
  const q: Pile = [...p];
  q[place]--;
  q[place + 1]! += 10;
  return q;
}
/** Pack ten into one of the next size up. */
export function pack(p: Pile, place: 1 | 2): Pile | null {
  if (p[place] < 10) return null;
  const q: Pile = [...p];
  q[place] -= 10;
  q[place - 1]!++;
  return q;
}

export function makeOrder(rng: () => number, level: number, i: number): Order {
  const between = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  if (level < 4) return { mode: 'make', asks: [between(level ? 21 : 11, level ? 99 : 45)], shelf: null, places: 2 };
  if (level < 9) {
    // Empty places are the tricky ones.
    const n = i === 1 ? between(1, 9) * 100 + between(1, 9) : i === 2 ? between(1, 9) * 100 + between(1, 9) * 10 : between(111, 999);
    return { mode: 'make', asks: [n], shelf: null, places: 3 };
  }
  const places = level < 21 ? 2 : 3;
  if ((level >= 9 && level < 15) || (level >= 21 && level < 26)) {
    for (;;) {
      const a = places === 2 ? between(13, 68) : between(115, 580);
      const b = places === 2 ? between(13, 68) : between(115, 380);
      const carry = (a % 10) + (b % 10) > 9;
      if (a + b < 10 ** places && (carry || level === 9)) return { mode: 'add', asks: [a, b], shelf: null, places };
    }
  }
  for (;;) {
    const have = places === 2 ? between(31, 98) : between(210, 940);
    const ask = places === 2 ? between(12, have - 4) : between(105, have - 12);
    const [h, t, u] = digits(have);
    const [, at, au] = digits(ask);
    if (u < au || (places === 3 && t < at && level > 27)) return { mode: 'take', asks: [ask], shelf: [h, t, u], places };
  }
}
