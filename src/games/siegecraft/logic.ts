import { createRng } from '../shared/math';

/** Take a castle before its relief comes: feed the camp, build engines, dig, starve them or storm the walls. */
export interface Level {
  men: number;
  food: number;
  wood: number;
  garrison: number;
  /** Days of food in the castle. */
  stores: number;
  /** Strength of the gate, the wall and the tower. */
  walls: [number, number, number];
  /** Days until the relief army arrives. */
  days: number;
  /** How rich the country is for foraging. */
  land: number;
  /** Chance of rain, and how bold the garrison is. */
  rain: number;
  bold: number;
  /** A moat stops tunnels and towers; rock stops tunnels. */
  moat?: boolean;
  rock?: boolean;
}
export const LEVELS: Level[] = [
  { men: 100, food: 40, wood: 20, garrison: 30, stores: 20, walls: [50, 90, 120], days: 16, land: 1, rain: 0, bold: 0 },
  { men: 100, food: 35, wood: 10, garrison: 40, stores: 12, walls: [80, 110, 130], days: 20, land: 1, rain: 0.1, bold: 0.1 },
  { men: 110, food: 35, wood: 10, garrison: 45, stores: 30, walls: [140, 100, 140], days: 18, land: 0.9, rain: 0.15, bold: 0.2 },
  { men: 120, food: 30, wood: 10, garrison: 55, stores: 30, walls: [100, 130, 150], days: 20, land: 0.9, rain: 0.15, bold: 0.3, moat: true },
  { men: 110, food: 25, wood: 30, garrison: 50, stores: 14, walls: [130, 150, 170], days: 22, land: 0.7, rain: 0.2, bold: 0.3 },
  { men: 120, food: 40, wood: 0, garrison: 60, stores: 40, walls: [120, 120, 160], days: 20, land: 1, rain: 0.1, bold: 0.6 },
  { men: 130, food: 30, wood: 15, garrison: 65, stores: 30, walls: [150, 140, 160], days: 22, land: 0.8, rain: 0.3, bold: 0.3, rock: true },
  { men: 140, food: 30, wood: 10, garrison: 75, stores: 35, walls: [130, 170, 190], days: 24, land: 0.8, rain: 0.2, bold: 0.5 },
  { men: 130, food: 20, wood: 20, garrison: 70, stores: 14, walls: [150, 170, 200], days: 27, land: 0.75, rain: 0.2, bold: 0.6, moat: true },
  { men: 140, food: 35, wood: 10, garrison: 80, stores: 50, walls: [160, 160, 180], days: 20, land: 0.9, rain: 0.25, bold: 0.5 },
  { men: 150, food: 25, wood: 10, garrison: 82, stores: 30, walls: [165, 160, 200], days: 29, land: 0.7, rain: 0.25, bold: 0.7, rock: true },
  { men: 160, food: 30, wood: 10, garrison: 100, stores: 45, walls: [190, 200, 230], days: 28, land: 0.75, rain: 0.25, bold: 0.8 },
];
export const TASKS = ['chop', 'forage', 'dig', 'guard'] as const;
export type Task = (typeof TASKS)[number];
export const ENGINES = { ladder: 6, ram: 18, sling: 30, tower: 26 };
export type Engine = keyof typeof ENGINES;
export const SECTIONS = ['gate', 'wall', 'tower'] as const;
export const DIG = 60;
export type News = { kind: 'rain' | 'sally' | 'repelled' | 'hungry' | 'starving' | 'tunnel' | 'repair' | 'surrender' | 'stormed' | 'thrown' | 'relief' | 'broken'; n?: number };
export interface State {
  day: number;
  men: number;
  food: number;
  wood: number;
  /** 0–100. */
  spirit: number;
  /** Men on each task, in tens. The rest stand ready. */
  work: Record<Task, number>;
  engines: Record<Engine, number>;
  /** One engine can be started each day. */
  built: boolean;
  dug: number;
  /** Section the engines and tunnel aim at. */
  aim: 0 | 1 | 2;
  walls: [number, number, number];
  garrison: number;
  stores: number;
  resolve: number;
  /** Weather today and for the next two days: true is rain. */
  sky: boolean[];
  land: number;
  news: News[];
  winner: boolean | null;
  lv: Level;
  rng: () => number;
}

export function create(level: number, seed: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(seed * 67 + level);
  const sky = [false, ...[0, 0].map(() => rng() < lv.rain)];
  return { day: 1, men: lv.men, food: lv.food, wood: lv.wood, spirit: 80, work: { chop: 3, forage: 3, dig: 0, guard: 2 }, engines: { ladder: 0, ram: 0, sling: 0, tower: 0 }, built: false, dug: 0, aim: 0, walls: [...lv.walls], garrison: lv.garrison, stores: lv.stores, resolve: 100, sky, land: lv.land, news: [], winner: null, lv, rng };
}
export const idle = (s: State) => Math.floor(s.men / 10) - TASKS.reduce((a, t) => a + s.work[t], 0);
export function assign(s: State, t: Task, by: 1 | -1): boolean {
  if (s.winner !== null || (by > 0 ? idle(s) < 1 : s.work[t] < 1) || (t === 'dig' && by > 0 && !canDig(s))) return false;
  s.work[t] += by;
  return true;
}
export const canDig = (s: State) => !s.lv.moat && !s.lv.rock;
export function build(s: State, e: Engine): boolean {
  if (s.winner !== null || s.built || s.wood < ENGINES[e] || (e === 'tower' && s.lv.moat)) return false;
  s.wood -= ENGINES[e];
  s.engines[e]++;
  s.built = true;
  return true;
}
/** Both sides' strength if you stormed a section now. */
export function odds(s: State, at = s.aim): [number, number] {
  const open = 1 - s.walls[at] / s.lv.walls[at];
  const climb = 0.22 + 0.78 * open + Math.min(4, s.engines.ladder) * 0.06 + Math.min(2, s.engines.tower) * 0.2;
  const us = s.men * Math.min(1.25, climb) * (0.5 + s.spirit / 200);
  const them = s.garrison * [1.25, 1.35, 1.5][at]! * (1 - open * 0.35) * (0.45 + (s.resolve / 100) * 0.55);
  return [Math.round(us), Math.round(them)];
}
export function storm(s: State): void {
  if (s.winner !== null) return;
  const [us, them] = odds(s);
  const r = (us / Math.max(1, them)) * (0.92 + s.rng() * 0.16);
  if (r >= 1) {
    s.men = Math.round(s.men * (1 - 0.3 / (r * r)));
    s.garrison = 0;
    s.winner = true;
    s.news = [{ kind: 'stormed' }];
    return;
  }
  const lost = Math.round(s.men * (0.4 - 0.15 * r));
  s.men -= lost;
  s.garrison = Math.max(0, Math.round(s.garrison * (1 - 0.35 * r)));
  s.spirit = Math.max(0, s.spirit - 25);
  s.resolve = Math.min(100, s.resolve + 10);
  trim(s);
  nextDay(s);
  s.news.unshift({ kind: 'thrown', n: lost });
  if (s.men < 30) s.winner = false;
}
/** Take men off tasks when there are no longer enough. */
function trim(s: State): void {
  for (const t of ['dig', 'chop', 'guard', 'forage'] as const) while (idle(s) < 0 && s.work[t] > 0) s.work[t]--;
}
export function nextDay(s: State): void {
  if (s.winner !== null) return;
  const { lv, work, engines } = s;
  const news: News[] = [];
  const rain = s.sky[0]!;
  // Your camp.
  s.wood += Math.round(work.chop * (rain ? 2 : 3));
  s.food += Math.round(work.forage * 4.2 * s.land);
  s.land = Math.max(lv.land * 0.45, s.land - work.forage * 0.006);
  s.food -= s.men / 10;
  if (s.food < 0) {
    const gone = Math.ceil(s.men * 0.05);
    s.men -= gone;
    s.food = 0;
    s.spirit -= 12;
    news.push({ kind: 'hungry', n: gone });
  } else s.spirit += 2 + Math.max(0, idle(s)) * 0.5;
  if (rain) {
    s.spirit -= 3;
    news.push({ kind: 'rain' });
  } else {
    // Rams only work on the gate; slings and the tunnel hit whatever you aim at.
    s.walls[0] = Math.max(0, s.walls[0] - engines.ram * 9);
    s.walls[s.aim] = Math.max(0, s.walls[s.aim] - engines.sling * 11);
    s.dug += work.dig * 3;
    if (s.dug >= DIG) {
      s.dug = 0;
      s.walls[s.aim] = Math.max(0, s.walls[s.aim] - 85);
      news.push({ kind: 'tunnel' });
    }
  }
  // Their castle.
  const guard = work.guard * 10;
  s.stores -= guard >= s.garrison * 0.5 ? 1 : guard >= s.garrison * 0.25 ? 0.6 : 0.2;
  if (s.stores <= 0) {
    s.garrison = Math.floor(s.garrison * 0.91);
    s.resolve -= 12;
    news.push({ kind: 'starving' });
  }
  const worst = [0, 1, 2].sort((a, b) => s.walls[a]! / lv.walls[a]! - s.walls[b]! / lv.walls[b]!)[0]! as 0 | 1 | 2;
  if (s.walls[worst] < lv.walls[worst]) s.walls[worst] = Math.min(lv.walls[worst], s.walls[worst] + 2 + s.garrison / 22);
  s.resolve -= s.walls.filter((w, i) => w < lv.walls[i]! * 0.3).length * 1.5;
  if (s.rng() < lv.bold * 0.35 && s.garrison > 25) {
    const out = s.garrison * 0.45;
    if (guard >= out) {
      s.garrison -= Math.ceil(s.garrison * 0.1);
      s.spirit += 5;
      news.push({ kind: 'repelled' });
    } else {
      const lose = (['sling', 'tower', 'ram', 'ladder'] as const).find((e) => engines[e] > 0);
      const gone = Math.ceil(s.men * 0.06);
      s.men -= gone;
      s.spirit -= 6;
      if (lose) engines[lose]--;
      news.push({ kind: 'sally', n: gone });
    }
  }
  s.spirit = Math.max(0, Math.min(100, s.spirit));
  trim(s);
  s.day++;
  s.built = false;
  s.sky = [...s.sky.slice(1), s.rng() < lv.rain];
  if (s.resolve <= 20 || s.garrison < 10) {
    s.winner = true;
    news.unshift({ kind: 'surrender' });
  } else if (s.men < 30 || s.spirit <= 0) {
    s.winner = false;
    news.unshift({ kind: 'broken' });
  } else if (s.day > lv.days) {
    s.winner = false;
    news.unshift({ kind: 'relief' });
  }
  s.news = news;
}
export const starsFor = (s: State) => (s.men >= s.lv.men * 0.8 ? 3 : s.men >= s.lv.men * 0.6 ? 2 : 1);

/** A plan to follow: who works where, what to build in order, where to strike, and how sure to be. */
export interface Plan {
  work: [chop: number, forage: number, dig: number, guard: number];
  build: Engine[];
  aim: 0 | 1 | 2;
  sure: number;
}
export function follow(s: State, p: Plan): void {
  const n = Math.floor(s.men / 10);
  const sum = Math.max(n, p.work.reduce((a, b) => a + b, 0));
  TASKS.forEach((t, i) => (s.work[t] = t === 'dig' && !canDig(s) ? 0 : Math.floor((p.work[i]! * n) / sum)));
  trim(s);
  s.aim = p.aim;
  const have = Object.values(s.engines).reduce((a, b) => a + b, 0);
  const next = p.build[have];
  if (next) build(s, next);
  const [us, them] = odds(s);
  if (us >= them * p.sure) storm(s);
  else nextDay(s);
}
