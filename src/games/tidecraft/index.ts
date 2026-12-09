import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  advance,
  biteWait,
  buyGear,
  coolerSize,
  createReel,
  createTide,
  DAY_SECONDS,
  FISH,
  GEAR,
  GEAR_MAX,
  gearCost,
  isNight,
  land,
  roll,
  sail,
  score,
  sellAll,
  species,
  stepReel,
  valueOf,
  type Catch,
  type Reel,
  type Species,
  type TideState,
} from './logic';

export const W = 360;
export const H = 640;
const SEA = 250;
const FLOOR = 556;
const BAR_Y = 572;
const SAVE = 'tidecraft:save';
const BOAT_X = 96;
const WATER: [string, string][] = [
  ['#1f8fb3', '#0b3a5c'],
  ['#20b8c4', '#0b4f6e'],
  ['#1c7a86', '#06283a'],
  ['#0d2a5a', '#01040d'],
];
const SKY: [number, string, string][] = [
  [0, '#060a1f', '#18214a'],
  [0.22, '#2c2b5a', '#8a5d86'],
  [0.3, '#f6a26b', '#ffd6a5'],
  [0.5, '#5fb4ea', '#cdeeff'],
  [0.74, '#7aa7e0', '#ffc69a'],
  [0.82, '#d9714f', '#5b3f8c'],
  [0.88, '#1a1944', '#33295a'],
  [1, '#060a1f', '#18214a'],
];

type Mode = 'idle' | 'cast' | 'wait' | 'bite' | 'reel' | 'show';
type Panel = '' | 'map' | 'log' | 'shop';
interface Btn { x: number; y: number; w: number; h: number; act: () => void; on: boolean }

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
    if (h <= t1) return [mix(a0, a1, (h - t0) / (t1 - t0)), mix(b0, b1, (h - t0) / (t1 - t0))];
  }
  return [SKY[0]![1], SKY[0]![2]];
};
const hash = (a: number, b: number) => {
  let h = Math.imul(a + 3, 374761393) ^ Math.imul(b + 9, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export default function createTidecraft(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let s: TideState = createTide(Date.now());
  let restored = false;
  const rng = createRng();
  let mode: Mode = 'idle';
  let panel: Panel = '';
  let modeT = 0;
  let wait = 0;
  let lure = { x: 240, y: 300 };
  let hooked: Catch | null = null;
  let reel: Reel | null = null;
  let holding = false;
  let shown: { c: Catch; first: boolean; record: boolean; full: boolean } | null = null;
  let toast = { text: '', t: 0 };
  let time = 0;
  let flash = 0;
  let endT = -1;
  let ended = false;
  let btns: Btn[] = [];
  let focus = 0;
  let keyboard = false;
  let lastStatus = '';
  let swimmers: { f: Species; x: number; y: number; v: number; ph: number }[] = [];
  let bubbles: { x: number; y: number; r: number }[] = [];
  let splash: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;

  const say = (text: string, t = 2.2) => (toast = { text, t });
  const save = () => writeJSON(SAVE, s.phase === 'play' ? s : null);
  const status = () => {
    ctx.onScore(score(s));
    const st = S.dayLine(Math.min(30, s.day + 1), S.weather[s.weather]);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const populate = () => {
    const pool = FISH.filter((f) => f.at === s.at);
    swimmers = Array.from({ length: 7 }, (_, i) => {
      const f = pool[Math.floor(rng() * pool.length)]!;
      return { f, x: rng() * W, y: SEA + 60 + rng() * (FLOOR - SEA - 100), v: (12 + rng() * 22) * (i % 2 ? 1 : -1), ph: rng() * 6 };
    });
  };
  const splashAt = (x: number, y: number, n: number) => {
    for (let k = 0; k < (rm() ? 3 : n); k++) splash.push({ x, y, vx: (rng() - 0.5) * 120, vy: -60 - rng() * 120, life: 0 });
  };
  const endCheck = () => {
    if (s.phase === 'done' && endT < 0) {
      endT = 0;
      say(species(s) === FISH.length ? S.complete : S.done, 4);
      beep(snd(), 1046, 600, 'triangle');
      ctx.onShareText?.(S.share(species(s), FISH.length, score(s)));
    }
  };

  // ---------- actions ----------

  const cast = (x: number) => {
    if (mode !== 'idle' || panel || s.phase !== 'play') return;
    lure = { x: Math.max(150, Math.min(W - 30, x)), y: SEA };
    mode = 'cast';
    modeT = 0;
    beep(snd(), 300, 120, 'sine', 0.03);
  };
  const strike = () => {
    if (mode === 'bite' && hooked) {
      reel = createReel(s, hooked);
      mode = 'reel';
      splashAt(lure.x, SEA, 10);
      beep(snd(), 660, 80, 'square', 0.03);
      haptic(ctx.settings.vibration, 30);
    } else if (mode === 'wait') {
      mode = 'idle';
      say(S.cast);
    }
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    flash = Math.max(0, flash - dt * 2);
    modeT += dt;
    if (!panel && s.phase === 'play') {
      const days = advance(s, dt / DAY_SECONDS);
      if (days.length) {
        say(S.newDay(s.day + 1, S.weather[s.weather]), 3);
        save();
      }
    }
    if (s.weather === 'storm' && !rm() && Math.random() < dt * 0.15) {
      flash = 0.6;
      beep(snd(), 60, 500, 'sawtooth', 0.03);
    }
    if (mode === 'cast') {
      const k = Math.min(1, modeT / 0.6);
      lure.y = SEA + k * 4;
      if (k >= 1) {
        mode = 'wait';
        modeT = 0;
        wait = biteWait(s);
        splashAt(lure.x, SEA, 6);
      }
    } else if (mode === 'wait') {
      lure.y = SEA + 40 + Math.min(1, modeT) * 60;
      if (modeT > wait) {
        hooked = roll(s);
        mode = 'bite';
        modeT = 0;
        beep(snd(), 880, 60, 'square', 0.04);
        beep(snd(), 1100, 60, 'square', 0.04);
        haptic(ctx.settings.vibration, 20);
      }
    } else if (mode === 'bite') {
      if (modeT > 0.95) {
        mode = 'idle';
        say(S.missed);
        hooked = null;
      }
    } else if (mode === 'reel' && reel && hooked) {
      const r = stepReel(reel, dt, holding, rng, s.gear.rod);
      if (!rm() && Math.random() < dt * 8) splashAt(lure.x + (rng() - 0.5) * 20, SEA, 1);
      if (r === 'caught') {
        shown = { c: hooked, ...land(s, hooked) };
        mode = 'show';
        modeT = 0;
        beep(snd(), 784, 100, 'triangle');
        beep(snd(), shown.first ? 1318 : 1046, 260, 'triangle');
        haptic(ctx.settings.vibration, [20, 30, 40]);
        splashAt(lure.x, SEA, 20);
        save();
        status();
      } else if (r === 'lost') {
        mode = 'idle';
        say(S.lost);
        beep(snd(), 180, 220, 'sine');
        hooked = null;
      }
    } else if (mode === 'show' && modeT > 2.6) {
      mode = 'idle';
      shown = null;
      hooked = null;
      endCheck();
    }
    for (const f of swimmers) {
      f.x += f.v * dt;
      if (f.x > W + 40) f.x = -40;
      if (f.x < -40) f.x = W + 40;
    }
    if (!rm() && Math.random() < dt * 3) bubbles.push({ x: rng() * W, y: FLOOR, r: 1 + rng() * 2.5 });
    for (const b of bubbles) b.y -= (20 + b.r * 10) * dt;
    bubbles = bubbles.filter((b) => b.y > SEA);
    for (const p of splash) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 400 * dt;
    }
    splash = splash.filter((p) => p.life < 0.8 && p.y < SEA + 10);
    status();
    endCheck();
    if (endT >= 0 && mode !== 'show') {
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

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };
  const btn = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, act: () => void, on = true, accent = '#2dd4bf') => {
    const i = btns.length;
    btns.push({ x, y, w, h, act, on });
    g.globalAlpha = on ? 1 : 0.42;
    g.fillStyle = 'rgba(8,25,45,0.85)';
    roundRectPath(g, x, y, w, h, 12);
    g.fill();
    g.strokeStyle = accent + 'aa';
    g.lineWidth = 1.5;
    g.stroke();
    if (keyboard && focus === i) {
      g.strokeStyle = '#fde047';
      g.lineWidth = 2.5;
      roundRectPath(g, x - 3, y - 3, w + 6, h + 6, 14);
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '700 13px system-ui, sans-serif', '#f1f5f9', 'center', w - 8);
    g.globalAlpha = 1;
  };

  const drawFish = (g: CanvasRenderingContext2D, f: Species, x: number, y: number, len: number, dir: number, wig: number, dark: boolean) => {
    g.save();
    g.translate(x, y);
    g.scale(dir, 1);
    const h = len * (f.id === 'eel' || f.id === 'moray' || f.id === 'gulper' || f.id === 'oarfish' ? 0.18 : f.id === 'flounder' || f.id === 'sunfish' || f.id === 'angel' || f.id === 'opah' ? 0.55 : f.id === 'puffer' ? 0.6 : 0.36);
    if (f.look === 3 && !dark) {
      g.globalCompositeOperation = 'lighter';
      const gl = g.createRadialGradient(0, 0, 1, 0, 0, len * 0.8);
      gl.addColorStop(0, f.col + '66');
      gl.addColorStop(1, f.col + '00');
      g.fillStyle = gl;
      g.fillRect(-len, -len, len * 2, len * 2);
      g.globalCompositeOperation = 'source-over';
    }
    const body = dark ? (s.at === 3 ? 'rgba(148,180,230,0.3)' : 'rgba(2,10,25,0.55)') : f.col;
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-len * 0.45, 0);
    g.lineTo(-len * 0.72, -h * 0.7 + wig);
    g.lineTo(-len * 0.72, h * 0.7 + wig);
    g.closePath();
    g.fill();
    g.beginPath();
    g.ellipse(0, 0, len / 2, h / 2, 0, 0, Math.PI * 2);
    g.fill();
    if (!dark) {
      g.save();
      g.clip();
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(-len / 2, -h / 2, len, h * 0.35);
      g.fillStyle = f.look === 3 ? '#ffffffaa' : 'rgba(15,23,42,0.35)';
      if (f.look === 1) for (let k = -1; k <= 1; k++) g.fillRect(k * len * 0.18 - 1.5, -h / 2, 3 + len * 0.03, h);
      if (f.look === 2 || f.look === 3) for (let k = 0; k < 5; k++) g.fillRect(-len * 0.3 + k * len * 0.13, (k % 2 ? -1 : 1) * h * 0.15, 2 + len * 0.02, 2 + len * 0.02);
      g.restore();
      g.fillStyle = '#0f172a';
      g.beginPath();
      g.arc(len * 0.28, -h * 0.1, Math.max(1.2, len * 0.04), 0, Math.PI * 2);
      g.fill();
      if (f.id === 'angler') {
        g.strokeStyle = f.col;
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(len * 0.2, -h / 2);
        g.quadraticCurveTo(len * 0.5, -h * 1.3, len * 0.6, -h * 0.7);
        g.stroke();
        g.fillStyle = '#fef08a';
        g.beginPath();
        g.arc(len * 0.6, -h * 0.7, 2.5, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  };

  const wave = (x: number) => (rm() ? 0 : Math.sin(x * 0.03 + time * 1.4) * 3 + Math.sin(x * 0.071 - time * 0.9) * 2) * (s.weather === 'storm' ? 2.2 : s.weather === 'rain' ? 1.4 : 1);

  const drawScene = (g: CanvasRenderingContext2D) => {
    const h = s.t % 1;
    const night = isNight(s.t);
    const [top, bot] = skyAt(h);
    const grey = s.weather === 'clear' ? 0 : s.weather === 'cloudy' ? 0.3 : s.weather === 'rain' ? 0.5 : 0.7;
    const sky = g.createLinearGradient(0, 0, 0, SEA);
    sky.addColorStop(0, mix(hexOf(top), '#3b4252', grey * 0.7));
    sky.addColorStop(1, mix(hexOf(bot), '#4c566a', grey * 0.7));
    g.fillStyle = sky;
    g.fillRect(0, 0, W, SEA);
    if (night) {
      g.fillStyle = '#fff';
      for (let k = 0; k < 40; k++) {
        g.globalAlpha = (1 - grey) * (0.3 + 0.7 * hash(k, 1));
        g.fillRect(hash(k, 2) * W, hash(k, 3) * SEA * 0.8, 1.4, 1.4);
      }
      g.globalAlpha = 1;
    }
    const a = (h - 0.25) * Math.PI * 2;
    const bx = W / 2 - Math.cos(a) * 150;
    const by = SEA + 20 - Math.sin(a) * 210;
    if (by < SEA) {
      const sg = g.createRadialGradient(bx, by, 4, bx, by, 60);
      sg.addColorStop(0, `rgba(255,240,190,${0.7 * (1 - grey)})`);
      sg.addColorStop(1, 'rgba(255,240,190,0)');
      g.fillStyle = sg;
      g.fillRect(bx - 60, by - 60, 120, 120);
      g.fillStyle = `rgba(255,248,220,${1 - grey * 0.8})`;
      g.beginPath();
      g.arc(bx, by, 14, 0, Math.PI * 2);
      g.fill();
    }
    const mx = W / 2 + Math.cos(a) * 150;
    const my = SEA + 20 + Math.sin(a) * 210;
    if (my < SEA) {
      g.fillStyle = `rgba(226,232,240,${1 - grey * 0.7})`;
      g.beginPath();
      g.arc(mx, my, 10, 0, Math.PI * 2);
      g.fill();
    }
    // Clouds.
    const nC = 3 + Math.round(grey * 6);
    for (let k = 0; k < nC; k++) {
      const cx = ((hash(k, 7) * (W + 200) + time * (6 + hash(k, 8) * 10) * (1 + grey)) % (W + 200)) - 100;
      const cy = 30 + hash(k, 9) * 130;
      g.fillStyle = grey > 0.4 ? `rgba(71,85,105,${0.6 + grey * 0.3})` : night ? 'rgba(148,163,184,0.25)' : 'rgba(255,255,255,0.7)';
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        g.ellipse(cx + j * 18, cy - (j % 2) * 7, 24, 12, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Shoreline for each fishing ground.
    if (s.at === 0) {
      g.fillStyle = '#2f4d3a';
      g.beginPath();
      g.moveTo(W - 140, SEA);
      g.quadraticCurveTo(W - 70, SEA - 60, W + 10, SEA - 40);
      g.lineTo(W + 10, SEA);
      g.fill();
      g.fillStyle = '#f1f5f9';
      g.fillRect(W - 56, SEA - 92, 10, 46);
      g.fillStyle = '#ef4444';
      g.fillRect(W - 56, SEA - 78, 10, 7);
      g.fillStyle = '#fde68a';
      g.fillRect(W - 57, SEA - 99, 12, 7);
      if (night) {
        g.fillStyle = 'rgba(253,230,138,0.18)';
        const la = time * 0.9;
        g.beginPath();
        g.moveTo(W - 51, SEA - 95);
        g.lineTo(W - 51 + Math.cos(la) * 300, SEA - 95 - 24);
        g.lineTo(W - 51 + Math.cos(la) * 300, SEA - 95 + 24);
        g.fill();
      }
    } else if (s.at === 1) {
      g.fillStyle = '#f5deb3';
      g.beginPath();
      g.ellipse(W - 70, SEA + 2, 70, 12, 0, Math.PI, 0);
      g.fill();
      g.strokeStyle = '#7c5a3c';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(W - 70, SEA - 8);
      g.quadraticCurveTo(W - 64, SEA - 40, W - 74, SEA - 62);
      g.stroke();
      g.fillStyle = '#15803d';
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.ellipse(W - 74 + Math.cos(k * 1.3) * 14, SEA - 62 + Math.sin(k * 1.3) * 5, 16, 4, k * 1.3, 0, Math.PI * 2);
        g.fill();
      }
    } else if (s.at === 2) {
      g.fillStyle = '#334155';
      g.beginPath();
      g.moveTo(W - 110, SEA);
      g.lineTo(W - 96, SEA - 70);
      g.lineTo(W - 80, SEA - 76);
      g.lineTo(W - 70, SEA);
      g.moveTo(W - 60, SEA);
      g.lineTo(W - 48, SEA - 40);
      g.lineTo(W - 36, SEA);
      g.fill();
    }
    // Water.
    const [w0, w1] = WATER[s.at]!;
    const wg = g.createLinearGradient(0, SEA, 0, FLOOR);
    wg.addColorStop(0, mix(w0, '#0b1a2e', night ? 0.55 : grey * 0.3));
    wg.addColorStop(1, mix(w1, '#000000', night ? 0.5 : 0));
    g.fillStyle = wg;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) g.lineTo(x, SEA + wave(x));
    g.lineTo(W, H);
    g.fill();
    if (!night && s.at < 3) {
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 5; k++) {
        const x = (hash(k, 4) * W + Math.sin(time * 0.3 + k) * 20) | 0;
        g.fillStyle = `rgba(200,240,255,${0.05 * (1 - grey)})`;
        g.beginPath();
        g.moveTo(x, SEA);
        g.lineTo(x + 26, SEA);
        g.lineTo(x + 70, FLOOR);
        g.lineTo(x + 20, FLOOR);
        g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    }
    // Sea floor and plants.
    if (s.at < 3) {
      g.fillStyle = ['#c2a878', '#e6cf9a', '#3f4a3c'][s.at]!;
      g.beginPath();
      g.moveTo(0, FLOOR + 20);
      for (let x = 0; x <= W; x += 20) g.lineTo(x, FLOOR - 6 + hash(x, s.at) * 10);
      g.lineTo(W, FLOOR + 20);
      g.fill();
    }
    for (let k = 0; k < (s.at === 2 ? 9 : 6); k++) {
      const x = 20 + k * (W / (s.at === 2 ? 9 : 6)) + hash(k, 5) * 20;
      const sw = rm() ? 0 : Math.sin(time * 1.2 + k) * 8;
      if (s.at === 2) {
        g.strokeStyle = '#3f6212';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x, FLOOR);
        g.bezierCurveTo(x + sw, FLOOR - 100, x - sw, FLOOR - 200, x + sw * 1.5, SEA + 30 + hash(k, 6) * 50);
        g.stroke();
      } else if (s.at === 1) {
        g.fillStyle = ['#f472b6', '#fb923c', '#a78bfa', '#facc15'][k % 4]!;
        for (let j = 0; j < 4; j++) {
          g.beginPath();
          g.ellipse(x + (j - 1.5) * 7 + sw * 0.2, FLOOR - 10 - j * 9, 6, 10, (j - 1.5) * 0.3, 0, Math.PI * 2);
          g.fill();
        }
      } else if (s.at === 0) {
        g.strokeStyle = '#4d7c0f';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, FLOOR);
        g.quadraticCurveTo(x + sw, FLOOR - 25, x + sw * 0.6, FLOOR - 40);
        g.stroke();
      } else {
        g.fillStyle = `rgba(103,232,249,${0.3 + 0.3 * Math.sin(time * 2 + k)})`;
        g.fillRect(x, SEA + 80 + hash(k, 2) * 200, 2, 2);
      }
    }
    if (s.at === 0) {
      g.fillStyle = '#5b4636';
      for (let k = 0; k < 3; k++) g.fillRect(8 + k * 22, SEA - 20, 7, FLOOR - SEA + 20);
      g.fillStyle = '#7c5f48';
      g.fillRect(0, SEA - 26, 78, 8);
    }
    for (const f of swimmers) {
      const len = Math.min(54, 14 + (f.f.size[0] + f.f.size[1]) / 8);
      drawFish(g, f.f, f.x, f.y + Math.sin(time * 1.5 + f.ph) * 6, len, Math.sign(f.v), rm() ? 0 : Math.sin(time * 8 + f.ph) * 2, !s.log[f.f.id]);
    }
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (const b of bubbles) {
      g.beginPath();
      g.arc(b.x + Math.sin(b.y * 0.05) * 3, b.y, b.r, 0, Math.PI * 2);
      g.fill();
    }
    // Boat, fisher and line.
    const bob = wave(BOAT_X);
    const tilt = rm() ? 0 : (wave(BOAT_X + 10) - wave(BOAT_X - 10)) / 30;
    g.save();
    g.translate(BOAT_X, SEA + bob - 4);
    g.rotate(tilt);
    const hull = g.createLinearGradient(0, 0, 0, 18);
    hull.addColorStop(0, ['#b45309', '#dc2626', '#1d4ed8', '#f8fafc'][s.gear.boat]!);
    hull.addColorStop(1, '#451a03');
    g.fillStyle = hull;
    g.beginPath();
    g.moveTo(-46, 0);
    g.lineTo(42, 0);
    g.lineTo(30, 16);
    g.lineTo(-38, 16);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.fillRect(-44, 2, 84, 2);
    if (s.gear.boat >= 2) {
      g.fillStyle = '#e2e8f0';
      g.fillRect(-36, -22, 26, 22);
      g.fillStyle = night ? '#fde68a' : '#93c5fd';
      g.fillRect(-31, -17, 7, 7);
      g.fillRect(-21, -17, 7, 7);
    }
    // The fisher.
    g.fillStyle = '#facc15';
    g.fillRect(4, -20, 10, 20);
    g.fillStyle = '#fcd9b6';
    g.beginPath();
    g.arc(9, -25, 5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0f766e';
    g.fillRect(3, -31, 12, 4);
    g.restore();
    const tipX = BOAT_X + 50;
    const tipY = SEA + bob - 56;
    g.strokeStyle = '#78350f';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(BOAT_X + 12, SEA + bob - 18);
    const bend = mode === 'reel' && holding ? 10 : 0;
    g.quadraticCurveTo(BOAT_X + 30, SEA + bob - 40 + bend, tipX, tipY + bend * 1.5);
    g.stroke();
    if (mode !== 'idle' && mode !== 'show') {
      const lx = mode === 'cast' ? tipX + (lure.x - tipX) * Math.min(1, modeT / 0.6) : lure.x;
      const ly = mode === 'cast' ? tipY - Math.sin(Math.min(1, modeT / 0.6) * Math.PI) * 80 + (SEA - tipY) * Math.min(1, modeT / 0.6) : SEA + wave(lure.x);
      g.strokeStyle = 'rgba(241,245,249,0.7)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(tipX, tipY + bend * 1.5);
      g.quadraticCurveTo((tipX + lx) / 2, Math.max(tipY, ly) + 20, lx, ly);
      if (mode !== 'cast') g.lineTo(lx, lure.y);
      g.stroke();
      // Bobber.
      const dip = mode === 'bite' ? 6 + Math.sin(time * 30) * 3 : mode === 'reel' ? 8 : 0;
      g.fillStyle = '#ef4444';
      g.beginPath();
      g.arc(lx, ly + dip, 5, Math.PI, 0);
      g.fill();
      g.fillStyle = '#f8fafc';
      g.beginPath();
      g.arc(lx, ly + dip, 5, 0, Math.PI);
      g.fill();
      if (mode === 'bite') {
        text(g, '!', lx, ly - 22, '900 26px system-ui, sans-serif', '#fde047', 'center');
      }
      if (mode === 'reel' && hooked) {
        const f = FISH.find((x) => x.id === hooked!.id)!;
        drawFish(g, f, lx + Math.sin(time * 9) * 10, lure.y + 10, Math.min(70, 18 + hooked.size / 6), Math.sin(time * 3) > 0 ? 1 : -1, Math.sin(time * 25) * 3, true);
      }
    }
    g.fillStyle = 'rgba(255,255,255,0.8)';
    for (const p of splash) g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    if (s.weather === 'rain' || s.weather === 'storm') {
      g.strokeStyle = 'rgba(191,219,254,0.45)';
      g.lineWidth = 1;
      g.beginPath();
      const n = s.weather === 'storm' ? 120 : 60;
      for (let k = 0; k < n; k++) {
        const x = (hash(k, 11) * (W + 60) - ((time * 140) % 60) + time * 30 * (k % 3)) % (W + 60);
        const y = (hash(k, 12) * SEA + time * 520 * (0.8 + hash(k, 13) * 0.4)) % SEA;
        g.moveTo(x, y);
        g.lineTo(x - 4, y + 11);
      }
      g.stroke();
    }
    if (flash > 0) {
      g.fillStyle = `rgba(226,232,255,${flash * 0.5})`;
      g.fillRect(0, 0, W, H);
    }
  };
  const hexOf = (c: string) => {
    if (c.startsWith('#')) return c;
    const m = c.match(/\d+/g)!.map(Number);
    return '#' + m.map((v) => v.toString(16).padStart(2, '0')).join('');
  };

  const drawReel = (g: CanvasRenderingContext2D) => {
    if (mode !== 'reel' || !reel) return;
    const x = 314;
    const y0 = 276;
    const hh = 260;
    g.fillStyle = 'rgba(8,25,45,0.85)';
    roundRectPath(g, x - 6, y0 - 6, 44, hh + 12, 12);
    g.fill();
    g.fillStyle = 'rgba(56,189,248,0.15)';
    g.fillRect(x, y0, 18, hh);
    const zy = y0 + hh - (reel.zone + reel.zoneH) * hh;
    const inside = reel.fish >= reel.zone && reel.fish <= reel.zone + reel.zoneH;
    g.fillStyle = inside ? 'rgba(74,222,128,0.7)' : 'rgba(250,204,21,0.55)';
    roundRectPath(g, x, zy, 18, reel.zoneH * hh, 6);
    g.fill();
    const fy = y0 + hh - reel.fish * hh;
    const f = FISH.find((q) => q.id === hooked?.id)!;
    drawFish(g, f, x + 9, fy, 22, 1, Math.sin(time * 20) * 2, false);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.fillRect(x + 23, y0, 7, hh);
    const pg = g.createLinearGradient(0, y0 + hh, 0, y0);
    pg.addColorStop(0, '#f87171');
    pg.addColorStop(0.5, '#facc15');
    pg.addColorStop(1, '#4ade80');
    g.fillStyle = pg;
    g.fillRect(x + 23, y0 + hh * (1 - reel.progress), 7, hh * reel.progress);
    if (modeT < 3) text(g, S.hold, 150, SEA + 60, '700 12.5px system-ui, sans-serif', '#e0f2fe', 'center', 280);
  };

  const drawShown = (g: CanvasRenderingContext2D) => {
    if (mode !== 'show' || !shown) return;
    const f = FISH.find((x) => x.id === shown!.c.id)!;
    const k = Math.min(1, modeT * 4);
    g.globalAlpha = k;
    g.fillStyle = 'rgba(8,25,45,0.92)';
    roundRectPath(g, 30, 150, W - 60, 230, 18);
    g.fill();
    g.strokeStyle = f.col;
    g.lineWidth = 2;
    g.stroke();
    if (shown.first || shown.record) text(g, shown.first ? S.first : S.record, W / 2, 178, '900 16px system-ui, sans-serif', '#fde047', 'center');
    drawFish(g, f, W / 2, 255, 120 * (0.8 + 0.2 * k), 1, Math.sin(time * 6) * 3, false);
    text(g, S.caught(S.fish[f.id]!, shown.c.size), W / 2, 324, '800 17px system-ui, sans-serif', '#f8fafc', 'center', W - 80);
    text(g, shown.full ? S.full : `◉ ${valueOf(shown.c)}`, W / 2, 352, '700 13px system-ui, sans-serif', shown.full ? '#fca5a5' : '#fde68a', 'center', W - 80);
    g.globalAlpha = 1;
  };

  const drawHud = (g: CanvasRenderingContext2D) => {
    g.fillStyle = 'rgba(8,25,45,0.7)';
    roundRectPath(g, 8, 8, W - 16, 44, 12);
    g.fill();
    text(g, S.places[s.at]!, 18, 22, '800 14px system-ui, sans-serif', '#f8fafc');
    text(g, S.dayLine(Math.min(30, s.day + 1), S.weather[s.weather]), 18, 40, '600 11.5px system-ui, sans-serif', '#bae6fd');
    text(g, `◉ ${s.coins}`, W - 18, 22, '800 14px system-ui, sans-serif', '#fde047', 'right');
    text(g, `▣ ${s.cooler.length}/${coolerSize(s)}`, W - 18, 40, '700 11.5px system-ui, sans-serif', s.cooler.length >= coolerSize(s) ? '#fca5a5' : '#e2e8f0', 'right');
    const cool = s.cooler.reduce((a, c) => a + valueOf(c), 0);
    const items: [string, () => void, boolean][] = [
      [S.travel, () => (panel = 'map'), true],
      [S.log, () => (panel = 'log'), true],
      [S.shop, () => (s.at === 0 ? (panel = 'shop') : say(S.shopHarbour)), s.at === 0],
      [S.sell(cool), () => {
        const v = sellAll(s);
        if (v) {
          say(S.sold(v));
          beep(snd(), 1200, 120, 'triangle');
          beep(snd(), 1500, 160, 'triangle');
          save();
        }
      }, s.at === 0 && s.cooler.length > 0],
    ];
    items.forEach(([label, act, on], n) => btn(g, 6 + n * 88, BAR_Y, 84, 58, label, () => {
      act();
      focus = 0;
    }, on && (mode === 'idle' || mode === 'wait'), n === 3 ? '#fde047' : '#38bdf8'));
    if (mode === 'idle' && !panel && endT < 0) text(g, S.cast, W / 2, SEA + 40, '700 13px system-ui, sans-serif', 'rgba(224,242,254,0.85)', 'center');
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '800 14px system-ui, sans-serif';
      const w = Math.min(W - 20, g.measureText(toast.text).width + 28);
      g.fillStyle = 'rgba(8,25,45,0.9)';
      roundRectPath(g, W / 2 - w / 2, 64, w, 30, 15);
      g.fill();
      text(g, toast.text, W / 2, 79.5, '800 13.5px system-ui, sans-serif', '#fde68a', 'center', W - 30);
      g.globalAlpha = 1;
    }
  };

  const panelBg = (g: CanvasRenderingContext2D, title: string) => {
    g.fillStyle = 'rgba(3,12,26,0.94)';
    g.fillRect(0, 0, W, H);
    text(g, title, W / 2, 34, '800 18px system-ui, sans-serif', '#f8fafc', 'center');
    btn(g, 8, BAR_Y, W - 16, 58, S.back, () => {
      panel = '';
      focus = 0;
    }, true, '#64748b');
  };

  const drawPanel = (g: CanvasRenderingContext2D) => {
    if (panel === 'map') {
      panelBg(g, S.travel);
      S.places.forEach((name, i) => {
        const y = 70 + i * 120;
        const [w0, w1] = WATER[i]!;
        const gr = g.createLinearGradient(0, y, 0, y + 108);
        gr.addColorStop(0, w0);
        gr.addColorStop(1, w1);
        g.fillStyle = gr;
        roundRectPath(g, 16, y, W - 32, 108, 16);
        g.fill();
        const pool = FISH.filter((f) => f.at === i);
        pool.forEach((f, k) => drawFish(g, f, 50 + k * 50, y + 74, 30, 1, 0, !s.log[f.id]));
        text(g, name, 30, y + 26, '800 17px system-ui, sans-serif', '#fff');
        const n = pool.filter((f) => s.log[f.id]).length;
        text(g, i === s.at ? S.here : i > s.gear.boat ? S.needBoat : `${n}/${pool.length}`, W - 30, y + 26, '700 12px system-ui, sans-serif', i > s.gear.boat ? '#fca5a5' : '#e0f2fe', 'right');
        btns.push({ x: 16, y, w: W - 32, h: 108, on: i !== s.at && i <= s.gear.boat, act: () => {
          sail(s, i);
          panel = '';
          populate();
          beep(snd(), 330, 300, 'sine');
          say(S.places[i]!);
          save();
        } });
        if (keyboard && btns.length - 1 === focus) {
          g.strokeStyle = '#fde047';
          g.lineWidth = 2.5;
          roundRectPath(g, 13, y - 3, W - 26, 114, 18);
          g.stroke();
        }
      });
    } else if (panel === 'log') {
      panelBg(g, S.logTitle(species(s), FISH.length));
      FISH.forEach((f, i) => {
        const x = 8 + (i % 3) * 116;
        const y = 56 + Math.floor(i / 3) * 63;
        const e = s.log[f.id];
        g.fillStyle = e ? 'rgba(14,116,144,0.35)' : 'rgba(30,41,59,0.6)';
        roundRectPath(g, x, y, 112, 58, 10);
        g.fill();
        drawFish(g, f, x + 26, y + 28, 34, 1, 0, !e);
        text(g, e ? S.fish[f.id]! : S.unknown, x + 48, y + 17, '700 10.5px system-ui, sans-serif', e ? '#f1f5f9' : '#64748b', 'left', 62);
        if (e) text(g, S.best(e.best, e.n), x + 48, y + 33, '600 9px system-ui, sans-serif', '#bae6fd', 'left', 62);
        else {
          const hint = S.hint(S.places[f.at]!, S.when[f.when]!, f.weather ? S.weather[f.weather] : '');
          text(g, hint, x + 48, y + 33, '600 8.5px system-ui, sans-serif', '#94a3b8', 'left', 62);
        }
        text(g, `◉ ${f.price}`, x + 48, y + 47, '600 9px system-ui, sans-serif', '#fde68a', 'left', 62);
      });
    } else if (panel === 'shop') {
      panelBg(g, S.shop);
      GEAR.forEach((gr, i) => {
        const y = 70 + i * 116;
        g.fillStyle = 'rgba(14,116,144,0.25)';
        roundRectPath(g, 16, y, W - 32, 104, 16);
        g.fill();
        text(g, S.gear[gr][0], 32, y + 28, '800 17px system-ui, sans-serif', '#f8fafc');
        text(g, S.gear[gr][1], 32, y + 52, '600 12px system-ui, sans-serif', '#bae6fd', 'left', 180);
        for (let k = 0; k < GEAR_MAX[gr]; k++) {
          g.fillStyle = k < s.gear[gr] ? '#2dd4bf' : 'rgba(148,163,184,0.3)';
          g.fillRect(32 + k * 18, y + 72, 14, 10);
        }
        const c = gearCost(s, gr);
        btn(g, W - 136, y + 28, 104, 48, Number.isFinite(c) ? `◉ ${c}` : '✓', () => {
          if (buyGear(s, gr)) {
            beep(snd(), 988, 160, 'triangle');
            save();
          }
        }, Number.isFinite(c) && s.coins >= c, '#fde047');
      });
    }
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    btns = [];
    drawScene(g);
    drawReel(g);
    drawShown(g);
    drawHud(g);
    if (panel) {
      btns = [];
      drawPanel(g);
    }
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = restored ? null : readJSON<TideState | null>(SAVE, null);
    restored = true;
    if (saved && saved.phase === 'play' && saved.gear && saved.log) {
      s = saved;
      say(S.dayLine(s.day + 1, S.weather[s.weather]), 2.5);
    } else {
      s = createTide(Date.now());
      writeJSON(SAVE, null);
    }
    mode = 'idle';
    panel = '';
    hooked = null;
    reel = null;
    shown = null;
    holding = false;
    endT = -1;
    ended = false;
    lastStatus = '';
    populate();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __tide: () => s, __tideMode: () => mode });

  const press = (x: number, y: number) => {
    for (let i = btns.length - 1; i >= 0; i--) {
      const b = btns[i]!;
      if (b.on && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        b.act();
        return true;
      }
    }
    return false;
  };
  const onButton = (x: number, y: number) => btns.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      holding = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          if (panel || onButton(a.x, a.y)) return;
          keyboard = false;
          if (mode === 'idle') cast(a.x);
          else if (mode === 'bite' || mode === 'wait') strike();
          else if (mode === 'reel') holding = true;
        } else if (a.phase === 'up') {
          holding = false;
          if (panel || onButton(a.x, a.y)) press(a.x, a.y);
        }
      } else if (a.type === 'primary') {
        if (panel) {
          keyboard = true;
          const b = btns[focus];
          if (b?.on) b.act();
        } else if (mode === 'idle') cast(240);
        else if (mode === 'bite' || mode === 'wait') strike();
        else if (mode === 'reel') holding = true;
      } else if (a.type === 'primaryUp') holding = false;
      else if (a.type === 'direction' && a.pressed && panel) {
        keyboard = true;
        const n = btns.length || 1;
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'digit' && !panel && (mode === 'idle' || mode === 'wait') && a.value >= 1 && a.value <= 4) {
        keyboard = true;
        const b = btns[a.value - 1];
        if (b?.on) b.act();
      } else if (a.type === 'digit' && panel && a.value === 0) panel = '';
    },
    dispose: () => {
      loop.stop();
      if (s.phase === 'play') save();
    },
  };
}
