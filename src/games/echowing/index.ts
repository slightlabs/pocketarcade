import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import {
  BAT_R,
  CAVERNS,
  FADE,
  HEARTS,
  mothsIn,
  newCareer,
  newRun,
  ping,
  PING_CD,
  PING_MAX,
  ROW,
  score,
  settle,
  step,
  systemOf,
  type Career,
  type Run,
} from './logic';

export const W = 360;
export const H = 640;
const BAT_SY = 440;
const TINT: [number, number, number][] = [
  [125, 211, 252],
  [134, 239, 172],
  [253, 186, 116],
  [196, 181, 253],
];

type Screen = 'map' | 'play';

export default function createEchowing(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `echowing:career:${diff()}`;
  let c: Career = newCareer(1, diff());
  let r: Run | null = null;
  let screen: Screen = 'map';
  let result: number | null = null; // stars when a run ends
  let camTop = 0;
  let time = 0;
  let pull: { x0: number; y0: number; x: number; y: number; t: number; moved: boolean } | null = null;
  const held = { left: false, right: false, up: false, down: false };
  let toast: { text: string; t: number } | null = null;
  let flash = 0;
  let brushT = 0;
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
  const total = () => c.stars.reduce((a, b) => a + b, 0);
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(total(), c.unlocked + 1);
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

  /** How lit a world point is: the bat's faint glow plus every echo ring that has swept past it. */
  const bright = (run: Run, x: number, y: number) => {
    let b = Math.max(0, 1 - Math.hypot(x - run.x, y - run.y) / 75) * 0.55;
    for (const p of run.pings) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d > PING_MAX || p.r < d) continue;
      const k = p.r - d;
      b = Math.max(b, (k < 18 ? 1.25 : 1) * (1 - k / FADE));
    }
    return Math.min(1, b);
  };

  const renderPlay = (t: CanvasRenderingContext2D, run: Run) => {
    const sys = systemOf(run.cavern);
    const [tr, tg, tb] = TINT[sys]!;
    const sy = (y: number) => y - camTop;
    t.fillStyle = '#04030a';
    t.fillRect(0, 0, W, H);
    // Moonlight spilling down from the exit.
    const exitY = sy(-run.cave.height);
    if (exitY > -400) {
      const g = t.createLinearGradient(0, exitY, 0, exitY + 420);
      g.addColorStop(0, 'rgba(147,197,253,0.55)');
      g.addColorStop(1, 'rgba(147,197,253,0)');
      t.fillStyle = g;
      t.fillRect(0, Math.max(0, exitY - 200), W, 620);
      t.fillStyle = '#fff';
      for (let k = 0; k < 24; k++) t.fillRect((k * 97) % W, exitY - 20 - ((k * 53) % 160), 1.5, 1.5);
    }
    // Rock walls, lit only by echoes.
    const rows = run.cave.rows;
    const j0 = Math.max(0, Math.floor(-(camTop + H) / ROW) - 1);
    const j1 = Math.min(rows.length - 2, Math.ceil(-camTop / ROW) + 1);
    for (let j = j0; j <= j1; j++) {
      const a = rows[j]!;
      const b = rows[j + 1]!;
      const ya = sy(-j * ROW);
      const yb = sy(-(j + 1) * ROW);
      for (const side of [0, 1]) {
        const xa = side ? a.r : a.l;
        const xb = side ? b.r : b.l;
        const edge = side ? W : 0;
        const lit = (bright(run, xa, -j * ROW) + bright(run, xb, -(j + 1) * ROW)) / 2;
        if (lit < 0.02) continue;
        // Opaque, slightly overlapping slices so no seams show between rows.
        t.fillStyle = `rgb(${4 + tr * 0.3 * lit},${3 + tg * 0.3 * lit},${10 + tb * 0.4 * lit})`;
        t.beginPath();
        t.moveTo(edge, ya + 0.8);
        t.lineTo(xa, ya + 0.8);
        t.lineTo(xb, yb - 0.8);
        t.lineTo(edge, yb - 0.8);
        t.fill();
        t.strokeStyle = `rgba(${tr},${tg},${tb},${lit})`;
        t.lineWidth = 2;
        t.beginPath();
        t.moveTo(xa, ya);
        t.lineTo(xb, yb);
        t.stroke();
      }
    }
    for (const p of run.cave.pillars) {
      const y = sy(p.y);
      if (y < -40 || y > H + 40) continue;
      const d = Math.hypot(run.x - p.x, run.y - p.y) || 1;
      const lit = bright(run, p.x + ((run.x - p.x) / d) * p.r, p.y + ((run.y - p.y) / d) * p.r);
      if (lit < 0.02) continue;
      const g = t.createRadialGradient(p.x - p.r * 0.3, y - p.r * 0.3, 1, p.x, y, p.r);
      g.addColorStop(0, `rgba(${tr},${tg},${tb},${lit})`);
      g.addColorStop(1, `rgba(${tr * 0.25},${tg * 0.25},${tb * 0.35},${lit})`);
      t.fillStyle = g;
      t.beginPath();
      t.arc(p.x, y, p.r, 0, Math.PI * 2);
      t.fill();
    }
    for (const dr of run.cave.drips) {
      const y = sy(dr.y);
      if (y < -10 || y > H + 10) continue;
      const lit = Math.max(0.12, bright(run, dr.x, dr.y));
      t.fillStyle = `rgba(186,230,253,${lit})`;
      t.beginPath();
      t.moveTo(dr.x, y - 7);
      t.quadraticCurveTo(dr.x + 4, y, dr.x, y + 3);
      t.quadraticCurveTo(dr.x - 4, y, dr.x, y - 7);
      t.fill();
    }
    // Moths glow faintly on their own.
    for (const m of run.cave.moths) {
      if (m.got) continue;
      const y = sy(m.y + Math.sin(m.ph * 2) * 6);
      if (y < -10 || y > H + 10) continue;
      const g = t.createRadialGradient(m.x, y, 0, m.x, y, 14);
      g.addColorStop(0, 'rgba(254,240,138,0.55)');
      g.addColorStop(1, 'rgba(254,240,138,0)');
      t.fillStyle = g;
      t.fillRect(m.x - 14, y - 14, 28, 28);
      const f = rm() ? 1 : Math.abs(Math.sin(time * 18 + m.ph));
      t.fillStyle = '#fef9c3';
      t.beginPath();
      t.ellipse(m.x - 3, y, 3.5 * f + 0.5, 2.5, 0, 0, Math.PI * 2);
      t.ellipse(m.x + 3, y, 3.5 * f + 0.5, 2.5, 0, 0, Math.PI * 2);
      t.fill();
    }
    for (const o of run.cave.owls) {
      const y = sy(o.y);
      if (y < -30 || y > H + 30) continue;
      const awake = o.awake > 0;
      const lit = bright(run, o.x, o.y);
      if (lit > 0.03) {
        t.fillStyle = `rgba(120,85,60,${lit})`;
        t.beginPath();
        t.ellipse(o.x, y, 12, 14, 0, 0, Math.PI * 2);
        t.fill();
        if (awake) {
          const flap = rm() ? 0.6 : Math.abs(Math.sin(time * 10));
          t.beginPath();
          t.ellipse(o.x - 14, y, 12 * flap + 2, 6, 0.3, 0, Math.PI * 2);
          t.ellipse(o.x + 14, y, 12 * flap + 2, 6, -0.3, 0, Math.PI * 2);
          t.fill();
        }
      }
      if (awake) {
        t.fillStyle = '#facc15';
        t.shadowColor = '#facc15';
        t.shadowBlur = rm() ? 0 : 8;
        t.beginPath();
        t.arc(o.x - 4.5, y - 3, 3, 0, Math.PI * 2);
        t.arc(o.x + 4.5, y - 3, 3, 0, Math.PI * 2);
        t.fill();
        t.shadowBlur = 0;
      } else if (lit > 0.03) {
        t.strokeStyle = `rgba(250,204,21,${lit})`;
        t.lineWidth = 1.5;
        t.beginPath();
        t.moveTo(o.x - 7, y - 3);
        t.lineTo(o.x - 2, y - 3);
        t.moveTo(o.x + 2, y - 3);
        t.lineTo(o.x + 7, y - 3);
        t.stroke();
      }
    }
    // Echo rings.
    for (const p of run.pings) {
      if (p.r > PING_MAX) continue;
      t.strokeStyle = `rgba(${tr},${tg},${tb},${0.35 * (1 - p.r / PING_MAX)})`;
      t.lineWidth = 2;
      t.beginPath();
      t.arc(p.x, sy(p.y), p.r, 0, Math.PI * 2);
      t.stroke();
    }
    // The bat.
    const bx = run.x;
    const by = sy(run.y);
    if (!(run.hurt > 0 && Math.floor(time * 12) % 2 === 0)) {
      const flap = rm() ? 0.5 : Math.sin(time * 16);
      t.fillStyle = '#a78bfa';
      t.beginPath();
      for (const side of [-1, 1]) {
        t.moveTo(bx, by);
        t.quadraticCurveTo(bx + side * 10, by - 8 - flap * 6, bx + side * 20, by - 4 - flap * 8);
        t.lineTo(bx + side * 16, by + 1);
        t.lineTo(bx + side * 12, by - 1);
        t.lineTo(bx + side * 8, by + 3);
        t.closePath();
      }
      t.fill();
      t.fillStyle = '#7c3aed';
      t.beginPath();
      t.ellipse(bx, by, 5, 7, 0, 0, Math.PI * 2);
      t.fill();
      t.beginPath();
      t.moveTo(bx - 4, by - 5);
      t.lineTo(bx - 3, by - 11);
      t.lineTo(bx - 1, by - 6);
      t.moveTo(bx + 4, by - 5);
      t.lineTo(bx + 3, by - 11);
      t.lineTo(bx + 1, by - 6);
      t.fill();
      t.fillStyle = '#fde047';
      t.fillRect(bx - 3, by - 4, 1.6, 1.6);
      t.fillRect(bx + 1.4, by - 4, 1.6, 1.6);
    }
    // Ping recharge arc.
    if (run.cd > 0) {
      t.strokeStyle = 'rgba(255,255,255,0.35)';
      t.lineWidth = 2;
      t.beginPath();
      t.arc(bx, by, BAT_R + 10, -Math.PI / 2, -Math.PI / 2 + (1 - run.cd / PING_CD) * Math.PI * 2);
      t.stroke();
    }
    if (flash > 0) {
      t.fillStyle = `rgba(239,68,68,${flash * 0.35})`;
      t.fillRect(0, 0, W, H);
    }
    // Joystick.
    if (pull && pull.moved) {
      t.strokeStyle = 'rgba(255,255,255,0.25)';
      t.lineWidth = 2;
      t.beginPath();
      t.arc(pull.x0, pull.y0, 50, 0, Math.PI * 2);
      t.stroke();
      const dx = pull.x - pull.x0;
      const dy = pull.y - pull.y0;
      const d = Math.min(50, Math.hypot(dx, dy)) / (Math.hypot(dx, dy) || 1);
      t.fillStyle = 'rgba(255,255,255,0.3)';
      t.beginPath();
      t.arc(pull.x0 + dx * d, pull.y0 + dy * d, 16, 0, Math.PI * 2);
      t.fill();
    }
    // HUD.
    t.fillStyle = 'rgba(0,0,0,0.5)';
    t.fillRect(0, 0, W, 34);
    for (let k = 0; k < HEARTS; k++) text(t, '♥', 12 + k * 18, 17, '900 16px system-ui, sans-serif', k < run.hearts ? '#f43f5e' : 'rgba(255,255,255,0.18)');
    text(t, S.moths(run.eaten, mothsIn(run)), W / 2, 17, '800 12px system-ui, sans-serif', '#fef08a', 'center');
    text(t, S.time(run.t), W - 50, 17, '800 12px system-ui, sans-serif', '#cbd5e1', 'right');
    const prog = Math.min(1, -run.y / run.cave.height);
    t.fillStyle = 'rgba(255,255,255,0.12)';
    t.fillRect(W - 8, 50, 4, 200);
    t.fillStyle = `rgb(${tr},${tg},${tb})`;
    t.fillRect(W - 8, 250 - prog * 200, 4, prog * 200);
    button(t, W - 42, 4, 36, 26, '☰', 'rgba(255,255,255,0.12)', () => {
      r = null;
      screen = 'map';
      focus = 0;
    });
    if (run.t < 5 && !result) {
      text(t, kb ? S.hintKb : S.hint, W / 2, H - 50, '700 11px system-ui, sans-serif', '#e2e8f0', 'center', W - 20);
      if (run.cavern === 3) text(t, S.owl, W / 2, H - 30, '800 11px system-ui, sans-serif', '#facc15', 'center');
    }
    if (toast && time - toast.t < 1.2) text(t, toast.text, bx, by - 30 - (time - toast.t) * 20, '900 14px system-ui, sans-serif', '#86efac', 'center');
    if (result !== null) renderResult(t, run);
  };

  const renderResult = (t: CanvasRenderingContext2D, run: Run) => {
    hits = [];
    t.fillStyle = 'rgba(2,6,23,0.82)';
    t.fillRect(0, 0, W, H);
    const won = run.over === 'won';
    text(t, won ? S.won : S.lost, W / 2, 170, '900 26px Georgia, serif', won ? '#bfdbfe' : '#fca5a5', 'center');
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 44, 226, '900 36px system-ui, sans-serif', k < result! ? '#facc15' : 'rgba(255,255,255,0.15)', 'center');
    S.goals.forEach((g, k) => text(t, `${k < result! ? '✓' : '·'} ${g}`, 70, 274 + k * 22, '700 12px system-ui, sans-serif', k < result! ? '#bbf7d0' : '#94a3b8'));
    text(t, `${S.moths(run.eaten, mothsIn(run))} · ${S.time(run.t)}`, W / 2, 352, '800 13px system-ui, sans-serif', '#fef08a', 'center');
    let y = 390;
    if (won && run.cavern + 1 < CAVERNS) {
      button(t, 70, y, W - 140, 46, S.next, '#4f46e5', () => start(run.cavern + 1));
      y += 56;
    }
    button(t, 70, y, W - 140, 42, S.again, '#334155', () => start(run.cavern));
    button(t, 70, y + 52, W - 140, 42, S.map, '#1e293b', () => {
      r = null;
      result = null;
      screen = 'map';
      focus = 0;
    });
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    const g = t.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1023');
    g.addColorStop(1, '#020205');
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    // Stalactites.
    t.fillStyle = '#111827';
    for (let k = 0; k < 18; k++) {
      const x = k * 21 + 4;
      const h = 14 + ((k * 37) % 30);
      t.beginPath();
      t.moveTo(x, 0);
      t.lineTo(x + 10, h);
      t.lineTo(x + 20, 0);
      t.fill();
    }
    text(t, 'ECHOWING', W / 2, 56, '900 30px system-ui, sans-serif', '#c4b5fd', 'center');
    text(t, S.stars(total()), W / 2, 84, '800 13px system-ui, sans-serif', '#facc15', 'center');
    for (let s = 0; s < 4; s++) {
      const y0 = 108 + s * 118;
      const [tr, tg, tb] = TINT[s]!;
      text(t, S.systems[s]!, 16, y0 + 10, '900 13px system-ui, sans-serif', `rgb(${tr},${tg},${tb})`);
      for (let k = 0; k < 6; k++) {
        const i = s * 6 + k;
        const x = 14 + k * 56;
        const y = y0 + 24;
        const open = i <= c.unlocked;
        t.fillStyle = open ? `rgba(${tr},${tg},${tb},0.18)` : 'rgba(255,255,255,0.04)';
        roundRectPath(t, x, y, 50, 72, 10);
        t.fill();
        if (kb && hits.length === focus) {
          t.strokeStyle = '#fff';
          t.lineWidth = 2.5;
          t.stroke();
        }
        text(t, open ? String(i + 1) : '🔒', x + 25, y + 26, '900 18px system-ui, sans-serif', open ? '#fff' : '#475569', 'center');
        for (let q = 0; q < 3; q++) text(t, '★', x + 12 + q * 13, y + 54, '900 12px system-ui, sans-serif', q < c.stars[i]! ? '#facc15' : 'rgba(255,255,255,0.15)', 'center');
        hits.push({ x, y, w: 50, h: 72, off: !open, on: () => start(i) });
      }
    }
    if (total() > 0) button(t, 120, H - 44, W - 240, 32, S.finish, '#475569', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map' || !r) renderMap(t);
    else renderPlay(t, r);
  };

  const start = (i: number) => {
    r = newRun(c, i);
    result = null;
    screen = 'play';
    camTop = r.y - BAT_SY;
    focus = 0;
    pull = null;
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(total(), c.stars.filter((s) => s > 0).length));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    flash = Math.max(0, flash - dt * 2);
    brushT = Math.max(0, brushT - dt);
    if (screen === 'play' && r && result === null) {
      let ax = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      let ay = (held.down ? 1 : 0) - (held.up ? 1 : 0);
      if (pull && pull.moved) {
        ax = Math.max(-1, Math.min(1, (pull.x - pull.x0) / 50));
        ay = Math.max(-1, Math.min(1, (pull.y - pull.y0) / 50));
      }
      for (const e of step(r, ax, ay, dt, diff())) {
        if (e === 'bump') {
          beep(snd(), 90, 160, 'square', 0.07);
          haptic(ctx.settings.vibration, 60);
          flash = 1;
        } else if (e === 'brush' && brushT <= 0) {
          beep(snd(), 140, 30, 'triangle', 0.02);
          brushT = 0.25;
        } else if (e === 'moth') beep(snd(), 1300, 50, 'triangle', 0.04);
        else if (e === 'heal') {
          beep(snd(), 880, 120, 'sine', 0.05);
          toast = { text: S.heal, t: time };
        } else if (e === 'owl') beep(snd(), 220, 260, 'sawtooth', 0.05);
        else if (e === 'won' || e === 'lost') {
          result = settle(c, r);
          focus = 0;
          save();
          if (e === 'won') for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 3), 160, 'triangle', 0.05);
          else beep(snd(), 110, 500, 'sine', 0.06);
        }
      }
      const target = r.y - BAT_SY;
      camTop += (target - camTop) * Math.min(1, dt * 5);
    }
    status();
  };

  const loop = createLoop(update, render, 1 / 60);

  const doPing = () => {
    if (r && result === null && ping(r)) {
      beep(snd(), 2400, 40, 'sine', 0.04);
      if (r.cave.owls.some((o) => o.awake > 4.4)) beep(snd(), 330, 300, 'sine', 0.05);
    }
  };

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    const k = key();
    if (!restored.has(k)) {
      const saved = readJSON<Career | null>(k, null);
      c = saved && Array.isArray(saved.stars) && saved.stars.length === CAVERNS ? saved : newCareer(1, diff());
    }
    restored.add(k);
    r = null;
    result = null;
    screen = 'map';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __echo: () => ({ c, r }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      pull = null;
      held.left = held.right = held.up = held.down = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const flying = screen === 'play' && r && result === null;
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
          if (flying) pull = { x0: a.x, y0: a.y, x: a.x, y: a.y, t: time, moved: false };
        } else if (a.phase === 'move' && pull) {
          pull.x = a.x;
          pull.y = a.y;
          if (Math.hypot(a.x - pull.x0, a.y - pull.y0) > 12) pull.moved = true;
        } else if (a.phase === 'up' && pull) {
          if (!pull.moved && time - pull.t < 0.35) doPing();
          pull = null;
        }
        return;
      }
      kb = true;
      if (flying) {
        if (a.type === 'direction') held[a.dir] = a.pressed;
        else if (a.type === 'primary') doPing();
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
