/**
 * Shardbound: a match-three adventure. Swap gems to strike, guard, heal and charge a
 * skill against monsters across three acts. Pure rules; the renderer animates the steps.
 */
import type { Difficulty } from '../shared/difficulty';

export const N = 7;
export const KINDS = ['sword', 'shield', 'heart', 'mana', 'coin'] as const;
export type Kind = (typeof KINDS)[number];
export interface Gem { id: number; k: Kind; bomb: boolean }
export type Board = (Gem | null)[];

export interface Foe { id: string; hp: number; max: number; atk: number; cd: number; boss: boolean }
export const FOES: { id: string; hp: number; atk: number; cd: number }[][] = [
  [
    { id: 'slime', hp: 40, atk: 6, cd: 3 },
    { id: 'bat', hp: 34, atk: 5, cd: 2 },
    { id: 'goblin', hp: 55, atk: 8, cd: 3 },
    { id: 'wolf', hp: 60, atk: 10, cd: 3 },
  ],
  [
    { id: 'skeleton', hp: 90, atk: 12, cd: 3 },
    { id: 'wraith', hp: 80, atk: 15, cd: 3 },
    { id: 'golem', hp: 140, atk: 18, cd: 4 },
    { id: 'harpy', hp: 95, atk: 11, cd: 2 },
  ],
  [
    { id: 'imp', hp: 120, atk: 14, cd: 2 },
    { id: 'knight', hp: 170, atk: 22, cd: 3 },
    { id: 'lich', hp: 150, atk: 26, cd: 4 },
    { id: 'drake', hp: 190, atk: 24, cd: 3 },
  ],
];
export const BOSSES = [
  { id: 'king', hp: 220, atk: 16, cd: 3 },
  { id: 'hydra', hp: 360, atk: 24, cd: 3 },
  { id: 'dragon', hp: 520, atk: 32, cd: 3 },
];
export const ACTS = 3;
export const PER_ACT = 8;
export const SKILL_COST = 12;

export type Upgrade = 'blade' | 'plate' | 'vigor' | 'focus' | 'potion';
export const UP_COST: Record<Upgrade, number> = { blade: 60, plate: 50, vigor: 55, focus: 70, potion: 30 };

export interface Hero { hp: number; max: number; atk: number; armor: number; guard: number; mana: number; lv: number; xp: number; gold: number; focus: number; plate: number }
export interface Run {
  diff: Difficulty;
  act: number;
  fight: number;
  hero: Hero;
  foe: Foe;
  board: Board;
  turn: number;
  next: number;
  phase: 'battle' | 'won' | 'shop' | 'over' | 'done';
  seed: number;
  score: number;
  bought: Upgrade[];
}

const DIFF: Record<Difficulty, { hp: number; atk: number }> = {
  easy: { hp: 0.8, atk: 0.75 },
  normal: { hp: 1, atk: 1 },
  hard: { hp: 1.2, atk: 1.2 },
};

export const rand = (r: { seed: number }) => {
  r.seed = (r.seed + 0x6d2b79f5) | 0;
  let t = r.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const gem = (r: Run): Gem => ({ id: r.next++, k: KINDS[Math.floor(rand(r) * KINDS.length)]!, bomb: false });

/** Fill a fresh board with no ready-made matches and at least one move. */
export function fillBoard(r: Run): Board {
  for (let tries = 0; tries < 50; tries++) {
    const b: Board = [];
    for (let i = 0; i < N * N; i++) {
      let g = gem(r);
      for (let k = 0; k < 10; k++) {
        const x = i % N;
        const y = Math.floor(i / N);
        const h = x >= 2 && b[i - 1]!.k === g.k && b[i - 2]!.k === g.k;
        const v = y >= 2 && b[i - N]!.k === g.k && b[i - 2 * N]!.k === g.k;
        if (!h && !v) break;
        g = gem(r);
      }
      b.push(g);
    }
    if (findMove(b)) return b;
  }
  return Array.from({ length: N * N }, () => gem(r));
}

export function foeFor(act: number, fight: number, diff: Difficulty, r: { seed: number }): Foe {
  const boss = fight === PER_ACT - 1;
  const base = boss ? BOSSES[act]! : FOES[act]![Math.floor(rand(r) * 4)]!;
  const grow = 1 + fight * 0.07;
  const d = DIFF[diff];
  const hp = Math.round(base.hp * 2.8 * grow * d.hp);
  return { id: base.id, hp, max: hp, atk: Math.round(base.atk * 1.5 * grow * d.atk), cd: base.cd, boss };
}

export function createRun(seed: number, diff: Difficulty): Run {
  const r: Run = {
    diff,
    act: 0,
    fight: 0,
    hero: { hp: 100, max: 100, atk: 3, armor: 0, guard: 0, mana: 0, lv: 1, xp: 0, gold: 0, focus: 0, plate: 0 },
    foe: { id: 'slime', hp: 1, max: 1, atk: 1, cd: 3, boss: false },
    board: [],
    turn: 0,
    next: 1,
    phase: 'battle',
    seed,
    score: 0,
    bought: [],
  };
  r.foe = foeFor(0, 0, diff, r);
  r.board = fillBoard(r);
  return r;
}

/** Runs of three or more, as sets of cell indexes. */
export function findMatches(b: Board): number[][] {
  const out: number[][] = [];
  for (let y = 0; y < N; y++) {
    let run: number[] = [];
    for (let x = 0; x <= N; x++) {
      const i = y * N + x;
      const g = x < N ? b[i] : null;
      if (g && run.length && b[run[0]!]!.k === g.k) run.push(i);
      else {
        if (run.length >= 3) out.push(run);
        run = g ? [i] : [];
      }
    }
  }
  for (let x = 0; x < N; x++) {
    let run: number[] = [];
    for (let y = 0; y <= N; y++) {
      const i = y * N + x;
      const g = y < N ? b[i] : null;
      if (g && run.length && b[run[0]!]!.k === g.k) run.push(i);
      else {
        if (run.length >= 3) out.push(run);
        run = g ? [i] : [];
      }
    }
  }
  return out;
}

export const adjacent = (a: number, b: number) => (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N)) || Math.abs(a - b) === N;

const swapped = (b: Board, a: number, c: number) => {
  const t = b.slice();
  [t[a], t[c]] = [t[c]!, t[a]!];
  return t;
};

export function findMove(b: Board): [number, number] | null {
  for (let i = 0; i < N * N; i++) {
    for (const j of [i + 1, i + N]) {
      if (j >= N * N || !adjacent(i, j)) continue;
      if (findMatches(swapped(b, i, j)).length) return [i, j];
    }
  }
  return null;
}

export type Tally = Record<Kind, number>;
export const emptyTally = (): Tally => ({ sword: 0, shield: 0, heart: 0, mana: 0, coin: 0 });

/**
 * Clear matched runs (and bomb blasts) from the board. A run of four or more leaves a
 * bomb at `keep` (the swapped cell) or the run's middle. Returns the gems collected.
 */
export function clearMatches(r: Run, runs: number[][], keep: number[] = []): { tally: Tally; cleared: number[]; bombs: number[] } {
  const b = r.board;
  const tally = emptyTally();
  const cells = new Set<number>();
  const newBombs: [number, Kind][] = [];
  for (const run of runs) {
    run.forEach((i) => cells.add(i));
    if (run.length >= 4) {
      const at = run.find((i) => keep.includes(i)) ?? run[Math.floor(run.length / 2)]!;
      newBombs.push([at, b[at]!.k]);
    }
  }
  // Bombs blast their 3×3, and can chain.
  const blasted: number[] = [];
  const queue = [...cells].filter((i) => b[i]?.bomb);
  while (queue.length) {
    const c = queue.pop()!;
    blasted.push(c);
    const cx = c % N;
    const cy = Math.floor(c / N);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= N || y >= N) continue;
        const i = y * N + x;
        if (cells.has(i) || !b[i]) continue;
        cells.add(i);
        if (b[i]!.bomb) queue.push(i);
      }
  }
  for (const i of cells) {
    const g = b[i];
    if (!g) continue;
    tally[g.k]++;
    b[i] = null;
  }
  for (const [at, k] of newBombs) b[at] = { id: r.next++, k, bomb: true };
  return { tally, cleared: [...cells], bombs: blasted };
}

/** Drop gems into gaps and fill from the top. Returns each moved gem's fall distance in cells. */
export function collapse(r: Run): Map<number, number> {
  const b = r.board;
  const falls = new Map<number, number>();
  for (let x = 0; x < N; x++) {
    let write = N - 1;
    for (let y = N - 1; y >= 0; y--) {
      const g = b[y * N + x];
      if (g) {
        if (write !== y) {
          b[write * N + x] = g;
          b[y * N + x] = null;
          falls.set(g.id, write - y);
        }
        write--;
      }
    }
    for (let y = write; y >= 0; y--) {
      const g = gem(r);
      b[y * N + x] = g;
      falls.set(g.id, write + 1);
    }
  }
  return falls;
}

/** Whether a swap is allowed (it must make a match). */
export function trySwap(r: Run, a: number, c: number): boolean {
  if (r.phase !== 'battle' || !adjacent(a, c)) return false;
  const t = swapped(r.board, a, c);
  if (!findMatches(t).length) return false;
  r.board = t;
  return true;
}

export type Hit = { dmg: number; heal: number; guard: number; mana: number; gold: number };

/** Apply what a cascade step collected. `combo` starts at 0 for the first clear. */
export function apply(r: Run, t: Tally, combo: number): Hit {
  const h = r.hero;
  const mult = 1 + combo * 0.25;
  const dmg = Math.round(t.sword * h.atk * mult);
  const heal = Math.round(t.heart * 2 * mult);
  const guard = Math.round(t.shield * (1.5 + h.plate * 0.5) * mult);
  const mana = t.mana;
  const gold = t.coin;
  r.foe.hp = Math.max(0, r.foe.hp - dmg);
  h.hp = Math.min(h.max, h.hp + heal);
  h.guard += guard;
  h.mana = Math.min(skillCost(r), h.mana + mana);
  h.gold += gold;
  r.score += dmg + gold * 5;
  return { dmg, heal, guard, mana, gold };
}

export const skillCost = (r: Run) => Math.max(6, SKILL_COST - r.hero.focus * 2);

/** Blaze: a big hit once the mana meter is full. */
export function skill(r: Run): number {
  if (r.phase !== 'battle' || r.hero.mana < skillCost(r)) return 0;
  r.hero.mana = 0;
  const dmg = r.hero.atk * 10 + r.hero.lv * 4;
  r.foe.hp = Math.max(0, r.foe.hp - dmg);
  r.score += dmg;
  return dmg;
}

/** After the player's move settles: check the win, then the monster's countdown. */
export function endTurn(r: Run): { attack: number; blocked: number; won: boolean; lost: boolean; levelUp: boolean } {
  const res = { attack: 0, blocked: 0, won: false, lost: false, levelUp: false };
  if (r.foe.hp <= 0) {
    res.won = true;
    res.levelUp = win(r);
    return res;
  }
  r.turn++;
  if (r.turn % r.foe.cd === 0) {
    const raw = r.foe.atk;
    const blocked = Math.min(raw, r.hero.guard);
    r.hero.guard = Math.floor((r.hero.guard - blocked) / 2);
    r.hero.hp = Math.max(0, r.hero.hp - (raw - blocked));
    res.attack = raw - blocked;
    res.blocked = blocked;
    if (r.hero.hp <= 0) {
      r.phase = 'over';
      res.lost = true;
    }
  }
  if (!findMove(r.board)) r.board = fillBoard(r);
  return res;
}

export const turnsLeft = (r: Run) => r.foe.cd - (r.turn % r.foe.cd);
export const xpNeed = (lv: number) => 30 + lv * 20;

function win(r: Run): boolean {
  const h = r.hero;
  const boss = r.foe.boss;
  h.xp += boss ? 60 : 20 + r.act * 8;
  h.gold += boss ? 60 : 15;
  r.score += boss ? 1500 * (r.act + 1) : 200 * (r.act + 1);
  let up = false;
  while (h.xp >= xpNeed(h.lv)) {
    h.xp -= xpNeed(h.lv);
    h.lv++;
    h.max += 12;
    h.hp += 12;
    h.atk += 1;
    up = true;
  }
  const last = r.act === ACTS - 1 && boss;
  r.phase = last ? 'done' : 'won';
  return up;
}

/** Move on from a won battle: rest a little, and visit the shop every other fight. */
export function advance(r: Run) {
  if (r.phase !== 'won') return;
  const h = r.hero;
  h.hp = Math.min(h.max, h.hp + Math.round(h.max * 0.25));
  h.guard = h.plate * 3;
  h.mana = 0;
  r.fight++;
  if (r.fight >= PER_ACT) {
    r.fight = 0;
    r.act++;
    h.hp = h.max;
  }
  r.bought = [];
  r.phase = r.fight % 2 === 0 ? 'shop' : 'battle';
  if (r.phase === 'battle') begin(r);
}

export function begin(r: Run) {
  r.foe = foeFor(r.act, r.fight, r.diff, r);
  r.board = fillBoard(r);
  r.turn = 0;
  r.phase = 'battle';
  r.hero.guard = r.hero.plate * 3;
}

export const upCost = (r: Run, u: Upgrade) => Math.round(UP_COST[u] * (1 + r.act * 0.5));
export function buy(r: Run, u: Upgrade): boolean {
  const h = r.hero;
  const cost = upCost(r, u);
  if (r.phase !== 'shop' || h.gold < cost) return false;
  if (u === 'potion' && h.hp >= h.max) return false;
  if (u === 'focus' && h.focus >= 3) return false;
  h.gold -= cost;
  if (u === 'blade') h.atk += 1;
  else if (u === 'plate') h.plate++;
  else if (u === 'vigor') {
    h.max += 15;
    h.hp += 15;
  } else if (u === 'focus') h.focus++;
  else h.hp = Math.min(h.max, h.hp + Math.round(h.max * 0.4));
  r.bought.push(u);
  return true;
}
