import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  aiStep,
  COLS,
  createIsle,
  endTurn,
  idx,
  income,
  LEVELS,
  owned,
  recruit,
  ROWS,
  score,
  targets,
  tower,
  TOWER_COST,
  UNIT_COST,
  moveUnit,
  type Ev,
  type Isle,
  type Target,
} from './logic';

export const W = 360;
export const H = 640;
const R = 21;
const HW = Math.sqrt(3) * R;
const OX = (W - HW * (COLS + 0.5)) / 2 + HW / 2;
const OY = 78;
const PANEL = 500;
const COL: [string, string, string][] = [
  ['#3b82f6', '#93c5fd', '#1e3a8a'],
  ['#ef4444', '#fca5a5', '#7f1d1d'],
  ['#f59e0b', '#fcd34d', '#78350f'],
  ['#a855f7', '#d8b4fe', '#581c87'],
];

const center = (i: number): [number, number] => {
  const c = i % COLS;
  const r = (i - c) / COLS;
  return [OX + c * HW + (r & 1 ? HW / 2 : 0), OY + r * R * 1.5];
};

// For each hex, the neighbour across each of its six edges (or -1 off the map).
const EDGE: number[][] = Array.from({ length: COLS * ROWS }, (_, i) => {
  const [x, y] = center(i);
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k + Math.PI / 3;
    const mx = x + Math.cos(a) * HW;
    const my = y + Math.sin(a) * HW;
    for (let j = 0; j < COLS * ROWS; j++) {
      const [jx, jy] = center(j);
      if ((jx - mx) ** 2 + (jy - my) ** 2 < 4) return j;
    }
    return -1;
  });
});

interface Save {
  g: Isle;
  total: number;
}

export default function createCrownfall(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `crownfall:save:${diff()}`;
  let g: Isle = createIsle(Date.now() | 0, diff(), 0);
  let total = 0;
  const restored = new Set<string>();
  let sel = -1;
  let opts: Target[] = [];
  let mode: 'select' | 'recruit' | 'tower' = 'select';
  let aiT = 0;
  let time = 0;
  let anim: { from: number; to: number; t: number; str: number; f: number } | null = null;
  let puffs: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let cursor = idx(4, 6);
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let btns: { x: number; y: number; w: number; h: number; id: string; on: () => void }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended ? null : ({ g, total } satisfies Save));
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(total + score(g));
    const st = S.status(g.level + 1, g.round);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if ((e.t === 'move' || e.t === 'merge' || e.t === 'attack') && e.from !== undefined && e.to !== undefined) {
        anim = { from: e.from, to: e.to, t: 0, str: g.hexes[e.to]!.unit, f: e.f ?? 0 };
        if (e.t === 'attack') {
          const [x, y] = center(e.to);
          for (let k = 0; k < (rm() ? 4 : 14); k++) {
            const a = Math.random() * Math.PI * 2;
            puffs.push({ x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 20, life: 0, col: k % 2 ? '#e5e7eb' : COL[e.f ?? 0]![1]! });
          }
          beep(snd(), 180 + Math.random() * 60, 110, 'sawtooth', 0.05);
          beep(snd(), 900, 40, 'square', 0.03);
          if (e.who === 0) haptic(ctx.settings.vibration, 40);
        } else beep(snd(), 520, 40, 'triangle', 0.03);
      } else if (e.t === 'recruit' || e.t === 'tower') beep(snd(), e.t === 'tower' ? 300 : 700, 90, 'triangle', 0.04);
      else if (e.t === 'fall') {
        say(S.fallen(S.houses[e.f ?? 1]!), COL[e.f ?? 1]![1]);
        for (let k = 0; k < 3; k++) beep(snd(), 200 - k * 40, 260, 'sawtooth', 0.05);
      } else if (e.t === 'starve' && e.f === 0) say(S.starve, '#fca5a5');
      else if (e.t === 'won') {
        for (let k = 0; k < 5; k++) beep(snd(), 523 * 2 ** (k / 4), 200, 'triangle', 0.05);
        haptic(ctx.settings.vibration, [40, 40, 90]);
      } else if (e.t === 'lost') beep(snd(), 110, 800, 'sawtooth', 0.06);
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

  const hexPath = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (k) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.closePath();
  };

  const soldier = (c: CanvasRenderingContext2D, x: number, y: number, str: number, f: number, dim: boolean) => {
    const [main, light, dark] = COL[f]!;
    c.globalAlpha = dim ? 0.6 : 1;
    const bob = dim || rm() ? 0 : Math.sin(time * 4 + x) * 1.2;
    y -= bob;
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.beginPath();
    c.ellipse(x, y + 10 + bob, 8, 3, 0, 0, Math.PI * 2);
    c.fill();
    // Weapon behind.
    c.strokeStyle = str >= 3 ? '#e5e7eb' : '#92400e';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + 7, y + 8);
    c.lineTo(x + 7, y - 12 - (str === 2 ? 3 : 0));
    c.stroke();
    if (str === 1) {
      c.beginPath();
      c.moveTo(x + 5, y - 12);
      c.lineTo(x + 5, y - 8);
      c.moveTo(x + 9, y - 12);
      c.lineTo(x + 9, y - 8);
      c.stroke();
    } else if (str === 2) {
      c.fillStyle = '#e5e7eb';
      c.beginPath();
      c.moveTo(x + 7, y - 18);
      c.lineTo(x + 9.5, y - 13);
      c.lineTo(x + 4.5, y - 13);
      c.fill();
    }
    // Body and head.
    c.fillStyle = main;
    roundRectPath(c, x - 6, y - 4, 12, 13, 4);
    c.fill();
    c.fillStyle = '#fde68a';
    c.beginPath();
    c.arc(x, y - 8, 4.5, 0, Math.PI * 2);
    c.fill();
    if (str >= 2) {
      c.fillStyle = str >= 3 ? '#cbd5e1' : '#78716c';
      c.beginPath();
      c.arc(x, y - 9.5, 4.8, Math.PI, 0);
      c.fill();
    }
    if (str >= 3) {
      c.fillStyle = light;
      c.strokeStyle = dark;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x - 9, y - 3);
      c.lineTo(x - 3, y - 3);
      c.lineTo(x - 3, y + 4);
      c.lineTo(x - 6, y + 8);
      c.lineTo(x - 9, y + 4);
      c.closePath();
      c.fill();
      c.stroke();
    }
    if (str === 4) {
      c.fillStyle = '#facc15';
      c.beginPath();
      c.moveTo(x - 4, y - 13);
      c.lineTo(x - 4, y - 17);
      c.lineTo(x - 2, y - 15);
      c.lineTo(x, y - 18);
      c.lineTo(x + 2, y - 15);
      c.lineTo(x + 4, y - 17);
      c.lineTo(x + 4, y - 13);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  const castle = (c: CanvasRenderingContext2D, x: number, y: number, f: number, cap: boolean) => {
    const [main] = COL[f] ?? ['#94a3b8'];
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath();
    c.ellipse(x, y + 10, 10, 3.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#d6d3d1';
    if (cap) {
      c.fillRect(x - 10, y - 4, 20, 13);
      c.fillRect(x - 4, y - 12, 8, 21);
      for (const bx of [-10, -4, 2, 8]) c.fillRect(x + bx, y - 7, 2.5, 3);
      c.fillStyle = '#44403c';
      c.fillRect(x - 2, y + 3, 4, 6);
      c.strokeStyle = '#57534e';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, y - 12);
      c.lineTo(x, y - 22);
      c.stroke();
      c.fillStyle = main!;
      const wave = rm() ? 0 : Math.sin(time * 5 + x) * 1.5;
      c.beginPath();
      c.moveTo(x, y - 22);
      c.lineTo(x + 9, y - 19 + wave);
      c.lineTo(x, y - 16);
      c.fill();
    } else {
      c.fillRect(x - 6, y - 10, 12, 19);
      c.fillStyle = '#a8a29e';
      for (const bx of [-6, -1, 4]) c.fillRect(x + bx, y - 13, 2.5, 3);
      c.fillStyle = '#44403c';
      c.fillRect(x - 1.5, y - 5, 3, 4);
    }
  };

  const layoutPanel = () => {
    btns = [];
    if (g.phase !== 'play') {
      btns.push({ x: 50, y: 320, w: W - 100, h: 52, id: 'go', on: () => (g.phase === 'won' && g.level < LEVELS - 1 ? nextIsle() : g.phase === 'won' ? finish() : retry()) });
      if (g.phase === 'lost') btns.push({ x: 90, y: 386, w: W - 180, h: 42, id: 'fin', on: () => finish() });
      return;
    }
    if (g.turn !== 0) return;
    btns.push({ x: 8, y: PANEL + 72, w: 110, h: 54, id: 'recruit', on: () => setMode('recruit') });
    btns.push({ x: 124, y: PANEL + 72, w: 110, h: 54, id: 'tower', on: () => setMode('tower') });
    btns.push({ x: 240, y: PANEL + 72, w: 112, h: 54, id: 'end', on: () => playerEnd() });
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    layoutPanel();
    // Sea.
    const sea = c.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#0e7490');
    sea.addColorStop(1, '#164e63');
    c.fillStyle = sea;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(165,243,252,0.18)';
    c.lineWidth = 1.5;
    for (let k = 0; k < 14; k++) {
      const y = 70 + k * 32;
      const x = ((k * 71 + time * 10) % (W + 60)) - 30;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 8, y - 4, x + 16, y);
      c.stroke();
    }
    const showOpts = new Map(opts.map((o) => [o.to, o.kind]));
    const hexes = g.hexes;
    // Cliff sides first, then tops.
    for (let i = 0; i < hexes.length; i++) {
      if (!hexes[i]!.land) continue;
      const [x, y] = center(i);
      c.fillStyle = '#57534e';
      hexPath(c, x, y + 5, R);
      c.fill();
    }
    for (let i = 0; i < hexes.length; i++) {
      const h = hexes[i]!;
      if (!h.land) continue;
      const [x, y] = center(i);
      const top = h.owner >= 0 ? COL[h.owner]![1]! : '#bbd18f';
      c.fillStyle = top;
      hexPath(c, x, y, R);
      c.fill();
      if (h.owner < 0) {
        c.fillStyle = '#a3be72';
        c.beginPath();
        c.arc(x - 6, y + 4, 2, 0, Math.PI * 2);
        c.arc(x + 5, y - 5, 1.5, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = 'rgba(0,0,0,0.12)';
      c.lineWidth = 1;
      hexPath(c, x, y, R);
      c.stroke();
    }
    // Borders between owners.
    c.lineWidth = 2.5;
    for (let i = 0; i < hexes.length; i++) {
      const h = hexes[i]!;
      if (!h.land || h.owner < 0) continue;
      const [x, y] = center(i);
      c.strokeStyle = COL[h.owner]![2]!;
      for (let k = 0; k < 6; k++) {
        const a0 = (Math.PI / 3) * k + Math.PI / 6;
        const a1 = a0 + Math.PI / 3;
        const nb = EDGE[i]![k]!;
        if (nb < 0 || hexes[nb]!.owner !== h.owner || !hexes[nb]!.land) {
          c.beginPath();
          c.moveTo(x + Math.cos(a0) * (R - 1), y + Math.sin(a0) * (R - 1));
          c.lineTo(x + Math.cos(a1) * (R - 1), y + Math.sin(a1) * (R - 1));
          c.stroke();
        }
      }
    }
    // Highlights.
    for (const [i, kind] of showOpts) {
      const [x, y] = center(i);
      if (kind === 'attack') {
        c.fillStyle = 'rgba(239,68,68,0.35)';
        hexPath(c, x, y, R - 2);
        c.fill();
        c.strokeStyle = '#fef2f2';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x - 5, y - 5);
        c.lineTo(x + 5, y + 5);
        c.moveTo(x + 5, y - 5);
        c.lineTo(x - 5, y + 5);
        c.stroke();
      } else {
        c.fillStyle = kind === 'merge' ? 'rgba(250,204,21,0.5)' : 'rgba(255,255,255,0.55)';
        c.beginPath();
        c.arc(x, y + 6, kind === 'merge' ? 5 : 3.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (sel >= 0) {
      const [x, y] = center(sel);
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      hexPath(c, x, y, R - 2);
      c.stroke();
    }
    if (kb && g.phase === 'play') {
      const [x, y] = center(cursor);
      c.strokeStyle = '#fde047';
      c.lineWidth = 2.5;
      hexPath(c, x, y, R - 1);
      c.stroke();
    }
    // Buildings and units, top to bottom.
    for (let i = 0; i < hexes.length; i++) {
      const h = hexes[i]!;
      if (!h.land) continue;
      const [x, y] = center(i);
      if (h.build !== 'none') castle(c, x, y, h.owner, h.build === 'capital');
      if (h.unit && !(anim && anim.to === i && anim.t < 1)) soldier(c, x, y, h.unit, h.owner, h.moved);
    }
    if (anim && anim.t < 1) {
      const [ax, ay] = center(anim.from);
      const [bx, by] = center(anim.to);
      const k = Math.min(1, anim.t);
      const e = k * k * (3 - 2 * k);
      soldier(c, ax + (bx - ax) * e, ay + (by - ay) * e - Math.sin(e * Math.PI) * 10, anim.str, anim.f, false);
    }
    for (const p of puffs) {
      c.globalAlpha = Math.max(0, 1 - p.life * 1.6);
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, 3 + p.life * 6, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    // HUD.
    c.fillStyle = 'rgba(15,23,42,0.85)';
    c.fillRect(0, 0, W, 46);
    text(c, S.isle(g.level + 1, S.isles[g.level]!), 10, 15, '800 13px Georgia, serif', '#fde68a', 'left', 230);
    text(c, S.round(g.round), W - 10, 15, '800 12px system-ui, sans-serif', '#e2e8f0', 'right');
    let hx = 10;
    for (let f = 0; f < g.n; f++) {
      const alive = g.alive[f];
      c.globalAlpha = alive ? 1 : 0.35;
      c.fillStyle = COL[f]![0]!;
      roundRectPath(c, hx, 26, 10, 12, 3);
      c.fill();
      text(c, `${owned(g, f)}`, hx + 14, 33, '800 11px system-ui, sans-serif', g.turn === f ? '#fff' : '#94a3b8', 'left');
      c.globalAlpha = 1;
      hx += 46;
    }
    // Panel.
    c.fillStyle = 'rgba(15,23,42,0.92)';
    c.fillRect(0, PANEL, W, H - PANEL);
    text(c, S.gold(g.gold[0]!, income(g, 0)), 12, PANEL + 18, '900 15px system-ui, sans-serif', '#fde047', 'left', W - 24);
    let hint: string;
    if (g.turn !== 0) hint = S.thinking(S.houses[g.turn]!);
    else if (toast) hint = toast.text;
    else if (mode === 'recruit') hint = S.hintRecruit;
    else if (mode === 'tower') hint = S.hintTower;
    else if (sel >= 0) hint = S.hintUnit(S.ranks[hexes[sel]!.unit]!, hexes[sel]!.unit);
    else hint = S.hintSelect;
    text(c, hint, 12, PANEL + 46, '700 11px system-ui, sans-serif', toast && g.turn === 0 ? toast.col : g.turn !== 0 ? COL[g.turn]![1]! : '#cbd5e1', 'left', W - 24);
    for (const b of btns) {
      if (b.id === 'go' || b.id === 'fin') continue;
      const active = mode === b.id;
      const poor = (b.id === 'recruit' && g.gold[0]! < UNIT_COST) || (b.id === 'tower' && g.gold[0]! < TOWER_COST);
      c.fillStyle = b.id === 'end' ? '#b45309' : active ? '#2563eb' : '#1e293b';
      roundRectPath(c, b.x, b.y, b.w, b.h, 12);
      c.fill();
      c.strokeStyle = active ? '#bfdbfe' : 'rgba(255,255,255,0.15)';
      c.lineWidth = 1.5;
      c.stroke();
      const label = b.id === 'recruit' ? S.recruit : b.id === 'tower' ? S.tower : S.end;
      text(c, label, b.x + b.w / 2, b.y + (b.id === 'end' ? b.h / 2 : 20), '900 14px system-ui, sans-serif', poor ? '#64748b' : '#f8fafc', 'center', b.w - 8);
      if (b.id !== 'end') text(c, S.cost(b.id === 'recruit' ? UNIT_COST : TOWER_COST), b.x + b.w / 2, b.y + 38, '700 10px system-ui, sans-serif', poor ? '#64748b' : '#fde68a', 'center');
    }
    if (g.phase !== 'play') {
      c.fillStyle = 'rgba(2,6,23,0.78)';
      c.fillRect(0, 0, W, H);
      text(c, g.phase === 'won' ? S.won : S.lost, W / 2, 240, '900 26px Georgia, serif', g.phase === 'won' ? '#fde047' : '#fca5a5', 'center', W - 24);
      text(c, S.total(total + (g.phase === 'won' ? score(g) : 0)), W / 2, 280, '800 15px system-ui, sans-serif', '#e2e8f0', 'center');
      btns.forEach((b, i) => {
        c.fillStyle = b.id === 'go' ? '#2563eb' : '#334155';
        roundRectPath(c, b.x, b.y, b.w, b.h, 14);
        c.fill();
        c.strokeStyle = kb && i === 0 ? '#fff' : '#93c5fd';
        c.lineWidth = kb && i === 0 ? 3 : 1;
        c.stroke();
        const label = b.id === 'fin' ? S.finish : g.phase === 'won' ? (g.level < LEVELS - 1 ? S.next : S.finish) : S.retry;
        text(c, label, b.x + b.w / 2, b.y + b.h / 2, '900 16px system-ui, sans-serif', '#fff', 'center');
      });
    }
  };

  // ---- actions ------------------------------------------------------------

  const setMode = (m: typeof mode) => {
    mode = mode === m ? 'select' : m;
    sel = -1;
    opts = [];
    beep(snd(), 600, 30, 'triangle', 0.02);
  };

  const tapHex = (i: number) => {
    if (g.phase !== 'play' || g.turn !== 0 || anim) return;
    const h = g.hexes[i]!;
    if (mode === 'recruit') {
      const ev = recruit(g, i);
      if (ev.length) {
        handle(ev);
        save();
      } else if (g.gold[0]! < UNIT_COST) say(S.poor, '#fca5a5');
      return;
    }
    if (mode === 'tower') {
      const ev = tower(g, i);
      if (ev.length) {
        handle(ev);
        save();
      } else if (g.gold[0]! < TOWER_COST) say(S.poor, '#fca5a5');
      return;
    }
    if (sel >= 0 && opts.some((o) => o.to === i)) {
      handle(moveUnit(g, sel, i));
      sel = -1;
      opts = [];
      save();
      return;
    }
    if (h.owner === 0 && h.unit && !h.moved) {
      sel = i;
      opts = targets(g, i);
      beep(snd(), 880, 30, 'triangle', 0.02);
    } else {
      sel = -1;
      opts = [];
    }
  };

  const playerEnd = () => {
    if (g.turn !== 0 || g.phase !== 'play') return;
    sel = -1;
    opts = [];
    mode = 'select';
    handle(endTurn(g));
    aiT = 0;
    beep(snd(), 330, 120, 'sine', 0.04);
    save();
  };

  const nextIsle = () => {
    total += score(g);
    g = createIsle(Date.now() | 0, diff(), g.level + 1);
    sel = -1;
    opts = [];
    mode = 'select';
    save();
    ctx.onStage?.(g.level + 1, { g, total } satisfies Save);
  };

  const retry = () => {
    g = createIsle(Date.now() | 0, diff(), g.level);
    sel = -1;
    opts = [];
    mode = 'select';
    save();
  };

  const finish = () => {
    if (ended) return;
    const final = total + (g.phase === 'won' ? score(g) : 0);
    ended = true;
    writeJSON(key(), null);
    if (g.phase === 'won' && g.level >= LEVELS - 1) ctx.onStage?.(1);
    ctx.onShareText?.(S.share(g.level + 1, final, g.phase === 'won' && g.level >= LEVELS - 1));
    loop.stop();
    render();
    ctx.onGameOver(final);
  };

  const update = (dt: number) => {
    time += dt;
    if (anim) {
      anim.t += dt / (rm() ? 0.12 : 0.28);
      if (anim.t >= 1) anim = null;
    }
    for (const p of puffs) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    puffs = puffs.filter((p) => p.life < 0.6);
    if (toast) {
      toast.life += dt;
      if (toast.life > 2.8) toast = null;
    }
    if (g.phase === 'play' && g.turn !== 0 && !anim) {
      aiT += dt;
      if (aiT > 0.22) {
        aiT = 0;
        const ev = aiStep(g);
        if (ev) handle(ev);
        else {
          handle(endTurn(g));
          if (g.turn === 0) save();
        }
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Save | null>(k, null);
    restored.add(k);
    if (saved && saved.g && Array.isArray(saved.g.hexes) && saved.g.hexes.length === COLS * ROWS && saved.g.phase === 'play') {
      g = saved.g;
      total = saved.total ?? 0;
      ctx.onContinue?.(g.level + 1);
    } else {
      const snap = ctx.stage?.().data as Save | null | undefined;
      const ok = snap?.g && Array.isArray(snap.g.hexes) && snap.g.hexes.length === COLS * ROWS && snap.g.phase === 'play';
      g = ok ? snap.g : createIsle(Date.now() | 0, diff(), 0);
      total = ok ? (snap.total ?? 0) : 0;
      writeJSON(k, null);
    }
    sel = -1;
    opts = [];
    mode = 'select';
    anim = null;
    puffs = [];
    toast = null;
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __crown: () => g });

  const hexAt = (x: number, y: number) => {
    let best = -1;
    let bd = R * R;
    for (let i = 0; i < g.hexes.length; i++) {
      if (!g.hexes[i]!.land) continue;
      const [cx, cy] = center(i);
      const d = (cx - x) ** 2 + (cy - y) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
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
      layoutPanel();
      if (a.type === 'pointer') {
        if (a.phase !== 'down') return;
        kb = false;
        const b = btns.find((b) => a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h);
        if (b) return b.on();
        if (g.phase !== 'play') return;
        const i = hexAt(a.x, a.y);
        if (i >= 0) tapHex(i);
        else {
          sel = -1;
          opts = [];
        }
        return;
      }
      kb = true;
      if (g.phase !== 'play') {
        if (a.type === 'primary') btns[0]?.on();
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const c = cursor % COLS;
        const r = (cursor - c) / COLS;
        const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.dir]!;
        cursor = idx(Math.max(0, Math.min(COLS - 1, c + d[0]!)), Math.max(0, Math.min(ROWS - 1, r + d[1]!)));
      } else if (a.type === 'primary') tapHex(cursor);
      else if (a.type === 'digit') {
        if (a.value === 1) setMode('recruit');
        else if (a.value === 2) setMode('tower');
        else if (a.value === 3) playerEnd();
      } else if (a.type === 'key') setMode(a.key === 'q' ? 'recruit' : 'tower');
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
