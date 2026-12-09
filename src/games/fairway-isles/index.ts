import type { Direction, Game, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BALL,
  createRound,
  CUP,
  HOLES,
  nextHole,
  parSoFar,
  resultName,
  score,
  shoot,
  slideX,
  step,
  total,
  type Hole,
  type Round,
} from './logic';

export const W = 360;
export const H = 640;
const TOP = 54;
const SAVE = 'fairway-isles:save';
// Ground outside, fairway light, fairway dark, rail, accent per course.
const THEME = [
  ['#2f5d2a', '#6fbf4a', '#5eae3d', '#8b5a2b', '#fde047'],
  ['#e9cf94', '#5cc08a', '#4daf7a', '#d6d3d1', '#38bdf8'],
  ['#14102a', '#3b8f7a', '#2f7d6a', '#6d28d9', '#e879f9'],
];

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 3, 374761393) ^ Math.imul(b + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export default function createFairwayIsles(ctx: GameContext): Game {
  let S = pickStrings(STRINGS, ctx.locale());
  let r: Round = createRound();
  let restored = false;
  let aim: { x: number; y: number } | null = null;
  let from = { x: 0, y: 0 };
  let kAng = -Math.PI / 2;
  let kPow = 0.5;
  let keyboard = false;
  const held = new Set<Direction>();
  let time = 0;
  let toast = { text: '', t: 0 };
  let trail: { x: number; y: number }[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let sunkT = 0;
  let card = false;
  let endT = -1;
  let ended = false;
  let lastStatus = '';
  let bg: HTMLCanvasElement | null = null;
  let bgFor = -1;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const say = (text: string, t = 2) => (toast = { text, t });
  const save = () => writeJSON(SAVE, r.phase === 'done' ? null : r);
  const course = () => Math.floor(r.hole / 6);
  const diff = () => S.vsPar(total(r) - parSoFar(r));
  const status = () => {
    ctx.onScore(score(r));
    const st = S.status(r.hole + 1, diff());
    if (st !== lastStatus) {
      lastStatus = st;
      ctx.onStatus?.(st);
    }
  };
  const burst = (x: number, y: number, col: string, n: number, sp = 120) => {
    for (let k = 0; k < (rm() ? 3 : n); k++) {
      const a = Math.random() * Math.PI * 2;
      const v = sp * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, col });
    }
  };

  // The static course: ground, fairway with mown stripes, rails, walls, sand and slopes.
  const paint = (h: Hole) => {
    const c = document.createElement('canvas');
    c.width = W * 2;
    c.height = (H - TOP) * 2;
    const g = c.getContext('2d');
    if (!g) return c;
    g.scale(2, 2);
    const [ground, light, dark, rail] = THEME[course()]!;
    g.fillStyle = ground!;
    g.fillRect(0, 0, W, H);
    for (let k = 0; k < 260; k++) {
      const x = hash(k, 1) * W;
      const y = hash(k, 2) * (H - TOP);
      const cs = course();
      g.fillStyle = cs === 0 ? (k % 7 ? 'rgba(20,60,20,0.5)' : ['#f472b6', '#fde047', '#f8fafc'][k % 3]!) : cs === 1 ? 'rgba(160,120,60,0.35)' : k % 9 ? 'rgba(80,60,140,0.35)' : '#e879f9';
      g.beginPath();
      g.arc(x, y, cs === 0 && k % 7 ? 4 + hash(k, 3) * 6 : 1.5 + hash(k, 4) * 2, 0, Math.PI * 2);
      g.fill();
    }
    const path = () => {
      g.beginPath();
      for (let i = 0; i < h.poly.length; i += 2) g.lineTo(h.poly[i]!, h.poly[i + 1]!);
      g.closePath();
    };
    g.save();
    g.translate(4, 7);
    path();
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fill();
    g.restore();
    path();
    g.fillStyle = light!;
    g.fill();
    g.save();
    path();
    g.clip();
    g.fillStyle = dark!;
    for (let y = 0; y < H; y += 40) g.fillRect(0, y, W, 20);
    const gl = g.createRadialGradient(h.cup[0], h.cup[1], 10, h.cup[0], h.cup[1], 160);
    gl.addColorStop(0, 'rgba(255,255,255,0.18)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl;
    g.fillRect(0, 0, W, H);
    for (const [x, y, rr, push] of h.hills ?? []) {
      const hg = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 2, x, y, rr);
      hg.addColorStop(0, push > 0 ? 'rgba(255,255,220,0.35)' : 'rgba(0,30,10,0.35)');
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = hg;
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = push > 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)';
      g.lineWidth = 1;
      for (const f of [0.35, 0.65, 0.95]) {
        g.beginPath();
        g.arc(x, y, rr * f, 0, Math.PI * 2);
        g.stroke();
      }
    }
    for (const [x, y, rr] of h.sand ?? []) {
      g.fillStyle = '#e8d29a';
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#c9ad6a';
      g.lineWidth = 3;
      g.stroke();
      for (let k = 0; k < 30; k++) {
        g.fillStyle = 'rgba(150,110,50,0.35)';
        const a = hash(k, x) * Math.PI * 2;
        const d = hash(k, y) * rr * 0.9;
        g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.5, 1.5);
      }
    }
    g.restore();
    path();
    g.strokeStyle = rail!;
    g.lineWidth = 8;
    g.lineJoin = 'round';
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.3)';
    g.lineWidth = 2;
    g.stroke();
    for (const [x, y, w, hh] of h.walls ?? []) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(x + 3, y + 5, w, hh);
      g.fillStyle = rail!;
      g.fillRect(x, y, w, hh);
      g.fillStyle = 'rgba(255,255,255,0.25)';
      g.fillRect(x, y, w, 4);
    }
    // Tee mat.
    g.fillStyle = 'rgba(255,255,255,0.25)';
    roundRectPath(g, h.tee[0] - 16, h.tee[1] - 10, 32, 20, 5);
    g.fill();
    return c;
  };

  const update = (dt: number) => {
    time += dt;
    toast.t = Math.max(0, toast.t - dt);
    for (const p of parts) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    parts = parts.filter((p) => p.life < 0.7);
    if (held.has('left')) kAng -= dt * 1.6;
    if (held.has('right')) kAng += dt * 1.6;
    if (held.has('up')) kPow = Math.min(1, kPow + dt * 0.7);
    if (held.has('down')) kPow = Math.max(0.05, kPow - dt * 0.7);
    const before = r.phase;
    const ev = step(r, dt);
    if (r.phase === 'roll' && (trail.length === 0 || Math.hypot(trail.at(-1)!.x - r.ball.x, trail.at(-1)!.y - r.ball.y) > 6)) {
      trail.push({ x: r.ball.x, y: r.ball.y });
      if (trail.length > 24) trail.shift();
    }
    if (ev === 'wall') beep(snd(), 260, 40, 'square', 0.02);
    else if (ev === 'bump') {
      beep(snd(), 900, 70, 'triangle', 0.04);
      burst(r.ball.x, r.ball.y, THEME[course()]![4]!, 10, 90);
      haptic(ctx.settings.vibration, 15);
    } else if (ev === 'lip') beep(snd(), 520, 60, 'sine', 0.03);
    else if (ev === 'water') {
      say(S.splash);
      burst(r.last[0], r.last[1], '#7dd3fc', 16);
      beep(snd(), 140, 300, 'sine', 0.05);
      trail = [];
      save();
    } else if (ev === 'stop') {
      trail = [];
      save();
    }
    if (before === 'roll' && r.phase === 'sunk') {
      const h = HOLES[r.hole]!;
      const res = resultName(h.par, r.cards.at(-1)!);
      say(S.result[res]!, 2.6);
      sunkT = 0;
      trail = [];
      burst(h.cup[0], h.cup[1], res === 'ace' || res === 'eagle' ? '#fde047' : '#f8fafc', res === 'ace' ? 60 : 24, 160);
      beep(snd(), 660, 90, 'triangle');
      beep(snd(), res === 'over' || res === 'double' ? 440 : 990, 260, 'triangle');
      if (res === 'ace') beep(snd(), 1318, 500, 'triangle');
      haptic(ctx.settings.vibration, [20, 30, 40]);
      save();
    }
    if (r.phase === 'sunk') {
      sunkT += dt;
      if (sunkT > 1.6) card = true;
    }
    status();
    if (endT >= 0) {
      endT += dt;
      if (endT > 1.5 && !ended) {
        ended = true;
        writeJSON(SAVE, null);
        loop.stop();
        render();
        ctx.onGameOver(score(r));
      }
    }
  };

  const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    g.font = font;
    g.fillStyle = col;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y, max);
  };

  const shot = () => {
    if (aim) {
      const dx = from.x - aim.x;
      const dy = from.y - aim.y;
      return { a: Math.atan2(dy, dx), p: Math.min(1, Math.hypot(dx, dy) / 130) };
    }
    return { a: kAng, p: kPow };
  };

  const render = () => {
    const g = prepareContext(ctx.canvas, W, H);
    if (!g) return;
    const h = HOLES[r.hole]!;
    if (bgFor !== r.hole || !bg) {
      bg = paint(h);
      bgFor = r.hole;
    }
    const [ground, , , rail, accent] = THEME[course()]!;
    g.fillStyle = ground!;
    g.fillRect(0, 0, W, H);
    g.drawImage(bg, 0, TOP, W, H - TOP);
    g.save();
    g.translate(0, TOP);
    // Water.
    for (const [x, y, w, hh] of h.water ?? []) {
      const wg = g.createLinearGradient(0, y, 0, y + hh);
      wg.addColorStop(0, '#38bdf8');
      wg.addColorStop(1, '#0369a1');
      g.fillStyle = wg;
      g.fillRect(x, y, w, hh);
      g.strokeStyle = 'rgba(255,255,255,0.35)';
      g.lineWidth = 1.2;
      for (let k = 0; k < 4; k++) {
        const yy = y + ((k + 0.5) * hh) / 4;
        g.beginPath();
        for (let xx = x + 4; xx < x + w - 4; xx += 6) g.lineTo(xx, yy + (rm() ? 0 : Math.sin(xx * 0.15 + time * 2 + k) * 2));
        g.stroke();
      }
    }
    // Bumpers.
    for (const [x, y, rr] of h.bump ?? []) {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.arc(x + 3, y + 5, rr, 0, Math.PI * 2);
      g.fill();
      const bgr = g.createRadialGradient(x - rr * 0.3, y - rr * 0.3, 1, x, y, rr);
      bgr.addColorStop(0, '#fff');
      bgr.addColorStop(0.4, accent!);
      bgr.addColorStop(1, rail!);
      g.fillStyle = bgr;
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      g.fill();
    }
    // Windmills and sliders.
    for (const [x, y, len, sp] of h.mills ?? []) {
      const a = r.t * sp;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(-len + 3, -3, len * 2, 10);
      g.fillStyle = '#b45309';
      g.fillRect(-len, -5, len * 2, 10);
      g.fillStyle = '#fbbf24';
      g.fillRect(-len, -5, len * 2, 3);
      g.restore();
      g.fillStyle = '#44403c';
      g.beginPath();
      g.arc(x, y, 8, 0, Math.PI * 2);
      g.fill();
    }
    for (const sl of h.slides ?? []) {
      const x = slideX(sl, r.t);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(x + 3, sl[2] + 5, sl[3], sl[4]);
      g.fillStyle = accent!;
      g.fillRect(x, sl[2], sl[3], sl[4]);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(x, sl[2], sl[3], 4);
    }
    // Cup and flag.
    const [cx, cy] = h.cup;
    g.fillStyle = '#0f172a';
    g.beginPath();
    g.arc(cx, cy, CUP, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.6)';
    g.lineWidth = 1.5;
    g.stroke();
    if (r.phase !== 'sunk') {
      g.strokeStyle = '#e2e8f0';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx, cy - 44);
      g.stroke();
      g.fillStyle = '#ef4444';
      g.beginPath();
      g.moveTo(cx, cy - 44);
      const wv = rm() ? 0 : Math.sin(time * 5) * 3;
      g.quadraticCurveTo(cx + 12, cy - 40 + wv, cx + 24, cy - 37 + wv);
      g.lineTo(cx, cy - 30);
      g.fill();
    }
    // Aim guide.
    if (r.phase === 'aim' && ((aim && shot().p > 0.06) || keyboard)) {
      const { a, p } = shot();
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.setLineDash([4, 6]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(r.ball.x, r.ball.y);
      g.lineTo(r.ball.x + Math.cos(a) * (40 + p * 140), r.ball.y + Math.sin(a) * (40 + p * 140));
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = `hsl(${120 - p * 120}, 90%, 55%)`;
      g.lineWidth = 5;
      g.beginPath();
      g.arc(r.ball.x, r.ball.y, 20, a - p * Math.PI, a + p * Math.PI);
      g.stroke();
    }
    // Ball.
    for (let i = 0; i < trail.length; i++) {
      g.fillStyle = `rgba(255,255,255,${(i / trail.length) * 0.35})`;
      g.beginPath();
      g.arc(trail[i]!.x, trail[i]!.y, BALL * (i / trail.length), 0, Math.PI * 2);
      g.fill();
    }
    const sinking = r.phase === 'sunk' ? Math.max(0, 1 - sunkT * 3) : 1;
    if (sinking > 0) {
      const b = r.ball;
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.arc(b.x + 2.5, b.y + 3.5, BALL * sinking, 0, Math.PI * 2);
      g.fill();
      const bgr = g.createRadialGradient(b.x - 2, b.y - 2, 0.5, b.x, b.y, BALL);
      bgr.addColorStop(0, '#fff');
      bgr.addColorStop(1, '#cbd5e1');
      g.fillStyle = bgr;
      g.beginPath();
      g.arc(b.x, b.y, BALL * sinking, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      g.globalAlpha = 1 - p.life / 0.7;
      g.fillStyle = p.col;
      g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (course() === 2) {
      // Cave darkness around the edges.
      const dg = g.createRadialGradient(W / 2, (H - TOP) / 2, 160, W / 2, (H - TOP) / 2, 420);
      dg.addColorStop(0, 'rgba(10,5,30,0)');
      dg.addColorStop(1, 'rgba(10,5,30,0.7)');
      g.fillStyle = dg;
      g.fillRect(0, 0, W, H);
    }
    g.restore();
    // HUD.
    g.fillStyle = 'rgba(15,23,42,0.88)';
    g.fillRect(0, 0, W, TOP);
    text(g, S.hole(r.hole + 1, h.par), 12, 18, '800 14px system-ui, sans-serif', '#f8fafc');
    text(g, S.courses[course()]!, 12, 38, '600 11px system-ui, sans-serif', '#94a3b8');
    text(g, S.strokes(r.strokes), W - 12, 18, '800 14px system-ui, sans-serif', '#fde047', 'right');
    text(g, S.total(total(r), diff()), W - 12, 38, '600 11px system-ui, sans-serif', '#cbd5e1', 'right');
    if (r.hole === 0 && r.strokes === 0 && r.phase === 'aim' && !aim) text(g, S.hint, W / 2, H - 24, '700 12.5px system-ui, sans-serif', '#f8fafc', 'center', W - 20);
    if (toast.t > 0) {
      g.globalAlpha = Math.min(1, toast.t * 2);
      g.font = '900 24px system-ui, sans-serif';
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.textAlign = 'center';
      g.strokeText(toast.text, W / 2, 110);
      text(g, toast.text, W / 2, 110, '900 24px system-ui, sans-serif', '#fef08a', 'center', W - 20);
      g.globalAlpha = 1;
    }
    if (card) drawCard(g);
  };

  const drawCard = (g: CanvasRenderingContext2D) => {
    g.fillStyle = 'rgba(2,6,23,0.88)';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#f8fafc';
    roundRectPath(g, 16, 70, W - 32, 420, 16);
    g.fill();
    text(g, S.card, W / 2, 98, '900 18px system-ui, sans-serif', '#0f172a', 'center');
    for (let c = 0; c < 3; c++) {
      const y0 = 124 + c * 116;
      text(g, S.courses[c]!, 30, y0, '800 12px system-ui, sans-serif', '#334155');
      for (let i = 0; i < 6; i++) {
        const hi = c * 6 + i;
        const x = 30 + i * 50;
        const s = r.cards[hi];
        const par = HOLES[hi]!.par;
        g.fillStyle = hi === r.hole ? '#fef3c7' : '#e2e8f0';
        roundRectPath(g, x, y0 + 12, 44, 70, 8);
        g.fill();
        text(g, String(hi + 1), x + 22, y0 + 24, '700 10px system-ui, sans-serif', '#64748b', 'center');
        text(g, `P${par}`, x + 22, y0 + 38, '600 9px system-ui, sans-serif', '#94a3b8', 'center');
        if (s !== undefined) {
          const col = s < par ? '#16a34a' : s === par ? '#0f172a' : '#dc2626';
          if (s < par) {
            g.strokeStyle = col;
            g.lineWidth = 1.5;
            g.beginPath();
            g.arc(x + 22, y0 + 62, 11, 0, Math.PI * 2);
            g.stroke();
          }
          text(g, String(s), x + 22, y0 + 62, '900 16px system-ui, sans-serif', col, 'center');
        }
      }
    }
    text(g, S.total(total(r), diff()), W / 2, 470, '900 16px system-ui, sans-serif', '#0f172a', 'center');
    g.fillStyle = '#16a34a';
    roundRectPath(g, 40, 516, W - 80, 56, 14);
    g.fill();
    text(g, r.hole >= HOLES.length - 1 ? S.finish : S.next, W / 2, 545, '900 16px system-ui, sans-serif', '#fff', 'center');
  };

  const advance = () => {
    if (!card) return;
    card = false;
    if (r.hole >= HOLES.length - 1) {
      nextHole(r);
      endT = 0;
      ctx.onShareText?.(S.share(total(r), diff(), score(r)));
      return;
    }
    nextHole(r);
    parts = [];
    say(S.hole(r.hole + 1, HOLES[r.hole]!.par), 1.6);
    if (r.hole % 6 === 0) say(S.courses[course()]!, 2.2);
    save();
  };

  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const saved = restored ? null : readJSON<Round | null>(SAVE, null);
    restored = true;
    if (saved && saved.phase !== 'done' && Array.isArray(saved.cards) && HOLES[saved.hole]) {
      r = saved;
      if (r.phase === 'roll') r.phase = 'aim';
      r.ball.vx = 0;
      r.ball.vy = 0;
    } else {
      r = createRound();
      writeJSON(SAVE, null);
    }
    card = r.phase === 'sunk';
    aim = null;
    trail = [];
    parts = [];
    endT = -1;
    ended = false;
    lastStatus = '';
    bgFor = -1;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __golf: () => r });

  const fire = (a: number, p: number) => {
    if (shoot(r, a, p)) {
      beep(snd(), 300 + p * 300, 60, 'triangle', 0.05);
      haptic(ctx.settings.vibration, 10);
      trail = [];
    }
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      held.clear();
      aim = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || endT >= 0) return;
      if (card) {
        if ((a.type === 'pointer' && a.phase === 'up') || a.type === 'primary') advance();
        return;
      }
      if (a.type === 'pointer') {
        keyboard = false;
        if (r.phase !== 'aim') return;
        if (a.phase === 'down') {
          from = { x: a.x, y: a.y };
          aim = { x: a.x, y: a.y };
        }
        else if (a.phase === 'move' && aim) aim = { x: a.x, y: a.y };
        else if (a.phase === 'up' && aim) {
          const { a: ang, p } = shot();
          aim = null;
          if (p > 0.06) fire(ang, p);
        }
      } else if (a.type === 'direction') {
        keyboard = true;
        if (a.pressed) held.add(a.dir);
        else held.delete(a.dir);
      } else if (a.type === 'primary' && r.phase === 'aim') {
        keyboard = true;
        fire(kAng, kPow);
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
