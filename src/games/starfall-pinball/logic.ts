/**
 * Starfall Pinball: a single table with flippers, slingshots, pop bumpers, drop
 * targets, rollover lanes, a multiplier and multiball. Pure rules and physics.
 */

export const W = 360;
export const H = 640;
export const R = 8;
export const BALLS = 3;
const G = 1000;
const MAXV = 1900;
export const LANE_X = 341;
export const PLUNGE_Y = 606;
export const FLIP_LEN = 58;
export const FLIPPERS = [
  { x: 92, y: 562, rest: 0.5, up: -0.42, dir: 1 },
  { x: 250, y: 562, rest: Math.PI - 0.5, up: Math.PI + 0.42, dir: -1 },
];

// x0, y0, x1, y1, bounce, kick, tag
export type Seg = [number, number, number, number, number, number, number];
export const WALL = 0;
export const SLING = 1;
const segs: Seg[] = [];
const wall = (pts: number[], e = 0.45, kick = 0, tag = WALL) => {
  for (let i = 0; i + 3 < pts.length; i += 2) segs.push([pts[i]!, pts[i + 1]!, pts[i + 2]!, pts[i + 3]!, e, kick, tag]);
};
// The outer shell with a rounded top, and the plunger lane on the right.
const arc: number[] = [];
for (let k = 0; k <= 16; k++) {
  const a = Math.PI + (k / 16) * Math.PI;
  arc.push(176 + Math.cos(a) * 166, 190 + Math.sin(a) * 150);
}
wall([10, 660, 10, 420, 22, 360, 10, 300, 10, 190, ...arc.slice(2), 352, 640]);
wall([330, 640, 330, 220]);
// Kickers on the side walls turn balls falling down the walls back toward the inlanes.
wall([330, 420, 318, 360, 330, 300], 0.5, 160);
// Inlane guides down to the flippers; outside them the outlanes drain.
wall([34, 396, 34, 470, 88, 548]);
wall([308, 396, 308, 470, 254, 548]);
// Slingshots sit flush on the guides; their inner faces kick.
wall([34, 420, 76, 531], 0.4, 420, SLING);
wall([308, 420, 266, 531], 0.4, 420, SLING);
// A short guide near the top-left orbit.
wall([60, 180, 74, 230]);
export const SEGS = segs;

export const BUMPERS: [number, number, number][] = [
  [126, 210, 20],
  [222, 200, 20],
  [174, 272, 20],
];
export const TARGETS: [number, number][] = [
  [262, 318],
  [262, 344],
  [262, 370],
  [262, 396],
];
export const LANES: [number, number][] = [
  [128, 122],
  [176, 112],
  [224, 122],
];
export const STAR: [number, number, number] = [96, 330, 13];

/** `ro` is the rollover lane the ball is in, so a lane only counts on entry. */
export interface Ball { x: number; y: number; vx: number; vy: number; lane: boolean; ro?: number }
export interface Table {
  balls: Ball[];
  left: number;
  score: number;
  mult: number;
  lanes: boolean[];
  targets: boolean[];
  flip: number[];
  flipV: number[];
  held: boolean[];
  plunge: number;
  save: number;
  jackpot: boolean;
  banks: number;
  next: number;
  phase: 'play' | 'over';
}

export type Ev = { t: 'bump' | 'sling' | 'target' | 'bank' | 'lane' | 'lanes' | 'star' | 'jackpot' | 'drain' | 'saved' | 'extra' | 'flip' | 'wall'; x: number; y: number };

export const createTable = (): Table => ({
  balls: [{ x: LANE_X, y: PLUNGE_Y, vx: 0, vy: 0, lane: true }],
  left: BALLS - 1,
  score: 0,
  mult: 1,
  lanes: [false, false, false],
  targets: [true, true, true, true],
  flip: FLIPPERS.map((f) => f.rest),
  flipV: [0, 0],
  held: [false, false],
  plunge: 0,
  save: 0,
  jackpot: false,
  banks: 0,
  next: 100000,
  phase: 'play',
});

const add = (t: Table, n: number, ev: Ev[], x: number, y: number) => {
  t.score += n * t.mult;
  if (t.score >= t.next) {
    t.next = t.next * 2 + 100000;
    t.left++;
    ev.push({ t: 'extra', x, y });
  }
};

/** Release the plunger with the charge built so far (0..1). */
export function launch(t: Table): boolean {
  const b = t.balls.find((q) => q.lane && q.y > PLUNGE_Y - 20 && Math.abs(q.vy) < 30);
  if (!b) return false;
  b.vy = -(1050 + t.plunge * 800);
  t.plunge = 0;
  t.save = Math.max(t.save, 9);
  return true;
}

function collideSeg(b: Ball, s: Seg, ev: Ev[], t: Table, surf = { vx: 0, vy: 0 }, rad = R): boolean {
  const [x0, y0, x1, y1, e, kick, tag] = s;
  const sx = x1 - x0;
  const sy = y1 - y0;
  const len2 = sx * sx + sy * sy;
  const u = Math.max(0, Math.min(1, ((b.x - x0) * sx + (b.y - y0) * sy) / len2));
  const cx = x0 + sx * u;
  const cy = y0 + sy * u;
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= rad || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  b.x = cx + nx * rad;
  b.y = cy + ny * rad;
  const rvx = b.vx - surf.vx;
  const rvy = b.vy - surf.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    b.vx -= (1 + e) * vn * nx;
    b.vy -= (1 + e) * vn * ny;
    if (kick && -vn > 60) {
      b.vx += nx * kick;
      b.vy += ny * kick;
      if (tag === SLING) {
        add(t, 30, ev, b.x, b.y);
        ev.push({ t: 'sling', x: b.x, y: b.y });
      }
    } else if (-vn > 250) ev.push({ t: 'wall', x: b.x, y: b.y });
  }
  return true;
}

/** Advance the table by dt; held flippers are in t.held. */
export function step(t: Table, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (t.phase !== 'play') return ev;
  t.save = Math.max(0, t.save - dt);
  const n = 12;
  const d = dt / n;
  for (let k = 0; k < n; k++) {
    // Flippers swing fast up, a little slower down.
    FLIPPERS.forEach((f, i) => {
      const goal = t.held[i] ? f.up : f.rest;
      const sp = (t.held[i] ? 26 : 16) * d;
      const prev = t.flip[i]!;
      const diff = goal - prev;
      t.flip[i] = Math.abs(diff) < sp ? goal : prev + Math.sign(diff) * sp;
      t.flipV[i] = (t.flip[i]! - prev) / d;
    });
    for (const b of t.balls) {
      b.vy += G * d;
      const s = Math.hypot(b.vx, b.vy);
      if (s > MAXV) {
        b.vx *= MAXV / s;
        b.vy *= MAXV / s;
      }
      b.x += b.vx * d;
      b.y += b.vy * d;
      if (b.lane) {
        // In the plunger lane until it clears the gate.
        b.x = LANE_X;
        b.vx = 0;
        if (b.y > PLUNGE_Y) {
          b.y = PLUNGE_Y;
          b.vy = 0;
        }
        if (b.y < 205) {
          b.lane = false;
          b.vx = -200;
        }
        continue;
      }
      for (const s of SEGS) collideSeg(b, s, ev, t);
      // A ball that rolls back into the plunger lane drops to the plunger.
      if (b.x > 331 && b.y > 200 && b.vy > 0) {
        b.lane = true;
        continue;
      }
      FLIPPERS.forEach((f, i) => {
        const a = t.flip[i]!;
        const ex = f.x + Math.cos(a) * FLIP_LEN;
        const ey = f.y + Math.sin(a) * FLIP_LEN;
        // Surface speed at the contact point: omega × r.
        const u = Math.max(0, Math.min(1, ((b.x - f.x) * (ex - f.x) + (b.y - f.y) * (ey - f.y)) / (FLIP_LEN * FLIP_LEN)));
        const rr = u * FLIP_LEN;
        const w = t.flipV[i]!;
        const surf = { vx: -Math.sin(a) * w * rr, vy: Math.cos(a) * w * rr };
        if (collideSeg(b, [f.x, f.y, ex, ey, 0.25, 0, WALL], ev, t, surf, R + 5) && Math.abs(w) > 4) ev.push({ t: 'flip', x: b.x, y: b.y });
      });
      for (const [bx, by, br] of BUMPERS) {
        const dx = b.x - bx;
        const dy = b.y - by;
        const dd = Math.hypot(dx, dy);
        if (dd < br + R && dd > 0) {
          const nx = dx / dd;
          const ny = dy / dd;
          b.x = bx + nx * (br + R);
          b.y = by + ny * (br + R);
          const vn = b.vx * nx + b.vy * ny;
          b.vx += nx * (Math.max(0, -vn) + 520);
          b.vy += ny * (Math.max(0, -vn) + 520);
          add(t, 100, ev, bx, by);
          ev.push({ t: 'bump', x: bx, y: by });
        }
      }
      TARGETS.forEach(([tx, ty], i) => {
        if (!t.targets[i]) return;
        if (collideSeg(b, [tx, ty - 11, tx, ty + 11, 0.5, 0, WALL], ev, t)) {
          t.targets[i] = false;
          add(t, 250, ev, tx, ty);
          ev.push({ t: 'target', x: tx, y: ty });
          if (t.targets.every((x) => !x)) {
            add(t, 2000, ev, tx, ty);
            ev.push({ t: 'bank', x: tx, y: ty });
            t.targets = [true, true, true, true];
            // Every second bank starts multiball: another ball launches itself.
            t.banks++;
            if (t.banks % 2 === 0 && t.balls.length < 3) {
              t.balls.push({ x: LANE_X, y: PLUNGE_Y, vx: 0, vy: -1500, lane: true });
              t.jackpot = true;
              t.save = Math.max(t.save, 6);
            }
          }
        }
      });
      const ro = LANES.findIndex(([lx, ly]) => Math.hypot(b.x - lx, b.y - ly) < 14);
      const entered = ro >= 0 && ro !== b.ro;
      b.ro = ro;
      LANES.forEach(([lx, ly], i) => {
        if (entered && i === ro && !t.lanes[i]) {
          t.lanes[i] = true;
          add(t, 200, ev, lx, ly);
          ev.push({ t: 'lane', x: lx, y: ly });
          if (t.lanes.every(Boolean)) {
            t.lanes = [false, false, false];
            t.mult = Math.min(5, t.mult + 1);
            ev.push({ t: 'lanes', x: lx, y: ly });
          }
        }
      });
      const [sx, sy, sr] = STAR;
      const sd = Math.hypot(b.x - sx, b.y - sy);
      if (sd < sr + R && sd > 0) {
        const nx = (b.x - sx) / sd;
        const ny = (b.y - sy) / sd;
        b.x = sx + nx * (sr + R);
        b.y = sy + ny * (sr + R);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 1.6 * vn * nx;
          b.vy -= 1.6 * vn * ny;
          if (t.jackpot && t.balls.length > 1) {
            add(t, 5000, ev, sx, sy);
            ev.push({ t: 'jackpot', x: sx, y: sy });
          } else {
            add(t, 500, ev, sx, sy);
            ev.push({ t: 'star', x: sx, y: sy });
          }
        }
      }
    }
    // Drains.
    for (let i = t.balls.length - 1; i >= 0; i--) {
      const b = t.balls[i]!;
      if (b.y < H + 20) continue;
      if (t.save > 0) {
        t.balls[i] = { x: LANE_X, y: PLUNGE_Y, vx: 0, vy: -1400, lane: true };
        ev.push({ t: 'saved', x: b.x, y: H });
        continue;
      }
      t.balls.splice(i, 1);
      if (t.balls.length <= 1) t.jackpot = false;
      if (!t.balls.length) {
        ev.push({ t: 'drain', x: b.x, y: H });
        t.mult = 1;
        if (t.left > 0) {
          t.left--;
          t.balls.push({ x: LANE_X, y: PLUNGE_Y, vx: 0, vy: 0, lane: true });
        } else {
          t.phase = 'over';
          return ev;
        }
      }
    }
  }
  return ev;
}
