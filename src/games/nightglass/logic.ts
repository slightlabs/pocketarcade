/**
 * Nightglass: a turn-based stealth heist. Each turn you move one tile (or wait); guards walk fixed patrols and
 * cameras sweep. Take every gem and reach the exit unseen. Levels are generated from a seed and proven solvable
 * with a breadth-first search, which also gives the par turn count.
 */
import type { Difficulty } from '../shared/difficulty';

export const GW = 11;
export const GH = 15;
export const LEVELS = 24;
export const SITES = [0, 8, 16];

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export interface Guard {
  path: number[]; // tiles of one full cycle (ping-pong unrolled)
  dirs: Dir[]; // facing at each step of the cycle
  range: number;
  camera: boolean;
}
export interface Level {
  walls: boolean[];
  start: number;
  exit: number;
  gems: number[];
  guards: Guard[];
  period: number;
  par: number;
  solution: number[]; // moves (0..3 dirs, 4 = wait) of one shortest plan
}
export interface Run {
  level: Level;
  index: number;
  pos: number;
  t: number;
  got: boolean[];
  turns: number;
  history: { pos: number; t: number; got: boolean[] }[];
  phase: 'play' | 'caught' | 'escaped';
  caughtBy: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const idx = (x: number, y: number) => y * GW + x;
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < GW && y < GH;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Line of sight between two tiles (no wall strictly between, Bresenham). */
export function sight(walls: boolean[], a: number, b: number): boolean {
  let x0 = a % GW;
  let y0 = Math.floor(a / GW);
  const x1 = b % GW;
  const y1 = Math.floor(b / GW);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    if (x0 === x1 && y0 === y1) return true;
    if (walls[idx(x0, y0)] && idx(x0, y0) !== a) return false;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** Tiles a guard at `at` facing `d` can see: a cone widening by one each two tiles. */
export function cone(walls: boolean[], at: number, d: Dir, range: number): number[] {
  const out: number[] = [];
  const gx = at % GW;
  const gy = Math.floor(at / GW);
  for (let k = 1; k <= range; k++) {
    const spread = Math.floor((k - 1) / 2);
    for (let s = -spread; s <= spread; s++) {
      const x = gx + DX[d]! * k + (d % 2 === 0 ? s : 0);
      const y = gy + DY[d]! * k + (d % 2 === 1 ? s : 0);
      if (!inside(x, y)) continue;
      const t = idx(x, y);
      if (walls[t]) continue;
      if (sight(walls, at, t)) out.push(t);
    }
  }
  return out;
}

export const guardAt = (g: Guard, t: number) => g.path[t % g.path.length]!;
export const guardDir = (g: Guard, t: number) => g.dirs[t % g.dirs.length]!;

/** Is the tile watched at time t? (Guards' own tiles count.) */
export function watched(lv: Level, tile: number, t: number): number {
  for (let i = 0; i < lv.guards.length; i++) {
    const g = lv.guards[i]!;
    const at = guardAt(g, t);
    if (at === tile) return i;
    if (cone(lv.walls, at, guardDir(g, t), g.range).includes(tile)) return i;
  }
  return -1;
}

/** For each time step of the cycle, which tiles are watched (1) — used by the solver. */
export function watchMaps(lv: Pick<Level, 'walls' | 'guards' | 'period'>): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let t = 0; t < lv.period; t++) {
    const m = new Uint8Array(GW * GH);
    for (const g of lv.guards) {
      const at = guardAt(g, t);
      m[at] = 1;
      for (const c of cone(lv.walls, at, guardDir(g, t), g.range)) m[c] = 1;
    }
    out.push(m);
  }
  return out;
}

/** Would moving from `from` to `to` between t and t+1 swap places with a guard? */
function swapped(lv: Level, from: number, to: number, t: number) {
  return lv.guards.some((g) => guardAt(g, t) === to && guardAt(g, t + 1) === from);
}

// ---- generation ---------------------------------------------------------

interface GenParams {
  guards: number;
  cameras: number;
  gems: number;
  range: number;
  loops: number;
}
export function params(index: number, diff: Difficulty): GenParams {
  const site = index >= SITES[2]! ? 2 : index >= SITES[1]! ? 1 : 0;
  const k = index - SITES[site]!;
  const extra = diff === 'easy' ? -1 : diff === 'hard' ? 1 : 0;
  return {
    guards: Math.max(1, 1 + Math.floor((index + 1) / 5) + extra),
    cameras: site === 0 ? 0 : site === 1 ? (k >= 3 ? 1 : 0) : 1 + (k >= 4 ? 1 : 0),
    gems: index < 3 ? 1 : index < 12 ? 2 : 3,
    range: diff === 'easy' ? 3 : site === 2 || diff === 'hard' ? 4 : 3,
    loops: 0.25 + site * 0.08,
  };
}

function carve(s: { seed: number }, loops: number): boolean[] {
  const walls = Array(GW * GH).fill(true) as boolean[];
  // Maze on odd cells.
  const stack: [number, number][] = [[1, GH - 2]];
  walls[idx(1, GH - 2)] = false;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]!;
    const opts = [0, 1, 2, 3].filter((d) => inside(x + DX[d]! * 2, y + DY[d]! * 2) && x + DX[d]! * 2 > 0 && y + DY[d]! * 2 > 0 && x + DX[d]! * 2 < GW - 1 && y + DY[d]! * 2 < GH - 1 && walls[idx(x + DX[d]! * 2, y + DY[d]! * 2)]);
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const d = opts[Math.floor(rand(s) * opts.length)]!;
    walls[idx(x + DX[d]!, y + DY[d]!)] = false;
    walls[idx(x + DX[d]! * 2, y + DY[d]! * 2)] = false;
    stack.push([x + DX[d]! * 2, y + DY[d]! * 2]);
  }
  // Knock through extra walls to make loops, and open a couple of halls.
  for (let y = 1; y < GH - 1; y++)
    for (let x = 1; x < GW - 1; x++) {
      if (!walls[idx(x, y)]) continue;
      const h = !walls[idx(x - 1, y)] && !walls[idx(x + 1, y)];
      const v = !walls[idx(x, y - 1)] && !walls[idx(x, y + 1)];
      if ((h || v) && rand(s) < loops) walls[idx(x, y)] = false;
    }
  for (let k = 0; k < 2; k++) {
    const rx = 1 + Math.floor(rand(s) * (GW - 5));
    const ry = 2 + Math.floor(rand(s) * (GH - 7));
    for (let y = ry; y < ry + 3; y++) for (let x = rx; x < rx + 3; x++) walls[idx(x, y)] = false;
  }
  return walls;
}

function bfsDist(walls: boolean[], from: number): Int16Array {
  const d = new Int16Array(GW * GH).fill(-1);
  d[from] = 0;
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    for (let k = 0; k < 4; k++) {
      const x = (i % GW) + DX[k]!;
      const y = Math.floor(i / GW) + DY[k]!;
      if (!inside(x, y) || walls[idx(x, y)]) continue;
      const j = idx(x, y);
      if (d[j]! >= 0) continue;
      d[j] = d[i]! + 1;
      q.push(j);
    }
  }
  return d;
}

/** A patrol: walk a straight corridor (or an L) back and forth, facing the way it walks. */
function makePatrol(s: { seed: number }, walls: boolean[], avoid: Set<number>, range: number): Guard | null {
  const open = walls.map((w, i) => (!w && !avoid.has(i) ? i : -1)).filter((i) => i >= 0);
  for (let tries = 0; tries < 40; tries++) {
    const a = open[Math.floor(rand(s) * open.length)]!;
    const d = Math.floor(rand(s) * 4) as Dir;
    const line = [a];
    let x = a % GW;
    let y = Math.floor(a / GW);
    const len = 3 + Math.floor(rand(s) * 4);
    for (let k = 0; k < len; k++) {
      x += DX[d]!;
      y += DY[d]!;
      if (!inside(x, y) || walls[idx(x, y)] || avoid.has(idx(x, y))) break;
      line.push(idx(x, y));
    }
    if (line.length < 3) continue;
    const path = [...line, ...line.slice(1, -1).reverse()];
    const dirs: Dir[] = path.map((p, i) => {
      const next = path[(i + 1) % path.length]!;
      const ddx = (next % GW) - (p % GW);
      const ddy = Math.floor(next / GW) - Math.floor(p / GW);
      return (ddy < 0 ? 0 : ddx > 0 ? 1 : ddy > 0 ? 2 : 3) as Dir;
    });
    return { path, dirs, range, camera: false };
  }
  return null;
}

function makeCamera(s: { seed: number }, walls: boolean[], avoid: Set<number>, range: number): Guard | null {
  for (let tries = 0; tries < 60; tries++) {
    const a = Math.floor(rand(s) * walls.length);
    if (walls[a] || avoid.has(a)) continue;
    // Sweep between two or four directions, holding each for two turns.
    const all = [0, 1, 2, 3].filter((d) => {
      const x = (a % GW) + DX[d]!;
      const y = Math.floor(a / GW) + DY[d]!;
      return inside(x, y) && !walls[idx(x, y)];
    }) as Dir[];
    if (all.length < 2) continue;
    const dirs: Dir[] = [];
    for (const d of all) dirs.push(d, d);
    return { path: [a], dirs, range: range + 1, camera: true };
  }
  return null;
}

/** Shortest plan: BFS over (tile, time mod period, gems taken). Returns moves or null. */
export function solve(lv: Omit<Level, 'par' | 'solution'>): number[] | null {
  const P = lv.period;
  const G = lv.gems.length;
  const states = GW * GH * P * (1 << G);
  const prev = new Int32Array(states).fill(-1);
  const how = new Int8Array(states);
  const key = (pos: number, t: number, m: number) => (m * P + t) * GW * GH + pos;
  const startMask = 0;
  const wm = watchMaps(lv);
  if (wm[0]![lv.start]) return null;
  const s0 = key(lv.start, 0, startMask);
  prev[s0] = s0;
  const q = [s0];
  const full = (1 << G) - 1;
  for (let h = 0; h < q.length; h++) {
    const st = q[h]!;
    const pos = st % (GW * GH);
    const rest = Math.floor(st / (GW * GH));
    const t = rest % P;
    const m = Math.floor(rest / P);
    if (pos === lv.exit && m === full) {
      const moves: number[] = [];
      for (let c = st; c !== s0; c = prev[c]!) moves.push(how[c]!);
      return moves.reverse();
    }
    for (let mv = 0; mv < 5; mv++) {
      let np = pos;
      if (mv < 4) {
        const x = (pos % GW) + DX[mv]!;
        const y = Math.floor(pos / GW) + DY[mv]!;
        if (!inside(x, y) || lv.walls[idx(x, y)]) continue;
        np = idx(x, y);
      }
      const nt = (t + 1) % P;
      if (wm[nt]![np] || swapped(lv as Level, pos, np, t)) continue;
      let nm = m;
      const gi = lv.gems.indexOf(np);
      if (gi >= 0) nm |= 1 << gi;
      const ns = key(np, nt, nm);
      if (prev[ns]! >= 0) continue;
      prev[ns] = st;
      how[ns] = mv;
      q.push(ns);
    }
  }
  return null;
}

export function generate(index: number, diff: Difficulty, seed = 9001): Level {
  const p = params(index, diff);
  for (let attempt = 0; attempt < 400; attempt++) {
    const s = { seed: (seed ^ Math.imul(index + 1, 2654435761) ^ Math.imul(attempt + 1, 40503)) | 0 };
    const walls = carve(s, p.loops);
    // Start bottom-left area, exit at the far top.
    const start = idx(1, GH - 2);
    const dist = bfsDist(walls, start);
    let exit = -1;
    for (let x = GW - 2; x >= 1 && exit < 0; x--) if (!walls[idx(x, 1)] && dist[idx(x, 1)]! > 0) exit = idx(x, 1);
    if (exit < 0) continue;
    // Gems: far-ish tiles off the main route.
    const cand = walls.map((w, i) => (!w && dist[i]! >= 6 && i !== exit ? i : -1)).filter((i) => i >= 0);
    const gems: number[] = [];
    for (let k = 0; k < p.gems && cand.length; k++) {
      const pick = cand.splice(Math.floor(rand(s) * cand.length), 1)[0]!;
      if (gems.every((g) => Math.abs((g % GW) - (pick % GW)) + Math.abs(Math.floor(g / GW) - Math.floor(pick / GW)) > 4)) gems.push(pick);
      else k--;
      if (cand.length < 3) break;
    }
    if (gems.length < p.gems) continue;
    // Guards stay away from the start.
    const avoid = new Set<number>([start, exit, ...gems]);
    for (let i = 0; i < walls.length; i++) if (dist[i]! >= 0 && dist[i]! <= 4) avoid.add(i);
    const guards: Guard[] = [];
    for (let k = 0; k < p.guards; k++) {
      const g = makePatrol(s, walls, avoid, p.range);
      if (g) {
        guards.push(g);
        for (const t of g.path) avoid.add(t);
      }
    }
    for (let k = 0; k < p.cameras; k++) {
      const g = makeCamera(s, walls, avoid, p.range);
      if (g) {
        guards.push(g);
        avoid.add(g.path[0]!);
      }
    }
    if (guards.length < p.guards) continue;
    let period = 1;
    for (const g of guards) period = (period * g.path.length) / gcd(period, g.path.length);
    let pd = period;
    for (const g of guards) pd = (pd * g.dirs.length) / gcd(pd, g.dirs.length);
    period = pd;
    if (period > 60) continue;
    const base = { walls, start, exit, gems, guards, period };
    const sol = solve(base);
    if (!sol) continue;
    // Too easy: a plan that never needed to wait or detour much is fine early but not later.
    const straight = dist[exit]!;
    if (index >= 4 && sol.length < straight + 4) continue;
    return { ...base, par: sol.length, solution: sol };
  }
  // Fallback: no guards at all (never expected in practice).
  const s = { seed: seed ^ index };
  const walls = carve(s, 0.3);
  const start = idx(1, GH - 2);
  const exit = idx(GW - 2, 1);
  walls[exit] = false;
  const base = { walls, start, exit, gems: [] as number[], guards: [] as Guard[], period: 1 };
  const sol = solve(base) ?? [];
  return { ...base, par: sol.length, solution: sol };
}

// ---- play ---------------------------------------------------------------

export function createRun(level: Level, index: number): Run {
  return { level, index, pos: level.start, t: 0, got: level.gems.map(() => false), turns: 0, history: [], phase: 'play', caughtBy: -1 };
}

export type MoveResult = 'ok' | 'wall' | 'caught' | 'escaped' | 'done';

/** Move (0..3) or wait (4). */
export function move(r: Run, mv: number): MoveResult {
  if (r.phase !== 'play') return 'done';
  const lv = r.level;
  let np = r.pos;
  if (mv < 4) {
    const x = (r.pos % GW) + DX[mv]!;
    const y = Math.floor(r.pos / GW) + DY[mv]!;
    if (!inside(x, y) || lv.walls[idx(x, y)]) return 'wall';
    np = idx(x, y);
  }
  r.history.push({ pos: r.pos, t: r.t, got: [...r.got] });
  const from = r.pos;
  r.pos = np;
  r.t++;
  r.turns++;
  const gi = lv.gems.indexOf(np);
  if (gi >= 0) r.got[gi] = true;
  const by = watched(lv, np, r.t);
  const sw = lv.guards.findIndex((g) => guardAt(g, r.t - 1) === np && guardAt(g, r.t) === from);
  if (by >= 0 || sw >= 0) {
    r.phase = 'caught';
    r.caughtBy = by >= 0 ? by : sw;
    return 'caught';
  }
  if (np === lv.exit && r.got.every(Boolean)) {
    r.phase = 'escaped';
    return 'escaped';
  }
  return 'ok';
}

export function undo(r: Run): boolean {
  const h = r.history.pop();
  if (!h) return false;
  r.pos = h.pos;
  r.t = h.t;
  r.got = h.got;
  r.turns--;
  r.phase = 'play';
  r.caughtBy = -1;
  return true;
}

export function restart(r: Run) {
  r.pos = r.level.start;
  r.t = 0;
  r.got = r.level.gems.map(() => false);
  r.turns = 0;
  r.history = [];
  r.phase = 'play';
  r.caughtBy = -1;
}

export const starsFor = (par: number, turns: number) => (turns <= par + 2 ? 3 : turns <= par + 10 ? 2 : 1);

export interface Progress {
  stars: number[];
  best: number[];
}
export const newProgress = (): Progress => ({ stars: Array(LEVELS).fill(0), best: Array(LEVELS).fill(0) });
export const unlocked = (p: Progress, i: number) => i === 0 || p.stars[i - 1]! > 0;
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const score = (p: Progress) => totalStars(p) * 100 + p.stars.filter((x) => x > 0).length * 50;
