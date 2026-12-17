import { createRng } from '../shared/math';

/** Race to the far side; spend walls to lengthen the other's path, never to close it. */
export interface Level {
  n: number;
  /** Walls for you and for the rival. */
  walls: [number, number];
  /** How far the rival looks ahead, and how often it plays carelessly. */
  depth: number;
  slip: number;
  /** Walls already standing: "h23" is flat below row 3 at column 2, "v23" upright right of column 2. */
  set?: string;
}
export const LEVELS: Level[] = [
  { n: 5, walls: [4, 2], depth: 1, slip: 0.35 },
  { n: 7, walls: [6, 4], depth: 1, slip: 0.25 },
  { n: 7, walls: [7, 6], depth: 1, slip: 0.12, set: 'h13 h43' },
  { n: 7, walls: [7, 6], depth: 1, slip: 0 },
  { n: 7, walls: [7, 7], depth: 2, slip: 0.25, set: 'v22 v32 v23 h04 h52' },
  { n: 9, walls: [10, 8], depth: 1, slip: 0.05 },
  { n: 9, walls: [10, 10], depth: 2, slip: 0.2, set: 'h14 h34 h54 h74' },
  { n: 7, walls: [6, 7], depth: 2, slip: 0.1 },
  { n: 9, walls: [10, 10], depth: 2, slip: 0.1 },
  { n: 9, walls: [10, 10], depth: 2, slip: 0.05, set: 'v33 v43 v34 v44 h22 h52' },
  { n: 9, walls: [9, 10], depth: 2, slip: 0 },
  { n: 9, walls: [10, 10], depth: 3, slip: 0 },
];

export type Move = { to: number } | { wall: 1 | 2; at: number };
export interface State {
  n: number;
  /** Squares you and the rival stand on. You run to row 0, the rival to the last row. */
  pos: [number, number];
  left: [number, number];
  /** Blocked sides of each square: 1 up, 2 right, 4 down, 8 left. */
  shut: Uint8Array;
  /** (n-1)² crossings: 1 flat wall, 2 upright. */
  walls: Uint8Array;
  turn: 0 | 1;
  moves: number;
  winner: 0 | 1 | null;
  lv: Level;
  rng: () => number;
}

const DIRS = [0, 1, 2, 3];
const step = (n: number, c: number, d: number) => (d === 0 ? c - n : d === 1 ? c + 1 : d === 2 ? c + n : c - 1);

/** The squares a wall touches, as [square, side] pairs. */
function edges(n: number, wall: number, at: number): [number, number][] {
  const x = at % (n - 1);
  const y = (at - x) / (n - 1);
  const c = y * n + x;
  return wall === 1 ? [[c, 4], [c + 1, 4], [c + n, 1], [c + n + 1, 1]] : [[c, 2], [c + n, 2], [c + 1, 8], [c + n + 1, 8]];
}
const put = (s: State, wall: 1 | 2, at: number) => {
  s.walls[at] = wall;
  for (const [c, b] of edges(s.n, wall, at)) s.shut[c]! |= b;
};
const lift = (s: State, wall: 1 | 2, at: number) => {
  s.walls[at] = 0;
  for (const [c, b] of edges(s.n, wall, at)) s.shut[c]! &= ~b;
};

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const { n } = lv;
  const shut = new Uint8Array(n * n);
  for (let i = 0; i < n; i++) {
    shut[i]! |= 1;
    shut[n * n - 1 - i]! |= 4;
    shut[i * n]! |= 8;
    shut[i * n + n - 1]! |= 2;
  }
  const mid = (n - 1) / 2;
  const s: State = { n, pos: [n * (n - 1) + mid, mid], left: [...lv.walls], shut, walls: new Uint8Array((n - 1) ** 2), turn: 0, moves: 0, winner: null, lv, rng: createRng(seed * 77 + level) };
  for (const w of lv.set?.split(' ') ?? []) put(s, w[0] === 'h' ? 1 : 2, Number(w[2]) * (n - 1) + Number(w[1]));
  return s;
}

/** Steps from every square to a player's goal row. */
export function distances(s: State, who: 0 | 1): Int8Array {
  const { n } = s;
  const d = new Int8Array(n * n).fill(-1);
  const q: number[] = [];
  for (let i = 0; i < n; i++) {
    const c = who === 0 ? i : n * n - 1 - i;
    d[c] = 0;
    q.push(c);
  }
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    for (const k of DIRS) if (!(s.shut[c]! & (1 << k))) {
      const t = step(n, c, k);
      if (d[t] === -1) {
        d[t] = d[c]! + 1;
        q.push(t);
      }
    }
  }
  return d;
}
export const away = (s: State, who: 0 | 1) => distances(s, who)[s.pos[who]]!;

/** Squares a player may move to, with jumps over the other pawn. */
export function steps(s: State, who: 0 | 1 = s.turn): number[] {
  const me = s.pos[who];
  const foe = s.pos[1 - who]!;
  const out: number[] = [];
  for (const k of DIRS) {
    if (s.shut[me]! & (1 << k)) continue;
    const t = step(s.n, me, k);
    if (t !== foe) out.push(t);
    else if (!(s.shut[t]! & (1 << k))) out.push(step(s.n, t, k));
    else for (const j of [(k + 1) % 4, (k + 3) % 4]) if (!(s.shut[t]! & (1 << j))) out.push(step(s.n, t, j));
  }
  return out;
}

export function canWall(s: State, wall: 1 | 2, at: number, who: 0 | 1 = s.turn): boolean {
  if (s.left[who] < 1 || s.walls[at]) return false;
  const m = s.n - 1;
  const x = at % m;
  const y = (at - x) / m;
  if (wall === 1 ? (x > 0 && s.walls[at - 1] === 1) || (x < m - 1 && s.walls[at + 1] === 1) : (y > 0 && s.walls[at - m] === 2) || (y < m - 1 && s.walls[at + m] === 2)) return false;
  put(s, wall, at);
  const ok = away(s, 0) >= 0 && away(s, 1) >= 0;
  lift(s, wall, at);
  return ok;
}

export function play(s: State, m: Move): boolean {
  if (s.winner !== null) return false;
  if ('to' in m) {
    if (!steps(s).includes(m.to)) return false;
    s.pos[s.turn] = m.to;
    if (s.turn === 0 ? m.to < s.n : m.to >= s.n * (s.n - 1)) s.winner = s.turn;
  } else {
    if (!canWall(s, m.wall, m.at)) return false;
    put(s, m.wall, m.at);
    s.left[s.turn]--;
  }
  s.turn = s.turn ? 0 : 1;
  s.moves++;
  // A race that never ends goes to whoever is closer.
  if (s.moves >= 200 && s.winner === null) s.winner = away(s, 0) < away(s, 1) ? 0 : 1;
  return true;
}

/** Walls worth thinking about: those that cut the other player's shortest path. */
function cuts(s: State, foe: 0 | 1): Move[] {
  const { n } = s;
  const d = distances(s, foe);
  const out: Move[] = [];
  let c = s.pos[foe];
  for (let g = 0; d[c]! > 0 && g < 12; g++) {
    const k = DIRS.find((j) => !(s.shut[c]! & (1 << j)) && d[step(n, c, j)]! === d[c]! - 1)!;
    const t = step(n, c, k);
    const a = Math.min(c, t);
    const x = a % n;
    const y = (a - x) / n;
    const flat = k % 2 === 0;
    for (const o of [0, -1]) {
      const wx = flat ? x + o : x;
      const wy = flat ? y : y + o;
      if (wx < 0 || wy < 0 || wx > n - 2 || wy > n - 2) continue;
      out.push({ wall: flat ? 1 : 2, at: wy * (n - 1) + wx });
    }
    c = t;
  }
  return out;
}

const value = (s: State, me: 0 | 1) => {
  const foe = me ? 0 : 1;
  const a = away(s, me);
  const b = away(s, foe);
  if (a === 0) return 1000;
  if (b === 0) return -1000;
  return (b - a) * 10 + (s.left[me] - s.left[foe]) * 3.5 + (s.turn === me ? 5 : 0);
};

function search(s: State, depth: number, alpha: number, beta: number): number {
  const me = s.turn;
  const foe = me ? 0 : 1;
  if (depth === 0 || away(s, foe) === 0) return value(s, me) - depth;
  for (const m of options(s)) {
    const v = attempt(s, m, () => -search(s, depth - 1, -beta, -alpha));
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return alpha;
}
function options(s: State): Move[] {
  const d = distances(s, s.turn);
  const walk: Move[] = steps(s).sort((a, b) => d[a]! - d[b]!).map((to) => ({ to }));
  return s.left[s.turn] ? [...walk, ...cuts(s, s.turn ? 0 : 1).filter((m) => 'wall' in m && canWall(s, m.wall, m.at))] : walk;
}
/** Make a move, ask something, and take it back. */
function attempt(s: State, m: Move, ask: () => number): number {
  const me = s.turn;
  const was = s.pos[me];
  if ('to' in m) s.pos[me] = m.to;
  else {
    put(s, m.wall, m.at);
    s.left[me]--;
  }
  s.turn = me ? 0 : 1;
  const v = ask();
  s.turn = me;
  if ('to' in m) s.pos[me] = was;
  else {
    lift(s, m.wall, m.at);
    s.left[me]++;
  }
  return v;
}

/** The best move found by looking `depth` moves ahead, with a small shuffle among equals. */
export function think(s: State, depth: number, slip = 0): Move {
  const all = options(s);
  if (s.rng() < slip) return all[Math.floor(s.rng() * Math.min(all.length, 5))]!;
  let best = all[0]!;
  let top = -Infinity;
  for (const m of all) {
    const v = attempt(s, m, () => -search(s, depth - 1, -Infinity, Infinity)) + s.rng() * 1.5;
    if (v > top) {
      top = v;
      best = m;
    }
  }
  return best;
}

/** Stars: how far the rival still had to go. */
export const starsFor = (s: State) => Math.min(3, Math.max(1, Math.ceil(away(s, 1) / 2)));
