import { createRng } from '../shared/math';

/** Hunt submarines you can't see: sonar says near or far, and you work out the place. */
export interface Level {
  ships: number;
  /** Strength of each submarine: "2" takes one direct hit, "3" takes two. */
  subs: number[];
  /** Squares a submarine can go each turn. */
  speed: number;
  turns: number;
  islands: number;
  /** How often a submarine in range fires. */
  fire: number;
}
export const LEVELS: Level[] = [
  { ships: 3, subs: [2], speed: 0, turns: 6, islands: 0, fire: 0 },
  { ships: 3, subs: [2], speed: 1, turns: 8, islands: 4, fire: 0 },
  { ships: 3, subs: [2], speed: 1, turns: 9, islands: 6, fire: 0.5 },
  { ships: 3, subs: [2, 2], speed: 1, turns: 11, islands: 6, fire: 0.4 },
  { ships: 2, subs: [2], speed: 1, turns: 9, islands: 8, fire: 0.5 },
  { ships: 3, subs: [3], speed: 1, turns: 9, islands: 5, fire: 0.7 },
  { ships: 3, subs: [2, 3], speed: 1, turns: 12, islands: 9, fire: 0.5 },
  { ships: 3, subs: [2, 2, 2], speed: 1, turns: 14, islands: 6, fire: 0.5 },
  { ships: 3, subs: [2], speed: 2, turns: 11, islands: 10, fire: 0.6 },
  { ships: 3, subs: [3, 3], speed: 1, turns: 14, islands: 8, fire: 0.7 },
  { ships: 2, subs: [2, 2], speed: 1, turns: 14, islands: 10, fire: 0.5 },
  { ships: 3, subs: [3, 2, 2], speed: 1, turns: 16, islands: 9, fire: 0.75 },
];
export const N = 9;
export const SONAR = 4;
export const THROW = 1;
export const MOVE = 2;
export const HULL = 3;
export interface Ship {
  at: number;
  hp: number;
  moved: boolean;
  acted: boolean;
}
export interface Sub {
  at: number;
  hp: number;
  /** Every square it could be in, from what you have heard. */
  maybe: Set<number>;
  /** Turns until it can fire again. */
  load: number;
  /** Heard close by this turn, so it runs. */
  scared: boolean;
}
export type Event = { kind: 'ping'; ship: number; heard: (number | null)[] } | { kind: 'charge'; at: number; hits: number[] } | { kind: 'fire'; sub: number; from: number; ship: number; hit: boolean };
export interface State {
  land: Uint8Array;
  ships: Ship[];
  subs: Sub[];
  turn: number;
  winner: boolean | null;
  lv: Level;
  rng: () => number;
}
export const far = (a: number, b: number) => Math.max(Math.abs((a % N) - (b % N)), Math.abs(Math.floor(a / N) - Math.floor(b / N)));
const ring = (c: number, r: number) => Array.from({ length: N * N }, (_, i) => i).filter((t) => far(c, t) <= r);
const NEAR = Array.from({ length: N * N }, (_, c) => ring(c, 1).filter((t) => t !== c));

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(seed * 271 + level);
  for (;;) {
    const land = new Uint8Array(N * N);
    for (let k = 0; k < lv.islands; k++) land[Math.floor(rng() * 72)] = 1;
    const sea = land.findIndex((v) => !v);
    const seen = new Set([sea]);
    for (const c of seen) for (const t of NEAR[c]!) if (!land[t]) seen.add(t);
    if (seen.size !== land.filter((v) => !v).length) continue;
    const ships = Array.from({ length: lv.ships }, (_, i) => ({ at: 72 + (lv.ships === 2 ? [2, 6] : [1, 4, 7])[i]!, hp: HULL, moved: false, acted: false }));
    const deep = [...seen].filter((c) => c < 45);
    const subs = lv.subs.map((hp): Sub => ({ at: deep.splice(Math.floor(rng() * deep.length), 1)[0]!, hp, maybe: new Set([...seen].filter((c) => c < 45)), load: 0, scared: false }));
    return { land, ships, subs, turn: 1, winner: null, lv, rng };
  }
}

/** Squares a ship or submarine can reach in so many steps. */
export function reach(s: State, from: number, steps: number, blocked: Set<number>): Set<number> {
  let edge = [from];
  const out = new Set(edge);
  for (let k = 0; k < steps; k++) {
    const next: number[] = [];
    for (const c of edge) for (const t of NEAR[c]!) if (!s.land[t] && !out.has(t) && !blocked.has(t)) {
      out.add(t);
      next.push(t);
    }
    edge = next;
  }
  return out;
}
const others = (s: State, i: number) => new Set(s.ships.filter((x, k) => k !== i && x.hp > 0).map((x) => x.at));
export const moves = (s: State, i: number) => (s.ships[i]!.moved || s.ships[i]!.hp <= 0 ? new Set<number>() : reach(s, s.ships[i]!.at, MOVE, others(s, i)));

export function sail(s: State, i: number, to: number): boolean {
  const x = s.ships[i]!;
  if (s.winner !== null || to === x.at || !moves(s, i).has(to)) return false;
  x.at = to;
  x.moved = true;
  return true;
}
const keep = (u: Sub, ok: (c: number) => boolean) => {
  for (const c of u.maybe) if (!ok(c)) u.maybe.delete(c);
};
/** Sonar hears how far, roughly: 1 is within two squares, 2 is three or four, 3 is nothing heard. */
export const band = (d: number) => (d <= 2 ? 1 : d <= SONAR ? 2 : 3);
/** What is heard of every submarine; null if it is already sunk. */
export function ping(s: State, i: number): Event | null {
  const x = s.ships[i]!;
  if (s.winner !== null || x.acted || x.hp <= 0) return null;
  x.acted = true;
  const heard = s.subs.map((u) => {
    if (u.hp <= 0) return null;
    const d = far(x.at, u.at);
    keep(u, (c) => band(far(x.at, c)) === band(d));
    if (d <= 2) u.scared = true;
    return band(d);
  });
  return { kind: 'ping', ship: i, heard };
}
/** A direct hit does 2 damage and a near one 1. */
export function charge(s: State, i: number, at: number): Event | null {
  const x = s.ships[i]!;
  if (s.winner !== null || x.acted || x.hp <= 0 || far(x.at, at) > THROW || s.land[at]) return null;
  x.acted = true;
  const hits = s.subs.map((u) => {
    if (u.hp <= 0) return 0;
    const d = far(at, u.at);
    const dmg = d === 0 ? 2 : d === 1 ? 1 : 0;
    u.hp -= dmg;
    keep(u, (c) => (dmg === 2 ? c === at : dmg === 1 ? far(c, at) === 1 : far(c, at) > 1));
    if (dmg) u.scared = true;
    return dmg;
  });
  if (s.subs.every((u) => u.hp <= 0)) s.winner = true;
  return { kind: 'charge', at, hits };
}
/** The submarines answer, then a new turn begins. */
export function endTurn(s: State): Event[] {
  const out: Event[] = [];
  if (s.winner !== null) return out;
  s.subs.forEach((u, k) => {
    if (u.hp <= 0) return;
    const alive = s.ships.filter((x) => x.hp > 0);
    const close = alive.filter((x) => far(x.at, u.at) <= 2).sort((a, b) => a.hp - b.hp)[0];
    if (close && u.load === 0 && s.rng() < s.lv.fire) {
      // A ship that kept moving is harder to hit.
      const hit = s.rng() < (close.moved ? 0.45 : 0.9);
      if (hit) close.hp--;
      u.load = 3;
      u.maybe = new Set([u.at]);
      out.push({ kind: 'fire', sub: k, from: u.at, ship: s.ships.indexOf(close), hit });
    } else u.load = Math.max(0, u.load - 1);
    if (s.lv.speed) {
      const near = (c: number) => Math.min(...alive.map((x) => far(x.at, c)));
      const block = new Set(alive.map((x) => x.at));
      const opts = [...reach(s, u.at, s.lv.speed, block)];
      const want = u.scared || u.load > 0 ? 9 : s.lv.fire ? 2 : 5;
      const value = (c: number) => -Math.abs(Math.min(near(c), want) - want) + s.rng() * 1.6;
      u.at = opts.map((c) => [c, value(c)] as const).sort((a, b) => b[1] - a[1])[0]![0];
      const next = new Set<number>();
      for (const c of u.maybe) for (const t of reach(s, c, s.lv.speed, block)) next.add(t);
      u.maybe = next;
    }
    u.scared = false;
  });
  for (const x of s.ships) x.moved = x.acted = false;
  s.turn++;
  if (s.ships.every((x) => x.hp <= 0) || s.turn > s.lv.turns) s.winner = false;
  return out;
}

/** A sound captain, used by tests and hints: spread out, listen, then close in. */
export function autoplay(s: State): void {
  s.ships.forEach((x, i) => {
    if (x.hp <= 0 || s.winner !== null) return;
    const live = s.subs.filter((u) => u.hp > 0).sort((a, b) => a.maybe.size - b.maybe.size);
    const u = live[i === 2 && live.length > 1 && live[0]!.maybe.size > 6 ? 1 : 0];
    if (!u) return;
    const cells = [...u.maybe];
    const spots = [x.at, ...moves(s, i)];
    // Best throw: the most likely damage over every square it may be in.
    let best = { v: -1, go: x.at, at: -1 };
    for (const go of new Set(spots)) for (const at of ring(go, THROW)) {
      if (s.land[at]) continue;
      const v = cells.reduce((a, c) => a + (c === at ? 2 : far(c, at) === 1 ? 0.9 : 0), 0) / cells.length;
      if (v > best.v) best = { v, go, at };
    }
    if (best.v >= 0.75 || (s.lv.turns - s.turn < 2 && best.v > 0.3)) {
      if (best.go !== x.at) sail(s, i, best.go);
      charge(s, i, best.at);
      return;
    }
    // Otherwise listen where the answer splits the possibilities most evenly.
    let pick = { v: Infinity, go: x.at };
    for (const go of new Set(spots)) {
      const n = [0, 0, 0, 0];
      for (const c of cells) n[band(far(go, c))]!++;
      const v = n.reduce((a, k) => a + k * k, 0) / cells.length;
      if (v < pick.v) pick = { v, go };
    }
    if (pick.go !== x.at) sail(s, i, pick.go);
    ping(s, i);
  });
}
export const starsFor = (s: State) => {
  const hurt = s.ships.reduce((a, x) => a + HULL - Math.max(0, x.hp), 0);
  return hurt === 0 && s.turn <= s.lv.turns * 0.7 ? 3 : hurt <= 2 ? 2 : 1;
};
