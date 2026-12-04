import type { Difficulty } from '../shared/difficulty';

/**
 * 304, the Sri Lankan bidding and trick-taking game (rules after pagat.com).
 *
 * Seats as in Omi: 0 you (bottom), 1 right, 2 partner (top), 3 left. Play goes
 * anticlockwise: seat p is followed by (p + 1) % 4. Teams: 0 = seats 0 and 2.
 *
 * 32 cards. Every suit ranks J 9 A 10 K Q 8 7, worth 30 20 11 10 3 2 0 0
 * points: 304 in all.
 *
 * - Deal four each. Bid on them, starting on the dealer's right: multiples of
 *   10 from 160 to 240. Passing is final. A bid under 200 must be your first
 *   and may not top your partner; from 200 you may top your partner only with
 *   the first bid of 200 or more. All pass: throw in, next dealer.
 * - The winner (trumper) lays one of their four cards face down: its suit is
 *   trumps, kept secret. Deal four more each.
 * - Eight-card round: once round from the trumper, anyone may bid 250 or more
 *   (never topping a partner's eight-card bid). The new trumper takes over and
 *   lays a new trump card; the old one goes back to its owner's hand.
 * - Play: the dealer's right leads. Follow suit if you can. If you can't, play
 *   a card face down. Until trumps are revealed the trumper can only cut with
 *   the face-down trump card itself (a void trumper otherwise discards a
 *   non-trump), and if they lead the first trick it may not be a trump.
 * - After each trick the face-down cards are checked: if any is a trump, the
 *   highest trump wins, trumps are revealed (the trump card joins its owner's
 *   hand if unplayed) and play is open from then on. Otherwise the highest card
 *   of the suit led wins and face-down cards stay hidden. Bids of 250 or more
 *   reveal trumps after the first trick anyway.
 * - The trumper's team needs card points ≥ the bid. Stones (11 each, losers
 *   pay the bank): 160–190 win 1 / lose 2, 200–240 2 / 3, 250+ 3 / 4. All
 *   eight tricks costs the other side one stone more. If the trumper's
 *   opponents hold no trumps the hand is spoilt: same dealer deals again.
 *   A team with no stones left loses.
 */

export type Suit = 0 | 1 | 2 | 3; // ♠ ♥ ♦ ♣
export interface Card {
  suit: Suit;
  /** 7..14 (11 Jack, 12 Queen, 13 King, 14 Ace). */
  rank: number;
}
export interface Played {
  p: number;
  c: Card;
  /** Played face down (couldn't follow before trumps were revealed). */
  down: boolean;
}

export const STONES = 11;
export const MIN_BID = 160;
export const MAX_FOUR = 240;
export const MIN_EIGHT = 250;
export const MAX_BID = 300;
export const SUITS: Suit[] = [0, 1, 2, 3];

const POWER: Record<number, number> = { 7: 0, 8: 1, 12: 2, 13: 3, 10: 4, 14: 5, 9: 6, 11: 7 };
const POINTS: Record<number, number> = { 7: 0, 8: 0, 12: 2, 13: 3, 10: 10, 14: 11, 9: 20, 11: 30 };
export const power = (c: Card) => POWER[c.rank]!;
export const points = (c: Card) => POINTS[c.rank]!;

export const team = (p: number) => p % 2;
export const partner = (p: number) => (p + 2) % 4;
export const next = (p: number) => (p + 1) % 4;
export const same = (a: Card, b: Card | null | undefined) => !!b && a.suit === b.suit && a.rank === b.rank;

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

export type Stage = 'bid4' | 'indicator' | 'bid8' | 'play' | 'done' | 'thrown' | 'spoilt';

export interface Hand {
  dealer: number;
  /** Dealer's right: bids first and leads the first trick. */
  first: number;
  stage: Stage;
  hands: Card[][];
  rest: Card[][];
  turn: number;
  /** Last call per seat in the current round: a bid, 0 for pass, -1 not yet. */
  calls: number[];
  passed: boolean[];
  spoke: boolean[];
  /** Seat that made the current top bid, or -1. */
  bidder: number;
  bid: number;
  /** Eight-card round: turns taken, and the top eight-card bidder (-1 none). */
  eightTurns: number;
  eightBidder: number;
  trumper: number;
  /** -1 until the trump card is laid. */
  trump: Suit | -1;
  /** The face-down trump card, while it's set aside. */
  indicator: Card | null;
  open: boolean;
  trick: Played[];
  leader: number;
  trickNo: number;
  tricks: [number, number];
  points: [number, number];
  /** Cards everyone has seen played (face up, or turned up by a cut). */
  seen: Card[];
  voids: boolean[][];
  lastTrick: Played[];
}

export function startHand(dealer: number, rng: () => number): Hand {
  const deck = shuffle(newDeck(), rng);
  const first = next(dealer);
  const hands: Card[][] = [[], [], [], []];
  const rest: Card[][] = [[], [], [], []];
  for (let k = 0; k < 4; k++) {
    const p = (first + k) % 4;
    hands[p] = deck.slice(k * 4, k * 4 + 4);
    rest[p] = deck.slice(16 + k * 4, 16 + k * 4 + 4);
  }
  return {
    dealer,
    first,
    stage: 'bid4',
    hands,
    rest,
    turn: first,
    calls: [-1, -1, -1, -1],
    passed: [false, false, false, false],
    spoke: [false, false, false, false],
    bidder: -1,
    bid: 0,
    eightTurns: 0,
    eightBidder: -1,
    trumper: -1,
    trump: -1,
    indicator: null,
    open: false,
    trick: [],
    leader: first,
    trickNo: 0,
    tricks: [0, 0],
    points: [0, 0],
    seen: [],
    voids: [0, 1, 2, 3].map(() => [false, false, false, false]),
    lastTrick: [],
  };
}

// ——— Bidding ———

/** Bids seat p may make now, lowest first (empty: only a pass). */
export function bidOptions(h: Hand, p: number): number[] {
  if (p !== h.turn) return [];
  const out: number[] = [];
  if (h.stage === 'bid4') {
    for (let b = Math.max(MIN_BID, h.bid + 10); b <= MAX_FOUR; b += 10) {
      const partnerHigh = h.bidder === partner(p);
      if (b < 200 && (h.spoke[p] || partnerHigh)) continue;
      if (b >= 200 && partnerHigh && h.bid >= 200) continue;
      out.push(b);
    }
  } else if (h.stage === 'bid8') {
    if (h.eightBidder === partner(p)) return [];
    for (let b = Math.max(MIN_EIGHT, h.bid + 10); b <= MAX_BID; b += 10) out.push(b);
  }
  return out;
}

/** Seat p bids `amount` (0 passes). */
export function call(h: Hand, p: number, amount: number): void {
  if (p !== h.turn || (amount && !bidOptions(h, p).includes(amount))) throw new Error('illegal bid');
  h.calls[p] = amount;
  if (h.stage === 'bid4') {
    h.spoke[p] = true;
    if (amount) {
      h.bid = amount;
      h.bidder = p;
    } else h.passed[p] = true;
    const live = [0, 1, 2, 3].filter((q) => !h.passed[q]);
    if (!live.length) {
      h.stage = 'thrown';
      return;
    }
    if (h.bidder >= 0 && live.length === 1 && live[0] === h.bidder) {
      h.trumper = h.bidder;
      h.stage = 'indicator';
      h.turn = h.trumper;
      return;
    }
    let q = next(p);
    while (h.passed[q]) q = next(q);
    h.turn = q;
  } else if (h.stage === 'bid8') {
    if (amount) {
      h.bid = amount;
      h.eightBidder = p;
    }
    h.eightTurns++;
    if (h.eightTurns < 4) {
      h.turn = next(p);
      return;
    }
    if (h.eightBidder >= 0) {
      // The old trump card goes back; the new trumper lays another.
      h.hands[h.trumper]!.push(h.indicator!);
      h.indicator = null;
      h.trump = -1;
      h.trumper = h.eightBidder;
      h.bidder = h.eightBidder;
      h.stage = 'indicator';
      h.turn = h.trumper;
    } else beginPlay(h);
  }
}

/** The trumper lays card c face down as the trump card. */
export function layIndicator(h: Hand, c: Card): void {
  if (h.stage !== 'indicator' || !h.hands[h.trumper]!.some((x) => same(x, c))) throw new Error('illegal trump card');
  h.hands[h.trumper] = h.hands[h.trumper]!.filter((x) => !same(x, c));
  h.indicator = c;
  h.trump = c.suit;
  if (h.rest[0]!.length) {
    for (let p = 0; p < 4; p++) {
      h.hands[p] = h.hands[p]!.concat(h.rest[p]!);
      h.rest[p] = [];
    }
    h.stage = 'bid8';
    h.calls = [-1, -1, -1, -1];
    h.turn = h.trumper;
  } else beginPlay(h);
}

function beginPlay(h: Hand): void {
  const foes = [0, 1, 2, 3].filter((q) => team(q) !== team(h.trumper));
  if (foes.every((q) => !h.hands[q]!.some((c) => c.suit === h.trump))) {
    h.stage = 'spoilt';
    return;
  }
  h.stage = 'play';
  h.leader = h.first;
  h.turn = h.first;
}

// ——— Play ———

export const cardsLeft = (h: Hand, p: number) => h.hands[p]!.length + (p === h.trumper && h.indicator ? 1 : 0);

/** Cards seat p may play now (the trump card included where it can be played). */
export function legal(h: Hand, p: number): Card[] {
  const hand = h.hands[p]!;
  const ind = p === h.trumper ? h.indicator : null;
  if (!hand.length) return ind ? [ind] : [];
  if (!h.trick.length) {
    if (p === h.trumper && !h.open && h.trickNo === 0) {
      const plain = hand.filter((c) => c.suit !== h.trump);
      if (plain.length) return plain;
    }
    return hand.slice();
  }
  const led = h.trick[0]!.c.suit;
  const follow = hand.filter((c) => c.suit === led);
  if (follow.length) return follow;
  if (ind && !h.open) return [...hand.filter((c) => c.suit !== h.trump), ind];
  return hand.slice();
}

export const isLegal = (h: Hand, p: number, c: Card) => legal(h, p).some((x) => same(x, c));

/** Seat p plays c. Returns true when the trick is complete (call resolve next). */
export function play(h: Hand, p: number, c: Card): boolean {
  if (h.stage !== 'play' || p !== h.turn || h.trick.length >= 4 || !isLegal(h, p, c)) throw new Error('illegal play');
  const isInd = p === h.trumper && same(c, h.indicator);
  const led = h.trick[0]?.c.suit;
  const down = !h.open && led !== undefined && c.suit !== led;
  if (led !== undefined && c.suit !== led) h.voids[p]![led] = true;
  if (isInd) h.indicator = null;
  else h.hands[p] = h.hands[p]!.filter((x) => !same(x, c));
  h.trick.push({ p, c, down });
  if (!down) h.seen.push(c);
  if (isInd && !down) reveal(h); // the trump card led on the last trick
  if (h.trick.length === 4) return true;
  h.turn = next(p);
  return false;
}

function reveal(h: Hand): void {
  h.open = true;
  if (h.indicator) {
    h.hands[h.trumper]!.push(h.indicator);
    h.indicator = null;
  }
}

/** Does `a` beat `b`? trump is -1 when trumps don't count. */
export function beats(a: Card, b: Card, led: Suit, trump: Suit | -1): boolean {
  if (a.suit === b.suit) return power(a) > power(b);
  if (a.suit === trump) return true;
  if (b.suit === trump) return false;
  return a.suit === led && b.suit !== led;
}

/**
 * Who is winning, as seen with trumps `trump` (-1: closed and uncut, so
 * face-down cards can't win).
 */
export function winning(trick: Played[], trump: Suit | -1): Played {
  const led = trick[0]!.c.suit;
  return trick.reduce((best, x) => {
    if (x.down && trump < 0) return best;
    return beats(x.c, best.c, led, trump) ? x : best;
  });
}

export interface TrickResult {
  winner: number;
  /** A face-down trump won it and revealed trumps. */
  cut: boolean;
  /** Trumps were revealed by this trick (a cut, or after the first trick of a 250+ bid). */
  revealed: boolean;
  points: number;
  /** Face-down cards that stayed hidden. */
  hidden: number;
}

export function resolve(h: Hand): TrickResult {
  const wasOpen = h.open;
  const cut = !h.open && h.trick.some((x) => x.down && x.c.suit === h.trump);
  const active = h.open || cut ? h.trump : -1;
  const w = winning(h.trick, active).p;
  let hidden = 0;
  if (cut) {
    for (const x of h.trick) if (x.down) {
      h.seen.push(x.c);
      x.down = false;
    }
    reveal(h);
  } else hidden = h.trick.filter((x) => x.down).length;
  const pts = h.trick.reduce((t, x) => t + points(x.c), 0);
  h.points[team(w) as 0 | 1] += pts;
  h.tricks[team(w) as 0 | 1]++;
  h.trickNo++;
  if (!h.open && h.bid >= MIN_EIGHT && h.trickNo === 1) reveal(h);
  h.lastTrick = h.trick;
  h.trick = [];
  h.leader = w;
  h.turn = w;
  if (h.trickNo === 8) h.stage = 'done';
  return { winner: w, cut, revealed: !wasOpen && h.open, points: pts, hidden };
}

// ——— Scoring ———

export function stakes(bid: number): { win: number; lose: number } {
  if (bid >= MIN_EIGHT) return { win: 3, lose: 4 };
  if (bid >= 200) return { win: 2, lose: 3 };
  return { win: 1, lose: 2 };
}

export interface HandResult {
  made: boolean;
  /** The team that pays stones, and how many. */
  payer: number;
  stones: number;
  caps: boolean;
  trumperPoints: number;
}

export function handResult(h: Hand): HandResult {
  const t = team(h.trumper);
  const trumperPoints = h.points[t as 0 | 1];
  const made = trumperPoints >= h.bid;
  const s = stakes(h.bid);
  const winner = made ? t : 1 - t;
  const caps = h.tricks[winner as 0 | 1] === 8;
  return { made, payer: 1 - winner, stones: (made ? s.win : s.lose) + (caps ? 1 : 0), caps, trumperPoints };
}

export interface Match {
  level: Difficulty;
  stones: [number, number];
  hand: Hand;
  hands: number;
  over: boolean;
}

export function createMatch(rng: () => number, level: Difficulty): Match {
  return { level, stones: [STONES, STONES], hand: startHand(Math.floor(rng() * 4), rng), hands: 0, over: false };
}

/**
 * Settle the hand (played, thrown in or spoilt) and deal the next one.
 * Returns the result for a played hand, else null.
 */
export function finishHand(m: Match, rng: () => number): HandResult | null {
  const h = m.hand;
  let r: HandResult | null = null;
  let dealer = next(h.dealer);
  if (h.stage === 'done') {
    r = handResult(h);
    m.stones[r.payer as 0 | 1] = Math.max(0, m.stones[r.payer as 0 | 1] - r.stones);
    m.hands++;
  } else if (h.stage === 'spoilt') dealer = h.dealer;
  if (m.stones[0] <= 0 || m.stones[1] <= 0) m.over = true;
  else m.hand = startHand(dealer, rng);
  return r;
}

/** Final score: 10 per stone your team keeps, plus 50 for winning. */
export const matchScore = (m: Match) => m.stones[0] * 10 + (m.over && m.stones[0] > 0 ? 50 : 0);

/** Hand order on screen: alternating colours, strongest first. */
export function sortHand(cards: Card[], trump: Suit | -1): Card[] {
  const order: Suit[] = [0, 1, 3, 2];
  const r = (s: Suit) => (s === trump ? -1 : order.indexOf(s));
  return cards.slice().sort((a, b) => r(a.suit) - r(b.suit) || power(b) - power(a));
}

// ——— Computer players ———

const NOISE: Record<Difficulty, number> = { easy: 1.5, normal: 0.5, hard: 0.2 };
const BID_CAP: Record<Difficulty, number> = { easy: 190, normal: 220, hard: 240 };

/** How strong a hand is with suit s as trumps (roughly: likely winning tricks, weighted by points). */
export function strength(cards: Card[], s: Suit): number {
  let v = 0;
  const has = (suit: Suit, rank: number) => cards.some((c) => c.suit === suit && c.rank === rank);
  const trumps = cards.filter((c) => c.suit === s);
  v += trumps.length * 1.1;
  if (has(s, 11)) v += 2.4;
  if (has(s, 9)) v += has(s, 11) ? 1.8 : 0.9;
  if (has(s, 14)) v += 0.5;
  if (has(s, 10)) v += 0.3;
  for (const o of SUITS) {
    if (o === s) continue;
    if (has(o, 11)) v += 1.4;
    if (has(o, 11) && has(o, 9)) v += 0.9;
  }
  return v;
}

export function bestSuit(cards: Card[]): Suit {
  let best: Suit = cards[0]!.suit;
  let bv = -1;
  for (const s of SUITS) {
    if (!cards.some((c) => c.suit === s)) continue;
    const v = strength(cards, s);
    if (v > bv) {
      bv = v;
      best = s;
    }
  }
  return best;
}

/** A computer player's call: a bid, or 0 to pass. */
export function chooseCall(h: Hand, p: number, level: Difficulty, rng: () => number): number {
  const opts = bidOptions(h, p);
  if (!opts.length) return 0;
  const cards = h.hands[p]!;
  const v = strength(cards, bestSuit(cards)) + (rng() - 0.5) * NOISE[level];
  if (h.stage === 'bid8') {
    if (level === 'easy') return 0;
    // Only a commanding hand: four or more trumps headed by J 9, and more.
    return v >= (level === 'hard' ? 10.5 : 11.5) ? opts[0]! : 0;
  }
  if (v < 3.6) return 0;
  const limit = Math.min(BID_CAP[level], MIN_BID + Math.floor((v - 3.6) / 0.9) * 10);
  const ok = opts.filter((b) => b <= limit);
  return ok.length ? ok[0]! : 0;
}

/** The trump card a computer trumper lays: the lowest card of its best suit. */
export function chooseIndicator(h: Hand): Card {
  const cards = h.hands[h.trumper]!;
  const s = bestSuit(cards);
  return cards.filter((c) => c.suit === s).reduce((a, b) => (power(b) < power(a) ? b : a));
}

/** Cards of a suit seat p hasn't seen: played face down, or still in hands. */
function unseen(h: Hand, p: number, suit: Suit): Card[] {
  const out: Card[] = [];
  for (let rank = 7; rank <= 14; rank++) {
    const c = { suit, rank };
    if (h.seen.some((x) => same(x, c)) || h.hands[p]!.some((x) => same(x, c))) continue;
    if (p === h.trumper && same(c, h.indicator)) continue;
    out.push(c);
  }
  return out;
}

const isBoss = (h: Hand, p: number, c: Card) => unseen(h, p, c.suit).every((x) => power(x) < power(c));
const cheapest = (cards: Card[]) => cards.reduce((a, b) => (points(b) < points(a) || (points(b) === points(a) && power(b) < power(a)) ? b : a));
const weakest = (cards: Card[]) => cards.reduce((a, b) => (power(b) < power(a) ? b : a));
const richest = (cards: Card[]) => cards.reduce((a, b) => (points(b) > points(a) || (points(b) === points(a) && power(b) < power(a)) ? b : a));

/** The trump suit as seat p knows it (-1 if they don't). */
const knownTrump = (h: Hand, p: number): Suit | -1 => (h.open || p === h.trumper ? h.trump : -1);

/** Might a foe still to play beat `w`? */
function threatened(h: Hand, p: number, w: Card, level: Difficulty): boolean {
  const led = h.trick[0]!.c.suit;
  const foes: number[] = [];
  for (let q = next(p); q !== h.leader; q = next(q)) if (team(q) !== team(p)) foes.push(q);
  if (!foes.length) return false;
  const kt = knownTrump(h, p);
  const higher = unseen(h, p, w.suit).some((x) => power(x) > power(w));
  return foes.some((q) => {
    const v = h.voids[q]!;
    if (!v[led] && higher && w.suit === led) return true;
    if (w.suit === kt) return !v[w.suit] && higher;
    // A void foe may cut (if trumps are open, or by laying the trump card, or by luck).
    const voidNow = v[led] || level !== 'hard';
    return voidNow && (kt < 0 || unseen(h, p, kt as Suit).length > 0) && (h.open || q === h.trumper || level !== 'hard');
  });
}

function lead(h: Hand, p: number, level: Difficulty, cards: Card[]): Card {
  const kt = knownTrump(h, p);
  if (kt >= 0 && h.open && p === h.trumper) {
    const trumps = cards.filter((c) => c.suit === kt);
    if (trumps.length >= 2 && unseen(h, p, kt as Suit).length) {
      const top = trumps.reduce((a, b) => (power(b) > power(a) ? b : a));
      if (isBoss(h, p, top)) return top;
    }
  }
  const foes = [next(p), (p + 3) % 4];
  const safe = (s: Suit) => level !== 'hard' || !foes.some((q) => h.voids[q]![s]);
  const bosses = cards.filter((c) => c.suit !== kt && isBoss(h, p, c) && power(c) >= 5 && safe(c.suit));
  if (bosses.length) return richest(bosses);
  // Lead something cheap, from a suit where it won't expose a ten or ace.
  const plain = cards.filter((c) => c.suit !== kt);
  const pool = plain.length ? plain : cards;
  const low = pool.filter((c) => points(c) <= 3);
  return weakest(low.length ? low : pool);
}

/** The card a computer player at seat p plays. */
export function chooseCard(h: Hand, p: number, level: Difficulty, rng: () => number): Card {
  const cards = legal(h, p);
  if (cards.length === 1) return cards[0]!;
  if (level === 'easy' && rng() < 0.4) return cards[Math.floor(rng() * cards.length)]!;
  if (!h.trick.length) return lead(h, p, level, cards);

  const led = h.trick[0]!.c.suit;
  const kt = knownTrump(h, p);
  const w = winning(h.trick, h.open ? h.trump : -1);
  const last = h.trick.length === 3;
  const partnerWins = w.p === partner(p);
  const safe = partnerWins && (last || !threatened(h, p, w.c, level));
  const following = cards.some((c) => c.suit === led) && cards.every((c) => c.suit === led);
  const onTable = h.trick.reduce((t, x) => t + points(x.c), 0);
  const nonBoss = cards.filter((c) => !isBoss(h, p, c) || power(c) < 5);

  if (safe) {
    // Give partner points (but don't waste a trump on it).
    const pool = following || kt < 0 ? nonBoss : nonBoss.filter((c) => c.suit !== kt);
    return richest(pool.length ? pool : cards.filter((c) => c.suit !== kt).length ? cards.filter((c) => c.suit !== kt) : cards);
  }

  if (following) {
    const winners = cards.filter((c) => beats(c, w.c, led, h.open ? h.trump : -1));
    if (!winners.length) return cheapest(cards);
    if (last) return weakest(winners);
    const sure = winners.filter((c) => isBoss(h, p, c) && !threatened(h, p, c, level));
    if (sure.length) return weakest(sure);
    if (partnerWins) return cheapest(cards);
    return h.trick.length === 2 && onTable >= 10 ? weakest(winners) : cheapest(cards);
  }

  // Can't follow.
  if (kt >= 0) {
    const trumps = cards.filter((c) => c.suit === kt);
    const plain = cards.filter((c) => c.suit !== kt);
    const worth = onTable >= (level === 'hard' ? 10 : 11) || last || (h.trick.length === 1 && level === 'hard');
    if (trumps.length && worth && !partnerWins) {
      const win = trumps.filter((c) => beats(c, w.c, led, kt));
      if (win.length) return weakest(win);
    }
    return cheapest(plain.length ? plain : cards);
  }
  return cheapest(cards);
}
