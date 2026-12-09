/**
 * Spanwright: build bridges from road, wood and steel, then send a vehicle across. Beams are springs that
 * stretch and snap under load. Pure level data, building rules and the physics simulation.
 */
import type { Difficulty } from '../shared/difficulty';

export const GRID = 20;
export const WORLD_W = 360;
export const WORLD_H = 460; // world y 0..460 maps below the HUD
export const GRAV = 220;
export const SUB = 24; // physics substeps per 1/60 s

export type Mat = 'road' | 'wood' | 'steel';
export const MATS: Record<Mat, { price: number; max: number; K: number; strength: number; density: number; col: string }> = {
  road: { price: 1.2, max: 80, K: 110000, strength: 2600, density: 0.011, col: '#475569' },
  wood: { price: 0.9, max: 100, K: 90000, strength: 2600, density: 0.006, col: '#b45309' },
  steel: { price: 2.2, max: 140, K: 240000, strength: 6500, density: 0.01, col: '#94a3b8' },
};
export type Vehicle = 'car' | 'truck' | 'bus';
export const VEHICLES: Record<Vehicle, { mass: number; len: number; speed: number }> = {
  car: { mass: 6, len: 26, speed: 46 },
  truck: { mass: 11, len: 36, speed: 38 },
  bus: { mass: 15, len: 44, speed: 34 },
};

export interface Level {
  gx0: number; // left bank edge x
  gx1: number; // right bank edge x
  by0: number; // left bank top y
  by1: number;
  low: boolean; // anchors on the cliff faces below the edges
  pillars: [number, number][]; // extra anchors standing on rock pillars
  budget: number;
  vehicle: Vehicle;
  steel: boolean;
  water: number; // y of the water/ground below
}

const L = (gx0: number, gx1: number, by0: number, by1: number, budget: number, vehicle: Vehicle, o: Partial<Level> = {}): Level => ({
  gx0,
  gx1,
  by0,
  by1,
  low: true,
  pillars: [],
  budget,
  vehicle,
  steel: false,
  water: 400,
  ...o,
});

export const LEVELS: Level[] = [
  // Meadow creek: short spans, wood and road, cars.
  L(140, 220, 200, 200, 350, 'car'),
  L(120, 240, 200, 200, 450, 'car'),
  L(100, 260, 200, 200, 650, 'car'),
  L(120, 240, 200, 220, 450, 'car', { low: false }),
  L(80, 280, 200, 200, 850, 'car', { pillars: [[180, 320]] }),
  L(80, 280, 220, 180, 900, 'car'),
  L(60, 300, 200, 200, 1150, 'car'),
  // Red canyon: steel unlocks, trucks, deeper drops.
  L(100, 260, 180, 180, 650, 'truck', { steel: true, water: 440 }),
  L(80, 280, 180, 180, 1450, 'truck', { steel: true, water: 440 }),
  L(60, 300, 200, 160, 1750, 'truck', { steel: true, water: 440 }),
  L(60, 300, 180, 180, 1900, 'truck', { steel: true, low: false, pillars: [[180, 300]], water: 440 }),
  L(40, 320, 180, 180, 2450, 'truck', { steel: true, pillars: [[120, 340], [240, 340]], water: 440 }),
  L(40, 320, 160, 200, 2400, 'truck', { steel: true, water: 440 }),
  L(40, 320, 180, 180, 2450, 'truck', { steel: true, low: false, water: 440 }),
  // Frost fjord: buses over the widest water.
  L(80, 280, 180, 180, 1650, 'bus', { steel: true, water: 380 }),
  L(60, 300, 180, 180, 1900, 'bus', { steel: true, water: 380 }),
  L(40, 320, 200, 180, 2800, 'bus', { steel: true, pillars: [[180, 330]], water: 380 }),
  L(40, 320, 180, 180, 2750, 'bus', { steel: true, water: 380 }),
  L(20, 340, 180, 180, 3850, 'bus', { steel: true, pillars: [[120, 320], [260, 320]], water: 380 }),
  L(20, 340, 160, 160, 3850, 'bus', { steel: true, water: 380 }),
];
export const REGIONS = [0, 7, 14]; // first level of each region

export interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fixed: boolean;
  m: number;
  fx: number;
  fy: number;
}
export interface Beam {
  a: number;
  b: number;
  mat: Mat;
  rest: number;
  broken: boolean;
  stress: number; // |force| / strength, latest
}
export interface Design {
  joints: [number, number][]; // user joints (anchors are implicit)
  beams: { a: number; b: number; mat: Mat }[]; // indices into anchors ++ joints
}
export interface Sim {
  nodes: Node[];
  beams: Beam[];
  t: number;
  vx: number; // vehicle front x
  vy: number;
  ry: number; // rear axle height
  vang: number;
  phase: 'settle' | 'drive' | 'pass' | 'fail';
  falling: number; // vertical speed once off the road
  maxStress: number;
}

/** Fixed anchor points of a level: the two bank edges, cliff-face anchors, and pillar tops. */
export function anchors(lv: Level): [number, number][] {
  const out: [number, number][] = [
    [lv.gx0, lv.by0],
    [lv.gx1, lv.by1],
  ];
  if (lv.low) out.push([lv.gx0, lv.by0 + 60], [lv.gx1, lv.by1 + 60]);
  for (const p of lv.pillars) out.push(p);
  return out;
}

export const points = (lv: Level, d: Design) => [...anchors(lv), ...d.joints];
export const beamLen = (lv: Level, d: Design, b: { a: number; b: number }) => {
  const p = points(lv, d);
  return Math.hypot(p[b.a]![0] - p[b.b]![0], p[b.a]![1] - p[b.b]![1]);
};
export const beamCost = (len: number, mat: Mat) => Math.round(len * MATS[mat].price);
export const cost = (lv: Level, d: Design) => d.beams.reduce((s, b) => s + beamCost(beamLen(lv, d, b), b.mat), 0);

/** Is a point free to build on (inside the world, not inside the banks or pillars)? */
export function buildable(lv: Level, x: number, y: number): boolean {
  if (x < 0 || x > WORLD_W || y < 20 || y > WORLD_H - 10) return false;
  if (x < lv.gx0 && y > lv.by0) return false;
  if (x > lv.gx1 && y > lv.by1) return false;
  return !lv.pillars.some(([px, py]) => Math.abs(x - px) < 10 && y > py);
}

/** Point index at a spot, creating a joint if needed (and allowed). Returns -1 if not possible. */
export function pointAt(lv: Level, d: Design, x: number, y: number, create: boolean): number {
  const p = points(lv, d);
  const hit = p.findIndex(([px, py]) => Math.abs(px - x) < 1 && Math.abs(py - y) < 1);
  if (hit >= 0 || !create) return hit;
  if (!buildable(lv, x, y)) return -1;
  d.joints.push([x, y]);
  return p.length;
}

export type AddResult = 'ok' | 'long' | 'same' | 'dup' | 'blocked' | 'steel';

/** Add a beam between two spots (snapped to the grid by the caller). */
export function addBeam(lv: Level, d: Design, x0: number, y0: number, x1: number, y1: number, mat: Mat): AddResult {
  if (mat === 'steel' && !lv.steel) return 'steel';
  if (x0 === x1 && y0 === y1) return 'same';
  if (Math.hypot(x1 - x0, y1 - y0) > MATS[mat].max + 0.01) return 'long';
  const a = pointAt(lv, d, x0, y0, false);
  if (a < 0) return 'blocked';
  const before = d.joints.length;
  const b = pointAt(lv, d, x1, y1, true);
  if (b < 0) return 'blocked';
  if (d.beams.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) {
    if (d.joints.length > before) d.joints.pop();
    return 'dup';
  }
  d.beams.push({ a, b, mat });
  return 'ok';
}

/** Remove a beam, and any joint left with no beams. */
export function removeBeam(lv: Level, d: Design, i: number) {
  d.beams.splice(i, 1);
  const nA = anchors(lv).length;
  for (let j = d.joints.length - 1; j >= 0; j--) {
    const id = nA + j;
    if (d.beams.some((b) => b.a === id || b.b === id)) continue;
    d.joints.splice(j, 1);
    for (const b of d.beams) {
      if (b.a > id) b.a--;
      if (b.b > id) b.b--;
    }
  }
}

/** Nearest beam to a point within a distance, or -1. */
export function beamNear(lv: Level, d: Design, x: number, y: number, within = 10): number {
  const p = points(lv, d);
  let best = -1;
  let bd = within;
  d.beams.forEach((b, i) => {
    const [ax, ay] = p[b.a]!;
    const [bx, by] = p[b.b]!;
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const dist = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (dist < bd) {
      bd = dist;
      best = i;
    }
  });
  return best;
}

// ---- simulation -----------------------------------------------------------

const DIFF: Record<Difficulty, number> = { easy: 1.25, normal: 1, hard: 0.92 };

export function createSim(lv: Level, d: Design, diff: Difficulty): Sim {
  const p = points(lv, d);
  const nA = anchors(lv).length;
  const nodes: Node[] = p.map(([x, y], i) => ({ x, y, vx: 0, vy: 0, fixed: i < nA, m: 0.2, fx: 0, fy: 0 }));
  const beams: Beam[] = d.beams.map((b) => {
    const rest = Math.hypot(p[b.a]![0] - p[b.b]![0], p[b.a]![1] - p[b.b]![1]);
    const half = (rest * MATS[b.mat].density) / 2;
    nodes[b.a]!.m += half;
    nodes[b.b]!.m += half;
    return { a: b.a, b: b.b, mat: b.mat, rest, broken: false, stress: 0 };
  });
  const sim: Sim = { nodes, beams, t: 0, vx: -VEHICLES[lv.vehicle].len - 10, vy: lv.by0, ry: lv.by0, vang: 0, phase: 'settle', falling: 0, maxStress: 0 };
  (sim as Sim & { k: number }).k = DIFF[diff];
  return sim;
}

/** The road under a given x: beam index and the road height there, closest to a reference height. */
function roadAt(sim: Sim, x: number, near: number): { i: number; y: number; t: number } | null {
  let best: { i: number; y: number; t: number } | null = null;
  sim.beams.forEach((b, i) => {
    if (b.broken || b.mat !== 'road') return;
    const A = sim.nodes[b.a]!;
    const B = sim.nodes[b.b]!;
    const lo = Math.min(A.x, B.x);
    const hi = Math.max(A.x, B.x);
    if (x < lo || x > hi || hi - lo < 1) return;
    const t = (x - A.x) / (B.x - A.x);
    const y = A.y + (B.y - A.y) * t;
    if (Math.abs(y - near) > 16) return;
    if (!best || Math.abs(y - near) < Math.abs(best.y - near)) best = { i, y, t };
  });
  return best;
}

export type SimEv = { t: 'break'; x: number; y: number; mat: Mat } | { t: 'pass' } | { t: 'fail'; why: 'fall' | 'time' };

/** Ground height under x on a bank, or null over the gap. */
const groundAt = (lv: Level, x: number) => (x <= lv.gx0 ? lv.by0 : x >= lv.gx1 ? lv.by1 : null);

export function stepSim(lv: Level, sim: Sim, frameDt: number): SimEv[] {
  const ev: SimEv[] = [];
  if (sim.phase === 'pass' || sim.phase === 'fail') return ev;
  const kStr = (sim as Sim & { k: number }).k ?? 1;
  const V = VEHICLES[lv.vehicle];
  const dt = frameDt / SUB;
  for (let s = 0; s < SUB; s++) {
    for (const n of sim.nodes) {
      n.fx = 0;
      n.fy = n.m * GRAV * Math.min(1, sim.t / 0.6 + 0.05);
    }
    // Vehicle load: front and rear axles each carry half the weight.
    let onRoad = true;
    if (sim.phase === 'drive') {
      for (const [ax, ref] of [
        [sim.vx, sim.vy],
        [sim.vx - V.len, sim.ry],
      ] as const) {
        const g = groundAt(lv, ax);
        if (g !== null) continue;
        const r = roadAt(sim, ax, ref);
        if (!r) {
          onRoad = false;
          continue;
        }
        const b = sim.beams[r.i]!;
        const w = (V.mass * GRAV) / 2;
        const A = sim.nodes[b.a]!;
        const B = sim.nodes[b.b]!;
        const t = Math.max(0, Math.min(1, r.t));
        A.fy += w * (1 - t);
        B.fy += w * t;
      }
    }
    for (const b of sim.beams) {
      if (b.broken) continue;
      const A = sim.nodes[b.a]!;
      const B = sim.nodes[b.b]!;
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const len = Math.hypot(dx, dy) || 0.001;
      const ux = dx / len;
      const uy = dy / len;
      const M = MATS[b.mat];
      const strain = (len - b.rest) / b.rest;
      const relV = (B.vx - A.vx) * ux + (B.vy - A.vy) * uy;
      const f = M.K * strain + ((relV * M.K) / b.rest) * 0.03;
      b.stress = Math.abs(M.K * strain) / (M.strength * kStr);
      if (b.stress > 1) {
        b.broken = true;
        ev.push({ t: 'break', x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, mat: b.mat });
        continue;
      }
      A.fx += f * ux;
      A.fy += f * uy;
      B.fx -= f * ux;
      B.fy -= f * uy;
    }
    for (const n of sim.nodes) {
      if (n.fixed) continue;
      n.vx = (n.vx + (n.fx / n.m) * dt) * 0.9995;
      n.vy = (n.vy + (n.fy / n.m) * dt) * 0.9995;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
    }
    if (!onRoad) break;
  }
  sim.t += frameDt;
  sim.maxStress = Math.max(sim.maxStress, ...sim.beams.filter((b) => !b.broken).map((b) => b.stress), 0);
  if (sim.phase === 'settle') {
    if (sim.t > 1.2) sim.phase = 'drive';
    return ev;
  }
  // Drive.
  if (sim.falling > 0 || sim.falling < 0) {
    sim.falling += GRAV * frameDt;
    sim.vy += sim.falling * frameDt;
    sim.vx += V.speed * 0.5 * frameDt;
    sim.vang += frameDt * 2;
    if (sim.vy > lv.water + 40) {
      sim.phase = 'fail';
      ev.push({ t: 'fail', why: 'fall' });
    }
    return ev;
  }
  sim.vx += V.speed * frameDt;
  const front = groundAt(lv, sim.vx) ?? roadAt(sim, sim.vx, sim.vy)?.y ?? null;
  const rear = groundAt(lv, sim.vx - V.len) ?? roadAt(sim, sim.vx - V.len, sim.ry)?.y ?? null;
  if (front === null || rear === null) {
    sim.falling = 1;
    return ev;
  }
  sim.vy = front;
  sim.ry = rear;
  sim.vang = Math.atan2(front - rear, V.len);
  if (Math.abs(sim.vang) > 0.6) {
    sim.falling = 1;
    return ev;
  }
  if (sim.vx - V.len > lv.gx1 + 20) {
    sim.phase = 'pass';
    ev.push({ t: 'pass' });
  } else if (sim.t > 30) {
    sim.phase = 'fail';
    ev.push({ t: 'fail', why: 'time' });
  }
  return ev;
}

/** Run a design to the end without drawing: pass or fail. */
export function testDesign(lv: Level, d: Design, diff: Difficulty = 'normal'): Sim {
  const sim = createSim(lv, d, diff);
  for (let k = 0; k < 60 * 40 && (sim.phase === 'settle' || sim.phase === 'drive'); k++) stepSim(lv, sim, 1 / 60);
  return sim;
}

export const starsFor = (lv: Level, spent: number) => (spent > lv.budget ? 0 : spent <= lv.budget * 0.75 ? 3 : spent <= lv.budget * 0.9 ? 2 : 1);

export interface Progress {
  stars: number[]; // best stars per level
  passed: boolean[];
  designs: (Design | null)[];
}
export const newProgress = (): Progress => ({ stars: LEVELS.map(() => 0), passed: LEVELS.map(() => false), designs: LEVELS.map(() => null) });
export const unlocked = (p: Progress, i: number) => i === 0 || !!p.passed[i - 1];
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const score = (p: Progress) => totalStars(p) * 100 + p.passed.filter(Boolean).length * 50;

/** A ready-made truss for a level (used by tests to prove every level can be crossed within budget). */
export function templateTruss(lv: Level, mat: Mat = lv.steel ? 'steel' : 'wood', depth = 40, above = false): Design {
  const d: Design = { joints: [], beams: [] };
  const span = lv.gx1 - lv.gx0;
  const n = Math.max(2, Math.ceil(span / 60));
  const deck: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = Math.round((lv.gx0 + (span * i) / n) / GRID) * GRID;
    const y = Math.round((lv.by0 + ((lv.by1 - lv.by0) * i) / n) / GRID) * GRID;
    deck.push([i === 0 ? lv.gx0 : i === n ? lv.gx1 : x, i === 0 ? lv.by0 : i === n ? lv.by1 : y]);
  }
  for (let i = 0; i < n; i++) addBeam(lv, d, deck[i]![0], deck[i]![1], deck[i + 1]![0], deck[i + 1]![1], 'road');
  const dy = above ? -depth : depth;
  for (let i = 0; i < n; i++) {
    const mx = Math.round((deck[i]![0] + deck[i + 1]![0]) / 2 / GRID) * GRID;
    const my = Math.round(((deck[i]![1] + deck[i + 1]![1]) / 2 + dy) / GRID) * GRID;
    addBeam(lv, d, deck[i]![0], deck[i]![1], mx, my, mat);
    addBeam(lv, d, deck[i + 1]![0], deck[i + 1]![1], mx, my, mat);
    if (i > 0) {
      const pmx = Math.round((deck[i - 1]![0] + deck[i]![0]) / 2 / GRID) * GRID;
      const pmy = Math.round(((deck[i - 1]![1] + deck[i]![1]) / 2 + dy) / GRID) * GRID;
      addBeam(lv, d, pmx, pmy, mx, my, mat);
    }
  }
  return d;
}
