/**
 * Dust Rally: an eight-race championship on generated loop tracks. Pure rules,
 * no DOM. The season between races is plain JSON so it saves.
 */
import type { Difficulty } from '../shared/difficulty';

export const RACES = 8;
export const LAPS = 4;
export const WORLD = 1600;
export const ROAD = 92;
export const STEP = 10;
export const CARS = 6;
export const POINTS = [10, 6, 4, 3, 2, 1];
export const PRIZE = [900, 600, 420, 300, 200, 140];
export type Part = 'engine' | 'tyres' | 'steering' | 'nitro';
export const PARTS: Part[] = ['engine', 'tyres', 'steering', 'nitro'];
export const PART_COST = [300, 650, 1100];
/** Surfaces: meadow, desert, snow, autumn. */
export const THEMES = 4;
const GRIP = [7, 5.5, 3.6, 6.2];

export interface Season {
  diff: Difficulty;
  race: number;
  money: number;
  points: number[];
  wins: number;
  parts: Record<Part, number>;
  phase: 'garage' | 'done';
  seed: number;
}

export interface Track { pts: Float32Array; n: number; theme: number; start: number }

export interface Car {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  idx: number;
  lap: number;
  half: boolean;
  done: boolean;
  time: number;
  nitro: number;
  boost: number;
  skill: number;
  drift: number;
  off: boolean;
  ai: boolean;
}

export interface Race { track: Track; cars: Car[]; t: number; countdown: number; finished: number[] }

export const RIVALS = 5;

export function rand(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const createSeason = (seed: number, diff: Difficulty = 'normal'): Season => ({
  diff,
  race: 0,
  money: 0,
  points: new Array<number>(CARS).fill(0),
  wins: 0,
  parts: { engine: 0, tyres: 0, steering: 0, nitro: 0 },
  phase: 'garage',
  seed: seed >>> 0,
});

export const partCost = (s: Season, p: Part) => PART_COST[s.parts[p]] ?? Infinity;
export function buyPart(s: Season, p: Part): boolean {
  const c = partCost(s, p);
  if (s.phase !== 'garage' || s.money < c) return false;
  s.money -= c;
  s.parts[p]++;
  return true;
}

/** Championship order: indexes of drivers, best first (0 is you). */
export const standings = (s: Season) => [...s.points.keys()].sort((a, b) => s.points[b]! - s.points[a]! || a - b);
export const score = (s: Season) => s.points[0]! * 60 + s.wins * 400 + s.money / 10 + (s.phase === 'done' && standings(s)[0] === 0 ? 4000 : 0);

// ---------- tracks ----------

/** A closed, smooth loop for race i, the same every season. */
export function makeTrack(i: number): Track {
  const r = { seed: 1000 + i * 7919 };
  const k = 12 + (i % 4);
  const ctrl: [number, number][] = [];
  for (let j = 0; j < k; j++) {
    const a = (j / k) * Math.PI * 2 + (rand(r) - 0.5) * 0.3;
    const rad = WORLD * (j % 2 ? 0.3 + rand(r) * 0.14 : 0.18 + rand(r) * 0.14);
    ctrl.push([WORLD / 2 + Math.cos(a) * rad, WORLD / 2 + Math.sin(a) * rad]);
  }
  // Catmull-Rom through the control points, then resample at even spacing.
  const raw: [number, number][] = [];
  for (let j = 0; j < k; j++) {
    const p0 = ctrl[(j + k - 1) % k]!;
    const p1 = ctrl[j]!;
    const p2 = ctrl[(j + 1) % k]!;
    const p3 = ctrl[(j + 2) % k]!;
    for (let t = 0; t < 1; t += 0.02) {
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const out: number[] = [];
  let carry = 0;
  for (let j = 0; j < raw.length; j++) {
    const a = raw[j]!;
    const b = raw[(j + 1) % raw.length]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let d = carry;
    while (d < len) {
      out.push(a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len);
      d += STEP;
    }
    carry = d - len;
  }
  return { pts: Float32Array.from(out), n: out.length / 2, theme: Math.floor(i / 2) % THEMES, start: 0 };
}

export const ptX = (t: Track, i: number) => t.pts[((i % t.n) + t.n) % t.n * 2]!;
export const ptY = (t: Track, i: number) => t.pts[((i % t.n) + t.n) % t.n * 2 + 1]!;
export const dirAt = (t: Track, i: number) => Math.atan2(ptY(t, i + 2) - ptY(t, i - 2), ptX(t, i + 2) - ptX(t, i - 2));
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** How sharply the road bends over the next stretch (radians). */
export const bendAhead = (t: Track, i: number, span = 18) => Math.abs(angDiff(dirAt(t, i + span), dirAt(t, i)));

// ---------- the race ----------

const DIFF = { easy: -0.05, normal: 0, hard: 0.04 } as const;

export function startRace(s: Season): Race {
  const track = makeTrack(s.race);
  const cars: Car[] = [];
  for (let k = 0; k < CARS; k++) {
    // Grid: two by three behind the line; you start at the back.
    const back = 3 + Math.floor((CARS - 1 - k) / 2) * 4;
    const side = (k % 2 ? 1 : -1) * 20;
    const i = track.n - back;
    const a = dirAt(track, i);
    cars.push({
      x: ptX(track, i) - Math.sin(a) * side,
      y: ptY(track, i) + Math.cos(a) * side,
      a,
      vx: 0,
      vy: 0,
      idx: i,
      lap: -1,
      half: true,
      done: false,
      time: 0,
      nitro: 1,
      boost: 0,
      skill: k === 0 ? 0 : 0.8 + s.race * 0.022 + DIFF[s.diff] + (k - 1) * 0.022 + (rand(s) - 0.5) * 0.02,
      drift: 0,
      off: false,
      ai: k !== 0,
    });
  }
  return { track, cars, t: 0, countdown: 3, finished: [] };
}

export interface Drive { steer: number; throttle: number; brake: boolean; boost: boolean }

const stats = (s: Season, c: Car) => {
  const p = c.ai ? null : s.parts;
  const sk = c.ai ? c.skill : 1;
  return {
    top: (285 + (p ? p.engine * 22 : 40)) * (c.ai ? sk : 1),
    acc: (230 + (p ? p.engine * 30 : 50)) * (c.ai ? sk : 1),
    grip: p ? p.tyres * 1.2 : 2,
    turn: 2.9 + (p ? p.steering * 0.28 : 0.4),
    nitro: 1 + (p ? p.nitro * 0.45 : 0.6),
  };
};

/** Where on the centreline the car is, kept up to date incrementally. */
function locate(t: Track, c: Car): number {
  let best = c.idx;
  let bd = Infinity;
  for (let j = -25; j <= 25; j++) {
    const i = c.idx + j;
    const d = (ptX(t, i) - c.x) ** 2 + (ptY(t, i) - c.y) ** 2;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  const n = t.n;
  const ni = ((best % n) + n) % n;
  if (ni > n * 0.4 && ni < n * 0.6) c.half = true;
  if (c.half && c.idx > n * 0.85 && ni < n * 0.15) {
    c.lap++;
    c.half = false;
  }
  c.idx = ni;
  return Math.sqrt(bd);
}

/** A rival's inputs: follow the line ahead and slow for bends. */
export function aiDrive(r: Race, c: Car): Drive {
  const t = r.track;
  const sp = Math.hypot(c.vx, c.vy);
  const look = 6 + Math.round(sp / 28);
  const want = Math.atan2(ptY(t, c.idx + look) - c.y, ptX(t, c.idx + look) - c.x);
  const d = angDiff(want, c.a);
  const bend = bendAhead(t, c.idx + 4, 22);
  const safe = 330 * c.skill * (1 - Math.min(0.5, bend * 0.55));
  return { steer: Math.max(-1, Math.min(1, d * 2.8)), throttle: sp < safe ? 1 : 0.2, brake: sp > safe + 50, boost: bend < 0.12 && c.nitro > 0.6 && r.t > 6 };
}

export function stepCar(s: Season, r: Race, c: Car, d: Drive, dt: number): void {
  const st = stats(s, c);
  const t = r.track;
  const off = locate(t, c) > ROAD / 2;
  c.off = off;
  const fx = Math.cos(c.a);
  const fy = Math.sin(c.a);
  let vf = c.vx * fx + c.vy * fy;
  let vr = -c.vx * fy + c.vy * fx;
  if (c.done) d = { steer: d.steer * 0.3, throttle: 0, brake: true, boost: false };
  c.boost = Math.max(0, c.boost - dt);
  if (d.boost && c.nitro > 0.02 && !c.done) {
    c.nitro = Math.max(0, c.nitro - dt / (1.2 * st.nitro));
    c.boost = 0.15;
  } else c.nitro = Math.min(1, c.nitro + dt / 22);
  const boosting = c.boost > 0;
  const top = st.top * (off ? 0.55 : 1) * (boosting ? 1.3 : 1);
  vf += st.acc * d.throttle * (boosting ? 1.7 : 1) * dt * Math.max(0, 1 - vf / top);
  if (vf > top) vf -= (vf - top) * 2.5 * dt;
  if (d.brake) vf -= 420 * dt;
  vf = Math.max(-40, vf - vf * 0.25 * dt);
  const grip = GRIP[t.theme]! + st.grip - (off ? 1.5 : 0);
  vr *= Math.exp(-grip * dt);
  c.drift = Math.abs(vr);
  // Velocity stays in the world; the nose turns and grip drags the slide back into line. That is the drift.
  c.vx = fx * vf - fy * vr;
  c.vy = fy * vf + fx * vr;
  const turnK = Math.min(1, Math.abs(vf) / 90) * Math.sign(vf);
  c.a += d.steer * st.turn * turnK * dt * (1 - Math.min(0.35, Math.abs(vf) / 1400));
  c.x = Math.max(10, Math.min(WORLD - 10, c.x + c.vx * dt));
  c.y = Math.max(10, Math.min(WORLD - 10, c.y + c.vy * dt));
}

/** Rank by progress: lap, then distance along the loop. */
export const progress = (r: Race, c: Car) => (c.done ? 1e9 - r.finished.indexOf(r.cars.indexOf(c)) : c.lap * r.track.n + c.idx);
export const order = (r: Race) => [...r.cars.keys()].sort((a, b) => progress(r, r.cars[b]!) - progress(r, r.cars[a]!));

/** One step of the race; the player's inputs are given, rivals drive themselves. */
export function stepRace(s: Season, r: Race, you: Drive, dt: number): void {
  if (r.countdown > 0) {
    r.countdown -= dt;
    return;
  }
  r.t += dt;
  const lead = progress(r, r.cars[0]!);
  r.cars.forEach((c, k) => {
    let d = c.ai ? aiDrive(r, c) : you;
    // A little rubber band: rivals far behind you push harder.
    if (c.ai && !c.done && (lead - progress(r, c)) / r.track.n > 0.15) d = { ...d, throttle: 1 };
    stepCar(s, r, c, d, dt);
    if (!c.done) c.time = r.t;
    if (!c.done && c.lap >= LAPS) {
      c.done = true;
      r.finished.push(k);
    }
  });
  // Cars bump each other.
  for (let i = 0; i < CARS; i++)
    for (let j = i + 1; j < CARS; j++) {
      const a = r.cars[i]!;
      const b = r.cars[j]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < 18) {
        const push = (18 - d) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
        const ex = (b.vx - a.vx) * 0.3;
        const ey = (b.vy - a.vy) * 0.3;
        a.vx += ex;
        a.vy += ey;
        b.vx -= ex;
        b.vy -= ey;
      }
    }
}

/** Positions at the end: finishers in order, then the rest by progress. */
export function results(r: Race): number[] {
  const rest = order(r).filter((k) => !r.finished.includes(k));
  return [...r.finished, ...rest];
}

/** Bank points and prize money once you cross the line. */
export function finishRace(s: Season, r: Race): number {
  const res = results(r);
  res.forEach((k, pos) => (s.points[k]! += POINTS[pos]!));
  const pos = res.indexOf(0);
  s.money += PRIZE[pos]!;
  if (pos === 0) s.wins++;
  s.race++;
  if (s.race >= RACES) s.phase = 'done';
  return pos;
}
