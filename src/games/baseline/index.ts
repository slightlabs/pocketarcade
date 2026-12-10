import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  box,
  callOf,
  HW,
  L,
  myStats,
  NET,
  newCareer,
  newMatch,
  nextPoint,
  rank,
  ROUNDS,
  score,
  settle,
  STAT_MAX,
  statCost,
  STATS,
  step,
  swing,
  toss,
  TOSS_PEAK,
  TOURS,
  train,
  WINDOW,
  won,
  type Body,
  type Career,
  type Match,
} from './logic';

export const W = 360;
export const H = 640;
// Camera behind the near baseline.
const CAM_Y = -24;
const CAM_Z = 14.7;
const F = 484;
const CY = -28;
const proj = (x: number, y: number, z: number) => {
  const d = Math.max(0.5, y - CAM_Y);
  const s = F / d;
  return { x: W / 2 + x * s, y: CY + (CAM_Z - z) * s, s };
};
const LOOK: Record<string, { court: string; out: string; line: string; sky: [string, string]; wall: string }> = {
  hard: { court: '#2563eb', out: '#15803d', line: '#f8fafc', sky: ['#7dd3fc', '#e0f2fe'], wall: '#1e3a8a' },
  clay: { court: '#c2410c', out: '#9a3412', line: '#fef3c7', sky: ['#fdba74', '#fef3c7'], wall: '#14532d' },
  grass: { court: '#4d7c0f', out: '#3f6212', line: '#f8fafc', sky: ['#93c5fd', '#f0fdf4'], wall: '#14532d' },
  indoor: { court: '#7c3aed', out: '#312e81', line: '#f8fafc', sky: ['#020617', '#1e1b4b'], wall: '#0f172a' },
};

type Screen = 'hub' | 'pre' | 'match' | 'post';

export default function createBaseline(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `baseline:career:${diff()}`;
  let c: Career = newCareer(Date.now() | 0, diff());
  let m: Match | null = null;
  let screen: Screen = 'hub';
  let pending: { tour: number; round: number } | null = null;
  let post: ReturnType<typeof settle> | null = null;
  let time = 0;
  let gest: { x: number; y: number; cx: number; cy: number } | null = null;
  const keys = { left: false, right: false, up: false, down: false };
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let banner: { text: string; sub: string; col: string; t: number } | null = null;
  const swingAnim = [0, 0];
  const crowd = Array.from({ length: 90 }, (_, i) => ({ x: (i * 41.3) % W, row: i % 3, col: ['#ef4444', '#f8fafc', '#3b82f6', '#facc15', '#22c55e', '#f472b6'][i % 6]!, ph: i }));
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), { c, m: m && m.phase === 'serve' && m.toss === null ? m : null, pending });
  };
  const status = () => {
    ctx.onScore(score(c));
    const st = S.status(rank(c), c.coins);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const cfg = () => ({ me: myStats(c) });

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const button = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; font?: string } = {}) => {
    g.globalAlpha = opts.off ? 0.4 : 1;
    g.fillStyle = col;
    roundRectPath(g, x, y, w, h, 10);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(g, x, y, w, h / 2, 10);
    g.fill();
    if (kb && hits.length === focus) {
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      roundRectPath(g, x, y, w, h, 10);
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    g.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  // ---- the court ------------------------------------------------------------

  const quad = (g: CanvasRenderingContext2D, pts: [number, number, number][], col: string) => {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach(([x, y, z], i) => {
      const p = proj(x, y, z);
      if (i) g.lineTo(p.x, p.y);
      else g.moveTo(p.x, p.y);
    });
    g.closePath();
    g.fill();
  };
  const line = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) => {
    const a = proj(x0, y0, 0);
    const b = proj(x1, y1, 0);
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.lineTo(b.x, b.y);
    g.stroke();
  };

  const backdrop = (g: CanvasRenderingContext2D, mm: Match) => {
    const look = LOOK[mm.surf]!;
    const far = proj(0, L + 6, 0).y;
    const sky = g.createLinearGradient(0, 0, 0, far);
    sky.addColorStop(0, look.sky[0]);
    sky.addColorStop(1, look.sky[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, far);
    if (mm.surf === 'indoor') {
      for (let k = 0; k < 6; k++) {
        const x = 30 + k * 60;
        const gl = g.createRadialGradient(x, 18, 0, x, 18, 40);
        gl.addColorStop(0, 'rgba(255,255,255,0.7)');
        gl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gl;
        g.fillRect(x - 40, 0, 80, 60);
      }
    }
    // Stands with the crowd.
    g.fillStyle = mm.surf === 'indoor' ? '#1e1b4b' : '#475569';
    g.fillRect(0, far - 64, W, 64);
    for (const p of crowd) {
      const y = far - 56 + p.row * 18;
      const bob = rm() ? 0 : Math.max(0, Math.sin(time * 3 + p.ph)) * (banner && time - banner.t < 1.2 ? 3 : 0.6);
      g.fillStyle = p.col;
      g.fillRect(p.x - 3, y + 4 - bob, 7, 8);
      g.fillStyle = '#fcd9b6';
      g.beginPath();
      g.arc(p.x + 0.5, y + 1 - bob, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = look.wall;
    g.fillRect(0, far - 10, W, 12);
    text(g, S.tours[mm.tour]!.toUpperCase(), W / 2, far - 4, '900 8px system-ui, sans-serif', 'rgba(255,255,255,0.75)', 'center');
    // Surround.
    g.fillStyle = look.out;
    g.fillRect(0, far, W, H - far);
  };

  const court = (g: CanvasRenderingContext2D, mm: Match) => {
    const look = LOOK[mm.surf]!;
    const D = HW + 1.37;
    quad(g, [[-D - 0.8, -L - 3, 0], [D + 0.8, -L - 3, 0], [D + 0.8, L + 3, 0], [-D - 0.8, L + 3, 0]], look.out);
    quad(g, [[-D, -L, 0], [D, -L, 0], [D, L, 0], [-D, L, 0]], look.court);
    if (mm.surf === 'grass')
      for (let k = -6; k < 6; k += 2) quad(g, [[-D - 0.8, k * 2, 0], [D + 0.8, k * 2, 0], [D + 0.8, k * 2 + 2, 0], [-D - 0.8, k * 2 + 2, 0]], 'rgba(255,255,255,0.06)');
    g.strokeStyle = look.line;
    g.lineWidth = 2;
    line(g, -D, -L, D, -L);
    line(g, -D, L, D, L);
    line(g, -D, -L, -D, L);
    line(g, D, -L, D, L);
    line(g, -HW, -L, -HW, L);
    line(g, HW, -L, HW, L);
    line(g, -HW, -6.4, HW, -6.4);
    line(g, -HW, 6.4, HW, 6.4);
    line(g, 0, -6.4, 0, 6.4);
    line(g, 0, -L, 0, -L + 0.3);
    line(g, 0, L, 0, L - 0.3);
    if (mm.phase === 'serve' && mm.server === 0) {
      const bx = box(mm);
      quad(g, [[bx.x0, bx.y0, 0], [bx.x1, bx.y0, 0], [bx.x1, bx.y1, 0], [bx.x0, bx.y1, 0]], 'rgba(253,224,71,0.18)');
    }
  };

  const net = (g: CanvasRenderingContext2D) => {
    const P = HW + 1.37 + 0.9;
    quad(g, [[-P, 0, 0], [P, 0, 0], [P, 0, 1.07], [0, 0, NET], [-P, 0, 1.07]], 'rgba(15,23,42,0.55)');
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = 0.6;
    for (let x = -P; x <= P; x += 0.5) {
      const a = proj(x, 0, 0);
      const b = proj(x, 0, NET + (Math.abs(x) / P) * (1.07 - NET));
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    g.strokeStyle = '#f8fafc';
    g.lineWidth = 3;
    const l = proj(-P, 0, 1.07);
    const mid = proj(0, 0, NET);
    const r = proj(P, 0, 1.07);
    g.beginPath();
    g.moveTo(l.x, l.y);
    g.lineTo(mid.x, mid.y);
    g.lineTo(r.x, r.y);
    g.stroke();
    g.fillStyle = '#334155';
    for (const x of [-P, P]) {
      const a = proj(x, 0, 0);
      const b = proj(x, 0, 1.07);
      g.fillRect(a.x - 2, b.y, 4, a.y - b.y);
    }
  };

  const player = (g: CanvasRenderingContext2D, b: Body, side: 0 | 1, shirt: string, mm: Match) => {
    const p = proj(b.x, b.y, 0);
    const s = p.s;
    const moving = Math.hypot(b.tx - b.x, b.ty - b.y) > 0.15 && mm.t >= b.go;
    const step = moving && !rm() ? Math.sin(time * 14) * 0.25 : 0;
    // Shadow.
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(p.x, p.y, 0.45 * s, 0.14 * s, 0, 0, Math.PI * 2);
    g.fill();
    const top = (z: number) => p.y - z * s;
    // Legs.
    g.strokeStyle = '#f5d0b5';
    g.lineWidth = Math.max(1.5, 0.13 * s);
    g.beginPath();
    g.moveTo(p.x - 0.1 * s, top(0.9));
    g.lineTo(p.x - (0.15 + step) * s, top(0));
    g.moveTo(p.x + 0.1 * s, top(0.9));
    g.lineTo(p.x + (0.15 + step) * s, top(0));
    g.stroke();
    // Shorts and shirt.
    g.fillStyle = '#f8fafc';
    g.fillRect(p.x - 0.22 * s, top(1.0), 0.44 * s, 0.22 * s);
    g.fillStyle = shirt;
    roundRectPath(g, p.x - 0.24 * s, top(1.55), 0.48 * s, 0.6 * s, 0.08 * s);
    g.fill();
    // Head.
    g.fillStyle = '#f5d0b5';
    g.beginPath();
    g.arc(p.x, top(1.72), 0.15 * s, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = side === 0 ? '#422006' : '#111827';
    g.beginPath();
    g.arc(p.x, top(1.76), 0.15 * s, Math.PI, Math.PI * 2);
    g.fill();
    // Racket arm: swings through on contact.
    const sw = Math.max(0, 1 - (time - swingAnim[side]!) / 0.3);
    const dir = side === 0 ? 1 : -1;
    const ang = sw > 0 ? -1.6 + (1 - sw) * 3 : 0.4;
    const sx = p.x + 0.24 * s * dir;
    const sy = top(1.4);
    const ex = sx + Math.cos(ang) * 0.5 * s * dir;
    const ey = sy - Math.sin(ang) * 0.5 * s;
    g.strokeStyle = '#f5d0b5';
    g.lineWidth = Math.max(1.2, 0.09 * s);
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(ex, ey);
    g.stroke();
    g.strokeStyle = '#1f2937';
    g.lineWidth = Math.max(1, 0.05 * s);
    g.beginPath();
    g.ellipse(ex + Math.cos(ang) * 0.22 * s * dir, ey - Math.sin(ang) * 0.22 * s, 0.13 * s, 0.17 * s, -ang * dir, 0, Math.PI * 2);
    g.stroke();
  };

  const ballDraw = (g: CanvasRenderingContext2D, mm: Match) => {
    let bx: number, by: number, bz: number;
    if (mm.ball) {
      bx = mm.ball.x;
      by = mm.ball.y;
      bz = mm.ball.z;
    } else if (mm.phase === 'serve' && (mm.server === 1 || mm.toss !== null)) {
      const srv = mm.server === 0 ? mm.me : mm.cpu;
      const tt = mm.server === 0 && mm.toss !== null ? mm.t - mm.toss : mm.server === 1 ? Math.max(0, mm.serveWait - 0.4) : 0;
      bx = srv.x + (mm.server === 0 ? 0.3 : -0.3);
      by = srv.y;
      bz = Math.max(1.1, 1.1 + 4.6 * tt - 3.3 * tt * tt);
    } else return;
    const sh = proj(bx, by, 0);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(sh.x, sh.y, 0.1 * sh.s + 1, 0.04 * sh.s + 0.5, 0, 0, Math.PI * 2);
    g.fill();
    const p = proj(bx, by, bz);
    g.fillStyle = '#d9f99d';
    g.beginPath();
    g.arc(p.x, p.y, Math.max(2, 0.09 * p.s), 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 0.8;
    g.stroke();
    // Timing ring on the way in.
    if (mm.phase === 'rally' && mm.ball && mm.ball.by === 1 && mm.plan) {
      if (!mm.plan.ok) {
        if (mm.ball.y < 0) text(g, S.tooFar, W / 2, 470, '900 14px system-ui, sans-serif', '#fca5a5', 'center');
      } else {
        const dtc = mm.plan.t - mm.t;
        if (dtc < 0.9 && dtc > -WINDOW) {
          const cp = proj(mm.plan.x, mm.plan.y, mm.plan.z);
          const r = 7 + Math.max(0, dtc) * 46;
          g.strokeStyle = Math.abs(dtc) < 0.1 ? '#4ade80' : dtc < 0.3 ? '#facc15' : 'rgba(255,255,255,0.8)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(cp.x, cp.y, r, 0, Math.PI * 2);
          g.stroke();
          g.strokeStyle = 'rgba(255,255,255,0.35)';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(cp.x, cp.y, 7, 0, Math.PI * 2);
          g.stroke();
        }
      }
    }
    if (mm.phase === 'serve' && mm.server === 0 && mm.toss !== null) {
      const dt = mm.t - mm.toss - TOSS_PEAK;
      const r = 7 + Math.max(0, -dt) * 40;
      g.strokeStyle = Math.abs(dt) < 0.1 ? '#4ade80' : 'rgba(255,255,255,0.8)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(p.x, p.y, r, 0, Math.PI * 2);
      g.stroke();
    }
  };

  const aimOf = () => {
    if (gest) {
      const dx = gest.cx - gest.x;
      const dy = gest.cy - gest.y;
      if (Math.hypot(dx, dy) < 14) return { ax: 0, pw: 0.55 };
      return { ax: Math.max(-1, Math.min(1, dx / 90)), pw: Math.max(0, Math.min(1, 0.45 - dy / 170)) };
    }
    return { ax: (keys.right ? 0.8 : 0) - (keys.left ? 0.8 : 0), pw: keys.up ? 0.95 : keys.down ? 0 : 0.55 };
  };

  const aimMarker = (g: CanvasRenderingContext2D, mm: Match) => {
    if (!gest && !kb) return;
    const { ax, pw } = aimOf();
    let tx: number, ty: number;
    if (mm.phase === 'serve' && mm.server === 0) {
      const bx = box(mm);
      tx = bx.sign * (HW / 2 + ax * bx.sign * 1.7);
      ty = 6.4 - 1.1;
    } else if (mm.phase === 'rally' && mm.ball?.by === 1) {
      tx = ax * 3.2;
      ty = pw < 0.16 ? 3.6 : 9.4 - (1 - pw) * 1.8;
    } else return;
    const p = proj(tx, ty, 0);
    g.strokeStyle = pw < 0.16 ? '#c4b5fd' : `hsl(${50 - pw * 50},95%,60%)`;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(p.x, p.y, 0.5 * p.s, 0.18 * p.s, 0, 0, Math.PI * 2);
    g.stroke();
  };

  const scoreboard = (g: CanvasRenderingContext2D, mm: Match) => {
    g.fillStyle = 'rgba(15,23,42,0.88)';
    roundRectPath(g, 8, 8, 196, 50, 8);
    g.fill();
    const [a, b] = callOf(mm);
    const rows: [string, number, string, boolean][] = [
      [S.you, mm.games[0], a, mm.server === 0],
      [S.names[mm.opp.name]!, mm.games[1], b, mm.server === 1],
    ];
    rows.forEach(([n, gm, pt, srv], i) => {
      const y = 21 + i * 22;
      if (srv) {
        g.fillStyle = '#d9f99d';
        g.beginPath();
        g.arc(18, y, 3.5, 0, Math.PI * 2);
        g.fill();
      }
      text(g, n, 28, y, '800 12px system-ui, sans-serif', '#f1f5f9', 'left', 100);
      text(g, `${gm}`, 146, y, '900 13px system-ui, sans-serif', '#fde047', 'center');
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(162, y - 9, 36, 18);
      text(g, pt, 180, y, '900 12px system-ui, sans-serif', '#fff', 'center');
    });
    text(g, `${S.rounds[mm.round]}${mm.tb ? ' · ' + S.tiebreak : ''}`, W - 12, 20, '800 10px system-ui, sans-serif', '#fff', 'right', 140);
    text(g, S.surf[mm.surf]!, W - 12, 38, '700 9px system-ui, sans-serif', 'rgba(255,255,255,0.75)', 'right');
  };

  const renderMatch = (g: CanvasRenderingContext2D, mm: Match) => {
    backdrop(g, mm);
    court(g, mm);
    const farBall = mm.ball ? mm.ball.y > 0 : mm.server === 1 && mm.phase === 'serve';
    player(g, mm.cpu, 1, ['#dc2626', '#0891b2', '#7c3aed', '#ea580c'][mm.opp.name % 4]!, mm);
    if (farBall) ballDraw(g, mm);
    net(g);
    aimMarker(g, mm);
    player(g, mm.me, 0, '#facc15', mm);
    if (!farBall) ballDraw(g, mm);
    scoreboard(g, mm);
    if (mm.phase === 'serve' && mm.server === 0 && mm.games[0] + mm.games[1] < 2) text(g, S.serveHint, W / 2, H - 16, '700 10px system-ui, sans-serif', '#fff', 'center', W - 20);
    else if (mm.phase === 'rally' && mm.games[0] + mm.games[1] < 1 && mm.shots < 6) text(g, S.rallyHint, W / 2, H - 16, '700 9px system-ui, sans-serif', '#fff', 'center', W - 16);
    if (banner && time - banner.t < 1.6) {
      const k = time - banner.t;
      g.globalAlpha = Math.min(1, (1.6 - k) * 3);
      g.fillStyle = 'rgba(15,23,42,0.85)';
      roundRectPath(g, 60, 72, W - 120, 62, 14);
      g.fill();
      text(g, banner.text, W / 2, 94, '900 22px Georgia, serif', banner.col, 'center', W - 130);
      text(g, banner.sub, W / 2, 119, '800 11px system-ui, sans-serif', '#cbd5e1', 'center', W - 130);
      g.globalAlpha = 1;
    }
  };

  const renderHub = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c4a6e');
    bg.addColorStop(1, '#052e16');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    text(g, 'Baseline', W / 2, 30, '900 30px Georgia, serif', '#ecfccb', 'center');
    text(g, `${S.rank(rank(c))} · ${S.coins(c.coins)}`, W / 2, 56, '800 12px system-ui, sans-serif', '#fde047', 'center');
    text(g, S.record(c.won, c.lost, c.titles), W / 2, 74, '700 10px system-ui, sans-serif', '#a7f3d0', 'center');
    let y = 88;
    TOURS.forEach((t, i) => {
      const open = i <= c.unlocked;
      const look = LOOK[t.surf]!;
      g.fillStyle = open ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)';
      roundRectPath(g, 12, y, W - 24, 38, 9);
      g.fill();
      if (kb && hits.length === focus) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2.5;
        g.stroke();
      }
      g.fillStyle = look.court;
      roundRectPath(g, 20, y + 9, 26, 20, 3);
      g.fill();
      g.strokeStyle = look.line;
      g.lineWidth = 1;
      g.strokeRect(23, y + 12, 20, 14);
      text(g, S.tours[i]!, 54, y + 13, '800 12px Georgia, serif', open ? '#f0fdf4' : '#64748b', 'left', 190);
      text(g, `${S.surf[t.surf]} · 🪙 ${t.prize[3]}`, 54, y + 28, '700 9px system-ui, sans-serif', '#94a3b8', 'left', 190);
      text(g, open ? (c.best[i] ? S.best[c.best[i]!]! : S.enter) : S.locked, W - 22, y + 19, '800 12px system-ui, sans-serif', c.best[i] === 4 ? '#fde047' : '#86efac', 'right');
      hits.push({
        x: 12,
        y,
        w: W - 24,
        h: 38,
        off: !open,
        on: () => {
          pending = { tour: i, round: 0 };
          screen = 'pre';
          focus = 0;
          save();
        },
      });
      y += 42;
    });
    y += 6;
    text(g, S.train, 16, y + 6, '900 14px Georgia, serif', '#ecfccb');
    y += 16;
    for (const k of STATS) {
      const lvl = c.stats[k];
      const cost = lvl < STAT_MAX ? statCost(lvl) : 0;
      text(g, S.stats[k]!, 16, y + 11, '800 12px system-ui, sans-serif', '#f1f5f9');
      text(g, S.statHint[k]!, 16, y + 25, '600 9px system-ui, sans-serif', '#94a3b8', 'left', 110);
      for (let i = 0; i < STAT_MAX; i++) {
        g.fillStyle = i < lvl ? '#a3e635' : 'rgba(255,255,255,0.14)';
        roundRectPath(g, 128 + i * 12, y + 8, 9, 14, 2);
        g.fill();
      }
      button(g, W - 106, y + 2, 92, 30, lvl >= STAT_MAX ? S.max : `🪙 ${cost}`, '#15803d', () => {
        if (train(c, k)) {
          beep(snd(), 880, 100, 'triangle', 0.05);
          save();
        }
      }, { off: lvl >= STAT_MAX || c.coins < cost, font: '800 11px system-ui, sans-serif' });
      y += 36;
    }
    if (c.won + c.lost > 0) button(g, 110, H - 40, W - 220, 30, S.finish, '#475569', finish, { font: '800 11px system-ui, sans-serif' });
  };

  const renderPre = (g: CanvasRenderingContext2D) => {
    if (!pending) return;
    const t = TOURS[pending.tour]!;
    const look = LOOK[t.surf]!;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, look.sky[0]);
    bg.addColorStop(1, look.out);
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    text(g, S.tours[pending.tour]!, W / 2, 110, '900 24px Georgia, serif', '#fff', 'center', W - 30);
    text(g, S.surf[t.surf]!, W / 2, 138, '800 12px system-ui, sans-serif', 'rgba(255,255,255,0.85)', 'center');
    // Bracket: three rounds.
    for (let r = 0; r < ROUNDS; r++) {
      const y = 190 + r * 56;
      const now = r === pending.round;
      g.fillStyle = r < pending.round ? 'rgba(74,222,128,0.3)' : now ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)';
      roundRectPath(g, 50, y, W - 100, 44, 10);
      g.fill();
      text(g, `${r < pending.round ? '✓ ' : ''}${S.rounds[r]}`, W / 2, y + 22, `${now ? 900 : 700} 14px system-ui, sans-serif`, '#fff', 'center');
    }
    text(g, `🪙 ${t.prize.join(' · ')}`, W / 2, 380, '700 11px system-ui, sans-serif', '#fde68a', 'center');
    button(g, 70, 420, W - 140, 48, S.play, '#16a34a', () => {
      if (!pending) return;
      m = newMatch(c, pending.tour, pending.round);
      screen = 'match';
      banner = { text: S.vs(S.names[m.opp.name]!), sub: S.rounds[m.round]!, col: '#fde047', t: time };
      save();
    });
    button(g, 70, 480, W - 140, 40, S.back, '#334155', () => {
      pending = null;
      screen = 'hub';
      focus = 0;
      save();
    });
  };

  const renderPost = (g: CanvasRenderingContext2D) => {
    if (!m || !post) return;
    g.fillStyle = 'rgba(2,6,23,0.88)';
    g.fillRect(0, 0, W, H);
    const w = won(m);
    text(g, post.title ? S.champion : w ? S.matchWon : S.matchLost, W / 2, 170, '900 28px Georgia, serif', w ? '#fde047' : '#fca5a5', 'center');
    text(g, `${S.you} ${S.setScore(m.games[0], m.games[1])} ${S.names[m.opp.name]}`, W / 2, 210, '800 15px system-ui, sans-serif', '#fff', 'center');
    text(g, S.line(m.stats.aces, m.stats.winners, m.stats.errors, m.stats.longest), W / 2, 238, '700 10px system-ui, sans-serif', '#94a3b8', 'center', W - 30);
    if (post.coins) text(g, S.prize(post.coins, post.pts), W / 2, 268, '800 13px system-ui, sans-serif', '#86efac', 'center');
    if (post.title) text(g, '🏆', W / 2, 330, '64px system-ui, sans-serif', '#fff', 'center');
    button(g, 70, 400, W - 140, 48, post.next ? S.nextRound : S.toTour, '#16a34a', () => {
      if (!m || !post) return;
      if (post.next) {
        pending = { tour: m.tour, round: m.round + 1 };
        screen = 'pre';
      } else {
        pending = null;
        screen = 'hub';
      }
      m = null;
      post = null;
      focus = 0;
      save();
    });
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (screen === 'hub') renderHub(g);
    else if (screen === 'pre') renderPre(g);
    else if (m) {
      renderMatch(g, m);
      if (screen === 'post') renderPost(g);
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), { c, m: null, pending: null });
    ctx.onShareText?.(S.share(rank(c), c.titles));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  let pointShown = false;
  const update = (dt: number) => {
    time += dt;
    if (screen === 'match' && m) {
      const evs = step(m, cfg(), dt);
      for (const e of evs) {
        if (e === 'hit' || e === 'serve') {
          const by = m.ball?.by ?? 0;
          swingAnim[by] = time;
          beep(snd(), by === 0 ? 300 : 260, 40, 'square', 0.05);
          if (by === 0) haptic(ctx.settings.vibration, 15);
        } else if (e === 'bounce') beep(snd(), 120, 30, 'sine', 0.03);
        else if (e === 'net') beep(snd(), 90, 90, 'sawtooth', 0.03);
        else if (e === 'point' && m.last) {
          const lw = m.last;
          pointShown = false;
          const why = S.why[lw.why]!;
          banner = { text: why, sub: lw.why === 'fault' ? '' : lw.winner === 0 ? S.yourPoint : S.theirPoint, col: lw.why === 'fault' ? '#fde047' : lw.winner === 0 ? '#86efac' : '#fca5a5', t: time };
          if (lw.why !== 'fault') beep(snd(), lw.winner === 0 ? 784 : 220, 200, 'triangle', 0.04);
        }
      }
      if (m.phase === 'point' && m.t - m.pointT > 1.5 && !pointShown) {
        pointShown = true;
        const r = nextPoint(m);
        if (r === 'game') {
          banner = { text: S.game(S.setScore(m.games[0], m.games[1])), sub: m.tb ? S.tiebreak : '', col: '#fde047', t: time };
          beep(snd(), 660, 150, 'triangle', 0.04);
        }
        if (r === 'done') {
          post = settle(c, m);
          screen = 'post';
          focus = 0;
          for (let k = 0; k < (won(m) ? 5 : 2); k++) beep(snd(), (won(m) ? 523 : 330) * 2 ** (k / 4), 180, 'triangle', 0.05);
        }
        save();
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const release = () => {
    if (!m || screen !== 'match') return;
    const a = aimOf();
    swing(m, { at: m.t, ax: a.ax, pw: a.pw });
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<{ c: Career; m: Match | null; pending: { tour: number; round: number } | null } | null>(k, null);
      if (saved && saved.c && saved.c.stats && Array.isArray(saved.c.best) && saved.c.best.length === TOURS.length) {
        c = saved.c;
        m = saved.m && saved.m.phase === 'serve' ? saved.m : null;
        pending = saved.pending ?? null;
      } else {
        c = newCareer(Date.now() | 0, diff());
        m = null;
        pending = null;
      }
    } else {
      m = null;
      pending = null;
    }
    restored.add(k);
    screen = m ? 'match' : pending ? 'pre' : 'hub';
    post = null;
    banner = null;
    gest = null;
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __base: () => ({ c, m }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      gest = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const playing = screen === 'match' && m && m.phase !== 'done';
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
          if (playing && m) {
            gest = { x: a.x, y: a.y, cx: a.x, cy: a.y };
            toss(m);
          }
        } else if (a.phase === 'move' && gest) {
          gest.cx = a.x;
          gest.cy = a.y;
        } else if (a.phase === 'up' && gest) {
          gest.cx = a.x;
          gest.cy = a.y;
          release();
          gest = null;
        }
        return;
      }
      kb = true;
      if (playing && m) {
        if (a.type === 'direction') keys[a.dir] = a.pressed;
        else if (a.type === 'primary') toss(m);
        else if (a.type === 'primaryUp') release();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(focus, hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
