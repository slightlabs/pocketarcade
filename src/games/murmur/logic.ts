/**
 * Murmur: lead a starling flock north on its migration. Every bird flocks (separation, alignment, cohesion) and is
 * drawn to your lead point. Hawks take isolated birds but are confused by dense flocks; trees and cliffs split the
 * flock; storms gust and strike. Lone starlings along the way join you. The flock carries over from leg to leg.
 * World y decreases going north; the camera scrolls at SCROLL px/s.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const H = 640;
export const LEGS = 12;
export const START_BIRDS = 60;
export const MIN_BIRDS = 5;
export const SCROLL = 42;
const NEAR = 30;
const SEP = 14;
const MAX_SPEED = 135;
export const STRIKE_R = 22;

export interface Bird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  n: number; // neighbours last step
  ph: number; // wing phase
}
export interface Rock {
  x: number;
  y: number;
  r: number;
  kind: 0 | 1 | 2; // tree, pylon, cliff boulder
}
export interface Hawk {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mode: 'hunt' | 'flee';
  t: number;
  target: number; // index into birds, or -1
}
export interface Strike {
  x: number;
  y: number;
  t: number; // counts down; strikes at 0
}
export interface Loner {
  x: number;
  y: number;
  got: boolean;
}
export interface Leg {
  n: number;
  length: number; // px of northward flight
  rocks: Rock[];
  loners: Loner[];
  storms: { y0: number; y1: number; wind: number }[];
  hawkEvery: number;
}
export interface Flight {
  leg: Leg;
  birds: Bird[];
  hawks: Hawk[];
  strikes: Strike[];
  cam: number; // world y at the top of the screen
  t: number;
  tx: number; // lead point (screen coordinates)
  ty: number;
  nextHawk: number;
  nextStrike: number;
  start: number;
  lost: number;
  joined: number;
  over: 'won' | 'lost' | null;
  seed: number;
}
export interface Career {
  leg: number; // next leg to fly
  birds: number; // flock size at the start of that leg
  best: number; // most birds ever brought to the roost
  done: number; // completed migrations
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const DIFF = { easy: 0.75, normal: 1, hard: 1.25 };

export function makeLeg(n: number, diff: Difficulty): Leg {
  const s = { seed: 4243 * (n + 1) + 99 };
  const k = n / (LEGS - 1);
  const d = DIFF[diff];
  const length = 3200 + n * 260;
  const rocks: Rock[] = [];
  const loners: Loner[] = [];
  const storms: Leg['storms'] = [];
  // Obstacle rows with gaps, getting tighter.
  for (let y = -700; y > -length + 300; y -= 260 - k * 70 + rand(s) * 120) {
    const pattern = rand(s);
    if (pattern < 0.45) {
      // A line of trees or pylons with one or two gaps.
      const kind = rand(s) < 0.5 ? 0 : 1;
      const gapW = Math.max(70, (130 - k * 45) / d);
      const gap = 40 + rand(s) * (W - 80 - gapW);
      for (let x = 14; x < W; x += 34) if (x < gap || x > gap + gapW) rocks.push({ x, y: y + (rand(s) - 0.5) * 14, r: 12 + rand(s) * 5, kind });
    } else if (pattern < 0.8) {
      // A scatter of boulders.
      const m = 2 + Math.floor(rand(s) * (2 + k * 3));
      for (let i = 0; i < m; i++) {
        const b = { x: 30 + rand(s) * (W - 60), y: y + (rand(s) - 0.5) * 120, r: 14 + rand(s) * (10 + k * 10), kind: 2 as const };
        if (!rocks.some((q) => Math.hypot(q.x - b.x, q.y - b.y) < q.r + b.r + 40)) rocks.push(b);
      }
    } else if (n >= 2) {
      storms.push({ y0: y - 360, y1: y, wind: (rand(s) < 0.5 ? -1 : 1) * (40 + k * 50) * d });
    }
    if (rand(s) < 0.75) {
      const cx = 40 + rand(s) * (W - 80);
      const m = 2 + Math.floor(rand(s) * 4);
      for (let i = 0; i < m; i++) loners.push({ x: cx + (rand(s) - 0.5) * 50, y: y - 130 + (rand(s) - 0.5) * 40, got: false });
    }
  }
  return { n, length, rocks, loners, storms, hawkEvery: Math.max(3.2, (11 - k * 7) / d) };
}

export function newFlight(leg: Leg, count: number, seed: number): Flight {
  const s = { seed };
  const birds: Bird[] = [];
  for (let i = 0; i < count; i++) {
    const a = rand(s) * Math.PI * 2;
    const r = Math.sqrt(rand(s)) * 40;
    birds.push({ x: W / 2 + Math.cos(a) * r, y: -180 + Math.sin(a) * r, vx: 0, vy: -SCROLL, n: 0, ph: rand(s) * 6 });
  }
  return { leg, birds, hawks: [], strikes: [], cam: -H, t: 0, tx: W / 2, ty: 440, nextHawk: 6, nextStrike: 3, start: count, lost: 0, joined: 0, over: null, seed: s.seed };
}

export const windAt = (f: Flight, y: number) => {
  for (const st of f.leg.storms) if (y > st.y0 && y < st.y1) return st.wind;
  return 0;
};

export type Ev = 'join' | 'caught' | 'crash' | 'hawk' | 'confused' | 'strike' | 'warn' | 'won' | 'lost' | 'behind';

export function step(f: Flight, dt: number, diff: Difficulty): Ev[] {
  const ev: Ev[] = [];
  if (f.over) return ev;
  const s = { seed: f.seed };
  const d = DIFF[diff];
  f.t += dt;
  f.cam -= SCROLL * dt;
  const lx = f.tx;
  const ly = f.cam + f.ty;
  const B = f.birds;
  const n = B.length;
  // Flocking forces.
  for (let i = 0; i < n; i++) {
    const b = B[i]!;
    let cx = 0;
    let cy = 0;
    let ax = 0;
    let ay = 0;
    let sx = 0;
    let sy = 0;
    let k = 0;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const o = B[j]!;
      const dx = o.x - b.x;
      const dy = o.y - b.y;
      if (Math.abs(dx) > NEAR || Math.abs(dy) > NEAR) continue;
      const dd = dx * dx + dy * dy;
      if (dd > NEAR * NEAR) continue;
      k++;
      cx += o.x;
      cy += o.y;
      ax += o.vx;
      ay += o.vy;
      if (dd < SEP * SEP) {
        const inv = 1 / (Math.sqrt(dd) + 0.5);
        sx -= dx * inv;
        sy -= dy * inv;
      }
    }
    b.n = k;
    let fx = 0;
    let fy = 0;
    if (k) {
      fx += (cx / k - b.x) * 1.2 + (ax / k - b.vx) * 1.4 + sx * 55;
      fy += (cy / k - b.y) * 1.2 + (ay / k - b.vy) * 1.4 + sy * 55;
    }
    // Rocks ahead: head for the nearest open lane through that row.
    let block: Rock | null = null;
    for (const r of f.leg.rocks) {
      const dy = b.y - r.y; // > 0 when the rock is ahead (north)
      const inPath = b.vy > 0 ? dy > -r.r - 70 && dy < r.r + 110 : dy > -r.r && dy < r.r + 110;
      if (inPath && Math.abs(b.x - r.x) < r.r + 10 && (!block || Math.abs(dy) < Math.abs(b.y - block.y))) block = r;
    }
    if (block) {
      const row = f.leg.rocks.filter((r) => Math.abs(r.y - block!.y) < 40);
      let best = b.x;
      for (let k = 1; k <= 30; k++)
        for (const sgn of [Math.sign(lx - b.x) || 1, -(Math.sign(lx - b.x) || 1)]) {
          const x = b.x + sgn * k * 6;
          if (x < 8 || x > W - 8) continue;
          if (row.every((r) => Math.abs(r.x - x) > r.r + 9)) {
            best = x;
            k = 99;
            break;
          }
        }
      fx += Math.max(-900, Math.min(900, (best - b.x) * 22));
      if (b.y - block.y < block.r + 30) fy *= 0.4;
    }
    // Toward the lead point (less eagerly while finding a way around a rock).
    const lxv = lx - b.x;
    const lyv = ly - b.y;
    // Arrive rather than overshoot: steer toward a desired velocity that eases off near the lead point.
    const k2 = block ? 0.3 : 1;
    const dvx = Math.max(-120, Math.min(120, lxv * 2.2));
    const dvy = -SCROLL + Math.max(-120, Math.min(120, lyv * 2.2));
    fx += (dvx - b.vx) * 2.4 * k2;
    fy += (dvy - b.vy) * 2.4 * k2;
    // Soft walls at the screen edges.
    if (b.x < 16) fx += (16 - b.x) * 30;
    if (b.x > W - 16) fx -= (b.x - W + 16) * 30;
    b.vx += (fx + windAt(f, b.y)) * dt;
    b.vy += fy * dt;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) {
      b.vx *= MAX_SPEED / sp;
      b.vy *= MAX_SPEED / sp;
    }
    b.x += b.vx * dt + windAt(f, b.y) * dt * 0.3;
    b.x = Math.max(2, Math.min(W - 2, b.x));
    b.y += b.vy * dt;
    b.ph += dt * (8 + (i % 5));
  }
  // Losses: rocks, falling behind, leaving the sides.
  const dead = new Set<number>();
  B.forEach((b, i) => {
    if (f.leg.rocks.some((r) => Math.hypot(b.x - r.x, b.y - r.y) < r.r * 0.7)) {
      dead.add(i);
      ev.push('crash');
    } else if (b.y > f.cam + H + 30) {
      dead.add(i);
      ev.push('behind');
    }
  });
  // Lone starlings join when the flock passes close.
  for (const l of f.leg.loners) {
    if (l.got) continue;
    if (l.y > f.cam + H + 40) {
      l.got = true; // passed by
      continue;
    }
    if (B.some((b) => Math.abs(b.x - l.x) < 26 && Math.abs(b.y - l.y) < 26)) {
      l.got = true;
      B.push({ x: l.x, y: l.y, vx: 0, vy: -SCROLL, n: 0, ph: rand(s) * 6 });
      f.joined++;
      ev.push('join');
    }
  }
  // Hawks.
  f.nextHawk -= dt;
  if (f.nextHawk <= 0 && f.leg.n >= 1) {
    f.nextHawk = f.leg.hawkEvery * (0.7 + rand(s) * 0.6);
    const left = rand(s) < 0.5;
    f.hawks.push({ x: left ? -20 : W + 20, y: f.cam + 80 + rand(s) * 300, vx: 0, vy: 0, mode: 'hunt', t: 0, target: -1 });
    ev.push('hawk');
  }
  for (const h of f.hawks) {
    h.t += dt;
    if (h.mode === 'hunt') {
      // Pick the most isolated bird in reach.
      if (h.target < 0 || h.target >= B.length || dead.has(h.target) || h.t % 1.5 < dt) {
        let best = -1;
        let bs = Infinity;
        B.forEach((b, i) => {
          if (dead.has(i)) return;
          const sc = b.n * 40 + Math.hypot(b.x - h.x, b.y - h.y) * 0.3;
          if (sc < bs) {
            bs = sc;
            best = i;
          }
        });
        h.target = best;
      }
      const tb = B[h.target];
      if (tb) {
        const dx = tb.x - h.x;
        const dy = tb.y - h.y;
        const dist = Math.hypot(dx, dy) || 1;
        const sp = (150 + Math.min(1, h.t / 3) * 40) * d;
        h.vx += ((dx / dist) * sp - h.vx) * Math.min(1, dt * 2.5);
        h.vy += ((dy / dist) * sp - h.vy) * Math.min(1, dt * 2.5);
        // A dense swirl confuses the hawk.
        let crowd = 0;
        for (const b of B) if (Math.abs(b.x - h.x) < 24 && Math.abs(b.y - h.y) < 24) crowd++;
        if (crowd >= 7) {
          h.mode = 'flee';
          h.t = 0;
          ev.push('confused');
        } else if (dist < 7) {
          dead.add(h.target);
          ev.push('caught');
          h.mode = 'flee';
          h.t = 0;
        }
      }
      if (h.t > 14) h.mode = 'flee';
    } else {
      h.vx += (Math.sign(h.x - W / 2 || 1) * 200 - h.vx) * dt;
      h.vy += (-120 - h.vy) * dt;
    }
    h.x += h.vx * dt;
    h.y += h.vy * dt;
  }
  f.hawks = f.hawks.filter((h) => h.mode === 'hunt' || (h.x > -60 && h.x < W + 60 && h.y > f.cam - 60));
  // Lightning in storms: a warning ring, then a strike.
  const storm = f.leg.storms.find((st) => f.cam + H / 2 > st.y0 && f.cam + H / 2 < st.y1);
  if (storm) {
    f.nextStrike -= dt;
    if (f.nextStrike <= 0) {
      f.nextStrike = (2.4 + rand(s) * 2) / d;
      // Aim near the flock so it has to dodge.
      const b = B[Math.floor(rand(s) * B.length)];
      if (b) {
        f.strikes.push({ x: b.x + (rand(s) - 0.5) * 60, y: b.y - 60 - rand(s) * 50, t: 1.7 });
        ev.push('warn');
      }
    }
  }
  for (const st of f.strikes) {
    st.t -= dt;
    if (st.t <= 0 && st.t > -dt) {
      B.forEach((b, i) => {
        if (Math.hypot(b.x - st.x, b.y - st.y) < STRIKE_R) dead.add(i);
      });
      ev.push('strike');
    }
  }
  f.strikes = f.strikes.filter((st) => st.t > -0.4);
  if (dead.size) {
    f.birds = B.filter((_, i) => !dead.has(i));
    f.lost += dead.size;
    for (const h of f.hawks) h.target = -1;
  }
  f.seed = s.seed;
  if (f.birds.length < MIN_BIRDS) {
    f.over = 'lost';
    ev.push('lost');
  } else if (f.cam < -f.leg.length - H) {
    f.over = 'won';
    ev.push('won');
  }
  return ev;
}

export const progress = (f: Flight) => Math.min(1, (-f.cam - H) / f.leg.length);
export const starsFor = (f: Flight) => (f.over !== 'won' ? 0 : f.birds.length >= f.start ? 3 : f.birds.length >= f.start * 0.75 ? 2 : 1);

export const newCareer = (): Career => ({ leg: 0, birds: START_BIRDS, best: 0, done: 0 });
/** After a leg: carry the flock on, or start over from the first leg if it fell apart. */
export function settle(c: Career, f: Flight) {
  if (f.over === 'won') {
    if (c.leg + 1 >= LEGS) {
      c.best = Math.max(c.best, f.birds.length);
      c.done++;
      c.leg = 0;
      c.birds = START_BIRDS;
    } else {
      c.leg++;
      c.birds = f.birds.length;
    }
  }
}
export const score = (c: Career) => c.best * 10 + c.done * 500 + c.leg * 40;
