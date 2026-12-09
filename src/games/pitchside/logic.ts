/**
 * Pitchside: a five-a-side football season. Pure match simulation (players, ball, AI) and league rules.
 * Team 0 attacks upward (toward y = 0), team 1 attacks downward.
 */
import type { Difficulty } from '../shared/difficulty';

export const PW = 320;
export const PH = 520;
export const GOAL_W = 96;
export const HALF = 75; // seconds per half
export const PLAYERS = 5;
export const BALL_R = 4;
export const P_R = 9;

export interface Stats {
  pace: number; // 1..10
  shot: number;
  pass: number;
  tackle: number;
  keeper: number;
}
export interface Team {
  name: string;
  col: string;
  col2: string;
  stats: Stats;
}
export interface Player {
  team: 0 | 1;
  n: number; // 0 = keeper
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number; // home spot (own half frame, team 0 coordinates)
  hy: number;
  stun: number;
  kick: number; // cooldown before touching the ball again
  slide: number; // sliding tackle time left
  face: number;
}
export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number; // lift for lobbed passes and shots, purely cosmetic + interception immunity
  owner: number; // player index or -1
  last: 0 | 1;
}
export interface Match {
  teams: [Team, Team];
  players: Player[];
  ball: Ball;
  score: [number, number];
  t: number; // seconds into the half
  half: 1 | 2;
  phase: 'kickoff' | 'play' | 'goal' | 'halftime' | 'full';
  pause: number;
  kickTeam: 0 | 1;
  control: number; // human-controlled player index (team 0), -1 for none
  seed: number;
  shots: [number, number];
}
export interface Input {
  mx: number; // desired move direction, -1..1
  my: number;
  pass: boolean;
  shoot: boolean;
}

export const rand = (s: { seed: number }) => {
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Formation in team-0 coordinates: keeper, two defenders, two forwards.
const FORM: [number, number][] = [
  [PW / 2, PH - 22],
  [PW * 0.3, PH * 0.74],
  [PW * 0.7, PH * 0.74],
  [PW * 0.35, PH * 0.56],
  [PW * 0.65, PH * 0.56],
];

const flip = (t: 0 | 1, x: number, y: number): [number, number] => (t === 0 ? [x, y] : [PW - x, PH - y]);
export const goalY = (attacking: 0 | 1) => (attacking === 0 ? 0 : PH);

export function createMatch(home: Team, away: Team, seed: number): Match {
  const players: Player[] = [];
  for (const t of [0, 1] as const)
    FORM.forEach(([fx, fy], n) => {
      const [x, y] = flip(t, fx, fy);
      players.push({ team: t, n, x, y, vx: 0, vy: 0, hx: fx, hy: fy, stun: 0, kick: 0, slide: 0, face: t === 0 ? -1 : 1 });
    });
  const m: Match = {
    teams: [home, away],
    players,
    ball: { x: PW / 2, y: PH / 2, vx: 0, vy: 0, z: 0, owner: -1, last: 0 },
    score: [0, 0],
    t: 0,
    half: 1,
    phase: 'kickoff',
    pause: 1.2,
    kickTeam: 0,
    control: 3,
    seed,
    shots: [0, 0],
  };
  resetKickoff(m, 0);
  return m;
}

function resetKickoff(m: Match, kicker: 0 | 1) {
  for (const p of m.players) {
    const [x, y0] = flip(p.team, p.hx, p.hy);
    let y = y0;
    // Pull everyone back into their own half for the kick-off.
    if (p.team === 0) y = Math.max(y, PH / 2 + 18);
    else y = Math.min(y, PH / 2 - 18);
    p.x = x;
    p.y = y;
    p.vx = p.vy = 0;
    p.stun = p.kick = p.slide = 0;
  }
  // The kicker's forward stands on the ball.
  const k = m.players.find((p) => p.team === kicker && p.n === 3)!;
  k.x = PW / 2;
  k.y = PH / 2 + (kicker === 0 ? 10 : -10);
  m.ball = { x: PW / 2, y: PH / 2, vx: 0, vy: 0, z: 0, owner: -1, last: kicker };
  m.kickTeam = kicker;
  m.phase = 'kickoff';
  m.pause = 1.2;
}

const speedOf = (m: Match, p: Player) => (p.n === 0 ? 70 : 78 + m.teams[p.team].stats.pace * 4.5);
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);
export const ownerOf = (m: Match) => (m.ball.owner >= 0 ? m.players[m.ball.owner]! : null);

/** Kick the ball from its owner toward a point with a speed. */
function kick(m: Match, tx: number, ty: number, speed: number, lift = 0) {
  const b = m.ball;
  const o = ownerOf(m);
  const d = dist(b.x, b.y, tx, ty) || 1;
  b.vx = ((tx - b.x) / d) * speed;
  b.vy = ((ty - b.y) / d) * speed;
  b.z = lift;
  if (o) {
    b.last = o.team;
    o.kick = 0.35;
  }
  b.owner = -1;
}

/** Best teammate to pass to, preferring the given direction and open, forward players. */
export function passTarget(m: Match, from: number, dirx = 0, diry = 0): number {
  const o = m.players[from]!;
  const fwd = o.team === 0 ? -1 : 1;
  let best = -1;
  let bs = -1e9;
  m.players.forEach((p, i) => {
    if (i === from || p.team !== o.team || p.n === 0) return;
    const d = dist(o.x, o.y, p.x, p.y);
    if (d < 30 || d > 240) return;
    let s = -d * 0.15 + (p.y - o.y) * fwd * 0.4;
    // Openness: nearest opponent distance.
    const near = Math.min(...m.players.filter((q) => q.team !== o.team).map((q) => dist(q.x, q.y, p.x, p.y)));
    s += Math.min(60, near) * 0.8;
    // Lane blocked by an opponent close to the line?
    for (const q of m.players) {
      if (q.team === o.team) continue;
      const t = ((q.x - o.x) * (p.x - o.x) + (q.y - o.y) * (p.y - o.y)) / (d * d);
      if (t <= 0 || t >= 1) continue;
      const lx = o.x + (p.x - o.x) * t;
      const ly = o.y + (p.y - o.y) * t;
      if (dist(lx, ly, q.x, q.y) < 14) s -= 50;
    }
    if (dirx || diry) {
      const dl = Math.hypot(dirx, diry);
      const cos = ((p.x - o.x) * dirx + (p.y - o.y) * diry) / (d * dl);
      s += cos * 80;
    }
    if (s > bs) {
      bs = s;
      best = i;
    }
  });
  return best;
}

function doPass(m: Match, from: number, target: number) {
  const o = m.players[from]!;
  const p = m.players[target]!;
  const acc = m.teams[o.team].stats.pass;
  const err = (11 - acc) * 2.2;
  // Lead the receiver a little.
  const lead = 0.25;
  const tx = p.x + p.vx * lead + (rand(m) - 0.5) * err;
  const ty = p.y + p.vy * lead + (rand(m) - 0.5) * err;
  const d = dist(o.x, o.y, tx, ty);
  kick(m, tx, ty, Math.min(330, 160 + d * 0.9), d > 140 ? 1 : 0);
}

function doShoot(m: Match, from: number, aimx = 0) {
  const o = m.players[from]!;
  const st = m.teams[o.team].stats.shot;
  const gy = goalY(o.team);
  // Aim for a corner: away from the keeper, nudged by input.
  const keeper = m.players.find((p) => p.team !== o.team && p.n === 0)!;
  let tx = keeper.x > PW / 2 ? PW / 2 - GOAL_W * 0.36 : PW / 2 + GOAL_W * 0.36;
  if (aimx) tx = PW / 2 + Math.sign(aimx) * GOAL_W * 0.36;
  const dd = dist(o.x, o.y, tx, gy);
  const err = (12 - st) * (3 + dd / 45);
  tx += (rand(m) - 0.5) * err;
  kick(m, tx, gy, 300 + st * 16, dd > 150 ? 1 : 0.5);
  m.shots[o.team]++;
}

/** Should the AI shoot from here? */
const inRange = (m: Match, p: Player) => Math.abs(p.y - goalY(p.team)) < 120 + m.teams[p.team].stats.shot * 4 && Math.abs(p.x - PW / 2) < 110;

function moveToward(p: Player, tx: number, ty: number, speed: number, dt: number) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const want = d < 4 ? 0 : speed;
  const ux = d ? dx / d : 0;
  const uy = d ? dy / d : 0;
  const k = Math.min(1, dt * 8);
  p.vx += (ux * want - p.vx) * k;
  p.vy += (uy * want - p.vy) * k;
}

export type Ev = { t: 'kick' | 'pass' | 'shot' | 'tackle' | 'save' | 'whistle' | 'post' } | { t: 'goal'; team: 0 | 1 };

const AI_DIFF = { pressure: 1 };

function ai(m: Match, i: number, dt: number, ev: Ev[]) {
  const p = m.players[i]!;
  const b = m.ball;
  const owner = ownerOf(m);
  const sp = speedOf(m, p);
  const fwd = p.team === 0 ? -1 : 1;
  const st = m.teams[p.team].stats;
  if (p.n === 0) {
    // Keeper: stay on the line, track the ball's x, come out for loose balls nearby.
    const gy = p.team === 0 ? PH - 16 : 16;
    const near = Math.abs(b.y - gy) < 70 && b.owner < 0;
    if (near && Math.abs(b.x - PW / 2) < GOAL_W) moveToward(p, b.x, b.y, sp * 1.1, dt);
    else moveToward(p, PW / 2 + Math.max(-GOAL_W / 2 + 8, Math.min(GOAL_W / 2 - 8, (b.x - PW / 2) * 0.6)), gy, sp * (0.8 + st.keeper * 0.04), dt);
    if (owner === p) {
      const t = passTarget(m, i);
      if (t >= 0) {
        doPass(m, i, t);
        ev.push({ t: 'pass' });
      } else kick(m, PW / 2 + (rand(m) - 0.5) * 120, PH / 2, 260, 1);
    }
    return;
  }
  if (owner === p) {
    // Dribble toward goal, pass under pressure, shoot in range.
    const press = m.players.filter((q) => q.team !== p.team && dist(q.x, q.y, p.x, p.y) < 34).length;
    if (inRange(m, p) && rand(m) < dt * 3) {
      doShoot(m, i);
      ev.push({ t: 'shot' });
      return;
    }
    if (press && rand(m) < dt * (1.8 + st.pass * 0.15)) {
      const t = passTarget(m, i);
      if (t >= 0) {
        doPass(m, i, t);
        ev.push({ t: 'pass' });
        return;
      }
    }
    if (!press && rand(m) < dt * 0.25) {
      const t = passTarget(m, i);
      if (t >= 0 && (m.players[t]!.y - p.y) * fwd > 40) {
        doPass(m, i, t);
        ev.push({ t: 'pass' });
        return;
      }
    }
    // Steer around the nearest defender.
    const def = m.players.filter((q) => q.team !== p.team && q.n !== 0).sort((a, c) => dist(a.x, a.y, p.x, p.y) - dist(c.x, c.y, p.x, p.y))[0];
    let tx = PW / 2 + (p.x - PW / 2) * 0.6;
    if (def && dist(def.x, def.y, p.x, p.y) < 50) tx = p.x + (p.x > def.x ? 40 : -40);
    moveToward(p, Math.max(20, Math.min(PW - 20, tx)), goalY(p.team) - fwd * 40, sp * 0.86, dt);
    return;
  }
  const mates = m.players.filter((q) => q.team === p.team && q.n !== 0);
  const ourBall = owner && owner.team === p.team;
  // Chaser: the closest outfield player to the ball (when we don't have it).
  if (!ourBall) {
    const chaser = mates.reduce((a, c) => (dist(a.x, a.y, b.x, b.y) <= dist(c.x, c.y, b.x, b.y) ? a : c));
    if (chaser === p) {
      const lead = owner ? 0.15 : 0.3;
      moveToward(p, b.x + b.vx * lead, b.y + b.vy * lead, sp, dt);
      if (owner && dist(p.x, p.y, owner.x, owner.y) < 22 && p.slide <= 0 && rand(m) < dt * (0.6 + st.tackle * 0.12) * AI_DIFF.pressure) {
        p.slide = 0.35;
        p.vx = ((owner.x - p.x) / 22) * sp * 1.8;
        p.vy = ((owner.y - p.y) / 22) * sp * 1.8;
      }
      return;
    }
  }
  // Shape: formation shifted with the ball.
  const [hx, hy] = flip(p.team, p.hx, p.hy);
  const shift = ourBall ? 0.5 : 0.25;
  const tx = hx + (b.x - PW / 2) * 0.35;
  let ty = hy + (b.y - PH / 2) * shift;
  if (ourBall && p.n >= 3) ty += fwd * 60; // forwards push on
  if (!ourBall && p.n <= 2) ty = Math.max(Math.min(ty, p.team === 0 ? PH - 40 : PH), p.team === 0 ? 0 : 40);
  moveToward(p, Math.max(16, Math.min(PW - 16, tx)), Math.max(20, Math.min(PH - 20, ty)), sp * 0.8, dt);
}

/** Pick the human-controlled player: the closest team-0 outfielder to the ball. */
export function autoSwitch(m: Match) {
  const b = m.ball;
  const own = ownerOf(m);
  if (own && own.team === 0) {
    m.control = m.ball.owner;
    return;
  }
  let best = -1;
  let bd = 1e9;
  m.players.forEach((p, i) => {
    if (p.team !== 0 || p.n === 0) return;
    const d = dist(p.x, p.y, b.x + b.vx * 0.2, b.y + b.vy * 0.2);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  m.control = best;
}

export function step(m: Match, dt: number, input: Input | null, diff: Difficulty = 'normal'): Ev[] {
  const ev: Ev[] = [];
  if (m.phase === 'full' || m.phase === 'halftime') return ev;
  if (m.pause > 0) {
    m.pause -= dt;
    if (m.pause <= 0 && (m.phase === 'kickoff' || m.phase === 'goal')) {
      if (m.phase === 'goal') resetKickoff(m, m.kickTeam);
      else {
        m.phase = 'play';
        ev.push({ t: 'whistle' });
      }
    }
    return ev;
  }
  AI_DIFF.pressure = diff === 'easy' ? 0.7 : diff === 'hard' ? 1.3 : 1;
  m.t += dt;
  if (input) {
    if (m.ball.owner < 0 || m.players[m.ball.owner]!.team !== 0) {
      // Keep control on the chaser unless the player is steering hard.
      const c = m.players[m.control];
      if (!c || dist(c.x, c.y, m.ball.x, m.ball.y) > 70 || !(input.mx || input.my)) autoSwitch(m);
    } else autoSwitch(m);
  }
  // Players.
  m.players.forEach((p, i) => {
    p.kick = Math.max(0, p.kick - dt);
    if (p.stun > 0) {
      p.stun -= dt;
      p.vx *= 0.9;
      p.vy *= 0.9;
    } else if (p.slide > 0) {
      p.slide -= dt;
      p.vx *= 0.97;
      p.vy *= 0.97;
    } else if (input && i === m.control) {
      const sp = speedOf(m, p);
      const l = Math.hypot(input.mx, input.my);
      const k = Math.min(1, dt * 10);
      p.vx += ((l ? input.mx / Math.max(1, l) : 0) * sp - p.vx) * k;
      p.vy += ((l ? input.my / Math.max(1, l) : 0) * sp - p.vy) * k;
      if (input.pass) {
        if (m.ball.owner === i) {
          const t = passTarget(m, i, input.mx, input.my);
          if (t >= 0) {
            doPass(m, i, t);
            ev.push({ t: 'pass' });
          } else kick(m, p.x + input.mx * 120, p.y + (input.my || -1) * 120, 240);
        } else if (p.slide <= 0) {
          // Without the ball, "pass" is a sliding tackle.
          const l2 = Math.hypot(p.vx, p.vy) || 1;
          p.slide = 0.4;
          p.vx = (p.vx / l2) * speedOf(m, p) * 1.9;
          p.vy = (p.vy / l2) * speedOf(m, p) * 1.9;
          ev.push({ t: 'tackle' });
        }
      }
      if (input.shoot && m.ball.owner === i) {
        doShoot(m, i, input.mx);
        ev.push({ t: 'shot' });
      }
    } else ai(m, i, dt, ev);
    p.x = Math.max(6, Math.min(PW - 6, p.x + p.vx * dt));
    p.y = Math.max(6, Math.min(PH - 6, p.y + p.vy * dt));
    if (Math.abs(p.vx) + Math.abs(p.vy) > 5) p.face = Math.atan2(p.vy, p.vx);
  });
  // Separation.
  for (let a = 0; a < m.players.length; a++)
    for (let c = a + 1; c < m.players.length; c++) {
      const A = m.players[a]!;
      const B = m.players[c]!;
      const d = dist(A.x, A.y, B.x, B.y);
      if (d > 0 && d < P_R * 2) {
        const push = (P_R * 2 - d) / 2;
        A.x -= ((B.x - A.x) / d) * push;
        A.y -= ((B.y - A.y) / d) * push;
        B.x += ((B.x - A.x) / d) * push;
        B.y += ((B.y - A.y) / d) * push;
      }
    }
  // Ball.
  const b = m.ball;
  const owner = ownerOf(m);
  if (owner) {
    const sp = Math.hypot(owner.vx, owner.vy);
    const ux = sp > 5 ? owner.vx / sp : 0;
    const uy = sp > 5 ? owner.vy / sp : owner.team === 0 ? -1 : 1;
    b.x = owner.x + ux * (P_R + 3);
    b.y = owner.y + uy * (P_R + 3);
    b.vx = owner.vx;
    b.vy = owner.vy;
    // Tackles: sliding players win the ball, others nibble at it.
    for (const q of m.players) {
      if (q.team === owner.team || q.stun > 0) continue;
      const d = dist(q.x, q.y, b.x, b.y);
      if (d > P_R + 5) continue;
      const tq = m.teams[q.team].stats.tackle;
      const keep = m.teams[owner.team].stats.pace + m.teams[owner.team].stats.pass;
      const chance = q.slide > 0 ? 0.75 : dt * (1.2 + tq * 0.25 - keep * 0.05);
      if (rand(m) < chance) {
        if (q.slide > 0) owner.stun = 0.5;
        b.owner = m.players.indexOf(q);
        b.last = q.team;
        q.kick = 0.2;
        ev.push({ t: 'tackle' });
        break;
      }
    }
  } else {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const fr = b.z > 0 ? 0.6 : 1.1;
    b.vx *= Math.exp(-fr * dt);
    b.vy *= Math.exp(-fr * dt);
    b.z = Math.max(0, b.z - dt * 1.6);
    // Walls along the sides.
    if (b.x < BALL_R) {
      b.x = BALL_R;
      b.vx = Math.abs(b.vx) * 0.6;
    }
    if (b.x > PW - BALL_R) {
      b.x = PW - BALL_R;
      b.vx = -Math.abs(b.vx) * 0.6;
    }
    // Goal lines: goal, or bounce off the end walls.
    for (const end of [0, 1] as const) {
      const lineY = end === 0 ? 0 : PH;
      const past = end === 0 ? b.y < BALL_R : b.y > PH - BALL_R;
      if (!past) continue;
      if (Math.abs(b.x - PW / 2) < GOAL_W / 2) {
        const scorer: 0 | 1 = end === 0 ? 0 : 1;
        m.score[scorer]++;
        ev.push({ t: 'goal', team: scorer });
        m.phase = 'goal';
        m.pause = 2.2;
        m.kickTeam = scorer === 0 ? 1 : 0;
        b.vx *= 0.2;
        b.vy *= 0.2;
        b.y = lineY + (end === 0 ? -6 : 6);
        return ev;
      }
      if (Math.abs(Math.abs(b.x - PW / 2) - GOAL_W / 2) < 6) ev.push({ t: 'post' });
      b.y = end === 0 ? BALL_R : PH - BALL_R;
      b.vy = -b.vy * 0.6;
    }
    // Pick up: closest player in reach (keepers have longer reach and can save shots).
    const speed = Math.hypot(b.vx, b.vy);
    let taker = -1;
    let td = 1e9;
    m.players.forEach((p, i) => {
      if (p.kick > 0 || p.stun > 0) return;
      const reach = p.n === 0 ? P_R + 10 + m.teams[p.team].stats.keeper * 0.8 : P_R + 4;
      const d = dist(p.x, p.y, b.x, b.y);
      if (d > reach || (b.z > 0.5 && p.n !== 0)) return;
      // Fast balls are harder to control for outfielders.
      if (p.n !== 0 && speed > 260 && rand(m) < 0.5) return;
      if (p.n === 0 && speed > 200 && p.team !== b.last && rand(m) > 0.35 + m.teams[p.team].stats.keeper * 0.055) return;
      if (d < td) {
        td = d;
        taker = i;
      }
    });
    if (taker >= 0) {
      const p = m.players[taker]!;
      if (p.n === 0 && speed > 200 && p.team !== b.last) ev.push({ t: 'save' });
      b.owner = taker;
      b.last = p.team;
      b.z = 0;
    }
  }
  if (m.t >= HALF) {
    ev.push({ t: 'whistle' });
    if (m.half === 1) {
      m.phase = 'halftime';
    } else m.phase = 'full';
  }
  return ev;
}

/** Second half: swap kick-off. */
export function secondHalf(m: Match) {
  if (m.phase !== 'halftime') return;
  m.half = 2;
  m.t = 0;
  resetKickoff(m, 1);
}

// ---- league ---------------------------------------------------------------

export const CLUBS: { name: string; col: string; col2: string; base: number }[] = [
  { name: 'Pitchside FC', col: '#2563eb', col2: '#fff', base: 5 },
  { name: 'Harbour Rovers', col: '#dc2626', col2: '#fff', base: 4 },
  { name: 'Moorgate United', col: '#16a34a', col2: '#fde047', base: 4.5 },
  { name: 'Kestrel Town', col: '#f59e0b', col2: '#111827', base: 5 },
  { name: 'Ironbridge', col: '#475569', col2: '#f97316', base: 5.5 },
  { name: 'Saltmarsh Athletic', col: '#0891b2', col2: '#fff', base: 6 },
  { name: 'Old Quarry', col: '#7c3aed', col2: '#fff', base: 6.5 },
  { name: 'Crown Park', col: '#111827', col2: '#fbbf24', base: 7 },
];

export interface Row {
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  pts: number;
}
export interface Season {
  diff: Difficulty;
  seed: number;
  stats: Stats; // your squad
  points: number; // training points to spend
  round: number; // 0..13
  fixtures: [number, number][][]; // per round, pairs of club indices
  table: Row[];
  results: { round: number; vs: number; home: boolean; score: [number, number] }[];
  phase: 'hub' | 'match' | 'done';
}

const DIFF_AI: Record<Difficulty, number> = { easy: -1, normal: 0, hard: 0.8 };

export function clubStats(s: Season, club: number): Stats {
  if (club === 0) return s.stats;
  const base = CLUBS[club]!.base + DIFF_AI[s.diff] + s.round * 0.08;
  const r = { seed: (s.seed ^ (club * 977)) | 0 };
  const v = () => Math.max(1, Math.min(10, Math.round((base + (rand(r) - 0.5) * 3) * 10) / 10));
  return { pace: v(), shot: v(), pass: v(), tackle: v(), keeper: v() };
}

/** Double round robin by the circle method: 14 rounds for 8 clubs. */
export function makeFixtures(n: number): [number, number][][] {
  // Club 0 meets the others from weakest to strongest in the first half of the season.
  const ids = [0, ...[...Array(n).keys()].slice(1).reverse()];
  const rounds: [number, number][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [number, number][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ids[i]!;
      const b = ids[n - 1 - i]!;
      pairs.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    ids.splice(1, 0, ids.pop()!);
  }
  return [...rounds, ...rounds.map((rd) => rd.map(([a, b]) => [b, a] as [number, number]))];
}

export function createSeason(seed: number, diff: Difficulty): Season {
  return {
    diff,
    seed,
    stats: { pace: 5, shot: 5, pass: 5, tackle: 5, keeper: 5 },
    points: 2,
    round: 0,
    fixtures: makeFixtures(CLUBS.length),
    table: CLUBS.map(() => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 })),
    results: [],
    phase: 'hub',
  };
}

export const myFixture = (s: Season) => {
  const pair = s.fixtures[s.round]!.find(([a, b]) => a === 0 || b === 0)!;
  return { home: pair[0] === 0, vs: pair[0] === 0 ? pair[1] : pair[0] };
};

export function teamFor(s: Season, club: number): Team {
  return { name: CLUBS[club]!.name, col: CLUBS[club]!.col, col2: CLUBS[club]!.col2, stats: clubStats(s, club) };
}

/** Quick result for a match between two AI clubs, from their strength. */
export function simScore(s: Season, a: number, b: number): [number, number] {
  const r = { seed: (s.seed ^ (s.round * 131 + a * 17 + b)) | 0 };
  const str = (c: number) => Object.values(clubStats(s, c)).reduce((x, y) => x + y, 0) / 5;
  const goals = (att: number, def: number) => {
    const lam = Math.max(0.3, 1.4 + (att - def) * 0.35);
    let k = 0;
    let p = Math.exp(-lam);
    let cum = p;
    const u = rand(r);
    while (u > cum && k < 8) {
      k++;
      p *= lam / k;
      cum += p;
    }
    return k;
  };
  return [goals(str(a), str(b)), goals(str(b), str(a))];
}

function record(s: Season, a: number, b: number, ga: number, gb: number) {
  const A = s.table[a]!;
  const B = s.table[b]!;
  A.p++;
  B.p++;
  A.gf += ga;
  A.ga += gb;
  B.gf += gb;
  B.ga += ga;
  if (ga > gb) {
    A.w++;
    B.l++;
    A.pts += 3;
  } else if (ga < gb) {
    B.w++;
    A.l++;
    B.pts += 3;
  } else {
    A.d++;
    B.d++;
    A.pts++;
    B.pts++;
  }
}

/** Record your result, simulate the rest of the round, award training points and move on. */
export function finishRound(s: Season, mine: [number, number]) {
  const f = myFixture(s);
  for (const [a, b] of s.fixtures[s.round]!) {
    if (a === 0 || b === 0) {
      const [ga, gb] = a === 0 ? mine : [mine[1], mine[0]];
      record(s, a, b, ga, gb);
    } else {
      const [ga, gb] = simScore(s, a, b);
      record(s, a, b, ga, gb);
    }
  }
  s.results.push({ round: s.round, vs: f.vs, home: f.home, score: mine });
  s.points += 2 + (mine[0] > mine[1] ? 1 : 0);
  s.round++;
  s.phase = s.round >= s.fixtures.length ? 'done' : 'hub';
}

export const TRAIN_COST = (v: number) => (v >= 9 ? 3 : v >= 7 ? 2 : 1);
export function train(s: Season, k: keyof Stats): boolean {
  const c = TRAIN_COST(s.stats[k]);
  if (s.stats[k] >= 10 || s.points < c) return false;
  s.points -= c;
  s.stats[k]++;
  return true;
}

export function standings(s: Season): number[] {
  return [...s.table.keys()].sort((a, b) => {
    const A = s.table[a]!;
    const B = s.table[b]!;
    return B.pts - A.pts || B.gf - B.ga - (A.gf - A.ga) || B.gf - A.gf || a - b;
  });
}
export const position = (s: Season) => standings(s).indexOf(0) + 1;
export const seasonScore = (s: Season) => s.table[0]!.pts * 50 + Math.max(0, s.table[0]!.gf - s.table[0]!.ga) * 10 + (s.phase === 'done' ? Math.max(0, 9 - position(s)) * 150 : 0);
