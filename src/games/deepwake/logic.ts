/**
 * Deepwake: dive a lamp-lit submarine into a deep cave, gather treasure and relics,
 * and surface before the air runs out. Pure world generation, physics and rules.
 */
import type { Difficulty } from '../shared/difficulty';

export const CELL = 18;
export const COLS = 40;
export const ROWS = 220;
export const WORLD_W = COLS * CELL;
export const WORLD_H = ROWS * CELL;
export const SURFACE = 2 * CELL;
export const DOCK = { x: 3 * CELL, y: 2.6 * CELL };
export const SUB_R = 9;
export const ZONES = [0, 50, 110, 170] as const; // first row of each zone
export const RELIC_ROWS = [46, 104, 160, 198, 214];
export const zoneOf = (y: number) => {
  const row = y / CELL;
  return row >= 170 ? 3 : row >= 110 ? 2 : row >= 50 ? 1 : 0;
};

export type Loot = 'shell' | 'pearl' | 'gold' | 'gem' | 'relic';
export const VALUE: Record<Loot, number> = {
  shell: 12,
  pearl: 40,
  gold: 110,
  gem: 260,
  relic: 400,
};
export interface Item {
  x: number;
  y: number;
  k: Loot;
  got: boolean;
  id: number;
  /** A relic picked up but not yet brought home. */
  held?: boolean;
}
export interface Critter {
  k: 'jelly' | 'eel';
  x: number;
  y: number;
  vx: number;
  vy: number;
  home: number;
  t: number;
}
export type Up = 'tank' | 'hull' | 'lamp' | 'engine' | 'cargo';
export const UPS: Up[] = ['tank', 'hull', 'lamp', 'engine', 'cargo'];
export const UP_COST = [0, 120, 350, 800, 1600];
export const MAX_UP = 4;

export interface World {
  cells: number[];
  items: Item[];
  critters: Critter[];
}
export interface Sub {
  diff: Difficulty;
  seed: number;
  world: World;
  x: number;
  y: number;
  vx: number;
  vy: number;
  air: number;
  hull: number;
  cargo: Loot[];
  money: number;
  earned: number;
  relics: number;
  ups: Record<Up, number>;
  docked: boolean;
  phase: 'dive' | 'dock' | 'lost' | 'won';
  dives: number;
  hurtT: number;
  deepest: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { air: number; dmg: number; critters: number }> = {
  easy: { air: 1.3, dmg: 0.6, critters: 0.7 },
  normal: { air: 1, dmg: 1, critters: 1 },
  hard: { air: 0.85, dmg: 1.35, critters: 1.3 },
};

export const solidAt = (w: World, x: number, y: number) => {
  const c = Math.floor(x / CELL);
  const r = Math.floor(y / CELL);
  if (c < 0 || c >= COLS || r >= ROWS) return true;
  if (r < 0) return false;
  return w.cells[r * COLS + c] === 1;
};

/** Generate the cave: a guaranteed winding shaft, cellular-automaton caverns, loot and critters. */
export function makeWorld(s: { seed: number }, diff: Difficulty): World {
  let cells: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const edge = c === 0 || c === COLS - 1 || r === ROWS - 1;
      const fill = 0.42 + (r / ROWS) * 0.08;
      cells.push(r < 4 ? 0 : edge ? 1 : rand(s) < fill ? 1 : 0);
    }
  }
  for (let it = 0; it < 4; it++) {
    const next = cells.slice();
    for (let r = 4; r < ROWS - 1; r++)
      for (let c = 1; c < COLS - 1; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (cells[(r + dr) * COLS + c + dc]) n++;
        next[r * COLS + c] = n >= 5 ? 1 : 0;
      }
    cells = next;
  }
  // A winding shaft from the surface to the floor keeps every depth reachable.
  let x = 6;
  for (let r = 2; r < ROWS - 2; r++) {
    x += Math.round((rand(s) - 0.5) * 3);
    if (rand(s) < 0.04) x += (rand(s) < 0.5 ? -1 : 1) * 6;
    x = Math.max(3, Math.min(COLS - 5, x));
    for (let c = x - 2; c <= x + 2; c++) cells[r * COLS + c] = 0;
  }
  // Open water at the surface.
  for (let r = 0; r < 4; r++) for (let c = 0; c < COLS; c++) cells[r * COLS + c] = 0;
  for (let c = 0; c < COLS; c++) cells[(ROWS - 1) * COLS + c] = 1;
  for (let r = 0; r < ROWS; r++) {
    cells[r * COLS] = 1;
    cells[r * COLS + COLS - 1] = 1;
  }
  // Keep only water connected to the surface.
  const seen = new Uint8Array(COLS * ROWS);
  const q = [0 * COLS + 5];
  seen[q[0]!] = 1;
  while (q.length) {
    const i = q.pop()!;
    for (const d of [1, -1, COLS, -COLS]) {
      const j = i + d;
      if (j < 0 || j >= COLS * ROWS || seen[j] || cells[j]) continue;
      if (Math.abs((j % COLS) - (i % COLS)) > 1) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
  for (let i = 0; i < COLS * ROWS; i++) if (!seen[i]) cells[i] = 1;
  const w: World = { cells, items: [], critters: [] };
  const open = (c: number, r: number) => r >= 0 && r < ROWS && c >= 0 && c < COLS && cells[r * COLS + c] === 0;
  let id = 1;
  // Loot sits on cave floors.
  for (let r = 6; r < ROWS - 1; r++) {
    for (let c = 1; c < COLS - 1; c++) {
      if (!open(c, r) || open(c, r + 1)) continue;
      const z = r >= 170 ? 3 : r >= 110 ? 2 : r >= 50 ? 1 : 0;
      if (rand(s) > 0.3) continue;
      const roll = rand(s);
      const k: Loot =
        z === 0
          ? roll < 0.8
            ? 'shell'
            : 'pearl'
          : z === 1
            ? roll < 0.5
              ? 'pearl'
              : roll < 0.9
                ? 'shell'
                : 'gold'
            : z === 2
              ? roll < 0.55
                ? 'gold'
                : roll < 0.85
                  ? 'pearl'
                  : 'gem'
              : roll < 0.6
                ? 'gem'
                : 'gold';
      w.items.push({
        x: c * CELL + CELL / 2,
        y: r * CELL + CELL / 2 + 3,
        k,
        got: false,
        id: id++,
      });
    }
  }
  // Relics: the open floor cell nearest each relic row, far from the shaft.
  for (const rr of RELIC_ROWS) {
    let best: [number, number] | null = null;
    let bestScore = -1e9;
    for (let span = 6; !best && span < 60; span += 6)
      for (let r = Math.max(6, rr - span); r <= Math.min(ROWS - 2, rr + span); r++)
        for (let c = 1; c < COLS - 1; c++) {
          if (!open(c, r) || open(c, r + 1)) continue;
          const sc = Math.abs(c - 20) * -0.2 + rand(s) * 4 - Math.abs(r - rr);
          if (sc > bestScore) {
            bestScore = sc;
            best = [c, r];
          }
        }
    if (best)
      w.items.push({
        x: best[0] * CELL + CELL / 2,
        y: best[1] * CELL + CELL / 2 + 2,
        k: 'relic',
        got: false,
        id: id++,
      });
  }
  // Critters in open water, more and faster deeper down.
  const n = Math.round(46 * DIFF[diff].critters);
  for (let k = 0; k < n; k++) {
    for (let tries = 0; tries < 30; tries++) {
      const r = 14 + Math.floor(rand(s) * (ROWS - 18));
      const c = 1 + Math.floor(rand(s) * (COLS - 2));
      if (!open(c, r)) continue;
      const eel = r > 80 && rand(s) < 0.35 + r / ROWS / 3;
      w.critters.push({
        k: eel ? 'eel' : 'jelly',
        x: c * CELL + CELL / 2,
        y: r * CELL + CELL / 2,
        vx: eel ? 60 + r * 0.25 : 0,
        vy: 0,
        home: r * CELL,
        t: rand(s) * 6,
      });
      break;
    }
  }
  return w;
}

export const maxAir = (s: Sub) => Math.round((70 + s.ups.tank * 35) * DIFF[s.diff].air);
export const maxHull = () => 100;
export const safeDepth = (s: Sub) => [60, 115, 175, 230, 999][s.ups.hull]! * CELL;
export const lampR = (s: Sub) => 70 + s.ups.lamp * 28;
export const thrust = (s: Sub) => 260 + s.ups.engine * 70;
export const capacity = (s: Sub) => 6 + s.ups.cargo * 4;
export const upCost = (s: Sub, u: Up) => UP_COST[Math.min(MAX_UP, s.ups[u] + 1)]!;

export function createSub(seed: number, diff: Difficulty): Sub {
  const s: Sub = {
    diff,
    seed,
    world: { cells: [], items: [], critters: [] },
    x: DOCK.x + 30,
    y: DOCK.y,
    vx: 0,
    vy: 0,
    air: 0,
    hull: 100,
    cargo: [],
    money: 0,
    earned: 0,
    relics: 0,
    ups: { tank: 0, hull: 0, lamp: 0, engine: 0, cargo: 0 },
    docked: true,
    phase: 'dock',
    dives: 0,
    hurtT: 0,
    deepest: 0,
  };
  s.world = makeWorld(s, diff);
  s.air = maxAir(s);
  return s;
}

export type Ev = {
  t: 'grab' | 'full' | 'hurt' | 'bump' | 'crush' | 'lost' | 'dock' | 'relic';
  x: number;
  y: number;
  k?: Loot;
};

function collide(s: Sub, ev: Ev[]) {
  // Push the sub out of solid cells around it.
  const c0 = Math.floor((s.x - SUB_R) / CELL);
  const c1 = Math.floor((s.x + SUB_R) / CELL);
  const r0 = Math.floor((s.y - SUB_R) / CELL);
  const r1 = Math.floor((s.y + SUB_R) / CELL);
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      if (!solidAt(s.world, c * CELL + 1, r * CELL + 1)) continue;
      const nx = Math.max(c * CELL, Math.min(s.x, c * CELL + CELL));
      const ny = Math.max(r * CELL, Math.min(s.y, r * CELL + CELL));
      const dx = s.x - nx;
      const dy = s.y - ny;
      const d = Math.hypot(dx, dy);
      if (d >= SUB_R || d === 0) continue;
      const ux = dx / d;
      const uy = dy / d;
      s.x = nx + ux * SUB_R;
      s.y = ny + uy * SUB_R;
      const vn = s.vx * ux + s.vy * uy;
      if (vn < 0) {
        s.vx -= 1.4 * vn * ux;
        s.vy -= 1.4 * vn * uy;
        if (-vn > 150) {
          s.hull = Math.max(0, s.hull - Math.round((-vn - 150) / 25));
          ev.push({ t: 'bump', x: s.x, y: s.y });
        }
      }
    }
}

/** Advance one frame. `ix, iy` is the thrust direction (-1..1). */
export function step(s: Sub, dt: number, ix: number, iy: number): Ev[] {
  const ev: Ev[] = [];
  // Critters move whether or not you are diving.
  for (const cr of s.world.critters) {
    cr.t += dt;
    if (cr.k === 'jelly') {
      cr.vy = Math.sin(cr.t * 1.3) * 18;
      cr.x += Math.sin(cr.t * 0.4) * 6 * dt;
      cr.y += cr.vy * dt;
    } else {
      const nx = cr.x + cr.vx * dt;
      if (solidAt(s.world, nx + Math.sign(cr.vx) * 10, cr.y)) cr.vx = -cr.vx;
      else cr.x = nx;
      cr.y = cr.home + CELL / 2 + Math.sin(cr.t * 3) * 4;
    }
  }
  if (s.phase !== 'dive') return ev;
  const m = Math.hypot(ix, iy);
  if (m > 1) {
    ix /= m;
    iy /= m;
  }
  const a = thrust(s);
  s.vx += ix * a * dt;
  s.vy += iy * a * dt + 12 * dt; // slight sinking
  const drag = Math.exp(-dt * 1.8);
  s.vx *= drag;
  s.vy *= drag;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.y < SURFACE) {
    s.y = SURFACE;
    s.vy = Math.max(0, s.vy);
  }
  collide(s, ev);
  s.deepest = Math.max(s.deepest, s.y);
  // Air drains below the surface and refills at it.
  if (s.y > SURFACE + 6) s.air = Math.max(0, s.air - dt);
  else s.air = Math.min(maxAir(s), s.air + dt * 25);
  // Too deep for the hull: it creaks and takes damage.
  if (s.y > safeDepth(s)) {
    s.hull = Math.max(0, s.hull - dt * 6 * DIFF[s.diff].dmg);
    if (Math.random() < dt) ev.push({ t: 'crush', x: s.x, y: s.y });
  }
  s.hurtT = Math.max(0, s.hurtT - dt);
  for (const cr of s.world.critters) {
    const r = cr.k === 'eel' ? 13 : 11;
    if (s.hurtT <= 0 && Math.hypot(cr.x - s.x, cr.y - s.y) < r + SUB_R) {
      s.hull = Math.max(0, s.hull - (cr.k === 'eel' ? 16 : 9) * DIFF[s.diff].dmg);
      s.hurtT = 1;
      const d = Math.hypot(s.x - cr.x, s.y - cr.y) || 1;
      s.vx += ((s.x - cr.x) / d) * 180;
      s.vy += ((s.y - cr.y) / d) * 180;
      ev.push({ t: 'hurt', x: s.x, y: s.y });
    }
  }
  for (const it of s.world.items) {
    if (it.got || Math.hypot(it.x - s.x, it.y - s.y) > SUB_R + 10) continue;
    if (it.k !== 'relic' && s.cargo.length >= capacity(s)) {
      if (Math.random() < dt * 4) ev.push({ t: 'full', x: it.x, y: it.y });
      continue;
    }
    it.got = true;
    if (it.k === 'relic') it.held = true;
    s.cargo.push(it.k);
    ev.push({
      t: it.k === 'relic' ? 'relic' : 'grab',
      x: it.x,
      y: it.y,
      k: it.k,
    });
  }
  if (s.air <= 0 || s.hull <= 0) {
    s.phase = 'lost';
    ev.push({ t: 'lost', x: s.x, y: s.y });
    return ev;
  }
  if (Math.hypot(s.x - DOCK.x, s.y - DOCK.y) < 22 && Math.hypot(s.vx, s.vy) < 90) {
    dock(s);
    ev.push({ t: 'dock', x: s.x, y: s.y });
  }
  return ev;
}

/** Tie up at the dock: sell the haul, bank relics, refill and repair. */
export function dock(s: Sub) {
  let gold = 0;
  for (const k of s.cargo) {
    if (k === 'relic') s.relics++;
    gold += VALUE[k];
  }
  s.money += gold;
  s.earned += gold;
  for (const it of s.world.items) it.held = false;
  s.cargo = [];
  s.air = maxAir(s);
  s.hull = maxHull();
  s.vx = s.vy = 0;
  s.phase = s.relics >= RELIC_ROWS.length ? 'won' : 'dock';
  return gold;
}

/** After losing the sub: the haul is lost (relics too, back where they were found), towed home. */
export function rescue(s: Sub) {
  if (s.phase !== 'lost') return;
  for (const it of s.world.items)
    if (it.held) {
      it.held = false;
      it.got = false;
    }
  s.cargo = [];
  const fee = Math.min(s.money, 50 + s.dives * 10);
  s.money -= fee;
  s.x = DOCK.x + 30;
  s.y = DOCK.y;
  s.vx = s.vy = 0;
  s.air = maxAir(s);
  s.hull = maxHull();
  s.phase = 'dock';
  return fee;
}


export function dive(s: Sub) {
  if (s.phase !== 'dock') return;
  s.phase = 'dive';
  s.dives++;
  s.x = DOCK.x + 34;
  s.y = DOCK.y + 4;
  s.vx = 40;
  s.vy = 30;
}

export function upgrade(s: Sub, u: Up): boolean {
  if (s.phase !== 'dock' || s.ups[u] >= MAX_UP) return false;
  const cost = upCost(s, u);
  if (s.money < cost) return false;
  s.money -= cost;
  s.ups[u]++;
  s.air = maxAir(s);
  return true;
}

export const score = (s: Sub) => s.earned + s.relics * 5000 + Math.round(s.deepest / CELL) * 10;
