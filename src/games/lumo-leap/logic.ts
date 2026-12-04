/**
 * Lumo Leap rules (original side-scrolling platformer).
 *
 * Tile legend (levels.ts):
 *   '#' ground   '=' stone block   '-' ledge you can jump up through
 *   '?' spark box (bump from below for a spark)   '*' spring
 *   '^' thorns (hurt)   'o' spark   'g' grub (walks, turns at edges)
 *   'w' wisp (hovers back and forth)   'S' start   'K' checkpoint lantern
 *   'F' beacon (goal)
 *
 * Scoring: spark +10, stomp +50, level cleared +300, and at the end +200 for
 * every life left. Every 30 sparks gives an extra life. Falling into a pit or
 * touching thorns or an enemy from the side costs a life; you restart at the
 * last lantern you touched.
 */
import type { Difficulty } from '../shared/difficulty';
import { LEVELS, type LevelDef } from './levels';

export const TILE = 32;
export const VIEW_W = 480;
export const VIEW_H = 320;
export const ROWS = 10;

export const PLAYER_W = 20;
export const PLAYER_H = 26;
const RUN_MAX = 190;
const ACCEL_GROUND = 1500;
const ACCEL_AIR = 950;
const FRICTION = 1700;
export const GRAVITY = 1800;
export const JUMP_V = 620;
const JUMP_CUT_V = 330;
const MAX_FALL = 720;
const COYOTE = 0.1;
const BUFFER = 0.12;
export const SPRING_V = 900;
const STOMP_V = 380;
const STOMP_HELD_V = 560;
const INVULN = 1.2;
const DEATH_PAUSE = 1.1;
const CLEAR_PAUSE = 1.6;
const GRUB_SPEED = 42;
const WISP_SPEED = 46;
const WISP_RANGE = 52;

export const POINTS_SPARK = 10;
export const POINTS_STOMP = 50;
export const POINTS_CLEAR = 300;
export const POINTS_LIFE = 200;
export const SPARKS_PER_LIFE = 30;

export const TUNING: Record<Difficulty, { lives: number; enemySpeed: number }> = {
  easy: { lives: 5, enemySpeed: 0.75 },
  normal: { lives: 3, enemySpeed: 1 },
  hard: { lives: 2, enemySpeed: 1.3 },
};

const SOLID = new Set(['#', '=', '?', 'u', '*']);

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Enemy extends Box {
  kind: 'grub' | 'wisp';
  vx: number;
  vy: number;
  /** Wisps hover around this point. */
  home: { x: number; y: number };
  t: number;
  /** Seconds since stomped (null while alive). */
  squashed: number | null;
}

export interface Player extends Box {
  vx: number;
  vy: number;
  onGround: boolean;
  facing: 1 | -1;
  coyote: number;
  buffer: number;
  invuln: number;
}

export type Phase = 'play' | 'dying' | 'clear' | 'won' | 'over';

export interface LeapState {
  levelIndex: number;
  level: LevelDef;
  /** Mutable tile grid (spark boxes turn to 'u' when used, sparks vanish). */
  grid: string[][];
  cols: number;
  player: Player;
  enemies: Enemy[];
  /** Pixel positions of the start and the last lantern touched. */
  spawn: { x: number; y: number };
  checkpoint: number | null; // column of the active lantern
  /** Sparks already taken in this level, kept across lives ("x,y"). */
  taken: Set<string>;
  keys: { left: boolean; right: boolean; jump: boolean };
  lives: number;
  sparks: number;
  score: number;
  phase: Phase;
  phaseT: number;
  time: number;
  camX: number;
  difficulty: Difficulty;
  /** Little pop effects for the renderer. */
  pops: { x: number; y: number; t: number; kind: 'spark' | 'stomp' | 'bump' }[];
}

export type LeapEvent =
  | 'jump'
  | 'spark'
  | 'stomp'
  | 'bump'
  | 'spring'
  | 'hurt'
  | 'checkpoint'
  | 'life'
  | 'clear'
  | 'level'
  | 'won'
  | 'over';

const key = (x: number, y: number) => `${x},${y}`;

export function tileAt(s: Pick<LeapState, 'grid' | 'cols'>, cx: number, cy: number): string {
  if (cx < 0 || cx >= s.cols) return '#'; // level edges act as walls
  if (cy < 0) return ' ';
  if (cy >= ROWS) return ' ';
  return s.grid[cy]![cx]!;
}

const isSolid = (t: string) => SOLID.has(t);

function findChar(level: LevelDef, ch: string): { x: number; y: number } | null {
  for (let y = 0; y < level.rows.length; y++) {
    const x = level.rows[y]!.indexOf(ch);
    if (x >= 0) return { x, y };
  }
  return null;
}

/** Feet-on-tile pixel position for a character standing in cell (cx, cy). */
const standAt = (cx: number, cy: number, w: number, h: number) => ({
  x: cx * TILE + (TILE - w) / 2,
  y: (cy + 1) * TILE - h,
});

function buildEnemies(level: LevelDef, difficulty: Difficulty): Enemy[] {
  const speed = TUNING[difficulty].enemySpeed;
  const out: Enemy[] = [];
  level.rows.forEach((row, cy) => {
    for (let cx = 0; cx < row.length; cx++) {
      const ch = row[cx];
      if (ch === 'g') {
        const p = standAt(cx, cy, 24, 18);
        out.push({ kind: 'grub', ...p, w: 24, h: 18, vx: -GRUB_SPEED * speed, vy: 0, home: p, t: 0, squashed: null });
      } else if (ch === 'w') {
        const p = { x: cx * TILE + 5, y: cy * TILE + 6 };
        out.push({ kind: 'wisp', ...p, w: 22, h: 20, vx: WISP_SPEED * speed, vy: 0, home: p, t: cx, squashed: null });
      }
    }
  });
  return out;
}

function placePlayer(s: LeapState): void {
  const p = s.player;
  p.x = s.spawn.x;
  p.y = s.spawn.y;
  p.vx = 0;
  p.vy = 0;
  p.onGround = false;
  p.facing = 1;
  p.coyote = 0;
  p.buffer = 0;
  p.invuln = INVULN;
  s.camX = clampCam(s, p.x - VIEW_W * 0.35);
}

function clampCam(s: LeapState, x: number): number {
  return Math.max(0, Math.min(x, s.cols * TILE - VIEW_W));
}

/** Load level `index` into the state (keeps score, lives and sparks). */
export function loadLevel(s: LeapState, index: number): void {
  enterLevel(s, LEVELS[index]!, index);
}

function enterLevel(s: LeapState, level: LevelDef, index: number): void {
  s.levelIndex = index;
  s.level = level;
  s.cols = level.rows[0]!.length;
  s.grid = level.rows.map((r) => r.replace(/[gwS]/g, ' ').split(''));
  s.enemies = buildEnemies(level, s.difficulty);
  const start = findChar(level, 'S') ?? { x: 1, y: ROWS - 3 };
  s.spawn = standAt(start.x, start.y, PLAYER_W, PLAYER_H);
  s.checkpoint = null;
  s.taken = new Set();
  s.pops = [];
  s.phase = 'play';
  s.phaseT = 0;
  placePlayer(s);
}

export function createLeapState(difficulty: Difficulty = 'normal', levelIndex = 0): LeapState {
  const s = {
    player: { x: 0, y: 0, w: PLAYER_W, h: PLAYER_H, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0, invuln: 0 },
    keys: { left: false, right: false, jump: false },
    lives: TUNING[difficulty].lives,
    sparks: 0,
    score: 0,
    time: 0,
    camX: 0,
    difficulty,
  } as unknown as LeapState;
  loadLevel(s, levelIndex);
  return s;
}

// ---------------------------------------------------------------- input

export function pressJump(s: LeapState): void {
  s.keys.jump = true;
  s.player.buffer = BUFFER;
}

export function releaseJump(s: LeapState): void {
  s.keys.jump = false;
  // Short hop: cut the rise when the button is let go early.
  if (s.player.vy < -JUMP_CUT_V) s.player.vy = -JUMP_CUT_V;
}

// ---------------------------------------------------------------- collisions

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * Move a box along one axis and stop it at solid tiles. Ledges ('-') only
 * stop downward movement that starts above them. Returns the tile hit.
 */
function moveAxis(s: LeapState, b: Box & { vx: number; vy: number }, axis: 'x' | 'y', d: number): { cx: number; cy: number; t: string } | null {
  if (d === 0) return null;
  if (axis === 'x') {
    b.x += d;
    const edge = d > 0 ? b.x + b.w : b.x;
    const cx = Math.floor((d > 0 ? edge - 0.001 : edge) / TILE);
    for (let cy = Math.floor(b.y / TILE); cy <= Math.floor((b.y + b.h - 0.001) / TILE); cy++) {
      const t = tileAt(s, cx, cy);
      if (isSolid(t)) {
        b.x = d > 0 ? cx * TILE - b.w : (cx + 1) * TILE;
        b.vx = 0;
        return { cx, cy, t };
      }
    }
    return null;
  }
  const prevBottom = b.y + b.h;
  b.y += d;
  const edge = d > 0 ? b.y + b.h : b.y;
  const cy = Math.floor((d > 0 ? edge - 0.001 : edge) / TILE);
  for (let cx = Math.floor(b.x / TILE); cx <= Math.floor((b.x + b.w - 0.001) / TILE); cx++) {
    const t = tileAt(s, cx, cy);
    const ledge = t === '-' && d > 0 && prevBottom <= cy * TILE + 0.01;
    if (isSolid(t) || ledge) {
      b.y = d > 0 ? cy * TILE - b.h : (cy + 1) * TILE;
      b.vy = 0;
      return { cx, cy, t };
    }
  }
  return null;
}

/** Is there ground under the box (for grubs deciding to turn around)? */
function groundAhead(s: LeapState, e: Enemy, dir: number): boolean {
  const footX = dir > 0 ? e.x + e.w + 1 : e.x - 1;
  const t = tileAt(s, Math.floor(footX / TILE), Math.floor((e.y + e.h + 2) / TILE));
  return isSolid(t) || t === '-';
}

// ---------------------------------------------------------------- simulation

function hurt(s: LeapState, events: LeapEvent[]): void {
  if (s.phase !== 'play') return;
  s.phase = 'dying';
  s.phaseT = 0;
  s.player.vx = 0;
  s.player.vy = -420;
  events.push('hurt');
}

function addSparks(s: LeapState, n: number, events: LeapEvent[]): void {
  const before = Math.floor(s.sparks / SPARKS_PER_LIFE);
  s.sparks += n;
  s.score += POINTS_SPARK * n;
  events.push('spark');
  if (Math.floor(s.sparks / SPARKS_PER_LIFE) > before) {
    s.lives += 1;
    events.push('life');
  }
}

function stepPlayer(s: LeapState, dt: number, events: LeapEvent[]): void {
  const p = s.player;
  const k = s.keys;
  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);

  // Horizontal: accelerate towards the input, or brake.
  if (dir !== 0) {
    p.facing = dir as 1 | -1;
    const accel = p.onGround ? ACCEL_GROUND : ACCEL_AIR;
    // Turning around is snappier than speeding up.
    const boost = Math.sign(p.vx) === -dir ? 1.8 : 1;
    p.vx = Math.max(-RUN_MAX, Math.min(RUN_MAX, p.vx + dir * accel * boost * dt));
  } else if (p.onGround) {
    const f = FRICTION * dt;
    p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
  }

  // Jumping with coyote time and a short input buffer.
  p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - dt);
  p.buffer = Math.max(0, p.buffer - dt);
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -JUMP_V;
    p.buffer = 0;
    p.coyote = 0;
    p.onGround = false;
    events.push('jump');
  }

  p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

  moveAxis(s, p, 'x', p.vx * dt);
  const hit = moveAxis(s, p, 'y', p.vy * dt);
  p.onGround = false;
  if (hit) {
    if (hit.cy * TILE >= p.y + p.h - 0.5) {
      // Landed.
      if (hit.t === '*') {
        p.vy = -SPRING_V;
        events.push('spring');
      } else {
        p.onGround = true;
      }
    } else if (hit.t === '?') {
      // Bumped a spark box from below.
      s.grid[hit.cy]![hit.cx] = 'u';
      addSparks(s, 1, events);
      s.pops.push({ x: hit.cx * TILE + TILE / 2, y: hit.cy * TILE - 8, t: 0, kind: 'bump' });
      events.push('bump');
    }
  }

  // Sparks, thorns, lanterns and the beacon in the cells the player touches.
  const x0 = Math.floor(p.x / TILE);
  const x1 = Math.floor((p.x + p.w - 0.001) / TILE);
  const y0 = Math.floor(p.y / TILE);
  const y1 = Math.floor((p.y + p.h - 0.001) / TILE);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const t = tileAt(s, cx, cy);
      if (t === 'o') {
        s.grid[cy]![cx] = ' ';
        s.taken.add(key(cx, cy));
        addSparks(s, 1, events);
        s.pops.push({ x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2, t: 0, kind: 'spark' });
      } else if (t === '^') {
        // Thorns fill the lower part of their tile; grazing the tips is forgiven.
        const inX = p.x + p.w > cx * TILE + 5 && p.x < (cx + 1) * TILE - 5;
        if (inX && p.y + p.h > cy * TILE + 20 && p.invuln <= 0) hurt(s, events);
      } else if (t === 'K' && s.checkpoint !== cx) {
        s.checkpoint = cx;
        s.spawn = standAt(cx, cy, PLAYER_W, PLAYER_H);
        events.push('checkpoint');
      } else if (t === 'F' && s.phase === 'play') {
        s.phase = 'clear';
        s.phaseT = 0;
        s.score += POINTS_CLEAR;
        p.vx = 0;
        events.push('clear');
      }
    }
  }

  if (p.y > ROWS * TILE + 40) hurt(s, events);
}

function stepEnemies(s: LeapState, dt: number, events: LeapEvent[]): void {
  const p = s.player;
  for (const e of s.enemies) {
    if (e.squashed !== null) {
      e.squashed += dt;
      continue;
    }
    // Only simulate enemies near the screen, so they wait for you.
    if (e.x < s.camX - TILE * 3 || e.x > s.camX + VIEW_W + TILE * 3) continue;
    e.t += dt;
    if (e.kind === 'grub') {
      const dir = Math.sign(e.vx);
      if (!groundAhead(s, e, dir)) e.vx = -e.vx;
      const speed = e.vx;
      if (moveAxis(s, e, 'x', speed * dt)) e.vx = -speed;
      e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
      moveAxis(s, e, 'y', e.vy * dt);
    } else {
      e.x += e.vx * dt;
      if (Math.abs(e.x - e.home.x) > WISP_RANGE) {
        e.x = e.home.x + Math.sign(e.x - e.home.x) * WISP_RANGE;
        e.vx = -e.vx;
      }
      e.y = e.home.y + Math.sin(e.t * 2.2) * 14;
    }

    if (s.phase !== 'play' || !overlaps(p, e)) continue;
    const fromAbove = p.vy > 0 && p.y + p.h - e.y < 14;
    // Side hits use a slightly smaller box, so near misses feel fair.
    if (!fromAbove && !overlaps(p, { x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 3 })) continue;
    if (fromAbove) {
      e.squashed = 0;
      p.vy = -(s.keys.jump ? STOMP_HELD_V : STOMP_V);
      s.score += POINTS_STOMP;
      s.pops.push({ x: e.x + e.w / 2, y: e.y, t: 0, kind: 'stomp' });
      events.push('stomp');
    } else if (p.invuln <= 0) {
      hurt(s, events);
    }
  }
  s.enemies = s.enemies.filter((e) => e.squashed === null || e.squashed < 0.5);
}

export function stepLeap(s: LeapState, dt: number): LeapEvent[] {
  const events: LeapEvent[] = [];
  if (s.phase === 'won' || s.phase === 'over') return events;
  s.time += dt;
  s.phaseT += dt;
  for (const pop of s.pops) pop.t += dt;
  s.pops = s.pops.filter((pop) => pop.t < 0.6);
  const p = s.player;

  if (s.phase === 'dying') {
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);
    p.y += p.vy * dt;
    if (s.phaseT >= DEATH_PAUSE) {
      s.lives -= 1;
      if (s.lives <= 0) {
        s.phase = 'over';
        events.push('over');
        return events;
      }
      // Respawn at the last lantern; enemies come back, taken sparks don't.
      const taken = s.taken;
      const checkpoint = s.checkpoint;
      const spawn = s.spawn;
      const grid = s.grid;
      enterLevel(s, s.level, s.levelIndex);
      s.grid = grid;
      s.taken = taken;
      s.checkpoint = checkpoint;
      s.spawn = spawn;
      placePlayer(s);
    }
    return events;
  }

  if (s.phase === 'clear') {
    if (s.phaseT >= CLEAR_PAUSE) {
      if (s.levelIndex + 1 < LEVELS.length) {
        loadLevel(s, s.levelIndex + 1);
        events.push('level');
      } else {
        s.score += POINTS_LIFE * s.lives;
        s.phase = 'won';
        events.push('won');
      }
    }
    return events;
  }

  p.invuln = Math.max(0, p.invuln - dt);
  stepPlayer(s, dt, events);
  if (s.phase === 'play') stepEnemies(s, dt, events);

  // Camera leads a little in the direction you face.
  const target = clampCam(s, p.x + p.w / 2 - VIEW_W * (p.facing > 0 ? 0.38 : 0.62));
  s.camX += (target - s.camX) * Math.min(1, dt * 6);
  return events;
}
