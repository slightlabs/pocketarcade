/**
 * Orbit Hop rules (original one-tap arcade game):
 * - The satellite orbits the current planet. A launch sends it flying in a
 *   straight line along its current tangent.
 * - Entering another planet's orbit ring captures it; the new orbit keeps
 *   the direction the satellite arrived with.
 * - Leaving the visible play area ends the run.
 * - +10 per planet of new progress, +5 per star collected.
 */

import type { Difficulty } from '../shared/difficulty';

export const W = 480;
export const H = 640;
export const LAUNCH_SPEED = 430;
export const STAR_RADIUS = 16;
export const POINTS_PER_PLANET = 10;
export const POINTS_PER_STAR = 5;
/** Per-difficulty shape of the course. */
const TUNING: Record<Difficulty, { orbit: number; gap: number; spin: number; driftFrom: number }> = {
  easy: { orbit: 14, gap: 0.88, spin: 0.8, driftFrom: 20 },
  normal: { orbit: 0, gap: 1, spin: 1, driftFrom: 12 },
  hard: { orbit: -8, gap: 1.05, spin: 1.15, driftFrom: 8 },
};

/** Angular speed (rad/s) on planet `index`. */
export const spinFor = (index: number, difficulty: Difficulty = 'normal'): number =>
  Math.min(4, 2.1 + index * 0.06) * TUNING[difficulty].spin;

const CAMERA_ANCHOR = 0.68; // current planet sits this far down the screen
const MARGIN = 30;

export interface Planet {
  baseX: number;
  x: number;
  y: number;
  r: number;
  orbit: number;
  /** Signed angular speed used when the satellite starts on this planet. */
  spin: number;
  drift: { amp: number; freq: number; phase: number } | null;
  hue: number;
}

export interface Star {
  x: number;
  y: number;
  taken: boolean;
}

export interface OrbitState {
  planets: Planet[];
  stars: Star[];
  current: number;
  maxIndex: number;
  angle: number;
  omega: number;
  sat: { x: number; y: number };
  vel: { x: number; y: number };
  flying: boolean;
  camY: number;
  time: number;
  score: number;
  over: boolean;
  rng: () => number;
  difficulty: Difficulty;
}

export type OrbitEvent = 'launch' | 'capture' | 'star' | 'over';

function makePlanet(index: number, prev: Planet | null, rng: () => number, difficulty: Difficulty): Planet {
  const t = TUNING[difficulty];
  const r = 16 + rng() * 16;
  const orbit = r + 26 + rng() * 14 + Math.max(0, 20 - index) + t.orbit;
  let x = W / 2;
  let y = H * CAMERA_ANCHOR;
  if (prev) {
    const gap = (170 + Math.min(index * 3, 70) + rng() * 40) * t.gap;
    y = prev.y - gap;
    // Keep the next planet reachable but not directly above.
    for (let tries = 0; tries < 20; tries++) {
      x = 70 + rng() * (W - 140);
      const dx = Math.abs(x - prev.baseX);
      if (dx >= 50 && dx <= 260) break;
    }
  }
  const speed = spinFor(index, difficulty);
  const drift =
    index >= t.driftFrom && rng() < Math.min(0.6, 0.2 + (index - t.driftFrom) * 0.03)
      ? { amp: 30 + rng() * 40, freq: 0.6 + rng() * 0.6, phase: rng() * Math.PI * 2 }
      : null;
  if (drift) x = Math.min(Math.max(x, 70 + drift.amp), W - 70 - drift.amp);
  return { baseX: x, x, y, r, orbit, spin: rng() < 0.5 ? speed : -speed, drift, hue: index % 5 };
}

function extend(s: OrbitState): void {
  while (s.planets.length < s.current + 6) {
    const prev = s.planets[s.planets.length - 1] ?? null;
    const p = makePlanet(s.planets.length, prev, s.rng, s.difficulty);
    if (prev && s.rng() < 0.55) {
      // A bonus star somewhere along the gap.
      const t = 0.35 + s.rng() * 0.3;
      s.stars.push({
        x: prev.baseX + (p.baseX - prev.baseX) * t + (s.rng() - 0.5) * 80,
        y: prev.y + (p.y - prev.y) * t,
        taken: false,
      });
    }
    s.planets.push(p);
  }
}

function placeOnOrbit(s: OrbitState): void {
  const p = s.planets[s.current]!;
  s.sat.x = p.x + Math.cos(s.angle) * p.orbit;
  s.sat.y = p.y + Math.sin(s.angle) * p.orbit;
}

export function createOrbitState(rng: () => number, difficulty: Difficulty = 'normal'): OrbitState {
  const s: OrbitState = {
    planets: [],
    stars: [],
    current: 0,
    maxIndex: 0,
    angle: -Math.PI / 2,
    omega: 0,
    sat: { x: 0, y: 0 },
    vel: { x: 0, y: 0 },
    flying: false,
    camY: 0,
    time: 0,
    score: 0,
    over: false,
    rng,
    difficulty,
  };
  extend(s);
  s.omega = s.planets[0]!.spin;
  placeOnOrbit(s);
  return s;
}

export function launch(s: OrbitState): boolean {
  if (s.flying || s.over) return false;
  const dir = Math.sign(s.omega) || 1;
  // Tangent of the circle in the direction of travel.
  s.vel.x = -Math.sin(s.angle) * dir * LAUNCH_SPEED;
  s.vel.y = Math.cos(s.angle) * dir * LAUNCH_SPEED;
  s.flying = true;
  return true;
}

export function stepOrbit(s: OrbitState, dt: number): OrbitEvent[] {
  const events: OrbitEvent[] = [];
  if (s.over) return events;
  s.time += dt;

  for (const p of s.planets) {
    if (p.drift) p.x = p.baseX + Math.sin(s.time * p.drift.freq + p.drift.phase) * p.drift.amp;
  }

  if (!s.flying) {
    s.angle += s.omega * dt;
    placeOnOrbit(s);
  } else {
    s.sat.x += s.vel.x * dt;
    s.sat.y += s.vel.y * dt;

    for (const st of s.stars) {
      if (!st.taken && Math.hypot(st.x - s.sat.x, st.y - s.sat.y) <= STAR_RADIUS) {
        st.taken = true;
        s.score += POINTS_PER_STAR;
        events.push('star');
      }
    }

    for (let i = 0; i < s.planets.length; i++) {
      if (i === s.current) continue;
      const p = s.planets[i]!;
      const rx = s.sat.x - p.x;
      const ry = s.sat.y - p.y;
      if (Math.hypot(rx, ry) > p.orbit) continue;
      // Capture: keep turning the way we were travelling.
      const cross = rx * s.vel.y - ry * s.vel.x;
      const speed = spinFor(i, s.difficulty);
      s.omega = cross >= 0 ? speed : -speed;
      s.current = i;
      s.angle = Math.atan2(ry, rx);
      s.flying = false;
      placeOnOrbit(s);
      if (i > s.maxIndex) {
        s.score += POINTS_PER_PLANET * (i - s.maxIndex);
        s.maxIndex = i;
      }
      extend(s);
      events.push('capture');
      break;
    }
  }

  // Camera eases towards the current planet.
  const target = s.planets[s.current]!.y - H * CAMERA_ANCHOR;
  s.camY += (target - s.camY) * Math.min(1, dt * 3);

  const sy = s.sat.y - s.camY;
  if (s.flying && (s.sat.x < -MARGIN || s.sat.x > W + MARGIN || sy < -MARGIN || sy > H + MARGIN)) {
    s.over = true;
    events.push('over');
  }

  // Forget stars far below the camera.
  if (s.stars.length > 20) s.stars = s.stars.filter((st) => st.y < s.camY + H + 200);
  return events;
}
