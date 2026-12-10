import type { Game as GameApi, GameContext, InputAction } from '../shared/contract';
import { createLoop } from '../shared/loop';
import { prepareContext, roundRectPath } from '../shared/canvas';
import { beep, haptic } from '../shared/sound';
import { pickStrings } from '../shared/i18n';
import { toDifficulty } from '../shared/difficulty';
import { readJSON, writeJSON } from '../../storage/safeStorage';
import { STRINGS } from './strings';
import { BEAMS, DOCKS, KINDS, LIGHT, MAX_LOST, newCareer, newNight, NIGHTS, score, settle, SHORE, step, total, unlockedTo, type Career, type Night } from './logic';

export const W = 360;
export const H = 640;

type Screen = 'map' | 'sea';

export default function createLightkeeper(ctx: GameContext): GameApi {
  let S = pickStrings(STRINGS, ctx.locale());
  const diff = () => toDifficulty(ctx.variant());
  const key = () => `lightkeeper:career:${diff()}`;
  let c: Career = newCareer();
  let nt: Night | null = null;
  let screen: Screen = 'map';
  let result: number | null = null;
  let time = 0;
  const held = { left: false, right: false };
  let dragging = false;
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
  const starsTotal = () => c.stars.reduce((a, b) => a + b, 0);
  const status = () => {
    ctx.onScore(score(c));
    const s = S.status(starsTotal(), c.saved);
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

  const sea = (t: CanvasRenderingContext2D, n: number) => {
    const g = t.createLinearGradient(0, 0, 0, SHORE);
    g.addColorStop(0, '#020617');
    g.addColorStop(1, n % 2 ? '#0b2540' : '#0c2a4a');
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    // Moon and its path on the water.
    t.fillStyle = 'rgba(226,232,240,0.85)';
    t.beginPath();
    t.arc(290, 46, 14, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = 'rgba(226,232,240,0.06)';
    t.fillRect(276, 60, 28, SHORE - 60);
    // Waves.
    t.strokeStyle = 'rgba(148,197,255,0.12)';
    t.lineWidth = 1;
    for (let k = 0; k < 26; k++) {
      const y = 20 + k * 22;
      const off = rm() ? 0 : (time * 12 + k * 37) % 60;
      t.beginPath();
      for (let x = -60 + off; x < W; x += 60) {
        t.moveTo(x, y);
        t.quadraticCurveTo(x + 8, y - 3, x + 16, y);
      }
      t.stroke();
    }
  };

  const renderSea = (t: CanvasRenderingContext2D, n: Night) => {
    sea(t, n.n);
    // Rocks the beam has revealed fade from memory.
    for (const r of n.rocks) {
      if (r.seen <= 0) continue;
      const a = Math.min(1, r.seen / 1.5);
      t.globalAlpha = a;
      t.strokeStyle = 'rgba(255,255,255,0.55)';
      t.lineWidth = 2;
      t.beginPath();
      t.arc(r.x, r.y, r.r + 3 + (rm() ? 0 : Math.sin(time * 3 + r.x) * 1.2), 0, Math.PI * 2);
      t.stroke();
      t.fillStyle = '#334155';
      t.beginPath();
      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2;
        const rr = r.r * (0.8 + ((k * 37 + Math.round(r.x)) % 5) * 0.06);
        if (k) t.lineTo(r.x + Math.cos(ang) * rr, r.y + Math.sin(ang) * rr);
        else t.moveTo(r.x + Math.cos(ang) * rr, r.y + Math.sin(ang) * rr);
      }
      t.fill();
      t.fillStyle = '#64748b';
      t.beginPath();
      t.arc(r.x - r.r * 0.25, r.y - r.r * 0.25, r.r * 0.4, 0, Math.PI * 2);
      t.fill();
      t.globalAlpha = 1;
    }
    // Ships.
    for (const sh of n.ships) {
      const kd = KINDS[sh.kind]!;
      const z = kd.size * 1.4;
      const fade = sh.state === 'sail' ? 1 : Math.max(0, 1 - sh.t / 2.5);
      t.save();
      t.translate(sh.x, sh.y);
      t.globalAlpha = fade;
      // Lantern glow is always visible.
      const lg = t.createRadialGradient(0, 0, 0, 0, 0, z * 2.4);
      lg.addColorStop(0, 'rgba(253,186,116,0.45)');
      lg.addColorStop(1, 'rgba(253,186,116,0)');
      t.fillStyle = lg;
      t.fillRect(-z * 2.4, -z * 2.4, z * 4.8, z * 4.8);
      t.rotate(sh.h + (sh.state === 'wreck' ? sh.t * 0.6 : 0));
      if (sh.state === 'sail' && !rm()) {
        t.strokeStyle = 'rgba(255,255,255,0.25)';
        t.lineWidth = 1;
        t.beginPath();
        t.moveTo(-z, -z * 0.3);
        t.lineTo(-z * 2.6, -z * 0.8);
        t.moveTo(-z, z * 0.3);
        t.lineTo(-z * 2.6, z * 0.8);
        t.stroke();
      }
      t.fillStyle = sh.kind === 2 ? '#1f2937' : '#7c2d12';
      t.beginPath();
      t.moveTo(z * 1.2, 0);
      t.quadraticCurveTo(z * 0.4, -z * 0.55, -z, -z * 0.45);
      t.lineTo(-z, z * 0.45);
      t.quadraticCurveTo(z * 0.4, z * 0.55, z * 1.2, 0);
      t.fill();
      if (sh.kind === 2) {
        t.fillStyle = '#dc2626';
        t.fillRect(-z * 0.3, -z * 0.18, z * 0.4, z * 0.36);
      } else {
        t.fillStyle = sh.lit === 0 ? '#f8fafc' : '#cbd5e1';
        t.beginPath();
        t.moveTo(z * 0.5, 0);
        t.lineTo(-z * 0.5, -z * 0.7);
        t.lineTo(-z * 0.5, z * 0.7);
        t.fill();
      }
      t.restore();
      if (sh.state === 'sail' && sh.lit > n.guide) text(t, '?', sh.x, sh.y - z - 8, '900 11px system-ui, sans-serif', 'rgba(253,186,116,0.9)', 'center');
      if (sh.state === 'safe') text(t, '⚓', sh.x, sh.y - 14 - sh.t * 8, '900 12px system-ui, sans-serif', `rgba(134,239,172,${fade})`, 'center');
      t.globalAlpha = 1;
    }
    // Fog banks drift over everything.
    if (!rm())
      for (let k = 0; k < 6; k++) {
        const fx = ((k * 97 + time * (6 + k * 2)) % (W + 200)) - 100;
        const fy = 90 + k * 78;
        const fg = t.createRadialGradient(fx, fy, 10, fx, fy, 120);
        fg.addColorStop(0, `rgba(148,163,184,${0.16 + (1 - n.fog) * 0.25})`);
        fg.addColorStop(1, 'rgba(148,163,184,0)');
        t.fillStyle = fg;
        t.fillRect(fx - 120, fy - 120, 240, 240);
      }
    // The beam.
    const b = BEAMS[n.beam]!;
    const reach = b.reach * n.fog;
    t.save();
    t.globalCompositeOperation = 'lighter';
    const bg = t.createRadialGradient(LIGHT.x, LIGHT.y, 10, LIGHT.x, LIGHT.y, reach);
    bg.addColorStop(0, 'rgba(254,240,138,0.5)');
    bg.addColorStop(1, 'rgba(254,240,138,0)');
    t.fillStyle = bg;
    t.beginPath();
    t.moveTo(LIGHT.x, LIGHT.y);
    t.arc(LIGHT.x, LIGHT.y, reach, n.angle - b.half, n.angle + b.half);
    t.closePath();
    t.fill();
    t.restore();
    // Shore, docks and the lighthouse.
    t.fillStyle = '#0f172a';
    t.beginPath();
    t.moveTo(0, H);
    t.lineTo(0, SHORE + 6);
    for (let x = 0; x <= W; x += 20) t.lineTo(x, SHORE + 4 + ((x * 7) % 9));
    t.lineTo(W, H);
    t.fill();
    t.fillStyle = '#1e293b';
    t.beginPath();
    t.ellipse(LIGHT.x, SHORE + 26, 60, 34, 0, Math.PI, 0);
    t.fill();
    for (const d of DOCKS) {
      t.fillStyle = '#78350f';
      t.fillRect(d.x - 16, d.y - 4, 32, 8);
      t.fillRect(d.x - 14, d.y + 4, 3, 10);
      t.fillRect(d.x + 11, d.y + 4, 3, 10);
      t.fillStyle = '#fde68a';
      for (let k = 0; k < 4; k++) t.fillRect(d.x - 20 + k * 12, d.y + 22 + (k % 2) * 6, 3, 3);
    }
    t.fillStyle = '#f8fafc';
    t.beginPath();
    t.moveTo(LIGHT.x - 9, SHORE + 18);
    t.lineTo(LIGHT.x - 6, LIGHT.y - 14);
    t.lineTo(LIGHT.x + 6, LIGHT.y - 14);
    t.lineTo(LIGHT.x + 9, SHORE + 18);
    t.fill();
    t.fillStyle = '#dc2626';
    t.fillRect(LIGHT.x - 8, SHORE - 2, 16, 6);
    t.fillRect(LIGHT.x - 7, LIGHT.y - 6, 14, 5);
    const lamp = t.createRadialGradient(LIGHT.x, LIGHT.y - 16, 0, LIGHT.x, LIGHT.y - 16, 22);
    lamp.addColorStop(0, '#fef9c3');
    lamp.addColorStop(1, 'rgba(254,240,138,0)');
    t.fillStyle = lamp;
    t.fillRect(LIGHT.x - 22, LIGHT.y - 38, 44, 44);
    if (n.flash > 0) {
      t.fillStyle = `rgba(226,232,240,${n.flash * 0.5})`;
      t.fillRect(0, 0, W, H);
    }
    if (n.storm < Infinity && !rm()) {
      t.strokeStyle = 'rgba(186,230,253,0.25)';
      t.lineWidth = 1;
      t.beginPath();
      for (let k = 0; k < 40; k++) {
        const x = (k * 53 + time * 60) % W;
        const y = (k * 97 + time * 420) % H;
        t.moveTo(x, y);
        t.lineTo(x - 3, y + 10);
      }
      t.stroke();
    }
    // HUD.
    t.fillStyle = 'rgba(2,6,23,0.6)';
    t.fillRect(0, 0, W, 34);
    text(t, S.night(n.n + 1), 10, 17, '900 13px system-ui, sans-serif', '#fde68a');
    text(t, S.saved(n.saved, total(n)), 94, 17, '800 12px system-ui, sans-serif', '#86efac');
    for (let k = 0; k <= MAX_LOST; k++) text(t, '⛵', 160 + k * 16, 17, '12px system-ui, sans-serif', k < n.lost ? 'rgba(255,255,255,0.15)' : '#fff');
    const extra = [n.wind ? S.wind(n.wind) : '', n.storm < Infinity ? S.storm : '', S.fog(Math.round((1 - n.fog) * 100))].filter(Boolean).join(' ');
    text(t, extra, W - 50, 17, '700 11px system-ui, sans-serif', '#cbd5e1', 'right');
    button(t, W - 42, 4, 36, 26, '☰', 'rgba(255,255,255,0.12)', () => {
      nt = null;
      screen = 'map';
      focus = 0;
    });
    text(t, n.beam ? S.focused : S.wide, LIGHT.x, H - 14, '800 11px system-ui, sans-serif', '#fef08a', 'center');
    if (n.n === 0 && n.t < 10) {
      text(t, S.hint, W / 2, 470, '700 11px system-ui, sans-serif', '#fff', 'center', W - 16);
      text(t, S.hint2, W / 2, 488, '700 10px system-ui, sans-serif', '#cbd5e1', 'center', W - 16);
    }
    if (result !== null) renderResult(t, n);
  };

  const renderResult = (t: CanvasRenderingContext2D, n: Night) => {
    hits = [];
    const won = n.over === 'won';
    const g = t.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, won ? 'rgba(251,146,60,0.75)' : 'rgba(2,6,23,0.85)');
    g.addColorStop(1, 'rgba(2,6,23,0.9)');
    t.fillStyle = g;
    t.fillRect(0, 0, W, H);
    text(t, won ? S.won : S.lost, W / 2, 180, '900 30px Georgia, serif', won ? '#fef3c7' : '#fca5a5', 'center');
    for (let k = 0; k < 3; k++) text(t, '★', W / 2 + (k - 1) * 46, 236, '900 38px system-ui, sans-serif', k < result! ? '#facc15' : 'rgba(255,255,255,0.15)', 'center');
    text(t, S.saved(n.saved, n.saved + n.lost), W / 2, 284, '800 15px system-ui, sans-serif', '#bbf7d0', 'center');
    let y = 330;
    if (won && n.n + 1 < NIGHTS) {
      button(t, 70, y, W - 140, 46, S.next, '#b45309', () => start(n.n + 1));
      y += 56;
    }
    button(t, 70, y, W - 140, 42, S.again, '#334155', () => start(n.n));
    button(t, 70, y + 52, W - 140, 42, S.map, '#1e293b', () => {
      nt = null;
      result = null;
      screen = 'map';
      focus = 0;
    });
  };

  const renderMap = (t: CanvasRenderingContext2D) => {
    sea(t, 0);
    text(t, S.title, W / 2, 96, '900 30px Georgia, serif', '#fef3c7', 'center');
    text(t, S.subtitle, W / 2, 124, '700 12px system-ui, sans-serif', '#93c5fd', 'center');
    text(t, `★ ${starsTotal()} · ⚓ ${c.saved}`, W / 2, 148, '800 12px system-ui, sans-serif', '#facc15', 'center');
    const open = unlockedTo(c);
    for (let i = 0; i < NIGHTS; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = 14 + col * 67;
      const y = 172 + row * 104;
      const can = i <= open;
      t.fillStyle = can ? 'rgba(254,243,199,0.12)' : 'rgba(255,255,255,0.04)';
      roundRectPath(t, x, y, 61, 94, 10);
      t.fill();
      if (kb && hits.length === focus) {
        t.strokeStyle = '#fff';
        t.lineWidth = 2.5;
        t.stroke();
      }
      // Moon phase for the night.
      const ph = (i % 8) / 8;
      t.fillStyle = can ? '#e2e8f0' : '#334155';
      t.beginPath();
      t.arc(x + 30, y + 26, 11, 0, Math.PI * 2);
      t.fill();
      t.fillStyle = can ? '#0b2540' : '#111827';
      t.beginPath();
      t.arc(x + 30 + (ph < 0.5 ? 1 - ph * 2 : (ph - 0.5) * -2) * 14, y + 26, 11, 0, Math.PI * 2);
      t.fill();
      text(t, can ? String(i + 1) : '🔒', x + 30, y + 54, '900 14px system-ui, sans-serif', can ? '#fff' : '#475569', 'center');
      for (let k = 0; k < 3; k++) text(t, '★', x + 17 + k * 13, y + 78, '900 11px system-ui, sans-serif', k < c.stars[i]! ? '#facc15' : 'rgba(255,255,255,0.15)', 'center');
      hits.push({ x, y, w: 61, h: 94, off: !can, on: () => start(i) });
    }
    t.fillStyle = '#0f172a';
    t.fillRect(0, SHORE, W, H - SHORE);
    if (starsTotal() > 0) button(t, 120, H - 44, W - 240, 32, S.finish, '#475569', finish);
  };

  const render = () => {
    const t = prepareContext(ctx.canvas, W, H);
    if (!t) return;
    hits = [];
    if (screen === 'map' || !nt) renderMap(t);
    else renderSea(t, nt);
  };

  const start = (i: number) => {
    nt = newNight(i, diff());
    result = null;
    screen = 'sea';
    focus = 0;
  };
  const finish = () => {
    if (ended) return;
    ended = true;
    writeJSON(key(), c);
    ctx.onShareText?.(S.share(starsTotal(), c.saved));
    loop.stop();
    render();
    ctx.onGameOver(score(c));
  };
  const toggle = () => {
    if (!nt || result !== null) return;
    nt.beam = nt.beam ? 0 : 1;
    beep(snd(), nt.beam ? 660 : 440, 60, 'sine', 0.04);
  };

  const update = (dt: number) => {
    time += dt;
    if (screen === 'sea' && nt && result === null) {
      if (held.left || held.right) nt.aim = nt.angle + (held.right ? 0.5 : -0.5);
      for (const e of step(nt, dt, diff())) {
        if (e === 'safe') beep(snd(), 784, 140, 'triangle', 0.05);
        else if (e === 'wreck') {
          beep(snd(), 70, 420, 'sawtooth', 0.06);
          haptic(ctx.settings.vibration, 80);
        } else if (e === 'spawn') beep(snd(), 196, 260, 'sine', 0.03);
        else if (e === 'thunder') beep(snd(), 50, 700, 'sawtooth', 0.05);
        else if (e === 'won' || e === 'lost') {
          result = settle(c, nt);
          save();
          focus = 0;
          if (e === 'won') for (let k = 0; k < 4; k++) beep(snd(), 392 * 2 ** (k / 4), 180, 'triangle', 0.05);
        }
      }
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
      c = saved && Array.isArray(saved.stars) && saved.stars.length === NIGHTS ? saved : newCareer();
    }
    restored.add(k);
    nt = null;
    result = null;
    screen = 'map';
    ended = false;
    lastStatus = '';
    focus = 0;
    status();
    render();
  };
  reset();
  if (import.meta.env.DEV) Object.assign(window, { __light: () => ({ c, nt }) });

  return {
    start: () => loop.start(),
    pause: () => {
      loop.stop();
      dragging = false;
      held.left = held.right = false;
      save();
    },
    resume: () => loop.start(),
    reset,
    resize: render,
    handleInput(a: InputAction) {
      if (!loop.running || ended) return;
      const sailing = screen === 'sea' && nt && result === null;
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
          if (!sailing) return;
          if (Math.hypot(a.x - LIGHT.x, a.y - (LIGHT.y - 10)) < 40) return toggle();
          dragging = true;
        }
        if (a.phase === 'up') dragging = false;
        if (dragging && nt && a.y < LIGHT.y - 10) nt.aim = Math.atan2(a.y - LIGHT.y, a.x - LIGHT.x);
        return;
      }
      kb = true;
      if (sailing) {
        if (a.type === 'direction') {
          if (a.dir === 'left' || a.dir === 'right') held[a.dir] = a.pressed;
          else if (a.pressed) toggle();
        } else if (a.type === 'primary') toggle();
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
