import { createRng } from '../shared/math';

/** Go on small boards, with a computer that plays games out in its head. */
export interface Level {
  n: 5 | 7 | 9;
  /** Capture game: first to take this many stones. 0: the full game, counted by area. */
  take: number;
  /** Black stones you start with. */
  head: number;
  /** Points White gets for going second. */
  komi: number;
  /** Games White imagines for each move. */
  reads: number;
}
export const LEVELS: Level[] = [
  { n: 5, take: 1, head: 0, komi: 0, reads: 12 },
  { n: 7, take: 1, head: 0, komi: 0, reads: 40 },
  { n: 7, take: 3, head: 0, komi: 0, reads: 60 },
  { n: 7, take: 5, head: 0, komi: 0, reads: 150 },
  { n: 5, take: 0, head: 0, komi: 0.5, reads: 60 },
  { n: 7, take: 0, head: 2, komi: 0.5, reads: 80 },
  { n: 7, take: 0, head: 0, komi: 0.5, reads: 120 },
  { n: 7, take: 0, head: 0, komi: 3.5, reads: 220 },
  { n: 9, take: 0, head: 3, komi: 0.5, reads: 150 },
  { n: 9, take: 0, head: 2, komi: 0.5, reads: 250 },
  { n: 9, take: 0, head: 0, komi: 2.5, reads: 350 },
  { n: 9, take: 0, head: 0, komi: 6.5, reads: 600 },
];
export const PASS = -1;

export interface Board {
  n: number;
  /** 0 empty, 1 black (you), 2 white. */
  b: Uint8Array;
  turn: 1 | 2;
  /** Where a stone may not be taken straight back, or -1. */
  ko: number;
  passes: number;
  /** Stones taken by black and by white. */
  took: [number, number];
  moves: number;
}
export interface State extends Board {
  lv: Level;
  last: number;
  over: boolean;
  /** Final count for black and white, with komi. */
  score: [number, number] | null;
  /** Who owns each point at the end. */
  own: Uint8Array | null;
  rng: () => number;
}

const NEAR = new Map<number, number[][]>();
function near(n: number): number[][] {
  let t = NEAR.get(n);
  if (!t) {
    t = Array.from({ length: n * n }, (_, c) => [c % n > 0 ? c - 1 : -1, c % n < n - 1 ? c + 1 : -1, c - n, c + n < n * n ? c + n : -1].filter((x) => x >= 0));
    NEAR.set(n, t);
  }
  return t;
}
const HEADS: Record<number, number[]> = { 7: [16, 32], 9: [24, 56, 60] };

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const b = new Uint8Array(lv.n * lv.n);
  for (let i = 0; i < lv.head; i++) b[HEADS[lv.n]![i]!] = 1;
  return { n: lv.n, b, turn: lv.head ? 2 : 1, ko: -1, passes: 0, took: [0, 0], moves: 0, lv, last: -2, over: false, score: null, own: null, rng: createRng(seed * 59 + level) };
}

const stack = new Int32Array(81);
let mark = new Int32Array(81);
let stamp = 0;
/** The group at `c`, left in `stack`; returns its size, or 0 if it has a free point. */
function caught(s: Board, c: number): number {
  const adj = near(s.n);
  const col = s.b[c];
  if (++stamp > 2e9) {
    mark = new Int32Array(81);
    stamp = 1;
  }
  let k = 1;
  stack[0] = c;
  mark[c] = stamp;
  for (let i = 0; i < k; i++) for (const t of adj[stack[i]!]!) {
    if (s.b[t] === 0) return 0;
    if (s.b[t] === col && mark[t] !== stamp) {
      mark[t] = stamp;
      stack[k++] = t;
    }
  }
  return k;
}
/** Play without asking whether it is sensible; false (and nothing changed) if it is against the rules. */
export function put(s: Board, c: number): boolean {
  const me = s.turn;
  if (c === PASS) {
    s.passes++;
    s.ko = -1;
  } else {
    if (s.b[c] || c === s.ko) return false;
    const foe = 3 - me;
    s.b[c] = me;
    let took = 0;
    let at = -1;
    for (const t of near(s.n)[c]!) if (s.b[t] === foe) {
      const k = caught(s, t);
      for (let i = 0; i < k; i++) s.b[(at = stack[i]!)] = 0;
      took += k;
    }
    const own = took ? 0 : caught(s, c);
    if (own) {
      s.b[c] = 0;
      return false;
    }
    s.ko = -1;
    if (took === 1 && near(s.n)[c]!.every((t) => t === at || s.b[t] === foe)) s.ko = at;
    s.took[me - 1]! += took;
    s.passes = 0;
  }
  s.turn = (3 - me) as 1 | 2;
  s.moves++;
  return true;
}
export function legal(s: Board, c: number): boolean {
  return !s.b[c] && put(clone(s), c);
}
const clone = (s: Board): Board => ({ n: s.n, b: s.b.slice(), turn: s.turn, ko: s.ko, passes: s.passes, took: [s.took[0], s.took[1]], moves: s.moves });

/** A point wholly inside one's own stones: filling it is nearly always wrong. */
function eye(s: Board, c: number, who: number): boolean {
  for (const t of near(s.n)[c]!) if (s.b[t] !== who) return false;
  const x = c % s.n;
  const y = (c - x) / s.n;
  let bad = 0;
  let side = 0;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const a = x + dx;
    const b = y + dy;
    if (a < 0 || b < 0 || a >= s.n || b >= s.n) side = 1;
    else if (s.b[b * s.n + a] === 3 - who) bad++;
  }
  return bad + side < 2;
}

/** Who holds each point: stones, and empty areas that touch one colour only. */
export function area(s: Board): Uint8Array {
  const own = s.b.slice();
  const seen = new Uint8Array(own.length);
  for (let c = 0; c < own.length; c++) {
    if (s.b[c] || seen[c]) continue;
    const q = [c];
    seen[c] = 1;
    let touch = 0;
    for (let i = 0; i < q.length; i++) for (const t of near(s.n)[q[i]!]!) {
      if (s.b[t]) touch |= s.b[t]!;
      else if (!seen[t]) {
        seen[t] = 1;
        q.push(t);
      }
    }
    if (touch === 1 || touch === 2) for (const t of q) own[t] = touch;
  }
  return own;
}

const free = new Int32Array(81);
/** Play quick random moves to the end. Returns the winner; notes who played where first. */
function playout(s: Board, lv: Level, rng: () => number, first?: Uint8Array, own?: Float32Array): 1 | 2 {
  const cap = s.n * s.n * 2 + 20;
  while (s.moves < 1000 && s.passes < 2) {
    if (lv.take && (s.took[0] >= lv.take || s.took[1] >= lv.take)) break;
    let k = 0;
    for (let c = 0; c < s.b.length; c++) if (!s.b[c]) free[k++] = c;
    const me = s.turn;
    let done = false;
    while (k > 0) {
      const i = Math.floor(rng() * k);
      const c = free[i]!;
      free[i] = free[--k]!;
      if (eye(s, c, me)) continue;
      if (put(s, c)) {
        if (first && !first[c]) first[c] = me;
        done = true;
        break;
      }
    }
    if (!done) put(s, PASS);
    if (s.moves > 900 || s.moves > cap * 3) break;
  }
  if (lv.take) return s.took[0] >= lv.take ? 1 : s.took[1] >= lv.take ? 2 : s.took[0] > s.took[1] ? 1 : 2;
  const a = area(s);
  let d = -lv.komi;
  for (let c = 0; c < a.length; c++) {
    if (a[c] === 1) d++;
    else if (a[c] === 2) d--;
    if (own && a[c]) own[c]! += a[c] === 1 ? 1 : -1;
  }
  return d > 0 ? 1 : 2;
}

interface Node {
  move: number;
  kids: Node[] | null;
  wins: number;
  n: number;
  /** Wins and games in which this point was played first by the same side, at any time. */
  rw: number;
  rn: number;
}
const node = (move: number): Node => ({ move, kids: null, wins: 0, n: 0, rw: 0, rn: 0 });

/** Thinks a little at a time, so the page never stalls. */
export function thinker(s: State, reads: number) {
  const root = node(-9);
  let done = 0;
  const run = () => {
    const b = clone(s);
    const path = [root];
    let at = root;
    const played: [number, number][] = [];
    while (b.passes < 2 && !(s.lv.take && Math.max(...b.took) >= s.lv.take)) {
      if (!at.kids) {
        if (at.n < 2 && at !== root) break;
        at.kids = [];
        for (let c = 0; c < b.b.length; c++) if (!b.b[c] && !eye(b, c, b.turn) && legal(b, c)) {
          const k = node(c);
          // A gentle nudge away from the edge early on.
          const x = c % b.n;
          const y = (c - x) / b.n;
          k.rn = 4;
          k.rw = Math.min(x, y, b.n - 1 - x, b.n - 1 - y) === 0 && b.moves < b.n * 2 ? 1 : 2;
          at.kids.push(k);
        }
        // In a capture game passing is never a plan.
        if (!s.lv.take || !at.kids.length) at.kids.push(node(PASS));
      }
      let best = at.kids[0]!;
      let top = -1;
      for (const k of at.kids) {
        const beta = Math.sqrt(300 / (3 * k.n + 300));
        const q = k.n ? k.wins / k.n : 0.5;
        const r = k.rn ? k.rw / k.rn : 0.5;
        const v = (1 - beta) * q + beta * r + 0.25 * Math.sqrt(Math.log(at.n + 2) / (k.n + 1)) + s.rng() * 1e-4 - (k.move === PASS ? 0.12 : 0);
        if (v > top) {
          top = v;
          best = k;
        }
      }
      played.push([best.move, b.turn]);
      put(b, best.move);
      at = best;
      path.push(at);
    }
    const first = new Uint8Array(s.b.length);
    for (const [c, who] of played) if (c >= 0 && !first[c]) first[c] = who;
    const won = playout(b, s.lv, s.rng, first);
    let who = s.turn as number;
    for (let i = 0; i < path.length; i++) {
      const p = path[i]!;
      p.n++;
      if (i && won === 3 - who) p.wins++;
      for (const k of p.kids ?? []) if (k.move >= 0 && first[k.move] === who) {
        k.rn++;
        if (won === who) k.rw++;
      }
      who = 3 - who;
    }
    done++;
  };
  return {
    /** Work for up to `ms`; returns the chosen move once every game is played. */
    work(ms: number): number | null {
      const end = performance.now() + ms;
      while (done < reads) {
        run();
        if (performance.now() > end) return done < reads ? null : this.best();
      }
      return this.best();
    },
    best(): number {
      const k = (root.kids ?? []).reduce((a, b) => (b.n > a.n ? b : a), node(PASS));
      return k.n ? k.move : PASS;
    },
  };
}
export const think = (s: State, reads: number): number => thinker(s, reads).work(1e9)!;

/** A move by whoever's turn it is, then the end of the game if this was it. */
export function play(s: State, c: number): boolean {
  if (s.over || !put(s, c)) return false;
  s.last = c;
  if (s.lv.take) s.over = s.took[0] >= s.lv.take || s.took[1] >= s.lv.take || s.passes >= 2;
  else if (s.passes >= 2 || s.moves > s.n * s.n * 3) {
    s.over = true;
    count(s);
  }
  return true;
}
/** Work out dead stones by playing on many times, then count stones and surrounded points. */
function count(s: State): void {
  const own = new Float32Array(s.b.length);
  const rng = createRng(s.moves * 31 + 7);
  for (let i = 0; i < 120; i++) {
    const b = clone(s);
    b.passes = 0;
    b.moves = 0;
    playout(b, s.lv, rng, undefined, own);
  }
  const clean = clone(s);
  for (let c = 0; c < own.length; c++) if (s.b[c] && (s.b[c] === 1 ? own[c]! < -50 : own[c]! > 50)) clean.b[c] = 0;
  s.own = area(clean);
  let b = 0;
  let w = s.lv.komi;
  for (const o of s.own) {
    if (o === 1) b++;
    else if (o === 2) w++;
  }
  s.score = [b, w];
}
export function winner(s: State): 1 | 2 | null {
  if (!s.over) return null;
  if (s.lv.take) return s.took[0] >= s.lv.take ? 1 : 2;
  return s.score![0] > s.score![1] ? 1 : 2;
}
export function starsFor(s: State): number {
  if (s.lv.take) return s.took[1] === 0 ? 3 : s.took[1] < s.lv.take / 2 ? 2 : 1;
  const d = s.score![0] - s.score![1];
  return d >= s.n * 1.5 ? 3 : d >= s.n * 0.5 ? 2 : 1;
}
