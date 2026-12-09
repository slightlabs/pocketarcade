/**
 * Deepdelve: a turn-based dungeon crawl, fifteen floors deep. Pure rules, no DOM.
 * Every action (move, attack, wait, drink) is one turn; then every awake enemy acts.
 */

export const MW = 34;
export const MH = 34;
export const FLOORS = 15;
export const BOSS_FLOORS = [5, 10, 15];

export type Hero = 'warrior' | 'rogue' | 'seer';
export const HEROES: Hero[] = ['warrior', 'rogue', 'seer'];

export type Foe = 'rat' | 'bat' | 'slime' | 'skeleton' | 'spider' | 'orc' | 'wraith' | 'golem' | 'lich' | 'wyrm';
export type Relic = 'ember' | 'iron' | 'heart' | 'fang' | 'thorns' | 'lantern' | 'coin' | 'frost' | 'echo' | 'tonic';
export const RELICS: Relic[] = ['ember', 'iron', 'heart', 'fang', 'thorns', 'lantern', 'coin', 'frost', 'echo', 'tonic'];

/** hp, attack, defence, xp, first floor, traits. */
export const FOES: Record<Foe, { hp: number; atk: number; def: number; xp: number; from: number; fast?: boolean; slow?: boolean; erratic?: boolean; boss?: boolean }> = {
  rat: { hp: 4, atk: 2, def: 0, xp: 2, from: 1 },
  bat: { hp: 3, atk: 2, def: 0, xp: 2, from: 1, erratic: true },
  slime: { hp: 9, atk: 3, def: 0, xp: 4, from: 2, slow: true },
  skeleton: { hp: 11, atk: 4, def: 1, xp: 6, from: 3 },
  spider: { hp: 8, atk: 4, def: 0, xp: 6, from: 6, fast: true },
  orc: { hp: 20, atk: 6, def: 2, xp: 10, from: 7 },
  wraith: { hp: 16, atk: 7, def: 1, xp: 14, from: 11, fast: true },
  golem: { hp: 60, atk: 7, def: 2, xp: 40, from: 99, boss: true, slow: true },
  lich: { hp: 85, atk: 10, def: 3, xp: 70, from: 99, boss: true },
  wyrm: { hp: 140, atk: 13, def: 4, xp: 120, from: 99, boss: true },
};

export interface Mob {
  id: number;
  kind: Foe;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  awake: boolean;
  frozen: number;
  /** Turn parity for slow foes. */
  tick: number;
}

export type ItemKind = 'potion' | 'gold' | 'chest';
export interface Item {
  kind: ItemKind;
  x: number;
  y: number;
  value: number;
}

export interface Player {
  hero: Hero;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  level: number;
  xp: number;
  potions: number;
  gold: number;
  relics: Relic[];
}

export interface DelveState {
  floor: number;
  /** 0 wall, 1 floor, 2 stairs (locked while a boss lives). */
  map: number[];
  seen: number[];
  vis: number[];
  p: Player;
  mobs: Mob[];
  items: Item[];
  nextId: number;
  turns: number;
  kills: number;
  /** Three relics offered by an open chest, or null. */
  offer: Relic[] | null;
  phase: 'play' | 'won' | 'dead';
  /** Last thing that happened, for the message line (key + args). */
  log: [string, ...(string | number)[]][];
  seed: number;
}

export type Ev =
  | { t: 'hit'; x: number; y: number; dmg: number; crit?: boolean; foe: boolean }
  | { t: 'kill'; x: number; y: number; kind: Foe }
  | { t: 'hurt'; dmg: number }
  | { t: 'pick'; kind: ItemKind; value: number; x: number; y: number }
  | { t: 'level' }
  | { t: 'descend' }
  | { t: 'bump' }
  | { t: 'drink' }
  | { t: 'relic'; relic: Relic }
  | { t: 'won' }
  | { t: 'dead' };

// ---------- randomness that survives a save ----------

/** mulberry32 step on the stored seed, so a saved run continues identically. */
export function rand(s: DelveState): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (s: DelveState, lo: number, hi: number) => lo + Math.floor(rand(s) * (hi - lo + 1));

export const idx = (x: number, y: number) => y * MW + x;
export const tile = (s: DelveState, x: number, y: number) => (x < 0 || y < 0 || x >= MW || y >= MH ? 0 : s.map[idx(x, y)]!);
const open = (s: DelveState, x: number, y: number) => tile(s, x, y) > 0;
export const mobAt = (s: DelveState, x: number, y: number) => s.mobs.find((m) => m.x === x && m.y === y);

// ---------- stats ----------

export const has = (s: DelveState, r: Relic) => s.p.relics.filter((x) => x === r).length;
export const light = (s: DelveState) => (s.p.hero === 'seer' ? 7 : 5) + 2 * has(s, 'lantern');
export const attack = (s: DelveState) => s.p.atk + 2 * has(s, 'ember');
export const defence = (s: DelveState) => s.p.def + has(s, 'iron');
export const xpNeed = (level: number) => 8 + level * 7;
export const potionHeal = (s: DelveState) => Math.round(s.p.maxHp * (s.p.hero === 'seer' ? 0.5 : 0.4) * (1 + 0.5 * has(s, 'tonic')));
export const score = (s: DelveState) => s.p.gold + s.kills * 5 + (s.floor - 1) * 100 + (s.phase === 'won' ? 1000 : 0);

// ---------- generation ----------

export function createDelve(hero: Hero, seed: number): DelveState {
  const base = { warrior: [32, 5, 1, 1], rogue: [24, 5, 0, 1], seer: [24, 4, 0, 3] }[hero];
  const s: DelveState = {
    floor: 1,
    map: [],
    seen: [],
    vis: [],
    p: { hero, x: 0, y: 0, hp: base[0]!, maxHp: base[0]!, atk: base[1]!, def: base[2]!, level: 1, xp: 0, potions: base[3]!, gold: 0, relics: [] },
    mobs: [],
    items: [],
    nextId: 1,
    turns: 0,
    kills: 0,
    offer: null,
    phase: 'play',
    log: [['enter', 1]],
    seed: seed >>> 0,
  };
  buildFloor(s);
  return s;
}

interface Room { x: number; y: number; w: number; h: number }
const centre = (r: Room) => [r.x + (r.w >> 1), r.y + (r.h >> 1)] as const;

export function buildFloor(s: DelveState): void {
  const map = new Array<number>(MW * MH).fill(0);
  const rooms: Room[] = [];
  for (let tries = 0; tries < 200 && rooms.length < 10; tries++) {
    const w = ri(s, 4, 8);
    const h = ri(s, 4, 7);
    const r = { x: ri(s, 1, MW - w - 2), y: ri(s, 1, MH - h - 2), w, h };
    if (rooms.some((o) => r.x <= o.x + o.w + 1 && o.x <= r.x + r.w + 1 && r.y <= o.y + o.h + 1 && o.y <= r.y + r.h + 1)) continue;
    rooms.push(r);
  }
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) map[idx(x, y)] = 1;
  // Sort rooms into a chain by nearest neighbour so corridors stay short, then link them.
  const chain = [rooms.shift()!];
  while (rooms.length) {
    const [lx, ly] = centre(chain[chain.length - 1]!);
    let best = 0;
    rooms.forEach((r, i) => {
      const [x, y] = centre(r);
      const [bx, by] = centre(rooms[best]!);
      if (Math.abs(x - lx) + Math.abs(y - ly) < Math.abs(bx - lx) + Math.abs(by - ly)) best = i;
    });
    chain.push(rooms.splice(best, 1)[0]!);
  }
  const dig = (a: Room, b: Room) => {
    let [x, y] = centre(a);
    const [tx, ty] = centre(b);
    const hFirst = rand(s) < 0.5;
    const stepX = () => { while (x !== tx) { x += Math.sign(tx - x); map[idx(x, y)] = 1; } };
    const stepY = () => { while (y !== ty) { y += Math.sign(ty - y); map[idx(x, y)] = 1; } };
    if (hFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
  };
  for (let i = 1; i < chain.length; i++) dig(chain[i - 1]!, chain[i]!);
  // A couple of loops so the dungeon isn't a single line.
  if (chain.length > 4) { dig(chain[0]!, chain[2]!); dig(chain[1]!, chain[chain.length - 1]!); }

  s.map = map;
  s.seen = new Array<number>(MW * MH).fill(0);
  s.vis = new Array<number>(MW * MH).fill(0);
  s.mobs = [];
  s.items = [];
  const first = chain[0]!;
  const last = chain[chain.length - 1]!;
  [s.p.x, s.p.y] = centre(first);
  const [sx, sy] = centre(last);
  map[idx(sx, sy)] = 2;

  const free = (r: Room): [number, number] | null => {
    for (let k = 0; k < 20; k++) {
      const x = ri(s, r.x, r.x + r.w - 1);
      const y = ri(s, r.y, r.y + r.h - 1);
      if (map[idx(x, y)] === 1 && !mobAt(s, x, y) && !s.items.some((i) => i.x === x && i.y === y) && (x !== s.p.x || y !== s.p.y)) return [x, y];
    }
    return null;
  };
  const f = s.floor;
  const pool = (Object.keys(FOES) as Foe[]).filter((k) => FOES[k].from <= f && FOES[k].from > f - 8);
  const count = 4 + Math.floor(f * 0.9);
  const others = chain.slice(1);
  for (let n = 0; n < count; n++) {
    const at = free(others[n % others.length]!);
    if (at) spawn(s, pool[Math.floor(rand(s) * pool.length)]!, at[0], at[1]);
  }
  const boss = BOSS_FLOORS.indexOf(f);
  if (boss >= 0) {
    const at = free(last);
    if (at) spawn(s, (['golem', 'lich', 'wyrm'] as Foe[])[boss]!, at[0], at[1]);
  }
  const put = (kind: ItemKind, value: number) => {
    const at = free(chain[ri(s, 1, chain.length - 1)]!);
    if (at) s.items.push({ kind, x: at[0], y: at[1], value });
  };
  for (let n = ri(s, 3, 5); n > 0; n--) put('gold', ri(s, 4, 9) + f * 3);
  for (let n = ri(s, 1, 2); n > 0; n--) put('potion', 1);
  put('chest', 0);
  if (f % 3 === 0) put('chest', 0);
  see(s);
}

function spawn(s: DelveState, kind: Foe, x: number, y: number): Mob {
  const d = FOES[kind];
  const scale = d.boss ? 1 : 1 + (s.floor - d.from) * 0.12;
  const m: Mob = {
    id: s.nextId++,
    kind,
    x,
    y,
    hp: Math.round(d.hp * scale),
    maxHp: Math.round(d.hp * scale),
    atk: Math.round(d.atk + (d.boss ? 0 : (s.floor - d.from) * 0.4)),
    def: d.def,
    awake: false,
    frozen: 0,
    tick: 0,
  };
  s.mobs.push(m);
  return m;
}

// ---------- sight ----------

/** Ray-cast field of view within the light radius; marks tiles seen. */
export function see(s: DelveState): void {
  s.vis.fill(0);
  const R = light(s);
  const { x: px, y: py } = s.p;
  s.vis[idx(px, py)] = 1;
  for (let a = 0; a < 360; a += 2) {
    const dx = Math.cos((a * Math.PI) / 180);
    const dy = Math.sin((a * Math.PI) / 180);
    let x = px + 0.5;
    let y = py + 0.5;
    for (let d = 0; d < R; d += 0.5) {
      x += dx * 0.5;
      y += dy * 0.5;
      const tx = Math.floor(x);
      const ty = Math.floor(y);
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) break;
      s.vis[idx(tx, ty)] = 1;
      s.seen[idx(tx, ty)] = 1;
      if (!s.map[idx(tx, ty)]) break;
    }
  }
}
export const visible = (s: DelveState, x: number, y: number) => x >= 0 && y >= 0 && x < MW && y < MH && s.vis[idx(x, y)] === 1;

// ---------- turns ----------

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
export type Act = keyof typeof DIRS | 'wait' | 'drink';

const roll = (s: DelveState, atk: number, def: number) => Math.max(1, atk - def + ri(s, -1, 1));

function strike(s: DelveState, m: Mob, ev: Ev[]): void {
  let dmg = roll(s, attack(s), m.def);
  const crit = s.p.hero === 'rogue' && rand(s) < 0.25;
  if (crit) dmg *= 2;
  m.hp -= dmg;
  m.awake = true;
  ev.push({ t: 'hit', x: m.x, y: m.y, dmg, crit, foe: true });
  if (has(s, 'frost') && rand(s) < 0.25 * has(s, 'frost')) m.frozen = 2;
  if (m.hp <= 0) kill(s, m, ev);
}

function kill(s: DelveState, m: Mob, ev: Ev[]): void {
  s.mobs = s.mobs.filter((o) => o !== m);
  s.kills++;
  ev.push({ t: 'kill', x: m.x, y: m.y, kind: m.kind });
  s.log.push(['slain', m.kind]);
  const fang = has(s, 'fang');
  if (fang) s.p.hp = Math.min(s.p.maxHp, s.p.hp + 2 * fang);
  s.p.xp += FOES[m.kind].xp;
  while (s.p.xp >= xpNeed(s.p.level)) {
    s.p.xp -= xpNeed(s.p.level);
    s.p.level++;
    s.p.maxHp += 5;
    s.p.atk += 1;
    if (s.p.level % 3 === 0) s.p.def += 1;
    s.p.hp = Math.min(s.p.maxHp, s.p.hp + Math.round(s.p.maxHp * 0.3));
    ev.push({ t: 'level' });
    s.log.push(['level', s.p.level]);
  }
  if (FOES[m.kind].boss) {
    if (s.floor === FLOORS) {
      s.phase = 'won';
      ev.push({ t: 'won' });
    } else {
      s.items.push({ kind: 'chest', x: m.x, y: m.y, value: 0 });
      s.log.push(['bossDown']);
    }
  }
}

export const bossAlive = (s: DelveState) => s.mobs.some((m) => FOES[m.kind].boss);

/** The player takes one action; returns what happened, for sound and effects. */
export function act(s: DelveState, a: Act): Ev[] {
  const ev: Ev[] = [];
  if (s.phase !== 'play' || s.offer) return ev;
  if (a === 'drink') {
    if (s.p.potions <= 0 || s.p.hp >= s.p.maxHp) return ev;
    s.p.potions--;
    s.p.hp = Math.min(s.p.maxHp, s.p.hp + potionHeal(s));
    ev.push({ t: 'drink' });
  } else if (a !== 'wait') {
    const [dx, dy] = DIRS[a];
    const nx = s.p.x + dx;
    const ny = s.p.y + dy;
    const m = mobAt(s, nx, ny);
    if (m) {
      strike(s, m, ev);
      if (m.hp > 0 && has(s, 'echo') && rand(s) < 0.2 * has(s, 'echo')) strike(s, m, ev);
    } else if (!open(s, nx, ny)) {
      ev.push({ t: 'bump' });
      return ev;
    } else {
      s.p.x = nx;
      s.p.y = ny;
      pickUp(s, ev);
      if (tile(s, nx, ny) === 2) {
        if (bossAlive(s)) s.log.push(['sealed']);
        else {
          s.floor++;
          s.log.push(['enter', s.floor]);
          buildFloor(s);
          ev.push({ t: 'descend' });
          s.turns++;
          return ev;
        }
      }
    }
  }
  s.turns++;
  see(s);
  if (s.phase === 'play' && !s.offer) foesAct(s, ev);
  see(s);
  if (s.log.length > 6) s.log.splice(0, s.log.length - 6);
  return ev;
}

function pickUp(s: DelveState, ev: Ev[]): void {
  const i = s.items.findIndex((it) => it.x === s.p.x && it.y === s.p.y);
  if (i < 0) return;
  const it = s.items[i]!;
  s.items.splice(i, 1);
  if (it.kind === 'gold') {
    const v = Math.round(it.value * (1 + 0.5 * has(s, 'coin')) * (s.p.hero === 'rogue' ? 1.5 : 1));
    s.p.gold += v;
    ev.push({ t: 'pick', kind: 'gold', value: v, x: it.x, y: it.y });
  } else if (it.kind === 'potion') {
    s.p.potions++;
    ev.push({ t: 'pick', kind: 'potion', value: 1, x: it.x, y: it.y });
  } else {
    const pool = RELICS.slice();
    const offer: Relic[] = [];
    while (offer.length < 3) offer.push(pool.splice(Math.floor(rand(s) * pool.length), 1)[0]!);
    s.offer = offer;
    ev.push({ t: 'pick', kind: 'chest', value: 0, x: it.x, y: it.y });
  }
}

/** Take one of the chest's three relics (0–2). */
export function choose(s: DelveState, i: number): Ev[] {
  const r = s.offer?.[i];
  if (!r) return [];
  s.offer = null;
  s.p.relics.push(r);
  if (r === 'heart') {
    s.p.maxHp += 8;
    s.p.hp += 8;
  }
  s.log.push(['relic', r]);
  see(s);
  return [{ t: 'relic', relic: r }];
}

function foesAct(s: DelveState, ev: Ev[]): void {
  const { p } = s;
  for (const m of s.mobs.slice()) {
    if (s.phase !== 'play') return;
    const d = FOES[m.kind];
    const dist = Math.abs(m.x - p.x) + Math.abs(m.y - p.y);
    if (!m.awake && (visible(s, m.x, m.y) && dist <= 6)) m.awake = true;
    if (!m.awake) continue;
    if (m.frozen > 0) {
      m.frozen--;
      continue;
    }
    m.tick++;
    if (d.slow && m.tick % 2 === 0) continue;
    for (let k = d.fast ? 2 : 1; k > 0 && m.hp > 0; k--) foeStep(s, m, ev);
  }
}

function foeStep(s: DelveState, m: Mob, ev: Ev[]): void {
  const { p } = s;
  const dx = p.x - m.x;
  const dy = p.y - m.y;
  if (Math.abs(dx) + Math.abs(dy) === 1) {
    const dmg = roll(s, m.atk, defence(s));
    p.hp -= dmg;
    ev.push({ t: 'hurt', dmg });
    const th = has(s, 'thorns');
    if (th) {
      m.hp -= 2 * th;
      ev.push({ t: 'hit', x: m.x, y: m.y, dmg: 2 * th, foe: true });
      if (m.hp <= 0) kill(s, m, ev);
    }
    if (p.hp <= 0) {
      p.hp = 0;
      s.phase = 'dead';
      s.log.push(['died', m.kind]);
      ev.push({ t: 'dead' });
    }
    return;
  }
  const opts: [number, number][] = [];
  if (FOES[m.kind].erratic && rand(s) < 0.5) {
    opts.push(...([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).sort(() => rand(s) - 0.5));
  } else {
    const sx = Math.sign(dx);
    const sy = Math.sign(dy);
    if (Math.abs(dx) >= Math.abs(dy)) opts.push([sx, 0], [0, sy || 1], [0, -(sy || 1)]);
    else opts.push([0, sy], [sx || 1, 0], [-(sx || 1), 0]);
  }
  for (const [ox, oy] of opts) {
    const nx = m.x + ox;
    const ny = m.y + oy;
    if ((ox || oy) && open(s, nx, ny) && !mobAt(s, nx, ny) && (nx !== p.x || ny !== p.y)) {
      m.x = nx;
      m.y = ny;
      return;
    }
  }
}
