/**
 * Draw dominoes (public domain) with a double-six set.
 *
 * - Each player takes seven tiles; the rest form the boneyard.
 * - Play a tile that matches an open end. If you can't, draw from the
 *   boneyard until you can; with the boneyard empty you pass.
 * - A round ends when someone plays their last tile (they score the pips
 *   left in the other hand) or neither can play (the lower hand scores the
 *   other's pips; a tie scores nothing).
 * - The first round is led by whoever holds the highest double (or else the
 *   heaviest tile), which must be played first; after that the round's
 *   winner leads anything. First to 100 wins the match.
 */
import type { Difficulty } from '../shared/difficulty';

export type Tile = readonly [number, number];
export type Player = 0 | 1;
export type End = 'L' | 'R';

export const TARGET = 100;
export const HAND = 7;
export const WIN_BONUS: Record<Difficulty, number> = { easy: 50, normal: 100, hard: 200 };

/** A tile on the table, oriented so `a` faces left and `b` right. */
export interface Placed {
  a: number;
  b: number;
}

export interface Round {
  hands: [Tile[], Tile[]];
  boneyard: Tile[];
  line: Placed[];
  turn: Player;
  /** Consecutive passes (two means the game is blocked). */
  passes: number;
  /** Numbers each player has shown they lack (drew or passed on them). */
  lacking: [Set<number>, Set<number>];
  /** A tile that must be played first (round one's lead), or null. */
  mustLead: Tile | null;
}

export interface Move {
  tile: Tile;
  end: End;
}

export const other = (p: Player): Player => (p === 0 ? 1 : 0);
export const pipsOf = (t: Tile) => t[0] + t[1];
export const handPips = (h: readonly Tile[]) => h.reduce((n, t) => n + pipsOf(t), 0);
export const sameTile = (x: Tile, y: Tile) => (x[0] === y[0] && x[1] === y[1]) || (x[0] === y[1] && x[1] === y[0]);
export const isDouble = (t: Tile) => t[0] === t[1];

export function fullSet(): Tile[] {
  const out: Tile[] = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) out.push([a, b]);
  return out;
}

export function shuffle<T>(xs: T[], rng: () => number): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [xs[i], xs[j]] = [xs[j]!, xs[i]!];
  }
  return xs;
}

/** Deal a round. With `leader` null (round one) the highest double leads. */
export function deal(rng: () => number, leader: Player | null): Round {
  const set = shuffle(fullSet(), rng);
  const hands: [Tile[], Tile[]] = [set.slice(0, HAND), set.slice(HAND, 2 * HAND)];
  const r: Round = { hands, boneyard: set.slice(2 * HAND), line: [], turn: leader ?? 0, passes: 0, lacking: [new Set(), new Set()], mustLead: null };
  if (leader === null) {
    const rank = (t: Tile) => (isDouble(t) ? 100 + t[0] : pipsOf(t) * 2 + Math.max(t[0], t[1]) / 10);
    const best = (h: Tile[]) => h.reduce((m, t) => (rank(t) > rank(m) ? t : m));
    const b0 = best(hands[0]);
    const b1 = best(hands[1]);
    r.turn = rank(b0) >= rank(b1) ? 0 : 1;
    r.mustLead = r.turn === 0 ? b0 : b1;
  }
  return r;
}

export const ends = (r: Round): [number, number] | null => (r.line.length ? [r.line[0]!.a, r.line[r.line.length - 1]!.b] : null);

/** Moves for the player to act; a tile matching both (different) ends appears twice. */
export function movesFor(r: Round, p: Player = r.turn): Move[] {
  const hand = r.hands[p];
  if (r.mustLead) return hand.some((t) => sameTile(t, r.mustLead!)) ? [{ tile: r.mustLead, end: 'R' }] : [];
  const e = ends(r);
  if (!e) return hand.map((tile) => ({ tile, end: 'R' as End }));
  const out: Move[] = [];
  for (const tile of hand) {
    const fitsL = tile[0] === e[0] || tile[1] === e[0];
    const fitsR = tile[0] === e[1] || tile[1] === e[1];
    if (fitsL) out.push({ tile, end: 'L' });
    if (fitsR && !(fitsL && e[0] === e[1])) out.push({ tile, end: 'R' });
  }
  return out;
}

export function play(r: Round, m: Move): void {
  const hand = r.hands[r.turn];
  hand.splice(
    hand.findIndex((t) => sameTile(t, m.tile)),
    1,
  );
  const [x, y] = m.tile;
  const e = ends(r);
  if (!e) r.line.push({ a: x, b: y });
  else if (m.end === 'L') r.line.unshift(y === e[0] ? { a: x, b: y } : { a: y, b: x });
  else r.line.push(x === e[1] ? { a: x, b: y } : { a: y, b: x });
  r.mustLead = null;
  r.passes = 0;
  r.turn = other(r.turn);
}

/** Draw one tile for the player to act (they couldn't play). */
export function draw(r: Round): Tile | null {
  const t = r.boneyard.pop() ?? null;
  const e = ends(r);
  if (e) {
    r.lacking[r.turn].add(e[0]);
    r.lacking[r.turn].add(e[1]);
  }
  if (t) {
    r.hands[r.turn].push(t);
    // Drawing a tile with a number clears what we knew about it.
    r.lacking[r.turn].delete(t[0]);
    r.lacking[r.turn].delete(t[1]);
  }
  return t;
}

export function pass(r: Round): void {
  const e = ends(r);
  if (e) {
    r.lacking[r.turn].add(e[0]);
    r.lacking[r.turn].add(e[1]);
  }
  r.passes++;
  r.turn = other(r.turn);
}

export type Result = { over: false } | { over: true; winner: Player | null; points: number; blocked: boolean };

export function result(r: Round): Result {
  for (const p of [0, 1] as Player[]) if (!r.hands[p].length) return { over: true, winner: p, points: handPips(r.hands[other(p)]), blocked: false };
  if (r.passes >= 2) {
    const a = handPips(r.hands[0]);
    const b = handPips(r.hands[1]);
    if (a === b) return { over: true, winner: null, points: 0, blocked: true };
    const w: Player = a < b ? 0 : 1;
    return { over: true, winner: w, points: w === 0 ? b : a, blocked: true };
  }
  return { over: false };
}

/** The computer's choice among `moves` (non-empty). */
export function chooseMove(r: Round, level: Difficulty, rng: () => number): Move {
  const moves = movesFor(r);
  if (level === 'easy' && rng() < 0.6) return moves[Math.floor(rng() * moves.length)]!;
  const me = r.turn;
  const them = other(me);
  let best = moves[0]!;
  let bestV = -Infinity;
  for (const m of moves) {
    const next: Round = { ...r, hands: [[...r.hands[0]], [...r.hands[1]]], line: [...r.line], lacking: r.lacking };
    play(next, m);
    const e = ends(next)!;
    const mine = next.hands[me];
    // Dump weight, keep numbers we can follow, open numbers they lack.
    let v = pipsOf(m.tile) + (isDouble(m.tile) ? 3 : 0);
    if (level === 'hard') {
      v += 3 * mine.filter((t) => t.includes(e[0]) || t.includes(e[1])).length;
      v += 6 * ((r.lacking[them].has(e[0]) ? 1 : 0) + (r.lacking[them].has(e[1]) ? 1 : 0));
      if (!mine.length) v += 1000;
    }
    v += rng() * 0.5;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}
