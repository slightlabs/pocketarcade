import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { bomb, createRun, H, medal, pick, step, STAGE_TIME, W, type Ev, type Foe, type Perk, type Run } from './logic';

export { W, H };
const BOMB_BTN = { x: 318, y: 596, r: 28 };
const PERK_ICON: Record<Perk, string> = { wing: '✈', bomb: '✹', shield: '◈', magnet: '⊛', power: '⚡', life: '♥' };

export default function createAetherWing(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `aether-wing:save:${diff()}`;
  let r: Run = createRun(Date.now(), diff());
  const restored = new Set<string>();
  let tx = r.x;
  let ty = r.y;
  let grab: { dx: number; dy: number } | null = null;
  const held = new Set<Direction>();
  let time = 0;
  let scroll = 0;
  let parts: { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; s: number }[] = [];
  let rings: { x: number; y: number; life: number; big: boolean }[] = [];
  let toast = { text: '', t: 0 };
  let banner = { text: '', sub: '', t: 0 };
  let flash = 0;
  let shake = 0;
  let endT = -1;
  let ended = false;
  let focus = 0;
  let kb = false;
  let lastStatus = '';
  let bgCache: { stage: number; c: HTMLCanvasElement } | null = null;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, t = 1.5) => (toast = { text, t });
  const status = () => {
    ctx.onScore(r.score);
    const st = S.status(r.stage + 1, r.lives);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const saveStage = () => {
    // Saved at the start of each stage, so a reload replays the stage you were on.
    if (r.phase === 'over' || r.phase === 'won') writeJSON(key(), null);
    else if (r.phase === 'pick') writeJSON(key(), r);
    else if (r.t < 0.1) writeJSON(key(), r);
  };
  const stageBanner = () => (banner = { text: S.stage(r.stage + 1), sub: S.stages[r.stage]!, t: 2.6 });

  const boom = (x: number, y: number, n: number, cols: string[], sp = 200, size = 3) => {
    for (let k = 0; k < (rm() ? Math.ceil(n / 4) : n); k++) {
      const a = Math.random() * Math.PI * 2;
      const v = sp * (0.2 + Math.random());
      const max = 0.4 + Math.random() * 0.5;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max, col: cols[k % cols.length]!, s: size * (0.6 + Math.random()) });
    }
  };

  // ---- backgrounds ----------------------------------------------------

  const paintBg = (stage: number) => {
    // A tall tile that scrolls and wraps.
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g0 = c.getContext('2d');
    if (!g0) return c;
    // Draw three times, shifted a tile up and down, so shapes on the edges wrap seamlessly.
    for (const off of [0, -H, H]) {
      g0.save();
      g0.translate(0, off);
      drawTile(g0, stage, off === 0);
      g0.restore();
    }
    return c;
  };

  const drawTile = (g: CanvasRenderingContext2D, stage: number, base: boolean) => {
    let seed = stage * 977 + 13;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (stage === 0) {
      g.fillStyle = '#0e7490';
      if (base) g.fillRect(0, 0, W, H);
      for (let k = 0; k < 5; k++) {
        const x = rnd() * W;
        const y = rnd() * H;
        const rr = 30 + rnd() * 50;
        for (const [col, f] of [['#67e8f9', 1.5], ['#fde68a', 1.05], ['#16a34a', 0.8], ['#15803d', 0.5]] as const) {
          g.fillStyle = col;
          g.beginPath();
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            const rr2 = rr * f * (0.8 + 0.3 * Math.sin(i * 2.3 + k));
            g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2 * 0.8);
          }
          g.closePath();
          g.globalAlpha = col === '#67e8f9' ? 0.35 : 1;
          g.fill();
          g.globalAlpha = 1;
        }
      }
      g.strokeStyle = 'rgba(255,255,255,0.18)';
      for (let k = 0; k < 60; k++) {
        const x = rnd() * W;
        const y = rnd() * H;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 8, y);
        g.stroke();
      }
    } else if (stage === 1) {
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#60a5fa');
      sky.addColorStop(1, '#93c5fd');
      g.fillStyle = sky;
      if (base) g.fillRect(0, 0, W, H);
      for (let k = 0; k < 14; k++) {
        const x = rnd() * W;
        const y = rnd() * H;
        g.fillStyle = 'rgba(255,255,255,0.55)';
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          g.arc(x + (rnd() - 0.5) * 70, y + (rnd() - 0.5) * 30, 18 + rnd() * 22, 0, Math.PI * 2);
          g.fill();
        }
      }
    } else if (stage === 2) {
      g.fillStyle = '#d6a657';
      if (base) g.fillRect(0, 0, W, H);
      for (let k = 0; k < 16; k++) {
        const y = rnd() * H;
        g.strokeStyle = 'rgba(146,64,14,0.25)';
        g.lineWidth = 6;
        g.beginPath();
        for (let x = -10; x <= W + 10; x += 20) g.lineTo(x, y + Math.sin(x * 0.03 + k) * 12);
        g.stroke();
      }
      for (let k = 0; k < 20; k++) {
        g.fillStyle = 'rgba(87,51,23,0.6)';
        g.beginPath();
        g.ellipse(rnd() * W, rnd() * H, 6 + rnd() * 14, 4 + rnd() * 8, 0, 0, Math.PI * 2);
        g.fill();
      }
    } else if (stage === 3) {
      if (!base) return;
      g.fillStyle = '#0b0a1f';
      g.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 80) {
        for (let x = 0; x < W; x += 60) {
          const bw = 40 + rnd() * 14;
          const bh = 50 + rnd() * 20;
          g.fillStyle = `hsl(${240 + rnd() * 40}, 30%, ${12 + rnd() * 8}%)`;
          g.fillRect(x + 4, y + 6, bw, bh);
          for (let i = 0; i < 8; i++) {
            g.fillStyle = rnd() < 0.5 ? '#f0abfc' : '#67e8f9';
            g.globalAlpha = 0.5 + rnd() * 0.5;
            g.fillRect(x + 8 + rnd() * (bw - 8), y + 10 + rnd() * (bh - 8), 3, 3);
          }
          g.globalAlpha = 1;
        }
      }
      g.strokeStyle = 'rgba(232,121,249,0.35)';
      g.lineWidth = 3;
      for (const x of [56, 176, 296]) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H);
        g.stroke();
      }
    } else {
      if (!base) return;
      g.fillStyle = '#05030f';
      g.fillRect(0, 0, W, H);
      for (const [x, y, rr, col] of [[90, 200, 200, 'rgba(147,51,234,0.25)'], [280, 480, 220, 'rgba(14,165,233,0.2)']] as const) {
        const n = g.createRadialGradient(x, y, 0, x, y, rr);
        n.addColorStop(0, col);
        n.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = n;
        g.fillRect(0, 0, W, H);
      }
      for (let k = 0; k < 160; k++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`;
        g.fillRect(rnd() * W, rnd() * H, 1.5, 1.5);
      }
    }
  };

  // ---- drawing ---------------------------------------------------------

  const ship = (g: CanvasRenderingContext2D, x: number, y: number, s = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    // Engine glow.
    const fl = 10 + (rm() ? 0 : Math.sin(time * 40) * 3);
    const eg = g.createLinearGradient(0, 8, 0, 8 + fl * 1.6);
    eg.addColorStop(0, '#fef08a');
    eg.addColorStop(0.4, '#fb923c');
    eg.addColorStop(1, 'rgba(239,68,68,0)');
    g.fillStyle = eg;
    g.beginPath();
    g.moveTo(-4, 8);
    g.lineTo(0, 8 + fl * 1.6);
    g.lineTo(4, 8);
    g.fill();
    // Wings.
    g.fillStyle = '#1e3a8a';
    g.beginPath();
    g.moveTo(0, -6);
    g.lineTo(17, 10);
    g.lineTo(15, 14);
    g.lineTo(0, 8);
    g.lineTo(-15, 14);
    g.lineTo(-17, 10);
    g.closePath();
    g.fill();
    g.fillStyle = '#ef4444';
    g.fillRect(-16, 9, 3, 4);
    g.fillRect(13, 9, 3, 4);
    // Hull.
    const hg = g.createLinearGradient(-6, 0, 6, 0);
    hg.addColorStop(0, '#94a3b8');
    hg.addColorStop(0.5, '#f8fafc');
    hg.addColorStop(1, '#64748b');
    g.fillStyle = hg;
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(6, 4);
    g.lineTo(4, 12);
    g.lineTo(-4, 12);
    g.lineTo(-6, 4);
    g.closePath();
    g.fill();
    g.fillStyle = '#38bdf8';
    g.beginPath();
    g.ellipse(0, -5, 2.6, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };

  const drawFoe = (g: CanvasRenderingContext2D, f: Foe) => {
    g.save();
    g.translate(f.x, f.y);
    const hit = f.flash > 0;
    const pal: Record<string, [string, string]> = {
      dart: ['#dc2626', '#7f1d1d'],
      weaver: ['#a855f7', '#4c1d95'],
      swarm: ['#f59e0b', '#78350f'],
      turret: ['#64748b', '#1e293b'],
      bomber: ['#16a34a', '#14532d'],
      boss: ['#e11d48', '#4c0519'],
    };
    const [a, b] = pal[f.k]!;
    g.fillStyle = hit ? '#fff' : a;
    g.strokeStyle = hit ? '#fff' : b;
    g.lineWidth = 2;
    if (f.k === 'dart') {
      g.beginPath();
      g.moveTo(0, 14);
      g.lineTo(11, -10);
      g.lineTo(0, -4);
      g.lineTo(-11, -10);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (f.k === 'weaver') {
      g.rotate(Math.sin(f.t * 2.2 + f.a) * 0.4);
      g.beginPath();
      g.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = hit ? '#fff' : '#f0abfc';
      g.beginPath();
      g.arc(0, 0, 4, 0, Math.PI * 2);
      g.fill();
    } else if (f.k === 'swarm') {
      g.rotate(f.t * 6);
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const an = (i / 6) * Math.PI * 2;
        g.lineTo(Math.cos(an) * (i % 2 ? 5 : 10), Math.sin(an) * (i % 2 ? 5 : 10));
      }
      g.closePath();
      g.fill();
    } else if (f.k === 'turret') {
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const an = (i / 8) * Math.PI * 2 + Math.PI / 8;
        g.lineTo(Math.cos(an) * 18, Math.sin(an) * 18);
      }
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = hit ? '#fff' : '#fbbf24';
      g.beginPath();
      g.arc(0, 0, 6, 0, Math.PI * 2);
      g.fill();
    } else if (f.k === 'bomber') {
      g.beginPath();
      g.moveTo(0, 26);
      g.lineTo(30, -6);
      g.lineTo(24, -18);
      g.lineTo(-24, -18);
      g.lineTo(-30, -6);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = hit ? '#fff' : '#bbf7d0';
      for (const dx of [-14, 0, 14]) {
        g.beginPath();
        g.arc(dx, -4, 4, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      // Boss: armoured core with rotating arms.
      g.save();
      g.rotate(f.t * 0.6);
      for (let i = 0; i < 4; i++) {
        g.rotate(Math.PI / 2);
        g.fillStyle = hit ? '#fff' : '#9f1239';
        g.fillRect(20, -8, 36, 16);
        g.fillStyle = hit ? '#fff' : '#fda4af';
        g.beginPath();
        g.arc(56, 0, 9, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
      const cg = g.createRadialGradient(-10, -10, 4, 0, 0, 40);
      cg.addColorStop(0, hit ? '#fff' : '#fb7185');
      cg.addColorStop(1, hit ? '#fff' : '#4c0519');
      g.fillStyle = cg;
      g.beginPath();
      g.arc(0, 0, 36, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fef08a';
      g.globalAlpha = 0.6 + 0.4 * Math.sin(time * 6);
      g.beginPath();
      g.arc(0, 0, 12, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
    g.restore();
  };

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };

  const perkRect = (i: number) => ({ x: 30, y: 210 + i * 104, w: W - 60, h: 88 });

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    if (!bgCache || bgCache.stage !== r.stage) bgCache = { stage: r.stage, c: paintBg(r.stage) };
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 8);
    const oy = scroll % H;
    g.drawImage(bgCache.c, 0, oy - H);
    g.drawImage(bgCache.c, 0, oy);
    if (r.stage === 1 || r.stage === 4) {
      // A faster parallax layer.
      g.fillStyle = r.stage === 1 ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 30; k++) {
        const y = (k * 97 + scroll * 1.8) % H;
        const x = (k * 151) % W;
        if (r.stage === 1) {
          g.beginPath();
          g.arc(x, y, 30 + (k % 4) * 10, 0, Math.PI * 2);
          g.fill();
        } else g.fillRect(x, y, 1, 6);
      }
    }
    // Items.
    for (const it of r.items) {
      const col = it.k === 'p' ? '#ef4444' : it.k === 'b' ? '#22c55e' : '#fbbf24';
      g.fillStyle = col;
      if (it.k === 'm') {
        g.save();
        g.translate(it.x, it.y);
        g.scale(Math.abs(Math.cos(time * 5 + it.x)), 1);
        g.beginPath();
        g.arc(0, 0, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fef3c7';
        g.beginPath();
        g.arc(0, 0, 3.5, 0, Math.PI * 2);
        g.fill();
        g.restore();
      } else {
        roundRectPath(g, it.x - 9, it.y - 9, 18, 18, 4);
        g.fill();
        text(g, it.k === 'p' ? 'P' : 'B', it.x, it.y + 1, '900 12px system-ui, sans-serif', '#fff', 'center');
      }
    }
    for (const f of r.foes) drawFoe(g, f);
    // Player shots.
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#7dd3fc';
    for (const s of r.shots) {
      g.fillRect(s.x - 1.5, s.y - 8, 3, 14);
    }
    g.fillStyle = 'rgba(125,211,252,0.35)';
    for (const s of r.shots) g.fillRect(s.x - 3, s.y - 6, 6, 10);
    g.globalCompositeOperation = 'source-over';
    // Player.
    if (r.phase !== 'over' && (r.inv <= 0 || Math.floor(time * 16) % 2 === 0)) {
      for (let i = 0; i < r.wing; i++) {
        const dx = (i ? 1 : -1) * 30;
        g.fillStyle = '#94a3b8';
        g.beginPath();
        g.moveTo(r.x + dx, r.y - 10);
        g.lineTo(r.x + dx + 7, r.y + 6);
        g.lineTo(r.x + dx - 7, r.y + 6);
        g.closePath();
        g.fill();
        g.fillStyle = '#38bdf8';
        g.fillRect(r.x + dx - 1.5, r.y - 4, 3, 5);
      }
      ship(g, r.x, r.y);
      if (r.shield) {
        g.strokeStyle = `rgba(56,189,248,${0.5 + 0.3 * Math.sin(time * 6)})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(r.x, r.y, 24, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
      g.fill();
    }
    // Enemy bullets: glowing orbs.
    for (const b of r.bullets) {
      g.fillStyle = 'rgba(244,63,94,0.35)';
      g.beginPath();
      g.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2);
      g.fill();
    }
    for (const b of r.bullets) {
      g.fillStyle = '#fecdd3';
      g.beginPath();
      g.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      g.globalAlpha = Math.max(0, 1 - p.life / p.max);
      g.fillStyle = p.col;
      g.beginPath();
      g.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    for (const rg of rings) {
      g.strokeStyle = `rgba(254,240,138,${1 - rg.life})`;
      g.lineWidth = rg.big ? 6 : 3;
      g.beginPath();
      g.arc(rg.x, rg.y, rg.life * (rg.big ? 400 : 60), 0, Math.PI * 2);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    if (flash > 0) {
      g.fillStyle = `rgba(255,255,255,${flash})`;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
    // HUD.
    g.fillStyle = 'rgba(2,6,23,0.55)';
    g.fillRect(0, 0, W, 34);
    text(g, String(r.score).padStart(8, '0'), 10, 17, '800 15px ui-monospace, monospace', '#f8fafc');
    for (let i = 0; i < Math.min(6, r.lives); i++) ship(g, 196 + i * 18, 18, 0.45);
    text(g, `×${medal(r)}`, W - 10, 17, '800 12px system-ui, sans-serif', '#fbbf24', 'right');
    // Stage progress.
    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(0, 34, W, 3);
    g.fillStyle = '#38bdf8';
    g.fillRect(0, 34, W * Math.min(1, r.t / STAGE_TIME), 3);
    const boss = r.foes.find((f) => f.k === 'boss');
    if (boss) {
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(20, 44, W - 40, 8);
      g.fillStyle = '#f43f5e';
      g.fillRect(20, 44, ((W - 40) * Math.max(0, boss.hp)) / boss.max, 8);
    }
    // Bomb button.
    g.fillStyle = r.bombs > 0 ? 'rgba(34,197,94,0.35)' : 'rgba(100,116,139,0.3)';
    g.beginPath();
    g.arc(BOMB_BTN.x, BOMB_BTN.y, BOMB_BTN.r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = r.bombs > 0 ? '#86efac' : '#64748b';
    g.lineWidth = 2;
    g.stroke();
    text(g, S.bomb, BOMB_BTN.x, BOMB_BTN.y - 6, '900 10px system-ui, sans-serif', '#f0fdf4', 'center');
    text(g, `×${r.bombs}`, BOMB_BTN.x, BOMB_BTN.y + 9, '900 13px system-ui, sans-serif', '#f0fdf4', 'center');
    if (r.stage === 0 && r.t < 4 && r.phase === 'play') text(g, S.hint, W / 2, H - 70, '700 12px system-ui, sans-serif', '#f8fafc', 'center', W - 20);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      text(g, toast.text, W / 2, H - 140, '900 16px system-ui, sans-serif', '#fef08a', 'center');
      g.globalAlpha = 1;
    }
    if (banner.t > 0) {
      g.globalAlpha = Math.min(1, banner.t);
      g.fillStyle = 'rgba(2,6,23,0.55)';
      g.fillRect(0, 250, W, 84);
      text(g, banner.text, W / 2, 278, '900 28px system-ui, sans-serif', banner.text === S.warning ? '#f43f5e' : '#f8fafc', 'center', W - 20);
      text(g, banner.sub, W / 2, 312, '700 15px system-ui, sans-serif', '#93c5fd', 'center', W - 20);
      g.globalAlpha = 1;
    }
    if (r.phase === 'pick') {
      g.fillStyle = 'rgba(2,6,23,0.82)';
      g.fillRect(0, 0, W, H);
      text(g, S.clear, W / 2, 140, '900 26px system-ui, sans-serif', '#fef08a', 'center');
      text(g, S.pickTitle, W / 2, 178, '700 15px system-ui, sans-serif', '#cbd5e1', 'center');
      r.picks.forEach((p, i) => {
        const b = perkRect(i);
        g.fillStyle = '#0f172a';
        roundRectPath(g, b.x, b.y, b.w, b.h, 14);
        g.fill();
        g.strokeStyle = kb && i === focus ? '#fff' : '#38bdf8';
        g.lineWidth = kb && i === focus ? 3 : 1.5;
        g.stroke();
        text(g, PERK_ICON[p], b.x + 36, b.y + b.h / 2, '400 28px system-ui, sans-serif', '#7dd3fc', 'center');
        const [name, desc] = S.perks[p]!;
        text(g, name, b.x + 70, b.y + 32, '800 16px system-ui, sans-serif', '#f8fafc', 'left', b.w - 80);
        text(g, desc, b.x + 70, b.y + 58, '600 12px system-ui, sans-serif', '#94a3b8', 'left', b.w - 80);
      });
    }
    if (r.phase === 'over' || r.phase === 'won') {
      g.fillStyle = 'rgba(2,6,23,0.6)';
      g.fillRect(0, 0, W, H);
      text(g, r.phase === 'won' ? S.won : S.over, W / 2, 300, '900 28px system-ui, sans-serif', r.phase === 'won' ? '#fef08a' : '#fca5a5', 'center', W - 20);
    }
  };

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'boom') {
        boom(e.x, e.y, 14, ['#fde047', '#fb923c', '#ef4444'], 160);
        beep(snd(), 140 + Math.random() * 60, 70, 'sawtooth', 0.03);
      } else if (e.t === 'bigboom') {
        const big = e.k === 'boss';
        boom(e.x, e.y, big ? 120 : 40, ['#fde047', '#fb923c', '#ef4444', '#fff'], big ? 360 : 220, big ? 5 : 4);
        rings.push({ x: e.x, y: e.y, life: 0, big });
        shake = big ? 1.5 : 0.6;
        if (big) flash = 0.8;
        beep(snd(), 70, big ? 900 : 300, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, big ? [60, 40, 120] : 30);
      } else if (e.t === 'hit') {
        if (Math.random() < 0.3) boom(e.x, e.y + 10, 2, ['#fef08a'], 80, 2);
      } else if (e.t === 'die') {
        boom(e.x, e.y, 60, ['#fff', '#7dd3fc', '#fb923c'], 260, 4);
        rings.push({ x: e.x, y: e.y, life: 0, big: false });
        shake = 1;
        flash = 0.5;
        beep(snd(), 90, 600, 'sawtooth', 0.07);
        haptic(ctx.settings.vibration, [80, 50, 80]);
      } else if (e.t === 'bomb') {
        rings.push({ x: e.x, y: e.y, life: 0, big: true });
        flash = 0.7;
        shake = 1;
        beep(snd(), 60, 700, 'sawtooth', 0.07);
        haptic(ctx.settings.vibration, 80);
      } else if (e.t === 'item') {
        if (e.k === 'p') say(S.power(r.power), 1);
        beep(snd(), e.k === 'm' ? 1200 + r.chain * 60 : 900, 50, 'triangle', 0.035);
      } else if (e.t === 'boss') {
        banner = { text: S.warning, sub: S.stages[r.stage]!, t: 2.6 };
        for (let k = 0; k < 3; k++) beep(snd(), 220, 200, 'square', 0.04);
      } else if (e.t === 'clear') {
        for (let k = 0; k < 4; k++) beep(snd(), 660 + k * 165, 160, 'triangle', 0.05);
      } else if (e.t === 'shield') {
        rings.push({ x: e.x, y: e.y, life: 0, big: false });
        beep(snd(), 500, 200, 'sine', 0.05);
      } else if (e.t === 'extra') {
        say(S.extra, 2);
        beep(snd(), 1568, 300, 'triangle');
      }
    }
  };

  const update = (dt: number) => {
    time += dt;
    scroll += dt * (r.phase === 'play' ? 60 : 30);
    toast.t = Math.max(0, toast.t - dt);
    banner.t = Math.max(0, banner.t - dt);
    flash = Math.max(0, flash - dt * 2);
    shake = Math.max(0, shake - dt * 3);
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
    parts = parts.filter((p) => p.life < p.max);
    for (const rg of rings) rg.life += dt * 1.6;
    rings = rings.filter((rg) => rg.life < 1);
    if (held.size) {
      const v = 260 * dt;
      if (held.has('left')) tx -= v;
      if (held.has('right')) tx += v;
      if (held.has('up')) ty -= v;
      if (held.has('down')) ty += v;
      tx = Math.max(12, Math.min(W - 12, tx));
      ty = Math.max(60, Math.min(H - 30, ty));
    }
    // Follow the target quickly but not instantly.
    const k = Math.min(1, dt * 22);
    const before = r.phase;
    handle(step(r, dt, r.x + (tx - r.x) * k, r.y + (ty - r.y) * k));
    if (before === 'clear' && r.phase === 'pick') {
      focus = 0;
      saveStage();
    }
    status();
    if ((r.phase === 'over' || r.phase === 'won') && endT < 0) {
      endT = 0;
      writeJSON(key(), null);
      if (r.phase === 'won') ctx.onStage?.(1);
      ctx.onShareText?.(S.share(r.stage + 1, r.score, r.phase === 'won'));
    }
    if (endT >= 0) {
      endT += dt;
      if (endT > 2 && !ended) {
        ended = true;
        loop.stop();
        render();
        ctx.onGameOver(r.score);
      }
    }
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Run | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.foes) && (saved.phase === 'play' || saved.phase === 'pick')) {
      r = saved;
      ctx.onContinue?.(r.stage + 1);
    } else {
      const snap = ctx.stage?.().data as Run | null | undefined;
      r = createRun(Date.now(), diff());
      // Back at the start of a stage: your ship as it was, with at least a full set of lives.
      if (snap && Array.isArray(snap.foes) && snap.phase === 'play') r = { ...snap, lives: Math.max(snap.lives, r.lives) };
      writeJSON(k, null);
    }
    tx = r.x;
    ty = r.y;
    grab = null;
    held.clear();
    parts = [];
    rings = [];
    endT = -1;
    ended = false;
    lastStatus = '';
    if (r.phase === 'play') stageBanner();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __wing: () => r });

  const choose = (i: number) => {
    const p = r.picks[i];
    if (p && pick(r, p)) {
      tx = r.x;
      ty = r.y;
      stageBanner();
      beep(snd(), 880, 120, 'triangle', 0.05);
      saveStage();
      ctx.onStage?.(r.stage + 1, r);
    }
  };

  const doBomb = () => handle(bomb(r));

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      grab = null;
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (r.phase === 'pick') {
        if (a.type === 'pointer' && a.phase === 'down') {
          kb = false;
          r.picks.forEach((_, i) => {
            const b = perkRect(i);
            if (a.x >= b.x && a.x <= b.x + b.w && a.y >= b.y && a.y <= b.y + b.h) choose(i);
          });
        } else if (a.type === 'direction' && a.pressed) {
          kb = true;
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? r.picks.length - 1 : 1)) % r.picks.length;
        } else if (a.type === 'primary') choose(focus);
        return;
      }
      if (a.type === 'pointer') {
        if (a.phase === 'down') {
          if (Math.hypot(a.x - BOMB_BTN.x, a.y - BOMB_BTN.y) < BOMB_BTN.r + 6) {
            doBomb();
            return;
          }
          // Relative drag: the ship keeps its offset from the finger.
          grab = { dx: r.x - a.x, dy: r.y - a.y };
        } else if (a.phase === 'move' && grab) {
          tx = Math.max(12, Math.min(W - 12, a.x + grab.dx));
          ty = Math.max(60, Math.min(H - 30, a.y + grab.dy));
        } else if (a.phase === 'up') grab = null;
      } else if (a.type === 'direction') {
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
        tx = r.x;
        ty = r.y;
      } else if (a.type === 'primary') doBomb();
    },
    dispose: () => {
      loop.stop();
    },
  };
}
