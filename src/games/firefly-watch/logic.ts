/** Firefly Watch: follow a few fireflies among many that look the same. */
export interface Fly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Heading drift, so paths curve. */
  spin: number;
}
export interface Band {
  flies: number;
  targets: number;
  /** Pixels a second. */
  speed: number;
  /** Seconds of drifting. */
  time: number;
  /** Bushes to pass behind. */
  bushes: number;
}
export function bandFor(level: number): Band {
  return {
    targets: Math.min(6, 2 + Math.floor(level / 6)),
    flies: Math.min(13, 6 + Math.floor(level / 4)),
    speed: Math.min(120, 52 + level * 2),
    time: Math.min(9, 4.5 + level * 0.14),
    bushes: level < 10 ? 0 : Math.min(3, 1 + Math.floor((level - 10) / 8)),
  };
}
export const ROUNDS = 3;

/** The meadow the fireflies fly in. */
export const AREA = { x: 22, y: 78, w: 316, h: 440 };
/** They never come closer than this, so the eye can always tell two apart. */
export const GAP = 34;

export function makeFlies(rng: () => number, n: number, speed: number): Fly[] {
  const out: Fly[] = [];
  while (out.length < n) {
    const x = AREA.x + 20 + rng() * (AREA.w - 40);
    const y = AREA.y + 20 + rng() * (AREA.h - 40);
    if (out.some((f) => Math.hypot(f.x - x, f.y - y) < GAP * 1.6)) continue;
    const a = rng() * Math.PI * 2;
    out.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, spin: (rng() - 0.5) * 2 });
  }
  return out;
}

/** Move everyone on: they curve about, bounce off the edges and swerve round each other. */
export function drift(flies: Fly[], dt: number, speed: number, rng: () => number): void {
  for (const f of flies) {
    if (rng() < dt * 1.5) f.spin = (rng() - 0.5) * 3;
    const a = Math.atan2(f.vy, f.vx) + f.spin * dt;
    f.vx = Math.cos(a) * speed;
    f.vy = Math.sin(a) * speed;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.x < AREA.x) f.vx = Math.abs(f.vx);
    if (f.x > AREA.x + AREA.w) f.vx = -Math.abs(f.vx);
    if (f.y < AREA.y) f.vy = Math.abs(f.vy);
    if (f.y > AREA.y + AREA.h) f.vy = -Math.abs(f.vy);
  }
  // Two that meet swap the part of their motion along the line between them, like billiard balls.
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < flies.length; i++)
      for (let j = 0; j < i; j++) {
        const a = flies[i]!;
        const b = flies[j]!;
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        if (d >= GAP) continue;
        const nx = (a.x - b.x) / d;
        const ny = (a.y - b.y) / d;
        const push = (GAP - d) / 2;
        a.x += nx * push;
        a.y += ny * push;
        b.x -= nx * push;
        b.y -= ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel >= 0) continue;
        a.vx -= rel * nx;
        a.vy -= rel * ny;
        b.vx += rel * nx;
        b.vy += rel * ny;
      }
  for (const f of flies) {
    f.x = Math.max(AREA.x, Math.min(AREA.x + AREA.w, f.x));
    f.y = Math.max(AREA.y, Math.min(AREA.y + AREA.h, f.y));
  }
}

/** Stars by fireflies missed over the three rounds. */
export const starsFor = (missed: number) => Math.max(0, 3 - missed);
