/**
 * Chess rules (public domain) and a small searching opponent.
 *
 * - Full moves: castling (not out of, through or into check), en passant,
 *   promotion to any piece, check, checkmate and stalemate.
 * - Draws: stalemate, fifty moves each without a capture or pawn move, the
 *   same position three times, or too little material to mate.
 * - Squares are 0–63 from a8 (top left, Black's side) to h1.
 * - Points for beating the computer: 200 / 400 / 800 by level, plus your
 *   material left (pawn 1, knight/bishop 3, rook 5, queen 9) × 10. A draw
 *   scores 50.
 */
import type { Difficulty } from '../shared/difficulty';

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;
/** Pieces are type | colour; colour 0 white, 8 black. */
export const WHITE = 0;
export const BLACK = 8;
export type Color = 0 | 8;

export const typeOf = (p: number) => p & 7;
export const colorOf = (p: number): Color => (p & 8) as Color;
export const enemy = (c: Color): Color => (c === WHITE ? BLACK : WHITE);

export const WIN_POINTS: Record<Difficulty, number> = { easy: 200, normal: 400, hard: 800 };
export const DRAW_POINTS = 50;
export const DEPTH: Record<Difficulty, number> = { easy: 1, normal: 2, hard: 3 };
export const VALUE = [0, 100, 320, 330, 500, 900, 0];

export interface Move {
  from: number;
  to: number;
  /** Promotion piece type. */
  promo?: number;
  /** The piece captured (incl. en passant), 0 if none. */
  captured: number;
  ep?: boolean;
  castle?: boolean;
}

export interface Position {
  cells: number[];
  turn: Color;
  /** Castling rights: 1 white short, 2 white long, 4 black short, 8 black long. */
  castling: number;
  /** En-passant target square or -1. */
  ep: number;
  /** Plies since the last capture or pawn move. */
  halfmove: number;
  /** Position keys seen, for repetition. */
  seen: Map<string, number>;
}

const BACK = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];

export function newPosition(): Position {
  const cells = new Array<number>(64).fill(0);
  for (let c = 0; c < 8; c++) {
    cells[c] = BACK[c]! | BLACK;
    cells[8 + c] = PAWN | BLACK;
    cells[48 + c] = PAWN | WHITE;
    cells[56 + c] = BACK[c]! | WHITE;
  }
  const p: Position = { cells, turn: WHITE, castling: 15, ep: -1, halfmove: 0, seen: new Map() };
  p.seen.set(key(p), 1);
  return p;
}

export const key = (p: Position) => `${p.cells.join(',')}|${p.turn}|${p.castling}|${p.ep}`;

export const clonePosition = (p: Position): Position => ({ ...p, cells: [...p.cells], seen: new Map(p.seen) });
/** A copy for looking ahead: shares the (unchanged) repetition history. */
const cloneLight = (p: Position): Position => ({ ...p, cells: [...p.cells] });

const row = (i: number) => i >> 3;
const col = (i: number) => i & 7;
const KN = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];
const KG = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];
const DIAG = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const ORTHO = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const at = (r: number, c: number) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1);

/** Is square `sq` attacked by any piece of colour `by`? */
export function attacked(cells: number[], sq: number, by: Color): boolean {
  const r = row(sq);
  const c = col(sq);
  // Pawns attack diagonally forward (white upwards).
  const pr = by === WHITE ? r + 1 : r - 1;
  for (const dc of [-1, 1]) {
    const s = at(pr, c + dc);
    if (s >= 0 && cells[s] === (PAWN | by)) return true;
  }
  for (const [dr, dc] of KN) {
    const s = at(r + dr!, c + dc!);
    if (s >= 0 && cells[s] === (KNIGHT | by)) return true;
  }
  for (const [dr, dc] of KG) {
    const s = at(r + dr!, c + dc!);
    if (s >= 0 && cells[s] === (KING | by)) return true;
  }
  for (const [dirs, kinds] of [
    [DIAG, [BISHOP, QUEEN]],
    [ORTHO, [ROOK, QUEEN]],
  ] as const) {
    for (const [dr, dc] of dirs) {
      let rr = r + dr!;
      let cc = c + dc!;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        const p = cells[rr * 8 + cc]!;
        if (p) {
          if (colorOf(p) === by && (kinds as readonly number[]).includes(typeOf(p))) return true;
          break;
        }
        rr += dr!;
        cc += dc!;
      }
    }
  }
  return false;
}

export const kingSquare = (cells: number[], c: Color) => cells.indexOf(KING | c);
export const inCheck = (p: Position, c: Color = p.turn) => attacked(p.cells, kingSquare(p.cells, c), enemy(c));

/** Moves that obey piece movement, ignoring whether the king is left in check. */
function pseudoMoves(p: Position, capturesOnly = false): Move[] {
  const out: Move[] = [];
  const me = p.turn;
  const cells = p.cells;
  const add = (from: number, to: number, extra: Partial<Move> = {}) => {
    const captured = extra.captured ?? cells[to]!;
    if (capturesOnly && !captured && !extra.promo) return;
    out.push({ from, to, captured, ...extra });
  };
  for (let i = 0; i < 64; i++) {
    const piece = cells[i]!;
    if (!piece || colorOf(piece) !== me) continue;
    const t = typeOf(piece);
    const r = row(i);
    const c = col(i);
    if (t === PAWN) {
      const dir = me === WHITE ? -1 : 1;
      const start = me === WHITE ? 6 : 1;
      const last = me === WHITE ? 0 : 7;
      const one = at(r + dir, c);
      const pawnTo = (to: number, captured = cells[to]!, ep = false) => {
        if (row(to) === last) for (const promo of [QUEEN, ROOK, BISHOP, KNIGHT]) add(i, to, { promo, captured });
        else add(i, to, { captured, ep });
      };
      if (one >= 0 && !cells[one]) {
        pawnTo(one, 0);
        const two = at(r + 2 * dir, c);
        if (r === start && !cells[two]) add(i, two, { captured: 0 });
      }
      for (const dc of [-1, 1]) {
        const s = at(r + dir, c + dc);
        if (s < 0) continue;
        if (cells[s] && colorOf(cells[s]!) !== me) pawnTo(s);
        else if (s === p.ep) pawnTo(s, PAWN | enemy(me), true);
      }
      continue;
    }
    if (t === KNIGHT || t === KING) {
      for (const [dr, dc] of t === KNIGHT ? KN : KG) {
        const s = at(r + dr!, c + dc!);
        if (s >= 0 && (!cells[s] || colorOf(cells[s]!) !== me)) add(i, s);
      }
      if (t === KING && !capturesOnly) {
        // Castling: king and rook unmoved (rights), squares between empty,
        // and the king never in or passing through check.
        const home = me === WHITE ? 60 : 4;
        const short = me === WHITE ? 1 : 4;
        const long = me === WHITE ? 2 : 8;
        if (i === home && !attacked(cells, home, enemy(me))) {
          if (p.castling & short && !cells[home + 1] && !cells[home + 2] && cells[home + 3] === (ROOK | me) && !attacked(cells, home + 1, enemy(me)) && !attacked(cells, home + 2, enemy(me)))
            add(i, home + 2, { castle: true, captured: 0 });
          if (p.castling & long && !cells[home - 1] && !cells[home - 2] && !cells[home - 3] && cells[home - 4] === (ROOK | me) && !attacked(cells, home - 1, enemy(me)) && !attacked(cells, home - 2, enemy(me)))
            add(i, home - 2, { castle: true, captured: 0 });
        }
      }
      continue;
    }
    const dirs = t === BISHOP ? DIAG : t === ROOK ? ORTHO : [...DIAG, ...ORTHO];
    for (const [dr, dc] of dirs) {
      let rr = r + dr!;
      let cc = c + dc!;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
        const s = rr * 8 + cc;
        if (cells[s]) {
          if (colorOf(cells[s]!) !== me) add(i, s);
          break;
        }
        add(i, s);
        rr += dr!;
        cc += dc!;
      }
    }
  }
  return out;
}

/** Corner rook squares, for castling rights. */
const RIGHTS_LOST: Record<number, number> = { 56: 2, 63: 1, 0: 8, 7: 4, 60: 3, 4: 12 };

/** Play a move on the board (no legality check). */
export function makeMove(p: Position, m: Move): void {
  const cells = p.cells;
  const piece = cells[m.from]!;
  const me = colorOf(piece);
  cells[m.to] = m.promo ? m.promo | me : piece;
  cells[m.from] = 0;
  if (m.ep) cells[m.to + (me === WHITE ? 8 : -8)] = 0;
  if (m.castle) {
    if (m.to > m.from) {
      cells[m.from + 1] = cells[m.from + 3]!;
      cells[m.from + 3] = 0;
    } else {
      cells[m.from - 1] = cells[m.from - 4]!;
      cells[m.from - 4] = 0;
    }
  }
  p.castling &= ~((RIGHTS_LOST[m.from] ?? 0) | (RIGHTS_LOST[m.to] ?? 0));
  p.ep = typeOf(piece) === PAWN && Math.abs(m.to - m.from) === 16 ? (m.to + m.from) / 2 : -1;
  p.halfmove = typeOf(piece) === PAWN || m.captured ? 0 : p.halfmove + 1;
  p.turn = enemy(me);
}

export function legalMoves(p: Position, capturesOnly = false): Move[] {
  return pseudoMoves(p, capturesOnly).filter((m) => {
    const next = cloneLight(p);
    makeMove(next, m);
    return !attacked(next.cells, kingSquare(next.cells, p.turn), next.turn);
  });
}

/** Play a legal move and record the position for repetition. */
export function play(p: Position, m: Move): void {
  makeMove(p, m);
  const k = key(p);
  p.seen.set(k, (p.seen.get(k) ?? 0) + 1);
}

export type Outcome = { over: false } | { over: true; winner: Color | null; reason: 'mate' | 'stalemate' | 'fifty' | 'repetition' | 'material' };

export function insufficient(cells: number[]): boolean {
  const rest = cells.filter((x) => x && typeOf(x) !== KING);
  if (!rest.length) return true;
  return rest.length === 1 && (typeOf(rest[0]!) === BISHOP || typeOf(rest[0]!) === KNIGHT);
}

export function outcome(p: Position): Outcome {
  if (!legalMoves(p).length) return inCheck(p) ? { over: true, winner: enemy(p.turn), reason: 'mate' } : { over: true, winner: null, reason: 'stalemate' };
  if (p.halfmove >= 100) return { over: true, winner: null, reason: 'fifty' };
  if ((p.seen.get(key(p)) ?? 0) >= 3) return { over: true, winner: null, reason: 'repetition' };
  if (insufficient(p.cells)) return { over: true, winner: null, reason: 'material' };
  return { over: false };
}

// --- Evaluation: material plus simple square bonuses (from White's side). ---
const CENTRE = [0, 1, 2, 3, 3, 2, 1, 0];
function squareBonus(t: number, sq: number, c: Color, endgame: boolean): number {
  const r = c === WHITE ? row(sq) : 7 - row(sq); // 0 = far side, 7 = home row
  const f = col(sq);
  const centre = CENTRE[r]! + CENTRE[f]!;
  switch (t) {
    case PAWN:
      return (6 - r) * (endgame ? 12 : 6) + (f >= 2 && f <= 5 && r <= 4 ? 8 : 0);
    case KNIGHT:
      return centre * 6 - 20;
    case BISHOP:
      return centre * 3;
    case ROOK:
      return r === 1 ? 15 : 0;
    case QUEEN:
      return centre;
    case KING:
      return endgame ? centre * 8 : r === 7 && (f <= 2 || f >= 6) ? 25 : -centre * 4;
  }
  return 0;
}

export function evaluate(p: Position): number {
  let score = 0;
  let heavy = 0;
  for (const x of p.cells) if (x && typeOf(x) !== KING && typeOf(x) !== PAWN) heavy += VALUE[typeOf(x)]!;
  const endgame = heavy <= 1600;
  for (let i = 0; i < 64; i++) {
    const x = p.cells[i]!;
    if (!x) continue;
    const v = VALUE[typeOf(x)]! + squareBonus(typeOf(x), i, colorOf(x), endgame);
    score += colorOf(x) === WHITE ? v : -v;
  }
  return p.turn === WHITE ? score : -score;
}

const order = (moves: Move[]) =>
  moves.sort((a, b) => (b.captured ? VALUE[typeOf(b.captured)]! * 10 : 0) + (b.promo ? 800 : 0) - ((a.captured ? VALUE[typeOf(a.captured)]! * 10 : 0) + (a.promo ? 800 : 0)));

/** Play `m` on a copy; null if it leaves the mover's king in check. */
function tryMove(p: Position, m: Move): Position | null {
  const next = cloneLight(p);
  makeMove(next, m);
  return attacked(next.cells, kingSquare(next.cells, p.turn), next.turn) ? null : next;
}

function quiesce(p: Position, alpha: number, beta: number, depth: number): number {
  const stand = evaluate(p);
  if (stand >= beta || depth === 0) return stand;
  alpha = Math.max(alpha, stand);
  for (const m of order(pseudoMoves(p, true))) {
    const next = tryMove(p, m);
    if (!next) continue;
    const v = -quiesce(next, -beta, -alpha, depth - 1);
    if (v >= beta) return v;
    alpha = Math.max(alpha, v);
  }
  return alpha;
}

const MATE = 100000;

function negamax(p: Position, depth: number, alpha: number, beta: number, ply: number): number {
  if (p.halfmove >= 100) return 0;
  if (depth === 0) return quiesce(p, alpha, beta, 4);
  let best = -Infinity;
  let legal = 0;
  for (const m of order(pseudoMoves(p))) {
    const next = tryMove(p, m);
    if (!next) continue;
    legal++;
    const v = -negamax(next, depth - 1, -beta, -alpha, ply + 1);
    best = Math.max(best, v);
    alpha = Math.max(alpha, v);
    if (alpha >= beta) break;
  }
  if (!legal) return inCheck(p) ? -MATE + ply : 0;
  return best;
}

export function bestMove(p: Position, level: Difficulty, rng: () => number): Move | null {
  const moves = legalMoves(p);
  if (!moves.length) return null;
  if (level === 'easy' && rng() < 0.3) return moves[Math.floor(rng() * moves.length)]!;
  let best = moves[0]!;
  let bestV = -Infinity;
  for (const m of order(moves)) {
    const next = clonePosition(p);
    play(next, m);
    const v = ((next.seen.get(key(next)) ?? 0) >= 3 ? 0 : -negamax(next, DEPTH[level] - 1, -Infinity, Infinity, 1)) + rng() * 8;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

export function material(cells: number[], c: Color): number {
  const worth = [0, 1, 3, 3, 5, 9, 0];
  return cells.reduce((n, x) => (x && colorOf(x) === c ? n + worth[typeOf(x)]! : n), 0);
}

export function winPoints(p: Position, me: Color, level: Difficulty): number {
  return WIN_POINTS[level] + 10 * material(p.cells, me);
}

/** Short algebraic notation, e.g. "Nf3", "exd5", "O-O", "e8=Q+". */
export function notation(p: Position, m: Move): string {
  const files = 'abcdefgh';
  const sq = (i: number) => `${files[col(i)]}${8 - row(i)}`;
  const piece = p.cells[m.from]!;
  const t = typeOf(piece);
  let s: string;
  if (m.castle) s = m.to > m.from ? 'O-O' : 'O-O-O';
  else {
    const letter = ' PNBRQK'[t]!;
    if (t === PAWN) s = m.captured ? `${files[col(m.from)]}x${sq(m.to)}` : sq(m.to);
    else {
      // Disambiguate when two like pieces can reach the square.
      const rivals = legalMoves(p).filter((o) => o.to === m.to && o.from !== m.from && p.cells[o.from] === piece);
      let dis = '';
      if (rivals.length) dis = rivals.some((o) => col(o.from) === col(m.from)) ? String(8 - row(m.from)) : files[col(m.from)]!;
      s = `${letter}${dis}${m.captured ? 'x' : ''}${sq(m.to)}`;
    }
    if (m.promo) s += `=${' PNBRQK'[m.promo]}`;
  }
  const next = cloneLight(p);
  makeMove(next, m);
  if (inCheck(next)) s += legalMoves(next).length ? '+' : '#';
  return s;
}
