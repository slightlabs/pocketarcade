import type { Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  act,
  bossAlive,
  choose,
  createDelve,
  FOES,
  HEROES,
  idx,
  light,
  MH,
  MW,
  potionHeal,
  score,
  tile,
  visible,
  xpNeed,
  type Act,
  type DelveState,
  type Ev,
  type Foe,
  type Hero,
  type Relic,
} from './logic';

export const W = 360;
export const H = 640;
const T = 32;
const VIEW_H = 520;
const POT = { x: 268, y: 576, w: 84, h: 56 };

const FOE_COL: Record<Foe, [string, string]> = {
  rat: ['#7c6a58', '#c9b49a'],
  bat: ['#4b3b6b', '#a78bfa'],
  slime: ['#166534', '#4ade80'],
  skeleton: ['#a8a29e', '#f5f5f4'],
  spider: ['#3f1d2e', '#f472b6'],
  orc: ['#3f6212', '#a3e635'],
  wraith: ['#1e3a5f', '#7dd3fc'],
  golem: ['#57534e', '#fbbf24'],
  lich: ['#3b0764', '#c084fc'],
  wyrm: ['#7f1d1d', '#fb923c'],
};
const RELIC_COL: Record<Relic, string> = {
  ember: '#fb923c', iron: '#94a3b8', heart: '#f43f5e', fang: '#e11d48', thorns: '#84cc16',
  lantern: '#fde047', coin: '#fbbf24', frost: '#7dd3fc', echo: '#c084fc', tonic: '#2dd4bf',
};
const HERO_COL: Record<Hero, string> = { warrior: '#60a5fa', rogue: '#34d399', seer: '#c084fc' };

interface Fx { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; size: number }
interface Pop { x: number; y: number; text: string; col: string; life: number }

const hash = (x: number, y: number, z: number) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export default function createDeepdelve(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const hero = (): Hero => (HEROES.includes(ctx.variant() as Hero) ? (ctx.variant() as Hero) : 'warrior');
  const key = () => `deepdelve:run:${hero()}`;
  const restored = new Set<string>();
  let s: DelveState = createDelve(hero(), Date.now());
  let time = 0;
  let cam = { x: s.p.x, y: s.p.y };
  const pos = new Map<number, { x: number; y: number }>();
  let pp = { x: s.p.x, y: s.p.y };
  let lunge = { dx: 0, dy: 0, t: 0 };
  let fx: Fx[] = [];
  let pops: Pop[] = [];
  let shake = 0;
  let fade = 1;
  let flash = 0;
  let cool = 0;
  let endT = -1;
  let ended = false;
  let pick = 0;
  let down: { x: number; y: number } | null = null;
  let toast = { text: '', t: 0 };
  const rm = () => ctx.settings.reducedMotion;

  const save = () => writeJSON(key(), s.phase === 'play' ? s : null);
  const report = () => {
    ctx.onScore(score(s));
    ctx.onStatus?.(S.status(s.floor, s.p.hp, s.p.maxHp, s.p.gold));
  };
  const snap = () => {
    pos.clear();
    for (const m of s.mobs) pos.set(m.id, { x: m.x, y: m.y });
    pp = { x: s.p.x, y: s.p.y };
    cam = { x: s.p.x, y: s.p.y };
  };

  const burst = (tx: number, ty: number, col: string, n: number, speed = 60) => {
    if (rm()) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random());
      fx.push({ x: tx * T + T / 2, y: ty * T + T / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, life: 0, max: 0.4 + Math.random() * 0.4, col, size: 1.5 + Math.random() * 2 });
    }
  };
  const pop = (tx: number, ty: number, text: string, col: string) => pops.push({ x: tx * T + T / 2, y: ty * T, text, col, life: 0 });

  const handle = (evs: Ev[]) => {
    const snd = ctx.settings.sound;
    for (const e of evs) {
      if (e.t === 'hit') {
        burst(e.x, e.y, e.crit ? '#fde047' : '#fca5a5', e.crit ? 14 : 8);
        pop(e.x, e.y, (e.crit ? '✦' : '') + e.dmg, e.crit ? '#fde047' : '#f8fafc');
        beep(snd, e.crit ? 660 : 320 + Math.random() * 80, 50, 'square', 0.04);
      } else if (e.t === 'kill') {
        burst(e.x, e.y, FOE_COL[e.kind][1], FOES[e.kind].boss ? 60 : 18, FOES[e.kind].boss ? 140 : 80);
        beep(snd, 180, 120, 'sawtooth', 0.04);
        if (FOES[e.kind].boss) {
          shake = 0.6;
          haptic(ctx.settings.vibration, [40, 30, 80]);
        }
      } else if (e.t === 'hurt') {
        shake = Math.max(shake, 0.25);
        flash = 0.25;
        pop(s.p.x, s.p.y, `-${e.dmg}`, '#f87171');
        beep(snd, 110, 120, 'sawtooth', 0.05);
        haptic(ctx.settings.vibration, 25);
      } else if (e.t === 'pick') {
        if (e.kind === 'gold') {
          burst(e.x, e.y, '#fde047', 10, 50);
          pop(e.x, e.y, `+${e.value}`, '#fde047');
          beep(snd, 988, 60, 'triangle');
        } else if (e.kind === 'potion') {
          pop(e.x, e.y, `+1 ${S.potion}`, '#fb7185');
          beep(snd, 740, 80, 'triangle');
        } else {
          pick = 0;
          burst(e.x, e.y, '#fbbf24', 24, 90);
          beep(snd, 523, 90, 'triangle');
          beep(snd, 784, 160, 'triangle');
        }
      } else if (e.t === 'drink') {
        burst(s.p.x, s.p.y, '#fb7185', 16, 50);
        pop(s.p.x, s.p.y, `+${potionHeal(s)}`, '#4ade80');
        beep(snd, 600, 140, 'sine');
      } else if (e.t === 'level') {
        burst(s.p.x, s.p.y, '#fde047', 30, 110);
        toast = { text: S.lv(s.p.level), t: 1.6 };
        beep(snd, 784, 100, 'triangle');
        beep(snd, 1046, 220, 'triangle');
      } else if (e.t === 'descend') {
        fade = 1;
        snap();
        toast = { text: S.floor(s.floor), t: 1.8 };
        ctx.onStage?.(s.floor, s);
        beep(snd, 220, 300, 'sine');
      } else if (e.t === 'relic') {
        burst(s.p.x, s.p.y, RELIC_COL[e.relic], 28, 100);
        beep(snd, 880, 200, 'triangle');
      } else if (e.t === 'bump') {
        beep(snd, 90, 30, 'square', 0.02);
      } else if (e.t === 'won' || e.t === 'dead') {
        endT = 0;
        toast = { text: e.t === 'won' ? S.won : S.dead, t: 3 };
        beep(snd, e.t === 'won' ? 1046 : 98, 600, 'triangle');
        if (e.t === 'won') ctx.onStage?.(1);
        ctx.onShareText?.(S.share(e.t === 'won', s.floor, score(s)));
      }
    }
    save();
    report();
  };

  const doAct = (a: Act) => {
    if (cool > 0 || endT >= 0 || !loop.running) return;
    const before = { x: s.p.x, y: s.p.y };
    const evs = act(s, a);
    const hitFoe = evs.find((e) => e.t === 'hit' && e.foe) as { x: number; y: number } | undefined;
    if (hitFoe && s.p.x === before.x && s.p.y === before.y) lunge = { dx: hitFoe.x - before.x, dy: hitFoe.y - before.y, t: 0.15 };
    cool = 0.085;
    handle(evs);
  };

  const update = (dt: number) => {
    time += dt;
    cool = Math.max(0, cool - dt);
    shake = Math.max(0, shake - dt);
    flash = Math.max(0, flash - dt);
    fade = Math.max(0, fade - dt * 1.5);
    lunge.t = Math.max(0, lunge.t - dt);
    toast.t = Math.max(0, toast.t - dt);
    const k = Math.min(1, dt * 18);
    pp.x += (s.p.x - pp.x) * k;
    pp.y += (s.p.y - pp.y) * k;
    cam.x += (pp.x - cam.x) * Math.min(1, dt * 8);
    cam.y += (pp.y - cam.y) * Math.min(1, dt * 8);
    for (const m of s.mobs) {
      const q = pos.get(m.id);
      if (!q) pos.set(m.id, { x: m.x, y: m.y });
      else {
        q.x += (m.x - q.x) * k;
        q.y += (m.y - q.y) * k;
      }
    }
    for (const f of fx) {
      f.life += dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 90 * dt;
      f.vx *= 0.97;
    }
    fx = fx.filter((f) => f.life < f.max);
    for (const p of pops) p.life += dt;
    pops = pops.filter((p) => p.life < 0.9);
    if (endT >= 0) {
      endT += dt;
      if (endT > 2 && !ended) {
        ended = true;
        loop.stop();
        render();
        ctx.onScore(score(s));
        ctx.onGameOver(score(s));
      }
    }
  };

  // ---------- drawing ----------

  const drawFoe = (g: CanvasRenderingContext2D, kind: Foe, x: number, y: number, frozen: boolean) => {
    const [body, glow] = FOE_COL[kind];
    const boss = FOES[kind].boss;
    const r = boss ? 15 : kind === 'rat' || kind === 'bat' ? 7 : 9;
    const bob = rm() ? 0 : Math.sin(time * (kind === 'bat' ? 14 : 5) + x) * (kind === 'bat' ? 3 : 1);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.beginPath();
    g.ellipse(x, y + 9, r, r * 0.35, 0, 0, Math.PI * 2);
    g.fill();
    if (boss) {
      const a = g.createRadialGradient(x, y, 2, x, y, r * 2.2);
      a.addColorStop(0, glow + '66');
      a.addColorStop(1, glow + '00');
      g.fillStyle = a;
      g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    }
    const yy = y + bob - (kind === 'bat' ? 4 : 0);
    g.fillStyle = body;
    g.strokeStyle = glow;
    g.lineWidth = 1.5;
    g.beginPath();
    if (kind === 'bat') {
      g.moveTo(x - 12, yy - 4);
      g.quadraticCurveTo(x - 6, yy + 4 - bob, x, yy + 2);
      g.quadraticCurveTo(x + 6, yy + 4 - bob, x + 12, yy - 4);
      g.quadraticCurveTo(x, yy - 9, x - 12, yy - 4);
    } else if (kind === 'slime') {
      g.moveTo(x - r, yy + 7);
      g.quadraticCurveTo(x - r, yy - r - 2 + bob, x, yy - r);
      g.quadraticCurveTo(x + r, yy - r - 2 - bob, x + r, yy + 7);
      g.closePath();
    } else if (kind === 'spider') {
      for (let l = -1; l <= 1; l += 2) for (let j = 0; j < 3; j++) {
        g.moveTo(x, yy);
        g.lineTo(x + l * 11, yy - 5 + j * 5 + (rm() ? 0 : Math.sin(time * 12 + j) * 1.5));
      }
      g.stroke();
      g.beginPath();
      g.arc(x, yy, r - 2, 0, Math.PI * 2);
    } else if (kind === 'wraith' || kind === 'lich') {
      g.moveTo(x - r, yy + r);
      g.quadraticCurveTo(x - r, yy - r * 1.3, x, yy - r * 1.2);
      g.quadraticCurveTo(x + r, yy - r * 1.3, x + r, yy + r);
      for (let w = 3; w >= 0; w--) g.lineTo(x - r + (w * r) / 1.5, yy + r - (w % 2 ? 4 : 0));
      g.closePath();
    } else {
      g.ellipse(x, yy, r, r * (kind === 'rat' ? 0.75 : 1), 0, 0, Math.PI * 2);
    }
    g.fill();
    g.stroke();
    if (kind === 'wyrm' || kind === 'orc' || kind === 'golem') {
      g.fillStyle = glow;
      g.beginPath();
      g.moveTo(x - r * 0.7, yy - r * 0.6);
      g.lineTo(x - r * 0.45, yy - r * 1.35);
      g.lineTo(x - r * 0.2, yy - r * 0.8);
      g.moveTo(x + r * 0.7, yy - r * 0.6);
      g.lineTo(x + r * 0.45, yy - r * 1.35);
      g.lineTo(x + r * 0.2, yy - r * 0.8);
      g.fill();
    }
    g.fillStyle = kind === 'skeleton' ? '#1c1917' : glow;
    g.shadowColor = glow;
    g.shadowBlur = 6;
    const e = r * 0.38;
    g.fillRect(x - e - 1.5, yy - 2, 3, 3);
    g.fillRect(x + e - 1.5, yy - 2, 3, 3);
    g.shadowBlur = 0;
    if (frozen) {
      g.fillStyle = 'rgba(125,211,252,0.35)';
      g.beginPath();
      g.arc(x, yy, r + 3, 0, Math.PI * 2);
      g.fill();
    }
  };

  const drawHero = (g: CanvasRenderingContext2D, x: number, y: number) => {
    const col = HERO_COL[s.p.hero];
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath();
    g.ellipse(x, y + 9, 9, 3.5, 0, 0, Math.PI * 2);
    g.fill();
    // Cape and body.
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.moveTo(x - 8, y + 8);
    g.lineTo(x, y - 6);
    g.lineTo(x + 8, y + 8);
    g.fill();
    const b = g.createLinearGradient(x, y - 10, x, y + 8);
    b.addColorStop(0, '#f8fafc');
    b.addColorStop(1, col);
    g.fillStyle = b;
    roundRectPath(g, x - 5.5, y - 4, 11, 12, 4);
    g.fill();
    g.fillStyle = '#fcd9b6';
    g.beginPath();
    g.arc(x, y - 7, 4.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y - 8.5, 4.8, Math.PI, 0);
    g.fill();
    // Torch.
    const tx = x + 9;
    const ty = y - 4;
    g.strokeStyle = '#78350f';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(tx, ty + 10);
    g.lineTo(tx, ty);
    g.stroke();
    const fl = rm() ? 0 : Math.sin(time * 20) * 1.2;
    g.fillStyle = '#fb923c';
    g.beginPath();
    g.ellipse(tx, ty - 3, 3, 5 + fl, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fef08a';
    g.beginPath();
    g.ellipse(tx, ty - 2, 1.5, 2.5, 0, 0, Math.PI * 2);
    g.fill();
    if (!rm() && Math.random() < 0.3) fx.push({ x: pp.x * T + T / 2 + tx * 1.35 + (Math.random() - 0.5) * 3, y: pp.y * T + T / 2 + (ty - 6) * 1.35, vx: (Math.random() - 0.5) * 10, vy: -30, life: 0, max: 0.5, col: '#fdba74', size: 1.2 });
  };

  const drawWorld = (g: CanvasRenderingContext2D) => {
    const ox = Math.round(W / 2 - cam.x * T - T / 2);
    const oy = Math.round(VIEW_H / 2 - cam.y * T - T / 2);
    let sx = 0;
    let sy = 0;
    if (shake > 0 && !rm()) {
      sx = (Math.random() - 0.5) * 8 * shake;
      sy = (Math.random() - 0.5) * 8 * shake;
    }
    g.save();
    g.beginPath();
    g.rect(0, 0, W, VIEW_H);
    g.clip();
    g.fillStyle = '#030208';
    g.fillRect(0, 0, W, VIEW_H);
    g.translate(ox + sx, oy + sy);
    const x0 = Math.max(0, Math.floor(cam.x - 9));
    const x1 = Math.min(MW - 1, Math.ceil(cam.x + 9));
    const y0 = Math.max(0, Math.floor(cam.y - 12));
    const y1 = Math.min(MH - 1, Math.ceil(cam.y + 12));
    const f = s.floor;
    const hue = 250 - f * 9;
    const seenNear = (x: number, y: number) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && s.seen[idx(nx, ny)] && tile(s, nx, ny)) return true;
      }
      return false;
    };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = tile(s, x, y);
      const px = x * T;
      const py = y * T;
      const n = hash(x, y, f);
      if (t) {
        if (!s.seen[idx(x, y)]) continue;
        g.fillStyle = `hsl(${hue},${14 + n * 8}%,${21 + n * 6}%)`;
        g.fillRect(px, py, T, T);
        g.fillStyle = `hsla(${hue},20%,4%,0.5)`;
        g.fillRect(px, py + T - 1, T, 1);
        g.fillRect(px + T - 1, py, 1, T);
        if (n > 0.8) {
          g.fillStyle = `hsla(${hue},15%,30%,0.35)`;
          g.fillRect(px + 4 + n * 10, py + 6, 3, 2);
          g.fillRect(px + 12, py + 14 + n * 4, 2, 2);
        }
        if (t === 2) {
          const sealed = bossAlive(s);
          for (let k = 0; k < 4; k++) {
            g.fillStyle = `rgba(0,0,0,${0.35 + k * 0.17})`;
            g.fillRect(px + 2 + k * 2, py + 3 + k * 4.5, T - 4 - k * 4, 5);
          }
          const glow = sealed ? '#f87171' : '#2dd4bf';
          g.strokeStyle = glow;
          g.globalAlpha = 0.5 + 0.3 * Math.sin(time * 3);
          g.lineWidth = 2;
          g.strokeRect(px + 1, py + 1, T - 2, T - 2);
          g.globalAlpha = 1;
        }
      } else if (seenNear(x, y)) {
        const front = tile(s, x, y + 1) > 0 && s.seen[idx(x, y + 1)];
        g.fillStyle = `hsl(${hue},14%,${10 + n * 4}%)`;
        g.fillRect(px, py, T, T);
        g.fillStyle = `hsl(${hue},16%,30%)`;
        if (tile(s, x - 1, y)) g.fillRect(px, py, 2, T);
        if (tile(s, x + 1, y)) g.fillRect(px + T - 2, py, 2, T);
        if (tile(s, x, y - 1)) g.fillRect(px, py, T, 2);
        if (front) {
          const fy = py + T * 0.35;
          const grad = g.createLinearGradient(0, fy, 0, py + T);
          grad.addColorStop(0, `hsl(${hue},18%,38%)`);
          grad.addColorStop(1, `hsl(${hue},20%,24%)`);
          g.fillStyle = grad;
          g.fillRect(px, fy, T, T * 0.65);
          g.fillStyle = `hsla(${hue},20%,6%,0.6)`;
          for (let r = 0; r < 3; r++) {
            g.fillRect(px, fy + 7 + r * 7, T, 1);
            g.fillRect(px + ((y + r) % 2 ? 8 : 20), fy + r * 7, 1, 7);
          }
          if (n < 0.07) {
            // Wall sconce.
            const fl = rm() ? 0 : Math.sin(time * 17 + x) * 1.3;
            const sg = g.createRadialGradient(px + 16, fy + 2, 1, px + 16, fy + 2, 34);
            sg.addColorStop(0, 'rgba(251,146,60,0.45)');
            sg.addColorStop(1, 'rgba(251,146,60,0)');
            g.fillStyle = sg;
            g.fillRect(px - 18, fy - 32, 68, 68);
            g.fillStyle = '#44403c';
            g.fillRect(px + 14, fy + 3, 4, 7);
            g.fillStyle = '#fb923c';
            g.beginPath();
            g.ellipse(px + 16, fy, 3, 5 + fl, 0, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
    }
    // Items (remembered once seen).
    for (const it of s.items) {
      if (!s.seen[idx(it.x, it.y)]) continue;
      const x = it.x * T + T / 2;
      const y = it.y * T + T / 2;
      const bob = rm() ? 0 : Math.sin(time * 3 + it.x) * 1.5;
      if (it.kind === 'gold') {
        for (let k = 0; k < 3; k++) {
          g.fillStyle = k === 2 ? '#fde047' : '#ca8a04';
          g.beginPath();
          g.ellipse(x - 3 + k * 3, y + 4 - k * 2, 5, 2.5, 0, 0, Math.PI * 2);
          g.fill();
        }
        if (!rm() && Math.sin(time * 4 + it.y) > 0.92) {
          g.fillStyle = '#fff';
          g.fillRect(x + 1, y - 4, 2, 2);
        }
      } else if (it.kind === 'potion') {
        const pg = g.createRadialGradient(x, y + bob, 1, x, y + bob, 12);
        pg.addColorStop(0, 'rgba(244,63,94,0.5)');
        pg.addColorStop(1, 'rgba(244,63,94,0)');
        g.fillStyle = pg;
        g.fillRect(x - 12, y - 12 + bob, 24, 24);
        g.fillStyle = '#e11d48';
        g.beginPath();
        g.arc(x, y + 2 + bob, 5.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fecdd3';
        g.fillRect(x - 2, y - 7 + bob, 4, 5);
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.fillRect(x - 3, y + bob, 2, 2);
      } else {
        const cg = g.createRadialGradient(x, y, 2, x, y, 18);
        cg.addColorStop(0, `rgba(251,191,36,${0.35 + 0.15 * Math.sin(time * 4)})`);
        cg.addColorStop(1, 'rgba(251,191,36,0)');
        g.fillStyle = cg;
        g.fillRect(x - 18, y - 18, 36, 36);
        g.fillStyle = '#78350f';
        roundRectPath(g, x - 9, y - 6, 18, 13, 3);
        g.fill();
        g.fillStyle = '#92400e';
        g.fillRect(x - 9, y - 6, 18, 5);
        g.fillStyle = '#fbbf24';
        g.fillRect(x - 9, y - 2, 18, 2);
        g.fillRect(x - 2, y - 3, 4, 5);
      }
    }
    // Foes (only while in sight).
    for (const m of s.mobs) {
      if (!visible(s, m.x, m.y)) continue;
      const q = pos.get(m.id) ?? m;
      const x = q.x * T + T / 2;
      const y = q.y * T + T / 2;
      g.save();
      g.translate(x, y);
      g.scale(1.3, 1.3);
      drawFoe(g, m.kind, 0, 0, m.frozen > 0);
      g.restore();
      if (m.hp < m.maxHp) {
        const w = FOES[m.kind].boss ? 30 : 18;
        g.fillStyle = 'rgba(0,0,0,0.7)';
        g.fillRect(x - w / 2, y - 18, w, 3);
        g.fillStyle = m.hp / m.maxHp > 0.4 ? '#4ade80' : '#f87171';
        g.fillRect(x - w / 2, y - 18, (w * m.hp) / m.maxHp, 3);
      }
    }
    const l = lunge.t > 0 ? Math.sin((lunge.t / 0.15) * Math.PI) * 7 : 0;
    const hx = pp.x * T + T / 2 + lunge.dx * l;
    const hy = pp.y * T + T / 2 + lunge.dy * l;
    g.save();
    g.translate(hx, hy);
    g.scale(1.35, 1.35);
    drawHero(g, 0, 0);
    g.restore();
    // Torchlight: warmth, falloff, then memory and darkness tile by tile.
    const fl = rm() ? 1 : 1 + Math.sin(time * 9) * 0.025 + Math.sin(time * 23) * 0.015;
    const R = light(s) * T * fl;
    g.globalCompositeOperation = 'lighter';
    const warm = g.createRadialGradient(hx + 8, hy - 6, 2, hx, hy, R * 0.8);
    warm.addColorStop(0, 'rgba(255,150,60,0.3)');
    warm.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = warm;
    g.fillRect(hx - R, hy - R, R * 2, R * 2);
    g.globalCompositeOperation = 'source-over';
    const dark = g.createRadialGradient(hx, hy, T * 1.2, hx, hy, R);
    dark.addColorStop(0, 'rgba(3,2,10,0)');
    dark.addColorStop(1, 'rgba(3,2,10,0.5)');
    g.fillStyle = dark;
    g.fillRect(x0 * T, y0 * T, (x1 - x0 + 1) * T, (y1 - y0 + 1) * T);
    // Memory and darkness, tile by tile.
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = idx(x, y);
      if (s.vis[i]) continue;
      g.fillStyle = s.seen[i] || seenNear(x, y) ? 'rgba(3,2,10,0.62)' : '#030208';
      g.fillRect(x * T, y * T, T, T);
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of fx) {
      g.globalAlpha = 1 - p.life / p.max;
      g.fillStyle = p.col;
      g.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.textAlign = 'center';
    g.font = '800 13px system-ui, sans-serif';
    for (const p of pops) {
      g.globalAlpha = 1 - p.life / 0.9;
      g.fillStyle = '#000';
      g.fillText(p.text, p.x + 1, p.y - p.life * 28 + 1);
      g.fillStyle = p.col;
      g.fillText(p.text, p.x, p.y - p.life * 28);
    }
    g.globalAlpha = 1;
    g.restore();
  };

  const drawMinimap = (g: CanvasRenderingContext2D) => {
    const k = 2;
    const mx = W - MW * k - 8;
    const my = 8;
    g.fillStyle = 'rgba(3,2,10,0.55)';
    g.fillRect(mx - 3, my - 3, MW * k + 6, MH * k + 6);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = idx(x, y);
      if (!s.seen[i] || !s.map[i]) continue;
      g.fillStyle = s.map[i] === 2 ? '#2dd4bf' : s.vis[i] ? 'rgba(253,186,116,0.7)' : 'rgba(148,163,184,0.45)';
      g.fillRect(mx + x * k, my + y * k, k, k);
    }
    g.fillStyle = '#fff';
    g.fillRect(mx + s.p.x * k - 1, my + s.p.y * k - 1, 4, 4);
  };

  const bar = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, f: number, a: string, b: string) => {
    g.fillStyle = 'rgba(0,0,0,0.5)';
    roundRectPath(g, x, y, w, h, h / 2);
    g.fill();
    if (f <= 0) return;
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    roundRectPath(g, x, y, Math.max(h, w * Math.min(1, f)), h, h / 2);
    g.fill();
  };

  const drawHud = (g: CanvasRenderingContext2D) => {
    const hg = g.createLinearGradient(0, VIEW_H, 0, H);
    hg.addColorStop(0, '#1a1426');
    hg.addColorStop(1, '#0d0a14');
    g.fillStyle = hg;
    g.fillRect(0, VIEW_H, W, H - VIEW_H);
    g.fillStyle = '#3f3456';
    g.fillRect(0, VIEW_H, W, 2);
    const last = s.log[s.log.length - 1];
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    if (last) {
      const [k, ...args] = last;
      const fn = S.log[k as keyof typeof S.log] as (...a: (string | number)[]) => string;
      const named = args.map((a) => (typeof a === 'string' ? (S.foes[a as Foe] ?? S.relics[a as Relic]?.[0] ?? a) : a));
      g.fillStyle = '#c4b5fd';
      g.font = '600 13px system-ui, sans-serif';
      g.fillText(fn(...named), 10, VIEW_H + 16);
    }
    g.fillStyle = '#f8fafc';
    g.font = '800 14px system-ui, sans-serif';
    g.fillText(`${S.heroes[s.p.hero]} · ${S.lv(s.p.level)}`, 10, VIEW_H + 38);
    g.textAlign = 'right';
    g.fillStyle = '#fde047';
    g.fillText(`◆ ${s.p.gold}`, 256, VIEW_H + 38);
    g.textAlign = 'left';
    bar(g, 10, VIEW_H + 52, 246, 14, s.p.hp / s.p.maxHp, '#fb7185', '#be123c');
    g.fillStyle = '#fff';
    g.font = '700 11px system-ui, sans-serif';
    g.fillText(`♥ ${s.p.hp}/${s.p.maxHp}`, 16, VIEW_H + 59.5);
    bar(g, 10, VIEW_H + 70, 246, 5, s.p.xp / xpNeed(s.p.level), '#fde047', '#ca8a04');
    // Relics.
    const counts = new Map<Relic, number>();
    for (const r of s.p.relics) counts.set(r, (counts.get(r) ?? 0) + 1);
    let rx = 18;
    for (const [r, n] of counts) {
      if (rx > 250) break;
      g.fillStyle = RELIC_COL[r];
      g.beginPath();
      g.moveTo(rx, VIEW_H + 84);
      g.lineTo(rx + 7, VIEW_H + 92);
      g.lineTo(rx, VIEW_H + 104);
      g.lineTo(rx - 7, VIEW_H + 92);
      g.fill();
      g.fillStyle = '#0d0a14';
      g.font = '800 9px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(S.relics[r][0][0]!, rx, VIEW_H + 93);
      if (n > 1) {
        g.fillStyle = '#fff';
        g.fillText(`×${n}`, rx + 9, VIEW_H + 104);
      }
      rx += 22;
    }
    g.textAlign = 'center';
    // Potion button.
    const on = s.p.potions > 0 && s.p.hp < s.p.maxHp;
    g.globalAlpha = on ? 1 : 0.45;
    const pg = g.createLinearGradient(0, POT.y, 0, POT.y + POT.h);
    pg.addColorStop(0, '#9f1239');
    pg.addColorStop(1, '#4c0519');
    g.fillStyle = pg;
    roundRectPath(g, POT.x, POT.y, POT.w, POT.h, 12);
    g.fill();
    g.strokeStyle = '#fb7185';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#fecdd3';
    g.font = '800 15px system-ui, sans-serif';
    const fx0 = POT.x + 30;
    g.fillStyle = '#fb7185';
    g.beginPath();
    g.arc(fx0, POT.y + 24, 7, 0, Math.PI * 2);
    g.fill();
    g.fillRect(fx0 - 2.5, POT.y + 10, 5, 8);
    g.fillStyle = '#fecdd3';
    g.fillText(`×${s.p.potions}`, POT.x + 56, POT.y + 24);
    g.font = '600 11px system-ui, sans-serif';
    g.fillText(`${S.potion} (Q)`, POT.x + POT.w / 2, POT.y + 42);
    g.globalAlpha = 1;
    g.fillStyle = '#a5b4fc';
    g.font = '800 13px system-ui, sans-serif';
    g.fillText(S.floor(s.floor), POT.x + POT.w / 2, VIEW_H + 38);
  };

  const card = (i: number) => ({ x: 20, y: 150 + i * 104, w: W - 40, h: 92 });

  const drawOffer = (g: CanvasRenderingContext2D) => {
    if (!s.offer) return;
    g.fillStyle = 'rgba(3,2,10,0.78)';
    g.fillRect(0, 0, W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#fde047';
    g.font = '800 22px system-ui, sans-serif';
    g.fillText(S.chest, W / 2, 104);
    g.fillStyle = '#a8a29e';
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.chestHint, W / 2, 128);
    s.offer.forEach((r, i) => {
      const b = card(i);
      const col = RELIC_COL[r];
      const cg = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      cg.addColorStop(0, '#241c34');
      cg.addColorStop(1, '#151020');
      g.fillStyle = cg;
      roundRectPath(g, b.x, b.y, b.w, b.h, 14);
      g.fill();
      g.strokeStyle = i === pick ? '#fde047' : col + '88';
      g.lineWidth = i === pick ? 3 : 1.5;
      g.stroke();
      const gx = b.x + 44;
      const gy = b.y + b.h / 2;
      const gl = g.createRadialGradient(gx, gy, 2, gx, gy, 30);
      gl.addColorStop(0, col + 'aa');
      gl.addColorStop(1, col + '00');
      g.fillStyle = gl;
      g.fillRect(gx - 30, gy - 30, 60, 60);
      g.fillStyle = col;
      g.beginPath();
      const sp = rm() ? 0 : Math.sin(time * 2 + i) * 2;
      g.moveTo(gx, gy - 18 - sp);
      g.lineTo(gx + 13, gy);
      g.lineTo(gx, gy + 18 + sp);
      g.lineTo(gx - 13, gy);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath();
      g.moveTo(gx, gy - 18 - sp);
      g.lineTo(gx + 13, gy);
      g.lineTo(gx, gy);
      g.fill();
      g.textAlign = 'left';
      g.fillStyle = '#f8fafc';
      g.font = '800 17px system-ui, sans-serif';
      g.fillText(`${i + 1}. ${S.relics[r][0]}`, b.x + 84, b.y + 36);
      g.fillStyle = col;
      g.font = '600 14px system-ui, sans-serif';
      g.fillText(S.relics[r][1], b.x + 84, b.y + 60);
      g.textAlign = 'center';
    });
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    drawWorld(g);
    drawMinimap(g);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.textAlign = 'center';
      g.font = '800 24px system-ui, sans-serif';
      g.fillStyle = '#000';
      g.fillText(toast.text, W / 2 + 2, 92);
      g.fillStyle = '#fde68a';
      g.fillText(toast.text, W / 2, 90);
      g.globalAlpha = 1;
    }
    if (flash > 0 && !rm()) {
      g.fillStyle = `rgba(220,38,38,${flash * 0.6})`;
      g.fillRect(0, 0, W, VIEW_H);
    }
    if (fade > 0) {
      g.fillStyle = `rgba(3,2,10,${fade})`;
      g.fillRect(0, 0, W, VIEW_H);
    }
    drawOffer(g);
    drawHud(g);
  };

  const loop = createLoop(update, render);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<DelveState | null>(k, null);
    restored.add(k);
    if (saved && saved.phase === 'play' && saved.p?.hero === hero()) {
      s = saved;
      ctx.onContinue?.(s.floor);
    } else {
      const snap = ctx.stage?.().data as DelveState | null | undefined;
      // Back at the top of a floor: your hero as they were, in full health.
      if (snap && snap.phase === 'play' && snap.p?.hero === hero()) s = { ...snap, p: { ...snap.p, hp: snap.p.maxHp } };
      else s = createDelve(hero(), Date.now());
      writeJSON(k, null);
    }
    fx = [];
    pops = [];
    endT = -1;
    ended = false;
    fade = 1;
    toast = saved && s === saved ? { text: S.resumed(s.floor), t: 2.5 } : { text: S.floor(s.floor), t: 2 };
    snap();
    report();
    render();
  };
  reset();
  if (import.meta.env.DEV) (window as unknown as { __delve?: () => DelveState }).__delve = () => s;

  const pickRelic = (i: number) => handle(choose(s, i));

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      down = null;
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running) return;
      if (s.offer) {
        if (a.type === 'digit' && a.value >= 1 && a.value <= 3) pickRelic(a.value - 1);
        else if (a.type === 'direction' && a.pressed) pick = (pick + (a.dir === 'up' || a.dir === 'left' ? 2 : 1)) % 3;
        else if (a.type === 'primary') pickRelic(pick);
        else if (a.type === 'pointer' && a.phase === 'up') {
          for (let i = 0; i < 3; i++) {
            const b = card(i);
            if (a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h) pickRelic(i);
          }
        }
        return;
      }
      if (a.type === 'direction' && a.pressed) doAct(a.dir);
      else if (a.type === 'primary') doAct('wait');
      else if (a.type === 'key' && a.key === 'q') doAct('drink');
      else if (a.type === 'pointer') {
        if (a.phase === 'down') down = { x: a.x, y: a.y };
        else if (a.phase === 'up' && down) {
          const moved = Math.hypot(a.x - down.x, a.y - down.y);
          down = null;
          if (moved > 12) return;
          if (a.x >= POT.x && a.x <= POT.x + POT.w && a.y >= POT.y && a.y <= POT.y + POT.h) return doAct('drink');
          if (a.y > VIEW_H) return;
          const dx = a.x - W / 2;
          const dy = a.y - VIEW_H / 2;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < T * 0.6) return doAct('wait');
          doAct(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
        }
      }
    },
    dispose: () => {
      loop.stop();
      if (s.phase === 'play') save();
    },
  };
}
