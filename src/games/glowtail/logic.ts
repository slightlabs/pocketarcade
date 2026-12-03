/**
 * Glowtail rules (original free-moving snake game):
 * - The glowing creature always swims forward and steers towards the point you
 *   drag to (or the mouse pointer), with a limited turning rate. ← / → steer too.
 * - Eating an orb adds 10 points and grows the tail. Every fifth orb brings a
 *   short-lived golden orb worth 30 that grows the tail more.
 * - Touching your own tail ends the run. So does touching a wall, except on
 *   Easy, where the edges wrap around.
 * - Swimming speeds up a little with every orb.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 480;
export const H = 640;
export const HEAD_R = 11;
/** Distance between stored body points. */
export const SPACING = 4;
export const START_LENGTH = 24; // body points (~96 px)
export const GROW_PER_ORB = 6;
export const GROW_PER_GOLD = 14;
export const POINTS_PER_ORB = 10;
export const POINTS_PER_GOLD = 30;
export const ORB_R = 8;
export const GOLD_TTL = 6;
const ORB_COUNT = 3;
const EAT_DIST = HEAD_R + ORB_R + 2;
/** Body points this close to the head can't collide with it (the neck). */
const NECK = Math.ceil((HEAD_R * 2.6) / SPACING);
const HIT_DIST = HEAD_R * 1.5;
/** Stop chasing a target this close, so the creature doesn't circle it forever. */
const ARRIVE_DIST = 26;
const MARGIN = 28;

export const TUNING: Record<Difficulty, { speed: number; perOrb: number; max: number; turn: number; wrap: boolean }> = {
  easy: { speed: 115, perOrb: 1.2, max: 190, turn: 5.6, wrap: true },
  normal: { speed: 145, perOrb: 2, max: 260, turn: 5, wrap: false },
  hard: { speed: 185, perOrb: 2.4, max: 310, turn: 4.6, wrap: false },
};

export interface Point {
  x: number;
  y: number;
}

export interface Orb extends Point {
  gold: boolean;
  /** Seconds left (golden orbs only). */
  ttl: number;
}

export interface GlowState {
  head: Point;
  angle: number;
  /** Body points, nearest the head first, SPACING apart. */
  body: Point[];
  length: number;
  target: Point | null;
  keys: { left: boolean; right: boolean };
  orbs: Orb[];
  eaten: number;
  score: number;
  over: boolean;
  time: number;
  /** Distance travelled since the last stored body point. */
  since: number;
  difficulty: Difficulty;
  rng: () => number;
}

export type GlowEvent = 'orb' | 'gold' | 'gold-gone' | 'over';

export const speedOf = (s: Pick<GlowState, 'eaten' | 'difficulty'>): number => {
  const t = TUNING[s.difficulty];
  return Math.min(t.max, t.speed + s.eaten * t.perOrb);
};

/** Wrap an angle difference into (-π, π]. */
export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

const dist2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function spawnOrb(s: GlowState, gold = false): Orb | null {
  for (let tries = 0; tries < 60; tries++) {
    const p = { x: MARGIN + s.rng() * (W - MARGIN * 2), y: MARGIN + s.rng() * (H - MARGIN * 2) };
    if (dist2(p, s.head) < 90 ** 2) continue;
    if (s.body.some((b) => dist2(p, b) < 26 ** 2)) continue;
    if (s.orbs.some((o) => dist2(p, o) < 50 ** 2)) continue;
    const orb = { ...p, gold, ttl: gold ? GOLD_TTL : 0 };
    s.orbs.push(orb);
    return orb;
  }
  return null;
}

export function createGlowState(rng: () => number, difficulty: Difficulty = 'normal'): GlowState {
  const head = { x: W / 2, y: H * 0.7 };
  const s: GlowState = {
    head,
    angle: -Math.PI / 2,
    body: Array.from({ length: START_LENGTH }, (_, i) => ({ x: head.x, y: head.y + (i + 1) * SPACING })),
    length: START_LENGTH,
    target: null,
    keys: { left: false, right: false },
    orbs: [],
    eaten: 0,
    score: 0,
    over: false,
    time: 0,
    since: 0,
    difficulty,
    rng,
  };
  for (let i = 0; i < ORB_COUNT; i++) spawnOrb(s);
  return s;
}

/** Point the creature at a spot (finger or mouse), in logical coordinates. */
export function setTarget(s: GlowState, p: Point | null): void {
  s.target = p && dist2(p, s.head) > ARRIVE_DIST ** 2 ? { x: p.x, y: p.y } : null;
}

export function stepGlow(s: GlowState, dt: number): GlowEvent[] {
  const events: GlowEvent[] = [];
  if (s.over) return events;
  s.time += dt;
  const t = TUNING[s.difficulty];
  const maxTurn = t.turn * dt;

  // Steering: held keys win over the pointer target.
  if (s.keys.left !== s.keys.right) {
    s.target = null;
    s.angle += s.keys.left ? -maxTurn : maxTurn;
  } else if (s.target) {
    if (dist2(s.target, s.head) < ARRIVE_DIST ** 2) {
      s.target = null;
    } else {
      const want = Math.atan2(s.target.y - s.head.y, s.target.x - s.head.x);
      const d = angleDiff(want, s.angle);
      s.angle += Math.max(-maxTurn, Math.min(maxTurn, d));
    }
  }

  const step = speedOf(s) * dt;
  const prev = { x: s.head.x, y: s.head.y };
  s.head.x += Math.cos(s.angle) * step;
  s.head.y += Math.sin(s.angle) * step;

  if (t.wrap) {
    s.head.x = (s.head.x + W) % W;
    s.head.y = (s.head.y + H) % H;
  } else if (s.head.x < HEAD_R || s.head.x > W - HEAD_R || s.head.y < HEAD_R || s.head.y > H - HEAD_R) {
    s.head.x = Math.min(Math.max(s.head.x, HEAD_R), W - HEAD_R);
    s.head.y = Math.min(Math.max(s.head.y, HEAD_R), H - HEAD_R);
    s.over = true;
    events.push('over');
    return events;
  }

  // Lay down body points every SPACING of travel.
  s.since += step;
  while (s.since >= SPACING) {
    s.since -= SPACING;
    s.body.unshift(t.wrap ? { x: s.head.x, y: s.head.y } : { x: prev.x, y: prev.y });
  }
  if (s.body.length > s.length) s.body.length = s.length;

  // Tail collision (skip the neck).
  for (let i = NECK; i < s.body.length; i++) {
    if (dist2(s.head, s.body[i]!) < HIT_DIST ** 2) {
      s.over = true;
      events.push('over');
      return events;
    }
  }

  // Golden orbs fade away.
  for (const o of s.orbs) if (o.gold) o.ttl -= dt;
  const before = s.orbs.length;
  s.orbs = s.orbs.filter((o) => !o.gold || o.ttl > 0);
  if (s.orbs.length < before) events.push('gold-gone');

  // Eating.
  for (let i = s.orbs.length - 1; i >= 0; i--) {
    const o = s.orbs[i]!;
    if (dist2(o, s.head) > EAT_DIST ** 2) continue;
    s.orbs.splice(i, 1);
    if (o.gold) {
      s.score += POINTS_PER_GOLD;
      s.length += GROW_PER_GOLD;
      events.push('gold');
    } else {
      s.score += POINTS_PER_ORB;
      s.length += GROW_PER_ORB;
      s.eaten += 1;
      events.push('orb');
      spawnOrb(s);
      if (s.eaten % 5 === 0 && !s.orbs.some((x) => x.gold)) spawnOrb(s, true);
    }
  }
  return events;
}
