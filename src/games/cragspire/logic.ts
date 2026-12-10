/**
 * Cragspire: climb an 800-metre spire, one ledge at a time. The tower is generated so every ledge can be reached
 * with the basic jump; gems buy double jump, dash, glide and extra hearts at the campfires that mark each 50 m.
 * World coordinates: x right, y UP from the ground; one row is one metre.
 */
import type { Difficulty } from '../shared/difficulty';

export const TS = 30;
export const COLS = 12;
export const ROWS = 800;
export const CAMP_EVERY = 50;
export const BIOME_ROWS = 200;
export const GRAV = 1500;
export const JUMP_V = 640; // ≈ 4.5 tiles high
export const RUN = 150;
export const PW = 16; // player box
export const PH = 24;

export const enum T {
  Empty = 0,
  Rock = 1,
  Spike = 2,
  Crumble = 3,
  Ledge = 4, // one-way, stand on top
  Spring = 5,
  Ice = 6,
  Vent = 7, // fire vent: hurts while erupting
}

export interface Bat {
  row: number;
  x: number;
  span: number;
  speed: number;
  phase: number;
}
export interface World {
  tiles: Uint8Array; // ROWS * COLS
  gems: Set<number>; // key = row * COLS + col
  camps: number[]; // rows standing on (the platform's row + 1)
  bats: Bat[];
  path: [number, number, number][]; // main route: [row, first col, last col]
}

export interface Skills {
  double: boolean;
  dash: boolean;
  glide: boolean;
  hearts: number; // max hearts
}
export const SHOP: { id: 'double' | 'dash' | 'glide' | 'heart'; cost: number }[] = [
  { id: 'double', cost: 40 },
  { id: 'dash', cost: 70 },
  { id: 'glide', cost: 100 },
  { id: 'heart', cost: 50 },
];
export const MAX_HEARTS = 6;

export interface Player {
  x: number; // centre
  y: number; // feet
  vx: number;
  vy: number;
  ground: boolean;
  facing: 1 | -1;
  jumps: number; // air jumps left
  dashT: number;
  dashCd: number;
  hurtT: number;
  coyote: number;
  buffer: number;
}
export interface Run {
  seed: number;
  diff: Difficulty;
  world: World;
  p: Player;
  hearts: number;
  skills: Skills;
  gems: number;
  camp: number; // row of the current checkpoint
  best: number; // best height in rows
  crumble: Map<number, number>; // tile key -> seconds until it falls (negative = respawn timer)
  t: number;
  deaths: number;
  falls: number;
  won: boolean;
  time: number; // seconds climbed
}
export interface Input {
  dir: number; // -1..1
  jump: boolean; // pressed this frame
  jumpHeld: boolean;
  dash: boolean;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const biome = (row: number) => Math.min(3, Math.floor(row / BIOME_ROWS));
export const tileAt = (w: World, c: number, r: number) => (c < 0 || c >= COLS ? T.Rock : r < 0 ? T.Rock : r >= ROWS ? T.Empty : w.tiles[r * COLS + c]!);
const set = (w: World, c: number, r: number, t: T) => {
  if (c >= 0 && c < COLS && r >= 0 && r < ROWS) w.tiles[r * COLS + c] = t;
};

/** A shelf beside the platform [a, b]: leaves two of its columns open and stays within jumping reach. */
/** A ledge hanging low over the platform two steps back would cap the jump: make it one you can jump through. */
function overhang(w: World, row: number, start: number, end: number) {
  const pp = w.path[w.path.length - 2];
  return !!pp && row - pp[0] < 6 && start <= pp[2] + 2 && end >= pp[1] - 2;
}

function beside(a: number, b: number, width: number, left: boolean): [number, number] {
  const canR = a + 3 <= COLS - 2;
  const canL = b - 3 >= 1;
  if (canL && (left || !canR)) {
    const R = b - 2;
    return [Math.max(1, R - width + 1), R];
  }
  const L = a + 2;
  return [L, Math.min(COLS - 2, L + width - 1)];
}

/** Build the spire. Platforms climb in steps of at most 3 rows up and at most 3 tiles across. */
export function generate(seed: number, diff: Difficulty): World {
  const s = { seed: seed ^ 0x51f00d };
  const w: World = { tiles: new Uint8Array(ROWS * COLS), gems: new Set(), camps: [], bats: [], path: [[0, 1, COLS - 2]] };
  for (let r = 0; r < ROWS; r++) {
    set(w, 0, r, T.Rock);
    set(w, COLS - 1, r, T.Rock);
  }
  for (let c = 0; c < COLS; c++) set(w, c, 0, T.Rock);
  const hard = diff === 'hard' ? 1 : diff === 'easy' ? -1 : 0;
  let row = 0;
  let a = 1; // previous platform span [a, b]
  let b = COLS - 2;
  let nextCamp = CAMP_EVERY;
  while (row < ROWS - 9) {
    const bi = biome(row);
    if (row + 3 >= nextCamp) {
      // Campfire shelf over half the width, on the side that leaves room to jump up past it.
      row = Math.max(row + 2, nextCamp - 1);
      const [L, R] = beside(a, b, 6, rand(s) < 0.5);
      const shelf = overhang(w, row, L, R) ? T.Ledge : T.Rock;
      for (let c = L; c <= R; c++) set(w, c, row, shelf);
      w.path.push([row, L, R]);
      w.camps.push(row + 1);
      a = L;
      b = R;
      nextCamp += CAMP_EVERY;
      continue;
    }
    const up = 2 + Math.floor(rand(s) * (bi >= 2 ? 2 : 1.6)) + (rand(s) < 0.15 * (bi + hard) ? 1 : 0);
    row += Math.min(3, up);
    const width = Math.max(2, 5 - Math.floor(bi * 0.7) - (hard > 0 ? 1 : 0) + Math.floor(rand(s) * 3) + (hard < 0 ? 1 : 0));
    // Choose a start column so the new platform is within 3 tiles of the old one.
    let lo = Math.max(1, a - 3 - width + 1);
    let hi = Math.min(COLS - 1 - width, b + 3);
    // Prefer moving sideways so the climb zig-zags.
    const side = rand(s) < 0.5;
    if (side && hi - lo > 4) lo = Math.max(lo, Math.floor((lo + hi) / 2));
    else if (hi - lo > 4) hi = Math.min(hi, Math.ceil((lo + hi) / 2));
    let start = lo + Math.floor(rand(s) * Math.max(1, hi - lo + 1));
    let end = Math.min(COLS - 2, start + width - 1);
    // Leave two open columns of the old platform at one end, so there is room to jump up past the new one.
    if (start <= a + 1 && end >= b - 1) [start, end] = beside(a, b, Math.max(2, width), rand(s) < 0.5);
    const kind0 = bi === 1 && rand(s) < 0.5 ? T.Ice : bi === 3 && rand(s) < 0.3 ? T.Crumble : bi >= 1 && rand(s) < 0.18 ? T.Ledge : bi === 0 && rand(s) < 0.08 ? T.Crumble : T.Rock;
    // Raise a ledge that would hang low over the platform two back, when the jump allows; else make it one-way.
    const prevRow = w.path[w.path.length - 1]![0];
    if (overhang(w, row, start, end) && w.path[w.path.length - 2]![0] + 6 - prevRow <= 3) row = w.path[w.path.length - 2]![0] + 6;
    const kind = overhang(w, row, start, end) ? T.Ledge : kind0;
    for (let c = start; c <= end; c++) set(w, c, row, kind);
    // Hazards on wide platforms, never at either end.
    if (end - start >= 4 && kind !== T.Crumble && rand(s) < 0.35 + bi * 0.08 + hard * 0.1) {
      const c = start + 2 + Math.floor(rand(s) * (end - start - 3));
      set(w, c, row + 1, bi === 3 && rand(s) < 0.6 ? T.Vent : T.Spike);
    }
    
    if (rand(s) < 0.55) {
      const c = start + Math.floor(rand(s) * (end - start + 1));
      if (tileAt(w, c, row + 1) === T.Empty) w.gems.add((row + 1) * COLS + c);
    }
    // Side nook with a gem cluster.
    if (rand(s) < 0.12) {
      const left = start > COLS / 2;
      const c0 = left ? 1 : COLS - 3;
      if (tileAt(w, c0, row) === T.Empty && tileAt(w, c0 + 1, row) === T.Empty && (c0 + 1 < a - 1 || c0 > b + 1)) {
        set(w, c0, row, T.Rock);
        set(w, c0 + 1, row, T.Rock);
        w.gems.add((row + 1) * COLS + c0);
        w.gems.add((row + 1) * COLS + c0 + 1);
        w.gems.add((row + 2) * COLS + c0);
      }
    }
    if (bi >= 1 && rand(s) < 0.1 + bi * 0.04 + hard * 0.04)
      w.bats.push({ row: row + 2, x: 60 + rand(s) * 240, span: 50 + rand(s) * 70, speed: 0.8 + rand(s) * 0.8, phase: rand(s) * 6 });
    w.path.push([row, start, end]);
    a = start;
    b = end;
  }
  // Summit plateau.
  const [sl, sr] = beside(a, b, 7, true);
  const top = row + 2 + (rand(s) < 0.5 ? 1 : 0);
  const summit = overhang(w, top, sl, sr) ? T.Ledge : T.Rock;
  for (let c = sl; c <= sr; c++) set(w, c, top, summit);
  w.path.push([top, sl, sr]);
  w.camps.push(top + 1);
  return w;
}

export function createRun(seed: number, diff: Difficulty): Run {
  return {
    seed,
    diff,
    world: generate(seed, diff),
    p: spawnAt(1),
    hearts: 3,
    skills: { double: false, dash: false, glide: false, hearts: 3 },
    gems: 0,
    camp: 1,
    best: 0,
    crumble: new Map(),
    t: 0,
    deaths: 0,
    falls: 0,
    won: false,
    time: 0,
  };
}

export function spawnAt(row: number): Player {
  return { x: COLS * TS * 0.5, y: row * TS, vx: 0, vy: 0, ground: true, facing: 1, jumps: 0, dashT: 0, dashCd: 0, hurtT: 0, coyote: 0, buffer: 0 };
}

/** Where to stand on a campfire shelf: the middle of the solid run nearest the centre. */
export function campSpot(w: World, row: number): number {
  let best = COLS / 2;
  let bd = 99;
  for (let c = 1; c < COLS - 1; c++)
    if (tileAt(w, c, row - 1) !== T.Empty && tileAt(w, c, row) === T.Empty && Math.abs(c + 0.5 - COLS / 2) < bd) {
      bd = Math.abs(c + 0.5 - COLS / 2);
      best = c + 0.5;
    }
  return best * TS;
}

export const solid = (t: number) => t === T.Rock || t === T.Crumble || t === T.Ice;
export const ventOn = (t: number, c: number, r: number) => (t * 0.5 + (c * 0.37 + r * 0.13)) % 3 < 0.9;
export const windAt = (row: number, t: number) => (biome(row) === 2 ? Math.sin(t * 0.5 + row * 0.02) * 70 * (Math.sin(t * 1.7) > 0.2 ? 1 : 0.3) : 0);

export type Ev = 'jump' | 'double' | 'land' | 'gem' | 'hurt' | 'die' | 'spring' | 'camp' | 'dash' | 'crumble' | 'win';

export function damage(r: Run, ev: Ev[], kx: number) {
  if (r.p.hurtT > 0) return;
  r.hearts--;
  r.p.hurtT = 1.2;
  r.p.vy = 380;
  r.p.vx = kx * 160;
  if (r.hearts <= 0) {
    r.deaths++;
    r.hearts = r.skills.hearts;
    r.p = spawnAt(r.camp);
    r.p.x = campSpot(r.world, r.camp);
    r.p.hurtT = 1;
    ev.push('die');
  } else ev.push('hurt');
}

export function step(r: Run, dt: number, inp: Input): Ev[] {
  const ev: Ev[] = [];
  const w = r.world;
  const p = r.p;
  r.t += dt;
  if (!r.won) r.time += dt;
  // Crumbling tiles fall a moment after being stood on, and come back later.
  for (const [k, v] of r.crumble) {
    const nv = v - dt;
    if (v > 0 && nv <= 0) {
      w.tiles[k] = T.Empty;
      r.crumble.set(k, -4);
    } else if (v < 0 && nv <= -8) {
      w.tiles[k] = T.Crumble;
      r.crumble.delete(k);
    } else r.crumble.set(k, nv);
  }
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  const row = Math.floor(p.y / TS);
  const surface = tileAt(w, Math.floor(p.x / TS), Math.floor((p.y - 1) / TS));
  const onIce = p.ground && surface === T.Ice;
  // Horizontal.
  if (inp.dir) p.facing = inp.dir > 0 ? 1 : -1;
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vx = p.facing * 380;
    p.vy = 0;
  } else {
    const target = inp.dir * RUN + (p.ground ? 0 : windAt(row, r.t));
    const k = onIce ? 4 : p.ground ? 22 : 12;
    p.vx += (target - p.vx) * Math.min(1, k * dt);
  }
  if (inp.dash && r.skills.dash && p.dashCd <= 0 && p.dashT <= 0) {
    p.dashT = 0.18;
    p.dashCd = 0.8;
    ev.push('dash');
  }
  // Jumping, with coyote time and a short input buffer.
  p.coyote = p.ground ? 0.1 : p.coyote - dt;
  p.buffer = inp.jump ? 0.12 : p.buffer - dt;
  if (p.buffer > 0) {
    if (p.coyote > 0) {
      p.vy = JUMP_V;
      p.coyote = 0;
      p.buffer = 0;
      p.ground = false;
      ev.push('jump');
    } else if (p.jumps > 0 && inp.jump) {
      p.vy = JUMP_V * 0.88;
      p.jumps--;
      p.buffer = 0;
      ev.push('double');
    }
  }
  if (p.dashT <= 0) {
    p.vy -= GRAV * dt * (p.vy > 0 && !inp.jumpHeld ? 2.2 : 1);
    if (r.skills.glide && inp.jumpHeld && p.vy < -70) p.vy = -70;
    p.vy = Math.max(p.vy, -900);
  }
  // Move X then Y against the tiles.
  const hw = PW / 2;
  p.x += p.vx * dt;
  const rows = [Math.floor((p.y + 1) / TS), Math.floor((p.y + PH - 1) / TS)];
  for (const rr of rows) {
    const cl = Math.floor((p.x - hw) / TS);
    const cr = Math.floor((p.x + hw) / TS);
    if (solid(tileAt(w, cl, rr))) {
      p.x = (cl + 1) * TS + hw;
      p.vx = Math.max(0, p.vx);
    }
    if (solid(tileAt(w, cr, rr))) {
      p.x = cr * TS - hw;
      p.vx = Math.min(0, p.vx);
    }
  }
  const prevY = p.y;
  p.y += p.vy * dt;
  const wasGround = p.ground;
  p.ground = false;
  const cl = Math.floor((p.x - hw + 1) / TS);
  const cr = Math.floor((p.x + hw - 1) / TS);
  if (p.vy <= 0) {
    const fr = Math.floor(p.y / TS) - (p.y % TS === 0 ? 1 : 0);
    const top = (fr + 1) * TS;
    for (let c = cl; c <= cr; c++) {
      const t = tileAt(w, c, fr);
      const stand = solid(t) || (t === T.Ledge && prevY >= top - 0.01);
      if (stand && p.y <= top) {
        p.y = top;
        p.vy = 0;
        p.ground = true;
        if (t === T.Crumble && !r.crumble.has(fr * COLS + c)) {
          r.crumble.set(fr * COLS + c, 0.6);
          ev.push('crumble');
        }
      }
    }
  } else {
    const hr = Math.floor((p.y + PH) / TS);
    for (let c = cl; c <= cr; c++)
      if (solid(tileAt(w, c, hr))) {
        p.y = hr * TS - PH;
        p.vy = 0;
      }
  }
  if (p.ground) {
    p.jumps = r.skills.double ? 1 : 0;
    if (!wasGround && prevY - p.y > 0) {
      const fell = r.p.y;
      if (fell < r.best * TS - 30 * TS) r.falls++;
      ev.push('land');
    }
  }
  // Tiles the body overlaps: gems, spikes, springs, vents.
  const br = Math.floor(p.y / TS);
  const tr = Math.floor((p.y + PH - 1) / TS);
  for (let rr = br; rr <= tr; rr++)
    for (let c = Math.floor((p.x - hw) / TS); c <= Math.floor((p.x + hw - 1) / TS); c++) {
      const k = rr * COLS + c;
      if (w.gems.has(k)) {
        w.gems.delete(k);
        r.gems++;
        ev.push('gem');
      }
      const t = tileAt(w, c, rr);
      if (t === T.Spike && p.y < rr * TS + TS * 0.55) damage(r, ev, p.x < (c + 0.5) * TS ? -1 : 1);
      else if (t === T.Vent && ventOn(r.t, c, rr)) damage(r, ev, p.x < (c + 0.5) * TS ? -1 : 1);
      else if (t === T.Spring && p.vy <= 0 && p.y < rr * TS + TS * 0.5) {
        p.vy = JUMP_V * 1.5;
        p.ground = false;
        ev.push('spring');
      }
    }
  // Bats.
  for (const b of w.bats) {
    const [bx, by] = batPos(b, r.t);
    if (Math.abs(bx - p.x) < 14 && Math.abs(by - (p.y + PH / 2)) < 16) damage(r, ev, p.x < bx ? -1 : 1);
  }
  // Checkpoints.
  for (const c of w.camps)
    if (c > r.camp && p.ground && Math.floor(p.y / TS) === c) {
      r.camp = c;
      r.hearts = r.skills.hearts;
      const last = c === w.camps[w.camps.length - 1];
      ev.push(last ? 'win' : 'camp');
      if (last) r.won = true;
    }
  r.best = Math.max(r.best, Math.floor(p.y / TS));
  return ev;
}

export const batPos = (b: Bat, t: number): [number, number] => [b.x + Math.sin(t * b.speed + b.phase) * b.span, b.row * TS + 10 + Math.sin(t * 3 + b.phase) * 8];

export function buy(r: Run, id: 'double' | 'dash' | 'glide' | 'heart'): boolean {
  const item = SHOP.find((x) => x.id === id)!;
  const cost = id === 'heart' ? item.cost + (r.skills.hearts - 3) * 30 : item.cost;
  if (r.gems < cost) return false;
  if (id === 'heart') {
    if (r.skills.hearts >= MAX_HEARTS) return false;
    r.skills.hearts++;
    r.hearts = r.skills.hearts;
  } else {
    if (r.skills[id]) return false;
    r.skills[id] = true;
  }
  r.gems -= cost;
  return true;
}
export const priceOf = (r: Run, id: 'double' | 'dash' | 'glide' | 'heart') => SHOP.find((x) => x.id === id)!.cost + (id === 'heart' ? (r.skills.hearts - 3) * 30 : 0);

export const score = (r: Run) => r.best * 10 + r.gems * 5 + (r.won ? 5000 + Math.max(0, 3600 - Math.floor(r.time)) : 0);
