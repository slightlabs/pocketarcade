/**
 * Hearthfield: a three-season farm. Till, plant, water and harvest on a daily energy
 * budget; sell the crops, expand the field and fill each season's request board.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 6;
export const ROWS = 7;
export const DAYS = 20;
export const SEASONS = 3;
export const START_ROWS = 3;

export interface Crop { id: string; season: number; grow: number; regrow: number; seed: number; sell: number; col: string }
export const CROPS: Crop[] = [
  { id: 'turnip', season: 0, grow: 4, regrow: 0, seed: 20, sell: 60, col: '#f5f5f4' },
  { id: 'potato', season: 0, grow: 6, regrow: 0, seed: 50, sell: 140, col: '#b45309' },
  { id: 'berry', season: 0, grow: 8, regrow: 4, seed: 100, sell: 110, col: '#e11d48' },
  { id: 'tomato', season: 1, grow: 8, regrow: 3, seed: 90, sell: 70, col: '#dc2626' },
  { id: 'corn', season: 1, grow: 10, regrow: 4, seed: 150, sell: 100, col: '#facc15' },
  { id: 'melon', season: 1, grow: 12, regrow: 0, seed: 160, sell: 480, col: '#65a30d' },
  { id: 'yam', season: 2, grow: 7, regrow: 0, seed: 60, sell: 170, col: '#9a3412' },
  { id: 'grape', season: 2, grow: 9, regrow: 3, seed: 120, sell: 100, col: '#7c3aed' },
  { id: 'pumpkin', season: 2, grow: 13, regrow: 0, seed: 200, sell: 660, col: '#ea580c' },
];
export const cropById = (id: string) => CROPS.find((c) => c.id === id)!;

export const COST = { till: 3, water: 1, plant: 1, harvest: 1, clear: 2 };
export const PRICE = { sprinkler: 600, row: 1000, energy: 1400, can: 2500 };
export const MAX_SPRINKLERS = 6;

export interface Plant { id: string; age: number; watered: boolean; dead: boolean; perfect: boolean; harvests: number }
export interface Tile { tilled: boolean; wet: boolean; plant: Plant | null; sprinkler: boolean }
export interface Request { id: string; n: number; got: number; reward: number }
export interface Farm {
  diff: Difficulty;
  day: number; // 0-based within the season
  season: number;
  gold: number;
  energy: number;
  maxEnergy: number;
  rows: number;
  bigCan: boolean;
  sprinklers: number;
  tiles: Tile[];
  seeds: Record<string, number>;
  rain: boolean;
  rainTomorrow: boolean;
  shipped: number;
  shippedToday: { id: string; n: number; gold: number }[];
  requests: Request[];
  done: number;
  seed: number;
  over: boolean;
}

export const rand = (f: { seed: number }) => {
  f.seed = (f.seed + 0x6d2b79f5) | 0;
  let t = f.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { gold: number; req: number; price: number }> = {
  easy: { gold: 600, req: 0.7, price: 1.15 },
  normal: { gold: 400, req: 1, price: 1 },
  hard: { gold: 250, req: 1.3, price: 0.9 },
};

export const sellPrice = (f: Farm, id: string, perfect: boolean) => Math.round(cropById(id).sell * DIFF[f.diff].price * (perfect ? 1.5 : 1));

function makeRequests(f: Farm): Request[] {
  const crops = CROPS.filter((c) => c.season === f.season);
  const k = DIFF[f.diff].req;
  return crops.map((c) => {
    const n = Math.max(3, Math.round((c.regrow ? 14 : c.sell > 400 ? 5 : 10) * k));
    return { id: c.id, n, got: 0, reward: Math.round(n * c.sell * 0.6 + 300) };
  });
}

export function createFarm(seed: number, diff: Difficulty): Farm {
  const f: Farm = {
    diff,
    day: 0,
    season: 0,
    gold: DIFF[diff].gold,
    energy: 100,
    maxEnergy: 100,
    rows: START_ROWS,
    bigCan: false,
    sprinklers: 0,
    tiles: Array.from({ length: COLS * ROWS }, () => ({ tilled: false, wet: false, plant: null, sprinkler: false })),
    seeds: { turnip: 6 },
    rain: false,
    rainTomorrow: false,
    shipped: 0,
    shippedToday: [],
    requests: [],
    done: 0,
    seed,
    over: false,
  };
  f.requests = makeRequests(f);
  f.rainTomorrow = rand(f) < 0.2;
  return f;
}

export const tileAt = (f: Farm, c: number, r: number) => (c >= 0 && c < COLS && r >= 0 && r < f.rows ? f.tiles[r * COLS + c]! : null);
export const ripe = (p: Plant) => !p.dead && p.age >= cropById(p.id).grow;
/** Growth stage 0..3 for drawing. */
export const stage = (p: Plant) => {
  const c = cropById(p.id);
  return p.age >= c.grow ? 3 : Math.min(2, Math.floor((p.age / c.grow) * 3));
};

export type Tool = 'hoe' | 'can' | 'seed' | 'sprinkler';
export type Result = { ok: boolean; what?: 'till' | 'water' | 'plant' | 'harvest' | 'clear' | 'sprinkler'; gold?: number; why?: 'energy' | 'seeds' | 'blocked' };

const spend = (f: Farm, n: number) => {
  if (f.energy < n) return false;
  f.energy -= n;
  return true;
};

function water(t: Tile) {
  t.wet = true;
  if (t.plant) t.plant.watered = true;
}

/** Apply a tool to a tile. Tapping a ripe crop always harvests it. */
export function act(f: Farm, c: number, r: number, tool: Tool, seedId?: string): Result {
  const t = tileAt(f, c, r);
  if (!t || f.over) return { ok: false, why: 'blocked' };
  const p = t.plant;
  if (p && ripe(p)) {
    if (!spend(f, COST.harvest)) return { ok: false, why: 'energy' };
    const crop = cropById(p.id);
    const gold = sellPrice(f, p.id, p.perfect);
    f.shippedToday.push({ id: p.id, n: 1, gold });
    const req = f.requests.find((q) => q.id === p.id);
    if (req && req.got < req.n) {
      req.got++;
      if (req.got === req.n) {
        f.gold += req.reward;
        f.done++;
      }
    }
    if (crop.regrow) {
      p.age = crop.grow - crop.regrow;
      p.harvests++;
    } else t.plant = null;
    return { ok: true, what: 'harvest', gold };
  }
  if (tool === 'hoe') {
    if (t.sprinkler) {
      // Pick a sprinkler back up.
      t.sprinkler = false;
      f.sprinklers++;
      return { ok: true, what: 'clear' };
    }
    if (p) {
      if (!spend(f, COST.clear)) return { ok: false, why: 'energy' };
      t.plant = null;
      return { ok: true, what: 'clear' };
    }
    if (t.tilled) return { ok: false, why: 'blocked' };
    if (!spend(f, COST.till)) return { ok: false, why: 'energy' };
    t.tilled = true;
    if (f.rain) t.wet = true;
    return { ok: true, what: 'till' };
  }
  if (tool === 'can') {
    const spots: Tile[] = [];
    for (let dr = f.bigCan ? -1 : 0; dr <= (f.bigCan ? 1 : 0); dr++)
      for (let dc = f.bigCan ? -1 : 0; dc <= (f.bigCan ? 1 : 0); dc++) {
        const q = tileAt(f, c + dc, r + dr);
        if (q && q.tilled && !q.wet) spots.push(q);
      }
    if (!spots.length) return { ok: false, why: 'blocked' };
    if (!spend(f, COST.water)) return { ok: false, why: 'energy' };
    spots.forEach((q) => water(q));
    return { ok: true, what: 'water' };
  }
  if (tool === 'seed') {
    if (!seedId || !t.tilled || p || t.sprinkler) return { ok: false, why: 'blocked' };
    if (!f.seeds[seedId]) return { ok: false, why: 'seeds' };
    if (!spend(f, COST.plant)) return { ok: false, why: 'energy' };
    f.seeds[seedId]!--;
    t.plant = { id: seedId, age: 0, watered: t.wet, dead: false, perfect: true, harvests: 0 };
    return { ok: true, what: 'plant' };
  }
  if (tool === 'sprinkler') {
    if (f.sprinklers <= 0 || p) return { ok: false, why: f.sprinklers <= 0 ? 'seeds' : 'blocked' };
    f.sprinklers--;
    t.sprinkler = true;
    t.tilled = false;
    return { ok: true, what: 'sprinkler' };
  }
  return { ok: false };
}

export function buySeeds(f: Farm, id: string, n = 1): boolean {
  const c = cropById(id);
  if (c.season !== f.season || f.gold < c.seed * n) return false;
  f.gold -= c.seed * n;
  f.seeds[id] = (f.seeds[id] ?? 0) + n;
  return true;
}

export type Upgrade = 'sprinkler' | 'row' | 'energy' | 'can';
export const upgradeCost = (f: Farm, u: Upgrade) => (u === 'row' ? PRICE.row * (f.rows - START_ROWS + 1) : u === 'energy' ? PRICE.energy + (f.maxEnergy - 100) * 40 : PRICE[u]);
export const canUpgrade = (f: Farm, u: Upgrade) =>
  u === 'row' ? f.rows < ROWS : u === 'energy' ? f.maxEnergy < 160 : u === 'can' ? !f.bigCan : f.sprinklers + f.tiles.filter((t) => t.sprinkler).length < MAX_SPRINKLERS;
export function buy(f: Farm, u: Upgrade): boolean {
  const cost = upgradeCost(f, u);
  if (!canUpgrade(f, u) || f.gold < cost) return false;
  f.gold -= cost;
  if (u === 'row') f.rows++;
  else if (u === 'energy') f.maxEnergy += 20;
  else if (u === 'can') f.bigCan = true;
  else f.sprinklers++;
  return true;
}

/** Sleep: ship the day's harvest, grow watered plants, roll the weather and seasons. */
export function endDay(f: Farm): { gold: number; seasonEnd: boolean } {
  const gold = f.shippedToday.reduce((s, x) => s + x.gold, 0);
  f.gold += gold;
  f.shipped += gold;
  f.shippedToday = [];
  for (const t of f.tiles) {
    const p = t.plant;
    if (p && !p.dead) {
      if (p.watered) p.age++;
      else p.perfect = false;
    }
  }
  f.day++;
  let seasonEnd = false;
  if (f.day >= DAYS) {
    seasonEnd = true;
    f.day = 0;
    f.season++;
    // Crops wither at the turn of the season.
    for (const t of f.tiles) if (t.plant) t.plant.dead = true;
    f.seeds = {};
    if (f.season >= SEASONS) {
      f.over = true;
      return { gold, seasonEnd };
    }
    f.requests = makeRequests(f);
  }
  f.rain = f.rainTomorrow;
  f.rainTomorrow = rand(f) < (f.season === 1 ? 0.12 : 0.22);
  f.energy = f.maxEnergy;
  // Each morning: rain or sprinklers water the field; otherwise it dries out.
  for (const t of f.tiles) {
    t.wet = false;
    if (t.plant) t.plant.watered = false;
  }
  f.tiles.forEach((t, i) => {
    if (!t.sprinkler) return;
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const q = tileAt(f, c + dc, r + dr);
        if (q && q.tilled) water(q);
      }
  });
  if (f.rain) for (const t of f.tiles) if (t.tilled) water(t);
  return { gold, seasonEnd };
}

export const score = (f: Farm) => f.shipped + f.done * 1500 + Math.max(0, f.gold - DIFF[f.diff].gold);
