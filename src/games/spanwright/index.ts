import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  addBeam,
  anchors,
  beamNear,
  cost,
  createSim,
  GRID,
  LEVELS,
  MATS,
  newProgress,
  points,
  REGIONS,
  removeBeam,
  score,
  starsFor,
  stepSim,
  totalStars,
  unlocked,
  VEHICLES,
  WORLD_H,
  WORLD_W,
  type Design,
  type Level,
  type Mat,
  type Progress,
  type Sim,
  type SimEv,
} from './logic';

export const W = 360;
export const H = 640;
const OY = 44;
const BAR_Y = OY + WORLD_H + 4;
const SKY = [
  ['#7dd3fc', '#e0f2fe', '#4d7c0f', '#65a30d', '#0284c7'],
  ['#fb923c', '#fde68a', '#9a3412', '#c2410c', '#7c2d12'],
  ['#312e81', '#a5b4fc', '#475569', '#e2e8f0', '#1e3a8a'],
];
type Phase = 'menu' | 'build' | 'test' | 'result';

export default function createSpanwright(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `spanwright:progress:${diff()}`;
  let prog: Progress = newProgress();
  let li = 0;
  let lv: Level = LEVELS[0]!;
  let design: Design = { joints: [], beams: [] };
  let undo: string[] = [];
  let mat: Mat = 'road';
  let erase = false;
  let phase: Phase = 'menu';
  let sim: Sim | null = null;
  let result: { pass: boolean; stars: number; spent: number; why?: string } | null = null;
  let resultT = 0;
  let drag: { x: number; y: number; ex: number; ey: number } | null = null;
  let pending: { x: number; y: number } | null = null;
  let cursor = { x: 160, y: 200 };
  let debris: { x: number; y: number; vx: number; vy: number; a: number; va: number; col: string; life: number }[] = [];
  let splash: { x: number; y: number; life: number } | null = null;
  let toast: { text: string; col: string; life: number } | null = null;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let time = 0;
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const region = () => (li >= REGIONS[2]! ? 2 : li >= REGIONS[1]! ? 1 : 0);
  const save = () => {
    prog.designs[li] = phase === 'menu' ? prog.designs[li]! : design;
    writeJSON(key(), prog);
  };
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(score(prog));
    const st = S.status(li + 1, totalStars(prog));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const snap = (v: number) => Math.round(v / GRID) * GRID;
  const toWorld = (x: number, y: number) => ({ x: snap(x), y: snap(y - OY) });
  const isPoint = (x: number, y: number) => points(lv, design).some(([px, py]) => px === x && py === y);

  const open = (i: number) => {
    li = i;
    lv = LEVELS[i]!;
    design = prog.designs[i] ? (JSON.parse(JSON.stringify(prog.designs[i])) as Design) : { joints: [], beams: [] };
    undo = [];
    mat = 'road';
    erase = false;
    pending = null;
    sim = null;
    result = null;
    phase = 'build';
    debris = [];
    splash = null;
    const a = anchors(lv)[0]!;
    cursor = { x: a[0], y: a[1] };
    beep(snd(), 520, 80, 'triangle', 0.04);
  };

  const remember = () => {
    undo.push(JSON.stringify(design));
    if (undo.length > 60) undo.shift();
  };

  const tryBeam = (x0: number, y0: number, x1: number, y1: number) => {
    const snapshot = JSON.stringify(design);
    const res = addBeam(lv, design, x0, y0, x1, y1, mat);
    if (res === 'ok') {
      undo.push(snapshot);
      if (undo.length > 60) undo.shift();
      beep(snd(), mat === 'steel' ? 900 : mat === 'wood' ? 520 : 380, 50, 'square', 0.03);
      save();
      return true;
    }
    if (res === 'long') say(S.long, '#fca5a5');
    else if (res === 'blocked') say(S.blocked, '#fca5a5');
    else if (res === 'steel') say(S.locked, '#fca5a5');
    return false;
  };

  const startTest = () => {
    if (phase !== 'build' || !design.beams.length) return;
    sim = createSim(lv, design, diff());
    phase = 'test';
    pending = null;
    drag = null;
    debris = [];
    splash = null;
    beep(snd(), 330, 120, 'triangle', 0.04);
  };
  const stopTest = () => {
    sim = null;
    phase = 'build';
    result = null;
  };

  const handleSim = (evs: SimEv[]) => {
    for (const e of evs) {
      if (e.t === 'break') {
        const col = MATS[e.mat].col;
        for (let k = 0; k < (rm() ? 2 : 7); k++)
          debris.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 90, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, col, life: 0 });
        beep(snd(), e.mat === 'steel' ? 1400 : 180, 160, e.mat === 'steel' ? 'triangle' : 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 25);
      } else if (e.t === 'pass') {
        const spent = cost(lv, design);
        const stars = starsFor(lv, spent);
        prog.passed[li] = true;
        prog.stars[li] = Math.max(prog.stars[li]!, stars);
        prog.designs[li] = design;
        writeJSON(key(), prog);
        result = { pass: true, stars, spent };
        resultT = 0;
        phase = 'result';
        for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 3), 160, 'triangle', 0.05);
        haptic(ctx.settings.vibration, [30, 40, 60]);
      } else if (e.t === 'fail') {
        result = { pass: false, stars: 0, spent: cost(lv, design), why: e.why };
        resultT = 0;
        phase = 'result';
        if (e.why === 'fall') {
          splash = { x: sim!.vx, y: lv.water, life: 0 };
          beep(snd(), 120, 500, 'sawtooth', 0.06);
        }
      }
    }
  };

  // ---- drawing ------------------------------------------------------------

  const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(t, x, y, max);
  };

  const button = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; active?: boolean; font?: string } = {}) => {
    c.globalAlpha = opts.off ? 0.4 : 1;
    c.fillStyle = col;
    roundRectPath(c, x, y, w, h, 10);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(c, x, y, w, h / 2, 10);
    c.fill();
    if (opts.active || (kb && hits.length === focus)) {
      c.strokeStyle = opts.active ? '#fde047' : '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 10);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '900 13px system-ui, sans-serif', '#fff', 'center', w - 8);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  const drawScene = (c: CanvasRenderingContext2D) => {
    const [s0, s1, g0, g1, wc] = SKY[region()]!;
    const sky = c.createLinearGradient(0, OY, 0, OY + WORLD_H);
    sky.addColorStop(0, s0!);
    sky.addColorStop(1, s1!);
    c.fillStyle = sky;
    c.fillRect(0, OY, W, WORLD_H);
    // Sun or moon.
    c.fillStyle = region() === 2 ? 'rgba(255,255,255,0.85)' : 'rgba(255,247,200,0.9)';
    c.beginPath();
    c.arc(290, OY + 60, region() === 2 ? 16 : 22, 0, Math.PI * 2);
    c.fill();
    // Far mountains.
    c.fillStyle = region() === 0 ? 'rgba(77,124,15,0.35)' : region() === 1 ? 'rgba(154,52,18,0.35)' : 'rgba(148,163,184,0.45)';
    c.beginPath();
    c.moveTo(0, OY + 230);
    for (let x = 0; x <= W; x += 30) c.lineTo(x, OY + 170 + Math.sin(x * 0.03 + li) * 30 + Math.sin(x * 0.011) * 25);
    c.lineTo(W, OY + 260);
    c.lineTo(0, OY + 260);
    c.fill();
    if (region() === 2) {
      c.fillStyle = 'rgba(255,255,255,0.5)';
      for (let x = 15; x < W; x += 60) {
        const y = OY + 170 + Math.sin(x * 0.03 + li) * 30 + Math.sin(x * 0.011) * 25;
        c.beginPath();
        c.moveTo(x - 8, y + 8);
        c.lineTo(x, y);
        c.lineTo(x + 8, y + 8);
        c.fill();
      }
    }
    // Clouds.
    c.fillStyle = 'rgba(255,255,255,0.6)';
    for (let k = 0; k < 3; k++) {
      const cx = ((k * 140 + time * (6 + k * 3)) % (W + 120)) - 60;
      const cy = OY + 40 + k * 30;
      c.beginPath();
      c.arc(cx, cy, 12, 0, Math.PI * 2);
      c.arc(cx + 14, cy - 6, 15, 0, Math.PI * 2);
      c.arc(cx + 30, cy, 11, 0, Math.PI * 2);
      c.fill();
    }
    // Water or riverbed.
    const wy = OY + lv.water;
    c.fillStyle = wc!;
    c.fillRect(0, wy, W, OY + WORLD_H - wy);
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.lineWidth = 1.5;
    for (let k = 0; k < 6; k++) {
      const x = ((k * 67 + time * 12) % (W + 40)) - 20;
      c.beginPath();
      c.moveTo(x, wy + 10 + (k % 3) * 12);
      c.quadraticCurveTo(x + 8, wy + 6 + (k % 3) * 12, x + 16, wy + 10 + (k % 3) * 12);
      c.stroke();
    }
    // Banks.
    const bank = (x0: number, x1: number, top: number, edge: number) => {
      c.fillStyle = g0!;
      c.beginPath();
      c.moveTo(x0, OY + top);
      c.lineTo(edge, OY + top);
      c.lineTo(edge + (edge < W / 2 ? 14 : -14), OY + WORLD_H);
      c.lineTo(x0, OY + WORLD_H);
      c.lineTo(x1, OY + WORLD_H);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = top + 20; y < WORLD_H; y += 26) c.fillRect(Math.min(x0, edge) + 6, OY + y, Math.abs(edge - x0) - 12, 3);
      c.fillStyle = g1!;
      c.fillRect(Math.min(x0, edge), OY + top - 4, Math.abs(edge - x0), 8);
      // Approach road.
      c.fillStyle = '#334155';
      c.fillRect(Math.min(x0, edge), OY + top - 3, Math.abs(edge - x0), 5);
    };
    bank(0, 0, lv.by0, lv.gx0);
    bank(W, W, lv.by1, lv.gx1);
    for (const [px, py] of lv.pillars) {
      c.fillStyle = g0!;
      c.beginPath();
      c.moveTo(px - 10, OY + py);
      c.lineTo(px + 10, OY + py);
      c.lineTo(px + 16, OY + WORLD_H);
      c.lineTo(px - 16, OY + WORLD_H);
      c.fill();
      c.fillStyle = g1!;
      c.fillRect(px - 10, OY + py - 3, 20, 5);
    }
  };

  const beamColor = (m: Mat, stress: number) => {
    if (stress <= 0) return MATS[m].col;
    const t = Math.min(1, stress);
    const r = Math.round(34 + (239 - 34) * Math.min(1, t * 1.6));
    const g = Math.round(197 - (197 - 68) * Math.max(0, t * 1.4 - 0.4));
    return `rgb(${r},${Math.max(40, g)},60)`;
  };

  const drawBeam = (c: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, m: Mat, stress: number, ghost = false) => {
    ay += OY;
    by += OY;
    c.lineCap = 'round';
    const col = ghost ? 'rgba(255,255,255,0.6)' : beamColor(m, stress);
    if (m === 'road') {
      c.strokeStyle = ghost ? col : stress > 0 ? col : '#1f2937';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      c.strokeStyle = '#fde047';
      c.lineWidth = 1.2;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      c.setLineDash([]);
    } else if (m === 'wood') {
      c.strokeStyle = col;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
    } else {
      c.strokeStyle = col;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx, by);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(ax, ay - 1);
      c.lineTo(bx, by - 1);
      c.stroke();
    }
    c.lineCap = 'butt';
  };

  const drawVehicle = (c: CanvasRenderingContext2D, s: Sim) => {
    const V = VEHICLES[lv.vehicle];
    const x = s.vx - V.len / 2;
    c.save();
    c.translate(x + Math.sin(s.vang) * 0, OY + (s.vy + s.ry) / 2 - 3);
    c.rotate(s.vang);
    const len = V.len;
    const hgt = lv.vehicle === 'car' ? 10 : lv.vehicle === 'truck' ? 16 : 18;
    const col = lv.vehicle === 'car' ? '#dc2626' : lv.vehicle === 'truck' ? '#2563eb' : '#f59e0b';
    c.fillStyle = col;
    if (lv.vehicle === 'car') {
      roundRectPath(c, -len / 2, -hgt, len, hgt - 2, 3);
      c.fill();
      roundRectPath(c, -len / 2 + 5, -hgt - 7, len - 12, 8, 4);
      c.fill();
      c.fillStyle = '#bae6fd';
      c.fillRect(-len / 2 + 8, -hgt - 5, 6, 5);
      c.fillRect(-len / 2 + 15, -hgt - 5, 5, 5);
    } else if (lv.vehicle === 'truck') {
      c.fillStyle = '#e2e8f0';
      c.fillRect(-len / 2, -hgt - 4, len - 11, hgt + 2);
      c.fillStyle = col;
      roundRectPath(c, len / 2 - 11, -hgt + 2, 11, hgt - 4, 3);
      c.fill();
      c.fillStyle = '#bae6fd';
      c.fillRect(len / 2 - 6, -hgt + 4, 5, 5);
    } else {
      roundRectPath(c, -len / 2, -hgt - 2, len, hgt, 4);
      c.fill();
      c.fillStyle = '#bae6fd';
      for (let k = 0; k < 5; k++) c.fillRect(-len / 2 + 4 + k * 8, -hgt + 1, 6, 6);
    }
    c.fillStyle = '#111827';
    for (const wx of [-len / 2 + 6, len / 2 - 6]) {
      c.beginPath();
      c.arc(wx, -1, 4, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#9ca3af';
    for (const wx of [-len / 2 + 6, len / 2 - 6]) {
      c.beginPath();
      c.arc(wx, -1, 1.6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  const renderMenu = (c: CanvasRenderingContext2D) => {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0c4a6e');
    bg.addColorStop(1, '#082f49');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    // Blueprint grid.
    c.strokeStyle = 'rgba(186,230,253,0.08)';
    c.lineWidth = 1;
    for (let x = 0; x < W; x += GRID) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, H);
      c.stroke();
    }
    for (let y = 0; y < H; y += GRID) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }
    text(c, 'Spanwright', W / 2, 34, '900 28px Georgia, serif', '#e0f2fe', 'center');
    text(c, S.total(totalStars(prog), LEVELS.length * 3), W / 2, 62, '800 14px system-ui, sans-serif', '#fde047', 'center');
    let y = 84;
    for (let rg = 0; rg < 3; rg++) {
      const from = REGIONS[rg]!;
      const to = REGIONS[rg + 1] ?? LEVELS.length;
      text(c, S.regions[rg]!, 16, y + 10, '800 13px Georgia, serif', SKY[rg]![1]!, 'left');
      y += 22;
      for (let i = from; i < to; i++) {
        const k = i - from;
        const x = 14 + (k % 4) * 84;
        const yy = y + Math.floor(k / 4) * 62;
        const isOpen = unlocked(prog, i);
        const hl = kb && hits.length === focus;
        c.fillStyle = isOpen ? (prog.passed[i] ? 'rgba(34,197,94,0.25)' : 'rgba(56,189,248,0.25)') : 'rgba(15,23,42,0.6)';
        roundRectPath(c, x, yy, 78, 56, 10);
        c.fill();
        c.strokeStyle = hl ? '#fff' : isOpen ? 'rgba(186,230,253,0.6)' : 'rgba(100,116,139,0.4)';
        c.lineWidth = hl ? 3 : 1.5;
        c.stroke();
        text(c, isOpen ? `${i + 1}` : '🔒', x + 39, yy + 20, '900 17px system-ui, sans-serif', isOpen ? '#fff' : '#64748b', 'center');
        if (isOpen) text(c, '★'.repeat(prog.stars[i]!) + '☆'.repeat(3 - prog.stars[i]!), x + 39, yy + 42, '900 12px system-ui, sans-serif', '#fde047', 'center');
        hits.push({ x, y: yy, w: 78, h: 56, off: !isOpen, on: () => open(i) });
      }
      y += Math.ceil((to - from) / 4) * 62 + 6;
    }
    if (prog.passed.every(Boolean)) button(c, 90, H - 56, W - 180, 44, S.finish, '#16a34a', finish);
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    if (phase === 'menu') {
      renderMenu(c);
      return;
    }
    drawScene(c);
    const testing = sim && (phase === 'test' || phase === 'result');
    // Grid dots while building.
    if (!testing) {
      c.fillStyle = 'rgba(255,255,255,0.25)';
      for (let x = 0; x <= WORLD_W; x += GRID)
        for (let y = GRID; y < WORLD_H; y += GRID) {
          c.fillRect(x - 0.75, OY + y - 0.75, 1.5, 1.5);
        }
    }
    if (testing) {
      for (const b of sim!.beams) {
        if (b.broken) continue;
        const A = sim!.nodes[b.a]!;
        const B = sim!.nodes[b.b]!;
        drawBeam(c, A.x, A.y, B.x, B.y, b.mat, Math.max(0.001, b.stress));
      }
      for (const n of sim!.nodes) {
        c.fillStyle = n.fixed ? '#ef4444' : '#e5e7eb';
        c.beginPath();
        c.arc(n.x, OY + n.y, n.fixed ? 5 : 3, 0, Math.PI * 2);
        c.fill();
      }
      if (sim!.phase !== 'settle' || sim!.t > 0.8) drawVehicle(c, sim!);
    } else {
      const p = points(lv, design);
      for (const b of design.beams) drawBeam(c, p[b.a]![0], p[b.a]![1], p[b.b]![0], p[b.b]![1], b.mat, 0);
      const nA = anchors(lv).length;
      p.forEach(([x, y], i) => {
        const anchor = i < nA;
        c.fillStyle = anchor ? '#ef4444' : '#f8fafc';
        c.strokeStyle = '#1f2937';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, OY + y, anchor ? 6 : 4, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        if (anchor && !rm() && !design.beams.length) {
          c.strokeStyle = `rgba(239,68,68,${0.5 + 0.4 * Math.sin(time * 5)})`;
          c.beginPath();
          c.arc(x, OY + y, 10 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
          c.stroke();
        }
      });
      const from = drag ?? pending;
      if (from) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(from.x, OY + from.y, 9, 0, Math.PI * 2);
        c.stroke();
        // Reach circle.
        c.strokeStyle = 'rgba(253,224,71,0.25)';
        c.setLineDash([4, 5]);
        c.beginPath();
        c.arc(from.x, OY + from.y, MATS[mat].max, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }
      if (drag && (drag.ex !== drag.x || drag.ey !== drag.y)) {
        const long = Math.hypot(drag.ex - drag.x, drag.ey - drag.y) > MATS[mat].max;
        drawBeam(c, drag.x, drag.y, drag.ex, drag.ey, mat, 0, true);
        c.fillStyle = long ? '#ef4444' : '#fde047';
        c.beginPath();
        c.arc(drag.ex, OY + drag.ey, 5, 0, Math.PI * 2);
        c.fill();
      }
      if (kb) {
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.strokeRect(cursor.x - 7, OY + cursor.y - 7, 14, 14);
      }
    }
    for (const d of debris) {
      c.save();
      c.translate(d.x, OY + d.y);
      c.rotate(d.a);
      c.globalAlpha = Math.max(0, 1 - d.life);
      c.fillStyle = d.col;
      c.fillRect(-5, -1.5, 10, 3);
      c.restore();
    }
    c.globalAlpha = 1;
    if (splash) {
      c.strokeStyle = `rgba(255,255,255,${1 - splash.life})`;
      c.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.ellipse(splash.x, OY + splash.y, 10 + splash.life * 40 + k * 8, 4 + splash.life * 8, 0, Math.PI, 0);
        c.stroke();
      }
    }
    // HUD.
    c.fillStyle = 'rgba(15,23,42,0.92)';
    c.fillRect(0, 0, W, OY);
    text(c, `${S.level(li + 1)} · ${S.regions[region()]}`, 10, 14, '900 13px Georgia, serif', '#e0f2fe', 'left', 200);
    text(c, `${S.vehicles[lv.vehicle]} · ${S.starsAt(Math.floor(lv.budget * 0.75), Math.floor(lv.budget * 0.9))}`, 10, 32, '700 10px system-ui, sans-serif', '#94a3b8', 'left', 220);
    const spent = cost(lv, design);
    text(c, `$${spent}`, W - 10, 14, '900 15px system-ui, sans-serif', spent > lv.budget ? '#f87171' : '#86efac', 'right');
    text(c, `/ $${lv.budget}`, W - 10, 32, '700 11px system-ui, sans-serif', '#cbd5e1', 'right');
    // Toolbar.
    c.fillStyle = '#0f172a';
    c.fillRect(0, BAR_Y - 4, W, H - BAR_Y + 4);
    if (phase === 'build') {
      (['road', 'wood', 'steel'] as const).forEach((m, i) => {
        const off = m === 'steel' && !lv.steel;
        button(c, 8 + i * 88, BAR_Y + 4, 82, 50, '', '#1e293b', () => {
          if (off) {
            say(S.locked, '#fca5a5');
            return;
          }
          mat = m;
          erase = false;
          beep(snd(), 700, 30, 'sine', 0.02);
        }, { off, active: mat === m && !erase });
        drawBeam(c, 22 + i * 88, BAR_Y + 18 - OY, 76 + i * 88, BAR_Y + 18 - OY, m, 0);
        text(c, S.mats[m]!, 49 + i * 88, BAR_Y + 34, '800 11px system-ui, sans-serif', '#f8fafc', 'center');
        text(c, `$${MATS[m].price}/px · ${MATS[m].max}`, 49 + i * 88, BAR_Y + 46, '600 9px system-ui, sans-serif', '#94a3b8', 'center');
      });
      button(c, 274, BAR_Y + 4, 78, 50, `⌫ ${S.erase}`, erase ? '#b91c1c' : '#1e293b', () => {
        erase = !erase;
        pending = null;
      }, { active: erase, font: '800 12px system-ui, sans-serif' });
      button(c, 8, BAR_Y + 62, 76, 46, `↶ ${S.undo}`, '#334155', () => {
        const prev = undo.pop();
        if (prev) {
          design = JSON.parse(prev) as Design;
          save();
        }
      }, { off: !undo.length, font: '800 12px system-ui, sans-serif' });
      button(c, 90, BAR_Y + 62, 76, 46, S.clear, '#334155', () => {
        if (!design.beams.length) return;
        remember();
        design = { joints: [], beams: [] };
        pending = null;
        save();
      }, { off: !design.beams.length, font: '800 12px system-ui, sans-serif' });
      button(c, 172, BAR_Y + 62, 52, 46, '☰', '#334155', () => {
        save();
        phase = 'menu';
        focus = 0;
      }, { font: '900 16px system-ui, sans-serif' });
      button(c, 230, BAR_Y + 62, 122, 46, S.test, '#16a34a', startTest, { off: !design.beams.length, font: '900 16px system-ui, sans-serif' });
    } else if (phase === 'test') {
      button(c, 230, BAR_Y + 62, 122, 46, S.stop, '#b91c1c', stopTest, { font: '900 16px system-ui, sans-serif' });
    }
    if (phase === 'build' && !design.beams.length && li < 2) {
      c.fillStyle = 'rgba(15,23,42,0.85)';
      roundRectPath(c, 12, OY + 8, W - 24, 46, 10);
      c.fill();
      c.font = '700 11px system-ui, sans-serif';
      const words = S.hint.split(' ');
      let line = '';
      let ly = OY + 23;
      for (const w of words) {
        if (c.measureText(line + w).width > W - 44) {
          text(c, line.trim(), W / 2, ly, '700 11px system-ui, sans-serif', '#f8fafc', 'center');
          line = '';
          ly += 15;
        }
        line += w + ' ';
      }
      text(c, line.trim(), W / 2, ly, '700 11px system-ui, sans-serif', '#f8fafc', 'center');
    }
    if (toast) {
      c.globalAlpha = Math.min(1, 2.5 - toast.life);
      c.fillStyle = 'rgba(15,23,42,0.9)';
      roundRectPath(c, 24, OY + 62, W - 48, 30, 10);
      c.fill();
      text(c, toast.text, W / 2, OY + 77, '800 12px system-ui, sans-serif', toast.col, 'center', W - 56);
      c.globalAlpha = 1;
    }
    if (phase === 'result' && result && resultT > 0.8) {
      c.fillStyle = 'rgba(2,6,23,0.72)';
      c.fillRect(0, 0, W, H);
      const t = result.pass ? S.passed : result.why === 'time' ? S.timeUp : S.failed;
      text(c, t, W / 2, 200, '900 30px Georgia, serif', result.pass ? '#86efac' : '#fca5a5', 'center', W - 20);
      if (result.pass) {
        for (let k = 0; k < 3; k++) {
          const on = k < result.stars;
          const pop = rm() ? 1 : Math.min(1, Math.max(0, (resultT - 0.9 - k * 0.25) * 4));
          c.globalAlpha = on ? pop : 0.3;
          text(c, '★', W / 2 + (k - 1) * 46, 252, `900 ${Math.round(40 * (on ? 0.6 + pop * 0.4 : 1))}px system-ui, sans-serif`, on ? '#fde047' : '#475569', 'center');
        }
        c.globalAlpha = 1;
        text(c, `$${result.spent} / $${lv.budget}`, W / 2, 292, '800 14px system-ui, sans-serif', '#e2e8f0', 'center');
        if (!result.stars) text(c, S.overBudget, W / 2, 314, '700 11px system-ui, sans-serif', '#fca5a5', 'center', W - 24);
        if (li < LEVELS.length - 1) button(c, 60, 340, W - 120, 50, S.next, '#2563eb', () => open(li + 1));
        else
          button(c, 60, 340, W - 120, 50, S.finish, '#16a34a', () => {
            phase = 'menu';
          });
        button(c, 60, 400, W - 120, 44, result.stars < 3 ? S.better : S.retry, '#334155', stopTest);
      } else {
        button(c, 60, 340, W - 120, 50, S.retry, '#2563eb', stopTest);
      }
      button(c, 60, 454, W - 120, 40, S.menu, '#1e293b', () => {
        sim = null;
        phase = 'menu';
        focus = 0;
      });
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), prog);
    ctx.onShareText?.(S.share(totalStars(prog), prog.passed.filter(Boolean).length));
    loop.stop();
    render();
    ctx.onGameOver(score(prog));
  };

  const update = (dt: number) => {
    time += dt;
    if (sim && phase === 'test') handleSim(stepSim(lv, sim, Math.min(dt, 1 / 30)));
    else if (sim && phase === 'result') stepSim(lv, sim, Math.min(dt, 1 / 30));
    if (phase === 'result') resultT += dt;
    for (const d of debris) {
      d.life += dt * 0.6;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 300 * dt;
      d.a += d.va * dt;
    }
    debris = debris.filter((d) => d.life < 1 && d.y < WORLD_H);
    if (splash) {
      splash.life += dt;
      if (splash.life > 1) splash = null;
    }
    if (toast) {
      toast.life += dt;
      if (toast.life > 2.5) toast = null;
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<Progress | null>(k, null);
      prog = saved && Array.isArray(saved.stars) && saved.stars.length === LEVELS.length && Array.isArray(saved.passed) ? saved : newProgress();
    } else prog = newProgress();
    restored.add(k);
    if (!prog.passed.some(Boolean)) writeJSON(k, prog);
    phase = 'menu';
    sim = null;
    result = null;
    ended = false;
    focus = Math.max(0, prog.passed.findIndex((p) => !p));
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __span: () => ({ prog, design, sim, lv, li, phase }) });

  const worldTap = (x: number, y: number) => {
    // A tap at a world grid point (pointer up without dragging, or Space on the cursor).
    if (erase) {
      const i = beamNear(lv, design, x, y, 12);
      if (i >= 0) {
        remember();
        removeBeam(lv, design, i);
        beep(snd(), 240, 60, 'square', 0.03);
        save();
      }
      return;
    }
    if (pending) {
      if (pending.x === x && pending.y === y) pending = null;
      else if (tryBeam(pending.x, pending.y, x, y)) pending = { x, y };
      return;
    }
    if (isPoint(x, y)) pending = { x, y };
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      if (phase === 'build') save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        const inWorld = a.y >= OY && a.y < OY + WORLD_H && phase === 'build';
        if (a.phase === 'down') {
          for (let i = hits.length - 1; i >= 0; i--) {
            const h = hits[i]!;
            if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
              if (!h.off) h.on();
              return;
            }
          }
          if (!inWorld) return;
          const p = toWorld(a.x, a.y);
          if (!erase && isPoint(p.x, p.y) && !pending) drag = { x: p.x, y: p.y, ex: p.x, ey: p.y };
          else worldTap(p.x, p.y);
        } else if (a.phase === 'move' && drag) {
          const p = toWorld(a.x, a.y);
          drag.ex = p.x;
          drag.ey = p.y;
        } else if (a.phase === 'up' && drag) {
          const d = drag;
          drag = null;
          if (d.ex === d.x && d.ey === d.y) pending = { x: d.x, y: d.y };
          else tryBeam(d.x, d.y, d.ex, d.ey);
        }
        return;
      }
      kb = true;
      if (phase === 'build') {
        if (a.type === 'direction' && a.pressed) {
          const dx = a.dir === 'left' ? -GRID : a.dir === 'right' ? GRID : 0;
          const dy = a.dir === 'up' ? -GRID : a.dir === 'down' ? GRID : 0;
          cursor = { x: Math.max(0, Math.min(WORLD_W, cursor.x + dx)), y: Math.max(GRID, Math.min(WORLD_H - GRID, cursor.y + dy)) };
        } else if (a.type === 'primary') worldTap(cursor.x, cursor.y);
        else if (a.type === 'key') {
          if (a.key === 'q') {
            const order: Mat[] = lv.steel ? ['road', 'wood', 'steel'] : ['road', 'wood'];
            mat = order[(order.indexOf(mat) + 1) % order.length]!;
            erase = false;
          } else startTest();
        }
        return;
      }
      if (phase === 'test' && a.type === 'key') {
        stopTest();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        const step = phase === 'menu' ? (a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : a.dir === 'up' ? -4 : 4) : a.dir === 'up' || a.dir === 'left' ? -1 : 1;
        focus = (((focus + step) % n) + n) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(focus, hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      if (phase === 'build') save();
    },
  };
}
