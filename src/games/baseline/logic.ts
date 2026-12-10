/**
 * Baseline: a tennis tour career. Metres, x across (+ right from the near end), y along (near baseline -L, far +L),
 * z up. You are side 0 at the near end; the opponent is side 1. Players run to the ball on their own; you choose
 * when to swing, where to aim and how hard. Matches are one set to four games (tiebreak at 4–4).
 */
import type { Difficulty } from '../shared/difficulty';

export const L = 11.885;
export const HW = 4.115;
export const SVC = 6.4;
export const NET = 0.914;
export const G = 9.8;
export const WINDOW = 0.42; // swing timing window either side of contact (s)
export const GAMES = 4;

export type Surface = 'hard' | 'clay' | 'grass' | 'indoor';
export const SURF: Record<Surface, { e: number; f: number }> = {
  hard: { e: 0.74, f: 0.8 },
  clay: { e: 0.8, f: 0.68 },
  grass: { e: 0.62, f: 0.88 },
  indoor: { e: 0.7, f: 0.84 },
};

export interface Tour {
  surf: Surface;
  base: number; // opponent skill at the quarter-final, 0..1
  prize: number[]; // coins for: lost QF, lost SF, lost F, won
  pts: number[]; // ranking points, same order
}
export const TOURS: Tour[] = [
  { surf: 'hard', base: 0.0, prize: [60, 120, 220, 400], pts: [10, 25, 45, 80] },
  { surf: 'clay', base: 0.07, prize: [80, 160, 300, 520], pts: [15, 35, 60, 100] },
  { surf: 'grass', base: 0.14, prize: [100, 200, 380, 650], pts: [20, 45, 80, 130] },
  { surf: 'indoor', base: 0.21, prize: [130, 260, 480, 800], pts: [25, 55, 100, 160] },
  { surf: 'clay', base: 0.28, prize: [160, 320, 600, 1000], pts: [30, 70, 120, 200] },
  { surf: 'grass', base: 0.35, prize: [200, 400, 750, 1250], pts: [40, 90, 150, 250] },
  { surf: 'indoor', base: 0.42, prize: [250, 500, 900, 1500], pts: [50, 110, 190, 320] },
  { surf: 'hard', base: 0.49, prize: [320, 650, 1200, 2200], pts: [70, 150, 260, 450] },
];
export const ROUNDS = 3;

export type Stat = 'speed' | 'power' | 'control' | 'serve';
export const STATS: Stat[] = ['speed', 'power', 'control', 'serve'];
export const STAT_MAX = 8;
export const statCost = (lvl: number) => Math.round(140 * 1.55 ** (lvl - 1));

export interface Opp {
  name: number; // index into the names list
  skill: number;
}
export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bounces: number;
  by: 0 | 1;
  serve: boolean;
}
export interface Body {
  x: number;
  y: number;
  tx: number;
  ty: number;
  go: number; // time the runner starts moving (reaction)
}
export interface Plan {
  t: number;
  x: number;
  y: number;
  z: number;
  ok: boolean;
  margin: number;
}
export interface Swing {
  at: number;
  ax: number; // aim -1..1
  pw: number; // power 0..1
}
export type Why = 'ace' | 'winner' | 'out' | 'net' | 'fault' | 'double' | 'reach' | 'miss';
export interface Match {
  tour: number;
  round: number;
  opp: Opp;
  surf: Surface;
  t: number;
  ball: Ball | null;
  me: Body;
  cpu: Body;
  server: 0 | 1;
  tbStart: 0 | 1;
  pts: [number, number];
  games: [number, number];
  tb: boolean;
  second: boolean;
  phase: 'serve' | 'rally' | 'point' | 'done';
  plan: Plan | null; // receiver's intercept
  swing: Swing | null;
  toss: number | null; // when the server's toss went up
  serveWait: number;
  pointT: number;
  last: { winner: 0 | 1; why: Why; by: 0 | 1 } | null;
  shots: number; // in this rally
  stats: { aces: number; winners: number; errors: number; longest: number };
  seed: number;
}
export interface Career {
  seed: number;
  diff: Difficulty;
  coins: number;
  stats: Record<Stat, number>;
  best: number[]; // per tour: 0 none, 1 QF, 2 SF, 3 F, 4 won
  unlocked: number;
  rankPts: number;
  won: number;
  lost: number;
  titles: number;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (s: { seed: number }) => Math.sqrt(-2 * Math.log(Math.max(1e-9, rand(s)))) * Math.cos(2 * Math.PI * rand(s));
const R = (m: Match) => {
  const s = { seed: m.seed };
  const v = rand(s);
  m.seed = s.seed;
  return v;
};
const N = (m: Match) => {
  const s = { seed: m.seed };
  const v = gauss(s);
  m.seed = s.seed;
  return v;
};

export const DIFF = { easy: -0.12, normal: 0, hard: 0.1 };

export function newCareer(seed: number, diff: Difficulty): Career {
  return { seed, diff, coins: 0, stats: { speed: 1, power: 1, control: 1, serve: 1 }, best: TOURS.map(() => 0), unlocked: 0, rankPts: 0, won: 0, lost: 0, titles: 0 };
}
export const rank = (c: Career) => Math.max(1, Math.round(300 / (1 + c.rankPts / 60)));
export function train(c: Career, k: Stat): boolean {
  const lvl = c.stats[k];
  if (lvl >= STAT_MAX || c.coins < statCost(lvl)) return false;
  c.coins -= statCost(lvl);
  c.stats[k]++;
  return true;
}

export const myStats = (c: Career) => ({
  speed: 5.0 + c.stats.speed * 0.2,
  power: 0.92 + c.stats.power * 0.035,
  control: 1.16 - c.stats.control * 0.055,
  serve: 19 + c.stats.serve * 1.1,
});
export const oppStats = (o: Opp) => ({
  speed: 4.3 + o.skill * 2.3,
  react: 0.32 - o.skill * 0.14,
  noise: 0.9 - o.skill * 0.5,
  pace: 17 + o.skill * 10,
  width: 1.9 + o.skill * 1.8,
  serve: 17 + o.skill * 10,
});

export function newMatch(c: Career, tour: number, round: number): Match {
  const s = { seed: c.seed };
  const skill = Math.max(0, Math.min(1, TOURS[tour]!.base + round * 0.06 + DIFF[c.diff] + (rand(s) - 0.5) * 0.04));
  const name = Math.floor(rand(s) * 24);
  c.seed = s.seed;
  const m: Match = {
    tour,
    round,
    opp: { name, skill },
    surf: TOURS[tour]!.surf,
    t: 0,
    ball: null,
    me: { x: 0, y: -L - 0.6, tx: 0, ty: -L - 0.6, go: 0 },
    cpu: { x: 0, y: L + 0.6, tx: 0, ty: L + 0.6, go: 0 },
    server: 0,
    tbStart: 0,
    pts: [0, 0],
    games: [0, 0],
    tb: false,
    second: false,
    phase: 'serve',
    plan: null,
    swing: null,
    toss: null,
    serveWait: 0,
    pointT: 0,
    last: null,
    shots: 0,
    stats: { aces: 0, winners: 0, errors: 0, longest: 0 },
    seed: s.seed ^ 0x5bd1e995,
  };
  setupPoint(m);
  return m;
}

/** +1 when serving from the deuce (right-hand) court. */
export const courtSide = (m: Match) => ((m.pts[0] + m.pts[1]) % 2 === 0 ? 1 : -1);

function setupPoint(m: Match) {
  const side = courtSide(m);
  m.ball = null;
  m.plan = null;
  m.swing = null;
  m.toss = null;
  m.second = false;
  m.shots = 0;
  m.phase = 'serve';
  m.serveWait = 0;
  // Server stands beside the centre mark; the receiver stands diagonally opposite.
  const sx = m.server === 0 ? 0.7 * side : -0.7 * side;
  const rx = m.server === 0 ? -2.6 * side : 2.6 * side;
  if (m.server === 0) {
    place(m.me, sx, -L - 0.3);
    place(m.cpu, rx, L + 1.2);
  } else {
    place(m.cpu, sx, L + 0.3);
    place(m.me, rx, -L - 1.2);
  }
}
const place = (b: Body, x: number, y: number) => {
  b.x = b.tx = x;
  b.y = b.ty = y;
};

/** The service box the serve must land in. */
export function box(m: Match) {
  const side = courtSide(m);
  const sign = m.server === 0 ? -side : side; // x sign of the target box
  const dir = m.server === 0 ? 1 : -1; // y direction of travel
  return { x0: sign > 0 ? 0 : -HW, x1: sign > 0 ? HW : 0, y0: dir > 0 ? 0 : -SVC, y1: dir > 0 ? SVC : 0, sign, dir };
}

function launch(m: Match, by: 0 | 1, x: number, y: number, z: number, tx: number, ty: number, pace: number, sigma: number, serve: boolean) {
  tx += N(m) * sigma;
  ty += N(m) * sigma * 1.25;
  const dx = tx - x;
  const dy = ty - y;
  const d = Math.max(1, Math.hypot(dx, dy));
  let T = d / pace;
  let vz = 0;
  const clear = serve ? 0.12 : 0.3;
  for (let k = 0; k < 20; k++) {
    vz = ((G * T * T) / 2 - z) / T;
    const tn = -y / (dy / T);
    const zn = z + vz * tn - (G * tn * tn) / 2;
    if (zn >= NET + clear) break;
    T *= 1.07;
  }
  vz += N(m) * sigma * 0.45;
  m.ball = { x, y, z, vx: dx / T, vy: dy / T, vz, bounces: 0, by, serve };
  m.shots++;
  m.swing = null;
  const recv: 0 | 1 = by === 0 ? 1 : 0;
  m.plan = intercept(m, recv);
  const runner = recv === 0 ? m.me : m.cpu;
  runner.go = m.t + (recv === 1 ? oppStats(m.opp).react : 0.08);
  if (m.plan) {
    runner.tx = m.plan.x - (recv === 0 ? 0.55 : -0.55);
    runner.ty = m.plan.y;
  }
  // The hitter drifts back to the middle of the baseline.
  const hitter = by === 0 ? m.me : m.cpu;
  hitter.tx = hitter.x * 0.2;
  hitter.ty = by === 0 ? -L - 0.8 : L + 0.8;
  hitter.go = m.t + 0.25;
}

/** Simulate the ball forward and find where the receiver can take it after the bounce. */
export function intercept(m: Match, r: 0 | 1, speedOverride?: number): Plan | null {
  const b = m.ball;
  if (!b) return null;
  const sim = { ...b };
  const surf = SURF[m.surf];
  const runner = r === 0 ? m.me : m.cpu;
  const speed = speedOverride ?? (r === 0 ? MY_SPEED.v : oppStats(m.opp).speed);
  const react = r === 1 ? oppStats(m.opp).react : 0.08;
  const dt = 1 / 120;
  let best: Plan | null = null;
  for (let t = 0; t < 5; t += dt) {
    stepBall(sim, dt, surf);
    if (sim.bounces >= 2) break;
    if (sim.bounces === 1 && sim.z >= 0.35 && sim.z <= 2.3 && sim.vz < 2.2 && Math.abs(sim.y) <= L + 5 && Math.abs(sim.x) < HW + 3) {
      const need = react + Math.max(0, Math.hypot(sim.x - runner.x, sim.y - runner.y) - 0.6) / speed;
      const p: Plan = { t: m.t + t, x: sim.x, y: sim.y, z: sim.z, ok: need <= t, margin: t - need };
      if (p.ok) return p;
      if (!best || p.margin > best.margin) best = p;
    }
  }
  return best;
}
/** The player's run speed is set per match (so intercept() can use it without the career). */
export const MY_SPEED = { v: 5.2 };

function stepBall(b: Ball, dt: number, surf: { e: number; f: number }): 'bounce' | 'net' | null {
  const py = b.y;
  b.vz -= G * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;
  if (py * b.y <= 0 && py !== 0 && b.z < NET && b.bounces === 0) {
    b.y = py > 0 ? 0.05 : -0.05;
    b.vy = -b.vy * 0.15;
    b.vx *= 0.2;
    return 'net';
  }
  if (b.z <= 0 && b.vz < 0) {
    b.z = 0;
    b.vz = -b.vz * surf.e;
    b.vx *= surf.f;
    b.vy *= surf.f;
    b.bounces++;
    return 'bounce';
  }
  return null;
}

export interface Cfg {
  me: ReturnType<typeof myStats>;
}

function endPoint(m: Match, winner: 0 | 1, why: Why, by: 0 | 1) {
  m.phase = 'point';
  m.pointT = m.t;
  m.last = { winner, why, by };
  m.plan = null;
  m.stats.longest = Math.max(m.stats.longest, m.shots);
  if (winner === 0 && (why === 'ace' || why === 'winner' || why === 'reach')) {
    if (why === 'ace') m.stats.aces++;
    else m.stats.winners++;
  }
  if (winner === 1 && by === 0 && (why === 'out' || why === 'net' || why === 'double')) m.stats.errors++;
}

/** Award the point and move the score on. Returns 'game' / 'done' / null. */
export function award(m: Match, w: 0 | 1): 'game' | 'done' | null {
  const o = (1 - w) as 0 | 1;
  m.pts[w]++;
  if (m.tb) {
    if (m.pts[w] >= 7 && m.pts[w] - m.pts[o] >= 2) {
      m.games[w]++;
      m.phase = 'done';
      return 'done';
    }
    const n = m.pts[0] + m.pts[1];
    m.server = (((n + 1) >> 1) % 2 === 0 ? m.tbStart : 1 - m.tbStart) as 0 | 1;
    return null;
  }
  if (m.pts[w] >= 4 && m.pts[w] - m.pts[o] >= 2) {
    m.games[w]++;
    m.pts = [0, 0];
    m.server = (1 - m.server) as 0 | 1;
    if (m.games[w] >= GAMES && m.games[w] - m.games[o] >= 2) {
      m.phase = 'done';
      return 'done';
    }
    if (m.games[0] === GAMES && m.games[1] === GAMES) {
      m.tb = true;
      m.tbStart = m.server;
    }
    return 'game';
  }
  return null;
}

export const callOf = (m: Match): [string, string] => {
  if (m.tb) return [`${m.pts[0]}`, `${m.pts[1]}`];
  const [a, b] = m.pts;
  if (a >= 3 && b >= 3) {
    if (a === b) return ['40', '40'];
    return a > b ? ['AD', '40'] : ['40', 'AD'];
  }
  const map = ['0', '15', '30', '40'];
  return [map[a]!, map[b]!];
};

/** The player lets go of a swipe. In serve: a press tossed the ball; this hits it. */
export function swing(m: Match, s: Swing) {
  if (m.phase === 'rally' && m.plan && m.ball && m.ball.by === 1) {
    if (s.at < m.plan.t - WINDOW - 0.05) return; // far too early: not a swing yet
    m.swing = s;
  } else if (m.phase === 'serve' && m.server === 0 && m.toss !== null) m.swing = s;
}
export function toss(m: Match) {
  if (m.phase === 'serve' && m.server === 0 && m.toss === null && m.t - m.serveWait > 0.2) m.toss = m.t;
}
export const TOSS_PEAK = 0.7;

function myServe(m: Match, cfg: Cfg) {
  const s = m.swing!;
  const e = Math.max(-0.6, Math.min(0.6, s.at - (m.toss ?? s.at) - TOSS_PEAK));
  const bx = box(m);
  const pace = (cfg.me.serve - 4 + s.pw * 8) * (m.second ? 0.76 : 1);
  const tx = bx.sign * (HW / 2 + s.ax * bx.sign * 1.7);
  const ty = SVC - 1.1;
  const sigma = (0.16 + Math.abs(e) * 1.1) * cfg.me.control * (1 + Math.max(0, pace - 22) / 10) * (m.second ? 0.5 : 1);
  launch(m, 0, m.me.x, m.me.y, 2.6, tx, ty, pace, sigma, true);
  m.toss = null;
  m.phase = 'rally';
}
function cpuServe(m: Match) {
  const o = oppStats(m.opp);
  const bx = box(m);
  const wide = R(m) < 0.5;
  const tx = bx.sign * (wide ? HW - 0.7 : 0.7);
  const pace = o.serve * (m.second ? 0.78 : 1) * (0.92 + R(m) * 0.12);
  const sigma = (0.32 + (1 - m.opp.skill) * 0.3) * (m.second ? 0.55 : 1) * (1 + Math.max(0, pace - 22) / 10);
  launch(m, 1, m.cpu.x, m.cpu.y, 2.6, tx, -(SVC - 1.1), pace, sigma, true);
  m.phase = 'rally';
}

function myShot(m: Match, cfg: Cfg, e: number) {
  const s = m.swing!;
  const b = m.ball!;
  const stretch = m.plan && m.plan.margin < 0.25 ? (0.25 - Math.max(0, m.plan.margin)) / 0.25 : 0;
  const drop = s.pw < 0.16;
  const pace = drop ? 8.5 : (15 + s.pw * 12) * cfg.me.power * (1 - stretch * 0.3);
  const tx = Math.max(-1, Math.min(1, s.ax)) * 3.2 + e * 3;
  const ty = drop ? 3.6 : 9.4 - (1 - s.pw) * 1.8;
  const sigma = (0.3 + Math.abs(e) * 1.2) * cfg.me.control * (1 + Math.max(0, pace - 18) / 10) * (1 + stretch * 0.8);
  launch(m, 0, b.x, b.y, Math.max(0.4, b.z), tx, ty, pace, sigma, false);
}
function cpuShot(m: Match) {
  const o = oppStats(m.opp);
  const b = m.ball!;
  const stretch = m.plan && m.plan.margin < 0.3 ? (0.3 - Math.max(0, m.plan.margin)) / 0.3 : 0;
  const away = m.me.x > 0.3 ? -1 : m.me.x < -0.3 ? 1 : R(m) < 0.5 ? -1 : 1;
  const drop = m.me.y < -L - 1.5 && R(m) < 0.1 + m.opp.skill * 0.1;
  const tx = away * (o.width * (0.5 + R(m) * 0.5));
  const ty = drop ? -3.8 : -(8.4 + R(m) * 1.6);
  const pace = drop ? 8.5 : o.pace * (1 - stretch * 0.35) * (0.9 + R(m) * 0.2);
  const sigma = o.noise * 0.62 * (1 + stretch * 1.8) * (1 + Math.max(0, pace - 18) / 12);
  launch(m, 1, b.x, b.y, Math.max(0.4, b.z), tx, ty, pace, sigma, false);
}

export type Ev = 'hit' | 'bounce' | 'net' | 'point' | 'serve';

export function step(m: Match, cfg: Cfg, dt: number): Ev[] {
  const ev: Ev[] = [];
  MY_SPEED.v = cfg.me.speed;
  m.t += dt;
  // Runners.
  for (const [b, v] of [
    [m.me, cfg.me.speed],
    [m.cpu, oppStats(m.opp).speed],
  ] as [Body, number][]) {
    if (m.t < b.go) continue;
    const dx = b.tx - b.x;
    const dy = b.ty - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.01) {
      const k = Math.min(1, (v * dt) / d);
      b.x += dx * k;
      b.y += dy * k;
    }
  }
  if (m.phase === 'serve') {
    if (m.server === 1) {
      m.serveWait += dt;
      if (m.serveWait > 1.1) {
        cpuServe(m);
        ev.push('serve');
      }
    } else if (m.swing && m.toss !== null) {
      myServe(m, cfg);
      ev.push('serve');
    } else if (m.toss !== null && m.t - m.toss > TOSS_PEAK + 0.9) m.toss = null; // let the toss drop; try again
    return ev;
  }
  if (m.phase !== 'rally' || !m.ball) return ev;
  const b = m.ball;
  // Contact.
  if (m.plan && b.bounces === 1) {
    const recv: 0 | 1 = b.by === 0 ? 1 : 0;
    if (recv === 1 && m.plan.ok && m.t >= m.plan.t) {
      cpuShot(m);
      ev.push('hit');
      return ev;
    }
    if (recv === 0 && m.plan.ok && m.swing && m.t >= m.plan.t && m.swing.at <= m.plan.t + WINDOW) {
      myShot(m, cfg, Math.max(-WINDOW, Math.min(WINDOW, m.swing.at - m.plan.t)));
      ev.push('hit');
      return ev;
    }
  }
  const sub = 4;
  for (let k = 0; k < sub; k++) {
    const r = stepBall(b, dt / sub, SURF[m.surf]);
    const recv: 0 | 1 = b.by === 0 ? 1 : 0;
    if (r === 'net') {
      ev.push('net');
      if (b.serve) fault(m, ev);
      else {
        endPoint(m, recv, 'net', b.by);
        ev.push('point');
      }
      return ev;
    }
    if (r === 'bounce') {
      ev.push('bounce');
      if (b.bounces === 1) {
        const ownHalf = b.by === 0 ? b.y < 0 : b.y > 0;
        if (b.serve) {
          const bx = box(m);
          const inBox = b.x >= bx.x0 - 0.03 && b.x <= bx.x1 + 0.03 && b.y >= bx.y0 - 0.03 && b.y <= bx.y1 + 0.03;
          if (!inBox) {
            fault(m, ev);
            return ev;
          }
        } else if (ownHalf || Math.abs(b.x) > HW + 0.03 || Math.abs(b.y) > L + 0.03) {
          endPoint(m, recv, 'out', b.by);
          ev.push('point');
          return ev;
        }
      } else {
        const by = b.by;
        const swung = m.plan?.ok;
        endPoint(m, by, b.serve && m.shots === 1 ? 'ace' : swung ? (by === 0 ? 'winner' : 'miss') : 'reach', by);
        ev.push('point');
        return ev;
      }
    }
  }
  // Ball long gone past the receiver without a second bounce in sight.
  if (Math.abs(b.y) > L + 9) {
    const by = b.by;
    endPoint(m, by, 'winner', by);
    ev.push('point');
  }
  return ev;
}

function fault(m: Match, ev: Ev[]) {
  if (!m.second) {
    m.second = true;
    m.ball = null;
    m.plan = null;
    m.swing = null;
    m.toss = null;
    m.phase = 'serve';
    m.serveWait = 0.3;
    m.shots = 0;
    m.last = { winner: (1 - m.server) as 0 | 1, why: 'fault', by: m.server };
    m.pointT = m.t;
    const side = courtSide(m);
    if (m.server === 0) place(m.me, 0.7 * side, -L - 0.3);
    else place(m.cpu, -0.7 * side, L + 0.3);
    ev.push('point');
  } else {
    endPoint(m, (1 - m.server) as 0 | 1, 'double', m.server);
    ev.push('point');
  }
}

/** After the point banner: score it and set up the next. */
export function nextPoint(m: Match): 'game' | 'done' | null {
  if (m.phase !== 'point' || !m.last) return null;
  const r = award(m, m.last.winner);
  if (r !== 'done') setupPoint(m);
  return r;
}

export const won = (m: Match) => m.games[0] > m.games[1];

/** Pay out after a match. Returns what changed for the summary. */
export function settle(c: Career, m: Match): { coins: number; pts: number; next: boolean; title: boolean } {
  const t = TOURS[m.tour]!;
  const win = won(m);
  if (win) c.won++;
  else c.lost++;
  const reached = win ? m.round + 2 : m.round + 1; // 1 QF … 4 won
  const done = !win || m.round === ROUNDS - 1;
  let coins = 0;
  let pts = 0;
  if (done) {
    coins = t.prize[reached - 1]!;
    pts = t.pts[reached - 1]!;
    c.coins += coins;
    c.rankPts += pts;
    c.best[m.tour] = Math.max(c.best[m.tour]!, reached);
    if (reached >= 3 && m.tour + 1 < TOURS.length) c.unlocked = Math.max(c.unlocked, m.tour + 1);
    if (reached === 4) c.titles++;
  }
  return { coins, pts, next: win && m.round < ROUNDS - 1, title: win && m.round === ROUNDS - 1 };
}

export const score = (c: Career) => c.rankPts * 10 + c.titles * 500 + c.won * 20;
