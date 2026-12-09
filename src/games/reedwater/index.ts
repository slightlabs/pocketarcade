import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BAITS,
  buyBait,
  buyUpgrade,
  cast,
  caughtSpecies,
  create,
  dismiss,
  DOCK_X,
  fishSize,
  maxDepth,
  maxDepthOf,
  period,
  score,
  SPECIES,
  SPECIES_N,
  SPOTS,
  step,
  strike,
  SURF,
  travel,
  UPG_COST,
  UPG_MAX,
  W,
  type Ev,
  type Game,
} from './logic';

export const H = 640;
const BAR = 600;
const TIP_Y = SURF - 74;
type Panel = 'journal' | 'shop' | 'map' | null;

const mix = (a: string, b: string, k: number) => {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i]! - v) * k)).join(',')})`;
};

export default function createReedwater(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `reedwater:save:${diff()}`;
  let g: Game = create(Date.now() | 0, diff());
  let panel: Panel = null;
  let pick = -1; // journal selection
  let time = 0;
  let toast: { text: string; col: string; life: number } | null = null;
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string; r: number }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let pressed = false;
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (ended) return;
    writeJSON(key(), { ...g, fish: [], fight: null, mode: 'idle', last: null, holding: false, biter: -1 });
  };
  const status = () => {
    ctx.onScore(score(g));
    const st = S.status(S.spots[g.spot]!, caughtSpecies(g));
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const say = (text: string, col = '#fff') => {
    toast = { text, col, life: 0 };
  };
  const splash = (x: number, y: number, n: number, col = '#e0f2fe') => {
    if (rm()) return;
    for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 120, life: 0, col, r: 1.5 + Math.random() * 2 });
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'splash') {
        splash(g.lure.x, SURF, 12);
        beep(snd(), 300, 80, 'sine', 0.04);
      } else if (e.t === 'nibble') beep(snd(), 900, 20, 'sine', 0.02);
      else if (e.t === 'bite') {
        beep(snd(), 1200, 120, 'square', 0.05);
        haptic(ctx.settings.vibration, 60);
        splash(g.lure.x, g.lure.y, 6, '#bae6fd');
      } else if (e.t === 'miss') say(S.missed, '#cbd5e1');
      else if (e.t === 'dash') {
        beep(snd(), 180, 90, 'sawtooth', 0.03);
        haptic(ctx.settings.vibration, 30);
      } else if (e.t === 'snap') {
        say(S.snap, '#fca5a5');
        beep(snd(), 1800, 60, 'square', 0.05);
        beep(snd(), 140, 250, 'sawtooth', 0.04);
        haptic(ctx.settings.vibration, [60, 40, 60]);
      } else if (e.t === 'escape') say(S.escape, '#cbd5e1');
      else if (e.t === 'land') {
        splash(DOCK_X + 10, SURF, 16);
        const c = g.last;
        for (let k = 0; k < (c?.isNew ? 5 : 3); k++) beep(snd(), 523 * 2 ** (k / 4), 140, 'triangle', 0.05);
        save();
      }
    }
  };

  const doFinish = () => {
    if (ended) return;
    save();
    ended = true;
    writeJSON(key(), null);
    ctx.onShareText?.(S.share(caughtSpecies(g), g.earned));
    loop.stop();
    render();
    ctx.onGameOver(score(g));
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
    roundRectPath(c, x, y, w, h, 9);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(c, x, y, w, h / 2, 9);
    c.fill();
    if (kb && hits.length === focus) {
      c.strokeStyle = '#fff';
      c.lineWidth = 3;
      roundRectPath(c, x, y, w, h, 9);
      c.stroke();
    }
    text(c, label, x + w / 2, y + h / 2 + 1, opts.font ?? '800 12px system-ui, sans-serif', '#fff', 'center', w - 6);
    c.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off: opts.off });
  };

  const drawFish = (c: CanvasRenderingContext2D, x: number, y: number, spI: number, size: number, dir: number, sil = false) => {
    const sp = SPECIES[spI]!;
    const L = size;
    const Hh = sp.shape === 1 ? L * 0.42 : sp.shape === 2 ? L * 0.16 : sp.shape === 3 ? L * 0.5 : L * 0.27;
    const wag = rm() ? 0 : Math.sin(time * 9 + spI) * L * 0.08;
    c.save();
    c.translate(x, y);
    c.scale(dir, 1);
    c.fillStyle = sil ? (panel ? 'rgba(148,163,184,0.25)' : 'rgba(15,23,42,0.55)') : sp.col;
    // Tail.
    c.beginPath();
    c.moveTo(-L * 0.42, 0);
    c.lineTo(-L * 0.68, -Hh * 0.8 + wag);
    c.lineTo(-L * 0.62, wag * 0.5);
    c.lineTo(-L * 0.68, Hh * 0.8 + wag);
    c.closePath();
    c.fill();
    // Fins.
    c.beginPath();
    c.moveTo(-L * 0.1, -Hh * 0.9);
    c.quadraticCurveTo(L * 0.05, -Hh * 1.5, L * 0.15, -Hh * 0.85);
    c.fill();
    // Body.
    c.beginPath();
    c.ellipse(0, 0, L / 2, Hh, 0, 0, Math.PI * 2);
    c.fill();
    if (!sil) {
      c.save();
      c.clip();
      c.fillStyle = sp.col2;
      c.globalAlpha = 0.55;
      if (sp.pattern === 1) for (let k = -2; k <= 2; k++) c.fillRect(k * L * 0.15 - L * 0.03, -Hh, L * 0.06, Hh * 2);
      else if (sp.pattern === 2)
        for (let k = 0; k < 7; k++) {
          c.beginPath();
          c.arc(Math.sin(k * 2.3) * L * 0.35, Math.cos(k * 1.7) * Hh * 0.6, Math.max(1, L * 0.035), 0, Math.PI * 2);
          c.fill();
        }
      c.globalAlpha = 0.5;
      c.fillRect(-L / 2, Hh * 0.2, L, Hh);
      c.restore();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(L * 0.3, -Hh * 0.2, Math.max(1.6, L * 0.05), 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0f172a';
      c.beginPath();
      c.arc(L * 0.31, -Hh * 0.2, Math.max(0.9, L * 0.028), 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  };

  const light = () => {
    const h = g.clock;
    if (h >= 7 && h < 18) return 1;
    if (h >= 21 || h < 5) return 0;
    return h < 7 ? (h - 5) / 2 : 1 - (h - 18) / 3;
  };

  const renderScene = (c: CanvasRenderingContext2D) => {
    const sp = SPOTS[g.spot]!;
    const L = light();
    const dusk = period(g.clock) === 'dusk';
    // Sky.
    const sky = c.createLinearGradient(0, 0, 0, SURF);
    sky.addColorStop(0, mix('#0b1026', sp.sky[0], L));
    sky.addColorStop(1, dusk ? mix('#1e1b4b', '#fb923c', Math.min(1, L * 1.6)) : mix('#1e1b4b', sp.sky[1], L));
    c.fillStyle = sky;
    c.fillRect(0, 0, W, SURF);
    if (L < 0.6)
      for (let k = 0; k < 40; k++) {
        c.globalAlpha = (0.6 - L) * (0.6 + 0.4 * Math.sin(time * 2 + k));
        c.fillStyle = '#fff';
        c.fillRect((k * 97) % W, (k * 53) % (SURF - 80), 1.5, 1.5);
      }
    c.globalAlpha = 1;
    // Sun or moon on an arc.
    const dayT = (((g.clock - 6 + 24) % 24) / 12) % 2;
    const isSun = dayT < 1;
    const a = (isSun ? dayT : dayT - 1) * Math.PI;
    const bx = W / 2 - Math.cos(a) * 150;
    const by = SURF - 30 - Math.sin(a) * 160;
    const glow = c.createRadialGradient(bx, by, 0, bx, by, 50);
    glow.addColorStop(0, isSun ? 'rgba(254,240,138,0.6)' : 'rgba(226,232,240,0.35)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow;
    c.fillRect(bx - 50, by - 50, 100, 100);
    c.fillStyle = isSun ? '#fde047' : '#e2e8f0';
    c.beginPath();
    c.arc(bx, by, isSun ? 16 : 12, 0, Math.PI * 2);
    c.fill();
    // Clouds.
    c.fillStyle = `rgba(255,255,255,${0.25 + L * 0.5})`;
    for (let k = 0; k < 4; k++) {
      const cx = ((k * 130 + time * (6 + k * 2)) % (W + 160)) - 80;
      const cy = 70 + k * 22;
      for (const [dx, dy, r] of [
        [0, 0, 16],
        [18, -6, 20],
        [38, 0, 15],
      ]) {
        c.beginPath();
        c.arc(cx + dx!, cy + dy!, r!, 0, Math.PI * 2);
        c.fill();
      }
    }
    // Far shore, by spot.
    const far = mix('#0f172a', ['#166534', '#15803d', '#475569', '#0e7490', '#1e3a8a'][g.spot]!, 0.3 + L * 0.6);
    c.fillStyle = far;
    c.beginPath();
    c.moveTo(0, SURF);
    if (g.spot === 2) {
      for (let x = 0; x <= W; x += 40) c.lineTo(x, SURF - 40 - ((x * 7) % 60) - (x % 80 === 0 ? 30 : 0));
    } else if (g.spot === 4) {
      c.lineTo(0, SURF - 2);
      c.lineTo(W, SURF - 2);
    } else for (let x = 0; x <= W; x += 20) c.lineTo(x, SURF - 18 - Math.sin(x * 0.03 + g.spot) * 10 - Math.sin(x * 0.11) * 5);
    c.lineTo(W, SURF);
    c.fill();
    if (g.spot === 0 || g.spot === 1) {
      c.fillStyle = mix('#0f172a', '#14532d', 0.3 + L * 0.5);
      for (let x = 100; x < W; x += 46) {
        c.beginPath();
        c.arc(x, SURF - 30 - (x % 3) * 6, 16, 0, Math.PI * 2);
        c.fill();
      }
    } else if (g.spot === 3) {
      c.strokeStyle = mix('#0f172a', '#78350f', 0.4 + L * 0.5);
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(290, SURF - 10);
      c.quadraticCurveTo(300, SURF - 50, 286, SURF - 76);
      c.stroke();
      c.fillStyle = mix('#0f172a', '#15803d', 0.3 + L * 0.6);
      for (let k = 0; k < 5; k++) {
        c.beginPath();
        c.ellipse(286 + Math.cos(k * 1.3) * 14, SURF - 76 + Math.sin(k * 1.3) * 5, 16, 4, k * 1.3, 0, Math.PI * 2);
        c.fill();
      }
    } else if (g.spot === 4) {
      // A distant ship.
      c.fillStyle = mix('#0f172a', '#334155', 0.3 + L * 0.5);
      c.fillRect(250, SURF - 14, 60, 8);
      c.fillRect(266, SURF - 26, 22, 12);
    }
    // Water.
    const md = maxDepthOf(g.spot);
    const water = c.createLinearGradient(0, SURF, 0, BAR);
    water.addColorStop(0, mix('#0b1026', sp.water[0], 0.35 + L * 0.65));
    water.addColorStop(1, mix('#020617', sp.water[1], 0.5 + L * 0.5));
    c.fillStyle = water;
    c.fillRect(0, SURF, W, BAR - SURF);
    // Light rays.
    if (!rm() && L > 0.2) {
      c.fillStyle = `rgba(255,255,255,${0.04 * L})`;
      for (let k = 0; k < 5; k++) {
        const x = 60 + k * 70 + Math.sin(time * 0.3 + k) * 20;
        c.beginPath();
        c.moveTo(x, SURF);
        c.lineTo(x + 20, SURF);
        c.lineTo(x + 70, SURF + md);
        c.lineTo(x + 40, SURF + md);
        c.fill();
      }
    }
    // Bed with weeds or coral.
    const bedY = SURF + md + 22;
    c.fillStyle = mix('#0b1026', ['#3f2d1a', '#44403c', '#334155', '#d6b98c', '#1e293b'][g.spot]!, 0.4 + L * 0.5);
    c.beginPath();
    c.moveTo(0, BAR);
    for (let x = 0; x <= W; x += 30) c.lineTo(x, bedY + Math.sin(x * 0.05) * 5);
    c.lineTo(W, BAR);
    c.fill();
    const bedShade = c.createLinearGradient(0, bedY, 0, BAR);
    bedShade.addColorStop(0, 'rgba(0,0,0,0)');
    bedShade.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = bedShade;
    c.fillRect(0, bedY - 6, W, BAR - bedY + 6);
    for (let k = 0; k < 14; k++) {
      c.fillStyle = `rgba(255,255,255,${0.05 + (k % 3) * 0.03})`;
      c.beginPath();
      c.ellipse((k * 83) % W, bedY + 8 + ((k * 37) % Math.max(8, BAR - bedY - 12)), 4 + (k % 4) * 2, 2 + (k % 3), 0, 0, Math.PI * 2);
      c.fill();
    }
    for (let k = 0; k < 9; k++) {
      const x = 30 + k * 38 + (k % 2) * 9;
      const y = bedY + Math.sin(x * 0.05) * 5;
      const sw = rm() ? 0 : Math.sin(time * 1.5 + k) * 6;
      if (g.spot === 3) {
        c.fillStyle = ['#f472b6', '#fb923c', '#a78bfa'][k % 3]!;
        for (let b = 0; b < 3; b++) {
          c.beginPath();
          c.arc(x + (b - 1) * 6, y - 8 - b * 5, 5, 0, Math.PI * 2);
          c.fill();
        }
      } else {
        c.strokeStyle = mix('#022c22', '#16a34a', 0.3 + L * 0.5);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + sw, y - 20, x + sw * 1.5, y - 34 - (k % 3) * 10);
        c.stroke();
      }
    }
    // Reachable-depth marker.
    const reach = SURF + maxDepth(g);
    if (reach < SURF + md - 4) {
      c.strokeStyle = 'rgba(255,255,255,0.15)';
      c.setLineDash([4, 6]);
      c.beginPath();
      c.moveTo(DOCK_X + 20, reach);
      c.lineTo(W, reach);
      c.stroke();
      c.setLineDash([]);
    }
    // Fish.
    for (const f of g.fish) drawFish(c, f.x, f.y, f.sp, fishSize(f), f.dir, true);
    if (g.fight) {
      const f = g.fight.fish;
      drawFish(c, f.x, f.y, f.sp, fishSize(f), f.dir, false);
    }
    // Night tint over the water.
    if (L < 1) {
      c.fillStyle = `rgba(2,6,23,${(1 - L) * 0.35})`;
      c.fillRect(0, SURF, W, BAR - SURF);
    }
    // Surface shimmer.
    c.strokeStyle = `rgba(255,255,255,${0.2 + L * 0.25})`;
    c.lineWidth = 1.5;
    c.beginPath();
    for (let x = 0; x <= W; x += 6) {
      const y = SURF + (rm() ? 0 : Math.sin(x * 0.08 + time * 2) * 1.5);
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    // Jetty and angler.
    c.fillStyle = '#78350f';
    c.fillRect(0, SURF - 10, 70, 8);
    c.fillStyle = '#451a03';
    for (const x of [8, 40, 64]) c.fillRect(x, SURF - 2, 5, 40);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < 70; x += 10) c.fillRect(x, SURF - 10, 1, 8);
    const ax = 30;
    const ay = SURF - 10;
    c.fillStyle = '#1e3a8a';
    c.fillRect(ax - 6, ay - 20, 12, 20); // trousers & boots
    c.fillStyle = '#b45309';
    roundRectPath(c, ax - 8, ay - 42, 16, 24, 5);
    c.fill();
    c.fillStyle = '#fcd9b6';
    c.beginPath();
    c.arc(ax, ay - 50, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#365314';
    c.beginPath();
    c.ellipse(ax, ay - 55, 11, 3, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(ax - 6, ay - 62, 12, 7);
    // Rod bends with the fight.
    const bend = g.fight ? g.fight.tension * 26 : g.mode === 'charge' ? -g.power * 14 : 0;
    const tipX = DOCK_X + (g.mode === 'charge' ? -g.power * 30 : 0);
    const tipY = TIP_Y + bend;
    c.strokeStyle = '#292524';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(ax + 6, ay - 30);
    c.quadraticCurveTo(ax + 20, TIP_Y + bend * 0.3, tipX, tipY);
    c.stroke();
    // Line and lure.
    if (g.mode !== 'idle' && g.mode !== 'charge' && g.mode !== 'caught') {
      const lx = g.lure.x;
      const ly = g.lure.y;
      const tension = g.fight ? g.fight.tension : g.holding ? 0.4 : 0;
      c.strokeStyle = g.fight && g.fight.tension > 0.8 ? '#fca5a5' : 'rgba(255,255,255,0.75)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(tipX, tipY);
      const sag = (1 - tension) * 40;
      c.quadraticCurveTo((tipX + lx) / 2, Math.max(tipY, Math.min(ly, SURF)) + sag, lx, Math.min(ly, SURF));
      if (ly > SURF) c.lineTo(lx, ly);
      c.stroke();
      if (!g.fight) {
        c.fillStyle = g.mode === 'bite' ? '#ef4444' : '#f97316';
        c.beginPath();
        c.arc(lx, ly, 3.5, 0, Math.PI * 2);
        c.fill();
        // Bobber on the surface once the lure is under.
        if (ly > SURF + 2) {
          const bob = g.mode === 'bite' ? Math.sin(time * 30) * 3 + 4 : rm() ? 0 : Math.sin(time * 3) * 1;
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(lx, SURF - 3 + bob, 4.5, Math.PI, 0);
          c.fill();
          c.fillStyle = '#ef4444';
          c.beginPath();
          c.arc(lx, SURF - 3 + bob, 4.5, 0, Math.PI);
          c.fill();
        }
        if (!rm() && Math.random() < 0.04 && ly > SURF + 5) parts.push({ x: lx, y: ly, vx: 0, vy: -20, life: 0, col: 'rgba(255,255,255,0.5)', r: 1.5 });
      }
    }
    for (const p of parts) {
      c.globalAlpha = Math.max(0, 1 - p.life);
      c.fillStyle = p.col;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  const renderHud = (c: CanvasRenderingContext2D) => {
    c.fillStyle = 'rgba(15,23,42,0.75)';
    c.fillRect(0, 0, W, 40);
    text(c, S.spots[g.spot]!, 10, 13, '900 13px Georgia, serif', '#e0f2fe', 'left', 150);
    const hh = Math.floor(g.clock);
    const mm = Math.floor((g.clock - hh) * 6) * 10;
    const icon = period(g.clock) === 'day' ? '☀' : period(g.clock) === 'night' ? '🌙' : '🌅';
    text(c, `${S.day(g.day)} · ${icon} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 10, 30, '700 10px system-ui, sans-serif', '#94a3b8');
    text(c, S.coins(g.coins), W - 10, 13, '900 14px system-ui, sans-serif', '#fde047', 'right');
    text(c, S.caught(caughtSpecies(g), SPECIES_N), W - 10, 30, '700 10px system-ui, sans-serif', '#94a3b8', 'right');
    // Hint / fight gauges.
    if (g.mode === 'fight' && g.fight) {
      const ft = g.fight;
      c.fillStyle = 'rgba(15,23,42,0.8)';
      roundRectPath(c, 70, 46, W - 80, 40, 10);
      c.fill();
      text(c, S.tension, 80, 57, '800 10px system-ui, sans-serif', '#e2e8f0');
      c.fillStyle = 'rgba(255,255,255,0.12)';
      roundRectPath(c, 140, 52, W - 160, 10, 5);
      c.fill();
      c.fillStyle = ft.tension > 0.8 ? '#ef4444' : ft.tension > 0.55 ? '#f59e0b' : '#22c55e';
      roundRectPath(c, 140, 52, (W - 160) * Math.min(1, ft.tension), 10, 5);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.12)';
      roundRectPath(c, 140, 70, W - 160, 6, 3);
      c.fill();
      c.fillStyle = '#38bdf8';
      roundRectPath(c, 140, 70, (W - 160) * ft.stamina, 6, 3);
      c.fill();
      text(c, '⚡', 120, 73, '10px system-ui, sans-serif', '#38bdf8', 'center');
    } else if (g.mode !== 'caught') {
      const hint = g.mode === 'bite' ? S.strikeNow : g.mode === 'sinking' ? S.waiting : S.holdCast;
      const big = g.mode === 'bite';
      text(c, hint, W / 2 + 20, 56, big ? '900 26px Georgia, serif' : '700 10px system-ui, sans-serif', big ? '#fde047' : 'rgba(255,255,255,0.85)', 'center', W - 80);
    }
    if (g.mode === 'charge') {
      c.fillStyle = 'rgba(15,23,42,0.7)';
      roundRectPath(c, DOCK_X - 46, TIP_Y - 30, 70, 10, 5);
      c.fill();
      c.fillStyle = '#f97316';
      roundRectPath(c, DOCK_X - 46, TIP_Y - 30, 70 * g.power, 10, 5);
      c.fill();
    }
    if (toast) {
      c.globalAlpha = Math.max(0, Math.min(1, 2 - toast.life));
      text(c, toast.text, W / 2 + 20, SURF - 110, '900 22px Georgia, serif', toast.col, 'center');
      c.globalAlpha = 1;
    }
    // Bottom bar.
    c.fillStyle = 'rgba(2,6,23,0.85)';
    c.fillRect(0, BAR, W, H - BAR);
    const calm = g.mode === 'idle' || g.mode === 'caught';
    const bw = (W - 20 - 18) / 4;
    button(c, 10, BAR + 5, bw, 30, S.journal, '#334155', () => {
      panel = 'journal';
      pick = -1;
      focus = 0;
    }, { font: '800 11px system-ui, sans-serif' });
    button(c, 16 + bw, BAR + 5, bw, 30, S.shop, '#334155', () => {
      panel = 'shop';
      focus = 0;
    }, { off: !calm, font: '800 11px system-ui, sans-serif' });
    button(c, 22 + bw * 2, BAR + 5, bw, 30, S.map, '#334155', () => {
      panel = 'map';
      focus = 0;
    }, { off: !calm, font: '800 11px system-ui, sans-serif' });
    button(c, 28 + bw * 3, BAR + 5, bw, 30, `🪱 ${S.baits[g.bait]}`, '#7c2d12', () => {
      const i = g.baits.indexOf(g.bait);
      g.bait = g.baits[(i + 1) % g.baits.length]!;
      beep(snd(), 600, 30, 'triangle', 0.03);
    }, { off: !calm || g.baits.length < 2, font: '800 11px system-ui, sans-serif' });
  };

  const renderCatch = (c: CanvasRenderingContext2D) => {
    const ct = g.last!;
    c.fillStyle = 'rgba(2,6,23,0.6)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fefce8';
    roundRectPath(c, 30, 150, W - 60, 270, 18);
    c.fill();
    c.strokeStyle = '#a16207';
    c.lineWidth = 3;
    c.stroke();
    if (ct.isNew || ct.record) text(c, ct.isNew ? S.newFish : S.record, W / 2, 176, '900 15px system-ui, sans-serif', ct.isNew ? '#16a34a' : '#c2410c', 'center');
    text(c, S.fish[ct.sp]!, W / 2, 202, '900 24px Georgia, serif', '#1c1917', 'center', W - 80);
    const sz = Math.min(200, 50 + ct.len * 0.9);
    drawFish(c, W / 2, 280, ct.sp, sz, 1);
    text(c, S.cm(ct.len), W / 2, 350, '800 16px system-ui, sans-serif', '#44403c', 'center');
    text(c, S.sold(ct.value), W / 2, 378, '900 20px system-ui, sans-serif', '#a16207', 'center');
    text(c, S.tapOn, W / 2, 404, '700 11px system-ui, sans-serif', '#78716c', 'center');
    hits.push({ x: 0, y: 0, w: W, h: H, on: () => dismiss(g) });
  };

  const panelFrame = (c: CanvasRenderingContext2D, title: string) => {
    c.fillStyle = 'rgba(2,6,23,0.7)';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#0f172a';
    roundRectPath(c, 10, 50, W - 20, H - 70, 16);
    c.fill();
    c.strokeStyle = '#334155';
    c.lineWidth = 2;
    c.stroke();
    text(c, title, 26, 76, '900 18px Georgia, serif', '#e0f2fe');
    button(c, W - 56, 58, 36, 32, S.close, '#334155', () => {
      panel = null;
      focus = 0;
      save();
    });
  };

  const renderJournal = (c: CanvasRenderingContext2D) => {
    panelFrame(c, `${S.journal} · ${S.caught(caughtSpecies(g), SPECIES_N)}`);
    for (let i = 0; i < SPECIES_N; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = 22 + col * 53;
      const y = 100 + row * 70;
      if (col === 0) text(c, S.spots[row]!, 22, y - 4, '700 9px system-ui, sans-serif', '#64748b');
      const got = g.best[i]! > 0;
      c.fillStyle = pick === i ? '#1e40af' : got ? '#1e293b' : '#111827';
      roundRectPath(c, x, y + 2, 49, 54, 8);
      c.fill();
      if (kb && hits.length === focus) {
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.stroke();
      }
      drawFish(c, x + 25, y + 26, i, 32, 1, !got);
      if (got) text(c, `${Math.round(g.best[i]!)}`, x + 25, y + 48, '700 9px system-ui, sans-serif', '#94a3b8', 'center');
      hits.push({ x, y: y + 2, w: 49, h: 54, on: () => {
        pick = i;
      } });
    }
    if (pick >= 0) {
      const sp = SPECIES[pick]!;
      const got = g.best[pick]! > 0;
      const y = 528;
      c.fillStyle = '#1e293b';
      roundRectPath(c, 22, y, W - 44, 50, 10);
      c.fill();
      text(c, got ? S.fish[pick]! : S.unknown, 34, y + 15, '900 13px Georgia, serif', '#e0f2fe', 'left', 170);
      text(c, `${S.spots[sp.spot]} · ${S.times[sp.time]}`, 34, y + 35, '700 10px system-ui, sans-serif', '#94a3b8', 'left', 170);
      text(c, S.bites(sp.bait.map((b) => S.baits[b]).join(', ')), W - 34, y + 15, '700 10px system-ui, sans-serif', '#fdba74', 'right', 130);
      if (got) text(c, `★ ${S.cm(g.best[pick]!)} · ×${g.count[pick]}`, W - 34, y + 35, '700 10px system-ui, sans-serif', '#fde047', 'right');
    }
    if (caughtSpecies(g) === SPECIES_N || g.done) button(c, 60, H - 62, W - 120, 36, S.finish, '#16a34a', doFinish);
  };

  const renderShop = (c: CanvasRenderingContext2D) => {
    panelFrame(c, `${S.shop} · ${S.coins(g.coins)}`);
    let y = 104;
    for (const k of ['rod', 'reel', 'line'] as const) {
      const lvl = g[k];
      text(c, S.upg[k]!, 26, y + 10, '800 14px system-ui, sans-serif', '#e2e8f0');
      text(c, S.upgHint[k]!, 26, y + 30, '600 10px system-ui, sans-serif', '#94a3b8', 'left', 160);
      for (let i = 0; i < UPG_MAX; i++) {
        c.fillStyle = i < lvl ? '#38bdf8' : 'rgba(255,255,255,0.12)';
        roundRectPath(c, 120 + i * 16, y + 4, 12, 12, 3);
        c.fill();
      }
      const cost = lvl < UPG_MAX ? UPG_COST(k, lvl) : 0;
      button(c, W - 106, y, 84, 36, lvl >= UPG_MAX ? S.max : `🪙 ${cost}`, '#0369a1', () => {
        if (buyUpgrade(g, k)) {
          beep(snd(), 880, 80, 'triangle', 0.05);
          save();
        }
      }, { off: lvl >= UPG_MAX || g.coins < cost });
      y += 56;
    }
    y += 10;
    text(c, S.bait, 26, y, '900 15px Georgia, serif', '#fdba74');
    y += 16;
    for (const b of BAITS) {
      const own = g.baits.includes(b.id);
      const sel = g.bait === b.id;
      c.fillStyle = sel ? 'rgba(234,88,12,0.25)' : 'rgba(255,255,255,0.04)';
      roundRectPath(c, 22, y, W - 44, 44, 10);
      c.fill();
      text(c, S.baits[b.id]!, 34, y + 15, '800 13px system-ui, sans-serif', '#fff');
      const n = SPECIES.filter((s) => s.bait.includes(b.id)).length;
      text(c, `🐟 × ${n}`, 34, y + 32, '600 10px system-ui, sans-serif', '#94a3b8');
      button(c, W - 106, y + 5, 74, 34, own ? (sel ? '✓' : S.owned) : `🪙 ${b.cost}`, own ? '#9a3412' : '#c2410c', () => {
        if (buyBait(g, b.id)) {
          beep(snd(), 700, 60, 'triangle', 0.04);
          save();
        }
      }, { off: !own && g.coins < b.cost });
      y += 50;
    }
  };

  const renderMap = (c: CanvasRenderingContext2D) => {
    panelFrame(c, S.map);
    let y = 100;
    SPOTS.forEach((sp, i) => {
      const grad = c.createLinearGradient(22, y, W - 22, y);
      grad.addColorStop(0, sp.water[0]);
      grad.addColorStop(1, sp.water[1]);
      c.fillStyle = grad;
      roundRectPath(c, 22, y, W - 44, 84, 12);
      c.fill();
      if (i === g.spot) {
        c.strokeStyle = '#fde047';
        c.lineWidth = 2;
        c.stroke();
      }
      text(c, S.spots[i]!, 36, y + 20, '900 16px Georgia, serif', '#fff');
      const sps = SPECIES.map((s, k) => ({ s, k })).filter(({ s }) => s.spot === i);
      const got = sps.filter(({ k }) => g.best[k]! > 0).length;
      text(c, `🐟 ${got}/${sps.length}`, 36, y + 44, '700 11px system-ui, sans-serif', '#e0f2fe');
      sps.forEach(({ k }, j) => drawFish(c, 44 + j * 26, y + 66, k, 18, 1, !g.best[k]));
      const label = i === g.spot ? S.here : g.spots[i] ? S.open : `🪙 ${sp.cost}`;
      button(c, W - 120, y + 26, 90, 34, label, g.spots[i] ? '#0369a1' : '#a16207', () => {
        if (travel(g, i)) {
          panel = null;
          focus = 0;
          beep(snd(), 520, 120, 'sine', 0.05);
          save();
        }
      }, { off: i === g.spot || (!g.spots[i] && g.coins < sp.cost) });
      y += 94;
    });
  };

  const render = () => {
    const c = prepareContext(ctx.canvas, W, H);
    if (!c) return;
    hits = [];
    renderScene(c);
    renderHud(c);
    if (panel) hits = [];
    if (g.mode === 'caught' && g.last && !panel) {
      hits = [];
      renderCatch(c);
    }
    if (panel === 'journal') renderJournal(c);
    else if (panel === 'shop') renderShop(c);
    else if (panel === 'map') renderMap(c);
  };

  const update = (dt: number) => {
    time += dt;
    if (!panel) handle(step(g, Math.min(dt, 1 / 20)));
    if (toast) {
      toast.life += dt;
      if (toast.life > 2) toast = null;
    }
    for (const p of parts) {
      p.life += dt * 1.2;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    parts = parts.filter((p) => p.life < 1 && p.y < BAR);
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const press = () => {
    pressed = true;
    if (g.mode === 'idle') {
      g.mode = 'charge';
      g.power = 0;
    } else if (g.mode === 'bite') {
      if (strike(g)) {
        beep(snd(), 520, 100, 'square', 0.05);
        haptic(ctx.settings.vibration, 80);
      }
      g.holding = true;
    } else if (g.mode === 'caught') {
      dismiss(g);
      pressed = false;
    } else g.holding = true;
  };
  const release = () => {
    if (!pressed) return;
    pressed = false;
    if (g.mode === 'charge') {
      cast(g, g.power);
      beep(snd(), 700, 60, 'sine', 0.03);
    }
    g.holding = false;
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Partial<Game> | null>(k, null);
    restored.add(k);
    g = create(Date.now() | 0, diff());
    if (saved && Array.isArray(saved.best) && saved.best.length === SPECIES_N && typeof saved.spot === 'number') {
      Object.assign(g, saved, { fish: [], fight: null, mode: 'idle', holding: false, biter: -1, last: null, done: false });
      g.fish = [];
      travel(g, g.spot);
    } else writeJSON(k, null);
    panel = null;
    toast = null;
    parts = [];
    ended = false;
    pressed = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __reed: () => g });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      release();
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
          if (!panel && a.y < BAR) press();
        } else if (a.phase === 'up') release();
        return;
      }
      kb = true;
      if (!panel && g.mode !== 'caught' && (a.type === 'primary' || a.type === 'primaryUp')) {
        if (a.type === 'primary') press();
        else release();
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
