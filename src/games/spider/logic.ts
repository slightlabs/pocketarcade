/**
 * Spider solitaire: two decks, ten columns.
 *
 * - 54 cards are dealt (six to each of the first four columns, five to the
 *   rest), top cards face up; 50 stay in the stock for five deals of ten.
 * - Any card can go on a card one rank higher; a run of the same suit in
 *   descending order moves as one. Any card or run can fill an empty column.
 * - A full King-to-Ace run of one suit leaves the table. Clear all eight.
 * - Dealing needs every column to have at least one card.
 * - Score: start at 500, −1 per move or deal (undo counts as a move),
 *   +100 per finished run. Never below 0.
 */
import { shuffle } from '../shared/cards';

export interface SCard {
  suit: number;
  rank: number;
  id: number;
  up: boolean;
}

export interface SpiderState {
  tab: SCard[][];
  stock: SCard[];
  /** Suits of finished runs, in order. */
  done: number[];
  moves: number;
  score: number;
  history: string[];
  won: boolean;
}

export type Suits = 1 | 2 | 4;
const HISTORY = 200;

export function deal(rng: () => number, suits: Suits): SpiderState {
  const pick = suits === 1 ? [0] : suits === 2 ? [0, 1] : [0, 1, 2, 3];
  const cards: SCard[] = [];
  for (let set = 0; set < 8; set++) {
    const suit = pick[set % pick.length]!;
    for (let rank = 1; rank <= 13; rank++) cards.push({ suit, rank, id: cards.length, up: false });
  }
  shuffle(cards, rng);
  const tab: SCard[][] = Array.from({ length: 10 }, () => []);
  let k = 0;
  for (let c = 0; c < 10; c++) for (let n = 0; n < (c < 4 ? 6 : 5); n++) tab[c]!.push(cards[k++]!);
  for (const col of tab) col[col.length - 1]!.up = true;
  return { tab, stock: cards.slice(k), done: [], moves: 0, score: 500, history: [], won: false };
}

const snapshot = (s: SpiderState) => JSON.stringify({ tab: s.tab, stock: s.stock, done: s.done, score: s.score });

function remember(s: SpiderState) {
  s.history.push(snapshot(s));
  if (s.history.length > HISTORY) s.history.shift();
}

function spend(s: SpiderState) {
  s.moves++;
  s.score = Math.max(0, s.score - 1);
}

export function undo(s: SpiderState): boolean {
  const last = s.history.pop();
  if (!last || s.won) return false;
  const prev = JSON.parse(last) as Pick<SpiderState, 'tab' | 'stock' | 'done' | 'score'>;
  s.tab = prev.tab;
  s.stock = prev.stock;
  s.done = prev.done;
  s.score = prev.score;
  spend(s);
  return true;
}

/** Can the cards from `index` to the end of a column move together? */
export function movable(col: SCard[], index: number): boolean {
  if (index < 0 || index >= col.length || !col[index]!.up) return false;
  for (let i = index + 1; i < col.length; i++) {
    const a = col[i - 1]!;
    const b = col[i]!;
    if (!b.up || b.suit !== a.suit || b.rank !== a.rank - 1) return false;
  }
  return true;
}

export function canMove(s: SpiderState, from: number, index: number, to: number): boolean {
  if (from === to) return false;
  const col = s.tab[from]!;
  if (!movable(col, index)) return false;
  const dst = s.tab[to]!;
  const top = dst[dst.length - 1];
  return !top || top.rank === col[index]!.rank + 1;
}

/** Remove a finished K→A run from the bottom of a column, if there is one. */
function collect(s: SpiderState, c: number): boolean {
  const col = s.tab[c]!;
  if (col.length < 13) return false;
  const start = col.length - 13;
  if (col[start]!.rank !== 13 || !movable(col, start)) return false;
  s.done.push(col[start]!.suit);
  col.splice(start, 13);
  s.score += 100;
  if (col.length) col[col.length - 1]!.up = true;
  if (s.done.length === 8) s.won = true;
  return true;
}

export function move(s: SpiderState, from: number, index: number, to: number): boolean {
  if (!canMove(s, from, index, to)) return false;
  remember(s);
  const run = s.tab[from]!.splice(index);
  s.tab[to]!.push(...run);
  const src = s.tab[from]!;
  if (src.length) src[src.length - 1]!.up = true;
  spend(s);
  collect(s, to);
  return true;
}

export const canDeal = (s: SpiderState) => s.stock.length >= 10 && s.tab.every((c) => c.length > 0);

export function dealRow(s: SpiderState): boolean {
  if (!canDeal(s)) return false;
  remember(s);
  for (const col of s.tab) {
    const c = s.stock.pop()!;
    c.up = true;
    col.push(c);
  }
  spend(s);
  for (let c = 0; c < 10; c++) collect(s, c);
  return true;
}

/**
 * Best place for the run starting at `index`: a same-suit card one higher,
 * then any card one higher, then an empty column (only if that frees
 * something). Null if none.
 */
export function bestMove(s: SpiderState, from: number, index: number): number | null {
  const col = s.tab[from]!;
  if (!movable(col, index)) return null;
  const card = col[index]!;
  const order = Array.from({ length: 10 }, (_, k) => (from + 1 + k) % 10).filter((k) => k !== from);
  const fits = order.filter((t) => canMove(s, from, index, t));
  const sameSuit = fits.find((t) => s.tab[t]!.at(-1)?.suit === card.suit);
  if (sameSuit !== undefined) return sameSuit;
  const higher = fits.find((t) => s.tab[t]!.length > 0);
  if (higher !== undefined) return higher;
  if (index > 0) {
    const empty = fits.find((t) => s.tab[t]!.length === 0);
    if (empty !== undefined) return empty;
  }
  return null;
}

/** No move or deal is possible. */
export function isStuck(s: SpiderState): boolean {
  if (s.won) return false;
  if (canDeal(s)) return false;
  for (let from = 0; from < 10; from++) {
    const col = s.tab[from]!;
    for (let i = 0; i < col.length; i++) if (movable(col, i)) for (let to = 0; to < 10; to++) if (canMove(s, from, i, to)) return false;
  }
  return true;
}
