/**
 * Backgammon rules (public domain) and a one-ply computer player.
 *
 * - The board is stored from White's side: `pts[i]` is point i + 1, positive
 *   for White's checkers and negative for Black's. White moves 24 → 1 and
 *   bears off below 1; Black moves the other way.
 * - Moves are worked out in the mover's own numbering ("relative points"):
 *   25 is the bar, 1–6 the home board, 0 means borne off.
 * - A turn must use as many dice as possible; if only one die can be used,
 *   it must be the larger when that is possible. Doubles give four moves.
 * - Win points: 100 / 200 / 400 by level, doubled for a gammon (the loser
 *   bore off nothing) and tripled for a backgammon (…and still has a checker
 *   on the bar or in the winner's home board). No doubling cube.
 */
import type { Difficulty } from '../shared/difficulty';

export type Side = 0 | 1;
export const WHITE: Side = 0;
export const BLACK: Side = 1;
export const BAR = 25;
export const OFF = 0;
export const WIN_POINTS: Record<Difficulty, number> = { easy: 100, normal: 200, hard: 400 };

export interface State {
  pts: number[];
  bar: [number, number];
  off: [number, number];
  turn: Side;
}

/** One checker moved by one die, in the mover's relative points. */
export interface Step {
  from: number;
  to: number;
  die: number;
  hit: boolean;
}

export const other = (s: Side): Side => (s === 0 ? 1 : 0);
/** Board index of side `s`'s relative point p (1–24). */
export const idx = (s: Side, p: number) => (s === 0 ? p - 1 : 24 - p);
/** White's point number (1–24) of side `s`'s relative point p; bar/off unchanged. */
export const abs = (s: Side, p: number) => (p === BAR || p === OFF ? p : s === 0 ? p : 25 - p);
/** Relative point of side `s` for White's point number a (1–24). */
export const rel = (s: Side, a: number) => (s === 0 ? a : 25 - a);

export const count = (st: State, s: Side, p: number): number => {
  if (p === BAR) return st.bar[s];
  const v = st.pts[idx(s, p)]!;
  return s === 0 ? Math.max(v, 0) : Math.max(-v, 0);
};

export function newState(): State {
  const pts = new Array<number>(24).fill(0);
  // White: 2 on 24, 5 on 13, 3 on 8, 5 on 6. Black mirrors it.
  for (const [p, n] of [
    [24, 2],
    [13, 5],
    [8, 3],
    [6, 5],
  ] as const) {
    pts[p - 1] = n;
    pts[24 - p] = -n;
  }
  return { pts, bar: [0, 0], off: [0, 0], turn: WHITE };
}

export const cloneState = (st: State): State => ({ pts: [...st.pts], bar: [st.bar[0], st.bar[1]], off: [st.off[0], st.off[1]], turn: st.turn });
export const key = (st: State) => `${st.pts.join(',')}|${st.bar.join(',')}|${st.off.join(',')}`;

/** All checkers in the home board (none on the bar or above point 6)? */
export function allHome(st: State, s: Side): boolean {
  if (st.bar[s]) return false;
  for (let p = 7; p <= 24; p++) if (count(st, s, p)) return false;
  return true;
}

/** Single moves for the side to play using one die. */
export function stepsFor(st: State, die: number): Step[] {
  const s = st.turn;
  const o = other(s);
  const out: Step[] = [];
  const froms = st.bar[s] ? [BAR] : Array.from({ length: 24 }, (_, k) => 24 - k).filter((p) => count(st, s, p));
  const home = allHome(st, s);
  for (const from of froms) {
    const to = from - die;
    if (to >= 1) {
      const theirs = count(st, o, 25 - to);
      if (theirs >= 2) continue;
      out.push({ from, to, die, hit: theirs === 1 });
    } else if (home) {
      // Exact bear-off, or with a bigger die from the highest point.
      let higher = false;
      for (let p = from + 1; p <= 6; p++) if (count(st, s, p)) higher = true;
      if (to === 0 || !higher) out.push({ from, to: OFF, die, hit: false });
    }
  }
  return out;
}

export function applyStep(st: State, m: Step): void {
  const s = st.turn;
  const sign = s === 0 ? 1 : -1;
  if (m.from === BAR) st.bar[s]--;
  else st.pts[idx(s, m.from)]! -= sign;
  if (m.to === OFF) st.off[s]++;
  else {
    const i = idx(s, m.to);
    if (m.hit) {
      st.pts[i] = 0;
      st.bar[other(s)]++;
    }
    st.pts[i]! += sign;
  }
}

const after = (st: State, m: Step) => {
  const n = cloneState(st);
  applyStep(n, m);
  return n;
};
const removeOne = (dice: number[], d: number) => {
  const k = dice.indexOf(d);
  return [...dice.slice(0, k), ...dice.slice(k + 1)];
};
const unique = (dice: number[]) => [...new Set(dice)];

/** Most dice that can be used from here. */
export function maxDepth(st: State, dice: number[]): number {
  if (!dice.length || st.off[st.turn] === 15) return 0;
  let best = 0;
  for (const d of unique(dice))
    for (const m of stepsFor(st, d)) {
      best = Math.max(best, 1 + maxDepth(after(st, m), removeOne(dice, d)));
      if (best === dice.length) return best;
    }
  return best;
}

/** Steps allowed now, given the dice left (enforces the use-most-dice rules). */
export function legalSteps(st: State, dice: number[]): Step[] {
  const need = maxDepth(st, dice);
  if (!need) return [];
  const out: Step[] = [];
  for (const d of unique(dice))
    for (const m of stepsFor(st, d)) if (need === 1 || maxDepth(after(st, m), removeOne(dice, d)) >= need - 1) out.push(m);
  if (need === 1 && dice.length === 2 && dice[0] !== dice[1]) {
    const hi = Math.max(dice[0]!, dice[1]!);
    if (out.some((m) => m.die === hi)) return out.filter((m) => m.die === hi);
  }
  return out;
}

export const diceFor = (a: number, b: number) => (a === b ? [a, a, a, a] : [a, b]);
export const spendDie = removeOne;

/** Every distinct full play (by resulting position). */
export function allPlays(st: State, dice: number[]): { steps: Step[]; result: State }[] {
  const seen = new Map<string, { steps: Step[]; result: State }>();
  const walk = (cur: State, left: number[], steps: Step[]) => {
    const options = legalSteps(cur, left);
    if (!options.length) {
      const k = key(cur);
      if (!seen.has(k)) seen.set(k, { steps, result: cur });
      return;
    }
    for (const m of options) walk(after(cur, m), removeOne(left, m.die), [...steps, m]);
  };
  walk(st, dice, []);
  return [...seen.values()];
}

export function pips(st: State, s: Side): number {
  let n = st.bar[s] * 25;
  for (let p = 1; p <= 24; p++) n += p * count(st, s, p);
  return n;
}

export const winner = (st: State): Side | null => (st.off[0] === 15 ? 0 : st.off[1] === 15 ? 1 : null);

/** 1 single game, 2 gammon, 3 backgammon. */
export function winMultiplier(st: State, w: Side): number {
  const l = other(w);
  if (st.off[l]) return 1;
  if (st.bar[l]) return 3;
  // The winner's home board is the loser's points 19–24.
  for (let p = 19; p <= 24; p++) if (count(st, l, p)) return 3;
  return 2;
}

export const winPoints = (st: State, w: Side, level: Difficulty) => WIN_POINTS[level] * winMultiplier(st, w);

/** Rolls (of 36) that hit a blot `d` pips away, ignoring blocks. */
const SHOTS = [0, 11, 12, 14, 15, 15, 17, 6, 6, 5, 3, 2, 3, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 1];

/** Do the two sides still have to pass each other? */
export function contact(st: State): boolean {
  // White's rearmost checker vs Black's rearmost, both in White's numbering.
  let whiteBack = st.bar[0] ? 25 : 0;
  let blackBack = st.bar[1] ? 0 : 25;
  for (let a = 1; a <= 24; a++) {
    const v = st.pts[a - 1]!;
    if (v > 0) whiteBack = Math.max(whiteBack, a);
    if (v < 0) blackBack = Math.min(blackBack, a);
  }
  return whiteBack > blackBack;
}

/** How good `st` is for side `s` (bigger is better), after s has moved. */
export function evaluate(st: State, s: Side, level: Difficulty): number {
  const o = other(s);
  if (st.off[s] === 15) return 1e6;
  const race = pips(st, o) - pips(st, s);
  if (!contact(st)) return race * 2 + st.off[s] * 3;
  let score = race;
  let made = 0;
  let run = 0;
  let prime = 0;
  for (let p = 1; p <= 24; p++) {
    const n = count(st, s, p);
    if (n >= 2) {
      made++;
      score += p <= 6 ? 6 : p === 7 ? 5 : p >= 19 ? 4 : 2;
      run++;
      prime = Math.max(prime, run);
    } else run = 0;
    if (n === 1) {
      // Blot: how likely is it to be hit, and what would that cost?
      if (level === 'easy') score -= 4;
      else {
        let miss = 1;
        // Opponent checkers move up in our numbering, entering from 0.
        const shooters = new Set<number>();
        if (st.bar[o]) shooters.add(p);
        for (let q = 1; q < p; q++) if (count(st, o, 25 - q)) shooters.add(p - q);
        for (const d of shooters) if ((level === 'hard' || d <= 6)) miss *= 1 - (SHOTS[d] ?? 0) / 36;
        score -= (1 - miss) * (p + 6);
      }
    }
  }
  score += prime * prime * 1.5;
  // Checkers on the bar hurt more against a strong home board.
  let homeMade = 0;
  for (let p = 1; p <= 6; p++) if (count(st, s, p) >= 2) homeMade++;
  score += st.bar[o] * (6 + homeMade * 3);
  return score + made * 0.5;
}

export function bestPlay(st: State, dice: number[], level: Difficulty, rng: () => number): Step[] {
  const plays = allPlays(st, dice);
  if (level === 'easy' && rng() < 0.35) return plays[Math.floor(rng() * plays.length)]!.steps;
  let best = plays[0]!;
  let bestV = -Infinity;
  for (const pl of plays) {
    const v = evaluate(pl.result, st.turn, level) + rng() * 0.5;
    if (v > bestV) {
      bestV = v;
      best = pl;
    }
  }
  return best.steps;
}

export const rollDie = (rng: () => number) => 1 + Math.floor(rng() * 6);
