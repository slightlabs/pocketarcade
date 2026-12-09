/**
 * Thornveil: survive ten minutes of night hordes with weapons that fire on their own.
 * Pure simulation: no DOM, deterministic given the seed and inputs.
 */
import type { Difficulty } from '../shared/difficulty';

export type WeaponId = 'bolt' | 'orbit' | 'nova' | 'chain' | 'thorns' | 'axe';
export type PassiveId = 'might' | 'haste' | 'swift' | 'vigor' | 'magnet' | 'armor';
export type MetaId = 'power' | 'health' | 'speed' | 'greed' | 'reach' | 'revive';
export type FoeKind = 'bat' | 'ghoul' | 'brute' | 'wisp' | 'elite' | 'boss';

export const WEAPONS: WeaponId[] = ['bolt', 'orbit', 'nova', 'chain', 'thorns', 'axe'];
export const PASSIVES: PassiveId[] = ['might', 'haste', 'swift', 'vigor', 'magnet', 'armor'];
export const METAS: MetaId[] = ['power', 'health', 'speed', 'greed', 'reach', 'revive'];
export const MAX_LV = 5;
export const MAX_SLOTS = 4;
export const RUN_TIME = 600;
export const MAPS = 3;
export const META_MAX: Record<MetaId, number> = { power: 5, health: 5, speed: 5, greed: 5, reach: 5, revive: 1 };
export const META_COST = [30, 60, 110, 180, 280];

export interface Meta {
  coins: number;
  ups: Record<MetaId, number>;
  unlocked: number;
  best: number[];
  wins: number[];
}
export const newMeta = (): Meta => ({ coins: 0, ups: { power: 0, health: 0, speed: 0, greed: 0, reach: 0, revive: 0 }, unlocked: 1, best: [0, 0, 0], wins: [0, 0, 0] });
export const metaCost = (m: Meta, id: MetaId) => (id === 'revive' ? 250 : META_COST[Math.min(4, m.ups[id])]!);
export function buyMeta(m: Meta, id: MetaId): boolean {
  if (m.ups[id] >= META_MAX[id]) return false;
  const c = metaCost(m, id);
  if (m.coins < c) return false;
  m.coins -= c;
  m.ups[id]++;
  return true;
}

export interface Foe {
  id: number;
  k: FoeKind;
  x: number;
  y: number;
  hp: number;
  max: number;
  spd: number;
  dmg: number;
  r: number;
  flash: number;
  cd: number;
  kx: number;
  ky: number;
}
export interface Shot {
  id: number;
  w: WeaponId | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  r: number;
  life: number;
  pierce: number;
  hit: number[];
}
export interface Drop {
  x: number;
  y: number;
  k: 'xp' | 'coin' | 'chest' | 'heal';
  v: number;
  pull: boolean;
}
export interface Patch {
  x: number;
  y: number;
  r: number;
  dps: number;
  life: number;
}
export type Choice = { t: 'weapon'; id: WeaponId } | { t: 'passive'; id: PassiveId } | { t: 'heal' } | { t: 'coins' };

export interface Run {
  diff: Difficulty;
  map: number;
  seed: number;
  t: number;
  x: number;
  y: number;
  hp: number;
  ifr: number;
  face: number;
  level: number;
  xp: number;
  weapons: Partial<Record<WeaponId, number>>;
  passives: Partial<Record<PassiveId, number>>;
  cds: Partial<Record<WeaponId, number>>;
  foes: Foe[];
  shots: Shot[];
  drops: Drop[];
  patches: Patch[];
  kills: number;
  coins: number;
  phase: 'play' | 'level' | 'won' | 'dead';
  choices: Choice[];
  pending: number;
  spawnAcc: number;
  nextId: number;
  orbitA: number;
  orbitHits: Record<number, number>;
  elites: number;
  boss: boolean;
  revives: number;
  metaUps: Record<MetaId, number>;
  dmgDealt: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { hp: number; dmg: number; rate: number }> = {
  easy: { hp: 0.65, dmg: 0.6, rate: 0.8 },
  normal: { hp: 1, dmg: 1, rate: 1 },
  hard: { hp: 1.2, dmg: 1.2, rate: 1.1 },
};
const MAP_HP = [1, 1.45, 2];

export const FOE: Record<FoeKind, { hp: number; spd: number; dmg: number; r: number; xp: number }> = {
  bat: { hp: 5, spd: 78, dmg: 4, r: 8, xp: 1 },
  ghoul: { hp: 12, spd: 46, dmg: 6, r: 10, xp: 1 },
  brute: { hp: 70, spd: 36, dmg: 11, r: 15, xp: 4 },
  wisp: { hp: 22, spd: 42, dmg: 9, r: 10, xp: 3 },
  elite: { hp: 900, spd: 44, dmg: 22, r: 22, xp: 40 },
  boss: { hp: 9000, spd: 52, dmg: 30, r: 32, xp: 0 },
};

export const xpNeed = (lv: number) => Math.round(3 + lv * 3 + lv * lv * 0.35);
const pv = (r: Run, p: PassiveId) => r.passives[p] ?? 0;
export const might = (r: Run) => (1 + pv(r, 'might') * 0.12) * (1 + r.metaUps.power * 0.06);
export const haste = (r: Run) => 1 - pv(r, 'haste') * 0.08;
export const speed = (r: Run) => 112 * (1 + pv(r, 'swift') * 0.1) * (1 + r.metaUps.speed * 0.04);
export const maxHp = (r: Run) => 120 + pv(r, 'vigor') * 20 + r.metaUps.health * 12;
export const reach = (r: Run) => 60 * (1 + pv(r, 'magnet') * 0.35) * (1 + r.metaUps.reach * 0.12);
const armor = (r: Run) => pv(r, 'armor') * 1.2;

/** Weapon numbers at a level (1..5). */
export function stats(w: WeaponId, lv: number) {
  const k = lv - 1;
  switch (w) {
    case 'bolt':
      return { cd: 0.8 - k * 0.07, dmg: 14 + k * 5, n: 1 + Math.floor(k / 2), pierce: k >= 3 ? 1 : 0, r: 5, spd: 360 };
    case 'orbit':
      return { cd: 0.5, dmg: 9 + k * 3, n: 2 + Math.floor((k + 1) / 2), pierce: 0, r: 52 + k * 4, spd: 3.2 + k * 0.2 };
    case 'nova':
      return { cd: 3 - k * 0.3, dmg: 16 + k * 6, n: 1, pierce: 0, r: 72 + k * 10, spd: 0 };
    case 'chain':
      return { cd: 2.1 - k * 0.18, dmg: 15 + k * 4, n: 3 + k, pierce: 0, r: 150, spd: 0 };
    case 'thorns':
      return { cd: 0.7 - k * 0.05, dmg: 14 + k * 4, n: 1, pierce: 0, r: 24 + k * 3, spd: 2.6 };
    case 'axe':
      return { cd: 1.7 - k * 0.12, dmg: 24 + k * 6, n: 1 + Math.floor(k / 2), pierce: 99, r: 10, spd: 300 };
  }
}

export function createRun(seed: number, diff: Difficulty, map: number, meta: Meta): Run {
  const r: Run = {
    diff,
    map,
    seed,
    t: 0,
    x: 0,
    y: 0,
    hp: 100,
    ifr: 0,
    face: 1,
    level: 1,
    xp: 0,
    weapons: { bolt: 1 },
    passives: {},
    cds: {},
    foes: [],
    shots: [],
    drops: [],
    patches: [],
    kills: 0,
    coins: 0,
    phase: 'play',
    choices: [],
    pending: 0,
    spawnAcc: 0,
    nextId: 1,
    orbitA: 0,
    orbitHits: {},
    elites: 0,
    boss: false,
    revives: meta.ups.revive,
    metaUps: { ...meta.ups },
    dmgDealt: 0,
  };
  r.hp = maxHp(r);
  return r;
}

const hpScale = (r: Run) => (1 + r.t / 180 + (r.t / 360) ** 2) * DIFF[r.diff].hp * MAP_HP[r.map]!;

export function spawn(r: Run, k: FoeKind, at?: { x: number; y: number }) {
  const a = rand(r) * Math.PI * 2;
  const d = 400 + rand(r) * 60;
  const f = FOE[k];
  const scale = k === 'boss' || k === 'elite' ? DIFF[r.diff].hp * MAP_HP[r.map]! * (1 + r.t / 400) : hpScale(r);
  const hp = Math.round(f.hp * scale);
  const foe: Foe = {
    id: r.nextId++,
    k,
    x: at ? at.x : r.x + Math.cos(a) * d,
    y: at ? at.y : r.y + Math.sin(a) * d,
    hp,
    max: hp,
    spd: f.spd * (1 + r.map * 0.06) * (k === 'bat' ? 0.9 + rand(r) * 0.25 : 1),
    dmg: f.dmg * DIFF[r.diff].dmg * (1 + r.t / 500) * (1 + r.map * 0.2),
    r: f.r,
    flash: 0,
    cd: 1 + rand(r) * 2,
    kx: 0,
    ky: 0,
  };
  r.foes.push(foe);
  return foe;
}

function pickKind(r: Run): FoeKind {
  const t = r.t;
  const roll = rand(r);
  if (t > 240 && roll < 0.12) return 'wisp';
  if (t > 110 && roll < 0.3) return 'brute';
  if (roll < (t < 60 ? 0.6 : 0.4)) return 'bat';
  return 'ghoul';
}

export type Ev =
  | { t: 'hit'; x: number; y: number; dmg: number; crit?: boolean }
  | { t: 'kill'; x: number; y: number; k: FoeKind }
  | { t: 'hurt'; dmg: number }
  | { t: 'pick'; k: Drop['k']; x: number; y: number }
  | { t: 'level' }
  | { t: 'fire'; w: WeaponId; x: number; y: number; tx?: number; ty?: number; pts?: [number, number][] }
  | { t: 'elite' | 'boss' | 'won' | 'dead' | 'revive' };

function damage(r: Run, f: Foe, dmg: number, ev: Ev[], kx = 0, ky = 0) {
  if (f.hp <= 0) return;
  const d = Math.round(dmg);
  f.hp -= d;
  r.dmgDealt += d;
  f.flash = 0.12;
  if (f.k !== 'boss' && f.k !== 'elite') {
    f.kx += kx;
    f.ky += ky;
  }
  ev.push({ t: 'hit', x: f.x, y: f.y - f.r, dmg: d });
  if (f.hp <= 0) kill(r, f, ev);
}

function kill(r: Run, f: Foe, ev: Ev[]) {
  r.kills++;
  ev.push({ t: 'kill', x: f.x, y: f.y, k: f.k });
  if (f.k === 'boss') {
    r.phase = 'won';
    r.coins += Math.round(150 * (1 + r.metaUps.greed * 0.1));
    ev.push({ t: 'won' });
    return;
  }
  if (f.k === 'elite') {
    r.drops.push({ x: f.x, y: f.y, k: 'chest', v: 1, pull: false });
    r.drops.push({ x: f.x + 14, y: f.y, k: 'coin', v: 25, pull: false });
  }
  r.drops.push({ x: f.x, y: f.y, k: 'xp', v: FOE[f.k].xp, pull: false });
  if (rand(r) < 0.06) r.drops.push({ x: f.x + 6, y: f.y - 4, k: 'coin', v: 1, pull: false });
  else if (rand(r) < 0.004) r.drops.push({ x: f.x - 6, y: f.y, k: 'heal', v: 30, pull: false });
}

const nearest = (r: Run, x: number, y: number, max = 1e9, skip?: Set<number>) => {
  let best: Foe | null = null;
  let bd = max * max;
  for (const f of r.foes) {
    if (f.hp <= 0 || skip?.has(f.id)) continue;
    const d = (f.x - x) ** 2 + (f.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
};

function fireWeapons(r: Run, dt: number, ev: Ev[]) {
  const m = might(r);
  for (const w of WEAPONS) {
    const lv = r.weapons[w];
    if (!lv) continue;
    const st = stats(w, lv);
    if (w === 'orbit') {
      r.orbitA += st.spd * dt;
      for (let i = 0; i < st.n; i++) {
        const a = r.orbitA + (i * Math.PI * 2) / st.n;
        const ox = r.x + Math.cos(a) * st.r;
        const oy = r.y + Math.sin(a) * st.r;
        for (const f of r.foes) {
          if (f.hp <= 0 || (r.orbitHits[f.id] ?? 0) > r.t) continue;
          if ((f.x - ox) ** 2 + (f.y - oy) ** 2 < (f.r + 9) ** 2) {
            r.orbitHits[f.id] = r.t + st.cd;
            damage(r, f, st.dmg * m, ev, Math.cos(a) * 60, Math.sin(a) * 60);
          }
        }
      }
      continue;
    }
    r.cds[w] = (r.cds[w] ?? 0) - dt;
    if (r.cds[w]! > 0) continue;
    const cd = st.cd * haste(r);
    if (w === 'bolt') {
      const skip = new Set<number>();
      let fired = false;
      for (let i = 0; i < st.n; i++) {
        const f = nearest(r, r.x, r.y, 330, skip);
        if (!f) break;
        skip.add(f.id);
        const a = Math.atan2(f.y - r.y, f.x - r.x);
        r.shots.push({ id: r.nextId++, w, x: r.x, y: r.y, vx: Math.cos(a) * st.spd, vy: Math.sin(a) * st.spd, dmg: st.dmg * m, r: st.r, life: 1.2, pierce: st.pierce, hit: [] });
        fired = true;
      }
      if (fired) {
        ev.push({ t: 'fire', w, x: r.x, y: r.y });
        r.cds[w] = cd;
      }
    } else if (w === 'nova') {
      let any = false;
      for (const f of r.foes) {
        const d = Math.hypot(f.x - r.x, f.y - r.y);
        if (d < st.r + f.r) {
          any = true;
          damage(r, f, st.dmg * m, ev, ((f.x - r.x) / (d || 1)) * 260, ((f.y - r.y) / (d || 1)) * 260);
        }
      }
      if (any || r.cds[w]! < -1) {
        ev.push({ t: 'fire', w, x: r.x, y: r.y, tx: st.r });
        r.cds[w] = cd;
      }
    } else if (w === 'chain') {
      const first = nearest(r, r.x, r.y, 260);
      if (!first) continue;
      const pts: [number, number][] = [[r.x, r.y]];
      const skip = new Set<number>();
      let cur: Foe | null = first;
      for (let i = 0; i < st.n && cur; i++) {
        skip.add(cur.id);
        pts.push([cur.x, cur.y]);
        damage(r, cur, st.dmg * m, ev);
        cur = nearest(r, cur.x, cur.y, st.r, skip);
      }
      ev.push({ t: 'fire', w, x: r.x, y: r.y, pts });
      r.cds[w] = cd;
    } else if (w === 'thorns') {
      r.patches.push({ x: r.x, y: r.y, r: st.r, dps: st.dmg * m, life: st.spd });
      r.cds[w] = cd;
    } else if (w === 'axe') {
      for (let i = 0; i < st.n; i++) {
        const side = (i % 2 ? -1 : 1) * r.face;
        r.shots.push({ id: r.nextId++, w, x: r.x, y: r.y, vx: side * (60 + i * 30 + rand(r) * 30), vy: -st.spd, dmg: st.dmg * m, r: st.r, life: 2.2, pierce: st.pierce, hit: [] });
      }
      ev.push({ t: 'fire', w, x: r.x, y: r.y });
      r.cds[w] = cd;
    }
  }
}

/** Offer three upgrades. */
export function rollChoices(r: Run): Choice[] {
  const pool: Choice[] = [];
  const wn = Object.keys(r.weapons).length;
  const pn = Object.keys(r.passives).length;
  for (const w of WEAPONS) {
    const lv = r.weapons[w];
    if (lv ? lv < MAX_LV : wn < MAX_SLOTS) pool.push({ t: 'weapon', id: w });
  }
  for (const p of PASSIVES) {
    const lv = r.passives[p];
    if (lv ? lv < MAX_LV : pn < MAX_SLOTS) pool.push({ t: 'passive', id: p });
  }
  const out: Choice[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rand(r) * pool.length), 1)[0]!);
  if (out.length < 3) out.push({ t: 'heal' });
  if (out.length < 3) out.push({ t: 'coins' });
  return out;
}

export function choose(r: Run, i: number): boolean {
  if (r.phase !== 'level') return false;
  const c = r.choices[i];
  if (!c) return false;
  if (c.t === 'weapon') r.weapons[c.id] = (r.weapons[c.id] ?? 0) + 1;
  else if (c.t === 'passive') {
    const before = maxHp(r);
    r.passives[c.id] = (r.passives[c.id] ?? 0) + 1;
    r.hp += maxHp(r) - before;
  } else if (c.t === 'heal') r.hp = maxHp(r);
  else r.coins += 15;
  r.pending--;
  if (r.pending > 0) r.choices = rollChoices(r);
  else {
    r.phase = 'play';
    r.choices = [];
  }
  return true;
}

function levelUp(r: Run, ev: Ev[]) {
  r.pending++;
  if (r.phase === 'play') {
    r.phase = 'level';
    r.choices = rollChoices(r);
  }
  ev.push({ t: 'level' });
}

/** One simulation step; (ix, iy) is the move direction. */
export function step(r: Run, dt: number, ix: number, iy: number): Ev[] {
  const ev: Ev[] = [];
  if (r.phase !== 'play') return ev;
  r.t += dt;
  // Move.
  const m = Math.hypot(ix, iy);
  if (m > 0.01) {
    const k = Math.min(1, m);
    r.x += (ix / m) * k * speed(r) * dt;
    r.y += (iy / m) * k * speed(r) * dt;
    if (Math.abs(ix) > 0.1) r.face = ix > 0 ? 1 : -1;
  }
  r.ifr = Math.max(0, r.ifr - dt);
  r.hp = Math.min(maxHp(r), r.hp + pv(r, 'vigor') * 0.25 * dt);
  // Spawning.
  if (!r.boss) {
    const rate = Math.min(12, 0.8 + r.t / 45 + (r.t / 240) ** 2) * DIFF[r.diff].rate;
    r.spawnAcc += rate * dt;
    while (r.spawnAcc >= 1 && r.foes.length < 220) {
      r.spawnAcc--;
      spawn(r, pickKind(r));
    }
    // Swarm bursts every 75 seconds: a ring of bats.
    if (Math.floor(r.t / 75) > Math.floor((r.t - dt) / 75)) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        spawn(r, 'bat', { x: r.x + Math.cos(a) * 340, y: r.y + Math.sin(a) * 340 });
      }
    }
    const due = Math.floor(r.t / 180);
    if (due > r.elites && r.elites < 3) {
      r.elites++;
      spawn(r, 'elite');
      ev.push({ t: 'elite' });
    }
    if (r.t >= RUN_TIME) {
      r.boss = true;
      spawn(r, 'boss');
      ev.push({ t: 'boss' });
    }
  } else if (r.foes.length < 60) {
    r.spawnAcc += 3 * dt;
    while (r.spawnAcc >= 1) {
      r.spawnAcc--;
      spawn(r, pickKind(r));
    }
  }
  fireWeapons(r, dt, ev);
  // Foes chase, separate a little, and strike on contact.
  const grid = new Map<number, Foe[]>();
  const key = (x: number, y: number) => (Math.floor(x / 28) + 5000) * 10007 + Math.floor(y / 28) + 5000;
  for (const f of r.foes) {
    const k = key(f.x, f.y);
    const cell = grid.get(k);
    if (cell) cell.push(f);
    else grid.set(k, [f]);
  }
  for (const f of r.foes) {
    if (f.hp <= 0) continue;
    f.flash = Math.max(0, f.flash - dt);
    const dx = r.x - f.x;
    const dy = r.y - f.y;
    const d = Math.hypot(dx, dy) || 1;
    // Far stragglers wrap back near the hero.
    if (d > 720 && f.k !== 'boss' && f.k !== 'elite') {
      const a = rand(r) * Math.PI * 2;
      f.x = r.x + Math.cos(a) * 420;
      f.y = r.y + Math.sin(a) * 420;
      continue;
    }
    let mx = (dx / d) * f.spd;
    let my = (dy / d) * f.spd;
    if (f.k === 'wisp' && d < 170) {
      mx = (-dy / d) * f.spd * 0.6;
      my = (dx / d) * f.spd * 0.6;
    }
    let sx = 0;
    let sy = 0;
    const cx = Math.floor(f.x / 28);
    const cy = Math.floor(f.y / 28);
    for (let gx = cx - 1; gx <= cx + 1; gx++)
      for (let gy = cy - 1; gy <= cy + 1; gy++) {
        const cell = grid.get((gx + 5000) * 10007 + gy + 5000);
        if (!cell) continue;
        for (const o of cell) {
          if (o === f) continue;
          const ox = f.x - o.x;
          const oy = f.y - o.y;
          const od = ox * ox + oy * oy;
          const rr = f.r + o.r;
          if (od < rr * rr && od > 0.01) {
            const q = Math.sqrt(od);
            sx += (ox / q) * (rr - q);
            sy += (oy / q) * (rr - q);
          }
        }
      }
    f.x += (mx + f.kx) * dt + sx * 0.25;
    f.y += (my + f.ky) * dt + sy * 0.25;
    f.kx *= Math.exp(-dt * 8);
    f.ky *= Math.exp(-dt * 8);
    if (f.k === 'wisp' || f.k === 'boss') {
      f.cd -= dt;
      if (f.cd <= 0 && d < 300) {
        f.cd = f.k === 'boss' ? 1.6 : 2.6;
        const n = f.k === 'boss' ? 10 : 1;
        for (let i = 0; i < n; i++) {
          const a = Math.atan2(dy, dx) + (n > 1 ? (i / n) * Math.PI * 2 : 0);
          r.shots.push({ id: r.nextId++, w: 'enemy', x: f.x, y: f.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, dmg: f.dmg * 0.7, r: 5, life: 4, pierce: 0, hit: [] });
        }
      }
    }
    if (d < f.r + 11 && r.ifr <= 0) hurt(r, f.dmg, ev);
  }
  // Shots.
  for (const s of r.shots) {
    s.life -= dt;
    if (s.w === 'axe') s.vy += 520 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.w === 'enemy') {
      if (r.ifr <= 0 && (s.x - r.x) ** 2 + (s.y - r.y) ** 2 < (s.r + 10) ** 2) {
        hurt(r, s.dmg, ev);
        s.life = 0;
      }
      continue;
    }
    for (const f of r.foes) {
      if (f.hp <= 0 || s.hit.includes(f.id)) continue;
      if ((f.x - s.x) ** 2 + (f.y - s.y) ** 2 < (f.r + s.r) ** 2) {
        s.hit.push(f.id);
        const sp = Math.hypot(s.vx, s.vy) || 1;
        damage(r, f, s.dmg, ev, (s.vx / sp) * 120, (s.vy / sp) * 120);
        if (s.pierce-- <= 0) {
          s.life = 0;
          break;
        }
      }
    }
  }
  r.shots = r.shots.filter((s) => s.life > 0);
  // Thorn patches.
  for (const p of r.patches) {
    p.life -= dt;
    for (const f of r.foes) if (f.hp > 0 && (f.x - p.x) ** 2 + (f.y - p.y) ** 2 < (p.r + f.r) ** 2) damage2(r, f, p.dps * dt, ev);
  }
  r.patches = r.patches.filter((p) => p.life > 0);
  r.foes = r.foes.filter((f) => f.hp > 0);
  if (r.phase !== 'play') return ev;
  // Pickups: drops inside reach fly to the hero.
  const rc = reach(r);
  for (const d of r.drops) {
    const dx = r.x - d.x;
    const dy = r.y - d.y;
    const dist = Math.hypot(dx, dy);
    if (dist < rc || d.k === 'chest') d.pull = d.pull || dist < rc;
    if (!d.pull && d.k === 'xp' && dist < 340) {
      // Gems creep toward the hero so kills at range still count.
      d.x += (dx / dist) * 60 * dt;
      d.y += (dy / dist) * 60 * dt;
    }
    if (d.pull) {
      const sp = Math.max(260, 600 - dist * 2);
      d.x += (dx / (dist || 1)) * Math.min(dist, sp * dt);
      d.y += (dy / (dist || 1)) * Math.min(dist, sp * dt);
    }
    if (dist < 14) {
      const v = d.v;
      d.v = -1;
      ev.push({ t: 'pick', k: d.k, x: d.x, y: d.y });
      if (d.k === 'xp') r.xp += v;
      else if (d.k === 'coin') r.coins += Math.max(1, Math.round(v * (1 + r.metaUps.greed * 0.1)));
      else if (d.k === 'heal') r.hp = Math.min(maxHp(r), r.hp + v);
      else if (d.k === 'chest') levelUp(r, ev);
    }
  }
  r.drops = r.drops.filter((d) => d.v >= 0);
  if (r.drops.length > 400) {
    // Merge far-off xp into one gem to keep things tidy.
    const xp = r.drops.filter((d) => d.k === 'xp');
    const extra = xp.slice(0, xp.length - 300);
    const sum = extra.reduce((a, d) => a + d.v, 0);
    r.drops = r.drops.filter((d) => !extra.includes(d));
    if (extra[0]) r.drops.push({ ...extra[0], v: sum });
  }
  while (r.xp >= xpNeed(r.level)) {
    r.xp -= xpNeed(r.level);
    r.level++;
    levelUp(r, ev);
  }
  return ev;
}

// Damage-over-time ticks without spamming hit numbers.
function damage2(r: Run, f: Foe, amt: number, ev: Ev[]) {
  f.hp -= amt;
  r.dmgDealt += amt;
  if (rand(r) < 0.05) ev.push({ t: 'hit', x: f.x, y: f.y - f.r, dmg: Math.round(amt * 20) });
  if (f.hp <= 0) kill(r, f, ev);
}

function hurt(r: Run, dmg: number, ev: Ev[]) {
  const d = Math.max(1, Math.round(dmg - armor(r)));
  r.hp -= d;
  r.ifr = 0.6;
  ev.push({ t: 'hurt', dmg: d });
  if (r.hp <= 0) {
    if (r.revives > 0) {
      r.revives--;
      r.hp = maxHp(r) * 0.5;
      r.ifr = 2;
      for (const f of r.foes) if (f.k !== 'boss' && f.k !== 'elite' && Math.hypot(f.x - r.x, f.y - r.y) < 160) f.hp = 0;
      r.foes = r.foes.filter((f) => f.hp > 0);
      ev.push({ t: 'revive' });
    } else {
      r.hp = 0;
      r.phase = 'dead';
      ev.push({ t: 'dead' });
    }
  }
}

export const score = (r: Run) => r.kills + r.level * 40 + Math.floor(Math.min(r.t, RUN_TIME)) * 3 + (r.phase === 'won' ? 4000 * (r.map + 1) : 0);

/** Bank a finished run into the meta progress. */
export const bonus = (r: Run) => Math.floor(r.kills / 25) + Math.floor(Math.min(r.t, RUN_TIME) / 30);

export function settle(m: Meta, r: Run) {
  m.coins += r.coins + bonus(r);
  m.best[r.map] = Math.max(m.best[r.map] ?? 0, score(r));
  if (r.phase === 'won') {
    m.wins[r.map] = (m.wins[r.map] ?? 0) + 1;
    m.unlocked = Math.max(m.unlocked, Math.min(MAPS, r.map + 2));
  }
}
