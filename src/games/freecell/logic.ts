/**
 * FreeCell: every card dealt face up into eight columns.
 *
 * - Free cells each hold one card. Foundations build up by suit from Ace.
 * - Columns build down in alternating colours. A run can move at once if
 *   there's room to shuffle it through: (free cells + 1) × 2^(empty columns),
 *   not counting the destination if it is an empty column.
 * - Cards that are no longer needed (both opposite-colour foundations are
 *   at least one below) go home automatically.
 * - Fewer free cells (3 or 2) make it harder.
 * - Score: +10 per card home; winning adds max(0, 400 − moves).
 */
import { isRedSuit, shuffledDeck, type PlayingCard } from '../shared/cards';

export type Card = PlayingCard;
export type Src = { kind: 'tab'; col: number; index: number } | { kind: 'cell'; i: number };
export type Dst = { kind: 'tab'; col: number } | { kind: 'cell'; i: number } | { kind: 'found' };

export interface FreeState {
  tab: Card[][];
  cells: (Card | null)[];
  /** Foundation per suit (index = suit). */
  found: Card[][];
  moves: number;
  score: number;
  history: string[];
  won: boolean;
}

const HISTORY = 300;

export function deal(rng: () => number, cells = 4): FreeState {
  const deck = shuffledDeck(rng);
  const tab: Card[][] = Array.from({ length: 8 }, () => []);
  deck.forEach((c, i) => tab[i % 8]!.push(c));
  return { tab, cells: Array.from({ length: cells }, () => null), found: [[], [], [], []], moves: 0, score: 0, history: [], won: false };
}

export const fitsOn = (card: Card, onto: Card | undefined) => !!onto && onto.rank === card.rank + 1 && isRedSuit(onto.suit) !== isRedSuit(card.suit);
export const fitsHome = (s: FreeState, card: Card) => s.found[card.suit]!.length === card.rank - 1;

/** Is the column from `index` down an alternating descending run? */
export function isRun(col: Card[], index: number): boolean {
  if (index < 0 || index >= col.length) return false;
  for (let i = index + 1; i < col.length; i++) if (!fitsOn(col[i]!, col[i - 1])) return false;
  return true;
}

export function maxRun(s: FreeState, toEmpty: boolean): number {
  const free = s.cells.filter((c) => !c).length;
  const empty = s.tab.filter((c) => !c.length).length - (toEmpty ? 1 : 0);
  return (free + 1) * 2 ** Math.max(0, empty);
}

export function cardsAt(s: FreeState, src: Src): Card[] {
  if (src.kind === 'cell') {
    const c = s.cells[src.i];
    return c ? [c] : [];
  }
  return s.tab[src.col]!.slice(src.index);
}

export function canMove(s: FreeState, src: Src, dst: Dst): boolean {
  if (s.won) return false;
  const cards = cardsAt(s, src);
  if (!cards.length) return false;
  if (src.kind === 'tab' && !isRun(s.tab[src.col]!, src.index)) return false;
  const first = cards[0]!;
  if (dst.kind === 'found') return cards.length === 1 && fitsHome(s, first);
  if (dst.kind === 'cell') return cards.length === 1 && !s.cells[dst.i] && !(src.kind === 'cell' && src.i === dst.i);
  if (src.kind === 'tab' && src.col === dst.col) return false;
  const col = s.tab[dst.col]!;
  if (!col.length) return cards.length <= maxRun(s, true);
  return fitsOn(first, col[col.length - 1]) && cards.length <= maxRun(s, false);
}

const snapshot = (s: FreeState) => JSON.stringify({ tab: s.tab, cells: s.cells, found: s.found, score: s.score });

export function undo(s: FreeState): boolean {
  const last = s.history.pop();
  if (!last || s.won) return false;
  const prev = JSON.parse(last) as Pick<FreeState, 'tab' | 'cells' | 'found' | 'score'>;
  Object.assign(s, prev);
  s.moves++;
  return true;
}

function apply(s: FreeState, src: Src, dst: Dst): void {
  const cards = src.kind === 'cell' ? [s.cells[src.i]!] : s.tab[src.col]!.splice(src.index);
  if (src.kind === 'cell') s.cells[src.i] = null;
  if (dst.kind === 'found') {
    s.found[cards[0]!.suit]!.push(cards[0]!);
    s.score += 10;
  } else if (dst.kind === 'cell') s.cells[dst.i] = cards[0]!;
  else s.tab[dst.col]!.push(...cards);
}

function checkWin(s: FreeState) {
  if (s.found.every((f) => f.length === 13)) {
    s.won = true;
    s.score += Math.max(0, 400 - s.moves);
  }
}

export function move(s: FreeState, src: Src, dst: Dst): boolean {
  if (!canMove(s, src, dst)) return false;
  s.history.push(snapshot(s));
  if (s.history.length > HISTORY) s.history.shift();
  apply(s, src, dst);
  s.moves++;
  checkWin(s);
  return true;
}

/** A card that can safely go home: nothing still in play could need it. */
export function isSafe(s: FreeState, card: Card): boolean {
  if (!fitsHome(s, card)) return false;
  if (card.rank <= 2) return true;
  const red = isRedSuit(card.suit);
  return [0, 1, 2, 3].filter((suit) => isRedSuit(suit) !== red).every((suit) => s.found[suit]!.length >= card.rank - 1);
}

/** Move one safe card home (part of the same undo step as the last move). Returns true if one moved. */
export function autoStep(s: FreeState): boolean {
  const spots: Src[] = [...s.cells.map((_, i) => ({ kind: 'cell', i }) as Src), ...s.tab.map((col, c) => ({ kind: 'tab', col: c, index: col.length - 1 }) as Src)];
  for (const src of spots) {
    const cards = cardsAt(s, src);
    if (cards.length !== 1 || !isSafe(s, cards[0]!)) continue;
    apply(s, src, { kind: 'found' });
    checkWin(s);
    return true;
  }
  return false;
}

/** Where a tap should send cards: home, then onto a column, then an empty column, then a free cell. */
export function bestMove(s: FreeState, src: Src): Dst | null {
  const cards = cardsAt(s, src);
  if (!cards.length) return null;
  if (cards.length === 1 && canMove(s, src, { kind: 'found' })) return { kind: 'found' };
  const from = src.kind === 'tab' ? src.col : -1;
  const order = Array.from({ length: 8 }, (_, k) => (from + 1 + k + 8) % 8);
  for (const col of order) if (s.tab[col]!.length && canMove(s, src, { kind: 'tab', col })) return { kind: 'tab', col };
  // Don't shuffle a whole column into another empty one.
  if (!(src.kind === 'tab' && src.index === 0)) for (const col of order) if (!s.tab[col]!.length && canMove(s, src, { kind: 'tab', col })) return { kind: 'tab', col };
  if (src.kind === 'tab' && cards.length === 1) {
    const i = s.cells.findIndex((c) => !c);
    if (i >= 0) return { kind: 'cell', i };
  }
  return null;
}

/** Nothing can move anywhere useful (free cells full, no fits, no empty columns). */
export function isStuck(s: FreeState): boolean {
  if (s.won) return false;
  if (s.cells.some((c) => !c) || s.tab.some((c) => !c.length)) return false;
  const srcs: Src[] = [...s.cells.map((_, i) => ({ kind: 'cell', i }) as Src), ...s.tab.map((col, c) => ({ kind: 'tab', col: c, index: col.length - 1 }) as Src)];
  for (const src of srcs) {
    if (canMove(s, src, { kind: 'found' })) return false;
    for (let col = 0; col < 8; col++) if (canMove(s, src, { kind: 'tab', col })) return false;
  }
  return true;
}
