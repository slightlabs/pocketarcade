import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  canCraft,
  CLIMATE,
  craft,
  createIsle,
  cycle,
  eat,
  idx,
  inside,
  isNight,
  ISLES,
  N,
  raftNeed,
  RECIPES,
  sailOn,
  step,
  stepDir,
  T,
  tileOf,
  totalScore,
  walkTo,
  warmAt,
  type Ev,
  type Isle,
  type Item,
  type Obj,
} from './logic';

export const W = 360;
export const H = 640;
const TOP = 54;
const BAR = 560;
const PAL = [
  { water: '#0ea5e9', shallow: '#38bdf8', sand: '#fde68a', sand2: '#fcd34d', grass: '#4ade80', grass2: '#22c55e', leaf: '#15803d', leaf2: '#166534' },
  { water: '#0369a1', shallow: '#0284c7', sand: '#fdba74', sand2: '#fb923c', grass: '#65a30d', grass2: '#4d7c0f', leaf: '#3f6212', leaf2: '#365314' },
  { water: '#1e40af', shallow: '#60a5fa', sand: '#e2e8f0', sand2: '#cbd5e1', grass: '#f8fafc', grass2: '#e0f2fe', leaf: '#0f766e', leaf2: '#134e4a' },
];
const ICON: Record<Item, string> = { wood: '🪵', stone: '🪨', flint: '🔺', fiber: '🌿', rope: '🧶', berry: '🍒', coconut: '🥥', crab: '🦀', cooked: '🍖' };
const ITEM_COL: Record<Item, string> = { wood: '#a16207', stone: '#94a3b8', flint: '#334155', fiber: '#84cc16', rope: '#d6a35c', berry: '#e11d48', coconut: '#78350f', crab: '#f97316', cooked: '#c2410c' };

export default function createDriftwoodIsle(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `driftwood-isle:save:${diff()}`;
  let g: Isle = createIsle(Date.now() | 0, diff(), 0);
  const restored = new Set<string>();
  let time = 0;
  let cam = { x: 0, y: 0 };
  let menu = false;
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let sparks: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let marker: { x: number; y: number; life: number } | null = null;
  let face = 1;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let saveT = 0;
  let warnT = 0;
  let dark: HTMLCanvasElement | null = null;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended ? null : g);
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(totalScore(g));
    const st = S.status(S.isles[g.isle]!, g.day);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const tileXY = (i: number): [number, number] => [(i % N) * T + T / 2, Math.floor(i / N) * T + T / 2];

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'gain') {
        const [x, y] = tileXY(e.i);
        floats.push({ x, y: y - 10, text: `+${e.n} ${S.items[e.item]}`, col: '#fff', life: 0 });
        beep(snd(), 600 + Math.random() * 200, 50, 'triangle', 0.03);
      } else if (e.t === 'need') say(S.need[e.tool]!, '#fca5a5');
      else if (e.t === 'chop') {
        const [x, y] = tileXY(e.i!);
        for (let k = 0; k < (rm() ? 3 : 10); k++) sparks.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 120, life: 0, col: '#a16207' });
        beep(snd(), 160, 120, 'square', 0.04);
        haptic(ctx.settings.vibration, 15);
      } else if (e.t === 'fuel') beep(snd(), 300, 120, 'sawtooth', 0.03);
      else if (e.t === 'cook') {
        say(S.cook(e.n!), '#fdba74');
        beep(snd(), 500, 200, 'sawtooth', 0.03);
      } else if (e.t === 'build') {
        const [x, y] = tileXY(e.i!);
        floats.push({ x, y: y - 12, text: `+${e.n}`, col: '#fde047', life: 0 });
        for (let k = 0; k < 3; k++) beep(snd(), 200 + k * 60, 60, 'square', 0.04);
        save();
      } else if (e.t === 'sail') {
        for (let k = 0; k < 5; k++) beep(snd(), 392 * 2 ** (k / 4), 220, 'triangle', 0.05);
        haptic(ctx.settings.vibration, [40, 40, 80]);
        save();
      } else if (e.t === 'eat') beep(snd(), 880, 80, 'sine', 0.04);
      else if (e.t === 'craft') {
        beep(snd(), 660, 90, 'triangle', 0.05);
        beep(snd(), 990, 120, 'triangle', 0.04);
        save();
      } else if (e.t === 'catch') {
        floats.push({ x: e.x, y: e.y - 10, text: `+1 ${S.items.crab}`, col: '#fdba74', life: 0 });
        beep(snd(), 1200, 60, 'square', 0.03);
      } else if (e.t === 'dusk') {
        say(S.dusk, '#c4b5fd');
        beep(snd(), 220, 500, 'sine', 0.05);
      } else if (e.t === 'dawn') {
        say(S.dawn, '#fde68a');
        beep(snd(), 523, 300, 'sine', 0.04);
        save();
      } else if (e.t === 'dead') {
        beep(snd(), 110, 800, 'sawtooth', 0.06);
        writeJSON(key(), null);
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

  const hash = (a: number) => {
    let h = Math.imul(a, 374761393);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };

  const drawObj = (c: CanvasRenderingContext2D, o: Obj, x: number, y: number, i: number) => {
    const P = PAL[g.isle]!;
    const sway = rm() ? 0 : Math.sin(time * 1.5 + i) * 1.2;
    switch (o) {
      case 'tree':
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.beginPath();
        c.ellipse(x, y + 9, 11, 4, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#78350f';
        c.fillRect(x - 2.5, y - 2, 5, 11);
        c.fillStyle = P.leaf2;
        c.beginPath();
        c.arc(x + sway, y - 8, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = P.leaf;
        c.beginPath();
        c.arc(x - 3 + sway, y - 11, 7, 0, Math.PI * 2);
        c.arc(x + 4 + sway, y - 9, 6, 0, Math.PI * 2);
        c.fill();
        if (g.isle === 2) {
          c.fillStyle = '#f8fafc';
          c.beginPath();
          c.arc(x - 2 + sway, y - 16, 5, Math.PI, 0);
          c.fill();
        }
        break;
      case 'palm':
        c.strokeStyle = '#a16207';
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(x - 3, y + 9);
        c.quadraticCurveTo(x + 4, y, x + 2 + sway, y - 12);
        c.stroke();
        c.strokeStyle = P.leaf;
        c.lineWidth = 3;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + 0.3;
          c.beginPath();
          c.moveTo(x + 2 + sway, y - 12);
          c.quadraticCurveTo(x + 2 + sway + Math.cos(a) * 8, y - 18 + Math.sin(a) * 4, x + 2 + sway + Math.cos(a) * 13, y - 10 + Math.sin(a) * 7);
          c.stroke();
        }
        c.fillStyle = '#78350f';
        c.beginPath();
        c.arc(x + sway, y - 10, 2.2, 0, Math.PI * 2);
        c.arc(x + 4 + sway, y - 10, 2.2, 0, Math.PI * 2);
        c.fill();
        break;
      case 'rock':
        c.fillStyle = 'rgba(0,0,0,0.2)';
        c.beginPath();
        c.ellipse(x, y + 7, 11, 4, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = g.isle === 1 ? '#44403c' : '#78716c';
        c.beginPath();
        c.moveTo(x - 10, y + 6);
        c.lineTo(x - 7, y - 5);
        c.lineTo(x + 1, y - 9);
        c.lineTo(x + 9, y - 3);
        c.lineTo(x + 10, y + 6);
        c.closePath();
        c.fill();
        c.fillStyle = g.isle === 1 ? '#57534e' : '#a8a29e';
        c.beginPath();
        c.moveTo(x - 6, y - 4);
        c.lineTo(x + 1, y - 8);
        c.lineTo(x + 2, y - 1);
        c.closePath();
        c.fill();
        break;
      case 'bush':
        c.fillStyle = P.leaf;
        c.beginPath();
        c.arc(x - 4, y + 1, 7, 0, Math.PI * 2);
        c.arc(x + 4, y + 1, 7, 0, Math.PI * 2);
        c.arc(x, y - 4, 7, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#e11d48';
        for (const [bx, by] of [
          [-4, -2],
          [3, -5],
          [5, 2],
          [-1, 3],
        ])
          c.fillRect(x + bx! - 1.5, y + by! - 1.5, 3, 3);
        break;
      case 'reeds':
        c.strokeStyle = '#65a30d';
        c.lineWidth = 1.8;
        for (let k = -2; k <= 2; k++) {
          c.beginPath();
          c.moveTo(x + k * 3, y + 8);
          c.quadraticCurveTo(x + k * 3 + sway, y - 2, x + k * 4 + sway * 2, y - 11 + Math.abs(k) * 2);
          c.stroke();
        }
        c.fillStyle = '#92400e';
        c.fillRect(x - 1 + sway * 2, y - 13, 2.5, 5);
        break;
      case 'drift':
        c.save();
        c.translate(x, y + 2);
        c.rotate(((hash(i) % 60) - 30) / 60);
        c.fillStyle = '#a8a29e';
        roundRectPath(c, -10, -3, 20, 6, 3);
        c.fill();
        c.fillStyle = '#78716c';
        c.fillRect(-6, -1, 10, 1.2);
        c.restore();
        break;
      case 'flint':
        c.fillStyle = '#334155';
        c.beginPath();
        c.moveTo(x - 5, y + 4);
        c.lineTo(x - 1, y - 4);
        c.lineTo(x + 4, y + 3);
        c.closePath();
        c.fill();
        c.fillStyle = '#64748b';
        c.beginPath();
        c.moveTo(x + 2, y + 5);
        c.lineTo(x + 6, y - 1);
        c.lineTo(x + 8, y + 5);
        c.closePath();
        c.fill();
        break;
      case 'stump':
        c.fillStyle = '#78350f';
        c.beginPath();
        c.ellipse(x, y + 4, 5, 3, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#d6a35c';
        c.beginPath();
        c.ellipse(x, y + 3, 3.5, 2, 0, 0, Math.PI * 2);
        c.fill();
        break;
      case 'fire': {
        const fuel = g.cells[i]!.fuel;
        c.fillStyle = '#57534e';
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2;
          c.beginPath();
          c.arc(x + Math.cos(a) * 8, y + 3 + Math.sin(a) * 4, 2.8, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#78350f';
        c.fillRect(x - 6, y + 1, 12, 3);
        if (fuel > 0) {
          const f = Math.min(1, fuel / 60);
          for (let k = 0; k < 3; k++) {
            const fl = (8 + f * 8) * (rm() ? 1 : 0.8 + 0.3 * Math.sin(time * 12 + k * 2));
            c.fillStyle = ['#ef4444', '#f97316', '#fde047'][k]!;
            c.beginPath();
            c.moveTo(x - 5 + k * 2, y + 2);
            c.quadraticCurveTo(x, y - fl - k * 2, x + 5 - k * 2, y + 2);
            c.fill();
          }
          if (!rm() && Math.random() < 0.2) sparks.push({ x: x + (Math.random() - 0.5) * 6, y: y - 6, vx: (Math.random() - 0.5) * 20, vy: -40, life: 0, col: '#fde047' });
        }
        break;
      }
      case 'raft': {
        const prog = (g.raft.wood + g.raft.rope + g.raft.stone) / (raftNeed(g, 'wood') + raftNeed(g, 'rope') + raftNeed(g, 'stone'));
        c.fillStyle = 'rgba(253,224,71,0.25)';
        c.strokeStyle = 'rgba(253,224,71,0.8)';
        c.lineWidth = 1.5;
        c.setLineDash([3, 3]);
        roundRectPath(c, x - 12, y - 10, 24, 20, 4);
        c.fill();
        c.stroke();
        c.setLineDash([]);
        const logs = Math.round(prog * 6);
        for (let k = 0; k < logs; k++) {
          c.fillStyle = k % 2 ? '#92400e' : '#a16207';
          c.fillRect(x - 11 + k * 3.7, y - 9, 3.4, 18);
        }
        if (prog > 0.6) {
          c.strokeStyle = '#78350f';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x, y - 22);
          c.stroke();
        }
        if (prog > 0.85) {
          c.fillStyle = '#f5f5f4';
          c.beginPath();
          c.moveTo(x + 1, y - 21);
          c.lineTo(x + 12, y - 8);
          c.lineTo(x + 1, y - 6);
          c.fill();
        }
        break;
      }
    }
  };

  const drawPlayer = (c: CanvasRenderingContext2D, x: number, y: number) => {
    const moving = g.path.length > 0;
    const bob = moving && !rm() ? Math.abs(Math.sin(time * 12)) * 2 : 0;
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath();
    c.ellipse(x, y + 9, 7, 3, 0, 0, Math.PI * 2);
    c.fill();
    // Legs.
    c.fillStyle = '#1e3a8a';
    const sw = moving && !rm() ? Math.sin(time * 12) * 2 : 0;
    c.fillRect(x - 4 + sw, y + 2 - bob, 3, 7);
    c.fillRect(x + 1 - sw, y + 2 - bob, 3, 7);
    // Shirt.
    c.fillStyle = '#ef4444';
    roundRectPath(c, x - 6, y - 7 - bob, 12, 11, 3);
    c.fill();
    // Head + hat.
    c.fillStyle = '#fcd9b6';
    c.beginPath();
    c.arc(x, y - 11 - bob, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#eab308';
    c.beginPath();
    c.ellipse(x, y - 14 - bob, 8, 2.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(x - 4, y - 19 - bob, 8, 5);
    // Tool swing while working.
    if (g.act > 0) {
      const a = Math.sin(time * 14) * 0.8 - 0.4;
      c.save();
      c.translate(x + face * 6, y - 4 - bob);
      c.rotate(a * face);
      c.strokeStyle = '#78350f';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(face * 9, -6);
      c.stroke();
      c.fillStyle = '#64748b';
      c.fillRect(face * 8 - 2, -9, 4, 5);
      c.restore();
    }
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    const P = PAL[g.isle]!;
    const cx = Math.round(cam.x);
    const cy = Math.round(cam.y);
    // Sea.
    c.fillStyle = P.water;
    c.fillRect(0, 0, W, H);
    // Tiles.
    const c0 = Math.max(0, Math.floor(cx / T) - 1);
    const c1 = Math.min(N - 1, Math.floor((cx + W) / T) + 1);
    const r0 = Math.max(0, Math.floor(cy / T) - 1);
    const r1 = Math.min(N - 1, Math.floor((cy + H) / T) + 1);
    for (let r = r0; r <= r1; r++)
      for (let col = c0; col <= c1; col++) {
        const i = idx(col, r);
        const cell = g.cells[i]!;
        const x = col * T - cx;
        const y = r * T - cy;
        const h = hash(i);
        if (cell.g === 'water') {
          const nearLand = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dc, dr]) => inside(col + dc!, r + dr!) && g.cells[idx(col + dc!, r + dr!)]!.g !== 'water');
          if (nearLand) {
            c.fillStyle = P.shallow;
            c.fillRect(x, y, T + 0.5, T + 0.5);
          }
          if (h % 5 === 0) {
            c.strokeStyle = 'rgba(255,255,255,0.35)';
            c.lineWidth = 1.2;
            const wy = y + 12 + Math.sin(time * 1.5 + col) * 2;
            c.beginPath();
            c.moveTo(x + 4, wy);
            c.quadraticCurveTo(x + 9, wy - 3, x + 14, wy);
            c.stroke();
          }
          continue;
        }
        c.fillStyle = cell.g === 'sand' ? (h % 3 ? P.sand : P.sand2) : h % 3 ? P.grass : P.grass2;
        c.fillRect(x, y, T + 0.5, T + 0.5);
        if (cell.g === 'grass' && h % 4 === 1) {
          c.strokeStyle = P.grass2;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x + 6 + (h % 10), y + 16);
          c.lineTo(x + 7 + (h % 10), y + 11);
          c.moveTo(x + 9 + (h % 10), y + 16);
          c.lineTo(x + 10 + (h % 10), y + 12);
          c.stroke();
        }
      }
    // Foam along the shore.
    c.strokeStyle = 'rgba(255,255,255,0.6)';
    c.lineWidth = 2;
    for (let r = r0; r <= r1; r++)
      for (let col = c0; col <= c1; col++) {
        const cell = g.cells[idx(col, r)]!;
        if (cell.g !== 'sand') continue;
        const x = col * T - cx;
        const y = r * T - cy;
        const wob = rm() ? 0 : Math.sin(time * 2 + col + r) * 1.5;
        if (inside(col, r + 1) && g.cells[idx(col, r + 1)]!.g === 'water') {
          c.beginPath();
          c.moveTo(x, y + T + wob);
          c.lineTo(x + T, y + T + wob);
          c.stroke();
        }
        if (inside(col, r - 1) && g.cells[idx(col, r - 1)]!.g === 'water') {
          c.beginPath();
          c.moveTo(x, y - wob);
          c.lineTo(x + T, y - wob);
          c.stroke();
        }
      }
    if (marker) {
      c.strokeStyle = `rgba(255,255,255,${1 - marker.life})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(marker.x - cx, marker.y - cy, 6 + marker.life * 8, 0, Math.PI * 2);
      c.stroke();
    }
    // Objects, crabs and the player, sorted by row.
    for (let r = r0; r <= r1; r++) {
      for (let col = c0; col <= c1; col++) {
        const i = idx(col, r);
        const o = g.cells[i]!.o;
        if (o) drawObj(c, o, col * T + T / 2 - cx, r * T + T / 2 - cy, i);
      }
      for (const cr of g.crabs) {
        if (Math.floor(cr.y / T) !== r) continue;
        const x = cr.x - cx;
        const y = cr.y - cy;
        c.fillStyle = '#f97316';
        c.beginPath();
        c.ellipse(x, y, 5, 3.5, 0, 0, Math.PI * 2);
        c.fill();
        const pinch = rm() ? 0 : Math.sin(time * 10 + cr.x) * 1;
        c.fillStyle = '#ea580c';
        c.beginPath();
        c.arc(x - 6, y - 3 - pinch, 2, 0, Math.PI * 2);
        c.arc(x + 6, y - 3 + pinch, 2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#111';
        c.fillRect(x - 2, y - 3, 1.2, 1.2);
        c.fillRect(x + 1, y - 3, 1.2, 1.2);
      }
      if (Math.floor(g.y / T) === r) drawPlayer(c, g.x - cx, g.y - cy);
    }
    for (const p of sparks) {
      c.globalAlpha = Math.max(0, 1 - p.life);
      c.fillStyle = p.col;
      c.fillRect(p.x - cx - 1.5, p.y - cy - 1.5, 3, 3);
    }
    c.globalAlpha = 1;
    // Day and night light.
    const C = CLIMATE[g.isle]!;
    const tc = g.t % cycle(g);
    let dk = 0;
    if (tc > C.day - 10 && tc < C.day) dk = (tc - (C.day - 10)) / 10;
    else if (tc >= C.day) dk = Math.min(1, (cycle(g) - tc) / 8, 1);
    if (dk > 0) {
      if (!dark) {
        dark = document.createElement('canvas');
        dark.width = W;
        dark.height = H;
      }
      const d = dark.getContext('2d');
      if (d) {
        d.globalCompositeOperation = 'source-over';
        d.clearRect(0, 0, W, H);
        d.fillStyle = `rgba(8,12,40,${0.82 * dk})`;
        d.fillRect(0, 0, W, H);
        d.globalCompositeOperation = 'destination-out';
        const hole = (x: number, y: number, r: number, a: number) => {
          const gr = d.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, `rgba(0,0,0,${a})`);
          gr.addColorStop(1, 'rgba(0,0,0,0)');
          d.fillStyle = gr;
          d.beginPath();
          d.arc(x, y, r, 0, Math.PI * 2);
          d.fill();
        };
        hole(g.x - cx, g.y - cy, 46, 0.6);
        g.cells.forEach((cell, i) => {
          if (cell.o !== 'fire' || cell.fuel <= 0) return;
          const [fx, fy] = tileXY(i);
          hole(fx - cx, fy - cy, (78 + Math.sin(time * 9) * 3) * Math.min(1, 0.5 + cell.fuel / 60), 1);
        });
        c.drawImage(dark, 0, 0, W, H);
      }
      if (isNight(g) && !warmAt(g, g.x, g.y)) {
        c.strokeStyle = `rgba(147,197,253,${0.4 + 0.2 * Math.sin(time * 6)})`;
        c.lineWidth = 8;
        c.strokeRect(4, 4, W - 8, H - 8);
      }
    }
    for (const f of floats) {
      c.globalAlpha = Math.max(0, 1 - f.life);
      c.font = '800 12px system-ui, sans-serif';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(0,0,0,0.6)';
      c.textAlign = 'center';
      c.strokeText(f.text, f.x - cx, f.y - cy - f.life * 22);
      text(c, f.text, f.x - cx, f.y - cy - f.life * 22, '800 12px system-ui, sans-serif', f.col, 'center');
    }
    c.globalAlpha = 1;
    // HUD.
    c.fillStyle = 'rgba(15,23,42,0.8)';
    c.fillRect(0, 0, W, TOP);
    text(c, `${S.isles[g.isle]} · ${isNight(g) ? S.night : S.day(g.day)}`, 10, 14, '800 12px Georgia, serif', isNight(g) ? '#c4b5fd' : '#fde68a', 'left', 200);
    const bar = (x: number, y: number, w: number, f: number, col: string, label: string) => {
      c.fillStyle = 'rgba(0,0,0,0.5)';
      roundRectPath(c, x, y, w, 12, 6);
      c.fill();
      c.fillStyle = col;
      roundRectPath(c, x, y, Math.max(10, w * f), 12, 6);
      c.fill();
      text(c, label, x + w / 2, y + 6.5, '800 9px system-ui, sans-serif', '#fff', 'center');
    };
    bar(10, 26, 100, g.hp / 100, g.hp < 30 ? '#ef4444' : '#22c55e', `♥ ${Math.ceil(g.hp)}`);
    bar(116, 26, 100, g.food / 100, g.food < 25 ? '#f97316' : '#eab308', `🍖 ${Math.ceil(g.food)}`);
    // Raft progress.
    text(c, S.raft, W - 10, 12, '800 10px system-ui, sans-serif', '#fde047', 'right');
    (['wood', 'rope', 'stone'] as const).forEach((k, i) => {
      const done = g.raft[k] >= raftNeed(g, k);
      text(c, `${S.items[k]} ${g.raft[k]}/${raftNeed(g, k)}`, W - 10, 24 + i * 10, '700 9px system-ui, sans-serif', done ? '#86efac' : '#e2e8f0', 'right');
    });
    // Sun / moon clock.
    const frac = tc / cycle(g);
    c.fillStyle = isNight(g) ? '#e0e7ff' : '#fde047';
    c.beginPath();
    c.arc(236 + Math.cos(Math.PI + frac * Math.PI * 2) * 8, 32 + Math.sin(Math.PI + frac * Math.PI * 2) * 8, 4, 0, Math.PI * 2);
    c.fill();
    if (toast) {
      c.globalAlpha = Math.min(1, 3 - toast.life);
      c.fillStyle = 'rgba(15,23,42,0.75)';
      roundRectPath(c, 20, TOP + 8, W - 40, 28, 10);
      c.fill();
      text(c, toast.text, W / 2, TOP + 22, '800 12px system-ui, sans-serif', toast.col, 'center', W - 50);
      c.globalAlpha = 1;
    } else if (g.day === 1 && g.isle === 0 && g.t < 30) {
      c.fillStyle = 'rgba(15,23,42,0.7)';
      roundRectPath(c, 12, TOP + 8, W - 24, 34, 10);
      c.fill();
      text(c, S.hint, W / 2, TOP + 25, '700 10px system-ui, sans-serif', '#f8fafc', 'center', W - 32);
    }
    // Inventory bar.
    c.fillStyle = 'rgba(15,23,42,0.9)';
    c.fillRect(0, BAR, W, H - BAR);
    const shown: Item[] = ['wood', 'stone', 'flint', 'fiber', 'rope', 'berry', 'coconut', 'crab', 'cooked'];
    shown.forEach((k, i) => {
      const x = 8 + (i % 5) * 46;
      const y = BAR + 8 + Math.floor(i / 5) * 34;
      c.fillStyle = 'rgba(255,255,255,0.06)';
      roundRectPath(c, x, y, 42, 30, 7);
      c.fill();
      c.globalAlpha = g.inv[k] ? 1 : 0.45;
      text(c, ICON[k], x + 12, y + 16, '14px system-ui, sans-serif', ITEM_COL[k], 'center');
      c.globalAlpha = 1;
      text(c, `${g.inv[k]}`, x + 36, y + 16, '800 12px system-ui, sans-serif', g.inv[k] ? '#f8fafc' : '#64748b', 'right');
    });
    // Tool badges.
    (['axe', 'pick', 'spear'] as const).forEach((t, i) => {
      c.globalAlpha = g.tools[t] ? 1 : 0.2;
      text(c, ['🪓', '⛏', '🔱'][i]!, 204 + i * 16, BAR + 57, '12px system-ui, sans-serif', '#fff', 'center');
      c.globalAlpha = 1;
    });
    const btn = (x: number, y: number, w: number, h: number, label: string, col: string, on: () => void) => {
      c.fillStyle = col;
      roundRectPath(c, x, y, w, h, 10);
      c.fill();
      if (kb && hits.length === focus) {
        c.strokeStyle = '#fff';
        c.lineWidth = 3;
        c.stroke();
      }
      text(c, label, x + w / 2, y + h / 2, '900 14px system-ui, sans-serif', '#fff', 'center', w - 6);
      hits.push({ x, y, w, h, on });
    };
    if (g.phase === 'play' && !menu) {
      btn(W - 112, BAR + 8, 104, 34, S.craft, '#2563eb', () => {
        menu = true;
        focus = 0;
      });
      btn(W - 112, BAR + 46, 104, 30, S.eat, '#b45309', () => handle(eat(g)));
    }
    if (menu) {
      c.fillStyle = 'rgba(2,6,23,0.85)';
      c.fillRect(0, 0, W, H);
      text(c, S.craft, W / 2, 110, '900 22px Georgia, serif', '#93c5fd', 'center');
      RECIPES.forEach((r, i) => {
        const y = 140 + i * 70;
        const made = r.id !== 'rope' && r.id !== 'fire' && g.tools[r.id];
        const ok = canCraft(g, r);
        c.fillStyle = ok ? 'rgba(30,58,138,0.95)' : 'rgba(30,41,59,0.9)';
        roundRectPath(c, 20, y, W - 40, 62, 12);
        c.fill();
        if (kb && hits.length === focus) {
          c.strokeStyle = '#fff';
          c.lineWidth = 3;
          c.stroke();
        }
        const [name, desc] = S.recipes[r.id]!;
        text(c, name, 34, y + 18, '800 14px system-ui, sans-serif', made ? '#86efac' : '#f8fafc', 'left', 170);
        text(c, made ? S.have : desc, 34, y + 40, '600 10px system-ui, sans-serif', '#94a3b8', 'left', 190);
        let nx = W - 34;
        for (const [k, n] of Object.entries(r.needs).reverse()) {
          const enough = g.inv[k as Item] >= (n ?? 0);
          text(c, `${n}`, nx, y + 31, '900 13px system-ui, sans-serif', enough ? '#fde047' : '#f87171', 'right');
          text(c, ICON[k as Item], nx - 22, y + 31, '15px system-ui, sans-serif', ITEM_COL[k as Item], 'center');
          nx -= 46;
        }
        hits.push({
          x: 20,
          y,
          w: W - 40,
          h: 62,
          off: !ok,
          on: () => {
            const ev: Ev[] = [];
            if (craft(g, r.id, ev)) {
              handle(ev);
              if (r.id === 'fire') menu = false;
            }
          },
        });
      });
      btn(100, 500, W - 200, 44, S.close, '#475569', () => (menu = false));
    }
    if (g.phase !== 'play') {
      hits = [];
      c.fillStyle = 'rgba(2,6,23,0.8)';
      c.fillRect(0, 0, W, H);
      const title = g.phase === 'sailed' ? S.sailed : g.phase === 'won' ? S.won : S.dead;
      text(c, title, W / 2, 250, '900 26px Georgia, serif', g.phase === 'dead' ? '#fca5a5' : '#fde047', 'center', W - 24);
      if (g.phase === 'sailed') text(c, S.sailedSub, W / 2, 284, '700 12px system-ui, sans-serif', '#cbd5e1', 'center', W - 30);
      text(c, S.total(totalScore(g)), W / 2, 314, '800 15px system-ui, sans-serif', '#e2e8f0', 'center');
      const last = g.phase !== 'sailed' || g.isle >= ISLES - 1;
      btn(60, 350, W - 120, 54, last ? S.finish : S.next, '#2563eb', () => {
        if (last) {
          if (g.phase === 'sailed') g.phase = 'won';
          finish();
        } else {
          g = sailOn(g);
          menu = false;
          snapCam();
          save();
          ctx.onStage?.(g.isle + 1, g);
        }
      });
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    if (g.phase === 'won') ctx.onStage?.(1);
    ctx.onShareText?.(S.share(g.isle + 1, g.days, totalScore(g), g.phase === 'won'));
    loop.stop();
    render();
    ctx.onGameOver(totalScore(g));
  };

  const snapCam = () => {
    cam = { x: Math.max(0, Math.min(N * T - W, g.x - W / 2)), y: Math.max(-TOP, Math.min(N * T - BAR, g.y - H / 2)) };
  };

  const update = (dt: number) => {
    time += dt;
    if (!menu) {
      const px = g.x;
      handle(step(g, Math.min(dt, 1 / 30)));
      if (g.x !== px) face = g.x > px ? 1 : -1;
    }
    warnT -= dt;
    if (g.phase === 'play' && warnT <= 0) {
      if (isNight(g) && !warmAt(g, g.x, g.y) && g.hp < 70) {
        say(S.cold, '#93c5fd');
        warnT = 8;
      } else if (g.food <= 0) {
        say(S.hungry, '#fdba74');
        warnT = 8;
      }
    }
    for (const f of floats) f.life += dt * 0.9;
    floats = floats.filter((f) => f.life < 1);
    for (const p of sparks) {
      p.life += dt * 1.4;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 200 * dt;
    }
    sparks = sparks.filter((p) => p.life < 1);
    if (sparks.length > 80) sparks.splice(0, sparks.length - 80);
    if (marker) {
      marker.life += dt * 2;
      if (marker.life >= 1) marker = null;
    }
    if (toast) {
      toast.life += dt;
      if (toast.life > 3) toast = null;
    }
    const tx = Math.max(0, Math.min(N * T - W, g.x - W / 2));
    const ty = Math.max(-TOP, Math.min(N * T - BAR, g.y - H / 2));
    const k = 1 - Math.exp(-dt * 5);
    cam = { x: cam.x + (tx - cam.x) * k, y: cam.y + (ty - cam.y) * k };
    saveT += dt;
    if (saveT > 10 && g.phase === 'play') {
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
    const saved = restored.has(k) ? null : readJSON<Isle | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.cells) && saved.cells.length === N * N && (saved.phase === 'play' || saved.phase === 'sailed')) {
      g = saved;
      ctx.onContinue?.(g.isle + 1);
    } else {
      const snap = ctx.stage?.().data as Isle | null | undefined;
      g = snap && Array.isArray(snap.cells) && snap.cells.length === N * N && snap.phase === 'play' ? snap : createIsle(Date.now() | 0, diff(), 0);
      writeJSON(k, null);
    }
    menu = false;
    floats = [];
    sparks = [];
    toast = null;
    ended = false;
    lastStatus = '';
    snapCam();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __isle: () => g });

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
        if (a.phase !== 'down') return;
        kb = false;
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        if (menu || g.phase !== 'play' || a.y < TOP || a.y > BAR) return;
        const wx = a.x + cam.x;
        const wy = a.y + cam.y;
        const t = tileOf(wx, wy);
        if (walkTo(g, t)) {
          marker = { x: (t % N) * T + T / 2, y: Math.floor(t / N) * T + T / 2, life: 0 };
          beep(snd(), 440, 25, 'sine', 0.015);
        }
        return;
      }
      kb = true;
      if (menu || g.phase !== 'play') {
        if (a.type === 'direction' && a.pressed) {
          const n = Math.max(1, hits.length);
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
        } else if (a.type === 'primary') {
          const h = hits[Math.min(focus, hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.dir]!;
        if (d[0]) face = d[0];
        stepDir(g, d[0]!, d[1]!);
      } else if (a.type === 'primary') {
        // Act on the nearest object next to you.
        const c = Math.floor(g.x / T);
        const r = Math.floor(g.y / T);
        for (const [dc, dr] of [
          [face, 0],
          [0, 1],
          [0, -1],
          [-face, 0],
          [1, 1],
          [-1, 1],
          [1, -1],
          [-1, -1],
        ] as const) {
          if (!inside(c + dc, r + dr)) continue;
          const j = idx(c + dc, r + dr);
          if (g.cells[j]!.o && g.cells[j]!.o !== 'stump') {
            walkTo(g, j);
            break;
          }
        }
      } else if (a.type === 'key') {
        if (a.key === 'q') {
          menu = true;
          focus = 0;
        } else handle(eat(g));
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
