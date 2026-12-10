/**
 * Echowing: a bat finds its way up out of pitch-black caves by sonar. The world is a winding vertical tunnel
 * (rows every ROW px going up, y negative), with rock pillars, moths to eat and owls that wake when you ping
 * near them. You can only see what your echoes reveal.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const ROW = 20;
export const BAT_R = 9;
export const CAVERNS = 24;
export const HEARTS = 3;
export const HEAL_EVERY = 6;
export const PING_SPEED = 520;
export const PING_MAX = 480;
export const PING_CD = 0.7;
/** Hitting rock slower than this is a harmless brush. */
export const CRASH = 85;
export const FADE = 320;

export interface Row {
  l: number;
  r: number;
}
export interface Pillar {
  x: number;
  y: number;
  r: number;
}
export interface Moth {
  x: number;
  y: number;
  ph: number;
  got: boolean;
}
export interface Owl {
  x: number;
  y: number;
  hx: number; // perch
  hy: number;
  awake: number; // seconds left awake
  vx: number;
  vy: number;
}
export interface Drip {
  x: number;
  y0: number;
  y: number;
  v: number;
  wait: number;
}
export interface Cave {
  rows: Row[];
  pillars: Pillar[];
  moths: Moth[];
  owls: Owl[];
  drips: Drip[];
  height: number; // px; exit at y = -height
}
export interface Ping {
  x: number;
  y: number;
  r: number;
}
export interface Run {
  cavern: number;
  cave: Cave;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hearts: number;
  hurt: number; // invulnerable seconds
  cd: number;
  pings: Ping[];
  t: number;
  eaten: number;
  over: 'won' | 'lost' | null;
  pingsUsed: number;
}
export interface Career {
  seed: number;
  diff: Difficulty;
  stars: number[];
  unlocked: number;
  best: number[]; // best time per cavern (0 = none)
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const DIFF = { easy: 0.8, normal: 1, hard: 1.2 };

/** Cave systems: each a group of six caverns. */
export const SYSTEMS = 4;
export const systemOf = (i: number) => Math.floor(i / 6);

/** Build cavern i. Deterministic, so every player flies the same caves. */
export function makeCave(i: number, diff: Difficulty): Cave {
  const s = { seed: 7919 * (i + 1) + 31 };
  const k = i / (CAVERNS - 1);
  const d = DIFF[diff];
  const n = Math.round(220 + i * 11);
  const rows: Row[] = [];
  let c = W / 2;
  let vc = 0;
  let w = 220;
  let chamber = 0;
  const minW = Math.max(62, 120 - k * 50 * d);
  for (let j = 0; j < n; j++) {
    if (j < 8 || j > n - 8) {
      rows.push({ l: W / 2 - 110, r: W / 2 + 110 });
      continue;
    }
    vc += (rand(s) - 0.5) * (6 + k * 6);
    vc *= 0.9;
    c += vc;
    if (chamber > 0) {
      chamber--;
      w += (300 - w) * 0.25;
    } else {
      if (rand(s) < 0.025) chamber = 10 + Math.floor(rand(s) * 8);
      const target = minW + rand(s) * (90 - k * 30);
      w += (target - w) * 0.15;
    }
    const half = Math.max(minW, w) / 2;
    c = Math.max(14 + half, Math.min(W - 14 - half, c));
    // Jagged rock edges.
    const jag = () => (rand(s) - 0.5) * 8;
    rows.push({ l: c - half + jag(), r: c + half + jag() });
  }
  const height = (n - 1) * ROW;
  const pillars: Pillar[] = [];
  const moths: Moth[] = [];
  const owls: Owl[] = [];
  const drips: Drip[] = [];
  for (let j = 12; j < n - 12; j++) {
    const row = rows[j]!;
    const width = row.r - row.l;
    const y = -j * ROW;
    if (width > 170 && rand(s) < 0.07 + k * 0.08) {
      // Leave a gap of at least 60 px on the wider side.
      const r = 14 + rand(s) * (16 + k * 10);
      const x = row.l + r + 64 + rand(s) * Math.max(1, width - 2 * r - 128);
      if (!pillars.some((p) => Math.abs(p.y - y) < 90)) pillars.push({ x, y, r });
    }
    if (rand(s) < 0.06) moths.push({ x: row.l + 26 + rand(s) * Math.max(1, width - 52), y, ph: rand(s) * 6, got: false });
    if (width > 200 && i >= 3 && rand(s) < 0.015 + k * 0.03 && !owls.some((o) => Math.abs(o.hy - y) < 400)) {
      const ox = rand(s) < 0.5 ? row.l + 18 : row.r - 18;
      owls.push({ x: ox, y, hx: ox, hy: y, awake: 0, vx: 0, vy: 0 });
    }
    if (i >= 1 && rand(s) < 0.01 + k * 0.022) drips.push({ x: row.l + 20 + rand(s) * Math.max(1, width - 40), y0: y - 140, y: y - 140, v: 0, wait: rand(s) * 3 });
  }
  return { rows, pillars, moths, owls, drips, height };
}

export function newRun(c: Career, cavern: number): Run {
  const cave = makeCave(cavern, c.diff);
  return { cavern, cave, x: W / 2, y: -3 * ROW, vx: 0, vy: 0, hearts: HEARTS, hurt: 0, cd: 0, pings: [], t: 0, eaten: 0, over: null, pingsUsed: 0 };
}

/** Cave walls at height y (interpolated). */
export function wallsAt(cave: Cave, y: number): Row {
  const f = -y / ROW;
  const j = Math.max(0, Math.min(cave.rows.length - 1, Math.floor(f)));
  const a = cave.rows[j]!;
  const b = cave.rows[Math.min(cave.rows.length - 1, j + 1)]!;
  const u = Math.max(0, Math.min(1, f - j));
  return { l: a.l + (b.l - a.l) * u, r: a.r + (b.r - a.r) * u };
}

export function ping(r: Run): boolean {
  if (r.cd > 0 || r.over) return false;
  r.cd = PING_CD;
  r.pings.push({ x: r.x, y: r.y, r: 0 });
  r.pingsUsed++;
  // Owls within earshot wake up.
  for (const o of r.cave.owls) if (Math.hypot(o.x - r.x, o.y - r.y) < 300 && o.awake <= 0) o.awake = 4.5;
  return true;
}

export type Ev = 'brush' | 'bump' | 'moth' | 'owl' | 'drip' | 'won' | 'lost' | 'wake' | 'heal';

/** ax, ay: steering in -1..1. */
export function step(r: Run, ax: number, ay: number, dt: number, diff: Difficulty): Ev[] {
  const ev: Ev[] = [];
  if (r.over) return ev;
  r.t += dt;
  r.cd = Math.max(0, r.cd - dt);
  r.hurt = Math.max(0, r.hurt - dt);
  const acc = 900;
  r.vx += ax * acc * dt;
  r.vy += ay * acc * dt;
  const drag = Math.max(0, 1 - 3.2 * dt);
  r.vx *= drag;
  r.vy *= drag;
  const sp = Math.hypot(r.vx, r.vy);
  const max = 230;
  if (sp > max) {
    r.vx *= max / sp;
    r.vy *= max / sp;
  }
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  r.y = Math.min(r.y, -ROW);
  const hit = () => {
    if (r.hurt > 0) return;
    r.hearts--;
    r.hurt = 1.4;
    ev.push('bump');
    if (r.hearts <= 0) {
      r.over = 'lost';
      ev.push('lost');
    }
  };
  // Walls push back.
  const wl = wallsAt(r.cave, r.y);
  if (r.x - BAT_R < wl.l) {
    r.x = wl.l + BAT_R;
    if (-r.vx > CRASH) hit();
    else ev.push('brush');
    r.vx = Math.abs(r.vx) * 0.5;
  } else if (r.x + BAT_R > wl.r) {
    r.x = wl.r - BAT_R;
    if (r.vx > CRASH) hit();
    else ev.push('brush');
    r.vx = -Math.abs(r.vx) * 0.5;
  }
  for (const p of r.cave.pillars) {
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < p.r + BAT_R) {
      const nx = (r.x - p.x) / (d || 1);
      const ny = (r.y - p.y) / (d || 1);
      r.x = p.x + nx * (p.r + BAT_R);
      r.y = p.y + ny * (p.r + BAT_R);
      const into = -(r.vx * nx + r.vy * ny);
      if (into > CRASH) hit();
      else ev.push('brush');
      if (into > 0) {
        r.vx += nx * into * 1.1;
        r.vy += ny * into * 1.1;
      }
    }
  }
  for (const m of r.cave.moths) {
    if (m.got) continue;
    m.ph += dt;
    if (Math.hypot(r.x - m.x, r.y - (m.y + Math.sin(m.ph * 2) * 6)) < BAT_R + 10) {
      m.got = true;
      r.eaten++;
      ev.push('moth');
      // Every few moths mends a heart.
      if (r.eaten % HEAL_EVERY === 0 && r.hearts < HEARTS) {
        r.hearts++;
        ev.push('heal');
      }
    }
  }
  const d = DIFF[diff];
  for (const o of r.cave.owls) {
    if (o.awake > 0) {
      o.awake -= dt;
      const dx = r.x - o.x;
      const dy = r.y - o.y;
      const dist = Math.hypot(dx, dy) || 1;
      o.vx += (dx / dist) * 420 * d * dt;
      o.vy += (dy / dist) * 420 * d * dt;
      const os = Math.hypot(o.vx, o.vy);
      const omax = 150 * d;
      if (os > omax) {
        o.vx *= omax / os;
        o.vy *= omax / os;
      }
      if (o.awake <= 0) ev.push('wake');
    } else {
      // Glide back to the perch.
      o.vx = (o.hx - o.x) * 1.5;
      o.vy = (o.hy - o.y) * 1.5;
    }
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    if (o.awake > 0 && Math.hypot(r.x - o.x, r.y - o.y) < BAT_R + 14) {
      hit();
      o.awake = 0;
      ev.push('owl');
    }
  }
  for (const dr of r.cave.drips) {
    if (dr.wait > 0) {
      dr.wait -= dt;
      continue;
    }
    dr.v += 600 * dt;
    dr.y += dr.v * dt;
    if (dr.y > dr.y0 + 280) {
      dr.y = dr.y0;
      dr.v = 0;
      dr.wait = 1.5 + ((dr.x * 13) % 2);
    }
    if (Math.abs(r.x - dr.x) < BAT_R + 3 && Math.abs(r.y - dr.y) < BAT_R + 6) {
      hit();
      ev.push('drip');
    }
  }
  for (const p of r.pings) p.r += PING_SPEED * dt;
  r.pings = r.pings.filter((p) => p.r < PING_MAX + FADE);
  if (r.y < -r.cave.height + ROW * 4) {
    r.over = 'won';
    ev.push('won');
  }
  return ev;
}

export const mothsIn = (r: Run) => r.cave.moths.length;
/** Stars: reach the exit; eat half the moths; eat them all without losing a heart. */
export const starsFor = (r: Run) => (r.over !== 'won' ? 0 : 1 + (r.eaten >= mothsIn(r) / 2 ? 1 : 0) + (r.eaten >= mothsIn(r) && r.hearts === HEARTS ? 1 : 0));

export function newCareer(seed: number, diff: Difficulty): Career {
  return { seed, diff, stars: Array(CAVERNS).fill(0), unlocked: 0, best: Array(CAVERNS).fill(0) };
}
export function settle(c: Career, r: Run) {
  const st = starsFor(r);
  c.stars[r.cavern] = Math.max(c.stars[r.cavern]!, st);
  if (st > 0) {
    c.unlocked = Math.max(c.unlocked, Math.min(CAVERNS - 1, r.cavern + 1));
    c.best[r.cavern] = c.best[r.cavern] ? Math.min(c.best[r.cavern]!, r.t) : r.t;
  }
  return st;
}
export const score = (c: Career) => c.stars.reduce((a, s) => a + s, 0) * 100;
