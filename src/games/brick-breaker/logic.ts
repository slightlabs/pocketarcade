import { circleRectOverlap, clamp, type Rect } from '../shared/math';
import type { Difficulty } from '../shared/difficulty';

export const W = 480;
export const H = 640;
export const PADDLE_Y = 596;
export const PADDLE_H = 12;
export const BALL_R = 7;
const PADDLE_SPEED = 560;
export const COLS = 10;
const BRICK_H = 20;
const BRICK_GAP = 4;
const TOP = 80;
const SIDE = 14;
const MAX_BOUNCE = (60 * Math.PI) / 180;
export const LEVELS = 30;
export const WORLDS = 5;
const POWER_FALL = 150;
const POWER_CHANCE = 0.13;

export type BrickKind = 'normal' | 'tough' | 'steel' | 'bomb';
export interface Brick extends Rect {
  row: number;
  hp: number;
  max: number;
  kind: BrickKind;
  col: number; // colour index
}
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export type PowerKind = 'wide' | 'multi' | 'slow' | 'fire' | 'life';
export interface Power {
  x: number;
  y: number;
  kind: PowerKind;
}

export interface BrickState {
  paddleX: number; // centre
  paddleW: number;
  target: number | null;
  keys: { left: boolean; right: boolean };
  ball: Ball;
  /** Extra balls from multi-ball; the round goes on while any ball is in play. */
  extra: Ball[];
  stuck: boolean;
  bricks: Brick[];
  powers: Power[];
  wideT: number;
  slowT: number;
  fireT: number;
  score: number;
  lives: number;
  level: number;
  over: boolean;
  difficulty: Difficulty;
  /** Bricks broken this step, for particles. */
  broke: { x: number; y: number; col: number }[];
  rnd: () => number;
}

export type BrickEvent = 'brick' | 'steel' | 'boom' | 'paddle' | 'wall' | 'power' | 'lost' | 'level' | 'life' | 'over';

const TUNING: Record<Difficulty, { lives: number; paddleW: number; speed: number }> = {
  easy: { lives: 5, paddleW: 112, speed: 0.85 },
  normal: { lives: 3, paddleW: 84, speed: 1 },
  hard: { lives: 2, paddleW: 68, speed: 1.1 },
};

export function baseSpeed(level: number, difficulty: Difficulty = 'normal'): number {
  return Math.min(560, 330 + (level - 1) * 9) * TUNING[difficulty].speed;
}

function rand(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hand-drawn pictures for some levels: digits are colours, T tough, X very tough, S steel, B bomb. */
const PICTURES: string[][] = [
  ['..1....1..', '...1..1...', '..222222..', '.22.22.22.', '2222222222', '2.222222.2', '2.2....2.2', '...33.33..'],
  ['.11...11..', '1111.1111.', '111111111.', '.1111111..', '..11111...', '...111....', '....1.....'],
  ['....44....', '...4444...', '..444444..', '.44.44.44.', '4444444444', '..4.44.4..', '.4.4..4.4.'],
  ['SSSSSSSSSS', '1.1.1.1.1.', '.2.2.2.2.2', '3.3.3.3.3.', '.4.4.4.4.4', '5.5.5.5.5.'],
  ['TTTTTTTTTT', 'T55555555T', 'T5BBBBBB5T', 'T55555555T', 'TTTTTTTTTT'],
];

/** The brick map for a level, row by row. */
export function layout(level: number): string[] {
  const i = (level - 1) % LEVELS;
  const world = Math.floor(i / 6);
  const r = rand(4211 * (i + 1));
  const rows = Math.min(9, 4 + Math.floor(i / 3));
  if (i % 6 === 5) return PICTURES[world]!;
  const shape = i % 6;
  const out: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < COLS; x++) {
      const cx = x - (COLS - 1) / 2;
      let on = true;
      if (shape === 1) on = Math.abs(cx) <= y + 0.5; // pyramid
      else if (shape === 2) on = (x + y) % 2 === 0 || y === 0; // checker
      else if (shape === 3) on = Math.abs(cx) + Math.abs(y - (rows - 1) / 2) <= rows / 2 + 1; // diamond
      else if (shape === 4) on = x % 3 !== 2 || y === rows - 1; // columns
      if (!on) {
        line += '.';
        continue;
      }
      const roll = r();
      let ch = String(1 + ((y + world) % 6));
      if (roll < 0.04 + world * 0.04) ch = 'T';
      else if (world >= 2 && roll < 0.08 + world * 0.04) ch = 'X';
      else if (world >= 1 && roll > 0.96 - world * 0.01) ch = 'B';
      else if (world >= 2 && y === rows - 1 && x % 4 === 1) ch = 'S';
      line += ch;
    }
    out.push(line);
  }
  // From level 3, the top row takes two hits.
  if (i >= 2 && out[0]) out[0] = out[0].replace(/[1-6]/g, 'T');
  return out;
}

export function buildBricks(level: number): Brick[] {
  const bw = (W - SIDE * 2 - BRICK_GAP * (COLS - 1)) / COLS;
  const bricks: Brick[] = [];
  layout(level).forEach((line, r) => {
    for (let c = 0; c < COLS; c++) {
      const ch = line[c] ?? '.';
      if (ch === '.') continue;
      const kind: BrickKind = ch === 'S' ? 'steel' : ch === 'B' ? 'bomb' : ch === 'T' || ch === 'X' ? 'tough' : 'normal';
      const hp = ch === 'X' ? 3 : ch === 'T' ? 2 : 1;
      bricks.push({ x: SIDE + c * (bw + BRICK_GAP), y: TOP + r * (BRICK_H + BRICK_GAP), w: bw, h: BRICK_H, row: r, hp, max: hp, kind, col: /\d/.test(ch) ? Number(ch) - 1 : r % 6 });
    }
  });
  return bricks;
}
/** Bricks that must be broken to clear the level (steel doesn't count). */
export const remaining = (s: BrickState) => s.bricks.filter((b) => b.kind !== 'steel').length;

export function createBrickState(difficulty: Difficulty = 'normal', startLevel = 1): BrickState {
  const t = TUNING[difficulty];
  return {
    paddleX: W / 2,
    paddleW: t.paddleW,
    target: null,
    keys: { left: false, right: false },
    ball: { x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 },
    extra: [],
    stuck: true,
    bricks: buildBricks(startLevel),
    powers: [],
    wideT: 0,
    slowT: 0,
    fireT: 0,
    score: 0,
    lives: t.lives,
    level: startLevel,
    over: false,
    difficulty,
    broke: [],
    rnd: Math.random,
  };
}

export function launch(s: BrickState): void {
  if (!s.stuck || s.over) return;
  s.stuck = false;
  const speed = baseSpeed(s.level, s.difficulty);
  const angle = (s.rnd() - 0.5) * 0.6;
  s.ball.vx = speed * Math.sin(angle);
  s.ball.vy = -speed * Math.cos(angle);
}

export const paddleWidth = (s: BrickState) => s.paddleW * (s.wideT > 0 ? 1.5 : 1);

function resetBall(s: BrickState): void {
  s.stuck = true;
  s.ball.vx = 0;
  s.ball.vy = 0;
  s.extra = [];
  s.powers = [];
  s.wideT = s.slowT = s.fireT = 0;
}

export function brickPoints(row: number, totalRows: number): number {
  return 10 * (totalRows - row);
}

function breakBrick(s: BrickState, i: number, totalRows: number, events: BrickEvent[]) {
  const br = s.bricks[i]!;
  s.score += brickPoints(br.row, totalRows) * s.level * br.max;
  s.bricks.splice(i, 1);
  s.broke.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, col: br.col });
  if (br.kind !== 'bomb' && s.rnd() < POWER_CHANCE) {
    const roll = s.rnd();
    const kind: PowerKind = roll < 0.28 ? 'wide' : roll < 0.52 ? 'multi' : roll < 0.74 ? 'slow' : roll < 0.94 ? 'fire' : 'life';
    s.powers.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, kind });
  }
  if (br.kind === 'bomb') {
    events.push('boom');
    // Blow up the neighbours (steel too); bombs among them chain.
    const cx = br.x + br.w / 2;
    const cy = br.y + br.h / 2;
    const near = s.bricks.filter((o) => Math.abs(o.x + o.w / 2 - cx) < br.w * 1.6 && Math.abs(o.y + o.h / 2 - cy) < br.h * 1.8);
    for (const o of near) {
      const k = s.bricks.indexOf(o);
      if (k < 0) continue; // already gone in a chain
      breakBrick(s, k, totalRows, events);
    }
  }
}

function applyPower(s: BrickState, p: Power, events: BrickEvent[]) {
  events.push('power');
  if (p.kind === 'wide') s.wideT = 12;
  else if (p.kind === 'slow') s.slowT = 8;
  else if (p.kind === 'fire') s.fireT = 6;
  else if (p.kind === 'life') {
    s.lives++;
    events.push('life');
  } else if (p.kind === 'multi' && !s.stuck) {
    const src = s.ball;
    const sp = Math.hypot(src.vx, src.vy) || baseSpeed(s.level, s.difficulty);
    for (const a of [-0.5, 0.5]) {
      const ang = Math.atan2(src.vx, -src.vy) + a;
      s.extra.push({ x: src.x, y: src.y, vx: sp * Math.sin(ang), vy: -Math.abs(sp * Math.cos(ang)) });
    }
  }
}

function moveBall(s: BrickState, b: Ball, dt: number, events: BrickEvent[], totalRows: number) {
  const px = b.x;
  const py = b.y;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < BALL_R) {
    b.x = BALL_R;
    b.vx = Math.abs(b.vx);
    events.push('wall');
  } else if (b.x > W - BALL_R) {
    b.x = W - BALL_R;
    b.vx = -Math.abs(b.vx);
    events.push('wall');
  }
  if (b.y < BALL_R) {
    b.y = BALL_R;
    b.vy = Math.abs(b.vy);
    events.push('wall');
  }
  const half = paddleWidth(s) / 2;
  const pr = { x: s.paddleX - half, y: PADDLE_Y, w: half * 2, h: PADDLE_H };
  if (b.vy > 0 && circleRectOverlap(b.x, b.y, BALL_R, pr) && py <= PADDLE_Y + PADDLE_H / 2) {
    const offset = clamp((b.x - s.paddleX) / half, -1, 1);
    const angle = offset * MAX_BOUNCE;
    const speed = Math.hypot(b.vx, b.vy);
    b.vx = speed * Math.sin(angle);
    b.vy = -speed * Math.cos(angle);
    b.y = PADDLE_Y - BALL_R - 0.5;
    events.push('paddle');
  }
  // Bricks (at most one bounce per step for predictable play; a fireball burns straight through).
  for (let i = 0; i < s.bricks.length; i++) {
    const br = s.bricks[i]!;
    if (!circleRectOverlap(b.x, b.y, BALL_R, br)) continue;
    const fire = s.fireT > 0 && br.kind !== 'steel';
    if (!fire) {
      const wasHorizontallyOutside = px < br.x || px > br.x + br.w;
      const wasVerticallyOutside = py < br.y || py > br.y + br.h;
      if (wasHorizontallyOutside && !wasVerticallyOutside) b.vx = -b.vx;
      else b.vy = -b.vy;
    }
    if (br.kind === 'steel') {
      events.push('steel');
      break;
    }
    br.hp -= fire ? br.hp : 1;
    if (br.hp <= 0) breakBrick(s, i, totalRows, events);
    const speed = Math.hypot(b.vx, b.vy);
    const target = Math.min(speed * 1.006, baseSpeed(s.level, s.difficulty) * 1.5);
    b.vx *= target / speed;
    b.vy *= target / speed;
    events.push('brick');
    if (!fire) break;
    i = -1; // the list changed; keep burning through anything else this step
    if (!s.bricks.some((o) => circleRectOverlap(b.x, b.y, BALL_R, o) && o.kind !== 'steel')) break;
  }
}

export function stepBricks(s: BrickState, dt: number): BrickEvent[] {
  const events: BrickEvent[] = [];
  s.broke = [];
  if (s.over) return events;

  // Paddle
  const half = paddleWidth(s) / 2;
  if (s.keys.left !== s.keys.right) {
    s.target = null;
    s.paddleX += (s.keys.left ? -1 : 1) * PADDLE_SPEED * dt;
  } else if (s.target !== null) {
    s.paddleX = s.target;
  }
  s.paddleX = clamp(s.paddleX, half, W - half);

  const b = s.ball;
  if (s.stuck) {
    b.x = s.paddleX;
    b.y = PADDLE_Y - BALL_R - 1;
    return events;
  }
  s.wideT = Math.max(0, s.wideT - dt);
  s.slowT = Math.max(0, s.slowT - dt);
  s.fireT = Math.max(0, s.fireT - dt);
  const k = s.slowT > 0 ? 0.65 : 1;
  const totalRows = Math.max(...s.bricks.map((br) => br.row + 1), 1);
  for (const ball of [b, ...s.extra]) moveBall(s, ball, dt * k, events, totalRows);

  // Falling power-ups.
  for (let i = s.powers.length - 1; i >= 0; i--) {
    const p = s.powers[i]!;
    p.y += POWER_FALL * dt;
    if (p.y > PADDLE_Y - 8 && p.y < PADDLE_Y + PADDLE_H + 8 && Math.abs(p.x - s.paddleX) < half + 10) {
      s.powers.splice(i, 1);
      applyPower(s, p, events);
    } else if (p.y > H + 20) s.powers.splice(i, 1);
  }

  if (remaining(s) === 0) {
    s.level += 1;
    // A bonus life every fifth level.
    if ((s.level - 1) % 5 === 0) {
      s.lives++;
      events.push('life');
    }
    s.bricks = buildBricks(s.level);
    resetBall(s);
    events.push('level');
    return events;
  }

  // Missed balls: the round goes on while any ball is in play.
  s.extra = s.extra.filter((e) => e.y <= H + BALL_R);
  if (b.y > H + BALL_R) {
    const next = s.extra.shift();
    if (next) {
      s.ball = next;
      return events;
    }
    s.lives -= 1;
    events.push('lost');
    if (s.lives <= 0) {
      s.over = true;
      events.push('over');
    } else {
      resetBall(s);
    }
  }
  return events;
}
