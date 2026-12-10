/**
 * Wildbond: a creature-collecting adventure. Catch wild creatures, raise a team of four, and beat the Warden of each
 * of eight regions in turn-based battles. Six elements with strengths and weaknesses; creatures evolve at level 14.
 */
import type { Difficulty } from '../shared/difficulty';

export const ELEMENTS = 6; // 0 flame, 1 tide, 2 leaf, 3 spark, 4 stone, 5 gale; 6 = plain (moves only)
export const EVOLVE = 14;
export const TEAM = 4;
export const REGIONS = 8;

// EFF[attacker][defender]
export const EFF: number[][] = [
  [0.5, 0.5, 2, 1, 0.5, 1],
  [2, 0.5, 0.5, 1, 2, 1],
  [0.5, 2, 0.5, 1, 2, 0.5],
  [1, 2, 0.5, 0.5, 0.5, 2],
  [2, 1, 0.5, 2, 0.5, 1],
  [1, 1, 2, 0.5, 0.5, 1],
];
export const eff = (moveEl: number, defEl: number) => (moveEl >= ELEMENTS ? 1 : EFF[moveEl]![defEl]!);

export type MoveKind = 'hit' | 'heal' | 'buff' | 'debuff' | 'dot';
export interface Move {
  el: number;
  pow: number;
  acc: number;
  kind: MoveKind;
  stat?: 'atk' | 'def' | 'spd';
}
const hit = (el: number, pow: number, acc = 100): Move => ({ el, pow, acc, kind: 'hit' });
// Indexes are stable (saved games store move ids).
export const MOVES: Move[] = [
  hit(6, 40), // 0 tackle
  hit(6, 60), // 1 swipe
  { el: 6, pow: 0, acc: 100, kind: 'heal' }, // 2 rest
  { el: 6, pow: 0, acc: 100, kind: 'buff', stat: 'atk' }, // 3 roar
  { el: 6, pow: 0, acc: 90, kind: 'debuff', stat: 'def' }, // 4 glare
  hit(0, 40), hit(0, 65), hit(0, 95, 85), { el: 0, pow: 25, acc: 95, kind: 'dot' }, // 5-8 flame
  hit(1, 40), hit(1, 65), hit(1, 95, 85), { el: 1, pow: 0, acc: 100, kind: 'heal' }, // 9-12 tide
  hit(2, 40), hit(2, 65), hit(2, 95, 85), { el: 2, pow: 20, acc: 95, kind: 'dot' }, // 13-16 leaf
  hit(3, 40), hit(3, 65), hit(3, 95, 85), { el: 3, pow: 0, acc: 95, kind: 'debuff', stat: 'spd' }, // 17-20 spark
  hit(4, 40), hit(4, 65), hit(4, 95, 85), { el: 4, pow: 0, acc: 100, kind: 'buff', stat: 'def' }, // 21-24 stone
  hit(5, 40), hit(5, 65), hit(5, 95, 85), { el: 5, pow: 0, acc: 100, kind: 'buff', stat: 'spd' }, // 25-28 gale
];
const elMoves = (el: number) => [5 + el * 4, 6 + el * 4, 7 + el * 4, 8 + el * 4];

export type Shape = 'blob' | 'quad' | 'bird' | 'sprite' | 'serpent' | 'golem';
export interface Species {
  el: number;
  shape: Shape;
  base: [number, number, number, number]; // hp atk def spd
  catch: number;
}
export const SPECIES: Species[] = [
  { el: 0, shape: 'quad', base: [45, 60, 45, 60], catch: 0.45 }, // Emberkit (starter)
  { el: 0, shape: 'bird', base: [40, 58, 38, 75], catch: 0.5 },
  { el: 0, shape: 'sprite', base: [38, 66, 40, 62], catch: 0.45 },
  { el: 1, shape: 'quad', base: [52, 52, 55, 50], catch: 0.45 }, // Puddlepup (starter)
  { el: 1, shape: 'blob', base: [60, 45, 60, 40], catch: 0.55 },
  { el: 1, shape: 'serpent', base: [48, 62, 46, 58], catch: 0.4 },
  { el: 2, shape: 'blob', base: [55, 50, 58, 45], catch: 0.45 }, // Sproutle (starter)
  { el: 2, shape: 'quad', base: [56, 55, 52, 42], catch: 0.5 },
  { el: 2, shape: 'bird', base: [42, 54, 42, 70], catch: 0.5 },
  { el: 3, shape: 'sprite', base: [38, 60, 38, 78], catch: 0.45 },
  { el: 3, shape: 'quad', base: [44, 58, 42, 68], catch: 0.5 },
  { el: 3, shape: 'serpent', base: [50, 64, 44, 55], catch: 0.4 },
  { el: 4, shape: 'golem', base: [58, 58, 70, 28], catch: 0.45 },
  { el: 4, shape: 'quad', base: [55, 64, 62, 36], catch: 0.45 },
  { el: 4, shape: 'blob', base: [62, 48, 68, 30], catch: 0.5 },
  { el: 5, shape: 'bird', base: [44, 56, 40, 74], catch: 0.5 },
  { el: 5, shape: 'sprite', base: [46, 50, 46, 70], catch: 0.55 },
  { el: 5, shape: 'serpent', base: [50, 62, 46, 60], catch: 0.4 },
];
export const STARTERS = [0, 3, 6];

/** What a species learns, by level. */
export function learnset(sp: number): [number, number][] {
  const el = SPECIES[sp]!.el;
  const m = elMoves(el);
  const util2 = [3, 4, 2][sp % 3]!;
  return [
    [1, 0],
    [1, m[0]!],
    [5, m[3]!],
    [9, m[1]!],
    [12, util2],
    [18, 1],
    [20, m[2]!],
  ];
}
/** The four most recent moves, keeping one non-damaging move when possible. */
export function movesAt(sp: number, lvl: number): number[] {
  const known = learnset(sp)
    .filter(([l]) => l <= lvl)
    .map(([, id]) => id);
  const hits = known.filter((id) => MOVES[id]!.kind === 'hit' || MOVES[id]!.kind === 'dot');
  const utils = known.filter((id) => !hits.includes(id));
  const keepHits = hits.slice(-3);
  const out = [...keepHits, ...utils.slice(-1)];
  // Fill with older hits if short.
  for (const id of hits.slice(0, -3).reverse()) if (out.length < 4 && !out.includes(id)) out.unshift(id);
  return out.slice(0, 4);
}

export interface Mon {
  sp: number;
  lvl: number;
  xp: number;
  hp: number;
  nick?: string;
}
export const evolved = (m: { sp: number; lvl: number }) => m.lvl >= EVOLVE;
export function stats(m: { sp: number; lvl: number }) {
  const b = SPECIES[m.sp]!.base;
  const e = evolved(m) ? 1.3 : 1;
  return {
    hp: Math.floor((b[0] * e * m.lvl) / 16 + m.lvl + 12),
    atk: Math.floor((b[1] * e * m.lvl) / 22 + 6),
    def: Math.floor((b[2] * e * m.lvl) / 22 + 6),
    spd: Math.floor((b[3] * e * m.lvl) / 22 + 6),
  };
}
export const xpNext = (lvl: number) => Math.round(10 + lvl * lvl * 1.2);
export function makeMon(sp: number, lvl: number): Mon {
  return { sp, lvl, xp: 0, hp: stats({ sp, lvl }).hp };
}

/** Gain experience; returns the levels gained and whether it evolved. */
export function gainXp(m: Mon, xp: number): { levels: number; evolvedNow: boolean } {
  let levels = 0;
  let evolvedNow = false;
  m.xp += xp;
  while (m.xp >= xpNext(m.lvl) && m.lvl < 60) {
    const before = stats(m).hp;
    m.xp -= xpNext(m.lvl);
    m.lvl++;
    levels++;
    if (m.lvl === EVOLVE) evolvedNow = true;
    if (m.hp > 0) m.hp += stats(m).hp - before;
  }
  return { levels, evolvedNow };
}

// ---- regions and the career ------------------------------------------------

export interface Region {
  wild: number[]; // species found here
  lvl: number; // wild level centre
  warden: { sp: number; lvl: number }[];
}
export const REGION_LIST: Region[] = [
  { wild: [8, 4, 16, 10], lvl: 3, warden: [{ sp: 10, lvl: 6 }, { sp: 4, lvl: 7 }] },
  { wild: [1, 13, 7, 15], lvl: 7, warden: [{ sp: 7, lvl: 10 }, { sp: 13, lvl: 11 }] },
  { wild: [5, 9, 2, 14], lvl: 11, warden: [{ sp: 9, lvl: 13 }, { sp: 5, lvl: 14 }, { sp: 2, lvl: 14 }] },
  { wild: [11, 17, 12, 8], lvl: 15, warden: [{ sp: 12, lvl: 17 }, { sp: 11, lvl: 18 }, { sp: 17, lvl: 18 }] },
  { wild: [3, 0, 6, 16, 10], lvl: 19, warden: [{ sp: 3, lvl: 21 }, { sp: 0, lvl: 21 }, { sp: 6, lvl: 22 }] },
  { wild: [2, 14, 15, 5], lvl: 23, warden: [{ sp: 15, lvl: 25 }, { sp: 14, lvl: 25 }, { sp: 1, lvl: 26 }, { sp: 5, lvl: 26 }] },
  { wild: [1, 11, 13, 9, 17], lvl: 27, warden: [{ sp: 2, lvl: 28 }, { sp: 11, lvl: 28 }, { sp: 13, lvl: 29 }, { sp: 17, lvl: 29 }] },
  { wild: [0, 3, 6, 12, 15, 9], lvl: 31, warden: [{ sp: 12, lvl: 32 }, { sp: 9, lvl: 32 }, { sp: 5, lvl: 33 }, { sp: 0, lvl: 33 }, { sp: 7, lvl: 34 }] },
];

export interface Bag {
  tonic: number;
  lantern: number;
  great: number;
}
export const PRICES = { tonic: 30, lantern: 40, great: 110 };
export interface Career {
  seed: number;
  diff: Difficulty;
  team: Mon[];
  box: Mon[];
  bag: Bag;
  coins: number;
  badges: number; // wardens beaten (= highest region unlocked)
  seen: boolean[];
  caught: boolean[];
  wins: number;
  started: boolean;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const DIFF = { easy: -2, normal: 0, hard: 2 };

export function newCareer(seed: number, diff: Difficulty): Career {
  return { seed, diff, team: [], box: [], bag: { tonic: 3, lantern: 5, great: 0 }, coins: 100, badges: 0, seen: SPECIES.map(() => false), caught: SPECIES.map(() => false), wins: 0, started: false };
}
export function choose(c: Career, starter: number) {
  c.team = [makeMon(starter, 5)];
  c.caught[starter] = c.seen[starter] = true;
  c.started = true;
}
export function healAll(c: Career) {
  for (const m of [...c.team, ...c.box]) m.hp = stats(m).hp;
}
export function buy(c: Career, item: keyof Bag, n = 1): boolean {
  const cost = PRICES[item] * n;
  if (c.coins < cost) return false;
  c.coins -= cost;
  c.bag[item] += n;
  return true;
}
/** Move a creature between the team and the box. */
export function swapBox(c: Career, teamIdx: number, boxIdx: number): boolean {
  const t = c.team[teamIdx];
  const b = c.box[boxIdx];
  if (!b) return false;
  if (t) {
    c.team[teamIdx] = b;
    c.box[boxIdx] = t;
  } else if (c.team.length < TEAM) {
    c.team.push(b);
    c.box.splice(boxIdx, 1);
  } else return false;
  return true;
}

// ---- battles ---------------------------------------------------------------

export interface Fighter {
  mon: Mon;
  st: { atk: number; def: number; spd: number };
  dot: number; // turns of burn/sap left
}
export interface Battle {
  wild: boolean;
  region: number;
  foes: Mon[]; // warden team (or the single wild creature)
  foe: number; // index of the active foe
  me: number; // index of our active team member
  stages: { me: Fighter['st']; foe: Fighter['st'] };
  dots: { me: number; foe: number };
  participants: number[];
  over: 'won' | 'lost' | 'caught' | 'fled' | null;
  turn: number;
  seed: number;
}
export type Line =
  | { t: 'move'; who: 'me' | 'foe'; move: number }
  | { t: 'miss'; who: 'me' | 'foe' }
  | { t: 'dmg'; who: 'me' | 'foe'; amt: number; eff: number; left: number }
  | { t: 'heal'; who: 'me' | 'foe'; amt: number; left: number }
  | { t: 'stat'; who: 'me' | 'foe'; stat: string; up: boolean }
  | { t: 'dot'; who: 'me' | 'foe'; amt: number; left: number }
  | { t: 'faint'; who: 'me' | 'foe' }
  | { t: 'send'; who: 'me' | 'foe'; idx: number; left: number }
  | { t: 'xp'; idx: number; amt: number; levels: number; evolved: boolean }
  | { t: 'throw'; great: boolean; ok: boolean; shakes: number }
  | { t: 'swap'; idx: number; left: number }
  | { t: 'tonic'; idx: number; amt: number; left: number }
  | { t: 'flee'; ok: boolean }
  | { t: 'coins'; amt: number }
  | { t: 'end'; result: 'won' | 'lost' | 'caught' | 'fled' };

const zero = () => ({ atk: 0, def: 0, spd: 0 });
const R = (b: Battle) => {
  const s = { seed: b.seed };
  const v = rand(s);
  b.seed = s.seed;
  return v;
};

export function wildBattle(c: Career, region: number): Battle {
  const s = { seed: c.seed };
  const r = REGION_LIST[region]!;
  const sp = r.wild[Math.floor(rand(s) * r.wild.length)]!;
  const lvl = Math.max(2, r.lvl + Math.floor(rand(s) * 5) - 2 + DIFF[c.diff]);
  c.seed = s.seed;
  c.seen[sp] = true;
  return startBattle(c, [makeMon(sp, lvl)], true, region, s.seed);
}
export function wardenBattle(c: Career, region: number): Battle {
  const r = REGION_LIST[region]!;
  const foes = r.warden.map((w) => makeMon(w.sp, w.lvl + DIFF[c.diff]));
  for (const f of foes) c.seen[f.sp] = true;
  return startBattle(c, foes, false, region, c.seed ^ (region * 104729));
}
function startBattle(c: Career, foes: Mon[], wild: boolean, region: number, seed: number): Battle {
  const me = Math.max(0, c.team.findIndex((m) => m.hp > 0));
  return { wild, region, foes, foe: 0, me, stages: { me: zero(), foe: zero() }, dots: { me: 0, foe: 0 }, participants: [me], over: null, turn: 0, seed };
}

const stageMul = (s: number) => (s >= 0 ? 1 + 0.35 * s : 1 / (1 - 0.35 * s));
export function eff_stat(m: Mon, stage: Fighter['st'], k: 'atk' | 'def' | 'spd') {
  return stats(m)[k] * stageMul(stage[k]);
}

export function damage(_b: Battle, att: Mon, attSt: Fighter['st'], def: Mon, defSt: Fighter['st'], move: Move, roll = 0.925) {
  const a = eff_stat(att, attSt, 'atk');
  const d = eff_stat(def, defSt, 'def');
  const stab = move.el === SPECIES[att.sp]!.el ? 1.25 : 1;
  const e = eff(move.el, SPECIES[def.sp]!.el);
  const base = (((2 * att.lvl) / 5 + 2) * move.pow * (a / d)) / 50 + 2;
  // Experience tells: a higher-level creature hits harder and shrugs off more.
  const lv = Math.max(0.5, Math.min(2, att.lvl / def.lvl)) ** 0.8;
  return { amt: Math.max(1, Math.floor(base * stab * e * roll * lv)), e };
}

function act(b: Battle, c: Career, who: 'me' | 'foe', moveId: number, out: Line[]) {
  const att = who === 'me' ? c.team[b.me]! : b.foes[b.foe]!;
  const def = who === 'me' ? b.foes[b.foe]! : c.team[b.me]!;
  const other = who === 'me' ? 'foe' : 'me';
  const mv = MOVES[moveId]!;
  out.push({ t: 'move', who, move: moveId });
  if (R(b) * 100 >= mv.acc) {
    out.push({ t: 'miss', who });
    return;
  }
  if (mv.kind === 'hit' || mv.kind === 'dot') {
    const { amt, e } = damage(b, att, b.stages[who], def, b.stages[other], mv, 0.85 + R(b) * 0.15);
    def.hp = Math.max(0, def.hp - amt);
    out.push({ t: 'dmg', who: other, amt, eff: e, left: def.hp });
    if (mv.kind === 'dot' && def.hp > 0 && b.dots[other] === 0) {
      b.dots[other] = 3;
      out.push({ t: 'stat', who: other, stat: 'dot', up: false });
    }
  } else if (mv.kind === 'heal') {
    const max = stats(att).hp;
    const amt = Math.min(max - att.hp, Math.ceil(max * 0.4));
    att.hp += amt;
    out.push({ t: 'heal', who, amt, left: att.hp });
  } else if (mv.kind === 'buff') {
    const k = mv.stat!;
    b.stages[who][k] = Math.min(3, b.stages[who][k] + 1);
    out.push({ t: 'stat', who, stat: k, up: true });
  } else {
    const k = mv.stat!;
    b.stages[other][k] = Math.max(-3, b.stages[other][k] - 1);
    out.push({ t: 'stat', who: other, stat: k, up: false });
  }
}

/** The opponent picks the move with the best expected value, with a little noise. */
export function foeMove(b: Battle, c: Career): number {
  const f = b.foes[b.foe]!;
  const me = c.team[b.me]!;
  const ids = movesAt(f.sp, f.lvl);
  let best = ids[0]!;
  let bv = -1;
  for (const id of ids) {
    const mv = MOVES[id]!;
    let v: number;
    if (mv.kind === 'hit' || mv.kind === 'dot') v = damage(b, f, b.stages.foe, me, b.stages.me, mv).amt * (mv.acc / 100) + (mv.kind === 'dot' && !b.dots.me ? 8 : 0);
    else if (mv.kind === 'heal') v = f.hp < stats(f).hp * 0.4 ? 30 : 0;
    else if (mv.kind === 'buff') v = b.stages.foe[mv.stat!] < 1 && f.hp > stats(f).hp * 0.6 ? 12 : 0;
    else v = b.stages.me[mv.stat!] > -1 ? 9 : 0;
    v *= 0.8 + R(b) * 0.4 * (b.wild ? 1.5 : 1);
    if (v > bv) {
      bv = v;
      best = id;
    }
  }
  return best;
}

function endOfTurn(b: Battle, c: Career, out: Line[]) {
  for (const who of ['me', 'foe'] as const) {
    if (b.dots[who] <= 0) continue;
    const m = who === 'me' ? c.team[b.me]! : b.foes[b.foe]!;
    if (m.hp <= 0) continue;
    const amt = Math.max(1, Math.floor(stats(m).hp / 12));
    m.hp = Math.max(0, m.hp - amt);
    b.dots[who]--;
    out.push({ t: 'dot', who, amt, left: m.hp });
  }
}

function checkFaints(b: Battle, c: Career, out: Line[]) {
  const f = b.foes[b.foe]!;
  if (f.hp <= 0 && !b.over) {
    out.push({ t: 'faint', who: 'foe' });
    // Experience: the active creature takes the full share, other conscious participants half.
    const base = Math.round((12 + f.lvl * 5) * (b.wild ? 1 : 1.6));
    const parts = [...new Set(b.participants)];
    for (const i of parts) {
      const m = c.team[i];
      if (!m || m.hp <= 0) continue;
      const amt = i === b.me ? base : Math.round(base * 0.6);
      const r = gainXp(m, amt);
      out.push({ t: 'xp', idx: i, amt, levels: r.levels, evolved: r.evolvedNow });
    }
    // Others on the bench learn a little by watching.
    c.team.forEach((m, i) => {
      if (!parts.includes(i) && m.hp > 0) gainXp(m, Math.round(base * 0.25));
    });
    if (b.foe + 1 < b.foes.length) {
      b.foe++;
      b.stages.foe = zero();
      b.dots.foe = 0;
      b.participants = [b.me];
      out.push({ t: 'send', who: 'foe', idx: b.foe, left: b.foes[b.foe]!.hp });
    } else {
      b.over = 'won';
      const coins = b.wild ? 8 + f.lvl * 2 : 120 + b.region * 70;
      c.coins += coins;
      c.wins++;
      if (!b.wild) c.badges = Math.max(c.badges, b.region + 1);
      out.push({ t: 'coins', amt: coins });
      out.push({ t: 'end', result: 'won' });
    }
  }
  const me = c.team[b.me]!;
  if (me.hp <= 0 && !b.over) {
    out.push({ t: 'faint', who: 'me' });
    if (!c.team.some((m) => m.hp > 0)) {
      b.over = 'lost';
      const lost = Math.floor(c.coins * 0.1);
      c.coins -= lost;
      healAll(c);
      out.push({ t: 'end', result: 'lost' });
    }
  }
}

/** Our creature must be replaced (it fainted) before the battle goes on. */
export const mustSwap = (b: Battle, c: Career) => !b.over && c.team[b.me]!.hp <= 0;

export type Action = { t: 'move'; slot: number } | { t: 'swap'; idx: number } | { t: 'tonic'; idx: number } | { t: 'throw'; great: boolean } | { t: 'flee' };

/** Resolve one turn. A forced swap after a faint costs no turn. */
export function turn(b: Battle, c: Career, a: Action): Line[] {
  const out: Line[] = [];
  if (b.over) return out;
  if (a.t === 'swap') {
    const m = c.team[a.idx];
    if (!m || m.hp <= 0 || a.idx === b.me) return out;
    const forced = c.team[b.me]!.hp <= 0;
    b.me = a.idx;
    b.stages.me = zero();
    b.dots.me = 0;
    b.participants.push(a.idx);
    out.push({ t: 'swap', idx: a.idx, left: m.hp });
    if (forced) return out;
    act(b, c, 'foe', foeMove(b, c), out);
    checkFaints(b, c, out);
    endOfTurn(b, c, out);
    checkFaints(b, c, out);
    b.turn++;
    return out;
  }
  if (c.team[b.me]!.hp <= 0) return out;
  if (a.t === 'flee') {
    if (!b.wild) return out;
    const ok = R(b) < 0.5 + (eff_stat(c.team[b.me]!, b.stages.me, 'spd') / eff_stat(b.foes[0]!, b.stages.foe, 'spd')) * 0.3;
    out.push({ t: 'flee', ok });
    if (ok) {
      b.over = 'fled';
      out.push({ t: 'end', result: 'fled' });
      return out;
    }
  } else if (a.t === 'tonic') {
    const m = c.team[a.idx];
    if (!m || m.hp <= 0 || c.bag.tonic <= 0) return out;
    c.bag.tonic--;
    const amt = Math.min(stats(m).hp - m.hp, 45 + m.lvl * 2);
    m.hp += amt;
    out.push({ t: 'tonic', idx: a.idx, amt, left: m.hp });
  } else if (a.t === 'throw') {
    if (!b.wild) return out;
    const k = a.great ? 'great' : 'lantern';
    if (c.bag[k] <= 0) return out;
    c.bag[k]--;
    const f = b.foes[0]!;
    const p = Math.max(0.05, Math.min(0.95, SPECIES[f.sp]!.catch * (1.25 - f.hp / stats(f).hp) * (a.great ? 1.7 : 1) * (b.dots.foe ? 1.2 : 1)));
    const ok = R(b) < p;
    const shakes = ok ? 3 : Math.min(2, Math.floor(R(b) * 3 * p + p * 2));
    out.push({ t: 'throw', great: a.great, ok, shakes });
    if (ok) {
      b.over = 'caught';
      c.caught[f.sp] = true;
      const mon: Mon = { ...f, xp: 0 };
      if (c.team.length < TEAM) c.team.push(mon);
      else c.box.push(mon);
      out.push({ t: 'end', result: 'caught' });
      return out;
    }
  } else {
    // Both attack; the faster goes first.
    const myMove = movesAt(c.team[b.me]!.sp, c.team[b.me]!.lvl)[a.slot];
    if (myMove === undefined) return out;
    const theirs = foeMove(b, c);
    const ms = eff_stat(c.team[b.me]!, b.stages.me, 'spd');
    const fs = eff_stat(b.foes[b.foe]!, b.stages.foe, 'spd');
    const meFirst = ms > fs || (ms === fs && R(b) < 0.5);
    const order: ['me' | 'foe', number][] = meFirst ? [['me', myMove], ['foe', theirs]] : [['foe', theirs], ['me', myMove]];
    for (const [who, id] of order) {
      const actor = who === 'me' ? c.team[b.me]! : b.foes[b.foe]!;
      if (actor.hp <= 0 || b.over) continue;
      const foeBefore = b.foe;
      act(b, c, who, id, out);
      checkFaints(b, c, out);
      if (b.foe !== foeBefore || c.team[b.me]!.hp <= 0) break; // a new foe came in, or we must swap
    }
    endOfTurn(b, c, out);
    checkFaints(b, c, out);
    b.turn++;
    return out;
  }
  // Items and failed escapes: the foe still gets its turn.
  act(b, c, 'foe', foeMove(b, c), out);
  checkFaints(b, c, out);
  endOfTurn(b, c, out);
  checkFaints(b, c, out);
  b.turn++;
  return out;
}

export const score = (c: Career) => c.badges * 1000 + c.caught.filter(Boolean).length * 150 + c.wins * 5;
export const champion = (c: Career) => c.badges >= REGIONS;
