/**
 * Kiteline: fly a kite on a real tether. The kite feels lift across the apparent wind and drag along it, gravity
 * pulls it down and the line holds it at a fixed distance when taut. Pulling reels the line in, which adds airspeed;
 * holding locks the spool; letting go pays line out whenever the pull is strong, which bleeds off strain. Lulls need reeling, gusts need
 * slack, and you steer the kite through ribbons while birds cross the sky.
 */
export const ANCHOR = { x: 34, y: 600 };
export const MIN_L = 70;
export const MAX_L = 320;
export const G = 100;
export const WIND = 95; // px/s at wind 1
export const KL = 0.034;
export const KD = 0.011;
export const DAMP = 0.6;
export const REEL = 50;
export const PAYOUT = 110;
export const T_FREE = 150; // tension below which the spool holds
export const T_MAX = 520; // tension above which the line strains
export const RIBBON_R = 26;
export const BIRD_R = 16;
export const DAY = 120;
export const KITES = 3;
export const RELAUNCH = 2;

export function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Event {
  t: number; // start
  len: number;
  to: number; // wind speed during the event
}
export interface DayDef {
  place: number;
  base: number;
  wobble: number;
  target: number;
  birds: number; // seconds between birds; 0 = none
  events: Event[];
}
export const DAYS = 12;
export const WARN = 2;

export function makeDay(i: number): DayDef {
  const r = rand(5101 * (i + 1) + 3);
  const events: Event[] = [];
  const n = 3 + Math.floor(i * 0.8);
  for (let k = 0; k < n; k++) {
    const t = 12 + ((k + r() * 0.6) / n) * (DAY - 24);
    const gust = r() < 0.5 + (k % 2 ? 0.1 : -0.1);
    events.push({ t, len: gust ? 4 + r() * (2 + i * 0.25) : 3 + r() * (1.5 + i * 0.15), to: gust ? 1.35 + r() * (0.1 + i * 0.02) : 0.55 - r() * Math.min(0.12, i * 0.012) });
  }
  return {
    place: i,
    base: 1 + (r() - 0.5) * 0.1,
    wobble: 0.06 + i * 0.012,
    target: 8 + Math.round(i * 0.75),
    birds: i < 2 ? 0 : Math.max(4, 11 - i * 0.6),
    events,
  };
}

/** The wind at time t, easing in and out of gusts and lulls. */
export function windAt(d: DayDef, t: number): number {
  let w = d.base + d.wobble * (Math.sin(t * 0.7) + 0.6 * Math.sin(t * 1.9 + 1));
  for (const e of d.events) {
    const u = t - e.t;
    if (u < 0 || u > e.len + 1) continue;
    const k = Math.min(1, u / 0.8, (e.len + 1 - u) / 1);
    w += (e.to - w) * Math.max(0, k);
  }
  return Math.max(0.1, w);
}
/** The next event about to start, for the warning flag. */
export function upcoming(d: DayDef, t: number): Event | null {
  return d.events.find((e) => e.t > t && e.t - t < WARN) ?? null;
}

export interface Ribbon {
  x: number;
  y: number;
  life: number;
  hue: number;
}
export interface Bird {
  x: number;
  y: number;
  vx: number;
  flap: number;
}
export interface Run {
  day: DayDef;
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  L: number;
  tension: number;
  strain: number;
  taut: boolean;
  down: number; // > 0 while relaunching
  kites: number;
  ribbons: number;
  list: Ribbon[];
  birds: Bird[];
  nextRibbon: number;
  nextBird: number;
  over: '' | 'done' | 'lost';
  rnd: () => number;
  lostWhy: '' | 'snap' | 'crash' | 'bird';
}

export function newRun(i: number): Run {
  const day = makeDay(i);
  const run: Run = {
    day,
    t: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    L: 160,
    tension: 0,
    strain: 0,
    taut: true,
    down: 0,
    kites: KITES,
    ribbons: 0,
    list: [],
    birds: [],
    nextRibbon: 2,
    nextBird: day.birds || 1e9,
    over: '',
    rnd: rand(911 * (i + 1)),
    lostWhy: '',
  };
  launch(run);
  return run;
}
function launch(r: Run) {
  r.L = 160;
  const a = 0.95;
  r.x = ANCHOR.x + Math.cos(a) * r.L;
  r.y = ANCHOR.y - Math.sin(a) * r.L;
  r.vx = 0;
  r.vy = 0;
  r.strain = 0;
  r.tension = 0;
}
function lose(r: Run, why: Run['lostWhy']) {
  r.kites--;
  r.lostWhy = why;
  r.down = RELAUNCH;
  if (r.kites <= 0) r.over = 'lost';
}

export interface Controls {
  line: -1 | 0 | 1; // -1 reels in, 0 locks the spool, 1 gives line under strong pull
  steer: number; // -1 climbs into the wind, +1 dives away
}
export interface StepOut {
  ribbon?: boolean;
  lost?: Run['lostWhy'];
}

/** Advance the flight by dt seconds. */
export function step(r: Run, c: Controls, dt: number): StepOut {
  const out: StepOut = {};
  if (r.over) return out;
  r.t += dt;
  if (r.t >= DAY) {
    r.over = r.ribbons >= r.day.target ? 'done' : 'lost';
    return out;
  }
  const w = windAt(r.day, r.t) * WIND;
  // Ribbons and birds live on regardless of the kite.
  r.nextRibbon -= dt;
  if (r.nextRibbon <= 0) {
    r.nextRibbon = 3.2 + r.rnd() * 1.6;
    const a = 0.45 + r.rnd() * 0.9;
    const d = 120 + r.rnd() * (MAX_L - 150);
    r.list.push({ x: ANCHOR.x + Math.cos(a) * d, y: ANCHOR.y - Math.sin(a) * d, life: 13, hue: Math.floor(r.rnd() * 360) });
  }
  for (const rb of r.list) {
    rb.life -= dt;
    rb.y += Math.sin(r.t * 2 + rb.hue) * 6 * dt;
  }
  r.list = r.list.filter((rb) => rb.life > 0);
  r.nextBird -= dt;
  if (r.nextBird <= 0) {
    r.nextBird = r.day.birds * (0.7 + r.rnd() * 0.6);
    const left = r.rnd() < 0.5;
    r.birds.push({ x: left ? -20 : 380, y: ANCHOR.y - 90 - r.rnd() * 220, vx: (left ? 1 : -1) * (60 + r.rnd() * 40), flap: r.rnd() * 6 });
  }
  for (const b of r.birds) {
    b.x += b.vx * dt;
    b.flap += dt * 9;
  }
  r.birds = r.birds.filter((b) => b.x > -40 && b.x < 400);

  if (r.down > 0) {
    r.down -= dt;
    if (r.down <= 0 && !r.over) launch(r);
    return out;
  }
  // Aerodynamics: lift across the apparent wind (turned by steering), drag along it.
  const ax = w - r.vx;
  const ay = -r.vy;
  const sp = Math.hypot(ax, ay) || 1;
  const ux = ax / sp;
  const uy = ay / sp;
  // Lift is the apparent wind turned 90° upward, then tilted by the steering.
  // Climbing steer fades out near the zenith, so the kite can't be flown over your head.
  const ang = Math.atan2(ANCHOR.y - r.y, r.x - ANCHOR.x);
  const climb = c.steer < 0 ? Math.max(0, Math.min(1, (1.55 - ang) / 0.3)) : 1;
  const tilt = c.steer * 0.9 * climb;
  let lx = uy;
  let ly = -ux;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  [lx, ly] = [lx * ct - ly * st, lx * st + ly * ct];
  // Past the zenith the kite luffs: its lift collapses and it falls back.
  const q = sp * sp;
  const luff = ang > 1.45 ? Math.max(0.1, 1 - (ang - 1.45) / 0.25) : 1;
  const fx = lx * KL * q * luff + ux * KD * q - r.vx * DAMP;
  const fy = ly * KL * q * luff + uy * KD * q + G - r.vy * DAMP;
  // Line: reel in while held; pay out under strong pull when let go.
  const dx = r.x - ANCHOR.x;
  const dy = r.y - ANCHOR.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;
  const outward = fx * nx + fy * ny;
  const vr = r.vx * nx + r.vy * ny;
  const vt2 = r.vx * r.vx + r.vy * r.vy - vr * vr;
  r.taut = dist >= r.L - 0.5;
  r.tension = r.taut ? Math.max(0, outward + vt2 / dist) : 0;
  const before = r.L;
  if (c.line < 0) r.L = Math.max(MIN_L, r.L - REEL * dt);
  else if (c.line > 0 && r.tension > T_FREE) r.L = Math.min(MAX_L, r.L + Math.min(PAYOUT, (r.tension - T_FREE) * 0.25) * dt);
  const rate = (r.L - before) / dt; // line speed: negative while reeling
  r.vx += fx * dt;
  r.vy += fy * dt;
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  // Constraint: hold the kite at the line's length, moving with the line.
  const ex = r.x - ANCHOR.x;
  const ey = r.y - ANCHOR.y;
  const d2 = Math.hypot(ex, ey) || 1;
  if (d2 > r.L) {
    const mx = ex / d2;
    const my = ey / d2;
    r.x = ANCHOR.x + mx * r.L;
    r.y = ANCHOR.y + my * r.L;
    const v = r.vx * mx + r.vy * my;
    if (v > rate) {
      r.vx -= (v - rate) * mx;
      r.vy -= (v - rate) * my;
    }
  }
  // Strain and snapping.
  if (r.tension > T_MAX) r.strain += Math.min(0.5, (r.tension - T_MAX) / T_MAX) * dt * 0.8;
  else r.strain = Math.max(0, r.strain - dt * 0.35);
  if (r.strain >= 1) {
    lose(r, 'snap');
    out.lost = 'snap';
    return out;
  }
  if (r.y >= ANCHOR.y - 6) {
    lose(r, 'crash');
    out.lost = 'crash';
    return out;
  }
  if (r.x > 356) {
    r.x = 356;
    r.vx = Math.min(0, r.vx);
  }
  if (r.x < 6) {
    r.x = 6;
    r.vx = Math.max(0, r.vx);
  }
  for (const b of r.birds)
    if (Math.hypot(b.x - r.x, b.y - r.y) < BIRD_R + 8) {
      b.y += 400; // it flees
      lose(r, 'bird');
      out.lost = 'bird';
      return out;
    }
  for (const rb of r.list)
    if (Math.hypot(rb.x - r.x, rb.y - r.y) < RIBBON_R) {
      rb.life = 0;
      r.ribbons++;
      out.ribbon = true;
    }
  return out;
}

export function starsFor(r: Run) {
  if (r.over !== 'done') return 0;
  const k = r.ribbons / r.day.target;
  return k >= 1.5 ? 3 : k >= 1.25 ? 2 : 1;
}

export interface Career {
  stars: number[];
  best: number[];
}
export const newCareer = (): Career => ({ stars: Array(DAYS).fill(0), best: Array(DAYS).fill(0) });
export const unlockedTo = (c: Career) => {
  const i = c.stars.findIndex((s) => s === 0);
  return i < 0 ? DAYS - 1 : i;
};
export const score = (c: Career) => c.stars.reduce((a, b) => a + b, 0) * 100 + c.best.reduce((a, b) => a + b, 0) * 10;
