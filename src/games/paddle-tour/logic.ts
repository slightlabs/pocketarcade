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

export interface PaddleState {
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
  /** Curve on the ball from a moving paddle; bends its path and fades. */
  spin: number;
  /** Paddle speeds last step, for spin. */
  playerVel: number;
  cpuVel: number;
  /** Returns in a row this rally; five charge a smash. */
  streak: number;
  smash: boolean;
  /** The current shot is a smash. */
  smashing: boolean;
}

/** The tour: one rival per set, then the champion again and again, sharper each time. */
export interface Rival {
  width: number;
  speed: number; // × CPU paddle speed
  aim: number; // × aim error (lower is sharper)
  spin: number; // how much the rival curves its returns
  col: string;
}
export const RIVALS: Rival[] = [
  { width: 96, speed: 0.85, aim: 1.3, spin: 0, col: '#22d3ee' },
  { width: 84, speed: 1, aim: 1, spin: 0.6, col: '#a78bfa' },
  { width: 120, speed: 0.75, aim: 0.9, spin: 0, col: '#94a3b8' },
  { width: 72, speed: 1.3, aim: 1.1, spin: 0.3, col: '#f472b6' },
  { width: 84, speed: 1, aim: 0.8, spin: 1.2, col: '#fbbf24' },
  { width: 64, speed: 1.4, aim: 0.75, spin: 0.5, col: '#4ade80' },
  { width: 104, speed: 1.1, aim: 0.6, spin: 0.8, col: '#f97316' },
  { width: 88, speed: 1.25, aim: 0.5, spin: 1, col: '#f43f5e' },
];
export const rivalOf = (set: number): Rival => RIVALS[Math.min(set, RIVALS.length) - 1]!;
export const SMASH_AFTER = 5;

export type PaddleEvent = 'paddle' | 'smash' | 'smash-ready' | 'wall' | 'player-point' | 'cpu-point' | 'set' | 'over';

/** Difficulty shifts the CPU's strength as if you were this many sets further on. */
const SET_OFFSET: Record<Difficulty, number> = { easy: -1, normal: 0, hard: 2 };
/** Effective strength used for CPU and ball speed (1 = Normal, first set). */
export const strength = (s: Pick<PaddleState, 'set' | 'difficulty'>): number => s.set + SET_OFFSET[s.difficulty];

export const cpuSpeed = (set: number): number => Math.min(520, 250 + (set - 1) * 45);
export const ballSpeed = (set: number): number => Math.min(560, 320 + (set - 1) * 30);

export function createPaddleState(rng: () => number = Math.random, difficulty: Difficulty = 'normal', startSet = 1): PaddleState {
  const s: PaddleState = {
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
    set: startSet,
    cpuError: 0,
    over: false,
    difficulty,
    spin: 0,
    playerVel: 0,
    cpuVel: 0,
    streak: 0,
    smash: false,
    smashing: false,
  };
  rollCpuError(s, rng);
  return s;
}

function rollCpuError(s: PaddleState, rng: () => number): void {
  // CPU gets more accurate in later sets.
  const spread = Math.max(14, 46 - strength(s) * 6) * rivalOf(s.set).aim * (s.smashing ? 2.4 : 1);
  s.cpuError = (rng() - 0.5) * 2 * spread;
}

function serve(s: PaddleState, rng: () => number): void {
  const speed = ballSpeed(strength(s));
  const angle = (rng() - 0.5) * 0.8;
  const dir = s.serveTo === 'player' ? 1 : -1;
  s.ball = { x: W / 2, y: H / 2, vx: speed * Math.sin(angle), vy: dir * speed * Math.cos(angle) };
  s.spin = 0;
  s.smashing = false;
}

function bounce(s: PaddleState, paddleX: number, towards: 1 | -1, width = PADDLE_W, boost = 1): void {
  const b = s.ball;
  const offset = clamp((b.x - paddleX) / (width / 2), -1, 1);
  const speed = Math.min(Math.hypot(b.vx, b.vy) * 1.03, ballSpeed(strength(s)) * 1.6) * boost;
  const angle = offset * MAX_BOUNCE;
  b.vx = speed * Math.sin(angle);
  b.vy = towards * speed * Math.cos(angle);
}

const rect = (x: number, y: number, w = PADDLE_W): Rect => ({ x: x - w / 2, y, w, h: PADDLE_H });

export function stepPaddle(s: PaddleState, dt: number, rng: () => number = Math.random): PaddleEvent[] {
  const events: PaddleEvent[] = [];
  if (s.over) return events;
  const half = PADDLE_W / 2;

  // Player paddle
  const was = s.player;
  const cpuWas = s.cpu;
  if (s.keys.left !== s.keys.right) {
    s.target = null;
    s.player += (s.keys.left ? -1 : 1) * PLAYER_SPEED * dt;
  } else if (s.target !== null) {
    s.player = s.target;
  }
  s.player = clamp(s.player, half, W - half);
  s.playerVel = dt > 0 ? (s.player - was) / dt : 0;

  // CPU paddle: track the ball when it approaches, otherwise drift to centre.
  const rival = rivalOf(s.set);
  const ch = rival.width / 2;
  const b = s.ball;
  const aim = b.vy < 0 ? b.x + s.cpuError : W / 2;
  const maxMove = cpuSpeed(strength(s)) * rival.speed * dt;
  s.cpu = clamp(s.cpu + clamp(aim - s.cpu, -maxMove, maxMove), ch, W - ch);
  s.cpuVel = dt > 0 ? (s.cpu - cpuWas) / dt : 0;

  if (s.serveTimer > 0) {
    s.serveTimer -= dt;
    if (s.serveTimer <= 0) serve(s, rng);
    return events;
  }

  // Spin bends the ball's path, then fades.
  b.vx += s.spin * dt;
  s.spin *= Math.exp(-1.2 * dt);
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
    s.smashing = s.smash;
    s.smash = false;
    bounce(s, s.player, -1, PADDLE_W, s.smashing ? 1.45 : 1);
    s.spin = clamp(s.playerVel * 0.9, -420, 420);
    b.y = PLAYER_Y - BALL_R - 0.5;
    s.streak++;
    if (!s.smashing && s.streak >= SMASH_AFTER) {
      s.smash = true;
      s.streak = 0;
      events.push('smash-ready');
    }
    rollCpuError(s, rng);
    events.push(s.smashing ? 'smash' : 'paddle');
  } else if (b.vy < 0 && circleRectOverlap(b.x, b.y, BALL_R, rect(s.cpu, CPU_Y, rival.width))) {
    bounce(s, s.cpu, 1, rival.width);
    // Rivals with spin curve their returns away from you.
    const away = s.player < W / 2 ? 1 : -1;
    s.spin = clamp(s.cpuVel * 0.5, -300, 300) + away * rival.spin * 180;
    s.smashing = false;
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
    s.spin = 0;
    s.streak = 0;
    s.smashing = false;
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
