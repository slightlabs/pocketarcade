/**
 * Wildmoor: run a wildlife sanctuary. Lay paths, build habitats and fill them with animals, add kiosks, benches,
 * trees and toilets, and keep visitors happy across a multi-year campaign. Pure rules and visitor simulation.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 13;
export const ROWS = 17;
export const PEN = 3; // pens are 3x3
export const MONTH = 40; // seconds
export const YEARS = 3;
export const MAX_YEARS = 5;
export const GATE = { c: 6, r: ROWS - 1 };

export type Biome = 'meadow' | 'savanna' | 'arctic' | 'jungle';
export const BIOMES: Biome[] = ['meadow', 'savanna', 'arctic', 'jungle'];
export const BIOME_COST: Record<Biome, number> = { meadow: 150, savanna: 220, arctic: 300, jungle: 360 };
export const BIOME_YEAR: Record<Biome, number> = { meadow: 1, savanna: 1, arctic: 2, jungle: 3 };

export interface Species {
  id: string;
  biome: Biome;
  cost: number;
  appeal: number;
  upkeep: number; // per animal per month
}
export const SPECIES: Species[] = [
  { id: 'rabbit', biome: 'meadow', cost: 40, appeal: 6, upkeep: 4 },
  { id: 'goat', biome: 'meadow', cost: 70, appeal: 9, upkeep: 6 },
  { id: 'deer', biome: 'meadow', cost: 120, appeal: 14, upkeep: 9 },
  { id: 'zebra', biome: 'savanna', cost: 150, appeal: 17, upkeep: 11 },
  { id: 'giraffe', biome: 'savanna', cost: 240, appeal: 26, upkeep: 16 },
  { id: 'lion', biome: 'savanna', cost: 320, appeal: 34, upkeep: 22 },
  { id: 'penguin', biome: 'arctic', cost: 180, appeal: 22, upkeep: 12 },
  { id: 'seal', biome: 'arctic', cost: 240, appeal: 26, upkeep: 15 },
  { id: 'polarbear', biome: 'arctic', cost: 420, appeal: 42, upkeep: 26 },
  { id: 'parrot', biome: 'jungle', cost: 200, appeal: 24, upkeep: 12 },
  { id: 'monkey', biome: 'jungle', cost: 280, appeal: 32, upkeep: 18 },
  { id: 'tiger', biome: 'jungle', cost: 480, appeal: 48, upkeep: 30 },
];
export const SP: Record<string, Species> = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
export const MAX_IN_PEN = 4;

export type Kind = 'grass' | 'path' | 'pen' | 'kiosk' | 'bench' | 'tree' | 'toilet' | 'pond';
export type Tool = 'path' | 'pen' | 'kiosk' | 'bench' | 'tree' | 'toilet' | 'clear';
export const TOOL_COST: Record<Exclude<Tool, 'pen' | 'clear'>, number> = { path: 6, kiosk: 90, bench: 20, tree: 12, toilet: 70 };

export interface Cell {
  k: Kind;
  pen: number; // pen id or -1
}
export interface Pen {
  id: number;
  c: number;
  r: number;
  biome: Biome;
  species: string | null;
  count: number;
  happy: number;
}
export interface Visitor {
  id: number;
  x: number; // tile coords (float)
  y: number;
  tc: number; // target tile
  tr: number;
  pc: number; // previous tile
  pr: number;
  fun: number;
  hunger: number;
  tired: number;
  loo: number;
  seen: number[];
  busy: number; // seconds sitting/eating
  leaving: boolean;
  age: number;
  col: number; // shirt colour index
  mood: number; // 0..1 for faces
}
export interface Goal {
  visitors: number;
  rating: number;
  species: number;
}
export const GOALS: Goal[] = [
  { visitors: 60, rating: 1.5, species: 3 },
  { visitors: 120, rating: 2.5, species: 6 },
  { visitors: 160, rating: 3.5, species: 9 },
];

export interface Park {
  diff: Difficulty;
  seed: number;
  cells: Cell[];
  pens: Pen[];
  visitors: Visitor[];
  money: number;
  ticket: number;
  t: number; // seconds into the month
  month: number; // 0..11
  year: number; // goal stage 1..YEARS (biomes unlock with it)
  elapsed: number; // calendar years finished
  yearVisitors: number;
  totalVisitors: number;
  happyLeft: number;
  sadLeft: number;
  nextVisitor: number;
  nextId: number;
  income: number; // this month
  spent: number;
  lastMonth: { income: number; spent: number };
  phase: 'play' | 'yearEnd' | 'won' | 'lost';
  yearPassed: boolean;
  score: number;
  ratingSmooth: number;
  debt: number; // month ends in a row below zero
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { money: number; spawn: number; upkeep: number }> = {
  easy: { money: 1600, spawn: 1.25, upkeep: 0.8 },
  normal: { money: 1200, spawn: 1, upkeep: 1 },
  hard: { money: 1100, spawn: 0.92, upkeep: 1.1 },
};

export const idx = (c: number, r: number) => r * COLS + c;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export function createPark(seed: number, diff: Difficulty): Park {
  const p: Park = {
    diff,
    seed,
    cells: Array.from({ length: COLS * ROWS }, () => ({ k: 'grass' as Kind, pen: -1 })),
    pens: [],
    visitors: [],
    money: DIFF[diff].money,
    ticket: 12,
    t: 0,
    month: 0,
    year: 1,
    elapsed: 0,
    yearVisitors: 0,
    totalVisitors: 0,
    happyLeft: 0,
    sadLeft: 0,
    nextVisitor: 3,
    nextId: 1,
    income: 0,
    spent: 0,
    lastMonth: { income: 0, spent: 0 },
    phase: 'play',
    yearPassed: false,
    score: 0,
    ratingSmooth: 0,
    debt: 0,
  };
  // The entrance and a short avenue.
  for (let r = ROWS - 1; r >= ROWS - 4; r--) p.cells[idx(GATE.c, r)]!.k = 'path';
  // A couple of ponds and old trees for character.
  for (let k = 0; k < 7; k++) {
    const c = Math.floor(rand(p) * COLS);
    const r = Math.floor(rand(p) * (ROWS - 2));
    const cell = p.cells[idx(c, r)]!;
    if (cell.k === 'grass' && Math.abs(c - GATE.c) > 1) cell.k = k < 2 ? 'pond' : 'tree';
  }
  return p;
}

export const unlockedBiome = (p: Park, b: Biome) => p.year >= BIOME_YEAR[b];
export const speciesCount = (p: Park) => new Set(p.pens.filter((x) => x.species && x.count > 0).map((x) => x.species)).size;

function spend(p: Park, n: number): boolean {
  if (p.money < n) return false;
  p.money -= n;
  p.spent += n;
  return true;
}

/** Can a pen sit with its top-left at (c, r)? */
export function penFits(p: Park, c: number, r: number) {
  for (let y = r; y < r + PEN; y++) for (let x = c; x < c + PEN; x++) if (!inside(x, y) || p.cells[idx(x, y)]!.k !== 'grass') return false;
  return true;
}

export type BuildResult = 'ok' | 'money' | 'blocked' | 'locked';

export function build(p: Park, tool: Tool, c: number, r: number, biome: Biome = 'meadow'): BuildResult {
  if (p.phase !== 'play' || !inside(c, r)) return 'blocked';
  const cell = p.cells[idx(c, r)]!;
  if (tool === 'clear') {
    if (cell.k === 'pen') {
      const pen = p.pens.find((x) => x.id === cell.pen)!;
      for (let y = pen.r; y < pen.r + PEN; y++) for (let x = pen.c; x < pen.c + PEN; x++) p.cells[idx(x, y)] = { k: 'grass', pen: -1 };
      p.pens = p.pens.filter((x) => x !== pen);
      p.money += Math.floor(BIOME_COST[pen.biome] / 3);
      return 'ok';
    }
    if (cell.k === 'grass' || (cell.k === 'path' && c === GATE.c && r === GATE.r)) return 'blocked';
    const refund = cell.k in TOOL_COST ? Math.floor(TOOL_COST[cell.k as keyof typeof TOOL_COST] / 2) : 0;
    cell.k = 'grass';
    p.money += refund;
    return 'ok';
  }
  if (tool === 'pen') {
    if (!unlockedBiome(p, biome)) return 'locked';
    // Tap anywhere: the pen is centred on the tap when it fits.
    const c0 = c - 1;
    const r0 = r - 1;
    if (!penFits(p, c0, r0)) return 'blocked';
    if (!spend(p, BIOME_COST[biome])) return 'money';
    const id = p.nextId++;
    p.pens.push({ id, c: c0, r: r0, biome, species: null, count: 0, happy: 60 });
    for (let y = r0; y < r0 + PEN; y++) for (let x = c0; x < c0 + PEN; x++) p.cells[idx(x, y)] = { k: 'pen', pen: id };
    return 'ok';
  }
  if (cell.k !== 'grass') return 'blocked';
  if (!spend(p, TOOL_COST[tool])) return 'money';
  cell.k = tool;
  return 'ok';
}

export type AdoptResult = 'ok' | 'money' | 'biome' | 'full' | 'mixed';

export function adopt(p: Park, penId: number, species: string): AdoptResult {
  const pen = p.pens.find((x) => x.id === penId);
  const sp = SP[species];
  if (!pen || !sp) return 'biome';
  if (sp.biome !== pen.biome) return 'biome';
  if (pen.species && pen.species !== species && pen.count > 0) return 'mixed';
  if (pen.count >= MAX_IN_PEN) return 'full';
  if (!spend(p, sp.cost)) return 'money';
  pen.species = species;
  pen.count++;
  return 'ok';
}

export function release(p: Park, penId: number) {
  const pen = p.pens.find((x) => x.id === penId);
  if (!pen || !pen.count) return;
  pen.count--;
  p.money += Math.floor(SP[pen.species!]!.cost / 2);
  if (!pen.count) pen.species = null;
}

/** Trees and ponds within a tile of the pen's edge. */
export function decorNear(p: Park, pen: Pen) {
  let n = 0;
  for (let y = pen.r - 1; y <= pen.r + PEN; y++)
    for (let x = pen.c - 1; x <= pen.c + PEN; x++) {
      if (!inside(x, y)) continue;
      const k = p.cells[idx(x, y)]!.k;
      if (k === 'tree' || k === 'pond') n++;
    }
  return n;
}

export function penHappy(p: Park, pen: Pen) {
  if (!pen.count) return 0;
  const decor = Math.min(4, decorNear(p, pen));
  const group = pen.count >= 2 ? 20 : 0;
  const crowd = pen.count >= 4 ? -8 : 0;
  return Math.max(0, Math.min(100, 38 + decor * 10 + group + crowd));
}

export const penAppeal = (pen: Pen) => (pen.species ? SP[pen.species]!.appeal * pen.count ** 0.7 * (0.4 + (0.6 * pen.happy) / 100) : 0);

/** Is a pen viewable from a path tile (an edge-adjacent pen cell)? */
export function viewable(p: Park, pen: Pen) {
  for (let y = pen.r; y < pen.r + PEN; y++)
    for (let x = pen.c; x < pen.c + PEN; x++)
      for (const [dc, dr] of N4) if (inside(x + dc, y + dr) && p.cells[idx(x + dc, y + dr)]!.k === 'path') return true;
  return false;
}

/** Park rating 0..5 from animal appeal, amenities and how visitors leave. */
export function rating(p: Park) {
  const appeal = p.pens.filter((x) => viewable(p, x)).reduce((a, x) => a + penAppeal(x), 0);
  const kinds = (k: Kind) => p.cells.filter((c) => c.k === k).length;
  const amen = Math.min(1, kinds('kiosk') / 2) * 0.3 + Math.min(1, kinds('bench') / 4) * 0.2 + Math.min(1, kinds('toilet') / 2) * 0.25 + Math.min(1, kinds('tree') / 14) * 0.25;
  const mood = p.happyLeft + p.sadLeft > 4 ? (p.happyLeft - p.sadLeft * 1.5) / (p.happyLeft + p.sadLeft) : 0;
  const raw = Math.log2(1 + appeal / 45) * 1.05 + amen + mood * 0.5;
  return Math.max(0, Math.min(5, raw));
}

/** Visitors per minute, from rating and ticket price. */
export function spawnRate(p: Park) {
  const r = p.ratingSmooth;
  const priceFactor = Math.max(0.25, 1.3 - p.ticket / 40 + r * 0.04);
  return (2 + r * 5.5) * priceFactor * DIFF[p.diff].spawn;
}

const pathAt = (p: Park, c: number, r: number) => inside(c, r) && p.cells[idx(c, r)]!.k === 'path';

/** Next step toward the gate (BFS), for leaving visitors. */
function stepToGate(p: Park, c: number, r: number): [number, number] | null {
  if (c === GATE.c && r === GATE.r) return null;
  const prev = new Int16Array(COLS * ROWS).fill(-1);
  const start = idx(GATE.c, GATE.r);
  prev[start] = start;
  const q = [start];
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    const ic = i % COLS;
    const ir = (i - ic) / COLS;
    for (const [dc, dr] of N4) {
      const nc = ic + dc;
      const nr = ir + dr;
      if (!pathAt(p, nc, nr)) continue;
      const j = idx(nc, nr);
      if (prev[j]! >= 0) continue;
      prev[j] = i;
      if (nc === c && nr === r) return [ic, ir];
      q.push(j);
    }
  }
  return null;
}

export type Ev =
  | { t: 'arrive'; n: number }
  | { t: 'buy'; c: number; r: number; n: number }
  | { t: 'wow'; c: number; r: number }
  | { t: 'leave'; happy: boolean }
  | { t: 'month'; income: number; spent: number }
  | { t: 'yearEnd'; passed: boolean }
  | { t: 'broke' };

function nearKind(p: Park, c: number, r: number, k: Kind): [number, number] | null {
  for (const [dc, dr] of N4) if (inside(c + dc, r + dr) && p.cells[idx(c + dc, r + dr)]!.k === k) return [c + dc, r + dr];
  return null;
}

export function step(p: Park, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (p.phase !== 'play') return ev;
  p.t += dt;
  for (const pen of p.pens) pen.happy += (penHappy(p, pen) - pen.happy) * Math.min(1, dt * 0.3);
  p.ratingSmooth += (rating(p) - p.ratingSmooth) * Math.min(1, dt * 0.2);
  // Arrivals.
  p.nextVisitor -= dt;
  if (p.nextVisitor <= 0) {
    p.nextVisitor = 60 / Math.max(0.5, spawnRate(p)) * (0.6 + rand(p) * 0.8);
    if (p.visitors.length < 70 && pathAt(p, GATE.c, GATE.r)) {
      p.visitors.push({
        id: p.nextId++,
        x: GATE.c,
        y: GATE.r,
        tc: GATE.c,
        tr: GATE.r,
        pc: GATE.c,
        pr: GATE.r + 1,
        fun: 0,
        hunger: rand(p) * 30,
        tired: rand(p) * 20,
        loo: rand(p) * 30,
        seen: [],
        busy: 0,
        leaving: false,
        age: 0,
        col: Math.floor(rand(p) * 8),
        mood: 0.6,
      });
      p.money += p.ticket;
      p.income += p.ticket;
      p.yearVisitors++;
      p.totalVisitors++;
      ev.push({ t: 'arrive', n: p.ticket });
    }
  }
  // Visitors.
  const gone = new Set<number>();
  for (const v of p.visitors) {
    v.age += dt;
    v.hunger += dt * 1.1;
    v.tired += dt * 0.9;
    v.loo += dt * 0.8;
    if (v.busy > 0) {
      v.busy -= dt;
      continue;
    }
    const arrived = Math.abs(v.x - v.tc) < 0.01 && Math.abs(v.y - v.tr) < 0.01;
    if (!arrived) {
      const sp = 1.6 * dt;
      const dx = v.tc - v.x;
      const dy = v.tr - v.y;
      const d = Math.hypot(dx, dy);
      if (d <= sp) {
        v.x = v.tc;
        v.y = v.tr;
      } else {
        v.x += (dx / d) * sp;
        v.y += (dy / d) * sp;
      }
      continue;
    }
    const c = v.tc;
    const r = v.tr;
    if (!pathAt(p, c, r)) {
      // The path was removed under them: they leave at once.
      gone.add(v.id);
      p.sadLeft++;
      ev.push({ t: 'leave', happy: false });
      continue;
    }
    // Needs at adjacent amenities.
    const kiosk = v.hunger > 45 ? nearKind(p, c, r, 'kiosk') : null;
    if (kiosk) {
      v.hunger = 0;
      v.busy = 1.5;
      v.fun += 4;
      p.money += 7;
      p.income += 7;
      ev.push({ t: 'buy', c: kiosk[0], r: kiosk[1], n: 7 });
      continue;
    }
    const bench = v.tired > 50 ? nearKind(p, c, r, 'bench') : null;
    if (bench) {
      v.tired = 0;
      v.busy = 2.5;
      continue;
    }
    const loo = v.loo > 55 ? nearKind(p, c, r, 'toilet') : null;
    if (loo) {
      v.loo = 0;
      v.busy = 1.5;
      continue;
    }
    // Watching pens beside the path.
    for (const [dc, dr] of N4) {
      const nc = c + dc;
      const nr = r + dr;
      if (!inside(nc, nr)) continue;
      const cell = p.cells[idx(nc, nr)]!;
      if (cell.k !== 'pen' || v.seen.includes(cell.pen)) continue;
      const pen = p.pens.find((x) => x.id === cell.pen);
      v.seen.push(cell.pen);
      if (pen && pen.count) {
        v.fun += penAppeal(pen);
        v.busy = 1.2;
        if (penAppeal(pen) > 20) ev.push({ t: 'wow', c: nc, r: nr });
      }
    }
    // Trees and ponds along the way are pleasant.
    for (const [dc, dr] of N4) if (inside(c + dc, r + dr) && (p.cells[idx(c + dc, r + dr)]!.k === 'tree' || p.cells[idx(c + dc, r + dr)]!.k === 'pond')) v.fun += 0.15;
    const misery = Math.max(0, v.hunger - 90) + Math.max(0, v.tired - 90) + Math.max(0, v.loo - 90);
    v.mood = Math.max(0, Math.min(1, 0.5 + v.fun / 120 - misery / 60));
    if (!v.leaving && (v.age > 75 || misery > 40 || v.fun > 120 + p.ticket * 3)) v.leaving = true;
    if (v.leaving) {
      if (c === GATE.c && r === GATE.r) {
        gone.add(v.id);
        const happy = v.fun >= 25 + p.ticket * 1.2 && misery < 30;
        if (happy) p.happyLeft++;
        else p.sadLeft++;
        ev.push({ t: 'leave', happy });
        continue;
      }
      const nx = stepToGate(p, c, r);
      if (!nx) {
        gone.add(v.id);
        p.sadLeft++;
        continue;
      }
      v.pc = c;
      v.pr = r;
      v.tc = nx[0];
      v.tr = nx[1];
      continue;
    }
    // Wander: prefer not to turn back, prefer unseen pens.
    const opts = N4.map(([dc, dr]) => [c + dc, r + dr] as [number, number]).filter(([nc, nr]) => pathAt(p, nc, nr));
    if (!opts.length) {
      v.leaving = true;
      continue;
    }
    const forward = opts.filter(([nc, nr]) => !(nc === v.pc && nr === v.pr));
    const pool = forward.length ? forward : opts;
    const scoreOf = ([nc, nr]: [number, number]) => {
      let s = rand(p) * 2;
      for (const [dc, dr] of N4) {
        const cell = inside(nc + dc, nr + dr) ? p.cells[idx(nc + dc, nr + dr)]! : null;
        if (cell && cell.k === 'pen' && !v.seen.includes(cell.pen)) s += 1.5;
        if (cell && cell.k === 'kiosk' && v.hunger > 45) s += 2;
        if (cell && cell.k === 'bench' && v.tired > 50) s += 2;
        if (cell && cell.k === 'toilet' && v.loo > 55) s += 2;
      }
      return s;
    };
    const pick = pool.reduce((a, b) => (scoreOf(a) >= scoreOf(b) ? a : b));
    v.pc = c;
    v.pr = r;
    v.tc = pick[0];
    v.tr = pick[1];
  }
  if (gone.size) p.visitors = p.visitors.filter((v) => !gone.has(v.id));
  // Month end: upkeep and wages.
  if (p.t >= MONTH) {
    p.t -= MONTH;
    const animals = p.pens.reduce((a, pen) => a + (pen.species ? SP[pen.species]!.upkeep * pen.count : 0), 0);
    const kiosks = p.cells.filter((c) => c.k === 'kiosk').length * 15;
    const upkeep = Math.round((animals + kiosks + p.pens.length * 4) * DIFF[p.diff].upkeep);
    p.money -= upkeep;
    p.spent += upkeep;
    p.lastMonth = { income: p.income, spent: p.spent };
    ev.push({ t: 'month', income: p.income, spent: p.spent });
    p.income = 0;
    p.spent = 0;
    p.month++;
    // Visitor moods fade so the rating tracks the present.
    p.happyLeft = Math.floor(p.happyLeft * 0.7);
    p.sadLeft = Math.floor(p.sadLeft * 0.7);
    p.debt = p.money < 0 ? p.debt + 1 : 0;
    if (p.debt >= 3) {
      p.phase = 'lost';
      ev.push({ t: 'broke' });
      return ev;
    }
    if (p.month >= 12) {
      p.month = 0;
      const passed = goalMet(p);
      p.yearPassed = passed;
      p.phase = 'yearEnd';
      if (passed) p.score += 1000 * p.year + Math.round(p.ratingSmooth * 200);
      ev.push({ t: 'yearEnd', passed });
    }
  }
  return ev;
}

export const goalIndex = (p: Park) => Math.min(GOALS.length - 1, p.year - 1);
export function goalMet(p: Park) {
  const g = GOALS[goalIndex(p)]!;
  return p.yearVisitors >= g.visitors && p.ratingSmooth >= g.rating && speciesCount(p) >= g.species;
}

/** After the year-end report: start the next year, or finish. */
export function nextYear(p: Park) {
  if (p.phase !== 'yearEnd') return;
  const goalsDone = p.yearPassed && p.year >= YEARS;
  if (goalsDone) {
    p.phase = 'won';
    return;
  }
  p.elapsed++;
  if (p.elapsed >= MAX_YEARS) {
    p.phase = 'lost';
    return;
  }
  // A missed goal is tried again next year, with a fresh visitor count.
  if (p.yearPassed) p.year++;
  p.yearVisitors = 0;
  p.phase = 'play';
}

export const totalScore = (p: Park) => p.score + p.totalVisitors * 2 + Math.max(0, Math.round(p.money / 10));
