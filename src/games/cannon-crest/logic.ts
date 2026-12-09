/**
 * Cannon Crest: turn-based artillery duels on destructible ground. Pure rules and physics.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const H = 640;
export const GROUND_MIN = 250;
export const GRAVITY = 260;
export const MAX_POWER = 430;
export const DUELS = 12;
export const TANK_W = 22;

export type Weapon = 'shell' | 'heavy' | 'triple' | 'cluster';
export const WEAPONS: Weapon[] = ['shell', 'heavy', 'triple', 'cluster'];
export const BLAST: Record<Weapon, { r: number; dmg: number }> = {
  shell: { r: 22, dmg: 34 },
  heavy: { r: 38, dmg: 55 },
  triple: { r: 18, dmg: 24 },
  cluster: { r: 16, dmg: 18 },
};
export const PRICE: Record<Weapon | 'armor' | 'fuel' | 'repair', number> = { shell: 0, heavy: 40, triple: 35, cluster: 50, armor: 120, fuel: 60, repair: 50 };

export interface Tank { x: number; y: number; hp: number; angle: number; power: number; fuel: number; fall: number }
export interface Shell { x: number; y: number; vx: number; vy: number; w: Weapon; child: boolean; trail: [number, number][] }
export interface Duel {
  diff: Difficulty;
  duel: number;
  ground: number[];
  tanks: [Tank, Tank];
  turn: number;
  wind: number;
  shells: Shell[];
  phase: 'aim' | 'fly' | 'won' | 'lost' | 'shop' | 'done';
  ammo: Record<Weapon, number>;
  weapon: Weapon;
  coins: number;
  armor: number;
  maxFuel: number;
  score: number;
  seed: number;
  shots: number;
}

export type Ev = { t: 'boom' | 'hit' | 'land' | 'split'; x: number; y: number; r?: number; dmg?: number; who?: number };

export const rand = (d: { seed: number }) => {
  d.seed = (d.seed + 0x6d2b79f5) | 0;
  let t = d.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { err: number; hp: number }> = {
  easy: { err: 1.6, hp: 0.8 },
  normal: { err: 1, hp: 1 },
  hard: { err: 0.8, hp: 1.15 },
};

/** Terrain height (y of the surface) for each column; rougher later in the campaign. */
export function makeGround(d: { seed: number }, duel: number): number[] {
  const g: number[] = [];
  const a1 = 30 + rand(d) * 40 + duel * 4;
  const a2 = 15 + rand(d) * 25;
  const f1 = 0.008 + rand(d) * 0.01;
  const f2 = 0.025 + rand(d) * 0.02;
  const p1 = rand(d) * 9;
  const p2 = rand(d) * 9;
  // A ridge or valley in the middle makes direct shots harder as you climb.
  const mid = (rand(d) < 0.5 ? -1 : 1) * Math.min(110, 20 + duel * 9);
  for (let x = 0; x < W; x++) {
    const m = Math.exp(-(((x - W / 2) / 60) ** 2)) * mid;
    g.push(Math.max(GROUND_MIN - 60, Math.min(H - 80, 470 + Math.sin(x * f1 + p1) * a1 + Math.sin(x * f2 + p2) * a2 - m)));
  }
  return g;
}

export const surface = (d: Duel, x: number) => d.ground[Math.max(0, Math.min(W - 1, Math.round(x)))]!;

function placeTank(d: Duel, t: Tank) {
  t.x = Math.max(12, Math.min(W - 12, t.x));
  t.y = surface(d, t.x);
}

export function setupDuel(d: Duel) {
  d.ground = makeGround(d, d.duel);
  const hp = Math.round((80 + d.duel * 6) * DIFF[d.diff].hp);
  d.tanks = [
    { x: 40 + rand(d) * 30, y: 0, hp: 100, angle: -Math.PI / 4, power: 0.6, fuel: d.maxFuel, fall: 0 },
    { x: W - 40 - rand(d) * 30, y: 0, hp, angle: (-Math.PI * 3) / 4, power: 0.6, fuel: 40, fall: 0 },
  ];
  d.tanks.forEach((t) => placeTank(d, t));
  d.turn = 0;
  d.wind = Math.round((rand(d) - 0.5) * (20 + d.duel * 6));
  d.shells = [];
  d.phase = 'aim';
  d.weapon = 'shell';
}

export function createDuel(seed: number, diff: Difficulty): Duel {
  const d: Duel = {
    diff,
    duel: 0,
    ground: [],
    tanks: [
      { x: 0, y: 0, hp: 100, angle: 0, power: 0, fuel: 0, fall: 0 },
      { x: 0, y: 0, hp: 100, angle: 0, power: 0, fuel: 0, fall: 0 },
    ],
    turn: 0,
    wind: 0,
    shells: [],
    phase: 'aim',
    ammo: { shell: 99, heavy: 2, triple: 2, cluster: 1 },
    weapon: 'shell',
    coins: 0,
    armor: 0,
    maxFuel: 50,
    score: 0,
    seed,
    shots: 0,
  };
  setupDuel(d);
  return d;
}

export const enemyMax = (d: Duel) => Math.round((80 + d.duel * 6) * DIFF[d.diff].hp);
export const muzzle = (t: Tank) => [t.x + Math.cos(t.angle) * 14, t.y - 10 + Math.sin(t.angle) * 14] as const;

/** Drive along the ground, spending fuel. */
export function drive(d: Duel, dir: number, dist = 4): boolean {
  const t = d.tanks[d.turn]!;
  if (d.phase !== 'aim' || t.fuel <= 0) return false;
  const nx = t.x + dir * dist;
  // Too steep to climb.
  if (surface(d, t.x) - surface(d, nx) > dist * 2.2) return false;
  t.fuel = Math.max(0, t.fuel - dist);
  t.x = nx;
  placeTank(d, t);
  return true;
}

export function fire(d: Duel): boolean {
  if (d.phase !== 'aim') return false;
  const t = d.tanks[d.turn]!;
  const w = d.turn === 0 ? d.weapon : 'shell';
  if (d.turn === 0) {
    if (d.ammo[w] <= 0) return false;
    if (w !== 'shell') d.ammo[w]--;
    d.shots++;
  }
  const [mx, my] = muzzle(t);
  const v = t.power * MAX_POWER;
  const spreads = w === 'triple' ? [-0.07, 0, 0.07] : [0];
  for (const s of spreads) {
    const a = t.angle + s;
    d.shells.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w, child: false, trail: [] });
  }
  d.phase = 'fly';
  return true;
}

function explode(d: Duel, x: number, y: number, w: Weapon, ev: Ev[]) {
  const { r, dmg } = BLAST[w];
  // Carve the ground: a circle removed from each column's top.
  for (let c = Math.max(0, Math.floor(x - r)); c <= Math.min(W - 1, Math.ceil(x + r)); c++) {
    const dy = Math.sqrt(Math.max(0, r * r - (c - x) ** 2));
    const top = y - dy;
    const bottom = y + dy;
    const g = d.ground[c]!;
    if (bottom > g) d.ground[c] = Math.min(H - 20, g < top ? g + (bottom - top) : bottom);
  }
  ev.push({ t: 'boom', x, y, r });
  d.tanks.forEach((t, i) => {
    const dist = Math.hypot(t.x - x, t.y - 6 - y);
    if (dist < r + 10) {
      let hurt = Math.round(dmg * (1 - Math.max(0, dist - 6) / (r + 10)));
      if (i === 0) hurt = Math.round(hurt * (1 - d.armor * 0.15));
      t.hp = Math.max(0, t.hp - hurt);
      ev.push({ t: 'hit', x: t.x, y: t.y - 10, dmg: hurt, who: i });
    }
  });
}

/** Advance shells; when all have landed, settle tanks and pass the turn. */
export function step(d: Duel, dt: number): Ev[] {
  const ev: Ev[] = [];
  if (d.phase !== 'fly') return ev;
  const n = 4;
  const h = dt / n;
  for (let k = 0; k < n; k++) {
    for (const s of d.shells) {
      s.vx += d.wind * h;
      s.vy += GRAVITY * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      let hitTank = false;
      for (const t of d.tanks) if (Math.abs(s.x - t.x) < TANK_W / 2 && s.y > t.y - 14 && s.y < t.y + 2) hitTank = true;
      if (s.x < -60 || s.x > W + 60 || s.y > H) s.y = 99999;
      else if (hitTank || (s.x >= 0 && s.x < W && s.y >= surface(d, s.x))) {
        explode(d, s.x, s.y, s.w, ev);
        if (s.w === 'cluster' && !s.child) {
          ev.push({ t: 'split', x: s.x, y: s.y });
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i - 2) * 0.35;
            d.shells.push({ x: s.x, y: s.y - 6, vx: Math.cos(a) * 110, vy: Math.sin(a) * 160, w: 'cluster', child: true, trail: [] });
          }
        }
        s.y = 99999;
      }
      if (s.y < 99999) {
        s.trail.push([s.x, s.y]);
        if (s.trail.length > 30) s.trail.shift();
      }
    }
    d.shells = d.shells.filter((s) => s.y < 99999);
  }
  if (d.shells.length) return ev;
  // Tanks drop onto the new ground and take a little fall damage.
  d.tanks.forEach((t, i) => {
    const g = surface(d, t.x);
    if (g > t.y + 1) {
      const drop = g - t.y;
      t.y = g;
      if (drop > 20) {
        const hurt = Math.round(drop / 6);
        t.hp = Math.max(0, t.hp - hurt);
        ev.push({ t: 'land', x: t.x, y: t.y, dmg: hurt, who: i });
      }
    }
  });
  const [me, foe] = d.tanks;
  if (me.hp <= 0) d.phase = 'lost';
  else if (foe.hp <= 0) win(d);
  else {
    d.turn = 1 - d.turn;
    d.phase = 'aim';
    // The wind shifts a little each turn.
    d.wind = Math.max(-80, Math.min(80, Math.round(d.wind + (rand(d) - 0.5) * 16)));
  }
  return ev;
}

function win(d: Duel) {
  const me = d.tanks[0];
  const prize = 60 + d.duel * 12 + Math.round(me.hp / 2);
  d.coins += prize;
  d.score += 1000 + d.duel * 250 + me.hp * 10 + Math.max(0, 6 - d.shots) * 150;
  d.phase = d.duel >= DUELS - 1 ? 'done' : 'won';
}

/** Leave the result screen for the armoury. */
export function toShop(d: Duel) {
  if (d.phase === 'won') d.phase = 'shop';
}

export type Item = Weapon | 'armor' | 'fuel' | 'repair';
export const priceOf = (d: Duel, it: Item) => (it === 'armor' ? PRICE.armor * (d.armor + 1) : it === 'fuel' ? PRICE.fuel + (d.maxFuel - 50) * 2 : PRICE[it]);
export function buy(d: Duel, it: Item): boolean {
  if (d.phase !== 'shop' || it === 'shell') return false;
  const cost = priceOf(d, it);
  if (d.coins < cost) return false;
  if (it === 'armor' && d.armor >= 3) return false;
  if (it === 'fuel' && d.maxFuel >= 110) return false;
  if (it === 'repair' && d.tanks[0].hp >= 100) return false;
  d.coins -= cost;
  if (it === 'armor') d.armor++;
  else if (it === 'fuel') d.maxFuel += 20;
  else if (it === 'repair') d.tanks[0].hp = Math.min(100, d.tanks[0].hp + 40);
  else d.ammo[it]++;
  return true;
}

/** Next duel: your tank keeps its damage (repair it in the armoury). */
export function nextDuel(d: Duel) {
  if (d.phase !== 'shop') return;
  const hp = Math.max(30, d.tanks[0].hp);
  d.duel++;
  d.shots = 0;
  setupDuel(d);
  d.tanks[0].hp = Math.min(100, hp + 25);
}

/** Simulate a single shell for the AI (no wind change, no ground damage). */
export function trace(d: Duel, from: Tank, angle: number, power: number): [number, number] {
  let x = from.x + Math.cos(angle) * 14;
  let y = from.y - 10 + Math.sin(angle) * 14;
  let vx = Math.cos(angle) * power * MAX_POWER;
  let vy = Math.sin(angle) * power * MAX_POWER;
  const h = 1 / 120;
  for (let i = 0; i < 2400; i++) {
    vx += d.wind * h;
    vy += GRAVITY * h;
    x += vx * h;
    y += vy * h;
    if (x < -60 || x > W + 60 || y > H) return [x, y];
    if (x >= 0 && x < W && y >= surface(d, x)) return [x, y];
  }
  return [x, y];
}

/** The rival's aim: search angles and powers for the closest landing, then add a skill-based error. */
export function aiAim(d: Duel) {
  const me = d.tanks[1];
  const target = d.tanks[0];
  let best = { a: me.angle, p: me.power, dist: 1e9 };
  for (let a = -Math.PI + 0.25; a < -Math.PI / 2 + 0.2; a += 0.04) {
    for (let p = 0.25; p <= 1; p += 0.025) {
      const [x, y] = trace(d, me, a, p);
      const dist = Math.hypot(x - target.x, y - target.y);
      if (dist < best.dist) best = { a, p, dist };
    }
  }
  // Rivals get sharper over the campaign.
  const skill = Math.min(0.8, 0.1 + d.duel * 0.06);
  const err = (1 - skill) * DIFF[d.diff].err;
  me.angle = best.a + (rand(d) - 0.5) * 0.36 * err;
  me.power = Math.max(0.2, Math.min(1, best.p + (rand(d) - 0.5) * 0.26 * err));
}
