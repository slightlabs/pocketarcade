/**
 * Velvet Cue: eight-ball pool against a ladder of rivals. Pure physics, rules and AI.
 */
import type { Difficulty } from '../shared/difficulty';

export const L = 26;
export const R = 334;
export const T = 74;
export const B = 558;
export const BR = 9;
export const POCKET = 17;
const MIDY = (T + B) / 2;
export const POCKETS: [number, number][] = [
  [L - 2, T - 2],
  [R + 2, T - 2],
  [L - 6, MIDY],
  [R + 6, MIDY],
  [L - 2, B + 2],
  [R + 2, B + 2],
];
/** Head string: the break and a scratch on the break are placed below this line. */
export const HEAD = B - (B - T) * 0.25;
export const MAX_V = 1500;
const FRICTION = 150;
const DRAG = 0.35;
// Cushions, with gaps for the pockets. x0, y0, x1, y1.
const CORNER = 20;
const SIDE = 15;
export const CUSHIONS: [number, number, number, number][] = [
  [L + CORNER, T, R - CORNER, T],
  [L + CORNER, B, R - CORNER, B],
  [L, T + CORNER, L, MIDY - SIDE],
  [L, MIDY + SIDE, L, B - CORNER],
  [R, T + CORNER, R, MIDY - SIDE],
  [R, MIDY + SIDE, R, B - CORNER],
  // Pocket jaws, angled into each mouth.
  [L + CORNER, T, L + CORNER - 8, T - 12],
  [L, T + CORNER, L - 12, T + CORNER - 8],
  [R - CORNER, T, R - CORNER + 8, T - 12],
  [R, T + CORNER, R + 12, T + CORNER - 8],
  [L + CORNER, B, L + CORNER - 8, B + 12],
  [L, B - CORNER, L - 12, B - CORNER + 8],
  [R - CORNER, B, R - CORNER + 8, B + 12],
  [R, B - CORNER, R + 12, B - CORNER + 8],
  [L, MIDY - SIDE, L - 12, MIDY - SIDE + 4],
  [L, MIDY + SIDE, L - 12, MIDY + SIDE - 4],
  [R, MIDY - SIDE, R + 12, MIDY - SIDE + 4],
  [R, MIDY + SIDE, R + 12, MIDY + SIDE - 4],
];

export interface Ball { n: number; x: number; y: number; vx: number; vy: number; down: boolean }
export type Group = 'solid' | 'stripe' | null;
export const groupOf = (n: number): Group => (n >= 1 && n <= 7 ? 'solid' : n >= 9 ? 'stripe' : null);

export interface Rival { name: string; skill: number; col: string }
export const RIVALS: Rival[] = [
  { name: 'Dot', skill: 0.25, col: '#f59e0b' },
  { name: 'Bramble', skill: 0.38, col: '#84cc16' },
  { name: 'Marlow', skill: 0.5, col: '#06b6d4' },
  { name: 'Sable', skill: 0.6, col: '#a855f7' },
  { name: 'Quill', skill: 0.7, col: '#f43f5e' },
  { name: 'Vesper', skill: 0.8, col: '#0ea5e9' },
  { name: 'The Duchess', skill: 0.9, col: '#eab308' },
];
export const FRAMES_TO_WIN = 2;
const DSKILL: Record<Difficulty, number> = { easy: -0.15, normal: 0, hard: 0.08 };

export interface Shot {
  /** Who shot: 0 is you, 1 is the rival. */
  by: number;
  first: number;
  potted: number[];
  cushion: boolean;
}
export interface Game {
  diff: Difficulty;
  rival: number;
  balls: Ball[];
  turn: number;
  groups: [Group, Group];
  frames: [number, number];
  inHand: boolean;
  /** Ball in hand restricted behind the head string (break and break scratch). */
  kitchen: boolean;
  breakShot: boolean;
  phase: 'aim' | 'roll' | 'frame' | 'match' | 'done';
  winner: number;
  shot: Shot | null;
  score: number;
  potted: number;
  seed: number;
  /** Why the last turn ended, for the HUD. */
  note: string;
}

export const rand = (g: { seed: number }) => {
  g.seed = (g.seed + 0x6d2b79f5) | 0;
  let t = g.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function rack(g: Game) {
  // Apex toward the cue ball, eight in the middle, a solid and a stripe in the back corners.
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  const rest = order.filter((n) => n !== 1 && n !== 8 && n !== 2 && n !== 9);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand(g) * (i + 1));
    [rest[i], rest[j]] = [rest[j]!, rest[i]!];
  }
  const slots: number[] = [];
  // Row by row: 1, 2, 3, 4, 5 balls. Slot 0 apex, slot 4 centre, slots 10 and 14 back corners.
  let k = 0;
  for (let i = 0; i < 15; i++) {
    if (i === 0) slots.push(1);
    else if (i === 4) slots.push(8);
    else if (i === 10) slots.push(9);
    else if (i === 14) slots.push(2);
    else slots.push(rest[k++]!);
  }
  const apexY = T + (B - T) * 0.3;
  const balls: Ball[] = [{ n: 0, x: (L + R) / 2, y: HEAD + 40, vx: 0, vy: 0, down: false }];
  let i = 0;
  for (let row = 0; row < 5; row++) {
    for (let c = 0; c <= row; c++) {
      const x = (L + R) / 2 + (c - row / 2) * (BR * 2 + 0.4) + (rand(g) - 0.5) * 0.3;
      const y = apexY - row * (BR * 1.75);
      balls.push({ n: slots[i++]!, x, y, vx: 0, vy: 0, down: false });
    }
  }
  g.balls = balls;
  g.groups = [null, null];
  g.inHand = true;
  g.kitchen = true;
  g.breakShot = true;
  g.phase = 'aim';
  g.shot = null;
  g.note = '';
}

export function createGame(seed: number, diff: Difficulty): Game {
  const g: Game = {
    diff,
    rival: 0,
    balls: [],
    turn: 0,
    groups: [null, null],
    frames: [0, 0],
    inHand: true,
    kitchen: true,
    breakShot: true,
    phase: 'aim',
    winner: -1,
    shot: null,
    score: 0,
    potted: 0,
    seed,
    note: '',
  };
  rack(g);
  return g;
}

export const cue = (g: Game) => g.balls[0]!;
export const live = (g: Game) => g.balls.filter((b) => !b.down);
export const skillOf = (g: Game) => Math.max(0.1, Math.min(0.97, RIVALS[g.rival]!.skill + DSKILL[g.diff]));

/** Whether the cue ball may be placed here. */
export function canPlace(g: Game, x: number, y: number): boolean {
  if (x < L + BR || x > R - BR || y < T + BR || y > B - BR) return false;
  if (g.kitchen && y < HEAD) return false;
  return g.balls.every((b) => b.n === 0 || b.down || Math.hypot(b.x - x, b.y - y) > BR * 2 + 0.5);
}

export function shoot(g: Game, angle: number, power: number): boolean {
  if (g.phase !== 'aim') return false;
  const c = cue(g);
  const v = Math.max(0.03, Math.min(1, power)) * MAX_V;
  c.vx = Math.cos(angle) * v;
  c.vy = Math.sin(angle) * v;
  g.inHand = false;
  g.phase = 'roll';
  g.shot = { by: g.turn, first: -1, potted: [], cushion: false };
  return true;
}

export type Ev = { t: 'hit' | 'rail' | 'pot'; x: number; y: number; v: number; n?: number };

function cushion(b: Ball, s: [number, number, number, number]): number {
  const [x0, y0, x1, y1] = s;
  const sx = x1 - x0;
  const sy = y1 - y0;
  const u = Math.max(0, Math.min(1, ((b.x - x0) * sx + (b.y - y0) * sy) / (sx * sx + sy * sy)));
  const dx = b.x - (x0 + sx * u);
  const dy = b.y - (y0 + sy * u);
  const d = Math.hypot(dx, dy);
  if (d >= BR || d === 0) return 0;
  const nx = dx / d;
  const ny = dy / d;
  b.x += nx * (BR - d);
  b.y += ny * (BR - d);
  const vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) return 0;
  b.vx -= 1.78 * vn * nx;
  b.vy -= 1.78 * vn * ny;
  return -vn;
}

/** Advance the balls; returns events. Pure physics, no rules. */
export function physics(balls: Ball[], dt: number, shot: Shot | null, ev?: Ev[]): boolean {
  const n = 6;
  const d = dt / n;
  let moving = false;
  for (let k = 0; k < n; k++) {
    for (const b of balls) {
      if (b.down) continue;
      const s = Math.hypot(b.vx, b.vy);
      if (s === 0) continue;
      const ns = Math.max(0, s - (FRICTION + s * DRAG) * d);
      if (ns < 4) {
        b.vx = 0;
        b.vy = 0;
        continue;
      }
      b.vx *= ns / s;
      b.vy *= ns / s;
      b.x += b.vx * d;
      b.y += b.vy * d;
    }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]!;
      if (a.down) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]!;
        if (b.down) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 4 * BR * BR || d2 === 0) continue;
        const dd = Math.sqrt(d2);
        const nx = dx / dd;
        const ny = dy / dd;
        const over = (BR * 2 - dd) / 2;
        a.x -= nx * over;
        a.y -= ny * over;
        b.x += nx * over;
        b.y += ny * over;
        const rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rv <= 0) continue;
        const imp = rv * 0.97;
        a.vx -= imp * nx;
        a.vy -= imp * ny;
        b.vx += imp * nx;
        b.vy += imp * ny;
        if (shot && shot.first < 0 && (a.n === 0 || b.n === 0)) shot.first = a.n === 0 ? b.n : a.n;
        ev?.push({ t: 'hit', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: rv });
      }
    }
    for (const b of balls) {
      if (b.down) continue;
      for (const s of CUSHIONS) {
        const v = cushion(b, s);
        if (v > 0) {
          if (shot && shot.first >= 0) shot.cushion = true;
          if (v > 60) ev?.push({ t: 'rail', x: b.x, y: b.y, v });
        }
      }
      for (const [px, py] of POCKETS) {
        if (Math.hypot(b.x - px, b.y - py) < POCKET) {
          b.down = true;
          b.vx = 0;
          b.vy = 0;
          shot?.potted.push(b.n);
          ev?.push({ t: 'pot', x: px, y: py, v: 0, n: b.n });
          break;
        }
      }
      // Never let a ball escape the table.
      if (!b.down && (b.x < L - 30 || b.x > R + 30 || b.y < T - 30 || b.y > B + 30)) {
        b.down = true;
        shot?.potted.push(b.n);
      }
      if (b.vx || b.vy) moving = true;
    }
  }
  return moving;
}

/** Balls the player at `p` should hit first; `before` counts balls potted by the shot being judged as still up. */
export function targets(g: Game, p: number, before: number[] = []): number[] {
  const grp = g.groups[p];
  const up = g.balls.filter((b) => !b.down || before.includes(b.n));
  if (!grp) return up.filter((b) => b.n !== 0 && b.n !== 8).map((b) => b.n);
  const own = up.filter((b) => groupOf(b.n) === grp).map((b) => b.n);
  return own.length ? own : [8];
}

/** Settle a finished shot under eight-ball rules. */
export function resolve(g: Game) {
  const s = g.shot!;
  const p = s.by;
  const o = 1 - p;
  const legal = targets(g, p, s.potted);
  const scratch = s.potted.includes(0);
  const pottedObj = s.potted.filter((n) => n !== 0);
  let foul = scratch || s.first < 0 || !legal.includes(s.first);
  if (!foul && !pottedObj.length && !s.cushion && !g.breakShot) foul = true;
  if (p === 0) {
    g.potted += pottedObj.filter((n) => n !== 8).length;
    g.score += pottedObj.filter((n) => n !== 8).length * 50;
  }
  const wasBreak = g.breakShot;
  g.breakShot = false;
  // The eight.
  if (pottedObj.includes(8)) {
    const cleared = g.groups[p] !== null && legal.includes(8);
    if (wasBreak && !scratch) {
      // Eight on the break: re-spot it and play on.
      const e = g.balls.find((b) => b.n === 8)!;
      e.down = false;
      e.x = (L + R) / 2;
      e.y = T + (B - T) * 0.3;
      e.vx = e.vy = 0;
    } else {
      endFrame(g, cleared && !foul ? p : o, cleared && !foul ? 'eight' : 'eightFoul');
      return;
    }
  }
  // Groups are decided by the first legal pot after the break.
  if (!g.groups[p] && !wasBreak && !foul) {
    const first = pottedObj.find((n) => n !== 8);
    if (first !== undefined) {
      const grp = groupOf(first)!;
      g.groups[p] = grp;
      g.groups[o] = grp === 'solid' ? 'stripe' : 'solid';
    }
  }
  if (scratch) {
    const c = cue(g);
    c.down = false;
    c.vx = c.vy = 0;
  }
  const own = g.groups[p];
  const pottedOwn = own ? pottedObj.some((n) => groupOf(n) === own) : pottedObj.some((n) => n !== 8);
  if (foul) {
    g.turn = o;
    g.inHand = true;
    g.kitchen = wasBreak && scratch;
    g.note = scratch ? 'scratch' : s.first < 0 ? 'miss' : !legal.includes(s.first) ? 'wrong' : 'rail';
    if (g.inHand) placeCue(g);
  } else if (!pottedOwn) {
    g.turn = o;
    g.note = 'none';
  } else g.note = 'again';
  g.phase = 'aim';
  g.shot = null;
}

/** Put the cue ball somewhere legal for ball in hand (the player then may move it). */
export function placeCue(g: Game) {
  const c = cue(g);
  const spots: [number, number][] = [];
  for (let y = B - BR - 4; y > T; y -= 12) for (let x = L + 20; x < R - 10; x += 12) spots.push([x, y]);
  const pref: [number, number] = [(L + R) / 2, g.kitchen ? HEAD + 40 : c.y || HEAD + 40];
  spots.sort((a, b) => Math.hypot(a[0] - pref[0], a[1] - pref[1]) - Math.hypot(b[0] - pref[0], b[1] - pref[1]));
  const s = spots.find(([x, y]) => canPlace(g, x, y));
  if (s) [c.x, c.y] = s;
}

function endFrame(g: Game, winner: number, why: string) {
  g.frames[winner]!++;
  g.note = why;
  g.winner = winner;
  g.shot = null;
  if (winner === 0) g.score += 1000 + 400 * g.rival;
  if (g.frames[winner]! >= FRAMES_TO_WIN) {
    if (winner === 0) g.score += 2000 * (g.rival + 1);
    g.phase = winner === 0 && g.rival === RIVALS.length - 1 ? 'done' : 'match';
  } else g.phase = 'frame';
}

/** Start the next frame, or the next match after a won one. The loser of a frame breaks. */
export function next(g: Game) {
  if (g.phase === 'match') {
    if (g.winner !== 0) {
      g.phase = 'done';
      return;
    }
    g.rival++;
    g.frames = [0, 0];
    g.turn = 0;
  } else if (g.phase === 'frame') g.turn = 1 - g.winner;
  else return;
  g.winner = -1;
  rack(g);
}

export const settle = (g: Game, dt: number, ev?: Ev[]) => {
  if (g.phase !== 'roll') return;
  if (!physics(g.balls, dt, g.shot, ev)) resolve(g);
};

// ---- AI ---------------------------------------------------------------

const clone = (b: Ball[]) => b.map((q) => ({ ...q }));

/** Simulate a shot to rest on a copy of the balls. */
export function simulate(g: Game, angle: number, power: number, cueAt?: [number, number]): { balls: Ball[]; shot: Shot } {
  const balls = clone(g.balls);
  if (cueAt) [balls[0]!.x, balls[0]!.y] = cueAt;
  const v = power * MAX_V;
  balls[0]!.vx = Math.cos(angle) * v;
  balls[0]!.vy = Math.sin(angle) * v;
  const shot: Shot = { by: g.turn, first: -1, potted: [], cushion: false };
  for (let i = 0; i < 900 && physics(balls, 1 / 60, shot); i++);
  return { balls, shot };
}

function rate(g: Game, r: { balls: Ball[]; shot: Shot }): number {
  const s = r.shot;
  const legal = targets(g, g.turn);
  if (s.potted.includes(0)) return -50;
  if (s.first < 0 || !legal.includes(s.first)) return -40;
  if (s.potted.includes(8)) return legal.includes(8) ? 200 : -300;
  const grp = g.groups[g.turn];
  let v = 0;
  for (const n of s.potted) v += !grp || groupOf(n) === grp ? 30 : -10;
  if (!s.potted.length && !s.cushion) v -= 30;
  // Leave: reward a cue ball near own balls.
  const c = r.balls[0]!;
  let best = 1e9;
  for (const b of r.balls) if (!b.down && (grp ? groupOf(b.n) === grp : b.n !== 0 && b.n !== 8)) best = Math.min(best, Math.hypot(b.x - c.x, b.y - c.y));
  if (best < 1e9) v += 6 - best / 60;
  return v;
}

/** The rival's choice: ghost-ball candidates simulated and scored, then a skill-based aiming error. */
export function aiShot(g: Game): { angle: number; power: number; cueAt?: [number, number] } {
  const skill = skillOf(g);
  let cueAt: [number, number] | undefined;
  if (g.inHand) {
    // Choose a placement: try spots near straight-in lines.
    let bestS = -1e9;
    for (let k = 0; k < 24; k++) {
      const x = L + 20 + rand(g) * (R - L - 40);
      const y = g.kitchen ? HEAD + 10 + rand(g) * (B - HEAD - 20) : T + 20 + rand(g) * (B - T - 40);
      if (!canPlace(g, x, y)) continue;
      const sc = cands(g, [x, y]).reduce((m, c) => Math.max(m, c.q), -1e9);
      if (sc > bestS) {
        bestS = sc;
        cueAt = [x, y];
      }
    }
    if (cueAt) [cue(g).x, cue(g).y] = cueAt;
  }
  const c = cue(g);
  let list = cands(g, [c.x, c.y]);
  if (g.breakShot) list = [{ angle: Math.atan2(T + (B - T) * 0.3 - c.y, (L + R) / 2 - c.x), power: 1, q: 1 }];
  list.sort((a, b) => b.q - a.q);
  const tries = list.slice(0, 4 + Math.round(skill * 6));
  let best = { angle: -Math.PI / 2, power: 0.5 };
  let bestV = -1e9;
  for (const cd of tries) {
    for (const pw of [cd.power * 0.8, cd.power, cd.power * 1.3]) {
      const p = Math.min(1, Math.max(0.12, pw));
      const v = rate(g, simulate(g, cd.angle, p));
      if (v > bestV) {
        bestV = v;
        best = { angle: cd.angle, power: p };
      }
    }
  }
  // Aiming error shrinks with skill.
  const err = (1 - skill) * 0.05 + 0.002;
  const noise = (rand(g) + rand(g) - 1) * err;
  return { angle: best.angle + noise, power: best.power * (0.95 + rand(g) * 0.1), cueAt };
}

function cands(g: Game, at: [number, number]): { angle: number; power: number; q: number }[] {
  const [cx, cy] = at;
  const out: { angle: number; power: number; q: number }[] = [];
  const legal = targets(g, g.turn);
  for (const b of g.balls) {
    if (b.down || !legal.includes(b.n)) continue;
    for (const [px, py] of POCKETS) {
      const dx = px - b.x;
      const dy = py - b.y;
      const dd = Math.hypot(dx, dy);
      const gx = b.x - (dx / dd) * BR * 2;
      const gy = b.y - (dy / dd) * BR * 2;
      const ax = gx - cx;
      const ay = gy - cy;
      const ad = Math.hypot(ax, ay);
      const cut = Math.acos(Math.max(-1, Math.min(1, (ax * dx + ay * dy) / (ad * dd))));
      if (cut > 1.35) continue;
      const q = Math.cos(cut) * 2 - (ad + dd) / 400;
      out.push({ angle: Math.atan2(ay, ax), power: Math.min(1, 0.25 + (ad + dd * 1.6) / 900), q });
    }
    // A plain hit on the ball as a fallback.
    out.push({ angle: Math.atan2(b.y - cy, b.x - cx), power: 0.45, q: -2 });
  }
  return out;
}

/** The first thing the cue ball would hit along an aim line, for the aiming guide. */
export function aimRay(g: Game, angle: number): { x: number; y: number; ball: Ball | null } {
  const c = cue(g);
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let best = 2000;
  let hit: Ball | null = null;
  for (const b of g.balls) {
    if (b.down || b.n === 0) continue;
    const fx = b.x - c.x;
    const fy = b.y - c.y;
    const along = fx * dx + fy * dy;
    if (along <= 0) continue;
    const perp2 = fx * fx + fy * fy - along * along;
    const rr = 4 * BR * BR;
    if (perp2 > rr) continue;
    const t = along - Math.sqrt(rr - perp2);
    if (t < best) {
      best = t;
      hit = b;
    }
  }
  // Cushions as a box.
  const tx = dx > 0 ? (R - BR - c.x) / dx : dx < 0 ? (L + BR - c.x) / dx : 1e9;
  const ty = dy > 0 ? (B - BR - c.y) / dy : dy < 0 ? (T + BR - c.y) / dy : 1e9;
  const tw = Math.min(tx, ty);
  if (tw < best) return { x: c.x + dx * tw, y: c.y + dy * tw, ball: null };
  return { x: c.x + dx * best, y: c.y + dy * best, ball: hit };
}
