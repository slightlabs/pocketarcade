/**
 * Ironvale: a freight railway. Lay track, place stations by industries, and run trains that carry raw goods
 * to mills and finished goods to towns. Pure rules and simulation.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 12;
export const ROWS = 16;
export const MONTH = 10; // seconds per month at normal speed
export const CAPACITY = 8;
export const TRAIN_SPEED = 2.2; // tiles per second
export const MAPS = 3;

export type Terrain = 'grass' | 'forest' | 'hill' | 'water';
export type Cargo = 'grain' | 'wood' | 'ore' | 'flour' | 'planks' | 'steel';
export type IndKind = 'farm' | 'camp' | 'mine' | 'mill' | 'sawmill' | 'smelter' | 'town';
export const RAW: Cargo[] = ['grain', 'wood', 'ore'];
export const GOODS: Cargo[] = ['flour', 'planks', 'steel'];
export const MAKES: Partial<Record<IndKind, Cargo>> = { farm: 'grain', camp: 'wood', mine: 'ore', mill: 'flour', sawmill: 'planks', smelter: 'steel' };
export const ACCEPTS: Record<IndKind, Cargo[]> = {
  farm: [],
  camp: [],
  mine: [],
  mill: ['grain'],
  sawmill: ['wood'],
  smelter: ['ore'],
  town: ['flour', 'planks', 'steel'],
};
export const VALUE: Record<Cargo, number> = { grain: 7, wood: 7, ore: 8, flour: 18, planks: 18, steel: 22 };
export const COST = { track: 10, forest: 25, bridge: 60, station: 60, train: 250, upkeep: 15 };
export const GOAL = [130, 290, 500];
export const YEARS = [5, 6, 7];

export interface Ind {
  id: number;
  k: IndKind;
  c: number;
  r: number;
  out: number; // finished stock waiting to be collected (processors make it from deliveries)
  acc: number;
}
export interface Station {
  id: number;
  c: number;
  r: number;
  stock: Partial<Record<Cargo, number>>;
}
export interface Train {
  id: number;
  a: number; // station ids
  b: number;
  path: number[]; // cell indices from a to b
  pos: number; // position along path, in cells
  dir: 1 | -1;
  load: Partial<Record<Cargo, number>>;
  wait: number;
  earned: number;
}
export interface Rail {
  diff: Difficulty;
  map: number;
  seed: number;
  terrain: Terrain[];
  track: boolean[];
  inds: Ind[];
  stations: Station[];
  trains: Train[];
  money: number;
  t: number;
  delivered: number;
  income: number;
  monthIncome: number;
  lastMonth: number;
  history: number[];
  nextId: number;
  phase: 'play' | 'won' | 'lost';
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { money: number; goal: number; rate: number }> = {
  easy: { money: 1600, goal: 0.75, rate: 1.2 },
  normal: { money: 1200, goal: 1, rate: 1 },
  hard: { money: 1000, goal: 1.15, rate: 0.9 },
};

export const idx = (c: number, r: number) => r * COLS + c;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
export const goal = (g: Rail) => Math.round(GOAL[g.map]! * DIFF[g.diff].goal);
export const months = (g: Rail) => Math.floor(g.t / MONTH);
export const deadline = (g: Rail) => YEARS[g.map]! * 12;

const LAYOUT: IndKind[][] = [
  ['farm', 'farm', 'farm', 'mill', 'town', 'town'],
  ['farm', 'farm', 'mill', 'camp', 'camp', 'sawmill', 'town', 'town'],
  ['farm', 'farm', 'mill', 'camp', 'camp', 'sawmill', 'mine', 'mine', 'smelter', 'town', 'town', 'town'],
];

/** Generate terrain and industries. Industries sit on grass, apart from each other. */
export function makeMap(seed: number, map: number): Pick<Rail, 'terrain' | 'inds' | 'seed'> {
  const s = { seed: seed ^ (map * 7919) };
  const terrain: Terrain[] = [];
  const blobs = Array.from({ length: 7 + map * 2 }, () => ({ c: rand(s) * COLS, r: rand(s) * ROWS, k: rand(s) < 0.6 ? 'forest' : 'hill', rad: 1.2 + rand(s) * 1.8 }));
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      let t: Terrain = 'grass';
      for (const b of blobs) if (Math.hypot(c - b.c, (r - b.r) * 0.9) < b.rad) t = b.k as Terrain;
      terrain.push(t);
    }
  // A river winds down the map (wider on later maps).
  let rc = 2 + Math.floor(rand(s) * (COLS - 4));
  for (let r = 0; r < ROWS; r++) {
    terrain[idx(rc, r)] = 'water';
    if (map === 2 && rc + 1 < COLS) terrain[idx(rc + 1, r)] = 'water';
    if (rand(s) < 0.45) rc = Math.max(1, Math.min(COLS - 2, rc + (rand(s) < 0.5 ? -1 : 1)));
  }
  const inds: Ind[] = [];
  let id = 1;
  for (const k of LAYOUT[map]!) {
    for (let tries = 0; tries < 400; tries++) {
      const c = 1 + Math.floor(rand(s) * (COLS - 2));
      const r = 1 + Math.floor(rand(s) * (ROWS - 2));
      if (terrain[idx(c, r)] === 'water') continue;
      const gap = tries < 300 ? 3 : 2;
      if (inds.some((o) => Math.abs(o.c - c) + Math.abs(o.r - r) < gap)) continue;
      // Raw producers sit in fitting terrain; the rest clear the land.
      terrain[idx(c, r)] = k === 'camp' ? 'forest' : k === 'mine' ? 'hill' : 'grass';
      inds.push({ id: id++, k, c, r, out: 0, acc: 0 });
      break;
    }
  }
  // Make sure track can reach every industry: carve hills away along an L-shaped path where needed.
  const hub = inds[0]!;
  const reach = () => {
    const seen = new Uint8Array(COLS * ROWS);
    const q: number[] = [];
    const push = (c: number, r: number) => {
      if (!inside(c, r) || seen[idx(c, r)] || terrain[idx(c, r)] === 'hill' || inds.some((o) => o.c === c && o.r === r)) return;
      seen[idx(c, r)] = 1;
      q.push(idx(c, r));
    };
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) push(hub.c + dc, hub.r + dr);
    for (let h = 0; h < q.length; h++) {
      const c = q[h]! % COLS;
      const r = (q[h]! - c) / COLS;
      push(c + 1, r);
      push(c - 1, r);
      push(c, r + 1);
      push(c, r - 1);
    }
    return seen;
  };
  for (const ind of inds) {
    const seen = reach();
    let ok = false;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inside(ind.c + dc, ind.r + dr) && seen[idx(ind.c + dc, ind.r + dr)]) ok = true;
    if (ok) continue;
    let c = ind.c;
    let r = ind.r;
    while (c !== hub.c || r !== hub.r) {
      if (c !== hub.c) c += Math.sign(hub.c - c);
      else r += Math.sign(hub.r - r);
      if (terrain[idx(c, r)] === 'hill') terrain[idx(c, r)] = 'grass';
    }
  }
  return { terrain, inds, seed: s.seed };
}

export function createRail(seed: number, diff: Difficulty, map: number): Rail {
  const m = makeMap(seed, map);
  return {
    diff,
    map,
    seed: m.seed,
    terrain: m.terrain,
    track: Array(COLS * ROWS).fill(false),
    inds: m.inds,
    stations: [],
    trains: [],
    money: DIFF[diff].money,
    t: 0,
    delivered: 0,
    income: 0,
    monthIncome: 0,
    lastMonth: 0,
    history: [],
    nextId: 100,
    phase: 'play',
  };
}

export const indAt = (g: Rail, c: number, r: number) => g.inds.find((i) => i.c === c && i.r === r);
export const stationAt = (g: Rail, c: number, r: number) => g.stations.find((s) => s.c === c && s.r === r);
/** Industries a station serves: the eight tiles around it. */
export const served = (g: Rail, s: Station) => g.inds.filter((i) => Math.max(Math.abs(i.c - s.c), Math.abs(i.r - s.r)) <= 1);
/** The station that collects an industry's goods (the first one built next to it). */
export const collector = (g: Rail, i: Ind) => g.stations.find((s) => Math.max(Math.abs(i.c - s.c), Math.abs(i.r - s.r)) <= 1);

export const trackCost = (g: Rail, c: number, r: number) => {
  const t = g.terrain[idx(c, r)];
  return t === 'water' ? COST.bridge : t === 'forest' ? COST.forest : t === 'hill' ? -1 : COST.track;
};

export function layTrack(g: Rail, c: number, r: number): boolean {
  if (g.phase !== 'play' || !inside(c, r) || g.track[idx(c, r)] || indAt(g, c, r)) return false;
  const cost = trackCost(g, c, r);
  if (cost < 0 || g.money < cost) return false;
  g.money -= cost;
  g.track[idx(c, r)] = true;
  return true;
}

export function buildStation(g: Rail, c: number, r: number): boolean {
  if (g.phase !== 'play' || !inside(c, r) || !g.track[idx(c, r)] || stationAt(g, c, r) || g.money < COST.station) return false;
  g.money -= COST.station;
  g.stations.push({ id: g.nextId++, c, r, stock: {} });
  return true;
}

/** Remove a station, or track (with any station on it). Trains that used them are sold at half price. */
export function bulldoze(g: Rail, c: number, r: number): boolean {
  if (g.phase !== 'play' || !inside(c, r) || !g.track[idx(c, r)]) return false;
  const i = idx(c, r);
  const st = stationAt(g, c, r);
  if (st) g.stations = g.stations.filter((s) => s !== st);
  else {
    g.track[i] = false;
    g.money += Math.floor(trackCost(g, c, r) / 2);
  }
  // Trains whose path broke are sold.
  g.trains = g.trains.filter((t) => {
    const ok = g.stations.some((s) => s.id === t.a) && g.stations.some((s) => s.id === t.b) && t.path.every((p) => g.track[p]);
    if (!ok) g.money += COST.train / 2;
    return ok;
  });
  return true;
}

/** Shortest path along track between two cells (4-neighbour). */
export function route(g: Rail, from: number, to: number): number[] | null {
  if (!g.track[from] || !g.track[to]) return null;
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  prev[from] = from;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    if (i === to) break;
    const c = i % COLS;
    const r = (i - c) / COLS;
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nc = c + dc;
      const nr = r + dr;
      if (!inside(nc, nr)) continue;
      const j = idx(nc, nr);
      if (!g.track[j] || prev[j]! >= 0) continue;
      prev[j] = i;
      q.push(j);
    }
  }
  if (prev[to]! < 0) return null;
  const path = [to];
  while (path[path.length - 1] !== from) path.push(prev[path[path.length - 1]!]!);
  return path.reverse();
}

export function buyTrain(g: Rail, a: Station, b: Station): Train | null {
  if (g.phase !== 'play' || a === b || g.money < COST.train) return null;
  const path = route(g, idx(a.c, a.r), idx(b.c, b.r));
  if (!path) return null;
  g.money -= COST.train;
  const t: Train = { id: g.nextId++, a: a.id, b: b.id, path, pos: 0, dir: 1, load: {}, wait: 1, earned: 0 };
  g.trains.push(t);
  return t;
}

export function sellTrain(g: Rail, t: Train) {
  g.trains = g.trains.filter((x) => x !== t);
  g.money += COST.train / 2;
}

const accepts = (g: Rail, s: Station) => new Set(served(g, s).flatMap((i) => ACCEPTS[i.k]));
const load = (t: Train) => Object.values(t.load).reduce((a, n) => a + (n ?? 0), 0);

export type Ev = { t: 'pay'; c: number; r: number; v: number; cargo: Cargo } | { t: 'month' } | { t: 'won' | 'lost' };

/** At a station: drop off what it accepts, pick up what the far end accepts. */
function visit(g: Rail, tr: Train, s: Station, other: Station, ev: Ev[]) {
  const acc = accepts(g, s);
  const dist = tr.path.length;
  for (const k of Object.keys(tr.load) as Cargo[]) {
    const n = tr.load[k] ?? 0;
    if (!n || !acc.has(k)) continue;
    const pay = Math.round(n * VALUE[k] * (0.6 + dist / 10));
    g.money += pay;
    g.income += pay;
    g.monthIncome += pay;
    tr.earned += pay;
    tr.load[k] = 0;
    if (GOODS.includes(k)) g.delivered += n;
    ev.push({ t: 'pay', c: s.c, r: s.r, v: pay, cargo: k });
    // Processors turn deliveries into finished goods.
    for (const ind of served(g, s)) {
      if (ACCEPTS[ind.k].includes(k) && ind.k !== 'town') {
        ind.out += n;
        break;
      }
    }
  }
  const want = accepts(g, other);
  for (const k of Object.keys(s.stock) as Cargo[]) {
    if (!want.has(k)) continue;
    const room = CAPACITY - load(tr);
    const take = Math.min(room, s.stock[k] ?? 0);
    if (take <= 0) continue;
    s.stock[k]! -= take;
    tr.load[k] = (tr.load[k] ?? 0) + take;
  }
}

export function step(g: Rail, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (g.phase !== 'play') return ev;
  g.t += dt;
  // Production into the collecting station.
  const rate = DIFF[g.diff].rate;
  for (const ind of g.inds) {
    const st = collector(g, ind);
    if (!st) continue;
    const k = MAKES[ind.k];
    if (!k) continue;
    if (RAW.includes(k)) {
      ind.acc += (dt / 3.2) * rate;
      while (ind.acc >= 1) {
        ind.acc--;
        st.stock[k] = Math.min(40, (st.stock[k] ?? 0) + 1);
      }
    } else if (ind.out > 0) {
      st.stock[k] = Math.min(60, (st.stock[k] ?? 0) + ind.out);
      ind.out = 0;
    }
  }
  for (const tr of g.trains) {
    const a = g.stations.find((s) => s.id === tr.a);
    const b = g.stations.find((s) => s.id === tr.b);
    if (!a || !b) continue;
    if (tr.wait > 0) {
      tr.wait -= dt;
      continue;
    }
    tr.pos += tr.dir * TRAIN_SPEED * dt;
    const end = tr.path.length - 1;
    if (tr.dir === 1 && tr.pos >= end) {
      tr.pos = end;
      tr.dir = -1;
      tr.wait = 1;
      visit(g, tr, b, a, ev);
    } else if (tr.dir === -1 && tr.pos <= 0) {
      tr.pos = 0;
      tr.dir = 1;
      tr.wait = 1;
      visit(g, tr, a, b, ev);
    }
  }
  const m = months(g);
  if (m > g.lastMonth) {
    g.lastMonth = m;
    g.money -= g.trains.length * COST.upkeep;
    g.history.push(g.monthIncome);
    if (g.history.length > 24) g.history.shift();
    g.monthIncome = 0;
    ev.push({ t: 'month' });
  }
  if (g.delivered >= goal(g)) {
    g.phase = 'won';
    ev.push({ t: 'won' });
  } else if (m >= deadline(g) || g.money < -500) {
    g.phase = 'lost';
    ev.push({ t: 'lost' });
  }
  return ev;
}

/** Where a train is drawn: a fractional cell position along its path. */
export function trainXY(t: Train, back = 0): [number, number] {
  const p = Math.max(0, Math.min(t.path.length - 1, t.pos - t.dir * back));
  const i = Math.floor(p);
  const f = p - i;
  const a = t.path[i]!;
  const b = t.path[Math.min(t.path.length - 1, i + 1)]!;
  const ac = a % COLS;
  const bc = b % COLS;
  return [ac + (bc - ac) * f, (a - ac) / COLS + ((b - bc) / COLS - (a - ac) / COLS) * f];
}

export const score = (g: Rail) => g.delivered * 10 + Math.max(0, g.money) + (g.phase === 'won' ? Math.max(0, deadline(g) - months(g)) * 100 + 2000 * (g.map + 1) : 0);
