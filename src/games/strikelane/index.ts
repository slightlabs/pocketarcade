import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BALL_R,
  bowl,
  careerScore,
  DECK,
  finalScore,
  HALF,
  HEAD,
  newCareer,
  newGame,
  ourRolls,
  PIN_R,
  rivalSoFar,
  SPOTS,
  STAT_MAX,
  statCost,
  STATS,
  settle,
  step,
  totals,
  train,
  VENUES,
  type Career,
  type Game,
} from './logic';

export const W = 360;
export const H = 640;
const F = 566;
const CAM_H = 0.9;
const HZ = 300;
const LOOK = [
  ['#1e1b4b', '#f472b6'],
  ['#0f172a', '#22d3ee'],
  ['#3f1d0b', '#fb923c'],
  ['#082f49', '#38bdf8'],
  ['#1c1917', '#facc15'],
  ['#2e1065', '#a78bfa'],
];

type Screen = 'hub' | 'pre' | 'game';

export default function createStrikelane(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `strikelane:career:${diff()}`;
  let c: Career = newCareer(Date.now() | 0, diff());
  let g: Game | null = null;
  let screen: Screen = 'hub';
  let pending: { venue: number; round: number } | null = null;
  let post: ReturnType<typeof settle> | null = null;
  let aimX = 0;
  let kSpin = 0;
  let kAngle = 0;
  let charge: number | null = null;
  let drag: 'ball' | 'swipe' | null = null;
  let pts: { x: number; y: number; t: number }[] = [];
  let camY = -2.2;
  let banner: { text: string; col: string; t: number } | null = null;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), c);
  };
  const status = () => {
    ctx.onScore(careerScore(c));
    const s = S.status(c.high, c.coins);
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const proj = (x: number, y: number, z = 0) => {
    const d = Math.max(0.3, y - camY);
    const s = F / d;
    return { x: W / 2 + x * s, y: HZ + (CAM_H - z) * s, s };
  };

  const text = (t: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    t.font = font;
    t.fillStyle = col;
    t.textAlign = align;
    t.textBaseline = 'middle';
    t.fillText(s, x, y, max);
  };
  const button = (t: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; font?: string } = {}) => {
    t.globalAlpha = opts.off ? 0.4 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    t.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(t, x, y, w, h / 2, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      roundRectPath(t, x, y, w, h, 10);
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };
  const quad = (t: CanvasRenderingContext2D, a: [number, number], b: [number, number], y0: number, y1: number, col: string | CanvasGradient) => {
    const p0 = proj(a[0], y0);
    const p1 = proj(a[1], y0);
    const p2 = proj(b[1], y1);
    const p3 = proj(b[0], y1);
    t.fillStyle = col;
    t.beginPath();
    t.moveTo(p0.x, p0.y);
    t.lineTo(p1.x, p1.y);
    t.lineTo(p2.x, p2.y);
    t.lineTo(p3.x, p3.y);
    t.closePath();
    t.fill();
  };

  // ---- the lane ----------------------------------------------------------------

  const renderLane = (t: CanvasRenderingContext2D, gm: Game) => {
    const [bg, neon] = LOOK[gm.venue]!;
    t.fillStyle = bg!;
    t.fillRect(0, 0, W, H);
    // Back wall with neon sign.
    const wall = proj(0, DECK + 0.6, 1.2);
    const wallB = proj(0, DECK + 0.6, 0);
    t.fillStyle = '#020617';
    t.fillRect(0, 0, W, wallB.y);
    t.shadowColor = neon!;
    t.shadowBlur = rm() ? 0 : 12;
    text(t, S.venues[gm.venue]!.toUpperCase(), W / 2, Math.min(wall.y - 10, HZ - 40), `900 ${Math.max(10, Math.min(22, wall.s * 0.06))}px system-ui, sans-serif`, neon!, 'center');
    t.shadowBlur = 0;
    // Ceiling: rows of light panels and neon trim receding to the back wall.
    for (let y = Math.ceil(camY + 1.5); y < DECK + 0.6; y += 2.2) {
      const a1 = proj(-1.6, y, 3);
      const b1 = proj(1.6, y + 0.5, 3);
      t.fillStyle = `rgba(255,255,255,${Math.min(0.5, 2 / (y - camY + 1))})`;
      t.fillRect(a1.x, a1.y, b1.x - a1.x, Math.max(1, b1.y - a1.y));
      for (const side of [-1, 1]) {
        const n0 = proj(side * 2.6, y, 2.2);
        const n1 = proj(side * 2.6, y + 1.2, 2.2);
        t.strokeStyle = neon!;
        t.globalAlpha = 0.5;
        t.lineWidth = Math.max(1, n0.s * 0.02);
        t.beginPath();
        t.moveTo(n0.x, n0.y);
        t.lineTo(n1.x, n1.y);
        t.stroke();
        t.globalAlpha = 1;
      }
    }
    // Neighbouring lanes, dim.
    for (const side of [-1, 1]) quad(t, [side * (HALF + 0.3), side * 3], [side * (HALF + 0.3), side * 3], camY + 0.4, DECK + 0.6, 'rgba(180,140,90,0.25)');
    // Gutters.
    for (const side of [-1, 1]) quad(t, [side * HALF, side * (HALF + 0.24)], [side * HALF, side * (HALF + 0.24)], camY + 0.4, DECK + 0.6, '#1f2937');
    // Wood with an oil sheen.
    const near = proj(0, camY + 0.4).y;
    const far = proj(0, DECK + 0.6).y;
    const wood = t.createLinearGradient(0, near, 0, far);
    wood.addColorStop(0, '#d6a86b');
    wood.addColorStop(1, '#b7834a');
    quad(t, [-HALF, HALF], [-HALF, HALF], camY + 0.4, DECK + 0.6, wood);
    const oilEnd = VENUES[gm.venue]!.oil;
    if (oilEnd > camY) quad(t, [-HALF, HALF], [-HALF, HALF], Math.max(0, camY + 0.4), oilEnd, 'rgba(255,255,255,0.1)');
    // Boards.
    t.strokeStyle = 'rgba(120,72,30,0.25)';
    t.lineWidth = 1;
    for (let k = -9; k <= 9; k++) {
      const x = (k / 10) * HALF;
      const a = proj(x, camY + 0.4);
      const b = proj(x, DECK + 0.6);
      t.beginPath();
      t.moveTo(a.x, a.y);
      t.lineTo(b.x, b.y);
      t.stroke();
    }
    // Foul line, dots and arrows.
    if (camY < 0) quad(t, [-HALF, HALF], [-HALF, HALF], 0, 0.03, '#7f1d1d');
    t.fillStyle = '#7c2d12';
    for (let k = -3; k <= 3; k++) {
      const p = proj((k / 4) * HALF * 0.9, 4.6 + Math.abs(k) * 0.3);
      const s = p.s * 0.03;
      t.beginPath();
      t.moveTo(p.x, p.y - s * 2);
      t.lineTo(p.x - s, p.y + s);
      t.lineTo(p.x + s, p.y + s);
      t.fill();
    }
    // Pin deck and pit.
    quad(t, [-HALF, HALF], [-HALF, HALF], HEAD - 0.35, DECK + 0.4, 'rgba(255,255,255,0.12)');
    quad(t, [-HALF - 0.24, HALF + 0.24], [-HALF - 0.24, HALF + 0.24], DECK + 0.4, DECK + 0.6, '#000');
    // Pins and ball, far to near.
    const items: { y: number; draw: () => void }[] = [];
    for (const p of gm.pins) if (!p.gone) items.push({ y: p.y, draw: () => pin(t, p.x, p.y, p.tilt, Math.atan2(p.vx, p.vy + 1e-6)) });
    const b = gm.ball;
    if (b) items.push({ y: b.y, draw: () => ball(t, b.x, b.y, b.spin) });
    else if (gm.phase === 'aim') items.push({ y: 0, draw: () => ball(t, aimX, 0.05, 0) });
    items.sort((a, z) => z.y - a.y).forEach((i) => i.draw());
  };

  const pin = (t: CanvasRenderingContext2D, x: number, y: number, tilt: number, dir: number) => {
    const p = proj(x, y);
    const s = p.s;
    const hgt = 0.38 * s;
    t.save();
    t.translate(p.x, p.y);
    if (tilt > 0) t.rotate((dir > 0 ? 1 : -1) * tilt * 1.4);
    t.fillStyle = 'rgba(0,0,0,0.25)';
    t.beginPath();
    t.ellipse(0, 0, PIN_R * s * 1.2, PIN_R * s * 0.4, 0, 0, Math.PI * 2);
    t.fill();
    const w = PIN_R * s;
    t.fillStyle = '#f8fafc';
    t.beginPath();
    t.moveTo(-w * 0.55, 0);
    t.quadraticCurveTo(-w * 1.25, -hgt * 0.35, -w * 0.45, -hgt * 0.62);
    t.quadraticCurveTo(-w * 0.35, -hgt * 0.78, -w * 0.6, -hgt * 0.9);
    t.arc(0, -hgt * 0.9, w * 0.6, Math.PI, 0);
    t.quadraticCurveTo(w * 0.35, -hgt * 0.78, w * 0.45, -hgt * 0.62);
    t.quadraticCurveTo(w * 1.25, -hgt * 0.35, w * 0.55, 0);
    t.closePath();
    t.fill();
    t.fillStyle = '#dc2626';
    t.fillRect(-w * 0.48, -hgt * 0.72, w * 0.96, hgt * 0.04 + 0.5);
    t.fillRect(-w * 0.5, -hgt * 0.66, w * 1.0, hgt * 0.04 + 0.5);
    t.fillStyle = 'rgba(148,163,184,0.35)';
    t.fillRect(w * 0.2, -hgt * 0.55, w * 0.25, hgt * 0.45);
    t.restore();
  };
  const ball = (t: CanvasRenderingContext2D, x: number, y: number, spin: number) => {
    const p = proj(x, y, BALL_R);
    const r = BALL_R * p.s;
    const sh = proj(x, y, 0);
    t.fillStyle = 'rgba(0,0,0,0.3)';
    t.beginPath();
    t.ellipse(sh.x, sh.y, r * 1.05, r * 0.35, 0, 0, Math.PI * 2);
    t.fill();
    const gr = t.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    gr.addColorStop(0, '#93c5fd');
    gr.addColorStop(0.5, '#2563eb');
    gr.addColorStop(1, '#1e1b4b');
    t.fillStyle = gr;
    t.beginPath();
    t.arc(p.x, p.y, r, 0, Math.PI * 2);
    t.fill();
    const rot = rm() ? 0 : y * 9 + spin * time * 3;
    t.fillStyle = '#0f172a';
    for (let k = 0; k < 3; k++) {
      const a = rot + k * 0.5;
      t.beginPath();
      t.arc(p.x + Math.cos(a) * r * 0.4, p.y - r * 0.35 + Math.sin(a) * r * 0.15, r * 0.1, 0, Math.PI * 2);
      t.fill();
    }
  };

  const renderHud = (t: CanvasRenderingContext2D, gm: Game) => {
    // Scorecard.
    const mine = totals(ourRolls(gm));
    const theirs = totals(rivalSoFar(gm));
    const rows: [string, number[][], (number | null)[]][] = [
      [S.you, ourRolls(gm), mine],
      [S.rivals[(gm.venue * 3 + gm.round) % S.rivals.length]!, rivalSoFar(gm), theirs],
    ];
    t.fillStyle = 'rgba(2,6,23,0.85)';
    t.fillRect(0, 0, W, 66);
    rows.forEach(([name, rolls, tot], r) => {
      const y = 4 + r * 31;
      text(t, name, 4, y + 14, '800 9px system-ui, sans-serif', r ? '#fca5a5' : '#93c5fd', 'left', 36);
      for (let f = 0; f < 10; f++) {
        const x = 40 + f * 32;
        t.fillStyle = f === gm.frame && r === 0 && gm.phase !== 'done' ? 'rgba(250,204,21,0.25)' : 'rgba(255,255,255,0.07)';
        t.fillRect(x, y, 31, 29);
        const fr = rolls[f] ?? [];
        const marks = fr.map((v, i) => {
          const prev = i > 0 ? fr[i - 1]! : 0;
          if (v === 10 && (i === 0 || f === 9) && (i === 0 || prev === 10 || (i === 2 && fr[0]! + fr[1]! === 10))) return 'X';
          if (i > 0 && prev !== 10 && prev + v === 10) return '/';
          return v === 0 ? '-' : String(v);
        });
        text(t, marks.join(' '), x + 29, y + 8, '800 8px system-ui, sans-serif', '#e2e8f0', 'right', 29);
        const v = tot[f];
        if (v !== null && v !== undefined) text(t, String(v), x + 15.5, y + 21, '900 10px system-ui, sans-serif', '#fff', 'center');
      }
    });
    // Pin diagram.
    const ox = W - 50;
    const oy = 128;
    t.fillStyle = 'rgba(2,6,23,0.6)';
    roundRectPath(t, ox - 40, oy - 54, 80, 66, 10);
    t.fill();
    SPOTS.forEach(([x, y]) => {
      const up = gm.pins.some((q) => Math.abs(q.x - x) < 0.05 && Math.abs(q.y - y) < 0.05 && !q.down && !q.gone);
      t.fillStyle = up ? '#f8fafc' : 'rgba(255,255,255,0.15)';
      t.beginPath();
      t.arc(ox + x * 70, oy - (y - HEAD) * 70, 5, 0, Math.PI * 2);
      t.fill();
    });
    text(t, S.frame(Math.min(10, gm.frame + 1)), 10, 84, '800 11px system-ui, sans-serif', '#fff');
    text(t, `${S.rounds[gm.round]} · ${S.oil(VENUES[gm.venue]!.oil)}`, 10, 100, '700 9px system-ui, sans-serif', 'rgba(255,255,255,0.7)');
    if (gm.phase === 'aim') {
      // Swipe guide.
      if (drag === 'swipe' && pts.length > 1) {
        t.strokeStyle = 'rgba(255,255,255,0.6)';
        t.lineWidth = 3;
        t.beginPath();
        pts.forEach((q, i) => (i ? t.lineTo(q.x, q.y) : t.moveTo(q.x, q.y)));
        t.stroke();
      }
      if (kb) {
        text(t, `${S.spin} ${kSpin > 0 ? '↪' : kSpin < 0 ? '↩' : '·'} ${Math.round(Math.abs(kSpin) * 100)}%`, 10, H - 20, '800 11px system-ui, sans-serif', '#fde68a');
        const p0 = proj(aimX, 0.3);
        const p1 = proj(aimX + kAngle * 12, 12);
        t.setLineDash([4, 6]);
        t.strokeStyle = 'rgba(253,230,138,0.7)';
        t.beginPath();
        t.moveTo(p0.x, p0.y);
        t.lineTo(p1.x, p1.y);
        t.stroke();
        t.setLineDash([]);
        if (charge !== null) {
          const k = (Math.sin((time - charge) * 3 - Math.PI / 2) + 1) / 2;
          t.fillStyle = 'rgba(0,0,0,0.5)';
          t.fillRect(W - 26, 300, 14, 200);
          t.fillStyle = `hsl(${120 - k * 120},90%,55%)`;
          t.fillRect(W - 26, 500 - k * 200, 14, k * 200);
        }
      }
      if (gm.frame === 0 && gm.roll === 0) text(t, S.hint, W / 2, H - 40, '700 10px system-ui, sans-serif', '#fff', 'center', W - 20);
    }
    if (banner && time - banner.t < 1.4) {
      const k = time - banner.t;
      t.globalAlpha = Math.min(1, (1.4 - k) * 3);
      text(t, banner.text, W / 2, 200 - k * 10, `900 ${banner.text.length > 8 ? 30 : 40}px Georgia, serif`, banner.col, 'center', W - 20);
      t.globalAlpha = 1;
    }
  };

  const renderPost = (t: CanvasRenderingContext2D) => {
    if (!post || !g) return;
    hits = [];
    t.fillStyle = 'rgba(2,6,23,0.85)';
    t.fillRect(0, 0, W, H);
    text(t, post.title ? S.champion : post.won ? S.won : S.lost, W / 2, 200, '900 32px Georgia, serif', post.won ? '#fde047' : '#fca5a5', 'center');
    text(t, S.scoreLine(post.score, finalScore(g.rival)), W / 2, 248, '900 22px system-ui, sans-serif', '#fff', 'center');
    text(t, S.prize(post.coins), W / 2, 284, '800 15px system-ui, sans-serif', '#86efac', 'center');
    button(t, 70, 340, W - 140, 48, post.next ? S.nextRound : S.toLeague, '#16a34a', () => {
      if (!g || !post) return;
      if (post.next) {
        pending = { venue: g.venue, round: g.round + 1 };
        screen = 'pre';
      } else {
        pending = null;
        screen = 'hub';
      }
      g = null;
      post = null;
      focus = 0;
    });
  };

  const renderHub = (t: CanvasRenderingContext2D) => {
    const bg = t.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1e1b4b');
    bg.addColorStop(1, '#020617');
    t.fillStyle = bg;
    t.fillRect(0, 0, W, H);
    t.shadowColor = '#f472b6';
    t.shadowBlur = rm() ? 0 : 14;
    text(t, 'STRIKELANE', W / 2, 40, '900 30px system-ui, sans-serif', '#fbcfe8', 'center');
    t.shadowBlur = 0;
    text(t, `${S.high(c.high)} · ${S.coins(c.coins)}`, W / 2, 72, '800 12px system-ui, sans-serif', '#fde68a', 'center');
    let y = 92;
    VENUES.forEach((v, i) => {
      const open = i <= c.unlocked;
      t.fillStyle = open ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
      roundRectPath(t, 12, y, W - 24, 48, 10);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#fff';
        t.lineWidth = 2.5;
        t.stroke();
      }
      t.fillStyle = LOOK[i]![1]!;
      t.fillRect(12, y + 8, 4, 32);
      text(t, S.venues[i]!, 26, y + 17, '900 13px system-ui, sans-serif', open ? '#fff' : '#64748b', 'left', 200);
      text(t, `${S.oil(v.oil)} · 🪙 ${v.prize[0]}`, 26, y + 34, '700 9px system-ui, sans-serif', '#94a3b8', 'left', 200);
      text(t, open ? (c.best[i] ? S.best[c.best[i]!]! : S.enter) : '🔒', W - 24, y + 24, '800 12px system-ui, sans-serif', c.best[i] === 4 ? '#fde047' : '#86efac', 'right');
      hits.push({
        x: 12,
        y,
        w: W - 24,
        h: 48,
        off: !open,
        on: () => {
          pending = { venue: i, round: 0 };
          screen = 'pre';
          focus = 0;
        },
      });
      y += 54;
    });
    y += 10;
    text(t, S.train, 16, y, '900 15px system-ui, sans-serif', '#fbcfe8');
    y += 14;
    for (const k of STATS) {
      const l = c.stats[k];
      const cost = l < STAT_MAX ? statCost(l) : 0;
      text(t, S.stats[k]!, 16, y + 12, '800 12px system-ui, sans-serif', '#f1f5f9');
      text(t, S.statHint[k]!, 16, y + 27, '600 9px system-ui, sans-serif', '#94a3b8', 'left', 120);
      for (let i = 0; i < STAT_MAX; i++) {
        t.fillStyle = i < l ? '#f472b6' : 'rgba(255,255,255,0.14)';
        roundRectPath(t, 140 + i * 13, y + 9, 10, 14, 2);
        t.fill();
      }
      button(t, W - 104, y + 3, 90, 32, l >= STAT_MAX ? S.max : `🪙 ${cost}`, '#9d174d', () => {
        if (train(c, k)) {
          beep(snd(), 880, 100, 'triangle', 0.05);
          save();
        }
      }, { off: l >= STAT_MAX || c.coins < cost, font: '800 11px system-ui, sans-serif' });
      y += 42;
    }
    if (c.games) button(t, 110, H - 44, W - 220, 32, S.finish, '#475569', finish, { font: '800 11px system-ui, sans-serif' });
  };

  const renderPre = (t: CanvasRenderingContext2D) => {
    if (!pending) return;
    const [bg, neon] = LOOK[pending.venue]!;
    t.fillStyle = bg!;
    t.fillRect(0, 0, W, H);
    t.shadowColor = neon!;
    t.shadowBlur = rm() ? 0 : 14;
    text(t, S.venues[pending.venue]!.toUpperCase(), W / 2, 150, '900 26px system-ui, sans-serif', neon!, 'center', W - 20);
    t.shadowBlur = 0;
    text(t, S.rounds[pending.round]!, W / 2, 200, '900 18px system-ui, sans-serif', '#fff', 'center');
    text(t, S.vs(S.rivals[(pending.venue * 3 + pending.round) % S.rivals.length]!), W / 2, 232, '800 15px system-ui, sans-serif', '#fca5a5', 'center');
    text(t, S.oil(VENUES[pending.venue]!.oil), W / 2, 262, '700 12px system-ui, sans-serif', '#cbd5e1', 'center');
    button(t, 70, 320, W - 140, 48, S.play, '#16a34a', () => {
      if (!pending) return;
      g = newGame(c, pending.venue, pending.round);
      screen = 'game';
      camY = -2.2;
      aimX = 0;
      focus = 0;
    });
    button(t, 70, 380, W - 140, 40, S.back, '#334155', () => {
      pending = null;
      screen = 'hub';
      focus = 0;
    });
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'hub') renderHub(t);
    else if (screen === 'pre') renderPre(t);
    else if (g) {
      renderLane(t, g);
      renderHud(t, g);
      if (post) renderPost(t);
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(c.high, c.best.filter((b) => b === 4).length));
    loop.stop();
    render();
    ctx.onGameOver(careerScore(c));
  };

  const throwIt = (angle: number, speed: number, spin: number) => {
    if (!g || g.phase !== 'aim') return;
    bowl(c, g, { x: aimX, angle, speed, spin });
    beep(snd(), 90, 600, 'sine', 0.05);
  };

  const update = (dt: number) => {
    time += dt;
    if (screen === 'game' && g && !post) {
      const prevRoll = g.roll;
      const standingBefore = g.standingBefore;
      for (const e of step(c, g, dt)) {
        if (e === 'hit') {
          beep(snd(), 160, 120, 'square', 0.06);
          haptic(ctx.settings.vibration, 30);
        } else if (e === 'pin') beep(snd(), 300 + Math.random() * 400, 40, 'triangle', 0.03);
        else if (e === 'gutter') beep(snd(), 70, 300, 'sawtooth', 0.03);
        else if (e === 'end') {
          const n = g.last;
          const strike = n === 10 && standingBefore === 10;
          const spare = !strike && prevRoll > 0 && n === standingBefore && n > 0;
          banner = { text: strike ? S.strike : spare ? S.spare : n === 0 ? S.gutter : S.pins(n), col: strike ? '#fde047' : spare ? '#86efac' : '#fff', t: time };
          if (strike || spare) for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 150, 'triangle', 0.05);
          camY = -2.2;
          if (g.phase === 'done') {
            post = settle(c, g);
            focus = 0;
            save();
          }
        }
      }
      if (g.ball) {
        const target = Math.min(g.ball.y - 2.2, HEAD - 4.6);
        camY += (target - camY) * Math.min(1, dt * 6);
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<Career | null>(k, null);
      c = saved && saved.stats && Array.isArray(saved.best) && saved.best.length === VENUES.length ? saved : newCareer(Date.now() | 0, diff());
    }
    restored.add(k);
    g = null;
    post = null;
    pending = null;
    screen = 'hub';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __bowl: () => ({ c, g }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      drag = null;
      charge = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const aiming = screen === 'game' && g && g.phase === 'aim' && !post;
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
          if (!aiming) return;
          const bp = proj(aimX, 0.05, BALL_R);
          drag = Math.hypot(a.x - bp.x, a.y - bp.y) < 46 ? 'ball' : 'swipe';
          pts = [{ x: a.x, y: a.y, t: time }];
        } else if (a.phase === 'move' && drag) {
          if (drag === 'ball') aimX = Math.max(-HALF + BALL_R, Math.min(HALF - BALL_R, (a.x - W / 2) / proj(0, 0.05).s));
          else pts.push({ x: a.x, y: a.y, t: time });
        } else if (a.phase === 'up' && drag) {
          if (drag === 'swipe' && aiming) {
            pts.push({ x: a.x, y: a.y, t: time });
            const p0 = pts[0]!;
            const pe = pts[pts.length - 1]!;
            const dy = p0.y - pe.y;
            if (dy > 50) {
              const dx = pe.x - p0.x;
              const dur = Math.max(0.05, pe.t - p0.t);
              const speed = Math.max(0, Math.min(1, (Math.hypot(dx, dy) / dur - 500) / 1500));
              const m = pts[Math.floor(pts.length * 0.7)]!;
              const d1 = (m.x - p0.x) / Math.max(1, p0.y - m.y);
              const d2 = (pe.x - m.x) / Math.max(1, m.y - pe.y);
              const spin = Math.max(-1, Math.min(1, (d2 - d1) * 1.3));
              throwIt(Math.max(-0.05, Math.min(0.05, d1 * 0.06)), speed, spin);
            }
          }
          drag = null;
          pts = [];
        }
        return;
      }
      kb = true;
      if (aiming) {
        if (a.type === 'direction' && a.pressed) {
          if (a.dir === 'left' || a.dir === 'right') aimX = Math.max(-HALF + BALL_R, Math.min(HALF - BALL_R, aimX + (a.dir === 'left' ? -0.03 : 0.03)));
          else kSpin = Math.max(-1, Math.min(1, kSpin + (a.dir === 'up' ? 0.25 : -0.25)));
        } else if (a.type === 'key') kAngle = Math.max(-0.05, Math.min(0.05, kAngle + (a.key === 'q' ? -0.005 : 0.005)));
        else if (a.type === 'primary') charge = time;
        else if (a.type === 'primaryUp' && charge !== null) {
          const k = (Math.sin((time - charge) * 3 - Math.PI / 2) + 1) / 2;
          charge = null;
          throwIt(kAngle, k, kSpin);
        }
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
