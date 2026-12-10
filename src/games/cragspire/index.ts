import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  batPos,
  biome,
  buy,
  campSpot,
  COLS,
  createRun,
  generate,
  MAX_HEARTS,
  PH,
  priceOf,
  PW,
  ROWS,
  score,
  SHOP,
  spawnAt,
  step,
  T,
  tileAt,
  TS,
  ventOn,
  windAt,
  type Ev,
  type Run,
} from './logic';

export const W = 360;
export const H = 640;
const PAL = [
  { sky: ['#38bdf8', '#e0f2fe'], rock: '#78716c', dark: '#44403c', top: '#4ade80', far: '#60a5fa', near: '#16a34a' },
  { sky: ['#1e3a8a', '#7dd3fc'], rock: '#64748b', dark: '#334155', top: '#f8fafc', far: '#93c5fd', near: '#cbd5e1' },
  { sky: ['#1e293b', '#64748b'], rock: '#52525b', dark: '#27272a', top: '#a1a1aa', far: '#475569', near: '#3f3f46' },
  { sky: ['#0c0a09', '#9a3412'], rock: '#292524', dark: '#0c0a09', top: '#f97316', far: '#7c2d12', near: '#431407' },
];
interface Save {
  seed: number;
  skills: Run['skills'];
  gems: number;
  camp: number;
  best: number;
  deaths: number;
  time: number;
  taken: number[];
}

const mix = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i]! - v) * k)).join(',')})`;
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function createCragspire(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `cragspire:save:${diff()}`;
  let r: Run = createRun(Date.now() | 0, diff());
  let cam = 0;
  let time = 0;
  let shop = false;
  let lastBiome = 0;
  const held = { left: false, right: false, jump: false };
  let jumpPress = false;
  let dashPress = false;
  let banner: { text: string; sub?: string; life: number } | null = null;
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let weather: { x: number; y: number; s: number }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let trail: { x: number; y: number }[] = [];
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const sy = (y: number) => H - (y - cam);

  const save = () => {
    if (ended) return;
    const orig = generate(r.seed, r.diff).gems;
    const taken = [...orig].filter((k) => !r.world.gems.has(k));
    const sv: Save = { seed: r.seed, skills: r.skills, gems: r.gems, camp: r.camp, best: r.best, deaths: r.deaths, time: r.time, taken };
    writeJSON(key(), sv);
  };
  const status = () => {
    ctx.onScore(score(r));
    const st = S.status(Math.floor(r.p.y / TS), r.gems);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const atCamp = () => r.camp > 1 && r.p.ground && Math.floor(r.p.y / TS) === r.camp && !r.won;
  const burst = (x: number, y: number, n: number, col: string, sp = 120) => {
    if (rm()) return;
    for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * sp, vy: Math.random() * sp, life: 0, col });
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e === 'jump') beep(snd(), 440, 60, 'square', 0.025);
      else if (e === 'double') {
        beep(snd(), 660, 70, 'square', 0.025);
        burst(r.p.x, r.p.y, 8, '#fff');
      } else if (e === 'land') beep(snd(), 120, 30, 'sine', 0.02);
      else if (e === 'gem') {
        beep(snd(), 1320 + (r.gems % 4) * 110, 60, 'triangle', 0.04);
        burst(r.p.x, r.p.y + 12, 6, '#67e8f9');
      } else if (e === 'hurt') {
        beep(snd(), 160, 160, 'sawtooth', 0.05);
        haptic(ctx.settings.vibration, 60);
      } else if (e === 'die') {
        banner = { text: S.fell, life: 0 };
        beep(snd(), 110, 400, 'sawtooth', 0.05);
        haptic(ctx.settings.vibration, [80, 50, 80]);
        cam = r.p.y - 260;
      } else if (e === 'spring') beep(snd(), 880, 120, 'triangle', 0.04);
      else if (e === 'dash') {
        beep(snd(), 300, 90, 'sawtooth', 0.03);
      } else if (e === 'crumble') beep(snd(), 90, 120, 'square', 0.02);
      else if (e === 'camp') {
        banner = { text: S.campLit(r.camp), life: 0 };
        for (let k = 0; k < 3; k++) beep(snd(), 392 * 2 ** (k / 3), 160, 'triangle', 0.04);
        burst(r.p.x, r.p.y, 20, '#fb923c', 160);
        save();
      } else if (e === 'win') {
        banner = { text: S.summit, sub: S.summitSub(clock(r.time)), life: 0 };
        for (let k = 0; k < 6; k++) beep(snd(), 523 * 2 ** (k / 5), 200, 'triangle', 0.05);
        save();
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
  const button = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, opts: { off?: boolean; font?: string } = {}) => {
    c.globalAlpha = opts.off ? 0.45 : 1;
    c.fillStyle = col;
    roundRectPath(c, x, y, w, h, 10);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(c, x, y, w, h / 2, 10);
    c.fill();
    if (kb && hits.length === focus) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 10);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  const palAt = (row: number) => {
    const b = biome(row);
    const k = Math.max(0, Math.min(1, (row - (b + 1) * 200 + 25) / 25));
    const a = PAL[b]!;
    const n = PAL[Math.min(3, b + 1)]!;
    return { a, n, k: b < 3 ? k : 0 };
  };

  const drawBackground = (c: CanvasRenderingContext2D) => {
    const row = Math.max(0, (cam + H / 2) / TS);
    const { a, n, k } = palAt(row);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, mix(a.sky[0]!, n.sky[0]!, k));
    g.addColorStop(1, mix(a.sky[1]!, n.sky[1]!, k));
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const bi = biome(row);
    if (bi >= 1) {
      for (let i = 0; i < 40; i++) {
        c.globalAlpha = (bi === 3 ? 0.3 : 0.5) * (0.6 + 0.4 * Math.sin(time * 2 + i));
        c.fillStyle = '#fff';
        c.fillRect((i * 97) % W, (i * 53 + cam * 0.02) % (H * 0.6), 1.5, 1.5);
      }
      c.globalAlpha = 1;
    }
    if (bi === 1 && !rm()) {
      // Aurora.
      for (let band = 0; band < 3; band++) {
        c.strokeStyle = `rgba(${band ? '167,139,250' : '52,211,153'},0.18)`;
        c.lineWidth = 18;
        c.beginPath();
        for (let x = 0; x <= W; x += 20) {
          const y = 90 + band * 26 + Math.sin(x * 0.02 + time * 0.4 + band) * 18;
          if (x === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
    }
    // Parallax ranges.
    for (const [layer, speed, base, col] of [
      [0, 0.06, 0.55, mix(a.far, n.far, k)],
      [1, 0.15, 0.75, mix(a.near, n.near, k)],
    ] as [number, number, number, string][]) {
      c.fillStyle = col;
      c.globalAlpha = layer ? 0.55 : 0.4;
      c.beginPath();
      const off = (cam * speed) % 400;
      const y0 = H * base + off * 0.5;
      c.moveTo(0, H);
      for (let x = 0; x <= W; x += 12) c.lineTo(x, y0 - Math.abs(Math.sin(x * 0.011 + layer * 2)) * 110 - Math.sin(x * 0.05 + layer) * 14);
      c.lineTo(W, H);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  const drawTiles = (c: CanvasRenderingContext2D) => {
    const w = r.world;
    const r0 = Math.max(0, Math.floor(cam / TS) - 1);
    const r1 = Math.min(ROWS - 1, Math.ceil((cam + H) / TS) + 1);
    for (let row = r0; row <= r1; row++) {
      const { a, n, k } = palAt(row);
      const rock = mix(a.rock, n.rock, k);
      const dark = mix(a.dark, n.dark, k);
      const top = mix(a.top, n.top, k);
      const y = sy((row + 1) * TS);
      for (let col = 0; col < COLS; col++) {
        const t = tileAt(w, col, row);
        const x = col * TS;
        if (t === T.Empty) continue;
        if (t === T.Rock || t === T.Ice || t === T.Crumble) {
          const shake = t === T.Crumble && r.crumble.has(row * COLS + col) && !rm() ? Math.sin(time * 60) * 1.5 : 0;
          const edge = col === 0 || col === COLS - 1;
          c.fillStyle = t === T.Ice ? '#7dd3fc' : t === T.Crumble ? '#92400e' : edge ? dark : rock;
          c.fillRect(x + shake, y, TS, TS);
          c.fillStyle = 'rgba(0,0,0,0.18)';
          c.fillRect(x + shake, y + TS - 6, TS, 6);
          if (!edge && tileAt(w, col, row + 1) === T.Empty) {
            c.fillStyle = t === T.Ice ? '#e0f2fe' : t === T.Crumble ? '#b45309' : top;
            c.fillRect(x + shake, y, TS, 5);
            if (t === T.Rock && biome(row) === 0) {
              c.fillStyle = '#22c55e';
              for (let g = 3; g < TS; g += 7) c.fillRect(x + g, y - 3, 2, 4);
            }
          }
          if (t === T.Ice) {
            c.fillStyle = 'rgba(255,255,255,0.5)';
            c.fillRect(x + 6, y + 9, 10, 2);
          } else if (t === T.Crumble) {
            c.strokeStyle = 'rgba(0,0,0,0.4)';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(x + shake + 8, y + 5);
            c.lineTo(x + shake + 14, y + 16);
            c.lineTo(x + shake + 22, y + 22);
            c.stroke();
          } else if (edge) {
            c.fillStyle = 'rgba(255,255,255,0.05)';
            c.fillRect(x + ((row * 7) % 20), y + ((row * 11) % 20), 8, 4);
          }
        } else if (t === T.Ledge) {
          c.fillStyle = '#a16207';
          c.fillRect(x, y, TS, 7);
          c.fillStyle = '#713f12';
          c.fillRect(x + 4, y + 7, 3, 8);
          c.fillRect(x + TS - 7, y + 7, 3, 8);
        } else if (t === T.Spike) {
          c.fillStyle = '#e2e8f0';
          for (let s = 0; s < 3; s++) {
            c.beginPath();
            c.moveTo(x + s * 10, y + TS);
            c.lineTo(x + s * 10 + 5, y + TS - 14);
            c.lineTo(x + s * 10 + 10, y + TS);
            c.fill();
          }
        } else if (t === T.Vent) {
          c.fillStyle = '#1c1917';
          c.fillRect(x + 5, y + TS - 6, TS - 10, 6);
          if (ventOn(r.t, col, row)) {
            const fl = rm() ? 1 : 0.8 + Math.random() * 0.4;
            const gr = c.createLinearGradient(0, y + TS, 0, y - 10);
            gr.addColorStop(0, '#fde047');
            gr.addColorStop(0.5, '#f97316');
            gr.addColorStop(1, 'rgba(220,38,38,0)');
            c.fillStyle = gr;
            c.beginPath();
            c.moveTo(x + 6, y + TS - 4);
            c.quadraticCurveTo(x + TS / 2, y - 14 * fl, x + TS - 6, y + TS - 4);
            c.fill();
          } else {
            c.fillStyle = 'rgba(249,115,22,0.5)';
            c.fillRect(x + 10, y + TS - 8, TS - 20, 2);
          }
        }
      }
      // Gems on this row.
      for (let col = 1; col < COLS - 1; col++)
        if (w.gems.has(row * COLS + col)) {
          const gx = col * TS + TS / 2;
          const gy = sy(row * TS + TS / 2) + (rm() ? 0 : Math.sin(time * 3 + col) * 2);
          const sc = rm() ? 1 : Math.abs(Math.cos(time * 2 + row));
          c.fillStyle = '#22d3ee';
          c.beginPath();
          c.moveTo(gx, gy - 7);
          c.lineTo(gx + 6 * sc, gy);
          c.lineTo(gx, gy + 7);
          c.lineTo(gx - 6 * sc, gy);
          c.closePath();
          c.fill();
          c.fillStyle = 'rgba(255,255,255,0.7)';
          c.fillRect(gx - 1, gy - 4, 2, 3);
        }
    }
    // Campfires and height markers.
    for (const row of w.camps) {
      const y = sy(row * TS);
      if (y < -40 || y > H + 40) continue;
      const cs = campSpot(w, row);
      const x = tileAt(w, Math.floor((cs + 26) / TS), row - 1) !== T.Empty ? cs + 26 : cs - 26;
      const lit = row <= r.camp;
      c.fillStyle = '#78350f';
      c.save();
      c.translate(x, y - 3);
      c.rotate(0.3);
      c.fillRect(-10, -2, 20, 5);
      c.rotate(-0.6);
      c.fillRect(-10, -2, 20, 5);
      c.restore();
      if (lit) {
        const f = rm() ? 1 : 0.85 + Math.sin(time * 14) * 0.1 + Math.sin(time * 23) * 0.05;
        const glow = c.createRadialGradient(x, y - 10, 0, x, y - 10, 60);
        glow.addColorStop(0, 'rgba(251,146,60,0.45)');
        glow.addColorStop(1, 'rgba(251,146,60,0)');
        c.fillStyle = glow;
        c.fillRect(x - 60, y - 70, 120, 120);
        c.fillStyle = '#f97316';
        c.beginPath();
        c.moveTo(x - 8, y - 4);
        c.quadraticCurveTo(x, y - 30 * f, x + 8, y - 4);
        c.fill();
        c.fillStyle = '#fde047';
        c.beginPath();
        c.moveTo(x - 4, y - 4);
        c.quadraticCurveTo(x, y - 16 * f, x + 4, y - 4);
        c.fill();
      }
      text(c, S.height(row), x + 24, y - 12, '800 10px system-ui, sans-serif', lit ? '#fed7aa' : 'rgba(255,255,255,0.6)', 'left');
    }
    // Bats.
    for (const b of w.bats) {
      const [bx, by] = batPos(b, r.t);
      const y = sy(by);
      if (y < -20 || y > H + 20) continue;
      const flap = rm() ? 0.5 : Math.abs(Math.sin(time * 12 + b.phase));
      c.fillStyle = biome(b.row) === 3 ? '#7f1d1d' : '#312e81';
      c.beginPath();
      c.moveTo(bx, y);
      c.lineTo(bx - 14, y - 8 * flap);
      c.lineTo(bx - 6, y + 2);
      c.lineTo(bx + 6, y + 2);
      c.lineTo(bx + 14, y - 8 * flap);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(bx, y + 1, 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fde047';
      c.fillRect(bx - 3, y - 1, 2, 2);
      c.fillRect(bx + 1, y - 1, 2, 2);
    }
  };

  const drawPlayer = (c: CanvasRenderingContext2D) => {
    const p = r.p;
    if (p.hurtT > 0 && Math.floor(time * 16) % 2 && !rm()) return;
    const x = p.x;
    const y = sy(p.y);
    // Dash trail.
    trail.forEach((t, i) => {
      c.globalAlpha = (i / trail.length) * 0.3;
      c.fillStyle = '#e0f2fe';
      c.fillRect(t.x - PW / 2, sy(t.y) - PH, PW, PH);
    });
    c.globalAlpha = 1;
    const run = p.ground && Math.abs(p.vx) > 20 && !rm() ? Math.sin(time * 20) * 4 : 0;
    // Scarf streams behind.
    const sw = Math.sin(time * 10) * 2;
    c.strokeStyle = '#dc2626';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, y - PH + 8);
    c.quadraticCurveTo(x - p.facing * 10, y - PH + 6 + sw - p.vy * 0.01, x - p.facing * (18 + Math.abs(p.vx) * 0.04), y - PH + 10 + sw - p.vy * 0.02);
    c.stroke();
    // Legs.
    c.strokeStyle = '#1e3a8a';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x - 3, y - 9);
    c.lineTo(x - 3 + run, y);
    c.moveTo(x + 3, y - 9);
    c.lineTo(x + 3 - run, y);
    c.stroke();
    // Pack and body.
    c.fillStyle = '#854d0e';
    roundRectPath(c, x - p.facing * 9 - 4, y - 20, 8, 11, 2);
    c.fill();
    c.fillStyle = '#ea580c';
    roundRectPath(c, x - 6, y - 20, 12, 12, 3);
    c.fill();
    c.fillStyle = '#fcd9b6';
    c.beginPath();
    c.arc(x + p.facing * 1, y - 24, 5.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1e3a8a';
    c.beginPath();
    c.arc(x + p.facing * 1, y - 26, 5.5, Math.PI, 0);
    c.fill();
    c.fillStyle = '#0f172a';
    c.fillRect(x + p.facing * 3 - 1, y - 25, 2, 2);
  };

  const drawHud = (c: CanvasRenderingContext2D) => {
    const m = Math.floor(r.p.y / TS);
    c.fillStyle = 'rgba(15,23,42,0.6)';
    roundRectPath(c, 8, 8, W - 16, 40, 12);
    c.fill();
    text(c, S.height(m), 20, 22, '900 18px system-ui, sans-serif', '#fff');
    text(c, `${S.biomes[biome(m)]} · ${S.best(r.best)}`, 20, 39, '700 9px system-ui, sans-serif', '#cbd5e1', 'left', 150);
    for (let i = 0; i < r.skills.hearts; i++) text(c, i < r.hearts ? '❤' : '♡', W - 120 + i * 15, 22, '900 13px system-ui, sans-serif', i < r.hearts ? '#f43f5e' : '#64748b', 'center');
    text(c, `💎 ${r.gems}`, W - 20, 39, '800 11px system-ui, sans-serif', '#67e8f9', 'right');
    text(c, clock(r.time), W - 20, 22, '700 10px system-ui, sans-serif', '#94a3b8', 'right');
    // Climb progress strip on the right edge.
    c.fillStyle = 'rgba(15,23,42,0.4)';
    c.fillRect(W - 6, 60, 3, 380);
    c.fillStyle = '#fb923c';
    c.fillRect(W - 7, 60 + 380 * (1 - r.camp / ROWS) - 1, 5, 2);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(W - 4.5, 60 + 380 * (1 - Math.min(1, m / ROWS)), 3.5, 0, Math.PI * 2);
    c.fill();
    const wind = windAt(m, r.t);
    if (Math.abs(wind) > 20) text(c, wind > 0 ? '💨 →' : '← 💨', W / 2, 66, '800 12px system-ui, sans-serif', 'rgba(255,255,255,0.8)', 'center');
    if (r.camp === 1 && r.best < 6) {
      c.fillStyle = 'rgba(15,23,42,0.8)';
      roundRectPath(c, 20, 60, W - 40, 30, 10);
      c.fill();
      text(c, S.hint, W / 2, 75, '700 10px system-ui, sans-serif', '#fff', 'center', W - 50);
    }
    if (atCamp() && !shop) button(c, W - 110, 58, 96, 34, S.rest, '#c2410c', () => {
      shop = true;
      focus = 0;
    });
    if (banner) {
      c.globalAlpha = Math.max(0, Math.min(1, 3 - banner.life));
      text(c, banner.text, W / 2, 150, '900 22px Georgia, serif', '#fff7ed', 'center', W - 20);
      if (banner.sub) text(c, banner.sub, W / 2, 178, '700 13px system-ui, sans-serif', '#fed7aa', 'center');
      c.globalAlpha = 1;
    }
  };

  const drawShop = (c: CanvasRenderingContext2D) => {
    hits = [];
    c.fillStyle = 'rgba(12,10,9,0.72)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#1c1917';
    roundRectPath(c, 16, 110, W - 32, 400, 16);
    c.fill();
    c.strokeStyle = '#c2410c';
    c.lineWidth = 2;
    c.stroke();
    text(c, S.shopTitle, W / 2, 138, '900 18px Georgia, serif', '#fed7aa', 'center');
    text(c, `💎 ${r.gems}`, W / 2, 162, '800 13px system-ui, sans-serif', '#67e8f9', 'center');
    let y = 180;
    for (const it of SHOP) {
      const [name, desc] = S.items[it.id]!;
      const owned = it.id === 'heart' ? r.skills.hearts >= MAX_HEARTS : r.skills[it.id];
      const cost = priceOf(r, it.id);
      c.fillStyle = 'rgba(255,255,255,0.05)';
      roundRectPath(c, 28, y, W - 56, 60, 10);
      c.fill();
      text(c, it.id === 'heart' ? `${name} (${r.skills.hearts}/${MAX_HEARTS})` : name, 40, y + 20, '800 13px system-ui, sans-serif', '#fff', 'left', 190);
      text(c, desc, 40, y + 40, '600 10px system-ui, sans-serif', '#a8a29e', 'left', 190);
      button(c, W - 112, y + 12, 72, 36, owned ? S.owned : `💎 ${cost}`, '#0e7490', () => {
        if (buy(r, it.id)) {
          beep(snd(), 988, 120, 'triangle', 0.05);
          save();
        }
      }, { off: owned || r.gems < cost });
      y += 68;
    }
    button(c, 70, 456, W - 140, 42, S.climb, '#c2410c', () => {
      shop = false;
      focus = 0;
    });
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    drawBackground(c);
    drawTiles(c);
    drawPlayer(c);
    for (const p of parts) {
      c.globalAlpha = Math.max(0, 1 - p.life);
      c.fillStyle = p.col;
      c.fillRect(p.x - 2, sy(p.y) - 2, 4, 4);
    }
    c.globalAlpha = 1;
    // Weather by biome.
    const bi = biome(Math.floor(r.p.y / TS));
    if (!rm())
      for (const w of weather) {
        if (bi === 1) {
          c.fillStyle = 'rgba(255,255,255,0.8)';
          c.fillRect(w.x, w.y, 2, 2);
        } else if (bi === 2) {
          c.strokeStyle = 'rgba(203,213,225,0.35)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(w.x, w.y);
          c.lineTo(w.x - 4, w.y + 12);
          c.stroke();
        } else if (bi === 3) {
          c.fillStyle = `rgba(251,146,60,${0.4 + 0.4 * Math.sin(w.s + time * 4)})`;
          c.fillRect(w.x, w.y, 2, 2);
        }
      }
    drawHud(c);
    if (shop) drawShop(c);
    if (r.won && banner === null) {
      hits = [];
      c.fillStyle = 'rgba(12,10,9,0.6)';
      c.fillRect(0, 0, W, H);
      text(c, S.summit, W / 2, 230, '900 32px Georgia, serif', '#fde68a', 'center');
      text(c, S.summitSub(clock(r.time)), W / 2, 270, '700 14px system-ui, sans-serif', '#fff', 'center');
      text(c, `💎 ${r.gems} · ☠ ${r.deaths}`, W / 2, 298, '700 13px system-ui, sans-serif', '#cbd5e1', 'center');
      button(c, 80, 340, W - 160, 50, S.finish, '#16a34a', finish);
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(r.best, r.won, clock(r.time)));
    loop.stop();
    render();
    ctx.onGameOver(score(r));
  };

  const update = (dt: number) => {
    time += dt;
    if (!shop) {
      const ev = step(r, Math.min(dt, 1 / 30), {
        dir: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        jump: jumpPress,
        jumpHeld: held.jump,
        dash: dashPress,
      });
      jumpPress = false;
      dashPress = false;
      handle(ev);
    }
    const p = r.p;
    if (p.dashT > 0) trail.push({ x: p.x, y: p.y });
    else if (trail.length) trail.shift();
    if (trail.length > 6) trail.shift();
    const target = Math.max(-40, p.y - 260);
    cam += (target - cam) * Math.min(1, dt * 6);
    const bi = biome(Math.floor(p.y / TS));
    if (bi !== lastBiome && bi > lastBiome) {
      banner = { text: S.enter(S.biomes[bi]!), life: 0 };
      beep(snd(), 330, 400, 'triangle', 0.04);
    }
    lastBiome = Math.max(lastBiome, bi);
    if (banner) {
      banner.life += dt;
      if (banner.life > 3 && !r.won) banner = null;
      else if (r.won && banner.life > 3) banner = null;
    }
    for (const q of parts) {
      q.life += dt * 1.4;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy -= 300 * dt;
    }
    parts = parts.filter((q) => q.life < 1);
    if (!rm()) {
      while (weather.length < (bi === 0 ? 0 : 60)) weather.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 6 });
      if (bi === 0) weather = [];
      const wind = windAt(Math.floor(p.y / TS), r.t);
      for (const w of weather) {
        if (bi === 3) {
          w.y -= 30 * dt;
          w.x += Math.sin(time + w.s) * 10 * dt;
        } else {
          w.y += (bi === 2 ? 420 : 40) * dt;
          w.x += (wind * 0.6 + (bi === 1 ? Math.sin(time + w.s) * 15 : 0)) * dt;
        }
        if (w.y > H) w.y -= H;
        if (w.y < 0) w.y += H;
        if (w.x > W) w.x -= W;
        if (w.x < 0) w.x += W;
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const sv = restored.has(k) ? null : readJSON<Save | null>(k, null);
    restored.add(k);
    if (sv && typeof sv.seed === 'number' && sv.skills && Array.isArray(sv.taken)) {
      r = createRun(sv.seed, diff());
      Object.assign(r, { skills: sv.skills, gems: sv.gems, camp: sv.camp, best: sv.best, deaths: sv.deaths, time: sv.time });
      for (const t of sv.taken) r.world.gems.delete(t);
      r.hearts = r.skills.hearts;
      r.p = spawnAt(r.camp);
      r.p.x = campSpot(r.world, r.camp);
    } else {
      r = createRun(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    cam = r.p.y - 260;
    lastBiome = biome(r.camp);
    shop = false;
    banner = null;
    parts = [];
    weather = [];
    trail = [];
    held.left = held.right = held.jump = false;
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __crag: () => r });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.left = held.right = held.jump = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase !== 'down') return;
        for (let i = hits.length - 1; i >= 0; i--) {
          const h = hits[i]!;
          if (a.x >= h.x && a.x <= h.x + h.w && a.y >= h.y && a.y <= h.y + h.h) {
            if (!h.off) h.on();
            return;
          }
        }
        return;
      }
      const menu = shop || r.won;
      if (menu) {
        kb = true;
        if (a.type === 'direction' && a.pressed) {
          const n = Math.max(1, hits.length);
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
        } else if (a.type === 'primary') {
          const h = hits[Math.min(focus, hits.length - 1)];
          if (h && !h.off) h.on();
        }
        return;
      }
      if (a.type === 'direction') {
        if (a.dir === 'left') held.left = a.pressed;
        else if (a.dir === 'right') held.right = a.pressed;
        else if (a.dir === 'up') {
          if (a.pressed && !held.jump) jumpPress = true;
          held.jump = a.pressed;
        } else if (a.dir === 'down' && a.pressed) dashPress = true;
      } else if (a.type === 'primary') {
        if (!held.jump) jumpPress = true;
        held.jump = true;
      } else if (a.type === 'primaryUp') held.jump = false;
      else if (a.type === 'key' && atCamp()) {
        shop = true;
        focus = 0;
        kb = true;
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
