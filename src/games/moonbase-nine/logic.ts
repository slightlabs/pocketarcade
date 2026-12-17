import { createRng } from '../shared/math';

/** Build a base on a small patch of the Moon: every building needs power, people and the right ground. */
export type Kind = 'solar' | 'drill' | 'farm' | 'mine' | 'dome' | 'lab' | 'store';
export const KINDS: Kind[] = ['solar', 'drill', 'farm', 'mine', 'dome', 'lab', 'store'];
export interface Goal {
  kind: 'crew' | 'science' | 'ore' | 'food';
  n: number;
}
export interface Level {
  seed: number;
  days: number;
  goals: Goal[];
  crew: number;
  ore: number;
  food: number;
  ice: number;
  /** Days of dust, when panels give half, and days a meteor falls. */
  dust: number[];
  rocks: number[];
  /** Buildings you can't use here. */
  ban: Kind[];
}
const g = (kind: Goal['kind'], n: number): Goal => ({ kind, n });
export const LEVELS: Level[] = [
  { seed: 1, days: 12, goals: [g('ore', 40)], crew: 4, ore: 16, food: 14, ice: 4, dust: [], rocks: [], ban: ['lab'] },
  { seed: 2, days: 14, goals: [g('crew', 8)], crew: 4, ore: 16, food: 14, ice: 4, dust: [], rocks: [], ban: ['lab'] },
  { seed: 3, days: 15, goals: [g('science', 16)], crew: 4, ore: 16, food: 16, ice: 4, dust: [], rocks: [], ban: [] },
  { seed: 4, days: 16, goals: [g('crew', 9), g('ore', 30)], crew: 4, ore: 16, food: 14, ice: 4, dust: [7, 8], rocks: [], ban: [] },
  { seed: 5, days: 18, goals: [g('science', 18)], crew: 4, ore: 14, food: 14, ice: 3, dust: [5, 6, 11, 12], rocks: [], ban: [] },
  { seed: 6, days: 17, goals: [g('food', 40), g('crew', 8)], crew: 4, ore: 16, food: 12, ice: 3, dust: [], rocks: [6, 11], ban: [] },
  { seed: 7, days: 20, goals: [g('crew', 10), g('science', 14)], crew: 4, ore: 16, food: 14, ice: 3, dust: [8, 9, 10], rocks: [], ban: [] },
  { seed: 8, days: 18, goals: [g('ore', 70)], crew: 3, ore: 14, food: 12, ice: 3, dust: [], rocks: [5, 9, 13], ban: [] },
  { seed: 9, days: 21, goals: [g('science', 26)], crew: 4, ore: 14, food: 14, ice: 3, dust: [6, 7, 13, 14], rocks: [10], ban: [] },
  { seed: 10, days: 23, goals: [g('crew', 12), g('food', 30)], crew: 4, ore: 14, food: 12, ice: 3, dust: [9, 10], rocks: [6, 14], ban: [] },
  { seed: 11, days: 20, goals: [g('science', 28), g('ore', 40)], crew: 3, ore: 14, food: 12, ice: 2, dust: [7, 8, 9], rocks: [12], ban: [] },
  { seed: 12, days: 28, goals: [g('crew', 13), g('science', 30)], crew: 4, ore: 14, food: 12, ice: 2, dust: [8, 9, 16, 17], rocks: [6, 13, 19], ban: [] },
];
export const N = 5;
/** Ground: plain, ice, ore, sunny ridge, boulder. */
export const PLAIN = 0;
export const ICE = 1;
export const VEIN = 2;
export const RIDGE = 3;
export const BOULDER = 4;
export const COST: Record<Kind, number> = { solar: 5, drill: 6, farm: 7, mine: 8, dome: 9, lab: 12, store: 4 };
/** Power used, and people needed to run it. */
export const USE: Record<Kind, { power: number; hands: number }> = { solar: { power: 0, hands: 0 }, drill: { power: 1, hands: 1 }, farm: { power: 1, hands: 1 }, mine: { power: 2, hands: 1 }, dome: { power: 1, hands: 0 }, lab: { power: 2, hands: 1 }, store: { power: 0, hands: 0 } };
export interface Cell {
  ground: number;
  kind: Kind | null;
  /** Switched off by you. */
  off: boolean;
  /** Ran on the last count. */
  on: boolean;
}
export interface Flow {
  power: number;
  used: number;
  ore: number;
  ice: number;
  food: number;
  science: number;
}
export interface State {
  cells: Cell[];
  day: number;
  crew: number;
  ore: number;
  food: number;
  ice: number;
  science: number;
  /** One building a day. */
  built: boolean;
  /** Where the next meteor will land, if one is due soon. */
  target: number;
  news: ('crew' | 'starve' | 'hit' | 'shield')[];
  over: boolean;
  lv: Level;
  rng: () => number;
}
export function create(level: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 1303);
  const ground = [ICE, ICE, ICE, ICE, VEIN, VEIN, VEIN, VEIN, RIDGE, RIDGE, RIDGE, RIDGE, BOULDER, BOULDER, ...Array<number>(11).fill(PLAIN)].sort(() => rng() - 0.5);
  const cells = ground.map((v): Cell => ({ ground: v, kind: null, off: false, on: false }));
  const put = (want: number, kind: Kind) => {
    const c = cells.find((x) => x.ground === want && !x.kind)!;
    c.kind = kind;
  };
  put(RIDGE, 'solar');
  put(PLAIN, 'dome');
  const s: State = { cells, day: 1, crew: lv.crew, ore: lv.ore, food: lv.food, ice: lv.ice, science: 0, built: false, target: -1, news: [], over: false, lv, rng };
  aim(s);
  count(s);
  return s;
}
export const near = (c: number) => [c % N > 0 ? c - 1 : -1, c % N < N - 1 ? c + 1 : -1, c - N, c + N < N * N ? c + N : -1].filter((v) => v >= 0);
export const beds = (s: State) => 1 + s.cells.filter((c) => c.kind === 'dome').length * 4;
const has = (s: State, c: number, kind: Kind) => near(c).some((t) => s.cells[t]!.kind === kind);
/** What a building gives each day where it stands. */
export function yields(s: State, at: number, kind: Kind, day = s.day): Partial<Flow> {
  const { ground } = s.cells[at]!;
  if (kind === 'solar') return { power: Math.floor((ground === RIDGE ? 5 : 3) * (s.lv.dust.includes(day) ? 0.5 : 1)) };
  if (kind === 'drill') return { ice: ground === ICE ? 3 : 1 };
  if (kind === 'mine') return { ore: (ground === VEIN ? 3 : 1) + (has(s, at, 'store') ? 1 : 0) };
  // Farms do better beside a dome, labs beside another lab.
  if (kind === 'farm') return { food: 3 + (has(s, at, 'dome') ? 1 : 0), ice: -1 };
  if (kind === 'lab') return { science: 1 + (has(s, at, 'lab') ? 1 : 0) };
  return {};
}
/** Work out what runs today: power and hands go first to what keeps people alive. */
export function count(s: State): Flow {
  const f: Flow = { power: 0, used: 0, ore: 0, ice: 0, food: 0, science: 0 };
  const order: Kind[] = ['solar', 'dome', 'farm', 'drill', 'mine', 'lab', 'store'];
  let hands = s.crew;
  let ice = s.ice;
  for (const kind of order) s.cells.forEach((c, at) => {
    if (c.kind !== kind) return;
    const { power, hands: h } = USE[kind];
    const y = yields(s, at, kind);
    c.on = !c.off && f.power - f.used >= power && hands >= h && (kind !== 'farm' || ice > 0);
    if (!c.on) return;
    if (kind === 'farm') ice--;
    f.used += power;
    hands -= h;
    for (const k of ['power', 'ore', 'ice', 'food', 'science'] as const) f[k] += y[k] ?? 0;
  });
  return f;
}
function aim(s: State): void {
  s.target = -1;
  const due = s.lv.rocks.find((d) => d >= s.day && d - s.day <= 2);
  if (due === undefined) return;
  // The same meteor always falls in the same place, so there is time to act.
  const r = createRng(s.lv.seed * 17 + due);
  const open = s.cells.flatMap((c, i) => (c.ground !== BOULDER ? [i] : []));
  s.target = open[Math.floor(r() * open.length)]!;
}
export const canBuild = (s: State, at: number, kind: Kind) => !s.over && !s.built && !s.cells[at]!.kind && s.cells[at]!.ground !== BOULDER && s.ore >= COST[kind] && !s.lv.ban.includes(kind);
export function build(s: State, at: number, kind: Kind): boolean {
  if (!canBuild(s, at, kind)) return false;
  s.ore -= COST[kind];
  s.cells[at]!.kind = kind;
  s.built = true;
  count(s);
  return true;
}
/** Switch a building off or on, or clear it away for half its cost. */
export function toggle(s: State, at: number): boolean {
  const c = s.cells[at]!;
  if (!c.kind || s.over) return false;
  c.off = !c.off;
  count(s);
  return true;
}
export function scrap(s: State, at: number): boolean {
  const c = s.cells[at]!;
  if (!c.kind || s.over) return false;
  s.ore += Math.floor(COST[c.kind] / 2);
  c.kind = null;
  c.off = false;
  count(s);
  return true;
}
export const met = (s: State, q: Goal) => s[q.kind] >= q.n;
export function nextDay(s: State): void {
  if (s.over) return;
  s.news = [];
  const f = count(s);
  s.ore += f.ore;
  s.ice = Math.max(0, s.ice + f.ice);
  s.science += f.science;
  s.food += f.food - Math.ceil(s.crew / 2);
  if (s.lv.rocks.includes(s.day) && s.target >= 0) {
    const c = s.cells[s.target]!;
    if (c.kind) s.news.push('hit');
    c.kind = null;
    c.off = false;
  }
  if (s.food < 0) {
    s.food = 0;
    s.crew--;
    s.news.push('starve');
  } else if (s.crew < beds(s) && s.food >= s.crew && s.day % 2 === 0) {
    // With a bed and full stores, another settler lands every other day.
    s.crew++;
    s.news.push('crew');
  }
  s.day++;
  s.built = false;
  if (s.lv.goals.every((q) => met(s, q)) || s.day > s.lv.days || s.crew < 2) s.over = true;
  aim(s);
  count(s);
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (!s.over) return null;
  const won = s.lv.goals.every((q) => met(s, q));
  const left = s.lv.days + 1 - s.day;
  return { won, stars: !won ? 0 : left >= s.lv.days * 0.2 ? 3 : left >= s.lv.days * 0.08 ? 2 : 1 };
}
/** Try many build orders, improving the best, and return it: proof that a level can be done. */
export function plan(level: number, effort = 3000, seed = 1): { order: [Kind, number][]; s: State } {
  const rng = createRng(seed);
  const lv = LEVELS[level]!;
  const kinds = KINDS.filter((k) => !lv.ban.includes(k));
  const pick = (): [Kind, number] => [kinds[Math.floor(rng() * kinds.length)]!, rng()];
  const go = (order: [Kind, number][]) => {
    const s = create(level);
    let i = 0;
    while (!s.over) {
      const want = order[i];
      if (want && s.ore >= COST[want[0]]) {
        const best = { solar: RIDGE, drill: ICE, mine: VEIN, farm: PLAIN, dome: PLAIN, lab: PLAIN, store: PLAIN }[want[0]];
        const open = s.cells.flatMap((c, at) => (!c.kind && c.ground !== BOULDER ? [at] : []));
        const good = open.filter((at) => s.cells[at]!.ground === best);
        const from = good.length ? good : open;
        if (from.length) build(s, from[Math.floor(want[1] * from.length)]!, want[0]);
        i++;
      }
      nextDay(s);
    }
    return s;
  };
  const value = (s: State) => lv.goals.reduce((a, q) => a + Math.min(1, s[q.kind] / q.n), 0) * 100 - (result(s)?.won ? s.day - 60 : 0) + s.crew * 0.3;
  // Start from a sound base, not from chance.
  const base: Kind[] = ['mine', 'mine', 'solar', 'farm', 'drill', 'solar', 'dome', 'farm', 'mine'];
  let best: [Kind, number][] = [...base.map((k): [Kind, number] => [k, rng()]), ...Array.from({ length: 6 }, pick)];
  let s = go(best);
  for (let k = 0; k < effort; k++) {
    const o = best.map((x): [Kind, number] => [...x]);
    const r = rng();
    const i = Math.floor(rng() * o.length);
    if (r < 0.5) o[i] = pick();
    else if (r < 0.75) o.splice(i, 1, ...(rng() < 0.5 ? [pick(), o[i]!] : []));
    else {
      const j = Math.floor(rng() * o.length);
      [o[i], o[j]] = [o[j]!, o[i]!];
    }
    if (!o.length) continue;
    const t = go(o);
    if (value(t) >= value(s)) {
      best = o;
      s = t;
    }
  }
  return { order: best, s };
}
