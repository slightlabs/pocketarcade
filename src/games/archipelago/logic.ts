import { createRng } from '../shared/math';

/** A small world of islands: explore, settle, build and out-sail your rivals. */
export type Build = 'port' | 'yard' | 'fort' | 'school';
export type Tech = 'sails' | 'guns' | 'trade';
export const BUILDS: Build[] = ['port', 'yard', 'fort', 'school'];
export const TECHS: Tech[] = ['sails', 'guns', 'trade'];
export const COST: Record<Build | 'ship', number> = { port: 8, yard: 9, fort: 6, school: 10, ship: 4 };
/** How far ships sail before better sails. */
const RANGE = 120;
/** Nobody attacks another captain before this turn. */
export const TRUCE = 7;
/** Science for the first, second and third discovery. */
export const STUDY = [6, 10, 14];
export interface Level {
  seed: number;
  islands: number;
  rivals: number;
  /** Islands to hold to win, and the turns you have. */
  hold: number;
  turns: number;
  /** Rival income against yours, and how often it lets a chance go by. */
  pace: number;
  slip: number;
  natives: number;
}
export const LEVELS: Level[] = [
  { seed: 1, islands: 8, rivals: 0, hold: 6, turns: 16, pace: 1, slip: 0, natives: 1 },
  { seed: 2, islands: 9, rivals: 1, hold: 6, turns: 18, pace: 0.55, slip: 0.5, natives: 1 },
  { seed: 3, islands: 10, rivals: 1, hold: 7, turns: 20, pace: 0.6, slip: 0.45, natives: 2 },
  { seed: 4, islands: 11, rivals: 1, hold: 7, turns: 20, pace: 0.7, slip: 0.4, natives: 2 },
  { seed: 5, islands: 12, rivals: 2, hold: 7, turns: 22, pace: 0.6, slip: 0.45, natives: 2 },
  { seed: 6, islands: 12, rivals: 1, hold: 8, turns: 22, pace: 0.85, slip: 0.25, natives: 3 },
  { seed: 7, islands: 13, rivals: 2, hold: 8, turns: 24, pace: 0.75, slip: 0.3, natives: 2 },
  { seed: 8, islands: 13, rivals: 1, hold: 9, turns: 24, pace: 1, slip: 0.1, natives: 3 },
  { seed: 9, islands: 14, rivals: 2, hold: 8, turns: 25, pace: 0.65, slip: 0.35, natives: 3 },
  { seed: 10, islands: 14, rivals: 3, hold: 7, turns: 24, pace: 0.7, slip: 0.3, natives: 2 },
  { seed: 11, islands: 15, rivals: 2, hold: 9, turns: 28, pace: 0.65, slip: 0.35, natives: 3 },
  { seed: 12, islands: 15, rivals: 3, hold: 8, turns: 28, pace: 0.65, slip: 0.35, natives: 3 },
];
export interface Island {
  x: number;
  y: number;
  slots: number;
  gold: boolean;
  /** -1 for nobody. */
  owner: number;
  ships: number;
  /** Ships that can still sail this turn. */
  ready: number;
  built: Build[];
  /** Ships launched here this turn. */
  launched: number;
  seen: boolean;
}
export interface Side {
  gold: number;
  science: number;
  tech: Tech[];
}
export interface State {
  isles: Island[];
  sides: Side[];
  turn: number;
  news: { from: number; to: number; who: number; won: boolean }[];
  over: boolean;
  winner: number;
  lv: Level;
  rng: () => number;
}
function scatter(lv: Level, map: () => number): Island[] {
  const isles: Island[] = [];
  for (let gap = 96; isles.length < lv.islands; gap -= 0.02) {
    const x = 34 + map() * 292;
    const y = 99 + map() * 270;
    if (isles.some((o) => Math.hypot(o.x - x, o.y - y) < gap)) continue;
    isles.push({ x, y, slots: 1 + Math.floor(map() * 3), gold: map() < 0.3, owner: -1, ships: Math.max(0, lv.natives + Math.floor(map() * 3) - 1), ready: 0, built: [], launched: 0, seen: false });
  }
  return isles;
}
/** Every island must be reachable without any discoveries. */
function joined(isles: Island[]): boolean {
  const seen = new Set([0]);
  for (const a of seen) isles.forEach((o, b) => {
    if (Math.hypot(o.x - isles[a]!.x, o.y - isles[a]!.y) <= RANGE) seen.add(b);
  });
  return seen.size === isles.length;
}
export function create(level: number, seed = 1): State {
  const lv = LEVELS[level]!;
  const map = createRng(lv.seed * 6151);
  let isles = scatter(lv, map);
  while (!joined(isles)) isles = scatter(lv, map);
  // Homes lie as far apart as the map allows, yours lowest.
  const homes = [isles.reduce((a, o, i) => (o.y > isles[a]!.y ? i : a), 0)];
  while (homes.length <= lv.rivals) {
    const room = (i: number) => Math.min(...homes.map((h) => Math.hypot(isles[h]!.x - isles[i]!.x, isles[h]!.y - isles[i]!.y)));
    homes.push(isles.reduce((a, _, i) => (room(i) > room(a) ? i : a), 0));
  }
  homes.forEach((h, who) => Object.assign(isles[h]!, { owner: who, ships: 4, ready: 4, slots: 4, gold: false, built: ['port', 'yard'] }));
  const s: State = { isles, sides: homes.map(() => ({ gold: 8, science: 0, tech: [] })), turn: 1, news: [], over: false, winner: -1, lv, rng: createRng(seed * 13 + level) };
  look(s);
  return s;
}
export const range = (s: State, who: number) => (s.sides[who]!.tech.includes('sails') ? 165 : RANGE);
export const gap = (s: State, a: number, b: number) => Math.hypot(s.isles[a]!.x - s.isles[b]!.x, s.isles[a]!.y - s.isles[b]!.y);
export const reach = (s: State, from: number, to: number) => from !== to && gap(s, from, to) <= range(s, s.isles[from]!.owner);
export const count = (s: State, who: number) => s.isles.filter((o) => o.owner === who).length;
export const income = (s: State, who: number) => {
  const trade = s.sides[who]!.tech.includes('trade') ? 1 : 0;
  return s.isles.reduce((a, o) => a + (o.owner === who ? 1 + (o.built.includes('port') ? 2 + trade + (o.gold ? 1 : 0) : 0) : 0), 0);
};
export const learning = (s: State, who: number) => s.isles.filter((o) => o.owner === who && o.built.includes('school')).length;
function look(s: State): void {
  s.isles.forEach((o, i) => {
    if (s.isles.some((h, j) => h.owner === 0 && gap(s, i, j) <= range(s, 0) * 1.25)) o.seen = true;
  });
}
/** Strength each side brings if `n` ships sail from one island to another. */
export function odds(s: State, from: number, to: number, n: number): { attack: number; defend: number } {
  const a = s.isles[from]!;
  const d = s.isles[to]!;
  const guns = (who: number) => (who >= 0 && s.sides[who]!.tech.includes('guns') ? 1.25 : 1);
  return { attack: n * guns(a.owner), defend: d.ships * guns(d.owner) * (d.built.includes('fort') ? 1.6 : 1) };
}
export const truce = (s: State, from: number, to: number) => s.turn < TRUCE && s.isles[to]!.owner >= 0 && s.isles[to]!.owner !== s.isles[from]!.owner;
export function sail(s: State, from: number, to: number, n: number): boolean {
  const a = s.isles[from]!;
  const d = s.isles[to]!;
  if (s.over || n < 1 || n > a.ready || !reach(s, from, to) || truce(s, from, to)) return false;
  const who = a.owner;
  a.ships -= n;
  a.ready -= n;
  let won = true;
  if (d.owner === who) d.ships += n;
  else {
    const { attack, defend } = odds(s, from, to, n);
    won = attack > defend;
    if (won) {
      d.ships = Math.max(1, Math.round(n * (1 - defend / attack)));
      d.owner = who;
      d.ready = 0;
      d.launched = 0;
      // Walls and slipways don't survive a landing.
      d.built = d.built.filter((b) => b === 'port' || b === 'school');
    } else {
      d.ships = defend ? Math.max(1, Math.round(d.ships * (1 - attack / defend))) : d.ships;
      d.ready = Math.min(d.ready, d.ships);
    }
  }
  s.news.push({ from, to, who, won });
  look(s);
  check(s);
  return true;
}
export function build(s: State, at: number, what: Build | 'ship'): boolean {
  const o = s.isles[at]!;
  if (s.over || o.owner < 0) return false;
  const side = s.sides[o.owner]!;
  if (side.gold < COST[what]) return false;
  if (what === 'ship') {
    if (!o.built.includes('yard') || o.launched >= 3) return false;
    o.ships++;
    o.launched++;
  } else {
    if (o.built.includes(what) || o.built.length >= o.slots) return false;
    o.built.push(what);
  }
  side.gold -= COST[what];
  return true;
}
export const price = (side: Side) => STUDY[side.tech.length] ?? Infinity;
export function learn(s: State, who: number, tech: Tech): boolean {
  const side = s.sides[who]!;
  if (s.over || side.tech.includes(tech) || side.science < price(side)) return false;
  side.science -= price(side);
  side.tech.push(tech);
  look(s);
  return true;
}
function check(s: State): void {
  const top = s.sides.findIndex((_, who) => count(s, who) >= s.lv.hold);
  if (top >= 0 || !count(s, 0)) {
    s.over = true;
    s.winner = top;
  }
}
/** A sensible turn for anyone, also used to prove that a level can be won. */
export function manage(s: State, who: number, slip = 0): void {
  const side = s.sides[who]!;
  const mine = () => s.isles.flatMap((o, i) => (o.owner === who ? [i] : []));
  const foes = (i: number) => s.isles.flatMap((o, j) => (o.owner !== who && o.owner >= 0 && gap(s, i, j) <= range(s, o.owner) ? [j] : []));
  for (const t of ['trade', 'guns', 'sails'] as const) learn(s, who, t);
  // Attack where the prize is best for the ships it takes; several islands can join in one after another.
  for (let k = 0; k < 12 && !s.over; k++) {
    let best: [number, number, number] | null = null;
    let top = 0;
    for (const i of mine()) for (let j = 0; j < s.isles.length; j++) {
      const a = s.isles[i]!;
      const d = s.isles[j]!;
      if (d.owner === who || !a.ready || !reach(s, i, j) || truce(s, i, j)) continue;
      const danger = Math.max(0, ...foes(i).map((f) => s.isles[f]!.ships * 0.5));
      const per = odds(s, i, j, 1);
      const n = Math.floor((per.defend * 1.15) / per.attack) + 1;
      if (n > a.ready || a.ships - n < Math.floor(danger) * (a.built.length ? 1 : 0.4)) continue;
      const v = (3 + d.slots + (d.gold ? 2 : 0) + d.built.length * 2 + (d.owner >= 0 ? 2 : 0)) / (n + 1);
      if (v > top) {
        top = v;
        best = [i, j, n];
      }
    }
    if (!best) break;
    if (s.rng() < slip) break;
    // Send all that can be spared, so the landing holds.
    sail(s, best[0], best[1], Math.min(s.isles[best[0]]!.ready, Math.max(best[2], Math.ceil(s.isles[best[0]]!.ready * 0.6))));
  }
  if (s.over) return;
  // Ships behind the lines move up to where they are needed.
  const front = (i: number) => Math.min(...s.isles.flatMap((o, j) => (o.owner !== who ? [gap(s, i, j)] : [])));
  for (const i of mine()) {
    const a = s.isles[i]!;
    const to = mine().filter((j) => reach(s, i, j)).sort((p, q) => front(p) - front(q))[0];
    if (a.ready > 1 && to !== undefined && front(to) < front(i) - 8) sail(s, i, to, a.ready - 1);
  }
  const left = s.lv.turns - s.turn;
  for (const i of mine()) if (s.isles[i]!.built.length < s.isles[i]!.slots && left > 5) {
    if (!s.isles[i]!.built.includes('port')) build(s, i, 'port');
    else if (learning(s, who) < 2 && left > 12) build(s, i, 'school');
  }
  const yards = mine().filter((i) => s.isles[i]!.built.includes('yard')).sort((p, q) => front(p) - front(q));
  for (const i of yards) while (build(s, i, 'ship'));
  if (side.gold >= COST.yard + COST.ship) {
    const spot = mine().filter((i) => s.isles[i]!.built.length < s.isles[i]!.slots).sort((p, q) => front(p) - front(q))[0];
    if (spot !== undefined) build(s, spot, 'yard');
  }
}
function pay(s: State, who: number): void {
  const side = s.sides[who]!;
  side.gold += Math.round(income(s, who) * (who ? s.lv.pace : 1));
  side.science += learning(s, who);
  for (const o of s.isles) if (o.owner === who) {
    o.ready = o.ships;
    o.launched = 0;
  }
}
export function endTurn(s: State): void {
  if (s.over) return;
  s.news = [];
  for (let who = 1; who < s.sides.length && !s.over; who++) if (count(s, who)) {
    manage(s, who, s.lv.slip);
    if (!s.over) pay(s, who);
  }
  if (s.over) return;
  if (++s.turn > s.lv.turns) {
    s.over = true;
    return;
  }
  pay(s, 0);
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (!s.over) return null;
  const left = s.lv.turns - s.turn;
  return { won: s.winner === 0, stars: s.winner !== 0 ? 0 : left >= s.lv.turns * 0.35 ? 3 : left >= s.lv.turns * 0.15 ? 2 : 1 };
}
