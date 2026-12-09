/**
 * Aether Wing: a vertical shooter over five stages, each ending in a boss. Pure rules.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const H = 640;
export const STAGES = 5;
export const STAGE_TIME = 110;
export const HITBOX = 3.5;

export type FoeKind = 'dart' | 'weaver' | 'turret' | 'bomber' | 'swarm' | 'boss';
export interface Foe { k: FoeKind; x: number; y: number; vx: number; vy: number; hp: number; max: number; t: number; fire: number; a: number; r: number; flash: number }
export interface Bullet { x: number; y: number; vx: number; vy: number; r: number }
export interface Shot { x: number; y: number; vx: number; vy: number; dmg: number }
export interface Item { x: number; y: number; vy: number; k: 'p' | 'b' | 'm' }
export type Perk = 'wing' | 'bomb' | 'shield' | 'magnet' | 'power' | 'life';
export interface Run {
  diff: Difficulty;
  stage: number;
  t: number;
  x: number;
  y: number;
  lives: number;
  bombs: number;
  maxBombs: number;
  power: number;
  wing: number;
  shield: boolean;
  hasShield: boolean;
  magnet: boolean;
  inv: number;
  cool: number;
  foes: Foe[];
  bullets: Bullet[];
  shots: Shot[];
  items: Item[];
  score: number;
  chain: number;
  next: number;
  spawn: number;
  boss: boolean;
  phase: 'play' | 'clear' | 'pick' | 'over' | 'won';
  clearT: number;
  picks: Perk[];
  seed: number;
  extra: number;
  kills: number;
}

export type Ev = { t: 'boom' | 'hit' | 'die' | 'item' | 'bomb' | 'boss' | 'clear' | 'shield' | 'extra' | 'bigboom'; x: number; y: number; k?: string };

export const rand = (r: { seed: number }) => {
  r.seed = (r.seed + 0x6d2b79f5) | 0;
  let t = r.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const DIFF: Record<Difficulty, { bul: number; rate: number; hp: number; lives: number }> = {
  easy: { bul: 0.75, rate: 0.7, hp: 0.8, lives: 4 },
  normal: { bul: 1, rate: 1, hp: 1, lives: 3 },
  hard: { bul: 1.2, rate: 1.4, hp: 1.15, lives: 3 },
};

const HP: Record<FoeKind, number> = { dart: 3, weaver: 5, turret: 20, bomber: 48, swarm: 2, boss: 700 };
const VALUE: Record<FoeKind, number> = { dart: 100, weaver: 150, turret: 500, bomber: 1500, swarm: 80, boss: 20000 };
const RAD: Record<FoeKind, number> = { dart: 12, weaver: 13, turret: 18, bomber: 28, swarm: 9, boss: 46 };

export function createRun(seed: number, diff: Difficulty): Run {
  return {
    diff,
    stage: 0,
    t: 0,
    x: W / 2,
    y: H - 110,
    lives: DIFF[diff].lives,
    bombs: 2,
    maxBombs: 2,
    power: 1,
    wing: 0,
    shield: false,
    hasShield: false,
    magnet: false,
    inv: 2,
    cool: 0,
    foes: [],
    bullets: [],
    shots: [],
    items: [],
    score: 0,
    chain: 0,
    next: 1.5,
    spawn: 0,
    boss: false,
    phase: 'play',
    clearT: 0,
    picks: [],
    seed,
    extra: 60000,
    kills: 0,
  };
}

const scale = (r: Run) => 1 + r.stage * 0.28;
const foe = (r: Run, k: FoeKind, x: number, y: number, vx: number, vy: number): Foe => {
  const hp = Math.round(HP[k] * DIFF[r.diff].hp * (k === 'boss' ? 1 + r.stage * 0.4 : scale(r)));
  return { k, x, y, vx, vy, hp, max: hp, t: 0, fire: 0.6 + rand(r) * 1.2, a: 0, r: RAD[k], flash: 0 };
};

/** Spawn the next wave; waves get denser and tougher each stage. */
function wave(r: Run) {
  const s = r.stage;
  const roll = rand(r);
  const side = rand(r) < 0.5 ? -1 : 1;
  const opts: FoeKind[] = ['dart', 'swarm', 'weaver'];
  if (s >= 0 && r.t > 20) opts.push('turret');
  if (s >= 1 || r.t > 60) opts.push('bomber');
  const k = opts[Math.floor(roll * opts.length)]!;
  if (k === 'dart') {
    const n = 3 + Math.min(4, s);
    const x0 = 50 + rand(r) * (W - 100);
    for (let i = 0; i < n; i++) r.foes.push({ ...foe(r, 'dart', x0 + (i - n / 2) * 26, -20 - i * 34, 0, 190), fire: 1 + i * 0.2 });
  } else if (k === 'swarm') {
    for (let i = 0; i < 6 + s; i++) r.foes.push({ ...foe(r, 'swarm', side < 0 ? -20 : W + 20, 60 + (i % 3) * 22, -side * (150 + i * 6), 40 + i * 6), a: side });
  } else if (k === 'weaver') {
    for (let i = 0; i < 4; i++) r.foes.push({ ...foe(r, 'weaver', W / 2 + side * 80, -30 - i * 50, 0, 110), a: i * 0.9 });
  } else if (k === 'turret') {
    const n = s >= 2 ? 2 : 1;
    for (let i = 0; i < n; i++) r.foes.push(foe(r, 'turret', n === 1 ? 60 + rand(r) * (W - 120) : W / 2 + (i ? 90 : -90), -30, 0, 90));
  } else r.foes.push(foe(r, 'bomber', 70 + rand(r) * (W - 140), -40, 0, 45));
  r.next = Math.max(1.3, 3.4 - s * 0.35 - r.t * 0.006) * (0.8 + rand(r) * 0.4);
}

const aimAt = (r: Run, f: Foe, sp: number, spread = 0, n = 1, rad = 4.5) => {
  const a = Math.atan2(r.y - f.y, r.x - f.x);
  const v = sp * DIFF[r.diff].bul;
  for (let i = 0; i < n; i++) {
    const aa = a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
    r.bullets.push({ x: f.x, y: f.y, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, r: rad });
  }
};
const ring = (r: Run, f: Foe, n: number, sp: number, off = 0, rad = 4.5) => {
  const v = sp * DIFF[r.diff].bul;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    r.bullets.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rad });
  }
};

function think(r: Run, f: Foe, dt: number) {
  f.t += dt;
  f.flash = Math.max(0, f.flash - dt);
  const rate = DIFF[r.diff].rate * (1 + r.stage * 0.12);
  if (f.k === 'weaver') f.vx = Math.cos(f.t * 2.2 + f.a) * 130;
  if (f.k === 'swarm') f.vy += 60 * dt;
  if (f.k === 'turret' || f.k === 'bomber') {
    const stop = f.k === 'turret' ? 140 : 110;
    if (f.y > stop && f.t < (f.k === 'turret' ? 7 : 12)) f.vy = Math.max(0, f.vy - 200 * dt);
    else if (f.t >= (f.k === 'turret' ? 7 : 12)) f.vy = Math.min(120, f.vy + 60 * dt);
    if (f.k === 'bomber') f.vx = Math.sin(f.t * 0.7) * 30;
  }
  if (f.k === 'boss') {
    // Swing into place, then side to side.
    if (f.y < 130) f.vy = 60;
    else {
      f.vy = 0;
      f.vx = Math.sin(f.t * 0.6) * 70;
    }
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y < 10 && f.k !== 'boss') return;
  f.fire -= dt * rate;
  if (f.fire > 0 || r.y - f.y < 60) return;
  if (f.k === 'dart') {
    if (r.stage >= 1) aimAt(r, f, 170);
    f.fire = 99;
  } else if (f.k === 'weaver') {
    aimAt(r, f, 180);
    f.fire = 1.8;
  } else if (f.k === 'swarm') {
    if (r.stage >= 2 && rand(r) < 0.3) aimAt(r, f, 160);
    f.fire = 99;
  } else if (f.k === 'turret') {
    aimAt(r, f, 190, 0.5, 3 + Math.min(2, Math.floor(r.stage / 2)));
    f.fire = 1.3;
  } else if (f.k === 'bomber') {
    ring(r, f, 10 + r.stage * 2, 130, f.t, 5.5);
    f.fire = 2.2;
  } else if (f.k === 'boss') {
    const rage = f.hp < f.max * 0.5;
    const pat = Math.floor(f.t / 6) % 3;
    if (pat === 0) {
      f.a += 0.35;
      ring(r, f, 3 + (rage ? 2 : 0), 150, f.a, 5);
      f.fire = rage ? 0.1 : 0.14;
    } else if (pat === 1) {
      aimAt(r, f, 230, 0.9, 5 + (rage ? 2 : 0) + Math.min(2, r.stage), 4.5);
      f.fire = rage ? 0.55 : 0.75;
    } else {
      ring(r, f, 14 + r.stage * 2 + (rage ? 6 : 0), 120, f.t * 0.7, 6);
      f.fire = rage ? 0.7 : 0.95;
    }
  }
}

const drop = (r: Run, f: Foe) => {
  if (f.k === 'boss') {
    for (let i = 0; i < 12; i++) r.items.push({ x: f.x + (rand(r) - 0.5) * 120, y: f.y + (rand(r) - 0.5) * 60, vy: -80, k: 'm' });
    return;
  }
  if (f.k === 'bomber' || (f.k === 'turret' && rand(r) < 0.5)) r.items.push({ x: f.x, y: f.y, vy: -60, k: rand(r) < 0.18 ? 'b' : 'p' });
  else if (rand(r) < 0.35) r.items.push({ x: f.x, y: f.y, vy: -40, k: 'm' });
};

const gain = (r: Run, n: number, ev: Ev[]) => {
  r.score += n;
  if (r.score >= r.extra) {
    r.extra += 100000;
    r.lives++;
    ev.push({ t: 'extra', x: r.x, y: r.y });
  }
};

export function bomb(r: Run): Ev[] {
  const ev: Ev[] = [];
  if (r.bombs <= 0 || r.phase !== 'play') return ev;
  r.bombs--;
  r.bullets = [];
  r.inv = Math.max(r.inv, 1.5);
  ev.push({ t: 'bomb', x: r.x, y: r.y });
  for (const f of r.foes) {
    if (f.y < 0) continue;
    f.hp -= f.k === 'boss' ? 50 : 40;
    f.flash = 0.2;
  }
  return ev;
}

function hurt(r: Run, ev: Ev[]) {
  if (r.inv > 0) return;
  if (r.shield) {
    r.shield = false;
    r.inv = 1.5;
    r.bullets = r.bullets.filter((b) => Math.hypot(b.x - r.x, b.y - r.y) > 90);
    ev.push({ t: 'shield', x: r.x, y: r.y });
    return;
  }
  r.lives--;
  r.power = Math.max(1, r.power - 1);
  r.bombs = Math.max(r.bombs, r.maxBombs);
  r.inv = 2.5;
  r.chain = 0;
  r.bullets = [];
  ev.push({ t: 'die', x: r.x, y: r.y });
  if (r.lives < 0) {
    r.lives = 0;
    r.phase = 'over';
  }
}

function fire(r: Run) {
  const p = r.power;
  const sp = -720;
  const add = (dx: number, ang: number, dmg = 1) => r.shots.push({ x: r.x + dx, y: r.y - 14, vx: Math.sin(ang) * -sp, vy: Math.cos(ang) * sp, dmg });
  // Guns per power level: [x offset, angle, damage].
  const GUNS: [number, number, number][][] = [
    [[0, 0, 1.4]],
    [[-6, 0, 1.2], [6, 0, 1.2]],
    [[-6, 0, 1], [6, 0, 1], [0, 0.12, 1]],
    [[-6, 0, 1], [6, 0, 1], [-8, -0.14, 1], [8, 0.14, 1]],
    [[-6, 0, 1], [6, 0, 1], [0, 0, 1], [-8, -0.16, 1], [8, 0.16, 1]],
  ];
  for (const [dx, ang, dmg] of GUNS[p - 1]!) add(dx, ang, dmg);
  for (let i = 0; i < r.wing; i++) {
    const dx = (i ? 1 : -1) * 30;
    r.shots.push({ x: r.x + dx, y: r.y, vx: 0, vy: sp, dmg: 0.8 });
  }
  r.cool = 0.085;
}

/** Advance the run. `mx, my` is where the ship should move this frame. */
export function step(r: Run, dt: number, mx: number, my: number): Ev[] {
  const ev: Ev[] = [];
  if (r.phase === 'clear') {
    r.clearT += dt;
    r.bullets = [];
    r.items.forEach((it) => {
      it.x += (r.x - it.x) * Math.min(1, dt * 6);
      it.y += (r.y - it.y) * Math.min(1, dt * 6);
    });
    collect(r, ev);
    if (r.clearT > 2.5) {
      r.items = [];
      if (r.stage >= STAGES - 1) r.phase = 'won';
      else {
        r.phase = 'pick';
        r.picks = offer(r);
      }
    }
    return ev;
  }
  if (r.phase !== 'play') return ev;
  r.t += dt;
  r.inv = Math.max(0, r.inv - dt);
  r.x = Math.max(12, Math.min(W - 12, mx));
  r.y = Math.max(60, Math.min(H - 30, my));
  r.cool -= dt;
  if (r.cool <= 0) fire(r);
  // Waves, then the boss.
  if (r.t < STAGE_TIME) {
    r.next -= dt;
    if (r.next <= 0) wave(r);
  } else if (!r.boss && r.foes.every((f) => f.k === 'turret' || f.k === 'bomber' || f.y > H)) {
    r.boss = true;
    r.foes.push(foe(r, 'boss', W / 2, -60, 0, 60));
    ev.push({ t: 'boss', x: W / 2, y: 0 });
  }
  for (const f of r.foes) think(r, f, dt);
  for (const s of r.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  r.shots = r.shots.filter((s) => s.y > -20 && s.x > -20 && s.x < W + 20);
  for (const b of r.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  r.bullets = r.bullets.filter((b) => b.x > -20 && b.x < W + 20 && b.y > -30 && b.y < H + 20);
  // Shots hit foes.
  for (const s of r.shots) {
    for (const f of r.foes) {
      if (f.hp <= 0 || f.y < -10) continue;
      if (Math.abs(s.x - f.x) < f.r && Math.abs(s.y - f.y) < f.r) {
        f.hp -= s.dmg;
        f.flash = 0.06;
        s.y = -99;
        if (f.k === 'boss' || f.k === 'bomber') ev.push({ t: 'hit', x: s.x, y: s.y });
        break;
      }
    }
  }
  r.shots = r.shots.filter((s) => s.y > -50);
  for (const f of r.foes) {
    if (f.hp > 0) continue;
    gain(r, Math.round(VALUE[f.k] * (1 + r.stage * 0.25)), ev);
    r.kills++;
    drop(r, f);
    ev.push({ t: f.k === 'boss' || f.k === 'bomber' ? 'bigboom' : 'boom', x: f.x, y: f.y, k: f.k });
    if (f.k === 'boss') {
      r.phase = 'clear';
      r.clearT = 0;
      r.bullets = [];
      ev.push({ t: 'clear', x: f.x, y: f.y });
    }
  }
  r.foes = r.foes.filter((f) => f.hp > 0 && f.y < H + 60 && f.x > -80 && f.x < W + 80);
  // Hits on the player.
  for (const b of r.bullets) {
    if (Math.hypot(b.x - r.x, b.y - r.y) < b.r + HITBOX) {
      hurt(r, ev);
      break;
    }
  }
  for (const f of r.foes) if (f.k !== 'boss' && Math.hypot(f.x - r.x, f.y - r.y) < f.r * 0.7 + HITBOX) hurt(r, ev);
  // Items.
  for (const it of r.items) {
    it.vy = Math.min(140, it.vy + 160 * dt);
    const d = Math.hypot(r.x - it.x, r.y - it.y);
    if (r.magnet && d < 140) {
      it.x += ((r.x - it.x) / d) * 300 * dt;
      it.y += ((r.y - it.y) / d) * 300 * dt;
    } else it.y += it.vy * dt;
  }
  collect(r, ev);
  const lost = r.items.filter((it) => it.y > H + 10);
  if (lost.some((it) => it.k === 'm')) r.chain = 0;
  r.items = r.items.filter((it) => it.y <= H + 10);
  return ev;
}

function collect(r: Run, ev: Ev[]) {
  r.items = r.items.filter((it) => {
    if (Math.hypot(r.x - it.x, r.y - it.y) > 22) return true;
    if (it.k === 'p') {
      if (r.power < 5) r.power++;
      else gain(r, 2000, ev);
    } else if (it.k === 'b') r.bombs = Math.min(r.maxBombs + 1, r.bombs + 1);
    else {
      r.chain = Math.min(10, r.chain + 1);
      gain(r, 100 * r.chain, ev);
    }
    ev.push({ t: 'item', x: it.x, y: it.y, k: it.k });
    return false;
  });
}

export const medal = (r: Run) => 100 * Math.min(10, r.chain + 1);

function offer(r: Run): Perk[] {
  const all: Perk[] = [];
  if (r.wing < 2) all.push('wing');
  if (r.maxBombs < 5) all.push('bomb');
  if (!r.hasShield) all.push('shield');
  if (!r.magnet) all.push('magnet');
  if (r.power < 5) all.push('power');
  all.push('life');
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand(r) * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  return all.slice(0, 3);
}

/** Take a perk and start the next stage. */
export function pick(r: Run, p: Perk): boolean {
  if (r.phase !== 'pick' || !r.picks.includes(p)) return false;
  if (p === 'wing') r.wing++;
  else if (p === 'bomb') r.maxBombs++;
  else if (p === 'shield') r.hasShield = true;
  else if (p === 'magnet') r.magnet = true;
  else if (p === 'power') r.power = Math.min(5, r.power + 1);
  else r.lives++;
  nextStage(r);
  return true;
}

export function nextStage(r: Run) {
  r.stage++;
  r.t = 0;
  r.next = 2;
  r.boss = false;
  r.foes = [];
  r.bullets = [];
  r.shots = [];
  r.items = [];
  r.bombs = Math.max(r.bombs, r.maxBombs);
  r.shield = r.hasShield;
  r.inv = 2;
  r.phase = 'play';
  r.picks = [];
}
