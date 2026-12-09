/**
 * Driftwood Isle: survive on a desert island, gather and craft, keep a fire through the nights,
 * and build a raft to sail on. Pure world generation and rules.
 */
import type { Difficulty } from '../shared/difficulty';

export const N = 34;
export const T = 24;
export const ISLES = 3;
export const SPEED = 74;
export const REACH = 1.6; // tiles

export type Ground = 'water' | 'sand' | 'grass';
export type Obj = 'tree' | 'palm' | 'rock' | 'bush' | 'reeds' | 'drift' | 'flint' | 'fire' | 'raft' | 'stump';
export type Item = 'wood' | 'stone' | 'flint' | 'fiber' | 'rope' | 'berry' | 'coconut' | 'crab' | 'cooked';
export type Tool = 'axe' | 'pick' | 'spear';
export const ITEMS: Item[] = ['wood', 'stone', 'flint', 'fiber', 'rope', 'berry', 'coconut', 'crab', 'cooked'];
export const FOOD: Partial<Record<Item, number>> = { berry: 10, coconut: 16, crab: 8, cooked: 32 };

export type Recipe = { id: Tool | 'rope' | 'fire'; needs: Partial<Record<Item, number>> };
export const RECIPES: Recipe[] = [
  { id: 'axe', needs: { wood: 2, flint: 1 } },
  { id: 'pick', needs: { wood: 2, flint: 2 } },
  { id: 'spear', needs: { wood: 2, flint: 1 } },
  { id: 'rope', needs: { fiber: 3 } },
  { id: 'fire', needs: { wood: 3, flint: 1 } },
];

export interface Cell {
  g: Ground;
  o: Obj | null;
  regrow: number; // seconds until the object returns (stump/empty)
  was: Obj | null;
  fuel: number; // fires only
}
export interface Crab {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}
export interface Isle {
  diff: Difficulty;
  isle: number;
  seed: number;
  cells: Cell[];
  x: number;
  y: number;
  path: number[];
  goal: number; // tile to act on when we arrive (-1 none)
  act: number; // seconds left on the current action
  actOn: number;
  hp: number;
  food: number;
  inv: Record<Item, number>;
  tools: Record<Tool, boolean>;
  raft: Record<'wood' | 'rope' | 'stone', number>;
  raftAt: number;
  crabs: Crab[];
  t: number;
  day: number;
  phase: 'play' | 'sailed' | 'dead' | 'won';
  score: number;
  days: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Per-isle climate: day and night lengths, hunger and cold. */
export const CLIMATE = [
  { day: 95, night: 45, hunger: 1, cold: 2.2 },
  { day: 90, night: 40, hunger: 1.35, cold: 1.6 },
  { day: 80, night: 60, hunger: 1.15, cold: 3.2 },
];
const DIFF: Record<Difficulty, { hunger: number; cold: number; raft: number }> = {
  easy: { hunger: 0.75, cold: 0.6, raft: 0.8 },
  normal: { hunger: 1, cold: 1, raft: 1 },
  hard: { hunger: 1.2, cold: 1.3, raft: 1.2 },
};
export const RAFT_BASE = { wood: 36, rope: 12, stone: 10 };
export const raftNeed = (g: Isle, k: keyof typeof RAFT_BASE) => Math.round(RAFT_BASE[k] * (1 + g.isle * 0.35) * DIFF[g.diff].raft);
export const cycle = (g: Isle) => CLIMATE[g.isle]!.day + CLIMATE[g.isle]!.night;
export const isNight = (g: Isle) => g.t % cycle(g) >= CLIMATE[g.isle]!.day;

export const idx = (c: number, r: number) => r * N + c;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < N && r < N;
export const tileOf = (x: number, y: number) => idx(Math.floor(x / T), Math.floor(y / T));
const blocks = (cell: Cell) => cell.g === 'water' || (cell.o !== null && cell.o !== 'drift' && cell.o !== 'flint' && cell.o !== 'stump');

export function createIsle(seed: number, diff: Difficulty, isle: number, carry?: { inv: Record<Item, number>; tools: Record<Tool, boolean>; score: number; days: number }): Isle {
  const s = { seed: seed ^ (isle * 9973) };
  const cells: Cell[] = [];
  const ph = rand(s) * 6;
  const c0 = (N - 1) / 2;
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const dx = (c - c0) / (N / 2);
      const dy = (r - c0) / (N / 2);
      const a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) / (0.78 + Math.sin(a * 3 + ph) * 0.09 + Math.sin(a * 5 + ph * 2) * 0.05);
      const g: Ground = d > 1 ? 'water' : d > 0.8 ? 'sand' : 'grass';
      cells.push({ g, o: null, regrow: 0, was: null, fuel: 0 });
    }
  // Scatter resources.
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]!;
    const roll = rand(s);
    if (cell.g === 'grass') {
      if (roll < 0.13) cell.o = 'tree';
      else if (roll < 0.19) cell.o = 'rock';
      else if (roll < 0.235) cell.o = 'bush';
      else if (roll < 0.27) cell.o = 'reeds';
    } else if (cell.g === 'sand') {
      if (roll < 0.1) cell.o = 'palm';
      else if (roll < 0.15) cell.o = 'drift';
      else if (roll < 0.19) cell.o = 'flint';
    }
  }
  // Start on the southern beach, with the raft site beside you.
  let start = -1;
  for (let r = N - 1; r >= 0 && start < 0; r--)
    for (let c = Math.floor(N / 2) - 2; c <= Math.floor(N / 2) + 2; c++)
      if (cells[idx(c, r)]!.g === 'sand' && cells[idx(c, r - 1)]?.g !== 'water') {
        start = idx(c, r - 1);
        break;
      }
  const sc = start % N;
  const sr = (start - sc) / N;
  // Clear a small camp.
  for (let r = sr - 1; r <= sr + 1; r++) for (let c = sc - 1; c <= sc + 1; c++) if (inside(c, r) && cells[idx(c, r)]!.g !== 'water') cells[idx(c, r)]!.o = null;
  let raftAt = idx(sc, sr + 1);
  if (cells[raftAt]!.g === 'water') raftAt = idx(sc + 1, sr);
  cells[raftAt]!.o = 'raft';
  const crabs: Crab[] = [];
  for (let k = 0; k < 7; k++) {
    for (let tries = 0; tries < 60; tries++) {
      const i = Math.floor(rand(s) * cells.length);
      if (cells[i]!.g !== 'sand' || cells[i]!.o) continue;
      crabs.push({ x: (i % N) * T + T / 2, y: Math.floor(i / N) * T + T / 2, vx: 0, vy: 0, t: rand(s) * 3 });
      break;
    }
  }
  const inv = carry?.inv ?? { wood: 0, stone: 0, flint: 0, fiber: 0, rope: 0, berry: 2, coconut: 0, crab: 0, cooked: 0 };
  return {
    diff,
    isle,
    seed: s.seed,
    cells,
    x: sc * T + T / 2,
    y: sr * T + T / 2,
    path: [],
    goal: -1,
    act: 0,
    actOn: -1,
    hp: 100,
    food: 80,
    inv,
    tools: carry?.tools ?? { axe: false, pick: false, spear: false },
    raft: { wood: 0, rope: 0, stone: 0 },
    raftAt,
    crabs,
    t: 8,
    day: 1,
    phase: 'play',
    score: carry?.score ?? 0,
    days: carry?.days ?? 0,
  };
}

/** Shortest walk to a tile, or to stand next to it if it is blocked. */
export function walkTo(g: Isle, target: number): boolean {
  const from = tileOf(g.x, g.y);
  const goalCell = g.cells[target];
  if (!goalCell || goalCell.g === 'water') {
    // Allow tapping the shore of the raft's water side.
    if (target !== g.raftAt) return false;
  }
  const prev = new Int32Array(N * N).fill(-1);
  prev[from] = from;
  const q = [from];
  let end = -1;
  const near = (i: number) => {
    const c = i % N;
    const r = (i - c) / N;
    return Math.abs(c - (target % N)) <= 1 && Math.abs(r - Math.floor(target / N)) <= 1;
  };
  const wantAdj = blocks(g.cells[target]!) || target === g.raftAt;
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    if ((wantAdj && near(i)) || (!wantAdj && i === target)) {
      end = i;
      break;
    }
    const c = i % N;
    const r = (i - c) / N;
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
      if (prev[j]! >= 0 || blocks(g.cells[j]!)) continue;
      prev[j] = i;
      q.push(j);
    }
  }
  if (end < 0) return false;
  const path: number[] = [];
  for (let i = end; i !== from; i = prev[i]!) path.push(i);
  g.path = path.reverse();
  g.goal = target;
  g.act = 0;
  return true;
}

/** Steer by direction (keyboard): a one-tile step. */
export function stepDir(g: Isle, dc: number, dr: number) {
  const c = Math.floor(g.x / T) + dc;
  const r = Math.floor(g.y / T) + dr;
  if (!inside(c, r) || blocks(g.cells[idx(c, r)]!)) return false;
  g.path = [idx(c, r)];
  g.goal = -1;
  return true;
}

export const ACT_TIME: Partial<Record<Obj, number>> = { tree: 2.4, palm: 1.2, rock: 2.8, bush: 0.9, reeds: 1.0, drift: 0.6, flint: 0.6, fire: 0.3, raft: 0.8 };

export type Ev =
  | { t: 'gain'; i: number; item: Item; n: number }
  | { t: 'need'; i: number; tool: Tool }
  | { t: 'fuel' | 'cook' | 'build' | 'sail' | 'eat' | 'craft' | 'hurt' | 'dead' | 'dawn' | 'dusk' | 'chop'; i?: number; n?: number }
  | { t: 'catch'; x: number; y: number };

function gain(g: Isle, item: Item, n: number, i: number, ev: Ev[]) {
  g.inv[item] += n;
  ev.push({ t: 'gain', i, item, n });
}

function clear(cell: Cell, wait: number, stump = false) {
  cell.was = cell.o;
  cell.o = stump ? 'stump' : null;
  cell.regrow = wait;
}

/** Do the thing at a tile: harvest, fuel or cook at a fire, or add to the raft. */
export function interact(g: Isle, i: number, ev: Ev[]) {
  const cell = g.cells[i];
  if (!cell) return;
  switch (cell.o) {
    case 'tree':
      if (!g.tools.axe) {
        gain(g, 'wood', 1, i, ev);
        ev.push({ t: 'need', i, tool: 'axe' });
        clear(cell, 45, true);
        cell.was = 'tree';
      } else {
        gain(g, 'wood', 3, i, ev);
        clear(cell, 70, true);
        ev.push({ t: 'chop', i });
      }
      break;
    case 'palm':
      if (g.tools.axe) {
        gain(g, 'wood', 2, i, ev);
        gain(g, 'coconut', 1, i, ev);
        clear(cell, 80, true);
      } else {
        gain(g, 'coconut', 1, i, ev);
        cell.was = 'palm';
        cell.o = 'stump';
        cell.regrow = 40;
      }
      break;
    case 'rock':
      if (!g.tools.pick) {
        ev.push({ t: 'need', i, tool: 'pick' });
        if (rand(g) < 0.5) gain(g, 'flint', 1, i, ev);
        return;
      }
      gain(g, 'stone', 2, i, ev);
      if (rand(g) < 0.4) gain(g, 'flint', 1, i, ev);
      clear(cell, 120);
      break;
    case 'bush':
      gain(g, 'berry', 2, i, ev);
      cell.was = 'bush';
      cell.o = 'stump';
      cell.regrow = 40;
      break;
    case 'reeds':
      gain(g, 'fiber', 2, i, ev);
      cell.was = 'reeds';
      cell.o = 'stump';
      cell.regrow = 30;
      break;
    case 'drift':
      gain(g, 'wood', 1, i, ev);
      clear(cell, 9999);
      break;
    case 'flint':
      gain(g, 'flint', 1, i, ev);
      clear(cell, 9999);
      break;
    case 'fire':
      if (g.inv.crab > 0) {
        g.inv.cooked += g.inv.crab;
        ev.push({ t: 'cook', i, n: g.inv.crab });
        g.inv.crab = 0;
      } else if (g.inv.wood > 0 && cell.fuel < 150) {
        g.inv.wood--;
        cell.fuel = Math.min(180, cell.fuel + 40);
        ev.push({ t: 'fuel', i });
      }
      break;
    case 'raft': {
      let added = 0;
      for (const k of ['wood', 'rope', 'stone'] as const) {
        const want = raftNeed(g, k) - g.raft[k];
        const give = Math.min(want, g.inv[k]);
        if (give > 0) {
          g.inv[k] -= give;
          g.raft[k] += give;
          added += give;
        }
      }
      if (added) ev.push({ t: 'build', i, n: added });
      if (raftDone(g)) {
        g.phase = 'sailed';
        g.score += 2000 * (g.isle + 1) + Math.max(0, 8 - g.day) * 300;
        ev.push({ t: 'sail' });
      }
      break;
    }
    default:
      break;
  }
}

export const raftDone = (g: Isle) => (['wood', 'rope', 'stone'] as const).every((k) => g.raft[k] >= raftNeed(g, k));
export const canCraft = (g: Isle, r: Recipe) => (r.id === 'rope' || r.id === 'fire' || !g.tools[r.id as Tool]) && Object.entries(r.needs).every(([k, n]) => g.inv[k as Item] >= (n ?? 0));

export function craft(g: Isle, id: Recipe['id'], ev: Ev[] = []): boolean {
  const r = RECIPES.find((x) => x.id === id)!;
  if (g.phase !== 'play' || !canCraft(g, r)) return false;
  if (id === 'fire') {
    // Lay the fire on the tile you stand on, or a free neighbour.
    const c = Math.floor(g.x / T);
    const rr = Math.floor(g.y / T);
    let spot = -1;
    for (const [dc, dr] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ] as const) {
      const j = idx(c + dc, rr + dr);
      if (inside(c + dc, rr + dr) && g.cells[j]!.g !== 'water' && !g.cells[j]!.o) {
        spot = j;
        break;
      }
    }
    if (spot < 0) return false;
    g.cells[spot]!.o = 'fire';
    g.cells[spot]!.fuel = 90;
  }
  for (const [k, n] of Object.entries(r.needs)) g.inv[k as Item] -= n ?? 0;
  if (id === 'rope') g.inv.rope++;
  else if (id !== 'fire') g.tools[id] = true;
  ev.push({ t: 'craft' });
  return true;
}

/** Eat the most filling food you carry. */
export function eat(g: Isle): Ev[] {
  if (g.phase !== 'play' || g.food >= 98) return [];
  const best = (['cooked', 'coconut', 'berry', 'crab'] as Item[]).find((k) => g.inv[k] > 0);
  if (!best) return [];
  g.inv[best]--;
  g.food = Math.min(100, g.food + FOOD[best]!);
  if (best === 'cooked') g.hp = Math.min(100, g.hp + 8);
  return [{ t: 'eat' }];
}

/** Is a point warmed by a burning fire? */
export function warmAt(g: Isle, x: number, y: number) {
  for (let i = 0; i < g.cells.length; i++) {
    const cell = g.cells[i]!;
    if (cell.o !== 'fire' || cell.fuel <= 0) continue;
    const fx = (i % N) * T + T / 2;
    const fy = Math.floor(i / N) * T + T / 2;
    if (Math.hypot(fx - x, fy - y) < 3.2 * T) return true;
  }
  return false;
}

export function step(g: Isle, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (g.phase !== 'play') return ev;
  const nightBefore = isNight(g);
  g.t += dt;
  const night = isNight(g);
  if (night && !nightBefore) ev.push({ t: 'dusk' });
  if (!night && nightBefore) {
    g.day++;
    g.days++;
    ev.push({ t: 'dawn' });
    // Driftwood and flint wash up each morning.
    for (const cell of g.cells)
      if ((cell.was === 'drift' || cell.was === 'flint') && !cell.o) {
        cell.o = cell.was;
        cell.was = null;
      }
  }
  // Movement along the path.
  if (g.act > 0) {
    g.act -= dt;
    if (g.act <= 0) {
      interact(g, g.actOn, ev);
      g.actOn = -1;
    }
  } else if (g.path.length) {
    const next = g.path[0]!;
    const tx = (next % N) * T + T / 2;
    const ty = Math.floor(next / N) * T + T / 2;
    const d = Math.hypot(tx - g.x, ty - g.y);
    const stepLen = SPEED * dt;
    if (d <= stepLen) {
      g.x = tx;
      g.y = ty;
      g.path.shift();
    } else {
      g.x += ((tx - g.x) / d) * stepLen;
      g.y += ((ty - g.y) / d) * stepLen;
    }
  } else if (g.goal >= 0) {
    const goal = g.goal;
    g.goal = -1;
    const o = g.cells[goal]!.o;
    if (o) {
      g.act = ACT_TIME[o] ?? 0.4;
      g.actOn = goal;
    }
  }
  // Regrowth.
  for (const cell of g.cells) {
    if (cell.regrow > 0 && cell.regrow < 9000) {
      cell.regrow -= dt;
      if (cell.regrow <= 0 && cell.was) {
        cell.o = cell.was === 'tree' || cell.was === 'palm' || cell.was === 'bush' || cell.was === 'reeds' || cell.was === 'rock' ? cell.was : cell.o;
        cell.was = null;
      }
    }
    if (cell.o === 'fire') cell.fuel = Math.max(0, cell.fuel - dt);
  }
  // Crabs scuttle along the beach; with a spear you can catch one by walking up to it.
  for (const cr of g.crabs) {
    cr.t -= dt;
    if (cr.t <= 0) {
      const a = rand(g) * Math.PI * 2;
      cr.vx = Math.cos(a) * 26;
      cr.vy = Math.sin(a) * 26;
      cr.t = 1 + rand(g) * 2;
    }
    const nx = cr.x + cr.vx * dt;
    const ny = cr.y + cr.vy * dt;
    const cell = g.cells[tileOf(nx, ny)];
    if (cell && cell.g === 'sand' && (!cell.o || cell.o === 'drift' || cell.o === 'flint')) {
      cr.x = nx;
      cr.y = ny;
    } else cr.t = 0;
    if (g.tools.spear && Math.hypot(cr.x - g.x, cr.y - g.y) < 16) {
      g.inv.crab++;
      ev.push({ t: 'catch', x: cr.x, y: cr.y });
      // A new crab scuttles in somewhere else on the beach.
      for (let tries = 0; tries < 60; tries++) {
        const i = Math.floor(rand(g) * g.cells.length);
        if (g.cells[i]!.g === 'sand' && !g.cells[i]!.o) {
          cr.x = (i % N) * T + T / 2;
          cr.y = Math.floor(i / N) * T + T / 2;
          break;
        }
      }
    }
  }
  // Hunger and cold.
  const C = CLIMATE[g.isle]!;
  g.food = Math.max(0, g.food - dt * 0.55 * C.hunger * DIFF[g.diff].hunger);
  if (g.food <= 0) g.hp -= dt * 1.5;
  if (night && !warmAt(g, g.x, g.y)) g.hp -= dt * C.cold * DIFF[g.diff].cold;
  else if (g.food > 50) g.hp = Math.min(100, g.hp + dt * 0.4);
  if (g.hp <= 0) {
    g.hp = 0;
    g.phase = 'dead';
    ev.push({ t: 'dead' });
  }
  return ev;
}

/** After sailing: the next isle, keeping your pack and tools; the last one wins. */
export function sailOn(g: Isle): Isle {
  if (g.isle >= ISLES - 1) {
    g.phase = 'won';
    return g;
  }
  // Only food and tools fit on the raft: the rest is used up or left behind.
  const inv = { wood: 0, stone: 0, flint: 0, fiber: 0, rope: 0, berry: g.inv.berry, coconut: g.inv.coconut, crab: 0, cooked: g.inv.cooked };
  return createIsle(g.seed, g.diff, g.isle + 1, { inv, tools: { ...g.tools }, score: g.score, days: g.days });
}

export const totalScore = (g: Isle) => g.score + g.days * 100 + Object.values(g.raft).reduce((a, n) => a + n, 0) * 10;
