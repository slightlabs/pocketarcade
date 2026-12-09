/**
 * Cinder Keep: ten nights of siege. By night you fight beside your towers; by
 * day you spend the gold on walls, towers and your hero. Pure rules, no DOM.
 * The between-nights state is plain JSON so a campaign saves.
 */
import type { Difficulty } from '../shared/difficulty';

export const NIGHTS = 10;
export const CX = 180;
export const CY = 300;
export const WALL_R = 96;
export const KEEP_R = 28;
export const SEGMENTS = 8;
/** The gate faces down (south). */
export const GATE = 2;
/** Towers stand on the four diagonal wall segments. */
export const SLOT_ANGLES = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];

export type TowerKind = 'archer' | 'brazier' | 'ballista';
export const TOWER_KINDS: TowerKind[] = ['archer', 'brazier', 'ballista'];
export const TOWER_COST: Record<TowerKind, number> = { archer: 70, brazier: 90, ballista: 120 };
export const UPGRADE_COST = [0, 110, 200];
export type Perk = 'sword' | 'armor' | 'burst';
export const PERKS: Perk[] = ['sword', 'armor', 'burst'];
export const PERK_COST = [90, 180, 300];

export type FoeKind = 'goblin' | 'wolf' | 'brute' | 'archer' | 'ram' | 'giant';
export const FOES: Record<FoeKind, { hp: number; speed: number; r: number; wall: number; hit: number; gold: number }> = {
  goblin: { hp: 22, speed: 38, r: 7, wall: 5, hit: 6, gold: 2 },
  wolf: { hp: 16, speed: 74, r: 7, wall: 3, hit: 7, gold: 2 },
  brute: { hp: 90, speed: 24, r: 12, wall: 14, hit: 14, gold: 6 },
  archer: { hp: 20, speed: 34, r: 7, wall: 2, hit: 8, gold: 3 },
  ram: { hp: 180, speed: 17, r: 14, wall: 40, hit: 0, gold: 10 },
  giant: { hp: 1600, speed: 16, r: 24, wall: 60, hit: 24, gold: 100 },
};

export interface Tower { kind: TowerKind; level: number }

export interface KeepState {
  diff: Difficulty;
  night: number;
  gold: number;
  keep: number;
  keepMax: number;
  walls: number[];
  wallMax: number;
  towers: (Tower | null)[];
  perks: Record<Perk, number>;
  kills: number;
  phase: 'day' | 'night' | 'won' | 'lost';
  seed: number;
}

export interface Foe {
  id: number;
  kind: FoeKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  burn: number;
  cd: number;
  flash: number;
  /** What it is hitting right now: a wall segment, 'keep', 'hero' or ''. */
  busy: string;
}

export interface Missile { x: number; y: number; vx: number; vy: number; life: number; dmg: number; foe: boolean; heavy: boolean }

export interface Night {
  t: number;
  queue: FoeKind[];
  spawnCd: number;
  foes: Foe[];
  missiles: Missile[];
  hero: { x: number; y: number; hp: number; maxHp: number; cd: number; burstCd: number; down: number; swing: number; face: number };
  towerCd: number[];
  bursts: { x: number; y: number; t: number; r: number }[];
  nextId: number;
  done: boolean;
  earned: number;
}

export type Ev =
  | { t: 'swing'; x: number; y: number; a: number }
  | { t: 'hit'; x: number; y: number; fire?: boolean }
  | { t: 'kill'; x: number; y: number; kind: FoeKind }
  | { t: 'arrow'; heavy: boolean }
  | { t: 'wall'; seg: number; broke: boolean }
  | { t: 'keep' }
  | { t: 'hurt' }
  | { t: 'down' }
  | { t: 'burst'; x: number; y: number }
  | { t: 'boss' }
  | { t: 'dawn' }
  | { t: 'lost' };

const DIFF = { easy: { hp: 0.75, n: 0.8 }, normal: { hp: 1, n: 1 }, hard: { hp: 1.4, n: 1.3 } } as const;

export function rand(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createKeep(seed: number, diff: Difficulty = 'normal'): KeepState {
  return {
    diff,
    night: 1,
    gold: diff === 'easy' ? 160 : 120,
    keep: 300,
    keepMax: 300,
    walls: new Array<number>(SEGMENTS).fill(120),
    wallMax: 120,
    towers: [null, null, null, null],
    perks: { sword: 0, armor: 0, burst: 0 },
    kills: 0,
    phase: 'day',
    seed: seed >>> 0,
  };
}

export const score = (s: KeepState) => (s.night - 1) * 500 + s.kills * 5 + s.gold + (s.phase === 'won' ? 3000 + s.keep * 5 : 0);

// ---------- day: spending ----------

export const wallRepairCost = (s: KeepState) => Math.ceil(s.walls.reduce((a, w) => a + (s.wallMax - w), 0) / 4);
export const keepRepairCost = (s: KeepState) => Math.ceil((s.keepMax - s.keep) / 2);

export function repairWalls(s: KeepState): boolean {
  const c = wallRepairCost(s);
  if (s.phase !== 'day' || !c || s.gold < c) return false;
  s.gold -= c;
  s.walls = s.walls.map(() => s.wallMax);
  return true;
}
export function repairKeep(s: KeepState): boolean {
  const c = keepRepairCost(s);
  if (s.phase !== 'day' || !c || s.gold < c) return false;
  s.gold -= c;
  s.keep = s.keepMax;
  return true;
}
export function build(s: KeepState, slot: number, kind: TowerKind): boolean {
  if (s.phase !== 'day' || s.towers[slot] || s.gold < TOWER_COST[kind]) return false;
  s.gold -= TOWER_COST[kind];
  s.towers[slot] = { kind, level: 1 };
  return true;
}
export const upgradeCost = (t: Tower | null) => (t && t.level < 3 ? UPGRADE_COST[t.level]! : Infinity);
export function upgradeTower(s: KeepState, slot: number): boolean {
  const t = s.towers[slot] ?? null;
  const c = upgradeCost(t);
  if (s.phase !== 'day' || !t || s.gold < c) return false;
  s.gold -= c;
  t.level++;
  return true;
}
export const perkCost = (s: KeepState, p: Perk) => PERK_COST[s.perks[p]] ?? Infinity;
export function buyPerk(s: KeepState, p: Perk): boolean {
  const c = perkCost(s, p);
  if (s.phase !== 'day' || s.gold < c) return false;
  s.gold -= c;
  s.perks[p]++;
  return true;
}

// ---------- night ----------

export const heroDmg = (s: KeepState) => 12 + 6 * s.perks.sword;
export const heroArmor = (s: KeepState) => 1 - 0.18 * s.perks.armor;
export const burstCooldown = (s: KeepState) => 12 - 2 * s.perks.burst;
export const burstDmg = (s: KeepState) => 40 + 25 * s.perks.burst;
export const towerPos = (slot: number) => [CX + Math.cos(SLOT_ANGLES[slot]!) * WALL_R, CY + Math.sin(SLOT_ANGLES[slot]!) * WALL_R] as const;
export const TOWER_STATS: Record<TowerKind, { range: number; cd: number; dmg: number }> = {
  archer: { range: 135, cd: 0.9, dmg: 11 },
  brazier: { range: 92, cd: 1.5, dmg: 9 },
  ballista: { range: 190, cd: 2.4, dmg: 48 },
};

export function waveFor(s: KeepState): FoeKind[] {
  const n = s.night;
  const q: FoeKind[] = [];
  const total = Math.round((12 + n * 9) * DIFF[s.diff].n);
  for (let i = 0; i < total; i++) {
    const r = rand(s);
    q.push(n >= 6 && r < 0.12 ? 'brute' : n >= 3 && r < 0.3 ? 'archer' : n >= 2 && r < 0.55 ? 'wolf' : r < 0.06 * n ? 'brute' : 'goblin');
  }
  if (n >= 4) for (let k = 0; k < Math.floor(n / 3); k++) q.splice(Math.floor(rand(s) * q.length), 0, 'ram');
  if (n === NIGHTS) q.push('giant');
  return q;
}

export function startNight(s: KeepState): Night {
  s.phase = 'night';
  return {
    t: 0,
    queue: waveFor(s),
    spawnCd: 2,
    foes: [],
    missiles: [],
    hero: { x: CX, y: CY + 50, hp: 100 + 20 * s.perks.armor, maxHp: 100 + 20 * s.perks.armor, cd: 0, burstCd: 3, down: 0, swing: 0, face: 0 },
    towerCd: [0, 0, 0, 0],
    bursts: [],
    nextId: 1,
    done: false,
    earned: 0,
  };
}

export const segmentAt = (x: number, y: number) => {
  const a = Math.atan2(y - CY, x - CX);
  return ((Math.round(a / (Math.PI / 4)) % SEGMENTS) + SEGMENTS) % SEGMENTS;
};
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

function spawnFoe(s: KeepState, n: Night, kind: FoeKind, side: number, along: number): void {
  // From the forest edge: left, right, top or bottom.
  const j = (rand(s) - 0.5) * 60;
  const x = side < 0.33 ? -10 - rand(s) * 20 : side < 0.66 ? 370 + rand(s) * 20 : 30 + along * 300 + j;
  const y = side < 0.66 ? 60 + along * 520 + j : side < 0.83 ? -10 - rand(s) * 20 : 650 + rand(s) * 20;
  const d = FOES[kind];
  const hp = Math.round(d.hp * DIFF[s.diff].hp * (1 + (s.night - 1) * 0.26));
  n.foes.push({ id: n.nextId++, kind, x, y, hp, maxHp: hp, burn: 0, cd: 0, flash: 0, busy: '' });
}

function hurtFoe(s: KeepState, n: Night, f: Foe, dmg: number, ev: Ev[], fire = false): void {
  if (f.hp <= 0) return;
  f.hp -= dmg;
  f.flash = 0.1;
  if (fire) f.burn = 2;
  ev.push({ t: 'hit', x: f.x, y: f.y, fire });
  if (f.hp <= 0) {
    s.kills++;
    const g = FOES[f.kind].gold;
    s.gold += g;
    n.earned += g;
    ev.push({ t: 'kill', x: f.x, y: f.y, kind: f.kind });
  }
}

/** Use the hero's ember burst. */
export function burst(s: KeepState, n: Night): Ev[] {
  const h = n.hero;
  if (h.burstCd > 0 || h.down > 0 || n.done) return [];
  h.burstCd = burstCooldown(s);
  const ev: Ev[] = [{ t: 'burst', x: h.x, y: h.y }];
  n.bursts.push({ x: h.x, y: h.y, t: 0, r: 80 + 10 * s.perks.burst });
  for (const f of n.foes) {
    const d = dist(f.x, f.y, h.x, h.y);
    if (d < 80 + 10 * s.perks.burst) {
      hurtFoe(s, n, f, burstDmg(s), ev, true);
      if (f.kind !== 'ram' && f.kind !== 'giant') {
        f.x += ((f.x - h.x) / (d || 1)) * 30;
        f.y += ((f.y - h.y) / (d || 1)) * 30;
      }
    }
  }
  return ev;
}

/** One step of a night. mx, my: the hero's move, -1..1. */
export function stepNight(s: KeepState, n: Night, dt: number, mx: number, my: number): Ev[] {
  const ev: Ev[] = [];
  if (n.done || s.phase !== 'night') return ev;
  n.t += dt;
  // Spawning.
  n.spawnCd -= dt;
  if (n.queue.length && n.spawnCd <= 0) {
    // Warbands arrive together from one side, so the hero cannot guard everything.
    const pack = Math.min(n.queue.length, 1 + Math.floor(s.night / 2));
    const side = rand(s);
    const along = rand(s);
    for (let i = 0; i < pack; i++) {
      const k = n.queue.shift()!;
      spawnFoe(s, n, k, side, along);
      if (k === 'giant') ev.push({ t: 'boss' });
    }
    n.spawnCd = pack * Math.max(0.55, 2.4 - s.night * 0.16) * (0.6 + rand(s) * 0.8);
  }
  // Hero.
  const h = n.hero;
  h.burstCd = Math.max(0, h.burstCd - dt);
  h.swing = Math.max(0, h.swing - dt);
  if (h.down > 0) {
    h.down -= dt;
    if (h.down <= 0) {
      h.hp = h.maxHp;
      h.x = CX;
      h.y = CY + 40;
    }
  } else {
    const m = Math.hypot(mx, my);
    if (m > 0.05) {
      const k = Math.min(1, m) / m;
      h.x = Math.max(10, Math.min(350, h.x + mx * k * 110 * dt));
      h.y = Math.max(70, Math.min(600, h.y + my * k * 110 * dt));
    }
    h.cd -= dt;
    if (h.cd <= 0) {
      let best: Foe | null = null;
      let bd = 44;
      for (const f of n.foes) {
        const d = dist(f.x, f.y, h.x, h.y) - FOES[f.kind].r;
        if (d < bd && f.hp > 0) {
          bd = d;
          best = f;
        }
      }
      if (best) {
        h.cd = 0.45;
        h.swing = 0.2;
        h.face = Math.atan2(best.y - h.y, best.x - h.x);
        ev.push({ t: 'swing', x: h.x, y: h.y, a: h.face });
        // The swing cleaves everything in a wide arc.
        for (const f of n.foes) {
          const d = dist(f.x, f.y, h.x, h.y) - FOES[f.kind].r;
          const da = Math.abs(Math.atan2(Math.sin(Math.atan2(f.y - h.y, f.x - h.x) - h.face), Math.cos(Math.atan2(f.y - h.y, f.x - h.x) - h.face)));
          if (d < 44 && da < 1.1) hurtFoe(s, n, f, heroDmg(s), ev);
        }
      }
    }
  }
  // Towers.
  s.towers.forEach((t, i) => {
    if (!t) return;
    n.towerCd[i]! -= dt;
    if (n.towerCd[i]! > 0) return;
    const st = TOWER_STATS[t.kind];
    const [tx, ty] = towerPos(i);
    const range = st.range * (1 + 0.1 * (t.level - 1));
    let tgt: Foe | null = null;
    let bd = range;
    for (const f of n.foes) {
      const d = dist(f.x, f.y, tx, ty);
      if (d < bd && f.hp > 0) {
        bd = d;
        tgt = f;
      }
    }
    if (!tgt) return;
    n.towerCd[i] = st.cd * (1 - 0.12 * (t.level - 1));
    const dmg = st.dmg * (1 + 0.35 * (t.level - 1));
    if (t.kind === 'brazier') {
      for (const f of n.foes) if (dist(f.x, f.y, tgt.x, tgt.y) < 34) hurtFoe(s, n, f, dmg, ev, true);
      n.bursts.push({ x: tgt.x, y: tgt.y, t: 0, r: 34 });
    } else {
      const a = Math.atan2(tgt.y - ty, tgt.x - tx);
      const v = t.kind === 'ballista' ? 520 : 420;
      n.missiles.push({ x: tx, y: ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: bd / v + 0.05, dmg, foe: false, heavy: t.kind === 'ballista' });
      ev.push({ t: 'arrow', heavy: t.kind === 'ballista' });
    }
  });
  // Foes.
  const armor = heroArmor(s);
  for (const f of n.foes) {
    if (f.hp <= 0) continue;
    const d = FOES[f.kind];
    f.flash = Math.max(0, f.flash - dt);
    if (f.burn > 0) {
      f.burn -= dt;
      f.hp -= 6 * dt;
      if (f.hp <= 0) hurtFoe(s, n, f, 0.01, ev);
    }
    f.cd -= dt;
    const dk = dist(f.x, f.y, CX, CY);
    const dh = h.down > 0 ? Infinity : dist(f.x, f.y, h.x, h.y);
    // Wolves and archers go for the hero when near; others march on the keep.
    let tx = CX;
    let ty = CY;
    if ((f.kind === 'wolf' && dh < 140) || (f.kind === 'archer' && dh < 220) || dh < d.r + 14) {
      tx = h.x;
      ty = h.y;
    }
    const toT = dist(f.x, f.y, tx, ty);
    f.busy = '';
    if (tx === h.x && ty === h.y && h.down <= 0) {
      if (f.kind === 'archer' && toT < 150) {
        f.busy = 'hero';
        if (f.cd <= 0) {
          f.cd = 1.8;
          const a = Math.atan2(h.y - f.y, h.x - f.x);
          n.missiles.push({ x: f.x, y: f.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 1.2, dmg: d.hit, foe: true, heavy: false });
        }
        continue;
      }
      if (toT < d.r + 12) {
        f.busy = 'hero';
        if (f.cd <= 0) {
          f.cd = 0.9;
          heroHit(n, d.hit * armor, ev);
        }
        continue;
      }
    }
    // Walls stand in the way of anything outside them.
    const seg = segmentAt(f.x, f.y);
    if (dk > WALL_R - 4 && dk < WALL_R + d.r + 6 && s.walls[seg]! > 0 && !(tx === h.x && ty === h.y && dist(h.x, h.y, CX, CY) > WALL_R)) {
      f.busy = `w${seg}`;
      if (f.cd <= 0) {
        f.cd = 1;
        s.walls[seg] = Math.max(0, s.walls[seg]! - d.wall);
        ev.push({ t: 'wall', seg, broke: s.walls[seg] === 0 });
      }
      continue;
    }
    if (dk < KEEP_R + d.r + 2) {
      f.busy = 'keep';
      if (f.cd <= 0) {
        f.cd = 1;
        s.keep = Math.max(0, s.keep - d.wall);
        ev.push({ t: 'keep' });
        if (s.keep <= 0) {
          s.phase = 'lost';
          n.done = true;
          ev.push({ t: 'lost' });
          return ev;
        }
      }
      continue;
    }
    const sp = d.speed * (f.burn > 0 ? 0.8 : 1);
    f.x += ((tx - f.x) / (toT || 1)) * sp * dt;
    f.y += ((ty - f.y) / (toT || 1)) * sp * dt;
  }
  // Missiles.
  for (const m of n.missiles) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.life -= dt;
    if (m.foe) {
      if (h.down <= 0 && dist(m.x, m.y, h.x, h.y) < 10) {
        m.life = 0;
        heroHit(n, m.dmg * armor, ev);
      }
    } else {
      for (const f of n.foes) if (m.life > 0 && f.hp > 0 && dist(m.x, m.y, f.x, f.y) < FOES[f.kind].r + 4) {
        hurtFoe(s, n, f, m.dmg, ev);
        if (!m.heavy) m.life = 0;
      }
    }
  }
  n.missiles = n.missiles.filter((m) => m.life > 0);
  for (const b of n.bursts) b.t += dt;
  n.bursts = n.bursts.filter((b) => b.t < 0.5);
  n.foes = n.foes.filter((f) => f.hp > 0);
  if (!n.queue.length && !n.foes.length) {
    n.done = true;
    s.gold += 30 + s.night * 5;
    if (s.night >= NIGHTS) s.phase = 'won';
    else {
      s.night++;
      s.phase = 'day';
    }
    ev.push({ t: 'dawn' });
  }
  return ev;
}

function heroHit(n: Night, dmg: number, ev: Ev[]): void {
  const h = n.hero;
  h.hp -= dmg;
  ev.push({ t: 'hurt' });
  if (h.hp <= 0) {
    h.hp = 0;
    h.down = 6;
    ev.push({ t: 'down' });
  }
}
