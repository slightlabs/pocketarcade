import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  addBroth,
  addTop,
  afterSummary,
  buy,
  createStall,
  DAY_LEN,
  district,
  goalFor,
  menu,
  nextDay,
  pourTea,
  score,
  select,
  serve,
  step,
  tapBurner,
  tapSteamer,
  trash,
  TRAY,
  UP_MAX,
  upCost,
  UPS,
  type Bowl,
  type Broth,
  type Ev,
  type Stall,
  type Top,
  type Want,
} from './logic';

export const W = 360;
export const H = 640;
const SEAT_X = [45, 135, 225, 315];
const BROTH_COL: Record<Broth, string> = { miso: '#d6a35c', clear: '#f3d98b', spicy: '#dc4a2b' };
const ANIMALS = [
  { face: '#fb923c', ear: '#ea580c', inner: '#fed7aa' },
  { face: '#f97316', ear: '#c2410c', inner: '#fff7ed' },
  { face: '#f8fafc', ear: '#1f2937', inner: '#1f2937' },
  { face: '#4ade80', ear: '#16a34a', inner: '#bbf7d0' },
  { face: '#a16207', ear: '#713f12', inner: '#fde68a' },
  { face: '#fbcfe8', ear: '#f9a8d4', inner: '#fdf2f8' },
];

interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  on: () => void;
  off?: boolean;
}

export default function createLanternNoodles(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `lantern-noodles:save:${diff()}`;
  let s: Stall = createStall(Date.now() | 0, diff());
  const restored = new Set<string>();
  let time = 0;
  let hits: Hit[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let steam: { x: number; y: number; life: number; s: number }[] = [];
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let shakeSeat = -1;
  let shakeT = 0;
  let toast: { text: string; life: number } | null = null;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended ? null : s);
  const status = () => {
    ctx.onScore(score(s));
    const st = S.status(s.day + 1, s.earned, goalFor(s));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      switch (e.t) {
        case 'cook':
          beep(snd(), 260, 60, 'sine', 0.03);
          break;
        case 'noodles':
        case 'broth':
        case 'top':
        case 'side':
          beep(snd(), 620 + Math.random() * 120, 40, 'triangle', 0.03);
          break;
        case 'ready':
          beep(snd(), 990, 90, 'triangle', 0.04);
          break;
        case 'burnt':
          beep(snd(), 120, 200, 'sawtooth', 0.04);
          break;
        case 'trash':
          beep(snd(), 200, 60, 'square', 0.02);
          break;
        case 'wrong':
          beep(snd(), 150, 80, 'square', 0.03);
          haptic(ctx.settings.vibration, 15);
          break;
        case 'serve':
          beep(snd(), 780, 60, 'triangle', 0.04);
          break;
        case 'pay':
          floats.push({ x: SEAT_X[e.seat]!, y: 120, text: `+${e.v}`, col: '#fde047', life: 0 });
          beep(snd(), 1320, 100, 'triangle', 0.05);
          beep(snd(), 1760, 140, 'triangle', 0.04);
          haptic(ctx.settings.vibration, 15);
          break;
        case 'angry':
          floats.push({ x: SEAT_X[e.seat]!, y: 120, text: '💢', col: '#f87171', life: 0 });
          beep(snd(), 180, 220, 'sawtooth', 0.04);
          break;
        case 'arrive':
          beep(snd(), 1500, 40, 'sine', 0.02);
          break;
        case 'end':
          for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 160, 'triangle', 0.04);
          save();
          break;
        default:
          break;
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

  const bowl = (c: CanvasRenderingContext2D, x: number, y: number, k: number, b: { noodles: boolean; broth: Broth | null; tops: Top[] }) => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath();
    c.ellipse(0, 16, 26, 6, 0, 0, Math.PI * 2);
    c.fill();
    // Bowl body.
    c.fillStyle = '#e0f2fe';
    c.beginPath();
    c.moveTo(-26, 0);
    c.quadraticCurveTo(-24, 18, 0, 18);
    c.quadraticCurveTo(24, 18, 26, 0);
    c.closePath();
    c.fill();
    c.strokeStyle = '#1d4ed8';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-20, 8);
    c.lineTo(20, 8);
    c.stroke();
    c.fillStyle = '#bae6fd';
    c.beginPath();
    c.ellipse(0, 0, 26, 8, 0, 0, Math.PI * 2);
    c.fill();
    // Contents.
    if (b.broth || b.noodles) {
      c.fillStyle = b.broth ? BROTH_COL[b.broth] : '#e7d6a9';
      c.beginPath();
      c.ellipse(0, 0.5, 23, 6.5, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (b.noodles) {
      c.strokeStyle = '#fde68a';
      c.lineWidth = 1.6;
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(-16, i * 1.8);
        c.bezierCurveTo(-8, i * 1.8 - 3, -2, i * 1.8 + 3, 6, i * 1.8);
        c.bezierCurveTo(10, i * 1.8 - 2, 14, i * 1.8 + 2, 17, i * 1.8);
        c.stroke();
      }
    }
    b.tops.forEach((t, i) => {
      const tx = -12 + i * 8;
      const ty = -2 + (i % 2) * 3;
      if (t === 'scallion') {
        c.fillStyle = '#22c55e';
        for (let k2 = 0; k2 < 4; k2++) {
          c.beginPath();
          c.arc(tx + (k2 % 2) * 4 - 2, ty + Math.floor(k2 / 2) * 3 - 1, 1.4, 0, Math.PI * 2);
          c.fill();
        }
      } else if (t === 'egg') {
        c.fillStyle = '#fff';
        c.beginPath();
        c.ellipse(tx, ty, 5, 3.5, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#f59e0b';
        c.beginPath();
        c.arc(tx, ty, 2, 0, Math.PI * 2);
        c.fill();
      } else if (t === 'pork') {
        c.fillStyle = '#f9a8d4';
        c.beginPath();
        c.ellipse(tx, ty, 5.5, 3.5, 0.3, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#9d174d';
        c.lineWidth = 1;
        c.stroke();
      } else {
        c.fillStyle = '#fefce8';
        c.fillRect(tx - 3, ty - 3, 4, 4);
        c.fillRect(tx + 1, ty - 1, 4, 4);
      }
    });
    c.restore();
  };

  const side = (c: CanvasRenderingContext2D, x: number, y: number, k: number, kind: 'tea' | 'dumpling') => {
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    if (kind === 'tea') {
      c.fillStyle = '#e7e5e4';
      roundRectPath(c, -9, -8, 18, 16, 4);
      c.fill();
      c.fillStyle = '#65a30d';
      c.beginPath();
      c.ellipse(0, -6, 7.5, 2.5, 0, 0, Math.PI * 2);
      c.fill();
    } else {
      c.fillStyle = '#a16207';
      c.beginPath();
      c.ellipse(0, 4, 16, 6, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fef3c7';
      for (const dx of [-7, 0, 7]) {
        c.beginPath();
        c.arc(dx, 0, 5, Math.PI, 0);
        c.lineTo(dx + 5, 2);
        c.lineTo(dx - 5, 2);
        c.fill();
      }
    }
    c.restore();
  };

  const wantIcon = (c: CanvasRenderingContext2D, x: number, y: number, w: Want, done: boolean) => {
    c.globalAlpha = done ? 0.35 : 1;
    if (w.k === 'bowl') bowl(c, x, y, 0.62, { noodles: true, broth: w.broth, tops: w.tops });
    else side(c, x, y, 0.8, w.k);
    if (done) {
      c.globalAlpha = 1;
      text(c, '✓', x + 10, y - 6, '900 14px system-ui, sans-serif', '#16a34a', 'center');
    }
    c.globalAlpha = 1;
  };

  const animal = (c: CanvasRenderingContext2D, x: number, y: number, a: number, mood: number, leaving: number, happy: boolean) => {
    const A = ANIMALS[a]!;
    const bob = rm() ? 0 : Math.sin(time * 3 + x) * 1.5;
    y += bob + (leaving ? (1 - leaving) * 40 : 0);
    c.globalAlpha = leaving ? Math.max(0, leaving) : 1;
    // Body.
    c.fillStyle = '#334155';
    roundRectPath(c, x - 22, y + 18, 44, 36, 14);
    c.fill();
    // Ears.
    c.fillStyle = A.ear;
    if (a === 5) {
      for (const s2 of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + s2 * 9, y - 28, 5, 14, s2 * 0.15, 0, Math.PI * 2);
        c.fill();
      }
    } else if (a === 3) {
      for (const s2 of [-1, 1]) {
        c.fillStyle = A.face;
        c.beginPath();
        c.arc(x + s2 * 11, y - 18, 8, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      for (const s2 of [-1, 1]) {
        c.beginPath();
        if (a === 2 || a === 4) c.arc(x + s2 * 17, y - 17, 8, 0, Math.PI * 2);
        else {
          c.moveTo(x + s2 * 8, y - 18);
          c.lineTo(x + s2 * 20, y - 32);
          c.lineTo(x + s2 * 22, y - 12);
        }
        c.fill();
      }
    }
    // Head.
    c.fillStyle = A.face;
    c.beginPath();
    c.arc(x, y, 23, 0, Math.PI * 2);
    c.fill();
    if (a === 2) {
      c.fillStyle = '#1f2937';
      for (const s2 of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + s2 * 8, y - 2, 6, 7, s2 * 0.4, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.fillStyle = A.inner;
    c.beginPath();
    c.ellipse(x, y + 8, 11, 8, 0, 0, Math.PI * 2);
    c.fill();
    // Eyes.
    c.fillStyle = a === 2 ? '#fff' : '#111827';
    const blink = Math.sin(time * 1.3 + a * 2) > 0.97;
    for (const s2 of [-1, 1]) {
      if (blink || happy) {
        c.strokeStyle = c.fillStyle as string;
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x + s2 * 8, y - 1, 3, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
      } else {
        c.beginPath();
        c.arc(x + s2 * 8, y - 2, 3, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Mouth by mood.
    c.strokeStyle = '#7f1d1d';
    c.lineWidth = 2;
    c.beginPath();
    if (happy || mood > 0.5) c.arc(x, y + 6, 5, 0.2, Math.PI - 0.2);
    else if (mood > 0.25) {
      c.moveTo(x - 4, y + 10);
      c.lineTo(x + 4, y + 10);
    } else c.arc(x, y + 14, 5, Math.PI + 0.3, -0.3);
    c.stroke();
    if (!happy && mood <= 0.25) {
      c.fillStyle = '#7dd3fc';
      c.beginPath();
      c.ellipse(x + 17, y - 10, 3, 4.5, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (happy && leaving) text(c, '♥', x + 18, y - 26, '900 16px system-ui, sans-serif', '#f472b6', 'center');
    c.globalAlpha = 1;
  };

  const pot = (c: CanvasRenderingContext2D, x: number, y: number, st: { state: string; t: number }, max: number, basket: boolean) => {
    // Flame.
    if (st.state === 'cook' || st.state === 'done') {
      c.fillStyle = 'rgba(249,115,22,0.85)';
      for (let k2 = -1; k2 <= 1; k2++) {
        const fl = rm() ? 6 : 6 + Math.sin(time * 20 + k2 * 2 + x) * 2;
        c.beginPath();
        c.moveTo(x + k2 * 9 - 4, y + 22);
        c.quadraticCurveTo(x + k2 * 9, y + 22 - fl * 2, x + k2 * 9 + 4, y + 22);
        c.fill();
      }
    }
    c.fillStyle = '#1f2937';
    roundRectPath(c, x - 28, y + 20, 56, 6, 3);
    c.fill();
    if (basket) {
      c.fillStyle = st.state === 'burnt' ? '#44403c' : '#b45309';
      roundRectPath(c, x - 24, y - 8, 48, 28, 8);
      c.fill();
      c.strokeStyle = '#78350f';
      c.lineWidth = 1.5;
      for (let k2 = -16; k2 <= 16; k2 += 8) {
        c.beginPath();
        c.moveTo(x + k2, y - 6);
        c.lineTo(x + k2, y + 18);
        c.stroke();
      }
      if (st.state === 'done') side(c, x, y - 12, 0.9, 'dumpling');
    } else {
      c.fillStyle = st.state === 'burnt' ? '#292524' : '#64748b';
      c.beginPath();
      c.moveTo(x - 25, y - 6);
      c.lineTo(x - 22, y + 20);
      c.lineTo(x + 22, y + 20);
      c.lineTo(x + 25, y - 6);
      c.closePath();
      c.fill();
      c.fillStyle = st.state === 'idle' ? '#7dd3fc' : st.state === 'burnt' ? '#1c1917' : '#bfdbfe';
      c.beginPath();
      c.ellipse(x, y - 6, 25, 6, 0, 0, Math.PI * 2);
      c.fill();
      if (st.state === 'cook' || st.state === 'done') {
        c.strokeStyle = '#fde68a';
        c.lineWidth = 1.5;
        for (let k2 = -1; k2 <= 1; k2++) {
          c.beginPath();
          c.moveTo(x - 14, y - 6 + k2 * 2);
          c.bezierCurveTo(x - 4, y - 10 + k2 * 2, x + 4, y - 2 + k2 * 2, x + 14, y - 6 + k2 * 2);
          c.stroke();
        }
      }
    }
    // Timer ring / status.
    if (st.state === 'cook') {
      c.strokeStyle = '#fde047';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x + 22, y - 18, 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - st.t / max));
      c.stroke();
      if (!rm() && Math.random() < 0.25) steam.push({ x: x + (Math.random() - 0.5) * 30, y: y - 10, life: 0, s: 3 + Math.random() * 3 });
    } else if (st.state === 'done') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 8);
      c.strokeStyle = st.t < 2 ? `rgba(239,68,68,${0.5 + pulse * 0.5})` : `rgba(74,222,128,${0.5 + pulse * 0.5})`;
      c.lineWidth = 3;
      roundRectPath(c, x - 32, y - 22, 64, 52, 10);
      c.stroke();
      text(c, '✓', x + 22, y - 18, '900 13px system-ui, sans-serif', '#4ade80', 'center');
    } else if (st.state === 'burnt') {
      if (!rm() && Math.random() < 0.3) steam.push({ x: x + (Math.random() - 0.5) * 20, y: y - 10, life: 0, s: 5 });
      text(c, '✕', x + 22, y - 18, '900 13px system-ui, sans-serif', '#f87171', 'center');
    }
  };

  const add = (x: number, y: number, w: number, h: number, on: () => void, off = false) => hits.push({ x, y, w, h, on, off });

  const renderShop = (c: CanvasRenderingContext2D) => {
    c.fillStyle = 'rgba(15,10,30,0.88)';
    c.fillRect(0, 0, W, H);
    text(c, S.shop, W / 2, 50, '900 22px Georgia, serif', '#fca5a5', 'center');
    text(c, S.coins(s.coins), W / 2, 80, '800 15px system-ui, sans-serif', '#fde047', 'center');
    UPS.forEach((u, i) => {
      const y = 104 + i * 64;
      const maxed = s.ups[u] >= UP_MAX[u];
      const locked = u === 'steamer' && !menu(s.day + 1).dumpling;
      const cost = upCost(s, u);
      const off = maxed || locked || s.coins < cost;
      c.fillStyle = 'rgba(30,27,75,0.95)';
      roundRectPath(c, 16, y, W - 32, 56, 12);
      c.fill();
      c.strokeStyle = kb && hits.length === focus ? '#fff' : 'rgba(252,165,165,0.35)';
      c.lineWidth = kb && hits.length === focus ? 3 : 1;
      c.stroke();
      const [name, desc] = S.ups[u]!;
      text(c, `${name}${UP_MAX[u] > 1 ? ` ${'●'.repeat(s.ups[u])}${'○'.repeat(UP_MAX[u] - s.ups[u])}` : ''}`, 30, y + 20, '800 14px system-ui, sans-serif', locked ? '#64748b' : '#f8fafc', 'left', W - 140);
      text(c, desc, 30, y + 39, '600 11px system-ui, sans-serif', '#a5b4fc', 'left', W - 140);
      text(c, maxed ? S.owned : locked ? '🔒' : `${cost}`, W - 30, y + 28, '900 15px system-ui, sans-serif', maxed ? '#86efac' : off ? '#64748b' : '#fde047', 'right');
      add(
        16,
        y,
        W - 32,
        56,
        () => {
          if (buy(s, u)) {
            beep(snd(), 990, 100, 'triangle', 0.05);
            save();
          }
        },
        off,
      );
    });
    // Preview of new menu items tomorrow.
    const today = menu(s.day);
    const tom = menu(s.day + 1);
    const fresh = [
      ...tom.broths.filter((b) => !today.broths.includes(b)),
      ...tom.tops.filter((t) => !today.tops.includes(t)),
      ...(tom.tea && !today.tea ? ['tea'] : []),
      ...(tom.dumpling && !today.dumpling ? ['dumpling'] : []),
    ];
    if (fresh.length) text(c, S.newItem(fresh.map((f) => S.newNames[f]).join(', ')), W / 2, 506, '800 13px system-ui, sans-serif', '#fde68a', 'center', W - 30);
    const y = 540;
    c.fillStyle = '#dc2626';
    roundRectPath(c, 50, y, W - 100, 56, 16);
    c.fill();
    c.strokeStyle = kb && hits.length === focus ? '#fff' : '#fecaca';
    c.lineWidth = kb && hits.length === focus ? 3 : 1.5;
    c.stroke();
    text(c, S.open, W / 2, y + 28, '900 17px system-ui, sans-serif', '#fff', 'center');
    add(50, y, W - 100, 56, () => {
      nextDay(s);
      focus = 0;
      save();
    });
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    const dist = district(s.day);
    // Night sky and market backdrop.
    const sky = c.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, ['#1e1b4b', '#312e81', '#0f172a'][dist]!);
    sky.addColorStop(1, ['#7c2d12', '#831843', '#4c1d95'][dist]!);
    c.fillStyle = sky;
    c.fillRect(0, 0, W, 262);
    for (let k = 0; k < 30; k++) {
      c.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(time * 2 + k)})`;
      c.fillRect((k * 89) % W, 50 + ((k * 37) % 60), 1.5, 1.5);
    }
    // Distant stalls.
    c.fillStyle = 'rgba(15,23,42,0.6)';
    for (let k = 0; k < 6; k++) {
      c.fillRect(k * 64 - 10, 150 + (k % 2) * 10, 54, 70);
      c.beginPath();
      c.moveTo(k * 64 - 16, 152 + (k % 2) * 10);
      c.lineTo(k * 64 + 17, 132 + (k % 2) * 10);
      c.lineTo(k * 64 + 50, 152 + (k % 2) * 10);
      c.fill();
    }
    // Lantern string.
    c.strokeStyle = '#78350f';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(0, 62);
    c.quadraticCurveTo(W / 2, 90, W, 62);
    c.stroke();
    for (let k = 0; k < 7; k++) {
      const lx = 25 + k * 52;
      const t2 = lx / W;
      const ly = 62 + 4 * 28 * t2 * (1 - t2) + 8 + (rm() ? 0 : Math.sin(time * 2 + k) * 1.5);
      const glow = c.createRadialGradient(lx, ly, 2, lx, ly, 22);
      glow.addColorStop(0, 'rgba(254,215,170,0.5)');
      glow.addColorStop(1, 'rgba(254,215,170,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(lx, ly, 22, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = k % 2 ? '#ef4444' : '#f97316';
      c.beginPath();
      c.ellipse(lx, ly, 8, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#facc15';
      c.fillRect(lx - 4, ly - 11, 8, 2);
      c.fillRect(lx - 4, ly + 9, 8, 2);
    }
    // Customers.
    for (const cu of s.customers) {
      const x = SEAT_X[cu.seat]!;
      const sx = shakeSeat === cu.seat ? Math.sin(shakeT * 50) * 4 * shakeT : 0;
      animal(c, x + sx, 188, cu.animal, cu.patience / cu.max, cu.leaving, cu.happy);
      if (!cu.leaving) {
        // Order bubble with patience bar.
        const bw = 26 + cu.wants.length * 30;
        c.fillStyle = '#fffbeb';
        roundRectPath(c, x - bw / 2, 96, bw, 52, 10);
        c.fill();
        c.beginPath();
        c.moveTo(x - 6, 147);
        c.lineTo(x, 156);
        c.lineTo(x + 6, 147);
        c.fill();
        cu.wants.forEach((w, i) => wantIcon(c, x - (cu.wants.length - 1) * 15 + i * 30, 116, w, cu.got[i]!));
        const f = cu.patience / cu.max;
        c.fillStyle = '#e5e7eb';
        c.fillRect(x - bw / 2 + 6, 140, bw - 12, 4);
        c.fillStyle = f > 0.5 ? '#22c55e' : f > 0.25 ? '#f59e0b' : '#ef4444';
        c.fillRect(x - bw / 2 + 6, 140, (bw - 12) * f, 4);
        add(x - 44, 92, 88, 160, () => {
          const ev = serve(s, cu.seat);
          if (ev.some((e) => e.t === 'wrong')) {
            shakeSeat = cu.seat;
            shakeT = 1;
          }
          handle(ev);
        });
      }
    }
    // Counter.
    const wood = c.createLinearGradient(0, 236, 0, 266);
    wood.addColorStop(0, '#b45309');
    wood.addColorStop(1, '#78350f');
    c.fillStyle = wood;
    c.fillRect(0, 236, W, 30);
    c.fillStyle = '#fbbf24';
    c.fillRect(0, 236, W, 3);
    // Kitchen.
    const kg = c.createLinearGradient(0, 266, 0, H);
    kg.addColorStop(0, '#3f2a1e');
    kg.addColorStop(1, '#1c1310');
    c.fillStyle = kg;
    c.fillRect(0, 266, W, H - 266);
    c.strokeStyle = 'rgba(255,255,255,0.04)';
    for (let y = 280; y < H; y += 24) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }
    // Bowls.
    const nb = s.bowls.length;
    s.bowls.forEach((b: Bowl, i) => {
      const x = W / 2 + (i - (nb - 1) / 2) * 84;
      const y = 300;
      const on = s.sel?.k === 'bowl' && s.sel.i === i;
      c.fillStyle = on ? 'rgba(253,224,71,0.25)' : 'rgba(255,255,255,0.05)';
      roundRectPath(c, x - 38, y - 26, 76, 58, 12);
      c.fill();
      if (on) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 2.5;
        c.stroke();
      }
      bowl(c, x, y, 1, b);
      add(x - 38, y - 26, 76, 58, () => handle(select(s, 'bowl', i)));
    });
    // Tray and bin.
    for (let i = 0; i < TRAY; i++) {
      const x = 40 + i * 58;
      const y = 362;
      const on = s.sel?.k === 'tray' && s.sel.i === i;
      c.fillStyle = on ? 'rgba(253,224,71,0.25)' : 'rgba(255,255,255,0.06)';
      roundRectPath(c, x - 25, y - 18, 50, 36, 10);
      c.fill();
      if (on) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 2.5;
        c.stroke();
      }
      const it = s.tray[i];
      if (it) side(c, x, y, 1, it);
      add(x - 25, y - 18, 50, 36, () => handle(select(s, 'tray', i)));
    }
    c.fillStyle = '#44403c';
    roundRectPath(c, 286, 344, 60, 36, 10);
    c.fill();
    text(c, `🗑 ${S.trash}`, 316, 362, '800 12px system-ui, sans-serif', s.sel ? '#fca5a5' : '#a8a29e', 'center', 56);
    add(286, 344, 60, 36, () => handle(trash(s)));
    // Burners, steamers, tea.
    const m = menu(s.day);
    const stations: { draw: (x: number) => void; on: () => void }[] = [];
    s.burners.forEach((b, i) => stations.push({ draw: (x) => pot(c, x, 430, b, [3.4, 2.6, 1.9][s.ups.stove]!, false), on: () => handle(tapBurner(s, i)) }));
    s.steamers.forEach((b, i) => stations.push({ draw: (x) => pot(c, x, 430, b, 4, true), on: () => handle(tapSteamer(s, i)) }));
    if (m.tea)
      stations.push({
        draw: (x) => {
          c.fillStyle = '#0f766e';
          c.beginPath();
          c.ellipse(x, 434, 20, 16, 0, 0, Math.PI * 2);
          c.fill();
          c.fillRect(x + 14, 424, 14, 4);
          c.fillStyle = '#134e4a';
          c.fillRect(x - 6, 414, 12, 6);
          text(c, S.tea, x, 466, '800 10px system-ui, sans-serif', '#99f6e4', 'center');
        },
        on: () => handle(pourTea(s)),
      });
    const sw = W / stations.length;
    stations.forEach((st, i) => {
      const x = sw * i + sw / 2;
      st.draw(x);
      add(x - Math.min(36, sw / 2), 404, Math.min(72, sw), 70, st.on);
    });
    // Broths.
    m.broths.forEach((br, i) => {
      const n = m.broths.length;
      const x = W / 2 + (i - (n - 1) / 2) * 112;
      const y = 512;
      c.fillStyle = '#57534e';
      roundRectPath(c, x - 48, y - 20, 96, 42, 12);
      c.fill();
      c.fillStyle = BROTH_COL[br];
      c.beginPath();
      c.ellipse(x - 20, y, 18, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#a8a29e';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x - 4, y - 4);
      c.lineTo(x + 8, y - 14);
      c.stroke();
      text(c, S.broths[br]!, x + 18, y + 2, '800 12px system-ui, sans-serif', '#f8fafc', 'center', 52);
      add(x - 48, y - 20, 96, 42, () => handle(addBroth(s, br)));
    });
    // Toppings.
    m.tops.forEach((tp, i) => {
      const n = m.tops.length;
      const x = W / 2 + (i - (n - 1) / 2) * 86;
      const y = 586;
      c.fillStyle = '#292524';
      roundRectPath(c, x - 40, y - 26, 80, 52, 12);
      c.fill();
      bowl(c, x, y - 6, 0.55, { noodles: false, broth: null, tops: [tp, tp] });
      text(c, S.tops[tp]!, x, y + 16, '800 11px system-ui, sans-serif', '#fef3c7', 'center', 76);
      add(x - 40, y - 26, 80, 52, () => handle(addTop(s, tp)));
    });
    if (!m.tops.length) text(c, S.hint, W / 2, 586, '700 11px system-ui, sans-serif', '#d6d3d1', 'center', W - 20);
    for (const p of steam) {
      c.fillStyle = `rgba(241,245,249,${0.35 * (1 - p.life)})`;
      c.beginPath();
      c.arc(p.x, p.y, p.s * (1 + p.life), 0, Math.PI * 2);
      c.fill();
    }
    for (const f of floats) {
      c.globalAlpha = Math.max(0, 1 - f.life);
      text(c, f.text, f.x, f.y - f.life * 30, '900 18px system-ui, sans-serif', f.col, 'center');
    }
    c.globalAlpha = 1;
    // HUD.
    c.fillStyle = 'rgba(2,6,23,0.75)';
    c.fillRect(0, 0, W, 50);
    text(c, `${S.day(s.day + 1)} · ${S.districts[dist]}`, 10, 15, '800 12px Georgia, serif', '#fde68a', 'left', 240);
    text(c, S.coins(s.coins), W - 10, 15, '800 12px system-ui, sans-serif', '#fde047', 'right');
    const g = goalFor(s);
    c.fillStyle = '#1e293b';
    roundRectPath(c, 10, 28, W - 70, 14, 7);
    c.fill();
    c.fillStyle = s.earned >= g ? '#22c55e' : '#f59e0b';
    roundRectPath(c, 10, 28, Math.max(14, (W - 70) * Math.min(1, s.earned / g)), 14, 7);
    c.fill();
    text(c, S.goal(s.earned, g), (W - 60) / 2 + 5, 35.5, '800 10px system-ui, sans-serif', '#fff', 'center');
    // Moon clock.
    const tf = Math.min(1, s.t / DAY_LEN);
    c.fillStyle = '#334155';
    c.beginPath();
    c.arc(W - 30, 35, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fef9c3';
    c.beginPath();
    c.moveTo(W - 30, 35);
    c.arc(W - 30, 35, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - tf));
    c.fill();
    if (toast) text(c, toast.text, W / 2, 70, '800 12px system-ui, sans-serif', '#fde68a', 'center', W - 20);
    // Overlays.
    if (s.phase === 'summary') {
      hits = [];
      c.fillStyle = 'rgba(15,10,30,0.85)';
      c.fillRect(0, 0, W, H);
      text(c, S.summary, W / 2, 200, '900 24px Georgia, serif', '#fca5a5', 'center');
      text(c, S.served(s.served), W / 2, 250, '700 15px system-ui, sans-serif', '#e2e8f0', 'center');
      text(c, S.lost(s.lost), W / 2, 276, '700 15px system-ui, sans-serif', '#e2e8f0', 'center');
      text(c, S.earned(s.earned, g), W / 2, 310, '900 17px system-ui, sans-serif', '#fde047', 'center');
      text(c, s.passed ? S.pass : S.fail, W / 2, 346, '700 13px system-ui, sans-serif', s.passed ? '#86efac' : '#fca5a5', 'center', W - 30);
      c.fillStyle = '#dc2626';
      roundRectPath(c, 60, 390, W - 120, 56, 16);
      c.fill();
      text(c, s.passed ? S.cont : S.again, W / 2, 418, '900 17px system-ui, sans-serif', '#fff', 'center');
      add(60, 390, W - 120, 56, () => {
        afterSummary(s);
        focus = 0;
        save();
      });
    } else if (s.phase === 'shop') {
      hits = [];
      renderShop(c);
    } else if (s.phase === 'done') {
      hits = [];
      c.fillStyle = 'rgba(15,10,30,0.85)';
      c.fillRect(0, 0, W, H);
      text(c, S.done, W / 2, 260, '900 22px Georgia, serif', '#fde047', 'center', W - 20);
      text(c, S.total(s.total), W / 2, 300, '800 16px system-ui, sans-serif', '#e2e8f0', 'center');
      c.fillStyle = '#dc2626';
      roundRectPath(c, 70, 350, W - 140, 56, 16);
      c.fill();
      text(c, S.finish, W / 2, 378, '900 17px system-ui, sans-serif', '#fff', 'center');
      add(70, 350, W - 140, 56, () => finish());
    }
    if (kb && hits[focus]) {
      const hh = hits[focus]!;
      c.strokeStyle = '#fff';
      c.lineWidth = 2.5;
      roundRectPath(c, hh.x, hh.y, hh.w, hh.h, 10);
      c.stroke();
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(s.day + 1, score(s), s.phase === 'done'));
    loop.stop();
    render();
    ctx.onGameOver(score(s));
  };

  const update = (dt: number) => {
    time += dt;
    const before = s.phase;
    handle(step(s, Math.min(dt, 1 / 20)));
    if (before !== 'day' && s.phase === 'day') toast = null;
    for (const p of steam) {
      p.life += dt * 0.8;
      p.y -= 26 * dt;
    }
    steam = steam.filter((p) => p.life < 1);
    if (steam.length > 60) steam.splice(0, steam.length - 60);
    for (const f of floats) f.life += dt * 0.8;
    floats = floats.filter((f) => f.life < 1);
    shakeT = Math.max(0, shakeT - dt * 3);
    if (toast) {
      toast.life += dt;
      if (toast.life > 4) toast = null;
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Stall | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.bowls) && saved.ups && saved.phase !== 'done') {
      s = saved;
      s.fails ??= 0;
    } else {
      s = createStall(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    steam = [];
    floats = [];
    toast = null;
    focus = 0;
    ended = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __noodle: () => s });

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
        // Later entries are drawn on top, so search from the end.
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        return;
      }
      kb = true;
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

