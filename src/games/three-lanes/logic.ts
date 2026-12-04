/**
 * Three Lanes rules: a card duel of bluffing and budgeting.
 *
 * - You and the computer each hold the cards 1–9. There are three lanes, each
 *   worth some points (shown from the start).
 * - Each round both players secretly put one card into a lane, then both are
 *   revealed. A lane holds at most four of each player's cards.
 * - After nine rounds every card is down. In each lane the higher total takes
 *   its points (in a "low" lane, the lower total does). Ties score nothing.
 * - A match is three hands. Points: lane points × 50, plus 300 for each hand won.
 * - Pure: the computer's choices come from simulations, seeded for tests.
 */
import type { Difficulty } from '../shared/difficulty';

export const CARDS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const LANE_CAP = 4;
export const HANDS = 3;

export interface Lane {
  value: number;
  /** In a low lane, the smaller total wins. */
  low: boolean;
  you: number[];
  cpu: number[];
}

export interface Hand {
  lanes: Lane[];
  yourCards: number[];
  cpuCards: number[];
  round: number;
}

export interface LanesState {
  hand: Hand;
  handNo: number;
  /** Lane points won so far, and hands won, over the match. */
  you: { points: number; hands: number };
  cpu: { points: number; hands: number };
  /** The last reveal, for the animation. */
  last: { you: { card: number; lane: number }; cpu: { card: number; lane: number } } | null;
  handOver: boolean;
  done: boolean;
  difficulty: Difficulty;
}

export const total = (cards: number[]) => cards.reduce((a, b) => a + b, 0);

export function newHand(rng: () => number, handNo: number): Hand {
  // Lane values add up to 10, so every hand is worth the same.
  const splits = [
    [2, 3, 5],
    [2, 4, 4],
    [3, 3, 4],
    [1, 4, 5],
    [2, 2, 6],
    [1, 3, 6],
  ];
  const vals = splits[Math.floor(rng() * splits.length)]!.slice();
  for (let k = vals.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [vals[k], vals[j]] = [vals[j]!, vals[k]!];
  }
  // From the second hand on, one lane may reward the lower total.
  const lowLane = handNo >= 2 && rng() < 0.6 ? Math.floor(rng() * 3) : -1;
  return {
    lanes: vals.map((value, i) => ({ value, low: i === lowLane, you: [], cpu: [] })),
    yourCards: CARDS.slice(),
    cpuCards: CARDS.slice(),
    round: 1,
  };
}

export function createLanes(rng: () => number, difficulty: Difficulty = 'normal'): LanesState {
  return {
    hand: newHand(rng, 1),
    handNo: 1,
    you: { points: 0, hands: 0 },
    cpu: { points: 0, hands: 0 },
    last: null,
    handOver: false,
    done: false,
    difficulty,
  };
}

/** Lanes where a side may still play. */
export const openLanes = (h: Hand, side: 'you' | 'cpu') => h.lanes.flatMap((l, i) => (l[side].length < LANE_CAP ? [i] : []));

/** Points each side would take from the lanes as they stand. */
export function scoreLanes(lanes: Lane[]): { you: number; cpu: number } {
  let you = 0;
  let cpu = 0;
  for (const l of lanes) {
    const a = total(l.you);
    const b = total(l.cpu);
    if (a === b) continue;
    if (a > b !== l.low) you += l.value;
    else cpu += l.value;
  }
  return { you, cpu };
}

/** Play one round. Returns false if the move is illegal. */
export function playRound(s: LanesState, card: number, lane: number, cpu: { card: number; lane: number }): boolean {
  const h = s.hand;
  if (s.done || s.handOver || !h.yourCards.includes(card) || h.lanes[lane]!.you.length >= LANE_CAP) return false;
  h.yourCards = h.yourCards.filter((c) => c !== card);
  h.cpuCards = h.cpuCards.filter((c) => c !== cpu.card);
  h.lanes[lane]!.you.push(card);
  h.lanes[cpu.lane]!.cpu.push(cpu.card);
  s.last = { you: { card, lane }, cpu };
  h.round++;
  if (!h.yourCards.length) {
    const r = scoreLanes(h.lanes);
    s.you.points += r.you;
    s.cpu.points += r.cpu;
    if (r.you > r.cpu) s.you.hands++;
    else if (r.cpu > r.you) s.cpu.hands++;
    s.handOver = true;
    if (s.handNo >= HANDS) s.done = true;
  }
  return true;
}

export function nextHand(s: LanesState, rng: () => number): void {
  if (!s.handOver || s.done) return;
  s.handNo++;
  s.hand = newHand(rng, s.handNo);
  s.handOver = false;
  s.last = null;
}

export const matchScore = (s: LanesState) => s.you.points * 50 + s.you.hands * 300;

// ---------- computer player ----------

const SIMS: Record<Difficulty, number> = { easy: 12, normal: 60, hard: 160 };

/**
 * Pick a lane for a card in a simulated future. Random play is the simple
 * model; the smarter one (used by Hard) sends big cards to valuable lanes and
 * small cards to a low lane, like a sensible player would.
 */
function rolloutLane(lanes: Lane[], open: number[], card: number, smart: boolean, rng: () => number): number {
  if (!smart) return open[Math.floor(rng() * open.length)]!;
  const weights = open.map((i) => {
    const l = lanes[i]!;
    return l.low ? (card <= 3 ? l.value * 2 : 0.2) : l.value * (0.4 + card / 9);
  });
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let k = 0; k < open.length; k++) if ((r -= weights[k]!) <= 0) return open[k]!;
  return open[open.length - 1]!;
}

/** Play out the rest of a hand, from the computer's view. Returns cpu − you lane points. */
function rollout(h: Hand, rng: () => number, smart = false): number {
  const lanes = h.lanes.map((l) => ({ ...l, you: l.you.slice(), cpu: l.cpu.slice() }));
  const you = h.yourCards.slice();
  const cpu = h.cpuCards.slice();
  const pick = <T>(a: T[]) => a.splice(Math.floor(rng() * a.length), 1)[0]!;
  while (you.length || cpu.length) {
    for (const [cards, side] of [
      [you, 'you'],
      [cpu, 'cpu'],
    ] as const) {
      if (!cards.length) continue;
      const open = lanes.flatMap((l, i) => (l[side].length < LANE_CAP ? [i] : []));
      const card = pick(cards);
      lanes[rolloutLane(lanes, open, card, smart, rng)]![side].push(card);
    }
  }
  const r = scoreLanes(lanes);
  return r.cpu - r.you;
}

/**
 * The computer's card and lane for this round, chosen without seeing yours:
 * it tries each option against many random futures (including your hidden
 * card this round) and keeps the one that does best on average.
 */
export function cpuChoice(s: LanesState, rng: () => number): { card: number; lane: number } {
  const h = s.hand;
  const options: { card: number; lane: number }[] = [];
  for (const card of h.cpuCards) for (const lane of openLanes(h, 'cpu')) options.push({ card, lane });
  if (s.difficulty === 'easy' && rng() < 0.35) return options[Math.floor(rng() * options.length)]!;
  const sims = SIMS[s.difficulty];
  let best = options[0]!;
  let bestV = -Infinity;
  for (const o of options) {
    let sum = 0;
    for (let k = 0; k < sims; k++) {
      // Your card this round is unknown: deal you a random one into a random open lane.
      const lanes = h.lanes.map((l) => ({ ...l, you: l.you.slice(), cpu: l.cpu.slice() }));
      const yours = h.yourCards.slice();
      const yc = yours.splice(Math.floor(rng() * yours.length), 1)[0]!;
      const smart = s.difficulty === 'hard';
      const yOpen = lanes.flatMap((l, i) => (l.you.length < LANE_CAP ? [i] : []));
      lanes[rolloutLane(lanes, yOpen, yc, smart, rng)]!.you.push(yc);
      lanes[o.lane]!.cpu.push(o.card);
      sum += rollout({ lanes, yourCards: yours, cpuCards: h.cpuCards.filter((c) => c !== o.card), round: h.round + 1 }, rng, smart);
    }
    const v = sum / sims + rng() * 0.01;
    if (v > bestV) {
      bestV = v;
      best = o;
    }
  }
  return best;
}
