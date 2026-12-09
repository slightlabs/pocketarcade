/**
 * Brambleborn: a woodland auto-battler. Buy creatures, merge three of a kind, field families for bonuses,
 * and survive twenty rounds of battles that play out on their own. Pure rules and battle simulation.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 5;
export const ROWS = 3; // per side
export const BENCH = 6;
export const SHOP = 5;
export const ROUNDS = 20;
export const BUY_XP = 4;
export const REROLL = 1;

export type Family = 'beast' | 'shroom' | 'ember' | 'tide' | 'thorn';
export type Ability = 'none' | 'heal' | 'blast' | 'shield' | 'stun' | 'volley' | 'rage';
export interface Kind {
  id: string;
  tier: 1 | 2 | 3 | 4;
  fam: Family;
  hp: number;
  atk: number;
  spd: number; // attacks per second
  range: number; // cells
  mana: number; // to cast
  ability: Ability;
}
export const KINDS: Kind[] = [
  { id: 'hedgehog', tier: 1, fam: 'thorn', hp: 520, atk: 38, spd: 0.8, range: 1, mana: 60, ability: 'shield' },
  { id: 'rabbit', tier: 1, fam: 'beast', hp: 420, atk: 46, spd: 1.1, range: 1, mana: 70, ability: 'rage' },
  { id: 'puffcap', tier: 1, fam: 'shroom', hp: 380, atk: 32, spd: 0.8, range: 3, mana: 50, ability: 'heal' },
  { id: 'newt', tier: 1, fam: 'ember', hp: 360, atk: 44, spd: 0.85, range: 3, mana: 60, ability: 'blast' },
  { id: 'otter', tier: 1, fam: 'tide', hp: 460, atk: 40, spd: 0.95, range: 1, mana: 60, ability: 'stun' },
  { id: 'badger', tier: 2, fam: 'beast', hp: 720, atk: 58, spd: 0.8, range: 1, mana: 80, ability: 'rage' },
  { id: 'toadstool', tier: 2, fam: 'shroom', hp: 620, atk: 42, spd: 0.75, range: 1, mana: 60, ability: 'stun' },
  { id: 'firefly', tier: 2, fam: 'ember', hp: 420, atk: 52, spd: 1.0, range: 4, mana: 60, ability: 'volley' },
  { id: 'heron', tier: 2, fam: 'tide', hp: 480, atk: 54, spd: 0.9, range: 4, mana: 70, ability: 'blast' },
  { id: 'bramblecat', tier: 2, fam: 'thorn', hp: 600, atk: 56, spd: 1.0, range: 1, mana: 70, ability: 'shield' },
  { id: 'stag', tier: 3, fam: 'beast', hp: 980, atk: 78, spd: 0.8, range: 1, mana: 80, ability: 'stun' },
  { id: 'morel', tier: 3, fam: 'shroom', hp: 640, atk: 56, spd: 0.85, range: 3, mana: 70, ability: 'heal' },
  { id: 'salamander', tier: 3, fam: 'ember', hp: 760, atk: 72, spd: 0.9, range: 2, mana: 80, ability: 'blast' },
  { id: 'pike', tier: 3, fam: 'tide', hp: 820, atk: 80, spd: 0.95, range: 1, mana: 70, ability: 'rage' },
  { id: 'owl', tier: 3, fam: 'thorn', hp: 600, atk: 68, spd: 0.9, range: 4, mana: 70, ability: 'volley' },
  { id: 'bear', tier: 4, fam: 'beast', hp: 1500, atk: 100, spd: 0.75, range: 1, mana: 90, ability: 'shield' },
  { id: 'phoenix', tier: 4, fam: 'ember', hp: 900, atk: 96, spd: 0.9, range: 4, mana: 90, ability: 'volley' },
  { id: 'kraken', tier: 4, fam: 'tide', hp: 1300, atk: 86, spd: 0.85, range: 2, mana: 80, ability: 'stun' },
  { id: 'elderoot', tier: 4, fam: 'thorn', hp: 1600, atk: 70, spd: 0.7, range: 1, mana: 80, ability: 'heal' },
  { id: 'mycelord', tier: 4, fam: 'shroom', hp: 1100, atk: 80, spd: 0.8, range: 3, mana: 80, ability: 'blast' },
];
export const KIND: Record<string, Kind> = Object.fromEntries(KINDS.map((k) => [k.id, k]));
export const COST = [0, 1, 2, 3, 5];
export const FAMILIES: Family[] = ['beast', 'shroom', 'ember', 'tide', 'thorn'];
/** Family bonuses at 2 and 4 creatures of a family on the board. */
export const FAM_AT = [2, 4];

/** Shop odds by level (index 1..8), per tier 1..4. */
export const ODDS: number[][] = [
  [],
  [1, 0, 0, 0],
  [0.8, 0.2, 0, 0],
  [0.6, 0.35, 0.05, 0],
  [0.45, 0.4, 0.15, 0],
  [0.3, 0.4, 0.27, 0.03],
  [0.2, 0.35, 0.35, 0.1],
  [0.15, 0.25, 0.4, 0.2],
  [0.1, 0.2, 0.4, 0.3],
];
export const XP_TO = [0, 2, 4, 8, 12, 20, 32, 48, 999];
export const MAX_LEVEL = 8;

export interface Unit {
  id: number;
  kind: string;
  star: 1 | 2 | 3;
}
export interface Fighter {
  uid: number;
  kind: string;
  star: number;
  side: 0 | 1;
  x: number; // cell units, continuous
  y: number;
  hp: number;
  max: number;
  atk: number;
  spd: number;
  range: number;
  mana: number;
  cd: number;
  shield: number;
  stun: number;
  rage: number;
  target: number;
}
export interface Shot {
  from: number;
  to: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  kind: 'arrow' | 'bolt' | 'spore';
}
export interface Run {
  diff: Difficulty;
  seed: number;
  round: number;
  hp: number;
  gold: number;
  level: number;
  xp: number;
  board: (Unit | null)[]; // COLS*ROWS, row 0 is the front line
  bench: (Unit | null)[];
  shop: (string | null)[];
  locked: boolean;
  nextId: number;
  streak: number; // +wins / -losses
  phase: 'shop' | 'battle' | 'result' | 'won' | 'lost';
  fighters: Fighter[];
  shots: Shot[];
  btime: number;
  lastWon: boolean;
  lastDmg: number;
  score: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { enemy: number; hp: number }> = {
  easy: { enemy: 0.82, hp: 40 },
  normal: { enemy: 1, hp: 30 },
  hard: { enemy: 1.15, hp: 25 },
};
export const STAR_MULT = [0, 1, 1.8, 3.2];

export function rollShop(r: Run) {
  if (r.locked) {
    r.locked = false;
    return;
  }
  const odds = ODDS[r.level]!;
  for (let i = 0; i < SHOP; i++) {
    let roll = rand(r);
    let tier = 1;
    for (let t = 0; t < 4; t++) {
      roll -= odds[t]!;
      if (roll < 0) {
        tier = t + 1;
        break;
      }
    }
    const pool = KINDS.filter((k) => k.tier === tier);
    r.shop[i] = pool[Math.floor(rand(r) * pool.length)]!.id;
  }
}

export function createRun(seed: number, diff: Difficulty): Run {
  const r: Run = {
    diff,
    seed,
    round: 1,
    hp: DIFF[diff].hp,
    gold: 6,
    level: 1,
    xp: 0,
    board: Array(COLS * ROWS).fill(null),
    bench: Array(BENCH).fill(null),
    shop: Array(SHOP).fill(null),
    locked: false,
    nextId: 1,
    streak: 0,
    phase: 'shop',
    fighters: [],
    shots: [],
    btime: 0,
    lastWon: false,
    lastDmg: 0,
    score: 0,
  };
  rollShop(r);
  return r;
}

export const onBoard = (r: Run) => r.board.filter((u): u is Unit => !!u);
export const cap = (r: Run) => r.level + 1;

/** How many of each family are on the board (distinct kinds count once). */
export function families(units: { kind: string }[]): Record<Family, number> {
  const seen = new Set<string>();
  const out = { beast: 0, shroom: 0, ember: 0, tide: 0, thorn: 0 } as Record<Family, number>;
  for (const u of units) {
    if (seen.has(u.kind)) continue;
    seen.add(u.kind);
    out[KIND[u.kind]!.fam]++;
  }
  return out;
}
export const famLevel = (n: number) => (n >= FAM_AT[1]! ? 2 : n >= FAM_AT[0]! ? 1 : 0);

/** Merge three of a kind and star into one of the next star, repeatedly. */
function merge(r: Run): string | null {
  let merged: string | null = null;
  for (let again = true; again; ) {
    again = false;
    for (const star of [1, 2] as const) {
      const groups = new Map<string, { where: 'board' | 'bench'; i: number }[]>();
      r.board.forEach((u, i) => u && u.star === star && groups.set(u.kind, [...(groups.get(u.kind) ?? []), { where: 'board', i }]));
      r.bench.forEach((u, i) => u && u.star === star && groups.set(u.kind, [...(groups.get(u.kind) ?? []), { where: 'bench', i }]));
      for (const [kind, list] of groups) {
        if (list.length < 3) continue;
        const [keep, ...rest] = list.slice(0, 3).sort((a, b) => (a.where === b.where ? 0 : a.where === 'board' ? -1 : 1));
        r[keep!.where][keep!.i] = { id: r.nextId++, kind, star: (star + 1) as 2 | 3 };
        for (const x of rest) r[x.where][x.i] = null;
        merged = kind;
        again = true;
        break;
      }
      if (again) break;
    }
  }
  return merged;
}

/** Would buying this kind complete a merge even with a full bench? */
const mergesOnBuy = (r: Run, kind: string) => [...r.board, ...r.bench].filter((u) => u && u.kind === kind && u.star === 1).length >= 2;

export function buy(r: Run, slot: number): { ok: boolean; merged: string | null } {
  const kind = r.shop[slot];
  if (r.phase !== 'shop' || !kind) return { ok: false, merged: null };
  const cost = COST[KIND[kind]!.tier]!;
  if (r.gold < cost) return { ok: false, merged: null };
  let at = r.bench.findIndex((u) => !u);
  if (at < 0 && !mergesOnBuy(r, kind)) return { ok: false, merged: null };
  r.gold -= cost;
  r.shop[slot] = null;
  if (at < 0) {
    // Fold straight into the merge: temporarily use an extra bench slot.
    r.bench.push(null);
    at = r.bench.length - 1;
  }
  r.bench[at] = { id: r.nextId++, kind, star: 1 };
  const merged = merge(r);
  while (r.bench.length > BENCH) {
    const empty = r.bench.findIndex((u) => !u);
    r.bench.splice(empty, 1);
  }
  return { ok: true, merged };
}

export const sellValue = (u: Unit) => COST[KIND[u.kind]!.tier]! * (u.star === 1 ? 1 : u.star === 2 ? 3 : 9) - (u.star > 1 ? 1 : 0);

export function sell(r: Run, where: 'board' | 'bench', i: number): number {
  const u = r[where][i];
  if (r.phase !== 'shop' || !u) return 0;
  const v = sellValue(u);
  r.gold += v;
  r[where][i] = null;
  return v;
}

/** Move a unit between board and bench slots (swapping), respecting the board cap. */
export function move(r: Run, from: { where: 'board' | 'bench'; i: number }, to: { where: 'board' | 'bench'; i: number }): boolean {
  if (r.phase !== 'shop') return false;
  const a = r[from.where][from.i];
  if (!a) return false;
  const b = r[to.where][to.i];
  if (to.where === 'board' && from.where === 'bench' && !b && onBoard(r).length >= cap(r)) return false;
  r[to.where][to.i] = a;
  r[from.where][from.i] = b ?? null;
  return true;
}

export function reroll(r: Run): boolean {
  if (r.phase !== 'shop' || r.gold < REROLL) return false;
  r.gold -= REROLL;
  r.locked = false;
  rollShop(r);
  return true;
}

export function buyXp(r: Run): boolean {
  if (r.phase !== 'shop' || r.gold < BUY_XP || r.level >= MAX_LEVEL) return false;
  r.gold -= BUY_XP;
  addXp(r, 4);
  return true;
}
function addXp(r: Run, n: number) {
  r.xp += n;
  while (r.level < MAX_LEVEL && r.xp >= XP_TO[r.level]!) {
    r.xp -= XP_TO[r.level]!;
    r.level++;
  }
  if (r.level >= MAX_LEVEL) r.xp = 0;
}

/** Fill empty board slots from the bench, front line first (used before a fight with free slots). */
export function autoFill(r: Run) {
  const order = [...Array(COLS * ROWS).keys()];
  for (const i of order) {
    if (onBoard(r).length >= cap(r)) return;
    if (r.board[i]) continue;
    const b = r.bench.findIndex((u) => !!u);
    if (b < 0) return;
    r.board[i] = r.bench[b]!;
    r.bench[b] = null;
  }
}

// ---- enemy armies --------------------------------------------------------

/** A seeded enemy army that grows with the round. Round 10 and 20 are bosses. */
export function enemyArmy(r: Run): { kind: string; star: number; slot: number }[] {
  const s = { seed: (r.seed ^ (r.round * 7919)) | 0 };
  const boss = r.round === 10 || r.round === ROUNDS;
  const n = Math.min(COLS * ROWS, 1 + Math.ceil(r.round * 0.32) + (boss ? 1 : 0));
  const lvl = Math.min(MAX_LEVEL, 1 + Math.floor(r.round / 2.8));
  const odds = ODDS[lvl]!;
  // Armies favour two families, as a player would.
  const favour = [FAMILIES[Math.floor(rand(s) * 5)]!, FAMILIES[Math.floor(rand(s) * 5)]!];
  const out: { kind: string; star: number; slot: number }[] = [];
  const slots = [...Array(COLS * ROWS).keys()];
  for (let k = 0; k < n; k++) {
    let roll = rand(s);
    let tier = 1;
    for (let t = 0; t < 4; t++) {
      roll -= odds[t]!;
      if (roll < 0) {
        tier = t + 1;
        break;
      }
    }
    let pool = KINDS.filter((x) => x.tier === tier && (rand(s) < 0.4 || favour.includes(x.fam)));
    if (!pool.length) pool = KINDS.filter((x) => x.tier === tier);
    const kind = pool[Math.floor(rand(s) * pool.length)]!;
    const starRoll = rand(s);
    // Rarer creatures are rarely starred, just as a player could rarely find three of them.
    const s2 = r.round >= 5 ? (0.08 + r.round * 0.025) * [1, 1, 0.8, 0.4, 0.15][kind.tier]! : 0;
    const s3 = r.round >= 16 && kind.tier <= 2 ? (r.round - 15) * 0.05 : 0;
    const star = starRoll < s3 ? 3 : starRoll < s3 + s2 ? 2 : 1;
    // Melee to the front row, ranged to the back.
    const wantRow = kind.range > 1 ? ROWS - 1 : 0;
    const inRow = slots.filter((i) => Math.floor(i / COLS) === wantRow);
    const choice = inRow.length ? inRow[Math.floor(rand(s) * inRow.length)]! : slots[0]!;
    const slot = slots.splice(slots.indexOf(choice), 1)[0]!;
    out.push({ kind: kind.id, star: boss && k === 0 ? Math.min(3, star + 1) : star, slot });
  }
  return out;
}

// ---- battle --------------------------------------------------------------

/** Board slot -> battlefield position. Player rows sit at y 3..5 (front at 3), enemy rows at 2..0 (front at 2). */
export const slotPos = (side: 0 | 1, slot: number) => {
  const c = slot % COLS;
  const row = Math.floor(slot / COLS);
  return side === 0 ? { x: c, y: ROWS + row } : { x: COLS - 1 - c, y: ROWS - 1 - row };
};

function makeFighter(uid: number, side: 0 | 1, kind: string, star: number, slot: number, fams: Record<Family, number>, mult: number): Fighter {
  const k = KIND[kind]!;
  const sm = STAR_MULT[star]!;
  let hp = k.hp * sm * mult;
  let atk = k.atk * sm * mult;
  let spd = k.spd;
  let shield = 0;
  let mana = 0;
  const fl = famLevel(fams[k.fam]);
  if (fl) {
    if (k.fam === 'beast') atk *= fl === 2 ? 1.45 : 1.2;
    if (k.fam === 'thorn') shield = hp * (fl === 2 ? 0.35 : 0.18);
    if (k.fam === 'ember') spd *= fl === 2 ? 1.4 : 1.18;
    if (k.fam === 'tide') mana = fl === 2 ? 50 : 25;
    if (k.fam === 'shroom') hp *= fl === 2 ? 1.4 : 1.18;
  }
  const p = slotPos(side, slot);
  return { uid, kind, star, side, x: p.x, y: p.y, hp, max: hp, atk, spd, range: k.range, mana, cd: 0.3 + (slot % 3) * 0.1, shield, stun: 0, rage: 0, target: -1 };
}

export function startBattle(r: Run) {
  if (r.phase !== 'shop') return;
  autoFill(r);
  const mine = r.board.map((u, slot) => ({ u, slot })).filter((x): x is { u: Unit; slot: number } => !!x.u);
  const fm = families(mine.map((x) => x.u));
  const army = enemyArmy(r);
  const fe = families(army);
  const mult = DIFF[r.diff].enemy * (1 + Math.max(0, r.round - 8) * 0.006);
  r.fighters = [...mine.map((x, i) => makeFighter(i, 0, x.u.kind, x.u.star, x.slot, fm, 1)), ...army.map((e, i) => makeFighter(100 + i, 1, e.kind, e.star, e.slot, fe, mult))];
  r.shots = [];
  r.btime = 0;
  r.phase = 'battle';
}

export type BEv =
  | { t: 'hit'; uid: number; dmg: number; crit?: boolean }
  | { t: 'cast'; uid: number; ability: Ability }
  | { t: 'die'; uid: number }
  | { t: 'heal'; uid: number; n: number }
  | { t: 'shoot'; from: number; to: number }
  | { t: 'end'; won: boolean; dmg: number };

const dist = (a: Fighter, b: Fighter) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = (r: Run, side: 0 | 1) => r.fighters.filter((f) => f.hp > 0 && f.side === side);

function damage(f: Fighter, n: number, ev: BEv[]) {
  if (f.hp <= 0) return;
  if (f.shield > 0) {
    const a = Math.min(f.shield, n);
    f.shield -= a;
    n -= a;
  }
  f.hp -= n;
  f.mana = Math.min(KIND[f.kind]!.mana, f.mana + 4);
  ev.push({ t: 'hit', uid: f.uid, dmg: Math.round(n) });
  if (f.hp <= 0) {
    f.hp = 0;
    ev.push({ t: 'die', uid: f.uid });
  }
}

function cast(r: Run, f: Fighter, tgt: Fighter | undefined, ev: BEv[]) {
  const k = KIND[f.kind]!;
  const power = STAR_MULT[f.star]!;
  ev.push({ t: 'cast', uid: f.uid, ability: k.ability });
  const foes = alive(r, f.side === 0 ? 1 : 0);
  const friends = alive(r, f.side);
  switch (k.ability) {
    case 'heal': {
      const low = friends.sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, 2);
      for (const a of low) {
        const n = Math.min(a.max - a.hp, 150 * power);
        a.hp += n;
        ev.push({ t: 'heal', uid: a.uid, n: Math.round(n) });
      }
      break;
    }
    case 'blast':
      if (tgt) for (const e of foes) if (dist(e, tgt) <= 1.1) damage(e, 120 * power, ev);
      break;
    case 'shield':
      f.shield += 200 * power;
      break;
    case 'stun':
      if (tgt) {
        tgt.stun = 1.2 + 0.3 * f.star;
        damage(tgt, 70 * power, ev);
      }
      break;
    case 'volley':
      for (const e of foes.sort((a, b) => dist(f, a) - dist(f, b)).slice(0, 3)) {
        r.shots.push({ from: f.uid, to: e.uid, x: f.x, y: f.y, tx: e.x, ty: e.y, t: 0, kind: 'arrow' });
        damage(e, 75 * power, ev);
      }
      break;
    case 'rage':
      f.rage = 3;
      break;
    default:
      break;
  }
}

export function stepBattle(r: Run, dt: number): BEv[] {
  const ev: BEv[] = [];
  if (r.phase !== 'battle') return ev;
  r.btime += dt;
  for (const s of r.shots) s.t += dt * 4;
  r.shots = r.shots.filter((s) => s.t < 1);
  for (const f of r.fighters) {
    if (f.hp <= 0) continue;
    if (f.stun > 0) {
      f.stun -= dt;
      continue;
    }
    f.rage = Math.max(0, f.rage - dt);
    const foes = alive(r, f.side === 0 ? 1 : 0);
    if (!foes.length) break;
    let tgt = r.fighters.find((x) => x.uid === f.target && x.hp > 0);
    if (!tgt || dist(f, tgt) > f.range + 0.6) {
      tgt = foes.reduce((a, b) => (dist(f, a) <= dist(f, b) ? a : b));
      f.target = tgt.uid;
    }
    const d = dist(f, tgt);
    if (d > f.range + 0.05) {
      // Advance, keeping a little apart from allies.
      const sp = 1.1 * dt;
      let vx = ((tgt.x - f.x) / d) * sp;
      let vy = ((tgt.y - f.y) / d) * sp;
      for (const o of r.fighters) {
        if (o === f || o.hp <= 0) continue;
        const od = dist(f, o);
        if (od < 0.7 && od > 0.001) {
          vx += ((f.x - o.x) / od) * sp * 0.6;
          vy += ((f.y - o.y) / od) * sp * 0.6;
        }
      }
      f.x = Math.max(0, Math.min(COLS - 1, f.x + vx));
      f.y = Math.max(0, Math.min(ROWS * 2 - 1, f.y + vy));
      continue;
    }
    f.cd -= dt * (f.rage > 0 ? 1.8 : 1);
    if (f.cd > 0) continue;
    f.cd = 1 / f.spd;
    if (f.range > 1) {
      r.shots.push({ from: f.uid, to: tgt.uid, x: f.x, y: f.y, tx: tgt.x, ty: tgt.y, t: 0, kind: KIND[f.kind]!.fam === 'ember' ? 'bolt' : KIND[f.kind]!.fam === 'shroom' ? 'spore' : 'arrow' });
      ev.push({ t: 'shoot', from: f.uid, to: tgt.uid });
    }
    damage(tgt, f.atk * (0.9 + rand(r) * 0.2), ev);
    f.mana += 10;
    if (f.mana >= KIND[f.kind]!.mana) {
      f.mana = 0;
      cast(r, f, tgt, ev);
    }
  }
  const mine = alive(r, 0);
  const theirs = alive(r, 1);
  if (!mine.length || !theirs.length || r.btime > 40) {
    const won = !theirs.length && mine.length > 0;
    endBattle(r, won, theirs, ev);
  }
  return ev;
}

function endBattle(r: Run, won: boolean, survivors: Fighter[], ev: BEv[]) {
  r.lastWon = won;
  r.lastDmg = 0;
  if (won) {
    r.streak = Math.max(1, r.streak + 1);
    r.score += 100 + r.round * 20;
  } else {
    r.streak = Math.min(-1, r.streak - 1);
    const dmg = Math.max(1, 1 + Math.floor(r.round / 5) + survivors.length);
    r.lastDmg = dmg;
    r.hp = Math.max(0, r.hp - dmg);
  }
  r.phase = 'result';
  ev.push({ t: 'end', won, dmg: r.lastDmg });
}

/** Income for the next round: base + interest + streak bonus. */
export function income(r: Run) {
  const interest = Math.min(5, Math.floor(r.gold / 10));
  const streak = Math.abs(r.streak) >= 5 ? 3 : Math.abs(r.streak) >= 3 ? 2 : Math.abs(r.streak) >= 2 ? 1 : 0;
  return { base: 5, win: r.lastWon ? 1 : 0, interest, streak };
}

/** After the result screen: collect income and open the shop, or end the run. */
export function nextRound(r: Run) {
  if (r.phase !== 'result') return;
  if (r.hp <= 0) {
    r.phase = 'lost';
    return;
  }
  if (r.round >= ROUNDS && r.lastWon) {
    r.phase = 'won';
    r.score += r.hp * 50;
    return;
  }
  if (r.round >= ROUNDS) {
    // Lost the final boss but still alive: fight it again.
    r.round = ROUNDS - 1;
  }
  const inc = income(r);
  r.gold += inc.base + inc.win + inc.interest + inc.streak;
  r.round++;
  addXp(r, 2);
  r.fighters = [];
  r.shots = [];
  r.phase = 'shop';
  rollShop(r);
}

export const isBoss = (round: number) => round === 10 || round === ROUNDS;
export const totalScore = (r: Run) => r.score + (r.round - 1) * 10;
