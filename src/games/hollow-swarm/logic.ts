/**
 * Hollow Swarm: survive fifteen minutes in an endless field while the swarm
 * closes in. Weapons fire on their own; you choose an upgrade at each level.
 * Pure rules, no DOM. World units are pixels on an unbounded plane.
 */
import type { Difficulty } from '../shared/difficulty';

export const RUN_SECONDS = 15 * 60;
export const BOSS_AT = [300, 600, 900];
export const MAX_FOES = 320;
export const MAX_LEVEL = 5;

export type WeaponId = 'bolt' | 'orbit' | 'nova' | 'chain' | 'comet';
export type PassiveId = 'might' | 'haste' | 'swift' | 'magnet' | 'vigor' | 'armor';
export type UpgradeId = WeaponId | PassiveId | 'mend';
export const WEAPONS: WeaponId[] = ['bolt', 'orbit', 'nova', 'chain', 'comet'];
export const PASSIVES: PassiveId[] = ['might', 'haste', 'swift', 'magnet', 'vigor', 'armor'];

export type FoeKind = 'mite' | 'grub' | 'wisp' | 'brute' | 'spitter' | 'maw';
export const FOE: Record<FoeKind, { hp: number; speed: number; r: number; dmg: number; xp: number; from: number }> = {
  mite: { hp: 6, speed: 72, r: 7, dmg: 6, xp: 1, from: 0 },
  grub: { hp: 16, speed: 50, r: 10, dmg: 9, xp: 2, from: 30 },
  wisp: { hp: 11, speed: 96, r: 7, dmg: 7, xp: 2, from: 120 },
  brute: { hp: 70, speed: 38, r: 16, dmg: 16, xp: 6, from: 180 },
  spitter: { hp: 26, speed: 44, r: 10, dmg: 10, xp: 4, from: 240 },
  maw: { hp: 900, speed: 46, r: 34, dmg: 28, xp: 60, from: 9999 },
};

export interface Foe {
  id: number;
  kind: FoeKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  vx: number;
  vy: number;
  /** Hit flash and per-source cooldown timers. */
  flash: number;
  orbitCd: number;
  shoot: number;
  boss: boolean;
}

export interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; pierce: number; life: number; hits: number[] }
export interface Spit { x: number; y: number; vx: number; vy: number; life: number; dmg: number }
export interface Gem { x: number; y: number; xp: number; kind: 'xp' | 'heart' | 'magnet'; pull: boolean }
export interface Blast { x: number; y: number; r: number; t: number; kind: 'nova' | 'comet' | 'chain'; pts?: number[]; delay: number; dmg: number; done: boolean }

export interface SwarmState {
  diff: Difficulty;
  t: number;
  x: number;
  y: number;
  /** Facing, for drawing. */
  fx: number;
  fy: number;
  hp: number;
  maxHp: number;
  hurt: number;
  level: number;
  xp: number;
  kills: number;
  bosses: number;
  weapons: Partial<Record<WeaponId, number>>;
  passives: Partial<Record<PassiveId, number>>;
  cd: Record<WeaponId, number>;
  foes: Foe[];
  shots: Shot[];
  spits: Spit[];
  gems: Gem[];
  blasts: Blast[];
  orbitA: number;
  spawnAcc: number;
  ringAt: number;
  bossIdx: number;
  nextId: number;
  /** Pending level-up choices; the run pauses while set. */
  offer: UpgradeId[] | null;
  pendingLevels: number;
  phase: 'play' | 'won' | 'dead';
  rng: () => number;
}

export type Ev =
  | { t: 'hit'; x: number; y: number; dmg: number }
  | { t: 'kill'; x: number; y: number; kind: FoeKind }
  | { t: 'hurt'; dmg: number }
  | { t: 'gem'; kind: Gem['kind'] }
  | { t: 'level' }
  | { t: 'boss' }
  | { t: 'ring' }
  | { t: 'fire'; w: WeaponId }
  | { t: 'won' }
  | { t: 'dead' };

const DIFF = {
  easy: { hp: 0.75, spawn: 0.75, dmg: 0.7 },
  normal: { hp: 1, spawn: 1, dmg: 1 },
  hard: { hp: 1.3, spawn: 1.25, dmg: 1.3 },
} as const;

export function createSwarm(rng: () => number, diff: Difficulty = 'normal'): SwarmState {
  return {
    diff,
    t: 0,
    x: 0,
    y: 0,
    fx: 1,
    fy: 0,
    hp: 100,
    maxHp: 100,
    hurt: 0,
    level: 1,
    xp: 0,
    kills: 0,
    bosses: 0,
    weapons: { bolt: 1 },
    passives: {},
    cd: { bolt: 0.5, orbit: 0, nova: 1, chain: 1, comet: 1 },
    foes: [],
    shots: [],
    spits: [],
    gems: [],
    blasts: [],
    orbitA: 0,
    spawnAcc: 0,
    ringAt: 60,
    bossIdx: 0,
    nextId: 1,
    offer: null,
    pendingLevels: 0,
    phase: 'play',
    rng,
  };
}

// ---------- derived stats ----------

const pv = (s: SwarmState, p: PassiveId) => s.passives[p] ?? 0;
export const might = (s: SwarmState) => 1 + 0.15 * pv(s, 'might');
export const haste = (s: SwarmState) => 1 - 0.08 * pv(s, 'haste');
export const speed = (s: SwarmState) => 120 * (1 + 0.1 * pv(s, 'swift'));
export const reach = (s: SwarmState) => 52 * (1 + 0.3 * pv(s, 'magnet'));
export const regen = (s: SwarmState) => 0.5 * pv(s, 'vigor');
export const armor = (s: SwarmState) => 2 * pv(s, 'armor');
export const xpNeed = (level: number) => 5 + level * 4 + Math.floor(level * level * 0.35);
export const score = (s: SwarmState) => s.kills + Math.floor(s.t) * 2 + s.bosses * 500 + (s.phase === 'won' ? 2000 : 0);

export const orbitBlades = (lv: number) => [0, 2, 3, 3, 4, 5][lv]!;
export const orbitRadius = (lv: number) => 46 + lv * 5;
export const novaRadius = (lv: number) => 70 + lv * 12;

// ---------- spatial grid ----------

const CELL = 48;
let grid = new Map<number, Foe[]>();
const key = (cx: number, cy: number) => (cx + 4096) * 8192 + (cy + 4096);
function rebuild(s: SwarmState): void {
  grid = new Map();
  for (const f of s.foes) {
    const k = key(Math.floor(f.x / CELL), Math.floor(f.y / CELL));
    const b = grid.get(k);
    if (b) b.push(f);
    else grid.set(k, [f]);
  }
}
/** Foes whose centre lies within r (plus their radius) of a point. */
export function near(x: number, y: number, r: number, out: Foe[] = []): Foe[] {
  const c0 = Math.floor((x - r - 34) / CELL);
  const c1 = Math.floor((x + r + 34) / CELL);
  const r0 = Math.floor((y - r - 34) / CELL);
  const r1 = Math.floor((y + r + 34) / CELL);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
    const b = grid.get(key(cx, cy));
    if (!b) continue;
    for (const f of b) {
      const rr = r + FOE[f.kind].r;
      if ((f.x - x) ** 2 + (f.y - y) ** 2 <= rr * rr) out.push(f);
    }
  }
  return out;
}

function nearest(s: SwarmState, x: number, y: number, max: number, skip?: Set<number>): Foe | null {
  let best: Foe | null = null;
  let bd = max * max;
  for (const f of s.foes) {
    if (skip?.has(f.id) || f.hp <= 0) continue;
    const d = (f.x - x) ** 2 + (f.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = f;
    }
  }
  return best;
}

// ---------- spawning ----------

export function spawn(s: SwarmState, kind: FoeKind, x: number, y: number): Foe {
  const d = FOE[kind];
  const boss = kind === 'maw';
  const scale = boss ? 1 + s.bossIdx : 1 + s.t / 170;
  const hp = Math.round(d.hp * scale * DIFF[s.diff].hp);
  const f: Foe = { id: s.nextId++, kind, x, y, hp, maxHp: hp, vx: 0, vy: 0, flash: 0, orbitCd: 0, shoot: 2 + s.rng() * 2, boss };
  s.foes.push(f);
  return f;
}

function edgePoint(s: SwarmState, dist = 380): [number, number] {
  const a = s.rng() * Math.PI * 2;
  return [s.x + Math.cos(a) * dist * (1 + s.rng() * 0.25), s.y + Math.sin(a) * dist * (1 + s.rng() * 0.25)];
}

function pickKind(s: SwarmState): FoeKind {
  const pool = (Object.keys(FOE) as FoeKind[]).filter((k) => FOE[k].from <= s.t);
  // Early kinds thin out as the run goes on.
  const w = pool.map((k) => (k === 'mite' ? Math.max(0.6, 3 - s.t / 120) : k === 'brute' || k === 'spitter' ? 0.6 : 1.4));
  let r = s.rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((r -= w[i]!) <= 0) return pool[i]!;
  return pool[0]!;
}

export const spawnRate = (s: SwarmState) => (1.1 + s.t / 26) * DIFF[s.diff].spawn;

// ---------- the step ----------

const hurtFoe = (s: SwarmState, f: Foe, dmg: number, ev: Ev[], kx = 0, ky = 0) => {
  if (f.hp <= 0) return;
  const d = Math.round(dmg * might(s));
  f.hp -= d;
  f.flash = 0.12;
  if (!f.boss) {
    f.vx += kx;
    f.vy += ky;
  }
  ev.push({ t: 'hit', x: f.x, y: f.y, dmg: d });
};

export function step(s: SwarmState, dt: number, mx: number, my: number): Ev[] {
  const ev: Ev[] = [];
  if (s.phase !== 'play' || s.offer) return ev;
  s.t += dt;
  // Move.
  const m = Math.hypot(mx, my);
  if (m > 0.05) {
    const k = Math.min(1, m) / m;
    s.x += mx * k * speed(s) * dt;
    s.y += my * k * speed(s) * dt;
    s.fx = mx / m;
    s.fy = my / m;
  }
  s.hurt = Math.max(0, s.hurt - dt);
  s.hp = Math.min(s.maxHp, s.hp + regen(s) * dt);

  // Spawns, rings and bosses.
  if (s.foes.length < MAX_FOES) {
    s.spawnAcc += spawnRate(s) * dt;
    while (s.spawnAcc >= 1) {
      s.spawnAcc--;
      const [x, y] = edgePoint(s);
      spawn(s, pickKind(s), x, y);
    }
  }
  if (s.t >= s.ringAt) {
    s.ringAt += 60;
    const n = 18 + Math.floor(s.t / 30);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      spawn(s, s.t > 400 ? 'wisp' : 'mite', s.x + Math.cos(a) * 330, s.y + Math.sin(a) * 330);
    }
    ev.push({ t: 'ring' });
  }
  if (s.bossIdx < BOSS_AT.length && s.t >= BOSS_AT[s.bossIdx]!) {
    const [x, y] = edgePoint(s, 340);
    spawn(s, 'maw', x, y);
    s.bossIdx++;
    ev.push({ t: 'boss' });
  }

  rebuild(s);
  weapons(s, dt, ev);
  foesMove(s, dt, ev);
  projectiles(s, dt, ev);
  pickups(s, dt, ev);

  // Deaths.
  const alive: Foe[] = [];
  for (const f of s.foes) {
    if (f.hp > 0) {
      // Foes left far behind come back around the player.
      if ((f.x - s.x) ** 2 + (f.y - s.y) ** 2 > 720 ** 2 && !f.boss) [f.x, f.y] = edgePoint(s);
      alive.push(f);
      continue;
    }
    s.kills++;
    ev.push({ t: 'kill', x: f.x, y: f.y, kind: f.kind });
    const d = FOE[f.kind];
    if (f.boss) {
      s.bosses++;
      for (let i = 0; i < 12; i++) s.gems.push({ x: f.x + (s.rng() - 0.5) * 60, y: f.y + (s.rng() - 0.5) * 60, xp: 5, kind: 'xp', pull: false });
      s.gems.push({ x: f.x, y: f.y, xp: 0, kind: 'heart', pull: false });
      if (s.bossIdx >= BOSS_AT.length && s.bosses >= BOSS_AT.length) {
        s.phase = 'won';
        ev.push({ t: 'won' });
      }
    } else {
      const r = s.rng();
      s.gems.push({ x: f.x, y: f.y, xp: d.xp, kind: r < 0.006 ? 'heart' : r < 0.008 ? 'magnet' : 'xp', pull: false });
    }
  }
  s.foes = alive;
  if (s.gems.length > 400) merge(s);
  return ev;
}

/** Too many gems on the ground: fold the oldest into one big gem. */
function merge(s: SwarmState): void {
  const old = s.gems.splice(0, 150).filter((g) => g.kind === 'xp');
  const xp = old.reduce((a, g) => a + g.xp, 0);
  if (old[0]) s.gems.push({ x: old[0].x, y: old[0].y, xp, kind: 'xp', pull: false });
}

function weapons(s: SwarmState, dt: number, ev: Ev[]): void {
  const w = s.weapons;
  for (const id of WEAPONS) {
    const lv = w[id];
    if (!lv) continue;
    if (id === 'orbit') continue;
    s.cd[id] -= dt;
    if (s.cd[id] > 0) continue;
    if (id === 'bolt') {
      const n = lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
      // Bolts lock on to a guardian in range, so boss fights resolve.
      const boss = s.foes.find((f) => f.boss && (f.x - s.x) ** 2 + (f.y - s.y) ** 2 < 300 ** 2);
      const target = boss ?? nearest(s, s.x, s.y, 420);
      if (!target) {
        s.cd.bolt = 0.1;
        continue;
      }
      const base = Math.atan2(target.y - s.y, target.x - s.x);
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * 0.16;
        s.shots.push({ x: s.x, y: s.y, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, dmg: 8 + lv * 4, pierce: lv >= 5 ? 3 : lv >= 3 ? 2 : 0, life: 1.1, hits: [] });
      }
      s.cd.bolt = (0.85 - lv * 0.08) * haste(s);
      ev.push({ t: 'fire', w: id });
    } else if (id === 'nova') {
      s.blasts.push({ x: s.x, y: s.y, r: novaRadius(lv), t: 0, kind: 'nova', delay: 0, dmg: 12 + lv * 6, done: false });
      s.cd.nova = (3.2 - lv * 0.28) * haste(s);
      ev.push({ t: 'fire', w: id });
    } else if (id === 'chain') {
      const first = nearest(s, s.x, s.y, 260);
      if (!first) {
        s.cd.chain = 0.2;
        continue;
      }
      const pts = [s.x, s.y];
      const hit = new Set<number>();
      let cur: Foe | null = first;
      for (let j = 0; j < 2 + lv && cur; j++) {
        hit.add(cur.id);
        pts.push(cur.x, cur.y);
        hurtFoe(s, cur, 12 + lv * 4, ev);
        cur = nearest(s, cur.x, cur.y, 150, hit);
      }
      s.blasts.push({ x: s.x, y: s.y, r: 0, t: 0, kind: 'chain', pts, delay: 0, dmg: 0, done: true });
      s.cd.chain = (1.7 - lv * 0.16) * haste(s);
      ev.push({ t: 'fire', w: id });
    } else if (id === 'comet') {
      for (let j = 0; j < Math.ceil(lv / 1.5); j++) {
        const f = s.foes[Math.floor(s.rng() * s.foes.length)];
        const x = f && Math.abs(f.x - s.x) < 200 && Math.abs(f.y - s.y) < 300 ? f.x : s.x + (s.rng() - 0.5) * 300;
        const y = f && Math.abs(f.x - s.x) < 200 && Math.abs(f.y - s.y) < 300 ? f.y : s.y + (s.rng() - 0.5) * 400;
        s.blasts.push({ x, y, r: 38 + lv * 4, t: 0, kind: 'comet', delay: 0.45 + j * 0.12, dmg: 26 + lv * 10, done: false });
      }
      s.cd.comet = (2.6 - lv * 0.25) * haste(s);
      ev.push({ t: 'fire', w: id });
    }
  }
  // Orbiting blades hit continuously.
  const ol = w.orbit;
  if (ol) {
    s.orbitA += dt * (2.6 + ol * 0.2);
    const n = orbitBlades(ol);
    const R = orbitRadius(ol);
    for (let i = 0; i < n; i++) {
      const a = s.orbitA + (i / n) * Math.PI * 2;
      const bx = s.x + Math.cos(a) * R;
      const by = s.y + Math.sin(a) * R;
      for (const f of near(bx, by, 10)) {
        if (f.orbitCd > 0) continue;
        f.orbitCd = 0.45;
        hurtFoe(s, f, 7 + ol * 3, ev, (f.x - s.x) * 0.8, (f.y - s.y) * 0.8);
      }
    }
  }
  // Area blasts.
  for (const b of s.blasts) {
    b.t += dt;
    if (b.done || b.t < b.delay) continue;
    b.done = true;
    for (const f of near(b.x, b.y, b.r)) {
      const d = Math.hypot(f.x - b.x, f.y - b.y) || 1;
      hurtFoe(s, f, b.dmg, ev, ((f.x - b.x) / d) * 160, ((f.y - b.y) / d) * 160);
    }
  }
  s.blasts = s.blasts.filter((b) => b.t < b.delay + 0.45);
}

function foesMove(s: SwarmState, dt: number, ev: Ev[]): void {
  const dmgScale = DIFF[s.diff].dmg * (1 + s.t / 1200);
  const buf: Foe[] = [];
  for (const f of s.foes) {
    const d = FOE[f.kind];
    f.flash = Math.max(0, f.flash - dt);
    f.orbitCd = Math.max(0, f.orbitCd - dt);
    const dx = s.x - f.x;
    const dy = s.y - f.y;
    const dist = Math.hypot(dx, dy) || 1;
    let sp = d.speed * (f.kind === 'wisp' ? 1 + 0.3 * Math.sin(s.t * 4 + f.id) : 1);
    let ux = dx / dist;
    let uy = dy / dist;
    if (f.kind === 'spitter') {
      if (dist < 150) sp = -sp * 0.6;
      f.shoot -= dt;
      if (f.shoot <= 0 && dist < 320) {
        f.shoot = 2.6;
        s.spits.push({ x: f.x, y: f.y, vx: ux * 120, vy: uy * 120, life: 4, dmg: Math.round(d.dmg * dmgScale) });
      }
    }
    if (f.boss) {
      f.shoot -= dt;
      if (f.shoot <= 0) {
        f.shoot = 4.5;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          spawn(s, 'mite', f.x + Math.cos(a) * 50, f.y + Math.sin(a) * 50);
        }
      }
    }
    // Separation from neighbours keeps the swarm from collapsing into one blob.
    buf.length = 0;
    for (const o of near(f.x, f.y, d.r, buf)) {
      if (o === f) continue;
      const ox = f.x - o.x;
      const oy = f.y - o.y;
      const od = Math.hypot(ox, oy) || 0.01;
      const push = (d.r + FOE[o.kind].r - od) / (d.r + FOE[o.kind].r);
      if (push > 0 && !f.boss) {
        ux += (ox / od) * push * 1.5;
        uy += (oy / od) * push * 1.5;
      }
    }
    f.x += (ux * sp + f.vx) * dt;
    f.y += (uy * sp + f.vy) * dt;
    f.vx *= 1 - Math.min(1, dt * 8);
    f.vy *= 1 - Math.min(1, dt * 8);
    // Contact.
    if (dist < d.r + 10 && s.hurt <= 0) {
      const dmg = Math.max(1, Math.round(d.dmg * dmgScale) - armor(s));
      damage(s, dmg, ev);
      if (!f.boss) {
        f.vx -= ux * 220;
        f.vy -= uy * 220;
      }
    }
  }
}

function damage(s: SwarmState, dmg: number, ev: Ev[]): void {
  if (s.phase !== 'play') return;
  s.hp -= dmg;
  s.hurt = 0.45;
  ev.push({ t: 'hurt', dmg });
  if (s.hp <= 0) {
    s.hp = 0;
    s.phase = 'dead';
    ev.push({ t: 'dead' });
  }
}

function projectiles(s: SwarmState, dt: number, ev: Ev[]): void {
  const buf: Foe[] = [];
  for (const b of s.shots) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    buf.length = 0;
    for (const f of near(b.x, b.y, 4, buf)) {
      if (b.life <= 0 || b.hits.includes(f.id) || f.hp <= 0) continue;
      b.hits.push(f.id);
      hurtFoe(s, f, b.dmg, ev, b.vx * 0.15, b.vy * 0.15);
      if (b.pierce-- <= 0) b.life = 0;
    }
  }
  s.shots = s.shots.filter((b) => b.life > 0);
  for (const p of s.spits) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 < 14 * 14 && s.hurt <= 0) {
      p.life = 0;
      damage(s, Math.max(1, p.dmg - armor(s)), ev);
    }
  }
  s.spits = s.spits.filter((p) => p.life > 0);
}

function pickups(s: SwarmState, dt: number, ev: Ev[]): void {
  const R = reach(s);
  const keep: Gem[] = [];
  for (const g of s.gems) {
    const dx = s.x - g.x;
    const dy = s.y - g.y;
    const d = Math.hypot(dx, dy);
    if (d < R) g.pull = true;
    if (g.pull) {
      const v = Math.max(260, 600 - d) * dt;
      g.x += (dx / (d || 1)) * Math.min(v, d);
      g.y += (dy / (d || 1)) * Math.min(v, d);
    }
    if (d < 12) {
      ev.push({ t: 'gem', kind: g.kind });
      if (g.kind === 'heart') s.hp = Math.min(s.maxHp, s.hp + 30);
      else if (g.kind === 'magnet') for (const o of s.gems) o.pull = true;
      else gainXp(s, g.xp, ev);
      continue;
    }
    keep.push(g);
  }
  s.gems = keep;
}

export function gainXp(s: SwarmState, xp: number, ev: Ev[]): void {
  s.xp += xp;
  while (s.xp >= xpNeed(s.level)) {
    s.xp -= xpNeed(s.level);
    s.level++;
    s.pendingLevels++;
    ev.push({ t: 'level' });
  }
  if (s.pendingLevels > 0 && !s.offer) offer(s);
}

/** Everything that can still be improved, three of them at random. */
export function offer(s: SwarmState): void {
  const pool: UpgradeId[] = [];
  for (const w of WEAPONS) if ((s.weapons[w] ?? 0) < MAX_LEVEL) pool.push(w);
  for (const p of PASSIVES) if ((s.passives[p] ?? 0) < MAX_LEVEL) pool.push(p);
  const pick: UpgradeId[] = [];
  // Favour weapons you already have, so builds deepen as well as widen.
  while (pick.length < 3 && pool.length) {
    const owned = pool.filter((u) => (s.weapons as Record<string, number>)[u] || (s.passives as Record<string, number>)[u]);
    const from = owned.length && s.rng() < 0.45 ? owned : pool;
    const u = from[Math.floor(s.rng() * from.length)]!;
    pick.push(u);
    pool.splice(pool.indexOf(u), 1);
  }
  if (!pick.length) pick.push('mend');
  s.offer = pick;
}

export const levelOf = (s: SwarmState, u: UpgradeId) =>
  u === 'mend' ? 0 : (WEAPONS as string[]).includes(u) ? (s.weapons[u as WeaponId] ?? 0) : (s.passives[u as PassiveId] ?? 0);

export function choose(s: SwarmState, i: number): UpgradeId | null {
  const u = s.offer?.[i];
  if (!u) return null;
  if (u === 'mend') s.hp = s.maxHp;
  else if ((WEAPONS as string[]).includes(u)) s.weapons[u as WeaponId] = (s.weapons[u as WeaponId] ?? 0) + 1;
  else {
    const p = u as PassiveId;
    s.passives[p] = (s.passives[p] ?? 0) + 1;
    if (p === 'vigor') {
      s.maxHp += 20;
      s.hp += 20;
    }
  }
  s.offer = null;
  s.pendingLevels--;
  if (s.pendingLevels > 0) offer(s);
  return u;
}
