/**
 * Crownfall: hex-island conquest. Tiles pay gold, armies cost upkeep, stronger units break weaker defences.
 * Pure rules with a step-at-a-time AI.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 9;
export const ROWS = 13;
export const LEVELS = 8;
export const MAX_STR = 4;
export const UNIT_COST = 10;
export const TOWER_COST = 15;
export const UPKEEP = [0, 1, 3, 6, 10];
export const REACH = 3;

export type Build = 'none' | 'tower' | 'capital';
export interface Hex {
  land: boolean;
  owner: number; // -1 neutral
  unit: number; // 0 none, else strength 1..4
  moved: boolean;
  build: Build;
}
export interface Isle {
  diff: Difficulty;
  level: number;
  seed: number;
  hexes: Hex[];
  n: number;
  gold: number[];
  alive: boolean[];
  turn: number;
  round: number;
  phase: 'play' | 'won' | 'lost';
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { ai: number; start: number }> = {
  easy: { ai: -1, start: 14 },
  normal: { ai: 0, start: 10 },
  hard: { ai: 2, start: 8 },
};

export const idx = (c: number, r: number) => r * COLS + c;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
/** Neighbours in an "odd-r" pointy-top hex layout. */
export function nbrs(i: number): number[] {
  const c = i % COLS;
  const r = (i - c) / COLS;
  const odd = r & 1;
  const d = odd
    ? [
        [1, 0],
        [-1, 0],
        [0, -1],
        [1, -1],
        [0, 1],
        [1, 1],
      ]
    : [
        [1, 0],
        [-1, 0],
        [-1, -1],
        [0, -1],
        [-1, 1],
        [0, 1],
      ];
  const out: number[] = [];
  for (const [dc, dr] of d) if (inside(c + dc!, r + dr!)) out.push(idx(c + dc!, r + dr!));
  return out;
}
const toCube = (i: number) => {
  const c = i % COLS;
  const r = (i - c) / COLS;
  const x = c - (r - (r & 1)) / 2;
  return [x, r, -x - r] as const;
};
export const hexDist = (a: number, b: number) => {
  const [ax, ay, az] = toCube(a);
  const [bx, by, bz] = toCube(b);
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by), Math.abs(az - bz));
};

export const factionsFor = (level: number) => (level === 0 ? 2 : level < 3 ? 3 : 4);

export function createIsle(seed: number, diff: Difficulty, level: number): Isle {
  const s = { seed: seed ^ (level * 104729) };
  const n = factionsFor(level);
  const cx = (COLS - 1) / 2;
  const cy = (ROWS - 1) / 2;
  let hexes: Hex[] = [];
  const size = 0.72 + Math.min(0.26, level * 0.035);
  const phase = rand(s) * 6;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const x = (c + (r & 1) * 0.5 - cx) / (COLS / 2);
      const y = (r - cy) / (ROWS / 2);
      const a = Math.atan2(y, x);
      const edge = size + Math.sin(a * 3 + phase) * 0.12 + Math.sin(a * 5 + phase * 2) * 0.07;
      const land = Math.hypot(x, y) < edge && rand(s) > 0.07;
      hexes.push({ land, owner: -1, unit: 0, moved: false, build: 'none' });
    }
  // Keep the largest connected landmass.
  const comp = new Int32Array(hexes.length).fill(-1);
  let best = -1;
  let bestSize = 0;
  for (let i = 0; i < hexes.length; i++) {
    if (!hexes[i]!.land || comp[i]! >= 0) continue;
    const q = [i];
    comp[i] = i;
    for (let h = 0; h < q.length; h++) for (const j of nbrs(q[h]!)) if (hexes[j]!.land && comp[j]! < 0) {
          comp[j] = i;
          q.push(j);
        }
    if (q.length > bestSize) {
      bestSize = q.length;
      best = i;
    }
  }
  hexes = hexes.map((h, i) => ({ ...h, land: h.land && comp[i] === best }));
  // Capitals: spread out by greedy farthest-point picks.
  const land = hexes.map((h, i) => (h.land ? i : -1)).filter((i) => i >= 0);
  // Capitals sit inland where possible, so each house starts with a full ring of seven tiles.
  const ringOf = (i: number) => nbrs(i).filter((j) => hexes[j]!.land).length;
  const inland = land.filter((i) => ringOf(i) === 6);
  const pool = inland.length >= n * 3 ? inland : land.filter((i) => ringOf(i) >= 4);
  const caps: number[] = [];
  let first = pool[0]!;
  for (const i of pool) if (toCube(i)[1] > toCube(first)[1] || (toCube(i)[1] === toCube(first)[1] && rand(s) < 0.4)) first = i;
  caps.push(first);
  while (caps.length < n) {
    let pick = pool[0]!;
    let pd = -1;
    for (const i of pool) {
      if (caps.includes(i)) continue;
      const d = Math.min(...caps.map((c) => hexDist(c, i))) + rand(s) * 0.5;
      if (d > pd) {
        pd = d;
        pick = i;
      }
    }
    caps.push(pick);
  }
  caps.forEach((c, f) => {
    hexes[c] = { land: true, owner: f, unit: 0, moved: false, build: 'capital' };
    for (const j of nbrs(c)) if (hexes[j]!.land && hexes[j]!.owner < 0) hexes[j]!.owner = f;
  });
  return {
    diff,
    level,
    seed: s.seed,
    hexes,
    n,
    gold: Array.from({ length: n }, (_, f) => (f === 0 ? DIFF[diff].start : 10)),
    alive: Array(n).fill(true),
    turn: 0,
    round: 1,
    phase: 'play',
  };
}

export const owned = (g: Isle, f: number) => g.hexes.reduce((a, h) => a + (h.owner === f ? 1 : 0), 0);
export const upkeep = (g: Isle, f: number) => g.hexes.reduce((a, h) => a + (h.owner === f ? UPKEEP[h.unit]! : 0), 0);
export const income = (g: Isle, f: number) => owned(g, f) + (f === 0 ? 0 : DIFF[g.diff].ai) - upkeep(g, f);
export const capitalOf = (g: Isle, f: number) => g.hexes.findIndex((h) => h.owner === f && h.build === 'capital');

/** A tile's own strength: its unit, tower or capital. */
const own = (h: Hex) => Math.max(h.unit, h.build === 'tower' ? 2 : h.build === 'capital' ? 1 : 0);
/** Defence of a tile: the strongest of it and its same-owner neighbours. Neutral land has none. */
export function defense(g: Isle, i: number): number {
  const h = g.hexes[i]!;
  if (h.owner < 0) return 0;
  let d = own(h);
  for (const j of nbrs(i)) if (g.hexes[j]!.owner === h.owner) d = Math.max(d, own(g.hexes[j]!));
  return d;
}

/** Own tiles a unit can walk to (up to REACH steps through its own land). */
export function walkable(g: Isle, from: number): Map<number, number> {
  const f = g.hexes[from]!.owner;
  const dist = new Map<number, number>([[from, 0]]);
  const q = [from];
  for (let h = 0; h < q.length; h++) {
    const i = q[h]!;
    const d = dist.get(i)!;
    if (d >= REACH) continue;
    for (const j of nbrs(i)) if (!dist.has(j) && g.hexes[j]!.owner === f) {
        dist.set(j, d + 1);
        q.push(j);
      }
  }
  return dist;
}

export type Target = { to: number; kind: 'move' | 'merge' | 'attack' };
/** Everywhere the unit on `from` may go this turn. */
export function targets(g: Isle, from: number): Target[] {
  const h = g.hexes[from]!;
  if (!h.unit || h.moved || h.owner !== g.turn) return [];
  const out: Target[] = [];
  const walk = walkable(g, from);
  const seen = new Set<number>();
  for (const [i, d] of walk) {
    if (i !== from) {
      const t = g.hexes[i]!;
      if (t.build === 'none' && !t.unit) out.push({ to: i, kind: 'move' });
      else if (t.unit && t.unit + h.unit <= MAX_STR) out.push({ to: i, kind: 'merge' });
    }
    if (d >= REACH) continue;
    for (const j of nbrs(i)) {
      const t = g.hexes[j]!;
      if (seen.has(j) || !t.land || t.owner === h.owner) continue;
      seen.add(j);
      if (h.unit > defense(g, j)) out.push({ to: j, kind: 'attack' });
    }
  }
  return out;
}

export type Ev = { t: 'move' | 'merge' | 'attack' | 'recruit' | 'tower' | 'fall' | 'starve' | 'turn' | 'won' | 'lost'; from?: number; to?: number; f?: number; who?: number };

function eliminate(g: Isle, f: number, ev: Ev[]) {
  g.alive[f] = false;
  for (const h of g.hexes)
    if (h.owner === f) {
      h.owner = -1;
      h.unit = 0;
      h.build = 'none';
    }
  ev.push({ t: 'fall', f });
}

function checkEnd(g: Isle, ev: Ev[]) {
  if (!g.alive[0]) {
    g.phase = 'lost';
    ev.push({ t: 'lost' });
  } else if (g.alive.every((a, f) => f === 0 || !a)) {
    g.phase = 'won';
    ev.push({ t: 'won' });
  }
}

export function moveUnit(g: Isle, from: number, to: number): Ev[] {
  const ev: Ev[] = [];
  if (g.phase !== 'play') return ev;
  const t = targets(g, from).find((x) => x.to === to);
  if (!t) return ev;
  const a = g.hexes[from]!;
  const b = g.hexes[to]!;
  const str = a.unit;
  a.unit = 0;
  a.moved = false;
  if (t.kind === 'move') {
    b.unit = str;
    b.moved = true;
  } else if (t.kind === 'merge') {
    b.unit += str;
    b.moved = true;
  } else {
    const loser = b.owner;
    const wasCap = b.build === 'capital';
    b.owner = g.turn;
    b.unit = str;
    b.moved = true;
    b.build = 'none';
    ev.push({ t: 'attack', from, to, f: g.turn, who: loser });
    if (wasCap && loser >= 0) eliminate(g, loser, ev);
    checkEnd(g, ev);
    return ev;
  }
  ev.push({ t: t.kind, from, to, f: g.turn });
  return ev;
}

/** Recruit a militia on an empty own tile, or train an existing unit one rank up. */
export function recruit(g: Isle, i: number): Ev[] {
  const h = g.hexes[i]!;
  const f = g.turn;
  if (g.phase !== 'play' || h.owner !== f || g.gold[f]! < UNIT_COST || h.build !== 'none' || h.unit >= MAX_STR) return [];
  g.gold[f]! -= UNIT_COST;
  if (!h.unit) h.moved = false;
  h.unit++;
  return [{ t: 'recruit', to: i, f }];
}

export function tower(g: Isle, i: number): Ev[] {
  const h = g.hexes[i]!;
  const f = g.turn;
  if (g.phase !== 'play' || h.owner !== f || g.gold[f]! < TOWER_COST || h.build !== 'none' || h.unit) return [];
  g.gold[f]! -= TOWER_COST;
  h.build = 'tower';
  return [{ t: 'tower', to: i, f }];
}

/** Pass to the next living faction, who collects income and pays upkeep (or loses units). */
export function endTurn(g: Isle): Ev[] {
  const ev: Ev[] = [];
  if (g.phase !== 'play') return ev;
  do {
    g.turn = (g.turn + 1) % g.n;
    if (g.turn === 0) g.round++;
  } while (!g.alive[g.turn]);
  const f = g.turn;
  for (const h of g.hexes) if (h.owner === f) h.moved = false;
  g.gold[f]! += income(g, f);
  // Can't pay the troops: the strongest desert until the books balance.
  while (g.gold[f]! < 0) {
    let worst = -1;
    for (let i = 0; i < g.hexes.length; i++) if (g.hexes[i]!.owner === f && g.hexes[i]!.unit && (worst < 0 || g.hexes[i]!.unit > g.hexes[worst]!.unit)) worst = i;
    if (worst < 0) {
      g.gold[f] = 0;
      break;
    }
    g.gold[f]! += UPKEEP[g.hexes[worst]!.unit]!;
    g.hexes[worst]!.unit = 0;
    ev.push({ t: 'starve', to: worst, f });
  }
  ev.push({ t: 'turn', f });
  return ev;
}

// ---- AI ----------------------------------------------------------------------

const frontier = (g: Isle, f: number) => g.hexes.map((_, i) => i).filter((i) => g.hexes[i]!.owner === f && nbrs(i).some((j) => g.hexes[j]!.land && g.hexes[j]!.owner !== f));

function attackScore(g: Isle, f: number, to: number) {
  const t = g.hexes[to]!;
  let s = t.owner < 0 ? 6 : 10;
  if (t.build === 'capital') s += 100;
  if (t.build === 'tower') s += 12;
  if (t.unit) s += 8 + t.unit * 4;
  // Prefer the player a little, so they feel the pressure.
  if (t.owner === 0) s += 3;
  // Tiles that join up our land are worth more.
  s += nbrs(to).filter((j) => g.hexes[j]!.owner === f).length;
  return s;
}

/** One AI action, or null when it is done for the turn. */
export function aiStep(g: Isle, forPlayer = false): Ev[] | null {
  const f = g.turn;
  if (g.phase !== 'play' || (f === 0 && !forPlayer)) return null;
  // 1. The best attack by any ready unit.
  let best: { from: number; to: number; s: number } | null = null;
  for (let i = 0; i < g.hexes.length; i++) {
    const h = g.hexes[i]!;
    if (h.owner !== f || !h.unit || h.moved) continue;
    for (const t of targets(g, i)) {
      if (t.kind !== 'attack') continue;
      // Don't waste a champion on empty land when a militia would do.
      const s = attackScore(g, f, t.to) - h.unit * (g.hexes[t.to]!.owner < 0 ? 1.5 : 0.3);
      if (!best || s > best.s) best = { from: i, to: t.to, s };
    }
  }
  if (best) return moveUnit(g, best.from, best.to);
  const net = income(g, f);
  // 2. Break a defence we can't beat yet by training a frontier unit up.
  if (g.gold[f]! >= UNIT_COST) {
    const front = frontier(g, f);
    let need: { i: number; s: number } | null = null;
    for (const i of front) {
      const h = g.hexes[i]!;
      if (h.build !== 'none' || h.unit >= MAX_STR) continue;
      for (const j of nbrs(i)) {
        const t = g.hexes[j]!;
        if (!t.land || t.owner === f) continue;
        const d = defense(g, j);
        const after = (h.unit || 0) + 1;
        if (after > d && net - (UPKEEP[after]! - UPKEEP[h.unit]!) >= 1) {
          const s = attackScore(g, f, j) + (h.unit ? 2 : 0);
          if (!need || s > need.s) need = { i, s };
        }
      }
    }
    if (need) return recruit(g, need.i);
  }
  // 3. Rich and threatened: a tower on the border facing the strongest neighbour.
  if (g.gold[f]! >= TOWER_COST + 10) {
    for (const i of frontier(g, f)) {
      const h = g.hexes[i]!;
      if (h.build !== 'none' || h.unit) continue;
      if (defense(g, i) < 2 && nbrs(i).some((j) => g.hexes[j]!.owner >= 0 && g.hexes[j]!.owner !== f && g.hexes[j]!.unit >= 2)) return tower(g, i);
    }
  }
  // 4. Walk idle units toward the border.
  for (let i = 0; i < g.hexes.length; i++) {
    const h = g.hexes[i]!;
    if (h.owner !== f || !h.unit || h.moved) continue;
    if (nbrs(i).some((j) => g.hexes[j]!.land && g.hexes[j]!.owner !== f)) {
      h.moved = true;
      continue;
    }
    const front = frontier(g, f);
    const moves = targets(g, i).filter((t) => t.kind === 'move');
    if (!front.length || !moves.length) {
      h.moved = true;
      continue;
    }
    const near = (k: number) => Math.min(...front.map((b) => hexDist(k, b)));
    const m = moves.reduce((a, b) => (near(b.to) < near(a.to) ? b : a));
    if (near(m.to) < near(i)) return moveUnit(g, i, m.to);
    h.moved = true;
  }
  return null;
}

export const score = (g: Isle) => owned(g, 0) * 10 + (g.phase === 'won' ? 1000 + g.level * 300 + Math.max(0, 40 - g.round) * 25 : 0);
