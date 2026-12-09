import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  adopt,
  BIOME_COST,
  BIOME_YEAR,
  BIOMES,
  build,
  COLS,
  createPark,
  GATE,
  goalIndex,
  GOALS,
  idx,
  inside,
  MAX_IN_PEN,
  MONTH,
  nextYear,
  PEN,
  penAppeal,
  release,
  ROWS,
  SPECIES,
  speciesCount,
  step,
  TOOL_COST,
  totalScore,
  unlockedBiome,
  viewable,
  type Biome,
  type Ev,
  type Park,
  type Pen,
  type Tool,
} from './logic';

export const W = 360;
export const H = 640;
const TS = W / COLS;
const OY = 50;
const BAR_Y = OY + ROWS * TS + 2;
const TOOLS: Tool[] = ['path', 'pen', 'kiosk', 'bench', 'tree', 'toilet', 'clear'];
const ICON: Record<Tool, string> = { path: '🟫', pen: '🌿', kiosk: '🍦', bench: '🪑', tree: '🌳', toilet: '🚻', clear: '✖' };
const EMOJI: Record<string, string> = {
  rabbit: '🐇',
  goat: '🐐',
  deer: '🦌',
  zebra: '🦓',
  giraffe: '🦒',
  lion: '🦁',
  penguin: '🐧',
  seal: '🦭',
  polarbear: '🐻‍❄️',
  parrot: '🦜',
  monkey: '🐒',
  tiger: '🐅',
};
const GROUND: Record<Biome, [string, string]> = { meadow: ['#86efac', '#4ade80'], savanna: ['#fcd34d', '#eab308'], arctic: ['#f1f5f9', '#bae6fd'], jungle: ['#15803d', '#166534'] };
const SHIRTS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#f97316'];

export default function createWildmoor(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `wildmoor:save:${diff()}`;
  let p: Park = createPark(Date.now() | 0, diff());
  const restored = new Set<string>();
  let tool: Tool | null = 'path';
  let biome: Biome = 'meadow';
  let panel: number | null = null; // pen id
  let speed = 1;
  let time = 0;
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let cursor = { c: GATE.c, r: GATE.r - 1 };
  let dragging = false;
  let lastDrag = -1;
  let ended = false;
  let lastStatus = '';
  let saveT = 0;
  let endWhy = '';
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended ? null : p);
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(totalScore(p));
    const st = S.status(p.elapsed + 1, p.yearVisitors);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const tileXY = (c: number, r: number): [number, number] => [c * TS + TS / 2, OY + r * TS + TS / 2];

  const apply = (c: number, r: number, fromDrag = false) => {
    if (!inside(c, r) || p.phase !== 'play') return;
    const cell = p.cells[idx(c, r)]!;
    if (cell.k === 'pen' && tool !== 'clear') {
      if (!fromDrag) {
        panel = cell.pen;
        focus = 0;
        beep(snd(), 660, 40, 'sine', 0.03);
      }
      return;
    }
    if (!tool) return;
    if (tool === 'clear' && cell.k === 'pen' && fromDrag) return;
    const res = build(p, tool, c, r, biome);
    if (res === 'ok') {
      const [x, y] = tileXY(c, r);
      if (tool !== 'clear') {
        const costN = tool === 'pen' ? BIOME_COST[biome] : TOOL_COST[tool as keyof typeof TOOL_COST];
        floats.push({ x, y, text: `−$${costN}`, col: '#fca5a5', life: 0 });
      }
      beep(snd(), tool === 'clear' ? 200 : tool === 'path' ? 420 : 620, 40, 'triangle', 0.03);
      if (tool === 'pen') haptic(ctx.settings.vibration, 20);
    } else if (!fromDrag) {
      if (res === 'money') say(S.money, '#fca5a5');
      else if (res === 'locked') say(S.unlocks(BIOME_YEAR[biome]), '#fca5a5');
      else if (res === 'blocked' && tool === 'pen') say(S.blocked, '#fca5a5');
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'arrive') {
        const [x, y] = tileXY(GATE.c, GATE.r);
        floats.push({ x, y: y - 6, text: `+$${e.n}`, col: '#86efac', life: 0 });
        if (Math.random() < 0.5) beep(snd(), 1046, 40, 'sine', 0.015);
      } else if (e.t === 'buy') {
        const [x, y] = tileXY(e.c, e.r);
        floats.push({ x, y: y - 8, text: `+$${e.n}`, col: '#86efac', life: 0 });
        beep(snd(), 880, 40, 'triangle', 0.015);
      } else if (e.t === 'wow') {
        const [x, y] = tileXY(e.c, e.r);
        floats.push({ x, y: y - 8, text: '❤', col: '#f472b6', life: 0 });
      } else if (e.t === 'month') {
        say(S.month(e.income, e.spent), '#e2e8f0');
        save();
      } else if (e.t === 'yearEnd') {
        if (e.passed) for (let k = 0; k < 5; k++) beep(snd(), 523 * 2 ** (k / 4), 180, 'triangle', 0.05);
        else beep(snd(), 220, 400, 'sawtooth', 0.04);
        panel = null;
        focus = 0;
        save();
      } else if (e.t === 'broke') {
        endWhy = S.broke;
        beep(snd(), 110, 600, 'sawtooth', 0.05);
        writeJSON(key(), null);
      }
    }
  };

  // ---- drawing ----------------------------------------------------------

  const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    c.font = font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(t, x, y, max);
  };
  const hash = (a: number) => {
    let h = Math.imul(a + 17, 374761393);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };
  const button = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; active?: boolean; font?: string } = {}) => {
    c.globalAlpha = opts.off ? 0.45 : 1;
    c.fillStyle = col;
    roundRectPath(c, x, y, w, h, 9);
    c.fill();
    if (opts.active || (kb && hits.length === focus)) {
      c.strokeStyle = opts.active ? '#fde047' : '#fff';
      c.lineWidth = 2.5;
      roundRectPath(c, x, y, w, h, 9);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 12px system-ui, sans-serif', '#fff', 'center', w - 6);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  const winter = () => p.month === 11 || p.month <= 1;
  const autumn = () => p.month >= 8 && p.month <= 10;

  const drawTile = (c: CanvasRenderingContext2D, col: number, r: number) => {
    const cell = p.cells[idx(col, r)]!;
    const x = col * TS;
    const y = OY + r * TS;
    const h = hash(idx(col, r));
    c.fillStyle = winter() ? (h % 3 ? '#c8d5bd' : '#c1cfb5') : h % 3 ? '#65a30d' : '#619e0c';
    c.fillRect(x, y, TS + 0.5, TS + 0.5);
    if (cell.k === 'grass' && h % 5 === 0) {
      c.fillStyle = winter() ? '#94a3b8' : '#a3e635';
      c.fillRect(x + (h % 17), y + (h % 13) + 6, 2, 4);
    }
    if (cell.k === 'path') {
      c.fillStyle = '#d6c7a1';
      c.fillRect(x, y, TS + 0.5, TS + 0.5);
      c.fillStyle = 'rgba(120,90,50,0.25)';
      for (let k = 0; k < 4; k++) {
        const hx = (hash(h + k) % 20) + 3;
        const hy = (hash(h + k * 7) % 20) + 3;
        c.beginPath();
        c.arc(x + hx, y + hy, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    } else if (cell.k === 'pond') {
      c.fillStyle = '#0ea5e9';
      c.beginPath();
      c.ellipse(x + TS / 2, y + TS / 2, TS * 0.45, TS * 0.36, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.5)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(x + TS / 2 + Math.sin(time + h) * 2, y + TS / 2, 4 + ((time * 3 + h) % 5), 0, Math.PI * 2);
      c.stroke();
    }
  };

  const drawObject = (c: CanvasRenderingContext2D, col: number, r: number) => {
    const cell = p.cells[idx(col, r)]!;
    const [x, y] = tileXY(col, r);
    const h = hash(idx(col, r));
    if (cell.k === 'tree') {
      c.fillStyle = 'rgba(0,0,0,0.2)';
      c.beginPath();
      c.ellipse(x, y + 9, 9, 3, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#78350f';
      c.fillRect(x - 2, y, 4, 9);
      const leaf = autumn() ? ['#ea580c', '#f59e0b'] : winter() ? ['#64748b', '#f8fafc'] : ['#15803d', '#22c55e'];
      c.fillStyle = leaf[0]!;
      c.beginPath();
      c.arc(x, y - 4, 10, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = leaf[1]!;
      c.beginPath();
      c.arc(x - 3 + (h % 3), y - 7, 5, 0, Math.PI * 2);
      c.fill();
    } else if (cell.k === 'kiosk') {
      c.fillStyle = '#fef3c7';
      c.fillRect(x - 10, y - 4, 20, 13);
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k % 2 ? '#fff' : '#ef4444';
        c.beginPath();
        c.moveTo(x - 12 + k * 6, y - 4);
        c.lineTo(x - 12 + k * 6 + 6, y - 4);
        c.lineTo(x - 12 + k * 6 + 6, y - 9);
        c.lineTo(x - 12 + k * 6, y - 9);
        c.fill();
      }
      text(c, '🍦', x, y + 3, '10px system-ui, sans-serif', '#000', 'center');
    } else if (cell.k === 'bench') {
      c.fillStyle = '#92400e';
      c.fillRect(x - 10, y - 2, 20, 4);
      c.fillRect(x - 10, y - 7, 20, 3);
      c.fillStyle = '#451a03';
      c.fillRect(x - 9, y + 2, 2, 5);
      c.fillRect(x + 7, y + 2, 2, 5);
    } else if (cell.k === 'toilet') {
      c.fillStyle = '#60a5fa';
      c.fillRect(x - 9, y - 6, 18, 15);
      c.fillStyle = '#1e3a8a';
      c.beginPath();
      c.moveTo(x - 11, y - 6);
      c.lineTo(x, y - 12);
      c.lineTo(x + 11, y - 6);
      c.fill();
      c.fillStyle = '#fff';
      c.fillRect(x - 2, y, 4, 9);
    }
  };

  const drawPen = (c: CanvasRenderingContext2D, pen: Pen) => {
    const x0 = pen.c * TS;
    const y0 = OY + pen.r * TS;
    const size = PEN * TS;
    const [g0, g1] = GROUND[pen.biome];
    c.fillStyle = g0;
    c.fillRect(x0, y0, size, size);
    // Texture per biome.
    for (let k = 0; k < 9; k++) {
      const hx = hash(pen.id * 31 + k) % (size - 10);
      const hy = hash(pen.id * 17 + k) % (size - 10);
      c.fillStyle = g1;
      if (pen.biome === 'arctic') {
        c.fillStyle = '#7dd3fc';
        c.beginPath();
        c.ellipse(x0 + 5 + hx, y0 + 5 + hy, 6, 3, 0, 0, Math.PI * 2);
        c.fill();
      } else if (pen.biome === 'jungle') {
        c.beginPath();
        c.ellipse(x0 + 5 + hx, y0 + 5 + hy, 7, 3, (k % 3) - 1, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillRect(x0 + 5 + hx, y0 + 5 + hy, 2, 5);
      }
    }
    if (pen.biome === 'savanna') {
      c.fillStyle = '#15803d';
      c.beginPath();
      c.ellipse(x0 + size - 16, y0 + 12, 11, 5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#78350f';
      c.fillRect(x0 + size - 17, y0 + 12, 2, 10);
    }
    // Fence.
    c.strokeStyle = '#78350f';
    c.lineWidth = 2.5;
    c.strokeRect(x0 + 1.5, y0 + 1.5, size - 3, size - 3);
    c.fillStyle = '#92400e';
    for (let k = 0; k <= PEN * 2; k++) {
      for (const [fx, fy] of [
        [x0 + (k * size) / (PEN * 2), y0],
        [x0 + (k * size) / (PEN * 2), y0 + size],
        [x0, y0 + (k * size) / (PEN * 2)],
        [x0 + size, y0 + (k * size) / (PEN * 2)],
      ])
        c.fillRect(fx! - 1.5, fy! - 1.5, 3, 3);
    }
    // Animals wandering.
    if (pen.species) {
      for (let k = 0; k < pen.count; k++) {
        const ph = hash(pen.id * 13 + k) % 100;
        const t = rm() ? ph : time * 0.4 + ph;
        const ax = x0 + size / 2 + Math.sin(t * 0.9 + k * 2) * (size * 0.28);
        const ay = y0 + size / 2 + Math.cos(t * 0.7 + k) * (size * 0.26);
        const hop = rm() ? 0 : Math.abs(Math.sin(t * 5 + k)) * 1.5;
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.beginPath();
        c.ellipse(ax, ay + 8, 7, 2.5, 0, 0, Math.PI * 2);
        c.fill();
        c.save();
        c.translate(ax, ay - hop);
        if (Math.cos(t * 0.9 + k * 2) > 0) c.scale(-1, 1);
        text(c, EMOJI[pen.species]!, 0, 0, '17px system-ui, sans-serif', '#000', 'center');
        c.restore();
      }
      // Mood bubble when unhappy.
      if (pen.happy < 45 && !rm() && Math.sin(time * 2 + pen.id) > 0.3) text(c, '💢', x0 + size - 8, y0 + 8, '11px system-ui, sans-serif', '#000', 'center');
    }
    if (!viewable(p, pen)) {
      c.fillStyle = 'rgba(15,23,42,0.35)';
      c.fillRect(x0, y0, size, size);
      text(c, '👁', x0 + size / 2, y0 + size / 2, '14px system-ui, sans-serif', '#fff', 'center');
    }
  };

  const drawVisitor = (c: CanvasRenderingContext2D, v: Park['visitors'][number]) => {
    const jitter = ((v.id * 7) % 9) - 4;
    const x = v.x * TS + TS / 2 + jitter;
    const y = OY + v.y * TS + TS / 2 + (((v.id * 5) % 7) - 3);
    const walk = v.busy > 0 || rm() ? 0 : Math.abs(Math.sin(time * 10 + v.id)) * 1.5;
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.beginPath();
    c.ellipse(x, y + 5, 3.5, 1.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = SHIRTS[v.col]!;
    c.fillRect(x - 2.5, y - 3 - walk, 5, 6);
    c.fillStyle = '#fcd9b6';
    c.beginPath();
    c.arc(x, y - 5.5 - walk, 2.5, 0, Math.PI * 2);
    c.fill();
    if (v.mood < 0.35) text(c, '☁', x + 4, y - 10, '8px system-ui, sans-serif', '#64748b', 'center');
    else if (v.mood > 0.85 && (v.id + Math.floor(time)) % 4 === 0) text(c, '♥', x + 4, y - 10, '8px system-ui, sans-serif', '#f472b6', 'center');
  };

  const stars = (c: CanvasRenderingContext2D, x: number, y: number, v: number, size = 12) => {
    for (let k = 0; k < 5; k++) {
      const f = Math.max(0, Math.min(1, v - k));
      text(c, '★', x + k * (size + 1), y, `900 ${size}px system-ui, sans-serif`, 'rgba(255,255,255,0.2)', 'left');
      if (f > 0) {
        c.save();
        c.beginPath();
        c.rect(x + k * (size + 1), y - size, size * f, size * 2);
        c.clip();
        text(c, '★', x + k * (size + 1), y, `900 ${size}px system-ui, sans-serif`, '#fde047', 'left');
        c.restore();
      }
    }
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) drawTile(c, col, r);
    for (const pen of p.pens) drawPen(c, pen);
    // Gate arch.
    const [gx, gy] = tileXY(GATE.c, GATE.r);
    c.fillStyle = '#7c2d12';
    c.fillRect(gx - TS / 2 - 2, gy - 12, 4, 20);
    c.fillRect(gx + TS / 2 - 2, gy - 12, 4, 20);
    c.fillStyle = '#b45309';
    roundRectPath(c, gx - TS / 2 - 6, gy - 18, TS + 12, 8, 3);
    c.fill();
    for (let r = 0; r < ROWS; r++) {
      for (let col = 0; col < COLS; col++) drawObject(c, col, r);
      for (const v of p.visitors) if (Math.round(v.y) === r) drawVisitor(c, v);
    }
    if (winter() && !rm()) {
      c.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 30; k++) {
        const sx = (k * 53 + Math.sin(time + k) * 10) % W;
        const sy = OY + ((k * 37 + time * 25) % (ROWS * TS));
        c.fillRect(sx, sy, 2, 2);
      }
    }
    if (kb && p.phase === 'play' && panel === null) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.strokeRect(cursor.c * TS + 1, OY + cursor.r * TS + 1, TS - 2, TS - 2);
    }
    for (const f of floats) {
      c.globalAlpha = Math.max(0, 1 - f.life);
      c.font = '900 10px system-ui, sans-serif';
      c.lineWidth = 2.5;
      c.strokeStyle = 'rgba(0,0,0,0.6)';
      c.textAlign = 'center';
      c.strokeText(f.text, f.x, f.y - f.life * 16);
      text(c, f.text, f.x, f.y - f.life * 16, '900 10px system-ui, sans-serif', f.col, 'center');
    }
    c.globalAlpha = 1;
    // HUD.
    c.fillStyle = 'rgba(20,32,20,0.94)';
    c.fillRect(0, 0, W, OY);
    text(c, `${S.year(p.elapsed + 1)} · ${S.months[p.month]}`, 8, 13, '900 13px Georgia, serif', '#d9f99d');
    c.fillStyle = 'rgba(255,255,255,0.15)';
    c.fillRect(8, 24, 100, 3);
    c.fillStyle = '#a3e635';
    c.fillRect(8, 24, (100 * p.t) / MONTH, 3);
    stars(c, 8, 39, p.ratingSmooth, 11);
    text(c, `$${p.money}`, W - 8, 13, '900 15px system-ui, sans-serif', p.money < 0 ? '#f87171' : '#fde047', 'right');
    const g = GOALS[goalIndex(p)]!;
    const ok = (b: boolean) => (b ? '#86efac' : '#e2e8f0');
    text(c, `${S.goal}:`, 130, 13, '800 10px system-ui, sans-serif', '#a3e635');
    text(c, `👥 ${p.yearVisitors}/${g.visitors}`, 130, 27, '800 10px system-ui, sans-serif', ok(p.yearVisitors >= g.visitors));
    text(c, `★ ${p.ratingSmooth.toFixed(1)}/${g.rating}`, 130, 41, '800 10px system-ui, sans-serif', ok(p.ratingSmooth >= g.rating));
    text(c, `🐾 ${speciesCount(p)}/${g.species}`, 210, 27, '800 10px system-ui, sans-serif', ok(speciesCount(p) >= g.species));
    text(c, `🎟 $${p.ticket}`, 210, 41, '800 10px system-ui, sans-serif', '#e2e8f0');
    if (p.debt > 0) text(c, '⚠', W - 8, 36, '900 13px system-ui, sans-serif', '#f87171', 'right');
    if (toast) {
      c.globalAlpha = Math.min(1, 3 - toast.life);
      c.fillStyle = 'rgba(15,23,42,0.85)';
      roundRectPath(c, 20, OY + 6, W - 40, 26, 10);
      c.fill();
      text(c, toast.text, W / 2, OY + 19, '800 11px system-ui, sans-serif', toast.col, 'center', W - 50);
      c.globalAlpha = 1;
    } else if (p.elapsed === 0 && p.month === 0 && !p.pens.length) {
      c.fillStyle = 'rgba(15,23,42,0.8)';
      roundRectPath(c, 12, OY + 6, W - 24, 30, 10);
      c.fill();
      text(c, S.hint, W / 2, OY + 21, '700 10px system-ui, sans-serif', '#f8fafc', 'center', W - 30);
    }
    // Toolbar.
    c.fillStyle = '#14532d';
    c.fillRect(0, BAR_Y - 2, W, H - BAR_Y + 2);
    const tw = (W - 16) / TOOLS.length;
    TOOLS.forEach((t, i) => {
      const x = 8 + i * tw;
      button(c, x + 1, BAR_Y + 4, tw - 2, 46, '', tool === t ? '#166534' : '#1c3d26', () => {
        tool = t;
        beep(snd(), 700, 25, 'sine', 0.02);
      }, { active: tool === t });
      text(c, ICON[t], x + tw / 2, BAR_Y + 19, '15px system-ui, sans-serif', '#fff', 'center');
      text(c, S.tools[t]!, x + tw / 2, BAR_Y + 38, '700 8.5px system-ui, sans-serif', '#d9f99d', 'center', tw - 4);
    });
    // Second row: biome picker when building habitats, else ticket and speed.
    if (tool === 'pen') {
      const bw = (W - 16) / 4;
      BIOMES.forEach((b, i) => {
        const open = unlockedBiome(p, b);
        button(c, 8 + i * bw + 1, BAR_Y + 56, bw - 2, 40, `${S.biomes[b]} $${BIOME_COST[b]}`, GROUND[b][1] === '#bae6fd' ? '#0369a1' : b === 'savanna' ? '#a16207' : b === 'jungle' ? '#14532d' : '#15803d', () => {
          if (!open) say(S.unlocks(BIOME_YEAR[b]), '#fca5a5');
          else biome = b;
        }, { active: biome === b, off: !open, font: '800 10px system-ui, sans-serif' });
      });
    } else {
      button(c, 8, BAR_Y + 56, 40, 40, '−', '#334155', () => (p.ticket = Math.max(0, p.ticket - 1)), { font: '900 18px system-ui, sans-serif' });
      text(c, `${S.ticket} $${p.ticket}`, 98, BAR_Y + 76, '800 12px system-ui, sans-serif', '#fef9c3', 'center');
      button(c, 148, BAR_Y + 56, 40, 40, '+', '#334155', () => (p.ticket = Math.min(40, p.ticket + 1)), { font: '900 18px system-ui, sans-serif' });
      button(c, 252, BAR_Y + 56, 100, 40, speed === 1 ? '▶ 1×' : speed === 2 ? '▶▶ 2×' : '▶▶▶ 3×', '#334155', () => (speed = speed === 3 ? 1 : speed + 1));
      text(c, S.visitors(p.visitors.length), 220, BAR_Y + 76, '700 9px system-ui, sans-serif', '#bbf7d0', 'center');
    }
    // Habitat panel.
    const pen = panel !== null ? p.pens.find((x) => x.id === panel) : null;
    if (pen && p.phase === 'play') {
      const py = 150;
      c.fillStyle = 'rgba(2,6,23,0.6)';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#f0fdf4';
      roundRectPath(c, 14, py, W - 28, 330, 14);
      c.fill();
      c.fillStyle = GROUND[pen.biome][1];
      roundRectPath(c, 14, py, W - 28, 40, 14);
      c.fill();
      text(c, `${S.biomes[pen.biome]} · ${pen.species ? `${EMOJI[pen.species]} ${S.species[pen.species]} ×${pen.count}` : '—'}`, 28, py + 20, '900 14px system-ui, sans-serif', '#0f172a', 'left', W - 60);
      text(c, S.happy(Math.round(pen.happy)), 28, py + 56, '800 12px system-ui, sans-serif', pen.happy < 45 ? '#b91c1c' : '#15803d');
      text(c, S.appeal(Math.round(penAppeal(pen))), W - 28, py + 56, '800 12px system-ui, sans-serif', '#1e3a8a', 'right');
      text(c, viewable(p, pen) ? S.tipDecor : S.tipPath, W / 2, py + 76, '600 9.5px system-ui, sans-serif', viewable(p, pen) ? '#475569' : '#b91c1c', 'center', W - 44);
      SPECIES.filter((s) => s.biome === pen.biome).forEach((s, i) => {
        const y = py + 90 + i * 52;
        const can = (!pen.species || pen.species === s.id || pen.count === 0) && pen.count < MAX_IN_PEN;
        c.fillStyle = pen.species === s.id ? '#dcfce7' : '#e2e8f0';
        roundRectPath(c, 26, y, W - 52, 46, 10);
        c.fill();
        text(c, EMOJI[s.id]!, 48, y + 23, '24px system-ui, sans-serif', '#000', 'center');
        text(c, S.species[s.id]!, 70, y + 15, '800 12px system-ui, sans-serif', '#0f172a');
        text(c, `$${s.cost} · ★${s.appeal} · −$${s.upkeep}/m`, 70, y + 32, '700 10px system-ui, sans-serif', '#475569', 'left', 150);
        button(c, W - 112, y + 7, 74, 32, `${S.adopt}`, '#16a34a', () => {
          const res = adopt(p, pen.id, s.id);
          if (res === 'ok') {
            beep(snd(), 784, 90, 'triangle', 0.04);
            beep(snd(), 1046, 120, 'triangle', 0.04);
            save();
          } else say(res === 'money' ? S.money : res === 'full' ? S.full : S.mixed, '#fca5a5');
        }, { off: !can || p.money < s.cost });
      });
      button(c, 26, py + 252, 140, 34, S.release, '#b45309', () => {
        release(p, pen.id);
        save();
      }, { off: !pen.count, font: '800 11px system-ui, sans-serif' });
      button(c, W - 166, py + 252, 140, 34, S.remove, '#991b1b', () => {
        build(p, 'clear', pen.c, pen.r);
        panel = null;
        save();
      }, { font: '800 11px system-ui, sans-serif' });
      button(c, 110, py + 292, W - 220, 32, S.close, '#334155', () => (panel = null));
    }
    if (p.phase === 'yearEnd') {
      c.fillStyle = 'rgba(2,6,23,0.8)';
      c.fillRect(0, 0, W, H);
      text(c, p.yearPassed ? S.yearDone : S.yearMissed, W / 2, 210, '900 28px Georgia, serif', p.yearPassed ? '#86efac' : '#fca5a5', 'center');
      const nb = BIOMES.find((b) => BIOME_YEAR[b] === p.year + 1);
      text(c, p.yearPassed ? S.yearDoneSub(nb ? S.biomes[nb]! : '') : S.yearMissedSub, W / 2, 246, '700 13px system-ui, sans-serif', '#e2e8f0', 'center', W - 30);
      text(c, S.visitors(p.yearVisitors), W / 2, 280, '800 14px system-ui, sans-serif', '#fde047', 'center');
      stars(c, W / 2 - 38, 306, p.ratingSmooth, 14);
      button(c, 70, 340, W - 140, 52, S.continue, '#16a34a', () => {
        nextYear(p);
        if (p.phase === 'won' || p.phase === 'lost') {
          if (p.phase === 'lost') endWhy = S.outOfTime;
          writeJSON(key(), null);
        } else save();
      });
    }
    if (p.phase === 'won' || p.phase === 'lost') {
      c.fillStyle = 'rgba(2,6,23,0.85)';
      c.fillRect(0, 0, W, H);
      text(c, p.phase === 'won' ? S.won : S.lost, W / 2, 230, '900 26px Georgia, serif', p.phase === 'won' ? '#fde047' : '#fca5a5', 'center', W - 20);
      if (p.phase === 'lost' && endWhy) text(c, endWhy, W / 2, 262, '700 13px system-ui, sans-serif', '#e2e8f0', 'center');
      text(c, S.total(totalScore(p)), W / 2, 292, '800 15px system-ui, sans-serif', '#e2e8f0', 'center');
      button(c, 70, 330, W - 140, 52, S.finish, '#2563eb', finish);
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(p.phase === 'won', p.elapsed + 1, p.totalVisitors, totalScore(p)));
    loop.stop();
    render();
    ctx.onGameOver(totalScore(p));
  };

  const update = (dt: number) => {
    time += dt;
    if (panel === null && p.phase === 'play') for (let k = 0; k < speed; k++) handle(step(p, Math.min(dt, 1 / 30)));
    for (const f of floats) f.life += dt;
    floats = floats.filter((f) => f.life < 1);
    if (floats.length > 40) floats.splice(0, floats.length - 40);
    if (toast) {
      toast.life += dt;
      if (toast.life > 3) toast = null;
    }
    saveT += dt;
    if (saveT > 15 && p.phase === 'play') {
      saveT = 0;
      save();
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Park | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.cells) && saved.cells.length === COLS * ROWS && (saved.phase === 'play' || saved.phase === 'yearEnd')) p = saved;
    else {
      p = createPark(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    tool = 'path';
    biome = 'meadow';
    panel = null;
    speed = 1;
    floats = [];
    toast = null;
    ended = false;
    endWhy = '';
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __wild: () => p });

  const tileAt = (x: number, y: number) => {
    if (y < OY || y >= OY + ROWS * TS) return null;
    const col = Math.floor(x / TS);
    const r = Math.floor((y - OY) / TS);
    return inside(col, r) ? { c: col, r } : null;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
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
          if (panel !== null) {
            panel = null;
            return;
          }
          const t = tileAt(a.x, a.y);
          if (!t) return;
          apply(t.c, t.r);
          dragging = tool === 'path' || tool === 'clear' || tool === 'tree';
          lastDrag = idx(t.c, t.r);
        } else if (a.phase === 'move' && dragging) {
          const t = tileAt(a.x, a.y);
          if (!t || idx(t.c, t.r) === lastDrag) return;
          lastDrag = idx(t.c, t.r);
          apply(t.c, t.r, true);
        } else if (a.phase === 'up') dragging = false;
        return;
      }
      kb = true;
      if (panel !== null || p.phase !== 'play') {
        if (a.type === 'direction' && a.pressed) {
          const n = Math.max(1, hits.length);
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
        } else if (a.type === 'primary') {
          const h = hits[Math.min(focus, hits.length - 1)];
          if (h && !h.off) h.on();
        } else if (a.type === 'key') panel = null;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.dir]!;
        cursor = { c: Math.max(0, Math.min(COLS - 1, cursor.c + d[0]!)), r: Math.max(0, Math.min(ROWS - 1, cursor.r + d[1]!)) };
      } else if (a.type === 'primary') apply(cursor.c, cursor.r);
      else if (a.type === 'key') {
        const i = tool ? TOOLS.indexOf(tool) : 0;
        tool = TOOLS[(i + (a.key === 'q' ? TOOLS.length - 1 : 1)) % TOOLS.length]!;
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
