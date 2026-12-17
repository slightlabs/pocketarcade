import { createRng } from '../shared/math';

/** Build a chain of agents to the people you need; numbers warn of informers, and an inspector follows. */
export interface Level {
  seed: number;
  people: number;
  targets: number;
  /** Hidden informers, and how many you may wake before the network falls. */
  traps: number;
  alarms: number;
  days: number;
  cash: number;
  pay: number;
  /** The inspector steps once every so many days; 0 for no inspector. */
  pace: number;
}
export const LEVELS: Level[] = [
  { seed: 36, people: 12, targets: 1, traps: 2, alarms: 1, days: 10, cash: 4, pay: 2, pace: 0 },
  { seed: 8, people: 14, targets: 1, traps: 3, alarms: 1, days: 14, cash: 4, pay: 2, pace: 0 },
  { seed: 5, people: 14, targets: 1, traps: 3, alarms: 1, days: 18, cash: 4, pay: 2, pace: 2 },
  { seed: 4, people: 16, targets: 2, traps: 4, alarms: 1, days: 17, cash: 4, pay: 2, pace: 2 },
  { seed: 35, people: 17, targets: 2, traps: 4, alarms: 1, days: 18, cash: 4, pay: 2, pace: 2 },
  { seed: 5, people: 18, targets: 2, traps: 5, alarms: 1, days: 23, cash: 4, pay: 2, pace: 2 },
  { seed: 11, people: 18, targets: 2, traps: 5, alarms: 1, days: 19, cash: 4, pay: 2, pace: 1 },
  { seed: 18, people: 20, targets: 3, traps: 5, alarms: 1, days: 26, cash: 4, pay: 2, pace: 2 },
  { seed: 4, people: 20, targets: 2, traps: 6, alarms: 1, days: 23, cash: 4, pay: 2, pace: 2 },
  { seed: 24, people: 21, targets: 3, traps: 6, alarms: 1, days: 20, cash: 4, pay: 2, pace: 1 },
  { seed: 13, people: 22, targets: 3, traps: 7, alarms: 1, days: 26, cash: 4, pay: 2, pace: 2 },
  { seed: 4, people: 22, targets: 3, traps: 7, alarms: 1, days: 25, cash: 4, pay: 2, pace: 1 },
];
export const CHECK = 2;
export const DECOY = 2;
export interface Person {
  x: number;
  y: number;
  price: number;
  kind: 'plain' | 'banker' | 'target';
  trap: boolean;
  /** You know for certain whether this is an informer. */
  known: boolean;
  mine: boolean;
}
export interface State {
  people: Person[];
  links: [number, number][];
  near: number[][];
  cash: number;
  day: number;
  woken: number;
  /** Where the inspector stands, or -1. */
  hunter: number;
  /** Days left chasing a decoy, and where it is. */
  lure: { at: number; days: number } | null;
  news: { kind: 'trap' | 'caught'; at: number } | null;
  over: boolean;
  lv: Level;
}
export const HOME = 0;
export function create(level: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 9029);
  for (;;) {
    const spots: { x: number; y: number }[] = [{ x: 180, y: 388 }];
    for (let gap = 76; spots.length < lv.people; gap -= 0.02) {
      const t = { x: 32 + rng() * 296, y: 66 + rng() * 316 };
      if (spots.every((o) => Math.hypot(o.x - t.x, o.y - t.y) > gap)) spots.push(t);
    }
    const links = join(spots);
    const near = spots.map((_, i) => links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
    const steps = walk(near, HOME);
    if (steps.some((v) => v === Infinity) || near[HOME]!.length < 2) continue;
    const people = spots.map((o): Person => ({ ...o, price: 2 + Math.floor(rng() * 3), kind: 'plain', trap: false, known: false, mine: false }));
    Object.assign(people[HOME]!, { price: 0, known: true, mine: true });
    // Targets are far from home and from each other.
    const picked: number[] = [];
    while (picked.length < lv.targets) {
      const score = (i: number) => steps[i]! + Math.min(3, ...picked.map((t) => Math.hypot(people[t]!.x - people[i]!.x, people[t]!.y - people[i]!.y) / 60));
      picked.push(people.reduce((a, _, i) => (!picked.includes(i) && i && (a < 0 || score(i) > score(a)) ? i : a), -1));
    }
    for (const t of picked) Object.assign(people[t]!, { kind: 'target', known: true, price: 4 });
    const free = () => people.flatMap((p, i) => (i && p.kind === 'plain' && !p.trap ? [i] : []));
    const any = (list: number[]) => list[Math.floor(rng() * list.length)]!;
    for (let k = 0; k < lv.traps; k++) {
      // Informers like the short ways between you and the people you want.
      const on = free().filter((i) => !near[HOME]!.includes(i) && picked.some((t) => steps[i]! + walk(near, t)[i]! <= steps[t]! + (k % 2)));
      people[any(on.length ? on : free())]!.trap = true;
    }
    for (let k = 0; k < Math.round(lv.people / 6); k++) people[any(free())]!.kind = 'banker';
    // There must be a way to every target that avoids all informers.
    const safe = walk(near.map((l) => l.filter((t) => !people[t]!.trap)), HOME);
    if (picked.some((t) => safe[t] === Infinity)) continue;
    const far = people.reduce((a, p, i) => (p.y < people[a]!.y ? i : a), 0);
    return { people, links, near, cash: lv.cash, day: 1, woken: 0, hunter: lv.pace ? far : -1, lure: null, news: null, over: false, lv };
  }
}
/** Join nearby points without crossings or lines that brush past a third point. */
export function join(t: { x: number; y: number }[]): [number, number][] {
  const far = (a: number, b: number) => Math.hypot(t[a]!.x - t[b]!.x, t[a]!.y - t[b]!.y);
  const side = (p: number, q: number, z: number) => Math.sign((t[q]!.x - t[p]!.x) * (t[z]!.y - t[p]!.y) - (t[q]!.y - t[p]!.y) * (t[z]!.x - t[p]!.x));
  const out: [number, number][] = [];
  const degree = t.map(() => 0);
  const pairs = t.flatMap((_, a) => t.flatMap((__, b): [number, number][] => (b > a ? [[a, b]] : []))).sort((p, q) => far(...p) - far(...q));
  for (const [a, b] of pairs) {
    const d = far(a, b);
    if (d > 130 || degree[a]! > 3 || degree[b]! > 3) continue;
    if (out.some(([p, q]) => p !== a && p !== b && q !== a && q !== b && side(a, b, p) !== side(a, b, q) && side(p, q, a) !== side(p, q, b))) continue;
    if (t.some((_, i) => i !== a && i !== b && far(a, i) < d && far(b, i) < d && Math.abs((t[b]!.x - t[a]!.x) * (t[a]!.y - t[i]!.y) - (t[a]!.x - t[i]!.x) * (t[b]!.y - t[a]!.y)) / d < 22)) continue;
    out.push([a, b]);
    degree[a]!++;
    degree[b]!++;
  }
  return out;
}
function walk(near: number[][], from: number): number[] {
  const d = near.map(() => Infinity);
  d[from] = 0;
  const q = [from];
  for (const c of q) for (const n of near[c]!) if (d[n] === Infinity) {
    d[n] = d[c]! + 1;
    q.push(n);
  }
  return d;
}
/** Agents with an unbroken chain to home. */
export function linked(s: State): Set<number> {
  const seen = new Set([HOME]);
  for (const c of seen) for (const n of s.near[c]!) if (s.people[n]!.mine) seen.add(n);
  return seen;
}
export const clue = (s: State, i: number) => s.near[i]!.filter((n) => s.people[n]!.trap).length;
export const income = (s: State) => s.lv.pay + [...linked(s)].filter((i) => s.people[i]!.kind === 'banker').length * 2;
export const touching = (s: State, i: number) => {
  const l = linked(s);
  return s.near[i]!.some((n) => l.has(n));
};
export const open = (s: State, i: number) => !s.over && i in s.people && !s.people[i]!.mine && s.hunter !== i && !(s.people[i]!.trap && s.people[i]!.known) && touching(s, i);
const done = (s: State) => {
  const l = linked(s);
  return s.people.every((p, i) => p.kind !== 'target' || l.has(i));
};
export function recruit(s: State, i: number): boolean {
  const p = s.people[i]!;
  if (!open(s, i) || s.cash < p.price) return false;
  s.cash -= p.price;
  s.news = null;
  p.known = true;
  if (p.trap) {
    s.woken++;
    s.news = { kind: 'trap', at: i };
    // The alarm brings the inspector at once.
    if (s.hunter >= 0) s.lure = { at: i, days: 2 };
    if (s.woken > s.lv.alarms) s.over = true;
  } else p.mine = true;
  if (done(s)) s.over = true;
  return true;
}
export function check(s: State, i: number): boolean {
  if (!open(s, i) || s.people[i]!.known || s.cash < CHECK) return false;
  s.cash -= CHECK;
  s.people[i]!.known = true;
  return true;
}
export function decoy(s: State, i: number): boolean {
  if (s.over || !(i in s.people) || s.hunter < 0 || i === HOME || i === s.hunter || s.cash < DECOY) return false;
  s.cash -= DECOY;
  s.lure = { at: i, days: 3 };
  return true;
}
/** Where the inspector goes next, or -1 to stay. */
export function step(s: State): number {
  if (s.hunter < 0) return -1;
  const d = walk(s.near.map((l) => l.filter((n) => n !== HOME)), s.hunter);
  const goals = s.lure ? [s.lure.at] : s.people.flatMap((p, i) => (p.mine && i !== HOME ? [i] : []));
  const goal = goals.filter((i) => d[i]! < Infinity).sort((a, b) => d[a]! - d[b]! || a - b)[0];
  if (goal === undefined || goal === s.hunter) return -1;
  const back = walk(s.near.map((l) => l.filter((n) => n !== HOME)), goal);
  return s.near[s.hunter]!.filter((n) => n !== HOME).sort((a, b) => back[a]! - back[b]! || a - b)[0]!;
}
export const moves = (s: State) => s.lv.pace > 0 && s.day % s.lv.pace === 0;
export function nextDay(s: State): void {
  if (s.over) return;
  s.news = null;
  if (moves(s)) {
    const to = step(s);
    if (to >= 0) s.hunter = to;
    if (s.people[s.hunter]!.mine) {
      const p = s.people[s.hunter]!;
      p.mine = false;
      p.price++;
      s.news = { kind: 'caught', at: s.hunter };
    }
  }
  if (s.lure && --s.lure.days <= 0) s.lure = null;
  s.day++;
  s.cash += income(s);
  if (s.day > s.lv.days) s.over = true;
}
export function result(s: State): { won: boolean; stars: number; why: 'done' | 'alarm' | 'late' } | null {
  if (!s.over) return null;
  const won = done(s) && s.woken <= s.lv.alarms;
  const left = s.lv.days - s.day;
  return { won, why: won ? 'done' : s.woken > s.lv.alarms ? 'alarm' : 'late', stars: !won ? 0 : !s.woken && left >= s.lv.days * 0.25 ? 3 : left >= s.lv.days * 0.15 || !s.woken ? 2 : 1 };
}
/** Chance that each person is an informer, as far as your agents' numbers tell. */
export function suspect(s: State): number[] {
  const p = s.people.map((o): number => (o.known ? (o.trap ? 1 : 0) : 0.3));
  for (let pass = 0; pass < 4; pass++) s.people.forEach((o, i) => {
    if (!o.mine) return;
    const hidden = s.near[i]!.filter((n) => !s.people[n]!.known && p[n]! > 0 && p[n]! < 1);
    const left = clue(s, i) - s.near[i]!.filter((n) => p[n] === 1).length;
    if (!hidden.length) return;
    for (const n of hidden) p[n] = left <= 0 ? 0 : left >= hidden.length ? 1 : Math.max(p[n]! === 0.3 ? 0 : p[n]!, left / hidden.length);
  });
  return p;
}
/** One sensible action, or null to end the day. */
export function advise(s: State): (() => boolean) | null {
  const p = suspect(s);
  const l = linked(s);
  if (s.hunter >= 0 && !s.lure && s.cash >= DECOY) {
    const to = step(s);
    if (to >= 0 && s.people[to]!.mine && moves(s)) {
      const d = walk(s.near, s.hunter);
      const bait = s.people.reduce((a, o, i) => (i && !o.mine && d[i]! < Infinity && (a < 0 || Math.min(...[...l].map((m) => Math.hypot(o.x - s.people[m]!.x, o.y - s.people[m]!.y))) > Math.min(...[...l].map((m) => Math.hypot(s.people[a]!.x - s.people[m]!.x, s.people[a]!.y - s.people[m]!.y)))) ? i : a), -1);
      if (bait >= 0 && bait !== s.hunter) return () => decoy(s, bait);
    }
  }
  // Cheapest way, in money and risk, to a target still missing.
  const cost = s.people.map(() => Infinity);
  const from = s.people.map(() => -1);
  for (const i of l) cost[i] = 0;
  const todo = new Set(l);
  while (todo.size) {
    const c = [...todo].reduce((a, b) => (cost[b]! < cost[a]! ? b : a));
    todo.delete(c);
    for (const n of s.near[c]!) {
      if (p[n] === 1 || n === s.hunter) continue;
      const v = cost[c]! + (s.people[n]!.mine ? 0 : Math.max(0.2, s.people[n]!.price + p[n]! * 7 - (s.people[n]!.kind === 'banker' ? 1.5 : 0)));
      if (v < cost[n]! - 1e-9) {
        cost[n] = v;
        from[n] = c;
        todo.add(n);
      }
    }
  }
  const goal = s.people.flatMap((o, i) => (o.kind === 'target' && !l.has(i) && cost[i]! < Infinity ? [i] : [])).sort((a, b) => cost[a]! - cost[b]!)[0];
  let want = goal ?? -1;
  while (want >= 0 && !touching(s, want)) want = from[want]!;
  const bank = s.people.findIndex((o, i) => o.kind === 'banker' && open(s, i) && p[i] === 0 && s.day < s.lv.days * 0.5);
  if (bank >= 0) want = bank;
  if (want < 0 || s.people[want]!.mine) return null;
  const w = want;
  if (p[w]! > 0.12 && !s.people[w]!.known) return s.cash >= CHECK ? () => check(s, w) : null;
  return s.cash >= s.people[w]!.price ? () => recruit(s, w) : null;
}
