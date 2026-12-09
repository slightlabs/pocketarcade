/**
 * Star Courier: trade between seven systems, run contracts, upgrade your ship
 * and pay off its loan before the bank takes it back. Pirates attack on some
 * jumps; fights are real time. Pure rules, no DOM; the campaign state is JSON.
 */

export const GOODS = ['food', 'ore', 'alloy', 'med', 'tech', 'lux'] as const;
export type Good = (typeof GOODS)[number];
export const BASE: Record<Good, number> = { food: 20, ore: 34, alloy: 62, med: 95, tech: 130, lux: 210 };

export type Econ = 'farm' | 'mine' | 'forge' | 'lab' | 'resort' | 'frontier';
const MOD: Record<Econ, Record<Good, number>> = {
  farm: { food: 0.55, ore: 1.2, alloy: 1.15, med: 1.1, tech: 1.25, lux: 1.05 },
  mine: { food: 1.35, ore: 0.5, alloy: 0.9, med: 1.2, tech: 1.1, lux: 1.2 },
  forge: { food: 1.15, ore: 1.4, alloy: 0.6, med: 1, tech: 0.95, lux: 1.1 },
  lab: { food: 1.2, ore: 1.1, alloy: 1.25, med: 0.65, tech: 0.6, lux: 1.15 },
  resort: { food: 1.3, ore: 1.2, alloy: 1.1, med: 1.25, tech: 1.15, lux: 0.6 },
  frontier: { food: 1.45, ore: 0.85, alloy: 1.35, med: 1.45, tech: 1.4, lux: 1.4 },
};

export interface System { name: string; x: number; y: number; econ: Econ; danger: number; hue: number; links: number[] }
/** Fixed map, positions on a 320×400 chart. */
export const SYSTEMS: System[] = [
  { name: 'Vela Reach', x: 160, y: 360, econ: 'farm', danger: 0, hue: 140, links: [1, 2] },
  { name: 'Kestrel', x: 60, y: 280, econ: 'mine', danger: 1, hue: 30, links: [0, 3, 2] },
  { name: 'Orrin Gate', x: 250, y: 270, econ: 'forge', danger: 1, hue: 10, links: [0, 1, 4] },
  { name: 'Halcyon', x: 90, y: 160, econ: 'lab', danger: 1, hue: 200, links: [1, 4, 5] },
  { name: 'Mirefall', x: 240, y: 150, econ: 'resort', danger: 2, hue: 300, links: [2, 3, 6] },
  { name: 'Taurin Deep', x: 60, y: 40, econ: 'frontier', danger: 3, hue: 0, links: [3, 6] },
  { name: 'Lumen Spire', x: 230, y: 40, econ: 'lab', danger: 2, hue: 260, links: [4, 5] },
];

export type Part = 'laser' | 'shield' | 'hull' | 'engine' | 'hold';
export const PARTS: Part[] = ['laser', 'shield', 'hull', 'engine', 'hold'];
export const PART_COST = [700, 1600, 3200];
export const LOAN = 12000;
export const DEADLINE = 150;
export const JUMP_DAYS = 2;
export const FUEL_PRICE = 12;

export interface Contract {
  id: number;
  kind: 'parcel' | 'bounty';
  to: number;
  reward: number;
  due: number;
}

export interface CourierState {
  at: number;
  day: number;
  credits: number;
  debt: number;
  fuel: number;
  hullDmg: number;
  cargo: Record<Good, number>;
  /** What you paid on average, to show profit. */
  paid: Record<Good, number>;
  parts: Record<Part, number>;
  offers: Contract[];
  jobs: Contract[];
  /** Price noise per system and good, drifts each jump. */
  drift: number[];
  kills: number;
  nextId: number;
  phase: 'dock' | 'won' | 'lost';
  lostWhy: string;
  seed: number;
}

export function rand(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const zero = () => Object.fromEntries(GOODS.map((g) => [g, 0])) as Record<Good, number>;

export function createCourier(seed: number): CourierState {
  const s: CourierState = {
    at: 0,
    day: 1,
    credits: 1200,
    debt: LOAN,
    fuel: 4,
    hullDmg: 0,
    cargo: zero(),
    paid: zero(),
    parts: { laser: 0, shield: 0, hull: 0, engine: 0, hold: 0 },
    offers: [],
    jobs: [],
    drift: [],
    kills: 0,
    nextId: 1,
    phase: 'dock',
    lostWhy: '',
    seed: seed >>> 0,
  };
  s.drift = SYSTEMS.flatMap(() => GOODS.map(() => 0.85 + rand(s) * 0.3));
  s.offers = makeOffers(s);
  return s;
}

// ---------- ship ----------

export const holdSize = (s: CourierState) => 16 + 8 * s.parts.hold;
export const tankSize = 6;
export const maxHull = (s: CourierState) => 100 + 40 * s.parts.hull;
export const used = (s: CourierState) => GOODS.reduce((n, g) => n + s.cargo[g], 0) + 2 * s.jobs.filter((j) => j.kind === 'parcel').length;
export const repairCost = (s: CourierState) => Math.ceil(s.hullDmg * 4);
export const partCost = (s: CourierState, p: Part) => PART_COST[s.parts[p]] ?? Infinity;

// ---------- market ----------

export function price(s: CourierState, sys: number, g: Good): number {
  return Math.max(4, Math.round(BASE[g] * MOD[SYSTEMS[sys]!.econ][g] * s.drift[sys * GOODS.length + GOODS.indexOf(g)]!));
}
export const sellPrice = (s: CourierState, sys: number, g: Good) => Math.floor(price(s, sys, g) * 0.92);

export function buy(s: CourierState, g: Good, n: number): number {
  const p = price(s, s.at, g);
  const k = Math.max(0, Math.min(n, Math.floor(s.credits / p), holdSize(s) - used(s)));
  if (!k) return 0;
  s.paid[g] = Math.round((s.paid[g] * s.cargo[g] + p * k) / (s.cargo[g] + k));
  s.cargo[g] += k;
  s.credits -= p * k;
  return k;
}

export function sell(s: CourierState, g: Good, n: number): number {
  const k = Math.min(n, s.cargo[g]);
  if (!k) return 0;
  s.cargo[g] -= k;
  s.credits += sellPrice(s, s.at, g) * k;
  if (!s.cargo[g]) s.paid[g] = 0;
  return k;
}

export const cargoValue = (s: CourierState) => GOODS.reduce((n, g) => n + s.cargo[g] * sellPrice(s, s.at, g), 0);
export const score = (s: CourierState) => Math.max(0, Math.round(s.credits + cargoValue(s) + (LOAN - s.debt) + (s.phase === 'won' ? 5000 + (DEADLINE - s.day) * 40 : 0)));

// ---------- station services ----------

export function refuel(s: CourierState): number {
  const k = Math.min(tankSize - s.fuel, Math.floor(s.credits / FUEL_PRICE));
  s.fuel += k;
  s.credits -= k * FUEL_PRICE;
  return k;
}

export function repair(s: CourierState): boolean {
  const c = repairCost(s);
  if (!c || s.credits < c) return false;
  s.credits -= c;
  s.hullDmg = 0;
  return true;
}

export function upgrade(s: CourierState, p: Part): boolean {
  const c = partCost(s, p);
  if (s.credits < c) return false;
  s.credits -= c;
  s.parts[p]++;
  return true;
}

export function pay(s: CourierState, amount: number): number {
  const k = Math.min(amount, s.debt, s.credits);
  s.debt -= k;
  s.credits -= k;
  if (s.debt <= 0 && s.phase === 'dock') s.phase = 'won';
  return k;
}

// ---------- contracts ----------

/** Shortest number of jumps between two systems. */
export function hops(a: number, b: number): number {
  const d = SYSTEMS.map(() => Infinity);
  d[a] = 0;
  const q = [a];
  while (q.length) {
    const c = q.shift()!;
    for (const n of SYSTEMS[c]!.links) if (d[n] === Infinity) {
      d[n] = d[c]! + 1;
      q.push(n);
    }
  }
  return d[b]!;
}

function makeOffers(s: CourierState): Contract[] {
  const out: Contract[] = [];
  for (let k = 0; k < 3; k++) {
    let to = Math.floor(rand(s) * SYSTEMS.length);
    if (to === s.at) to = (to + 1 + Math.floor(rand(s) * (SYSTEMS.length - 1))) % SYSTEMS.length;
    const h = hops(s.at, to);
    const bounty = rand(s) < 0.3;
    const danger = SYSTEMS[to]!.danger;
    out.push({
      id: s.nextId++,
      kind: bounty ? 'bounty' : 'parcel',
      to,
      reward: Math.round((bounty ? 900 + danger * 450 : 220 + h * 200 + danger * 120) * (0.85 + rand(s) * 0.3) / 10) * 10,
      due: s.day + h * JUMP_DAYS + 4 + Math.floor(rand(s) * 8),
    });
  }
  return out;
}

export function accept(s: CourierState, id: number): boolean {
  const c = s.offers.find((o) => o.id === id);
  if (!c || s.jobs.length >= 3) return false;
  if (c.kind === 'parcel' && holdSize(s) - used(s) < 2) return false;
  s.offers = s.offers.filter((o) => o !== c);
  s.jobs.push(c);
  return true;
}

// ---------- travel ----------

export interface Arrival {
  /** Pirates waiting, or 0. */
  pirates: number;
  ace: boolean;
}

/** Jump to a neighbouring system: costs fuel and days. Returns the encounter to fight first. */
export function jump(s: CourierState, to: number): Arrival | null {
  if (s.phase !== 'dock' || !SYSTEMS[s.at]!.links.includes(to) || s.fuel < 1) return null;
  s.fuel--;
  s.day += JUMP_DAYS;
  s.at = to;
  // Prices drift a little every jump.
  s.drift = s.drift.map((d) => Math.max(0.7, Math.min(1.3, d + (rand(s) - 0.5) * 0.12)));
  const danger = SYSTEMS[to]!.danger;
  const ace = s.jobs.some((j) => j.kind === 'bounty' && j.to === to);
  const n = ace ? 1 + Math.floor(danger / 2) : rand(s) < 0.12 + 0.14 * danger ? 1 + Math.floor(rand(s) * (1 + danger)) + (s.day > 70 ? 1 : 0) : 0;
  return { pirates: Math.min(4, n), ace };
}

export interface DockReport { delivered: number; failed: number; bounty: number }

/** Arrive at the station after the jump (and any fight). */
export function dock(s: CourierState, wonAce: boolean): DockReport {
  const r: DockReport = { delivered: 0, failed: 0, bounty: 0 };
  s.jobs = s.jobs.filter((j) => {
    if (j.due < s.day) {
      r.failed++;
      return false;
    }
    if (j.to !== s.at) return true;
    if (j.kind === 'parcel') {
      r.delivered += j.reward;
      s.credits += j.reward;
      return false;
    }
    if (wonAce) {
      r.bounty += j.reward;
      s.credits += j.reward;
      return false;
    }
    return true;
  });
  s.offers = makeOffers(s);
  if (s.day > DEADLINE && s.debt > 0) {
    s.phase = 'lost';
    s.lostWhy = 'deadline';
  } else if (s.fuel < 1 && s.credits < FUEL_PRICE && !GOODS.some((g) => s.cargo[g])) {
    s.phase = 'lost';
    s.lostWhy = 'stranded';
  }
  return r;
}

// ---------- combat ----------

export const ARENA = 1000;

export interface ShipBody { x: number; y: number; a: number; vx: number; vy: number; hp: number; maxHp: number; cd: number; flash: number }
export interface Pirate extends ShipBody { id: number; ace: boolean; turn: number; speed: number; dmg: number; orbit: number }
export interface Bolt { x: number; y: number; vx: number; vy: number; life: number; dmg: number; mine: boolean }

export interface Fight {
  me: ShipBody;
  shield: number;
  maxShield: number;
  foes: Pirate[];
  bolts: Bolt[];
  t: number;
  charge: number;
  over: '' | 'won' | 'lost' | 'fled';
  loot: number;
  aceDown: boolean;
  seed: number;
}

export type FightEv = { t: 'shot'; mine: boolean } | { t: 'hit'; x: number; y: number; me: boolean; shield?: boolean } | { t: 'boom'; x: number; y: number; ace: boolean } | { t: 'won' } | { t: 'lost' };

export const CHARGE_SECONDS = 12;
const turnRate = (s: CourierState) => 3.2 + 0.4 * s.parts.engine;
const thrust = (s: CourierState) => 260 + 40 * s.parts.engine;
export const laserDmg = (s: CourierState) => 10 + 5 * s.parts.laser;

export function createFight(s: CourierState, a: Arrival): Fight {
  const f: Fight = {
    me: { x: 0, y: 0, a: -Math.PI / 2, vx: 0, vy: 0, hp: maxHull(s) - s.hullDmg, maxHp: maxHull(s), cd: 0, flash: 0 },
    shield: 30 + 25 * s.parts.shield,
    maxShield: 30 + 25 * s.parts.shield,
    foes: [],
    bolts: [],
    t: 0,
    charge: 0,
    over: '',
    loot: 0,
    aceDown: false,
    seed: s.seed ^ 0x9e3779b9,
  };
  const tier = SYSTEMS[s.at]!.danger + s.day / 60;
  for (let i = 0; i < a.pirates; i++) {
    const ace = a.ace && i === 0;
    const ang = rand(f) * Math.PI * 2;
    const hp = Math.round((ace ? 320 : 100) * (1 + tier * 0.3));
    f.foes.push({
      id: i,
      ace,
      x: Math.cos(ang) * 380,
      y: Math.sin(ang) * 380,
      a: ang + Math.PI,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      cd: 1 + rand(f),
      flash: 0,
      turn: ace ? 2.6 : 1.9 + rand(f) * 0.6,
      speed: (ace ? 220 : 180) + tier * 10,
      dmg: Math.round((ace ? 13 : 8) * (1 + tier * 0.2)),
      orbit: rand(f) < 0.5 ? 1 : -1,
    });
  }
  return f;
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function fly(b: ShipBody, want: number, gas: number, turn: number, power: number, max: number, dt: number) {
  const d = wrapAngle(want - b.a);
  b.a += Math.max(-turn * dt, Math.min(turn * dt, d));
  b.vx += Math.cos(b.a) * power * gas * dt;
  b.vy += Math.sin(b.a) * power * gas * dt;
  const v = Math.hypot(b.vx, b.vy);
  if (v > max) {
    b.vx *= max / v;
    b.vy *= max / v;
  }
  b.vx *= 1 - 0.6 * dt;
  b.vy *= 1 - 0.6 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Soft arena edge.
  const r = Math.hypot(b.x, b.y);
  if (r > ARENA / 2) {
    b.vx -= (b.x / r) * 400 * dt;
    b.vy -= (b.y / r) * 400 * dt;
  }
}

/**
 * One step of the fight. `steer` is the heading you want (or null to hold),
 * `gas` 0..1. Your guns fire on their own at any pirate in front of you.
 */
export function stepFight(s: CourierState, f: Fight, dt: number, steer: number | null, gas: number, turnInput = 0): FightEv[] {
  const ev: FightEv[] = [];
  if (f.over) return ev;
  f.t += dt;
  f.charge = Math.min(1, f.charge + dt / CHARGE_SECONDS);
  const me = f.me;
  const want = steer ?? me.a + turnInput * 1.2;
  fly(me, want, gas, turnRate(s), thrust(s), 230 + 25 * s.parts.engine, dt);
  me.flash = Math.max(0, me.flash - dt);
  me.cd -= dt;
  f.shield = Math.min(f.maxShield, f.shield + (3 + 2 * s.parts.shield) * dt);
  // Auto-aim: fire at a pirate inside the front cone.
  if (me.cd <= 0) {
    const tgt = f.foes.find((p) => {
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      return d < 420 && Math.abs(wrapAngle(Math.atan2(p.y - me.y, p.x - me.x) - me.a)) < 0.5;
    });
    if (tgt) {
      me.cd = 0.26;
      // Light aim assist: lead the target a little.
      const lead = Math.hypot(tgt.x - me.x, tgt.y - me.y) / 620;
      const aim = Math.atan2(tgt.y + tgt.vy * lead - me.y, tgt.x + tgt.vx * lead - me.x);
      f.bolts.push({ x: me.x + Math.cos(me.a) * 14, y: me.y + Math.sin(me.a) * 14, vx: Math.cos(aim) * 620, vy: Math.sin(aim) * 620, life: 0.8, dmg: laserDmg(s), mine: true });
      ev.push({ t: 'shot', mine: true });
    }
  }
  for (const p of f.foes) {
    p.flash = Math.max(0, p.flash - dt);
    const dx = me.x - p.x;
    const dy = me.y - p.y;
    const d = Math.hypot(dx, dy);
    // Attack runs: dive at you firing, then peel away and come round again.
    const toMe = Math.atan2(dy, dx);
    const run = Math.sin(f.t * 0.7 + p.id * 2.1) > -0.35 || d > 300;
    const want2 = run ? toMe : toMe + p.orbit * 1.6;
    fly(p, want2, run && d < 120 ? 0.3 : 1, p.turn, 220, p.speed, dt);
    p.cd -= dt;
    if (p.cd <= 0 && d < 360 && Math.abs(wrapAngle(toMe - p.a)) < 0.45) {
      p.cd = (p.ace ? 0.32 : 0.5) + rand(f) * 0.3;
      const aim = toMe + (rand(f) - 0.5) * 0.16;
      f.bolts.push({ x: p.x, y: p.y, vx: Math.cos(aim) * 420, vy: Math.sin(aim) * 420, life: 1, dmg: p.dmg, mine: false });
      ev.push({ t: 'shot', mine: false });
    }
  }
  for (const b of f.bolts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.mine) {
      for (const p of f.foes) if (b.life > 0 && (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < (p.ace ? 20 : 15) ** 2) {
        b.life = 0;
        p.hp -= b.dmg;
        p.flash = 0.1;
        ev.push({ t: 'hit', x: b.x, y: b.y, me: false });
      }
    } else if ((me.x - b.x) ** 2 + (me.y - b.y) ** 2 < 14 ** 2) {
      b.life = 0;
      const toShield = Math.min(f.shield, b.dmg);
      f.shield -= toShield;
      me.hp -= b.dmg - toShield;
      me.flash = 0.15;
      ev.push({ t: 'hit', x: b.x, y: b.y, me: true, shield: toShield >= b.dmg });
    }
  }
  f.bolts = f.bolts.filter((b) => b.life > 0);
  for (const p of f.foes.filter((q) => q.hp <= 0)) {
    ev.push({ t: 'boom', x: p.x, y: p.y, ace: p.ace });
    f.loot += p.ace ? 0 : Math.round(120 + rand(f) * 180 + s.day * 3);
    if (p.ace) f.aceDown = true;
    s.kills++;
  }
  f.foes = f.foes.filter((p) => p.hp > 0);
  if (me.hp <= 0) {
    me.hp = 0;
    f.over = 'lost';
    ev.push({ t: 'lost' });
  } else if (!f.foes.length) {
    f.over = 'won';
    ev.push({ t: 'won' });
  }
  return ev;
}

/** Escape once the jump drive has charged. */
export function flee(f: Fight): boolean {
  if (f.over || f.charge < 1) return false;
  f.over = 'fled';
  return true;
}

/** Carry the fight's outcome back into the campaign. */
export function endFight(s: CourierState, f: Fight): void {
  s.hullDmg = Math.max(0, f.me.maxHp - f.me.hp);
  if (f.over === 'won') s.credits += f.loot;
  if (f.over === 'lost') {
    s.phase = 'lost';
    s.lostWhy = 'destroyed';
  }
}
