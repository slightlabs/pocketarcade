/**
 * Lumen Ward rules: a tower-defence game where the towers are also the maze.
 *
 * - Shadows enter at the top and walk to the lantern at the bottom along the
 *   shortest open path. Every tower is a wall, so where you build decides the
 *   route. A tower that would seal the path completely can't be built.
 * - Four towers: Beam (long range, one target), Pulse (hits everything near),
 *   Frost (slows), Prism (no attack; boosts the towers around it).
 * - Twenty waves; a boss every fifth. Each shadow that reaches the lantern
 *   costs lives (a boss costs five).
 * - Everything here is pure and deterministic so it can be unit-tested and
 *   played by a bot.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 9;
export const ROWS = 13;
export const WAVES = 20;
export const ENTRY = { c: 4, r: 0 };
export const EXIT = { c: 4, r: ROWS - 1 };
export const MAX_LEVEL = 3;

export type TowerKind = 'beam' | 'pulse' | 'frost' | 'prism';
export const TOWER_KINDS: TowerKind[] = ['beam', 'pulse', 'frost', 'prism'];

export const TOWERS: Record<TowerKind, { name: string; cost: number; range: number; dmg: number; rate: number; blurb: string }> = {
  beam: { name: 'Beam', cost: 50, range: 2.6, dmg: 15, rate: 0.6, blurb: 'Long range' },
  pulse: { name: 'Pulse', cost: 70, range: 1.6, dmg: 9, rate: 1, blurb: 'Hits all near' },
  frost: { name: 'Frost', cost: 40, range: 2, dmg: 3, rate: 0.8, blurb: 'Slows' },
  prism: { name: 'Prism', cost: 60, range: 0, dmg: 0, rate: 0, blurb: 'Boosts others' },
};

export type EnemyKind = 'wisp' | 'runner' | 'brute' | 'boss';
export const ENEMIES: Record<EnemyKind, { hp: number; speed: number; reward: number; lives: number }> = {
  wisp: { hp: 30, speed: 1.1, reward: 5, lives: 1 },
  runner: { hp: 18, speed: 2, reward: 4, lives: 1 },
  brute: { hp: 95, speed: 0.65, reward: 12, lives: 2 },
  boss: { hp: 420, speed: 0.55, reward: 60, lives: 5 },
};

export const SETTINGS: Record<Difficulty, { lives: number; gold: number; hp: number }> = {
  easy: { lives: 25, gold: 170, hp: 0.75 },
  normal: { lives: 20, gold: 140, hp: 1.12 },
  hard: { lives: 15, gold: 120, hp: 1.38 },
};

const SLOW = { factor: 0.5, time: 1.5 };
const BOOST = { dmg: 1.35, range: 0.4 };

export interface Tower {
  kind: TowerKind;
  c: number;
  r: number;
  level: number;
  spent: number;
  cooldown: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  /** Position in cell units; a cell's centre is (c + 0.5, r + 0.5). */
  x: number;
  y: number;
  /** The cell it is walking to. */
  to: { c: number; r: number };
  slow: number;
}

export type Fx =
  | { kind: 'beam'; x1: number; y1: number; x2: number; y2: number; age: number }
  | { kind: 'ring'; x: number; y: number; r: number; color: 'pulse' | 'frost'; age: number }
  | { kind: 'pop'; x: number; y: number; big: boolean; age: number }
  | { kind: 'leak'; age: number };

export interface WardState {
  /** 0 empty, 1 rock; towers are tracked separately. */
  rocks: Uint8Array;
  towers: Tower[];
  enemies: Enemy[];
  dist: Int16Array;
  wave: number; // waves started so far
  phase: 'build' | 'wave' | 'won' | 'lost';
  queue: { kind: EnemyKind; delay: number }[];
  spawnTimer: number;
  lives: number;
  gold: number;
  score: number;
  kills: number;
  nextId: number;
  hpScale: number;
  fx: Fx[];
  difficulty: Difficulty;
}

const idx = (c: number, r: number) => r * COLS + c;
const inside = (c: number, r: number) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
const DIRS = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
] as const;

export const towerAt = (s: WardState, c: number, r: number) => s.towers.find((t) => t.c === c && t.r === r);
const blocked = (s: WardState, c: number, r: number) => !!s.rocks[idx(c, r)] || !!towerAt(s, c, r);

/** Steps from each cell to the lantern (-1 where unreachable). */
export function distanceField(s: WardState, extra?: { c: number; r: number }): Int16Array {
  const d = new Int16Array(COLS * ROWS).fill(-1);
  const isWall = (c: number, r: number) => blocked(s, c, r) || (extra !== undefined && extra.c === c && extra.r === r);
  if (isWall(EXIT.c, EXIT.r)) return d;
  const q = [EXIT.c, EXIT.r];
  d[idx(EXIT.c, EXIT.r)] = 0;
  for (let h = 0; h < q.length; h += 2) {
    const c = q[h]!;
    const r = q[h + 1]!;
    for (const [dc, dr] of DIRS) {
      const nc = c + dc;
      const nr = r + dr;
      if (!inside(nc, nr) || isWall(nc, nr) || d[idx(nc, nr)]! >= 0) continue;
      d[idx(nc, nr)] = d[idx(c, r)]! + 1;
      q.push(nc, nr);
    }
  }
  return d;
}

export function createWardState(rng: () => number, difficulty: Difficulty = 'normal'): WardState {
  const cfg = SETTINGS[difficulty];
  const s: WardState = {
    rocks: new Uint8Array(COLS * ROWS),
    towers: [],
    enemies: [],
    dist: new Int16Array(COLS * ROWS),
    wave: 0,
    phase: 'build',
    queue: [],
    spawnTimer: 0,
    lives: cfg.lives,
    gold: cfg.gold,
    score: 0,
    kills: 0,
    nextId: 1,
    hpScale: cfg.hp,
    fx: [],
    difficulty,
  };
  // Scatter a few rocks to give every map its own shape, keeping a path open.
  const want = 6 + Math.floor(rng() * 4);
  for (let tries = 0, placed = 0; placed < want && tries < 200; tries++) {
    const c = Math.floor(rng() * COLS);
    const r = 2 + Math.floor(rng() * (ROWS - 4));
    if (s.rocks[idx(c, r)]) continue;
    s.rocks[idx(c, r)] = 1;
    if (distanceField(s)[idx(ENTRY.c, ENTRY.r)]! < 0) s.rocks[idx(c, r)] = 0;
    else placed++;
  }
  s.dist = distanceField(s);
  return s;
}

/** The state between waves as plain JSON, so a run can start again from that wave. */
export function packWard(s: WardState): unknown {
  return { rocks: [...s.rocks], towers: s.towers, wave: s.wave, lives: s.lives, gold: s.gold, score: s.score, kills: s.kills };
}

/** Rebuild a packed state, with at least half the starting lives. Null if it isn't a valid one. */
export function unpackWard(v: unknown, difficulty: Difficulty): WardState | null {
  const p = v as Partial<Record<'wave' | 'lives' | 'gold' | 'score' | 'kills', number>> & { rocks?: number[]; towers?: Tower[] } | null;
  if (!p || !Array.isArray(p.rocks) || p.rocks.length !== COLS * ROWS || !Array.isArray(p.towers)) return null;
  const { wave, lives, gold, score, kills } = p;
  if (![wave, lives, gold, score, kills].every(Number.isFinite) || wave! < 1 || wave! >= WAVES) return null;
  if (!p.towers.every((t) => t && t.kind in TOWERS && inside(t.c, t.r) && t.level >= 1 && t.level <= MAX_LEVEL)) return null;
  const s = createWardState(() => 0.5, difficulty);
  s.rocks = Uint8Array.from(p.rocks);
  s.towers = p.towers.map((t) => ({ ...t, cooldown: 0 }));
  Object.assign(s, { wave, gold, score, kills, lives: Math.max(lives!, Math.ceil(SETTINGS[difficulty].lives / 2)) });
  s.dist = distanceField(s);
  return s.dist[idx(ENTRY.c, ENTRY.r)]! < 0 ? null : s;
}

/** The shadows of wave `w` (1-based), in spawn order. */
export function waveList(w: number): { kind: EnemyKind; delay: number }[] {
  const out: { kind: EnemyKind; delay: number }[] = [];
  const count = 5 + w;
  for (let i = 0; i < count; i++) {
    let kind: EnemyKind = 'wisp';
    if (w >= 3 && i % 3 === 2) kind = 'runner';
    if (w >= 4 && i % 5 === 4) kind = 'brute';
    out.push({ kind, delay: kind === 'runner' ? 0.5 : kind === 'brute' ? 1.1 : 0.8 });
  }
  if (w % 5 === 0) out.push({ kind: 'boss', delay: 1.5 });
  return out;
}

export const waveHp = (s: WardState, w: number) => s.hpScale * (1 + 0.25 * (w - 1) + 0.032 * (w - 1) ** 2);

/** Why a tower can't go here, or '' if it can (ignoring gold). */
export function placeProblem(s: WardState, c: number, r: number): string {
  if (!inside(c, r)) return 'Off the board';
  if ((c === ENTRY.c && r === ENTRY.r) || (c === EXIT.c && r === EXIT.r)) return 'Keep the gate clear';
  if (s.rocks[idx(c, r)]) return 'Rock';
  if (towerAt(s, c, r)) return 'Taken';
  if (s.enemies.some((e) => (e.to.c === c && e.to.r === r) || (Math.floor(e.x) === c && Math.floor(e.y) === r))) return 'Shadow in the way';
  const d = distanceField(s, { c, r });
  if (d[idx(ENTRY.c, ENTRY.r)]! < 0) return 'Would block the path';
  if (s.enemies.some((e) => d[idx(e.to.c, e.to.r)]! < 0)) return 'Would trap a shadow';
  return '';
}

export function build(s: WardState, kind: TowerKind, c: number, r: number): boolean {
  const cost = TOWERS[kind].cost;
  if (s.phase === 'won' || s.phase === 'lost' || s.gold < cost || placeProblem(s, c, r)) return false;
  s.gold -= cost;
  s.towers.push({ kind, c, r, level: 1, spent: cost, cooldown: 0 });
  s.dist = distanceField(s);
  return true;
}

export const upgradeCost = (t: Tower) => (t.level >= MAX_LEVEL ? 0 : Math.round(TOWERS[t.kind].cost * (0.8 + 0.4 * (t.level - 1))));
export const sellValue = (t: Tower) => Math.floor(t.spent * 0.7);

export function upgrade(s: WardState, c: number, r: number): boolean {
  const t = towerAt(s, c, r);
  if (!t || t.level >= MAX_LEVEL || s.phase === 'won' || s.phase === 'lost') return false;
  const cost = upgradeCost(t);
  if (s.gold < cost) return false;
  s.gold -= cost;
  t.spent += cost;
  t.level++;
  return true;
}

export function sell(s: WardState, c: number, r: number): boolean {
  const t = towerAt(s, c, r);
  if (!t || s.phase === 'won' || s.phase === 'lost') return false;
  s.gold += sellValue(t);
  s.towers = s.towers.filter((x) => x !== t);
  s.dist = distanceField(s);
  return true;
}

/** Effective stats, including level and neighbouring prisms. */
export function towerStats(s: WardState, t: Tower): { range: number; dmg: number; rate: number } {
  const base = TOWERS[t.kind];
  const prisms = s.towers.filter((p) => p.kind === 'prism' && p !== t && Math.abs(p.c - t.c) <= 1 && Math.abs(p.r - t.r) <= 1);
  const boost = prisms.reduce((m, p) => m * (BOOST.dmg + 0.1 * (p.level - 1)), 1);
  return {
    range: base.range + 0.25 * (t.level - 1) + (prisms.length ? BOOST.range : 0),
    dmg: base.dmg * (1 + 0.6 * (t.level - 1)) * boost,
    rate: base.rate,
  };
}

export function startWave(s: WardState): boolean {
  if (s.phase !== 'build' || s.wave >= WAVES) return false;
  s.wave++;
  s.queue = waveList(s.wave);
  s.spawnTimer = 0;
  s.phase = 'wave';
  return true;
}

function spawn(s: WardState, kind: EnemyKind) {
  const hp = Math.round(ENEMIES[kind].hp * waveHp(s, s.wave));
  s.enemies.push({ id: s.nextId++, kind, hp, maxHp: hp, x: ENTRY.c + 0.5, y: -0.5, to: { ...ENTRY }, slow: 0 });
}

/** The next cell towards the lantern, preferring to keep going straight. */
function nextCell(s: WardState, e: Enemy): { c: number; r: number } | null {
  const { c, r } = e.to;
  const here = s.dist[idx(c, r)]!;
  if (here <= 0) return null;
  const heading = [Math.sign(c + 0.5 - e.x), Math.sign(r + 0.5 - e.y)];
  let best: { c: number; r: number } | null = null;
  let bestScore = Infinity;
  for (const [dc, dr] of DIRS) {
    const nc = c + dc;
    const nr = r + dr;
    if (!inside(nc, nr)) continue;
    const d = s.dist[idx(nc, nr)]!;
    if (d < 0 || d >= here) continue;
    const score = d * 10 + (dc === heading[0] && dr === heading[1] ? 0 : 1);
    if (score < bestScore) {
      bestScore = score;
      best = { c: nc, r: nr };
    }
  }
  return best;
}

/** Remaining steps to the lantern: lower means closer. */
export const progress = (s: WardState, e: Enemy) => s.dist[idx(e.to.c, e.to.r)]! + Math.hypot(e.to.c + 0.5 - e.x, e.to.r + 0.5 - e.y);

/** Advance the simulation by dt seconds. */
export function step(s: WardState, dt: number): void {
  if (s.phase !== 'wave') return;

  // Spawning.
  s.spawnTimer -= dt;
  if (s.queue.length && s.spawnTimer <= 0) {
    const next = s.queue.shift()!;
    spawn(s, next.kind);
    s.spawnTimer = next.delay;
  }

  // Movement.
  for (const e of s.enemies) {
    e.slow = Math.max(0, e.slow - dt);
    let move = ENEMIES[e.kind].speed * (e.slow > 0 ? SLOW.factor : 1) * dt;
    while (move > 0) {
      const tx = e.to.c + 0.5;
      const ty = e.to.r + 0.5;
      const d = Math.hypot(tx - e.x, ty - e.y);
      if (d > move) {
        e.x += ((tx - e.x) / d) * move;
        e.y += ((ty - e.y) / d) * move;
        break;
      }
      e.x = tx;
      e.y = ty;
      move -= d;
      if (e.to.c === EXIT.c && e.to.r === EXIT.r) {
        e.hp = -Infinity; // leaked
        break;
      }
      const n = nextCell(s, e);
      if (!n) break;
      e.to = n;
    }
  }

  // Leaks.
  for (const e of s.enemies) {
    if (e.hp !== -Infinity) continue;
    s.lives = Math.max(0, s.lives - ENEMIES[e.kind].lives);
    s.fx.push({ kind: 'leak', age: 0 });
  }
  s.enemies = s.enemies.filter((e) => e.hp !== -Infinity);

  // Towers.
  for (const t of s.towers) {
    if (t.kind === 'prism') continue;
    t.cooldown = Math.max(0, t.cooldown - dt);
    if (t.cooldown > 0) continue;
    const st = towerStats(s, t);
    const cx = t.c + 0.5;
    const cy = t.r + 0.5;
    const inRange = s.enemies.filter((e) => e.hp > 0 && e.y > 0 && Math.hypot(e.x - cx, e.y - cy) <= st.range);
    if (!inRange.length) continue;
    t.cooldown = st.rate;
    if (t.kind === 'beam') {
      const target = inRange.reduce((a, b) => (progress(s, b) < progress(s, a) ? b : a));
      target.hp -= st.dmg;
      s.fx.push({ kind: 'beam', x1: cx, y1: cy, x2: target.x, y2: target.y, age: 0 });
    } else {
      for (const e of inRange) {
        e.hp -= st.dmg;
        if (t.kind === 'frost') e.slow = SLOW.time;
      }
      s.fx.push({ kind: 'ring', x: cx, y: cy, r: st.range, color: t.kind, age: 0 });
    }
  }

  // Defeated shadows.
  for (const e of s.enemies) {
    if (e.hp > 0) continue;
    const reward = ENEMIES[e.kind].reward;
    s.gold += reward;
    s.score += reward * 10;
    s.kills++;
    s.fx.push({ kind: 'pop', x: e.x, y: e.y, big: e.kind === 'boss' || e.kind === 'brute', age: 0 });
  }
  s.enemies = s.enemies.filter((e) => e.hp > 0);

  if (s.lives <= 0) {
    s.phase = 'lost';
    return;
  }
  if (!s.queue.length && !s.enemies.length) {
    // Wave cleared.
    s.gold += 20 + 4 * s.wave;
    s.score += 50 * s.wave;
    if (s.wave >= WAVES) {
      s.phase = 'won';
      s.score += s.lives * 100;
    } else s.phase = 'build';
  }
}

/** The route the next shadow would take from the gate, as cells. */
export function routeFromEntry(s: WardState): { c: number; r: number }[] {
  const out = [{ ...ENTRY }];
  let cur = { ...ENTRY };
  for (let guard = 0; guard < COLS * ROWS; guard++) {
    const here = s.dist[idx(cur.c, cur.r)]!;
    if (here <= 0) break;
    let next: { c: number; r: number } | null = null;
    for (const [dc, dr] of DIRS) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (inside(nc, nr) && s.dist[idx(nc, nr)] === here - 1) {
        next = { c: nc, r: nr };
        break;
      }
    }
    if (!next) break;
    out.push(next);
    cur = next;
  }
  return out;
}

export const ENEMY_NAMES: Record<EnemyKind, [string, string]> = {
  wisp: ['wisp', 'wisps'],
  runner: ['runner', 'runners'],
  brute: ['brute', 'brutes'],
  boss: ['BOSS', 'BOSSES'],
};

/** "6 wisps · 1 brute"; other languages pass their own singular and plural names. */
export function describeWave(w: number, names: Record<EnemyKind, [string, string]> = ENEMY_NAMES): string {
  const counts = new Map<EnemyKind, number>();
  for (const e of waveList(w)) counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
  return [...counts].map(([k, n]) => `${n} ${names[k][n === 1 ? 0 : 1]}`).join(' · ');
}
