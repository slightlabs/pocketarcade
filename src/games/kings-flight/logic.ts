import { createRng } from '../shared/math';

/** An old Norse siege game: a king breaks out while a larger army closes in. */
export interface Level {
  board: 'small' | 'wide' | 'long';
  /** Which side you lead. */
  side: 'king' | 'siege';
  depth: number;
  slip: number;
  /** Your moves; run out and the other side holds. */
  limit: number;
}
export const LEVELS: Level[] = [
  { board: 'small', side: 'king', depth: 1, slip: 0.4, limit: 30 },
  { board: 'small', side: 'siege', depth: 1, slip: 0.5, limit: 30 },
  { board: 'small', side: 'king', depth: 1, slip: 0.1, limit: 30 },
  { board: 'small', side: 'siege', depth: 1, slip: 0.2, limit: 30 },
  { board: 'wide', side: 'king', depth: 1, slip: 0.15, limit: 35 },
  { board: 'wide', side: 'siege', depth: 1, slip: 0.3, limit: 40 },
  { board: 'small', side: 'king', depth: 2, slip: 0.1, limit: 30 },
  { board: 'small', side: 'siege', depth: 2, slip: 0.1, limit: 35 },
  { board: 'long', side: 'king', depth: 2, slip: 0.15, limit: 40 },
  { board: 'long', side: 'siege', depth: 1, slip: 0.1, limit: 45 },
  { board: 'wide', side: 'king', depth: 2, slip: 0, limit: 40 },
  { board: 'wide', side: 'siege', depth: 2, slip: 0.05, limit: 45 },
];
/** a: attacker, d: defender, K: king. The king starts on the throne in the middle. */
export const BOARDS = {
  small: ['...a...', '...a...', '...d...', 'aadKdaa', '...d...', '...a...', '...a...'],
  wide: ['...aaa...', '....a....', '....d....', 'a...d...a', 'aaddKddaa', 'a...d...a', '....d....', '....a....', '...aaa...'],
  long: ['a..aaa..a', '.........', '...ddd...', 'a..d.d..a', 'a..dKd..a', 'a..d.d..a', '...ddd...', '.........', 'a..aaa..a'],
};
export const NONE = 0;
export const ATT = 1;
export const DEF = 2;
export const KING = 3;
export interface Move {
  from: number;
  to: number;
}
export interface State {
  n: number;
  b: Uint8Array;
  /** ATT or DEF: whose turn it is. Attackers start. */
  turn: 1 | 2;
  you: 1 | 2;
  moves: number;
  winner: 1 | 2 | null;
  last: Move | null;
  lv: Level;
  rng: () => number;
}
const side = (p: number) => (p === KING ? DEF : p);
export const corner = (n: number, c: number) => c === 0 || c === n - 1 || c === n * n - n || c === n * n - 1;
export const throne = (n: number) => (n * n - 1) / 2;

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const rows = BOARDS[lv.board];
  const b = Uint8Array.from(rows.join('').split('').map((c) => '.adK'.indexOf(c)));
  return { n: rows.length, b, turn: ATT, you: lv.side === 'king' ? DEF : ATT, moves: 0, winner: null, last: null, lv, rng: createRng(seed * 131 + level) };
}

function ray(n: number, c: number, d: number): number {
  const x = c % n;
  if (d === 0) return c >= n ? c - n : -1;
  if (d === 1) return x < n - 1 ? c + 1 : -1;
  if (d === 2) return c < n * n - n ? c + n : -1;
  return x > 0 ? c - 1 : -1;
}
/** Pieces slide like a rook. Only the king may rest on the throne or a corner. */
export function targets(s: State, from: number): number[] {
  const out: number[] = [];
  const king = s.b[from] === KING;
  for (let d = 0; d < 4; d++) for (let t = ray(s.n, from, d); t >= 0 && !s.b[t]; t = ray(s.n, t, d)) if (king || (!corner(s.n, t) && t !== throne(s.n))) out.push(t);
  return out;
}
export function allMoves(s: State): Move[] {
  const out: Move[] = [];
  for (let c = 0; c < s.b.length; c++) if (s.b[c] && side(s.b[c]!) === s.turn) for (const to of targets(s, c)) out.push({ from: c, to });
  return out;
}

/** Move and remove what is caught; returns the squares emptied. Sets the winner if the king falls or escapes. */
function apply(s: State, m: Move): number[] {
  const { n, b } = s;
  const piece = b[m.from]!;
  const me = side(piece);
  const mid = throne(n);
  b[m.from] = NONE;
  b[m.to] = piece;
  const gone: number[] = [];
  for (let d = 0; d < 4; d++) {
    const v = ray(n, m.to, d);
    if (v < 0 || !b[v] || side(b[v]!) === me) continue;
    const far = ray(n, v, d);
    const hostile = (c: number) => c >= 0 && ((b[c] !== NONE && side(b[c]!) === me) || (b[c] === NONE && (corner(n, c) || c === mid)));
    if (b[v] === KING) {
      const near = v === mid || [0, 1, 2, 3].some((k) => ray(n, v, k) === mid);
      const caught = near ? [0, 1, 2, 3].every((k) => hostile(ray(n, v, k))) : hostile(far);
      if (caught) s.winner = ATT;
    } else if (hostile(far)) {
      gone.push(v);
      b[v] = NONE;
    }
  }
  if (piece === KING && corner(n, m.to)) s.winner = DEF;
  return gone;
}

export function play(s: State, m: Move): boolean {
  if (s.winner || side(s.b[m.from] ?? 0) !== s.turn || !targets(s, m.from).includes(m.to)) return false;
  apply(s, m);
  s.last = m;
  if (s.turn === s.you) s.moves++;
  s.turn = s.turn === ATT ? DEF : ATT;
  if (!s.winner && !allMoves(s).length) s.winner = s.turn === ATT ? DEF : ATT;
  if (!s.winner && s.moves >= s.lv.limit && s.turn === s.you) s.winner = s.you === ATT ? DEF : ATT;
  return true;
}

/** How good things look for the king. */
function value(s: State): number {
  const { n, b } = s;
  if (s.winner) return s.winner === DEF ? 10000 : -10000;
  let v = 0;
  let k = 0;
  for (let c = 0; c < b.length; c++) {
    if (b[c] === ATT) v -= 10;
    else if (b[c] === DEF) v += 17;
    else if (b[c] === KING) k = c;
  }
  // How many slides the king needs to reach a corner.
  const seen = new Int8Array(n * n).fill(-1);
  seen[k] = 0;
  const q = [k];
  let best = 9;
  for (let i = 0; i < q.length && best === 9; i++) {
    const c = q[i]!;
    if (seen[c]! >= 4) break;
    for (let d = 0; d < 4 && best === 9; d++) for (let t = ray(n, c, d); t >= 0 && !b[t]; t = ray(n, t, d)) if (seen[t] === -1) {
      seen[t] = seen[c]! + 1;
      q.push(t);
      if (corner(n, t)) {
        best = seen[t]!;
        break;
      }
    }
  }
  v += [0, 120, 45, 22, 8][best] ?? -15;
  let walls = 0;
  for (let d = 0; d < 4; d++) {
    const t = ray(n, k, d);
    if (t < 0 || b[t] === ATT) walls++;
  }
  return v - walls * walls * 4;
}

function search(s: State, depth: number, alpha: number, beta: number): number {
  const sign = s.turn === DEF ? 1 : -1;
  if (s.winner || depth === 0) return sign * value(s) + (s.winner ? sign * (s.winner === DEF ? depth : -depth) : 0);
  const all = allMoves(s);
  if (!all.length) return -9000;
  for (const m of all) {
    const v = tryMove(s, m, () => -search(s, depth - 1, -beta, -alpha));
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return alpha;
}
function tryMove(s: State, m: Move, ask: () => number): number {
  const piece = s.b[m.from]!;
  const foe = s.turn === ATT ? DEF : ATT;
  const me = s.turn;
  const gone = apply(s, m);
  s.turn = foe;
  const v = ask();
  s.turn = me;
  s.winner = null;
  s.b[m.to] = NONE;
  s.b[m.from] = piece;
  for (const c of gone) s.b[c] = foe;
  return v;
}

export function think(s: State, depth: number, slip = 0): Move {
  const all = allMoves(s);
  const careless = s.rng() < slip;
  let best = all[0]!;
  let top = -Infinity;
  // Look at the moves that seem best first, so the rest can be cut short.
  const order = all.map((m) => ({ m, v: tryMove(s, m, () => -search(s, 0, -Infinity, Infinity)) })).sort((a, b) => b.v - a.v);
  for (const { m, v: quick } of order) {
    let v = depth > 1 ? tryMove(s, m, () => -search(s, depth - 1, -Infinity, 3 - top)) : quick;
    v += s.rng() * (careless ? 60 : 3);
    if (s.last && m.to === s.last.from && m.from === s.last.to) v -= 8;
    if (v > top) {
      top = v;
      best = m;
    }
  }
  return best;
}

/** Stars: how quickly it was done. */
export const starsFor = (s: State) => (s.moves <= s.lv.limit * 0.4 ? 3 : s.moves <= s.lv.limit * 0.7 ? 2 : 1);
