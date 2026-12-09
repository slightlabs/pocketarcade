import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  capacity,
  CELL,
  COLS,
  createSub,
  dive,
  DOCK,
  lampR,
  maxAir,
  MAX_UP,
  rescue,
  ROWS,
  safeDepth,
  score,
  step,
  SURFACE,
  upCost,
  upgrade,
  UPS,
  VALUE,
  WORLD_H,
  WORLD_W,
  zoneOf,
  type Ev,
  type Loot,
  type Sub,
} from './logic';

export const W = 360;
export const H = 640;
const ROCK = [
  ['#a16207', '#713f12', '#fde68a'],
  ['#3f6212', '#1a2e05', '#a3e635'],
  ['#1e3a8a', '#0f172a', '#60a5fa'],
  ['#3b0764', '#09090b', '#c084fc'],
];
const WATER = ['#38bdf8', '#0e7490', '#1e3a8a', '#0b1027', '#020208'];
const LOOT_COL: Record<Loot, string> = {
  shell: '#f9a8d4',
  pearl: '#f8fafc',
  gold: '#facc15',
  gem: '#22d3ee',
  relic: '#fbbf24',
};
const meters = (y: number) => Math.max(0, Math.round((y - SURFACE) / CELL) * 2);

interface Btn {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  right?: string;
  on: () => void;
  off?: boolean;
  main?: boolean;
}

export default function createDeepwake(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `deepwake:save:${diff()}`;
  let s: Sub = createSub(Date.now() | 0, diff());
  const restored = new Set<string>();
  const held = new Set<Direction>();
  let stick: { ax: number; ay: number; x: number; y: number } | null = null;
  let cam = { x: 0, y: 0 };
  let time = 0;
  let shake = 0;
  let flash = 0;
  let bubbles: { x: number; y: number; r: number; life: number }[] = [];
  let sparks: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    col: string;
  }[] = [];
  let floats: {
    x: number;
    y: number;
    text: string;
    col: string;
    life: number;
  }[] = [];
  let toast: { text: string; col: string; life: number } | null = null;
  let airBeep = 0;
  let face = 1;
  let btns: Btn[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let lostAir = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => writeJSON(key(), ended || s.phase === 'won' ? null : s);
  const say = (text: string, col = '#f8fafc') => (toast = { text, col, life: 0 });
  const status = () => {
    ctx.onScore(score(s));
    const st = S.status(s.relics, s.money);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'grab' && e.k) {
        floats.push({
          x: e.x,
          y: e.y,
          text: `+${VALUE[e.k]}`,
          col: LOOT_COL[e.k],
          life: 0,
        });
        for (let k = 0; k < (rm() ? 3 : 10); k++) {
          const a = Math.random() * Math.PI * 2;
          sparks.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 70,
            vy: Math.sin(a) * 70,
            life: 0,
            col: LOOT_COL[e.k],
          });
        }
        beep(snd(), 880 + VALUE[e.k] * 2, 70, 'triangle', 0.04);
      } else if (e.t === 'relic') {
        say(S.relicFound, '#fde047');
        for (let k = 0; k < (rm() ? 6 : 30); k++) {
          const a = Math.random() * Math.PI * 2;
          sparks.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * 120,
            vy: Math.sin(a) * 120,
            life: 0,
            col: '#fde047',
          });
        }
        for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 140, 'triangle', 0.05);
        haptic(ctx.settings.vibration, [30, 40, 30]);
      } else if (e.t === 'full') say(S.full, '#fca5a5');
      else if (e.t === 'hurt') {
        shake = 0.6;
        flash = 0.4;
        beep(snd(), 140, 160, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 50);
      } else if (e.t === 'bump') {
        shake = Math.max(shake, 0.3);
        beep(snd(), 90, 80, 'square', 0.04);
      } else if (e.t === 'crush') {
        say(S.crush, '#fca5a5');
        beep(snd(), 70, 300, 'sawtooth', 0.04);
      } else if (e.t === 'lost') {
        lostAir = s.air <= 0;
        beep(snd(), 110, 700, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, [80, 60, 120]);
        save();
      }
    }
  };

  // ---- drawing ------------------------------------------------------------

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };

  const drawLoot = (g: CanvasRenderingContext2D, k: Loot, x: number, y: number) => {
    const bob = Math.sin(time * 2 + x) * 1.5;
    y += bob;
    if (k === 'shell') {
      g.fillStyle = '#f9a8d4';
      g.beginPath();
      g.moveTo(x - 6, y + 4);
      g.quadraticCurveTo(x, y - 10, x + 6, y + 4);
      g.closePath();
      g.fill();
      g.strokeStyle = '#be185d';
      g.lineWidth = 1;
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(x, y + 4);
        g.lineTo(x + i * 4, y - 3);
        g.stroke();
      }
    } else if (k === 'pearl') {
      g.fillStyle = '#64748b';
      g.beginPath();
      g.ellipse(x, y + 3, 8, 3.5, 0, 0, Math.PI * 2);
      g.fill();
      const pg = g.createRadialGradient(x - 1.5, y - 1.5, 0.5, x, y, 5);
      pg.addColorStop(0, '#fff');
      pg.addColorStop(1, '#cbd5e1');
      g.fillStyle = pg;
      g.beginPath();
      g.arc(x, y, 4.5, 0, Math.PI * 2);
      g.fill();
    } else if (k === 'gold') {
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i % 2 ? '#eab308' : '#fde047';
        g.beginPath();
        g.ellipse(x + (i - 1) * 2, y + 4 - i * 3, 6, 2.5, 0, 0, Math.PI * 2);
        g.fill();
      }
    } else if (k === 'gem') {
      g.fillStyle = '#22d3ee';
      g.beginPath();
      g.moveTo(x, y - 7);
      g.lineTo(x + 6, y - 1);
      g.lineTo(x, y + 6);
      g.lineTo(x - 6, y - 1);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath();
      g.moveTo(x, y - 7);
      g.lineTo(x + 2, y - 1);
      g.lineTo(x - 6, y - 1);
      g.closePath();
      g.fill();
    } else {
      g.fillStyle = '#b45309';
      roundRectPath(g, x - 7, y - 2, 14, 8, 2);
      g.fill();
      g.fillStyle = '#fbbf24';
      g.beginPath();
      g.arc(x, y - 4, 5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#78350f';
      g.fillRect(x - 2.5, y - 5, 1.5, 1.5);
      g.fillRect(x + 1, y - 5, 1.5, 1.5);
    }
  };

  const drawSub = (g: CanvasRenderingContext2D, x: number, y: number) => {
    g.save();
    g.translate(x, y);
    g.scale(face, 1);
    if (s.hurtT > 0 && Math.floor(time * 12) % 2) g.globalAlpha = 0.5;
    const bg = g.createLinearGradient(0, -9, 0, 9);
    bg.addColorStop(0, '#fde047');
    bg.addColorStop(1, '#ca8a04');
    g.fillStyle = bg;
    g.beginPath();
    g.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#eab308';
    roundRectPath(g, -4, -14, 9, 7, 2);
    g.fill();
    g.fillStyle = '#a16207';
    g.fillRect(1, -18, 2, 5);
    g.fillStyle = '#0ea5e9';
    g.beginPath();
    g.arc(6, -1, 3.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#854d0e';
    g.lineWidth = 1.5;
    g.stroke();
    // Propeller.
    g.fillStyle = '#78716c';
    const p = Math.sin(time * 30) * 5;
    g.fillRect(-17, -p / 2 - 1, 3, p + 2);
    g.restore();
  };

  const drawCritter = (g: CanvasRenderingContext2D, k: 'jelly' | 'eel', x: number, y: number, vx: number, t: number, glow: boolean) => {
    if (k === 'jelly') {
      const pulse = 1 + Math.sin(t * 2.6) * 0.12;
      if (glow) {
        const gg = g.createRadialGradient(x, y, 0, x, y, 22);
        gg.addColorStop(0, 'rgba(236,72,153,0.45)');
        gg.addColorStop(1, 'rgba(236,72,153,0)');
        g.fillStyle = gg;
        g.beginPath();
        g.arc(x, y, 22, 0, Math.PI * 2);
        g.fill();
        return;
      }
      g.strokeStyle = 'rgba(244,114,182,0.7)';
      g.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(x + i * 3, y + 2);
        g.quadraticCurveTo(x + i * 3 + Math.sin(t * 3 + i) * 4, y + 10, x + i * 3, y + 16);
        g.stroke();
      }
      g.fillStyle = 'rgba(244,114,182,0.8)';
      g.beginPath();
      g.ellipse(x, y, 9 * pulse, 7 / pulse, 0, Math.PI, 0);
      g.fill();
      g.fillStyle = 'rgba(253,242,248,0.7)';
      g.beginPath();
      g.arc(x - 3, y - 3, 2, 0, Math.PI * 2);
      g.fill();
    } else {
      const dir = Math.sign(vx) || 1;
      if (glow) {
        g.fillStyle = 'rgba(163,230,53,0.9)';
        g.beginPath();
        g.arc(x + dir * 10, y - 2, 2, 0, Math.PI * 2);
        g.fill();
        return;
      }
      g.strokeStyle = '#4d7c0f';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 8; i++) {
        const px = x - dir * i * 3.4 + dir * 10;
        const py = y + Math.sin(t * 8 - i * 0.8) * 3;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.stroke();
      g.strokeStyle = '#a3e635';
      g.lineWidth = 2;
      g.stroke();
    }
  };

  const layout = () => {
    btns = [];
    if (s.phase === 'dock') {
      UPS.forEach((u, i) => {
        const lv = s.ups[u];
        const [name, desc] = S.ups[u]!;
        const maxed = lv >= MAX_UP;
        const cost = upCost(s, u);
        btns.push({
          x: 16,
          y: 250 + i * 54,
          w: W - 32,
          h: 48,
          label: `${name} ${'●'.repeat(lv)}${'○'.repeat(MAX_UP - lv)}`,
          sub: desc,
          right: maxed ? S.maxed : `${cost}`,
          off: maxed || s.money < cost,
          on: () => {
            if (upgrade(s, u)) {
              beep(snd(), 990, 90, 'triangle', 0.05);
              haptic(ctx.settings.vibration, 15);
              save();
            }
          },
        });
      });
      btns.push({
        x: 16,
        y: 528,
        w: W - 32,
        h: 52,
        label: S.dive,
        main: true,
        on: () => startDive(),
      });
      btns.push({
        x: 90,
        y: 590,
        w: W - 180,
        h: 36,
        label: S.end,
        on: () => finish(),
      });
    } else if (s.phase === 'lost') {
      btns.push({
        x: 40,
        y: 380,
        w: W - 80,
        h: 54,
        label: S.rescue(Math.min(s.money, 50 + s.dives * 10)),
        main: true,
        on: () => tow(),
      });
    } else if (s.phase === 'won')
      btns.push({
        x: 70,
        y: 400,
        w: W - 140,
        h: 54,
        label: S.finish,
        main: true,
        on: () => finish(),
      });
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const drawBtn = (g: CanvasRenderingContext2D, b: Btn, i: number) => {
    g.fillStyle = b.main ? '#0891b2' : b.off ? 'rgba(15,23,42,0.6)' : 'rgba(15,23,42,0.92)';
    roundRectPath(g, b.x, b.y, b.w, b.h, 12);
    g.fill();
    g.strokeStyle = kb && i === focus ? '#fff' : b.main ? '#67e8f9' : 'rgba(103,232,249,0.3)';
    g.lineWidth = kb && i === focus ? 3 : 1.5;
    g.stroke();
    const col = b.off && !b.right ? '#64748b' : '#f8fafc';
    if (b.sub) {
      text(g, b.label, b.x + 14, b.y + 17, '800 14px system-ui, sans-serif', col, 'left', b.w - 90);
      text(g, b.sub, b.x + 14, b.y + 34, '600 11px system-ui, sans-serif', '#94a3b8', 'left', b.w - 90);
      if (b.right) text(g, b.right, b.x + b.w - 14, b.y + b.h / 2, '900 15px system-ui, sans-serif', b.off ? '#64748b' : '#fde047', 'right');
    } else text(g, b.label, b.x + b.w / 2, b.y + b.h / 2, '900 16px system-ui, sans-serif', col, 'center', b.w - 12);
  };

  const bar = (g: CanvasRenderingContext2D, x: number, y: number, w: number, frac: number, col: string, label: string) => {
    g.fillStyle = 'rgba(0,0,0,0.5)';
    roundRectPath(g, x, y, w, 12, 6);
    g.fill();
    g.fillStyle = col;
    roundRectPath(g, x, y, Math.max(10, w * Math.max(0, Math.min(1, frac))), 12, 6);
    g.fill();
    text(g, label, x + w / 2, y + 6.5, '800 9px system-ui, sans-serif', '#fff', 'center');
  };

  const arrow = (g: CanvasRenderingContext2D, sx: number, sy: number, tx: number, ty: number, col: string, r: number) => {
    const a = Math.atan2(ty - sy, tx - sx);
    const x = sx + Math.cos(a) * r;
    const y = sy + Math.sin(a) * r;
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(6, 0);
    g.lineTo(-4, -4.5);
    g.lineTo(-4, 4.5);
    g.closePath();
    g.fill();
    g.restore();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    layout();
    const cx = Math.round(cam.x);
    const cy = Math.round(cam.y);
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 8);
    // Water gets darker with depth.
    const wg = g.createLinearGradient(0, -cy, 0, WORLD_H - cy);
    WATER.forEach((c, i) => wg.addColorStop(i / (WATER.length - 1), c));
    g.fillStyle = wg;
    g.fillRect(-10, -10, W + 20, H + 20);
    // Sky, sea surface and dock.
    if (cy < SURFACE) {
      const sky = g.createLinearGradient(0, -200 - cy, 0, SURFACE - cy);
      sky.addColorStop(0, '#fb923c');
      sky.addColorStop(1, '#fde68a');
      g.fillStyle = sky;
      g.fillRect(-10, -10, W + 20, SURFACE - cy + 10);
      g.fillStyle = '#fef3c7';
      g.beginPath();
      g.arc(270 - cx * 0.2, SURFACE - cy - 60, 24, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(14,116,144,0.85)';
      g.beginPath();
      g.moveTo(-10, SURFACE - cy);
      for (let x = -10; x <= W + 10; x += 8) g.lineTo(x, SURFACE - cy + Math.sin((x + cx) * 0.05 + time * 2) * 2.5);
      g.lineTo(W + 10, SURFACE - cy + 20);
      g.lineTo(-10, SURFACE - cy + 20);
      g.fill();
      // Pier.
      const px = DOCK.x - cx;
      const py = SURFACE - cy;
      g.fillStyle = '#78350f';
      for (const ox of [-30, -10, 10]) g.fillRect(px + ox, py - 14, 5, 30);
      g.fillStyle = '#a16207';
      g.fillRect(px - 50, py - 18, 72, 6);
      g.fillStyle = '#e2e8f0';
      g.fillRect(px - 44, py - 40, 18, 22);
      g.fillStyle = '#dc2626';
      g.beginPath();
      g.moveTo(px - 48, py - 40);
      g.lineTo(px - 35, py - 52);
      g.lineTo(px - 22, py - 40);
      g.fill();
      text(g, S.dock, px - 14, py - 28, '800 10px system-ui, sans-serif', '#78350f', 'left');
    }
    // Light rays near the surface.
    if (!rm() && cy < 600) {
      g.globalAlpha = Math.max(0, 0.12 - cy / 6000);
      g.fillStyle = '#e0f2fe';
      for (let k = 0; k < 5; k++) {
        const x0 = ((k * 97 - cx * 0.4 + time * 6) % (W + 120)) - 60;
        g.beginPath();
        g.moveTo(x0, SURFACE - cy);
        g.lineTo(x0 + 30, SURFACE - cy);
        g.lineTo(x0 + 80, SURFACE - cy + 500);
        g.lineTo(x0 + 20, SURFACE - cy + 500);
        g.fill();
      }
      g.globalAlpha = 1;
    }
    // Rock.
    const c0 = Math.max(0, Math.floor(cx / CELL));
    const c1 = Math.min(COLS - 1, Math.floor((cx + W) / CELL));
    const r0 = Math.max(0, Math.floor(cy / CELL));
    const r1 = Math.min(ROWS - 1, Math.floor((cy + H) / CELL));
    const cells = s.world.cells;
    for (let r = r0; r <= r1; r++) {
      const z = zoneOf(r * CELL);
      const [rc, dark, lip] = ROCK[z]!;
      for (let c = c0; c <= c1; c++) {
        if (!cells[r * COLS + c]) continue;
        const x = c * CELL - cx;
        const y = r * CELL - cy;
        const openUp = r > 0 && !cells[(r - 1) * COLS + c];
        let h = Math.imul(c, 374761393) + Math.imul(r, 668265263);
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        h ^= h >>> 16;
        g.fillStyle = (h & 3) === 0 ? dark! : rc!;
        g.fillRect(x, y, CELL + 0.5, CELL + 0.5);
        if (openUp) {
          g.fillStyle = lip!;
          g.globalAlpha = 0.7;
          g.fillRect(x, y, CELL + 0.5, 3);
          g.globalAlpha = 1;
          // Weeds and coral on ledges.
          if ((h & 7) === 1) {
            g.strokeStyle = z === 3 ? '#a855f7' : z === 2 ? '#38bdf8' : '#4ade80';
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(x + 9, y);
            g.quadraticCurveTo(x + 9 + Math.sin(time * 1.5 + c) * 5, y - 10, x + 7, y - 18);
            g.stroke();
          }
        }
        if (r > 0 && c > 0 && !cells[r * COLS + c - 1]) {
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(x, y, 3, CELL + 0.5);
        }
      }
    }
    // Loot and critters.
    for (const it of s.world.items) {
      if (it.got) continue;
      const x = it.x - cx;
      const y = it.y - cy;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
      drawLoot(g, it.k, x, y);
    }
    for (const cr of s.world.critters) {
      const x = cr.x - cx;
      const y = cr.y - cy;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      drawCritter(g, cr.k, x, y, cr.vx, cr.t, false);
    }
    for (const b of bubbles) {
      g.strokeStyle = `rgba(224,242,254,${0.7 * (1 - b.life)})`;
      g.lineWidth = 1;
      g.beginPath();
      g.arc(b.x - cx, b.y - cy, b.r, 0, Math.PI * 2);
      g.stroke();
    }
    const sx = s.x - cx;
    const sy = s.y - cy;
    if (s.phase !== 'lost' || Math.floor(time * 2) % 2) drawSub(g, sx, sy);
    // Darkness with a lamp cone around the sub.
    const depthRows = Math.max(0, (s.y - SURFACE) / CELL);
    const dk = Math.min(0.95, depthRows / 70);
    if (dk > 0.02) {
      const lr = lampR(s);
      const lg = g.createRadialGradient(sx + face * 14, sy, lr * 0.25, sx + face * 14, sy, lr);
      lg.addColorStop(0, 'rgba(2,6,23,0)');
      lg.addColorStop(1, `rgba(2,6,23,${dk})`);
      g.fillStyle = lg;
      g.fillRect(-10, -10, W + 20, H + 20);
    }
    // Bioluminescence and relic glow show through the dark.
    g.globalCompositeOperation = 'lighter';
    for (const cr of s.world.critters) {
      const x = cr.x - cx;
      const y = cr.y - cy;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      drawCritter(g, cr.k, x, y, cr.vx, cr.t, true);
    }
    for (const it of s.world.items) {
      if (it.got || (it.k !== 'relic' && it.k !== 'gem')) continue;
      const x = it.x - cx;
      const y = it.y - cy;
      if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
      const rr = it.k === 'relic' ? 26 + Math.sin(time * 3) * 4 : 10;
      const gg = g.createRadialGradient(x, y, 0, x, y, rr);
      gg.addColorStop(0, it.k === 'relic' ? 'rgba(251,191,36,0.7)' : 'rgba(34,211,238,0.35)');
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gg;
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      g.fill();
    }
    for (const p of sparks) {
      g.globalAlpha = Math.max(0, 1 - p.life * 1.5);
      g.fillStyle = p.col;
      g.fillRect(p.x - cx - 1.5, p.y - cy - 1.5, 3, 3);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    for (const f of floats) {
      g.globalAlpha = Math.max(0, 1 - f.life);
      text(g, f.text, f.x - cx, f.y - cy - f.life * 26, '900 13px system-ui, sans-serif', f.col, 'center');
    }
    g.globalAlpha = 1;
    // Guides: gold arrow to the nearest relic, white arrow home when air is low or the hold is full.
    if (s.phase === 'dive') {
      let best: { x: number; y: number } | null = null;
      let bd = 1e9;
      const reserved = s.cargo.filter((k) => k === 'relic').length;
      for (const it of s.world.items) {
        if (it.k !== 'relic' || it.got) continue;
        const d = Math.hypot(it.x - s.x, it.y - s.y);
        if (d < bd) {
          bd = d;
          best = it;
        }
      }
      if (best && reserved + s.relics < 5) arrow(g, sx, sy, best.x - cx, best.y - cy, '#fbbf24', 28);
      if (s.air < maxAir(s) * 0.4 || s.cargo.length >= capacity(s) || reserved) arrow(g, sx, sy, DOCK.x - cx, DOCK.y - cy, '#f8fafc', 34);
    }
    if (flash > 0) {
      g.fillStyle = `rgba(239,68,68,${flash * 0.5})`;
      g.fillRect(-10, -10, W + 20, H + 20);
    }
    g.restore();
    if (stick && s.phase === 'dive') {
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(stick.ax, stick.ay, 44, 0, Math.PI * 2);
      g.stroke();
      const dx = stick.x - stick.ax;
      const dy = stick.y - stick.ay;
      const d = Math.min(44, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath();
      g.arc(stick.ax + dx * d, stick.ay + dy * d, 18, 0, Math.PI * 2);
      g.fill();
    }
    // HUD.
    g.fillStyle = 'rgba(2,6,23,0.72)';
    g.fillRect(0, 0, W, 58);
    const air = s.air / maxAir(s);
    bar(g, 10, 8, 110, air, air < 0.25 ? '#ef4444' : '#38bdf8', `O₂ ${Math.ceil(s.air)}s`);
    bar(g, 10, 26, 110, s.hull / 100, s.hull < 30 ? '#ef4444' : '#a3e635', `${Math.ceil(s.hull)}%`);
    text(g, S.depth(meters(s.y)), 130, 14, '900 15px system-ui, sans-serif', s.y > safeDepth(s) ? '#fca5a5' : '#f8fafc', 'left');
    text(g, S.zones[zoneOf(Math.max(0, s.y))]!, 130, 33, '700 10px system-ui, sans-serif', '#94a3b8', 'left', 110);
    text(g, S.cargo(s.cargo.length, capacity(s)), W - 10, 14, '800 12px system-ui, sans-serif', s.cargo.length >= capacity(s) ? '#fca5a5' : '#e2e8f0', 'right');
    text(g, `${S.coins(s.money)} · ★${s.relics}`, W - 10, 33, '800 12px system-ui, sans-serif', '#fde047', 'right');
    text(g, S.safe(meters(safeDepth(s))), 10, 50, '600 9px system-ui, sans-serif', '#64748b', 'left');
    if (toast) {
      g.globalAlpha = Math.min(1, 2.5 - toast.life);
      g.fillStyle = 'rgba(2,6,23,0.75)';
      roundRectPath(g, 30, 72, W - 60, 32, 10);
      g.fill();
      text(g, toast.text, W / 2, 88, '800 13px system-ui, sans-serif', toast.col, 'center', W - 76);
      g.globalAlpha = 1;
    }
    if (s.phase === 'dive' && s.dives === 1 && s.y < SURFACE + 80 && !toast) {
      text(g, S.hint, W / 2, 88, '700 11px system-ui, sans-serif', '#e0f2fe', 'center', W - 30);
    }
    if (s.phase === 'dock') {
      g.fillStyle = 'rgba(2,6,23,0.82)';
      roundRectPath(g, 8, 186, W - 16, 446, 16);
      g.fill();
      text(g, `${S.coins(s.money)}`, W / 2, 210, '900 20px system-ui, sans-serif', '#fde047', 'center');
      text(g, S.relics(s.relics), W / 2, 234, '700 12px system-ui, sans-serif', '#fbbf24', 'center');
    } else if (s.phase === 'lost' || s.phase === 'won') {
      g.fillStyle = 'rgba(2,6,23,0.8)';
      g.fillRect(0, 0, W, H);
      if (s.phase === 'lost') {
        text(g, S.lost, W / 2, 300, '900 24px system-ui, sans-serif', '#fca5a5', 'center', W - 30);
        text(g, S.lostWhy(lostAir), W / 2, 334, '700 13px system-ui, sans-serif', '#cbd5e1', 'center', W - 30);
      } else {
        text(g, S.won, W / 2, 310, '900 22px system-ui, sans-serif', '#fde047', 'center', W - 24);
        text(g, `${score(s)}`, W / 2, 350, '900 28px system-ui, sans-serif', '#f8fafc', 'center');
      }
    }
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const startDive = () => {
    dive(s);
    toast = null;
    beep(snd(), 330, 200, 'sine', 0.05);
    save();
  };

  const tow = () => {
    rescue(s);
    beep(snd(), 440, 200, 'triangle', 0.04);
    save();
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(s.relics, score(s)));
    loop.stop();
    render();
    ctx.onGameOver(score(s));
  };

  const update = (dt: number) => {
    time += dt;
    shake = Math.max(0, shake - dt * 2.5);
    flash = Math.max(0, flash - dt * 1.5);
    let ix = 0;
    let iy = 0;
    if (held.has('left')) ix -= 1;
    if (held.has('right')) ix += 1;
    if (held.has('up')) iy -= 1;
    if (held.has('down')) iy += 1;
    if (stick) {
      const dx = stick.x - stick.ax;
      const dy = stick.y - stick.ay;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const m = Math.min(1, d / 44);
        ix = (dx / d) * m;
        iy = (dy / d) * m;
      }
    }
    if (ix) face = ix > 0 ? 1 : -1;
    const wasDive = s.phase === 'dive';
    const before = s.relics;
    const evs = step(s, Math.min(dt, 1 / 30), ix, iy);
    handle(evs);
    if (evs.some((e) => e.t === 'dock')) {
      const banked = s.relics - before;
      const gold = s.earned;
      say(banked ? S.relicHome(s.relics) : S.sold(gold - lastEarned), banked ? '#fde047' : '#a3e635');
      lastEarned = s.earned;
      for (let k = 0; k < 3; k++) beep(snd(), 660 + k * 220, 120, 'triangle', 0.05);
      focus = UPS.length;
      save();
    }
    if (wasDive && s.phase === 'dive') {
      if ((ix || iy) && !rm() && Math.random() < dt * 14)
        bubbles.push({
          x: s.x - face * 16,
          y: s.y + (Math.random() - 0.5) * 4,
          r: 1.5 + Math.random() * 2,
          life: 0,
        });
      if (s.air < 15) {
        airBeep -= dt;
        if (airBeep <= 0) {
          airBeep = 1;
          beep(snd(), 1200, 60, 'square', 0.03);
          if (!toast || toast.life > 1.5) say(S.lowAir, '#fca5a5');
        }
      }
    }
    for (const b of bubbles) {
      b.life += dt * 0.6;
      b.y -= 40 * dt;
      b.x += Math.sin(time * 4 + b.r) * 10 * dt;
    }
    bubbles = bubbles.filter((b) => b.life < 1 && b.y > SURFACE);
    for (const p of sparks) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    sparks = sparks.filter((p) => p.life < 0.7);
    for (const f of floats) f.life += dt;
    floats = floats.filter((f) => f.life < 1);
    if (toast) {
      toast.life += dt;
      if (toast.life > 2.5) toast = null;
    }
    // Camera: follow the sub, framed slightly ahead of travel.
    const tx = Math.max(0, Math.min(WORLD_W - W, s.x - W / 2 + s.vx * 0.25));
    const ty = Math.max(-200, Math.min(WORLD_H - H, s.y - H * 0.45 + s.vy * 0.25));
    const k = s.phase === 'dock' ? 1 - Math.exp(-dt * 3) : 1 - Math.exp(-dt * 6);
    cam = { x: cam.x + (tx - cam.x) * k, y: cam.y + (ty - cam.y) * k };
    status();
  };
  let lastEarned = 0;

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Sub | null>(k, null);
    restored.add(k);
    if (saved && saved.world && Array.isArray(saved.world.cells) && saved.world.cells.length === COLS * ROWS && saved.phase !== 'won') s = saved;
    else {
      s = createSub(Date.now() | 0, diff());
      writeJSON(k, null);
    }
    lastEarned = s.earned;
    bubbles = [];
    sparks = [];
    floats = [];
    toast = null;
    stick = null;
    held.clear();
    ended = false;
    lastStatus = '';
    cam = {
      x: Math.max(0, Math.min(WORLD_W - W, s.x - W / 2)),
      y: Math.max(-200, Math.min(WORLD_H - H, s.y - H * 0.45)),
    };
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __deep: () => s });

  const hit = (x: number, y: number) => btns.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      stick = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      layout();
      if (a.type === 'pointer') {
        kb = false;
        if (a.phase === 'down') {
          const i = hit(a.x, a.y);
          if (i >= 0) {
            if (!btns[i]!.off) btns[i]!.on();
            return;
          }
          if (s.phase === 'dive') stick = { ax: a.x, ay: a.y, x: a.x, y: a.y };
        } else if (a.phase === 'move' && stick) {
          stick.x = a.x;
          stick.y = a.y;
        } else if (a.phase === 'up') stick = null;
        return;
      }
      if (s.phase !== 'dive') {
        if (a.type === 'direction' && a.pressed) {
          kb = true;
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? btns.length - 1 : 1)) % Math.max(1, btns.length);
        } else if (a.type === 'primary') {
          const b = btns[Math.min(focus, btns.length - 1)];
          if (b && !b.off) b.on();
        }
        return;
      }
      if (a.type === 'direction') {
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
