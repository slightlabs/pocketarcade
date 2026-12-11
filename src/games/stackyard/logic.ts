/** Stackyard: load containers in number order, moving as few out of the way as you can. */
export interface Yard {
  /** Each stack from the ground up. */
  stacks: number[][];
  /** The container the ship wants next. */
  next: number;
}
export interface Puzzle {
  yard: Yard;
  height: number;
  count: number;
  par: number;
}
export type Lift = [from: number, to: number];

/** The ship takes whatever it can reach. */
export function load(y: Yard): Yard {
  let { stacks, next } = y;
  for (;;) {
    const i = stacks.findIndex((s) => s[s.length - 1] === next);
    if (i < 0) return { stacks, next };
    stacks = stacks.map((s, k) => (k === i ? s.slice(0, -1) : s));
    next++;
  }
}
export function lift(y: Yard, [from, to]: Lift, height: number): Yard | null {
  const a = y.stacks[from]!;
  const b = y.stacks[to]!;
  if (from === to || !a.length || b.length >= height) return null;
  const box = a[a.length - 1]!;
  return load({ stacks: y.stacks.map((s, k) => (k === from ? s.slice(0, -1) : k === to ? [...s, box] : s)), next: y.next });
}
/** Containers sitting on one the ship wants sooner: each must be lifted at least once. */
export function blocking(y: Yard): number {
  let n = 0;
  for (const s of y.stacks) {
    let low = Infinity;
    for (const box of s) {
      if (box > low) n++;
      low = Math.min(low, box);
    }
  }
  return n;
}
export const empty = (y: Yard) => y.stacks.every((s) => !s.length);

/** The fewest lifts from here, or null if it takes too long to work out. */
export function solve(y: Yard, height: number, budget = 60000): Lift[] | null {
  let nodes = 0;
  const path: Lift[] = [];
  const search = (s: Yard, left: number, cameTo: number): boolean => {
    if (empty(s)) return true;
    if (blocking(s) > left || ++nodes > budget) return false;
    const tried = new Set<string>();
    for (let a = 0; a < s.stacks.length; a++) {
      // Lifting the same container twice running is a waste.
      if (!s.stacks[a]!.length || a === cameTo) continue;
      for (let b = 0; b < s.stacks.length; b++) {
        const t = lift(s, [a, b], height);
        if (!t) continue;
        // Two empty stacks are as good as each other.
        const key = `${a} ${s.stacks[b]!.join()}`;
        if (tried.has(key)) continue;
        tried.add(key);
        path.push([a, b]);
        if (search(t, left - 1, t.next === s.next ? b : -1)) return true;
        path.pop();
      }
    }
    return false;
  };
  for (let depth = blocking(y); depth < 40 && nodes <= budget; depth++) if (search(y, depth, -1)) return path;
  return null;
}

export interface Band {
  stacks: number;
  height: number;
  count: number;
  least: number;
}
export function bandFor(level: number): Band {
  const stacks = level < 4 ? 3 : level < 12 ? 4 : level < 22 ? 5 : 6;
  const height = level < 4 ? 3 : level < 18 ? 4 : 5;
  return { stacks, height, count: Math.min(5 + Math.floor(level * 0.45), stacks * height - height), least: 2 + Math.floor(level * 0.3) };
}
export function makePuzzle(rng: () => number, level: number): Puzzle {
  const b = bandFor(level);
  let best: Puzzle | null = null;
  for (let t = 0; t < 60 || !best; t++) {
    const boxes = Array.from({ length: b.count }, (_, i) => i + 1);
    const stacks: number[][] = Array.from({ length: b.stacks }, () => []);
    while (boxes.length) {
      const box = boxes.splice(Math.floor(rng() * boxes.length), 1)[0]!;
      const room = stacks.filter((s) => s.length < b.height);
      room[Math.floor(rng() * room.length)]!.push(box);
    }
    // The ship must not start by taking something.
    if (stacks.some((s) => s[s.length - 1] === 1)) continue;
    const yard = { stacks, next: 1 };
    if (blocking(yard) > b.least + 3) continue;
    const path = solve(yard, b.height, 20000);
    if (!path) continue;
    const p = { yard, height: b.height, count: b.count, par: path.length };
    if (p.par >= b.least && p.par <= b.least + 3) return p;
    if (!best || Math.abs(p.par - b.least) < Math.abs(best.par - b.least)) best = p;
  }
  return best;
}

export const starsFor = (lifts: number, par: number) => (lifts <= par ? 3 : lifts <= par + 1 + Math.floor(par / 4) ? 2 : 1);
