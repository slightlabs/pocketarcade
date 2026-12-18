import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  aiAim,
  buy,
  createDuel,
  drive,
  enemyMax,
  fire,
  H,
  muzzle,
  nextDuel,
  priceOf,
  step,
  toShop,
  W,
  WEAPONS,
  type Duel,
  type Ev,
  type Item,
  type Tank,
} from './logic';

export { W, H };
const BAR = 574;
const THEMES = [
  { sky: ['#7dd3fc', '#e0f2fe'], hills: '#86efac', ground: ['#65a30d', '#3f2a14'], crust: '#4ade80', sun: '#fde047' },
  { sky: ['#fb923c', '#fde68a'], hills: '#c2410c', ground: ['#b45309', '#431407'], crust: '#f59e0b', sun: '#fef3c7' },
  { sky: ['#93c5fd', '#f1f5f9'], hills: '#cbd5e1', ground: ['#e2e8f0', '#475569'], crust: '#ffffff', sun: '#f8fafc' },
  { sky: ['#0f172a', '#4c1d95'], hills: '#1e1b4b', ground: ['#292524', '#0c0a09'], crust: '#f97316', sun: '#fef9c3' },
];

interface Btn { x: number; y: number; w: number; h: number; label: string; sub?: string; on: () => void; off?: boolean; main?: boolean; hold?: number }

export default function createCannonCrest(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `cannon-crest:save:${diff()}`;
  let d: Duel = createDuel(Date.now(), diff());
  const restored = new Set<string>();
  let drag: { x: number; y: number } | null = null;
  let holdDir = 0;
  const held = new Set<Direction>();
  let aiT = 0;
  let aiFrom: { a: number; p: number } | null = null;
  let aiTo: { a: number; p: number } | null = null;
  let time = 0;
  let booms: { x: number; y: number; r: number; life: number }[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; life: number; max: number; col: string; s: number; smoke: boolean }[] = [];
  let floats: { x: number; y: number; text: string; col: string; life: number }[] = [];
  let shake = 0;
  let btns: Btn[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let clouds = Array.from({ length: 5 }, (_, i) => ({ x: i * 80, y: 90 + (i % 3) * 30, s: 0.7 + (i % 2) * 0.5 }));
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const theme = () => THEMES[Math.min(3, Math.floor(d.duel / 3))]!;
  const save = () => writeJSON(key(), d.phase === 'lost' || d.phase === 'done' ? null : { ...d, shells: [] });
  const status = () => {
    ctx.onScore(d.score);
    const st = S.status(d.duel + 1, d.tanks[0].hp);
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const float = (x: number, y: number, text: string, col: string) => floats.push({ x, y, text, col, life: 0 });

  const handle = (evs: Ev[]) => {
    for (const e of evs) {
      if (e.t === 'boom') {
        booms.push({ x: e.x, y: e.y, r: e.r ?? 20, life: 0 });
        shake = Math.max(shake, (e.r ?? 20) / 30);
        const n = rm() ? 6 : Math.round((e.r ?? 20) * 1.2);
        for (let k = 0; k < n; k++) {
          const a = -Math.PI * Math.random();
          const v = 80 + Math.random() * 200;
          parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.8 + Math.random() * 0.6, col: theme().ground[0]!, s: 2 + Math.random() * 2, smoke: false });
        }
        for (let k = 0; k < (rm() ? 2 : 6); k++)
          parts.push({ x: e.x + (Math.random() - 0.5) * 20, y: e.y - 6, vx: d.wind * 0.3 + (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 20, life: 0, max: 1.6, col: 'rgba(120,113,108,0.5)', s: 8 + Math.random() * 8, smoke: true });
        beep(snd(), 70 + Math.random() * 30, 260, 'sawtooth', 0.06);
        haptic(ctx.settings.vibration, 30);
      } else if (e.t === 'hit') {
        float(e.x, e.y - 16, `-${e.dmg}`, e.who === 0 ? '#fca5a5' : '#fde047');
        if (e.who === 0) haptic(ctx.settings.vibration, [40, 40, 60]);
      } else if (e.t === 'land' && e.dmg) float(e.x, e.y - 16, `-${e.dmg}`, '#fdba74');
      else if (e.t === 'split') beep(snd(), 600, 60, 'square', 0.03);
    }
  };

  // ---- drawing ------------------------------------------------------------

  const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, x, y, max);
  };

  const tank = (g: CanvasRenderingContext2D, t: Tank, col: string, dark: string) => {
    g.save();
    g.translate(t.x, t.y);
    // Barrel.
    g.strokeStyle = '#1f2937';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -10);
    g.lineTo(Math.cos(t.angle) * 15, -10 + Math.sin(t.angle) * 15);
    g.stroke();
    // Treads and hull.
    g.fillStyle = '#1f2937';
    roundRectPath(g, -12, -6, 24, 7, 3.5);
    g.fill();
    g.fillStyle = '#6b7280';
    for (let k = -8; k <= 8; k += 4) {
      g.beginPath();
      g.arc(k, -2.5, 1.5, 0, Math.PI * 2);
      g.fill();
    }
    const hg = g.createLinearGradient(0, -14, 0, -5);
    hg.addColorStop(0, col);
    hg.addColorStop(1, dark);
    g.fillStyle = hg;
    roundRectPath(g, -10, -12, 20, 7, 3);
    g.fill();
    g.beginPath();
    g.arc(0, -11, 5.5, Math.PI, 0);
    g.fill();
    g.restore();
  };

  const hpBar = (g: CanvasRenderingContext2D, x: number, y: number, w: number, frac: number, col: string, label: string, align: 'left' | 'right') => {
    g.fillStyle = 'rgba(0,0,0,0.45)';
    roundRectPath(g, x, y, w, 12, 6);
    g.fill();
    g.fillStyle = col;
    const fw = Math.max(12, w * Math.max(0, frac));
    roundRectPath(g, align === 'left' ? x : x + w - fw, y, fw, 12, 6);
    g.fill();
    text(g, label, x + w / 2, y + 6.5, '800 9px system-ui, sans-serif', '#fff', 'center');
  };

  const layout = () => {
    btns = [];
    if (d.phase === 'aim' || d.phase === 'fly') {
      if (d.turn !== 0 || d.phase !== 'aim') return;
      const w = d.weapon;
      btns.push({ x: 8, y: BAR + 6, w: 56, h: 54, label: '◀', sub: S.fuel(Math.round(d.tanks[0].fuel)), on: () => (holdDir = -1), off: d.tanks[0].fuel <= 0, hold: -1 });
      btns.push({
        x: 70,
        y: BAR + 6,
        w: 112,
        h: 54,
        label: S.weapons[w]!,
        sub: w === 'shell' ? '∞' : `×${d.ammo[w]}`,
        on: () => {
          const owned = WEAPONS.filter((x) => x === 'shell' || d.ammo[x] > 0);
          d.weapon = owned[(owned.indexOf(d.weapon) + 1) % owned.length]!;
          beep(snd(), 700, 30, 'triangle', 0.03);
        },
      });
      btns.push({ x: 188, y: BAR + 6, w: 104, h: 54, label: S.fire, main: true, on: () => shoot() });
      btns.push({ x: 298, y: BAR + 6, w: 54, h: 54, label: '▶', sub: '', on: () => (holdDir = 1), off: d.tanks[0].fuel <= 0, hold: 1 });
    } else if (d.phase === 'won') btns.push({ x: 70, y: 380, w: W - 140, h: 54, label: S.cont, main: true, on: () => (toShop(d), (focus = 0), save()) });
    else if (d.phase === 'shop') {
      (['heavy', 'triple', 'cluster', 'armor', 'fuel', 'repair'] as Item[]).forEach((it, i) => {
        const [name, desc] = S.items[it]!;
        const cost = priceOf(d, it);
        const owned = it === 'heavy' || it === 'triple' || it === 'cluster' ? ` · ${S.owned(d.ammo[it])}` : '';
        const off = d.coins < cost || (it === 'armor' && d.armor >= 3) || (it === 'fuel' && d.maxFuel >= 110) || (it === 'repair' && d.tanks[0].hp >= 100);
        btns.push({ x: 20, y: 122 + i * 66, w: W - 40, h: 58, label: `${name} · ${cost}${owned}`, sub: desc, off, on: () => buy(d, it) && (beep(snd(), 990, 80, 'triangle', 0.04), save()) });
      });
      btns.push({ x: 70, y: 532, w: W - 140, h: 50, label: S.next, main: true, on: () => (nextDuel(d), (aiT = 0), save(), ctx.onStage?.(d.duel + 1, d)) });
    } else if (d.phase === 'lost' || d.phase === 'done') btns.push({ x: 70, y: 380, w: W - 140, h: 54, label: S.finish, main: true, on: () => finish() });
    focus = Math.min(focus, Math.max(0, btns.length - 1));
  };

  const drawBtn = (g: CanvasRenderingContext2D, b: Btn, i: number) => {
    g.fillStyle = b.main ? '#dc2626' : b.off ? 'rgba(30,41,59,0.55)' : 'rgba(30,41,59,0.9)';
    roundRectPath(g, b.x, b.y, b.w, b.h, 12);
    g.fill();
    g.strokeStyle = kb && i === focus ? '#fff' : b.main ? '#fca5a5' : 'rgba(148,163,184,0.4)';
    g.lineWidth = kb && i === focus ? 3 : 1.5;
    g.stroke();
    const col = b.off ? '#64748b' : '#f8fafc';
    const big = b.y > BAR;
    if (b.sub !== undefined && b.sub !== '' && !big) {
      text(g, b.label, b.x + 14, b.y + 21, '800 14px system-ui, sans-serif', col, 'left', b.w - 28);
      text(g, b.sub, b.x + 14, b.y + 41, '600 11px system-ui, sans-serif', b.off ? '#475569' : '#cbd5e1', 'left', b.w - 28);
    } else if (b.sub && big) {
      text(g, b.label, b.x + b.w / 2, b.y + 20, '900 15px system-ui, sans-serif', col, 'center', b.w - 8);
      text(g, b.sub, b.x + b.w / 2, b.y + 40, '700 10px system-ui, sans-serif', '#cbd5e1', 'center', b.w - 6);
    } else text(g, b.label, b.x + b.w / 2, b.y + b.h / 2, '900 16px system-ui, sans-serif', col, 'center', b.w - 8);
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    layout();
    const th = theme();
    g.save();
    if (shake > 0 && !rm()) g.translate((Math.random() - 0.5) * shake * 6, (Math.random() - 0.5) * shake * 6);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, th.sky[0]!);
    sky.addColorStop(0.75, th.sky[1]!);
    g.fillStyle = sky;
    g.fillRect(-10, -10, W + 20, H + 20);
    if (d.duel >= 9) {
      for (let k = 0; k < 60; k++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(time + k)})`;
        g.fillRect((k * 73) % W, (k * 41) % 300, 1.5, 1.5);
      }
    }
    g.fillStyle = th.sun;
    g.globalAlpha = 0.9;
    g.beginPath();
    g.arc(290, 120, 26, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    // Far hills.
    g.fillStyle = th.hills;
    g.globalAlpha = 0.45;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) g.lineTo(x, 380 + Math.sin(x * 0.02 + d.duel) * 30 + Math.sin(x * 0.05) * 12);
    g.lineTo(W, H);
    g.fill();
    g.globalAlpha = 1;
    for (const c of clouds) {
      g.fillStyle = d.duel >= 9 ? 'rgba(148,163,184,0.25)' : 'rgba(255,255,255,0.8)';
      for (const [dx, dy, rr] of [[0, 0, 16], [16, -6, 20], [34, 0, 15]] as const) {
        g.beginPath();
        g.arc(c.x + dx * c.s, c.y + dy * c.s, rr * c.s, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Ground.
    const gr = g.createLinearGradient(0, 380, 0, H);
    gr.addColorStop(0, th.ground[0]!);
    gr.addColorStop(1, th.ground[1]!);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x < W; x++) g.lineTo(x, d.ground[x]!);
    g.lineTo(W, H);
    g.closePath();
    g.fill();
    g.strokeStyle = th.crust;
    g.lineWidth = 4;
    if (d.duel >= 9) {
      g.shadowColor = th.crust;
      g.shadowBlur = 8;
    }
    g.beginPath();
    for (let x = 0; x < W; x++) g.lineTo(x, d.ground[x]! + 1);
    g.stroke();
    g.shadowBlur = 0;
    tank(g, d.tanks[0], '#60a5fa', '#1e3a8a');
    tank(g, d.tanks[1], '#f87171', '#7f1d1d');
    // Aim guide.
    if (d.phase === 'aim' && d.turn === 0) {
      const t = d.tanks[0];
      const [mx, my] = muzzle(t);
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.setLineDash([3, 5]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(mx, my);
      g.lineTo(mx + Math.cos(t.angle) * (20 + t.power * 70), my + Math.sin(t.angle) * (20 + t.power * 70));
      g.stroke();
      g.setLineDash([]);
      text(g, `${Math.round((-t.angle * 180) / Math.PI)}° · ${Math.round(t.power * 100)}%`, t.x, t.y - 34, '800 11px system-ui, sans-serif', '#fff', 'center');
    }
    // Shells and trails.
    for (const s of d.shells) {
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.lineWidth = 1.5;
      g.beginPath();
      for (const [x, y] of s.trail) g.lineTo(x, y);
      g.stroke();
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(s.x, s.y, s.w === 'heavy' ? 4.5 : 3, 0, Math.PI * 2);
      g.fill();
    }
    for (const p of parts) {
      g.globalAlpha = Math.max(0, 1 - p.life / p.max);
      g.fillStyle = p.col;
      g.beginPath();
      g.arc(p.x, p.y, p.smoke ? p.s * (1 + p.life) : p.s, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
    for (const b of booms) {
      const k = b.life / 0.5;
      const fg = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * (0.6 + k));
      fg.addColorStop(0, `rgba(255,255,220,${1 - k})`);
      fg.addColorStop(0.4, `rgba(251,146,60,${0.9 * (1 - k)})`);
      fg.addColorStop(1, 'rgba(239,68,68,0)');
      g.fillStyle = fg;
      g.beginPath();
      g.arc(b.x, b.y, b.r * (0.6 + k), 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    for (const f of floats) {
      g.globalAlpha = Math.max(0, 1 - f.life);
      g.font = '900 16px system-ui, sans-serif';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.textAlign = 'center';
      g.strokeText(f.text, f.x, f.y - f.life * 30);
      text(g, f.text, f.x, f.y - f.life * 30, '900 16px system-ui, sans-serif', f.col, 'center');
    }
    g.globalAlpha = 1;
    g.restore();
    // HUD.
    g.fillStyle = 'rgba(15,23,42,0.75)';
    g.fillRect(0, 0, W, 60);
    text(g, S.rivals[d.duel]!, W - 12, 16, '800 13px system-ui, sans-serif', '#fca5a5', 'right', 140);
    hpBar(g, 12, 28, 130, d.tanks[0].hp / 100, '#3b82f6', `${d.tanks[0].hp}`, 'left');
    hpBar(g, W - 142, 28, 130, d.tanks[1].hp / enemyMax(d), '#ef4444', `${d.tanks[1].hp}`, 'right');
    text(g, `${S.duel(d.duel + 1)} · ${S.lands[Math.min(3, Math.floor(d.duel / 3))]}`, 12, 16, '800 12px system-ui, sans-serif', '#bfdbfe', 'left', 170);
    text(g, S.wind(d.wind), W / 2, 50, '800 11px system-ui, sans-serif', '#f8fafc', 'center');
    // Wind arrow.
    g.strokeStyle = '#f8fafc';
    g.lineWidth = 2;
    const wl = Math.min(40, Math.abs(d.wind) * 0.6);
    if (wl > 2) {
      const sx = W / 2 - (Math.sign(d.wind) * wl) / 2;
      const ex = W / 2 + (Math.sign(d.wind) * wl) / 2;
      g.beginPath();
      g.moveTo(sx, 36);
      g.lineTo(ex, 36);
      g.lineTo(ex - Math.sign(d.wind) * 5, 32);
      g.moveTo(ex, 36);
      g.lineTo(ex - Math.sign(d.wind) * 5, 40);
      g.stroke();
    }
    if (d.phase === 'aim' || d.phase === 'fly') {
      g.fillStyle = 'rgba(15,23,42,0.65)';
      g.fillRect(0, BAR, W, H - BAR);
      if (d.turn === 1 || d.phase === 'fly') text(g, d.turn === 1 ? S.theirTurn(S.rivals[d.duel]!) : '', W / 2, BAR + 33, '800 14px system-ui, sans-serif', '#fca5a5', 'center');
      if (d.duel === 0 && d.shots === 0 && d.turn === 0 && d.phase === 'aim') {
        g.fillStyle = 'rgba(15,23,42,0.75)';
        roundRectPath(g, 16, 72, W - 32, 34, 10);
        g.fill();
        text(g, S.hint, W / 2, 89, '700 11px system-ui, sans-serif', '#f8fafc', 'center', W - 44);
      }
    } else {
      g.fillStyle = 'rgba(2,6,23,0.8)';
      g.fillRect(0, 0, W, H);
      if (d.phase === 'shop') {
        text(g, S.armoury, W / 2, 62, '900 22px system-ui, sans-serif', '#fca5a5', 'center');
        text(g, `${S.coins(d.coins)} · ${d.tanks[0].hp}/100`, W / 2, 94, '700 13px system-ui, sans-serif', '#fde68a', 'center');
      } else {
        const title = d.phase === 'won' ? S.won : d.phase === 'done' ? S.done : S.lost;
        text(g, title, W / 2, 290, '900 26px system-ui, sans-serif', d.phase === 'lost' ? '#fca5a5' : '#fde047', 'center', W - 30);
        if (d.phase === 'won') text(g, S.prize(60 + d.duel * 12 + Math.round(d.tanks[0].hp / 2)), W / 2, 326, '700 14px system-ui, sans-serif', '#fde68a', 'center');
      }
    }
    btns.forEach((b, i) => drawBtn(g, b, i));
  };

  const shoot = () => {
    if (d.phase !== 'aim' || d.turn !== 0) return;
    if (fire(d)) {
      beep(snd(), 120, 180, 'square', 0.05);
      haptic(ctx.settings.vibration, 20);
      shake = 0.4;
      save();
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), null);
    if (d.phase === 'done') ctx.onStage?.(1);
    ctx.onShareText?.(S.share(d.duel + 1, d.score, d.phase === 'done'));
    loop.stop();
    render();
    ctx.onGameOver(d.score);
  };

  const update = (dt: number) => {
    time += dt;
    shake = Math.max(0, shake - dt * 3);
    for (const c of clouds) {
      c.x += (d.wind * 0.25 + 4) * dt;
      if (c.x > W + 40) c.x = -80;
      if (c.x < -90) c.x = W + 30;
    }
    for (const b of booms) b.life += dt;
    booms = booms.filter((b) => b.life < 0.5);
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.smoke) p.vy += 400 * dt;
    }
    parts = parts.filter((p) => p.life < p.max);
    for (const f of floats) f.life += dt * 0.9;
    floats = floats.filter((f) => f.life < 1);
    if (d.phase === 'aim' && d.turn === 0) {
      const t = d.tanks[0];
      if (held.has('left')) t.angle = Math.max(-Math.PI + 0.05, t.angle - dt * 0.8);
      if (held.has('right')) t.angle = Math.min(-0.05, t.angle + dt * 0.8);
      if (held.has('up')) t.power = Math.min(1, t.power + dt * 0.4);
      if (held.has('down')) t.power = Math.max(0.1, t.power - dt * 0.4);
      if (holdDir && drive(d, holdDir, 50 * dt)) {
        if (Math.random() < 0.2) beep(snd(), 80, 30, 'square', 0.015);
      }
    }
    if (d.phase === 'aim' && d.turn === 1) {
      aiT += dt;
      const t = d.tanks[1];
      if (!aiTo && aiT > 0.7) {
        aiFrom = { a: t.angle, p: t.power };
        aiAim(d);
        aiTo = { a: t.angle, p: t.power };
        t.angle = aiFrom.a;
        t.power = aiFrom.p;
        aiT = 0;
      } else if (aiTo && aiFrom) {
        const k = Math.min(1, aiT / 0.7);
        t.angle = aiFrom.a + (aiTo.a - aiFrom.a) * k;
        t.power = aiFrom.p + (aiTo.p - aiFrom.p) * k;
        if (k >= 1) {
          aiTo = null;
          aiFrom = null;
          aiT = 0;
          fire(d);
          beep(snd(), 110, 180, 'square', 0.05);
        }
      }
    }
    if (d.phase === 'fly') {
      const before = d.phase;
      handle(step(d, dt));
      if (before === 'fly' && d.phase !== 'fly') {
        aiT = 0;
        if (d.phase === 'won' || d.phase === 'done') {
          for (let k = 0; k < 4; k++) beep(snd(), 523 + k * 131, 150, 'triangle', 0.05);
          focus = 0;
        } else if (d.phase === 'lost') beep(snd(), 110, 600, 'sawtooth', 0.06);
        save();
      }
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    const saved = restored.has(k) ? null : readJSON<Duel | null>(k, null);
    restored.add(k);
    if (saved && Array.isArray(saved.ground) && saved.ground.length === W && saved.phase !== 'lost' && saved.phase !== 'done') {
      d = saved;
      d.shells = [];
      if (d.phase === 'fly') d.phase = 'aim';
      if (d.ammo.shell == null) d.ammo.shell = 99;
      ctx.onContinue?.(d.duel + 1);
    } else {
      const snap = ctx.stage?.().data as Duel | null | undefined;
      // Back at the start of a duel: the same coins and kit, with the tank repaired.
      if (snap && Array.isArray(snap.ground) && snap.ground.length === W && snap.phase === 'aim') {
        d = snap;
        d.tanks[0].hp = 100;
      } else d = createDuel(Date.now(), diff());
      writeJSON(k, null);
    }
    booms = [];
    parts = [];
    floats = [];
    aiT = 0;
    aiTo = null;
    aiFrom = null;
    holdDir = 0;
    ended = false;
    lastStatus = '';
    clouds = Array.from({ length: 5 }, (_, i) => ({ x: i * 80, y: 90 + (i % 3) * 30, s: 0.7 + (i % 2) * 0.5 }));
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __cannon: () => d });

  const hit = (x: number, y: number) => btns.findIndex((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      holdDir = 0;
      drag = null;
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
        if (a.phase === 'up') {
          holdDir = 0;
          drag = null;
          return;
        }
        if (a.phase === 'down') {
          const i = hit(a.x, a.y);
          if (i >= 0) {
            if (!btns[i]!.off) btns[i]!.on();
            return;
          }
          if (d.phase === 'aim' && d.turn === 0) drag = { x: a.x, y: a.y };
        } else if (a.phase === 'move' && drag && d.phase === 'aim' && d.turn === 0) {
          const dx = drag.x - a.x;
          const dy = drag.y - a.y;
          const len = Math.hypot(dx, dy);
          if (len < 8) return;
          const t = d.tanks[0];
          // Pull back like a slingshot: the shot goes the other way. Only upward angles.
          let ang = Math.atan2(dy, dx);
          if (ang > 0) ang = dx >= 0 ? -0.05 : -Math.PI + 0.05;
          t.angle = Math.max(-Math.PI + 0.05, Math.min(-0.05, ang));
          t.power = Math.max(0.1, Math.min(1, len / 160));
        }
        return;
      }
      if (d.phase !== 'aim' && d.phase !== 'fly') {
        if (a.type === 'direction' && a.pressed) {
          kb = true;
          focus = (focus + (a.dir === 'up' || a.dir === 'left' ? btns.length - 1 : 1)) % Math.max(1, btns.length);
        } else if (a.type === 'primary') {
          const b = btns[focus];
          if (b && !b.off) b.on();
        }
        return;
      }
      if (a.type === 'direction') {
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
      } else if (a.type === 'primary') shoot();
      else if (a.type === 'key' && d.phase === 'aim' && d.turn === 0) {
        const owned = WEAPONS.filter((x) => x === 'shell' || d.ammo[x] > 0);
        d.weapon = owned[(owned.indexOf(d.weapon) + (a.key === 'e' ? 1 : owned.length - 1)) % owned.length]!;
      } else if (a.type === 'digit' && d.phase === 'aim' && d.turn === 0 && (a.value === 1 || a.value === 2)) {
        drive(d, a.value === 1 ? -1 : 1, 6);
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}

