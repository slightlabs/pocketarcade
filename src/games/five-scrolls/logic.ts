import { createRng } from '../shared/math';

/** A duel where the moves themselves change hands: use a scroll, and your rival gets it next. */
export const N = 5;
/** Each scroll: steps as [right, forward]. */
export const SCROLLS: [number, number][][] = [
  [[0, 1], [0, -1], [-1, -1], [1, -1]],
  [[0, 2], [-1, 1], [1, 1]],
  [[-1, 2], [1, 2], [0, 1]],
  [[0, 1], [-2, -1], [2, -1]],
  [[-1, 0], [1, 0], [0, 1], [0, -1]],
  [[1, 2], [2, -1], [-1, -2], [-2, 1]],
  [[-2, 1], [2, 1], [-1, 0], [1, 0]],
  [[-1, 1], [0, 1], [1, 0]],
  [[1, 1], [0, 1], [-1, 0]],
  [[0, 2], [1, 0], [-1, -1]],
  [[0, 2], [-1, -1], [1, -1]],
  [[-1, 2], [1, 1], [-1, -1]],
  [[1, 2], [-1, 1], [1, -1]],
  [[0, 1], [0, -2], [-2, -1], [2, -1]],
  [[-1, 2], [1, 2], [0, -1]],
  [[0, 1], [0, 2], [-1, -1], [1, -1]],
];
export interface Level {
  depth: number;
  /** Chance that the rival plays a careless move. */
  slip: number;
  /** Squares blocked by pillars. */
  walls: number[];
  /** Pupils beside each master. */
  pupils: number;
  /** Extra start: the rival moves first. */
  second: boolean;
}
export const LEVELS: Level[] = [
  { depth: 1, slip: 0.5, walls: [], pupils: 4, second: false },
  { depth: 2, slip: 0.4, walls: [], pupils: 4, second: false },
  { depth: 2, slip: 0.25, walls: [12], pupils: 4, second: false },
  { depth: 2, slip: 0.15, walls: [], pupils: 2, second: false },
  { depth: 3, slip: 0.2, walls: [], pupils: 4, second: true },
  { depth: 3, slip: 0.15, walls: [11, 13], pupils: 4, second: false },
  { depth: 3, slip: 0.1, walls: [], pupils: 4, second: true },
  { depth: 3, slip: 0.06, walls: [10, 14], pupils: 2, second: false },
  { depth: 4, slip: 0.1, walls: [], pupils: 4, second: false },
  { depth: 4, slip: 0.06, walls: [12], pupils: 4, second: true },
  { depth: 4, slip: 0.03, walls: [7, 17], pupils: 4, second: false },
  { depth: 4, slip: 0.02, walls: [], pupils: 4, second: true },
];
export interface Move {
  card: number;
  from: number;
  to: number;
}
export interface State {
  /** 1 pupil, 2 master; below zero for the rival; 9 a pillar. */
  board: number[];
  /** Scrolls held: yours, the rival's. */
  hands: [number[], number[]];
  spare: number;
  turn: 0 | 1;
  ply: number;
  last: Move | null;
  winner: number;
  how: 'master' | 'gate' | 'draw' | null;
  lv: Level;
  rng: () => number;
}
export const GATES = [22, 2];
/** A long quiet duel is a draw, which counts as not won. */
export const LIMIT = 80;
export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(seed * 227 + level * 13);
  const deck = SCROLLS.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const board = Array<number>(25).fill(0);
  const files = lv.pupils === 4 ? [0, 1, 3, 4] : [1, 3];
  for (const f of files) {
    board[20 + f] = 1;
    board[f] = -1;
  }
  board[GATES[0]!] = 2;
  board[GATES[1]!] = -2;
  for (const w of lv.walls) board[w] = 9;
  return { board, hands: [deck.slice(0, 2), deck.slice(2, 4)], spare: deck[4]!, turn: lv.second ? 1 : 0, ply: 0, last: null, winner: -1, how: null, lv, rng };
}
export function targets(s: State, from: number, card: number): number[] {
  const side = s.turn ? -1 : 1;
  return SCROLLS[card]!.flatMap(([dx, dy]) => {
    const x = (from % N) + dx * side;
    const y = Math.floor(from / N) - dy * side;
    const to = y * N + x;
    if (x < 0 || x >= N || y < 0 || y >= N || s.board[to] === 9 || s.board[to]! * side > 0) return [];
    return [to];
  });
}
export function moves(s: State): Move[] {
  const side = s.turn ? -1 : 1;
  const out: Move[] = [];
  for (const card of s.hands[s.turn]) s.board.forEach((v, from) => {
    if (v !== 9 && v * side > 0) for (const to of targets(s, from, card)) out.push({ card, from, to });
  });
  return out;
}
/** Make a move without checking it. With no move at all, `from` is -1 and only the scroll changes hands. */
function put(s: State, m: Move): State {
  const t: State = { ...s, board: [...s.board], hands: [[...s.hands[0]], [...s.hands[1]]], last: m };
  if (m.from >= 0) {
    const took = t.board[m.to]!;
    const piece = t.board[m.from]!;
    t.board[m.to] = piece;
    t.board[m.from] = 0;
    if (Math.abs(took) === 2) {
      t.winner = s.turn;
      t.how = 'master';
    } else if (Math.abs(piece) === 2 && m.to === GATES[1 - s.turn]) {
      t.winner = s.turn;
      t.how = 'gate';
    }
  }
  t.hands[s.turn] = t.hands[s.turn].map((c) => (c === m.card ? s.spare : c));
  t.spare = m.card;
  t.turn = s.turn ? 0 : 1;
  t.ply++;
  if (t.winner < 0 && t.ply >= LIMIT) {
    t.winner = 2;
    t.how = 'draw';
  }
  return t;
}
export function play(s: State, m: Move): boolean {
  if (s.winner >= 0) return false;
  const all = moves(s);
  if (all.length ? !all.some((o) => o.card === m.card && o.from === m.from && o.to === m.to) : m.from !== -1 || !s.hands[s.turn].includes(m.card)) return false;
  Object.assign(s, put(s, m));
  return true;
}
function value(s: State): number {
  let v = 0;
  s.board.forEach((p, i) => {
    if (!p || p === 9) return;
    const side = p > 0 ? 1 : -1;
    const mid = 2 - Math.abs((i % N) - 2) * 0.5 - Math.abs(Math.floor(i / N) - 2) * 0.5;
    if (Math.abs(p) === 1) v += side * (10 + mid);
    else v -= side * (Math.abs((i % N) - (GATES[p > 0 ? 1 : 0]! % N)) + Math.abs(Math.floor(i / N) - Math.floor(GATES[p > 0 ? 1 : 0]! / N))) * 0.6;
  });
  return s.turn ? -v : v;
}
function search(s: State, depth: number, a: number, b: number): number {
  if (s.winner === 2) return 0;
  if (s.winner >= 0) return -1000 - depth;
  if (!depth) return value(s);
  const all = moves(s);
  if (!all.length) return Math.max(...s.hands[s.turn].map((card) => -search(put(s, { card, from: -1, to: -1 }), depth - 1, -b, -a)));
  all.sort((p, q) => Math.abs(s.board[q.to]!) - Math.abs(s.board[p.to]!));
  let best = -Infinity;
  for (const m of all) {
    best = Math.max(best, -search(put(s, m), depth - 1, -b, -Math.max(a, best)));
    if (best >= b) break;
  }
  return best;
}
export function think(s: State, depth: number, slip = 0): Move {
  const all = moves(s);
  const list = all.length ? all : s.hands[s.turn].map((card): Move => ({ card, from: -1, to: -1 }));
  if (s.rng() < slip) return list[Math.floor(s.rng() * list.length)]!;
  let best = list[0]!;
  let top = -Infinity;
  for (const m of list) {
    const v = -search(put(s, m), depth - 1, -Infinity, -top + 0.5) + s.rng() * 0.4;
    if (v > top) {
      top = v;
      best = m;
    }
  }
  return best;
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (s.winner < 0) return null;
  const left = s.board.filter((p) => p === 1).length;
  return { won: s.winner === 0, stars: s.winner ? 0 : left >= s.lv.pupils * 0.75 ? 3 : left >= s.lv.pupils * 0.5 ? 2 : 1 };
}
