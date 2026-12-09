/**
 * Skyhaven: grow a colony on a floating island. Days pass in real time; each
 * dawn settlers work, eat and maybe arrive. Seasons, storms and a long goal
 * (the Sky Beacon). Pure rules, no DOM; the whole state is plain JSON so it saves.
 */

export const N = 11;
export const DAYS_PER_SEASON = 6;
export const DAY_SECONDS = 24;

export type Kind = 'house' | 'farm' | 'lumber' | 'quarry' | 'mill' | 'store' | 'shrine' | 'spire' | 'dock' | 'beacon';
export const KINDS: Kind[] = ['house', 'farm', 'lumber', 'quarry', 'mill', 'store', 'shrine', 'spire', 'dock', 'beacon'];
export type Tool = Kind | 'land' | 'clear';
export const TOOLS: Tool[] = [...KINDS, 'land', 'clear'];

export const COST: Record<Kind, { wood: number; stone: number }> = {
  house: { wood: 10, stone: 0 },
  farm: { wood: 8, stone: 0 },
  lumber: { wood: 6, stone: 2 },
  quarry: { wood: 10, stone: 0 },
  mill: { wood: 15, stone: 10 },
  store: { wood: 20, stone: 15 },
  shrine: { wood: 0, stone: 20 },
  spire: { wood: 10, stone: 25 },
  dock: { wood: 40, stone: 20 },
  beacon: { wood: 150, stone: 150 },
};
export const JOBS: Partial<Record<Kind, number>> = { farm: 2, lumber: 2, quarry: 2 };
export const BEACON_POP = 30;

/** Season multipliers for farms: spring, summer, autumn, winter. */
export const HARVEST = [1, 1.3, 1, 0.25];

export interface Tile {
  land: boolean;
  /** 0 none, 1 tree, 2 rock. */
  feat: number;
  b: Kind | null;
  broken: boolean;
}

export interface HavenState {
  tiles: Tile[];
  food: number;
  wood: number;
  stone: number;
  pop: number;
  peak: number;
  happy: number;
  /** Days since founding, fractional. */
  t: number;
  day: number;
  stormDay: number;
  lands: number;
  phase: 'play' | 'won' | 'lost';
  log: [string, ...(string | number)[]][];
  seed: number;
}

export type Ev =
  | { t: 'dawn' }
  | { t: 'arrive'; n: number }
  | { t: 'leave' }
  | { t: 'storm'; hit: number[] }
  | { t: 'warn' }
  | { t: 'season'; s: number }
  | { t: 'built'; i: number; kind: Kind }
  | { t: 'won' }
  | { t: 'lost' };

export function rand(s: HavenState): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const at = (c: number, r: number) => r * N + c;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < N && r < N;
export const season = (day: number) => Math.floor(day / DAYS_PER_SEASON) % 4;
export const year = (day: number) => Math.floor(day / (DAYS_PER_SEASON * 4)) + 1;

const around = (i: number, d = 1): number[] => {
  const c = i % N;
  const r = Math.floor(i / N);
  const out: number[] = [];
  for (let y = r - d; y <= r + d; y++) for (let x = c - d; x <= c + d; x++) if ((x !== c || y !== r) && inside(x, y)) out.push(at(x, y));
  return out;
};
const sides = (i: number) => {
  const c = i % N;
  const r = Math.floor(i / N);
  return [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([x, y]) => inside(x!, y!)).map(([x, y]) => at(x!, y!));
};

export function createHaven(seed: number): HavenState {
  const s: HavenState = {
    tiles: [],
    food: 36,
    wood: 40,
    stone: 20,
    pop: 4,
    peak: 4,
    happy: 60,
    t: 0.25,
    day: 0,
    stormDay: 7,
    lands: 0,
    phase: 'play',
    log: [['founded']],
    seed: seed >>> 0,
  };
  const mid = (N - 1) / 2;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const d = Math.hypot(c - mid, r - mid) + (rand(s) - 0.5) * 1.6;
    s.tiles.push({ land: d < 3.9, feat: 0, b: null, broken: false });
  }
  const land = s.tiles.map((t, i) => (t.land ? i : -1)).filter((i) => i >= 0);
  for (const i of land) {
    const r = rand(s);
    if (Math.abs((i % N) - mid) + Math.abs(Math.floor(i / N) - mid) > 1) s.tiles[i]!.feat = r < 0.2 ? 1 : r < 0.3 ? 2 : 0;
  }
  // A clump of trees and rocks is always within reach.
  s.tiles[at(mid - 2, mid)]!.feat = 1;
  s.tiles[at(mid - 2, mid + 1)]!.feat = 1;
  s.tiles[at(mid + 2, mid - 1)]!.feat = 2;
  s.tiles[at(mid, mid)] = { land: true, feat: 0, b: 'house', broken: false };
  return s;
}

// ---------- derived ----------

const count = (s: HavenState, k: Kind) => s.tiles.filter((t) => t.b === k && !t.broken).length;
export const housing = (s: HavenState) => count(s, 'house') * 4;
export const foodCap = (s: HavenState) => 60 + 100 * count(s, 'store');
export const goodsCap = (s: HavenState) => 120 + 100 * count(s, 'store');
export const score = (s: HavenState) => s.peak * 20 + s.day * 2 + s.lands * 5 + (s.phase === 'won' ? 1000 : 0);

const feats = (s: HavenState, i: number, f: number) => around(i).filter((j) => s.tiles[j]!.land && s.tiles[j]!.feat === f && !s.tiles[j]!.b).length;
const edge = (s: HavenState, i: number) => sides(i).some((j) => !s.tiles[j]!.land);
export const protectedBySpire = (s: HavenState, i: number) => around(i, 2).some((j) => s.tiles[j]!.b === 'spire' && !s.tiles[j]!.broken) || s.tiles[i]!.b === 'spire';

/** Why the tool can't be used here (an English key for strings.ts), or null. */
export function problem(s: HavenState, i: number, tool: Tool): string | null {
  const t = s.tiles[i];
  if (!t) return 'nope';
  if (tool === 'land') {
    if (t.land) return 'already';
    if (!sides(i).some((j) => s.tiles[j]!.land)) return 'notNext';
    return s.stone < landCost(s) ? 'stone' : null;
  }
  if (!t.land) return 'sky';
  if (tool === 'clear') return t.b || t.feat ? null : 'empty';
  if (t.b) return 'taken';
  if (t.feat) return 'clearFirst';
  const c = COST[tool];
  if (s.wood < c.wood) return 'wood';
  if (s.stone < c.stone) return 'stone';
  if (tool === 'lumber' && !feats(s, i, 1)) return 'needTree';
  if (tool === 'quarry' && !feats(s, i, 2)) return 'needRock';
  if (tool === 'dock' && !edge(s, i)) return 'needEdge';
  if (tool === 'beacon' && s.pop < BEACON_POP) return 'needPop';
  return null;
}
export const landCost = (s: HavenState) => 8 + s.lands * 3;

export function apply(s: HavenState, i: number, tool: Tool): Ev[] {
  if (s.phase !== 'play' || problem(s, i, tool)) return [];
  const t = s.tiles[i]!;
  if (tool === 'land') {
    s.stone -= landCost(s);
    s.lands++;
    t.land = true;
    t.feat = rand(s) < 0.3 ? 1 : rand(s) < 0.15 ? 2 : 0;
    s.log.push(['land']);
    return [];
  }
  if (tool === 'clear') {
    if (t.b) {
      // Half the cost back.
      const c = COST[t.b];
      s.wood = Math.min(goodsCap(s), s.wood + Math.floor(c.wood / 2));
      s.stone = Math.min(goodsCap(s), s.stone + Math.floor(c.stone / 2));
      t.b = null;
      t.broken = false;
    } else {
      if (t.feat === 1) s.wood = Math.min(goodsCap(s), s.wood + 4);
      else s.stone = Math.min(goodsCap(s), s.stone + 3);
      t.feat = 0;
    }
    return [];
  }
  const c = COST[tool];
  s.wood -= c.wood;
  s.stone -= c.stone;
  t.b = tool;
  s.log.push(['built', tool]);
  const ev: Ev[] = [{ t: 'built', i, kind: tool }];
  if (tool === 'beacon') {
    s.phase = 'won';
    s.log.push(['won']);
    ev.push({ t: 'won' });
  }
  return ev;
}

/** Repair a storm-struck building for 5 wood. */
export function repair(s: HavenState, i: number): boolean {
  const t = s.tiles[i];
  if (!t?.broken || s.wood < 5) return false;
  s.wood -= 5;
  t.broken = false;
  return true;
}

// ---------- time ----------

/** Advance by dt days; runs a full day's tick at each dawn. */
export function advance(s: HavenState, dt: number): Ev[] {
  if (s.phase !== 'play') return [];
  const ev: Ev[] = [];
  s.t += dt;
  while (Math.floor(s.t) > s.day && s.phase === 'play') dawn(s, ev);
  return ev;
}

/**
 * Who works where. Each workplace gets its first worker before any gets a
 * second, farms first, so food, wood and stone all keep flowing.
 */
export function staffing(s: HavenState): Map<number, number> {
  const out = new Map<number, number>();
  let free = s.pop;
  const places: number[] = [];
  for (const k of ['farm', 'lumber', 'quarry'] as Kind[]) s.tiles.forEach((t, i) => t.b === k && !t.broken && places.push(i));
  for (let round = 0; round < 2; round++) {
    for (const i of places) {
      if (free <= 0) return out;
      out.set(i, round + 1);
      free--;
    }
  }
  return out;
}

/** One day of production at today's staffing. */
export function yields(s: HavenState): { food: number; wood: number; stone: number } {
  const y = { food: 0, wood: 0, stone: 0 };
  const sea = HARVEST[season(s.day)]!;
  for (const [i, n] of staffing(s)) {
    const t = s.tiles[i]!;
    if (t.b === 'farm') {
      const mill = around(i).some((j) => s.tiles[j]!.b === 'mill' && !s.tiles[j]!.broken);
      y.food += n * 3 * sea * (mill ? 1.5 : 1);
    } else if (t.b === 'lumber') y.wood += n * 2.5 * Math.min(2, 0.75 + 0.25 * feats(s, i, 1));
    else if (t.b === 'quarry') y.stone += n * 2 * Math.min(2, 0.75 + 0.25 * feats(s, i, 2));
  }
  return y;
}

function dawn(s: HavenState, ev: Ev[]): void {
  const prevSeason = season(s.day);
  const y = yields(s);
  s.day++;
  ev.push({ t: 'dawn' });
  s.food = Math.min(foodCap(s), s.food + y.food) - s.pop;
  s.wood = Math.min(goodsCap(s), s.wood + y.wood);
  s.stone = Math.min(goodsCap(s), s.stone + y.stone);
  const starving = s.food < 0;
  if (starving) s.food = 0;

  // Mood drifts toward a target.
  const broken = s.tiles.filter((t) => t.broken).length;
  const target = Math.max(0, Math.min(100,
    50 + Math.min(30, 10 * count(s, 'shrine')) + (s.food >= s.pop * 3 ? 10 : 0) + (s.pop >= housing(s) ? -5 : 0) - broken * 5 - (starving ? 40 : 0)));
  s.happy += (target - s.happy) * 0.3;

  if (starving) {
    s.pop--;
    s.log.push(['starve']);
    ev.push({ t: 'leave' });
  } else if (s.happy < 25 && rand(s) < 0.35) {
    s.pop--;
    s.log.push(['unhappy']);
    ev.push({ t: 'leave' });
  } else if (s.pop < housing(s) && s.food >= s.pop && s.happy >= 40) {
    const docks = count(s, 'dock');
    if (rand(s) < 0.55 + 0.15 * docks) {
      const n = Math.min(housing(s) - s.pop, 1 + (docks && rand(s) < 0.5 ? 1 : 0) + (docks > 1 ? 1 : 0));
      s.pop += n;
      s.log.push(['arrive', n]);
      ev.push({ t: 'arrive', n });
    }
  }
  s.peak = Math.max(s.peak, s.pop);

  if (season(s.day) !== prevSeason) {
    s.log.push(['season', season(s.day)]);
    ev.push({ t: 'season', s: season(s.day) });
  }
  if (s.day === s.stormDay - 1) {
    s.log.push(['warn']);
    ev.push({ t: 'warn' });
  }
  if (s.day === s.stormDay) storm(s, ev);
  if (s.pop <= 0) {
    s.pop = 0;
    s.phase = 'lost';
    s.log.push(['lost']);
    ev.push({ t: 'lost' });
  }
  if (s.log.length > 8) s.log.splice(0, s.log.length - 8);
}

function storm(s: HavenState, ev: Ev[]): void {
  const targets = s.tiles.map((t, i) => (t.b && t.b !== 'beacon' && !t.broken && !protectedBySpire(s, i) ? i : -1)).filter((i) => i >= 0);
  const hit: number[] = [];
  for (let n = Math.min(targets.length, year(s.day)); n > 0; n--) {
    const i = targets.splice(Math.floor(rand(s) * targets.length), 1)[0]!;
    s.tiles[i]!.broken = true;
    hit.push(i);
  }
  s.log.push(['storm', hit.length]);
  ev.push({ t: 'storm', hit });
  s.stormDay = s.day + 5 + Math.floor(rand(s) * 4);
}
