import { hexGrid } from '../shared/hex';
import { createRng } from '../shared/math';

/** A winter front: take the towns, but every unit must stay joined to its depot by land you hold. */
export interface Level {
  seed: number;
  turns: number;
  towns: number;
  /** Units for you and for the enemy: i infantry, t tanks, g guns. */
  you: string;
  foe: string;
  /** How boldly the enemy attacks: 0 sits tight, 1 goes for your throat. */
  bold: number;
  /** Share of forest and of ice (no way through). */
  wood: number;
  ice: number;
}
export const LEVELS: Level[] = [
  { seed: 3, turns: 8, towns: 1, you: 'iiit', foe: 'iii', bold: 0, wood: 0.1, ice: 0 },
  { seed: 5, turns: 8, towns: 2, you: 'iiit', foe: 'iiii', bold: 0, wood: 0.2, ice: 0.05 },
  { seed: 8, turns: 11, towns: 2, you: 'iiig', foe: 'iiii', bold: 0.2, wood: 0.25, ice: 0.05 },
  { seed: 12, turns: 10, towns: 2, you: 'iiitt', foe: 'iiiii', bold: 0.2, wood: 0.15, ice: 0.12 },
  { seed: 15, turns: 13, towns: 3, you: 'iiitg', foe: 'iiiit', bold: 0.3, wood: 0.25, ice: 0.06 },
  { seed: 21, turns: 9, towns: 2, you: 'iittt', foe: 'iiiiitt', bold: 0.4, wood: 0.1, ice: 0.1 },
  { seed: 24, turns: 13, towns: 3, you: 'iiiigg', foe: 'iiiiig', bold: 0.3, wood: 0.3, ice: 0.05 },
  { seed: 31, turns: 11, towns: 3, you: 'iiitt', foe: 'iiitt', bold: 0.8, wood: 0.2, ice: 0.08 },
  { seed: 37, turns: 12, towns: 3, you: 'iiittg', foe: 'iiiiitg', bold: 0.5, wood: 0.2, ice: 0.12 },
  { seed: 42, turns: 14, towns: 4, you: 'iiiittg', foe: 'iiiiitg', bold: 0.5, wood: 0.25, ice: 0.08 },
  { seed: 47, turns: 12, towns: 3, you: 'iitttg', foe: 'iiiittgg', bold: 0.7, wood: 0.15, ice: 0.14 },
  { seed: 53, turns: 14, towns: 4, you: 'iiiittgg', foe: 'iiiitttgg', bold: 0.7, wood: 0.22, ice: 0.1 },
];
export const GRID = hexGrid(8, 9);
const N = 72;
export type Kind = 'i' | 't' | 'g';
/** Attack, defence, moves and range. */
export const STATS: Record<Kind, { atk: number; def: number; move: number; range: number }> = { i: { atk: 4, def: 4, move: 2, range: 1 }, t: { atk: 6, def: 3, move: 4, range: 1 }, g: { atk: 4, def: 1, move: 1, range: 2 } };
export interface Unit {
  side: 0 | 1;
  kind: Kind;
  hp: number;
  at: number;
  moved: boolean;
  fired: boolean;
  /** Joined to a depot when its side last checked. */
  fed: boolean;
}
export interface State {
  /** 0 snow, 1 forest, 2 ice, 3 town. */
  land: Uint8Array;
  /** Who holds each hex. */
  held: Uint8Array;
  units: Unit[];
  depots: [number, number];
  towns: number[];
  turn: number;
  side: 0 | 1;
  winner: 0 | 1 | null;
  lost: number;
  lv: Level;
  rng: () => number;
}

export function create(level: number, seed = 1): State {
  const lv = LEVELS[level]!;
  // The map belongs to the level; only the enemy's small choices vary between tries.
  const rng = createRng(lv.seed * 97);
  for (;;) {
    const land = new Uint8Array(N);
    for (let c = 0; c < N; c++) {
      const r = rng();
      land[c] = r < lv.ice ? 2 : r < lv.ice + lv.wood ? 1 : 0;
    }
    const depots: [number, number] = [8 * 8 + 3 + Math.floor(rng() * 2), 3 + Math.floor(rng() * 2)];
    for (const d of depots) for (const c of [d, ...GRID.near[d]!]) land[c] = 0;
    const towns: number[] = [];
    for (let k = 0; k < 60 && towns.length < lv.towns; k++) {
      const c = 8 + Math.floor(rng() * 32);
      if (towns.every((t) => GRID.far(t, c) > 2) && GRID.far(c, depots[1]) > 0) towns.push(c);
    }
    if (towns.length < lv.towns) continue;
    for (const t of towns) land[t] = 3;
    // Every town must be reachable from both depots.
    const seen = new Set([depots[0]]);
    for (const c of seen) for (const t of GRID.near[c]!) if (land[t] !== 2) seen.add(t);
    if (![depots[1], ...towns].every((t) => seen.has(t))) continue;
    const held = new Uint8Array(N);
    for (let c = 0; c < N; c++) held[c] = c < 48 ? 1 : 0;
    const units: Unit[] = [];
    const add = (side: 0 | 1, kind: string, spots: number[]) => {
      const at = spots.find((c) => seen.has(c) && !units.some((u) => u.at === c));
      if (at !== undefined) units.push({ side, kind: kind as Kind, hp: 10, at, moved: false, fired: false, fed: true });
    };
    const mine = Array.from({ length: 16 }, (_, i) => 48 + i).sort((a, b) => GRID.far(a, depots[0]) - GRID.far(b, depots[0]));
    for (const k of lv.you) add(0, k, mine);
    [...lv.foe].forEach((k, i) => {
      const t = towns[i % towns.length]!;
      add(1, k, i < towns.length ? [t, ...GRID.near[t]!] : Array.from({ length: 40 }, (_, c) => c + 8).sort((a, b) => GRID.far(a, t) - GRID.far(b, t) + (GRID.far(a, depots[0]) - GRID.far(b, depots[0])) * 0.3));
    });
    if (units.length === lv.you.length + lv.foe.length) return { land, held, units, depots, towns, turn: 1, side: 0, winner: null, lost: 0, lv, rng: createRng(seed * 13 + level) };
  }
}

export const unitAt = (s: State, c: number) => s.units.find((u) => u.at === c);
/** Hexes joined to a side's depot through land it holds. */
export function supplied(s: State, side: 0 | 1): Set<number> {
  const out = new Set<number>();
  const foe = new Set(s.units.filter((u) => u.side !== side).map((u) => u.at));
  if (foe.has(s.depots[side]) || s.held[s.depots[side]] !== side) return out;
  out.add(s.depots[side]);
  for (const c of out) for (const t of GRID.near[c]!) if (s.held[t] === side && s.land[t] !== 2 && !foe.has(t)) out.add(t);
  return out;
}
/** Hexes a unit can reach. Forest costs two, and a hex beside an enemy ends the move. */
export function reach(s: State, u: Unit): Map<number, number> {
  const out = new Map([[u.at, 0]]);
  if (u.moved) return out;
  const occ = new Map(s.units.map((x) => [x.at, x.side]));
  const max = u.fed ? STATS[u.kind].move : Math.max(1, STATS[u.kind].move >> 1);
  const q = [u.at];
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    const d = out.get(c)!;
    if (c !== u.at && GRID.near[c]!.some((t) => occ.has(t) && occ.get(t) !== u.side)) continue;
    for (const t of GRID.near[c]!) {
      if (s.land[t] === 2 || (occ.has(t) && occ.get(t) !== u.side)) continue;
      // Any unit can always struggle one hex.
      const cost = d + (s.land[t] === 1 ? 2 : 1);
      if (cost > max && !(c === u.at && d === 0)) continue;
      if (cost < (out.get(t) ?? 99)) {
        out.set(t, cost);
        q.push(t);
      }
    }
  }
  for (const c of [...out.keys()]) if (c !== u.at && occ.has(c)) out.delete(c);
  return out;
}
export function move(s: State, u: Unit, to: number): boolean {
  if (u.side !== s.side || u.moved || s.winner !== null || to === u.at || !reach(s, u).has(to)) return false;
  // Hexes along the way change hands too: walk back along the cheapest path.
  const dist = reach(s, u);
  let c = to;
  for (let g = 0; c !== u.at && g < 9; g++) {
    s.held[c] = u.side;
    c = GRID.near[c]!.filter((t) => dist.has(t)).sort((a, b) => dist.get(a)! - dist.get(b)!)[0] ?? u.at;
  }
  u.at = to;
  u.moved = true;
  return true;
}
/** What an attack would do: damage dealt and taken. */
export function forecast(s: State, u: Unit, foe: Unit, from = u.at): [number, number] {
  const cover = s.land[foe.at] === 0 ? 0 : 1;
  const help = s.units.filter((x) => x !== u && x.side === u.side && GRID.far(x.at, foe.at) === 1).length;
  const deal = Math.max(1, Math.round((STATS[u.kind].atk * u.hp * (u.fed ? 1 : 0.5)) / 10) + help + (foe.fed ? 0 : 2) - cover);
  const left = Math.max(0, foe.hp - deal);
  const back = GRID.far(from, foe.at) > 1 ? 0 : Math.round((STATS[foe.kind].def * left * (foe.fed ? 1 : 0.5)) / 10);
  return [Math.min(foe.hp, deal), Math.min(u.hp, back)];
}
export function attack(s: State, u: Unit, foe: Unit): boolean {
  if (u.side !== s.side || u.fired || s.winner !== null || foe.side === u.side || GRID.far(u.at, foe.at) > STATS[u.kind].range) return false;
  const [d, b] = forecast(s, u, foe);
  foe.hp -= d;
  u.hp -= b;
  u.fired = u.moved = true;
  s.lost += s.units.filter((x) => x.hp <= 0 && x.side === 0).length;
  s.units = s.units.filter((x) => x.hp > 0);
  check(s);
  return true;
}
function check(s: State): void {
  if (!s.units.some((u) => u.side === 0)) s.winner = 1;
  else if (!s.units.some((u) => u.side === 1)) s.winner = 0;
}
export function endTurn(s: State): void {
  check(s);
  if (s.winner !== null) return;
  // The towns must still be yours after the enemy has answered.
  if (s.side === 1 && s.towns.every((t) => s.held[t] === 0)) {
    s.winner = 0;
    return;
  }
  s.side = s.side ? 0 : 1;
  if (s.side === 0 && ++s.turn > s.lv.turns) {
    s.winner = 1;
    return;
  }
  const line = supplied(s, s.side);
  for (const u of s.units) if (u.side === s.side) {
    const rest = !u.moved && !u.fired;
    u.fed = line.has(u.at);
    u.moved = u.fired = false;
    if (!u.fed) u.hp -= 2;
    else if (u.hp < 10) u.hp = Math.min(10, u.hp + (rest ? 2 : 1));
  }
  s.lost += s.units.filter((x) => x.hp <= 0 && x.side === 0).length;
  s.units = s.units.filter((u) => u.hp > 0);
  check(s);
}

/** One order for the side to move: go somewhere, then perhaps attack. Null when done. */
export function think(s: State, bold: number): { u: Unit; to: number; hit: Unit | null } | null {
  const side = s.side;
  const other = side ? 0 : 1;
  let best: { u: Unit; to: number; hit: Unit | null } | null = null;
  let top = -Infinity;
  const ready = s.units.filter((u) => u.side === side && !(u.moved && u.fired));
  const goals = side === 0 ? s.towns.filter((t) => s.held[t] === 1) : s.towns;
  const foes = s.units.filter((u) => u.side === other);
  const cutNow = foes.length - foes.filter((f) => supplied(s, other).has(f.at)).length;
  for (const u of ready) {
    const spot = u.at;
    for (const to of reach(s, u).keys()) {
      const was = s.held[to]!;
      u.at = to;
      s.held[to] = side;
      const line = supplied(s, side);
      const enemyLine = supplied(s, other);
      const cut = foes.filter((f) => !enemyLine.has(f.at)).length - cutNow;
      const near = goals.length ? Math.min(...goals.map((t) => GRID.far(t, to) + (s.units.some((x) => x !== u && x.side === side && x.at === t) ? 1.5 : 0))) : 0;
      let v = -near * (side === 0 ? 2.2 : 1.8 - bold) + (line.has(to) ? 0 : -7) + cut * 3 + (s.land[to] ? 0.8 : 0) + (to === spot ? 0.2 : 0);
      if (side === 1) v -= (Math.min(...foes.map((f) => GRID.far(f.at, to))) * bold) * 1.2;
      if (side === 0 && s.towns.includes(to) && was === 1) v += 9;
      if (side === 1 && s.towns.includes(to)) v += was === 0 ? 9 : 2.5;
      const gun = u.kind === 'g';
      const close = foes.filter((f) => GRID.far(f.at, to) === 1).length;
      v -= close * (gun ? 3 : u.hp < 5 ? 2 : 0.3);
      const plans: [Unit | null, number][] = [[null, 0]];
      if (!u.fired) for (const f of foes) if (GRID.far(to, f.at) <= STATS[u.kind].range) {
        const [d, b] = forecast(s, u, f, to);
        plans.push([f, d * 1.6 - b * (1.5 - bold * 0.5) + (d >= f.hp ? 6 : 0) - (b >= u.hp ? 8 : 0)]);
      }
      for (const [hit, w] of plans) {
        if (to === spot && !hit) continue;
        const total = v + w + s.rng() * 0.3;
        if (total > top) {
          top = total;
          best = { u, to, hit };
        }
      }
      s.held[to] = was;
    }
    u.at = spot;
  }
  // Holding still is fine when nothing beats it.
  if (best && !best.hit && top < (side === 1 ? -3 - bold * 4 : -999)) {
    for (const u of ready) u.moved = u.fired = true;
    return null;
  }
  return best;
}
/** Carry out an order; a unit that only moves is then finished. */
export function obey(s: State, o: { u: Unit; to: number; hit: Unit | null }): void {
  if (o.to !== o.u.at) move(s, o.u, o.to);
  if (o.hit && s.units.includes(o.hit)) attack(s, o.u, o.hit);
  o.u.moved = o.u.fired = true;
}
export const starsFor = (s: State) => (s.lost === 0 && s.turn <= s.lv.turns * 0.75 ? 3 : s.lost <= 1 || s.turn <= s.lv.turns * 0.6 ? 2 : 1);
