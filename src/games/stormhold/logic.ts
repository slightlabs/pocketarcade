/**
 * Stormhold: a real-time lane battler. Two castles, three lanes. Gold trickles in; spend it to send units down a
 * lane. Units walk, stop to fight the first foe in range, and batter the castle at the far end. Position p runs
 * 0 (your castle) to LANE (theirs).
 */
import type { Difficulty } from '../shared/difficulty';

export const LANE = 100;
export const LANES = 3;
export const GOLD_CAP = 20;
export const LEVELS = 24;

export type Kind = 'foot' | 'archer' | 'spear' | 'knight' | 'mage' | 'cleric' | 'ram';
export const KINDS: Kind[] = ['foot', 'archer', 'spear', 'knight', 'mage', 'cleric', 'ram'];
export interface UnitDef {
  cost: number;
  hp: number;
  dmg: number;
  rate: number; // seconds between attacks
  range: number;
  speed: number;
  cav?: boolean;
  vsCav?: number; // damage multiplier against cavalry
  vsRanged?: number; // damage multiplier against ranged units
  splash?: number;
  heal?: number;
  siege?: boolean; // ignores units, hits castles hard
  unlock: number; // campaign level it joins your roster
}
export const DEFS: Record<Kind, UnitDef> = {
  foot: { cost: 3, hp: 60, dmg: 8, rate: 0.8, range: 4, speed: 6, unlock: 0 },
  archer: { cost: 4, hp: 34, dmg: 7, rate: 1, range: 22, speed: 5.5, unlock: 0 },
  spear: { cost: 4, hp: 65, dmg: 7, rate: 0.9, range: 6, speed: 5.5, vsCav: 3.5, unlock: 1 },
  knight: { cost: 6, hp: 130, dmg: 12, rate: 1, range: 4, speed: 9, cav: true, vsRanged: 1.8, unlock: 3 },
  mage: { cost: 7, hp: 40, dmg: 13, rate: 1.6, range: 20, speed: 5, splash: 7, unlock: 6 },
  cleric: { cost: 5, hp: 45, dmg: 3, rate: 1.2, range: 14, speed: 5.5, heal: 11, unlock: 9 },
  ram: { cost: 8, hp: 230, dmg: 45, rate: 1.5, range: 3, speed: 3.6, siege: true, unlock: 12 },
};
const ranged = (k: Kind) => DEFS[k].range > 10;

export interface Unit {
  id: number;
  side: 0 | 1;
  kind: Kind;
  lane: number;
  p: number;
  hp: number;
  max: number;
  dmg: number;
  cd: number;
  hit: number; // seconds since last swing (for animation)
  target: number; // id of current target, -1 castle, -2 none
}
export interface Shot {
  lane: number;
  from: number;
  to: number;
  t: number;
  kind: 'arrow' | 'bolt' | 'castle' | 'heal';
  side: 0 | 1;
}
export interface Side {
  gold: number;
  income: number;
  castle: number;
  castleMax: number;
  arrow: number; // castle arrow damage
  arrowCd: number;
  level: Record<Kind, number>;
  roster: Kind[];
  volleyCd: number;
}
export interface Battle {
  level: number;
  t: number;
  units: Unit[];
  shots: Shot[];
  sides: [Side, Side];
  nextId: number;
  ai: Ai;
  over: 0 | 1 | null; // winner
  seed: number;
  kills: [number, number];
}
export interface Career {
  seed: number;
  diff: Difficulty;
  coins: number;
  unlocked: number; // highest playable level index
  stars: number[];
  level: Record<Kind, number>;
  castle: number; // upgrade level
  income: number;
  wins: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const R = (b: Battle) => {
  const s = { seed: b.seed };
  const v = rand(s);
  b.seed = s.seed;
  return v;
};

export const DIFF = { easy: 0.85, normal: 1, hard: 1.12 };
export const UP_MAX = 5;
export const upCost = (lvl: number) => Math.round(50 * 1.6 ** (lvl - 1));
export const castleCost = (lvl: number) => Math.round(80 * 1.55 ** lvl);
export const incomeCost = (lvl: number) => Math.round(90 * 1.6 ** lvl);
const mul = (lvl: number) => 1 + (lvl - 1) * 0.15;

export function newCareer(seed: number, diff: Difficulty): Career {
  return { seed, diff, coins: 0, unlocked: 0, stars: Array(LEVELS).fill(0), level: Object.fromEntries(KINDS.map((k) => [k, 1])) as Record<Kind, number>, castle: 0, income: 0, wins: 0 };
}
export const roster = (lvl: number) => KINDS.filter((k) => DEFS[k].unlock <= lvl);

/** Enemy strength for a campaign level. */
export function foe(level: number, diff: Difficulty) {
  const d = DIFF[diff];
  const ul = Math.min(UP_MAX, 1 + Math.floor(level / 5));
  return {
    income: (0.8 + level * 0.028) * d,
    castle: Math.round((420 + level * 30) * d),
    arrow: 8 + level * 0.4,
    level: Object.fromEntries(KINDS.map((k) => [k, ul])) as Record<Kind, number>,
    roster: roster(Math.max(0, level - 1)),
  };
}

export function newBattle(c: Career, level: number): Battle {
  const f = foe(level, c.diff);
  const me: Side = {
    gold: 6,
    income: 1 + c.income * 0.12,
    castle: 600 + c.castle * 120,
    castleMax: 600 + c.castle * 120,
    arrow: 10 + c.castle * 3,
    arrowCd: 0,
    level: { ...c.level },
    roster: roster(level),
    volleyCd: 10,
  };
  const them: Side = { gold: 6, income: f.income, castle: f.castle, castleMax: f.castle, arrow: f.arrow, arrowCd: 0, level: f.level, roster: f.roster, volleyCd: 999 };
  const s = { seed: c.seed };
  rand(s);
  c.seed = s.seed;
  return { level, t: 0, units: [], shots: [], sides: [me, them], nextId: 1, ai: { want: null, lane: 1, think: 2 }, over: null, seed: s.seed ^ (level * 7919), kills: [0, 0] };
}

export function spawn(b: Battle, side: 0 | 1, kind: Kind, lane: number): boolean {
  const sd = b.sides[side];
  const d = DEFS[kind];
  if (b.over !== null || !sd.roster.includes(kind) || sd.gold < d.cost || lane < 0 || lane >= LANES) return false;
  sd.gold -= d.cost;
  const m = mul(sd.level[kind]);
  const hp = Math.round(d.hp * m);
  b.units.push({ id: b.nextId++, side, kind, lane, p: side === 0 ? 0 : LANE, hp, max: hp, dmg: d.dmg * m, cd: 0.3, hit: 9, target: -2 });
  return true;
}

export const VOLLEY_CD = 22;
export const SURGE_AT = 150;
/** Rain arrows on a stretch of a lane. */
export function volley(b: Battle, side: 0 | 1, lane: number, p: number): boolean {
  const sd = b.sides[side];
  if (sd.volleyCd > 0 || b.over !== null) return false;
  sd.volleyCd = VOLLEY_CD;
  for (const u of b.units) if (u.side !== side && u.lane === lane && Math.abs(u.p - p) <= 12) u.hp -= 45 + sd.arrow;
  for (let k = 0; k < 6; k++) b.shots.push({ lane, from: p - 12 + k * 4.8, to: p - 12 + k * 4.8, t: 0, kind: 'arrow', side });
  return true;
}

const ahead = (u: Unit, o: Unit) => (u.side === 0 ? o.p - u.p : u.p - o.p);

export type Ev = { t: 'die'; side: 0 | 1; kind: Kind } | { t: 'castle'; side: 0 | 1 } | { t: 'hit'; ranged: boolean } | { t: 'win'; side: 0 | 1 };

export function step(b: Battle, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (b.over !== null) return ev;
  b.t += dt;
  // Long battles escalate: both treasuries speed up after two and a half minutes.
  const surge = 1 + Math.max(0, b.t - SURGE_AT) / 45;
  for (const sd of b.sides) {
    sd.gold = Math.min(GOLD_CAP, sd.gold + sd.income * surge * dt);
    sd.volleyCd = Math.max(0, sd.volleyCd - dt);
  }
  for (const u of b.units) {
    if (u.hp <= 0) continue;
    const d = DEFS[u.kind];
    u.cd -= dt;
    u.hit += dt;
    // Find the nearest foe ahead in this lane (rams only care about the castle).
    let foe: Unit | null = null;
    let fd = Infinity;
    if (!d.siege)
      for (const o of b.units) {
        if (o.side === u.side || o.lane !== u.lane || o.hp <= 0) continue;
        const a = ahead(u, o);
        if (a >= -2 && a < fd) {
          fd = a;
          foe = o;
        }
      }
    // Clerics heal the most hurt friend nearby when they can.
    if (d.heal && u.cd <= 0) {
      let best: Unit | null = null;
      for (const o of b.units)
        if (o.side === u.side && o.lane === u.lane && o.hp > 0 && o.hp < o.max && Math.abs(o.p - u.p) <= d.range && (!best || o.hp / o.max < best.hp / best.max)) best = o;
      if (best) {
        best.hp = Math.min(best.max, best.hp + d.heal * mul(b.sides[u.side].level.cleric));
        u.cd = d.rate;
        u.hit = 0;
        b.shots.push({ lane: u.lane, from: u.p, to: best.p, t: 0, kind: 'heal', side: u.side });
      }
    }
    const toCastle = u.side === 0 ? LANE - u.p : u.p;
    if (foe && fd <= d.range) {
      u.target = foe.id;
      if (u.cd <= 0) {
        u.cd = d.rate;
        u.hit = 0;
        let dmg = u.dmg;
        if (DEFS[foe.kind].cav && d.vsCav) dmg *= d.vsCav;
        if (ranged(foe.kind) && d.vsRanged) dmg *= d.vsRanged;
        if (d.splash) {
          for (const o of b.units) if (o.side !== u.side && o.lane === u.lane && o.hp > 0 && Math.abs(o.p - foe.p) <= d.splash) o.hp -= dmg;
        } else foe.hp -= dmg;
        if (ranged(u.kind)) b.shots.push({ lane: u.lane, from: u.p, to: foe.p, t: 0, kind: d.splash ? 'bolt' : 'arrow', side: u.side });
        ev.push({ t: 'hit', ranged: ranged(u.kind) });
      }
    } else if (toCastle <= d.range) {
      u.target = -1;
      if (u.cd <= 0) {
        u.cd = d.rate;
        u.hit = 0;
        const other = b.sides[1 - u.side]!;
        other.castle -= u.dmg * (d.siege ? 1 : 0.6);
        if (ranged(u.kind)) b.shots.push({ lane: u.lane, from: u.p, to: u.side === 0 ? LANE + 4 : -4, t: 0, kind: d.splash ? 'bolt' : 'arrow', side: u.side });
        ev.push({ t: 'castle', side: (1 - u.side) as 0 | 1 });
      }
    } else {
      u.target = -2;
      // Clerics hang back behind the front friend.
      let hold = false;
      if (d.heal) {
        let front = -1;
        for (const o of b.units) if (o.side === u.side && o.lane === u.lane && o !== u && o.hp > 0 && !DEFS[o.kind].heal) front = Math.max(front, u.side === 0 ? o.p : LANE - o.p);
        const mine = u.side === 0 ? u.p : LANE - u.p;
        hold = front >= 0 && mine >= front - 6;
        if (front < 0) hold = mine > 18;
      }
      if (!hold) u.p += (u.side === 0 ? 1 : -1) * d.speed * dt;
      u.p = Math.max(0, Math.min(LANE, u.p));
    }
  }
  // Castle archers shoot the nearest attacker in any lane.
  b.sides.forEach((sd, side) => {
    sd.arrowCd -= dt;
    if (sd.arrowCd > 0) return;
    let best: Unit | null = null;
    let bd = 26;
    for (const u of b.units) {
      if (u.side === side || u.hp <= 0) continue;
      const dist = side === 0 ? u.p : LANE - u.p;
      if (dist < bd) {
        bd = dist;
        best = u;
      }
    }
    if (best) {
      best.hp -= sd.arrow;
      sd.arrowCd = 1.2;
      b.shots.push({ lane: best.lane, from: side === 0 ? -6 : LANE + 6, to: best.p, t: 0, kind: 'castle', side: side as 0 | 1 });
    }
  });
  // The dead.
  for (const u of b.units)
    if (u.hp <= 0) {
      ev.push({ t: 'die', side: u.side, kind: u.kind });
      b.kills[(1 - u.side) as 0 | 1]++;
      // A small bounty keeps the losing side in the fight.
      b.sides[1 - u.side]!.gold = Math.min(GOLD_CAP, b.sides[1 - u.side]!.gold + DEFS[u.kind].cost * 0.25);
    }
  b.units = b.units.filter((u) => u.hp > 0);
  for (const s of b.shots) s.t += dt;
  b.shots = b.shots.filter((s) => s.t < 0.35);
  for (const side of [0, 1] as const)
    if (b.sides[side].castle <= 0 && b.over === null) {
      b.sides[side].castle = 0;
      b.over = (1 - side) as 0 | 1;
      ev.push({ t: 'win', side: b.over });
    }
  return ev;
}

/** Lane pressure from one side's point of view: enemy strength near our castle minus ours. */
export function pressure(b: Battle, side: 0 | 1, lane: number) {
  let v = 0;
  for (const u of b.units) {
    if (u.lane !== lane) continue;
    const near = side === 0 ? 1 - u.p / LANE : u.p / LANE;
    const w = (u.hp + u.dmg * 6) * (0.5 + near);
    v += u.side === side ? -w : w;
  }
  return v;
}

/** A simple commander: defend the lane under most pressure, otherwise push the weakest. Counters what it sees. */
export interface Ai {
  want: Kind | null;
  lane: number;
  think: number;
}
export function think(b: Battle, side: 0 | 1, ai: Ai, dt: number, smart = 1) {
  ai.think -= dt;
  if (ai.think > 0) return;
  ai.think = 0.4 + R(b) * 0.4;
  const sd = b.sides[side];
  if (!ai.want) {
    const ps = [0, 1, 2].map((l) => pressure(b, side, l));
    const worst = ps.indexOf(Math.max(...ps));
    ai.lane = ps[worst]! > 40 || R(b) > 0.5 ? worst : ps.indexOf(Math.min(...ps));
    // What is the other side fielding in that lane?
    const foes = b.units.filter((u) => u.side !== side && u.lane === ai.lane);
    const cav = foes.filter((u) => DEFS[u.kind].cav).length;
    const rng = foes.filter((u) => ranged(u.kind)).length;
    const crowd = foes.length;
    const pick = (k: Kind) => (sd.roster.includes(k) ? k : null);
    let want: Kind | null = null;
    if (R(b) < smart) {
      if (cav >= 1) want = pick('spear');
      else if (rng >= 2) want = pick('knight');
      else if (crowd >= 4) want = pick('mage');
      else if (crowd === 0 && R(b) < 0.25) want = pick('ram');
      else if (R(b) < 0.15) want = pick('cleric');
    }
    want ??= sd.roster[Math.floor(R(b) * Math.min(sd.roster.length, 4))]!;
    ai.want = want;
  }
  if (ai.want && sd.gold >= DEFS[ai.want].cost) {
    spawn(b, side, ai.want, ai.lane);
    ai.want = null;
  }
}

export const starsFor = (b: Battle) => {
  const k = b.sides[0].castle / b.sides[0].castleMax;
  return k > 0.66 ? 3 : k > 0.33 ? 2 : 1;
};
export const rewardFor = (level: number, stars: number) => 30 + level * 8 + stars * 12;

export function settle(c: Career, b: Battle) {
  if (b.over !== 0) return { coins: 10, stars: 0 };
  const stars = starsFor(b);
  const first = c.stars[b.level] === 0;
  const coins = rewardFor(b.level, stars) * (first ? 1 : 0.5);
  c.coins += Math.round(coins);
  c.stars[b.level] = Math.max(c.stars[b.level]!, stars);
  if (b.level + 1 < LEVELS) c.unlocked = Math.max(c.unlocked, b.level + 1);
  c.wins++;
  return { coins: Math.round(coins), stars };
}

export function upgradeUnit(c: Career, k: Kind): boolean {
  const l = c.level[k];
  if (l >= UP_MAX || c.coins < upCost(l)) return false;
  c.coins -= upCost(l);
  c.level[k]++;
  return true;
}
export function upgradeCastle(c: Career): boolean {
  if (c.castle >= UP_MAX || c.coins < castleCost(c.castle)) return false;
  c.coins -= castleCost(c.castle);
  c.castle++;
  return true;
}
export function upgradeIncome(c: Career): boolean {
  if (c.income >= UP_MAX || c.coins < incomeCost(c.income)) return false;
  c.coins -= incomeCost(c.income);
  c.income++;
  return true;
}

export const score = (c: Career) => c.stars.reduce((a, s) => a + s, 0) * 100 + c.wins * 10;
