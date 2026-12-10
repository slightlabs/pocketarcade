/**
 * Starsling: fling a probe from the launch pad through planets' gravity to the beacon, picking up crystals on the
 * way. Each level is generated around a launch the generator has flown itself: the beacon sits on that path and the
 * crystals are strung along it, so a three-star flight always exists. Neighbouring launches must also arrive, so the
 * solution is not knife-edge.
 */
import type { Difficulty } from '../shared/difficulty';

export const FW = 360;
export const FH = 560; // field height (y down)
export const PAD = { x: 180, y: 520 };
export const LEVELS = 40;
export const SECTOR = 10;
export const G = 260000; // gravity constant scale
export const DT = 1 / 120;
export const MAX_T = 14;
export const MAX_PULL = 110; // drag distance for full power
export const MAX_V = 420;

export interface Body {
  x: number;
  y: number;
  r: number;
  m: number; // mass (0 for asteroids)
  kind: 'planet' | 'moon' | 'hole' | 'rock';
  hue: number;
  ring: boolean;
  // Moons orbit a parent body.
  parent: number;
  orbit: number;
  phase: number;
  speed: number;
}
export interface Hole {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}
export interface Level {
  bodies: Body[];
  worms: Hole[];
  beacon: { x: number; y: number; r: number };
  crystals: { x: number; y: number }[];
  angle: number; // the generator's launch (for tests and the hint)
  power: number;
}
export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  boosts: number;
  got: boolean[];
  warpCd: number;
  trail: { x: number; y: number }[];
  state: 'fly' | 'crash' | 'lost' | 'home';
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const sector = (i: number) => Math.min(3, Math.floor(i / SECTOR));

/** Where a body is at time t (moons orbit). */
export function bodyPos(lv: Level, i: number, t: number): [number, number] {
  const b = lv.bodies[i]!;
  if (b.kind !== 'moon') return [b.x, b.y];
  const p = lv.bodies[b.parent]!;
  const a = b.phase + t * b.speed;
  return [p.x + Math.cos(a) * b.orbit, p.y + Math.sin(a) * b.orbit];
}

export function launchVel(angle: number, power: number): [number, number] {
  return [Math.cos(angle) * power * MAX_V, Math.sin(angle) * power * MAX_V];
}

export function newShot(lv: Level, angle: number, power: number, boosts: number): Shot {
  const [vx, vy] = launchVel(angle, power);
  return { x: PAD.x, y: PAD.y, vx, vy, t: 0, boosts, got: lv.crystals.map(() => false), warpCd: 0, trail: [], state: 'fly' };
}

export type Ev = 'crystal' | 'warp' | 'home' | 'crash' | 'lost' | 'boost';

/** Advance one fixed step. */
export function advance(lv: Level, s: Shot): Ev | null {
  if (s.state !== 'fly') return null;
  let ax = 0;
  let ay = 0;
  for (let i = 0; i < lv.bodies.length; i++) {
    const b = lv.bodies[i]!;
    const [bx, by] = bodyPos(lv, i, s.t);
    const dx = bx - s.x;
    const dy = by - s.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2);
    if (d < b.r + 3) {
      s.state = 'crash';
      return 'crash';
    }
    if (b.m > 0) {
      const f = (G * b.m) / Math.max(d2, 200) / d;
      ax += dx * f;
      ay += dy * f;
    }
  }
  s.vx += ax * DT;
  s.vy += ay * DT;
  s.x += s.vx * DT;
  s.y += s.vy * DT;
  s.t += DT;
  s.warpCd = Math.max(0, s.warpCd - DT);
  let ev: Ev | null = null;
  if (s.warpCd <= 0)
    for (const w of lv.worms) {
      if (Math.hypot(s.x - w.ax, s.y - w.ay) < 14) {
        s.x = w.bx;
        s.y = w.by;
        s.warpCd = 0.6;
        ev = 'warp';
      } else if (Math.hypot(s.x - w.bx, s.y - w.by) < 14) {
        s.x = w.ax;
        s.y = w.ay;
        s.warpCd = 0.6;
        ev = 'warp';
      }
    }
  lv.crystals.forEach((c, i) => {
    if (!s.got[i] && Math.hypot(s.x - c.x, s.y - c.y) < 13) {
      s.got[i] = true;
      ev = 'crystal';
    }
  });
  if (Math.hypot(s.x - lv.beacon.x, s.y - lv.beacon.y) < lv.beacon.r) {
    s.state = 'home';
    return 'home';
  }
  if (s.x < -160 || s.x > FW + 160 || s.y < -200 || s.y > FH + 160 || s.t > MAX_T) {
    s.state = 'lost';
    return 'lost';
  }
  return ev;
}

export function boost(s: Shot): boolean {
  if (s.state !== 'fly' || s.boosts <= 0) return false;
  const v = Math.hypot(s.vx, s.vy) || 1;
  s.vx += (s.vx / v) * 90;
  s.vy += (s.vy / v) * 90;
  s.boosts--;
  return true;
}

/** Fly a launch to the end (no boosts). */
export function fly(lv: Level, angle: number, power: number, keepTrail = false): Shot {
  const s = newShot(lv, angle, power, 0);
  let k = 0;
  while (s.state === 'fly') {
    advance(lv, s);
    if (keepTrail && k++ % 6 === 0) s.trail.push({ x: s.x, y: s.y });
  }
  return s;
}

/** Where a launch would go for the first `secs` seconds (the aiming preview). */
export function preview(lv: Level, angle: number, power: number, secs: number): { x: number; y: number }[] {
  const s = newShot(lv, angle, power, 0);
  const pts: { x: number; y: number }[] = [];
  let k = 0;
  while (s.state === 'fly' && s.t < secs) {
    advance(lv, s);
    if (k++ % 5 === 0) pts.push({ x: s.x, y: s.y });
  }
  return pts;
}

// ---- generation ---------------------------------------------------------

const PREVIEW = { easy: 1.1, normal: 0.75, hard: 0.5 };
export const previewSecs = (d: Difficulty) => PREVIEW[d];
export const boostsFor = (d: Difficulty) => (d === 'easy' ? 2 : 1);

function far(x: number, y: number, list: { x: number; y: number; r: number }[], gap: number) {
  return list.every((b) => Math.hypot(b.x - x, b.y - y) > b.r + gap);
}

export function generate(index: number, diff: Difficulty, seed = 4242): Level {
  const sec = sector(index);
  const k = index % SECTOR;
  for (let attempt = 0; attempt < 300; attempt++) {
    const s = { seed: (seed ^ Math.imul(index + 1, 0x9e3779b1) ^ Math.imul(attempt + 1, 0x85ebca6b)) | 0 };
    const bodies: Body[] = [];
    const placed: { x: number; y: number; r: number }[] = [{ x: PAD.x, y: PAD.y, r: 30 }];
    const nPlanets = 1 + Math.min(3, Math.floor((k + 2) / 3)) + (sec >= 2 ? 0 : 0);
    for (let i = 0; i < nPlanets; i++) {
      for (let tries = 0; tries < 40; tries++) {
        const r = 16 + rand(s) * 22;
        const x = 40 + rand(s) * (FW - 80);
        const y = 70 + rand(s) * (FH - 220);
        if (!far(x, y, placed, r + 34)) continue;
        bodies.push({ x, y, r, m: (r * r) / 500, kind: 'planet', hue: Math.floor(rand(s) * 360), ring: rand(s) < 0.3, parent: -1, orbit: 0, phase: 0, speed: 0 });
        placed.push({ x, y, r: r + (sec >= 1 ? 34 : 0) });
        break;
      }
    }
    if (!bodies.length) continue;
    if (sec >= 1) {
      const nm = 1 + (k >= 5 ? 1 : 0);
      for (let i = 0; i < nm && i < bodies.length; i++) {
        const p = bodies[i]!;
        bodies.push({ x: 0, y: 0, r: 6 + rand(s) * 4, m: 0.25, kind: 'moon', hue: 210, ring: false, parent: i, orbit: p.r + 24 + rand(s) * 10, phase: rand(s) * 6.28, speed: (rand(s) < 0.5 ? 1 : -1) * (0.7 + rand(s) * 0.6) });
      }
    }
    if (sec >= 2) {
      for (let tries = 0; tries < 40; tries++) {
        const x = 50 + rand(s) * (FW - 100);
        const y = 80 + rand(s) * (FH - 240);
        if (!far(x, y, placed, 60)) continue;
        bodies.push({ x, y, r: 9, m: 2.6, kind: 'hole', hue: 280, ring: false, parent: -1, orbit: 0, phase: 0, speed: 0 });
        placed.push({ x, y, r: 40 });
        break;
      }
      const rocks = 2 + Math.floor(rand(s) * 3);
      for (let i = 0; i < rocks; i++)
        for (let tries = 0; tries < 30; tries++) {
          const x = 30 + rand(s) * (FW - 60);
          const y = 60 + rand(s) * (FH - 200);
          const r = 6 + rand(s) * 7;
          if (!far(x, y, placed, r + 16)) continue;
          bodies.push({ x, y, r, m: 0, kind: 'rock', hue: 30, ring: false, parent: -1, orbit: 0, phase: rand(s) * 6, speed: 0 });
          placed.push({ x, y, r });
          break;
        }
    }
    const worms: Hole[] = [];
    if (sec >= 3) {
      for (let tries = 0; tries < 60 && !worms.length; tries++) {
        const ax = 40 + rand(s) * (FW - 80);
        const ay = 200 + rand(s) * (FH - 280);
        const bx = 40 + rand(s) * (FW - 80);
        const by = 50 + rand(s) * 160;
        if (Math.hypot(ax - bx, ay - by) < 180 || !far(ax, ay, placed, 26) || !far(bx, by, placed, 26)) continue;
        worms.push({ ax, ay, bx, by });
      }
    }
    const lv: Level = { bodies, worms, beacon: { x: 0, y: 0, r: diff === 'hard' ? 14 : diff === 'easy' ? 22 : 18 }, crystals: [], angle: 0, power: 0 };
    // Fly a fan of launches and keep the most interesting path.
    let best: { score: number; angle: number; power: number; pts: { x: number; y: number; t: number }[] } | null = null;
    for (let n = 0; n < 70; n++) {
      const angle = -Math.PI / 2 + (rand(s) - 0.5) * 2.4;
      const power = 0.45 + rand(s) * 0.55;
      const sh = newShot(lv, angle, power, 0);
      const pts: { x: number; y: number; t: number }[] = [];
      let turn = 0;
      let lastA = Math.atan2(sh.vy, sh.vx);
      let warped = false;
      let step = 0;
      while (sh.state === 'fly' && sh.t < 6) {
        const e = advance(lv, sh);
        if (e === 'warp') warped = true;
        if (step++ % 12 === 0) {
          pts.push({ x: sh.x, y: sh.y, t: sh.t });
          const a = Math.atan2(sh.vy, sh.vx);
          let da = a - lastA;
          while (da > Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          turn += Math.abs(da);
          lastA = a;
        }
      }
      // End point: the last on-screen point at least 1.4 s in, well inside the field.
      const inside = pts.filter((p) => p.t > 1.4 && p.x > 30 && p.x < FW - 30 && p.y > 30 && p.y < FH - 120 && far(p.x, p.y, placed.slice(1), 22));
      if (!inside.length) continue;
      const end = inside[inside.length - 1]!;
      const cut = pts.filter((p) => p.t <= end.t);
      // Must bend: a straight shot to the beacon should be well off course.
      const straight = Math.atan2(end.y - PAD.y, end.x - PAD.x);
      const off = Math.abs(((straight - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const sc = turn * 2 + off + end.t * 0.2 + (sec >= 3 && warped ? 3 : 0) - (sec >= 3 && !warped ? 2 : 0);
      if (off < 0.25 + sec * 0.05) continue;
      if (!best || sc > best.score) best = { score: sc, angle, power, pts: cut };
    }
    if (!best) continue;
    const end = best.pts[best.pts.length - 1]!;
    lv.beacon.x = end.x;
    lv.beacon.y = end.y;
    lv.angle = best.angle;
    lv.power = best.power;
    // Crystals strung along the path.
    const nc = index < 2 ? 1 : index < 6 ? 2 : 3;
    for (let i = 1; i <= nc; i++) {
      const p = best.pts[Math.floor((best.pts.length * i) / (nc + 1))]!;
      lv.crystals.push({ x: p.x, y: p.y });
    }
    // Robustness: the found launch and its neighbours must all arrive (and, for the found one, take every crystal).
    const main = fly(lv, best.angle, best.power);
    if (main.state !== 'home' || !main.got.every(Boolean)) continue;
    const tol = diff === 'easy' ? 0.012 : diff === 'hard' ? 0.006 : 0.009;
    let ok = 0;
    for (const [da, dp] of [
      [tol, 0],
      [-tol, 0],
      [0, tol * 1.5],
      [0, -tol * 1.5],
    ])
      if (fly(lv, best.angle + da!, best.power + dp!).state === 'home') ok++;
    if (ok < 3) continue;
    return lv;
  }
  // Fallback (never expected): a single planet and a beacon straight up.
  const lv: Level = { bodies: [], worms: [], beacon: { x: 180, y: 120, r: 20 }, crystals: [], angle: -Math.PI / 2, power: 0.8 };
  return lv;
}

// ---- progress -----------------------------------------------------------

export const starsFor = (got: number, total: number) => (got === total ? 3 : got > 0 ? 2 : 1);

export interface Progress {
  stars: number[];
}
export const newProgress = (): Progress => ({ stars: Array(LEVELS).fill(0) });
export const unlocked = (p: Progress, i: number) => i === 0 || p.stars[i - 1]! > 0;
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const score = (p: Progress) => totalStars(p) * 100 + p.stars.filter((x) => x > 0).length * 50;
