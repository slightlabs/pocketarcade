import { createRng } from '../shared/math';

/** Grow trees on a hex clearing while the sun walks round it; tall trees shade what stands behind. */
export interface Level {
  /** Times the sun goes round (six turns each). */
  rounds: number;
  /** Light the rival starts with, and how carelessly it plays (0 is its best). */
  foe: number;
  slip: number;
  /** Standing stones: "cell:height". */
  rocks?: string;
}
export const LEVELS: Level[] = [
  { rounds: 2, foe: 0, slip: 9 },
  { rounds: 3, foe: 0, slip: 7 },
  { rounds: 3, foe: 0, slip: 5, rocks: '18:2' },
  { rounds: 3, foe: 1, slip: 4 },
  { rounds: 3, foe: 1, slip: 3, rocks: '11:2 25:2' },
  { rounds: 3, foe: 2, slip: 3 },
  { rounds: 4, foe: 2, slip: 2.5, rocks: '9:1 12:1 24:1 27:1' },
  { rounds: 3, foe: 2, slip: 2 },
  { rounds: 3, foe: 1, slip: 1.5, rocks: '18:3' },
  { rounds: 4, foe: 2, slip: 1.5 },
  { rounds: 3, foe: 1, slip: 1, rocks: '5:2 14:2 22:2 31:2 18:2' },
  { rounds: 4, foe: 2, slip: 0.5 },
];
export interface Cell {
  q: number;
  r: number;
  /** 0 at the rim to 3 in the middle: how good the soil is. */
  rich: number;
}
export const CELLS: Cell[] = [];
for (let r = -3; r <= 3; r++) for (let q = -3; q <= 3; q++) {
  const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
  if (d <= 3) CELLS.push({ q, r, rich: 3 - d });
}
const AT = new Map(CELLS.map((c, i) => [c.q * 10 + c.r, i]));
/** The way the light travels, for each step of the sun. */
export const RAYS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]] as const;
/** BACK[sun][cell]: up to three cells between this one and the sun. */
const BACK = RAYS.map(([dq, dr]) => CELLS.map((c) => [1, 2, 3].map((k) => AT.get((c.q - dq * k) * 10 + c.r - dr * k) ?? -1)));
const apart = (a: number, b: number) => {
  const x = CELLS[a]!;
  const y = CELLS[b]!;
  return Math.max(Math.abs(x.q - y.q), Math.abs(x.r - y.r), Math.abs(x.q + x.r - y.q - y.r));
};
/** Points for felling a full-grown tree, by soil. */
export const FELL = [8, 11, 14, 18];
export const COST = { seed: 1, grow: [1, 2, 3], fell: 4 };
export const MAX_LIGHT = 20;

/** -1 nobody, 0 you, 1 the rival, 2 a stone. Size 0 is a seed. */
export interface State {
  who: Int8Array;
  size: Int8Array;
  light: [number, number];
  score: [number, number];
  /** Counts turns; the sun's place is sunAt(turn). */
  turn: number;
  total: number;
  active: 0 | 1;
  /** Cells that have already acted this turn. */
  used: Uint8Array;
  over: boolean;
  lv: Level;
  rng: () => number;
}
export type Act = { kind: 'seed' | 'grow' | 'fell'; at: number };

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const s: State = { who: new Int8Array(37).fill(-1), size: new Int8Array(37), light: [2, 2 + lv.foe], score: [0, 0], turn: 0, total: lv.rounds * 6, active: 0, used: new Uint8Array(37), over: false, lv, rng: createRng(seed * 41 + level) };
  for (const x of lv.rocks?.split(' ') ?? []) {
    const [c, h] = x.split(':').map(Number) as [number, number];
    s.who[c] = 2;
    s.size[c] = h;
  }
  for (const [c, w] of [[0, 0], [33, 0], [36, 1], [3, 1]] as const) {
    s.who[c] = w;
    s.size[c] = 1;
  }
  shine(s);
  return s;
}
/** Where the sun stands on a turn. Starting here gives both sides an even game. */
export const sunAt = (turn: number) => (turn + 4) % 6;
export function shaded(s: State, c: number, sun = sunAt(s.turn)): boolean {
  const back = BACK[sun]![c]!;
  for (let k = 0; k < 3; k++) {
    const b = back[k]!;
    if (b >= 0 && s.who[b]! >= 0 && s.size[b]! > k && s.size[b]! >= s.size[c]!) return true;
  }
  return false;
}
function shine(s: State): void {
  for (let c = 0; c < 37; c++) {
    const w = s.who[c]!;
    if ((w === 0 || w === 1) && !shaded(s, c)) s.light[w] = Math.min(MAX_LIGHT, s.light[w] + s.size[c]!);
  }
}
/** What a player may do at a cell, or null. */
export function option(s: State, c: number, who: 0 | 1 = s.active): (Act & { cost: number; ready: boolean }) | null {
  if (s.who[c] === -1) {
    for (let t = 0; t < 37; t++) if (s.who[t] === who && !s.used[t] && s.size[t]! >= apart(t, c)) return { kind: 'seed', at: c, cost: COST.seed, ready: s.light[who] >= COST.seed };
    return null;
  }
  if (s.who[c] !== who) return null;
  const kind = s.size[c] === 3 ? 'fell' : 'grow';
  const cost = kind === 'fell' ? COST.fell : COST.grow[s.size[c]!]!;
  return { kind, at: c, cost, ready: !s.used[c] && s.light[who] >= cost };
}
export function act(s: State, a: Act): boolean {
  const o = option(s, a.at);
  if (s.over || !o || o.kind !== a.kind || !o.ready) return false;
  const me = s.active;
  s.light[me] -= o.cost;
  if (a.kind === 'seed') {
    // The nearest tree that can reach throws the seed, and rests this turn.
    let from = -1;
    for (let t = 0; t < 37; t++) if (s.who[t] === me && !s.used[t] && s.size[t]! >= apart(t, a.at) && (from < 0 || s.size[t]! < s.size[from]!)) from = t;
    s.used[from] = 1;
    s.who[a.at] = me;
    s.size[a.at] = 0;
  } else if (a.kind === 'grow') s.size[a.at]!++;
  else {
    s.score[me] += FELL[CELLS[a.at]!.rich]!;
    s.who[a.at] = -1;
    s.size[a.at] = 0;
  }
  s.used[a.at] = 1;
  return true;
}
export function endTurn(s: State): void {
  if (s.over) return;
  s.used.fill(0);
  // Who goes first changes with every step of the sun.
  if (s.active === s.turn % 2) {
    s.active = s.active ? 0 : 1;
    return;
  }
  s.turn++;
  s.active = (s.turn % 2) as 0 | 1;
  if (s.turn >= s.total) {
    s.over = true;
    for (const w of [0, 1] as const) s.score[w] += Math.floor(s.light[w] / 3);
    return;
  }
  shine(s);
}

/** What the rival cares about; found by letting it play itself many times. */
export const CARE = { hand: 0.23, shine: 0.43, tree: [0.13, 0.57, 0.62, 0.79], foe: 1.58, crowd: 0.1, seed: 1, stop: 0.05 };

/** Prospects for one player: points in hand, light to come and what the trees will be worth. */
function worth(s: State, me: 0 | 1, w: typeof CARE): number {
  const left = s.total - s.turn - 1;
  let v = s.score[me] + s.light[me] * (left > 1 ? w.hand : 0.34);
  const look = Math.min(6, left);
  for (let c = 0; c < 37; c++) {
    if (s.who[c] !== me) continue;
    const z = s.size[c]!;
    // Each step to full size takes a turn, and so does felling.
    if (left + (s.used[c] ? 0 : 1) >= 4 - z) v += FELL[CELLS[c]!.rich]! * w.tree[z]!;
    for (let k = 1; k <= look; k++) if (!shaded(s, c, sunAt(s.turn + k))) v += z * w.shine;
  }
  return v;
}
export function think(s: State, slip: number, w = CARE): Act | null {
  const me = s.active;
  const foe = me ? 0 : 1;
  const now = worth(s, me, w) - worth(s, foe, w) * w.foe;
  let best: Act | null = null;
  let top = w.stop;
  for (let c = 0; c < 37; c++) {
    const o = option(s, c);
    if (!o?.ready) continue;
    const t: State = { ...s, who: s.who.slice(), size: s.size.slice(), used: s.used.slice(), light: [...s.light], score: [...s.score] };
    act(t, o);
    let v = worth(t, me, w) - worth(t, foe, w) * w.foe - now + (s.rng() - 0.5) * slip;
    // Too many seedlings only shade each other.
    if (o.kind === 'seed') v += w.seed - t.who.filter((x, i) => x === me && t.size[i]! < 2).length * w.crowd;
    if (v > top) {
      top = v;
      best = { kind: o.kind, at: c };
    }
  }
  return best;
}
export const starsFor = (s: State) => {
  const d = s.score[0] - s.score[1];
  return d >= 25 ? 3 : d >= 10 ? 2 : 1;
};
