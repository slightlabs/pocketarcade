import { circleRectOverlap, clamp, type Rect } from '../shared/math';
import type { Difficulty } from '../shared/difficulty';

export const W = 480;
export const H = 640;
export const PADDLE_Y = 596;
export const PADDLE_H = 12;
export const BALL_R = 7;
const PADDLE_SPEED = 560;
const COLS = 8;
const BRICK_H = 20;
const BRICK_GAP = 6;
const TOP = 80;
const SIDE = 16;
const MAX_BOUNCE = (60 * Math.PI) / 180;

export interface Brick extends Rect {
  row: number;
  hp: number;
}

export interface BrickState {
  paddleX: number; // centre
  paddleW: number;
  target: number | null;
  keys: { left: boolean; right: boolean };
  ball: { x: number; y: number; vx: number; vy: number };
  stuck: boolean;
  bricks: Brick[];
  score: number;
  lives: number;
  level: number;
  over: boolean;
  difficulty: Difficulty;
}

export type BrickEvent = 'brick' | 'paddle' | 'wall' | 'lost' | 'level' | 'over';

const TUNING: Record<Difficulty, { lives: number; paddleW: number; speed: number }> = {
  easy: { lives: 5, paddleW: 112, speed: 0.85 },
  normal: { lives: 3, paddleW: 84, speed: 1 },
  hard: { lives: 2, paddleW: 68, speed: 1.1 },
};

export function baseSpeed(level: number, difficulty: Difficulty = 'normal'): number {
  return Math.min(560, 330 + (level - 1) * 35) * TUNING[difficulty].speed;
}

export function buildBricks(level: number): Brick[] {
  const rows = Math.min(8, 4 + level);
  const bw = (W - SIDE * 2 - BRICK_GAP * (COLS - 1)) / COLS;
  const bricks: Brick[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      bricks.push({
        x: SIDE + c * (bw + BRICK_GAP),
        y: TOP + r * (BRICK_H + BRICK_GAP),
        w: bw,
        h: BRICK_H,
        row: r,
        // From level 3, the top row takes two hits.
        hp: level >= 3 && r === 0 ? 2 : 1,
      });
    }
  }
  return bricks;
}

export function createBrickState(difficulty: Difficulty = 'normal'): BrickState {
  const t = TUNING[difficulty];
  const s: BrickState = {
    paddleX: W / 2,
    paddleW: t.paddleW,
    target: null,
    keys: { left: false, right: false },
    ball: { x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 },
    stuck: true,
    bricks: buildBricks(1),
    score: 0,
    lives: t.lives,
    level: 1,
    over: false,
    difficulty,
  };
  return s;
}

export function launch(s: BrickState): void {
  if (!s.stuck || s.over) return;
  s.stuck = false;
  const speed = baseSpeed(s.level, s.difficulty);
  const angle = (Math.random() - 0.5) * 0.6;
  s.ball.vx = speed * Math.sin(angle);
  s.ball.vy = -speed * Math.cos(angle);
}

function paddleRect(s: BrickState): Rect {
  return { x: s.paddleX - s.paddleW / 2, y: PADDLE_Y, w: s.paddleW, h: PADDLE_H };
}

function resetBall(s: BrickState): void {
  s.stuck = true;
  s.ball.vx = 0;
  s.ball.vy = 0;
}

export function brickPoints(row: number, totalRows: number): number {
  return 10 * (totalRows - row);
}

export function stepBricks(s: BrickState, dt: number): BrickEvent[] {
  const events: BrickEvent[] = [];
  if (s.over) return events;

  // Paddle
  const half = s.paddleW / 2;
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

  const px = b.x;
  const py = b.y;
  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // Walls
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

  // Paddle
  const pr = paddleRect(s);
  if (b.vy > 0 && circleRectOverlap(b.x, b.y, BALL_R, pr) && py <= PADDLE_Y + PADDLE_H / 2) {
    const offset = clamp((b.x - s.paddleX) / half, -1, 1);
    const angle = offset * MAX_BOUNCE;
    const speed = Math.hypot(b.vx, b.vy);
    b.vx = speed * Math.sin(angle);
    b.vy = -speed * Math.cos(angle);
    b.y = PADDLE_Y - BALL_R - 0.5;
    events.push('paddle');
  }

  // Bricks (at most one per step for predictable bounces)
  const totalRows = Math.max(...s.bricks.map((br) => br.row + 1), 1);
  for (let i = 0; i < s.bricks.length; i++) {
    const br = s.bricks[i]!;
    if (!circleRectOverlap(b.x, b.y, BALL_R, br)) continue;
    const wasHorizontallyOutside = px < br.x || px > br.x + br.w;
    const wasVerticallyOutside = py < br.y || py > br.y + br.h;
    if (wasHorizontallyOutside && !wasVerticallyOutside) b.vx = -b.vx;
    else b.vy = -b.vy;
    br.hp -= 1;
    if (br.hp <= 0) {
      s.score += brickPoints(br.row, totalRows) * s.level;
      s.bricks.splice(i, 1);
    }
    // Gentle speed-up per hit, capped.
    const speed = Math.hypot(b.vx, b.vy);
    const target = Math.min(speed * 1.006, baseSpeed(s.level, s.difficulty) * 1.5);
    b.vx *= target / speed;
    b.vy *= target / speed;
    events.push('brick');
    break;
  }

  if (s.bricks.length === 0) {
    s.level += 1;
    s.bricks = buildBricks(s.level);
    resetBall(s);
    events.push('level');
    return events;
  }

  // Missed
  if (b.y > H + BALL_R) {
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
