/**
 * Lockflight: work boats up and down a flight of canal locks, saving water.
 *
 * The flight runs downhill from the top reservoir to the bottom pound, through locks and
 * short pounds between them.
 * - A lock is empty or full.
 * - A short pound holds a few units of water, up to its brim.
 * - Running a paddle lets one unit of water fall through the gate below a section: a full lock
 *   empties into the section below it, the top reservoir fills the lock under it, a pound gives a unit.
 *   Water falling into a full lock, or a pound at its brim, spills over the weir and is lost.
 * - A gate opens when the water is level on both sides: the lock above it empty, the lock below it full.
 * - A lock holds one boat. A pound with a boat in it can't be drained dry.
 * - Every unit drawn from the top reservoir counts. Par is the least water any plan needs.
 */

export type Section = { kind: 'top' } | { kind: 'bottom' } | { kind: 'lock' } | { kind: 'pound'; brim: number };
export interface Boat {
  at: number;
  /** Where it's going: 0 is the top reservoir, the last section the bottom pound. */
  to: number;
}
export interface State {
  /** Water per section: locks 0 or 1, pounds 0..brim; ends are ignored. */
  water: number[];
  boats: Boat[];
  used: number;
  spilt: number;
}
export interface Flight {
  sections: Section[];
  start: State;
  par: number;
}

const passable = (f: Flight['sections'], s: State, a: number) => {
  // The gate between section a and a+1.
  const A = f[a]!;
  const B = f[a + 1]!;
  return (A.kind !== 'lock' || s.water[a] === 0) && (B.kind !== 'lock' || s.water[a + 1] === 1);
};
export const gateOpen = (fl: Flight, s: State, a: number) => passable(fl.sections, s, a);

/** Can water fall through the gate below section a? */
export function canRun(fl: Flight, s: State, a: number): boolean {
  const A = fl.sections[a]!;
  if (a < 0 || a >= fl.sections.length - 1) return false;
  if (A.kind === 'top') return true;
  if (A.kind === 'lock') return s.water[a] === 1;
  if (A.kind === 'pound') return s.water[a]! > (s.boats.some((b) => b.at === a) ? 1 : 0);
  return false;
}

/** Run the paddle in the gate below section a: one unit of water falls. */
export function runPaddle(fl: Flight, s: State, a: number): State | null {
  if (!canRun(fl, s, a)) return null;
  const water = [...s.water];
  let used = s.used;
  let spilt = s.spilt;
  const A = fl.sections[a]!;
  const B = fl.sections[a + 1]!;
  if (A.kind === 'top') used++;
  else water[a]! -= 1;
  if (B.kind === 'lock') {
    if (water[a + 1] === 1) spilt++;
    else water[a + 1] = 1;
  } else if (B.kind === 'pound') {
    if (water[a + 1]! >= B.brim) spilt++;
    else water[a + 1]! += 1;
  }
  return { water, boats: s.boats, used, spilt };
}

/** Move boat i one section along (dir -1 up, +1 down) through an open gate. */
export function moveBoat(fl: Flight, s: State, i: number, dir: -1 | 1): State | null {
  const b = s.boats[i]!;
  const to = b.at + dir;
  if (to < 0 || to >= fl.sections.length) return null;
  if (!passable(fl.sections, s, Math.min(b.at, to))) return null;
  const T = fl.sections[to]!;
  if (T.kind === 'lock' && s.boats.some((o) => o.at === to)) return null;
  if (T.kind === 'pound' && s.water[to] === 0) return null;
  const boats = s.boats.map((o, j) => (j === i ? { ...o, at: to } : o));
  return { ...s, boats };
}

export const finished = (s: State) => s.boats.every((b) => b.at === b.to);

const key = (s: State) => `${s.water.join('')}|${s.boats.map((b) => `${b.at}>${b.to}`).sort().join(',')}`;

/** Least water from the top reservoir that gets every boat home (0-1 BFS: only drawing water costs). */
export function leastWater(fl: Flight, limit = 200000): number {
  const seen = new Map<string, number>();
  const deque: State[] = [fl.start];
  seen.set(key(fl.start), 0);
  let n = 0;
  while (deque.length && n++ < limit) {
    const s = deque.shift()!;
    if (seen.get(key(s))! < s.used) continue;
    if (finished(s)) return s.used;
    const next: State[] = [];
    for (let a = 0; a < fl.sections.length - 1; a++) {
      const r = runPaddle(fl, s, a);
      if (r) next.push(r);
    }
    s.boats.forEach((_, i) => {
      for (const d of [-1, 1] as const) {
        const r = moveBoat(fl, s, i, d);
        if (r) next.push(r);
      }
    });
    for (const r of next) {
      const k = key(r);
      const old = seen.get(k);
      if (old !== undefined && old <= r.used) continue;
      seen.set(k, r.used);
      if (r.used === s.used) deque.unshift(r);
      else deque.push(r);
    }
  }
  return -1;
}

/**
 * A flight from a short plan:
 * - 'L' is a lock, full ('F') or empty ('L').
 * - A digit is a pound holding that much water, with a brim of 3.
 * - Boats are [start, destination] pairs, using 'top' and 'bottom' for the ends.
 */
export function build(plan: string, boats: [number | 'top' | 'bottom', 'top' | 'bottom'][]): Omit<Flight, 'par'> {
  const sections: Section[] = [{ kind: 'top' }];
  const water = [0];
  for (const ch of plan) {
    if (ch === 'L' || ch === 'F') {
      sections.push({ kind: 'lock' });
      water.push(ch === 'F' ? 1 : 0);
    } else {
      sections.push({ kind: 'pound', brim: 3 });
      water.push(Number(ch));
    }
  }
  sections.push({ kind: 'bottom' });
  water.push(0);
  const end = sections.length - 1;
  const pos = (p: number | 'top' | 'bottom') => (p === 'top' ? 0 : p === 'bottom' ? end : p);
  return { sections, start: { water, boats: boats.map(([a, b]) => ({ at: pos(a), to: pos(b) })), used: 0, spilt: 0 } };
}

const LIST: [string, [number | 'top' | 'bottom', 'top' | 'bottom'][]][] = [
  ['L', [['bottom', 'top']]],
  ['L', [['top', 'bottom']]],
  ['LL', [['bottom', 'top']]],
  ['FF', [['top', 'bottom']]],
  ['LL', [['top', 'bottom'], ['bottom', 'top']]],
  ['LLL', [['bottom', 'top']]],
  ['FLF', [['top', 'bottom']]],
  ['LLL', [['top', 'bottom'], ['bottom', 'top']]],
  ['L1L', [['bottom', 'top']]],
  ['F2F', [['top', 'bottom']]],
  ['L2L', [['top', 'bottom'], ['bottom', 'top']]],
  ['LL1L', [['bottom', 'top']]],
  ['LLLL', [['bottom', 'top'], ['bottom', 'top']]],
  ['FFFF', [['top', 'bottom'], ['top', 'bottom']]],
  ['LL2LL', [['top', 'bottom'], ['bottom', 'top']]],
  ['L1L1L', [['bottom', 'top'], ['top', 'bottom']]],
  ['LLLLL', [['bottom', 'top'], ['top', 'bottom']]],
  ['FL2LF', [['bottom', 'top'], ['bottom', 'top']]],
  ['LLL1LL', [['top', 'bottom'], ['bottom', 'top']]],
  ['LL0LL', [['bottom', 'top'], ['top', 'bottom']]],
];
export const FLIGHT_COUNT = LIST.length;
/** Par for each flight, from leastWater() (checked in the tests). */
export const PARS: number[] = [1, 1, 2, 0, 2, 3, 0, 3, 2, 0, 1, 3, 5, 1, 3, 3, 5, 3, 5, 5];

export function flightAt(k: number): Flight {
  const [plan, boats] = LIST[k]!;
  const f = build(plan, boats);
  return { ...f, par: PARS[k] ?? leastWater({ ...f, par: 0 }) };
}
export const starsFor = (used: number, par: number) => (used <= par ? 3 : used <= par + 2 ? 2 : 1);
