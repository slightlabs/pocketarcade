import { createRng } from '../shared/math';

/** An outbreak on a map of towns and roads: clinics, closed roads, vaccines and a race for the cure. */
export interface Level {
  seed: number;
  towns: number;
  /** Towns where it starts. */
  starts: number;
  /** People each sick person infects a day, and how easily it travels. */
  catchy: number;
  travel: number;
  /** Share of the sick who die each day. */
  deadly: number;
  money: number;
  income: number;
  /** Days it spread before anyone noticed. */
  lead: number;
  /** Deaths allowed. */
  limit: number;
}
export const LEVELS: Level[] = [
  { seed: 7, towns: 7, starts: 1, catchy: 0.35, travel: 0.04, deadly: 0.02, money: 20, income: 8, lead: 4, limit: 30 },
  { seed: 1, towns: 8, starts: 1, catchy: 0.4, travel: 0.05, deadly: 0.02, money: 18, income: 8, lead: 5, limit: 35 },
  { seed: 5, towns: 9, starts: 2, catchy: 0.4, travel: 0.05, deadly: 0.02, money: 20, income: 8, lead: 5, limit: 45 },
  { seed: 13, towns: 10, starts: 2, catchy: 0.42, travel: 0.06, deadly: 0.02, money: 20, income: 9, lead: 4, limit: 55 },
  { seed: 11, towns: 10, starts: 1, catchy: 0.5, travel: 0.05, deadly: 0.015, money: 20, income: 9, lead: 5, limit: 45 },
  { seed: 5, towns: 10, starts: 2, catchy: 0.35, travel: 0.05, deadly: 0.05, money: 22, income: 9, lead: 5, limit: 80 },
  { seed: 1, towns: 11, starts: 3, catchy: 0.42, travel: 0.06, deadly: 0.02, money: 24, income: 10, lead: 3, limit: 75 },
  { seed: 12, towns: 12, starts: 2, catchy: 0.48, travel: 0.09, deadly: 0.02, money: 24, income: 10, lead: 3, limit: 80 },
  { seed: 12, towns: 12, starts: 2, catchy: 0.55, travel: 0.06, deadly: 0.02, money: 24, income: 10, lead: 4, limit: 90 },
  { seed: 3, towns: 12, starts: 3, catchy: 0.4, travel: 0.06, deadly: 0.045, money: 26, income: 10, lead: 2, limit: 120 },
  { seed: 8, towns: 13, starts: 3, catchy: 0.5, travel: 0.08, deadly: 0.025, money: 28, income: 11, lead: 4, limit: 120 },
  { seed: 39, towns: 14, starts: 4, catchy: 0.46, travel: 0.07, deadly: 0.03, money: 36, income: 13, lead: 3, limit: 170 },
];
export const COST = { clinic: 9, vaccine: 6, lab: 12 };
export const MAX_LABS = 3;
/** Beds in a clinic: people it cures each day. */
export const BEDS = 7;
export const DOSES = 40;
export interface Town {
  x: number;
  y: number;
  people: number;
  sick: number;
  /** Recovered or vaccinated. */
  safe: number;
  clinics: number;
}
export interface Road {
  a: number;
  b: number;
  shut: boolean;
}
export interface State {
  towns: Town[];
  roads: Road[];
  money: number;
  day: number;
  dead: number;
  labs: number;
  /** Progress to a cure, 0–100. */
  cure: number;
  lv: Level;
}
export function create(level: number): State {
  const lv = LEVELS[level]!;
  const rng = createRng(lv.seed * 6007);
  const towns: Town[] = [];
  for (let gap = 78; towns.length < lv.towns; gap -= 0.02) {
    const x = 34 + rng() * 292;
    const y = 84 + rng() * 270;
    if (towns.every((t) => Math.hypot(t.x - x, t.y - y) > gap)) towns.push({ x, y, people: 60 + Math.floor(rng() * 8) * 20, sick: 0, safe: 0, clinics: 0 });
  }
  // Join every town to the nearest one already joined, then add a few short roads that cross nothing.
  const roads: Road[] = [];
  const far = (a: number, b: number) => Math.hypot(towns[a]!.x - towns[b]!.x, towns[a]!.y - towns[b]!.y);
  const cross = (a: number, b: number) => roads.some((r) => {
    if ([r.a, r.b].some((v) => v === a || v === b)) return false;
    const side = (p: number, q: number, z: number) => Math.sign((towns[q]!.x - towns[p]!.x) * (towns[z]!.y - towns[p]!.y) - (towns[q]!.y - towns[p]!.y) * (towns[z]!.x - towns[p]!.x));
    return side(a, b, r.a) !== side(a, b, r.b) && side(r.a, r.b, a) !== side(r.a, r.b, b);
  });
  const joined = [0];
  while (joined.length < towns.length) {
    let best = [0, 0, Infinity];
    for (const a of joined) towns.forEach((_, b) => {
      if (!joined.includes(b) && far(a, b) < best[2]!) best = [a, b, far(a, b)];
    });
    roads.push({ a: best[0]!, b: best[1]!, shut: false });
    joined.push(best[1]!);
  }
  const pairs = towns.flatMap((_, a) => towns.flatMap((__, b) => (b > a ? [[a, b] as const] : []))).sort((p, q) => far(...p) - far(...q));
  for (const [a, b] of pairs) if (roads.length < towns.length * 1.45 && far(a, b) < 150 && !cross(a, b) && !roads.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a))) roads.push({ a, b, shut: false });
  const order = towns.map((_, i) => i).sort(() => rng() - 0.5);
  for (let k = 0; k < lv.starts; k++) towns[order[k]!]!.sick = 8 + Math.floor(rng() * 6);
  const s: State = { towns, roads, money: lv.money, day: 1, dead: 0, labs: 0, cure: 0, lv };
  for (let k = 0; k < lv.lead; k++) nextDay(s);
  return Object.assign(s, { money: lv.money, day: 1, dead: 0 });
}
export const sickTotal = (s: State) => s.towns.reduce((a, t) => a + t.sick, 0);
export const shutCount = (s: State) => s.roads.filter((r) => r.shut).length;
/** Money tomorrow: the country's income less closed roads and clinic wages. */
export const income = (s: State) => s.lv.income - shutCount(s) - Math.ceil(s.towns.reduce((a, t) => a + t.clinics, 0) * 0.5) - Math.floor(sickTotal(s) / 80);
export type Act = { kind: 'clinic' | 'vaccine'; at: number } | { kind: 'lab' } | { kind: 'road'; at: number };
export function can(s: State, a: Act): boolean {
  if (a.kind === 'road') return s.roads[a.at]!.shut || income(s) > -3;
  if (s.money < COST[a.kind]) return false;
  if (a.kind === 'lab') return s.labs < MAX_LABS;
  const t = s.towns[a.at]!;
  return a.kind === 'clinic' ? t.clinics < 3 : t.safe + t.sick < t.people - 0.5;
}
export function act(s: State, a: Act): boolean {
  if (!can(s, a)) return false;
  if (a.kind === 'road') {
    s.roads[a.at]!.shut = !s.roads[a.at]!.shut;
    return true;
  }
  s.money -= COST[a.kind];
  if (a.kind === 'lab') s.labs++;
  else {
    const t = s.towns[a.at]!;
    if (a.kind === 'clinic') t.clinics++;
    else t.safe = Math.min(t.people - t.sick, t.safe + DOSES);
  }
  return true;
}
export function nextDay(s: State): void {
  const { lv } = s;
  const arrive = s.towns.map(() => 0);
  for (const r of s.roads) if (!r.shut) {
    arrive[r.a]! += s.towns[r.b]!.sick * lv.travel;
    arrive[r.b]! += s.towns[r.a]!.sick * lv.travel;
  }
  s.towns.forEach((t, i) => {
    const open = Math.max(0, 1 - (t.sick + t.safe) / t.people);
    // A stray case or two has to build up before a town is really infected.
    const caught = (t.sick * lv.catchy + (arrive[i]! >= 0.3 || t.sick > 0 ? arrive[i]! : 0)) * open;
    const cured = Math.min(t.sick, t.sick * 0.1 + t.clinics * BEDS);
    const died = Math.min(t.sick - cured, t.sick * lv.deadly * (t.clinics ? 0.5 : 1));
    t.sick = Math.min(t.people - t.safe, Math.max(0, t.sick + caught - cured - died));
    t.safe += cured;
    t.people -= died;
    s.dead += died;
    if (t.sick < 0.5) t.sick = 0;
  });
  s.cure = Math.min(100, s.cure + s.labs * 2.2);
  s.money = Math.max(0, s.money + income(s));
  s.day++;
}
export function result(s: State): { won: boolean; stars: number; cure: boolean } | null {
  if (s.dead > s.lv.limit) return { won: false, stars: 0, cure: false };
  const gone = sickTotal(s) < 1;
  if (!gone && s.cure < 100) return null;
  return { won: true, stars: s.dead <= s.lv.limit * 0.35 ? 3 : s.dead <= s.lv.limit * 0.7 ? 2 : 1, cure: !gone };
}
const copy = (s: State): State => ({ ...s, towns: s.towns.map((t) => ({ ...t })), roads: s.roads.map((r) => ({ ...r })) });
function outlook(s: State): number {
  const t = copy(s);
  let cost = 0;
  for (let k = 0; k < 14 && sickTotal(t) > 0; k++) {
    nextDay(t);
    cost += sickTotal(t) * 0.02;
  }
  return t.dead + sickTotal(t) * 0.25 + cost - t.money * 0.06 - t.cure * 0.05;
}
/** The most useful action now, judged two weeks ahead, or null to wait. */
export function advise(s: State): Act | null {
  const now = outlook(s);
  let best: Act | null = null;
  let top = 0.3;
  const all: Act[] = [{ kind: 'lab' }, ...s.towns.flatMap((_, at): Act[] => [{ kind: 'clinic', at }, { kind: 'vaccine', at }]), ...s.roads.map((_, at): Act => ({ kind: 'road', at }))];
  for (const a of all) {
    if (!can(s, a)) continue;
    const t = copy(s);
    act(t, a);
    const v = now - outlook(t);
    if (v > top) {
      top = v;
      best = a;
    }
  }
  return best;
}
