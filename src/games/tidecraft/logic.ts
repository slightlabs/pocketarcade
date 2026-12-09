/**
 * Tidecraft: a thirty-day fishing season. Cast, hook, reel; fill the cooler,
 * sell at the harbour, upgrade, and sail to deeper water. Log all 24 species.
 * Pure rules, no DOM; the season state is plain JSON so it saves.
 */

export const DAYS = 30;
/** Real seconds per in-game day at normal speed. */
export const DAY_SECONDS = 90;
export const HABITATS = ['harbor', 'reef', 'kelp', 'abyss'] as const;
export type Habitat = (typeof HABITATS)[number];
export type Weather = 'clear' | 'cloudy' | 'rain' | 'storm';
export type When = 'day' | 'night' | 'any';

export interface Species {
  id: string;
  at: number;
  /** Relative chance among what can bite. */
  w: number;
  size: [number, number];
  price: number;
  when: When;
  weather?: Weather;
  /** 1 (lazy) … 5 (wild). */
  fight: number;
  col: string;
  /** 0 plain, 1 stripes, 2 spots, 3 glow. */
  look: number;
}

export const FISH: Species[] = [
  { id: 'sardine', at: 0, w: 10, size: [12, 20], price: 6, when: 'any', fight: 1, col: '#93c5fd', look: 0 },
  { id: 'mackerel', at: 0, w: 8, size: [25, 40], price: 12, when: 'day', fight: 2, col: '#60a5fa', look: 1 },
  { id: 'bream', at: 0, w: 6, size: [20, 35], price: 15, when: 'any', fight: 2, col: '#cbd5e1', look: 0 },
  { id: 'flounder', at: 0, w: 4, size: [25, 45], price: 22, when: 'day', fight: 2, col: '#a8a29e', look: 2 },
  { id: 'bass', at: 0, w: 3, size: [35, 70], price: 34, when: 'any', weather: 'rain', fight: 3, col: '#64748b', look: 1 },
  { id: 'eel', at: 0, w: 3, size: [50, 90], price: 40, when: 'night', fight: 3, col: '#57534e', look: 0 },
  { id: 'clown', at: 1, w: 9, size: [8, 12], price: 20, when: 'day', fight: 2, col: '#fb923c', look: 1 },
  { id: 'parrot', at: 1, w: 7, size: [30, 55], price: 32, when: 'day', fight: 2, col: '#34d399', look: 2 },
  { id: 'angel', at: 1, w: 6, size: [15, 30], price: 30, when: 'any', fight: 3, col: '#fde047', look: 1 },
  { id: 'puffer', at: 1, w: 5, size: [15, 35], price: 38, when: 'any', fight: 2, col: '#facc15', look: 2 },
  { id: 'lion', at: 1, w: 3, size: [25, 40], price: 60, when: 'night', fight: 4, col: '#f87171', look: 1 },
  { id: 'moray', at: 1, w: 2, size: [80, 150], price: 85, when: 'night', weather: 'rain', fight: 4, col: '#84cc16', look: 2 },
  { id: 'rockfish', at: 2, w: 8, size: [30, 55], price: 40, when: 'any', fight: 3, col: '#ef4444', look: 2 },
  { id: 'garibaldi', at: 2, w: 6, size: [20, 35], price: 46, when: 'day', fight: 3, col: '#f97316', look: 0 },
  { id: 'sheephead', at: 2, w: 5, size: [40, 80], price: 62, when: 'day', fight: 3, col: '#db2777', look: 1 },
  { id: 'lingcod', at: 2, w: 4, size: [60, 120], price: 80, when: 'any', fight: 4, col: '#65a30d', look: 2 },
  { id: 'opah', at: 2, w: 2, size: [80, 140], price: 130, when: 'day', weather: 'cloudy', fight: 4, col: '#e11d48', look: 2 },
  { id: 'sunfish', at: 2, w: 2, size: [120, 250], price: 160, when: 'day', weather: 'clear', fight: 3, col: '#94a3b8', look: 0 },
  { id: 'lantern', at: 3, w: 8, size: [6, 14], price: 70, when: 'any', fight: 3, col: '#22d3ee', look: 3 },
  { id: 'angler', at: 3, w: 5, size: [30, 80], price: 120, when: 'any', fight: 4, col: '#a78bfa', look: 3 },
  { id: 'gulper', at: 3, w: 4, size: [60, 160], price: 150, when: 'night', fight: 4, col: '#f472b6', look: 3 },
  { id: 'viper', at: 3, w: 3, size: [25, 50], price: 170, when: 'night', fight: 5, col: '#38bdf8', look: 3 },
  { id: 'oarfish', at: 3, w: 2, size: [300, 700], price: 320, when: 'any', weather: 'storm', fight: 5, col: '#e2e8f0', look: 1 },
  { id: 'leviathan', at: 3, w: 1, size: [900, 1500], price: 900, when: 'night', weather: 'storm', fight: 5, col: '#fbbf24', look: 3 },
];

export type Gear = 'rod' | 'boat' | 'cooler' | 'lure';
export const GEAR: Gear[] = ['rod', 'boat', 'cooler', 'lure'];
export const GEAR_MAX: Record<Gear, number> = { rod: 3, boat: 3, cooler: 3, lure: 3 };
export const GEAR_COST: Record<Gear, number[]> = {
  rod: [150, 450, 1100],
  boat: [250, 700, 1600],
  cooler: [120, 360, 800],
  lure: [200, 520, 1200],
};

export interface Catch { id: string; size: number }

export interface TideState {
  coins: number;
  earned: number;
  gear: Record<Gear, number>;
  at: number;
  /** Days since the season began, fractional. */
  t: number;
  day: number;
  weather: Weather;
  log: Record<string, { n: number; best: number }>;
  cooler: Catch[];
  phase: 'play' | 'done';
  seed: number;
}

export function rand(s: { seed: number }): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function createTide(seed: number): TideState {
  return {
    coins: 40,
    earned: 0,
    gear: { rod: 0, boat: 0, cooler: 0, lure: 0 },
    at: 0,
    t: 0.3,
    day: 0,
    weather: 'clear',
    log: {},
    cooler: [],
    phase: 'play',
    seed: seed >>> 0,
  };
}

export const coolerSize = (s: TideState) => 6 + 3 * s.gear.cooler;
export const isNight = (t: number) => {
  const h = t % 1;
  return h < 0.22 || h > 0.82;
};
export const species = (s: TideState) => Object.keys(s.log).length;
export const score = (s: TideState) => s.earned + species(s) * 150 + (species(s) === FISH.length ? 3000 : 0);
export const valueOf = (c: Catch) => {
  const f = FISH.find((x) => x.id === c.id)!;
  const mid = (f.size[0] + f.size[1]) / 2;
  return Math.round(f.price * (0.6 + 0.4 * (c.size / mid)));
};

/** Which species could bite here and now. */
export function biting(s: TideState): Species[] {
  const night = isNight(s.t);
  return FISH.filter((f) => f.at === s.at && (f.when === 'any' || (f.when === 'night') === night) && (!f.weather || f.weather === s.weather || (f.weather === 'rain' && s.weather === 'storm')));
}

/** Pick what takes the bait. The lure tilts the odds toward rarer fish and ones not yet logged. */
export function roll(s: TideState): Catch {
  const pool = biting(s);
  const ws = pool.map((f) => (f.w + s.gear.lure * (f.w <= 3 ? 1.2 : 0)) * (s.log[f.id] ? 1 : 1 + 0.25 * s.gear.lure));
  let r = rand(s) * ws.reduce((a, b) => a + b, 0);
  let f = pool[0]!;
  for (let i = 0; i < pool.length; i++) if ((r -= ws[i]!) <= 0) {
    f = pool[i]!;
    break;
  }
  const k = Math.pow(rand(s), 1.6);
  return { id: f.id, size: Math.round(f.size[0] + (f.size[1] - f.size[0]) * k) };
}

/** Seconds until a bite: faster with a better lure and in rain. */
export const biteWait = (s: TideState) => (2.2 + rand(s) * 4) * (1 - 0.12 * s.gear.lure) * (s.weather === 'rain' || s.weather === 'storm' ? 0.8 : 1);

// ---------- reeling ----------

/** The reel game: keep the catch zone over the fish until the meter fills. */
export interface Reel {
  fish: number;
  fishV: number;
  zone: number;
  zoneV: number;
  zoneH: number;
  progress: number;
  fight: number;
  turn: number;
}

export function createReel(s: TideState, c: Catch): Reel {
  const f = FISH.find((x) => x.id === c.id)!;
  return { fish: 0.5, fishV: 0, zone: 0.3, zoneV: 0, zoneH: 0.3 + 0.025 * s.gear.rod, progress: 0.35, fight: f.fight, turn: 0 };
}

/** Holding lifts the zone; letting go lets it sink. Returns 'caught', 'lost' or null. */
export function stepReel(r: Reel, dt: number, holding: boolean, rnd: () => number, rod = 0): 'caught' | 'lost' | null {
  // The fish darts between targets; wilder fish dart more often and further.
  r.turn -= dt;
  if (r.turn <= 0) {
    r.turn = (1.6 - r.fight * 0.22) * (0.5 + rnd());
    r.fishV = (rnd() - 0.5) * (0.3 + r.fight * 0.32);
  }
  r.fish = Math.max(0.03, Math.min(0.97, r.fish + r.fishV * dt));
  if (r.fish <= 0.03 || r.fish >= 0.97) r.fishV = -r.fishV;
  r.zoneV += (holding ? 1.9 : -1.7) * dt;
  r.zoneV *= 1 - 1.5 * dt;
  r.zone += r.zoneV * dt;
  if (r.zone < 0) {
    r.zone = 0;
    r.zoneV = Math.max(0, r.zoneV) * -0.3;
  }
  if (r.zone > 1 - r.zoneH) {
    r.zone = 1 - r.zoneH;
    r.zoneV = Math.min(0, r.zoneV) * -0.3;
  }
  const inside = r.fish >= r.zone && r.fish <= r.zone + r.zoneH;
  r.progress += (inside ? 0.26 + rod * 0.03 : -(0.1 + r.fight * 0.035)) * dt;
  if (r.progress >= 1) return 'caught';
  if (r.progress <= 0) return 'lost';
  return null;
}

// ---------- the season ----------

export function land(s: TideState, c: Catch): { first: boolean; record: boolean; full: boolean } {
  const e = s.log[c.id];
  const out = { first: !e, record: !!e && c.size > e.best, full: false };
  s.log[c.id] = { n: (e?.n ?? 0) + 1, best: Math.max(e?.best ?? 0, c.size) };
  if (s.cooler.length >= coolerSize(s)) out.full = true;
  else s.cooler.push(c);
  if (species(s) === FISH.length) s.phase = 'done';
  return out;
}

export function sellAll(s: TideState): number {
  if (s.at !== 0) return 0;
  const v = s.cooler.reduce((a, c) => a + valueOf(c), 0);
  s.coins += v;
  s.earned += v;
  s.cooler = [];
  return v;
}

/** Let one go (to make room). */
export const release = (s: TideState, i: number) => void s.cooler.splice(i, 1);

export const gearCost = (s: TideState, g: Gear) => GEAR_COST[g][s.gear[g]] ?? Infinity;
export function buyGear(s: TideState, g: Gear): boolean {
  const c = gearCost(s, g);
  if (s.at !== 0 || s.coins < c) return false;
  s.coins -= c;
  s.gear[g]++;
  return true;
}

/** Sail to another fishing ground; your boat decides how far out you can go. Takes a little time. */
export function sail(s: TideState, to: number): Weather[] {
  if (to === s.at || to < 0 || to > s.gear.boat || s.phase !== 'play') return [];
  s.at = to;
  return advance(s, 0.06);
}

const WEATHER: Weather[] = ['clear', 'clear', 'cloudy', 'cloudy', 'rain', 'storm'];

/** Advance the clock. Each new day rolls the weather; the season ends after day 30. Returns new weathers. */
export function advance(s: TideState, dt: number): Weather[] {
  if (s.phase !== 'play') return [];
  const out: Weather[] = [];
  s.t += dt;
  while (Math.floor(s.t) > s.day) {
    s.day++;
    if (s.day >= DAYS) {
      s.phase = 'done';
      return out;
    }
    // Weather tends to persist.
    if (rand(s) < 0.6) s.weather = WEATHER[Math.floor(rand(s) * WEATHER.length)]!;
    out.push(s.weather);
  }
  return out;
}
