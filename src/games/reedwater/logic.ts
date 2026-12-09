/**
 * Reedwater: a fishing career. Cast from the jetty, let the lure sink, tempt a fish and strike when it bites, then
 * win the tug of war: reel while the line can take it, ease off when it can't. Sell the catch, buy better tackle and
 * open new waters until every species is in the journal.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const SURF = 250; // water surface y
export const DOCK_X = 56; // rod tip x
export const BED = 610; // deepest drawn y
export const HOUR = 12; // real seconds per in-game hour

export type Bait = 'worm' | 'minnow' | 'fly' | 'shrimp' | 'squid';
export const BAITS: { id: Bait; cost: number }[] = [
  { id: 'worm', cost: 0 },
  { id: 'fly', cost: 120 },
  { id: 'minnow', cost: 300 },
  { id: 'shrimp', cost: 700 },
  { id: 'squid', cost: 1500 },
];

export interface Spot {
  depth: number; // fraction of the drawn water column that is fishable (0..1)
  cost: number;
  sky: [string, string];
  water: [string, string];
}
export const SPOTS: Spot[] = [
  { depth: 0.62, cost: 0, sky: ['#7dd3fc', '#e0f2fe'], water: ['#4d7c0f', '#1a2e05'] },
  { depth: 0.72, cost: 400, sky: ['#93c5fd', '#dbeafe'], water: ['#0e7490', '#083344'] },
  { depth: 0.82, cost: 1200, sky: ['#a5b4fc', '#e0e7ff'], water: ['#1d4ed8', '#172554'] },
  { depth: 0.92, cost: 3000, sky: ['#67e8f9', '#ecfeff'], water: ['#0891b2', '#042f2e'] },
  { depth: 1, cost: 7000, sky: ['#60a5fa', '#eff6ff'], water: ['#1e40af', '#020617'] },
];

export interface Species {
  spot: number;
  col: string;
  col2: string;
  len: [number, number]; // cm
  depth: [number, number]; // fraction of the water column
  bait: Bait[];
  time: 'any' | 'day' | 'night' | 'dusk';
  rarity: number; // spawn weight
  power: number; // 0..1 pull
  value: number; // coins at mid length
  shape: 0 | 1 | 2 | 3; // 0 slim, 1 deep, 2 long (eel-like), 3 flat
  pattern: 0 | 1 | 2; // plain, stripes, spots
}

// prettier-ignore
export const SPECIES: Species[] = [
  // Millpond
  { spot: 0, col: '#a3a3a3', col2: '#e5e5e5', len: [8, 16], depth: [0, 0.4], bait: ['worm', 'fly'], time: 'any', rarity: 10, power: 0.15, value: 6, shape: 0, pattern: 0 },
  { spot: 0, col: '#f59e0b', col2: '#fde68a', len: [10, 22], depth: [0.1, 0.6], bait: ['worm'], time: 'day', rarity: 7, power: 0.22, value: 10, shape: 1, pattern: 0 },
  { spot: 0, col: '#65a30d', col2: '#ecfccb', len: [15, 35], depth: [0.3, 1], bait: ['worm', 'minnow'], time: 'any', rarity: 6, power: 0.35, value: 18, shape: 1, pattern: 1 },
  { spot: 0, col: '#78350f', col2: '#d6d3d1', len: [20, 45], depth: [0.6, 1], bait: ['worm', 'shrimp'], time: 'night', rarity: 4, power: 0.42, value: 30, shape: 0, pattern: 2 },
  { spot: 0, col: '#3f6212', col2: '#a3e635', len: [30, 70], depth: [0.5, 1], bait: ['minnow'], time: 'dusk', rarity: 2, power: 0.6, value: 70, shape: 2, pattern: 1 },
  { spot: 0, col: '#fbbf24', col2: '#fff7ed', len: [40, 80], depth: [0.7, 1], bait: ['worm', 'shrimp'], time: 'night', rarity: 0.6, power: 0.7, value: 160, shape: 1, pattern: 0 },
  // Willow River
  { spot: 1, col: '#94a3b8', col2: '#f1f5f9', len: [10, 20], depth: [0, 0.4], bait: ['fly', 'worm'], time: 'day', rarity: 10, power: 0.2, value: 10, shape: 0, pattern: 0 },
  { spot: 1, col: '#be185d', col2: '#fbcfe8', len: [20, 45], depth: [0, 0.6], bait: ['fly', 'minnow'], time: 'any', rarity: 6, power: 0.45, value: 32, shape: 0, pattern: 2 },
  { spot: 1, col: '#57534e', col2: '#d6d3d1', len: [25, 60], depth: [0.5, 1], bait: ['worm', 'shrimp'], time: 'night', rarity: 5, power: 0.5, value: 40, shape: 3, pattern: 0 },
  { spot: 1, col: '#ca8a04', col2: '#fef08a', len: [30, 65], depth: [0.3, 0.8], bait: ['minnow'], time: 'dusk', rarity: 4, power: 0.55, value: 55, shape: 0, pattern: 1 },
  { spot: 1, col: '#1e3a8a', col2: '#93c5fd', len: [50, 100], depth: [0.6, 1], bait: ['worm', 'minnow'], time: 'night', rarity: 2, power: 0.68, value: 110, shape: 2, pattern: 0 },
  { spot: 1, col: '#e11d48', col2: '#fda4af', len: [60, 110], depth: [0.2, 0.7], bait: ['fly'], time: 'dusk', rarity: 0.6, power: 0.78, value: 260, shape: 0, pattern: 2 },
  // Glasslake
  { spot: 2, col: '#cbd5e1', col2: '#f8fafc', len: [15, 30], depth: [0, 0.5], bait: ['fly', 'worm'], time: 'any', rarity: 10, power: 0.25, value: 16, shape: 0, pattern: 0 },
  { spot: 2, col: '#15803d', col2: '#bbf7d0', len: [30, 60], depth: [0.2, 0.7], bait: ['minnow'], time: 'day', rarity: 6, power: 0.55, value: 50, shape: 0, pattern: 1 },
  { spot: 2, col: '#7c2d12', col2: '#fdba74', len: [40, 80], depth: [0.5, 1], bait: ['shrimp', 'worm'], time: 'any', rarity: 5, power: 0.55, value: 60, shape: 1, pattern: 2 },
  { spot: 2, col: '#334155', col2: '#94a3b8', len: [60, 120], depth: [0.7, 1], bait: ['minnow', 'shrimp'], time: 'night', rarity: 3, power: 0.72, value: 120, shape: 2, pattern: 2 },
  { spot: 2, col: '#0d9488', col2: '#99f6e4', len: [50, 90], depth: [0.3, 0.8], bait: ['fly', 'minnow'], time: 'dusk', rarity: 2, power: 0.66, value: 130, shape: 0, pattern: 1 },
  { spot: 2, col: '#e0f2fe', col2: '#ffffff', len: [80, 150], depth: [0.8, 1], bait: ['minnow'], time: 'night', rarity: 0.5, power: 0.85, value: 420, shape: 2, pattern: 0 },
  // Coral Bay
  { spot: 3, col: '#facc15', col2: '#1e3a8a', len: [10, 25], depth: [0, 0.6], bait: ['shrimp', 'worm'], time: 'day', rarity: 10, power: 0.25, value: 22, shape: 3, pattern: 1 },
  { spot: 3, col: '#f97316', col2: '#ffffff', len: [8, 18], depth: [0.2, 0.7], bait: ['shrimp'], time: 'day', rarity: 7, power: 0.2, value: 30, shape: 1, pattern: 1 },
  { spot: 3, col: '#2563eb', col2: '#fde047', len: [30, 70], depth: [0.3, 0.9], bait: ['shrimp', 'squid'], time: 'any', rarity: 5, power: 0.6, value: 80, shape: 1, pattern: 0 },
  { spot: 3, col: '#a855f7', col2: '#f0abfc', len: [40, 90], depth: [0.4, 1], bait: ['squid'], time: 'dusk', rarity: 3, power: 0.7, value: 140, shape: 3, pattern: 2 },
  { spot: 3, col: '#65a30d', col2: '#fef9c3', len: [60, 140], depth: [0.6, 1], bait: ['squid', 'minnow'], time: 'night', rarity: 2, power: 0.8, value: 200, shape: 2, pattern: 2 },
  { spot: 3, col: '#f472b6', col2: '#fff1f2', len: [70, 130], depth: [0.2, 0.8], bait: ['shrimp'], time: 'dusk', rarity: 0.5, power: 0.88, value: 520, shape: 1, pattern: 1 },
  // Deepwater
  { spot: 4, col: '#475569', col2: '#e2e8f0', len: [40, 90], depth: [0, 0.6], bait: ['squid', 'minnow'], time: 'any', rarity: 10, power: 0.6, value: 90, shape: 0, pattern: 1 },
  { spot: 4, col: '#1d4ed8', col2: '#bfdbfe', len: [80, 180], depth: [0.2, 0.8], bait: ['squid'], time: 'day', rarity: 5, power: 0.82, value: 260, shape: 0, pattern: 0 },
  { spot: 4, col: '#dc2626', col2: '#fecaca', len: [30, 70], depth: [0.7, 1], bait: ['shrimp', 'squid'], time: 'any', rarity: 6, power: 0.6, value: 150, shape: 1, pattern: 2 },
  { spot: 4, col: '#0f172a', col2: '#38bdf8', len: [50, 110], depth: [0.85, 1], bait: ['squid'], time: 'night', rarity: 3, power: 0.75, value: 300, shape: 2, pattern: 2 },
  { spot: 4, col: '#94a3b8', col2: '#f8fafc', len: [150, 300], depth: [0.3, 0.9], bait: ['squid', 'minnow'], time: 'dusk', rarity: 1.2, power: 0.92, value: 700, shape: 0, pattern: 0 },
  { spot: 4, col: '#fbbf24', col2: '#fff7ed', len: [120, 250], depth: [0.9, 1], bait: ['squid'], time: 'night', rarity: 0.4, power: 0.97, value: 1400, shape: 2, pattern: 1 },
];
export const SPECIES_N = SPECIES.length;

export const UPG_MAX = 5;
export const UPG_COST = (kind: 'rod' | 'reel' | 'line', lvl: number) => Math.round((kind === 'line' ? 160 : 200) * 2.2 ** (lvl - 1));

export interface Fish {
  sp: number;
  len: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  interest: number; // time spent near the lure
  wander: number;
  shy: number; // ignores the lure until <= 0
}
export type Mode = 'idle' | 'charge' | 'flying' | 'sinking' | 'bite' | 'fight' | 'caught';
export interface Catch {
  sp: number;
  len: number;
  value: number;
  isNew: boolean;
  record: boolean;
}
export interface Fight {
  fish: Fish;
  dist: number; // 1 at the hook-up point, 0 at the rod
  tension: number; // 0..1, snaps at 1
  stamina: number;
  t: number;
  dash: number; // seconds of a hard run left
  startX: number;
  startY: number;
}
export interface Game {
  seed: number;
  diff: Difficulty;
  spot: number;
  coins: number;
  earned: number;
  clock: number; // in-game hours (0..24 repeating), starts at 6
  day: number;
  rod: number;
  reel: number;
  line: number;
  bait: Bait;
  baits: Bait[];
  spots: boolean[];
  best: number[]; // best length per species, 0 = never caught
  count: number[];
  fish: Fish[];
  mode: Mode;
  power: number; // cast charge 0..1
  lure: { x: number; y: number; vx: number; vy: number };
  holding: boolean;
  biter: number; // index into fish while biting
  biteT: number;
  fight: Fight | null;
  last: Catch | null;
  spawnT: number;
  done: boolean;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const DIFF = {
  easy: { pull: 0.75, bite: 1.25, value: 1.2 },
  normal: { pull: 1, bite: 1, value: 1 },
  hard: { pull: 1.2, bite: 0.8, value: 0.9 },
};

export function create(seed: number, diff: Difficulty): Game {
  const g: Game = {
    seed,
    diff,
    spot: 0,
    coins: 0,
    earned: 0,
    clock: 6,
    day: 1,
    rod: 1,
    reel: 1,
    line: 1,
    bait: 'worm',
    baits: ['worm'],
    spots: SPOTS.map((_, i) => i === 0),
    best: SPECIES.map(() => 0),
    count: SPECIES.map(() => 0),
    fish: [],
    mode: 'idle',
    power: 0,
    lure: { x: DOCK_X, y: SURF - 40, vx: 0, vy: 0 },
    holding: false,
    biter: -1,
    biteT: 0,
    fight: null,
    last: null,
    spawnT: 0,
    done: false,
  };
  for (let k = 0; k < 6; k++) spawn(g, true);
  return g;
}

export const period = (h: number): 'day' | 'night' | 'dusk' => (h >= 5 && h < 7) || (h >= 18 && h < 21) ? 'dusk' : h >= 7 && h < 18 ? 'day' : 'night';
export const activeNow = (sp: Species, h: number) => sp.time === 'any' || sp.time === period(h);

/** Max reachable depth (px below the surface) for the current spot and line. */
export const maxDepthOf = (spot: number) => (BED - SURF - 20) * SPOTS[spot]!.depth;
export const maxDepth = (g: Game) => Math.min(maxDepthOf(g.spot), (BED - SURF - 20) * (0.3 + g.line * 0.14));
export const castRange = (g: Game) => 150 + g.line * 26;

export function spawn(g: Game, anywhere = false) {
  const s = { seed: g.seed };
  const pool = SPECIES.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp.spot === g.spot && activeNow(sp, g.clock));
  const total = pool.reduce((a, p) => a + p.sp.rarity, 0);
  let r = rand(s) * total;
  let pick = pool[0]!;
  for (const p of pool) {
    r -= p.sp.rarity;
    if (r <= 0) {
      pick = p;
      break;
    }
  }
  const sp = pick.sp;
  const d = sp.depth[0] + rand(s) * (sp.depth[1] - sp.depth[0]);
  const dir: 1 | -1 = rand(s) < 0.5 ? 1 : -1;
  const len = sp.len[0] + (sp.len[1] - sp.len[0]) * rand(s) ** 1.6;
  g.fish.push({
    sp: pick.i,
    len,
    x: anywhere ? 90 + rand(s) * 250 : dir === 1 ? -30 : W + 30,
    y: SURF + 10 + d * maxDepthOf(g.spot),
    vx: 0,
    vy: 0,
    dir,
    interest: 0,
    wander: rand(s) * 10,
    shy: 0,
  });
  g.seed = s.seed;
}

export const fishSize = (f: Fish) => 14 + Math.min(46, f.len * 0.3);

export function cast(g: Game, power: number) {
  if (g.mode !== 'idle' && g.mode !== 'charge') return;
  g.power = Math.max(0.15, Math.min(1, power));
  const dist = castRange(g) * g.power;
  g.lure = { x: DOCK_X, y: SURF - 60, vx: dist / 0.8, vy: -120 };
  g.mode = 'flying';
}

/** Strike while a fish is biting. Returns true if hooked. */
export function strike(g: Game): boolean {
  if (g.mode !== 'bite' || g.biter < 0) {
    if (g.mode === 'sinking') {
      // Striking at nothing spooks nearby fish.
      for (const f of g.fish) if (Math.hypot(f.x - g.lure.x, f.y - g.lure.y) < 80) f.shy = 2;
    }
    return false;
  }
  const f = g.fish[g.biter]!;
  g.fish.splice(g.biter, 1);
  g.biter = -1;
  g.mode = 'fight';
  g.fight = { fish: f, dist: 1, tension: 0.2, stamina: 1, t: 0, dash: 0, startX: g.lure.x, startY: g.lure.y };
  return true;
}

export type Ev = { t: 'splash' | 'bite' | 'miss' | 'hook' | 'snap' | 'escape' | 'land' | 'dash' | 'nibble' };

/** Fish pull strength 0..1.3 for a species and length. */
export const pullOf = (f: Fish) => {
  const sp = SPECIES[f.sp]!;
  const k = (f.len - sp.len[0]) / Math.max(1, sp.len[1] - sp.len[0]);
  return sp.power * (0.8 + k * 0.4);
};

export function step(g: Game, dt: number): Ev[] {
  const ev: Ev[] = [];
  const s = { seed: g.seed };
  const D = DIFF[g.diff];
  g.clock += dt / HOUR;
  if (g.clock >= 24) {
    g.clock -= 24;
    g.day++;
  }
  // Fish wander.
  for (const f of g.fish) {
    const sp = SPECIES[f.sp]!;
    f.wander += dt;
    f.shy = Math.max(0, f.shy - dt);
    const sz = fishSize(f);
    const lureIn = g.mode === 'sinking' && g.lure.y > SURF;
    const likes = sp.bait.includes(g.bait);
    const dx = g.lure.x - f.x;
    const dy = g.lure.y - f.y;
    const d = Math.hypot(dx, dy);
    const sense = 70 + sz * 1.5;
    if (lureIn && likes && f.shy <= 0 && d < sense && g.biter < 0) {
      // Approach the lure.
      f.vx += (dx / Math.max(d, 1)) * 60 * dt;
      f.vy += (dy / Math.max(d, 1)) * 60 * dt;
      f.dir = dx > 0 ? 1 : -1;
      if (d < sz * 0.6 + 6) {
        f.interest += dt * D.bite * (0.6 + g.reel * 0.04);
        if (f.interest > 0.9 && rand(s) < dt * 2.2) {
          g.mode = 'bite';
          g.biter = g.fish.indexOf(f);
          g.biteT = 0;
          ev.push({ t: 'bite' });
        } else if (rand(s) < dt * 1.5) ev.push({ t: 'nibble' });
      }
    } else {
      const sp0 = 18 + sp.power * 20;
      f.vx += (f.dir * sp0 - f.vx) * dt * 0.8;
      f.vy += (Math.sin(f.wander * 0.7 + f.sp) * 8 - f.vy) * dt;
      if (rand(s) < dt * 0.08) f.dir = f.dir === 1 ? -1 : 1;
    }
    f.vx *= 1 - dt * 0.6;
    f.vy *= 1 - dt * 0.9;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    const top = SURF + 10;
    const bottom = SURF + maxDepthOf(g.spot) + 10;
    f.y = Math.max(top, Math.min(bottom, f.y));
  }
  // Fish swim off the edges; keep the water stocked.
  const keep = g.biter >= 0 ? g.fish[g.biter] : null;
  g.fish = g.fish.filter((f) => f === keep || (f.x > -60 && f.x < W + 60) || f.dir === (f.x < 0 ? 1 : -1));
  if (keep) g.biter = g.fish.indexOf(keep);
  g.spawnT -= dt;
  if (g.spawnT <= 0 && g.fish.length < 7) {
    g.seed = s.seed;
    spawn(g);
    s.seed = g.seed;
    g.spawnT = 2 + rand(s) * 3;
  }

  if (g.mode === 'charge') g.power = Math.min(1, g.power + dt * 0.9);
  else if (g.mode === 'flying') {
    g.lure.x += g.lure.vx * dt;
    g.lure.y += g.lure.vy * dt;
    g.lure.vy += 300 * dt;
    if (g.lure.y >= SURF) {
      g.lure.y = SURF;
      g.lure.x = Math.min(W - 14, g.lure.x);
      g.mode = 'sinking';
      ev.push({ t: 'splash' });
      for (const f of g.fish) if (Math.hypot(f.x - g.lure.x, f.y - SURF) < 40) f.shy = 1.5;
    }
  } else if (g.mode === 'sinking') {
    const floor = SURF + maxDepth(g);
    if (g.holding) {
      // Retrieve: the lure swims toward the jetty and rises a little.
      const k = 70 + g.reel * 14;
      g.lure.x -= k * dt;
      g.lure.y = Math.max(SURF + 2, g.lure.y - k * 0.25 * dt);
      if (g.lure.x <= DOCK_X + 8) {
        g.mode = 'idle';
        g.power = 0;
      }
    } else g.lure.y = Math.min(floor, g.lure.y + (g.bait === 'fly' ? 18 : 50) * dt);
  } else if (g.mode === 'bite') {
    g.biteT += dt;
    const f = g.fish[g.biter];
    if (f) {
      f.x += (g.lure.x - f.x) * dt * 6;
      f.y += (g.lure.y - f.y) * dt * 6;
    }
    if (g.biteT > 0.75 * D.bite || !f) {
      if (f) {
        f.shy = 4;
        f.interest = 0;
        f.dir = f.x > g.lure.x ? 1 : -1;
        f.vx = f.dir * 80;
      }
      g.biter = -1;
      g.mode = 'sinking';
      ev.push({ t: 'miss' });
    }
  } else if (g.mode === 'fight' && g.fight) {
    const ft = g.fight;
    ft.t += dt;
    const base = pullOf(ft.fish) * D.pull * (0.35 + 0.65 * ft.stamina);
    if (ft.dash <= 0 && rand(s) < dt * (0.25 + base * 0.4) && ft.stamina > 0.15) {
      ft.dash = 0.6 + rand(s) * 1.2;
      ev.push({ t: 'dash' });
    }
    ft.dash = Math.max(0, ft.dash - dt);
    const pull = base * (0.7 + 0.3 * Math.sin(ft.t * 3.1 + ft.fish.len)) * (ft.dash > 0 ? 1.9 : 1);
    const grip = 0.75 + g.rod * 0.15;
    if (g.holding) {
      ft.tension += ((pull * 1.5 + 0.3) / grip - 0.55) * dt * 1.6;
      ft.dist -= ((0.12 + g.reel * 0.03) * (1 - Math.min(0.85, pull * 0.7))) * dt;
      ft.stamina -= dt * (0.05 + ft.tension * 0.09);
    } else {
      ft.tension -= dt * 1.1;
      ft.dist += pull * 0.12 * dt;
      ft.stamina -= dt * 0.02;
    }
    ft.tension = Math.max(0, ft.tension);
    ft.stamina = Math.max(0, ft.stamina);
    if (ft.tension >= 1) {
      g.mode = 'idle';
      g.fight = null;
      ev.push({ t: 'snap' });
    } else if (ft.dist >= 1.25) {
      g.mode = 'idle';
      g.fight = null;
      ev.push({ t: 'escape' });
    } else if (ft.dist <= 0) {
      land(g, ft.fish);
      ev.push({ t: 'land' });
    } else {
      // The fish's position follows the line in.
      const k = Math.min(1, ft.dist);
      const wig = Math.sin(ft.t * 6) * 12 * (ft.dash > 0 ? 2 : 1);
      ft.fish.x = DOCK_X + 10 + (ft.startX - DOCK_X - 10) * k + wig * k;
      ft.fish.y = SURF + 12 + (ft.startY - SURF - 12) * k + (ft.dist > 1 ? (ft.dist - 1) * 60 : 0);
      ft.fish.dir = ft.dash > 0 ? 1 : -1;
      g.lure.x = ft.fish.x;
      g.lure.y = ft.fish.y;
    }
  }
  g.seed = s.seed;
  return ev;
}

export function valueOf(sp: number, len: number, diff: Difficulty) {
  const s = SPECIES[sp]!;
  const mid = (s.len[0] + s.len[1]) / 2;
  return Math.max(1, Math.round(s.value * 2 * (len / mid) ** 1.3 * DIFF[diff].value));
}

export function land(g: Game, f: Fish) {
  const value = valueOf(f.sp, f.len, g.diff);
  const isNew = g.best[f.sp] === 0;
  const record = !isNew && f.len > g.best[f.sp]!;
  g.best[f.sp] = Math.max(g.best[f.sp]!, Math.round(f.len * 10) / 10);
  g.count[f.sp]!++;
  g.coins += value;
  g.earned += value;
  g.last = { sp: f.sp, len: Math.round(f.len * 10) / 10, value, isNew, record };
  g.mode = 'caught';
  g.fight = null;
}

export function dismiss(g: Game) {
  if (g.mode !== 'caught') return;
  g.mode = 'idle';
  g.last = null;
  if (caughtSpecies(g) === SPECIES_N) g.done = true;
}

export const caughtSpecies = (g: Game) => g.best.filter((b) => b > 0).length;

export function buyUpgrade(g: Game, kind: 'rod' | 'reel' | 'line'): boolean {
  const lvl = g[kind];
  if (lvl >= UPG_MAX) return false;
  const c = UPG_COST(kind, lvl);
  if (g.coins < c) return false;
  g.coins -= c;
  g[kind]++;
  return true;
}

export function buyBait(g: Game, b: Bait): boolean {
  if (g.baits.includes(b)) {
    g.bait = b;
    return true;
  }
  const c = BAITS.find((x) => x.id === b)!.cost;
  if (g.coins < c) return false;
  g.coins -= c;
  g.baits.push(b);
  g.bait = b;
  return true;
}

export function travel(g: Game, i: number): boolean {
  if (!g.spots[i]) {
    if (g.coins < SPOTS[i]!.cost) return false;
    g.coins -= SPOTS[i]!.cost;
    g.spots[i] = true;
  }
  if (g.mode !== 'idle' && g.mode !== 'caught') return false;
  g.spot = i;
  g.fish = [];
  g.mode = 'idle';
  for (let k = 0; k < 6; k++) spawn(g, true);
  return true;
}

export const score = (g: Game) => g.earned + caughtSpecies(g) * 150;
