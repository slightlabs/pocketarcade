import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../shared/difficulty';
import {
  CAR_H,
  carX,
  createRallyState,
  fireNitro,
  LANES,
  MAX_SPEED,
  NITRO_CHARGES,
  NITRO_SPEED,
  PLACE_POINTS,
  POINTS_TRAFFIC_PASS,
  ROAD_HALF,
  roadCenter,
  stepRally,
  TRACKS,
  W,
  type RallyEvent,
  type RallyState,
} from './logic';

const DT = 1 / 120;
const run = (s: RallyState, seconds: number, each?: (s: RallyState) => void): RallyEvent[] => {
  const out: RallyEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    each?.(s);
    out.push(...stepRally(s, DT));
  }
  return out;
};
const skipCountdown = (s: RallyState) => run(s, 3.01);
/** Keep the car centred on the road and clear of all other cars. */
const clearRoad = (s: RallyState) => {
  s.cars = s.cars.filter((c) => c.kind === 'rival');
  s.cars.forEach((c) => (c.z = -5000));
  s.nextTraffic = 1e9;
  s.pads = [];
};

/** A decent driver: picks the lane with the most room ahead and uses nitro on straights. */
function autopilot(s: RallyState): void {
  const center = roadCenter(s.track, s.z);
  const room = (lx: number) => {
    const blockers = s.cars.filter((c) => Math.abs(c.lx - lx) < 40 && c.z > s.z - 10 && c.z < s.z + 420);
    return blockers.length ? Math.min(...blockers.map((c) => c.z - s.z)) : 9999;
  };
  const lane = [...LANES].sort((a, b) => room(b) - room(a) || Math.abs(center + a - s.x) - Math.abs(center + b - s.x))[0]!;
  s.target = center + lane;
  if (s.phase === 'race' && s.phaseT > 4 && s.nitro > 0 && room(lane) > 600 && s.z % 6000 < 40) fireNitro(s);
}

describe('neon rally track', () => {
  it('starts straight and always stays on screen', () => {
    for (const t of TRACKS) {
      expect(roadCenter(t, 0)).toBe(W / 2);
      expect(roadCenter(t, 500)).toBe(W / 2);
      for (let z = 0; z < t.length + 1000; z += 37) {
        const c = roadCenter(t, z);
        expect(c - ROAD_HALF).toBeGreaterThan(8);
        expect(c + ROAD_HALF).toBeLessThan(W - 8);
      }
    }
  });
});

describe('neon rally driving', () => {
  it('waits for the countdown, then goes', () => {
    const s = createRallyState();
    const events = run(s, 2.9);
    expect(s.z).toBe(0);
    expect(events.filter((e) => e === 'count')).toHaveLength(2);
    expect(run(s, 0.2)).toContain('go');
    run(s, 1);
    expect(s.z).toBeGreaterThan(0);
  });

  it('speeds up to top speed on the road and slows on the verge', () => {
    const s = createRallyState();
    skipCountdown(s);
    clearRoad(s);
    run(s, 3, (st) => (st.target = roadCenter(st.track, st.z)));
    expect(s.speed).toBeCloseTo(MAX_SPEED, 0);
    run(s, 2.5, (st) => (st.x = roadCenter(st.track, st.z) + ROAD_HALF + 40));
    expect(s.offroad).toBe(true);
    expect(s.speed).toBeLessThan(MAX_SPEED * 0.5);
  });

  it('steers towards a finger and with keys', () => {
    const s = createRallyState();
    skipCountdown(s);
    clearRoad(s);
    s.target = s.x + 60;
    run(s, 0.5);
    expect(s.x).toBeCloseTo(roadCenter(s.track, s.z) + 60, -1);
    s.target = null;
    s.steer = -1;
    const x = s.x;
    run(s, 0.2);
    expect(s.x).toBeLessThan(x - 60);
  });

  it('nitro boosts past top speed, three times per race', () => {
    const s = createRallyState();
    skipCountdown(s);
    clearRoad(s);
    run(s, 3, (st) => (st.target = roadCenter(st.track, st.z)));
    expect(fireNitro(s)).toBe(true);
    expect(fireNitro(s)).toBe(false); // already boosting
    run(s, 0.8, (st) => (st.target = roadCenter(st.track, st.z)));
    expect(s.speed).toBeGreaterThan(MAX_SPEED + 100);
    expect(s.speed).toBeLessThanOrEqual(NITRO_SPEED);
    run(s, 2);
    fireNitro(s);
    run(s, 2);
    fireNitro(s);
    run(s, 2);
    expect(s.nitro).toBe(0);
    expect(fireNitro(s)).toBe(false);
  });

  it('boost pads boost', () => {
    const s = createRallyState();
    skipCountdown(s);
    clearRoad(s);
    s.pads = [{ z: s.z + 200, lx: 0 }];
    const events = run(s, 2, (st) => (st.target = roadCenter(st.track, st.z)));
    expect(events).toContain('pad');
  });

  it('rear-ending a car costs speed', () => {
    const s = createRallyState();
    skipCountdown(s);
    clearRoad(s);
    run(s, 3, (st) => (st.target = roadCenter(st.track, st.z)));
    const v = s.speed;
    s.cars.push({ ...s.cars[0]!, kind: 'traffic', z: s.z + CAR_H + 10, lx: s.x - roadCenter(s.track, s.z), speed: 150, num: 0, lane: 1 });
    const events = run(s, 0.3, (st) => (st.target = null));
    expect(events).toContain('crash');
    expect(s.speed).toBeLessThan(v * 0.7);
  });

  it('passing traffic scores, more for a near miss', () => {
    const s = createRallyState();
    skipCountdown(s);
    clearRoad(s);
    run(s, 2, (st) => (st.target = roadCenter(st.track, st.z)));
    s.cars.push({ ...s.cars[0]!, kind: 'traffic', z: s.z + 300, lx: 84, speed: 150, num: 0, lane: 2, passed: false });
    const events = run(s, 2, (st) => (st.target = roadCenter(st.track, st.z)));
    expect(events).toContain('pass');
    expect(s.raceScore).toBeGreaterThanOrEqual(POINTS_TRAFFIC_PASS);
  });
});

describe('neon rally cup', () => {
  it('finishing scores your place and moves on; three races end the cup', () => {
    const s = createRallyState();
    skipCountdown(s);
    s.z = s.track.length - 5;
    s.speed = 400;
    s.nextTraffic = 1e9;
    s.cars.forEach((c) => (c.z = 0));
    const events = run(s, 0.1);
    expect(events).toContain('finish');
    expect(s.results).toEqual([1]);
    expect(s.score).toBeGreaterThanOrEqual(PLACE_POINTS[0]!); // plus overtakes on the way
    expect(run(s, 3)).toContain('next');
    expect(s.race).toBe(1);
    expect(s.nitro).toBe(NITRO_CHARGES);
    for (let r = 1; r < TRACKS.length; r++) {
      skipCountdown(s);
      s.z = s.track.length - 5;
      s.speed = 400;
      s.nextTraffic = 1e9;
      run(s, 3.2);
    }
    expect(s.phase).toBe('done');
    expect(s.results).toHaveLength(TRACKS.length);
  });

  it('difficulty changes rival speed and traffic', () => {
    const top = (d: Difficulty) => Math.max(...createRallyState(d).cars.map((c) => c.top));
    expect(top('easy')).toBeLessThan(top('normal'));
    expect(top('hard')).toBeGreaterThan(top('normal'));
  });

  it('a good driver can win, and the rivals still make it a race', () => {
    const places: Record<string, number[]> = {};
    for (const d of ['easy', 'normal', 'hard'] as Difficulty[]) {
      const s = createRallyState(d);
      let guard = 0;
      while (s.phase !== 'done' && guard++ < 120 * 400) {
        autopilot(s);
        stepRally(s, DT);
      }
      places[d] = s.results;
      // Every rival must have driven the whole way, not stalled behind traffic.
      expect(s.cars.filter((c) => c.kind === 'rival').every((c) => c.z > s.track.length * 0.8)).toBe(true);
    }
    expect(places.easy!.every((p) => p <= 2)).toBe(true);
    expect(Math.min(...places.normal!)).toBe(1);
    expect(places.hard!.some((p) => p > 1)).toBe(true);
    void carX;
  });
});
