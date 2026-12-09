import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { createRng } from '../shared/math';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { STRINGS } from './strings';
import {
  choose,
  createSwarm,
  FOE,
  levelOf,
  MAX_LEVEL,
  orbitBlades,
  orbitRadius,
  PASSIVES,
  RUN_SECONDS,
  score,
  step,
  WEAPONS,
  xpNeed,
  type Ev,
  type FoeKind,
  type SwarmState,
  type UpgradeId,
} from './logic';

export const W = 360;
export const H = 640;

const FOE_COL: Record<FoeKind, [string, string]> = {
  mite: ['#7c3aed', '#c4b5fd'],
  grub: ['#be185d', '#f9a8d4'],
  wisp: ['#0e7490', '#67e8f9'],
  brute: ['#9a3412', '#fdba74'],
  spitter: ['#3f6212', '#bef264'],
  maw: ['#4c0519', '#fb7185'],
};
const UP_COL: Record<UpgradeId, string> = {
  bolt: '#67e8f9', orbit: '#e9d5ff', nova: '#fde047', chain: '#93c5fd', comet: '#fb923c',
  might: '#f87171', haste: '#a3e635', swift: '#5eead4', magnet: '#c4b5fd', vigor: '#fb7185', armor: '#cbd5e1', mend: '#4ade80',
};
const UP_GLYPH: Record<UpgradeId, string> = {
  bolt: '✦', orbit: '◎', nova: '✺', chain: 'ϟ', comet: '✸', might: '▲', haste: '»', swift: '➶', magnet: '◉', vigor: '♥', armor: '⬢', mend: '✚',
};

const fmt = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const hash = (x: number, y: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

interface Sprite { c: HTMLCanvasElement; h: number }

/** Draw once into an offscreen canvas; blitting is far cheaper than glow per frame. */
function sprite(size: number, draw: (g: CanvasRenderingContext2D, m: number) => void): Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const g = c.getContext('2d');
  if (g) {
    g.scale(2, 2);
    draw(g, size / 2);
  }
  return { c, h: size / 2 };
}
const glow = (col: string, size: number) =>
  sprite(size, (g, m) => {
    const r = g.createRadialGradient(m, m, 0, m, m, m);
    r.addColorStop(0, col);
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, size, size);
  });

function foeSprite(kind: FoeKind, white: boolean): Sprite {
  const r = FOE[kind].r;
  const [body, rim] = FOE_COL[kind];
  return sprite(r * 4 + 8, (g, m) => {
    g.shadowColor = rim;
    g.shadowBlur = white ? 0 : 10;
    g.fillStyle = white ? '#ffffff' : body;
    g.strokeStyle = white ? '#ffffff' : rim;
    g.lineWidth = 2;
    g.beginPath();
    if (kind === 'mite' || kind === 'wisp') {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rr = i % 2 ? r * 0.65 : r * 1.1;
        g.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr);
      }
      g.closePath();
    } else if (kind === 'brute') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.5;
        g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
      }
      g.closePath();
    } else if (kind === 'maw') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = i % 2 ? r * 0.85 : r * 1.12;
        g.lineTo(m + Math.cos(a) * rr, m + Math.sin(a) * rr);
      }
      g.closePath();
    } else {
      g.ellipse(m, m, r, r * (kind === 'grub' ? 0.8 : 1), 0, 0, Math.PI * 2);
    }
    g.fill();
    g.stroke();
    g.shadowBlur = 0;
    if (white) return;
    // Face.
    g.fillStyle = kind === 'maw' ? '#0a0006' : rim;
    if (kind === 'maw') {
      g.beginPath();
      g.ellipse(m, m + 6, r * 0.55, r * 0.3, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fde68a';
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(m + i * 7 - 3, m + 1);
        g.lineTo(m + i * 7, m + 8);
        g.lineTo(m + i * 7 + 3, m + 1);
        g.fill();
      }
      g.fillStyle = '#fb7185';
      g.shadowColor = '#fb7185';
      g.shadowBlur = 8;
      g.fillRect(m - 14, m - 12, 7, 5);
      g.fillRect(m + 7, m - 12, 7, 5);
    } else {
      g.shadowColor = rim;
      g.shadowBlur = 6;
      g.fillStyle = '#fff';
      const e = Math.max(1.5, r * 0.22);
      g.fillRect(m - r * 0.4 - e / 2, m - e, e, e);
      g.fillRect(m + r * 0.4 - e / 2, m - e, e, e);
    }
  });
}

export default function createHollowSwarm(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const rng = createRng();
  const fresh = () => createSwarm(rng, toDifficulty(ctx.variant()));
  let s: SwarmState = fresh();
  const rm = () => ctx.settings.reducedMotion;
  const held = new Set<Direction>();
  let stick: { ax: number; ay: number; x: number; y: number } | null = null;
  let time = 0;
  let shake = 0;
  let banner = { text: '', t: 0 };
  let endT = -1;
  let ended = false;
  let pick = 0;
  let lastStatus = '';
  let beepT = 0;

  interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; s: number }
  let parts: P[] = [];
  let nums: { x: number; y: number; d: number; life: number }[] = [];

  const sprites = {
    foe: Object.fromEntries((Object.keys(FOE) as FoeKind[]).map((k) => [k, [foeSprite(k, false), foeSprite(k, true)]])) as Record<FoeKind, Sprite[]>,
    gemB: glow('rgba(103,232,249,0.9)', 22),
    gemG: glow('rgba(134,239,172,0.9)', 26),
    gemR: glow('rgba(251,113,133,0.95)', 32),
    shot: glow('rgba(165,243,252,1)', 22),
    gold: glow('rgba(253,224,71,0.9)', 120),
    spit: glow('rgba(190,242,100,1)', 22),
    blade: glow('rgba(233,213,255,1)', 26),
    hot: glow('rgba(251,146,60,1)', 120),
  };
  const blit = (g: CanvasRenderingContext2D, sp: Sprite, x: number, y: number, scale = 1) =>
    g.drawImage(sp.c, x - sp.h * scale, y - sp.h * scale, sp.h * 2 * scale, sp.h * 2 * scale);

  const burst = (x: number, y: number, col: string, n: number, sp = 90) => {
    if (rm()) n = Math.min(n, 3);
    if (parts.length > 600) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = sp * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.3 + Math.random() * 0.4, col, s: 1.5 + Math.random() * 2.5 });
    }
  };

  const say = (text: string, t = 2.2) => (banner = { text, t });

  const handle = (evs: Ev[]) => {
    const snd = ctx.settings.sound;
    let kills = 0;
    for (const e of evs) {
      if (e.t === 'hit') {
        if (nums.length < 40 && e.dmg >= 10) nums.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - 8, d: e.dmg, life: 0 });
      } else if (e.t === 'kill') {
        kills++;
        const big = e.kind === 'maw';
        burst(e.x, e.y, FOE_COL[e.kind][1], big ? 80 : e.kind === 'brute' ? 16 : 7, big ? 220 : 90);
        if (big) {
          shake = 0.8;
          haptic(ctx.settings.vibration, [40, 30, 90]);
          beep(snd, 80, 500, 'sawtooth', 0.06);
        }
      } else if (e.t === 'hurt') {
        shake = Math.max(shake, 0.22);
        haptic(ctx.settings.vibration, 20);
        beep(snd, 120, 90, 'sawtooth', 0.04);
      } else if (e.t === 'gem') {
        if (beepT <= 0) {
          beep(snd, e.kind === 'xp' ? 1200 + Math.random() * 300 : 660, 30, 'sine', 0.025);
          beepT = 0.05;
        }
      } else if (e.t === 'level') {
        pick = 0;
        beep(snd, 784, 90, 'triangle');
        beep(snd, 1175, 200, 'triangle');
        burst(s.x, s.y, '#fde047', 30, 160);
      } else if (e.t === 'boss') {
        say(S.boss, 3);
        shake = 0.5;
        beep(snd, 60, 900, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 120);
      } else if (e.t === 'ring') say(S.ring);
      else if (e.t === 'won' || e.t === 'dead') {
        endT = 0;
        say(e.t === 'won' ? S.won : S.dead, 4);
        beep(snd, e.t === 'won' ? 1046 : 90, 700, 'triangle');
        ctx.onShareText?.(S.share(e.t === 'won', fmt(s.t), s.kills, score(s)));
      }
    }
    if (kills && beepT <= 0) {
      beep(snd, 240 + Math.random() * 120, 35, 'square', 0.02);
      beepT = 0.04;
    }
  };

  const input = () => {
    let mx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    let my = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
    if (stick) {
      const dx = stick.x - stick.ax;
      const dy = stick.y - stick.ay;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        mx = (dx / d) * Math.min(1, d / 36);
        my = (dy / d) * Math.min(1, d / 36);
      }
    }
    return [mx, my] as const;
  };

  const update = (dt: number) => {
    time += dt;
    beepT -= dt;
    shake = Math.max(0, shake - dt);
    banner.t = Math.max(0, banner.t - dt);
    const [mx, my] = input();
    handle(step(s, dt, mx, my));
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    parts = parts.filter((p) => p.life < p.max);
    for (const n of nums) n.life += dt;
    nums = nums.filter((n) => n.life < 0.6);
    ctx.onScore(score(s));
    const st = S.status(fmt(s.t), s.level, s.kills);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2.2 && !ended) {
        ended = true;
        loop.stop();
        render();
        ctx.onGameOver(score(s));
      }
    }
  };

  // ---------- drawing ----------

  const drawGround = (g: CanvasRenderingContext2D, cx: number, cy: number) => {
    g.fillStyle = '#07060f';
    g.fillRect(0, 0, W, H);
    const C = 80;
    const x0 = Math.floor((cx - W / 2) / C) - 1;
    const y0 = Math.floor((cy - H / 2) / C) - 1;
    g.strokeStyle = 'rgba(99,102,241,0.08)';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = x0; i <= x0 + W / C + 2; i++) {
      const x = i * C - cx + W / 2;
      g.moveTo(x, 0);
      g.lineTo(x, H);
    }
    for (let j = y0; j <= y0 + H / C + 2; j++) {
      const y = j * C - cy + H / 2;
      g.moveTo(0, y);
      g.lineTo(W, y);
    }
    g.stroke();
    for (let j = y0; j <= y0 + H / C + 2; j++) for (let i = x0; i <= x0 + W / C + 2; i++) {
      const n = hash(i, j);
      const x = i * C - cx + W / 2 + n * 50 + 10;
      const y = j * C - cy + H / 2 + hash(j, i) * 50 + 10;
      if (n < 0.18) {
        // Glowing fungus.
        const tint = n < 0.09 ? 'rgba(45,212,191,' : 'rgba(167,139,250,';
        const pulse = rm() ? 0.5 : 0.5 + 0.3 * Math.sin(time * 2 + i * 3 + j);
        g.fillStyle = tint + 0.12 * pulse + ')';
        g.beginPath();
        g.arc(x, y, 16, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = tint + (0.5 + pulse * 0.4) + ')';
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.arc(x + (k - 1) * 5, y + (k % 2) * 4, 2 + k * 0.6, 0, Math.PI * 2);
          g.fill();
        }
      } else if (n < 0.32) {
        g.fillStyle = 'rgba(30,27,60,0.9)';
        g.beginPath();
        g.ellipse(x, y, 7 + n * 10, 4 + n * 6, n * 6, 0, Math.PI * 2);
        g.fill();
      } else if (n < 0.4) {
        g.strokeStyle = 'rgba(99,102,241,0.18)';
        g.beginPath();
        g.arc(x, y, 10, 0, Math.PI * 2);
        g.moveTo(x - 6, y);
        g.lineTo(x + 6, y);
        g.moveTo(x, y - 6);
        g.lineTo(x, y + 6);
        g.stroke();
      }
    }
  };

  const drawPlayer = (g: CanvasRenderingContext2D, x: number, y: number) => {
    g.globalCompositeOperation = 'lighter';
    blit(g, sprites.gold, x, y, 0.9 + (rm() ? 0 : Math.sin(time * 5) * 0.05));
    g.globalCompositeOperation = 'source-over';
    if (s.hurt > 0 && Math.floor(time * 20) % 2) g.globalAlpha = 0.4;
    const a = Math.atan2(s.fy, s.fx);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = '#1e1b4b';
    g.beginPath();
    g.moveTo(-14, -9);
    g.quadraticCurveTo(-4, 0, -14, 9);
    g.lineTo(4, 6);
    g.lineTo(4, -6);
    g.closePath();
    g.fill();
    g.restore();
    const b = g.createRadialGradient(x - 2, y - 3, 1, x, y, 10);
    b.addColorStop(0, '#fffbeb');
    b.addColorStop(0.5, '#fde047');
    b.addColorStop(1, '#f59e0b');
    g.fillStyle = b;
    g.beginPath();
    g.arc(x, y, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1e1b4b';
    g.fillRect(x + s.fx * 4 - 1.5 - s.fy * 3, y + s.fy * 4 - 1.5 + s.fx * 3, 3, 3);
    g.fillRect(x + s.fx * 4 - 1.5 + s.fy * 3, y + s.fy * 4 - 1.5 - s.fx * 3, 3, 3);
    g.globalAlpha = 1;
    // Health under the player.
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fillRect(x - 16, y + 15, 32, 4);
    g.fillStyle = s.hp / s.maxHp > 0.35 ? '#4ade80' : '#f87171';
    g.fillRect(x - 16, y + 15, (32 * s.hp) / s.maxHp, 4);
  };

  const drawWorld = (g: CanvasRenderingContext2D) => {
    let cx = s.x;
    let cy = s.y;
    if (shake > 0 && !rm()) {
      cx += (Math.random() - 0.5) * 14 * shake;
      cy += (Math.random() - 0.5) * 14 * shake;
    }
    drawGround(g, cx, cy);
    const ox = W / 2 - cx;
    const oy = H / 2 - cy;
    const onScreen = (x: number, y: number, m: number) => x + ox > -m && x + ox < W + m && y + oy > -m && y + oy < H + m;
    // Gems.
    g.globalCompositeOperation = 'lighter';
    for (const gm of s.gems) {
      if (!onScreen(gm.x, gm.y, 20)) continue;
      const x = gm.x + ox;
      const y = gm.y + oy;
      if (gm.kind !== 'xp') {
        blit(g, gm.kind === 'heart' ? sprites.gemR : sprites.blade, x, y, 1.3);
        continue;
      }
      blit(g, gm.xp >= 6 ? sprites.gemR : gm.xp >= 2 ? sprites.gemG : sprites.gemB, x, y);
    }
    g.globalCompositeOperation = 'source-over';
    for (const gm of s.gems) {
      if (!onScreen(gm.x, gm.y, 10)) continue;
      const x = gm.x + ox;
      const y = gm.y + oy;
      if (gm.kind === 'heart') {
        g.fillStyle = '#fb7185';
        g.font = '800 16px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('♥', x, y);
        continue;
      }
      if (gm.kind === 'magnet') {
        g.strokeStyle = '#e9d5ff';
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(x, y, 6, Math.PI, 0);
        g.stroke();
        continue;
      }
      const z = gm.xp >= 6 ? 5 : gm.xp >= 2 ? 4 : 3;
      g.fillStyle = gm.xp >= 6 ? '#fecdd3' : gm.xp >= 2 ? '#bbf7d0' : '#cffafe';
      g.beginPath();
      g.moveTo(x, y - z - 1);
      g.lineTo(x + z, y);
      g.lineTo(x, y + z + 1);
      g.lineTo(x - z, y);
      g.fill();
    }
    // Comet warnings and blasts below foes.
    for (const b of s.blasts) {
      const x = b.x + ox;
      const y = b.y + oy;
      if (b.kind === 'comet' && b.t < b.delay) {
        g.strokeStyle = `rgba(251,146,60,${0.3 + 0.5 * (b.t / b.delay)})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, b.r * (1 - 0.4 * (b.t / b.delay)), 0, Math.PI * 2);
        g.stroke();
      }
    }
    // Foes.
    let boss = null as null | (typeof s.foes)[number];
    for (const f of s.foes) {
      if (f.boss) boss = f;
      if (!onScreen(f.x, f.y, 50)) continue;
      const sp = sprites.foe[f.kind][f.flash > 0 ? 1 : 0]!;
      const wob = rm() ? 1 : 1 + Math.sin(time * 8 + f.id) * 0.06;
      blit(g, sp, f.x + ox, f.y + oy, wob);
    }
    // Spits.
    g.globalCompositeOperation = 'lighter';
    for (const p of s.spits) blit(g, sprites.spit, p.x + ox, p.y + oy);
    for (const b of s.shots) {
      const x = b.x + ox;
      const y = b.y + oy;
      g.strokeStyle = 'rgba(103,232,249,0.55)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - b.vx * 0.03, y - b.vy * 0.03);
      g.stroke();
      blit(g, sprites.shot, x, y);
    }
    // Area effects.
    for (const b of s.blasts) {
      const x = b.x + ox;
      const y = b.y + oy;
      const k = Math.max(0, (b.t - b.delay) / 0.45);
      if (b.kind === 'nova') {
        g.strokeStyle = `rgba(253,224,71,${0.8 * (1 - k)})`;
        g.lineWidth = 6 * (1 - k) + 1;
        g.beginPath();
        g.arc(x, y, b.r * Math.min(1, k * 2.2), 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = `rgba(253,224,71,${0.1 * (1 - k)})`;
        g.fill();
      } else if (b.kind === 'comet') {
        if (b.t < b.delay) {
          const f = b.t / b.delay;
          const hx = x + 120 * (1 - f);
          const hy = y - 260 * (1 - f);
          g.strokeStyle = 'rgba(251,146,60,0.7)';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(hx, hy);
          g.lineTo(hx + 30, hy - 60);
          g.stroke();
          blit(g, sprites.hot, hx, hy, 0.25);
        } else {
          blit(g, sprites.hot, x, y, (b.r / 50) * (1 - k * 0.5));
          g.globalAlpha = 1 - k;
          blit(g, sprites.gold, x, y, (b.r / 60) * (0.5 + k));
          g.globalAlpha = 1;
        }
      } else if (b.kind === 'chain' && b.pts) {
        g.strokeStyle = `rgba(147,197,253,${1 - b.t / 0.45})`;
        g.lineWidth = 2.5;
        g.beginPath();
        for (let i = 0; i < b.pts.length; i += 2) {
          const px = b.pts[i]! + ox;
          const py = b.pts[i + 1]! + oy;
          if (i === 0) g.moveTo(px, py);
          else {
            const qx = b.pts[i - 2]! + ox;
            const qy = b.pts[i - 1]! + oy;
            for (let k2 = 1; k2 <= 3; k2++) {
              const f = k2 / 4;
              g.lineTo(qx + (px - qx) * f + (Math.random() - 0.5) * 12, qy + (py - qy) * f + (Math.random() - 0.5) * 12);
            }
            g.lineTo(px, py);
          }
        }
        g.stroke();
      }
    }
    // Orbit blades.
    const ol = s.weapons.orbit;
    if (ol) {
      const n = orbitBlades(ol);
      const R = orbitRadius(ol);
      for (let i = 0; i < n; i++) {
        const a = s.orbitA + (i / n) * Math.PI * 2;
        const x = s.x + Math.cos(a) * R + ox;
        const y = s.y + Math.sin(a) * R + oy;
        g.strokeStyle = 'rgba(233,213,255,0.25)';
        g.lineWidth = 6;
        g.beginPath();
        g.arc(s.x + ox, s.y + oy, R, a - 0.5, a);
        g.stroke();
        blit(g, sprites.blade, x, y);
        g.save();
        g.translate(x, y);
        g.rotate(a + Math.PI / 2);
        g.fillStyle = '#f5f3ff';
        g.beginPath();
        g.moveTo(0, -9);
        g.quadraticCurveTo(7, 0, 0, 9);
        g.quadraticCurveTo(3, 0, 0, -9);
        g.fill();
        g.restore();
      }
    }
    for (const p of parts) {
      g.globalAlpha = 1 - p.life / p.max;
      g.fillStyle = p.col;
      g.fillRect(p.x + ox - p.s / 2, p.y + oy - p.s / 2, p.s, p.s);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    drawPlayer(g, s.x + ox, s.y + oy);
    g.font = '800 11px system-ui, sans-serif';
    g.textAlign = 'center';
    for (const n of nums) {
      g.globalAlpha = 1 - n.life / 0.6;
      g.fillStyle = n.d >= 40 ? '#fde047' : '#f8fafc';
      g.fillText(String(n.d), n.x + ox, n.y + oy - n.life * 30);
    }
    g.globalAlpha = 1;
    // Vignette.
    const v = g.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 420);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    // Off-screen boss pointer.
    if (boss && !onScreen(boss.x, boss.y, 0)) {
      const a = Math.atan2(boss.y - s.y, boss.x - s.x);
      const px = W / 2 + Math.cos(a) * 150;
      const py = H / 2 + Math.sin(a) * 270;
      g.save();
      g.translate(px, py);
      g.rotate(a);
      g.fillStyle = '#fb7185';
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(-6, -7);
      g.lineTo(-6, 7);
      g.fill();
      g.restore();
    }
    return boss;
  };

  const icon = (g: CanvasRenderingContext2D, u: UpgradeId, x: number, y: number, r: number) => {
    g.fillStyle = '#120f22';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = UP_COL[u];
    g.lineWidth = 2;
    g.stroke();
    g.fillStyle = UP_COL[u];
    g.font = `800 ${Math.round(r * 1.1)}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(UP_GLYPH[u], x, y + 1);
  };

  const drawHud = (g: CanvasRenderingContext2D, boss: ReturnType<typeof drawWorld>) => {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(0, 0, W, 8);
    const xg = g.createLinearGradient(0, 0, W, 0);
    xg.addColorStop(0, '#22d3ee');
    xg.addColorStop(1, '#a78bfa');
    g.fillStyle = xg;
    g.fillRect(0, 0, (W * s.xp) / xpNeed(s.level), 8);
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = '800 22px system-ui, sans-serif';
    g.fillStyle = '#000';
    g.fillText(fmt(s.t), W / 2 + 1, 29);
    g.fillStyle = s.t > RUN_SECONDS - 60 ? '#fde047' : '#f8fafc';
    g.fillText(fmt(s.t), W / 2, 28);
    g.font = '700 12px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = '#c4b5fd';
    g.fillText(S.lv(s.level), 10, 24);
    g.textAlign = 'right';
    g.fillStyle = '#fca5a5';
    g.fillText(`☠ ${s.kills}`, W - 10, 24);
    // Owned upgrades along the bottom.
    let x = 18;
    for (const u of [...WEAPONS, ...PASSIVES] as UpgradeId[]) {
      const lv = levelOf(s, u);
      if (!lv) continue;
      icon(g, u, x, H - 20, 11);
      g.fillStyle = '#fff';
      g.font = '800 9px system-ui, sans-serif';
      g.fillText(String(lv), x + 10, H - 9);
      x += 28;
    }
    if (boss) {
      g.fillStyle = 'rgba(0,0,0,0.6)';
      roundRectPath(g, 40, 46, W - 80, 10, 5);
      g.fill();
      g.fillStyle = '#fb7185';
      roundRectPath(g, 40, 46, Math.max(10, ((W - 80) * boss.hp) / boss.maxHp), 10, 5);
      g.fill();
    }
    if (stick) {
      g.strokeStyle = 'rgba(255,255,255,0.18)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(stick.ax, stick.ay, 36, 0, Math.PI * 2);
      g.stroke();
      const dx = stick.x - stick.ax;
      const dy = stick.y - stick.ay;
      const d = Math.min(36, Math.hypot(dx, dy));
      const a = Math.atan2(dy, dx);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.beginPath();
      g.arc(stick.ax + Math.cos(a) * d, stick.ay + Math.sin(a) * d, 14, 0, Math.PI * 2);
      g.fill();
    }
    if (banner.t > 0) {
      g.globalAlpha = Math.min(1, banner.t * 2);
      g.textAlign = 'center';
      g.font = '800 22px system-ui, sans-serif';
      g.fillStyle = '#000';
      g.fillText(banner.text, W / 2 + 2, 112);
      g.fillStyle = '#fde68a';
      g.fillText(banner.text, W / 2, 110);
      g.globalAlpha = 1;
    } else if (s.t < 4) {
      g.textAlign = 'center';
      g.font = '600 14px system-ui, sans-serif';
      g.fillStyle = 'rgba(226,232,240,0.7)';
      g.fillText(S.move, W / 2, H - 60);
    }
  };

  const card = (i: number) => ({ x: 22, y: 170 + i * 112, w: W - 44, h: 98 });

  const drawOffer = (g: CanvasRenderingContext2D) => {
    if (!s.offer) return;
    g.fillStyle = 'rgba(5,3,15,0.78)';
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fde047';
    g.font = '800 26px system-ui, sans-serif';
    g.fillText(S.levelUp, W / 2, 118);
    g.fillStyle = '#94a3b8';
    g.font = '600 13px system-ui, sans-serif';
    g.fillText(S.pick, W / 2, 146);
    s.offer.forEach((u, i) => {
      const b = card(i);
      const col = UP_COL[u];
      const bg = g.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      bg.addColorStop(0, '#1c1733');
      bg.addColorStop(1, '#0f0c1d');
      g.fillStyle = bg;
      roundRectPath(g, b.x, b.y, b.w, b.h, 14);
      g.fill();
      g.strokeStyle = i === pick ? '#fde047' : col + '77';
      g.lineWidth = i === pick ? 3 : 1.5;
      g.stroke();
      const lv = levelOf(s, u);
      icon(g, u, b.x + 40, b.y + b.h / 2, 22);
      g.textAlign = 'left';
      g.fillStyle = '#f8fafc';
      g.font = '800 17px system-ui, sans-serif';
      g.fillText(`${i + 1}. ${S.up[u][0]}`, b.x + 76, b.y + 28);
      if (u !== 'mend') {
        for (let k = 0; k < MAX_LEVEL; k++) {
          g.fillStyle = k < lv ? col : k === lv ? '#fde047' : 'rgba(148,163,184,0.3)';
          g.fillRect(b.x + 76 + k * 14, b.y + 46, 10, 5);
        }
        if (!lv) {
          g.fillStyle = '#fde047';
          g.font = '800 11px system-ui, sans-serif';
          g.fillText(S.newW, b.x + 76 + MAX_LEVEL * 14 + 4, b.y + 49);
        }
      }
      g.fillStyle = col;
      g.font = '600 12.5px system-ui, sans-serif';
      g.fillText(S.up[u][1], b.x + 76, b.y + 72, b.w - 86);
    });
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const boss = drawWorld(g);
    drawHud(g, boss);
    drawOffer(g);
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    s = fresh();
    parts = [];
    nums = [];
    held.clear();
    stick = null;
    endT = -1;
    ended = false;
    banner = { text: '', t: 0 };
    lastStatus = '';
    ctx.onScore(0);
    render();
  };
  reset();
  if (import.meta.env.DEV) (window as unknown as { __swarm?: () => SwarmState }).__swarm = () => s;

  const takeCard = (i: number) => {
    if (choose(s, i)) {
      beep(ctx.settings.sound, 988, 120, 'triangle');
      pick = 0;
    }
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
      if (s.offer) {
        if (a.type === 'digit' && a.value >= 1 && a.value <= 3) takeCard(a.value - 1);
        else if (a.type === 'direction' && a.pressed) pick = (pick + (a.dir === 'up' || a.dir === 'left' ? s.offer.length - 1 : 1)) % s.offer.length;
        else if (a.type === 'primary') takeCard(pick);
        else if (a.type === 'pointer' && a.phase === 'up') {
          s.offer.forEach((_, i) => {
            const b = card(i);
            if (a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h) takeCard(i);
          });
        }
        held.clear();
        stick = null;
        return;
      }
      if (a.type === 'direction') {
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
      } else if (a.type === 'pointer') {
        if (a.phase === 'down') stick = { ax: a.x, ay: a.y, x: a.x, y: a.y };
        else if (a.phase === 'move' && stick) {
          stick.x = a.x;
          stick.y = a.y;
          // Let the anchor trail a long drag so reversing is quick.
          const dx = stick.x - stick.ax;
          const dy = stick.y - stick.ay;
          const d = Math.hypot(dx, dy);
          if (d > 60) {
            stick.ax += (dx / d) * (d - 60);
            stick.ay += (dy / d) * (d - 60);
          }
        } else if (a.phase === 'up') stick = null;
      }
    },
    dispose: () => loop.stop(),
  };
}
