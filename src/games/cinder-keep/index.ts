import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  build,
  burst,
  burstCooldown,
  buyPerk,
  createKeep,
  CX,
  CY,
  FOES,
  GATE,
  keepRepairCost,
  KEEP_R,
  NIGHTS,
  perkCost,
  PERKS,
  repairKeep,
  repairWalls,
  score,
  SEGMENTS,
  startNight,
  stepNight,
  TOWER_COST,
  TOWER_KINDS,
  TOWER_STATS,
  towerPos,
  upgradeCost,
  upgradeTower,
  WALL_R,
  wallRepairCost,
  type Ev,
  type Foe,
  type KeepState,
  type Night,
} from './logic';

export const W = 360;
export const H = 640;
const BURST = { x: W - 104, y: H - 82, w: 92, h: 70 };
interface Btn { x: number; y: number; w: number; h: number; act: () => void; on: boolean }

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 13, 374761393) ^ Math.imul(b + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const FOE_COL: Record<string, [string, string]> = {
  goblin: ['#4d7c0f', '#bef264'],
  wolf: ['#57534e', '#e7e5e4'],
  brute: ['#7c2d12', '#fdba74'],
  archer: ['#7f1d1d', '#fca5a5'],
  ram: ['#78350f', '#fbbf24'],
  giant: ['#292524', '#fb923c'],
};

export default function createCinderKeep(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const key = () => `cinder-keep:save:${toDifficulty(ctx.variant())}`;
  const restored = new Set<string>();
  let s: KeepState = createKeep(Date.now(), toDifficulty(ctx.variant()));
  let n: Night | null = null;
  let time = 0;
  let toast = { text: '', t: 0 };
  let shake = 0;
  let endT = -1;
  let ended = false;
  let btns: Btn[] = [];
  let focus = 0;
  let keyboard = false;
  let lastStatus = '';
  let stick: { ax: number; ay: number; x: number; y: number } | null = null;
  const held = new Set<Direction>();
  let parts: { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; s: number }[] = [];
  let swings: { x: number; y: number; a: number; t: number }[] = [];
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;

  // Painted once: grass, road, clearing and forest.
  const ground = document.createElement('canvas');
  ground.width = W * 2;
  ground.height = H * 2;
  const dark = document.createElement('canvas');
  dark.width = W;
  dark.height = H;
  const paintGround = () => {
    const g = ground.getContext('2d');
    if (!g) return;
    g.scale(2, 2);
    const bg = g.createRadialGradient(CX, CY, 40, CX, CY, 380);
    bg.addColorStop(0, '#5b7f3a');
    bg.addColorStop(1, '#2f4a24');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 1400; k++) {
      g.fillStyle = hash(k, 1) > 0.5 ? 'rgba(120,160,70,0.35)' : 'rgba(30,50,20,0.35)';
      g.fillRect(hash(k, 2) * W, hash(k, 3) * H, 2, 1 + hash(k, 4) * 3);
    }
    g.fillStyle = '#8a6a45';
    g.beginPath();
    g.moveTo(CX - 16, CY + WALL_R - 4);
    g.bezierCurveTo(CX - 20, 470, CX + 30, 540, CX + 10, H);
    g.lineTo(CX + 44, H);
    g.bezierCurveTo(CX + 60, 540, CX + 10, 470, CX + 16, CY + WALL_R - 4);
    g.fill();
    g.fillStyle = 'rgba(160,130,90,0.5)';
    g.beginPath();
    g.arc(CX, CY, WALL_R - 4, 0, Math.PI * 2);
    g.fill();
    for (let k = 0; k < 90; k++) {
      const a = hash(k, 5) * Math.PI * 2;
      const r = 210 + hash(k, 6) * 200;
      const x = CX + Math.cos(a) * r * 0.75;
      const y = CY + Math.sin(a) * r;
      if (Math.abs(x - CX - 20) < 34 && y > CY) continue;
      const z = 14 + hash(k, 7) * 14;
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath();
      g.ellipse(x + 4, y + 6, z, z * 0.7, 0, 0, Math.PI * 2);
      g.fill();
      for (let j = 0; j < 3; j++) {
        g.fillStyle = ['#1f3d1c', '#2a5124', '#376b2c'][j]!;
        g.beginPath();
        g.arc(x - j * 2, y - j * 3, z * (1 - j * 0.22), 0, Math.PI * 2);
        g.fill();
      }
    }
    for (let k = 0; k < 18; k++) {
      g.fillStyle = '#78716c';
      g.beginPath();
      g.ellipse(hash(k, 8) * W, 80 + hash(k, 9) * 500, 4 + hash(k, 10) * 4, 3, 0, 0, Math.PI * 2);
      g.fill();
    }
  };
  paintGround();

  const say = (text: string, t = 2.2) => (toast = { text, t });
  const save = () => writeJSON(key(), s.phase === 'day' ? s : null);
  const status = () => {
    ctx.onScore(score(s));
    const st = S.status(s.night, Math.ceil(s.keep), s.gold);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const burstFx = (x: number, y: number, col: string, k: number, sp = 90) => {
    for (let i = 0; i < (rm() ? Math.min(3, k) : k); i++) {
      const a = Math.random() * Math.PI * 2;
      const v = sp * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0, max: 0.4 + Math.random() * 0.5, col, s: 1.5 + Math.random() * 2 });
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'swing') {
        swings.push({ x: e.x, y: e.y, a: e.a, t: 0 });
        beep(snd(), 520 + Math.random() * 80, 40, 'triangle', 0.025);
      } else if (e.t === 'hit') {
        burstFx(e.x, e.y, e.fire ? '#fb923c' : '#fde68a', 3, 60);
      } else if (e.t === 'kill') {
        burstFx(e.x, e.y, FOE_COL[e.kind]![1], e.kind === 'giant' ? 80 : 12, e.kind === 'giant' ? 200 : 90);
        beep(snd(), 180, 90, 'sawtooth', 0.03);
        if (e.kind === 'giant') shake = 0.8;
      } else if (e.t === 'arrow') beep(snd(), e.heavy ? 200 : 900, 25, 'square', 0.012);
      else if (e.t === 'wall' && e.broke) {
        say(S.wallDown);
        shake = 0.4;
        beep(snd(), 90, 400, 'sawtooth', 0.05);
        haptic(ctx.settings.vibration, 60);
      } else if (e.t === 'keep') {
        shake = Math.max(shake, 0.15);
        beep(snd(), 110, 80, 'square', 0.03);
      } else if (e.t === 'hurt') {
        shake = Math.max(shake, 0.12);
        haptic(ctx.settings.vibration, 15);
      } else if (e.t === 'down') {
        say(S.down);
        beep(snd(), 140, 500, 'sawtooth', 0.04);
      } else if (e.t === 'burst') {
        burstFx(e.x, e.y, '#fb923c', 40, 200);
        shake = 0.25;
        beep(snd(), 80, 300, 'sawtooth', 0.05);
        beep(snd(), 300, 200, 'triangle', 0.04);
      } else if (e.t === 'boss') {
        say(S.boss, 3);
        beep(snd(), 55, 900, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 150);
      } else if (e.t === 'dawn') {
        const earned = n?.earned ?? 0;
        n = null;
        if (s.phase === 'won') finish();
        else {
          say(S.dawn(earned + 30 + (s.night - 1) * 5), 3);
          beep(snd(), 660, 200, 'triangle');
          beep(snd(), 880, 300, 'triangle');
          focus = 0;
          save();
          ctx.onStage?.(s.night, s);
        }
      } else if (e.t === 'lost') finish();
    }
    status();
  };

  const finish = () => {
    if (endT >= 0) return;
    endT = 0;
    const won = s.phase === 'won';
    if (won) ctx.onStage?.(1);
    say(won ? S.won : S.lost, 4);
    beep(snd(), won ? 1046 : 80, 800, 'triangle');
    ctx.onShareText?.(S.share(won, s.night, score(s)));
    writeJSON(key(), null);
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    shake = Math.max(0, shake - dt);
    if (n && s.phase === 'night') {
      let mx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
      let my = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
      if (stick) {
        const dx = stick.x - stick.ax;
        const dy = stick.y - stick.ay;
        const d = Math.hypot(dx, dy);
        if (d > 5) {
          mx = (dx / d) * Math.min(1, d / 34);
          my = (dy / d) * Math.min(1, d / 34);
        }
      }
      handle(stepNight(s, n, dt, mx, my));
      if (n) for (const f of n.foes) if (f.burn > 0 && !rm() && Math.random() < dt * 12) parts.push({ x: f.x + (Math.random() - 0.5) * 8, y: f.y - 4, vx: 0, vy: -40, life: 0, max: 0.5, col: '#fb923c', s: 2 });
    }
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
    }
    parts = parts.filter((p) => p.life < p.max);
    if (parts.length > 500) parts.splice(0, parts.length - 500);
    for (const w of swings) w.t += dt;
    swings = swings.filter((w) => w.t < 0.2);
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.5 && !ended) {
        ended = true;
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
  const btn = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, act: () => void, on = true, accent = '#fb923c') => {
    const i = btns.length;
    btns.push({ x, y, w, h, act, on });
    g.globalAlpha = on ? 1 : 0.42;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#3b2a1e');
    gr.addColorStop(1, '#241810');
    g.fillStyle = gr;
    roundRectPath(g, x, y, w, h, 9);
    g.fill();
    g.strokeStyle = accent + 'aa';
    g.lineWidth = 1.4;
    g.stroke();
    if (keyboard && focus === i) {
      g.strokeStyle = '#fde047';
      g.lineWidth = 2.5;
      roundRectPath(g, x - 3, y - 3, w + 6, h + 6, 11);
      g.stroke();
    }
    text(g, label, x + w / 2, y + h / 2 + 1, '700 11.5px system-ui, sans-serif', '#fef3c7', 'center', w - 6);
    g.globalAlpha = 1;
  };

  const flame = (g: CanvasRenderingContext2D, x: number, y: number, z: number) => {
    const f = rm() ? 1 : 1 + Math.sin(time * 18 + x) * 0.15;
    g.fillStyle = '#f97316';
    g.beginPath();
    g.ellipse(x, y - z * 0.6 * f, z * 0.55, z * f, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fde047';
    g.beginPath();
    g.ellipse(x, y - z * 0.4 * f, z * 0.28, z * 0.55 * f, 0, 0, Math.PI * 2);
    g.fill();
  };

  const drawCastle = (g: CanvasRenderingContext2D, night: boolean) => {
    // Wall segments around an octagon.
    for (let k = 0; k < SEGMENTS; k++) {
      const a0 = (k - 0.5) * (Math.PI / 4);
      const a1 = (k + 0.5) * (Math.PI / 4);
      const x0 = CX + Math.cos(a0) * WALL_R;
      const y0 = CY + Math.sin(a0) * WALL_R;
      const x1 = CX + Math.cos(a1) * WALL_R;
      const y1 = CY + Math.sin(a1) * WALL_R;
      const hp = s.walls[k]! / s.wallMax;
      if (hp <= 0) {
        g.fillStyle = '#57534e';
        for (let j = 0; j < 7; j++) {
          const f = j / 6;
          g.beginPath();
          g.arc(x0 + (x1 - x0) * f + (hash(k, j) - 0.5) * 8, y0 + (y1 - y0) * f + (hash(j, k) - 0.5) * 8, 3 + hash(k + j, 2) * 3, 0, Math.PI * 2);
          g.fill();
        }
        continue;
      }
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(x0 + 2, y0 + 4);
      g.lineTo(x1 + 2, y1 + 4);
      g.stroke();
      g.strokeStyle = k === GATE ? '#7c4a1e' : `rgb(${Math.round(120 + 40 * hp)},${Math.round(113 + 35 * hp)},${Math.round(108 + 30 * hp)})`;
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      g.lineCap = 'butt';
      // Crenellations.
      g.fillStyle = k === GATE ? '#a16207' : '#d6d3d1';
      for (let j = 1; j < 6; j++) {
        const f = j / 6;
        g.fillRect(x0 + (x1 - x0) * f - 2, y0 + (y1 - y0) * f - 2, 4, 4);
      }
      if (hp < 0.5) {
        g.strokeStyle = '#1c1917';
        g.lineWidth = 1.2;
        g.beginPath();
        const mx = (x0 + x1) / 2;
        const my = (y0 + y1) / 2;
        g.moveTo(mx - 4, my - 3);
        g.lineTo(mx + 1, my + 1);
        g.lineTo(mx - 1, my + 4);
        g.stroke();
      }
    }
    // Towers.
    s.towers.forEach((t, i) => {
      const [x, y] = towerPos(i);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.arc(x + 3, y + 5, 14, 0, Math.PI * 2);
      g.fill();
      const tg = g.createRadialGradient(x - 4, y - 4, 2, x, y, 14);
      tg.addColorStop(0, t ? '#e7e5e4' : '#a8a29e');
      tg.addColorStop(1, t ? '#78716c' : '#57534e');
      g.fillStyle = tg;
      g.beginPath();
      g.arc(x, y, 13, 0, Math.PI * 2);
      g.fill();
      if (!t) return;
      for (let l = 0; l < t.level; l++) {
        g.fillStyle = '#fde047';
        g.fillRect(x - 7 + l * 5, y + 8, 3, 3);
      }
      if (t.kind === 'brazier') {
        g.fillStyle = '#44403c';
        g.beginPath();
        g.arc(x, y, 7, 0, Math.PI * 2);
        g.fill();
        flame(g, x, y + 2, 7 + t.level);
      } else if (t.kind === 'archer') {
        g.fillStyle = '#166534';
        g.beginPath();
        g.arc(x, y - 1, 5, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#a16207';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(x + 3, y - 1, 6, -1.2, 1.2);
        g.stroke();
      } else {
        g.strokeStyle = '#78350f';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x - 8, y - 4);
        g.quadraticCurveTo(x, y + 4, x + 8, y - 4);
        g.moveTo(x, y + 5);
        g.lineTo(x, y - 9);
        g.stroke();
      }
    });
    // The keep.
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath();
    g.arc(CX + 4, CY + 7, KEEP_R, 0, Math.PI * 2);
    g.fill();
    const kg = g.createRadialGradient(CX - 8, CY - 8, 3, CX, CY, KEEP_R);
    kg.addColorStop(0, '#e7e5e4');
    kg.addColorStop(1, '#78716c');
    g.fillStyle = kg;
    g.beginPath();
    g.arc(CX, CY, KEEP_R, 0, Math.PI * 2);
    g.fill();
    const rg = g.createRadialGradient(CX - 5, CY - 6, 1, CX, CY, KEEP_R * 0.75);
    rg.addColorStop(0, '#dc2626');
    rg.addColorStop(1, '#7f1d1d');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(CX, CY, KEEP_R * 0.72, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1c1917';
    g.fillRect(CX - 1, CY - 30, 2, 16);
    g.fillStyle = '#fbbf24';
    g.beginPath();
    g.moveTo(CX + 1, CY - 30);
    g.lineTo(CX + 14 + (rm() ? 0 : Math.sin(time * 4) * 2), CY - 26);
    g.lineTo(CX + 1, CY - 22);
    g.fill();
    if (night) flame(g, CX, CY - 2, 9);
  };

  const drawFoe = (g: CanvasRenderingContext2D, f: Foe) => {
    const d = FOES[f.kind];
    const [body, rim] = FOE_COL[f.kind]!;
    const a = Math.atan2(CY - f.y, CX - f.x);
    const step = rm() || f.busy ? 0 : Math.sin(time * 12 + f.id) * 1.5;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(f.x + 2, f.y + d.r * 0.7, d.r, d.r * 0.4, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(f.x, f.y + step * 0.3);
    if (f.kind === 'ram') {
      g.rotate(a);
      g.fillStyle = '#5b3a1a';
      g.fillRect(-16, -9, 32, 18);
      g.fillStyle = f.flash > 0 ? '#fff' : '#a16207';
      g.fillRect(-18, -4, 40, 8);
      g.fillStyle = '#44403c';
      g.fillRect(18, -5, 6, 10);
      g.fillStyle = '#1c1917';
      for (const [wx, wy] of [[-10, -11], [10, -11], [-10, 9], [10, 9]]) g.fillRect(wx! - 3, wy! - 1, 6, 3);
    } else {
      if (f.kind === 'wolf') {
        g.rotate(a);
        g.scale(1.5, 0.8);
      }
      if (f.kind === 'giant') {
        const gl = g.createRadialGradient(0, 0, 4, 0, 0, d.r * 2);
        gl.addColorStop(0, 'rgba(251,146,60,0.35)');
        gl.addColorStop(1, 'rgba(251,146,60,0)');
        g.fillStyle = gl;
        g.fillRect(-d.r * 2, -d.r * 2, d.r * 4, d.r * 4);
      }
      g.fillStyle = f.flash > 0 ? '#fff' : body;
      g.beginPath();
      g.arc(0, 0, d.r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = rim;
      g.lineWidth = f.kind === 'giant' ? 2.5 : 1.2;
      g.stroke();
      if (f.kind === 'giant') {
        g.strokeStyle = '#fb923c';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(-10, -12);
        g.lineTo(-2, -2);
        g.lineTo(-8, 10);
        g.moveTo(8, -14);
        g.lineTo(4, 2);
        g.lineTo(12, 8);
        g.stroke();
      }
      if (f.kind === 'archer') {
        g.strokeStyle = '#a16207';
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(Math.cos(a) * 3, Math.sin(a) * 3, 8, a - 1, a + 1);
        g.stroke();
      }
      g.fillStyle = rim;
      g.shadowColor = rim;
      g.shadowBlur = 4;
      const e = d.r * 0.4;
      const ex = f.kind === 'wolf' ? d.r * 0.5 : Math.cos(a) * e * 0.6;
      const ey = f.kind === 'wolf' ? 0 : Math.sin(a) * e * 0.6;
      g.fillRect(ex - e * 0.5 - 1, ey - 2, 2.2, 2.2);
      g.fillRect(ex + e * 0.5 - 1, ey - 2, 2.2, 2.2);
      g.shadowBlur = 0;
    }
    g.restore();
    if (f.hp < f.maxHp) {
      const w = f.kind === 'giant' ? 50 : 18;
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(f.x - w / 2, f.y - d.r - 7, w, 3);
      g.fillStyle = '#f87171';
      g.fillRect(f.x - w / 2, f.y - d.r - 7, (w * f.hp) / f.maxHp, 3);
    }
  };

  const drawHero = (g: CanvasRenderingContext2D, night: Night) => {
    const h = night.hero;
    if (h.down > 0) {
      g.globalAlpha = 0.4 + 0.3 * Math.sin(time * 6);
      text(g, String(Math.ceil(h.down)), CX, CY + 40, '800 16px system-ui, sans-serif', '#fde68a', 'center');
      g.globalAlpha = 1;
      return;
    }
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath();
    g.ellipse(h.x + 2, h.y + 8, 9, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d4ed8';
    g.beginPath();
    g.arc(h.x, h.y, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#cbd5e1';
    g.beginPath();
    g.arc(h.x, h.y - 1, 5.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1e293b';
    g.fillRect(h.x - 3, h.y - 2, 6, 1.5);
    // Sword.
    const sa = h.face + (h.swing > 0 ? (h.swing / 0.2 - 0.5) * 2.2 : 0.6);
    g.strokeStyle = '#f1f5f9';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(h.x + Math.cos(sa) * 8, h.y + Math.sin(sa) * 8);
    g.lineTo(h.x + Math.cos(sa) * 22, h.y + Math.sin(sa) * 22);
    g.stroke();
    // Torch on the other side.
    flame(g, h.x - Math.cos(h.face) * 9, h.y - Math.sin(h.face) * 9 - 4, 4);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(h.x - 13, h.y + 13, 26, 3);
    g.fillStyle = '#4ade80';
    g.fillRect(h.x - 13, h.y + 13, (26 * h.hp) / h.maxHp, 3);
  };

  const lightAt = (d: CanvasRenderingContext2D, x: number, y: number, r: number, a = 1) => {
    const gr = d.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${a})`);
    gr.addColorStop(0.6, `rgba(0,0,0,${a * 0.6})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = gr;
    d.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const drawNight = (g: CanvasRenderingContext2D, night: Night) => {
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * 10 * shake, (Math.random() - 0.5) * 10 * shake);
    g.drawImage(ground, 0, 0, W, H);
    drawCastle(g, true);
    for (const f of night.foes) drawFoe(g, f);
    drawHero(g, night);
    for (const m of night.missiles) {
      g.strokeStyle = m.foe ? '#f87171' : m.heavy ? '#fde68a' : '#e7e5e4';
      g.lineWidth = m.heavy ? 3 : 1.5;
      g.beginPath();
      g.moveTo(m.x, m.y);
      g.lineTo(m.x - m.vx * 0.025, m.y - m.vy * 0.025);
      g.stroke();
    }
    for (const w of swings) {
      g.strokeStyle = `rgba(255,255,255,${0.8 * (1 - w.t / 0.2)})`;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(w.x, w.y, 28, w.a - 1.1, w.a + 1.1);
      g.stroke();
    }
    // Darkness with light cut out of it.
    const d = dark.getContext('2d');
    if (d) {
      d.globalCompositeOperation = 'source-over';
      d.clearRect(0, 0, W, H);
      d.fillStyle = 'rgba(8,10,32,0.76)';
      d.fillRect(0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
      const fl = rm() ? 1 : 1 + Math.sin(time * 11) * 0.04;
      if (night.hero.down <= 0) lightAt(d, night.hero.x, night.hero.y, 92 * fl);
      lightAt(d, CX, CY, 120 * fl, 0.85);
      s.towers.forEach((t, i) => {
        if (!t) return;
        const [x, y] = towerPos(i);
        lightAt(d, x, y, t.kind === 'brazier' ? TOWER_STATS.brazier.range * 1.1 * fl : 48, t.kind === 'brazier' ? 1 : 0.7);
      });
      for (const f of night.foes) if (f.burn > 0 || f.kind === 'giant') lightAt(d, f.x, f.y, f.kind === 'giant' ? 70 : 30, 0.8);
      for (const b of night.bursts) lightAt(d, b.x, b.y, b.r * 1.6, 1 - b.t / 0.5);
      g.drawImage(dark, 0, 0, W, H);
    }
    g.globalCompositeOperation = 'lighter';
    const warm = (x: number, y: number, r: number, a: number) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(255,140,50,${a})`);
      gr.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    // Eyes in the dark, so threats are always readable.
    for (const f of night.foes) {
      const r = FOES[f.kind].r;
      const a = Math.atan2(CY - f.y, CX - f.x);
      const col = FOE_COL[f.kind]![1];
      g.fillStyle = col;
      g.globalAlpha = 0.85;
      const ox = Math.cos(a) * r * 0.3;
      const oy = Math.sin(a) * r * 0.3;
      const px = -Math.sin(a) * r * 0.3;
      const py = Math.cos(a) * r * 0.3;
      g.fillRect(f.x + ox + px - 1.2, f.y + oy + py - 1.2, 2.4, 2.4);
      g.fillRect(f.x + ox - px - 1.2, f.y + oy - py - 1.2, 2.4, 2.4);
    }
    g.globalAlpha = 1;
    warm(CX, CY - 4, 70, 0.25);
    if (night.hero.down <= 0) warm(night.hero.x, night.hero.y, 60, 0.18);
    s.towers.forEach((t, i) => t?.kind === 'brazier' && warm(...towerPos(i), 60, 0.3));
    for (const b of night.bursts) {
      g.strokeStyle = `rgba(251,146,60,${1 - b.t / 0.5})`;
      g.lineWidth = 6 * (1 - b.t / 0.5) + 1;
      g.beginPath();
      g.arc(b.x, b.y, b.r * Math.min(1, b.t * 4), 0, Math.PI * 2);
      g.stroke();
    }
    for (const p of parts) {
      g.globalAlpha = 1 - p.life / p.max;
      g.fillStyle = p.col;
      g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.restore();
    // HUD.
    g.fillStyle = 'rgba(15,10,8,0.72)';
    roundRectPath(g, 8, 8, W - 16, 46, 12);
    g.fill();
    text(g, S.night(s.night, NIGHTS), 18, 22, '800 14px system-ui, sans-serif', '#fef3c7');
    text(g, `◆ ${s.gold}`, W - 18, 22, '800 14px system-ui, sans-serif', '#fde047', 'right');
    g.fillStyle = 'rgba(0,0,0,0.5)';
    roundRectPath(g, 18, 36, 200, 9, 4.5);
    g.fill();
    g.fillStyle = s.keep / s.keepMax > 0.35 ? '#f97316' : '#ef4444';
    roundRectPath(g, 18, 36, Math.max(5, (200 * s.keep) / s.keepMax), 9, 4.5);
    g.fill();
    text(g, S.keep, 226, 41, '700 10px system-ui, sans-serif', '#fed7aa');
    text(g, `☠ ${night.queue.length + night.foes.length}`, W - 18, 41, '700 11px system-ui, sans-serif', '#fca5a5', 'right');
    // Burst button with its cooldown.
    const h = night.hero;
    const ready = h.burstCd <= 0 && h.down <= 0;
    btn(g, BURST.x, BURST.y, BURST.w, BURST.h, S.burst, () => handle(burst(s, night)), ready, '#f97316');
    if (!ready && h.down <= 0) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      const k = h.burstCd / burstCooldown(s);
      roundRectPath(g, BURST.x, BURST.y + BURST.h * (1 - k), BURST.w, BURST.h * k, 9);
      g.fill();
    }
    if (night.t < 4) text(g, S.hint, W / 2, H - 22, '600 12px system-ui, sans-serif', 'rgba(254,243,199,0.8)', 'center');
    if (stick) {
      g.strokeStyle = 'rgba(255,255,255,0.2)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(stick.ax, stick.ay, 34, 0, Math.PI * 2);
      g.stroke();
    }
  };

  const drawDay = (g: CanvasRenderingContext2D) => {
    g.save();
    g.translate(0, -140);
    g.drawImage(ground, 0, 0, W, H);
    drawCastle(g, false);
    g.restore();
    const sun = g.createLinearGradient(0, 0, 0, 300);
    sun.addColorStop(0, 'rgba(255,220,150,0.25)');
    sun.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = sun;
    g.fillRect(0, 0, W, 300);
    // Planning sheet.
    const sh = g.createLinearGradient(0, 296, 0, H);
    sh.addColorStop(0, 'rgba(28,20,14,0.96)');
    sh.addColorStop(1, 'rgba(18,12,8,0.98)');
    g.fillStyle = sh;
    roundRectPath(g, 0, 292, W, H - 292, 16);
    g.fill();
    text(g, S.day(s.night), 14, 312, '800 13.5px system-ui, sans-serif', '#fef3c7', 'left', 190);
    text(g, `◆ ${s.gold}`, 14, 332, '800 15px system-ui, sans-serif', '#fde047');
    btn(g, 206, 300, 146, 42, S.start(s.night), () => {
      n = startNight(s);
      parts = [];
      say(S.night(s.night, NIGHTS));
      beep(snd(), 220, 500, 'sawtooth', 0.04);
      focus = 0;
    }, true, '#ef4444');
    const wc = wallRepairCost(s);
    const kc = keepRepairCost(s);
    btn(g, 8, 350, 168, 38, S.repairWalls(wc), () => repairWalls(s) && after(), wc > 0 && s.gold >= wc, '#a8a29e');
    btn(g, 184, 350, 168, 38, S.repairKeep(kc), () => repairKeep(s) && after(), kc > 0 && s.gold >= kc, '#a8a29e');
    s.towers.forEach((t, i) => {
      const y = 396 + i * 44;
      text(g, S.slots[i]!, 14, y + 19, '700 11px system-ui, sans-serif', '#d6d3d1', 'left', 74);
      if (!t) {
        TOWER_KINDS.forEach((k, j) => btn(g, 90 + j * 88, y, 84, 38, `${S.towers[k]} ◆${TOWER_COST[k]}`, () => build(s, i, k) && after(), s.gold >= TOWER_COST[k], k === 'brazier' ? '#f97316' : k === 'ballista' ? '#fde047' : '#4ade80'));
      } else {
        text(g, S.towers[t.kind], 92, y + 19, '800 12.5px system-ui, sans-serif', '#fef3c7');
        const c = upgradeCost(t);
        btn(g, 196, y, 156, 38, S.upgrade(t.level, c), () => upgradeTower(s, i) && after(), Number.isFinite(c) && s.gold >= c);
      }
    });
    PERKS.forEach((p, j) => {
      const c = perkCost(s, p);
      btn(g, 8 + j * 116, 576, 112, 50, S.perk(S.perks[p], c), () => buyPerk(s, p) && after(), Number.isFinite(c) && s.gold >= c, '#60a5fa');
      for (let k = 0; k < 3; k++) {
        g.fillStyle = k < s.perks[p] ? '#60a5fa' : 'rgba(148,163,184,0.3)';
        g.fillRect(8 + j * 116 + 38 + k * 13, 618, 10, 4);
      }
    });
  };
  const after = () => {
    beep(snd(), 880, 100, 'triangle');
    save();
    status();
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    btns = [];
    if (n && s.phase === 'night') drawNight(g, n);
    else if (s.phase === 'lost' && n) drawNight(g, n);
    else drawDay(g);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '800 15px system-ui, sans-serif';
      const w = Math.min(W - 20, g.measureText(toast.text).width + 28);
      g.fillStyle = 'rgba(20,12,8,0.9)';
      roundRectPath(g, W / 2 - w / 2, 66, w, 30, 15);
      g.fill();
      text(g, toast.text, W / 2, 81.5, '800 14px system-ui, sans-serif', '#fde68a', 'center', W - 30);
      g.globalAlpha = 1;
    }
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<KeepState | null>(k, null);
    restored.add(k);
    if (saved && saved.phase === 'day' && saved.walls?.length === SEGMENTS) {
      s = saved;
      say(S.day(s.night), 2.5);
      ctx.onContinue?.(s.night);
    } else {
      const snap = ctx.stage?.().data as KeepState | null | undefined;
      // Back at the dawn before a night: everything as it was, with the keep at least half repaired.
      if (snap && snap.phase === 'day' && snap.walls?.length === SEGMENTS) {
        s = { ...snap, keep: Math.max(snap.keep, Math.round(snap.keepMax / 2)) };
        say(S.day(s.night), 2.5);
      } else s = createKeep(Date.now(), toDifficulty(ctx.variant()));
      writeJSON(k, null);
    }
    n = null;
    parts = [];
    swings = [];
    endT = -1;
    ended = false;
    held.clear();
    stick = null;
    lastStatus = '';
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __keep: () => [s, n] });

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

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      stick = null;
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (n && s.phase === 'night') {
        if (a.type === 'direction') {
          if (a.pressed) held.add(a.dir);
          else held.delete(a.dir);
        } else if (a.type === 'primary') handle(burst(s, n));
        else if (a.type === 'pointer') {
          if (a.phase === 'down') {
            if (!press(a.x, a.y)) stick = { ax: a.x, ay: a.y, x: a.x, y: a.y };
          } else if (a.phase === 'move' && stick) {
            stick.x = a.x;
            stick.y = a.y;
          } else if (a.phase === 'up') stick = null;
        }
        return;
      }
      if (a.type === 'pointer' && a.phase === 'up') {
        keyboard = false;
        press(a.x, a.y);
      } else if (a.type === 'direction' && a.pressed) {
        keyboard = true;
        const k = btns.length || 1;
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? k - 1 : 1)) % k;
      } else if (a.type === 'primary') {
        keyboard = true;
        const b = btns[focus];
        if (b?.on) b.act();
      }
    },
    dispose: () => {
      loop.stop();
      if (s.phase === 'day') save();
    },
  };
}
