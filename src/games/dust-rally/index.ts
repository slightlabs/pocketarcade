import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  bendAhead,
  buyPart,
  CARS,
  createSeason,
  dirAt,
  finishRace,
  LAPS,
  order,
  partCost,
  PARTS,
  POINTS,
  PRIZE,
  ptX,
  ptY,
  RACES,
  results,
  ROAD,
  score,
  standings,
  startRace,
  stepRace,
  WORLD,
  type Race,
  type Season,
} from './logic';

export const W = 360;
export const H = 640;
const NITRO = { x: W / 2, y: H - 64, r: 38 };
const COLS = ['#f97316', '#3b82f6', '#22c55e', '#a855f7', '#eab308', '#ef4444'];
const NAMES = ['', 'Vega', 'Kato', 'Moss', 'Ruiz', 'Quinn'];
// Ground, road, road edge, dust, scenery for each theme.
const THEME = [
  ['#5f8f3e', '#a68a64', '#7a6446', '#c8b08a', '#2f6b2a'],
  ['#d9a066', '#c98a52', '#9c6236', '#f0c48c', '#6b8e3a'],
  ['#e8eef5', '#b8c2cc', '#8a96a3', '#ffffff', '#2f5d4a'],
  ['#8a6a2e', '#9c7a52', '#6e5236', '#d8b88a', '#c2410c'],
];
interface Btn { x: number; y: number; w: number; h: number; act: () => void; on: boolean }

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 5, 374761393) ^ Math.imul(b + 11, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export default function createDustRally(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const key = () => `dust-rally:save:${toDifficulty(ctx.variant())}`;
  const restored = new Set<string>();
  let s: Season = createSeason(Date.now(), toDifficulty(ctx.variant()));
  let r: Race | null = null;
  let screen: 'garage' | 'race' | 'results' = 'garage';
  let lastRes: number[] = [];
  let cam = { x: WORLD / 2, y: WORLD / 2 };
  let steer = 0;
  let boostHeld = false;
  const held = new Set<Direction>();
  let pointer: { x: number; y: number } | null = null;
  let toast = { text: '', t: 0 };
  let dust: { x: number; y: number; vx: number; vy: number; life: number; r: number }[] = [];
  let btns: Btn[] = [];
  let focus = 0;
  let keyboard = false;
  let endT = -1;
  let ended = false;
  let lastLap = -1;
  let lastBeep = 4;
  let engineT = 0;
  let lastStatus = '';
  const tex = document.createElement('canvas');
  tex.width = WORLD;
  tex.height = WORLD;
  const mini = document.createElement('canvas');
  mini.width = 160;
  mini.height = 160;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, t = 2) => (toast = { text, t });
  const save = () => writeJSON(key(), s.phase === 'done' ? null : s);
  const status = () => {
    ctx.onScore(Math.round(score(s)));
    const pos = r ? order(r).indexOf(0) + 1 : standings(s).indexOf(0) + 1;
    const st = S.status(Math.min(RACES, s.race + 1), pos);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };

  const paintTrack = (race: Race) => {
    const g = tex.getContext('2d');
    const m = mini.getContext('2d');
    if (!g || !m) return;
    const t = race.track;
    const [ground, road, edge, , tree] = THEME[t.theme]!;
    g.fillStyle = ground!;
    g.fillRect(0, 0, WORLD, WORLD);
    for (let k = 0; k < 9000; k++) {
      g.fillStyle = hash(k, 1) > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      g.fillRect(hash(k, 2) * WORLD, hash(k, 3) * WORLD, 2 + hash(k, 4) * 4, 2 + hash(k, 5) * 3);
    }
    const line = (w: number, col: string, dash?: number[]) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.lineJoin = 'round';
      g.setLineDash(dash ?? []);
      g.beginPath();
      for (let i = 0; i <= t.n; i++) g.lineTo(ptX(t, i), ptY(t, i));
      g.stroke();
      g.setLineDash([]);
    };
    line(ROAD + 26, 'rgba(0,0,0,0.12)');
    line(ROAD + 10, edge!);
    line(ROAD, road!);
    for (let k = 0; k < 4000; k++) {
      const i = Math.floor(hash(k, 6) * t.n);
      const a = dirAt(t, i) + Math.PI / 2;
      const o = (hash(k, 7) - 0.5) * ROAD;
      g.fillStyle = hash(k, 8) > 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)';
      g.fillRect(ptX(t, i) + Math.cos(a) * o, ptY(t, i) + Math.sin(a) * o, 2, 2);
    }
    // Curbs on the bends.
    for (let i = 0; i < t.n; i += 2) {
      if (bendAhead(t, i - 4, 8) < 0.3) continue;
      const a = dirAt(t, i) + Math.PI / 2;
      for (const sd of [-1, 1]) {
        g.fillStyle = (i / 2) % 2 ? '#dc2626' : '#f8fafc';
        g.save();
        g.translate(ptX(t, i) + Math.cos(a) * sd * (ROAD / 2 + 2), ptY(t, i) + Math.sin(a) * sd * (ROAD / 2 + 2));
        g.rotate(a);
        g.fillRect(-3, -10, 6, 20);
        g.restore();
      }
    }
    // Start line.
    const a0 = dirAt(t, 0);
    g.save();
    g.translate(ptX(t, 0), ptY(t, 0));
    g.rotate(a0);
    for (let y = -ROAD / 2; y < ROAD / 2; y += 8) for (let x = 0; x < 2; x++) {
      g.fillStyle = ((y + ROAD / 2) / 8 + x) % 2 < 1 ? '#111' : '#fafafa';
      g.fillRect(x * 8 - 8, y, 8, 8);
    }
    g.restore();
    // Scenery off the road.
    for (let k = 0; k < 420; k++) {
      const x = hash(k, 9) * WORLD;
      const y = hash(k, 10) * WORLD;
      let near = Infinity;
      for (let i = 0; i < t.n; i += 3) near = Math.min(near, (ptX(t, i) - x) ** 2 + (ptY(t, i) - y) ** 2);
      if (near < (ROAD * 0.85) ** 2) continue;
      const z = 10 + hash(k, 11) * 14;
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath();
      g.ellipse(x + 6, y + 8, z, z * 0.6, 0, 0, Math.PI * 2);
      g.fill();
      if (t.theme === 1 && k % 3) {
        g.fillStyle = '#9c6236';
        g.beginPath();
        g.arc(x, y, z * 0.7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#c98a52';
        g.beginPath();
        g.arc(x - 2, y - 3, z * 0.45, 0, Math.PI * 2);
        g.fill();
      } else {
        for (let j = 0; j < 3; j++) {
          g.fillStyle = shade(tree!, 0.7 + j * 0.18);
          g.beginPath();
          g.arc(x - j * 2, y - j * 3, z * (1 - j * 0.25), 0, Math.PI * 2);
          g.fill();
        }
        if (t.theme === 2) {
          g.fillStyle = 'rgba(255,255,255,0.7)';
          g.beginPath();
          g.arc(x - 5, y - 7, z * 0.35, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    m.clearRect(0, 0, 160, 160);
    m.strokeStyle = 'rgba(255,255,255,0.85)';
    m.lineWidth = 5;
    m.lineJoin = 'round';
    m.beginPath();
    for (let i = 0; i <= t.n; i++) m.lineTo((ptX(t, i) / WORLD) * 160, (ptY(t, i) / WORLD) * 160);
    m.stroke();
  };
  const shade = (c0: string, f: number) => {
    const n = parseInt(c0.slice(1), 16);
    const k = (v: number) => Math.min(255, Math.round(v * f));
    return `rgb(${k(n >> 16)},${k((n >> 8) & 255)},${k(n & 255)})`;
  };

  const begin = () => {
    r = startRace(s);
    paintTrack(r);
    screen = 'race';
    const me = r.cars[0]!;
    cam = { x: me.x, y: me.y };
    dust = [];
    lastLap = -1;
    lastBeep = 4;
    focus = 0;
    say(S.tracks[s.race]!, 2.5);
  };

  const update = (dt: number) => {
    toast.t = Math.max(0, toast.t - dt);
    if (screen === 'race' && r) {
      let st = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      if (pointer) st = Math.max(-1, Math.min(1, (pointer.x - W / 2) / 90));
      steer += (st - steer) * Math.min(1, dt * 12);
      const before = r.countdown;
      stepRace(s, r, { steer, throttle: 1, brake: held.has('down'), boost: boostHeld }, dt);
      if (before > 0) {
        const n = Math.ceil(r.countdown);
        if (n < lastBeep) {
          lastBeep = n;
          beep(snd(), n > 0 ? 440 : 880, n > 0 ? 160 : 400, 'square', 0.04);
          if (n <= 0) say(S.go, 1);
        }
      }
      const me = r.cars[0]!;
      const sp = Math.hypot(me.vx, me.vy);
      engineT -= dt;
      if (engineT <= 0 && r.countdown <= 0 && !me.done) {
        engineT = 0.12;
        beep(snd(), 60 + sp * 0.5 + (me.boost > 0 ? 40 : 0), 110, 'sawtooth', 0.012);
      }
      if (me.lap !== lastLap && me.lap >= 0) {
        if (me.lap === LAPS - 1) say(S.finalLap, 2);
        else if (me.lap > 0 && me.lap < LAPS) say(S.lap(me.lap + 1, LAPS), 1.4);
        lastLap = me.lap;
      }
      // Tyre marks and dust.
      const g = tex.getContext('2d');
      for (const c of r.cars) {
        const v = Math.hypot(c.vx, c.vy);
        if (g && (c.drift > 55 || (c === me && held.has('down') && v > 100))) {
          g.fillStyle = r.track.theme === 2 ? 'rgba(80,90,110,0.18)' : 'rgba(40,25,10,0.16)';
          for (const sd of [-1, 1]) g.fillRect(c.x - Math.cos(c.a) * 8 - Math.sin(c.a) * 6 * sd - 1.5, c.y - Math.sin(c.a) * 8 + Math.cos(c.a) * 6 * sd - 1.5, 3, 3);
        }
        if (!rm() && v > 60 && Math.random() < dt * (c.off ? 40 : 6 + c.drift / 8)) {
          dust.push({ x: c.x - Math.cos(c.a) * 10, y: c.y - Math.sin(c.a) * 10, vx: -c.vx * 0.1 + (Math.random() - 0.5) * 30, vy: -c.vy * 0.1 + (Math.random() - 0.5) * 30, life: 0, r: 4 + Math.random() * 5 });
        }
        if (c.boost > 0 && !rm() && Math.random() < dt * 30) dust.push({ x: c.x - Math.cos(c.a) * 12, y: c.y - Math.sin(c.a) * 12, vx: 0, vy: 0, life: 0.45, r: -3 });
      }
      for (const p of dust) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      dust = dust.filter((p) => p.life < 0.9);
      if (dust.length > 300) dust.splice(0, dust.length - 300);
      const tx = me.x + me.vx * 0.4;
      const ty = me.y + me.vy * 0.4 - 60;
      cam.x += (tx - cam.x) * Math.min(1, dt * 4);
      cam.y += (ty - cam.y) * Math.min(1, dt * 4);
      if (me.off && sp > 120 && Math.random() < dt * 6) haptic(ctx.settings.vibration, 8);
      if (me.done) {
        const pos = finishRace(s, r);
        lastRes = results(r);
        screen = 'results';
        boostHeld = false;
        pointer = null;
        beep(snd(), pos === 0 ? 1046 : 660, 300, 'triangle');
        beep(snd(), pos === 0 ? 1318 : 523, 500, 'triangle');
        haptic(ctx.settings.vibration, [30, 40, 30]);
        save();
        if (s.phase === 'done') {
          const p = standings(s).indexOf(0) + 1;
          ctx.onShareText?.(S.share(p, s.wins, Math.round(score(s))));
        }
      }
    }
    status();
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.5 && !ended) {
        ended = true;
        writeJSON(key(), null);
        loop.stop();
        render();
        ctx.onGameOver(Math.round(score(s)));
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
  const btn = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, act: () => void, on = true, accent = '#f97316') => {
    const i = btns.length;
    btns.push({ x, y, w, h, act, on });
    g.globalAlpha = on ? 1 : 0.4;
    g.fillStyle = 'rgba(24,24,27,0.9)';
    roundRectPath(g, x, y, w, h, 10);
    g.fill();
    g.strokeStyle = accent;
    g.lineWidth = 1.5;
    g.stroke();
    if (keyboard && focus === i) {
      g.strokeStyle = '#fde047';
      g.lineWidth = 2.5;
      roundRectPath(g, x - 3, y - 3, w + 6, h + 6, 12);
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fafafa', 'center', w - 8);
    g.globalAlpha = 1;
  };

  const drawCar = (g: CanvasRenderingContext2D, x: number, y: number, a: number, col: string, k: number) => {
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.rotate(a);
    roundRectPath(g, -10, -5, 24, 14, 4);
    g.fill();
    g.fillStyle = '#18181b';
    for (const [wx, wy] of [[-8, -8], [5, -8], [-8, 5], [5, 5]] as const) g.fillRect(wx, wy, 6, 3);
    const bg = g.createLinearGradient(0, -7, 0, 7);
    bg.addColorStop(0, shade(col, 1.25));
    bg.addColorStop(1, shade(col, 0.75));
    g.fillStyle = bg;
    roundRectPath(g, -12, -7, 24, 14, 4);
    g.fill();
    g.fillStyle = 'rgba(15,23,42,0.85)';
    roundRectPath(g, 1, -5.5, 6, 11, 2);
    g.fill();
    g.fillStyle = '#fafafa';
    g.fillRect(-9, -1.5, 8, 3);
    g.fillStyle = '#fef9c3';
    g.fillRect(10, -6, 2, 3);
    g.fillRect(10, 3, 2, 3);
    g.restore();
    if (k === 0) {
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(x, y, 19, 0, Math.PI * 2);
      g.stroke();
    }
  };

  const drawRace = (g: CanvasRenderingContext2D, race: Race) => {
    const ox = Math.round(Math.max(0, Math.min(WORLD - W, cam.x - W / 2)));
    const oy = Math.round(Math.max(0, Math.min(WORLD - H, cam.y - H / 2)));
    g.drawImage(tex, ox, oy, W, H, 0, 0, W, H);
    g.save();
    g.translate(-ox, -oy);
    const [, , , dc] = THEME[race.track.theme]!;
    for (const p of dust) {
      if (p.r < 0) {
        g.fillStyle = `rgba(56,189,248,${0.8 - p.life})`;
        g.fillRect(p.x - 2, p.y - 2, 4, 4);
        continue;
      }
      g.globalAlpha = 0.45 * (1 - p.life / 0.9);
      g.fillStyle = dc!;
      g.beginPath();
      g.arc(p.x, p.y, p.r * (1 + p.life * 1.5), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    race.cars.forEach((c, k) => {
      if (c.boost > 0) {
        g.globalCompositeOperation = 'lighter';
        const fx = c.x - Math.cos(c.a) * 15;
        const fy = c.y - Math.sin(c.a) * 15;
        const fg = g.createRadialGradient(fx, fy, 0, fx, fy, 12);
        fg.addColorStop(0, 'rgba(186,230,253,0.9)');
        fg.addColorStop(1, 'rgba(59,130,246,0)');
        g.fillStyle = fg;
        g.fillRect(fx - 12, fy - 12, 24, 24);
        g.globalCompositeOperation = 'source-over';
      }
      drawCar(g, c.x, c.y, c.a, COLS[k]!, k);
    });
    g.restore();
    const me = race.cars[0]!;
    // HUD.
    const pos = order(race).indexOf(0) + 1;
    g.fillStyle = 'rgba(9,9,11,0.7)';
    roundRectPath(g, 8, 8, 168, 58, 12);
    g.fill();
    text(g, `P${pos}`, 18, 30, '900 28px system-ui, sans-serif', pos === 1 ? '#fde047' : '#fafafa');
    text(g, `/${CARS}`, 70, 36, '700 13px system-ui, sans-serif', '#a1a1aa');
    text(g, S.lap(Math.max(1, Math.min(LAPS, me.lap + 1)), LAPS), 100, 24, '700 12px system-ui, sans-serif', '#fafafa');
    const tt = race.t;
    text(g, `${Math.floor(tt / 60)}:${(tt % 60).toFixed(1).padStart(4, '0')}`, 100, 44, '700 12px system-ui, sans-serif', '#d4d4d8');
    g.fillStyle = 'rgba(9,9,11,0.55)';
    roundRectPath(g, W - 92, 8, 84, 84, 12);
    g.fill();
    g.drawImage(mini, W - 88, 12, 76, 76);
    race.cars.forEach((c, k) => {
      g.fillStyle = COLS[k]!;
      g.beginPath();
      g.arc(W - 88 + (c.x / WORLD) * 76, 12 + (c.y / WORLD) * 76, k === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
      g.fill();
    });
    // Speed and nitro.
    const sp = Math.hypot(me.vx, me.vy);
    text(g, `${Math.round(sp * 0.45)}`, 26, H - 50, '900 30px system-ui, sans-serif', '#fafafa');
    text(g, 'km/h', 26, H - 26, '700 11px system-ui, sans-serif', '#a1a1aa');
    g.fillStyle = 'rgba(9,9,11,0.6)';
    g.beginPath();
    g.arc(NITRO.x, NITRO.y, NITRO.r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = me.boost > 0 ? '#7dd3fc' : '#38bdf8';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(NITRO.x, NITRO.y, NITRO.r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * me.nitro);
    g.stroke();
    text(g, S.nitro, NITRO.x, NITRO.y + 1, '900 12px system-ui, sans-serif', me.nitro > 0.05 ? '#e0f2fe' : '#64748b', 'center');
    if (race.countdown > 0) {
      const n = Math.ceil(race.countdown);
      g.fillStyle = 'rgba(9,9,11,0.8)';
      roundRectPath(g, W / 2 - 70, 150, 140, 50, 25);
      g.fill();
      for (let k = 0; k < 3; k++) {
        g.fillStyle = 3 - k >= n ? '#ef4444' : '#3f3f46';
        g.beginPath();
        g.arc(W / 2 - 40 + k * 40, 175, 14, 0, Math.PI * 2);
        g.fill();
      }
      if (race.t === 0 && s.race === 0) text(g, S.hint, W / 2, 230, '700 12px system-ui, sans-serif', '#fafafa', 'center', W - 30);
    }
  };

  const drawGarage = (g: CanvasRenderingContext2D) => {
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#27272a');
    bg.addColorStop(1, '#09090b');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = k % 2 ? '#f97316' : '#18181b';
      g.beginPath();
      g.moveTo(k * 44 - 20, 0);
      g.lineTo(k * 44 + 24, 0);
      g.lineTo(k * 44 + 4, 10);
      g.lineTo(k * 44 - 40, 10);
      g.fill();
    }
    const done = s.phase === 'done';
    if (screen === 'results') {
      text(g, S.results, W / 2, 36, '900 20px system-ui, sans-serif', '#fafafa', 'center');
      text(g, S.tracks[s.race - 1] ?? '', W / 2, 60, '600 12px system-ui, sans-serif', '#a1a1aa', 'center');
      lastRes.forEach((k, p) => {
        const y = 84 + p * 44;
        g.fillStyle = k === 0 ? 'rgba(249,115,22,0.25)' : 'rgba(39,39,42,0.7)';
        roundRectPath(g, 16, y, W - 32, 38, 10);
        g.fill();
        text(g, `${p + 1}`, 34, y + 19, '900 18px system-ui, sans-serif', p === 0 ? '#fde047' : '#fafafa', 'center');
        drawCar(g, 66, y + 19, 0, COLS[k]!, 1);
        text(g, k === 0 ? S.you : NAMES[k]!, 88, y + 19, '800 14px system-ui, sans-serif', '#fafafa');
        text(g, `+${POINTS[p]}`, W - 30, y + 19, '800 13px system-ui, sans-serif', '#86efac', 'right');
      });
      text(g, S.prize(PRIZE[lastRes.indexOf(0)]!), W / 2, 368, '800 16px system-ui, sans-serif', '#fde047', 'center');
      btn(g, 20, H - 76, W - 40, 56, done ? (standings(s)[0] === 0 ? S.champion : S.over(standings(s).indexOf(0) + 1)) : S.garage, () => {
        if (done) {
          if (endT < 0) endT = 0;
        } else {
          screen = 'garage';
          focus = 0;
        }
      });
      return;
    }
    text(g, S.garage, 20, 36, '900 20px system-ui, sans-serif', '#fafafa');
    text(g, S.race(s.race + 1, RACES), 20, 58, '600 12px system-ui, sans-serif', '#a1a1aa');
    text(g, `◆ ${s.money}`, W - 20, 40, '900 20px system-ui, sans-serif', '#fde047', 'right');
    PARTS.forEach((p, i) => {
      const y = 76 + i * 62;
      g.fillStyle = 'rgba(39,39,42,0.75)';
      roundRectPath(g, 14, y, W - 28, 56, 12);
      g.fill();
      text(g, S.parts[p][0], 28, y + 18, '800 14px system-ui, sans-serif', '#fafafa');
      text(g, S.parts[p][1], 28, y + 38, '600 11px system-ui, sans-serif', '#a1a1aa', 'left', 150);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = k < s.parts[p] ? '#f97316' : '#3f3f46';
        g.fillRect(186 + k * 16, y + 22, 12, 12);
      }
      const c = partCost(s, p);
      btn(g, W - 112, y + 8, 90, 40, S.buy(c), () => {
        if (buyPart(s, p)) {
          beep(snd(), 988, 160, 'triangle');
          save();
        }
      }, Number.isFinite(c) && s.money >= c, '#fde047');
    });
    text(g, S.standings, 20, 342, '800 14px system-ui, sans-serif', '#fafafa');
    standings(s).forEach((k, p) => {
      const y = 364 + p * 26;
      text(g, `${p + 1}.`, 26, y, '700 12.5px system-ui, sans-serif', '#a1a1aa');
      g.fillStyle = COLS[k]!;
      g.fillRect(48, y - 5, 10, 10);
      text(g, k === 0 ? S.you : NAMES[k]!, 66, y, `${k === 0 ? 800 : 600} 12.5px system-ui, sans-serif`, '#fafafa');
      text(g, S.pts(s.points[k]!), W - 26, y, '700 12.5px system-ui, sans-serif', '#d4d4d8', 'right');
    });
    btn(g, 20, H - 76, W - 40, 56, S.next(S.tracks[s.race]!), begin, true, '#22c55e');
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    btns = [];
    if (screen === 'race' && r) drawRace(g, r);
    else drawGarage(g);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      text(g, toast.text, W / 2, 130, '900 22px system-ui, sans-serif', '#fafafa', 'center', W - 20);
      g.globalAlpha = 1;
    }
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Season | null>(k, null);
    restored.add(k);
    if (saved && saved.phase === 'garage' && Array.isArray(saved.points)) s = saved;
    else {
      s = createSeason(Date.now(), toDifficulty(ctx.variant()));
      writeJSON(k, null);
    }
    r = null;
    screen = 'garage';
    endT = -1;
    ended = false;
    held.clear();
    pointer = null;
    boostHeld = false;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __rally: () => [s, r] });

  const onNitro = (x: number, y: number) => Math.hypot(x - NITRO.x, y - NITRO.y) < NITRO.r + 6;

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      pointer = null;
      boostHeld = false;
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (screen === 'race') {
        if (a.type === 'direction') {
          if (a.pressed) held.add(a.dir);
          else held.delete(a.dir);
        } else if (a.type === 'primary') boostHeld = true;
        else if (a.type === 'primaryUp') boostHeld = false;
        else if (a.type === 'pointer') {
          if (a.phase === 'up') {
            pointer = null;
            boostHeld = false;
          } else if (onNitro(a.x, a.y)) {
            boostHeld = true;
            pointer = null;
          } else if (!boostHeld || a.phase === 'down') pointer = { x: a.x, y: a.y };
        }
        return;
      }
      if (a.type === 'pointer' && a.phase === 'up') {
        keyboard = false;
        for (let i = btns.length - 1; i >= 0; i--) {
          const b = btns[i]!;
          if (b.on && a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h) {
            b.act();
            break;
          }
        }
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const n = btns.length || 1;
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        keyboard = true;
        const b = btns[focus];
        if (b?.on) b.act();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
