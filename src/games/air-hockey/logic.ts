/**
 * Air hockey on a portrait table: you defend the bottom goal, the computer
 * (or a second player) the top one. First to seven goals wins.
 *
 * - Mallets stay in their own half and chase a target point at a capped
 *   speed, so their velocity is known and passed on to the puck.
 * - The puck slides with a little friction, bounces off the rails and
 *   mallets, and scores when it crosses an end line inside the goal mouth.
 * - Physics runs in small fixed substeps so fast shots never tunnel.
 * - Points against the computer: 20 per goal, plus 100 / 200 / 400 by level
 *   for winning.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const H = 600;
export const PUCK_R = 14;
export const MALLET_R = 24;
export const GOAL_W = 124;
export const TO_WIN = 7;
export const MAX_PUCK = 1000;
export const HUMAN_SPEED = 1800;
export const CPU_SPEED: Record<Difficulty, number> = { easy: 380, normal: 620, hard: 860 };
export const WIN_POINTS: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 400 };
const SUBSTEP = 1 / 240;
const FRICTION = 0.35;
const RAIL_BOUNCE = 0.9;
const MALLET_BOUNCE = 0.92;
export const STALL_TIME = 3;
const STALL_DIST = 40;

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Table {
  puck: Body;
  /** 0 bottom (you / player 1), 1 top. */
  mallets: [Body, Body];
  targets: [{ x: number; y: number }, { x: number; y: number }];
  score: [number, number];
  /** Seconds until play resumes after a goal (puck held still). */
  pause: number;
  /** Who scored last, for the message. */
  lastGoal: 0 | 1 | null;
  /** Where the puck was when it last moved a fair way, and for how long since. */
  stall: { x: number; y: number; time: number };
}

export const home = (side: 0 | 1) => ({ x: W / 2, y: side === 0 ? H - 80 : 80 });

export function newTable(): Table {
  const m0 = home(0);
  const m1 = home(1);
  return {
    puck: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    mallets: [
      { ...m0, vx: 0, vy: 0 },
      { ...m1, vx: 0, vy: 0 },
    ],
    targets: [{ ...m0 }, { ...m1 }],
    score: [0, 0],
    pause: 0,
    lastGoal: null,
    stall: { x: W / 2, y: H / 2, time: 0 },
  };
}

/** Keep a point inside a side's half of the table. */
export function clampToHalf(side: 0 | 1, x: number, y: number) {
  const cx = Math.max(MALLET_R, Math.min(W - MALLET_R, x));
  const cy = side === 0 ? Math.max(H / 2 + MALLET_R, Math.min(H - MALLET_R, y)) : Math.max(MALLET_R, Math.min(H / 2 - MALLET_R, y));
  return { x: cx, y: cy };
}

export function setTarget(t: Table, side: 0 | 1, x: number, y: number) {
  t.targets[side] = clampToHalf(side, x, y);
}

/** Move a mallet toward its target at most `speed` px/s for `dt`. */
function moveMallet(m: Body, target: { x: number; y: number }, speed: number, dt: number) {
  const dx = target.x - m.x;
  const dy = target.y - m.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, speed * dt);
  const nx = d ? (dx / d) * step : 0;
  const ny = d ? (dy / d) * step : 0;
  m.x += nx;
  m.y += ny;
  m.vx = nx / dt;
  m.vy = ny / dt;
}

/** Bounce the puck off a mallet; returns true on contact. */
export function collide(p: Body, m: Body): boolean {
  const dx = p.x - m.x;
  const dy = p.y - m.y;
  const d = Math.hypot(dx, dy);
  const min = PUCK_R + MALLET_R;
  if (d >= min) return false;
  const nx = d ? dx / d : 0;
  const ny = d ? dy / d : -1;
  p.x = m.x + nx * min;
  p.y = m.y + ny * min;
  const rvx = p.vx - m.vx;
  const rvy = p.vy - m.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    p.vx -= (1 + MALLET_BOUNCE) * vn * nx;
    p.vy -= (1 + MALLET_BOUNCE) * vn * ny;
  }
  const s = Math.hypot(p.vx, p.vy);
  if (s > MAX_PUCK) {
    p.vx *= MAX_PUCK / s;
    p.vy *= MAX_PUCK / s;
  }
  return true;
}

/**
 * A mallet can shove the puck through a rail. Put the puck back on the
 * table and, if they still overlap (the puck is pinned), move the mallet.
 */
function unpin(p: Body, m: Body) {
  const inMouth = Math.abs(p.x - W / 2) < GOAL_W / 2 - PUCK_R * 0.4;
  const x = Math.max(PUCK_R, Math.min(W - PUCK_R, p.x));
  const y = inMouth ? p.y : Math.max(PUCK_R, Math.min(H - PUCK_R, p.y));
  if (x === p.x && y === p.y) return;
  p.x = x;
  p.y = y;
  const dx = m.x - p.x;
  const dy = m.y - p.y;
  const d = Math.hypot(dx, dy);
  const min = PUCK_R + MALLET_R;
  if (d < min) {
    m.x = p.x + (d ? dx / d : 0) * min;
    m.y = p.y + (d ? dy / d : 1) * min;
  }
}

export interface StepEvents {
  hit: boolean;
  rail: boolean;
  goal: 0 | 1 | null;
  /** The puck sat (or was pinned) too long and was put back in play. */
  faceoff: boolean;
}

/** Advance the table by dt seconds. `speeds` caps each mallet's speed. */
export function step(t: Table, dt: number, speeds: [number, number]): StepEvents {
  const ev: StepEvents = { hit: false, rail: false, goal: null, faceoff: false };
  let left = Math.min(dt, 0.05);
  while (left > 1e-9) {
    const h = Math.min(SUBSTEP, left);
    left -= h;
    moveMallet(t.mallets[0], t.targets[0], speeds[0], h);
    moveMallet(t.mallets[1], t.targets[1], speeds[1], h);
    if (t.pause > 0) {
      t.pause -= h;
      continue;
    }
    const p = t.puck;
    const f = Math.exp(-FRICTION * h);
    p.vx *= f;
    p.vy *= f;
    p.x += p.vx * h;
    p.y += p.vy * h;
    if (p.x < PUCK_R) {
      p.x = PUCK_R;
      p.vx = Math.abs(p.vx) * RAIL_BOUNCE;
      ev.rail = true;
    } else if (p.x > W - PUCK_R) {
      p.x = W - PUCK_R;
      p.vx = -Math.abs(p.vx) * RAIL_BOUNCE;
      ev.rail = true;
    }
    const inMouth = Math.abs(p.x - W / 2) < GOAL_W / 2 - PUCK_R * 0.4;
    if (p.y < PUCK_R && !inMouth) {
      p.y = PUCK_R;
      p.vy = Math.abs(p.vy) * RAIL_BOUNCE;
      ev.rail = true;
    } else if (p.y > H - PUCK_R && !inMouth) {
      p.y = H - PUCK_R;
      p.vy = -Math.abs(p.vy) * RAIL_BOUNCE;
      ev.rail = true;
    }
    if (p.y < -PUCK_R || p.y > H + PUCK_R) {
      // Through the top goal: the bottom player scores, and vice versa.
      const scorer: 0 | 1 = p.y < 0 ? 0 : 1;
      t.score[scorer]++;
      t.lastGoal = scorer;
      ev.goal = scorer;
      // The conceding side gets the puck, held still in their half.
      p.x = W / 2;
      p.y = scorer === 0 ? H / 2 - 90 : H / 2 + 90;
      p.vx = 0;
      p.vy = 0;
      t.pause = 1.1;
      t.stall = { x: p.x, y: p.y, time: 0 };
      return ev;
    }
    for (const m of t.mallets)
      if (collide(p, m)) {
        ev.hit = true;
        unpin(p, m);
      }
    // Stuck or pinned for three seconds: faceoff in the middle of its half.
    const st = t.stall;
    if (Math.hypot(p.x - st.x, p.y - st.y) > STALL_DIST) {
      st.x = p.x;
      st.y = p.y;
      st.time = 0;
    } else if ((st.time += h) > STALL_TIME) {
      p.x = W / 2;
      p.y = p.y < H / 2 ? H / 4 : (3 * H) / 4;
      p.vx = 0;
      p.vy = 0;
      st.x = p.x;
      st.y = p.y;
      st.time = 0;
      t.pause = 0.6;
      ev.faceoff = true;
      return ev;
    }
  }
  return ev;
}

export const winner = (t: Table): 0 | 1 | null => (t.score[0] >= TO_WIN ? 0 : t.score[1] >= TO_WIN ? 1 : null);

/** Distance from point (x, y) to the segment a→b. */
function segDist(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (ax + dx * k), y - (ay + dy * k));
}

/**
 * Unit direction for the top mallet's shot at the bottom goal: Easy aims at
 * the middle, Normal at whichever corner the defender leaves open, Hard also
 * considers banking off either side rail (aiming at the goal's mirror image).
 */
export function shotLine(t: Table, level: Difficulty, rng: () => number): { x: number; y: number } {
  const p = t.puck;
  const keeper = t.mallets[0];
  const corner = GOAL_W / 2 - PUCK_R - 8;
  const aims: { x: number; keeperX: number }[] =
    level === 'easy'
      ? [{ x: W / 2, keeperX: keeper.x }]
      : [
          { x: W / 2 - corner, keeperX: keeper.x },
          { x: W / 2 + corner, keeperX: keeper.x },
        ];
  if (level === 'hard')
    for (const gx of [W / 2 - corner, W / 2 + corner]) {
      // Mirror across the left rail (x = PUCK_R) and the right (x = W − PUCK_R).
      aims.push({ x: 2 * PUCK_R - gx, keeperX: 2 * PUCK_R - keeper.x });
      aims.push({ x: 2 * (W - PUCK_R) - gx, keeperX: 2 * (W - PUCK_R) - keeper.x });
    }
  let best = aims[0]!;
  let bestV = -Infinity;
  for (const a of aims) {
    const v = segDist(a.keeperX, keeper.y, p.x, p.y, a.x, H) + rng() * (level === 'hard' ? 4 : 20);
    if (v > bestV) {
      bestV = v;
      best = a;
    }
  }
  const dx = best.x - p.x;
  const dy = H + PUCK_R - p.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

/**
 * Where the top (computer) mallet heads. It defends a line in front of its
 * goal, tracking the puck (Hard predicts where it will cross), and attacks
 * when the puck is in its half: from behind the puck, through it towards
 * your goal.
 */
export function cpuTarget(t: Table, level: Difficulty, rng: () => number): { x: number; y: number } {
  const p = t.puck;
  const m = t.mallets[1];
  const guardY = 72;
  if (p.y < H / 2 + (level === 'easy' ? -40 : 10) && !(p.vy < -350 && level !== 'hard')) {
    // Attack: choose the shot the defender covers worst, get behind the puck
    // on that line, then drive through it.
    const d = shotLine(t, level, rng);
    const reach = MALLET_R + PUCK_R;
    const behind = { x: p.x - d.x * (reach + 10), y: p.y - d.y * (reach + 10) };
    const along = (m.x - p.x) * d.x + (m.y - p.y) * d.y;
    if (along > -reach * 0.6) {
      // On the wrong side: swing round, away from the puck.
      const side = (m.x - p.x) * -d.y + (m.y - p.y) * d.x >= 0 ? 1 : -1;
      return { x: p.x - d.x * (reach + 14) - d.y * side * (reach + 12), y: p.y - d.y * (reach + 14) + d.x * side * (reach + 12) };
    }
    if (Math.hypot(m.x - behind.x, m.y - behind.y) < 16) return { x: p.x + d.x * 90, y: p.y + d.y * 90 };
    return behind;
  }
  // Defend.
  let x = W / 2 + (p.x - W / 2) * 0.55;
  if (level === 'hard' && p.vy < -50) {
    // Predict where the puck crosses the guard line, folding rail bounces.
    const tt = (p.y - guardY) / -p.vy;
    let px = p.x + p.vx * tt;
    const span = W - 2 * PUCK_R;
    px -= PUCK_R;
    px = ((px % (2 * span)) + 2 * span) % (2 * span);
    if (px > span) px = 2 * span - px;
    x = px + PUCK_R;
  }
  const lim = GOAL_W / 2 + 10;
  x = Math.max(W / 2 - lim, Math.min(W / 2 + lim, x));
  return { x, y: guardY };
}

/** The same strategy for the bottom mallet, by mirroring the table. */
export function bottomTarget(t: Table, level: Difficulty, rng: () => number): { x: number; y: number } {
  const flip = (b: Body): Body => ({ x: b.x, y: H - b.y, vx: b.vx, vy: -b.vy });
  const m: Table = { ...t, puck: flip(t.puck), mallets: [flip(t.mallets[1]), flip(t.mallets[0])] };
  const g = cpuTarget(m, level, rng);
  return { x: g.x, y: H - g.y };
}

export const pointsFor = (t: Table, won: boolean, level: Difficulty) => t.score[0] * 20 + (won ? WIN_POINTS[level] : 0);
