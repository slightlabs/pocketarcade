/**
 * Lightkeeper: guide ships through a foggy night with a lighthouse beam. Ships in the beam can see the rocks and
 * steer for harbour; ships left in the dark hold their course and drift. Rocks are hidden until the beam sweeps them.
 */
import type { Difficulty } from '../shared/difficulty';

export const W = 360;
export const H = 640;
export const LIGHT = { x: 180, y: 592 };
export const DOCKS = [
  { x: 40, y: 586 },
  { x: 320, y: 586 },
];
export const SHORE = 584;
export const NIGHTS = 15;
export const MAX_LOST = 3;
export const BEAMS = [
  { half: 0.34, reach: 290 }, // wide
  { half: 0.11, reach: 520 }, // focused
];
export const TURN = 2.6; // beam rad/s
/** A captain keeps steering safely this long after the beam leaves. */
export const GUIDE = 3.4;

export interface Rock {
  x: number;
  y: number;
  r: number;
  seen: number; // seconds of memory left
}
export type Kind = 0 | 1 | 2; // fishing boat, clipper, steamer
export const KINDS = [
  { speed: 20, size: 7 },
  { speed: 31, size: 8 },
  { speed: 25, size: 11 },
];
export interface Ship {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  h: number; // heading (rad, 0 = +x)
  dock: number;
  lit: number; // seconds since last lit (0 = lit now)
  state: 'sail' | 'safe' | 'wreck';
  t: number; // seconds in that state
  best: number; // closest it has come to its dock
  stall: number; // seconds without getting closer
}
export interface Night {
  n: number;
  fog: number; // reach multiplier
  guide: number; // how long captains remember the light
  wind: number; // px/s sideways
  rocks: Rock[];
  ships: Ship[];
  queue: { at: number; kind: Kind; x: number; dock: number }[];
  t: number;
  angle: number; // beam angle (rad)
  aim: number; // target angle
  beam: 0 | 1;
  saved: number;
  lost: number;
  over: 'won' | 'lost' | null;
  storm: number; // seconds until the next lightning
  flash: number;
  seed: number;
  nextId: number;
}
export interface Career {
  stars: number[];
  saved: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const DIFF = { easy: 0.7, normal: 1, hard: 1.3 };

export function newNight(n: number, diff: Difficulty): Night {
  const s = { seed: 1009 * (n + 1) + 7 };
  const k = n / (NIGHTS - 1);
  const rocks: Rock[] = [];
  const count = 7 + Math.round(k * 9);
  for (let tries = 0; rocks.length < count && tries < 500; tries++) {
    const r = 7 + rand(s) * (8 + k * 7);
    const x = r + 34 + rand(s) * (W - 2 * r - 68);
    const y = 120 + rand(s) * 400;
    const dl = Math.hypot(x - LIGHT.x, y - LIGHT.y);
    // Every rock must be within reach of the focused beam through this night's fog.
    if (dl < 90 || dl > BEAMS[1]!.reach * (1 - k * 0.32) - 80) continue;
    if (DOCKS.some((d) => Math.hypot(x - d.x, y - d.y) < 70)) continue;
    if (rocks.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + r + 26)) continue;
    rocks.push({ x, y, r, seen: 0 });
  }
  const ships = 6 + Math.round(n * 1.4);
  const queue: Night['queue'] = [];
  let at = 1.5;
  for (let i = 0; i < ships; i++) {
    const roll = rand(s);
    const kind: Kind = n >= 2 && roll < 0.25 + k * 0.2 ? 1 : n >= 5 && roll > 0.85 - k * 0.1 ? 2 : 0;
    queue.push({ at, kind, x: 30 + rand(s) * (W - 60), dock: rand(s) < 0.5 ? 0 : 1 });
    at += Math.max(3.2, (10 - k * 5) / DIFF[diff]) * (0.7 + rand(s) * 0.6);
  }
  return {
    n,
    fog: 1 - k * 0.32,
    guide: GUIDE * (1 - k * 0.4),
    wind: n >= 4 && n % 3 === 1 ? (rand(s) < 0.5 ? -1 : 1) * (5 + k * 7) : 0,
    rocks,
    ships: [],
    queue,
    t: 0,
    angle: -Math.PI / 2,
    aim: -Math.PI / 2,
    beam: 0,
    saved: 0,
    lost: 0,
    over: null,
    storm: n >= 7 && n % 2 === 1 ? 6 : Infinity,
    flash: 0,
    seed: s.seed,
    nextId: 1,
  };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Is a point inside the beam? */
export function inBeam(nt: Night, x: number, y: number): boolean {
  const b = BEAMS[nt.beam]!;
  const dx = x - LIGHT.x;
  const dy = y - LIGHT.y;
  const d = Math.hypot(dx, dy);
  if (d > b.reach * nt.fog) return false;
  if (d < 20) return true;
  return Math.abs(wrap(Math.atan2(dy, dx) - nt.angle)) < b.half + 8 / d;
}

const OFFSETS = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.25, -1.25, 1.6, -1.6, 2.1, -2.1];
/** Is the lane from (x, y) along heading a clear of rocks for len px? */
function clear(nt: Night, x: number, y: number, a: number, len: number, room: number): boolean {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  for (const r of nt.rocks) {
    const px = r.x - x;
    const py = r.y - y;
    const along = Math.max(0, Math.min(len, px * dx + py * dy));
    if (Math.hypot(px - dx * along, py - dy * along) < r.r + room) return false;
  }
  return true;
}

export type Ev = 'safe' | 'wreck' | 'spawn' | 'won' | 'lost' | 'thunder';

export function step(nt: Night, dt: number, diff: Difficulty): Ev[] {
  const ev: Ev[] = [];
  if (nt.over) return ev;
  const s = { seed: nt.seed };
  nt.t += dt;
  // Beam turns toward the aim, never below the horizon of the cliff.
  nt.aim = Math.max(-Math.PI + 0.05, Math.min(-0.05, nt.aim));
  const da = wrap(nt.aim - nt.angle);
  nt.angle += Math.sign(da) * Math.min(Math.abs(da), TURN * dt);
  nt.flash = Math.max(0, nt.flash - dt * 2.5);
  nt.storm -= dt;
  if (nt.storm <= 0) {
    nt.flash = 1;
    nt.storm = 7 + rand(s) * 8;
    ev.push('thunder');
  }
  while (nt.queue.length && nt.queue[0]!.at <= nt.t) {
    const q = nt.queue.shift()!;
    nt.ships.push({ id: nt.nextId++, kind: q.kind, x: q.x, y: -12, h: Math.PI / 2 + (rand(s) - 0.5) * 0.4, dock: q.dock, lit: 0, state: 'sail', t: 0, best: 1e9, stall: 0 });
    ev.push('spawn');
  }
  for (const r of nt.rocks) {
    if (inBeam(nt, r.x, r.y) || nt.flash > 0.5) r.seen = 3;
    else r.seen = Math.max(0, r.seen - dt);
  }
  const d = DIFF[diff];
  for (const sh of nt.ships) {
    sh.t += dt;
    if (sh.state !== 'sail') continue;
    const lit = inBeam(nt, sh.x, sh.y) || nt.flash > 0.5;
    sh.lit = lit ? 0 : sh.lit + dt;
    const kd = KINDS[sh.kind]!;
    const guided = sh.lit < nt.guide / d;
    if (guided) {
      // The captain can see: take the heading nearest the dock with a clear lane ahead.
      const dock = DOCKS[sh.dock]!;
      const base = Math.atan2(dock.y - sh.y, dock.x - sh.x);
      const toDock = Math.hypot(dock.x - sh.x, dock.y - sh.y);
      if (toDock < sh.best - 1) {
        sh.best = toDock;
        sh.stall = 0;
      } else if ((sh.stall += dt) > 8) {
        // Boxed in: try the other harbour.
        sh.dock = 1 - sh.dock;
        sh.best = 1e9;
        sh.stall = 0;
      }
      // Prefer a wide berth; squeeze through tighter gaps only when there is no other way.
      let want = sh.h;
      search: for (const pad of [6, 1, -3])
        for (const off of OFFSETS) {
          const a = base + off;
          if (clear(nt, sh.x, sh.y, a, Math.min(pad > 0 ? 60 : 30, toDock), kd.size + pad)) {
            want = a;
            break search;
          }
        }
      const dh = wrap(want - sh.h);
      sh.h = wrap(sh.h + Math.sign(dh) * Math.min(Math.abs(dh), 2.4 * dt));
    } else {
      // Lost in the fog: the heading wanders more the longer it stays dark.
      sh.h += (rand(s) - 0.5) * Math.min(2.5, 0.6 + sh.lit * 0.5) * d * dt * 3;
      sh.h = wrap(sh.h + wrap(Math.PI / 2 - sh.h) * 0.12 * dt); // they still mean to sail south
    }
    // In thick dark, captains ease off to a crawl.
    const sp = kd.speed * (0.85 + 0.15 * d) * (guided ? 1 : Math.max(0.35, 0.8 - (sh.lit - nt.guide / d) * 0.15));
    sh.x += Math.cos(sh.h) * sp * dt + (guided ? 0 : nt.wind * dt);
    sh.y += Math.sin(sh.h) * sp * dt;
    // Ships that drift off the top or sides turn back in.
    if (sh.y < -30) sh.h = Math.PI / 2;
    if (sh.x < 6) sh.h = wrap(sh.h) > Math.PI / 2 || wrap(sh.h) < -Math.PI / 2 ? Math.PI - sh.h : sh.h;
    if (sh.x > W - 6) sh.h = Math.abs(wrap(sh.h)) < Math.PI / 2 ? Math.PI - sh.h : sh.h;
    sh.x = Math.max(4, Math.min(W - 4, sh.x));
    const dock = DOCKS.find((q) => Math.hypot(q.x - sh.x, q.y - sh.y) < 26);
    if (dock) {
      sh.state = 'safe';
      sh.t = 0;
      nt.saved++;
      ev.push('safe');
      continue;
    }
    const hitRock = nt.rocks.some((r) => Math.hypot(r.x - sh.x, r.y - sh.y) < r.r + kd.size * 0.6);
    // A guided ship follows the coast to its dock; a lost one runs aground.
    if (guided && sh.y > SHORE - 2) sh.y = SHORE - 2;
    const hitShore = (!guided && sh.y > SHORE) || Math.hypot(sh.x - LIGHT.x, sh.y - LIGHT.y) < 40;
    if (hitRock || hitShore) {
      sh.state = 'wreck';
      sh.t = 0;
      nt.lost++;
      ev.push('wreck');
      for (const r of nt.rocks) if (Math.hypot(r.x - sh.x, r.y - sh.y) < r.r + 30) r.seen = 3;
    }
  }
  nt.ships = nt.ships.filter((sh) => sh.state === 'sail' || sh.t < 2.5);
  nt.seed = s.seed;
  if (nt.lost > MAX_LOST) {
    nt.over = 'lost';
    ev.push('lost');
  } else if (!nt.queue.length && nt.ships.every((sh) => sh.state !== 'sail')) {
    nt.over = 'won';
    ev.push('won');
  }
  return ev;
}

export const total = (nt: Night) => nt.saved + nt.lost + nt.queue.length + nt.ships.filter((s) => s.state === 'sail').length;
export const starsFor = (nt: Night) => (nt.over !== 'won' ? 0 : nt.lost === 0 ? 3 : nt.lost <= 1 ? 2 : 1);

export const newCareer = (): Career => ({ stars: Array(NIGHTS).fill(0), saved: 0 });
export const unlockedTo = (c: Career) => Math.min(NIGHTS - 1, c.stars.findIndex((s) => s === 0) === -1 ? NIGHTS - 1 : c.stars.findIndex((s) => s === 0));
export function settle(c: Career, nt: Night) {
  const st = starsFor(nt);
  c.stars[nt.n] = Math.max(c.stars[nt.n]!, st);
  c.saved += nt.saved;
  return st;
}
export const score = (c: Career) => c.stars.reduce((a, b) => a + b, 0) * 100 + c.saved * 5;
