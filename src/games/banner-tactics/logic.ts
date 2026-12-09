/**
 * Banner Tactics: a twelve-battle squad campaign on small grid maps. Pure rules,
 * no DOM; the whole campaign (including a battle in progress) is plain JSON.
 */
import type { Difficulty } from '../shared/difficulty';

export const COLS = 9;
export const ROWS = 12;
export const STAGES = 12;
export const BANNERS = 3;

export type Cls = 'knight' | 'archer' | 'mage' | 'cleric';
export type FoeKind = 'goblin' | 'wolf' | 'bowman' | 'orc' | 'shaman' | 'warlord' | 'wyrm';
export type Kind = Cls | FoeKind;
export const CLASSES: Cls[] = ['knight', 'archer', 'mage', 'cleric'];

interface KindDef { hp: number; atk: number; def: number; mov: number; rmin: number; rmax: number; heal?: boolean; aoe?: boolean; fly?: boolean }
export const KINDS: Record<Kind, KindDef> = {
  knight: { hp: 30, atk: 9, def: 4, mov: 3, rmin: 1, rmax: 1 },
  archer: { hp: 22, atk: 8, def: 1, mov: 3, rmin: 2, rmax: 3 },
  mage: { hp: 18, atk: 10, def: 0, mov: 2, rmin: 1, rmax: 2, aoe: true },
  cleric: { hp: 21, atk: 5, def: 2, mov: 3, rmin: 1, rmax: 1, heal: true },
  goblin: { hp: 14, atk: 7, def: 1, mov: 3, rmin: 1, rmax: 1 },
  wolf: { hp: 12, atk: 6, def: 0, mov: 5, rmin: 1, rmax: 1 },
  bowman: { hp: 14, atk: 7, def: 0, mov: 3, rmin: 2, rmax: 3 },
  orc: { hp: 26, atk: 10, def: 3, mov: 2, rmin: 1, rmax: 1 },
  shaman: { hp: 15, atk: 5, def: 0, mov: 2, rmin: 1, rmax: 2, heal: true },
  warlord: { hp: 64, atk: 13, def: 5, mov: 3, rmin: 1, rmax: 1 },
  wyrm: { hp: 120, atk: 15, def: 4, mov: 4, rmin: 1, rmax: 2, fly: true },
};
const GROWTH: Record<Cls, [number, number, number]> = { knight: [4, 1, 1], archer: [3, 2, 0], mage: [2, 2, 0], cleric: [3, 1, 1] };
export const NAMES = ['Aldric', 'Wren', 'Isolde', 'Tamsin', 'Corin', 'Maren', 'Bram', 'Elsie', 'Rowan', 'Petra', 'Hale', 'Oona'];

/** Terrain: grass, forest, hill, water, rock. */
export const GRASS = 0;
export const FOREST = 1;
export const HILL = 2;
export const WATER = 3;
export const ROCK = 4;
const COST = [1, 2, 2, 99, 99];
export const TERRAIN_DEF = [0, 2, 1, 0, 0];

export interface Unit {
  id: number;
  kind: Kind;
  side: 0 | 1;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  mov: number;
  lv: number;
  xp: number;
  moved: boolean;
  acted: boolean;
}

export interface Battle {
  map: number[];
  units: Unit[];
  turn: number;
  phase: 'player' | 'enemy' | 'won' | 'lost';
}

export type BoonKind = 'hp' | 'atk' | 'def' | 'mov' | 'xp' | 'recruit';
export interface Boon { kind: BoonKind; unit: number; cls?: Cls }

export interface Campaign {
  diff: Difficulty;
  stage: number;
  banners: number;
  squad: Unit[];
  battle: Battle | null;
  boons: Boon[] | null;
  kills: number;
  bonus: number;
  phase: 'camp' | 'battle' | 'over' | 'won';
  nextId: number;
  seed: number;
}

export type Ev =
  | { t: 'hit'; from: number; to: number; dmg: number; aoe?: boolean }
  | { t: 'heal'; from: number; to: number; amt: number }
  | { t: 'die'; id: number }
  | { t: 'level'; id: number }
  | { t: 'counter'; from: number; to: number };

export function rand(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const at = (x: number, y: number) => y * COLS + x;
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const man = (ax: number, ay: number, bx: number, by: number) => Math.abs(ax - bx) + Math.abs(ay - by);

function makeUnit(c: { nextId: number }, kind: Kind, side: 0 | 1, name: string, lv = 1): Unit {
  const d = KINDS[kind];
  const u: Unit = { id: c.nextId++, kind, side, name, x: 0, y: 0, hp: d.hp, maxHp: d.hp, atk: d.atk, def: d.def, mov: d.mov, lv: 1, xp: 0, moved: false, acted: false };
  for (let l = 1; l < lv; l++) grow(u);
  u.hp = u.maxHp;
  return u;
}

function grow(u: Unit): void {
  u.lv++;
  if (u.side === 0) {
    const [h, a, d] = GROWTH[u.kind as Cls];
    u.maxHp += h;
    u.atk += a;
    u.def += d;
  } else {
    u.maxHp += Math.round(KINDS[u.kind].hp * 0.12);
    u.atk += u.lv % 3 ? 1 : 0;
    u.def += u.lv % 3 ? 0 : 1;
  }
}

export function createCampaign(seed: number, diff: Difficulty = 'normal'): Campaign {
  const c: Campaign = { diff, stage: 0, banners: BANNERS, squad: [], battle: null, boons: null, kills: 0, bonus: 0, phase: 'camp', nextId: 1, seed: seed >>> 0 };
  CLASSES.forEach((k, i) => c.squad.push(makeUnit(c, k, 0, NAMES[i]!)));
  return c;
}

export const score = (c: Campaign) =>
  c.stage * 600 + c.kills * 15 + c.bonus + c.squad.reduce((a, u) => a + u.lv * 40, 0) + (c.phase === 'won' ? 4000 + c.banners * 1000 : 0);

// ---------- maps ----------

export function makeMap(c: Campaign): number[] {
  const map = new Array<number>(COLS * ROWS).fill(GRASS);
  const blobs = 5 + Math.floor(rand(c) * 4);
  for (let b = 0; b < blobs; b++) {
    const t = [FOREST, FOREST, HILL, WATER, ROCK][Math.floor(rand(c) * 5)]!;
    let x = Math.floor(rand(c) * COLS);
    let y = 2 + Math.floor(rand(c) * (ROWS - 5));
    const n = t === FOREST ? 6 : t === WATER ? 5 : 3;
    for (let k = 0; k < n; k++) {
      if (inside(x, y)) map[at(x, y)] = t;
      if (rand(c) < 0.5) x += rand(c) < 0.5 ? -1 : 1;
      else y += rand(c) < 0.5 ? -1 : 1;
    }
  }
  // The two deployment zones stay open ground.
  for (let x = 0; x < COLS; x++) for (const y of [0, 1, ROWS - 2, ROWS - 1]) if (map[at(x, y)]! >= WATER) map[at(x, y)] = GRASS;
  // Make sure the zones connect: carve any cut-off column.
  const seen = new Set<number>([at(4, ROWS - 1)]);
  const q = [at(4, ROWS - 1)];
  while (q.length) {
    const i = q.pop()!;
    const x = i % COLS;
    const y = (i - x) / COLS;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const j = at(x + dx, y + dy);
      if (inside(x + dx, y + dy) && !seen.has(j) && map[j]! < WATER) {
        seen.add(j);
        q.push(j);
      }
    }
  }
  if (!seen.has(at(4, 0))) for (let y = 0; y < ROWS; y++) if (map[at(4, y)]! >= WATER) map[at(4, y)] = GRASS;
  // Any open pocket that is still cut off becomes rock, so nobody can stand where they cannot be reached.
  const open = new Set<number>([at(4, ROWS - 1)]);
  const st = [at(4, ROWS - 1)];
  while (st.length) {
    const i = st.pop()!;
    const x = i % COLS;
    const y = (i - x) / COLS;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const j = at(x + dx, y + dy);
      if (inside(x + dx, y + dy) && !open.has(j) && map[j]! < WATER) {
        open.add(j);
        st.push(j);
      }
    }
  }
  for (let i = 0; i < map.length; i++) if (map[i]! < WATER && !open.has(i)) map[i] = ROCK;
  return map;
}

const DIFF = { easy: { n: -1, lv: -2 }, normal: { n: 1, lv: 0 }, hard: { n: 2, lv: 3 } } as const;

export function startBattle(c: Campaign): Battle {
  const map = makeMap(c);
  const units: Unit[] = [];
  const spots: [number, number][] = [[4, 11], [3, 11], [5, 11], [4, 10], [2, 11], [6, 11]];
  c.squad.forEach((u, i) => {
    const [x, y] = spots[i]!;
    units.push({ ...u, x, y, hp: u.maxHp, moved: false, acted: false });
  });
  const s = c.stage;
  // Foes keep pace with a strong squad, so grinding never trivialises the campaign.
  const avg = Math.round(c.squad.reduce((a, u) => a + u.lv, 0) / c.squad.length);
  const lv = Math.max(1, Math.max(1 + Math.floor(s * 1.05), avg - 1) + DIFF[c.diff].lv);
  const count = Math.max(3, 4 + Math.floor(s * 0.6) + DIFF[c.diff].n);
  const pool: FoeKind[] = ['goblin'];
  if (s >= 1) pool.push('wolf');
  if (s >= 2) pool.push('bowman');
  if (s >= 3) pool.push('orc');
  if (s >= 4) pool.push('shaman');
  const foes: FoeKind[] = [];
  for (let i = 0; i < count; i++) foes.push(pool[Math.floor(rand(c) * pool.length)]!);
  if (s === 5) foes.unshift('warlord');
  if (s === STAGES - 1) foes.unshift('wyrm');
  const free: [number, number][] = [];
  for (let y = 0; y < 3; y++) for (let x = 0; x < COLS; x++) if (map[at(x, y)]! < WATER) free.push([x, y]);
  foes.forEach((k, i) => {
    const boss = k === 'warlord' || k === 'wyrm';
    const pick = boss ? free.findIndex(([x, y]) => x === 4 && y === 0) : Math.floor(rand(c) * free.length);
    const [x, y] = free.splice(Math.max(0, pick), 1)[0] ?? [i % COLS, 0];
    const u = makeUnit(c, k, 1, '', boss ? Math.max(1, lv - 3) : lv);
    u.x = x;
    u.y = y;
    units.push(u);
  });
  const b: Battle = { map, units, turn: 1, phase: 'player' };
  c.battle = b;
  c.phase = 'battle';
  return b;
}

// ---------- movement and combat ----------

export const unitAt = (b: Battle, x: number, y: number) => b.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
const blocked = (u: Unit, t: number) => (KINDS[u.kind].fly ? false : t >= WATER);

/** Tiles a unit can end its move on, with the cost to reach them. */
export function reach(b: Battle, u: Unit): Map<number, number> {
  const best = new Map<number, number>([[at(u.x, u.y), 0]]);
  const q: [number, number, number][] = [[u.x, u.y, 0]];
  while (q.length) {
    q.sort((a, z) => a[2] - z[2]);
    const [x, y, c] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inside(nx, ny)) continue;
      const t = b.map[at(nx, ny)]!;
      if (blocked(u, t)) continue;
      const o = unitAt(b, nx, ny);
      if (o && o.side !== u.side) continue;
      const nc = c + (KINDS[u.kind].fly ? 1 : COST[t]!);
      if (nc > u.mov) continue;
      if (nc < (best.get(at(nx, ny)) ?? Infinity)) {
        best.set(at(nx, ny), nc);
        q.push([nx, ny, nc]);
      }
    }
  }
  for (const k of [...best.keys()]) {
    const o = unitAt(b, k % COLS, Math.floor(k / COLS));
    if (o && o !== u) best.delete(k);
  }
  return best;
}

/** The path for a move, for animation. */
export function pathTo(b: Battle, u: Unit, x: number, y: number): [number, number][] {
  const r = new Map<number, number>([[at(u.x, u.y), 0]]);
  const prev = new Map<number, number>();
  const q: [number, number, number][] = [[u.x, u.y, 0]];
  while (q.length) {
    q.sort((a, z) => a[2] - z[2]);
    const [cx, cy, c] = q.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inside(nx, ny)) continue;
      const t = b.map[at(nx, ny)]!;
      const o = unitAt(b, nx, ny);
      if (blocked(u, t) || (o && o.side !== u.side)) continue;
      const nc = c + (KINDS[u.kind].fly ? 1 : COST[t]!);
      if (nc > u.mov || nc >= (r.get(at(nx, ny)) ?? Infinity)) continue;
      r.set(at(nx, ny), nc);
      prev.set(at(nx, ny), at(cx, cy));
      q.push([nx, ny, nc]);
    }
  }
  const out: [number, number][] = [];
  let k: number | undefined = at(x, y);
  while (k !== undefined && k !== at(u.x, u.y)) {
    out.unshift([k % COLS, Math.floor(k / COLS)]);
    k = prev.get(k);
  }
  return out;
}

export function rangeOf(b: Battle, u: Unit, x = u.x, y = u.y): [number, number] {
  const d = KINDS[u.kind];
  return [d.rmin, d.rmax + (d.rmax > 1 && b.map[at(x, y)] === HILL ? 1 : 0)];
}

/** Units this unit could attack (or heal) from the given tile. */
export function targets(b: Battle, u: Unit, x = u.x, y = u.y): Unit[] {
  const [lo, hi] = rangeOf(b, u, x, y);
  const out = b.units.filter((o) => o.hp > 0 && o.side !== u.side && man(x, y, o.x, o.y) >= lo && man(x, y, o.x, o.y) <= hi);
  if (KINDS[u.kind].heal) for (const o of b.units) if (o.hp > 0 && o.side === u.side && o !== u && o.hp < o.maxHp && man(x, y, o.x, o.y) <= 2) out.push(o);
  return out;
}

export const damage = (b: Battle, a: Unit, d: Unit) => Math.max(1, a.atk - d.def - TERRAIN_DEF[b.map[at(d.x, d.y)]!]!);
export const healAmount = (u: Unit) => 7 + u.lv * 2;

export interface Forecast { dmg: number; kill: boolean; counter: number; heal: number }
export function forecast(b: Battle, a: Unit, d: Unit): Forecast {
  if (a.side === d.side) return { dmg: 0, kill: false, counter: 0, heal: Math.min(healAmount(a), d.maxHp - d.hp) };
  const dmg = damage(b, a, d);
  const kill = dmg >= d.hp;
  const dist = man(a.x, a.y, d.x, d.y);
  const [lo, hi] = rangeOf(b, d);
  const counter = !kill && dist >= lo && dist <= hi && !KINDS[d.kind].heal ? damage(b, d, a) : 0;
  return { dmg, kill, counter, heal: 0 };
}

export function move(b: Battle, u: Unit, x: number, y: number): boolean {
  if (u.moved || u.acted || b.phase === 'won' || b.phase === 'lost') return false;
  if (!reach(b, u).has(at(x, y))) return false;
  u.x = x;
  u.y = y;
  u.moved = true;
  return true;
}

function gainXp(u: Unit, n: number, ev: Ev[]): void {
  if (u.side !== 0 || u.hp <= 0) return;
  u.xp += n;
  while (u.xp >= 100) {
    u.xp -= 100;
    const was = u.maxHp;
    grow(u);
    u.hp += u.maxHp - was;
    ev.push({ t: 'level', id: u.id });
  }
}

/** Fighting stronger foes teaches more; beating up weaklings teaches little. */
const xpScale = (a: Unit, d: Unit) => Math.max(0.2, Math.min(1.2, 1 + (d.lv - a.lv) * 0.2));

function hurt(c: Campaign | null, a: Unit, d: Unit, dmg: number, ev: Ev[], aoe = false): void {
  d.hp = Math.max(0, d.hp - dmg);
  ev.push({ t: 'hit', from: a.id, to: d.id, dmg, aoe });
  if (d.hp <= 0) {
    ev.push({ t: 'die', id: d.id });
    if (a.side === 0 && c) c.kills++;
    gainXp(a, Math.round((d.kind === 'warlord' || d.kind === 'wyrm' ? 80 : 30) * xpScale(a, d)), ev);
  } else gainXp(a, Math.round(10 * xpScale(a, d)), ev);
}

/** Attack or heal. Ends the unit's turn. */
export function act(c: Campaign | null, b: Battle, a: Unit, d: Unit): Ev[] {
  const ev: Ev[] = [];
  if (a.acted || a.hp <= 0 || d.hp <= 0 || !targets(b, a).includes(d)) return ev;
  a.acted = true;
  a.moved = true;
  if (a.side === d.side) {
    const amt = Math.min(healAmount(a), d.maxHp - d.hp);
    d.hp += amt;
    ev.push({ t: 'heal', from: a.id, to: d.id, amt });
    gainXp(a, 15, ev);
  } else {
    const f = forecast(b, a, d);
    hurt(c, a, d, f.dmg, ev);
    if (KINDS[a.kind].aoe) {
      for (const o of b.units) if (o.hp > 0 && o.side === d.side && man(o.x, o.y, d.x, d.y) === 1) hurt(c, a, o, Math.max(1, Math.floor(damage(b, a, o) / 2)), ev, true);
    }
    if (f.counter && d.hp > 0) {
      ev.push({ t: 'counter', from: d.id, to: a.id });
      hurt(c, d, a, f.counter, ev);
    }
  }
  check(b);
  return ev;
}

export function wait(u: Unit): void {
  u.moved = true;
  u.acted = true;
}

function check(b: Battle): void {
  if (!b.units.some((u) => u.side === 1 && u.hp > 0)) b.phase = 'won';
  else if (!b.units.some((u) => u.side === 0 && u.hp > 0)) b.phase = 'lost';
}

export function endTurn(b: Battle): void {
  if (b.phase !== 'player') return;
  b.phase = 'enemy';
  for (const u of b.units) {
    u.moved = false;
    u.acted = false;
  }
}

/** The enemy that acts next this enemy phase, or null when they all have. */
export const nextEnemy = (b: Battle) => b.units.find((u) => u.side === 1 && u.hp > 0 && !u.acted) ?? null;

export interface Plan { x: number; y: number; target: Unit | null }

/** What an AI unit would do: the best tile to stand on and whom to hit. */
export function plan(b: Battle, u: Unit): Plan {
  const tiles = reach(b, u);
  const ox = u.x;
  const oy = u.y;
  let best: Plan = { x: ox, y: oy, target: null };
  let bs = -Infinity;
  for (const k of tiles.keys()) {
    const x = k % COLS;
    const y = Math.floor(k / COLS);
    u.x = x;
    u.y = y;
    for (const t of targets(b, u, x, y)) {
      let sc: number;
      if (t.side === u.side) {
        if (t.hp > t.maxHp * 0.7) continue;
        sc = 20 + (t.maxHp - t.hp);
      } else {
        const f = forecast(b, u, t);
        sc = f.dmg * 2 + (f.kill ? 40 : 0) - f.counter + TERRAIN_DEF[b.map[k]!]! * 2 + (t.kind === 'cleric' || t.kind === 'mage' ? 4 : 0);
      }
      if (sc > bs) {
        bs = sc;
        best = { x, y, target: t };
      }
    }
  }
  u.x = ox;
  u.y = oy;
  if (best.target) return best;
  // Nobody in reach: close in on the nearest foe, preferring cover.
  const foes = b.units.filter((o) => o.side !== u.side && o.hp > 0);
  if (!foes.length) return best;
  // Walking distance to the nearest foe, around water and rock.
  const field = new Array<number>(COLS * ROWS).fill(999);
  const q: number[] = [];
  for (const o of foes) {
    field[at(o.x, o.y)] = 0;
    q.push(at(o.x, o.y));
  }
  while (q.length) {
    q.sort((a, z) => field[a]! - field[z]!);
    const i = q.shift()!;
    const x = i % COLS;
    const y = (i - x) / COLS;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!inside(x + dx, y + dy)) continue;
      const j = at(x + dx, y + dy);
      const t = b.map[i]!;
      if (blocked(u, b.map[j]!)) continue;
      const nc = field[i]! + (KINDS[u.kind].fly ? 1 : Math.min(2, COST[t]!));
      if (nc < field[j]!) {
        field[j] = nc;
        q.push(j);
      }
    }
  }
  bs = Infinity;
  for (const k of tiles.keys()) {
    const x = k % COLS;
    const y = Math.floor(k / COLS);
    const sc = field[k]! * 3 - TERRAIN_DEF[b.map[k]!]! + Math.min(...foes.map((o) => man(x, y, o.x, o.y))) * 0.1;
    if (sc < bs) {
      bs = sc;
      best = { x, y, target: null };
    }
  }
  return best;
}

/** Run one enemy's turn. Returns the plan used (for animation) and events. */
export function enemyStep(c: Campaign | null, b: Battle): { u: Unit; from: [number, number]; path: [number, number][]; ev: Ev[] } | null {
  const u = nextEnemy(b);
  if (!u) {
    b.phase = 'player';
    b.turn++;
    for (const o of b.units) {
      o.moved = false;
      o.acted = false;
    }
    return null;
  }
  const p = plan(b, u);
  const path = p.x === u.x && p.y === u.y ? [] : pathTo(b, u, p.x, p.y);
  const from: [number, number] = [u.x, u.y];
  u.x = p.x;
  u.y = p.y;
  u.moved = true;
  const ev = p.target ? act(c, b, u, p.target) : [];
  u.acted = true;
  return { u, from, path, ev };
}

// ---------- the campaign ----------

/** Wrap up a won or lost battle. */
export function finishBattle(c: Campaign): void {
  const b = c.battle;
  if (!b || (b.phase !== 'won' && b.phase !== 'lost')) return;
  for (const s of c.squad) {
    const u = b.units.find((o) => o.id === s.id);
    if (u) Object.assign(s, { lv: u.lv, xp: u.xp, maxHp: u.maxHp, atk: u.atk, def: u.def, mov: u.mov, hp: u.maxHp });
  }
  c.battle = null;
  c.phase = 'camp';
  if (b.phase === 'won') {
    c.bonus += Math.max(0, 14 - b.turn) * 25;
    c.stage++;
    if (c.stage >= STAGES) {
      c.phase = 'won';
      return;
    }
    c.boons = offerBoons(c);
  } else {
    c.banners--;
    if (c.banners <= 0) c.phase = 'over';
  }
}

export function offerBoons(c: Campaign): Boon[] {
  const out: Boon[] = [];
  if ((c.stage === 3 || c.stage === 7) && c.squad.length < 6) {
    out.push({ kind: 'recruit', unit: 0, cls: CLASSES[Math.floor(rand(c) * 4)]! });
  }
  const kinds: BoonKind[] = ['hp', 'atk', 'def', 'mov', 'xp'];
  while (out.length < 3) {
    const k = kinds[Math.floor(rand(c) * kinds.length)]!;
    const u = c.squad[Math.floor(rand(c) * c.squad.length)]!;
    if (k === 'mov' && u.mov >= KINDS[u.kind].mov + 1) continue;
    if (out.some((o) => o.kind === k && o.unit === u.id)) continue;
    out.push({ kind: k, unit: u.id });
  }
  return out;
}

export function takeBoon(c: Campaign, i: number): boolean {
  const o = c.boons?.[i];
  if (!o) return false;
  const u = c.squad.find((s) => s.id === o.unit);
  if (o.kind === 'recruit' && o.cls) {
    const r = makeUnit(c, o.cls, 0, NAMES[c.squad.length + 4 * (c.stage > 5 ? 1 : 0)] ?? 'Ash', Math.max(1, Math.round(c.squad.reduce((a, s) => a + s.lv, 0) / c.squad.length) - 1));
    c.squad.push(r);
  } else if (u) {
    if (o.kind === 'hp') {
      u.maxHp += 6;
      u.hp = u.maxHp;
    } else if (o.kind === 'atk') u.atk += 2;
    else if (o.kind === 'def') u.def += 1;
    else if (o.kind === 'mov') u.mov += 1;
    else if (o.kind === 'xp') {
      const ev: Ev[] = [];
      gainXp(u, 100, ev);
    }
  }
  c.boons = null;
  return true;
}
