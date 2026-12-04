/**
 * Neon Rally rules (original top-down racer).
 *
 * - A cup of three races against three CPU rivals. The road winds and is full
 *   of slower traffic. Your car speeds up on its own; you steer.
 * - Leaving the road slows you down a lot. Bumping into cars costs speed.
 * - Boost pads (chevrons) and three nitro charges per race give bursts of speed.
 * - Points: finishing place (150 / 100 / 60 / 30), +20 per rival you overtake,
 *   +5 per traffic car passed and +10 for a near miss.
 *
 * Coordinates: x is screen-space (0..W); z is distance along the track, in the
 * same units. The player is drawn at a fixed screen height (PLAYER_Y).
 */
import type { Difficulty } from '../shared/difficulty';
import { createRng } from '../shared/math';

export const W = 480;
export const H = 640;
export const PLAYER_Y = 520;
export const ROAD_HALF = 125;
export const LANES = [-84, 0, 84] as const;
export const CAR_W = 34;
export const CAR_H = 58;
export const MAX_SPEED = 470;
const ACCEL = 240;
const OFFROAD_MAX = 200;
const STEER = 380;
export const NITRO_SPEED = 690;
const NITRO_TIME = 1.6;
const PAD_TIME = 1.1;
export const NITRO_CHARGES = 3;
const COUNTDOWN = 3;
const FINISH_PAUSE = 2.8;
const CRASH_COOLDOWN = 0.5;

export const PLACE_POINTS = [150, 100, 60, 30];
export const POINTS_RIVAL_PASS = 20;
export const POINTS_TRAFFIC_PASS = 5;
export const POINTS_NEAR_MISS = 10;

export interface Track {
  name: string;
  length: number;
  /** Curve amplitudes (px) and wavelengths for the road centre. */
  a: number;
  la: number;
  b: number;
  lb: number;
  theme: number;
}

export const TRACKS: Track[] = [
  { name: 'Harbor Loop', length: 21000, a: 58, la: 560, b: 24, lb: 240, theme: 0 },
  { name: 'Dune Run', length: 23000, a: 68, la: 480, b: 28, lb: 210, theme: 1 },
  { name: 'Neon Night', length: 25000, a: 74, la: 420, b: 24, lb: 180, theme: 2 },
];

export const TUNING: Record<Difficulty, { rival: number; traffic: number }> = {
  easy: { rival: 0.9, traffic: 0.7 },
  normal: { rival: 1, traffic: 1 },
  hard: { rival: 1.06, traffic: 1.3 },
};

export interface Car {
  z: number;
  /** Offset from the road centre (rivals and traffic follow the road). */
  lx: number;
  speed: number;
  kind: 'rival' | 'traffic';
  color: number;
  /** Rivals: top speed and the lane they're heading for. */
  top: number;
  lane: number;
  boostT: number;
  /** Traffic: already counted as passed / near-missed. */
  passed: boolean;
  /** Rival number shown on the roof (1..3), 0 for traffic. */
  num: number;
  finished: number | null;
}

export interface Pad {
  z: number;
  lx: number;
}

export type Phase = 'countdown' | 'race' | 'finish' | 'done';

export interface RallyState {
  race: number;
  track: Track;
  x: number;
  z: number;
  speed: number;
  steer: number; // -1, 0, 1 from keys
  target: number | null; // pointer x
  nitro: number;
  nitroT: number;
  padT: number;
  crashT: number;
  cars: Car[];
  pads: Pad[];
  phase: Phase;
  phaseT: number;
  /** Finishing order of this race so far (car numbers; 0 = you). */
  order: number[];
  place: number;
  score: number;
  raceScore: number;
  results: number[]; // places per race
  offroad: boolean;
  time: number;
  difficulty: Difficulty;
  rng: () => number;
  nextTraffic: number;
}

export type RallyEvent = 'count' | 'go' | 'nitro' | 'pad' | 'crash' | 'pass' | 'near' | 'overtake' | 'finish' | 'next' | 'done';

/** Road centre x at distance z (straight for the first stretch of each race). */
export function roadCenter(t: Track, z: number): number {
  const ramp = Math.min(1, Math.max(0, (z - 600) / 1400));
  return W / 2 + ramp * (t.a * Math.sin(z / t.la) + t.b * Math.sin(z / t.lb + 1.3));
}

export const onRoad = (s: Pick<RallyState, 'track'>, x: number, z: number): boolean =>
  Math.abs(x - roadCenter(s.track, z)) <= ROAD_HALF - CAR_W / 2 + 6;

export const carX = (s: Pick<RallyState, 'track'>, c: Pick<Car, 'z' | 'lx'>): number => roadCenter(s.track, c.z) + c.lx;

function startRace(s: RallyState, index: number): void {
  const track = TRACKS[index]!;
  s.race = index;
  s.track = track;
  s.rng = createRng(1000 + index * 77);
  s.z = 0;
  s.x = roadCenter(track, 0) + LANES[1];
  s.speed = 0;
  s.nitro = NITRO_CHARGES;
  s.nitroT = 0;
  s.padT = 0;
  s.crashT = 0;
  s.target = null;
  s.order = [];
  s.place = 4;
  s.raceScore = 0;
  s.phase = 'countdown';
  s.phaseT = 0;
  s.nextTraffic = 700;
  const k = TUNING[s.difficulty].rival;
  // Grid: you start at the back; rivals ahead in the other lanes.
  s.cars = [
    { lane: 0, z: 150, top: 482 * k },
    { lane: 2, z: 90, top: 468 * k },
    { lane: 0, z: 30, top: 456 * k },
  ].map((r, i) => ({
    z: r.z,
    lx: LANES[r.lane]!,
    speed: 0,
    kind: 'rival' as const,
    color: i,
    top: r.top,
    lane: r.lane,
    boostT: 0,
    passed: false,
    num: i + 1,
    finished: null,
  }));
  s.pads = [];
  for (let z = 2200; z < track.length - 1200; z += 1700 + s.rng() * 900) {
    s.pads.push({ z, lx: LANES[Math.floor(s.rng() * 3)]! });
  }
}

export function createRallyState(difficulty: Difficulty = 'normal', race = 0): RallyState {
  const s = {
    score: 0,
    results: [],
    time: 0,
    steer: 0,
    offroad: false,
    difficulty,
  } as unknown as RallyState;
  startRace(s, race);
  return s;
}

/** Fire a nitro charge. */
export function fireNitro(s: RallyState): boolean {
  if (s.phase !== 'race' || s.nitro <= 0 || s.nitroT > 0) return false;
  s.nitro -= 1;
  s.nitroT = NITRO_TIME;
  return true;
}

function spawnTraffic(s: RallyState): void {
  const density = TUNING[s.difficulty].traffic;
  while (s.nextTraffic < s.z + 1400 && s.nextTraffic < s.track.length - 400) {
    const lane = Math.floor(s.rng() * 3);
    // Never block all three lanes at once: keep a gap from the previous car.
    s.cars.push({
      z: s.nextTraffic,
      lx: LANES[lane]!,
      speed: 170 + s.rng() * 110,
      kind: 'traffic',
      color: Math.floor(s.rng() * 4),
      top: 0,
      lane,
      boostT: 0,
      passed: false,
      num: 0,
      finished: null,
    });
    s.nextTraffic += (260 + s.rng() * 300) / density;
  }
}

const overlap = (ax: number, az: number, bx: number, bz: number) =>
  Math.abs(ax - bx) < CAR_W - 2 && Math.abs(az - bz) < CAR_H - 4;

function stepRivals(s: RallyState, dt: number, events: RallyEvent[]): void {
  for (const r of s.cars) {
    if (r.kind !== 'rival') continue;
    if (r.finished !== null) {
      r.speed = Math.max(0, r.speed - 300 * dt);
      r.z += r.speed * dt;
      continue;
    }
    // Mild catch-up so races stay close, without cheating outright.
    const gap = r.z - s.z;
    const band = gap < -700 ? 1.07 : gap > 1100 ? 0.94 : 1;
    let top = r.top * band;
    if (r.boostT > 0) {
      r.boostT -= dt;
      top = NITRO_SPEED * 0.92;
    }
    r.speed = r.speed < top ? Math.min(top, r.speed + ACCEL * dt) : Math.max(top, r.speed - 400 * dt);

    // Change lanes to get round slower cars ahead.
    const blocked = (lane: number) =>
      s.cars.some((c) => c !== r && c.lane === lane && c.z > r.z && c.z - r.z < 190 && c.speed < r.speed);
    if (blocked(r.lane)) {
      const options = [r.lane - 1, r.lane + 1].filter((l) => l >= 0 && l <= 2 && !blocked(l));
      if (options.length) r.lane = options[Math.floor(s.rng() * options.length)]!;
      else r.speed = Math.max(0, r.speed - 500 * dt);
    }
    const want = LANES[r.lane]!;
    r.lx += Math.max(-200 * dt, Math.min(200 * dt, want - r.lx));

    for (const p of s.pads) {
      if (Math.abs(p.z - r.z) < 20 && Math.abs(p.lx - r.lx) < 30) r.boostT = PAD_TIME;
    }
    r.z += r.speed * dt;
    if (r.z >= s.track.length) {
      r.finished = s.time;
      s.order.push(r.num);
    }
  }
  void events;
}

export function stepRally(s: RallyState, dt: number): RallyEvent[] {
  const events: RallyEvent[] = [];
  if (s.phase === 'done') return events;
  s.time += dt;
  s.phaseT += dt;

  if (s.phase === 'countdown') {
    const before = Math.ceil(COUNTDOWN - (s.phaseT - dt));
    const now = Math.ceil(COUNTDOWN - s.phaseT);
    if (now !== before && now > 0) events.push('count');
    if (s.phaseT >= COUNTDOWN) {
      s.phase = 'race';
      s.phaseT = 0;
      events.push('go');
    }
    return events;
  }

  if (s.phase === 'finish') {
    // Coast past the line while the result shows.
    s.speed = Math.max(0, s.speed - 260 * dt);
    s.z += s.speed * dt;
    stepRivals(s, dt, events);
    if (s.phaseT >= FINISH_PAUSE) {
      if (s.race + 1 < TRACKS.length) {
        startRace(s, s.race + 1);
        events.push('next');
      } else {
        s.phase = 'done';
        events.push('done');
      }
    }
    return events;
  }

  // ---- Player
  if (s.nitroT > 0) s.nitroT = Math.max(0, s.nitroT - dt);
  if (s.padT > 0) s.padT = Math.max(0, s.padT - dt);
  if (s.crashT > 0) s.crashT = Math.max(0, s.crashT - dt);
  const prevCenter = roadCenter(s.track, s.z);

  s.offroad = !onRoad(s, s.x, s.z);
  const top = s.offroad ? OFFROAD_MAX : s.nitroT > 0 || s.padT > 0 ? NITRO_SPEED : MAX_SPEED;
  if (s.speed < top) s.speed = Math.min(top, s.speed + (s.nitroT > 0 || s.padT > 0 ? ACCEL * 3 : ACCEL) * dt);
  else s.speed = Math.max(top, s.speed - (s.offroad ? 700 : 300) * dt);

  // Steering: keys move at a fixed rate; a finger/mouse target is chased.
  let dx = s.steer * STEER * dt;
  if (s.steer === 0 && s.target !== null) {
    const d = s.target - s.x;
    dx = Math.max(-STEER * dt, Math.min(STEER * dt, d));
  }
  s.x = Math.max(CAR_W / 2 + 4, Math.min(W - CAR_W / 2 - 4, s.x + dx));
  s.z += s.speed * dt;
  // A finger target follows the road, so you don't have to chase every bend.
  if (s.target !== null) s.target += roadCenter(s.track, s.z) - prevCenter;

  for (const p of s.pads) {
    if (Math.abs(p.z - s.z) < 24 && Math.abs(roadCenter(s.track, p.z) + p.lx - s.x) < 32 && s.padT <= 0) {
      s.padT = PAD_TIME;
      events.push('pad');
    }
  }

  spawnTraffic(s);
  for (const c of s.cars) {
    if (c.kind !== 'traffic') continue;
    // Traffic queues behind slower traffic in its lane instead of overlapping.
    const ahead = s.cars.find((o) => o !== c && o.kind === 'traffic' && o.lane === c.lane && o.z > c.z && o.z - c.z < CAR_H + 30);
    if (ahead) c.speed = Math.min(c.speed, ahead.speed);
    c.z += c.speed * dt;
  }
  stepRivals(s, dt, events);

  // ---- Collisions, passes and near misses
  for (const c of s.cars) {
    const cx = carX(s, c);
    if (overlap(s.x, s.z, cx, c.z)) {
      if (s.crashT <= 0) {
        s.crashT = CRASH_COOLDOWN;
        events.push('crash');
      }
      if (s.z < c.z) {
        // Rear-ended them: you lose speed and drop back.
        s.speed = Math.min(s.speed * 0.55, c.speed * 0.9);
        s.z = c.z - (CAR_H - 4);
      } else {
        c.speed *= 0.6;
        c.z = s.z - (CAR_H - 4);
      }
      // Nudge apart sideways.
      const push = s.x < cx ? -1 : 1;
      s.x += push * 10;
      if (c.kind === 'rival') c.lx -= push * 8;
    }
    if (c.kind === 'traffic' && !c.passed && c.z < s.z - CAR_H) {
      c.passed = true;
      s.raceScore += POINTS_TRAFFIC_PASS;
      events.push('pass');
      if (Math.abs(s.x - cx) < CAR_W + 16) {
        s.raceScore += POINTS_NEAR_MISS;
        events.push('near');
      }
    }
  }
  // Rivals overtaken this step (either way).
  for (const r of s.cars) {
    if (r.kind !== 'rival' || r.finished !== null) continue;
    const ahead = r.z > s.z;
    if (r.passed && ahead) r.passed = false;
    else if (!r.passed && !ahead && r.z < s.z - CAR_H) {
      r.passed = true;
      s.raceScore += POINTS_RIVAL_PASS;
      events.push('overtake');
    }
  }
  // Traffic far behind can go.
  s.cars = s.cars.filter((c) => c.kind === 'rival' || c.z > s.z - 900);

  s.place = 1 + s.order.length + s.cars.filter((c) => c.kind === 'rival' && c.finished === null && c.z > s.z).length;

  if (s.z >= s.track.length) {
    s.order.push(0);
    s.place = s.order.length;
    s.results.push(s.place);
    s.raceScore += PLACE_POINTS[s.place - 1] ?? 0;
    s.score += s.raceScore;
    s.phase = 'finish';
    s.phaseT = 0;
    s.target = null;
    events.push('finish');
  }
  return events;
}

/** Score including points earned so far in the current race. */
export const liveScore = (s: RallyState): number => s.score + (s.phase === 'race' ? s.raceScore : 0);

export const ordinal = (n: number): string => ['1st', '2nd', '3rd', '4th'][n - 1] ?? `${n}th`;
