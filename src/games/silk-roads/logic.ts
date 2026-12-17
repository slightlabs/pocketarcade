import { createRng } from '../shared/math';

/** Claim roads between market towns to fill your contracts before rivals take them. */
export interface Level {
  seed: number;
  towns: number;
  rivals: number;
  turns: number;
  contracts: number;
  /** How often a rival makes a poor choice, and whether they block you on purpose. */
  slip: number;
  mean: number;
  coins: number;
}
export const LEVELS: Level[] = [
  { seed: 1, towns: 9, rivals: 1, turns: 14, contracts: 2, slip: 0.5, mean: 0, coins: 5 },
  { seed: 2, towns: 10, rivals: 1, turns: 15, contracts: 3, slip: 0.35, mean: 0, coins: 5 },
  { seed: 3, towns: 11, rivals: 1, turns: 16, contracts: 3, slip: 0.25, mean: 0, coins: 5 },
  { seed: 4, towns: 12, rivals: 2, turns: 15, contracts: 3, slip: 0.45, mean: 0, coins: 5 },
  { seed: 5, towns: 12, rivals: 1, turns: 17, contracts: 4, slip: 0.15, mean: 0.2, coins: 5 },
  { seed: 6, towns: 13, rivals: 2, turns: 16, contracts: 3, slip: 0.3, mean: 0.1, coins: 5 },
  { seed: 7, towns: 13, rivals: 2, turns: 17, contracts: 4, slip: 0.35, mean: 0.1, coins: 5 },
  { seed: 8, towns: 14, rivals: 1, turns: 19, contracts: 4, slip: 0.1, mean: 0.4, coins: 4 },
  { seed: 9, towns: 14, rivals: 2, turns: 18, contracts: 4, slip: 0.3, mean: 0.2, coins: 5 },
  { seed: 10, towns: 14, rivals: 3, turns: 16, contracts: 3, slip: 0.4, mean: 0.1, coins: 5 },
  { seed: 11, towns: 15, rivals: 2, turns: 19, contracts: 4, slip: 0.3, mean: 0.3, coins: 4 },
  { seed: 12, towns: 15, rivals: 3, turns: 18, contracts: 4, slip: 0.35, mean: 0.2, coins: 5 },
];
/** Points for claiming a road of each length. */
export const POINTS = [0, 1, 2, 4, 7];
export interface Town {
  x: number;
  y: number;
}
export interface Road {
  a: number;
  b: number;
  len: number;
  owner: number;
}
export interface Contract {
  a: number;
  b: number;
  pays: number;
  done: boolean;
}
export interface Player {
  coins: number;
  points: number;
  contracts: Contract[];
}
export interface State {
  towns: Town[];
  roads: Road[];
  players: Player[];
  turn: number;
  round: number;
  over: boolean;
  last: { who: number; road: number } | null;
  lv: Level;
  rng: () => number;
}
/** Cheapest way to join two towns for a player: own roads are free, others' are shut. */
export function route(s: State, who: number, from: number, to: number, skip = -1): { cost: number; roads: number[] } | null {
  const cost = s.towns.map(() => Infinity);
  const via = s.towns.map(() => -1);
  cost[from] = 0;
  const open = new Set([from]);
  while (open.size) {
    const c = [...open].reduce((a, b) => (cost[b]! < cost[a]! ? b : a));
    open.delete(c);
    if (c === to) break;
    s.roads.forEach((r, i) => {
      if (i === skip || (r.a !== c && r.b !== c) || (r.owner >= 0 && r.owner !== who)) return;
      const t = r.a === c ? r.b : r.a;
      const v = cost[c]! + (r.owner === who ? 0 : r.len + 0.01);
      if (v < cost[t]!) {
        cost[t] = v;
        via[t] = i;
        open.add(t);
      }
    });
  }
  if (cost[to] === Infinity) return null;
  const roads: number[] = [];
  for (let c = to; c !== from; ) {
    const r = s.roads[via[c]!]!;
    if (r.owner !== who) roads.push(via[c]!);
    c = r.a === c ? r.b : r.a;
  }
  return { cost: Math.round(cost[to]!), roads };
}
export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const map = createRng(lv.seed * 2311);
  const towns: Town[] = [];
  for (let gap = 82; towns.length < lv.towns; gap -= 0.02) {
    const t = { x: 32 + map() * 296, y: 82 + map() * 290 };
    if (towns.every((o) => Math.hypot(o.x - t.x, o.y - t.y) > gap)) towns.push(t);
  }
  const far = (a: number, b: number) => Math.hypot(towns[a]!.x - towns[b]!.x, towns[a]!.y - towns[b]!.y);
  const roads: Road[] = [];
  const side = (p: number, q: number, z: number) => Math.sign((towns[q]!.x - towns[p]!.x) * (towns[z]!.y - towns[p]!.y) - (towns[q]!.y - towns[p]!.y) * (towns[z]!.x - towns[p]!.x));
  const pairs = towns.flatMap((_, a) => towns.flatMap((__, b) => (b > a ? [[a, b] as const] : []))).sort((p, q) => far(...p) - far(...q));
  const degree = towns.map(() => 0);
  for (const [a, b] of pairs) {
    if (far(a, b) > 165 || degree[a]! > 4 || degree[b]! > 4) continue;
    if (roads.some((r) => ![r.a, r.b].some((v) => v === a || v === b) && side(a, b, r.a) !== side(a, b, r.b) && side(r.a, r.b, a) !== side(r.a, r.b, b))) continue;
    // No road may brush past a third town.
    if (towns.some((t, i) => i !== a && i !== b && Math.abs((towns[b]!.x - towns[a]!.x) * (towns[a]!.y - t.y) - (towns[a]!.x - t.x) * (towns[b]!.y - towns[a]!.y)) / far(a, b) < 20 && far(a, i) < far(a, b) && far(b, i) < far(a, b))) continue;
    roads.push({ a, b, len: Math.min(4, Math.max(1, Math.round(far(a, b) / 36) - 1)), owner: -1 });
    degree[a]!++;
    degree[b]!++;
  }
  const rng = createRng(seed * 83 + level);
  const s: State = { towns, roads, players: [], turn: 0, round: 1, over: false, last: null, lv, rng };
  const used = new Set<string>();
  for (let p = 0; p <= lv.rivals; p++) {
    const contracts: Contract[] = [];
    for (let k = 0; contracts.length < lv.contracts; k++) {
      const a = Math.floor(rng() * towns.length);
      const b = Math.floor(rng() * towns.length);
      const r = a !== b && route(s, p, a, b);
      const id = [a, b].sort((x, y) => x - y).join('-');
      if (!r || used.has(id) || (k < 200 && (r.cost < 4 || r.cost > 9 || r.roads.length < 2))) continue;
      used.add(id);
      contracts.push({ a, b, pays: r.cost + 3, done: false });
    }
    s.players.push({ coins: lv.coins + p, points: 0, contracts });
  }
  return s;
}
/** Coins from a turn spent trading: three, and one more for every contract filled. */
export const trade = (s: State, who = s.turn) => 3 + s.players[who]!.contracts.filter((c) => c.done).length;
/** Take a road, or trade for coins with -1. */
export function play(s: State, road: number): boolean {
  if (s.over) return false;
  const p = s.players[s.turn]!;
  if (road < 0) p.coins += trade(s);
  else {
    const r = s.roads[road];
    if (!r || r.owner >= 0 || p.coins < r.len) return false;
    p.coins -= r.len;
    p.points += POINTS[r.len]!;
    r.owner = s.turn;
    s.last = { who: s.turn, road };
    for (const c of p.contracts) if (!c.done && route(s, s.turn, c.a, c.b)?.cost === 0) {
      c.done = true;
      p.points += c.pays;
    }
  }
  s.turn = (s.turn + 1) % s.players.length;
  if (s.turn === 0 && ++s.round > s.lv.turns) {
    s.over = true;
    // Contracts left open cost half of what they would have paid.
    for (const q of s.players) for (const c of q.contracts) if (!c.done) q.points -= Math.floor(c.pays / 2);
  }
  return true;
}
/** A road to claim, or -1 to trade. */
export function think(s: State, slip = 0, mean = 0): number {
  const me = s.turn;
  const p = s.players[me]!;
  const left = s.lv.turns - s.round + 1;
  if (s.rng() < slip) {
    const cheap = s.roads.flatMap((r, i) => (r.owner < 0 && r.len <= p.coins ? [i] : []));
    if (cheap.length && s.rng() < 0.5) return cheap[Math.floor(s.rng() * cheap.length)]!;
    return -1;
  }
  const score = s.roads.map(() => 0);
  for (const c of p.contracts) {
    if (c.done) continue;
    const r = route(s, me, c.a, c.b);
    if (!r || r.roads.length > left) continue;
    for (const i of r.roads) {
      // Roads with no good way round are urgent.
      const round = route(s, me, c.a, c.b, i);
      const risk = round ? Math.min(6, round.cost - r.cost) : 8;
      score[i]! += (c.pays * 1.5) / (r.cost + 1) + risk * 0.5 * s.lv.rivals + (r.roads.length === 1 ? 3 : 0);
    }
  }
  if (mean > 0 && s.rng() < mean) for (const c of s.players[0]!.contracts) if (me && !c.done) {
    const r = route(s, 0, c.a, c.b);
    for (const i of r?.roads ?? []) score[i]! += 2.5;
  }
  let best = -1;
  let top = 0;
  s.roads.forEach((r, i) => {
    if (r.owner >= 0) return;
    const v = score[i]! + (score[i] ? POINTS[r.len]! * 0.2 : 0);
    if (v > top) {
      top = v;
      best = i;
    }
  });
  if (best >= 0) return p.coins >= s.roads[best]!.len ? best : -1;
  // Contracts are settled: long roads are worth the most points.
  const long = s.roads.flatMap((r, i) => (r.owner < 0 ? [i] : [])).sort((a, b) => s.roads[b]!.len - s.roads[a]!.len);
  const now = long.find((i) => s.roads[i]!.len <= p.coins);
  if (now === undefined) return -1;
  return s.roads[now]!.len === 4 || left <= 2 || !long.some((i) => s.roads[i]!.len > s.roads[now]!.len) ? now : -1;
}
export function result(s: State): { won: boolean; stars: number } | null {
  if (!s.over) return null;
  const lead = s.players[0]!.points - Math.max(...s.players.slice(1).map((p) => p.points));
  const all = s.players[0]!.contracts.every((c) => c.done);
  return { won: lead > 0, stars: all && lead >= 10 ? 3 : all || lead >= 10 ? 2 : 1 };
}
