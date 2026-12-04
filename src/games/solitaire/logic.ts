/**
 * Solitaire rules (classic Klondike).
 *
 * - Seven tableau columns (1..7 cards, top card face up), a stock, a waste
 *   pile and four foundations built up by suit from Ace to King.
 * - Tableau builds down in alternating colours; any face-up run can move.
 *   Only a King (or a run starting with one) goes into an empty column.
 * - Draw 1 or Draw 3 from the stock; when it runs out, the waste turns over.
 * - Points: +10 to a foundation, +5 waste to tableau, +5 for turning a
 *   tableau card, −15 foundation back to tableau, −50 to recycle the stock in
 *   Draw 1. Never below 0. Winning adds 500.
 */

export interface Card {
  suit: number; // 0 ♠, 1 ♥, 2 ♦, 3 ♣
  rank: number; // 1 (A) .. 13 (K)
  up: boolean;
}

export type Src = { kind: 'waste' } | { kind: 'tab'; col: number; index: number } | { kind: 'found'; f: number };
export type Dst = { kind: 'tab'; col: number } | { kind: 'found'; f: number };

export interface SolState {
  stock: Card[];
  waste: Card[];
  found: Card[][];
  tab: Card[][];
  draw: 1 | 3;
  score: number;
  moves: number;
  recycles: number;
  won: boolean;
  history: string[];
}

export const WIN_BONUS = 500;
const HISTORY = 300;

export const isRed = (c: Card) => c.suit === 1 || c.suit === 2;

export function deal(rng: () => number, draw: 1 | 3 = 1): SolState {
  const deck: Card[] = [];
  for (let suit = 0; suit < 4; suit++) for (let rank = 1; rank <= 13; rank++) deck.push({ suit, rank, up: false });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  const tab: Card[][] = [];
  for (let c = 0; c < 7; c++) {
    tab.push(deck.splice(0, c + 1));
    tab[c]![c]!.up = true;
  }
  return { stock: deck, waste: [], found: [[], [], [], []], tab, draw, score: 0, moves: 0, recycles: 0, won: false, history: [] };
}

const snapshot = (s: SolState) =>
  JSON.stringify({ stock: s.stock, waste: s.waste, found: s.found, tab: s.tab, score: s.score, recycles: s.recycles });

function remember(s: SolState): void {
  s.history.push(snapshot(s));
  if (s.history.length > HISTORY) s.history.shift();
}

export function undo(s: SolState): boolean {
  const last = s.history.pop();
  if (!last || s.won) return false;
  Object.assign(s, JSON.parse(last) as Partial<SolState>);
  s.moves++;
  return true;
}

const addScore = (s: SolState, n: number) => (s.score = Math.max(0, s.score + n));

/** Turn the stock: draw 1 or 3 onto the waste, or recycle the waste. */
export function drawStock(s: SolState): boolean {
  if (s.won || (!s.stock.length && !s.waste.length)) return false;
  remember(s);
  if (!s.stock.length) {
    s.stock = s.waste.reverse().map((c) => ({ ...c, up: false }));
    s.waste = [];
    s.recycles++;
    if (s.draw === 1) addScore(s, -50);
  } else {
    for (let i = 0; i < s.draw && s.stock.length; i++) s.waste.push({ ...s.stock.pop()!, up: true });
  }
  s.moves++;
  return true;
}

export const canStack = (card: Card, onto: Card | undefined): boolean =>
  onto ? onto.up && isRed(card) !== isRed(onto) && card.rank === onto.rank - 1 : card.rank === 13;

export const canFound = (card: Card, pile: Card[]): boolean => {
  const top = pile[pile.length - 1];
  return top ? top.suit === card.suit && card.rank === top.rank + 1 : card.rank === 1;
};

/** The cards a source would pick up (empty if it can't be picked up). */
export function cardsAt(s: SolState, src: Src): Card[] {
  if (src.kind === 'waste') return s.waste.length ? [s.waste[s.waste.length - 1]!] : [];
  if (src.kind === 'found') {
    const p = s.found[src.f]!;
    return p.length ? [p[p.length - 1]!] : [];
  }
  const col = s.tab[src.col]!;
  const card = col[src.index];
  return card?.up ? col.slice(src.index) : [];
}

export function canMove(s: SolState, src: Src, dst: Dst): boolean {
  const cards = cardsAt(s, src);
  if (!cards.length || s.won) return false;
  if (dst.kind === 'found') {
    if (src.kind === 'found') return false;
    return cards.length === 1 && canFound(cards[0]!, s.found[dst.f]!);
  }
  if (src.kind === 'tab' && src.col === dst.col) return false;
  const col = s.tab[dst.col]!;
  return canStack(cards[0]!, col[col.length - 1]);
}

export function move(s: SolState, src: Src, dst: Dst): boolean {
  if (!canMove(s, src, dst)) return false;
  remember(s);
  let cards: Card[];
  if (src.kind === 'waste') cards = [s.waste.pop()!];
  else if (src.kind === 'found') cards = [s.found[src.f]!.pop()!];
  else cards = s.tab[src.col]!.splice(src.index);

  if (dst.kind === 'found') {
    s.found[dst.f]!.push(...cards);
    addScore(s, 10);
  } else {
    s.tab[dst.col]!.push(...cards);
    if (src.kind === 'waste') addScore(s, 5);
    if (src.kind === 'found') addScore(s, -15);
  }
  if (src.kind === 'tab') {
    const col = s.tab[src.col]!;
    const top = col[col.length - 1];
    if (top && !top.up) {
      top.up = true;
      addScore(s, 5);
    }
  }
  s.moves++;
  if (s.found.every((p) => p.length === 13)) {
    s.won = true;
    addScore(s, WIN_BONUS);
  }
  return true;
}

/** Best destination for a tap: a foundation first, then a column (non-empty before empty). */
export function bestMove(s: SolState, src: Src): Dst | null {
  const cards = cardsAt(s, src);
  if (!cards.length) return null;
  if (cards.length === 1 && src.kind !== 'found') {
    for (let f = 0; f < 4; f++) if (canMove(s, src, { kind: 'found', f })) return { kind: 'found', f };
  }
  const order = [...Array(7).keys()].sort((a, b) => Number(!s.tab[a]!.length) - Number(!s.tab[b]!.length));
  for (const col of order) {
    // Moving a King's run from the bottom of one column to an empty one achieves nothing.
    if (src.kind === 'tab' && src.index === 0 && !s.tab[col]!.length) continue;
    if (canMove(s, src, { kind: 'tab', col })) return { kind: 'tab', col };
  }
  return null;
}

/** Everything is face up and the stock is empty: the rest can play itself. */
export const canAutoFinish = (s: SolState): boolean =>
  !s.won && !s.stock.length && !s.waste.length && s.tab.every((c) => c.every((card) => card.up));

/** One automatic move to a foundation (lowest card first). Returns false when none. */
export function autoStep(s: SolState): boolean {
  let best: { src: Src; f: number; rank: number } | null = null;
  for (let col = 0; col < 7; col++) {
    const c = s.tab[col]!;
    if (!c.length) continue;
    const src: Src = { kind: 'tab', col, index: c.length - 1 };
    for (let f = 0; f < 4; f++) {
      if (canMove(s, src, { kind: 'found', f }) && (!best || c[c.length - 1]!.rank < best.rank))
        best = { src, f, rank: c[c.length - 1]!.rank };
    }
  }
  if (s.waste.length) {
    for (let f = 0; f < 4; f++) {
      if (canMove(s, { kind: 'waste' }, { kind: 'found', f })) best ??= { src: { kind: 'waste' }, f, rank: 0 };
    }
  }
  return best ? move(s, best.src, { kind: 'found', f: best.f }) : false;
}

/**
 * True when no useful move is left anywhere, counting every card in the stock
 * and waste as reachable (generous, so it never ends a game that could go on).
 */
export function isStuck(s: SolState): boolean {
  if (s.won) return false;
  const tops = s.tab.map((c) => c[c.length - 1]);
  const fits = (card: Card) => s.found.some((p) => canFound(card, p)) || tops.some((t) => canStack(card, t));
  for (const card of [...s.stock, ...s.waste]) if (fits(card)) return false;
  for (let col = 0; col < 7; col++) {
    const c = s.tab[col]!;
    if (!c.length) continue;
    if (s.found.some((p) => canFound(c[c.length - 1]!, p))) return false;
    for (let i = 0; i < c.length; i++) {
      if (!c[i]!.up) continue;
      const below = c[i - 1];
      if (below) {
        // Useful only if it uncovers a hidden card or a card for a foundation.
        if (below.up && !s.found.some((p) => canFound(below, p))) continue;
        for (let d = 0; d < 7; d++) if (d !== col && canStack(c[i]!, tops[d])) return false;
      } else {
        // Emptying a column helps only if a King waiting elsewhere can use it.
        const kingWaiting =
          [...s.stock, ...s.waste].some((k) => k.rank === 13) ||
          s.tab.some((x, k) => k !== col && x.some((y, j) => j > 0 && y.up && y.rank === 13));
        if (!kingWaiting) continue;
        for (let d = 0; d < 7; d++) if (d !== col && tops[d] && canStack(c[0]!, tops[d])) return false;
      }
    }
  }
  return true;
}
