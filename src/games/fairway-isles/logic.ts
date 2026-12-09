/**
 * Fairway Isles: an eighteen-hole minigolf tour. Pure rules and ball physics,
 * no DOM; the round is plain JSON so it saves after every stroke.
 */

export const CW = 360;
export const CH = 560;
export const BALL = 6;
export const CUP = 9;
export const MAX_SHOT = 820;
export const MAX_STROKES = 10;

/** x, y, w, h */
type Rect = [number, number, number, number];
/** x, y, r */
type Circle = [number, number, number];
export interface Hole {
  par: number;
  poly: number[];
  tee: [number, number];
  cup: [number, number];
  walls?: Rect[];
  bump?: Circle[];
  water?: Rect[];
  sand?: Circle[];
  /** x, y, r, push (positive pushes away, negative pulls in) */
  hills?: [number, number, number, number][];
  /** x, y, half-length, turn speed */
  mills?: [number, number, number, number][];
  /** x from, x to, y, w, h, speed */
  slides?: [number, number, number, number, number, number][];
}

const R = (x0: number, y0: number, x1: number, y1: number) => [x0, y0, x1, y0, x1, y1, x0, y1];

export const HOLES: Hole[] = [
  // Meadow.
  { par: 2, poly: R(70, 40, 290, 520), tee: [180, 470], cup: [180, 100] },
  { par: 3, poly: [40, 60, 320, 60, 320, 210, 170, 210, 170, 520, 40, 520], tee: [105, 470], cup: [270, 125] },
  { par: 2, poly: R(50, 40, 310, 520), tee: [180, 480], cup: [180, 90], bump: [[125, 300, 18], [235, 300, 18], [180, 200, 18]] },
  { par: 3, poly: R(50, 40, 310, 520), tee: [180, 480], cup: [180, 95], hills: [[180, 300, 80, 260]], walls: [[50, 190, 70, 18], [240, 190, 70, 18]] },
  { par: 4, poly: R(40, 40, 320, 520), tee: [80, 480], cup: [90, 85], walls: [[40, 380, 200, 18], [120, 255, 200, 18], [40, 135, 200, 18]] },
  { par: 3, poly: R(40, 40, 320, 520), tee: [180, 480], cup: [180, 90], walls: [[40, 240, 100, 40], [220, 240, 100, 40]], mills: [[180, 260, 70, 1.6]] },
  // Cove.
  { par: 3, poly: R(30, 40, 330, 520), tee: [180, 480], cup: [180, 100], water: [[30, 210, 125, 90], [205, 210, 125, 90]] },
  { par: 3, poly: R(40, 40, 320, 520), tee: [100, 480], cup: [250, 90], sand: [[130, 300, 48], [240, 230, 48], [175, 140, 34]] },
  { par: 4, poly: [40, 60, 320, 60, 320, 520, 210, 520, 210, 170, 150, 170, 150, 520, 40, 520], tee: [95, 480], cup: [265, 475], water: [[242, 300, 40, 44]] },
  { par: 2, poly: R(30, 40, 330, 520), tee: [180, 480], cup: [180, 125], hills: [[180, 125, 95, -320]], water: [[30, 200, 70, 200], [260, 200, 70, 200]], sand: [[180, 300, 30]] },
  { par: 3, poly: [40, 520, 160, 520, 320, 200, 320, 50, 200, 50, 40, 370], tee: [100, 480], cup: [262, 100], bump: [[180, 280, 16], [140, 360, 14]], sand: [[230, 170, 26]] },
  { par: 3, poly: R(40, 40, 320, 520), tee: [180, 480], cup: [180, 90], slides: [[40, 200, 300, 120, 24, 0.9], [160, 320, 180, 120, 24, 1.3]], sand: [[100, 400, 30]] },
  // Crystal caves.
  { par: 3, poly: R(40, 40, 320, 520), tee: [180, 485], cup: [180, 80], bump: [[100, 380, 16], [180, 330, 16], [260, 380, 16], [140, 240, 16], [220, 240, 16], [180, 160, 16]] },
  { par: 3, poly: R(60, 40, 300, 520), tee: [180, 485], cup: [180, 80], mills: [[180, 360, 80, -1.4], [180, 190, 80, 2]] },
  { par: 4, poly: [40, 40, 320, 40, 320, 300, 120, 300, 120, 400, 320, 400, 320, 520, 40, 520, 40, 220, 240, 220, 240, 120, 40, 120], tee: [280, 465], cup: [80, 80] },
  { par: 3, poly: R(40, 40, 320, 520), tee: [180, 485], cup: [180, 85], hills: [[110, 380, 60, 240], [250, 300, 60, 240], [120, 200, 60, 240], [180, 85, 60, -200]] },
  { par: 3, poly: R(30, 40, 330, 520), tee: [180, 485], cup: [180, 85], water: [[30, 150, 130, 260], [200, 150, 130, 260]], bump: [[180, 280, 10]] },
  { par: 4, poly: R(40, 40, 320, 520), tee: [80, 485], cup: [270, 80], mills: [[180, 300, 75, 1.8]], bump: [[90, 180, 16], [270, 420, 16]], water: [[220, 140, 100, 50]], walls: [[40, 300, 70, 18], [250, 300, 70, 18]] },
];
export const COURSES = 3;

export interface Ball { x: number; y: number; vx: number; vy: number }
export interface Round {
  hole: number;
  cards: number[];
  strokes: number;
  ball: Ball;
  last: [number, number];
  t: number;
  phase: 'aim' | 'roll' | 'sunk' | 'done';
}

export const createRound = (): Round => {
  const h = HOLES[0]!;
  return { hole: 0, cards: [], strokes: 0, ball: { x: h.tee[0], y: h.tee[1], vx: 0, vy: 0 }, last: [...h.tee], t: 0, phase: 'aim' };
};

export const total = (r: Round) => r.cards.reduce((a, b) => a + b, 0);
export const parSoFar = (r: Round) => r.cards.reduce((a, _, i) => a + HOLES[i]!.par, 0);
export const score = (r: Round) =>
  r.cards.reduce((a, s, i) => a + Math.max(0, HOLES[i]!.par + 4 - s) * 100 + (s === 1 ? 500 : 0), 0);

export function shoot(r: Round, angle: number, power: number): boolean {
  if (r.phase !== 'aim') return false;
  const p = Math.max(0.05, Math.min(1, power)) * MAX_SHOT;
  r.ball.vx = Math.cos(angle) * p;
  r.ball.vy = Math.sin(angle) * p;
  r.last = [r.ball.x, r.ball.y];
  r.strokes++;
  r.phase = 'roll';
  return true;
}

/** Every wall edge at time t, as x0, y0, x1, y1, bounce. */
export function segments(h: Hole, t: number): number[][] {
  const out: number[][] = [];
  const p = h.poly;
  for (let i = 0; i < p.length; i += 2) out.push([p[i]!, p[i + 1]!, p[(i + 2) % p.length]!, p[(i + 3) % p.length]!, 0.72]);
  const box = (x: number, y: number, w: number, hh: number, e: number) => {
    out.push([x, y, x + w, y, e], [x + w, y, x + w, y + hh, e], [x + w, y + hh, x, y + hh, e], [x, y + hh, x, y, e]);
  };
  for (const [x, y, w, hh] of h.walls ?? []) box(x, y, w, hh, 0.72);
  for (const m of h.mills ?? []) {
    const a = t * m[3]!;
    out.push([m[0]! - Math.cos(a) * m[2]!, m[1]! - Math.sin(a) * m[2]!, m[0]! + Math.cos(a) * m[2]!, m[1]! + Math.sin(a) * m[2]!, 1]);
  }
  for (const sl of h.slides ?? []) box(slideX(sl, t), sl[2]!, sl[3]!, sl[4]!, 0.8);
  return out;
}
export const slideX = (sl: number[], t: number) => sl[0]! + ((sl[1]! - sl[0]!) * (1 - Math.cos(t * sl[5]!))) / 2;

export const inRect = (x: number, y: number, [rx, ry, w, h]: Rect) => x >= rx && x <= rx + w && y >= ry && y <= ry + h;
export const onSand = (h: Hole, x: number, y: number) => (h.sand ?? []).some(([sx, sy, sr]) => (x - sx) ** 2 + (y - sy) ** 2 < sr * sr);

export type StepEv = 'wall' | 'bump' | 'water' | 'sunk' | 'lip' | 'stop' | null;

/** Advance the ball by dt seconds. */
export function step(r: Round, dt: number): StepEv {
  const h = HOLES[r.hole]!;
  r.t += dt;
  if (r.phase !== 'roll') return null;
  const b = r.ball;
  const n = 8;
  let ev: StepEv = null;
  for (let k = 0; k < n; k++) {
    const d = dt / n;
    // Slopes.
    let fx = 0;
    let fy = 0;
    for (const [hx, hy, hr, push] of h.hills ?? []) {
      const dx = b.x - hx;
      const dy = b.y - hy;
      const dist = Math.hypot(dx, dy);
      if (dist < hr && dist > 0.5) {
        const f = push * (1 - dist / hr);
        fx += (dx / dist) * f;
        fy += (dy / dist) * f;
      }
    }
    b.vx += fx * d;
    b.vy += fy * d;
    const sp = Math.hypot(b.vx, b.vy);
    const sand = onSand(h, b.x, b.y);
    const dec = (sand ? 420 + sp * 2.6 : 55 + sp * 0.62) * d;
    if (sp > 0) {
      const k2 = Math.max(0, sp - dec) / sp;
      b.vx *= k2;
      b.vy *= k2;
    }
    b.x += b.vx * d;
    b.y += b.vy * d;
    // Walls.
    for (const [x0, y0, x1, y1, e] of segments(h, r.t)) {
      const sx = x1! - x0!;
      const sy = y1! - y0!;
      const len2 = sx * sx + sy * sy;
      const u = Math.max(0, Math.min(1, ((b.x - x0!) * sx + (b.y - y0!) * sy) / len2));
      const cx = x0! + sx * u;
      const cy = y0! + sy * u;
      const dx = b.x - cx;
      const dy = b.y - cy;
      const dd = Math.hypot(dx, dy);
      if (dd < BALL && dd > 0) {
        const nx = dx / dd;
        const ny = dy / dd;
        b.x = cx + nx * BALL;
        b.y = cy + ny * BALL;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= (1 + e!) * vn * nx;
          b.vy -= (1 + e!) * vn * ny;
          if (e === 1) {
            b.vx += nx * 90;
            b.vy += ny * 90;
          }
          if (-vn > 40) ev = 'wall';
        }
      }
    }
    for (const [bx, by, br] of h.bump ?? []) {
      const dx = b.x - bx;
      const dy = b.y - by;
      const dd = Math.hypot(dx, dy);
      if (dd < br + BALL && dd > 0) {
        const nx = dx / dd;
        const ny = dy / dd;
        b.x = bx + nx * (br + BALL);
        b.y = by + ny * (br + BALL);
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          b.vx -= 2.2 * vn * nx;
          b.vy -= 2.2 * vn * ny;
          ev = 'bump';
        }
      }
    }
    // Water: a penalty stroke and back to where you hit from.
    if ((h.water ?? []).some((w) => inRect(b.x, b.y, w))) {
      r.strokes++;
      b.x = r.last[0];
      b.y = r.last[1];
      b.vx = 0;
      b.vy = 0;
      r.phase = r.strokes >= MAX_STROKES ? 'sunk' : 'aim';
      if (r.phase === 'sunk') finishHole(r);
      return 'water';
    }
    // The cup.
    const cd = Math.hypot(b.x - h.cup[0], b.y - h.cup[1]);
    const s2 = Math.hypot(b.vx, b.vy);
    if (cd < CUP) {
      if (s2 < 250) {
        b.x = h.cup[0];
        b.y = h.cup[1];
        b.vx = 0;
        b.vy = 0;
        r.phase = 'sunk';
        finishHole(r);
        return 'sunk';
      }
      // Too fast: it lips out, slowed and turned.
      b.vx *= 0.7;
      b.vy *= 0.7;
      const t = b.vx;
      b.vx = b.vx * 0.94 - b.vy * 0.34;
      b.vy = t * 0.34 + b.vy * 0.94;
      ev = 'lip';
    } else if (cd < 22 && s2 < 120) {
      // Close and slow: the lip gathers it in.
      b.vx += ((h.cup[0] - b.x) / cd) * 200 * d;
      b.vy += ((h.cup[1] - b.y) / cd) * 200 * d;
    }
    if (s2 < 5 && Math.hypot(fx, fy) < 45) {
      b.vx = 0;
      b.vy = 0;
      if (r.strokes >= MAX_STROKES) {
        r.phase = 'sunk';
        finishHole(r);
      } else r.phase = 'aim';
      return 'stop';
    }
  }
  return ev;
}

function finishHole(r: Round): void {
  r.cards.push(Math.min(MAX_STROKES, r.strokes));
}

/** Tee up the next hole (after the sunk animation). */
export function nextHole(r: Round): void {
  if (r.phase !== 'sunk') return;
  if (r.hole >= HOLES.length - 1) {
    r.phase = 'done';
    return;
  }
  r.hole++;
  const h = HOLES[r.hole]!;
  r.strokes = 0;
  r.ball = { x: h.tee[0], y: h.tee[1], vx: 0, vy: 0 };
  r.last = [...h.tee];
  r.t = 0;
  r.phase = 'aim';
}

/** Words for a hole result: ace, eagle, birdie, par, bogey... */
export const NAMES = ['ace', 'eagle', 'birdie', 'par', 'bogey', 'double', 'over'] as const;
export function resultName(par: number, strokes: number): (typeof NAMES)[number] {
  if (strokes === 1) return 'ace';
  const d = strokes - par;
  return d <= -2 ? 'eagle' : d === -1 ? 'birdie' : d === 0 ? 'par' : d === 1 ? 'bogey' : d === 2 ? 'double' : 'over';
}
