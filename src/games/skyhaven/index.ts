import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  advance,
  at,
  COST,
  createHaven,
  DAY_SECONDS,
  foodCap,
  goodsCap,
  housing,
  landCost,
  N,
  problem,
  repair,
  score,
  season,
  staffing,
  TOOLS,
  apply,
  year,
  type Ev,
  type HavenState,
  type Kind,
  type Tool,
} from './logic';

export const W = 360;
export const H = 640;
const OX = 180;
const OY = 168;
const TW = 16;
const TH = 8;
const BAR_Y = 514;
const SPEED = { x: 300, y: 6, w: 52, h: 26 };
const SAVE = 'skyhaven:save';
const VIEW_CY = 280;

const GRASS = [
  [111, 191, 90],
  [140, 198, 63],
  [201, 161, 59],
  [222, 232, 240],
];
const SKY: [number, string, string][] = [
  [0, '#070b1f', '#1b2347'],
  [0.22, '#2a2c5e', '#7a5c8f'],
  [0.3, '#f4a26b', '#8fa6e0'],
  [0.5, '#6fbef0', '#d3efff'],
  [0.7, '#83b8e6', '#f5c9a0'],
  [0.78, '#e9805a', '#5b3f8c'],
  [0.86, '#1c1a45', '#3b2b5e'],
  [1, '#070b1f', '#1b2347'],
];

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 7, 374761393) ^ Math.imul(b + 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const hex = (c: string) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
const mix = (a: string, b: string, f: number) => {
  const x = hex(a);
  const y = hex(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i]! - v) * f)).join(',')})`;
};
const skyAt = (h: number): [string, string] => {
  for (let i = 1; i < SKY.length; i++) {
    const [t1, a1, b1] = SKY[i]!;
    const [t0, a0, b0] = SKY[i - 1]!;
    if (h <= t1) {
      const f = (h - t0) / (t1 - t0);
      return [mix(a0, a1, f), mix(b0, b1, f)];
    }
  }
  return [SKY[0]![1], SKY[0]![2]];
};

const cx = (i: number) => OX + ((i % N) - Math.floor(i / N)) * TW;
const cy = (i: number) => OY + TH + ((i % N) + Math.floor(i / N)) * TH;

export default function createSkyhaven(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let s: HavenState = createHaven(Date.now());
  let restored = false;
  let tool: Tool | null = null;
  let cur = at(5, 5);
  let keyboard = false;
  let speed = 1;
  let time = 0;
  let toast = { text: '', t: 0 };
  let flash = 0;
  let rain = 0;
  let endT = -1;
  let ended = false;
  let lastStatus = '';
  let armed = -1;
  const view = { z: 1.3, x: OX, y: 260 };
  const rm = () => ctx.settings.reducedMotion;
  const clouds = Array.from({ length: 9 }, (_, i) => ({ x: hash(i, 1) * 520 - 80, y: 70 + hash(i, 2) * 420, s: 0.6 + hash(i, 3) * 0.9, v: 4 + hash(i, 4) * 8, front: i % 3 === 0 }));
  let walkers: { a: number; b: number; f: number; v: number; col: string }[] = [];
  let drops: { x: number; y: number; v: number }[] = [];
  let smoke: { x: number; y: number; life: number }[] = [];
  let ships: { x: number; y: number; t: number }[] = [];

  const say = (text: string, t = 2.4) => (toast = { text, t });
  const save = () => writeJSON(SAVE, s.phase === 'play' ? s : null);
  const report = () => {
    ctx.onScore(score(s));
    const st = S.day(s.day + 1, S.seasons[season(s.day)]!, year(s.day));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const logText = (e: HavenState['log'][number] | undefined) => {
    if (!e) return '';
    const [k, ...a] = e;
    return (S.log[k as keyof typeof S.log] as (...x: (string | number)[]) => string)(...a);
  };
  const landTiles = () => s.tiles.map((t, i) => (t.land ? i : -1)).filter((i) => i >= 0);

  const handle = (evs: Ev[]) => {
    const snd = ctx.settings.sound;
    for (const e of evs) {
      if (e.t === 'arrive') {
        ships.push({ x: -40, y: 120 + Math.random() * 60, t: 0 });
        beep(snd, 660, 120, 'triangle');
      } else if (e.t === 'leave') beep(snd, 200, 200, 'sine');
      else if (e.t === 'warn') {
        say(logText(['warn']), 3);
        beep(snd, 150, 300, 'sawtooth', 0.03);
      } else if (e.t === 'storm') {
        rain = 1;
        flash = 0.5;
        for (const i of e.hit) for (let k = 0; k < 6; k++) smoke.push({ x: cx(i), y: cy(i) - 10, life: -k * 0.2 });
        beep(snd, 70, 600, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, [60, 40, 120]);
        if (e.hit.length) say(logText(['storm', e.hit.length]), 3.5);
      } else if (e.t === 'season') say(logText(['season', e.s]), 3);
      else if (e.t === 'built') {
        beep(snd, 520, 70, 'square', 0.03);
        beep(snd, 780, 90, 'triangle');
      } else if (e.t === 'won' || e.t === 'lost') {
        endT = 0;
        say(logText([e.t]), 4);
        beep(snd, e.t === 'won' ? 1046 : 110, 800, 'triangle');
        ctx.onShareText?.(S.share(e.t === 'won', s.peak, s.day + 1, score(s)));
      }
    }
    if (evs.length) save();
    report();
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    flash = Math.max(0, flash - dt * 1.5);
    if (endT < 0) handle(advance(s, (dt / DAY_SECONDS) * speed));
    // Rain lasts about a day after a storm.
    rain = Math.max(0, rain - (dt / DAY_SECONDS) * speed);
    if (rain > 0.2 && !rm() && Math.random() < 0.004 * speed) flash = 0.35;
    for (const c of clouds) {
      c.x += c.v * dt * (rain > 0 ? 2 : 1);
      if (c.x > W + 100) c.x = -120;
    }
    // Keep the island framed as it grows.
    const land = landTiles();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const i of land) {
      x0 = Math.min(x0, cx(i)); x1 = Math.max(x1, cx(i)); y0 = Math.min(y0, cy(i)); y1 = Math.max(y1, cy(i));
    }
    x0 -= TW * 2; x1 += TW * 2; y0 -= 56; y1 += 70;
    const z = Math.max(1, Math.min(1.7, 344 / (x1 - x0), 400 / (y1 - y0)));
    const k = Math.min(1, dt * 3);
    view.z += (z - view.z) * k;
    view.x += ((x0 + x1) / 2 - view.x) * k;
    view.y += ((y0 + y1) / 2 - view.y) * k;
    // Settlers stroll between tiles.
    const want = Math.min(s.pop, 28);
    while (walkers.length < want && land.length) {
      const a = land[Math.floor(Math.random() * land.length)]!;
      walkers.push({ a, b: a, f: 1, v: 0.4 + Math.random() * 0.4, col: `hsl(${Math.floor(Math.random() * 360)},60%,60%)` });
    }
    walkers.length = Math.min(walkers.length, want);
    for (const w of walkers) {
      w.f += dt * w.v * Math.min(2, speed);
      if (w.f >= 1) {
        w.a = w.b;
        const c = w.a % N;
        const r = Math.floor(w.a / N);
        const opts = [at(c + 1, r), at(c - 1, r), at(c, r + 1), at(c, r - 1)].filter((j) => j >= 0 && j < N * N && s.tiles[j]?.land && Math.abs((j % N) - c) <= 1);
        w.b = opts.length ? opts[Math.floor(Math.random() * opts.length)]! : w.a;
        w.f = 0;
      }
    }
    if (rain > 0 && !rm()) for (let k = 0; k < 3; k++) drops.push({ x: Math.random() * (W + 60), y: -10, v: 380 + Math.random() * 120 });
    else if (season(s.day) === 3 && !rm() && Math.random() < 0.5) drops.push({ x: Math.random() * W, y: -10, v: 30 + Math.random() * 30 });
    for (const d of drops) {
      d.y += d.v * dt;
      if (d.v > 100) d.x -= d.v * 0.15 * dt;
      else d.x += Math.sin(time * 2 + d.v) * 0.3;
    }
    drops = drops.filter((d) => d.y < BAR_Y);
    for (const p of smoke) p.life += dt;
    smoke = smoke.filter((p) => p.life < 2);
    s.tiles.forEach((t, i) => {
      if (t.broken && Math.random() < dt * 2) smoke.push({ x: cx(i) + (Math.random() - 0.5) * 6, y: cy(i) - 12, life: 0 });
    });
    for (const sh of ships) {
      sh.t += dt;
      sh.x += 50 * dt;
    }
    ships = ships.filter((sh) => sh.x < W + 60);
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.5 && !ended) {
        ended = true;
        writeJSON(SAVE, null);
        loop.stop();
        render();
        ctx.onGameOver(score(s));
      }
    }
  };

  // ---------- drawing ----------

  const diamond = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    g.beginPath();
    g.moveTo(x, y - h);
    g.lineTo(x + w, y);
    g.lineTo(x, y + h);
    g.lineTo(x - w, y);
    g.closePath();
  };
  /** Isometric box standing on (x, y), half-width w, height h. */
  const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, top: string, left: string, right: string) => {
    const d = w / 2;
    g.fillStyle = left;
    g.beginPath();
    g.moveTo(x - w, y - h);
    g.lineTo(x, y + d - h);
    g.lineTo(x, y + d);
    g.lineTo(x - w, y);
    g.fill();
    g.fillStyle = right;
    g.beginPath();
    g.moveTo(x + w, y - h);
    g.lineTo(x, y + d - h);
    g.lineTo(x, y + d);
    g.lineTo(x + w, y);
    g.fill();
    g.fillStyle = top;
    diamond(g, x, y - h, w, d);
    g.fill();
  };
  const roof = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: string, b: string) => {
    const d = w / 2;
    g.fillStyle = a;
    g.beginPath();
    g.moveTo(x - w, y);
    g.lineTo(x, y + d);
    g.lineTo(x, y - h);
    g.fill();
    g.fillStyle = b;
    g.beginPath();
    g.moveTo(x + w, y);
    g.lineTo(x, y + d);
    g.lineTo(x, y - h);
    g.fill();
  };
  const glowAt = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col.replace('A', String(a)));
    gr.addColorStop(1, col.replace('A', '0'));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const sea = () => season(s.day);

  const drawBuilding = (g: CanvasRenderingContext2D, k: Kind, x: number, y: number, i: number, night: number, lights: (() => void)[]) => {
    const snow = sea() === 3;
    if (k === 'house') {
      box(g, x, y, 9, 9, '#efe3c8', '#d9c7a1', '#bfa97f');
      roof(g, x, y - 9, 10.5, 9, snow ? '#e2e8f0' : '#c2410c', snow ? '#cbd5e1' : '#9a3412');
      g.fillStyle = night > 0.2 ? '#fde68a' : '#475569';
      g.fillRect(x - 6, y - 5, 3, 3);
      g.fillRect(x + 3, y - 5, 3, 3);
      if (night > 0.2) lights.push(() => glowAt(g, x, y - 4, 18, 'rgba(253,224,71,A)', night * 0.5));
    } else if (k === 'farm') {
      const col = ['#4d7c0f', '#ca8a04', '#b45309', '#e2e8f0'][sea()]!;
      g.strokeStyle = col;
      g.lineWidth = 2;
      for (let r = -2; r <= 2; r++) {
        g.beginPath();
        g.moveTo(x - 11 + Math.abs(r) * 2 + r * 3, y + r * 2 - 4 + Math.abs(r));
        g.lineTo(x + 11 - Math.abs(r) * 2 + r * 3, y + r * 2 + 4 - Math.abs(r));
        g.stroke();
      }
      g.fillStyle = '#78350f';
      g.fillRect(x + 8, y - 12, 2, 10);
      g.fillStyle = '#facc15';
      g.fillRect(x + 6, y - 12, 6, 2);
    } else if (k === 'lumber') {
      box(g, x - 2, y, 7, 7, '#a16207', '#854d0e', '#713f12');
      g.fillStyle = '#92400e';
      for (let n = 0; n < 3; n++) {
        g.beginPath();
        g.arc(x + 6 + (n % 2) * 3, y + 2 - n * 3, 2.5, 0, Math.PI * 2);
        g.fill();
      }
    } else if (k === 'quarry') {
      g.fillStyle = '#44403c';
      diamond(g, x, y, 11, 5.5);
      g.fill();
      box(g, x - 4, y + 1, 3, 3, '#d6d3d1', '#a8a29e', '#78716c');
      box(g, x + 4, y - 1, 3, 5, '#d6d3d1', '#a8a29e', '#78716c');
    } else if (k === 'mill') {
      box(g, x, y, 5, 20, '#f5f5f4', '#d6d3d1', '#a8a29e');
      roof(g, x, y - 20, 6, 6, '#7c2d12', '#57250e');
      const a = rm() ? 0.4 : time * 1.5;
      g.strokeStyle = '#fafaf9';
      g.lineWidth = 2.5;
      for (let b = 0; b < 4; b++) {
        const q = a + (b * Math.PI) / 2;
        g.beginPath();
        g.moveTo(x + 2, y - 18);
        g.lineTo(x + 2 + Math.cos(q) * 13, y - 18 + Math.sin(q) * 13);
        g.stroke();
      }
    } else if (k === 'store') {
      box(g, x, y, 11, 11, '#92400e', '#b45309', '#78350f');
      g.fillStyle = '#451a03';
      g.fillRect(x - 6, y - 6, 4, 6);
    } else if (k === 'shrine') {
      box(g, x, y, 6, 5, '#e7e5e4', '#a8a29e', '#78716c');
      const bob = rm() ? 0 : Math.sin(time * 2 + i) * 1.5;
      lights.push(() => glowAt(g, x, y - 12 + bob, 20, 'rgba(196,181,253,A)', 0.35 + night * 0.4));
      g.fillStyle = '#c4b5fd';
      g.beginPath();
      g.arc(x, y - 12 + bob, 3.5, 0, Math.PI * 2);
      g.fill();
    } else if (k === 'spire') {
      g.fillStyle = '#64748b';
      g.fillRect(x - 1.5, y - 34, 3, 34);
      box(g, x, y, 4, 3, '#94a3b8', '#64748b', '#475569');
      lights.push(() => glowAt(g, x, y - 36, 12, 'rgba(103,232,249,A)', 0.4 + 0.3 * Math.sin(time * 5)));
      g.fillStyle = '#a5f3fc';
      g.beginPath();
      g.arc(x, y - 36, 3, 0, Math.PI * 2);
      g.fill();
    } else if (k === 'dock') {
      g.fillStyle = '#a16207';
      diamond(g, x + 6, y + 3, 10, 5);
      g.fill();
      const by = y - 26 + (rm() ? 0 : Math.sin(time * 1.5 + i) * 2);
      g.strokeStyle = '#78350f';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x + 2, by + 4);
      g.lineTo(x + 2, y);
      g.stroke();
      g.fillStyle = '#e11d48';
      g.beginPath();
      g.ellipse(x + 2, by, 11, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fda4af';
      g.fillRect(x - 6, by - 1, 16, 1.5);
      g.fillStyle = '#78350f';
      g.fillRect(x - 3, by + 6, 10, 4);
    } else {
      box(g, x, y, 8, 46, '#f8fafc', '#e2e8f0', '#94a3b8');
      roof(g, x, y - 46, 9, 10, '#fbbf24', '#d97706');
      const f = rm() ? 1 : 1 + Math.sin(time * 9) * 0.1;
      lights.push(() => {
        glowAt(g, x, y - 58, 60 * f, 'rgba(253,224,71,A)', 0.55);
        if (night > 0.2) {
          g.fillStyle = `rgba(253,230,138,${0.12 * night})`;
          g.beginPath();
          const a = time * 0.6;
          g.moveTo(x, y - 58);
          g.lineTo(x + Math.cos(a) * 400 - 30, y - 58 + Math.sin(a) * 60 - 30);
          g.lineTo(x + Math.cos(a) * 400 + 30, y - 58 + Math.sin(a) * 60 + 30);
          g.fill();
        }
      });
    }
  };

  const drawFeature = (g: CanvasRenderingContext2D, f: number, x: number, y: number, n: number) => {
    if (f === 1) {
      const top = ['#15803d', '#166534', '#ea580c', '#f1f5f9'][sea()]!;
      const side = ['#166534', '#14532d', '#c2410c', '#cbd5e1'][sea()]!;
      g.fillStyle = '#78350f';
      g.fillRect(x - 1.5, y - 6, 3, 6);
      const sway = rm() ? 0 : Math.sin(time * 1.3 + n * 9) * 0.8;
      for (let k = 0; k < 2; k++) {
        g.fillStyle = k ? top : side;
        g.beginPath();
        g.moveTo(x + sway, y - 22 + k * 6);
        g.lineTo(x + 7 - k, y - 6 + k * 2);
        g.lineTo(x - 7 + k, y - 6 + k * 2);
        g.fill();
      }
    } else if (f === 2) {
      g.fillStyle = '#a8a29e';
      g.beginPath();
      g.moveTo(x - 8, y);
      g.lineTo(x - 5, y - 7);
      g.lineTo(x + 2, y - 9);
      g.lineTo(x + 8, y - 2);
      g.lineTo(x + 3, y + 3);
      g.fill();
      g.fillStyle = '#d6d3d1';
      g.beginPath();
      g.moveTo(x - 5, y - 7);
      g.lineTo(x + 2, y - 9);
      g.lineTo(x, y - 3);
      g.fill();
    }
  };

  const drawCloud = (g: CanvasRenderingContext2D, c: (typeof clouds)[number], tint: string) => {
    g.fillStyle = tint;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.ellipse(c.x + k * 16 * c.s, c.y + (k % 2) * -6 * c.s, 22 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      g.fill();
    }
  };

  const drawWorld = (g: CanvasRenderingContext2D) => {
    const h = s.t % 1;
    const [top, bottom] = skyAt(h);
    const night = Math.max(0, Math.min(1, ((Math.cos(h * Math.PI * 2) + 1) / 2 - 0.35) / 0.5));
    const sky = g.createLinearGradient(0, 0, 0, BAR_Y);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bottom);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, BAR_Y);
    if (night > 0) {
      g.fillStyle = '#fff';
      for (let k = 0; k < 50; k++) {
        g.globalAlpha = night * (0.4 + 0.6 * hash(k, 9)) * (rm() ? 1 : 0.7 + 0.3 * Math.sin(time * 2 + k));
        g.fillRect(hash(k, 1) * W, hash(k, 2) * 300, 1.5, 1.5);
      }
      g.globalAlpha = 1;
    }
    // Sun by day, moon by night.
    const a = (h - 0.25) * Math.PI * 2;
    const sx = W / 2 - Math.cos(a) * 150;
    const sy = 330 - Math.sin(a) * 260;
    if (sy < 400) {
      glowAt(g, sx, sy, 50, 'rgba(255,236,170,A)', 0.6);
      g.fillStyle = '#fff7d6';
      g.beginPath();
      g.arc(sx, sy, 13, 0, Math.PI * 2);
      g.fill();
    }
    const mx = W / 2 + Math.cos(a) * 150;
    const my = 330 + Math.sin(a) * 260;
    if (my < 400) {
      g.fillStyle = '#e2e8f0';
      g.beginPath();
      g.arc(mx, my, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = top;
      g.beginPath();
      g.arc(mx + 4, my - 3, 9, 0, Math.PI * 2);
      g.fill();
    }
    const cloudTint = `rgba(255,255,255,${0.35 - night * 0.2 + (rain > 0 ? 0.15 : 0)})`;
    for (const c of clouds) if (!c.front) drawCloud(g, c, rain > 0 ? 'rgba(71,85,105,0.55)' : cloudTint);

    // Underside: hanging rock beneath each front edge tile, then side faces.
    const land = landTiles();
    const bob = rm() ? 0 : Math.sin(time * 0.8) * 3;
    const enter = () => {
      g.save();
      g.translate(W / 2, VIEW_CY);
      g.scale(view.z, view.z);
      g.translate(-view.x, -view.y + bob);
    };
    enter();
    for (const i of land) {
      const c = i % N;
      const r = Math.floor(i / N);
      const x = cx(i);
      const y = cy(i);
      const depth = 30 + hash(c, r) * 60 + (10 - Math.abs(c - r)) * 4;
      const ug = g.createLinearGradient(0, y, 0, y + depth);
      ug.addColorStop(0, '#6b4f3a');
      ug.addColorStop(1, '#2b1e18');
      g.fillStyle = ug;
      g.beginPath();
      g.moveTo(x - TW, y);
      g.lineTo(x, y + TH);
      g.lineTo(x + TW, y);
      g.lineTo(x + hash(r, c) * 6 - 3, y + depth);
      g.fill();
    }
    for (const i of land.slice().sort((p, q) => (p % N) + Math.floor(p / N) - (q % N) - Math.floor(q / N))) {
      const c = i % N;
      const r = Math.floor(i / N);
      const x = cx(i);
      const y = cy(i);
      const t = s.tiles[i]!;
      const n = hash(c * 3, r * 5);
      const [R, G, B] = GRASS[sea()]!;
      const v = 0.9 + n * 0.18;
      // Earth sides where the island ends.
      const rightOpen = c + 1 >= N || !s.tiles[at(c + 1, r)]!.land;
      const leftOpen = r + 1 >= N || !s.tiles[at(c, r + 1)]!.land;
      if (rightOpen) {
        g.fillStyle = '#7c5a3c';
        g.beginPath();
        g.moveTo(x + TW, y);
        g.lineTo(x, y + TH);
        g.lineTo(x, y + TH + 9);
        g.lineTo(x + TW, y + 9);
        g.fill();
      }
      if (leftOpen) {
        g.fillStyle = '#5e4330';
        g.beginPath();
        g.moveTo(x - TW, y);
        g.lineTo(x, y + TH);
        g.lineTo(x, y + TH + 9);
        g.lineTo(x - TW, y + 9);
        g.fill();
      }
      g.fillStyle = `rgb(${Math.round(R! * v)},${Math.round(G! * v)},${Math.round(B! * v)})`;
      diamond(g, x, y, TW, TH);
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.06)';
      g.lineWidth = 1;
      g.stroke();
      if (n > 0.85 && !t.b && !t.feat) {
        g.fillStyle = sea() === 3 ? '#fff' : ['#f472b6', '#fde047', '#fb923c', '#fff'][sea()]!;
        g.fillRect(x - 4 + n * 8, y - 1, 2, 2);
      }
    }
    // Things standing on tiles, back to front, with walkers interleaved.
    const lights: (() => void)[] = [];
    const order = land.slice().sort((p, q) => (p % N) + Math.floor(p / N) - (q % N) - Math.floor(q / N));
    const wk = walkers.map((w) => {
      const x = cx(w.a) + (cx(w.b) - cx(w.a)) * w.f;
      const y = cy(w.a) + (cy(w.b) - cy(w.a)) * w.f;
      return { x, y, d: (y - OY - TH) / TH, col: w.col };
    });
    const jobs = staffing(s);
    for (const i of order) {
      const t = s.tiles[i]!;
      const x = cx(i);
      const y = cy(i);
      const depth = (i % N) + Math.floor(i / N);
      for (const w of wk) if (w.d >= depth - 0.5 && w.d < depth + 0.5) {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(w.x - 2, w.y, 4, 1.5);
        g.fillStyle = w.col;
        g.fillRect(w.x - 1.5, w.y - 5, 3, 5);
        g.fillStyle = '#fcd9b6';
        g.fillRect(w.x - 1.5, w.y - 7.5, 3, 2.5);
      }
      if (t.feat) drawFeature(g, t.feat, x, y, i);
      if (t.b) {
        if (t.broken) g.globalAlpha = 0.65;
        drawBuilding(g, t.b, x, y, i, night, lights);
        g.globalAlpha = 1;
        if (t.broken) {
          g.fillStyle = '#ef4444';
          g.beginPath();
          g.arc(x, y - 26, 6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fff';
          g.font = '800 9px system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('!', x, y - 25.5);
        } else if ((t.b === 'farm' || t.b === 'lumber' || t.b === 'quarry') && !jobs.get(i)) {
          g.fillStyle = 'rgba(15,23,42,0.6)';
          g.beginPath();
          g.arc(x, y - 20, 5, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#cbd5e1';
          g.fillRect(x - 1, y - 23, 2, 6);
        }
      }
    }
    // Hover / cursor / sky targets for Grow land.
    const mark = (i: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = 2;
      diamond(g, cx(i), cy(i), TW, TH);
      g.stroke();
    };
    if (tool === 'land') s.tiles.forEach((_, i) => !problem(s, i, 'land') && mark(i, 'rgba(255,255,255,0.35)'));
    if (keyboard) mark(cur, tool && problem(s, cur, tool) ? '#f87171' : '#fde047');
    g.restore();

    // Night falls over everything, then lights glow through it.
    if (night > 0) {
      g.fillStyle = `rgba(10,14,40,${night * 0.55})`;
      g.fillRect(0, 0, W, BAR_Y);
    }
    enter();
    g.globalCompositeOperation = 'lighter';
    for (const l of lights) l();
    g.globalCompositeOperation = 'source-over';
    for (const p of smoke) {
      if (p.life < 0) continue;
      g.fillStyle = `rgba(100,100,110,${0.5 * (1 - p.life / 2)})`;
      g.beginPath();
      g.arc(p.x + p.life * 6, p.y - p.life * 16, 2 + p.life * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    for (const sh of ships) {
      const y = sh.y + Math.sin(sh.t * 2) * 3;
      g.fillStyle = '#e11d48';
      g.beginPath();
      g.ellipse(sh.x, y, 16, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#78350f';
      g.fillRect(sh.x - 6, y + 9, 12, 4);
    }
    for (const c of clouds) if (c.front) drawCloud(g, { ...c, y: c.y * 0.3 + 380 }, rain > 0 ? 'rgba(71,85,105,0.45)' : cloudTint);
    if (drops.length) {
      g.strokeStyle = 'rgba(191,219,254,0.5)';
      g.fillStyle = '#fff';
      g.lineWidth = 1;
      g.beginPath();
      for (const d of drops) {
        if (d.v > 100) {
          g.moveTo(d.x, d.y);
          g.lineTo(d.x - 3, d.y + 9);
        } else g.fillRect(d.x, d.y, 2, 2);
      }
      g.stroke();
    }
    if (flash > 0) {
      g.fillStyle = `rgba(226,232,255,${flash * 0.6})`;
      g.fillRect(0, 0, W, BAR_Y);
    }
  };

  const icon = (g: CanvasRenderingContext2D, kind: string, x: number, y: number) => {
    g.save();
    if (kind === 'food') {
      g.fillStyle = '#facc15';
      g.beginPath();
      g.ellipse(x, y, 3.5, 6, 0.3, 0, Math.PI * 2);
      g.fill();
    } else if (kind === 'wood') {
      g.fillStyle = '#a16207';
      g.fillRect(x - 6, y - 3, 12, 6);
      g.fillStyle = '#fde68a';
      g.beginPath();
      g.arc(x + 6, y, 3, 0, Math.PI * 2);
      g.fill();
    } else if (kind === 'stone') {
      g.fillStyle = '#a8a29e';
      g.beginPath();
      g.moveTo(x - 6, y + 4);
      g.lineTo(x - 3, y - 4);
      g.lineTo(x + 4, y - 5);
      g.lineTo(x + 6, y + 4);
      g.fill();
    } else if (kind === 'pop') {
      g.fillStyle = '#93c5fd';
      g.beginPath();
      g.arc(x, y - 3, 3, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 4, y + 1, 8, 5);
    } else {
      g.fillStyle = s.happy >= 60 ? '#4ade80' : s.happy >= 35 ? '#fde047' : '#f87171';
      g.beginPath();
      g.arc(x, y, 6, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#0f172a';
      g.lineWidth = 1.3;
      g.beginPath();
      const m = s.happy >= 60 ? 1 : s.happy >= 35 ? 0 : -1;
      g.moveTo(x - 3, y + 2);
      g.quadraticCurveTo(x, y + 2 + m * 2.5, x + 3, y + 2);
      g.stroke();
      g.fillStyle = '#0f172a';
      g.fillRect(x - 2.5, y - 2.5, 1.5, 1.5);
      g.fillRect(x + 1, y - 2.5, 1.5, 1.5);
    }
    g.restore();
  };

  const drawHud = (g: CanvasRenderingContext2D) => {
    g.fillStyle = 'rgba(15,23,42,0.55)';
    roundRectPath(g, 6, 4, W - 12, 58, 12);
    g.fill();
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = '#f8fafc';
    g.font = '800 14px system-ui, sans-serif';
    g.fillText(S.day(s.day + 1, S.seasons[sea()]!, year(s.day)), 16, 19);
    // Day progress.
    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(16, 30, 130, 3);
    g.fillStyle = '#fde68a';
    g.fillRect(16, 30, 130 * (s.t % 1), 3);
    g.fillStyle = '#334155';
    roundRectPath(g, SPEED.x, SPEED.y, SPEED.w, SPEED.h, 8);
    g.fill();
    g.fillStyle = '#fde68a';
    g.textAlign = 'center';
    g.fillText(`▶ ${S.speed(speed)}`, SPEED.x + SPEED.w / 2, SPEED.y + SPEED.h / 2 + 1);
    const items: [string, string, boolean][] = [
      ['food', `${Math.floor(s.food)}/${foodCap(s)}`, s.food < s.pop * 2],
      ['wood', `${Math.floor(s.wood)}`, s.wood >= goodsCap(s)],
      ['stone', `${Math.floor(s.stone)}`, s.stone >= goodsCap(s)],
      ['pop', `${s.pop}/${housing(s)}`, s.pop >= housing(s)],
      ['mood', `${Math.round(s.happy)}`, s.happy < 35],
    ];
    g.font = '700 12px system-ui, sans-serif';
    g.textAlign = 'left';
    items.forEach(([k, v, warn], n) => {
      const x = 20 + n * 68;
      icon(g, k, x, 48);
      g.fillStyle = warn ? '#fca5a5' : '#e2e8f0';
      g.fillText(v, x + 10, 48);
    });
    // Message line.
    const msg = toast.t > 0 ? toast.text : tool ? `${S.tools[tool][0]}: ${S.tools[tool][1]}` : logText(s.log[s.log.length - 1]);
    if (msg) {
      g.font = '600 12.5px system-ui, sans-serif';
      g.textAlign = 'center';
      const w = Math.min(W - 16, g.measureText(msg).width + 24);
      g.fillStyle = 'rgba(15,23,42,0.7)';
      roundRectPath(g, W / 2 - w / 2, 478, w, 26, 13);
      g.fill();
      g.fillStyle = toast.t > 0 ? '#fde68a' : '#e2e8f0';
      g.fillText(msg, W / 2, 491.5, W - 28);
    }
    // Tool bar.
    const bg = g.createLinearGradient(0, BAR_Y, 0, H);
    bg.addColorStop(0, '#1e293b');
    bg.addColorStop(1, '#0f172a');
    g.fillStyle = bg;
    g.fillRect(0, BAR_Y - 4, W, H - BAR_Y + 4);
    TOOLS.forEach((tl, n) => {
      const b = slot(n);
      const sel = tool === tl;
      const cost = tl === 'land' ? { wood: 0, stone: landCost(s) } : tl === 'clear' ? { wood: 0, stone: 0 } : COST[tl];
      const ok = s.wood >= cost.wood && s.stone >= cost.stone;
      g.fillStyle = sel ? '#134e4a' : '#1e293b';
      roundRectPath(g, b.x, b.y, b.w, b.h, 10);
      g.fill();
      g.strokeStyle = sel ? '#2dd4bf' : 'rgba(148,163,184,0.25)';
      g.lineWidth = sel ? 2 : 1;
      g.stroke();
      g.globalAlpha = ok ? 1 : 0.45;
      g.save();
      g.beginPath();
      g.rect(b.x, b.y, b.w, b.h);
      g.clip();
      if (tl === 'land') {
        g.fillStyle = '#6fbf5a';
        diamond(g, b.x + b.w / 2, b.y + 20, 13, 6.5);
        g.fill();
        g.fillStyle = '#7c5a3c';
        g.fillRect(b.x + b.w / 2 - 1, b.y + 6, 2, 8);
        g.fillStyle = '#fff';
        g.font = '800 14px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillText('+', b.x + b.w / 2, b.y + 9);
      } else if (tl === 'clear') {
        g.strokeStyle = '#f87171';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(b.x + b.w / 2 - 7, b.y + 11);
        g.lineTo(b.x + b.w / 2 + 7, b.y + 25);
        g.moveTo(b.x + b.w / 2 + 7, b.y + 11);
        g.lineTo(b.x + b.w / 2 - 7, b.y + 25);
        g.stroke();
      } else {
        g.translate(b.x + b.w / 2, b.y + 26);
        g.scale(tl === 'beacon' ? 0.45 : tl === 'spire' ? 0.6 : 0.85, tl === 'beacon' ? 0.45 : tl === 'spire' ? 0.6 : 0.85);
        drawBuilding(g, tl, 0, 0, n, 0, []);
      }
      g.restore();
      g.textAlign = 'center';
      g.fillStyle = '#e2e8f0';
      g.font = '700 9.5px system-ui, sans-serif';
      g.fillText(S.tools[tl][0], b.x + b.w / 2, b.y + 38, b.w - 4);
      g.fillStyle = '#94a3b8';
      g.font = '600 9px system-ui, sans-serif';
      const c = [cost.wood ? `${cost.wood}w` : '', cost.stone ? `${cost.stone}s` : ''].filter(Boolean).join(' ');
      if (c) g.fillText(c, b.x + b.w / 2, b.y + 50);
      g.globalAlpha = 1;
    });
  };

  const slot = (n: number) => ({ x: 4 + (n % 6) * 59, y: BAR_Y + 4 + Math.floor(n / 6) * 61, w: 56, h: 57 });

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawWorld(g);
    drawHud(g);
  };

  const loop = createLoop(update, render, 1 / 60);

  const tileAt = (x: number, y: number) => {
    const bob = rm() ? 0 : Math.sin(time * 0.8) * 3;
    const wx = (x - W / 2) / view.z + view.x;
    const wy = (y - VIEW_CY) / view.z + view.y - bob;
    const u = (wx - OX) / TW;
    const v = (wy - OY) / TH;
    const c = Math.floor((u + v) / 2);
    const r = Math.floor((v - u) / 2);
    return c >= 0 && r >= 0 && c < N && r < N ? at(c, r) : -1;
  };

  const act = (i: number) => {
    if (i < 0 || s.phase !== 'play') return;
    const t = s.tiles[i]!;
    if (t.broken && tool !== 'clear') {
      if (armed === i || keyboard) {
        if (repair(s, i)) beep(ctx.settings.sound, 880, 90, 'triangle');
        else say(S.problems.wood!);
        armed = -1;
      } else {
        armed = i;
        say(S.repair);
      }
      handle([]);
      save();
      return;
    }
    armed = -1;
    if (!tool) {
      if (t.b) say(`${S.tools[t.b][0]} · ${S.tools[t.b][1]}`);
      return;
    }
    const why = problem(s, i, tool);
    if (why) {
      say(S.problems[why] ?? why);
      beep(ctx.settings.sound, 160, 60, 'square', 0.02);
      return;
    }
    handle(apply(s, i, tool));
    if (tool === 'land' || tool === 'clear') beep(ctx.settings.sound, 440, 70, 'triangle');
    save();
  };

  const setTool = (tl: Tool | null) => {
    tool = tool === tl ? null : tl;
    armed = -1;
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = restored ? null : readJSON<HavenState | null>(SAVE, null);
    restored = true;
    if (saved && saved.phase === 'play' && saved.tiles?.length === N * N) {
      s = saved;
      say(S.day(s.day + 1, S.seasons[season(s.day)]!, year(s.day)), 3);
    } else {
      s = createHaven(Date.now());
      writeJSON(SAVE, null);
    }
    tool = null;
    speed = 1;
    walkers = [];
    smoke = [];
    drops = [];
    ships = [];
    rain = 0;
    endT = -1;
    ended = false;
    lastStatus = '';
    report();
    render();
  };
  reset();
  if (import.meta.env.DEV) (window as unknown as { __haven?: () => HavenState }).__haven = () => s;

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
      if (!loop.running) return;
      if (a.type === 'pointer' && a.phase === 'up') {
        keyboard = false;
        const { x, y } = a;
        if (x >= SPEED.x && x <= SPEED.x + SPEED.w && y >= SPEED.y && y <= SPEED.y + SPEED.h) {
          speed = speed === 4 ? 1 : speed * 2;
          return;
        }
        if (y >= BAR_Y) {
          TOOLS.forEach((tl, n) => {
            const b = slot(n);
            if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) setTool(tl);
          });
          return;
        }
        act(tileAt(x, y));
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        // Arrows follow the grid's axes: up and down along one diagonal, left and right along the other.
        const c = cur % N;
        const r = Math.floor(cur / N);
        const [dc, dr] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[a.dir];
        cur = at(Math.max(0, Math.min(N - 1, c + dc!)), Math.max(0, Math.min(N - 1, r + dr!)));
      } else if (a.type === 'primary') {
        keyboard = true;
        act(cur);
      } else if (a.type === 'digit') {
        if (a.erase) speed = speed === 4 ? 1 : speed * 2;
        else setTool(a.value === 0 ? 'clear' : TOOLS[a.value - 1]!);
      } else if (a.type === 'key') {
        const all: (Tool | null)[] = [null, ...TOOLS];
        const n = all.indexOf(tool);
        tool = all[(n + (a.key === 'e' ? 1 : all.length - 1)) % all.length]!;
        armed = -1;
      }
    },
    dispose: () => {
      loop.stop();
      if (s.phase === 'play') save();
    },
  };
}
