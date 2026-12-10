import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { ANCHOR, DAY, DAYS, KITES, MAX_L, newCareer, newRun, score, starsFor, step, T_MAX, unlockedTo, upcoming, windAt, type Career, type Controls, type Run } from './logic';

export const W = 360;
export const H = 640;
const KEY = 'kiteline:career';
const GROUND = 606;
/** Sky top, sky bottom, far hills, near hills, accent (sea or snow), kite colour per place. */
const PAL: [string, string, string, string, string, string][] = [
  ['#7dd3fc', '#e0f2fe', '#86efac', '#4ade80', '', '#ef4444'],
  ['#38bdf8', '#fef3c7', '#fde68a', '#facc15', '#0ea5e9', '#f97316'],
  ['#fcd34d', '#fff7ed', '#d9a441', '#ca8a04', '', '#2563eb'],
  ['#93c5fd', '#fee2e2', '#94a3b8', '#64748b', '', '#22c55e'],
  ['#fb923c', '#fde68a', '#f59e0b', '#d97706', '', '#7c3aed'],
  ['#60a5fa', '#dbeafe', '#6ee7b7', '#10b981', '#3b82f6', '#e11d48'],
  ['#a78bfa', '#fce7f3', '#86efac', '#16a34a', '', '#f59e0b'],
  ['#5eead4', '#ecfccb', '#84cc16', '#4d7c0f', '', '#db2777'],
  ['#0284c7', '#bae6fd', '#a8a29e', '#78716c', '#0369a1', '#facc15'],
  ['#cbd5e1', '#f8fafc', '#e2e8f0', '#cbd5e1', '#ffffff', '#dc2626'],
  ['#f472b6', '#fed7aa', '#a16207', '#78350f', '#0e7490', '#0ea5e9'],
  ['#475569', '#94a3b8', '#334155', '#1e293b', '#64748b', '#fbbf24'],
];

type Screen = 'map' | 'fly' | 'result';

export default function createKiteline(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  let c: Career = newCareer();
  let screen: Screen = 'map';
  let level = 0;
  let run: Run = newRun(0);
  const ctl: Controls = { line: 1, steer: 0 };
  let touch: { x: number; y: number } | null = null;
  const keys = { left: false, right: false, up: false, down: false };
  let tail: { x: number; y: number }[] = [];
  let clouds: { x: number; y: number; s: number }[] = [];
  let streaks: { x: number; y: number; l: number }[] = [];
  let flash = '';
  let flashT = 0;
  let time = 0;
  let hits: { x: number; y: number; w: number; h: number; on: () => void; off?: boolean }[] = [];
  let focus = 0;
  let kb = false;
  let ended = false;
  let lastStatus = '';
  let restored = false;
  const rm = () => ctx.settings.reducedMotion;
  const snd = () => ctx.settings.sound;
  const save = () => {
    if (!ended) writeJSON(KEY, c);
  };
  const stars = () => c.stars.reduce((a, b) => a + b, 0);
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(stars(), c.stars.filter((x) => x > 0).length);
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
    text(t, label, x + w / 2, y + h / 2 + 1, '800 14px system-ui, sans-serif', '#fff', 'center', w - 8);
    t.globalAlpha = 1;
    hits.push({ x, y, w, h, on, off });
  };

  const seedScene = () => {
    clouds = Array.from({ length: 6 }, (_, i) => ({ x: (i * 83) % 400, y: 60 + ((i * 47) % 200), s: 0.6 + ((i * 37) % 10) / 10 }));
    streaks = Array.from({ length: 14 }, (_, i) => ({ x: (i * 61) % 380, y: 90 + ((i * 113) % 480), l: 20 + ((i * 17) % 30) }));
    tail = [];
  };

  const scenery = (t: CanvasRenderingContext2D, p: number, wind: number) => {
    const [top, bot, far, near, acc] = PAL[p]!;
    const g = t.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    if (p !== 11) {
      t.fillStyle = 'rgba(255,251,235,0.9)';
      t.beginPath();
      t.arc(290, 120, 26, 0, Math.PI * 2);
      t.fill();
    }
    for (const cl of clouds) {
      t.fillStyle = p === 11 ? 'rgba(30,41,59,0.55)' : 'rgba(255,255,255,0.85)';
      for (const [ox, oy, rx, ry] of [
        [0, 0, 34, 13],
        [18, -8, 20, 12],
        [-16, -4, 16, 10],
      ] as const) {
        t.beginPath();
        t.ellipse(cl.x + ox * cl.s, cl.y + oy * cl.s, rx * cl.s, ry * cl.s, 0, 0, Math.PI * 2);
        t.fill();
      }
    }
    // Far hills (or a flat sea for coastal places).
    t.fillStyle = far;
    t.beginPath();
    t.moveTo(0, GROUND);
    for (let x = 0; x <= W; x += 20) t.lineTo(x, 540 - Math.sin(x * 0.02 + p) * 22 - Math.sin(x * 0.05) * 8);
    t.lineTo(W, GROUND);
    t.fill();
    if (acc) {
      t.fillStyle = acc;
      t.fillRect(0, 560, W, GROUND - 560);
      t.fillStyle = 'rgba(255,255,255,0.4)';
      for (let k = 0; k < 8; k++) t.fillRect(((k * 53 + time * 12) % 400) - 20, 566 + (k % 4) * 9, 18, 2);
    }
    if (p === 3 || p === 10) {
      // Rooftops and harbour houses.
      for (let k = 0; k < 7; k++) {
        const x = 110 + k * 36;
        const h = 18 + ((k * 13) % 20);
        t.fillStyle = k % 2 ? '#7f1d1d' : '#9a3412';
        t.beginPath();
        t.moveTo(x, GROUND - h);
        t.lineTo(x + 16, GROUND - h - 12);
        t.lineTo(x + 32, GROUND - h);
        t.fill();
        t.fillStyle = '#e7e5e4';
        t.fillRect(x + 2, GROUND - h, 28, h);
      }
    }
    // Near ground with grass bending in the wind.
    t.fillStyle = near;
    t.beginPath();
    t.moveTo(0, H);
    t.lineTo(0, ANCHOR.y + 4);
    t.quadraticCurveTo(60, ANCHOR.y - 8, 140, GROUND);
    t.lineTo(W, GROUND + 2);
    t.lineTo(W, H);
    t.fill();
    t.strokeStyle = near;
    t.lineWidth = 2;
    const bend = Math.min(10, wind * 6) + (rm() ? 0 : Math.sin(time * 4) * wind * 1.5);
    for (let x = 4; x < W; x += 9) {
      const y = x < 140 ? ANCHOR.y + 4 - (x < 70 ? x * 0.12 : (140 - x) * 0.1) : GROUND + 2;
      t.beginPath();
      t.moveTo(x, y);
      t.quadraticCurveTo(x + bend * 0.4, y - 6, x + bend, y - 11);
      t.stroke();
    }
  };

  const drawKite = (t: CanvasRenderingContext2D, x: number, y: number, ang: number, col: string, s = 1) => {
    t.save();
    t.translate(x, y);
    t.rotate(ang);
    t.scale(s, s);
    t.fillStyle = col;
    t.beginPath();
    t.moveTo(0, -18);
    t.lineTo(12, -2);
    t.lineTo(0, 16);
    t.lineTo(-12, -2);
    t.closePath();
    t.fill();
    t.fillStyle = 'rgba(255,255,255,0.35)';
    t.beginPath();
    t.moveTo(0, -18);
    t.lineTo(12, -2);
    t.lineTo(0, -2);
    t.fill();
    t.beginPath();
    t.moveTo(0, -2);
    t.lineTo(-12, -2);
    t.lineTo(0, 16);
    t.fill();
    t.strokeStyle = 'rgba(0,0,0,0.35)';
    t.lineWidth = 1;
    t.beginPath();
    t.moveTo(0, -18);
    t.lineTo(0, 16);
    t.moveTo(-12, -2);
    t.lineTo(12, -2);
    t.stroke();
    t.restore();
  };

  const renderFly = (t: CanvasRenderingContext2D) => {
    const r = run;
    const p = r.day.place;
    const wind = windAt(r.day, r.t);
    scenery(t, p, wind);
    t.strokeStyle = 'rgba(255,255,255,0.55)';
    t.lineWidth = 1.5;
    for (const s of streaks) {
      t.globalAlpha = Math.min(0.8, Math.max(0, wind - 0.5));
      t.beginPath();
      t.moveTo(s.x, s.y);
      t.lineTo(s.x + s.l * wind, s.y);
      t.stroke();
    }
    t.globalAlpha = 1;
    // Ribbons to catch.
    for (const rb of r.list) {
      t.globalAlpha = Math.min(1, rb.life / 1.5);
      const col = `hsl(${rb.hue},85%,55%)`;
      t.fillStyle = col;
      t.save();
      t.translate(rb.x, rb.y);
      t.rotate(Math.sin(time * 3 + rb.hue) * 0.2);
      t.beginPath();
      t.moveTo(0, 0);
      t.lineTo(-11, -7);
      t.lineTo(-11, 7);
      t.closePath();
      t.moveTo(0, 0);
      t.lineTo(11, -7);
      t.lineTo(11, 7);
      t.closePath();
      t.fill();
      t.fillRect(-2, 0, 3, 13);
      t.beginPath();
      t.arc(0, 0, 3, 0, Math.PI * 2);
      t.fill();
      t.restore();
      t.globalAlpha = 1;
    }
    for (const b of r.birds) {
      const f = Math.sin(b.flap) * 6;
      t.strokeStyle = '#1f2937';
      t.lineWidth = 2.2;
      t.beginPath();
      t.moveTo(b.x - 10, b.y - f);
      t.quadraticCurveTo(b.x - 4, b.y - 3, b.x, b.y);
      t.quadraticCurveTo(b.x + 4, b.y - 3, b.x + 10, b.y - f);
      t.stroke();
    }
    // The flyer.
    const fx = ANCHOR.x;
    const fy = ANCHOR.y;
    t.fillStyle = '#1e293b';
    t.fillRect(fx - 8, fy - 22, 6, 18);
    t.beginPath();
    t.arc(fx - 5, fy - 27, 5, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = '#7c2d12';
    t.beginPath();
    t.arc(fx, fy - 12, 4, 0, Math.PI * 2);
    t.fill();
    if (r.down <= 0) {
      // Line: straight when taut, sagging when slack; red as it strains.
      const sag = r.taut ? 6 : 40;
      const mx = (fx + r.x) / 2 + sag * 0.3;
      const my = (fy + r.y) / 2 + sag;
      const strain = Math.min(1, r.strain + Math.max(0, r.tension - T_MAX * 0.7) / T_MAX);
      t.strokeStyle = `rgb(${Math.round(60 + strain * 195)},${Math.round(50 - strain * 20)},${Math.round(40)})`;
      t.lineWidth = 1.2 + strain;
      t.beginPath();
      t.moveTo(fx, fy - 12);
      t.quadraticCurveTo(mx, my, r.x, r.y);
      t.stroke();
      // Tail streams downwind from the kite.
      t.strokeStyle = PAL[p]![5];
      t.lineWidth = 2;
      t.beginPath();
      tail.forEach((q, i) => (i ? t.lineTo(q.x, q.y) : t.moveTo(q.x, q.y)));
      t.stroke();
      for (let i = 4; i < tail.length; i += 5) {
        const q = tail[i]!;
        t.fillStyle = i % 10 ? '#fff' : PAL[p]![5];
        t.beginPath();
        t.moveTo(q.x - 4, q.y - 3);
        t.lineTo(q.x + 4, q.y + 3);
        t.lineTo(q.x + 4, q.y - 3);
        t.lineTo(q.x - 4, q.y + 3);
        t.fill();
      }
      const ang = Math.atan2(r.y - fy, r.x - fx) + Math.PI / 2 + ctl.steer * 0.35;
      drawKite(t, r.x, r.y, ang, PAL[p]![5]);
    } else {
      text(t, S.lost[r.lostWhy], W / 2, 330, '900 18px Georgia, serif', '#fff', 'center');
    }
    // HUD.
    t.fillStyle = 'rgba(15,23,42,0.72)';
    roundRectPath(t, 8, 8, W - 60, 58, 10);
    t.fill();
    text(t, S.day(level + 1, S.places[p]!), 18, 24, '900 14px Georgia, serif', '#fff', 'left', 200);
    text(t, S.ribbons(r.ribbons, r.day.target), W - 62, 24, '800 13px system-ui, sans-serif', r.ribbons >= r.day.target ? '#86efac' : '#fde68a', 'right');
    t.fillStyle = 'rgba(255,255,255,0.2)';
    t.fillRect(18, 38, 160, 6);
    t.fillStyle = '#fde68a';
    t.fillRect(18, 38, 160 * Math.min(1, r.t / DAY), 6);
    for (let k = 0; k < KITES; k++) drawKite(t, 196 + k * 16, 42, 0, k < r.kites ? PAL[p]![5] : 'rgba(255,255,255,0.25)', 0.42);
    // Windsock: stretched by wind.
    const sw = Math.min(1, wind / 1.6);
    t.strokeStyle = '#e2e8f0';
    t.lineWidth = 2;
    t.beginPath();
    t.moveTo(18, 52);
    t.lineTo(18, 62);
    t.stroke();
    for (let k = 0; k < 4; k++) {
      t.fillStyle = k % 2 ? '#fff' : '#ef4444';
      const x0 = 18 + k * 9 * (0.4 + sw * 0.6);
      t.fillRect(x0, 51 + k * sw * 0.2 + (1 - sw) * k * 2, 9 * (0.4 + sw * 0.6), 6 - k);
    }
    // Strain gauge.
    text(t, `${Math.round(r.L)} / ${MAX_L}`, 70, 56, '700 10px system-ui, sans-serif', '#cbd5e1');
    t.fillStyle = 'rgba(255,255,255,0.2)';
    t.fillRect(130, 52, 120, 6);
    t.fillStyle = r.strain > 0.5 ? '#ef4444' : '#f59e0b';
    t.fillRect(130, 52, 120 * Math.min(1, r.strain), 6);
    button(t, W - 46, 8, 38, 34, '☰', '#334155', () => {
      screen = 'map';
      focus = 0;
    });
    // Warnings.
    const up = upcoming(r.day, r.t);
    let warn = '';
    if (up) warn = up.to > 1 ? S.gust : S.lull;
    else if (r.strain > 0.3) warn = S.strain;
    if (warn) {
      const pulse = rm() ? 1 : 0.7 + Math.sin(time * 10) * 0.3;
      t.globalAlpha = pulse;
      t.fillStyle = up && up.to < 1 ? '#0369a1' : '#b91c1c';
      roundRectPath(t, 60, 76, W - 120, 26, 13);
      t.fill();
      text(t, warn, W / 2, 90, '800 12px system-ui, sans-serif', '#fff', 'center', W - 130);
      t.globalAlpha = 1;
    }
    if (flash && time - flashT < 1.2) text(t, flash, r.x, r.y - 30, '900 14px system-ui, sans-serif', '#fff', 'center');
    if (level === 0 && r.t < 9) text(t, S.hint, W / 2, H - 16, '700 11px system-ui, sans-serif', '#0f172a', 'center', W - 16);
    // Touch indicator.
    if (touch) {
      t.strokeStyle = 'rgba(255,255,255,0.6)';
      t.lineWidth = 2;
      t.beginPath();
      t.arc(touch.x, touch.y, 22, 0, Math.PI * 2);
      t.stroke();
    }
  };

  const renderResult = (t: CanvasRenderingContext2D) => {
    renderFly(t);
    hits = [];
    t.fillStyle = 'rgba(15,23,42,0.78)';
    t.fillRect(0, 170, W, 300);
    const ok = run.over === 'done';
    text(t, ok ? S.doneTitle : S.lostTitle, W / 2, 210, '900 28px Georgia, serif', ok ? '#fde68a' : '#fca5a5', 'center');
    const st = starsFor(run);
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 40, 254, '900 32px system-ui, sans-serif', k < st ? '#facc15' : 'rgba(255,255,255,0.2)', 'center');
    text(t, S.summary(run.ribbons, run.day.target), W / 2, 290, '700 13px system-ui, sans-serif', '#e2e8f0', 'center');
    if (ok && level + 1 < DAYS) button(t, 70, 312, W - 140, 44, S.next, '#16a34a', () => open(level + 1));
    else button(t, 70, 312, W - 140, 44, S.retry, '#2563eb', () => open(level));
    button(t, 70, 366, W - 140, 38, ok ? S.retry : S.map, '#475569', () => (ok ? open(level) : ((screen = 'map'), (focus = 0))));
    if (ok) button(t, 70, 412, W - 140, 38, S.map, '#334155', () => ((screen = 'map'), (focus = 0)));
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    scenery(t, 0, 1);
    drawKite(t, W / 2 + (rm() ? 0 : Math.sin(time) * 10), 70 + (rm() ? 0 : Math.cos(time * 1.3) * 5), 0.3, '#ef4444', 1.8);
    t.strokeStyle = '#334155';
    t.lineWidth = 1;
    t.beginPath();
    t.moveTo(W / 2, 100);
    t.quadraticCurveTo(W / 2 - 40, 130, 20, 170);
    t.stroke();
    text(t, S.title, W / 2, 132, '900 30px Georgia, serif', '#0f172a', 'center');
    text(t, S.subtitle, W / 2, 158, '700 12px system-ui, sans-serif', '#1e3a8a', 'center');
    text(t, `★ ${stars()}`, W / 2, 180, '800 13px system-ui, sans-serif', '#b45309', 'center');
    const top = unlockedTo(c);
    for (let i = 0; i < DAYS; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 16 + col * 112;
      const y = 200 + row * 92;
      const can = i <= top;
      const [skyT, skyB, , near] = PAL[i]!;
      const g = t.createLinearGradient(0, y, 0, y + 84);
      g.addColorStop(0, can ? skyT : '#94a3b8');
      g.addColorStop(1, can ? skyB : '#cbd5e1');
      t.fillStyle = g;
      roundRectPath(t, x, y, 104, 84, 10);
      t.fill();
      t.save();
      roundRectPath(t, x, y, 104, 84, 10);
      t.clip();
      t.fillStyle = can ? near : '#64748b';
      t.fillRect(x, y + 66, 104, 18);
      t.restore();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#0f172a';
        t.lineWidth = 3;
        roundRectPath(t, x, y, 104, 84, 10);
        t.stroke();
      }
      text(t, `${i + 1}`, x + 10, y + 14, '900 14px Georgia, serif', '#0f172a');
      text(t, S.places[i]!, x + 52, y + 36, '800 11px system-ui, sans-serif', '#0f172a', 'center', 96);
      if (can) {
        for (let k = 0; k < 3; k++) text(t, '★', x + 38 + k * 14, y + 54, '900 12px system-ui, sans-serif', k < c.stars[i]! ? '#d97706' : 'rgba(15,23,42,0.2)', 'center');
        if (c.best[i]) text(t, S.best(c.best[i]!), x + 52, y + 74, '700 10px system-ui, sans-serif', '#fff', 'center');
      } else text(t, '🔒', x + 52, y + 58, '15px system-ui, sans-serif', '#334155', 'center');
      hits.push({ x, y, w: 104, h: 84, off: !can, on: () => open(i) });
    }
    if (stars() > 0) button(t, 120, H - 36, W - 240, 28, S.finish, '#334155', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map') renderMap(t);
    else if (screen === 'result') renderResult(t);
    else renderFly(t);
  };

  const open = (i: number) => {
    level = i;
    run = newRun(i);
    seedScene();
    screen = 'fly';
    focus = -1;
    touch = null;
    ctl.line = 1;
    ctl.steer = 0;
  };

  const endDay = () => {
    const st = starsFor(run);
    c.stars[level] = Math.max(c.stars[level]!, st);
    c.best[level] = Math.max(c.best[level]!, run.ribbons);
    save();
    screen = 'result';
    focus = 0;
    touch = null;
    if (st) for (let k = 0; k < 4; k++) beep(snd(), 523 * 2 ** (k / 4), 160, 'sine', 0.05);
    else beep(snd(), 196, 300, 'triangle', 0.05);
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(KEY, c);
    ctx.onShareText?.(S.share(stars(), c.stars.filter((x) => x > 0).length));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };

  const update = (dt: number) => {
    time += dt;
    const wind = screen === 'map' ? 1 : windAt(run.day, run.t);
    for (const cl of clouds) {
      cl.x += wind * 10 * cl.s * dt;
      if (cl.x > W + 60) cl.x = -60;
    }
    if (screen === 'fly') {
      for (const s of streaks) {
        s.x += wind * 260 * dt;
        if (s.x > W + 10) s.x = -60;
      }
      if (!touch) {
        ctl.line = keys.down ? -1 : keys.up ? 0 : 1;
        const target = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        ctl.steer += (target - ctl.steer) * Math.min(1, dt * 6);
      }
      const o = step(run, ctl, dt);
      if (o.ribbon) {
        flash = '+🎀';
        flashT = time;
        beep(snd(), 880, 70, 'sine', 0.05);
        haptic(ctx.settings.vibration, 10);
      }
      if (o.lost) {
        beep(snd(), 150, 260, 'sawtooth', 0.05);
        haptic(ctx.settings.vibration, [40, 30, 40]);
        tail = [];
      }
      if (run.down <= 0) {
        tail.unshift({ x: run.x, y: run.y + 14 });
        tail.length = Math.min(tail.length, 26);
        const sway = rm() ? 0 : Math.sin(time * 6) * 2;
        for (let i = 1; i < tail.length; i++) {
          tail[i]!.x += wind * 18 * dt;
          tail[i]!.y += 26 * dt + sway * dt;
        }
      }
      if (run.over) endDay();
    }
    status();
  };
  const loop = createLoop(update, render, 1 / 60);

  const reset = () => {
    loop.stop();
    S = pickStrings(STRINGS, ctx.locale());
    if (!restored) {
      const saved = readJSON<Career | null>(KEY, null);
      if (saved && Array.isArray(saved.stars)) {
        c = newCareer();
        saved.stars.forEach((v, i) => i < DAYS && (c.stars[i] = Math.max(0, Math.min(3, v | 0))));
        if (Array.isArray(saved.best)) saved.best.forEach((v, i) => i < DAYS && (c.best[i] = Math.max(0, v | 0)));
      }
    }
    restored = true;
    screen = 'map';
    ended = false;
    lastStatus = '';
    focus = 0;
    seedScene();
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __kite: () => ({ c, run, ctl, open }) });

  const fromTouch = (x: number, y: number) => {
    if (!touch) return;
    const dx = x - touch.x;
    const dy = y - touch.y;
    ctl.steer = Math.max(-1, Math.min(1, dx / 50));
    ctl.line = dy > 18 ? -1 : 0;
  };

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      touch = null;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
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
          if (screen === 'fly') {
            touch = { x: a.x, y: a.y };
            fromTouch(a.x, a.y);
          }
        } else if (a.phase === 'move') fromTouch(a.x, a.y);
        else if (a.phase === 'up') {
          touch = null;
          ctl.line = 1;
          ctl.steer = 0;
        }
        return;
      }
      kb = true;
      if (screen === 'fly') {
        if (a.type === 'direction') keys[a.dir] = a.pressed;
        else if (a.type === 'primary') keys.down = true;
        else if (a.type === 'primaryUp') keys.down = false;
        return;
      }
      if (a.type === 'direction' && a.pressed) {
        const n = Math.max(1, hits.length);
        focus = (focus + (a.dir === 'up' || a.dir === 'left' ? n - 1 : 1)) % n;
      } else if (a.type === 'primary') {
        const h = hits[Math.min(Math.max(0, focus), hits.length - 1)];
        if (h && !h.off) h.on();
      }
    },
    dispose: () => {
      loop.stop();
      save();
    },
  };
}
