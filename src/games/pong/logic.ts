import { circleRectOverlap, clamp, type Rect } from '../shared/math';
import type { Difficulty } from '../shared/difficulty';

export const W = 480;
export const H = 640;
export const PADDLE_W = 84;
export const PADDLE_H = 12;
export const PLAYER_Y = H - 44;
export const CPU_Y = 32;
export const BALL_R = 7;
export const POINTS_TO_WIN_SET = 7;
const PLAYER_SPEED = 560;
const SERVE_DELAY = 0.9;
const MAX_BOUNCE = (55 * Math.PI) / 180;

export interface PongState {
  player: number; // paddle centre x
  cpu: number;
  target: number | null;
  keys: { left: boolean; right: boolean };
  ball: { x: number; y: number; vx: number; vy: number };
  serveTimer: number;
  serveTo: 'player' | 'cpu';
  playerPoints: number; // this set
  cpuPoints: number; // this set
  totalPoints: number; // score across sets
  set: number;
  cpuError: number; // aim offset, re-rolled each rally
  over: boolean;
  difficulty: Difficulty;
}

export type PongEvent = 'paddle' | 'wall' | 'player-point' | 'cpu-point' | 'set' | 'over';

/** Difficulty shifts the CPU's strength as if you were this many sets further on. */
const SET_OFFSET: Record<Difficulty, number> = { easy: -1, normal: 0, hard: 2 };
/** Effective strength used for CPU and ball speed (1 = Normal, first set). */
export const strength = (s: Pick<PongState, 'set' | 'difficulty'>): number => s.set + SET_OFFSET[s.difficulty];

export const cpuSpeed = (set: number): number => Math.min(520, 250 + (set - 1) * 45);
export const ballSpeed = (set: number): number => Math.min(560, 320 + (set - 1) * 30);

export function createPongState(rng: () => number = Math.random, difficulty: Difficulty = 'normal'): PongState {
  const s: PongState = {
    player: W / 2,
    cpu: W / 2,
    target: null,
    keys: { left: false, right: false },
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    serveTimer: SERVE_DELAY,
    serveTo: 'player',
    playerPoints: 0,
    cpuPoints: 0,
    totalPoints: 0,
    set: 1,
    cpuError: 0,
    over: false,
    difficulty,
  };
  rollCpuError(s, rng);
  return s;
}

function rollCpuError(s: PongState, rng: () => number): void {
  // CPU gets more accurate in later sets.
  const spread = Math.max(14, 46 - strength(s) * 6);
  s.cpuError = (rng() - 0.5) * 2 * spread;
}

function serve(s: PongState, rng: () => number): void {
  const speed = ballSpeed(strength(s));
  const angle = (rng() - 0.5) * 0.8;
  const dir = s.serveTo === 'player' ? 1 : -1;
  s.ball = { x: W / 2, y: H / 2, vx: speed * Math.sin(angle), vy: dir * speed * Math.cos(angle) };
}

function bounce(s: PongState, paddleX: number, towards: 1 | -1): void {
  const b = s.ball;
  const offset = clamp((b.x - paddleX) / (PADDLE_W / 2), -1, 1);
  const speed = Math.min(Math.hypot(b.vx, b.vy) * 1.03, ballSpeed(strength(s)) * 1.6);
  const angle = offset * MAX_BOUNCE;
  b.vx = speed * Math.sin(angle);
  b.vy = towards * speed * Math.cos(angle);
}

const rect = (x: number, y: number): Rect => ({ x: x - PADDLE_W / 2, y, w: PADDLE_W, h: PADDLE_H });

export function stepPong(s: PongState, dt: number, rng: () => number = Math.random): PongEvent[] {
  const events: PongEvent[] = [];
  if (s.over) return events;
  const half = PADDLE_W / 2;

  // Player paddle
  if (s.keys.left !== s.keys.right) {
    s.target = null;
    s.player += (s.keys.left ? -1 : 1) * PLAYER_SPEED * dt;
  } else if (s.target !== null) {
    s.player = s.target;
  }
  s.player = clamp(s.player, half, W - half);

  // CPU paddle: track the ball when it approaches, otherwise drift to centre.
  const b = s.ball;
  const aim = b.vy < 0 ? b.x + s.cpuError : W / 2;
  const maxMove = cpuSpeed(strength(s)) * dt;
  s.cpu = clamp(s.cpu + clamp(aim - s.cpu, -maxMove, maxMove), half, W - half);

  if (s.serveTimer > 0) {
    s.serveTimer -= dt;
    if (s.serveTimer <= 0) serve(s, rng);
    return events;
  }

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

  if (b.vy > 0 && circleRectOverlap(b.x, b.y, BALL_R, rect(s.player, PLAYER_Y))) {
    bounce(s, s.player, -1);
    b.y = PLAYER_Y - BALL_R - 0.5;
    rollCpuError(s, rng);
    events.push('paddle');
  } else if (b.vy < 0 && circleRectOverlap(b.x, b.y, BALL_R, rect(s.cpu, CPU_Y))) {
    bounce(s, s.cpu, 1);
    b.y = CPU_Y + PADDLE_H + BALL_R + 0.5;
    events.push('paddle');
  }

  const scored = b.y < -BALL_R ? 'player' : b.y > H + BALL_R ? 'cpu' : null;
  if (scored) {
    if (scored === 'player') {
      s.playerPoints++;
      s.totalPoints++;
      events.push('player-point');
    } else {
      s.cpuPoints++;
      events.push('cpu-point');
    }
    // Loser of the point receives the next serve.
    s.serveTo = scored === 'player' ? 'cpu' : 'player';
    s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    s.serveTimer = SERVE_DELAY;
    rollCpuError(s, rng);

    if (s.cpuPoints >= POINTS_TO_WIN_SET) {
      s.over = true;
      events.push('over');
    } else if (s.playerPoints >= POINTS_TO_WIN_SET) {
      s.set++;
      s.playerPoints = 0;
      s.cpuPoints = 0;
      events.push('set');
    }
  }
  return events;
}
