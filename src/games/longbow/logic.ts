/**
 * Longbow: an archery tournament career. Hold to draw (the bow sways, more so as you tire), aim off for the wind,
 * release at full draw. Six events of four ends; finish in the top two to move on. Prize money buys a steadier bow,
 * better arrows and longer breath. Target coordinates are in target radii (1 = edge of the outer ring), y up.
 */
import type { Difficulty } from '../shared/difficulty';

export const ARROWS = 3;
export const ENDS = 4;
export const RIVALS = 3;
export const FULL_DRAW = 0.9; // seconds to reach full draw
export const TIRE = 3.2; // seconds of full draw before the sway grows

export interface Event {
  dists: number[]; // metres per end
  wind: number; // max wind (m/s)
  moving: number; // target sway amplitude (radii), 0 = still
  rival: number; // rival skill: radial error sigma (radii)
  prize: number[]; // coins for 1st..4th
}
export const EVENTS: Event[] = [
  { dists: [18, 25, 30, 35], wind: 1.5, moving: 0, rival: 0.5, prize: [300, 180, 90, 40] },
  { dists: [25, 30, 40, 50], wind: 3, moving: 0, rival: 0.43, prize: [420, 250, 120, 50] },
  { dists: [25, 30, 35, 40], wind: 2.5, moving: 0.9, rival: 0.4, prize: [560, 330, 160, 70] },
  { dists: [30, 40, 50, 60], wind: 4, moving: 0, rival: 0.36, prize: [750, 440, 220, 90] },
  { dists: [30, 35, 40, 45], wind: 3, moving: 1.2, rival: 0.33, prize: [1000, 580, 290, 120] },
  { dists: [40, 50, 60, 70], wind: 5, moving: 0, rival: 0.3, prize: [1300, 760, 380, 160] },
  { dists: [40, 50, 60, 60], wind: 4.5, moving: 1.1, rival: 0.27, prize: [1700, 1000, 500, 200] },
  { dists: [50, 60, 70, 90], wind: 6, moving: 0, rival: 0.26, prize: [2400, 1400, 700, 300] },
];

export interface Gear {
  bow: number; // 1..5 steadier
  arrows: number; // 1..5 less wind drift
  breath: number; // 1..5 longer steadying
}
export const GEAR_MAX = 5;
export const gearCost = (k: keyof Gear, lvl: number) => Math.round({ bow: 260, arrows: 220, breath: 180 }[k] * 1.85 ** (lvl - 1));

export interface Hit {
  x: number;
  y: number;
  score: number; // 0..10
  x10: boolean;
}
export interface Match {
  event: number;
  end: number;
  arrow: number;
  wind: number; // m/s, + blows right
  hits: Hit[][]; // per end, ours
  rivals: number[][]; // [rival][end] end totals
  rivalHits: Hit[][]; // latest end per rival (for the scoreboard)
  aimX: number;
  aimY: number;
  draw: number; // seconds held
  drawing: boolean;
  breathT: number; // seconds of steadying left in this hold
  breath: number; // 0..1 meter
  t: number;
  flying: { x: number; y: number; t: number; dur: number } | null;
  last: Hit | null;
  phase: 'aim' | 'fly' | 'endScore' | 'done';
}
export interface Career {
  seed: number;
  diff: Difficulty;
  coins: number;
  gear: Gear;
  medals: number[]; // best place per event (0 = not yet), 1..4
  unlocked: number;
  total: number; // all arrows' points ever
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (s: { seed: number }) => {
  const u = Math.max(1e-9, rand(s));
  const v = rand(s);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

export const DIFF = {
  easy: { sway: 0.75, rival: 1.2, wind: 0.8 },
  normal: { sway: 1, rival: 1, wind: 1 },
  hard: { sway: 1.2, rival: 0.92, wind: 1.15 },
};

export function scoreAt(x: number, y: number): Hit {
  const r = Math.hypot(x, y);
  const score = r > 1 ? 0 : Math.min(10, 10 - Math.floor(r * 10));
  return { x, y, score, x10: r <= 0.05 };
}

export function newCareer(seed: number, diff: Difficulty): Career {
  return { seed, diff, coins: 0, gear: { bow: 1, arrows: 1, breath: 1 }, medals: EVENTS.map(() => 0), unlocked: 0, total: 0 };
}

export function newMatch(c: Career, event: number): Match {
  const m: Match = {
    event,
    end: 0,
    arrow: 0,
    wind: 0,
    hits: Array.from({ length: ENDS }, () => []),
    rivals: Array.from({ length: RIVALS }, () => []),
    rivalHits: Array.from({ length: RIVALS }, () => []),
    aimX: 0,
    aimY: 0,
    draw: 0,
    drawing: false,
    breathT: 0,
    breath: 1,
    t: 0,
    flying: null,
    last: null,
    phase: 'aim',
  };
  newWind(c, m);
  return m;
}

function newWind(c: Career, m: Match) {
  const s = { seed: c.seed };
  const ev = EVENTS[m.event]!;
  m.wind = Math.round((rand(s) * 2 - 1) * ev.wind * DIFF[c.diff].wind * 10) / 10;
  c.seed = s.seed;
}

export const dist = (m: Match) => EVENTS[m.event]!.dists[m.end]!;

/** How the bow wanders right now (target radii). */
export function sway(c: Career, m: Match): [number, number] {
  const d = dist(m);
  const steady = m.breathT > 0 ? 0.35 : 1;
  const tired = Math.max(0, m.draw - FULL_DRAW - TIRE) * 0.7;
  const amp = (0.17 + d * 0.0068) * (1.25 - c.gear.bow * 0.13) * DIFF[c.diff].sway * steady * (1 + tired) * (m.draw < FULL_DRAW ? 1.4 : 1);
  const t = m.t;
  return [amp * (Math.sin(t * 1.3) * 0.65 + Math.sin(t * 3.1 + 1) * 0.35), amp * (Math.sin(t * 1.7 + 2) * 0.55 + Math.cos(t * 2.6) * 0.45)];
}
/** Where the target centre is (moving targets swing side to side). */
export const targetX = (m: Match) => EVENTS[m.event]!.moving * Math.sin(m.t * 0.9);
export const flightTime = (m: Match) => dist(m) / 58;
/** Sideways wind drift in target radii. */
export const drift = (c: Career, m: Match) => m.wind * dist(m) * 0.0105 * (1.2 - c.gear.arrows * 0.1);

export function startDraw(m: Match) {
  if (m.phase !== 'aim' || m.drawing) return;
  m.drawing = true;
  m.draw = 0;
}
export function holdBreath(c: Career, m: Match): boolean {
  if (!m.drawing || m.breath < 0.34 || m.breathT > 0) return false;
  m.breathT = 1 + c.gear.breath * 0.35;
  m.breath -= 0.34;
  return true;
}

/** Release: the arrow flies to where the bow pointed, plus the wind, minus any shortfall in draw. */
export function release(c: Career, m: Match): boolean {
  if (m.phase !== 'aim' || !m.drawing) return false;
  m.drawing = false;
  if (m.draw < 0.2) return false; // a twitch, not a shot
  const [sx, sy] = sway(c, m);
  const s = { seed: c.seed };
  const under = Math.max(0, FULL_DRAW - m.draw) / FULL_DRAW;
  const err = 0.035 * (1.2 - c.gear.bow * 0.1);
  const fx = m.aimX + sx + drift(c, m) + gauss(s) * err;
  const fy = m.aimY + sy - under * 1.6 + gauss(s) * err;
  c.seed = s.seed;
  m.flying = { x: fx, y: fy, t: 0, dur: flightTime(m) };
  m.phase = 'fly';
  m.breathT = 0;
  return true;
}

export type Ev = 'hit' | 'end' | 'done';

export function step(c: Career, m: Match, dt: number): Ev[] {
  const ev: Ev[] = [];
  m.t += dt;
  if (m.drawing) m.draw += dt;
  m.breathT = Math.max(0, m.breathT - dt);
  if (!m.drawing) m.breath = Math.min(1, m.breath + dt * 0.12);
  if (m.phase === 'fly' && m.flying) {
    m.flying.t += dt;
    if (m.flying.t >= m.flying.dur) {
      // The target has moved on while the arrow flew.
      const h = scoreAt(m.flying.x - targetX(m), m.flying.y);
      m.hits[m.end]!.push(h);
      m.last = h;
      c.total += h.score;
      m.flying = null;
      m.arrow++;
      ev.push('hit');
      if (m.arrow >= ARROWS) {
        rivalsShoot(c, m);
        m.phase = 'endScore';
        ev.push('end');
      } else {
        m.phase = 'aim';
        newWind(c, m);
      }
    }
  }
  return ev;
}

function rivalsShoot(c: Career, m: Match) {
  const s = { seed: c.seed ^ (m.end * 977 + m.event * 131) };
  const ev = EVENTS[m.event]!;
  for (let r = 0; r < RIVALS; r++) {
    const sigma = ev.rival * DIFF[c.diff].rival * (1 + r * 0.12) * (0.75 + dist(m) / 160);
    const hits: Hit[] = [];
    for (let a = 0; a < ARROWS; a++) hits.push(scoreAt(gauss(s) * sigma * 0.7, gauss(s) * sigma * 0.7));
    m.rivals[r]![m.end] = hits.reduce((x, h) => x + h.score, 0);
    m.rivalHits[r] = hits;
  }
  c.seed = (c.seed + s.seed) | 0;
}

/** After looking at the end's scores: next end, or the result. */
export function nextEnd(c: Career, m: Match): Ev | null {
  if (m.phase !== 'endScore') return null;
  m.end++;
  m.arrow = 0;
  if (m.end >= ENDS) {
    m.phase = 'done';
    settle(c, m);
    return 'done';
  }
  m.phase = 'aim';
  m.aimX = 0;
  m.aimY = 0;
  newWind(c, m);
  return 'end';
}

export const ourTotal = (m: Match) => m.hits.reduce((a, e) => a + e.reduce((b, h) => b + h.score, 0), 0);
export const rivalTotal = (m: Match, r: number) => m.rivals[r]!.reduce((a, b) => a + (b ?? 0), 0);
/** 1-based place (ties go our way: the home crowd decides). */
export const place = (m: Match) => 1 + m.rivals.filter((_, r) => rivalTotal(m, r) > ourTotal(m)).length;

function settle(c: Career, m: Match) {
  const p = place(m);
  c.coins += EVENTS[m.event]!.prize[p - 1]!;
  const prev = c.medals[m.event]!;
  c.medals[m.event] = prev === 0 ? p : Math.min(prev, p);
  if (p <= 2 && m.event + 1 < EVENTS.length) c.unlocked = Math.max(c.unlocked, m.event + 1);
}

export function buyGear(c: Career, k: keyof Gear): boolean {
  const lvl = c.gear[k];
  if (lvl >= GEAR_MAX) return false;
  const cost = gearCost(k, lvl);
  if (c.coins < cost) return false;
  c.coins -= cost;
  c.gear[k]++;
  return true;
}

export const champion = (c: Career) => c.medals[EVENTS.length - 1] === 1;
export const score = (c: Career) => c.total * 10 + c.medals.reduce((a, p) => a + (p ? [0, 1000, 500, 200, 50][p]! : 0), 0);
