/**
 * Strikelane: a bowling league career. Top-down physics in metres: x across the lane (±HALF), y from the foul line
 * to the pin deck. The ball skids through the oil, then hooks; pins scatter and knock each other down.
 */
import type { Difficulty } from '../shared/difficulty';

export const HALF = 0.53;
export const HEAD = 18.29;
export const DECK = 19.4;
export const BALL_R = 0.109;
export const PIN_R = 0.061;
const SP = 0.3048;
export const SPOTS: [number, number][] = [];
for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) SPOTS.push([(k - r / 2) * SP, HEAD + r * SP * 0.866]);

export interface Pin {
  x: number;
  y: number;
  vx: number;
  vy: number;
  down: boolean;
  gone: boolean;
  tilt: number; // 0 standing → 1 flat (for drawing)
}
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  gutter: boolean;
}
export interface Venue {
  oil: number; // oil length (m)
  hook: number; // dry-lane hook strength
  rival: number; // rival skill 0..1
  prize: number[];
}
export const VENUES: Venue[] = [
  { oil: 11, hook: 1.1, rival: 0.05, prize: [150, 80, 40] },
  { oil: 12, hook: 1.0, rival: 0.15, prize: [220, 120, 60] },
  { oil: 9.5, hook: 1.35, rival: 0.25, prize: [300, 160, 80] },
  { oil: 13.5, hook: 0.85, rival: 0.35, prize: [420, 230, 110] },
  { oil: 10.5, hook: 1.25, rival: 0.45, prize: [560, 300, 150] },
  { oil: 12.5, hook: 1.1, rival: 0.55, prize: [800, 420, 200] },
];
export const ROUNDS = 3;
export type Stat = 'power' | 'hook' | 'aim';
export const STATS: Stat[] = ['power', 'hook', 'aim'];
export const STAT_MAX = 6;
export const statCost = (l: number) => Math.round(120 * 1.6 ** (l - 1));

export interface Throw {
  x: number; // start position across the lane
  angle: number; // radians, + to the right
  speed: number; // 0..1 of the bowler's range
  spin: number; // -1..1, + hooks right
}
export interface Frame {
  rolls: number[];
}
export interface Game {
  venue: number;
  round: number;
  frames: Frame[]; // ours
  rival: number[][]; // rival rolls per frame
  frame: number;
  roll: number; // 0,1 (2 in the tenth)
  pins: Pin[];
  ball: Ball | null;
  t: number;
  phase: 'aim' | 'roll' | 'settle' | 'done';
  standingBefore: number;
  last: number; // pins knocked by the last roll
  seed: number;
}
export interface Career {
  seed: number;
  diff: Difficulty;
  coins: number;
  stats: Record<Stat, number>;
  best: number[]; // per venue: 0 none, 1 out in R1, 2 R2, 3 final lost, 4 won
  unlocked: number;
  high: number;
  strikes: number;
  games: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (s: { seed: number }) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand(s)))) * Math.cos(2 * Math.PI * rand(s));
export const DIFF = { easy: -0.1, normal: 0, hard: 0.08 };

export function newCareer(seed: number, diff: Difficulty): Career {
  return { seed, diff, coins: 0, stats: { power: 1, hook: 1, aim: 1 }, best: VENUES.map(() => 0), unlocked: 0, high: 0, strikes: 0, games: 0 };
}
export function train(c: Career, k: Stat): boolean {
  const l = c.stats[k];
  if (l >= STAT_MAX || c.coins < statCost(l)) return false;
  c.coins -= statCost(l);
  c.stats[k]++;
  return true;
}
export const freshPins = (): Pin[] => SPOTS.map(([x, y]) => ({ x, y, vx: 0, vy: 0, down: false, gone: false, tilt: 0 }));

export function newGame(c: Career, venue: number, round: number): Game {
  const s = { seed: c.seed };
  rand(s);
  c.seed = s.seed;
  const g: Game = { venue, round, frames: Array.from({ length: 10 }, () => ({ rolls: [] })), rival: [], frame: 0, roll: 0, pins: freshPins(), ball: null, t: 0, phase: 'aim', standingBefore: 10, last: 0, seed: s.seed };
  g.rival = rivalGame(g, Math.min(0.95, VENUES[venue]!.rival + round * 0.05 + DIFF[c.diff]));
  return g;
}

/** Launch a throw, with the bowler's error. */
export function bowl(c: Career, g: Game, th: Throw) {
  if (g.phase !== 'aim') return;
  const s = { seed: g.seed };
  const err = 0.008 - c.stats.aim * 0.001;
  const speed = 6 + Math.max(0, Math.min(1, th.speed)) * (2 + c.stats.power * 0.35);
  const angle = th.angle + gauss(s) * err;
  g.seed = s.seed;
  g.ball = {
    x: Math.max(-HALF + BALL_R, Math.min(HALF - BALL_R, th.x)),
    y: 0,
    vx: Math.sin(angle) * speed,
    vy: Math.cos(angle) * speed,
    spin: Math.max(-1, Math.min(1, th.spin)) * (0.6 + c.stats.hook * 0.12),
    gutter: false,
  };
  g.phase = 'roll';
  g.t = 0;
  g.standingBefore = g.pins.filter((p) => !p.down).length;
}

function collide(ax: { x: number; y: number; vx: number; vy: number }, bx: { x: number; y: number; vx: number; vy: number }, r: number, ma: number, mb: number, e: number): boolean {
  const dx = bx.x - ax.x;
  const dy = bx.y - ax.y;
  const d = Math.hypot(dx, dy);
  if (d >= r || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  // Separate.
  const push = (r - d) / 2;
  ax.x -= nx * push;
  ax.y -= ny * push;
  bx.x += nx * push;
  bx.y += ny * push;
  const rv = (bx.vx - ax.vx) * nx + (bx.vy - ax.vy) * ny;
  if (rv > 0) return true;
  const j = (-(1 + e) * rv) / (1 / ma + 1 / mb);
  ax.vx -= (j * nx) / ma;
  ax.vy -= (j * ny) / ma;
  bx.vx += (j * nx) / mb;
  bx.vy += (j * ny) / mb;
  return true;
}

export type Ev = 'hit' | 'pin' | 'gutter' | 'end';

/** Advance the physics. Returns events for sound. */
export function step(c: Career, g: Game, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (g.phase !== 'roll' && g.phase !== 'settle') return ev;
  g.t += dt;
  const venue = VENUES[g.venue]!;
  const n = 6;
  const h = dt / n;
  const b = g.ball;
  for (let k = 0; k < n; k++) {
    if (b && b.y < DECK + 1) {
      if (!b.gutter) {
        // Hook: the ball grips once it leaves the oil.
        const grip = b.y > venue.oil ? venue.hook : 0.12;
        b.vx += b.spin * grip * 0.55 * h * 2;
        b.vy -= 0.08 * h;
      }
      b.x += b.vx * h;
      b.y += b.vy * h;
      if (!b.gutter && Math.abs(b.x) > HALF && b.y < HEAD - 0.4) {
        b.gutter = true;
        b.vx = 0;
        b.x = Math.sign(b.x) * (HALF + 0.09);
        ev.push('gutter');
      }
      if (!b.gutter)
        for (const p of g.pins) {
          if (p.gone) continue;
          if (collide(b, p, BALL_R + PIN_R * (1 + p.tilt), 7, 1.5, 0.75)) {
            if (!p.down) ev.push('hit');
            p.down = true;
          }
        }
    }
    for (const p of g.pins) {
      if (p.gone || (!p.down && p.vx === 0 && p.vy === 0)) continue;
      p.x += p.vx * h;
      p.y += p.vy * h;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 0) {
        const f = Math.max(0, 1 - 2.2 * h);
        p.vx *= f;
        p.vy *= f;
        if (sp < 0.03) p.vx = p.vy = 0;
      }
      if (p.down) p.tilt = Math.min(1, p.tilt + h * 6);
      if (Math.abs(p.x) > HALF + 0.15 || p.y > DECK + 0.4 || p.y < HEAD - 1.5) p.gone = true;
    }
    for (let i = 0; i < g.pins.length; i++)
      for (let j = i + 1; j < g.pins.length; j++) {
        const a = g.pins[i]!;
        const q = g.pins[j]!;
        if (a.gone || q.gone) continue;
        if (!a.down && !q.down) continue;
        // A tumbling pin sweeps a much wider area than its base.
        if (collide(a, q, PIN_R * (2 + (a.tilt + q.tilt) * 1.6), 1.5, 1.5, 0.6)) {
          const fast = Math.hypot(a.vx, a.vy) + Math.hypot(q.vx, q.vy) > 0.25;
          if (fast) {
            if (!a.down || !q.down) ev.push('pin');
            a.down = true;
            q.down = true;
          }
        }
      }
  }
  // A standing pin that got shoved hard enough also falls.
  for (const p of g.pins) if (!p.down && Math.hypot(p.vx, p.vy) > 0.2) p.down = true;
  const moving = g.pins.some((p) => !p.gone && Math.hypot(p.vx, p.vy) > 0.05);
  if (b && b.y > DECK + 0.5 && g.phase === 'roll') g.phase = 'settle';
  if ((g.phase === 'settle' && (!moving || g.t > 7)) || g.t > 9) {
    finishRoll(c, g);
    ev.push('end');
  }
  return ev;
}

export const standing = (g: Game) => g.pins.filter((p) => !p.down && !p.gone).length;

function finishRoll(c: Career, g: Game) {
  const knocked = g.standingBefore - standing(g);
  g.last = knocked;
  const f = g.frames[g.frame]!;
  f.rolls.push(knocked);
  g.ball = null;
  const tenth = g.frame === 9;
  const strike = knocked === 10 && g.standingBefore === 10;
  if (strike) c.strikes++;
  let next = false;
  let reset = false;
  if (!tenth) {
    if (strike || f.rolls.length === 2) next = true;
  } else {
    const [a = 0, b2 = 0] = f.rolls;
    if (f.rolls.length === 1) reset = a === 10;
    else if (f.rolls.length === 2) {
      if (a + b2 < 10) next = true;
      else reset = a === 10 ? b2 === 10 || standing(g) === 0 : true;
    } else next = true;
  }
  if (next) {
    g.frame++;
    g.roll = 0;
    g.pins = freshPins();
    if (g.frame >= 10) {
      g.phase = 'done';
      return;
    }
  } else {
    g.roll++;
    if (reset) g.pins = freshPins();
    else {
      g.pins = g.pins.filter((p) => !p.down && !p.gone);
      for (const p of g.pins) {
        p.vx = p.vy = 0;
      }
    }
  }
  g.phase = 'aim';
}

/** Standard ten-pin scoring. Returns running totals (null where not yet known). */
export function totals(frames: number[][]): (number | null)[] {
  const rolls = frames.flat();
  const out: (number | null)[] = [];
  let i = 0;
  let sum = 0;
  for (let f = 0; f < 10; f++) {
    const fr = frames[f] ?? [];
    if (!fr.length) {
      out.push(null);
      continue;
    }
    let val: number | null;
    if (f === 9) val = fr.length === 3 || (fr.length === 2 && fr[0]! + fr[1]! < 10) ? fr.reduce((a, x) => a + x, 0) : null;
    else if (fr[0] === 10) val = rolls[i + 1] !== undefined && rolls[i + 2] !== undefined ? 10 + rolls[i + 1]! + rolls[i + 2]! : null;
    else if (fr.length === 2 && fr[0]! + fr[1]! === 10) val = rolls[i + 2] !== undefined ? 10 + rolls[i + 2]! : null;
    else if (fr.length === 2) val = fr[0]! + fr[1]!;
    else val = null;
    i += fr.length;
    if (val === null) {
      out.push(null);
      for (let k = f + 1; k < 10; k++) out.push(null);
      return out;
    }
    sum += val;
    out.push(sum);
  }
  return out;
}
export const finalScore = (frames: number[][]) => {
  const t = totals(frames);
  let last = 0;
  for (const v of t) if (v !== null) last = v;
  return last;
};

/** A rival's whole game, rolled up front from their skill. */
export function rivalGame(g: Game, skill: number): number[][] {
  const s = { seed: g.seed ^ 0x9e3779b9 };
  const pStrike = 0.08 + skill * 0.5;
  const pSpare = 0.2 + skill * 0.6;
  const roll = (left: number) => Math.max(0, Math.min(left, Math.round(left - 1 - rand(s) * 5 * (1.2 - skill))));
  const frames: number[][] = [];
  for (let f = 0; f < 10; f++) {
    const fr: number[] = [];
    const first = rand(s) < pStrike ? 10 : roll(10);
    fr.push(first);
    if (f < 9) {
      if (first < 10) fr.push(rand(s) < pSpare ? 10 - first : roll(10 - first));
    } else {
      if (first === 10) {
        const b2 = rand(s) < pStrike ? 10 : roll(10);
        fr.push(b2);
        fr.push(b2 === 10 ? (rand(s) < pStrike ? 10 : roll(10)) : rand(s) < pSpare ? 10 - b2 : roll(10 - b2));
      } else {
        const b2 = rand(s) < pSpare ? 10 - first : roll(10 - first);
        fr.push(b2);
        if (first + b2 === 10) fr.push(rand(s) < pStrike ? 10 : roll(10));
      }
    }
    frames.push(fr);
  }
  return frames;
}

export const ourRolls = (g: Game) => g.frames.map((f) => f.rolls);
/** Rival rolls revealed up to the frame we are on. */
export const rivalSoFar = (g: Game) => g.rival.map((f, i) => (i < g.frame || g.phase === 'done' ? f : []));
export const won = (g: Game) => finalScore(ourRolls(g)) >= finalScore(g.rival);

export function settle(c: Career, g: Game) {
  const score = finalScore(ourRolls(g));
  c.games++;
  c.high = Math.max(c.high, score);
  const w = won(g);
  const done = !w || g.round === ROUNDS - 1;
  let coins: number;
  if (done) {
    const reached = w ? 4 : g.round + 1;
    const v = VENUES[g.venue]!;
    coins = w ? v.prize[0]! : g.round === 2 ? v.prize[1]! : g.round === 1 ? v.prize[2]! : 20;
    c.coins += coins;
    c.best[g.venue] = Math.max(c.best[g.venue]!, reached);
    if (reached >= 3 && g.venue + 1 < VENUES.length) c.unlocked = Math.max(c.unlocked, g.venue + 1);
  } else {
    coins = 30 + g.venue * 10;
    c.coins += coins;
  }
  return { score, won: w, next: w && g.round < ROUNDS - 1, coins, title: w && g.round === ROUNDS - 1 };
}

export const careerScore = (c: Career) => c.best.reduce((a, b) => a + [0, 50, 150, 400, 1000][b]!, 0) + c.high * 5 + c.strikes * 10;
