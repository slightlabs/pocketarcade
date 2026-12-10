import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  ARROWS,
  buyGear,
  champion,
  dist,
  ENDS,
  EVENTS,
  FULL_DRAW,
  GEAR_MAX,
  gearCost,
  holdBreath,
  newCareer,
  newMatch,
  nextEnd,
  ourTotal,
  place,
  release,
  RIVALS,
  rivalTotal,
  score,
  startDraw,
  step,
  sway,
  targetX,
  TIRE,
  type Career,
  type Gear,
  type Hit,
  type Match,
} from './logic';

export const W = 360;
export const H = 640;
const TY = 250; // target centre y
const HORIZON = 200;
const SKIES = [
  ['#7dd3fc', '#fef3c7'],
  ['#38bdf8', '#e0f2fe'],
  ['#86efac', '#fef9c3'],
  ['#60a5fa', '#fde68a'],
  ['#0f172a', '#312e81'],
  ['#fb923c', '#fde68a'],
  ['#166534', '#bbf7d0'],
  ['#7c3aed', '#fbcfe8'],
];
const RING = ['#f8fafc', '#f8fafc', '#1f2937', '#1f2937', '#2563eb', '#2563eb', '#dc2626', '#dc2626', '#facc15', '#facc15'];

export default function createLongbow(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `longbow:career:${diff()}`;
  let c: Career = newCareer(Date.now() | 0, diff());
  let m: Match | null = null;
  let time = 0;
  let still = 0; // seconds the aiming finger has been still
  let ptr: { x: number; y: number } | null = null;
  const keys = { left: false, right: false, up: false, down: false };
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let thud = 0;
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), c);
  };
  const status = () => {
    ctx.onScore(score(c));
    const st = S.status(m ? S.events[m.event]! : S.career, c.coins);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const R = (mm: Match) => Math.max(16, Math.min(92, 1600 / dist(mm)));
  const tcx = (mm: Match) => W / 2 + targetX(mm) * R(mm);

  const open = (e: number) => {
    m = newMatch(c, e);
    focus = 0;
    beep(snd(), 523, 120, 'triangle', 0.04);
    beep(snd(), 784, 200, 'triangle', 0.04);
  };

  // ---- drawing ------------------------------------------------------------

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

  const face = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    for (let k = 0; k < 10; k++) {
      g.fillStyle = RING[k]!;
      g.beginPath();
      g.arc(x, y, r * (1 - k / 10), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = k === 2 || k === 3 ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.25)';
      g.lineWidth = Math.max(0.5, r / 90);
      g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.beginPath();
    g.moveTo(x - r * 0.04, y);
    g.lineTo(x + r * 0.04, y);
    g.moveTo(x, y - r * 0.04);
    g.lineTo(x, y + r * 0.04);
    g.stroke();
  };
  const arrowMark = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    g.fillStyle = '#111827';
    g.beginPath();
    g.arc(x, y, Math.max(1.5, s), 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ef4444';
    g.fillRect(x - s * 0.5, y - s * 3, s, s * 2.4);
  };

  const scenery = (g: CanvasRenderingContext2D, e: number) => {
    const [a, b] = SKIES[e]!;
    const sky = g.createLinearGradient(0, 0, 0, HORIZON);
    sky.addColorStop(0, a!);
    sky.addColorStop(1, b!);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, HORIZON);
    const night = e === 4;
    if (night) {
      for (let k = 0; k < 40; k++) {
        g.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(time * 2 + k)})`;
        g.fillRect((k * 97) % W, (k * 37) % 160, 1.5, 1.5);
      }
      g.fillStyle = '#fef9c3';
      g.beginPath();
      g.arc(316, 128, 13, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = e === 5 || e === 7 ? '#fde047' : '#fffbeb';
      g.beginPath();
      g.arc(312, 124, 17, 0, Math.PI * 2);
      g.fill();
    }
    // Hills.
    g.fillStyle = night ? '#1e293b' : e === 6 ? '#14532d' : '#4d7c0f';
    g.beginPath();
    g.moveTo(0, HORIZON);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, HORIZON - 26 - Math.sin(x * 0.02 + e) * 14 - Math.sin(x * 0.07) * 5);
    g.lineTo(W, HORIZON);
    g.fill();
    // Venue dressing.
    if (e === 5 || e === 7) {
      g.fillStyle = night ? '#334155' : '#78716c';
      g.fillRect(250, HORIZON - 80, 70, 60);
      for (let k = 0; k < 5; k++) g.fillRect(250 + k * 15, HORIZON - 90, 9, 12);
      g.fillRect(275, HORIZON - 120, 22, 40);
      g.fillStyle = e === 7 ? '#a855f7' : '#dc2626';
      g.beginPath();
      g.moveTo(286, HORIZON - 120);
      g.lineTo(286, HORIZON - 140);
      g.lineTo(304, HORIZON - 134);
      g.lineTo(286, HORIZON - 128);
      g.fill();
    } else if (e === 2 || e === 6) {
      for (let k = 0; k < 9; k++) {
        const x = k * 44 + 10;
        g.fillStyle = night ? '#0f172a' : '#166534';
        g.beginPath();
        g.moveTo(x, HORIZON - 70 - (k % 3) * 10);
        g.lineTo(x - 16, HORIZON - 10);
        g.lineTo(x + 16, HORIZON - 10);
        g.fill();
      }
    } else {
      // Fair tents with bunting.
      for (let k = 0; k < 4; k++) {
        const x = 20 + k * 92;
        const cols = ['#ef4444', '#3b82f6', '#f59e0b', '#a855f7'];
        g.fillStyle = cols[(k + e) % 4]!;
        g.beginPath();
        g.moveTo(x, HORIZON - 12);
        g.lineTo(x + 30, HORIZON - 48);
        g.lineTo(x + 60, HORIZON - 12);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.beginPath();
        g.moveTo(x + 22, HORIZON - 12);
        g.lineTo(x + 30, HORIZON - 48);
        g.lineTo(x + 38, HORIZON - 12);
        g.fill();
      }
      g.strokeStyle = 'rgba(0,0,0,0.3)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, HORIZON - 56);
      g.quadraticCurveTo(W / 2, HORIZON - 36, W, HORIZON - 56);
      g.stroke();
      for (let x = 10; x < W; x += 18) {
        g.fillStyle = ['#ef4444', '#facc15', '#3b82f6', '#22c55e'][(x / 18) % 4 | 0]!;
        const yy = HORIZON - 56 + Math.sin((x / W) * Math.PI) * 20;
        g.beginPath();
        g.moveTo(x - 5, yy);
        g.lineTo(x + 5, yy);
        g.lineTo(x, yy + 9);
        g.fill();
      }
    }
    if (night)
      for (let k = 0; k < 8; k++) {
        const x = 20 + k * 46;
        const y = HORIZON - 40 + Math.sin(k) * 8;
        const gl = g.createRadialGradient(x, y, 0, x, y, 16);
        gl.addColorStop(0, 'rgba(251,191,36,0.8)');
        gl.addColorStop(1, 'rgba(251,191,36,0)');
        g.fillStyle = gl;
        g.fillRect(x - 16, y - 16, 32, 32);
      }
    // Range: grass in perspective.
    const grass = g.createLinearGradient(0, HORIZON, 0, H);
    grass.addColorStop(0, night ? '#14532d' : '#65a30d');
    grass.addColorStop(1, night ? '#052e16' : '#3f6212');
    g.fillStyle = grass;
    g.fillRect(0, HORIZON, W, H - HORIZON);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(W / 2 + side * 40, HORIZON + 4);
      g.lineTo(W / 2 + side * 220, H);
      g.stroke();
    }
    for (let k = 1; k < 7; k++) {
      const y = HORIZON + (H - HORIZON) * (k / 7) ** 1.8;
      g.fillStyle = 'rgba(0,0,0,0.06)';
      g.fillRect(0, y, W, 2);
    }
    // Crowd along the bottom edges.
    for (let k = 0; k < 18; k++) {
      const x = k < 9 ? 6 + k * 9 : W - 6 - (k - 9) * 9;
      const y = HORIZON + 30 + (k % 9) * 4;
      g.fillStyle = ['#b45309', '#1d4ed8', '#be185d', '#15803d'][k % 4]!;
      g.fillRect(x - 3, y, 6, 9);
      g.fillStyle = '#fcd9b6';
      g.beginPath();
      g.arc(x, y - 2, 3, 0, Math.PI * 2);
      g.fill();
    }
  };

  const flags = (g: CanvasRenderingContext2D, mm: Match) => {
    for (const [x, y, s] of [
      [46, HORIZON + 30, 1],
      [W - 46, HORIZON + 30, 1],
      [20, HORIZON + 140, 1.6],
      [W - 20, HORIZON + 140, 1.6],
    ] as [number, number, number][]) {
      g.strokeStyle = '#f5f5f4';
      g.lineWidth = 2 * s;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 34 * s);
      g.stroke();
      const len = (6 + Math.abs(mm.wind) * 5) * s;
      const flap = rm() ? 0 : Math.sin(time * (4 + Math.abs(mm.wind)) + x) * 3 * s;
      const dir = mm.wind >= 0 ? 1 : -1;
      g.fillStyle = '#facc15';
      g.beginPath();
      g.moveTo(x, y - 34 * s);
      g.lineTo(x + dir * len, y - 30 * s + flap);
      g.lineTo(x, y - 24 * s);
      g.fill();
    }
  };

  const renderRange = (g: CanvasRenderingContext2D, mm: Match) => {
    scenery(g, mm.event);
    flags(g, mm);
    const r = R(mm);
    const x = tcx(mm);
    // Butt and stand.
    g.fillStyle = '#78350f';
    g.fillRect(x - r * 0.9, TY + r * 0.9, r * 0.12, r * 0.9);
    g.fillRect(x + r * 0.78, TY + r * 0.9, r * 0.12, r * 0.9);
    g.fillStyle = '#d6b370';
    roundRectPath(g, x - r * 1.18, TY - r * 1.18, r * 2.36, r * 2.36, r * 0.15);
    g.fill();
    g.strokeStyle = 'rgba(120,53,15,0.3)';
    g.lineWidth = 1;
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      g.moveTo(x - r * 1.1, TY + k * r * 0.3);
      g.lineTo(x + r * 1.1, TY + k * r * 0.3);
      g.stroke();
    }
    face(g, x, TY, r);
    for (const h of mm.hits[mm.end] ?? []) arrowMark(g, x + h.x * r, TY - h.y * r, Math.max(1.4, r / 34));
    // Flying arrow.
    if (mm.flying) {
      const k = mm.flying.t / mm.flying.dur;
      const ex = tcx(mm) + (mm.flying.x - targetX(mm)) * r;
      const ey = TY - mm.flying.y * r;
      const ax = W / 2 + (ex - W / 2) * k;
      const ay = 560 + (ey - 560) * k - Math.sin(k * Math.PI) * 40;
      const s = 1 - k * 0.85;
      g.strokeStyle = '#78350f';
      g.lineWidth = 3 * s;
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(ax, ay + 40 * s);
      g.stroke();
      g.fillStyle = '#ef4444';
      g.fillRect(ax - 4 * s, ay + 30 * s, 8 * s, 10 * s);
    }
    // Reticle while aiming.
    if (mm.phase === 'aim') {
      const [sx, sy] = mm.drawing ? sway(c, mm) : [0, 0];
      const rx = W / 2 + (mm.aimX + sx) * r;
      const ry = TY - (mm.aimY + sy) * r;
      const drawK = Math.min(1, mm.draw / FULL_DRAW);
      const rad = mm.drawing ? 26 - drawK * 12 : 26;
      const col = mm.breathT > 0 ? '#22d3ee' : mm.draw > FULL_DRAW + TIRE ? '#f87171' : drawK >= 1 ? '#86efac' : '#fff';
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.beginPath();
      g.arc(rx, ry, rad, 0, Math.PI * 2);
      g.moveTo(rx - rad - 6, ry);
      g.lineTo(rx - 4, ry);
      g.moveTo(rx + 4, ry);
      g.lineTo(rx + rad + 6, ry);
      g.moveTo(rx, ry - rad - 6);
      g.lineTo(rx, ry - 4);
      g.moveTo(rx, ry + 4);
      g.lineTo(rx, ry + rad + 6);
      g.stroke();
    }
    // Bow at the bottom.
    const pull = mm.drawing ? Math.min(1, mm.draw / FULL_DRAW) : 0;
    const bx = W / 2;
    g.strokeStyle = '#7c2d12';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(bx - 110, 640);
    g.quadraticCurveTo(bx, 520 - pull * 8, bx + 110, 640);
    g.stroke();
    g.strokeStyle = '#fde68a';
    g.lineWidth = 2;
    g.fillStyle = '#a16207';
    g.fillRect(bx - 10, 560, 20, 16);
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(bx - 108, 638);
    g.lineTo(bx, 600 + pull * 36);
    g.lineTo(bx + 108, 638);
    g.stroke();
    if (mm.phase === 'aim') {
      g.strokeStyle = '#78350f';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(bx, 536);
      g.lineTo(bx, 600 + pull * 36);
      g.stroke();
      g.fillStyle = '#9ca3af';
      g.beginPath();
      g.moveTo(bx, 528);
      g.lineTo(bx - 4, 538);
      g.lineTo(bx + 4, 538);
      g.fill();
    }
    // HUD.
    g.fillStyle = 'rgba(15,23,42,0.72)';
    roundRectPath(g, 8, 8, W - 16, 52, 12);
    g.fill();
    text(g, S.events[mm.event]!, 18, 22, '900 13px Georgia, serif', '#fef3c7', 'left', 170);
    text(g, `${S.end(Math.min(mm.end + 1, ENDS), ENDS)} · ${S.arrow(Math.min(mm.arrow + 1, ARROWS), ARROWS)} · ${S.dist(dist(mm))}`, 18, 44, '700 10px system-ui, sans-serif', '#cbd5e1', 'left', 210);
    text(g, S.wind(mm.wind), W - 18, 22, '900 13px system-ui, sans-serif', '#facc15', 'right');
    text(g, `${S.you} ${ourTotal(mm)} · ${Math.max(...[0, 1, 2].map((k) => rivalTotal(mm, k)))}`, W - 18, 44, '700 10px system-ui, sans-serif', '#cbd5e1', 'right');
    // Breath meter.
    g.fillStyle = 'rgba(15,23,42,0.6)';
    roundRectPath(g, 14, 70, 90, 10, 5);
    g.fill();
    g.fillStyle = '#22d3ee';
    roundRectPath(g, 14, 70, 90 * mm.breath, 10, 5);
    g.fill();
    text(g, '🫁', 112, 75, '11px system-ui, sans-serif', '#fff');
    if (mm.event === 2 || mm.event === 4 || mm.event === 6) text(g, S.moving, W - 14, 75, '800 10px system-ui, sans-serif', '#fde68a', 'right');
    let msg = '';
    if (mm.phase === 'aim' && !mm.drawing && mm.end === 0 && mm.arrow === 0) msg = S.hint;
    else if (mm.drawing && mm.breathT > 0) msg = S.steady;
    else if (mm.drawing && mm.draw > FULL_DRAW + TIRE) msg = S.tired;
    if (msg) text(g, msg, W / 2, 98, '800 11px system-ui, sans-serif', '#fff', 'center', W - 24);
    if (mm.last && mm.phase !== 'endScore' && thud < 1.2) {
      g.globalAlpha = Math.max(0, 1.2 - thud);
      const sc = mm.last.score;
      text(g, mm.last.x10 ? 'X' : sc ? `${sc}` : '✕', W / 2, 150, '900 40px Georgia, serif', sc >= 9 ? '#facc15' : sc >= 7 ? '#f87171' : '#fff', 'center');
      g.globalAlpha = 1;
    }
    if (mm.phase === 'endScore') renderEnd(g, mm);
    if (mm.phase === 'done') renderDone(g, mm);
  };

  const endTotal = (hs: Hit[]) => hs.reduce((a, h) => a + h.score, 0);

  const renderEnd = (g: CanvasRenderingContext2D, mm: Match) => {
    hits = [];
    g.fillStyle = 'rgba(15,23,42,0.97)';
    roundRectPath(g, 24, 140, W - 48, 330, 16);
    g.fill();
    text(g, S.endScores, W / 2, 166, '900 17px Georgia, serif', '#fef3c7', 'center');
    face(g, 90, 240, 52);
    for (const h of mm.hits[mm.end]!) arrowMark(g, 90 + h.x * 52, 240 - h.y * 52, 2.2);
    const mine = mm.hits[mm.end]!;
    text(g, mine.map((h) => (h.x10 ? 'X' : `${h.score}`)).join(' · '), 210, 220, '900 16px system-ui, sans-serif', '#fff', 'center');
    text(g, `= ${endTotal(mine)}`, 210, 248, '900 20px system-ui, sans-serif', '#facc15', 'center');
    const rows = [{ name: S.you, end: endTotal(mine), tot: ourTotal(mm) }, ...Array.from({ length: RIVALS }, (_, r) => ({ name: S.rivals[r]!, end: mm.rivals[r]![mm.end]!, tot: rivalTotal(mm, r) }))].sort((a, b) => b.tot - a.tot);
    let y = 310;
    text(g, S.total, W - 50, y - 18, '700 10px system-ui, sans-serif', '#94a3b8', 'right');
    for (const row of rows) {
      const me = row.name === S.you;
      g.fillStyle = me ? 'rgba(234,179,8,0.2)' : 'rgba(255,255,255,0.04)';
      roundRectPath(g, 40, y - 12, W - 80, 24, 6);
      g.fill();
      text(g, row.name, 52, y, `${me ? 900 : 700} 12px system-ui, sans-serif`, '#f1f5f9');
      text(g, `+${row.end}`, 210, y, '700 11px system-ui, sans-serif', '#94a3b8', 'center');
      text(g, `${row.tot}`, W - 50, y, '900 13px system-ui, sans-serif', me ? '#facc15' : '#fff', 'right');
      y += 28;
    }
    button(g, 70, 422, W - 140, 38, mm.end + 1 >= ENDS ? S.results : S.next, '#15803d', () => {
      if (!m) return;
      const r = nextEnd(c, m);
      if (r === 'done') {
        const p = place(m);
        for (let k = 0; k < (p === 1 ? 5 : 3); k++) beep(snd(), (p === 1 ? 523 : 392) * 2 ** (k / 4), 180, 'triangle', 0.05);
        save();
      }
    });
  };

  const renderDone = (g: CanvasRenderingContext2D, mm: Match) => {
    hits = [];
    g.fillStyle = 'rgba(15,23,42,0.9)';
    g.fillRect(0, 0, W, H);
    const p = place(mm);
    text(g, ['🥇', '🥈', '🥉', '🎗'][p - 1]!, W / 2, 180, '64px system-ui, sans-serif', '#fff', 'center');
    text(g, S.placed(S.places[p - 1]!), W / 2, 240, '900 24px Georgia, serif', '#fef3c7', 'center');
    text(g, `${ourTotal(mm)} · ${S.prize(EVENTS[mm.event]!.prize[p - 1]!)}`, W / 2, 272, '800 14px system-ui, sans-serif', '#facc15', 'center');
    if (p <= 2 && mm.event + 1 < EVENTS.length) text(g, S.advance, W / 2, 298, '800 12px system-ui, sans-serif', '#86efac', 'center');
    if (p === 1 && mm.event === EVENTS.length - 1) text(g, S.champion, W / 2, 298, '900 16px Georgia, serif', '#fde047', 'center');
    button(g, 70, 340, W - 140, 46, S.again, '#b45309', () => open(mm.event));
    button(g, 70, 396, W - 140, 46, S.back, '#334155', () => {
      m = null;
      focus = 0;
    });
  };

  const renderCareer = (g: CanvasRenderingContext2D) => {
    scenery(g, 0);
    g.fillStyle = 'rgba(15,23,42,0.78)';
    g.fillRect(0, 0, W, H);
    text(g, 'Longbow', W / 2, 34, '900 30px Georgia, serif', '#fef3c7', 'center');
    text(g, S.coins(c.coins), W / 2, 62, '900 15px system-ui, sans-serif', '#facc15', 'center');
    let y = 80;
    EVENTS.forEach((ev, i) => {
      const open_ = i <= c.unlocked;
      const medal = c.medals[i]!;
      const hl = kb && hits.length === focus;
      g.fillStyle = open_ ? 'rgba(254,243,199,0.1)' : 'rgba(255,255,255,0.03)';
      roundRectPath(g, 14, y, W - 28, 40, 9);
      g.fill();
      if (hl) {
        g.strokeStyle = '#fff';
        g.lineWidth = 2.5;
        g.stroke();
      }
      text(g, medal ? ['🥇', '🥈', '🥉', '🎗'][medal - 1]! : open_ ? '🎯' : '🔒', 32, y + 20, '18px system-ui, sans-serif', '#fff', 'center');
      text(g, S.events[i]!, 52, y + 14, '800 13px Georgia, serif', open_ ? '#fef3c7' : '#64748b', 'left', 200);
      text(g, `${ev.dists.join('·')} m${ev.moving ? ' · ↔' : ''} · 💨${ev.wind}`, 52, y + 30, '700 9px system-ui, sans-serif', '#94a3b8', 'left', 200);
      text(g, open_ ? S.shoot : '', W - 26, y + 20, '800 12px system-ui, sans-serif', '#86efac', 'right');
      hits.push({ x: 14, y, w: W - 28, h: 40, off: !open_, on: () => open(i) });
      y += 44;
    });
    y += 8;
    text(g, S.gear, 18, y + 8, '900 15px Georgia, serif', '#fef3c7');
    y += 20;
    for (const k of ['bow', 'arrows', 'breath'] as (keyof Gear)[]) {
      const lvl = c.gear[k];
      const cost = lvl < GEAR_MAX ? gearCost(k, lvl) : 0;
      text(g, S.gearNames[k]!, 18, y + 12, '800 13px system-ui, sans-serif', '#f1f5f9');
      text(g, S.gearHint[k]!, 18, y + 28, '600 9px system-ui, sans-serif', '#94a3b8');
      for (let i = 0; i < GEAR_MAX; i++) {
        g.fillStyle = i < lvl ? '#facc15' : 'rgba(255,255,255,0.15)';
        roundRectPath(g, 132 + i * 15, y + 8, 11, 11, 3);
        g.fill();
      }
      button(g, W - 110, y + 3, 92, 32, lvl >= GEAR_MAX ? S.max : `🪙 ${cost}`, '#92400e', () => {
        if (buyGear(c, k)) {
          beep(snd(), 880, 100, 'triangle', 0.05);
          save();
        }
      }, { off: lvl >= GEAR_MAX || c.coins < cost, font: '800 12px system-ui, sans-serif' });
      y += 40;
    }
    if (c.medals.some((x) => x)) button(g, 100, H - 44, W - 200, 34, S.finish, '#15803d', finish, { font: '800 12px system-ui, sans-serif' });
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    hits = [];
    if (m) renderRange(g, m);
    else renderCareer(g);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(c.medals.filter((x) => x && x <= 3).length, champion(c)));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const loose = () => {
    if (!m) return;
    if (release(c, m)) {
      beep(snd(), 200, 60, 'triangle', 0.05);
      beep(snd(), 1400, 30, 'sine', 0.02);
    }
  };

  const update = (dt: number) => {
    time += dt;
    thud += dt;
    if (m) {
      // Keyboard aiming.
      const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const ky = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
      if (kx || ky) {
        m.aimX += kx * dt * 0.8;
        m.aimY += ky * dt * 0.8;
        still = 0;
      }
      still += dt;
      if (m.drawing && m.draw >= FULL_DRAW && still > 0.3 && holdBreath(c, m)) beep(snd(), 330, 200, 'sine', 0.02);
      for (const e of step(c, m, dt)) {
        if (e === 'hit') {
          thud = 0;
          const sc = m.last?.score ?? 0;
          beep(snd(), sc ? 140 : 90, 80, 'square', 0.05);
          if (sc >= 9) beep(snd(), 1046, 160, 'triangle', 0.04);
          if (sc === 10) haptic(ctx.settings.vibration, 40);
        } else if (e === 'end') beep(snd(), 660, 120, 'triangle', 0.03);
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
      c = saved && saved.gear && Array.isArray(saved.medals) && saved.medals.length === EVENTS.length ? saved : newCareer(Date.now() | 0, diff());
    }
    restored.add(k);
    m = null;
    ended = false;
    lastStatus = '';
    focus = Math.min(c.unlocked, EVENTS.length - 1);
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __bow: () => ({ c, m }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      if (m) m.drawing = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const aiming = m && m.phase === 'aim';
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
          if (aiming && m) {
            ptr = { x: a.x, y: a.y };
            still = 0;
            startDraw(m);
            beep(snd(), 260, 300, 'sine', 0.015);
          }
        } else if (a.phase === 'move' && ptr && aiming && m) {
          const dx = a.x - ptr.x;
          const dy = a.y - ptr.y;
          if (Math.hypot(dx, dy) > 1.5) still = 0;
          const r = R(m);
          m.aimX += (dx / r) * 0.6;
          m.aimY -= (dy / r) * 0.6;
          m.aimX = Math.max(-4, Math.min(4, m.aimX));
          m.aimY = Math.max(-4, Math.min(4, m.aimY));
          ptr = { x: a.x, y: a.y };
        } else if (a.phase === 'up' && ptr) {
          ptr = null;
          loose();
        }
        return;
      }
      kb = true;
      if (aiming && m) {
        if (a.type === 'direction') keys[a.dir] = a.pressed;
        else if (a.type === 'primary') {
          startDraw(m);
          still = 0;
        } else if (a.type === 'primaryUp') loose();
        else if (a.type === 'key') holdBreath(c, m);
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
