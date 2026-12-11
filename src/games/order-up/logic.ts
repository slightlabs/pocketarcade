/**
 * Order Up: a queue of customers. The newest one says their order; the one at the window,
 * a few customers earlier, is waiting for theirs. Serve from memory while learning the next.
 */
export const DISHES = ['🍜', '🍣', '🥟', '🍙', '🍤', '🍛'];
export const DRINKS = ['🍵', '🥤', '🍺'];

export interface Order {
  dish: number;
  /** -1 when the level has no drinks. */
  drink: number;
}
export interface Band {
  /** How many customers back the window is. */
  back: number;
  dishes: number;
  drinks: boolean;
  /** Seconds each customer waits; 0 for no limit. */
  patience: number;
  customers: number;
}
export function bandFor(level: number): Band {
  const customers = Math.min(16, 8 + Math.floor(level / 4));
  if (level < 5) return { back: 1, dishes: 4 + Math.min(2, Math.floor(level / 2)), drinks: false, patience: 0, customers };
  if (level < 12) return { back: 2, dishes: 5 + (level > 7 ? 1 : 0), drinks: false, patience: level < 8 ? 0 : 10, customers };
  if (level < 16) return { back: 2, dishes: 6, drinks: true, patience: 12, customers };
  if (level < 22) return { back: 3, dishes: 6, drinks: false, patience: level < 18 ? 0 : 9, customers };
  if (level < 26) return { back: 3, dishes: 6, drinks: true, patience: 12, customers };
  return { back: 4, dishes: 6, drinks: false, patience: Math.max(6, 12 - (level - 26)), customers };
}

/** Orders for a level: about one in four repeats a recent one, to trip up guessing. */
export function makeOrders(rng: () => number, b: Band): Order[] {
  const out: Order[] = [];
  const one = (): Order => ({ dish: Math.floor(rng() * b.dishes), drink: b.drinks ? Math.floor(rng() * DRINKS.length) : -1 });
  while (out.length < b.customers) {
    const lure = out[out.length - 1 - Math.floor(rng() * b.back)];
    const o = lure && rng() < 0.25 ? { ...lure } : one();
    const prev = out.slice(-2);
    // Never the same order three times running.
    if (prev.length === 2 && prev.every((q) => q.dish === o.dish && q.drink === o.drink)) continue;
    out.push(o);
  }
  return out;
}

export interface Run {
  band: Band;
  orders: Order[];
  /** Customers who have arrived. */
  arrived: number;
  served: number;
  misses: number;
}
export const startRun = (rng: () => number, level: number): Run => {
  const band = bandFor(level);
  return { band, orders: makeOrders(rng, band), arrived: 1, served: 0, misses: 0 };
};
/** At the start the queue fills up before anyone is served. */
export const filling = (r: Run) => r.arrived - r.served <= r.band.back && r.arrived < r.orders.length;
export const over = (r: Run) => r.misses >= MAX_MISSES || r.served >= r.orders.length;
export const MAX_MISSES = 3;
/** The newest customer says their order until the next thing happens. */
export function arrive(r: Run): void {
  if (r.arrived < r.orders.length) r.arrived++;
}
/** Serve the window customer; returns whether it was right. Pass null when they gave up waiting. */
export function serve(r: Run, o: Order | null): boolean {
  const want = r.orders[r.served]!;
  const ok = !!o && o.dish === want.dish && o.drink === want.drink;
  if (!ok) r.misses++;
  r.served++;
  arrive(r);
  return ok;
}
export const starsFor = (misses: number) => Math.max(0, 3 - misses);
