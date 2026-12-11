import { pick, shuffle } from '../shared/iq/rules';

/**
 * Ferryman: get everyone over the river. A crossing carries whoever is aboard; at least one must
 * be able to row, and nobody may be left in bad company on either bank.
 */
export interface Passenger {
  icon: string;
  /** Can row the boat. */
  rows: boolean;
  weight: number;
  /** Minutes to row across; the boat goes at the slowest one's pace. */
  time: number;
}
export interface Puzzle {
  kind: 'feud' | 'weight' | 'crowd' | 'clock';
  who: Passenger[];
  seats: number;
  /** The most the boat can carry. */
  load: number;
  /** Pairs [eater, eaten] who can't be left without passenger 0. */
  feuds: [number, number][];
  /** For crowds: passengers below this index must never be outnumbered by the rest on a bank. */
  split: number;
  /** Fewest crossings, or fewest minutes when there is a clock. */
  par: number;
}
/** Who is on the far bank (one bit each), and whether the boat is there. */
export interface State {
  far: number;
  over: boolean;
}
export const START: State = { far: 0, over: false };
export const everyone = (p: Pick<Puzzle, 'who'>) => (1 << p.who.length) - 1;
const bits = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};

/** What goes wrong on a bank holding this set: a pair, 'crowd', or null if all is well. */
export function trouble(p: Puzzle, bank: number): [number, number] | 'crowd' | null {
  if (p.kind === 'feud' && !(bank & 1)) for (const [a, b] of p.feuds) if (bank & (1 << a) && bank & (1 << b)) return [a, b];
  if (p.kind === 'crowd') {
    const low = bank & ((1 << p.split) - 1);
    if (low && bits(bank) - bits(low) > bits(low)) return 'crowd';
  }
  return null;
}
/** May this group sail together? */
export function canSail(p: Puzzle, group: number): boolean {
  if (!group || bits(group) > p.seats) return false;
  let load = 0;
  let rower = false;
  p.who.forEach((w, i) => {
    if (!(group & (1 << i))) return;
    load += w.weight;
    rower ||= w.rows;
  });
  return rower && load <= p.load;
}
export const cost = (p: Puzzle, group: number) => (p.kind === 'clock' ? Math.max(...p.who.map((w, i) => (group & (1 << i) ? w.time : 0))) : 1);
export function cross(s: State, group: number): State {
  return { far: s.over ? s.far & ~group : s.far | group, over: !s.over };
}
export function problem(p: Puzzle, s: State): [number, number] | 'crowd' | null {
  return trouble(p, s.far) ?? trouble(p, everyone(p) & ~s.far);
}

/** The cheapest way to finish from here: the groups to send, in order. */
export function solve(p: Puzzle, from: State = START): { cost: number; groups: number[] } | null {
  const all = everyone(p);
  const sail: number[] = [];
  for (let g = 1; g <= all; g++) if (canSail(p, g)) sail.push(g);
  const id = (s: State) => s.far * 2 + (s.over ? 1 : 0);
  const best = new Map<number, { cost: number; prev: number; group: number }>([[id(from), { cost: 0, prev: -1, group: 0 }]]);
  // Costs are small whole numbers, so a list of buckets serves as the queue.
  const buckets: State[][] = [[from]];
  for (let c = 0; c < buckets.length; c++) {
    for (const s of buckets[c] ?? []) {
      if (best.get(id(s))!.cost < c) continue;
      if (s.far === all) {
        const groups: number[] = [];
        for (let k = best.get(id(s))!; k.prev >= 0; k = best.get(k.prev)!) groups.unshift(k.group);
        return { cost: c, groups };
      }
      const here = s.over ? s.far : all & ~s.far;
      for (const g of sail) {
        if (g & ~here) continue;
        const next = cross(s, g);
        if (problem(p, next)) continue;
        const n = c + cost(p, g);
        const was = best.get(id(next));
        if (was && was.cost <= n) continue;
        best.set(id(next), { cost: n, prev: id(s), group: g });
        (buckets[n] ??= []).push(next);
      }
    }
  }
  return null;
}

const one = (icon: string, rows: boolean, weight = 1, time = 1): Passenger => ({ icon, rows, weight, time });
const base = { feuds: [] as [number, number][], split: 0, par: 0, load: 99 };

/** Creatures, each tempted by the next. */
const CAST = ['🐺', '🐑', '🥬', '🦊', '🐔', '🌽', '🐱', '🐭', '🧀'];
/** The farmer and some animals and food, with temptations enough to need at least `least` crossings. */
function feud(rng: () => number, k: number, seats: number, least: number): Puzzle {
  for (let t = 0; ; t++) {
    const icons = shuffle(rng, CAST).slice(0, k);
    const pairs: [number, number][] = [];
    for (let a = 1; a <= k; a++) for (let b = 1; b <= k; b++) if (a !== b && eats(icons[a - 1]!, icons[b - 1]!)) pairs.push([a, b]);
    if (pairs.length < Math.min(2, k - 1)) continue;
    const p: Puzzle = { ...base, kind: 'feud', who: [one('🧑', true), ...icons.map((i) => one(i, false))], seats, feuds: pairs };
    const s = solve(p);
    // Settle for less if a hard one doesn't turn up.
    if (s && s.cost >= least - Math.floor(t / 150)) return { ...p, par: s.cost };
  }
}
const FOOD: Record<string, string> = { '🐺': '🐑🐔🐱', '🦊': '🐔🐭🐑', '🐱': '🐭🐔', '🐑': '🥬🌽', '🐔': '🌽🥬', '🐭': '🧀🌽' };
export const eats = (a: string, b: string) => (FOOD[a] ?? '').includes(b);

function weight(grown: number, kids: number, bags: number): Puzzle {
  const who = [...Array.from({ length: grown }, (_, i) => one(['🧔', '👩', '👨', '👵'][i % 4]!, true, 2)), ...Array.from({ length: kids }, (_, i) => one(i % 2 ? '👧' : '👦', true)), ...Array.from({ length: bags }, () => one('🎒', false))];
  return { ...base, kind: 'weight', who, seats: 2, load: 2 };
}
function crowd(n: number, seats: number, rowers: number): Puzzle {
  const who = [...Array.from({ length: n }, () => one('🧙', true)), ...Array.from({ length: n }, (_, i) => one('👹', i < rowers))];
  return { ...base, kind: 'crowd', who, seats, split: n };
}
function clock(times: number[]): Puzzle {
  return { ...base, kind: 'clock', who: times.map((t, i) => one(['🐇', '🐕', '🐖', '🐄', '🐢', '🐌'][i]!, true, 1, t)), seats: 2 };
}
function randomClock(rng: () => number, n: number): Puzzle {
  const times = [1 + Math.floor(rng() * 2)];
  while (times.length < n) times.push(times[times.length - 1]! + 1 + Math.floor(rng() * 4));
  return clock(times);
}
const withPar = (p: Puzzle): Puzzle => ({ ...p, par: solve(p)!.cost });

export function makePuzzle(rng: () => number, level: number): Puzzle {
  const fixed: (() => Puzzle)[] = [
    () => feud(rng, 2, 2, 3),
    () => ({ ...base, kind: 'feud', who: [one('🧑', true), one('🐺', false), one('🐑', false), one('🥬', false)], seats: 2, feuds: [[1, 2], [2, 3]] }),
    () => feud(rng, 3, 2, 7),
    () => feud(rng, 4, 3, 5),
    () => feud(rng, 4, 3, 7),
    () => weight(1, 2, 0),
    () => weight(2, 2, 0),
    () => weight(1, 2, 1),
    () => weight(2, 2, 1),
    () => crowd(2, 2, 2),
    () => crowd(3, 2, 3),
    () => feud(rng, 5, 3, 7),
    () => weight(3, 2, 0),
    () => feud(rng, 5, 3, 9),
    () => clock([1, 2, 5]),
    () => clock([1, 2, 5, 10]),
    () => randomClock(rng, 4),
    () => clock([1, 3, 4, 6, 9]),
    () => crowd(3, 2, 1),
    () => crowd(4, 3, 4),
    () => feud(rng, 5, 3, 9),
    () => randomClock(rng, 5),
    () => weight(3, 2, 2),
    () => feud(rng, 6, 3, 9),
    () => crowd(5, 3, 5),
    () => randomClock(rng, 6),
    () => feud(rng, 6, 3, 11),
    () => crowd(4, 3, 2),
    () => feud(rng, 6, 3, 11),
    () => randomClock(rng, 6),
  ];
  const make = fixed[level] ?? pick(rng, [() => feud(rng, 5 + Math.floor(rng() * 2), 3, 9), () => randomClock(rng, 6), () => crowd(4, 3, 2), () => weight(3, 2, 2)]);
  return withPar(make());
}

export const starsFor = (spent: number, par: number) => (spent <= par ? 3 : spent <= Math.ceil(par * 1.25) + 1 ? 2 : 1);
