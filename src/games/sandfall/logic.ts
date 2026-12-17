import { createRng } from '../shared/math';
import { SPECS } from './levels';

/**
 * Sandfall: a falling-sand world of small cells. The player only digs dirt
 * and draws planks; sand, water, lava, fire and plants do the rest by simple
 * rules, so the same strokes always give the same result (seeded randomness).
 */
export const GW = 90;
export const GH = 120;
export const EMPTY = 0;
export const ROCK = 1;
export const DIRT = 2;
export const SAND = 3;
export const WATER = 4;
export const LAVA = 5;
export const WOOD = 6;
export const FIRE = 7;
export const PLANT = 8;
export const STEAM = 9;
export const PLANK = 10;
export const GLASS = 11;

export const JAR = 12;
export interface Jar {
  x: number;
  y: number;
  mat: number;
  need: number;
  got: number;
}
export interface Plant {
  x: number;
  y: number;
  h: number;
  need: number;
  drunk: number;
  dead: boolean;
}
export interface World {
  cells: Uint8Array;
  /** Fire and steam burn down; other cells don't use it. */
  life: Uint8Array;
  /** Tick a cell last moved on, so nothing moves twice. */
  moved: Uint32Array;
  tick: number;
  rng: () => number;
  jars: Jar[];
  plants: Plant[];
  /** Dirt dug and plank drawn, in cells. */
  dug: number;
  ink: number;
  /** Everything dug or drawn so far, even if taken back: fewer is better. */
  spent: number;
}
export const at = (x: number, y: number) => y * GW + x;
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < GW && y < GH;

export function emptyWorld(seed = 1): World {
  const n = GW * GH;
  return { cells: new Uint8Array(n), life: new Uint8Array(n), moved: new Uint32Array(n), tick: 0, rng: createRng(seed), jars: [], plants: [], dug: 0, ink: 0, spent: 0 };
}

export function put(w: World, i: number, mat: number): void {
  w.cells[i] = mat;
  w.life[i] = mat === FIRE ? 40 + Math.floor(w.rng() * 30) : mat === STEAM ? 60 + Math.floor(w.rng() * 60) : 0;
}

/** Everything within `r` cells of the line, once each. */
export function brush(x0: number, y0: number, x1: number, y1: number, r: number, f: (i: number) => void): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = dx * dx + dy * dy;
  for (let y = Math.floor(Math.min(y0, y1) - r); y <= Math.max(y0, y1) + r; y++)
    for (let x = Math.floor(Math.min(x0, x1) - r); x <= Math.max(x0, x1) + r; x++) {
      if (!inside(x, y)) continue;
      const t = len ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len)) : 0;
      if (Math.hypot(x - x0 - t * dx, y - y0 - t * dy) <= r + 0.3) f(at(x, y));
    }
}
export const DIG_R = 2.5;
export function dig(w: World, x0: number, y0: number, x1: number, y1: number): number {
  let n = 0;
  brush(x0, y0, x1, y1, DIG_R, (i) => {
    const m = w.cells[i];
    if (m !== DIRT && m !== PLANK) return;
    if (m === DIRT) n++;
    else w.ink--;
    put(w, i, EMPTY);
  });
  w.dug += n;
  w.spent += n;
  return n;
}
/** Draw a plank through open space, up to the ink allowed. */
export function draw(w: World, x0: number, y0: number, x1: number, y1: number, max: number): number {
  let n = 0;
  brush(x0, y0, x1, y1, 0.9, (i) => {
    const m = w.cells[i];
    if ((m !== EMPTY && m !== STEAM) || w.ink >= max) return;
    put(w, i, PLANK);
    w.ink++;
    n++;
  });
  w.spent += n;
  return n;
}

const SIDES = [1, -1, GW, -GW];
/** Cells touching `i` (left, right, below, above), staying on the board. */
function around(i: number, f: (j: number) => void): void {
  const x = i % GW;
  for (const s of SIDES) {
    const j = i + s;
    if (j < 0 || j >= GW * GH || (s === 1 && x === GW - 1) || (s === -1 && x === 0)) continue;
    f(j);
  }
}

export function step(w: World): void {
  const { cells, life, moved } = w;
  const tick = ++w.tick;
  const leftFirst = tick % 2 === 0;
  const move = (i: number, j: number) => {
    const m = cells[i]!;
    const l = life[i]!;
    cells[i] = cells[j]!;
    life[i] = life[j]!;
    cells[j] = m;
    life[j] = l;
    moved[j] = tick;
    moved[i] = tick;
  };
  const free = (x: number, y: number) => inside(x, y) && (cells[at(x, y)] === EMPTY || cells[at(x, y)] === STEAM);
  for (let y = GH - 1; y >= 0; y--)
    for (let k = 0; k < GW; k++) {
      const x = leftFirst ? k : GW - 1 - k;
      const i = at(x, y);
      const m = cells[i]!;
      if (m < SAND || m === WOOD || m >= PLANK || m === PLANT || moved[i] === tick) continue;
      if (m === SAND) {
        const sink = (xx: number) => inside(xx, y + 1) && (free(xx, y + 1) || cells[at(xx, y + 1)] === WATER);
        if (sink(x)) move(i, i + GW);
        else {
          const d = w.rng() < 0.5 ? 1 : -1;
          if (sink(x + d) && free(x + d, y)) move(i, i + GW + d);
          else if (sink(x - d) && free(x - d, y)) move(i, i + GW - d);
        }
      } else if (m === WATER || m === LAVA) {
        if (m === LAVA) {
          let cooled = false;
          around(i, (j) => {
            const o = cells[j];
            if (o === WATER && !cooled) {
              put(w, j, STEAM);
              cooled = true;
            } else if ((o === WOOD || o === PLANT) && w.rng() < 0.05) put(w, j, FIRE);
          });
          if (cooled) {
            put(w, i, ROCK);
            continue;
          }
          if (tick % 3) continue; // thick and slow
        }
        if (free(x, y + 1)) {
          move(i, i + GW);
          continue;
        }
        const d = w.rng() < 0.5 ? 1 : -1;
        if (free(x + d, y + 1) && free(x + d, y)) move(i, i + GW + d);
        else if (free(x - d, y + 1) && free(x - d, y)) move(i, i + GW - d);
        else {
          const reach = m === WATER ? 5 : 1;
          for (const s of [d, -d]) {
            let to = 0;
            for (let n = 1; n <= reach && free(x + s * n, y); n++) {
              to = n;
              if (free(x + s * n, y + 1)) break;
            }
            if (to) {
              move(i, i + s * to);
              break;
            }
          }
        }
      } else if (m === FIRE) {
        let wet = false;
        around(i, (j) => {
          const o = cells[j];
          if (o === WATER) {
            wet = true;
            put(w, j, STEAM);
          } else if ((o === WOOD || o === PLANT) && w.rng() < 0.04) put(w, j, FIRE);
        });
        if (wet || life[i]! <= 1) put(w, i, EMPTY);
        else life[i]!--;
      } else if (m === STEAM) {
        if (life[i]! <= 1) put(w, i, EMPTY);
        else {
          life[i]!--;
          const d = Math.floor(w.rng() * 3) - 1;
          if (inside(x + d, y - 1) && cells[at(x + d, y - 1)] === EMPTY) move(i, i - GW + d);
        }
      }
    }
  for (const j of w.jars)
    for (let y = j.y + JAR - 3; y < j.y + JAR - 1; y++)
      for (let x = j.x + 1; x < j.x + JAR - 1; x++) {
        const i = at(x, y);
        const m = cells[i]!;
        if (m !== SAND && m !== WATER && m !== LAVA) continue;
        j.got = m === j.mat ? Math.min(j.need, j.got + 1) : Math.max(0, j.got - 1);
        put(w, i, EMPTY);
      }
  for (const p of w.plants) grow(w, p);
}

export const bloomed = (p: Plant) => p.h >= p.need;
function grow(w: World, p: Plant): void {
  if (p.dead || bloomed(p)) return;
  for (let k = 0; k <= p.h; k++) {
    const i = at(p.x, p.y - k);
    if (w.cells[i] !== PLANT) {
      p.dead = true;
      return;
    }
    around(i, (j) => {
      if (w.cells[j] !== WATER || p.drunk >= 2) return;
      put(w, j, EMPTY);
      p.drunk++;
    });
  }
  const top = p.y - p.h - 1;
  if (p.drunk < 2 || top < 0) return;
  const c = w.cells[at(p.x, top)]!;
  if (c !== EMPTY && c !== STEAM && c !== WATER) return;
  put(w, at(p.x, top), PLANT);
  p.h++;
  p.drunk = 0;
  // In flower it is safe from fire.
}
export const won = (w: World) => w.jars.length + w.plants.length > 0 && w.jars.every((j) => j.got >= j.need) && w.plants.every(bloomed);
export const lost = (w: World) => w.plants.some((p) => p.dead && !bloomed(p));

// ---- levels ---------------------------------------------------------------
const MATS: Record<string, number> = { e: EMPTY, r: ROCK, d: DIRT, s: SAND, w: WATER, l: LAVA, o: WOOD };
export interface Stroke {
  tool: 'dig' | 'draw';
  /** Seconds after the previous stroke. */
  wait: number;
  points: [number, number][];
}
export const WORLDS = 5;
export const PER_WORLD = 8;
export const LEVELS = SPECS.length;
export const inkOf = (lv: number) => SPECS[lv]!.ink ?? 0;

export function makeWorld(lv: number): World {
  const w = emptyWorld(lv + 1);
  w.cells.fill(DIRT);
  for (const item of SPECS[lv]!.map.split(';')) {
    const [op = '', ...rest] = item.trim().split(/\s+/);
    const [x = 0, y = 0, a = 0, b = 0] = rest.map(Number);
    if (op[0] === 'J') {
      for (let dy = 0; dy < JAR; dy++)
        for (let dx = 0; dx < JAR; dx++) w.cells[at(x + dx, y + dy)] = dx === 0 || dx === JAR - 1 || dy === JAR - 1 ? GLASS : EMPTY;
      w.jars.push({ x, y, mat: MATS[op[1]!]!, need: a, got: 0 });
    } else if (op === 'P') {
      w.cells[at(x, y)] = PLANT;
      w.plants.push({ x, y, h: 0, need: a, drunk: 0, dead: false });
    } else for (let dy = 0; dy < b; dy++) for (let dx = 0; dx < a; dx++) if (inside(x + dx, y + dy)) w.cells[at(x + dx, y + dy)] = MATS[op]!;
  }
  return w;
}
export function solution(lv: number): Stroke[] {
  return SPECS[lv]!.sol.split(';').map((s) => {
    const m = /^\s*(\d+)?\s*([DK])\s+(.+)$/.exec(s)!;
    return {
      tool: m[2] === 'D' ? 'dig' : 'draw',
      wait: Number(m[1] ?? 0),
      points: m[3]!.trim().split(/\s+/).map((p) => p.split(',').map(Number) as [number, number]),
    };
  });
}
export function apply(w: World, s: Stroke, ink: number): void {
  for (let k = 1; k < s.points.length; k++) {
    const [x0, y0] = s.points[k - 1]!;
    const [x1, y1] = s.points[k]!;
    if (s.tool === 'dig') dig(w, x0, y0, x1, y1);
    else draw(w, x0, y0, x1, y1, ink);
  }
}
/** Play the recorded solution; returns the seconds it took, or -1. */
export function replay(lv: number, limit = 60): { secs: number; world: World } {
  const w = makeWorld(lv);
  const todo = solution(lv);
  let wait = todo[0]!.wait * 60;
  for (let t = 0; t < limit * 60; t++) {
    while (todo.length && wait <= 0) {
      apply(w, todo.shift()!, inkOf(lv));
      wait = (todo[0]?.wait ?? 0) * 60;
    }
    wait--;
    step(w);
    if (won(w)) return { secs: t / 60, world: w };
  }
  return { secs: -1, world: w };
}
/** Effort for three stars: a little more than the recorded solution needs. */
export function parFor(lv: number): number {
  const w = makeWorld(lv);
  for (const s of solution(lv)) apply(w, s, inkOf(lv));
  return Math.ceil(w.spent * 1.15);
}
export const starsFor = (spent: number, par: number) => (spent <= par ? 3 : spent <= par * 1.5 ? 2 : 1);

export interface Progress {
  stars: number[];
  current: number;
}
export const newProgress = (): Progress => ({ stars: Array.from({ length: LEVELS }, () => 0), current: 0 });
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const unlocked = (p: Progress, lv: number) => lv % PER_WORLD === 0 || p.stars[lv]! > 0 || p.stars[lv - 1]! > 0;

// ---- the sandbox, kept as a string of cells plus its plants
export function pack(w: World): { cells: string; plants: Plant[] } {
  return { cells: Array.from(w.cells, (c) => c.toString(36)).join(''), plants: w.plants };
}
export function unpack(data: unknown): World | null {
  const d = data as { cells?: unknown; plants?: unknown } | null;
  if (!d || typeof d.cells !== 'string' || d.cells.length !== GW * GH || !/^[0-9a]+$/.test(d.cells) || !Array.isArray(d.plants)) return null;
  const w = emptyWorld(7);
  for (let i = 0; i < w.cells.length; i++) put(w, i, parseInt(d.cells[i]!, 36));
  w.plants = (d.plants as Plant[]).filter((p) => p && inside(p.x, p.y) && p.h >= 0 && p.y - p.h >= 0 && p.need > 0).slice(0, MAX_PLANTS);
  return w;
}
export const MAX_PLANTS = 24;
/** Sow a seed in the sandbox, unless it would crowd another. */
export function sow(w: World, x: number, y: number): boolean {
  w.plants = w.plants.filter((p) => !p.dead);
  if (!inside(x, y) || w.cells[at(x, y)] !== EMPTY || w.plants.length >= MAX_PLANTS || w.plants.some((p) => Math.abs(p.x - x) < 5 && Math.abs(p.y - y) < 30)) return false;
  while (inside(x, y + 1) && w.cells[at(x, y + 1)] === EMPTY) y++;
  put(w, at(x, y), PLANT);
  w.plants.push({ x, y, h: 0, need: 14 + Math.floor(w.rng() * 14), drunk: 0, dead: false });
  return true;
}
