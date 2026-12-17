import { createRng } from '../shared/math';
import { SPECS } from './levels';

/**
 * Tandem: two birds hold a stretchy rope, and a parcel rides in it. The rope
 * is weightless and elastic: below the line between the birds it can only
 * hold the parcel inside an ellipse (the birds are its foci, the rope's
 * length its size), so tilting rolls the parcel and pulling apart throws it.
 * Scenery stops the parcel; the birds fly in front of it, but not into storms.
 */
export const BW = 360;
export const BH = 556;
export const R = 11;
const GRAVITY = 700;
const PULL = 60;
const DAMP = 2.6;
export const BIRD_SPEED = 430;
export const BIRD_R = 14;
export const STRETCH = 1.65;
/** In a contest each bird keeps this far from the middle, so nobody can just sit on it. */
export const APART = 66;
const SUB = 4;

export interface Vec {
  x: number;
  y: number;
}
export interface Rect extends Vec {
  w: number;
  h: number;
}
export interface Mover extends Rect {
  dx: number;
  dy: number;
  period: number;
}
export interface Wind extends Rect {
  fx: number;
  fy: number;
}
export interface Ball extends Vec {
  vx: number;
  vy: number;
  /** Riding in the rope, rather than flying above it or fallen past it. */
  held: boolean;
}
export interface World {
  t: number;
  birds: [Vec, Vec];
  rope: number;
  ball: Ball;
  walls: Rect[];
  spikes: Rect[];
  storms: Rect[];
  movers: Mover[];
  winds: Wind[];
  gems: (Vec & { got: boolean })[];
  basket: Rect | null;
  /** How long the parcel has sat in the basket. */
  home: number;
  /** Each bird's side in a contest; null when both may go anywhere. */
  split: boolean;
  start: { birds: [Vec, Vec]; ball: Vec };
}
export type Event = 'gem' | 'lost' | 'home' | 'bump';

const within = (r: Rect, p: Vec, m = 0) => p.x > r.x - m && p.x < r.x + r.w + m && p.y > r.y - m && p.y < r.y + r.h + m;
export function moverAt(m: Mover, t: number): Rect & { vx: number; vy: number } {
  const a = (t / m.period) * Math.PI * 2;
  const s = (1 - Math.cos(a)) / 2;
  const v = (Math.sin(a) * Math.PI) / m.period;
  return { x: m.x + m.dx * s, y: m.y + m.dy * s, w: m.w, h: m.h, vx: m.dx * v, vy: m.dy * v };
}
export function respawn(w: World): void {
  w.birds = [{ ...w.start.birds[0] }, { ...w.start.birds[1] }];
  w.ball = { ...w.start.ball, vx: 0, vy: 0, held: true };
  w.home = 0;
}
export const BASKET_WALL = 6;
const basketWalls = (b: Rect): Rect[] => [
  { x: b.x, y: b.y, w: BASKET_WALL, h: b.h },
  { x: b.x + b.w - BASKET_WALL, y: b.y, w: BASKET_WALL, h: b.h },
  { x: b.x, y: b.y + b.h - BASKET_WALL, w: b.w, h: BASKET_WALL },
];

/** Move bird `k` towards a point: no faster than it flies, not into storms, and no further than the rope stretches. */
export function fly(w: World, k: 0 | 1, to: Vec, dt: number): void {
  const b = w.birds[k];
  const o = w.birds[1 - k]!;
  const d = Math.hypot(to.x - b.x, to.y - b.y);
  const s = d > BIRD_SPEED * dt ? (BIRD_SPEED * dt) / d : 1;
  const lo = w.split && k === 1 ? BW / 2 + APART : BIRD_R;
  const hi = w.split && k === 0 ? BW / 2 - APART : BW - BIRD_R;
  let x = Math.max(lo, Math.min(hi, b.x + (to.x - b.x) * s));
  let y = Math.max(BIRD_R, Math.min(BH - BIRD_R, b.y + (to.y - b.y) * s));
  const far = Math.hypot(x - o.x, y - o.y);
  const max = w.rope * STRETCH;
  if (far > max) {
    x = o.x + ((x - o.x) * max) / far;
    y = o.y + ((y - o.y) * max) / far;
  }
  // Slide along a storm's edge instead of sticking to it.
  if (!w.storms.some((r) => within(r, { x, y: b.y }, BIRD_R))) b.x = x;
  if (!w.storms.some((r) => within(r, { x: b.x, y }, BIRD_R))) b.y = y;
}

/** Height of the straight line between the birds at `x`, or null when `x` is not between them. */
function lineAt(w: World, x: number): number | null {
  const [a, b] = w.birds;
  const [l, r] = a.x <= b.x ? [a, b] : [b, a];
  if (x < l.x || x > r.x || r.x - l.x < 1) return null;
  return l.y + ((r.y - l.y) * (x - l.x)) / (r.x - l.x);
}

/** One tick of 1/60 s. */
export function step(w: World, dt = 1 / 60): Event[] {
  const out: Event[] = [];
  const b = w.ball;
  const h = dt / SUB;
  const fixed = w.basket ? [...w.walls, ...basketWalls(w.basket)] : w.walls;
  for (let n = 0; n < SUB; n++) {
    w.t += h;
    let ax = 0;
    let ay = GRAVITY;
    const foot = b.y + R;
    const before = lineAt(w, b.x);
    if (b.held) {
      const [p, q] = w.birds;
      const dp = Math.hypot(p.x - b.x, p.y - foot) || 1;
      const dq = Math.hypot(q.x - b.x, q.y - foot) || 1;
      const over = dp + dq - w.rope;
      if (over > w.rope * 1.1) b.held = false;
      else if (over > 0) {
        const ux = (p.x - b.x) / dp + (q.x - b.x) / dq;
        const uy = (p.y - foot) / dp + (q.y - foot) / dq;
        ax += PULL * over * ux;
        ay += PULL * over * uy;
        ax -= DAMP * b.vx;
        ay -= DAMP * b.vy;
      }
    }
    for (const z of w.winds) if (within(z, b)) {
      ax += z.fx;
      ay += z.fy;
    }
    b.vx += ax * h;
    b.vy += ay * h;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > 900) {
      b.vx *= 900 / speed;
      b.vy *= 900 / speed;
    }
    b.x += b.vx * h;
    b.y += b.vy * h;
    const collide = (r: Rect, vx = 0, vy = 0) => {
      const nx = Math.max(r.x, Math.min(r.x + r.w, b.x));
      const ny = Math.max(r.y, Math.min(r.y + r.h, b.y));
      let dx = b.x - nx;
      let dy = b.y - ny;
      let d = Math.hypot(dx, dy);
      if (d >= R) return;
      if (d === 0) {
        // Right inside: leave by the nearest side.
        const sides = [b.x - r.x, r.x + r.w - b.x, b.y - r.y, r.y + r.h - b.y];
        const k = sides.indexOf(Math.min(...sides));
        dx = k === 0 ? -1 : k === 1 ? 1 : 0;
        dy = k === 2 ? -1 : k === 3 ? 1 : 0;
        d = 1;
        b.x += dx * (sides[k]! + R);
        b.y += dy * (sides[k]! + R);
      } else {
        b.x = nx + (dx / d) * R;
        b.y = ny + (dy / d) * R;
      }
      const ux = dx / d;
      const uy = dy / d;
      const vn = (b.vx - vx) * ux + (b.vy - vy) * uy;
      if (vn < 0) {
        if (vn < -120) out.push('bump');
        b.vx -= 1.35 * vn * ux;
        b.vy -= 1.35 * vn * uy;
        // A little grip, so the parcel settles.
        const tx = -uy;
        const grip = Math.min(1, 3 * h);
        const vt = b.vx * tx + b.vy * ux;
        b.vx -= vt * tx * grip;
        b.vy -= vt * ux * grip;
      }
    };
    for (const r of fixed) collide(r);
    for (const m of w.movers) {
      const r = moverAt(m, w.t);
      collide(r, r.vx, r.vy);
    }
    if (b.x < R || b.x > BW - R) {
      b.x = Math.max(R, Math.min(BW - R, b.x));
      b.vx *= -0.5;
    }
    if (b.y < R) {
      b.y = R;
      b.vy = Math.abs(b.vy) * 0.4;
    }
    const after = lineAt(w, b.x);
    if (!b.held && before !== null && after !== null && foot <= before + 2 && b.y + R > after - 2 && b.vy > -60) b.held = true;
    else if (b.held && after !== null && b.y + R < after - 2 && b.vy < 0) b.held = false;
  }
  for (const g of w.gems) if (!g.got && Math.hypot(g.x - b.x, g.y - b.y) < R + 11) {
    g.got = true;
    out.push('gem');
  }
  if (b.y > BH + 30 || w.spikes.some((r) => within(r, b, R - 3))) out.push('lost');
  if (w.basket && within(w.basket, b) && b.y > w.basket.y + 8) {
    w.home += dt;
    if (w.home >= 0.4) out.push('home');
  } else w.home = 0;
  return out;
}

// ---- levels ---------------------------------------------------------------
export const WORLDS = 5;
export const PER_WORLD = 6;
export const LEVELS = SPECS.length;
export const ROPE = 110;

export function makeLevel(lv: number): World {
  const w: World = {
    t: 0, birds: [{ x: 0, y: 0 }, { x: 0, y: 0 }], rope: ROPE, ball: { x: 0, y: 0, vx: 0, vy: 0, held: true },
    walls: [], spikes: [], storms: [], movers: [], winds: [], gems: [], basket: null, home: 0, split: false,
    start: { birds: [{ x: 0, y: 0 }, { x: 0, y: 0 }], ball: { x: 0, y: 0 } },
  };
  for (const item of SPECS[lv]!.map.split(';')) {
    const [op, ...rest] = item.trim().split(/\s+/);
    const [x = 0, y = 0, a = 0, b = 0, c = 0, d = 0, e = 1] = rest.map(Number);
    const r = { x, y, w: a, h: b };
    if (op === 'w') w.walls.push(r);
    else if (op === 's') w.spikes.push(r);
    else if (op === 'n') w.storms.push(r);
    else if (op === 'm') w.movers.push({ ...r, dx: c, dy: d, period: e });
    else if (op === 'a') w.winds.push({ ...r, fx: c, fy: d });
    else if (op === 'g') w.gems.push({ x, y, got: false });
    else if (op === 'b') w.basket = { x: x - 32, y: y - 44, w: 64, h: 44 };
    else if (op === 'c') w.start = { ball: { x, y }, birds: [{ x: x - 43, y: y - 32 }, { x: x + 43, y: y - 32 }] };
  }
  respawn(w);
  return w;
}

/** Where the two birds should be at time `t` of a level's recorded flight, or null when it is over. */
export function autopilot(lv: number): (t: number) => [Vec, Vec] | null {
  const w = makeLevel(lv);
  const frames: { t: number; a: Vec; b: Vec }[] = [{ t: 0, a: w.start.birds[0], b: w.start.birds[1] }];
  for (const s of SPECS[lv]!.sol.split(';')) {
    const m = s.trim().split(/\s+/);
    const n = m.slice(1).map(Number);
    const last = frames.at(-1)!;
    const mid = { x: (last.a.x + last.b.x) / 2, y: (last.a.y + last.b.y) / 2 };
    if (m[0] === 'wait') frames.push({ ...last, t: last.t + n[0]! });
    else if (m[0] === 'to') {
      // Carry the parcel to (x, y), at a gentle 105 px/s unless told otherwise.
      const [x = 0, y = 0, speed = 105] = n;
      const d = Math.hypot(x - mid.x, y - 32 - mid.y);
      frames.push({ t: last.t + Math.max(0.2, d / speed), a: { x: x - 43, y: y - 32 }, b: { x: x + 43, y: y - 32 } });
    } else frames.push({ t: last.t + n[4]!, a: { x: n[0]!, y: n[1]! }, b: { x: n[2]!, y: n[3]! } });
  }
  return (t) => {
    const k = frames.findIndex((f) => f.t > t);
    if (k < 0) return t > frames.at(-1)!.t + 4 ? null : [frames.at(-1)!.a, frames.at(-1)!.b];
    const p = frames[k - 1]!;
    const q = frames[k]!;
    const u = (t - p.t) / (q.t - p.t);
    const mix = (m: Vec, n: Vec) => ({ x: m.x + (n.x - m.x) * u, y: m.y + (n.y - m.y) * u });
    return [mix(p.a, q.a), mix(p.b, q.b)];
  };
}
export function replay(lv: number, trace?: (w: World) => void): { done: boolean; secs: number; gems: number; world: World } {
  const w = makeLevel(lv);
  const pilot = autopilot(lv);
  for (let n = 0; ; n++) {
    const to = pilot(n / 60);
    const gems = w.gems.filter((g) => g.got).length;
    if (!to) return { done: false, secs: n / 60, gems, world: w };
    fly(w, 0, to[0], 1 / 60);
    fly(w, 1, to[1], 1 / 60);
    const ev = step(w);
    trace?.(w);
    if (ev.includes('lost')) return { done: false, secs: n / 60, gems, world: w };
    if (ev.includes('home')) return { done: true, secs: n / 60, gems, world: w };
  }
}
/** One star for the delivery, one for never dropping the parcel, one for every gem. */
export const starsFor = (drops: number, gems: number, all: number) => 1 + (drops === 0 ? 1 : 0) + (gems === all ? 1 : 0);

export interface Progress {
  stars: number[];
  current: number;
}
export const newProgress = (): Progress => ({ stars: Array.from({ length: LEVELS }, () => 0), current: 0 });
export const totalStars = (p: Progress) => p.stars.reduce((a, b) => a + b, 0);
export const unlocked = (p: Progress, lv: number) => lv % PER_WORLD === 0 || p.stars[lv]! > 0 || p.stars[lv - 1]! > 0;

// ---- contests: both birds still share one rope, but want different things ----
export const CONTESTS = ['stars', 'potato', 'goals', 'bells', 'zone'] as const;
export type Contest = (typeof CONTESTS)[number];
export const MATCH = 60;
export const TARGET: Record<Contest, number> = { stars: 7, potato: 5, goals: 5, bells: 5, zone: 12 };
export interface Match {
  kind: Contest;
  w: World;
  score: [number, number];
  left: number;
  /** A target for each player: a star, bell, goal or zone, by contest. */
  spots: [Vec, Vec];
  /** Bells rung so far, which decides the next post. */
  rung: [number, number];
  /** Who the breeze helps first. */
  lean: 1 | -1;
  gust: number;
  fuse: number;
  /** Pause before the parcel is live again. */
  hold: number;
  rng: () => number;
  winner: -1 | 0 | 1 | 2;
}
/** Player 1 wins a goal by pulling the parcel over the right-hand line, player 2 over the left. */
export const GOAL: [Rect, Rect] = [{ x: BW / 2 + 54, y: 0, w: 10, h: BH }, { x: BW / 2 - 64, y: 0, w: 10, h: BH }];
export const ZONE_R = 46;
/** A breeze that swings from side to side, so each player gets a turn to attack. */
export const GUST = 480;

/** Player 1's bells, on the rival's side; player 2's are mirrored. */
const POSTS: Vec[] = [{ x: 200, y: 370 }, { x: 215, y: 300 }, { x: 205, y: 410 }];

function place(m: Match, k: 0 | 1): void {
  const r = m.rng;
  if (m.kind === 'stars') {
    // Each player's stars are on their own side, always somewhere new.
    const x = 95 + r() * 70;
    let y = 260 + r() * 150;
    if (Math.abs(y - m.spots[k].y) < 45) y = y > 335 ? y - 70 : y + 70;
    m.spots[k] = { x: k === 0 ? x : BW - x, y };
  } else if (m.kind === 'bells') {
    const p = POSTS[m.rung[k]++ % POSTS.length]!;
    m.spots[k] = { x: k === 0 ? p.x : BW - p.x, y: p.y };
  }
}
export function newMatch(kind: Contest, seed: number): Match {
  const w = makeLevel(0);
  Object.assign(w, { walls: [], spikes: [], storms: [], movers: [], winds: [{ x: 0, y: 0, w: BW, h: BH, fx: 0, fy: 0 }], gems: [], basket: null, split: true, rope: 190 });
  w.start = { ball: { x: BW / 2, y: 330 }, birds: [{ x: 95, y: 290 }, { x: BW - 95, y: 290 }] };
  respawn(w);
  const m: Match = { kind, w, score: [0, 0], left: MATCH, spots: [{ x: 130, y: 300 }, { x: 230, y: 300 }], rung: [0, 0], lean: seed % 2 ? 1 : -1, gust: 0, fuse: 6, hold: 1, rng: createRng(seed), winner: -1 };
  if (kind !== 'zone') for (const k of [0, 1] as const) place(m, k);
  return m;
}
export type MatchEvent = { player: 0 | 1 } | 'lost';
export function stepMatch(m: Match, dt = 1 / 60): MatchEvent[] {
  if (m.winner >= 0) return [];
  const out: MatchEvent[] = [];
  const { w } = m;
  if (m.hold > 0) {
    m.hold -= dt;
    respawnBall(w);
    return out;
  }
  m.left = Math.max(0, m.left - dt);
  w.winds[0]!.fx = GUST * (m.kind === 'goals' ? 0.7 : m.kind === 'potato' ? 0.3 : 1) * Math.sin((m.gust / 9) * Math.PI * 2) * m.lean;
  m.gust += dt;
  const b = w.ball;
  const gain = (k: 0 | 1, n = 1) => {
    m.score[k] += n;
    out.push({ player: k });
  };
  const restart = () => {
    m.hold = 0.8;
    respawnBall(w);
  };
  if (step(w, dt).includes('lost')) {
    out.push('lost');
    restart();
    return out;
  }
  if (m.kind === 'stars' || m.kind === 'bells') {
    // Out of reach? They move on by themselves before long.
    m.fuse -= dt;
    if (m.fuse <= 0) {
      for (const k of [0, 1] as const) place(m, k);
      m.fuse = 6;
    }
    for (const k of [0, 1] as const) if (Math.hypot(m.spots[k].x - b.x, m.spots[k].y - b.y) < R + 15) {
      gain(k);
      place(m, k);
    }
  } else if (m.kind === 'goals') {
    for (const k of [0, 1] as const) if (k ? b.x < GOAL[k].x + GOAL[k].w : b.x > GOAL[k].x) {
      gain(k);
      // Start afresh, with the breeze behind whoever lost the point.
      respawn(w);
      restart();
      m.gust = 0;
      m.lean = k === 0 ? -1 : 1;
      break;
    }
  } else if (m.kind === 'potato') {
    m.fuse -= dt;
    if (m.fuse <= 0) {
      gain(b.x < BW / 2 ? 1 : 0);
      m.fuse = 4 + m.rng() * 4;
    }
  } else {
    const a = (MATCH - m.left) * 0.5;
    const x = Math.sin(a) * 62;
    const y = 290 + Math.sin(a * 1.7) * 90;
    m.spots = [{ x: BW / 2 + x, y }, { x: BW / 2 - x, y }];
    const d = m.spots.map((s) => Math.hypot(s.x - b.x, s.y - b.y)) as [number, number];
    const k = d[0] < d[1] ? 0 : 1;
    if (d[k] < ZONE_R && Math.abs(d[0] - d[1]) > 1) m.score[k] += dt;
  }
  const goal = TARGET[m.kind];
  const [p, q] = m.score;
  if (p >= goal || q >= goal || m.left <= 0) m.winner = Math.abs(p - q) < 0.05 ? 2 : p > q ? 0 : 1;
  return out;
}
function respawnBall(w: World): void {
  const [a, b] = w.birds;
  const x = (a.x + b.x) / 2;
  w.ball = { x, y: (a.y + b.y) / 2 + 24, vx: 0, vy: 0, held: true };
}
/** Where the parcel comes to rest with the birds at `p` and `q`: the lowest point the rope allows. */
export function rest(p: Vec, q: Vec, rope: number): Vec {
  const dx = q.x - p.x;
  const drop = Math.sqrt(Math.max(1, (rope + 8) ** 2 - dx * dx));
  const down = Math.max(0, Math.min(drop, (drop + q.y - p.y) / 2));
  return { x: p.x + (dx * down) / drop, y: p.y + down - R };
}
/** Where a computer bird wants to fly: the spot that would bring the parcel nearest its target. */
export function rival(m: Match, k: 0 | 1): Vec {
  const side = k === 0 ? -1 : 1;
  const me = m.w.birds[k];
  const foe = m.w.birds[1 - k]!;
  let want: Vec | null = m.spots[k];
  let dread: Vec | null = m.spots[1 - k]!;
  const net = (j: number): Vec => ({ x: GOAL[j]!.x + GOAL[j]!.w / 2, y: m.w.ball.y });
  if (m.kind === 'goals') [want, dread] = [net(k), net(1 - k)];
  if (m.kind === 'potato') want = dread = null;
  if (m.kind === 'stars' || m.kind === 'bells') dread = null;
  let best = me;
  let least = Infinity;
  for (let x = BIRD_R + 4; x <= BW / 2 - APART; x += 16)
    for (let y = 30; y < BH - 60; y += 26) {
      const at = { x: BW / 2 + side * (BW / 2 - x), y };
      if (Math.hypot(at.x - foe.x, at.y - foe.y) > m.w.rope * STRETCH) continue;
      const b = rest(at, foe, m.w.rope);
      let cost = Math.hypot(at.x - me.x, at.y - me.y) * 0.08;
      if (want) cost += Math.hypot(b.x - want.x, b.y - want.y);
      else cost += (b.x - BW / 2) * side + Math.max(0, b.y - BH + 80);
      if (dread) cost += Math.max(0, 60 - Math.hypot(b.x - dread.x, b.y - dread.y));
      if (cost < least) {
        least = cost;
        best = at;
      }
    }
  return best;
}
