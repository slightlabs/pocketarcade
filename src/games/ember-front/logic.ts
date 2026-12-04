/**
 * Ember Front rules: pocket tactics against the computer.
 *
 * - A 5×7 field. You start at the bottom, the computer at the top.
 * - Each turn you activate ONE unit: move it (or stay), then optionally attack.
 *   - Guard: 3 HP, moves 1, strikes an adjacent enemy.
 *   - Archer: 2 HP, moves 1, shoots 2–3 squares in a straight line if nothing
 *     is in the way (it can't shoot point-blank).
 *   - Runner: 2 HP, moves up to 2, strikes an adjacent enemy.
 *   - Spark: 1 HP, moves 1 in any direction, and can burst instead of
 *     attacking: 2 damage to everything around it, friend or foe. The Spark
 *     is used up.
 * - Win by defeating every enemy, or by moving a unit onto the enemy's back row.
 * - A battle that drags on past 60 turns goes to the stronger army.
 * - The campaign is 8 battles; later ones give the computer extra units (and you
 *   a second Guard from battle 5).
 * - Pure and deterministic, so it can be tested and searched by the AI.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 5;
export const ROWS = 7;
export const BATTLES = 8;
export const TURN_LIMIT = 60;

export type Kind = 'guard' | 'archer' | 'runner' | 'spark';
/** 0 = you (bottom), 1 = the computer (top). */
export type Side = 0 | 1;

export const UNITS: Record<Kind, { name: string; hp: number; move: number; value: number; letter: string }> = {
  guard: { name: 'Guard', hp: 3, move: 1, value: 3, letter: 'G' },
  archer: { name: 'Archer', hp: 2, move: 1, value: 3.2, letter: 'A' },
  runner: { name: 'Runner', hp: 2, move: 2, value: 2.6, letter: 'R' },
  spark: { name: 'Spark', hp: 1, move: 1, value: 2, letter: 'S' },
};

export interface Unit {
  id: number;
  side: Side;
  kind: Kind;
  c: number;
  r: number;
  hp: number;
}

export interface Action {
  unit: number;
  to: { c: number; r: number };
  /** Cell attacked after moving, if any. */
  attack: { c: number; r: number } | null;
  burst: boolean;
}

export interface EmberState {
  rocks: boolean[];
  units: Unit[];
  turn: Side;
  /** Turns taken so far in this battle (both sides). */
  plies: number;
  battle: number;
  winner: Side | null;
  /** Why the battle ended, for the message. */
  reason: '' | 'rout' | 'breakthrough' | 'time';
  score: number;
  difficulty: Difficulty;
}

const ORTHO = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
const ALL8 = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

const inside = (c: number, r: number) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const unitAt = (s: EmberState, c: number, r: number) => s.units.find((u) => u.hp > 0 && u.c === c && u.r === r);
const free = (s: EmberState, c: number, r: number) => inside(c, r) && !s.rocks[r * COLS + c] && !unitAt(s, c, r);
/** The row a side must reach to break through. */
export const goalRow = (side: Side) => (side === 0 ? 0 : ROWS - 1);

/** The armies for battle `n` (1-based): the computer gains units as the campaign goes on. */
export function armies(n: number): { you: Kind[]; cpu: Kind[] } {
  const you: Kind[] = ['guard', 'archer', 'runner', 'spark'];
  const cpu: Kind[] = ['guard', 'archer', 'runner', 'spark'];
  if (n >= 3) cpu.push('guard');
  if (n >= 5) you.push('guard');
  if (n >= 5) cpu.push('archer');
  if (n >= 7) cpu.push('runner');
  return { you, cpu };
}

/** Starting columns for an army, spread across the back two rows. */
const SLOTS = [2, 1, 3, 0, 4];

export function createBattle(rng: () => number, battle: number, difficulty: Difficulty, score = 0): EmberState {
  const s: EmberState = {
    rocks: new Array<boolean>(COLS * ROWS).fill(false),
    units: [],
    turn: 0,
    plies: 0,
    battle,
    winner: null,
    reason: '',
    score,
    difficulty,
  };
  // Rocks in the middle rows, mirrored so neither side is favoured.
  const pairs = 1 + Math.floor(rng() * 2);
  for (let k = 0; k < pairs; k++) {
    const c = Math.floor(rng() * COLS);
    const r = 2 + Math.floor(rng() * 1);
    s.rocks[r * COLS + c] = true;
    s.rocks[(ROWS - 1 - r) * COLS + (COLS - 1 - c)] = true;
  }
  if (rng() < 0.5) s.rocks[3 * COLS + Math.floor(rng() * COLS)] = true;
  let id = 1;
  const { you, cpu } = armies(battle);
  const place = (kinds: Kind[], side: Side) => {
    // Guards and archers in front, others behind; extra units fill the gaps.
    const front = side === 0 ? ROWS - 2 : 1;
    const back = side === 0 ? ROWS - 1 : 0;
    const order: Kind[] = [...kinds].sort((a, b) => Number(a === 'runner' || a === 'spark') - Number(b === 'runner' || b === 'spark'));
    let f = 0;
    let bk = 0;
    for (const kind of order) {
      const toFront = (kind === 'guard' || kind === 'archer') && f < SLOTS.length;
      const col = toFront ? SLOTS[f++]! : SLOTS[bk++ % SLOTS.length]!;
      const row = toFront ? front : back;
      s.rocks[row * COLS + col] = false;
      s.units.push({ id: id++, side, kind, c: col, r: row, hp: UNITS[kind].hp });
    }
  };
  place(you, 0);
  place(cpu, 1);
  return s;
}

/** Cells a unit can move to (including staying put). */
export function moves(s: EmberState, u: Unit): { c: number; r: number }[] {
  const out = [{ c: u.c, r: u.r }];
  if (u.kind === 'spark') {
    for (const [dc, dr] of ALL8) if (free(s, u.c + dc, u.r + dr)) out.push({ c: u.c + dc, r: u.r + dr });
    return out;
  }
  const seen = new Set([u.r * COLS + u.c]);
  let frontier = [{ c: u.c, r: u.r }];
  for (let step = 0; step < UNITS[u.kind].move; step++) {
    const next: { c: number; r: number }[] = [];
    for (const p of frontier)
      for (const [dc, dr] of ORTHO) {
        const c = p.c + dc;
        const r = p.r + dr;
        if (!free(s, c, r) || seen.has(r * COLS + c)) continue;
        seen.add(r * COLS + c);
        next.push({ c, r });
        out.push({ c, r });
      }
    frontier = next;
  }
  return out;
}

/** Enemy cells a unit standing at (c, r) could attack. */
export function targets(s: EmberState, u: Unit, c: number, r: number): { c: number; r: number }[] {
  const out: { c: number; r: number }[] = [];
  const enemy = (x: number, y: number) => {
    const t = unitAt(s, x, y);
    return t && t.side !== u.side && t !== u;
  };
  if (u.kind === 'archer') {
    for (const [dc, dr] of ORTHO) {
      for (let d = 1; d <= 3; d++) {
        const x = c + dc * d;
        const y = r + dr * d;
        if (!inside(x, y) || s.rocks[y * COLS + x]) break;
        const t = unitAt(s, x, y);
        if (t && t !== u) {
          if (d >= 2 && t.side !== u.side) out.push({ c: x, r: y });
          break;
        }
      }
    }
    return out;
  }
  if (u.kind === 'spark') return out; // sparks burst instead
  for (const [dc, dr] of ORTHO) if (enemy(c + dc, r + dr)) out.push({ c: c + dc, r: r + dr });
  return out;
}

/** True if a spark at (c, r) would hit at least one enemy by bursting. */
const burstHitsEnemy = (s: EmberState, u: Unit, c: number, r: number) =>
  ALL8.some(([dc, dr]) => {
    const t = unitAt(s, c + dc, r + dr);
    return !!t && t.side !== u.side && t !== u;
  });

export function legalActions(s: EmberState, side: Side = s.turn): Action[] {
  const out: Action[] = [];
  for (const u of s.units) {
    if (u.hp <= 0 || u.side !== side) continue;
    for (const to of moves(s, u)) {
      const stays = to.c === u.c && to.r === u.r;
      // Move off the square first so the unit doesn't block its own line of fire.
      const ghost = { ...u, c: to.c, r: to.r };
      const saved = { c: u.c, r: u.r };
      u.c = to.c;
      u.r = to.r;
      for (const t of targets(s, ghost, to.c, to.r)) out.push({ unit: u.id, to, attack: t, burst: false });
      if (u.kind === 'spark' && burstHitsEnemy(s, u, to.c, to.r)) out.push({ unit: u.id, to, attack: null, burst: true });
      u.c = saved.c;
      u.r = saved.r;
      if (!stays) out.push({ unit: u.id, to, attack: null, burst: false });
    }
  }
  return out;
}

const strength = (s: EmberState, side: Side) =>
  s.units.reduce((n, u) => n + (u.hp > 0 && u.side === side ? UNITS[u.kind].value * (0.5 + (0.5 * u.hp) / UNITS[u.kind].hp) : 0), 0);

/** Apply an action in place and hand the turn over. */
export function apply(s: EmberState, a: Action): void {
  const u = s.units.find((x) => x.id === a.unit)!;
  u.c = a.to.c;
  u.r = a.to.r;
  if (a.burst) {
    for (const [dc, dr] of ALL8) {
      const t = unitAt(s, u.c + dc, u.r + dr);
      if (t) t.hp = Math.max(0, t.hp - 2);
    }
    u.hp = 0;
  } else if (a.attack) {
    const t = unitAt(s, a.attack.c, a.attack.r);
    if (t) t.hp = Math.max(0, t.hp - 1);
  }
  s.units = s.units.filter((x) => x.hp > 0);
  s.plies++;
  const alive = (side: Side) => s.units.some((x) => x.side === side);
  if (u.hp > 0 && u.r === goalRow(u.side)) {
    s.winner = u.side;
    s.reason = 'breakthrough';
  } else if (!alive(1)) {
    s.winner = 0;
    s.reason = 'rout';
  } else if (!alive(0)) {
    s.winner = 1;
    s.reason = 'rout';
  } else if (s.plies >= TURN_LIMIT) {
    s.winner = strength(s, 0) > strength(s, 1) ? 0 : 1;
    s.reason = 'time';
  }
  s.turn = s.turn === 0 ? 1 : 0;
  // A side with nothing to do passes.
  if (s.winner === null && !legalActions(s).length) s.turn = s.turn === 0 ? 1 : 0;
}

export function clone(s: EmberState): EmberState {
  return { ...s, rocks: s.rocks, units: s.units.map((u) => ({ ...u })) };
}

// ---------- computer player ----------

/** Board value from `side`'s point of view. */
export function evaluate(s: EmberState, side: Side): number {
  if (s.winner !== null) return s.winner === side ? 1000 - s.plies : -1000 + s.plies;
  let v = strength(s, side) - strength(s, side === 0 ? 1 : 0);
  for (const u of s.units) {
    // Advancing matters, most of all for fast units.
    const progress = u.side === 0 ? ROWS - 1 - u.r : u.r;
    const w = u.kind === 'runner' ? 0.12 : 0.05;
    v += (u.side === side ? 1 : -1) * progress * w;
  }
  return v;
}

// Even depths end on your reply, so the computer doesn't walk into obvious traps.
const DEPTH: Record<Difficulty, number> = { easy: 1, normal: 2, hard: 4 };

function search(s: EmberState, depth: number, alpha: number, beta: number, side: Side): number {
  if (depth === 0 || s.winner !== null) return evaluate(s, side);
  const acts = legalActions(s);
  if (!acts.length) return evaluate(s, side);
  const maximise = s.turn === side;
  let best = maximise ? -Infinity : Infinity;
  for (const a of order(s, acts)) {
    const n = clone(s);
    apply(n, a);
    const v = search(n, depth - 1, alpha, beta, side);
    if (maximise) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

/** Try attacks and advances first so alpha-beta prunes more. */
function order(s: EmberState, acts: Action[]): Action[] {
  const score = (a: Action) => {
    const u = s.units.find((x) => x.id === a.unit)!;
    const goal = goalRow(u.side);
    return (a.attack || a.burst ? 10 : 0) + (a.to.r === goal ? 50 : 0) - Math.abs(goal - a.to.r) * 0.1;
  };
  return [...acts].sort((a, b) => score(b) - score(a));
}

export function cpuAction(s: EmberState, rng: () => number): Action | null {
  const acts = legalActions(s);
  if (!acts.length) return null;
  if (s.difficulty === 'easy' && rng() < 0.25) return acts[Math.floor(rng() * acts.length)]!;
  const depth = DEPTH[s.difficulty];
  let best: Action[] = [];
  let bestV = -Infinity;
  for (const a of order(s, acts)) {
    const n = clone(s);
    apply(n, a);
    const v = search(n, depth - 1, -Infinity, Infinity, s.turn);
    if (v > bestV + 1e-9) {
      bestV = v;
      best = [a];
    } else if (Math.abs(v - bestV) <= 1e-9) best.push(a);
  }
  return best[Math.floor(rng() * best.length)]!;
}

// ---------- campaign ----------

/** Points for winning a battle: more for later battles, healthier armies and quicker wins. */
export function battleScore(s: EmberState): number {
  const hp = s.units.filter((u) => u.side === 0).reduce((n, u) => n + u.hp, 0);
  const mult = { easy: 1, normal: 1.5, hard: 2 }[s.difficulty];
  return Math.round((200 + s.battle * 50 + hp * 30 + Math.max(0, TURN_LIMIT - s.plies) * 3) * mult);
}
