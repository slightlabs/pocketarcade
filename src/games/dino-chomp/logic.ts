/**
 * Dino Chomp rules (original side-scrolling platformer).
 *
 * Tile legend (levels.ts):
 *   '#' ground   '=' rock block   '-' ledge you can jump up through
 *   'c' crate (chomp it open for a star)   '?' egg block (bump from below for a star)
 *   '*' bouncy mushroom pad   '^' spikes (hurt)   '~' fire (hurt)
 *   'o' star   'S' start   'K' checkpoint nest   'T' trophy (goal)
 * Creatures:
 *   'b' beetle (walks, turns at edges)   'r' robot (walks; too hard to stomp, chomp it)
 *   'm' mushroom (hops on the spot)   'p' spider (drops on its thread and climbs back)
 *   'v' bird (flies to and fro)   'a' alien eye (floats in a loop)
 *
 * Moves: run, jump (hold for higher), Chomp on the ground bites whatever is in
 * front, Chomp in the air spins you round, hitting everything close and slowing
 * your fall once per jump. Landing on a creature squashes it (robots just clank).
 *
 * Scoring: star +10, squash or chomp +50 (robots +100), world cleared +300, and
 * at the end +200 for every life left. Every 30 stars gives an extra life.
 */
import type { Difficulty } from '../shared/difficulty';
import { LEVELS, type LevelDef } from './levels';

export const TILE = 32;
export const VIEW_W = 480;
export const VIEW_H = 320;
export const ROWS = 10;

export const PLAYER_W = 24;
export const PLAYER_H = 28;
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
const CLEAR_PAUSE = 1.8;

/** Bite: how long the jaws stay open and reach past the snout. */
export const BITE_T = 0.22;
export const BITE_REACH = 24;
const BITE_COOLDOWN = 0.3;
/** Spin: how long it lasts, how far round you it reaches, and the slowed fall. */
export const SPIN_T = 0.45;
export const SPIN_REACH = 14;
const SPIN_FALL = 90;

const BEETLE_SPEED = 42;
const ROBOT_SPEED = 58;
const BIRD_SPEED = 60;
const BIRD_RANGE = 70;
const SPIDER_DROP = 84;
const HOP_EVERY = 1.6;
const HOP_V = 470;

export const POINTS_STAR = 10;
export const POINTS_SQUASH = 50;
export const POINTS_ROBOT = 100;
export const POINTS_CLEAR = 300;
export const POINTS_LIFE = 200;
export const STARS_PER_LIFE = 30;

export const TUNING: Record<Difficulty, { lives: number; enemySpeed: number }> = {
  easy: { lives: 5, enemySpeed: 0.75 },
  normal: { lives: 3, enemySpeed: 1 },
  hard: { lives: 2, enemySpeed: 1.3 },
};

const SOLID = new Set(['#', '=', '?', 'u', '*', 'c']);
const CREATURES = 'brmpva';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type CreatureKind = 'beetle' | 'robot' | 'mushroom' | 'spider' | 'bird' | 'alien';

export interface Creature extends Box {
  kind: CreatureKind;
  vx: number;
  vy: number;
  /** Fliers and spiders move around this point. */
  home: { x: number; y: number };
  t: number;
  onGround: boolean;
  /** Seconds since defeated (null while alive). */
  gone: number | null;
  /** How it was beaten, for the renderer. */
  how: 'squash' | 'chomp' | null;
}

export interface Player extends Box {
  vx: number;
  vy: number;
  onGround: boolean;
  facing: 1 | -1;
  coyote: number;
  buffer: number;
  invuln: number;
  /** Seconds left of an open-jaw bite (0 when shut). */
  bite: number;
  biteCool: number;
  /** Seconds left of a spin (0 when not spinning). */
  spin: number;
  /** One spin per jump. */
  spinUsed: boolean;
}

export type Phase = 'play' | 'dying' | 'clear' | 'won' | 'over';

export interface DinoState {
  levelIndex: number;
  level: LevelDef;
  /** Mutable tile grid (egg blocks turn to 'u', stars and crates vanish). */
  grid: string[][];
  cols: number;
  player: Player;
  creatures: Creature[];
  spawn: { x: number; y: number };
  checkpoint: number | null;
  keys: { left: boolean; right: boolean; jump: boolean };
  lives: number;
  stars: number;
  score: number;
  phase: Phase;
  phaseT: number;
  time: number;
  camX: number;
  difficulty: Difficulty;
  /** Gravity scale for this world (lighter in space). */
  gravity: number;
  pops: { x: number; y: number; t: number; text: string }[];
}

export type DinoEvent =
  | 'jump'
  | 'star'
  | 'squash'
  | 'chomp'
  | 'bite'
  | 'spin'
  | 'clank'
  | 'crate'
  | 'bump'
  | 'spring'
  | 'hurt'
  | 'checkpoint'
  | 'life'
  | 'clear'
  | 'level'
  | 'won'
  | 'over';

export function tileAt(s: Pick<DinoState, 'grid' | 'cols'>, cx: number, cy: number): string {
  if (cx < 0 || cx >= s.cols) return '#';
  if (cy < 0 || cy >= ROWS) return ' ';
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

const standAt = (cx: number, cy: number, w: number, h: number) => ({
  x: cx * TILE + (TILE - w) / 2,
  y: (cy + 1) * TILE - h,
});

const SIZES: Record<CreatureKind, [number, number]> = {
  beetle: [26, 18],
  robot: [22, 28],
  mushroom: [24, 22],
  spider: [22, 18],
  bird: [26, 18],
  alien: [22, 22],
};

function buildCreatures(level: LevelDef, difficulty: Difficulty): Creature[] {
  const speed = TUNING[difficulty].enemySpeed;
  const out: Creature[] = [];
  const kinds: Record<string, CreatureKind> = { b: 'beetle', r: 'robot', m: 'mushroom', p: 'spider', v: 'bird', a: 'alien' };
  level.rows.forEach((row, cy) => {
    for (let cx = 0; cx < row.length; cx++) {
      const kind = kinds[row[cx]!];
      if (!kind) continue;
      const [w, h] = SIZES[kind];
      const grounded = kind === 'beetle' || kind === 'robot' || kind === 'mushroom';
      const p = grounded ? standAt(cx, cy, w, h) : { x: cx * TILE + (TILE - w) / 2, y: cy * TILE + (TILE - h) / 2 };
      const vx = kind === 'beetle' ? -BEETLE_SPEED : kind === 'robot' ? -ROBOT_SPEED : kind === 'bird' ? BIRD_SPEED : 0;
      out.push({ kind, ...p, w, h, vx: vx * speed, vy: 0, home: { ...p }, t: cx * 0.37, onGround: false, gone: null, how: null });
    }
  });
  return out;
}

function clampCam(s: DinoState, x: number): number {
  return Math.max(0, Math.min(x, s.cols * TILE - VIEW_W));
}

function placePlayer(s: DinoState): void {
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
  p.bite = 0;
  p.biteCool = 0;
  p.spin = 0;
  p.spinUsed = false;
  s.camX = clampCam(s, p.x - VIEW_W * 0.35);
}

/** Load world `index` (keeps score, lives and stars). */
export function loadLevel(s: DinoState, index: number): void {
  enterLevel(s, LEVELS[index]!, index);
}

function enterLevel(s: DinoState, level: LevelDef, index: number): void {
  s.levelIndex = index;
  s.level = level;
  s.gravity = level.gravity ?? 1;
  s.cols = level.rows[0]!.length;
  s.grid = level.rows.map((r) => r.replace(new RegExp(`[${CREATURES}S]`, 'g'), ' ').split(''));
  s.creatures = buildCreatures(level, s.difficulty);
  const start = findChar(level, 'S') ?? { x: 1, y: ROWS - 3 };
  s.spawn = standAt(start.x, start.y, PLAYER_W, PLAYER_H);
  s.checkpoint = null;
  s.pops = [];
  s.phase = 'play';
  s.phaseT = 0;
  placePlayer(s);
}

export function createDinoState(difficulty: Difficulty = 'normal', levelIndex = 0): DinoState {
  const s = {
    player: { x: 0, y: 0, w: PLAYER_W, h: PLAYER_H },
    keys: { left: false, right: false, jump: false },
    lives: TUNING[difficulty].lives,
    stars: 0,
    score: 0,
    time: 0,
    camX: 0,
    difficulty,
  } as unknown as DinoState;
  loadLevel(s, levelIndex);
  return s;
}

/** Jump speed for the current world, so a jump is always about 3 tiles high. */
export const jumpSpeed = (gravity: number) => JUMP_V * Math.sqrt(gravity);

// ---------------------------------------------------------------- input

export function pressJump(s: DinoState): void {
  s.keys.jump = true;
  s.player.buffer = BUFFER;
}

export function releaseJump(s: DinoState): void {
  s.keys.jump = false;
  const cut = JUMP_CUT_V * Math.sqrt(s.gravity);
  if (s.player.vy < -cut) s.player.vy = -cut;
}

/** Chomp: a bite on the ground, a spin in the air. Returns the move made, if any. */
export function chomp(s: DinoState): 'bite' | 'spin' | null {
  const p = s.player;
  if (s.phase !== 'play' || p.spin > 0) return null;
  if (p.onGround || p.coyote > 0) {
    if (p.biteCool > 0) return null;
    p.bite = BITE_T;
    p.biteCool = BITE_COOLDOWN;
    return 'bite';
  }
  if (p.spinUsed) return null;
  p.spin = SPIN_T;
  p.spinUsed = true;
  return 'spin';
}

// ---------------------------------------------------------------- collisions

export const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** The area a bite or spin hits right now, or null. */
export function attackBox(p: Player): Box | null {
  if (p.spin > 0) return { x: p.x - SPIN_REACH, y: p.y - SPIN_REACH / 2, w: p.w + SPIN_REACH * 2, h: p.h + SPIN_REACH };
  if (p.bite > 0) {
    return { x: p.facing > 0 ? p.x + p.w - 4 : p.x - BITE_REACH + 4, y: p.y - 2, w: BITE_REACH, h: p.h * 0.75 };
  }
  return null;
}

function moveAxis(s: DinoState, b: Box & { vx: number; vy: number }, axis: 'x' | 'y', d: number): { cx: number; cy: number; t: string } | null {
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

function groundAhead(s: DinoState, e: Creature, dir: number): boolean {
  const footX = dir > 0 ? e.x + e.w + 1 : e.x - 1;
  const t = tileAt(s, Math.floor(footX / TILE), Math.floor((e.y + e.h + 2) / TILE));
  return isSolid(t) || t === '-';
}

// ---------------------------------------------------------------- simulation

function hurt(s: DinoState, events: DinoEvent[]): void {
  if (s.phase !== 'play') return;
  s.phase = 'dying';
  s.phaseT = 0;
  s.player.vx = 0;
  s.player.vy = -420;
  s.player.bite = 0;
  s.player.spin = 0;
  events.push('hurt');
}

function addStars(s: DinoState, n: number, events: DinoEvent[]): void {
  const before = Math.floor(s.stars / STARS_PER_LIFE);
  s.stars += n;
  s.score += POINTS_STAR * n;
  events.push('star');
  if (Math.floor(s.stars / STARS_PER_LIFE) > before) {
    s.lives += 1;
    events.push('life');
  }
}

function defeat(s: DinoState, e: Creature, how: 'squash' | 'chomp', events: DinoEvent[]): void {
  e.gone = 0;
  e.how = how;
  const pts = e.kind === 'robot' ? POINTS_ROBOT : POINTS_SQUASH;
  s.score += pts;
  s.pops.push({ x: e.x + e.w / 2, y: e.y, t: 0, text: `+${pts}` });
  events.push(how);
}

/** Bites and spins break crates they touch. */
function breakCrates(s: DinoState, box: Box, events: DinoEvent[]): void {
  for (let cy = Math.floor(box.y / TILE); cy <= Math.floor((box.y + box.h - 0.001) / TILE); cy++) {
    for (let cx = Math.floor(box.x / TILE); cx <= Math.floor((box.x + box.w - 0.001) / TILE); cx++) {
      if (tileAt(s, cx, cy) !== 'c') continue;
      s.grid[cy]![cx] = ' ';
      addStars(s, 1, events);
      s.pops.push({ x: cx * TILE + TILE / 2, y: cy * TILE, t: 0, text: '+10' });
      events.push('crate');
    }
  }
}

function stepPlayer(s: DinoState, dt: number, events: DinoEvent[]): void {
  const p = s.player;
  const k = s.keys;
  const g = GRAVITY * s.gravity;
  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);

  p.bite = Math.max(0, p.bite - dt);
  p.biteCool = Math.max(0, p.biteCool - dt);
  p.spin = Math.max(0, p.spin - dt);

  if (dir !== 0) {
    // No turning round mid-bite, so the jaws stay where you aimed them.
    if (p.bite <= 0) p.facing = dir as 1 | -1;
    const accel = p.onGround ? ACCEL_GROUND : ACCEL_AIR;
    const boost = Math.sign(p.vx) === -dir ? 1.8 : 1;
    p.vx = Math.max(-RUN_MAX, Math.min(RUN_MAX, p.vx + dir * accel * boost * dt));
  } else if (p.onGround) {
    const f = FRICTION * dt;
    p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
  }

  p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - dt);
  p.buffer = Math.max(0, p.buffer - dt);
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -jumpSpeed(s.gravity);
    p.buffer = 0;
    p.coyote = 0;
    p.onGround = false;
    events.push('jump');
  }

  p.vy = Math.min(MAX_FALL * Math.sqrt(s.gravity), p.vy + g * dt);
  if (p.spin > 0 && p.vy > SPIN_FALL) p.vy = SPIN_FALL;

  moveAxis(s, p, 'x', p.vx * dt);
  const hit = moveAxis(s, p, 'y', p.vy * dt);
  p.onGround = false;
  if (hit) {
    if (hit.cy * TILE >= p.y + p.h - 0.5) {
      if (hit.t === '*') {
        p.vy = -SPRING_V * Math.sqrt(s.gravity);
        p.spinUsed = false;
        events.push('spring');
      } else {
        p.onGround = true;
        p.spinUsed = false;
      }
    } else if (hit.t === '?') {
      s.grid[hit.cy]![hit.cx] = 'u';
      addStars(s, 1, events);
      s.pops.push({ x: hit.cx * TILE + TILE / 2, y: hit.cy * TILE - 8, t: 0, text: '+10' });
      events.push('bump');
    }
  }

  const atk = attackBox(p);
  if (atk) breakCrates(s, atk, events);

  const x0 = Math.floor(p.x / TILE);
  const x1 = Math.floor((p.x + p.w - 0.001) / TILE);
  const y0 = Math.floor(p.y / TILE);
  const y1 = Math.floor((p.y + p.h - 0.001) / TILE);
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const t = tileAt(s, cx, cy);
      if (t === 'o') {
        s.grid[cy]![cx] = ' ';
        addStars(s, 1, events);
        s.pops.push({ x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2, t: 0, text: '+10' });
      } else if (t === '^' || t === '~') {
        // Hazards fill the lower part of their tile; grazing the tips is forgiven.
        const inX = p.x + p.w > cx * TILE + 5 && p.x < (cx + 1) * TILE - 5;
        if (inX && p.y + p.h > cy * TILE + 18 && p.invuln <= 0) hurt(s, events);
      } else if (t === 'K' && s.checkpoint !== cx) {
        s.checkpoint = cx;
        s.spawn = standAt(cx, cy, PLAYER_W, PLAYER_H);
        events.push('checkpoint');
      } else if (t === 'T' && s.phase === 'play') {
        s.phase = 'clear';
        s.phaseT = 0;
        s.score += POINTS_CLEAR;
        p.vx = 0;
        p.bite = 0;
        p.spin = 0;
        events.push('clear');
      }
    }
  }

  if (p.y > ROWS * TILE + 40) hurt(s, events);
}

function moveCreature(s: DinoState, e: Creature, dt: number, speed: number): void {
  const g = GRAVITY * s.gravity;
  switch (e.kind) {
    case 'beetle':
    case 'robot': {
      if (e.onGround && !groundAhead(s, e, Math.sign(e.vx))) e.vx = -e.vx;
      const v = e.vx;
      if (moveAxis(s, e, 'x', v * dt)) e.vx = -v;
      e.vy = Math.min(MAX_FALL, e.vy + g * dt);
      e.onGround = !!moveAxis(s, e, 'y', e.vy * dt) && e.vy === 0;
      break;
    }
    case 'mushroom': {
      if (e.onGround && e.t % HOP_EVERY < dt) e.vy = -HOP_V * Math.sqrt(s.gravity);
      e.vy = Math.min(MAX_FALL, e.vy + g * dt);
      const hit = moveAxis(s, e, 'y', e.vy * dt);
      e.onGround = !!hit && hit.cy * TILE >= e.y + e.h - 0.5;
      break;
    }
    case 'spider': {
      // Drop down on the thread, pause, climb back up.
      const cycle = 3.2 / speed;
      const k = (e.t % cycle) / cycle;
      const drop = k < 0.35 ? k / 0.35 : k < 0.55 ? 1 : k < 0.9 ? 1 - (k - 0.55) / 0.35 : 0;
      e.y = e.home.y + drop * SPIDER_DROP;
      break;
    }
    case 'bird': {
      e.x += e.vx * dt;
      if (Math.abs(e.x - e.home.x) > BIRD_RANGE) {
        e.x = e.home.x + Math.sign(e.x - e.home.x) * BIRD_RANGE;
        e.vx = -e.vx;
      }
      e.y = e.home.y + Math.sin(e.t * 3) * 10;
      break;
    }
    case 'alien': {
      e.x = e.home.x + Math.cos(e.t * 1.6 * speed) * 30;
      e.y = e.home.y + Math.sin(e.t * 1.6 * speed) * 22;
      break;
    }
  }
}

function stepCreatures(s: DinoState, dt: number, events: DinoEvent[]): void {
  const p = s.player;
  const speed = TUNING[s.difficulty].enemySpeed;
  const atk = attackBox(p);
  for (const e of s.creatures) {
    if (e.gone !== null) {
      e.gone += dt;
      continue;
    }
    // Only creatures near the screen move, so they wait for you.
    if (e.x < s.camX - TILE * 3 || e.x > s.camX + VIEW_W + TILE * 3) continue;
    e.t += dt;
    moveCreature(s, e, dt, speed);
    if (e.y > ROWS * TILE + 40) {
      e.gone = 1;
      continue;
    }

    if (s.phase !== 'play') continue;
    if (atk && overlaps(atk, e)) {
      defeat(s, e, 'chomp', events);
      continue;
    }
    if (!overlaps(p, e)) continue;
    const fromAbove = p.vy > 0 && p.y + p.h - e.y < 14;
    if (!fromAbove && !overlaps(p, { x: e.x + 3, y: e.y + 3, w: e.w - 6, h: e.h - 3 })) continue;
    if (fromAbove) {
      p.vy = -(s.keys.jump ? STOMP_HELD_V : STOMP_V) * Math.sqrt(s.gravity);
      p.spinUsed = false;
      if (e.kind === 'robot') {
        // Too tough to squash: you bounce off its metal head.
        s.pops.push({ x: e.x + e.w / 2, y: e.y, t: 0, text: 'clank!' });
        events.push('clank');
      } else {
        defeat(s, e, 'squash', events);
      }
    } else if (p.invuln <= 0) {
      hurt(s, events);
    }
  }
  s.creatures = s.creatures.filter((e) => e.gone === null || e.gone < 0.5);
}

export function stepDino(s: DinoState, dt: number): DinoEvent[] {
  const events: DinoEvent[] = [];
  if (s.phase === 'won' || s.phase === 'over') return events;
  s.time += dt;
  s.phaseT += dt;
  for (const pop of s.pops) pop.t += dt;
  s.pops = s.pops.filter((pop) => pop.t < 0.7);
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
      // Back to the last nest; creatures return, collected stars and crates don't.
      const { grid, checkpoint, spawn } = s;
      enterLevel(s, s.level, s.levelIndex);
      s.grid = grid;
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
  if (s.phase === 'play') stepCreatures(s, dt, events);

  const target = clampCam(s, p.x + p.w / 2 - VIEW_W * (p.facing > 0 ? 0.38 : 0.62));
  s.camX += (target - s.camX) * Math.min(1, dt * 6);
  return events;
}
