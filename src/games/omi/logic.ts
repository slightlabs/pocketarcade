import type { Difficulty } from '../shared/difficulty';

/**
 * Omi, the Sri Lankan trick-taking game. Four players in two teams (partners
 * sit opposite), a 32-card deck (7 to Ace), eight tricks a hand.
 *
 * Seats: 0 is you (bottom), 1 right, 2 your partner (top), 3 left. Play goes
 * anticlockwise, so seat p is followed by seat (p + 1) % 4. Teams: 0 = seats
 * 0 and 2 (us), 1 = seats 1 and 3 (them).
 *
 * Each hand: deal four cards each; the player on the dealer's right (the
 * caller) picks trumps from those four; deal four more each; the caller leads.
 * Follow suit if you can; otherwise play anything, trumps included. The
 * highest trump wins the trick, else the highest card of the suit led.
 *
 * Scoring: five or more tricks wins the hand. The caller's team scores 1 for
 * winning it; the other team scores 2 for beating the caller. All eight
 * tricks (kapothi) scores 3. A 4–4 tie scores nothing, keeps the same dealer,
 * and the next hand's winner takes 1 extra point. First to 10 wins.
 */

export type Suit = 0 | 1 | 2 | 3; // ♠ ♥ ♦ ♣
export interface Card {
  suit: Suit;
  /** 7..14 (11 Jack, 12 Queen, 13 King, 14 Ace). */
  rank: number;
}
export interface Play {
  p: number;
  c: Card;
}

export const TARGET = 10;
export const TRICKS = 8;
export const SUITS: Suit[] = [0, 1, 2, 3];

export const team = (p: number) => p % 2;
export const partner = (p: number) => (p + 2) % 4;
export const next = (p: number) => (p + 1) % 4;
export const same = (a: Card, b: Card) => a.suit === b.suit && a.rank === b.rank;

export function newDeck(): Card[] {
  const d: Card[] = [];
  for (const suit of SUITS) for (let rank = 7; rank <= 14; rank++) d.push({ suit, rank });
  return d;
}

export function shuffle<T>(a: T[], rng: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export interface Hand {
  dealer: number;
  caller: number;
  /** -1 until the caller picks. */
  trump: Suit | -1;
  hands: Card[][];
  /** The second four cards for each seat, dealt once trumps are named. */
  rest: Card[][];
  trick: Play[];
  leader: number;
  turn: number;
  /** Tricks won, by team. */
  tricks: [number, number];
  /** Every card played so far this hand, finished tricks and the current one. */
  played: Card[];
  /** voids[p][suit]: seat p has shown it has none of that suit. */
  voids: boolean[][];
  /** The last finished trick and who took it, for a look back. */
  lastTrick: Play[];
}

export function startHand(dealer: number, rng: () => number): Hand {
  const deck = shuffle(newDeck(), rng);
  const caller = next(dealer);
  const hands: Card[][] = [[], [], [], []];
  const rest: Card[][] = [[], [], [], []];
  // Deal four at a time, starting with the caller.
  for (let k = 0; k < 4; k++) {
    const p = (caller + k) % 4;
    hands[p] = deck.slice(k * 4, k * 4 + 4);
    rest[p] = deck.slice(16 + k * 4, 16 + k * 4 + 4);
  }
  return {
    dealer,
    caller,
    trump: -1,
    hands,
    rest,
    trick: [],
    leader: caller,
    turn: caller,
    tricks: [0, 0],
    played: [],
    voids: [0, 1, 2, 3].map(() => [false, false, false, false]),
    lastTrick: [],
  };
}

/** Name trumps and deal everyone their second four cards. */
export function setTrump(h: Hand, suit: Suit): void {
  h.trump = suit;
  for (let p = 0; p < 4; p++) {
    h.hands[p] = h.hands[p]!.concat(h.rest[p]!);
    h.rest[p] = [];
  }
  h.leader = h.caller;
  h.turn = h.caller;
}

export function legal(h: Hand, p: number): Card[] {
  const cards = h.hands[p]!;
  if (!h.trick.length) return cards.slice();
  const led = h.trick[0]!.c.suit;
  const follow = cards.filter((c) => c.suit === led);
  return follow.length ? follow : cards.slice();
}

export const isLegal = (h: Hand, p: number, c: Card) => legal(h, p).some((x) => same(x, c));

/** Does `a` beat `b`, given the suit led and trumps? */
export function beats(a: Card, b: Card, led: Suit, trump: Suit | -1): boolean {
  if (a.suit === b.suit) return a.rank > b.rank;
  if (a.suit === trump) return true;
  if (b.suit === trump) return false;
  return a.suit === led && b.suit !== led;
}

/** The play currently winning a trick (or the finished trick's winner). */
export function winning(trick: Play[], trump: Suit | -1): Play {
  const led = trick[0]!.c.suit;
  return trick.reduce((best, x) => (beats(x.c, best.c, led, trump) ? x : best));
}

/** Seat p plays card c. Returns true when that completes the trick (call collect next). */
export function play(h: Hand, p: number, c: Card): boolean {
  if (p !== h.turn || h.trick.length >= 4 || !isLegal(h, p, c)) throw new Error('illegal play');
  if (h.trick.length && c.suit !== h.trick[0]!.c.suit) h.voids[p]![h.trick[0]!.c.suit] = true;
  h.hands[p] = h.hands[p]!.filter((x) => !same(x, c));
  h.trick.push({ p, c });
  h.played.push(c);
  if (h.trick.length === 4) return true;
  h.turn = next(p);
  return false;
}

/** Clear a finished trick; its winner leads next. Returns the winning seat. */
export function collect(h: Hand): number {
  const w = winning(h.trick, h.trump).p;
  h.tricks[team(w) as 0 | 1]++;
  h.lastTrick = h.trick;
  h.trick = [];
  h.leader = w;
  h.turn = w;
  return w;
}

export const handOver = (h: Hand) => h.tricks[0] + h.tricks[1] === TRICKS;

export interface HandResult {
  /** Winning team, or -1 for a 4–4 tie. */
  winner: number;
  points: number;
  kapothi: boolean;
  /** The winners beat the caller's team. */
  beatCaller: boolean;
}

export function handResult(h: Hand): HandResult {
  const [a, b] = h.tricks;
  if (a === b) return { winner: -1, points: 0, kapothi: false, beatCaller: false };
  const winner = a > b ? 0 : 1;
  const kapothi = h.tricks[winner] === TRICKS;
  const beatCaller = winner !== team(h.caller);
  return { winner, points: kapothi ? 3 : beatCaller ? 2 : 1, kapothi, beatCaller };
}

export interface Match {
  level: Difficulty;
  points: [number, number];
  /** Extra points owed to the winner of the next decided hand (after ties). */
  carry: number;
  hand: Hand;
  hands: number;
  over: boolean;
  /** Our team's tricks over the whole match, and kapothis by team. */
  ourTricks: number;
  kapothi: [number, number];
}

export function createMatch(rng: () => number, level: Difficulty): Match {
  return {
    level,
    points: [0, 0],
    carry: 0,
    hand: startHand(Math.floor(rng() * 4), rng),
    hands: 0,
    over: false,
    ourTricks: 0,
    kapothi: [0, 0],
  };
}

/** Score the finished hand, then deal the next one unless the match is over. */
export function finishHand(m: Match, rng: () => number): HandResult & { carried: number } {
  const r = handResult(m.hand);
  let carried = 0;
  m.hands++;
  m.ourTricks += m.hand.tricks[0];
  let dealer = m.hand.dealer;
  if (r.winner < 0) m.carry++;
  else {
    carried = m.carry;
    m.points[r.winner as 0 | 1] += r.points + carried;
    m.carry = 0;
    if (r.kapothi) m.kapothi[r.winner as 0 | 1]++;
    dealer = next(dealer);
  }
  if (m.points[0] >= TARGET || m.points[1] >= TARGET) m.over = true;
  else m.hand = startHand(dealer, rng);
  return { ...r, carried };
}

/** Final score: 10 per point won, plus 50 for winning the match. */
export const matchScore = (m: Match) => m.points[0] * 10 + (m.over && m.points[0] > m.points[1] ? 50 : 0);

/** Hand order on screen: trumps first, then alternating colours, high to low. */
export function sortHand(cards: Card[], trump: Suit | -1): Card[] {
  const order: Suit[] = [0, 1, 3, 2]; // ♠ ♥ ♣ ♦
  const rank = (s: Suit) => (s === trump ? -1 : order.indexOf(s));
  return cards.slice().sort((a, b) => rank(a.suit) - rank(b.suit) || b.rank - a.rank);
}

// ——— Computer players ———

/** Pick trumps from the first four cards: length first, then high cards. */
export function chooseTrump(cards: Card[], level: Difficulty, rng: () => number): Suit {
  if (level === 'easy' && rng() < 0.4) return cards[Math.floor(rng() * cards.length)]!.suit;
  let best: Suit = cards[0]!.suit;
  let bestScore = -1;
  for (const s of SUITS) {
    const mine = cards.filter((c) => c.suit === s);
    if (!mine.length) continue;
    const high = mine.reduce((t, c) => t + Math.max(0, c.rank - 10), 0); // J 1 … A 4
    const score = mine.length * 5 + high + Math.max(...mine.map((c) => c.rank)) / 100;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

const lowest = (cards: Card[]) => cards.reduce((a, b) => (b.rank < a.rank ? b : a));
const highest = (cards: Card[]) => cards.reduce((a, b) => (b.rank > a.rank ? b : a));

/** Cards of `suit` that seat p can't see: still in other hands. */
function unseen(h: Hand, p: number, suit: Suit): Card[] {
  const out: Card[] = [];
  for (let rank = 7; rank <= 14; rank++) {
    const c = { suit, rank };
    if (!h.played.some((x) => same(x, c)) && !h.hands[p]!.some((x) => same(x, c))) out.push(c);
  }
  return out;
}

/** No card of its suit still out beats it. */
const isBoss = (h: Hand, p: number, c: Card) => unseen(h, p, c.suit).every((x) => x.rank < c.rank);

/** Lowest card with nothing unseen between it and `c` (play the cheaper of touching cards). */
function cheapestEquivalent(h: Hand, p: number, c: Card): Card {
  const out = unseen(h, p, c.suit);
  const mine = h.hands[p]!.filter((x) => x.suit === c.suit && x.rank <= c.rank).sort((a, b) => b.rank - a.rank);
  let pick = c;
  for (const x of mine) {
    if (out.some((o) => o.rank > x.rank && o.rank < pick.rank)) break;
    pick = x;
  }
  return pick;
}

/** A discard: the lowest non-trump, keeping lone high cards where possible. */
function discard(h: Hand, cards: Card[]): Card {
  const plain = cards.filter((c) => c.suit !== h.trump);
  return lowest(plain.length ? plain : cards);
}

/** Could a seat still to play this trick beat `w`? (hard players read voids) */
function threatened(h: Hand, p: number, w: Play, level: Difficulty): boolean {
  const led = h.trick[0]!.c.suit;
  const after: number[] = [];
  for (let q = next(p); q !== h.leader; q = next(q)) after.push(q);
  const foes = after.filter((q) => team(q) !== team(p));
  if (!foes.length) return false;
  const trumpsOut = h.trump >= 0 ? unseen(h, p, h.trump as Suit) : [];
  return foes.some((q) => {
    const v = h.voids[q]!;
    const higherOfSuit = unseen(h, p, w.c.suit).some((x) => beats(x, w.c, led, h.trump));
    if (w.c.suit === h.trump) return level === 'hard' ? !v[h.trump] && higherOfSuit : higherOfSuit;
    if (level !== 'hard') return higherOfSuit || trumpsOut.length > 0;
    // A foe can beat it by following with a higher card, or by trumping when void in the suit led.
    return v[led] ? !v[h.trump as Suit] && trumpsOut.length > 0 : higherOfSuit;
  });
}

function lead(h: Hand, p: number, level: Difficulty, cards: Card[]): Card {
  const trump = h.trump as Suit;
  const trumps = cards.filter((c) => c.suit === trump);
  const trumpsOut = unseen(h, p, trump);
  // Hard: the caller's team draws trumps when it holds plenty.
  if (level === 'hard' && team(p) === team(h.caller) && trumps.length >= 3 && trumpsOut.length) {
    const top = highest(trumps);
    return isBoss(h, p, top) ? cheapestEquivalent(h, p, top) : lowest(trumps);
  }
  const foes = [next(p), next(next(next(p)))];
  const safeSuit = (s: Suit) =>
    level !== 'hard' || !trumpsOut.length || !foes.some((q) => h.voids[q]![s] && !h.voids[q]![trump]);
  const bosses = cards.filter((c) => c.suit !== trump && isBoss(h, p, c) && safeSuit(c.suit));
  if (bosses.length) {
    // Cash the boss from the shortest suit first, before someone runs out of it.
    const len = (s: Suit) => cards.filter((c) => c.suit === s).length;
    const b = bosses.sort((a, c) => len(a.suit) - len(c.suit) || c.rank - a.rank)[0]!;
    return cheapestEquivalent(h, p, b);
  }
  if (trumps.length === cards.length) return isBoss(h, p, highest(trumps)) ? highest(trumps) : lowest(trumps);
  // Otherwise lead low from the longest plain suit.
  const plain = cards.filter((c) => c.suit !== trump);
  const len = (s: Suit) => plain.filter((c) => c.suit === s).length;
  const s = SUITS.filter((x) => len(x)).sort((a, b) => len(b) - len(a))[0]!;
  return lowest(plain.filter((c) => c.suit === s));
}

/** The card a computer player at seat p plays. */
export function chooseCard(h: Hand, p: number, level: Difficulty, rng: () => number): Card {
  const cards = legal(h, p);
  if (cards.length === 1) return cards[0]!;
  if (level === 'easy' && rng() < 0.45) return cards[Math.floor(rng() * cards.length)]!;
  if (!h.trick.length) return lead(h, p, level, cards);

  const led = h.trick[0]!.c.suit;
  const w = winning(h.trick, h.trump);
  const last = h.trick.length === 3;
  const partnerWins = w.p === partner(p);
  const winners = cards.filter((c) => beats(c, w.c, led, h.trump));
  const following = cards[0]!.suit === led;

  if (partnerWins && (last || !threatened(h, p, w, level))) return following ? lowest(cards) : discard(h, cards);
  if (!winners.length) return following ? lowest(cards) : discard(h, cards);

  if (following) {
    if (last) return lowest(winners);
    // Play a winner nobody can top; else third seat goes up to force a card out, second seat plays low.
    const sure = winners.filter((c) => isBoss(h, p, c) && (c.suit === h.trump || !threatened(h, p, { p, c }, level)));
    if (sure.length) return cheapestEquivalent(h, p, lowest(sure));
    if (h.trick.length === 2 && !partnerWins) return lowest(winners);
    return lowest(cards);
  }
  // Void in the suit led: trump with the lowest trump that wins.
  return lowest(winners);
}
