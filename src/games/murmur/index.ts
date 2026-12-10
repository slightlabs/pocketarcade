import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { LEGS, makeLeg, newCareer, newFlight, progress, score, settle, step, STRIKE_R, type Career, type Flight } from './logic';

export const W = 360;
export const H = 640;
/** Ground palettes per leg: field colours a, b, c and the hedge colour. */
const LAND = [
  ['#3f6212', '#4d7c0f', '#365314', '#1a2e05'],
  ['#a16207', '#ca8a04', '#4d7c0f', '#3f2a05'],
  ['#3f6212', '#65a30d', '#4d7c0f', '#1a2e05'],
  ['#4d7c0f', '#15803d', '#713f12', '#14532d'],
  ['#57534e', '#65a30d', '#78716c', '#292524'],
  ['#78350f', '#a16207', '#57534e', '#292524'],
  ['#57534e', '#78716c', '#4d7c0f', '#1c1917'],
  ['#14532d', '#166534', '#3f6212', '#052e16'],
  ['#475569', '#64748b', '#365314', '#0f172a'],
  ['#334155', '#475569', '#e2e8f0', '#0f172a'],
  ['#cbd5e1', '#e2e8f0', '#64748b', '#334155'],
  ['#9a3412', '#c2410c', '#78350f', '#431407'],
];

type Screen = 'map' | 'fly';

export default function createMurmur(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `murmur:career:${diff()}`;
  let c: Career = newCareer();
  let f: Flight | null = null;
  let screen: Screen = 'map';
  let done = false; // result overlay
  let resultLeg = 0;
  let time = 0;
  let touching = false;
  const held = { left: false, right: false, up: false, down: false };
  let puffs: { x: number; y: number; t: number }[] = [];
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  const restored = new Set<string>();
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(key(), c);
  };
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(c.leg + 1, f ? f.birds.length : c.birds);
    if (s !== lastStatus) {
      lastStatus = s;
      ctx.onStatus?.(s);
    }
  };
  const text = (t: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left', max?: number) => {
    t.font = font;
    t.fillStyle = col;
    t.textAlign = align;
    t.textBaseline = 'middle';
    t.fillText(s, x, y, max);
  };
  const button = (t: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string, col: string, on: () => void, off = false) => {
    t.globalAlpha = off ? 0.35 : 1;
    t.fillStyle = col;
    roundRectPath(t, x, y, w, h, 10);
    t.fill();
    if (kb && hits.length === focus) {
      t.strokeStyle = '#fff';
      t.lineWidth = 3;
      t.stroke();
    }
    text(t, label, x + w / 2, y + h / 2 + 1, '800 13px system-ui, sans-serif', '#fff', 'center', w - 6);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };
  /** A cheap hash for stable field patterns. */
  const hash = (a: number, b: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const ground = (t: CanvasRenderingContext2D, leg: number, cam: number) => {
    const [a, b, cc, hedge] = LAND[leg]!;
    const FIELD = 80;
    t.fillStyle = hedge!;
    t.fillRect(0, 0, W, H);
    const j0 = Math.floor(cam / FIELD);
    for (let j = j0; j < j0 + H / FIELD + 2; j++)
      for (let i = 0; i < 5; i++) {
        const h = hash(i, j);
        const x = i * 76 - 10 + (hash(j, 3) - 0.5) * 20;
        const y = j * FIELD - cam;
        t.fillStyle = h < 0.4 ? a! : h < 0.75 ? b! : cc!;
        t.fillRect(x + 2, y + 2, 72, FIELD - 4);
        // Furrows.
        t.fillStyle = 'rgba(0,0,0,0.08)';
        for (let k = 6; k < FIELD - 4; k += 8) t.fillRect(x + 4, y + k, 68, 2);
      }
    // A river wanders across every so often.
    t.strokeStyle = 'rgba(56,189,248,0.75)';
    t.lineWidth = 14;
    t.beginPath();
    for (let y = -20; y < H + 20; y += 20) {
      const wy = y + cam;
      const x = W / 2 + Math.sin(wy / 260) * 120 + Math.sin(wy / 90) * 20;
      if (y === -20) t.moveTo(x, y);
      else t.lineTo(x, y);
    }
    t.stroke();
  };

  const bird = (t: CanvasRenderingContext2D, x: number, y: number, vx: number, vy: number, ph: number, col: string, size: number) => {
    const a = Math.atan2(vy, vx);
    const flap = rm() ? 0.5 : (Math.sin(ph) + 1) / 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const px = -sa;
    const py = ca;
    t.fillStyle = col;
    t.beginPath();
    t.moveTo(x + ca * size, y + sa * size);
    t.lineTo(x - ca * size * 0.4 + px * size * (0.6 + flap * 0.8), y - sa * size * 0.4 + py * size * (0.6 + flap * 0.8));
    t.lineTo(x - ca * size * 0.5, y - sa * size * 0.5);
    t.lineTo(x - ca * size * 0.4 - px * size * (0.6 + flap * 0.8), y - sa * size * 0.4 - py * size * (0.6 + flap * 0.8));
    t.closePath();
    t.fill();
  };

  const renderFly = (t: CanvasRenderingContext2D, fl: Flight) => {
    const cam = fl.cam;
    const sy = (y: number) => y - cam;
    ground(t, fl.leg.n, cam);
    // Storm bands darken the land.
    for (const st of fl.leg.storms) {
      const y0 = sy(st.y0);
      const y1 = sy(st.y1);
      if (y1 < 0 || y0 > H) continue;
      const g = t.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, 'rgba(15,23,42,0)');
      g.addColorStop(0.2, 'rgba(15,23,42,0.55)');
      g.addColorStop(0.8, 'rgba(15,23,42,0.55)');
      g.addColorStop(1, 'rgba(15,23,42,0)');
      t.fillStyle = g;
      t.fillRect(0, y0, W, y1 - y0);
      if (!rm()) {
        t.strokeStyle = 'rgba(186,230,253,0.3)';
        t.lineWidth = 1;
        t.beginPath();
        for (let k = 0; k < 30; k++) {
          const x = (k * 71 + time * st.wind * 2 + 1000) % W;
          const y = Math.max(y0, 0) + ((k * 53 + time * 300) % Math.max(1, Math.min(y1, H) - Math.max(y0, 0)));
          t.moveTo(x, y);
          t.lineTo(x + st.wind * 0.08, y + 9);
        }
        t.stroke();
      }
    }
    // Obstacles, with pylon wires between neighbours.
    t.strokeStyle = 'rgba(30,41,59,0.8)';
    t.lineWidth = 1;
    for (let i = 1; i < fl.leg.rocks.length; i++) {
      const p = fl.leg.rocks[i - 1]!;
      const q = fl.leg.rocks[i]!;
      if (p.kind === 1 && q.kind === 1 && Math.abs(p.y - q.y) < 20 && q.x - p.x < 40 && sy(q.y) > -20 && sy(q.y) < H + 20) {
        t.beginPath();
        t.moveTo(p.x, sy(p.y) - 4);
        t.lineTo(q.x, sy(q.y) - 4);
        t.stroke();
      }
    }
    for (const r of fl.leg.rocks) {
      const y = sy(r.y);
      if (y < -40 || y > H + 40) continue;
      t.fillStyle = 'rgba(0,0,0,0.25)';
      t.beginPath();
      t.ellipse(r.x + 6, y + 6, r.r, r.r * 0.8, 0, 0, Math.PI * 2);
      t.fill();
      if (r.kind === 0) {
        t.fillStyle = '#14532d';
        t.beginPath();
        t.arc(r.x, y, r.r, 0, Math.PI * 2);
        t.fill();
        t.fillStyle = '#22c55e';
        t.beginPath();
        t.arc(r.x - r.r * 0.25, y - r.r * 0.25, r.r * 0.6, 0, Math.PI * 2);
        t.fill();
      } else if (r.kind === 1) {
        t.strokeStyle = '#94a3b8';
        t.lineWidth = 2;
        t.beginPath();
        t.moveTo(r.x - r.r * 0.7, y - r.r * 0.7);
        t.lineTo(r.x + r.r * 0.7, y + r.r * 0.7);
        t.moveTo(r.x + r.r * 0.7, y - r.r * 0.7);
        t.lineTo(r.x - r.r * 0.7, y + r.r * 0.7);
        t.stroke();
        t.strokeRect(r.x - r.r * 0.5, y - r.r * 0.5, r.r, r.r);
      } else {
        t.fillStyle = '#57534e';
        t.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const rr = r.r * (0.8 + hash(r.x, k) * 0.3);
          if (k) t.lineTo(r.x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
          else t.moveTo(r.x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
        }
        t.fill();
        t.fillStyle = fl.leg.n >= 9 ? '#f1f5f9' : '#a8a29e';
        t.beginPath();
        t.arc(r.x - r.r * 0.2, y - r.r * 0.25, r.r * 0.45, 0, Math.PI * 2);
        t.fill();
      }
    }
    // Lone starlings circle, waiting.
    for (const l of fl.leg.loners) {
      if (l.got) continue;
      const y = sy(l.y);
      if (y < -20 || y > H + 20) continue;
      const a = time * 2 + l.x;
      t.strokeStyle = 'rgba(254,240,138,0.5)';
      t.lineWidth = 1.5;
      t.beginPath();
      t.arc(l.x, y, 12, 0, Math.PI * 2);
      t.stroke();
      bird(t, l.x + Math.cos(a) * 8, y + Math.sin(a) * 8, -Math.sin(a), Math.cos(a), time * 10 + l.x, '#1e1b4b', 5);
    }
    // Flock shadows then birds.
    for (const b of fl.birds) {
      t.fillStyle = 'rgba(0,0,0,0.18)';
      t.fillRect(b.x + 10, sy(b.y) + 14, 3, 2);
    }
    for (const b of fl.birds) bird(t, b.x, sy(b.y), b.vx, b.vy, b.ph, '#0f0a1e', 4.8);
    for (const h of fl.hawks) {
      const y = sy(h.y);
      bird(t, h.x, y, h.vx || 1, h.vy, time * 6, '#7c2d12', 13);
      t.fillStyle = '#fbbf24';
      t.beginPath();
      t.arc(h.x + Math.cos(Math.atan2(h.vy, h.vx)) * 10, y + Math.sin(Math.atan2(h.vy, h.vx)) * 10, 2, 0, Math.PI * 2);
      t.fill();
      if (h.mode === 'flee' && h.t < 1.5) text(t, '?', h.x, y - 18, '900 14px system-ui, sans-serif', '#fde68a', 'center');
    }
    for (const st of fl.strikes) {
      const y = sy(st.y);
      if (st.t > 0) {
        t.strokeStyle = `rgba(250,204,21,${0.4 + 0.4 * Math.abs(Math.sin(time * 12))})`;
        t.lineWidth = 2;
        t.setLineDash([5, 4]);
        t.beginPath();
        t.arc(st.x, y, STRIKE_R, 0, Math.PI * 2);
        t.stroke();
        t.setLineDash([]);
      } else {
        t.strokeStyle = '#fefce8';
        t.lineWidth = 3;
        t.beginPath();
        t.moveTo(st.x + 20, 0);
        t.lineTo(st.x - 10, y * 0.4);
        t.lineTo(st.x + 12, y * 0.7);
        t.lineTo(st.x, y);
        t.stroke();
        t.fillStyle = 'rgba(254,252,232,0.25)';
        t.fillRect(0, 0, W, H);
      }
    }
    for (const p of puffs) {
      const k = time - p.t;
      t.fillStyle = `rgba(255,255,255,${Math.max(0, 0.7 - k)})`;
      for (let i = 0; i < 4; i++) t.fillRect(p.x + Math.cos(i * 1.7) * k * 20, p.y - cam + Math.sin(i * 1.7) * k * 20, 2, 2);
    }
    // Clouds drift over the top.
    for (let k = 0; k < 4; k++) {
      const cy = ((k * 230 - cam * 1.4) % (H + 200)) - 100;
      const cx = (k * 113) % W;
      t.fillStyle = 'rgba(255,255,255,0.12)';
      t.beginPath();
      t.ellipse(cx, cy, 70, 26, 0, 0, Math.PI * 2);
      t.ellipse(cx + 40, cy + 8, 50, 20, 0, 0, Math.PI * 2);
      t.fill();
    }
    // Lead point.
    t.strokeStyle = touching ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.3)';
    t.lineWidth = 2;
    t.beginPath();
    t.arc(fl.tx, fl.ty, 14 + (rm() ? 0 : Math.sin(time * 4) * 2), 0, Math.PI * 2);
    t.stroke();
    // HUD.
    t.fillStyle = 'rgba(15,23,42,0.6)';
    t.fillRect(0, 0, W, 36);
    text(t, S.birds(fl.birds.length), 10, 18, '900 15px system-ui, sans-serif', '#fff');
    text(t, `${S.leg(fl.leg.n + 1)} · ${S.legs[fl.leg.n]}`, W / 2 + 10, 18, '800 11px system-ui, sans-serif', '#e2e8f0', 'center', 190);
    button(t, W - 42, 5, 36, 26, '☰', 'rgba(255,255,255,0.15)', () => {
      f = null;
      screen = 'map';
      focus = 0;
    });
    t.fillStyle = 'rgba(255,255,255,0.2)';
    t.fillRect(0, 36, W, 3);
    t.fillStyle = '#fde047';
    t.fillRect(0, 36, W * progress(fl), 3);
    if (fl.leg.n === 0 && fl.t < 8) {
      text(t, S.hint, W / 2, H - 40, '700 11px system-ui, sans-serif', '#fff', 'center', W - 16);
      text(t, S.hint2, W / 2, H - 22, '700 11px system-ui, sans-serif', '#fef08a', 'center', W - 16);
    }
    if (done) renderResult(t, fl);
  };

  const renderResult = (t: CanvasRenderingContext2D, fl: Flight) => {
    hits = [];
    const won = fl.over === 'won';
    t.fillStyle = 'rgba(15,23,42,0.82)';
    t.fillRect(0, 0, W, H);
    text(t, won ? (resultLeg === LEGS - 1 ? S.roost : S.arrived) : S.scattered, W / 2, 190, '900 28px Georgia, serif', won ? '#fef08a' : '#fca5a5', 'center');
    text(t, S.tally(fl.start, fl.birds.length), W / 2, 238, '900 18px system-ui, sans-serif', '#fff', 'center');
    text(t, `${S.joined(fl.joined)} · ${S.lost(fl.lost)}`, W / 2, 268, '700 13px system-ui, sans-serif', '#cbd5e1', 'center');
    let y = 320;
    if (won && resultLeg < LEGS - 1) {
      button(t, 70, y, W - 140, 46, S.next, '#4338ca', () => start());
      y += 56;
    } else if (!won) {
      button(t, 70, y, W - 140, 46, S.retry, '#4338ca', () => start());
      y += 56;
    }
    button(t, 70, y, W - 140, 42, S.map, '#334155', () => {
      f = null;
      done = false;
      screen = 'map';
      focus = 0;
    });
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    const g = t.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0c4a6e');
    g.addColorStop(1, '#fdba74');
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    // A swirling murmuration over the title.
    for (let k = 0; k < 90; k++) {
      const a = k * 0.7 + time * 0.6;
      const r = 30 + Math.sin(k * 1.3 + time) * 18 + (k % 7) * 4;
      const x = W / 2 + Math.cos(a) * r * 1.8;
      const y = 70 + Math.sin(a * 1.3) * r * 0.6;
      bird(t, x, y, -Math.sin(a), Math.cos(a), time * 9 + k, 'rgba(15,10,30,0.85)', 3.5);
    }
    text(t, S.title, W / 2, 142, '900 32px Georgia, serif', '#fff', 'center');
    text(t, S.subtitle, W / 2, 170, '700 12px system-ui, sans-serif', '#e0f2fe', 'center');
    // The route north, bottom to top.
    const pts = Array.from({ length: LEGS }, (_, i) => ({ x: W / 2 + Math.sin(i * 1.1) * 100, y: 560 - i * 30 }));
    t.strokeStyle = 'rgba(255,255,255,0.5)';
    t.setLineDash([4, 5]);
    t.lineWidth = 2;
    t.beginPath();
    pts.forEach((p, i) => (i ? t.lineTo(p.x, p.y) : t.moveTo(p.x, p.y)));
    t.stroke();
    t.setLineDash([]);
    pts.forEach((p, i) => {
      t.fillStyle = i < c.leg ? '#fde047' : i === c.leg ? '#fff' : 'rgba(255,255,255,0.3)';
      t.beginPath();
      t.arc(p.x, p.y, i === c.leg ? 8 : 5, 0, Math.PI * 2);
      t.fill();
      if (i === c.leg) text(t, S.legs[i]!, p.x + (p.x > W / 2 ? -14 : 14), p.y, '800 12px system-ui, sans-serif', '#fff', p.x > W / 2 ? 'right' : 'left');
    });
    text(t, S.birds(c.birds), W / 2, 206, '900 18px system-ui, sans-serif', '#fff', 'center');
    text(t, `${S.best(c.best)} · ${S.migrations(c.done)}`, W / 2, 230, '700 11px system-ui, sans-serif', '#e0f2fe', 'center');
    button(t, 70, 580, W - 140, 44, S.fly(c.leg + 1), '#4338ca', () => start());
    if (c.leg > 0 || c.done) button(t, W - 96, 8, 88, 28, S.finish, 'rgba(15,23,42,0.5)', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map' || !f) renderMap(t);
    else renderFly(t, f);
  };

  const start = () => {
    f = newFlight(makeLeg(c.leg, diff()), c.birds, (Date.now() | 0) ^ c.leg);
    resultLeg = c.leg;
    done = false;
    screen = 'fly';
    puffs = [];
    focus = 0;
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(c.best, c.done));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    puffs = puffs.filter((p) => time - p.t < 0.8);
    if (screen === 'fly' && f && !done) {
      const sp = 240 * dt;
      if (held.left) f.tx -= sp;
      if (held.right) f.tx += sp;
      if (held.up) f.ty -= sp;
      if (held.down) f.ty += sp;
      f.tx = Math.max(20, Math.min(W - 20, f.tx));
      f.ty = Math.max(110, Math.min(H - 60, f.ty));
      const before = f.birds.map((b) => ({ x: b.x, y: b.y }));
      for (const e of step(f, dt, diff())) {
        if (e === 'join') beep(snd(), 1500 + Math.random() * 300, 40, 'sine', 0.03);
        else if (e === 'caught') {
          beep(snd(), 300, 120, 'sawtooth', 0.04);
          haptic(ctx.settings.vibration, 30);
        } else if (e === 'crash') beep(snd(), 120, 50, 'square', 0.025);
        else if (e === 'hawk') beep(snd(), 1800, 260, 'sawtooth', 0.025);
        else if (e === 'confused') beep(snd(), 900, 80, 'triangle', 0.04);
        else if (e === 'strike') {
          beep(snd(), 45, 600, 'sawtooth', 0.06);
          haptic(ctx.settings.vibration, 60);
        } else if (e === 'won' || e === 'lost') {
          done = true;
          focus = 0;
          settle(c, f);
          save();
          if (e === 'won') for (let k = 0; k < 5; k++) beep(snd(), 660 * 2 ** (k / 5), 120, 'triangle', 0.04);
          else beep(snd(), 110, 500, 'sine', 0.05);
        }
      }
      // Feathers where birds were lost.
      if (f.birds.length < before.length) for (const b of before) if (!f.birds.some((q) => Math.abs(q.x - b.x) < 6 && Math.abs(q.y - b.y) < 6)) puffs.push({ x: b.x, y: b.y, t: time });
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<Career | null>(k, null);
      c = saved && typeof saved.leg === 'number' && saved.leg < LEGS ? saved : newCareer();
    }
    restored.add(k);
    f = null;
    done = false;
    screen = 'map';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __murmur: () => ({ c, f }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      touching = false;
      held.left = held.right = held.up = held.down = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const flying = screen === 'fly' && f && !done;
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
          if (flying) touching = true;
        }
        if (a.phase === 'up') touching = false;
        if (touching && f) {
          f.tx = a.x;
          f.ty = a.y;
        }
        return;
      }
      kb = true;
      if (flying) {
        if (a.type === 'direction') held[a.dir] = a.pressed;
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
