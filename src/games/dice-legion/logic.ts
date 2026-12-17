import { hexGrid } from '../shared/hex';
import { createRng } from '../shared/math';

/** Roll your dice against a neighbour's to take its land; the biggest joined-up realm earns the most new dice. */
export interface Level {
  regions: number;
  foes: number;
  /** Lowest chance of winning that rivals will risk. */
  nerve: number;
  /** Extra dice each rival starts with. */
  extra: number;
}
export const LEVELS: Level[] = [
  { regions: 10, foes: 1, nerve: 0.75, extra: 0 },
  { regions: 14, foes: 1, nerve: 0.65, extra: 0 },
  { regions: 15, foes: 2, nerve: 0.7, extra: 0 },
  { regions: 18, foes: 2, nerve: 0.6, extra: 0 },
  { regions: 16, foes: 1, nerve: 0.5, extra: 4 },
  { regions: 18, foes: 2, nerve: 0.55, extra: 2 },
  { regions: 20, foes: 3, nerve: 0.6, extra: 0 },
  { regions: 21, foes: 2, nerve: 0.5, extra: 4 },
  { regions: 20, foes: 3, nerve: 0.55, extra: 2 },
  { regions: 24, foes: 3, nerve: 0.5, extra: 2 },
  { regions: 18, foes: 1, nerve: 0.45, extra: 8 },
  { regions: 24, foes: 3, nerve: 0.45, extra: 4 },
];
export const GRID = hexGrid(9, 10);
export const MAX = 8;
/** Share of the map that wins. */
export const SHARE = 0.75;

/** ODDS[a][b]: the chance that a dice roll more than b dice. */
export const ODDS: number[][] = (() => {
  const sums: number[][] = [[1]];
  for (let n = 1; n <= MAX; n++) {
    const t = Array<number>(n * 6 + 1).fill(0);
    sums[n - 1]!.forEach((p, s) => {
      for (let f = 1; f <= 6; f++) t[s + f]! += p / 6;
    });
    sums.push(t);
  }
  return sums.map((a) => sums.map((b) => a.reduce((p, x, s) => p + x * b.slice(0, s).reduce((q, y) => q + y, 0), 0)));
})();

export interface Battle {
  from: number;
  to: number;
  rolls: [number[], number[]];
  won: boolean;
}
export interface State {
  /** Region of each hex, or -1 for sea. */
  map: Int8Array;
  near: number[][];
  owner: number[];
  dice: number[];
  /** Dice waiting because every region was full. */
  store: number[];
  players: number;
  turn: number;
  round: number;
  /** Attacks left this turn. */
  orders: number;
  /** Where your new dice go first. */
  rally: number;
  last: Battle | null;
  winner: number | null;
  lv: Level;
  rng: () => number;
}

function land(n: number, rng: () => number): Int8Array {
  for (;;) {
    const map = new Int8Array(90).fill(-1);
    // Grow from the middle: each region starts beside land already there.
    let edge = [40 + Math.floor(rng() * 9)];
    for (let r = 0; r < n && edge.length; r++) {
      const start = edge[Math.floor(rng() * edge.length)]!;
      const mine = [start];
      map[start] = r;
      const size = 3 + Math.floor(rng() * (n > 18 ? 1.6 : 3));
      while (mine.length < size) {
        const grow = [...new Set(mine.flatMap((c) => GRID.near[c]!))].filter((c) => map[c] === -1);
        if (!grow.length) break;
        // Prefer hexes that touch the region twice, for rounder shapes.
        grow.sort((a, b) => GRID.near[b]!.filter((c) => map[c] === r).length - GRID.near[a]!.filter((c) => map[c] === r).length);
        const c = grow[Math.floor(rng() * Math.min(3, grow.length))]!;
        map[c] = r;
        mine.push(c);
      }
      edge = [...new Set(Array.from(map).flatMap((v, c) => (v >= 0 ? GRID.near[c]! : [])))].filter((c) => map[c] === -1);
    }
    const sizes = Array.from({ length: n }, (_, r) => map.filter((v) => v === r).length);
    if (sizes.every((s) => s >= 2)) return map;
  }
}

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(seed * 911 + level);
  const n = lv.regions;
  const map = land(n, rng);
  const near = Array.from({ length: n }, (_, r) => [...new Set(Array.from(map).flatMap((v, c) => (v === r ? GRID.near[c]!.map((d) => map[d]!) : [])))].filter((v) => v >= 0 && v !== r));
  const players = lv.foes + 1;
  const order = Array.from({ length: n }, (_, r) => r).sort(() => rng() - 0.5);
  const owner = Array<number>(n).fill(0);
  order.forEach((r, i) => (owner[r] = i % players));
  const dice = Array<number>(n).fill(1);
  const s: State = { map, near, owner, dice, store: Array<number>(players).fill(0), players, turn: 0, round: 1, orders: 2, rally: -1, last: null, winner: null, lv, rng };
  for (let p = 0; p < players; p++) deal(s, p, Math.round((n / players) * 1.6) + (p ? lv.extra : 0));
  s.store.fill(0);
  return s;
}

/** Regions in a player's largest joined-up realm. */
export function realm(s: State, p: number): number {
  const seen = new Set<number>();
  let best = 0;
  for (let r = 0; r < s.owner.length; r++) {
    if (s.owner[r] !== p || seen.has(r)) continue;
    const q = [r];
    seen.add(r);
    for (let i = 0; i < q.length; i++) for (const t of s.near[q[i]!]!) if (s.owner[t] === p && !seen.has(t)) {
      seen.add(t);
      q.push(t);
    }
    best = Math.max(best, q.length);
  }
  return best;
}
export const held = (s: State, p: number) => s.owner.filter((o) => o === p).length;

function deal(s: State, p: number, n: number): void {
  n += s.store[p]!;
  // Up to a third of them go where they were called.
  for (let k = Math.ceil(n / 3); p === 0 && s.rally >= 0 && s.owner[s.rally] === 0 && k > 0 && s.dice[s.rally]! < MAX; k--, n--) s.dice[s.rally]!++;
  while (n > 0) {
    const room = s.owner.flatMap((o, r) => (o === p && s.dice[r]! < MAX ? [r] : []));
    if (!room.length) break;
    s.dice[room[Math.floor(s.rng() * room.length)]!]!++;
    n--;
  }
  s.store[p] = Math.min(24, n);
}
/** Two attacks a turn, and one more for every four joined-up regions. */
export const ordersFor = (s: State, p: number) => 2 + Math.floor(realm(s, p) / 4);
export const canAttack = (s: State, from: number, to: number) => s.winner === null && s.orders > 0 && s.owner[from] === s.turn && s.owner[to] !== s.turn && s.dice[from]! > 1 && s.near[from]!.includes(to);

export function attack(s: State, from: number, to: number): boolean {
  if (!canAttack(s, from, to)) return false;
  s.orders--;
  const roll = (n: number) => Array.from({ length: n }, () => 1 + Math.floor(s.rng() * 6));
  const rolls: [number[], number[]] = [roll(s.dice[from]!), roll(s.dice[to]!)];
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const won = sum(rolls[0]) > sum(rolls[1]);
  if (won) {
    s.owner[to] = s.turn;
    s.dice[to] = s.dice[from]! - 1;
  }
  s.dice[from] = 1;
  s.last = { from, to, rolls, won };
  if (held(s, s.turn) >= Math.ceil(s.owner.length * SHARE)) s.winner = s.turn;
  else if (!held(s, 0)) s.winner = s.turn || 1;
  return true;
}
export function endTurn(s: State): void {
  if (s.winner !== null) return;
  deal(s, s.turn, realm(s, s.turn));
  do {
    s.turn = (s.turn + 1) % s.players;
    if (s.turn === 0) s.round++;
  } while (!held(s, s.turn));
  s.orders = ordersFor(s, s.turn);
  if (s.round > 60) s.winner = 1;
}

/** The best attack on offer, or null to stop. */
export function think(s: State, nerve: number): [number, number] | null {
  const me = s.turn;
  if (s.orders < 1) return null;
  let best: [number, number] | null = null;
  let top = 0;
  const now = realm(s, me);
  for (let from = 0; from < s.owner.length; from++) {
    if (s.owner[from] !== me || s.dice[from]! < 2) continue;
    for (const to of s.near[from]!) {
      if (s.owner[to] === me) continue;
      const p = ODDS[s.dice[from]!]![s.dice[to]!]!;
      if (p < nerve) continue;
      const foe = s.owner[to]!;
      s.owner[to] = me;
      const gain = realm(s, me) - now;
      s.owner[to] = foe;
      // Leaving a strong neighbour beside an emptied region is a risk.
      const risk = Math.max(0, ...s.near[from]!.filter((r) => r !== to && s.owner[r] !== me).map((r) => s.dice[r]!)) * 0.05;
      const v = p + gain * 0.35 + s.dice[to]! * 0.06 + (held(s, foe) > s.owner.length * 0.45 ? 0.3 : 0) - risk;
      if (v > top) {
        top = v;
        best = [from, to];
      }
    }
  }
  return best;
}
export const starsFor = (s: State) => (s.round <= 2 + s.players * 2 ? 3 : s.round <= 6 + s.players * 3 ? 2 : 1);
